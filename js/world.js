// ============================================================
//  Construction de la ville 3D à partir des données (OpenStreetMap)
//  Rues, boulevards, bâtiments (emprise, hauteur, étages, couleurs, toits), commerces
//  (enseignes avec le vrai nom, tournées vers la rue), eau, parcs, voies ferrées, arbres,
//  lampadaires, passages piétons, limite exacte de la commune.
//  Collège Saint-Jean : entrée des élèves au 229 avenue du Maréchal Leclerc,
//  portail et porte principale OUVERTS.
// ============================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from './config.js';
import { proj } from './osm.js';
import { polyArea, centroid, bboxOf, pointInPoly, closestOnSeg, hash, rng, assembleRings, obb } from './geo.js';

const CELL = CONFIG.cell;
const ROAD_W = { motorway: 14, trunk: 12, primary: 11, secondary: 9, tertiary: 8, unclassified: 6.5, residential: 6.5, living_street: 5.5, service: 4, pedestrian: 5, footway: 2.2, cycleway: 2.4, path: 1.8, steps: 2, track: 3.5, road: 6, motorway_link: 7, trunk_link: 7, primary_link: 7, secondary_link: 6.5, tertiary_link: 6 };
const CAR_TYPES = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'road', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link']);
const BRICKS = [0xb5543a, 0xa4573f, 0xc77b52, 0x9a6a4f, 0xe8dcc0, 0xf0ece4, 0xc9c4b8, 0xe9d9a6, 0xb86a4b, 0xd9cbb0];
const ROOFS = [0x4b4f58, 0x9c4a32, 0x6c7480, 0x5a4a45];
const SHOP_COLORS = ['#b3202a', '#1f5fa8', '#1d7a4f', '#7a3b8f', '#c2691a', '#222a35', '#9c1f5e', '#12797f'];
const SIGN_AMENITY = new Set(['restaurant', 'cafe', 'fast_food', 'bar', 'pub', 'bank', 'pharmacy', 'post_office', 'library', 'school', 'college', 'townhall', 'cinema', 'theatre', 'ice_cream', 'dentist', 'doctors', 'place_of_worship']);
const SHOP_ICON = { bakery: '🥖', supermarket: '🛒', convenience: '🛒', clothes: '👕', shoes: '👟', hairdresser: '💈', beauty: '💅', pharmacy: '⚕️', books: '📚', butcher: '🥩', florist: '💐', jewelry: '💍', mobile_phone: '📱', electronics: '💻', optician: '👓', bicycle: '🚲', car_repair: '🔧', restaurant: '🍽️', cafe: '☕', bar: '🍺', pub: '🍺', fast_food: '🍔', bank: '🏦', post_office: '📮', library: '📚', cinema: '🎬', theatre: '🎭', ice_cream: '🍦', dentist: '🦷', doctors: '⚕️', school: '🎓', college: '🎓', townhall: '🏛️', place_of_worship: '⛪', station: '🚉' };

const lerpPt = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// Décalage latéral d'un point d'une voie (A→B) pour poser les deux files de rails.
function offsetPt(A, B, d) {
  const dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz) || 1;
  return [A[0] - dz / l * d, A[1] + dx / l * d];
}

// Type de repère architectural déduit des tags OpenStreetMap (églises, beffrois, gares)
function landmarkKind(t) {
  if (t.historic === 'tower' || t['tower:type'] === 'bell_tower' || t.man_made === 'tower' || (t.building || '').toLowerCase() === 'tower') return 'belfry';
  if (/^(church|cathedral|chapel)$/i.test(t.building || '') || t.amenity === 'place_of_worship') return 'church';
  if (t.railway === 'station' || t.building === 'train_station' || t.public_transport === 'platform' || t.railway === 'train_station_entrance') return 'station';
  return '';
}

function canvasTex(w, h, draw, rep = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function colorize(g, hex) {
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
function meterUV(g, w, h, d) {          // UV en mètres sur une boîte : les fenêtres gardent leur taille
  const uv = g.attributes.uv;
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k; let su = w, sv = h;
    if (f < 2) su = d; else if (f < 4) sv = d;
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
}
// ExtrudeGeometry donne aux murs une coordonnée v = 1 − hauteur : la texture serait à l'envers.
// On la remplace par v = hauteur (en mètres, 0 au sol) : une tuile de façade = un étage de 3,1 m.
function uprightV(g) {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  uv.needsUpdate = true; return g;
}
const shapeOf = (poly, holes) => {
  const sh = new THREE.Shape(); poly.forEach(([x, z], i) => i ? sh.lineTo(x, -z) : sh.moveTo(x, -z));
  for (const h of holes || []) { const p = new THREE.Path(); h.forEach(([x, z], i) => i ? p.lineTo(x, -z) : p.moveTo(x, -z)); sh.holes.push(p); }
  return sh;
};

class Ribbon {
  constructor() { this.pos = []; this.uv = []; this.idx = []; }
  line(pts, w, y, vscale = 8) {
    let v = 0; const hw = w / 2;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
      if (len < 0.01) continue;
      const nx = -dz / len * hw, nz = dx / len * hw, b = this.pos.length / 3, v1 = v + len / vscale;
      this.pos.push(ax + nx, y, az + nz, ax - nx, y, az - nz, bx + nx, y, bz + nz, bx - nx, y, bz - nz);
      this.uv.push(0, v, 1, v, 0, v1, 1, v1);
      this.idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      v = v1;
    }
  }
  disc(x, z, r, y) {
    const b = this.pos.length / 3; this.pos.push(x, y, z); this.uv.push(0.25, 0.5);
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; this.pos.push(x + Math.cos(a) * r, y, z + Math.sin(a) * r); this.uv.push(0.25, 0.5); }
    for (let k = 0; k < 10; k++) this.idx.push(b, b + 1 + k, b + 1 + (k + 1) % 10);
  }
  mesh(mat) {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
  }
}

export class World {
  constructor(scene) {
    this.scene = scene; this.cells = new Map();
    this.named = []; this.paths = []; this.pois = []; this.treePts = []; this.lampPts = []; this.crossPts = [];
    this.exclusions = []; this.stats = { buildings: 0, roads: 0, shops: 0, trees: 0, relations: 0 };
    this.boundary = null; this.bounds = null; this.collegeHint = null; this.college = null;
    this.bl = []; this.rd = []; this.wl = []; this.wp = []; this.gp = []; this.rl = []; this.crossNodes = []; this.boundaryRings = [];
    this.landmarks = []; this.schoolSites = []; this.sleepers = [];
    this.initMaterials();
    this._vp = new THREE.Matrix4(); this._planes = new Array(6).fill(null);
    this.root = new THREE.Group(); scene.add(this.root);
  }

  initMaterials() {
    const facade = canvasTex(128, 100, (g, w, h) => {
      g.fillStyle = '#f3f0ea'; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(0,0,0,.05)'; for (let i = 0; i < 400; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      for (const x of [20, 76]) {
        g.fillStyle = '#e9e6df'; g.fillRect(x - 4, 14, 40, 66);
        const gr = g.createLinearGradient(0, 18, 0, 76); gr.addColorStop(0, '#5d7a96'); gr.addColorStop(1, '#22313f');
        g.fillStyle = gr; g.fillRect(x, 18, 32, 58);
        g.fillStyle = '#f4f2ec'; g.fillRect(x + 15, 18, 2, 58); g.fillRect(x, 44, 32, 2);
        g.fillStyle = '#c9c4b8'; g.fillRect(x - 6, 78, 44, 4);
      }
    });
    facade.repeat.set(1 / 4, 1 / 3.1);
    const glow = canvasTex(128, 100, (g, w, h) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      for (const x of [20, 76]) { g.fillStyle = '#ffcf7a'; g.fillRect(x, 18, 32, 58); g.fillStyle = '#000'; g.fillRect(x + 15, 18, 2, 58); g.fillRect(x, 44, 32, 2); }
    });
    glow.repeat.set(1 / 4, 1 / 3.1);
    this.wallMat = new THREE.MeshStandardMaterial({ map: facade, vertexColors: true, roughness: 0.9, emissiveMap: glow, emissive: new THREE.Color(0x000000) });
    this.roofMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });

    const road = canvasTex(64, 256, (g, w, h) => {
      g.fillStyle = '#3b3e43'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 1800; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.12)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      g.fillStyle = '#d8d8d0'; g.fillRect(3, 0, 2, h); g.fillRect(w - 5, 0, 2, h);
      g.fillStyle = '#e8e2b0'; g.fillRect(w / 2 - 1, 20, 3, 90);
    });
    const street = canvasTex(64, 64, (g, w, h) => {
      g.fillStyle = '#44474c'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 700; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.12)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    });
    const path = canvasTex(32, 64, (g, w, h) => {
      g.fillStyle = '#8d877c'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,.15)';
      for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    });
    const po = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide };
    this.roadMat = new THREE.MeshStandardMaterial({ map: road, roughness: 0.95, ...po });
    this.streetMat = new THREE.MeshStandardMaterial({ map: street, roughness: 0.95, ...po });
    this.pathMat = new THREE.MeshStandardMaterial({ map: path, roughness: 1, ...po });
    this.sideMat = new THREE.MeshStandardMaterial({ color: 0x9c9a94, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, side: THREE.DoubleSide });
    this.railMat = new THREE.MeshStandardMaterial({ color: 0x4a4540, roughness: 1, ...po });
    const ballast = canvasTex(64, 64, (x, w, h) => {
      x.fillStyle = '#69665f'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 500; i++) { const v = 80 + Math.random() * 70 | 0; x.fillStyle = `rgba(${v},${v - 2},${v - 6},.35)`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    });
    ballast.repeat.set(1, 1);
    this.ballastMat = new THREE.MeshStandardMaterial({ map: ballast, roughness: 1, ...po });
    this.steelMat = new THREE.MeshStandardMaterial({ color: 0xb9bec4, roughness: 0.35, metalness: 0.75 });
    this.sleeperMat = new THREE.MeshStandardMaterial({ color: 0x4b3829, roughness: 0.95 });
    this.waterMat = new THREE.MeshStandardMaterial({ color: 0x2f6f8f, roughness: 0.15, metalness: 0.2, ...po });
    this.greenMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, side: THREE.DoubleSide });
    this.glassMat = new THREE.MeshStandardMaterial({ color: 0x1c2b3a, roughness: 0.1, metalness: 0.4, emissive: new THREE.Color(0x000000) });
    // sol par défaut = dallage urbain (places, cours, trottoirs larges) ; les parcs, jardins et pelouses d'OpenStreetMap sont peints en vert par-dessus
    const paving = canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#9b978e'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 1400; i++) { const v = 120 + Math.random() * 60 | 0; g.fillStyle = `rgba(${v},${v - 3},${v - 10},.22)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      g.strokeStyle = 'rgba(0,0,0,.10)'; g.lineWidth = 1;
      for (let k = 0; k <= w; k += 16) { g.beginPath(); g.moveTo(k + .5, 0); g.lineTo(k + .5, h); g.stroke(); g.beginPath(); g.moveTo(0, k + .5); g.lineTo(w, k + .5); g.stroke(); }
    });
    paving.repeat.set(500, 500);
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ map: paving, roughness: 1 }));
    this.ground.rotation.x = -Math.PI / 2; this.ground.position.y = -0.02; this.ground.receiveShadow = true;
    this.scene.add(this.ground);
  }

  cellAt(cx, cz) {
    const k = cx + ',' + cz; let c = this.cells.get(k);
    if (!c) {
      c = { cx, cz, k, group: new THREE.Group(), solids: [], shops: [], paths: [], segs: [], blds: [], sleepers: [], geoms: { wall: [], roof: [], green: [] },
        rib: { road: new Ribbon(), street: new Ribbon(), path: new Ribbon(), side: new Ribbon(), water: new Ribbon(), rail: new Ribbon(), ballast: new Ribbon(), steel: new Ribbon() }, signs: null, built: false, vis: true, offT: 0 };
      this.cells.set(k, c); this.root.add(c.group);
    }
    return c;
  }
  cellOf(x, z) { return this.cellAt(Math.floor(x / CELL), Math.floor(z / CELL)); }
  cellGet(x, z) { return this.cells.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)); }

  // ============================================================
  //  Lecture des données
  // ============================================================
  relRings(e) {
    const ws = { outer: [], inner: [] };
    for (const m of e.members || []) {
      if (m.type !== 'way' || !m.geometry) continue;
      const pts = m.geometry.filter(q => q && isFinite(q.lat)).map(q => proj(q.lat, q.lon));
      if (pts.length > 1) (m.role === 'inner' ? ws.inner : ws.outer).push(pts);
    }
    return { outers: assembleRings(ws.outer), inners: assembleRings(ws.inner) };
  }

  parse(els) {
    const P = g => g.filter(q => q && isFinite(q.lat)).map(q => proj(q.lat, q.lon));
    // Relations multipolygones : bâtiments d'église et emprises scolaires fermées
    // (l'API Overpass renvoie parfois le contour dans une relation plutôt que dans un way).
    const byId = new Map(els.map(e => [e.type + '/' + e.id, e]));
    for (const e of els) {
      if (e.type === 'relation' && e.tags && (e.tags.type === 'multipolygon' || e.tags.building || e.tags.amenity)) {
        const parts = [];
        for (const m of e.members || []) if (m.type === 'way' && m.role === 'outer') {
          const w = byId.get('way/' + m.ref), g = w && w.geometry;
          if (g && g.length > 1) parts.push(P(g));
        }
        const ring = assembleRings(parts)[0], t = e.tags;
        if (ring && ring.length > 2) {
          const kind = landmarkKind(t);
          if (t.building || kind === 'church' || kind === 'belfry') {
            this.bl.push({ id: e.id, poly: ring, holes: [], t: t.building ? t : { ...t, building: 'yes' }, kind });
            if (t.name) this.named.push({ n: t.name.toLowerCase(), x: centroid(ring)[0], z: centroid(ring)[1], k: 'building', t });
          }
          if (/saint.?jean/i.test(t.name || '') && (t.amenity === 'school' || t.amenity === 'college')) this.schoolSites.push({ id: e.id, poly: ring, holes: [], t });
        }
      }
    }
    for (const e of els) {
      const t = e.tags || {};
      if (e.type === 'node') {
        if (!isFinite(e.lat)) continue;
        const [x, z] = proj(e.lat, e.lon);
        if (t.natural === 'tree') { this.treePts.push([x, z]); continue; }
        if (t.highway === 'crossing') { this.crossNodes.push([x, z]); continue; }
        if (t.name) {
          const kind = landmarkKind(t);
          this.named.push({ n: t.name.toLowerCase(), x, z, k: t.railway === 'station' || kind === 'station' ? 'station' : 'poi', t });
          if (t.shop || SIGN_AMENITY.has(t.amenity) || kind === 'station') this.pois.push({ x, z, name: t.name, type: t.shop || t.amenity || (kind === 'station' ? 'station' : '') });
          if (kind) this.landmarks.push({ kind, x, z, name: t.name, t });
        }
      } else if (e.type === 'way') {
        if (!e.geometry || e.geometry.length < 2) continue;
        const pts = P(e.geometry); if (pts.length < 2) continue;
        const closed = pts.length > 3 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 0.05;
        const ring = closed ? pts.slice(0, -1) : pts;
        const kind = landmarkKind(t);
        const regLandmark = (x, z) => { if (kind && t.name) this.landmarks.push({ kind, x, z, name: t.name, t, poly: closed ? ring : null }); };
        if (closed && t.name && (t.shop || SIGN_AMENITY.has(t.amenity) || kind === 'station')) {
          const [x, z] = centroid(ring); this.pois.push({ x, z, name: t.name, type: t.shop || t.amenity || (kind === 'station' ? 'station' : '') });
        }
        // Une église / une tour peut être taguée sans `building` : on lui donne une emprise de secours.
        if (t.building || (closed && (kind === 'church' || kind === 'belfry'))) {
          if (!closed || ring.length < 3 || Math.abs(polyArea(ring)) < 6) continue;
          this.bl.push({ id: e.id, poly: ring, holes: [], t: t.building ? t : { ...t, building: 'yes' }, kind });
          if (t.name) { const [x, z] = centroid(ring); this.named.push({ n: t.name.toLowerCase(), x, z, k: 'building', t }); regLandmark(x, z); }
          if (/saint.?jean/i.test(t.name || '') && (t.amenity === 'school' || t.amenity === 'college')) this.schoolSites.push({ id: e.id, poly: ring, holes: [], t });
        } else if (closed && (t.amenity === 'school' || t.amenity === 'college')) {
          // Vrai emprise de l'établissement : sert à caler les proportions de la reconstitution.
          this.schoolSites.push({ id: e.id, poly: ring, holes: [], t });
          if (t.name) { const [x, z] = centroid(ring); this.named.push({ n: t.name.toLowerCase(), x, z, k: 'poi', t }); }
        } else if (kind === 'station') {
          const [x, z] = closed ? centroid(ring) : pts[pts.length >> 1];
          if (t.name) { this.named.push({ n: t.name.toLowerCase(), x, z, k: 'station', t }); this.pois.push({ x, z, name: t.name, type: 'station' }); regLandmark(x, z); }
        } else if (t.highway) {
          if (t.name && (t.area === 'yes' || t.highway === 'pedestrian')) this.named.push({ n: t.name.toLowerCase(), x: pts[pts.length >> 1][0], z: pts[pts.length >> 1][1], k: 'road', t, pts });
          if (t.area === 'yes' && closed && ring.length >= 3 && Math.abs(polyArea(ring)) > 20) this.gp.push({ poly: ring, holes: [], paved: true });     // places et zones piétonnes dessinées en surface
          if (t.area === 'yes' || !ROAD_W[t.highway] || t.tunnel === 'yes') continue;
          let w = Number(t.width) > 0 && Number(t.width) < 30 ? Number(t.width) : ROAD_W[t.highway];
          const lanes = parseInt(t.lanes, 10);
          if (!(Number(t.width) > 0) && lanes > 0 && CAR_TYPES.has(t.highway)) w = Math.max(5, Math.min(16, lanes * 3.1 + 1.2));
          this.rd.push({ id: e.id, pts, t, w });
          if (t.name) this.named.push({ n: t.name.toLowerCase(), x: pts[pts.length >> 1][0], z: pts[pts.length >> 1][1], k: 'road', t, pts });
        } else if (t.railway === 'rail' || t.railway === 'disused' || t.railway === 'light_rail') {
          this.rl.push({ pts, disused: t.railway === 'disused' });
        } else if (t.railway === 'platform' || t.public_transport === 'platform') {
          this.sleepers.push({ kind: 'platform', poly: closed ? ring : null, pts });
        }
        else if (t.waterway) {
          this.wl.push({ pts, w: t.waterway === 'stream' ? 2.5 : (t.waterway === 'canal' ? 9 : 12) });
          if (t.name) this.named.push({ n: t.name.toLowerCase(), x: pts[pts.length >> 1][0], z: pts[pts.length >> 1][1], k: 'water', t, pts });
        } else if (t.natural === 'water' && closed) this.wp.push({ poly: ring, holes: [] });
        else if (closed && (t.leisure || t.landuse)) {
          this.gp.push({ poly: ring, holes: [], forest: t.landuse === 'forest', park: t.leisure === 'park' || t.leisure === 'garden', pitch: t.leisure === 'pitch' || t.leisure === 'playground' });
          if (t.name) { const [x, z] = centroid(ring); this.named.push({ n: t.name.toLowerCase(), x, z, k: 'green', t }); }
        }
      } else if (e.type === 'relation') {
        if (!e.members) continue;
        const { outers, inners } = this.relRings(e);
        if (t.boundary === 'administrative') { if (t['ref:INSEE'] === CONFIG.inseeCity) this.boundaryRings.push(...outers); continue; }
        if (t.type !== 'multipolygon') continue;
        this.stats.relations++;
        outers.forEach((poly, k) => {
          const holes = inners.filter(h => pointInPoly(h[0][0], h[0][1], poly));
          if (t.building || landmarkKind(t) === 'church') {
            if (Math.abs(polyArea(poly)) >= 6) this.bl.push({ id: e.id * 8 + k, poly, holes, t, kind: landmarkKind(t) });
          }
          if (/saint.?jean/i.test(t.name || '') && (t.amenity === 'school' || t.amenity === 'college')) this.schoolSites.push({ id: e.id * 8 + k, poly, holes, t });
          else if (t.natural === 'water') this.wp.push({ poly, holes });
          else if (t.leisure || t.landuse) this.gp.push({ poly, holes, forest: t.landuse === 'forest', park: t.leisure === 'park' || t.leisure === 'garden', pitch: t.leisure === 'pitch' || t.leisure === 'playground' });
        });
      }
    }
  }

  // Limite de la commune : polygone de la relation administrative (sinon étendue des données)
  buildBounds() {
    let ring = null, ba = 0;
    for (const r of this.boundaryRings) { const a = Math.abs(polyArea(r)); if (a > ba) { ba = a; ring = r; } }
    if (ring && ba > 1e6) {
      this.boundary = ring; const bb = bboxOf(ring);
      this.bounds = { minx: bb[0], minz: bb[1], maxx: bb[2], maxz: bb[3] }; return;
    }
    let a = 1e12, b = -1e12, c = 1e12, d = -1e12;
    const eat = ([x, z]) => { if (x < a) a = x; if (x > b) b = x; if (z < c) c = z; if (z > d) d = z; };
    for (const r of this.rd) r.pts.forEach(eat); for (const r of this.bl) r.poly.forEach(eat);
    this.boundary = null;
    this.bounds = a < b ? { minx: a + 4, maxx: b - 4, minz: c + 4, maxz: d - 4 } : { minx: -800, maxx: 800, minz: -800, maxz: 800 };
  }
  inBounds(x, z) {
    const b = this.bounds; if (!b) return true;
    if (x < b.minx || x > b.maxx || z < b.minz || z > b.maxz) return false;
    return this.boundary ? pointInPoly(x, z, this.boundary) : true;
  }

  // ============================================================
  //  Construction (asynchrone : barre de progression)
  // ============================================================
  async build(els, onProgress = () => {}) {
    this.parse(els); this.buildBounds(); this.buildCollegeLayout();
    const yieldUI = () => new Promise(r => setTimeout(r, 0));

    // ----- rues, boulevards, chemins -----
    for (const r of this.rd) {
      const car = CAR_TYPES.has(r.t.highway), kind = !car ? 'path' : (r.w >= 8 ? 'road' : 'street'), main = car && r.w >= 6.5, y = 0.02 + r.w * 0.001;
      for (let i = 0; i < r.pts.length - 1; i++) {
        const A = r.pts[i], B = r.pts[i + 1], c = this.cellOf((A[0] + B[0]) / 2, (A[1] + B[1]) / 2);
        c.rib[kind].line([A, B], r.w, y);
        if (main) c.rib.side.line([A, B], r.w + 3.4, 0.012);
        if (main && i > 0) c.rib[kind].disc(A[0], A[1], r.w / 2, y);
        c.segs.push([A[0], A[1], B[0], B[1], r.w, car ? 1 : 0]);
      }
      const mid = r.pts[r.pts.length >> 1], path = { pts: r.pts, w: r.w, car, name: r.t.name || '' };
      this.paths.push(path); this.cellOf(mid[0], mid[1]).paths.push(path);
      if (car && main) this.sampleLamps(r);
    }
    this.stats.roads = this.rd.length;
    onProgress(0.12, 'Rues et boulevards…'); await yieldUI();

    for (const w of this.wl) for (let i = 0; i < w.pts.length - 1; i++) {
      const A = w.pts[i], B = w.pts[i + 1], c = this.cellOf((A[0] + B[0]) / 2, (A[1] + B[1]) / 2);
      c.rib.water.line([A, B], w.w, 0.02); if (i > 0) c.rib.water.disc(A[0], A[1], w.w / 2, 0.02);
    }
    // Voies ferrées : ballast, deux rails d'acier et traverses, comme vues depuis la gare.
    for (const w of this.rl) for (let i = 0; i < w.pts.length - 1; i++) {
      const A = w.pts[i], B = w.pts[i + 1], c = this.cellOf((A[0] + B[0]) / 2, (A[1] + B[1]) / 2);
      c.rib.ballast.line([A, B], 4.1, 0.021);
      c.rib.steel.line([offsetPt(A, B, -0.72), offsetPt(B, A, 0.72)], 0.13, 0.045);
      c.rib.steel.line([offsetPt(A, B, 0.72), offsetPt(B, A, -0.72)], 0.13, 0.045);
      const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
      for (let d = 1.3; d < len; d += 1.45) {
        const [sx, sz] = lerpPt(A, B, d / len); c.sleepers.push({ x: sx, z: sz, a: Math.atan2(B[0] - A[0], B[1] - A[1]), disused: w.disused });
      }
    }
    for (const p of this.sleepers) if (p.kind === 'platform' && p.poly) this.flatPoly(p.poly, [], 0.017, 0x9b978d);

    // passages piétons (nœuds highway=crossing posés sur une chaussée)
    for (const [x, z] of this.crossNodes) {
      if (this.crossPts.length >= 2500) break;
      const r = this.nearestRoad(x, z, 5, true); if (r && r.w >= 5) this.crossPts.push([x, z, Math.atan2(-r.dx, -r.dz), r.w + 0.6]);
    }

    // ----- eau, parcs, jardins -----
    for (const p of this.wp) this.flatPoly(p.poly, p.holes, 0.018, 0x2f6f8f);
    const rand = rng(1234);
    for (const p of this.gp) {          // hauteurs distinctes : jamais deux surfaces au même niveau (pas de scintillement)
      if (p.paved) { this.flatPoly(p.poly, p.holes, 0.010, 0x8d877c); continue; }
      this.flatPoly(p.poly, p.holes, p.pitch ? 0.008 : 0.006, p.forest ? 0x3f6d38 : p.pitch ? 0x4f9a54 : p.park ? 0x69a24d : 0x5f9448);
      if (p.park || p.forest) this.sampleTrees(p.poly, p.forest ? 60 : 14, rand);
    }
    onProgress(0.25, 'Parcs et eau…'); await yieldUI();

    // ----- bâtiments -----
    const n = this.bl.length; let done = 0;
    for (const b of this.bl) {
      const bb = bboxOf(b.poly);
      if (!this.excluded(b.poly, bb)) { this.addBuilding(b, bb); this.stats.buildings++; }
      if (++done % 250 === 0) { onProgress(0.25 + 0.6 * done / n, `Bâtiments ${done}/${n}…`); await yieldUI(); }
    }
    this.addLandmarks();
    for (const p of this.pois) { this.cellOf(p.x, p.z).shops.push(p); this.stats.shops++; }
    this.buildCollegeMeshes();

    // ----- assemblage par quartier -----
    let ci = 0; const total = this.cells.size;
    for (const c of this.cells.values()) { this.finishCell(c); if (++ci % 20 === 0) { onProgress(0.85 + 0.1 * ci / total, 'Assemblage des quartiers…'); await yieldUI(); } }
    this.buildInstanced(); this.buildBoundaryCurtain();
    onProgress(1, 'Douai est prête.');
  }

  flatPoly(poly, holes, y, col) {
    try {
      let g = new THREE.ShapeGeometry(shapeOf(poly, holes)); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
      g = g.toNonIndexed(); colorize(g, col); const [cx, cz] = centroid(poly); this.cellOf(cx, cz).geoms.green.push(g);
    } catch { /* polygone dégénéré */ }
  }

  addBuilding(b, bb) {
    const t = b.t, lv = parseFloat(t['building:levels']), hh = parseFloat(t.height);
    let h = hh > 0 ? hh : lv > 0 ? lv * 3.1 + 1.2 : ({ house: 7, detached: 7, terrace: 8, garage: 3, garages: 3, shed: 2.6, roof: 3.5, church: 18, cathedral: 22, chapel: 9, apartments: 14, commercial: 10, retail: 7, industrial: 8, warehouse: 8, school: 10, university: 12, hospital: 14, office: 12 }[t.building] || (6 + hash(b.id) * 8));
    h = Math.max(2.6, Math.min(h, 70));
    const industrial = /industrial|warehouse|garage|garages|shed|roof/.test(t.building), holy = /church|cathedral|chapel/.test(t.building);
    let col = holy ? 0xcfc5b0 : industrial ? 0x9aa0a6 : BRICKS[Math.floor(hash(b.id + 3) * BRICKS.length)];
    if (t['building:colour']) { try { col = new THREE.Color(t['building:colour']).getHex(); } catch { /* ignore */ } }
    let roof = holy ? 0x5f666f : industrial ? 0x7b838c : ROOFS[Math.floor(hash(b.id + 9) * ROOFS.length)];
    if (t['roof:colour']) { try { roof = new THREE.Color(t['roof:colour']).getHex(); } catch { /* ignore */ } }
    const [cx, cz] = centroid(b.poly), c = this.cellOf(cx, cz);
    try {
      const sh = shapeOf(b.poly, b.holes);
      const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
      uprightV(g); colorize(g, col); c.geoms.wall.push(g);
      const gable = !industrial && t['roof:shape'] !== 'flat' && !b.holes.length && h < 30 ? this.gableRoof(b.poly, h, roof, col) : null;
      if (gable) c.geoms.roof.push(gable);
      else { let r = new THREE.ShapeGeometry(sh); r.rotateX(-Math.PI / 2); r.translate(0, h + 0.04, 0); r = r.toNonIndexed(); colorize(r, roof); c.geoms.roof.push(r); }
    } catch { return; }
    this.addSolid(b.poly, bb, false, h);
    c.blds.push(b.poly);
  }

  // Toit à deux pans pour les bâtiments quasi rectangulaires (maisons, immeubles de rue)
  gableRoof(poly, h, roofCol, wallCol) {
    const o = obb(poly); if (!o || o.hu < 2 || o.hv < 2) return null;
    if (Math.abs(polyArea(poly)) / o.area < 0.8 || o.area > 700) return null;
    const cu = Math.cos(o.ang), su = Math.sin(o.ang), P = (u, v) => [o.cx + u * cu - v * su, o.cz + u * su + v * cu];
    const alongU = o.hu >= o.hv, a = alongU ? o.hu : o.hv, bHalf = alongU ? o.hv : o.hu;
    const rh = Math.max(1, Math.min(4.5, bHalf * 0.58));
    const corner = (s, t2) => alongU ? P(s * a, t2 * bHalf) : P(t2 * bHalf, s * a);     // s : le long du faîtage, t2 : en travers
    const ridge = s => { const [x, z] = alongU ? P(s * a, 0) : P(0, s * a); return [x, h + rh, z]; };
    const base = (s, t2) => { const [x, z] = corner(s, t2); return [x, h + 0.02, z]; };
    const R = new THREE.Color(roofCol), W = new THREE.Color(wallCol), pos = [], col = [];
    const tri = (p, q, r, C) => { pos.push(...p, ...q, ...r); for (let i = 0; i < 3; i++) col.push(C.r, C.g, C.b); };
    // deux pans
    tri(base(-1, -1), base(1, -1), ridge(1), R); tri(base(-1, -1), ridge(1), ridge(-1), R);
    tri(base(-1, 1), ridge(-1), ridge(1), R); tri(base(-1, 1), ridge(1), base(1, 1), R);
    // deux pignons
    tri(base(-1, -1), ridge(-1), base(-1, 1), W); tri(base(1, -1), base(1, 1), ridge(1), W);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2));
    g.computeVertexNormals();
    return g;
  }

  // Églises : clocher, flèche et croix. Beffroi : tour crénelée et horloge.
  // Tout est dessiné à partir des tags OSM et ajouté aux géométries du quartier.
  addLandmarks() {
    const put = (geo, col, cell, bucket) => { if (!geo) return; const g = geo.toNonIndexed(); colorize(g, col); cell.geoms[bucket].push(g); };
    const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
    for (const L of this.landmarks) {
      if (L.kind === 'station') continue;
      let b = this.bl.find(x => x.t && x.t.name === L.name);
      if (!b) {
        let bd = 1e9;
        for (const x of this.bl) { const [cx, cz] = centroid(x.poly), d = Math.hypot(cx - L.x, cz - L.z); if (d < bd && d < 60) { bd = d; b = x; } }
      }
      const o = b ? obb(b.poly) : null;
      const cx = o ? o.cx : L.x, cz = o ? o.cz : L.z, ang = o ? o.ang : 0;
      const cell = this.cellOf(cx, cz);
      const lv = parseFloat((b && b.t && b.t['building:levels']) || 0);
      const base = lv > 0 ? lv * 3.1 + 1.2 : (L.kind === 'belfry' ? 36 : 15);
      if (L.kind === 'church') {
        const half = o ? Math.max(o.hu, o.hv) : 24;
        const tw = clampN(half * 0.42, 6, 14), th = base + 9;
        const alongU = o ? o.hu >= o.hv : true, off = Math.min(half * 0.72, 18);
        const tx = cx + (alongU ? Math.cos(ang) * off : -Math.sin(ang) * off);
        const tz = cz + (alongU ? Math.sin(ang) * off : Math.cos(ang) * off);
        put(new THREE.BoxGeometry(tw, th, tw).rotateY(-ang).translate(tx, th / 2, tz), 0xd8d0be, cell, 'wall');
        put(new THREE.CylinderGeometry(0.1, tw * 0.72, tw * 1.45, 4).rotateY(-ang + Math.PI / 4).translate(tx, th + tw * 0.72, tz), 0x4b5666, cell, 'roof');
        const cy = th + tw * 1.45;
        put(new THREE.BoxGeometry(0.3, 2, 0.3).translate(tx, cy + 1, tz), 0xf2c14e, cell, 'roof');
        put(new THREE.BoxGeometry(1.3, 0.3, 0.3).rotateY(-ang).translate(tx, cy + 1.3, tz), 0xf2c14e, cell, 'roof');
      } else {
        const tw = clampN(o ? Math.min(o.hu, o.hv) * 1.05 : 12, 9, 18), th = base + 14;
        put(new THREE.BoxGeometry(tw, th, tw).rotateY(-ang).translate(cx, th / 2, cz), 0xcbb99a, cell, 'wall');
        for (const sx of [-1, 1]) for (let k = -2; k <= 2; k++) {
          const a = k * tw / 5, ocx = cx + a * Math.cos(ang) - sx * tw / 2 * Math.sin(ang), ocz = cz + a * Math.sin(ang) + sx * tw / 2 * Math.cos(ang);
          put(new THREE.BoxGeometry(tw / 6, 1.4, 0.8).rotateY(-ang).translate(ocx, th + 0.7, ocz), 0xcbb99a, cell, 'wall');
        }
        const fz = cz + tw / 2 + 0.25;
        put(new THREE.CylinderGeometry(2.1, 2.1, 0.3, 20).rotateX(Math.PI / 2).translate(cx, th - 5, fz), 0xf5f1e6, cell, 'wall');
        put(new THREE.BoxGeometry(0.22, 1.4, 0.2).translate(cx, th - 4.4, fz + 0.25), 0x222831, cell, 'roof');
        put(new THREE.BoxGeometry(1, 0.2, 0.2).translate(cx + 0.4, th - 5, fz + 0.25), 0x222831, cell, 'roof');
      }
    }
  }

  addSolid(poly, bb, custom = false, h = 8) {
    const s = { poly, bb, custom, h };
    for (let cx = Math.floor(bb[0] / CELL); cx <= Math.floor(bb[2] / CELL); cx++) for (let cz = Math.floor(bb[1] / CELL); cz <= Math.floor(bb[3] / CELL); cz++) this.cellAt(cx, cz).solids.push(s);
  }

  sampleLamps(r) {
    let acc = 20, side = 1;
    for (let i = 0; i < r.pts.length - 1 && this.lampPts.length < 4500; i++) {
      const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1], dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz); if (len < 1) continue;
      const nx = -dz / len, nz = dx / len;
      for (let d = acc; d < len; d += 42) { const o = r.w / 2 + 1.4; this.lampPts.push([ax + dx / len * d + nx * o * side, az + dz / len * d + nz * o * side]); side = -side; acc = d; }
      acc = (acc + 42) - len; if (acc < 0) acc = 0;
    }
  }
  sampleTrees(poly, n, rand) {
    const [minx, minz, maxx, maxz] = bboxOf(poly);
    for (let k = 0, tries = 0; k < n && tries < n * 6 && this.treePts.length < 9000; tries++) {
      const x = minx + rand() * (maxx - minx), z = minz + rand() * (maxz - minz);
      if (pointInPoly(x, z, poly)) { this.treePts.push([x, z]); k++; }
    }
  }

  finishCell(c) {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s3 = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
    const add = m => { if (m) { m.matrixAutoUpdate = false; c.group.add(m); } };
    if (c.geoms.wall.length) { const g = mergeGeometries(c.geoms.wall); if (g) { const m = new THREE.Mesh(g, this.wallMat); m.castShadow = true; m.receiveShadow = true; add(m); } }
    if (c.geoms.roof.length) { const g = mergeGeometries(c.geoms.roof); if (g) { const m = new THREE.Mesh(g, this.roofMat); m.castShadow = true; m.receiveShadow = true; add(m); } }
    if (c.geoms.green.length) { const g = mergeGeometries(c.geoms.green); if (g) { const m = new THREE.Mesh(g, this.greenMat); m.receiveShadow = true; add(m); } }
    add(c.rib.side.mesh(this.sideMat)); add(c.rib.road.mesh(this.roadMat)); add(c.rib.street.mesh(this.streetMat)); add(c.rib.path.mesh(this.pathMat));
    add(c.rib.water.mesh(this.waterMat)); add(c.rib.ballast.mesh(this.ballastMat)); add(c.rib.steel.mesh(this.steelMat)); add(c.rib.rail.mesh(this.railMat));
    if (c.sleepers.length) {
      const tie = new THREE.InstancedMesh(new THREE.BoxGeometry(2.8, 0.16, 0.28), this.sleeperMat, c.sleepers.length);
      c.sleepers.forEach((s, i) => {
        m4.identity(); q.setFromAxisAngle(up, s.a); p.set(s.x, 0.04, s.z); s3.set(1, 1, 1); m4.compose(p, q, s3); tie.setMatrixAt(i, m4);
      });
      tie.frustumCulled = false; add(tie);
    }
    for (const k of Object.keys(c.geoms)) c.geoms[k].forEach(g => g.dispose());
    c.geoms = { wall: [], roof: [], green: [] }; c.rib = null; c.sleepers = []; c.built = true;
  }

  buildInstanced() {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const trees = this.treePts.length, lamps = this.lampPts.length, cross = this.crossPts.length; this.stats.trees = trees;
    if (trees) {
      const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.22, 2.4, 6).translate(0, 1.2, 0), new THREE.MeshStandardMaterial({ color: 0x6b4a2d }), trees);
      const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.8, 0).translate(0, 3.6, 0), new THREE.MeshStandardMaterial({ color: 0x3f7d3a, flatShading: true }), trees);
      this.treePts.forEach(([x, z], i) => {
        const k = 0.8 + hash(i * 7 + 1) * 0.9; p.set(x, 0, z); s.set(k, k, k); m4.compose(p, q, s); trunk.setMatrixAt(i, m4); crown.setMatrixAt(i, m4);
        crown.setColorAt(i, new THREE.Color().setHSL(0.27 + hash(i) * 0.08, 0.45, 0.28 + hash(i + 5) * 0.12));
      });
      trunk.frustumCulled = crown.frustumCulled = false; crown.castShadow = true; this.scene.add(trunk, crown);
    }
    if (lamps) {
      const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.1, 6.2, 5).translate(0, 3.1, 0), new THREE.MeshStandardMaterial({ color: 0x40454c }), lamps);
      this.lampMat = new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: new THREE.Color(0x000000) });
      const head = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.22, 0.4).translate(0, 6.3, 0), this.lampMat, lamps);
      this.lampPts.forEach(([x, z], i) => { p.set(x, 0, z); s.set(1, 1, 1); m4.compose(p, q, s); pole.setMatrixAt(i, m4); head.setMatrixAt(i, m4); });
      pole.frustumCulled = head.frustumCulled = false; this.scene.add(pole, head);
    }
    if (cross) {
      const tex = canvasTex(16, 16, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#f2f2ea'; g.fillRect(0, 0, w / 2, h); });
      tex.repeat.set(7, 1);
      const zebra = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 3).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), cross);
      this.crossPts.forEach(([x, z, ang, w], i) => { p.set(x, 0.05, z); q.setFromAxisAngle(up, ang); s.set(w, 1, 1); m4.compose(p, q, s); zebra.setMatrixAt(i, m4); });
      zebra.frustumCulled = false; zebra.receiveShadow = true; this.scene.add(zebra);
    }
  }

  // Rideau lumineux le long de la limite de la commune
  buildBoundaryCurtain() {
    const ring = this.boundary; if (!ring || ring.length < 3) return;
    const pos = [], uv = [], idx = [], H = 30; let acc = 0;
    for (let i = 0; i < ring.length; i++) {
      const [x, z] = ring[i], [nx, nz] = ring[(i + 1) % ring.length], l = Math.hypot(nx - x, nz - z), b = pos.length / 3;
      pos.push(x, 0, z, x, H, z, nx, 0, nz, nx, H, nz);
      uv.push(acc / 24, 0, acc / 24, 1, (acc + l) / 24, 0, (acc + l) / 24, 1); idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); acc += l;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const tex = canvasTex(64, 128, (x, W, H2) => {
      const gr = x.createLinearGradient(0, H2, 0, 0); gr.addColorStop(0, 'rgba(255,170,0,.85)'); gr.addColorStop(1, 'rgba(255,170,0,0)');
      x.fillStyle = gr; x.fillRect(0, 0, W, H2);
      x.fillStyle = 'rgba(0,0,0,.45)'; for (let k = -2; k < 5; k++) { x.beginPath(); x.moveTo(k * 16, H2); x.lineTo(k * 16 + 8, H2); x.lineTo(k * 16 + 40, H2 * 0.62); x.lineTo(k * 16 + 32, H2 * 0.62); x.fill(); }
    });
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }));
    m.frustumCulled = false; this.scene.add(m); this.curtain = m;
  }

  // ============================================================
  //  Visibilité par quartier et enseignes de commerces
  // ============================================================
  update(px, pz, radius) {
    const R = radius + CELL;
    for (const c of this.cells.values()) {
      const dx = (c.cx + 0.5) * CELL - px, dz = (c.cz + 0.5) * CELL - pz, d = Math.hypot(dx, dz), v = d < R;
      if (v !== c.vis) { c.vis = v; if (!v) c.group.visible = false; }
      // Une enseigne (CanvasTexture) n'est créée que pour un quartier proche ET réellement visible à l'écran.
      if (v && c.shops.length && c.group.visible) { if (d < 230 && !c.signs) this.makeSigns(c); else if (d > 330 && c.signs) this.dropSigns(c); }
    }
    this.ground.position.x = Math.round(px / 8) * 8; this.ground.position.z = Math.round(pz / 8) * 8;
  }

  // Frustum culling : un quartier n'est dessiné QUE s'il est dans le champ de la caméra.
  // Test des 8 coins de la cellule dans l'espace de projection (marge de 15 % pour éviter
  // tout clignotement sur les bords de l'écran). Les enseignes déjà créées sont conservées.
  cull(camera) {
    if (!camera) return;
    camera.updateMatrixWorld();
    if (!this._vp) this._vp = new THREE.Matrix4();
    this._vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const e = this._vp.elements, v = new THREE.Vector3(), M = 1.15;
    for (const cell of this.cells.values()) {
      if (!cell.built || !cell.vis) continue;
      let visible = false;
      const x0 = cell.cx * CELL, x1 = (cell.cx + 1) * CELL, z0 = cell.cz * CELL, z1 = (cell.cz + 1) * CELL;
      for (const yy of [0, 12]) {
        for (const xx of [x0, x1]) {
          for (const zz of [z0, z1]) {
            const cw = e[3] * xx + e[7] * yy + e[11] * zz + e[15];
            if (cw <= 0.01) continue;                         // derrière la caméra
            v.set(xx, yy, zz).applyMatrix4(this._vp);
            if (v.x > -M && v.x < M && v.y > -M && v.y < M && v.z > -M && v.z < M) { visible = true; break; }
          }
          if (visible) break;
        }
        if (visible) break;
      }
      if (visible !== cell.group.visible) cell.group.visible = visible;
      cell.offT = visible ? 0 : cell.offT + 1;
    }
    // Le collège est un groupe à part : même traitement quand il sort du champ.
    if (this.college && this.college.group) {
      const G = this.college.G;
      const far = Math.hypot(camera.position.x - G[0], camera.position.z - G[1]) > 180;
      let vis = !far;                                  // jamais de clignotement quand on est dans le collège
      if (far) {
        const cw = e[3] * G[0] + e[7] * 8 + e[11] * G[1] + e[15];
        if (cw > 0.01) { v.set(G[0], 8, G[1]).applyMatrix4(this._vp); vis = v.x > -1.7 && v.x < 1.7 && v.y > -1.7 && v.y < 1.7 && v.z > -1.7 && v.z < 1.7; }
      }
      this.college.group.visible = vis;
    }
  }

  makeSigns(c) {
    const g = new THREE.Group(); c.signs = g; c.group.add(g);
    for (const s of c.shops) {
      const e = this.facadeFor(s.x, s.z); if (!e) continue;
      const w = Math.min(7, Math.max(3.2, s.name.length * 0.42)), col = SHOP_COLORS[Math.floor(hash(s.name.length * 31 + s.name.charCodeAt(0)) * SHOP_COLORS.length)], ico = SHOP_ICON[s.type] || '';
      const tex = canvasTex(256, 64, (x, W, H) => {
        x.fillStyle = col; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 3; x.strokeRect(4, 4, W - 8, H - 8);
        x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
        let fs = 30; x.font = `700 ${fs}px sans-serif`; const maxW = W - 24 - (ico ? 34 : 0);
        while (x.measureText(s.name).width > maxW && fs > 12) { fs -= 2; x.font = `700 ${fs}px sans-serif`; }
        x.fillText(s.name, W / 2 + (ico ? 16 : 0), H / 2 + 2);
        if (ico) { x.font = '28px sans-serif'; x.fillText(ico, 26, H / 2 + 2); }
      }, false);
      const low = e.h < 4.6, signY = low ? Math.max(2.2, e.h - 0.7) : 3.25, grp = new THREE.Group(), ang = Math.atan2(e.nx, e.nz);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: tex })); sign.position.set(0, signY, 0.06); grp.add(sign);
      const glassW = Math.min(Math.max(e.len - 1, 2), 6.5), glass = new THREE.Mesh(new THREE.PlaneGeometry(glassW, 2.3), this.glassMat); glass.position.set(0, 1.25, 0.05); grp.add(glass);
      const door = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.1), new THREE.MeshStandardMaterial({ color: 0xd9d4c8 })); door.position.set(glassW / 2 - 0.9, 1.1, 0.07); grp.add(door);
      const aw = new THREE.Mesh(new THREE.BoxGeometry(glassW + 0.6, 0.08, 1.2), new THREE.MeshStandardMaterial({ color: new THREE.Color(col) })); aw.position.set(0, 2.75, 0.55); aw.rotation.x = 0.28; grp.add(aw);
      grp.position.set(e.x + e.nx * 0.03, 0, e.z + e.nz * 0.03); grp.rotation.y = ang; g.add(grp);
    }
  }
  dropSigns(c) {
    c.group.remove(c.signs);
    c.signs.traverse(o => { if (o.isMesh) { if (o.material.map) o.material.map.dispose(); if (o.material !== this.glassMat) o.material.dispose(); o.geometry.dispose(); } });
    c.signs = null;
  }

  // Façade du bâtiment qui contient (ou touche) le point, côté rue : position, normale sortante, longueur, hauteur
  facadeFor(x, z) {
    const rd = this.nearestRoad(x, z, 60, false);
    let bld = null, bd = 1e9;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const c = this.cells.get((Math.floor(x / CELL) + dx) + ',' + (Math.floor(z / CELL) + dz)); if (!c) continue;
      for (const s of c.solids) {
        if (s.custom || x < s.bb[0] - 8 || x > s.bb[2] + 8 || z < s.bb[1] - 8 || z > s.bb[3] + 8) continue;
        let d = 0;
        if (!pointInPoly(x, z, s.poly)) {
          d = 1e9; const p = s.poly;
          for (let i = 0; i < p.length; i++) { const [qx, qz] = closestOnSeg(x, z, p[i][0], p[i][1], p[(i + 1) % p.length][0], p[(i + 1) % p.length][1]); d = Math.min(d, Math.hypot(qx - x, qz - z)); }
        }
        if (d < bd) { bd = d; bld = s; }
      }
    }
    if (!bld || bd > 8) return null;
    const tx = rd ? rd.x : x, tz = rd ? rd.z : z, p = bld.poly; let best = null, bdd = 1e9;
    for (let i = 0; i < p.length; i++) {
      const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], len = Math.hypot(bx - ax, bz - az); if (len < 3) continue;
      const [qx, qz] = closestOnSeg(tx, tz, ax, az, bx, bz), d = Math.hypot(qx - tx, qz - tz);
      if (d < bdd) {
        const t = closestOnSeg(x, z, ax, az, bx, bz)[2], tt = Math.max(1.8 / len, Math.min(1 - 1.8 / len, t)), ex = ax + (bx - ax) * tt, ez = az + (bz - az) * tt;
        let nx = -(bz - az) / len, nz = (bx - ax) / len;
        if (pointInPoly(ex + nx * 0.5, ez + nz * 0.5, p)) { nx = -nx; nz = -nz; }
        bdd = d; best = { x: ex, z: ez, nx, nz, len, h: bld.h };
      }
    }
    return best;
  }

  // Route la plus proche (3×3 quartiers) : point, largeur, direction unitaire
  nearestRoad(x, z, maxD, carOnly) {
    let best = null, bd = maxD;
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), rr = Math.max(1, Math.ceil(maxD / CELL));
    for (let dx = -rr; dx <= rr; dx++) for (let dz = -rr; dz <= rr; dz++) {
      const c = this.cells.get((cx + dx) + ',' + (cz + dz)); if (!c) continue;
      for (const s of c.segs) {
        if (carOnly && !s[5]) continue;
        const [qx, qz] = closestOnSeg(x, z, s[0], s[1], s[2], s[3]), d = Math.hypot(qx - x, qz - z);
        if (d < bd) { const l = Math.hypot(s[2] - s[0], s[3] - s[1]) || 1; bd = d; best = { x: qx, z: qz, d, w: s[4], dx: (s[2] - s[0]) / l, dz: (s[3] - s[1]) / l, seg: s }; }
      }
    }
    return best;
  }

  // ============================================================
  //  Collisions
  // ============================================================
  resolve(x, z, r) {
    for (let it = 0; it < 3; it++) {
      let moved = false;
      for (let ddx = -1; ddx <= 1; ddx++) for (let ddz = -1; ddz <= 1; ddz++) {
        const c = this.cells.get((Math.floor(x / CELL) + ddx) + ',' + (Math.floor(z / CELL) + ddz)); if (!c) continue;
        for (const s of c.solids) {
          const bb = s.bb; if (x < bb[0] - r || x > bb[2] + r || z < bb[1] - r || z > bb[3] + r) continue;
          const p = s.poly; let bd = 1e9, bx = 0, bz = 0;
          for (let i = 0; i < p.length; i++) {
            const [ax, az] = p[i], [ex, ez] = p[(i + 1) % p.length], [qx, qz] = closestOnSeg(x, z, ax, az, ex, ez), d = Math.hypot(qx - x, qz - z);
            if (d < bd) { bd = d; bx = qx; bz = qz; }
          }
          const inside = pointInPoly(x, z, p);
          if (inside || bd < r) {
            let nx = bx - x, nz = bz - z; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
            const push = inside ? bd + r : r - bd, sg = inside ? 1 : -1;
            x += nx * sg * push; z += nz * sg * push; moved = true;
          }
        }
      }
      if (!moved) break;
    }
    return [x, z];
  }
  isFree(x, z, margin = 1.5) {
    const c = this.cellGet(x, z); if (!c) return true;
    for (const s of c.solids) {
      if (x < s.bb[0] - margin || x > s.bb[2] + margin || z < s.bb[1] - margin || z > s.bb[3] + margin) continue;
      if (pointInPoly(x, z, s.poly)) return false;
      const p = s.poly;
      for (let i = 0; i < p.length; i++) { const [a, b] = p[i], [e, f] = p[(i + 1) % p.length], [qx, qz] = closestOnSeg(x, z, a, b, e, f); if (Math.hypot(qx - x, qz - z) < margin) return false; }
    }
    return true;
  }
  findFree(x, z, maxR = 90) {
    if (this.isFree(x, z)) return [x, z];
    for (let r = 3; r <= maxR; r += 3) for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (this.isFree(px, pz)) return [px, pz]; }
    return [x, z];
  }

  // ============================================================
  //  Lieux réels de Douai trouvés dans les données (par nom)
  // ============================================================
  locate(key) {
    const G = this.college ? this.college.G : [0, 0];
    const SPEC = {
      gare: [{ k: ['station'] }, { re: /gare/, k: ['poi', 'building'] }],
      mairie: [{ re: /h[ôo]tel de ville|mairie/, k: ['poi', 'building'] }],
      beffroi: [{ re: /beffroi/ }],
      place: [{ re: /place d.armes/ }, { re: /place saint.am[ée]/ }, { re: /^place /, k: ['road'] }],
      scarpe: [{ re: /scarpe/, k: ['water'] }, { re: /scarpe/ }],
      parc: [{ re: /parc|jardin|square/, k: ['green'] }]
    };
    const FB = { gare: [330, -260], mairie: [-260, -180], beffroi: [-270, -160], place: [-180, 120], scarpe: [-120, 280], parc: [250, 300] };
    for (const sp of SPEC[key] || []) {
      let best = null, bd = 1e12;
      for (const n of this.named) {
        if (sp.re && !sp.re.test(n.n)) continue; if (sp.k && !sp.k.includes(n.k)) continue;
        let x = n.x, z = n.z;
        if (n.pts) { let md = 1e12; for (let i = 0; i < n.pts.length - 1; i++) { const q = closestOnSeg(G[0], G[1], n.pts[i][0], n.pts[i][1], n.pts[i + 1][0], n.pts[i + 1][1]); const dd = Math.hypot(q[0] - G[0], q[1] - G[1]); if (dd < md) { md = dd; x = q[0]; z = q[1]; } } }
        const d = Math.hypot(x - G[0], z - G[1]);
        if (d > 120 && d < bd) { bd = d; best = [x, z]; }
      }
      if (best) return this.findFree(best[0], best[1]);
    }
    const f = FB[key] || [200, 200]; return this.findFree(G[0] + f[0], G[1] + f[1]);
  }

  // ============================================================
  //  Collège Saint-Jean : entrée des élèves au 229 avenue du Maréchal Leclerc
  // ============================================================
  addExclusionOBB(cx, cz, theta, hw, hd0, hd1) {
    const s = Math.sin(theta), c = Math.cos(theta);
    const corners = [[-hw, -hd0], [hw, -hd0], [hw, hd1], [-hw, hd1]].map(([lx, lz]) => [cx + lx * c + lz * s, cz - lx * s + lz * c]);
    this.exclusions.push({ cx, cz, theta, hw, hd0, hd1, aabb: bboxOf(corners) });
  }
  excluded(poly, bb) {
    for (const e of this.exclusions) {
      if (bb[2] < e.aabb[0] || bb[0] > e.aabb[2] || bb[3] < e.aabb[1] || bb[1] > e.aabb[3]) continue;
      const s = Math.sin(e.theta), c = Math.cos(e.theta);
      for (const [x, z] of poly) { const dx = x - e.cx, dz = z - e.cz, lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) <= e.hw && lz >= -e.hd0 && lz <= e.hd1) return true; }
      for (let lx = -e.hw; lx <= e.hw; lx += 3) for (let lz = -e.hd0; lz <= e.hd1; lz += 3) { if (pointInPoly(e.cx + lx * c + lz * s, e.cz - lx * s + lz * c, poly)) return true; }
    }
    return false;
  }

  // Point de la chaussée le plus proche de `from` (option : nom de rue filtré par expression régulière)
  roadClosest(from, maxD, re) {
    let best = null, bd = maxD;
    for (const r of this.rd) {
      if (!CAR_TYPES.has(r.t.highway) || (re && !re.test(r.t.name || ''))) continue;
      for (let i = 0; i < r.pts.length - 1; i++) {
        const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1], q = closestOnSeg(from[0], from[1], ax, az, bx, bz), d = Math.hypot(q[0] - from[0], q[1] - from[1]);
        if (d < bd) { bd = d; best = { x: q[0], z: q[1], w: r.w, dx: bx - ax, dz: bz - az, name: r.t.name || '' }; }
      }
    }
    return best;
  }

  buildCollegeLayout() {
    const C = CONFIG.college, re = new RegExp(C.rue, 'i');
    const E = this.collegeHint ? proj(this.collegeHint.lat, this.collegeHint.lon) : null, from = E || [0, 0];
    // route sur laquelle s'ouvre l'entrée : d'abord une voie « Leclerc », sinon la route la plus proche
    let via = '', road = null;
    if (E) { road = this.roadClosest(from, 90, re) || this.roadClosest(from, 45); via = this.collegeHint.via; }
    if (!road) { road = this.roadClosest(from, 450, re); if (road) via = 'voie « ' + road.name + ' » la plus proche du collège (estimation)'; }
    if (!road) { road = this.roadClosest(from, 150); via = via || 'route la plus proche (estimation)'; }
    let d = [0, 1], G;
    if (road) {
      const sl = Math.hypot(road.dx, road.dz) || 1, tx = road.dx / sl, tz = road.dz / sl;
      let nx = -tz, nz = tx;
      if (nx * (road.x - from[0]) + nz * (road.z - from[1]) < 0) { nx = -nx; nz = -nz; }     // la normale pointe de l'école vers la rue
      d = [nx, nz];
      G = [road.x - nx * (road.w / 2 + 3.2), road.z - nz * (road.w / 2 + 3.2)];
      if (E) { const s = Math.max(-25, Math.min(25, (E[0] - G[0]) * tx + (E[1] - G[1]) * tz)); G = [G[0] + tx * s, G[1] + tz * s]; }   // portail aligné sur le numéro 229
    } else G = [0, 9];
    const th = Math.atan2(d[0], d[1]), s = Math.sin(th), c = Math.cos(th);
    const L2W = (lx, lz) => [G[0] + lx * c + lz * s, G[1] - lx * s + lz * c];
    // Emprise réelle de l'établissement (OpenStreetMap) : sert à respecter ses proportions.
    let site = null;
    if (this.schoolSites.length) {
      let best = null;
      for (const s of this.schoolSites) {
        const o = obb(s.poly); if (!o) continue;
        const area = Math.abs(polyArea(s.poly));
        if (!best || area > best.area) best = { o, area, poly: s.poly };
      }
      if (best) site = { w: best.o.hu * 2, h: best.o.hv * 2, ang: best.o.ang, cx: best.o.cx, cz: best.o.cz, poly: best.poly };
    }
    this.college = { G, th, L2W, d, via, street: road ? road.name : '', spawn: L2W(0, 2.4), npc: L2W(3.5, -14), workshop: L2W(0.6, -30), terminal: L2W(-3.1, -26.5), yaw: th, hint: !!E, site };
    this.addExclusionOBB(G[0], G[1], th, 13.5, 37, 3);
  }

  buildCollegeMeshes() {
    const C = this.college, g = new THREE.Group(); g.position.set(C.G[0], 0, C.G[1]); g.rotation.y = C.th; this.root.add(g);
    const stone = new THREE.MeshStandardMaterial({ color: 0xcfc6b2, roughness: 0.9 }), brick = this.wallMat;
    const iron = new THREE.MeshStandardMaterial({ color: 0x1f3d2e, roughness: 0.5, metalness: 0.5 });
    const wood = new THREE.MeshStandardMaterial({ color: 0x6b3f22, roughness: 0.8 }), dark = new THREE.MeshStandardMaterial({ color: 0x151a22 });
    const box = (w, h, d, x, y, z, mat, rotY = 0) => {
      const geo = new THREE.BoxGeometry(w, h, d); if (mat === brick) { meterUV(geo, w, h, d); colorize(geo, 0xb5543a); }
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = rotY; m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
    };
    const solid = (lx, lz, hw, hd) => { const pts = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([a, b]) => C.L2W(lx + a, lz + b)); this.addSolid(pts, bboxOf(pts), true, 9); };
    const plane = (w, h, x, y, z, tex, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex })); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };

    // ----- mur de façade et portail OUVERT (entrée des élèves) -----
    box(8.1, 4, 0.8, -7.95, 2, 0, brick); box(8.1, 4, 0.8, 7.95, 2, 0, brick); solid(-7.95, 0, 4.05, 0.5); solid(7.95, 0, 4.05, 0.5);
    box(1.2, 5, 1.2, -3.3, 2.5, 0, stone); box(1.2, 5, 1.2, 3.3, 2.5, 0, stone); solid(-3.3, 0, 0.6, 0.6); solid(3.3, 0, 0.6, 0.6);
    box(8.2, 0.5, 1.3, 0, 5.25, 0, stone);
    plane(7.6, 1.4, 0, 6.2, 0.7, canvasTex(512, 96, (x, W, H) => {
      x.fillStyle = '#12306a'; x.fillRect(0, 0, W, H); x.fillStyle = '#f2c14e'; x.fillRect(0, 0, W, 6); x.fillRect(0, H - 6, W, 6);
      x.fillStyle = '#fff'; x.font = '700 36px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('COLLÈGE SAINT-JEAN · DOUAI', W / 2, H / 2 + 2, W - 28);
    }, false));
    plane(1.3, 0.62, -3.3, 2.1, 0.64, canvasTex(256, 120, (x, W, H) => {
      x.fillStyle = '#f4f1e8'; x.fillRect(0, 0, W, H); x.strokeStyle = '#12306a'; x.lineWidth = 8; x.strokeRect(5, 5, W - 10, H - 10);
      x.fillStyle = '#12306a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 64px sans-serif'; x.fillText('229', W / 2, H * 0.36); x.font = '700 20px sans-serif'; x.fillText('AV. DU MARÉCHAL LECLERC', W / 2, H * 0.74, W - 18);
    }, false));
    plane(1.3, 0.5, 3.3, 2.1, 0.64, canvasTex(256, 100, (x, W, H) => {
      x.fillStyle = '#12306a'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 30px sans-serif'; x.fillText('ENTRÉE', W / 2, H * 0.33, W - 18); x.fillText('DES ÉLÈVES', W / 2, H * 0.7, W - 18);
    }, false));
    for (const side of [-1, 1]) {      // vantaux du portail grands ouverts, rabattus vers la cour (≈ 100°)
      const hinge = new THREE.Group(); hinge.position.set(side * 2.7, 0, 0); hinge.rotation.y = (side < 0 ? 1 : -1) * 1.75;
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.2, 0.1), iron); leaf.position.set(-side * 1.3, 1.7, 0); hinge.add(leaf);
      for (let k = -5; k <= 5; k++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 3.0, 0.14), iron); bar.position.set(-side * 1.3 + k * 0.22, 1.7, 0); hinge.add(bar); }
      g.add(hinge);
    }

    // ----- cour -----
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshStandardMaterial({ color: 0xa9a59b, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.05, -12); floor.receiveShadow = true; g.add(floor);
    box(0.8, 3.5, 22, -12, 1.75, -11.5, brick); box(0.8, 3.5, 22, 12, 1.75, -11.5, brick); solid(-12, -11.5, 0.5, 11); solid(12, -11.5, 0.5, 11);

    // ----- bâtiment principal : porte principale OUVERTE sur le hall -----
    box(8, 9, 12, -8, 4.5, -28, brick); box(8, 9, 12, 8, 4.5, -28, brick); box(8, 5, 12, 0, 6.5, -28, brick);
    box(24.6, 0.6, 12.6, 0, 9.3, -28, new THREE.MeshStandardMaterial({ color: 0x4b4f58 }));
    solid(-8, -28, 4, 6); solid(8, -28, 4, 6); solid(0, -33.8, 4, 0.5);
    const tiles = canvasTex(64, 64, (x, W, H) => { x.fillStyle = '#d9d1bf'; x.fillRect(0, 0, W, H); x.fillStyle = '#b9ae96'; x.fillRect(0, 0, W / 2, H / 2); x.fillRect(W / 2, H / 2, W / 2, H / 2); });
    tiles.repeat.set(4, 6);
    const hall = new THREE.Mesh(new THREE.PlaneGeometry(8, 12), new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    hall.rotation.x = -Math.PI / 2; hall.position.set(0, 0.07, -28); hall.receiveShadow = true; g.add(hall);
    box(8, 4, 0.2, 0, 2, -33.8, new THREE.MeshStandardMaterial({ color: 0xece6d6 }));
    for (const side of [-1, 1]) {      // porte principale à deux battants, ouverte contre les murs du hall
      const hinge = new THREE.Group(); hinge.position.set(side * 3.9, 0, -22.1); hinge.rotation.y = (side < 0 ? 1 : -1) * 1.65;
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(2, 3.6, 0.08), wood); leaf.position.set(-side * 1.0, 1.9, 0); hinge.add(leaf); g.add(hinge);
    }
    for (const x of [-3.7, 3.7]) { const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 4, 12), stone); col.position.set(x, 2, -21.2); col.castShadow = true; g.add(col); }
    box(8.8, 0.3, 2, 0, 4.15, -21.3, stone);
    plane(6, 1, 0, 6.6, -21.95, canvasTex(512, 85, (x, W, H) => { x.fillStyle = '#12306a'; x.fillRect(0, 0, W, H); x.fillStyle = '#ffd166'; x.font = '700 34px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('INSTITUTION SAINT-JEAN', W / 2, H / 2 + 2, W - 28); }, false));
    for (const x of [-8, 8]) {         // portes latérales entrouvertes
      box(1.5, 2.4, 0.3, x, 1.2, -22.05, dark);
      const hinge = new THREE.Group(); hinge.position.set(x - 0.7, 0, -21.95); hinge.rotation.y = -1.15;
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.3, 0.06), wood); leaf.position.set(0.7, 1.2, 0); hinge.add(leaf); g.add(hinge);
    }

    // ----- atelier de technologie, borne d'entraînement, casiers -----
    plane(4, 1, 0, 3.55, -33.55, canvasTex(256, 64, (x, W, H) => { x.fillStyle = '#1b1f2a'; x.fillRect(0, 0, W, H); x.fillStyle = '#ffd166'; x.font = '700 24px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ATELIER TECHNOLOGIE', W / 2, H / 2, W - 16); }, false));
    const oak = new THREE.MeshStandardMaterial({ color: 0x9b6a3c, roughness: 0.8 });
    box(3.4, 0.12, 1.2, 0, 0.95, -31, oak); box(0.15, 0.95, 1.0, -1.6, 0.47, -31, oak); box(0.15, 0.95, 1.0, 1.6, 0.47, -31, oak);
    box(0.5, 0.5, 0.5, -1, 1.25, -31, new THREE.MeshStandardMaterial({ color: 0xffbe0b })); box(0.4, 0.15, 0.8, 0.8, 1.05, -31, new THREE.MeshStandardMaterial({ color: 0x2b83ff }));
    plane(4.4, 1.8, 0, 1.9, -33.65, canvasTex(256, 128, (x, W, H) => { x.fillStyle = '#f7f7f2'; x.fillRect(0, 0, W, H); x.fillStyle = '#1b6ca8'; x.font = '700 18px sans-serif'; x.fillText('Besoin → Fonctions → Prototype', 14, 36, W - 28); x.fillStyle = '#c0392b'; x.fillText('Alimenter · Distribuer · Convertir', 14, 70, W - 28); x.fillStyle = '#27ae60'; x.fillText('Acquérir · Traiter · Communiquer', 14, 104, W - 28); }, false));
    box(0.5, 1.6, 0.9, -3.6, 0.8, -26.5, new THREE.MeshStandardMaterial({ color: 0x20304f, roughness: 0.5, metalness: 0.4 }));
    plane(0.8, 0.5, -3.34, 1.35, -26.5, canvasTex(128, 80, (x, W, H) => { x.fillStyle = '#06101f'; x.fillRect(0, 0, W, H); x.fillStyle = '#00e5ff'; x.font = '700 15px sans-serif'; x.textAlign = 'center'; x.fillText('BORNE', W / 2, 28, W - 12); x.fillText('D’ENTRAÎNEMENT', W / 2, 52, W - 12); }, false), Math.PI / 2);
    for (let k = 0; k < 6; k++) box(0.5, 1.8, 0.45, 3.7, 0.9, -24.2 - k * 0.5, new THREE.MeshStandardMaterial({ color: k % 2 ? 0x2e86de : 0x34495e, roughness: 0.6 }));
    const lamp = new THREE.PointLight(0xfff2d0, 40, 22); lamp.position.set(0, 3.4, -28); g.add(lamp);

    // ----- proportions réelles de l'emprise OSM (235 × 138 m) -----
    if (C.site) {
      const ratio = C.site.w / C.site.h, halfW = Math.min(58, Math.max(24, C.site.w * 0.22)), halfD = halfW / ratio;
      // Bâtiments réduits pour ne pas déborder sur la route (z >= 0)
      const wingD = Math.min(22, Math.max(18, halfD * 1.2));
      for (const sx of [-1, 1]) box(9, 8.5, wingD, sx * 16.5, 4.25, -12 - wingD / 4, brick);
      box(halfW * 2, 7.5, 9, 0, 3.75, -12 - wingD / 2 - 4.5, brick);
      box(halfW * 2, 0.5, 10, 0, 7.75, -12 - wingD / 2 - 4.5, new THREE.MeshStandardMaterial({ color: 0x4b4f58 }));
    }

    // ----- drapeaux dessinés en vectoriel à l'entrée : France, Europe, Angleterre -----
    const flagCanvas = kind => canvasTex(192, 128, (c2, W, H) => {
      c2.fillStyle = '#fff'; c2.fillRect(0, 0, W, H);
      if (kind === 'fr') {
        ['#0055a4', '#fff', '#ef4135'].forEach((col, i) => { c2.fillStyle = col; c2.fillRect(i * W / 3, 0, W / 3, H); });
      } else if (kind === 'eu') {
        c2.fillStyle = '#003399'; c2.fillRect(0, 0, W, H);
        c2.fillStyle = '#ffcc00'; c2.font = '700 17px sans-serif'; c2.textAlign = 'center'; c2.textBaseline = 'middle';
        for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 - Math.PI / 2; c2.fillText('★', W / 2 + Math.cos(a) * W * 0.24, H / 2 + Math.sin(a) * H * 0.3); }
      } else {
        c2.fillStyle = '#fff'; c2.fillRect(0, 0, W, H);
        c2.fillStyle = '#ce1124'; c2.fillRect(W * 0.44, 0, W * 0.12, H); c2.fillRect(0, H * 0.42, W, H * 0.16);
      }
    }, false);
    const flag = (kind, x) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 7, 6), new THREE.MeshStandardMaterial({ color: 0xb9bcc2, metalness: 0.7 })); pole.position.set(x, 3.5, 0.8); g.add(pole);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.26), new THREE.MeshBasicMaterial({ map: flagCanvas(kind), side: THREE.DoubleSide })); f.position.set(x + 1.02, 6.15, 0.8); g.add(f);
    };
    flag('fr', -10.4); flag('eu', -8.5); flag('uk', -6.6);

    // ----- blason de Saint-Jean : écu bleu à l'aigle d'or, au-dessus du portail -----
    const arms = canvasTex(256, 320, (c2, W, H) => {
      c2.clearRect(0, 0, W, H);
      c2.beginPath(); c2.moveTo(16, 14); c2.lineTo(W - 16, 14); c2.lineTo(W - 16, H * 0.6);
      c2.quadraticCurveTo(W - 20, H * 0.87, W / 2, H - 10); c2.quadraticCurveTo(20, H * 0.87, 16, H * 0.6); c2.closePath();
      c2.fillStyle = '#12306a'; c2.fill(); c2.strokeStyle = '#f2c14e'; c2.lineWidth = 9; c2.stroke();
      c2.fillStyle = '#f2c14e'; c2.beginPath();
      c2.moveTo(W / 2, H * 0.24); c2.lineTo(W * 0.7, H * 0.34); c2.lineTo(W * 0.63, H * 0.44); c2.lineTo(W * 0.74, H * 0.47);
      c2.lineTo(W * 0.58, H * 0.66); c2.lineTo(W / 2, H * 0.55); c2.lineTo(W * 0.42, H * 0.66); c2.lineTo(W * 0.26, H * 0.47);
      c2.lineTo(W * 0.37, H * 0.44); c2.lineTo(W * 0.3, H * 0.34); c2.closePath(); c2.fill();
      c2.fillStyle = '#12306a'; c2.beginPath(); c2.arc(W / 2, H * 0.31, 9, 0, Math.PI * 2); c2.fill();
      c2.fillStyle = '#fff'; c2.font = '700 22px serif'; c2.textAlign = 'center'; c2.fillText('SAINT-JEAN', W / 2, H * 0.79, W - 30);
    }, false);
    const shield = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.75), new THREE.MeshBasicMaterial({ map: arms, transparent: true, side: THREE.DoubleSide }));
    shield.position.set(0, 7.7, 0.85); g.add(shield);
    for (const x of [-6, 6]) { box(2.2, 0.08, 0.5, x, 0.5, -17, oak); box(0.1, 0.5, 0.4, x - 0.9, 0.25, -17, oak); box(0.1, 0.5, 0.4, x + 0.9, 0.25, -17, oak); }
    for (const [x, z] of [[-10, -9], [10, -9], [-10, -19], [10, -19]]) {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 2.6, 7), new THREE.MeshStandardMaterial({ color: 0x6b4a2d })); tr.position.set(x, 1.3, z); tr.castShadow = true; g.add(tr);
      const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(2, 0), new THREE.MeshStandardMaterial({ color: 0x4a8a3d, flatShading: true })); cr.position.set(x, 3.9, z); cr.castShadow = true; g.add(cr);
    }
    this.college.group = g; this.collegeLamp = lamp;
  }

  // ============================================================
  //  Chemins pour piétons / voitures
  // ============================================================
  randomPath(px, pz, radius, carOnly) {
    const cx = Math.floor(px / CELL), cz = Math.floor(pz / CELL), rr = Math.ceil(radius / CELL), list = [];
    for (let dx = -rr; dx <= rr; dx++) for (let dz = -rr; dz <= rr; dz++) { const c = this.cells.get((cx + dx) + ',' + (cz + dz)); if (!c) continue; for (const p of c.paths) if (carOnly ? (p.car && p.w >= 6) : p.w >= 2) list.push(p); }
    return list.length ? list[Math.floor(Math.random() * list.length)] : null;
  }
}

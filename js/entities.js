// ============================================================
//  Personnages (style « GTA » low-poly), véhicules, drones, objets de jeu
// ============================================================
import * as THREE from 'three';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });

export function makeHuman(o = {}) {
  const skin = o.skin ?? 0xe0ac86, top = o.top ?? 0xff7a1a, pants = o.pants ?? 0x2f3d57, shoes = o.shoes ?? 0xf2f2f2, hair = o.hair ?? 0x2a1d14;
  const g = new THREE.Group();
  const mk = (w, h, d, c, x, y, z, parent = g, extra = {}) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c, extra)); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
  const legL = new THREE.Group(), legR = new THREE.Group(), armL = new THREE.Group(), armR = new THREE.Group();
  legL.position.set(-0.13, 0.92, 0); legR.position.set(0.13, 0.92, 0); armL.position.set(-0.35, 1.52, 0); armR.position.set(0.35, 1.52, 0);
  for (const l of [legL, legR]) {
    mk(0.22, 0.82, 0.24, pants, 0, -0.42, 0, l); mk(0.24, 0.12, 0.36, shoes, 0, -0.88, 0.06, l);
    if (o.hero) mk(0.25, 0.04, 0.38, 0x1b1b1b, 0, -0.935, 0.06, l);                       // semelle de basket
  }
  for (const a of [armL, armR]) {
    mk(0.16, 0.56, 0.18, top, 0, -0.26, 0, a); mk(0.14, 0.14, 0.16, skin, 0, -0.62, 0, a);
    if (o.hero) mk(0.175, 0.06, 0.195, 0xffffff, 0, -0.5, 0, a);                          // poignet de la veste
  }
  g.add(legL, legR, armL, armR);
  mk(0.52, 0.64, 0.3, top, 0, 1.24, 0);
  if (o.hero) {
    mk(0.54, 0.07, 0.32, 0xffffff, 0, 1.42, 0); mk(0.54, 0.07, 0.32, 0xffffff, 0, 1.3, 0);    // bandes blanches du blouson
    mk(0.5, 0.14, 0.32, 0x1a1a1a, 0, 0.94, 0);                                                // ceinture
    mk(0.03, 0.6, 0.02, 0x222222, 0, 1.24, 0.156);                                            // fermeture éclair
    mk(0.4, 0.16, 0.16, top, 0, 1.52, -0.17);                                                 // capuche
    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 6, 16), M(0xffc83d, { metalness: 0.9, roughness: 0.25 })); chain.position.set(0, 1.46, 0.16); chain.rotation.x = Math.PI / 2.4; g.add(chain);   // chaîne dorée
    mk(0.42, 0.5, 0.2, 0x2b2f3a, 0, 1.25, -0.25); mk(0.3, 0.2, 0.05, 0xff7a1a, 0, 1.1, -0.36); // sac à dos de collégien
  } else if (o.bag) mk(0.36, 0.42, 0.18, o.bag, 0, 1.25, -0.24);
  mk(0.3, 0.3, 0.3, skin, 0, 1.72, 0);
  mk(0.05, 0.07, 0.06, skin, 0, 1.7, 0.18); mk(0.04, 0.08, 0.05, skin, -0.17, 1.72, 0); mk(0.04, 0.08, 0.05, skin, 0.17, 1.72, 0);   // nez et oreilles
  if (o.hero) {
    mk(0.34, 0.12, 0.36, 0x14151a, 0, 1.9, 0); mk(0.3, 0.03, 0.2, 0x14151a, 0, 1.87, 0.25);      // casquette et visière
    mk(0.3, 0.1, 0.08, hair, 0, 1.78, -0.16);                                                 // cheveux sous la casquette
    mk(0.32, 0.07, 0.04, 0x050505, 0, 1.74, 0.16, g, { metalness: 0.6 });                     // lunettes noires
  } else mk(0.32, 0.1, 0.32, hair, 0, 1.9, 0);
  return { group: g, legL, legR, armL, armR };
}
export function animHuman(h, speed, t) {
  const a = Math.sin(t * (5 + speed * 1.0)) * Math.min(speed / 6, 1) * 0.9;
  h.legL.rotation.x = a; h.legR.rotation.x = -a; h.armL.rotation.x = -a; h.armR.rotation.x = a;
}
export function randomNPC() {
  const tops = [0x2e86de, 0xee5253, 0x10ac84, 0xf6b93b, 0x8e44ad, 0xecf0f1, 0x34495e], pants = [0x2f3d57, 0x1e272e, 0x57606f, 0x6d4c41];
  const skins = [0xf1c8a5, 0xe0ac86, 0xc68642, 0x8d5524, 0xffdbac];
  const p = a => a[Math.floor(Math.random() * a.length)];
  return makeHuman({ top: p(tops), pants: p(pants), skin: p(skins), hair: p([0x2a1d14, 0x6b4a2d, 0xc9a66b, 0x111111]), bag: Math.random() < 0.35 ? p([0x2b2f3a, 0x8e44ad, 0x16a085, 0xc0392b]) : 0 });
}

// Texture du panneau « VTC » (une seule fois, partagée par toutes les voitures du joueur).
let vtcTex = null;
function vtcTexture() {
  if (vtcTex) return vtcTex;
  const c = document.createElement('canvas'); c.width = 256; c.height = 72;
  const x = c.getContext('2d');
  x.fillStyle = '#101a2e'; x.fillRect(0, 0, 256, 72);
  x.strokeStyle = '#66e3ff'; x.lineWidth = 4; x.strokeRect(3, 3, 250, 66);
  x.fillStyle = '#bff4ff'; x.font = '700 46px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('VTC', 128, 38);
  vtcTex = new THREE.CanvasTexture(c); vtcTex.colorSpace = THREE.SRGBColorSpace;
  return vtcTex;
}

export function makeCar(color = 0xd94040, vtc = false) {
  const g = new THREE.Group(), wheels = [];
  const b = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.6, 4.2), M(color, { metalness: 0.5, roughness: 0.35 })); b.position.y = 0.65; b.castShadow = true; g.add(b);
  const c = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.55, 2.2), M(0x1b2733, { metalness: 0.7, roughness: 0.15 })); c.position.set(0, 1.2, -0.2); c.castShadow = true; g.add(c);
  for (const [x, z] of [[-0.95, 1.35], [0.95, 1.35], [-0.95, -1.35], [0.95, -1.35]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 14), M(0x111111)); w.rotation.z = Math.PI / 2; w.position.set(x, 0.38, z); g.add(w); wheels.push(w);
  }
  for (const x of [-0.6, 0.6]) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.1), new THREE.MeshStandardMaterial({ color: 0xfff6c0, emissive: 0x665a20 })); h.position.set(x, 0.7, 2.12); g.add(h);
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.1), new THREE.MeshStandardMaterial({ color: 0xaa1111, emissive: 0x550000 })); t.position.set(x, 0.7, -2.12); g.add(t);
  }
  if (vtc) {
    // Seules les voitures que le joueur peut prendre portent la signalétique VTC.
    const signMat = new THREE.MeshBasicMaterial({ map: vtcTexture(), side: THREE.DoubleSide, transparent: true });
    for (const z of [0.34, -0.34]) {
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.34), signMat); sign.position.set(0, 1.74, z);
      if (z < 0) sign.rotation.y = Math.PI;
      g.add(sign);
    }
    for (const x of [-0.96, 0.96]) {
      const decal = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.26), signMat); decal.position.set(x, 0.82, 0);
      decal.rotation.y = x < 0 ? -Math.PI / 2 : Math.PI / 2;
      g.add(decal);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.5), M(0x121c30, { emissive: 0x0d3f5c })); roof.position.set(0, 1.62, 0); g.add(roof);
    const label = makeLabel('VTC', '#8be9ff'); label.position.set(0, 2.45, 0); label.scale.set(2.2, 0.55, 1); g.add(label);
  }
  return { group: g, wheels };
}

// Suit un chemin (rue) : voitures et piétons
export class Follower {
  constructor(path, mesh, speed, offset) {
    this.path = path; this.mesh = mesh; this.speed = speed; this.off = offset;
    this.i = Math.floor(Math.random() * Math.max(1, path.pts.length - 1)); this.t = Math.random(); this.dir = Math.random() < 0.5 ? 1 : -1;
    this.x = 0; this.z = 0; this.h = 0; this.pause = 0; this.done = false; this.place();
  }
  place() {
    const p = this.path.pts, a = p[this.i], b = p[Math.min(this.i + 1, p.length - 1)], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz) || 1;
    const fx = dx / len * this.dir, fz = dz / len * this.dir;
    this.x = a[0] + dx * this.t - fz * this.off; this.z = a[1] + dz * this.t + fx * this.off;
    this.h = Math.atan2(fx, fz); this.len = len;
  }
  step(dt) {
    if (this.done || this.pause > 0) { if (this.pause > 0) this.pause -= dt; return; }
    const n = this.path.pts.length - 1; if (n < 1) return;
    let dist = this.speed * dt, guard = 0;
    while (dist > 0 && guard++ < 12) {
      const len = this.len || 1, remain = this.dir > 0 ? (1 - this.t) * len : this.t * len;
      if (dist < remain) { this.t += this.dir * dist / len; break; }
      dist -= remain;
      if (this.dir > 0) {
        if (this.i >= n - 1) { this.t = 1; this.done = true; return; }   // fin de rue : pas de demi-tour
        this.i++; this.t = 0;
      } else {
        if (this.i <= 0) { this.t = 0; this.done = true; return; }
        this.i--; this.t = 1;
      }
      this.place();                                                     // met à jour la longueur du nouveau tronçon
    }
    this.place();
    this.mesh.position.set(this.x, 0, this.z); this.mesh.rotation.y = this.h;
  }
}

export function makeDrone() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), M(0x20232b, { metalness: 0.8, roughness: 0.3 })));
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2040 })); eye.position.z = 0.34; g.add(eye);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 6, 20), new THREE.MeshBasicMaterial({ color: 0xff2040 })); ring.rotation.x = Math.PI / 2; g.add(ring);
  g.userData.ring = ring; return g;
}

export function makePillar(color = 0x00e5ff, h = 18) {
  const g = new THREE.Group();
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, h, 16, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  col.position.y = h / 2; g.add(col);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.12, 8, 32), new THREE.MeshBasicMaterial({ color, fog: false })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.2; g.add(ring);
  g.userData.ring = ring; return g;
}

export function makeResource(type, colorHex) {
  const g = new THREE.Group(), mat = M(colorHex);
  if (type === 'bois') { for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.07, 0.22), mat); p.position.set(0, 0.1 + i * 0.09, (i - 1) * 0.25); p.rotation.y = (i - 1) * 0.15; g.add(p); } }
  else if (type === 'plastique') { for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.5, 10), M(colorHex, { transparent: true, opacity: 0.8 })); b.position.set(i * 0.3 - 0.3, 0.25, 0); g.add(b); } }
  else if (type === 'metal') { const b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 0.5), M(colorHex, { metalness: 0.8, roughness: 0.4 })); b.position.y = 0.2; b.rotation.y = 0.5; g.add(b); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 6), M(0x7f6a55, { metalness: 0.6 })); r.rotation.z = 1.2; r.position.set(0.1, 0.5, 0); g.add(r); }
  else if (type === 'carton') { const b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.7), mat); b.position.y = 0.25; b.rotation.y = 0.3; g.add(b); }
  else { const t = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.07, 8, 16), M(colorHex)); t.rotation.x = Math.PI / 2; t.position.y = 0.1; g.add(t); }
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.1, 24), new THREE.MeshBasicMaterial({ color: 0x4cff9a, transparent: true, opacity: 0.7, side: THREE.DoubleSide })); halo.rotation.x = -Math.PI / 2; halo.position.y = 0.06; g.add(halo);
  g.userData.halo = halo; return g;
}

export function makeStation() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.2, 8), M(0x555b66)); pole.position.y = 1.1; g.add(pole);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 1.1), M(0x1d3b72, { metalness: 0.6, roughness: 0.2, emissive: 0x0a1f50 })); panel.position.y = 2.3; panel.rotation.x = -0.5; g.add(panel);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffd23f })); ball.position.y = 2.8; g.add(ball);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.45, 28), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.7, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; g.add(ring);
  g.userData.ball = ball; g.userData.ring = ring; return g;
}

// Recharge d'énergie portative : petite batterie ⚡ ramassable dans la rue.
let energyTex = null;
function energyTexture() {
  if (energyTex) return energyTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  const gr = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, 'rgba(120,245,255,.95)'); gr.addColorStop(1, 'rgba(0,110,190,.15)');
  x.fillStyle = gr; x.beginPath(); x.arc(64, 64, 62, 0, 6.283); x.fill();
  x.fillStyle = '#06263f'; x.beginPath();
  x.moveTo(74, 16); x.lineTo(42, 70); x.lineTo(62, 70); x.lineTo(54, 112); x.lineTo(90, 56); x.lineTo(68, 56); x.closePath(); x.fill();
  energyTex = new THREE.CanvasTexture(c); energyTex.colorSpace = THREE.SRGBColorSpace;
  return energyTex;
}
export function makeEnergy() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.85, 10), M(0x155f9c, { metalness: 0.6, roughness: 0.3, emissive: 0x073b66 }));
  body.position.y = 0.58; body.castShadow = true; g.add(body);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.14, 10), M(0xdff8ff, { emissive: 0x4dd8ff })); cap.position.y = 1.07; g.add(cap);
  const bolt = new THREE.Sprite(new THREE.SpriteMaterial({ map: energyTexture(), transparent: true, depthWrite: false, fog: false }));
  bolt.position.y = 0.62; bolt.scale.set(0.95, 0.95, 1); g.add(bolt);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.12, 24), new THREE.MeshBasicMaterial({ color: 0x4cf1ff, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; g.add(ring);
  g.userData.ring = ring; return g;
}

export function makeCore() {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 1), new THREE.MeshStandardMaterial({ color: 0x180408, emissive: 0xff1030, emissiveIntensity: 0.9, metalness: 0.7, roughness: 0.3, flatShading: true }));
  g.add(core);
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(4 + i * 0.7, 0.08, 6, 40), new THREE.MeshBasicMaterial({ color: 0xff2040 })); r.rotation.set(i, i * 1.3, 0); g.add(r); }
  g.userData.core = core; return g;
}

export function makeLabel(text, color = '#fff') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = 'rgba(10,14,26,.75)'; x.fillRect(0, 0, 256, 64); x.fillStyle = color; x.font = '700 26px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false })); s.scale.set(3, 0.75, 1); s.renderOrder = 10; return s;
}

// Jeu de données OpenStreetMap SYNTHÉTIQUE (même format que la réponse d'Overpass, `out geom`)
// servant uniquement au banc d'essai : une avenue inclinée « Avenue du Maréchal Leclerc », une grille de rues,
// des bâtiments (dont un multipolygone avec cour et un bâtiment chevauchant l'emplacement du collège),
// des commerces, la Scarpe, un parc, la gare, l'hôtel de ville, le beffroi, la place d'Armes, la limite communale.
// Ce ne sont PAS les vraies données de Douai (le bac à sable n'a pas accès à Overpass).
import { unproj } from '../js/osm.js';
import { rng } from '../js/geo.js';

export function makeOSM({ withAddr = true } = {}) {
  const R = rng(4242), els = []; let id = 1000;
  const ll = ([x, z]) => { const [lat, lon] = unproj(x, z); return { lat: +lat.toFixed(7), lon: +lon.toFixed(7) }; };
  const way = (tags, pts, closed = false) => { const p = closed ? [...pts, pts[0]] : pts; els.push({ type: 'way', id: ++id, tags, geometry: p.map(ll) }); return id; };
  const node = (tags, x, z) => { const [lat, lon] = unproj(x, z); els.push({ type: 'node', id: ++id, lat: +lat.toFixed(7), lon: +lon.toFixed(7), tags }); };
  const rect = (cx, cz, w, d, a = 0) => { const c = Math.cos(a), s = Math.sin(a); return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, z]) => [cx + x * c - z * s, cz + x * s + z * c]); };

  // ---- Avenue du Maréchal Leclerc : axe incliné (~30°) pour éprouver les rotations
  const A = [-520, 330], B = [520, -260], dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz), d = [dx / L, dz / L], n = [d[1], -d[0]];   // n : côté « nord-ouest »
  const along = (s, off = 0) => [A[0] + dx * s + n[0] * off, A[1] + dz * s + n[1] * off];
  way({ highway: 'primary', name: 'Avenue du Maréchal Leclerc', lanes: '2', oneway: 'no' }, [0, 0.25, 0.5, 0.75, 1].map(s => along(s, Math.sin(s * 6) * 4)));
  const foot = along(0.52, Math.sin(0.52 * 6) * 4);                       // pied de la perpendiculaire de l'adresse (approx.)
  const addr = [foot[0] + n[0] * 14, foot[1] + n[1] * 14];
  if (withAddr) node({ 'addr:housenumber': '229', 'addr:street': 'Avenue du Maréchal Leclerc', 'addr:postcode': '59500', 'addr:city': 'Douai' }, addr[0], addr[1]);
  for (const s of [0.3, 0.45, 0.6, 0.7]) node({ highway: 'crossing' }, ...along(s, Math.sin(s * 6) * 4));
  node({ highway: 'traffic_signals' }, ...along(0.4, Math.sin(0.4 * 6) * 4));

  // ---- grille de rues (on évite x = 0 et z = 0 : le collège occupe cette zone)
  let k = 0;
  for (let x = -600; x <= 600; x += 100) if (x !== 0) way({ highway: k++ % 4 ? 'residential' : 'tertiary', name: 'Rue ' + ['des Arts', 'Gambetta', 'Saint-Jacques', 'du Bellain', 'de la Paix', 'Jean Jaurès'][k % 6] + ' ' + k }, [[x, -520], [x + 6, 0], [x, 520]]);
  for (let z = -500; z <= 500; z += 100) if (z !== 0) way({ highway: k++ % 3 ? 'residential' : 'service', name: 'Rue ' + ['du Canteleu', 'Pasteur', 'Carnot', 'Hoche', 'des Wetz'][k % 5] + ' ' + k }, [[-620, z], [0, z + 5], [620, z]]);
  way({ highway: 'footway', name: 'Chemin de halage' }, [[-300, 240], [-100, 230], [100, 250], [300, 245]]);

  // ---- bâtiments : rangées le long de chaque rue de la grille
  const roadDist = (x, z) => Math.abs((x - A[0]) * d[1] - (z - A[1]) * d[0]);          // distance à la droite de l'avenue
  const shopNames = ['Boulangerie Dupont', 'Pharmacie Centrale', 'Tabac de la Gare', 'Café du Beffroi', 'Librairie du Nord', 'Supérette Marché Frais', 'Fleuriste Rose', 'Coiffure Studio 59', 'Restaurant La Scarpe', 'Banque du Nord', 'Boucherie Leclerc', 'Opticien Vision'];
  let nb = 0, shops = 0;
  for (let gx = -600; gx < 600; gx += 100) for (let gz = -500; gz < 500; gz += 100) {
    for (const row of [0, 1]) {
      let x = gx + 14;
      while (x < gx + 86) {
        const w = 8 + Math.floor(R() * 9), dep = 9 + Math.floor(R() * 5), cx = x + w / 2, cz = gz + (row ? 92 - dep / 2 - 6 : 8 + dep / 2 + 6);
        x += w + 1.5;
        if (roadDist(cx, cz) < 16) continue;
        if (Math.abs(cx) < 55 && Math.abs(cz) < 55) continue;                          // laissé libre pour le collège
        if (R() < 0.12) continue;
        const tags = { building: ['yes', 'house', 'apartments', 'commercial', 'retail'][Math.floor(R() * 5)], 'building:levels': String(1 + Math.floor(R() * 4)) };
        if (R() < 0.35) tags['roof:shape'] = 'gabled';
        if (R() < 0.1 && shops < 40 && Math.hypot(cx, cz) < 300) { tags.shop = ['bakery', 'chemist', 'tobacco', 'books', 'supermarket', 'florist', 'hairdresser', 'butcher'][shops % 8]; tags.name = shopNames[shops % shopNames.length]; shops++; }
        way(tags, rect(cx, cz, w, dep), true); nb++;
      }
    }
  }
  // bâtiments des deux côtés de l'avenue (façades alignées sur la rue)
  for (let s = 0.08; s < 0.95; s += 0.034) for (const off of [-17, 17]) {
    const [cx, cz] = along(s, off + Math.sin(s * 6) * 4); if (Math.abs(cx) < 70 && Math.abs(cz) < 70) continue;
    const tags = { building: 'yes', 'building:levels': String(2 + Math.floor(R() * 3)) };
    if (shops < 60 && R() < 0.3) { node({ shop: 'convenience', name: shopNames[(shops++) % shopNames.length] }, cx, cz); }
    way(tags, rect(cx, cz, 14, 11, Math.atan2(dz, dx)), true); nb++;
  }
  // un bâtiment OSM qui chevauche l'emplacement du collège : il doit être remplacé par le collège stylisé
  const inward = [-n[0], -n[1]];   // vers l'intérieur de l'îlot : du côté de n (l'adresse est côté n) -> le collège s'étend côté n
  way({ building: 'school', name: 'Institution Saint-Jean (OSM)', 'building:levels': '3' }, rect(foot[0] + n[0] * 30, foot[1] + n[1] * 30, 22, 26, Math.atan2(dz, dx)), true); nb++;
  void inward;
  // multipolygone avec cour intérieure
  els.push({ type: 'relation', id: ++id, tags: { type: 'multipolygon', building: 'yes', name: 'Palais de justice', 'building:levels': '3' }, members: [
    { type: 'way', ref: 1, role: 'outer', geometry: [[160, 170], [220, 170], [220, 230], [160, 230], [160, 170]].map(ll) },
    { type: 'way', ref: 2, role: 'inner', geometry: [[180, 190], [200, 190], [200, 210], [180, 210], [180, 190]].map(ll) }] });

  // ---- lieux nommés (utilisés par les missions)
  way({ highway: 'pedestrian', area: 'yes', name: 'Place d’Armes' }, rect(-190, 90, 90, 60), true);
  node({ railway: 'station', name: 'Gare de Douai' }, -90, -310); way({ building: 'train_station', name: 'Gare de Douai', 'building:levels': '2' }, rect(-90, -325, 60, 22), true);
  way({ railway: 'rail' }, [[-700, -345], [0, -340], [700, -345]]); way({ railway: 'rail' }, [[-700, -352], [0, -347], [700, -352]]);
  way({ building: 'civic', amenity: 'townhall', name: 'Hôtel de ville de Douai', 'building:levels': '3' }, rect(150, -130, 50, 30), true);
  way({ building: 'yes', 'tower:type': 'bell_tower', historic: 'tower', name: 'Beffroi de Douai', 'building:levels': '6' }, rect(210, -150, 14, 14), true);
  way({ leisure: 'park', name: 'Parc Charles Bertin' }, rect(-330, -170, 150, 110), true);
  way({ leisure: 'garden' }, rect(120, 300, 70, 50), true); way({ landuse: 'grass' }, rect(-60, 400, 90, 40), true); way({ leisure: 'pitch', sport: 'soccer' }, rect(330, 280, 60, 40), true);
  way({ natural: 'water', name: 'Étang' }, rect(380, 120, 60, 40, 0.3), true);
  way({ waterway: 'river', name: 'La Scarpe' }, Array.from({ length: 13 }, (_, i) => [-600 + i * 100, 262 + 45 * Math.sin(i * 0.7)]));
  way({ waterway: 'canal', name: 'Canal de la Sensée' }, [[-640, -430], [0, -440], [640, -430]]);
  for (let i = 0; i < 70; i++) node({ natural: 'tree' }, -550 + R() * 1100, -450 + R() * 900);
  for (let i = 0; i < 12; i++) node({ amenity: ['cafe', 'restaurant', 'bank', 'pharmacy'][i % 4], name: 'Établissement ' + i }, -250 + i * 40, 40 + (i % 3) * 20);

  // ---- limite communale (4 segments assemblés en un anneau)
  const C = [[-1000, -800], [1000, -800], [1000, 800], [-1000, 800]];
  els.push({ type: 'relation', id: ++id, tags: { type: 'boundary', boundary: 'administrative', 'ref:INSEE': '59178', name: 'Douai', admin_level: '8' }, members:
    C.map((p, i) => ({ type: 'way', ref: 9000 + i, role: 'outer', geometry: [p, C[(i + 1) % 4]].map(ll) })) });

  return { elements: els, meta: { A, B, d, n, foot, addr, buildings: nb, shops } };
}

// Exécution directe : écrit le jeu de données (pour l'inspecter)
if (import.meta.url === `file://${process.argv[1]}`) {
  const { writeFileSync, mkdirSync } = await import('node:fs');
  mkdirSync(new URL('./out/', import.meta.url), { recursive: true });
  const o = makeOSM(); writeFileSync(new URL('./out/synthetic.osm.json', import.meta.url), JSON.stringify({ generator: 'synthetic', date: new Date().toISOString(), elements: o.elements }));
  console.log(o.elements.length, 'éléments', JSON.stringify(o.meta));
}

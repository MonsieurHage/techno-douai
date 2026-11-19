// ============================================================
//  Données de la ville de Douai : OpenStreetMap + géocodage officiel + projection
// ============================================================
import { CONFIG } from './config.js';
import { QUERY } from './query.js';

export { QUERY };

// Projection locale (précise à moins d'1 m sur toute la commune)
const LAT0 = CONFIG.center.lat, LON0 = CONFIG.center.lon, RAD = LAT0 * Math.PI / 180;
const KZ = 111132.92 - 559.82 * Math.cos(2 * RAD) + 1.175 * Math.cos(4 * RAD);                 // mètres par degré de latitude
const KX = 111412.84 * Math.cos(RAD) - 93.5 * Math.cos(3 * RAD) + 0.118 * Math.cos(5 * RAD);   // mètres par degré de longitude
export const proj = (lat, lon) => [(lon - LON0) * KX, -(lat - LAT0) * KZ];
export const unproj = (x, z) => [LAT0 - z / KZ, LON0 + x / KX];

async function fetchTimeout(url, opts = {}, ms = 20000) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
  try { return await fetch(url, { ...opts, signal: ac.signal }); } finally { clearTimeout(t); }
}

// ---------- cache navigateur (IndexedDB) ----------
function idbOpen() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('techno-douai', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function idbGet(k) {
  try { const db = await idbOpen(); return await new Promise(res => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }); } catch { return null; }
}
async function idbSet(k, v) {
  try { const db = await idbOpen(); await new Promise(res => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = res; tx.onerror = res; }); } catch { /* cache facultatif */ }
}

// ---------- chargement des plans ----------
export async function loadOSM(onStatus = () => {}) {
  onStatus('Recherche des plans de Douai…');
  // 1) fichier téléchargé au déploiement (tools/fetch-osm.mjs) : le plus rapide et le plus fiable
  try {
    const r = await fetchTimeout('data/douai.osm.json', { cache: 'no-cache' }, 90000);
    if (r.ok) {
      const j = await r.json();
      if (j.elements && j.elements.length > 500) return { elements: j.elements, source: 'data/douai.osm.json', real: true, date: j.date || '' };
    }
  } catch { /* on passe à la suite */ }
  // 2) cache du navigateur
  const c = await idbGet('osm-douai');
  if (c && c.elements && Date.now() - c.t < 30 * 864e5) return { elements: c.elements, source: 'cache du navigateur', real: true, date: new Date(c.t).toISOString() };
  // 3) OpenStreetMap en direct (Overpass)
  for (const url of CONFIG.overpass) {
    try {
      onStatus('Téléchargement des plans de Douai (OpenStreetMap)… cela peut durer une minute');
      const r = await fetchTimeout(url, { method: 'POST', body: 'data=' + encodeURIComponent(QUERY) }, 150000);
      if (!r.ok) continue;
      const j = await r.json();
      if (j.elements && j.elements.length > 500) { await idbSet('osm-douai', { t: Date.now(), elements: j.elements }); return { elements: j.elements, source: 'OpenStreetMap (Overpass)', real: true, date: new Date().toISOString() }; }
    } catch { /* serveur suivant */ }
  }
  onStatus('Plans de Douai indisponibles : ville de secours générée.');
  return { elements: fallbackCity(), source: 'ville de secours (hors ligne)', real: false, date: '' };
}

// ---------- entrée des élèves du collège : localisation de « 229 avenue du Maréchal Leclerc » ----------
function elementCenter(e) {
  if (e.type === 'node') return [e.lat, e.lon];
  const pts = e.geometry || (e.members || []).flatMap(m => m.geometry || []);
  const ok = pts.filter(p => p && isFinite(p.lat));
  if (!ok.length) return e.center ? [e.center.lat, e.center.lon] : null;
  return [ok.reduce((a, p) => a + p.lat, 0) / ok.length, ok.reduce((a, p) => a + p.lon, 0) / ok.length];
}
export async function locateCollege(elements, onStatus = () => {}) {
  const C = CONFIG.college;
  if (C.forcer) return { ...C.forcer, via: 'configuration' };
  // 1) data/college.json, écrit au déploiement via le géocodeur officiel
  try {
    const r = await fetchTimeout('data/college.json', { cache: 'no-cache' }, 8000);
    if (r.ok) { const j = await r.json(); if (isFinite(j.lat) && isFinite(j.lon)) return { lat: +j.lat, lon: +j.lon, via: j.via || 'data/college.json' }; }
  } catch { /* suite */ }
  // 2) balises addr:* d'OpenStreetMap
  const re = new RegExp(C.rue, 'i');
  for (const e of elements) {
    const t = e.tags; if (!t || t['addr:housenumber'] !== C.numero || !re.test(t['addr:street'] || '')) continue;
    const c = elementCenter(e); if (c) return { lat: c[0], lon: c[1], via: 'OpenStreetMap (addr:housenumber)' };
  }
  // 3) géocodeur officiel (Géoplateforme IGN, puis ancien domaine de la Base Adresse Nationale)
  onStatus('Recherche de l’adresse ' + C.adresseCourte + '…');
  const q = encodeURIComponent(C.adresse);
  for (const base of ['https://data.geopf.fr/geocodage/search/', 'https://api-adresse.data.gouv.fr/search/']) {
    try {
      const r = await fetchTimeout(`${base}?q=${q}&limit=3`, {}, 8000); if (!r.ok) continue;
      const f = ((await r.json()).features || []).find(x => x.properties && String(x.properties.housenumber) === C.numero && String(x.properties.postcode) === '59500'); if (!f) continue;
      const p = f.properties || {}, [lon, lat] = f.geometry.coordinates;
      if ((p.score || 0) > 0.5 && String(p.postcode || '59500') === '59500' && String(p.housenumber) === C.numero && isFinite(lat) && isFinite(lon)) return { lat, lon, via: 'géocodeur officiel (BAN)' };      // un résultat « rue » (sans numéro) n'est qu'un point au milieu de l'avenue : ignoré
    } catch { /* suite */ }
  }
  return null;
}

// ---------- ville de secours : ne bloque jamais le jeu quand les plans sont injoignables ----------
export function fallbackCity() {
  const els = []; let id = 1;
  const G = pts => pts.map(([x, z]) => { const [lat, lon] = unproj(x, z); return { lat, lon }; });
  const R = 720, S = 90;
  for (let v = -R; v <= R; v += S) {
    const big = Math.round(v / S) % 3 === 0;
    els.push({ type: 'way', id: id++, tags: { highway: big ? 'secondary' : 'residential', name: 'Rue ' + id }, geometry: G([[-R, v], [R, v]]) });
    els.push({ type: 'way', id: id++, tags: { highway: big ? 'secondary' : 'residential', name: 'Rue ' + id }, geometry: G([[v, -R], [v, R]]) });
  }
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let gx = -R; gx < R; gx += S) for (let gz = -R; gz < R; gz += S) {
    for (let k = 0; k < 4; k++) {
      const bx = gx + 12 + (k % 2) * 38, bz = gz + 12 + (k >> 1) * 38, w = 26 + r() * 6, d = 26 + r() * 6;
      els.push({ type: 'way', id: id++, tags: { building: 'yes', 'building:levels': String(2 + Math.floor(r() * 4)) }, geometry: G([[bx, bz], [bx + w, bz], [bx + w, bz + d], [bx, bz + d], [bx, bz]]) });
    }
  }
  return els;
}

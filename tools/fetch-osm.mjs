// Télécharge TOUTE la commune de Douai depuis OpenStreetMap et localise l'entrée des élèves du collège.
//
//   node tools/fetch-osm.mjs            (Node 18 ou plus)
//   node tools/fetch-osm.mjs --force    (retélécharge même si le fichier est récent)
//
// Écrit :
//   data/douai.osm.json   rues, bâtiments, commerces, eau, parcs, voies ferrées, limite de la commune…
//   data/college.json     coordonnées de « 229 avenue du Maréchal Leclerc » (géocodeur officiel)
//
// Le jeu charge ces fichiers en priorité (plus rapide et plus fiable que l'API en direct).
// Le workflow GitHub Pages (.github/workflows/pages.yml) lance ce script à chaque déploiement.
import { writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { QUERY } from '../js/query.js';
import { CONFIG } from '../js/config.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'data'), OSM_FILE = join(OUT, 'douai.osm.json'), COLLEGE_FILE = join(OUT, 'college.json');
const FORCE = process.argv.includes('--force');
const UA = 'techno-douai/1.1 (jeu éducatif)';
mkdirSync(OUT, { recursive: true });

const timeout = (ms) => AbortSignal.timeout(ms);
const round = (n) => Math.round(n * 1e6) / 1e6;          // 6 décimales = 11 cm

// Retire ce que le jeu n'utilise pas (identifiants de nœuds, boîtes englobantes) et arrondit les coordonnées
function slim(elements) {
  const pt = (p) => (p && typeof p.lat === 'number' ? { lat: round(p.lat), lon: round(p.lon) } : p);
  return elements.map((e) => {
    const o = { type: e.type, id: e.id };
    if (e.tags) o.tags = e.tags;
    if (e.type === 'node') { o.lat = round(e.lat); o.lon = round(e.lon); }
    if (e.geometry) o.geometry = e.geometry.map(pt);
    if (e.members) o.members = e.members.map((m) => ({ type: m.type, ref: m.ref, role: m.role, ...(m.geometry ? { geometry: m.geometry.map(pt) } : {}) }));
    return o;
  });
}

async function downloadOSM() {
  if (!FORCE && existsSync(OSM_FILE) && Date.now() - statSync(OSM_FILE).mtimeMs < 7 * 864e5) {
    console.log('data/douai.osm.json date de moins de 7 jours : conservé (utilise --force pour le renouveler).');
    return true;
  }
  for (const url of CONFIG.overpass) {
    for (let essai = 1; essai <= 2; essai++) {
      try {
        console.log(`→ ${url} (essai ${essai}/2)`);
        const r = await fetch(url, { method: 'POST', body: 'data=' + encodeURIComponent(QUERY), headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' }, signal: timeout(280000) });
        if (!r.ok) { console.log('  statut', r.status); if (r.status === 429 || r.status === 504) await new Promise((res) => setTimeout(res, 15000)); continue; }
        const j = await r.json();
        const els = j.elements || [];
        const nb = (f) => els.filter(f).length;
        const stats = { batiments: nb((e) => e.tags && e.tags.building), voies: nb((e) => e.tags && e.tags.highway), limite: nb((e) => e.type === 'relation' && e.tags && e.tags.boundary === 'administrative') };
        console.log('  éléments :', els.length, JSON.stringify(stats));
        if (els.length < 500 || stats.batiments < 100 || stats.voies < 50) { console.log('  réponse incomplète (serveur surchargé ?), nouvel essai…'); continue; }
        if (!stats.limite) console.log('  ⚠ limite administrative absente : le jeu utilisera l’étendue des données.');
        writeFileSync(OSM_FILE, JSON.stringify({ generator: 'overpass', date: new Date().toISOString(), insee: CONFIG.inseeCity, elements: slim(els) }));
        console.log(`OK : ${els.length} éléments écrits dans data/douai.osm.json (${(statSync(OSM_FILE).size / 1048576).toFixed(1)} Mo)`);
        return true;
      } catch (e) { console.log('  échec :', e.message); }
    }
  }
  return false;
}

// Géocodage de l'adresse du collège : Géoplateforme (IGN) puis ancien domaine de la Base Adresse Nationale
async function geocode() {
  const C = CONFIG.college, q = encodeURIComponent(C.adresse);
  for (const base of ['https://data.geopf.fr/geocodage/search/', 'https://api-adresse.data.gouv.fr/search/']) {
    try {
      const r = await fetch(`${base}?q=${q}&limit=3`, { headers: { 'User-Agent': UA }, signal: timeout(15000) });
      if (!r.ok) { console.log('  géocodeur', base, 'statut', r.status); continue; }
      const feats = (await r.json()).features || [];
      // seul un résultat portant exactement le bon numéro (en 59500) place le portail : un résultat « rue » n'est qu'un point au milieu de l'avenue
      const f = feats.find((x) => x.properties && String(x.properties.housenumber) === C.numero && String(x.properties.postcode) === '59500');
      if (!f) { console.log('  numéro', C.numero, 'absent des résultats de', base, ':', feats.map((x) => x.properties && x.properties.label).join(' | ')); continue; }
      const p = f.properties || {}, [lon, lat] = f.geometry.coordinates;
      if (!isFinite(lat) || !isFinite(lon) || (p.score || 0) < 0.5) { console.log('  résultat trop incertain :', p.label, p.score); continue; }
      return { lat: round(lat), lon: round(lon), via: 'géocodeur officiel (BAN / Géoplateforme)', label: p.label, score: p.score, type: p.type, date: new Date().toISOString() };
    } catch (e) { console.log('  géocodeur', base, 'échec :', e.message); }
  }
  return null;
}

const okOSM = await downloadOSM();
console.log('→ localisation de', CONFIG.college.adresse);
const g = await geocode();
if (g) { writeFileSync(COLLEGE_FILE, JSON.stringify(g, null, 2)); console.log('OK :', g.label, `(${g.lat}, ${g.lon}) score ${g.score}`); }
else console.log('⚠ adresse non localisée ici : le jeu la cherchera au chargement (OpenStreetMap, puis géocodeur depuis le navigateur).');

if (!okOSM) { console.error('Aucun serveur Overpass n’a répondu : le jeu téléchargera les plans lui-même (ou affichera la ville de secours).'); process.exit(1); }

// Contrôle de cohérence du contenu pédagogique et des missions (sans navigateur).
//   node tools/check-data.mjs          → affiche le bilan ; code de sortie 1 s'il y a des erreurs
//   node tools/check-data.mjs --table  → affiche aussi le tableau connaissances × niveaux
import { NIVEAUX, THEMES, COMPETENCES, NOTIONS, QUESTIONS, ITEMS, RECIPES, MISSIONS, SIDE, DIALOGS, TIPS, BADGES, RULES, SKYNET_LINES } from '../js/data.js';
import { newSave, levelOf, xpFor, maitrise } from '../js/state.js';

const errors = [], warns = [];
const err = (m) => errors.push(m), warn = (m) => warns.push(m);
const ids = (list) => new Set(list.map((x) => x.id));
const TABLE = process.argv.includes('--table');

// ---------- thèmes, compétences, connaissances ----------
if (THEMES.length !== 3) err('Le programme comporte 3 thèmes, il y en a ' + THEMES.length);
if (COMPETENCES.length !== 9) err('Le programme comporte 9 compétences, il y en a ' + COMPETENCES.length);
const themeIds = ids(THEMES), compIds = ids(COMPETENCES), notionIds = new Set(NOTIONS.map((n) => n.id));
if (notionIds.size !== NOTIONS.length) err('Identifiants de connaissances en double');
for (const c of COMPETENCES) if (!themeIds.has(c.theme)) err(`Compétence ${c.id} : thème inconnu ${c.theme}`);
for (const n of NOTIONS) {
  if (!compIds.has(n.c)) err(`Connaissance ${n.id} : compétence inconnue ${n.c}`);
  if (!NIVEAUX[n.niv]) err(`Connaissance ${n.id} : niveau inconnu ${n.niv}`);
  if (!n.code) err(`Connaissance ${n.id} : code d’affichage manquant`);
}
for (const c of COMPETENCES) {
  const ns = NOTIONS.filter((n) => n.c === c.id);
  if (!ns.length) err(`Compétence ${c.id} sans connaissance`);
  if (!ns.some((n) => n.niv === '5e')) warn(`Compétence ${c.id} : aucune connaissance de 5e (la borne d’entraînement sera vide en 5e)`);
}

// ---------- questions ----------
const seen = new Set(), perNotion = {};
QUESTIONS.forEach((q, i) => {
  const tag = `Question #${i} (${q.n})`;
  if (!notionIds.has(q.n)) { err(`${tag} : connaissance inconnue`); return; }
  if (!NIVEAUX[q.lv]) err(`${tag} : niveau inconnu ${q.lv}`);
  const nv = NOTIONS.find((n) => n.id === q.n).niv;
  if (NIVEAUX[q.lv] < NIVEAUX[nv]) err(`${tag} : posée en ${q.lv} alors que la connaissance n’arrive qu’en ${nv}`);
  if (!q.q || q.q.length < 8) err(`${tag} : énoncé vide ou trop court`);
  if (seen.has(q.q)) err(`${tag} : énoncé en double`); seen.add(q.q);
  if (!q.e || q.e.length < 8) warn(`${tag} : pas d’explication`);
  if (q.t === 'qcm') {
    if (!Array.isArray(q.o) || q.o.length < 3 || q.o.length > 5) err(`${tag} : un QCM a 3 à 5 réponses`);
    else if (new Set(q.o).size !== q.o.length) err(`${tag} : réponses en double`);
    if (q.a !== 0) err(`${tag} : la bonne réponse doit être la première (a = 0)`);
  } else if (q.t === 'order') {
    if (!Array.isArray(q.items) || q.items.length < 3 || q.items.length > 7) err(`${tag} : une remise en ordre a 3 à 7 étapes`);
    else if (new Set(q.items).size !== q.items.length) err(`${tag} : étapes en double`);
  } else if (q.t === 'match') {
    if (!Array.isArray(q.pairs) || q.pairs.length < 3 || q.pairs.length > 6) err(`${tag} : une association a 3 à 6 paires`);
    else if (new Set(q.pairs.map((p) => p[0])).size !== q.pairs.length || new Set(q.pairs.map((p) => p[1])).size !== q.pairs.length) err(`${tag} : paires en double`);
  } else err(`${tag} : type inconnu ${q.t}`);
  (perNotion[q.n] ||= { '5e': 0, '4e': 0, '3e': 0 })[q.lv]++;
});
for (const n of NOTIONS) {
  const p = perNotion[n.id] || { '5e': 0, '4e': 0, '3e': 0 }, tot = p['5e'] + p['4e'] + p['3e'];
  if (tot === 0) err(`Connaissance ${n.id} : aucune question`);
  else if (tot < 2) warn(`Connaissance ${n.id} : une seule question`);
  if (NIVEAUX[n.niv] === 1 && p['5e'] < 2) warn(`Connaissance ${n.id} (5e) : moins de 2 questions de niveau 5e`);
  if (NIVEAUX[n.niv] === 2 && p['5e'] + p['4e'] < 2) warn(`Connaissance ${n.id} (4e) : moins de 2 questions jusqu’en 4e`);
}

// ---------- ressources, fabrications, missions ----------
const poiKeys = new Set(['gare', 'mairie', 'scarpe', 'parc', 'place', 'beffroi']);
for (const [k, r] of Object.entries(RECIPES)) {
  for (const i of Object.keys(r.cout)) if (!ITEMS[i]) err(`Fabrication ${k} : matériau inconnu ${i}`);
  for (const nid of r.notions) if (!notionIds.has(nid)) err(`Fabrication ${k} : connaissance inconnue ${nid}`);
  if (!r.effet || !r.nom || !r.ico) err(`Fabrication ${k} : champs manquants`);
}
const questionsFor = (pool, tier) => QUESTIONS.filter((q) => NIVEAUX[q.lv] <= tier && (!pool || pool.includes(q.n))).length;
if (new Set(MISSIONS.map((m) => m.id)).size !== MISSIONS.length) err('Missions : identifiants en double');
for (const m of MISSIONS) {
  if (!m.titre || !m.resume || !(m.xp > 0) || !m.obj.length) err(`Mission ${m.id} : champs manquants`);
  const collected = {};
  for (const o of m.obj) {
    if (o.t === 'collect') { if (!ITEMS[o.item]) err(`Mission ${m.id} : matériau inconnu ${o.item}`); collected[o.item] = Math.max(collected[o.item] || 0, o.n); }
    else if (o.t === 'craft') {
      const r = RECIPES[o.recipe];
      if (!r) err(`Mission ${m.id} : fabrication inconnue ${o.recipe}`);
      else for (const [i, n] of Object.entries(r.cout)) if ((collected[i] || 0) < n) warn(`Mission ${m.id} : fabriquer « ${o.recipe} » demande ${n} × ${i}, la mission n’en fait collecter que ${collected[i] || 0}`);
    } else if (o.t === 'node' || o.t === 'boss') {
      if (!poiKeys.has(o.poi)) err(`Mission ${m.id} : lieu inconnu ${o.poi}`);
      if (o.notions) {
        for (const nid of o.notions) if (!notionIds.has(nid)) err(`Mission ${m.id} : connaissance inconnue ${nid}`);
        if (questionsFor(o.notions, 1) < o.n) warn(`Mission ${m.id} : en 5e, seulement ${questionsFor(o.notions, 1)} questions pour ${o.n} demandées (complétées par le même thème)`);
      }
    } else if (o.t !== 'talk') err(`Mission ${m.id} : type d’objectif inconnu ${o.t}`);
  }
}
for (const [what, list] of [['DIALOGS.prof', DIALOGS.prof]]) for (const l of list) if (l.length !== 2 || !l[0] || !l[1]) err(`${what} : réplique mal formée`);
if (!TIPS.length || !SKYNET_LINES.length || !SIDE.length || !RULES.length) err('Textes d’ambiance ou règles vides');

// ---------- badges et niveaux : doivent fonctionner sur une sauvegarde neuve ----------
const S0 = newSave('Test', '5e');
for (const b of BADGES) { try { if (b.test(S0)) warn(`Badge « ${b.id} » déjà obtenu sur une sauvegarde neuve`); } catch (e) { err(`Badge « ${b.id} » : ${e.message}`); } }
for (let l = 1; l <= 12; l++) if (levelOf(xpFor(l)) !== l || (l > 1 && levelOf(xpFor(l) - 1) !== l - 1)) err(`Niveaux : incohérence au niveau ${l}`);
if (maitrise(undefined) !== 0 || maitrise({ ok: 4, ko: 0 }) !== 3 || maitrise({ ok: 2, ko: 1 }) !== 2 || maitrise({ ok: 0, ko: 2 }) !== 1) err('Calcul de la maîtrise incorrect');

// ---------- bilan ----------
const byType = QUESTIONS.reduce((a, q) => ((a[q.t] = (a[q.t] || 0) + 1), a), {});
const byLv = QUESTIONS.reduce((a, q) => ((a[q.lv] = (a[q.lv] || 0) + 1), a), {});
console.log(`Programme : ${THEMES.length} thèmes · ${COMPETENCES.length} compétences · ${NOTIONS.length} connaissances`);
console.log(`Questions : ${QUESTIONS.length} (${Object.entries(byType).map(([k, v]) => k + ' ' + v).join(', ')}) · par niveau : ${Object.entries(byLv).map(([k, v]) => k + ' ' + v).join(', ')}`);
console.log(`Missions : ${MISSIONS.length} principales · ${SIDE.length} complémentaires · ${Object.keys(RECIPES).length} fabrications · ${BADGES.length} badges · ${RULES.length} sections de règles`);
for (const t of [1, 2, 3]) console.log(`  jusqu’en ${['5e', '4e', '3e'][t - 1]} : ${questionsFor(null, t)} questions disponibles`);
if (TABLE) {
  console.log('\nCode  Niv  Connaissance                                          5e  4e  3e');
  for (const n of NOTIONS) { const p = perNotion[n.id] || {}; console.log(`${n.code.padEnd(5)} ${n.niv}   ${n.nom.slice(0, 52).padEnd(52)}  ${String(p['5e'] || 0).padStart(2)}  ${String(p['4e'] || 0).padStart(2)}  ${String(p['3e'] || 0).padStart(2)}`); }
}
for (const w of warns) console.log('⚠', w);
for (const e of errors) console.error('✗', e);
console.log(errors.length ? `\n${errors.length} erreur(s), ${warns.length} avertissement(s).` : `\nOK : aucune erreur, ${warns.length} avertissement(s).`);
process.exit(errors.length ? 1 : 0);

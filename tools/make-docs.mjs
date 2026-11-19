// Génère docs/REGLES.md et docs/PROGRAMME.md à partir de js/data.js (source unique de vérité :
// ces documents disent exactement ce que le joueur lit dans le jeu).
//   node tools/make-docs.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEMES, COMPETENCES, NOTIONS, QUESTIONS, MISSIONS, SIDE, ITEMS, RECIPES, BADGES, RULES, NIVEAUX } from '../js/data.js';
import { xpFor } from '../js/state.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = (f, txt) => { fs.mkdirSync(path.join(root, 'docs'), { recursive: true }); fs.writeFileSync(path.join(root, 'docs', f), txt.replace(/\n{3,}/g, '\n\n').trimEnd() + '\n'); console.log('docs/' + f); };
const cell = s => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const table = (head, rows) => ['| ' + head.join(' | ') + ' |', '|' + head.map(() => ' --- ').join('|') + '|', ...rows.map(r => '| ' + r.map(cell).join(' | ') + ' |')].join('\n');
const themeOf = c => THEMES.find(t => t.id === COMPETENCES.find(x => x.id === c).theme);
const nQ = id => QUESTIONS.filter(q => q.n === id).length;
const typeLabel = { qcm: 'QCM', order: 'remise en ordre', match: 'association' };

// ============================================================ RÈGLES
{
  const POI = { gare: 'près de la gare', mairie: 'près de l’hôtel de ville', scarpe: 'le long de la Scarpe', parc: 'dans le parc', place: 'place d’Armes', beffroi: 'au Beffroi' };
  const mission = o => {
    switch (o.t) {
      case 'talk': return 'parler à Mme Volta';
      case 'collect': return `collecter ${o.n} × ${ITEMS[o.item].nom}`;
      case 'craft': return `fabriquer : ${RECIPES[o.recipe].nom}`;
      case 'node': return `restaurer le nœud corrompu ${POI[o.poi] || o.poi} (${o.n} questions)`;
      case 'boss': return `affronter le Noyau de Skynet au Beffroi (${o.n} questions)`;
      default: return o.t;
    }
  };
  const lines = [];
  lines.push('# Règles du jeu — Techno Douai', '',
    '> Ce document est généré à partir du jeu (`js/data.js`) : il est identique à l’onglet **Règles** du menu (touche Échap). Pour le modifier, change les données du jeu puis lance `node tools/make-docs.mjs`.', '');
  for (const r of RULES) { lines.push(`## ${r.t}`, '', ...r.p.map(p => `- ${p}`), ''); }

  lines.push('---', '', '# Aide-mémoire', '', '## Commandes', '', table(['Action', 'Touche'], [
    ['Marcher', 'Z Q S D ou flèches'], ['Courir (consomme de l’énergie)', 'Maj'], ['Sauter', 'Espace'], ['Caméra', 'Souris (clique dans la fenêtre) · molette : zoom'],
    ['Interagir (parler, ramasser, recharger, atelier…)', 'E'], ['Monter dans / descendre d’un véhicule', 'F'], ['Impulsion EMP (15 énergie)', 'R ou clic gauche'],
    ['Vélo-générateur portatif (+40 énergie)', 'G'], ['Plan de Douai', 'M'], ['Carnet de compétences', 'I'], ['Missions', 'J'], ['Menu (règles, profil, options, classement)', 'Échap']]), '');

  lines.push('## Niveaux', '', table(['Niveau', 'XP nécessaires'], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20].map(n => [n, xpFor(n)])), '',
    'Formule : niveau *n* atteint à 40 × (*n* − 1)² XP.', '');

  lines.push('## Missions principales', '', table(['N°', 'Titre', 'Objectifs', 'XP'], MISSIONS.map((m, i) => [i + 1, m.titre, m.obj.map(mission).join(' ; '), m.xp])), '');
  lines.push('## Missions complémentaires', '', ...SIDE.map(s => `- ${s.ico} **${s.titre}** — ${s.desc}`), '');
  lines.push('## Objets lowtech (atelier du collège)', '', table(['Objet', 'Matériaux', 'Effet', 'Défi'], Object.values(RECIPES).map(r => [`${r.ico} ${r.nom}`, Object.entries(r.cout).map(([k, n]) => `${n} × ${ITEMS[k].nom}`).join(', '), r.effet, `${r.n} questions`])), '');
  lines.push('## Matériaux à collecter', '', ...Object.values(ITEMS).map(i => `- ${i.ico} ${i.nom}`), '');
  lines.push('## Badges', '', table(['Badge', 'Condition'], [...BADGES.map(b => [b.id, b.desc]), ['Vainqueur de Skynet', 'Avoir détruit le Noyau au Beffroi']]), '');
  out('REGLES.md', lines.join('\n'));
}

// ============================================================ PROGRAMME
{
  const total = QUESTIONS.length, byType = {}, byLv = {};
  for (const q of QUESTIONS) { byType[q.t] = (byType[q.t] || 0) + 1; byLv[q.lv] = (byLv[q.lv] || 0) + 1; }
  const L = [];
  L.push('# Programme de technologie couvert par le jeu', '',
    '**Référence : programme de technologie du cycle 4 (5e, 4e, 3e) — BO n° 9 du 29 février 2024.**', '',
    `Le jeu couvre **${THEMES.length} thèmes**, **${COMPETENCES.length} compétences** et **${NOTIONS.length} connaissances**, travaillées avec **${total} questions** (${Object.entries(byType).map(([t, n]) => `${n} ${typeLabel[t] || t}`).join(', ')}).`, '',
    `Répartition des questions par niveau : ${['5e', '4e', '3e'].map(l => `${l} : ${byLv[l] || 0}`).join(' · ')}.`, '');
  L.push('## Comment le jeu s’appuie sur le programme', '',
    '- Chaque **compétence** reprend l’intitulé du programme ; chaque **connaissance** (code `Cx.y`) est rattachée à une compétence et à un **niveau d’introduction** (5e, 4e ou 3e).',
    '- Le joueur choisit son niveau à l’inscription : en 5e il rencontre les connaissances de 5e ; en 4e celles de 5e et de 4e ; en 3e tout le cycle (5e ⊂ 4e ⊂ 3e). Le niveau est modifiable dans les options.',
    '- Chaque question est liée à **une connaissance** : le **carnet de compétences** (touche I) suit, pour chacune, le nombre de bonnes et de mauvaises réponses et en déduit un niveau de maîtrise (non évaluée · à consolider · en progrès · maîtrisée).',
    '- La **borne d’entraînement** du collège permet de réviser une compétence au choix (5 questions, sans pénalité). Les nœuds corrompus, les fabrications lowtech et le boss piochent dans les connaissances correspondantes.',
    '- Les trois types de questions : **QCM**, **remise en ordre** (démarches, chaînes d’énergie ou d’information) et **association** (relier un élément à sa correspondance). Chaque réponse est suivie d’une explication.', '');
  for (const th of THEMES) {
    L.push(`## ${th.id} · ${th.court} — ${th.nom}`, '');
    for (const c of COMPETENCES.filter(x => x.theme === th.id)) {
      const ns = NOTIONS.filter(n => n.c === c.id);
      L.push(`### ${c.id} — ${c.nom}`, '', table(['Code', 'Connaissance', 'Niveau', 'Questions'], ns.map(n => [n.code, n.nom, n.niv, nQ(n.id)])), '');
    }
  }
  L.push('## Récapitulatif par compétence', '', table(['Compétence', 'Thème', 'Connaissances 5e', '4e', '3e', 'Questions'], COMPETENCES.map(c => {
    const ns = NOTIONS.filter(n => n.c === c.id), k = l => ns.filter(n => n.niv === l).length;
    return [c.id, themeOf(c.id).court, k('5e'), k('4e'), k('3e'), QUESTIONS.filter(q => ns.some(n => n.id === q.n)).length];
  })), '');
  L.push('## Note de fiabilité (à lire)', '',
    '- Les **intitulés des thèmes et des compétences** reprennent les formulations du programme officiel.',
    '- La **liste des connaissances** est une synthèse rédigée à partir du programme, et la **répartition par niveau** (5e / 4e / 3e) est indicative : le programme de cycle 4 est un programme de cycle et ne répartit pas strictement les connaissances par année. Les questions ont été écrites pour ce jeu.',
    '- Un·e enseignant·e de technologie doit **relire et valider** ces contenus avant un usage en classe. Tout se modifie dans `js/data.js` (`NOTIONS`, `QUESTIONS`), puis `node tools/check-data.mjs` contrôle la cohérence (identifiants, niveaux, nombre de réponses, explications) et `node tools/make-docs.mjs` régénère ce document.', '',
    `Niveaux utilisés par le jeu : ${Object.entries(NIVEAUX).map(([k, v]) => `${k} = ${v}`).join(', ')}.`);
  out('PROGRAMME.md', L.join('\n'));
}

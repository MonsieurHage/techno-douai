// ============================================================
//  Banc d'essai de bout en bout — node tests/run.mjs [--only=jeu,supabase] [--list]
//
//  Chromium (Playwright) + three.js SIMULÉ (tests/stub-three, avec rasterizer logiciel pour les captures)
//  + plans OpenStreetMap SYNTHÉTIQUES (tests/make-osm.mjs). Aucun accès Internet n'est nécessaire.
//  Ce banc éprouve le code du jeu (données, interface, missions, comptes, sauvegarde, erreurs de chargement…).
//  Il ne remplace PAS un essai dans un vrai navigateur avec le vrai three.js et les vrais plans de Douai.
//  Les captures d'écran sont écrites dans tests/out/.
// ============================================================
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeOSM } from './make-osm.mjs';
import { unproj } from '../js/osm.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STUB = path.join(ROOT, 'tests', 'stub-three');
const OUT = path.join(ROOT, 'tests', 'out');
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.png')) fs.unlinkSync(path.join(OUT, f));

const argv = process.argv.slice(2);
const only = (argv.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);

// ---------- compte-rendu ----------
let passes = 0; const failed = [];
function check(name, ok, detail = '') {
  if (ok) { passes++; console.log('  ✔', name); } else { failed.push(name); console.log('  ✘', name, detail ? '— ' + detail : ''); }
  return ok;
}
const info = (...a) => console.log('   ·', ...a);

// ---------- données de test ----------
const SYN = makeOSM({ withAddr: true }), SYN_NOADDR = makeOSM({ withAddr: false });
const wrap = o => JSON.stringify({ generator: 'synthetic', date: '2026-01-01T00:00:00Z', elements: o.elements });
const OSM_JSON = wrap(SYN), OSM_JSON_NOADDR = wrap(SYN_NOADDR);
const [LAT229, LON229] = unproj(...SYN.meta.addr);

// ---------- serveur statique local (three.js et plans servis depuis le banc d'essai) ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
function makeServer(cfg) {
  const hits = [];
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost'); let p = decodeURIComponent(url.pathname);
    hits.push(req.method + ' ' + p);
    const send = (code, body, type = 'text/plain') => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' }); res.end(req.method === 'HEAD' ? undefined : body); };
    if (p === '/data/douai.osm.json') return cfg.osm ? send(200, cfg.osm, MIME['.json']) : send(404, 'absent');
    if (p === '/data/college.json') return cfg.college ? send(200, cfg.college, MIME['.json']) : send(404, 'absent');
    let file;
    if (p.startsWith('/vendor/three/')) { if (!cfg.three) return send(404, 'absent'); file = path.join(STUB, p.slice('/vendor/three/'.length)); }
    else { if (p.endsWith('/')) p += 'index.html'; file = path.join(ROOT, p); }
    if (!path.resolve(file).startsWith(ROOT)) return send(403, 'interdit');
    fs.readFile(file, (err, buf) => {
      if (err) return send(404, 'absent');
      const tr = cfg.transform && cfg.transform[p];
      send(200, tr ? Buffer.from(tr(buf.toString('utf8'))) : buf, MIME[path.extname(file)] || 'application/octet-stream');
    });
  });
  return new Promise(res => server.listen(0, '127.0.0.1', () => res({ server, hits, base: 'http://127.0.0.1:' + server.address().port })));
}

// ---------- assistant injecté dans la page : répond à la question affichée en passant par l'interface ----------
function installAnswer() {
  window.__answer = async function (correct) {
    const D = await import('/js/data.js');
    const norm = s => String(s).replace(/\s+/g, ' ').trim();
    const card = document.querySelector('#modal .card');
    if (!card) return { error: 'aucune fenêtre ouverte' };
    const cnt = card.querySelector('.cnt'), m = cnt ? /(\d+)\/(\d+)\s*$/.exec(cnt.textContent) : null;
    const text = norm(card.querySelector('h2').innerText);
    const type = card.querySelector('.opts') ? 'qcm' : card.querySelector('#sq') ? 'order' : card.querySelector('#mt') ? 'match' : '?';
    let cands = D.QUESTIONS.filter(x => x.t === type && norm(x.q) === text);
    if (type === 'qcm') { const texts = [...card.querySelectorAll('.opt')].map(b => norm(b.lastChild.textContent)); cands = cands.filter(x => x.o.length === texts.length && x.o.every(t => texts.includes(norm(t)))); }
    const q = cands[0];
    if (!q) return { error: 'question introuvable dans data.js : ' + text.slice(0, 60), type };
    if (type === 'qcm') {
      const opts = [...card.querySelectorAll('.opt')], good = norm(q.o[q.a]);
      const b = correct ? opts.find(o => norm(o.lastChild.textContent) === good) : opts.find(o => norm(o.lastChild.textContent) !== good);
      if (!b) return { error: 'option introuvable', type };
      b.click();
    } else if (type === 'order') {
      const seq = correct ? q.items : [...q.items].reverse();
      for (const it of seq) {
        const b = [...card.querySelectorAll('#pl button:not([disabled])')].find(x => norm(x.textContent) === norm(it));
        if (!b) return { error: 'étape introuvable : ' + it, type };
        b.click();
      }
      const v = card.querySelector('#vl'); if (!v || v.disabled) return { error: 'bouton Valider inactif', type };
      v.click();
    } else if (type === 'match') {
      const n = q.pairs.length;
      for (let i = 0; i < n; i++) {
        card.querySelector(`[data-l="${i}"]`).click();
        const want = norm(q.pairs[correct ? i : (i + 1) % n][1]);
        const b = [...card.querySelectorAll('[data-r]:not([disabled])')].find(x => norm(x.textContent) === want);
        if (!b) return { error: 'association introuvable : ' + want, type };
        b.click();
      }
      const v = card.querySelector('#vl'); if (!v || v.disabled) return { error: 'bouton Valider inactif', type };
      v.click();
    } else return { error: 'type de question inconnu', type };
    const fb = card.querySelector('.fb');
    if (!fb) return { error: 'pas de correction affichée', type };
    const out = { index: m ? +m[1] : 1, total: m ? +m[2] : 1, type, ok: fb.classList.contains('ok'), id: q.id || q.n, hasExplanation: fb.textContent.trim().length > 12 };
    const go = card.querySelector('.actions .btn.primary'); if (!go) return { error: 'pas de bouton Continuer', type };
    go.click();
    return out;
  };
}

// ---------- aides de pilotage ----------
const sleep = ms => new Promise(r => setTimeout(r, ms));
const frames = (page, n = 2) => page.evaluate(n => new Promise(res => { let k = 0; const f = () => (++k >= n ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
async function shot(page, name, { soft = false } = {}) {
  const file = path.join(OUT, name + '.png');
  if (await page.locator('#modal:not(.hidden), #menu:not(.hidden)').count()) await sleep(650);       // laisse finir l'animation d'ouverture de la fenêtre
  if (soft) {
    const f0 = await page.evaluate(() => { globalThis.__SOFT = true; return window.TD.renderer.info.render.frame; });
    await page.waitForFunction(f => window.TD.renderer.info.render.frame >= f + 2, f0, { timeout: 180000 });
    await page.screenshot({ path: file });
    await page.evaluate(() => { globalThis.__SOFT = false; });
  } else await page.screenshot({ path: file });
  return file;
}
async function waitLive(page) { await page.waitForSelector('#auth.live', { timeout: 240000 }); }
async function waitPlaying(page) { await page.waitForFunction(() => window.TD && window.TD.S && !document.querySelector('#hud').classList.contains('hidden'), null, { timeout: 60000 }); }
async function doRegister(page, pseudo, pw, niv = '5e') {
  await page.click('#auth-tabs [data-t=register]'); await page.click(`#a-niv [data-n="${niv}"]`);
  await page.fill('#a-pseudo', pseudo); await page.fill('#a-pw', pw); await page.click('#a-go');
}
async function doLogin(page, pseudo, pw) {
  await page.click('#auth-tabs [data-t=login]'); await page.fill('#a-pseudo', pseudo); await page.fill('#a-pw', pw); await page.click('#a-go');
}
async function skipDialog(page) {
  for (let i = 0; i < 20; i++) {
    if (!(await page.locator('#modal:not(.hidden) #dn').count())) break;
    await page.click('#dn'); await frames(page, 1);
  }
}
async function answerQuiz(page, correct = true) {
  const out = [];
  for (let guard = 0; guard < 14; guard++) {
    await page.waitForSelector('#modal:not(.hidden) .q-head .cnt');
    const r = await page.evaluate(c => window.__answer(c), typeof correct === 'function' ? correct(out.length) : correct);
    out.push(r);
    if (r.error || r.index >= r.total) break;
    await page.waitForFunction(([i, n]) => { const c = document.querySelector('#modal:not(.hidden) .q-head .cnt'); return c && new RegExp(`${i + 1}/${n}\\s*$`).test(c.textContent); }, [r.index, r.total]);
  }
  return out;
}
const closeResult = async page => { await page.waitForSelector('#modal:not(.hidden) .res'); await page.click('#modal .res .btn.primary'); await frames(page, 1); };
const tp = (page, x, z) => page.evaluate(([x, z]) => { const T = window.TD; T.P.x = x; T.P.z = z; T.P.vx = T.P.vz = 0; T.P.y = 0; }, [x, z]);
const snap = (page, fn = 'S') => page.evaluate(k => JSON.parse(JSON.stringify(window.TD[k])), fn);
async function pressE(page) { await frames(page, 2); await page.keyboard.press('KeyE'); }
const busyFree = page => page.waitForFunction(() => !window.TD.G.busy && !window.TD.ui.modalOpen, null, { timeout: 30000 });

// ---------- scénarios ----------
const SCENARIOS = [];

// =====================================================================================================
//  1. Partie complète : plans synthétiques, adresse trouvée dans OSM (addr:housenumber=229)
// =====================================================================================================
SCENARIOS.push({
  name: 'jeu', titre: 'partie complète (plans synthétiques, adresse 229 via OSM)',
  cfg: () => ({ osm: OSM_JSON }),
  async run({ page, base }) {
    const t0 = Date.now();
    await page.goto(base + '/?debug');
    await waitLive(page);
    info(`ville construite en ${((Date.now() - t0) / 1000).toFixed(1)} s`);

    // ---- A. chargement, plans, collège
    const boot = await page.evaluate(() => {
      const T = window.TD, w = T.world, C = w.college, [gx, gz] = C.G, s = Math.sin(C.th), c = Math.cos(C.th);
      const road = w.roadClosest([gx, gz], 80, /Leclerc/i);
      const side = road ? (road.x - gx) * C.d[0] + (road.z - gz) * C.d[1] : null;
      const roadDist = road ? Math.hypot(road.x - gx, road.z - gz) : null;
      const open = []; for (let lz = 4; lz >= -14; lz -= 1) for (const lx of [-2.2, 0, 2.2]) { const [x, z] = C.L2W(lx, lz), [rx, rz] = w.resolve(x, z, 0.42); open.push(Math.hypot(rx - x, rz - z)); }
      const wall = []; for (const lx of [-9, -6, 6, 9]) { const [x, z] = C.L2W(lx, 0), [rx, rz] = w.resolve(x, z, 0.42); wall.push(Math.hypot(rx - x, rz - z)); }
      const inPoly = (x, z, poly) => { let ins = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins; } return ins; };
      let overlap = 0; const pts = [[0, -12], [0, -20], [0, -28], [-8, -28], [8, -28]].map(p => C.L2W(...p));
      for (const cell of w.cells.values()) for (const poly of cell.blds) for (const [x, z] of pts) if (inPoly(x, z, poly)) overlap++;
      const hinges = C.group.children.filter(o => o.isGroup && Math.abs(o.position.z) < 0.01 && Math.abs(Math.abs(o.position.x) - 2.7) < 0.05).map(o => Math.abs(o.rotation.y));
      const sp = C.spawn;
      return { stats: w.stats, via: C.via, street: C.street, gate: C.G, side, roadDist, roadW: road && road.w, open, wall, overlap, hinges, spawnD: Math.hypot(sp[0] - gx, sp[1] - gz), spawnLz: (sp[0] - gx) * s + (sp[1] - gz) * c,
        txt: document.querySelector('#lb-text').textContent, mode: document.querySelector('#a-mode').textContent, calls: T.renderer.info.render.calls, bounds: w.bounds, boundary: !!w.boundary };
    });
    info('stats', JSON.stringify(boot.stats), '· appels de rendu', boot.calls);
    check('plans : bâtiments, voies, commerces, arbres chargés', boot.stats.buildings >= SYN.meta.buildings * 0.8 && boot.stats.roads >= 20 && boot.stats.shops >= 10 && boot.stats.trees >= 40, JSON.stringify(boot.stats));
    check('limite communale lue (polygone administratif)', boot.boundary);
    check('message de fin de chargement', /Douai est prête/.test(boot.txt) && /data\/douai\.osm\.json/.test(boot.txt), boot.txt);
    check('mode de compte local annoncé', /navigateur/.test(boot.mode), boot.mode);
    check('adresse 229 trouvée dans OpenStreetMap', /OpenStreetMap/.test(boot.via), boot.via);
    check('le portail s’ouvre sur l’avenue du Maréchal Leclerc', /Leclerc/.test(boot.street), boot.street);
    const [ax, az] = SYN.meta.addr;
    check('portail aligné sur le numéro 229 (moins de 25 m)', Math.hypot(boot.gate[0] - ax, boot.gate[1] - az) < 25, `écart ${Math.hypot(boot.gate[0] - ax, boot.gate[1] - az).toFixed(1)} m`);
    check('le portail fait face à la chaussée (rue côté +z local)', boot.side > 2, `side=${boot.side}`);
    check('portail à ~3 m du bord de chaussée', boot.roadDist > 3 && boot.roadDist < 15, `distance axe ${boot.roadDist && boot.roadDist.toFixed(1)} m, largeur ${boot.roadW}`);
    check('PORTAIL OUVERT : passage libre sur toute la largeur de l’ouverture', boot.open.every(d => d < 0.02), 'poussée max ' + Math.max(...boot.open).toFixed(2));
    check('les murs de part et d’autre du portail restent solides', boot.wall.every(d => d > 0.15), boot.wall.map(d => d.toFixed(2)).join(','));
    check('deux vantaux grands ouverts (> 80°)', boot.hinges.length === 2 && boot.hinges.every(a => a > 1.4), JSON.stringify(boot.hinges));
    check('le bâtiment OSM qui recouvrait le collège a été remplacé', boot.overlap === 0, boot.overlap + ' point(s) couvert(s)');
    check('point d’apparition : 2,4 m devant le portail, côté rue', Math.abs(boot.spawnD - 2.4) < 0.05 && boot.spawnLz > 2, `${boot.spawnD.toFixed(2)} m, lz=${boot.spawnLz.toFixed(2)}`);
    await shot(page, '01-connexion', { soft: true });

    // ---- B. comptes : refus puis création
    await page.click('#auth-tabs [data-t=register]');
    for (const [p, w, re, nom] of [['ab', 'secret1', /3 à 16/, 'pseudo trop court'], ['Bad Name!', 'secret1', /3 à 16/, 'pseudo avec caractères interdits'], ['Leo59', 'abc', /6 caractères/, 'mot de passe trop court']]) {
      await page.fill('#a-pseudo', p); await page.fill('#a-pw', w); await page.click('#a-go');
      await page.waitForFunction(() => document.querySelector('#a-err').textContent.length > 0);
      const t = await page.textContent('#a-err'); check('inscription refusée : ' + nom, re.test(t), t);
      await page.evaluate(() => { document.querySelector('#a-err').textContent = ''; });
    }
    await shot(page, '02-inscription');
    await doRegister(page, 'Leo59', 'motdepasse', '4e');
    await waitPlaying(page);
    await frames(page, 3);
    const s0 = await snap(page);
    check('compte créé : pseudo, niveau, états initiaux', s0.pseudo === 'Leo59' && s0.niveau === '4e' && s0.xp === 0 && s0.energie === 100 && s0.integrite === 100);
    const ls = await page.evaluate(() => ({ users: localStorage.getItem('td_users'), session: localStorage.getItem('td_session') }));
    check('mot de passe jamais stocké en clair (haché PBKDF2 + sel)', ls.users && !ls.users.includes('motdepasse') && /"hash":"[0-9a-f]{64}"/.test(ls.users) && /"salt":"[0-9a-f]{32}"/.test(ls.users));
    check('session mémorisée', ls.session === 'Leo59');
    check('la fenêtre d’introduction de Skynet s’affiche', await page.locator('#modal:not(.hidden) .dlg .pic.sky').count() === 1);
    await shot(page, '03-intro-skynet', { soft: true });
    await skipDialog(page);
    await busyFree(page).catch(() => {});

    // ---- C. HUD, entrée du collège, traversée du portail
    await page.waitForFunction(() => document.querySelector('#h-pseudo').textContent === 'Leo59', null, { timeout: 5000 }).catch(() => {});
    const hud = await page.evaluate(() => ({ pseudo: document.querySelector('#h-pseudo').textContent, niv: document.querySelector('#h-niv').textContent, lvl: document.querySelector('#h-lvl').textContent, hp: document.querySelector('#t-hp').textContent, en: document.querySelector('#t-en').textContent, trk: document.querySelector('#tracker').textContent, hint: !!document.querySelector('#hint') }));
    check('HUD : pseudo, niveau scolaire, barres, mission en cours', hud.pseudo === 'Leo59' && hud.niv === '4e' && hud.lvl === '1' && hud.hp === '100' && /Bienvenue à Saint-Jean/.test(hud.trk), JSON.stringify(hud));
    await page.evaluate(() => { const T = window.TD, C = T.world.college; T.P.x = C.spawn[0]; T.P.z = C.spawn[1]; T.cam.yaw = C.yaw; T.cam.pitch = 0.28; T.cam.dist = T.cam.cd = 6.5; T.applyTime(10.5); T.S.hour = 10.5; });
    await page.waitForFunction(() => /Leclerc/.test(window.TD.G.street), null, { timeout: 8000 }).catch(() => {});
    check('nom de la rue affiché (HUD)', await page.evaluate(() => /Leclerc/.test(window.TD.G.street) && /Leclerc/.test(document.querySelector('#h-street').textContent)), await page.evaluate(() => window.TD.G.street));
    await shot(page, '04-entree-229-hud', { soft: true });
    await page.keyboard.down('KeyW');
    let crossed = true;
    try {
      await page.waitForFunction(() => { const T = window.TD, C = T.world.college, s = Math.sin(C.th), c = Math.cos(C.th), dx = T.P.x - C.G[0], dz = T.P.z - C.G[1]; return dx * s + dz * c < -10; }, null, { timeout: 25000 });
    } catch { crossed = false; }
    await page.keyboard.up('KeyW');
    const lat = await page.evaluate(() => { const T = window.TD, C = T.world.college, s = Math.sin(C.th), c = Math.cos(C.th), dx = T.P.x - C.G[0], dz = T.P.z - C.G[1]; return [dx * c - dz * s, dx * s + dz * c]; });
    check('en marchant (touche Z/W), le joueur franchit le portail ouvert et entre dans la cour', crossed && Math.abs(lat[0]) < 3.2, `local=(${lat[0].toFixed(1)}, ${lat[1].toFixed(1)})`);
    await page.evaluate(() => { const T = window.TD, C = T.world.college, [x, z] = C.L2W(0, -9); T.P.x = x; T.P.z = z; T.cam.yaw = C.yaw + Math.PI; T.cam.pitch = 0.18; T.cam.dist = T.cam.cd = 7; });
    await frames(page, 3);
    await shot(page, '05-cour-vers-le-portail', { soft: true });
    await page.evaluate(() => { const T = window.TD, C = T.world.college, [x, z] = C.L2W(0, -2); T.P.x = x; T.P.z = z; T.cam.yaw = C.yaw; T.cam.pitch = 0.3; T.cam.dist = T.cam.cd = 9; });
    await frames(page, 3);
    await shot(page, '06-cour-vers-le-batiment', { soft: true });

    // ---- D. Mme Volta (mission 1), carnet de mission
    const npc = await page.evaluate(() => window.TD.world.college.npc);
    await tp(page, npc[0] + 0.5, npc[1] + 0.5);
    await frames(page, 3);
    check('invite « Parler à Mme Volta » affichée près de la professeure', await page.evaluate(() => !document.querySelector('#prompt').classList.contains('hidden') && /Volta/.test(document.querySelector('#pr-t').textContent)), await page.textContent('#prompt'));
    await page.keyboard.press('KeyE');
    await page.waitForSelector('#modal:not(.hidden) .dlg');
    await shot(page, '07-dialogue-volta');
    await skipDialog(page);
    await busyFree(page);
    const s1 = await snap(page);
    check('mission 1 terminée par le dialogue (XP et score gagnés, mission 2 débloquée)', s1.missions.m1 && s1.missions.m1.done && s1.xp >= 60 && !(s1.missions.m2 && s1.missions.m2.done) && (await page.evaluate(() => window.TD.activeMission().id)) === 'm2', JSON.stringify(s1.missions) + ' xp=' + s1.xp);

    // ---- E. borne d'entraînement : compétence au choix, bonnes réponses
    const term = await page.evaluate(() => window.TD.world.college.terminal);
    await tp(page, term[0], term[1]);
    await pressE(page);
    await page.waitForSelector('#modal:not(.hidden) .tr[data-c]');
    await shot(page, '08-borne-entrainement');
    const comps = await page.$$eval('#modal .tr[data-c]:not([disabled])', els => els.map(e => e.dataset.c));
    check('borne : compétences proposées pour le niveau 4e', comps.length >= 8, comps.join(','));
    const xp0 = (await snap(page)).xp;
    await page.click('#modal .tr[data-c]:not([disabled])');
    await page.waitForSelector('#modal:not(.hidden) .q-head .cnt');
    await shot(page, '09-question');
    const tr = await answerQuiz(page, true);
    check('entraînement : 5 questions, toutes validées par l’interface', tr.length === 5 && tr.every(r => !r.error && r.ok), JSON.stringify(tr.filter(r => r.error || !r.ok)));
    await closeResult(page);
    await busyFree(page);
    const s2 = await snap(page);
    check('entraînement : +6 XP par bonne réponse, carnet de compétences mis à jour', Math.round(s2.xp - xp0) === 30 && Object.keys(s2.mastery).length >= 1, `xp ${xp0} → ${s2.xp}`);

    // ---- F. recharge d'énergie à une borne : bonne puis mauvaise réponse, puis abandon
    const st = await page.evaluate(() => { const g = window.TD.G.stations[0]; return [g.x, g.z, window.TD.G.stations.length]; });
    check('bornes d’énergie réparties dans la ville', st[2] >= 10, 'nombre : ' + st[2]);
    await page.evaluate(() => { window.TD.S.energie = 20; window.TD.G.stations.forEach(s => { s.cool = 0; }); });
    await tp(page, st[0], st[1]); await pressE(page);
    await page.waitForSelector('#modal:not(.hidden) .q-head .cnt');
    check('borne : titre « Recharge d’énergie »', /Recharge/.test(await page.textContent('#modal .cnt')));
    await answerQuiz(page, true); await busyFree(page);
    let en = (await snap(page)).energie;
    check('recharge réussie : +45 énergie', en >= 64 && en <= 66, 'énergie ' + en);
    await page.evaluate(() => { window.TD.S.energie = 20; window.TD.G.stations.forEach(s => { s.cool = 0; }); });
    await pressE(page); await page.waitForSelector('#modal:not(.hidden) .q-head .cnt');
    const bad = await answerQuiz(page, false); await busyFree(page);
    en = (await snap(page)).energie;
    check('réponse fausse : recharge partielle (+12) et explication affichée', bad.length === 1 && !bad[0].ok && bad[0].hasExplanation && en >= 31 && en <= 33, 'énergie ' + en);
    await page.evaluate(() => { window.TD.G.stations.forEach(s => { s.cool = 0; }); });
    await pressE(page); await page.waitForSelector('#modal:not(.hidden) .q-head .cnt');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !window.TD.ui.modalOpen && !window.TD.G.busy);
    await frames(page, 4);
    check('abandon d’un défi (Échap) : fenêtre fermée, jeu débloqué, SANS ouvrir le menu', await page.evaluate(() => !window.TD.ui.menuOpen && !window.TD.ui.modalOpen && !window.TD.G.busy));

    // ---- F2. recharges d'énergie portatives (sans quiz)
    const charge = await page.evaluate(() => {
      const T = window.TD, c = T.G.charges[0], inter = T.G.inter.find(i => i.id === 'en1');
      T.S.energie = 20;
      if (!c || !inter) return null;
      inter.use();
      return { n: T.G.charges.length, gained: T.S.energie - 20, avail: c.avail, visible: c.mesh.visible };
    });
    check('recharges d’énergie portatives réparties dans la ville', !!charge && charge.n >= 20, charge && 'nombre : ' + charge.n);
    check('ramasser une recharge : +30 énergie, objet masqué et indisponible', !!charge && charge.gained === 30 && !charge.avail && !charge.visible, charge && JSON.stringify(charge));

    // ---- G. ramassage réel d'un matériau
    const spot = await page.evaluate(() => { const sp = window.TD.G.spots.find(s => s.type === 'bois'); return sp ? [sp.x, sp.z, window.TD.G.spots.length] : null; });
    check('matériaux lowtech répartis (bois, plastique, métal, carton, câble)', !!spot && spot[2] >= 50, spot && 'spots : ' + spot[2]);
    await tp(page, spot[0], spot[1]); await pressE(page);
    await page.waitForFunction(() => window.TD.S.inv.bois === 1);
    check('ramassage du bois : stock +1 et affiché dans le HUD', /🪵|1/.test(await page.textContent('#inv')) && (await snap(page)).tot.bois === 1);

    // ---- H. parcours des 10 missions principales par l'interface (nœuds, collecte, atelier, Skynet)
    const trace = [];
    for (let guard = 0; guard < 80; guard++) {
      const mid = await page.evaluate(() => { const m = window.TD.activeMission(); return m ? m.id : null; });
      if (!mid) break;
      const step = await page.evaluate(() => { const T = window.TD, m = T.activeMission(), ms = T.S.missions[m.id] || { i: 0 }; return { id: m.id, o: m.obj[ms.i] || null }; });
      if (!step.o) { await page.evaluate(() => window.TD.advance()); continue; }
      const o = step.o;
      if (o.t === 'talk') { const n = await page.evaluate(() => window.TD.world.college.npc); await tp(page, n[0], n[1]); await pressE(page); await page.waitForSelector('#modal:not(.hidden) .dlg'); await skipDialog(page); }
      else if (o.t === 'collect') { await page.evaluate(([it, n]) => { window.TD.S.inv[it] = Math.max(window.TD.S.inv[it], n); window.TD.advance(); }, [o.item, o.n]); }
      else if (o.t === 'craft') {
        const w = await page.evaluate(() => window.TD.world.college.workshop); await tp(page, w[0], w[1]); await pressE(page);
        await page.waitForSelector('#modal:not(.hidden) .craft [data-k]');
        if (step.id === 'm3') await shot(page, '10-atelier-lowtech');
        check(`atelier : « ${o.recipe} » fabricable`, await page.evaluate(k => !document.querySelector(`#modal [data-k="${k}"]`).disabled, o.recipe));
        await page.click(`#modal [data-k="${o.recipe}"]`);
        await answerQuiz(page, true); await closeResult(page); await busyFree(page);
      } else if (o.t === 'node' || o.t === 'boss') {
        const tg = await page.evaluate(() => window.TD.G.target); await tp(page, tg.x, tg.z); await frames(page, 3);
        const pr = await page.textContent('#prompt');
        check(`objectif « ${o.poi} » : invite d’interaction à proximité`, /Restaurer|Affronter/.test(pr), pr);
        await page.keyboard.press('KeyE');
        if (o.t === 'boss') { await page.waitForSelector('#modal:not(.hidden) .dlg'); await skipDialog(page); }
        const qs = await answerQuiz(page, true);
        if (o.t === 'boss') await shot(page, '11-boss-skynet-fin');
        await closeResult(page); await busyFree(page);
        trace.push(`${step.id}:${o.poi}:${qs.length}q`);
      }
      await frames(page, 2);
    }
    info('parcours des nœuds :', trace.join(' · '));
    const fin = await snap(page);
    check('les 10 missions principales sont terminées par l’interface', ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'boss'].every(id => fin.missions[id] && fin.missions[id].done), JSON.stringify(Object.keys(fin.missions).filter(k => fin.missions[k].done)));
    check('Skynet vaincue : état « bossDone », corruption à zéro, 4 fabrications', fin.bossDone === true && fin.corruption < 5 && ['eolienne', 'eau', 'velo', 'faraday'].every(r => fin.crafted.includes(r)), `corruption ${fin.corruption}`);
    check('XP, score et niveau cohérents après les missions', fin.xp > 1500 && fin.score > 1500, `xp ${fin.xp}, score ${fin.score}`);
    check('le suivi indique le mode libre', /Mode libre/.test(await page.evaluate(() => document.querySelector('#tracker').textContent) || await (async () => { await frames(page, 15); return page.textContent('#tracker'); })()));

    // ---- I. plan (M), menu (Échap) et ses 7 onglets
    await page.evaluate(() => { const T = window.TD, C = T.world.college; T.P.x = C.spawn[0]; T.P.z = C.spawn[1]; });
    await page.keyboard.press('KeyM');
    await page.waitForSelector('#modal:not(.hidden) #mapcv');
    await frames(page, 2);
    const mapPx = await page.evaluate(() => { const cv = document.querySelector('#mapcv'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let lit = 0; for (let i = 0; i < d.length; i += 4 * 17) if (d[i] + d[i + 1] + d[i + 2] > 120) lit++; return lit; });
    check('plan de la commune dessiné (rues, bâtiments, marqueurs)', mapPx > 300, 'pixels clairs : ' + mapPx);
    await shot(page, '12-plan-de-douai');
    await page.click('#modal #mm2'); await page.click('#modal #mf');
    await page.keyboard.press('KeyM');
    await frames(page, 4);
    check('M referme le plan (il ne se rouvre pas aussitôt)', await page.evaluate(() => !window.TD.ui.modalOpen && !window.TD.G.busy));
    await page.keyboard.press('KeyM'); await page.waitForSelector('#modal:not(.hidden) #mapcv');
    await page.keyboard.press('Escape'); await frames(page, 4);
    check('Échap referme le plan sans ouvrir le menu', await page.evaluate(() => !window.TD.ui.modalOpen && !window.TD.ui.menuOpen));
    // Sur un clavier AZERTY, la touche imprimée « M » envoie code="Semicolon" et key="m".
    const azertyM = () => page.evaluate(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Semicolon', key: 'm', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Semicolon', key: 'm', bubbles: true }));
    });
    await azertyM(); await page.waitForSelector('#modal:not(.hidden) #mapcv');
    check('plan : la touche « M » imprimée fonctionne aussi en AZERTY', true);
    await azertyM(); await frames(page, 4);
    check('M AZERTY referme le plan', await page.evaluate(() => !window.TD.ui.modalOpen));
    await page.keyboard.press('Escape');
    await page.waitForSelector('#menu:not(.hidden) .menu-nav');
    for (const [tab, label] of [['missions', 'missions'], ['skills', 'competences'], ['stats', 'profil'], ['rules', 'regles'], ['board', 'classement'], ['opts', 'options'], ['about', 'apropos']]) {
      await page.click(`#menu [data-t="${tab}"]`);
      await page.waitForFunction(() => !/Chargement…/.test(document.querySelector('#mn-body').textContent));
      const len = (await page.textContent('#mn-body')).length;
      check(`menu : onglet « ${label} » rempli`, len > 60, len + ' caractères');
      if (['missions', 'skills', 'stats', 'rules', 'board', 'opts', 'about'].includes(tab)) await shot(page, `13-menu-${label}`);
    }
    const body = await page.textContent('#mn-body');
    check('À propos : source des plans, entrée 229 et crédits OpenStreetMap', /data\/douai\.osm\.json/.test(body) && /229 avenue du Maréchal Leclerc/.test(body) && /OpenStreetMap/.test(body));
    await page.click('#menu [data-t="skills"]');
    const skillsTxt = await page.textContent('#mn-body');
    check('carnet : 3 thèmes, 9 compétences, 55 connaissances listés', ['T1', 'T2', 'T3'].every(t => skillsTxt.includes(t + ' · ')) && ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9'].every(c => skillsTxt.includes(c)) && /55 connaissances/.test(skillsTxt));
    await page.click('#menu [data-t="board"]');
    await page.waitForFunction(() => document.querySelector('#mn-body .lbtab'));
    check('classement local : le joueur y figure avec son score', /Leo59/.test(await page.textContent('#mn-body .lbtab')));
    await page.click('#menu [data-t="opts"]');
    await page.selectOption('#o-niv', '3e');
    check('options : changement de niveau scolaire (3e)', (await snap(page)).niveau === '3e');
    await page.selectOption('#o-q', 'low'); await page.selectOption('#o-dist', '400');
    await page.waitForFunction(() => window.TD.OPT.quality === 'low' && window.TD.OPT.dist === 400);
    await page.selectOption('#o-q', 'medium'); await page.selectOption('#o-dist', '650');
    await page.click('#mn-res');
    await page.waitForFunction(() => !window.TD.ui.menuOpen);
    check('menu refermé (Reprendre)', true);

    // ---- J. niveaux : le filtre 5e ⊂ 4e ⊂ 3e
    const lv = await page.evaluate(() => {
      const T = window.TD, res = {}; const keep = T.S.niveau;
      for (const n of ['5e', '4e', '3e']) { T.S.niveau = n; const qs = T.pickQuestions(null, 200); res[n] = [...new Set(qs.map(q => q.lv))].sort().join(','); res[n + '#'] = qs.length; }
      T.S.niveau = keep; return res;
    });
    check('questions filtrées par niveau (5e : 5e seulement ; 4e : 5e+4e ; 3e : toutes)', lv['5e'] === '5e' && lv['4e'] === '4e,5e' && lv['3e'] === '3e,4e,5e' && lv['3e#'] === 131, JSON.stringify(lv));

    // ---- K. cycle jour / nuit, corruption, drones, EMP
    await page.evaluate(() => { const T = window.TD, C = T.world.college, [x, z] = C.L2W(0, 6); T.P.x = x; T.P.z = z; T.cam.yaw = C.yaw; T.cam.pitch = 0.22; T.cam.dist = T.cam.cd = 8; T.S.hour = 23; T.applyTime(23); });
    await frames(page, 3);
    await shot(page, '14-nuit', { soft: true });
    await page.evaluate(() => { const T = window.TD; T.S.hour = 19.2; T.applyTime(19.2); });
    await frames(page, 3);
    await shot(page, '15-crepuscule', { soft: true });
    await page.evaluate(() => { const T = window.TD, C = T.world.college, [x, z] = C.L2W(0, 40); T.P.x = x; T.P.z = z; T.S.hour = 12; T.S.corruption = 80; T.S.energie = T.S.energieMax; T.S.integrite = T.S.integriteMax; T.applyTime(12); });
    await page.waitForFunction(() => window.TD.G.drones.length >= 1, null, { timeout: 30000 });
    check('corruption élevée : les drones de Skynet apparaissent hors du collège', true);
    await page.evaluate(() => { const T = window.TD, d = T.G.drones[0]; d.m.position.set(T.P.x + 3, 2, T.P.z); });
    const e0 = (await snap(page)).energie, k0 = (await snap(page)).kills;
    await page.keyboard.press('KeyR'); await frames(page, 2);
    const s3 = await snap(page);
    check('EMP (R) : −15 énergie et drone proche neutralisé', Math.round(e0 - s3.energie) >= 14 && s3.kills === k0 + 1, `énergie ${e0}→${s3.energie}, kills ${k0}→${s3.kills}`);
    await shot(page, '16-corruption-skynet', { soft: true });
    await page.evaluate(() => { const T = window.TD; T.S.corruption = 20; T.S.hour = 10.5; T.applyTime(10.5); });

    // ---- L. véhicule électrique
    const car = await page.evaluate(() => { const c = window.TD.G.cars[0]; return c ? [c.x, c.z, window.TD.G.cars.length, c.group.children.filter(o => o.isSprite).length] : null; });
    check('véhicules électriques de service garés près du collège', !!car && car[2] >= 3, car && 'nombre : ' + car[2]);
    check('les voitures que le joueur peut prendre portent « VTC »', !!car && car[3] > 0, car && 'sprite VTC : ' + car[3]);
    const follow = await page.evaluate(async () => {
      const { Follower } = await import('/js/entities.js');
      const mesh = { position: { set() {} }, rotation: { y: 0 } };
      const f = new Follower({ pts: [[0, 0], [50, 0]] }, mesh, 10, 1);
      f.i = 0; f.t = 0.95; f.dir = 1; f.place();
      const dir0 = f.dir; f.step(1);
      return { done: f.done, dir0, dir: f.dir };
    });
    check('circulation : une voiture ne fait plus demi-tour en fin de rue', follow.done && follow.dir === follow.dir0, JSON.stringify(follow));
    if (car) {
      await tp(page, car[0] + 1.5, car[1]); await frames(page, 2);
      await page.keyboard.press('KeyF'); await frames(page, 2);
      const inCar = await page.evaluate(() => !!window.TD.P.car);
      check('F : le joueur monte dans le véhicule', inCar);
      const p0 = await page.evaluate(() => [window.TD.P.x, window.TD.P.z]);
      await page.keyboard.down('KeyW'); await sleep(1800); await page.keyboard.up('KeyW');
      const p1 = await page.evaluate(() => [window.TD.P.x, window.TD.P.z]);
      check('le véhicule avance (touche Z/W)', Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > 3, 'déplacement ' + Math.hypot(p1[0] - p0[0], p1[1] - p0[1]).toFixed(1) + ' m');
      await shot(page, '17-vehicule', { soft: true });
      await page.keyboard.press('KeyF'); await frames(page, 2);
      check('F : le joueur descend du véhicule', await page.evaluate(() => !window.TD.P.car));
    }

    // ---- M. la ville : vues dans les rues, limites de la commune, performances
    const view = await page.evaluate(() => {
      const w = window.TD.world; let best = null;
      for (const cell of w.cells.values()) for (const sh of cell.shops) {
        const e = w.facadeFor(sh.x, sh.z); if (!e) continue;
        const d = Math.hypot(sh.x - w.college.G[0], sh.z - w.college.G[1]);
        if (d > 60 && (!best || d < best.d)) best = { d, name: sh.name, e };
      }
      return best;
    });
    check('commerces : façades de magasins repérées dans la ville', !!view);
    if (view) {
      await page.evaluate(v => { const T = window.TD, e = v.e, [x, z] = T.world.findFree(e.x + e.nx * 7, e.z + e.nz * 7, 12); T.P.x = x; T.P.z = z; T.cam.yaw = Math.atan2(e.nx, e.nz); T.cam.pitch = 0.1; T.cam.dist = T.cam.cd = 5; T.S.hour = 14; T.applyTime(14); }, view);
      await frames(page, 4);
      info('vue sur le commerce :', view.name);
      await shot(page, '18-rue-commerces', { soft: true });
    }
    const perf = await page.evaluate(() => {
      const T = window.TD, w = T.world, b = w.bounds, res = { sim: 0, calls: [], err: null };
      const spots = [[0.5, 0.5], [0.1, 0.1], [0.9, 0.9], [0.1, 0.9], [0.9, 0.1], [0.5, 0.05]].map(([a, c]) => [b.minx + (b.maxx - b.minx) * a, b.minz + (b.maxz - b.minz) * c]);
      try {
        for (const [x, z] of spots) { const [fx, fz] = w.findFree(x, z, 60); T.P.x = fx; T.P.z = fz; for (let i = 0; i < 20; i++) T.sim(1 / 30); T.renderer.render(T.scene, T.camera); res.calls.push(T.renderer.info.render.calls); }
        const [cx, cz] = w.college.spawn; T.P.x = cx; T.P.z = cz;
        const t0 = performance.now(); for (let i = 0; i < 150; i++) T.sim(1 / 60); res.sim = (performance.now() - t0) / 150;
      } catch (e) { res.err = String(e && e.stack || e); }
      return res;
    });
    check('traversée de toute la commune sans exception', !perf.err, perf.err);
    info(`pas de simulation moyen ${perf.sim.toFixed(2)} ms · appels de rendu aux 6 coins/centre : ${perf.calls.join(', ')}`);
    check('le brouillard et le découpage par cellules limitent les appels de rendu', Math.max(...perf.calls) < 4000, 'max ' + Math.max(...perf.calls));
    check('coût de la logique de jeu raisonnable (< 12 ms par image)', perf.sim < 12, perf.sim.toFixed(2) + ' ms');
    const lim = await page.evaluate(() => { const T = window.TD, w = T.world; const out = []; for (let i = 0; i < 40; i++) { const x = w.bounds.minx - 50 + Math.random() * (w.bounds.maxx - w.bounds.minx + 100), z = w.bounds.minz - 50 + Math.random() * (w.bounds.maxz - w.bounds.minz + 100); if (!w.inBounds(x, z)) out.push([x, z]); } return { n: out.length, ok: out.every(([x, z]) => !w.inBounds(x, z)) }; });
    check('hors de la limite communale : zone interdite', lim.ok && lim.n > 0, `${lim.n} points testés`);

    // ---- N. audit de TOUTES les questions par l'interface (réponse juste, puis réponse fausse)
    const audit = await page.evaluate(async () => {
      const D = await import('/js/data.js'), T = window.TD; const bad = []; let n = 0, noExpl = 0;
      for (const q of D.QUESTIONS) for (const good of [true, false]) {
        const p = T.ui.askOne(q, D.themeOfNotion(q.n), D.notionOf(q.n), 'audit 1/1');
        const r = await window.__answer(good); const res = await p; T.ui.closeModal(); n++;
        if (r.error) bad.push(`${q.id || q.n} : ${r.error}`); else { if (r.ok !== good || res !== good) bad.push(`${q.id || q.n} (${q.t}) : ${good ? 'bonne' : 'mauvaise'} réponse mal évaluée`); if (!r.hasExplanation) noExpl++; }
      }
      return { n, bad: bad.slice(0, 8), noExpl };
    });
    check(`audit interface : ${audit.n / 2} questions × (juste + fausse) correctement évaluées`, audit.bad.length === 0, audit.bad.join(' | '));
    check('chaque question affiche une explication pédagogique', audit.noExpl === 0, audit.noExpl + ' sans explication');
    await page.evaluate(() => { window.TD.ui.closeModal(); window.TD.G.busy = false; });

    // ---- O. sauvegarde, rechargement, reconnexion
    const before = await snap(page);
    const pos0 = await page.evaluate(() => [window.TD.P.x, window.TD.P.z]);
    await page.evaluate(() => window.TD.save(true));
    await page.reload();
    await waitLive(page);
    check('après rechargement : pseudo mémorisé dans le formulaire', await page.inputValue('#a-pseudo') === 'Leo59');
    await doLogin(page, 'Leo59', 'mauvais-mdp');
    await page.waitForFunction(() => document.querySelector('#a-err').textContent.length > 0);
    check('connexion refusée avec un mauvais mot de passe', /incorrect/i.test(await page.textContent('#a-err')), await page.textContent('#a-err'));
    await page.click('#auth-tabs [data-t=register]'); await page.fill('#a-pseudo', 'LEO59'); await page.fill('#a-pw', 'autre-mdp'); await page.click('#a-go');
    await page.waitForFunction(() => /existe/.test(document.querySelector('#a-err').textContent));
    check('inscription refusée si le pseudo existe déjà (sans tenir compte de la casse)', true);
    await doLogin(page, 'Leo59', 'motdepasse');
    await waitPlaying(page);
    const after = await snap(page);
    const pos1 = await page.evaluate(() => [window.TD.P.x, window.TD.P.z]);
    check('XP, score, inventaire, missions, fabrications et niveau retrouvés à la reconnexion', after.xp === before.xp && Math.floor(after.score) === Math.floor(before.score) && after.niveau === '3e' && after.bossDone === true && after.crafted.length === 4 && JSON.stringify(after.mastery) === JSON.stringify(before.mastery), `xp ${before.xp}→${after.xp}`);
    check('position retrouvée (à 5 m près)', Math.hypot(pos1[0] - pos0[0], pos1[1] - pos0[1]) < 5, `${Math.hypot(pos1[0] - pos0[0], pos1[1] - pos0[1]).toFixed(1)} m`);
    check('le message de retour remplace l’introduction (pas de seconde intro)', await page.locator('#modal:not(.hidden) .dlg').count() === 0 && /Bon retour/.test(await page.textContent('#banner')), await page.textContent('#banner'));
    await shot(page, '19-reconnexion-hud', { soft: true });
    await page.keyboard.press('Escape');
    await page.waitForSelector('#menu:not(.hidden)');
    await page.click('#mn-out');
    await page.waitForFunction(() => performance.now() > 0 && document.querySelector('#auth') !== null);
    await waitLive(page);
    check('déconnexion : retour à l’écran de connexion (session effacée)', await page.evaluate(() => localStorage.getItem('td_session') === null));
  }
});

// =====================================================================================================
//  2. Adresse trouvée par le géocodeur officiel (aucune balise addr:* dans OSM, pas de college.json)
// =====================================================================================================
SCENARIOS.push({
  name: 'geocodeur', titre: 'entrée 229 localisée par le géocodeur officiel (BAN / Géoplateforme)',
  cfg: () => ({ osm: OSM_JSON_NOADDR }),
  routes: async (route, url, req) => {
    if (url.hostname === 'data.geopf.fr') {
      const q = url.searchParams.get('q') || '';
      const features = /229/.test(q) ? [
        { type: 'Feature', geometry: { type: 'Point', coordinates: [LON229 + 0.01, LAT229 + 0.01] }, properties: { label: 'Avenue du Maréchal Leclerc 59500 Douai', score: 0.9, type: 'street', postcode: '59500' } },   // « rue » sans numéro : doit être ignoré
        { type: 'Feature', geometry: { type: 'Point', coordinates: [LON229, LAT229] }, properties: { label: '229 Avenue du Maréchal Leclerc 59500 Douai', score: 0.97, housenumber: '229', postcode: '59500', city: 'Douai', type: 'housenumber' } }] : [];
      await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ type: 'FeatureCollection', features }) });
      return true;
    }
    return false;
  },
  async run({ page, base }) {
    await page.goto(base + '/?debug'); await waitLive(page);
    const c = await page.evaluate(() => { const C = window.TD.world.college; return { via: C.via, street: C.street, G: C.G, hint: C.hint }; });
    check('adresse localisée par le géocodeur officiel', /géocodeur/.test(c.via), c.via);
    check('le résultat « rue » sans numéro est ignoré : portail à moins de 25 m du 229', Math.hypot(c.G[0] - SYN.meta.addr[0], c.G[1] - SYN.meta.addr[1]) < 25, `écart ${Math.hypot(c.G[0] - SYN.meta.addr[0], c.G[1] - SYN.meta.addr[1]).toFixed(1)} m`);
    check('portail sur l’avenue du Maréchal Leclerc', /Leclerc/.test(c.street), c.street);
    await shot(page, '20-geocodeur', { soft: true });
  }
});

// =====================================================================================================
//  3. Adresse fournie par data/college.json (écrit au déploiement)
// =====================================================================================================
SCENARIOS.push({
  name: 'college-json', titre: 'entrée 229 lue dans data/college.json',
  cfg: () => ({ osm: OSM_JSON_NOADDR, college: JSON.stringify({ lat: LAT229, lon: LON229, via: 'géocodeur officiel (BAN) — écrit au déploiement' }) }),
  async run({ page, base, srv }) {
    await page.goto(base + '/?debug'); await waitLive(page);
    const c = await page.evaluate(() => { const C = window.TD.world.college; return { via: C.via, street: C.street, G: C.G }; });
    check('position lue dans data/college.json', /écrit au déploiement/.test(c.via), c.via);
    check('portail aligné sur le 229, côté avenue du Maréchal Leclerc', /Leclerc/.test(c.street) && Math.hypot(c.G[0] - SYN.meta.addr[0], c.G[1] - SYN.meta.addr[1]) < 25, c.street);
    check('aucun appel inutile au géocodeur lorsque college.json existe', !srv.hits.some(h => /geopf|api-adresse/.test(h)));
  }
});

// =====================================================================================================
//  4. Géocodeur injoignable et pas d'adresse : repli sur la voie « Leclerc » la plus proche
// =====================================================================================================
SCENARIOS.push({
  name: 'repli-leclerc', titre: 'adresse introuvable : repli sur la voie « Leclerc » la plus proche',
  cfg: () => ({ osm: OSM_JSON_NOADDR }),
  async run({ page, base }) {
    await page.goto(base + '/?debug'); await waitLive(page);
    const c = await page.evaluate(() => { const T = window.TD, C = T.world.college, w = T.world; const r = w.roadClosest(C.G, 40, /Leclerc/i); return { via: C.via, street: C.street, near: !!r, d: r ? Math.hypot(r.x - C.G[0], r.z - C.G[1]) : null }; });
    check('repli signalé (estimation)', /estimation/.test(c.via), c.via);
    check('le portail se trouve quand même sur l’avenue du Maréchal Leclerc', /Leclerc/.test(c.street) && c.near, JSON.stringify(c));
    await page.click('#auth-tabs [data-t=register]'); await page.fill('#a-pseudo', 'Repli1'); await page.fill('#a-pw', 'azerty12'); await page.click('#a-go'); await waitPlaying(page);
    await skipDialog(page);
    await page.keyboard.down('KeyW');
    let ok = true; try { await page.waitForFunction(() => { const T = window.TD, C = T.world.college, s = Math.sin(C.th), c = Math.cos(C.th); return (T.P.x - C.G[0]) * s + (T.P.z - C.G[1]) * c < -8; }, null, { timeout: 25000 }); } catch { ok = false; }
    await page.keyboard.up('KeyW');
    check('portail franchissable aussi dans ce mode', ok);
  }
});

// =====================================================================================================
//  5. Plans de Douai introuvables : ville de secours, le jeu reste jouable
// =====================================================================================================
SCENARIOS.push({
  name: 'secours', titre: 'plans injoignables : ville de secours',
  cfg: () => ({ osm: null }),
  async run({ page, base }) {
    await page.goto(base + '/?debug'); await waitLive(page);
    const t = await page.textContent('#lb-text');
    check('l’écran annonce la ville de secours', /secours/.test(t), t);
    await doRegister(page, 'Secours1', 'azerty12', '5e'); await waitPlaying(page);
    await page.waitForFunction(() => /secours/i.test(document.querySelector('#toasts').textContent));
    check('un message prévient le joueur que les vrais plans manquent', true);
    await skipDialog(page);
    const sp = await page.evaluate(() => { const T = window.TD, C = T.world.college; return { via: C.via, st: T.world.stats }; });
    info('collège placé via :', sp.via, '· stats', JSON.stringify(sp.st));
    check('la ville de secours contient bâtiments et rues', sp.st.buildings > 100 && sp.st.roads > 10, JSON.stringify(sp.st));
    await page.keyboard.down('KeyW'); await sleep(2500); await page.keyboard.up('KeyW');
    await shot(page, '21-ville-de-secours', { soft: true });
    await page.keyboard.press('Escape'); await page.waitForSelector('#menu:not(.hidden)');
    await page.click('#menu [data-t="about"]');
    check('À propos : avertissement « plans réels indisponibles »', /plans réels de Douai n’ont pas pu être chargés/.test(await page.textContent('#mn-body')));
  }
});

// =====================================================================================================
//  6. Navigateur sans WebGL
// =====================================================================================================
SCENARIOS.push({
  name: 'sans-webgl', titre: 'WebGL indisponible : message clair',
  cfg: () => ({ osm: OSM_JSON }),
  init: () => { globalThis.__NO_GL = true; },
  allow: [/Error creating WebGL context/],
  allowErrors: [/Error creating WebGL context/],       // main.js interrompt volontairement son exécution après avoir affiché le message
  async run({ page, base }) {
    await page.goto(base + '/');
    await page.waitForSelector('#noscript:not(.hidden)', { timeout: 30000 });
    const t = await page.textContent('#noscript');
    check('message « WebGL désactivé ou indisponible »', /WebGL/.test(t), t);
    check('l’écran de connexion est masqué', await page.evaluate(() => document.querySelector('#auth').classList.contains('hidden')));
    await shot(page, '22-sans-webgl');
  }
});

// =====================================================================================================
//  7. three.js introuvable (ni copie locale ni CDN)
// =====================================================================================================
SCENARIOS.push({
  name: 'sans-three', titre: 'moteur 3D introuvable : message clair',
  cfg: () => ({ osm: OSM_JSON, three: false }),
  allow: [/Failed to load resource/, /Failed to fetch dynamically imported module/],
  async run({ page, base }) {
    await page.goto(base + '/');
    await page.waitForSelector('#noscript:not(.hidden)', { timeout: 30000 });
    const t = await page.textContent('#noscript');
    check('message « moteur 3D (three.js) n’a pas pu être chargé »', /three\.js/.test(t), t);
    check('l’écran de connexion est masqué', await page.evaluate(() => document.querySelector('#auth').classList.contains('hidden')));
  }
});

// =====================================================================================================
//  8. Repli sur le CDN quand vendor/three est absent
// =====================================================================================================
SCENARIOS.push({
  name: 'cdn', titre: 'repli sur le CDN jsDelivr (three@0.160.0) si vendor/three est absent',
  cfg: () => ({ osm: OSM_JSON, three: false }),
  allow: [/vendor\/three/],
  routes: async (route, url) => {
    if (url.hostname === 'cdn.jsdelivr.net') {
      const m = /^\/npm\/three@0\.160\.0\/(.*)$/.exec(url.pathname);
      const f = m && path.join(STUB, m[1]);
      if (f && fs.existsSync(f)) { await route.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) }); return true; }
      await route.fulfill({ status: 404, body: 'absent' }); return true;
    }
    return false;
  },
  async run({ page, base }) {
    await page.goto(base + '/?debug'); await waitLive(page);
    check('le jeu démarre avec three.js servi par le CDN', await page.evaluate(() => !!window.TD && window.TD.world.stats.buildings > 100));
  }
});

// =====================================================================================================
//  9. Mode en ligne (Supabase simulé) : comptes, sauvegarde distante, classement
// =====================================================================================================
function mockSupabase() {
  const users = new Map(), saves = new Map(); let n = 0; const log = [];
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'apikey, authorization, content-type, prefer, x-client-info', 'access-control-allow-methods': 'GET, POST, PATCH, OPTIONS' };
  const json = (route, status, body) => route.fulfill({ status, contentType: 'application/json', headers: cors, body: JSON.stringify(body) });
  const tokenFor = u => ({ access_token: 'at-' + u.id, refresh_token: 'rt-' + u.id, token_type: 'bearer', expires_in: 3600, user: { id: u.id, email: u.email } });
  const handler = async (route, url, req) => {
    if (url.hostname !== 'mock.supabase.co') return false;
    if (req.method() === 'OPTIONS') { await route.fulfill({ status: 204, headers: cors }); return true; }
    log.push(req.method() + ' ' + url.pathname + url.search);
    const body = req.postData() ? JSON.parse(req.postData()) : null, auth = (req.headers()['authorization'] || '').replace('Bearer ', '');
    if (!req.headers()['apikey']) { await json(route, 401, { message: 'No API key' }); return true; }
    if (url.pathname === '/auth/v1/signup') {
      if (users.has(body.email)) { await json(route, 422, { msg: 'User already registered' }); return true; }
      const u = { id: 'u' + (++n), email: body.email, pw: body.password }; users.set(body.email, u);
      await json(route, 200, { id: u.id, email: u.email, identities: [] }); return true;     // « Confirm email » désactivé : jeton obtenu au 2e appel dans le client
    }
    if (url.pathname === '/auth/v1/token') {
      const gt = url.searchParams.get('grant_type');
      if (gt === 'password') { const u = users.get(body.email); if (!u || u.pw !== body.password) { await json(route, 400, { error: 'invalid_grant', error_description: 'Invalid login credentials' }); return true; } await json(route, 200, tokenFor(u)); return true; }
      if (gt === 'refresh_token') { const u = [...users.values()].find(x => 'rt-' + x.id === body.refresh_token); if (!u) { await json(route, 400, { error: 'invalid_grant', error_description: 'Invalid Refresh Token' }); return true; } await json(route, 200, tokenFor(u)); return true; }
    }
    if (url.pathname === '/rest/v1/saves') {
      const u = [...users.values()].find(x => 'at-' + x.id === auth);
      if (!u) { await json(route, 401, { message: 'JWT expired' }); return true; }
      if (req.method() === 'GET') { const row = saves.get(u.id); await json(route, 200, row ? [{ data: row.data }] : []); return true; }
      if (req.method() === 'POST') { if (body.user_id !== u.id) { await json(route, 403, { message: 'new row violates row-level security policy' }); return true; } saves.set(u.id, body); await route.fulfill({ status: 201, headers: cors, body: '' }); return true; }
    }
    if (url.pathname === '/rest/v1/leaderboard') {
      await json(route, 200, [...saves.values()].sort((a, b) => b.score - a.score).map(r => ({ pseudo: r.pseudo, score: r.score, niveau: r.niveau }))); return true;
    }
    await json(route, 404, { message: 'inconnu ' + url.pathname }); return true;
  };
  return { handler, users, saves, log };
}
const SUPA = mockSupabase();
SCENARIOS.push({
  name: 'supabase', titre: 'mode en ligne (API Supabase simulée) : inscription, sauvegarde, classement',
  cfg: () => ({ osm: OSM_JSON, transform: { '/js/config.js': s => s.replace("type: 'local'", "type: 'supabase'").replace("supabaseUrl: ''", "supabaseUrl: 'https://mock.supabase.co'").replace("supabaseKey: ''", "supabaseKey: 'anon-test-key'") } }),
  routes: SUPA.handler,
  async run({ page, base }) {
    await page.goto(base + '/?debug'); await waitLive(page);
    check('mode en ligne annoncé', /en ligne/.test(await page.textContent('#a-mode')), await page.textContent('#a-mode'));
    await doRegister(page, 'Online1', 'secret99', '3e'); await waitPlaying(page); await skipDialog(page);
    check('inscription en ligne : compte créé côté serveur', SUPA.users.has('online1@joueurs.techno-douai.app'));
    check('sauvegarde initiale envoyée (RLS : user_id = jeton)', SUPA.saves.size === 1 && [...SUPA.saves.values()][0].pseudo === 'Online1' && [...SUPA.saves.values()][0].niveau === '3e');
    await page.evaluate(() => { const T = window.TD; T.addXP(120); T.S.score += 345; });
    await page.evaluate(() => window.TD.save(true));
    await sleep(300);
    const row = [...SUPA.saves.values()][0];
    check('progression envoyée au serveur (score, XP dans data)', row.score >= 345 && row.data.xp === 120, `score ${row.score}, xp ${row.data && row.data.xp}`);
    // classement en ligne
    await page.keyboard.press('Escape'); await page.waitForSelector('#menu:not(.hidden)');
    await page.click('#menu [data-t="board"]'); await page.waitForFunction(() => document.querySelector('#mn-body .lbtab'));
    check('classement en ligne : pseudo, niveau, score (aucune autre donnée)', /Online1/.test(await page.textContent('#mn-body .lbtab')) && /en ligne/.test(await page.textContent('#mn-body')));
    // nouvelle session : reconnexion depuis le serveur
    await page.evaluate(() => { localStorage.clear(); });
    await page.reload(); await waitLive(page);
    await doLogin(page, 'Online1', 'mauvais'); await page.waitForFunction(() => document.querySelector('#a-err').textContent.length > 0);
    check('mauvais mot de passe : message en français', /incorrect/.test(await page.textContent('#a-err')), await page.textContent('#a-err'));
    await page.click('#auth-tabs [data-t=register]'); await page.fill('#a-pseudo', 'online1'); await page.fill('#a-pw', 'secret99'); await page.click('#a-go');
    await page.waitForFunction(() => /existe déjà/.test(document.querySelector('#a-err').textContent));
    check('pseudo déjà pris : message en français', true);
    await doLogin(page, 'Online1', 'secret99'); await waitPlaying(page);
    check('reconnexion : progression restaurée depuis le serveur', (await snap(page)).xp === 120 && (await snap(page)).niveau === '3e');
    check('le jeton d’accès accompagne les requêtes de sauvegarde', SUPA.log.some(l => /GET \/rest\/v1\/saves\?select=data&user_id=eq\.u1/.test(l)));
  }
});

// =====================================================================================================
//  10. Téléphone : écran de connexion adapté (le jeu lui-même se joue au clavier et à la souris)
// =====================================================================================================
SCENARIOS.push({
  name: 'mobile', titre: 'petit écran (390 × 844, tactile)',
  viewport: { width: 390, height: 844 }, contextOptions: { isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  cfg: () => ({ osm: OSM_JSON }),
  async run({ page, base }) {
    await page.goto(base + '/?debug'); await waitLive(page);
    const ov = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, authOverflow: (() => { const a = document.querySelector('#auth'); return a.scrollWidth - a.clientWidth; })(), btn: document.querySelector('#a-go').getBoundingClientRect().toJSON() }));
    check('aucun défilement horizontal de la page', ov.sw <= ov.iw + 1, `${ov.sw} > ${ov.iw}`);
    check('bouton de connexion visible dans la largeur de l’écran', ov.btn.right <= ov.iw + 1 && ov.btn.width > 150, JSON.stringify(ov.btn));
    await shot(page, '23-mobile-connexion', { soft: true });
    await doRegister(page, 'Mobile1', 'azerty12', '5e'); await waitPlaying(page);
    await page.waitForFunction(() => /clavier et à la souris/.test(document.querySelector('#toasts').textContent));
    check('message : le jeu se joue au clavier et à la souris', true);
    await skipDialog(page);
    await shot(page, '24-mobile-hud', { soft: true });
  }
});

// ---------- exécution ----------
function benign(l, origin, sc) {
  if (/AudioContext/i.test(l.text)) return true;
  if ((sc.allow || []).some(re => re.test(l.text))) return true;
  const u = l.url || '';
  if (/Failed to load resource/.test(l.text) && (!u.startsWith(origin) || /\/data\/|\/vendor\/three\//.test(u))) return true;
  return false;
}
async function runScenario(browser, sc) {
  console.log(`\n▶ ${sc.name} — ${sc.titre}`);
  const t0 = Date.now(), cfg = { osm: null, college: null, three: true, transform: null, ...(sc.cfg ? sc.cfg() : {}) };
  const srv = await makeServer(cfg), origin = new URL(srv.base).origin;
  const ctx = await browser.newContext({ viewport: sc.viewport || { width: 1280, height: 720 }, locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block', deviceScaleFactor: 1, ...(sc.contextOptions || {}) });
  await ctx.addInitScript(installAnswer); if (sc.init) await ctx.addInitScript(sc.init);
  await ctx.route(u => u.origin !== origin, async route => {
    const req = route.request(), url = new URL(req.url());
    if (sc.routes && await sc.routes(route, url, req, srv)) return;
    if (url.hostname === 'fonts.googleapis.com') return route.fulfill({ status: 200, contentType: 'text/css', body: '/* polices non chargées pendant les tests */' });
    return route.abort('internetdisconnected');
  });
  const page = await ctx.newPage(); page.setDefaultTimeout(60000);
  const logs = { console: [], errors: [] };
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.console.push({ type: m.type(), text: m.text(), url: (m.location() || {}).url || '' }); });
  page.on('pageerror', e => logs.errors.push((e && e.stack) || String(e)));
  try { await sc.run({ page, ctx, base: srv.base, srv, logs, cfg }); }
  catch (e) {
    check(sc.name + ' : exécution sans interruption', false, e && e.message);
    console.log(String(e && e.stack || e).split('\n').slice(0, 6).join('\n'));
    try { await page.screenshot({ path: path.join(OUT, `ECHEC-${sc.name}.png`) }); } catch { /* page fermée */ }
  }
  const bad = logs.console.filter(l => !benign(l, origin, sc));
  const errs = logs.errors.filter(e => !(sc.allowErrors || []).some(re => re.test(e)));
  check('aucune exception JavaScript non rattrapée', errs.length === 0, (errs[0] || '').split('\n').slice(0, 3).join(' / '));
  check('aucune erreur ni avertissement console inattendu', bad.length === 0, bad.slice(0, 3).map(l => `${l.type}: ${l.text}`).join(' | '));
  await ctx.close(); await new Promise(r => srv.server.close(r));
  console.log(`  (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}

if (argv.includes('--list')) { for (const s of SCENARIOS) console.log(s.name.padEnd(14), s.titre); process.exit(0); }
const browser = await chromium.launch();
const T0 = Date.now();
for (const sc of SCENARIOS) if (!only.length || only.includes(sc.name)) await runScenario(browser, sc);
await browser.close();
const total = passes + failed.length;
console.log(`\n${failed.length ? '✘' : '✔'} ${passes}/${total} vérifications réussies en ${((Date.now() - T0) / 1000).toFixed(0)} s · captures dans tests/out/`);
if (failed.length) { console.log('Échecs :'); for (const f of failed) console.log('  -', f); }
fs.writeFileSync(path.join(OUT, 'rapport.json'), JSON.stringify({ date: new Date().toISOString(), passes, failed, total }, null, 2));
process.exit(failed.length ? 1 : 0);

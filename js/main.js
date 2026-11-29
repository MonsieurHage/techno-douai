// ============================================================
//  TECHNO DOUAI — boucle de jeu principale
//  Chargement de la ville (OpenStreetMap) → comptes → monde 3D → missions, quiz, lowtech, Skynet
// ============================================================
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { loadOSM, locateCollege } from './osm.js';
import { closestOnSeg, rng } from './geo.js';
import { World } from './world.js';
import * as Auth from './auth.js';
import { levelOf, maitrise } from './state.js';
import { NIVEAUX, QUESTIONS, NOTIONS, MISSIONS, RECIPES, ITEMS, DIALOGS, SKYNET_LINES, TIPS, BADGES, themeOfNotion } from './data.js';
import * as E from './entities.js';
import { UI, esc } from './ui.js';
import { sfx } from './sfx.js';

const $ = s => document.querySelector(s);
const ui = new UI();
QUESTIONS.forEach((q, i) => { q.id = i; });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const wrapPi = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const pickOne = a => a[Math.floor(Math.random() * a.length)];
const DEBUG = /[?&]debug\b/.test(location.search);

function fatal(msg) {
  const n = $('#noscript'); if (n) { n.innerHTML = `<div class="card"><h2>Oups…</h2><p>${esc(msg)}</p></div>`; n.classList.remove('hidden'); }
  const a = $('#auth'); if (a) a.classList.add('hidden');
}

// ---------------- options (qualité, distance, sensibilité…) ----------------
const PRESETS = { low: { shadow: 0, pr: 1, dist: 400 }, medium: { shadow: 1024, pr: 1.25, dist: 650 }, high: { shadow: 2048, pr: 1.75, dist: 900 } };
const OPT = Object.assign({ quality: 'medium', dist: PRESETS.medium.dist, sens: 1, dayMin: 12 }, (() => { try { return JSON.parse(localStorage.getItem('td_opts') || '{}'); } catch { return {}; } })());
if (!PRESETS[OPT.quality]) OPT.quality = 'medium';
OPT.dist = clamp(Number(OPT.dist) || PRESETS[OPT.quality].dist, 300, 1500); OPT.sens = clamp(Number(OPT.sens) || 1, 0.3, 3); OPT.dayMin = clamp(Number(OPT.dayMin) || 12, 4, 60);
const saveOpt = () => { try { localStorage.setItem('td_opts', JSON.stringify(OPT)); } catch { /* stockage indisponible */ } };

// ---------------- rendu ----------------
const canvas = $('#gl');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  console.error(err);
  fatal('Ton navigateur ne peut pas afficher la 3D (WebGL est désactivé ou indisponible). Essaie Chrome, Edge ou Firefox récents, avec l’accélération matérielle activée.');
  throw err;
}
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8ec5ff); scene.fog = new THREE.Fog(0x8ec5ff, 200, OPT.dist);
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.3, 2600);
const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x4a4036, 0.8); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d0, 1.6); sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 420 }); sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);

// ciel : dégradé, étoiles, soleil, lune, nuages (aucune image à télécharger)
const sky = (() => {
  const geo = new THREE.SphereGeometry(1500, 24, 14), n = geo.attributes.position.count;
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, depthTest: false, toneMapped: false }));
  m.renderOrder = -10; m.frustumCulled = false; scene.add(m); return m;
})();
const disc = (r, col) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshBasicMaterial({ color: col, fog: false, depthWrite: false, depthTest: false, toneMapped: false })); m.renderOrder = -9; m.frustumCulled = false; scene.add(m); return m; };
const sunDisc = disc(55, 0xfff1c0), moonDisc = disc(34, 0xdfe8ff);
const stars = (() => { const g = new THREE.BufferGeometry(), p = []; for (let i = 0; i < 700; i++) { const a = Math.random() * 6.283, b = Math.random() * 1.4 + 0.1; p.push(Math.cos(a) * Math.cos(b) * 900, Math.sin(b) * 900, Math.sin(a) * Math.cos(b) * 900); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const s = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); s.frustumCulled = false; scene.add(s); return s; })();
const clouds = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  for (let i = 0; i < 34; i++) {
    const px = Math.random() * 256, py = Math.random() * 256, r = 18 + Math.random() * 34;
    for (const [ox, oy] of [[0, 0], [-256, 0], [256, 0], [0, -256], [0, 256]]) { const gr = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.beginPath(); x.arc(px + ox, py + oy, r, 0, 6.283); x.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4200, 4200), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.6, fog: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 430; m.frustumCulled = false; scene.add(m); return m;
})();
function paintSky(top, hor) {
  const pos = sky.geometry.attributes.position, col = sky.geometry.attributes.color, c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { const k = clamp(pos.getY(i) / 1500, 0, 1); c.copy(hor).lerp(top, Math.pow(k, 0.55)); col.setXYZ(i, c.r, c.g, c.b); }
  col.needsUpdate = true;
}

function applyQuality(resetDist) {
  const q = PRESETS[OPT.quality] || PRESETS.medium;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.pr));
  renderer.setSize(innerWidth, innerHeight);
  const on = q.shadow > 0;
  if (renderer.shadowMap.enabled !== on) { renderer.shadowMap.enabled = on; scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true; }); }); }
  sun.castShadow = on;
  if (on && sun.shadow.mapSize.x !== q.shadow) { sun.shadow.mapSize.set(q.shadow, q.shadow); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  if (resetDist) OPT.dist = q.dist;
  scene.fog.far = OPT.dist; scene.fog.near = Math.min(220, OPT.dist * 0.35);
}
applyQuality(false);
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// ---------------- état global ----------------
let world = null, worldReady = false, S = null, playing = false, authMode = 'login', authNiv = '5e', pendingStart = false;
const meta = { source: '', date: '', real: true };
const keys = {};
const P = { x: 0, z: 0, y: 0, vy: 0, vx: 0, vz: 0, h: 0, mesh: null, human: null, car: null, step: 0 };
const cam = { yaw: 0, pitch: 0.35, dist: 5.5, cd: 5.5, lastMouse: 0 };
const G = { inter: [], spots: [], stations: [], charges: [], cars: [], traffic: [], peds: [], drones: [], objMesh: [], target: null, emp: 0, fx: [], core: null, bossCool: 0, trainCool: 0, busy: false, taunt: 60, street: '', zoneSaid: '', t: 0, saveT: 0, spawnT: 0, lastLvl: 1, sunPos: new THREE.Vector3(0, 120, 50), safe: false, lockErr: 0, noLock: false, limT: 0, errN: 0, dayT: 9, mapBase: null, poi: {}, pathCum: null };

// ---------------- chargement de la ville ----------------
function setLoad(p, msg) {
  for (const id of ['#lb-fill', '#ld-fill']) { const e = $(id); if (e) e.style.width = (p * 100).toFixed(0) + '%'; }
  for (const id of ['#lb-text', '#ld-text']) { const e = $(id); if (e) e.textContent = msg; }
}
(async function boot() {
  setLoad(0.02, 'Préparation de Douai…');
  try {
    const osm = await loadOSM(m => setLoad(0.05, m));
    meta.source = osm.source; meta.date = osm.date; meta.real = osm.real;
    world = new World(scene);
    world.collegeHint = await locateCollege(osm.elements, m => setLoad(0.08, m));
    await world.build(osm.elements, (p, m) => setLoad(0.1 + 0.9 * p, m));
    osm.elements = null;
    worldReady = true; applyQuality(false);
    setLoad(1, `Douai est prête · ${world.stats.buildings} bâtiments · ${world.stats.roads} voies · ${world.stats.shops} commerces · ${meta.real ? 'plans : ' + meta.source : 'ville de secours (plans indisponibles)'}`);
    $('#auth').classList.add('live');
    if (pendingStart) startGame();
  } catch (err) { console.error(err); setLoad(1, 'Erreur de chargement : ' + err.message); fatal('La ville n’a pas pu être construite : ' + err.message); }
})();

// ---------------- connexion / inscription ----------------
(function authUI() {
  const f = $('#auth-form'), err = $('#a-err'), go = $('#a-go');
  $('#a-pseudo').value = Auth.rememberedPseudo();
  const mode = $('#a-mode'); if (mode) mode.textContent = Auth.isOnline() ? '🌐 Comptes et classement en ligne' : '💾 Compte enregistré dans ce navigateur (voir README pour le mode en ligne)';
  document.querySelectorAll('#auth-tabs button').forEach(b => { b.onclick = () => {
    authMode = b.dataset.t; document.querySelectorAll('#auth-tabs button').forEach(x => x.classList.toggle('on', x === b));
    $('#a-niv-row').classList.toggle('hidden', authMode !== 'register'); go.textContent = authMode === 'register' ? 'Créer mon compte' : 'Se connecter';
    $('#a-pw').autocomplete = authMode === 'register' ? 'new-password' : 'current-password'; err.textContent = '';
  }; });
  document.querySelectorAll('#a-niv button').forEach(b => { b.onclick = () => { authNiv = b.dataset.n; document.querySelectorAll('#a-niv button').forEach(x => x.classList.toggle('on', x === b)); }; });
  $('#a-rules').onclick = () => ui.rulesModal();
  $('#a-board').onclick = async () => {
    const c = ui.openModal('<h2>Classement</h2><p>Chargement…</p>'); const rows = await Auth.leaderboard();
    c.innerHTML = '<h2>Classement</h2>' + (rows.length ? '<table class="lbtab"><tr><th>#</th><th>Pseudo</th><th>Niveau</th><th>Score</th></tr>' + rows.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.pseudo)}</td><td>${esc(r.niveau)}</td><td>${r.score}</td></tr>`).join('') + '</table>' : '<p>Aucun joueur pour le moment.</p>') + '<div class="actions"><button class="btn primary" id="cx">Fermer</button></div>';
    c.querySelector('#cx').onclick = () => ui.closeModal();
    ui.keyHandler = e => { if (e.code === 'Escape' || e.code === 'Enter') ui.closeModal(); };
  };
  f.onsubmit = async e => {
    e.preventDefault(); err.textContent = ''; go.disabled = true;
    try {
      const p = $('#a-pseudo').value.trim(), pw = $('#a-pw').value;
      S = authMode === 'register' ? await Auth.register(p, pw, authNiv) : await Auth.login(p, pw);
      fixSave(); sfx.click();
      if (worldReady) startGame(); else { pendingStart = true; ui.hide('#auth'); ui.show('#loading'); }
    } catch (ex) { err.textContent = ex.message || 'Erreur'; } finally { go.disabled = false; }
  };
})();
function fixSave() {
  const base = { bois: 0, plastique: 0, metal: 0, carton: 0, cable: 0 };
  S.inv = Object.assign({}, base, S.inv); S.tot = Object.assign({}, base, S.tot);
  S.mastery = S.mastery || {}; S.missions = S.missions || {}; S.crafted = S.crafted || []; S.badges = S.badges || []; S.recent = S.recent || [];
  S.energieMax = S.energieMax || 100; S.integriteMax = S.integriteMax || 100; S.streak = S.streak || 0; S.dist = S.dist || 0; S.kills = S.kills || 0; S.droneQuest = S.droneQuest || 0;
  S.xp = S.xp || 0; S.score = S.score || 0; S.playtime = S.playtime || 0; S.portableVelo = S.portableVelo || 0; S.victoryDone = S.victoryDone || false;
  S.energie = clamp(isFinite(S.energie) ? S.energie : 100, 0, S.energieMax); S.integrite = clamp(isFinite(S.integrite) ? S.integrite : 100, 1, S.integriteMax); S.corruption = clamp(isFinite(S.corruption) ? S.corruption : 10, 0, 100);
  if (!NIVEAUX[S.niveau]) S.niveau = '5e';
  for (const k of Object.keys(S.mastery)) if (!NOTIONS.some(n => n.id === k)) delete S.mastery[k];      // anciens identifiants
  if (!isFinite(S.hour)) S.hour = 9;
}

// ---------------- démarrage de la partie ----------------
function startGame() {
  ui.hide('#auth'); ui.hide('#loading'); ui.show('#hud'); pendingStart = false;
  const C = world.college;
  P.human = E.makeHuman({ hero: true }); P.mesh = P.human.group; scene.add(P.mesh);
  const ok = S.pos && isFinite(S.pos[0]) && isFinite(S.pos[1]) && world.inBounds(S.pos[0], S.pos[1]);
  P.x = ok ? S.pos[0] : C.spawn[0]; P.z = ok ? S.pos[1] : C.spawn[1];
  if (ok) [P.x, P.z] = world.findFree(P.x, P.z, 40);
  [P.x, P.z] = world.resolve(P.x, P.z, 0.4);
  P.h = C.yaw + Math.PI; cam.yaw = C.yaw; cam.pitch = 0.3; cam.dist = cam.cd = 5.5;
  G.lastLvl = levelOf(S.xp);
  setupObjects(); refreshObjective(); advance();
  playing = true; applyTime(S.hour);
  updateStreet(); ui.hud(S, { street: G.street, trackerHtml: trackerHtml(), speedKmh: null }); drawMinimap();      // HUD complet dès la première image (derrière la fenêtre d'introduction)
  if (!S.seenIntro) {
    S.seenIntro = true;
    ui.dialog([['SKYNET', 'Bonjour, Douai. Vos réseaux m’appartiennent désormais.'], ['SKYNET', 'Vos données, votre énergie, vos machines : tout est sous mon contrôle. Essayez de m’arrêter, petits humains.'], ['Narrateur', 'Tu es élève au collège Saint-Jean. Le portail et les portes sont ouverts : Mme Volta t’attend dans la cour. (Échap : menu, règles et carnet de compétences.)']], true);
  } else ui.banner('Bon retour, ' + S.pseudo, 'Niveau ' + levelOf(S.xp) + ' · ' + Math.floor(S.score) + ' points');
  if (matchMedia('(pointer: coarse)').matches) ui.toast('Ce jeu se joue au clavier et à la souris.', 'ko', 7000);
  if (!meta.real) ui.toast('Plans réels de Douai indisponibles : ville de secours affichée.', 'ko', 9000);
}

// ---------------- objets du monde ----------------
let rand = rng(20240229);
function pathTable() {
  if (G.pathCum) return G.pathCum;
  const list = [], cum = []; let tot = 0;
  for (const p of world.paths) {
    if (p.w < 2 || p.pts.length < 2) continue;
    let l = 0; for (let i = 0; i < p.pts.length - 1; i++) l += Math.hypot(p.pts[i + 1][0] - p.pts[i][0], p.pts[i + 1][1] - p.pts[i][1]);
    if (l < 8) continue; tot += l; list.push(p); cum.push(tot);
  }
  return (G.pathCum = { list, cum, tot });
}
// points répartis le long des rues (reproductibles : le monde est le même pour tous les joueurs)
function scatter(n, minD, maxD, spacing, taken) {
  const T = pathTable(), out = [], C = world.college.G; let tries = 0;
  if (!T.list.length) return out;
  while (out.length < n && tries++ < n * 90) {
    const r = rand() * T.tot; let lo = 0, hi = T.cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (T.cum[m] < r) lo = m + 1; else hi = m; }
    const p = T.list[lo], k = Math.floor(rand() * (p.pts.length - 1)), a = p.pts[k], b = p.pts[k + 1], t = rand(), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, o = (p.w / 2 + 2.2) * (rand() < 0.5 ? 1 : -1);
    const x = a[0] + dx * t + dz / l * o, z = a[1] + dz * t - dx / l * o, d = Math.hypot(x - C[0], z - C[1]);
    if (d < minD || d > maxD || !world.inBounds(x, z) || !world.isFree(x, z, 1.4)) continue;
    if (out.some(q => Math.hypot(q[0] - x, q[1] - z) < spacing) || taken.some(q => Math.hypot(q[0] - x, q[1] - z) < spacing * 0.6)) continue;
    out.push([x, z]);
  }
  return out;
}
function setupObjects() {
  const C = world.college; rand = rng(20240229);
  // professeure de technologie, atelier, borne d'entraînement (dans le collège)
  const prof = E.makeHuman({ top: 0x7c4dff, pants: 0x2b2f3a, hair: 0xc8c8c8, skin: 0xf1c8a5 }); prof.group.position.set(C.npc[0], 0, C.npc[1]); prof.group.rotation.y = C.yaw; scene.add(prof.group);
  const lab = E.makeLabel('Mme Volta · Techno', '#ffd166'); lab.position.set(C.npc[0], 2.6, C.npc[1]); scene.add(lab);
  const wl = E.makeLabel('Atelier lowtech', '#4cff9a'); wl.position.set(C.workshop[0], 3.0, C.workshop[1]); scene.add(wl);
  const tl = E.makeLabel('Borne d’entraînement', '#00e5ff'); tl.position.set(C.terminal[0], 2.4, C.terminal[1]); scene.add(tl);
  G.inter.push({ id: 'prof', x: C.npc[0], z: C.npc[1], r: 3.2, label: 'Parler à Mme Volta', ok: () => true, use: talkProf });
  G.inter.push({ id: 'atelier', x: C.workshop[0], z: C.workshop[1], r: 3.6, label: 'Atelier lowtech : fabriquer un objet', ok: () => true, use: useWorkshop });
  G.inter.push({ id: 'borne', x: C.terminal[0], z: C.terminal[1], r: 3.2, label: 'Borne d’entraînement : réviser une compétence', ok: () => true, use: useTerminal });
  // Borne de rechargement d'énergie dans le collège (hall)
  const energyTerminal = C.L2W(3.1, -26.5);
  const el = E.makeLabel('Borne d’énergie', '#ffd23f'); el.position.set(energyTerminal[0], 2.4, energyTerminal[1]); scene.add(el);
  const em = E.makeStation(); em.position.set(energyTerminal[0], 0, energyTerminal[1]); world.cellOf(energyTerminal[0], energyTerminal[1]).group.add(em);
  const est = { x: energyTerminal[0], z: energyTerminal[1], mesh: em, cool: 0 }; G.stations.push(est);
  G.inter.push({ id: 'stCollege', x: energyTerminal[0], z: energyTerminal[1], r: 3.2, label: 'Recharger l’énergie (borne solaire)', ok: () => true, use: () => useStation(est) });
  // Borne de recharge solaire dans la cour de Saint Jean
  const courtStation = C.L2W(0, -6);
  const cl = E.makeLabel('Borne solaire', '#ffd23f'); cl.position.set(courtStation[0], 2.4, courtStation[1]); scene.add(cl);
  const cm = E.makeStation(); cm.position.set(courtStation[0], 0, courtStation[1]); world.cellOf(courtStation[0], courtStation[1]).group.add(cm);
  const cst = { x: courtStation[0], z: courtStation[1], mesh: cm, cool: 0 }; G.stations.push(cst);
  G.inter.push({ id: 'stCourt', x: courtStation[0], z: courtStation[1], r: 3.2, label: 'Recharger l’énergie (borne solaire)', ok: () => true, use: () => useStation(cst) });
  // véhicules électriques de service garés près du collège
  const cols = [0xd94040, 0x2e86de, 0xf6b93b, 0x34495e, 0xecf0f1, 0x10ac84];
  for (let i = 0, tries = 0; i < 7 && tries < 60; tries++) {
    const p = world.randomPath(C.G[0], C.G[1], 300, true); if (!p) break;
    const k = Math.floor(Math.random() * (p.pts.length - 1)), a = p.pts[k], b = p.pts[k + 1], t = Math.random(), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    const x = a[0] + dx * t + dz / l * (p.w / 2 - 1.6), z = a[1] + dz * t - dx / l * (p.w / 2 - 1.6);
    if (Math.hypot(x - C.G[0], z - C.G[1]) < 22 || !world.inBounds(x, z) || !world.isFree(x, z, 2.5)) continue;
    const car = { ...E.makeCar(cols[i % cols.length], true), x, z, h: Math.atan2(dx / l, dz / l), speed: 0 };
    car.group.position.set(x, 0, z); car.group.rotation.y = car.h; scene.add(car.group); G.cars.push(car); i++;
  }
  // bornes d'énergie et matériaux lowtech : autour du collège, puis dans toute la commune
  const taken = [[C.G[0], C.G[1]]];
  const sNear = scatter(12, 70, 700, 70, taken), sFar = scatter(18, 700, 1e9, 160, taken.concat(sNear));
  for (const p of sNear.concat(sFar)) {
    const m = E.makeStation(); m.position.set(p[0], 0, p[1]); world.cellOf(p[0], p[1]).group.add(m);
    const st = { x: p[0], z: p[1], mesh: m, cool: 0 }; G.stations.push(st);
    G.inter.push({ id: 'st' + G.stations.length, x: p[0], z: p[1], r: 3.2, label: 'Recharger l’énergie (borne solaire)', ok: () => true, use: () => useStation(st) });
  }
  taken.push(...sNear, ...sFar);
  // recharges d'énergie portatives : ramassables sans quiz, réapparaissent au bout de 2 minutes
  const eNear = scatter(16, 40, 700, 55, taken), eFar = scatter(24, 700, 1e9, 110, taken.concat(eNear));
  for (const p of eNear.concat(eFar)) {
    const m = E.makeEnergy(); m.position.set(p[0], 0, p[1]); world.cellOf(p[0], p[1]).group.add(m);
    const cell = { x: p[0], z: p[1], mesh: m, avail: true, back: 0 }; G.charges.push(cell);
    G.inter.push({ id: 'en' + G.charges.length, x: p[0], z: p[1], r: 2.8, label: '⚡ Ramasser une recharge d’énergie (+30)', ok: () => cell.avail, use: () => pickupEnergy(cell) });
  }
  taken.push(...eNear, ...eFar);
  const types = Object.keys(ITEMS), rNear = scatter(56, 30, 700, 30, taken), rFar = scatter(90, 700, 1e9, 55, taken.concat(rNear));
  rNear.concat(rFar).forEach((p, i) => {
    const type = types[(i * 7 + (i >> 2)) % types.length], m = E.makeResource(type, ITEMS[type].couleur); m.position.set(p[0], 0, p[1]); world.cellOf(p[0], p[1]).group.add(m);
    const sp = { x: p[0], z: p[1], type, mesh: m, avail: true, back: 0 }; G.spots.push(sp);
    G.inter.push({ id: 'sp' + i, x: p[0], z: p[1], r: 2.8, label: 'Ramasser : ' + ITEMS[type].nom, ok: () => sp.avail, use: () => pickup(sp) });
  });
}

// ---------------- questions, XP, compétences ----------------
const passMark = total => Math.max(1, Math.ceil(total * 0.6));
function choose(list, n) {
  const sc = list.map(q => { let w = Math.random() * (1 + (3 - maitrise(S.mastery[q.n])) * 0.25); if (S.recent.includes(q.id)) w *= 0.15; if (NIVEAUX[q.lv] === NIVEAUX[S.niveau]) w *= 1.3; return { q, w }; });
  const out = [], per = {};
  while (out.length < n && sc.length) {
    let bi = 0, bw = -1;
    sc.forEach((s, i) => { const w = s.w * Math.pow(0.45, per[s.q.n] || 0); if (w > bw) { bw = w; bi = i; } });      // évite 3 questions de suite sur la même connaissance
    const [s] = sc.splice(bi, 1); out.push(s.q); per[s.q.n] = (per[s.q.n] || 0) + 1;
  }
  return out;
}
// pool : identifiants de connaissances visées ; strict : ne jamais sortir de ce pool
function pickQuestions(pool, count, strict = false) {
  const tier = NIVEAUX[S.niveau], okLv = q => NIVEAUX[q.lv] <= tier;
  let out = choose(QUESTIONS.filter(q => okLv(q) && (!pool || pool.includes(q.n))), count);
  if (out.length < count && pool && !strict) { const th = new Set(pool.map(n => themeOfNotion(n).id)); out = out.concat(choose(QUESTIONS.filter(q => okLv(q) && !out.includes(q) && th.has(themeOfNotion(q.n).id)), count - out.length)); }
  if (out.length < count && !strict) out = out.concat(choose(QUESTIONS.filter(q => okLv(q) && !out.includes(q)), count - out.length));
  return out;
}
function onAnswer(q, ok, mode = 'quiz') {
  const m = S.mastery[q.n] || (S.mastery[q.n] = { ok: 0, ko: 0 });
  if (ok) {
    m.ok++;
    if (mode === 'train') { addXP(6); S.score += 4; }
    else { addXP(10 + Math.min(S.streak, 5) * 2); S.score += 10 + Math.min(S.streak, 10) * 2; S.streak++; S.corruption = Math.max(0, S.corruption - 2); }
  } else {
    m.ko++;
    if (mode !== 'train') { S.streak = 0; S.corruption = Math.min(100, S.corruption + 3); }
  }
  S.recent.push(q.id); if (S.recent.length > 16) S.recent.shift();
  checkVictory();
}
function addXP(n) {
  S.xp += n; const l = levelOf(S.xp);
  if (l > G.lastLvl) { G.lastLvl = l; S.integrite = S.integriteMax; S.energie = Math.min(S.energieMax, S.energie + 30); ui.banner('Niveau ' + l, 'Intégrité restaurée · +30 énergie', 'lvl'); sfx.level(); }
}
function checkBadges() {
  for (const b of BADGES) if (!S.badges.includes(b.id) && b.test(S)) { S.badges.push(b.id); S.score += 25; ui.toast('🏅 Nouveau badge : ' + b.id, 'xp', 5000); sfx.level(); }
}

// ---------------- missions ----------------
const activeMission = () => MISSIONS.find(m => !(S.missions[m.id] && S.missions[m.id].done)) || null;
const mState = m => S.missions[m.id] || (S.missions[m.id] = { i: 0, done: false });
const progress = o => (o.t === 'collect' ? Math.min(o.n, S.inv[o.item] || 0) : 0);
function advance() {
  for (let guard = 0; guard < 24; guard++) {
    const m = activeMission(); if (!m) break;
    const ms = mState(m), o = m.obj[ms.i]; if (!o) { completeMission(m); continue; }
    if ((o.t === 'collect' && progress(o) >= o.n) || (o.t === 'craft' && S.crafted.includes(o.recipe))) { ms.i++; if (ms.i >= m.obj.length) completeMission(m); continue; }
    break;
  }
  refreshObjective();
}
function objectiveDone(type, key) {
  const m = activeMission(); if (!m) return; const ms = mState(m), o = m.obj[ms.i]; if (!o || o.t !== type) return;
  if (type === 'craft' && o.recipe !== key) return;
  ms.i++; if (ms.i >= m.obj.length) completeMission(m); advance();
}
function completeMission(m) {
  const ms = mState(m); ms.done = true; ms.i = m.obj.length; addXP(m.xp); S.score += m.xp; S.corruption = Math.max(0, S.corruption - 8);
  ui.banner('Mission réussie', m.titre + ' · +' + m.xp + ' XP', 'ok'); sfx.level();
  const n = activeMission(); if (n) ui.toast('Nouvelle mission : ' + n.titre, 'xp', 6000);
  checkVictory();
}
function checkVictory() {
  if (S.victoryDone) return;
  // Toutes les missions terminées
  if (activeMission() !== null) return;
  // Tous les QCM du programme validés (maîtrise === 3)
  const allQcmValidated = NOTIONS.every(n => maitrise(S.mastery[n.id]) === 3);
  if (!allQcmValidated) return;
  S.victoryDone = true; S.bossDone = true; S.corruption = 0; S.score += 1000;
  ui.result({ ok: NOTIONS.length, total: NOTIONS.length, win: true, title: 'Félicitations !', lines: ['Toutes les missions sont terminées et tous les QCM du programme sont validés.', 'Le jeu est terminé. Tu peux continuer en mode libre.'] });
  save();
}
function trackerHtml() {
  const m = activeMission(); if (!m) return '<h4>Mode libre</h4><div class="d">Skynet est vaincue… pour l’instant. Continue de t’entraîner : collecte, fabrique, progresse !</div>';
  const ms = mState(m), o = m.obj[ms.i] || m.obj[m.obj.length - 1]; let txt = o.txt || '';
  if (o.t === 'collect') txt = `Collecte : ${ITEMS[o.item].ico} ${ITEMS[o.item].nom}`;
  const pr = o.t === 'collect' ? `<div class="p">${progress(o)} / ${o.n}</div>` : '';
  return `<h4>${esc(m.titre)}</h4><div class="t">${esc(txt)}</div>${pr}<div class="d">Étape ${Math.min(ms.i + 1, m.obj.length)}/${m.obj.length} · ${esc(m.resume)}</div><div class="side">⚡ Bornes · ♻️ Collecte · 🛰️ Drones ${S.droneQuest}/5</div>`;
}
function poiPos(key) {
  if (G.poi[key]) return G.poi[key];
  let [x, z] = world.locate(key); const G0 = world.college.G;
  for (let i = 0; i < 24 && !world.inBounds(x, z); i++) { x = lerp(x, G0[0], 0.12); z = lerp(z, G0[1], 0.12); }     // jamais hors de la commune
  [x, z] = world.findFree(x, z, 40);
  return (G.poi[key] = [x, z]);
}
function refreshObjective() {
  for (const m of G.objMesh) scene.remove(m); G.objMesh = [];
  G.inter = G.inter.filter(i => !i.obj);
  const m = activeMission(); if (!m) { G.target = null; return; }
  const ms = mState(m), o = m.obj[ms.i], C = world.college; if (!o) { G.target = null; return; }
  if (o.t === 'talk') G.target = { x: C.npc[0], z: C.npc[1], label: 'Mme Volta' };
  else if (o.t === 'craft') G.target = { x: C.workshop[0], z: C.workshop[1], label: 'Atelier du collège' };
  else if (o.t === 'collect') G.target = { dyn: o.item, label: ITEMS[o.item].nom };
  else if (o.t === 'node' || o.t === 'boss') {
    const p = poiPos(o.poi); G.target = { x: p[0], z: p[1], label: o.t === 'boss' ? 'Beffroi · Noyau de Skynet' : 'Nœud corrompu' };
    const pil = E.makePillar(o.t === 'boss' ? 0xff2040 : 0xff8a00, 26); pil.position.set(p[0], 0, p[1]); scene.add(pil); G.objMesh.push(pil);
    G.inter.push({ obj: true, x: p[0], z: p[1], r: 5, label: o.t === 'boss' ? 'Affronter le Noyau de Skynet' : 'Restaurer le nœud corrompu', ok: () => o.t === 'node' || G.bossCool <= 0, use: () => (o.t === 'boss' ? startBoss(o) : useNode(o)) });
  }
}

async function talkProf() {
  if (G.busy) return; G.busy = true;
  try {
    const m = activeMission(), o = m && m.obj[mState(m).i];
    if (o && o.t === 'talk') { await ui.dialog(DIALOGS.prof); objectiveDone('talk'); }
    else await ui.dialog([['Mme Volta', pickOne(TIPS)]]);
  } finally { G.busy = false; save(); }
}
async function useNode(o) {
  if (G.busy) return; G.busy = true;
  try {
    const r = await ui.quiz(pickQuestions(o.notions, o.n), { title: 'Nœud corrompu', onAnswer: (q, ok) => onAnswer(q, ok) });
    if (r.aborted) ui.toast('Défi abandonné : le nœud reste corrompu.', 'ko');
    else if (r.ok >= passMark(r.total)) {
      await ui.result({ ok: r.ok, total: r.total, win: true, title: 'Nœud restauré !', lines: ['Le réseau repart. Skynet perd du terrain.'] });
      S.corruption = Math.max(0, S.corruption - 6); S.score += 50; objectiveDone('node');
    } else {
      await ui.result({ ok: r.ok, total: r.total, win: false, title: 'Le nœud résiste…', lines: ['Relis les explications et réessaie : il faut au moins ' + passMark(r.total) + ' bonnes réponses.'] });
      S.corruption = Math.min(100, S.corruption + 4); skyLine();
    }
  } finally { G.busy = false; save(); }
}
const STATION_POOL = ['energies', 'chaine-e', 'chaine-i', 'micro', 'impacts', 'cycle', 'securite', 'materiaux'];
async function useStation(st) {
  if (G.busy) return; if (st.cool > 0) { ui.toast('Borne en recharge : reviens dans ' + Math.ceil(st.cool) + ' s'); return; }
  G.busy = true;
  try {
    const r = await ui.quiz(pickQuestions(STATION_POOL, 1), { title: 'Recharge d’énergie', onAnswer: (q, ok) => onAnswer(q, ok) });
    if (r.aborted) return;
    const gain = r.ok ? 45 : 12; S.energie = Math.min(S.energieMax, S.energie + gain); st.cool = 90;
    ui.toast(r.ok ? `⚡ +${gain} énergie` : `⚡ +${gain} énergie (réponse fausse : recharge partielle)`, r.ok ? 'ok' : 'ko');
  } finally { G.busy = false; }
}
const CHARGE_GAIN = 30, CHARGE_BACK = 120;
function pickupEnergy(cell) {
  if (!cell.avail || !S) return;
  if (S.energie >= S.energieMax - 0.5) { ui.toast('Énergie déjà pleine : garde la recharge pour plus tard.', '', 2000); return; }
  const before = S.energie;
  S.energie = Math.min(S.energieMax, S.energie + CHARGE_GAIN);
  cell.avail = false; cell.mesh.visible = false; cell.back = CHARGE_BACK;
  sfx.ok(); ui.toast(`⚡ +${Math.round(S.energie - before)} énergie`, 'ok', 2200);
}
function pickup(sp) {
  if (!sp.avail) return; sp.avail = false; sp.mesh.visible = false; sp.back = 240;
  S.inv[sp.type]++; S.tot[sp.type]++; addXP(3); S.score += 3; sfx.pick(); ui.toast(`${ITEMS[sp.type].ico} +1 ${ITEMS[sp.type].nom}`, 'ok', 2200); advance();
}
async function useWorkshop() {
  if (G.busy) return; G.busy = true;
  try {
    const key = await ui.craftMenu(S, RECIPES);
    if (!key) return;
    const r = RECIPES[key], res = await ui.quiz(pickQuestions(r.notions, r.n), { title: 'Défi de fabrication', onAnswer: (q, ok) => onAnswer(q, ok) });
    if (res.aborted) return;
    if (res.ok >= passMark(res.total)) {
      for (const [i, n] of Object.entries(r.cout)) S.inv[i] -= n;
      S.crafted.push(key); addXP(40); S.score += 80; sfx.craft();
      if (key === 'eau') { S.integriteMax += 20; S.integrite += 20; }
      if (key === 'velo') { S.energie = Math.min(S.energieMax, S.energie + 40); S.portableVelo = (S.portableVelo || 0) + 3; }
      await ui.result({ ok: res.ok, total: res.total, win: true, title: `${r.ico} ${r.nom} fabriqué(e) !`, lines: [r.effet] });
      objectiveDone('craft', key);
    } else await ui.result({ ok: res.ok, total: res.total, win: false, title: 'Fabrication ratée', lines: ['Les matériaux sont conservés. Réessaie !'] });
  } finally { G.busy = false; save(); }
}
// Borne d'entraînement : 5 questions sur la compétence choisie (+6 XP par bonne réponse, aucune pénalité)
async function useTerminal() {
  if (G.busy) return; if (G.trainCool > 0) { ui.toast('La borne se recalibre : reviens dans ' + Math.ceil(G.trainCool) + ' s'); return; }
  G.busy = true;
  try {
    const cid = await ui.trainingMenu(S); if (!cid) return;
    const tier = NIVEAUX[S.niveau], pool = NOTIONS.filter(n => n.c === cid && NIVEAUX[n.niv] <= tier).map(n => n.id);
    const qs = pickQuestions(pool, 5, true); if (!qs.length) { ui.toast('Pas encore de question à ton niveau pour cette compétence.', 'ko'); return; }
    const xp0 = S.xp, r = await ui.quiz(qs, { title: 'Entraînement ' + cid, onAnswer: (q, ok) => onAnswer(q, ok, 'train') });
    if (!r.aborted) {
      G.trainCool = 20;
      await ui.result({ ok: r.ok, total: r.total, win: r.ok >= passMark(r.total), title: r.ok >= passMark(r.total) ? 'Bel entraînement !' : 'Continue à t’entraîner', lines: [`+${Math.round(S.xp - xp0)} XP · ton carnet de compétences est à jour.`] });
    }
  } finally { G.busy = false; save(); }
}
async function startBoss(o) {
  if (G.busy) return; G.busy = true; let core = null;
  try {
    await ui.dialog([['SKYNET', 'Tu oses venir jusqu’ici ? Chaque erreur me rend plus forte.'], ['SKYNET', 'Réponds à mes six énigmes. Sinon, Douai m’appartiendra pour toujours.']], true);
    const p = poiPos(o.poi); core = E.makeCore(); core.position.set(p[0], 7, p[1]); scene.add(core); G.core = core;
    const r = await ui.quiz(pickQuestions(null, o.n || 6), { title: 'Noyau de Skynet', onAnswer: (q, ok) => { onAnswer(q, ok); if (ok) core.userData.core.material.emissiveIntensity *= 0.7; else spawnDrone(); } });
    scene.remove(core); G.core = null;
    if (r.aborted) ui.toast('Tu as quitté le combat : le Noyau se régénère.', 'ko');
    else if (r.ok >= passMark(r.total)) {
      S.bossDone = true; S.corruption = 0; S.score += 500;
      await ui.result({ ok: r.ok, total: r.total, win: true, title: 'Skynet est vaincue !', lines: ['Le Noyau s’effondre. Douai respire à nouveau.', 'Tu peux continuer en mode libre : collecte, fabrique, améliore tes compétences et grimpe au classement.'] });
      objectiveDone('boss');
    } else {
      await ui.result({ ok: r.ok, total: r.total, win: false, title: 'Le Noyau tient bon…', lines: ['Il faut ' + passMark(r.total) + ' bonnes réponses. Révise dans ton carnet de compétences et reviens !'] });
      S.corruption = Math.min(100, S.corruption + 10); G.bossCool = 45;
    }
  } finally { if (core && G.core) { scene.remove(core); G.core = null; } G.busy = false; save(); }
}
function skyLine() { ui.toast('SKYNET : ' + pickOne(SKYNET_LINES), 'sky', 5000); }

// ---------------- drones & EMP ----------------
function spawnDrone() {
  if (G.safe) return;
  const a = Math.random() * 6.283, d = E.makeDrone(); d.position.set(P.x + Math.cos(a) * 45, 4, P.z + Math.sin(a) * 45); scene.add(d); G.drones.push({ m: d, hit: 0 });
}
function clearDrones() { for (const d of G.drones) scene.remove(d.m); G.drones = []; }
function emp() {
  if (G.emp > 0) return;
  if (S.energie < 15) { ui.toast('Pas assez d’énergie pour l’EMP', 'ko', 1500); return; }
  S.energie -= 15; G.emp = 1.2; sfx.emp();
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40), new THREE.MeshBasicMaterial({ color: 0x4cf1ff, transparent: true, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(P.x, 0.6, P.z); scene.add(ring); G.fx.push({ m: ring, t: 0 });
  for (let i = G.drones.length - 1; i >= 0; i--) {
    const d = G.drones[i]; if (Math.hypot(d.m.position.x - P.x, d.m.position.z - P.z) < 15) {
      scene.remove(d.m); G.drones.splice(i, 1); S.kills++; S.droneQuest++; S.score += 10; addXP(8); S.corruption = Math.max(0, S.corruption - 1);
      if (S.droneQuest >= 5) { S.droneQuest = 0; addXP(40); S.score += 60; ui.toast('🛰️ Chasse aux drones terminée : +40 XP', 'ok', 4000); }
    }
  }
}

// ---------------- entrées ----------------
// KeyboardEvent.code désigne la touche physique (repères QWERTY) : sur un AZERTY, la touche « M »
// a pour code « Semicolon ». On accepte donc le code physique ET la lettre imprimée (e.key).
const keyIs = (e, code, letter) => e.code === code || (e.key || '').toLowerCase() === letter;
// fromClick : seules les demandes faites par un clic comptent comme échecs (après Échap, le navigateur refuse une recapture immédiate sans geste)
function tryLock(fromClick = false) { if (G.noLock) return; G.lockClick = fromClick; try { const p = canvas.requestPointerLock && canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch { /* refusé par le navigateur */ } }
addEventListener('keydown', e => {
  if (!playing || ui.modalOpen || e.uiHandled) return;
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  if (keyIs(e, 'Escape', 'escape') || keyIs(e, 'KeyP', 'p')) { e.preventDefault(); toggleMenu(); return; }
  if (ui.menuOpen) return;
  if (keyIs(e, 'KeyE', 'e')) interact();
  else if (keyIs(e, 'KeyF', 'f')) toggleCar();
  else if (keyIs(e, 'KeyR', 'r')) emp();
  else if (keyIs(e, 'KeyM', 'm')) openMapView();
  else if (keyIs(e, 'KeyI', 'i')) toggleMenu('skills');
  else if (keyIs(e, 'KeyJ', 'j')) toggleMenu('missions');
  else if (keyIs(e, 'KeyG', 'g') && S.portableVelo > 0) { S.portableVelo--; S.energie = Math.min(S.energieMax, S.energie + 40); sfx.ok(); ui.toast('🚲 Vélo-générateur : +40 énergie (' + S.portableVelo + ' restant)', 'ok'); }
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
canvas.addEventListener('mousedown', e => {
  if (!playing || ui.modalOpen || ui.menuOpen) return;
  if (document.pointerLockElement === canvas) { if (e.button === 0) emp(); return; }
  if (G.noLock) { G.drag = true; return; }
  tryLock(true);
});
addEventListener('mouseup', () => { G.drag = false; });
addEventListener('mousemove', e => {
  if (document.pointerLockElement !== canvas && !G.drag) return;
  cam.yaw -= e.movementX * 0.0022 * OPT.sens; cam.pitch = clamp(cam.pitch + e.movementY * 0.002 * OPT.sens, -0.15, 1.25); cam.lastMouse = performance.now();
});
addEventListener('wheel', e => { if (!ui.modalOpen && !ui.menuOpen) cam.dist = clamp(cam.dist + e.deltaY * 0.004, 3, 14); }, { passive: true });
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement) { G.lockErr = 0; return; }
  if (playing && !ui.modalOpen && !ui.menuOpen) toggleMenu();       // Échap pendant la capture de la souris : le navigateur la libère, on ouvre le menu
});
document.addEventListener('pointerlockerror', () => { if (G.lockClick && ++G.lockErr >= 3) { G.noLock = true; ui.toast('Capture de la souris indisponible : maintiens le clic gauche et glisse pour tourner la caméra.', 'ko', 7000); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && S && playing) save(true); });

function toggleMenu(tab = 'missions') {
  if (ui.menuOpen) { closeMenu(); return; }
  ui.openMenu({
    S, currentMission: activeMission(), opts: OPT, online: Auth.isOnline(),
    about: { source: meta.source, date: meta.date, real: meta.real, stats: world.stats, entree: CONFIG.college.adresse, via: world.college.via, version: CONFIG.version },
    onResume: closeMenu,
    onLogout: async () => { await save(true); Auth.logout(); location.reload(); },
    leaderboard: () => Auth.leaderboard(),
    onLevel: n => { S.niveau = n; ui.toast('Niveau scolaire : ' + n, 'ok'); save(); },
    onOpt: (k, v) => { OPT[k] = v; if (k === 'quality') applyQuality(true); else if (k === 'dist') applyQuality(false); saveOpt(); }
  }, tab);
}
function closeMenu() { ui.closeMenu(); save(); tryLock(); }
function interact() {
  if (G.busy || P.car) return;
  const best = nearestInter(); if (best) best.use();
}
function nearestInter() {
  let best = null, bd = 1e9;
  for (const i of G.inter) { const d = Math.hypot(i.x - P.x, i.z - P.z); if (d < i.r && d < bd && i.ok()) { bd = d; best = i; } }
  return best;
}
function nearCar() { for (const c of G.cars) if (Math.hypot(c.x - P.x, c.z - P.z) < 4.5) return c; return null; }
function toggleCar() {
  if (G.busy) return;
  if (P.car) {
    const c = P.car, s = Math.sin(c.h), co = Math.cos(c.h); let x = c.x - co * 2.6, z = c.z + s * 2.6; [x, z] = world.resolve(x, z, 0.4); P.x = x; P.z = z; P.car = null; P.mesh.visible = true; cam.dist = 5.5; return;
  }
  const c = nearCar(); if (c) { P.car = c; P.mesh.visible = false; cam.dist = 9; ui.toast('🚗 Véhicule électrique de service : il consomme de l’énergie', '', 2500); }
}

// ---------------- plan de la commune (touche M) ----------------
function buildMapBase() {
  const b = world.bounds, bw = b.maxx - b.minx, bh = b.maxz - b.minz, k = Math.min(3072 / bw, 3072 / bh);
  const cv = document.createElement('canvas'); cv.width = Math.max(64, Math.ceil(bw * k)); cv.height = Math.max(64, Math.ceil(bh * k));
  const g = cv.getContext('2d'), X = x => (x - b.minx) * k, Z = z => (z - b.minz) * k;
  g.fillStyle = '#070c18'; g.fillRect(0, 0, cv.width, cv.height);
  const trace = pts => { pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); };
  if (world.boundary) { g.beginPath(); trace(world.boundary); g.fillStyle = '#0e182e'; g.fill(); } else { g.fillStyle = '#0e182e'; g.fillRect(0, 0, cv.width, cv.height); }
  g.beginPath(); for (const p of world.gp) { if (p.paved) continue; trace(p.poly); for (const h of p.holes || []) trace(h); } g.fillStyle = '#17382b'; g.fill('evenodd');
  g.beginPath(); for (const p of world.wp) { trace(p.poly); for (const h of p.holes || []) trace(h); } g.fillStyle = '#1b5a80'; g.fill('evenodd');
  g.strokeStyle = '#1b5a80'; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const w of world.wl) { g.lineWidth = Math.max(1.5, w.w * k); g.beginPath(); w.pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke(); }
  g.beginPath(); for (const bd of world.bl) { trace(bd.poly); for (const h of bd.holes || []) trace(h); } g.fillStyle = '#2a3b66'; g.fill('evenodd');
  const classes = [[0, 5, '#46557f'], [5, 8.5, '#6577a8'], [8.5, 99, '#8ea0d0']];
  for (const [lo, hi, col] of classes) {
    g.strokeStyle = col; g.lineWidth = Math.max(1.2, (lo === 0 ? 5 : lo === 5 ? 7 : 10) * k); g.beginPath();
    for (const r of world.rd) { if (r.w < lo || r.w >= hi) continue; r.pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); }
    g.stroke();
  }
  // voies ferrées : ballast clair + deux files de rails
  for (const r of world.rl) {
    g.strokeStyle = '#6b675f'; g.lineWidth = Math.max(2, 4.2 * k); g.beginPath(); r.pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke();
    g.strokeStyle = '#d8d2c4'; g.lineWidth = Math.max(1, 1.1 * k); g.beginPath(); r.pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke();
  }
  const site = world.college.site;
  if (site && site.poly) { g.beginPath(); trace(site.poly); g.fillStyle = 'rgba(242,193,78,.16)'; g.fill(); g.strokeStyle = '#f2c14e'; g.lineWidth = 2.5; g.stroke(); }
  if (world.boundary) { g.strokeStyle = '#ffaa00'; g.lineWidth = 3; g.beginPath(); trace(world.boundary); g.stroke(); }
  return cv;
}
function mapMarkers() {
  const out = [], C = world.college, t = curTarget();
  out.push({ x: C.G[0], z: C.G[1], c: '#f2c14e', r: 6 });
  for (const st of G.stations) out.push({ x: st.x, z: st.z, c: '#ffd23f', r: 4 });
  for (const c of G.charges) if (c.avail) out.push({ x: c.x, z: c.z, c: '#4cf1ff', r: 3.5 });
  for (const sp of G.spots) if (sp.avail) out.push({ x: sp.x, z: sp.z, c: '#4cff9a', r: 3 });
  for (const d of G.drones) out.push({ x: d.m.position.x, z: d.m.position.z, c: '#ff2d55', r: 4 });
  for (const L of world.landmarks) out.push({ x: L.x, z: L.z, c: '#fff', r: 5, ico: L.kind === 'church' ? '⛪' : L.kind === 'belfry' ? '🏰' : '🚉' });
  if (t) out.push({ x: t.x, z: t.z, c: '#00e5ff', r: 7 });
  return out;
}
async function openMapView() {
  if (G.busy || ui.modalOpen || ui.menuOpen) return;
  G.busy = true;
  try {
    if (!G.mapBase) { ui.toast('Préparation du plan de Douai…', '', 1500); await new Promise(r => setTimeout(r, 40)); G.mapBase = buildMapBase(); }
    await ui.openMap({ base: G.mapBase, bounds: world.bounds, markers: mapMarkers, player: () => ({ x: P.x, z: P.z, h: cam.yaw }), label: world.stats.roads + ' voies · ' + world.stats.buildings + ' bâtiments' });
  } finally { G.busy = false; }
}

// ---------------- temps, lumière, ciel ----------------
const COL = { nTop: new THREE.Color(0x03060f), nHor: new THREE.Color(0x0b1226), dTop: new THREE.Color(0x3d82d6), dHor: new THREE.Color(0xbfdcf5), dusk: new THREE.Color(0xff8c5a), bad: new THREE.Color(0x4a0d18), tmp: new THREE.Color(), tmp2: new THREE.Color() };
function applyTime(h) {
  const ang = (h - 6) / 12 * Math.PI, sh = Math.sin(ang), day = THREE.MathUtils.smoothstep(sh, -0.12, 0.28), dusk = Math.max(0, 1 - Math.abs(sh) * 3.2) * (day > 0.02 ? 1 : 0.4), s = sh >= 0 ? 1 : -1;
  G.sunPos.set(s * Math.cos(ang) * 120, s * sh * 110 + 10, 50);
  const top = COL.tmp.lerpColors(COL.nTop, COL.dTop, day), hor = COL.tmp2.lerpColors(COL.nHor, COL.dHor, day);
  hor.lerp(COL.dusk, dusk * 0.5); top.lerp(COL.dusk, dusk * 0.12);
  const bad = S ? clamp((S.corruption - 40) / 100, 0, 0.55) : 0; if (bad > 0) { hor.lerp(COL.bad, bad); top.lerp(COL.bad, bad * 0.7); }
  paintSky(top, hor); scene.background.copy(hor); scene.fog.color.copy(hor);
  sun.intensity = s > 0 ? 0.05 + 1.65 * day : 0.05 + 0.2 * (1 - day); sun.color.setHSL(0.1, 0.5 + dusk * 0.3, 0.8 - dusk * 0.12); if (s < 0) sun.color.setHex(0x9db4ff);
  hemi.intensity = 0.28 + 0.62 * day; hemi.color.copy(top).lerp(new THREE.Color(0xffffff), 0.4);
  renderer.toneMappingExposure = 0.9 + 0.2 * day;
  const k = 1 - day;
  if (world) {
    world.wallMat.emissive.setRGB(k * 0.95, k * 0.78, k * 0.45); world.glassMat.emissive.setRGB(k * 0.22, k * 0.16, k * 0.07);
    if (world.lampMat) world.lampMat.emissive.setRGB(k * 1.2, k * 1.0, k * 0.6);
  }
  stars.material.opacity = clamp(k * 1.4 - 0.2, 0, 1);
  clouds.material.opacity = 0.18 + 0.5 * day; clouds.material.color.setRGB(lerp(0.35, 1, day) + dusk * 0.12, lerp(0.4, 1, day) - dusk * 0.12, lerp(0.55, 1, day) - dusk * 0.3);
  const sd = new THREE.Vector3(Math.cos(ang), Math.max(Math.abs(sh), 0.02) * (sh >= 0 ? 1 : -1), 0.35).normalize();
  sunDisc.userData.dir = sd; sunDisc.visible = sh > -0.05; moonDisc.userData.dir = sd.clone().negate(); moonDisc.visible = sh < 0.1;
  sunDisc.material.color.setHex(dusk > 0.4 ? 0xffb070 : 0xfff1c0);
}
function placeSkyBodies() {
  sky.position.copy(camera.position); stars.position.copy(camera.position);
  clouds.position.x = camera.position.x; clouds.position.z = camera.position.z; clouds.material.map.offset.x = (G.t * 0.0004) % 1;
  for (const d of [sunDisc, moonDisc]) { if (!d.userData.dir) continue; d.position.copy(camera.position).addScaledVector(d.userData.dir, 1300); d.lookAt(camera.position); }
}

// ---------------- joueur ----------------
function updatePlayer(dt) {
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
  const iz = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), ix = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  if (keys.ArrowLeft) cam.yaw += dt * 1.8; if (keys.ArrowRight) cam.yaw -= dt * 1.8;
  let dx = fx * iz + rx * ix, dz = fz * iz + rz * ix; const l = Math.hypot(dx, dz); if (l > 0) { dx /= l; dz /= l; }
  const wantSprint = (keys.ShiftLeft || keys.ShiftRight) && S.energie > 0 && l > 0;
  let sp = wantSprint ? 8.2 : 4.6; if (S.energie <= 0) sp *= 0.5;
  if (wantSprint) S.energie = Math.max(0, S.energie - 0.8 * dt);
  const k = 1 - Math.exp(-12 * dt); P.vx = lerp(P.vx, dx * sp, k); P.vz = lerp(P.vz, dz * sp, k);
  let nx = P.x + P.vx * dt, nz = P.z + P.vz * dt;
  [nx, nz] = world.resolve(nx, nz, 0.42);
  if (!world.inBounds(nx, nz)) {                       // la commune de Douai est fermée : on glisse le long de la limite
    if (world.inBounds(nx, P.z)) nz = P.z; else if (world.inBounds(P.x, nz)) nx = P.x; else { nx = P.x; nz = P.z; }
    if (performance.now() - G.limT > 4000) { G.limT = performance.now(); ui.toast('Limite de la commune de Douai', 'ko'); }
  }
  S.dist += Math.hypot(nx - P.x, nz - P.z); P.x = nx; P.z = nz;
  if (keys.Space && P.y <= 0.001) P.vy = 6.4; P.vy -= 18 * dt; P.y = Math.max(0, P.y + P.vy * dt); if (P.y === 0 && P.vy < 0) P.vy = 0;
  const spd = Math.hypot(P.vx, P.vz);
  if (spd > 0.3) { const t = Math.atan2(P.vx, P.vz); P.h += wrapPi(t - P.h) * (1 - Math.exp(-14 * dt)); }
  P.step += dt; E.animHuman(P.human, spd, P.step * 2.2);
  P.mesh.position.set(P.x, P.y, P.z); P.mesh.rotation.y = P.h;
  S.energie = Math.max(0, S.energie - 0.08 * dt);
}
function driveCar(dt) {
  const c = P.car, acc = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), steer = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
  const vmax = S.energie > 0 ? 24 : 5;
  if (acc > 0) c.speed += 14 * dt; else if (acc < 0) c.speed -= (c.speed > 0 ? 28 : 9) * dt; else c.speed *= 1 - Math.min(1, 1.1 * dt);
  if (keys.Space) c.speed *= 1 - Math.min(1, 4 * dt);
  c.speed = clamp(c.speed, -7, vmax);
  c.h += steer * dt * clamp(c.speed / 6, -1.2, 1.2) * 1.5;
  const nx = c.x + Math.sin(c.h) * c.speed * dt, nz = c.z + Math.cos(c.h) * c.speed * dt; let [rx, rz] = world.resolve(nx, nz, 1.5);
  if (Math.hypot(rx - nx, rz - nz) > 0.05) { if (Math.abs(c.speed) > 6) S.integrite = Math.max(1, S.integrite - 3); c.speed *= 0.35; }
  if (!world.inBounds(rx, rz)) { rx = c.x; rz = c.z; c.speed *= 0.2; }
  c.x = rx; c.z = rz;
  c.group.position.set(c.x, 0, c.z); c.group.rotation.y = c.h; c.wheels.forEach(w => { w.rotation.x += c.speed * dt * 2.6; });
  S.dist += 0; P.x = c.x; P.z = c.z; S.energie = Math.max(0, S.energie - (0.05 + Math.abs(c.speed) * 0.008) * dt);
  if (!(performance.now() - cam.lastMouse < 1500) && Math.abs(c.speed) > 2) cam.yaw += wrapPi(c.h + Math.PI - cam.yaw) * (1 - Math.exp(-2.2 * dt));
}

// ---------------- circulation, piétons, drones ----------------
function updateTraffic(dt) {
  G.spawnT -= dt;
  if (G.spawnT <= 0) {
    G.spawnT = 0.45;
    if (G.traffic.length < 11) { const p = world.randomPath(P.x, P.z, 260, true); if (p) { const car = E.makeCar(pickOne([0xb33939, 0x3c6382, 0xe58e26, 0x60a3bc, 0x95a5a6, 0x1e272e])); const f = new E.Follower(p, car.group, 6 + Math.random() * 4, p.w / 4); const d = Math.hypot(f.x - P.x, f.z - P.z); if (d > 70 && d < 280) { car.group.position.set(f.x, 0, f.z); scene.add(car.group); f.car = car; G.traffic.push(f); } } }
    if (G.peds.length < 16) { const p = world.randomPath(P.x, P.z, 160, false); if (p) { const h = E.randomNPC(); const f = new E.Follower(p, h.group, 1.2 + Math.random() * 0.6, p.car ? p.w / 2 + 1.0 : 0); const d = Math.hypot(f.x - P.x, f.z - P.z); if (d > 25 && d < 170) { h.group.position.set(f.x, 0, f.z); scene.add(h.group); f.human = h; G.peds.push(f); } } }
  }
  const pc = P.car;
  for (let i = G.traffic.length - 1; i >= 0; i--) {
    const f = G.traffic[i]; f.step(dt);
    if (f.done) { scene.remove(f.mesh); G.traffic.splice(i, 1); continue; }   // une voiture ne revient pas en arrière : elle quitte la ville
    if (f.car) f.car.wheels.forEach(w => { w.rotation.x += f.speed * dt * 2.6; });
    const d = Math.hypot(f.x - P.x, f.z - P.z);
    if (d > 330) { scene.remove(f.mesh); G.traffic.splice(i, 1); continue; }
    if (d < 2.8 && f.pause <= 0) {
      f.pause = 2.5;
      if (pc) pc.speed *= 0.4;
      else if (Math.abs(f.speed) > 1) { S.integrite = Math.max(1, S.integrite - 6); const a = Math.atan2(P.x - f.x, P.z - f.z); P.x += Math.sin(a) * 1.6; P.z += Math.cos(a) * 1.6; ui.toast('Aïe ! Attention aux voitures', 'ko', 1500); sfx.ko(); }
    }
  }
  for (let i = G.peds.length - 1; i >= 0; i--) {
    const f = G.peds[i]; f.step(dt);
    if (f.done) { scene.remove(f.mesh); G.peds.splice(i, 1); continue; }
    E.animHuman(f.human, f.speed * 1.4, G.t * 2.2 + i);
    if (Math.hypot(f.x - P.x, f.z - P.z) > 200) { scene.remove(f.mesh); G.peds.splice(i, 1); }
  }
}
function updateDrones(dt) {
  const target = S.corruption < 35 || G.safe ? 0 : Math.min(8, Math.floor((S.corruption - 30) / 10) + 1);
  G.dsp = (G.dsp || 0) - dt; if (G.drones.length < target && G.dsp <= 0 && !G.busy) { spawnDrone(); G.dsp = 3.5; }
  const dmg = S.crafted.includes('faraday') ? 3 : 6; let near = false;
  for (const d of G.drones) {
    const m = d.m, dx = P.x - m.position.x, dz = P.z - m.position.z, dist = Math.hypot(dx, dz);
    if (dist > 2.4) { m.position.x += dx / dist * 5.2 * dt; m.position.z += dz / dist * 5.2 * dt; }
    m.position.y = lerp(m.position.y, dist < 8 ? 1.9 : 4.2, 1 - Math.exp(-2 * dt)) + Math.sin(G.t * 4 + dist) * 0.01;
    m.rotation.y = Math.atan2(dx, dz); m.userData.ring.rotation.z += dt * 6;
    if (dist < 25) near = true;
    if (dist < 3 && !P.car) { S.integrite -= dmg * dt; d.hit -= dt; if (d.hit <= 0) { d.hit = 2; ui.toast('⚠ Drone de Skynet ! Impulsion EMP : R / clic', 'ko', 1600); sfx.alarm(); } }
    else if (dist < 3.5 && P.car) S.integrite -= dmg * 0.4 * dt;
    if (dist > 160) m.position.set(P.x + (Math.random() - 0.5) * 70, 4, P.z + (Math.random() - 0.5) * 70);
  }
  // l'intégrité se régénère hors de danger (vite dans la zone protégée du collège)
  if (!near && !P.car && S.integrite < S.integriteMax) S.integrite = Math.min(S.integriteMax, S.integrite + (G.safe ? 4 : 0.5) * dt);
}
function updateFx(dt) {
  for (let i = G.fx.length - 1; i >= 0; i--) { const f = G.fx[i]; f.t += dt; f.m.scale.setScalar(1 + f.t * 26); f.m.material.opacity = Math.max(0, 0.9 - f.t * 1.9); if (f.t > 0.5) { scene.remove(f.m); G.fx.splice(i, 1); } }
  for (const m of G.objMesh) if (m.userData.ring) m.userData.ring.rotation.z += dt * 2;
  if (G.core) { G.core.rotation.y += dt * 0.8; G.core.children.forEach((c, i) => { if (i > 0) c.rotation.x += dt * (0.4 + i * 0.2); }); }
  for (const st of G.stations) { if (st.cool > 0) { st.cool -= dt; st.mesh.userData.ball.material.color.setHex(0x555555); } else { st.mesh.userData.ball.material.color.setHex(0xffd23f); st.mesh.userData.ring.rotation.z += dt; } }
  for (const c of G.charges) {
    if (!c.avail) { c.back -= dt; if (c.back <= 0) { c.avail = true; c.mesh.visible = true; } }
    else { c.mesh.rotation.y += dt * 0.9; c.mesh.userData.ring.rotation.z += dt * 1.6; }
  }
  for (const sp of G.spots) { if (!sp.avail) { sp.back -= dt; if (sp.back <= 0) { sp.avail = true; sp.mesh.visible = true; } } else sp.mesh.rotation.y += dt * 0.6; }
}

// ---------------- rue courante, caméra, minicarte, repère ----------------
function updateStreet() {
  let best = '', bd = 25;
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const c = world.cells.get((Math.floor(P.x / CONFIG.cell) + dx) + ',' + (Math.floor(P.z / CONFIG.cell) + dz)); if (!c) continue;
    for (const p of c.paths) { if (!p.name) continue; for (let i = 0; i < p.pts.length - 1; i++) { const [qx, qz] = closestOnSeg(P.x, P.z, p.pts[i][0], p.pts[i][1], p.pts[i + 1][0], p.pts[i + 1][1]), d = Math.hypot(qx - P.x, qz - P.z); if (d < bd) { bd = d; best = p.name; } } }
  }
  if (G.safe && !best) best = 'Collège Saint-Jean';
  G.street = best;
  if (best && best !== G.zoneSaid) { G.zoneSaid = best; ui.zone(best); }
}
function updateCamera(dt) {
  const tx = P.x, tz = P.z, ty = (P.car ? 1.4 : 1.6) + P.y * 0.6, cp = Math.cos(cam.pitch), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
  let d = cam.dist;                                        // la caméra ne traverse pas les bâtiments
  for (let t = 0.8; t <= cam.dist; t += 0.5) { if (!world.isFree(tx + sy * cp * t, tz + cy * cp * t, 0.25)) { d = Math.max(1.3, t - 0.5); break; } }
  cam.cd = d < cam.cd ? lerp(cam.cd, d, 1 - Math.exp(-16 * dt)) : lerp(cam.cd, d, 1 - Math.exp(-2.5 * dt));
  const dd = cam.cd;
  camera.position.set(tx + sy * cp * dd, ty + Math.sin(cam.pitch) * dd + 0.4, tz + cy * cp * dd); camera.lookAt(tx, ty + 0.2, tz);
  sun.position.set(Math.round(tx) + G.sunPos.x, G.sunPos.y, Math.round(tz) + G.sunPos.z); sun.target.position.set(Math.round(tx), 0, Math.round(tz)); sun.target.updateMatrixWorld();
}
const mm = $('#mm'), mctx = mm ? mm.getContext('2d') : null;
function drawMinimap() {
  if (!mctx) return;
  const W = 200, c = W / 2, s = 0.55; mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.clearRect(0, 0, W, W);
  mctx.save(); mctx.beginPath(); mctx.arc(c, c, c, 0, 6.283); mctx.clip(); mctx.fillStyle = '#0c1322'; mctx.fillRect(0, 0, W, W);
  const th = cam.yaw, a = s * Math.cos(th), b = s * Math.sin(th);
  mctx.setTransform(a, b, -b, a, c - (a * P.x - b * P.z), c - (b * P.x + a * P.z));
  const cx = Math.floor(P.x / CONFIG.cell), cz = Math.floor(P.z / CONFIG.cell);
  mctx.fillStyle = '#1d2a4a'; mctx.beginPath();
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const cell = world.cells.get((cx + dx) + ',' + (cz + dz)); if (!cell) continue; for (const poly of cell.blds) { poly.forEach((p, i) => (i ? mctx.lineTo(p[0], p[1]) : mctx.moveTo(p[0], p[1]))); mctx.closePath(); } }
  mctx.fill();
  mctx.strokeStyle = '#5a6a96'; mctx.lineCap = 'round';
  for (const wide of [true, false]) {          // d'abord les grandes voies (7 m), puis les petites rues et chemins (3 m)
    mctx.lineWidth = wide ? 7 : 3; mctx.beginPath();
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const cell = world.cells.get((cx + dx) + ',' + (cz + dz)); if (!cell) continue; for (const sg of cell.segs) if ((sg[4] >= 6.5) === wide) { mctx.moveTo(sg[0], sg[1]); mctx.lineTo(sg[2], sg[3]); } }
    mctx.stroke();
  }
  mctx.strokeStyle = '#d8d2c4'; mctx.lineWidth = 1.6; mctx.beginPath();       // voies ferrées
  for (const r of world.rl) for (let i = 0; i < r.pts.length - 1; i++) { const A = r.pts[i], B = r.pts[i + 1]; if (Math.abs(A[0] - P.x) > 180 || Math.abs(A[1] - P.z) > 180) continue; mctx.moveTo(A[0], A[1]); mctx.lineTo(B[0], B[1]); }
  mctx.stroke();
  const site = world.college.site;                                            // emprise réelle de Saint-Jean
  if (site && site.poly) { mctx.strokeStyle = '#f2c14e'; mctx.lineWidth = 2; mctx.beginPath(); site.poly.forEach(([x, z], i) => (i ? mctx.lineTo(x, z) : mctx.moveTo(x, z))); mctx.closePath(); mctx.stroke(); }
  const dot = (x, z, col, r) => { mctx.fillStyle = col; mctx.beginPath(); mctx.arc(x, z, r / s, 0, 6.283); mctx.fill(); };
  mctx.font = `700 ${13 / s}px sans-serif`; mctx.textAlign = 'center'; mctx.textBaseline = 'middle';
  for (const L of world.landmarks) if (Math.hypot(L.x - P.x, L.z - P.z) < 180) mctx.fillText(L.kind === 'church' ? '⛪' : L.kind === 'belfry' ? '🏰' : '🚉', L.x, L.z);
  for (const st of G.stations) dot(st.x, st.z, '#ffd23f', 3.5);
  for (const c of G.charges) if (c.avail) dot(c.x, c.z, '#4cf1ff', 3.2);
  for (const sp of G.spots) if (sp.avail) dot(sp.x, sp.z, '#4cff9a', 3);
  for (const d of G.drones) dot(d.m.position.x, d.m.position.z, '#ff2d55', 4);
  const t = curTarget(); if (t) { const dx = t.x - P.x, dz = t.z - P.z, dd = Math.hypot(dx, dz), mx = 80 / s, kk = dd > mx ? mx / dd : 1; dot(P.x + dx * kk, P.z + dz * kk, '#00e5ff', 6); }
  dot(world.college.G[0], world.college.G[1], '#f2c14e', 5);
  mctx.restore(); mctx.setTransform(1, 0, 0, 1, 0, 0);
  const nx = b, nz = -a, nl = Math.hypot(nx, nz) || 1;                     // direction du nord à l'écran
  mctx.fillStyle = '#00e5ff'; mctx.font = '700 12px sans-serif'; mctx.textAlign = 'center'; mctx.textBaseline = 'middle'; mctx.fillText('N', c + nx / nl * 90, c + nz / nl * 90);
  mctx.fillStyle = '#fff'; mctx.beginPath(); mctx.moveTo(c, c - 9); mctx.lineTo(c + 6, c + 7); mctx.lineTo(c, c + 3); mctx.lineTo(c - 6, c + 7); mctx.closePath(); mctx.fill();
}
function curTarget() {
  const t = G.target; if (!t) return null;
  if (t.dyn) { let best = null, bd = 1e9; for (const sp of G.spots) if (sp.avail && sp.type === t.dyn) { const d = Math.hypot(sp.x - P.x, sp.z - P.z); if (d < bd) { bd = d; best = sp; } } return best ? { x: best.x, z: best.z, label: t.label } : null; }
  return t;
}
const v3 = new THREE.Vector3();
function updateWaypoint() {
  const t = curTarget(); if (!t) { ui.waypoint(null); return; }
  v3.set(t.x, 4, t.z).project(camera); const W = innerWidth, H = innerHeight, d = Math.hypot(t.x - P.x, t.z - P.z);
  let sx = (v3.x * 0.5 + 0.5) * W, sy = (-v3.y * 0.5 + 0.5) * H;
  if (v3.z > 1) { sx = W - sx; sy = H - 70; }
  const ml = Math.min(340, W * 0.28), mr = Math.min(300, W * 0.24);      // le repère reste hors des panneaux du HUD (gauche : joueur/mission, droite : minicarte)
  ui.waypoint(clamp(sx, ml, W - mr), clamp(sy, 100, H - 120), d, t.label);
}

// ---------------- simulation ----------------
let uiT = 0, mapT = 0, strT = 0, badgeT = 0;
function sim(dt) {
  G.t += dt; S.playtime += dt;
  S.hour = (S.hour + dt * 24 / (OPT.dayMin * 60)) % 24; if ((G.dayT += dt) > 0.5) { G.dayT = 0; applyTime(S.hour); }
  if (P.car) driveCar(dt); else updatePlayer(dt);
  G.emp = Math.max(0, G.emp - dt); G.bossCool = Math.max(0, G.bossCool - dt); G.trainCool = Math.max(0, G.trainCool - dt);
  const C = world.college, sc = C.L2W(0, -12), safe = Math.hypot(P.x - sc[0], P.z - sc[1]) < 21;
  if (safe !== G.safe) { G.safe = safe; if (safe) { clearDrones(); ui.toast('🏫 Zone protégée : les drones de Skynet n’entrent pas au collège.', 'ok', 3500); } }
  updateTraffic(dt); updateDrones(dt); updateFx(dt);
  if (S.crafted.includes('eolienne')) S.energie = Math.min(S.energieMax, S.energie + 0.6 * dt);
  S.corruption = Math.min(100, S.corruption + dt * (S.bossDone ? 0.015 : 0.07));
  G.taunt -= dt; if (G.taunt <= 0) { G.taunt = 70 + Math.random() * 60; if (S.corruption > 25) skyLine(); }
  if (S.integrite <= 0) respawn('Tu es hors d’état : retour au collège.', 0.6);
  else if (S.corruption >= 100) { respawn('Skynet prend le contrôle du quartier ! Retour au collège.', 0.8); S.corruption = 70; }
  updateCamera(dt); placeSkyBodies();
  world.cull(camera);                      // ne garde que les quartiers réellement à l'écran
  world.update(P.x, P.z, OPT.dist);        // puis mise à jour des quartiers proches / enseignes visibles
  const best = nearestInter(), car = nearCar();
  ui.prompt(P.car ? 'F : descendre du véhicule' : best ? best.label : car ? 'F : monter dans le véhicule' : '');
  if ((strT += dt) > 0.6) { strT = 0; updateStreet(); }
  if ((mapT += dt) > 0.09) { mapT = 0; drawMinimap(); }
  if ((uiT += dt) > 0.1) { uiT = 0; ui.hud(S, { street: G.street, trackerHtml: trackerHtml(), speedKmh: P.car ? Math.abs(P.car.speed) * 3.6 : null }); const lh = $('#lockhint'); if (lh) lh.classList.toggle('hidden', !!document.pointerLockElement || G.noLock); }
  if ((badgeT += dt) > 3) { badgeT = 0; checkBadges(); }
  updateWaypoint();
  if ((G.saveT += dt) > 15) { G.saveT = 0; save(); }
}
function respawn(msg, keepEnergy) {
  const C = world.college; if (P.car) { P.car = null; P.mesh.visible = true; cam.dist = 5.5; }
  P.x = C.spawn[0]; P.z = C.spawn[1]; P.vx = P.vz = 0; P.y = 0; S.integrite = S.integriteMax * 0.6; S.energie = Math.max(S.energie * keepEnergy, 25);
  clearDrones(); ui.toast(msg, 'ko', 5000); sfx.alarm(); S.corruption = Math.min(S.corruption + 3, 99); cam.yaw = C.yaw; S.streak = 0;
}
function save(force = false) { if (!S) return Promise.resolve(); S.pos = [P.x, P.z]; return Auth.save(S, force); }
addEventListener('beforeunload', () => { if (S && playing) save(true); });

// ---------------- boucle ----------------
let last = performance.now(), orbit = 0, orbT = 9;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  try {
    if (playing) { if (!ui.modalOpen && !ui.menuOpen) sim(dt); }
    else if (worldReady) {            // décor des écrans de connexion : survol du collège
      G.t += dt; orbit += dt * 0.08; const C = world.college; if ((orbT += dt) > 0.5) { orbT = 0; applyTime(10.5); }
      camera.position.set(C.G[0] + Math.cos(orbit) * 70, 28, C.G[1] + Math.sin(orbit) * 70); camera.lookAt(C.G[0], 6, C.G[1]);
      placeSkyBodies(); world.cull(camera); world.update(C.G[0], C.G[1], 420);
      sun.position.set(C.G[0] + 80, 120, C.G[1] + 40); sun.target.position.set(C.G[0], 0, C.G[1]); sun.target.updateMatrixWorld();
    }
    renderer.render(scene, camera);
  } catch (err) { console.error(err); if (G.errN++ < 3) ui.toast('Erreur : ' + (err && err.message), 'ko', 8000); }
}
applyTime(10.5);
requestAnimationFrame(frame);

if (DEBUG) window.TD = { P, G, cam, OPT, ui, scene, camera, renderer, get world() { return world; }, get S() { return S; }, startGame, addXP, onAnswer, pickQuestions, activeMission, advance, applyTime, save, respawn, emp, pickup, buildMapBase, drawMinimap, useTerminal, talkProf, useNode, useWorkshop, useStation, startBoss, toggleMenu, openMapView, refreshObjective, sim };

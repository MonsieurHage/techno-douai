// ============================================================
//  Comptes (pseudo + mot de passe), sauvegarde, classement
//  - mode local    : tout reste dans le navigateur (mot de passe haché PBKDF2)
//  - mode supabase : comptes, sauvegardes et classement en ligne (voir docs/SUPABASE.md)
// ============================================================
import { CONFIG } from './config.js';
import { newSave } from './state.js';

const LS_USERS = 'td_users', LS_SESSION = 'td_session', LS_REMOTE = 'td_remote';
const enc = new TextEncoder();
const remote = () => CONFIG.backend.type === 'supabase' && CONFIG.backend.supabaseUrl && CONFIG.backend.supabaseKey;

export const PSEUDO_RE = /^[A-Za-z0-9_-]{3,16}$/;

async function hashPw(pw, salt) {
  if (!globalThis.crypto || !crypto.subtle) throw new Error('Ce navigateur exige une connexion sécurisée (https) pour protéger les mots de passe.');
  const k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 150000, hash: 'SHA-256' }, k, 256);
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
const users = () => { try { return JSON.parse(localStorage.getItem(LS_USERS) || '{}'); } catch { return {}; } };
const putUsers = u => localStorage.setItem(LS_USERS, JSON.stringify(u));
const rndSalt = () => [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');

function check(pseudo, pw) {
  if (!PSEUDO_RE.test(pseudo)) throw new Error('Pseudo : 3 à 16 caractères (lettres, chiffres, _ ou -).');
  if (!pw || pw.length < 6) throw new Error('Mot de passe : 6 caractères minimum.');
}

// ---------- Supabase (Auth + table "saves" protégée par RLS + vue publique "leaderboard") ----------
let tok = null;
const email = p => p.toLowerCase() + '@' + (CONFIG.backend.emailDomain || 'joueurs.techno-douai.app');
const FR = [
  [/invalid login credentials/i, 'Pseudo ou mot de passe incorrect.'],
  [/already (been )?registered|already exists/i, 'Ce pseudo existe déjà.'],
  [/password should be at least/i, 'Mot de passe trop court (6 caractères minimum).'],
  [/email not confirmed/i, 'Compte non confirmé : désactive « Confirm email » dans Supabase (voir docs/SUPABASE.md).'],
  [/rate limit|too many requests/i, 'Trop de tentatives : patiente une minute avant de réessayer.'],
  [/failed to fetch|networkerror|load failed/i, 'Serveur injoignable : vérifie ta connexion Internet.']
];
const frMsg = m => { for (const [re, t] of FR) if (re.test(m)) return t; return m; };

async function sb(path, { method = 'GET', body, headers = {}, auth = true, keepalive = false } = {}) {
  const { supabaseUrl: u, supabaseKey: k } = CONFIG.backend;
  const h = { apikey: k, 'Content-Type': 'application/json', ...headers };
  if (auth && tok) h.Authorization = 'Bearer ' + tok.access_token;
  let r;
  try { r = await fetch(u + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined, keepalive }); } catch (e) { throw new Error(frMsg(e.message || 'Failed to fetch')); }
  const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch { /* corps vide */ }
  if (!r.ok) throw new Error(frMsg((j && (j.msg || j.error_description || j.message || j.error)) || 'Erreur serveur (' + r.status + ')'));
  return j;
}
async function sbRefresh() {
  if (!tok || !tok.refresh_token) return false;
  try { tok = await sb('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: tok.refresh_token }, auth: false }); localStorage.setItem(LS_REMOTE, JSON.stringify(tok)); return true; } catch { return false; }
}

export async function register(pseudo, pw, niveau) {
  check(pseudo, pw);
  if (remote()) {
    const j = await sb('/auth/v1/signup', { method: 'POST', body: { email: email(pseudo), password: pw }, auth: false });
    tok = j && j.access_token ? j : await sb('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: email(pseudo), password: pw }, auth: false });
    try { localStorage.setItem(LS_REMOTE, JSON.stringify(tok)); } catch { /* facultatif */ }
    const s = newSave(pseudo, niveau);
    await save(s, true);
    try { localStorage.setItem(LS_SESSION, pseudo); } catch { /* facultatif */ }
    return s;
  }
  const u = users(), key = pseudo.toLowerCase();
  if (u[key]) throw new Error('Ce pseudo existe déjà.');
  const salt = rndSalt();
  const s = newSave(pseudo, niveau);
  u[key] = { pseudo, salt, hash: await hashPw(pw, salt), save: s };
  try { putUsers(u); localStorage.setItem(LS_SESSION, pseudo); } catch { throw new Error('Le navigateur refuse d’enregistrer le compte (navigation privée ou stockage plein ?).'); }
  return s;
}

export async function login(pseudo, pw) {
  check(pseudo, pw);
  if (remote()) {
    tok = await sb('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: email(pseudo), password: pw }, auth: false });
    try { localStorage.setItem(LS_REMOTE, JSON.stringify(tok)); localStorage.setItem(LS_SESSION, pseudo); } catch { /* facultatif */ }
    const rows = await sb('/rest/v1/saves?select=data&user_id=eq.' + tok.user.id);
    return rows && rows[0] && rows[0].data ? rows[0].data : newSave(pseudo, '5e');
  }
  const u = users()[pseudo.toLowerCase()];
  if (!u || u.hash !== await hashPw(pw, u.salt)) throw new Error('Pseudo ou mot de passe incorrect.');
  try { localStorage.setItem(LS_SESSION, u.pseudo); } catch { /* facultatif */ }
  return u.save;
}

let lastRemote = 0;
export async function save(s, force = false) {
  s.updated = Date.now();
  if (remote() && tok) {
    if (!force && Date.now() - lastRemote < 15000) return;
    lastRemote = Date.now();
    const body = { user_id: tok.user.id, pseudo: s.pseudo, data: s, score: Math.floor(s.score), niveau: s.niveau, updated: new Date().toISOString() };
    const doIt = () => sb('/rest/v1/saves?on_conflict=user_id', { method: 'POST', body, headers: { Prefer: 'resolution=merge-duplicates' }, keepalive: force });
    try { await doIt(); } catch { if (await sbRefresh()) { try { await doIt(); } catch { /* réessai à la prochaine sauvegarde */ } } }
    return;
  }
  const u = users(), key = s.pseudo.toLowerCase();
  if (u[key]) { u[key].save = s; try { putUsers(u); } catch { /* stockage plein ou bloqué */ } }
}

export function logout() { try { localStorage.removeItem(LS_SESSION); localStorage.removeItem(LS_REMOTE); } catch { /* ignore */ } tok = null; }
export function rememberedPseudo() { try { return localStorage.getItem(LS_SESSION) || ''; } catch { return ''; } }
export function isOnline() { return !!remote(); }

// Classement : en ligne, la vue publique « leaderboard » (pseudo, niveau, score uniquement) ; sinon les comptes de ce navigateur
export async function leaderboard() {
  if (remote()) {
    try { return await sb('/rest/v1/leaderboard?select=pseudo,score,niveau&order=score.desc&limit=15', { auth: false }); } catch { /* repli local */ }
  }
  return Object.values(users()).map(u => ({ pseudo: u.pseudo, score: Math.floor(u.save.score || 0), niveau: u.save.niveau }))
    .sort((a, b) => b.score - a.score).slice(0, 15);
}

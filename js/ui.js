// ============================================================
//  Interface : HUD, dialogues, quiz, atelier, borne d'entraînement, plan, menu
// ============================================================
import { THEMES, COMPETENCES, NOTIONS, MISSIONS, SIDE, ITEMS, RECIPES, RULES, BADGES, NIVEAUX, notionOf, themeOfNotion } from './data.js';
import { levelOf, xpFor, maitrise, MAITRISE_LABEL } from './state.js';
import { sfx } from './sfx.js';

const $ = s => document.querySelector(s);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const releaseMouse = () => { try { if (document.pointerLockElement) document.exitPointerLock(); } catch { /* ignore */ } };

export class UI {
  constructor() {
    this.modalOpen = false; this.menuOpen = false; this._last = {}; this.keyHandler = null;
    // la touche est « consommée » par la fenêtre ouverte : main.js ne la traite pas une seconde fois
    // (sinon Échap qui ferme un défi ouvrirait aussitôt le menu, et M qui ferme le plan le rouvrirait)
    window.addEventListener('keydown', e => { if (this.keyHandler && !e.repeat) { e.uiHandled = true; this.keyHandler(e); } });
  }

  show(id) { $(id).classList.remove('hidden'); }
  hide(id) { $(id).classList.add('hidden'); }
  set(id, v) { const e = $(id); if (e && this._last[id] !== v) { e.textContent = v; this._last[id] = v; } }
  width(id, pct) { const e = $(id), v = Math.max(0, Math.min(100, pct)).toFixed(1); if (e && this._last[id + 'w'] !== v) { e.style.width = v + '%'; this._last[id + 'w'] = v; } }

  toast(msg, kind = '', ms = 3800) {
    const box = $('#toasts'); while (box.children.length > 4) box.firstChild.remove();
    const d = document.createElement('div'); d.className = 'toast ' + kind; d.textContent = msg; box.appendChild(d);
    setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 450); }, ms);
  }
  prompt(text) {
    const p = $('#prompt'); if (!text) { p.classList.add('hidden'); this._pr = ''; return; }
    if (this._pr !== text) {                           // « F : monter… » → touche F ; sinon touche E
      const m = /^([A-Z]) : (.*)$/.exec(text);
      $('#pr-k').textContent = m ? m[1] : 'E'; $('#pr-t').textContent = m ? m[2] : text; this._pr = text;
    }
    p.classList.remove('hidden');
  }

  // grand bandeau central (niveau gagné, mission réussie…) et nom de la rue en bas à gauche, façon GTA
  banner(title, sub = '', kind = '') {
    const b = $('#banner'); if (!b) return;
    b.className = 'banner ' + kind; b.innerHTML = `<div class="bt">${esc(title)}</div>${sub ? `<div class="bs">${esc(sub)}</div>` : ''}`;
    void b.offsetWidth; b.classList.add('show');
    clearTimeout(this._bt); this._bt = setTimeout(() => b.classList.remove('show'), 3800);
  }
  zone(name) {
    const z = $('#zone'); if (!z) return;
    z.textContent = name; z.classList.remove('show'); void z.offsetWidth; z.classList.add('show');
    clearTimeout(this._zt); this._zt = setTimeout(() => z.classList.remove('show'), 3400);
  }

  // règles du jeu (accessibles aussi depuis l'écran de connexion)
  rulesModal() {
    const c = this.openModal('<h2>Règles du jeu</h2><div class="rules">' + RULES.map(r => `<h3>${esc(r.t)}</h3>${r.p.map(p => `<p>${esc(p)}</p>`).join('')}`).join('') + '</div><div class="actions"><button class="btn primary" id="cx">Fermer</button></div>', 'wide');
    c.querySelector('#cx').onclick = () => this.closeModal();
    this.keyHandler = e => { if (e.code === 'Escape' || e.code === 'Enter') this.closeModal(); };
  }

  hud(S, ctx) {
    this.set('#h-pseudo', S.pseudo); this.set('#h-niv', S.niveau); this.set('#h-ava', (S.pseudo[0] || '?').toUpperCase());
    const lvl = levelOf(S.xp), a = xpFor(lvl), b = xpFor(lvl + 1);
    this.set('#h-lvl', lvl); this.set('#h-xpt', `${Math.floor(S.xp)} / ${b} XP`); this.set('#h-score', Math.floor(S.score)); this.width('#b-xp', (S.xp - a) / (b - a) * 100);
    this.width('#b-hp', S.integrite / S.integriteMax * 100); this.set('#t-hp', Math.ceil(S.integrite));
    this.width('#b-en', S.energie / S.energieMax * 100); this.set('#t-en', Math.ceil(S.energie));
    this.width('#b-co', S.corruption); this.set('#t-co', Math.floor(S.corruption) + ' %');
    const hh = Math.floor(S.hour) % 24, mm = Math.floor((S.hour % 1) * 60); this.set('#h-time', String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'));
    this.set('#h-street', ctx.street || '—');
    const inv = Object.entries(ITEMS).map(([k, it]) => `<span title="${esc(it.nom)}">${it.ico}<small>${S.inv[k]}</small></span>`).join('') + (S.portableVelo > 0 ? `<span title="Recharges portatives (G)">🚲<small>${S.portableVelo}</small></span>` : '');
    if (this._inv !== inv) { $('#inv').innerHTML = inv; this._inv = inv; }
    if (this._trk !== ctx.trackerHtml) { $('#tracker').innerHTML = ctx.trackerHtml; this._trk = ctx.trackerHtml; }
    const fx = $('#fx'); fx.style.opacity = S.corruption > 45 ? Math.min(1, (S.corruption - 45) / 55) * 0.55 : 0; fx.classList.toggle('glitch', S.corruption > 75);
    const sp = $('#speedo'); if (ctx.speedKmh != null) { sp.classList.remove('hidden'); this.set('#sp-v', Math.round(ctx.speedKmh)); } else sp.classList.add('hidden');
  }

  waypoint(sx, sy, dist, label) {
    const w = $('#waypoint'); if (sx == null) { w.classList.add('hidden'); return; }
    w.classList.remove('hidden'); w.style.left = sx + 'px'; w.style.top = sy + 'px'; this.set('#wp-d', Math.round(dist) + ' m'); this.set('#wp-l', label || '');
  }

  // ---------- modale générique ----------
  openModal(html, cls = '') {
    releaseMouse();
    const m = $('#modal'); m.innerHTML = `<div class="card ${cls}">${html}</div>`; m.classList.remove('hidden'); this.modalOpen = true; return m.firstChild;
  }
  closeModal() { $('#modal').classList.add('hidden'); $('#modal').innerHTML = ''; this.modalOpen = false; this.keyHandler = null; }

  dialog(lines, skyStyle = false) {
    return new Promise(res => {
      let i = 0;
      const render = () => {
        const [who, txt] = lines[i];
        const c = this.openModal(`<div class="dlg"><div class="pic ${skyStyle ? 'sky' : ''}">${skyStyle ? '☠️' : '👩‍🏫'}</div><div><div class="who">${esc(who)}</div><p>${esc(txt)}</p></div></div><div class="actions"><button class="btn primary" id="dn">${i < lines.length - 1 ? 'Suivant ▸' : 'Compris'}</button></div>`);
        const next = () => { sfx.click(); if (++i >= lines.length) { this.closeModal(); res(); } else render(); };
        c.querySelector('#dn').onclick = next; c.querySelector('#dn').focus();
        this.keyHandler = e => { if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); next(); } };
      };
      render();
    });
  }

  // ---------- quiz : QCM, remise en ordre, association ----------
  async quiz(questions, { title = 'Défi', onAnswer = () => {} } = {}) {
    let good = 0;
    for (let qi = 0; qi < questions.length; qi++) {
      const q = questions[qi], r = await this.askOne(q, themeOfNotion(q.n), notionOf(q.n), `${title} · ${qi + 1}/${questions.length}`);
      if (r === 'abort') { this.closeModal(); return { ok: good, total: questions.length, aborted: true }; }
      if (r) good++; onAnswer(q, r);
    }
    this.closeModal();
    return { ok: good, total: questions.length, aborted: false };
  }
  askOne(q, th, no, counter) {
    return new Promise(res => {
      const head = `<div class="q-head"><span class="chip t" style="--c:${th.couleur}">${th.id} · ${th.court}</span><span class="chip" title="${esc(no.nom)}">${no.code} · ${esc(no.nom)}</span><span class="chip lv">${q.lv}</span><span class="cnt">${esc(counter)}</span><button class="q-quit" id="qq" title="Abandonner (Échap)">✕</button></div><h2>${esc(q.q).replace(/\n/g, '<br>')}</h2>`;
      const abort = () => res('abort');
      const finish = (ok, extra = '') => {
        ok ? sfx.ok() : sfx.ko();
        const c = $('#modal .card'), fb = document.createElement('div'); fb.className = 'fb ' + (ok ? 'ok' : 'ko');
        fb.innerHTML = `<b>${ok ? '✔ Bravo !' : '✘ Pas tout à fait.'}</b> ${esc(extra)} ${esc(q.e || '')}`; c.appendChild(fb);
        const qq = c.querySelector('#qq'); if (qq) qq.remove();
        const a = document.createElement('div'); a.className = 'actions'; a.innerHTML = '<button class="btn primary">Continuer ▸</button>'; c.appendChild(a);
        const go = () => { sfx.click(); res(ok); }; a.firstChild.onclick = go; a.firstChild.focus();
        this.keyHandler = e => { if (e.code === 'Enter') { e.preventDefault(); go(); } };
      };
      let c;
      if (q.t === 'qcm') {
        const order = shuffle(q.o.map((t, i) => ({ t, i })));
        c = this.openModal(head + '<div class="opts">' + order.map((o, k) => `<button class="opt" data-k="${k}"><i>${k + 1}</i>${esc(o.t)}</button>`).join('') + '</div>');
        const pick = k => {
          c.querySelectorAll('.opt').forEach((b, j) => { b.disabled = true; if (order[j].i === q.a) b.classList.add('ok'); else if (j === k) b.classList.add('ko'); });
          finish(order[k].i === q.a);
        };
        c.querySelectorAll('.opt').forEach(b => b.onclick = () => pick(+b.dataset.k));
        this.keyHandler = e => { const n = parseInt(e.key, 10); if (n >= 1 && n <= order.length && !c.querySelector('.opt:disabled')) pick(n - 1); else if (e.code === 'Escape') abort(); };
      } else if (q.t === 'order') {
        const pool = shuffle(q.items.map((t, i) => ({ t, i }))), seq = [];
        c = this.openModal(head + '<p class="sub">Clique les étapes dans le bon ordre.</p><div class="seq" id="sq"></div><div class="pool" id="pl"></div><div class="actions" id="ac"><button class="btn" id="cl">Effacer</button><button class="btn primary" id="vl" disabled>Valider</button></div>');
        const draw = () => {
          c.querySelector('#sq').innerHTML = seq.map((o, k) => `<div class="it">${k + 1}. ${esc(o.t)}</div>`).join('') || '<span class="sub">…</span>';
          c.querySelector('#pl').innerHTML = pool.map((o, k) => `<button data-k="${k}" ${seq.includes(o) ? 'disabled' : ''}>${esc(o.t)}</button>`).join('');
          c.querySelectorAll('#pl button').forEach(b => b.onclick = () => { sfx.click(); seq.push(pool[+b.dataset.k]); draw(); });
          c.querySelector('#vl').disabled = seq.length !== pool.length;
        };
        draw();
        c.querySelector('#cl').onclick = () => { seq.length = 0; draw(); };
        c.querySelector('#vl').onclick = () => {
          const ok = seq.every((o, k) => o.i === k); c.querySelector('#ac').remove(); c.querySelectorAll('#pl button').forEach(b => b.disabled = true);
          finish(ok, ok ? '' : 'Ordre attendu : ' + q.items.join(' → ') + '.');
        };
        this.keyHandler = e => { if (e.code === 'Escape') abort(); };
      } else if (q.t === 'match') {
        const left = q.pairs.map(p => p[0]), right = shuffle(q.pairs.map(p => p[1])), as = {}; let sel = null;
        c = this.openModal(head + '<p class="sub">Clique un élément à gauche, puis sa correspondance à droite.</p><div class="match" id="mt"></div><div class="actions" id="ac"><button class="btn primary" id="vl" disabled>Valider</button></div>');
        const draw = () => {
          const h = left.map((l, i) => `<button data-l="${i}" class="${sel === i ? 'sel' : ''} ${as[i] != null ? 'paired' : ''}">${esc(l)}${as[i] != null ? ' → ' + esc(right[as[i]]) : ''}</button>`).join('');
          const r = right.map((t, j) => `<button data-r="${j}" ${Object.values(as).includes(j) ? 'disabled' : ''}>${esc(t)}</button>`).join('');
          c.querySelector('#mt').innerHTML = `<div class="col">${h}</div><div class="col">${r}</div>`;
          c.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { sfx.click(); const i = +b.dataset.l; if (as[i] != null) delete as[i]; sel = i; draw(); });
          c.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { if (sel == null) return; sfx.click(); as[sel] = +b.dataset.r; sel = null; draw(); });
          c.querySelector('#vl').disabled = Object.keys(as).length !== left.length;
        };
        draw();
        c.querySelector('#vl').onclick = () => {
          const ok = left.every((l, i) => right[as[i]] === q.pairs[i][1]); c.querySelector('#ac').remove(); c.querySelectorAll('#mt button').forEach(b => b.disabled = true);
          finish(ok, ok ? '' : 'Bonnes associations : ' + q.pairs.map(p => p[0] + ' → ' + p[1]).join(' ; ') + '.');
        };
        this.keyHandler = e => { if (e.code === 'Escape') abort(); };
      }
      c.querySelector('#qq').onclick = abort;
    });
  }

  result({ ok, total, win, title, lines = [] }) {
    return new Promise(res => {
      win ? sfx.level() : sfx.alarm();
      const c = this.openModal(`<div class="res"><div class="big">${win ? '🎉' : '💥'} ${ok}/${total}</div><h2>${esc(title)}</h2>${lines.map(l => `<p>${esc(l)}</p>`).join('')}<div class="actions"><button class="btn primary">Continuer</button></div></div>`);
      const go = () => { this.closeModal(); res(); }; c.querySelector('button').onclick = go; c.querySelector('button').focus();
      this.keyHandler = e => { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); go(); } };
    });
  }

  craftMenu(S, recipes) {
    return new Promise(res => {
      const html = Object.entries(recipes).map(([k, r]) => {
        const have = S.crafted.includes(k), can = Object.entries(r.cout).every(([i, n]) => S.inv[i] >= n);
        return `<div class="rc"><div class="ico">${r.ico}</div><div><h4>${esc(r.nom)}</h4><p>${esc(r.desc)} <b>Effet :</b> ${esc(r.effet)}</p><div class="cost">${Object.entries(r.cout).map(([i, n]) => `<span class="${S.inv[i] >= n ? 'yes' : 'no'}">${ITEMS[i].ico} ${S.inv[i]}/${n}</span>`).join('')}</div></div><button class="btn primary" data-k="${k}" ${have || !can ? 'disabled' : ''}>${have ? 'Déjà fabriqué' : can ? 'Fabriquer' : 'Il manque…'}</button></div>`;
      }).join('');
      const c = this.openModal(`<div class="q-head"><span class="chip lv">Atelier lowtech</span></div><h2>Que fabriquer ?</h2><p class="sub">Chaque fabrication demande de réussir un petit défi de technologie.</p><div class="craft">${html}</div><div class="actions"><button class="btn" id="x">Fermer</button></div>`);
      c.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { this.closeModal(); res(b.dataset.k); });
      c.querySelector('#x').onclick = () => { this.closeModal(); res(null); };
      this.keyHandler = e => { if (e.code === 'Escape') { this.closeModal(); res(null); } };
    });
  }

  // Borne d'entraînement : choisir une compétence du programme
  trainingMenu(S) {
    return new Promise(res => {
      const tier = NIVEAUX[S.niveau];
      let h = '';
      for (const th of THEMES) {
        h += `<h3 style="color:${th.couleur}">${th.id} · ${esc(th.court)}</h3><div class="trg">`;
        for (const c of COMPETENCES.filter(c => c.theme === th.id)) {
          const ns = NOTIONS.filter(n => n.c === c.id && NIVEAUX[n.niv] <= tier), good = ns.filter(n => maitrise(S.mastery[n.id]) >= 2).length, pct = ns.length ? good / ns.length * 100 : 0;
          h += `<button class="tr" data-c="${c.id}" ${ns.length ? '' : 'disabled'}><b>${c.id}</b><span class="tn">${esc(c.nom)}</span><div class="cbar"><i style="width:${pct.toFixed(0)}%;background:${th.couleur}"></i></div><small>${good}/${ns.length} connaissances maîtrisées ou en progrès</small></button>`;
        }
        h += '</div>';
      }
      const c = this.openModal(`<div class="q-head"><span class="chip lv">Borne d’entraînement</span><span class="chip">Niveau ${esc(S.niveau)}</span></div><h2>Quelle compétence veux-tu travailler ?</h2><p class="sub">5 questions · +6 XP par bonne réponse · tes réponses mettent à jour ton carnet de compétences.</p>${h}<div class="actions"><button class="btn" id="x">Fermer</button></div>`, 'wide');
      c.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { sfx.click(); this.closeModal(); res(b.dataset.c); });
      c.querySelector('#x').onclick = () => { this.closeModal(); res(null); };
      this.keyHandler = e => { if (e.code === 'Escape') { this.closeModal(); res(null); } };
    });
  }

  // Plan de la commune : fond pré-dessiné (canvas), marqueurs dynamiques, zoom (molette) et déplacement (glisser)
  openMap({ base, bounds, markers, player, label }) {
    return new Promise(res => {
      const c = this.openModal(`<div class="q-head"><span class="chip lv">🗺️ Vue de dessus · Plan de Douai</span><span class="chip">${esc(label || '')}</span></div><canvas id="mapcv" width="980" height="600"></canvas><div class="legend"><span><i style="background:#00e5ff"></i>Objectif</span><span><i style="background:#f2c14e"></i>Collège / Saint-Jean</span><span><i style="background:#ffd23f"></i>Borne ⚡</span><span><i style="background:#4cff9a"></i>Matériaux ♻️</span><span><i style="background:#ff2d55"></i>Drone</span><span>⛪ Église</span><span>🏰 Beffroi</span><span>🚉 Gare · rails</span><span><i style="background:#fff"></i>Toi</span></div><div class="actions"><button class="btn" id="mf">Ville entière</button><button class="btn" id="mm2">Ma position</button><button class="btn primary" id="mx">Fermer (M)</button></div>`, 'wide');
      const cv = c.querySelector('#mapcv'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
      const bw = bounds.maxx - bounds.minx, bh = bounds.maxz - bounds.minz, fit = Math.min(W / bw, H / bh) * 0.96;
      const v = { cx: (bounds.minx + bounds.maxx) / 2, cz: (bounds.minz + bounds.maxz) / 2, ppm: fit };
      const draw = () => {
        g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#070c18'; g.fillRect(0, 0, W, H);
        const x0 = (bounds.minx - v.cx) * v.ppm + W / 2, z0 = (bounds.minz - v.cz) * v.ppm + H / 2;
        g.drawImage(base, x0, z0, bw * v.ppm, bh * v.ppm);
        const S2 = (x, z) => [(x - v.cx) * v.ppm + W / 2, (z - v.cz) * v.ppm + H / 2];
        for (const m of markers()) {
          const [x, z] = S2(m.x, m.z); if (x < -10 || z < -10 || x > W + 10 || z > H + 10) continue;
          if (m.ico) { g.font = '700 22px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m.ico, x, z); continue; }
          g.fillStyle = m.c; g.strokeStyle = '#000'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, z, m.r || 4, 0, 6.283); g.fill(); g.stroke();
        }
        const p = player(), [px, pz] = S2(p.x, p.z);
        g.save(); g.translate(px, pz); g.rotate(-p.h); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -11); g.lineTo(7, 8); g.lineTo(0, 4); g.lineTo(-7, 8); g.closePath(); g.fill(); g.stroke(); g.restore();
        // boussole et échelle : le plan reste lisible même après déplacement/zoom
        g.save(); g.translate(W - 48, 48); g.fillStyle = 'rgba(8,14,28,.85)'; g.strokeStyle = '#00e5ff'; g.lineWidth = 2;
        g.beginPath(); g.arc(0, 0, 28, 0, 6.283); g.fill(); g.stroke();
        g.fillStyle = '#fff'; g.font = '700 17px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', 0, -18);
        g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(0, -12); g.lineTo(6, 9); g.lineTo(0, 4); g.lineTo(-6, 9); g.closePath(); g.fill(); g.restore();
        let dist = 100, bar = dist * v.ppm;
        if (bar > 260) { dist = 50; bar = dist * v.ppm; } else if (bar < 70) { dist = 250; bar = dist * v.ppm; }
        g.fillStyle = 'rgba(8,14,28,.85)'; g.fillRect(14, H - 44, bar + 24, 30);
        g.fillStyle = '#fff'; g.font = '600 14px sans-serif'; g.textAlign = 'left'; g.fillRect(24, H - 24, bar, 3);
        g.fillText(dist + ' m', 24, H - 32);
      };
      draw();
      let drag = null;
      cv.onmousedown = e => { drag = { x: e.clientX, y: e.clientY, cx: v.cx, cz: v.cz }; };
      const release = () => { drag = null; };
      addEventListener('mouseup', release);
      cv.onmousemove = e => { if (!drag) return; const k = W / cv.getBoundingClientRect().width; v.cx = drag.cx - (e.clientX - drag.x) * k / v.ppm; v.cz = drag.cz - (e.clientY - drag.y) * k / v.ppm; draw(); };
      cv.onwheel = e => { e.preventDefault(); v.ppm = Math.max(fit * 0.8, Math.min(fit * 8, v.ppm * (e.deltaY < 0 ? 1.2 : 1 / 1.2))); draw(); };
      c.querySelector('#mf').onclick = () => { v.cx = (bounds.minx + bounds.maxx) / 2; v.cz = (bounds.minz + bounds.maxz) / 2; v.ppm = fit; draw(); };
      c.querySelector('#mm2').onclick = () => { const p = player(); v.cx = p.x; v.cz = p.z; v.ppm = fit * 5; draw(); };
      const close = () => { removeEventListener('mouseup', release); this.closeModal(); res(); };
      c.querySelector('#mx').onclick = close;
      this.keyHandler = e => { if (e.code === 'KeyM' || e.code === 'Escape' || (e.key || '').toLowerCase() === 'm') close(); };
    });
  }

  // ---------- menu principal ----------
  openMenu(ctx, tab = 'missions') {
    releaseMouse(); this.menuOpen = true; const m = $('#menu'); m.classList.remove('hidden'); this.menuCtx = ctx;
    const tabs = [['missions', '🎯 Missions'], ['skills', '🧠 Compétences'], ['stats', '📊 Profil'], ['rules', '📜 Règles'], ['board', '🏆 Classement'], ['opts', '⚙️ Options'], ['about', 'ℹ️ À propos']];
    const nav = tabs.map(([k, l]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${l}</button>`).join('');
    m.innerHTML = `<div class="menu-wrap"><nav class="menu-nav"><div class="logo">TECHNO<span>DOUAI</span></div>${nav}<div class="sp"></div><button id="mn-res">▶ Reprendre</button><button id="mn-out">⏏ Déconnexion</button></nav><div class="menu-body" id="mn-body"></div></div>`;
    m.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { sfx.click(); m.querySelectorAll('[data-t]').forEach(x => x.classList.toggle('on', x === b)); this.menuTab(b.dataset.t); });
    m.querySelector('#mn-res').onclick = () => ctx.onResume(); m.querySelector('#mn-out').onclick = () => ctx.onLogout();
    this.menuTab(tab);
  }
  closeMenu() { this.menuOpen = false; $('#menu').classList.add('hidden'); $('#menu').innerHTML = ''; }
  async menuTab(t) {
    const c = this.menuCtx, S = c.S, body = $('#mn-body');
    if (t === 'missions') {
      const cur = c.currentMission;
      body.innerHTML = '<h2>Missions principales</h2>' + MISSIONS.map(m => {
        const st = S.missions[m.id], done = st && st.done, isCur = cur && cur.id === m.id;
        return `<div class="mi ${done ? 'done' : ''} ${isCur ? 'cur' : ''}"><div>${done ? '✅' : isCur ? '▶️' : '🔒'}</div><div><b>${esc(m.titre)}</b><br><small>${esc(m.resume)}</small></div><small>+${m.xp} XP</small></div>`;
      }).join('') + '<h2 style="margin-top:22px">Missions complémentaires</h2>' + SIDE.map(s => `<div class="mi"><div>${s.ico}</div><div><b>${esc(s.titre)}</b><br><small>${esc(s.desc)}</small></div><small>${s.id === 's-drones' ? S.kills + ' drones' : ''}</small></div>`).join('');
    } else if (t === 'skills') {
      const tier = NIVEAUX[S.niveau];
      let h = `<h2>Carnet de compétences</h2><p>Programme de technologie du cycle 4 (BO n° 9 du 29 février 2024) : 3 thèmes, 9 compétences, ${NOTIONS.length} connaissances. Les connaissances grisées ne sont pas encore au programme de ton niveau (${esc(S.niveau)}).</p>`;
      for (const th of THEMES) {
        h += `<h3 style="color:${th.couleur}">${th.id} · ${esc(th.nom)}</h3>`;
        for (const cp of COMPETENCES.filter(x => x.theme === th.id)) {
          const ns = NOTIONS.filter(n => n.c === cp.id), avail = ns.filter(n => NIVEAUX[n.niv] <= tier), good = avail.filter(n => maitrise(S.mastery[n.id]) >= 2).length, pct = avail.length ? good / avail.length * 100 : 0;
          h += `<div class="comp"><div class="ch"><b>${cp.id}</b><span>${esc(cp.nom)}</span><em>${good}/${avail.length}</em></div><div class="cbar"><i style="width:${pct.toFixed(0)}%;background:${th.couleur}"></i></div>`;
          for (const n of ns) {
            const mm = maitrise(S.mastery[n.id]), st = S.mastery[n.id], off = NIVEAUX[n.niv] > tier;
            h += `<div class="mast ${off ? 'off' : ''}"><span class="chip">${n.code}</span><span class="chip lv">${n.niv}</span><span class="n">${esc(n.nom)}</span><small>${st ? st.ok + '✔ ' + st.ko + '✘' : ''}</small><span class="pill m${mm}">${MAITRISE_LABEL[mm]}</span></div>`;
          }
          h += '</div>';
        }
      }
      body.innerHTML = h;
    } else if (t === 'stats') {
      const lvl = levelOf(S.xp), ok = Object.values(S.mastery).reduce((a, m) => a + m.ok, 0), ko = Object.values(S.mastery).reduce((a, m) => a + m.ko, 0), mast = NOTIONS.filter(n => maitrise(S.mastery[n.id]) === 3).length;
      body.innerHTML = `<h2>${esc(S.pseudo)} · ${esc(S.niveau)}</h2><div class="stat-grid"><div class="stat"><b>${lvl}</b><span>Niveau</span></div><div class="stat"><b>${Math.floor(S.score)}</b><span>Score</span></div><div class="stat"><b>${Math.floor(S.xp)}</b><span>XP</span></div><div class="stat"><b>${ok}</b><span>Bonnes réponses</span></div><div class="stat"><b>${ko}</b><span>Erreurs</span></div><div class="stat"><b>${ok + ko ? Math.round(ok / (ok + ko) * 100) : 0} %</b><span>Réussite</span></div><div class="stat"><b>${mast}/${NOTIONS.length}</b><span>Connaissances maîtrisées</span></div><div class="stat"><b>${S.kills}</b><span>Drones neutralisés</span></div><div class="stat"><b>${((S.dist || 0) / 1000).toFixed(1)} km</b><span>Parcourus à pied</span></div><div class="stat"><b>${Math.floor(S.playtime / 60)} min</b><span>Temps de jeu</span></div></div><h3>Fabrications lowtech</h3><p>${S.crafted.length ? S.crafted.map(k => (RECIPES[k] ? RECIPES[k].ico + ' ' + esc(RECIPES[k].nom) : esc(k))).join(' · ') : 'Aucune pour le moment.'}</p><h3>Badges</h3><div class="badges">${BADGES.map(b => `<div class="badge ${S.badges.includes(b.id) ? 'on' : ''}"><b>${S.badges.includes(b.id) ? '🏅' : '🔒'} ${esc(b.id)}</b><small>${esc(b.desc)}</small></div>`).join('')}${S.bossDone ? '<div class="badge on"><b>🏅 Vainqueur de Skynet</b><small>Avoir détruit le Noyau au Beffroi</small></div>' : ''}</div>`;
    } else if (t === 'rules') {
      body.innerHTML = '<h2>Règles du jeu</h2>' + RULES.map(r => `<h3>${esc(r.t)}</h3>${r.p.map(p => `<p>${esc(p)}</p>`).join('')}`).join('');
    } else if (t === 'board') {
      body.innerHTML = '<h2>Classement</h2><p>Chargement…</p>';
      const rows = await c.leaderboard();
      body.innerHTML = '<h2>Classement</h2>' + (rows.length ? '<table class="lbtab"><tr><th>#</th><th>Pseudo</th><th>Niveau</th><th>Score</th></tr>' + rows.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.pseudo)}</td><td>${esc(r.niveau)}</td><td>${r.score}</td></tr>`).join('') + '</table>' : '<p>Aucun joueur pour le moment.</p>') + `<p class="sub">${c.online ? 'Classement en ligne (tous les joueurs).' : 'Classement local : seuls les comptes de cet ordinateur apparaissent. Pour un classement en ligne, voir docs/SUPABASE.md.'}</p>`;
    } else if (t === 'opts') {
      const o = c.opts;
      body.innerHTML = `<h2>Options</h2>
        <div class="opt-row"><span>Niveau scolaire</span><select id="o-niv">${['5e', '4e', '3e'].map(n => `<option ${S.niveau === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        <div class="opt-row"><span>Qualité graphique</span><select id="o-q">${[['low', 'Basse (ordinateurs lents)'], ['medium', 'Moyenne'], ['high', 'Haute']].map(([v, l]) => `<option value="${v}" ${o.quality === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="opt-row"><span>Distance d’affichage</span><select id="o-dist">${[[400, 'Courte (fluide)'], [650, 'Normale'], [900, 'Longue'], [1300, 'Très longue']].map(([v, l]) => `<option value="${v}" ${o.dist === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="opt-row"><span>Sensibilité de la souris</span><input id="o-sens" type="range" min="0.4" max="2.5" step="0.1" value="${o.sens}"></div>
        <div class="opt-row"><span>Durée du jour (minutes)</span><input id="o-day" type="range" min="4" max="60" step="2" value="${o.dayMin}"></div>
        <div class="opt-row"><span>Sons</span><input id="o-snd" type="checkbox" ${sfx.enabled ? 'checked' : ''}></div>`;
      body.querySelector('#o-niv').onchange = e => c.onLevel(e.target.value);
      body.querySelector('#o-q').onchange = e => { c.onOpt('quality', e.target.value); this.menuTab('opts'); };
      body.querySelector('#o-dist').onchange = e => c.onOpt('dist', +e.target.value);
      body.querySelector('#o-sens').oninput = e => c.onOpt('sens', +e.target.value);
      body.querySelector('#o-day').oninput = e => c.onOpt('dayMin', +e.target.value);
      body.querySelector('#o-snd').onchange = e => { sfx.enabled = e.target.checked; };
    } else if (t === 'about') {
      const d = c.about || {};
      body.innerHTML = `<h2>À propos</h2>
        <h3>Plans de la ville</h3><p>${esc(d.source || '—')}${d.date ? ' · données du ' + esc(String(d.date).slice(0, 10)) : ''}</p>
        <p>${d.stats ? `${d.stats.buildings} bâtiments · ${d.stats.roads} voies · ${d.stats.shops} commerces et services nommés · ${d.stats.trees} arbres.` : ''}</p>
        ${d.real === false ? '<p><b>⚠ Les plans réels de Douai n’ont pas pu être chargés : une ville de secours est affichée.</b> Voir README.md (téléchargement des données).</p>' : ''}
        <h3>Collège Saint-Jean</h3><p>Entrée des élèves : ${esc(d.entree || '')}. Position trouvée par : ${esc(d.via || '—')}.</p>
        <h3>Commandes</h3><p>ZQSD / flèches : marcher · Maj : courir · Espace : sauter · E : interagir · F : véhicule · R ou clic : EMP · G : vélo-générateur · M : plan · Échap : menu.</p>
        <h3>Crédits</h3><p>Plans : © contributeurs OpenStreetMap (licence ODbL), adresse : Base Adresse Nationale / Géoplateforme IGN. 3D : three.js. Programme : BO n° 9 du 29 février 2024. Version ${esc(d.version || '')}.</p>`;
    }
  }
}

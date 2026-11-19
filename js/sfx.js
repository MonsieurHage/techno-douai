// ============================================================
//  Effets sonores synthétisés (WebAudio) : aucun fichier audio à télécharger
// ============================================================
let ctx = null, on = true;
try { on = localStorage.getItem('td_sound') !== '0'; } catch { /* stockage indisponible */ }

function audio() {
  if (!on) return null;
  if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; try { ctx = new A(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(f, dur = 0.12, type = 'sine', vol = 0.05, delay = 0, slide = 0) {
  const c = audio(); if (!c) return;
  const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.linearRampToValueAtTime(f + slide, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
}

export const sfx = {
  get enabled() { return on; },
  set enabled(v) { on = !!v; try { localStorage.setItem('td_sound', on ? '1' : '0'); } catch { /* ignore */ } },
  ok() { tone(660, 0.09, 'triangle', 0.06); tone(990, 0.16, 'triangle', 0.06, 0.09); },
  ko() { tone(220, 0.28, 'sawtooth', 0.04, 0, -90); },
  pick() { tone(520, 0.07, 'square', 0.03); tone(780, 0.09, 'square', 0.03, 0.06); },
  emp() { tone(900, 0.4, 'sine', 0.06, 0, -800); },
  level() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.06, i * 0.1)); },
  click() { tone(440, 0.04, 'square', 0.02); },
  alarm() { tone(300, 0.2, 'sawtooth', 0.04); tone(240, 0.3, 'sawtooth', 0.04, 0.2); },
  craft() { [392, 523, 659].forEach((f, i) => tone(f, 0.12, 'square', 0.04, i * 0.08)); }
};

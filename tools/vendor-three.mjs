// Installe une copie locale de three.js dans vendor/three (r160), utilisée par index.html si elle existe.
//   node tools/vendor-three.mjs
// Le jeu n'a besoin que de deux fichiers : le moteur et l'utilitaire de fusion de géométries.
// Tout ou rien : si un fichier manque, RIEN n'est écrit (une copie locale incomplète casserait le jeu au lieu
// de laisser index.html se rabattre sur le CDN).
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const VERSION = '0.160.0';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'vendor', 'three');
const FILES = ['build/three.module.js', 'examples/jsm/utils/BufferGeometryUtils.js', 'LICENSE'];
const HOSTS = [`https://cdn.jsdelivr.net/npm/three@${VERSION}/`, `https://unpkg.com/three@${VERSION}/`];
const CHECK = {
  'build/three.module.js': txt => /REVISION\s*=\s*'160'/.test(txt) || 'ce n’est pas three.js r160',
  'examples/jsm/utils/BufferGeometryUtils.js': txt => /mergeGeometries/.test(txt) || 'mergeGeometries est absent',
};

const got = new Map();
for (const f of FILES) {
  let txt = null;
  for (const h of HOSTS) {
    try {
      const r = await fetch(h + f, { signal: AbortSignal.timeout(60000) });
      if (!r.ok) { console.log('  ', h + f, '→', r.status); continue; }
      const t = await r.text(), verdict = CHECK[f] ? CHECK[f](t) : true;
      if (verdict === true) { txt = t; break; }
      console.log('  ', h + f, '→', verdict);
    } catch (e) { console.log('  ', h + f, '→', e.message); }
  }
  if (!txt) { console.error('✗', f); break; }
  got.set(f, txt);
  console.log('✓', f, `(${(txt.length / 1024).toFixed(0)} Ko)`);
}
if (got.size !== FILES.length) {
  rmSync(ROOT, { recursive: true, force: true });
  console.error('Copie locale non installée : le jeu utilisera le CDN jsDelivr.');
  process.exit(1);
}
for (const [f, txt] of got) { const out = join(ROOT, f); mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, txt); }
console.log('three.js r160 installé dans vendor/three');

// Configuration ESLint (format « flat », sans dépendance : npx eslint . )
const lire = noms => Object.fromEntries(noms.split(/\s+/).filter(Boolean).map(n => [n, 'readonly']));

const navigateur = lire(`window document navigator location localStorage sessionStorage indexedDB performance
  requestAnimationFrame cancelAnimationFrame setTimeout clearTimeout setInterval clearInterval fetch AbortController AbortSignal
  URL URLSearchParams TextEncoder TextDecoder crypto console addEventListener removeEventListener innerWidth innerHeight
  matchMedia Image Audio AudioContext webkitAudioContext HTMLElement Event KeyboardEvent MouseEvent Blob FileReader btoa atob
  structuredClone queueMicrotask devicePixelRatio getComputedStyle history screen Path2D`);

const node = lire(`process console Buffer URL URLSearchParams setTimeout clearTimeout setInterval clearInterval fetch
  AbortController AbortSignal TextEncoder TextDecoder structuredClone queueMicrotask`);

const regles = {
  'no-undef': 'error', 'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }],
  'no-redeclare': 'error', 'no-dupe-keys': 'error', 'no-dupe-args': 'error', 'no-dupe-class-members': 'error',
  'no-duplicate-case': 'error', 'no-unreachable': 'error', 'no-const-assign': 'error', 'no-self-assign': 'error',
  'no-sparse-arrays': 'error', 'no-unsafe-negation': 'error', 'use-isnan': 'error', 'valid-typeof': 'error',
  'no-empty': ['warn', { allowEmptyCatch: true }], 'no-cond-assign': ['error', 'except-parens'], 'no-fallthrough': 'error',
  'no-unsafe-finally': 'error', 'getter-return': 'error', 'no-func-assign': 'error', 'no-import-assign': 'error',
  'no-this-before-super': 'error', 'no-unused-labels': 'error', 'no-useless-catch': 'warn', 'no-var': 'warn',
  'no-global-assign': 'error', 'no-shadow-restricted-names': 'error', 'no-loss-of-precision': 'error',
  'no-compare-neg-zero': 'error', 'no-constant-condition': ['warn', { checkLoops: false }], 'no-extra-boolean-cast': 'warn',
  'no-irregular-whitespace': 'error', 'no-misleading-character-class': 'error', 'no-prototype-builtins': 'off',
  'require-yield': 'error', 'constructor-super': 'error', 'for-direction': 'error', 'no-async-promise-executor': 'error',
  eqeqeq: ['warn', 'smart'],
};

export default [
  { ignores: ['node_modules/**', 'tests/out/**', 'vendor/**', '_site/**', 'data/**'] },
  { files: ['js/**/*.js'], languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: navigateur }, rules: regles },
  { files: ['tools/**/*.mjs', 'tests/**/*.mjs', 'eslint.config.js'], languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: { ...node, ...navigateur } }, rules: regles },
];

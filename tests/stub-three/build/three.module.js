// ============================================================================
//  SIMULATEUR de three.js (API r160 réduite à ce que le jeu utilise)
//  Utilisé UNIQUEMENT par le banc d'essai (tests/run.mjs) : le vrai three.js est installé
//  au déploiement (vendor/three) ou chargé depuis le CDN. Ce fichier n'est jamais publié.
//  Il fournit : graphe de scène avec matrices, géométries paramétriques, fusion, textures canvas,
//  un « rendu » qui compte les objets, et un petit rasterizer logiciel (globalThis.__SOFT = true)
//  pour contrôler visuellement la géométrie (collège, rues).
// ============================================================================
export const REVISION = 'stub-160';
export const FrontSide = 0, BackSide = 1, DoubleSide = 2;
export const NormalBlending = 1, AdditiveBlending = 2;
export const RepeatWrapping = 1000, ClampToEdgeWrapping = 1001;
export const SRGBColorSpace = 'srgb', LinearSRGBColorSpace = 'srgb-linear';
export const PCFSoftShadowMap = 2, ACESFilmicToneMapping = 4;

const sRGBToLinear = c => (c < 0.04045 ? c * 0.0773993808 : Math.pow(c * 0.9478672986 + 0.0521327014, 2.4));
const linearToSRGB = c => (c < 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 0.41666) - 0.055);

export const MathUtils = {
  DEG2RAD: Math.PI / 180, RAD2DEG: 180 / Math.PI,
  clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
  lerp: (x, y, t) => (1 - t) * x + t * y,
  smoothstep(x, min, max) { if (x <= min) return 0; if (x >= max) return 1; x = (x - min) / (max - min); return x * x * (3 - 2 * x); }
};

export class Vector2 {
  constructor(x = 0, y = 0) { this.x = x; this.y = y; this.isVector2 = true; }
  set(x, y) { this.x = x; this.y = y; return this; }
  copy(v) { this.x = v.x; this.y = v.y; return this; }
  clone() { return new Vector2(this.x, this.y); }
}
export class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; this.isVector3 = true; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  setScalar(s) { this.x = this.y = this.z = s; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  clone() { return new Vector3(this.x, this.y, this.z); }
  add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
  sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
  subVectors(a, b) { this.x = a.x - b.x; this.y = a.y - b.y; this.z = a.z - b.z; return this; }
  addScaledVector(v, s) { this.x += v.x * s; this.y += v.y * s; this.z += v.z * s; return this; }
  multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; }
  negate() { this.x = -this.x; this.y = -this.y; this.z = -this.z; return this; }
  dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; }
  lengthSq() { return this.x * this.x + this.y * this.y + this.z * this.z; }
  length() { return Math.sqrt(this.lengthSq()); }
  normalize() { return this.multiplyScalar(1 / (this.length() || 1)); }
  distanceTo(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); }
  crossVectors(a, b) { const ax = a.x, ay = a.y, az = a.z, bx = b.x, by = b.y, bz = b.z; this.x = ay * bz - az * by; this.y = az * bx - ax * bz; this.z = ax * by - ay * bx; return this; }
  lerp(v, t) { this.x += (v.x - this.x) * t; this.y += (v.y - this.y) * t; this.z += (v.z - this.z) * t; return this; }
  setFromMatrixPosition(m) { const e = m.elements; this.x = e[12]; this.y = e[13]; this.z = e[14]; return this; }
  applyMatrix4(m) {
    const x = this.x, y = this.y, z = this.z, e = m.elements, w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]);
    this.x = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w; this.y = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w; this.z = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w; return this;
  }
  project(camera) { return this.applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix); }
  toArray(a = [], o = 0) { a[o] = this.x; a[o + 1] = this.y; a[o + 2] = this.z; return a; }
}
export class Euler {
  constructor(x = 0, y = 0, z = 0, order = 'XYZ') { this.x = x; this.y = y; this.z = z; this.order = order; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  copy(e) { this.x = e.x; this.y = e.y; this.z = e.z; return this; }
}
export class Quaternion {
  constructor(x = 0, y = 0, z = 0, w = 1) { this.x = x; this.y = y; this.z = z; this.w = w; this.isQuaternion = true; }
  set(x, y, z, w) { this.x = x; this.y = y; this.z = z; this.w = w; return this; }
  copy(q) { this.x = q.x; this.y = q.y; this.z = q.z; this.w = q.w; return this; }
  clone() { return new Quaternion(this.x, this.y, this.z, this.w); }
  setFromAxisAngle(axis, angle) { const h = angle / 2, s = Math.sin(h); this.x = axis.x * s; this.y = axis.y * s; this.z = axis.z * s; this.w = Math.cos(h); return this; }
  setFromEuler(e) {
    const c1 = Math.cos(e.x / 2), c2 = Math.cos(e.y / 2), c3 = Math.cos(e.z / 2), s1 = Math.sin(e.x / 2), s2 = Math.sin(e.y / 2), s3 = Math.sin(e.z / 2);
    this.x = s1 * c2 * c3 + c1 * s2 * s3; this.y = c1 * s2 * c3 - s1 * c2 * s3; this.z = c1 * c2 * s3 + s1 * s2 * c3; this.w = c1 * c2 * c3 - s1 * s2 * s3; return this;
  }
  setFromRotationMatrix(m) {
    const te = m.elements, m11 = te[0], m12 = te[4], m13 = te[8], m21 = te[1], m22 = te[5], m23 = te[9], m31 = te[2], m32 = te[6], m33 = te[10], tr = m11 + m22 + m33;
    if (tr > 0) { const s = 0.5 / Math.sqrt(tr + 1); this.w = 0.25 / s; this.x = (m32 - m23) * s; this.y = (m13 - m31) * s; this.z = (m21 - m12) * s; }
    else if (m11 > m22 && m11 > m33) { const s = 2 * Math.sqrt(1 + m11 - m22 - m33); this.w = (m32 - m23) / s; this.x = 0.25 * s; this.y = (m12 + m21) / s; this.z = (m13 + m31) / s; }
    else if (m22 > m33) { const s = 2 * Math.sqrt(1 + m22 - m11 - m33); this.w = (m13 - m31) / s; this.x = (m12 + m21) / s; this.y = 0.25 * s; this.z = (m23 + m32) / s; }
    else { const s = 2 * Math.sqrt(1 + m33 - m11 - m22); this.w = (m21 - m12) / s; this.x = (m13 + m31) / s; this.y = (m23 + m32) / s; this.z = 0.25 * s; }
    return this;
  }
}
export class Matrix4 {
  constructor() { this.elements = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; this.isMatrix4 = true; }
  identity() { this.elements = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; return this; }
  copy(m) { this.elements = m.elements.slice(); return this; }
  clone() { return new Matrix4().copy(this); }
  multiplyMatrices(a, b) {
    const A = a.elements, B = b.elements, o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += A[k * 4 + r] * B[c * 4 + k]; o[c * 4 + r] = s; }
    this.elements = o; return this;
  }
  multiply(m) { return this.multiplyMatrices(this, m); }
  compose(p, q, s) {
    const x = q.x, y = q.y, z = q.z, w = q.w, x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
    this.elements = [(1 - (yy + zz)) * s.x, (xy + wz) * s.x, (xz - wy) * s.x, 0, (xy - wz) * s.y, (1 - (xx + zz)) * s.y, (yz + wx) * s.y, 0, (xz + wy) * s.z, (yz - wx) * s.z, (1 - (xx + yy)) * s.z, 0, p.x, p.y, p.z, 1];
    return this;
  }
  makeRotationX(t) { const c = Math.cos(t), s = Math.sin(t); this.elements = [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; return this; }
  makeRotationY(t) { const c = Math.cos(t), s = Math.sin(t); this.elements = [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; return this; }
  makeTranslation(x, y, z) { this.identity(); this.elements[12] = x; this.elements[13] = y; this.elements[14] = z; return this; }
  lookAt(eye, target, up) {
    const z = new Vector3().subVectors(eye, target); if (z.lengthSq() === 0) z.z = 1; z.normalize();
    const x = new Vector3().crossVectors(up, z); if (x.lengthSq() === 0) { if (Math.abs(up.z) === 1) z.x += 0.0001; else z.z += 0.0001; z.normalize(); x.crossVectors(up, z); } x.normalize();
    const y = new Vector3().crossVectors(z, x), te = this.elements;
    te[0] = x.x; te[4] = y.x; te[8] = z.x; te[1] = x.y; te[5] = y.y; te[9] = z.y; te[2] = x.z; te[6] = y.z; te[10] = z.z; return this;
  }
  invert() {
    const m = this.elements, inv = new Array(16);
    inv[0] = m[5] * m[10] * m[15] - m[5] * m[11] * m[14] - m[9] * m[6] * m[15] + m[9] * m[7] * m[14] + m[13] * m[6] * m[11] - m[13] * m[7] * m[10];
    inv[4] = -m[4] * m[10] * m[15] + m[4] * m[11] * m[14] + m[8] * m[6] * m[15] - m[8] * m[7] * m[14] - m[12] * m[6] * m[11] + m[12] * m[7] * m[10];
    inv[8] = m[4] * m[9] * m[15] - m[4] * m[11] * m[13] - m[8] * m[5] * m[15] + m[8] * m[7] * m[13] + m[12] * m[5] * m[11] - m[12] * m[7] * m[9];
    inv[12] = -m[4] * m[9] * m[14] + m[4] * m[10] * m[13] + m[8] * m[5] * m[14] - m[8] * m[6] * m[13] - m[12] * m[5] * m[10] + m[12] * m[6] * m[9];
    inv[1] = -m[1] * m[10] * m[15] + m[1] * m[11] * m[14] + m[9] * m[2] * m[15] - m[9] * m[3] * m[14] - m[13] * m[2] * m[11] + m[13] * m[3] * m[10];
    inv[5] = m[0] * m[10] * m[15] - m[0] * m[11] * m[14] - m[8] * m[2] * m[15] + m[8] * m[3] * m[14] + m[12] * m[2] * m[11] - m[12] * m[3] * m[10];
    inv[9] = -m[0] * m[9] * m[15] + m[0] * m[11] * m[13] + m[8] * m[1] * m[15] - m[8] * m[3] * m[13] - m[12] * m[1] * m[11] + m[12] * m[3] * m[9];
    inv[13] = m[0] * m[9] * m[14] - m[0] * m[10] * m[13] - m[8] * m[1] * m[14] + m[8] * m[2] * m[13] + m[12] * m[1] * m[10] - m[12] * m[2] * m[9];
    inv[2] = m[1] * m[6] * m[15] - m[1] * m[7] * m[14] - m[5] * m[2] * m[15] + m[5] * m[3] * m[14] + m[13] * m[2] * m[7] - m[13] * m[3] * m[6];
    inv[6] = -m[0] * m[6] * m[15] + m[0] * m[7] * m[14] + m[4] * m[2] * m[15] - m[4] * m[3] * m[14] - m[12] * m[2] * m[7] + m[12] * m[3] * m[6];
    inv[10] = m[0] * m[5] * m[15] - m[0] * m[7] * m[13] - m[4] * m[1] * m[15] + m[4] * m[3] * m[13] + m[12] * m[1] * m[7] - m[12] * m[3] * m[5];
    inv[14] = -m[0] * m[5] * m[14] + m[0] * m[6] * m[13] + m[4] * m[1] * m[14] - m[4] * m[2] * m[13] - m[12] * m[1] * m[6] + m[12] * m[2] * m[5];
    inv[3] = -m[1] * m[6] * m[11] + m[1] * m[7] * m[10] + m[5] * m[2] * m[11] - m[5] * m[3] * m[10] - m[9] * m[2] * m[7] + m[9] * m[3] * m[6];
    inv[7] = m[0] * m[6] * m[11] - m[0] * m[7] * m[10] - m[4] * m[2] * m[11] + m[4] * m[3] * m[10] + m[8] * m[2] * m[7] - m[8] * m[3] * m[6];
    inv[11] = -m[0] * m[5] * m[11] + m[0] * m[7] * m[9] + m[4] * m[1] * m[11] - m[4] * m[3] * m[9] - m[8] * m[1] * m[7] + m[8] * m[3] * m[5];
    inv[15] = m[0] * m[5] * m[10] - m[0] * m[6] * m[9] - m[4] * m[1] * m[10] + m[4] * m[2] * m[9] + m[8] * m[1] * m[6] - m[8] * m[2] * m[5];
    let det = m[0] * inv[0] + m[1] * inv[4] + m[2] * inv[8] + m[3] * inv[12]; if (!det) return this.identity(); det = 1 / det;
    this.elements = inv.map(v => v * det); return this;
  }
  toArray(a = [], o = 0) { for (let i = 0; i < 16; i++) a[o + i] = this.elements[i]; return a; }
}

const NAMED = { white: 0xffffff, black: 0x000000, red: 0xff0000, green: 0x008000, blue: 0x0000ff, yellow: 0xffff00, orange: 0xffa500, brown: 0xa52a2a, grey: 0x808080, gray: 0x808080, beige: 0xf5f5dc, pink: 0xffc0cb, purple: 0x800080 };
export class Color {
  constructor(r = 1, g, b) { this.isColor = true; this.r = 1; this.g = 1; this.b = 1; if (g === undefined && b === undefined) this.set(r); else this.setRGB(r, g, b); }
  set(v) {
    if (v && v.isColor) return this.copy(v);
    if (typeof v === 'number') return this.setHex(v);
    if (typeof v === 'string') {
      let s = v.trim().toLowerCase(); if (NAMED[s] !== undefined) return this.setHex(NAMED[s]);
      const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(s); if (!m) throw new Error('Color inconnue : ' + v);
      s = m[1].length === 3 ? m[1].split('').map(c => c + c).join('') : m[1]; return this.setHex(parseInt(s, 16));
    }
    return this;
  }
  setHex(h) { this.r = sRGBToLinear((h >> 16 & 255) / 255); this.g = sRGBToLinear((h >> 8 & 255) / 255); this.b = sRGBToLinear((h & 255) / 255); return this; }
  setRGB(r, g, b) { this.r = r; this.g = g; this.b = b; return this; }
  setHSL(h, s, l) {
    const f = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * 6 * (2 / 3 - t); return p; };
    h = ((h % 1) + 1) % 1; s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l));
    if (s === 0) { this.r = this.g = this.b = l; } else { const p = l <= 0.5 ? l * (1 + s) : l + s - l * s, q = 2 * l - p; this.r = f(q, p, h + 1 / 3); this.g = f(q, p, h); this.b = f(q, p, h - 1 / 3); }
    return this;
  }
  getHex() { const c = v => Math.round(Math.max(0, Math.min(1, linearToSRGB(v))) * 255); return c(this.r) << 16 | c(this.g) << 8 | c(this.b); }
  copy(c) { this.r = c.r; this.g = c.g; this.b = c.b; return this; }
  clone() { return new Color(this.r, this.g, this.b); }
  lerp(c, a) { this.r += (c.r - this.r) * a; this.g += (c.g - this.g) * a; this.b += (c.b - this.b) * a; return this; }
  lerpColors(a, b, t) { this.r = a.r + (b.r - a.r) * t; this.g = a.g + (b.g - a.g) * t; this.b = a.b + (b.b - a.b) * t; return this; }
  toArray(a = [], o = 0) { a[o] = this.r; a[o + 1] = this.g; a[o + 2] = this.b; return a; }
}

// ------------------------------------------------------------------ objets
let _id = 0;
export class Object3D {
  constructor() {
    this.id = ++_id; this.name = ''; this.parent = null; this.children = []; this.up = new Vector3(0, 1, 0);
    this.position = new Vector3(); this.rotation = new Euler(); this.quaternion = new Quaternion(); this.scale = new Vector3(1, 1, 1);
    this.matrix = new Matrix4(); this.matrixWorld = new Matrix4(); this.matrixAutoUpdate = true; this.matrixWorldNeedsUpdate = false;
    this.visible = true; this.castShadow = false; this.receiveShadow = false; this.frustumCulled = true; this.renderOrder = 0; this.userData = {}; this._look = null;
  }
  add(...objs) { for (const o of objs) { if (o === this) throw new Error('add(self)'); if (!o || !o.isObject3D) throw new Error('add() : pas un Object3D'); if (o.parent) o.parent.remove(o); o.parent = this; this.children.push(o); } return this; }
  remove(...objs) { for (const o of objs) { const i = this.children.indexOf(o); if (i >= 0) { o.parent = null; this.children.splice(i, 1); } } return this; }
  traverse(fn) { fn(this); for (const c of this.children) c.traverse(fn); }
  lookAt(x, y, z) {
    const t = x && x.isVector3 ? x : new Vector3(x, y, z), m = new Matrix4();
    if (this.isCamera || this.isLight) m.lookAt(this.position, t, this.up); else m.lookAt(t, this.position, this.up);
    this._look = new Quaternion().setFromRotationMatrix(m);
  }
  updateMatrix() { this.matrix.compose(this.position, this._look || this.quaternion.setFromEuler(this.rotation), this.scale); this.matrixWorldNeedsUpdate = true; }
  updateMatrixWorld(force) {
    if (this.matrixAutoUpdate) this.updateMatrix();
    if (this.matrixWorldNeedsUpdate || force) { if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); else this.matrixWorld.copy(this.matrix); this.matrixWorldNeedsUpdate = false; force = true; }
    for (const c of this.children) c.updateMatrixWorld(force);
  }
}
Object3D.prototype.isObject3D = true;
export class Group extends Object3D { constructor() { super(); this.isGroup = true; } }
export class Scene extends Object3D { constructor() { super(); this.isScene = true; this.fog = null; this.background = null; } }
export class Fog { constructor(color, near = 1, far = 1000) { this.color = new Color(color); this.near = near; this.far = far; } }
export class Mesh extends Object3D {
  constructor(geometry = new BufferGeometry(), material = new MeshBasicMaterial()) { super(); this.isMesh = true; this.geometry = geometry; this.material = material; }
}
export class InstancedMesh extends Mesh {
  constructor(geometry, material, count) { super(geometry, material); this.isInstancedMesh = true; this.count = count; this.instanceMatrix = new BufferAttribute(new Float32Array(count * 16), 16); this.instanceColor = null; }
  setMatrixAt(i, m) { m.toArray(this.instanceMatrix.array, i * 16); }
  setColorAt(i, c) { if (!this.instanceColor) this.instanceColor = new BufferAttribute(new Float32Array(this.count * 3), 3); c.toArray(this.instanceColor.array, i * 3); }
}
export class Points extends Object3D { constructor(geometry, material) { super(); this.isPoints = true; this.geometry = geometry; this.material = material; } }
export class Sprite extends Object3D { constructor(material) { super(); this.isSprite = true; this.material = material; this.center = new Vector2(0.5, 0.5); } }
export class Light extends Object3D { constructor(color = 0xffffff, intensity = 1) { super(); this.isLight = true; this.color = new Color(color); this.intensity = intensity; } }
export class HemisphereLight extends Light { constructor(sky, ground, intensity) { super(sky, intensity); this.isHemisphereLight = true; this.groundColor = new Color(ground); } }
export class PointLight extends Light { constructor(color, intensity, distance = 0, decay = 2) { super(color, intensity); this.isPointLight = true; this.distance = distance; this.decay = decay; } }
export class DirectionalLight extends Light {
  constructor(color, intensity) {
    super(color, intensity); this.isDirectionalLight = true; this.target = new Object3D();
    this.shadow = { camera: new OrthographicCamera(-5, 5, 5, -5, 0.5, 500), mapSize: new Vector2(512, 512), bias: 0, normalBias: 0, map: null };
  }
}
export class Camera extends Object3D {
  constructor() { super(); this.isCamera = true; this.matrixWorldInverse = new Matrix4(); this.projectionMatrix = new Matrix4(); }
  updateMatrixWorld(force) { super.updateMatrixWorld(force); this.matrixWorldInverse.copy(this.matrixWorld).invert(); }
}
export class PerspectiveCamera extends Camera {
  constructor(fov = 50, aspect = 1, near = 0.1, far = 2000) { super(); this.isPerspectiveCamera = true; this.fov = fov; this.aspect = aspect; this.near = near; this.far = far; this.updateProjectionMatrix(); }
  updateProjectionMatrix() {
    const top = this.near * Math.tan(this.fov * Math.PI / 360), h = 2 * top, w = this.aspect * h, l = -0.5 * w, r = l + w, t = top, b = t - h, n = this.near, f = this.far;
    this.projectionMatrix.elements = [2 * n / (r - l), 0, 0, 0, 0, 2 * n / (t - b), 0, 0, (r + l) / (r - l), (t + b) / (t - b), -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0];
  }
}
export class OrthographicCamera extends Camera {
  constructor(left = -1, right = 1, top = 1, bottom = -1, near = 0.1, far = 2000) { super(); this.isOrthographicCamera = true; Object.assign(this, { left, right, top, bottom, near, far }); this.updateProjectionMatrix(); this.projUpdates = 0; }
  updateProjectionMatrix() {
    const { left: l, right: r, top: t, bottom: b, near: n, far: f } = this; this.projUpdates = (this.projUpdates || 0) + 1;
    this.projectionMatrix.elements = [2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1];
  }
}

// ------------------------------------------------------------------ géométries
export class BufferAttribute {
  constructor(array, itemSize, normalized = false) { this.isBufferAttribute = true; this.array = array; this.itemSize = itemSize; this.count = array.length / itemSize; this.normalized = normalized; this.version = 0; }
  set needsUpdate(v) { if (v) this.version++; }
  getX(i) { return this.array[i * this.itemSize]; } getY(i) { return this.array[i * this.itemSize + 1]; } getZ(i) { return this.array[i * this.itemSize + 2]; }
  setX(i, v) { this.array[i * this.itemSize] = v; return this; } setY(i, v) { this.array[i * this.itemSize + 1] = v; return this; }
  setXY(i, x, y) { const o = i * this.itemSize; this.array[o] = x; this.array[o + 1] = y; return this; }
  setXYZ(i, x, y, z) { const o = i * this.itemSize; this.array[o] = x; this.array[o + 1] = y; this.array[o + 2] = z; return this; }
}
export class Float32BufferAttribute extends BufferAttribute { constructor(array, itemSize) { super(new Float32Array(array), itemSize); } }
export class InstancedBufferAttribute extends BufferAttribute {}

const NORMALIZE = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
export class BufferGeometry {
  constructor() { this.isBufferGeometry = true; this.attributes = {}; this.index = null; this.groups = []; this.morphAttributes = {}; this.morphTargetsRelative = false; this.userData = {}; this.disposed = false; }
  setAttribute(n, a) { this.attributes[n] = a; return this; }
  getAttribute(n) { return this.attributes[n]; }
  setIndex(i) { this.index = Array.isArray(i) ? new BufferAttribute(new (i.some(v => v > 65535) ? Uint32Array : Uint16Array)(i), 1) : i; return this; }
  applyMatrix4(m) {
    const p = this.attributes.position, n = this.attributes.normal, e = m.elements;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); }
    if (n) for (let i = 0; i < n.count; i++) { const x = n.getX(i), y = n.getY(i), z = n.getZ(i); const [a, b, c] = NORMALIZE(e[0] * x + e[4] * y + e[8] * z, e[1] * x + e[5] * y + e[9] * z, e[2] * x + e[6] * y + e[10] * z); n.setXYZ(i, a, b, c); }
    return this;
  }
  translate(x, y, z) { return this.applyMatrix4(new Matrix4().makeTranslation(x, y, z)); }
  rotateX(a) { return this.applyMatrix4(new Matrix4().makeRotationX(a)); }
  rotateY(a) { return this.applyMatrix4(new Matrix4().makeRotationY(a)); }
  computeVertexNormals() {
    const p = this.attributes.position, idx = this.index, nrm = new Float32Array(p.count * 3), v = i => [p.getX(i), p.getY(i), p.getZ(i)];
    const tri = (a, b, c) => {
      const A = v(a), B = v(b), C = v(c), ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], wx = C[0] - A[0], wy = C[1] - A[1], wz = C[2] - A[2];
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      for (const i of [a, b, c]) { nrm[i * 3] += nx; nrm[i * 3 + 1] += ny; nrm[i * 3 + 2] += nz; }
    };
    if (idx) for (let i = 0; i < idx.count; i += 3) tri(idx.array[i], idx.array[i + 1], idx.array[i + 2]); else for (let i = 0; i < p.count; i += 3) tri(i, i + 1, i + 2);
    for (let i = 0; i < p.count; i++) { const [a, b, c] = NORMALIZE(nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]); nrm[i * 3] = a; nrm[i * 3 + 1] = b; nrm[i * 3 + 2] = c; }
    this.attributes.normal = new BufferAttribute(nrm, 3);
  }
  toNonIndexed() {
    if (!this.index) return this;
    const g = new BufferGeometry(), ia = this.index.array;
    for (const [name, a] of Object.entries(this.attributes)) {
      const out = new a.array.constructor(ia.length * a.itemSize);
      for (let i = 0; i < ia.length; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.array[ia[i] * a.itemSize + k];
      g.attributes[name] = new BufferAttribute(out, a.itemSize);
    }
    return g;
  }
  dispose() { this.disposed = true; }
}

const finish = (g, pos, nor, uv, idx) => {
  g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  if (idx) g.setIndex(idx); return g;
};
export class BoxGeometry extends BufferGeometry {
  constructor(width = 1, height = 1, depth = 1) {
    super(); const pos = [], nor = [], uv = [], idx = []; let nv = 0;
    const plane = (u, v, w, udir, vdir, wd, hd, dd) => {
      const wh = wd / 2, hh = hd / 2, dh = dd / 2;
      for (let iy = 0; iy <= 1; iy++) for (let ix = 0; ix <= 1; ix++) {
        const vec = { x: 0, y: 0, z: 0 }; vec[u] = (ix * wd - wh) * udir; vec[v] = (iy * hd - hh) * vdir; vec[w] = dh; pos.push(vec.x, vec.y, vec.z);
        const nn = { x: 0, y: 0, z: 0 }; nn[w] = dd > 0 ? 1 : -1; nor.push(nn.x, nn.y, nn.z); uv.push(ix, 1 - iy);
      }
      const a = nv, b = nv + 2, c = nv + 3, d = nv + 1; idx.push(a, b, d, b, c, d); nv += 4;
    };
    plane('z', 'y', 'x', -1, -1, depth, height, width); plane('z', 'y', 'x', 1, -1, depth, height, -width);
    plane('x', 'z', 'y', 1, 1, width, depth, height); plane('x', 'z', 'y', 1, -1, width, depth, -height);
    plane('x', 'y', 'z', 1, -1, width, height, depth); plane('x', 'y', 'z', -1, -1, width, height, -depth);
    finish(this, pos, nor, uv, idx);
  }
}
export class PlaneGeometry extends BufferGeometry {
  constructor(width = 1, height = 1) {
    super(); const wh = width / 2, hh = height / 2, pos = [], nor = [], uv = [];
    for (let iy = 0; iy <= 1; iy++) for (let ix = 0; ix <= 1; ix++) { pos.push(ix * width - wh, -(iy * height - hh), 0); nor.push(0, 0, 1); uv.push(ix, 1 - iy); }
    finish(this, pos, nor, uv, [0, 2, 1, 2, 3, 1]);
  }
}
export class CircleGeometry extends BufferGeometry {
  constructor(radius = 1, segments = 8) {
    super(); const pos = [0, 0, 0], nor = [0, 0, 1], uv = [0.5, 0.5], idx = [];
    for (let s = 0; s <= segments; s++) { const a = s / segments * Math.PI * 2; pos.push(radius * Math.cos(a), radius * Math.sin(a), 0); nor.push(0, 0, 1); uv.push((Math.cos(a) + 1) / 2, (Math.sin(a) + 1) / 2); }
    for (let i = 1; i <= segments; i++) idx.push(i, i + 1, 0);
    finish(this, pos, nor, uv, idx);
  }
}
export class RingGeometry extends BufferGeometry {
  constructor(inner = 0.5, outer = 1, thetaSegments = 32, phiSegments = 1) {
    super(); const pos = [], nor = [], uv = [], idx = []; let r = inner; const step = (outer - inner) / phiSegments;
    for (let j = 0; j <= phiSegments; j++) { for (let i = 0; i <= thetaSegments; i++) { const a = i / thetaSegments * Math.PI * 2; pos.push(r * Math.cos(a), r * Math.sin(a), 0); nor.push(0, 0, 1); uv.push((pos[pos.length - 3] / outer + 1) / 2, (pos[pos.length - 2] / outer + 1) / 2); } r += step; }
    for (let j = 0; j < phiSegments; j++) { const tl = j * (thetaSegments + 1); for (let i = 0; i < thetaSegments; i++) { const a = i + tl, b = a + thetaSegments + 1, c = b + 1, d = a + 1; idx.push(a, b, d, b, c, d); } }
    finish(this, pos, nor, uv, idx);
  }
}
export class CylinderGeometry extends BufferGeometry {
  constructor(rt = 1, rb = 1, height = 1, radialSegments = 8, heightSegments = 1, openEnded = false) {
    super(); const pos = [], nor = [], uv = [], idx = [], grid = [], hh = height / 2; let n = 0;
    const slope = (rb - rt) / height;
    for (let y = 0; y <= heightSegments; y++) {
      const row = [], v = y / heightSegments, r = v * (rb - rt) + rt;
      for (let x = 0; x <= radialSegments; x++) { const u = x / radialSegments, th = u * Math.PI * 2, s = Math.sin(th), c = Math.cos(th); pos.push(r * s, -v * height + hh, r * c); const nn = NORMALIZE(s, slope, c); nor.push(...nn); uv.push(u, 1 - v); row.push(n++); }
      grid.push(row);
    }
    for (let x = 0; x < radialSegments; x++) for (let y = 0; y < heightSegments; y++) {
      const a = grid[y][x], b = grid[y + 1][x], c = grid[y + 1][x + 1], d = grid[y][x + 1];
      if (rt > 0 || y !== 0) idx.push(a, b, d); if (rb > 0 || y !== heightSegments - 1) idx.push(b, c, d);
    }
    if (!openEnded) for (const top of [true, false]) {
      const rad = top ? rt : rb, sign = top ? 1 : -1, center = n; if (rad <= 0) continue;
      pos.push(0, hh * sign, 0); nor.push(0, sign, 0); uv.push(0.5, 0.5); n++;
      const first = n;
      for (let x = 0; x <= radialSegments; x++) { const th = x / radialSegments * Math.PI * 2; pos.push(rad * Math.sin(th), hh * sign, rad * Math.cos(th)); nor.push(0, sign, 0); uv.push(Math.cos(th) * 0.5 + 0.5, Math.sin(th) * 0.5 * sign + 0.5); n++; }
      for (let x = 0; x < radialSegments; x++) { const i = first + x; if (top) idx.push(i, i + 1, center); else idx.push(i + 1, i, center); }
    }
    finish(this, pos, nor, uv, idx);
  }
}
export class SphereGeometry extends BufferGeometry {
  constructor(radius = 1, ws = 32, hs = 16) {
    super(); const pos = [], nor = [], uv = [], idx = [], grid = []; let n = 0; ws = Math.max(3, Math.floor(ws)); hs = Math.max(2, Math.floor(hs));
    for (let iy = 0; iy <= hs; iy++) { const row = [], v = iy / hs; for (let ix = 0; ix <= ws; ix++) { const u = ix / ws; const x = -radius * Math.cos(u * Math.PI * 2) * Math.sin(v * Math.PI), y = radius * Math.cos(v * Math.PI), z = radius * Math.sin(u * Math.PI * 2) * Math.sin(v * Math.PI); pos.push(x, y, z); nor.push(...NORMALIZE(x, y, z)); uv.push(u, 1 - v); row.push(n++); } grid.push(row); }
    for (let iy = 0; iy < hs; iy++) for (let ix = 0; ix < ws; ix++) { const a = grid[iy][ix + 1], b = grid[iy][ix], c = grid[iy + 1][ix], d = grid[iy + 1][ix + 1]; if (iy !== 0) idx.push(a, b, d); if (iy !== hs - 1) idx.push(b, c, d); }
    finish(this, pos, nor, uv, idx);
  }
}
export class IcosahedronGeometry extends BufferGeometry {
  constructor(radius = 1, detail = 0) {
    super(); const t = (1 + Math.sqrt(5)) / 2;
    let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => NORMALIZE(...v));
    let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    for (let d = 0; d < detail; d++) {
      const nf = [], mid = (a, b) => { V.push(NORMALIZE((V[a][0] + V[b][0]) / 2, (V[a][1] + V[b][1]) / 2, (V[a][2] + V[b][2]) / 2)); return V.length - 1; };
      for (const [a, b, c] of F) { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); nf.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); } F = nf;
    }
    const pos = [], nor = [], uv = [];
    for (const f of F) for (const i of f) { pos.push(V[i][0] * radius, V[i][1] * radius, V[i][2] * radius); nor.push(...V[i]); uv.push(0, 0); }
    finish(this, pos, nor, uv, null);
  }
}
export class TorusGeometry extends BufferGeometry {
  constructor(radius = 1, tube = 0.4, radialSegments = 12, tubularSegments = 48) {
    super(); const pos = [], nor = [], uv = [], idx = [];
    for (let j = 0; j <= radialSegments; j++) for (let i = 0; i <= tubularSegments; i++) {
      const u = i / tubularSegments * Math.PI * 2, v = j / radialSegments * Math.PI * 2, x = (radius + tube * Math.cos(v)) * Math.cos(u), y = (radius + tube * Math.cos(v)) * Math.sin(u), z = tube * Math.sin(v);
      pos.push(x, y, z); nor.push(...NORMALIZE(x - radius * Math.cos(u), y - radius * Math.sin(u), z)); uv.push(i / tubularSegments, j / radialSegments);
    }
    for (let j = 1; j <= radialSegments; j++) for (let i = 1; i <= tubularSegments; i++) { const a = (tubularSegments + 1) * j + i - 1, b = (tubularSegments + 1) * (j - 1) + i - 1, c = (tubularSegments + 1) * (j - 1) + i, d = (tubularSegments + 1) * j + i; idx.push(a, b, d, b, c, d); }
    finish(this, pos, nor, uv, idx);
  }
}

// formes 2D, triangulation (découpage d'oreilles), extrusion
export class Path {
  constructor() { this.pts = []; this.isPath = true; }
  moveTo(x, y) { this.pts = [new Vector2(x, y)]; return this; }
  lineTo(x, y) { this.pts.push(new Vector2(x, y)); return this; }
  extractPoints() { return { shape: this.pts, holes: [] }; }
}
export class Shape extends Path {
  constructor() { super(); this.holes = []; }
  extractPoints() { return { shape: this.pts.slice(), holes: this.holes.map(h => h.pts.slice()) }; }
}
const area2 = p => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i].x * q.y - q.x * p[i].y; } return a; };
function earClip(p) {
  const idx = p.map((_, i) => i), tris = []; let guard = 0;
  const inTri = (q, a, b, c) => { const s = (u, v, w) => (u.x - w.x) * (v.y - w.y) - (v.x - w.x) * (u.y - w.y), d1 = s(q, a, b), d2 = s(q, b, c), d3 = s(q, c, a); return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)); };
  while (idx.length > 3 && guard++ < 20000) {
    let cut = false;
    for (let i = 0; i < idx.length; i++) {
      const a = idx[(i + idx.length - 1) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length], A = p[a], B = p[b], C = p[c];
      if ((B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x) <= 1e-12) continue;
      let ok = true; for (const j of idx) { if (j === a || j === b || j === c) continue; if (inTri(p[j], A, B, C)) { ok = false; break; } }
      if (!ok) continue; tris.push([a, b, c]); idx.splice(i, 1); cut = true; break;
    }
    if (!cut) { for (let i = 1; i < idx.length - 1; i++) tris.push([idx[0], idx[i], idx[i + 1]]); return tris; }
  }
  if (idx.length === 3) tris.push([idx[0], idx[1], idx[2]]);
  return tris;
}
export class ShapeGeometry extends BufferGeometry {
  constructor(shape) {
    super(); let p = shape.extractPoints().shape.slice(); if (area2(p) < 0) p.reverse();
    const pos = [], nor = [], uv = [], idx = [];
    for (const q of p) { pos.push(q.x, q.y, 0); nor.push(0, 0, 1); uv.push(q.x, q.y); }
    for (const t of earClip(p)) idx.push(...t);
    finish(this, pos, nor, uv, idx);
  }
}
export class ExtrudeGeometry extends BufferGeometry {
  constructor(shapes, options = {}) {
    super(); const depth = options.depth === undefined ? 1 : options.depth, pos = [], nor = [], uv = [];
    for (const sh of Array.isArray(shapes) ? shapes : [shapes]) {
      const { shape, holes } = sh.extractPoints(); let p = shape.slice(); if (area2(p) < 0) p.reverse();
      const walls = (ring, flip) => {
        for (let i = 0; i < ring.length; i++) {
          const a = ring[i], b = ring[(i + 1) % ring.length], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, n = [dy / l, -dx / l, 0];
          const quad = [[a.x, a.y, 0], [b.x, b.y, 0], [b.x, b.y, depth], [a.x, a.y, depth]];
          const useX = Math.abs(a.y - b.y) < Math.abs(a.x - b.x);                 // même règle que WorldUVGenerator de three.js
          const U = quad.map(v => [useX ? v[0] : v[1], 1 - v[2]]);
          for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...quad[k]); nor.push(...n); uv.push(...U[k]); }
        }
      };
      walls(p); for (const h of holes) { const hp = h.slice(); if (area2(hp) > 0) hp.reverse(); walls(hp); }
      for (const t of earClip(p)) {
        for (const k of t) { pos.push(p[k].x, p[k].y, depth); nor.push(0, 0, 1); uv.push(p[k].x, p[k].y); }
        for (const k of [t[0], t[2], t[1]]) { pos.push(p[k].x, p[k].y, 0); nor.push(0, 0, -1); uv.push(p[k].x, p[k].y); }
      }
    }
    finish(this, pos, nor, uv, null);
  }
}

// ------------------------------------------------------------------ matériaux, textures
let _mid = 0;
const COMMON = ['name', 'color', 'map', 'side', 'transparent', 'opacity', 'fog', 'depthTest', 'depthWrite', 'alphaTest', 'blending', 'vertexColors', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'toneMapped', 'visible'];
const PROPS = {
  MeshBasicMaterial: COMMON.concat(['wireframe', 'lightMap', 'envMap']),
  MeshStandardMaterial: COMMON.concat(['emissive', 'emissiveMap', 'emissiveIntensity', 'roughness', 'metalness', 'flatShading', 'normalMap', 'envMap', 'aoMap']),
  PointsMaterial: ['color', 'map', 'size', 'sizeAttenuation', 'transparent', 'opacity', 'fog', 'depthWrite', 'depthTest', 'blending', 'vertexColors', 'toneMapped'],
  SpriteMaterial: ['color', 'map', 'rotation', 'sizeAttenuation', 'transparent', 'opacity', 'fog', 'depthWrite', 'depthTest', 'blending', 'toneMapped']
};
class Material {
  constructor(kind, p = {}) {
    this.isMaterial = true; this.kind = kind; this.id = ++_mid; this.side = FrontSide; this.transparent = false; this.opacity = 1; this.vertexColors = false; this.fog = true;
    this.depthTest = true; this.depthWrite = true; this.alphaTest = 0; this.blending = NormalBlending; this.polygonOffset = false; this.polygonOffsetFactor = 0; this.polygonOffsetUnits = 0;
    this.toneMapped = true; this.map = null; this.color = new Color(1, 1, 1); this.visible = true; this.version = 0;
    if (kind === 'MeshStandardMaterial') { this.emissive = new Color(0, 0, 0); this.emissiveMap = null; this.emissiveIntensity = 1; this.roughness = 1; this.metalness = 0; this.flatShading = false; }
    for (const [k, v] of Object.entries(p)) {
      if (v === undefined) continue;
      if (!PROPS[kind].includes(k)) { console.warn(`THREE.${kind}: '${k}' is not a property of this material.`); continue; }
      if (this[k] && this[k].isColor) this[k].set(v); else this[k] = v;
    }
  }
  set needsUpdate(v) { if (v) this.version++; }
  dispose() { this.disposed = true; }
}
export class MeshBasicMaterial extends Material { constructor(p) { super('MeshBasicMaterial', p); } }
export class MeshStandardMaterial extends Material { constructor(p) { super('MeshStandardMaterial', p); } }
export class PointsMaterial extends Material { constructor(p) { super('PointsMaterial', p); this.size = this.size === undefined ? 1 : this.size; } }
export class SpriteMaterial extends Material { constructor(p) { super('SpriteMaterial', p); } }
export class Texture {
  constructor(image) { this.isTexture = true; this.image = image; this.repeat = new Vector2(1, 1); this.offset = new Vector2(0, 0); this.wrapS = ClampToEdgeWrapping; this.wrapT = ClampToEdgeWrapping; this.anisotropy = 1; this.colorSpace = LinearSRGBColorSpace; this.version = 0; }
  set needsUpdate(v) { if (v) this.version++; }
  dispose() { this.disposed = true; }
}
export class CanvasTexture extends Texture { constructor(canvas) { super(canvas); this.needsUpdate = true; } }

// ------------------------------------------------------------------ « rendu »
export class WebGLRenderer {
  constructor(params = {}) {
    if (globalThis.__NO_GL) throw new Error('Error creating WebGL context.');
    this.domElement = params.canvas || document.createElement('canvas');
    this.shadowMap = { enabled: false, type: 1, autoUpdate: true, needsUpdate: false };
    this.toneMapping = 0; this.toneMappingExposure = 1; this.outputColorSpace = SRGBColorSpace;
    this.info = { render: { calls: 0, triangles: 0, frame: 0 } }; this._pr = 1; this._w = 300; this._h = 150; this._warned = new Set();
  }
  setPixelRatio(v) { this._pr = v; }
  getPixelRatio() { return this._pr; }
  setSize(w, h, updateStyle = true) {
    this._w = w; this._h = h; const c = this.domElement; c.width = Math.floor(w * this._pr); c.height = Math.floor(h * this._pr);
    if (updateStyle) { c.style.width = w + 'px'; c.style.height = h + 'px'; }
  }
  render(scene, camera) {
    scene.updateMatrixWorld(); if (!camera.parent) camera.updateMatrixWorld();
    let calls = 0, tris = 0;
    const visit = o => {
      if (!o.visible) return;
      if ((o.isMesh || o.isPoints) && o.geometry) {
        calls++; const g = o.geometry, m = o.material;
        if (o.isMesh) { const n = g.index ? g.index.count : (g.attributes.position ? g.attributes.position.count : 0); tris += (o.isInstancedMesh ? o.count : 1) * n / 3; }
        if (!this._warned.has(o)) {
          this._warned.add(o);
          if (!g.attributes.position) console.error('stub: géométrie sans position');
          if (m.vertexColors && !g.attributes.color) console.error('stub: matériau vertexColors sans attribut color (rendu noir dans three.js)');
          if (m.map && !g.attributes.uv) console.error('stub: matériau avec texture sur une géométrie sans uv');
          if (m.disposed || g.disposed) console.error('stub: objet rendu avec une géométrie ou un matériau déjà libéré (dispose)');
        }
      } else if (o.isSprite) calls++;
      for (const c of o.children) visit(c);
    };
    visit(scene);
    this.info.render = { calls, triangles: tris, frame: this.info.render.frame + 1 };
    if (globalThis.__SOFT) softRender(this, scene, camera);
  }
}

// ---- petit rasterizer logiciel (tampon de profondeur, textures canvas, brouillard) : contrôle visuel des tests ----
const LUT = new Uint8Array(4096); for (let i = 0; i < 4096; i++) LUT[i] = Math.round(Math.max(0, Math.min(1, linearToSRGB(i / 4095))) * 255);
const S2L = new Float32Array(256); for (let i = 0; i < 256; i++) S2L[i] = sRGBToLinear(i / 255);
const toS = v => LUT[(Math.max(0, Math.min(1, v)) * 4095) | 0];
function texData(t) {
  if (t._d) return t._d; const im = t.image; if (!im || !im.getContext) return null;
  const d = im.getContext('2d').getImageData(0, 0, im.width, im.height); return (t._d = { w: im.width, h: im.height, a: d.data });
}
function softRender(R, scene, camera) {
  const cv = R.domElement, RW = Math.min(cv.width, 960), RH = Math.max(2, Math.round(RW / camera.aspect));
  const off = softRender.off || (softRender.off = document.createElement('canvas')); off.width = RW; off.height = RH;
  const octx = off.getContext('2d'), img = octx.createImageData(RW, RH), px = img.data, zb = new Float32Array(RW * RH).fill(1e9);
  const bg = scene.background && scene.background.isColor ? scene.background : new Color(0x8ec5ff);
  for (let i = 0; i < RW * RH; i++) { px[i * 4] = toS(bg.r); px[i * 4 + 1] = toS(bg.g); px[i * 4 + 2] = toS(bg.b); px[i * 4 + 3] = 255; }
  const vp = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), cam = camera.matrixWorld.elements, cpos = [cam[12], cam[13], cam[14]];
  let sun = null; scene.traverse(o => { if (o.isDirectionalLight && !sun) sun = o; });
  const L = sun ? NORMALIZE(sun.position.x - sun.target.position.x, sun.position.y - sun.target.position.y, sun.position.z - sun.target.position.z) : [0.4, 0.8, 0.3];
  const hemi = (() => { let h = null; scene.traverse(o => { if (o.isHemisphereLight && !h) h = o; }); return h; })();
  const amb = hemi ? Math.min(0.85, 0.25 + hemi.intensity * 0.6) : 0.5, sunK = sun ? Math.min(1, sun.intensity / 2.2) : 0.5;
  const fog = scene.fog, focal = RH / (2 * Math.tan(camera.fov * Math.PI / 360));
  const items = [], sprites = [];
  const walk = o => { if (!o.visible) return; if (o.isMesh) items.push(o); else if (o.isSprite) sprites.push(o); for (const c of o.children) walk(c); };
  walk(scene);
  const dist = o => Math.hypot(o.matrixWorld.elements[12] - cpos[0], o.matrixWorld.elements[13] - cpos[1], o.matrixWorld.elements[14] - cpos[2]);
  items.sort((a, b) => (a.renderOrder - b.renderOrder) || ((a.material.transparent ? 1 : 0) - (b.material.transparent ? 1 : 0)) || (a.material.transparent ? dist(b) - dist(a) : 0));

  function raster(A, B, C, mat, flat, tex) {
    const minx = Math.max(0, Math.floor(Math.min(A.sx, B.sx, C.sx))), maxx = Math.min(RW - 1, Math.ceil(Math.max(A.sx, B.sx, C.sx)));
    const miny = Math.max(0, Math.floor(Math.min(A.sy, B.sy, C.sy))), maxy = Math.min(RH - 1, Math.ceil(Math.max(A.sy, B.sy, C.sy)));
    const det = (B.sy - C.sy) * (A.sx - C.sx) + (C.sx - B.sx) * (A.sy - C.sy); if (Math.abs(det) < 1e-9) return;
    const tw = mat.transparent || mat.alphaTest > 0, add = mat.blending === AdditiveBlending, dt = mat.depthTest !== false, dw = mat.depthWrite !== false && !add;
    const off = (mat.polygonOffsetUnits || 0) + (mat.polygonOffsetFactor || 0) * 0.5;
    for (let y = miny; y <= maxy; y++) for (let x = minx; x <= maxx; x++) {
      const X = x + 0.5, Y = y + 0.5, l0 = ((B.sy - C.sy) * (X - C.sx) + (C.sx - B.sx) * (Y - C.sy)) / det, l1 = ((C.sy - A.sy) * (X - C.sx) + (A.sx - C.sx) * (Y - C.sy)) / det, l2 = 1 - l0 - l1;
      if (l0 < -1e-6 || l1 < -1e-6 || l2 < -1e-6) continue;
      const iw = l0 * A.iw + l1 * B.iw + l2 * C.iw, depth = 1 / iw, zz = depth + off * (0.012 + depth * 0.0004), i = y * RW + x;
      if (dt && zz >= zb[i]) continue;
      let r = flat[0], g = flat[1], b = flat[2], a = mat.opacity;
      if (A.r !== undefined) { r *= l0 * A.r + l1 * B.r + l2 * C.r; g *= l0 * A.g + l1 * B.g + l2 * C.g; b *= l0 * A.b + l1 * B.b + l2 * C.b; }
      if (tex) {
        let u = (l0 * A.uw + l1 * B.uw + l2 * C.uw) * depth, v = (l0 * A.vw + l1 * B.vw + l2 * C.vw) * depth;
        u = u * tex.t.repeat.x + tex.t.offset.x; v = v * tex.t.repeat.y + tex.t.offset.y;
        if (tex.t.wrapS === RepeatWrapping) u -= Math.floor(u); else u = Math.max(0, Math.min(0.9999, u));
        if (tex.t.wrapT === RepeatWrapping) v -= Math.floor(v); else v = Math.max(0, Math.min(0.9999, v));
        const tx = (u * tex.w) | 0, ty = ((1 - v) * tex.h) | 0, o = (Math.min(tex.h - 1, ty) * tex.w + tx) * 4;
        r *= S2L[tex.a[o]]; g *= S2L[tex.a[o + 1]]; b *= S2L[tex.a[o + 2]]; a *= tex.a[o + 3] / 255;
      }
      if (mat.alphaTest > 0 && a < mat.alphaTest) continue;
      if (fog && mat.fog !== false) { const f = Math.max(0, Math.min(1, (depth - fog.near) / (fog.far - fog.near))); r += (fog.color.r - r) * f; g += (fog.color.g - g) * f; b += (fog.color.b - b) * f; }
      const o4 = i * 4;
      if (add) { px[o4] = Math.min(255, px[o4] + toS(r) * a); px[o4 + 1] = Math.min(255, px[o4 + 1] + toS(g) * a); px[o4 + 2] = Math.min(255, px[o4 + 2] + toS(b) * a); }
      else if (tw && a < 0.999) { px[o4] += (toS(r) - px[o4]) * a; px[o4 + 1] += (toS(g) - px[o4 + 1]) * a; px[o4 + 2] += (toS(b) - px[o4 + 2]) * a; }
      else { px[o4] = toS(r); px[o4 + 1] = toS(g); px[o4 + 2] = toS(b); }
      if (dw) zb[i] = zz;
    }
  }

  for (const mesh of items) {
    const mat = mesh.material, g = mesh.geometry, P = g.attributes.position, U = g.attributes.uv, Cc = mat.vertexColors ? g.attributes.color : null; if (!P) continue;
    const idx = g.index ? g.index.array : null, nTri = (idx ? idx.length : P.count) / 3, inst = mesh.isInstancedMesh ? mesh.count : 1;
    const tex = mat.map ? (texData(mat.map) ? { ...texData(mat.map), t: mat.map } : null) : null, basic = mat.kind === 'MeshBasicMaterial';
    for (let k = 0; k < inst; k++) {
      let M = mesh.matrixWorld;
      if (mesh.isInstancedMesh) {
        const im = new Matrix4(); im.elements = Array.from(mesh.instanceMatrix.array.subarray(k * 16, k * 16 + 16)); M = new Matrix4().multiplyMatrices(mesh.matrixWorld, im);
        if (Math.hypot(M.elements[12] - cpos[0], M.elements[13] - cpos[1], M.elements[14] - cpos[2]) > 320) continue;
      }
      const MVP = new Matrix4().multiplyMatrices(vp, M).elements, me = M.elements, cache = new Map();
      const vert = i => {
        let v = cache.get(i); if (v) return v; const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
        v = { x: MVP[0] * x + MVP[4] * y + MVP[8] * z + MVP[12], y: MVP[1] * x + MVP[5] * y + MVP[9] * z + MVP[13], z: MVP[2] * x + MVP[6] * y + MVP[10] * z + MVP[14], w: MVP[3] * x + MVP[7] * y + MVP[11] * z + MVP[15],
          wx: me[0] * x + me[4] * y + me[8] * z + me[12], wy: me[1] * x + me[5] * y + me[9] * z + me[13], wz: me[2] * x + me[6] * y + me[10] * z + me[14], u: U ? U.getX(i) : 0, v: U ? U.getY(i) : 0 };
        if (Cc) { v.r = Cc.getX(i); v.g = Cc.getY(i); v.b = Cc.getZ(i); } else if (mesh.instanceColor) { v.r = mesh.instanceColor.array[k * 3]; v.g = mesh.instanceColor.array[k * 3 + 1]; v.b = mesh.instanceColor.array[k * 3 + 2]; }
        cache.set(i, v); return v;
      };
      for (let t = 0; t < nTri; t++) {
        const a = vert(idx ? idx[t * 3] : t * 3), b = vert(idx ? idx[t * 3 + 1] : t * 3 + 1), c = vert(idx ? idx[t * 3 + 2] : t * 3 + 2);
        if ((a.x > a.w && b.x > b.w && c.x > c.w) || (a.x < -a.w && b.x < -b.w && c.x < -c.w) || (a.y > a.w && b.y > b.w && c.y > c.w) || (a.y < -a.w && b.y < -b.w && c.y < -c.w) || (a.z < -a.w && b.z < -b.w && c.z < -c.w)) continue;
        // découpe contre le plan proche (z >= -w)
        let poly = [a, b, c]; const inside = p => p.z + p.w >= 0;
        if (!(inside(a) && inside(b) && inside(c))) {
          const out = [];
          for (let i = 0; i < poly.length; i++) {
            const p = poly[i], q = poly[(i + 1) % poly.length], ip = inside(p), iq = inside(q);
            if (ip) out.push(p);
            if (ip !== iq) {
              const dp = p.z + p.w, dq = q.z + q.w, s = dp / (dp - dq), m = {}; for (const key of Object.keys(p)) m[key] = p[key] + (q[key] - p[key]) * s; out.push(m);
            }
          }
          poly = out; if (poly.length < 3) continue;
        }
        const S = poly.map(p => ({ sx: (p.x / p.w * 0.5 + 0.5) * RW, sy: (1 - (p.y / p.w * 0.5 + 0.5)) * RH, iw: 1 / p.w, uw: p.u / p.w, vw: p.v / p.w, r: p.r, g: p.g, b: p.b }));
        const area = (S[1].sx - S[0].sx) * (S[2].sy - S[0].sy) - (S[2].sx - S[0].sx) * (S[1].sy - S[0].sy), front = area < 0;
        if (mat.side === FrontSide && !front) continue; if (mat.side === BackSide && front) continue;
        // éclairage plat (normale géométrique monde)
        let sh = 1;
        if (!basic) {
          const ux = b.wx - a.wx, uy = b.wy - a.wy, uz = b.wz - a.wz, vx = c.wx - a.wx, vy = c.wy - a.wy, vz = c.wz - a.wz;
          let n = NORMALIZE(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx); if (!front) n = [-n[0], -n[1], -n[2]];
          sh = amb + sunK * Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) * 0.9;
        }
        const em = mat.emissive ? [mat.emissive.r, mat.emissive.g, mat.emissive.b] : [0, 0, 0];
        const flat = [mat.color.r * sh + em[0], mat.color.g * sh + em[1], mat.color.b * sh + em[2]];
        for (let i = 1; i < S.length - 1; i++) raster(S[0], S[i], S[i + 1], mat, flat, tex);
      }
    }
  }
  for (const s of sprites) {   // étiquettes : rectangle face caméra
    const p = new Vector3(s.matrixWorld.elements[12], s.matrixWorld.elements[13], s.matrixWorld.elements[14]).applyMatrix4(camera.matrixWorldInverse); if (p.z > -0.5) continue;
    const d = -p.z, cx = (p.x * focal / d) + RW / 2, cy = RH / 2 - p.y * focal / d, w = s.scale.x * focal / d, h = s.scale.y * focal / d, t = s.material.map && texData(s.material.map);
    if (!t) continue;
    for (let y = Math.max(0, Math.floor(cy - h / 2)); y < Math.min(RH, cy + h / 2); y++) for (let x = Math.max(0, Math.floor(cx - w / 2)); x < Math.min(RW, cx + w / 2); x++) {
      const u = (x - (cx - w / 2)) / w, v = (y - (cy - h / 2)) / h, o = ((Math.min(t.h - 1, (v * t.h) | 0)) * t.w + Math.min(t.w - 1, (u * t.w) | 0)) * 4, a = t.a[o + 3] / 255, i = (y * RW + x) * 4;
      px[i] += (t.a[o] - px[i]) * a; px[i + 1] += (t.a[o + 1] - px[i + 1]) * a; px[i + 2] += (t.a[o + 2] - px[i + 2]) * a;
    }
  }
  octx.putImageData(img, 0, 0);
  const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = true; ctx.drawImage(off, 0, 0, cv.width, cv.height);
}

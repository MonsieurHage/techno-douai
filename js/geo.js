// ============================================================
//  Utilitaires géométriques (polygones, anneaux, boîte orientée)
// ============================================================

export function polyArea(p) {
  let a = 0;
  for (let i = 0, n = p.length; i < n; i++) { const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % n]; a += x1 * z2 - x2 * z1; }
  return a / 2;
}
export function centroid(p) {
  let x = 0, z = 0;
  for (const q of p) { x += q[0]; z += q[1]; }
  return [x / p.length, z / p.length];
}
export function bboxOf(p) {
  let a = 1e12, b = 1e12, c = -1e12, d = -1e12;
  for (const [x, z] of p) { if (x < a) a = x; if (x > c) c = x; if (z < b) b = z; if (z > d) d = z; }
  return [a, b, c, d];
}
export function pointInPoly(x, z, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}
export function closestOnSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  let t = l2 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  return [ax + dx * t, az + dz * t, t];
}
export function hash(n) {
  n = Math.imul(n ^ (n >>> 15), 2246822519);
  n = Math.imul(n ^ (n >>> 13), 3266489917);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export function rng(seed) {                // générateur pseudo-aléatoire reproductible (mulberry32)
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const same = (a, b) => Math.abs(a[0] - b[0]) < 0.05 && Math.abs(a[1] - b[1]) < 0.05;

// Assemble des segments (ways d'une relation OSM) en anneaux fermés.
export function assembleRings(segs) {
  const pool = segs.filter(s => s && s.length > 1).map(s => s.slice());
  const rings = [];
  while (pool.length) {
    let ring = pool.pop(), guard = 0;
    while (!same(ring[0], ring[ring.length - 1]) && guard++ < 10000) {
      let found = false;
      for (let i = 0; i < pool.length; i++) {
        const s = pool[i], head = ring[0], tail = ring[ring.length - 1];
        if (same(tail, s[0])) ring = ring.concat(s.slice(1));
        else if (same(tail, s[s.length - 1])) ring = ring.concat(s.slice(0, -1).reverse());
        else if (same(head, s[s.length - 1])) ring = s.slice(0, -1).concat(ring);
        else if (same(head, s[0])) ring = s.slice(1).reverse().concat(ring);
        else continue;
        pool.splice(i, 1); found = true; break;
      }
      if (!found) break;
    }
    if (ring.length > 3 && same(ring[0], ring[ring.length - 1])) rings.push(ring.slice(0, -1));
  }
  return rings;
}

// Boîte englobante orientée de surface minimale (alignée sur une arête du polygone).
// Renvoie { cx, cz, ang, hu, hv, area } : axe u = (cos ang, sin ang), axe v = (-sin ang, cos ang).
export function obb(poly) {
  const n = poly.length; if (n < 3) return null;
  const edges = [];
  for (let i = 0; i < n; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % n], l = Math.hypot(bx - ax, bz - az);
    if (l > 0.3) edges.push([Math.atan2(bz - az, bx - ax), l]);
  }
  edges.sort((a, b) => b[1] - a[1]);
  let best = null;
  for (const [ang] of edges.slice(0, 12)) {
    const c = Math.cos(ang), s = Math.sin(ang);
    let u0 = 1e12, u1 = -1e12, v0 = 1e12, v1 = -1e12;
    for (const [x, z] of poly) {
      const u = x * c + z * s, v = -x * s + z * c;
      if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v;
    }
    const area = (u1 - u0) * (v1 - v0);
    if (!best || area < best.area) {
      const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2;
      best = { cx: mu * c - mv * s, cz: mu * s + mv * c, ang, hu: (u1 - u0) / 2, hv: (v1 - v0) / 2, area };
    }
  }
  return best;
}

// Simulation de BufferGeometryUtils.mergeGeometries (three r160) : mêmes contrôles, mêmes échecs (null + console.error).
import { BufferGeometry, BufferAttribute } from 'three';

export function mergeGeometries(geometries, useGroups = false) {
  if (!geometries || !geometries.length) return null;
  const isIndexed = geometries[0].index !== null, used = new Set(Object.keys(geometries[0].attributes)), attrs = {};
  let offset = 0; const merged = new BufferGeometry(), idx = [];
  for (let i = 0; i < geometries.length; i++) {
    const g = geometries[i];
    if (isIndexed !== (g.index !== null)) { console.error('THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index ' + i + '. All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.'); return null; }
    let n = 0;
    for (const name in g.attributes) {
      if (!used.has(name)) { console.error('THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index ' + i + '. All geometries must have compatible attributes; make sure "' + name + '" attribute exists among all geometries, or in none of them.'); return null; }
      const a = g.attributes[name]; (attrs[name] = attrs[name] || []).push(a); n++;
    }
    if (n !== used.size) { console.error('THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index ' + i + '. Make sure all geometries have the same number of attributes.'); return null; }
    if (isIndexed) { for (const v of g.index.array) idx.push(v + offset); offset += g.attributes.position.count; }
  }
  for (const name of Object.keys(attrs)) {
    const list = attrs[name], size = list[0].itemSize, T = list[0].array.constructor;
    for (const a of list) if (a.itemSize !== size || a.array.constructor !== T) { console.error('THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize / array type must be the same across attributes.'); return null; }
    const total = list.reduce((s, a) => s + a.array.length, 0), arr = new T(total); let o = 0; for (const a of list) { arr.set(a.array, o); o += a.array.length; }
    merged.setAttribute(name, new BufferAttribute(arr, size));
  }
  if (isIndexed) merged.setIndex(idx);
  return merged;
}

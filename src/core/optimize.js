// Startup optimisation: merge every static mesh that shares a material into one mesh.
// Cuts ~3,800 draw calls down to a few hundred. Anything that moves or animates must be
// marked with `obj.userData.dynamic = true` (its whole subtree is left alone).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function mergeStatic(scene, keep = new Set()) {
  scene.updateMatrixWorld(true);
  const buckets = new Map(), victims = [];
  const visit = o => {
    if (o.userData && o.userData.dynamic) return;
    if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !keep.has(o) && !o.material.transparent && o.geometry.attributes.position) {
      const key = o.material.uuid + (o.castShadow ? 'c' : '') + (o.receiveShadow ? 'r' : '');
      if (!buckets.has(key)) buckets.set(key, { mat: o.material, cast: o.castShadow, recv: o.receiveShadow, list: [] });
      buckets.get(key).list.push(o);
    }
    for (const c of o.children) visit(c);
  };
  visit(scene);
  let merged = 0, before = 0;
  for (const b of buckets.values()) {
    if (b.list.length < 2) continue;
    const geos = [];
    for (const m of b.list) {
      let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      g.applyMatrix4(m.matrixWorld);
      for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      g.clearGroups(); geos.push(g);
    }
    const geo = mergeGeometries(geos, false); if (!geo) continue;
    const mesh = new THREE.Mesh(geo, b.mat); mesh.castShadow = b.cast; mesh.receiveShadow = b.recv; mesh.matrixAutoUpdate = false;
    scene.add(mesh); before += b.list.length; merged++;
    victims.push(...b.list);
  }
  for (const m of victims) m.parent && m.parent.remove(m);
  return { before, after: merged };
}

// Startup optimisation: merge every static mesh that shares a material into one mesh.
// Cuts ~3,800 draw calls down to a few hundred. Anything that moves or animates must be
// marked with `obj.userData.dynamic = true` (its whole subtree is left alone).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const VC = new Map();
const vcMat = (r, m, flat) => { const k = r.toFixed(2) + m.toFixed(2) + flat; if (!VC.has(k)) VC.set(k, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: r, metalness: m, flatShading: flat })); return VC.get(k); };
// A material is "plain" when it's only a colour: no textures, no glow, opaque, one-sided, and not
// marked userData.live (something that changes colour at runtime, like the TV screen).
const plainMat = M => M.isMeshStandardMaterial && !M.map && !M.emissiveMap && !M.normalMap && !M.alphaMap && M.emissive.getHex() === 0 && !M.transparent
  && M.side === THREE.FrontSide && !M.polygonOffset && !M.vertexColors && !(M.userData && M.userData.live);
const paint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); };

export function mergeStatic(scene, keep = new Set()) {
  scene.updateMatrixWorld(true);
  const buckets = new Map(), victims = [];
  const visit = o => {
    if (o.userData && o.userData.dynamic) return;
    if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !keep.has(o) && !o.material.transparent && o.geometry.attributes.position) {
      // plain coloured materials all go into a few vertex-coloured buckets (by shininess), whatever their
      // colour; textured / glowing / special materials keep a bucket each, as before
      const M = o.material, plain = plainMat(M);
      const key = (plain ? 'vc' + M.roughness.toFixed(2) + M.metalness.toFixed(2) + !!M.flatShading : M.uuid) + (o.castShadow ? 'c' : '') + (o.receiveShadow ? 'r' : '');
      if (!buckets.has(key)) buckets.set(key, { mat: plain ? vcMat(M.roughness, M.metalness, !!M.flatShading) : M, vc: plain, cast: o.castShadow, recv: o.receiveShadow, list: [] });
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
      if (b.vc) { g.deleteAttribute('uv'); paint(g, m.material.color); }
      else if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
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

/** Merge the static meshes INSIDE a dynamic group (per material, in the group's own space), so a group
 *  that only moves or hides as a whole (an upper floor, a roof) costs a handful of draw calls instead of
 *  hundreds. Nested `dynamic` subtrees inside it are left alone. Mark groups with userData.mergeInside. */
export function mergeInside(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), buckets = new Map(), victims = [];
  const visit = (o, top) => {
    if (!top && o.userData && o.userData.dynamic) return;
    if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.material.transparent && o.geometry.attributes.position) {
      const key = o.material.uuid + (o.castShadow ? 'c' : '') + (o.receiveShadow ? 'r' : '');
      if (!buckets.has(key)) buckets.set(key, { mat: o.material, cast: o.castShadow, recv: o.receiveShadow, list: [] });
      buckets.get(key).list.push(o);
    }
    for (const c of o.children) visit(c, false);
  };
  visit(root, true);
  let before = 0, after = 0; const m = new THREE.Matrix4();
  for (const b of buckets.values()) {
    if (b.list.length < 2) continue;
    const geos = b.list.map(o => { let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld));
      for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      g.clearGroups(); return g; });
    const geo = mergeGeometries(geos, false); if (!geo) continue;
    const mesh = new THREE.Mesh(geo, b.mat); mesh.castShadow = b.cast; mesh.receiveShadow = b.recv; root.add(mesh);
    before += b.list.length; after++; victims.push(...b.list);
  }
  for (const v of victims) v.parent && v.parent.remove(v);
  return { before, after };
}

/** Characters: bake the plain-coloured meshes directly under one group (a body, an arm, a leg) into
 *  ONE mesh with per-vertex colours, so a townsperson costs ~5 draw calls instead of ~25. The groups
 *  themselves stay, so walking/waving animation is untouched. */
export function bakeGroup(grp) {
  const list = grp.children.filter(o => o.isMesh && !o.isInstancedMesh && o.children.length === 0 && !Array.isArray(o.material) && o.material.isMeshStandardMaterial
    && !o.material.transparent && !o.material.map && !o.material.emissiveMap && o.material.emissive.getHex() === 0 && o.visible && !o.userData.keep);
  if (list.length < 2) return 0;
  // group by (roughness, metalness, flat) so shininess survives
  const sets = new Map();
  for (const o of list) { const k = o.material.roughness.toFixed(2) + o.material.metalness.toFixed(2) + !!o.material.flatShading; (sets.get(k) || sets.set(k, []).get(k)).push(o); }
  let saved = 0;
  for (const arr of sets.values()) {
    if (arr.length < 2) continue;
    const geos = arr.map(o => { o.updateMatrix(); let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrix);
      for (const n of Object.keys(g.attributes)) if (!['position', 'normal'].includes(n)) g.deleteAttribute(n);
      const c = o.material.color, cnt = g.attributes.position.count, col = new Float32Array(cnt * 3);
      for (let i = 0; i < cnt; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.clearGroups(); return g; });
    const geo = mergeGeometries(geos, false); if (!geo) continue;
    const m0 = arr[0].material, mesh = new THREE.Mesh(geo, vcMat(m0.roughness, m0.metalness, !!m0.flatShading));
    mesh.castShadow = arr.some(o => o.castShadow); mesh.receiveShadow = arr.some(o => o.receiveShadow);
    grp.add(mesh); for (const o of arr) grp.remove(o); saved += arr.length - 1;
  }
  return saved;
}

/** A box with six face materials is six draw calls even when faces share a material (TRIM, TRIM, CLAP…).
 *  Reorder its triangles so each distinct material is one contiguous group: same look, fewer calls. */
export function compactGroups(mesh) {
  const mats = mesh.material, g = mesh.geometry;
  if (!Array.isArray(mats) || !g.index || !g.groups.length) return 0;
  const uniq = [...new Set(g.groups.map(gr => mats[gr.materialIndex]))];
  if (uniq.length === g.groups.length) return 0;
  const src = g.index.array, out = [], groups = [];
  for (let u = 0; u < uniq.length; u++) {
    const start = out.length;
    for (const gr of g.groups) if (mats[gr.materialIndex] === uniq[u]) for (let i = gr.start; i < gr.start + gr.count; i++) out.push(src[i]);
    groups.push({ start, count: out.length - start, materialIndex: u });
  }
  const before = g.groups.length, ng = g.clone(); ng.setIndex(out); ng.clearGroups(); for (const gr of groups) ng.addGroup(gr.start, gr.count, gr.materialIndex);
  mesh.geometry = ng; mesh.material = uniq; return before - uniq.length;
}

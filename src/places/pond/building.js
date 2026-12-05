import * as THREE from 'three';
import { PI, R, V, deg } from '../../core/utils.js';
import { scene } from '../../core/engine.js';
import { SNOW, box, mesh, std } from '../../core/materials.js';
import { colliders, heightZones, iceZones, lightSpots } from '../../core/state.js';
import { addBulb } from '../../core/bulbs.js';
import { lamp } from '../../world/lamps.js';

/* ---- frozen pond + bridge ---- */
export const POND = { a: deg(306), r: 34, rx: 8.2, rz: 12.5 };  // rx (across, under the bridge) / rz (along the street): the ice ellipse
POND.x = Math.sin(POND.a) * POND.r; POND.z = Math.cos(POND.a) * POND.r; POND.rot = POND.a - PI / 2;
export let BRIDGE_TOP;
{
  const g = new THREE.Group(); POND.g = g; g.position.set(POND.x, 0, POND.z); g.rotation.y = POND.rot; scene.add(g); g.updateMatrixWorld(true);
  const ice = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({ color: 0x9fc0e8, roughness: .12, metalness: .35, emissive: 0x152a52, polygonOffset: true, polygonOffsetFactor: -4 }));
  ice.rotation.x = -PI / 2; ice.scale.set(POND.rx, POND.rz, 1); ice.position.y = .03; ice.receiveShadow = true; g.add(ice);
  const rimM = std(0x8b8f9c, { flat: true, r: 1 });
  for (let i = 0; i < 44; i++) { const a = i / 44 * PI * 2; const rr = new THREE.Mesh(new THREE.DodecahedronGeometry(R(.35, .7)), rimM); rr.position.set(Math.cos(a) * (POND.rx + .2), .1, Math.sin(a) * (POND.rz + .2)); rr.scale.y = .6; g.add(rr);
    const s = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6, 0, PI * 2, 0, PI / 2), SNOW); s.position.copy(rr.position).y += .15; s.scale.set(.5, .25, .5); g.add(s); }
  iceZones.push((x, z) => { const p = g.worldToLocal(new V(x, 0, z)); return (p.x / (POND.rx - .2)) ** 2 + (p.z / (POND.rz - .2)) ** 2 < 1; });
  const L = 15.5, arch = h => 1.45 * Math.cos(PI * h / L);
  const wood = std(0x6e4a32, { r: .85 }), rail = std(0xf2ede4);
  for (let i = 0; i < 24; i++) { const x = -L / 2 + (i + .5) * L / 24, y = arch(x); const pl = box(L / 24 - .03, .1, 2.4, wood, x, y, 0, g); pl.rotation.z = Math.atan(-1.45 * PI / L * Math.sin(PI * x / L)); }
  for (let i = 0; i < 24; i++) { const x = -L / 2 + (i + .5) * L / 24; box(L / 24 - .03, .05, 2.3, SNOW, x, arch(x) + .07, 0, g, false).rotation.z = Math.atan(-1.45 * PI / L * Math.sin(PI * x / L)); }
  for (const s of [-1, 1]) {
    const pts = []; for (let i = 0; i <= 8; i++) { const x = -L / 2 + i * L / 8; pts.push(new V(x, arch(x), s * 1.15)); box(.14, 1.05, .14, rail, x, arch(x) + .5, s * 1.15, g); }
    const top = new THREE.CatmullRomCurve3(pts.map(p => p.clone().setY(p.y + 1.0)));
    mesh(new THREE.TubeGeometry(top, 40, .06, 6, false), rail, 0, 0, 0, g, false);
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.clone().setY(p.y + 1.07))), 40, .05, 6, false), SNOW, 0, 0, 0, g, false);
    for (let i = 0; i <= 60; i++) { const p = top.getPoint(i / 60).add(new V(0, .08, 0)); g.localToWorld(p); addBulb(p, 'warm', { s: .8 }); }
    const c = g.localToWorld(new V(0, 0, s * 1.2)); colliders.push({ type: 'box', x: c.x, z: c.z, hw: L / 2, hd: .1, rot: POND.rot });
  }
  heightZones.push((x, z) => { const p = g.worldToLocal(new V(x, 0, z)); if (Math.abs(p.x) < L / 2 && Math.abs(p.z) < 1.2) return Math.max(0, arch(p.x)) + .05; return null; });
  BRIDGE_TOP = g.localToWorld(new V(0, arch(0), 0));
  lightSpots.push({ pos: g.localToWorld(new V(0, 2.8, 0)), color: 0xffd2a0, int: 14 });
  lamp(...(() => { const p = g.localToWorld(new V(-L / 2 - .7, 0, 2)); return [p.x, p.z]; })());
}


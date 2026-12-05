import * as THREE from 'three';
import { canvasTex, std } from '../core/materials.js';
import { PI, R, deg, rand } from '../core/utils.js';
import { scene } from '../core/engine.js';

/* ============================ GROUND ============================ */
export const snowTex = canvasTex(512, 512, (x, w, h) => {
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { const v = 220 + Math.floor(rand() * 35); x.fillStyle = `rgba(${v - 12},${v - 6},${v},${R(.15, .5)})`; const s = R(1, 5); x.fillRect(rand() * w, rand() * h, s, s); }
});
snowTex.wrapS = snowTex.wrapT = THREE.RepeatWrapping; snowTex.repeat.set(60, 60);
export const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.MeshStandardMaterial({ color: 0xe6ecfa, map: snowTex, roughness: .9 }));
ground.rotation.x = -PI / 2; ground.receiveShadow = true; scene.add(ground);

export const roadTex = snowTex.clone(); roadTex.repeat.set(30, 30); roadTex.needsUpdate = true;
export function flat(geo, color, y, po = 1) {
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, map: roadTex, roughness: .95, polygonOffset: true, polygonOffsetFactor: -po, polygonOffsetUnits: -po }));
  m.rotation.x = -PI / 2; m.position.y = y; m.receiveShadow = true; scene.add(m); return m;
}
export const ROAD = 0xaab2c9, WALK = 0xc8cee0, TRACK = 0x8d97b4;
flat(new THREE.RingGeometry(17, 22, 128), ROAD, 0.01, 1);
flat(new THREE.RingGeometry(18.4, 18.75, 128), TRACK, 0.015, 2);
flat(new THREE.RingGeometry(20.25, 20.6, 128), TRACK, 0.015, 2);
flat(new THREE.RingGeometry(15.4, 17, 128), WALK, 0.02, 2);
flat(new THREE.RingGeometry(22, 24.6, 128), WALK, 0.02, 2);
{ const g = new THREE.PlaneGeometry(7, 72); g.translate(0, -(22 + 36), 0); flat(g, ROAD, 0.012, 1); }      // main street (south, +z)
{ const g = new THREE.PlaneGeometry(1.6, 70); g.translate(4.3, -(23 + 35), 0); flat(g, WALK, 0.02, 2); const g2 = g.clone(); g2.translate(-8.6, 0, 0); flat(g2, WALK, 0.02, 2); }
{ const g = new THREE.PlaneGeometry(7, 60); g.translate(0, 22 + 30, 0); flat(g, ROAD, 0.012, 1); }         // north road
for (const a of [0, 90, 270]) { const g = new THREE.PlaneGeometry(2.4, 11.2); g.translate(0, -(4.3 + 5.6), 0); g.rotateZ(-deg(a)); flat(g, WALK, 0.025, 3); }
{ const g = new THREE.PlaneGeometry(2.4, 3); g.translate(0, 5.6, 0); flat(g, WALK, 0.025, 3); }
flat(new THREE.CircleGeometry(4.1, 40).translate(0, 10.5, 0), WALK, 0.026, 3);

// rolling snowy hills on the horizon
for (let i = 0; i < 16; i++) {
  const a = i / 16 * PI * 2 + R(-.1, .1), r = R(150, 220);
  const h = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), std(0xcdd6f0, { r: 1 }));
  h.scale.set(R(50, 90), R(14, 30), R(40, 70)); h.position.set(Math.sin(a) * r, -4, Math.cos(a) * r); scene.add(h);
}

/** Push back any horizon hill that would swallow these points (places built out past the square use this). */
export function clearHills(pts) {
  const HILL = std(0xcdd6f0, { r: 1 });
  for (const h of scene.children) if (h.isMesh && h.material === HILL) {
    const dir = new THREE.Vector3(h.position.x, 0, h.position.z).normalize();
    const hits = () => pts.some(p => ((p.x - h.position.x) / h.scale.x) ** 2 + ((p.y - h.position.y) / h.scale.y) ** 2 + ((p.z - h.position.z) / h.scale.z) ** 2 < 1.05);
    for (let i = 0; i < 40 && hits(); i++) h.position.addScaledVector(dir, 6);
  }
}

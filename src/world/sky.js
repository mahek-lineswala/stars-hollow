import * as THREE from 'three';
import { scene } from '../core/engine.js';
import { PI, R, V } from '../core/utils.js';
import { GLOWTEX } from '../core/materials.js';

/* ============================ SKY ============================ */
export const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color(0x050819) }, mid: { value: new THREE.Color(0x18214a) }, hor: { value: new THREE.Color(0x4a3f72) } },
  vertexShader: `varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top,mid,hor; varying vec3 vP; void main(){ float h=vP.y; vec3 c=mix(mid,top,smoothstep(.05,.7,h)); c=mix(hor,c,smoothstep(-.02,.22,h)); gl_FragColor=vec4(c,1.); }`
}));
sky.renderOrder = -10; scene.add(sky);
{ // stars
  const n = 1600, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const th = R(0, PI * 2), y = R(0.08, 1); const r = Math.sqrt(1 - y * y); pos.set([Math.cos(th) * r * 380, y * 380, Math.sin(th) * r * 380], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const st = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdfe6ff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: .85, depthWrite: false }));
  sky.add(st);
}
export const moonGroup = new THREE.Group(); sky.add(moonGroup);
{
  const dir = new V(-0.55, 0.42, -0.72).normalize().multiplyScalar(360);
  const m = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.55, 1.35), fog: false }));
  m.position.copy(dir); moonGroup.add(m);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOWTEX, color: 0x8ea0ff, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  halo.scale.setScalar(120); halo.position.copy(dir); moonGroup.add(halo);
}


sky.userData.dynamic = true; // follows the camera

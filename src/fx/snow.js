import * as THREE from 'three';
import { R, V, deg } from '../core/utils.js';
import { camera, renderer, scene } from '../core/engine.js';
import { G } from '../core/state.js';

/* ============================ SNOW ============================ */
export const SNOW_N = 2600, SNOW_BOX = new V(70, 32, 70);
export const snowPos = new Float32Array(SNOW_N * 3), snowSz = new Float32Array(SNOW_N), snowSpd = new Float32Array(SNOW_N);
for (let i = 0; i < SNOW_N; i++) { snowPos.set([R(-.5, .5) * SNOW_BOX.x, R(0, 1) * SNOW_BOX.y, R(-.5, .5) * SNOW_BOX.z], i * 3); snowSz[i] = R(.035, .085); snowSpd[i] = R(.6, 1.4); }
export const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3).setUsage(THREE.DynamicDrawUsage));
snowGeo.setAttribute('aSize', new THREE.BufferAttribute(snowSz, 1));
export const snowMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { uOp: { value: 1 }, uScale: { value: innerHeight * renderer.getPixelRatio() / (2 * Math.tan(deg(25))) } },
  vertexShader: `attribute float aSize; uniform float uScale; varying float vA; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=max(1.5,aSize*uScale/-mv.z); gl_Position=projectionMatrix*mv; vA=smoothstep(55.,6.,-mv.z)*smoothstep(.3,1.5,-mv.z); }`,
  fragmentShader: `uniform float uOp; varying float vA; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.1,d)*vA; gl_FragColor=vec4(vec3(1.05),a*.95*uOp); }`
});
export const snowPts = new THREE.Points(snowGeo, snowMat); snowPts.frustumCulled = false; scene.add(snowPts);
export let _G_snowIntensity = 1;
export function updateSnow(dt, t) {
  const c = camera.position;
  for (let i = 0; i < SNOW_N; i++) {
    const k = i * 3;
    snowPos[k + 1] -= snowSpd[i] * dt * 1.3 * G.snowIntensity;
    snowPos[k] += Math.sin(t * .7 + i) * dt * .35 + dt * .25;
    snowPos[k + 2] += Math.cos(t * .5 + i * 1.3) * dt * .25;
    if (snowPos[k + 1] < 0) snowPos[k + 1] += SNOW_BOX.y;
    // wrap around camera
    let dx = snowPos[k] - c.x; if (dx > SNOW_BOX.x / 2) snowPos[k] -= SNOW_BOX.x; else if (dx < -SNOW_BOX.x / 2) snowPos[k] += SNOW_BOX.x;
    let dz = snowPos[k + 2] - c.z; if (dz > SNOW_BOX.z / 2) snowPos[k + 2] -= SNOW_BOX.z; else if (dz < -SNOW_BOX.z / 2) snowPos[k + 2] += SNOW_BOX.z;
  }
  snowGeo.attributes.position.needsUpdate = true;
}


addEventListener('resize', () => { snowMat.uniforms.uScale.value = innerHeight * renderer.getPixelRatio() / (2 * Math.tan(deg(camera.fov / 2))); });

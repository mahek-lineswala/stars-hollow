import * as THREE from 'three';
import { scene } from '../core/engine.js';

/* ============================ LIGHTS ============================ */
export const hemi = new THREE.HemisphereLight(0x7088d8, 0x2c2648, 1.25); scene.add(hemi);
export const moon = new THREE.DirectionalLight(0xa9bcff, 1.35);
moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
Object.assign(moon.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 160 });
moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.03;
scene.add(moon, moon.target);
export const POOL = [];
for (let i = 0; i < 6; i++) { const l = new THREE.PointLight(0xffb066, 0, 14, 2); scene.add(l); POOL.push(l); }


import * as THREE from 'three';

try { await Promise.race([Promise.all(['600 64px Fraunces', 'italic 600 64px Fraunces', '800 64px Nunito'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 3000))]); } catch (e) {}
export const V = THREE.Vector3;
export const $ = id => document.getElementById(id);
export const PI = Math.PI, deg = d => d * PI / 180;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const rand = mulberry32(1779);
export const R = (a, b) => a + (b - a) * rand();
export const pick = arr => arr[Math.floor(rand() * arr.length)];
export const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
if (isTouch) document.body.classList.add('touch');


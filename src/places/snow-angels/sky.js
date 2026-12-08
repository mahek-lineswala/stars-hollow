// The night sky you watch from the snow: deep navy overhead fading through violet to a soft peach glow
// at the horizon, thick with stars and a faint band of the Milky Way. One sphere, one shader, shown only
// while you lie in the snow (it fades in over everything behind the falling snow).
import * as THREE from 'three';
import { scene } from '../../core/engine.js';
import { ANGEL } from './building.js';

const mat = new THREE.ShaderMaterial({
  uniforms: { t: { value: 0 }, op: { value: 0 }, c: { value: ANGEL.clone() } },
  transparent: true, depthWrite: false, side: THREE.BackSide,
  vertexShader: `
    varying vec3 vW;
    void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `
    uniform float t, op; uniform vec3 c; varying vec3 vW;
    float h3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    float vnoise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
    float fbm(vec3 p) { float a = .5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p *= 2.03; a *= .5; } return s; }
    // one layer of stars: a random point in each cell of a 3D grid, kept only when the cell is "lit"
    float stars(vec3 d, float scale, float keep, float size) {
      vec3 p = d * scale, i = floor(p), f = fract(p);
      float r = h3(i); if (r < keep) return 0.0;
      vec3 o = vec3(h3(i + 7.1), h3(i + 3.7), h3(i + 9.3)) * .7 + .15;
      float dd = length(f - o);
      float tw = .75 + .25 * sin(t * (1.5 + r * 3.0) + r * 40.0);
      return smoothstep(size, 0.0, dd) * (.4 + .6 * (r - keep) / (1.0 - keep)) * tw;
    }
    void main() {
      vec3 d = normalize(vW - c); float e = max(d.y, 0.0);
      // sky gradient: navy at the top, violet in the middle, peachy-pink glow near the horizon
      vec3 top = vec3(.055, .055, .11), mid = vec3(.18, .15, .29), low = vec3(.55, .44, .52), hor = vec3(.86, .74, .72);
      vec3 col = mix(hor, low, smoothstep(0.0, .1, e));
      col = mix(col, mid, smoothstep(.05, .3, e));
      col = mix(col, top, smoothstep(.28, .8, e));
      col += vec3(.16, .08, .10) * smoothstep(.55, 0.0, e) * smoothstep(.2, 1.0, -d.x * .5 + .5);   // warmer glow off to one side
      // the Milky Way: a soft, cloudy band across the sky, thicker with faint stars
      vec3 axis = normalize(vec3(.35, .25, .9));
      float band = exp(-pow(dot(d, axis) / .2, 2.0));
      float cloud = fbm(d * 6.0) * .7 + fbm(d * 17.0) * .3;
      col += vec3(.17, .15, .22) * band * smoothstep(.35, .85, cloud) * 1.3;
      float s = stars(d, 160.0, .80, .16) + stars(d, 340.0, .86 - band * .1, .12) * .8 + stars(d, 70.0, .95, .1) * 1.6;
      s *= smoothstep(.0, .25, e) * .85 + .15;                                     // the horizon haze swallows the dim ones
      col += vec3(1.0, .97, .95) * s;
      // a whisper of film grain, like a long exposure
      col += (h3(vec3(gl_FragCoord.xy, t * 60.0)) - .5) * .02;
      gl_FragColor = vec4(col, op);
    }`,
});
const dome = new THREE.Mesh(new THREE.SphereGeometry(380, 48, 24), mat);
dome.position.copy(ANGEL); dome.renderOrder = -10; dome.frustumCulled = false; dome.visible = false; dome.userData.dynamic = true; scene.add(dome);

export const NIGHT = {
  /** Fade towards `target` (0..1) and animate; call every frame while it's shown. */
  tick(dt, target) {
    const u = mat.uniforms; u.t.value += dt; u.op.value += (target - u.op.value) * Math.min(1, dt * .7);
    dome.visible = u.op.value > .01;
  },
  hide() { mat.uniforms.op.value = 0; dome.visible = false; },
};

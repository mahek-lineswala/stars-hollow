// Diner food: plain coffee, candy cane coffee, the Santa Burger and a slice of cherry pie.
// Plates are always child 0, so scenes can lift the food off the plate (see interaction.js).
import * as THREE from 'three';
import { mesh, box, std, SPHERE } from '../../core/materials.js';
import { PI } from '../../core/utils.js';

const white = () => std(0xf4efe6, { r: .4 });
export function makeMug(candyCane = false) {
  const g = new THREE.Group();
  mesh(new THREE.CylinderGeometry(.075, .065, .16, 14), candyCane ? std(0xb02a3a, { r: .4 }) : white(), 0, .08, 0, g, false);
  mesh(new THREE.CylinderGeometry(.066, .066, .01, 14), std(candyCane ? 0x6b3a22 : 0x2a160c, { r: .2 }), 0, .155, 0, g, false);
  const h = new THREE.Mesh(new THREE.TorusGeometry(.04, .012, 6, 12), candyCane ? std(0xb02a3a) : white()); h.position.set(.085, .08, 0); h.rotation.y = PI / 2; g.add(h);
  if (candyCane) {
    // whipped cream + a striped candy cane hooked over the rim
    mesh(SPHERE, std(0xfbf7f0, { r: .9 }), 0, .17, 0, g, false).scale.set(.065, .04, .065);
    const stripe = document.createElement('canvas'); stripe.width = 64; stripe.height = 64; const x = stripe.getContext('2d');
    for (let i = -64; i < 128; i += 16) { x.fillStyle = (i / 16) % 2 ? '#c4202b' : '#fbf7f0'; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 8, 0); x.lineTo(i + 8 + 64, 64); x.lineTo(i + 64, 64); x.fill(); }
    const tex = new THREE.CanvasTexture(stripe); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 4);
    const cm = new THREE.MeshStandardMaterial({ map: tex, roughness: .35 });
    mesh(new THREE.CylinderGeometry(.012, .012, .3, 8), cm, -.02, .2, 0, g, false).rotation.z = .12;
    const hook = new THREE.Mesh(new THREE.TorusGeometry(.04, .012, 6, 12, PI), cm); hook.position.set(.0, .35, 0); hook.rotation.z = .12; g.add(hook);
  }
  return g;
}
export function makeSantaBurger() {
  const g = new THREE.Group(), bun = std(0xc98a3e, { r: .7 }), cheese = std(0xfbf7f0, { r: .95 }), ketchup = std(0xb3141e, { r: .35 });
  mesh(new THREE.CylinderGeometry(.26, .26, .025, 24), std(0xf7f4ee, { r: .3 }), 0, .012, 0, g, false); // plate
  mesh(new THREE.CylinderGeometry(.12, .12, .04, 18), bun, 0, .05, 0, g, false);                     // bottom bun
  mesh(new THREE.CylinderGeometry(.125, .125, .04, 18), std(0x5a3220, { r: .8 }), 0, .09, 0, g, false); // patty
  const top = mesh(new THREE.SphereGeometry(.125, 18, 10, 0, PI * 2, 0, PI / 2), bun, 0, .11, 0, g, false); top.scale.y = .75;
  // ketchup Santa hat on top, with a cream cheese pom-pom and brim
  const hat = mesh(new THREE.ConeGeometry(.08, .13, 14), ketchup, -.01, .23, -.02, g, false); hat.rotation.z = .35;
  mesh(new THREE.TorusGeometry(.075, .018, 6, 18), cheese, 0, .17, -.01, g, false).rotation.x = PI / 2;
  mesh(SPHERE, cheese, -.06, .28, -.02, g, false).scale.setScalar(.025);
  // cream cheese beard, mustache, olive eyes
  for (let i = 0; i < 9; i++) { const a = PI * .15 + i / 8 * PI * .7; mesh(SPHERE, cheese, Math.cos(a) * .11, .1 - Math.sin(a) * .015, Math.sin(a) * .11, g, false).scale.set(.035, .03, .03); }
  for (const s of [-1, 1]) { mesh(SPHERE, cheese, s * .03, .15, .095, g, false).scale.set(.035, .015, .015); mesh(SPHERE, std(0x1b1b20, { r: .3 }), s * .035, .185, .085, g, false).scale.setScalar(.012); }
  mesh(SPHERE, std(0xe88a8a), 0, .165, .11, g, false).scale.setScalar(.014);
  return g;
}
export function makePie() {
  const g = new THREE.Group(), crust = std(0xd9a25a, { r: .75 }), cherry = std(0x9e1426, { r: .35 });
  mesh(new THREE.CylinderGeometry(.2, .2, .02, 22), std(0xf7f4ee, { r: .3 }), 0, .01, 0, g, false); // plate
  const w = PI / 3.2, wedge = (r, h, y, m) => { const me = mesh(new THREE.CylinderGeometry(r, r, h, 16, 1, false, -w / 2, w), m, 0, y, -.07, g, false); return me; };
  wedge(.17, .025, .035, crust); wedge(.165, .05, .072, cherry); wedge(.17, .02, .105, crust);
  for (let i = 0; i < 3; i++) { const a = -w / 2 + (i + .5) * w / 3; box(.012, .012, .15, std(0xe8b870, { r: .7 }), Math.sin(a) * .09, .118, -.07 + Math.cos(a) * .09, g, false).rotation.y = a; }
  mesh(SPHERE, std(0xfbf7f0, { r: .9 }), 0, .14, .02, g, false).scale.set(.04, .03, .04);       // whipped cream
  mesh(SPHERE, cherry, 0, .175, .02, g, false).scale.setScalar(.018);
  return g;
}

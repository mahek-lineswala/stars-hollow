// Entry point. Shows real progress while the town is built, then merges static meshes
// and pre-compiles shaders so the first frame doesn't freeze.
const bar = document.getElementById('ldBar'), txt = document.getElementById('ldText');
const frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
async function step(pct, label, load) { txt.textContent = label; bar.style.width = pct + '%'; await frame(); return load ? load() : null; }

try {
  await step(3, 'Fetching fonts…', () => Promise.race([
    Promise.all(['600 64px Fraunces', 'italic 600 64px Fraunces', '800 64px Nunito', '400 64px "Cormorant Garamond"', '400 64px "SH Title"'].map(f => document.fonts.load(f))),
    new Promise(r => setTimeout(r, 2500)),
  ]).catch(() => {}));
  await step(10, 'Lighting the lamps…', () => import('./core/engine.js'));
  await step(14, 'Setting up…', () => import('./ui/ui.js'));            // before characters (ui <-> player cycle)
  await step(18, 'Painting the sky…', async () => { await import('./world/sky.js'); await import('./world/lighting.js'); await import('./world/ground.js'); });
  await step(28, 'Building the town square…', () => import('./places/index.js'));
  await step(55, 'Bundling up the townsfolk…', async () => { await import('./characters/sleigh.js'); await import('./characters/player.js'); await import('./game/interactables.js'); await import('./characters/npcs.js'); await import('./characters/npc-interactions.js'); });
  await step(68, 'Letting it snow…', async () => { await import('./fx/snow.js'); await import('./fx/effects.js'); await import('./audio/audio.js'); await import('./game/input.js'); await import('./game/logic.js'); });
  const loop = await step(74, 'Hanging the lights…', () => import('./game/loop.js'));
  const { scene, camera, renderer } = await import('./core/engine.js');
  const { occluders } = await import('./core/state.js');
  const { mergeStatic } = await import('./core/optimize.js');
  await step(82, 'Tidying up…', () => { const r = mergeStatic(scene, new Set(occluders)); console.info(`[stars-hollow] merged ${r.before} meshes into ${r.after}`); });
  await step(90, 'Warming up the graphics…', () => (renderer.compileAsync ? renderer.compileAsync(scene, camera) : renderer.compile(scene, camera)));
  await step(100, 'Ready', () => loop.boot());
} catch (e) {
  console.error(e); window.__loadErr && window.__loadErr(e.message || String(e));
}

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
  await step(82, 'Tidying up…', async () => { const r = mergeStatic(scene, new Set(occluders)); console.info(`[stars-hollow] merged ${r.before} meshes into ${r.after}`);
    const { mergeInside } = await import('./core/optimize.js'); const ins = []; scene.traverse(o => { if (o.userData.mergeInside) ins.push(o); });
    for (const o of ins) { const q = mergeInside(o); console.info(`[stars-hollow] merged ${q.before} meshes inside a group into ${q.after}`); }
    const { bakeGroup } = await import('./core/optimize.js'); let baked = 0;
    const people = []; scene.traverse(o => { if (o.userData.person) people.push(o.userData.person); });
    for (const p of people) for (const grp of [p.body, ...p.legs, ...p.arms]) baked += bakeGroup(grp);
    // rigid props (sleigh, Jeep, snowmen): bake every group inside them the same way
    const rigid = []; scene.traverse(o => { if (o.userData.bakeAll) rigid.push(o); });
    for (const r of rigid) { const gs = []; r.traverse(o => { if (o.isGroup || o === r) gs.push(o); }); for (const gp of gs) baked += bakeGroup(gp); }
    // multi-material boxes: one draw call per distinct material instead of one per face
    const { compactGroups } = await import('./core/optimize.js'); const mm = []; scene.traverse(o => { if (o.isMesh && Array.isArray(o.material)) mm.push(o); });
    for (const m of mm) baked += compactGroups(m);
    console.info(`[stars-hollow] townsfolk: ${baked} fewer draw calls`); });
  await step(90, 'Warming up the graphics…', () => (renderer.compileAsync ? renderer.compileAsync(scene, camera) : renderer.compile(scene, camera)));
  await step(100, 'Ready', () => loop.boot());
} catch (e) {
  console.error(e); window.__loadErr && window.__loadErr(e.message || String(e));
}

// Installable app (PWA): register the service worker when served over http(s), not when play.html is double-clicked.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const reg = () => navigator.serviceWorker.register('/sw.js').catch(() => {});
  document.readyState === 'complete' ? reg() : addEventListener('load', reg);    // the game boots async, so 'load' may already be past
}

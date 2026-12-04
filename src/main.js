// Entry point. Fonts load first so canvas-drawn signs use the right typefaces,
// then modules are imported in world-build order (order matters: places register
// colliders, lights and seats as they are built).
try {
  await Promise.race([
    Promise.all(['600 64px Fraunces', 'italic 600 64px Fraunces', '800 64px Nunito'].map(f => document.fonts.load(f))),
    new Promise(r => setTimeout(r, 3000)),
  ]);
} catch (e) { /* fonts are optional */ }

await import('./core/engine.js');
await import('./ui/ui.js');            // before characters (ui <-> player cycle)
await import('./world/sky.js');
await import('./world/lighting.js');
await import('./world/ground.js');
await import('./places/index.js');     // every building, prop and place
await import('./characters/sleigh.js');
await import('./characters/player.js');
await import('./game/ornaments.js');
await import('./game/interactables.js');
await import('./characters/npcs.js');
await import('./characters/npc-interactions.js');
await import('./fx/snow.js');
await import('./fx/effects.js');
await import('./audio/audio.js');
await import('./game/input.js');
await import('./game/logic.js');
await import('./game/loop.js');

# Stars Hollow · A Christmas Walk

A small 3D walk-around game built with Three.js and Vite.

## Play it

* **Quickest:** double-click `play.html`. It's the whole game in one file. It needs internet for the fonts; without it the signs fall back to system fonts.
* **While developing:** `npm install` once, then `npm run dev` and open the link it prints. Edits reload instantly.
* **Make a new play.html:** `npm run build`, then copy `dist/index.html` over `play.html`.

### Your own music
Put an audio file named `music.mp3` in `public/` (for `npm run dev`) and next to `play.html`. It loops while you walk. You can also pick a file in-game from the ♪ button. With no file, music-box carols play.

## Controls
WASD or arrow keys to walk · Shift to run · Space to jump · drag to look · scroll to zoom
E to interact, sit down or advance a scene · Esc to skip a scene · O for outfits · M for music

## Folder map

```
src/
  main.js                 entry: loads fonts, then builds the world in order
  core/                   engine (renderer, camera, bloom), materials, light bulbs, shared state (G), utils
  world/                  sky, lighting, ground, lamps, trees, building kit (building(), shop(), house())
  places/                 ONE FOLDER PER PLACE
    index.js              builds every place (add new places here)
    lukes/                building.js (shell, interior, sign) + interaction.js (sign, coffee, register)
    gazebo/               building.js + interaction.js (360 orbit, then first-person view)
    green/                props.js (snowman, benches) + interaction.js (the snowman hug)
    town-tree/            the big tree + lighting ceremony
    dooses/ bookshop/ miss-pattys/ kims-antiques/ theater/ church/
    als-pancake-world/ soda-shoppe/ gilmore-house/ main-street/ welcome-sign/ pond/
  characters/             player.js (outfits), npcs.js (townsfolk), npc-interactions.js, sleigh.js
  interactions/           director.js (camera shots, subtitles, bubbles, tweens), helpers.js
  audio/                  audio.js (music, music box), sfx.js (all synthesized sound effects)
  fx/                     snow, sparkles, hearts/notes/steam floaters, footprints
  ui/                     cards, toasts, wardrobe
  game/                   input, game logic, ornaments quest, main loop, interactables list
```

## Adding something new

**A new place**
1. Make `src/places/my-place/building.js` and build it with the helpers from `world/kit.js`: `shop(id, angleOnRing, {...})` for a storefront on the square, `house(x, z, side, {...})` for Main Street, or raw `THREE` meshes.
2. Import it in `src/places/index.js`.

**An interaction for it**
Create `src/places/my-place/interaction.js`:

```js
import { V } from '../../core/utils.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, visit, doorGlow } from '../../interactions/helpers.js';
import { SHOPS } from '../../world/kit.js';

const B = SHOPS.myplace;
addInteraction({ id: 'myplace', title: 'My Place', pos: B.doorWorld, r: 4.5, prompt: 'Visit my place',
  run: async d => {
    await visit(d, B);                // walk up + frame the storefront
    SFX.doorBell(); doorGlow(d, B);   // sound + warm light from the door
    await d.say('My Place', 'Something lovely happens here.');
  } });
```
Then import it in `src/game/interactables.js`.

**Director toolbox** (`d` in every script): `walkTo([points])`, `face(point)`, `shot(camPos, lookAt, secs)`, `orbit(center, radius, height, fromAngle, toAngle, secs)`, `follow(object, offset)`, `pov()`, `say(speaker, text)`, `bubble(object, text, secs)`, `tween(secs, t => ...)`, `every((dt, t) => done?)`, `wait(secs)`, `waitKey()`.

**Sounds** live in `audio/sfx.js`. They're all synthesized, so add a function there and call `SFX.yourSound()`.

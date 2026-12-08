# Stars Hollow · A Christmas Walk

A small 3D walk-around game built with Three.js and Vite.

## Play it

* **Quickest:** double-click `play.html`. It's the whole game in one file. It needs internet for the fonts; without it the signs fall back to system fonts.
* **While developing:** `npm install` once, then `npm run dev` and open the link it prints. Edits reload instantly.
* **Make a new play.html:** `npm run build`, then copy `dist/index.html` over `play.html`.

### Your own music
Songs live in `songs/` next to `play.html` (and next to `index.html` for `npm run dev`). The list is `PLAYLIST` in `src/audio/audio.js`: the first entry (La La Song) plays when you start, the rest follow in order, and the ♪ button lets you pick any of them. The carolers always sing `CAROL_TRACK` (Joy to the World, live) starting 25 s in; change `start` there to move it. To add a song, drop the .mp3 in `songs/` and add a line to `PLAYLIST`. If the folder is missing, music-box carols play instead.

## Controls
WASD or arrow keys to walk · Shift to run · Space to jump · drag to look · scroll to zoom
Inside the Gilmore house and the Dragonfly Inn the camera drops to a close over-the-shoulder view (ceilings stay on)
E to interact, sit down or advance a scene · Esc to skip a scene · O for outfits · M for music

## Folder map

```
src/
  main.js                 entry: loads fonts, then builds the world in order
  core/                   engine (renderer, camera, bloom), materials, light bulbs, shared state (G), utils
  world/                  sky, lighting, ground, lamps, trees, building kit (building(), shop(), house())
  places/                 ONE FOLDER PER PLACE
    index.js              builds every place (add new places here)
    lukes/                building.js (shell, interior, stairs + stockings), food.js (Santa Burger, candy cane coffee),
                          interaction.js (sign, order menu, register, stockings)
    bookshop/             building.js (big walk-in shop, shelves, sections), books.js (curated shelves + moods),
                          interaction.js (cat, browse any section, bookseller recommendations)
    gazebo/               building.js + interaction.js (360 orbit, then first-person view)
    green/                props.js (snowman, benches) + interaction.js (the snowman hug)
    town-tree/            the big tree + lighting ceremony
    dooses/ bookshop/ miss-pattys/ kims-antiques/ theater/ church/
    als-pancake-world/ soda-shoppe/ gilmore-house/ main-street/ welcome-sign/ pond/
  characters/             player.js (outfits), npcs.js (townsfolk), npc-interactions.js, sleigh.js
  interactions/           director.js (camera shots, subtitles, bubbles, tweens), helpers.js
  audio/                  audio.js (music, music box), sfx.js (all synthesized sound effects)
  fx/                     snow, sparkles, hearts/notes/steam floaters, footprints
  ui/                     cards, toasts, wardrobe, book-browser.js (open-book panel + Open Library API),
                          letter.js (the Christmas card that opens from the Gilmore mailbox)
  game/                   input, game logic, main loop, interactables list,
                          indoor-cam.js (close over-the-shoulder camera inside the Gilmore house and the inn)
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

## Books & the Open Library API
Each bookshop section has a hand-picked shelf in `src/places/bookshop/books.js` (title, author, year, short blurb). Add books there.
When you're online, the browser also pulls covers and extra "More like this" titles from the free Open Library API
(`openlibrary.org/subjects/<subject>.json` and `search.json`). No key is needed, and it falls back to the shop's own shelf when offline.
Note: the claude.ai preview link blocks outside requests, so live Open Library picks only show up in `play.html` / `npm run dev`.

## The "Stars Hollow" heading font
The title heading uses **Cormorant Garamond** (a free Google Font), styled with a soft glow.
If you own or download **OPTI Amadeus Solid** (closer to the show's logo, free for personal use), save it as
`fonts/OPTIAmadeus-Solid.otf` (or `.ttf`) next to `play.html`, and in `public/fonts/` for `npm run dev`.
The heading picks it up automatically. Only the "Stars Hollow" heading uses it.

## Sleigh rides, the Dragonfly Inn and the town meeting

- **Sleigh rides** (`src/places/sleigh-rides/`): one sleigh with stops at Luke's, the gazebo, the bookshop and the Dragonfly Inn (green "Sleigh Rides" signs). At any stop, press E, call the sleigh if it's parked elsewhere, pick a destination, and ride there: a wide chase shot from behind, then a cinematic swing round the side. The ride lasts as long as the distance; change the speed with `CRUISE` in `interaction.js`; add a stop by adding an entry to `STOPS` in `building.js`.
- **The Dragonfly Inn** (`src/places/dragonfly-inn/`): a walk-in yellow inn at the end of the north road (only reachable by sleigh). Porch, lobby with the front desk and Mr. Ashworth (desk clerk: rooms, guest book), sitting room with a fire and a tree (ornaments you hang stay there), and a kitchen with Chef Wanda (talk, help stir the cocoa), three pots to lift the lids on, and a cookie rack. Guest book entries and ornaments are saved in the browser (localStorage).
- **Town meeting** (`src/places/miss-pattys/meeting.js`): at Miss Patty's door choose "Go to tonight's town meeting". You sit in the front row while Madam Chair Opal Whitby runs three motions (two random + the cookie question). Vote Aye/Nay/Abstain or type a speech. Add motions to `MOTIONS`.
- Places outside town register a walkable lot in `LOTS` (`src/core/state.js`) so trees stay clear of them.

## Checklist, music volume, the pond and the Gilmore house

- **Christmas Eve walkthrough** (`src/ui/checklist.js`): an ordered route through the whole town, from the welcome sign to the town tree. A "next stop" pill at the top points the way (arrow + distance), and a gold star with a light beam floats over the place you're headed. The list icon (or L) shows the full route. The last stop, the town tree, plays the finale (`src/places/town-tree/finale.js`) once everything else is done. Edit `STEPS` to change the route.
- **Music volume**: slider in the music card (♪). Remembered between visits (`setVolume` in `src/audio/audio.js`).
- **Sleigh stops** now include Main Street (where the sleigh waits when you arrive) and the Gilmore house.
- **Gilmore house** now sits west of the square beside the pond and bridge. Its position is `GILMORE` in `src/core/state.js`; `gpos()` moves the yard, drive, Jeep and mailbox with it.
- **Pond**: bigger ice (`POND.rx/rz` in `src/places/pond/building.js`) and four skaters, each on their own loop (`src/characters/npcs.js`).

## Performance
- `src/core/optimize.js` runs once at load: plain-coloured static meshes are merged into a few vertex-coloured
  batches, the Gilmore/inn upper floors are merged in place, townsfolk/snowmen/sleigh/Jeep parts are baked
  per limb (animation still works), and multi-material boxes draw once per material.
- Mark a material `userData.live = true` if its colour changes at runtime (so it isn't baked).
- `src/game/perf.js`: far-away small objects past the fog are skipped. Render quality (anti-aliasing,
  pixel ratio, bloom, soft shadows) is left exactly as designed.

## The open court (huss huss huss)
`src/places/huss-court/`: a lonely baller dribbling at the edge of town; talk to him for the duo dance
(synthesised beat in `SFX.hussBeat`, no recorded audio).


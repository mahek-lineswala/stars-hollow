import { V } from '../../core/utils.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, visit, doorGlow, twoShot } from '../../interactions/helpers.js';
import { BOOKSHOP as B, CAT, SECTION_SPOTS, DOOR } from './building.js';
import { SECTIONS, MOODS, findBook, matchRequest } from './books.js';
import { openBooks, searchOpenLibrary } from '../../ui/book-browser.js';
import { floatIcons } from '../../fx/effects.js';
import { person, NPCS } from '../../characters/npcs.js';
import { player } from '../../characters/player.js';

// ---- the front door: open it and walk in (or out) ----
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const L = (x, y, z) => B.group.localToWorld(new V(x, y, z));
async function swing(d, open) {
  SFX.creak(); if (open) { SFX.doorBell(); DOOR.col.off = true; }
  await d.tween(.85, k => { DOOR.hinge.rotation.y = -1.45 * (open ? ease(k) : 1 - ease(k)); });
  if (!open) DOOR.col.off = false;
}
addInteraction({ id: 'books', title: 'Stars Hollow Books', pos: L(.25, 0, B.d / 2 + 1.2), r: 1.7, prompt: 'Open the door and go in',
  run: async d => {
    const walk = d.walkTo([L(0, 0, B.d / 2 + 1.25)]);
    await d.shot(L(2.2, 2.3, B.d / 2 + 5.5), L(0, 1.6, B.d / 2), 1.3); await walk; await d.face(L(0, 0, 0));
    await swing(d, true); doorGlow(d, B, 9);
    const inWalk = d.walkTo([L(0, 0, B.d / 2 - .3), L(0, 0, B.d / 2 - 2.6)], 2.6);
    await d.wait(.6);
    await d.shot(L(.7, 2.5, -.4), L(0, 1.2, B.d / 2 - 1.2), 1.2); await inWalk;
    await swing(d, false);
    await d.say('Stars Hollow Books', 'Warm air, old paper and a faint smell of cinnamon. Every section has a sign: walk up to one and press E to browse.');
  } });
addInteraction({ id: 'books-out', title: 'Stars Hollow Books', pos: L(0, 0, B.d / 2 - 1.4), r: 1.6, prompt: 'Open the door and leave',
  run: async d => {
    await d.walkTo([L(0, 0, B.d / 2 - 1.3)]); await d.face(L(0, 0, B.d));
    await d.shot(L(-.7, 2.5, -.4), L(0, 1.3, B.d / 2), 1.0);
    await swing(d, true);
    const out = d.walkTo([L(0, 0, B.d / 2 + .3), L(0, 0, B.d / 2 + 2.4)], 2.6);
    await d.wait(.6); await d.shot(L(-2.2, 2.4, B.d / 2 + 6), L(0, 1.4, B.d / 2 + 1), 1.0); await out;
    await swing(d, false);
  } });

// ---- the shop cat on the doorstep ----
addInteraction({ id: 'cat', title: 'Stars Hollow Books', pos: CAT.g.getWorldPosition(new V()).setY(0), r: 1.6, priority: .45, prompt: 'Pet the bookshop cat 🐈',
  run: async d => {
    const c = CAT.g, catPos = L(-.72, 0, B.d / 2 + .55);
    const walk = d.walkTo([L(-1.7, 0, B.d / 2 + 1.25)]);
    await d.shot(L(.5, .95, B.d / 2 + 2.5), L(-.72, .35, B.d / 2 + .55), 1.3); await walk; await d.face(catPos);
    player.body.rotation.x = .25; player.arms[1].rotation.x = -1.1;
    await d.tween(.8, k => { CAT.head.position.y = .3 + Math.sin(k * Math.PI / 2) * .08; CAT.head.rotation.x = -.3 * Math.sin(k * Math.PI); });
    await d.tween(1.0, k => { CAT.body.scale.set(.17, .14 - Math.sin(k * Math.PI) * .03, .26 + Math.sin(k * Math.PI) * .08); });
    SFX.meow(); floatIcons(c.localToWorld(new V(0, .55, .2)), '♥', '#ff8fb1', 4, { size: .22 });
    d.every((dt, t) => { CAT.tail.rotation.z = Math.sin(t * 5) * .5; return t > 4; }).catch(() => {});
    SFX.purr(2.5);
    await d.say('Stars Hollow Books', 'The shop cat wakes up long enough to judge your taste in books, decides it is acceptable, and starts purring.');
    CAT.head.position.y = .3; CAT.head.rotation.x = 0; player.body.rotation.x = 0;
  } });

// ---- every section of shelves ----
for (const s of SECTIONS) {
  const spot = SECTION_SPOTS[s.id]; if (!spot) continue;
  addInteraction({ id: 'sec-' + s.id, title: 'Stars Hollow Books', pos: spot.stand, r: 1.9, prompt: 'Browse ' + s.name,
    run: async d => {
      const walk = d.walkTo([spot.stand]);
      await d.shot(spot.cam, spot.look, 1.2); await walk; await d.face(spot.look);
      SFX.rustle(); await d.wait(.3);
      await openBooks(s.id);
    } });
}

// ---- the bookseller behind the counter ----
const seller = person({ coat: 0x2c4a3b, sleeve: 0xe9dfc8, len: .35, hat: null, hair: 0x8a8a8a, bun: true, skin: 0xd9a47e, legs: 0x3a3a44, scarf: 0xb8863b, scale: .98 });
seller.g.position.copy(B.group.localToWorld(new V(5.7, 0, 2.6))); seller.g.rotation.y = B.group.rotation.y - Math.PI / 2; seller.kind = 'read';
NPCS.push(seller);
addInteraction({ id: 'bookseller', title: 'Stars Hollow Books', pos: B.counter, r: 2.1, prompt: 'Ask the bookseller for a recommendation',
  run: async d => {
    await d.walkTo([B.group.localToWorld(new V(4.0, 0, 2.6))]); await d.face(seller.g.position);
    seller.face = 30;
    await twoShot(d, seller.g, { dist: 3, h: 1.7 });
    d.bubble(seller.g, 'Looking for something?', 2.2, 2.3);
    const r = await d.choose([...MOODS.map(m => m.label), 'Surprise me'], { who: 'The Bookseller', text: true,
      prompt: 'What are you in the mood for? Pick one, or type anything: an author, a title, a feeling.',
      placeholder: 'e.g. jane austen · a snowy mystery · something sad' });
    let title = null, ext = null;
    if (typeof r === 'number') {
      const pool = r < MOODS.length ? MOODS[r].ids : SECTIONS.flatMap(s => s.books.map(b => b.t));
      title = pool[Math.floor(Math.random() * pool.length)];
    } else {
      title = matchRequest(r.text);
      if (!title) {
        d.bubble(seller.g, 'Hmm, let me check the catalogue…', 2.4, 2.3); SFX.rustle();
        ext = await searchOpenLibrary(r.text);
        if (!ext) { d.bubble(seller.g, "Not in stock tonight, but you'll like this one.", 2.6, 2.3); await d.wait(1.2); const all = SECTIONS.flatMap(s => s.books.map(b => b.t)); title = all[Math.floor(Math.random() * all.length)]; }
      }
    }
    SFX.sparkle(); floatIcons(seller.g.position.clone().add(new V(0, 2.3, 0)), '✦', '#ffd36b', 4);
    seller.face = 0;
    if (ext) {
      d.bubble(seller.g, `Found it: ${ext.book.t}.`, 2.4, 2.3);
      await d.say('The Bookseller', `“${ext.book.t}${ext.book.a ? ', by ' + ext.book.a : ''}. Not on our shelves tonight, but here it is from the big catalogue.”`);
      await openBooks('staff', null, ext); return;
    }
    const hit = findBook(title);
    d.bubble(seller.g, `Oh, easy: ${title}.`, 2.4, 2.3);
    await d.say('The Bookseller', `“${title}, by ${hit.book.a}. ${hit.book.b}” She pulls it off the shelf and hands it over.`);
    await openBooks(hit.section.id, title);
  } });

import { V, PI } from '../../core/utils.js';
import { SHOPS } from '../../world/kit.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, visit, doorGlow, onEnd } from '../../interactions/helpers.js';

const B = SHOPS.church;
// The bell is synthesized (SFX.churchBell): a clapper strike plus the partials of a real tuned bell.
const GAP = 2.6;
const toll = n => SFX.churchBell(n, GAP);

addInteraction({ id: 'church', title: 'The White Church', pos: B.doorWorld, r: 4.8, prompt: 'Ring the church bell',
  run: async d => {
    await visit(d, B);
    await d.shot(B.group.localToWorld(new V(4, 1.6, B.d / 2 + 9)), B.group.localToWorld(new V(0, B.h + 5, B.d / 2 - 1.5)), 2.0);
    const c = await d.choose(['Pull the rope once', 'Ring it three times', 'Ring it for midnight (twelve times)'], { prompt: 'A thick rope hangs just inside the door, worn smooth by a couple of centuries of hands.' });
    const n = [1, 3, 12][c], dur = (n - 1) * GAP + 4;
    d.hideCaption(); SFX.creak();
    await d.shot(B.group.localToWorld(new V(3.2, B.h + 2.5, B.d / 2 + 6)), B.group.localToWorld(new V(0, B.h + 4.6, B.d / 2 - 1.5)), 1.4);
    toll(n);
    // the bell swings with every toll and slowly settles after the last one
    d.every((dt, t) => { const k = t < (n - 1) * GAP + 1 ? 1 : Math.max(0, 1 - (t - (n - 1) * GAP - 1) / 3); B.bell.rotation.x = Math.sin(t * PI * 2 / GAP) * .6 * k; return t > dur; }, dur + .2).catch(() => {});
    onEnd(d, () => { B.bell.rotation.x = 0; });
    if (n === 1) { await d.wait(1.6); await d.say('The White Church', 'One deep note rolls out over the green and hangs in the cold air. Somewhere a dog answers it.'); }
    else if (n === 3) { await d.wait(2 * GAP); await d.say('The White Church', 'Three tolls across the square. Windows light up, curtains twitch, and someone on Main Street shouts “Merry Christmas!” to nobody in particular.'); }
    else {
      await d.say('', 'One…', .3); await d.wait(GAP * 2 - 1.5);
      await d.shot(B.group.localToWorld(new V(-9, 3.5, B.d / 2 + 16)), B.group.localToWorld(new V(0, B.h + 2, 0)), GAP * 4);
      await d.say('', '…four, five, six…', .3); await d.wait(GAP * 3 - 1.2);
      await d.shot(new V(0, 9, 0).add(B.group.localToWorld(new V(0, 0, B.d / 2 + 22)).multiplyScalar(.5)), B.group.localToWorld(new V(0, B.h + 4, 0)), GAP * 4);
      await d.say('', '…nine, ten, eleven…', .3); await d.wait(GAP * 2);
      await d.say('The White Church', 'Twelve. Midnight on Christmas Eve, or close enough. The last note hums on for a long time after the bell stops moving.');
    }
  } });

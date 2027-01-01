// At the start of a wave its AI cuts in across the room: a big face, its name and a taunt.
// It takes no taps and holds nothing up.
import { AI_ENTRANCE as E, CANVAS_W, COLOR, DEPTH } from '../data/constants.js';
import story from '../data/story.json';
import { faceTexture, cssColor } from './AiFace.js';
import { heading, label } from './Button.js';

export default class AiEntrance {
  constructor(scene, id, wave, taunt) {
    const { name, color } = story[id], mid = E.y + E.h / 2, tint = Number(color), textX = E.face + 50;
    const face = scene.add.image(26 + E.face / 2, mid, faceTexture(scene, id, 'gloat')).setDisplaySize(E.face, E.face);
    const parts = [
      scene.add.rectangle(CANVAS_W / 2, mid, CANVAS_W, E.h, COLOR.scrim, 0.93),
      scene.add.rectangle(CANVAS_W / 2, E.y, CANVAS_W, 4, tint),
      scene.add.rectangle(CANVAS_W / 2, E.y + E.h, CANVAS_W, 4, tint),
      face,
      scene.add.rectangle(face.x, mid, E.face, E.face).setStrokeStyle(4, tint),
      label(scene, textX, E.y + 14, `Wave ${wave}: under attack by`, 22, COLOR.dim),
      heading(scene, textX, E.y + 66, name, 48, cssColor(story[id])).setOrigin(0, 0.5),
      label(scene, textX, E.y + 100, `“${taunt.replace(/“/g, '‘').replace(/”/g, '’')}”`, 25).setAlign('left').setWordWrapWidth(CANVAS_W - textX - 20),
    ];
    parts.forEach((part, i) => part.setScrollFactor(0).setDepth(DEPTH.stick - 1 + i * 0.01));
    const moving = parts.map(part => ({ part, x: part.x }));
    for (const { part, x } of moving) {
      part.x = x - CANVAS_W;
      scene.tweens.add({ targets: part, x, duration: E.inMs, ease: 'Cubic.easeOut' });
      scene.tweens.add({ targets: part, x: x + CANVAS_W, delay: E.inMs + E.holdMs, duration: E.outMs, ease: 'Cubic.easeIn', onComplete: () => part.destroy() });
    }
  }
}

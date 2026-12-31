// Promptimus's face and latest reply on the chat screens.
import { CANVAS_W, CHAT, COLOR } from '../data/constants.js';
import { fresh } from '../core/Fresh.js';
import { label } from './Button.js';

const PAD = 20;

export default class Promptimus {
  // lines is the list the greeting comes from.
  constructor(scene, y, lines, rng) {
    this.rng = rng;
    scene.add.circle(PAD + 30, y, 28, COLOR.button).setStrokeStyle(3, COLOR.rackEdge);
    label(scene, PAD + 30, y, '>_', 26).setOrigin(0.5).setTint(COLOR.rackEdge);
    this.words = label(scene, PAD + 76, y, fresh.pick(lines, rng), 24).setOrigin(0, 0.5).setAlign('left').setWordWrapWidth(CANVAS_W - PAD * 2 - 80);
  }

  // about holds jokes on the very thing that was chosen, and gets its share of the replies.
  say(lines, about) {
    const list = about && this.rng.next() < CHAT.aboutChoice ? about : lines;
    this.words.setText(fresh.pick(list, this.rng));
  }
}

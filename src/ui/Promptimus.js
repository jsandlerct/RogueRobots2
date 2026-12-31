// Promptimus's face and latest reply on the chat screens.
import { CANVAS_W, COLOR } from '../data/constants.js';
import { label } from './Button.js';

const PAD = 20;

export default class Promptimus {
  constructor(scene, y, text) {
    scene.add.circle(PAD + 30, y, 28, COLOR.button).setStrokeStyle(3, COLOR.rackEdge);
    label(scene, PAD + 30, y, 'P', 30).setOrigin(0.5).setTint(COLOR.rackEdge);
    this.words = label(scene, PAD + 76, y, text, 24).setOrigin(0, 0.5).setAlign('left').setWordWrapWidth(CANVAS_W - PAD * 2 - 80);
  }

  say(text) { this.words.setText(text); }
}

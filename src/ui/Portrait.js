// A speaker's face: a circle with an initial.
import { COLOR, DEPTH } from '../data/constants.js';
import { label } from './Button.js';

export default class Portrait {
  constructor(scene, x, y, r) {
    Object.assign(this, { scene, x, y, r });
    this.circle = scene.add.circle(x, y, r, COLOR.button).setDepth(DEPTH.hud).setScrollFactor(0);
    this.letter = label(scene, x, y, '', Math.round(r * 1.06)).setOrigin(0.5);
  }

  show(speaker) {
    const color = Number(speaker.color);
    this.circle.setStrokeStyle(3, color);
    this.letter.setScale(speaker.initial?.length > 1 ? 0.8 : 1).setText(speaker.initial ?? speaker.name[0]).setTint(color);
    return this;
  }

  get parts() { return [this.circle, this.letter]; }
}

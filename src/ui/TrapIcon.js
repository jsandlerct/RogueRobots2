// A trap drawn as a small lit floor plate with its mark. Real art can replace this later.
import { COLOR, FONT, DEPTH } from '../data/constants.js';

export default class TrapIcon {
  constructor(scene, x, y, size, type, depth = DEPTH.trap) {
    const color = Number(type.color);
    this.box = scene.add.rectangle(x, y, size, size, COLOR.scrim).setStrokeStyle(Math.max(2, size / 14), color).setDepth(depth);
    this.mark = scene.add.text(x, y, type.mark, {
      fontFamily: FONT, fontSize: `${Math.round(size * (type.mark.length > 2 ? 0.46 : 0.58))}px`, color: '#ffffff', resolution: 2,
    }).setOrigin(0.5).setTint(color).setDepth(depth + 0.01);
  }

  setPosition(x, y, depth) {
    this.box.setPosition(x, y).setDepth(depth);
    this.mark.setPosition(x, y).setDepth(depth + 0.01);
  }

  destroy() { this.box.destroy(); this.mark.destroy(); }
}

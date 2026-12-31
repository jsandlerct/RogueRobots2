import { COLOR, DEPTH, FONT } from '../data/constants.js';

export function label(scene, x, y, text, size, color = COLOR.text) {
  return scene.add.text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center', resolution: 2 })
    .setDepth(DEPTH.hud + 1).setScrollFactor(0);
}

// A panel button. onTap gets the button, so it can change its own text.
export default class Button {
  constructor(scene, x, y, w, h, text, onTap) {
    this.box = scene.add.rectangle(x + w / 2, y + h / 2, w, h, COLOR.button)
      .setStrokeStyle(2, COLOR.buttonEdge).setDepth(DEPTH.hud).setScrollFactor(0)
      .setInteractive({ useHandCursor: true });
    this.text = label(scene, x + w / 2, y + h / 2, text, 22).setOrigin(0.5);
    this.box.on('pointerdown', () => { this.box.setFillStyle(COLOR.buttonOn); onTap(this); });
    const up = () => this.box.setFillStyle(COLOR.button);
    this.box.on('pointerup', up).on('pointerout', up);
  }

  setText(text) { this.text.setText(text); }
}

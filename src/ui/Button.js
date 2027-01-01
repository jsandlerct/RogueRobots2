import { COLOR, DEPTH, FONT, TITLE_FONT } from '../data/constants.js';

export function label(scene, x, y, text, size, color = COLOR.text) {
  return scene.add.text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center', resolution: 2 })
    .setDepth(DEPTH.hud + 1).setScrollFactor(0);
}

// A big heading: an outlined title with a solid shadow below it.
export function heading(scene, x, y, text, size, color = COLOR.accent) {
  const edge = Math.round(size / 7);
  return scene.add.text(x, y, text, { fontFamily: `'${TITLE_FONT}', ${FONT}`, fontSize: `${size}px`, color, align: 'center', resolution: 2 })
    .setOrigin(0.5).setStroke(COLOR.darkText, edge).setShadow(0, Math.round(size / 12), '#000000', 0, true, false)
    .setPadding(4, 4, 4, Math.round(size / 8)).setDepth(DEPTH.hud + 1).setScrollFactor(0);
}

// A panel button. main makes it the bright one that stands out. onTap gets the button, so it can change its own text.
export default class Button {
  constructor(scene, x, y, w, h, text, onTap, main = false) {
    const fill = main ? COLOR.main : COLOR.button, lit = main ? COLOR.mainOn : COLOR.buttonOn;
    this.box = scene.add.rectangle(x + w / 2, y + h / 2, w, h, fill)
      .setStrokeStyle(2, main ? COLOR.mainOn : COLOR.buttonEdge).setDepth(DEPTH.hud).setScrollFactor(0)
      .setInteractive({ useHandCursor: true });
    this.text = label(scene, x + w / 2, y + h / 2, text, main ? 26 : 22, main ? COLOR.darkText : COLOR.text).setOrigin(0.5);
    this.box.on('pointerdown', () => { this.box.setFillStyle(lit); onTap(this); });
    const up = () => this.box.setFillStyle(fill);
    this.box.on('pointerup', up).on('pointerout', up);
  }

  setText(text) { this.text.setText(text); }
}

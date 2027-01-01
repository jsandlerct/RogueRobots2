// A panel over the room: wave results, settings and the game menu.
import { COLOR, CANVAS_W, CANVAS_H, ROOM_Y, DEPTH, MIN_TEXT } from '../data/constants.js';
import Button, { label } from './Button.js';
import Slider from './Slider.js';

const W = 560, MID_Y = ROOM_Y + 340, BUTTON_H = 76, GAP = 14, LINE_H = 40, NOTE_H = 84;
const FACE = 104, FACE_LIFT = 62;       // a face looks over the top edge of the panel
const TAP_GUARD_MS = 350;              // ignore taps and keys left over from the fight

export default class Overlay {
  // buttons: [{ text, onTap(button), main, lit }], or { slider: true, ... } for a Slider. A list
  // of buttons shares one row. Enter or Space presses the main one.
  constructor(scene, { title, color = COLOR.accent, lines = [], notes = [], buttons, face = null, rowW = 380, rowH = BUTTON_H }) {
    this.scene = scene;
    const textH = lines.length * LINE_H + notes.length * NOTE_H;
    const h = 130 + textH + buttons.length * (rowH + GAP) + 10;
    const top = MID_Y - h / 2;
    const shade = scene.add.rectangle(CANVAS_W / 2, CANVAS_H / 2, CANVAS_W, CANVAS_H, COLOR.scrim, 0.6).setInteractive();
    const box = scene.add.rectangle(CANVAS_W / 2, MID_Y, W, h, COLOR.bg, 0.96).setStrokeStyle(3, COLOR.buttonEdge);
    this.parts = [shade, box, label(scene, CANVAS_W / 2, top + 55, title, 40, color).setOrigin(0.5)];
    if (face) {
      this.parts.push(scene.add.image(CANVAS_W / 2, top - FACE_LIFT + 6, face).setDisplaySize(FACE, FACE),
        scene.add.rectangle(CANVAS_W / 2, top - FACE_LIFT + 6, FACE, FACE).setStrokeStyle(3, COLOR.buttonEdge));
    }
    lines.forEach((text, i) => {
      this.parts.push(label(scene, CANVAS_W / 2, top + 120 + i * LINE_H, text, 26).setOrigin(0.5));
    });
    notes.forEach((text, i) => {
      const y = top + 110 + lines.length * LINE_H + (i + 0.5) * NOTE_H;
      this.parts.push(label(scene, CANVAS_W / 2, y, text, MIN_TEXT, COLOR.dim).setOrigin(0.5).setWordWrapWidth(W - 50));
    });
    const readyAt = performance.now() + TAP_GUARD_MS;
    const place = (row, x, y, w) => {
      const { text, onTap, main } = row;
      if (row.slider) { this.parts.push(...new Slider(scene, x, y, w, rowH, row).parts); return; }
      const tap = b => { if (performance.now() > readyAt) onTap(b); };
      const button = new Button(scene, x, y, w, rowH, text, tap, main);
      button.text.setWordWrapWidth(w - 20);
      if (row.lit) button.box.setStrokeStyle(4, COLOR.health);
      this.parts.push(button.box, button.text);
      if (main) this.press = e => { if (!e.repeat) tap(button); };
    };
    buttons.forEach((row, i) => {
      const list = [row].flat(), w = (rowW - GAP * (list.length - 1)) / list.length;
      list.forEach((one, n) => place(one, CANVAS_W / 2 - rowW / 2 + n * (w + GAP), top + 120 + textH + i * (rowH + GAP), w));
    });
    this.parts.forEach((part, i) => part.setScrollFactor(0).setDepth(DEPTH.overlay + i * 0.01));
    if (this.press) scene.input.keyboard.on('keydown-ENTER', this.press).on('keydown-SPACE', this.press);
  }

  destroy() {
    this.parts.forEach(p => p.destroy());
    if (this.press) this.scene.input.keyboard.off('keydown-ENTER', this.press).off('keydown-SPACE', this.press);
  }
}

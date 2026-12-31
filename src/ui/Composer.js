// The text box: a chosen prompt types itself here, above exactly what it buys.
import { CLEAR_NAMES, COLOR, CANVAS_W, CHAT, MIN_TEXT } from '../data/constants.js';
import { label } from './Button.js';

const PAD = 20, INNER = 16, STRIP_H = 72, NAMES_W = 110;
const HINT = 'Tap a prompt to see what it does.';

const promptText = p => (p.lines ? Object.values(p.lines).join('\n') : p.text);
const NAMES = Object.values(CLEAR_NAMES).map(name => `${name}:`).join('\n');

export default class Composer {
  constructor(scene, y, h) {
    const mid = CANVAS_W / 2, w = CANVAS_W - PAD * 2, stripY = y + h - STRIP_H;
    this.box = scene.add.rectangle(mid, y + h / 2, w, h, COLOR.scrim).setStrokeStyle(2, COLOR.buttonEdge)
      .setInteractive().on('pointerdown', () => this.finish());
    scene.add.rectangle(mid, stripY + STRIP_H / 2, w - 4, STRIP_H - 4, COLOR.button);
    this.text = label(scene, PAD + INNER, y + 12, HINT, MIN_TEXT, COLOR.dim).setAlign('left')
      .setWordWrapWidth(w - INNER * 2).setLineSpacing(4);
    this.names = label(scene, PAD + INNER, y + 12, '', MIN_TEXT, COLOR.accent).setAlign('left').setLineSpacing(4);
    this.gain = label(scene, PAD + INNER, stripY + 9, '', MIN_TEXT, COLOR.good);
    this.loss = label(scene, PAD + INNER, stripY + 37, '', MIN_TEXT, COLOR.bad);
    this.cost = label(scene, CANVAS_W - PAD - INNER, stripY + 37, '', MIN_TEXT, COLOR.accent).setOrigin(1, 0);
    this.full = '';
    this.shown = 0;
  }

  // strip is { gain, loss, cost }, all plain text.
  show(prompt, strip) {
    this.full = promptText(prompt);
    this.shown = 0;
    this.names.setText(prompt.lines ? NAMES : '');
    this.text.setX(PAD + INNER + (prompt.lines ? NAMES_W : 0));
    this.text.setText('').setColor(prompt.style === 'jailbreak' ? COLOR.bad : COLOR.text);
    this.gain.setText(strip.gain);
    this.loss.setText(strip.loss);
    this.cost.setText(strip.cost);
  }

  clear(hint = HINT) {
    this.full = '';
    this.shown = 0;
    this.names.setText('');
    this.text.setX(PAD + INNER).setText(hint).setColor(COLOR.dim);
    [this.gain, this.loss, this.cost].forEach(t => t.setText(''));
  }

  finish() { this.#reveal(this.full.length); }

  update(ms) {
    if (this.shown < this.full.length) this.#reveal(this.shown + this.full.length * ms / CHAT.typeMs);
  }

  #reveal(count) {
    if (!this.full) return;
    this.shown = Math.min(this.full.length, count);
    this.text.setText(this.full.slice(0, Math.ceil(this.shown)));
  }
}

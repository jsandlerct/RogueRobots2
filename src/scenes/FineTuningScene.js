// Between runs: spend tokens on upgrades that stay.
import Phaser from 'phaser';
import { CANVAS_W, COLOR, MIN_TEXT } from '../data/constants.js';
import { music } from '../systems/music.js';
import tuning from '../data/tuning.json';
import { profile } from '../systems/profile.js';
import Button, { label } from '../ui/Button.js';

const PAD = 20, ROWS_Y = 112, ROW_H = 70, GAP = 6, NOTE_Y = 804, BUTTONS_Y = 878, BUTTON_H = 66;

export default class FineTuningScene extends Phaser.Scene {
  constructor() { super('FineTuningScene'); }

  create() {
    music.play(this, 'title');
    label(this, PAD, 18, 'FINE-TUNING', 36, COLOR.accent);
    label(this, PAD, 66, 'Retrain Punchbot. These upgrades stay.', 24, COLOR.dim);
    this.tokens = label(this, CANVAS_W - PAD, 24, '', 28).setOrigin(1, 0);
    this.rows = tuning.map((item, i) => this.#row(item, ROWS_Y + i * (ROW_H + GAP)));
    this.note = label(this, PAD, NOTE_Y, 'Tap an upgrade, then Train.', MIN_TEXT, COLOR.dim).setAlign('left')
      .setWordWrapWidth(CANVAS_W - PAD * 2);
    const half = (CANVAS_W - PAD * 2 - GAP) / 2;
    this.train = new Button(this, PAD, BUTTONS_Y, half, BUTTON_H, 'Train', () => this.buy());
    new Button(this, PAD + half + GAP, BUTTONS_Y, half, BUTTON_H, 'Start a new run', () => this.scene.start('TrapScene', {}));
    this.input.keyboard.on('keydown-ENTER', e => { if (!e.repeat) this.buy(); });
    this.selected = null;
    this.refresh();
  }

  #row(item, y) {
    const box = this.add.rectangle(CANVAS_W / 2, y + ROW_H / 2, CANVAS_W - PAD * 2, ROW_H, COLOR.button)
      .setInteractive({ useHandCursor: true }).on('pointerdown', () => { this.selected = item; this.refresh(); });
    return {
      item, box,
      name: label(this, PAD + 14, y + 8, item.name, 24),
      what: label(this, PAD + 14, y + 38, item.what, MIN_TEXT, COLOR.dim),
      level: label(this, CANVAS_W - PAD - 14, y + 8, '', MIN_TEXT, COLOR.dim).setOrigin(1, 0),
      cost: label(this, CANVAS_W - PAD - 14, y + 38, '', MIN_TEXT).setOrigin(1, 0),
    };
  }

  buy() {
    if (!this.selected) return;
    const { id, name } = this.selected;
    const done = profile.buy(id);
    this.refresh();
    if (done) this.note.setText(`${name}: training complete. Loss went down. Punching went up.`);
  }

  refresh() {
    this.tokens.setText(`Tokens: ${profile.tokens}`);
    for (const { item, box, name, level, cost } of this.rows) {
      const price = profile.cost(item.id), chosen = item === this.selected;
      level.setText(`Trained ${profile.levels[item.id]} of ${item.costs.length}`);
      cost.setText(price === null ? 'Complete' : `${price} tokens`)
        .setColor(price === null ? COLOR.good : price <= profile.tokens ? COLOR.accent : COLOR.dim);
      name.setColor(price === null || price <= profile.tokens ? COLOR.text : COLOR.dim);
      box.setFillStyle(chosen ? COLOR.buttonOn : COLOR.button).setStrokeStyle(chosen ? 4 : 2, chosen ? COLOR.rackEdge : COLOR.buttonEdge);
    }
    const price = this.selected && profile.cost(this.selected.id), able = Boolean(price) && price <= profile.tokens;
    if (this.selected) {
      const missing = price && !able ? ` You need ${price - profile.tokens} more.` : '';
      this.note.setText(`${this.selected.note}${missing}`);
    }
    [this.train.box, this.train.text].forEach(p => p.setAlpha(able ? 1 : 0.4));
    this.train.setText(able ? `Train (${price} tokens)` : 'Train');
  }
}

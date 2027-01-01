// Punchbot's "model card": every stat with its rank and real value, plus a preview of a choice.
import { COLOR, CANVAS_W, MENU_BUTTON, MIN_TEXT } from '../data/constants.js';
import { describe, describeChange } from '../core/Stats.js';
import { label } from './Button.js';

const PAD = 20, TOP = 12, HEAD = 48, ROW = 31;
const X = { name: 34, rank: 214, value: 252 };
const UP = '#5dffb0', DOWN = '#ff6a5a';

export default class StatsPanel {
  constructor(scene, run, stats) {
    Object.assign(this, { run, stats });
    const h = HEAD + ROW * Object.keys(stats).length + 12;
    this.bottom = TOP + h;
    scene.add.rectangle(CANVAS_W / 2, TOP + h / 2, CANVAS_W - PAD * 2, h, COLOR.button).setStrokeStyle(2, COLOR.buttonEdge);
    label(scene, X.name, TOP + 10, 'MODEL CARD: PUNCHBOT', 24, COLOR.accent);
    this.points = label(scene, CANVAS_W - MENU_BUTTON.right - MENU_BUTTON.w - 20, TOP + 10, '', 24).setOrigin(1, 0);
    this.rows = Object.entries(stats).map(([id, stat], i) => {
      const y = TOP + HEAD + i * ROW;
      label(scene, X.name, y, stat.name, MIN_TEXT);
      return {
        id,
        rank: label(scene, X.rank, y, '', MIN_TEXT),
        value: label(scene, X.value, y, '', MIN_TEXT),
        change: label(scene, CANVAS_W - PAD - 14, y, '', MIN_TEXT).setOrigin(1, 0),
      };
    });
    this.show();
  }

  // Previews an effect: gains turn green and losses red. Leave it out to show the present. With
  // done, the effect has already happened. With unsure, it may turn out differently.
  show(effect = {}, { done = false, unsure = false } = {}) {
    this.points.setText(`Points: ${this.run.points}`);
    for (const { id, rank, value, change } of this.rows) {
      const stat = this.stats[id], by = effect[id] ?? 0;
      const color = by > 0 ? UP : by < 0 ? DOWN : COLOR.text;
      const now = this.run.ranks[id] + (done ? 0 : by);
      rank.setText(now).setColor(color);
      value.setText(describe(stat, now)).setColor(color);
      change.setText(by ? describeChange(stat, by) + (unsure ? ' ?' : '') : '').setColor(color);
    }
  }
}

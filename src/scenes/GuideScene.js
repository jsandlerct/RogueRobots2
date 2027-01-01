// The robot guide: every type with its numbers, its special ability and Promptimus's tip.
// Opens from the title, or over the game menu.
import Phaser from 'phaser';
import { CANVAS_W, CANVAS_H, COLOR, DEPTH, MIN_TEXT } from '../data/constants.js';
import enemies from '../data/enemies.json';
import guide from '../data/guide.json';
import story from '../data/story.json';
import waves from '../data/waves.json';
import { ability, facts, isMet } from '../core/Guide.js';
import { profile } from '../systems/profile.js';
import Button, { heading, label } from '../ui/Button.js';
import Portrait from '../ui/Portrait.js';
import Stage from '../ui/Stage.js';

const PAD = 20, W = CANVAS_W - PAD * 2, MID = CANVAS_W / 2;
const BOX_Y = 84, BOX_H = 462, PICTURE_W = 270, FEET_Y = BOX_Y + 262, FACTS_X = PAD + PICTURE_W + 16, FACTS_Y = BOX_Y + 72, FACT_H = 30;
const COLS = 5, GAP = 8, GRID_Y = BOX_Y + BOX_H + 12, CELL_W = (W - GAP * (COLS - 1)) / COLS, CELL_H = 96;
const BUTTON_Y = 876, BUTTON_H = 68;
const IDS = Object.keys(enemies);

export default class GuideScene extends Phaser.Scene {
  constructor() { super('GuideScene'); }

  // over names a paused scene to go back to. Without one, the title comes next.
  init({ over = null }) { this.over = over; }

  create() {
    this.scene.bringToTop();
    this.add.rectangle(MID, CANVAS_H / 2, CANVAS_W, CANVAS_H, COLOR.bg).setDepth(-1);
    profile.refresh();
    this.known = new Set(IDS.filter(id => isMet(id, profile, waves)));
    heading(this, MID, 44, 'KNOW YOUR ROBOTS', 46);
    this.add.rectangle(MID, BOX_Y + BOX_H / 2, W, BOX_H, COLOR.rack).setStrokeStyle(3, COLOR.buttonEdge);
    this.stage = new Stage(this);
    this.stage.floor(BOX_Y + 160, FEET_Y + 30, PICTURE_W - 12, { x: PAD + 12, tile: 52 });

    this.name = heading(this, FACTS_X, BOX_Y + 36, '', 38).setOrigin(0, 0.5);
    this.rows = facts(IDS[0], enemies[IDS[0]], waves).map(([name], i) => {
      label(this, FACTS_X, FACTS_Y + i * FACT_H, name, 24, COLOR.dim);
      return label(this, FACTS_X + 170, FACTS_Y + i * FACT_H, '', 24);
    });
    this.what = label(this, PAD + 18, BOX_Y + 304, '', 26).setAlign('left').setWordWrapWidth(W - 36);
    new Portrait(this, PAD + 44, BOX_Y + 424, 26).show(story.promptimus);
    this.tip = label(this, PAD + 84, BOX_Y + 424, '', MIN_TEXT, COLOR.dim).setOrigin(0, 0.5).setAlign('left').setWordWrapWidth(W - 100);

    this.cells = IDS.map((id, i) => this.#cell(id, i));
    new Button(this, PAD, BUTTON_Y, W, BUTTON_H, 'Done', () => this.close(), true);
    const on = (keys, act) => keys.forEach(key => this.input.keyboard.on(`keydown-${key}`, act));
    on(['LEFT', 'A'], () => this.step(-1));
    on(['RIGHT', 'D'], () => this.step(1));
    on(['UP', 'W'], () => this.step(-COLS));
    on(['DOWN', 'S'], () => this.step(COLS));
    on(['ESC', 'ENTER', 'SPACE'], e => { if (!e.repeat) this.close(); });
    this.robot = null;
    this.select(IDS.find(id => this.known.has(id)) ?? IDS[0]);
  }

  #cell(id, i) {
    const x = PAD + (i % COLS) * (CELL_W + GAP), y = GRID_Y + Math.floor(i / COLS) * (CELL_H + GAP);
    const box = this.add.rectangle(x + CELL_W / 2, y + CELL_H / 2, CELL_W, CELL_H, COLOR.button).setStrokeStyle(2, COLOR.buttonEdge)
      .setInteractive({ useHandCursor: true }).on('pointerdown', () => this.select(id));
    this.#show(id, x + CELL_W / 2, y + CELL_H - 30, 0.42);
    label(this, x + CELL_W / 2, y + CELL_H - 16, this.known.has(id) ? enemies[id].name : '???', MIN_TEXT).setOrigin(0.5);
    return { id, box };
  }

  // Every robot at the same height, whatever its size in the game. One not met yet is only a dark shape.
  #show(id, x, y, size) {
    const robot = this.stage.robot(id, x, y, size / enemies[id].scale);
    if (!this.known.has(id)) robot.sprite.setTint(COLOR.scrim).setTintMode(Phaser.TintModes.FILL);
    return robot;
  }

  step(by) { this.select(IDS[(IDS.indexOf(this.selected) + by + IDS.length) % IDS.length]); }

  select(id) {
    if (this.selected === id && this.robot) return;
    this.selected = id;
    const known = this.known.has(id);
    this.robot?.destroy();
    this.robot = this.#show(id, PAD + PICTURE_W / 2, FEET_Y, 1.45).setDepth(DEPTH.hud);
    if (known) this.stage.march(this.robot);
    this.name.setText(known ? enemies[id].name : '???');
    facts(id, enemies[id], waves).forEach(([, value], i) => this.rows[i].setText(known ? value : '?'));
    this.what.setText(known ? ability(guide[id], enemies[id]) : story.unmet.what);
    this.tip.setText(known ? story.robots[id] : story.unmet.tip);
    for (const cell of this.cells) {
      const chosen = cell.id === id;
      cell.box.setFillStyle(chosen ? COLOR.buttonOn : COLOR.button).setStrokeStyle(chosen ? 4 : 2, chosen ? COLOR.rackEdge : COLOR.buttonEdge);
    }
  }

  close() {
    if (!this.over) { this.scene.start('TitleScene'); return; }
    this.scene.resume(this.over);
    this.scene.stop();
  }
}

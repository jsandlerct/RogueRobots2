// Score line above the room and the sandbox buttons below it.
import { COLOR, CANVAS_W, PANEL_Y, PLAYTEST, DEPTH, ROOM_Y } from '../data/constants.js';
import { saveSettings } from '../core/Settings.js';
import Button, { label } from './Button.js';

const PAD = 20, GAP = 8, COLS = 4, H = 84;
const W = (CANVAS_W - PAD * 2 - GAP * (COLS - 1)) / COLS;
const onOff = on => (on ? 'on' : 'off');

export default class PlaytestPanel {
  constructor(scene, layoutName) {
    this.scene = scene;
    scene.add.rectangle(CANVAS_W / 2, (ROOM_Y - 20) / 2, CANVAS_W, ROOM_Y - 20, COLOR.bg).setDepth(DEPTH.hud).setScrollFactor(0);
    this.score = label(scene, PAD, 16, '', 26);
    label(scene, CANVAS_W - PAD, 16, layoutName, 26, COLOR.dim).setOrigin(1, 0);
    const at = (col, row) => [PAD + col * (W + GAP), PANEL_Y + 6 + row * (H + GAP), W, H];
    const add = (col, row, text, tap) => new Button(scene, ...at(col, row), text, tap);

    add(0, 0, `Drop ${PLAYTEST.crowdSize}\nBugs`, () => scene.dropCrowd());
    add(1, 0, 'Next\nroom', () => scene.nextLayout());
    this.#stat(add, 2, 0, 'Power', 'attackPower');
    add(0, 1, `Squads\n${onOff(scene.squads)}`, b => {
      scene.squads = !scene.squads;
      b.setText(`Squads\n${onOff(scene.squads)}`);
    });
    this.#toggle(add, 1, 1, 'Sound', 'sound');
    this.#stat(add, 2, 1, 'Speed', 'attackSpeed');
    this.showScore(scene.score);
  }

  // Tapping the first button lowers a stat, the second raises it. Both show the rank.
  #stat(add, col, row, name, stat) {
    const bot = this.scene.bot;
    const refresh = () => {
      down.setText(`${name}\n${bot.ranks[stat]}  -`);
      up.setText(`${name}\n${bot.ranks[stat]}  +`);
    };
    const down = add(col, row, '', () => { bot.changeRank(stat, -1); refresh(); });
    const up = add(col + 1, row, '', () => { bot.changeRank(stat, 1); refresh(); });
    refresh();
  }

  #toggle(add, col, row, name, key) {
    const { settings } = this.scene;
    add(col, row, `${name}\n${onOff(settings[key])}`, b => {
      settings[key] = !settings[key];
      saveSettings(settings);
      b.setText(`${name}\n${onOff(settings[key])}`);
    });
  }

  showScore({ kills, best }) { this.score.setText(`Destroyed ${kills}   Best chain ${best}`); }
}

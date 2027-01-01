// How to Play: short pages with a moving picture each. Opens from the title, or over the game menu.
import Phaser from 'phaser';
import { CANVAS_W, CANVAS_H, COLOR, MIN_TEXT, RUN, TRAP } from '../data/constants.js';
import pages from '../data/howto.json';
import story from '../data/story.json';
import waves from '../data/waves.json';
import Button, { heading, label } from '../ui/Button.js';
import HowToArt from '../ui/HowToArt.js';
import Portrait from '../ui/Portrait.js';

const PAD = 20, TEXT_Y = 528, LINE_GAP = 16, FACE_Y = 808, BUTTONS_Y = 874, BUTTON_H = 70, GAP = 10;

export default class HowToScene extends Phaser.Scene {
  constructor() { super('HowToScene'); }

  // over names a paused scene to go back to. Without one, the title comes next.
  init({ page = 0, over = null }) { Object.assign(this, { page, over }); }

  create() {
    const { show, title, lines, quip, keys, touch } = pages[this.page], mid = CANVAS_W / 2, last = this.page === pages.length - 1;
    this.scene.bringToTop();
    this.add.rectangle(mid, CANVAS_H / 2, CANVAS_W, CANVAS_H, COLOR.bg).setDepth(-1);
    label(this, PAD, 18, 'How to Play', MIN_TEXT, COLOR.dim);
    label(this, CANVAS_W - PAD, 18, `${this.page + 1} of ${pages.length}`, MIN_TEXT, COLOR.dim).setOrigin(1, 0);
    heading(this, mid, 84, title, 50);
    const desktop = this.sys.game.device.os.desktop;
    new HowToArt(this, show, desktop);

    const facts = { waves: waves.length, offers: TRAP.offers, repair: RUN.repair, points: RUN.pointsPerWave, move: desktop ? keys : touch };
    let y = TEXT_Y;
    for (const line of lines) {
      const words = label(this, PAD + 10, y, line.replace(/\{(\w+)\}/g, (_, key) => facts[key]), 28).setAlign('left').setWordWrapWidth(CANVAS_W - PAD * 2 - 20);
      y += words.height + LINE_GAP;
    }
    new Portrait(this, PAD + 40, FACE_Y, 30).show(story.promptimus);
    label(this, PAD + 90, FACE_Y, quip, 24, COLOR.dim).setOrigin(0, 0.5).setAlign('left').setWordWrapWidth(CANVAS_W - PAD * 2 - 100);

    const half = (CANVAS_W - PAD * 2 - GAP) / 2;
    new Button(this, PAD, BUTTONS_Y, half, BUTTON_H, this.page ? 'Back' : 'Close', () => this.turn(-1));
    new Button(this, PAD + half + GAP, BUTTONS_Y, half, BUTTON_H, last ? 'Got it' : 'Next', () => this.turn(1), true);
    const on = (keyList, act) => keyList.forEach(key => this.input.keyboard.on(`keydown-${key}`, e => { if (!e.repeat) act(); }));
    on(['ENTER', 'SPACE', 'RIGHT', 'D'], () => this.turn(1));
    on(['LEFT', 'A'], () => { if (this.page) this.turn(-1); });
    on(['ESC'], () => this.close());
  }

  turn(by) {
    const page = this.page + by;
    if (pages[page]) this.scene.restart({ page, over: this.over });
    else this.close();
  }

  close() {
    if (!this.over) { this.scene.start('TitleScene'); return; }
    this.scene.resume(this.over);
    this.scene.stop();
  }
}

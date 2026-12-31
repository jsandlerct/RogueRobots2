import Phaser from 'phaser';
import { version } from '../../package.json';
import { CANVAS_W, COLOR, MIN_TEXT } from '../data/constants.js';
import { profile, runSave } from '../systems/profile.js';
import { music } from '../systems/music.js';
import { loadSettings } from '../core/Settings.js';
import { settingsRows } from '../ui/settingsMenu.js';
import Overlay from '../ui/Overlay.js';
import Button, { label } from '../ui/Button.js';

export default class TitleScene extends Phaser.Scene {
  constructor() { super('TitleScene'); }

  create() {
    const mid = CANVAS_W / 2;
    label(this, mid, 150, 'ROGUE ROBOTS 2', 34, COLOR.dim).setOrigin(0.5);
    label(this, mid, 235, "PUNCHBOT'S\nLAST STAND", 68, COLOR.accent).setOrigin(0.5);
    label(this, CANVAS_W - 20, 16, import.meta.env.VITE_LABEL ?? `v${version.replace(/\.0$/, '')}`, MIN_TEXT, COLOR.dim).setOrigin(1, 0);
    this.add.sprite(mid - 30, 480, 'punchbot', 8).setScale(2);
    const bug = this.add.sprite(mid + 215, 470, 'bug', 0).setTint(COLOR.enemy).setScale(0.9);
    this.tweens.add({ targets: bug, angle: 360, x: '+=30', y: '-=20', duration: 1600, repeat: -1, ease: 'Linear', yoyo: false });
    label(this, mid, 660, 'Keep the robots away from the server for 15 waves.\nMove: WASD, arrow keys, or drag on the room.\nPunchbot punches on his own.', 22, COLOR.dim).setOrigin(0.5);
    profile.refresh();
    const { bestWave, bestChain, tokens } = profile;
    if (bestWave) label(this, mid, 728, `Best wave cleared: ${bestWave}   Longest chain: ${bestChain}`, 22).setOrigin(0.5);
    const intro = { title: 'INCOMING CALL', lines: 'intro', button: 'Defend the server', next: { scene: 'TrapScene' } };
    const start = () => {
      if (this.menu) return;
      if (profile.seenIntro) { this.scene.start('TrapScene', {}); return; }
      profile.introSeen();
      this.scene.start('StoryScene', intro);
    };
    const saved = runSave.load();
    const go = () => { if (!this.menu) this.scene.start(saved.scene, { run: saved.run }); };
    if (saved) {
      new Button(this, mid - 240, 756, 320, 72, `Continue wave ${saved.run.wave}`, go);
      let asked = false;                 // a new run replaces the saved one, so the first tap only asks
      new Button(this, mid + 94, 756, 146, 72, 'New run', button => {
        if (asked) start();
        asked = true;
        button.setText('End old run?');
      });
    } else new Button(this, mid - 240, 756, 480, 72, 'Start', start);
    new Button(this, mid - 240, 838, 320, 62, `Fine-Tuning (${tokens} tokens)`, () => this.scene.start('FineTuningScene'));
    new Button(this, mid + 94, 838, 146, 62, 'Settings', () => this.settings(intro));
    label(this, mid, 932, 'Original music by Sophia Sandler', MIN_TEXT, COLOR.dim).setOrigin(0.5);
    this.menu = null;
    this.input.keyboard.on('keydown-ENTER', saved ? go : start).on('keydown-SPACE', saved ? go : start);
    music.play(this, 'title');
  }

  settings(intro) {
    if (this.menu) return;
    const close = () => { this.menu.destroy(); this.time.delayedCall(0, () => { this.menu = null; }); };
    this.menu = new Overlay(this, {
      title: 'SETTINGS',
      buttons: [...settingsRows(this, loadSettings()),
        { text: 'Watch the intro again', onTap: () => this.scene.start('StoryScene', intro) },
        { text: 'Done', main: true, onTap: close }],
    });
  }
}

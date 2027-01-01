import Phaser from 'phaser';
import { version } from '../../package.json';
import { CANVAS_W, COLOR, MIN_TEXT } from '../data/constants.js';
import { profile, runSave } from '../systems/profile.js';
import { music } from '../systems/music.js';
import { loadSettings } from '../core/Settings.js';
import { settingsRows } from '../ui/settingsMenu.js';
import { musicMenu } from '../ui/musicMenu.js';
import Overlay from '../ui/Overlay.js';
import Button, { heading, label } from '../ui/Button.js';
import TitleArt from '../ui/TitleArt.js';
import { VICTORY_SAMPLE } from './VictoryScene.js';

const LEFT = 70, WIDTH = 580;

export default class TitleScene extends Phaser.Scene {
  constructor() { super('TitleScene'); }

  create() {
    const mid = CANVAS_W / 2;
    new TitleArt(this);
    label(this, mid, 44, 'ROGUE ROBOTS 2', 30).setOrigin(0.5);
    const logo = [heading(this, mid, 112, 'PUNCHBOT’S', 92), heading(this, mid, 208, 'LAST STAND', 92)];
    logo.forEach((line, i) => this.tweens.add({ targets: line, scale: { from: 1.6, to: 1 }, alpha: { from: 0, to: 1 }, delay: i * 180, duration: 260, ease: 'Quad.easeIn' }));
    label(this, CANVAS_W - 16, 12, import.meta.env.VITE_LABEL ?? `v${version.replace(/\.0$/, '')}`, MIN_TEXT, COLOR.dim).setOrigin(1, 0);
    profile.refresh();
    const { bestWave, bestChain, tokens } = profile;
    label(this, mid, 678, bestWave ? `Best wave cleared: ${bestWave}   Longest chain: ${bestChain}` : '15 waves. One server. One very large fist.', 24).setOrigin(0.5);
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
      new Button(this, LEFT, 706, 384, 76, `Continue wave ${saved.run.wave}`, go, true);
      let asked = false;                 // a new run replaces the saved one, so the first tap only asks
      new Button(this, LEFT + 394, 706, 186, 76, 'New run', button => {
        if (asked) start();
        asked = true;
        button.setText('End old run?');
      });
    } else new Button(this, LEFT, 706, WIDTH, 76, 'Start', start, true);
    const open = (scene, data) => () => { if (!this.menu) this.scene.start(scene, data); };
    new Button(this, LEFT, 792, 384, 62, 'How to Play', open('HowToScene', {}));
    new Button(this, LEFT + 394, 792, 186, 62, 'Settings', () => this.settings(intro));
    new Button(this, LEFT, 864, 384, 52, `Fine-Tuning (${tokens} tokens)`, open('FineTuningScene'));
    new Button(this, LEFT + 394, 864, 186, 52, 'Robots', open('GuideScene', {}));
    label(this, mid, 938, 'Title music by Sophia Sandler', MIN_TEXT, COLOR.dim).setOrigin(0.5);
    if (import.meta.env.VITE_LABEL) label(this, 16, 12, 'See victory', MIN_TEXT, COLOR.dim)      // test builds only
      .setInteractive({ useHandCursor: true }).on('pointerdown', open('VictoryScene', VICTORY_SAMPLE));
    this.menu = null;
    this.input.keyboard.on('keydown-ENTER', saved ? go : start).on('keydown-SPACE', saved ? go : start);
    music.play(this, 'title');
  }

  settings(intro) {
    if (this.menu) return;
    const settings = loadSettings();
    const close = () => { this.menu.destroy(); this.time.delayedCall(0, () => { this.menu = null; }); };
    this.menu = new Overlay(this, {
      title: 'SETTINGS',
      buttons: [...settingsRows(this, settings, () => this.#pickMusic(settings, intro)),
        { text: 'Watch the intro again', onTap: () => this.scene.start('StoryScene', intro) },
        { text: 'Done', main: true, onTap: close }],
    });
  }

  #pickMusic(settings, intro) {
    const show = menu => { this.menu?.destroy(); this.menu = menu; };
    musicMenu(this, settings, show, () => {
      show(null);
      music.play(this, 'title');
      this.settings(intro);
    });
  }
}

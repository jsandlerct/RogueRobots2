import Phaser from 'phaser';
import { CANVAS_W, COLOR } from '../data/constants.js';
import { profile } from '../systems/profile.js';
import Button, { label } from '../ui/Button.js';

export default class TitleScene extends Phaser.Scene {
  constructor() { super('TitleScene'); }

  create() {
    const mid = CANVAS_W / 2;
    label(this, mid, 150, 'ROGUE ROBOTS 2', 34, COLOR.dim).setOrigin(0.5);
    label(this, mid, 235, "PUNCHBOT'S\nLAST STAND", 68, COLOR.accent).setOrigin(0.5);
    this.add.sprite(mid - 30, 480, 'punchbot', 8).setScale(2);
    const bug = this.add.sprite(mid + 215, 470, 'bug', 0).setTint(COLOR.enemy).setScale(0.9);
    this.tweens.add({ targets: bug, angle: 360, x: '+=30', y: '-=20', duration: 1600, repeat: -1, ease: 'Linear', yoyo: false });
    label(this, mid, 660, 'Keep the robots away from the server for 15 waves.\nMove: WASD, arrow keys, or drag on the room.\nPunchbot punches on his own.', 22, COLOR.dim).setOrigin(0.5);
    const { bestWave, bestChain, tokens } = profile;
    if (bestWave) label(this, mid, 728, `Best wave cleared: ${bestWave}   Longest chain: ${bestChain}`, 22).setOrigin(0.5);
    const start = () => this.scene.start('TrapScene', {});
    new Button(this, mid - 200, 760, 400, 76, 'Start', start);
    new Button(this, mid - 200, 850, 400, 66, `Fine-Tuning (${tokens} tokens)`, () => this.scene.start('FineTuningScene'));
    this.input.keyboard.once('keydown-ENTER', start).once('keydown-SPACE', start);
  }
}

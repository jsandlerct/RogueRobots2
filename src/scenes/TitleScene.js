import Phaser from 'phaser';
import { CANVAS_W, CANVAS_H, COLOR } from '../data/constants.js';
import { label } from '../ui/Button.js';

export default class TitleScene extends Phaser.Scene {
  constructor() { super('TitleScene'); }

  create() {
    const mid = CANVAS_W / 2;
    label(this, mid, 150, 'ROGUE ROBOTS 2', 34, COLOR.dim).setOrigin(0.5);
    label(this, mid, 235, "PUNCHBOT'S\nLAST STAND", 68, COLOR.accent).setOrigin(0.5);
    this.add.sprite(mid - 30, 480, 'punchbot', 8).setScale(2);
    const bug = this.add.sprite(mid + 215, 470, 'bug', 0).setTint(COLOR.enemy).setScale(0.9);
    this.tweens.add({ targets: bug, angle: 360, x: '+=30', y: '-=20', duration: 1600, repeat: -1, ease: 'Linear', yoyo: false });
    label(this, mid, 690, 'Playtest build: waves 1 to 5, upgrades and traps', 26).setOrigin(0.5);
    label(this, mid, 752, 'Keep the robots away from the server.\nMove: WASD, arrow keys, or drag on the room.\nPunchbot punches on his own.', 22, COLOR.dim).setOrigin(0.5);
    const go = label(this, mid, 870, '[ Click or tap to start ]', 30, COLOR.accent).setOrigin(0.5);
    this.tweens.add({ targets: go, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 });
    this.add.zone(mid, CANVAS_H / 2, CANVAS_W, CANVAS_H).setInteractive()
      .once('pointerup', () => this.scene.start('TrapScene', {}));
    this.input.keyboard.once('keydown', () => this.scene.start('TrapScene', {}));
  }
}

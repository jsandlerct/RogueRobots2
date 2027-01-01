// The run is won: Punchbot on a heap of wrecks, and the run's numbers counting up. The ending comes next.
import Phaser from 'phaser';
import { CANVAS_W, CANVAS_H, COLOR, DEPTH, MIN_TEXT, VICTORY } from '../data/constants.js';
import waves from '../data/waves.json';
import { loadSettings } from '../core/Settings.js';
import AudioSystem from '../systems/AudioSystem.js';
import { music } from '../systems/music.js';
import Button, { heading, label } from '../ui/Button.js';
import Stage from '../ui/Stage.js';

const MID = CANVAS_W / 2, PAD = 20, HERO_Y = 500, ROWS_Y = 600, ROW_H = 38, RANKS_Y = 778, QUOTE_Y = 850, BUTTON_Y = 886, BUTTON_H = 64;
const TAP_GUARD_MS = 600;              // ignore taps left over from the fight
const RANKS = [['attackPower', 'Power'], ['attackSpeed', 'Speed'], ['moveSpeed', 'Move'], ['trapCapacity', 'Slots'], ['trapPower', 'Traps']];
// The heap: [type, x from the middle, y from Punchbot's feet, size, turn]
const HEAP = [
  ['tankbot', -128, 62, 0.72, 0.5], ['cannonbot', 130, 66, 0.66, -0.4], ['punchbot', -205, 74, 0.62, 1.5], ['zapbot', 212, 76, 0.66, -1.6],
  ['punchbot', 62, 54, 0.66, 1.4], ['bug', -58, 48, 0.8, 2.9], ['spambot', 168, 82, 0.8, 3.3], ['bug', -262, 84, 0.7, 2.7],
  ['boombot', 8, 74, 0.8, -1.2], ['bug', 272, 86, 0.7, 3.5], ['spambot', -140, 88, 0.8, 0.3],
];

// For looking at this screen in a test build. Nothing of it is saved.
export const VICTORY_SAMPLE = {
  kills: 612, bestChain: 17, newBest: true, health: 64, maxHealth: 125, tokens: 20, owned: 26,
  ranks: { attackPower: 8, attackSpeed: 6, moveSpeed: 5, trapCapacity: 3, trapPower: 6 }, quote: 'Sauron: “The tower is falling. Who approved this tower?”',
};

export default class VictoryScene extends Phaser.Scene {
  constructor() { super('VictoryScene'); }

  // newBest: the chain beat the record. owned: all tokens the player has now.
  init(result) { this.result = result; }

  create() {
    music.play(this, 'victory');
    const settings = loadSettings();
    this.audio = new AudioSystem(this, settings);
    this.stage = new Stage(this);
    this.#sky();
    this.#hero();
    const title = [heading(this, MID, 74, 'THE SERVER', 96), heading(this, MID, 176, 'HOLDS!', 112, COLOR.good)];
    title.forEach((line, i) => {
      line.setAlpha(0);
      this.tweens.add({ targets: line, scale: { from: 2.2, to: 1 }, alpha: 1, delay: 150 + i * 260, duration: 220, ease: 'Quad.easeIn',
        onComplete: () => { this.audio.play('clang', 0.8, i * 3); if (settings.shake) this.cameras.main.shake(120, 0.006); } });
    });
    label(this, MID, 250, `All ${waves.length} waves cleared`, 26).setOrigin(0.5).setStroke(COLOR.darkText, 6);
    this.#numbers();
    label(this, MID, QUOTE_Y, this.result.quote, MIN_TEXT, COLOR.dim).setOrigin(0.5).setWordWrapWidth(CANVAS_W - PAD * 2);

    const readyAt = this.time.now + TAP_GUARD_MS;
    const go = () => { if (this.time.now > readyAt) this.scene.start('StoryScene', {
      title: 'ALL FLOORS CLEAR', lines: 'ending', track: 'victory', button: 'Fine-Tuning: spend tokens', next: { scene: 'FineTuningScene' },
    }); };
    new Button(this, PAD, BUTTON_Y, CANVAS_W - PAD * 2, BUTTON_H, 'Continue', go, true);
    const key = e => { if (!e.repeat) go(); };
    this.input.keyboard.on('keydown-ENTER', key).on('keydown-SPACE', key);
  }

  update(_, ms) { this.rays.angle += VICTORY.raySpeed * ms / 1000; }

  // Turning rays of light and falling scrap.
  #sky() {
    this.rays = this.add.graphics({ x: MID, y: HERO_Y - 130 }).setDepth(DEPTH.floor);
    const step = Math.PI * 2 / VICTORY.rays, far = CANVAS_H;
    for (let i = 0; i < VICTORY.rays; i++) {
      const a = i * step, b = a + step / 2;
      this.rays.fillStyle(COLOR.main, i % 2 ? 0.1 : 0.17).fillTriangle(0, 0, Math.cos(a) * far, Math.sin(a) * far, Math.cos(b) * far, Math.sin(b) * far);
    }
    for (let r = 8; r > 0; r--) this.add.circle(MID, HERO_Y - 130, r * 34, COLOR.main, 0.035).setDepth(DEPTH.floor + 0.1);
    this.add.particles(0, -20, 'shard', {
      x: { min: 0, max: CANVAS_W }, speedY: { min: 90, max: 210 }, speedX: { min: -40, max: 40 }, rotate: { start: 0, end: 720 }, lifespan: 7000,
      scale: { min: 0.8, max: 1.5 }, tint: [COLOR.main, COLOR.health, COLOR.rackEdge, COLOR.enemy, COLOR.deluded], frequency: 7000 / VICTORY.confetti, advance: 5000,
    }).setDepth(DEPTH.floor + 0.2);
  }

  #hero() {
    const { stage } = this;
    for (const [type, x, y, size, turn] of HEAP) {
      const wreck = stage.robot(type, MID + x, HERO_Y + y, size, { dark: COLOR.smoke, left: x > 0 });
      wreck.sprite.setRotation(turn).setY(-24);
    }
    const bot = stage.robot('player', MID, HERO_Y, 1.75), feet = bot.y;
    bot.setDepth(stage.depth + HERO_Y + 50);
    bot.sprite.setFrame(7);                                     // the fist in the air
    bot.y = -200;
    this.tweens.add({ targets: bot, y: feet, delay: 620, duration: 260, ease: 'Quad.easeIn', onComplete: () => {
      stage.blast(MID, feet, 1.2);
      this.audio.play('crash', 0.6);
      this.tweens.add({ targets: bot.sprite, scaleY: '*=1.03', duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    } });
  }

  #numbers() {
    const { kills, bestChain, newBest, health, maxHealth, tokens, owned, ranks } = this.result;
    const box = this.add.rectangle(MID, (ROWS_Y + RANKS_Y) / 2 + 12, CANVAS_W - PAD * 2, 236, COLOR.bg, 0.88).setStrokeStyle(2, COLOR.buttonEdge);
    box.setDepth(DEPTH.hud);
    const rows = [
      ['Robots destroyed', kills, String],
      [newBest ? 'Longest chain (new best!)' : 'Longest chain', bestChain, String],
      ['Server health left', health, n => `${n} of ${maxHealth}`],
      ['Tokens earned', tokens, n => `${n} (you have ${owned})`],
    ];
    rows.forEach(([name, value, write], i) => {
      const y = ROWS_Y + i * ROW_H, star = i === 1 && newBest;
      const parts = [label(this, PAD + 24, y, name, 26, star ? COLOR.good : COLOR.dim), label(this, CANVAS_W - PAD - 24, y, write(0), 28, COLOR.accent).setOrigin(1, 0)];
      parts.forEach(part => part.setAlpha(0));
      this.tweens.add({ targets: parts, alpha: 1, delay: VICTORY.firstRowMs + i * VICTORY.rowGapMs, duration: 150 });
      this.tweens.addCounter({ from: 0, to: value, delay: VICTORY.firstRowMs + i * VICTORY.rowGapMs, duration: VICTORY.countMs, ease: 'Quad.easeOut',
        onUpdate: tween => parts[1].setText(write(Math.round(tween.getValue()))),
        onComplete: () => { parts[1].setText(write(value)); this.audio.play('crunch', 0.35, i * 2); } });
    });
    this.add.rectangle(MID, RANKS_Y - 22, CANVAS_W - PAD * 4, 2, COLOR.buttonEdge).setDepth(DEPTH.hud);
    const columnW = (CANVAS_W - PAD * 2) / RANKS.length;
    RANKS.forEach(([id, name], i) => {
      label(this, PAD + columnW * (i + 0.5), RANKS_Y, `${name} ${ranks[id]}`, 24).setOrigin(0.5);
    });
  }
}

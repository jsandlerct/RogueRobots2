// The bar above the room (wave, time, enemies, server health, pause) and the chat line below it.
import { COLOR, CANVAS_W, CANVAS_H, HUD_H, PANEL_Y, DEPTH, MIN_TEXT } from '../data/constants.js';
import story from '../data/story.json';
import { healthColor } from '../systems/ServerView.js';
import Button, { label } from './Button.js';
import Portrait from './Portrait.js';

const PAD = 20, PAUSE_W = 56, BAR_H = 22, BAR_Y = 36;
const BAR_W = CANVAS_W - PAD * 3 - PAUSE_W;
const FACE_R = 34;

export default class Hud {
  constructor(scene, { wave, lastWave, onPause }) {
    const top = scene.add.rectangle(CANVAS_W / 2, HUD_H / 2, CANVAS_W, HUD_H, COLOR.bg);
    const back = scene.add.rectangle(PAD + BAR_W / 2, BAR_Y + BAR_H / 2, BAR_W, BAR_H, COLOR.button);
    this.bar = scene.add.rectangle(PAD, BAR_Y, BAR_W, BAR_H, COLOR.health).setOrigin(0, 0);
    [top, back, this.bar].forEach(r => r.setDepth(DEPTH.hud).setScrollFactor(0));
    label(scene, PAD, 6, `Wave ${wave} of ${lastWave}`, 24, COLOR.accent);
    this.time = label(scene, PAD + BAR_W / 2, 6, '', 24).setOrigin(0.5, 0);
    this.enemies = label(scene, PAD + BAR_W, 6, '', 24).setOrigin(1, 0);
    this.health = label(scene, PAD + BAR_W / 2, BAR_Y + BAR_H / 2, '', MIN_TEXT).setOrigin(0.5).setStroke('#0d1018', 5);
    new Button(scene, CANVAS_W - PAD - PAUSE_W, 5, PAUSE_W, 52, 'II', onPause);

    const textX = PAD + FACE_R * 2 + 18;
    this.scene = scene;
    this.portrait = new Portrait(scene, PAD + FACE_R, PANEL_Y + 62, FACE_R);
    this.speaker = label(scene, textX, PANEL_Y + 16, '', 24);
    this.words = label(scene, textX, PANEL_Y + 48, '', 24).setAlign('left').setWordWrapWidth(CANVAS_W - textX - PAD);
    this.score = label(scene, CANVAS_W / 2, PANEL_Y + 160, '', MIN_TEXT, COLOR.dim).setOrigin(0.5);
    this.shown = {};
  }

  // Puts a line in the panel. The Board brings its picture, which stands where the score was.
  say(speaker, text) {
    this.portrait.show(speaker);
    this.speaker.setText(speaker.name).setTint(Number(speaker.color));
    this.words.setText(text);
    this.scene.tweens.add({ targets: [this.speaker, this.words], alpha: { from: 0.2, to: 1 }, duration: 180 });
    const board = speaker.name === story.board.name;
    if (board) this.#picture();
    this.picture?.setVisible(board);
    this.words.setWordWrapWidth(CANVAS_W - this.words.x - PAD - (board ? this.picture.displayWidth : 0));
    this.score.setVisible(!board);
  }

  #picture() {
    const h = CANVAS_H - PANEL_Y - 24;
    this.picture ??= this.scene.add.image(CANVAS_W - PAD, CANVAS_H, 'board').setOrigin(1, 1)
      .setDepth(DEPTH.hud).setScrollFactor(0);
    this.picture.setScale(h / this.picture.height).setY(CANVAS_H + h);
    this.scene.tweens.add({ targets: this.picture, y: CANVAS_H, duration: 400, ease: 'Back.easeOut' });
  }

  // Text is only redrawn when it changes, because that is slow.
  #set(name, text) {
    if (this.shown[name] === text) return;
    this.shown[name] = text;
    this[name].setText(text);
  }

  update(battle) {
    const { run, director } = battle, share = run.health / run.maxHealth;
    this.#set('time', director.time < 0 ? 'Get ready' : director.waiting ? `${Math.ceil(director.secondsLeft)} s` : 'Finish them');
    this.#set('enemies', `Enemies ${battle.enemiesLeft}`);
    this.#set('health', `Server ${run.health} / ${run.maxHealth}`);
    this.#set('score', `Destroyed ${battle.kills}   Best chain ${battle.bestChain}`);
    this.bar.setScale(share, 1).setFillStyle(healthColor(share));
  }
}

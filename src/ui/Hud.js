// The bar above the room (wave, time, enemies, server health, pause) and the chat line below it.
import { COLOR, CANVAS_W, HUD_H, PANEL_Y, DEPTH, MIN_TEXT } from '../data/constants.js';
import { healthColor } from '../systems/ServerView.js';
import Button, { label } from './Button.js';

const PAD = 20, PAUSE_W = 56, BAR_H = 22, BAR_Y = 36;
const BAR_W = CANVAS_W - PAD * 3 - PAUSE_W;
const FACE_R = 34;

export default class Hud {
  constructor(scene, { wave, lastWave, ai, onPause }) {
    const top = scene.add.rectangle(CANVAS_W / 2, HUD_H / 2, CANVAS_W, HUD_H, COLOR.bg);
    const back = scene.add.rectangle(PAD + BAR_W / 2, BAR_Y + BAR_H / 2, BAR_W, BAR_H, COLOR.button);
    this.bar = scene.add.rectangle(PAD, BAR_Y, BAR_W, BAR_H, COLOR.health).setOrigin(0, 0);
    [top, back, this.bar].forEach(r => r.setDepth(DEPTH.hud).setScrollFactor(0));
    label(scene, PAD, 6, `Wave ${wave} of ${lastWave}`, 24, COLOR.accent);
    this.time = label(scene, PAD + BAR_W / 2, 6, '', 24).setOrigin(0.5, 0);
    this.enemies = label(scene, PAD + BAR_W, 6, '', 24).setOrigin(1, 0);
    this.health = label(scene, PAD + BAR_W / 2, BAR_Y + BAR_H / 2, '', MIN_TEXT).setOrigin(0.5).setStroke('#0d1018', 5);
    new Button(scene, CANVAS_W - PAD - PAUSE_W, 5, PAUSE_W, 52, 'II', onPause);

    const y = PANEL_Y + 62;
    scene.add.circle(PAD + FACE_R, y, FACE_R, COLOR.button).setStrokeStyle(3, Number(ai.color))
      .setDepth(DEPTH.hud).setScrollFactor(0);
    label(scene, PAD + FACE_R, y, ai.name[0], 36).setOrigin(0.5).setTint(Number(ai.color));
    const textX = PAD + FACE_R * 2 + 18;
    label(scene, textX, PANEL_Y + 16, ai.name, 24).setTint(Number(ai.color));
    label(scene, textX, PANEL_Y + 48, ai.opening, 24).setAlign('left').setWordWrapWidth(CANVAS_W - textX - PAD);
    this.score = label(scene, CANVAS_W / 2, PANEL_Y + 160, '', MIN_TEXT, COLOR.dim).setOrigin(0.5);
    this.shown = {};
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

// A short chat between waves, and the intro and ending. Lines arrive on their own; a tap brings the next one.
import Phaser from 'phaser';
import { CANVAS_W, COLOR, DEPTH, MIN_TEXT, TALK } from '../data/constants.js';
import story from '../data/story.json';
import { music } from '../systems/music.js';
import Button, { label } from '../ui/Button.js';
import MenuButton from '../ui/MenuButton.js';
import Portrait from '../ui/Portrait.js';

const PAD = 20, FACE = 30, TEXT_X = PAD + FACE * 2 + 18, TOP = 100, GAP = 18, BUTTON_Y = 878, BUTTON_H = 66;
const BOARD_H = 150;

export default class StoryScene extends Phaser.Scene {
  constructor() { super('StoryScene'); }

  // lines names a list in story.json. next is where to go after it: { scene, data }.
  init({ title, lines, next, button = 'Continue', track = null }) {
    Object.assign(this, { title, next, track, buttonText: button });
    this.lines = story.scenes[lines];
  }

  create() {
    if (this.track) music.play(this, this.track);
    label(this, PAD, 26, this.title, 36, COLOR.accent);
    this.y = TOP;
    this.shown = 0;
    this.wait = TALK.firstMs;
    this.typing = null;
    this.readyAt = this.time.now + TALK.skipGuardMs;
    this.button = new Button(this, PAD, BUTTON_Y, CANVAS_W - PAD * 2, BUTTON_H, 'Skip', () => this.leave());
    if (this.next.data?.run) new MenuButton(this);    // between waves
    this.input.on('pointerdown', (p, hit) => { if (!hit.length) this.skip(); });
    const key = e => { if (!e.repeat) { if (this.done) this.leave(); else this.skip(); } };
    this.input.keyboard.on('keydown-ENTER', key).on('keydown-SPACE', key);
  }

  get done() { return this.shown === this.lines.length; }

  update(_, ms) {
    this.wait -= ms;
    if (!this.done && this.wait <= 0) this.advance();
  }

  skip() { if (!this.done && this.time.now > this.readyAt) this.advance(); }

  leave() {
    if (this.time.now > this.readyAt) this.scene.start(this.next.scene, this.next.data ?? {});
  }

  advance() {
    const line = this.lines[this.shown];
    if (line.typing && !this.typing) {
      this.typing = label(this, PAD, this.y, story[line.who].typing, MIN_TEXT, COLOR.dim);
      this.wait = TALK.typingMs;
      return;
    }
    this.typing?.destroy();
    this.typing = null;
    this.#message(story[line.who], line);
    this.shown++;
    this.wait = TALK.gapMs + line.text.length * TALK.readMsPerLetter;
    if (this.done) this.button.setText(this.buttonText);
  }

  #message(speaker, { who, text }) {
    const parts = new Portrait(this, PAD + FACE, this.y + FACE, FACE).show(speaker).parts;
    const name = label(this, TEXT_X, this.y, speaker.name, 24).setTint(Number(speaker.color));
    const words = label(this, TEXT_X, this.y + 30, text, 24).setAlign('left').setWordWrapWidth(CANVAS_W - TEXT_X - PAD);
    parts.push(name, words);
    let bottom = Math.max(words.y + words.height, this.y + FACE * 2);
    if (who === 'board') {
      const picture = this.add.image(TEXT_X, bottom + 8, 'board').setOrigin(0).setDepth(DEPTH.hud);
      parts.push(picture.setScale(BOARD_H / picture.height));
      bottom += BOARD_H + 8;
    }
    for (const part of parts) {
      part.setAlpha(0);
      this.tweens.add({ targets: part, alpha: 1, duration: 220 });
    }
    this.y = bottom + GAP;
  }
}

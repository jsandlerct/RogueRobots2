// Decodes the bundled art and sound, and draws the small effect textures.
import Phaser from 'phaser';
import { SPRITE, ANIM } from '../data/constants.js';
import { makeEffectTextures } from '../systems/effectTextures.js';
import punchbotUrl from '../assets/punchbot.png';
import bugUrl from '../assets/bug.png';
import clangUrl from '../assets/clang.mp3';
import crunchUrl from '../assets/crunch.mp3';
import crashUrl from '../assets/crash.mp3';
import explosionUrl from '../assets/explosion.mp3';

const SHEETS = { punchbot: punchbotUrl, bug: bugUrl };
const SOUNDS = { clang: clangUrl, crunch: crunchUrl, crash: crashUrl, explosion: explosionUrl };

const loadImage = url => new Promise((done, fail) => {
  const img = new Image();
  img.onload = () => done(img);
  img.onerror = fail;
  img.src = url;
});

export default class BootScene extends Phaser.Scene {
  constructor() { super('BootScene'); }

  create() {
    makeEffectTextures(this);
    this.#sounds();
    Promise.all(Object.entries(SHEETS).map(async ([key, url]) => {
      const cell = { frameWidth: SPRITE.cellW, frameHeight: SPRITE.cellH };
      this.textures.addSpriteSheet(key, await loadImage(url), cell);
      const frames = (start, end) => this.anims.generateFrameNumbers(key, { start, end });
      this.anims.create({ key: `${key}_walk`, frames: frames(0, 5), frameRate: ANIM.walkFps, repeat: -1 });
      this.anims.create({ key: `${key}_attack`, frames: frames(6, 10), frameRate: ANIM.attackFps, repeat: -1 });
    })).then(() => this.scene.start('TitleScene'));
  }

  // The build embeds sounds as data URLs. The dev server gives real URLs instead.
  async #sounds() {
    if (!this.sound.decodeAudio) return;           // no Web Audio: play on without sound
    for (const [key, url] of Object.entries(SOUNDS)) {
      const data = url.startsWith('data:') ? url.split(',')[1] : await (await fetch(url)).arrayBuffer();
      this.sound.decodeAudio(key, data);
    }
  }
}

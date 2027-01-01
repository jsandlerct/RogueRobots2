// Decodes the bundled art and sound, and draws the small effect textures.
import Phaser from 'phaser';
import { SPRITE, ANIM, MARKER } from '../data/constants.js';
import { music } from '../systems/music.js';
import { outlined } from '../systems/outline.js';
import { makeEffectTextures } from '../systems/effectTextures.js';
import punchbotUrl from '../assets/punchbot.png';
import hostileUrl from '../assets/hostile.png';
import soldierUrl from '../assets/soldier.png';
import zapbotUrl from '../assets/zapbot.png';
import gunnerUrl from '../assets/gunner.png';
import tankbotUrl from '../assets/tankbot.png';
import spawnbotUrl from '../assets/spawnbot.png';
import cannonbotUrl from '../assets/cannonbot.png';
import bugUrl from '../assets/bug.png';
import scavengerUrl from '../assets/scavenger.png';
import boombotUrl from '../assets/boombot.png';
import floatbotUrl from '../assets/floatbot.png';
import boardUrl from '../assets/board.png';
import titleMusicUrl from '../assets/music_title.mp3';
import battleMusicUrl from '../assets/music_battle.mp3';
import victoryMusicUrl from '../assets/music_victory.mp3';
import clangUrl from '../assets/clang.mp3';
import crunchUrl from '../assets/crunch.mp3';
import crashUrl from '../assets/crash.mp3';
import explosionUrl from '../assets/explosion.mp3';
import pewUrl from '../assets/pew.mp3';
import laserUrl from '../assets/laser.mp3';

const SHEETS = {
  punchbot: punchbotUrl, buddy: punchbotUrl, hostile: hostileUrl, bug: bugUrl,
  scavenger: scavengerUrl, boombot: boombotUrl, floatbot: floatbotUrl,
  soldier: soldierUrl, zapbot: zapbotUrl, gunner: gunnerUrl, tankbot: tankbotUrl, spawnbot: spawnbotUrl, cannonbot: cannonbotUrl,
};
const ATTACK_FRAMES = [6, 7, 8, 9, 10];
const SOUNDS = { clang: clangUrl, crunch: crunchUrl, crash: crashUrl, explosion: explosionUrl, pew: pewUrl, laser: laserUrl,
  music_title: titleMusicUrl, music_victory: victoryMusicUrl, music_battle: battleMusicUrl };

const loadImage = url => new Promise((done, fail) => {
  const img = new Image();
  img.onload = () => done(img);
  img.onerror = fail;
  img.src = url;
});

// The Sub-Agent is Punchbot in green: the same picture with its blue and green swapped.
function greened(img) {
  const canvas = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }), g = canvas.getContext('2d');
  g.drawImage(img, 0, 0);
  const picture = g.getImageData(0, 0, img.width, img.height), { data } = picture;
  for (let i = 0; i < data.length; i += 4) [data[i + 1], data[i + 2]] = [data[i + 2], data[i + 1]];
  g.putImageData(picture, 0, 0);
  return canvas;
}

export default class BootScene extends Phaser.Scene {
  constructor() { super('BootScene'); }

  create() {
    makeEffectTextures(this);
    this.#sounds();
    loadImage(boardUrl).then(img => this.textures.addImage('board', img));
    Promise.all(Object.entries(SHEETS).map(async ([key, url]) => {
      const cell = { frameWidth: SPRITE.cellW, frameHeight: SPRITE.cellH };
      const img = await loadImage(url);
      this.textures.addSpriteSheet(key, key === 'buddy' ? greened(img) : img, cell);
      if (key === 'punchbot') this.textures.addSpriteSheet('outline', outlined(img, cell, MARKER.outline),
        { frameWidth: cell.frameWidth + MARKER.outline * 2, frameHeight: cell.frameHeight + MARKER.outline * 2 });
      const frames = list => this.anims.generateFrameNumbers(key, { frames: list });
      this.anims.create({ key: `${key}_walk`, frames: frames([0, 1, 2, 3, 4, 5]), frameRate: ANIM.walkFps, repeat: -1 });
      this.anims.create({ key: `${key}_attack`, frames: frames(ANIM.attack[key] ?? ATTACK_FRAMES), frameRate: ANIM.attackFps, repeat: -1 });
    })).then(() => this.scene.start('TitleScene'));
  }

  // The build embeds sounds as data URLs. The dev server gives real URLs instead.
  async #sounds() {
    if (!this.sound.decodeAudio) return;           // no Web Audio: play on without sound
    const { game } = this;
    this.sound.on('decoded', () => music.ready(game));
    for (const [key, url] of Object.entries(SOUNDS)) {
      const data = url.startsWith('data:') ? url.split(',')[1] : await (await fetch(url)).arrayBuffer();
      this.sound.decodeAudio(key, data);
    }
  }
}

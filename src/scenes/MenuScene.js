// The game menu. It lies over a wave or a screen between waves, which stays paused underneath.
import Phaser from 'phaser';
import { music } from '../systems/music.js';
import { musicMenu } from '../ui/musicMenu.js';
import { settingsRows } from '../ui/settingsMenu.js';
import Overlay from '../ui/Overlay.js';

export default class MenuScene extends Phaser.Scene {
  constructor() { super('MenuScene'); }

  // over names the paused scene. quiet turns the music down while the menu is open.
  init({ over, settings, title, back, quit, quiet = false }) {
    Object.assign(this, { over, settings, title, back, quit, quiet });
  }

  create() {
    this.menu = null;
    this.track = music.track;
    this.#main();
    const close = e => { if (!e.repeat) this.close(); };
    this.input.keyboard.on('keydown-ESC', close).on('keydown-P', close);
  }

  #show(menu) {
    this.menu?.destroy();
    this.menu = menu;
  }

  #main() {
    music.setQuiet(this.quiet);
    this.#show(new Overlay(this, {
      title: this.title,
      buttons: [
        { text: this.back, main: true, onTap: () => this.close() },
        [{ text: 'How to Play', onTap: () => this.#read('HowToScene') }, { text: 'Robots', onTap: () => this.#read('GuideScene') }],
        ...settingsRows(this, this.settings, () => this.#pickMusic()),
        { text: this.quit, onTap: () => { this.scene.stop(this.over); this.scene.start('TitleScene'); } },
      ],
    }));
  }

  #pickMusic() {
    musicMenu(this, this.settings, menu => this.#show(menu), () => {
      music.play(this, this.track);
      this.#main();
    });
  }

  // The menu waits underneath, as the scene below it does.
  #read(screen) {
    this.scene.launch(screen, { over: 'MenuScene' });
    this.scene.pause();
  }

  // Trying out battle music may have replaced the track that belongs here.
  close() {
    music.play(this, this.track);
    this.scene.resume(this.over);
    this.scene.stop();
  }
}

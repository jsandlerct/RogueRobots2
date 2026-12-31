// "7 CHAIN" with Promptimus's opinion of it.
import { CHAIN_RATINGS, FX, CANVAS_W, ROOM_Y, COLOR } from '../data/constants.js';
import { label } from './Button.js';

export default class ChainCounter {
  constructor(scene) {
    this.scene = scene;
    this.count = label(scene, CANVAS_W / 2, ROOM_Y + 78, '', 54, COLOR.accent).setOrigin(0.5).setStroke('#0d1018', 10);
    this.words = label(scene, CANVAS_W / 2, ROOM_Y + 122, '', 26).setOrigin(0.5).setStroke('#0d1018', 8);
    this.shown = null;
    this.ms = 0;
  }

  show(chain) {
    const rating = CHAIN_RATINGS.find(r => chain.size >= r.at);
    if (!rating || (this.shown === chain && this.size === chain.size)) return;
    if (this.shown !== chain && this.ms > 0 && chain.size < this.size) return;    // keep the better one up
    this.shown = chain;
    this.size = chain.size;
    this.ms = FX.chainHoldMs;
    this.count.setText(`${chain.size} CHAIN`).setScale(1.5);
    this.words.setText(rating.text);
    this.scene.tweens.add({ targets: this.count, scale: 1, duration: 160, ease: 'Back.easeOut' });
  }

  update(ms) {
    this.ms -= ms;
    const alpha = Math.max(0, Math.min(1, this.ms / 250));
    this.count.setAlpha(alpha);
    this.words.setAlpha(alpha);
  }
}

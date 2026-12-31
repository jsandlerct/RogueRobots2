// Sound effects. Chains raise the pitch, and repeats too close together are skipped.
import { FX } from '../data/constants.js';

export default class AudioSystem {
  constructor(scene, settings) {
    this.scene = scene;
    this.settings = settings;
    this.last = {};
  }

  play(key, volume = 1, link = 0) {
    const now = performance.now();
    if (!this.settings.sound || now - (this.last[key] ?? -Infinity) < FX.soundGapMs) return;
    if (!this.scene.cache.audio.exists(key)) return;
    this.last[key] = now;
    const pitch = Math.min(FX.pitchMax, 1 + link * FX.pitchStep) * (0.96 + Math.random() * 0.08);
    this.scene.sound.play(key, { volume, rate: pitch });
  }
}

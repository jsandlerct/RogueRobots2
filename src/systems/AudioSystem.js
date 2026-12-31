// Sound effects. Chains raise the pitch, and repeats too close together are skipped.
import { FX } from '../data/constants.js';

export default class AudioSystem {
  constructor(scene, settings) {
    this.scene = scene;
    this.settings = settings;
    this.last = {};
  }

  // Two short beeps, made here because the first game has no alarm sound.
  alarm() {
    const ctx = this.scene.sound.context;
    if (!this.settings.sound || !ctx || ctx.state !== 'running') return;
    for (let i = 0; i < 2; i++) {
      const at = ctx.currentTime + i * 0.2, tone = ctx.createOscillator(), gain = ctx.createGain();
      tone.type = 'square';
      tone.frequency.value = i ? 660 : 880;
      gain.gain.setValueAtTime(0.05 * this.settings.sound, at);
      gain.gain.exponentialRampToValueAtTime(0.001 * this.settings.sound, at + 0.16);
      tone.connect(gain).connect(this.scene.sound.masterVolumeNode ?? ctx.destination);
      tone.start(at);
      tone.stop(at + 0.17);
    }
  }

  play(key, volume = 1, link = 0) {
    const now = performance.now();
    if (!this.settings.sound || now - (this.last[key] ?? -Infinity) < FX.soundGapMs) return;
    if (!this.scene.cache.audio.exists(key)) return;
    this.last[key] = now;
    const pitch = Math.min(FX.pitchMax, 1 + link * FX.pitchStep) * (0.96 + Math.random() * 0.08);
    this.scene.sound.play(key, { volume: volume * this.settings.sound, rate: pitch });
  }
}

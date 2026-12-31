// Everything that lasts from wave to wave within one run.
import { RUN } from '../data/constants.js';

export default class RunState {
  constructor(layoutIds, lastWave, rng) {
    this.layouts = rng.shuffle(layoutIds);
    this.lastWave = lastWave;
    this.wave = 1;
    this.maxHealth = RUN.serverHealth;
    this.health = this.maxHealth;
    this.kills = 0;
    this.bestChain = 0;
    this.ranks = { moveSpeed: 0, attackSpeed: 0, attackPower: 0 };
  }

  get layout() { return this.layouts[Math.floor((this.wave - 1) / RUN.layoutEvery)]; }
  get lost() { return this.health <= 0; }
  get isLastWave() { return this.wave === this.lastWave; }

  hurtServer(damage) { this.health = Math.max(0, this.health - damage); }

  // Returns how much health the repair gave back.
  repair() {
    const before = this.health;
    this.health = Math.min(this.maxHealth, before + RUN.repair);
    return this.health - before;
  }
}

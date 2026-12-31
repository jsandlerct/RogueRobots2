// Everything that lasts from wave to wave within one run.
import { RUN } from '../data/constants.js';

export default class RunState {
  constructor(layoutIds, lastWave, rng) {
    this.layouts = rng.shuffle(layoutIds);
    this.lastWave = lastWave;
    this.wave = 1;
    this.maxHealth = RUN.serverHealth;
    this.health = this.maxHealth;
    this.traps = [];                   // see core/Traps.js
    this.extraSlots = 0;               // these three come from permanent upgrades
    this.rerolls = 0;
    this.unlocked = [];
    this.tokens = 0;                   // earned in this run
    this.points = 0;
    this.kills = 0;
    this.bestChain = 0;
    this.met = new Set();              // robot types Promptimus has introduced
    this.serverWasHit = false;
    this.ranks = { attackPower: 0, attackSpeed: 0, moveSpeed: 0, trapCapacity: 0, trapPower: 0 };
  }

  // A run read back from a save.
  static restore(data) {
    return Object.assign(Object.create(RunState.prototype), data, { met: new Set(data.met) });
  }

  toJSON() { return { ...this, met: [...this.met] }; }

  get layout() { return this.layouts[Math.floor((this.wave - 1) / RUN.layoutEvery)]; }
  get lost() { return this.health <= 0; }
  get isLastWave() { return this.wave === this.lastWave; }

  hurtServer(damage) { this.health = Math.max(0, this.health - damage); }

  // After a cleared wave: repairs, pays skill points and moves on to the next wave.
  advance() {
    const repaired = this.repair();
    this.points += RUN.pointsPerWave;
    const room = this.layout;
    this.wave++;
    if (this.layout !== room) for (const trap of this.traps) trap.x = trap.y = null;     // place them again
    return repaired;
  }

  // Returns how much health the repair gave back.
  repair() {
    const before = this.health;
    this.health = Math.min(this.maxHealth, before + RUN.repair);
    return this.health - before;
  }
}

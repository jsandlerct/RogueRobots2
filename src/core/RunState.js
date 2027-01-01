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
    this.regen = 0;                    // server health per RUN.regenEvery seconds, from a permanent upgrade
    this.tokens = 0;                   // earned in this run
    this.points = 0;
    this.kills = 0;
    this.bestChain = 0;
    this.chainToBeat = null;           // the record when the run began. Null: not known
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
  get newBestChain() { return Number.isInteger(this.chainToBeat) && this.bestChain > this.chainToBeat; }
  get isLastWave() { return this.wave === this.lastWave; }

  hurtServer(damage) { this.health = Math.max(0, this.health - damage); }

  heal(amount) { this.health = Math.min(this.maxHealth, this.health + amount); }

  // After a cleared wave: repairs, pays skill points moves on to the next wave and
  // takes unused traps off the floor.
  advance() {
    const repaired = this.repair();
    this.points += RUN.pointsPerWave;
    this.wave++;
    for (const trap of this.traps) trap.x = trap.y = null;     // unused traps go back to the tray
    return repaired;
  }

  // Returns how much health the repair gave back.
  repair() {
    const before = this.health;
    this.heal(RUN.repair);
    return this.health - before;
  }
}

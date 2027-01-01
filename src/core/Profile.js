// What lasts between runs: tokens, permanent upgrades and records. Kept in the browser.
import { PROFILE_KEY, RETIRED, RUN } from '../data/constants.js';

export default class Profile {
  // storage is localStorage in the game. Without one, or when it is blocked, nothing is kept.
  constructor(tuning, storage = null) {
    this.tuning = tuning;
    this.storage = storage;
    this.#adopt(this.#read() ?? {});
  }

  #adopt(saved) {
    this.tokens = whole(saved.tokens) + refund(saved.levels);
    this.bestWave = whole(saved.bestWave);
    this.bestChain = whole(saved.bestChain);
    this.seenIntro = saved.seenIntro === true;
    this.met = new Set(Array.isArray(saved.met) ? saved.met : []);       // robot types seen in any run
    this.levels = Object.fromEntries(this.tuning.map(t => [t.id, Math.min(t.costs.length, whole(saved.levels?.[t.id]))]));
  }

  // The game can be open in two places at once. Taking the latest save before every use keeps
  // one from undoing what the other bought.
  refresh() {
    const saved = this.#read();
    if (saved) this.#adopt(saved);
  }

  #read() {
    try { return JSON.parse(this.storage.getItem(PROFILE_KEY)) ; } catch { return null; }
  }

  save() {
    const { tokens, bestWave, bestChain, seenIntro, levels, met } = this;
    try { this.storage.setItem(PROFILE_KEY, JSON.stringify({ tokens, bestWave, bestChain, seenIntro, levels, met: [...met] })); } catch { /* blocked: fine */ }
  }

  // Whether progress outlives the page.
  get kept() {
    this.save();
    return this.#read() !== null;
  }

  // The price of the next level, or null at the top.
  cost(id) { return this.tuning.find(t => t.id === id).costs[this.levels[id]] ?? null; }

  buy(id) {
    this.refresh();
    const cost = this.cost(id);
    if (cost === null || cost > this.tokens) return false;
    this.tokens -= cost;
    this.levels[id]++;
    this.save();
    return true;
  }

  // Paid as each wave is cleared, so closing the page loses nothing. Returns the tokens earned.
  waveCleared(run) {
    this.refresh();
    const earned = RUN.tokensPerWave + (run.isLastWave ? RUN.tokensForWinning : 0);
    this.tokens += earned;
    run.tokens += earned;
    this.bestWave = Math.max(this.bestWave, run.wave);
    this.save();
    this.record(run);
    return earned;
  }

  // Called with every robot in the room, so it only saves when there is a new type.
  meet(robots) {
    const types = robots.map(robot => robot.type).filter(type => !this.met.has(type));
    if (!types.length) return;
    this.refresh();
    types.forEach(type => this.met.add(type));
    this.save();
  }

  introSeen() {
    this.refresh();
    this.seenIntro = true;
    this.save();
  }

  record(run) {
    this.refresh();
    this.bestChain = Math.max(this.bestChain, run.bestChain);
    this.save();
  }

  // What a new run starts with, in words.
  get headStart() { return this.tuning.filter(t => this.levels[t.id]).map(t => t.name + (t.costs.length > 1 ? ` ${this.levels[t.id]}` : '')); }

  // Trap types bought so far. Read for every offer, so a purchase also counts in a run already under way.
  get traps() {
    this.refresh();
    return this.tuning.filter(t => t.trap && this.levels[t.id]).map(t => t.trap);
  }

  // Gives a new run its head start.
  applyTo(run) {
    this.refresh();
    run.chainToBeat = this.bestChain;
    for (const t of this.tuning) {
      const level = this.levels[t.id];
      if (!level) continue;
      if (t.rank) run.ranks[t.rank] += level;
      if (t.health) { run.maxHealth += t.health * level; run.health = run.maxHealth; }
      if (t.regen) run.regen += t.regen * level;
    }
    return run;
  }
}

const whole = value => (Number.isInteger(value) && value > 0 ? value : 0);

const refund = levels => Object.entries(RETIRED)
  .reduce((sum, [id, costs]) => sum + costs.slice(0, whole(levels?.[id])).reduce((a, b) => a + b, 0), 0);

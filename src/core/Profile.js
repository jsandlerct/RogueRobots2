// What lasts between runs: tokens, permanent upgrades and records. Kept in the browser.
import { PROFILE_KEY, RUN } from '../data/constants.js';

export default class Profile {
  // storage is localStorage in the game. Without one, or when it is blocked, nothing is kept.
  constructor(tuning, storage = null) {
    this.tuning = tuning;
    this.storage = storage;
    const saved = this.#read();
    this.tokens = whole(saved.tokens);
    this.bestWave = whole(saved.bestWave);
    this.bestChain = whole(saved.bestChain);
    this.seenIntro = saved.seenIntro === true;
    this.levels = Object.fromEntries(tuning.map(t => [t.id, Math.min(t.costs.length, whole(saved.levels?.[t.id]))]));
  }

  #read() {
    try { return JSON.parse(this.storage.getItem(PROFILE_KEY)) ?? {}; } catch { return {}; }
  }

  save() {
    const { tokens, bestWave, bestChain, seenIntro, levels } = this;
    try { this.storage.setItem(PROFILE_KEY, JSON.stringify({ tokens, bestWave, bestChain, seenIntro, levels })); } catch { /* blocked: fine */ }
  }

  // The price of the next level, or null at the top.
  cost(id) { return this.tuning.find(t => t.id === id).costs[this.levels[id]] ?? null; }

  buy(id) {
    const cost = this.cost(id);
    if (cost === null || cost > this.tokens) return false;
    this.tokens -= cost;
    this.levels[id]++;
    this.save();
    return true;
  }

  // Paid as each wave is cleared, so closing the page loses nothing. Returns the tokens earned.
  waveCleared(run) {
    const earned = RUN.tokensPerWave + (run.isLastWave ? RUN.tokensForWinning : 0);
    this.tokens += earned;
    run.tokens += earned;
    this.bestWave = Math.max(this.bestWave, run.wave);
    this.record(run);
    return earned;
  }

  introSeen() {
    this.seenIntro = true;
    this.save();
  }

  record(run) {
    this.bestChain = Math.max(this.bestChain, run.bestChain);
    this.save();
  }

  // Gives a new run its head start.
  applyTo(run) {
    for (const t of this.tuning) {
      const level = this.levels[t.id];
      if (!level) continue;
      if (t.rank) run.ranks[t.rank] += level;
      if (t.health) { run.maxHealth += t.health * level; run.health = run.maxHealth; }
      if (t.slots) run.extraSlots += t.slots * level;
      if (t.rerolls) run.rerolls += t.rerolls * level;
      if (t.trap) run.unlocked.push(t.trap);
    }
    return run;
  }
}

const whole = value => (Number.isInteger(value) && value > 0 ? value : 0);

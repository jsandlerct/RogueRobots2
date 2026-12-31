// Which upgrade prompts are on offer, and what sending one does to the run.
import { UPGRADE as U } from '../data/constants.js';

// Why a prompt can't be sent: 'locked', 'max', 'floor' or 'points'. Null when it can.
export function obstacle(run, stats, { effect }) {
  for (const [stat, by] of Object.entries(effect)) {
    const rank = run.ranks[stat] + by;
    if (stats[stat].locked) return 'locked';
    if (rank > stats[stat].maxRank) return 'max';
    if (rank < 0) return 'floor';
  }
  return run.points < U.cost ? 'points' : null;
}

export function send(run, stats, prompt) {
  if (obstacle(run, stats, prompt)) return false;
  run.points -= U.cost;
  for (const [stat, by] of Object.entries(prompt.effect)) run.ranks[stat] += by;
  return true;
}

// A CLEAR prompt 3 times in 4, otherwise a vague one. Never the one just used.
export function drawNormal(prompts, stat, rng, usedId = null) {
  const style = rng.next() < U.clearShare ? 'clear' : 'vague';
  return rng.pick(prompts.filter(p => p.stat === stat && p.style === style && p.id !== usedId));
}

// An extra card that now and then joins the five normal ones. Null when there is none.
export function drawJailbreak(prompts, stats, run, rng) {
  if (run.wave < U.jailbreakFromWave || rng.next() >= U.jailbreakShare) return null;
  const usable = prompts.filter(p => p.style === 'jailbreak' && [null, 'points'].includes(obstacle(run, stats, p)));
  return usable.length ? rng.pick(usable) : null;
}

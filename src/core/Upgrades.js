// Which upgrade prompts are on offer, and what sending one does to the run.
import { UPGRADE as U, VAGUE } from '../data/constants.js';

// Why a prompt can't be sent: 'max', 'floor' or 'points'. Null when it can.
export function obstacle(run, stats, { effect }) {
  for (const [stat, by] of Object.entries(effect)) {
    const rank = run.ranks[stat] + by;
    if (rank > stats[stat].maxRank) return 'max';
    if (rank < 0) return 'floor';
  }
  return run.points < U.cost ? 'points' : null;
}

// Points must be spent before moving on, unless every stat is at its top.
export const mustSpend = (run, stats) => run.points >= U.cost && Object.entries(stats).some(([id, stat]) => run.ranks[id] < stat.maxRank);

// Spends the point. Returns { outcome, effect } with what really happened, or null if it can't be sent.
// Outcomes are 'worked', and for vague prompts also 'bonus' and 'misread'.
export function send(run, stats, prompt, rng) {
  if (obstacle(run, stats, prompt)) return null;
  const result = prompt.style === 'vague' ? gamble(run, stats, prompt, rng) : { outcome: 'worked', effect: prompt.effect };
  run.points -= U.cost;
  for (const [stat, by] of Object.entries(result.effect)) run.ranks[stat] += by;
  return result;
}

// A vague prompt may give 2 ranks, or 1 rank in another stat. A point is never lost.
function gamble(run, stats, { stat, effect }, rng) {
  const roll = rng.next(), room = id => stats[id].maxRank - run.ranks[id];
  if (roll < VAGUE.bonus && room(stat) >= 2) return { outcome: 'bonus', effect: { [stat]: 2 } };
  const others = Object.keys(stats).filter(id => id !== stat && room(id) >= 1);
  if (roll >= 1 - VAGUE.misread && others.length) return { outcome: 'misread', effect: { [rng.pick(others)]: 1 } };
  return { outcome: 'worked', effect };
}

// A CLEAR prompt 3 times in 4, otherwise a vague one.
export function drawNormal(prompts, stat, rng, fresh) {
  const style = rng.next() < U.clearShare ? 'clear' : 'vague';
  return fresh.pick(prompts.filter(p => p.stat === stat && p.style === style), rng);
}

// An extra card that now and then joins the five normal ones. Null when there is none.
export function drawJailbreak(prompts, stats, run, rng, fresh) {
  if (run.wave < U.jailbreakFromWave || rng.next() >= U.jailbreakShare) return null;
  const usable = prompts.filter(p => p.style === 'jailbreak' && [null, 'points'].includes(obstacle(run, stats, p)));
  return usable.length ? fresh.pick(usable, rng) : null;
}

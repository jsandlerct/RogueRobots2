// Trap slots, offers, placement rules and what trap power does. A trap is
// { type, x, y, carrier }: x and y are its tile, or null while it is not on the floor.
import { DIRS } from './FlowField.js';
import { reachValue, statValue } from './Stats.js';
import { TRAP } from '../data/constants.js';

const tidy = value => String(Number(value.toFixed(1)));

export const slotCount = (run, stats) => statValue(stats.trapCapacity, run.ranks.trapCapacity);
export const emptySlots = (run, stats) => slotCount(run, stats) - run.traps.length;
export const isPlaced = trap => trap.x !== null;

// One trap type's numbers at the player's trap power.
export function trapEffect(type, stats, rank) {
  const power = statValue(stats.trapPower, rank), out = { ...type };
  for (const key of ['damage', 'shove']) if (type[key]) out[key] = Math.round(type[key] * power);
  for (const key of ['duration', 'burn']) if (type[key]) out[key] = type[key] * power;
  if (type.radius) out.radius = type.radius * reachValue(stats.trapPower, rank);
  if (type.length) out.length = 1 + 2 * Math.round((type.length - 1) / 2 * reachValue(stats.trapPower, rank));
  if (type.speed) out.speed = type.speed + type.speedPerRank * rank;
  return out;
}

export function describeTrap(e) {
  return [
    e.damage && `${e.damage} damage`,
    e.copies && 'Fights with your stats',
    e.burn && `${tidy(e.burn)} damage a second, ${e.length}x${e.length} cross`,
    e.shove && `${e.shove} damage per shove`,
    e.slow && `${e.slow * 100}% speed`,
    e.speed && `launch speed ${e.speed}`,
    e.radius && `radius ${tidy(e.radius)}`,
    e.duration && `${tidy(e.duration)} s`,
  ].filter(Boolean).join(', ');
}

export const fillLine = (line, effect) => line.replace(/\{(\w+)\}/g, (_, key) => tidy(effect[key]));

// What a trap does, in one plain sentence: the Action line that all its prompts share.
export const trapAction = (prompts, id, effect) => fillLine(prompts.find(p => p.trap === id).lines.A, effect);

// Three different types, each with one of its prompts.
export function drawOffer({ types, prompts }, rng, fresh, unlocked = []) {
  const usable = Object.keys(types).filter(id => types[id].start || unlocked.includes(id));
  return rng.shuffle(usable).slice(0, TRAP.offers).map(id => fresh.pick(prompts.filter(p => p.trap === id), rng));
}

// The floor a Firewall burns: a cross through its tile, stopped by walls and the server.
export function crossTiles(field, x, y, length) {
  const tiles = [{ x, y }];
  for (const d of DIRS) for (let i = 1; i <= (length - 1) / 2 && field.isFloor(x + d.x * i, y + d.y * i); i++) {
    tiles.push({ x: x + d.x * i, y: y + d.y * i });
  }
  return tiles;
}

export function canPlace(field, traps, x, y) {
  return field.tile(x, y) === '.' && !traps.some(t => t.x === x && t.y === y);
}

// The free tile nearest to a point, no further than `reach`. Null when there is none.
export function nearestPlace(field, traps, x, y, reach = Infinity) {
  let best = null, bestFar = reach;
  field.rows.forEach((row, ty) => [...row].forEach((_, tx) => {
    const far = Math.hypot(tx + 0.5 - x, ty + 0.5 - y);
    if (far < bestFar && canPlace(field, traps, tx, ty)) { best = { x: tx, y: ty }; bestFar = far; }
  }));
  return best;
}

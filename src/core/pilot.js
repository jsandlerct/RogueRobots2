// Steers a Punchbot without a player: to the robot that threatens the server most, stopping on
// its server side so that punches go outward. The Sub-Agent uses it, and so do simulated runs.
import { DIRS } from './FlowField.js';
import { PILOT, SERVER_MAX, SERVER_MIN } from '../data/constants.js';

const MID = (SERVER_MIN + SERVER_MAX + 1) / 2;
const serverGap = e => Math.max(Math.abs(e.x - MID), Math.abs(e.y - MID));

// The middle of the next tile on a shortest way from one point to another.
function nextTile(field, from, to) {
  const key = (x, y) => y * 100 + x, tx = Math.floor(from.x), ty = Math.floor(from.y);
  const queue = [[Math.floor(to.x), Math.floor(to.y)]], seen = new Set([key(...queue[0])]);
  for (const [x, y] of queue) {
    for (const d of DIRS) {
      const nx = x + d.x, ny = y + d.y;
      if (nx === tx && ny === ty) return { x: x + 0.5, y: y + 0.5 };
      if (field.tile(nx, ny) === '.' && !seen.has(key(nx, ny))) { seen.add(key(nx, ny)); queue.push([nx, ny]); }
    }
  }
  return to;
}

// Returns the direction to walk in, no longer than 1. Robots close to `partner` are left to them.
export function chase({ bot, enemies, field, partner = null }) {
  let target = null, best = Infinity;
  for (const e of enemies.list) {
    if (e.state === 'wreck' || e.state === 'flying') continue;
    let cost = Math.max(0, serverGap(e) - e.stats.range) / e.stats.speed - e.stats.dmg * PILOT.dmgWeight
      + Math.hypot(e.x - bot.x, e.y - bot.y) * PILOT.farWeight;
    if (partner && Math.hypot(e.x - partner.x, e.y - partner.y) < PILOT.partnerReach) cost += PILOT.partnerCost;
    if (cost < best) { best = cost; target = e; }
  }
  if (!target) return { x: 0, y: 0 };
  const far = Math.hypot(target.x - MID, target.y - MID) || 1;
  let goal = { x: target.x - (target.x - MID) / far * PILOT.stand, y: target.y - (target.y - MID) / far * PILOT.stand };
  if (!field.isFloor(Math.floor(goal.x), Math.floor(goal.y))) goal = target;
  if (Math.hypot(goal.x - bot.x, goal.y - bot.y) > 1) goal = nextTile(field, bot, goal);
  const x = goal.x - bot.x, y = goal.y - bot.y, size = Math.max(PILOT.ease, Math.hypot(x, y));
  return { x: x / size, y: y / size };
}

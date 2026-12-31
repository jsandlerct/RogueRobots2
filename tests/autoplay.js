// Plays a whole run without a browser. 'chase' heads for the robot nearest the server and
// stands on its server side, 'idle' never moves.
import Battle from '../src/systems/Battle.js';
import RunState from '../src/core/RunState.js';
import { canPlace, drawOffer, emptySlots } from '../src/core/Traps.js';
import FlowField, { DIRS } from '../src/core/FlowField.js';
import Fresh from '../src/core/Fresh.js';
import Rng from '../src/core/Rng.js';
import { STEP } from '../src/data/constants.js';

const MID = 8.5, STAND = 0.8, LIMIT = 180;     // room center, distance to the target, seconds per wave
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

function chase({ bot, enemies, field }) {
  let target = null, best = Infinity;
  for (const e of enemies.list) {
    if (e.state === 'wreck' || e.state === 'flying') continue;
    const cost = Math.max(0, serverGap(e) - e.stats.range) / e.stats.speed - e.stats.dmg * 0.2 + Math.hypot(e.x - bot.x, e.y - bot.y) * 0.3;
    if (cost < best) { best = cost; target = e; }
  }
  if (!target) return { x: 0, y: 0 };
  const far = Math.hypot(target.x - MID, target.y - MID) || 1;
  let goal = { x: target.x - (target.x - MID) / far * STAND, y: target.y - (target.y - MID) / far * STAND };
  if (!field.isFloor(Math.floor(goal.x), Math.floor(goal.y))) goal = target;
  if (Math.hypot(goal.x - bot.x, goal.y - bot.y) > 1) goal = nextTile(field, bot, goal);
  const x = goal.x - bot.x, y = goal.y - bot.y, size = Math.max(0.15, Math.hypot(x, y));
  return { x: x / size, y: y / size };
}

// Picks a random trap for every empty slot and puts it on a way the robots walk.
function setTraps(data, run, rng) {
  while (emptySlots(run, data.stats) > 0) run.traps.push({ type: rng.pick(drawOffer(data.traps, rng, new Fresh(), Object.keys(data.traps.types))).trap, x: null, y: null });
  const field = new FlowField(data.layouts[run.layout].rows), doors = data.waves[run.wave - 1].doors;
  for (const trap of run.traps) {
    if (trap.x !== null) continue;
    const id = rng.pick(doors), route = field.routesFrom(field.doors.find(d => d.id === id));
    const [x, y] = rng.pick(route.filter(([tx, ty]) => canPlace(field, run.traps, tx, ty)));
    Object.assign(trap, { x, y });
  }
}

// plan lists the stats to buy, in order, at 1 point each. traps: true uses all eight kinds.
// waves stops the run early, and prepare(run) can give it a head start.
export function autoPlay(data, seed, mode, plan = [], traps = false, { waves: lastWave = data.waves.length, prepare = () => {} } = {}) {
  const buys = [...plan];
  const rng = new Rng(seed), run = new RunState(Object.keys(data.layouts), lastWave, rng), waves = [];
  prepare(run);
  for (;;) {
    if (traps) setTraps(data, run, rng);
    const battle = new Battle(run, data, rng), before = run.health;
    let time = 0;
    while (!battle.cleared && !run.lost && time < LIMIT) {
      battle.step(mode === 'chase' ? chase(battle) : { x: 0, y: 0 }, STEP);
      time += STEP;
    }
    waves.push({ hurt: before - run.health, time, chain: battle.bestChain, kills: battle.kills });
    if (run.lost || time >= LIMIT) return { won: false, stalled: time >= LIMIT, waves, run };
    if (run.isLastWave) return { won: true, waves, run };
    run.advance();
    while (run.points > 0 && buys.length) {
      const stat = buys.shift();
      if (run.ranks[stat] < data.stats[stat].maxRank) { run.ranks[stat]++; run.points--; }
    }
  }
}

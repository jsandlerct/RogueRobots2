// Plays a whole run without a browser. 'chase' heads for the robot nearest the server and
// stands on its server side, 'idle' never moves.
import Battle from '../src/systems/Battle.js';
import RunState from '../src/core/RunState.js';
import { canPlace, drawOffer, emptySlots } from '../src/core/Traps.js';
import FlowField from '../src/core/FlowField.js';
import Fresh from '../src/core/Fresh.js';
import { chase } from '../src/core/pilot.js';
import Rng from '../src/core/Rng.js';
import { STEP } from '../src/data/constants.js';

const LIMIT = 180;                      // seconds per wave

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

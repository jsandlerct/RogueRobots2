import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import FlowField from '../src/core/FlowField.js';
import RunState from '../src/core/RunState.js';
import Fresh from '../src/core/Fresh.js';
import Rng from '../src/core/Rng.js';
import Battle from '../src/systems/Battle.js';
import { canPlace, crossTiles, describeTrap, drawOffer, emptySlots, fillLine, nearestPlace, trapEffect } from '../src/core/Traps.js';
import { STEP, UPGRADE } from '../src/data/constants.js';
import { autoPlay } from './autoplay.js';

const json = name => JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url)));
const data = { layouts: json('layouts'), enemies: json('enemies'), stats: json('stats'), waves: json('waves'), traps: json('traps') };
const { types, prompts } = data.traps, { stats } = data;

// One trap at tile (5, 5) and nobody in the room yet. Punchbot waits in a corner.
function setup(type, { at = { x: 5, y: 5 }, ...ranks } = {}) {
  const rng = new Rng(4), run = new RunState(['openPlan'], 5, rng), events = [];
  Object.assign(run.ranks, ranks);
  if (type) run.traps = [{ type, ...at }];
  const battle = new Battle(run, data, rng, e => events.push(e));
  battle.director.queue = [];
  battle.director.alarms = [];
  Object.assign(battle.bot, { x: 15.5, y: 15.5 });
  const add = (robot, x, y, more = {}) => Object.assign(battle.enemies.spawn(robot, x, y), { lane: { x: 0, y: 0 }, ...more });
  const go = s => { for (let t = 0; t < s; t += STEP) battle.step({ x: 0, y: 0 }, STEP); };
  return { battle, run, events, add, go, fired: () => events.filter(e => e.type === 'trap').length };
}
const TOUGH = { hp: 500 };

test('each trap has six prompts whose lines fit, even at full trap power', () => {
  for (const [id, type] of Object.entries(types)) {
    const mine = prompts.filter(p => p.trap === id);
    assert.equal(mine.length, 6, id);
    assert.ok(data.traps.replies.traps[id].length >= 2);
    assert.equal(new Set(mine.map(p => p.lines.A)).size, 1, `${id}: one Action line`);
    for (const rank of [0, 1, 8]) for (const p of mine) {
      assert.equal(Object.keys(p.lines).join(''), 'CLEAR');
      const effect = trapEffect(type, stats, rank);
      for (const line of Object.values(p.lines)) {
        const text = fillLine(line, effect);
        assert.ok(text.length <= UPGRADE.clearLineMax && !text.includes('{') && !text.includes('NaN'), `${id}: ${text}`);
      }
      assert.ok(describeTrap(effect).length <= 52, describeTrap(effect));
    }
  }
});

test('offers are three different traps, and leave out the ones not unlocked', () => {
  const rng = new Rng(2), seen = new Set();
  for (let i = 0; i < 300; i++) {
    const offer = drawOffer(data.traps, rng, new Fresh()).map(p => p.trap);
    assert.equal(new Set(offer).size, 3);
    offer.forEach(t => seen.add(t));
  }
  assert.deepEqual([...seen].sort(), Object.keys(types).filter(t => types[t].start).sort());
  assert.ok(Array.from({ length: 100 }, () => drawOffer(data.traps, rng, new Fresh(), ['subAgent'])).flat().some(p => p.trap === 'subAgent'));
});

test('trap capacity adds slots, and trap power raises damage, time and reach', () => {
  const run = new RunState(['openPlan'], 5, new Rng(1));
  assert.equal(emptySlots(run, stats), 2);
  run.ranks.trapCapacity = 4;
  run.traps.push({ type: 'boomtrap', x: null, y: null });
  assert.equal(emptySlots(run, stats), 5);
  const top = id => trapEffect(types[id], stats, 8);
  assert.deepEqual([top('boomtrap').damage, top('boomtrap').radius], [42, 5.5]);
  assert.equal(top('kernelPanic').duration, 10.5);
  assert.equal(top('ctrlZ').speed, 30);
  assert.equal(top('promptInjection').shove, 4);
});

test('traps go on free floor only: not on doors, walls, other traps or beside the server', () => {
  const field = new FlowField(data.layouts.openPlan.rows), taken = [{ x: 5, y: 5 }];
  for (const [x, y] of [[8, 0], [0, 0], [8, 3], [5, 5], [8, 8]]) assert.equal(canPlace(field, taken, x, y), false, `${x},${y}`);
  for (const [x, y] of [[5, 6], [6, 6], [10, 8], [8, 6]]) assert.ok(canPlace(field, taken, x, y), `${x},${y}`);
  assert.deepEqual(nearestPlace(field, taken, 8.5, 0.5), { x: 8, y: 1 });
  assert.equal(nearestPlace(field, taken, 8.5, 8.5, 1), null);
});

test('unused traps go back to the tray after every wave', () => {
  const run = new RunState(['openPlan', 'cubicles'], 15, new Rng(1));
  run.traps = [{ type: 'boomtrap', x: 5, y: 5 }];
  run.advance();
  assert.deepEqual(run.traps, [{ type: 'boomtrap', x: null, y: null }]);
});

test('Boomtrap: 10 damage within 2.5 tiles, once', () => {
  const t = setup('boomtrap');
  const a = t.add('bug', 5.5, 5.5, TOUGH), near = t.add('bug', 6.6, 5.5, TOUGH), far = t.add('bug', 9.5, 5.5, TOUGH);
  t.go(0.05);
  assert.deepEqual([a.hp, near.hp, far.hp], [490, 490, 500]);
  t.add('bug', 5.5, 5.5);
  t.go(0.1);
  assert.equal(t.fired(), 1);
  assert.equal(t.run.traps.length, 0);
});

test('Rate Limiter: 30% speed within 2 tiles for 4 s', () => {
  const walked = type => {
    const t = setup(type, { at: { x: 2, y: 5 } }), bug = t.add('bug', 2.5, 5.5);
    t.go(0.1);
    let path = 0;
    for (let i = 0; i < 60; i++) { t.go(STEP / 2); path += Math.hypot(bug.x - bug.lastX, bug.y - bug.lastY); }
    return path;
  };
  const ratio = walked('rateLimiter') / walked(null);
  assert.ok(ratio > 0.25 && ratio < 0.36, `${ratio}`);
  const t = setup('rateLimiter');
  t.add('bug', 5.5, 5.5);
  t.go(3.9); assert.equal(t.battle.traps.zones.length, 1);
  t.go(0.3); assert.equal(t.battle.traps.zones.length, 0);
});

test('Ctrl+Z: throws the robot back toward its door, unharmed by the throw itself', () => {
  const t = setup('ctrlZ', { at: { x: 2, y: 8 } }), door = t.battle.field.doors.find(d => d.id === 'W');
  const bug = t.add('bug', 2.5, 8.5, { ...TOUGH, door });
  t.go(STEP * 2);
  assert.equal(bug.hp, 500);
  assert.ok(bug.state === 'flying' && bug.vx < -12);
});

test('Context Window: pulls robots within 2.5 tiles into a clump for 2 s', () => {
  const t = setup('contextWindow'), spots = [[5.5, 5.5], [7.4, 5.5], [5.5, 3.6], [3.8, 6.5]];
  const bugs = spots.map(([x, y]) => t.add('bug', x, y));
  t.go(1.2);
  assert.ok(bugs.every(b => Math.hypot(b.x - 5.5, b.y - 5.5) < 0.9 && b.state === 'stunned'));
  t.go(1.2);
  assert.ok(bugs.every(b => b.state === 'walking'));
});

test('Kernel Panic: stuns for 2.5 s, or 10.5 s at full trap power', () => {
  for (const [trapPower, seconds] of [[0, 2.5], [8, 10.5]]) {
    const t = setup('kernelPanic', { trapPower }), bug = t.add('bug', 5.5, 5.5), near = t.add('bug', 7, 5.5);
    t.go(0.1);
    const x = near.x;
    t.go(seconds - 0.3);
    assert.ok(bug.state === 'stunned' && near.state === 'stunned' && Math.abs(near.x - x) < 0.01);
    t.go(0.4);
    assert.equal(bug.state, 'walking');
  }
});

test('Firewall: burns whoever stands in its cross for 10 damage a second', () => {
  const t = setup('firewall'), bug = t.add('bug', 5.5, 5.5, TOUGH);
  t.go(STEP * 2);
  const spots = t.battle.traps.zones[0].tiles.map(p => `${p.x},${p.y}`).sort();
  assert.deepEqual(spots, ['4,5', '5,4', '5,5', '5,6', '6,5']);
  t.battle.enemies.stun(bug, 9);
  t.go(4);
  assert.ok(bug.hp <= 472 && bug.hp >= 469, `${bug.hp}`);
});

test('Firewall: the cross grows with trap power and stops at walls and the server', () => {
  assert.deepEqual([0, 3, 4, 8].map(rank => trapEffect(types.firewall, stats, rank).length), [3, 3, 5, 5]);
  const field = new FlowField(['#####', '#...#', '#.#.#', '#...#', '#####']);
  assert.deepEqual(crossTiles(field, 1, 1, 5).map(p => `${p.x},${p.y}`).sort(), ['1,1', '1,2', '1,3', '2,1', '3,1']);
  assert.deepEqual(crossTiles(field, 2, 1, 5).map(p => `${p.x},${p.y}`).sort(), ['1,1', '2,1', '3,1']);
});

test('Sub-Agent: a second Punchbot fights for 7.1 s, or 30 s at full trap power, with the player\'s stats', () => {
  assert.equal(Math.round(trapEffect(types.subAgent, stats, 8).duration), 30);
  const t = setup('subAgent', { attackPower: 2, moveSpeed: 3 });
  t.add('bug', 5.5, 5.5);
  t.go(0.1);
  const [buddy] = t.battle.buddies.list;
  assert.deepEqual([buddy.value('attackPower'), buddy.value('moveSpeed')], [t.battle.bot.value('attackPower'), t.battle.bot.value('moveSpeed')]);
  const far = t.add('bug', 12.5, 5.5);
  t.go(4);
  assert.ok(far.state === 'gone', far.state);
  t.go(2.9);
  assert.equal(t.battle.buddies.list.length, 1);
  t.go(0.3);
  assert.equal(t.battle.buddies.list.length, 0);
});

test('Prompt Injection: the robot walks out of its door and shoves others for 1 damage each', () => {
  const t = setup('promptInjection', { at: { x: 4, y: 8 } }), door = t.battle.field.doors.find(d => d.id === 'W');
  const bug = t.add('bug', 4.5, 8.5, { ...TOUGH, door }), other = t.add('bug', 4.5, 6.5, TOUGH), third = t.add('bug', 4.5, 10.5, TOUGH);
  t.battle.enemies.stun(other, 20);
  t.battle.enemies.stun(third, 20);
  t.go(10);
  assert.equal(bug.state, 'gone');
  assert.equal(t.battle.kills, 1);
  assert.equal(other.hp + third.hp, 999);
  assert.equal(t.run.health, 100);
});

test('Floatbots pass over traps', () => {
  const t = setup('boomtrap');
  t.add('floatbot', 5.5, 5.5);
  t.go(1);
  assert.equal(t.fired(), 0);
});

test('a Scavenger carries a trap out of a door, and drops it armed when destroyed', () => {
  const steal = setup('boomtrap'), thief = steal.add('scavenger', 2.5, 5.5);
  steal.go(1.5);
  assert.ok(thief.loot && steal.fired() === 0);
  steal.go(8);
  assert.equal(thief.state, 'gone');
  assert.equal(steal.run.traps.length, 0);
  assert.equal(steal.battle.kills, 0);
  assert.equal(steal.run.health, 100);

  const drop = setup('boomtrap'), robber = drop.add('scavenger', 2.5, 5.5);
  drop.go(1.8);
  assert.ok(robber.loot);
  drop.battle.physics.damage(robber, 9);
  const [trap] = drop.run.traps;
  assert.ok(Math.hypot(trap.x + 0.5 - robber.x, trap.y + 0.5 - robber.y) < 0.8);
  drop.add('bug', trap.x + 0.5, trap.y + 0.5);
  drop.go(0.1);
  assert.equal(drop.fired(), 1);
});

test('whole runs with random traps end, and traps help', () => {
  const total = traps => Array.from({ length: 24 }, (_, i) => i + 1).reduce((sum, seed) => {     // fewer runs are mostly luck
    const r = autoPlay(data, seed, 'chase', [], traps, { waves: 5 });
    assert.ok(!r.stalled);
    return sum + r.waves.reduce((a, w) => a + w.hurt, 0);
  }, 0);
  const without = total(false), withTraps = total(true);
  console.log(`server damage over 24 runs: ${without} without traps, ${withTraps} with`);
  assert.ok(withTraps < without);
});

test('a trap right beside the server still fires', () => {
  for (const type of Object.keys(types)) {
    const t = setup(type, { at: { x: 8, y: 6 } });
    t.add('bug', 8.5, 4.5);
    t.go(3);
    assert.ok(t.events.some(e => e.type === 'trap' && e.trap === type), type);
  }
});

test('Hallucination: robots within 3 tiles fight each other for 5 s, then go on', () => {
  const t = setup('hallucination'), near = [[5.5, 5.5], [6.5, 5.5], [5.5, 6.7]].map(([x, y]) => t.add('bug', x, y, TOUGH));
  const far = t.add('bug', 12.5, 12.5, TOUGH);
  t.battle.enemies.stun(far, 30);
  t.go(4.8);
  assert.equal(t.run.health, 100);
  assert.ok(near.every(b => b.deluded > 0) && near.reduce((sum, b) => sum + 500 - b.hp, 0) >= 9);
  assert.equal(far.hp, 500);
  t.go(12);
  assert.ok(near.every(b => b.deluded <= 0) && t.run.health < 100);
});

test('a Boombot that sees things blows up its neighbours', () => {
  const t = setup('hallucination'), bomb = t.add('boombot', 5.5, 5.5), bug = t.add('bug', 6.2, 5.5);
  t.go(2);
  assert.deepEqual([bomb.state, bug.state, t.battle.kills, t.run.health], ['gone', 'gone', 2, 100]);
});

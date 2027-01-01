import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import WaveDirector, { squadSize } from '../src/core/WaveDirector.js';
import RunState from '../src/core/RunState.js';
import FlowField from '../src/core/FlowField.js';
import Rng from '../src/core/Rng.js';
import Battle from '../src/systems/Battle.js';
import { STEP, WAVE } from '../src/data/constants.js';
import { autoPlay } from './autoplay.js';

const json = name => JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url)));
const data = { layouts: json('layouts'), enemies: json('enemies'), stats: json('stats'), waves: json('waves'), traps: json('traps') };
const story = json('story');
const TOTALS = [12, 15, 18, 22, 29, 38, 46, 52, 57, 66, 81, 97, 97, 113, 158];
const STILL = { x: 0, y: 0 };

// A battle with nobody in it yet, and Punchbot parked in a corner.
function empty(wave = 1) {
  const rng = new Rng(4), run = new RunState(['openPlan'], 5, rng), events = [];
  run.wave = wave;
  const battle = new Battle(run, data, rng, e => events.push(e));
  battle.director.queue = [];
  battle.director.alarms = [];
  Object.assign(battle.bot, { x: 1.5, y: 15.5 });
  return { battle, run, events, enemies: battle.enemies, go: s => { for (let t = 0; t < s; t += STEP) battle.step(STILL, STEP); } };
}

test('every wave has the right number of known robots, and an opening line that fits', () => {
  data.waves.forEach((w, i) => {
    assert.equal(w.wave, i + 1);
    assert.equal(Object.values(w.robots).reduce((a, b) => a + b), TOTALS[i]);
    for (const type of Object.keys(w.robots)) assert.ok(data.enemies[type], type);
    assert.ok(story[w.ai].openings.every(line => line.length < 90));
  });
});

test('squads arrive whole, through one open door, in the first 90% of the wave, after an alarm', () => {
  for (const wave of data.waves) {
    const doors = wave.doors, spawned = [], alarms = [];
    const d = new WaveDirector(wave, new Rng(wave.wave));
    while (d.waiting && d.time < wave.seconds + 5) {
      d.step(STEP, (type, door) => spawned.push({ type, door, at: d.time }), door => alarms.push({ door, at: d.time }));
    }
    assert.equal(spawned.length, TOTALS[wave.wave - 1]);
    const size = squadSize(wave.wave);
    assert.equal(alarms.length, Math.ceil(spawned.length / size));
    alarms.forEach((alarm, i) => {
      const squad = spawned.slice(i * size, (i + 1) * size);
      assert.ok(doors.includes(alarm.door) && squad.every(s => s.door === alarm.door));
      assert.ok(Math.abs(squad[0].at - alarm.at - WAVE.warn) < 2 * STEP);
    });
    assert.ok(spawned.at(-1).at <= wave.seconds + 1);
  }
  assert.deepEqual([1, 5, 15].map(squadSize), [4, 5, 9]);
});

test('a full room holds robots outside instead of losing them', () => {
  const d = new WaveDirector(data.waves[0], new Rng(1));
  for (let t = 0; t < 40; t += STEP) d.step(STEP, () => false);
  assert.equal(d.waiting, 12);
});

test('robots wear the server down, and a Boombot hits it once for 10', () => {
  const a = empty();
  a.enemies.spawn('bug', 8.5, 6.2);
  a.go(5);
  assert.ok(a.run.health <= 97 && a.run.health >= 95, `${a.run.health}`);
  const b = empty();
  b.enemies.spawn('boombot', 8.5, 6.2);
  b.go(3);
  assert.equal(b.run.health, 90);
  assert.equal(b.enemies.list.length, 0);
  assert.equal(b.battle.kills, 0);
});

test('a destroyed Boombot takes its neighbors with it, and the chain counts them', () => {
  const { battle, enemies, events } = empty();
  const bomb = enemies.spawn('boombot', 4, 5), near = enemies.spawn('bug', 5, 5), far = enemies.spawn('bug', 4, 11);
  const second = enemies.spawn('boombot', 4, 6.2), next = enemies.spawn('bug', 4, 7.6);
  battle.physics.damage(bomb, 50);
  for (const e of [near, second, next]) assert.equal(e.state, 'gone');
  assert.equal(far.hp, 3);
  assert.equal(events.filter(e => e.type === 'blast').length, 2);
});

test('Floatbots cross walls in a straight line, and survive being punched over one', () => {
  const { battle, enemies, go } = empty(), bot = enemies.spawn('floatbot', 8.5, 0.6);
  go(1.9);
  assert.equal(battle.field.tile(Math.floor(bot.x), Math.floor(bot.y)), '#');
  battle.physics.punch(bot, 1, 0, 9, 1);
  go(0.8);
  assert.ok(bot.x > 10.5 && bot.state !== 'gone');
  go(8);
  assert.equal(bot.state, 'attacking');
});

test('health rises 4% a wave, and repair stops at full health', () => {
  assert.equal(empty(1).enemies.spawn('bug', 4, 4).hp, 3);
  assert.equal(empty(5).enemies.spawn('punchbot', 4, 4).hp, 6);
  const run = new RunState(['openPlan'], 5, new Rng(1));
  run.hurtServer(10);
  assert.equal(run.repair(), 10);
  run.hurtServer(60);
  assert.equal(run.repair(), 25);
  assert.equal(run.health, 65);
});

test('a Self-Healing Server gains 1 health every 2 s, but only while robots still arrive', () => {
  const play = (regen, seconds, setup = () => {}) => {
    const run = new RunState(['openPlan'], 15, new Rng(1));
    Object.assign(run, { regen, health: 50 });
    const battle = new Battle(run, data, new Rng(1));
    battle.enemies.step = () => {};                     // nobody attacks
    setup(battle, run);
    for (let t = 0; t < seconds; t += STEP) battle.step({ x: 0, y: 0 }, STEP);
    return run.health;
  };
  assert.equal(play(0, 9), 50);
  assert.equal(play(1, 9), 54);
  assert.equal(play(1, 9, (_, run) => { run.health = run.maxHealth - 1; }), 100);
  assert.equal(play(1, 9, battle => { battle.director = { waiting: 0, step() {} }; }), 50);
  assert.equal(play(1, 9, (_, run) => { run.health = 0; }), 0);
});

test('knocked-about robots never get stuck', () => {
  let stuck = 0;
  for (const id of Object.keys(data.layouts)) {
    const rng = new Rng(2), run = new RunState([id], 5, rng), { enemies, physics, field } = new Battle(run, data, rng);
    const marks = new Map(), doors = new FlowField(data.layouts[id].rows).doors;
    for (let i = 0; i < 60 * 45; i++) {
      if (i % 60 === 0) enemies.spawnAtDoor(rng.pick(['bug', 'spambot', 'punchbot']), rng.pick(doors)).hp = 1e9;
      const e = rng.pick(enemies.list), turn = rng.range(0, Math.PI * 2);
      if (i % 30 === 0 && e?.state === 'walking') physics.punch(e, Math.cos(turn), Math.sin(turn), rng.range(5, 17), 1);
      enemies.step(STEP);
      for (const b of enemies.list) {
        if (b.state === 'attacking' && (b.age = (b.age ?? 0) + 1) > 240) b.state = 'gone';     // keep the room from filling
        const mark = marks.get(b);
        if (b.state !== 'walking') marks.delete(b);
        else if (!mark || Math.hypot(b.x - mark.x, b.y - mark.y) > 0.3) marks.set(b, { x: b.x, y: b.y, i });
        else if (i - mark.i === 120) stuck++;
      }
      assert.ok(enemies.list.every(b => field.isFloor(Math.floor(b.x), Math.floor(b.y))));
    }
  }
  assert.equal(stuck, 0);
});

test('waves 1 to 5 can be won by moving and spending points, and lost by standing still', () => {
  const played = [1, 2, 3, 4, 5, 6].map(seed => autoPlay(data, seed, 'chase', ['attackPower', 'attackSpeed', 'moveSpeed', 'attackPower', 'attackSpeed', 'attackPower', 'moveSpeed', 'attackSpeed'], false, { waves: 5 }));
  assert.ok(played.filter(r => r.won).length >= 4);
  for (const r of played.filter(p => p.won)) assert.equal(r.waves.length, 5);
  for (const seed of [1, 2, 3]) {
    const idle = autoPlay(data, seed, 'idle');
    assert.ok(!idle.won && !idle.stalled);
  }
});

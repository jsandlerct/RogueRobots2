import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import RunState from '../src/core/RunState.js';
import Rng from '../src/core/Rng.js';
import WaveDirector from '../src/core/WaveDirector.js';
import Battle from '../src/systems/Battle.js';
import { STEP } from '../src/data/constants.js';
import { autoPlay } from './autoplay.js';

const json = name => JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url)));
const data = { layouts: json('layouts'), enemies: json('enemies'), stats: json('stats'), waves: json('waves'), traps: json('traps') };

function empty(layout = 'openPlan') {
  const rng = new Rng(4), run = new RunState([layout], 5, rng), events = [];
  const battle = new Battle(run, data, rng, e => events.push(e));
  battle.director.queue = [];
  battle.director.alarms = [];
  Object.assign(battle.bot, { x: 1.5, y: 15.5 });
  return { battle, run, events, enemies: battle.enemies, go: s => { for (let t = 0; t < s; t += STEP) battle.step({ x: 0, y: 0 }, STEP); } };
}

test('Spawnbots burst into 3 Bugs after 5 s, unless destroyed first', () => {
  const t = empty();
  t.enemies.spawn('spawnbot', 3.5, 3.5);
  t.go(4.9); assert.equal(t.enemies.list.length, 1);
  t.go(0.3);
  assert.deepEqual(t.enemies.list.map(e => e.type), ['bug', 'bug', 'bug']);
  assert.equal(t.battle.kills, 0);
  const u = empty();
  u.battle.physics.damage(u.enemies.spawn('spawnbot', 3.5, 3.5), 50);
  u.go(6);
  assert.equal(u.enemies.list.length, 0);
});

test('shooters stop at their range and hit the server from there', () => {
  for (const [type, range, dmg] of [['zapbot', 3, 2], ['cannonbot', 5, 5], ['snipebot', 7, 5]]) {
    const t = empty(), e = t.enemies.spawnAtDoor(type, t.battle.field.doors.find(d => d.id === 'W'));
    for (let i = 0; i < 60 * 20 && e.state !== 'attacking'; i++) t.go(STEP / 2);
    const gap = Math.max(7 - e.x, 0);
    assert.ok(gap <= range && gap > range - 1.6 && e.x >= 1, `${type} at ${e.x}`);
    const x = e.x;
    t.go(0.5);
    assert.equal(t.run.health, 100 - dmg);
    assert.equal(e.x, x);
  }
});

test('Commandos land 1 s later, at least 4 steps from the server', () => {
  const t = empty();
  for (let i = 0; i < 40; i++) t.enemies.spawnAtDoor('commando', t.battle.field.doors[0]);
  assert.equal(t.enemies.list.length, 0);
  assert.equal(t.battle.enemiesLeft, 40);
  assert.ok(t.enemies.landing.every(d => t.battle.field.distance(Math.floor(d.x), Math.floor(d.y)) >= 4));
  t.go(1.05);
  assert.equal(t.enemies.list.length, 40);
});

test('Medibots heal 1 health every 3 s, never past full, and never attack', () => {
  const t = empty(), medic = t.enemies.spawn('medibot', 3.5, 3.5), hurt = t.enemies.spawn('tankbot', 4.5, 3.5);
  hurt.hp = hurt.maxHp - 2;
  t.enemies.stun(medic, 99); t.enemies.stun(hurt, 99);
  t.go(3.1); assert.equal(hurt.hp, hurt.maxHp - 1);
  t.go(9); assert.equal(hurt.hp, hurt.maxHp);
  const u = empty();
  u.enemies.spawn('medibot', 8.5, 6);
  u.go(6);
  assert.equal(u.run.health, 100);
});

test('Carrierbots release a Punchbot every 10 s', () => {
  const t = empty(), e = t.enemies.spawn('carrierbot', 3.5, 3.5);
  t.enemies.stun(e, 99);
  t.go(20.2);
  assert.equal(t.enemies.list.filter(o => o.type === 'punchbot').length, 2);
});

test('the Juggernaut comes once, last, and walks in through every door of every room', () => {
  for (let seed = 1; seed < 20; seed++) {
    const { queue } = new WaveDirector(data.waves[14], new Rng(seed));
    assert.equal(queue.findIndex(q => q.type === 'juggernaut'), queue.length - 1);
  }
  for (const layout of Object.keys(data.layouts)) for (const id of ['N', 'E', 'S', 'W']) {
    const t = empty(layout), door = t.battle.field.doors.find(d => d.id === id);
    const boss = t.enemies.spawnAtDoor('juggernaut', door);
    t.enemies.spawnAtDoor('tankbot', door);                      // someone pushing from behind
    for (let i = 0; i < 60 * 60 && t.run.health === 100; i++) t.battle.step({ x: 0, y: 0 }, STEP);
    assert.ok(t.run.health < 100 && t.battle.field.isFloor(Math.floor(boss.x), Math.floor(boss.y)), `${layout} ${id}`);
  }
});

test('full runs always end: some won with upgrades, none without', () => {
  const plan = ['attackSpeed', 'attackPower', 'moveSpeed', 'attackSpeed', 'attackPower'];
  const played = [1, 2, 3, 4, 10].map(seed => autoPlay(data, seed, 'chase', Array(6).fill(plan).flat(), true));
  assert.ok(played.every(r => !r.stalled));
  assert.ok(played.some(r => r.won && r.waves.length === 15));
  for (const seed of [1, 2, 3]) {
    const bare = autoPlay(data, seed, 'chase');
    assert.ok(!bare.won && !bare.stalled && bare.waves.length >= 4 && bare.waves.length <= 9, `${bare.waves.length}`);
  }
});

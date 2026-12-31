import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import FlowField from '../src/core/FlowField.js';
import Physics, { launchSpeed } from '../src/core/Physics.js';
import Rng from '../src/core/Rng.js';
import EnemySystem from '../src/systems/EnemySystem.js';
import PunchSystem from '../src/systems/PunchSystem.js';
import Punchbot from '../src/entities/Punchbot.js';
import { STEP, PHYSICS } from '../src/data/constants.js';

const json = name => JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url)));
const layouts = json('layouts'), types = json('enemies'), stats = json('stats');
const near = (a, b, by) => assert.ok(Math.abs(a - b) <= by, `${a} is not within ${by} of ${b}`);

function room(id = 'openPlan', seed = 1) {
  const field = new FlowField(layouts[id].rows), events = [];
  const physics = new Physics(field, e => events.push(e));
  const enemies = new EnemySystem(field, physics, new Rng(seed), types);
  return { field, physics, enemies, events };
}
const run = (r, seconds) => { for (let t = 0; t < seconds; t += STEP) r.enemies.step(STEP); };

for (const [id, layout] of Object.entries(layouts)) {
  test(`${layout.name}: every door has two equal routes, chosen about 50/50`, () => {
    const field = new FlowField(layout.rows), rng = new Rng(7);
    assert.equal(field.doors.length, 4);
    for (const door of field.doors) {
      const routes = new Map();
      for (let i = 0; i < 2000; i++) {
        let { x, y, dir } = door, path = '';
        while (field.distance(x, y) > 0) {
          dir = field.next(x, y, dir, rng);
          x += dir.x; y += dir.y; path += `${dir.x},${dir.y};`;
        }
        routes.set(path, (routes.get(path) ?? 0) + 1);
      }
      assert.equal(routes.size, 2);
      for (const [path, n] of routes) {
        assert.equal(path.split(';').length - 1, field.distance(door.x, door.y));
        near(n / 2000, 0.5, 0.05);
      }
    }
  });

  test(`${layout.name}: walking Bugs reach the server and stay out of walls`, () => {
    const r = room(id, 3);
    for (const door of r.field.doors) for (let i = 0; i < 3; i++) { r.enemies.spawnAtDoor('bug', door); run(r, 0.4); }
    for (let t = 0; t < 20; t += STEP) {
      r.enemies.step(STEP);
      for (const e of r.enemies.list) assert.ok(r.field.isFloor(Math.floor(e.x), Math.floor(e.y)));
    }
    assert.ok(r.enemies.list.every(e => e.state === 'attacking'));
  });
}

test('launch distance follows attack power and weight', () => {
  for (const [rank, weight, tiles] of [[0, 1, 2.67], [8, 1, 12.9], [0, 3, 0.89]]) {
    const r = room(), bug = r.enemies.spawn('bug', 1.6, 1.5);
    Object.assign(bug, { weight, hp: 99 });
    r.physics.punch(bug, 1, 0, launchSpeed(stats.attackPower, rank, weight), 1);
    for (let i = 0; i < 200 && bug.state === 'flying'; i++) r.physics.step([bug], STEP);
    near(bug.x - 1.6, tiles, 0.15);
  }
});

test('a struck robot flies too, and the chain counts it', () => {
  const r = room();
  for (let i = 0; i < 4; i++) r.enemies.spawn('bug', 3 + i, 1.5).hp = 99;
  const chain = r.physics.punch(r.enemies.list[0], 1, 0, 14, 1);
  for (let i = 0; i < 120; i++) r.physics.step(r.enemies.list, STEP);
  assert.equal(chain.size, 4);
  assert.deepEqual(r.events.filter(e => e.type === 'launch')
    .map(e => e.link).slice(0, 4), [0, 1, 2, 3]);
});

test('armor reduces damage but never below 1', () => {
  const r = room(), bug = r.enemies.spawn('bug', 3.5, 1.5);
  Object.assign(bug, { armor: 2, hp: 10 });
  r.physics.damage(bug, 5); assert.equal(bug.hp, 7);
  r.physics.damage(bug, 1); assert.equal(bug.hp, 6);
});

test('walls hurt fast robots and return half their speed', () => {
  const r = room(), bug = r.enemies.spawn('bug', 15.4, 1.5);
  bug.hp = 99;
  r.physics.punch(bug, 1, 0, 12, 1);
  r.physics.step([bug], STEP * 3);
  assert.ok(bug.vx < 0);
  near(bug.vx, -12 * PHYSICS.wallKeep, 0.6);
  assert.ok(bug.hp <= 95);
});

test('a robot punched through a door is destroyed', () => {
  const r = room(), bug = r.enemies.spawn('bug', 8.5, 1.5);
  bug.hp = 99;
  r.physics.punch(bug, 0, -1, 10, 1);
  run(r, 0.5);
  assert.equal(r.enemies.list.length, 0);
  assert.ok(r.events.some(e => e.type === 'eject'));
});

test('a destroyed robot keeps flying as a wreck and hits others', () => {
  const r = room(), bug = r.enemies.spawn('bug', 3, 1.5), other = r.enemies.spawn('bug', 5, 1.5);
  other.hp = 99;
  r.physics.punch(bug, 1, 0, 12, 50);
  assert.equal(bug.state, 'wreck');
  run(r, 0.4);
  assert.ok(other.hp < 99);
});

test('nothing ends up inside a wall, even at full power in every layout', () => {
  for (const id of Object.keys(layouts)) {
    const r = room(id, 5), rng = new Rng(9);
    for (let i = 0; i < 40; i++) {
      const x = 1 + Math.floor(rng.next() * 15), y = 1 + Math.floor(rng.next() * 15);
      if (r.field.isFloor(x, y)) r.enemies.spawn('bug', x + 0.5, y + 0.5).hp = 9999;
    }
    for (let i = 0; i < 1200; i++) {
      if (i % 10 === 0) {
        const e = rng.pick(r.enemies.list), a = rng.next() * 7;
        if (e.state !== 'flying') r.physics.punch(e, Math.cos(a), Math.sin(a), 17.6, 1);
      }
      r.enemies.step(STEP);
      for (const e of r.enemies.list) assert.ok(r.field.isFloor(Math.floor(e.x), Math.floor(e.y)), `${id} ${e.x},${e.y}`);
    }
  }
});

function crowdKills(rank) {
  let kills = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const r = room('openPlan', seed), rng = new Rng(seed), bot = new Punchbot(stats);
    bot.ranks.attackPower = rank;
    Object.assign(bot, { x: 6, y: 5.6 });
    r.enemies.spawn('bug', 5.1, 5.2);
    for (let i = 0; i < 11; i++) {
      r.enemies.spawn('bug', 4.4 - (i % 4) * 0.75 + rng.range(0, 0.2), 5.6 - Math.floor(i / 4) * 0.75 - (i % 4) * 0.3 - rng.range(0, 0.15));
    }
    const punches = new PunchSystem(bot, r.enemies, r.physics);
    for (let t = 0; t < 0.1; t += STEP) punches.step(STEP);
    for (let t = 0; t < 3; t += STEP) r.physics.step(r.enemies.list, STEP);
    kills += r.events.filter(e => e.type === 'kill').length;
  }
  return kills / 20;
}

test('one punch into a crowd of 12 destroys several, and more with power', () => {
  const weak = crowdKills(0), strong = crowdKills(8);
  console.log(`kills per punch: rank 0 ${weak}, rank 8 ${strong}`);
  assert.ok(weak >= 3 && weak <= 6.5);
  assert.ok(strong >= weak + 2);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Profile from '../src/core/Profile.js';
import { ability, facts, healthAt, isMet } from '../src/core/Guide.js';
import Battle from '../src/systems/Battle.js';
import RunState from '../src/core/RunState.js';
import Rng from '../src/core/Rng.js';

const json = name => JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url)));
const data = { layouts: json('layouts'), enemies: json('enemies'), stats: json('stats'), waves: json('waves'), traps: json('traps') };
const guide = json('guide'), { enemies, waves } = data;

test('the guide covers every robot, with every number filled in', () => {
  assert.deepEqual(Object.keys(guide), Object.keys(enemies));
  for (const [id, text] of Object.entries(guide)) {
    const words = ability(text, enemies[id]);
    assert.ok(!/[{}]|undefined|object/.test(words) && words.length <= 130, `${words.length}: ${words}`);
    for (const [name, value] of facts(id, enemies[id], waves)) assert.ok(!/undefined|NaN|null/.test(value) && value.length <= 20, `${id} ${name}: ${value}`);
  }
});

test('the guide shows the health robots really have', () => {
  for (const wave of [1, 9, 15]) {
    const run = new RunState(['openPlan'], 15, new Rng(1));
    Object.assign(run, { wave, layouts: ['openPlan', 'openPlan', 'openPlan'] });
    const battle = new Battle(run, data, new Rng(2));
    for (const id of Object.keys(enemies)) assert.equal(battle.enemies.spawn(id, 3, 3, null, true).hp, healthAt(enemies[id], wave), id);
  }
});

test('the guide does not give The Board away', () => assert.ok(!/board/i.test(JSON.stringify(guide))));

test('a robot is met once it has been in the room, in any run, and that outlives a reload', () => {
  const kept = {}, storage = { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } };
  const met = profile => Object.keys(enemies).filter(id => isMet(id, profile, waves));
  const first = new Profile(json('tuning'), storage);
  assert.deepEqual(met(first), []);
  first.meet([{ type: 'bug' }, { type: 'bug' }, { type: 'zapbot' }]);
  const later = new Profile(json('tuning'), storage);
  assert.deepEqual(met(later), ['bug', 'zapbot']);
  later.bestWave = 2;                                    // cleared before the guide existed
  assert.deepEqual(met(later), ['bug', 'spambot', 'scavenger', 'zapbot']);
});

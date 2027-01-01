import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Profile from '../src/core/Profile.js';
import RunState from '../src/core/RunState.js';
import Rng from '../src/core/Rng.js';

const json = name => JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url)));
const tuning = json('tuning'), { types } = json('traps');
const memory = (kept = {}) => ({ getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } });
const newRun = () => new RunState(['openPlan', 'cubicles', 'hotDesks'], 15, new Rng(1));

test('buying everything costs 100 tokens, as the spec says', () => {
  assert.equal(tuning.flatMap(t => t.costs).reduce((a, b) => a + b), 100);
});

test('a cleared wave pays 1 token and the last pays 5 more', () => {
  const profile = new Profile(tuning, memory()), run = newRun();
  for (; run.wave < 15; run.advance()) assert.equal(profile.waveCleared(run), 1);
  assert.equal(profile.waveCleared(run), 6);
  assert.deepEqual([profile.tokens, run.tokens, profile.bestWave], [20, 20, 15]);
});

test('upgrades and records survive a reload', () => {
  const storage = memory(), first = new Profile(tuning, storage), run = newRun();
  Object.assign(first, { tokens: 20 });
  run.bestChain = 9;
  first.record(run);
  assert.ok(first.buy('power') && first.buy('power'));
  assert.equal(first.buy('power'), false);              // top level
  assert.equal(first.buy('healing'), false);            // 5 left, costs 8
  const again = new Profile(tuning, storage);
  assert.deepEqual([again.tokens, again.levels.power, again.bestChain], [5, 2, 9]);
});

test('broken or blocked storage starts a fresh profile instead of failing', () => {
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  for (const storage of [null, blocked, memory({ rr2_profile: '{oops' }), memory({ rr2_profile: '{"tokens":-4,"levels":{"power":99}}' })]) {
    const profile = new Profile(tuning, storage);
    assert.equal(profile.tokens, 0);
    profile.save();
  }
});

test('every upgrade changes how a run starts', () => {
  const profile = new Profile(tuning, memory());
  for (const t of tuning) profile.levels[t.id] = t.costs.length;
  const run = profile.applyTo(newRun());
  assert.deepEqual(run.ranks, { attackPower: 2, attackSpeed: 2, moveSpeed: 2, trapCapacity: 0, trapPower: 0 });
  assert.deepEqual([run.health, run.maxHealth], [150, 150]);
  assert.equal(run.regen, 1);
  assert.deepEqual(profile.traps.sort(), Object.keys(types).filter(id => !types[id].start).sort());
});

test('a trap bought in the middle of a run is offered in that run', () => {
  const profile = new Profile(tuning, memory({ rr2_profile: '{"tokens":4}' }));
  profile.applyTo(newRun());
  assert.deepEqual(profile.traps, []);
  assert.ok(profile.buy('firewall'));
  assert.deepEqual(profile.traps, ['firewall']);
});

test('a game left open elsewhere does not undo an upgrade', () => {
  const storage = memory(), first = new Profile(tuning, storage);
  Object.assign(first, { tokens: 9 }).save();
  const other = new Profile(tuning, storage);
  assert.ok(first.buy('power'));
  assert.equal(other.applyTo(newRun()).ranks.attackPower, 1);
  other.waveCleared(newRun());
  assert.deepEqual([other.tokens, other.levels.power], [5, 1]);
});

test('without storage, upgrades still work until the page closes', () => {
  const profile = new Profile(tuning, null), run = newRun();
  for (; run.wave < 7; run.advance()) profile.waveCleared(run);
  assert.ok(profile.buy('power'));
  assert.deepEqual([profile.kept, profile.tokens, profile.applyTo(newRun()).ranks.attackPower], [false, 1, 1]);
});

test('Honeypot is paid back', () => {
  const profile = new Profile(tuning, memory({ rr2_profile: '{"tokens":11,"levels":{"honeypot":1}}' }));
  assert.ok(profile.buy('subAgent'));
  assert.deepEqual([profile.tokens, profile.traps], [0, ['subAgent']]);
});

test('Extra Context is paid back too', () => {
  const profile = new Profile(tuning, memory({ rr2_profile: '{"tokens":1,"levels":{"context":1}}' }));
  assert.equal(profile.tokens, 9);
  assert.ok(profile.buy('healing'));
  assert.equal(profile.tokens, 1);
});

test('the retired Regenerate Response is paid back once', () => {
  const storage = memory({ rr2_profile: '{"tokens":2,"levels":{"reroll":1,"power":1}}' }), profile = new Profile(tuning, storage);
  profile.refresh();
  assert.equal(profile.tokens, 8);
  assert.ok(profile.buy('hallucination'));
  assert.deepEqual([new Profile(tuning, storage).tokens, profile.levels.power], [2, 1]);
});

test('a run has a new best chain only when it beats the record it started with', () => {
  const profile = new Profile(tuning, memory()), first = profile.applyTo(newRun());
  first.bestChain = 9;
  profile.waveCleared(first);                            // the record goes up during the run
  assert.ok(first.newBestChain);
  const second = profile.applyTo(newRun());
  second.bestChain = 9;
  assert.equal(second.newBestChain, false);
  const old = RunState.restore({ ...newRun().toJSON(), bestChain: 30, chainToBeat: undefined });
  assert.equal(old.newBestChain, false);                 // saved before runs knew the record
});

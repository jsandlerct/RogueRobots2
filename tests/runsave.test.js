import test from 'node:test';
import assert from 'node:assert/strict';
import RunSave from '../src/core/RunSave.js';
import RunState from '../src/core/RunState.js';
import Rng from '../src/core/Rng.js';
import { RUN_KEY } from '../src/data/constants.js';

const memory = (kept = {}) => ({ getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; }, removeItem: k => { delete kept[k]; } });

test('a saved run comes back whole, without what happened after the save', () => {
  const save = new RunSave(memory()), run = new RunState(['a', 'b', 'c'], 15, new Rng(1));
  assert.equal(save.load(), null);
  Object.assign(run, { wave: 7, health: 60, points: 1, regen: 1, traps: [{ type: 'boomtrap', x: 8, y: 6 }] });
  run.ranks.attackPower = 3;
  run.met.add('bug');
  const before = structuredClone({ ...run });
  save.store(run, 'PlacementScene');
  run.traps = [];
  run.hurtServer(50);
  const back = save.load();
  assert.equal(back.scene, 'PlacementScene');
  assert.deepEqual({ ...back.run }, before);
  assert.deepEqual([back.run.layout, back.run.lost], [run.layout, false]);
  back.run.advance();
  assert.equal(back.run.wave, 8);
  save.clear();
  assert.equal(save.load(), null);
});

test('a trap that is gone leaves a saved run, and its slot is offered again', () => {
  const save = new RunSave(memory()), run = new RunState(['a', 'b', 'c'], 15, new Rng(1));
  run.traps = [{ type: 'honeypot', x: 3, y: 3 }, { type: 'boomtrap', x: 4, y: 4 }];
  save.store(run, 'PlacementScene');
  const back = save.load();
  assert.deepEqual([back.scene, back.run.traps.map(t => t.type)], ['TrapScene', ['boomtrap']]);
});

test('a broken or old save, or no storage, means no run', () => {
  assert.equal(new RunSave(memory({ [RUN_KEY]: '{oops' })).load(), null);
  assert.equal(new RunSave(memory({ [RUN_KEY]: '{"version":0,"run":{}}' })).load(), null);
  const none = new RunSave(null);
  none.store({}, 'TrapScene');
  none.clear();
  assert.equal(none.load(), null);
});

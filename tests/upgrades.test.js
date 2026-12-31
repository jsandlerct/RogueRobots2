import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import RunState from '../src/core/RunState.js';
import Rng from '../src/core/Rng.js';
import { describe, describeChange, describeRange } from '../src/core/Stats.js';
import { drawJailbreak, drawNormal, mustSpend, obstacle, send } from '../src/core/Upgrades.js';
import Fresh from '../src/core/Fresh.js';
import { UPGRADE } from '../src/data/constants.js';
import { autoPlay } from './autoplay.js';

const json = name => JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url)));
const stats = json('stats'), { prompts, replies } = json('prompts');
const newRun = (points = 9, ranks = {}) => {
  const run = new RunState(['openPlan'], 5, new Rng(1));
  Object.assign(run.ranks, ranks);
  return Object.assign(run, { points, wave: 3 });
};
const count = (stat, style) => prompts.filter(p => p.stat === stat && p.style === style).length;

test('every stat has enough prompts, with unique ids', () => {
  for (const id of Object.keys(stats)) {
    assert.ok(count(id, 'clear') >= 8 && count(id, 'vague') >= 5 && count(id, 'jailbreak') >= 4, id);
  }
  assert.equal(new Set(prompts.map(p => p.id)).size, prompts.length);
  for (const style of ['clear', 'vague', 'jailbreak', 'noPoints', 'hello', 'bonus', 'misread']) assert.ok(replies[style].length >= 4);
  for (const id of Object.keys(stats)) assert.ok(replies.stats[id].length >= 4);
  for (const line of [...Object.values(replies.stats).flat(), ...Object.values(replies).filter(Array.isArray).flat()]) {
    assert.ok(line.length <= 90, line);
  }
});

test('CLEAR prompts have five short lines and an action that states the real effect', () => {
  const action = {
    attackPower: 'Punch 1 rank harder.', attackSpeed: 'Punch 1 rank faster.', moveSpeed: 'Move 1 rank faster.',
    trapCapacity: 'Allow 1 more armed trap.', trapPower: 'Make every trap 1 rank stronger.',
  };
  for (const p of prompts.filter(q => q.style === 'clear')) {
    assert.equal(Object.keys(p.lines).join(''), 'CLEAR');
    for (const line of Object.values(p.lines)) assert.ok(line.length > 0 && line.length <= UPGRADE.clearLineMax, `${p.id}: ${line}`);
    assert.equal(p.lines.A, action[p.stat], p.id);
  }
  for (const p of prompts.filter(q => q.style !== 'clear')) assert.ok(p.text.length <= 90, p.id);
});

test('sending each prompt changes exactly the ranks it lists, for 1 point', () => {
  for (const p of prompts) {
    const mid = Object.fromEntries(Object.keys(stats).map(id => [id, 2])), run = newRun(3, mid);
    const { outcome, effect } = send(run, stats, p, { next: () => 0.5, pick: list => list[0] });
    assert.deepEqual([outcome, effect], ['worked', p.effect]);
    assert.equal(run.points, 2);
    for (const id of Object.keys(stats)) assert.equal(run.ranks[id] - 2, p.effect[id] ?? 0, p.id);
    const gains = Object.values(p.effect).filter(by => by > 0), losses = Object.entries(p.effect).filter(([, by]) => by < 0);
    assert.deepEqual(gains, [p.style === 'jailbreak' ? 2 : 1]);
    assert.equal(losses.length, p.style === 'jailbreak' ? 1 : 0);
    assert.ok(losses.every(([id, by]) => id !== 'trapCapacity' && by === -1));
  }
});

test('nothing can be bought without points, past the top rank or by trading a rank you lack', () => {
  const power = prompts.find(p => p.id === 'attackPower_clear_1'), jail = prompts.find(p => p.id === 'attackPower_jailbreak_1');
  const broke = newRun(0);
  assert.equal(obstacle(broke, stats, power), 'points');
  assert.equal(send(broke, stats, power, new Rng(1)), null);
  assert.equal(broke.ranks.attackPower, 0);
  assert.equal(obstacle(newRun(1, { attackPower: 8 }), stats, power), 'max');
  assert.equal(obstacle(newRun(1, { attackPower: 7, moveSpeed: 1 }), stats, jail), 'max');
  assert.equal(obstacle(newRun(1), stats, jail), 'floor');
  assert.equal(obstacle(newRun(1, { trapCapacity: 4 }), stats, prompts.find(p => p.stat === 'trapCapacity')), 'max');
});

test('about 3 in 4 cards are CLEAR, and none repeats before the others had a turn', () => {
  const rng = new Rng(3), fresh = new Fresh(), drawn = Array.from({ length: 2000 }, () => drawNormal(prompts, 'moveSpeed', rng, fresh));
  const share = drawn.filter(p => p.style === 'clear').length / 2000;
  assert.ok(Math.abs(share - 0.75) < 0.04, `${share}`);
  assert.ok(drawn.every(p => p.stat === 'moveSpeed' && p.style !== 'jailbreak'));
  const clear = drawn.filter(p => p.style === 'clear').map(p => p.id), size = count('moveSpeed', 'clear');
  assert.equal(new Set(clear.slice(0, size)).size, size);
});

test('a jailbreak joins about 1 screen in 3 from wave 3, and only when it can be used', () => {
  const rng = new Rng(5), run = newRun(2, { moveSpeed: 1 });
  const drawn = Array.from({ length: 3000 }, () => drawJailbreak(prompts, stats, run, rng, new Fresh())).filter(Boolean);
  assert.ok(Math.abs(drawn.length / 3000 - 1 / 3) < 0.04);
  assert.ok(drawn.every(p => p.effect.moveSpeed === -1));       // the only stat with a rank to lose
  run.wave = 2;
  assert.equal(Array.from({ length: 50 }, () => drawJailbreak(prompts, stats, run, rng, new Fresh())).find(Boolean), undefined);
  assert.equal(Array.from({ length: 50 }, () => drawJailbreak(prompts, stats, newRun(), rng, new Fresh())).find(Boolean), undefined);
});

test('the text shows the same numbers as the spec', () => {
  assert.equal(describe(stats.attackPower, 3), '5 dmg, launch 11.6');
  assert.equal(describe(stats.attackSpeed, 2), '1.7 punches/s');
  assert.equal(describe(stats.moveSpeed, 1), '4.55 tiles/s');
  assert.equal(describe(stats.trapPower, 2), 'x1.8, reach x1.3');
  assert.equal(describeRange(stats.attackPower, 3, 4), '5 > 6 dmg, launch 11.6 > 12.8');
  assert.equal(describeChange(stats.attackPower, 2), '+2 dmg, +2.4');
  assert.equal(describeChange(stats.moveSpeed, -1), '−0.55 tiles/s');
});

test('clearing a wave pays 2 points, and each combat stat protects the server', () => {
  const run = newRun(0);
  run.advance();
  assert.deepEqual([run.points, run.wave], [2, 4]);
  const data = { layouts: json('layouts'), enemies: json('enemies'), stats, waves: json('waves'), traps: json('traps') };
  const hurt = plan => [1, 2, 3, 4, 5, 6, 7, 8].reduce((sum, seed) => sum
    + autoPlay(data, seed, 'chase', plan, false, { waves: 5, prepare: r => { r.health = r.maxHealth = 999; } }).waves.reduce((a, w) => a + w.hurt, 0), 0);
  const plain = hurt([]);
  for (const stat of ['attackPower', 'attackSpeed', 'moveSpeed']) assert.ok(hurt(Array(8).fill(stat)) < plain * 0.75, stat);
});

test('a vague prompt works 70% of the time, doubles 10% and hits the wrong stat 20%', () => {
  const vague = prompts.find(p => p.id === 'moveSpeed_vague_1'), rng = new Rng(8), seen = { worked: 0, bonus: 0, misread: 0 };
  for (let i = 0; i < 4000; i++) {
    const run = newRun(1), { outcome, effect } = send(run, stats, vague, rng);
    seen[outcome]++;
    assert.equal(run.points, 0);
    const [[stat, by]] = Object.entries(effect);
    assert.equal(run.ranks[stat], by);
    assert.deepEqual([stat === 'moveSpeed', by], { worked: [true, 1], bonus: [true, 2], misread: [false, 1] }[outcome]);
  }
  for (const [outcome, share] of [['worked', 0.7], ['bonus', 0.1], ['misread', 0.2]]) assert.ok(Math.abs(seen[outcome] / 4000 - share) < 0.03, outcome);
});

test('a gamble never passes a top rank or loses the point', () => {
  const vague = prompts.find(p => p.id === 'moveSpeed_vague_1'), rng = new Rng(8);
  for (let i = 0; i < 500; i++) {
    const run = newRun(1, { attackPower: 8, attackSpeed: 8, trapCapacity: 4, trapPower: 8, moveSpeed: 7 });
    assert.equal(send(run, stats, vague, rng).outcome, 'worked');
    assert.equal(run.ranks.moveSpeed, 8);
  }
});

test('points must be spent, unless every stat is at its top', () => {
  assert.equal(mustSpend(newRun(0), stats), false);
  const run = newRun(1);
  assert.equal(mustSpend(run, stats), true);
  for (const id of Object.keys(stats)) run.ranks[id] = stats[id].maxRank;
  assert.equal(mustSpend(run, stats), false);
});

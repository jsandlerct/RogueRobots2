import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Chatter from '../src/systems/Chatter.js';
import RunState from '../src/core/RunState.js';
import Rng from '../src/core/Rng.js';
import { TALK, TAUNT_AT } from '../src/data/constants.js';

const json = name => JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url)));
const story = json('story'), waves = json('waves'), enemies = json('enemies');

function talk(wave) {
  const run = new RunState(['a', 'b', 'c'], 15, new Rng(1)), said = [];
  run.wave = wave;
  const ai = story[waves[wave - 1].ai];
  const chatter = new Chatter({ run, story, ai, rng: new Rng(2), touch: true, say: (who, text) => said.push([who.name, text]) });
  return { run, said, chatter, ai };
}

test('every wave has an AI with opening and losing lines, and every robot has a tip', () => {
  const all = [...waves.flatMap(w => [...story[w.ai].openings, ...story[w.ai].closings, ...story[w.ai].taunts, story[w.ai].gloat]), ...Object.values(story.robots),
    ...Object.values(story.lines).flat(), ...Object.values(story.scenes).flat().map(m => m.text), story.board.reveal];
  for (const line of all) assert.ok(line.length <= 90, `${line.length}: ${line}`);
  assert.deepEqual(Object.keys(story.robots).sort(), Object.keys(enemies).sort());
  for (const line of Object.values(story.scenes).flat()) assert.ok(story[line.who], line.who);
});

test('The Board is never named before wave 15 ends the secret', () => {
  const early = JSON.stringify([story.scenes.intro, story.scenes.afterWave5, story.scenes.afterWave10, story.lines, story.robots]);
  assert.ok(!/board/i.test(early));
});

test('a robot is introduced once per run, after the opening line has had its time', () => {
  const { said, chatter, run } = talk(4);
  chatter.update(16, [{ type: 'bug' }, { type: 'bug' }]);
  assert.equal(said.length, 1);
  chatter.update(TALK.holdMs, []);
  assert.deepEqual(said[1], ['Promptimus', story.robots.bug]);
  chatter.update(TALK.holdMs, [{ type: 'bug' }]);
  assert.equal(said.length, 2);
  assert.ok(run.met.has('bug'));
});

test('damage to the server is mentioned at the first hit, at half and at a quarter', () => {
  const { said, chatter, run } = talk(4), hit = health => { run.health = health; chatter.onEvent({ type: 'serverHit' }); };
  [99, 90, 50, 40, 25, 10].forEach(hit);
  assert.equal(said.length, 4);
  assert.ok(story.lines.half.includes(said[2][1]) && story.lines.low.includes(said[3][1]));
});

test('The Board shows itself only when the last squad of wave 15 comes', () => {
  for (const wave of [14, 15]) {
    const { said, chatter } = talk(wave);
    chatter.onEvent({ type: 'alarm', last: false });
    chatter.onEvent({ type: 'alarm', last: true });
    chatter.update(TALK.typingMs, []);
    assert.deepEqual(said.slice(1).map(s => s[0]), wave === 15 ? ['[REDACTED]', 'The Board'] : []);
  }
});

test('every AI has a face, and taunts twice more while its robots arrive', () => {
  const faces = readFileSync(new URL('../src/ui/faces.js', import.meta.url), 'utf8');
  for (const { wave, ai } of waves) {
    assert.match(faces, new RegExp(`^  ${ai}\\(g`, 'm'));
    const { said, chatter } = talk(wave);
    chatter.update(TALK.holdMs, []);
    for (let ms = 0; ms < 30_000; ms += 100) chatter.update(100, []);
    const taunts = said.filter(([, text]) => story[ai].taunts.includes(text));
    assert.equal(taunts.length, TAUNT_AT.length, ai);
    assert.equal(new Set(taunts.map(t => t[1])).size, taunts.length);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadSettings, saveSettings } from '../src/core/Settings.js';
import AudioSystem from '../src/systems/AudioSystem.js';
import { FX } from '../src/data/constants.js';

const enemies = JSON.parse(readFileSync(new URL('../src/data/enemies.json', import.meta.url)));
const keep = {};
globalThis.localStorage = { getItem: k => keep[k] ?? null, setItem: (k, v) => { keep[k] = v; } };

test('volumes start at 50%, and are remembered', () => {
  assert.deepEqual(loadSettings(), { sound: 0.5, music: 0.5, battleMusic: 'battle', shake: true });
  saveSettings({ sound: 0.2, music: 0, battleMusic: 'gummies', shake: false });
  assert.deepEqual(loadSettings(), { sound: 0.2, music: 0, battleMusic: 'gummies', shake: false });
});

test('the on and off of version 1.0 become volumes', () => {
  saveSettings({ sound: true, music: false, shake: true });
  assert.deepEqual(loadSettings(), { sound: 0.5, music: 0, battleMusic: 'battle', shake: true });
});

test('sound effects follow the slider, and off is silent', () => {
  const played = [], scene = { cache: { audio: { exists: () => true } }, sound: { play: (key, { volume }) => played.push(volume) } };
  const settings = { sound: 0.5 }, audio = new AudioSystem(scene, settings);
  audio.play('clang', 0.8);
  settings.sound = 0;
  audio.play('crunch', 0.8);
  assert.deepEqual(played, [0.4]);
});

test('robots attack with the sounds of the first game', () => {
  const by = sound => Object.keys(enemies).filter(id => enemies[id].attackSound === sound);
  assert.deepEqual(by('pew'), ['zapbot', 'snipebot']);
  assert.deepEqual(by('laser').sort(), ['cannonbot', 'carrierbot', 'juggernaut']);
  assert.deepEqual(by('clang'), ['punchbot']);
  for (const { attackSound = 'crunch' } of Object.values(enemies)) assert.ok(FX.attackVolume[attackSound]);
});

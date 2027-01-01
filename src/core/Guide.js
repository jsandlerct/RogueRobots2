// What the robot guide says about a robot, worked out from the same numbers the game plays with.
import { ENEMY, WAVE } from '../data/constants.js';

export const healthAt = (stats, wave) => Math.ceil(stats.hp * (1 + WAVE.healthPerWave * (wave - 1)));
export const firstWave = (id, waves) => waves.find(wave => wave.robots[id]).wave;

// Progress from before the guide existed counts too: whoever cleared a wave has met its robots.
export const isMet = (id, { met, bestWave }, waves) => met.has(id) || firstWave(id, waves) <= bestWave;

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const weightName = w => (w < 1 ? 'Light' : w < 2 ? 'Normal' : w < 5 ? 'Heavy' : 'Very heavy');

// "{blast.damage}" becomes stats.blast.damage
export const ability = (text, stats) => text.replace(/\{([\w.]+)\}/g, (_, path) =>
  path.split('.').reduce((value, key) => value[key], { ...stats, warn: ENEMY.dropWarn }));

// [name, value] rows
export function facts(id, stats, waves) {
  const first = firstWave(id, waves), last = waves.length, early = healthAt(stats, first), late = healthAt(stats, last);
  const { dmg, attackEvery, blast, range, speed, armor, weight } = stats;
  return [
    ['First seen', `Wave ${first}`],
    ['Health', early === late ? `${early}` : `${early}, grows to ${late}`],
    ['Damage', !dmg ? 'None' : blast ? `${dmg}, once` : `${dmg} every ${attackEvery} s`],
    ['Attacks from', !dmg ? 'Never' : range > 1 ? plural(range, 'tile') : 'Up close'],
    ['Speed', `${speed} tiles/s`],
    ['Armor', armor ? `${armor}` : 'None'],
    ['Weight', weightName(weight)],
  ];
}

// Turns one entry of waves.json into squads: which robot enters which door, and when.
import { WAVE as W } from '../data/constants.js';

export const squadSize = wave => Math.min(W.squadMax, W.squadBase + Math.ceil(wave / W.wavesPerExtra));

const LAST = 'juggernaut';

export default class WaveDirector {
  constructor({ wave, seconds, doors, robots }, rng) {
    this.seconds = seconds;
    this.time = -W.intro;              // the clock starts at 0, after the introduction
    const list = rng.shuffle(Object.entries(robots).flatMap(([type, n]) => Array(n).fill(type)));
    list.sort((a, b) => (a === LAST) - (b === LAST));       // the Juggernaut comes in the last squad
    const size = squadSize(wave), count = Math.ceil(list.length / size);
    this.alarms = [];
    this.queue = [];
    for (let i = 0; i < count; i++) {
      const at = i * seconds * W.spawnShare / count, door = rng.pick(doors);
      this.alarms.push({ at: at - W.warn, door });
      list.slice(i * size, (i + 1) * size)
        .forEach((type, n) => this.queue.push({ at: at + n * W.squadGap, type, door }));
    }
  }

  get secondsLeft() { return Math.max(0, Math.min(this.seconds, this.seconds - this.time)); }
  get waiting() { return this.queue.length; }

  // spawn(type, door) returns false when the room is full, and the robot then waits outside.
  step(dt, spawn, alarm = () => {}) {
    this.time += dt;
    while (this.alarms[0]?.at <= this.time) {
      const { door } = this.alarms.shift();
      alarm(door, !this.alarms.length);
    }
    while (this.queue[0]?.at <= this.time) {
      if (!spawn(this.queue[0].type, this.queue[0].door)) return;
      this.queue.shift();
    }
  }
}

// Playtest spawning: a crowd near Punchbot, and squads that walk in through the doors.
import { PLAYTEST as P } from '../data/constants.js';

const TYPE = 'bug';
const LAND_TIME = 0.45;

export default class CrowdSpawner {
  constructor(field, enemies, rng) {
    Object.assign(this, { field, enemies, rng });
    this.wait = P.squadEvery;
    this.left = 0;
  }

  step(dt) {
    this.wait -= dt;
    if (this.wait > 0) return;
    if (this.left === 0) { this.left = P.squadSize; this.door = this.rng.pick(this.field.doors); }
    this.enemies.spawnAtDoor(TYPE, this.door);
    this.left--;
    this.wait = this.left > 0 ? P.squadGap : P.squadEvery;
  }

  // Lands `count` robots in the roomiest spot about crowdDistance away from Punchbot.
  crowd(bot, count) {
    const spots = [];
    for (let y = 2; y < 15; y++) for (let x = 2; x < 15; x++) {
      const far = Math.hypot(x + 0.5 - bot.x, y + 0.5 - bot.y);
      if (Math.abs(far - P.crowdDistance) < 0.8) spots.push({ x, y, open: this.#openAround(x, y) + this.rng.next() });
    }
    const spot = spots.sort((a, b) => b.open - a.open)[0];
    const added = [];
    for (let i = 0; added.length < count && i < count * 4; i++) {
      const ring = Math.sqrt(i) * P.crowdSpacing * 0.62, turn = i * 2.4;       // sunflower pattern
      const x = spot.x + 0.5 + Math.cos(turn) * ring, y = spot.y + 0.5 + Math.sin(turn) * ring;
      if (!this.field.isFloor(Math.floor(x), Math.floor(y))) continue;
      const e = this.enemies.spawn(TYPE, x, y);
      if (!e) break;
      e.state = 'recovering';
      e.timer = LAND_TIME;
      added.push(e);
    }
    return added;
  }

  #openAround(cx, cy) {
    let open = 0;
    for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 2; x <= cx + 2; x++) if (this.field.isFloor(x, y)) open++;
    return open;
  }
}

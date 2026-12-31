// The player's simulation state: position, movement and stat ranks.
import { PLAYER } from '../data/constants.js';

export default class Punchbot {
  constructor(stats) {
    this.stats = stats;
    this.ranks = { moveSpeed: 0, attackSpeed: 0, attackPower: 0 };
    this.x = this.lastX = PLAYER.startX;
    this.y = this.lastY = PLAYER.startY;
    this.vx = this.vy = 0;
    this.radius = PLAYER.radius;
    this.faceLeft = false;
    this.moving = false;
    this.cooldown = 0;
    this.windup = 0;
    this.pose = 0;
    this.target = null;
  }

  value(stat) { return this.stats[stat].base + this.stats[stat].perRank * this.ranks[stat]; }

  changeRank(stat, by) {
    this.ranks[stat] = Math.max(0, Math.min(this.stats[stat].maxRank, this.ranks[stat] + by));
  }

  // input is a vector no longer than 1
  step(input, physics, dt) {
    this.lastX = this.x;
    this.lastY = this.y;
    const speed = this.value('moveSpeed');
    const change = PLAYER.accel * dt;
    const dx = input.x * speed - this.vx, dy = input.y * speed - this.vy;
    const size = Math.hypot(dx, dy);
    const part = size > change ? change / size : 1;
    this.vx += dx * part;
    this.vy += dy * part;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    physics.pushOut(this, true);
    this.moving = Math.hypot(input.x, input.y) > 0.1;
    if (this.moving && Math.abs(input.x) > 0.2 && this.pose <= 0) this.faceLeft = input.x < 0;
  }
}

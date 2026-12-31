// Walking, recovering and attacking. Flight belongs to core/Physics.js.
import Enemy from '../entities/Enemy.js';
import { ENEMY, SERVER_MIN, SERVER_MAX } from '../data/constants.js';
import { isFlying } from '../core/Physics.js';

export default class EnemySystem {
  constructor(field, physics, rng, types) {
    Object.assign(this, { field, physics, rng, types });
    this.list = [];
  }

  spawn(type, x, y, heading = null) {
    if (this.list.length >= ENEMY.maxOnScreen) return null;
    const spread = () => this.rng.range(-ENEMY.lane, ENEMY.lane);
    const enemy = new Enemy(type, this.types[type], x, y, heading, { x: spread(), y: spread() });
    this.list.push(enemy);
    return enemy;
  }

  spawnAtDoor(type, door) {
    return this.spawn(type, door.x + 0.5, door.y + 0.5, door.dir);
  }

  step(dt) {
    for (const e of this.list) {
      e.lastX = e.x;
      e.lastY = e.y;
      if (e.state === 'recovering' && (e.timer -= dt) <= 0) {
        e.state = 'walking';
        e.goal = e.heading = null;
      }
      if (e.state === 'walking') this.#walk(e, dt);
    }
    this.#separate(dt);
    this.physics.step(this.list, dt);
    this.list = this.list.filter(e => e.state !== 'gone');
  }

  #walk(e, dt) {
    if (this.#serverGap(e) <= e.radius + ENEMY.attackGap) { e.state = 'attacking'; return; }
    if (!e.goal || Math.hypot(e.goal.x - e.x, e.goal.y - e.y) < ENEMY.arrive) this.#chooseGoal(e);
    const dx = e.goal.x - e.x, dy = e.goal.y - e.y;
    const far = Math.hypot(dx, dy) || 1;
    const move = Math.min(far, e.stats.speed * dt);
    e.x += dx / far * move;
    e.y += dy / far * move;
    if (Math.abs(dx) > ENEMY.arrive) e.faceLeft = dx < 0;
  }

  #chooseGoal(e) {
    const tx = Math.floor(e.x), ty = Math.floor(e.y);
    const dir = this.field.next(tx, ty, e.heading, this.rng);
    if (!dir) {                                   // beside the server: close the last gap
      const mid = (SERVER_MIN + SERVER_MAX + 1) / 2;
      e.goal = { x: mid, y: mid };
      if (tx >= SERVER_MIN && tx <= SERVER_MAX) e.goal.x = e.x;
      if (ty >= SERVER_MIN && ty <= SERVER_MAX) e.goal.y = e.y;
      return;
    }
    e.heading = dir;
    e.goal = { x: tx + dir.x + 0.5 + e.lane.x, y: ty + dir.y + 0.5 + e.lane.y };
  }

  #serverGap(e) {
    const dx = Math.max(SERVER_MIN - e.x, 0, e.x - SERVER_MAX - 1);
    const dy = Math.max(SERVER_MIN - e.y, 0, e.y - SERVER_MAX - 1);
    return Math.hypot(dx, dy);
  }

  // Walkers that overlap ease apart, so a crowd reads as a crowd.
  #separate(dt) {
    const push = ENEMY.separation * dt;
    for (let i = 0; i < this.list.length; i++) {
      const a = this.list[i];
      if (isFlying(a)) continue;
      for (let j = i + 1; j < this.list.length; j++) {
        const b = this.list[j];
        if (isFlying(b)) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const gap = Math.hypot(dx, dy) || 0.001;
        const overlap = a.radius + b.radius - gap;
        if (overlap <= 0) continue;
        const move = Math.min(overlap / 2, push);
        a.x -= dx / gap * move; a.y -= dy / gap * move;
        b.x += dx / gap * move; b.y += dy / gap * move;
      }
      this.physics.pushOut(a);
    }
  }
}

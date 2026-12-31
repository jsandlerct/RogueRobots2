// Picks the nearest target, winds up and lands the punch.
import { PUNCH } from '../data/constants.js';
import { isFlying, launchSpeed } from '../core/Physics.js';

export default class PunchSystem {
  constructor(bot, enemies, physics, onPunch = () => {}) {
    Object.assign(this, { bot, enemies, physics, onPunch });
  }

  step(dt) {
    const bot = this.bot;
    bot.cooldown -= dt;
    bot.pose -= dt;
    if (bot.windup > 0) {
      bot.windup -= dt;
      if (bot.windup <= 0) this.#land();
      return;
    }
    bot.target = this.#nearest(PUNCH.reach);
    if (!bot.target || bot.cooldown > 0) return;
    bot.windup = PUNCH.windup;
    bot.faceLeft = bot.target.x < bot.x;
  }

  #reachTo(e) { return Math.hypot(e.x - this.bot.x, e.y - this.bot.y) - e.radius; }

  #nearest(reach) {
    let best = null, bestReach = reach;
    for (const e of this.enemies.list) {
      if (isFlying(e) || e.state === 'gone') continue;
      const r = this.#reachTo(e);
      if (r <= bestReach) { best = e; bestReach = r; }
    }
    return best;
  }

  #land() {
    const bot = this.bot;
    let target = bot.target;
    const lost = !target || isFlying(target) || target.state === 'gone'
      || this.#reachTo(target) > PUNCH.reach + PUNCH.reachSlack;
    if (lost) target = this.#nearest(PUNCH.reach + PUNCH.reachSlack);
    if (!target) return;                          // nothing left to hit, so no cooldown either
    const dx = target.x - bot.x, dy = target.y - bot.y;
    const far = Math.hypot(dx, dy) || 1;
    const dir = far > 0.01 ? { x: dx / far, y: dy / far } : { x: bot.faceLeft ? -1 : 1, y: 0 };
    const speed = launchSpeed(bot.stats.attackPower, bot.ranks.attackPower, target.weight);
    bot.cooldown = 1 / bot.value('attackSpeed');
    bot.pose = PUNCH.poseTime;
    bot.faceLeft = dir.x < 0;
    bot.vx -= dir.x * PUNCH.recoil;
    bot.vy -= dir.y * PUNCH.recoil;
    const at = { x: target.x - dir.x * target.radius, y: target.y - dir.y * target.radius };
    this.onPunch({ target, dir, speed, ...at });
    this.physics.punch(target, dir.x, dir.y, speed, bot.value('attackPower'));
  }
}

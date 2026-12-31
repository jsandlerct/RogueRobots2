// Sub-Agents: copies of Punchbot that fight by themselves for a while.
import { chase } from '../core/pilot.js';
import Punchbot from '../entities/Punchbot.js';
import PunchSystem from './PunchSystem.js';

export default class BuddySystem {
  // A buddy shares the player's ranks, so it is always as strong as the player.
  constructor({ player, stats, enemies, physics, field, emit }) {
    Object.assign(this, { player, stats, enemies, physics, field, emit });
    this.list = [];
  }

  summon({ x, y }, seconds) {
    const bot = new Punchbot(this.stats);
    Object.assign(bot, { x, y, lastX: x, lastY: y, left: seconds, total: seconds, ranks: this.player.ranks });
    bot.punches = new PunchSystem(bot, this.enemies, this.physics, hit => this.emit({ type: 'punch', ...hit }));
    this.list.push(bot);
    return bot;
  }

  step(dt) {
    for (const bot of this.list) {
      bot.left -= dt;
      if (bot.left <= 0) { this.emit({ type: 'buddyLeft', x: bot.x, y: bot.y }); continue; }
      bot.step(chase({ bot, enemies: this.enemies, field: this.field, partner: this.player }), this.physics, dt);
      bot.punches.step(dt);
    }
    this.list = this.list.filter(bot => bot.left > 0);
  }
}

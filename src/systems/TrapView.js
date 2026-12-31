// Draws armed traps, traps being carried off, zones that last, and what a trap says when it fires.
import { COLOR, DEPTH, FX, TILE_PX as T } from '../data/constants.js';
import { isPlaced } from '../core/Traps.js';
import { label } from '../ui/Button.js';
import TrapIcon from '../ui/TrapIcon.js';
import { toPx } from './RoomView.js';

const SIZE = 30, CARRIED_LIFT = 52;

export default class TrapView {
  constructor(scene, types) {
    Object.assign(this, { scene, types });
    this.icons = new Map();            // trap → icon
    this.zones = scene.add.graphics().setDepth(DEPTH.trap - 0.1);
  }

  onEvent(e) {
    if (e.type === 'trap') {
      const p = toPx(e.x, e.y), type = this.types[e.trap];
      this.#say(p, type.shout, type.color);
      if (e.effect.radius) this.#pulse(p, e.effect.radius * T, Number(type.color));
    }
    if (e.type === 'grab') this.#say(toPx(e.body.x, e.body.y), 'Stealing your trap!', COLOR.healthDire);
    if (e.type === 'stolen') this.#say(toPx(e.body.x, e.body.y), 'Trap stolen', COLOR.healthDire);
  }

  draw(traps) {
    const carried = new Map(traps.enemies.list.filter(e => e.loot).map(e => [e.loot, e]));
    for (const trap of traps.run.traps) {
      const thief = carried.get(trap);
      if (!thief && !isPlaced(trap)) continue;
      const p = thief ? toPx(thief.x, thief.y) : toPx(trap.x + 0.5, trap.y + 0.5);
      if (!this.icons.has(trap)) this.icons.set(trap, new TrapIcon(this.scene, p.x, p.y, SIZE, this.types[trap.type]));
      this.icons.get(trap).setPosition(p.x, thief ? p.y - CARRIED_LIFT : p.y, thief ? DEPTH.fx : DEPTH.trap);
    }
    for (const [trap, icon] of this.icons) if (!traps.run.traps.includes(trap)) { icon.destroy(); this.icons.delete(trap); }
    this.#drawZones(traps.zones);
  }

  #drawZones(zones) {
    const g = this.zones.clear();
    for (const z of zones) {
      const p = toPx(z.x, z.y), color = Number(this.types[z.type].color), fade = Math.min(1, z.left * 2);
      if (z.tiles) {
        for (const t of z.tiles) {
          const q = toPx(t.x, t.y);
          g.fillStyle(color, 0.45 * fade).fillRect(q.x + 2, q.y + 2, T - 4, T - 4);
          for (let i = 0; i < 3; i++) {
            const h = 10 + Math.random() * 18;
            g.fillStyle(COLOR.spark, 0.8 * fade).fillTriangle(q.x + 5 + i * 11, q.y + T - 5, q.x + 14 + i * 11, q.y + T - 5, q.x + 9 + i * 11, q.y + T - 5 - h);
          }
        }
        continue;
      }
      g.fillStyle(color, 0.13 * fade).fillCircle(p.x, p.y, z.effect.radius * T);
      g.lineStyle(3, color, 0.6 * fade).strokeCircle(p.x, p.y, z.effect.radius * T);
      g.fillStyle(color, 0.7 * fade).fillCircle(p.x, p.y, 9);
    }
  }

  #say(p, text, color) {
    const words = label(this.scene, 0, 0, text, 24).setTint(Number(color)).setOrigin(0.5).setStroke('#0d1018', 8);
    const half = words.width / 2 + 24, wide = this.scene.scale.width;
    words.setPosition(Math.max(half, Math.min(wide - half, p.x)), p.y - 34);
    this.scene.tweens.add({ targets: words, y: '-=34', alpha: 0, delay: 500, duration: 700, onComplete: () => words.destroy() });
  }

  #pulse(p, radius, color) {
    const ring = this.scene.add.circle(p.x, p.y, radius).setStrokeStyle(5, color).setDepth(DEPTH.fx).setScale(0.2);
    this.scene.tweens.add({ targets: ring, scale: 1, alpha: 0, duration: FX.ringMs * 2, onComplete: () => ring.destroy() });
  }
}

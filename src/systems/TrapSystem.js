// Traps during a wave: firing, lasting zones, and Scavengers that carry traps away.
import { trapEffect, isPlaced, nearestPlace } from '../core/Traps.js';
import { isFlying } from '../core/Physics.js';
import { TRAP } from '../data/constants.js';

const between = (e, p) => Math.hypot(e.x - p.x, e.y - p.y);
const grounded = e => !isFlying(e) && e.state !== 'gone';

export default class TrapSystem {
  constructor({ run, field, physics, enemies, types, stats, rng, emit }) {
    Object.assign(this, { run, field, physics, enemies, types, stats, rng, emit });
    this.zones = [];                   // { type, effect, x, y, left, tiles, dist }
    this.routes = new Map();           // where errands lead: distances to a trap or door
    enemies.errand = e => this.#errand(e);
  }

  get armed() { return this.run.traps.filter(isPlaced); }

  step(dt) {
    for (const zone of this.zones) zone.left -= dt;
    this.zones = this.zones.filter(zone => zone.left > 0);
    for (const e of this.enemies.list) {
      e.slow = 1;
      if (e.leaving) this.#shove(e);
    }
    for (const zone of this.zones) this.#runZone(zone, dt);
    for (const trap of this.armed) {
      const robot = this.enemies.list.find(e => this.#stepsOn(e, trap));
      if (robot) this.#fire(trap, robot);
    }
  }

  #stepsOn(e, trap) {
    if (e.state !== 'walking' || e.floats || e.leaving || e.deluded > 0) return false;
    if (e.stats.behavior === 'steal' && !e.loot) return false;        // it picks the trap up instead
    return Math.floor(e.x) === trap.x && Math.floor(e.y) === trap.y;
  }

  #near(zone, reach = zone.effect.radius) {
    return this.enemies.list.filter(e => grounded(e) && between(e, zone) <= reach);
  }

  // ── Firing ──────────────────────────────────────────────────────────────────
  #fire(trap, robot) {
    const at = { x: trap.x + 0.5, y: trap.y + 0.5 };
    const effect = trapEffect(this.types[trap.type], this.stats, this.run.ranks.trapPower);
    this.run.traps = this.run.traps.filter(t => t !== trap);
    this.emit({ type: 'trap', trap: trap.type, effect, ...at });
    this[trap.type](at, effect, robot);
  }

  boomtrap(at, effect) {
    this.emit({ type: 'blast', body: at, radius: effect.radius });
    this.enemies.blast(at, effect);
  }

  ctrlZ(at, effect, robot) {
    const door = robot.door ?? this.#nearestDoor(robot);
    const dx = door.x + 0.5 - robot.x, dy = door.y + 0.5 - robot.y, far = Math.hypot(dx, dy) || 1;
    this.physics.throwBody(robot, dx / far, dy / far, effect.speed);
  }

  kernelPanic(at, effect) {
    for (const e of this.#near({ ...at, effect })) this.enemies.stun(e, effect.duration);
  }

  hallucination(at, effect) {
    for (const e of this.#near({ ...at, effect })) this.enemies.delude(e, effect.duration);
  }

  promptInjection(at, effect, robot) {
    robot.leaving = { damage: effect.shove, shoved: new Set([robot]) };
  }

  rateLimiter(at, effect) { this.#addZone('rateLimiter', at, effect); }
  contextWindow(at, effect) { this.#addZone('contextWindow', at, effect); }

  honeypot(at, effect) {
    const zone = this.#addZone('honeypot', at, effect);
    zone.errand = {
      ...at, reach: TRAP.lureReach, crowdReach: TRAP.lureCrowd, dist: this.field.distancesTo(Math.floor(at.x), Math.floor(at.y)),
      lure: zone, arrive: e => this.enemies.attackLure(e, zone),
    };
  }

  // The fire stands across the way the robot was going.
  firewall(at, effect, robot) {
    const across = robot.heading?.x ? { x: 0, y: 1 } : { x: 1, y: 0 }, half = (effect.length - 1) / 2;
    const tiles = [];
    for (let i = -half; i <= half; i++) {
      const x = Math.floor(at.x) + across.x * i, y = Math.floor(at.y) + across.y * i;
      if (this.field.isFloor(x, y)) tiles.push({ x, y });
    }
    this.#addZone('firewall', at, effect).tiles = tiles;
  }

  #addZone(type, at, effect) {
    const zone = { type, effect, ...at, left: effect.duration };
    this.zones.push(zone);
    return zone;
  }

  // ── Zones and shoving ───────────────────────────────────────────────────────
  #runZone(zone, dt) {
    if (zone.type === 'rateLimiter') for (const e of this.#near(zone)) e.slow = zone.effect.slow;
    if (zone.type === 'contextWindow') {
      for (const e of this.#near(zone)) {
        this.enemies.stun(e, TRAP.holdTime);
        const far = between(e, zone), move = Math.min(far, TRAP.pullSpeed * dt);
        if (far < TRAP.clump) continue;
        e.x += (zone.x - e.x) / far * move;
        e.y += (zone.y - e.y) / far * move;
      }
    }
    if (zone.type === 'firewall') {
      for (const e of this.enemies.list) {
        if (!grounded(e) || e.floats || !zone.tiles.some(t => t.x === Math.floor(e.x) && t.y === Math.floor(e.y))) continue;
        e.burn = (e.burn ?? 0) + zone.effect.burn * dt;
        const whole = Math.floor(e.burn);
        if (whole) { e.burn -= whole; this.physics.damage(e, whole); }
      }
    }
  }

  #shove(e) {
    if (e.state !== 'walking') return;
    for (const other of this.enemies.list) {
      if (e.leaving.shoved.has(other) || !grounded(other) || other.floats) continue;
      const far = between(other, e) || 0.01;
      if (far > e.radius + other.radius + TRAP.shoveGap) continue;
      e.leaving.shoved.add(other);
      other.x += (other.x - e.x) / far * TRAP.shovePush;
      other.y += (other.y - e.y) / far * TRAP.shovePush;
      this.physics.pushOut(other);
      this.emit({ type: 'shove', body: other });
      this.physics.damage(other, e.leaving.damage);
    }
  }

  // ── Errands: places a robot walks to instead of the server ──────────────────
  #errand(e) {
    if (e.leaving) return this.#exit(e.door ?? this.#nearestDoor(e), () => this.physics.leave(e));
    const pot = this.zones.find(z => z.errand && between(e, z) <= z.effect.radius);
    if (pot) return pot.errand;
    if (e.stats.behavior !== 'steal') return null;
    if (e.loot) return this.#exit(this.#nearestDoor(e), () => this.#escape(e));
    return this.#nearestTrap(e);
  }

  // Errands are kept, because a robot starts over whenever its errand changes.
  #keep(key, make) {
    if (!this.routes.has(key)) this.routes.set(key, make());
    return this.routes.get(key);
  }

  #toDoor(door) {
    return this.#keep(door.id, () => ({
      x: door.x + 0.5, y: door.y + 0.5, reach: TRAP.doorReach, dist: this.field.distancesTo(door.x, door.y),
    }));
  }

  #exit(door, arrive) {
    const route = this.#toDoor(door);
    route.arrive = arrive;             // only used straight away, for the robot that asked
    return route;
  }

  #nearestDoor(e) {
    const far = door => this.#toDoor(door).dist[Math.floor(e.y)]?.[Math.floor(e.x)] ?? Infinity;
    return this.field.doors.reduce((best, door) => (far(door) < far(best) ? door : best));
  }

  #nearestTrap(e) {
    let best = null, bestFar = Infinity;
    for (const trap of this.armed) {
      const route = this.#keep(`trap ${trap.x},${trap.y}`, () => ({
        x: trap.x + 0.5, y: trap.y + 0.5, reach: TRAP.grabReach, dist: this.field.distancesTo(trap.x, trap.y),
        arrive: thief => this.#grab(thief, trap.x, trap.y),
      }));
      const far = route.dist[Math.floor(e.y)]?.[Math.floor(e.x)] ?? Infinity;
      if (far < bestFar) { best = route; bestFar = far; }
    }
    return best;
  }

  // ── Theft ───────────────────────────────────────────────────────────────────
  #grab(thief, x, y) {
    const trap = this.armed.find(t => t.x === x && t.y === y);
    if (!trap) return;
    thief.loot = trap;
    trap.x = trap.y = null;
    this.emit({ type: 'grab', body: thief });
  }

  #escape(thief) {
    this.run.traps = this.run.traps.filter(t => t !== thief.loot);
    thief.loot = null;
    thief.state = 'gone';
    this.emit({ type: 'stolen', body: thief });
  }

  // A destroyed thief leaves its trap on the nearest free tile, still armed.
  onKill(body) {
    if (!body.loot) return;
    Object.assign(body.loot, nearestPlace(this.field, this.run.traps, body.x, body.y));
    body.loot = null;
  }
}

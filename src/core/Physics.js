// Punches, flight, collisions and damage. Bodies are circles: { x, y, vx, vy, radius, weight,
// hp, armor, state }. This is the only code that moves a flying robot or a wreck.
import { launchValue } from './Stats.js';
import { PHYSICS as P, COLS, ROWS } from '../data/constants.js';

export const isFlying = b => b.state === 'flying' || b.state === 'wreck';

export const launchSpeed = (stat, rank, weight) => launchValue(stat, rank) / Math.sqrt(weight);

export default class Physics {
  // onEvent receives { type: 'launch'|'hit'|'wall'|'kill'|'land'|'explode'|'eject', ... }
  constructor(field, onEvent = () => {}) {
    this.field = field;
    this.emit = onEvent;
    this.nextChain = 1;
  }

  punch(body, dirX, dirY, speed, damage) {
    const chain = this.throwBody(body, dirX, dirY, speed);
    this.damage(body, damage);
    return chain;
  }

  // Sends a robot flying without hurting it, as the start of a new chain.
  throwBody(body, dirX, dirY, speed) {
    const chain = { id: this.nextChain++, robots: new Set([body]), size: 1, kills: 0 };
    this.#launch(body, dirX * speed, dirY * speed, 0, chain);
    return chain;
  }

  damage(body, raw) {
    if (body.state === 'wreck' || body.state === 'gone') return;
    body.hp -= Math.max(P.minDamage, Math.round(raw) - body.armor);
    if (body.hp > 0) return;
    if (body.chain) body.chain.kills++;
    const airborne = body.state === 'flying';
    body.state = airborne ? 'wreck' : 'gone';
    this.emit({ type: 'kill', body, chain: body.chain });
    if (!airborne) this.emit({ type: 'explode', body, chain: body.chain });
  }

  step(bodies, dt) {
    const h = dt / P.substeps;
    for (let i = 0; i < P.substeps; i++) {
      for (const body of bodies) if (isFlying(body)) this.#fly(body, bodies, h);
    }
  }

  // Push a circle out of walls and the server. Returns the last surface normal, or null.
  pushOut(body, solidDoors = false) {
    let hit = null;
    const r = Math.min(body.radius, P.gapRadius);
    for (let ty = Math.floor(body.y - r); ty <= Math.floor(body.y + r); ty++) {
      for (let tx = Math.floor(body.x - r); tx <= Math.floor(body.x + r); tx++) {
        if (!this.#solid(tx, ty, solidDoors) || (body.overWalls && this.#innerWall(tx, ty))) continue;
        const nearX = Math.max(tx, Math.min(body.x, tx + 1));
        const nearY = Math.max(ty, Math.min(body.y, ty + 1));
        let dx = body.x - nearX, dy = body.y - nearY;
        let gap = Math.hypot(dx, dy);
        if (gap >= r) continue;
        if (gap === 0) { dx = body.x - (tx + 0.5); dy = body.y - (ty + 0.5); gap = Math.hypot(dx, dy) || 1; }
        const nx = dx / gap, ny = dy / gap;
        body.x = nearX + nx * r;
        body.y = nearY + ny * r;
        hit = { x: nx, y: ny, server: this.field.isServer(tx, ty) };
      }
    }
    return hit;
  }

  // Keeps a robot that is on its feet from being shoved out through a door.
  keepInside(body) {
    body.x = Math.max(0.5, Math.min(COLS - 0.5, body.x));
    body.y = Math.max(0.5, Math.min(ROWS - 0.5, body.y));
  }

  #solid(tx, ty, solidDoors) {
    const c = this.field.tile(tx, ty);
    if (c === undefined) return false;           // outside the room, only reached through a door
    return c === '#' || c === '@' || (solidDoors && c !== '.');
  }

  #innerWall(tx, ty) {
    return tx > 0 && ty > 0 && tx < COLS - 1 && ty < ROWS - 1 && this.field.tile(tx, ty) === '#';
  }

  // A Floatbot punched while above a wall passes over it, until it is clear.
  #aboveWall(body) {
    const r = body.radius;
    for (let ty = Math.floor(body.y - r); ty <= Math.floor(body.y + r); ty++) {
      for (let tx = Math.floor(body.x - r); tx <= Math.floor(body.x + r); tx++) {
        if (this.#innerWall(tx, ty)) return true;
      }
    }
    return false;
  }

  #launch(body, vx, vy, link, chain) {
    body.overWalls = Boolean(body.floats);
    body.vx = vx;
    body.vy = vy;
    body.state = 'flying';
    body.link = link;
    body.chain = chain;
    this.emit({ type: 'launch', body, chain, link, speed: Math.hypot(vx, vy) });
  }

  #fly(body, bodies, h) {
    const speed = Math.hypot(body.vx, body.vy);
    const slower = Math.max(0, speed - P.friction * h);
    if (slower < P.stopSpeed) { this.#land(body); return; }
    body.vx *= slower / speed;
    body.vy *= slower / speed;
    body.x += body.vx * h;
    body.y += body.vy * h;
    if (this.#leftRoom(body)) { this.#eject(body); return; }

    if (body.overWalls) body.overWalls = this.#aboveWall(body);
    const wall = this.pushOut(body);
    if (wall) this.#bounceOff(body, wall);
    for (const other of bodies) {
      if (other !== body && other.state !== 'gone' && isFlying(body)) this.#collide(body, other);
    }
  }

  #bounceOff(body, wall) {
    const into = -(body.vx * wall.x + body.vy * wall.y);
    if (into <= 0) return;
    body.vx += wall.x * into * (1 + P.wallKeep);
    body.vy += wall.y * into * (1 + P.wallKeep);
    if (into < P.damageSpeed) return;
    this.emit({ type: 'wall', body, speed: into, normal: wall, chain: body.chain });
    this.damage(body, into * P.damagePerSpeed);
  }

  #collide(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const gap = Math.hypot(dx, dy) || 0.001;
    if (gap >= a.radius + b.radius) return;
    const nx = dx / gap, ny = dy / gap;
    const flying = isFlying(b);
    const bvx = flying ? b.vx : 0, bvy = flying ? b.vy : 0;
    const closing = (a.vx - bvx) * nx + (a.vy - bvy) * ny;
    if (closing <= 0) return;

    const weightA = a.weight * (a.link === 0 ? P.plowWeight : 1);
    const push = (1 + P.bounce) * closing / (1 / weightA + 1 / b.weight);
    const boost = a.link < P.chainBoostLinks ? P.chainBoost : 1;
    a.vx -= push / weightA * nx;
    a.vy -= push / weightA * ny;
    const vx = bvx + push / b.weight * boost * nx;
    const vy = bvy + push / b.weight * boost * ny;

    if (flying) { b.vx = vx; b.vy = vy; }
    else if (Math.hypot(vx, vy) > P.launchSpeed) {
      a.chain.size = a.chain.robots.add(b).size;    // a robot hit twice counts once
      this.#launch(b, vx, vy, a.link + 1, a.chain);
    }
    if (closing < P.damageSpeed) return;
    this.emit({ type: 'hit', a, b, speed: closing, x: a.x + nx * a.radius, y: a.y + ny * a.radius, chain: a.chain });
    this.damage(b, closing * P.damagePerSpeed);
    this.damage(a, closing * P.damagePerSpeed * P.hitterDamageShare);
  }

  #land(body) {
    body.vx = body.vy = 0;
    if (body.state === 'wreck') {
      body.state = 'gone';
      this.emit({ type: 'explode', body, chain: body.chain });
      return;
    }
    body.state = 'recovering';
    body.timer = P.recoverTime;
    this.emit({ type: 'land', body, chain: body.chain });
  }

  #leftRoom(body) {
    const d = P.doorDepth;
    return body.x < d || body.y < d || body.x > COLS - d || body.y > ROWS - d;
  }

  // A robot that walks out of a door by itself counts as destroyed too.
  leave(body) { this.#eject(body); }

  #eject(body) {
    if (body.state !== 'wreck') {
      if (body.chain) body.chain.kills++;
      this.emit({ type: 'kill', body, chain: body.chain });
    }
    body.state = 'gone';
    this.emit({ type: 'eject', body, chain: body.chain });
  }
}

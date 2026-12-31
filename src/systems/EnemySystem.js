// Walking, recovering and attacking. Flight belongs to core/Physics.js.
import Enemy from '../entities/Enemy.js';
import { ENEMY, SERVER_MIN, SERVER_MAX } from '../data/constants.js';
import { isFlying } from '../core/Physics.js';

const MID = (SERVER_MIN + SERVER_MAX + 1) / 2;
const SERVER_MID = { x: MID, y: MID };

export default class EnemySystem {
  // onAttack(enemy) runs each time a robot hits the server
  constructor(field, physics, rng, types, { healthScale = 1, onAttack = () => {}, emit = () => {} } = {}) {
    Object.assign(this, { field, physics, rng, types, healthScale, onAttack, emit });
    this.list = [];
    this.landing = [];                             // Commandos on their way down: { type, x, y, left }
    this.errand = () => null;                      // TrapSystem sends robots elsewhere with this
  }

  get count() { return this.list.length + this.landing.length; }

  // Returns null when the room is full. Robots made by other robots always fit.
  spawn(type, x, y, heading = null, always = false) {
    if (!always && this.count >= ENEMY.maxOnScreen) return null;
    const enemy = new Enemy(type, this.types[type], x, y, heading, this.#lane(), this.healthScale);
    this.list.push(enemy);
    return enemy;
  }

  #lane() {
    const spread = () => this.rng.range(-ENEMY.lane, ENEMY.lane);
    return { x: spread(), y: spread() };
  }

  spawnAtDoor(type, door) {
    if (this.types[type].behavior === 'drop') return this.#dropIn(type);
    const enemy = this.spawn(type, door.x + 0.5, door.y + 0.5, door.dir);
    if (enemy) enemy.door = door;
    return enemy;
  }

  #dropIn(type) {
    if (this.count >= ENEMY.maxOnScreen) return null;
    const tiles = [];
    this.field.rows.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === '.' && this.field.distance(x, y) >= ENEMY.dropSteps) tiles.push({ x: x + 0.5, y: y + 0.5 });
    }));
    const drop = { type, ...this.rng.pick(tiles), left: ENEMY.dropWarn };
    this.landing.push(drop);
    return drop;
  }

  #land(dt) {
    for (const drop of this.landing) {
      drop.left -= dt;
      if (drop.left > 0) continue;
      const e = this.spawn(drop.type, drop.x, drop.y, null, true);
      this.emit({ type: 'land', body: e, chain: null });
    }
    this.landing = this.landing.filter(drop => drop.left > 0);
  }

  // Spawnbots burst into Bugs, Carrierbots release Punchbots and Medibots heal.
  #special(e, dt) {
    const { spawns, heal } = e.stats;
    if (isFlying(e) || e.state === 'gone') return;
    e.clock -= dt;
    if (e.clock > 0) return;
    if (heal) {
      e.clock = heal.every;
      const near = this.list.filter(o => o !== e && !isFlying(o) && o.state !== 'gone' && o.hp < o.maxHp
        && Math.hypot(o.x - e.x, o.y - e.y) <= e.stats.range);
      if (!near.length) return;
      const hurt = near.reduce((a, b) => (b.maxHp - b.hp > a.maxHp - a.hp ? b : a));
      hurt.hp = Math.min(hurt.maxHp, hurt.hp + heal.amount);
      this.emit({ type: 'heal', from: e, body: hurt });
      return;
    }
    e.clock = spawns.every ?? Infinity;
    for (let i = 0; i < spawns.count; i++) {
      const turn = (i / spawns.count) * Math.PI * 2, young = this.spawn(spawns.type, e.x + Math.cos(turn) * 0.2, e.y + Math.sin(turn) * 0.2, null, true);
      young.door = e.door;
      this.physics.pushOut(young);
    }
    if (spawns.after) e.state = 'gone';
    this.emit({ type: 'spawned', body: e, burst: Boolean(spawns.after) });
  }

  step(dt) {
    this.#land(dt);
    for (const e of [...this.list]) {
      if (e.stats.spawns || e.stats.heal) this.#special(e, dt);
      e.lastX = e.x;
      e.lastY = e.y;
      if ((e.state === 'recovering' || e.state === 'stunned') && (e.timer -= dt) <= 0) {
        this.#walkOn(e);
        e.chain = null;
      }
      if (e.deluded > 0) this.#brawl(e, dt);
      else {
        if (e.state === 'attacking') this.#attack(e, dt);
        if (e.state === 'walking') this.#walk(e, dt);
      }
    }
    this.#separate(dt);
    this.physics.step(this.list, dt);
    this.list = this.list.filter(e => e.state !== 'gone');
  }

  #walkOn(e) {
    e.state = 'walking';
    e.goal = e.heading = e.lure = null;
  }

  stun(e, seconds) {
    e.timer = e.state === 'stunned' ? Math.max(e.timer, seconds) : seconds;
    e.state = 'stunned';
    e.lure = null;
  }

  // For a while the robot takes every other robot for the server.
  delude(e, seconds) {
    e.deluded = Math.max(e.deluded, seconds);
    e.timer = e.state === 'stunned' || e.state === 'recovering' ? e.timer : ENEMY.windup;
    e.lure = null;
  }

  #brawl(e, dt) {
    e.deluded -= dt;
    if (e.state !== 'walking' && e.state !== 'attacking') return;
    if (e.deluded <= 0) { this.#walkOn(e); return; }
    let foe = null, near = ENEMY.brawlSight;
    for (const o of this.list) {
      const gap = Math.hypot(o.x - e.x, o.y - e.y);
      if (o !== e && gap < near && !isFlying(o) && o.state !== 'gone') { foe = o; near = gap; }
    }
    e.state = foe && near <= e.radius + foe.radius + ENEMY.attackGap * 2 ? 'attacking' : 'walking';
    if (!foe) return;
    const dx = foe.x - e.x, dy = foe.y - e.y;
    if (Math.abs(dx) > ENEMY.arrive) e.faceLeft = dx < 0;
    if (e.state === 'walking') {
      const move = e.stats.speed * e.slow * dt;
      e.x += dx / near * move;
      e.y += dy / near * move;
      return;
    }
    e.timer -= dt;
    if (e.timer > 0) return;
    e.timer = ENEMY.brawlEvery;
    if (e.stats.blast) { this.physics.damage(e, e.hp + e.armor); return; }     // it blows up among its friends
    this.emit({ type: 'shove', body: foe });
    this.physics.damage(foe, e.stats.dmg);
  }

  #walk(e, dt) {
    const errand = this.errand(e);
    if (errand !== e.errand) {
      e.errand = errand;
      e.goal = e.heading = null;
    }
    if (errand && Math.hypot(errand.x - e.x, errand.y - e.y) <= errand.reach) { errand.arrive(e); return; }
    if (!errand && this.#inRange(e)) {
      this.#startAttack(e);
      return;
    }
    if (e.floats) e.goal = errand ?? SERVER_MID;             // straight there, over everything
    else if (!e.goal || Math.hypot(e.goal.x - e.x, e.goal.y - e.y) < ENEMY.arrive) this.#chooseGoal(e);
    if (this.#blocked(e, dt)) return;
    const dx = e.goal.x - e.x, dy = e.goal.y - e.y;
    const far = Math.hypot(dx, dy) || 1;
    const move = Math.min(far, e.stats.speed * e.slow * dt);
    e.x += dx / far * move;
    e.y += dy / far * move;
    if (Math.abs(dx) > ENEMY.arrive) e.faceLeft = dx < 0;
  }

  // Robots can jam when each stands on the spot another wants. Anyone who has stopped making
  // progress attacks from where it stands, or heads on from the tile it is in.
  #blocked(e, dt) {
    e.markTime -= dt;
    if (e.markTime > 0) return false;
    const moved = Math.hypot(e.x - e.markX, e.y - e.markY);
    Object.assign(e, { markTime: ENEMY.stuckTime, markX: e.x, markY: e.y });
    if (moved >= ENEMY.stuckMove * e.slow) return false;
    if (e.errand) {
      if (Math.hypot(e.errand.x - e.x, e.errand.y - e.y) <= (e.errand.crowdReach ?? 0)) { e.errand.arrive(e); return true; }
    } else if (this.#serverGap(e) <= ENEMY.crowdReach) {
      this.#startAttack(e);
      return true;
    }
    e.lane = this.#lane();
    if (!e.floats) this.#chooseGoal(e);
    return false;
  }

  // Robots around a Honeypot hit it for as long as it lasts, and the server is spared.
  attackLure(e, lure) {
    e.state = 'attacking';
    e.timer = ENEMY.windup;
    e.lure = lure;
  }

  #startAttack(e) {
    e.state = 'attacking';
    e.timer = ENEMY.windup;
    e.reach = Math.max(e.radius, this.#serverGap(e)) + ENEMY.leaveGap;
  }

  // Shooters stop as soon as the server is in range, once they are out of the doorway.
  #inRange(e) {
    const gap = this.#serverGap(e);
    if (gap <= e.radius + ENEMY.attackGap) return true;
    return e.stats.range > 1 && Boolean(e.stats.dmg) && gap <= e.stats.range && this.field.tile(Math.floor(e.x), Math.floor(e.y)) === '.';
  }

  #attack(e, dt) {
    const done = e.lure ? e.lure.left <= 0 : this.errand(e) || this.#serverGap(e) > e.reach;
    if (done) { this.#walkOn(e); return; }         // shoved away, or called somewhere else
    if (!e.stats.dmg) return;                      // helpers only stand there
    e.timer -= dt;
    if (e.timer > 0) return;
    e.timer += e.stats.attackEvery;
    if (e.stats.blast) e.state = 'gone';           // a Boombot attacks once
    if (!e.lure) this.onAttack(e);
  }

  // Hurts every robot near a point: a Boomtrap, or a Boombot that was destroyed.
  blast(source, { radius, damage }) {
    const chain = source.chain;
    for (const e of this.list) {
      if (e === source || e.state === 'gone' || e.state === 'wreck') continue;
      if (Math.hypot(e.x - source.x, e.y - source.y) - e.radius > radius) continue;
      if (chain && !isFlying(e)) {
        chain.size = chain.robots.add(e).size;
        e.chain = chain;
      }
      this.physics.damage(e, damage);
      if (e.state !== 'gone' && !isFlying(e)) e.chain = null;
    }
  }

  #chooseGoal(e) {
    const tx = Math.floor(e.x), ty = Math.floor(e.y);
    const dir = this.field.next(tx, ty, e.heading, this.rng, e.errand?.dist);
    if (!dir && e.errand) { e.goal = { x: e.errand.x, y: e.errand.y }; return; }
    if (!dir) {                                   // beside the server: close the last gap
      e.goal = { ...SERVER_MID };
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
        if (isFlying(b) || a.floats !== b.floats) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const gap = Math.hypot(dx, dy) || 0.001;
        const overlap = a.radius + b.radius - gap;
        if (overlap <= 0) continue;
        const move = Math.min(overlap / 2, push);
        a.x -= dx / gap * move; a.y -= dy / gap * move;
        b.x += dx / gap * move; b.y += dy / gap * move;
      }
      if (!a.floats) this.physics.pushOut(a);
      this.physics.keepInside(a);
    }
  }
}

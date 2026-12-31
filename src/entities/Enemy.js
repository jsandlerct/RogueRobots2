// One robot's simulation state. Drawing is in systems/ActorView.js.
let nextId = 1;

export default class Enemy {
  constructor(type, stats, x, y, heading = null, lane = { x: 0, y: 0 }, healthScale = 1) {
    this.id = nextId++;
    this.type = type;
    this.stats = stats;
    this.x = this.lastX = x;
    this.y = this.lastY = y;
    this.vx = this.vy = 0;
    this.radius = stats.radius;
    this.weight = stats.weight;
    this.armor = stats.armor;
    this.hp = Math.ceil(stats.hp * healthScale);
    this.floats = stats.behavior === 'float';
    this.overWalls = false;              // set by Physics while a Floatbot crosses a wall
    this.state = 'walking';
    this.heading = heading;
    this.lane = lane;
    this.goal = null;
    this.markX = this.markY = -1;        // where it was at the last check for being stuck
    this.markTime = 0;
    this.reach = 0;
    this.door = null;                    // where it came in
    this.slow = 1;                       // speed factor, set by traps
    this.errand = null;                  // where it goes instead of the server
    this.lure = null;                    // the Honeypot it is attacking
    this.leaving = null;                 // set by a Prompt Injection
    this.loot = null;                    // the trap a Scavenger carries
    this.timer = 0;
    this.link = 0;
    this.chain = null;
    this.faceLeft = false;
  }
}

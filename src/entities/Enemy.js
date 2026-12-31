// One robot's simulation state. Drawing is in systems/ActorView.js.
let nextId = 1;

export default class Enemy {
  constructor(type, stats, x, y, heading = null, lane = { x: 0, y: 0 }) {
    this.id = nextId++;
    this.type = type;
    this.stats = stats;
    this.x = this.lastX = x;
    this.y = this.lastY = y;
    this.vx = this.vy = 0;
    this.radius = stats.radius;
    this.weight = stats.weight;
    this.armor = stats.armor;
    this.hp = stats.hp;
    this.state = 'walking';
    this.heading = heading;
    this.lane = lane;
    this.goal = null;
    this.timer = 0;
    this.link = 0;
    this.chain = null;
    this.faceLeft = false;
  }
}

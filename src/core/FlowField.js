// The room as tiles, plus each floor tile's walking distance to the server.
export const DIRS = [{ x: 0, y: 1 }, { x: 1, y: 0 }, { x: 0, y: -1 }, { x: -1, y: 0 }];
const INWARD = { N: DIRS[0], W: DIRS[1], S: DIRS[2], E: DIRS[3] };

export default class FlowField {
  constructor(rows) {
    this.rows = rows;
    this.doors = [];
    rows.forEach((row, y) => [...row].forEach((c, x) => {
      if (INWARD[c]) this.doors.push({ id: c, x, y, dir: INWARD[c] });
    }));
    this.dist = this.#search((x, y) => this.isFloor(x, y) && DIRS.some(d => this.isServer(x + d.x, y + d.y)));
  }

  tile(x, y) { return this.rows[y]?.[x]; }
  isServer(x, y) { return this.tile(x, y) === '@'; }
  isFloor(x, y) { const c = this.tile(x, y); return c !== undefined && c !== '#' && c !== '@'; }
  distance(x, y) { return this.dist[y]?.[x] ?? Infinity; }

  // The next step toward the server: straight on if that is a shortest way, otherwise a
  // random choice among the equally short ones. Null once the tile touches the server.
  // Pass distances from distancesTo() to walk somewhere else.
  next(x, y, heading, rng, dist = this.dist) {
    const at = (tx, ty) => dist[ty]?.[tx] ?? Infinity, here = at(x, y);
    if (here === 0 || here === Infinity) return null;
    const options = DIRS.filter(d => at(x + d.x, y + d.y) === here - 1);
    return options.find(d => heading && d.x === heading.x && d.y === heading.y) ?? rng.pick(options);
  }

  // Every tile a robot from this door may cross on its way to the server.
  routesFrom(door) {
    const tiles = new Map(), queue = [{ x: door.x, y: door.y, heading: door.dir }], seen = new Set();
    for (const { x, y, heading } of queue) {
      tiles.set(`${x},${y}`, [x, y]);
      const here = this.distance(x, y);
      const options = here === 0 ? [] : DIRS.filter(d => this.distance(x + d.x, y + d.y) === here - 1);
      const straight = options.filter(d => d.x === heading.x && d.y === heading.y);
      for (const d of straight.length ? straight : options) {
        const step = { x: x + d.x, y: y + d.y, heading: d }, key = `${step.x},${step.y},${d.x},${d.y}`;
        if (!seen.has(key)) { seen.add(key); queue.push(step); }
      }
    }
    return [...tiles.values()];
  }

  distancesTo(tx, ty) { return this.#search((x, y) => x === tx && y === ty); }

  #search(isStart) {
    const dist = this.rows.map(row => [...row].map(() => Infinity));
    const queue = [];
    this.rows.forEach((row, y) => [...row].forEach((_, x) => {
      if (isStart(x, y)) {
        dist[y][x] = 0;
        queue.push([x, y]);
      }
    }));
    for (let i = 0; i < queue.length; i++) {
      const [x, y] = queue[i];
      for (const d of DIRS) {
        const nx = x + d.x, ny = y + d.y;
        if (this.isFloor(nx, ny) && dist[ny][nx] === Infinity) {
          dist[ny][nx] = dist[y][x] + 1;
          queue.push([nx, ny]);
        }
      }
    }
    return dist;
  }
}

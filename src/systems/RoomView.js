// Draws a layout: floor, doors and walls.
import { TILE_PX as T, ROOM_X, ROOM_Y, COLOR, DEPTH, FX, COLS, ROWS } from '../data/constants.js';

export const toPx = (x, y) => ({ x: ROOM_X + x * T, y: ROOM_Y + y * T });
const WALL_LIFT = 14;                  // how tall walls look, in pixels

export default class RoomView {
  constructor(scene, field) {
    this.scene = scene;
    this.#floor(field);
    for (let y = 0; y < ROWS; y++) this.#wallRow(field, y);
  }

  #graphics(depth) { return this.scene.add.graphics().setDepth(depth); }

  #floor(field) {
    const g = this.#graphics(DEPTH.floor);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const p = toPx(x, y);
      const door = 'NESW'.includes(field.tile(x, y));
      g.fillStyle(door ? COLOR.doorFloor : (x + y) % 2 ? COLOR.floorA : COLOR.floorB);
      g.fillRect(p.x, p.y, T, T);
      g.lineStyle(1, COLOR.seam);
      g.strokeRect(p.x + 0.5, p.y + 0.5, T - 1, T - 1);
      if (!door && (x * 7 + y * 13) % 11 === 0) {       // a few vent tiles
        g.fillStyle(COLOR.seam);
        for (let i = 0; i < 4; i++) g.fillRect(p.x + 9, p.y + 10 + i * 6, T - 18, 2);
      }
      if (door) {
        if (y === 0) g.fillStyle(COLOR.doorFloor).fillRect(p.x, p.y - WALL_LIFT, T, WALL_LIFT);
        this.#doorStripes(g, p);
      }
    }
    const mid = toPx(8.5, 8.5);                         // power cables out to the corners
    g.lineStyle(4, COLOR.cable, 0.7);
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      g.beginPath();
      g.moveTo(mid.x + sx * 40, mid.y + sy * 40);
      g.lineTo(mid.x + sx * 105, mid.y + sy * 105);
      g.lineTo(mid.x + sx * 105, mid.y + sy * 296);
      g.strokePath();
    }
  }

  #doorStripes(g, p) {
    g.fillStyle(COLOR.door, 0.55);
    for (let i = 0; i < 3; i++) g.fillRect(p.x + 4 + i * 12, p.y + 6, 6, T - 12);
  }

  #wallRow(field, y) {
    const tiles = [...Array(COLS).keys()].filter(x => field.tile(x, y) === '#');
    if (!tiles.length) return;
    const g = this.#graphics(DEPTH.actors + toPx(0, y + 1).y - 6);
    for (const x of tiles) {
      const p = toPx(x, y);
      const outer = x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1;
      const openBelow = field.tile(x, y + 1) !== '#' && y < ROWS - 1;
      g.fillStyle(outer ? COLOR.outerTop : COLOR.wallTop);
      g.fillRect(p.x, p.y - WALL_LIFT, T, T + (openBelow ? 0 : WALL_LIFT));
      if (openBelow) {
        g.fillStyle(COLOR.wallFront);
        g.fillRect(p.x, p.y + T - WALL_LIFT, T, WALL_LIFT);
        g.fillStyle(COLOR.wallShade, 0.6);
        g.fillRect(p.x, p.y + T - 3, T, 3);
      }
      g.fillStyle(COLOR.wallEdge, outer ? 0.35 : 1);
      if (field.tile(x, y - 1) !== '#') g.fillRect(p.x, p.y - WALL_LIFT, T, 2);
      if (field.tile(x - 1, y) !== '#') g.fillRect(p.x, p.y - WALL_LIFT, 2, T);
    }
  }

  // The door flashes until its squad arrives.
  warn(door) {
    const p = toPx(door.x + 0.5, door.y + 0.5);
    const glow = this.scene.add.rectangle(p.x, p.y, T * 1.5, T * 1.5, COLOR.healthDire, 0.75)
      .setDepth(DEPTH.decal + 0.5);
    const inner = toPx(door.x + 0.5 + door.dir.x * 1.6, door.y + 0.5 + door.dir.y * 1.6);
    const sign = this.scene.add.image(inner.x, inner.y, 'arrow').setTint(COLOR.healthDire)
      .setDepth(DEPTH.fx).setRotation(Math.atan2(door.dir.y, door.dir.x));
    const cycles = 4;
    this.scene.tweens.add({
      targets: [glow, sign], alpha: 0.1, yoyo: true, repeat: cycles - 1, duration: FX.doorFlashMs / cycles / 2,
      onComplete: () => { glow.destroy(); sign.destroy(); },
    });
  }
}

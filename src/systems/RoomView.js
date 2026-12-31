// Draws a layout: floor, doors, walls and the server.
import { TILE_PX as T, ROOM_X, ROOM_Y, COLOR, DEPTH, COLS, ROWS, SERVER_MIN, SERVER_MAX } from '../data/constants.js';

export const toPx = (x, y) => ({ x: ROOM_X + x * T, y: ROOM_Y + y * T });
const WALL_LIFT = 14;                  // how tall walls look, in pixels
const RACK_LIFT = 30;

export default class RoomView {
  constructor(scene, field) {
    this.scene = scene;
    this.parts = [];
    this.leds = [];
    this.#floor(field);
    for (let y = 0; y < ROWS; y++) this.#wallRow(field, y);
    this.#server();
  }

  destroy() {
    this.blink.remove();
    this.parts.forEach(p => p.destroy());
  }

  #graphics(depth) {
    const g = this.scene.add.graphics().setDepth(depth);
    this.parts.push(g);
    return g;
  }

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

  #server() {
    const a = toPx(SERVER_MIN, SERVER_MIN), size = (SERVER_MAX - SERVER_MIN + 1) * T;
    const g = this.#graphics(DEPTH.actors + a.y + size - 6);
    g.fillStyle(COLOR.shadow, 0.35).fillRect(a.x - 4, a.y + 6, size + 8, size);
    g.fillStyle(COLOR.rack).fillRect(a.x + 2, a.y - RACK_LIFT, size - 4, size + RACK_LIFT - 2);
    g.lineStyle(2, COLOR.rackEdge, 0.9).strokeRect(a.x + 2, a.y - RACK_LIFT, size - 4, size - 28);
    g.lineStyle(2, COLOR.rackEdge, 0.5).strokeRect(a.x + 2, a.y + size - RACK_LIFT - 28, size - 4, 56);
    g.fillStyle(COLOR.rackEdge, 0.12).fillRect(a.x + 14, a.y - RACK_LIFT + 12, size - 28, size - 52);
    g.fillStyle(COLOR.rackEdge, 0.35);
    for (let i = 0; i < 5; i++) g.fillRect(a.x + 26, a.y - RACK_LIFT + 22 + i * 10, size - 52, 3);
    for (let row = 0; row < 3; row++) for (let col = 0; col < 10; col++) {
      const led = this.scene.add.rectangle(a.x + 15 + col * 10, a.y + size - 47 + row * 14, 6, 4, COLOR.ledOn)
        .setDepth(g.depth + 1);
      this.leds.push(led);
      this.parts.push(led);
    }
    this.blink = this.scene.time.addEvent({ delay: 140, loop: true, callback: () => {
      for (const led of this.leds) if (Math.random() < 0.18) {
        led.setFillStyle(Math.random() < 0.6 ? COLOR.ledOn : COLOR.ledOff);
      }
    } });
  }
}

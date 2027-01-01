// The title picture: Punchbot holds the line in front of the server while the crowd closes in.
import { CANVAS_W, COLOR, DEPTH, TITLE } from '../data/constants.js';
import Stage from './Stage.js';

const MID = CANVAS_W / 2, TOP = 268, FLOOR_Y = 505, BOTTOM = 652, FEET_Y = 628, REACH = 150;
// The crowd on the left. The right side mirrors it: [type, x, y, size, in the dark]
const CROWD = [
  ['tankbot', 50, 520, 0.72, true], ['punchbot', 132, 515, 0.62, true], ['cannonbot', 205, 508, 0.5, true],
  ['floatbot', 92, 548, 0.62], ['zapbot', 30, 585, 0.72], ['punchbot', 105, 606, 0.66],
  ['bug', 168, 575, 0.6], ['spambot', 20, 640, 0.7],
];
const VICTIMS = ['bug', 'punchbot', 'spambot', 'zapbot', 'boombot', 'scavenger'];

export default class TitleArt {
  constructor(scene) {
    this.scene = scene;
    const g = scene.add.graphics().setDepth(DEPTH.floor);
    g.fillGradientStyle(COLOR.bg, COLOR.bg, COLOR.wallFront, COLOR.wallFront, 1).fillRect(0, TOP, CANVAS_W, FLOOR_Y - TOP);
    for (let x = 0; x <= CANVAS_W; x += 120) g.fillStyle(COLOR.bg, 0.35).fillRect(x - 3, TOP, 6, FLOOR_Y - TOP);
    for (let r = 10; r > 0; r--) g.fillStyle(COLOR.rackEdge, 0.022).fillEllipse(MID, 430, r * 62, r * 42);
    this.stage = new Stage(scene);
    this.stage.floor(FLOOR_Y, BOTTOM, CANVAS_W);
    this.stage.server(MID, FLOOR_Y + 24, 1.55);
    for (const left of [true, false]) for (const [type, x, y, size, dark] of CROWD) {
      this.stage.march(this.stage.robot(type, left ? x : CANVAS_W - x, y, size, { left: !left, dark: dark ? TITLE.darkTint : null }));
    }
    scene.add.ellipse(MID, FEET_Y - 2, 190, 42, COLOR.playerGlow, 0.25).setDepth(DEPTH.floor + 1);
    this.bot = this.stage.robot('player', MID, FEET_Y, 1.55);
    this.#fight();
  }

  async #fight() {
    for (let i = Math.floor(Math.random() * VICTIMS.length), side = 1; ; i++, side = -side) {
      await this.stage.wait(TITLE.crowdGapMs);
      const type = VICTIMS[i % VICTIMS.length], out = side > 0 ? CANVAS_W + 90 : -90;
      const robot = this.stage.robot(type, out, FEET_Y - 4, type === 'bug' || type === 'spambot' ? 0.85 : 0.78);
      await this.stage.walk(robot, MID + side * REACH, TITLE.stepMs);
      await this.stage.punch(this.bot, robot);
      this.stage.fly(robot, MID + side * (MID + 130));
    }
  }
}

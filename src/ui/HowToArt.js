// The moving pictures of How to Play. Each one is a short show that repeats.
import { CANVAS_W, CANVAS_H, CLEAR_NAMES, COLOR, DEPTH, MARKER, MIN_TEXT, SPRITE } from '../data/constants.js';
import stats from '../data/stats.json';
import traps from '../data/traps.json';
import { statValue } from '../core/Stats.js';
import { healthColor } from '../systems/ServerView.js';
import { heading, label } from './Button.js';
import Stage, { ORIGIN_Y } from './Stage.js';
import TrapIcon from './TrapIcon.js';

const LEFT = 20, TOP = 130, W = CANVAS_W - LEFT * 2, H = 376, MID = CANVAS_W / 2, BOTTOM = TOP + H;
const FLOOR_Y = TOP + 130, FEET_Y = BOTTOM - 76, REACH = 118, SIZE = 1.05, BOT = 1.2;

export default class HowToArt {
  constructor(scene, show, desktop) {
    Object.assign(this, { scene, desktop });
    this.stage = new Stage(scene);
    const g = scene.add.graphics().setDepth(DEPTH.floor - 0.5);
    g.fillStyle(COLOR.rack).fillRect(LEFT, TOP, W, H);
    if (show !== 'upgrade') this.stage.floor(FLOOR_Y, BOTTOM, W, { x: LEFT, tile: 68 });
    this[show]();
    // Covers whatever leaves the picture, and frames it.
    const edge = scene.add.graphics().setDepth(DEPTH.fx + 500);
    edge.fillStyle(COLOR.bg).fillRect(0, TOP, LEFT, H).fillRect(LEFT + W, TOP, LEFT, H)
      .fillRect(0, 0, CANVAS_W, TOP).fillRect(0, BOTTOM, CANVAS_W, CANVAS_H - BOTTOM);
    edge.lineStyle(3, COLOR.buttonEdge).strokeRect(LEFT, TOP, W, H);
  }

  #player(x) {
    const ring = this.scene.add.ellipse(0, -3, 104, 34, COLOR.playerGlow, 0.25).setStrokeStyle(4, COLOR.player);
    const arrow = this.scene.add.image(0, -182, 'pointer').setScale(1.3);
    const bot = this.stage.robot('player', x, FEET_Y, BOT);
    const outline = this.scene.add.sprite(0, bot.sprite.y, 'outline').setOrigin(0.5, (SPRITE.cellH * ORIGIN_Y + MARKER.outline) / (SPRITE.cellH + MARKER.outline * 2)).setScale(BOT);
    bot.addAt(ring, 0).add([outline, arrow]);
    this.scene.tweens.add({ targets: arrow, y: '-=8', duration: 450, yoyo: true, repeat: -1 });
    const follow = () => outline.setFrame(bot.sprite.frame.name).setFlipX(bot.sprite.flipX);
    this.scene.events.on('preupdate', follow).once('shutdown', () => this.scene.events.off('preupdate', follow));
    return bot;
  }

  #dots(x, dir) {
    const g = this.scene.add.graphics().setDepth(DEPTH.aim);
    for (let i = 0; i < 9; i++) g.fillStyle(COLOR.aim, 0.9 - i * 0.07).fillCircle(x + dir * (46 + i * 26), FEET_Y - 34, 6 - i * 0.3);
    return g;
  }

  async goal() {
    const { scene, stage } = this, barY = TOP + 26, server = stage.server(MID, FEET_Y - 14, 1.5);
    scene.add.rectangle(MID, barY, 320, 26, COLOR.bg).setDepth(DEPTH.fx);
    const bar = scene.add.rectangle(MID - 160, barY, 320, 26, COLOR.health).setOrigin(0, 0.5).setDepth(DEPTH.fx);
    label(scene, MID, barY, 'Server health', MIN_TEXT).setOrigin(0.5).setStroke(COLOR.darkText, 5);
    for (;;) {
      server.share = 1;
      bar.setScale(1, 1).setFillStyle(COLOR.health);
      const crowd = [-1, 1].flatMap(side => [0, 1].map(i => ({ side, i, robot: stage.robot(i ? 'spambot' : 'bug', MID + side * (400 + i * 80), FEET_Y + 24 - i * 34, SIZE * 0.8) })));
      await Promise.all(crowd.map(({ side, i, robot }) => stage.walk(robot, MID + side * (150 + i * 20), 1900)));
      for (let bite = 1; bite <= 4; bite++) {
        for (const { side, robot } of crowd) scene.tweens.add({ targets: robot, x: `-=${side * 22}`, duration: 90, yoyo: true });
        await stage.wait(90);
        server.share = 1 - bite * 0.2;
        bar.setScale(server.share, 1).setFillStyle(healthColor(server.share));
        stage.hit(MID + (bite % 2 ? 80 : -80), FEET_Y - 50, 0.5);
        await stage.wait(520);
      }
      await stage.tween(crowd.map(c => c.robot), { alpha: 0, duration: 300 });
      crowd.forEach(c => c.robot.destroy());
    }
  }

  async move() {
    const { scene, stage } = this, bot = this.#player(180), y = TOP + 62, x = 100;
    const keys = {};
    let knob = null;
    if (this.desktop) {
      for (const [name, dx, dy] of [['W', 0, -1], ['A', -1, 0], ['S', 0, 0], ['D', 1, 0]]) {
        keys[name] = scene.add.rectangle(x + dx * 50, y + 16 + dy * 50, 44, 44, COLOR.button).setStrokeStyle(2, COLOR.wallEdge).setDepth(DEPTH.fx);
        label(scene, x + dx * 50, y + 16 + dy * 50, name, 24).setOrigin(0.5);
      }
    } else {
      scene.add.circle(x, y, 46).setStrokeStyle(3, COLOR.wallEdge, 0.7).setDepth(DEPTH.fx);
      knob = scene.add.circle(x, y, 22, COLOR.wallEdge).setDepth(DEPTH.fx);
    }
    const press = dir => {
      knob?.setX(x + dir * 40);
      keys.A?.setFillStyle(dir < 0 ? COLOR.main : COLOR.button);
      keys.D?.setFillStyle(dir > 0 ? COLOR.main : COLOR.button);
    };
    for (;;) for (const dir of [1, -1]) {
      const spot = MID + dir * 200, robot = stage.robot('bug', MID + dir * 420, FEET_Y, SIZE);
      await stage.walk(robot, spot, 700);
      press(dir);
      await stage.walk(bot, spot - dir * REACH, 900);
      press(0);
      await stage.punch(bot, robot);
      stage.fly(robot, MID + dir * 480);
      await stage.wait(700);
    }
  }

  async chain() {
    const { scene, stage } = this, bot = this.#player(120);
    const words = heading(scene, MID + 60, TOP + 62, '', 50);
    for (;;) {
      const row = [0, 1, 2, 3].map(i => stage.robot(i % 2 ? 'spambot' : 'bug', 120 + REACH + i * 115, FEET_Y, SIZE * 0.9, { left: true }));
      const dots = this.#dots(row[0].x, 1);
      await stage.tween(row, { alpha: { from: 0, to: 1 }, duration: 300 });
      await stage.wait(900);
      await stage.punch(bot, row[0]);
      dots.destroy();
      for (let i = 0; i < 3; i++) {
        stage.fly(row[i], row[i + 1].x - 34, { ms: 170, hop: 10 });
        await stage.wait(170);
        stage.hit(row[i + 1].x - 20, FEET_Y - 50, 0.8);
        words.setText(`${i + 2} CHAIN`).setAlpha(1);
        scene.tweens.add({ targets: words, scale: { from: 1.4, to: 1 }, duration: 140 });
      }
      await stage.fly(row[3], CANVAS_W + 60);
      await stage.tween(words, { alpha: 0, delay: 700, duration: 250 });
    }
  }

  async trap() {
    const { scene, stage } = this, { boomtrap } = traps.types;
    for (;;) {
      const icon = new TrapIcon(scene, MID, TOP - 10, 76, boomtrap, DEPTH.trap);
      await stage.tween([icon.box, icon.mark], { y: FEET_Y - 4, duration: 450, ease: 'Bounce.easeOut' });
      const crowd = [0, 1, 2].map(i => stage.robot(['bug', 'zapbot', 'spambot'][i], LEFT - 60 - i * 95, FEET_Y + 6 - i * 6, SIZE * 0.85));
      await Promise.all(crowd.map((robot, i) => stage.walk(robot, MID - 10 - i * 95, 2300)));
      icon.destroy();
      stage.blast(MID, FEET_Y - 20, 1.6);
      const shout = heading(scene, MID, TOP + 62, boomtrap.shout, 50, COLOR.bad);
      crowd.forEach((robot, i) => stage.fly(robot, i ? -90 - i * 60 : CANVAS_W + 90, { ms: 650, hop: 110 }));
      await stage.tween(shout, { alpha: 0, delay: 1100, duration: 250 });
      shout.destroy();
    }
  }

  async upgrade() {
    const { scene, stage } = this, stat = stats.attackPower, half = W / 2;
    const columns = [LEFT + half / 2, LEFT + half * 1.5];
    scene.add.rectangle(MID, TOP + H / 2, 2, H - 40, COLOR.buttonEdge);
    label(scene, columns[0], TOP + 34, 'Skill points: this run', 24, COLOR.accent).setOrigin(0.5);
    label(scene, columns[1], TOP + 34, 'Tokens: every run', 24, COLOR.accent).setOrigin(0.5);
    Object.entries(CLEAR_NAMES).forEach(([letter, name], i) => {
      label(scene, LEFT + 66, TOP + 76 + i * 36, letter, 28, COLOR.accent);
      label(scene, LEFT + 100, TOP + 78 + i * 36, name, 24);
    });
    const value = label(scene, columns[0], TOP + 288, '', 26).setOrigin(0.5);
    const pips = [...Array(stat.maxRank)].map((_, i) => scene.add.rectangle(columns[0] - 119 + i * 34, TOP + 330, 28, 18, COLOR.button).setStrokeStyle(2, COLOR.buttonEdge));
    const coins = [0, 1, 2, 3, 4].map(i => {
      const coin = scene.add.circle(columns[1] - 96 + i * 48, TOP + 96, 19, COLOR.main).setStrokeStyle(4, COLOR.mainOn);
      return [coin, label(scene, coin.x, coin.y, 'T', 24, COLOR.darkText).setOrigin(0.5)];
    });
    const bot = stage.robot('player', columns[1], TOP + 312, 1.15);
    label(scene, columns[1], TOP + 346, 'Starts stronger next time', MIN_TEXT, COLOR.good).setOrigin(0.5);
    const show = rank => {
      value.setText(`${stat.name} ${statValue(stat, rank)}`);
      pips.forEach((pip, i) => pip.setFillStyle(i < rank ? COLOR.health : COLOR.button));
    };
    for (;;) {
      show(0);
      coins.flat().forEach(part => part.setAlpha(1).setScale(1).setY(TOP + 96));
      for (let rank = 1; rank <= 5; rank++) {
        await stage.wait(700);
        show(rank);
        scene.tweens.add({ targets: value, scale: { from: 1.25, to: 1 }, duration: 160 });
        scene.tweens.add({ targets: coins[rank - 1], y: bot.y - 90, scale: 0.3, alpha: 0, duration: 380, ease: 'Quad.easeIn' });
      }
      await stage.wait(400);
      bot.sprite.setFrame(7);
      stage.hit(bot.x, bot.y - 110, 1);
      await stage.wait(1300);
      bot.sprite.setFrame(0);
    }
  }
}

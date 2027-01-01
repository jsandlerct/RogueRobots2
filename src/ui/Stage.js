// A small puppet theatre for the title, How to Play and victory pictures. Nothing here is simulated.
// A show is an async function. Its waits end with the scene, so leaving the screen stops it.
import { COLOR, DEPTH, SPRITE, STAGE } from '../data/constants.js';
import enemies from '../data/enemies.json';
import { drawRack, healthColor } from '../systems/ServerView.js';

export const ORIGIN_Y = 0.55;          // near a robot's middle, so it spins in place
const RACK = 120;
const FRAME = { windup: 7, hit: 8 };

export default class Stage {
  // depth is where the actors start. They cover each other by how low they stand.
  constructor(scene, depth = DEPTH.actors) {
    Object.assign(this, { scene, depth });
    const burst = (texture, config) => scene.add.particles(0, 0, texture, { emitting: false, ...config }).setDepth(depth + 1500);
    this.sparks = burst('streak', {
      speed: { min: 200, max: 620 }, lifespan: { min: 150, max: 380 }, scaleX: { start: 1.3, end: 0.1 },
      rotate: p => Math.atan2(p.velocityY, p.velocityX) * 180 / Math.PI, tint: [COLOR.spark, COLOR.hit, COLOR.ember], blendMode: 'ADD',
    });
    this.scraps = burst('shard', {
      speed: { min: 120, max: 420 }, lifespan: { min: 350, max: 800 }, scale: { start: 1.4, end: 0.7 }, gravityY: 500,
      rotate: { start: 0, end: 540 }, tint: [COLOR.scrap, COLOR.enemy, COLOR.smoke],
    });
    this.fire = burst('puff', {
      speed: { min: 20, max: 190 }, lifespan: { min: 180, max: 480 }, scale: { start: 1.6, end: 0.2 },
      color: [COLOR.hit, COLOR.spark, COLOR.ember, 0x3a1a10], blendMode: 'ADD',
    });
  }

  wait(ms) { return new Promise(done => this.scene.time.delayedCall(ms, done)); }

  tween(targets, config) { return new Promise(onComplete => this.scene.tweens.add({ targets, ...config, onComplete })); }

  // type is a robot from enemies.json, or 'player'. x and y are where it stands.
  robot(type, x, y, size, { left = false, dark = null } = {}) {
    const look = type === 'player' ? { sheet: 'punchbot', scale: 1, tint: null } : enemies[type];
    const scale = size * look.scale, { scene } = this;
    const shadow = scene.add.image(0, -3, 'shadow').setTint(COLOR.shadow).setAlpha(0.4).setScale(scale * 2.2);
    const sprite = scene.add.sprite(0, -SPRITE.cellH * scale * (1 - ORIGIN_Y), look.sheet, 0).setOrigin(0.5, ORIGIN_Y)
      .setScale(scale).setFlipX(left).setTint(dark ?? Number(look.tint ?? COLOR.untinted));
    const body = scene.add.container(x, y, [shadow, sprite]).setDepth(this.depth + y);
    return Object.assign(body, { sprite, sheet: look.sheet });
  }

  march(robot) {
    robot.sprite.play({ key: `${robot.sheet}_walk`, startFrame: Math.floor(Math.random() * 6) });
    return robot;
  }

  async walk(robot, x, ms) {
    this.march(robot).sprite.setFlipX(x < robot.x);
    await this.tween(robot, { x, duration: ms });
    robot.sprite.stop().setFrame(0);
  }

  // Resolves when the fist lands. The pose ends by itself.
  async punch(bot, target) {
    bot.sprite.stop().setFlipX(target.x < bot.x).setFrame(FRAME.windup);
    await this.wait(STAGE.windupMs);
    bot.sprite.setFrame(FRAME.hit);
    this.wait(STAGE.poseMs).then(() => bot.sprite.setFrame(0));
    this.hit(target.x, target.y + target.sprite.y, 1);
  }

  hit(x, y, size) {
    this.sparks.explode(18 * size, x, y);
    this.scraps.explode(7 * size, x, y);
    for (const [key, from, to] of [['star', 0.7, 1.5], ['ring', 0.2, 1.3]]) {
      const pop = this.scene.add.image(x, y, key).setDepth(this.depth + 1501).setTint(COLOR.hit).setBlendMode('ADD').setScale(from * size);
      this.scene.tweens.add({ targets: pop, scale: to * size, alpha: 0, duration: 240, ease: 'Quad.easeOut', onComplete: () => pop.destroy() });
    }
  }

  blast(x, y, size = 1) {
    this.fire.explode(36 * size, x, y);
    this.hit(x, y, size * 1.3);
  }

  // Sends a robot spinning to x, in an arc.
  async fly(robot, x, { ms = STAGE.flyMs, hop = STAGE.hopPx, land = true } = {}) {
    const { sprite } = robot, home = sprite.y;
    sprite.stop().setFrame(0);
    this.scene.tweens.add({ targets: sprite, y: home - hop, duration: ms / 2, yoyo: true, ease: 'Quad.easeOut' });
    this.scene.tweens.add({ targets: sprite, rotation: Math.sign(x - robot.x) * Math.PI * STAGE.spins, duration: ms });
    await this.tween(robot, { x, duration: ms });
    if (land) this.scene.tweens.add({ targets: robot, alpha: 0, duration: 300, onComplete: () => robot.destroy() });
  }

  // A floor for the actors, darker towards the back.
  floor(y, bottom, width, { tile = 60, x = 0 } = {}) {
    const g = this.scene.add.graphics().setDepth(DEPTH.floor), rows = 4;
    for (let r = 0; r < rows; r++) {
      const top = y + (bottom - y) * (r / rows) ** 1.5, end = y + (bottom - y) * ((r + 1) / rows) ** 1.5;
      for (let i = 0; i * tile < width; i++) {
        g.fillStyle((i + r) % 2 ? COLOR.floorA : COLOR.floorB).fillRect(x + i * tile, top, Math.min(tile, width - i * tile), end - top);
      }
      g.fillStyle(COLOR.seam).fillRect(x, top, width, 2);
    }
    return g;
  }

  // The server with blinking lights. x is its middle and y its foot.
  server(x, y, scale) {
    const { scene } = this, g = scene.add.graphics(), lights = [];
    drawRack(g, { x: -RACK / 2, y: -RACK }, RACK);
    for (let row = 0; row < 3; row++) for (let col = 0; col < 10; col++) {
      lights.push(scene.add.rectangle(-RACK / 2 + 15 + col * 10, -47 + row * 14, 6, 4, COLOR.health));
    }
    const body = Object.assign(scene.add.container(x, y, [g, ...lights]).setScale(scale).setDepth(this.depth + y), { share: 1 });
    scene.time.addEvent({ delay: 140, loop: true, callback: () => {
      for (const light of lights) if (Math.random() < 0.18) light.setFillStyle(Math.random() < 0.6 ? healthColor(body.share) : COLOR.ledOff);
    } });
    return body;
  }
}

// Draws Punchbot and the robots from their simulation state, between simulation steps.
import Phaser from 'phaser';
import { SPRITE, DEPTH, COLOR, FX, TILE_PX, PUNCH, ENEMY, BOSS_BAR, CANVAS_W } from '../data/constants.js';
import { healthColor } from './ServerView.js';
import { isFlying } from '../core/Physics.js';
import { toPx } from './RoomView.js';
import PlayerMarker from './PlayerMarker.js';

const ORIGIN_Y = 0.55;                 // near a robot's middle, so it spins in place
const PUNCH_FRAME = { windup: 7, hit: 8 };
const mix = (a, b, t) => a + (b - a) * t;

export default class ActorView {
  constructor(scene, bot) {
    this.scene = scene;
    this.bot = bot;
    this.views = new Map();            // enemy → its sprites
    this.spare = [];
    this.aim = scene.add.graphics().setDepth(DEPTH.aim);
    this.falling = scene.add.graphics().setDepth(DEPTH.shadow);
    this.player = this.#make('punchbot');
    this.marker = new PlayerMarker(scene, ORIGIN_Y);
    this.buddies = new Map();          // buddy → its sprites
    this.bars = scene.add.graphics().setDepth(DEPTH.fx);
    this.timers = scene.add.graphics().setDepth(DEPTH.shadow);
  }

  #make(sheet) {
    const shadow = this.scene.add.image(0, 0, 'shadow').setTint(COLOR.shadow).setAlpha(0.35).setDepth(DEPTH.shadow);
    const sprite = this.scene.add.sprite(0, 0, sheet).setOrigin(0.5, ORIGIN_Y);
    return { shadow, sprite, flash: 0, squash: 0, spin: 0, dir: 0 };
  }

  // Called when a robot is hit: flash white and squash along the blow.
  struck(enemy, dirX, dirY) {
    const v = this.#viewOf(enemy);
    v.flash = FX.flashMs;
    v.squash = FX.squashMs;
    v.dir = Math.atan2(dirY, dirX);
  }

  #viewOf(enemy) {
    let v = this.views.get(enemy);
    if (v) return v;
    v = this.spare.pop() ?? this.#make(enemy.stats.sheet);
    Object.assign(v, { flash: 0, squash: 0, spin: 0 });
    v.sprite.setTexture(enemy.stats.sheet).setVisible(true).setRotation(0);
    v.shadow.setVisible(true);
    this.views.set(enemy, v);
    return v;
  }

  draw(enemies, part, ms, landing = [], buddies = []) {
    this.#drawLanding(landing);
    this.bars.clear();
    for (const e of enemies) this.#drawEnemy(e, this.#viewOf(e), part, ms);
    for (const [e, v] of this.views) if (e.state === 'gone') {
      v.sprite.setVisible(false).stop();
      v.shadow.setVisible(false);
      this.views.delete(e);
      this.spare.push(v);
    }
    this.#drawBot(this.bot, this.player, part);
    this.marker.draw(this.player, ms);
    this.#drawBuddies(buddies, part);
    this.#drawAim(part);
  }

  // A growing shadow where a Commando is about to land.
  #drawLanding(landing) {
    const g = this.falling.clear();
    for (const { x, y, left } of landing) {
      const p = toPx(x, y), near = 1 - left / ENEMY.dropWarn;
      g.fillStyle(COLOR.shadow, 0.3 + near * 0.35).fillEllipse(p.x, p.y, 16 + near * 30, 9 + near * 17);
      g.lineStyle(3, COLOR.healthDire, 0.9).strokeCircle(p.x, p.y, 34 - near * 14);
    }
  }

  #place(v, p, scale, lift) {
    const feet = p.y + SPRITE.feetPx * scale / SPRITE.playerScale;
    v.sprite.setPosition(p.x, feet - SPRITE.cellH * scale * (1 - ORIGIN_Y) - lift).setDepth(DEPTH.actors + p.y);
    v.shadow.setPosition(p.x, feet - 3).setScale((scale / SPRITE.enemyScale) * (1 - lift / 400) * 0.8);
  }

  #drawEnemy(e, v, part, ms) {
    const p = toPx(mix(e.lastX, e.x, part), mix(e.lastY, e.y, part));
    const scale = SPRITE.enemyScale * e.stats.scale;
    const speed = Math.hypot(e.vx, e.vy);
    const flying = isFlying(e);
    v.flash -= ms; v.squash -= ms;
    const lift = Math.max(flying ? Math.min(1, speed / FX.liftSpeed) * FX.liftPx : 0, e.floats ? FX.floatPx : 0);
    this.#place(v, p, scale, lift);
    if (e.floats) v.sprite.setDepth(v.sprite.depth + TILE_PX * 1.5);       // above the walls it crosses

    if (flying) {
      v.spin += Math.sign(e.vx || 1) * speed * FX.spinPerSpeed * ms / 1000;
      v.sprite.stop().setFrame(0);
    } else {
      v.spin = 0;
      if (e.state === 'recovering' || e.state === 'stunned') v.sprite.stop().setFrame(0);
      else if (e.stats.spawns?.after && e.clock < ENEMY.hatchWarn) v.sprite.stop().setFrame(e.clock < ENEMY.hatchWarn / 2 ? 8 : 7);
      else v.sprite.play(`${e.stats.sheet}_${e.state === 'attacking' ? 'attack' : 'walk'}`, true);
      v.sprite.setFlipX(e.faceLeft);
    }
    const s = Math.max(0, v.squash / FX.squashMs) * FX.squash;
    const across = Math.abs(Math.cos(v.dir));
    v.sprite.setRotation(v.spin).setScale(scale * (1 + s * (1 - 2 * across)), scale * (1 - s * (1 - 2 * across)));
    this.#tint(v.sprite, v.flash > 0, this.#colorOf(e));
    if (e.stats.healthBar && e.hp > 0) this.#drawBar(p.x, v.sprite.y - SPRITE.cellH * scale * ORIGIN_Y, e.hp / e.maxHp);
  }

  // Health above a boss's head, kept inside the room when it stands at an edge.
  #drawBar(midX, headY, share) {
    const { w, h, edge, gap, minY } = BOSS_BAR;
    const x = Phaser.Math.Clamp(midX - w / 2, edge, CANVAS_W - w - edge), y = Math.max(minY, headY - gap - h);
    this.bars.fillStyle(COLOR.bg, 0.9).fillRect(x - edge, y - edge, w + edge * 2, h + edge * 2);
    this.bars.fillStyle(COLOR.button).fillRect(x, y, w, h);
    this.bars.fillStyle(healthColor(share)).fillRect(x, y, Math.max(1, w * share), h);
  }

  #colorOf(e) {
    if (e.state === 'wreck') return COLOR.wreck;
    if (e.state === 'stunned') return COLOR.stunned;
    if (e.deluded > 0) return COLOR.deluded;
    return e.slow < 1 ? COLOR.slowed : Number(e.stats.tint ?? COLOR.untinted);
  }

  #tint(sprite, flash, color) {
    if (flash) sprite.setTint(COLOR.hit).setTintMode(Phaser.TintModes.FILL);
    else sprite.setTint(color).setTintMode(Phaser.TintModes.MULTIPLY);
  }

  // Buddies are green, with a ring that runs out as their time does.
  #drawBuddies(buddies, part) {
    const g = this.timers.clear();
    for (const [b, v] of this.buddies) if (!buddies.includes(b)) { v.sprite.destroy(); v.shadow.destroy(); this.buddies.delete(b); }
    for (const b of buddies) {
      if (!this.buddies.has(b)) this.buddies.set(b, { ...this.#make('buddy'), sheet: 'buddy' });
      const v = this.buddies.get(b), p = toPx(mix(b.lastX, b.x, part), mix(b.lastY, b.y, part)), top = -Math.PI / 2;
      this.#drawBot(b, v, part);
      g.lineStyle(4, COLOR.health, 0.9).beginPath().arc(p.x, p.y + 8, 26, top, top + Math.PI * 2 * b.left / b.total).strokePath();
    }
  }

  #drawBot(b, v, part) {
    this.#place(v, toPx(mix(b.lastX, b.x, part), mix(b.lastY, b.y, part)), SPRITE.playerScale, 0);
    v.sprite.setScale(SPRITE.playerScale).setFlipX(b.faceLeft);
    if (b.windup > 0) v.sprite.stop().setFrame(PUNCH_FRAME.windup);
    else if (b.pose > 0) v.sprite.stop().setFrame(PUNCH_FRAME.hit);
    else if (b.moving) v.sprite.play(`${v.sheet ?? 'punchbot'}_walk`, true);
    else v.sprite.stop().setFrame(0);
    const lunge = b.pose > 0 ? b.pose / PUNCH.poseTime : 0;
    v.sprite.setScale(SPRITE.playerScale * (1 + lunge * 0.12), SPRITE.playerScale * (1 - lunge * 0.05));
  }

  // A faint dotted line showing where the current target will fly.
  #drawAim(part) {
    const g = this.aim.clear(), t = this.bot.target;
    if (!t || t.state === 'gone' || isFlying(t)) return;
    const from = toPx(mix(t.lastX, t.x, part), mix(t.lastY, t.y, part)), me = toPx(this.bot.x, this.bot.y);
    const far = Math.hypot(from.x - me.x, from.y - me.y) || 1;
    const ux = (from.x - me.x) / far, uy = (from.y - me.y) / far;
    for (let i = 1; i <= 7; i++) {
      const d = TILE_PX * (0.35 + i * 0.32);
      g.fillStyle(COLOR.aim, 0.6 - i * 0.07).fillCircle(from.x + ux * d, from.y + uy * d, 3.5 - i * 0.3);
    }
  }
}

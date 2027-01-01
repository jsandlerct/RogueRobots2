// Turns simulation events into hit stop, shake, sparks, debris and sound.
import Phaser from 'phaser';
import { FX, COLOR, DEPTH, TILE_PX, SERVER_MIN, SERVER_MAX } from '../data/constants.js';
import { toPx } from './RoomView.js';

const clamp01 = v => Math.max(0, Math.min(1, v));

export default class ImpactFx {
  constructor(scene, actors, audio, settings) {
    Object.assign(this, { scene, actors, audio, settings });
    this.freezeMs = 0;
    this.freezes = [];                 // recent { at, ms }, to respect the budget
    this.shake = { ms: 0, total: 1, px: 0 };
    this.decals = [];
    this.trailClock = 0;
    const burst = (texture, config) => scene.add.particles(0, 0, texture, { emitting: false, ...config })
      .setDepth(DEPTH.fx);
    this.sparks = burst('streak', {
      speed: { min: 160, max: 520 }, lifespan: { min: 120, max: 320 }, scaleX: { start: 1, end: 0.1 },
      scaleY: 1, rotate: p => Math.atan2(p.velocityY, p.velocityX) * 180 / Math.PI,
      tint: [COLOR.spark, COLOR.hit, COLOR.ember], blendMode: 'ADD',
    });
    this.scraps = burst('shard', {
      speed: { min: 90, max: 330 }, lifespan: { min: 280, max: 620 }, scale: { start: 1, end: 0.6 },
      rotate: { start: 0, end: 540 }, tint: [COLOR.scrap, COLOR.enemy, 0x59647a],
    });
    this.smoke = burst('puff', {
      speed: { min: 8, max: 60 }, lifespan: { min: 260, max: 620 }, scale: { start: 0.5, end: 1.4 },
      alpha: { start: 0.55, end: 0 }, tint: COLOR.smoke,
    });
    this.fire = burst('puff', {
      speed: { min: 20, max: 170 }, lifespan: { min: 160, max: 380 }, scale: { start: 1.3, end: 0.2 },
      color: [COLOR.hit, COLOR.spark, COLOR.ember, 0x3a1a10], blendMode: 'ADD',
    });
  }

  // ── Events ──────────────────────────────────────────────────────────────────
  #onPunch({ target, dir, speed, x, y }) {
    const p = toPx(x, y);
    this.actors.struck(target, dir.x, dir.y);
    this.freeze(FX.freezeHitMs);
    this.rock(FX.shakeMinPx + speed / 5);
    this.#star(p, 0.75 + speed / 40);
    this.#ring(p, 0.7);
    this.#cone(p, dir, FX.sparks + 6);
    this.audio.play('clang', FX.punchVolume);
  }

  onEvent(e) {
    const links = e.chain?.size ?? 1;
    if (e.type === 'punch') this.#onPunch(e);
    if (e.type === 'heal') this.#onHeal(e);
    if (e.type === 'spawned') { const p = toPx(e.body.x, e.body.y); this.smoke.explode(10, p.x, p.y - 10); if (e.burst) this.scraps.explode(8, p.x, p.y - 10); }
    if (e.type === 'alarm') this.audio.alarm();
    if (e.type === 'serverHit') this.#onServerHit(e);
    if (e.type === 'trap') this.audio.play('clang', 0.7, 8);
    if (e.type === 'buddyLeft') { const p = toPx(e.x, e.y); this.smoke.explode(12, p.x, p.y - 10); }
    if (e.type === 'shove') { this.actors.struck(e.body, 1, 0); if (e.by) this.#attackSound(e.by); else this.audio.play('crunch', 0.4); }
    if (e.type === 'blast') this.#blast(toPx(e.body.x, e.body.y), e.radius);
    if (e.type === 'hit') this.#onHit(e, links);
    if (e.type === 'wall') this.#onWall(e);
    if (e.type === 'kill') this.#onKill(e, links);
    if (e.type === 'explode') this.#onExplode(e.body, links);
    if (e.type === 'eject') this.#onExplode(e.body, links);
    if (e.type === 'land') { const p = toPx(e.body.x, e.body.y); this.smoke.explode(3, p.x, p.y + 6); }
  }

  #onHit(e, links) {
    const p = toPx(e.x, e.y);
    const force = clamp01(e.speed / 14);
    this.actors.struck(e.b, e.b.x - e.a.x, e.b.y - e.a.y);
    this.sparks.explode(4 + force * FX.sparks, p.x, p.y - 8);
    if (e.speed > FX.bigImpact) this.#star(p, 0.35 + force * 0.4);
    this.rock(FX.shakeMinPx * force + links * FX.shakePerLinkPx);
    if (links >= FX.freezeChainAt && !e.chain.froze) { e.chain.froze = true; this.freeze(FX.freezeChainMs); }
    this.audio.play('crunch', 0.35 + force * 0.5, links - 1);
  }

  #onWall({ body, speed, normal }) {
    const p = toPx(body.x - normal.x * body.radius, body.y - normal.y * body.radius);
    this.actors.struck(body, normal.x, normal.y);
    this.sparks.explode(6, p.x, p.y);
    this.smoke.explode(5, p.x, p.y);
    this.rock(speed / 3);
    if (speed > FX.crackSpeed && !normal.server) {
      this.#decal('crack', p, COLOR.wallShade, 0.75, DEPTH.actors + p.y + 40);
    }
    this.audio.play('clang', clamp01(speed / 18) * 0.6, 6);
  }

  #onKill({ body }, links) {
    const p = toPx(body.x, body.y);
    const extra = Math.min(FX.scrapMax - FX.scrapMin, links);
    this.scraps.explode(FX.scrapMin + extra, p.x, p.y - 10);
    this.freeze(FX.freezeKillMs);
    this.audio.play('crash', 0.5, links - 1);
  }

  #onServerHit({ enemy, damage }) {
    const p = toPx(enemy.x, enemy.y);
    if (enemy.stats.blast) this.#blast(p, enemy.stats.blast.radius);
    if (enemy.stats.range > 1) this.#shot(enemy, p, damage);
    this.sparks.explode(5, p.x, p.y - 10);
    this.rock(Math.min(FX.shakeMaxPx, damage));
    if (!enemy.stats.blast) this.#attackSound(enemy);         // a Boombot's blast has its own
  }

  // As in the first game: shooters fire, big guns boom and Punchbots clang. The rest crunch.
  #attackSound({ stats }) {
    const key = stats.attackSound ?? 'crunch';
    this.audio.play(key, FX.attackVolume[key]);
  }

  // A tracer from a shooter to the nearest side of the server.
  #shot(enemy, p, damage) {
    const to = toPx(Phaser.Math.Clamp(enemy.x, SERVER_MIN, SERVER_MAX + 1), Phaser.Math.Clamp(enemy.y, SERVER_MIN, SERVER_MAX + 1));
    const line = this.scene.add.line(0, 0, p.x, p.y - 18, to.x, to.y - 10, COLOR.hit).setOrigin(0).setLineWidth(1 + damage * 0.6)
      .setDepth(DEPTH.fx).setBlendMode('ADD');
    this.scene.tweens.add({ targets: line, alpha: 0, duration: FX.ringMs, onComplete: () => line.destroy() });
    this.sparks.explode(4 + damage, to.x, to.y - 10);
  }

  #onHeal({ from, body }) {
    const a = toPx(from.x, from.y), b = toPx(body.x, body.y);
    const line = this.scene.add.line(0, 0, a.x, a.y - 18, b.x, b.y - 18, COLOR.health).setOrigin(0).setLineWidth(2).setDepth(DEPTH.fx);
    this.scene.tweens.add({ targets: line, alpha: 0, duration: FX.ringMs * 2, onComplete: () => line.destroy() });
    this.#pop('ring', b, COLOR.health, 0.15, 0.45, FX.ringMs * 2);
  }

  #blast(p, radius) {
    this.fire.explode(40, p.x, p.y - 8);
    this.smoke.explode(16, p.x, p.y - 8);
    this.#ring(p, radius * TILE_PX / 64);
    this.#star(p, radius * 0.9);
    this.#decal('scorch', p, COLOR.scorch, 0.8, DEPTH.decal);
    this.rock(FX.shakeMaxPx);
    this.audio.play('explosion', 0.7);
  }

  // The server goes up: a few blasts across it.
  serverDown(x, y) {
    for (let i = 0; i < 6; i++) {
      this.scene.time.delayedCall(i * 170, () => {
        this.#blast(toPx(x + (Math.random() - 0.5) * 3, y + (Math.random() - 0.5) * 3), 1 + Math.random());
      });
    }
  }

  #onExplode(body, links) {
    const p = toPx(body.x, body.y);
    this.fire.explode(12, p.x, p.y - 8);
    this.smoke.explode(8, p.x, p.y - 8);
    this.scraps.explode(FX.scrapMin, p.x, p.y - 8);
    this.#ring(p, 0.6);
    this.rock(FX.shakeMinPx + links * 0.5);
    this.audio.play('explosion', 0.3, Math.min(4, links));
    this.#decal('scorch', p, COLOR.scorch, 0.6, DEPTH.decal);
    for (let i = 0; i < 3; i++) {
      const at = { x: p.x + (Math.random() - 0.5) * 60, y: p.y + (Math.random() - 0.5) * 46 };
      this.#decal(i ? 'shard' : 'bolt', at, i ? COLOR.scrap : COLOR.enemy, 0.75, DEPTH.decal);
    }
  }

  // ── Building blocks ─────────────────────────────────────────────────────────
  freeze(ms) {
    if (!this.settings.shake) ms /= 2;
    const now = performance.now();
    this.freezes = this.freezes.filter(f => now - f.at < FX.freezeWindowMs);
    const used = this.freezes.reduce((sum, f) => sum + f.ms, 0);
    const added = Math.min(ms - this.freezeMs, FX.freezeBudgetMs - used);
    if (added <= 0) return;
    this.freezeMs += added;            // freezes overlap, they never add up
    this.freezes.push({ at: now, ms: added });
  }

  rock(px) {
    if (!this.settings.shake) return;
    const size = Math.min(FX.shakeMaxPx, px);
    if (size < this.shake.px * (this.shake.ms / this.shake.total)) return;
    const ms = FX.shakeMinMs + (FX.shakeMaxMs - FX.shakeMinMs) * size / FX.shakeMaxPx;
    this.shake = { ms, total: ms, px: size };
  }

  update(ms, enemies) {
    const s = this.shake, cam = this.scene.cameras.main;
    s.ms = Math.max(0, s.ms - ms);
    const px = s.px * s.ms / s.total;
    cam.setScroll((Math.random() * 2 - 1) * px, (Math.random() * 2 - 1) * px);
    this.trailClock += ms;
    if (this.trailClock < FX.trailEveryMs || this.freezeMs > 0) return;
    this.trailClock = 0;
    for (const e of enemies) {
      const speed = Math.hypot(e.vx, e.vy);
      if (speed < 3) continue;
      const p = toPx(e.x, e.y);
      this.smoke.emitParticleAt(p.x, p.y - 12, 1);
      if (speed > FX.streakSpeed) this.fire.emitParticleAt(p.x, p.y - 12, 1);
    }
  }

  #cone(p, dir, count) {
    const mid = Math.atan2(dir.y, dir.x) * 180 / Math.PI;
    this.sparks.setEmitterAngle({ min: mid - 40, max: mid + 40 });
    this.sparks.explode(count, p.x, p.y - 10);
    this.sparks.setEmitterAngle({ min: 0, max: 360 });
  }

  #pop(texture, p, tint, from, to, ms) {
    const image = this.scene.add.image(p.x, p.y - 10, texture).setDepth(DEPTH.fx + 1).setTint(tint)
      .setBlendMode('ADD').setScale(from).setRotation(Math.random() * Math.PI);
    this.scene.tweens.add({ targets: image, scale: to, alpha: 0, duration: ms, ease: 'Quad.easeOut',
      onComplete: () => image.destroy() });
  }

  #star(p, size) { this.#pop('star', p, COLOR.hit, size, size * 1.5, FX.ringMs * 0.7); }
  #ring(p, size) { this.#pop('ring', p, COLOR.spark, size * 0.25, size * 1.3, FX.ringMs); }

  #decal(texture, p, tint, alpha, depth) {
    const image = this.decals.length < FX.maxDecals
      ? this.scene.add.image(0, 0, texture) : this.decals.shift().setTexture(texture);
    image.setPosition(p.x, p.y).setTint(tint).setAlpha(alpha).setDepth(depth)
      .setRotation(texture === 'scorch' ? 0 : Math.random() * Math.PI * 2);
    this.decals.push(image);
  }
}

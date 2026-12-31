// One wave on screen: connects the battle to the drawing, sound, controls and menus.
import Phaser from 'phaser';
import { STEP, MAX_FRAME_MS, COLOR, FX, RUN, SERVER_MIN, SERVER_MAX } from '../data/constants.js';
import layouts from '../data/layouts.json';
import enemies from '../data/enemies.json';
import stats from '../data/stats.json';
import waves from '../data/waves.json';
import traps from '../data/traps.json';
import story from '../data/story.json';
import Rng from '../core/Rng.js';
import { loadSettings, saveSettings } from '../core/Settings.js';
import { profile } from '../systems/profile.js';
import Battle from '../systems/Battle.js';
import ActorView from '../systems/ActorView.js';
import TrapView from '../systems/TrapView.js';
import RoomView from '../systems/RoomView.js';
import ServerView from '../systems/ServerView.js';
import ImpactFx from '../systems/ImpactFx.js';
import AudioSystem from '../systems/AudioSystem.js';
import InputSystem from '../systems/InputSystem.js';
import ChainCounter from '../ui/ChainCounter.js';
import Hud from '../ui/Hud.js';
import Overlay from '../ui/Overlay.js';

const DATA = { layouts, enemies, stats, waves, traps };
const SERVER_MID = (SERVER_MIN + SERVER_MAX + 1) / 2;
const onOff = on => (on ? 'on' : 'off');

export default class WaveScene extends Phaser.Scene {
  constructor() { super('WaveScene'); }

  init(data) {
    this.rng = new Rng(Date.now());
    this.run = data.run;
  }

  create() {
    this.settings = loadSettings();
    this.battle = new Battle(this.run, DATA, this.rng, e => this.#onEvent(e));
    this.room = new RoomView(this, this.battle.field);
    this.server = new ServerView(this, this.run.health / this.run.maxHealth);
    this.traps = new TrapView(this, traps.types);
    this.actors = new ActorView(this, this.battle.bot);
    this.fx = new ImpactFx(this, this.actors, new AudioSystem(this, this.settings), this.settings);
    this.controls = new InputSystem(this);
    this.chains = new ChainCounter(this);
    this.hud = new Hud(this, {
      wave: this.run.wave, lastWave: this.run.lastWave, ai: story[waves[this.run.wave - 1].ai], onPause: () => this.pause(),
    });
    this.lag = 0;
    this.over = false;
    this.menu = null;
    this.input.keyboard.on('keydown-ESC', () => this.togglePause()).on('keydown-P', () => this.togglePause());
    const pause = () => this.pause();
    this.game.events.on('blur', pause).on('hidden', pause);
    this.events.once('shutdown', () => this.game.events.off('blur', pause).off('hidden', pause));
  }

  update(_, delta) {
    if (this.menu && !this.over) return;           // paused
    const ms = Math.min(delta, MAX_FRAME_MS);
    this.#simulate(ms);
    this.actors.draw(this.battle.enemies.list, this.lag / STEP, ms, this.battle.enemies.landing);
    this.traps.draw(this.battle.traps);
    this.fx.update(ms, this.battle.enemies.list);
    this.chains.update(ms);
    this.controls.draw();
    this.hud.update(this.battle);
    if (!this.over && (this.run.lost || this.battle.cleared)) this.#finish();
  }

  #simulate(ms) {
    let simMs = ms;
    if (this.fx.freezeMs > 0) {                    // hit stop holds the simulation, not the effects
      const held = Math.min(ms, this.fx.freezeMs);
      this.fx.freezeMs -= held;
      simMs -= held;
    }
    this.lag += simMs / 1000;
    while (this.lag >= STEP && this.fx.freezeMs <= 0 && !this.run.lost) {
      this.lag -= STEP;
      this.battle.step(this.controls.vector(), STEP);
    }
    this.lag = Math.min(this.lag, STEP);
  }

  #onEvent(event) {
    this.fx.onEvent(event);
    if (event.chain) this.chains.show(event.chain);
    this.traps.onEvent(event);
    if (event.type === 'alarm') this.room.warn(event.door);
    if (event.type === 'serverHit') this.server.hurt(this.run.health / this.run.maxHealth);
  }

  // ── Endings ─────────────────────────────────────────────────────────────────
  #finish() {
    this.over = true;
    if (this.run.lost) {
      this.server.destroyed();
      this.fx.serverDown(SERVER_MID, SERVER_MID);
    }
    this.time.delayedCall(FX.endDelayMs, () => { this.menu = new Overlay(this, this.#results()); });
  }

  #results() {
    const { run, battle } = this;
    if (run.lost) profile.record(run);
    else profile.waveCleared(run);
    const tokens = `Tokens earned: ${run.tokens} (you have ${profile.tokens})`;
    const again = (text, main) => ({ text, main, onTap: () => this.scene.start('TrapScene', {}) });
    const tune = { text: 'Fine-Tuning: spend tokens', main: true, onTap: () => this.scene.start('FineTuningScene') };
    if (run.lost) return {
      title: 'SERVER DESTROYED', color: COLOR.bad,
      lines: [`You reached wave ${run.wave}`, `Robots destroyed: ${run.kills}`, `Longest chain: ${run.bestChain}`, tokens],
      buttons: [tune, again('Try again from wave 1')],
    };
    if (run.isLastWave) return {
      title: 'THE SERVER HOLDS', color: COLOR.good,
      lines: [`You cleared all ${run.lastWave} waves`, `Robots destroyed: ${run.kills}`, `Longest chain: ${run.bestChain}`,
        `Server health: ${run.health}`, tokens],
      buttons: [tune, again('Play again')],
    };
    const before = run.health, title = `WAVE ${run.wave} CLEARED`, repaired = run.advance();
    const next = story[waves[run.wave - 1].ai].name;
    return {
      title,
      lines: [`Robots destroyed: ${battle.kills}`, `Longest chain: ${battle.bestChain}`,
        `Server health: ${before}${repaired ? ` + ${repaired} repaired` : ''}`,
        `Skill points: +${RUN.pointsPerWave}   Tokens: +${RUN.tokensPerWave}`],
      note: `${story.partner.name}: “${story.partner.nextWave.replace('{wave}', run.wave).replace('{ai}', next)}”`,
      buttons: [{ text: 'Upgrade Punchbot', main: true, onTap: () => this.scene.start('PromptScene', { run }) }],
    };
  }

  // ── Pause ───────────────────────────────────────────────────────────────────
  togglePause() { if (this.menu) this.resume(); else this.pause(); }

  pause() {
    if (this.menu || this.over) return;
    this.controls.release();
    this.tweens.pauseAll();
    const toggle = (name, key) => ({
      text: `${name}: ${onOff(this.settings[key])}`,
      onTap: button => {
        this.settings[key] = !this.settings[key];
        saveSettings(this.settings);
        button.setText(`${name}: ${onOff(this.settings[key])}`);
      },
    });
    this.menu = new Overlay(this, {
      title: 'PAUSED',
      buttons: [{ text: 'Resume', main: true, onTap: () => this.resume() }, toggle('Sound', 'sound'),
        toggle('Shake and flash', 'shake')],
    });
  }

  resume() {
    if (!this.menu || this.over) return;
    this.menu.destroy();
    this.menu = null;
    this.tweens.resumeAll();
  }
}

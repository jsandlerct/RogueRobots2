// One wave on screen: connects the battle to the drawing, sound, controls and menus.
import Phaser from 'phaser';
import { STEP, MAX_FRAME_MS, COLOR, FX, RUN, SERVER_MIN, SERVER_MAX } from '../data/constants.js';
import layouts from '../data/layouts.json';
import enemies from '../data/enemies.json';
import stats from '../data/stats.json';
import waves from '../data/waves.json';
import traps from '../data/traps.json';
import story from '../data/story.json';
import { isPlaced } from '../core/Traps.js';
import Rng from '../core/Rng.js';
import { fresh } from '../core/Fresh.js';
import { loadSettings } from '../core/Settings.js';
import { profile, runSave } from '../systems/profile.js';
import Battle from '../systems/Battle.js';
import ActorView from '../systems/ActorView.js';
import TrapView from '../systems/TrapView.js';
import RoomView from '../systems/RoomView.js';
import ServerView from '../systems/ServerView.js';
import ImpactFx from '../systems/ImpactFx.js';
import AudioSystem from '../systems/AudioSystem.js';
import InputSystem from '../systems/InputSystem.js';
import Chatter from '../systems/Chatter.js';
import { music } from '../systems/music.js';
import { musicMenu } from '../ui/musicMenu.js';
import { settingsRows } from '../ui/settingsMenu.js';
import AiEntrance from '../ui/AiEntrance.js';
import { faceTexture } from '../ui/AiFace.js';
import ChainCounter from '../ui/ChainCounter.js';
import Hud from '../ui/Hud.js';
import Overlay from '../ui/Overlay.js';

const DATA = { layouts, enemies, stats, waves, traps };
const SERVER_MID = (SERVER_MIN + SERVER_MAX + 1) / 2;

// Quotation marks inside the line become single ones.
const quote = (who, text) => `${who.name}: “${text.replace(/“/g, '‘').replace(/”/g, '’')}”`;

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
    const { ai, seconds } = waves[this.run.wave - 1];
    this.hud = new Hud(this, {
      wave: this.run.wave, lastWave: this.run.lastWave, ai, onPause: () => this.pause(),
    });
    this.ai = story[ai];
    this.chatter = new Chatter({
      run: this.run, story, ai: this.ai, rng: this.rng, seconds, touch: !this.sys.game.device.os.desktop,
      say: (speaker, text) => this.hud.say(speaker, text),
    });
    new AiEntrance(this, ai, this.run.wave, this.chatter.opening);
    music.play(this, 'battle');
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
    this.actors.draw(this.battle.enemies.list, this.lag / STEP, ms, this.battle.enemies.landing, this.battle.buddies.list);
    profile.meet(this.battle.enemies.list);
    this.traps.draw(this.battle.traps);
    this.fx.update(ms, this.battle.enemies.list);
    this.chains.update(ms);
    if (!this.over) this.chatter.update(ms, this.battle.enemies.list);
    this.hud.ai.update(ms);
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
    this.chatter.onEvent(event);
    this.hud.ai.onEvent(event);
    if (event.type === 'alarm') this.room.warn(event.door);
    if (event.type === 'serverHit') this.server.hurt(this.run.health / this.run.maxHealth);
    if (event.type === 'serverHeal') this.server.heal(this.run.health / this.run.maxHealth, event.amount);
  }

  // ── Endings ─────────────────────────────────────────────────────────────────
  #finish() {
    this.over = true;
    if (this.run.lost) {
      runSave.clear();
      this.server.destroyed();
      this.fx.serverDown(SERVER_MID, SERVER_MID);
    }
    this.time.delayedCall(FX.endDelayMs, () => {
      if (!this.run.lost && this.run.isLastWave) this.#win();
      else this.menu = new Overlay(this, this.#results());
    });
  }

  #win() {
    const { run } = this;
    profile.waveCleared(run);
    runSave.clear();
    this.scene.start('VictoryScene', {
      kills: run.kills, bestChain: run.bestChain, newBest: run.newBestChain, health: run.health, maxHealth: run.maxHealth,
      tokens: run.tokens, owned: profile.tokens, ranks: run.ranks, quote: quote(this.ai, fresh.pick(this.ai.closings, this.rng)),
    });
  }

  #results() {
    const { run, battle } = this;
    if (run.lost) profile.record(run);
    else profile.waveCleared(run);
    const { ai } = waves[run.wave - 1], face = mood => faceTexture(this, ai, mood);
    const tokens = `Tokens earned: ${run.tokens} (you have ${profile.tokens})`;
    const again = (text, main) => ({ text, main, onTap: () => this.scene.start('TrapScene', {}) });
    const tune = { text: 'Fine-Tuning: spend tokens', main: true, onTap: () => this.scene.start('FineTuningScene') };
    if (run.lost) return {
      title: 'SERVER DESTROYED', color: COLOR.bad, face: face('gloat'), notes: [quote(this.ai, this.ai.gloat)],
      lines: [`You reached wave ${run.wave}`, `Robots destroyed: ${run.kills}`, `Longest chain: ${run.bestChain}`, tokens],
      buttons: [tune, again('Try again from wave 1')],
    };
    const parting = quote(this.ai, fresh.pick(this.ai.closings, this.rng));
    const before = run.health, title = `WAVE ${run.wave} CLEARED`, unused = run.traps.filter(isPlaced).length, repaired = run.advance();
    runSave.store(run, 'PromptScene');
    const scene = `afterWave${run.wave - 1}` in story.scenes ? `afterWave${run.wave - 1}` : null;
    const upgrade = { scene: 'PromptScene', data: { run } };
    const next = story[waves[run.wave - 1].ai].name;
    return {
      title, face: face('hurt'),
      lines: [`Robots destroyed: ${battle.kills}`, `Longest chain: ${battle.bestChain}`,
        `Server health: ${before}${repaired ? ` + ${repaired} repaired` : ''}`,
        `Skill points: +${RUN.pointsPerWave}   Tokens: +${RUN.tokensPerWave}`,
        ...(unused ? [`Unused traps back in your tray: ${unused}`] : [])],
      notes: [parting, quote(story.partner, story.partner.nextWave.replace('{wave}', run.wave).replace('{ai}', next))],
      buttons: [{ text: scene ? 'Continue' : 'Upgrade Punchbot', main: true, onTap: () => {
        if (scene) this.scene.start('StoryScene', { title: 'INCOMING MESSAGE', lines: scene, button: 'Upgrade Punchbot', next: upgrade });
        else this.scene.start(upgrade.scene, upgrade.data);
      } }],
    };
  }

  // ── Pause ───────────────────────────────────────────────────────────────────
  togglePause() { if (this.menu) this.resume(); else this.pause(); }

  pause() {
    if (this.menu || this.over) return;
    this.controls.release();
    music.setQuiet(true);
    this.tweens.pauseAll();
    this.menu = new Overlay(this, {
      title: 'PAUSED',
      buttons: [{ text: 'Resume', main: true, onTap: () => this.resume() }, [{ text: 'How to Play', onTap: () => this.#read('HowToScene') }, { text: 'Robots', onTap: () => this.#read('GuideScene') }], ...settingsRows(this, this.settings, () => this.#pickMusic()),
        { text: 'Quit: this wave starts over', onTap: () => this.scene.start('TitleScene') }],
    });
  }

  #pickMusic() {
    const show = menu => { this.menu?.destroy(); this.menu = menu; };
    musicMenu(this, this.settings, show, () => { show(null); this.pause(); });
  }

  // The wave and its pause menu wait underneath.
  #read(screen) {
    this.scene.launch(screen, { over: 'WaveScene' });
    this.scene.pause();
  }

  resume() {
    if (!this.menu || this.over) return;
    this.menu.destroy();
    this.menu = null;
    music.setQuiet(false);
    this.tweens.resumeAll();
  }
}

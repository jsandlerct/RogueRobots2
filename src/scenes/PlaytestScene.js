// The sprint 2 sandbox: connects the systems and adds buttons for trying the punch.
import Phaser from 'phaser';
import { STEP, MAX_FRAME_MS, PLAYTEST } from '../data/constants.js';
import layouts from '../data/layouts.json';
import enemyTypes from '../data/enemies.json';
import stats from '../data/stats.json';
import FlowField from '../core/FlowField.js';
import Physics from '../core/Physics.js';
import Rng from '../core/Rng.js';
import { loadSettings } from '../core/Settings.js';
import Punchbot from '../entities/Punchbot.js';
import EnemySystem from '../systems/EnemySystem.js';
import PunchSystem from '../systems/PunchSystem.js';
import CrowdSpawner from '../systems/CrowdSpawner.js';
import ActorView from '../systems/ActorView.js';
import RoomView from '../systems/RoomView.js';
import ImpactFx from '../systems/ImpactFx.js';
import AudioSystem from '../systems/AudioSystem.js';
import InputSystem from '../systems/InputSystem.js';
import ChainCounter from '../ui/ChainCounter.js';
import PlaytestPanel from '../ui/PlaytestPanel.js';

const LAYOUT_IDS = Object.keys(layouts);

export default class PlaytestScene extends Phaser.Scene {
  constructor() { super('PlaytestScene'); }

  init(data) {
    this.layout = data.layout ?? 0;
    this.squads = data.squads ?? true;
    this.ranks = data.ranks;
    this.score = data.score ?? { kills: 0, best: 0 };
  }

  create() {
    this.settings = loadSettings();
    this.field = new FlowField(layouts[LAYOUT_IDS[this.layout]].rows);
    this.physics2 = new Physics(this.field, e => this.#onEvent(e));
    this.rng = new Rng(Date.now());
    this.bot = new Punchbot(stats);
    if (this.ranks) this.bot.ranks = this.ranks;
    this.enemies = new EnemySystem(this.field, this.physics2, this.rng, enemyTypes);
    this.spawner = new CrowdSpawner(this.field, this.enemies, this.rng);

    new RoomView(this, this.field);
    this.actors = new ActorView(this, this.bot);
    this.fx = new ImpactFx(this, this.actors, new AudioSystem(this, this.settings), this.settings);
    this.punches = new PunchSystem(this.bot, this.enemies, this.physics2, hit => this.fx.onPunch(hit));
    this.controls = new InputSystem(this);
    this.chains = new ChainCounter(this);
    this.panel = new PlaytestPanel(this, layouts[LAYOUT_IDS[this.layout]].name);
    this.input.keyboard.on('keydown-SPACE', () => this.dropCrowd());
    this.lag = 0;
    this.dropCrowd();
  }

  update(_, delta) {
    const ms = Math.min(delta, MAX_FRAME_MS);
    let simMs = ms;
    if (this.fx.freezeMs > 0) {                    // hit stop holds the simulation, not the effects
      const held = Math.min(ms, this.fx.freezeMs);
      this.fx.freezeMs -= held;
      simMs -= held;
    }
    this.lag += simMs / 1000;
    while (this.lag >= STEP && this.fx.freezeMs <= 0) {
      this.lag -= STEP;
      this.#step();
    }
    this.lag = Math.min(this.lag, STEP);
    this.actors.draw(this.enemies.list, this.lag / STEP, ms);
    this.fx.update(ms, this.enemies.list);
    this.chains.update(ms);
    this.controls.draw();
  }

  #step() {
    this.bot.step(this.controls.vector(), this.physics2, STEP);
    this.punches.step(STEP);
    this.enemies.step(STEP);
    if (this.squads) this.spawner.step(STEP);
  }

  #onEvent(event) {
    this.fx.onEvent(event);
    if (event.chain) this.chains.show(event.chain);
    if (event.type === 'kill') this.score.kills++;
    this.score.best = Math.max(this.score.best, event.chain?.size ?? 0);
    this.panel.showScore(this.score);
  }

  dropCrowd() {
    for (const e of this.spawner.crowd(this.bot, PLAYTEST.crowdSize)) this.actors.dropIn(e);
  }

  nextLayout() {
    this.scene.restart({
      layout: (this.layout + 1) % LAYOUT_IDS.length, squads: this.squads, ranks: this.bot.ranks, score: this.score,
    });
  }
}

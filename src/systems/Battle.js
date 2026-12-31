// One wave being fought, without any drawing, so tests can play it too.
import FlowField from '../core/FlowField.js';
import Physics from '../core/Physics.js';
import WaveDirector from '../core/WaveDirector.js';
import Punchbot from '../entities/Punchbot.js';
import BuddySystem from './BuddySystem.js';
import EnemySystem from './EnemySystem.js';
import PunchSystem from './PunchSystem.js';
import TrapSystem from './TrapSystem.js';
import { RUN, WAVE } from '../data/constants.js';

export default class Battle {
  // data holds the parsed layouts, enemies, stats, waves and traps files. onEvent receives everything
  // Physics reports, plus 'punch', 'serverHit', 'serverHeal', 'buddyLeft', 'blast', 'alarm' and what TrapSystem does.
  constructor(run, data, rng, onEvent = () => {}) {
    const wave = data.waves[run.wave - 1];
    this.run = run;
    this.emit = onEvent;
    this.kills = 0;
    this.healClock = 0;
    this.bestChain = 0;
    this.field = new FlowField(data.layouts[run.layout].rows);
    this.physics = new Physics(this.field, e => this.#onPhysics(e));
    this.enemies = new EnemySystem(this.field, this.physics, rng, data.enemies, {
      healthScale: 1 + WAVE.healthPerWave * (run.wave - 1),
      onAttack: enemy => this.#onAttack(enemy),
      emit: event => this.emit(event),
    });
    this.bot = new Punchbot(data.stats);
    this.bot.ranks = run.ranks;
    this.punches = new PunchSystem(this.bot, this.enemies, this.physics, hit => this.emit({ type: 'punch', ...hit }));
    this.buddies = new BuddySystem({
      player: this.bot, stats: data.stats, enemies: this.enemies, physics: this.physics, field: this.field, emit: this.emit,
    });
    this.traps = new TrapSystem({
      run, buddies: this.buddies, rng, field: this.field, physics: this.physics, enemies: this.enemies, types: data.traps.types, stats: data.stats, emit: this.emit,
    });
    const doors = this.field.doors.filter(d => wave.doors.includes(d.id));
    this.director = new WaveDirector({ ...wave, doors }, rng);
  }

  get enemiesLeft() { return this.director.waiting + this.enemies.count; }
  get cleared() { return !this.run.lost && this.enemiesLeft === 0; }

  step(input, dt) {
    this.bot.step(input, this.physics, dt);
    this.punches.step(dt);
    this.buddies.step(dt);
    this.traps.step(dt);
    this.enemies.step(dt);
    this.director.step(dt, (type, door) => this.enemies.spawnAtDoor(type, door), (door, last) => this.emit({ type: 'alarm', door, last }));
    this.#heal(dt);
  }

  // Stops once the last robot has come in, so that sparing one robot never pays.
  #heal(dt) {
    const { run } = this;
    if (!run.regen || run.lost || run.health >= run.maxHealth || !this.director.waiting) { this.healClock = 0; return; }
    this.healClock += dt;
    if (this.healClock < RUN.regenEvery) return;
    this.healClock -= RUN.regenEvery;
    run.heal(run.regen);
    this.emit({ type: 'serverHeal', amount: run.regen });
  }

  #onAttack(enemy) {
    this.run.hurtServer(enemy.stats.dmg);
    this.emit({ type: 'serverHit', enemy, damage: enemy.stats.dmg });
  }

  #onPhysics(event) {
    if (event.type === 'kill') { this.kills++; this.run.kills++; this.traps.onKill(event.body); }
    this.emit(event);
    if (event.type === 'explode' && event.body.stats?.blast) {
      this.emit({ type: 'blast', body: event.body, radius: event.body.stats.blast.radius });
      this.enemies.blast(event.body, event.body.stats.blast);
    }
    this.bestChain = Math.max(this.bestChain, event.chain?.size ?? 0);
    this.run.bestChain = Math.max(this.run.bestChain, this.bestChain);
  }
}

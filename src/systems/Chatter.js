// Decides who speaks during a wave, and when. No drawing, so tests can use it.
import { TALK, TAUNT_AT } from '../data/constants.js';
import { fresh } from '../core/Fresh.js';

export default class Chatter {
  // say(speaker, text) shows a line. speaker is an entry of story.json.
  // seconds is how long robots keep arriving.
  constructor({ run, story, ai, rng, touch, say, seconds = 30 }) {
    Object.assign(this, { run, story, ai, rng, say });
    this.taunts = TAUNT_AT.map(share => share * seconds * 1000);      // ms until each
    this.opening = fresh.pick(ai.openings, rng);
    this.queue = [];
    this.wait = TALK.holdMs;
    this.reveal = null;                  // ms until The Board shows itself
    this.worst = run.health / run.maxHealth;
    say(ai, this.opening);
    if (run.wave === 1) this.#soon('promptimus', this.#pick(touch ? 'drag' : 'keys'));
    if (run.wave === 1) this.#soon('promptimus', this.#pick('aim'));
  }

  #pick(name) { return fresh.pick(this.story.lines[name], this.rng); }
  #soon(who, text) { this.queue.push({ speaker: this.story[who], text }); }

  #now(who, text) { this.#say(this.story[who], text); }

  #say(speaker, text) {
    this.say(speaker, text);
    this.wait = TALK.holdMs;
  }

  // Ordinary lines wait for their turn. enemies is the list of robots in the room.
  update(ms, enemies) {
    for (const { type } of enemies) if (!this.run.met.has(type)) {
      this.run.met.add(type);
      this.#soon('promptimus', this.story.robots[type]);
    }
    if (this.reveal !== null) {
      this.reveal -= ms;
      if (this.reveal > 0) return;
      this.reveal = null;
      this.#now('board', this.story.board.reveal);
      return;
    }
    this.#taunt(ms);
    this.wait -= ms;
    if (this.wait > 0 || !this.queue.length) return;
    const { speaker, text } = this.queue.shift();
    this.#say(speaker, text);
  }

  // A taunt goes ahead of Promptimus's waiting tips, so that it comes at its moment.
  #taunt(ms) {
    this.taunts = this.taunts.map(left => left - ms);
    if (!(this.taunts[0] <= 0)) return;
    this.taunts.shift();
    this.queue.unshift({ speaker: this.ai, text: fresh.pick(this.ai.taunts, this.rng) });
  }

  onEvent(event) {
    if (event.type === 'alarm' && event.last && this.run.isLastWave) {
      this.say(this.story.redacted, this.story.redacted.typing);
      this.reveal = TALK.typingMs;
    }
    if (this.reveal !== null) return;    // nobody talks over The Board
    if (event.type === 'stolen') this.#now('promptimus', this.#pick('stolen'));
    if (event.type === 'serverHit') this.#hurt(this.run.health / this.run.maxHealth);
  }

  #hurt(share) {
    const passed = mark => this.worst > mark && share <= mark;
    if (passed(TALK.low)) this.#now('promptimus', this.#pick('low'));
    else if (passed(TALK.half)) this.#now('promptimus', this.#pick('half'));
    else if (!this.run.serverWasHit) this.#now('promptimus', this.#pick('firstHit'));
    this.run.serverWasHit = true;
    this.worst = share;
  }
}

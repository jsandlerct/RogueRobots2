// Before a wave: each empty trap slot offers three traps, and the player sends for one.
import Phaser from 'phaser';
import { CANVAS_W, COLOR, MIN_TEXT } from '../data/constants.js';
import layouts from '../data/layouts.json';
import stats from '../data/stats.json';
import waves from '../data/waves.json';
import traps from '../data/traps.json';
import Rng from '../core/Rng.js';
import RunState from '../core/RunState.js';
import { statValue } from '../core/Stats.js';
import { describeTrap, drawOffer, emptySlots, fillLine, trapAction, trapEffect } from '../core/Traps.js';
import Button, { label } from '../ui/Button.js';
import Composer from '../ui/Composer.js';
import PromptCard from '../ui/PromptCard.js';
import StatsPanel from '../ui/StatsPanel.js';
import Promptimus from '../ui/Promptimus.js';

const PAD = 20, GAP = 8, CARD_H = 82;
const CARDS_Y = 324, COMPOSER_Y = 602, COMPOSER_H = 236, BUTTONS_Y = 850, BUTTON_H = 66;

export default class TrapScene extends Phaser.Scene {
  constructor() { super('TrapScene'); }

  // Without a run, a new one starts here.
  init({ run }) {
    this.rng = new Rng(Date.now());
    this.run = run ?? new RunState(Object.keys(layouts), waves.length, this.rng);
  }

  create() {
    if (emptySlots(this.run, stats) <= 0) { this.#place(); return; }
    this.panel = new StatsPanel(this, this.run, stats);
    this.promptimus = new Promptimus(this, this.panel.bottom + 48, this.rng.pick(traps.replies.offer));
    this.cards = [0, 1, 2].map(i => new PromptCard(this,
      { x: PAD, y: CARDS_Y + i * (CARD_H + GAP), w: CANVAS_W - PAD * 2, h: CARD_H }, c => this.select(c)));
    this.composer = new Composer(this, COMPOSER_Y, COMPOSER_H);
    this.sendButton = new Button(this, PAD, BUTTONS_Y, CANVAS_W - PAD * 2, BUTTON_H, 'Send', () => this.send());
    label(this, CANVAS_W / 2, 938, 'Promptimus can make mistakes. Check important punches.', MIN_TEXT, COLOR.dim).setOrigin(0.5);
    this.input.keyboard.on('keydown-ENTER', e => { if (!e.repeat) this.send(); });
    this.input.keyboard.on('keydown', e => { const card = this.cards[Number(e.key) - 1]; if (card) this.select(card); });
    this.#offer();
  }

  update(_, delta) { this.composer?.update(delta); }

  #effect(id) { return trapEffect(traps.types[id], stats, this.run.ranks.trapPower); }

  #offer() {
    this.offers = drawOffer(traps, this.rng);
    this.selected = null;
    const slot = this.run.traps.length + 1, slots = statValue(stats.trapCapacity, this.run.ranks.trapCapacity);
    this.composer.clear(`Trap slot ${slot} of ${slots}. Tap a trap to read its prompt.`);
    this.#refresh();
  }

  #refresh() {
    this.cards.forEach((card, i) => {
      const prompt = this.offers[i];
      card.show(prompt, { title: traps.types[prompt.trap].name, sub: trapAction(traps.prompts, prompt.trap, this.#effect(prompt.trap)), selected: card === this.selected });
    });
    this.sendButton.box.setAlpha(this.selected ? 1 : 0.4);
    this.sendButton.text.setAlpha(this.selected ? 1 : 0.4);
  }

  select(card) {
    if (this.selected === card) { this.composer.finish(); return; }
    this.selected = card;
    const effect = this.#effect(card.prompt.trap);
    const lines = Object.fromEntries(Object.entries(card.prompt.lines).map(([k, line]) => [k, fillLine(line, effect)]));
    this.composer.show({ lines }, { gain: describeTrap(effect), loss: '', cost: 'Fills 1 slot' });
    this.#refresh();
  }

  send() {
    if (!this.selected) return;
    this.run.traps.push({ type: this.selected.prompt.trap, x: null, y: null });
    this.promptimus.say(this.rng.pick(traps.replies.picked));
    if (emptySlots(this.run, stats) > 0) this.#offer();
    else this.#place();
  }

  #place() { this.scene.start('PlacementScene', { run: this.run }); }
}

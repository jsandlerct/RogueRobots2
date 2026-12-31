// Before a wave: each empty trap slot offers three traps, and the player sends for one.
import Phaser from 'phaser';
import { CANVAS_W, COLOR, MIN_TEXT } from '../data/constants.js';
import layouts from '../data/layouts.json';
import stats from '../data/stats.json';
import waves from '../data/waves.json';
import traps from '../data/traps.json';
import { fresh } from '../core/Fresh.js';
import Rng from '../core/Rng.js';
import RunState from '../core/RunState.js';
import { describeTrap, drawOffer, emptySlots, fillLine, slotCount, trapAction, trapEffect } from '../core/Traps.js';
import { profile, runSave } from '../systems/profile.js';
import { music } from '../systems/music.js';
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
    this.run = run ?? profile.applyTo(new RunState(Object.keys(layouts), waves.length, this.rng));
    this.rerolls = this.run.rerolls;
  }

  create() {
    music.play(this, 'title');
    runSave.store(this.run, 'TrapScene');
    if (emptySlots(this.run, stats) <= 0) { this.#place(); return; }
    this.full = false;
    this.panel = new StatsPanel(this, this.run, stats);
    this.promptimus = new Promptimus(this, this.panel.bottom + 48, traps.replies.offer, this.rng);
    this.cards = [0, 1, 2].map(i => new PromptCard(this,
      { x: PAD, y: CARDS_Y + i * (CARD_H + GAP), w: CANVAS_W - PAD * 2, h: CARD_H }, c => this.select(c)));
    this.composer = new Composer(this, COMPOSER_Y, COMPOSER_H);
    const side = this.rerolls ? 270 : 0;
    this.sendButton = new Button(this, PAD, BUTTONS_Y, CANVAS_W - PAD * 2 - side, BUTTON_H, 'Send', () => this.send());
    if (side) this.again = new Button(this, CANVAS_W - PAD - side + GAP, BUTTONS_Y, side - GAP, BUTTON_H, `Regenerate (${this.rerolls})`, () => this.regenerate());
    label(this, CANVAS_W / 2, 938, 'Promptimus can make mistakes. Check important punches.', MIN_TEXT, COLOR.dim).setOrigin(0.5);
    this.input.keyboard.on('keydown-ENTER', e => { if (!e.repeat) this.send(); });
    this.input.keyboard.on('keydown', e => { const card = this.cards[Number(e.key) - 1]; if (card) this.select(card); });
    this.#offer();
  }

  update(_, delta) { this.composer?.update(delta); }

  #effect(id) { return trapEffect(traps.types[id], stats, this.run.ranks.trapPower); }

  // Shows that the permanent upgrades reached this run.
  #headStart() {
    const list = this.run.wave === 1 ? profile.headStart : [];
    return list.length ? `\n\nFine-Tuning active: ${list.join(', ')}.` : '';
  }

  #offer() {
    this.offers = drawOffer(traps, this.rng, fresh, this.run.unlocked);
    this.selected = null;
    const slot = this.run.traps.length + 1, slots = slotCount(this.run, stats);
    this.composer.clear(`Trap slot ${slot} of ${slots}. Tap a trap to read its prompt.${this.#headStart()}`);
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
    if (this.full) { this.#place(); return; }
    if (!this.selected) return;
    const type = this.selected.prompt.trap;
    this.run.traps.push({ type, x: null, y: null });
    runSave.store(this.run, 'TrapScene');
    this.promptimus.say(traps.replies.picked, traps.replies.traps[type]);
    if (emptySlots(this.run, stats) > 0) this.#offer();
    else this.#showFull();
  }

  // Swaps this slot's three traps for new ones. From the Regenerate Response upgrade.
  regenerate() {
    if (this.full || !this.rerolls) return;
    this.rerolls--;
    this.again.setText(`Regenerate (${this.rerolls})`);
    if (!this.rerolls) [this.again.box, this.again.text].forEach(p => p.setAlpha(0.4));
    this.promptimus.say(traps.replies.again);
    this.#offer();
  }

  // Stays on screen after the last pick, so that its reply can be read.
  #showFull() {
    this.full = true;
    this.selected = null;
    this.cards.forEach(card => card.setVisible(false));
    const names = this.run.traps.map(t => traps.types[t.type].name).join(', ');
    this.composer.clear(`Every slot is full: ${names}.`);
    this.sendButton.setText('Place the traps');
  }

  #place() { this.scene.start('PlacementScene', { run: this.run }); }
}

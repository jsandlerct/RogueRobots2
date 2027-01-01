// Between waves: spend skill points by sending prompts to Promptimus.
import Phaser from 'phaser';
import { CANVAS_W, COLOR, MIN_TEXT, UPGRADE, VAGUE } from '../data/constants.js';
import stats from '../data/stats.json';
import { prompts, replies } from '../data/prompts.json';
import { fresh } from '../core/Fresh.js';
import Rng from '../core/Rng.js';
import { describeRange } from '../core/Stats.js';
import { drawJailbreak, drawNormal, obstacle, send, mustSpend } from '../core/Upgrades.js';
import { loadSettings } from '../core/Settings.js';
import AudioSystem from '../systems/AudioSystem.js';
import { runSave } from '../systems/profile.js';
import { music } from '../systems/music.js';
import Button, { label } from '../ui/Button.js';
import Composer from '../ui/Composer.js';
import MenuButton from '../ui/MenuButton.js';
import PromptCard from '../ui/PromptCard.js';
import Promptimus from '../ui/Promptimus.js';
import StatsPanel from '../ui/StatsPanel.js';

const PAD = 20, GAP = 8, CARD_H = 82;
const CARD_W = (CANVAS_W - PAD * 2 - GAP) / 2;
const CARDS_Y = 324, COMPOSER_Y = 602, COMPOSER_H = 236, BUTTONS_Y = 850, BUTTON_H = 66;
const percent = share => `${Math.round(share * 100)}%`;
const ODDS = `${percent(1 - VAGUE.bonus - VAGUE.misread)} as asked, ${percent(VAGUE.bonus)} +2, ${percent(VAGUE.misread)} wrong stat`;

export default class PromptScene extends Phaser.Scene {
  constructor() { super('PromptScene'); }

  init({ run }) {
    this.run = run;
    this.rng = new Rng(Date.now());
  }

  create() {
    music.play(this, 'title');
    runSave.store(this.run, 'PromptScene');
    this.panel = new StatsPanel(this, this.run, stats);
    new MenuButton(this);
    this.promptimus = new Promptimus(this, this.panel.bottom + 48, replies.hello, this.rng);
    const offers = Object.keys(stats).map(stat => drawNormal(prompts, stat, this.rng, fresh));
    const extra = drawJailbreak(prompts, stats, this.run, this.rng, fresh);
    if (extra) offers.push(extra);
    this.cards = offers.map((prompt, i) => {
      const at = { x: PAD + (i % 2) * (CARD_W + GAP), y: CARDS_Y + Math.floor(i / 2) * (CARD_H + GAP), w: CARD_W, h: CARD_H };
      const card = new PromptCard(this, at, c => this.select(c));
      card.prompt = prompt;
      return card;
    });
    this.composer = new Composer(this, COMPOSER_Y, COMPOSER_H);
    this.sendButton = new Button(this, PAD, BUTTONS_Y, 220, BUTTON_H, 'Send', () => this.send());
    this.nextButton = new Button(this, PAD + 220 + GAP, BUTTONS_Y, CANVAS_W - PAD * 2 - 220 - GAP, BUTTON_H, '',
      () => this.next());
    label(this, CANVAS_W / 2, 938, 'Promptimus can make mistakes. Check important punches.', MIN_TEXT, COLOR.dim).setOrigin(0.5);
    this.audio = new AudioSystem(this, loadSettings());
    this.selected = null;
    this.input.keyboard.on('keydown-ENTER', e => { if (!e.repeat) this.send(); });
    this.input.keyboard.on('keydown', e => { const card = this.cards[Number(e.key) - 1]; if (card) this.select(card); });
    this.refresh();
  }

  update(_, delta) { this.composer.update(delta); }

  // Tapping the chosen card again finishes the typing.
  select(card) {
    if (!card.prompt) return;
    if (this.selected === card) { this.composer.finish(); return; }
    const blocked = obstacle(this.run, stats, card.prompt);
    if (blocked && blocked !== 'points') return;
    this.selected = card;
    this.composer.show(card.prompt, this.#strip(card.prompt));
    this.refresh();
  }

  next() {
    if (mustSpend(this.run, stats)) this.promptimus.say(replies.unspent);
    else this.scene.start('TrapScene', { run: this.run });
  }

  send() {
    const card = this.selected;
    if (!card) return;
    const { style, stat, effect } = card.prompt, result = send(this.run, stats, card.prompt, this.rng);
    if (!result) { this.promptimus.say(replies.noPoints); return; }
    runSave.store(this.run, 'PromptScene');
    const asked = result.outcome === 'worked';
    this.promptimus.say(asked ? replies[style] : replies[result.outcome], asked ? replies.stats[stat] : undefined);
    if (style === 'jailbreak') { card.prompt = null; card.setVisible(false); }
    else card.prompt = drawNormal(prompts, stat, this.rng, fresh);
    this.selected = null;
    this.refresh();
    this.#announce(stat, effect, result);
  }

  // Says plainly what a prompt did, above all when a vague one did not do what was asked.
  #announce(stat, wanted, { outcome, effect }) {
    const gained = Object.keys(effect).find(id => effect[id] > 0), rank = this.run.ranks[gained];
    const change = `${stats[gained].name} ${rank - effect[gained]} > ${rank}`;
    const lost = Object.keys(effect).filter(id => effect[id] < 0).map(id => `, ${stats[id].name} ${effect[id]}`).join('');
    const [title, line, color, sound] = {
      worked: ['IT WORKED', `${change}${lost}.`, COLOR.good, 'clang'],
      bonus: ['LUCKY GUESS: +2!', `${change}. You asked for +${wanted[stat]}.`, COLOR.accent, 'explosion'],
      misread: ['MISUNDERSTOOD', `You asked for ${stats[stat].name}. You got ${change}.`, COLOR.bad, 'crash'],
    }[outcome];
    this.composer.result(title, line, color);
    this.panel.show(effect, { done: true });
    this.audio.play(sound, 0.5);
  }

  refresh() {
    for (const card of this.cards) if (card.prompt) {
      const { stat, effect } = card.prompt, info = stats[stat], rank = this.run.ranks[stat];
      const blocked = obstacle(this.run, stats, card.prompt);
      const reason = { max: 'Highest rank', floor: 'Nothing left to trade' }[blocked];
      const title = blocked === 'max' ? info.name : `${info.name} ${rank} > ${rank + effect[stat]}`;
      card.show(card.prompt, { title, blocked, reason, selected: card === this.selected });
    }
    this.panel.show(this.selected?.prompt.effect, { unsure: this.selected?.prompt.style === 'vague' });
    const { points } = this.run, held = mustSpend(this.run, stats);
    this.nextButton.setText(held ? `Spend ${points} more ${points === 1 ? 'point' : 'points'} first` : 'Next: traps');
    [this.nextButton.box, this.nextButton.text].forEach(p => p.setAlpha(held ? 0.4 : 1));
    this.sendButton.box.setAlpha(this.selected ? 1 : 0.4);
    this.sendButton.text.setAlpha(this.selected ? 1 : 0.4);
  }

  // The plain numbers under a prompt: now, after, and the cost.
  #strip({ effect, style }) {
    const line = up => Object.entries(effect).filter(([, by]) => by > 0 === up).map(([id, by]) => {
      const rank = this.run.ranks[id];
      return `${stats[id].name}: ${describeRange(stats[id], rank, rank + by)}`;
    }).join('');
    return { gain: line(true), loss: line(false), cost: `Cost ${UPGRADE.cost} pt`, odds: style === 'vague' ? ODDS : undefined };
  }
}

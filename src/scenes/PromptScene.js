// Between waves: spend skill points by sending prompts to Promptimus.
import Phaser from 'phaser';
import { CANVAS_W, COLOR, MIN_TEXT, UPGRADE } from '../data/constants.js';
import stats from '../data/stats.json';
import { prompts, replies } from '../data/prompts.json';
import Rng from '../core/Rng.js';
import { describeRange } from '../core/Stats.js';
import { drawJailbreak, drawNormal, obstacle, send } from '../core/Upgrades.js';
import Button, { label } from '../ui/Button.js';
import Composer from '../ui/Composer.js';
import PromptCard from '../ui/PromptCard.js';
import StatsPanel from '../ui/StatsPanel.js';

const PAD = 20, GAP = 8, CARD_H = 82;
const CARD_W = (CANVAS_W - PAD * 2 - GAP) / 2;
const CARDS_Y = 324, COMPOSER_Y = 602, COMPOSER_H = 236, BUTTONS_Y = 850, BUTTON_H = 66;

export default class PromptScene extends Phaser.Scene {
  constructor() { super('PromptScene'); }

  init({ run }) {
    this.run = run;
    this.rng = new Rng(Date.now());
  }

  create() {
    this.panel = new StatsPanel(this, this.run, stats);
    this.#chat();
    const offers = Object.keys(stats).map(stat => drawNormal(prompts, stat, this.rng));
    const extra = drawJailbreak(prompts, stats, this.run, this.rng);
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
      () => this.scene.start('WaveScene', { run: this.run }));
    label(this, CANVAS_W / 2, 938, 'Promptimus can make mistakes. Check important punches.', MIN_TEXT, COLOR.dim).setOrigin(0.5);
    this.selected = null;
    this.input.keyboard.on('keydown-ENTER', e => { if (!e.repeat) this.send(); });
    this.input.keyboard.on('keydown', e => { const card = this.cards[Number(e.key) - 1]; if (card) this.select(card); });
    this.refresh();
  }

  update(_, delta) { this.composer.update(delta); }

  #chat() {
    const y = this.panel.bottom + 48;
    this.add.circle(PAD + 30, y, 28, COLOR.button).setStrokeStyle(3, COLOR.rackEdge);
    label(this, PAD + 30, y, 'P', 30).setOrigin(0.5).setTint(COLOR.rackEdge);
    this.reply = label(this, PAD + 76, y, this.rng.pick(replies.hello), 24).setOrigin(0, 0.5).setAlign('left')
      .setWordWrapWidth(CANVAS_W - PAD * 2 - 80);
  }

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

  send() {
    const card = this.selected;
    if (!card) return;
    if (!send(this.run, stats, card.prompt)) { this.#say('noPoints'); return; }
    const { style, stat, id } = card.prompt;
    this.#say(style);
    if (style === 'jailbreak') { card.prompt = null; card.setVisible(false); }
    else card.prompt = drawNormal(prompts, stat, this.rng, id);
    this.selected = null;
    this.composer.clear(this.run.points ? undefined : 'No points left. Start the wave when you are ready.');
    this.refresh();
  }

  refresh() {
    for (const card of this.cards) if (card.prompt) {
      const { stat, effect } = card.prompt, info = stats[stat], rank = this.run.ranks[stat];
      const blocked = obstacle(this.run, stats, card.prompt);
      const reason = { locked: info.locked, max: 'Highest rank', floor: 'Nothing left to trade' }[blocked];
      const title = blocked === 'locked' || blocked === 'max' ? info.name : `${info.name} ${rank} > ${rank + effect[stat]}`;
      card.show(card.prompt, { title, blocked, reason, selected: card === this.selected });
    }
    this.panel.show(this.selected?.prompt.effect);
    const { points, wave } = this.run;
    this.nextButton.setText(points ? `Start wave ${wave} (save ${points} ${points === 1 ? 'point' : 'points'})` : `Start wave ${wave}`);
    this.sendButton.box.setAlpha(this.selected ? 1 : 0.4);
    this.sendButton.text.setAlpha(this.selected ? 1 : 0.4);
  }

  // The plain numbers under a prompt: now, after, and the cost.
  #strip({ effect }) {
    const line = up => Object.entries(effect).filter(([, by]) => by > 0 === up).map(([id, by]) => {
      const rank = this.run.ranks[id];
      return `${stats[id].name}: ${describeRange(stats[id], rank, rank + by)}`;
    }).join('');
    return { gain: line(true), loss: line(false), cost: `Cost ${UPGRADE.cost} pt` };
  }

  #say(kind) { this.reply.setText(this.rng.pick(replies[kind])); }
}

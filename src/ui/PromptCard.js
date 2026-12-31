// One tappable upgrade on the chat screen.
import { COLOR, MIN_TEXT } from '../data/constants.js';
import { label } from './Button.js';

const STYLE_NAME = { clear: 'CLEAR prompt', vague: 'Vague prompt: a gamble', jailbreak: 'Jailbreak' };

export default class PromptCard {
  constructor(scene, { x, y, w, h }, onTap) {
    this.box = scene.add.rectangle(x + w / 2, y + h / 2, w, h, COLOR.button).setStrokeStyle(2, COLOR.buttonEdge)
      .setInteractive({ useHandCursor: true }).on('pointerdown', () => onTap(this));
    this.title = label(scene, x + 14, y + 12, '', 24);
    this.sub = label(scene, x + 14, y + 46, '', MIN_TEXT, COLOR.dim);
  }

  // blocked is the reason it can't be bought, or null.
  // sub replaces the prompt style under the title.
  show(prompt, { title, sub, blocked, reason, selected }) {
    this.prompt = prompt;
    const risky = prompt.style === 'jailbreak';
    this.title.setText(title).setColor(blocked ? COLOR.dim : risky ? COLOR.bad : COLOR.text);
    this.sub.setText(blocked && reason ? reason : sub ?? STYLE_NAME[prompt.style]);
    this.box.setFillStyle(selected ? COLOR.buttonOn : COLOR.button)
      .setStrokeStyle(selected ? 4 : 2, risky ? COLOR.healthDire : selected ? COLOR.rackEdge : COLOR.buttonEdge);
  }

  setVisible(on) { [this.box, this.title, this.sub].forEach(p => p.setVisible(on)); }
}

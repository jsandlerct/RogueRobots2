// A labeled 0 to 100% slider, the size of a Button. Drag it, or tap anywhere on it.
import { COLOR, DEPTH } from '../data/constants.js';
import { label } from './Button.js';

const EDGE = 26, STEPS = 20;            // 5% each

export default class Slider {
  // onChange(value) runs while dragging, onRelease() when let go.
  constructor(scene, x, y, w, h, { name, value, onChange, onRelease = () => {} }) {
    Object.assign(this, { name, left: x + EDGE, width: w - EDGE * 2 });
    const line = y + h * 0.7;
    this.box = scene.add.rectangle(x + w / 2, y + h / 2, w, h, COLOR.button).setStrokeStyle(2, COLOR.buttonEdge)
      .setInteractive({ useHandCursor: true });
    this.track = scene.add.rectangle(this.left, line, this.width, 8, COLOR.buttonEdge).setOrigin(0, 0.5);
    this.fill = scene.add.rectangle(this.left, line, this.width, 8, COLOR.health).setOrigin(0, 0.5);
    this.knob = scene.add.circle(this.left, line, 13, COLOR.hit);
    this.text = label(scene, x + w / 2, y + h * 0.3, '', 22).setOrigin(0.5);
    this.parts = [this.box, this.track, this.fill, this.knob, this.text];
    this.parts.forEach((part, i) => part.setDepth(DEPTH.hud + i * 0.01).setScrollFactor(0));
    this.#show(value);

    let held = null;                   // the pointer that is dragging
    const drag = p => {
      if (held !== p.id) return;
      const next = Math.round(Math.max(0, Math.min(1, (p.x - this.left) / this.width)) * STEPS) / STEPS;
      if (next === this.value) return;
      this.#show(next);
      onChange(next);
    };
    const end = p => { if (held === p.id) { held = null; onRelease(); } };
    this.box.on('pointerdown', p => { held = p.id; drag(p); });
    const events = [['pointermove', drag], ['pointerup', end], ['pointerupoutside', end]];
    events.forEach(([name, fn]) => scene.input.on(name, fn));
    this.box.once('destroy', () => events.forEach(([name, fn]) => scene.input?.off(name, fn)));
  }

  #show(value) {
    this.value = value;
    this.text.setText(`${this.name}: ${value ? `${Math.round(value * 100)}%` : 'off'}`);
    this.fill.setScale(value, 1);
    this.knob.x = this.left + this.width * value;
  }
}

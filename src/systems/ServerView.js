// The server rack: its lights show how healthy it is, and it flashes when it is hit.
import { TILE_PX as T, COLOR, DEPTH, FX, SERVER_MIN, SERVER_MAX } from '../data/constants.js';
import { label } from '../ui/Button.js';
import { toPx } from './RoomView.js';

const RACK_LIFT = 10;                  // low, so that the row of tiles behind it stays in view
const BLINK_MS = 140;

export const healthColor = share => (share > 0.5 ? COLOR.health : share > 0.25 ? COLOR.healthLow : COLOR.healthDire);

export default class ServerView {
  constructor(scene, share) {
    this.scene = scene;
    this.share = share;
    this.leds = [];
    const a = toPx(SERVER_MIN, SERVER_MIN), size = (SERVER_MAX - SERVER_MIN + 1) * T;
    const depth = DEPTH.actors + a.y + size - 6;
    drawRack(scene.add.graphics().setDepth(depth), a, size);
    for (let row = 0; row < 3; row++) for (let col = 0; col < 10; col++) {
      this.leds.push(scene.add.rectangle(a.x + 15 + col * 10, a.y + size - 47 + row * 14, 6, 4, healthColor(share))
        .setDepth(depth + 1));
    }
    this.flash = scene.add.rectangle(a.x + size / 2, a.y + (size - RACK_LIFT) / 2, size - 4, size + RACK_LIFT - 2, COLOR.healthDire)
      .setDepth(depth + 2).setAlpha(0);
    scene.time.addEvent({ delay: BLINK_MS, loop: true, callback: () => this.#blink() });
  }

  hurt(share) {
    this.share = share;
    this.scene.tweens.killTweensOf(this.flash);
    this.flash.setAlpha(0.6);
    this.scene.tweens.add({ targets: this.flash, alpha: 0, duration: FX.serverFlashMs });
  }

  heal(share, amount) {
    this.share = share;
    const words = label(this.scene, this.flash.x, this.flash.y - 30, `+${amount}`, 26).setTint(COLOR.health).setOrigin(0.5)
      .setStroke('#0d1018', 8).setDepth(DEPTH.fx);
    this.scene.tweens.add({ targets: words, y: '-=40', alpha: 0, delay: 300, duration: 900, onComplete: () => words.destroy() });
  }

  destroyed() {
    this.share = 0;
    this.scene.tweens.killTweensOf(this.flash);
    this.flash.setFillStyle(COLOR.scrim).setAlpha(0.7);
    this.leds.forEach(led => led.setVisible(false));
  }

  #blink() {
    for (const led of this.leds) if (Math.random() < 0.18) {
      led.setFillStyle(Math.random() < 0.6 ? healthColor(this.share) : COLOR.ledOff);
    }
  }
}

// The rack itself, with its top left corner at a. The title and How to Play pictures use it too.
export function drawRack(g, a, size) {
  g.fillStyle(COLOR.shadow, 0.35).fillRect(a.x - 4, a.y + 6, size + 8, size);
  g.fillStyle(COLOR.rack).fillRect(a.x + 2, a.y - RACK_LIFT, size - 4, size + RACK_LIFT - 2);
  g.lineStyle(2, COLOR.rackEdge, 0.9).strokeRect(a.x + 2, a.y - RACK_LIFT, size - 4, size - 48);
  g.lineStyle(2, COLOR.rackEdge, 0.5).strokeRect(a.x + 2, a.y + size - 58, size - 4, 56);
  g.fillStyle(COLOR.rackEdge, 0.12).fillRect(a.x + 14, a.y - RACK_LIFT + 12, size - 28, size - 72);
  g.fillStyle(COLOR.rackEdge, 0.35);
  for (let i = 0; i < 5; i++) g.fillRect(a.x + 26, a.y - RACK_LIFT + 22 + i * 10, size - 52, 3);
}

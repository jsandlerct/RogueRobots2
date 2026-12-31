// One movement vector from the keyboard or a floating touch joystick.
import { STICK, ROOM_Y, PANEL_Y, DEPTH, COLOR } from '../data/constants.js';

export default class InputSystem {
  constructor(scene) {
    this.keys = scene.input.keyboard.addKeys('W,A,S,D,UP,LEFT,DOWN,RIGHT');
    this.stick = null;
    this.art = scene.add.graphics().setDepth(DEPTH.stick).setScrollFactor(0);
    scene.input.on('pointerdown', p => {
      if (!this.stick && p.y > ROOM_Y && p.y < PANEL_Y) this.stick = { id: p.id, x: p.x, y: p.y, dx: 0, dy: 0 };
    });
    scene.input.on('pointermove', p => {
      if (this.stick?.id === p.id) { this.stick.dx = p.x - this.stick.x; this.stick.dy = p.y - this.stick.y; }
    });
    const end = p => { if (this.stick?.id === p.id) this.stick = null; };
    scene.input.on('pointerup', end);
    scene.input.on('pointerupoutside', end);
  }

  // Lets go of everything, so nothing is still held after a pause.
  release() {
    this.stick = null;
    Object.values(this.keys).forEach(key => key.reset());
    this.art.clear();
  }

  vector() {
    const k = this.keys, on = (a, b) => (a.isDown || b.isDown ? 1 : 0);
    let x = on(k.D, k.RIGHT) - on(k.A, k.LEFT);
    let y = on(k.S, k.DOWN) - on(k.W, k.UP);
    if (this.stick) {
      const far = Math.hypot(this.stick.dx, this.stick.dy);
      if (far > STICK.deadPx) {
        const size = Math.min(1, far / STICK.fullPx);
        x = this.stick.dx / far * size;
        y = this.stick.dy / far * size;
      }
    }
    const far = Math.hypot(x, y);
    return far > 1 ? { x: x / far, y: y / far } : { x, y };
  }

  draw() {
    const g = this.art.clear(), s = this.stick;
    if (!s) return;
    const far = Math.hypot(s.dx, s.dy) || 1, reach = Math.min(1, STICK.fullPx / far);
    g.lineStyle(3, COLOR.wallEdge, 0.5).strokeCircle(s.x, s.y, STICK.fullPx);
    g.fillStyle(COLOR.wallEdge, 0.6).fillCircle(s.x + s.dx * reach, s.y + s.dy * reach, 24);
  }
}

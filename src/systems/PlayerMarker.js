// Shows which robot is the player: a white outline that no robot, wall or spark can cover, a ring on the floor and an arrow overhead.
import { COLOR, DEPTH, MARKER, SPRITE } from '../data/constants.js';

const RING_PX = 128;                   // size of the ring texture

export default class PlayerMarker {
  constructor(scene, originY) {
    const cell = SPRITE.cellH + MARKER.outline * 2;
    this.outline = scene.add.sprite(0, 0, 'outline').setOrigin(0.5, (SPRITE.cellH * originY + MARKER.outline) / cell)
      .setTint(COLOR.player).setDepth(DEPTH.fx + 2);
    this.glow = scene.add.ellipse(0, 0, MARKER.ringW, MARKER.ringH, COLOR.playerGlow, 0.28).setDepth(DEPTH.shadow - 0.1);
    this.ring = scene.add.image(0, 0, 'ring').setTint(COLOR.player).setDepth(DEPTH.shadow + 0.1);
    this.intro = scene.add.image(0, 0, 'ring').setTint(COLOR.playerGlow).setDepth(DEPTH.fx + 3);
    this.arrow = scene.add.image(0, 0, 'pointer').setOrigin(0.5, 1).setDepth(DEPTH.fx + 3);
    this.clock = 0;
  }

  // view is the player's { sprite, shadow }, already in place.
  draw({ sprite, shadow }, ms) {
    this.clock += ms;
    const { x, y } = shadow, wave = Math.sin(this.clock / MARKER.pulseMs * Math.PI * 2), size = 1 + wave * 0.06;
    this.outline.setFrame(sprite.frame.name).setPosition(sprite.x, sprite.y).setScale(sprite.scaleX, sprite.scaleY).setFlipX(sprite.flipX);
    this.glow.setPosition(x, y).setScale(size);
    this.ring.setPosition(x, y).setScale(MARKER.ringW / RING_PX * size, MARKER.ringH / RING_PX * size);
    const head = sprite.y - SPRITE.cellH * SPRITE.playerScale * sprite.originY;
    this.arrow.setPosition(x, Math.max(MARKER.minY + this.arrow.height, head - MARKER.arrowGap + wave * MARKER.arrowBob));
    const left = 1 - this.clock / MARKER.introMs;
    this.intro.setVisible(left > 0).setPosition(sprite.x, sprite.y).setAlpha(Math.min(1, (1 - left) * 2))
      .setScale(0.6 + Math.max(0, left) ** 2 * MARKER.introFrom);
  }
}

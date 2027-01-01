// Before a wave: put the traps on the floor. The doors that open next are lit, with the ways
// robots walk from them.
import Phaser from 'phaser';
import { CANVAS_W, COLOR, DEPTH, HUD_H, MIN_TEXT, PANEL_Y, ROOM_X, RUN, ROOM_Y, TILE_PX as T, TRAP } from '../data/constants.js';
import layouts from '../data/layouts.json';
import stats from '../data/stats.json';
import waves from '../data/waves.json';
import traps from '../data/traps.json';
import FlowField from '../core/FlowField.js';
import { canPlace, crossTiles, isPlaced, nearestPlace, trapAction, trapEffect } from '../core/Traps.js';
import { runSave } from '../systems/profile.js';
import RoomView, { toPx } from '../systems/RoomView.js';
import ServerView from '../systems/ServerView.js';
import Button, { label } from '../ui/Button.js';
import MenuButton, { SAVED } from '../ui/MenuButton.js';
import TrapIcon from '../ui/TrapIcon.js';

const PAD = 20, SLOT = 74, SLOT_GAP = 12, BUTTON_H = 62;

export default class PlacementScene extends Phaser.Scene {
  constructor() { super('PlacementScene'); }

  init({ run }) { this.run = run; }

  create() {
    const { run } = this;
    runSave.store(run, 'PlacementScene');
    this.field = new FlowField(layouts[run.layout].rows);
    this.room = new RoomView(this, this.field);
    new ServerView(this, run.health / run.maxHealth);
    this.doors = this.field.doors.filter(d => waves[run.wave - 1].doors.includes(d.id));
    this.#lights();
    this.range = this.add.graphics().setDepth(DEPTH.trap - 0.1);
    this.icons = [];
    this.selected = run.traps.find(t => !isPlaced(t)) ?? null;

    const moved = run.wave > 1 && (run.wave - 1) % RUN.layoutEvery === 0;
    label(this, PAD, 6, moved ? `Wave ${run.wave}: office rearranged for agility` : `Before wave ${run.wave}`, 24, COLOR.accent);
    label(this, PAD, 34, 'Tap a trap, then a tile. Tap again to pick up.', MIN_TEXT);
    new MenuButton(this, () => { runSave.store(run, 'PlacementScene'); return SAVED; });
    this.info = label(this, PAD, PANEL_Y + 86, '', MIN_TEXT).setAlign('left').setWordWrapWidth(CANVAS_W - PAD * 2);
    this.start = new Button(this, PAD, 960 - BUTTON_H - 8, CANVAS_W - PAD * 2, BUTTON_H, '', () => this.begin());
    this.cursor = this.add.rectangle(0, 0, T - 2, T - 2).setDepth(DEPTH.fx).setVisible(false);
    this.input.on('pointerdown', p => this.#tapRoom(p)).on('pointermove', p => this.#hover(p));
    this.input.keyboard.on('keydown-ENTER', e => { if (!e.repeat) this.begin(); });
    this.#refresh();
  }

  // Leaving during the wave comes back here, with the traps as they are now.
  begin() {
    runSave.store(this.run, 'PlacementScene');
    this.scene.start('WaveScene', { run: this.run });
  }

  #lights() {
    const g = this.add.graphics().setDepth(DEPTH.decal);
    for (const door of this.doors) {
      const p = toPx(door.x + 0.5, door.y + 0.5);
      const glow = this.add.rectangle(p.x, p.y, T, T, COLOR.lit, 0.8).setDepth(DEPTH.decal);
      this.tweens.add({ targets: glow, alpha: 0.35, yoyo: true, repeat: -1, duration: 600 });
      for (const [x, y] of this.field.routesFrom(door)) {
        const q = toPx(x + 0.5, y + 0.5);
        g.fillStyle(COLOR.route, 0.5).fillCircle(q.x, q.y, 4);
      }
    }
  }

  #others() { return this.run.traps.filter(t => t !== this.selected); }

  // With a mouse, outlines the tile a click would use: green when the trap can go there.
  #hover(p) {
    const x = Math.floor((p.x - ROOM_X) / T), y = Math.floor((p.y - ROOM_Y) / T), tile = this.field.tile(x, y);
    const at = toPx(x + 0.5, y + 0.5), free = canPlace(this.field, this.#others(), x, y);
    this.cursor.setVisible(!p.wasTouch && Boolean(this.selected) && tile !== undefined && tile !== '#')
      .setPosition(at.x, at.y).setStrokeStyle(3, free ? COLOR.health : COLOR.healthDire);
  }

  #tapRoom(p) {
    if (p.y < ROOM_Y || p.y >= PANEL_Y || p.y < HUD_H) return;
    const x = (p.x - ROOM_X) / T, y = (p.y - ROOM_Y) / T;
    const armed = this.run.traps.find(t => t.x === Math.floor(x) && t.y === Math.floor(y));
    if (armed) {
      armed.x = armed.y = null;
      this.selected = armed;
    } else if (this.selected) {
      // A click means exactly that tile. A finger covers several, so it may be a little off.
      const others = this.#others(), tile = { x: Math.floor(x), y: Math.floor(y) };
      const spot = canPlace(this.field, others, tile.x, tile.y) ? tile
        : p.wasTouch && nearestPlace(this.field, others, x, y, TRAP.tapReach);
      if (!spot) { this.info.setText('A trap can’t go there. Pick a floor tile that isn’t a doorway.'); return; }
      Object.assign(this.selected, spot);
      this.selected = this.run.traps.find(t => !isPlaced(t)) ?? this.selected;
    }
    this.#refresh();
  }

  #refresh() {
    this.icons.forEach(i => i.destroy());
    this.icons = [];
    const { traps: owned, ranks, wave } = this.run;
    const startX = CANVAS_W / 2 - (owned.length * (SLOT + SLOT_GAP) - SLOT_GAP) / 2 + SLOT / 2;
    owned.forEach((trap, i) => {
      const type = traps.types[trap.type], x = startX + i * (SLOT + SLOT_GAP), y = PANEL_Y + 6 + SLOT / 2;
      const icon = new TrapIcon(this, x, y, SLOT - 8, type, DEPTH.hud);
      icon.box.setInteractive({ useHandCursor: true }).on('pointerdown', () => { this.selected = trap; this.#refresh(); });
      if (isPlaced(trap)) { icon.box.setAlpha(0.45); icon.mark.setAlpha(0.45); }
      if (trap === this.selected) icon.box.setFillStyle(COLOR.buttonOn);
      this.icons.push(icon);
      if (isPlaced(trap)) { const p = toPx(trap.x + 0.5, trap.y + 0.5); this.icons.push(new TrapIcon(this, p.x, p.y, T - 8, type)); }
    });
    const chosen = this.selected, effect = chosen && trapEffect(traps.types[chosen.type], stats, ranks.trapPower);
    this.info.setText(chosen ? `${effect.name}: ${trapAction(traps.prompts, chosen.type, effect)}` : '');
    this.range.clear();
    if (chosen && isPlaced(chosen) && effect.radius) {
      const p = toPx(chosen.x + 0.5, chosen.y + 0.5);
      this.range.fillStyle(Number(effect.color), 0.12).fillCircle(p.x, p.y, effect.radius * T);
      this.range.lineStyle(2, Number(effect.color), 0.6).strokeCircle(p.x, p.y, effect.radius * T);
    }
    if (chosen && isPlaced(chosen) && effect.length) {
      this.range.fillStyle(Number(effect.color), 0.3);
      for (const t of crossTiles(this.field, chosen.x, chosen.y, effect.length)) {
        const p = toPx(t.x, t.y);
        this.range.fillRect(p.x + 2, p.y + 2, T - 4, T - 4);
      }
    }
    const left = owned.filter(t => !isPlaced(t)).length;
    this.start.setText(left ? `Start wave ${wave} (${left} not placed)` : `Start wave ${wave}`);
  }
}

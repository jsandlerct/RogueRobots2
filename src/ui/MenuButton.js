// The bright Menu button in the top right corner, in the same place on every screen of a run. Esc and P press it too.
import { CANVAS_W, DEPTH, MENU_BUTTON as M } from '../data/constants.js';
import { loadSettings } from '../core/Settings.js';
import Button from './Button.js';

export const SAVED = { title: 'MENU', back: 'Back to the game', quit: 'Quit to title: run is saved' };

export default class MenuButton {
  // options() gives what MenuScene needs, at the moment the menu opens, or null to keep it shut.
  constructor(scene, options = () => SAVED) {
    Object.assign(this, { scene, options });
    const { box, text } = new Button(scene, CANVAS_W - M.right - M.w, M.y, M.w, M.h, 'MENU', () => this.open(), true);
    box.setDepth(DEPTH.menuButton);
    text.setDepth(DEPTH.menuButton + 1);
    const key = e => { if (!e.repeat) this.open(); };
    scene.input.keyboard.on('keydown-ESC', key).on('keydown-P', key);
  }

  open() {
    const { scene } = this, options = scene.scene.isActive() && this.options();
    if (!options) return;
    scene.scene.launch('MenuScene', { settings: loadSettings(), ...options, over: scene.scene.key });
    scene.scene.pause();
  }
}

// Player settings, kept in the browser when it allows storage.
import { SAVE_KEY } from '../data/constants.js';

const DEFAULTS = { sound: true, music: true, shake: true };

export function loadSettings() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(SAVE_KEY)) }; } catch { return { ...DEFAULTS }; }
}

export function saveSettings(settings) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(settings)); } catch { /* storage is blocked: fine */ }
}

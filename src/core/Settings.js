// Player settings, kept in the browser when it allows storage.
import { SAVE_KEY } from '../data/constants.js';

// sound and music are volumes from 0 to 1. battleMusic is an id from music.json.
const DEFAULTS = { sound: 0.5, music: 0.5, battleMusic: 'battle', shake: true };

// Version 1.0 saved sound and music as on or off.
function upgraded(saved) {
  for (const key of ['sound', 'music']) if (typeof saved?.[key] === 'boolean') saved[key] = saved[key] ? DEFAULTS[key] : 0;
  return saved;
}

export function loadSettings() {
  try { return { ...DEFAULTS, ...upgraded(JSON.parse(localStorage.getItem(SAVE_KEY))) }; } catch { return { ...DEFAULTS }; }
}

export function saveSettings(settings) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(settings)); } catch { /* storage is blocked: fine */ }
}

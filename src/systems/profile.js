// The one profile all screens share.
import tuning from '../data/tuning.json';
import Profile from '../core/Profile.js';

let storage = null;
try { storage = window.localStorage; } catch { /* storage is blocked: play on without saving */ }

export const profile = new Profile(tuning, storage);

// The one profile and the one saved run that all screens share.
import tuning from '../data/tuning.json';
import Profile from '../core/Profile.js';
import RunSave from '../core/RunSave.js';

let storage = null;
try { storage = window.localStorage; } catch { /* storage is blocked: play on without saving */ }

export const profile = new Profile(tuning, storage);
export const runSave = new RunSave(storage);

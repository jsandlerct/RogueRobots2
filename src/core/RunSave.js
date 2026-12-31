// Keeps the run between waves, so that closing the page costs only the wave being fought.
import { RETIRED_TRAPS, RUN_KEY, RUN_VERSION } from '../data/constants.js';
import RunState from './RunState.js';

export default class RunSave {
  constructor(storage) { this.storage = storage; }

  // scene is the screen to come back to.
  store(run, scene) {
    try { this.storage.setItem(RUN_KEY, JSON.stringify({ version: RUN_VERSION, scene, run })); } catch { /* blocked: fine */ }
  }

  // { run, scene }, or null when there is no run to go back to.
  load() {
    try {
      const saved = JSON.parse(this.storage.getItem(RUN_KEY));
      if (saved?.version !== RUN_VERSION) return null;
      const run = RunState.restore(saved.run), kept = run.traps.filter(t => !RETIRED_TRAPS.includes(t.type));
      const emptied = kept.length < run.traps.length && saved.scene === 'PlacementScene';     // choose again for that slot
      run.traps = kept;
      return { run, scene: emptied ? 'TrapScene' : saved.scene };
    } catch { return null; }
  }

  clear() {
    try { this.storage.removeItem(RUN_KEY); } catch { /* blocked: fine */ }
  }
}

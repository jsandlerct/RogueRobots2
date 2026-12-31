// Keeps the run between waves, so that closing the page costs only the wave being fought.
import { RUN_KEY, RUN_VERSION } from '../data/constants.js';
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
      return saved?.version === RUN_VERSION ? { run: RunState.restore(saved.run), scene: saved.scene } : null;
    } catch { return null; }
  }

  clear() {
    try { this.storage.removeItem(RUN_KEY); } catch { /* blocked: fine */ }
  }
}

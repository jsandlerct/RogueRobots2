# CLAUDE.md

Read `docs/SPEC.md` for the design and `TODO.md` for the current sprint. Work on one sprint at a time.

- Scenes only connect systems. Game rules live in `src/core/` and `src/systems/`.
- `src/core/` never imports Phaser, and takes its random numbers from `Rng.js` so tests repeat exactly.
- Stats and text come from the JSON files in `src/data/`. All other tuning numbers go in `src/data/constants.js`.
- The simulation runs on a fixed 60 Hz step. Drawing interpolates between steps. Hit stop pauses the simulation, not effects or sound.
- An enemy has one state: `walking`, `attacking`, `flying`, `recovering`, `stunned`, `wreck` or `gone`. Only `Physics.js` moves a flying robot or a wreck.
- Do not walk enemies with tweens: a punch has to interrupt a step.
- `scene.start(key)` without data reuses the data from last time. Pass `{}` to start a new run.
- This is Phaser 4. Read `node_modules/phaser/skills/v3-to-v4-migration/SKILL.md` first. `preFX` and `setTintFill` are gone.
- The build must stay one file that opens from disk, so load assets through imports, not Phaser's loader.
- Before finishing: `npm test`, `npm run build`, then play it at desktop and phone size.
- Ask Jeff before settling anything the spec leaves open.

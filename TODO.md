# Build plan

- [x] Sprint 1, Room: six layouts, keyboard and touch movement, Bugs walking from all doors
- [x] Sprint 2, Punch: Jeff played it and said it is fun
- [x] Sprint 3, Waves: server health, wave director, waves 1 to 5, win, lose and restart
- [x] Sprint 4, Prompts: stats, skill points, chat screen, upgrade prompts, results
- [x] Sprint 5, Traps: slots, 1-of-3 offers, placement, 8 traps, Scavenger theft
- [x] Sprint 6, Full run: remaining enemies, waves 6 to 15, tokens and Fine-Tuning
- [x] Sprint 7, Story and polish (still to do: play a full run on a real phone)

Version 1.1 (released 2026-12-31). Changing `package.json` on `main` deploys, so raise the version only for a release:

- Volume sliders, and the first game's attack sounds (`attackSound` in `enemies.json`).
- More health for the seven robots that arrive from wave 9 on. Simulated full runs, 20 of each: won 8 to 11 without permanent upgrades, 17 to 20 with six of them. The Juggernaut then went to 400 (Jeff: "a lot more"), which left those win rates the same and makes its fight 4 to 13 seconds longer.
- Version 1.2 (released 2026-12-31): a health bar above the Juggernaut (`healthBar` in `enemies.json`).
- Test builds show their own label: `VITE_LABEL="v1.1 test" npm run build`.

Polish pass (on the private play-test link, not released):

- The player's Punchbot has a white outline, a floor ring and an arrow (`systems/PlayerMarker.js`), drawn over robots, walls and sparks. The Sub-Agent gets none of them.
- New title picture, a six-page How to Play screen (`howto.json`, also in the pause menu) and a victory screen after wave 15. `ui/Stage.js` holds the puppets and effects all three pictures share.
- Battle music choice (Jeff's request): tracks and credits are in `music.json`. A track appears once its file is in `src/assets`; with one track the setting stays hidden. The band agreed to the second track being in the public game (Jeff, 2027-01-01).
- Robot guide (`GuideScene.js`), from the title and the pause menu. Its numbers come from `enemies.json` and `waves.json` through `core/Guide.js`; abilities are in `guide.json`. A robot stays a dark shape until it has been in the room once, in any run (`Profile.met`, Jeff).
- Punchbot's clang is half as loud (Jeff): `punchVolume` and `attackVolume.clang`.
- Jeff: Carrierbots release a Punchbot every 5 s, and wave 15 lasts as long as the sicktomystomach song (105 s). Spreading the same 117 robots over that time made it far easier in simulation, so there are now 158, which brings the server damage back to about what it was.
- Each wave's AI (Jeff: more visible) has a face drawn in code (`ui/faces.js`), an entrance with a taunt (`AiEntrance.js`) and a screen that stays beside the chat and reacts (`AiScreen.js`). `taunts` and `gloat` are in `story.json`.
- A bright Menu button (Jeff: the pause button was easy to miss, and there was no menu between waves) is in the same corner on every screen of a run (`ui/MenuButton.js`). It opens `MenuScene.js`, which pauses the screen below it.
- Test builds have a "See victory" link on the title screen. It saves nothing.

Notes from sprint 7:

- `systems/Chatter.js` decides who speaks during a wave. `story.json` has every line, at most 90 characters each.
- The Board is only named from the last squad of wave 15 on, so the first game's secret keeps. A test checks this.
- Music is the first game's three tracks at 80 kbit/s. `systems/music.js` is the one player all scenes share.
- v1.0 goes to GitHub Pages (Jeff's decision). Only a change of `package.json` on `main` deploys, so play-test edits stay off the public page until the version goes up.

Notes from sprint 6:

- Vague prompts are a gamble (Jeff's request). The odds are in `VAGUE` in `constants.js`; the outcome is decided in `Upgrades.send`.
- Simulated full runs, 12 of each: no upgrades won 0 and died in waves 5 to 8; attack upgrades won 10; attack upgrades with traps won 11; upgrades spread over all stats with traps won 8; every permanent upgrade with traps won 12. A person will play differently.
- `gapRadius` lets wide robots such as the Juggernaut fit through one-tile doors. Without it wave 15 could stall.
- Not tested on a real phone.

Notes from sprint 5:

- Firewall and Prompt Injection work and are tested, but are not offered until the permanent upgrades of sprint 6 unlock them (`drawOffer`'s `unlocked`).
- Choices the spec left open: Rate Limiter and Context Window stay on the floor as zones for their whole time. Prompt Injection's robot counts as destroyed when it walks out. The placement screen shows the ways robots walk.

Notes from sprint 4:

- The automatic player clears waves 1 to 5 easily with upgrades. Retune once waves 6 to 15 exist.

Notes from sprint 3:

- `systems/Battle.js` is one wave without drawing. `tests/autoplay.js` plays whole runs with it.
- A robot that stops making progress picks a new way. Within 1.2 tiles of the server it attacks from where it stands. The spec does not mention this.
- With no upgrades yet, the automatic player wins 23 of 24 runs and loses 23 health in wave 4 and 42 in wave 5.

# Build plan

- [x] Sprint 1, Room: six layouts, keyboard and touch movement, Bugs walking from all doors
- [x] Sprint 2, Punch: Jeff played it and said it is fun
- [x] Sprint 3, Waves: server health, wave director, waves 1 to 5, win, lose and restart
- [x] Sprint 4, Prompts: stats, skill points, chat screen, upgrade prompts, results
- [x] Sprint 5, Traps: slots, 1-of-3 offers, placement, 8 traps, Scavenger theft
- [ ] Sprint 6, Full run: remaining enemies, waves 6 to 15, tokens and Fine-Tuning
- [ ] Sprint 7, Story and polish

Notes from sprint 5:

- Firewall, Honeypot and Prompt Injection work and are tested, but are not offered until the permanent upgrades of sprint 6 unlock them (`drawOffer`'s `unlocked`).
- Choices the spec left open: Rate Limiter and Context Window stay on the floor as zones for their whole time. Prompt Injection's robot counts as destroyed when it walks out. The placement screen shows the ways robots walk.

Notes from sprint 4:

- The automatic player clears waves 1 to 5 easily with upgrades. Retune once waves 6 to 15 exist.

Notes from sprint 3:

- `systems/Battle.js` is one wave without drawing. `tests/autoplay.js` plays whole runs with it.
- A robot that stops making progress picks a new way. Within 1.2 tiles of the server it attacks from where it stands. The spec does not mention this.
- With no upgrades yet, the automatic player wins 23 of 24 runs and loses 23 health in wave 4 and 42 in wave 5.

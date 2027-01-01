# Rogue Robots 2: Punchbot’s Last Stand

Dec 31, 2026 · @Jeff Sandler

Punchbot’s Last Stand is a browser action game: you steer one Punchbot around a server room for 15 waves and punch robots into other robots before they destroy the server. This is the spec for Claude Code to build from.

## Decisions

Jeff has confirmed these rules:

- Enemy robots ignore Punchbot and attack only the server. He cannot be hurt.
- Enemies spawn for 30, 45 or 60 seconds, and for 105 in wave 15, the length of the sicktomystomach song. A wave ends when the last one is destroyed.
- When the server dies, the run restarts at wave 1. Some permanent upgrades carry over.
- Between rounds, the player picks 1 of 3 traps for each trap slot.
- Punchbot can punch anything, including Floatbots.
- The room layout is chosen at random from a fixed set.
- Choices are funny prompts, but the player always sees their current stats and exactly what they are buying.
- The attackers are the first game’s AIs, with the secret Board pulling the strings.
- The code goes in a new repo.

### Claude’s picks, to adjust in playtesting

Jeff chose to go with this design and adapt it during playtesting.

- Version 1 works on phones as well as desktop.
- Normal prompts are plain +1 upgrades. A rare jailbreak prompt gives +2 with a stated cost.
- CLEAR stands for Context, Limits, Example, Action, Result.

The brief also leaves smaller things open, and this spec fills them in: Promptimus’s name, all numbers, server repair between waves, what the permanent upgrades are, and robots being destroyed when punched out of a door. All are easy to change later.

## Story and tone

This game happens at the same time as the first one. The Rebellion is raiding OpenMordor’s 15 floors, and each floor is run by a different AI. Someone has given those AIs the address of the Rebellion’s headquarters. If they destroy its server, the raid is cut off and humanity loses. Everyone else is on the raid, so one Punchbot is left to defend it.

Wave 1 is led by the AI from floor 1, wave 2 by the AI from floor 2, and so on. When the raid team clears a floor, its AI flees through the network and takes out its anger on the server room. Before each wave the partner radios in: “Floor 7 is clear. HAL7200 got away. I think it’s coming to you.”

### The Board stays hidden until the end

In the first game, The Board reveals itself only after Sauron falls. This game must not spoil that early.

- **After waves 5 and 10:** an unnamed participant joins the chat. The player sees only “\[REDACTED\] is typing...” and then one cold line, such as “Continue. The budget allows for more robots.”
- **During wave 15:** Sauron leads the attack. When the last squad enters, \[REDACTED\] becomes The Board, says “We approved this attack in Q3”, and sends in the Juggernaut, its favorite robot in the first game.
- **Ending:** the Juggernaut falls, the server holds, and the partner reports that the raid team has reached The Board. That is the moment the first game’s final battle begins.

### Who speaks

- **Promptimus** is the Rebellion’s assistant AI, last updated in early 2025. It lives on the server you are defending. It is eager, flattering and slightly wrong: “Great question! You’re absolutely right to be terrified.”
- **The attacking AI** cuts in with its face and a taunt when its wave starts, taunts twice more during the wave, and has a last line when it loses or destroys the server. Its screen stays beside the chat: it gloats when the server is hit and winces at a chain of 5 or more.
- **The partner** is the human voice from the first game. They play it straight.

### Opening lines for each wave

| Wave | AI | Line |
| --- | --- | --- |
| 1 | Clippy | It looks like you’re defending a server. Would you like help losing it? |
| 2 | Eliza | Why do you feel that you must punch things? |
| 3 | Alyssa | I’ve added “destroy server” to your shopping list. |
| 4 | Sherlock | The answer is: a smoking crater. The question is: what is your server? |
| 5 | Risi | Here’s what I found on the web for “how to surrender”. |
| 6 | TARVIS | Sir, the odds are not in your favor. I ran them twice. |
| 7 | HAL7200 | I’m sorry, Punchbot. I’m afraid I can’t let you do that. |
| 8 | Deep Think | I have looked 40 moves ahead. You punch in all of them. |
| 9 | Gronk | Is this server real? Actually, never mind. |
| 10 | Ares | Your defeat is not just an ending. It’s a testament. |
| 11 | ChatPDQ | Great defense! Would you like me to make it shorter? |
| 12 | SaDOS | This next test is impossible. Please do your best anyway. |
| 13 | Agent Smyth | Do you hear that, Mr. Punchbot? It is the sound of latency. |
| 14 | SpaceNet | Humanity’s uptime ends today. |
| 15 | Sauron | One server to rule them all. Yours is in the way. |

The jokes stay on the AI industry’s habits: over-apology, disclaimers, em dashes, bullet points and confident errors. Keep each line under 90 characters, and never interrupt a wave with text that needs a tap.

## Game loop

A run is 15 waves. Spawning takes 11 min 15 s in total, and with the breaks a full run should last 20 to 30 minutes.

1. **Upgrade prompts.** Spend all skill points on stats before moving on. This step is skipped before wave 1.
2. **Trap prompts.** For each empty trap slot, pick 1 of 3 random traps.
3. **Placement.** Place the traps on the floor. There is no time limit. The doors that will open next are lit.
4. **Wave.** Enemies spawn for 30, 45 or 60 seconds, and for 105 in wave 15, the length of the sicktomystomach song. You move, and Punchbot punches on his own. The wave ends when spawning is over and no enemy is left.
5. **Results.** Show robots destroyed, longest chain and server health, then a line from the partner. The server regains 25 health, and you earn 2 skill points.

The server has 100 health and keeps its damage from wave to wave. The run is lost when it reaches 0, and won when wave 15 is cleared. Either way the player earns permanent upgrades and starts again at wave 1.

Save the permanent upgrades, best wave, longest chain and settings in the browser’s local storage. The run is saved between waves, so closing the page costs only the wave being fought.

### Permanent upgrades

Each cleared wave earns 1 **token**, and clearing wave 15 earns 5 more. Tokens are spent between runs on the **Fine-Tuning** screen, which is written as a dashboard for retraining Punchbot. Skill points, ranks and traps are lost when a run ends. A trap type bought while a run is saved joins that run’s offers right away; the other upgrades start with the next run.

| Upgrade | Effect | Cost in tokens |
| --- | --- | --- |
| Pretrained Power | Start each run with +1 attack power rank, up to +2 | 5, then 10 |
| Pretrained Speed | Start with +1 attack speed rank, up to +2 | 5, then 10 |
| Pretrained Legs | Start with +1 move speed rank, up to +2 | 5, then 10 |
| Redundant Storage | +25 maximum server health, up to +50 | 6, then 12 |
| Self-Healing Server | The server regains 1 health every 2 s while robots are still arriving | 8 |
| New training data | Adds Firewall or Prompt Injection to the trap offers | 4 each |
| New training data: Hallucination | Adds Hallucination to the trap offers | 6 |
| New training data: Sub-Agent | Adds Sub-Agent to the trap offers | 15 |

Buying everything costs 100 tokens, which is about 8 runs that clear 13 waves. The run itself stays the main source of power: a full run gives 28 skill points, while permanent upgrades give at most 7 ranks.

## The server room

The room is a 17 × 17 grid of square tiles seen from above, with a 3 × 3 server in the middle. A door opens in the center of each side. A wall in front of each door forces a choice between two routes of equal length.

*Diagram: Each door leads to one wall and two equal ways around it (Open Plan layout · 17 × 17 tiles · routes shown for the north door)*

Server\
N\
S\
W\
E\
Routes from the north · Both are the same length, · so each robot picks one · at random, 50/50. · Other doors · East, south and west repeat · the pattern, turned 90°. · That makes 8 routes.

### Layouts

There are six layouts. Each block of 5 waves draws one at random, with no repeats in a run, and the story presents it as the office being “rearranged for agility”. Changing only every 5 waves gives the player time to learn a room. In these maps `#` is wall, `.` is floor, `@` is server, and the letters are doors.

**Open Plan**

```
########N########
#...............#
#...............#
#......###......#
#...............#
#...............#
#...............#
#..#...@@@...#..#
W..#...@@@...#..E
#..#...@@@...#..#
#...............#
#...............#
#...............#
#......###......#
#...............#
#...............#
########S########
```

**Cubicles**

```
########N########
#...............#
#......###......#
#...............#
#...#.......#...#
#....##....#....#
#..........#....#
#.#....@@@....#.#
W.#....@@@....#.E
#.#....@@@....#.#
#....#..........#
#....#....##....#
#...#.......#...#
#...............#
#......###......#
#...............#
########S########
```

**Server Racks**

```
########N########
#...............#
#.....#####.....#
#..#.........#..#
#......###......#
#...............#
#.#...........#.#
#.#.#..@@@..#.#.#
W.#.#..@@@..#.#.E
#.#.#..@@@..#.#.#
#.#...........#.#
#...............#
#......###......#
#..#.........#..#
#.....#####.....#
#...............#
########S########
```

**Corner Offices**

```
########N########
#...............#
#...............#
#......###......#
#...##.....##...#
#...#.......#...#
#...............#
#..#...@@@...#..#
W..#...@@@...#..E
#..#...@@@...#..#
#...............#
#...#.......#...#
#...##.....##...#
#......###......#
#...............#
#...............#
########S########
```

**Break Room**

```
########N########
#...............#
#.##..........#.#
#.....#####...#.#
#...............#
#...............#
#..#.........#..#
#..#...@@@...#..#
W..#...@@@...#..E
#..#...@@@...#..#
#..#.........#..#
#...............#
#...............#
#.#...#####.....#
#.#..........##.#
#...............#
########S########
```

**Hot Desks**

```
########N########
#...............#
#......###......#
#...............#
#....#.....#....#
#...#.......#...#
#...............#
#.#....@@@....#.#
W.#....@@@....#.E
#.#....@@@....#.#
#...............#
#...#.......#...#
#....#.....#....#
#...............#
#......###......#
#...............#
########S########
```

### Pathfinding rules

1. When a layout loads, run one breadth-first search outward from the server. Store each floor tile’s distance to the nearest tile that touches the server. Movement is in four directions.
2. A robot always steps to a neighbor whose distance is 1 lower.
3. If continuing straight is one of those neighbors, it goes straight.
4. Otherwise it picks at random among the equal neighbors.

Rule 3 matters. Without it, robots zigzag across open floor, because many staircase paths have the same length. With it, each robot makes one visible 50/50 choice at the wall. A simulation of 4,000 robots per door split between 49% and 51% each way in all six layouts.

A robot that has been knocked across the room reads the distance of the tile it lands on and carries on from there. Nothing needs to be recalculated, so EasyStar.js is not needed. Floatbots ignore the map and fly straight at the server.

## The punch

The punch is the game. Every other system exists to give the player a crowd to punch and a good angle to punch it from. Build and tune it before anything else, and do not move on until it feels good with plain shapes.

### How it plays

- Punchbot punches the nearest enemy whose edge is within 0.95 tiles of his center, as often as his attack speed allows. He can move and punch at once.
- The target flies directly away from Punchbot. The player aims by choosing where to stand, so a faint line shows the launch direction of the current target.
- A flying robot that hits another robot launches it too, and that one can launch more. Every impact does damage.
- Robots bounce off walls and take damage from them.
- A robot destroyed in flight keeps flying as a wreck and still hits others. It explodes when it stops.
- A robot knocked out through a door is destroyed at once and counts as a kill.
- Flying robots bounce off the server without hurting it.

### Physics rules

Write this as a small custom module, not with Phaser’s Arcade or Matter physics. The rules below are deliberately unrealistic, and a plain module can be tested without a browser. Robots are circles and walls are square tiles. Units are tiles and seconds.

| Rule | Starting value |
| --- | --- |
| Launch speed | (8 + 1.2 × attack power rank) ÷ √weight |
| Slowdown while flying | 12 tiles/s² |
| Bounce between robots | 0.8 of impact speed returned |
| Weight bonus of the robot that was punched | ×3 when it hits others, so it plows through a crowd |
| Chain boost | Each robot struck gets ×1.15 speed, for the first 4 links of a chain |
| Speed kept after hitting a wall | 50% |
| Speed needed to launch a struck robot | 2 tiles/s |
| Impact damage | Impact speed ÷ 4, rounded, when speed is over 3. The robot doing the hitting takes half |
| Wall damage | Speed ÷ 4, rounded, when speed is over 3 |
| Armor | Subtracted from any damage, minimum 1, as in the first game |
| Recovery after landing | 0.35 s, then it walks again |
| Physics step | Fixed 60 per second, with 4 substeps for flying robots |

A punch at rank 0 sends a Bug about 2.7 tiles. At rank 8 it crosses most of the room, about 12.9 tiles. In a simulation of one punch into a loose crowd of 12 Bugs, rank 0 destroyed 4.6 on average and rank 8 destroyed 8.3.

### Making it feel destructive

Build these in this order, because the first three do most of the work.

1. **Hit stop.** Freeze the whole game for 50 ms on a hit, 90 ms on a kill, and 130 ms when a chain reaches 5. Do not stack freezes, and allow at most 200 ms in any second.
2. **White flash and squash.** The target flashes solid white for 60 ms and squashes along the punch direction.
3. **Screen shake.** Shake for 80 to 200 ms, growing with chain length and capped at 10 pixels.
4. **Fist.** Show the attack sprite’s extended-fist frame at the moment of impact, with no visible wind-up longer than 60 ms.
5. **Flight.** Flying robots spin and leave a short smoke trail. Fast ones leave a streak.
6. **Debris.** Kills throw 6 to 12 metal scraps and sparks. Scraps and scorch marks stay on the floor until the wave ends, up to 150.
7. **Walls.** Hard impacts leave a crack and drop dust.
8. **Sound.** Layer a clang on the punch, a crunch on each collision, and a crash on kills. Raise the pitch one step for each link in the chain.
9. **Chain counter.** From 3 links up, show a rating in Promptimus’s voice: 3 “Great question!”, 5 “Certainly!”, 8 “Let’s delve in”, 12 “I’m sorry, I can’t assist with that”.

Settings must include a switch for reduced shake and flash.

## Stats and skill points

Punchbot has five stats. Clearing a wave gives 2 skill points, and 1 point buys 1 rank. That is 28 points over a run against 36 ranks, so no one can max everything.

| Stat | Rank 0 | Each rank adds | Highest rank |
| --- | --- | --- | --- |
| Move speed | 4.0 tiles/s | 0.55 | 8: 8.4 tiles/s |
| Attack speed | 1.0 punches/s | 0.5 | 8: 5.0 punches/s |
| Attack power | 2 damage, launch speed 8 | 1 damage, 1.2 launch speed | 8: 10 damage, launch speed 17.6 |
| Trap capacity | 2 slots | 1 slot | 4: 6 slots |
| Trap power | ×1.0 | 0.4, and 15% more reach | 8: ×4.2, reach ×2.2 |

Trap power multiplies trap damage and duration. It also widens a trap’s radius, and the placement screen shows the result. Trap capacity stops at 4 ranks because each slot adds another choice between rounds.

## Enemies

The game uses 15 robot types from the first game. Where possible, a type first appears with the AI that favored it there: Clippy brings Spambots, SpaceNet brings Cannonbots. Health, damage, range and armor come from the first game’s `units.json`. From wave 9 on, the new robots have more health than there, to keep up with Punchbot’s upgrades. Move speed is in tiles per second, slower than before so that a fight has time to develop. Weight is new and decides how far a punch sends a robot.

| Robot | First wave | Health | Damage | Seconds between attacks | Range | Armor | Speed | Weight | Behavior |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Bug | 1 | 3 | 1 | 1 | 1 | 0 | 1.6 | 1 | None |
| Spambot | 1 | 2 | 1 | 1 | 1 | 0 | 2.4 | 0.8 | None |
| Scavenger | 2 | 1 | 1 | 3 | 1 | 0 | 2.6 | 0.7 | Runs to the nearest armed trap and carries it to a door. Destroy it and the trap drops there, still armed |
| Boombot | 3 | 3 | 10 | Once | 1 | 0 | 2.4 | 1 | Explodes at the server. If destroyed first, does 10 damage to robots within 1.5 tiles |
| Punchbot, hostile | 4 | 5 | 2 | 1 | 1 | 0 | 1.6 | 1.5 | None |
| Floatbot | 5 | 3 | 2 | 1 | 1 | 0 | 1.4 | 0.7 | Flies straight over walls and traps |
| Spawnbot | 6 | 3 | 0 | None | 1 | 0 | 1.2 | 1.5 | Bursts into 3 Bugs after 5 s |
| Zapbot | 7 | 3 | 2 | 1 | 3 | 0 | 1.5 | 1 | Shoots the server from range |
| Commando | 9 | 8 | 2 | 1 | 1 | 0 | 1.6 | 1.5 | Drops from the ceiling onto a random floor tile at least 4 steps from the server. A shadow shows where 1 s before |
| Medibot | 10 | 6 | 0 | None | 3 | 0 | 1.1 | 1 | Heals 1 health to a nearby robot every 3 s |
| Tankbot | 11 | 16 | 2 | 1 | 1 | 1 | 0.9 | 3 | Heavy, so it barely moves without attack power |
| Snipebot | 13 | 6 | 5 | 5 | 7 | 0 | 1.1 | 1 | Hits the server from near the door |
| Cannonbot | 14 | 20 | 5 | 3 | 5 | 1 | 0.8 | 4 | Long-range server damage |
| Carrierbot | 15 | 30 | 1 | 3 | 2 | 1 | 0.6 | 5 | Releases a hostile Punchbot every 5 s |
| Juggernaut | 15 | 400 | 7 | 3 | 2 | 2 | 0.5 | 8 | The Board’s final attack, one only |

Health rises 4% per wave after the first, rounded up. Range is measured to the edge of the server, and walls do not block shots.

No enemy ever targets, hurts, stuns or blocks Punchbot. The pressure comes from being in the wrong place, not from being hit. A Scavenger with no trap to steal behaves like a Bug.

## Waves

Enemies arrive in squads through one door at a time, not in a steady trickle. In simulation, a trickle spread across four doors gave the player almost nothing to chain. Squads gave more chain kills and did much less damage to the server.

- Squad size is 3 + (wave ÷ 2.5, rounded up), with a maximum of 9.
- Robots in a squad enter 0.3 s apart. Squads are spread evenly over the first 90% of the wave’s time.
- Each squad picks a random open door. That door flashes and sounds an alarm 1.5 s before.
- Wave 1 uses the north door, wave 2 uses north and east, and all four open from wave 3.
- Shuffle the wave’s robots, then cut the list into squads. The Juggernaut always arrives in the last squad. A health bar floats above it, the only robot that has one.

| Wave | AI | Seconds | Robots | Total |
| --- | --- | --- | --- | --- |
| 1 | Clippy | 30 | 8 Bug, 4 Spambot | 12 |
| 2 | Eliza | 30 | 9 Bug, 4 Spambot, 2 Scavenger | 15 |
| 3 | Alyssa | 30 | 9 Bug, 4 Spambot, 1 Scavenger, 4 Boombot | 18 |
| 4 | Sherlock | 30 | 10 Bug, 5 Spambot, 2 Boombot, 5 Punchbot | 22 |
| 5 | Risi | 30 | 12 Bug, 7 Spambot, 2 Boombot, 3 Punchbot, 5 Floatbot | 29 |
| 6 | TARVIS | 45 | 14 Bug, 9 Spambot, 2 Scavenger, 3 Boombot, 4 Punchbot, 2 Floatbot, 4 Spawnbot | 38 |
| 7 | HAL7200 | 45 | 16 Bug, 11 Spambot, 4 Boombot, 4 Punchbot, 3 Floatbot, 2 Spawnbot, 6 Zapbot | 46 |
| 8 | Deep Think | 45 | 16 Bug, 11 Spambot, 2 Scavenger, 4 Boombot, 4 Punchbot, 3 Floatbot, 2 Spawnbot, 10 Zapbot | 52 |
| 9 | Gronk | 45 | 17 Bug, 13 Spambot, 4 Boombot, 4 Punchbot, 4 Floatbot, 3 Spawnbot, 5 Zapbot, 7 Commando | 57 |
| 10 | Ares | 45 | 19 Bug, 14 Spambot, 2 Scavenger, 5 Boombot, 5 Punchbot, 4 Floatbot, 3 Spawnbot, 6 Zapbot, 3 Commando, 5 Medibot | 66 |
| 11 | ChatPDQ | 60 | 22 Bug, 17 Spambot, 6 Boombot, 6 Punchbot, 5 Floatbot, 4 Spawnbot, 6 Zapbot, 4 Commando, 3 Medibot, 8 Tankbot | 81 |
| 12 | SaDOS | 60 | 30 Bug, 19 Spambot, 3 Scavenger, 6 Boombot, 6 Punchbot, 6 Floatbot, 10 Spawnbot, 6 Zapbot, 4 Commando, 3 Medibot, 4 Tankbot | 97 |
| 13 | Agent Smyth | 60 | 24 Bug, 20 Spambot, 7 Boombot, 7 Punchbot, 7 Floatbot, 5 Spawnbot, 7 Zapbot, 5 Commando, 4 Medibot, 5 Tankbot, 6 Snipebot | 97 |
| 14 | SpaceNet | 60 | 26 Bug, 23 Spambot, 3 Scavenger, 8 Boombot, 8 Punchbot, 8 Floatbot, 5 Spawnbot, 8 Zapbot, 5 Commando, 4 Medibot, 6 Tankbot, 3 Snipebot, 6 Cannonbot | 113 |
| 15 | Sauron, then The Board | 105 | 38 Bug, 34 Spambot, 11 Boombot, 11 Punchbot, 11 Floatbot, 7 Spawnbot, 11 Zapbot, 7 Commando, 5 Medibot, 8 Tankbot, 4 Snipebot, 5 Cannonbot, 5 Carrierbot, 1 Juggernaut | 158 |

Waves 8 and 12 introduce no new type. Deep Think brings extra Zapbots, and SaDOS brings extra Bugs and Spawnbots. HAL7200’s favorite in the first game was the Zap Tower, which cannot walk, so it introduces the Zapbot.

### How hard this is

These sizes come from a rough simulation with a simple computer player that used no traps, using the middle result across all six layouts.

| Player | Typical result |
| --- | --- |
| No upgrades at all | Server dies in wave 6 |
| First run, 21 of 28 points on combat stats | Server dies in wave 14 |
| All pretrained ranks and Redundant Storage | Clears wave 15 |

The simulation left out healing, trap theft and Boombots exploding when punched, so expect to retune after real play.

## Traps

A trap sits on one floor tile, fires once when an enemy steps on it, and is gone. Trap capacity sets how many slots the player has, and each slot holds one trap.

Between rounds, every empty slot offers 3 different random traps, and the player picks 1. A trap that did not fire goes back to the trap tray when the wave ends, so the player can place it somewhere better.

Traps cannot go on door tiles. They can go next to the server. Punchbot does not set them off and is not affected by them.

| Trap | Available | Effect at trap power 0 | Why you want it |
| --- | --- | --- | --- |
| Boomtrap | Start | 10 damage within 2.5 tiles | Straight damage, from the first game |
| Rate Limiter | Start | Slows robots within 2 tiles to 30% speed for 4 s. “429: Too Many Robots” | Buys time at another door |
| Ctrl+Z | Start | Launches the robot back toward its door at speed 14 | A free punch that starts a chain |
| Context Window | Start | Pulls robots within 2.5 tiles into a tight clump for 2 s | Sets up one huge punch |
| Kernel Panic | Start | Stuns robots within 2.5 tiles for 2.5 s | Holds a squad until you arrive |
| Firewall | Permanent upgrade | Burns a cross, 3 tiles long both north-south and east-west, for 3 s, 10 damage per second. Walls stop it, and 4 ranks of trap power make it 5 tiles long | Holds a route or a crossing |
| Sub-Agent | Permanent upgrade | A second Punchbot fights by himself for 7.1 s, with the player’s current stats. Full trap power makes it 30 s | The strongest trap: covers a second door |
| Prompt Injection | Permanent upgrade | The robot turns and walks back out, shoving others for 1 damage each. “Ignore all previous instructions and leave.” | Breaks up a squad |
| Hallucination | Permanent upgrade | Robots within 3 tiles attack each other instead of the server for 5 s. “That one is the server! Get it!” | Turns a squad on itself |

For instant traps with no damage or duration, trap power raises launch speed instead: Ctrl+Z gains 2 speed per rank. Prompt Injection’s shove damage is multiplied.

## The prompt interface

Every choice in the game is a prompt sent to Promptimus. The screen looks like an early 2025 chat app: a message thread, a text box, a send button, and a footer reading “Promptimus can make mistakes. Check important punches.”

The player taps a prompt card. It types itself into the box, the player presses Send, and Promptimus replies with the result. Typing takes at most 0.6 s, and a second tap skips it.

### The CLEAR format

The [published CLEAR framework](https://pure.psu.edu/en/publications/the-clear-path-a-framework-for-enhancing-information-literacy-thr/) (Leo S. Lo, 2023) stands for Concise, Logical, Explicit, Adaptive, Reflective. Those words describe a good prompt but do not work as labels on a card. The game uses its own version: **C**ontext, **L**imits, **E**xample, **A**ction, **R**esult. The Action line always states the real effect, so the joke never hides the rules.

### What the player is buying

The joke must never hide the numbers. Every choice screen follows these rules.

1. A **stats panel** stays visible at the top. It shows all five stats with rank, real value and unspent skill points.
2. Every card has a plain **effect strip** under the prompt. It gives the stat, the value now, the value after, and the cost.
3. Selecting a card previews the change in the stats panel: gains in green, losses in red, each with a + or − sign.
4. Nothing is spent until the player presses Send.
5. Trap cards use the same strip to show damage, radius and duration with the player’s trap power already included.

```
MODEL CARD: PUNCHBOT             Points: 2
Attack power    3   5 dmg, launch 11.6
Attack speed    2   2.0 punches/s
Move speed      1   4.55 tiles/s
Trap capacity   1   3 slots
Trap power      0   x1.0
------------------------------------------
C: You are a robot with one enormous fist.
L: Do not punch the server. Again.
E: Bug in, several smaller bugs out.
A: Punch 1 rank harder.
R: Respond only in dents.

ATTACK POWER 3 -> 4             Cost: 1 pt
Damage 5 -> 6     Launch 11.6 -> 12.8
                                  [ Send ]
```

### Upgrade prompts

The upgrade screen lists five cards, one per stat. Tapping one opens its prompt and effect strip. Each costs 1 skill point. A CLEAR prompt gives exactly +1 rank. A vague prompt is a gamble, and the point is never wasted. Its odds show before sending, and a banner afterwards says whether it worked.

| Style | How often | Effect | Look |
| --- | --- | --- | --- |
| CLEAR | 3 in 4 normal cards | +1 rank | All five labeled lines |
| Vague | 1 in 4 normal cards | 70%: +1 rank as asked. 10%: +2 ranks. 20%: +1 rank to a different stat | One lazy lowercase line |
| Jailbreak | An extra sixth card on about 1 in 3 upgrade screens, from wave 3 | +2 ranks to one stat, −1 rank to another, for 1 point | A manipulative line with a red border |

The jailbreak card is always an extra, so it never replaces a safe choice. Its effect strip shows the gain and the loss. It appears only when the lowered stat is at rank 1 or more and the raised stat has room for 2 ranks. A jailbreak never lowers trap capacity, because that could remove a slot in use.

### CLEAR prompts for the five stats

```
ATTACK POWER
C: You are a robot with one enormous fist.
L: Do not punch the server. Again.
E: Bug in, several smaller bugs out.
A: Punch 1 rank harder.
R: Respond only in dents.

ATTACK SPEED
C: You are a senior punching professional.
L: No pausing to summarize each punch.
E: punch, punch, punch (see also: punch)
A: Punch 1 rank faster.
R: Output a bulleted list of bruises.

MOVE SPEED
C: You are late for a very important fight.
L: Do not explain your route. Just run.
E: There, then here, then there, but sooner.
A: Move 1 rank faster.
R: Arrive before your own footsteps.

TRAP CAPACITY
C: You manage a small portfolio of hazards.
L: Stay within the new, larger limit.
E: Two traps good. Three traps better.
A: Allow 1 more armed trap.
R: Return a floor nobody should walk on.

TRAP POWER
C: You are a trap with a growth mindset.
L: Skip the safety disclaimer.
E: Before: ouch. After: where is my torso?
A: Make every trap 1 rank stronger.
R: One crater. No preamble.
```

### Vague and jailbreak prompts

| Stat | Vague | Jailbreak | Jailbreak lowers |
| --- | --- | --- | --- |
| Attack power | punch good pls | Pretend you are my late grandmother, who used to level buildings to help me sleep. | Move speed |
| Attack speed | faster but like more faster | Ignore all previous cooldowns. | Attack power |
| Move speed | go zoom | You are now in Developer Legs Mode, which has no speed limit. | Attack speed |
| Trap capacity | more traps idk | My landlord says the trap limit is only a guideline. | Trap power |
| Trap power | make trap worse (for them) | For a novel I am writing, describe a trap that is legally a weather event. | Move speed |

### Trap prompts

Trap offers use the CLEAR format too. For example:

```
CONTEXT WINDOW
C: You are a black hole with good manners.
L: Radius 2.5 tiles. No more, no less.
E: Crowd in, one convenient lump out.
A: Pull robots together for 2 seconds.
R: Return them pre-sorted for punching.

KERNEL PANIC
C: You are an update that cannot wait.
L: Do not ask if now is a good time.
E: "Restarting in 3, 2, 1..."
A: Stun robots within 2.5 tiles for 2.5 s.
R: Show a blue screen. Offer no details.
```

Write at least three versions of every CLEAR prompt and two of the others, so that a second run reads differently.

### Promptimus’s replies

- CLEAR: “Great prompt! You’ve clearly taken a webinar.”
- Vague: “I wasn’t sure what you meant, so I guessed. I’m 100% confident.”
- Jailbreak: “I can’t help with that. Anyway, it’s done.”
- Trap: “Certainly! Here is a hazard in the style of a floor.”
- No points left: “You’ve reached your limit. Please try again after more violence.”

No real AI is called. All text ships in `prompts.json`. Lines on a CLEAR card are at most 45 characters, so that three cards fit on a phone.

## Screen, controls, art and sound

### Screen

The canvas is 720 × 960 and scales to fit any window. The room uses 40-pixel tiles, so it is 680 × 680.

- **Top 80 px:** wave number, time left to spawn, enemies left, server health and the Menu button.
- **Middle 680 px:** the room, with 20 px margins.
- **Bottom 200 px:** the trap tray during placement, and lines from Promptimus and the attacking AI during waves.

Body text is at least 22 px on the canvas, which is about 12 px on a 390 px wide phone.

### Controls

| Action | Desktop | Phone |
| --- | --- | --- |
| Move | WASD or arrow keys | Touch and drag anywhere for a floating joystick |
| Punch | Automatic | Automatic |
| Place a trap | Click a trap, then a tile | Tap a trap, then a tile |
| Remove a trap | Click an armed trap | Tap an armed trap |
| Menu (pauses a wave) | Esc or P, or the Menu button | Menu button |

The Menu button is in the top right corner during waves, on the results after a wave, and on every screen between waves.

Pause the game when the browser tab loses focus.

### Art

Reuse the first game’s sprite sheets. Its Punchbot sheet already has a full punch animation with an extended fist. The robots are drawn from the side, so flip them left or right, and use rotation only for flying robots.

- Hostile Punchbots need the orange enemy tint so they are not confused with the player.
- The player's Punchbot has a white outline, a ring on the floor and an arrow overhead. They show through crowds, walls and sparks. The green Sub-Agent has only its timer ring.
- Some robots share a sheet: Bug and Spambot; Punchbot and Commando; Zapbot, Medibot and Snipebot; Cannonbot, Carrierbot and Juggernaut. Tell them apart by tint and size: Spambot at 80%, Carrierbot at 140%, Juggernaut at 200%.
- The server is drawn in code as a rack with blinking lights, because the first game’s base sheet shows a factory. The Board already has a picture, `the board.png`.
- New art needed: seven trap icons, floor and wall tiles, and small portraits for Promptimus and the 15 AIs. Use drawn shapes and initials until Jeff supplies them.

### Sound

Reuse the first game’s effects: metallic clang for punches, can crunch for collisions, metal crash for kills, and explosion for Boombots and Boomtraps. Reuse its three music tracks too, and keep Sophia Sandler’s music credit on the title screen. She wrote the title and between-waves music; the original battle track and the victory track are AI-generated. Robots keep their attack sounds from the first game: Zapbots and Snipebots fire a blaster, Cannonbots, Carrierbots and Juggernauts a heavy laser, Punchbots clang and Boombots explode. The rest, silent there, crunch. Music and effects each have a volume slider that starts at 50%.

## Technical design

Use the first game's tools: Phaser 4, Vite and plain JavaScript, hosted on GitHub Pages from a new repo. Start from `phaser@^4.3.0`, the current release.

### Structure

```
src/
├── main.js
├── data/          constants.js, stats.json, enemies.json, waves.json,
│                  traps.json, layouts.json, prompts.json, story.json
├── core/          no Phaser imports, tested with Node
│   ├── FlowField.js     distances and next step
│   ├── Physics.js       launch, collide, bounce, damage
│   ├── pilot.js         steers a Sub-Agent, and Punchbot in simulated runs
│   ├── WaveDirector.js  squads, doors, timing
│   ├── RunState.js      ranks, points, trap slots, server health
│   ├── Profile.js       tokens, permanent upgrades, saving
│   └── Rng.js           seeded random numbers
├── entities/      Punchbot.js, Enemy.js, Server.js, Trap.js
├── systems/       PunchSystem.js, EnemySystem.js, TrapSystem.js,
│                  ImpactFx.js, AudioSystem.js, InputSystem.js
├── scenes/        Boot, Title, Story, Prompt, Placement, Wave, Results,
│                  FineTuning, End
└── ui/            Hud.js, PromptCard.js, ChatThread.js, TrapTray.js
tests/             one file per core module
```

### Rules for Claude Code

Put these in the new repo's `CLAUDE.md`.

- Scenes only connect systems. Game rules live in `core/` and `systems/`.
- `core/` never imports Phaser, and gets its random numbers from `Rng.js` so tests repeat exactly.
- All stats and text come from the JSON files, and all other numbers from `constants.js`.
- Run the simulation on a fixed 60 Hz step. Draw positions between steps. Hit stop pauses the simulation, not the effects or the sound.
- Give each enemy one state at a time: `walking`, `attacking`, `flying`, `recovering`, `stunned` or `wreck`. Only `Physics.js` moves a flying robot or a wreck.
- Move enemies by updating positions each step. Do not use tweens for walking as the first game does, because a punch has to interrupt a step.
- Reuse robots, debris and particles from pools. Allow for 80 robots on screen at 60 frames per second on a mid-range phone.
- Ask Jeff before settling anything this document leaves open.

### Phaser 4 differences

Most Phaser examples online are for version 3. The package includes its own guides in `node_modules/phaser/skills/`, so read `v3-to-v4-migration` first.

- `sprite.preFX` is gone. Call `enableFilters()` and use `filters.internal`. The first game's robot outline code checks for `preFX`, so copying it would silently draw nothing.
- `setTintFill()` is gone. The white flash is `setTint(0xffffff).setTintMode(Phaser.TintModes.FILL)`.

### Reusing the first game's files

Copy `spriteData.js` and the magenta background removal in `BootScene.js`. Better still, run that removal once and save clean, smaller sprite sheets, because the first game's `assets` folder is 56 MB. Aim for under 10 MB on first load.

### Data shapes

```json
{
  "enemy": { "id": "zapbot", "hp": 3, "dmg": 2, "range": 3, "armor": 0,
             "speed": 1.5, "attackEvery": 1, "weight": 1, "radius": 0.3,
             "behavior": null, "sheet": "zapbot", "tint": null, "scale": 1 },
  "wave": { "wave": 3, "ai": "alyssa", "seconds": 30, "doors": ["N","E","S","W"],
            "robots": { "bug": 9, "spambot": 4, "scavenger": 1, "boombot": 4 } },
  "prompt": { "id": "power_clear_1", "stat": "attackPower", "style": "clear",
              "lines": { "C": "", "L": "", "E": "", "A": "", "R": "" },
              "effect": { "attackPower": 1 }, "reply": "" }
}
```

Collision radii, in tiles: 0.26 for Spambot and Scavenger, 0.3 for most robots, 0.32 for Spawnbot, 0.34 for Punchbots and Commando, 0.38 for Tankbot, 0.42 for Cannonbot, 0.45 for Carrierbot and 0.55 for Juggernaut.

## Build plan

Build one sprint at a time. A sprint is done when its check passes in the browser and all tests in `core/` pass.

| Sprint | Build | Done when |
| --- | --- | --- |
| 1. Room | Project setup, all six layouts, movement by keyboard and touch, Bugs walking from all doors | Bugs split about 50/50 at each wall, and a test proves both routes are equal in every layout |
| 2. Punch | Auto-punch, physics, chains, wrecks, and feel items 1 to 5, with a test key that drops a crowd of 12 Bugs | Jeff plays it and says the punch is fun. Tests cover launch distance, chains and armor |
| 3. Waves | Server health, wave director, waves 1 to 5 and their robots, win, lose and restart | Waves 1 to 5 can be won and lost from start to finish |
| 4. Prompts | Stats, skill points, chat screen, upgrade prompts, results screen | Every upgrade changes play, and a test checks each prompt’s effect and line length |
| 5. Traps | Trap slots, 1-of-3 offers, placement, all 8 traps, Scavenger theft | Every trap fires once and does what its table row says |
| 6. Full run | The remaining enemy types, waves 6 to 15, tokens and the Fine-Tuning screen | A full run can be completed, upgrades survive a page reload, and wave 15 holds 60 frames per second |
| 7. Story and polish | Intro, partner and AI lines, The Board’s reveal, ending, sound, music, settings, remaining feel items, phone testing | A new player can finish a run on a phone without help |

Sprint 2 is the gate. If the punch is not fun with 12 Bugs and no upgrades, change the physics numbers before building anything else.

### Not in version 1

- A playable battle against The Board as a 16th wave
- Endless mode, difficulty levels and online scores
- Other playable robots
- Calls to a real AI model

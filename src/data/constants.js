// Every number that is not a stat lives here. Distances are in tiles and times in seconds
// unless a name says PX or MS.

export const COLS = 17;
export const ROWS = 17;
export const SERVER_MIN = 7;          // first tile of the 3x3 server, on both axes
export const SERVER_MAX = 9;

// ── Simulation ────────────────────────────────────────────────────────────────
export const STEP = 1 / 60;
export const MAX_FRAME_MS = 100;      // longest frame the simulation tries to catch up on

export const PHYSICS = {
  substeps: 4,
  friction: 12,                       // tiles/s² lost while flying
  bounce: 0.8,
  plowWeight: 3,                      // weight bonus of the robot that was punched
  chainBoost: 1.15,
  chainBoostLinks: 4,
  wallKeep: 0.5,
  launchSpeed: 2,                     // a struck robot faster than this flies too
  damageSpeed: 3,                     // slower impacts do no damage
  damagePerSpeed: 0.25,
  hitterDamageShare: 0.5,
  minDamage: 1,
  stopSpeed: 0.8,
  recoverTime: 0.35,
  gapRadius: 0.48,                    // walls treat bigger robots as this size, so they fit through doors
  doorDepth: 0.3,                     // this close to the outer edge counts as out of the door
};

export const PUNCH = {
  reach: 0.95,                        // from Punchbot's center to the target's edge
  reachSlack: 0.35,                   // the target may move this far during the wind-up
  windup: 0.05,
  poseTime: 0.16,
  recoil: 2.2,                        // tiles/s Punchbot slides back after a hit
};

export const PLAYER = { radius: 0.34, accel: 40, startX: 8.5, startY: 5.6 };

export const ENEMY = {
  lane: 0.2,                          // how far robots spread out from the middle of a tile
  arrive: 0.06,
  attackGap: 0.12,
  crowdReach: 1.2,                    // a robot stuck behind others attacks from this far
  stuckTime: 0.5, stuckMove: 0.15,    // moved less than this in that time: try something else
  leaveGap: 0.3,                      // pushed this much further away, a robot walks back
  dropWarn: 1, dropSteps: 4,          // a Commando's shadow, and how far from the server it lands
  hatchWarn: 0.7,                     // a Spawnbot opens this long before it bursts
  windup: 0.4,                        // from arriving to the first hit
  brawlEvery: 0.8, brawlSight: 4,     // seeing things: time between blows, and how far they look for a victim
  separation: 3,                      // tiles/s that overlapping walkers push apart
  maxOnScreen: 80,
};

export const WAVE = {
  squadBase: 3, wavesPerExtra: 2.5, squadMax: 9,
  squadGap: 0.3,                      // between robots of one squad
  spawnShare: 0.9,                    // squads are spread over this much of the wave
  warn: 1.5,                          // door alarm before each squad
  intro: 2.5,                         // quiet time before the clock starts
  healthPerWave: 0.04,
};

export const RUN = { serverHealth: 100, repair: 25, regenEvery: 2, layoutEvery: 5, pointsPerWave: 2, tokensPerWave: 1, tokensForWinning: 5 };

export const TRAP = {
  offers: 3,
  pullSpeed: 4, clump: 0.15, holdTime: 0.1,       // Context Window
  shoveGap: 0.12, shovePush: 0.35,                // Prompt Injection
  grabReach: 0.35, doorReach: 0.4,
  tapReach: 1.1,                                  // placing: how far a finger may be from a free tile
};

// How a Punchbot without a player picks a robot: a lower cost comes first.
export const PILOT = { stand: 0.8, ease: 0.15, dmgWeight: 0.2, farWeight: 0.3, partnerReach: 1.6, partnerCost: 2 };

export const VAGUE = { bonus: 0.1, misread: 0.2 };            // chances. Otherwise it works as asked
export const UPGRADE = { cost: 1, clearShare: 0.75, jailbreakShare: 1 / 3, jailbreakFromWave: 3, clearLineMax: 45 };

// ── Screen ────────────────────────────────────────────────────────────────────
export const TILE_PX = 40;
export const CANVAS_W = 720;
export const CANVAS_H = 960;
export const ROOM_X = 20;
export const ROOM_Y = 80;
export const PANEL_Y = 768;
export const HUD_H = 62;
export const MENU_BUTTON = { w: 104, h: 52, right: 20, y: 5 };
export const MIN_TEXT = 22;
export const FONT = "'Share Tech Mono', 'Courier New', monospace";

export const TITLE_FONT = 'Russo One';      // headings only, bundled with the game

export const SPRITE = { cellW: 160, cellH: 144, cols: 6, playerScale: 0.52, enemyScale: 0.35, feetPx: 12 };
export const ANIM = {
  walkFps: 9, attackFps: 8,
  attack: { spawnbot: [6], cannonbot: [6, 7, 9], floatbot: [6, 7, 8, 9], boombot: [6, 7], scavenger: [6, 7, 10] },   // other sheets use 6 to 10
};

export const COLOR = {
  bg: 0x0d1018, floorA: 0x2a3040, floorB: 0x272d3c, seam: 0x1d2230,
  wallTop: 0x6d7a94, wallEdge: 0x8f9db8, wallFront: 0x3d465a, wallShade: 0x12151e,
  outerTop: 0x39425a, door: 0xffb52e, doorFloor: 0x4a3a22,
  rack: 0x1b2438, rackEdge: 0x4fd8ff, ledOff: 0x1f4a44, cable: 0x1c5a72,
  text: '#e8eefc', dim: '#8f9db8', accent: '#ffb52e', good: '#5dffb0', bad: '#ff6a5a',
  button: 0x1b2438, buttonOn: 0x2c4a7a, buttonEdge: 0x4a5a7c,
  hit: 0xfff3c4, spark: 0xffd23e, ember: 0xff6a2b, smoke: 0x9aa4b8, scrap: 0xa9b4c8, aim: 0xffd23e,
  health: 0x5dffb0, healthLow: 0xffb52e, healthDire: 0xff4a4a, scrim: 0x070910,
  stunned: 0x7fb4ff, deluded: 0xff7ad9, slowed: 0xb8c4d8, lit: 0xffd23e, route: 0xffb52e,
  player: 0xffffff, playerGlow: 0xbfe9ff, darkText: '#0d1018', main: 0xffb52e, mainOn: 0xffd98a,
  untinted: 0xffffff, enemy: 0xffa07c, wreck: 0x6a5a55,
  shadow: 0x000000, scorch: 0x0a0c12,
};

export const BOSS_BAR = { w: 130, h: 14, edge: 3, gap: -20, minY: ROOM_Y + 6 };
// What sets the player's Punchbot apart. The outline and arrow are drawn over every robot and wall.
export const MARKER = {
  outline: 9,                         // thickness in sprite sheet pixels
  arrowGap: 6, arrowBob: 4, minY: HUD_H + 8,
  ringW: 64, ringH: 32, pulseMs: 900,
  introMs: 1400, introFrom: 6,        // at the start of a wave a ring closes in on him from this many times its size
};
export const DEPTH = { floor: 0, decal: 1, shadow: 2, trap: 1.8, aim: 3, actors: 10, fx: 2000, hud: 3000, stick: 3100, overlay: 3200, menuButton: 3300 };

// ── Impact effects ────────────────────────────────────────────────────────────
export const FX = {
  freezeHitMs: 50, freezeKillMs: 90, freezeChainMs: 130, freezeChainAt: 5,
  freezeBudgetMs: 200, freezeWindowMs: 1000,
  flashMs: 60, squashMs: 140, squash: 0.45,
  shakeMinPx: 3, shakePerLinkPx: 1.1, shakeMaxPx: 10, shakeMinMs: 80, shakeMaxMs: 200,
  spinPerSpeed: 1.5, liftPx: 16, liftSpeed: 8, trailEveryMs: 28, streakSpeed: 9,
  scrapMin: 6, scrapMax: 12, sparks: 10, maxDecals: 150,
  bigImpact: 6, crackSpeed: 6,
  ringMs: 220, chainHoldMs: 1100,
  floatPx: 20,
  doorFlashMs: 1500, serverFlashMs: 160, serverShakePx: 5,
  endDelayMs: 1300,                   // from the last blow to the results
  punchVolume: 0.45, attackVolume: { crunch: 0.35, clang: 0.075, pew: 0.45, laser: 0.3 },
  soundGapMs: 28, pitchStep: 0.07, pitchMax: 2,
};

// ── Title, How to Play and victory pictures ───────────────────────────────────
export const STAGE = { windupMs: 130, poseMs: 240, flyMs: 520, spins: 2.5, hopPx: 70 };
export const TITLE = { crowdGapMs: 500, stepMs: 900, darkTint: 0x56627c };
export const VICTORY = { rays: 14, raySpeed: 9, countMs: 900, rowGapMs: 380, firstRowMs: 900, confetti: 45 };

export const CHAIN_RATINGS = [
  { at: 12, text: "I'm sorry, I can't assist with that" },
  { at: 8, text: "Let's delve in" },
  { at: 5, text: 'Certainly!' },
  { at: 3, text: 'Great question!' },
];

export const STICK = { deadPx: 8, fullPx: 56 };
export const CHAT = { typeMs: 600, aboutChoice: 0.5 };   // share of replies about the stat or trap itself
export const TALK = {
  holdMs: 4500,                       // a line stays at least this long before the next one replaces it
  typingMs: 1500, half: 0.5, low: 0.25,
  gapMs: 900, readMsPerLetter: 30, firstMs: 300, skipGuardMs: 250,             // story scenes
};
// The attacking AI: its screen beside the chat, its entrance across the room, and when it taunts again (shares of the wave).
export const AI_SCREEN = { x: 628, y: PANEL_Y + 10, size: 138, moodMs: 1100, talkMs: 1800, hurtChain: 5 };
export const AI_ENTRANCE = { y: 496, h: 206, face: 170, inMs: 260, holdMs: 3300, outMs: 240 };
export const TAUNT_AT = [0.35, 0.7];
export const MUSIC = {
  volume: { title: 1, battle: 0.7, victory: 1 }, quiet: 0.35,       // quiet: share left while paused
};
export const CLEAR_NAMES = { C: 'Context', L: 'Limits', E: 'Example', A: 'Action', R: 'Result' };
export const SAVE_KEY = 'rr2_settings';
export const PROFILE_KEY = 'rr2_profile';
export const RETIRED = { reroll: [6], context: [8], honeypot: [4] };  // upgrades that are gone: what they cost is paid back
export const RETIRED_TRAPS = ['honeypot'];                 // taken out of saved runs
export const RUN_KEY = 'rr2_run';
export const RUN_VERSION = 1;          // raise it when an old saved run would no longer work

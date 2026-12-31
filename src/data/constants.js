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
  separation: 3,                      // tiles/s that overlapping walkers push apart
  maxOnScreen: 80,
};

export const PLAYTEST = {
  crowdSize: 12,
  crowdSpacing: 0.72,
  crowdDistance: 3,
  squadSize: 6,
  squadGap: 0.3,
  squadEvery: 5,
  seed: 1,
};

// ── Screen ────────────────────────────────────────────────────────────────────
export const TILE_PX = 40;
export const CANVAS_W = 720;
export const CANVAS_H = 960;
export const ROOM_X = 20;
export const ROOM_Y = 80;
export const PANEL_Y = 768;
export const FONT = "'Share Tech Mono', 'Courier New', monospace";

export const SPRITE = { cellW: 160, cellH: 144, cols: 6, playerScale: 0.52, enemyScale: 0.35, feetPx: 12 };
export const ANIM = { walkFps: 9, attackFps: 8 };

export const COLOR = {
  bg: 0x0d1018, floorA: 0x2a3040, floorB: 0x272d3c, seam: 0x1d2230,
  wallTop: 0x6d7a94, wallEdge: 0x8f9db8, wallFront: 0x3d465a, wallShade: 0x12151e,
  outerTop: 0x39425a, door: 0xffb52e, doorFloor: 0x4a3a22,
  rack: 0x1b2438, rackEdge: 0x4fd8ff, ledOn: 0x5dffb0, ledOff: 0x1f4a44, cable: 0x1c5a72,
  text: '#e8eefc', dim: '#8f9db8', accent: '#ffb52e',
  button: 0x1b2438, buttonOn: 0x2c4a7a, buttonEdge: 0x4a5a7c,
  hit: 0xfff3c4, spark: 0xffd23e, ember: 0xff6a2b, smoke: 0x9aa4b8, scrap: 0xa9b4c8, aim: 0xffd23e,
  enemy: 0xffa07c, wreck: 0x6a5a55,
  shadow: 0x000000, scorch: 0x0a0c12,
};

export const DEPTH = { floor: 0, decal: 1, shadow: 2, aim: 3, actors: 10, fx: 2000, hud: 3000, stick: 3100 };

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
  dropInMs: 260, dropInPx: 260,
  soundGapMs: 28, pitchStep: 0.07, pitchMax: 2,
};

export const CHAIN_RATINGS = [
  { at: 12, text: "I'm sorry, I can't assist with that" },
  { at: 8, text: "Let's delve in" },
  { at: 5, text: 'Certainly!' },
  { at: 3, text: 'Great question!' },
];

export const STICK = { deadPx: 8, fullPx: 56 };
export const SAVE_KEY = 'rr2_settings';

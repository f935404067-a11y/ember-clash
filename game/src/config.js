// Ember Clash — shared constants: the stage, the fighters and every move.
// One file, one job: numbers the rest of the game reads, nothing else.

// Logical stage size. The canvas scales this to the window; the fight always
// plays in the same coordinates so replays and screenshots match.
export const FIELD = { width: 960, height: 540, groundY: 452 };

// Timing runs at a fixed 60 steps a second.
export const STEP = 1 / 60;
export const ROUND_TIME = 60; // seconds on the round clock
export const ROUNDS_TO_WIN = 2;

export const FIGHTER = {
  width: 54,
  height: 118,
  walkSpeed: 260, // px per second
  dashSpeed: 620,
  dashTime: 0.16, // seconds
  jumpSpeed: 760, // px per second upward
  gravity: 2100, // px per second squared
  maxHealth: 100,
  maxMeter: 100,
  specialCost: 50,
};

// A move: how long it lasts, when it can hit, how far it reaches, what it does.
export const MOVES = {
  jab: {
    name: 'Ember Jab',
    startup: 0.07, active: 0.08, recover: 0.14,
    range: 74, damage: 6, chip: 1, hitstop: 0.06, pushback: 150,
    meterGain: 8, height: 62, arc: 0,
  },
  heavy: {
    name: 'Gale Kick',
    startup: 0.16, active: 0.1, recover: 0.3,
    range: 108, damage: 13, chip: 2, hitstop: 0.09, pushback: 320,
    meterGain: 12, height: 58, arc: 0,
  },
  special: {
    name: 'Rising Flame',
    startup: 0.12, active: 0.18, recover: 0.38,
    range: 92, damage: 22, chip: 3, hitstop: 0.13, pushback: 520,
    meterGain: 0, height: 150, arc: 1, launch: 620,
  },
};

// The two fighters: same skeleton, different silhouette, colours and reach.
export const FIGHTERS = [
  {
    id: 'kiko',
    name: 'KIKO',
    title: 'the Ember Fox',
    body: '#e8632c', dark: '#8f2f10', light: '#ffb347', accent: '#ffd23e',
    skin: '#f6c89f', hair: '#d94f1e',
    reachBonus: 0, speedBonus: 22, // fox: quicker feet, shorter arms
    specialName: 'Rising Flame',
    specialColor: '#ff7a1a',
    taunt: 'Catch me if you can!',
  },
  {
    id: 'sora',
    name: 'SORA',
    title: 'the Gale Crane',
    body: '#2c7fb8', dark: '#123f63', light: '#9fd8ff', accent: '#e8f6ff',
    skin: '#f2e6d8', hair: '#e8f6ff',
    reachBonus: 16, speedBonus: -14, // crane: longer reach, slower feet
    specialName: 'Cyclone Strike',
    specialColor: '#7fd4ff',
    taunt: 'The wind answers only me.',
  },
];

// Where the fighters stand when a round starts.
export const SPAWNS = [
  { x: 250, facing: 1 },
  { x: 710, facing: -1 },
];

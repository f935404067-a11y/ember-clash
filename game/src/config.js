// Ember Clash — shared constants: the stage and the fighters.
// (Each fighter's own moves live in moves.js.)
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

// The two fighters: same skeleton, different silhouette, colours, reach
// and moves (their own jab / heavy / special live in moves.js).
// Kiko is quicker with shorter arms; Sora reaches further but moves slower.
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

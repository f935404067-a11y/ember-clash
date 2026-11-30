// Ember Clash — the CPU opponent: a small state machine that reads the fight
// and answers with intents, the same shape a human keyboard produces.
// It approaches when far, pokes in range, blocks sometimes after being hit,
// jumps over a slow heavy, and spends its meter on a special when it is full.
// Difficulty (easy / normal / hard) sets how fast it re-plans, how often it
// attacks, how often it blocks, and how often it jumps a heavy.

import { FIGHTER } from './config.js';
import { moveFor } from './moves.js';
import { emptyIntent } from './world.js';

export const DIFFICULTIES = ['easy', 'normal', 'hard'];

const DIFFICULTY = {
  easy: { replanMin: 0.8, replanVar: 0.9, jab: 0.12, heavy: 0.1, special: 0.18, block: 0.1, jumpHeavy: 0.04, dash: 0.03 },
  normal: { replanMin: 0.4, replanVar: 0.7, jab: 0.25, heavy: 0.2, special: 0.35, block: 0.2, jumpHeavy: 0.1, dash: 0.08 },
  hard: { replanMin: 0.22, replanVar: 0.45, jab: 0.42, heavy: 0.32, special: 0.5, block: 0.32, jumpHeavy: 0.22, dash: 0.16 },
};

// Per-fighter memory the AI keeps between ticks.
export function makeBrain(difficulty = 'normal') {
  return {
    plan: 'approach', planTime: 0, blockUntil: 0, lastX: 0, stuck: 0,
    difficulty: DIFFICULTIES.includes(difficulty) ? difficulty : 'normal',
  };
}

export function cpuIntent(match, me, foe, brain, time) {
  const intent = emptyIntent();
  const dx = foe.x - me.x;
  const dist = Math.abs(dx);
  const dir = dx >= 0 ? 1 : -1;
  const rng = match.rng;
  const tune = DIFFICULTY[brain.difficulty];
  const jab = moveFor(me.def, 'jab');
  const heavy = moveFor(me.def, 'heavy');
  const special = moveFor(me.def, 'special');

  brain.planTime -= 1 / 60;
  if (brain.planTime <= 0) {
    // Re-pick a plan, weighted by the situation; harder brains re-plan faster.
    const roll = rng();
    if (me.health < 30 && roll < 0.3) brain.plan = 'retreat';
    else if (dist > 190) brain.plan = 'approach';
    else if (me.meter >= FIGHTER.specialCost && roll < tune.special) brain.plan = 'special';
    else if (roll < 0.55) brain.plan = 'poke';
    else if (roll < 0.75) brain.plan = 'heavy';
    else brain.plan = 'block';
    brain.planTime = tune.replanMin + rng() * tune.replanVar;
  }

  // Getting hit teaches caution: block briefly after a hit lands on us.
  if (me.state === 'hit') brain.blockUntil = time + 0.25;
  if (time < brain.blockUntil) {
    intent.block = true;
    return intent;
  }

  // Never walk off the stage edge while retreating.
  if (brain.plan === 'retreat') {
    intent.move = -dir;
    if (rng() < 0.01) intent.jump = true;
    return intent;
  }

  if (brain.plan === 'approach') {
    intent.move = dir;
    if (dist < 120 && rng() < tune.dash) intent.dash = dir;
    if (foe.state === 'attack' && foe.move === 'heavy' && rng() < tune.jumpHeavy) intent.jump = true;
    return intent;
  }

  if (brain.plan === 'poke') {
    if (dist > jab.range + 10) intent.move = dir;
    else if (rng() < tune.jab) intent.jab = true;
    else intent.block = rng() < tune.block;
    return intent;
  }

  if (brain.plan === 'heavy') {
    if (dist > heavy.range) intent.move = dir;
    else if (rng() < tune.heavy) intent.heavy = true;
    return intent;
  }

  if (brain.plan === 'special') {
    if (dist > special.range) intent.move = dir;
    else intent.special = true;
    return intent;
  }

  // 'block': hold block, and punish a whiffed heavy with a jab.
  intent.block = true;
  if (foe.state === 'attack' && foe.move === 'heavy' && dist < 130 && rng() < tune.jab) {
    intent.block = false;
    intent.jab = true;
  }
  return intent;
}

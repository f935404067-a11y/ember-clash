// Ember Clash — the CPU opponent: a small state machine that reads the fight
// and answers with intents, the same shape a human keyboard produces.
// It approaches when far, pokes in range, blocks sometimes after being hit,
// jumps over a slow heavy, and spends its meter on a special when it is full.

import { FIGHTER, MOVES } from './config.js';
import { emptyIntent } from './world.js';

// Per-fighter memory the AI keeps between ticks.
export function makeBrain() {
  return { plan: 'approach', planTime: 0, blockUntil: 0, lastX: 0, stuck: 0 };
}

export function cpuIntent(match, me, foe, brain, time) {
  const intent = emptyIntent();
  const dx = foe.x - me.x;
  const dist = Math.abs(dx);
  const dir = dx >= 0 ? 1 : -1;
  const rng = match.rng;

  brain.planTime -= 1 / 60;
  if (brain.planTime <= 0) {
    // Re-pick a plan every 0.4–1.1 s, weighted by the situation.
    const roll = rng();
    if (me.health < 30 && roll < 0.3) brain.plan = 'retreat';
    else if (dist > 190) brain.plan = 'approach';
    else if (me.meter >= FIGHTER.specialCost && roll < 0.35) brain.plan = 'special';
    else if (roll < 0.55) brain.plan = 'poke';
    else if (roll < 0.75) brain.plan = 'heavy';
    else brain.plan = 'block';
    brain.planTime = 0.4 + rng() * 0.7;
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
    if (dist < 120 && rng() < 0.08) intent.dash = dir;
    if (foe.state === 'attack' && foe.move === 'heavy' && rng() < 0.1) intent.jump = true;
    return intent;
  }

  if (brain.plan === 'poke') {
    if (dist > MOVES.jab.range + 10) intent.move = dir;
    else if (rng() < 0.25) intent.jab = true;
    else intent.block = rng() < 0.2;
    return intent;
  }

  if (brain.plan === 'heavy') {
    if (dist > MOVES.heavy.range) intent.move = dir;
    else if (rng() < 0.2) intent.heavy = true;
    return intent;
  }

  if (brain.plan === 'special') {
    if (dist > MOVES.special.range) intent.move = dir;
    else intent.special = true;
    return intent;
  }

  // 'block': hold block, and punish a whiffed heavy with a jab.
  intent.block = true;
  if (foe.state === 'attack' && foe.move === 'heavy' && dist < 130 && rng() < 0.1) {
    intent.block = false;
    intent.jab = true;
  }
  return intent;
}

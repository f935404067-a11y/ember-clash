// Ember Clash — the fight itself: fighter state, movement, attacks, blocking,
// rounds and the match. No drawing here, no input here: step() takes the two
// fighters' intents for one fixed tick and advances the world.

import { FIELD, FIGHTER, FIGHTERS, ROUND_TIME, ROUNDS_TO_WIN, SPAWNS, STEP } from './config.js';
import { moveFor } from './moves.js';
import { makeRng } from './random.js';

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

// One fighter's live state. x is the centre of the feet; y is the feet height
// above the ground (0 = standing on it). facing is 1 (right) or -1 (left).
export function makeFighter(def, spawn) {
  return {
    def, x: spawn.x, y: 0, vx: 0, vy: 0, facing: spawn.facing,
    health: FIGHTER.maxHealth, meter: 0, wins: 0,
    state: 'idle', // idle | walk | jump | dash | attack | block | hit | ko
    move: null, moveTime: 0, hasHit: false,
    blocking: false, dashTime: 0, dashDir: 0,
    hitTime: 0, flash: 0, // flash counts down after taking a hit
  };
}

export function makeMatch(seed, mode) {
  const rng = makeRng(seed);
  return {
    rng, mode, // 'versus' | 'cpu'
    fighters: [makeFighter(FIGHTERS[0], SPAWNS[0]), makeFighter(FIGHTERS[1], SPAWNS[1])],
    phase: PHASE_INTRO, phaseTime: 0,
    round: 1, timeLeft: ROUND_TIME,
    hitstop: 0, shake: 0, slowmo: 0,
    sparks: [], // {x, y, vx, vy, life, maxLife, color, size}
    floats: [], // damage numbers {x, y, text, life, color}
    banner: '', bannerSub: '',
    winner: -1, roundWinner: -1,
    log: [], // short text lines for the status line / debugging
  };
}

function resetPositions(match) {
  match.fighters.forEach((f, i) => {
    const spawn = SPAWNS[i];
    f.x = spawn.x; f.y = 0; f.vx = 0; f.vy = 0; f.facing = spawn.facing;
    f.health = FIGHTER.maxHealth; f.state = 'idle';
    f.move = null; f.moveTime = 0; f.hasHit = false;
    f.blocking = false; f.dashTime = 0; f.hitTime = 0; f.flash = 0;
  });
  match.timeLeft = ROUND_TIME;
  match.sparks = []; match.floats = [];
}

export function startRound(match) {
  resetPositions(match);
  match.phase = PHASE_INTRO;
  match.phaseTime = 0;
  match.banner = `ROUND ${match.round}`;
  match.bannerSub = 'Ready…';
}

export function startMatch(match) {
  match.fighters.forEach((f) => { f.wins = 0; f.meter = 0; });
  match.round = 1;
  match.winner = -1;
  startRound(match);
}

// --- intents ---------------------------------------------------------------
// An intent is what one fighter wants this tick:
// { move: -1|0|1, jump: bool, block: bool, jab: bool, heavy: bool,
//   special: bool, dash: -1|0|1 } — edge-triggered fields are consumed once.
export function emptyIntent() {
  return { move: 0, jump: false, block: false, jab: false, heavy: false, special: false, dash: 0 };
}

function moveDef(fighter, name) { return moveFor(fighter.def, name); }

// Does attacker's active hitbox overlap defender right now?
function attackHits(att, def, move) {
  const reach = move.range + att.def.reachBonus;
  const ax = att.x + att.facing * reach * 0.5;
  const aw = reach;
  const dx = def.x - att.x;
  // Must be in front, within reach, and vertically overlapping the move.
  if (Math.sign(dx) !== att.facing && Math.abs(dx) > 30) return false;
  const horizontal = Math.abs(dx) < aw / 2 + FIGHTER.width / 2;
  const defTop = def.y + FIGHTER.height;
  const attTop = att.y + (move.arc ? move.height : FIGHTER.height * 0.6);
  const vertical = def.y < attTop && defTop > att.y + 10;
  return horizontal && vertical;
}

function landHit(match, att, def, move) {
  // A block only counts when the defender is standing, holding block, and
  // facing the attacker.
  const isBlock = def.blocking && def.state === 'block' && def.y === 0
    && def.facing === Math.sign(att.x - def.x);
  const damage = isBlock ? move.chip : move.damage;
  def.health = Math.max(0, def.health - damage);
  def.flash = 0.18;
  if (isBlock) {
    def.state = 'block';
    def.hitTime = 0.12;
    spawnSparks(match, def.x - def.facing * 30, def.y + 80, 10, '#9fd8ff');
    match.log.push(`${def.def.name} blocks`);
  } else {
    def.state = 'hit';
    def.hitTime = move.damage >= 20 ? 0.45 : 0.3;
    def.vx = att.facing * move.pushback;
    if (move.launch) def.vy = move.launch;
    spawnSparks(match, def.x, def.y + 70, 22, att.def.accent);
    spawnSparks(match, def.x, def.y + 70, 4, '#ffffff');
    match.shake = Math.max(match.shake, move.damage >= 20 ? 9 : 5);
    match.log.push(`${att.def.name} lands ${move.name}`);
  }
  att.meter = Math.min(FIGHTER.maxMeter, att.meter + move.meterGain);
  def.meter = Math.min(FIGHTER.maxMeter, def.meter + move.meterGain * 0.5);
  match.floats.push({
    x: def.x, y: def.y + 130, text: isBlock ? `BLOCK ${damage}` : `${damage}`,
    life: 0.8, color: isBlock ? '#9fd8ff' : '#ffffff',
  });
  match.hitstop = Math.max(match.hitstop, move.hitstop);
  if (def.health <= 0) endRound(match, match.fighters.indexOf(att));
}

function spawnSparks(match, x, y, count, color) {
  for (let i = 0; i < count; i += 1) {
    const a = match.rng() * Math.PI * 2;
    const speed = 120 + match.rng() * 320;
    match.sparks.push({
      x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 60,
      life: 0.25 + match.rng() * 0.25, maxLife: 0.5, color,
      size: 3 + match.rng() * 5,
    });
  }
}

function endRound(match, winnerIndex) {
  match.phase = PHASE_ROUND_END;
  match.phaseTime = 0;
  match.roundWinner = winnerIndex;
  match.fighters[winnerIndex].wins += 1;
  const loser = match.fighters[1 - winnerIndex];
  loser.state = 'ko'; loser.health = 0;
  match.banner = match.timeLeft <= 0 ? 'TIME UP!' : 'K.O.!';
  match.bannerSub = `${match.fighters[winnerIndex].def.name} takes round ${match.round}`;
  match.slowmo = 0.5;
  match.log.push(`Round ${match.round} to ${match.fighters[winnerIndex].def.name}`);
}

function endMatch(match) {
  match.phase = PHASE_MATCH_END;
  match.phaseTime = 0;
  match.winner = match.roundWinner;
  match.banner = `${match.fighters[match.winner].def.name} WINS!`;
  match.bannerSub = match.fighters[match.winner].def.taunt;
}

// --- one fixed tick ----------------------------------------------------------
export function step(match, intents) {
  match.phaseTime += STEP;

  // Hitstop freezes the fighters but lets sparks drift.
  if (match.hitstop > 0) {
    match.hitstop -= STEP;
    updateParticles(match, STEP);
    return;
  }
  const dt = match.slowmo > 0 ? STEP * 0.35 : STEP;
  if (match.slowmo > 0) match.slowmo -= STEP;

  if (match.phase === PHASE_INTRO) {
    if (match.phaseTime > 1.1) {
      match.phase = PHASE_FIGHT;
      match.phaseTime = 0;
      match.banner = 'FIGHT!';
      match.bannerSub = '';
    }
    updateParticles(match, dt);
    return;
  }

  if (match.phase === PHASE_ROUND_END) {
    updateParticles(match, dt);
    if (match.phaseTime > 2.2) {
      if (match.fighters[match.roundWinner].wins >= ROUNDS_TO_WIN) endMatch(match);
      else { match.round += 1; startRound(match); }
    }
    return;
  }

  if (match.phase === PHASE_MATCH_END) {
    updateParticles(match, dt);
    return;
  }

  // PHASE_FIGHT
  match.timeLeft -= dt;
  if (match.timeLeft <= 0) {
    match.timeLeft = 0;
    const [a, b] = match.fighters;
    if (a.health === b.health) { // sudden draw: both lose the round, replay it
      match.banner = 'DRAW';
      match.bannerSub = 'Round replayed';
      startRound(match);
      return;
    }
    endRound(match, a.health > b.health ? 0 : 1);
    return;
  }

  const [f0, f1] = match.fighters;
  stepFighter(match, f0, f1, intents[0], dt);
  stepFighter(match, f1, f0, intents[1], dt);
  keepApart(f0, f1);
  updateParticles(match, dt);
  if (match.shake > 0) match.shake = Math.max(0, match.shake - dt * 30);
}

function stepFighter(match, me, foe, intent, dt) {
  if (me.flash > 0) me.flash -= dt;
  if (me.state === 'ko') return;

  // Face the opponent when standing on the ground and not mid-attack.
  if (me.y === 0 && me.state !== 'attack') me.facing = foe.x >= me.x ? 1 : -1;

  if (me.state === 'hit') {
    me.hitTime -= dt;
    if (me.hitTime <= 0 && me.y === 0) me.state = 'idle';
  } else if (me.state === 'attack') {
    me.moveTime += dt;
    const move = moveDef(me, me.move);
    const total = move.startup + move.active + move.recover;
    if (!me.hasHit && me.moveTime >= move.startup && me.moveTime <= move.startup + move.active) {
      if (attackHits(me, foe, move)) {
        me.hasHit = true;
        landHit(match, me, foe, move);
      }
    }
    if (me.moveTime >= total) { me.state = 'idle'; me.move = null; }
  } else {
    // Idle / walk / jump / dash / block: read the intent.
    me.blocking = intent.block && me.y === 0;
    if (me.blocking) {
      me.state = 'block'; me.vx = 0;
    } else if (intent.dash !== 0 && me.y === 0 && me.dashTime <= 0) {
      me.state = 'dash'; me.dashTime = FIGHTER.dashTime; me.dashDir = intent.dash;
    } else if (intent.jump && me.y === 0) {
      me.vy = FIGHTER.jumpSpeed; me.y += 1; me.state = 'jump';
    } else if (intent.special && me.meter >= FIGHTER.specialCost && me.y === 0) {
      startAttack(me, 'special');
      me.meter -= FIGHTER.specialCost;
    } else if (intent.heavy && me.y === 0) {
      startAttack(me, 'heavy');
    } else if (intent.jab && me.y === 0) {
      startAttack(me, 'jab');
    } else if (me.y === 0) {
      me.state = intent.move !== 0 ? 'walk' : 'idle';
      me.vx = intent.move * (FIGHTER.walkSpeed + me.def.speedBonus);
    }
  }

  // Dash movement overrides walk speed while it lasts.
  if (me.state === 'dash') {
    me.dashTime -= dt;
    me.vx = me.dashDir * FIGHTER.dashSpeed;
    if (me.dashTime <= 0) { me.state = 'idle'; me.vx = 0; }
  }

  // Gravity and floor.
  if (me.y > 0 || me.vy !== 0) {
    me.vy -= FIGHTER.gravity * dt;
    me.y += me.vy * dt;
    if (me.y <= 0) {
      me.y = 0; me.vy = 0;
      if (me.state === 'jump') me.state = 'idle';
      if (me.state === 'hit' && me.hitTime <= 0) me.state = 'idle';
    }
  }

  // Horizontal movement, clamped to the stage.
  me.x += me.vx * dt;
  const half = FIGHTER.width / 2;
  me.x = Math.max(half + 8, Math.min(FIELD.width - half - 8, me.x));
  if (me.state !== 'dash' && me.state !== 'hit') me.vx = 0;
}

function startAttack(me, name) {
  me.state = 'attack';
  me.move = name;
  me.moveTime = 0;
  me.hasHit = false;
  me.vx = 0;
}

function keepApart(a, b) {
  const min = FIGHTER.width * 0.9;
  const dx = b.x - a.x;
  if (Math.abs(dx) < min && a.y < 130 && b.y < 130) {
    const push = (min - Math.abs(dx)) / 2;
    const dir = dx >= 0 ? 1 : -1;
    a.x = Math.max(FIGHTER.width / 2 + 8, a.x - push * dir);
    b.x = Math.min(FIELD.width - FIGHTER.width / 2 - 8, b.x + push * dir);
  }
}

function updateParticles(match, dt) {
  match.sparks = match.sparks.filter((s) => {
    s.life -= dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 500 * dt;
    return s.life > 0 && s.y < FIELD.groundY + 40;
  });
  match.floats = match.floats.filter((f) => {
    f.life -= dt;
    f.y += 34 * dt;
    return f.life > 0;
  });
}

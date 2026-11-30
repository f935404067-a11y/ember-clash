// Ember Clash — the screenshot scenes behind ?shot=title|fight|ko|special.
// Each scene plays the real rules forward from a fresh match with the CPU
// autopilot steering both fighters, for a fixed number of ticks from a fixed
// seed, so the frame is what a real game looks like and the same seed always
// gives the same frame. main.js renders one tick after the scene is built.

import { makeMatch, startMatch, step, emptyIntent } from './world.js';
import { cpuIntent, makeBrain } from './ai.js';

const FPS = 60;

// Step `seconds` of CPU-vs-CPU fighting, both fighters steered by the AI.
export function simulate(match, seconds) {
  const brains = [makeBrain(), makeBrain()];
  const steps = Math.round(seconds * FPS);
  for (let i = 0; i < steps; i += 1) {
    const t = i / FPS;
    const intents = [
      cpuIntent(match, match.fighters[0], match.fighters[1], brains[0], t),
      cpuIntent(match, match.fighters[1], match.fighters[0], brains[1], t),
    ];
    step(match, intents);
    if (match.phase === 'matchEnd') break;
  }
  return match;
}

// How photogenic is this frame: live sparks, floating damage, a hit frozen
// in hitstop, and health already taken off a bar.
function frameScore(match) {
  return match.sparks.length * 2 + match.floats.length * 3
    + (match.hitstop > 0 ? 8 : 0)
    + (100 - match.fighters[0].health) + (100 - match.fighters[1].health);
}

function stepBoth(match, brains, i) {
  const t = i / FPS;
  const intents = [
    cpuIntent(match, match.fighters[0], match.fighters[1], brains[0], t),
    cpuIntent(match, match.fighters[1], match.fighters[0], brains[1], t),
  ];
  step(match, intents);
}

// The fight scene, caught at its best frame: pass 1 finds the tick with the
// most sparks and damage numbers in the first 14 seconds, pass 2 replays the
// same seeded match to exactly that tick (deterministic, so it is stable).
function bestFightFrame(seed) {
  let bestTick = 0;
  let bestScore = -1;
  const probe = makeMatch(seed, 'cpu');
  startMatch(probe);
  const probeBrains = [makeBrain(), makeBrain()];
  for (let i = 0; i < 60 * 14; i += 1) {
    stepBoth(probe, probeBrains, i);
    if (probe.phase !== 'fight') continue;
    const score = frameScore(probe);
    if (score > bestScore) { bestScore = score; bestTick = i; }
    if (probe.phase === 'matchEnd') break;
  }
  const match = makeMatch(seed, 'cpu');
  startMatch(match);
  const brains = [makeBrain(), makeBrain()];
  for (let i = 0; i <= bestTick; i += 1) stepBoth(match, brains, i);
  return match;
}

export function buildShotScene(name, seed) {
  const match = makeMatch(seed, 'cpu');
  startMatch(match);
  if (name === 'title') {
    // Title screen over the idle stage: no fight has started.
    return { match, screen: 'title' };
  }
  if (name === 'fight') {
    return { match: bestFightFrame(seed), screen: 'fight' };
  }
  if (name === 'special') {
    // Both meters full, fighters toe to toe: Kiko fires Rising Flame and the
    // frame is caught the instant it lands, mid-launch, sparks everywhere.
    const fighters = match.fighters;
    fighters[0].x = 470; fighters[1].x = 530;
    fighters[0].meter = 100; fighters[1].meter = 100;
    for (let i = 0; i < 60 * 2; i += 1) step(match, [emptyIntent(), emptyIntent()]);
    const brains = [makeBrain(), makeBrain()];
    for (let i = 0; i < 60 * 6; i += 1) {
      const t = i / FPS;
      const p1 = emptyIntent();
      p1.special = true;
      const p2 = cpuIntent(match, fighters[1], fighters[0], brains[1], t);
      step(match, [p1, p2]);
      if (fighters[1].state === 'hit' || match.hitstop > 0) break;
      if (match.phase !== 'fight') break;
    }
    // Let the hitstop pass and the launch lift the foe off the boards, so
    // the frame shows the uppercut landing, not just the wind-up.
    for (let i = 0; i < 11; i += 1) step(match, [emptyIntent(), emptyIntent()]);
    return { match, screen: 'fight' };
  }
  if (name === 'ko') {
    // Fight until a round ends (a K.O.), then hold the banner frame.
    const brains = [makeBrain(), makeBrain()];
    for (let i = 0; i < 60 * 90; i += 1) {
      const t = i / FPS;
      const intents = [
        cpuIntent(match, match.fighters[0], match.fighters[1], brains[0], t),
        cpuIntent(match, match.fighters[1], match.fighters[0], brains[1], t),
      ];
      step(match, intents);
      if (match.phase === 'roundEnd') break;
    }
    // Let the K.O. banner settle for a few frames.
    for (let i = 0; i < 30; i += 1) step(match, [{}, {}].map(() => ({
      move: 0, jump: false, block: false, jab: false, heavy: false, special: false, dash: 0,
    })));
    // Frame the finish: shift both fighters together so the downed loser
    // and the winner stand mid-stage instead of in a corner.
    const mid = (match.fighters[0].x + match.fighters[1].x) / 2;
    const shift = Math.max(-match.fighters[0].x + 60,
      Math.min(480 - mid, 900 - match.fighters[1].x));
    match.fighters.forEach((f) => { f.x += shift; });
    return { match, screen: 'fight' };
  }
  return { match, screen: 'fight' };
}

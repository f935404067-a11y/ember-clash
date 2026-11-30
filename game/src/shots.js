// Ember Clash — the screenshot scenes behind ?shot=title|fight|ko.
// Each scene plays the real rules forward from a fresh match with the CPU
// autopilot steering both fighters, for a fixed number of ticks from a fixed
// seed, so the frame is what a real game looks like and the same seed always
// gives the same frame. main.js renders one tick after the scene is built.

import { makeMatch, startMatch, step } from './world.js';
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

export function buildShotScene(name, seed) {
  const match = makeMatch(seed, 'cpu');
  startMatch(match);
  if (name === 'title') {
    // Title screen over the idle stage: no fight has started.
    return { match, screen: 'title' };
  }
  if (name === 'fight') {
    simulate(match, 7);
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
    return { match, screen: 'fight' };
  }
  return { match, screen: 'fight' };
}

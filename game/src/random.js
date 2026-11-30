// Ember Clash — deterministic random numbers (mulberry32).
// The game seeds one generator per match so AI choices and particles replay
// the same way from the same seed; screenshots use seed 1.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick one of `items` with the generator, or a number in [min, max).
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

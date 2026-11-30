// Ember Clash — the movelist: every fighter's own three moves.
// One file, one job: what each attack does, so the matchup is learnable —
// Kiko is fast with short reach, Sora is slow with long reach, and their
// specials do different things. world.js, ai.js and render.js all read
// moves through moveFor() here, never from a shared table.

// A move: how long it lasts, when it can hit, how far it reaches, what it does.
export const MOVES_BY_FIGHTER = {
  kiko: {
    jab: {
      name: 'Ember Jab', startup: 0.06, active: 0.08, recover: 0.13,
      range: 74, damage: 6, chip: 1, hitstop: 0.06, pushback: 150,
      meterGain: 8, height: 62, arc: 0,
    },
    heavy: {
      name: 'Fox Tail Sweep', startup: 0.14, active: 0.1, recover: 0.26,
      range: 98, damage: 11, chip: 2, hitstop: 0.09, pushback: 300,
      meterGain: 12, height: 48, arc: 0,
    },
    special: {
      name: 'Rising Flame', startup: 0.12, active: 0.18, recover: 0.38,
      range: 92, damage: 22, chip: 3, hitstop: 0.13, pushback: 520,
      meterGain: 0, height: 150, arc: 1, launch: 620,
    },
  },
  sora: {
    jab: {
      name: 'Crane Peck', startup: 0.09, active: 0.08, recover: 0.17,
      range: 92, damage: 5, chip: 1, hitstop: 0.06, pushback: 140,
      meterGain: 8, height: 62, arc: 0,
    },
    heavy: {
      name: 'Gale Kick', startup: 0.19, active: 0.1, recover: 0.34,
      range: 124, damage: 14, chip: 2, hitstop: 0.1, pushback: 340,
      meterGain: 12, height: 58, arc: 0,
    },
    special: {
      name: 'Cyclone Strike', startup: 0.16, active: 0.22, recover: 0.42,
      range: 102, damage: 20, chip: 3, hitstop: 0.15, pushback: 720,
      meterGain: 0, height: 92, arc: 0,
    },
  },
};

// The move a fighter uses: their own version of jab / heavy / special.
export function moveFor(fighterDef, name) {
  return MOVES_BY_FIGHTER[fighterDef.id][name];
}

// One line per move, for the title screen and the help panel.
export function moveListLines(fighterDef) {
  const moves = MOVES_BY_FIGHTER[fighterDef.id];
  return [
    `${fighterDef.name} — ${fighterDef.title}:`,
    `${moves.jab.name}: ${moves.jab.damage} dmg, reach ${moves.jab.range}`,
    `${moves.heavy.name}: ${moves.heavy.damage} dmg, reach ${moves.heavy.range}`,
    `${moves.special.name}: ${moves.special.damage} dmg, costs 50 meter`,
  ];
}

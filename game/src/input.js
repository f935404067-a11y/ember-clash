// Ember Clash — keyboard and mouse input, translated into per-fighter intents.
// Player 1: A/D move, W jump, S block, F jab, G heavy, H special, Q dash.
// Player 2: arrows move/jump/block, comma jab, period heavy, slash special,
// double-tap an arrow to dash. Edge-triggered keys (jump, attacks, dash)
// fire once per press; held keys (move, block) read every tick.

import { emptyIntent } from './world.js';

const P1_KEYS = {
  KeyA: 'left', KeyD: 'right', KeyW: 'jump', KeyS: 'block',
  KeyF: 'jab', KeyG: 'heavy', KeyH: 'special', KeyQ: 'dash',
};
const P2_KEYS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ArrowDown: 'block',
  Comma: 'jab', Period: 'heavy', Slash: 'special',
};

const DASH_WINDOW = 0.28; // seconds between two taps to count as a dash

export function makeInput() {
  return {
    held: new Set(), // codes currently down
    pressed: new Set(), // codes pressed since the last tick (edge-triggered)
    lastTap: {}, // code -> time of the previous press, for double-tap dash
    time: 0,
    mouse: { x: 0, y: 0, clicked: false, hover: null },
  };
}

export function attachInput(input, canvas, onAction) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Slash'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    input.held.add(event.code);
    input.pressed.add(event.code);
    // Double-tap detection for the dash keys (A/D and the arrow keys).
    if (['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      const prev = input.lastTap[event.code];
      if (prev !== undefined && input.time - prev < DASH_WINDOW) {
        input.pressed.add(`dash:${event.code}`);
      }
      input.lastTap[event.code] = input.time;
    }
    onAction(event.code);
  });
  window.addEventListener('keyup', (event) => {
    input.held.delete(event.code);
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((event.clientX - rect.left) / rect.width) * 960;
    input.mouse.y = ((event.clientY - rect.top) / rect.height) * 540;
  });
  canvas.addEventListener('click', () => {
    input.mouse.clicked = true;
    onAction('click');
  });
  window.addEventListener('blur', () => input.held.clear());
}

// Build one fighter's intent for this tick from the held/pressed key sets,
// then clear the edge-triggered presses.
export function readIntents(input, dt) {
  input.time += dt;
  const intents = [intentFor(input, P1_KEYS, 0), intentFor(input, P2_KEYS, 1)];
  input.pressed.clear();
  input.mouse.clicked = false;
  return intents;
}

function intentFor(input, map, player) {
  const intent = emptyIntent();
  const has = (action) => Object.keys(map).some((code) => map[code] === action && input.held.has(code));
  const hit = (action) => Object.keys(map).some((code) => map[code] === action && input.pressed.has(code));

  const left = has('left');
  const right = has('right');
  intent.move = left && !right ? -1 : right && !left ? 1 : 0;
  intent.block = has('block');
  intent.jump = hit('jump');
  intent.jab = hit('jab');
  intent.heavy = hit('heavy');
  intent.special = hit('special');

  // Dash: Q for player 1, double-tap an arrow for player 2.
  if (player === 0 && hit('dash')) intent.dash = intent.move !== 0 ? intent.move : 1;
  if (player === 1) {
    const dashLeft = input.pressed.has('dash:ArrowLeft');
    const dashRight = input.pressed.has('dash:ArrowRight');
    if (dashLeft) intent.dash = -1;
    else if (dashRight) intent.dash = 1;
  }
  return intent;
}

// Title-screen button hit areas, in logical coordinates (see render.js).
export function titleHover(input) {
  const { x, y } = input.mouse;
  if (x >= 250 && x <= 450 && y >= 290 && y <= 348) return 'versus';
  if (x >= 510 && x <= 710 && y >= 290 && y <= 348) return 'cpu';
  if (x >= 265 && x <= 695 && y >= 356 && y <= 384) return 'difficulty';
  return null;
}
export function titleClick(input) {
  if (!input.mouse.clicked) return null;
  return titleHover(input);
}

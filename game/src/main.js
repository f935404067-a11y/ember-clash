// Ember Clash — the entry point: the game loop, the screens (title, fight,
// help, match end), and the wiring between input, world, AI, sound and
// rendering. Also the screenshot mode: ?shot=title|fight|ko|special renders one
// deterministic scene and stops, so a screenshot is a real frame of the game.

import { FIELD, STEP } from './config.js';
import { PHASE_FIGHT, PHASE_MATCH_END, emptyIntent, makeMatch, startMatch, step } from './world.js';
import { cpuIntent, DIFFICULTIES, makeBrain } from './ai.js';
import { drawGame } from './render.js';
import { attachInput, makeInput, readIntents, titleClick, titleHover } from './input.js';
import { makeAudio, sfx, sfxForLog, unlockAudio } from './audio.js';
import { buildShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '7');

const audio = makeAudio();
const input = makeInput();
const ui = { screen: shotName ? 'shot' : 'title', hover: null, showHelp: false, difficulty: 'normal' };
let match;
let brains = [makeBrain(), makeBrain('normal')];
let time = 0;
let lastLog = 0;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(canvas.clientWidth * dpr);
  canvas.height = Math.floor(canvas.clientHeight * dpr);
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function newMatch(mode) {
  match = makeMatch((seed + Math.floor(Math.random() * 100000)) >>> 0, mode);
  brains = [makeBrain(), makeBrain(ui.difficulty)];
  startMatch(match);
  ui.screen = 'fight';
  ui.showHelp = false;
  sfx.round(audio);
  announce(`Round 1. ${match.fighters[0].def.name} versus ${match.fighters[1].def.name}. CPU difficulty ${ui.difficulty}.`);
}

function cycleDifficulty() {
  const next = DIFFICULTIES[(DIFFICULTIES.indexOf(ui.difficulty) + 1) % DIFFICULTIES.length];
  ui.difficulty = next;
  announce(`CPU difficulty ${next}.`);
}

function onAction(code) {
  unlockAudio(audio);
  if (code === 'KeyM') { audio.muted = !audio.muted; return; }
  if (code === 'KeyH' && ui.screen === 'fight') { ui.showHelp = !ui.showHelp; return; }
  if (code === 'KeyR' && ui.screen === 'fight') { newMatch(match.mode); return; }
  if (ui.screen === 'title') {
    if (code === 'Digit1') { sfx.select(audio); newMatch('versus'); }
    if (code === 'Digit2') { sfx.select(audio); newMatch('cpu'); }
    if (code === 'Digit3') { sfx.select(audio); cycleDifficulty(); }
    return;
  }
  if (ui.screen === 'fight' && match.phase === PHASE_MATCH_END && (code === 'KeyR' || code === 'Enter')) {
    newMatch(match.mode);
  }
}

attachInput(input, canvas, onAction);

function tick() {
  const dt = STEP;
  time += dt;

  if (ui.screen === 'title') {
    ui.hover = titleHover(input);
    const clicked = titleClick(input);
    if (clicked === 'versus') { sfx.select(audio); newMatch('versus'); }
    else if (clicked === 'cpu') { sfx.select(audio); newMatch('cpu'); }
    else if (clicked === 'difficulty') { sfx.select(audio); cycleDifficulty(); }
    if (!match) {
      match = makeMatch(seed, 'versus');
      startMatch(match);
    }
    input.pressed.clear();
    input.mouse.clicked = false;
    drawGame(ctx, match, ui);
    requestAnimationFrame(tick);
    return;
  }

  const intents = readIntents(input, dt);
  if (match.mode === 'cpu' && match.phase === PHASE_FIGHT) {
    intents[1] = cpuIntent(match, match.fighters[1], match.fighters[0], brains[1], time);
  }
  if (!ui.showHelp) step(match, intents);

  // Sounds for new world events.
  while (lastLog < match.log.length) {
    sfxForLog(audio, match.log[lastLog]);
    lastLog += 1;
  }
  if (match.phase === PHASE_MATCH_END && match.phaseTime < 0.1) sfx.ko(audio);

  // Clicking on the match-end screen restarts.
  if (match.phase === PHASE_MATCH_END && input.mouse.clicked) newMatch(match.mode);

  drawGame(ctx, match, ui);
  requestAnimationFrame(tick);
}

if (shotName) {
  // Screenshot mode: build the scene synchronously and render one frame.
  const scene = buildShotScene(shotName, seed);
  match = scene.match;
  ui.screen = scene.screen === 'title' ? 'title' : 'fight';
  ui.hover = shotName === 'title' ? null : ui.hover;
  drawGame(ctx, match, ui);
  announce(`Screenshot scene ${shotName}.`);
} else {
  requestAnimationFrame(tick);
}

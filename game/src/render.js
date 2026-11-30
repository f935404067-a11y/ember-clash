// Ember Clash — everything the eye sees: the sunset shrine stage, the two
// fighters drawn as distinct silhouettes, the HUD, hit sparks, damage
// numbers, banners and the title and match-end screens. Pure canvas 2D.

import { FIELD, FIGHTER, FIGHTERS, ROUNDS_TO_WIN } from './config.js';
import { moveFor, moveListLines } from './moves.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';

const TAU = Math.PI * 2;

export function drawGame(ctx, match, ui) {
  ctx.save();
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  if (match.shake > 0) {
    ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
  }
  drawStage(ctx, match);
  const [f0, f1] = match.fighters;
  drawFighter(ctx, f1, match);
  drawFighter(ctx, f0, match);
  drawSparks(ctx, match);
  drawFloats(ctx, match);
  ctx.restore();
  drawHud(ctx, match);
  if (ui.screen !== 'title') drawBanner(ctx, match);
  if (ui.screen === 'title') drawTitle(ctx, ui);
  if (match.phase === PHASE_MATCH_END) drawMatchEnd(ctx, match);
  if (ui.showHelp) drawHelp(ctx);
}

// --- the stage: a shrine rooftop at sunset ---------------------------------
function drawStage(ctx, match) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, '#2b1b4d');
  g.addColorStop(0.45, '#7a2d4d');
  g.addColorStop(0.72, '#e8632c');
  g.addColorStop(1, '#3a1c33');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Low sun and drifting clouds.
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(700, 150, 46, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 210, 62, 0.25)';
  ctx.beginPath();
  ctx.arc(700, 150, 70, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
  cloud(ctx, 180, 110, 90);
  cloud(ctx, 420, 80, 70);
  cloud(ctx, 850, 200, 60);

  // Far mountains, then the shrine roofline with a torii gate.
  ctx.fillStyle = '#4a2350';
  ridge(ctx, 0, 330, [[0, 330], [140, 250], [300, 320], [480, 240], [660, 320], [820, 260], [960, 330]]);
  ctx.fillStyle = '#33182e';
  ridge(ctx, 0, 380, [[0, 380], [180, 310], [360, 375], [560, 305], [760, 375], [960, 320], [960, 380]]);
  drawTorii(ctx, 480, 300);

  // Paper lanterns swaying gently.
  lantern(ctx, 120, 330, match.phaseTime);
  lantern(ctx, 840, 330, match.phaseTime + 2);

  // The rooftop floor: wooden boards with a worn fighting circle.
  ctx.fillStyle = '#5a3a28';
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = '#6b4530';
  for (let x = 0; x < FIELD.width; x += 64) ctx.fillRect(x, FIELD.groundY, 2, FIELD.height - FIELD.groundY);
  ctx.strokeStyle = 'rgba(255, 210, 62, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(480, FIELD.groundY + 46, 330, 26, 0, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 6);
}

function cloud(ctx, x, y, w) {
  ctx.beginPath();
  ctx.ellipse(x, y, w, 16, 0, 0, TAU);
  ctx.ellipse(x + w * 0.4, y + 6, w * 0.6, 12, 0, 0, TAU);
  ctx.fill();
}

function ridge(ctx, x0, y0, points) {
  ctx.beginPath();
  ctx.moveTo(x0, FIELD.groundY);
  points.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.lineTo(FIELD.width, FIELD.groundY);
  ctx.closePath();
  ctx.fill();
}

function drawTorii(ctx, x, y) {
  ctx.strokeStyle = '#a33327';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(x - 70, y); ctx.lineTo(x + 70, y);
  ctx.moveTo(x - 58, y + 16); ctx.lineTo(x + 58, y + 16);
  ctx.stroke();
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x - 44, y + 8); ctx.lineTo(x - 44, y + 92);
  ctx.moveTo(x + 44, y + 8); ctx.lineTo(x + 44, y + 92);
  ctx.stroke();
  ctx.fillStyle = '#a33327';
  ctx.fillRect(x - 14, y + 16, 28, 30);
}

function lantern(ctx, x, y, t) {
  const sway = Math.sin(t * 1.4) * 4;
  ctx.strokeStyle = '#2a1a12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - 46); ctx.lineTo(x + sway, y - 12);
  ctx.stroke();
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.ellipse(x + sway, y, 16, 22, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.ellipse(x + sway, y, 8, 14, 0, 0, TAU);
  ctx.fill();
}

// --- the fighters ------------------------------------------------------------
function drawFighter(ctx, f, match) {
  const def = f.def;
  const feetY = FIELD.groundY - f.y;
  const x = f.x;
  const dir = f.facing;
  const flash = f.flash > 0 && Math.floor(f.flash * 20) % 2 === 0;

  ctx.save();
  ctx.translate(x, feetY);
  ctx.scale(dir, 1);

  // A knocked-out fighter lies flat on the boards, head pointing back.
  const knockedOut = f.state === 'ko';
  if (knockedOut) ctx.rotate(-Math.PI / 2 * 0.92);

  // Shadow on the boards.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 34 - Math.min(20, f.y * 0.04), 7, 0, 0, TAU);
  ctx.fill();

  const crouch = f.state === 'block' ? 10 : 0;
  const bob = f.state === 'walk' ? Math.sin(match.phaseTime * 14 + x) * 2 : 0;
  const lean = f.state === 'dash' ? 0.22 : f.state === 'attack' ? 0.12 : 0;
  ctx.rotate(lean);

  const body = flash ? '#ffffff' : def.body;
  const dark = flash ? '#ffffff' : def.dark;
  const light = flash ? '#ffffff' : def.light;

  // Legs: a wide fighting stance.
  ctx.fillStyle = dark;
  ctx.fillRect(-16, -46 + crouch + bob, 12, 46 - crouch);
  ctx.fillRect(6, -46 + crouch - bob, 12, 46 - crouch);
  ctx.fillStyle = light;
  ctx.fillRect(-16, -8, 12, 8);
  ctx.fillRect(6, -8, 12, 8);

  // Torso: a gi top with a belt.
  ctx.fillStyle = body;
  roundRect(ctx, -20, -96 + crouch, 40, 54, 8);
  ctx.fill();
  ctx.fillStyle = def.accent;
  ctx.fillRect(-20, -52 + crouch, 40, 8);
  ctx.fillStyle = light;
  ctx.fillRect(-20, -96 + crouch, 40, 6);

  // Arms: guard up; the attacking arm extends with the move.
  const attack = f.state === 'attack' ? attackPose(f) : null;
  ctx.fillStyle = body;
  if (attack && attack.arm === 'front') {
    ctx.fillRect(8, -88 + crouch + attack.dy, 44 + attack.ext, 10);
    ctx.fillStyle = def.skin;
    ctx.beginPath(); ctx.arc(54 + attack.ext, -83 + crouch + attack.dy, 8, 0, TAU); ctx.fill();
  } else {
    ctx.fillRect(10, -88 + crouch, 20, 10);
    ctx.fillStyle = def.skin;
    ctx.beginPath(); ctx.arc(30, -83 + crouch, 7, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = body;
  if (attack && attack.arm === 'upper') {
    ctx.fillRect(6, -132 + crouch - attack.ext, 11, 44 + attack.ext);
    ctx.fillStyle = def.skin;
    ctx.beginPath(); ctx.arc(11, -134 + crouch - attack.ext, 8, 0, TAU); ctx.fill();
  } else {
    ctx.fillRect(-2, -90 + crouch, 11, 26);
    ctx.fillStyle = def.skin;
    ctx.beginPath(); ctx.arc(3, -92 + crouch, 7, 0, TAU); ctx.fill();
  }

  // Head with the fighter's silhouette: fox ears or crane crest.
  ctx.fillStyle = def.skin;
  ctx.beginPath(); ctx.arc(2, -108 + crouch, 15, 0, TAU); ctx.fill();
  if (def.id === 'kiko') {
    ctx.fillStyle = def.hair;
    ctx.beginPath();
    ctx.moveTo(-10, -118 + crouch); ctx.lineTo(-16, -140 + crouch); ctx.lineTo(-2, -124 + crouch);
    ctx.moveTo(12, -120 + crouch); ctx.lineTo(20, -140 + crouch); ctx.lineTo(16, -122 + crouch);
    ctx.closePath(); ctx.fill();
    // Tail, wagging behind.
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-18, -52 + crouch);
    ctx.quadraticCurveTo(-44, -58 + crouch, -40 - Math.sin(match.phaseTime * 6) * 6, -84 + crouch);
    ctx.stroke();
  } else {
    // Crane: swept-back crest and a long beak-like headband tail.
    ctx.fillStyle = def.hair;
    ctx.beginPath();
    ctx.moveTo(-8, -118 + crouch); ctx.lineTo(-26, -132 + crouch); ctx.lineTo(-6, -110 + crouch);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-12, -108 + crouch);
    ctx.quadraticCurveTo(-34, -100 + crouch, -44, -112 + crouch);
    ctx.stroke();
    // Folded wing on the back.
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(-18, -92 + crouch); ctx.lineTo(-34, -70 + crouch); ctx.lineTo(-18, -60 + crouch);
    ctx.closePath(); ctx.fill();
  }

  // Eyes: determined, looking toward the opponent.
  ctx.fillStyle = '#1a1210';
  ctx.fillRect(6, -112 + crouch, 4, 5);
  ctx.fillRect(6, -112 + crouch, 8, 2);

  // Block: a pale guard shimmer in front.
  if (f.state === 'block') {
    ctx.fillStyle = 'rgba(159, 216, 255, 0.35)';
    roundRect(ctx, 18, -104 + crouch, 10, 66, 5);
    ctx.fill();
  }

  ctx.restore();

  // Special aura while the meter is full.
  if (f.meter >= FIGHTER.maxMeter && f.state !== 'ko') {
    ctx.save();
    ctx.globalAlpha = 0.35 + Math.sin(match.phaseTime * 8) * 0.12;
    ctx.strokeStyle = def.specialColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, feetY - 60, 34, 62, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}

// How far the striking limb extends, from the move's phase (0..1).
function attackPose(f) {
  const move = moveFor(f.def, f.move);
  const total = move.startup + move.active + move.recover;
  const p = Math.min(1, f.moveTime / total);
  const inWindow = f.moveTime >= move.startup && f.moveTime <= move.startup + move.active;
  const ext = inWindow ? 26 : p < 0.3 ? p * 60 : Math.max(0, 26 - (p - 0.3) * 60);
  if (move.arc) return { arm: 'upper', ext, dy: -10 };
  return { arm: 'front', ext, dy: f.move === 'heavy' ? -6 : 0 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// --- sparks and damage numbers ----------------------------------------------
function drawSparks(ctx, match) {
  // Spark y is stored as height above the ground, like a fighter's y.
  match.sparks.forEach((s) => {
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, FIELD.groundY - s.y, s.size, 0, TAU);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function drawFloats(ctx, match) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 24px sans-serif';
  match.floats.forEach((f) => {
    ctx.globalAlpha = Math.min(1, f.life * 2);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, FIELD.groundY - f.y + 40);
  });
  ctx.globalAlpha = 1;
}

// --- HUD -----------------------------------------------------------------------
function drawHud(ctx, match) {
  const [f0, f1] = match.fighters;
  bar(ctx, 36, 26, 380, 26, f0, false);
  bar(ctx, FIELD.width - 416, 26, 380, 26, f1, true);

  // Round timer in the middle.
  ctx.fillStyle = '#14101d';
  ctx.beginPath(); ctx.arc(480, 40, 30, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(match.timeLeft)), 480, 49);

  // Round pips under each health bar.
  pips(ctx, 36, 60, f0.wins);
  pips(ctx, FIELD.width - 36, 60, f1.wins, true);

  // Names and meter bars.
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${f0.def.name} · ${f0.def.title}`, 36, 84);
  ctx.textAlign = 'right';
  ctx.fillText(`${f1.def.name} · ${f1.def.title}`, FIELD.width - 36, 84);
  meter(ctx, 36, 92, 380, 10, f0);
  meter(ctx, FIELD.width - 416, 92, 380, 10, f1);

  ctx.textAlign = 'left';
  ctx.font = '13px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(`ROUND ${match.round} — first to ${ROUNDS_TO_WIN} round wins`, 36, 122);
}

function bar(ctx, x, y, w, h, f, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = '#3a0d0d';
  ctx.fillRect(x, y, w, h);
  const ratio = Math.max(0, f.health / FIGHTER.maxHealth);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  if (flip) { grad.addColorStop(0, '#ffb347'); grad.addColorStop(1, '#e8632c'); }
  else { grad.addColorStop(0, '#e8632c'); grad.addColorStop(1, '#ffd23e'); }
  ctx.fillStyle = grad;
  const bw = w * ratio;
  ctx.fillRect(flip ? x + w - bw : x, y, bw, h);
  // Ghost of recent damage.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(flip ? x : x + bw, y, w - bw, 3);
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
}

function meter(ctx, x, y, w, h, f) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, h);
  const ratio = f.meter / FIGHTER.maxMeter;
  ctx.fillStyle = f.meter >= FIGHTER.maxMeter ? f.def.specialColor : '#7fd4ff';
  ctx.fillRect(x, y, w * ratio, h);
  if (f.meter >= FIGHTER.maxMeter) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SPECIAL READY — H / /', x + w / 2, y + 9);
    ctx.textAlign = 'left';
  }
}

function pips(ctx, x, y, wins, right) {
  for (let i = 0; i < 2; i += 1) {
    const px = right ? x - i * 26 - 18 : x + i * 26;
    ctx.fillStyle = i < wins ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(px + 9, y, 9, 0, TAU);
    ctx.fill();
  }
}

// --- banners, title, help -------------------------------------------------------
function drawBanner(ctx, match) {
  if (!match.banner) return;
  const show = match.phase === PHASE_INTRO || match.phase === PHASE_ROUND_END
    || (match.phase === PHASE_FIGHT && match.phaseTime < 0.7);
  if (!show) return;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20, 10, 30, 0.45)';
  ctx.fillRect(0, 190, FIELD.width, 110);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(match.banner, 480, 248);
  if (match.bannerSub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '22px sans-serif';
    ctx.fillText(match.bannerSub, 480, 284);
  }
}

function drawTitle(ctx, ui) {
  ctx.fillStyle = 'rgba(16, 8, 28, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('EMBER CLASH', 480, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = '24px sans-serif';
  ctx.fillText('Kiko the Ember Fox  vs  Sora the Gale Crane', 480, 196);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('Two fighters, one rooftop. First to win 2 rounds takes the match.', 480, 228);

  // Mode buttons (clickable; also keys 1 and 2).
  button(ctx, 250, 290, 200, 58, '1 — 2 PLAYERS', ui.hover === 'versus');
  button(ctx, 510, 290, 200, 58, '2 — VS CPU', ui.hover === 'cpu');
  // CPU difficulty (key 3, or click this line): easy / normal / hard.
  ctx.fillStyle = ui.hover === 'difficulty' ? '#ffd23e' : 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`3 — CPU difficulty: ${String(ui.difficulty || 'normal').toUpperCase()} (press 3 or click to change)`, 480, 372);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '15px sans-serif';
  ctx.fillText('P1: A/D move · W jump · S block · F jab · G heavy · H special · Q dash', 480, 396);
  ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · , jab · . heavy · / special · double-tap dash', 480, 418);
  ctx.fillText('H — help   ·   M — mute   ·   R — restart match', 480, 440);
  // The movelist, so the matchup reads before the first round.
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  moveListLines(FIGHTERS[0]).forEach((line, i) => ctx.fillText(line, 60, 460 + i * 16));
  moveListLines(FIGHTERS[1]).forEach((line, i) => ctx.fillText(line, 540, 460 + i * 16));
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '13px sans-serif';
  ctx.fillText('An original game: no borrowed characters, art or music. Sound is synthesised live.', 480, 530);
}

function button(ctx, x, y, w, h, label, hover) {
  ctx.fillStyle = hover ? '#ffd23e' : '#e8632c';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.fillStyle = hover ? '#1a1210' : '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + 36);
}

function drawMatchEnd(ctx, match) {
  ctx.fillStyle = 'rgba(16, 8, 28, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 58px sans-serif';
  ctx.fillText(match.banner, 480, 230);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px sans-serif';
  ctx.fillText(match.bannerSub, 480, 272);
  ctx.font = '17px sans-serif';
  ctx.fillText('Press R or click to fight again', 480, 320);
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(10, 6, 18, 0.88)';
  ctx.fillRect(140, 70, 680, 400);
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 2;
  ctx.strokeRect(140, 70, 680, 400);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('How to play', 170, 110);
  ctx.fillStyle = '#ffffff';
  ctx.font = '16px sans-serif';
  const lines = [
    'Kiko (fast, short reach): Ember Jab, Fox Tail Sweep, Rising Flame —',
    'an uppercut that launches. Sora (slow, long reach): Crane Peck, Gale',
    'Kick, Cyclone Strike — a spinning blow that hurls the foe across the roof.',
    'Jab is fast with short reach. Heavy reaches far but recovers slowly —',
    'jump it or block it, then punish. Special costs 50 meter and hits hard.',
    'Blocking stops almost all damage; you cannot block in the air.',
    'Hits freeze the action for a few frames and build meter. Watch the',
    'round timer: if it runs out, the fighter with more health wins the round.',
    'VS CPU has three difficulties — press 3 on the title screen to change it.',
    '',
    'P1 (Kiko): A/D move, W jump, S block, F jab, G heavy, H special, Q dash.',
    'P2 (Sora): arrows move/jump/block, comma jab, period heavy, slash special,',
    'double-tap an arrow key to dash.',
    '',
    'Press H to close this help. R restarts the match.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 170, 142 + i * 22));
}

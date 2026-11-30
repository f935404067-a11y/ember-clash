// Ember Clash — sound, synthesised live with WebAudio. No audio files: every
// effect is an oscillator or filtered noise burst, so the game ships no
// assets and loads nothing over the network.

export function makeAudio() {
  return { ctx: null, muted: false, unlocked: false };
}

function ensure(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audio.ctx = new Ctx();
    audio.unlocked = true;
  } catch {
    audio.ctx = null;
  }
  return audio.ctx;
}

export function unlockAudio(audio) {
  const ctx = ensure(audio);
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

function tone(audio, freq, dur, type, gain, slideTo) {
  if (audio.muted) return;
  const ctx = ensure(audio);
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(audio, dur, gain, filterFreq) {
  if (audio.muted) return;
  const ctx = ensure(audio);
  if (!ctx) return;
  const t = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  jab(audio) { noise(audio, 0.07, 0.25, 3000); tone(audio, 220, 0.06, 'square', 0.12, 140); },
  heavy(audio) { noise(audio, 0.14, 0.4, 1800); tone(audio, 160, 0.14, 'sawtooth', 0.2, 60); },
  special(audio) { tone(audio, 300, 0.35, 'sawtooth', 0.22, 900); noise(audio, 0.3, 0.3, 4000); },
  block(audio) { tone(audio, 520, 0.06, 'triangle', 0.18, 420); },
  jump(audio) { tone(audio, 280, 0.12, 'sine', 0.12, 520); },
  ko(audio) {
    tone(audio, 90, 0.5, 'sawtooth', 0.3, 40);
    noise(audio, 0.45, 0.5, 900);
    setTimeout(() => tone(audio, 660, 0.3, 'triangle', 0.15), 120);
  },
  round(audio) { tone(audio, 440, 0.1, 'square', 0.15); setTimeout(() => tone(audio, 660, 0.16, 'square', 0.15), 110); },
  select(audio) { tone(audio, 520, 0.07, 'square', 0.14, 780); },
};

// Play the right sound for a new log line from the world.
export function sfxForLog(audio, line) {
  if (line.includes('lands Rising Flame') || line.includes('lands Cyclone Strike')) sfx.special(audio);
  else if (line.includes('lands Gale Kick')) sfx.heavy(audio);
  else if (line.includes('lands')) sfx.jab(audio);
  else if (line.includes('blocks')) sfx.block(audio);
}

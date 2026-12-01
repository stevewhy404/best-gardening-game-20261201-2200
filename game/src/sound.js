// Sunpatch Garden's sounds: every effect is a small WebAudio synth, no audio
// files, no network. Created lazily on the first user gesture so the browser's
// autoplay rules are never in the way.
let context = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function audio() {
  if (!context) {
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      context = new Ctor();
    } catch {
      return null;
    }
  }
  if (context && context.state === 'suspended') void context.resume();
  return context;
}

/** A short sine/triangle blip that slides from one pitch to another. */
function blip(when, from, to, seconds, type, gain) {
  const ctx = audio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, when);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), when + seconds);
  amp.gain.setValueAtTime(0.0001, when);
  amp.gain.exponentialRampToValueAtTime(gain, when + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, when + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(when);
  osc.stop(when + seconds + 0.05);
}

/** Filtered noise, for the watering can's splash. */
function splash(when, seconds) {
  const ctx = audio();
  if (!ctx) return;
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 2400;
  const amp = ctx.createGain();
  amp.gain.value = 0.12;
  source.connect(filter).connect(amp).connect(ctx.destination);
  source.start(when);
}

export function playSound(name) {
  if (muted) return;
  const ctx = audio();
  if (!ctx) return;
  const now = ctx.currentTime + 0.01;
  switch (name) {
    case 'plant':
      blip(now, 220, 140, 0.12, 'sine', 0.18);
      blip(now + 0.05, 330, 260, 0.1, 'sine', 0.1);
      break;
    case 'water':
      splash(now, 0.35);
      blip(now, 520, 380, 0.2, 'sine', 0.05);
      break;
    case 'harvest':
      blip(now, 523, 523, 0.09, 'triangle', 0.16);
      blip(now + 0.09, 659, 659, 0.09, 'triangle', 0.16);
      blip(now + 0.18, 784, 784, 0.16, 'triangle', 0.18);
      break;
    case 'coin':
      blip(now, 988, 988, 0.07, 'square', 0.07);
      blip(now + 0.07, 1319, 1319, 0.14, 'square', 0.07);
      break;
    case 'error':
      blip(now, 160, 110, 0.18, 'sawtooth', 0.08);
      break;
    case 'day':
      blip(now, 392, 392, 0.12, 'sine', 0.14);
      blip(now + 0.12, 523, 523, 0.12, 'sine', 0.14);
      blip(now + 0.24, 659, 659, 0.2, 'sine', 0.14);
      break;
    case 'level':
      blip(now, 523, 523, 0.1, 'triangle', 0.16);
      blip(now + 0.1, 659, 659, 0.1, 'triangle', 0.16);
      blip(now + 0.2, 784, 784, 0.1, 'triangle', 0.16);
      blip(now + 0.3, 1047, 1047, 0.24, 'triangle', 0.18);
      break;
    case 'click':
      blip(now, 700, 500, 0.05, 'sine', 0.1);
      break;
    default:
      break;
  }
}

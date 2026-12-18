/**
 * Sound effects generated with the Web Audio API
 * (no audio files needed).
 */
let audioCtx = null;

function getCtx() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

function tone(freq, start, duration, type = "sine", volume = 0.2) {
  const ctx = getCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t0 = ctx.currentTime + start;
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

function playCorrect() {
  tone(523.25, 0, 0.15); // C5
  tone(659.25, 0.12, 0.15); // E5
  tone(783.99, 0.24, 0.3); // G5
}

function playWrong() {
  tone(220, 0, 0.25, "sawtooth", 0.15);
  tone(155.56, 0.2, 0.4, "sawtooth", 0.15);
}

function playTimeUp() {
  tone(440, 0, 0.15, "square", 0.1);
  tone(440, 0.2, 0.15, "square", 0.1);
  tone(330, 0.4, 0.35, "square", 0.1);
}

// WebAudio synthesis: engine growl that follows revs, countdown beeps, nitro
// hiss, scrape and thud, crowd cheer on the podium. No audio files at all.
let ctx = null, engineOsc = null, engineGain = null, muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 720;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  } catch { ctx = null; }
}
export function setMuted(m) { muted = m; if (engineGain) engineGain.gain.value = 0; }
export function isMuted() { return muted; }

export function updateEngineSound(speedFrac, nitroOn, racing) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(55 + speedFrac * 165 + (nitroOn ? 38 : 0), t, 0.05);
  engineGain.gain.setTargetAtTime(racing ? 0.035 + speedFrac * 0.05 : 0, t, 0.08);
}
function blip(freq, dur, type = 'square', vol = 0.08, slideTo = null) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  o.connect(g).connect(ctx.destination);
  o.start(); o.stop(ctx.currentTime + dur);
}
function noiseBurst(dur, vol, freq) {
  if (!ctx || muted) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start();
}
export function playCountdown(final) { blip(final ? 880 : 440, final ? 0.5 : 0.22, 'square', 0.09); }
export function playScrape() { noiseBurst(0.18, 0.12, 2600); }
export function playThud() { blip(90, 0.25, 'sine', 0.22, 45); noiseBurst(0.15, 0.1, 300); }
export function playPickup() { blip(660, 0.12, 'triangle', 0.1); setTimeout(() => blip(990, 0.18, 'triangle', 0.1), 90); }
export function playNitro() { noiseBurst(0.5, 0.07, 1200); }
export function playCheer() {
  noiseBurst(1.4, 0.1, 900);
  [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.4, 'triangle', 0.09), i * 160));
}
export function playClick() { blip(520, 0.06, 'triangle', 0.05); }

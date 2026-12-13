// WebAudio synth sounds only — no audio files, no network. The context is
// created lazily on the first user gesture so browsers never block it.

let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.08, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const g = ac.createGain();
  g.gain.value = gain;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1800;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  click: () => tone(660, 0.06, 'triangle', 0.06),
  card: () => { noise(0.09, 0.05); tone(440, 0.07, 'triangle', 0.05, 620); },
  hit: () => { noise(0.12, 0.1); tone(160, 0.14, 'square', 0.06, 70); },
  block: () => tone(300, 0.12, 'triangle', 0.09, 210),
  hurt: () => tone(220, 0.2, 'sawtooth', 0.07, 110),
  coin: () => { tone(1180, 0.08, 'sine', 0.07); tone(1560, 0.12, 'sine', 0.07, null, 0.07); },
  potion: () => tone(520, 0.16, 'sine', 0.08, 880),
  power: () => { tone(392, 0.16, 'triangle', 0.08); tone(587, 0.2, 'triangle', 0.08, null, 0.1); },
  death: () => tone(320, 0.5, 'sawtooth', 0.07, 60),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.09, null, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.09, null, i * 0.18)),
  door: () => { tone(98, 0.35, 'sine', 0.12, 65); noise(0.25, 0.04, 0.05); },
};

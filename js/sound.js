// The gym's background sound, all made in code: room tone, the wall fan,
// somebody working a bag across the room, now and then a skipping rope.
// Starts on the first tap or key (browsers block sound before that).
// Muted state is kept on the device.
import { audio } from './timer.js';

const KEY = 'vg-sound';
let master = null, on = localStorage.getItem(KEY) !== 'off', started = false, timers = [];

export const soundOn = () => on;

export function startAmbience() {
  if (started || !on) return;
  const a = audio(); if (!a) return;
  started = true;
  master = a.createGain(); master.gain.value = 0; master.connect(a.destination);
  master.gain.linearRampToValueAtTime(1, a.currentTime + 2.5);

  // room tone: soft low noise
  const len = a.sampleRate * 3, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { last = (last + (Math.random() * 2 - 1) * 0.02) * 0.995; d[i] = last; }
  const room = a.createBufferSource(); room.buffer = buf; room.loop = true;
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
  const rg = a.createGain(); rg.gain.value = 0.55;
  room.connect(lp).connect(rg).connect(master); room.start();

  // wall fan hum
  for (const [f, g] of [[57, 0.010], [114, 0.004]]) {
    const o = a.createOscillator(), v = a.createGain();
    o.type = 'triangle'; o.frequency.value = f; v.gain.value = g;
    o.connect(v).connect(master); o.start();
  }

  bagWork(a);
  setTimeout(() => rope(a), 14000);
}

// a combo on a heavy bag, far off: 2 to 4 hits, then a breather
function bagWork(a) {
  const hits = 2 + Math.floor(Math.random() * 3);
  let t = a.currentTime + 0.05;
  for (let i = 0; i < hits; i++) { hit(a, t, i === hits - 1 && Math.random() < 0.4); t += 0.18 + Math.random() * 0.17; }
  const rest = Math.random() < 0.2 ? 6000 + Math.random() * 6000 : 900 + Math.random() * 2600;
  timers.push(setTimeout(() => bagWork(a), rest + (t - a.currentTime) * 1000));
}
function hit(a, t, kick) {
  const o = a.createOscillator(), v = a.createGain(), f = a.createBiquadFilter();
  o.type = 'sine';
  o.frequency.setValueAtTime(kick ? 95 : 130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
  f.type = 'lowpass'; f.frequency.value = 600;
  const g = (kick ? 0.11 : 0.06) * (0.7 + Math.random() * 0.3);
  v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  o.connect(f).connect(v).connect(master); o.start(t); o.stop(t + 0.25);
  // leather slap on top
  const n = a.createBuffer(1, a.sampleRate * 0.03, a.sampleRate), nd = n.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / nd.length, 4);
  const s = a.createBufferSource(), bp = a.createBiquadFilter(), sv = a.createGain();
  s.buffer = n; bp.type = 'bandpass'; bp.frequency.value = 900; sv.gain.value = g * 0.5;
  s.connect(bp).connect(sv).connect(master); s.start(t);
}

// a skipping rope for 10 to 20 seconds, every so often
function rope(a) {
  const n = 30 + Math.floor(Math.random() * 30);
  const t0 = a.currentTime + 0.1;
  for (let i = 0; i < n; i++) {
    const t = t0 + i * 0.34 + Math.random() * 0.02;
    const b = a.createBuffer(1, a.sampleRate * 0.012, a.sampleRate), d = b.getChannelData(0);
    for (let k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * (1 - k / d.length);
    const s = a.createBufferSource(), hp = a.createBiquadFilter(), v = a.createGain();
    s.buffer = b; hp.type = 'highpass'; hp.frequency.value = 2500; v.gain.value = 0.035;
    s.connect(hp).connect(v).connect(master); s.start(t);
  }
  timers.push(setTimeout(() => rope(a), n * 340 + 25000 + Math.random() * 30000));
}

export function setSound(v) {
  on = v; localStorage.setItem(KEY, v ? 'on' : 'off');
  if (v && !started) { startAmbience(); return; }
  if (master) { const a = audio(); master.gain.cancelScheduledValues(a.currentTime); master.gain.linearRampToValueAtTime(v ? 1 : 0, a.currentTime + 0.4); }
}

// go quiet when the tab is hidden, come back when it's open again
document.addEventListener('visibilitychange', () => {
  if (!master) return;
  const a = audio(); if (!a) return;
  master.gain.cancelScheduledValues(a.currentTime);
  master.gain.linearRampToValueAtTime(document.hidden || !on ? 0 : 1, a.currentTime + 0.3);
});

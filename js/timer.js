// Round timer with a bell, a 10-second clap, and rest periods.
let ctx = null;
function audio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function bell(times = 1) {
  const a = audio(); if (!a) return;
  for (let n = 0; n < times; n++) {
    const t0 = a.currentTime + n * 0.32;
    for (const [f, g] of [[880, 0.35], [1320, 0.18], [2210, 0.1], [3080, 0.05]]) {
      const o = a.createOscillator(), v = a.createGain();
      o.type = 'sine'; o.frequency.value = f;
      v.gain.setValueAtTime(0, t0); v.gain.linearRampToValueAtTime(g, t0 + 0.005);
      v.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.8);
      o.connect(v).connect(a.destination); o.start(t0); o.stop(t0 + 1.9);
    }
  }
}

export function clap() {
  const a = audio(); if (!a) return;
  for (let n = 0; n < 2; n++) {
    const t0 = a.currentTime + n * 0.18;
    const buf = a.createBuffer(1, a.sampleRate * 0.06, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), v = a.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = 1800; v.gain.value = 0.6;
    s.connect(f).connect(v).connect(a.destination); s.start(t0);
  }
}

export function thud() {
  const a = audio(); if (!a) return;
  const t0 = a.currentTime;
  const o = a.createOscillator(), v = a.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(120, t0); o.frequency.exponentialRampToValueAtTime(45, t0 + 0.18);
  v.gain.setValueAtTime(0.7, t0); v.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25);
  o.connect(v).connect(a.destination); o.start(t0); o.stop(t0 + 0.3);
}

export const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// onChange fires only when something on screen would change (the shown
// second, the phase, the round, or paused/running), never every frame.
export function createTimer(onChange, onDone) {
  const st = { rounds: 3, work: 180, rest: 60, round: 1, phase: 'ready', left: 180, running: false };
  let last = 0, clapped = false, shown = '';

  const emit = (force) => {
    const key = `${st.phase}|${st.round}|${Math.ceil(st.left)}|${st.running}|${st.rounds}|${st.work}|${st.rest}`;
    if (force || key !== shown) { shown = key; onChange(st); }
  };
  function set(cfg) {
    Object.assign(st, cfg);
    Object.assign(st, { round: 1, phase: 'ready', left: st.work, running: false });
    clapped = false;
    emit(true);
  }
  function start() {
    audio();
    if (st.phase === 'ready' || st.phase === 'done') { st.round = 1; st.phase = 'work'; st.left = st.work; clapped = false; bell(1); }
    st.running = true; last = performance.now(); emit(true);
  }
  function pause() {
    if (!st.running) return;
    tick(); // count the time up to the press
    st.running = false; emit(true);
  }
  function reset() { set({}); }

  function startWork() { st.phase = 'work'; st.left += st.work; clapped = false; bell(1); }

  function tick() {
    if (!st.running) return;
    const now = performance.now(); const dt = Math.min((now - last) / 1000, 5); last = now;
    st.left -= dt;
    // two claps at 10 seconds left, only on rounds long enough for it to mean something
    if (st.phase === 'work' && !clapped && st.left <= 10 && st.work > 15) { clapped = true; clap(); }
    // carry any overshoot into the next period; loop in case a frame skipped a whole period
    let guard = 4;
    while (st.left <= 0 && st.running && guard--) {
      if (st.phase === 'work') {
        onDone?.(st.round);
        if (st.round >= st.rounds) { st.phase = 'done'; st.running = false; st.left = 0; bell(3); break; }
        if (st.rest > 0) { st.phase = 'rest'; st.left += st.rest; bell(1); }
        else { st.round += 1; startWork(); } // no rest: straight into the next round, one bell
      } else if (st.phase === 'rest') {
        st.round += 1; startWork();
      }
    }
    emit(false);
  }
  return { st, set, start, pause, reset, tick };
}

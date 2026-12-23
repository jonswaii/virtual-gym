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

// Keep the live panel's control nodes mounted while the clock updates.
export function updateTimerPanel(root, st) {
  if (!root) return;
  const clock = root.querySelector('.timer-big');
  const label = root.querySelector('.timer-sub');
  const go = root.querySelector('#t-go');
  const sub = st.phase === 'ready'
    ? `${st.rounds} rounds · ${fmt(st.work)} on · ${fmt(st.rest)} rest`
    : st.phase === 'done' ? 'Done.'
    : `${st.phase === 'rest' ? 'Rest' : 'Round ' + st.round} of ${st.rounds}`;
  const action = st.running ? 'Pause' : st.phase === 'ready' || st.phase === 'done' ? 'Start' : 'Resume';
  const setText = (node, text) => { if (node && node.textContent !== text) node.textContent = text; };
  setText(clock, fmt(Math.max(0, Math.ceil(st.left))));
  setText(label, sub);
  setText(go, action);
}

export function bindTimerPanel(root, timer) {
  root.querySelector('#t-go').addEventListener('click', () => {
    if (timer.st.running) timer.pause(); else timer.start();
  });
  root.querySelector('#t-reset').addEventListener('click', () => timer.reset());
  updateTimerPanel(root, timer.st);
}

export function createTimer(onChange, onDone) {
  const st = { rounds: 3, work: 180, rest: 60, round: 1, phase: 'ready', left: 180, running: false, label: '' };
  let last = 0, clapped = false;
  const boundedInt = (value, previous, min, max) => Number.isFinite(value)
    ? Math.max(min, Math.min(max, Math.round(value))) : previous;

  function set(cfg = {}) {
    const rounds = boundedInt(cfg.rounds, st.rounds, 1, 20);
    const work = boundedInt(cfg.work, st.work, 10, 600);
    const rest = boundedInt(cfg.rest, st.rest, 0, 300);
    Object.assign(st, { rounds, work, rest, round: 1, phase: 'ready', left: work, running: false });
    last = 0; clapped = false; onChange(st);
  }
  function start() {
    if (st.running) return;
    audio();
    if (st.phase === 'ready' || st.phase === 'done') {
      st.round = 1; st.phase = 'work'; st.left = st.work; clapped = false; bell(1);
    }
    st.running = true; last = performance.now(); onChange(st);
  }
  function pause() {
    if (!st.running) return;
    tick(); // Account for time elapsed since the previous animation frame.
    if (st.running) { st.running = false; onChange(st); }
  }
  function reset() { set({}); }

  function tick() {
    if (!st.running) return;
    const now = performance.now();
    let elapsed = Math.max(0, (now - last) / 1000); last = now;
    let bells = 0;
    // Carry elapsed time across boundaries, including after a backgrounded tab.
    // Emit only the latest bell instead of replaying every missed warning.
    while (st.running && elapsed >= st.left) {
      elapsed -= st.left;
      clapped = false;
      if (st.phase === 'work') {
        onDone?.(st.round);
        if (st.round >= st.rounds) {
          st.phase = 'done'; st.running = false; st.left = 0; bells = 3;
        } else if (st.rest > 0) {
          st.phase = 'rest'; st.left = st.rest; bells = 1;
        } else {
          st.round += 1; st.left = st.work; bells = 1;
        }
      } else {
        st.round += 1; st.phase = 'work'; st.left = st.work; bells = 1;
      }
    }
    let warning = false;
    if (st.running) {
      st.left -= elapsed;
      if (st.phase === 'work' && st.left <= 10 && !clapped) { clapped = true; warning = true; }
    }
    if (bells) bell(bells);
    if (warning) clap();
    onChange(st);
  }
  return { st, set, start, pause, reset, tick };
}

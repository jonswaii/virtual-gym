import * as THREE from 'three';
import { buildWorld, ZONES, ROOM } from './world.js';
import { createControls } from './controls.js';
import { createTrainer } from './trainer.js';
import { createTimer, fmt, thud } from './timer.js';
import { logRound, stats, resetProgress } from './progress.js';
import { LESSONS, SESSIONS, LINGO, GEAR, STORE, HOUSE, MERCH, SLOT } from './data.js';
import { merchArt } from './merch.js';
import { startAmbience, setSound, soundOn } from './sound.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
if (touch) document.body.classList.add('touch');
const lowPower = touch || (navigator.hardwareConcurrency || 8) <= 4;

const SPOTS = [['bags', 'Bag Row'], ['ring', 'Ring'], ['trainer', 'Trainer'], ['school', 'Technique'], ['gear', 'Store'], ['lingo', 'Lingo'], ['timer', 'Timer'], ['log', 'Progress'], ['people', 'Out There']];

// ---------- renderer ----------
// If WebGL can't start, everything below still works as plain panels.
let renderer = null, scene, camera, world = null, trainer = null, controls = null;
try {
  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) throw new Error('no webgl');
  renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: !lowPower, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, lowPower ? 1.5 : 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !lowPower;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(touch ? 72 : 66, innerWidth / innerHeight, 0.05, 80);
  world = buildWorld(scene, { lowPower });
  trainer = createTrainer(scene, world.trainerSpot);
  controls = createControls(camera, renderer.domElement, { colliders: world.colliders, bounds: ROOM, onTap });
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });
} catch (e) {
  console.warn('3D gym could not start:', e);
  renderer = null;
}

// ---------- timer ----------
const timer = createTimer(drawTimer, () => logRound());
function drawTimer(st) {
  const label = st.phase === 'ready' ? 'ROUND TIMER' : st.phase === 'done' ? 'TIME' : `${st.phase === 'rest' ? 'REST' : 'ROUND ' + st.round}  /  ${st.rounds}`;
  const color = st.phase === 'rest' ? '#5cc8ff' : st.phase === 'done' ? '#7ef0ad' : '#ff3b2e';
  const text = fmt(Math.max(0, Math.ceil(st.left)));
  if (world && text + label !== drawTimer.last) { world.timerFace.draw(text, label, color); drawTimer.last = text + label; }
  const hud = $('hud-timer');
  hud.hidden = st.phase === 'ready';
  hud.className = st.phase;
  hud.innerHTML = `${text}<small>${st.phase === 'done' ? 'DONE. GOOD WORK.' : label}${st.running || st.phase === 'done' ? '' : ' · PAUSED'}</small>`;
  if (panelZone === 'timer') renderTimerLive();
}
$('hud-timer').addEventListener('click', () => openZone('timer'));

// ---------- tapping things ----------
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function onTap(x, y) {
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(world.interactives, false)[0];
  if (!hit) return;
  const o = hit.object, me = controls.state;
  if (o.userData.floor) {
    if (hit.distance > 14) return;
    const p = hit.point;
    controls.goTo([p.x, p.z], [p.x + (p.x - me.x), 1.65, p.z + (p.z - me.z)], Math.min(1.6, 0.25 + hit.distance / 4));
    return;
  }
  const zone = o.userData.zone;
  if (o.userData.bag && hit.distance < 2.6) {
    world.hitBag(o.userData.bag, me.x, me.z); thud(); return;
  }
  openZone(zone, { walk: true });
}

function jumpTo(zone, after) {
  if (!controls) { after?.(); return; }
  const z = ZONES[zone];
  const d = Math.hypot(controls.state.x - z.stand[0], controls.state.z - z.stand[1]);
  if (d < 3.2) { controls.faceTo(z.look); after?.(); return; }
  if (d < 7) { controls.goTo(z.stand, z.look, 0.9); setTimeout(() => after?.(), 500); return; }
  const f = $('fade'); f.classList.add('on');
  setTimeout(() => {
    controls.goTo(z.stand, z.look, 0.001); controls.update(0.016);
    f.classList.remove('on'); after?.();
  }, 230);
}

// ---------- sound ----------
const sb = $('sound');
const drawSound = () => { sb.textContent = soundOn() ? 'Sound on' : 'Sound off'; sb.setAttribute('aria-pressed', String(soundOn())); };
sb.addEventListener('click', e => { e.stopPropagation(); setSound(!soundOn()); drawSound(); });
drawSound();
const kick = () => startAmbience();
addEventListener('pointerdown', kick, { once: true });
addEventListener('keydown', kick, { once: true });

// ---------- spot buttons ----------
$('spots').innerHTML = SPOTS.map(([id, n]) => `<button data-z="${id}">${n}</button>`).join('');
$('spots').addEventListener('click', e => { const b = e.target.closest('button'); if (b) openZone(b.dataset.z, { walk: true }); });

// ---------- proximity prompt ----------
let nearZone = null;
function checkNear() {
  if (!controls) return;
  const me = controls.state;
  let best = null, bd = 2.4;
  for (const [id, z] of Object.entries(ZONES)) {
    const d = Math.hypot(me.x - z.stand[0], me.z - z.stand[1]);
    if (d < bd) { bd = d; best = id; }
  }
  if (best !== nearZone) {
    nearZone = best;
    const p = $('prompt');
    p.hidden = !best || panelZone === best;
    if (best) p.innerHTML = `${touch ? '' : '<kbd>E</kbd>'}${ZONES[best].name.toUpperCase()}`;
  }
}
$('prompt').addEventListener('click', () => nearZone && openZone(nearZone));
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input')) return;
  if ((e.code === 'KeyE' || e.code === 'Enter') && nearZone && !e.repeat) openZone(nearZone);
  if (e.code === 'Escape') { if (!$('panel').hidden) closePanel(); else closeLesson(); }
  if (e.code === 'Space' && !e.repeat) { if (timer.st.phase !== 'ready' && timer.st.phase !== 'done') { e.preventDefault(); timer.st.running ? timer.pause() : timer.start(); } }
});

// ---------- panels ----------
let panelZone = null;
function openZone(zone, { walk = false } = {}) {
  if (!zone) return;
  const show = () => openPanel(zone);
  if (walk || !controls) jumpTo(zone, show); else { controls.faceTo(ZONES[zone].look); show(); }
}
function openPanel(zone) {
  panelZone = zone;
  $('panel-title').textContent = ZONES[zone].name;
  $('panel-body').innerHTML = PANELS[zone]();
  $('panel').classList.toggle('wide', zone === 'gear');
  $('panel').hidden = false;
  $('prompt').hidden = true;
  $('panel-body').scrollTop = 0;
  BIND[zone]?.($('panel-body'));
}
function closePanel() { $('panel').hidden = true; panelZone = null; nearZone = '__'; }
$('panel-close').addEventListener('click', closePanel);

const lessonRow = l => {
  const ready = takeState.get(l.id);
  return `<div class="row"><div><b>${esc(l.name)}</b>
    <span class="tag ${ready ? 'live' : 'wait'}">${ready ? 'take loaded' : 'waiting on Jon\u2019s footage'}</span></div>
    <button class="btn small" data-lesson="${l.id}">Open</button></div>`;
};
const cueList = l => `<ol class="cues">${l.cues.map(c => `<li class="${c.slot ? 'slot' : ''}">${esc(c.text)}</li>`).join('')}</ol>`;

const PANELS = {
  bags: () => `
    <p>Follow-along rounds, fighter work, not gym-bro stuff. Tap a bag up close to hit it.</p>
    ${SESSIONS.map(s => `<div class="row"><div><b>${esc(s.name)}</b>
      <span>${s.rounds} rounds · ${fmt(s.work)} on · ${fmt(s.rest)} rest</span><br>
      <span class="slot">${s.drills.length ? esc(s.drills.join(' · ')) : 'Drills: Jon\u2019s to write'}</span></div>
      <button class="btn small" data-session="${s.id}">Start</button></div>`).join('')}
    <p style="margin-top:14px">Jon runs each session on camera, rep for rep. Until those are shot, the timer runs the rounds.</p>`,
  ring: () => `
    <p>Sparring lives here. Learn it right before you get in.</p>
    ${lessonRow(LESSONS.find(l => l.id === 'spar'))}
    <h3>Sparring rounds</h3>
    <div class="row"><div><b>3 rounds</b><span>3:00 on · 1:00 rest</span></div><button class="btn small" data-preset="3,180,60">Start</button></div>
    <div class="row"><div><b>5 rounds</b><span>2:00 on · 1:00 rest</span></div><button class="btn small" data-preset="5,120,60">Start</button></div>
    <p>Finding real partners and local gyms comes later, through the Out There door.</p>`,
  trainer: () => `
    <p>This is where digitized Jon trains you, stylized and built from his real filmed motion. The grey stand-in holds the spot until then. It never shows a move.</p>
    <h3>Takes</h3>
    ${LESSONS.map(lessonRow).join('')}
    <h3>How a take gets in</h3>
    <p>Jon films one clean full-speed take per move on his phone. Rokoko Vision turns it into motion. Slow motion is made from that take, never filmed slow.</p>`,
  school: () => `
    <p>Correct mechanics first. Every lesson plays three ways: full speed, slow motion, and a breakdown that calls out the mechanics on the body.</p>
    ${LESSONS.map(lessonRow).join('')}`,
  gear: () => storeGrid('all'),
  lingo: () => `
    <p>Fight talk, so you know what people mean in the gym.</p>
    <input type="search" id="lingo-q" placeholder="Search a word" aria-label="Search the lingo">
    <dl class="lingo" id="lingo-list">${lingoList('')}</dl>`,
  timer: () => `<div id="timer-live"></div>
    <h3>Presets</h3>
    <div class="btns">
      <button class="btn ghost small" data-preset="3,180,60">3 × 3:00</button>
      <button class="btn ghost small" data-preset="5,180,60">5 × 3:00</button>
      <button class="btn ghost small" data-preset="6,120,45">6 × 2:00</button>
    </div>
    <div class="custom">
      <label>Rounds<input type="number" id="t-r" min="1" max="20" value="${timer.st.rounds}"></label>
      <label>Work (sec)<input type="number" id="t-w" min="10" max="600" step="10" value="${timer.st.work}"></label>
      <label>Rest (sec)<input type="number" id="t-s" min="0" max="300" step="5" value="${timer.st.rest}"></label>
    </div>
    <p>Bell starts and ends each round. Two claps at 10 seconds left. Space bar pauses.</p>`,
  log: () => {
    const s = stats();
    return `<div class="stats"><div><b>${s.rounds}</b><span>rounds</span></div><div><b>${s.sessions}</b><span>days trained</span></div><div><b>${s.streak}</b><span>day streak</span></div></div>
      <p>${s.last ? 'Last round: ' + new Date(s.last).toLocaleString() : 'No rounds yet. Finish a round on the timer and it lands here.'}</p>
      <p>Kept on this device only. Form checks on your own clips come later.</p>
      <button class="btn ghost small" id="reset-progress">Clear my log</button>`;
  },
  people: () => `
    <p>Coming later:</p>
    <div class="row"><div><b>Friends</b><span>train with people you know</span></div><span class="tag">later</span></div>
    <div class="row"><div><b>Competition</b><span>rounds, streaks, head to head</span></div><span class="tag">later</span></div>
    <div class="row"><div><b>Local gyms</b><span>find a real gym near you</span></div><span class="tag">later</span></div>
    <div class="row"><div><b>Partners</b><span>sparring and training partners nearby</span></div><span class="tag">later</span></div>`,
};

// ---------- the store (gear wall) ----------
// Fight gear is real stock at MMA Warehouse; Buy opens their page.
// Merch is mockups until the Fourthwall products exist.
const link = g => g.aff || g.url;
const FILTERS = [['all', 'All'], ['gear', 'Fight gear'], ['merch', 'Gym merch']];
function storeGrid(filter) {
  const gear = filter !== 'merch' ? GEAR.map((g, i) => `
    <button class="prod" data-gear="${i}">
      <span class="ph"><img src="${esc(g.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('noimg');this.remove()"><em>${esc(g.kind)}</em></span>
      <span class="brand">${esc(g.brand)}</span><b>${esc(g.name)}</b>
      <span class="price">${esc(g.price)} <small>at ${esc(STORE.name)}</small></span>
    </button>`).join('') : '';
  const merch = filter !== 'gear' ? MERCH.items.map(m => `
    <button class="prod" data-merch="${m.id}">
      <span class="ph merch">${merchArt(m, MERCH.print)}</span>
      <span class="brand">Gym merch</span><b>${esc(m.name)}</b>
      <span class="price soon">${m.url ? 'Printed when you order' : 'Not on sale yet'}</span>
    </button>`).join('') : '';
  const live = GEAR.some(g => g.aff);
  return `
    <div class="chips" role="tablist">${FILTERS.map(([id, n]) => `<button role="tab" aria-selected="${id === filter}" data-filter="${id}">${n}</button>`).join('')}</div>
    ${filter !== 'merch' ? `<div class="house"><b>${esc(HOUSE.name)}</b><span>${esc(HOUSE.note)}</span></div>` : ''}
    <div class="shop">${gear}${merch}</div>
    <p class="fine">Fight gear ships from ${esc(STORE.name)}. Prices are theirs as of ${esc(STORE.checked)}; their page has today\u2019s price and stock.${live ? ' Some links earn the gym a small cut, at no extra cost to you.' : ''} Gym merch is printed on demand.</p>`;
}
function gearDetail(i) {
  const g = GEAR[i];
  return `
    <button class="back" data-back>\u2190 Store</button>
    <div class="pdp">
      <div class="ph big"><img src="${esc(g.img)}" alt="${esc(g.name)}" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('noimg');this.remove()"><em>${esc(g.kind)}</em></div>
      <div>
        <span class="brand">${esc(g.brand)}</span>
        <h3 class="pname">${esc(g.name)}</h3>
        <p class="price">${esc(g.price)} <small>${esc(STORE.name)} price, ${esc(STORE.checked)}</small></p>
        <div class="opt"><span>Sizes</span>${g.sizes.map(z => `<i>${esc(z)}</i>`).join('')}</div>
        <div class="opt"><span>Colors</span>${g.colors.map(c => `<i>${esc(c)}</i>`).join('')}</div>
        <a class="btn buy" href="${esc(link(g))}" target="_blank" rel="${g.aff ? 'sponsored ' : ''}noopener">Buy at ${esc(STORE.name)} \u2197</a>
        <p class="fine">You pick size and color and check out on ${esc(STORE.name)}. They ship it and handle returns.</p>
      </div>
    </div>`;
}
function merchDetail(id) {
  const m = MERCH.items.find(x => x.id === id);
  return `
    <button class="back" data-back>\u2190 Store</button>
    <div class="pdp">
      <div class="ph big merch">${merchArt(m, MERCH.print)}</div>
      <div>
        <span class="brand">Gym merch</span>
        <h3 class="pname">${esc(m.name)}</h3>
        <p class="price soon">${m.url ? 'Printed when you order' : 'Not on sale yet'}</p>
        <div class="opt"><span>Sizes</span>${m.sizes.map(z => `<i>${esc(z)}</i>`).join('')}</div>
        <p class="fine">On a ${esc(m.blank)}. Printed on demand, so nothing sits in a warehouse.</p>
        ${m.url ? `<a class="btn buy" href="${esc(m.url)}" target="_blank" rel="noopener">Buy</a>` : `<button class="btn buy" disabled>Coming soon</button>`}
      </div>
    </div>`;
}
function bindStore(el) {
  el.onclick = e => {
    const f = e.target.closest('[data-filter]'), gi = e.target.closest('[data-gear]'), mi = e.target.closest('[data-merch]'), back = e.target.closest('[data-back]');
    if (f) el.innerHTML = storeGrid(f.dataset.filter);
    else if (gi) el.innerHTML = gearDetail(+gi.dataset.gear);
    else if (mi) el.innerHTML = merchDetail(mi.dataset.merch);
    else if (back) el.innerHTML = storeGrid('all');
    else return;
    el.scrollTop = 0;
  };
}

function lingoList(q) {
  q = q.trim().toLowerCase();
  return LINGO.filter(([t, d]) => !q || t.toLowerCase().includes(q) || d.toLowerCase().includes(q))
    .map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('') || '<dd>Nothing yet for that one.</dd>';
}

function renderTimerLive() {
  const st = timer.st, el = $('timer-live'); if (!el) return;
  const sub = st.phase === 'ready' ? `${st.rounds} rounds · ${fmt(st.work)} on · ${fmt(st.rest)} rest` : st.phase === 'done' ? 'Done.' : `${st.phase === 'rest' ? 'Rest' : 'Round ' + st.round} of ${st.rounds}`;
  el.innerHTML = `<div class="timer-big">${fmt(Math.max(0, Math.ceil(st.left)))}</div><div class="timer-sub">${sub}</div>
    <div class="btns"><button class="btn" id="t-go">${st.running ? 'Pause' : st.phase === 'ready' || st.phase === 'done' ? 'Start' : 'Resume'}</button>
    <button class="btn ghost" id="t-reset">Reset</button></div>`;
  $('t-go').onclick = () => (timer.st.running ? timer.pause() : timer.start());
  $('t-reset').onclick = () => timer.reset();
}

const startPreset = (r, w, s) => { timer.set({ rounds: r, work: w, rest: s }); timer.start(); };
const BIND = {
  gear: el => bindStore(el),
  bags: el => el.querySelectorAll('[data-session]').forEach(b => b.onclick = () => {
    const s = SESSIONS.find(x => x.id === b.dataset.session); startPreset(s.rounds, s.work, s.rest); closePanel();
    controls?.faceTo(ZONES.bags.look);
  }),
  ring: el => { bindLessons(el); bindPresets(el, true); },
  trainer: el => bindLessons(el),
  school: el => bindLessons(el),
  lingo: el => { const q = el.querySelector('#lingo-q'); q.oninput = () => { el.querySelector('#lingo-list').innerHTML = lingoList(q.value); }; },
  timer: el => {
    renderTimerLive(); bindPresets(el, false);
    const read = () => timer.set({ rounds: +$('t-r').value || 1, work: +$('t-w').value || 60, rest: +$('t-s').value || 0 });
    ['t-r', 't-w', 't-s'].forEach(id => $(id).onchange = read);
  },
  log: el => { el.querySelector('#reset-progress').onclick = () => { resetProgress(); openPanel('log'); }; },
};
function bindLessons(el) { el.querySelectorAll('[data-lesson]').forEach(b => b.onclick = () => openLesson(b.dataset.lesson)); }
function bindPresets(el, close) {
  el.querySelectorAll('[data-preset]').forEach(b => b.onclick = () => {
    const [r, w, s] = b.dataset.preset.split(',').map(Number); startPreset(r, w, s);
    if (close) closePanel(); else openPanel('timer');
  });
}

// ---------- lessons at the trainer ----------
const takeState = new Map();
async function probeTakes() {
  for (const l of LESSONS) {
    const urls = [l.take.bvh, l.take.glb];
    let ok = false;
    for (const u of urls) { try { ok = ok || (await fetch(u, { method: 'HEAD', cache: 'no-store' })).ok; } catch { /* offline */ } }
    takeState.set(l.id, ok);
  }
}
probeTakes();

let lesson = null;
const MODES = [['full', 'Full speed'], ['slow', 'Slow motion'], ['breakdown', 'Breakdown']];
$('lb-modes').innerHTML = MODES.map(([id, n]) => `<button data-mode="${id}" aria-pressed="false">${n}</button>`).join('');
$('lb-modes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.mode); });
$('lb-close').addEventListener('click', closeLesson);

function openLesson(id) {
  lesson = LESSONS.find(l => l.id === id);
  closePanel();
  jumpTo('trainer', () => {
    $('lb-name').textContent = lesson.name;
    $('lessonbar').hidden = false;
    setMode('full');
  });
}
async function setMode(m) {
  if (!lesson) return;
  for (const b of $('lb-modes').children) b.setAttribute('aria-pressed', String(b.dataset.mode === m));
  const ok = trainer ? await trainer.play(lesson, m) : false;
  const status = $('lb-status');
  if (!ok) {
    const cues = lesson.cues.filter(c => !c.slot).map(c => c.text);
    status.innerHTML = `No take yet. Jon\u2019s ${esc(lesson.name.toLowerCase())} footage goes here.` +
      (cues.length ? ` Jon\u2019s cues: <b>${cues.map(esc).join(' · ')}</b>` : ` <span class="slot">${SLOT}</span>`);
  } else {
    status.textContent = m === 'full' ? 'Full speed.' : m === 'slow' ? 'Slow motion, made from the full-speed take.' : 'Breakdown. Stops on each cue.';
  }
}
function closeLesson() { $('lessonbar').hidden = true; trainer?.stop(); lesson = null; $('callouts').innerHTML = ''; }

// cue callouts pinned to the body
const v = new THREE.Vector3();
let calloutKey = '';
function drawCallouts() {
  const box = $('callouts');
  const cue = lesson && trainer?.activeCue;
  if (!cue) { if (calloutKey) { box.innerHTML = ''; calloutKey = ''; } return; }
  const p = trainer.jointWorld(cue.joint || 'chest'); if (!p) return;
  v.copy(p).project(camera);
  if (v.z > 1) return;
  const key = cue.text;
  if (key !== calloutKey) { box.innerHTML = `<div class="callout ${cue.slot ? 'slot' : ''}">${esc(cue.text)}</div>`; calloutKey = key; }
  const x = (v.x * 0.5 + 0.5) * innerWidth + 22, y = (-v.y * 0.5 + 0.5) * innerHeight;
  box.firstChild.style.transform = `translate(${x}px,${y}px) translateY(-50%)`;
}

// ---------- no WebGL fallback ----------
function showNoGL() {
  document.body.classList.add('nogl');
  $('nogl').hidden = false;
  $('nogl-spots').innerHTML = SPOTS.map(([id, n]) => `<button data-z="${id}">${n}</button>`).join('');
  $('nogl-spots').onclick = e => { const b = e.target.closest('button'); if (b) openPanel(b.dataset.z); };
}

// ---------- hint ----------
$('hint').textContent = touch ? 'Left stick to walk · drag to look · tap anything' : 'WASD to walk · drag to look · click anything · E to use';
const hideHint = () => $('hint').classList.add('gone');
setTimeout(hideHint, 6500);
addEventListener('keydown', hideHint, { once: true });
$('gl').addEventListener('pointerdown', () => setTimeout(hideHint, 1500), { once: true });

// Deep links: /#bags, /#ring, /#trainer ...
if (location.hash && ZONES[location.hash.slice(1)]) setTimeout(() => openZone(location.hash.slice(1), { walk: true }), 300);

// ---------- loop ----------
if (renderer) {
  const clock = new THREE.Clock();
  let t = 0;
  // If the phone can't hold ~45fps, drop render resolution a notch, down to 1x.
  let frames = 0, slow = 0, dpr = renderer.getPixelRatio();
  renderer.setAnimationLoop(() => {
    const raw = clock.getDelta();
    const dt = Math.min(raw, 0.05); t += dt;
    if (t > 2 && dpr > 1 && !document.hidden) {
      frames++; if (raw > 1 / 45) slow++;
      if (frames === 90) {
        if (slow > 45) { dpr = Math.max(1, dpr - 0.25); renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight); }
        frames = slow = 0;
      }
    }
    controls.update(dt);
    world.update(dt, t);
    trainer.update(dt, t);
    timer.tick();
    checkNear();
    drawCallouts();
    renderer.render(scene, camera);
  });
  controls.goTo([0, 7.4], [0, 1.6, -1.5], 0.001); // face the ring on load
} else {
  showNoGL();
  setInterval(() => timer.tick(), 200);
}
window.__gym = { controls, openZone, timer, trainer, camera };

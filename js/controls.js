// First-person walking: WASD/arrows + drag-to-look on desktop,
// left thumb stick + drag-to-look on touch. Taps are reported separately.
import * as THREE from 'three';

const EYE = 1.65, RADIUS = 0.35, WALK = 2.6, JOG = 4.4;

export function createControls(camera, dom, { colliders, bounds, onTap }) {
  const state = { x: 0, z: 7.4, yaw: 0, pitch: -0.04, bob: 0, locked: false };
  const look = { yaw: 0, pitch: -0.04 }; // where drag wants the view; state eases toward it
  const keys = new Set();
  const stick = { x: 0, y: 0, active: false };
  let auto = null; // {from, to, t, dur}

  // ---- keyboard ----
  const KEYMAP = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 'run', ShiftRight: 'run' };
  addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input,textarea,select')) return;
    const k = KEYMAP[e.code];
    if (k) { keys.add(k); if (e.code.startsWith('Arrow')) e.preventDefault(); }
  });
  addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) keys.delete(k); });
  addEventListener('blur', () => keys.clear());

  // ---- drag to look + tap ----
  // On touch, a finger that lands in the lower-left corner grabs the stick
  // right where it lands, so you don't have to hit the pad exactly.
  const pointers = new Map();
  const inStickZone = (x, y) => x < Math.min(innerWidth * 0.42, 260) && y > innerHeight * 0.55;
  dom.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' && pad && stickId === null && inStickZone(e.clientX, e.clientY)) {
      stickStart(e, true); return;
    }
    if (pointers.size === 0) dom.setPointerCapture?.(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: 0, touch: e.pointerType === 'touch' });
  });
  dom.addEventListener('pointermove', e => {
    if (e.pointerId === stickId) { stickMove(e); return; }
    const p = pointers.get(e.pointerId); if (!p || state.locked) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY; p.moved += Math.abs(dx) + Math.abs(dy);
    // touch: a full swipe across the screen turns about 200 degrees, whatever the phone
    const s = p.touch ? 3.5 / Math.max(320, Math.min(innerWidth, 900)) : 0.0042;
    if (p.touch && p.moved < 6) return; // ignore jitter at the start of a tap
    look.yaw += dx * s; look.pitch -= dy * s * 0.85;
    look.pitch = Math.max(-1.1, Math.min(0.9, look.pitch));
    auto = null;
  });
  const end = e => {
    if (e.pointerId === stickId) { stickEnd(e); return; }
    const p = pointers.get(e.pointerId); if (!p) return;
    pointers.delete(e.pointerId);
    if (e.type === 'pointerup' && p.moved < (p.touch ? 14 : 10) && performance.now() - p.t < 500) onTap(e.clientX, e.clientY);
  };
  dom.addEventListener('pointerup', end);
  dom.addEventListener('pointercancel', end);
  dom.addEventListener('contextmenu', e => e.preventDefault());

  // ---- on-screen thumb stick ----
  const pad = document.getElementById('stick');
  const knob = pad?.querySelector('i');
  let stickId = null, cx = 0, cy = 0;
  const R = 50, DEAD = 0.14;
  function stickStart(e, floating) {
    stickId = e.pointerId; (floating ? dom : pad).setPointerCapture?.(e.pointerId);
    if (floating) {
      pad.style.left = `${e.clientX - pad.offsetWidth / 2}px`;
      pad.style.top = `${e.clientY - pad.offsetHeight / 2}px`;
      pad.style.bottom = 'auto';
      cx = e.clientX; cy = e.clientY;
    } else {
      const r = pad.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
    }
    pad.classList.add('on');
    stick.active = true; stickMove(e); auto = null;
  }
  function stickMove(e) {
    if (e.pointerId !== stickId) return;
    let dx = e.clientX - cx, dy = e.clientY - cy; const L = Math.hypot(dx, dy);
    if (L > R) { dx *= R / L; dy *= R / L; }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    // dead zone, then a soft curve so small pushes creep and full pushes go
    const m = Math.min(1, L / R);
    const k = m < DEAD ? 0 : Math.pow((m - DEAD) / (1 - DEAD), 1.5) / (m || 1);
    stick.x = (dx / R) * k; stick.y = (dy / R) * k; stick.mag = m;
  }
  function stickEnd(e) {
    if (e.pointerId !== stickId) return;
    stickId = null; stick.active = false; stick.x = stick.y = stick.mag = 0; knob.style.transform = '';
    pad.classList.remove('on'); pad.style.left = pad.style.top = pad.style.bottom = '';
  }
  if (pad) {
    pad.addEventListener('pointerdown', e => stickStart(e, false));
    pad.addEventListener('pointermove', stickMove);
    pad.addEventListener('pointerup', stickEnd); pad.addEventListener('pointercancel', stickEnd);
  }

  // ---- collision: circle vs boxes/circles, slide along them ----
  function resolve(x, z) {
    x = Math.max(-bounds.x + RADIUS + 0.2, Math.min(bounds.x - RADIUS - 0.2, x));
    z = Math.max(-bounds.z + RADIUS + 0.2, Math.min(bounds.z - RADIUS - 0.2, z));
    for (const b of colliders.boxes) {
      const nx = Math.max(b.minX, Math.min(x, b.maxX)), nz = Math.max(b.minZ, Math.min(z, b.maxZ));
      const dx = x - nx, dz = z - nz, d = Math.hypot(dx, dz);
      if (d < RADIUS) {
        if (d > 1e-5) { x = nx + (dx / d) * RADIUS; z = nz + (dz / d) * RADIUS; }
        else { // inside: push out the shortest way
          const opts = [[b.minX - RADIUS, z], [b.maxX + RADIUS, z], [x, b.minZ - RADIUS], [x, b.maxZ + RADIUS]];
          opts.sort((a, c) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(c[0] - x, c[1] - z));
          [x, z] = opts[0];
        }
      }
    }
    for (const c of colliders.circles) {
      const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), min = c.r + RADIUS;
      if (d < min && d > 1e-5) { x = c.x + (dx / d) * min; z = c.z + (dz / d) * min; }
    }
    return [x, z];
  }

  // Smoothly carry the camera to a stand spot facing a target.
  function goTo(stand, look, dur = 1.1) {
    const [x, z] = resolve(stand[0], stand[1]);
    const dx = look[0] - x, dz = look[2] - z;
    const yaw = Math.atan2(dx, -dz);
    const pitch = Math.atan2(look[1] - EYE, Math.hypot(dx, dz));
    let fromYaw = state.yaw;
    const dy = ((yaw - fromYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    auto = { from: { x: state.x, z: state.z, yaw: fromYaw, pitch: state.pitch }, to: { x, z, yaw: fromYaw + dy, pitch }, t: 0, dur };
  }
  function faceTo(look, dur = 0.6) { goTo([state.x, state.z], look, dur); }

  const fwd = new THREE.Vector3(), right = new THREE.Vector3();
  function update(dt) {
    let mx = 0, mz = 0;
    if (!state.locked) {
      if (keys.has('f')) mz += 1; if (keys.has('b')) mz -= 1;
      if (keys.has('l')) mx -= 1; if (keys.has('r')) mx += 1;
      if (stick.active) { mx += stick.x; mz -= stick.y; }
    }
    const moving = Math.hypot(mx, mz) > 0.05;
    if (moving) {
      auto = null;
      const L = Math.max(1, Math.hypot(mx, mz));
      const speed = (keys.has('run') || (stick.active && stick.mag > 0.97)) ? JOG : WALK;
      fwd.set(Math.sin(state.yaw), 0, -Math.cos(state.yaw));
      right.set(Math.cos(state.yaw), 0, Math.sin(state.yaw));
      const vx = (fwd.x * mz + right.x * mx) / L * speed * dt;
      const vz = (fwd.z * mz + right.z * mx) / L * speed * dt;
      [state.x, state.z] = resolve(state.x + vx, state.z + vz);
      state.bob += dt * speed * 2.4;
    } else {
      state.bob *= 0.9;
    }
    if (auto) {
      auto.t += dt / auto.dur;
      const k = auto.t >= 1 ? 1 : 1 - Math.pow(1 - auto.t, 3);
      state.x = auto.from.x + (auto.to.x - auto.from.x) * k;
      state.z = auto.from.z + (auto.to.z - auto.from.z) * k;
      state.yaw = auto.from.yaw + (auto.to.yaw - auto.from.yaw) * k;
      state.pitch = auto.from.pitch + (auto.to.pitch - auto.from.pitch) * k;
      if (auto.t >= 1) auto = null;
      look.yaw = state.yaw; look.pitch = state.pitch;
    } else {
      // ease toward where the finger or mouse put the view: smooth on touch, near-instant on mouse
      const k = 1 - Math.exp(-dt * 28);
      state.yaw += (look.yaw - state.yaw) * k; state.pitch += (look.pitch - state.pitch) * k;
    }
    camera.position.set(state.x, EYE + (moving ? Math.sin(state.bob) * 0.035 : 0), state.z);
    camera.rotation.set(0, 0, 0);
    camera.rotateY(-state.yaw);
    camera.rotateX(state.pitch);
    return moving || !!auto;
  }

  return { state, update, goTo, faceTo, resolve, get busy() { return !!auto; } };
}

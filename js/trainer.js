// The trainer slot.
//
// Until Jon's character and takes exist, a plain grey stand-in holds the
// spot in a guard stance. It is NOT Jon and it never demonstrates a move:
// every move shown here must come from Jon's real filmed motion.
//
// Drop files in and they take over automatically:
//   assets/trainer/jon.glb   stylized Jon, with mocap clips named after
//                            each lesson (jab, cross, hook, sweep, spar)
//   assets/mocap/jab.bvh     a raw take straight out of Rokoko Vision;
//                            shown as a skeleton so the take can be checked
//                            before the character is finished
import * as THREE from 'three';

const JOINT_PATTERNS = {
  head: /head/i,
  chest: /spine2|chest|upperchest|spine1/i,
  hips: /hips|pelvis|root/i,
  leadHand: /(left|_l\b|\.l\b|l_).*hand|lefthand/i,
  rearHand: /(right|_r\b|\.r\b|r_).*hand|righthand/i,
  leadFoot: /(left|_l\b|\.l\b|l_).*(foot|ankle)|leftfoot/i,
  rearFoot: /(right|_r\b|\.r\b|r_).*(foot|ankle)|rightfoot/i,
};

export function createTrainer(scene, spot) {
  const root = new THREE.Group();
  root.position.copy(spot);
  root.rotation.y = -0.55; // face whoever stands at the trainer corner
  scene.add(root);

  const standIn = buildStandIn();
  root.add(standIn.group);

  let mixer = null, action = null, clip = null, take = null; // take = {kind, object, joints}
  let mode = 'idle', breakdown = null;
  const cache = new Map();

  async function exists(url) {
    try { const r = await fetch(url, { method: 'HEAD', cache: 'no-store' }); return r.ok; } catch { return false; }
  }

  async function loadTake(lesson) {
    const key = lesson.id;
    if (cache.has(key)) return cache.get(key);
    let result = null;
    const t = lesson.take || {};
    if (t.glb && await exists(t.glb)) {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      const gltf = await new GLTFLoader().loadAsync(t.glb);
      const c = gltf.animations.find(a => a.name.toLowerCase() === (t.clip || '').toLowerCase());
      if (c) result = { kind: 'glb', object: gltf.scene, clip: c };
    }
    if (!result && t.bvh && await exists(t.bvh)) {
      const { BVHLoader } = await import('three/addons/loaders/BVHLoader.js');
      const bvh = await new BVHLoader().loadAsync(t.bvh);
      result = { kind: 'bvh', ...skeletonFigure(bvh), clip: bvh.clip };
    }
    cache.set(key, result);
    return result;
  }

  function clearTake() {
    if (take) root.remove(take.object);
    mixer?.stopAllAction(); mixer = null; action = null; clip = null; take = null;
    standIn.group.visible = true;
  }

  // Returns true if a real take is playing, false if we're still waiting on footage.
  async function play(lesson, newMode) {
    const got = await loadTake(lesson);
    if (!got) { clearTake(); mode = 'idle'; breakdown = null; return false; }
    if (!take || take.clip !== got.clip) {
      clearTake();
      take = got; clip = got.clip;
      root.add(got.object);
      standIn.group.visible = false;
      mixer = new THREE.AnimationMixer(got.object);
      action = mixer.clipAction(clip);
      action.play();
      mixer.update(0);
      got.ground?.();
    }
    mode = newMode;
    action.paused = false;
    action.time = 0;
    if (mode === 'full') { action.timeScale = 1; action.setLoop(THREE.LoopRepeat); }
    if (mode === 'slow') { action.timeScale = 0.25; action.setLoop(THREE.LoopRepeat); }
    if (mode === 'breakdown') {
      action.timeScale = 0.4; action.setLoop(THREE.LoopRepeat);
      const n = lesson.cues.length;
      // Stops come from the lesson data. Missing times are spread evenly as placeholders.
      const stops = lesson.cues.map((c, i) => ({ ...c, t: c.t ?? clip.duration * (i + 1) / (n + 1) }));
      breakdown = { stops, i: 0, hold: 0 };
    } else breakdown = null;
    return true;
  }

  function stop() { if (action) action.paused = true; mode = 'idle'; breakdown = null; }

  // The cue currently being called out (breakdown), or null.
  let activeCue = null;
  function update(dt, t) {
    standIn.idle(t);
    activeCue = null;
    if (!mixer) return;
    if (breakdown && action) {
      const s = breakdown.stops[breakdown.i];
      if (breakdown.hold > 0) {
        breakdown.hold -= dt; activeCue = s;
        if (breakdown.hold <= 0) { action.paused = false; breakdown.i = (breakdown.i + 1) % breakdown.stops.length; if (breakdown.i === 0) action.time = 0; }
      } else if (s && action.time >= s.t) {
        action.paused = true; breakdown.hold = 2.4; activeCue = s;
      }
    }
    mixer.update(dt);
  }

  const tmp = new THREE.Vector3();
  function jointWorld(name) {
    const obj = take ? findJoint(take.object, name) : standIn.joints[name];
    if (!obj) return null;
    return obj.getWorldPosition(tmp).clone();
  }
  const jointCache = new WeakMap();
  function findJoint(object, name) {
    let m = jointCache.get(object); if (!m) { m = {}; jointCache.set(object, m); }
    if (name in m) return m[name];
    let hit = null; const re = JOINT_PATTERNS[name];
    if (re) object.traverse(o => { if (!hit && (o.isBone || o.type === 'Bone' || o.userData.joint) && re.test(o.name)) hit = o; });
    return (m[name] = hit);
  }

  return {
    root, play, stop, update, jointWorld,
    get mode() { return mode; },
    get hasTake() { return !!take; },
    get activeCue() { return activeCue; },
    get headWorld() { return jointWorld('head') || root.position.clone().add(new THREE.Vector3(0, 1.6, 0)); },
  };
}

// A raw BVH take shown as a stick figure, scaled to about 1.8 m tall.
export function skeletonFigure(bvh) {
  const group = new THREE.Group();
  const holder = new THREE.Group(); group.add(holder);
  const bones = bvh.skeleton.bones;
  holder.add(bones[0]);
  holder.updateMatrixWorld(true);
  const box = new THREE.Box3();
  bones.forEach(b => box.expandByPoint(b.getWorldPosition(new THREE.Vector3())));
  const s = 1.8 / Math.max(0.01, box.max.y - box.min.y);
  holder.scale.setScalar(s);
  holder.position.set(-(box.min.x + box.max.x) / 2 * s, -box.min.y * s, -(box.min.z + box.max.z) / 2 * s);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffb340, roughness: 0.5, emissive: 0x3a2000 });
  const jointMat = new THREE.MeshBasicMaterial({ color: 0xffe3b0 });
  const up = new THREE.Vector3(0, 1, 0);
  for (const b of bones) {
    b.add(new THREE.Mesh(new THREE.SphereGeometry(0.03 / s, 10, 8), jointMat));
    for (const c of b.children) {
      if (!c.isBone) continue;
      const len = c.position.length(); if (len < 1e-6) continue;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018 / s, 0.018 / s, len, 6), mat);
      bar.position.copy(c.position).multiplyScalar(0.5);
      bar.quaternion.setFromUnitVectors(up, c.position.clone().normalize());
      b.add(bar);
    }
  }
  // Rokoko takes carry absolute hip height, so stand the figure on the floor
  // after the first frame is applied, not from the rest pose.
  const ground = () => {
    group.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
    let minY = Infinity;
    bones.forEach(b => { minY = Math.min(minY, b.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv).y); });
    if (isFinite(minY)) holder.position.y -= minY;
  };
  return { object: group, ground };
}

// Grey stand-in: no face, no likeness, guard stance only.
function buildStandIn() {
  const group = new THREE.Group();
  const clay = new THREE.MeshStandardMaterial({ color: 0x8d8a85, roughness: 0.75 });
  const wraps = new THREE.MeshStandardMaterial({ color: 0xb8231c, roughness: 0.6 });
  const joints = {};
  const J = (name, parent, x, y, z) => { const g = new THREE.Group(); g.name = name; g.userData.joint = true; g.position.set(x, y, z); parent.add(g); joints[name] = g; return g; };
  const limb = (parent, len, r, mat = clay) => {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.01, len - r * 2), 4, 10), mat);
    m.position.y = -len / 2; m.castShadow = true; parent.add(m); return m;
  };

  const hips = J('hips', group, 0, 0.98, 0);
  const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.12, 4, 10), clay); pelvis.rotation.z = Math.PI / 2; pelvis.castShadow = true; hips.add(pelvis);
  const spine = J('spine', hips, 0, 0.08, 0);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.32, 4, 12), clay); torso.position.y = 0.26; torso.scale.set(1.15, 1, 0.75); torso.castShadow = true; spine.add(torso);
  const chest = J('chest', spine, 0, 0.42, 0);
  const neck = J('neck', chest, 0, 0.1, 0);
  const head = J('head', neck, 0, 0.14, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 14), clay); skull.scale.set(0.9, 1.1, 1); skull.castShadow = true; head.add(skull);

  const arm = (side) => {
    const sh = J(side + 'Shoulder', chest, side === 'l' ? 0.21 : -0.21, 0.02, 0);
    limb(sh, 0.3, 0.055);
    const el = J(side + 'Elbow', sh, 0, -0.3, 0);
    limb(el, 0.27, 0.048);
    const hand = J(side === 'l' ? 'leadHand' : 'rearHand', el, 0, -0.28, 0);
    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), wraps); fist.castShadow = true; hand.add(fist);
    return { sh, el };
  };
  const leg = (side) => {
    const hp = J(side + 'Hip', hips, side === 'l' ? 0.1 : -0.1, -0.05, 0);
    limb(hp, 0.44, 0.07);
    const kn = J(side + 'Knee', hp, 0, -0.44, 0);
    limb(kn, 0.42, 0.06);
    const ft = J(side === 'l' ? 'leadFoot' : 'rearFoot', kn, 0, -0.43, 0);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.22), clay); foot.position.set(0, -0.02, 0.06); foot.castShadow = true; ft.add(foot);
    return { hp, kn, ft };
  };
  const L = arm('l'), R = arm('r'), LL = leg('l'), RL = leg('r');

  // Orthodox guard (left foot forward), hands up. A pose, not a lesson.
  group.rotation.y = -0.35;
  LL.hp.rotation.set(-0.38, 0, 0.05); LL.kn.rotation.x = 0.3; LL.ft.rotation.x = 0.08;
  RL.hp.rotation.set(0.3, 0, -0.06); RL.kn.rotation.x = 0.28; RL.ft.rotation.x = -0.5;
  L.sh.rotation.set(-1.15, 0, -0.35); L.el.rotation.set(-1.9, 0, 0);
  R.sh.rotation.set(-0.85, 0, 0.45); R.el.rotation.set(-2.2, 0, 0);
  spine.rotation.x = 0.08; head.rotation.x = 0.12;

  function idle(t) {
    hips.position.y = 0.95 + Math.sin(t * 2.2) * 0.012;
    chest.rotation.x = Math.sin(t * 1.1) * 0.02;
  }
  return { group, joints, idle };
}

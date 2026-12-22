// Builds the gym. Units are meters. The room runs x -12..12, z -9..9.
// You walk in through the front door (z = +9) facing the ring.
import * as THREE from 'three';
import * as T from './textures.js';
import { LESSONS, LINGO } from './data.js';

export const ROOM = { x: 12, z: 9, h: 5.2 };
const RH_RING = 0.8;

// Where each zone is, where you stand to use it, and what you look at.
export const ZONES = {
  bags:    { name: 'Bag Row',          stand: [-6.6, 0.2],  look: [-9.4, 1.4, -0.2] },
  ring:    { name: 'Ring',             stand: [0, 3.4],     look: [0, 1.4, -1.5] },
  trainer: { name: 'Trainer Corner',   stand: [6.9, -3.4],  look: [8.4, 1.25, -6] },
  school:  { name: 'Technique School', stand: [8.4, 0.9],   look: [11.9, 1.9, 0.9] },
  gear:    { name: 'The Store',         stand: [-6.4, -5.6], look: [-6.4, 1.7, -8.9] },
  lingo:   { name: 'The Lingo',        stand: [9.4, 5.2],   look: [11.9, 1.7, 5.2] },
  timer:   { name: 'Round Timer',      stand: [3.4, 3.2],   look: [4.8, 3.3, -8.9] },
  log:     { name: 'Sign-in Sheet',    stand: [3.4, 6.6],   look: [3.4, 1.5, 8.9] },
  people:  { name: 'Out There',        stand: [-6.2, 6.4],  look: [-6.2, 1.3, 8.9] },
};

export function buildWorld(scene, { lowPower }) {
  const colliders = { boxes: [], circles: [] };
  const interactives = [];
  const swingers = [];
  let flicker = null; // one tired bulb by the chalkboard
  const tag = (mesh, zone, extra = {}) => { mesh.userData.zone = zone; Object.assign(mesh.userData, extra); interactives.push(mesh); return mesh; };
  const box = (minX, minZ, maxX, maxZ) => colliders.boxes.push({ minX, minZ, maxX, maxZ });
  const circle = (x, z, r) => colliders.circles.push({ x, z, r });

  scene.background = new THREE.Color(0x15100c);
  scene.fog = new THREE.Fog(0x1c140e, 12, 38);

  const M = {
    brick: new THREE.MeshStandardMaterial({ map: T.brick(), roughness: 0.95 }),
    concrete: new THREE.MeshStandardMaterial({ map: T.concrete(), roughness: 0.9 }),
    darkWood: new THREE.MeshStandardMaterial({ map: T.wood('#3b2718'), roughness: 0.85 }),
    wood: new THREE.MeshStandardMaterial({ map: T.wood('#6b4a2c'), roughness: 0.8 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x3a3a3c, metalness: 0.85, roughness: 0.35 }),
    chain: new THREE.MeshStandardMaterial({ color: 0x8a8a86, metalness: 0.9, roughness: 0.3 }),
    black: new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.7 }),
  };

  // ---------- shell ----------
  const W = ROOM.x * 2, D = ROOM.z * 2, H = ROOM.h;
  const floorTex = M.concrete.map; floorTex.repeat.set(6, 5);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), M.concrete);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  floor.userData.floor = true; interactives.push(floor);

  const blueMat = T.mat('#152a4c', 4); blueMat.repeat.set(5, 4);
  const mats = new THREE.Mesh(new THREE.PlaneGeometry(20, 15), new THREE.MeshStandardMaterial({ map: blueMat, roughness: 0.75 }));
  mats.rotation.x = -Math.PI / 2; mats.position.set(1, 0.012, -0.6); mats.receiveShadow = true; scene.add(mats);
  mats.userData.floor = true; interactives.push(mats);
  const redMat = T.mat('#7a1712', 2); redMat.repeat.set(1, 6);
  const bagStrip = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 13), new THREE.MeshStandardMaterial({ map: redMat, roughness: 0.75 }));
  bagStrip.rotation.x = -Math.PI / 2; bagStrip.position.set(-9.9, 0.02, 0); bagStrip.receiveShadow = true; scene.add(bagStrip);
  bagStrip.userData.floor = true; interactives.push(bagStrip);

  const brickWall = (w, h, rx) => { const m = M.brick.clone(); m.map = M.brick.map.clone(); m.map.needsUpdate = true; m.map.repeat.set(w / 3, h / 3); return m; };
  const walls = [
    { w: W, pos: [0, H / 2, -ROOM.z], rot: 0 },
    { w: W, pos: [0, H / 2, ROOM.z], rot: Math.PI },
    { w: D, pos: [-ROOM.x, H / 2, 0], rot: Math.PI / 2 },
    { w: D, pos: [ROOM.x, H / 2, 0], rot: -Math.PI / 2 },
  ];
  for (const wl of walls) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(wl.w, H), brickWall(wl.w, H));
    m.position.set(...wl.pos); m.rotation.y = wl.rot; m.receiveShadow = true; scene.add(m);
  }
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ color: 0x1a1612, roughness: 1 }));
  ceiling.rotation.x = Math.PI / 2; ceiling.position.y = H; scene.add(ceiling);
  // exposed beams
  for (let x = -10; x <= 10; x += 4) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, D), M.darkWood);
    b.position.set(x, H - 0.21, 0); scene.add(b);
  }
  const bagBeam = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 14), M.metal);
  bagBeam.position.set(-9.4, H - 0.55, 0); scene.add(bagBeam);
  // baseboard trim
  for (const wl of walls) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(wl.w, 0.18, 0.04), M.darkWood);
    t.position.set(wl.pos[0], 0.09, wl.pos[2]); t.rotation.y = wl.rot;
    t.translateZ(0.02); scene.add(t);
  }

  // ---------- light ----------
  scene.add(new THREE.HemisphereLight(0xffe2c0, 0x2a2018, 0.38));
  scene.add(new THREE.AmbientLight(0xffffff, 0.06));
  const sun = new THREE.DirectionalLight(0xffdcae, 1.9);
  sun.position.set(-16, 11, 2); sun.target.position.set(0, 0, 0);
  sun.castShadow = !lowPower;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10, near: 1, far: 40 });
  sun.shadow.bias = -0.0008;
  scene.add(sun, sun.target);

  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });
  const bulbs = [[0, -1.5], [-8.6, -2.4], [-8.6, 2.8], [7.6, -4.6], [8.6, 2.4], [-5.5, -6.6], [3, 6.2]];
  bulbs.forEach(([x, z], i) => {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.1), M.black);
    cord.position.set(x, H - 0.55, z); scene.add(cord);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.2, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0x2b3a2e, metalness: 0.5, roughness: 0.5, side: THREE.DoubleSide }));
    shade.position.set(x, H - 1.1, z); scene.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), i === 4 ? bulbMat.clone() : bulbMat);
    bulb.position.set(x, H - 1.2, z); scene.add(bulb);
    if (i < (lowPower ? 4 : 7)) {
      const pl = new THREE.PointLight(0xffc98a, 30, 12, 1.7);
      pl.position.set(x, H - 1.3, z); scene.add(pl);
      if (i === 4) flicker = { light: pl, bulb, base: 30 };
    }
  });

  // hood light over the ring
  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 0.5), M.metal);
  hood.position.set(0, H - 1.0, -1.5); scene.add(hood);
  const tube = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.04, 0.3), new THREE.MeshBasicMaterial({ color: 0xfff0d8 }));
  tube.position.set(0, H - 1.09, -1.5); scene.add(tube);
  [-1, 1].forEach(sx => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.9), M.black); c.position.set(sx * 0.9, H - 0.5, -1.5); scene.add(c); });
  if (!lowPower) {
    const spot = new THREE.SpotLight(0xfff0d8, 60, 9, 0.75, 0.6, 1.6);
    spot.position.set(0, H - 1.1, -1.5); spot.target.position.set(0, RH_RING, -1.5);
    scene.add(spot, spot.target);
  }

  // high windows on the left wall, with light shafts
  const winTex = T.windowGlow();
  const beamTex = T.beamGradient();
  for (const z of [-6, -1.2, 3.6]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.3), new THREE.MeshBasicMaterial({ map: winTex }));
    win.position.set(-ROOM.x + 0.02, 3.9, z); win.rotation.y = Math.PI / 2; scene.add(win);
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(1.0, 1.7, 9, 16, 1, true),
      new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })
    );
    const top = new THREE.Vector3(-ROOM.x + 0.1, 3.9, z), bottom = new THREE.Vector3(-4.5, 0, z + 0.6);
    shaft.position.copy(top).add(bottom).multiplyScalar(0.5);
    shaft.lookAt(bottom); shaft.rotateX(-Math.PI / 2);
    shaft.scale.y = top.distanceTo(bottom) / 9;
    scene.add(shaft);
  }

  // ---------- the ring ----------
  const ring = new THREE.Group(); ring.position.set(0, 0, -1.5); scene.add(ring);
  const RS = 6.2, RH = 0.8, half = RS / 2;
  const apron = new THREE.Mesh(new THREE.BoxGeometry(RS, RH, RS), [
    ...Array(2).fill(new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 0.9 })),
    new THREE.MeshStandardMaterial({ map: T.canvasFloor(), roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: 0x1b1b1d }),
    ...Array(2).fill(new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 0.9 })),
  ]);
  apron.position.y = RH / 2; apron.castShadow = apron.receiveShadow = true; ring.add(apron);
  tag(apron, 'ring');
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(RS + 0.02, 0.5, RS + 0.02), new THREE.MeshStandardMaterial({ map: T.sign('VIRTUAL GYM', '', '#101012', '#d8261b', '#101012'), roughness: 0.9 }));
  skirt.material.map.repeat.set(2, 1);
  skirt.position.y = 0.3; ring.add(skirt);
  const postMats = [0xc4161c, 0xf0f0f0, 0x1747a6, 0xf0f0f0];
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const postH = 1.55;
  corners.forEach(([cx, cz], i) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, postH, 12), M.metal);
    p.position.set(cx * (half - 0.1), RH + postH / 2 - 0.05, cz * (half - 0.1)); p.castShadow = true; ring.add(p);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.15, 0.22), new THREE.MeshStandardMaterial({ color: postMats[i], roughness: 0.6 }));
    pad.position.set(cx * (half - 0.22), RH + 0.82, cz * (half - 0.22)); pad.castShadow = true; ring.add(pad);
    tag(pad, 'ring');
  });
  const ropeCols = [0xc4161c, 0xf0f0f0, 0x1747a6];
  const tapeMat = new THREE.MeshStandardMaterial({ color: 0xd9d3c4, roughness: 0.9 });
  [0.42, 0.82, 1.22].forEach((h, ri) => {
    const rm = new THREE.MeshStandardMaterial({ color: ropeCols[ri], roughness: 0.55 });
    for (let s = 0; s < 4; s++) {
      const a = corners[s], b = corners[(s + 1) % 4];
      const A = new THREE.Vector3(a[0] * (half - 0.22), RH + h, a[1] * (half - 0.22));
      const B = new THREE.Vector3(b[0] * (half - 0.22), RH + h, b[1] * (half - 0.22));
      // ropes sag a touch in the middle, like real ones do
      const mid = A.clone().add(B).multiplyScalar(0.5); mid.y -= 0.045 + ri * 0.008;
      const curve = new THREE.QuadraticBezierCurve3(A, mid, B);
      const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.035, 8, false), rm);
      rope.castShadow = true; ring.add(rope); tag(rope, 'ring');
      // white tape wraps at the thirds
      for (const f of [0.33, 0.67]) {
        const p = curve.getPoint(f), tan = curve.getTangent(f);
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.09, 10), tapeMat);
        w.position.copy(p); w.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
        ring.add(w);
      }
    }
  });
  // towel thrown over the top rope, front side
  {
    const towelMat = new THREE.MeshStandardMaterial({ map: T.towel(), roughness: 1, side: THREE.DoubleSide });
    const tz = half - 0.22, ty = RH + 1.22 - 0.05;
    [[1, 0.5], [-1, 0.38]].forEach(([side, len]) => {
      const t = new THREE.Mesh(new THREE.PlaneGeometry(0.34, len), towelMat);
      t.position.set(-1.3, ty - len / 2 + 0.01, tz + side * 0.04); t.rotation.x = side * 0.12; ring.add(t);
    });
  }
  // water bottles on the apron edge
  [[-2.7, 0x1747a6], [-2.45, 0xe0e0e0], [2.6, 0xc4161c]].forEach(([x, c]) => {
    const b = bottle(c); b.position.set(x, RH, half - 0.12); ring.add(b);
  });
  // steps
  const steps = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.4, 0.6), M.darkWood);
  steps.position.set(1.8, 0.2, half + 0.3); steps.castShadow = true; ring.add(steps);
  box(-half - 0.25, -1.5 - half - 0.25, half + 0.25, -1.5 + half + 0.7);

  // ---------- bag row ----------
  const bagZ = [-4.6, -2.4, -0.2, 2.0];
  const bagLeathers = [T.leather('#6d120e', 'มวยไทย'), T.leather('#121212', 'VG', '#c9b27a'), T.leather('#6d120e', 'มวยไทย'), T.leather('#2b1d14', 'VG', '#d8c9a4')];
  const chainGeo = new THREE.CylinderGeometry(0.012, 0.012, 1, 6);
  const addChains = (group, topY, radius, toY) => {
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.4;
      const A = new THREE.Vector3(Math.cos(a) * radius * 0.8, topY, Math.sin(a) * radius * 0.8);
      const B = new THREE.Vector3(0, topY + 0.38, 0);
      const c = new THREE.Mesh(chainGeo, M.chain);
      c.scale.y = A.distanceTo(B); c.position.copy(A).add(B).multiplyScalar(0.5);
      c.lookAt(B); c.rotateX(Math.PI / 2); group.add(c);
    }
    const lead = new THREE.Mesh(chainGeo, M.chain);
    lead.scale.y = toY - (topY + 0.38); lead.position.y = topY + 0.38 + lead.scale.y / 2; group.add(lead);
    const swivel = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 12), M.chain);
    swivel.position.y = topY + 0.38; group.add(swivel);
  };
  const pivotY = H - 0.7;
  const ductTape = new THREE.MeshStandardMaterial({ color: 0x8c8c8a, metalness: 0.3, roughness: 0.5 });
  bagZ.forEach((z, i) => {
    const pivot = new THREE.Group(); pivot.position.set(-9.4, pivotY, z); scene.add(pivot);
    const bagH = 1.8, bottom = 0.35;
    const bag = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, bagH, 24, 1), new THREE.MeshStandardMaterial({ map: bagLeathers[i], roughness: 0.55 }));
    bag.position.y = (bottom + bagH / 2) - pivotY; bag.castShadow = true; bag.rotation.y = Math.PI * 0.5;
    pivot.add(bag);
    const capGeo = new THREE.SphereGeometry(0.19, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    const cap = new THREE.Mesh(capGeo, M.black); cap.scale.y = 0.25; cap.position.y = bottom + bagH - pivotY; pivot.add(cap);
    addChains(pivot, bottom + bagH - pivotY + 0.03, 0.19, 0);
    // old bags get taped up where they split
    if (i === 0 || i === 2) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.194, 0.194, i === 0 ? 0.16 : 0.1, 24, 1, true), ductTape);
      band.position.y = bottom + (i === 0 ? 0.95 : 1.35) - pivotY; pivot.add(band);
    }
    tag(bag, 'bags', { bag: pivot });
    swingers.push({ pivot, vx: 0, vz: 0, ax: 0, az: 0, phase: i });
    circle(-9.4, z, 0.4);
  });
  // teardrop bag
  {
    const z = 4.5;
    const pivot = new THREE.Group(); pivot.position.set(-9.4, pivotY, z); scene.add(pivot);
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20; // 0 bottom, 1 top
      const r = 0.06 + Math.sin(Math.pow(t, 0.75) * Math.PI) * 0.33 * (1 - t * 0.45);
      pts.push(new THREE.Vector2(Math.max(0.02, t > 0.97 ? 0.08 : r), 0.55 + t * 1.25));
    }
    const drop = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), new THREE.MeshStandardMaterial({ map: T.leather('#141414', 'VG', '#d8261b'), roughness: 0.5 }));
    drop.position.y = -pivotY; drop.castShadow = true; pivot.add(drop);
    addChains(pivot, 0.55 + 1.25 - pivotY + 0.02, 0.1, 0);
    tag(drop, 'bags', { bag: pivot });
    swingers.push({ pivot, vx: 0, vz: 0, ax: 0, az: 0, phase: 9 });
    circle(-9.4, z, 0.45);
  }
  // floor worn dark where people stand and work the bags
  const wear = new THREE.MeshBasicMaterial({ map: T.scuff(), transparent: true, depthWrite: false, opacity: 0.7 });
  [...bagZ, 4.5].forEach(z => {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), wear);
    d.rotation.x = -Math.PI / 2; d.rotation.z = z; d.position.set(-8.6, 0.025, z); scene.add(d);
  });
  const bagSign = signMesh('BAG ROW', 'workouts', 2.4);
  bagSign.position.set(-ROOM.x + 0.03, 2.75, -1.2); bagSign.rotation.y = Math.PI / 2; scene.add(bagSign);
  tag(bagSign, 'bags');

  // ---------- trainer corner ----------
  const tMat = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 4.2), new THREE.MeshStandardMaterial({ map: T.mat('#2a2a2a', 3), roughness: 0.8 }));
  tMat.position.set(8.6, 0.04, -6.2); tMat.receiveShadow = true; scene.add(tMat);
  const tSign = signMesh('TRAINER CORNER', 'digitized Jon', 2.8);
  tSign.position.set(8.6, 3.2, -ROOM.z + 0.03); scene.add(tSign); tag(tSign, 'trainer');
  const slot = signMesh('TRAINER SLOT', 'waiting on the jab take', 1.6, '#1b1b1b', '#ffb340', '#ffb340');
  slot.position.set(10.6, 1.0, -4.2); slot.rotation.y = -0.9; scene.add(slot); tag(slot, 'trainer');
  const slotStand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7), M.metal);
  slotStand.position.set(10.62, 0.35, -4.22); scene.add(slotStand);
  circle(8.4, -6, 0.6); circle(10.6, -4.2, 0.3);

  // ---------- technique school chalkboard ----------
  const board = new THREE.Group(); board.position.set(ROOM.x - 0.06, 1.9, 0.9); board.rotation.y = -Math.PI / 2; scene.add(board);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(3.7, 2.35, 0.08), M.wood); board.add(frame);
  const slate = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 2.15), new THREE.MeshStandardMaterial({
    map: T.chalkboard('TECHNIQUE SCHOOL', LESSONS.map((l, i) => `${i + 1}.  ${l.name}`)), roughness: 0.95,
  }));
  slate.position.z = 0.045; board.add(slate); tag(slate, 'school');
  const tray = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.05, 0.12), M.wood); tray.position.set(0, -1.12, 0.08); board.add(tray);

  // ---------- the lingo poster ----------
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.1), new THREE.MeshStandardMaterial({ map: T.lingoPoster(LINGO.map(l => l[0])), roughness: 0.9 }));
  poster.position.set(ROOM.x - 0.03, 1.75, 5.2); poster.rotation.y = -Math.PI / 2; scene.add(poster); tag(poster, 'lingo');

  // ---------- gear wall ----------
  const peg = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.6), new THREE.MeshStandardMaterial({ map: pegboard(), roughness: 0.9 }));
  peg.position.set(-6.4, 1.75, -ROOM.z + 0.03); scene.add(peg); tag(peg, 'gear');
  const gearSign = signMesh('STORE', 'fight gear + gym merch', 1.8);
  gearSign.position.set(-6.4, 3.45, -ROOM.z + 0.03); scene.add(gearSign); tag(gearSign, 'gear');
  buildGear(scene, M, tag);
  // merch hanging on the wall next to the pegboard
  [[-3.45, 0x141414, '#d8261b'], [-2.88, 0xe9e1cf, '#8f140e']].forEach(([x, col, ink], k) => {
    const tee = new THREE.Mesh(new THREE.ShapeGeometry(teeShape()), new THREE.MeshStandardMaterial({ color: col, roughness: 0.95 }));
    tee.position.set(x, 1.45 + k * 0.05, -ROOM.z + 0.04); tee.scale.setScalar(0.0032); scene.add(tee); tag(tee, 'gear');
    const pr = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.18), new THREE.MeshBasicMaterial({ map: T.printText('มวยไทย', 'VIRTUAL GYM', ink), transparent: true, depthWrite: false }));
    pr.position.set(x, 1.45 + k * 0.05 + 0.12, -ROOM.z + 0.045); scene.add(pr); tag(pr, 'gear');
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.006, 6, 16, Math.PI), M.metal);
    hook.position.set(x, 1.45 + k * 0.05 + 0.37, -ROOM.z + 0.05); scene.add(hook);
  });

  // ---------- banner + round timer on the back wall ----------
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.3), new THREE.MeshStandardMaterial({ map: T.banner(), roughness: 0.95, side: THREE.DoubleSide }));
  ban.position.set(0, 3.95, -ROOM.z + 0.05); scene.add(ban); tag(ban, 'ring');
  const face = T.timerFace();
  const timerBox = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.62, 0.16), M.black);
  timerBox.position.set(4.8, 3.3, -ROOM.z + 0.1); scene.add(timerBox); tag(timerBox, 'timer');
  const timerScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.56), new THREE.MeshBasicMaterial({ map: face.texture }));
  timerScreen.position.set(4.8, 3.3, -ROOM.z + 0.19); scene.add(timerScreen); tag(timerScreen, 'timer');
  // flags
  [[-3.6, 0xa51931], [3.6, 0x2d2a4a]].forEach(([x], i) => {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.7), new THREE.MeshStandardMaterial({ map: thaiFlag(), side: THREE.DoubleSide, roughness: 0.9 }));
    f.position.set(x * 1.75, 4.5, -ROOM.z + 0.06); scene.add(f);
  });

  // ---------- front wall: door, sign-in sheet, "out there" door ----------
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.5, 0.1), M.darkWood);
  door.position.set(0, 1.25, ROOM.z - 0.05); scene.add(door);
  const exitSign = signMesh('VIRTUAL GYM', 'working title', 1.8, '#101010', '#efe7d6');
  exitSign.position.set(0, 2.95, ROOM.z - 0.03); exitSign.rotation.y = Math.PI; scene.add(exitSign);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.82), new THREE.MeshStandardMaterial({ map: T.paperSheet(['SIGN IN', 'your rounds', 'your streak', 'tap to log']), roughness: 1 }));
  sheet.position.set(3.4, 1.5, ROOM.z - 0.04); sheet.rotation.y = Math.PI; scene.add(sheet); tag(sheet, 'log');
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.92, 0.02), M.wood);
  clip.position.set(3.4, 1.5, ROOM.z - 0.02); clip.rotation.y = Math.PI; scene.add(clip); tag(clip, 'log');
  const outDoor = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.3, 0.1), new THREE.MeshStandardMaterial({ color: 0x2c3b2f, roughness: 0.7 }));
  outDoor.position.set(-6.2, 1.15, ROOM.z - 0.05); scene.add(outDoor); tag(outDoor, 'people');
  const outSign = signMesh('OUT THERE', 'gyms + partners, later', 1.7);
  outSign.position.set(-6.2, 2.7, ROOM.z - 0.03); outSign.rotation.y = Math.PI; scene.add(outSign); tag(outSign, 'people');

  // ---------- props ----------
  const bench = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 0.5), M.wood);
  bench.position.set(-2.4, 0.225, ROOM.z - 0.6); bench.castShadow = true; scene.add(bench);
  box(-3.65, ROOM.z - 0.9, -1.15, ROOM.z);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.95 });
  [[5.6, 0.2, 0], [5.65, 0.6, 0.3]].forEach(([x, y, rz], i) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.2, 10, 24), tireMat);
    t.position.set(x, y, 4.4); t.rotation.x = Math.PI / 2; t.rotation.z = rz; t.castShadow = true; scene.add(t);
  });
  circle(5.6, 4.4, 0.75);
  // fan on the right wall
  const fan = new THREE.Group(); fan.position.set(ROOM.x - 0.4, 3.6, -3.6); fan.rotation.y = -Math.PI / 2; scene.add(fan);
  const cage = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.03, 6, 32), M.metal); fan.add(cage);
  const blades = new THREE.Group(); fan.add(blades);
  for (let b = 0; b < 3; b++) {
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.01), M.metal);
    bl.position.y = 0.27; const g = new THREE.Group(); g.rotation.z = b * 2.094; g.add(bl); blades.add(g);
  }

  // gloves left on the bench, a pair of Thai pads, a kick shield, a bucket
  [[-3.2, 0x9e1510, 0.3], [-2.6, 0x9e1510, -0.4]].forEach(([x, c, r]) => {
    const g = glove(new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 }));
    g.rotation.set(Math.PI / 2, 0, r); g.position.set(x, 0.58, ROOM.z - 0.6); scene.add(g);
  });
  const padMat = new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.6 });
  const padRed = new THREE.MeshStandardMaterial({ color: 0x8e1410, roughness: 0.6 });
  [0, 1, 2].forEach(k => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.24), k === 1 ? padRed : padMat);
    p.position.set(3.55 + k * 0.03, 0.05 + k * 0.1, 1.95); p.rotation.y = 0.4 + k * 0.25; p.castShadow = true; scene.add(p);
  });
  circle(3.6, 1.95, 0.35);
  const shield = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.75, 0.16), padRed);
  shield.position.set(-11.75, 0.4, -6.9); shield.rotation.set(0, Math.PI / 2, -0.2); shield.castShadow = true; scene.add(shield);
  circle(-11.6, -6.9, 0.3);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.15, 0.34, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0x24527a, roughness: 0.6, side: THREE.DoubleSide }));
  bucket.position.set(-11.4, 0.17, 8.4); scene.add(bucket); circle(-11.4, 8.4, 0.3);
  const mop = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.4), M.wood);
  mop.position.set(-11.32, 0.75, 8.35); mop.rotation.z = -0.18; scene.add(mop);
  // wraps hung up to dry on a line over the bench
  {
    const lineA = new THREE.Vector3(-4.6, 2.35, ROOM.z - 0.14), lineB = new THREE.Vector3(-0.9, 2.35, ROOM.z - 0.14);
    const mid = lineA.clone().add(lineB).multiplyScalar(0.5); mid.y -= 0.08;
    const lc = new THREE.QuadraticBezierCurve3(lineA, mid, lineB);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(lc, 16, 0.005, 4, false), M.black));
    const cols = [0x9e1510, 0x161616, 0xe6e1d6, 0x1747a6, 0x161616, 0x9e1510];
    cols.forEach((c, k) => {
      const f = 0.1 + k * 0.155, p = lc.getPoint(f);
      const w = new THREE.Mesh(new THREE.PlaneGeometry(0.065, 0.85), new THREE.MeshStandardMaterial({ color: c, roughness: 1, side: THREE.DoubleSide }));
      w.position.set(p.x, p.y - 0.42, p.z); w.rotation.z = (k % 2 ? 1 : -1) * 0.04; scene.add(w);
    });
  }
  // tape marks on the mats for footwork
  const tapeLine = new THREE.MeshBasicMaterial({ color: 0xd9d3c4, transparent: true, opacity: 0.55 });
  [[-4.8, 5.0], [-3.6, 5.0], [-2.4, 5.0]].forEach(([x, z]) => {
    [0.78, -0.78].forEach(r => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.05), tapeLine);
      m.rotation.x = -Math.PI / 2; m.rotation.z = r; m.position.set(x, 0.02, z); scene.add(m);
    });
  });

  // chalk dust in the air
  const dustN = lowPower ? 350 : 800;
  const dg = new THREE.BufferGeometry();
  const dp = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) { dp[i * 3] = (Math.random() - 0.5) * W; dp[i * 3 + 1] = Math.random() * H; dp[i * 3 + 2] = (Math.random() - 0.5) * D; }
  dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: T.dustSprite(), size: 0.035, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xfff1d8 }));
  scene.add(dust);

  function update(dt, t) {
    blades.rotation.z += dt * 9;
    if (flicker) {
      // mostly steady, now and then it stutters
      const n = Math.sin(t * 13.1) * Math.sin(t * 7.3 + 1) * Math.sin(t * 0.9);
      const k = n > 0.55 ? 0.35 + Math.random() * 0.4 : 1;
      flicker.light.intensity = flicker.base * k;
      flicker.bulb.material.color.setRGB(k, k * 0.85, k * 0.63);
    }
    const p = dg.attributes.position.array;
    for (let i = 0; i < dustN; i++) {
      p[i * 3] += Math.sin(t * 0.2 + i) * 0.0015;
      p[i * 3 + 1] += 0.0016 + Math.sin(t * 0.5 + i * 0.3) * 0.0012;
      if (p[i * 3 + 1] > H) p[i * 3 + 1] = 0;
    }
    dg.attributes.position.needsUpdate = true;
    // bags: damped pendulums with a little idle drift
    for (const s of swingers) {
      const k = 9, damp = 1.4;
      s.vx += (-k * s.ax - damp * s.vx) * dt + Math.sin(t * 0.7 + s.phase) * 0.0006;
      s.vz += (-k * s.az - damp * s.vz) * dt;
      s.ax += s.vx * dt; s.az += s.vz * dt;
      s.pivot.rotation.z = s.ax; s.pivot.rotation.x = s.az;
    }
  }

  function hitBag(pivot, fromX, fromZ) {
    const s = swingers.find(q => q.pivot === pivot); if (!s) return;
    const dx = pivot.position.x - fromX, dz = pivot.position.z - fromZ, L = Math.hypot(dx, dz) || 1;
    s.vx -= (dx / L) * 0.55; s.vz += (dz / L) * 0.55;
  }

  return { colliders, interactives, update, hitBag, timerFace: face, trainerSpot: new THREE.Vector3(8.4, 0.08, -6) };

  // --- helpers kept local to the world ---
  function signMesh(text, sub, width, bg, fg, accent) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(width, width * 0.375), new THREE.MeshStandardMaterial({ map: T.sign(text, sub, bg, fg, accent), roughness: 0.8 }));
    return m;
  }
}

function pegboard() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#7b5c3d'; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = '#2a1d12';
  for (let y = 16; y < 512; y += 32) for (let x = 16; x < 1024; x += 32) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
  g.strokeStyle = '#3b2a1a'; g.lineWidth = 16; g.strokeRect(0, 0, 1024, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function thaiFlag() {
  const c = document.createElement('canvas'); c.width = 192; c.height = 128;
  const g = c.getContext('2d');
  const bands = ['#a51931', '#f4f5f8', '#2d2a4a', '#2d2a4a', '#f4f5f8', '#a51931'];
  const hs = [0, 21, 43, 64, 86, 107, 128];
  bands.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, hs[i], 192, hs[i + 1] - hs[i]); });
  g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(0, 0, 192, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function buildGear(scene, M, tag) {
  const z = -8.82;
  const red = new THREE.MeshStandardMaterial({ color: 0x9e1510, roughness: 0.45 });
  const blk = new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.45 });
  const white = new THREE.MeshStandardMaterial({ color: 0xe6e1d6, roughness: 0.7 });
  const add = (mesh, x, y) => { mesh.position.set(x, y, z); mesh.castShadow = true; scene.add(mesh); tag(mesh, 'gear'); };
  [[-8.3, red], [-7.9, red], [-7.3, blk], [-6.9, blk]].forEach(([x, m]) => {
    const g = glove(m); g.position.set(x, 2.35, z); g.traverse(o => { if (o.isMesh) { o.castShadow = true; tag(o, 'gear'); } }); scene.add(g);
  });
  // shin guards
  [-5.9, -5.5].forEach(x => {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.62, 14, 1, true, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0x1d1d1d, roughness: 0.5, side: THREE.DoubleSide }));
    s.rotation.y = Math.PI; add(s, x, 2.25);
  });
  // NOBODY, the house glove line, gets its own spot when it lands
  const nb = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.32), new THREE.MeshStandardMaterial({ map: T.sign('NOBODY', 'coming', '#0d0d0d', '#efe7d6', '#d8261b'), roughness: 0.8 }));
  nb.position.set(-4.4, 1.35, z + 0.01); scene.add(nb); tag(nb, 'gear');
  // headgear
  const hg = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), red);
  hg.rotation.x = -0.3; add(hg, -4.6, 2.3);
  // wraps (rolls)
  [-8.1, -7.8, -7.5].forEach((x, i) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 14), i === 1 ? red : blk);
    w.rotation.x = Math.PI / 2; add(w, x, 1.35);
  });
  // jump ropes
  [-6.6, -6.2].forEach(x => {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.008, 6, 24, Math.PI * 1.6), blk);
    r.rotation.z = Math.PI * 1.2; add(r, x, 1.25);
  });
  // shorts
  const shorts = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.04), new THREE.MeshStandardMaterial({ color: 0x1747a6, roughness: 0.6 }));
  add(shorts, -5.0, 1.3);
  // shelf + mouthguards
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.05, 0.3), M.wood); shelf.position.set(-6.4, 0.75, -8.8); scene.add(shelf);
  [-8.2, -7.9].forEach(x => { const mg = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.02, 6, 12, Math.PI), white); mg.rotation.x = -Math.PI / 2; mg.position.set(x, 0.8, -8.75); scene.add(mg); tag(mg, 'gear'); });
}

function glove(mat) {
  const white = new THREE.MeshStandardMaterial({ color: 0xe6e1d6, roughness: 0.7 });
  const g = new THREE.Group();
  const fist = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), mat); fist.scale.set(1, 1.15, 0.85); g.add(fist);
  const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat); thumb.position.set(0.12, -0.02, 0.05); thumb.scale.set(1, 1.6, 1); g.add(thumb);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.18, 14), mat); cuff.position.y = -0.22; g.add(cuff);
  const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.05, 14), white); strap.position.y = -0.2; g.add(strap);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

function bottle(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 12), new THREE.MeshStandardMaterial({ color, roughness: 0.35, transparent: true, opacity: 0.85 }));
  body.position.y = 0.1; g.add(body);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.04, 10), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5 }));
  cap.position.y = 0.22; g.add(cap);
  return g;
}

// a tee outline, centered, in 240-unit space (scaled down where it's used)
function teeShape() {
  const p = [[70, 30], [105, 18], [120, 26], [135, 18], [170, 30], [205, 70], [180, 92], [165, 80], [165, 210], [75, 210], [75, 80], [60, 92], [35, 70]];
  const sh = new THREE.Shape();
  p.forEach(([x, y], i) => { const X = x - 120, Y = 115 - y; i ? sh.lineTo(X, Y) : sh.moveTo(X, Y); });
  sh.closePath(); return sh;
}

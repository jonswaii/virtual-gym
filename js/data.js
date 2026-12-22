// Everything a person reads in the gym lives here, so it can be edited
// without touching the 3D code.
//
// RULE: coaching cues are Jon's words only. Any cue marked `slot: true`
// is a blank for Jon to fill. Don't write cues for him.

export const SLOT = 'Jon\u2019s cue \u2014 not written yet';

// Technique School. `take` points at the mocap file for that move.
// Drop the file in and the trainer plays it. Until then the lesson shows
// "waiting on the take".
//
// breakdown: each step pauses the move at `t` (seconds into the take) and
// calls out the cue on the body part named in `joint`
// (head, chest, hips, leadHand, rearHand, leadFoot, rearFoot).
// Times are placeholders until the real take is in.
export const LESSONS = [
  {
    id: 'jab',
    name: 'Jab',
    take: { glb: 'assets/trainer/jon.glb', clip: 'jab', bvh: 'assets/mocap/jab.bvh' },
    cues: [
      { text: 'Press forward', joint: 'hips', t: null },
      { text: 'Step off the back foot', joint: 'rearFoot', t: null },
      { text: 'Throw into the opponent', joint: 'leadHand', t: null },
    ],
  },
  {
    id: 'cross',
    name: 'Cross',
    take: { glb: 'assets/trainer/jon.glb', clip: 'cross', bvh: 'assets/mocap/cross.bvh' },
    cues: [{ text: SLOT, slot: true }],
  },
  {
    id: 'hook',
    name: 'Hook',
    take: { glb: 'assets/trainer/jon.glb', clip: 'hook', bvh: 'assets/mocap/hook.bvh' },
    cues: [{ text: SLOT, slot: true }],
  },
  {
    id: 'sweep',
    name: 'Sweep kick',
    take: { glb: 'assets/trainer/jon.glb', clip: 'sweep', bvh: 'assets/mocap/sweep.bvh' },
    cues: [{ text: SLOT, slot: true }],
  },
  {
    id: 'spar',
    name: 'How to spar',
    take: { glb: 'assets/trainer/jon.glb', clip: 'spar', bvh: 'assets/mocap/spar.bvh' },
    cues: [{ text: SLOT, slot: true }],
  },
];

// Follow-along sessions. The timer works now; the drills are Jon's to write.
export const SESSIONS = [
  { id: 's1', name: 'Session 01', rounds: 3, work: 180, rest: 60, drills: [] },
  { id: 's2', name: 'Session 02', rounds: 5, work: 180, rest: 60, drills: [] },
  { id: 's3', name: 'Session 03', rounds: 6, work: 120, rest: 45, drills: [] },
];

// The Lingo. Plain starter definitions, so beginners can follow gym talk.
// Jon can rewrite any of these in his own words.
export const LINGO = [
  ['Jab', 'Straight punch with the lead hand. The most-thrown punch there is.'],
  ['Cross', 'Straight punch with the rear hand, thrown across the body.'],
  ['Hook', 'Bent-arm punch that comes around from the side.'],
  ['Uppercut', 'Punch that rises up from below, usually inside.'],
  ['Teep', 'Push kick. The ball of the foot to the body or hips.'],
  ['Roundhouse', 'Turning kick that lands with the shin.'],
  ['Switch kick', 'Lead-leg kick thrown after switching your feet.'],
  ['Sweep', 'Knocking out a leg to put someone down.'],
  ['Check', 'Lifting your shin to block a leg kick.'],
  ['Clinch', 'Tied up at close range, grabbing the neck or arms.'],
  ['Khao', 'Knee strike.'],
  ['Sok', 'Elbow strike.'],
  ['Orthodox', 'Left foot forward. Most right-handed fighters stand this way.'],
  ['Southpaw', 'Right foot forward.'],
  ['Guard', 'Where your hands and arms sit to protect your head.'],
  ['Slip', 'Moving your head just off the line of a punch.'],
  ['Roll', 'Ducking under a hook with a bend of the knees.'],
  ['Feint', 'A fake that sells a strike so you can land something else.'],
  ['Counter', 'A strike thrown right off your opponent\u2019s attack.'],
  ['Combo', 'Strikes thrown in a chain.'],
  ['Pads', 'Pad work. A trainer holds pads and calls the strikes.'],
  ['Technical sparring', 'Light sparring to work technique, not to hurt anyone.'],
  ['Touch gloves', 'Tapping gloves before a round. Respect, then work.'],
  ['Round / bell', 'Work period, usually 3 minutes. The bell starts and ends it.'],
  ['Gassed', 'Out of energy.'],
  ['Nak muay', 'A Muay Thai fighter.'],
  ['Kru', 'Teacher, trainer.'],
  ['Wai kru', 'Pre-fight ritual that honors your teachers.'],
  ['Mongkol', 'Headband worn into the ring for the wai kru.'],
];

// Gear wall. Real products only, each linking to its real page.
// Prices aren't shown here; the store's page has the live price.
//
// `aff` is the affiliate link slot. Leave it '' until the MMA Warehouse
// affiliate account is approved, then paste the tracked link from their
// dashboard. The wall uses `aff` when it's filled, else the plain page.
// Checked Dec 22, 2026 against mmawarehouse.com.
export const STORE = { name: 'MMA Warehouse', url: 'https://www.mmawarehouse.com/' };
export const GEAR = [
  { kind: 'Gloves', name: 'Fairtex BGV1 Muay Thai Gloves', url: 'https://www.mmawarehouse.com/products/fairtex-bgv1-boxing-gloves', aff: '' },
  { kind: 'Gloves', name: 'YOKKAO \u2018Institution\u2019 Muay Thai Gloves', url: 'https://www.mmawarehouse.com/products/yokkao-institution-boxing-gloves', aff: '' },
  { kind: 'Hand wraps', name: 'Fairtex HW2 Elastic Cotton Hand Wraps', url: 'https://www.mmawarehouse.com/products/fairtex-hw2-elastic-cotton-hand-wraps', aff: '' },
  { kind: 'Shin guards', name: 'Fairtex SP5 Muay Thai Shin Guards', url: 'https://www.mmawarehouse.com/products/fairtex-sp5-muay-thai-shin-pads', aff: '' },
  { kind: 'Mouthguard', name: 'YOKKAO Boxing Mouth Guard', url: 'https://www.mmawarehouse.com/products/yokkao-mouth-guard', aff: '' },
  { kind: 'Headgear', name: 'Fairtex HG10 Super Sparring Headgear', url: 'https://www.mmawarehouse.com/products/fairtex-hg10-super-sparring-headguard', aff: '' },
  { kind: 'Thai shorts', name: 'Fairtex Green Fade Slim Cut Muay Thai Shorts', url: 'https://www.mmawarehouse.com/products/fairtex-bs1906-muay-thai-shorts', aff: '' },
  { kind: 'Jump rope', name: null }, // no checked product yet
];

// The house line. Goes first on the wall once it's real.
export const HOUSE = { name: 'NOBODY', note: 'Our own glove line. Coming.' };

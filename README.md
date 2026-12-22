# Virtual Gym (working title)

A Muay Thai gym you load straight into and walk around in first person.
No hero page. Everything is drawn in code, and three.js is bundled in
`vendor/`, so a blocked CDN can't black out the gym.

## Walking around
- Desktop: WASD or arrows to walk, Shift to jog, drag to look, click anything, E to use what you're standing at.
- Phone: left thumb stick to walk, drag anywhere else to look, tap anything. Tap the floor to walk there.
- The buttons along the top jump you to each spot. Deep links work too: `/#bags`, `/#ring`, `/#trainer`, `/#school`, `/#gear`, `/#lingo`, `/#timer`, `/#log`, `/#people`.

## Zones
| Walk to | Opens |
|---|---|
| Bag Row (left wall) | follow-along sessions on the round timer. Tap a bag up close to hit it |
| Ring | how to spar + sparring rounds |
| Trainer Corner (back right) | the trainer slot and the status of every take |
| Chalkboard (right wall) | Technique School: jab, cross, hook, sweep kick, how to spar |
| The Store (back left) | fight gear sold and shipped by MMA Warehouse (affiliate links), plus gym merch printed on demand by Fourthwall. Holds no stock. Edit it in `js/data.js` (GEAR, MERCH) |
| Lingo poster (right wall, front) | the glossary |
| Round timer (back wall) | timer controls |
| Sign-in sheet (by the door) | progress, kept on the device |
| Out There door | friends, competition, local gyms, later |

## Where to edit
- All words: `js/data.js` (lessons, cues, sessions, lingo, store gear and merch).
- Coaching cues are Jon's words only. Anything marked as a slot is his to fill.
- The room and props: `js/world.js`. Surfaces are painted in `js/textures.js`.

## Getting Jon's motion in
1. Film one clean full-speed take per move. Phone locked at chest height,
   front three-quarter angle, full body in frame, the whole move start to finish.
2. Run it through Rokoko Vision and export BVH.
3. Save it as `assets/mocap/jab.bvh` (or `cross.bvh`, `hook.bvh`, `sweep.bvh`, `spar.bvh`).
   The trainer corner picks it up and shows the take on a skeleton so it can be checked.
4. Once the stylized Jon character is made, export it with the clips named
   `jab`, `cross` and so on as `assets/trainer/jon.glb`. It replaces the grey stand-in.
5. Set the breakdown stop times (`t`, in seconds) on each cue in `js/data.js`.

Slow motion is the full-speed take played at quarter speed. Nothing is filmed slow,
and nothing on screen is AI-generated footage of Jon.

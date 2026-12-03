/* ---------- (t922u, Dominic 3 Dec: "any of cats needs to be swiping a paw as an attack") CAT_SWIPE: the melee attack of every cat is a paw swipe. A front paw lifts and cocks out to
   its own side, rakes across in front of the chest and lands its hit as it passes the middle (the row's atkHitAt, 0.6 s into Art's 1.3 s Attack), follows through, and comes back
   down. The head stays up and on her; the other three paws stay planted. It rides on MobFx's R.atk (bone turns + a root move in time to the hit): this file only builds those keys
   from the CAT_SWIPE table below, so the cats' shared data (creatures/data.js) and the shared attack code (mob_fx.js) are untouched. Body and model art are not changed.
   Cats (felines): ledge_lynx, sunspot_leopard. (Not cats: hyena, jackal. Hawk / griffin / kirin have their own moves.) Same rig on both: chest, neck.01/02, head, legF.L/R.01-03.
   Bone turns are degrees about the model's frame (x pitch: negative = a hanging limb swings forward / up; y yaw: positive turns toward the model's left; z roll).
   Table fields (degrees unless noted; a mirrored paw 'L' flips the yaw / roll signs):
     paw: 'R' | 'L' the swiping paw; liftS: seconds the paw takes to rise and cock (it is cocked when the sweep starts); sweepS: duration of the sweep (its fastest moment is the hit);
     holdS: follow-through hold after the sweep; backS: the return to standing; reach: shoulder pitch when swiping (about -80 = the paw out level in front of the chest);
     cockPitch: shoulder pitch when cocked; yawOut / yawAcross: shoulder yaw cocked out to its own side -> at the end of the sweep (across, in front of the body);
     elbow: forearm fold when cocked (it straightens through the hit); wrist: the paw's cock back (it flicks through at the hit);
     chestPitch / chestRoll: the chest rises onto the standing paws while it lifts (roll = weight to the far side); thrustPitch: the chest + head drop into the hit; headUp: the head stays
     up over it; leanM / lungeM: metres at size 1 the whole body eases back on the lift and forward on the hit (x the creature's size, like every metre value in the table). */
const CAT_SWIPE = {
  ledge_lynx:      { paw: 'R', liftS: 0.32, sweepS: 0.30, holdS: 0.07, backS: 0.36, reach: -72, cockPitch: -116, yawOut: -52, yawAcross: 58, elbow: 58, wrist: 30, chestPitch: -2, chestRoll: 2, thrustPitch: 7, headUp: 8, leanM: 0.02, lungeM: 0.03 },
  sunspot_leopard: { paw: 'L', liftS: 0.34, sweepS: 0.30, holdS: 0.07, backS: 0.38, reach: -72, cockPitch: -114, yawOut: -50, yawAcross: 56, elbow: 56, wrist: 30, chestPitch: -2, chestRoll: 2, thrustPitch: 6, headUp: 7, leanM: 0.02, lungeM: 0.03 },
};
const CAT_SWIPE_STEP_S = 0.025, CAT_SWIPE_END_S = 1.3; // key spacing (MobFx eases key to key) and the Attack clip's length
function catSwipeAtk(P, hit, size) {
  const u = (x) => Math.max(0, Math.min(1, x)), e = (x) => x * x * (3 - 2 * x), m = P.paw === 'L' ? -1 : 1, F = 'legF.' + P.paw, r1 = (v) => +v.toFixed(1), r3 = (v) => +v.toFixed(3);
  const t0 = hit - P.sweepS / 2 - P.liftS, tS = hit - P.sweepS / 2, tE = hit + P.sweepS / 2, tB = tE + P.holdS;           // lift starts, sweep starts, sweep ends, return starts
  const B = { chest: [], 'neck.02': [], head: [], [F + '.01']: [], [F + '.02']: [], [F + '.03']: [] }, R = [];
  for (let t = 0; t <= CAT_SWIPE_END_S + 1e-9; t += CAT_SWIPE_STEP_S) {
    const lift = e(u((t - t0) / P.liftS)), sw = e(u((t - tS) / P.sweepS)), back = e(u((t - tB) / P.backS)), up = lift * (1 - back), hitK = Math.sin(Math.PI * u((t - tS) / P.sweepS)); // hitK: 0 -> 1 at the hit -> 0
    const pitch = (P.cockPitch + (P.reach - P.cockPitch) * sw) * up, yaw = m * (P.yawOut * lift + (P.yawAcross - P.yawOut) * sw) * (1 - back);
    const elbow = P.elbow * lift * (1 - 0.92 * sw) * (1 - back), wrist = P.wrist * lift * (1 - 1.8 * sw) * (1 - back);
    const lean = lift * (1 - sw) * (1 - back), thrust = hitK * (1 - back) * (t > tS ? 1 : 0), tt = r3(t);
    B[F + '.01'].push([tt, r1(pitch), r1(yaw), 0]); B[F + '.02'].push([tt, r1(elbow), 0, 0]); B[F + '.03'].push([tt, r1(wrist), 0, 0]);
    B.chest.push([tt, r1(P.chestPitch * lean + P.thrustPitch * thrust), 0, r1(m * P.chestRoll * up * (1 - 0.6 * sw))]);
    B['neck.02'].push([tt, r1(-P.headUp * 0.4 * up), 0, 0]); B.head.push([tt, r1(-P.headUp * up + P.thrustPitch * 0.5 * thrust), 0, r1(-m * P.chestRoll * 0.5 * up)]);
    R.push([tt, r3(size * (-P.leanM * lean + P.lungeM * thrust)), r3(size * 0.012 * lean), r1(0), 0]);
  }
  return { bones: B, root: R };
}
// Art's Attack for the cats is a pounce (chest, neck, head and both front legs all dive at her), which would bury the paw under the head: the swipe replaces the clip's tracks
// for the front end (the hips, hind legs and tail keep the clip), so the front end is posed by the swipe keys alone, from the rest pose each frame (nothing else writes those
// bones during the attack, and MobFx turns them in place). Wrapped round MobFx.install, which runs once per instance; the clip objects are shared by every instance of a
// template, so the tracks are stripped once.
const CAT_SWIPE_STRIP = new Set(['chest', 'neck.01', 'neck.02', 'head', 'legF.L.01', 'legF.L.02', 'legF.L.03', 'legF.R.01', 'legF.R.02', 'legF.R.03']);
if (typeof MobFx !== 'undefined' && !MobFx.catSwipe) { const install0 = MobFx.install; MobFx.catSwipe = true; MobFx.install = function (I) { const id = I && I.def && I.def.id, a = id && CAT_SWIPE[id] && I.clips && I.clips[(I.def.clips || {}).attack];
    if (a && !a._catSwipe) { a._catSwipe = true; a.tracks = a.tracks.filter((t) => !CAT_SWIPE_STRIP.has(t.name.slice(0, t.name.lastIndexOf('.')))); }
    const r = install0.apply(this, arguments);
    if (a && I.mixer && I.bones) { const own = I.bones.filter((b) => CAT_SWIPE_STRIP.has(b.name)), up = I.mixer.update.bind(I.mixer);
      I.mixer.update = (dt) => { if (I.fx && I.fx.cur === I.def.clips.attack) for (const b of own) { const r0 = I.rest && I.rest[b.name]; if (r0) b.quaternion.copy(r0); } return up(dt); }; /* (only while it attacks: the other states pose these bones as they always did) */ }
    return r; }; }
for (const id in CAT_SWIPE) { const row = MOB_FX.rows[id], C = CREATURE_DATA[id]; if (row && C) row.atk = catSwipeAtk(CAT_SWIPE[id], C.atkHitAt || 0.6, C.size || 1); }

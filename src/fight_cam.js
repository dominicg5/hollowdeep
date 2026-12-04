/* ---------- (Dominic 4 Dec review: 'the camera lets the golem fill the screen and hide her') THE FIGHT CAMERA. While she is in a fight on the map (her target, or a creature hunting
   her), the follow camera of src/explore.js asks FightCam.step() each frame for two things:
     pull-back  the camera sits farther out for a big creature (distance x mul, from its height / body width), eased in and out, never replacing the player's own zoom
     over-the-shoulder  if the creature is on the camera's side of her (so it stands between the lens and her), the orbit angle EX.az swings round until it is behind her,
                        so she and the creature both read; a creature already beside or behind her leaves the camera alone
   Everything is in FIGHT_CAM. Pure maths on her map position and the creature's; nothing else in the game changes. FightCam.step(dt, ex, here, ws) -> { mul, tilt }. ---------- */
const FIGHT_CAM = {
  REF_SIZE_M: 1.4,        // a creature this size (m) or smaller needs no pull-back
  PULL_PER_M: 0.22,       // extra distance (x) per metre of creature size above REF_SIZE_M
  PULL_MAX: 1.7,          // the farthest pull-back (x the player's zoom)
  TILT_UP: 0.12,          // extra camera tilt (rad, a higher look-down) at full pull-back
  EASE_S: 0.45,           // seconds to ease the pull-back in / out
  FIGHT_RANGE_M: 22,      // only a fight this close counts
  BEHIND_DEG: 105,        // creature within this angle of the camera's side of her: it blocks the view
  AIM_DEG: 165,           // swing until the camera is this angle away from the creature (180 = straight behind her)
  SWING_RAD_S: 1.5,       // fastest orbit swing
};
const FightCam = (() => {
  const C = FIGHT_CAM, R = { k: 1, tilt: 0, g: null, sw: 0 };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // the creature she is fighting: her engaged target if alive, else the nearest one hunting her
  function foe(hx, hy, ws) { if (typeof WorldGolems === 'undefined' || !WorldGolems.W) return null; const W = WorldGolems.W, L = W.list; if (!L || !(W.dying <= 0 || !W.dying)) return null;
    let best = null, bd = 1e9; const max = C.FIGHT_RANGE_M * ws;
    for (const g of L) { if (!(g.dead <= 0) || !g.C) continue; const mine = W.eng && W.tgt === g, d = Math.hypot(g.x - hx, g.y - hy); if (!(mine || (g.hunt && d < max))) continue; if (d > max * 2) continue; const sc = mine ? d - 1e6 : d; if (sc < bd) { bd = sc; best = g; } }
    return best; }
  const sizeOf = (c) => Math.max(c.height || 0, 2 * (c.bodyR || 0));
  function step(dt, ex, here, ws) {
    const h = here && !ex.ride ? here : null, g = h ? foe(h[0], h[1], ws) : null; R.g = g;
    const want = g ? Math.min(C.PULL_MAX, Math.max(1, 1 + C.PULL_PER_M * (sizeOf(g.C) - C.REF_SIZE_M))) : 1, k = 1 - Math.exp(-dt / C.EASE_S);
    R.k += (want - R.k) * k; R.tilt += ((g ? C.TILT_UP * (want - 1) / Math.max(1e-6, C.PULL_MAX - 1) : 0) - R.tilt) * k;
    R.sw = 0;
    if (g && dt > 0) { const azG = Math.atan2(g.x - h[0], g.y - h[1]), diff = wrap(ex.az - azG), ang = Math.abs(diff), lim = C.BEHIND_DEG * Math.PI / 180, aim = C.AIM_DEG * Math.PI / 180;
      if (ang < lim || R.swinging) { R.swinging = ang < aim - 0.05; if (R.swinging) { const dir = diff >= 0 ? 1 : -1, mv = Math.min(C.SWING_RAD_S * dt, aim - ang); ex.az = wrap(ex.az + dir * mv); R.sw = dir * mv; } } }
    else R.swinging = false;
    return { mul: R.k, tilt: R.tilt }; }
  return { CFG: C, step, foe, sizeOf, get st() { return R; } };
})();

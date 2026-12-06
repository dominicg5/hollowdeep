/* ---------- DOCK_CLOUDS_CFG (Dominic 6 Dec 2026, t1083u: "Push more rolling clouds up under the docks so it leaves it up to imagination more")
   Extra rolling clouds that rise up under and around the three fishing docks, so the long posts and the void under the planks are hidden and left to the imagination.
   Look matches the Hollow's cloud ocean (CreviceMist): the same shader and the same 256px noise texture, no new lights or shadows.
   Cost: two meshes per dock (an opaque fill that plugs the void, and COUNT rolling pads batched on top), shared materials, no per-frame allocation, a few thousand triangles in all.
   They stay CLEAR_M under the walkway so the planks, the pulsing edge lights and her feet stay clear, and they taper off before the open sea she casts into, so fish view and the sky fish still read.
   Data only; src/dock_clouds.js draws them. ---------- */
const DOCK_CLOUDS_CFG = {
  ON: true,
  M: 6.35,                 // map units per metre (same as DOCKS_CFG / CREVICE_MIST_CFG)
  COUNT: 7,                // rolling pads per dock (batched into one mesh)
  CLEAR_M: 1.8,            // tallest billow top, metres below the walkway (planks, edge lights and her feet stay clear)
  FILL_CLEAR_M: 3.0,       // opaque fill's highest top, metres below the walkway
  // opaque fill under the footprint (sea-style, depth written): plugs the void. Numbers are world units, same meaning as CREVICE_MIST_CFG.LAYERS
  FILL: { amp: 32, swell: 14, swellLen: 900, swellSp: 26, sp: 10, dir: 2.1, cell: 700, gain: 1.55, skirt: 280, seed: 1.03 },
  // rolling pads on top (bank-style, same look as the pit's tufts / crown)
  PAD: { amp: 50, swell: 16, swellLen: 800, swellSp: 30, sp: 15, dir: 5.0, cell: 620, gain: 1.65, cov: [0.10, 0.36], covCell: 1000, edge: 0.55, op: 1, seed: 1.41, na: 12, nr: 7 },
  RADIUS_M: [9, 13],       // each pad's radius (m), jittered per dock
  // pad centres in local dock metres (u = out from the rim, v = sideways). Kept short of the open cast sea (the far plank is at u 27.5 / 28)
  PADS: [
    [6, 0], [12, -3.5], [12, 4], [18, 0], [22, -4], [24, 8], [28, 2],
  ],
  // fill grid in local dock metres, including a short fade past the planks. u starts at the rim so the bank / grass stays clear
  U: [0, 44], V: [-36, 40], FADE_M: 16, GU: 24, GV: 20,
  NEAR_FADE_M: [5, 14],    // pads fade only if the camera is inside one, so the lens never clouds over
  SHOW_R: 6500,            // hidden past this, same as the docks (DOCKS_CFG.SHOW_R)
  RENDER_ORDER: 8,         // after the pit cloud ocean; the planks still hide them by depth
};

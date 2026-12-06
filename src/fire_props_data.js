/* ---------- FIRE_CFG (Dominic via Art, 6 Dec 2026: cooking_fires_v1 - home_fireplace_prop_v5 and campfire_prop_v4, both approved).
   Data only; src/fire_props.js builds the props (merged vertex-coloured meshes, one shared flame / glow / ember shader per scope, no lights) and src/char3d.js
   (the Ledge room) and src/map3d.js (the dock campfires) place them. Metres. Fireplace local frame: x along the wall, z out of the wall into the room, y up.
   Campfire local frame: origin at the centre of the ring on the ground. Colours are 0xRRGGBB. No text anywhere. ---------- */
const FIRE_CFG = {
  ON: true,
  // flame / ember animation: one cheap shader, driven by a single clock (FireProps.tick / step). No per-fire lights, no per-frame allocation.
  FLAME: { SPEED: 1.0, SWAY: 0.07, WOBBLE: 0.06, FLICKER_HZ: 7.0, EMBERS: 10, EMBER_RISE: 0.9, EMBER_PX: 0.012, GLOW_PULSE: 0.12 },
  // ---- the Ledge room (Art: home_main_room_expanded_v1): the bed wall (right, x) and the door wall (front, z) move out so the fireplace fits on the bed wall
  HOME: {
    EXT_RIGHT: 0.9,           // m the right (bed) wall moves out (x = W/2 -> W/2 + EXT_RIGHT); the front wall grows by the same amount
    EXT_FRONT: 1.4,           // m the front (door) wall moves out (z = 2.8 -> 2.8 + EXT_FRONT), carrying the door, the exterior face and the entrance spot with it
    AT_Z: 3.0,                // fireplace centre along the bed wall (z), clear of the bedside chest (z 1.68)
    PLANT: [-2.3, 0.35],     // the corner plant that stood at the door wall's right end: [m left of the right wall, m back from the front wall]
    BLOCK: { x: 0.55, r: 0.5, zs: [-0.62, -0.21, 0.21, 0.62] }, // walk-around circles (x m out from the wall, radius, z offsets from AT_Z)
    SCALE: 1,
    TONE: 0xa2a2a2,           // the room's warm toon light lifts colours about a third, so the stone material's tint pulls them back to the concept's tones
  },
  // ---- the fireplace, read off home_fireplace_prop_v5 (stone piers in blocks, round arch ring of wedge stones, thick copper-brown mantel, brick firebox with an iron
  //      hearth plate, two ball-topped andirons and a stack of split logs, stepped stone hearth with moss and ferns in the joints)
  HEARTH: {
    COL: {
      stone: [0x8b8176, 0x7c7267, 0x958b7f, 0x72695f, 0x857b70], ring: [0x9d9488, 0x948a7e, 0xa59c8f], mortar: 0x4d463f, stoneDark: 0x5f574e,
      mantel: 0xc4651a, mantelTop: 0xdc8530, mantelEdge: 0xeaa44e,
      brick: 0x82421f, brickD: 0x52291a, brickGlow: 0xb85a22, soot: 0x2d1c14,
      plate: 0x4a3524, plateRim: 0x6b4f35, iron: 0x2a2320, ironHi: 0x4a4038,
      log: [0x6a3d1e, 0x7a4a26, 0x5a3418, 0x70431f], cut: 0xc89c62, cutRing: 0x8f6738,
      moss: [0x5e7d22, 0x7f9a2e, 0x4a6a1a, 0x6f8a28],
    },
    PLINTH: { A_H: 0.11, B_H: 0.08, X: 1.05, Z: 1.28 },     // lower stone tier (height, half width, depth) and the hearth step on top of it (rows below)
    A_ROWS: [ // lower tier slabs [x0, x1, z0, z1] (front row of three wide slabs, a corner block each side)
      [-1.05, -0.34, 0.62, 1.28], [-0.34, 0.36, 0.62, 1.28], [0.36, 1.05, 0.62, 1.28],
      [-1.05, -0.62, 0.0, 0.62], [0.62, 1.05, 0.0, 0.62],
    ],
    B_ROWS: [[-0.80, 0.06, 0.44, 0.90], [0.06, 0.86, 0.44, 0.90]], // hearth step slabs in front of the firebox
    BODY: { W: 1.7, D: 0.62, H: 1.14, OPEN_HW: 0.30, ARCH_H: 0.50, RING: 0.16 }, // piers + arch, opening half width, wall height under the arch, ring thickness
    PIER_ROWS: [0.11, 0.50, 0.88, 1.25],            // course tops (m from the floor): three courses as in the concept; each pier = a narrow outer column, a wide block column and the pale jamb column of the arch ring
    OUTER_COL: 0.15, VOUSSOIRS: 9, SEAM: 0.012,
    MANTEL: { W: 1.92, D: 0.82, T: 0.20, Y: 1.25, R: 0.045 },
    FIREBOX: { BACK_Z: 0.10, FLOOR_Y: 0.19, COURSE: 0.095 },
    PLATE: { W: 0.58, D: 0.50, H: 0.055, Z: 0.12 },  // iron hearth plate inside the firebox, z = its back edge
    ANDIRON: { X: 0.235, Z: 0.46, POST_H: [0.25, 0.30], BALL: 0.046, BAR_L: 0.30, BAR: 0.034 },
    // logs on the plate: [x, z, y, length, radius, yaw (rad, about y), pitch (rad, tilt up toward +yaw end), color index]
    LOGS: [
      [-0.10, 0.36, 0.06, 0.40, 0.061, 0.35, 0.00, 0], [0.08, 0.34, 0.06, 0.38, 0.061, -0.30, 0.00, 1],
      [-0.17, 0.43, 0.115, 0.34, 0.054, 0.80, 0.10, 2], [0.15, 0.43, 0.115, 0.34, 0.054, -0.85, 0.12, 3],
      [0.00, 0.30, 0.125, 0.36, 0.057, 1.57, 0.06, 0], [-0.06, 0.40, 0.17, 0.30, 0.049, 0.25, 0.14, 1],
      [0.09, 0.40, 0.165, 0.28, 0.049, -0.55, 0.12, 2], [0.0, 0.46, 0.085, 0.24, 0.043, 1.45, 0.0, 3],
      [-0.20, 0.30, 0.09, 0.22, 0.041, 0.9, 0.0, 1],
    ],
    FLAME: { X: 0.0, Z: 0.34, Y: 0.21, H: 0.64, W: 0.44, TONGUES: [ // [x offset, z offset, height k, width k, yaw, phase, layer (0 outer, 1 mid, 2 core)]
      [0.00, 0.00, 1.00, 1.00, 0.00, 0.00, 0], [0.00, 0.00, 1.00, 1.00, 1.05, 0.31, 0], [0.00, 0.00, 1.00, 1.00, -1.05, 0.62, 0],
      [-0.07, 0.02, 0.72, 0.62, 0.30, 0.18, 0], [0.08, -0.02, 0.78, 0.62, -0.50, 0.48, 0], [0.13, 0.03, 0.55, 0.5, 0.9, 0.77, 0], [-0.14, 0.02, 0.52, 0.5, -0.9, 0.9, 0],
      [0.00, 0.00, 0.72, 0.60, 0.00, 0.40, 1], [0.00, 0.00, 0.72, 0.60, 1.05, 0.70, 1], [-0.05, 0.01, 0.50, 0.42, -0.4, 0.12, 1], [0.07, 0.0, 0.46, 0.42, 0.5, 0.55, 1],
      [0.00, 0.00, 0.42, 0.40, 0.0, 0.25, 2], [0.00, 0.00, 0.40, 0.38, 1.05, 0.85, 2],
    ] },
    GLOW: { FLOOR: [[0.0, 0.015, 1.3, 1.5, 1.0, 0.5], [0.0, 0.20, 0.78, 0.8, 0.55, 0.4]], BOX: [0.0, 0.42, 0.62, 0.70, 0.5] }, // floor glows [x, y, z (out of the wall), radius x, radius z, alpha]; firebox back glow [x, y, w, h, alpha]
    // moss and ferns [x, y, z, size] (concept: tufts in the hearth joints, on the pier feet and at the plinth edges); y is the surface they stand on
    MOSS: [
      [-0.84, 0.11, 0.66, 1.15], [-0.62, 0.11, 0.70, 0.85], [-0.80, 0.0, 1.00, 0.95], [-0.52, 0.0, 1.27, 0.8], [0.70, 0.11, 0.66, 1.1], [0.93, 0.11, 0.92, 0.8],
      [0.56, 0.11, 1.26, 0.7], [0.99, 0.0, 0.52, 0.7], [-0.32, 0.0, 1.27, 0.55], [0.84, 0.19, 0.45, 0.5], [-0.84, 0.46, 0.64, 0.45], [0.82, 0.69, 0.64, 0.5],
      [0.88, 0.96, 0.64, 0.4], [-0.82, 0.96, 0.64, 0.4], [0.2, 0.19, 0.88, 0.45],
    ],
  },
  // ---- the dock campfire, read off campfire_prop_v4 (a ring of ten big grey faceted boulders with moss between them, dark packed earth with pebbles inside, a crossed pile
  //      of split logs with pale cut ends, one short log stood on end in front, a tall flame curling to the right)
  CAMP: {
    ON: true,
    // dock-local [u, v] metres (FishDocks: u out from the rim, v sideways) just off the bank end of the walkway, beside the entry path (the foot of the apron is u = -18,
    // the dirt track is 4.2 m wide); yaw turns the ring (the logs' crossing); collision radius covers the stones
    SPOT: { u: -21.0, v: 6.3, yaw: 0.35 },
    SINK: 0.07,           // m the ring sits into the ground
    COL_R: 1.0,           // m collision radius at SCALE 1 (the ring's outer edge)
    SCALE: 1.35,          // the whole prop (ring, logs, flame) scaled up so it reads from the follow camera
    TONE: 0x777777,       // tint on the stone material (the outdoor sun lifts vertex colours; this keeps the concept's grey-brown)
    BUILD_K: 1.0,         // built when the dock is built (FishDocks.CFG.BUILD_R), shown inside SHOW_R
    COL: {
      stone: [0x8d857a, 0x7f776c, 0x978d80, 0x756d63, 0x88806f, 0x80786e], stoneTop: 0xa39a8c, dirt: 0x4a3626, dirtD: 0x35261a, pebble: [0x6d6257, 0x80766a, 0x5a5047],
      log: [0x78492b, 0x8b5934, 0x683f22, 0x7f4f2e], cut: 0xcfa46b, cutRing: 0x9d7545, moss: [0x6c7d2b, 0x8a9b37, 0x55681f, 0x7a8c2f],
    },
    RING_R: 0.74,
    // boulders [angle deg (0 = +x, counter-clockwise from above), radius k, width m, height m, depth m, yaw jitter, seed]
    STONES: [
      [150, 1.00, 0.44, 0.30, 0.38, 0.4, 1], [108, 1.02, 0.46, 0.32, 0.36, -0.3, 2], [62, 1.02, 0.46, 0.32, 0.36, 0.2, 3], [20, 1.00, 0.42, 0.30, 0.36, -0.5, 4],
      [-20, 1.02, 0.44, 0.34, 0.40, 0.3, 5], [-62, 1.02, 0.46, 0.36, 0.42, -0.2, 6], [-105, 1.03, 0.52, 0.38, 0.46, 0.1, 7], [-150, 1.02, 0.46, 0.36, 0.40, -0.4, 8],
      [-188, 1.00, 0.44, 0.34, 0.40, 0.5, 9], [-228, 1.00, 0.40, 0.30, 0.36, 0.2, 10],
    ],
    // logs [x, z, y, length, radius, yaw, pitch, colour index]: two big crossed logs, mid logs behind, short ones either side, one stood on end in front
    LOGS: [
      [0.02, 0.06, 0.15, 0.80, 0.07, -0.62, 0.30, 0], [-0.03, 0.04, 0.17, 0.74, 0.065, 0.78, 0.26, 1],
      [-0.16, -0.20, 0.10, 0.44, 0.05, 0.20, 0.10, 2], [0.18, -0.19, 0.10, 0.42, 0.05, -0.35, 0.10, 3],
      [-0.36, -0.02, 0.07, 0.34, 0.048, 1.45, 0.0, 1], [0.33, 0.06, 0.08, 0.34, 0.048, -1.35, 0.0, 2],
      [0.40, 0.20, 0.07, 0.30, 0.045, -1.55, 0.0, 0], [-0.30, 0.22, 0.07, 0.30, 0.045, 1.5, 0.0, 3], [0.02, 0.16, 0.10, 0.26, 0.04, 0.0, 0.0, 1],
    ],
    STUB: { x: 0.03, z: 0.34, h: 0.30, r: 0.06 },    // the short log stood on end in the front of the fire
    FLAME: { X: 0.0, Z: -0.02, Y: 0.20, H: 0.82, W: 0.46, TONGUES: [
      [0.00, 0.00, 1.00, 1.00, 0.20, 0.00, 0], [0.00, 0.00, 1.00, 1.00, 1.25, 0.31, 0], [0.00, 0.00, 1.00, 1.00, -0.95, 0.62, 0],
      [-0.07, 0.03, 0.62, 0.66, 0.40, 0.18, 0], [0.09, -0.03, 0.70, 0.66, -0.50, 0.48, 0], [0.15, 0.04, 0.48, 0.5, 0.9, 0.77, 0], [-0.15, -0.03, 0.46, 0.5, -0.9, 0.9, 0],
      [0.00, 0.00, 0.68, 0.58, 0.20, 0.40, 1], [0.00, 0.00, 0.68, 0.58, 1.25, 0.70, 1], [-0.05, 0.01, 0.46, 0.42, -0.4, 0.12, 1], [0.07, 0.0, 0.42, 0.42, 0.5, 0.55, 1],
      [0.00, 0.00, 0.40, 0.40, 0.2, 0.25, 2], [0.00, 0.00, 0.38, 0.38, 1.25, 0.85, 2],
    ] },
    GLOW: [0.0, 0.0, 1.5, 0.48],   // ground glow [x, z, radius, alpha]
    // moss and fern tufts between the stones [angle deg, radius k, size]
    MOSS: [[128, 1.12, 1.0], [86, 1.08, 0.8], [40, 1.1, 0.9], [-2, 1.06, 0.8], [-42, 1.1, 1.0], [-84, 1.1, 1.2], [-130, 1.12, 1.1], [-168, 1.12, 0.9], [-208, 1.1, 1.0], [-248, 1.04, 0.8], [168, 1.14, 1.1], [-58, 1.14, 0.9], [-110, 1.18, 0.8], [-15, 1.18, 0.8]],
    PEBBLES: 22,
  },
};

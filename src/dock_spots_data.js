/* ---------- DOCK_SPOTS_CFG (GD-118 / Dominic t1067u): soft, lightly pulsing lights on the very edge of the dock planks, shown while she stands on the site (Fishing.where()).
   Data only; src/dock_spots.js draws them. A tap walks her to `stand` (just inside the edge, on the walk grid) and starts fishing (Fishing.startActive, the full live sequence).
   Positions are local dock metres (FishDocks: u = out from the rim, v = sideways). `edge` is where the light sits (on the plank lip), `stand` where she stops, `at` a point
   just off the edge she faces as she casts. No text. ---------- */
const DOCK_SPOTS_CFG = {
  ON: true,
  SITES: {
    hollow_docks: {
      dock: true, // lights belong to the dock she is on (FishDocks.list()[where().dock]); only that dock's lights show
      RING_LIFT: 0.06, // m above the plank lip so the follow camera sees the light; the dock depth test only hides it behind a higher deck
      SPOTS: [ // lights sit on the very edge of the planks; stand is ~1 m inside so she stays on the walk grid
        { id: 'end',     edge: [27.5, 0],     stand: [26.4, 0],     at: [30.2, 0] },      // main deck, far end
        { id: 'endL',    edge: [27.5, -4.5],  stand: [25.6, -3.6],  at: [30.0, -5.4] },  // main deck, far-left corner (stand clear of the barrel and the lamp post: she was pushed off it, and a stand inside a collider ends the walk early)
        { id: 'endR',    edge: [27.5, 4.5],   stand: [26.4, 3.4],   at: [30.0, 5.4] },   // main deck, far-right corner
        { id: 'left',    edge: [23.0, -4.5],  stand: [23.0, -3.4],  at: [23.0, -6.6] },  // main deck, left side
        { id: 'left2',   edge: [20.0, -4.5],  stand: [20.0, -3.4],  at: [20.0, -6.6] },  // main deck, left side nearer the walk
        { id: 'right',   edge: [19.5, 4.5],   stand: [20.0, 3.3],   at: [19.5, 6.6] },   // main deck, right side (before the side stairs; stand clear of the lamp post at 19.0, 3.7: it sat inside the post's collider, so a walk in from the stair stopped 3 m short)
        { id: 'lowend',  edge: [28.0, 12.3],  stand: [26.8, 12.3],  at: [30.2, 12.3] },  // lower side deck, far end
        { id: 'lowside', edge: [24.0, 15.0],  stand: [24.0, 13.9],  at: [24.0, 17.2] },  // lower side deck, outer side
      ],
    },
  },
  // look: a soft, lightly pulsing light on the plank edge. No hard glowing ball / expanding ring.
  TAP_PX: 60,            // CSS px: the round tap target (iPhone portrait: over the 44 pt minimum)
  RING_PX: [24, 72],     // CSS px: soft core / outer halo size
  PULSE_S: 3.2,          // s per gentle pulse
  ALPHA: [0.55, 0.95],    // halo opacity lo -> hi
  CORE_ALPHA: [0.70, 1],
  COL: '120,236,214',    // r,g,b soft teal light (reads on white cloud and on planks)
  SHADE: 'rgba(8,48,52,.30)',
  Z: 5,                  // over the map canvas, under #fishInput (6) and #fishBar (20)
  EDGE_PX: 8,            // a light this close to (or past) the screen edge is not drawn
  HIDE_WHEN: ['fishing'], // hidden while she is in fish view (Fishing.active()) and while the map is off
    // fishing vantage (Art's fishing_vantage_v4_3_hushwood, approved by Dominic 4 Dec): while she fishes (Fishing.active(), any designated site) the follow camera eases into a high
  // over-the-shoulder view from behind and above her, looking out and down over the cloud sea, her low on the left; Explore.vantage (src/explore.js) blends it over the follow camera and
  // back out when fishing stops. Per site: `aim` 'dock' = look out along her dock's axis, 'face' = the way she faces when she starts. back / up (m from her feet), pitch (deg, down is
  // negative), yawOff (deg, turns the view toward her right), side (m, the camera slides to her right so she sits left), fov (deg, vertical), ease (s). bobber: where the line lands, m out from her (fwd, right: the cloud sea
  // is ~47 m under the decks, so it is far out, as FISHING_UI_CFG.DOCK_U) and `layer` = the CreviceMist layer whose top it sits on (or `drop` m below her feet).
  // Second pass (the painting, and the fishing panel covering the bottom ~29% of the game frame): farther back and higher than the first vantage, offset to her right, so she sits in the lower-left third, full-length with her boots above the panel, and a wedge of deck shows under her. A 45 deg lens. yawOff stays slightly toward her left so the Heartwood trunk stays out of the right of the frame; the rod still reads diagonally up and right. Orbit and zoom stay on this look-at while fishing is on (#fishInput calls Explore.orbit / zoom); they do not drop to the character-centric follow camera.
  VANTAGE: {
    ease: 0.9,
    default: { aim: 'face', back: 6, up: 5, pitch: -26, yawOff: -4, side: 1.3, fov: 45, bobber: { fwd: 235, right: 0, layer: 'crown' } },
    sites: {
      hollow_docks: { aim: 'face', back: 6, up: 5, pitch: -26, yawOff: -4, side: 1.3, fov: 45, bobber: { fwd: 235, right: 0, layer: 'crown' } },
    },
  },
  HIDE_BEHIND: true, // a light the dock's planks would cover (the camera's ray to it hits the dock first) is hidden, so lights never show through the planks
};

/* ---------- DOCK_SPOTS_CFG (GD-118, Dominic 4 Dec t1047u: "When in a designated fishing area (on the docks for hollow) have pulsing areas off the edge of the dock appear
   once you're on the dock that you can tap on to walk to and engage in fishing"). Data only; src/dock_spots.js draws them. Generic per fishing site: a site with a
   SITES row gets spots while she stands on it (Fishing.where()); the Hollow docks are the first. Positions are local dock metres (FishDocks: u = out from the rim,
   v = sideways; DOCKS_CFG.PARTS): `at` is the spot on the cloud sea just off a deck edge, `stand` the plank she walks to beside it (inside the walk grid). No text. ---------- */
const DOCK_SPOTS_CFG = {
  ON: true,
  SITES: {
    hollow_docks: {
      dock: true, // spots belong to the dock she is on (FishDocks.list()[where().dock]); only that dock's spots show
      // height: DROP_M below the deck she stands on beside the spot (its plank height, FishDocks.localH at `stand`): the ring reads as just past the deck edge
      // (the cloud layer the casts land on is far below the decks; drawn there, a spot would show under the planks)
      DROP_M: 0.8, RING_LIFT: 0.08, // (the ring now lies RING_LIFT m above the plank at `stand`, so the follow camera sees it and the dock depth test only hides it behind a higher deck)
      SPOTS: [ // `at` is ~1.8 m off a deck edge (near enough to be on screen from the normal follow camera); `stand` the plank beside it
        { id: 'end',     at: [30, 0],     stand: [26.2, 0] },     // off the main deck's far end
        { id: 'left',    at: [23, -6.4],  stand: [23, -3.3] },    // off the main deck's left side
        { id: 'right',   at: [19.5, 6.6], stand: [19.5, 3.3] },   // off the main deck's right side (the stair side)
        { id: 'lowend',  at: [30, 12.3],  stand: [26.8, 12.3] },  // off the lower side deck's far end
        { id: 'lowside', at: [24, 17],    stand: [24, 13.8] },    // off the lower side deck's outer side
      ],
    },
  },
  // look: a soft teal ring that breathes out and fades, with a faint centre glow. Subtle: low alpha, slow.
  TAP_PX: 64,            // CSS px: the round tap target (iPhone portrait: well over the 44 pt minimum)
  RING_PX: [22, 58],     // CSS px: ring diameter from -> to over one pulse
  PULSE_S: 2.6,          // s per pulse; two rings, half a pulse apart
  ALPHA: [0.75, 0],       // ring opacity from -> to
  CORE_ALPHA: [0.22, 0.42], // the centre glow breathes between these
  COL: '96,228,206',     // r,g,b (the docks' teal glow)
  SHADE: 'rgba(8,48,52,.38)', // a soft dark halo under the ring so it reads on white cloud
  Z: 5,                  // over the map canvas, under the fishing panel (#fishPaint is 6, #fishBar 20)
  EDGE_PX: 8,            // a spot this close to (or past) the screen edge is not drawn
  HIDE_WHEN: ['fishing'], // hidden while she is fishing there (Fishing.active().on) and while idle fishing
  // fishing vantage (Art's fishing_vantage_v4_3_hushwood, approved by Dominic 4 Dec): while she fishes (Fishing.active(), any designated site) the follow camera eases into a high
  // over-the-shoulder view from behind and above her, looking out and down over the cloud sea, her low on the left; Explore.vantage (src/explore.js) blends it over the follow camera and
  // back out when fishing stops. Per site: `aim` 'dock' = look out along her dock's axis, 'face' = the way she faces when she starts. back / up (m from her feet), pitch (deg, down is
  // negative), yawOff (deg, turns the view toward her right), side (m, the camera slides to her right so she sits left), fov (deg, vertical), ease (s). bobber: where the line lands, m out from her (fwd, right: the cloud sea
  // is ~47 m under the decks, so it is far out, as FISHING_UI_CFG.DOCK_U) and `layer` = the CreviceMist layer whose top it sits on (or `drop` m below her feet).
  // Second pass (the painting, and the fishing panel covering the bottom ~29% of the game frame): farther back and higher, offset to her right, so she sits small in the lower-left third, full-length with her boots above the panel, and a wide wedge of deck shows. A 50 deg lens. yawOff stays slightly toward her left so the Heartwood trunk stays out of the right of the frame; the rod still reads diagonally up and right.
  VANTAGE: {
    ease: 0.9,
    default: { aim: 'face', back: 8, up: 6.2, pitch: -33, yawOff: -4, side: 1.8, fov: 50, bobber: { fwd: 235, right: 0, layer: 'crown' } },
    sites: {
      hollow_docks: { aim: 'face', back: 8, up: 6.2, pitch: -33, yawOff: -4, side: 1.8, fov: 50, bobber: { fwd: 235, right: 0, layer: 'crown' } },
    },
  },
  HIDE_BEHIND: true, // a ring the dock's planks would cover (the camera's ray to it hits the dock first) is hidden, so rings never show through the planks
};

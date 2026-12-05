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
      DROP_M: 0.8,
      SPOTS: [
        { id: 'end',     at: [30.5, 0],      stand: [26.2, 0] },     // off the main deck's far end
        { id: 'left',    at: [23, -7.2],     stand: [23, -3.3] },    // off the main deck's left side
        { id: 'lowend',  at: [30.8, 12.3], stand: [26.8, 12.3] },  // off the lower side deck's far end
        { id: 'lowside', at: [24, 17.6],   stand: [24, 13.8] },    // off the lower side deck's outer side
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
};

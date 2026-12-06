/* ---------- SHORT_WALK_CFG (Dominic t1133u: "when selecting a nearby location to the character to walk to its inconsistently letting the character walk a few steps away"). Data only.
   ROOT CAUSE: the walk grid is 16 map units = 2.5 m per cell (about 3 to 4 of her steps). Explore.plan() snapped a walk's start and goal to cell CENTRES, and a tap inside her own cell
   (or one cell over) came back as a route to the cell centre: she walked off to the centre of her cell (up to 1.8 m, often the wrong way) or did not move at all. The fixes below let a
   short route end exactly on the tapped point and start exactly where she stands. Used by src/explore.js (plan) and src/map_ui.js (the finger slop). ---------- */
const SHORT_WALK_CFG = {
  SAME_CELL_DIRECT: true, // a tap inside her own grid cell walks to the tapped point (a straight hop), not to the cell centre
  START_DIRECT: true,     // a route leaves from where she stands (when the first leg is clear) instead of stepping back to her cell centre first
  MIN_MOVE_M: 0.05,       // m: a tap this close to her feet counts as already there
  DOCK_LOS: true,         // a pulled-taut leg that starts or ends on a dock must stay on the planks (FishDocks.walkable): no cutting the stair-mouth corner into the rail
  DOCK_STEP_T: [0.25, 0.5, 0.75], // where along a grid step between two dock cells the planks are checked (the walk grid's A* in Explore.plan)
  TAP_SLOP_PX: 10,        // CSS px a finger may wander and still be a tap (was 8: an iPhone fingertip often rolls more, and the tap became a camera orbit)
  TAP_MAX_MS: 600,        // ms: a press held longer than this is not a tap (unchanged)
};

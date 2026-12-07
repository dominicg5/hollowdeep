/* ---------- IDLE_VIEW_CFG (Dominic t1086u): when the game loads, she is dropped into whatever her idle task has her doing, with the camera framed like the active view of that task.
   Data only; src/idle_view.js reads it. No text. The idle timer has already paid the time away by maths (IdleCombat); nothing missed is replayed. ---------- */
const IDLE_VIEW_CFG = {
  ON: true,
  SEAT_WITHIN_S: 240,   // the load seat applies to the first map entry from the saved view within this many s of the page starting
  CHECK_S: 0.25,        // s between the map-frame checks (fishing auto-engage)
  RETRY_S: 2,           // s before a failed engage tries again
  ARRIVE_M: 1.2,        // she is at a dock spot when within this many m of its stand point (then she faces the water and casts)
  // the camera when she is seated: az = her facing + BACK (behind her) + a side offset, so the vein / the fight is in front of her; d / tilt as the follow camera's own defaults. Fishing uses the fishing vantage (DOCK_SPOTS_CFG.VANTAGE)
  CAM: {
    mining: { SIDE: 0.55, D: 7.6, TILT: 0.2 },
    combat: { SIDE: 0.55, D: 9, TILT: 0.25 },
    drill:  { SIDE: 0.55, D: 8.5, TILT: 0.2 },
    fishing: { SIDE: 0, D: 7.6, TILT: 0.2 },
    cooking: { SIDE: 0.45, D: 6.4, TILT: 0.22 },
  },
  // (7 Dec, t1211u) idle tasks that only show in the Ledge room (her idle smithing; idle cooking at the Ledge fireplace): on load she is taken into the Ledge and to the station
  LEDGE_SEAT: { AFTER_MS: 400, TRY_S: 20 },
  COMBAT_STAND_M: 7,    // seated this far (m) from the mob group's anchor, on the side she was last standing
  DRILL_STAND_M: 4,     // seated this far (m) from a field drill
  DEFAULT_SPOT: 'end',  // the dock fishing spot (DOCK_SPOTS_CFG id) idle fishing walks her to when none was chosen (m.spot): the main deck's far edge
  PAUSE_HIDDEN: true,   // no motion loop while the page is hidden or closed (the live fish view pauses; the idle timer pays by maths)
};

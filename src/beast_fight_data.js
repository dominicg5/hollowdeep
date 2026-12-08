/* ---------- BEAST FIGHT, data (Dominic 7 Dec 2026, t1211u: "Opening the idle menu and tapping on an active port you should be given the option to view the beast/pet actively doing these things. This is where we need to implement beast combat
   which their attacks will be the same as what we've already implemented for the creatures"). The rules are src/beast_fight.js. Every number here; no new art (the View button is the Idle Menu's own imB ghost button, the bars are HealthBars). ---------- */
const BEAST_FIGHT_CFG = {
  V: 1,
  ON: true,
  SHOW_M: 90,             // a beast's idle fight is drawn while she is within this of it (WORLD_GOLEMS.ANIM_M: the same reach the map's own creatures animate in), or while it is being viewed
  SYNC_S: 0.5,            // how often the jobs (centre beast fighter, ring-slot beast jobs) are re-read
  GAP_K: 0.9,             // they stand at GAP_K x the longer attack reach apart, body to body (the creatures' own atkReach / bodyR)
  SIDE_M: 2.2,            // the fight stands this far off the job's spawn point (so it is not on top of the field's own creature)
  SLOT_M: 2.5,            // ...plus this per ring slot, each slot round the spawn at its own angle
  RESPAWN_S: 2.6,         // after a kill the next foe of the kind is up after this (the timer pays the real kills; this is only the picture)
  // (Dominic 7 Dec 2026, t1295u) after a kill the idle-combat beast WALKS to the next live creature of its kind at its own species walk speed (its CREATURE_DATA row's walkSpd,
  // GD-179 8 Dec 2026: the RAW species move speed from the SPECIES_SPEED table, src/species_speed_data.js, not scaled to the size it is drawn) instead of the next foe being spawned in front of it. Its kill rate uses the same walk (IDLE_CFG.BEAST_WALK).
  WALK_NEXT: true,
  NEXT_SEARCH_M: 300,     // it looks this far for the next live creature of its kind (IDLE_CFG.SEARCH_M)
  ARRIVE_M: 0.3,          // it has arrived at its stand spot beside the next creature within this
  WALK_CLIP_MIN: 0.05,    // m/s: below this it stands (Idle) while walking
  NO_NEXT_RETRY_S: 1.0,   // none live: look again this often (it waits where it is)
  WALK_SPEED_K: 1,        // x the species walk speed (a tuning knob for Dominic's review of the walk-speed table)
  FIRST_S: 0.6,           // the first swing comes this long after they square up
  BEAST_FLOOR: 0.25,      // the beast never drops below this share of its HP in the picture (it is the timer, not the animation, that decides the fight)
  NUM_S: 1.2,
  CLEAR_M: 3.2,           // the map's own creatures keep this far (body to body) out of a drawn fight: one wandering into it is eased back out and picks another leg             // a damage number floats this long
  // the View camera (Idle Menu > a beast's slot > View): it orbits the fight; drag turns it, pinch zooms it, a tap on the map ends the view
  VIEW: { D_M: 9, SIZE_K: 2.4, MIN_M: 3, MAX_M: 40, TILT: 0.36, AZ: 1.2, EASE_S: 0.45, LOOK_UP_K: 0.45 }, // distance: at least D_M, or SIZE_K x (the fight's width + the foe's height); AZ: off the line from the foe to the beast (rad), a three-quarter side view
  TEXT: { view: 'View' },
};

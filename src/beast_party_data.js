/* ---------- BEAST PARTY, data (Dominic 7 Dec 2026, t1290u: "My beast isn't joining in combat while I'm engaged"). The rules are src/beast_party.js.
   Every number here; damage is the beast's own Beasts.stats (str / acc vs the creature's def), no new art (the beast's own Attack clip). ---------- */
const BEAST_PARTY_CFG = {
  V: 1,
  ON: true,
  ATTACK_S: 3,            // seconds between a following beast's swings (Beasts.stats atkS: "the fixed 3 s swing")
  HIT_AT_S: 0.45,         // no Attack clip timing on its row: the hit lands this far into the swing (her STRIKE_AT_S)
  FIRST_S: 0.6,           // the first swing comes this long after it squares up to her target
  REACH_PAD_M: 0.3,       // in reach when body to body it is within its row's atkReach + this (the creatures' own bite slack is 0.35)
  GAP_M: 0.25,            // it stands body to body this far off the target's surface
  SIDE_DEG: [62, -62, 122, -122], // fighter k stands this far round the target from the side she stands on, so it is never between her and it
  REPATH_S: 0.5,          // re-plan its run to its spot at most this often
  REPATH_M: 0.6,          // ...or when its spot has moved this far
  SPEED_K: 1.15,          // runs to the fight at this x her run speed (it catches up with her)
  TURN_K: 8,              // facing the target (per second)
  LUNGE_M: 0.35,          // a beast with no Attack clip (the Mole): a short hop-lunge toward the target over the swing, peaking at the hit
  LUNGE_S: 0.7,
};

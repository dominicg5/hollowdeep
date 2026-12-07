/* ---------- HOME_MOVE_CFG (Dominic t1213u): Mosby moves the home after a real-time wait — no turtle walks it across the map.
   Duration is easy to retune. eta seconds = clamp(BASE_S + metres * SEC_PER_M, MIN_S, MAX_S).
   SEC_PER_M matches the old transport-tortoise pace (stride 1.7 / cycle 3.6 s × body 1.15 ≈ 0.543 m/s).
   Used by src/home_move.js and src/mosby_talk.js (the Trip card's Time). ---------- */
const HOME_MOVE_CFG = {
  BASE_S: 0,
  SEC_PER_M: 3.6 / (1.7 * 1.15), // seconds per metre of the paid route (~1.841 s/m)
  MIN_S: 1,                      // never instant
  MAX_S: 24 * 3600               // cap at a day; raise or lower freely
};

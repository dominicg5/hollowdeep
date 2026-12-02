/* (Dominic, via Art, 1 Dec 2026: 'We removed wild spawns in ore fields. ... plan the same quantities of each creature as we did with the golems. We should be spawning
   creatures around the hollow not in it'; 8:03 PM: 'Bosses should be tiered from level 15 then 25 then 35') the 38 wild creatures on the overworld map, from Art's spawn
   plan Page (levels 1-30 per creature, each in its region / lake shore / ore-field surroundings / the Volcanic Forge; the three bosses 15 / 25 / 35 in their homes).
   COUNT per creature = one ore field's golems (40: Art's 20 + EXTRA.GOLEMS 20), split over its zones; a boss is BOSS_COUNT. No snake (saptide_serpent).
   Zones were baked on the live map (hd-notes/spawnplan/probe.js + bake.py: walkable, <= 20 deg, outside the Hollow, ore fields, water and the Forge works, on her
   connected ground). Runtime: src/creatures/world_wild.js (placed with the golems' own spawn checks + the exclusions below, built / far stand-ins / fights through
   src/creatures/world_golems.js). Map units: x / y = world x / z, WS = 6.35 per metre. Golem levels are NOT changed here (5 / 13 / 20 stay). */
const WILD_SPAWNS = {
  ON: true,              // false: no wild creatures on the map (the golems are unaffected)
  SEED: 30111,           // seeded spawn picks (the same map every load)
  COUNT: 40,             // per creature (golem parity: 40 per ore field)
  BOSS_COUNT: 1,         // per boss
  FIELD_CLEAR_M: 20,     // never within an ore field's radius + this (spawn, wander and hunt)
  HOLLOW_CLEAR_M: 25,    // never inside the Hollow: at least this far outside its rim (hollowDist)
  WATER_CLEAR_M: 3,      // off the water's edge (lakes and streams, GRAND.wet)
  FORGE_CLEAR_M: 6,      // off the Volcanic Forge's cone / platform / work area (FORGE.keepOut)
  SPAWN_TRIES: 40,       // seeded picks inside its zone before the golems' ring search
  MAX_LIVE: 8,           // full (animated, tappable) wild creatures at once, the nearest - on top of WORLD_GOLEMS.MAX_LIVE golems; the 10 with Art's far LOD
                         // (WORLD_GOLEMS.LOD) are stand-ins past that like the golems, the others are drawn only as one of these
  FAR_M: 220,            // a wild creature's far stand-in is drawn within this (the golems' FAR_M is 300; past DESPAWN_M + 10 so no swap pop)
  BAKE_FAR_M: 100,       // (t877u) a kind with no far model from Art yet gets one baked from its full model (~9,000 tris, not ~3,200, no shadow): drawn out to this (+ the 15 m
                         // hysteresis; the densest wild ground: ~500k tris at 100 m, 1.3M at 220 m) - once Art's far GLB is in WORLD_GOLEMS.LOD it reaches FAR_M again
  // stats from the level: HP / Str / Def / Acc interpolated between the existing tiers (Mushroom L1, Tin L5, Copper L13, Coal L20; past 20 the Copper -> Coal step
  // carries on), XP = 4 x HP (Art's rule), as data.js's SOP28 rows were made. PLACEHOLDERS like theirs. Map only: the Attack Playground keeps its rows.
  TIERS: [[1, 8, 1, 0, 30], [5, 20, 2, 5, 35], [13, 35, 3, 10, 45], [20, 50, 4, 15, 55]], // [level, hp, str, def, acc]
  BOSSES: ['heartwood_kirin', 'gleamhorn_unicorn', 'caldera_snail'],
  LEVEL: {
    lumen_mushroom: 1, popbug: 2, reed_crab: 3, skyfin: 4, kelpie_yearling: 7, pebblepuff: 4, stonehide_hog: 5, coaldigger_badger: 6,
    galehare: 8, stalk_lurker: 9, skytalon_hawk: 10, sunarm_gibbon: 10, lantern_angler: 11, glassback_dragonfly: 12, umbra_tarantula: 13, mossmaw_toad: 14,
    mossglider_ray: 17, sunspot_leopard: 14, lodestone_horse: 15, goldgrain_griffin: 16, ringmaw_centipede: 16, stonegaze_basilisk: 17, mooring_leech: 18, slatescale_pangolin: 18,
    ledge_lynx: 19, cinderslug: 19, rustjaw_hyena: 20, firedamp_tick: 21, cinder_wisp: 22, glass_scorpion: 22, lumenjaw_croc: 23, stubwing_drake: 24,
    obsidian_jackal: 26, cinder_glyptodon: 28, ember_bulette: 30, heartwood_kirin: 15, gleamhorn_unicorn: 25, caldera_snail: 35,
  },
  // [kind, centre x, centre y, radius m, count, region index (-1 any; REGIONS), lake index (-1 none; GRAND.water.lakes), shore m (spawn within this of that lake's edge), home]
  ZONES: [
    ['lumen_mushroom', -4570.0, 8892.0, 160, 14, 7, -1, 0, 'Lanternmoss Gardens'],
    ['lumen_mushroom', -1141.0, 10416.0, 160, 13, 7, -1, 0, 'Lanternmoss Gardens'],
    ['lumen_mushroom', 3431.0, -3427.0, 160, 13, 3, -1, 0, 'Hushwood'],
    ['popbug', -4443.0, 6479.0, 160, 20, 7, -1, 0, 'Lanternmoss Gardens'],
    ['popbug', -3237.0, 9082.0, 160, 20, 7, -1, 0, 'Lanternmoss Gardens'],
    ['reed_crab', -9389.8, 3333.3, 190, 40, -1, 1, 120, 'Lake 2 shore'],
    ['skyfin', -7616.9, 4603.4, 116, 40, -1, 1, 120, 'Lake 2 shore'],
    ['kelpie_yearling', -9190.7, 4768.3, 193, 40, -1, 1, 120, 'Lake 2 shore'],
    ['pebblepuff', -2158.7, -9459.9, 239, 7, -1, -1, 0, 'around ore field 1 (tin)'],
    ['pebblepuff', 10296.1, -953.4, 239, 7, -1, -1, 0, 'around ore field 2 (tin)'],
    ['pebblepuff', 7904.6, 6766.7, 239, 7, -1, -1, 0, 'around ore field 4 (tin)'],
    ['pebblepuff', -7487.3, 6975.3, 239, 7, -1, -1, 0, 'around ore field 5 (tin)'],
    ['pebblepuff', -5768.4, -608.3, 239, 6, -1, -1, 0, 'around ore field 17 (tin)'],
    ['pebblepuff', 56.2, 8435.9, 239, 6, -1, -1, 0, 'around ore field 23 (tin)'],
    ['stonehide_hog', 7904.6, 6766.7, 239, 20, -1, -1, 0, 'around ore field 4 (tin)'],
    ['stonehide_hog', -7487.3, 6975.3, 239, 20, -1, -1, 0, 'around ore field 5 (tin)'],
    ['coaldigger_badger', -2158.7, -9459.9, 239, 7, -1, -1, 0, 'around ore field 1 (tin)'],
    ['coaldigger_badger', 10296.1, -953.4, 239, 7, -1, -1, 0, 'around ore field 2 (tin)'],
    ['coaldigger_badger', 7904.6, 6766.7, 239, 7, -1, -1, 0, 'around ore field 4 (tin)'],
    ['coaldigger_badger', -7487.3, 6975.3, 239, 7, -1, -1, 0, 'around ore field 5 (tin)'],
    ['coaldigger_badger', -5768.4, -608.3, 239, 6, -1, -1, 0, 'around ore field 17 (tin)'],
    ['coaldigger_badger', 56.2, 8435.9, 239, 6, -1, -1, 0, 'around ore field 23 (tin)'],
    ['galehare', 3494.0, 3113.0, 160, 20, 5, -1, 0, 'Goldenstep Terraces'],
    ['galehare', -4062.0, -6158.0, 160, 20, 5, -1, 0, 'Goldenstep Terraces'],
    ['stalk_lurker', 56.2, 8435.9, 239, 20, -1, -1, 0, 'around ore field 23 (tin)'],
    ['stalk_lurker', -7487.3, 6975.3, 239, 20, -1, -1, 0, 'around ore field 5 (tin)'],
    ['skytalon_hawk', -2158.7, -9459.9, 239, 20, -1, -1, 0, 'around ore field 1 (tin)'],
    ['skytalon_hawk', 10296.1, -953.4, 239, 20, -1, -1, 0, 'around ore field 2 (tin)'],
    ['sunarm_gibbon', -8253.0, 5590.0, 160, 20, 8, -1, 0, 'Amberfall Orchards'],
    ['sunarm_gibbon', -10158.0, 2288.0, 160, 20, 8, -1, 0, 'Amberfall Orchards'],
    ['lantern_angler', -5596.4, -7169.6, 249, 40, -1, 3, 120, 'Lake 4 shore'],
    ['glassback_dragonfly', -4742.8, -6322.3, 310, 40, -1, 3, 120, 'Lake 4 shore'],
    ['umbra_tarantula', 5717.0, -6348.0, 160, 20, 3, -1, 0, 'Hushwood'],
    ['umbra_tarantula', -5840.0, -7618.0, 160, 20, 3, -1, 0, 'Hushwood'],
    ['mossmaw_toad', 132.9, -9416.5, 273, 40, -1, 4, 120, 'Lake 5 shore'],
    ['mossglider_ray', -67.8, -8628.0, 301, 40, -1, 4, 120, 'Lake 5 shore'],
    ['sunspot_leopard', 6733.0, 7749.0, 160, 20, 5, -1, 0, 'Goldenstep Terraces'],
    ['sunspot_leopard', 7241.0, 4637.0, 160, 20, 5, -1, 0, 'Goldenstep Terraces'],
    ['lodestone_horse', -4389.7, -70.6, 239, 7, -1, -1, 0, 'around ore field 8 (copper)'],
    ['lodestone_horse', 4871.2, 2224.5, 239, 7, -1, -1, 0, 'around ore field 11 (copper)'],
    ['lodestone_horse', 3234.1, -9010.5, 239, 7, -1, -1, 0, 'around ore field 12 (copper)'],
    ['lodestone_horse', -4378.4, -1942, 239, 7, -1, -1, 0, 'around ore field 13 (copper)'],
    ['lodestone_horse', -3683.5, 6108.6, 239, 6, -1, -1, 0, 'around ore field 16 (copper)'],
    ['lodestone_horse', 3202, 4904.9, 239, 6, -1, -1, 0, 'around ore field 22 (copper)'],
    ['goldgrain_griffin', 1780.0, 4637.0, 160, 20, 5, -1, 0, 'Goldenstep Terraces'],
    ['goldgrain_griffin', 2732.0, 1970.0, 160, 20, 5, -1, 0, 'Goldenstep Terraces'],
    ['ringmaw_centipede', 6225.0, -5078.0, 160, 20, 3, -1, 0, 'Hushwood'],
    ['ringmaw_centipede', 3050.0, -2094.0, 160, 20, 3, -1, 0, 'Hushwood'],
    ['stonegaze_basilisk', 65.0, -3745.0, 160, 20, 2, -1, 0, 'Greystone Bluffs'],
    ['stonegaze_basilisk', 1462.0, -8825.0, 160, 20, 2, -1, 0, 'Greystone Bluffs'],
    ['mooring_leech', 4117.7, 8822.6, 313, 40, -1, 2, 120, 'Lake 3 shore'],
    ['slatescale_pangolin', -1078.0, -8634.0, 160, 20, 2, -1, 0, 'Greystone Bluffs'],
    ['slatescale_pangolin', 6923.0, 1208.0, 160, 20, 2, -1, 0, 'Greystone Bluffs'],
    ['ledge_lynx', 1970.0, -5269.0, 160, 20, 2, -1, 0, 'Greystone Bluffs'],
    ['ledge_lynx', 5463.0, -887.0, 160, 20, 2, -1, 0, 'Greystone Bluffs'],
    ['cinderslug', -1268.0, 4193.0, 160, 20, 6, -1, 0, 'Cinderreach Badlands'],
    ['cinderslug', 4129.0, -7999.0, 160, 20, 6, -1, 0, 'Cinderreach Badlands'],
    ['rustjaw_hyena', 1145.0, 10797.0, 160, 20, 6, -1, 0, 'Cinderreach Badlands'],
    ['rustjaw_hyena', 4256.0, 8193.0, 160, 20, 6, -1, 0, 'Cinderreach Badlands'],
    ['firedamp_tick', -10167.7, -359.5, 239, 4, -1, -1, 0, 'around ore field 3 (coal)'],
    ['firedamp_tick', -1741.4, -4328.7, 239, 3, -1, -1, 0, 'around ore field 6 (coal)'],
    ['firedamp_tick', -7840.4, -6410.4, 207, 3, -1, -1, 0, 'around ore field 7 (coal)'],
    ['firedamp_tick', -2656.3, 9992.7, 239, 3, -1, -1, 0, 'around ore field 9 (coal)'],
    ['firedamp_tick', -5617.5, 802.5, 239, 3, -1, -1, 0, 'around ore field 14 (coal)'],
    ['firedamp_tick', 5900, -1178.1, 197, 3, -1, -1, 0, 'around ore field 18 (coal)'],
    ['firedamp_tick', 314.6, -4611.2, 239, 3, -1, -1, 0, 'around ore field 20 (coal)'],
    ['firedamp_tick', -5095.9, -8111.7, 239, 3, -1, -1, 0, 'around ore field 21 (coal)'],
    ['firedamp_tick', 5753.9, 8580.3, 239, 3, -1, -1, 0, 'around ore field 25 (coal)'],
    ['firedamp_tick', 5994.7, 4760.4, 239, 3, -1, -1, 0, 'around ore field 26 (coal)'],
    ['firedamp_tick', 2158.7, 2401.1, 239, 3, -1, -1, 0, 'around ore field 27 (coal)'],
    ['firedamp_tick', -7037.9, 89.9, 239, 3, -1, -1, 0, 'around ore field 28 (coal)'],
    ['firedamp_tick', -2816.8, -2349.7, 239, 3, -1, -1, 0, 'around ore field 29 (coal)'],
    ['cinder_wisp', 7939.0, 3367.0, 160, 7, -1, -1, 0, 'Volcanic Forge foot (488 m from the crater)'],
    ['cinder_wisp', 56.2, 4985.1, 239, 7, -1, -1, 0, 'around ore field 0 (coal)'],
    ['cinder_wisp', 3121.7, 9511.2, 239, 7, -1, -1, 0, 'around ore field 10 (coal)'],
    ['cinder_wisp', 9830.6, 3139.4, 239, 7, -1, -1, 0, 'around ore field 15 (coal)'],
    ['cinder_wisp', -2271.1, 2545.5, 239, 6, -1, -1, 0, 'around ore field 19 (coal)'],
    ['cinder_wisp', 8177.5, 876.3, 239, 6, -1, -1, 0, 'around ore field 24 (coal)'],
    ['glass_scorpion', -2157.0, -3618.0, 160, 10, 1, -1, 0, 'Glassdune Quarter'],
    ['glass_scorpion', -1741.4, -4328.7, 239, 10, -1, -1, 0, 'around ore field 6 (coal)'],
    ['glass_scorpion', -7037.9, 89.9, 239, 10, -1, -1, 0, 'around ore field 28 (coal)'],
    ['glass_scorpion', -2816.8, -2349.7, 239, 10, -1, -1, 0, 'around ore field 29 (coal)'],
    ['lumenjaw_croc', 9512.5, -230.2, 339, 40, -1, 0, 120, 'Lake 1 shore'],
    ['stubwing_drake', 9463.0, 2351.0, 160, 14, -1, -1, 0, 'Volcanic Forge foot (574 m from the crater)'],
    ['stubwing_drake', 9830.6, 3139.4, 239, 13, -1, -1, 0, 'around ore field 15 (coal)'],
    ['stubwing_drake', 8177.5, 876.3, 239, 13, -1, -1, 0, 'around ore field 24 (coal)'],
    ['obsidian_jackal', 7241.0, 6542.0, 160, 40, -1, -1, 0, 'Volcanic Forge foot (377 m from the crater)'],
    ['cinder_glyptodon', 5844.0, 5653.0, 160, 40, -1, -1, 0, 'Volcanic Forge foot (590 m from the crater)'],
    ['ember_bulette', 6161.0, 7812.0, 160, 40, -1, -1, 0, 'Volcanic Forge foot (608 m from the crater)'],
    ['heartwood_kirin', 2796.0, -2348.0, 120, 1, -1, -1, 0, 'Lumen Tree grounds (outside the Hollow rim)'],
    ['gleamhorn_unicorn', -5617.5, 802.5, 239, 1, -1, -1, 0, 'around ore field 14 (coal)'],
    ['caldera_snail', 8257.0, 5018.0, 120, 1, -1, -1, 0, 'Volcanic Forge foot (258 m from the crater)'],
  ],
};

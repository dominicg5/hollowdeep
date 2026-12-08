/* ---------- SPECIES MOVE SPEEDS, data (Dominic 8 Dec 2026, GD-179: beast walk speed = the raw species speed, no size scaling; t1317u: flyers way faster than most;
   t1318u: the same species speeds for the wild creatures on the map too). ONE table for every species: the beasts (the idle-combat beast walking to its next creature,
   src/beast_fight.js, and a beast fighter's kill rate, IDLE_CFG.BEAST_WALK in src/idle_combat.js) and the wild creatures on the map (src/creatures/world_golems.js reads the
   row's walkSpd). Nothing here is scaled by the size a beast is drawn at.
   MPS = the species' move speed in m/s. Ground species: their raw species walk speed (the CREATURE_DATA row's walkSpd after SOP28_WALK_X and SOP28_SIZE, creatures/data.js).
   FLYERS: raised well above the ground species (the fastest ground species, the Goldgrain Griffin, is 3.36; she runs about 3.7).
   The Mole (mole_pet) has no creature row of its own: its 0.95 is its own smithing walk (MOLE_SMITH WALK.mps). ---------- */
const SPECIES_SPEED = {
  V: 1,
  FLYERS: ['skytalon_hawk', 'glassback_dragonfly', 'skyfin', 'cinder_wisp', 'mossglider_ray', 'lantern_angler'],
  MPS: {
    // ---- ground
    lumen_mushroom: 0.55,
    tin_golem: 0.45,
    copper_golem: 0.45,
    coal_golem: 0.4,
    stalk_lurker: 0.45,
    mossmaw_toad: 0.45,
    pebblepuff: 0.45,
    reed_crab: 0.45,
    stubwing_drake: 0.45,
    stonehide_hog: 0.45,
    popbug: 0.6,
    kelpie_yearling: 1.4,
    mooring_leech: 0.66,
    galehare: 0.58,
    coaldigger_badger: 0.942,
    sunspot_leopard: 2.359,
    umbra_tarantula: 1.008,
    lodestone_horse: 1.603,
    goldgrain_griffin: 3.36,
    sunarm_gibbon: 2.886,
    ringmaw_centipede: 0.376,
    stonegaze_basilisk: 0.81,
    firedamp_tick: 0.16,
    slatescale_pangolin: 1.068,
    ledge_lynx: 1.73,
    cinderslug: 0.7,
    heartwood_kirin: 1.4,
    glass_scorpion: 1.225,
    rustjaw_hyena: 1.05,
    lumenjaw_croc: 1.035,
    gleamhorn_unicorn: 2.496,
    obsidian_jackal: 0.875,
    cinder_glyptodon: 0.94,
    ember_bulette: 1.75,
    caldera_snail: 0.375,
    mole_pet: 0.95,
    // ---- flyers (well above the ground species)
    skytalon_hawk: 6.0,
    glassback_dragonfly: 6.5,
    skyfin: 5.5,
    cinder_wisp: 5.0,
    mossglider_ray: 5.5,
    lantern_angler: 5.0,
  },
};
// the species' move speed (m/s): the table first, else the creature row's own walkSpd, else fallback
function speciesMoveSpeed(id, fallback) {
  const v = SPECIES_SPEED.MPS[id]; if (v > 0) return v;
  const row = typeof CREATURE_DATA !== 'undefined' ? CREATURE_DATA[id] : null; return (row && row.walkSpd) || fallback || 0.45;
}
const speciesIsFlyer = (id) => SPECIES_SPEED.FLYERS.includes(id);
// the table is the one source: every creature row's walkSpd is set from it (the map's wild creatures and golems move at it)
if (typeof CREATURE_DATA !== 'undefined') for (const id in SPECIES_SPEED.MPS) { const C = CREATURE_DATA[id]; if (C) { if (C.walkSpd0 == null) C.walkSpd0 = C.walkSpd; C.walkSpd = SPECIES_SPEED.MPS[id]; } }

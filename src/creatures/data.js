/* ===== Creatures: the data table (t661). One entry per creature; src/creatures/creatures.js loads, builds and animates any entry the same way,
   so a new creature is a new row here + its GLB under assets/models/creatures/. Stats are PLACEHOLDERS (Dominic: "easy placeholder values").
   Combat XP per kill = 4 x creature HP (Art's rule); the Combat XP per-level curve is still a placeholder. (GD-12) It bites back:
   Combat.creatureAttack reads str + acc (GD-15 formula); the attack timing / reach / walk fields below drive the playground arena. ===== */

// (Dominic, card t575s2576: 'I would like the countdown respawn not visible') seconds from a creature's death to its respawn - hidden timers: nothing on screen
// counts them down (no countdown in the playground status / overhead bars / map); each row's respawnS reads this table
const RESPAWN_S = { lumen_mushroom: 20, tin_golem: 30, copper_golem: 45, coal_golem: 60, stalk_lurker: 30, mossmaw_toad: 30, skytalon_hawk: 30, glassback_dragonfly: 30, pebblepuff: 30, skyfin: 30, reed_crab: 30, cinder_wisp: 30, stubwing_drake: 30, stonehide_hog: 30,
  popbug: 30, kelpie_yearling: 30, mooring_leech: 30, galehare: 30, coaldigger_badger: 30, lantern_angler: 30, sunspot_leopard: 30, umbra_tarantula: 30, lodestone_horse: 30, goldgrain_griffin: 30, sunarm_gibbon: 30, ringmaw_centipede: 30, stonegaze_basilisk: 30, firedamp_tick: 30, slatescale_pangolin: 30, saptide_serpent: 30, ledge_lynx: 30, cinderslug: 30, heartwood_kirin: 30, glass_scorpion: 30, mossglider_ray: 30, rustjaw_hyena: 30, lumenjaw_croc: 30, gleamhorn_unicorn: 45, obsidian_jackal: 60, cinder_glyptodon: 60, ember_bulette: 60, caldera_snail: 60 }; // (arena28) Art's batch 28: 30 / 45 / 60 s by tier (Lv 1-7 / 8-14 / 15-20)

// ---------------------------------------------------------------------------------------------------------------------------------------------
// LUMEN MUSHROOM - the Attack Playground's practice target (t653u). (GD-33, Dominic t553u: "that replaces the old Lumen Mushroom") Model: Art's own Mushnub
// (creature_pipeline/production/mushnub_i23d, image-to-3D build3, gate 3 PASS), the game build mushnub_i23d_slim.glb shipped as assets/models/creatures/mushnub_i23d.glb
// (600 KB: welded, 7,108 tris, 4 bones, 1024 JPEG albedo + emissive built in, COLOR_0 vertex shading and the _HD_GLOW rim-glow mask kept). Drawn with Art's chalk toon +
// ink outline from its material extras (hd_srim / hd_sshade / hd_lift / hd_rimE...), like his viewer. Replaces the Quaternius CC0 Mushnub (recoloured at load).
const LUMEN_MUSHROOM = {
  id: 'lumen_mushroom',
  name: 'Lumen Mushroom',
  level: 1,        // (t566s2518) combat level on its nameplate badge (+ its coin drop, L..3L) - under MONSTER_LEVELS.CAP (Dominic t573s2565), see MONSTER_LEVELS
  hp: 8,            // max HP (Art's stats, Dominic t655)
  str: 1,           // Strength: its bite does str on a full hit, otherwise 0..str (Combat.creatureAttack, GD-15)
  def: 0,           // Defense (Combat.hitChance: her Accuracy / (def + 100))
  acc: 30,          // Accuracy - PLACEHOLDER (GD-15): its full-hit chance on her = acc / (her Defense + 100), capped at 60%; otherwise 0..str
  xp: 32,           // Combat XP per kill = 4 x creature HP (Art's rule); awarded via Combat.addXp, on the shared Skills curve (Skills.xpToReach, Lv 1-300).
  respawnS: RESPAWN_S.lumen_mushroom, // seconds after it dies before a fresh one pops back up (hidden timer, RESPAWN_S)
  height: 0.8,      // metres tall in the playground
  atkS: 2,          // (GD-12) seconds between bites once it is fighting her
  atkHitAt: 0.333,  // seconds into Attack that the cap-butt lands (GD-33: Art's hit_timing.json, frame 10 @ 30 fps)
  deathHitAt: 0.767, // (GD-33) Death: it splats on the ground 0.767 s in (frame 23)
  atkReach: 1.1,    // metres: it closes to this and bites; a bite lands if she is still within atkReach + 0.35
  aggro: 'provoked', // (GD-21, Dominic t682u) 'provoked': it leaves her alone - wanders, never bites - until she hits it; then it hunts her (leashR below).
                    // Past the leash it gives up and is passive again (she has to hit it again). 'near' (not used yet): it also turns on her when she walks right up.
  leashR: 4,        // (GD-19) metres: once she hits it (or walks right up to it) it keeps closing in and biting until she is farther than this, then it goes back
                    // to wandering. 4 m = its bite reach (1.1 m) + ~3 m, so stepping back a little does not shake it but running off does
  walkSpd: 0.55,    // m/s, wandering and closing in
  icon: '🍄',
  model: 'assets/models/creatures/mushnub_i23d.glb', // (GD-33) Art's build, copied unchanged (mushnub_i23d_slim.glb)
  shade: 'hdToon',  // Art's chalk toon + ink outline (src/creatures/hd_toon.js), its look from the GLB's own material extras and textures
  srgbOut: true,    // (t704u) encode its own output to sRGB like Art's viewer (the playground renders linear)
  clips: { idle: 'Idle', hit: 'Hit', death: 'Death', walk: 'Walk', attack: 'Attack' },   // (GD-33) Art's clip names (Idle 2.03 s, Walk 1.03, Attack 1.03, Hit 0.63, Death 1.53)
};
// ---------------------------------------------------------------------------------------------------------------------------------------------

// ---------------------------------------------------------------------------------------------------------------------------------------------
// (GD-30, Dominic via Art t526s2249) Art's golem family: Tin < Copper < Coal (ore tiers). One body (Art's image-to-3D golem, 23,154 tris, 20 bones), each
// painted for its ore. Clips Idle / Walk / Attack / Hit / Death. ALL STATS BELOW ARE PLACEHOLDERS, NOT APPROVED (ascending with the ore tier).
const TIN_GOLEM = {
  id: 'tin_golem',
  name: 'Tin Golem',
  level: 5,        // (t566s2518) combat level on its nameplate badge (+ its coin drop, L..3L) - under MONSTER_LEVELS.CAP (Dominic t573s2565), see MONSTER_LEVELS
  hp: 20,           // placeholder, not approved
  str: 2,            // placeholder, not approved - its slam does str on a full hit, otherwise 0..str (Combat.creatureAttack)
  def: 5,            // placeholder, not approved
  acc: 35,           // placeholder, not approved
  xp: 80,           // Combat XP per kill = 4 x HP (Art's rule) - follows the placeholder HP
  respawnS: RESPAWN_S.tin_golem, // (t575s2576) hidden respawn timer, RESPAWN_S
  height: 2.6,      // metres (Art's build: 2.6 m)
  bodyR: 0.85,      // (GD-30) metres from its centre to its body surface: her reach / stand-off and its slam reach are measured from here (the mushroom is 0)
  atkS: 3,          // placeholder, not approved - seconds between slams once provoked
  atkHitAt: 0.633,  // the two-fist slam lands 0.633 s into Attack (Art's hit_timing.json, frame 19 @ 30 fps)
  deathHitAt: 1.067, // Death: it hits the ground 1.067 s in (frame 32); it holds the final pose, then sinks away before the respawn
  atkReach: 0.9,    // metres past its body surface that the slam closes to; a slam lands if she is still within atkReach + 0.35
  aggro: 'provoked', // passive until she hits it, like the mushroom
  leashR: 5,        // placeholder, not approved
  walkSpd: 0.45,    // m/s - placeholder, not approved
  icon: '🪨',
  model: 'assets/models/creatures/tin_golem_i23d.glb', // Art's t539 game-fix build (welded, _HD_TEX / _HD_FEAT stripped, _HD_GLOW kept (t542), 0.97 MB; crystals rigid to the chest, no head / jaw spring, shin / foot cut moved to the foot; t553 arm fix: the 167/168-vert foot shells reweighted from hand.L/R to foot.L/R), copied unchanged (tin_golem_i23d.glb)
  clips: { idle: 'Idle', hit: 'Hit', death: 'Death', walk: 'Walk', attack: 'Attack' },
  shade: 'hdToon',  // Art's chalk toon + ink outline (src/creatures/hd_toon.js), colours from the GLB's vertex paint and material extras
  crystalGain: [1.09, 1.07, 1.03], // (t543, Dominic: tone down Tin's crystals) with its glow on, its crystal median (paint x this + glow) lands on #6b5f55, halfway between Art's lineup #787068 and hero #5f4f42
  glowGain: 0.2,    // (t543) its crystal / vein / eye glow strength (Art's default 1.6: on its own that already took the Tin crystal median to #989897; 0.2 is a third of the target)
  crackGlow: true,  // (t705u) its ore-coloured crack glow (t542: Art's _HD_GLOW 0..1 per vertex x its hd_glow colour x 1.6, bound without the atlas; Coal's glow colour is black = none, as in Art's lineup)
  srgbOut: true,    // (t704u) encode its own output to sRGB like Art's viewer (the game renders linear; the vertex paint is linear)
  rigid: { bones: ['head', 'jaw', 'crys.back', 'crys.sh.L', 'crys.sh.R'], clips: ['Idle', 'Walk', 'Attack', 'Hit'] }, // (t704u) head + shard spikes ride the chest; Death keeps its crumble
};
const COPPER_GOLEM = {
  id: 'copper_golem',
  name: 'Copper Golem',
  level: 13,       // (t566s2518) combat level on its nameplate badge (+ its coin drop, L..3L) - under MONSTER_LEVELS.CAP (Dominic t573s2565), see MONSTER_LEVELS
  hp: 35,           // placeholder, not approved
  str: 3,            // placeholder, not approved - its slam does str on a full hit, otherwise 0..str (Combat.creatureAttack)
  def: 10,            // placeholder, not approved
  acc: 45,           // placeholder, not approved
  xp: 140,           // Combat XP per kill = 4 x HP (Art's rule) - follows the placeholder HP
  respawnS: RESPAWN_S.copper_golem, // (t575s2576) hidden respawn timer, RESPAWN_S
  height: 2.6,      // metres (Art's build: 2.6 m)
  bodyR: 0.85,      // (GD-30) metres from its centre to its body surface: her reach / stand-off and its slam reach are measured from here (the mushroom is 0)
  atkS: 3,          // placeholder, not approved - seconds between slams once provoked
  atkHitAt: 0.633,  // the two-fist slam lands 0.633 s into Attack (Art's hit_timing.json, frame 19 @ 30 fps)
  deathHitAt: 1.067, // Death: it hits the ground 1.067 s in (frame 32); it holds the final pose, then sinks away before the respawn
  atkReach: 0.9,    // metres past its body surface that the slam closes to; a slam lands if she is still within atkReach + 0.35
  aggro: 'provoked', // passive until she hits it, like the mushroom
  leashR: 5,        // placeholder, not approved
  walkSpd: 0.45,    // m/s - placeholder, not approved
  icon: '🪨',
  model: 'assets/models/creatures/copper_golem_i23d.glb', // Art's t539 game-fix build (welded, _HD_TEX / _HD_FEAT stripped, _HD_GLOW kept (t542), 0.97 MB; crystals rigid to the chest, no head / jaw spring, shin / foot cut moved to the foot; t553 arm fix: the 167/168-vert foot shells reweighted from hand.L/R to foot.L/R), copied unchanged (copper_golem_i23d.glb)
  clips: { idle: 'Idle', hit: 'Hit', death: 'Death', walk: 'Walk', attack: 'Attack' },
  shade: 'hdToon',  // Art's chalk toon + ink outline (src/creatures/hd_toon.js), colours from the GLB's vertex paint and material extras
  crackGlow: true,  // (t705u) its ore-coloured crack glow (t542: Art's _HD_GLOW 0..1 per vertex x its hd_glow colour x 1.6, bound without the atlas; Coal's glow colour is black = none, as in Art's lineup)
  srgbOut: true,    // (t704u) encode its own output to sRGB like Art's viewer (the game renders linear; the vertex paint is linear)
  rigid: { bones: ['head', 'jaw', 'crys.back', 'crys.sh.L', 'crys.sh.R'], clips: ['Idle', 'Walk', 'Attack', 'Hit'] }, // (t704u) head + shard spikes ride the chest; Death keeps its crumble
};
const COAL_GOLEM = {
  id: 'coal_golem',
  name: 'Coal Golem',
  level: 20,       // (t566s2518) combat level on its nameplate badge (+ its coin drop, L..3L) - under MONSTER_LEVELS.CAP (Dominic t573s2565), see MONSTER_LEVELS
  hp: 50,           // placeholder, not approved
  str: 4,            // placeholder, not approved - its slam does str on a full hit, otherwise 0..str (Combat.creatureAttack)
  def: 15,            // placeholder, not approved
  acc: 55,           // placeholder, not approved
  xp: 200,           // Combat XP per kill = 4 x HP (Art's rule) - follows the placeholder HP
  respawnS: RESPAWN_S.coal_golem, // (t575s2576) hidden respawn timer, RESPAWN_S
  height: 2.6,      // metres (Art's build: 2.6 m)
  bodyR: 0.85,      // (GD-30) metres from its centre to its body surface: her reach / stand-off and its slam reach are measured from here (the mushroom is 0)
  atkS: 3,          // placeholder, not approved - seconds between slams once provoked
  atkHitAt: 0.633,  // the two-fist slam lands 0.633 s into Attack (Art's hit_timing.json, frame 19 @ 30 fps)
  deathHitAt: 1.067, // Death: it hits the ground 1.067 s in (frame 32); it holds the final pose, then sinks away before the respawn
  atkReach: 0.9,    // metres past its body surface that the slam closes to; a slam lands if she is still within atkReach + 0.35
  aggro: 'provoked', // passive until she hits it, like the mushroom
  leashR: 5,        // placeholder, not approved
  walkSpd: 0.4,    // m/s - placeholder, not approved
  icon: '🪨',
  model: 'assets/models/creatures/coal_golem_i23d.glb', // Art's t539 game-fix build (welded, _HD_TEX / _HD_FEAT stripped, _HD_GLOW kept (t542), 0.97 MB; crystals rigid to the chest, no head / jaw spring, shin / foot cut moved to the foot; t553 arm fix: the 167/168-vert foot shells reweighted from hand.L/R to foot.L/R), copied unchanged (coal_golem_i23d.glb)
  clips: { idle: 'Idle', hit: 'Hit', death: 'Death', walk: 'Walk', attack: 'Attack' },
  shade: 'hdToon',  // Art's chalk toon + ink outline (src/creatures/hd_toon.js), colours from the GLB's vertex paint and material extras
  crackGlow: true,  // (t705u) its ore-coloured crack glow (t542: Art's _HD_GLOW 0..1 per vertex x its hd_glow colour x 1.6, bound without the atlas; Coal's glow colour is black = none, as in Art's lineup)
  srgbOut: true,    // (t704u) encode its own output to sRGB like Art's viewer (the game renders linear; the vertex paint is linear)
  rigid: { bones: ['head', 'jaw', 'crys.back', 'crys.sh.L', 'crys.sh.R'], clips: ['Idle', 'Walk', 'Attack', 'Hit'] }, // (t704u) head + shard spikes ride the chest; Death keeps its crumble
};
// ---------------------------------------------------------------------------------------------------------------------------------------------
// (Dominic, 26 Nov: "implement as new monsters. 1 of each put into the attack playground. Give the same stats as golem for now just so I can practice on them")
// Art's arms-out batch (creature_pipeline/production/arms_out_v1): the Stalk Lurker mantis, the Mossmaw toad and the Skytalon hawk. Each is Art's _slim.glb with its
// two JPEG maps (base colour + emissive, 1024) re-encoded as WebP (EXT_texture_webp); mesh, bones, extras and clips unchanged. sRGB base colour, metallic 0, one
// material; drawn like the other monsters (chalk toon + ink, sRGB colour maps, no tone mapping on the sRGB stage). Already game size (1.0 scale, feet on y 0).
// STATS: the golems' tiers differ, so all three carry the TIN GOLEM's numbers (level 5, 20 HP, Str 2, Def 5, Acc 35, 80 XP, 30 s respawn, a 3 s attack, 5 m leash,
// 0.45 m/s) - placeholders for practice, not approved. Timings from Art's build reports (impact: Attack 0.333 s, Death 0.767 s). Playground only: not on the map.
// deathRestY: metres added to its height while it lies in its final Death pose (eased in over the 0.15 s after deathHitAt), so the held pose rests on the floor:
// measured lowest point at the held end of Death, -(that) - mantis 4.0 cm up, toad 0.7 cm up, hawk 0.5 cm under.
const MONSTER_BASE = { level: 5, hp: 20, str: 2, def: 5, acc: 35, xp: 80, respawnS: RESPAWN_S.tin_golem, atkS: 3, atkHitAt: 0.333, deathHitAt: 0.767, atkReach: 0.9, aggro: 'provoked', leashR: 5, walkSpd: 0.45,
  shade: 'hdToon', srgbOut: true, clips: { idle: 'Idle', hit: 'Hit', death: 'Death', walk: 'Walk', attack: 'Attack' } }; // (= TIN_GOLEM's stats, see above)
const STALK_LURKER = Object.assign({}, MONSTER_BASE, {
  id: 'stalk_lurker', name: 'Stalk Lurker', icon: '🦗',
  model: 'assets/models/creatures/stalk_lurker_i23d.glb', // arms_out_v1/mantis/rig_v2 stalk_lurker_i23d_slim.glb: 16,000 tris, 12 bones (elbows fa.L / fa.R), 1.0 MB
  height: 1.2,      // metres (Art's build: 1.20 m), footprint 0.98 x 1.00 m
  bodyR: 0.45,      // metres from its centre to its body surface (half its 0.98 m width)
  deathRestY: -0.040, // Death: rolls onto its side; the held end pose sat 4.0 cm off the floor
}); // claws fold to the chest in Idle / Walk / Hit / Death; Attack strikes forward
const MOSSMAW_TOAD = Object.assign({}, MONSTER_BASE, {
  id: 'mossmaw_toad', name: 'Mossmaw', icon: '🐸',
  model: 'assets/models/creatures/mossmaw_toad_i23d.glb', // arms_out_v1/toad/fal_v2/rest_down mossmaw_toad_i23d_rest_slim.glb: 16,000 tris, 9 bones (elbows fa.L / fa.R), arms hang down at rest, 1.0 MB
  height: 2.2,      // metres (Art's build: 1.10 m; t772u Dominic: 'make him twice as big'), footprint 2.68 (arms) x 1.3 m
  bodyR: 0.8,       // metres to its body surface (its belly; the arms hang a little wider), x2 with him
  deathRestY: -0.007, // the held end of Death sat 0.7 cm off the floor
});
const SKYTALON_HAWK = Object.assign({}, MONSTER_BASE, {
  id: 'skytalon_hawk', name: 'Skytalon', icon: '🦅',
  model: 'assets/models/creatures/skytalon_hawk_i23d.glb', // (t779) arms_out_v1/hawk/elbow_v1 skytalon_hawk_elbow_v1.glb (WebP, the same texture bytes as fal_v3's game file): 15,998 tris, 10 bones (+ forewing.L / .R elbows at mid-span), Idle / Walk / Attack / Hit / Death unchanged + Landed (1 s hold, wings tucked down), 0.96 MB
  height: 1.5,      // metres (Art's build: 1.50 m), wings spread 2.80 m, 1.20 m deep
  bodyR: 0.5,       // metres to its body surface (the body, not the spread wings)
  deathRestY: 0.005, // Death lands on its back; the held end sat 0.5 cm under the floor
  // (Dominic: the wing clips past 45 deg down) the flap about each wing bone's own fore-aft axis (+Y) is clamped to at most downMax deg below its rest pose, after
  // every mixer update (Creatures player). Art's clips peak at 31.6 deg down (Walk), so today the clamp only guards; up-beats are not limited
  boneClamp: [{ bone: 'wing.L', axis: [0, 1, 0], down: 1, downMax: 32 }, { bone: 'wing.R', axis: [0, 1, 0], down: -1, downMax: 32 }], // down = the twist sign that lowers that wingtip
});
// (Dominic, 26 Nov: "Those are all approved to go to dev.") Art's next seven, added like the three above: Tin Golem stats (MONSTER_BASE), one each in the playground,
// not on the map. Art's FULL GLBs (creature_pipeline/production/<name>_i23d/<name>_i23d.glb, as Art asked) with their 2048 PNG maps re-encoded as WebP (alpha kept on
// the dragonfly's glass); mesh, bones, extras and clips unchanged. keepOrigin: drawn at Art's own scale and origin (1.0, floor at y 0) so the flyers keep their hover
// height; height = the top of the bind pose. Timings from each hit_timing.json / build report: Attack lands 0.333 s; Death impact 0.7 s (flyers) / 0.767 s.
// deathRestS: the Death clips lift their lowest point 2-20 cm off the floor as they roll / fall (measured at 30 fps), so deathRestY is eased in over 0.5-0.83 s of Death
const GLASSBACK_DRAGONFLY = Object.assign({}, MONSTER_BASE, {
  id: 'glassback_dragonfly', name: 'Glassback Dragonfly', icon: '🪰', model: 'assets/models/creatures/glassback_dragonfly_i23d.glb', keepOrigin: true, // v6: 15,655 tris, 8 bones (a bone per wing), 2 materials (body + translucent double-sided WingGlass, hd_alpha 0.43); hovers 0.90-1.40 m up, 1.51 x 1.18 m; Death falls and its lowest point held 19.8 cm up
  height: 1.4, bodyR: 0.4, deathHitAt: 0.7, deathRestY: -0.198, deathRestS: [0.5, 0.83],
});
const PEBBLEPUFF = Object.assign({}, MONSTER_BASE, {
  id: 'pebblepuff', name: 'Pebblepuff', icon: '🪨', model: 'assets/models/creatures/pebblepuff_i23d.glb', keepOrigin: true, // face fix: 16,000 tris, 6 bones; 0.40 m tall, 0.40 x 0.36 m; Death held 1.9 cm up
  height: 0.4, bodyR: 0.18, deathHitAt: 0.767, deathRestY: -0.019, deathRestS: [0.5, 0.83],
});
const SKYFIN = Object.assign({}, MONSTER_BASE, {
  id: 'skyfin', name: 'Skyfin', icon: '🐟', model: 'assets/models/creatures/skyfin_i23d.glb', keepOrigin: true, // 16,000 tris, 6 bones; hovers 0.70-1.23 m up, 1.00 x 0.94 m; Death falls and held 14.3 cm up
  height: 1.23, bodyR: 0.45, deathHitAt: 0.7, deathRestY: -0.143, deathRestS: [0.5, 0.83],
});
const REED_CRAB = Object.assign({}, MONSTER_BASE, {
  id: 'reed_crab', name: 'Reed Crab', icon: '🦀', model: 'assets/models/creatures/reed_crab_i23d.glb', keepOrigin: true, // 16,000 tris, 8 bones; 0.70 m tall, 1.00 x 0.80 m; Death held 7.0 cm up
  height: 0.7, bodyR: 0.4, deathHitAt: 0.767, deathRestY: -0.07, deathRestS: [0.5, 0.83],
});
const CINDER_WISP = Object.assign({}, MONSTER_BASE, {
  id: 'cinder_wisp', name: 'Cinder Wisp', icon: '🔥', model: 'assets/models/creatures/cinder_wisp_i23d.glb', keepOrigin: true, // 15,998 tris, 4 bones, its own glow map (emissive); hovers 0.60-1.50 m up, 0.46 x 0.46 m; Death falls and held 13.0 cm up
  height: 1.5, bodyR: 0.23, deathHitAt: 0.7, deathRestY: -0.131, deathRestS: [0.5, 0.83],
});
const STUBWING_DRAKE = Object.assign({}, MONSTER_BASE, {
  id: 'stubwing_drake', name: 'Stubwing Drake', icon: '🐉', model: 'assets/models/creatures/stubwing_drake_i23d.glb', keepOrigin: true, // 16,000 tris, 10 bones; 0.80 m tall, 0.74 x 1.30 m; Death held 12.1 cm up
  height: 0.8, bodyR: 0.37, deathHitAt: 0.767, deathRestY: -0.121, deathRestS: [0.5, 0.83],
});
const STONEHIDE_HOG = Object.assign({}, MONSTER_BASE, {
  id: 'stonehide_hog', name: 'Stonehide Hog', icon: '🐗', model: 'assets/models/creatures/stonehide_hog_i23d.glb', keepOrigin: true, // 16,000 tris, 8 bones; 0.93 m tall, 0.76 x 1.40 m; Death held 14.7 cm up
  height: 0.93, bodyR: 0.38, deathHitAt: 0.767, deathRestY: -0.15, deathRestS: [0.5, 0.83],
});
// ---------------------------------------------------------------------------------------------------------------------------------------------
// (arena28, Dominic via Art: "send the 28 creatures to game dev to implement into the attacking arena and tell him to expand the arena significantly to hold all of
// these") Art's batch 28 (creature_pipeline/production/<slug>_sop_v1/anim/<slug>_animated_v1.glb, review _sop_batch28/batch28_anim_review.pdf), slimmed for the game
// by /workspace/hd-notes/arena28/pipe/build28.cjs: the five glTF materials' base colour maps packed into one 1024 WebP atlas (the body's 2048 map at 768 px, each
// patch / litfix map at 256 px; the baked normal map dropped), one primitive, meshoptimizer-simplified to ~9,000 tris (borders locked so the patch seams stay
// closed), clips resampled, KHR_mesh_quantization. Bones and clip timing unchanged. Clips at 30 fps: Idle 3 s loop, Walk (legged) or Move (crawl / roll / swim /
// glide) in place, Attack 1.3 s with the hit at 0.6 s (frame 19, Art's anim logs). No Hit / Death clips: MOB_FX flinches and coin-bursts them like the other monsters.
// SIZE: Fal's native files are ~1 unit long; each row's height is the size picked for the game (comment: metres tall, wide x long, the factor on Fal's file).
// WALK: walkSpd = Art's logged walk belt speed (<slug>_anim_log.json, Fal units/s) x that factor x clipSpeed.walk (the Walk clip sped up for the slow walkers, the
// feet still matching the ground), so the root travels exactly as far as the feet push; walkSync keeps them matched when it is slowed or held back (char3d pgaMob).
// Crawlers / rollers / flyers have no logged belt speed (no feet on the floor), so theirs is picked by eye. The Mossglider Ray hovers when it moves (its Move clip lifts it).
// LEVELS: Art's roster levels (Lv 2-130) scaled into 1..MONSTER_LEVELS.CAP like the golems were (L' = 1 + (L - 1) x 19 / 129, rounded); HP / Str / Def / Acc
// interpolated between the existing tiers at that level (Mushroom L1, Tin L5, Copper L13, Coal L20), XP = 4 x HP. PLACEHOLDERS, not approved.
// Arena only (PLAYGROUND_COMBAT.CREATURES, lazy: loaded by zone as she nears them); not on the world map.
const SOP28_BASE = { atkS: 3, atkHitAt: 0.6, atkReach: 0.8, aggro: 'provoked', leashR: 5, shade: 'hdToon', srgbOut: true, useMap: true, walkSync: true, hitByClip: true,
  clips: { idle: 'Idle', walk: 'Walk', attack: 'Attack' } }; // (atkHitAt: Art's logs, hit_frame 19 of the 1.3 s Attack)
const SOP28_MOVE = { idle: 'Idle', walk: 'Move', attack: 'Attack' }; // the legless ones' in-place travel clip is 'Move'
const POPBUG = Object.assign({}, SOP28_BASE, { id: 'popbug', name: 'Popbug', icon: '🐞', model: 'assets/models/creatures/popbug_sop.glb', // 9000 tris, 0.42 MB; 0.61 m tall, 0.68 x 0.9 m (Fal x0.914); rocks along (Move rocks, no feet)
  level: 1, hp: 8, str: 1, def: 0, acc: 30, xp: 32, respawnS: RESPAWN_S.popbug, height: 0.61, bodyR: 0.27, atkReach: 0.68, walkSpd: 0.3, clips: SOP28_MOVE, // Art's roster Lv 2
});
const KELPIE_YEARLING = Object.assign({}, SOP28_BASE, { id: 'kelpie_yearling', name: 'Kelpie Yearling', icon: '🐴', model: 'assets/models/creatures/kelpie_yearling_sop.glb', // 12034 tris, 0.79 MB; 1.39 m tall, 0.8 x 1.55 m (Fal x1.578)
  level: 2, hp: 11, str: 1, def: 1, acc: 31, xp: 44, respawnS: RESPAWN_S.kelpie_yearling, height: 1.39, bodyR: 0.43, atkReach: 0.81, walkSpd: 0.35, clipSpeed: { walk: 1.18 }, // Art's roster Lv 5; walk belt 0.1882 u/s x1.578 x clip 1.18
});
const MOORING_LEECH = Object.assign({}, SOP28_BASE, { id: 'mooring_leech', name: 'Mooring Leech', icon: '🪱', model: 'assets/models/creatures/mooring_leech_sop.glb', // 9000 tris, 0.33 MB; 0.45 m tall, 0.3 x 1.4 m (Fal x1.429); crawl wave, no feet
  level: 2, hp: 11, str: 1, def: 1, acc: 31, xp: 44, respawnS: RESPAWN_S.mooring_leech, height: 0.45, bodyR: 0.39, atkReach: 0.78, walkSpd: 0.22, clips: SOP28_MOVE, // Art's roster Lv 7
});
const GALEHARE = Object.assign({}, SOP28_BASE, { id: 'galehare', name: 'Galehare', icon: '🐇', model: 'assets/models/creatures/galehare_sop.glb', // 9790 tris, 0.67 MB; 0.95 m tall, 0.34 x 0.59 m (Fal x0.974)
  level: 2, hp: 11, str: 1, def: 1, acc: 31, xp: 44, respawnS: RESPAWN_S.galehare, height: 0.95, bodyR: 0.18, atkReach: 0.62, walkSpd: 0.29, clipSpeed: { walk: 1.6 }, // Art's roster Lv 9; walk belt 0.1863 u/s x0.974 x clip 1.6
});
const COALDIGGER_BADGER = Object.assign({}, SOP28_BASE, { id: 'coaldigger_badger', name: 'Coaldigger Badger', icon: '🦡', model: 'assets/models/creatures/coaldigger_badger_sop.glb', // 9119 tris, 0.53 MB; 0.63 m tall, 0.43 x 1.1 m (Fal x1.122)
  level: 2, hp: 11, str: 1, def: 1, acc: 31, xp: 44, respawnS: RESPAWN_S.coaldigger_badger, height: 0.63, bodyR: 0.3, atkReach: 0.72, walkSpd: 0.157, clipSpeed: { walk: 1.6 }, // Art's roster Lv 10; walk belt 0.0876 u/s x1.122 x clip 1.6
});
const LANTERN_ANGLER = Object.assign({}, SOP28_BASE, { id: 'lantern_angler', name: 'Lantern Angler', icon: '🐡', model: 'assets/models/creatures/lantern_angler_sop.glb', // 8998 tris, 0.52 MB; 0.8 m tall, 0.92 x 1.2 m (Fal x1.223); swims through the air, no ground contact
  level: 3, hp: 14, str: 2, def: 3, acc: 33, xp: 56, respawnS: RESPAWN_S.lantern_angler, height: 0.8, bodyR: 0.36, atkReach: 0.74, walkSpd: 0.45, clips: SOP28_MOVE, // Art's roster Lv 12
});
const SUNSPOT_LEOPARD = Object.assign({}, SOP28_BASE, { id: 'sunspot_leopard', name: 'Sunspot Leopard', icon: '🐆', model: 'assets/models/creatures/sunspot_leopard_sop.glb', // 8998 tris, 0.60 MB; 0.93 m tall, 0.45 x 1.7 m (Fal x1.733)
  level: 3, hp: 14, str: 2, def: 3, acc: 33, xp: 56, respawnS: RESPAWN_S.sunspot_leopard, height: 0.93, bodyR: 0.47, atkReach: 0.84, walkSpd: 0.337, clipSpeed: { walk: 1.6 }, // Art's roster Lv 12; walk belt 0.1216 u/s x1.733 x clip 1.6
});
const UMBRA_TARANTULA = Object.assign({}, SOP28_BASE, { id: 'umbra_tarantula', name: 'Umbra Tarantula', icon: '🕷️', model: 'assets/models/creatures/umbra_tarantula_sop.glb', // 10228 tris, 0.59 MB; 0.69 m tall, 1.52 x 1.4 m (Fal x1.556)
  level: 3, hp: 14, str: 2, def: 3, acc: 33, xp: 56, respawnS: RESPAWN_S.umbra_tarantula, height: 0.69, bodyR: 0.42, atkReach: 0.78, walkSpd: 0.288, clipSpeed: { walk: 1.6 }, // Art's roster Lv 14; walk belt 0.1156 u/s x1.556 x clip 1.6
});
const LODESTONE_HORSE = Object.assign({}, SOP28_BASE, { id: 'lodestone_horse', name: 'Lodestone Horse', icon: '🐎', model: 'assets/models/creatures/lodestone_horse_sop.glb', // 10254 tris, 0.65 MB; 1.99 m tall, 0.81 x 2.3 m (Fal x2.345)
  level: 3, hp: 14, str: 2, def: 3, acc: 33, xp: 56, respawnS: RESPAWN_S.lodestone_horse, height: 1.99, bodyR: 0.63, atkReach: 0.96, walkSpd: 0.458, // Art's roster Lv 15; walk belt 0.1953 u/s x2.345
});
const GOLDGRAIN_GRIFFIN = Object.assign({}, SOP28_BASE, { id: 'goldgrain_griffin', name: 'Goldgrain Griffin', icon: '🦅', model: 'assets/models/creatures/goldgrain_griffin_sop.glb', // 11701 tris, 0.78 MB; 1.35 m tall, 2.14 x 2 m (Fal x2.188)
  level: 3, hp: 14, str: 2, def: 3, acc: 33, xp: 56, respawnS: RESPAWN_S.goldgrain_griffin, height: 1.35, bodyR: 0.6, atkReach: 0.9, walkSpd: 0.35, clipSpeed: { walk: 1.26 }, // Art's roster Lv 16; walk belt 0.1272 u/s x2.188 x clip 1.26
});
const SUNARM_GIBBON = Object.assign({}, SOP28_BASE, { id: 'sunarm_gibbon', name: 'Sunarm Gibbon', icon: '🐒', model: 'assets/models/creatures/sunarm_gibbon_sop.glb', // 9000 tris, 0.44 MB; 1.2 m tall, 1.1 x 0.55 m (Fal x1.234)
  level: 3, hp: 14, str: 2, def: 3, acc: 33, xp: 56, respawnS: RESPAWN_S.sunarm_gibbon, height: 1.2, bodyR: 0.18, atkReach: 0.61, walkSpd: 0.35, clipSpeed: { walk: 1.06 }, // Art's roster Lv 16; walk belt 0.2673 u/s x1.234 x clip 1.06
});
const RINGMAW_CENTIPEDE = Object.assign({}, SOP28_BASE, { id: 'ringmaw_centipede', name: 'Ringmaw Centipede', icon: '🐛', model: 'assets/models/creatures/ringmaw_centipede_sop.glb', // 9300 tris, 0.67 MB; 0.84 m tall, 1.07 x 2.4 m (Fal x2.453)
  level: 3, hp: 14, str: 2, def: 3, acc: 33, xp: 56, respawnS: RESPAWN_S.ringmaw_centipede, height: 0.84, bodyR: 0.66, atkReach: 0.98, walkSpd: 0.094, clipSpeed: { walk: 2.5 }, // Art's roster Lv 17; walk belt 0.0153 u/s x2.453 x clip 2.5
});
const STONEGAZE_BASILISK = Object.assign({}, SOP28_BASE, { id: 'stonegaze_basilisk', name: 'Stonegaze Basilisk', icon: '🦎', model: 'assets/models/creatures/stonegaze_basilisk_sop.glb', // 9000 tris, 0.55 MB; 0.88 m tall, 0.72 x 1.8 m (Fal x1.834)
  level: 3, hp: 14, str: 2, def: 3, acc: 33, xp: 56, respawnS: RESPAWN_S.stonegaze_basilisk, height: 0.88, bodyR: 0.5, atkReach: 0.86, walkSpd: 0.18, clipSpeed: { walk: 1.6 }, // Art's roster Lv 17; walk belt 0.0612 u/s x1.834 x clip 1.6
});
const FIREDAMP_TICK = Object.assign({}, SOP28_BASE, { id: 'firedamp_tick', name: 'Firedamp Tick', icon: '🕷️', model: 'assets/models/creatures/firedamp_tick_sop.glb', // 10146 tris, 0.57 MB; 0.79 m tall, 1 x 1 m (Fal x1.021)
  level: 4, hp: 17, str: 2, def: 4, acc: 34, xp: 68, respawnS: RESPAWN_S.firedamp_tick, height: 0.79, bodyR: 0.3, atkReach: 0.7, walkSpd: 0.08, clipSpeed: { walk: 2.5 }, // Art's roster Lv 18; walk belt 0.0314 u/s x1.021 x clip 2.5
});
const SLATESCALE_PANGOLIN = Object.assign({}, SOP28_BASE, { id: 'slatescale_pangolin', name: 'Slatescale Pangolin', icon: '🦔', model: 'assets/models/creatures/slatescale_pangolin_sop.glb', // 8997 tris, 0.58 MB; 0.55 m tall, 0.4 x 1.3 m (Fal x1.325)
  level: 4, hp: 17, str: 2, def: 4, acc: 34, xp: 68, respawnS: RESPAWN_S.slatescale_pangolin, height: 0.55, bodyR: 0.36, atkReach: 0.76, walkSpd: 0.178, clipSpeed: { walk: 1.6 }, // Art's roster Lv 19; walk belt 0.0838 u/s x1.325 x clip 1.6
});
const SAPTIDE_SERPENT = Object.assign({}, SOP28_BASE, { id: 'saptide_serpent', name: 'Saptide Serpent', icon: '🐍', model: 'assets/models/creatures/saptide_serpent_sop.glb', // 9000 tris, 0.34 MB; 1.6 m tall, 1.59 x 1.43 m (Fal x1.639); serpent glide, no feet
  level: 4, hp: 17, str: 2, def: 4, acc: 34, xp: 68, respawnS: RESPAWN_S.saptide_serpent, height: 1.6, bodyR: 0.43, atkReach: 0.79, walkSpd: 0.3, clips: SOP28_MOVE, // Art's roster Lv 22
});
const LEDGE_LYNX = Object.assign({}, SOP28_BASE, { id: 'ledge_lynx', name: 'Ledge Lynx', icon: '🐈', model: 'assets/models/creatures/ledge_lynx_sop.glb', // 8992 tris, 0.56 MB; 1.03 m tall, 0.42 x 1.4 m (Fal x1.427)
  level: 4, hp: 17, str: 2, def: 4, acc: 34, xp: 68, respawnS: RESPAWN_S.ledge_lynx, height: 1.03, bodyR: 0.39, atkReach: 0.78, walkSpd: 0.346, clipSpeed: { walk: 1.6 }, // Art's roster Lv 24; walk belt 0.1517 u/s x1.427 x clip 1.6
});
const CINDERSLUG = Object.assign({}, SOP28_BASE, { id: 'cinderslug', name: 'Cinderslug', icon: '🐌', model: 'assets/models/creatures/cinderslug_sop.glb', // 9000 tris, 0.51 MB; 0.55 m tall, 0.41 x 1.6 m (Fal x1.634); crawl wave, no feet
  level: 5, hp: 20, str: 2, def: 5, acc: 35, xp: 80, respawnS: RESPAWN_S.cinderslug, height: 0.55, bodyR: 0.44, atkReach: 0.82, walkSpd: 0.2, clips: SOP28_MOVE, // Art's roster Lv 28
});
const HEARTWOOD_KIRIN = Object.assign({}, SOP28_BASE, { id: 'heartwood_kirin', name: 'Heartwood Kirin', icon: '🦌', model: 'assets/models/creatures/heartwood_kirin_sop.glb', // 11892 tris, 0.82 MB; 1.42 m tall, 0.66 x 2.1 m (Fal x2.139)
  level: 5, hp: 20, str: 2, def: 5, acc: 35, xp: 80, respawnS: RESPAWN_S.heartwood_kirin, height: 1.42, bodyR: 0.58, atkReach: 0.92, walkSpd: 0.35, clipSpeed: { walk: 1.39 }, // Art's roster Lv 30; walk belt 0.1179 u/s x2.139 x clip 1.39
});
const GLASS_SCORPION = Object.assign({}, SOP28_BASE, { id: 'glass_scorpion', name: 'Glass Scorpion', icon: '🦂', model: 'assets/models/creatures/glass_scorpion_sop.glb', // 10452 tris, 0.78 MB; 1.51 m tall, 1.26 x 1.8 m (Fal x1.831)
  level: 6, hp: 22, str: 2, def: 6, acc: 36, xp: 88, respawnS: RESPAWN_S.glass_scorpion, height: 1.51, bodyR: 0.54, atkReach: 0.86, walkSpd: 0.35, clipSpeed: { walk: 1.46 }, // Art's roster Lv 32; walk belt 0.1311 u/s x1.831 x clip 1.46
});
const MOSSGLIDER_RAY = Object.assign({}, SOP28_BASE, { id: 'mossglider_ray', name: 'Mossglider Ray', icon: '🪼', model: 'assets/models/creatures/mossglider_ray_sop.glb', // 8998 tris, 0.45 MB; 0.44 m tall, 1.54 x 1.6 m (Fal x1.635); hovers when it moves (Art's Move clip lifts it)
  level: 6, hp: 22, str: 2, def: 6, acc: 36, xp: 88, respawnS: RESPAWN_S.mossglider_ray, height: 0.44, bodyR: 0.48, atkReach: 0.82, walkSpd: 0.5, clips: SOP28_MOVE, // Art's roster Lv 34
});
const RUSTJAW_HYENA = Object.assign({}, SOP28_BASE, { id: 'rustjaw_hyena', name: 'Rustjaw Hyena', icon: '🐕', model: 'assets/models/creatures/rustjaw_hyena_sop.glb', // 8999 tris, 0.56 MB; 1.08 m tall, 0.49 x 1.6 m (Fal x1.635)
  level: 6, hp: 22, str: 2, def: 6, acc: 36, xp: 88, respawnS: RESPAWN_S.rustjaw_hyena, height: 1.08, bodyR: 0.44, atkReach: 0.82, walkSpd: 0.35, clipSpeed: { walk: 1.57 }, // Art's roster Lv 34; walk belt 0.1367 u/s x1.635 x clip 1.57
});
const LUMENJAW_CROC = Object.assign({}, SOP28_BASE, { id: 'lumenjaw_croc', name: 'Lumenjaw Croc', icon: '🐊', model: 'assets/models/creatures/lumenjaw_croc_sop.glb', // 8998 tris, 0.58 MB; 0.73 m tall, 0.87 x 2.6 m (Fal x2.648)
  level: 7, hp: 24, str: 2, def: 6, acc: 38, xp: 96, respawnS: RESPAWN_S.lumenjaw_croc, height: 0.73, bodyR: 0.72, atkReach: 1, walkSpd: 0.207, clipSpeed: { walk: 1.6 }, // Art's roster Lv 42; walk belt 0.0489 u/s x2.648 x clip 1.6
});
const GLEAMHORN_UNICORN = Object.assign({}, SOP28_BASE, { id: 'gleamhorn_unicorn', name: 'Gleamhorn Unicorn', icon: '🦄', model: 'assets/models/creatures/gleamhorn_unicorn_sop.glb', // 9000 tris, 0.54 MB; 1.51 m tall, 0.6 x 2 m (Fal x2.034)
  level: 8, hp: 26, str: 2, def: 7, acc: 39, xp: 104, respawnS: RESPAWN_S.gleamhorn_unicorn, height: 1.51, bodyR: 0.55, atkReach: 0.9, walkSpd: 0.312, clipSpeed: { walk: 1.6 }, // Art's roster Lv 50; walk belt 0.0959 u/s x2.034 x clip 1.6
});
const OBSIDIAN_JACKAL = Object.assign({}, SOP28_BASE, { id: 'obsidian_jackal', name: 'Obsidian Jackal', icon: '🐺', model: 'assets/models/creatures/obsidian_jackal_sop.glb', // 8998 tris, 0.56 MB; 1.12 m tall, 0.35 x 1.4 m (Fal x1.427)
  level: 18, hp: 46, str: 4, def: 14, acc: 52, xp: 184, respawnS: RESPAWN_S.obsidian_jackal, height: 1.12, bodyR: 0.39, atkReach: 0.78, walkSpd: 0.35, clipSpeed: { walk: 1.57 }, // Art's roster Lv 115; walk belt 0.1563 u/s x1.427 x clip 1.57
});
const CINDER_GLYPTODON = Object.assign({}, SOP28_BASE, { id: 'cinder_glyptodon', name: 'Cinder Glyptodon', icon: '🐢', model: 'assets/models/creatures/cinder_glyptodon_sop.glb', // 9000 tris, 0.55 MB; 1.05 m tall, 0.95 x 2.2 m (Fal x2.247)
  level: 19, hp: 48, str: 4, def: 14, acc: 54, xp: 192, respawnS: RESPAWN_S.cinder_glyptodon, height: 1.05, bodyR: 0.61, atkReach: 0.94, walkSpd: 0.188, clipSpeed: { walk: 1.6 }, // Art's roster Lv 122; walk belt 0.0524 u/s x2.247 x clip 1.6
});
const EMBER_BULETTE = Object.assign({}, SOP28_BASE, { id: 'ember_bulette', name: 'Ember Bulette', icon: '🦖', model: 'assets/models/creatures/ember_bulette_sop.glb', // 9000 tris, 0.55 MB; 1.23 m tall, 1.19 x 2.4 m (Fal x2.445)
  level: 19, hp: 48, str: 4, def: 14, acc: 54, xp: 192, respawnS: RESPAWN_S.ember_bulette, height: 1.23, bodyR: 0.66, atkReach: 0.98, walkSpd: 0.35, clipSpeed: { walk: 1.22 }, // Art's roster Lv 125; walk belt 0.1169 u/s x2.445 x clip 1.22
});
const CALDERA_SNAIL = Object.assign({}, SOP28_BASE, { id: 'caldera_snail', name: 'Caldera Snail', icon: '🐌', model: 'assets/models/creatures/caldera_snail_sop.glb', // 8998 tris, 0.45 MB; 1.26 m tall, 1.01 x 1.5 m (Fal x1.531); crawl wave, no feet
  level: 20, hp: 50, str: 4, def: 15, acc: 55, xp: 200, respawnS: RESPAWN_S.caldera_snail, height: 1.26, bodyR: 0.45, atkReach: 0.8, walkSpd: 0.15, clips: SOP28_MOVE, // Art's roster Lv 130
});
// (Dominic t835u: "the snake needs to be much smaller and honestly we should probably just delete it") ids listed here are off the arena roster: not in
// SOP28_IDS / CREATURE_DATA, no spawn row, never fetched. Their row const and GLB stay in the repo - take the id out of this list to bring one back.
const SOP28_OFF = ['saptide_serpent'];
// (arena28, Dominic t834u-t850u) per-creature attack moves layered over Art's Attack clip by MobFx (src/creatures/mob_fx.js): atk.bones = bone turns in degrees about the
// model's x (pitch: negative = a hanging limb swings forward / up, a nose goes up), y (yaw), z (roll), keys [t s since the attack began, x, y, z] eased key to key (parent bones
// first); atk.root = the model's move [t, forward m, up m, pitch deg, pitch pivot z m]. The strike lands at t = 0.6 (the row's atkHitAt) and everything is back at 0 by ~1.1 s.
// the ray's loop (arena28 t844u): a circle of radius R m through the spot in front of her (reach m ahead, at her head) - it flies out, round and dives through at hitAt,
// banked into the turn, nose down into the dive and up out of it, climbing climbM on the way round; keys every step s as [t, fwd, up, pitch, pivot, side, roll, yaw]
const swoopKeys = (P) => { const K = [], T = P.durS, w = (t) => { const u = (x) => Math.max(0, Math.min(1, x)), e = (x) => x * x * (3 - 2 * x); return e(u(t / P.inS)) * (1 - e(u((t - (T - P.outS)) / P.outS))); };
  for (let t = 0; t <= T + 1e-9; t += P.stepS) { const f = 2 * Math.PI * (t - P.hitAt) / T, ww = w(t), cx = P.R - P.R * Math.cos(f), cz = P.reachM + P.R * Math.sin(f);
    K.push([+t.toFixed(3), +(cz * ww).toFixed(3), +(P.climbM * Math.abs(Math.sin(f)) * ww).toFixed(3), +(-P.diveDeg * Math.sin(f) * ww).toFixed(1), 0, +(cx * ww).toFixed(3), +(-P.bankDeg * ww).toFixed(1), +(f * 180 / Math.PI * ww).toFixed(1)]); } return K; };
// (Dominic 8 Dec 2026, t1346u: "I would have the galehare jump instead of walking") the Galehare BOUNDS: src/creatures/mob_fx.js R.hop builds the whole pose from this table (bones only - the body is untouched).
// Units are the model's own (about 1 = 1 m at size 1; +y up, +z front). One hop = periodS seconds at its species speed (SPECIES_SPEED), D = speed x periodS of ground, so the feet never slide.
// Phase s (0..1) per hop: front paws land s=0 and plant to s=0.30; the hind feet land at s=0.12 and push to s=0.58 (take-off); airborne s=0.58 -> 1 (air0 = take-off phase).
// body: dy / dz = hip drop / shift, rot = degrees about the model's x per bone (+ = forward / down), all periodic splines [s, value]; hind / fore: land, lift (phases), z (land spot), gy (ankle height on the ground),
// tk / tuck: while it swings the paw is drawn toward a spot [dy, dz] from the shoulder / hip (tuck = weight over the swing 0..1) so the short arms stay bent in the air; sg (which way the knee folds: -1 forward, hind; +1 back, elbow), dy / dz (swing offsets over the swing's own 0..1), foot (paw angle by phase).
const GALEHARE_HOP = { periodS: 1.0, startS: 0.10, air0: 0.55,
  body: { dy: [[0, -0.07], [0.1, -0.10], [0.32, -0.06], [0.45, -0.01], [0.55, 0.01], [0.7, 0.08], [0.8, 0.10], [0.9, 0.04]], dz: [[0, -0.02], [0.1, 0.02], [0.32, 0.03], [0.55, 0], [0.8, -0.02]],
    rot: { hips: [[0, 60], [0.1, 66], [0.32, 52], [0.45, 42], [0.55, 40], [0.7, 46], [0.82, 54], [0.92, 60]], chest: [[0, 12], [0.1, 14], [0.32, 6], [0.55, -6], [0.8, 4], [0.92, 10]],
      'neck.01': [[0, -22], [0.1, -26], [0.32, -16], [0.55, -8], [0.8, -16], [0.92, -20]], 'neck.02': [[0, -14], [0.1, -16], [0.32, -10], [0.55, -6], [0.8, -10], [0.92, -12]], head: [[0, -10], [0.1, -12], [0.32, -8], [0.55, -4], [0.8, -8], [0.92, -10]],
      'tail.01': [[0, -6], [0.1, -12], [0.32, 4], [0.55, 14], [0.8, 6], [0.92, -2]],
      'ear.L.01': [[0, -24], [0.1, -18], [0.32, -26], [0.55, -38], [0.8, -42], [0.92, -28]], 'ear.R.01': [[0, -24], [0.1, -18], [0.32, -26], [0.55, -38], [0.8, -42], [0.92, -28]],
      'ear.L.02': [[0, -8], [0.1, 6], [0.32, -10], [0.55, -26], [0.8, -30], [0.92, -4]], 'ear.R.02': [[0, -8], [0.1, 6], [0.32, -10], [0.55, -26], [0.8, -30], [0.92, -4]],
      'ear.L.03': [[0, 0], [0.1, 14], [0.32, -6], [0.55, -26], [0.8, -30], [0.92, 6]], 'ear.R.03': [[0, 0], [0.1, 14], [0.32, -6], [0.55, -26], [0.8, -30], [0.92, 6]] } },
  hind: { land: 0.10, lift: 0.55, z: 0.22, gy: 0.038, sg: -1, dy: [[0, 0], [0.15, 0.12], [0.35, 0.26], [0.6, 0.16], [0.85, 0.05], [1, 0]], dz: [[0, 0], [0.2, -0.29], [0.4, -0.29], [0.6, -0.15], [0.8, 0], [1, 0]], foot: [[0, 0], [0.1, 0], [0.45, 0], [0.55, 40], [0.7, 60], [0.85, 40], [0.95, 10]] },
  fore: { land: 0, lift: 0.32, z: 0.30, gy: 0.10, sg: 1, dy: [[0, 0], [0.35, 0.10], [1, 0]], dz: [[0, 0], [0.3, -0.05], [0.7, 0.06], [1, 0]], foot: [[0, 0]], tk: [-0.12, 0.05], tuck: [[0, 0], [0.15, 1], [0.7, 1], [0.92, 0.3], [1, 0]] } };
const SOP28_FX = {
  sunarm_gibbon: { atk: { bones: {
    chest: [[0, 0, 0, 0], [0.3, -8, 0, 0], [0.5, -14, 0, 0], [0.6, 22, 0, 0], [0.8, 12, 0, 0], [1.1, 0, 0, 0]],
    'arm.R.01': [[0, 0, 0, 0], [0.3, -150, 0, -15], [0.5, -172, 0, -20], [0.6, -50, 0, 0], [0.8, -38, 0, 0], [1.1, 0, 0, 0]],
    'arm.R.02': [[0, 0, 0, 0], [0.3, -25, 0, 0], [0.5, -45, 0, 0], [0.6, 0, 0, 0], [1.1, 0, 0, 0]],
    'arm.L.01': [[0, 0, 0, 0], [0.32, -140, 0, 15], [0.52, -165, 0, 20], [0.6, -55, 0, 0], [0.8, -40, 0, 0], [1.1, 0, 0, 0]],
    'arm.L.02': [[0, 0, 0, 0], [0.3, -25, 0, 0], [0.5, -45, 0, 0], [0.6, 0, 0, 0], [1.1, 0, 0, 0]],
    head: [[0, 0, 0, 0], [0.5, -10, 0, 0], [0.6, 14, 0, 0], [1.1, 0, 0, 0]] },
    root: [[0, 0, 0], [0.5, -0.06, 0.03], [0.6, 0.16, -0.03], [0.8, 0.08, 0], [1.1, 0, 0]] } },

  goldgrain_griffin: { atk: { bones: { // (t834u) the left front talon rises high, then rakes down at the hit
    chest: [[0, 0, 0, 0], [0.4, -14, 0, 0], [0.6, 12, 0, 0], [1.1, 0, 0, 0]],
    'legF.L.01': [[0, 0, 0, 0], [0.3, -105, 0, 0], [0.5, -135, 0, 0], [0.6, -35, 0, 0], [0.8, -22, 0, 0], [1.1, 0, 0, 0]],
    'legF.L.02': [[0, 0, 0, 0], [0.3, 30, 0, 0], [0.5, 45, 0, 0], [0.6, -10, 0, 0], [1.1, 0, 0, 0]],
    head: [[0, 0, 0, 0], [0.5, -10, 0, 0], [0.6, 18, 0, 0], [1.1, 0, 0, 0]] },
    root: [[0, 0, 0], [0.5, -0.05, 0.02], [0.6, 0.12, 0], [1.1, 0, 0]] } },
  kelpie_yearling: { atk: { bones: { // (t836u) rears up, the front legs kick, then it drops with one head striking at the hit and the second a beat later
    'legF.L.01': [[0, 0, 0, 0], [0.12, -50, 0, 0], [0.32, -95, 0, 0], [0.45, -75, 0, 0], [0.6, -25, 0, 0], [1.1, 0, 0, 0]],
    'legF.R.01': [[0, 0, 0, 0], [0.18, -55, 0, 0], [0.38, -100, 0, 0], [0.5, -70, 0, 0], [0.62, -25, 0, 0], [1.1, 0, 0, 0]],
    'legF.L.02': [[0, 0, 0, 0], [0.2, 60, 0, 0], [0.45, 30, 0, 0], [0.6, 0, 0, 0], [1.1, 0, 0, 0]],
    'legF.R.02': [[0, 0, 0, 0], [0.2, 60, 0, 0], [0.45, 30, 0, 0], [0.6, 0, 0, 0], [1.1, 0, 0, 0]],
    'neck.L': [[0, 0, 0, 0], [0.3, -25, 0, 0], [0.45, -35, 0, 0], [0.6, 60, 0, 0], [0.85, 20, 0, 0], [1.2, 0, 0, 0]],
    'head.L': [[0, 0, 0, 0], [0.45, -10, 0, 0], [0.6, 25, 0, 0], [1.2, 0, 0, 0]],
    'neck.R': [[0, 0, 0, 0], [0.4, -25, 0, 0], [0.55, -35, 0, 0], [0.76, 62, 0, 0], [1.0, 20, 0, 0], [1.25, 0, 0, 0]],
    'head.R': [[0, 0, 0, 0], [0.55, -10, 0, 0], [0.76, 25, 0, 0], [1.25, 0, 0, 0]] },
    root: [[0, 0, 0, 0, -0.41], [0.25, 0, 0, -32, -0.41], [0.45, 0, 0, -38, -0.41], [0.6, 0.18, 0, 6, -0.41], [0.78, 0.1, 0, 4, -0.41], [1.1, 0, 0, 0, -0.41]] } },
  mooring_leech: { atk: { bones: { // (t837u) rears its front end back, then lunges at her, mouth first, and pulls back to its spot
    'spine.f01': [[0, 0, 0, 0], [0.35, -18, 0, 0], [0.5, -22, 0, 0], [0.6, 14, 0, 0], [0.85, 4, 0, 0], [1.1, 0, 0, 0]],
    'spine.f02': [[0, 0, 0, 0], [0.35, -22, 0, 0], [0.5, -28, 0, 0], [0.6, 18, 0, 0], [0.85, 6, 0, 0], [1.1, 0, 0, 0]],
    'spine.f03': [[0, 0, 0, 0], [0.35, -22, 0, 0], [0.5, -28, 0, 0], [0.6, 18, 0, 0], [0.85, 6, 0, 0], [1.1, 0, 0, 0]],
    head: [[0, 0, 0, 0], [0.5, -15, 0, 0], [0.6, 22, 0, 0], [1.1, 0, 0, 0]] },
    root: [[0, 0, 0], [0.5, -0.18, 0.03], [0.6, 0.62, 0], [0.75, 0.3, 0], [1.1, 0, 0]] } },
  // ledge_lynx / sunspot_leopard: their paw-swipe attack is built from the CAT_SWIPE table (src/creatures/cat_swipe.js, t922u)
  gleamhorn_unicorn: { atk: { bones: { // (t841u) head and neck go down, horn pointing at her, and it lunges horn first at the hit
    chest: [[0, 0, 0, 0], [0.4, -6, 0, 0], [0.6, 10, 0, 0], [1.1, 0, 0, 0]],
    'neck.01': [[0, 0, 0, 0], [0.35, 28, 0, 0], [0.55, 40, 0, 0], [0.6, 36, 0, 0], [0.85, 12, 0, 0], [1.1, 0, 0, 0]],
    'neck.02': [[0, 0, 0, 0], [0.35, 24, 0, 0], [0.55, 34, 0, 0], [0.6, 30, 0, 0], [0.85, 10, 0, 0], [1.1, 0, 0, 0]],
    head: [[0, 0, 0, 0], [0.35, 18, 0, 0], [0.6, 12, 0, 0], [1.1, 0, 0, 0]],
    'legF.L.01': [[0, 0, 0, 0], [0.35, -30, 0, 0], [0.5, -10, 0, 0], [0.6, 0, 0, 0], [1.1, 0, 0, 0]] },
    root: [[0, 0, 0], [0.45, -0.12, 0], [0.6, 0.42, -0.03], [0.85, 0.15, 0], [1.1, 0, 0]] } },
  glass_scorpion: { atk: { bones: { // (t847u) the tail arches back over the body, then the stinger stabs forward / down at the hit and recoils
    'tail.01': [[0, 0, 0, 0], [0.35, -22, 0, 0], [0.5, -30, 0, 0], [0.6, 38, 0, 0], [0.85, 12, 0, 0], [1.1, 0, 0, 0]],
    'tail.02': [[0, 0, 0, 0], [0.35, -18, 0, 0], [0.5, -26, 0, 0], [0.6, 36, 0, 0], [0.85, 10, 0, 0], [1.1, 0, 0, 0]],
    'tail.03': [[0, 0, 0, 0], [0.35, -14, 0, 0], [0.5, -22, 0, 0], [0.6, 34, 0, 0], [0.85, 8, 0, 0], [1.1, 0, 0, 0]],
    'tail.04': [[0, 0, 0, 0], [0.35, -10, 0, 0], [0.5, -18, 0, 0], [0.6, 32, 0, 0], [0.85, 6, 0, 0], [1.1, 0, 0, 0]],
    'tail.05': [[0, 0, 0, 0], [0.5, -10, 0, 0], [0.6, 24, 0, 0], [1.1, 0, 0, 0]],
    chest: [[0, 0, 0, 0], [0.5, -4, 0, 0], [0.6, 6, 0, 0], [1.1, 0, 0, 0]] },
    root: [[0, 0, 0], [0.5, -0.04, 0], [0.6, 0.1, 0], [1.1, 0, 0]] } },
  galehare: { hop: GALEHARE_HOP, atk: { bones: { // (t850u) crouches, springs at her and kicks both hind legs out at the top of the leap (the hit), then lands back at its spot
    chest: [[0, 0, 0, 0], [0.15, 10, 0, 0], [0.6, -12, 0, 0], [1.0, 4, 0, 0], [1.2, 0, 0, 0]],
    'leg.L.01': [[0, 0, 0, 0], [0.15, -30, 0, 0], [0.4, -40, 0, 0], [0.6, -105, 0, 0], [0.9, -40, 0, 0], [1.2, 0, 0, 0]],
    'leg.R.01': [[0, 0, 0, 0], [0.15, -30, 0, 0], [0.4, -40, 0, 0], [0.6, -105, 0, 0], [0.9, -40, 0, 0], [1.2, 0, 0, 0]],
    'leg.L.02': [[0, 0, 0, 0], [0.15, 40, 0, 0], [0.4, 70, 0, 0], [0.6, -50, 0, 0], [0.75, -20, 0, 0], [0.9, 40, 0, 0], [1.2, 0, 0, 0]],
    'leg.L.03': [[0, 0, 0, 0], [0.4, 30, 0, 0], [0.6, -40, 0, 0], [0.9, 10, 0, 0], [1.2, 0, 0, 0]],
    'leg.R.02': [[0, 0, 0, 0], [0.15, 40, 0, 0], [0.4, 70, 0, 0], [0.6, -50, 0, 0], [0.75, -20, 0, 0], [0.9, 40, 0, 0], [1.2, 0, 0, 0]],
    'leg.R.03': [[0, 0, 0, 0], [0.4, 30, 0, 0], [0.6, -40, 0, 0], [0.9, 10, 0, 0], [1.2, 0, 0, 0]],
    'arm.L.01': [[0, 0, 0, 0], [0.4, -40, 0, 0], [0.6, -60, 0, 0], [1.2, 0, 0, 0]],
    'arm.R.01': [[0, 0, 0, 0], [0.4, -40, 0, 0], [0.6, -60, 0, 0], [1.2, 0, 0, 0]] },
    root: [[0, 0, 0], [0.15, 0, -0.05], [0.35, 0.18, 0.4], [0.6, 0.42, 0.62, -14, 0], [0.85, 0.2, 0.28], [1.05, 0.04, 0], [1.2, 0, 0]] } },
  mossglider_ray: { fly: { headY: 1.6, h: 1.6, bob: 0.06, flapHz: 0.9, easeS: 0.6, always: true }, // (t844u) flies at her head height, wings flapping, bobbing; its attack is a looping dive at her
    wings: { 'wing.L.01': { flap: [0, 0, 1, 26] }, 'wing.R.01': { flap: [0, 0, -1, 26] }, 'wing.L.02': { flap: [0, 0, 1, 22] }, 'wing.R.02': { flap: [0, 0, -1, 22] }, 'wing.L.03': { flap: [0, 0, 1, 18] }, 'wing.R.03': { flap: [0, 0, -1, 18] } },
    atk: { bones: {}, root: swoopKeys({ R: 0.85, reachM: 0.75, climbM: 0.55, diveDeg: 28, bankDeg: 24, durS: 1.2, hitAt: 0.6, inS: 0.3, outS: 0.3, stepS: 0.05 }) } },
  lantern_angler: { fly: { headY: 1.55, h: 1.45, bob: 0.07, flapHz: 0.7, easeS: 0.6, always: true }, // (t846u) swims through the air at head height - the same flight path as the ray; its attack is a lunge and bite
    wings: { 'fin.L.01': { flap: [0, 0, 1, 24] }, 'fin.R.01': { flap: [0, 0, -1, 24] }, 'fin.L.02': { flap: [0, 0, 1, 18] }, 'fin.R.02': { flap: [0, 0, -1, 18] }, 'spine.b01': { flap: [0, 1, 0, 8] }, 'spine.b02': { flap: [0, 1, 0, 14] } },
    atk: { bones: { jaw: [[0, 0, 0, 0], [0.35, 30, 0, 0], [0.55, 40, 0, 0], [0.6, 0, 0, 0], [0.9, 10, 0, 0], [1.1, 0, 0, 0]],
      'spine.f01': [[0, 0, 0, 0], [0.45, -10, 0, 0], [0.6, 12, 0, 0], [1.1, 0, 0, 0]] },
      root: [[0, 0, 0], [0.45, -0.25, 0.08, -12, 0], [0.6, 0.75, -0.08, 14, 0], [0.85, 0.3, 0, 0, 0], [1.1, 0, 0]] } },
  cinderslug: { scrunch: { strideM: 0.8, amp: 0.22 } }, // (snailnocurl, Dominic) while it crawls the body scrunches and stretches along its length, inchworm style - one cycle per strideM m travelled (creature metres), length +-amp, width / height the inverse root; a stretch, not a curl
  caldera_snail: { flinchFx: { headDeg: 0, neckDeg: 0, headShakeDeg: 0, squash: 1, backM: 0.05 }, // (snailnocurl, Dominic t955u 'folding up still, I don't want him to curl up at all') the snail NEVER tucks, curls, rolls or squashes: the shared flinch's head / neck throw-back and squash are off for it (a short back-step and the body tremble stay), and the cast below only RAISES the head and body - Art's Attack clip already leans him back and lunges forward, so nothing is added that pitches the head or front down
      atk: { bones: { 'spine.f02': [[0, 0, 0, 0], [0.4, -3, 0, 0], [0.55, -4, 0, 0], [0.6, 0, 0, 0], [1.2, 0, 0, 0]],
      head: [[0, 0, 0, 0], [0.4, -5, 0, 0], [0.55, -7, 0, 0], [0.6, 0, 0, 0], [1.2, 0, 0, 0]] },
      sq: [[0, 1], [0.55, 1.02], [0.6, 1], [1.2, 1]],
      root: [[0, 0, 0], [0.55, -0.015, 0.01], [0.6, 0.02, 0], [1.2, 0, 0]] } },
  sunspot_leopard: { gait: { strip: ['*'], bobM: 0.012, // (t845u, t848u) the walk rebuilt as a lateral-sequence big-cat walk, driven by the metres walked:
      // quad: feet land BL, FL, BR, FR a quarter cycle apart; each hip sweeps A deg either side at one steady rate through the stance (duty of the cycle), so the planted paw moves with the ground,
      // then swings forward eased, lifting liftF / liftH m (the paw folds pawF / pawH deg). Each leg is solved by two-bone IK in the side plane so the ankle holds its standing height and moves back at the ground's speed in the stance: a planted paw cannot slide. h = the half-stroke (m at size 1); one cycle = 2h / duty of ground.
      quad: { legs: { 'legH.L': 0, 'legF.L': 0.75, 'legH.R': 0.5, 'legF.R': 0.25 }, h: 0.2, duty: 0.62, liftF: 0.1, liftH: 0.09, pawF: 28, pawH: 24 },
      // the body over it (Art's whole Walk clip is replaced: strip '*'), sinusoids of the same cycle [axis x, y, z, degrees, phase deg]: a low shoulder roll (small - the front paws hang from the chest and must stay planted), the neck and head turning against it (the head stays steady), the tail swinging behind
      bones: { chest: [0, 0.3, 1, 0.7, 90], 'neck.01': [0, 1, 0.4, -1.5, 90], 'neck.02': [0, 1, 0.3, -1.5, 90], head: [0, 1, 0.2, -1, 90],
        'tail.01': [0, 1, 0, 8, 0], 'tail.02': [0, 1, 0, 11, -50], 'tail.03': [0, 1, 0, 13, -100], 'tail.04': [0, 1, 0, 15, -150] } } },
  coaldigger_badger: { walkLiftM: 0.026 },
  cinder_glyptodon: { walkLiftM: 0.029 },
  lumenjaw_croc: { walkLiftM: 0.022 },
};
const SOP28_IDS = ['popbug', 'kelpie_yearling', 'mooring_leech', 'galehare', 'coaldigger_badger', 'lantern_angler', 'sunspot_leopard', 'umbra_tarantula', 'lodestone_horse', 'goldgrain_griffin', 'sunarm_gibbon', 'ringmaw_centipede', 'stonegaze_basilisk', 'firedamp_tick', 'slatescale_pangolin', 'saptide_serpent', 'ledge_lynx', 'cinderslug', 'heartwood_kirin', 'glass_scorpion', 'mossglider_ray', 'rustjaw_hyena', 'lumenjaw_croc', 'gleamhorn_unicorn', 'obsidian_jackal', 'cinder_glyptodon', 'ember_bulette', 'caldera_snail'].filter((id) => !SOP28_OFF.includes(id)); // (arena28) by Art's roster level
// ---------------------------------------------------------------------------------------------------------------------------------------------

// (Dominic, card t573s2565 via Art: 'Monster levels shouldn't exceed what we can kill at whatever level requires iron ore') the cap = the level that unlocks
// iron ore: Mining 20 (Skills ORES.iron.unlock), the same level as the iron swords (Combat SWORD_UNLOCK.iron 20). The old placeholders 1 / 10 / 25 / 40 scaled into
// 1..CAP keeping the Mushroom at 1: L' = 1 + (L - 1) x (CAP - 1) / (40 - 1), rounded -> 1 / 5 / 13 / 20. (A Combat 20 player with iron T0 swords, no skill points,
// beats the Coal golem's current placeholder stats in ~76% of straight fights, Copper ~100%.) The rows' level fields below carry these values.
const MONSTER_LEVELS = {
  CAP: 20,          // never above the iron-ore unlock level
  FROM: { lumen_mushroom: 1, tin_golem: 10, copper_golem: 25, coal_golem: 40 }, // the t566s2518 placeholders
  LEVEL: { lumen_mushroom: 1, tin_golem: 5, copper_golem: 13, coal_golem: 20 },  // = each row's level
};
const CREATURE_DATA = { lumen_mushroom: LUMEN_MUSHROOM, tin_golem: TIN_GOLEM, copper_golem: COPPER_GOLEM, coal_golem: COAL_GOLEM, stalk_lurker: STALK_LURKER, mossmaw_toad: MOSSMAW_TOAD, skytalon_hawk: SKYTALON_HAWK, glassback_dragonfly: GLASSBACK_DRAGONFLY, pebblepuff: PEBBLEPUFF, skyfin: SKYFIN, reed_crab: REED_CRAB, cinder_wisp: CINDER_WISP, stubwing_drake: STUBWING_DRAKE, stonehide_hog: STONEHIDE_HOG,
  popbug: POPBUG, kelpie_yearling: KELPIE_YEARLING, mooring_leech: MOORING_LEECH, galehare: GALEHARE, coaldigger_badger: COALDIGGER_BADGER, lantern_angler: LANTERN_ANGLER, sunspot_leopard: SUNSPOT_LEOPARD, umbra_tarantula: UMBRA_TARANTULA, lodestone_horse: LODESTONE_HORSE, goldgrain_griffin: GOLDGRAIN_GRIFFIN, sunarm_gibbon: SUNARM_GIBBON, ringmaw_centipede: RINGMAW_CENTIPEDE, stonegaze_basilisk: STONEGAZE_BASILISK, firedamp_tick: FIREDAMP_TICK, slatescale_pangolin: SLATESCALE_PANGOLIN, saptide_serpent: SAPTIDE_SERPENT, ledge_lynx: LEDGE_LYNX, cinderslug: CINDERSLUG, heartwood_kirin: HEARTWOOD_KIRIN, glass_scorpion: GLASS_SCORPION, mossglider_ray: MOSSGLIDER_RAY, rustjaw_hyena: RUSTJAW_HYENA, lumenjaw_croc: LUMENJAW_CROC, gleamhorn_unicorn: GLEAMHORN_UNICORN, obsidian_jackal: OBSIDIAN_JACKAL, cinder_glyptodon: CINDER_GLYPTODON, ember_bulette: EMBER_BULETTE, caldera_snail: CALDERA_SNAIL };
for (const id of SOP28_OFF) delete CREATURE_DATA[id]; // (t835u) retired rows are not creatures any more
// (Dominic t911u, 3 Dec 2026) KILL XP = 4 x HP x m(L), L = the creature's level. m = 1 up to Lv 100, then 1.10 per level to Lv 120 and 1.03 per level past it (continuous):
// m(L) = 1.10^(min(L, 120) - 100) x 1.03^(max(0, L - 120)) for L > 100. Her XP and every beast's XP are this same number (a kill's C.xp). The XP curve itself (Skills.xpToReach) is unchanged.
// Every creature row's xp is set from its hp + level here; the map's wild rows (src/creatures/world_wild.js) call creatureXp() too. No creature is above Lv 35 yet, so nothing changes today.
const XP_PER_HP_CFG = { base: 4, startLv: 100, steepUntil: 120, steepGrowth: 1.10, lateGrowth: 1.03 };
const xpPerHpMult = (L) => { const K = XP_PER_HP_CFG; L = +L || 1; if (L <= K.startLv) return 1; return Math.pow(K.steepGrowth, Math.min(L, K.steepUntil) - K.startLv) * Math.pow(K.lateGrowth, Math.max(0, L - K.steepUntil)); };
const creatureXp = (hp, L) => Math.round(XP_PER_HP_CFG.base * (+hp || 0) * xpPerHpMult(L));
for (const id in CREATURE_DATA) { const C = CREATURE_DATA[id]; C.xp = creatureXp(C.hp, C.level); }
// (arena28, Dominic t834u-t854u) per-creature tweaks, as tables:
//   SOP28_WALK_X: walk faster - the row's walkSpd and its Walk clip's timeScale (clipSpeed.walk) both x this, so the feet still plant (walkSync keeps them matched);
//   SOP28_SIZE:   a bigger creature - x this on its height (the loader scales the whole model to it), body radius, attack reach and walk speed (its Walk clip stays the same
//                 cycle rate: a giant's stride is longer, not quicker), and the metre values of its attack's root move; spawns and roam are set in PLAYGROUND_COMBAT.CREATURES.
// the real footprint of each mesh at size 1, from its skinned vertices at the Idle pose (measured in the game, x 0.85 so tails / horns / wings / hair do not count whole):
// [half length m, half width m, centre z m]. The fight measures her stand-off and every reach from this capsule (src/char3d.js pgaFD), not from the round bodyR, so she stops
// just outside a long creature's body wherever she meets it (t842u: she stood inside the centipede).
const SOP28_FOOT = {
  popbug: [0.38, 0.29, 0.00],
  kelpie_yearling: [0.66, 0.34, 0.00],
  mooring_leech: [0.59, 0.13, 0.00],
  galehare: [0.25, 0.14, 0.00],
  coaldigger_badger: [0.47, 0.18, -0.00],
  lantern_angler: [0.51, 0.42, 0.01],
  sunspot_leopard: [0.71, 0.22, 0.01],
  umbra_tarantula: [0.59, 0.65, 0.00],
  lodestone_horse: [0.98, 0.34, 0.00],
  goldgrain_griffin: [0.84, 0.89, 0.01],
  sunarm_gibbon: [0.24, 0.46, 0.00],
  ringmaw_centipede: [1.02, 0.45, 0.01],
  stonegaze_basilisk: [0.76, 0.31, 0.00],
  firedamp_tick: [0.42, 0.42, -0.00],
  slatescale_pangolin: [0.55, 0.18, 0.01],
  ledge_lynx: [0.60, 0.18, -0.00],
  cinderslug: [0.67, 0.17, -0.00],
  heartwood_kirin: [0.89, 0.28, 0.01],
  glass_scorpion: [0.76, 0.54, 0.01],
  mossglider_ray: [0.68, 0.65, -0.00],
  rustjaw_hyena: [0.68, 0.21, 0.00],
  lumenjaw_croc: [1.09, 0.37, 0.01],
  gleamhorn_unicorn: [0.86, 0.30, -0.01],
  obsidian_jackal: [0.59, 0.15, 0.00],
  cinder_glyptodon: [0.93, 0.40, 0.00],
  ember_bulette: [1.02, 0.49, 0.01],
  caldera_snail: [0.64, 0.42, 0.01]
};
// (Dominic t834u / t886u) the popbug's fuse: a hit that would leave it at or below belowHp (including a killing blow) lights the fuse and keeps it alive; it pulses red - the colour lerps toward color by tint, plus a glow - at pulseHz[0] rising to pulseHz[1] over fuseS s;
// once lit, later hits cannot cancel it; it blows: a flash of blastR m (flashColor, flashS, embers), the normal death (coins, XP), and blastDmg HP to her if she is within blastR m. Arena and map share this (MobFx.fuseHit / fuseTick).
const SOP28_FUSE = { popbug: { belowHp: 4, fuseS: 5, blastR: 2.5, blastDmg: 5, pulseHz: [1.5, 9], color: [1, 0.08, 0.04], tint: 0.65, glow: 0.9, flashColor: [1, 0.5, 0.12], flashS: 0.4, embers: 16, emberSpeed: 3.2, emberS: 0.7, emberM: 0.16 } };
for (const id in SOP28_FUSE) if (CREATURE_DATA[id]) CREATURE_DATA[id].fuse = SOP28_FUSE[id];
// (Dominic t843u) the snail's fireball: it leaves the cauldron opening (launch, model frame m) at the attack's hit time (0.6 s) and flies speed m/s on an arc arcM high to her chest (aimY), homing
// on her by homing (0..1); the damage lands on IMPACT, and only if the ball ends within hitR m of her. Colour = the average of the lava texels of the snail's own texture (lava: the thresholds
// that pick them), color is only the fallback; glow brightens the core, haloK sizes the halo, trail sprites over trailS s, flashM/flashS/embers the impact flash.
const SOP28_PROJ = { caldera_snail: { atkReach: 4.5, proj: { speed: 6.5, size: 0.16, haloK: 3.2, haloA: 0.5, glow: 1.0, launch: [0, 1.12, -0.02], arcM: 0.55, aimY: 0.95, hitR: 0.9, homing: 0.7, minS: 0.35, max: 3, trail: 9, trailS: 0.3, flashM: 1.1, flashS: 0.3, embers: 8, emberSpeed: 2.4, color: [0.93, 0.4, 0.09], lava: { minR: 190, rg: 1.25, gb: 1.4, rb: 120 } } } };
for (const id in SOP28_PROJ) if (CREATURE_DATA[id]) Object.assign(CREATURE_DATA[id], SOP28_PROJ[id]);
const SOP28_WALK_X = { sunarm_gibbon: 2.75, goldgrain_griffin: 2.4, gleamhorn_unicorn: 2, coaldigger_badger: 2 };
// (t840u lynx x10, t848u leopard x7, t854u pangolin x6; t922u Dominic: the lynx 'way too big, cut his size down to half' = x5, the one number below - height, body radius, footprint, reach, walk speed, attack move, name-plate and shadow all follow it; then 'most creatures 2-6x', Dominic: the bigger beasts toward 4-6x, the small critters about 2x): the multiplier on a
// creature's height, body radius, footprint, reach, walk speed and the metre values of its attack move. Only the lynx (10), leopard (7) and pangolin (6) are exact asks.
const SOP28_SIZE = { ledge_lynx: 5, sunspot_leopard: 7, slatescale_pangolin: 6,
  lumenjaw_croc: 5, ember_bulette: 5, cinder_glyptodon: 5, stonegaze_basilisk: 4.5, ringmaw_centipede: 4, heartwood_kirin: 4, goldgrain_griffin: 4, kelpie_yearling: 4, gleamhorn_unicorn: 4, lodestone_horse: 3.5,
  umbra_tarantula: 3.5, glass_scorpion: 3.5, cinderslug: 3.5, rustjaw_hyena: 3, coaldigger_badger: 3, sunarm_gibbon: 3, mooring_leech: 3, obsidian_jackal: 2.5, caldera_snail: 2.5, mossglider_ray: 2.5,
  lantern_angler: 2.5, galehare: 2, firedamp_tick: 2, popbug: 2 };
for (const id in SOP28_FOOT) { const C = CREATURE_DATA[id]; if (C) C.foot = SOP28_FOOT[id].slice(); }
for (const id in SOP28_WALK_X) { const C = CREATURE_DATA[id]; if (!C) continue; C.walkSpd = +(C.walkSpd * SOP28_WALK_X[id]).toFixed(3); C.clipSpeed = Object.assign({}, C.clipSpeed, { walk: +(((C.clipSpeed && C.clipSpeed.walk) || 1) * SOP28_WALK_X[id]).toFixed(3) }); }
for (const id in SOP28_SIZE) { const C = CREATURE_DATA[id], k = SOP28_SIZE[id]; if (!C) continue; C.size = k; for (const f of ['height', 'bodyR', 'atkReach', 'walkSpd']) C[f] = +(C[f] * k).toFixed(3); if (C.foot) C.foot = C.foot.map((v) => +(v * k).toFixed(3)); const fx = SOP28_FX[id]; if (fx && fx.atk && fx.atk.root) for (const key of fx.atk.root) { key[1] *= k; key[2] *= k; if (key[4] != null) key[4] *= k; if (key[5] != null && key[5] === +key[5]) key[5] *= k; } if (fx && fx.walkLiftM) fx.walkLiftM *= k; if (fx && fx.fly && fx.fly.headY) fx.fly.h = +(fx.fly.headY - C.height * 0.5).toFixed(3); /* (a flyer's body CENTRE is at her head height: the model's feet are headY - half its height up) */ if (C.proj) C.proj.size *= k; if (C.fuse) { /* (the popbug's blast is sized to her, not to it) */ } }
for (const id in SOP28_PROJ) if (CREATURE_DATA[id]) CREATURE_DATA[id].atkReach = SOP28_PROJ[id].atkReach; // (a ranged reach is metres to her, not body-sized)

// ---------------------------------------------------------------------------------------------------------------------------------------------
// (Dominic t580u in Art's chat; t736u: "Mosby and Theus will be replaced by these completely and reinstalled with the same motions and noises as before. This
// includes the walkable and mineable features of Mosby") Art's i23d builds of the two big NPCs ARE their bodies now - the old procedural tortoise and the baked
// ape (assets/forge_ape.bin) are gone. Not combat creatures: they are NOT in CREATURE_DATA (no fights, levels or drops); src/creatures/npc_models.js registers
// them with Creatures.def and builds them with the same loader / chalk toon / ink as the golems. Both GLBs are built at 1/10 of their in-game size (Art's
// README): scaleM 10 = in-game metres per GLB metre. Mosby's numbers (walk top, ore, feet) are in MOSBY_RIG, Theus' (tools, clips per loop phase) in THEUS_RIG.
const NPC_MODELS = {
  mosby_giant: {
    id: 'mosby_giant', name: 'Mosby',
    model: 'assets/models/creatures/mosby_i23d.glb', // Art's mosby_openeyes_noblink.glb (production/mosby_openeyes_v1/rig, md5 ef4506376119228a95ac19d340562436), slimmed the usual way (1024 JPEG albedo, unused attrs dropped, _HD_GLOW kept as a scalar); 58,130 tris, 24-bone full leg rig, Idle / Walk / Talk only (no Blink clip, no blink shape keys), ~2.5 MB
    nativeH: 6.486,   // metres tall in the GLB (its bounds: 7.63 wide, 11.04 long) -> 64.9 m tall, 76 m wide, 110 m long in game
    scaleM: 10,       // (Art's README: 1/10 scale) in-game metres per GLB metre. The small house-carrying tortoise is the same GLB at 1/10 of this (MOSBY_RIG.smallK)
    shade: 'hdToon',  // Art's chalk toon + ink outline, look from the material extras (albedo map, rim mask; no emissive map)
    crackGlow: true, glowColor: [0.32, 0.86, 1.0], glowGain: 1.6, // _HD_GLOW (Lumen crown, 111 verts) on the golems' glow path; the GLB's own hd_glow is black, so the Lumen teal is set here
    rigFix: (geo, skel) => (typeof Mosby !== 'undefined' && Mosby.rigFix ? Mosby.rigFix(geo, skel) : 0), // (mosby-legs-rigid) rigid leg skin, MOSBY_RIG.rigidLegs
    clips: { idle: 'Idle', walk: 'Walk', talk: 'Talk' }, // Idle 3.03 s, Walk 2.03 s, Talk 2.03 s; no Blink (Dominic: drop the blink hook; eyes stay open)
  },
  theus: {
    id: 'theus', name: 'Theus',
    model: 'assets/models/creatures/theus_v3_rigged.glb', // Art's four-arm Fal T-pose v3 (production/theus_sop_v3/rig, 27 bones incl. clav.U/L.L/R, corr_shoulder_raise; copied unchanged)
    nativeH: 9.803,   // metres tall in the GLB (bind bounds y 0..9.8027, same as the retired i23d file) -> 98 m in game
    scaleM: 10,       // (Art's README: 1/10 scale) in-game metres per GLB metre
    shade: 'hdToon',
    useMap: true,     // v3 ships a base-colour map and no hd_usemap extras / COLOR_0; use the albedo
    clips: { idle: 'Idle', walk: 'Walk', talk: 'Talk', strike: 'Strike' }, // Idle 3.03, Walk 1.37, Talk 2.03, Strike 1.33 s, hit at 0.60 s
    rigFix: (geo, skel) => (typeof FORGE !== 'undefined' && FORGE.rigFix ? FORGE.rigFix(geo, skel) : 0), // (t1272u / t1274u) his rig repairs (THEUS_RIG.rigFix): the hammer arm's joints and the chin's weights
  },
  // (t740u) the Mole pet (src/pet_mole.js). (Dominic-approved rig_v2, 26 Nov) Art's arms-out mole, production/arms_out_v1/mole/rig_v2 mole_pet_i23d_slim.glb copied unchanged:
  // 15,998 tris, the same 7 bones, the shoulder pivot moved into the shoulder joint and the arms re-weighted (forearm + paw all on arm.L / arm.R), clips Idle / Walk / Deposit
  // Already game size (1.00 scale, feet on y 0): NOT x10. The ore in its satchel is part of the mesh (no separate ore piece).
  mole_pet: {
    id: 'mole_pet', name: 'Mole',
    model: 'assets/models/creatures/mole_pet_i23d.glb',
    nativeH: 0.78, scaleM: 1, // 0.78 m tall (the old procedural mole's H), footprint about 0.83 x 0.44 m (arms out; was 0.58 x 0.44)
    shade: 'hdToon',          // the material's hd_* extras; its _HD_GLOW is all 0 (no rim glow)
    // (t772u, Dominic: 'the mole's head is moving but its chin / mouth is not') the head / body split is a flat cut at y 0.50: the chin and mouth below it
    // (the front of the face) ease onto the head from y 0.40 to 0.49
    reweight: [{ to: 'head', from: ['body'], box: [-0.2, 0.38, 0.02, 0.2, 0.52, 0.25], axis: 1, ramp: [0.40, 0.49] }],
    clips: { idle: 'Idle', walk: 'Walk', deposit: 'Deposit' }, // Idle 2.033 s loop, Walk 1.033 s loop (waddle), Deposit 1.333 s (30 fps)
    handoffS: 1.3,  // Deposit: hop lands 0.5 s, bow into the satchel from 0.7 s, the ore changes hands at 1.3 s (deliver() / pickUp())
    walkStride: 0.07, // (t741u measured off the clip; rig_v2 re-measured 0.070 / 0.074 m, was 0.08) metres its paws sweep per Walk cycle: the clip plays at speed x 1.033 / walkStride, up to walkTsMax
    walkTsMax: 3,     // fastest Walk playback (3 waddles a second; the legs paddle at this rate while it hops)
    hop: { v0: 0.3, len: 0.6, hzMax: 4.5, h: 0.11, hMaxK: 1.8, contact: 0.16, vRef: 3.4, lean: 0.12 }, // (t741u) above v0 m/s it bounds: hops of len m (longer past hzMax a second), h m high (x up to hMaxK for the long catch-up hops), paws down for the contact share of each (x vRef / speed above its 3.4 m/s trot), leaning lean rad forward
    walkMin: 0.25,    // m/s below which it stands (Idle)
    // (Dominic, 26 Nov: arms to the sides while resting) Idle / rest only: arm.L turns -deg and arm.R +deg about the body's forward axis (axis, body frame), eased
    // over blendS s in and out. 15 deg is as far down as the arms go before the paws touch the belly (measured over the Idle clip: the paws clear the body by
    // 0.9 cm at their closest at 15 deg and sink into it from about 20 deg); the paw tips go from about 65 deg off vertical to about 50 deg
    armsRest: { deg: 15, axis: [0, 0, 1], blendS: 0.3 },
  },
};
for (const k in NPC_MODELS) NPC_MODELS[k].height = NPC_MODELS[k].nativeH * NPC_MODELS[k].scaleM; // in-game metres tall (Creatures.make scales the model to it)

// (t740u) the player, rebuilt on Art's GLBs (src/char3d.js): the male / female bodies are Art's (old bodies deleted); the old rig's motions drive Art's bones
// (same names, rest rotations all identity), so walk / run / mine / attack / sword swings / ride / ledge / fidgets are the ones we had. Art's Walk and Run
// clips take the legs and hips while she moves (phase-locked to the gait, at Art's stride so the planted foot stays put). Lengths are metres in Art's model
// frame (feet on y 0, +z forward, x her left). The slim files use EXT_texture_webp + KHR_mesh_quantization (read by src/creatures/creatures.js).
const PLAYER_MODELS = {
  m: {
    id: 'player_m', name: 'Player (male)',
    model: 'assets/models/player/player_male_v5.glb', // (t-male-v5) Fal's player_male_v5 (approved by Dominic), rigged onto the i23d male's skeleton: same 19 bones, rest pose and clips
    height: 1.52, keepOrigin: true, uv: true, // already game size (top 1.520 m, feet at y 0): NOT x10; no recentring (the pose code drives the bones in place)
    clips: { idle: 'Idle', walk: 'Walk', run: 'Run', mine: 'Mine', attack: 'Attack' }, // Idle 2.4, Walk 1.0, Run 0.66, Mine 1.2 (pick lands 0.636), Attack 0.9 (hit 0.423)
    hipZ: 0.0726,   // Art's hips sit this far forward of the origin: the model is set back by it so her hips are over the rig root, like the old body's
    legK: 0.688,    // Art's leg (thigh joint to ankle 0.485 m) / the old rig's (LT + LS 0.705): the old hips' bob / squat is scaled by it
    gait: { walk: { S: 1.26, ph0: 0.075 }, run: { S: 2.30, ph0: 0.442 } }, // S: metres per gait cycle of Art's clip (planted-foot speed x duration); ph0: clip phase where the left foot plants (the old gait's phase 0)
    grip: [0.024, -0.075, 0.044], gripMirrorX: true, // hand-local offset from the old palm point (0, -0.045, -0.031) to the middle of the closed mitten (past its cuff): tools sit in the fist.
                    // (t-male-v5) Fal's mittens sit 2.2 / 2.6 cm toward the body off the hand bones: x is mirrored for the left hand
    pack: { W: 0.40, H: 0.40, D: 0.19, y0: 0.04, zb: -0.30 }, // the backpack in the chest frame (width, height, depth, centre height, back face): the Tether coil, winch and lantern hang on it. (t-male-v5) re-measured off Fal's
                    // rigid pack: x -0.198..0.195, y -0.161..0.238, back face -0.302
    backZ: -0.325,  // (t741u; t-male-v5 unchanged: Fal's pack back face is at -0.302) chest-frame z of the sheaths and the stowed pick's back slot: on the back face of his pack (part of the mesh: nothing fits between)
    headTop: 1.520,  // top of the model (hair / helmet), metres
    toolK: 0.86,     // (t772u, Dominic: 'the pickaxes need to be adjusted down to the new size of the characters') the pickaxe's scale on him (his 1.52 m vs the old rig's ~1.77 m)
    // (t772u, Dominic: 'the known character arm and leg issues') his skin blends elbow, wrist and knee over up to 16 / 21 / 13 cm (forearm 0.25 m): the arm bends
    // like rubber. A vertex shared by the two bones more than keepR from the joint goes wholly to the one it leans to (the joint keeps a 6 cm blend)
    reweight: [
      { snap: ['upperArmL', 'forearmL'], at: 'forearmL', keepR: 0.06, box: [-9, -9, -9, 9, 9, 9] }, { snap: ['upperArmR', 'forearmR'], at: 'forearmR', keepR: 0.06, box: [-9, -9, -9, 9, 9, 9] },
      { snap: ['forearmL', 'handL'], at: 'handL', keepR: 0.06, box: [-9, -9, -9, 9, 9, 9] }, { snap: ['forearmR', 'handR'], at: 'handR', keepR: 0.06, box: [-9, -9, -9, 9, 9, 9] },
      { snap: ['thighL', 'shinL'], at: 'shinL', keepR: 0.06, box: [-9, -9, -9, 9, 9, 9] }, { snap: ['thighR', 'shinR'], at: 'shinR', keepR: 0.06, box: [-9, -9, -9, 9, 9, 9] },
      { snap: ['shinL', 'footL'], at: 'footL', keepR: 0.07, box: [-9, -9, -9, 9, 9, 9] }, { snap: ['shinR', 'footR'], at: 'footR', keepR: 0.07, box: [-9, -9, -9, 9, 9, 9] },
    ],
    armOutDeg: 8,    // (t767u) his hanging arms eased this far out from the old rig's straight-down rest, toward his bind (23 deg) and Art's Idle; 0 once an arm is lifted 60 deg
    reachM: 0.06,    // (t741u) how far a shoulder may give toward a hand target past Art's arm reach (the arms are solved onto the old rig's palm points)
    footDH: 0.25,    // (t741u) most a foot is lifted / lowered onto sloped ground (and the hips drop for the downhill foot)
  },
  f: {
    id: 'player_f', name: 'Player (female)',
    // (t784u, Dominic via Art: 'replace the girl ... ensure that the character keeps its form just as you have it now'; final file 'Good as is, send it to dev')
    // Art's remeshed female v9, re-keyed Mine / Attack (sop_rerun/fal_female_v9/remesh_test/rigged/player_female_v9_remesh_rigged_rekey2.glb, md5
    // c1c8a0ccda650381454d070e68c2fe60), copied byte for byte: 26 bones (the 19 + braid1-5 + sleeve.L/R), Idle / Walk / Run / Mine / Attack, 1.47 m, feet on y 0,
    // two materials (body_material: albedo + normal map, double-sided; player_female: the lantern). asIs: drawn exactly as the file is - mesh, skin, bone lengths
    // and materials untouched (no reweighting, bone clamps or MobFx); her bones are posed by Art's clips or, per `motion` below, her previous motion-rig motions
    // (bone turns only); see artPoseAsIs in src/char3d.js
    // (t807u, Dominic via Art) rekey3_pruned (md5 de0b2fb8245ab514fd9abb14f34fddb1; Art's seam-fixed GLB of 30 Nov 2026 (see CREDITS.md) with only its 1.71 MB of unreferenced buffer views 0-5 dropped - every accessor and image byte-identical): the same file with only her seam / weights changed - a hidden strip under each shorts hem
    // (+32 verts 30080-30111 appended after the old 30080, +70 tris, mixed thigh / hips / spine), the upper thigh blended over y 0.45-0.498 (leg-tube top rims no longer 100% thigh),
    // duplicate armpit / neck verts averaged; rest pose, bones, inverse binds, the 5 clips, UVs, normals and textures byte-identical to rekey2 (which stays in the repo unchanged)
    // (t829u, Art 1 Dec 2026) rekey4_fingers (md5 272d07a9d428a4d76598a3a1d4b23f4f): the same body as rekey3_pruned (mesh POSITION/NORMAL/UV/indices, textures,
    // original 26 bones, IBM, rest TRS and 5 clips byte-identical; skinned rest/anim differ by at most 1.57e-7 m) plus 30 finger bones,
    // {thumb,index,middle,ring,pinky}{Proximal,Middle,Distal}{L,R}, chained hand > Proximal > Middle > Distal. Only the old hand-bone weight share moved onto them.
    // Local +Y along the finger, +Z toward the palm; a positive local +X rotation curls toward the palm. rekey3_pruned stays in the repo unchanged.
    model: 'assets/models/player/player_female_v9_rekey4_fingers.glb',
    height: 1.47, keepOrigin: true, uv: true, asIs: true, // already game size (top 1.470 m, feet at y 0): no scale of her own (the map's EXK applies to both players)
    clips: { idle: 'Idle', walk: 'Walk', run: 'Run', mine: 'Mine', attack: 'Attack' }, // Idle 2.4, Walk 1.0, Run 0.66, Mine 1.2 (Art kept the original swing timing: the pick lands at the game's 0.52), Attack 0.9 s
    hipZ: 0.0014,   // her hips sit 1.4 mm forward of the origin (the whole body is set back by it)
    legK: 0.603,    // (only for motions her clips do not cover - climbing, the Tether, swords, riding: the old rig's hip bob scaled to her leg)
    gait: { walk: { S: 1.04, ph0: 0.075 }, run: { S: 1.92, ph0: 0.442 } }, // S: metres per cycle of her Walk / Run clip; ph0: clip phase where the left foot plants
    grip: [-0.022, -0.029, 0.043], gripMirrorX: true, // (the old rig's palm offset - unused while asIs)
    // (t788u, Dominic: 'you'll have to adjust her grip for tools and swords for it to be correct') every held item in her fist, in her hand bone's own frame -
    // her bones are not touched. Measured off the file's hand mesh (hand verts in bind space): her fingers hang along `fingers` and curl round a channel between
    // the fingers and the thumb whose axis runs across the fist (`thumb`: toward the thumb side) through `at`. An item's handle (its +y, shaft / blade / handle
    // toward the head) lies along that channel coming out on the thumb side, its +x (pick point, sword edge, hammer face, ice-tool pick) along her fingers - the
    // way a fist holds a hammer. items: per-item grip point on the item's own +y axis (item units, before its scale) and a roll about the handle (deg).
    // Offline check (hd-notes/t788/gripcheck.py, her 5 clips skinned): handles touch the fingers by <= 7 mm (closed fist), nothing reaches her forearm or body.
    handGrip: { R: { fingers: [-0.30, -0.95, 0.05], thumb: [0, 0.05, 1], at: [-0.012, -0.092, -0.012] }, L: { fingers: [0.31, -0.94, 0.13], thumb: [0, 0.13, 0.94], at: [0.012, -0.094, -0.012] },
      items: { pick: { y: -0.06, roll: 0, dAt: { R: [0.0041, -0.0042, -0.0153], L: [-0.0072, -0.0062, -0.0174] }, tilt: { R: [7.9, -7.6], L: [7.0, -11.8] } } /* (t789u) her right fist on the grip wrap; the left one lower, pickHold.L; (pickgrip) the shaft runs through her fist where the steel sword's hilt does (its fitted at / tilt, 27 mm shaft diameter x toolK) so the same finger curl (fingerGrip.pick) closes round it without a finger into it; was t817u's dAt R [0.002, 0, -0.008], no left offset: the shaft lay across the palm roots with her fingers straight */, climb: { y: 0, roll: 0 }, rod: { y: 0, roll: 0, dAt: { R: [-0.0040, 0.0280, 0.0020], L: [-0.0110, 0.0280, 0.0020] }, tilt: { R: [6.9, -6.6], L: [0.0, -14.8] } } /* (fishing rods v2, Dominic: 'her hand needs to actually wrap around the rod handle') the rod's grip wrap runs through her fist where the Lumen hilt's fitted grip puts it (hilt.fit.lumen), the grip's middle in the palm; (v6, Dominic: 'much smaller in hand') the wrap is ROD_CFG.R_GRIP (25 mm on the rod, inside her closed fist), dAt moved in along the hilt's push line from v4's 35.5 mm fit, and the rod is two-handed (char3d rodTwo: this is her right fist; her left one sits lower, toward the butt) */, sword: { y: -0.03, roll: 0, dAt: { R: [-0.0014, 0.0043, -0.0208], L: [0.0038, 0.0028, -0.0174] }, tilt: { R: [-1.1, -12.6], L: [0, -11.8] }, hilt: { fit: {stick: { R: { at: [0.0128, -0.005, -0.0125], tilt: [8.9, -12.6] }, L: { at: [-0.0051, -0.0063, -0.0142], tilt: [9.0, -11.8]} }, bronze: { R: { at: [0.0023, -0.006, -0.0171], tilt: [5.9, -3.6] }, L: { at: [-0.0092, -0.0093, -0.0233], tilt: [2.0, -17.8]} }, iron: { R: { at: [0.0023, -0.0065, -0.0176], tilt: [5.9, -2.6] }, L: { at: [-0.0092, -0.0108, -0.0238], tilt: [2.0, -18.8]} }, steel: { R: { at: [0.0041, -0.0042, -0.0153], tilt: [7.9, -7.6] }, L: { at: [-0.0072, -0.0062, -0.0174], tilt: [7.0, -11.8]} }, gold: { R: { at: [0.0043, -0.01, -0.0101], tilt: [4.9, -5.6] }, L: { at: [-0.0032, -0.0128, -0.0203], tilt: [4.0, -19.8]} }, mithril: { R: { at: [0.0056, -0.0057, -0.0119], tilt: [6.9, -12.6] }, L: { at: [-0.0043, -0.0042, -0.017], tilt: [7.0, -11.8]} }, rune: { R: { at: [0.0036, 0.0008, -0.0099], tilt: [8.9, -13.6] }, L: { at: [-0.0048, 0.0013, -0.008], tilt: [9.0, -11.8]} }, lumen: { R: { at: [0.0039, -0.0094, -0.0199], tilt: [6.9, -6.6] }, L: { at: [-0.0098, -0.0129, -0.0159], tilt: [0.0, -14.8]} }, onyx: { R: { at: [-0.0026, -0.0131, -0.0128], tilt: [1.9, -4.6] }, L: { at: [-0.0047, -0.0119, -0.0227], tilt: [5.0, -21.8]}}} /* (t852u, Dominic: 'her grip on the swords is making her fingers go through the sword hilt') per grade and hand, fitted offline on her skinned fingers (hd-notes/legs/grip_fit.py): at = where the hilt runs through her fist (replaces dAt + push), tilt = its line; with close below, no finger face > 0.4 mm into the hilt and index-pinky touching it */, ref: 0.013, k: 1.1, push: { R: [0.491, -0.87, 0.051], L: [-0.343, -0.93, 0.136] }, r: { stick: 0.018, bronze: 0.017, iron: 0.017, steel: 0.013, gold: 0.017, mithril: 0.012, rune: 0.012, lumen: 0.02, onyx: 0.021 } } /* (t829u, Dominic: 'swords inside her hands instead of actually bending her fingers around them') her file has no finger bones (26 joints: handL / handR are rigid, the glove's fingers are modelled nearly straight) and no morphs, so nothing can bend them; t817u's dAt / tilt had sunk the hilt 14-20 mm INSIDE her hand (its 'surface 0-5 mm on 11/12 sides' was the inside of the glove). Now the hilt lies against her palm in the corner under her finger roots, outside the glove: hand surface within 2.5 mm of the hilt on 3 of 12 sides (palm + finger roots), nothing of the hilt inside her hand, the blade's idle tilt as before t817u (tip level / a little up). hilt: each grade's grip radius (hand-bone metres, measured off the built swords) - a thicker grip than ref slides out of the palm corner along push (hand frame) by k x the extra radius, so no grade sinks into her palm. hd-notes/grip (fit.py / refine3.py / handgeo.py) */ }, hammer: { y: 0, roll: 0 } }, tol: { at: 0.01, deg: 3 } },
    // (t789u, Dominic: 'the same stance we had before where she is grabbing the pickaxe with both hands staggered') two-handed pickaxe hold: left fist at L
    // (pick units, the right one at handGrip.items.pick.y), ready hold at idle / walking (character space: left grip point, shaft pitch from up toward +z,
    // lean to her right, deg), reach = the share of each arm's length the pick may sit at (Mine: it slides in from where Art's clip puts it only this far),
    // elbow poles off the clip's elbows (her frame, m). Fitted offline (hd-notes/t788/twohand.py, th_tune.py): Mine slide <= 9 cm, shaft >= 12 mm off her body at idle
    // (t829u, Dominic: 'bending her fingers around them to hold them'; Art's rekey4_fingers rig) a data-table grip pose, applied whenever a sword is in that
    // hand (idle, walk, run and swing) and blended back to rest when the hand is empty. Units: degrees about the finger bone's local axes, [x, y, z] per joint
    // (Proximal, Middle, Distal); +x curls toward the palm. Unarmed hands stay at the file's rest (no curl). fade: blend time (s). Art's caveats: the glove
    // fingers are low-poly (a full fist looks blocky) and a slit opens near the left index tip in a full fist, so these curls stay short of a tight fist;
    // the thumb tip follows only ~74% of a thumb curl, so the thumb uses a little more than the four fingers.
    fingerGrip: { fade: 0.16,
      // (pickgrip) the pickaxe in a fist (char3d pickHandW): the sword's curl angles below, each finger closed this far (x the table; steel-hilt fit, her skin 1.8-4 mm off the shaft, none inside) - right hand with the ready carry and the Mine swing, left with the two-hand hold
      pick: { close: { R: [1.0, 0.3, 0.58, 0.51, 0.4], L: [1.0, 0.65, 0.75, 0.6, 1.1] } },
      rod: { close: { R: [1.15, 1.45, 1.45, 1.4, 1.35], L: [1.1, 1.4, 1.4, 1.35, 1.3] } }, // (rod-grip) tighter wrap so the slim grip sits inside the curled fingers; left a little short of the right so it can also close on the crank handle (ROD_CFG.R_GRIP) so the fingers wrap it; // (fishing rods v2) her fist closed round the rod's grip wrap: the sword's curl angles x the Lumen hilt's closure (re-fitted for the 24 mm grip wrap: per-finger scan of the skinned fingers' distance to the wrap)
      sword: {
        close: {stick: {R: [1.0, 0.3, 0.8, 0.71, 0.545], L: [1.0, 0.41, 0.54, 0.6, 0.365]}, bronze: {R: [1.0, 0.0, 0.4, 0.39, 0.28], L: [1.0, 0.075, 0.66, 0.56, 0.42]}, iron: {R: [1.0, 0.035, 0.39, 0.37, 0.26], L: [1.0, 0.2, 0.57, 0.55, 0.42]}, steel: {R: [1.0, 0.3, 0.58, 0.51, 0.4], L: [1.0, 0.65, 0.75, 0.6, 1.1]}, gold: {R: [1.0, 0.29, 0.41, 0.4, 0.31], L: [1.0, 0.29, 0.43, 0.38, 0.3]}, mithril: {R: [1.0, 0.48, 0.65, 0.57, 0.455], L: [1.0, 0.44, 0.71, 0.56, 0.425]}, rune: {R: [1.0, 0.29, 0.58, 0.59, 0.505], L: [1.0, 0.365, 0.77, 0.65, 0.56]}, lumen: {R: [1.0, 0.15, 0.32, 0.32, 0.2], L: [1.0, 0.12, 0.55, 0.47, 0.375]}, onyx: {R: [1.0, 0.0, 0.0, 0.0, 0.0], L: [1.0, 0.0, 0.38, 0.36, 0.22]}}, // (t852u) per grade: each finger's closure x the table below [thumb, index, middle, ring, pinky] - curled until it touches that grade's hilt, never into it (hd-notes/legs/grip_fit.py)
        R: { thumb: [[40, 10, 6], [44, 0, 0], [36, 0, 0]], index: [[38, 0, 0], [40, 0, 0], [14, 0, 0]], middle: [[44, 0, 0], [42, 0, 0], [18, 0, 0]], ring: [[46, 0, 0], [42, 0, 0], [18, 0, 0]], pinky: [[48, 0, 0], [42, 0, 0], [18, 0, 0]] },
        L: { thumb: [[40, -10, -6], [44, 0, 0], [36, 0, 0]], index: [[34, 0, 0], [34, 0, 0], [10, 0, 0]], middle: [[42, 0, 0], [40, 0, 0], [16, 0, 0]], ring: [[44, 0, 0], [42, 0, 0], [16, 0, 0]], pinky: [[46, 0, 0], [42, 0, 0], [16, 0, 0]] } } },
    pickHold: { L: -0.25, ready: { at: [0.0, 0.90, 0.20], pitch: 20, lean: -25 }, reach: 0.97, mine: [[0, -0.05, -0.28, 0.2, 70, 0, 0.1, 1], [0.14, -0.15, -0.1, 0.19, 20, -0.4, 0.2, 1], [0.4, -0.22, 0.03, 0.04, -40, -0.5, 0.25, 1], [0.47, -0.09, 0, 0.24, 45, -0.12, 0.12, 0], [0.52, -0.04, -0.27, 0.22, 118, 0, 0.04, 2], [0.565, -0.04, -0.25, 0.23, 110, 0, 0.04, 1], [0.66, -0.04, -0.27, 0.22, 116, 0, 0.04, 1], [0.82, -0.05, -0.27, 0.22, 95, 0, 0.06, 1], [1, -0.05, -0.28, 0.2, 70, 0, 0.1, 1]] /* (t817u) her Mine swing at arm's length (char3d mineArt): [u, left fist x, y, z from mid-shoulders (m), shaft pitch, side lean, right fist up the shaft, ease] */, ease: 0.25, poleR: [-0.05, -0.05, -0.05], poleL: [0.05, -0.08, -0.05], tol: { at: 0.012, deg: 6 } },
    // (t794u-t797u, Dominic: attacks 'completely gone', run legs 'straight and swinging', run arms 'lower like her resting position ... like her previous run
    // style', 'not even swinging the pickaxe like she was before'; t796u: nothing about her body changes) where each of her motions comes from: 'rig' = her
    // previous motions, as before 762af8b - the motion rig's run / walk (her Walk / Run clip on the legs and hips, the rig's hip bob x legK, its body lean and low
    // arm swing), its Mine swing (both fists then on the pick: pickHold) and its four sword swings (slash / backhand / rising / lunge, full body) - put on her
    // bones as turns only (char3d rigBlend); 'clip' = Art's clip in the file (rekey2's re-keyed Mine / Attack swing the arms 62-84 / 52-92 deg against the old
    // clips' 14-130 / 17-150). Idle stays Art's Idle (and the sword idle stance). armOutDeg: the rig's hanging arms eased out like her Idle (as the old v9 row had)
    // (t800u, Dominic: 'You did not fix the run ... her hands are folding when they move forward ... leaning forward too much ... legs are not bending') run: 'proc' =
    // her run authored here on her own bones (char3d runProc; turns only, plus the hips' height as her clips move it), phase-locked to the distance she covers
    // (gait.run.S per cycle) so a planted foot never slides. Angles in degrees (flex forward / up is +), lengths in metres of her body. Per foot, its cycle u
    // (0 = that foot lands; R lands at ph0, L half a cycle later): stance on u < 2 * reach / gait.run.S (the stance foot under her hip from +reach to -reach,
    // flat, then rolling onto the ball: stancePitch, toe-down about ball m ahead of the ankle), the hips at the height that bends the stance knee to stanceKnee,
    // a flight phase between stances (the hips rising flightRise over the straight line); swing keys [s 0..1 from toe-off to landing, hip flex, knee flex,
    // foot pitch], the toe-off and landing ends taken from the stance pose. Trunk: lean (hips to neck) split spine / chest, the head brought back level, the
    // pelvis turning with the stride and the chest against it. Arms: Art's Idle arms (wrists exactly as hers) swung at the shoulder (swing deg, back at that
    // side's landing + lag), the elbow bent elbow deg (+ elbowA x the swing, more forward), drawn in toward the body adduct deg and the forearm in inward deg
    // (t802u, Dominic: 'Use the Quaternius sprint') runClip: her run's trunk / arms and her leg numbers from Quaternius UAL1 Sprint_Loop (CC0) baked onto her bones (char3d runClipLoad); runCycle below is the fallback until it loads
    motion: { run: 'proc', runClip: 'assets/anim/f_run_ual.json', mine: 'rig', attack: 'rig', armOutDeg: 12, runArmLow: 0.7,
      // (t801u) stancePitch eased through flat; ball 0.19: her toe tip off the ankle (her skinned toes dipped 2.6 cm into the ground rolling over 0.13)
      runCycle: { ph0: 0.0, reach: 0.18, stanceKnee: [[0, 21], [0.45, 40], [1, 26]], stancePitch: [[0, 6], [0.12, 1.5], [0.2, 0.5], [0.45, 0], [0.7, -9], [1, -26]], ball: 0.19, heel: 0.059, ankleH: 0.087, liftE: 3,
        // (t801u) the swing foot's path [s, z off her hips m, ankle height m, ankle angle on the shin deg (0 = her bind angle, + toes up)]: fitted offline (hd-notes/t801/opt3.py)
        // for the smoothest knee / hip / ankle turns with her toes >= 16 mm clear mid-swing and the knee folding to 104 deg; footIn: her feet land 3 cm in from under her hip joints
        swingFoot: [[0.12, -0.276, 0.232, 12.2], [0.36, -0.175, 0.26, 14.7], [0.6, 0.032, 0.188, 4.0], [0.8, 0.188, 0.123, -19.9], [0.92, 0.232, 0.117, -19.6]], flightRise: 0.012, footIn: 0.03,
        lean: 9, leanSpine: 0.55, pelvisYaw: 7, chestYaw: 9, pelvisRoll: 2.5, headLevel: 0.85,
        // (t801u, Dominic: 'a more natural swing') arms: shoulders a sinusoid swing0 +- swing deg opposite the legs, the elbow elbow +- elbowA deg on its own phase elbowLag behind
        // (more bent forward), the upper arm adduct +- adductA deg (in toward her midline swinging forward)
        arm: { swing0: 3, swing: 30, lag: 0.04, elbow: 85, elbowA: 7, elbowLag: 0.03, adduct: 14, adductA: 4, inward: 14 },
        // (t825u) fallback trunk if the sprint clip has not loaded: same idea as assets/anim/f_run_ual.json cycle.trunk
        trunk: { chestPitch: 8, leanK0: 0.72, counter: 0.65, roll: 3, pelvisRoll: 3.5, headPitch: 3.5, headFollow: 0.28, headLag: 0.07, headRoll: 0.18, bob: 1.2, bobPh: 0, clav: 3, spineShare: 0.5, neckShare: 0.62, sway: 0.012, swayPh: 0.08, flightFill: 1, flightBoost: 0.012, bobY: 0.004 } },
      // (t800u, Dominic: 'holding the pickaxe as if she's hugging it the way her hands curl around the shaft') a hand on a shaft keeps her wrist as her Idle has it
      // (hand turn = her bind turn on the forearm): the hand and forearm turn round the shaft until the elbow is where her upper arm reaches (char3d shaftArm),
      // the upper arm's twist so the elbow bends as a hinge; elbowPref: which way the elbow points from the shoulder when two turns fit (character space, R hand)
      shaftHold: { elbowPref: [-0.45, -1, -0.25], keep: 40, foreMax: 90 },
      // (pickgrip, Dominic: 'The character is holding the pickaxe upside down and her arm is tucked in way too much'; t817u had her fist just under the head, the head
      // hanging in front of her chest and the long handle up behind her shoulder - the pick upside down, her elbow tucked into her side) running, walking and standing with the
      // pickaxe in hand: her right fist on the grip wrap (gy, pick units: handGrip.items.pick.y), the shaft butt -> head along dir (her chest's frame: up, forward and a little to her
      // right, so the head is up and out in front with its pick point forward and down, the way the Mine swing holds it), the fist `at` off her right shoulder joint (chest frame, m:
      // out to her right, down, forward) - the arm hangs out from her side at a relaxed reach; wrist: her wrist turned this much (deg about the hand's x, y, z) on her bind turn, a hand
      // on a leaning shaft is never dead straight; roll: the head's pick point forward / down; uaTw: her forearm takes the fist's roll round the shaft (char3d shaftArm)
      carry: { at: [0.0349, -0.0297, 0.2654], dir: [-0.2301, 0.309, -0.9228], wrist: [-60, 50, 50], gy: -0.2, roll: 0, uaTw: 5, dAt: [0.003, 0, 0] /* (pickshoulder, t944u Dominic: 'resting on her shoulder and actually look over where her hand and arm is to where it makes sense'; t959u: 'you need her elbow to come out more. Her arm is getting squished when held at that angle') the shaft over her right shoulder: butt -> head 18 deg up and back (14 deg out), resting on the shoulder top (her sleeve 0-11 mm under it, pressed at most ~2.5 mm at the run's bounce), the head behind her shoulder below helmet height with its pick point down; her fist on the handle 11 cm above the butt, 27 cm in front of the shoulder joint, her elbow out to her side (upper arm ~56 deg out, ~44 forward; elbow ~86 deg, was ~59 tucked in against her side), the wrist turned [-60, 50, 50] deg on her bind turn so the arm needs no other bend, the shaft nudged 3 mm across her fist (dAt, hand-local) so her pinky tip stays out of it (hd-notes/pickelbow sweeps); was t944u's at [0.0036, -0.0473, 0.2122] / dir [-0.1504, 0.5, -0.8529] / wrist [-40, 15, 10] / gy -0.15 */ } },
    pack: { W: 0.34, H: 0.38, D: 0.13, y0: 0.0, zb: -0.222 }, // her backpack in the chest frame (Tether coil, winch and lantern hang on it); (t790u) re-measured from rekey2.glb's skinned pack verts (braid excluded): x -0.17..0.17, y -0.19..0.19, back face z -0.222 (her braid lies on it to -0.228, so the sheaths' backZ -0.25 clears both)
    backZ: -0.25,   // sheaths / stowed pick's back slot on the back of her pack
    sheath: { z: -0.205, rx: 0.3 }, // (t790u) her sheaths: mouth z and back-lean (rad) fitted offline to her pack + braid surface (hd-notes/t788/sheath_fit.py): >= 6.7 mm clear along 0.55 m, mouths <= 4.5 cm off the pack's rounded top
    headTop: 1.470,
    toolK: 0.82,    // (t772u) the pickaxe's scale on her (1.47 m vs the old rig's ~1.79 m with hat)
    reachM: 0.08,
    footDH: 0.25,
  },
};

// (t736u) Mosby, rebuilt on Art's GLB (src/mosby.js): everything he does is read off the model. Lengths are giant metres in the GLB's own frame (feet on y 0,
// nose +z, x his left) unless they say otherwise; the small tortoise is the same model at smallK. His body units (Mosby.B: the ride / veins frame) are
// bodyM giant metres each (B.K 1.15 x GK 10), so the numbers below / 11.5 are body units.
const MOSBY_RIG = {
  model: 'mosby_giant', bodyM: 11.5, smallK: 0.1,
  bones: { shell: 'body', head: 'head', feet: ['lf.toes.L', 'lf.toes.R', 'lb.toes.L', 'lb.toes.R'], legs: { 'lf.toes.L': 'lf.L', 'lf.toes.R': 'lf.R', 'lb.toes.L': 'lb.L', 'lb.toes.R': 'lb.R' } }, // (his walk turns each leg about its hip bone, as the original Mosby walk did: the Art-keyed Walk clip's thigh / shin hike is not played) GLB bones: the shell group (ride / veins frame) follows 'body', the neck + head group 'head'; soles sit on the toe bones of the 24-bone leg chains
  // B (body units) from the GLB bounds: shell half-width 38.1 m, shell length -52.8..31.4 m (centre -10.7 m), rim ~23 m up, belly 8.6 m up at his middle
  B: { rx: 3.32, rz: 3.66, ry: 3.64, by: 2.0, belly: 0.75 },
  // the walk top (MosbyRide's walkable region + heights): the top-most surface of the 'body' triangles rasterised in his shell frame (cellM grid), and a smoothed
  // copy (box blur ~smoothM) for the region's edge - his plates and ore lumps are bumpy, the edge follows the dome. MosbyRide tests the region at 30 deg; Art's
  // dome is steeper than the old one (65 m tall over 76 m), so the region's edge is put where the smoothed dome reaches walkMaxDeg: domeY is that height scaled
  // by tan(30) / tan(walkMaxDeg) about the summit (her feet still stand on the real surface: MosbyRide.hy rasterises the same triangles unsmoothed).
  // 52 deg = the shoulder of the crown, just past the ring of ore plates (measured: at 45 deg the ring is 1-3 m outside, at 55 deg the edge runs down the rim).
  walkTop: { cellM: 1.0, smoothM: 3.0, walkMaxDeg: 52 },
  // the mineable ore: Art baked it into the shell (albedo), so the ore IS the mine spot - no separate vein rocks. Found by colour on the rasterised top (copper
  // orange, coal black, tin silver, Lumen teal) and clustered; [type, x, z, r] in giant metres (r = the patch's radius, capped 5 m: she mines it from its edge,
  // and it is solid like a rock). The big black boss at his summit is coal she stands ON (solid false, mined in place); the copper and coal on the outer
  // rim (+-33 m, 31 m up) and the tail are below the walk top and stay decoration.
  ores: [
    { type: 'coal', x: 0.4, z: -8.9, r: 2.5, solid: false }, // the summit boss (r 11.5 m patch)
    { type: 'coal', x: -17.2, z: 13.3, r: 5.0 }, { type: 'coal', x: 16.0, z: 13.9, r: 5.0 },
    { type: 'coal', x: -26.1, z: -16.0, r: 5.0 }, { type: 'coal', x: 26.0, z: -15.8, r: 5.0 },
    { type: 'tin', x: -23.5, z: 0.5, r: 3.7 }, { type: 'tin', x: 22.0, z: 0.5, r: 3.7 },
    { type: 'copper', x: -18.2, z: -31.2, r: 3.9 }, { type: 'copper', x: 19.0, z: -32.1, r: 4.6 }, { type: 'copper', x: 1.6, z: -39.7, r: 3.6 },
  ],
  lumen: { x: -0.3, y: 45.4, z: 41.6, r: 3.0 }, // the Lumen Crystal crown baked on top of his head (its glow is the _HD_GLOW teal): the crystal's mine spot, head frame
  // feet: each toe bone's sole = its vertices within soleBandM of that bone's lowest point (centroid, bind pose); the foot collider sits on it, footR x the
  // sole's measured radius. 0.25 m is the ground contact patch (~10.5-11.3 m radius, in line with the old 8-bone soles) so his loop still clears ore fields
  soleBandM: 0.25, footRK: 0.85, headR: 12.0,
  // (mosby-legs-rigid, the Theus leg fix) every leg vertex on one segment bone, narrow bands centred on the joints (GLB m); minLeg = leg weight that makes a leg vertex
  rigidLegs: { chains: ['lf.L', 'lf.R', 'lb.L', 'lb.R'].map((l) => { const [a, s] = l.split('.'); return ['body', a + '.thigh.' + s, a + '.shin.' + s, a + '.foot.' + s, a + '.toes.' + s]; }), hip: 0.3, knee: 0.22, ankle: 0.18, toe: 0.14, minLeg: 0.3 },
  // his body plays Art's Idle / Walk / Talk clips on the 24-bone rig (t738u's procedural stepAnim on the old 8-bone columns is gone). Dust / stomp plants still
  // follow the original lateral-sequence cycle (BL, FL, BR, FR a quarter cycle apart: ph = the toe's offset) on Mosby.B.cyc / B.stride, so his pace, routing and
  // trip clocks stay the same; Walk's time scale is fitted so one clip covers one cycle
  gait: { duty: 0.72, ph: { 'lb.toes.L': 0, 'lf.toes.L': 0.75, 'lb.toes.R': 0.5, 'lf.toes.R': 0.25 }, liftFront: 0.5, liftBack: 0.36, stretch: 0.2, lockM: 0.8, sway: [0.09, 0.03],
    // (mosby-legs-rigid) rigid legs: strideK = his steps' length and time vs the original walk (same pace), liftK = the swing's lift vs the original's, reach = how far the
    // straight leg may reach (the shell sinks enough for that, MS.legDrop), pole = the knee's bend direction (out, up, back for the front legs / forward for the back)
    ik: { strideK: 0.7, liftK: 0.8, reach: 0.985, pole: [1, 0, 0.35] },
    dip: [0.06, 0.012], breath: 0.012,
    head: { nod: 0.035, walkDown: 0.04, dipNod: 0.05, look: 0.1, roll: 0.035 },
    // (t739u) the giant's line round the loop (metres): sampled every stepM, eased over +-posM, heading = its direction over +-headM; on a bend his pace drops so his
    // farthest sole (reachM from his middle) swings round at most slipMax m/s, never below minPace of his walk, eased in / out over +-slowM
    route: { stepM: 1, posM: 24, headM: 20, reachM: 40, slipMax: 1.5, minPace: 0.5, slowM: 30 } },
  // the pace: unchanged (B.stride / B.cyc body units / s: 5.4 m/s giant, 0.54 m/s small) - his loop timing, meet and the house trips keep their clocks
  // the small tortoise (her house on his back): the house sits on his summit (houseW body units wide), his colliders [dz, r] body units along his length
  houseW: 3.25, houseLift: -0.1, smallCols: [[3.7, 1.1], [0.6, 3.3], [-2.4, 3.2]],
};

// Theus is Art's v3 GLB. The 27 s forge loop still places him (dip / walk / platform / return) on the original path; his body is the v3 clips (Idle / Walk / Talk / Strike),
// with Strike timed so its 0.60 s hit lands on each loop blow. The hammer and tongs sit in his v3 hand bones (THEUS_RIG.hammer / tongs).
const THEUS_RIG = {
  motion: 'orig', // (Dominic 8 Dec: 'mimic the exact movements and where the bar was originally') the motion rig is the FIRST Theus's exactly (65d9810), not refit to Art's proportions; his arms take its angles
  // (t738u) his motion is the original forge loop's (src/volcanic_forge.js setPose on the old rig's bones), retargeted onto Art's skeleton. Per Art bone: turn = the
  // old bone whose turn (from its bind) it takes (move: and its shift, bindAt = that bone's bind spot, design m); aim = the old hand / foot it points at (rel: from
  // his own shoulder along the old arm from this old shoulder bone; without rel: straight at the old foot, so a planted foot stays planted)
  retarget: {
    body: { turn: 1, move: true, bindAt: [0, 36, 0] }, // the old chest (its lean, dip and twist) and the hips' drop / shift
    head: { turn: 2 },                                 // his gaze: down the bar to the blow, up over the carry
    'armU.R': { aim: 'hammer' },                       // the hammer arm, straight at the old fist on the hammer's grip: wind-up, drive, impact, rebound
    'armU.L': { aim: 'palmL' },                        // braced on his knee at the dip, swinging on the walks, planted on the platform's edge
    'armL.L': { aim: 'reinL' }, 'armL.R': { aim: 'reinR' },                   // both lower fists straight at the old fists on the tongs' reins
    'thigh.L': { aim: 'footL', stretch: 0.12 }, 'thigh.R': { aim: 'footR', stretch: 0.12 }, // the old foot placement (two steps per foot per walk); a leg lengthens up to 12% so a planted foot stays put
  },
  // the old rig's body plan (design m: FORGE.BP) fitted to Art's skeleton (his joints and fist / sole reach, x1.3 = his metres), so the old IK swings, reaches and
  // steps with his proportions: shoulders (shA upper, shB lower: from the chest pivot at hip + chestUp), arm lengths (+ the old 4.3 fist / 1.8 rein offsets = his
  // arm bones' reach), hips and legs (thigh + shin + ankle = his leg's reach); sho: the right shoulder's extra offset (none: his own shoulder)
  bodyPlan: { hipW: 8.28, thigh: 11.25, shin: 19.3, ankle: 5.21, chestUp: 15.1, torso: 19.3, head: [0, 0, 1.5], shA: [12.56, 10.0, -3.2], armA: [7.7, 12.1], shB: [12.4, 0.66, -4.2], armB: [12.5, 8.8], sho: 0 }, // (v3 refit, measured off his bind pose in design m: hips 31.7 / chest 46.8 / shoulders and elbows / ankle 5.2 high; arm reach to the fist's middle, 4.3 of the old fist offset kept in armA[1] / armB[1])
  strikeAlong: 6, // (design m) where the blows fall along the laid bar from its jaws end (the old 17.5 is past his arm + hammer's reach)
  hammer: { bone: 'armU.R.hand' }, tongs: { bone: 'armL.R.hand', bone2: 'armL.L.hand' }, handBandM: 1.2, // his fists: the hand bones of the v3 rig (lowest handBandM GLB m of each hand's vertices in bind)
  clipHit: 0.60, // Strike: the blow is at 0.60 s (corr_shoulder_raise has already risen and fallen by then)
  // (t1272u / t1274u, Dominic: "his forearm and wrist get small and his hand goes backwards", "Theus' chin is separated from his head movements") repairs to Art's v3 rig on the
  // loaded instance only (the GLB and the mesh are unchanged, nothing about his body shape moves). GLB metres, feet on y 0, +x his left, +z his front.
  //  mirrorArm: the upper RIGHT arm's elbow and wrist joints sat 0.6 / 1.0 m short of the mesh's elbow and wrist (upper arm 1.00 + forearm 0.95 against the left's 1.58 + 1.35 on a
  //    mirror-symmetric mesh: 2-5 cm apart), so the 'hand' bone carried half the forearm and bent it at mid-forearm. The right joints go to the mirror of the left ones and every
  //    vertex of the right upper arm takes the weights of its mirror vertex on the left (bones L <-> R), within maxD m.
  //  chin: the jaw, chin and lower face were on 'neck' (half the head's turn) and the jaw's underside on 'chest' (none of it). A vertex in front of the throat line moves onto 'head':
  //    the throat runs z = zc (middle) .. zs (|x| >= 0.8) at and above y0, sloping forward by slope per m below it; k eases 0 -> 1 from ramp[0] to ramp[1] m in front of it.
  rigFix: { mirrorArm: { from: ['clav.U.L', 'armU.L', 'armU.L.fore', 'armU.L.hand'], to: ['clav.U.R', 'armU.R', 'armU.R.fore', 'armU.R.hand'], joints: ['armU.R.fore', 'armU.R.hand'], maxD: 0.25 },
    // (Dominic 8 Dec: 'rebuild the weights in all 4 arms so they're solid') Art's SKIN_WEIGHT_PLAN: per chain [clavicle, upper arm, forearm, hand]; band widths (GLB m = 10 cm) centred on the joints:
    // shoulder 6 cm, elbow 4 cm, wrist 3 cm; a fore.twist bone at twistAt of the forearm takes the wrist roll over the forearm's far part (no candy-wrapper pinch); minArm = how much arm weight makes a vertex an arm vertex
    rigid: { chains: [['clav.U.L', 'armU.L', 'armU.L.fore', 'armU.L.hand'], ['clav.U.R', 'armU.R', 'armU.R.fore', 'armU.R.hand'], ['clav.L.L', 'armL.L', 'armL.L.fore', 'armL.L.hand'], ['clav.L.R', 'armL.R', 'armL.R.fore', 'armL.R.hand']],
      sh: 0.6, el: 0.4, wr: 0.3, twistAt: 0.45, minArm: 0.5, wristAt: { 'armL.L.hand': 12.7, 'armL.R.hand': 12.7 } }, // (wristAt: the lower hands' joints onto the real wrist - their bones sat at the fist's far end, 16.6 cm out)
    // (Dominic 8 Dec: 'do the legs too') the same rigid treatment for both legs: every leg vertex 100% on its segment's bone (thigh, shin, foot - his feet and toes are one bone in Art's rig),
    // narrow bands centred on the joints (hip, knee, ankle, GLB m = 10 cm); above the hip band the body's own weights; minLeg = how much leg weight makes a vertex a leg vertex
    rigidLegs: { chains: [['body', 'thigh.L', 'shin.L', 'foot.L'], ['body', 'thigh.R', 'shin.R', 'foot.R']], hip: 0.8, knee: 0.5, ankle: 0.4, minLeg: 0.3, mid: [0.1, 0.45], midZ: 0.7, rK: 1.35 }, // (mid / midZ: GLB m from his middle line, in front of midZ, where the leg rule eases in - his apron's lower edge and the groin keep Fal's own blend)
    chin: { x: 1.05, y: [7.25, 8.5], zc: 0.68, zs: 0.45, y0: 7.6, slope: 0.65, ramp: [0.1, 0.25], from: ['neck', 'chest'], to: 'head' } },
};

// (t1278u / t1275u, Dominic 8 Dec 5:21 AM: approved - "Theus holds the tongs ONE-HANDED") Art's corrected arm keys, /workspace/mia/concepts/theus_smith_keys_v1 (keys_sheet.png, SPEC.md,
// work/seg_final.txt). Four arms in four lanes: UR (upper right) the hammer, LL (lower left) the tongs alone, LR (lower right) off the tongs and relaxed behind the right hip, UL
// (upper left) free, held out to his left and a little behind. Right-side hands stay at x <= -7.6, left-side hands at x >= +6.2. Every point is Art's, in his character frame
// (centimetres = GLB m x 10: +x his left, +y up, +z forward, origin the root on the ground) at the key's body base (base: the loop time Art posed it on). The game turns them into
// the frame of the bone the arm hangs from (upper arms: chest, lower arms: body), so the arms ride his lean, dip and turn, and each arm reaches them with two-bone IK
// (sh / el / wr / fist: shoulder, elbow, wrist, fist centre; the elbow's side comes from el). Tools: the hammer's axis hz (+z butt -> head, its face on the swing side), the tongs'
// axis tz (level forward), held in the fist with THEUS_POSE's grips. Timing (SPEC 6): forge K5 held 0-6 s, K5 -> K6 (8 s) -> K1 (11 s) over the turn to the anvil, every blow
// K1 -> K2 (wind-up, ease-out 0.6 s) -> K3 (swing, ease-in 0.25 s) -> hold 2 frames -> K1 (recovery, eased 0.68 s), K1 -> K4 (24.5 s) -> K5 (26.5 s) over the return.
const THEUS_KEYS = {
  source: '/workspace/mia/concepts/theus_smith_keys_v2 (Art, keys v2: BOTH lower hands on the tongs - Dominic 8 Dec; strike 5.0 cm from the jaw tip, arms >= 3.1 cm apart over the whole loop)',
  K1: { base: 16.0, UR: { el: [-25, 60, 4], wr: [-17, 58, 15], fist: [-15, 57, 18] }, UL: { el: [33, 54, -6], wr: [37, 43, -3], fist: [38.3, 39.4, -2] },
    LL: { el: [21, 41, -7], wr: [-1.3, 36.4, 0.1], fist: [-1.8, 36.4, 2.1] }, LR: { el: [-21, 35, -12], wr: [-4.9, 36.4, 14.6], fist: [-5.4, 36.4, 16.6] }, hz: [0.05, -0.05, 1], tz: [-0.24, 0, 0.97] },
  K2: { base: 12.5, UR: { el: [-27, 74, -2], wr: [-24, 84, 4], fist: [-23, 88, 6] }, UL: { el: [33, 54, -7], wr: [37, 43, -5], fist: [38.3, 39.3, -4.3] },
    LL: { el: [21, 41, -7], wr: [-1.3, 36.4, 0.1], fist: [-1.8, 36.4, 2.1] }, LR: { el: [-21, 35, -12], wr: [-4.9, 36.4, 14.6], fist: [-5.4, 36.4, 16.6] }, hz: [0.04, 0.71, 0.71], tz: [-0.24, 0, 0.97] },
  K3: { base: 16.0, UR: { el: [-26, 58, 6], wr: [-13.5, 52, 16], fist: [-13.3, 51.4, 18.4] }, UL: { el: [33, 54, -5], wr: [37, 43, -1], fist: [38.3, 39.4, 0.3] },
    LL: { el: [21, 41, -7], wr: [-1.3, 36.4, 0.1], fist: [-1.8, 36.4, 2.1] }, LR: { el: [-21, 35, -12], wr: [-4.9, 36.4, 14.6], fist: [-5.4, 36.4, 16.6] }, hz: [0.05, -0.25, 0.97], tz: [-0.24, 0, 0.97] },
  K4: { base: 24.5, UR: { el: [-35, 60, -3], wr: [-34, 50, 4], fist: [-34, 46, 4] }, UL: { el: [33, 54, -8], wr: [37, 43, -7], fist: [38.4, 39.3, -6.7] },
    LL: { el: [12, 40, -8], wr: [7.9, 40, 11.4], fist: [6, 40, 12] }, LR: { el: [-24, 38, -6], wr: [-6.4, 40, 15.8], fist: [-8.3, 40, 16.4] }, hz: [-0.1, -0.94, 0.31], tz: [-0.96, 0, 0.29] },
  K5: { base: 2.0, UR: { el: [-35, 59, 0], wr: [-34, 49, 6], fist: [-34, 45, 6] }, UL: { el: [33, 54, -4.5], wr: [37, 43, 0], fist: [38.3, 39.5, 1.4] },
    LL: { el: [12, 40, -8], wr: [7.9, 40, 11.4], fist: [6, 40, 12] }, LR: { el: [-24, 38, -6], wr: [-6.4, 40, 15.8], fist: [-8.3, 40, 16.4] }, hz: [-0.1, -0.94, 0.31], tz: [-0.96, 0, 0.29] },
  K6: { base: 7.5, UR: { el: [-35, 61, -3], wr: [-34, 51, 4], fist: [-34, 47, 4] }, UL: { el: [33, 54, -6], wr: [37, 43, -3], fist: [38.3, 39.4, -2] },
    LL: { el: [12, 40, -8], wr: [7.9, 40, 11.4], fist: [6, 40, 12] }, LR: { el: [-24, 38, -6], wr: [-6.4, 40, 15.8], fist: [-8.3, 40, 16.4] }, hz: [-0.1, -0.94, 0.31], tz: [-0.96, 0, 0.29] },
  arms: { UR: 'armU.R', UL: 'armU.L', LL: 'armL.L', LR: 'armL.R' }, // (the arm's root bone)
  wristMax: 35, foreRoll: 0.35, twistRoll: 0.5, /* (Art's plan: forearm 35% + its twist bone a further 50% of the hand's roll) */ natPole: { 'U.R': 0, 'L.L': 0, 'L.R': 0 }, wristMaxOrig: 60, autoRoll: { 'L.L': true, 'L.R': true } /* (the lower fists turn freely about the tongs; the hammer fist keeps the old grip - its swing is the first Theus's) */, poleFixed: { 'U.R': [-1, -0.2, -0.1], 'L.R': [0.6, -0.6, -0.3] }, poleFixedLR: 0.7 /* (ape-local: out, down, back - the hammer arm's elbow keeps one side, out; the old arm's own side snaps round at the swing's ends and flipped the forearm. The lower right elbow leans in and down off the hammer arm) */, freeOut: { UL: 3 }, clavReach: 16, /* (deg: how far a clavicle may turn so a tool fist reaches its grip) */ /* (natural wrists: the lower left elbow goes where a straight wrist puts it - see arm(); the others keep Art's elbows, which keep the arms >= 3 cm apart; the free upper left hand eases 3 cm out, clear of that elbow) */ poleOut: 0.7, barGrip: 10, laneL: -99, twoHand: true, // (keys v2: twoHand - the lower right fist rides the tongs' reinR in the lower left's tongs frame; barGrip 10 = the bar's grip point sits at the jaw; laneL -99 = no lane clamp on LL)
  // (deg) the most a free hand (UL / LR) bends off its forearm line; the tool hands take their tool's angle
};

// ---------------------------------------------------------------------------------------------------------------------------------------------
// THEUS_POSE (Dominic t981u: "holding the hammer and the tongs properly ... swing his arm properly ... tilting"; t982u: "a much more relaxed pose instead of his arms sticking out";
// t983u: "mimic his movements, hand holds and everything that we originally had with the first Theus"). The motion is the FIRST Theus's, from commit 65d9810 (the baked ape, before
// Art's bodies): the 27 s loop's setPose on the unseen motion rig (walk with planted feet, the dip, tongs on the reins at the lift / carry / lay, 7 blows: wind-up, drive, impact,
// rebound; his gaze) - same code, same keyframes, same timing (HIT0 12.8 s, 1.6 s apart) - and Art's v3 skeleton follows it (src/volcanic_forge.js retarget()). Art's Strike / Walk /
// Idle clips (arms out to the sides, a tilt through the blow) are not played. Angles are degrees; metres are the old design metres (x1.3 real); rotations are Euler YXZ [x, y, z].
// Ported unchanged from 65d9810: the loop (hit times), the hammer's grip point at 17% of the handle (hammer.gripAt = FORGE.L.grip share), the hand targets, the elbow sides (poles),
// the tongs' reins 2.5 / 8.5 up from the tongs' grip point (tongs.reinL / reinR), his body plan (THEUS_RIG.bodyPlan).
const THEUS_POSE = {
  source: '65d9810 (first Theus: setPose motion, 7 blows, tongs on the reins)',
  // the torso through a blow: the old setPose folded the chest 7 deg on the drive and twisted it (-3 / +7 dip, +4 / -1.5 twist); Dominic: "he's tilting when he's swinging". The arm does the
  // swing, the torso keeps nearly still: share of the old fold / twist / weight shift / knee flex kept (1 = the first Theus's)
  swing: { dipK: 0.25, twK: 0.2, fwK: 0.2, knK: 4.5 },
  // Art's arms reach 25 design m to the fist (the first Theus's ape: 36): the tongs are held that much nearer his body (every TG key's forward z), and the blows fall nearer the jaws
  layout: { tongsZ: -20, strikeAlong: 8 },
  layLean: 12, // the chest's forward lean (deg) while he works at the bar (10-12 s, the blows, 23 s): the first Theus's 22, held still through every blow (see swing for the share of the old fold)
  origYaw: 1, restOut: [-25, -35], origRamp: 0.3, origLean: 16, origNeck: 12, origBodyK: 0.75, origDrop: 2.5, // (THEUS_RIG.motion 'orig': his torso leans origLean deg further about his hips and his neck origNeck deg, so his shoulders and head sit where the first Theus's did (his spine is straighter than the old ape's hunch); body takes origBodyK of the old chest's turn)
  neckK: 0.5, // the neck takes this share of the head's turn
  // the rest pose (idle, the carry, the dip): shoulders lowered (deg the clavicle drops about his forward axis) so the upper arms hang close to the ribs; the hammer shoulder rises
  // with the arm (old M.shEl, 0..1) by hammerRaise on top of its rest drop
  shoulder: { upL: 14, upR: 14, lowL: 10, lowR: 10, hammerRaise: -22 },
  legs: { ankleLift: 0, stretch: 0, dropMax: 0.6, dropKnee: 0.6, dropIn: 0.15, dropOut: 0.22 }, // (keys v2: past dropKnee of dropMax the drop eases in; dropIn / dropOut (s) = how fast the hips follow a step down / back up - no 6 cm hip pop at 7.0 s and 25.2 s)
  // (t1272u: 'his legs stretch') no bone is ever scaled: a planted foot out of reach lowers the hips (up to dropMax GLB m) instead
  // the hammer: held by the last 17% of the handle in his closed right-upper fist. gripRot: the hand bone -> hammer frame (+z along the handle, +y the face side); rollDeg turns it about the handle.
  hammer: { gripAt: 0.17, tiltDeg: 30, toward: [0, 0, 1], rollDeg: 0, poleAdd: [0, 0, 0] },
  // the tongs: both lower fists close round the reins, 2.5 (left) and 8.5 (right) design m up from the tongs' grip point; gripRot per hand: hand bone -> tongs frame (+z along the tongs)
  tongs: { reinL: 2.5, reinR: 8.5, pivR: 0.75, L: { tiltDeg: 35, toward: [1, 0, 0], rollDeg: 0 }, R: { tiltDeg: 35, toward: [-1, 0, 0], rollDeg: 0 }, poleAddL: [0, 0, 0], poleAddR: [0, 0, 0] },
  // the free upper-left hand: where the old setPose put it (hanging, braced on the knee at the dip, on the platform edge while striking); fistAdd / poleAdd nudge it (design m)
  freeHand: { tiltDeg: 0, toward: [1, 0, 0], rollDeg: 0, fistAdd: [0, 0, 0], poleAdd: [0, 0, 0] },
  // his fists: the middle of the hand bone's own vertices; the hammer hand's bone also carries the lower forearm, so its fist is the far fistLen (GLB m) of it
  fistLen: {}, // (the right upper hand used to carry half its forearm: THEUS_RIG.rigFix.mirrorArm moved its wrist to the mesh's wrist, so its fist is its own vertices again)
  morphK: 1.0, // corr_shoulder_raise (Art's shoulder correction) follows the hammer shoulder's rise
};

// (GD-19) her side of the playground fight. Tap a creature: she runs up, locks on (always facing it) and starts one attack sequence every ATTACK_INTERVAL_S
// seconds, each the next of her 4 swing styles, each swing rolling the damage once; walking off ends her attacks (the creature's leash is its own row above).
// (Dominic t720u / t722u, Art's design approved on card t721s2718) overhead combat health bars, hers and the monster's: drawn by src/creatures/healthbars.js
// (DOM over the 3D canvas: constant screen size, billboarded). Shown ONLY while a fight is on - not when a monster is merely targeted - and gone FADE_AFTER_S after it ends.
// (t772u, Dominic: 'in the character view she is the correct colouring but in the map view much darker') on the map her meshes already skip ACES (exTone); what was left
// is the light: the map's sun / sky reach the side of her the map camera sees differently from the character view's key / fill. Each map frame her colour is scaled by
// (the character view's light on a surface facing its camera) / (the map's light on a surface facing the map camera), eased, kept inside MIN..MAX
// (t784u, Dominic: 'the color needs to match on map what is showing in character view') NEUTRAL: an asIs player body (the female v9) is lit on the map by the Character
// tab's own solo rig (CharView SOLO_STAGE, turned with the map camera) with the Character tab's sRGB output and no gain - her materials only. COLOR_TOL: the
// newmonsters map vs Character tab check on her jacket / face / boots (luma relative, hue degrees, HSL saturation absolute)
const MAP_CHAR_LOOK = { ON: true, NEUTRAL: true, NEU_GAIN: 1.0, /* linear light gain on her map look. (t789u) back to 1: run790/791's -4% gaps (and the 1.04 / 1.14 tries) compared the map with a Character view that was itself lit by the map's neutral rig (NEU.on leaked into the solo rig's shaders, now gated by neuPass) */ COLOR_TOL: { luma: 0.05, hue: 8, sat: 0.05 }, MIN: 0.85, MAX: 2.2, EASE_S: 0.6, GROUND_LUM: [0.36, 0.38] /* char hemi ground 0x7a5236, map hemi ground 0x5a6a40 (lum) */ };

// (t772u) the damage number on a creature: no wording, a red number with a dark stroke in the clear centre of Art's 'Impact burst' badge (Dominic's pick, A of
// /workspace/mia/ui/damage_badge: a_burst_256 -> WebP). Art's sizing: a ~48 px number on the 128 px badge (NUM_K 0.375 of the badge), a little smaller for 100+
const COMBAT_UI = { ICON: 'assets/ui/damage_badge/a_burst_256.webp', SIZE_PX: 72, CRIT_K: 1.2, NUM_K: 0.375, BIG_K: 0.8, DMG_COLOR: '#ff2a1f', CRIT_COLOR: '#ff1408', MISS_COLOR: '#e7b3ad', STROKE: '#2a0d08', STROKE_PX: 3 };

// (t772u, Dominic 29 Nov) the procedural layer on top of Art's creature clips (src/creatures/mob_fx.js): coin-burst deaths, flinches, flight, attack lunges,
// breath / flame waves and auras, the toad / mantis walk. Bone rotations are [axis x, y, z (the model's frame: +z its front, +y up, +x its left), degrees].
const MOB_FX = {
  // every death: no fall - a quick swell and pop, and a small rain of gold coins out of where it stood (the coins themselves still go by COIN_DROPS)
  DEATH: { popS: 0.35, swell: 1.15, coins: 14, upV: [1.8, 2.8], outV: [0.4, 1.2], g: 7.0, lifeS: 1.3, sizeM: 0.16, fadeS: 0.35 },
  // a flinch instead of the Hit clip: a jolt back and a lean away, squashed a little
  FLINCH: { backM: 0, leanDeg: 0, squash: 0.98, inS: 0.05, outS: 0.28, shakeDeg: 1.2, shakeHz: 16, headDeg: 24, neckDeg: 12, headShakeDeg: 10 }, // (arena28) a wince, not a bob back: no body move at all - the head throws back (headDeg) and the neck follows (neckDeg), both shudder (headShakeDeg at shakeHz); the whole body only trembles shakeDeg
  BLOCK_S: 0.25,    // a creature whose step is held back (a wall, the arena edge, another creature, her) this long stops and plays Idle
  BLOCK_K: 0.3,     // ...held back = it moved less than this share of the step it tried
  PARTS: 48,        // flame sprites per creature with a breath / wave attack
  rows: {
    skytalon_hawk: {
      fly: { h: 1.0, easeS: 0.7, flapHz: 3.0, bob: 0.06,     // in a fight it lifts off and flaps; out of one it lands into Art's Landed pose
        // (t781u, Dominic: 'if hawk moves at all he needs to be flying') any horizontal move of his root (wander, chase, return, a shove) puts him in the air: faster
        // than minV m/s (creature metres) counts as moving; he stays airborne holdS after the last move, so even a tiny step lifts him fully and stop-start wandering
        // does not bounce him; he lands (Landed hold) only once still. A jump longer than jumpM in one frame is a respawn / teleport, not a move
        flyWhenMoving: { minV: 0.05, holdS: 1.5, jumpM: 2 } },
      // (t779, Art's elbow_v1 hawk, Dominic approved) landed: his wings hold Art's 'Landed' clip pose (wings tucked down along his sides, folded at the new
      // forewing.L / .R elbows), eased in as he lands and out as he lifts off; MobFx writes these four bones after the mixer, so no clip and no flap fights them.
      // Replaces t775u's procedural one-bone fold (45 back / 75 down / 20 roll), which the 1.13 m single-bone wing could not tuck without a long trailing tip
      land: { clip: 'Landed', bones: ['wing.L', 'wing.R', 'forewing.L', 'forewing.R'] },
      wings: { 'wing.L': { flap: [0, 0, 1, 40] }, 'wing.R': { flap: [0, 0, -1, 40] } }, // the flap in flight (wing bone, model axes); the forewings stay straight
      lunge: { fwdM: 0.9, dyM: -0.75, outS: 0.45 },          // the attack: a swoop down at her
    },
    glassback_dragonfly: { wingK: 5, wingRe: '^wing', lunge: { fwdM: 0.7, dyM: -0.45, outS: 0.4 } }, // wings 5x as fast (their tracks split off and looped faster)
    skyfin: { lunge: { fwdM: 0.7, dyM: -0.4, outS: 0.4 } },
    cinder_wisp: {
      lunge: { fwdM: 0.35, dyM: -0.15, outS: 0.4 },
      wave: { color: 0x408df0, core: 0xbfe0ff, leadS: 0.35, fromM: 0.3, overM: 0.6, arcDeg: 70, n: 14, sizeM: [0.25, 0.6], y: 0.75 }, // a wave of its own blue flame rolling out to her, landing at the hit
      aura: { color: 0xa8dcff, inflM: 0.035, opacity: 0.45, flickHz: 9 },   // a light-blue flame skin round its body
    },
    stubwing_drake: { breath: { color: 0x4fb4ff, core: 0xe6f6ff, bone: 'head', mouth: [0, 0.03, 0.34], fromS: -0.25, toS: 0.3, rate: 90, speed: 3.2, spreadDeg: 14, lifeS: 0.45, sizeM: [0.12, 0.42] } }, // blue fire breath
    pebblepuff: { jump: { h: 0.5, upS: 0.4, fwdM: 0.55, outS: 0.35 } }, // hops off the ground into her on the hit
    mossmaw_toad: {
      flinch: true,
      gait: { strip: ['thigh.L', 'thigh.R', 'arm.L', 'arm.R'], bones: { 'thigh.L': [1, 0, 0, 24, 0], 'thigh.R': [1, 0, 0, 24, 180], 'arm.L': [1, 0, 0, 14, 180], 'arm.R': [1, 0, 0, 14, 0] }, bobM: 0.03 }, // [axis, deg, phase deg]
      swing: { bone: 'arm.R', rot: [[0, 1, 0, 65], [1, 0, 0, -30]], outS: 0.35 }, // the attack: a swing of his right arm
    },
    stalk_lurker: { flinch: true, gait: { strip: ['lf.L', 'lf.R', 'lb.L', 'lb.R', 'body', 'root'], bones: { 'lf.L': [1, 0, 0, 18, 0], 'lb.R': [1, 0, 0, 18, 0], 'lf.R': [1, 0, 0, 18, 180], 'lb.L': [1, 0, 0, 18, 180] }, bobM: 0.012 } },
    stonehide_hog: { flinch: true },
    ...Object.fromEntries(SOP28_IDS.map((id) => [id, Object.assign({ flinch: true }, SOP28_FX[id])])), // (arena28) Art's batch 28: a flinch for a hit (they have no Hit clip); the coin-burst death is for everyone
  },
};

const HEALTH_BARS = {
  FADE_AFTER_S: 5,        // (t722u) after the fight ends the bars stay this long...
  FADE_S: 0.35,           // ...then fade out over this
  LIFT_M: 0.12,           // (t772u: 'slightly above their head'; was 0.5) (t566s2518 nameplate) the plate is pinned this far above the top of the model's bounding box (riding its head bone when it has one)
  MIN_GAP_PX: 4,          // at least this screen gap between the model top and the plate
  HEAD_W_K: 1.0,          // bar width = this x the head width...
  BODY_W_K: 0.6,          // ...or this x the body width for a creature with no head bone
  MIN_W_PX: 48, MAX_W_PX: 96, // clamped on screen
  H_PX: 10,               // bar height (the HP number sits on it)
  FRAME_PX: 2, FRAME: '#b08a3e', INNER: '#3a2c1c', RADIUS_PX: 3, SHADOW: '0 1px 2px rgba(0,0,0,.5)', // brass frame, 1 px inner line
  TRACK: '#2a2118',
  ME_FILL: '#6fae4a', ME_HI: '#8fcf63',     // hers: green, highlight over the top HI_TOP
  MOB_FILL: '#c8452f', MOB_HI: '#e0664c',   // the monster's: rust red
  HI_TOP: 0.4,
  TRAIL: '#f3e6c4', TRAIL_DELAY_S: 0.4, TRAIL_CATCH_S: 0.25, // parchment damage chunk behind the fill: holds, then catches up 0.4 s after a hit (heals fill instantly)
  NUM_PX: 12, NUM: '#f3e6c4', NUM_OUTLINE: '#1d150d',    // "14/20", centred, bold, 1 px outline (t566s2518: 12 px, was 10)
  LOW: 0.25, LOW_HZ: 1.5, LOW_BRIGHT: 1.45,               // below 25% her fill pulses brighter at 1.5 Hz
  HER_HEAD_W_M: 0.2,      // her head width when her rig has no measurable head part (metres)
  // (Art's nameplate, card t566s2518, mockup hd-notes/nameplate/nameplate_mockup.html) one centred row - brass Lv badge, then the name - with the health bar under it
  FONT: 'Georgia, "Times New Roman", serif',
  NAME_PX: 12, NAME: '#f3e6c4', NAME_OUTLINE: '#1a140e', NAME_OUTLINE_PX: 1,
  BADGE_PX: 12, BADGE_BG: '#2a2118', BADGE_BORDER: '#b08a3e', BADGE_PAD: '1px 6px',
  ROW_GAP_PX: 5, STACK_GAP_PX: 4,  // badge -> name gap; row -> bar gap
  // badge text colour: their combat level against hers
  LV_LOWER: '#6fae4a', LV_EVEN: '#f3e6c4', LV_HIGHER: '#e08a3a', LV_MUCH: '#c8452f', LV_MUCH_D: 10, // higher by 1..9 = orange, by 10+ = red
  NAME_R_M: 30, NAME_MAX: 10,  // names + badges: the nearest NAME_MAX within NAME_R_M of her (the health bars keep the combat-only rule)
  ME_PLATE: false,             // her own name / badge hidden (her health bar still shows in a fight)
};
// (Dominic, Art's card t566s2525: 'a varying range of gold coins dropped after every monster kill and automatically put into a players inventory unless it's full.
// Coins have no stacking limit' / 'if inventory is full the coins will drop on the ground') - src/creatures/coin_drops.js. No boss multiplier (not approved).
const COIN_DROPS = {
  ITEM: 'coin:gold',      // the backpack item (Gold Coins): one slot, no stacking limit
  MIN_K: 1, MAX_K: 3,     // a kill drops a whole random number of coins in [MIN_K x L, MAX_K x L], L = the creature row's combat level
  GROUND_S: 300,          // (Dominic: '5 minutes') coins dropped on a full backpack stay on the ground this long
  PICK_R_M: 1.2,          // she picks them up by walking within this (metres), once the backpack has room
  SPRITE_M: 0.45,         // their size on the ground (metres)
  ICON: { one: 'assets/ui/icons/coins/gold_coin_128.png', stack: 'assets/ui/icons/coins/gold_coin_stack_128.png', pile: 'assets/ui/icons/coins/gold_coin_pile_128.png' }, // Art's icons
  STACK_AT: 10,           // the icon is a stack from this many coins...
  PILE_AT: 100,           // ...and a pile from this many (inventory slot and the ground drop)
};
const PLAYGROUND_COMBAT = {
  ATTACK_INTERVAL_S: 3,
  // (arena28, Dominic: 'expand the arena significantly to hold all of these') the arena's radius in metres (was 7): her walkable floor is ARENA_R - 0.3, wandering
  // stays inside ARENA_R - 1.2, the low ring wall stands at ARENA_R + 0.7. The flagstone courses and radial joints keep their spacing as it grows
  ARENA_R: 36, // (arena28 stage 2: 18 -> 36 m, so the x2-x10 creatures fit with their real footprints)
  // (arena28) lazy rows load by zone: once she (or, zoomed out, the camera's view) is within LOAD_M of the row's spawn (+ every metre the camera is pulled back past
  // 7 m), at most FETCHES GLB fetches at a time, nearest first. Once loaded a creature stays for the visit (pgaClose frees them all)
  LAZY: { LOAD_M: 13, FETCHES: 2 },
  // (t891u, iPhone tab crash) phones only: arena / wild creature images bigger than this are resampled to it as they decode (src/creatures/creatures.js texCap) - the same pixels at phone size
  MOBILE_TEX_MAX: 1024,
  // (arena28, iPhone frame cost) lazy rows only: a creature outside the camera's view is hidden and its clips step every HIDDEN_EVERY frames (the dt adds up, so its
  // timing holds); one farther than FAR_M from the camera steps every FAR_EVERY frames. The fight logic (walking, bites) runs every frame regardless
  CULL: { HIDDEN_EVERY: 4, FAR_M: 16, FAR_EVERY: 2, PAD_M: 0.4 },
  MOB_START_SLACK_M: 0.25, // (GD-30 t706u) a hunting creature that has stopped beside her starts walking again only once she is this far past its reach (no walk / idle flicker)
  // (GD-30) who stands in the arena: the first row is her default target (the HUD); at = spawn spot (arena metres, she starts at the centre);
  // roam = metres it wanders round its spawn (0 / missing = the whole arena)
  CREATURES: [
    { id: 'lumen_mushroom', at: [0.38, 0, 0.95] },
    { id: 'tin_golem', at: [-3.4, 0, -2.6], roam: 1.6 },
    { id: 'stalk_lurker', at: [3.4, 0, -2.6], roam: 1.4 },  // (26 Nov) Art's new three, one each, for practice (Tin Golem stats)
    { id: 'mossmaw_toad', at: [-3.3, 0, 2.9], roam: 1.4 },
    { id: 'skytalon_hawk', at: [3.3, 0, 2.9], roam: 1.4 },
    // (26 Nov) the next seven, one each, on a ring 5.4 m out
    { id: 'glassback_dragonfly', at: [0.0, 0, 5.4], roam: 1.0 },
    { id: 'pebblepuff', at: [5.4, 0, 0.0], roam: 1.0 },
    { id: 'skyfin', at: [-5.4, 0, 0.0], roam: 1.0 },
    { id: 'reed_crab', at: [0.0, 0, -5.4], roam: 1.0 },
    { id: 'cinder_wisp', at: [2.28, 0, -4.89], roam: 1.0 },
    { id: 'stubwing_drake', at: [-2.28, 0, -4.89], roam: 1.0 },
    { id: 'stonehide_hog', at: [2.28, 0, 4.89], roam: 1.0 },
    // (arena28) Art's batch, one each, on the arena floor, facing its middle. The three giants (lynx x5, leopard x7, pangolin x6) are fixed first (radial, inside the wall, 120 deg apart);
    // every other creature is the nearest free spot to its old ring position whose real footprint (SOP28_FOOT) and roam clear every other footprint (src arena28 layout)
    { id: 'popbug', at: [8.62, 0, 22.44], roam: 1.2, lazy: true },
    { id: 'kelpie_yearling', at: [24.96, 0, 6.69], roam: 1.6, lazy: true },
    { id: 'mooring_leech', at: [11.52, 0, 17.75], roam: 1.6, lazy: true },
    { id: 'galehare', at: [-3.77, 0, -8.48], roam: 1.2, lazy: true },
    { id: 'coaldigger_badger', at: [11.52, 0, -17.75], roam: 1.6, lazy: true },
    { id: 'lantern_angler', at: [-21.75, 0, -12.56], roam: 1.6, lazy: true },
    { id: 'sunspot_leopard', at: [-11.50, 0, -19.92], roam: 0.5, lazy: true },
    { id: 'umbra_tarantula', at: [-5.85, 0, 21.83], roam: 1.6, lazy: true },
    { id: 'lodestone_horse', at: [-12.52, 0, -0.00], roam: 1.6, lazy: true },
    { id: 'goldgrain_griffin', at: [8.38, 0, 9.30], roam: 1.6, lazy: true },
    { id: 'sunarm_gibbon', at: [-2.25, 0, -21.40], roam: 0.8, lazy: true },
    { id: 'ringmaw_centipede', at: [-0.69, 0, 13.22], roam: 1.6, lazy: true },
    { id: 'stonegaze_basilisk', at: [18.64, 0, 10.76], roam: 1.6, lazy: true },
    { id: 'firedamp_tick', at: [1.11, 0, 21.13], roam: 1.2, lazy: true },
    { id: 'slatescale_pangolin', at: [-9.50, 0, 16.45], roam: 0.5, lazy: true },
    { id: 'saptide_serpent', at: [13.40, 0, 5.55], roam: 1.8, lazy: true },
    { id: 'ledge_lynx', at: [21.00, 0, 0.00], roam: 0.5, lazy: true },
    { id: 'cinderslug', at: [20.09, 0, -5.38], roam: 1.6, lazy: true },
    { id: 'heartwood_kirin', at: [10.13, 0, -10.13], roam: 1.6, lazy: true },
    { id: 'glass_scorpion', at: [4.76, 0, -14.65], roam: 1.6, lazy: true },
    { id: 'mossglider_ray', at: [-2.47, 0, -15.57], roam: 1.6, lazy: true },
    { id: 'rustjaw_hyena', at: [11.91, 0, -3.87], roam: 1.6, lazy: true },
    { id: 'lumenjaw_croc', at: [-12.17, 0, -8.84], roam: 1.6, lazy: true },
    { id: 'gleamhorn_unicorn', at: [-20.44, 0, -5.48], roam: 1.6, lazy: true },
    { id: 'obsidian_jackal', at: [-6.65, 0, -20.47], roam: 1.2, lazy: true },
    { id: 'cinder_glyptodon', at: [-21.83, 0, 5.85], roam: 1.6, lazy: true },
    { id: 'ember_bulette', at: [-11.41, 0, 9.24], roam: 1.6, lazy: true },
    { id: 'caldera_snail', at: [5.76, 0, 17.73], roam: 1.6, lazy: true },
  ].filter((r) => !SOP28_OFF.includes(r.id)), // (t835u) the retired snake has no spawn
  // (Dominic t698u) chasing a creature that walks away: once she is back in reach she starts AND finishes a whole attack sequence.
  // COMMIT_SWING: a started swing is never dropped to re-chase (she stays, keeps facing it); KEEP_REACH_M: hysteresis - a committed swing still lands at its
  // strike point up to REACH + this (she starts at STAND + 0.3, the plain reach is 1.7 m); SLOW_TARGET: the creature's walk speed while her swing is on it
  // (it flinches); RETRY_UNLANDED: a sequence that ended without its roll does not cost her the 3 s wait; KEEP_DRAWN: the chase run (locked on, it is a fight) does not sheathe her swords;
  // HOLD_IN_REACH: once caught up she holds position until it is past the full 1.7 m reach (she does not re-chase each few cm while her run winds down).
  // (Dominic t719u: 'indecisive movement back and forth') REPATH_M: she re-aims her run only once its stand-off spot has moved this far (was 0.35 m in code), REPATH_S: and at most
  // this often; HOLD_TARGET: the creature she has targeted stops wandering and faces her until it hunts her (its wander no longer drags her run about)
  CHASE: { COMMIT_SWING: true, KEEP_REACH_M: 0.6, SLOW_TARGET: 0.3, RETRY_UNLANDED: true, KEEP_DRAWN: true, HOLD_IN_REACH: true, REPATH_M: 0.5, REPATH_S: 0.25, HOLD_TARGET: true },
  // (GD-22, Dominic t684u) at 0 HP she crumbles to ash, then the respawn plays: her colours go ash grey, a cut sweeps from the top of her head to her feet
  // (everything above it gone) while ash and embers drift up off the cut; once she is gone the arena waits a beat, then she respawns at the centre.
  // Cheap for iPhone: one clipping plane on her own materials and one small particle cloud - no full-screen pass, no extra render target.
  ASH: {
    TINT_S: 0.35,       // seconds to go ash grey (starts at once, overlaps the dissolve)
    DISSOLVE_S: 1.7,    // seconds for the cut to sweep head to feet
    HOLD_S: 0.5,        // seconds of empty floor (the last ash settling) before the respawn
    PARTICLES: 140,     // ash + ember specks, shed from the cut as it passes
    EMBER_FRAC: 0.3,    // share of the specks that glow as embers (the rest grey ash)
    RISE_MPS: 0.55,     // how fast a speck drifts up
    DRIFT_MPS: 0.25,    // sideways drift
    LIFE_S: 1.1,        // a speck fades out over this
  },
};

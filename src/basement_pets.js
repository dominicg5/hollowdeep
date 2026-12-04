/* ---------- Pets in the Basement (Dominic 4 Dec 2026: "First I should see my mole in the basement when he is unequipped") ----------
   The Basement meadow (src/basement.js) is where kept pets live. A companion that is owned but NOT equipped in the Character tab's Pet slot stands there,
   idling with his own model and Idle clip; equip him and he is gone from it (he follows her on the map instead). Today the only resident is the Mole
   (EQUIP_CFG.COMPANIONS.mole). Tamed Tether Beasts are not placed in the Basement yet; BASEMENT_PETS.RESIDENTS is the table to add them to.
   One independent GLB instance per resident (Creatures.make, the same builder the Mole uses on the map), built the first time she is in the meadow with him
   unequipped and added to the meadow's group, so it is hidden with the meadow and costs nothing before the Basement is ever opened.
   Hooks: CharView's meadow frame calls BasementPets.tick(meadow, dt, her); BasementMap reads the pins from BasementPets.pins() (setReader below).
   API: BasementPets.tick(Mo, dt, gnd) / pins() / state(id) / want(id) / CFG. ---------- */
const BASEMENT_PETS = {
  V: 1,
  // companion id (a key of EQUIP_CFG.COMPANIONS) -> where and how he stands in the meadow. at = metres from her arrival spot (the sky ladder's foot, +x right, +z into the meadow)
  RESIDENTS: {
    mole: { creature: 'mole_pet', name: 'Mole', at: { dx: 0.95, dz: 2.1 }, scale: 1, clip: 'idle', lookAtHer: true },
  },
  LOOK_R: 16,      // m: within this he turns to look at her; further away he keeps his last heading
  TURN: 2.6,       // rad / s he turns at
  SHADOW: true,
};
const BasementPets = (() => {
  const C = BASEMENT_PETS, R = {}; // R[id] = { g, I, x, z, yaw, built }
  const want = (id) => typeof Equip !== 'undefined' && !!C.RESIDENTS[id] && Equip.ownedCompanions().some((d) => d.id === id) && !Equip.companionOn(id);
  function build(id, Mo) { const D = C.RESIDENTS[id]; if (typeof NpcModels === 'undefined' || typeof Creatures === 'undefined' || typeof THREE === 'undefined') return null;
    NpcModels.make(D.creature); /* registers the row and starts the load */ if (!Creatures.ready(D.creature)) return null;
    const I = Creatures.make(D.creature, { screenEnc: true }); if (!I) return null; I.root.traverse((n) => { if (n.isMesh) { n.castShadow = !!C.SHADOW; n.receiveShadow = false; } }); I.key = null;
    const g = new THREE.Group(); g.name = 'basementPet_' + id; g.add(I.root); g.scale.setScalar(D.scale || 1); Mo.g.add(g); NpcModels.play(I, D.clip || 'idle');
    return { g, I, x: Mo.spot.x + D.at.dx, z: Mo.spot.z + D.at.dz, yaw: Math.PI, built: true }; }
  function tick(Mo, dt, gnd) { if (!Mo || !Mo.spot) return;
    for (const id in C.RESIDENTS) { const D = C.RESIDENTS[id], w = want(id); let r = R[id];
      if (r && r.g.parent !== Mo.g) { delete R[id]; r = null; }
      if (!w) { if (r) r.g.visible = false; continue; }
      if (!r) { r = build(id, Mo); if (!r) continue; R[id] = r; }
      r.g.visible = true;
      if (D.lookAtHer && gnd && isFinite(gnd.x)) { const dx = gnd.x - r.x, dz = gnd.z - r.z; if (Math.hypot(dx, dz) < C.LOOK_R) { let d = Math.atan2(dx, dz) - r.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); r.yaw += Math.max(-C.TURN * dt, Math.min(C.TURN * dt, d)); } }
      r.g.position.set(r.x, 0, r.z); r.g.rotation.y = r.yaw;
      if (typeof Mole !== 'undefined' && Mole.mix) Mole.mix(r.I, dt); else r.I.mixer.update(dt); } }
  // the Basement map's pins: who is standing in the meadow right now (a saved, built or not yet built resident alike)
  function pins() { const HM = typeof CharView !== 'undefined' && CharView.HM, Mo = HM && HM.bsM; if (!Mo || !Mo.spot) return []; const out = [];
    for (const id in C.RESIDENTS) if (want(id)) { const D = C.RESIDENTS[id], r = R[id]; out.push({ uid: 'pet:' + id, id: D.creature, name: D.name, x: r ? r.x : Mo.spot.x + D.at.dx, z: r ? r.z : Mo.spot.z + D.at.dz }); } return out; }
  function state(id) { const r = R[id]; return { want: want(id), built: !!r, visible: !!(r && r.g.visible && r.g.parent && r.g.parent.visible), x: r ? r.x : null, z: r ? r.z : null, clip: r && r.I ? r.I.key : null, parent: r && r.g.parent ? r.g.parent.name : null }; }
  if (typeof BasementMap !== 'undefined' && BasementMap.setReader) BasementMap.setReader(pins);
  return { CFG: C, tick, pins, state, want };
})();

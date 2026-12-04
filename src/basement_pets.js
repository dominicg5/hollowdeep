/* ---------- Pets and beasts in the Basement (Dominic 4 Dec 2026: "I should see my mole in the basement when he is unequipped" / "If I have a captured beast in my inventory they should be showing in my basement")
   The Basement meadow (src/basement.js) is where kept pets and captured beasts live. Who stands there:
     - the Mole (a COMPANIONS row with basement: true) when he is owned but NOT equipped in the Character tab's Pet slot, and
     - every Tether Beast she owns (Beasts.owned(), one per copy) except the one equipped in the Pet slot ('beast:<uid>'). Being in an active or idle beast slot does NOT hide a
       beast here: nothing else in the game draws an assigned beast, so the meadow shows every owned copy (BASEMENT_PETS.BEASTS.hideAssigned = false switches that rule).
   Each stands at its own spot (SPOTS: well apart, off the ladder; bosses on the big rear spots), idling on its Idle clip with its own model, wandering a little (WANDER)
   and turning to face her when she is near. At most BEASTS.cap beasts at a time (highest first: bosses, then level). Sizes are clamped to SIZE (metres).
   Lazy: nothing is loaded or built until she is in the meadow (CharView's meadow frame calls BasementPets.tick): each species' GLB loads once (Creatures.load, cached) into
   one template, and every copy is a Creatures.clone of it (shared geometry + materials, own skeleton and mixer), added to the meadow's group so it hides with the meadow.
   It re-reads the roster whenever it changes (capture, release, equip, unequip) so the meadow follows at once. BasementMap reads the pins from BasementPets.pins().
   API: BasementPets.tick(Mo, dt, gnd) / pins() / list() / state(key) / want(id) / CFG. ---------- */
const BASEMENT_PETS = {
  V: 2,
  // companion id (a key of EQUIP_CFG.COMPANIONS) -> where and how he stands. at = metres from her arrival spot (the sky ladder's foot: +x right, +z into the meadow, the ladder at z -0.62)
  RESIDENTS: {
    mole: { creature: 'mole_pet', name: 'Mole', at: { dx: 0.95, dz: 2.1 }, scale: 1, clip: 'idle', lookAtHer: true, wander: false },
  },
  // the tamed Tether Beasts (Beasts.owned())
  BEASTS: { on: true, cap: 12, hideEquipped: true, hideAssigned: false, order: ['boss', 'level', 'uid'] },
  // metres tall in the meadow: a species is clamped to [minH, maxH] (bosses to bossMaxH); the creature rows' own heights are the map's sizes
  SIZE: { minH: 0.5, maxH: 1.5, bossMaxH: 1.9 },
  // beast spots, metres from her arrival spot, in the order they are given out (big: roomy rear spots, bosses take these first). >= 2 m apart, none on the ladder (x 0, z -0.62)
  SPOTS: [
    { dx: -1.7, dz: 1.4 }, { dx: 2.3, dz: 0.3 }, { dx: -2.7, dz: -1.3 }, { dx: 3.5, dz: -1.9 }, { dx: -1.8, dz: -3.5 }, { dx: 1.6, dz: -3.5 }, { dx: -4.0, dz: 2.0 }, { dx: 4.0, dz: 2.4 },
    { dx: -4.2, dz: -5.5, big: true }, { dx: 4.2, dz: -5.5, big: true }, { dx: 0, dz: -8.0, big: true }, { dx: -7.0, dz: -3.0, big: true }, { dx: 7.0, dz: -3.0, big: true }, { dx: -3.5, dz: -10.0, big: true }, { dx: 3.5, dz: -10.0, big: true },
  ],
  // wandering: some of the time a beast ambles to a point within r of its spot on its Walk clip, then idles again
  WANDER: { r: 0.9, speed: 0.45, idleS: [2.5, 7], walkChance: 0.55, walkRate: 0.7 },
  LOOK_R: 14,      // m: within this a standing beast turns to look at her; further away it keeps its heading
  TURN: 2.6,       // rad / s
  SHADOW: true,
};
const BasementPets = (() => {
  const C = BASEMENT_PETS, R = {}, TPL = {}, LOADING = {}; // R[key] = a resident { key, kind, g, I, ... }; TPL[species] = its template instance (never in the scene)
  let sig = '', LIST = [];
  const eqId = () => (typeof Equip !== 'undefined' && Equip.state && Equip.state().companion ? Equip.state().companion.id : null);
  const want = (id) => typeof Equip !== 'undefined' && !!C.RESIDENTS[id] && Equip.ownedCompanions().some((d) => d.id === id) && !Equip.companionOn(id);
  // who should be in the meadow now: [{ key, kind: 'pet' | 'beast', id (creature), name, boss, lv, uid }]; recomputed only when the roster changes
  function list() { const B = typeof Beasts !== 'undefined' ? Beasts : null, eq = eqId(), own = B && C.BEASTS.on ? B.owned() : [];
    const s = [eq, C.BEASTS.cap, ...Object.keys(C.RESIDENTS).filter(want), ...own.map((q) => q.uid + ':' + q.id + (C.BEASTS.hideAssigned && B.where(q.uid) ? '*' : ''))].join('|'); if (s === sig) return LIST; sig = s;
    const out = Object.keys(C.RESIDENTS).filter(want).map((id) => ({ key: 'pet:' + id, kind: 'pet', id: C.RESIDENTS[id].creature, name: C.RESIDENTS[id].name, comp: id }));
    const bs = own.filter((q) => !(C.BEASTS.hideEquipped && eq === 'beast:' + q.uid) && !(C.BEASTS.hideAssigned && B.where(q.uid))).map((q) => ({ key: 'beast:' + q.uid, kind: 'beast', id: q.id, uid: q.uid, name: B.name(q.id), boss: !!(B.STATS[q.id] && B.STATS[q.id].boss), lv: B.level(q) }));
    const ord = { boss: (a, b) => (b.boss ? 1 : 0) - (a.boss ? 1 : 0), level: (a, b) => b.lv - a.lv, uid: (a, b) => a.uid - b.uid };
    bs.sort((a, b) => { for (const k of C.BEASTS.order) { const d = ord[k](a, b); if (d) return d; } return 0; });
    LIST = out.concat(bs.slice(0, Math.max(0, C.BEASTS.cap))); return LIST; }
  // ---- building (lazy)
  function template(id) { if (TPL[id]) return TPL[id]; if (typeof Creatures === 'undefined' || !Creatures.get(id)) return null;
    if (!Creatures.ready(id)) { if (!LOADING[id]) { LOADING[id] = 1; Creatures.load(id).catch(() => { LOADING[id] = 2; }); } return null; }
    return (TPL[id] = Creatures.make(id, { screenEnc: true })); }
  function dress(g, I) { I.root.traverse((n) => { if (n.isMesh) { n.castShadow = !!C.SHADOW; n.receiveShadow = false; } }); g.add(I.root); }
  function build(e, Mo) { let I = null, g = new THREE.Group(), sc = 1;
    if (e.kind === 'pet') { const D = C.RESIDENTS[e.comp]; if (typeof NpcModels === 'undefined' || typeof Creatures === 'undefined') return null; NpcModels.make(D.creature); if (!Creatures.ready(D.creature)) return null;
      I = Creatures.make(D.creature, { screenEnc: true }); if (!I) return null; I.key = null; sc = D.scale || 1; g.name = 'basementPet_' + e.comp; }
    else { const T = template(e.id); if (!T) return null; I = Creatures.clone(T); const h = (T.def && T.def.height) || 1, Z = C.SIZE, want = Math.max(Z.minH, Math.min(e.boss ? Z.bossMaxH : Z.maxH, h)); sc = want / h; g.name = 'basementBeast_' + e.uid; }
    dress(g, I); g.scale.setScalar(sc); Mo.g.add(g); if (e.kind === 'pet') { if (typeof NpcModels !== 'undefined') NpcModels.play(I, C.RESIDENTS[e.comp].clip || 'idle'); }
    const r = { key: e.key, kind: e.kind, id: e.id, name: e.name, boss: !!e.boss, g, I, spot: -1, x: 0, z: 0, hx: 0, hz: 0, yaw: Math.PI, mode: 'idle', t: 1 + Math.random() * 3, scale: sc, walk: !!(e.kind === 'beast' && I.def && I.def.clips && I.clips[I.def.clips.walk]), look: e.kind === 'pet' ? !!C.RESIDENTS[e.comp].lookAtHer : true, wander: e.kind === 'beast' && C.WANDER.walkChance > 0 };
    return r; }
  // a free spot for a resident (stays with it until it leaves); bosses want the big rear ones
  function place(r, Mo) { if (r.kind === 'pet') { const D = C.RESIDENTS[r.key.slice(4)]; r.hx = r.x = Mo.spot.x + D.at.dx; r.hz = r.z = Mo.spot.z + D.at.dz; return; }
    const used = new Set(Object.values(R).map((q) => q.spot)), S = C.SPOTS; let i = -1;
    for (let k = 0; k < S.length && i < 0; k++) if (!used.has(k) && (r.boss ? S[k].big : !S[k].big)) i = k;
    for (let k = 0; k < S.length && i < 0; k++) if (!used.has(k)) i = k;
    if (i < 0) i = S.length - 1; r.spot = i; r.hx = r.x = Mo.spot.x + S[i].dx; r.hz = r.z = Mo.spot.z + S[i].dz; }
  function drop(key) { const r = R[key]; if (!r) return; if (r.g.parent) r.g.parent.remove(r.g); try { r.I.mixer.stopAllAction(); } catch (e) {} delete R[key]; }
  function turn(r, to, dt) { let d = to - r.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); r.yaw += Math.max(-C.TURN * dt, Math.min(C.TURN * dt, d)); }
  function think(r, gnd, dt) { const W = C.WANDER, near = gnd && isFinite(gnd.x) && Math.hypot(gnd.x - r.x, gnd.z - r.z) < C.LOOK_R;
    if (r.mode === 'walk') { const dx = r.tx - r.x, dz = r.tz - r.z, d = Math.hypot(dx, dz), st = W.speed * dt; if (d <= st) { r.x = r.tx; r.z = r.tz; r.mode = 'idle'; r.t = W.idleS[0] + Math.random() * (W.idleS[1] - W.idleS[0]); } else { r.x += dx / d * st; r.z += dz / d * st; turn(r, Math.atan2(dx, dz), dt * 2); } return; }
    if (near && r.look) turn(r, Math.atan2(gnd.x - r.x, gnd.z - r.z), dt);
    r.t -= dt; if (r.t <= 0) { if (r.wander && r.walk && Math.random() < W.walkChance) { const a = Math.random() * Math.PI * 2, rr = W.r * (0.4 + 0.6 * Math.random()); r.tx = r.hx + Math.cos(a) * rr; r.tz = r.hz + Math.sin(a) * rr; r.mode = 'walk'; } else r.t = W.idleS[0] + Math.random() * (W.idleS[1] - W.idleS[0]); } }
  function pose(r, dt) { const I = r.I, D = I.def || {}, cl = D.clips || {}; if (r.kind === 'beast') { const nm = r.mode === 'walk' ? cl.walk : cl.idle; if (nm && I.clips[nm] && I.key !== nm) { I.play(nm); I.key = nm; if (I.act) I.act.timeScale = 1; } if (r.mode === 'walk' && I.act) I.act.timeScale = C.WANDER.walkRate; I.mixer.update(dt); }
    else if (typeof Mole !== 'undefined' && Mole.mix) Mole.mix(I, dt); else I.mixer.update(dt); }
  function tick(Mo, dt, gnd) { if (!Mo || !Mo.spot) return; const L = list(), keep = new Set(L.map((e) => e.key));
    for (const k of Object.keys(R)) if (!keep.has(k) || R[k].g.parent !== Mo.g) drop(k);
    for (const e of L) { let r = R[e.key]; if (!r) { r = build(e, Mo); if (!r) continue; place(r, Mo); R[e.key] = r; }
      r.g.visible = true; think(r, gnd, dt); r.g.position.set(r.x, 0, r.z); r.g.rotation.y = r.yaw; pose(r, dt); } }
  // the Basement map's pins: everyone standing in the meadow (built or not yet)
  function pins() { const HM = typeof CharView !== 'undefined' && CharView.HM, Mo = HM && HM.bsM; if (!Mo || !Mo.spot) return []; return list().map((e) => { const r = R[e.key]; let x, z; if (r) { x = r.x; z = r.z; } else if (e.kind === 'pet') { const D = C.RESIDENTS[e.comp]; x = Mo.spot.x + D.at.dx; z = Mo.spot.z + D.at.dz; } else return null; return { uid: e.key, id: e.id, name: e.name, x, z }; }).filter(Boolean); }
  function state(key) { const r = R[key]; return { want: list().some((e) => e.key === key), built: !!r, visible: !!(r && r.g.visible && r.g.parent && r.g.parent.visible), x: r ? r.x : null, z: r ? r.z : null, clip: r && r.I ? (r.kind === 'pet' ? r.I.key : r.I.key) : null, mode: r ? r.mode : null, scale: r ? r.scale : null, spot: r ? r.spot : null, parent: r && r.g.parent ? r.g.parent.name : null }; }
  if (typeof BasementMap !== 'undefined' && BasementMap.setReader) BasementMap.setReader(pins);
  return { CFG: C, tick, pins, list, state, want, get built() { return Object.keys(R); } };
})();

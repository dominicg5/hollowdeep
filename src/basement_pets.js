/* ---------- Pets and beasts in the Basement (Dominic 4 Dec 2026: "I should see my mole in the basement when he is unequipped" / "If I have a captured beast in my inventory they should be showing in my basement" /
   "mimic the same theme" as the Attack Playground / "have them freely roaming the entire basement")
   The Basement meadow (src/basement.js) is where kept pets and captured beasts live. Who is there:
     - the Mole (a COMPANIONS row with basement: true) when he is owned but NOT equipped in the Character tab's merged open slot, and
     - EVERY Tether Beast she owns (Beasts.owned(), one per copy) except a beast equipped in an open companion slot ('beast:<uid>' / Beasts.activeUid); no cap (BEASTS.ceiling is a safety stop only).
       A beast in an idle slot does NOT hide (nothing else draws one); equipped pets and beasts follow her on the Explore map (src/companion.js) so they are NOT here (BEASTS.hideFollowers; hideAssigned = true hides idle ones too).
   Every resident is simulated all the time she is in the meadow (a position, a heading, a hop target: a few numbers, no model), and ROAMS the whole walkable meadow: it idles a few
   seconds, then walks a hop (ROAM.hop metres) to a random point inside the painted wall, round the ladder and the rocks, keeping apart from the others, on its Walk / Idle clips;
   it turns to face her when she is near. Starting places: the first START.near sit in rings round the arrival spot (stable per beast, none on the ladder), the rest are scattered
   over the whole meadow from a per-beast seed.
   Models follow the Attack Playground's scheme (PLAYGROUND_COMBAT.LAZY / CULL, copied into this table and overridable here): the nearest LAZY.EAGER residents (within EAGER_M)
   load at once; every other one loads once it is within LAZY.LOAD_M of her (+ every metre the camera is pulled back past 7 m), at most LAZY.FETCHES species fetches at a time,
   nearest first. One template per species (Creatures.load, cached), every copy a Creatures.clone of it (shared geometry + materials, own skeleton + mixer), a few builds a frame.
   Once loaded it stays for the visit. Frame cost, as the Playground: a model outside the camera's view is hidden and its clips step every CULL.HIDDEN_EVERY frames (the dt adds
   up), one farther than CULL.FAR_M from the camera every CULL.FAR_EVERY frames. Sizes are clamped to SIZE (metres).
   The roster is re-read whenever it changes (capture, release, equip, unequip). BasementMap reads every resident's live position from BasementPets.pins().
   API: BasementPets.tick(Mo, dt, gnd, cam) / pins() / list() / state(key) / dist(key) / stats() / want(id) / CFG. A tap on a resident opens the pet view (PetView.open). ---------- */
const BASEMENT_PETS = {
  V: 3,
  // companion id (a key of EQUIP_CFG.COMPANIONS) -> where and how he stands. at = metres from her arrival spot (the sky ladder's foot: +x right, +z into the meadow, the ladder at z -0.62)
  RESIDENTS: {
    mole: { creature: 'mole_pet', name: 'Mole', at: { dx: 0.95, dz: 2.1 }, scale: 1, clip: 'idle', lookAtHer: true, roam: false },
  },
  // the tamed Tether Beasts (Beasts.owned()); ceiling = a safety stop, not a game limit
  TAP: { minPx: 38, pad: 0.6 }, // tap a resident: screen capsule radius = max(minPx, pad x her projected height)
  BEASTS: { on: true, ceiling: 60, hideEquipped: true, hideFollowers: true, hideAssigned: false, order: ['boss', 'level', 'uid'] },
  // metres tall in the meadow: a species is clamped to [minH, maxH] (bosses to bossMaxH); the creature rows' own heights are the map's sizes
  SIZE: { minH: 0.5, maxH: 1.5, bossMaxH: 1.9 },
  // where they start: the first `near` beasts in rings round the arrival spot (centre = metres from it; ring k has radius r0 + k * dR and a spot every `gap` m), spots inside a
  // `reserved` disc (her arrival spot, the ladder, the Mole) are skipped; the rest are scattered over the meadow (edgeM from the wall) from a seed made of their key
  START: { near: 14, centre: { dx: 0, dz: -2.5 }, r0: 3.0, dR: 2.7, gap: 2.5, edgeM: 6, reserved: [{ dx: 0, dz: 0, r: 1.8 }, { dx: 0, dz: -0.62, r: 2.6 }, { dx: 0.95, dz: 2.1, r: 1.9 }] },
  // roaming (metres, seconds): idle idleS, then (walkChance) a hop of hop m in a random direction to a point inside the wall (edgeM), not through the ladder (ladderClear) or a rock
  // (obsPad), keeping sepM from the others; speed m/s and Walk-clip rate are drawn per beast from the ranges
  ROAM: { speed: [0.7, 1.3], hop: [6, 36], idleS: [2, 8], walkChance: 0.85, edgeM: 3, ladderClear: 2.6, sepM: 1.5, obsPad: 0.5, walkRate: [0.8, 1.2], tries: 6 },
  // model loading + frame cost: the Attack Playground's own values (PLAYGROUND_COMBAT.LAZY / CULL), plus EAGER = the nearest n residents (within EAGER_M) load at once
  LAZY: Object.assign({ LOAD_M: 13, FETCHES: 2 }, typeof PLAYGROUND_COMBAT !== 'undefined' ? PLAYGROUND_COMBAT.LAZY : {}, { EAGER: 12, EAGER_M: 45 }),
  CULL: Object.assign({ HIDDEN_EVERY: 4, FAR_M: 16, FAR_EVERY: 2, PAD_M: 0.4 }, typeof PLAYGROUND_COMBAT !== 'undefined' ? PLAYGROUND_COMBAT.CULL : {}),
  BUILDS_PER_FRAME: 3,
  LOOK_R: 14,      // m: within this a standing resident turns to look at her
  TURN: 2.6,       // rad / s
  SHADOW: true,
};
const BasementPets = (() => {
  const C = BASEMENT_PETS, R = {}, TPL = {}, LOADING = {}, TAU = Math.PI * 2; // R[key] = a resident record (sim always, g / I once its model is built); TPL[species] = its template (never in the scene)
  let sig = '', LIST = [], fetching = 0, eagerT = 0, frame = 0, RINGS = null, RINGS_FOR = null;
  const ST = { stepped: 0, hidden: 0, shown: 0, built: 0 }; // last tick's counts (tests, perf notes)
  const eqId = () => (typeof Equip !== 'undefined' && Equip.state && Equip.state().companion ? Equip.state().companion.id : null);
  const want = (id) => typeof Equip !== 'undefined' && !!C.RESIDENTS[id] && Equip.ownedCompanions().some((d) => d.id === id) && !Equip.companionOn(id) && !(id === 'mole' && typeof MoleSmith !== 'undefined' && MoleSmith.on());
  const rr = (a) => a[0] + Math.random() * (a[1] - a[0]);
  function seeded(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // who should be in the meadow now: [{ key, kind: 'pet' | 'beast', id (creature), name, boss, lv, uid }]; recomputed only when the roster changes
  function list() { const B = typeof Beasts !== 'undefined' ? Beasts : null, eq = eqId(), own = B && C.BEASTS.on ? B.owned() : [];
    const fl = C.BEASTS.hideFollowers && typeof Companion !== 'undefined' ? Companion.ids() : [], s = [eq, C.BEASTS.ceiling, fl.join(','), ...Object.keys(C.RESIDENTS).filter(want), ...own.map((q) => q.uid + ':' + q.id + (C.BEASTS.hideAssigned && B.where(q.uid) ? '*' : ''))].join('|'); if (s === sig) return LIST; sig = s;
    const out = Object.keys(C.RESIDENTS).filter(want).map((id) => ({ key: 'pet:' + id, kind: 'pet', id: C.RESIDENTS[id].creature, name: C.RESIDENTS[id].name, comp: id }));
    const bs = own.filter((q) => !(C.BEASTS.hideEquipped && eq === 'beast:' + q.uid) && !fl.includes(q.uid) && !(C.BEASTS.hideAssigned && B.where(q.uid))).map((q) => ({ key: 'beast:' + q.uid, kind: 'beast', id: q.id, uid: q.uid, name: B.name(q.id), boss: !!(B.STATS[q.id] && B.STATS[q.id].boss), lv: B.level(q) }));
    const ord = { boss: (a, b) => (b.boss ? 1 : 0) - (a.boss ? 1 : 0), level: (a, b) => b.lv - a.lv, uid: (a, b) => a.uid - b.uid };
    bs.sort((a, b) => { for (const k of C.BEASTS.order) { const d = ord[k](a, b); if (d) return d; } return 0; });
    LIST = out.concat(bs.slice(0, Math.max(0, C.BEASTS.ceiling))); return LIST; }
  // ---- the meadow's geometry
  const ladderAt = (Mo) => (typeof BASEMENT_CFG !== 'undefined' ? { x: BASEMENT_CFG.EXIT.x, z: BASEMENT_CFG.EXIT.z } : { x: Mo.spot.x, z: Mo.spot.z - 0.62 });
  const roamR = (Mo) => Mo.walkR - C.ROAM.edgeM;
  function segHits(ax, az, bx, bz, cx, cz, r) { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cz - az) * dz) / L2)); return Math.hypot(ax + dx * t - cx, az + dz * t - cz) < r; }
  function blocked(Mo, ax, az, bx, bz) { const W = C.ROAM, L = ladderAt(Mo); if (segHits(ax, az, bx, bz, L.x, L.z, W.ladderClear)) return true; for (const o of Mo.obs || []) if (segHits(ax, az, bx, bz, o.x, o.z, o.r + W.obsPad)) return true; return false; }
  // ring spots round the arrival spot, nearest ring first (absolute meadow metres), memoised per meadow
  function rings(Mo) { if (RINGS && RINGS_FOR === Mo) return RINGS; const S = C.START, out = [], cx = Mo.spot.x + S.centre.dx, cz = Mo.spot.z + S.centre.dz;
    for (let k = 0; out.length < S.near + 6 && k < 8; k++) { const r = S.r0 + k * S.dR, n = Math.max(3, Math.floor(TAU * r / S.gap)), off = (k % 2) * 0.5;
      for (let i = 0; i < n; i++) { const a = (i + off) / n * TAU, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (S.reserved.some((q) => Math.hypot(x - (Mo.spot.x + q.dx), z - (Mo.spot.z + q.dz)) < q.r)) continue; if (Math.hypot(x, z) > roamR(Mo)) continue; out.push({ x, z, big: k >= 1 }); } }
    RINGS_FOR = Mo; return (RINGS = out); }
  function startPos(r, Mo, n) { if (r.kind === 'pet') { const D = C.RESIDENTS[r.key.slice(4)]; return [Mo.spot.x + D.at.dx, Mo.spot.z + D.at.dz]; }
    const S = C.START, taken = new Set(Object.values(R).map((q) => q.spot)); if (n < S.near) { const sp = rings(Mo); let i = -1;
      for (let k = 0; k < sp.length && i < 0; k++) if (!taken.has(k) && (r.boss ? sp[k].big : !sp[k].big)) i = k; for (let k = 0; k < sp.length && i < 0; k++) if (!taken.has(k)) i = k; if (i >= 0) { r.spot = i; return [sp[i].x, sp[i].z]; } }
    const rnd = seeded(r.key), RR = Mo.walkR - S.edgeM, L = ladderAt(Mo); for (let t = 0; t < 30; t++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * RR, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.hypot(x - L.x, z - L.z) < C.ROAM.ladderClear + 1) continue; if ((Mo.obs || []).some((o) => Math.hypot(x - o.x, z - o.z) < o.r + C.ROAM.obsPad + 0.5)) continue; return [x, z]; }
    return [Mo.spot.x, Mo.spot.z + 4]; }
  function rec(e, Mo, n) { const rnd = seeded(e.key + 'r'), r = { key: e.key, kind: e.kind, id: e.id, name: e.name, boss: !!e.boss, comp: e.comp, uid: e.uid, spot: -1, x: 0, z: 0, yaw: rnd() * TAU, mode: 'idle', t: 0.5 + rnd() * 4, tx: 0, tz: 0, spd: C.ROAM.speed[0] + rnd() * (C.ROAM.speed[1] - C.ROAM.speed[0]), rate: C.ROAM.walkRate[0] + rnd() * (C.ROAM.walkRate[1] - C.ROAM.walkRate[0]),
      roam: e.kind === 'beast' || !!C.RESIDENTS[e.comp].roam, look: e.kind === 'pet' ? !!C.RESIDENTS[e.comp].lookAtHer : true, g: null, I: null, h: 1, eager: e.kind === 'pet', acc: 0, cn: 0, shown: false, scale: 1, walk: false };
    [r.x, r.z] = startPos(r, Mo, n); r.hx = r.x; r.hz = r.z; return r; }
  // ---- the sim: idle, then a hop to a random point over the meadow
  function turn(r, to, dt, k) { let d = to - r.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); const m = C.TURN * (k || 1) * dt; r.yaw += Math.max(-m, Math.min(m, d)); }
  function pickHop(r, Mo) { const W = C.ROAM, RR = roamR(Mo); for (let t = 0; t < W.tries; t++) { const a = Math.random() * TAU, d = rr(W.hop); let x = r.x + Math.cos(a) * d, z = r.z + Math.sin(a) * d, L = Math.hypot(x, z); if (L > RR) { x *= RR / L; z *= RR / L; } if (Math.hypot(x - r.x, z - r.z) < 2) continue; if (blocked(Mo, r.x, r.z, x, z)) continue; r.tx = x; r.tz = z; return true; } return false; }
  function think(r, gnd, dt, Mo) { const W = C.ROAM;
    if (r.mode === 'walk') { const dx = r.tx - r.x, dz = r.tz - r.z, d = Math.hypot(dx, dz), st = r.spd * dt; if (d <= st) { r.x = r.tx; r.z = r.tz; r.mode = 'idle'; r.t = rr(W.idleS); } else { r.x += dx / d * st; r.z += dz / d * st; turn(r, Math.atan2(dx, dz), dt, 2.2); } return; }
    if (r.look && gnd && isFinite(gnd.x) && Math.hypot(gnd.x - r.x, gnd.z - r.z) < C.LOOK_R) turn(r, Math.atan2(gnd.x - r.x, gnd.z - r.z), dt);
    r.t -= dt; if (r.t <= 0) { if (r.roam && Math.random() < W.walkChance && pickHop(r, Mo)) r.mode = 'walk'; else r.t = rr(W.idleS); } }
  // keep apart from each other, off the ladder and the rocks (positions only)
  function apart(Mo, rs) { const W = C.ROAM, L = ladderAt(Mo), n = rs.length;
    for (let a = 0; a < n; a++) { const A = rs[a]; for (let b = a + 1; b < n; b++) { const B = rs[b], dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz); if (d < W.sepM && d > 1e-4) { const p = (W.sepM - d) / 2 / d; if (A.roam || A.mode === 'walk') { A.x -= dx * p; A.z -= dz * p; } if (B.roam || B.mode === 'walk') { B.x += dx * p; B.z += dz * p; } } }
      let dx = A.x - L.x, dz = A.z - L.z, d = Math.hypot(dx, dz); if (d < W.ladderClear && d > 1e-4) { A.x = L.x + dx / d * W.ladderClear; A.z = L.z + dz / d * W.ladderClear; }
      if (A.roam) for (const o of Mo.obs || []) { dx = A.x - o.x; dz = A.z - o.z; d = Math.hypot(dx, dz); const m = o.r + W.obsPad; if (d < m && d > 1e-4) { A.x = o.x + dx / d * m; A.z = o.z + dz / d * m; } } } }
  // ---- models (lazy)
  function template(id) { if (TPL[id]) return TPL[id]; if (typeof Creatures === 'undefined' || !Creatures.get(id)) return null; return Creatures.ready(id) ? (TPL[id] = Creatures.make(id, { screenEnc: true })) : null; }
  function fetchSpecies(id, lazy) { if (LOADING[id] || typeof Creatures === 'undefined' || !Creatures.get(id) || Creatures.ready(id)) return; LOADING[id] = 1; if (lazy) fetching++; const done = (bad) => { if (lazy) fetching = Math.max(0, fetching - 1); LOADING[id] = bad ? 2 : 3; }; Creatures.load(id).then(() => done(false)).catch(() => done(true)); }
  function build(r, Mo) { let I = null; const g = new THREE.Group(); let sc = 1;
    if (r.kind === 'pet') { const D = C.RESIDENTS[r.comp]; if (typeof NpcModels === 'undefined' || typeof Creatures === 'undefined') return false; NpcModels.make(D.creature); if (!Creatures.ready(D.creature)) return false;
      I = Creatures.make(D.creature, { screenEnc: true }); if (!I) return false; I.key = null; sc = D.scale || 1; g.name = 'basementPet_' + r.comp; r.h = (Creatures.get(D.creature) || {}).height || (typeof NPC_MODELS !== 'undefined' && NPC_MODELS[D.creature] && NPC_MODELS[D.creature].height) || 0.78; }
    else { const T = template(r.id); if (!T) return false; I = Creatures.clone(T); const h = (T.def && T.def.height) || 1, Z = C.SIZE, w = Math.max(Z.minH, Math.min(r.boss ? Z.bossMaxH : Z.maxH, h)); sc = w / h; g.name = 'basementBeast_' + r.uid; r.h = w; r.walk = !!(I.def && I.def.clips && I.clips[I.def.clips.walk]); }
    I.root.traverse((n) => { if (n.isMesh) { n.castShadow = !!C.SHADOW; n.receiveShadow = false; n.frustumCulled = false; } }); g.add(I.root); g.scale.setScalar(sc); Mo.g.add(g); if (r.kind === 'pet' && typeof NpcModels !== 'undefined') NpcModels.play(I, C.RESIDENTS[r.comp].clip || 'idle');
    g.userData.tap = () => { if (typeof PetView !== 'undefined') PetView.open(r.kind === 'pet' ? { kind: r.comp } : { kind: 'beast', uid: r.uid }); }; /* (a tap on him in the meadow opens the pet view: Character's homeTap runs userData.tap) */
    r.g = g; r.I = I; r.scale = sc; r.h = r.kind === 'pet' ? r.h * sc : r.h; return true; }
  function drop(key) { const r = R[key]; if (!r) return; if (r.g) { if (r.g.parent) r.g.parent.remove(r.g); try { r.I.mixer.stopAllAction(); } catch (e) {} } delete R[key]; }
  function loadStep(Mo, rs, gnd, cam, dt) { const Z = C.LAZY, camD = cam ? Math.hypot(cam.position.x - gnd.x, cam.position.y, cam.position.z - gnd.z) : 7, R0 = Z.LOAD_M + Math.max(0, camD - 7), dist = (r) => Math.hypot(r.x - gnd.x, r.z - gnd.z);
    eagerT -= dt; if (eagerT <= 0) { eagerT = 0.5; for (const r of rs) r.eager = r.kind === 'pet'; rs.filter((r) => r.kind === 'beast').sort((a, b) => dist(a) - dist(b)).slice(0, Z.EAGER).forEach((r) => { if (dist(r) < Z.EAGER_M) r.eager = true; }); }
    const need = rs.filter((r) => !r.g && (r.eager || dist(r) < R0)).sort((a, b) => dist(a) - dist(b)); let builds = 0;
    for (const r of need) { if (r.kind === 'beast' && !TPL[r.id]) { if (Creatures.ready(r.id)) template(r.id); else if (r.eager) fetchSpecies(r.id, false); else if (fetching < Z.FETCHES) fetchSpecies(r.id, true); }
      if (builds < C.BUILDS_PER_FRAME && (r.kind === 'pet' || TPL[r.id]) && build(r, Mo)) builds++; } }
  // ---- frame cost (the Playground's pgaCull): outside the view = hidden + clips every HIDDEN_EVERY frames; far = every FAR_EVERY; the dt adds up so timing holds
  const _F = typeof THREE !== 'undefined' ? new THREE.Frustum() : null, _M = typeof THREE !== 'undefined' ? new THREE.Matrix4() : null, _S = typeof THREE !== 'undefined' ? new THREE.Sphere() : null;
  function cullStep(r, dt, cam, K) { if (!cam || !K) { r.I.model.visible = true; r.shown = true; return dt; }
    _S.center.set(r.x, r.h / 2, r.z); _S.radius = Math.max(r.h * 0.75, 0.5) + (K.PAD_M || 0.4); const vis = _F.intersectsSphere(_S); r.I.model.visible = vis; r.shown = vis;
    r.acc += dt; r.cn++; const every = !vis ? K.HIDDEN_EVERY || 4 : Math.hypot(r.x - cam.position.x, r.h / 2 - cam.position.y, r.z - cam.position.z) > (K.FAR_M || 16) ? K.FAR_EVERY || 2 : 1; if (r.cn % every) return 0; const d = r.acc; r.acc = 0; return d; }
  function pose(r, md) { const I = r.I; if (r.kind === 'beast') { const cl = (I.def && I.def.clips) || {}, nm = r.mode === 'walk' && r.walk ? cl.walk : cl.idle; if (nm && I.clips[nm] && I.key !== nm) { I.play(nm); I.key = nm; } if (I.act) I.act.timeScale = r.mode === 'walk' ? r.rate : 1; if (md > 0) I.mixer.update(md); }
    else if (md > 0) { if (typeof Mole !== 'undefined' && Mole.mix) Mole.mix(I, md); else I.mixer.update(md); } }
  function tick(Mo, dt, gnd, cam) { if (!Mo || !Mo.spot) return; frame++; dt = Math.min(dt || 0, 0.1); const L = list(), keep = new Set(L.map((e) => e.key));
    for (const k of Object.keys(R)) if (!keep.has(k) || (R[k].g && R[k].g.parent !== Mo.g)) drop(k);
    let n = Object.keys(R).length; for (const e of L) if (!R[e.key]) R[e.key] = rec(e, Mo, n++);
    const rs = L.map((e) => R[e.key]); for (const r of rs) think(r, gnd, dt, Mo); apart(Mo, rs);
    if (gnd && isFinite(gnd.x)) loadStep(Mo, rs, gnd, cam, dt);
    if (cam && _F) { cam.updateMatrixWorld(); _M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _F.setFromProjectionMatrix(_M); }
    ST.stepped = ST.hidden = ST.shown = ST.built = 0;
    for (const r of rs) { if (!r.g) continue; ST.built++; r.g.visible = true; r.g.position.set(r.x, 0, r.z); r.g.rotation.y = r.yaw; const md = cullStep(r, dt, cam, C.CULL); if (r.shown) ST.shown++; else ST.hidden++; if (md > 0) ST.stepped++; pose(r, md); } }
  // the Basement map's pins: every resident's live position (built or not)
  function pins() { return list().map((e) => { const r = R[e.key]; return r ? { uid: e.key, id: e.id, name: e.name, x: r.x, z: r.z, boss: !!e.boss } : null; }).filter(Boolean); }
  function state(key) { const r = R[key]; return { want: list().some((e) => e.key === key), built: !!(r && r.g), visible: !!(r && r.g && r.g.parent && r.g.parent.visible), shown: !!(r && r.shown), x: r ? r.x : null, z: r ? r.z : null, h: r ? r.h : null, clip: r && r.I ? r.I.key : null, mode: r ? r.mode : null, scale: r && r.g ? r.scale : null, spot: r ? r.spot : null, parent: r && r.g && r.g.parent ? r.g.parent.name : null }; }
  function stats() { const rs = Object.values(R); return { n: rs.length, built: rs.filter((r) => r.g).length, species: Object.keys(TPL).length, fetching, loading: Object.keys(LOADING).filter((k) => LOADING[k] === 1).length, walking: rs.filter((r) => r.mode === 'walk').length, stepped: ST.stepped, hidden: ST.hidden, shown: ST.shown }; }
  // Combat level + Bond stars above each beast (no health bar). Bound to the home canvas; dropped when she leaves the meadow.
  function tags(rs, cam) { let L = document.getElementById('bdTags');
    const on = !!(typeof Basement !== 'undefined' && Basement.area && Basement.area() === 'basement' && cam);
    if (!on) { if (L) L.remove(); return; }
    if (!L) { L = document.createElement('div'); L.id = 'bdTags'; L.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;overflow:visible;pointer-events:none;z-index:8'; const w = document.getElementById('charWrap') || document.body; w.appendChild(L); if (w !== document.body && getComputedStyle(w).position === 'static') w.style.position = 'relative'; }
    const cv = (L.parentNode && L.parentNode.querySelector('canvas')) || document.querySelector('#charWrap canvas'), cr = cv && cv.getBoundingClientRect(), hr = L.parentNode.getBoundingClientRect();
    if (!cr) return; const ox = cr.left - hr.left, oy = cr.top - hr.top, seen = new Set();
    for (const r of rs) { if (r.kind !== 'beast' || !r.shown || !r.g) continue; const p = new THREE.Vector3(r.x, (r.h || 1) + 0.18, r.z).project(cam); if (p.z > 1 || p.z < -1) continue;
      const x = ox + (p.x + 1) / 2 * cr.width, y = oy + (1 - p.y) / 2 * cr.height, key = r.key; seen.add(key);
      let el = L.querySelector('[data-tag="'+key+'"]'); if (!el) { el = document.createElement('div'); el.className = 'bdTag'; el.dataset.tag = key; L.appendChild(el); }
      const lv = r.lv != null ? r.lv : (typeof Beasts !== 'undefined' && r.uid ? Beasts.level(r.uid) : '');
      const stars = (typeof BeastBond !== 'undefined' && r.uid) ? BeastBond.starsHtml(BeastBond.xpOf(r.uid), { size: 14 }) : '';
      const html = `<span class="lv">Lv ${lv}</span>${stars}`; if (el._h !== html) { el._h = html; el.innerHTML = html; }
      el.style.left = x.toFixed(1)+'px'; el.style.top = y.toFixed(1)+'px'; }
    for (const el of [...L.children]) if (!seen.has(el.dataset.tag)) el.remove(); }
  if (typeof BasementMap !== 'undefined' && BasementMap.setReader) BasementMap.setReader(pins);
  // a tap in the meadow: the resident under the finger, by a fitted screen capsule (feet to head, padded, never thinner than TAP.minPx), so it wins over the floor, the walls and tap-to-walk
  const _v = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;
  function pick(cx, cy, cam, canvas) { if (!cam || !canvas || !_v || !(typeof Basement !== 'undefined' && Basement.area && Basement.area() === 'basement')) return null; const T = C.TAP || { minPx: 38, pad: 0.6 }, cr = canvas.getBoundingClientRect(); let best = null, bd = 1e9;
    const scr = (y, g) => { _v.set(0, 0, 0); g.localToWorld(_v); _v.y += y; _v.project(cam); return _v.z > 1 || _v.z < -1 ? null : [cr.left + (_v.x + 1) / 2 * cr.width, cr.top + (1 - _v.y) / 2 * cr.height]; };
    for (const k of Object.keys(R)) { const r = R[k]; if (!r.g || !r.shown || !r.g.parent || !r.g.parent.visible) continue; r.g.updateMatrixWorld(true); const a = scr(0, r.g), b = scr(r.h || 1, r.g); if (!a || !b) continue;
      const vx = b[0] - a[0], vy = b[1] - a[1], L = Math.hypot(vx, vy), u = Math.max(0, Math.min(1, ((cx - a[0]) * vx + (cy - a[1]) * vy) / (L * L || 1))), rad = Math.max(T.minPx, L * T.pad), d = Math.hypot(a[0] + vx * u - cx, a[1] + vy * u - cy);
      if (d < rad && d < bd) { bd = d; best = k; } }
    return best; }
  function tapAt(cx, cy, cam, canvas) { const k = pick(cx, cy, cam, canvas), r = k && R[k]; if (!r || !r.g.userData.tap) return false; r.g.userData.tap(); return true; }
  const tick0 = tick; // wrap: draw tags after the models have been posed this frame
  let seenG = null; // her last walker + when the meadow last ticked (dist)
  const dist = (key) => { const r = R[key]; return r && seenG && seenG.g && typeof performance !== 'undefined' && performance.now() - seenG.t < 1500 && isFinite(seenG.g.x) ? Math.hypot(r.x - seenG.g.x, r.z - seenG.g.z) : null; }; // metres from her to a resident (null when she is not in the meadow)
  function tickAll(Mo, dt, gnd, cam) { seenG = { g: gnd, t: typeof performance !== 'undefined' ? performance.now() : 0 }; tick0(Mo, dt, gnd, cam); try { tags(list().map((e) => R[e.key]).filter(Boolean), cam); } catch (e) { console.error(e); } }
  return { CFG: C, tick: tickAll, pick, tapAt, pins, list, state, dist, stats, want, get built() { return Object.keys(R).filter((k) => R[k].g); }, get keys() { return Object.keys(R); }, rec: (k) => R[k] };
})();

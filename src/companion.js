/* ---------- Companions on the Explore map and on the Ledge (Dominic 4 Dec 2026: "whatever beast or pet is equipped to my character should be following me around the map"; 6 Dec: "In my ledge my beasts/pets should still be following me").
   Who follows (COMPANION_CFG.FOLLOW), in this order, at most FOLLOW.max, one copy of each:
     - the merged open slot (S.eq.companion): 'beast:<uid>' = a tamed Tether Beast, drawn here (kept in sync with Beasts.activeUid(0)). 'mole' = the Mole, who already follows through src/pet_mole.js
       (it is listed here with mole: true so the roster reads whole, but this module never draws or moves him);
     - the open Beast slots (Beasts.activeUid: slot 1 always, slots 2 and 3 at Combat Lv 100 / 220; a beast in the merged slot is the same as active[0], one copy);
     - idle slots only when FOLLOW.idleSlots is true (off: they are at work, not at her side).
   A follower keeps its beast's own model (Creatures.load / make / clone: one template per species, a clone per beast, fetched lazily, LOAD.fetches at a time) and its own clips
   (Walk / Run when it has one / Idle), sized to SIZE metres. It stays within TRAIL.leashM of her; past that it paths over the Explore nav grid (Explore.plan) or the Ledge floor (CharView.navPlan) to a spot TRAIL.gapM from
   her on its own side (slot k fans out by TRAIL.slotDeg), at her speed plus a catch-up (SPEED), slides round trees and rocks (or Ledge furniture), keeps TRAIL.sepM from the others and
   TRAIL.personalM from her (it steps aside, it has no body of her own to block: it is never a solid, never in a tap or occlusion ray). It idles and turns to her when she stops.
   She is not followed up a wall or aboard Mosby (it waits), and it pops up beside her (TELEPORT) when she jumps far in one frame (a tether, the Ledge, a door), is left farther than farM,
   or cannot get nearer for stuckS. Unequip / equip / a released beast change the roster within SYNC_S. Hidden in the Basement: BasementPets drops every beast Companion.follows(uid).
   API: tick(dt) sync() list() ids() follows(uid) state(key) stats() teleport(key?) hit(sx, sy) | CFG ---------- */
const COMPANION_CFG = {
  V: 1,
  FOLLOW: { petSlot: true, activeSlots: true, idleSlots: false, max: 4 },
  // metres tall beside her (before the map's body scale): a species is clamped to [minH, maxH] (bosses to bossMaxH)
  SIZE: { minH: 0.45, maxH: 1.1, bossMaxH: 1.5 },
  // metres: it starts to follow past leashM, settles at gapM (+ the slot's extra), keeps sepM from the others and personalM from her; slot k fans out slotDeg[k] degrees round her
  TRAIL: { leashM: 3.2, gapM: 2.2, slotDeg: [0, 40, -40, 0], slotExtraM: [0, 0.3, 0.3, 1.6], sepM: 1.1, personalM: 1.2, restM: 0.5, bodyR: 0.22 },
  // speeds as a share of her run speed (Explore.runSpeed): never slower than walkMin, never faster than runMax; the catch-up adds gain per second of distance past settle
  SPEED: { walkMin: 0.55, runMax: 1.25, gain: 1.4, runClipAt: 0.9, rateMin: 0.6, rateMax: 3.2, leadS: 0.5, turnK: 9, lookK: 3.5, lookR: 14 },
  // pops up beside her: she jumped more than jumpM in one frame, it is farther than farM, or could not close in for stuckS seconds (it spawns spawnM behind her)
  TELEPORT: { jumpM: 14, farM: 45, stuckS: 4, spawnM: 2.4, tries: 8 },
  PLAN: { everyS: 0.6, staggerS: 0.17 },
  LOAD: { fetches: 1, builds: 1 },
  CULL: { hiddenEvery: 4, padM: 0.8 },
  SYNC_S: 0.25,
  TAP_MIN_PX: 38, // smallest tap radius (px) round a follower's projected body
  TAP_PAD: 0.6, // tap radius as a share of her projected height (round the feet-to-head line)
  SHADOW: true,
};
const Companion = (() => {
  const C = COMPANION_CFG, R = {}, TPL = {}, LOADING = {}, TAU = Math.PI * 2;
  let LIST = [], sig = '', syncT = 0, fetching = 0, lastHer = null, herV = 0, herVx = 0, herVy = 0, frame = 0;
  const ST = { stepped: 0, hidden: 0 };
  const inLedge = () => typeof CharView !== 'undefined' && CharView.st && CharView.st.home && CharView.st.gnd;
  const onMap = () => typeof Explore !== 'undefined' && Explore.on;
  const live = () => onMap() || inLedge();
  const W = () => inLedge() ? 1 : Explore.WS, U = () => inLedge() ? 1 : Explore.WS * ((typeof CharView !== 'undefined' && CharView.EXK) || 1);
  const worldScene = () => { if (inLedge()) return CharView.scene || (CharView.rig && CharView.rig.root && CharView.rig.root.parent) || (CharView.HM && CharView.HM.g && CharView.HM.g.parent) || null; return (typeof M3 !== 'undefined' && M3.scene) || null; };
  const runSpeed = () => { if (inLedge()) { const G = CharView.GAIT, g = (CharView.st && CharView.st.gait) || 'run'; return (G && G[g] && G[g].v) || (G && G.run && G.run.v) || 3.7; } return Explore.runSpeed(); };
  const hAt = (x, y) => inLedge() ? ((CharView.st.gnd && CharView.st.gnd.y) || 0) : Explore.hAt(x, y);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const have = () => typeof Explore !== 'undefined' && typeof Beasts !== 'undefined' && typeof Creatures !== 'undefined' && typeof S !== 'undefined' && !!S;
  // ---- the roster
  function want() { const out = [], seen = new Set(), F = C.FOLLOW; if (typeof Beasts === 'undefined' || typeof S === 'undefined' || !S) return out;
    const add = (uid, src) => { if (uid == null || seen.has(uid) || out.length >= F.max) return; const q = Beasts.get(uid); if (!q || typeof Creatures === 'undefined' || !Creatures.get(q.id)) return; seen.add(uid);
      const T = Beasts.STATS[q.id] || {}; out.push({ key: 'beast:' + uid, uid, id: q.id, name: Beasts.name(q.id), boss: !!T.boss, src }); };
    const pc = S.eq && S.eq.companion;
    if (F.petSlot && pc === 'mole') out.push({ key: 'pet:mole', mole: true, id: 'mole_pet', name: 'Mole', src: 'pet' });
    else if (F.petSlot) { const m = /^beast:(\d+)$/.exec(pc || ''); if (m) add(+m[1], 'pet'); }
    if (F.activeSlots) for (let i = 0; i < 3; i++) add(Beasts.activeUid(i), 'active');
    if (F.idleSlots) for (const q of Beasts.idleBeasts()) add(q.uid, 'idle');
    return out; }
  const ids = () => want().filter((e) => !e.mole).map((e) => e.uid);
  const follows = (uid) => ids().includes(uid);
  function sync() { syncT = C.SYNC_S; const L = want(), s = L.map((e) => e.key).join('|'); if (s === sig) return LIST; sig = s; LIST = L;
    for (const k of Object.keys(R)) if (!L.some((e) => e.key === k)) drop(k);
    L.forEach((e, i) => { if (e.mole) return; if (!R[e.key]) R[e.key] = rec(e); R[e.key].slot = i; });
    return LIST; }
  function rec(e) { return { key: e.key, uid: e.uid, id: e.id, name: e.name, boss: e.boss, slot: 0, x: null, y: null, face: 0, mode: 'idle', path: null, pi: 0, goal: null, replan: 0, stuck: 0, chase: false, away: false, I: null, sc: 1, h: 1, clip: '', acc: 0, cn: 0, shown: false, spd: 0, hop: 0 }; }
  function drop(key) { const r = R[key]; if (!r) return; if (r.I) { if (r.I.root.parent) r.I.root.parent.remove(r.I.root); try { r.I.mixer.stopAllAction(); } catch (e) {} } delete R[key]; }
  function park() { for (const r of Object.values(R)) { if (r.I && r.I.root.parent) r.I.root.parent.remove(r.I.root); r.x = r.y = null; r.path = null; r.chase = false; r.stuck = 0; } lastHer = null; herV = herVx = herVy = 0; }
  // ---- models (lazy): the species is fetched when its beast is first wanted on the map; a clone is built a frame later
  function template(id) { if (TPL[id]) return TPL[id]; if (!Creatures.ready(id)) return null; const T = (TPL[id] = Creatures.make(id, { screenEnc: true }));
    const dpr = Math.min((typeof QUALITY !== 'undefined' && QUALITY.dpr) || 2, window.devicePixelRatio || 1); for (const m of T.mats || []) if (m.userData.uniforms && m.userData.uniforms.uRes) m.userData.uniforms.uRes.value.set(innerWidth * dpr, innerHeight * dpr); return T; }
  function fetchSpecies(id) { if (LOADING[id] || Creatures.ready(id) || fetching >= C.LOAD.fetches) return; LOADING[id] = 1; fetching++; const done = (bad) => { fetching = Math.max(0, fetching - 1); LOADING[id] = bad ? 2 : 3; }; Creatures.load(id).then(() => done(false)).catch(() => done(true)); }
  function build(r) { const sc = worldScene(); if (!sc) return false; const T = template(r.id); if (!T) return false; const I = Creatures.clone(T), D = I.def || T.def || {}, h0 = D.height || 1, Z = C.SIZE, hh = clamp(h0, Z.minH, r.boss ? Z.bossMaxH : Z.maxH);
    r.sc = hh / h0; r.h = hh; r.walkSpd = D.walkSpd || 0.45; r.cl = D.clips || {}; r.hasRun = !!(r.cl.run && I.clips[r.cl.run]); r.hasWalk = !!(r.cl.walk && I.clips[r.cl.walk]);
    I.root.traverse((n) => { if (n.isMesh) { n.castShadow = !!C.SHADOW && !n.userData.isInk; n.receiveShadow = false; n.frustumCulled = false; n.raycast = () => {}; } });
    I.root.scale.setScalar(U() * r.sc); I.root.visible = false; sc.add(I.root); r.I = I; r.clip = ''; return true; }
  function mount(r) { const sc = worldScene(); if (!r.I || !sc) return; if (r.I.root.parent !== sc) { if (r.I.root.parent) r.I.root.parent.remove(r.I.root); sc.add(r.I.root); } }
  // ---- placing
  const here = () => { if (inLedge()) { const G = CharView.st.gnd; return G ? [G.x, G.z] : null; } return Explore.here(); };
  function standable(x, y) { if (inLedge()) { const G = CharView.st.gnd; if (G && G.inb) return !!G.inb(x, y); if (G && G.bnd) { const B = G.bnd; return x >= B.X0 && x <= B.X1 && y >= B.Z0 && y <= B.Z1; } return true; } return Explore.clsAt(x, y) > 0; } /* (1 run, 2 climb, 3 bridge: anywhere she can be; 0 is blocked) */
  function collideAt(x, y, rad) { if (!inLedge()) return Explore.collide(x, y, rad); const G = CharView.st.gnd, obs = (G && G.obs) || (CharView.HM && CharView.HM.obs) || []; let cx = x, cy = y, hit = false;
    for (const o of obs) { const dx = cx - o.x, dy = cy - (o.z != null ? o.z : o.y), d = Math.hypot(dx, dy), rr = (o.r || 0) + rad; if (d < rr && d > 1e-6) { const k = rr / d; cx = o.x + dx * k; cy = (o.z != null ? o.z : o.y) + dy * k; hit = true; } else if (d < rr) { cx += rad; hit = true; } }
    if (G && G.inb && !G.inb(cx, cy)) { if (G.circR) { const L = Math.hypot(cx, cy), R = Math.max(0.2, G.circR - rad); if (L > R && L > 1e-6) { cx *= R / L; cy *= R / L; hit = true; } } else if (G.bnd) { const B = G.bnd, p = rad; cx = Math.max(B.X0 + p, Math.min(B.X1 - p, cx)); cy = Math.max(B.Z0 + p, Math.min(B.Z1 - p, cy)); hit = true; } }
    return [cx, cy, hit]; }
  function solidAt(x, y, rad) { if (!inLedge()) return Explore.solidAt(x, y, rad); const [cx, cy, hit] = collideAt(x, y, rad); return !!(hit && Math.hypot(cx - x, cy - y) > rad * 0.15); }
  function teleportNear(r, h, face) { const w = W(), T = C.TELEPORT, T2 = C.TRAIL, sl = (T2.slotDeg[r.slot % T2.slotDeg.length] || 0) * Math.PI / 180, extra = (T2.slotExtraM[r.slot % T2.slotExtraM.length] || 0);
    let best = null;
    for (let k = 0; k < T.tries && !best; k++) { const a = face + Math.PI + sl + (k % 2 ? 1 : -1) * Math.floor((k + 1) / 2) * 0.5, d = (T.spawnM + extra + k * 0.3) * w, x = h[0] + Math.sin(a) * d, y = h[1] + Math.cos(a) * d;
      if (standable(x, y) && !solidAt(x, y, T2.bodyR * w)) best = [x, y]; }
    if (!best) { if (inLedge()) best = [h[0], h[1]]; else { const q = Explore.reach(h[0], h[1]); best = [q[0], q[1]]; } }
    r.x = best[0]; r.y = best[1]; r.path = null; r.chase = false; r.stuck = 0; r.mode = 'idle'; r.face = Math.atan2(h[0] - r.x, h[1] - r.y); }
  function goTo(r, x, y) { if (inLedge()) { const P = CharView.navPlan(CharView.st.gnd, r.x, r.y, x, y); r.goal = [x, y]; r.path = P && P.pts && P.pts.length ? P.pts.map((p) => [p.x, p.z]) : [[x, y]]; r.pi = 0; return !!P; } const P = Explore.plan(r.x, r.y, x, y); r.goal = [x, y]; r.path = P && P.pts && P.pts.length ? P.pts.map((p) => [p[0], p[1]]) : [[x, y]]; r.pi = 0; return !!P; }
  function step(r, dt, spd) { if (!r.path || r.pi >= r.path.length) return 0; const w = W(); let left = spd * dt, moved = 0;
    while (left > 0 && r.pi < r.path.length) { const [tx, ty] = r.path[r.pi], dx = tx - r.x, dy = ty - r.y, d = Math.hypot(dx, dy); if (d < 1e-3) { r.pi++; continue; } const k = Math.min(1, left / d); r.x += dx * k; r.y += dy * k; left -= d * k; moved += d * k; turnTo(r, Math.atan2(dx, dy), dt, C.SPEED.turnK); if (k >= 1) r.pi++; else break; }
    const [cx, cy, hit] = collideAt(r.x, r.y, C.TRAIL.bodyR * w); if (hit) { r.x = cx; r.y = cy; const q = r.path[r.pi]; if (q && solidAt(q[0], q[1], C.TRAIL.bodyR * w)) r.pi++; } /* round trees and boulders (or Ledge furniture); a waypoint inside one is skipped */
    return moved; }
  function turnTo(r, to, dt, k) { let d = to - r.face; d = Math.atan2(Math.sin(d), Math.cos(d)); r.face += d * Math.min(1, dt * k); }
  // ---- the frame
  function simOne(r, h, face, dt, hold, jumped) { const w = W(), T = C.TRAIL, S2 = C.SPEED, TP = C.TELEPORT, i = r.slot;
    if (r.x == null) { teleportNear(r, h, face); return; }
    const dx = h[0] - r.x, dy = h[1] - r.y, d = Math.hypot(dx, dy) / w;
    if (jumped) { teleportNear(r, h, face); return; }
    if (typeof BeastParty !== 'undefined' && BeastParty.steer(r, dt)) return; // (t1290u) she is fighting: it runs to her target and fights beside her (src/beast_party.js)
    if (d > TP.farM) { teleportNear(r, h, face); return; }
    if (hold) { r.path = null; r.chase = false; r.mode = 'idle'; r.stuck = 0; r.spd = 0; return; }
    const sl = (T.slotDeg[i % T.slotDeg.length] || 0) * Math.PI / 180, extra = T.slotExtraM[i % T.slotExtraM.length] || 0, settle = T.gapM + extra, run = runSpeed();
    if (!r.chase && d > T.leashM + extra) { r.chase = true; r.replan = 0; } else if (r.chase && d <= settle + T.restM) { r.chase = false; r.path = null; }
    r.replan -= dt; let moved = 0, want = 0;
    if (r.chase) { if (r.replan <= 0 || !r.path || r.pi >= r.path.length) { const lx = h[0] + herVx * S2.leadS, ly = h[1] + herVy * S2.leadS, a = face + Math.PI + sl; goTo(r, lx + Math.sin(a) * settle * w, ly + Math.cos(a) * settle * w); r.replan = C.PLAN.everyS + (i % 4) * C.PLAN.staggerS; }
      want = clamp(herV / w + Math.max(0, d - settle) * S2.gain, run * S2.walkMin, run * S2.runMax); moved = step(r, dt, want * w); r.mode = moved > 0 ? 'walk' : 'idle';
      r.stuck = moved < want * w * dt * 0.15 ? r.stuck + dt : 0; if (r.stuck > TP.stuckS) { teleportNear(r, h, face); return; } }
    else if (d < T.personalM) { const a = Math.atan2(r.y - h[1], r.x - h[0]); want = run * S2.walkMin; r.path = [[r.x + Math.cos(a) * w * 0.8, r.y + Math.sin(a) * w * 0.8]]; r.pi = 0; moved = step(r, dt, want * w); r.mode = moved > 0 ? 'walk' : 'idle'; }
    else { r.mode = 'idle'; r.stuck = 0; }
    r.spd = moved / Math.max(dt, 1e-4) / w; // m/s
    if (r.mode === 'idle' && d < S2.lookR) turnTo(r, Math.atan2(dx, dy), dt, S2.lookK); }
  function apart(rs) { const w = W(), s = C.TRAIL.sepM * w, n = rs.length, mole = typeof Mole !== 'undefined' && Mole.on && Mole.M && Mole.M.pos ? Mole.M.pos : null;
    for (let a = 0; a < n; a++) { const A = rs[a]; for (let b = a + 1; b < n; b++) { const B = rs[b], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy); if (d < s && d > 1e-3) { const p = (s - d) / 2 / d * 0.35; A.x -= dx * p; A.y -= dy * p; B.x += dx * p; B.y += dy * p; } }
      if (mole) { const dx = A.x - mole[0], dy = A.y - mole[1], d = Math.hypot(dx, dy); if (d < s && d > 1e-3) { const p = (s - d) / d * 0.35; A.x += dx * p; A.y += dy * p; } } } }
  const _F = typeof THREE !== 'undefined' ? new THREE.Frustum() : null, _M = typeof THREE !== 'undefined' ? new THREE.Matrix4() : null, _S = typeof THREE !== 'undefined' ? new THREE.Sphere() : null;
  function pose(r, dt, cam) { const I = r.I; if (!I) return; const w = W(), u = U() * r.sc, gy = hAt(r.x, r.y);
    I.root.position.set(r.x, gy, r.y); I.root.rotation.y = r.face; I.root.scale.setScalar(u);
    let vis = true; if (cam && _F) { _S.center.set(r.x, gy + r.h * U() / 2, r.y); _S.radius = Math.max(r.h * U() * 0.8, 1) + C.CULL.padM * w; vis = _F.intersectsSphere(_S); } I.root.visible = vis; r.shown = vis;
    const walk = r.mode === 'walk', run = walk && r.hasRun && r.spd / Math.max(1e-3, runSpeed()) > C.SPEED.runClipAt, pc = typeof BeastParty !== 'undefined' && BeastParty.clip ? BeastParty.clip(r) : null, nm = pc || (walk && r.hasWalk ? (run ? r.cl.run : r.cl.walk) : r.cl.idle);
    const sw = pc ? BeastParty.swingSeq(r) : 0, again = !!pc && sw !== r.swingSeq;
    if (nm && I.clips[nm] && (r.clip !== nm || again)) { I.play(nm, !!pc); r.clip = nm; r.clipOnce = !!pc; r.swingSeq = sw; } else if (nm && I.clips[nm] && r.clipOnce && !pc) { I.play(nm); r.clipOnce = false; }
    if (I.act) I.act.timeScale = walk ? clamp(r.spd * w / u / (r.walkSpd * (run ? 2 : 1)), C.SPEED.rateMin, C.SPEED.rateMax) : 1;
    r.acc += dt; r.cn++; const every = vis ? 1 : C.CULL.hiddenEvery; if (r.cn % every) return; const md = r.acc; r.acc = 0; ST.stepped++; if (md > 0) I.mixer.update(md); }
  function tick(dt) { if (!have() || !live()) return; dt = Math.min(dt || 0, 0.1); frame++;
    syncT -= dt; if (syncT <= 0 || !LIST.length && frame % 30 === 0) sync();
    const rs = LIST.filter((e) => !e.mole).map((e) => R[e.key]).filter(Boolean); if (!rs.length) return;
    const h = here(); if (!h) return; const G = CharView.st && CharView.st.gnd, face = G && isFinite(G.face) ? G.face : 0, w = W();
    const jump = lastHer ? Math.hypot(h[0] - lastHer[0], h[1] - lastHer[1]) : 0, jumped = jump > C.TELEPORT.jumpM * w; { const k = Math.min(1, dt * 8); herV += ((dt > 0 ? jump / dt : 0) - herV) * k; herVx += ((lastHer && dt > 0 ? (h[0] - lastHer[0]) / dt : 0) - herVx) * k; herVy += ((lastHer && dt > 0 ? (h[1] - lastHer[1]) / dt : 0) - herVy) * k; if (jumped) herV = herVx = herVy = 0; } lastHer = [h[0], h[1]];
    const EX = onMap() && Explore.EX, hold = !!(EX && (EX.ride || EX.climbing || (G && G.exC)));
    ST.stepped = 0; for (const r of rs) simOne(r, h, face, dt, hold, jumped); apart(rs);
    const cam = inLedge() ? CharView.cam : (typeof M3 !== 'undefined' ? M3.camera : null); if (cam && _F) { cam.updateMatrixWorld(); _M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _F.setFromProjectionMatrix(_M); }
    let built = 0; for (const r of rs) { if (r.I) mount(r); if (!r.I) { if (!Creatures.ready(r.id)) fetchSpecies(r.id); else if (built < C.LOAD.builds && r.x != null && build(r)) built++; } if (r.I) pose(r, dt, cam); } }
  function state(key) { const r = R[key], h = here(); return { want: LIST.some((e) => e.key === key), built: !!(r && r.I), visible: !!(r && r.I && r.I.root.parent && r.I.root.visible), x: r ? r.x : null, y: r ? r.y : null, mode: r ? r.mode : null, clip: r ? r.clip : null, face: r ? r.face : null,
    d: r && r.x != null && h ? Math.hypot(h[0] - r.x, h[1] - r.y) / W() : null, scale: r && r.I ? r.I.root.scale.x : null, h: r ? r.h : null, slot: r ? r.slot : null, chase: r ? r.chase : null, shown: !!(r && r.shown), parent: r && r.I && r.I.root.parent ? r.I.root.parent.type : null }; }
  const list = () => LIST.slice();
  function teleport(key) { const h = here(), G = CharView.st && CharView.st.gnd; if (!h) return false; for (const r of Object.values(R)) if (!key || r.key === key) teleportNear(r, h, G ? G.face : 0); return true; }
  const stats = () => ({ n: Object.keys(R).length, built: Object.values(R).filter((r) => r.I).length, fetching, species: Object.keys(TPL).length, stepped: ST.stepped });
  // a tap on a follower: a fitted screen capsule from her feet to the top of her head, padded (TAP_PAD) and never thinner than TAP_MIN_PX, so small or moving beasts are easy to hit
  function hit(sx, sy) { if (!have() || !Explore.on || typeof M3 === 'undefined' || !M3.project) return null; let best = null, bd = 1e9;
    for (const r of Object.values(R)) { if (!r.I || !r.shown || r.x == null) continue; const a = M3.project(r.x, r.y, 0), b = M3.project(r.x, r.y, r.h * U()); if (a[0] < -999 || b[0] < -999) continue;
      const vx = b[0] - a[0], vy = b[1] - a[1], L = Math.hypot(vx, vy), l2 = L * L || 1, u = Math.max(0, Math.min(1, ((sx - a[0]) * vx + (sy - a[1]) * vy) / l2)),
        rad = Math.max(C.TAP_MIN_PX, L * C.TAP_PAD), d = Math.hypot(a[0] + vx * u - sx, a[1] + vy * u - sy); if (d < rad && d < bd) { bd = d; best = r; } }
    return best ? best.uid : null; }
  // hook into Explore: the per-frame tick, and leaving it
  if (typeof Explore !== 'undefined') { const t0 = Explore.tick, x0 = Explore.exit;
    Explore.tick = (dt) => { t0(dt); try { tick(dt); } catch (e) { console.error(e); } };
    const tp0 = Explore.tap; Explore.tap = (sx, sy, ...a) => { const uid = hit(sx, sy); if (uid != null && typeof PetView !== 'undefined') { PetView.open({ kind: 'beast', uid }); return 'pet'; } return tp0(sx, sy, ...a); };
    Explore.exit = (...a) => { const r = x0(...a); park(); return r; }; }
  const planTo = (r, x, y) => goTo(r, x, y), stepAlong = (r, dt, spd) => step(r, dt, spd); // (t1290u) BeastParty steers a follower to her target with its own pathing
  return { CFG: C, tick, sync, list, ids, follows, want, state, hit, stats, teleport, park, planTo, stepAlong, rec: (k) => R[k], get keys() { return Object.keys(R); } };
})();

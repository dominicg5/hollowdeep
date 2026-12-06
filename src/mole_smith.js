/* ---------- MOLE SMITHING (Dominic 6 Dec 2026): a 5-star Pet that can run the Ledge's smithing station on his own. He is sent to an idle slot from the Idle Menu's own Beast row (Send / Recall), then
   works the same loop she does: vault -> furnace or anvil -> vault, one item per cycle, with Craft.SMELT / Craft.SMITH recipes, the same Smithing level locks, and the Smithing XP of a made item (Skills.awardCraft).
   Ingredients leave the vault and the product goes back into it (Craft.moleDraw). No unlock gate: a 5-star Pet simply can. While he works he is off her side (sending him unequips him; equipping him recalls him).
   Time: the idle timer reads the clock each second (TICK_MS); time away pays AWAY_EFF of the cycles for at most AWAY_H hours. The same cycle clock (S.mole.smith.acc) drives his animation in the Ledge room (CharView home scene):
   small paws carrying the ore / bar from the vault to the furnace, or the bar to the anvil, where he hops on top and swings Theus' forge hammer scaled down; a View shows him there (MoleSmith.view()).
   Numbers: src/mole_smith_data.js. Public API: on() slotOf() send({ slot, k, i }) (slot: 'c' or a side slot id once its Combat level is reached; { ok: false, why: 'locked' } before) recall() view() unview() frame(HM, dt) dist() state() at(phase, f) manual cfg.
   State: S.mole.smith = { on, slot, k: 'furnace' | 'anvil', i, acc, last, made }. Events: window 'hd:molesmith' { why }. ---------- */
const MoleSmith = (() => {
  const C = MOLE_SMITH_CFG, TAU = Math.PI * 2;
  const has = () => typeof S !== 'undefined' && !!S && typeof Craft !== 'undefined';
  const st = () => { const m = S.mole = S.mole || {}; let s = m[C.SAVE]; if (!s || typeof s !== 'object') s = m[C.SAVE] = { on: false }; return s; };
  const fire = (why) => { try { window.dispatchEvent(new CustomEvent('hd:molesmith', { detail: { why } })); } catch (e) {} };
  const persist = () => { if (typeof save === 'function') try { save(); } catch (e) {} };
  const recs = (k) => (k === 'furnace' ? Craft.SMELT : k === 'anvil' ? Craft.SMITH : []);
  const rec = (s) => (s && s.on ? recs(s.k)[s.i] || null : null);
  const cyc = (k) => (C.CYCLE[k] || []).reduce((a, p) => a + p.s, 0);
  const vaultMax = (r) => { let c = Infinity; for (const k in r.in) c = Math.min(c, Math.floor(Craft.get('vault', k) / r.in[k])); return c === Infinity ? 0 : c; };
  const usable = (r) => !!r && !Craft.recLocked(r) && vaultMax(r) > 0 && Craft.fits('vault', r.out, 1);
  // the best unlocked recipe of the first station he can feed from the vault
  function pick(k0, i0) { if (k0 && i0 != null) { const r = recs(k0)[i0]; return r ? { k: k0, i: i0, r } : null; }
    for (const k of k0 ? [k0] : C.AUTO) { const L = recs(k); for (let i = L.length - 1; i >= 0; i--) if (usable(L[i])) return { k, i, r: L[i] }; } return null; }
  // n cycles' worth of product, straight between the vault's own stacks
  function produce(r, n) { let m = Math.min(n, vaultMax(r)); if (m > 0 && !Craft.fits('vault', r.out, m)) m = Math.min(m, Craft.fits('vault', r.out, 1) ? 1 : 0); if (!(m > 0) || Craft.recLocked(r)) return 0;
    return Craft.moleDraw(() => { for (const k in r.in) Craft.add('vault', k, -r.in[k] * m); const got = Craft.add('vault', r.out, m); if (typeof Skills !== 'undefined' && Skills.awardCraft) Skills.awardCraft(r, got); return got; }); }

  // ---- the idle timer
  function advance(dt, away) { const s = st(); if (!s.on) return 0; const r = rec(s); if (!r) return stop('none');
    s.acc = (+s.acc || 0) + dt * (away ? C.AWAY_EFF : 1); const L = cyc(s.k); let n = Math.floor(s.acc / L); if (n <= 0) return 0; s.acc -= n * L;
    if (away) n = Math.min(n, Math.floor(C.AWAY_H * 3600 / L)); const m = produce(r, n); s.made = (s.made || 0) + m; if (m > 0) persist(); if (m < n) stop('short'); return m; }
  function step() { if (!has()) return; const s = st(); if (!s.on) return; if (S.eq && S.eq.companion === 'mole') return stop('equipped'); const now = Date.now(), dt = (now - (+s.last || now)) / 1000; s.last = now; if (dt > 0) advance(dt, dt > C.AWAY_S); }
  function start(opts) { opts = opts || {}; if (!has()) return { ok: false, why: 'nogame' }; if (opts.slot != null && typeof IdleSlots !== 'undefined' && !IdleSlots.open(opts.slot)) return { ok: false, why: 'locked' }; /* (a side slot keeps its Combat level lock: IDLE_SLOTS.UNLOCK_LV) */ const s = st(); if (s.on) { if (opts.slot != null) s.slot = opts.slot; return { ok: true, again: true }; }
    const p = pick(opts.k, opts.i); if (!p) return { ok: false, why: 'none' }; if (S.eq && S.eq.companion === 'mole' && typeof Equip !== 'undefined') Equip.unequipCompanion();
    Object.assign(s, { on: true, slot: opts.slot == null ? 'c' : opts.slot, k: p.k, i: p.i, acc: 0, last: Date.now(), made: 0 }); persist(); fire('start'); return { ok: true, k: p.k, i: p.i, out: p.r.out }; }
  function stop(why) { if (!has()) return false; const s = st(); if (!s.on) return false; s.on = false; persist(); fire(why || 'stop'); return false; }
  const on = () => has() && !!st().on, slotOf = () => (on() ? st().slot : null);
  // the station he is at right now (vault / furnace / anvil), from the cycle clock the same way frame() sets A.near. Used by the Idle Menu Working chip.
  function station() { if (!on()) return null; const s = st(), L = C.CYCLE[s.k] || []; let u = Math.max(0, +s.acc || 0), p = null, f = 1;
    for (const q of L) { if (u < q.s) { p = q; f = q.s ? u / q.s : 0; break; } u -= q.s; } if (!p && L.length) p = L[L.length - 1];
    let n = null; if (p) { if (p.hop) n = 'anvil'; else if (p.at) n = p.at === 'top' ? 'anvil' : p.at; else if (p.walk) n = f < 0.5 ? p.walk[0] : p.walk[1]; }
    if (!n) n = A.near === 'top' ? 'anvil' : A.near; return (n === 'vault' || n === 'furnace' || n === 'anvil') ? n : null; }
  const stationName = () => { const n = station(); return n && C.STATION ? C.STATION[n] : null; };
  setInterval(() => { try { if (!MS.manual) step(); } catch (e) { console.error(e); } }, C.TICK_MS);

  // ---- the animation: a pure function of the cycle clock (s.acc), so a View, a reload and time away all agree
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z), _q = new THREE.Quaternion(), _a = new THREE.Quaternion(), _ax = new THREE.Vector3();
  const A = { g: null, I: null, HMg: null, item: { ore: null, ingot: null }, ham: null, arm: { L: [0, 15], R: [0, 15] }, yaw: 0, pos: V3(-3, 0, -0.85), clip: null, walkD: 0, near: 'vault', ph: null, busy: false };
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function build(HM) { if (A.g && A.HMg === HM.g) return true; if (typeof NpcModels === 'undefined' || typeof Creatures === 'undefined') return false; NpcModels.make(C.ID); if (!Creatures.ready(C.ID)) return false;
    const I = Creatures.make(C.ID, { screenEnc: true }); if (!I) return false; I.key = null; I.root.traverse((n) => { if (n.isMesh) { n.castShadow = false; n.receiveShadow = false; n.frustumCulled = false; } });
    const g = new THREE.Group(); g.name = 'moleSmith'; g.add(I.root); HM.g.add(g); g.userData.tap = () => { if (typeof PetView !== 'undefined') PetView.open({ kind: 'mole' }); };
    I.armB = ['L', 'R'].map((k) => { let b = null; I.root.traverse((o) => { if (o.isBone && o.name === 'arm.' + k) b = o; }); return b && { b, k, q0: b.quaternion.clone() }; }).filter(Boolean);
    const mk = (geo) => new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: C.ITEM.col })), I0 = C.ITEM;
    A.item.ore = mk(new THREE.DodecahedronGeometry(I0.ore, 0)); A.item.ingot = mk(new THREE.BoxGeometry(I0.ingot[0], I0.ingot[1], I0.ingot[2])); for (const o of [A.item.ore, A.item.ingot]) { o.visible = false; HM.g.add(o); }
    if (typeof CharView !== 'undefined' && CharView.makeSmithHammer) { const h = CharView.makeSmithHammer(); h.scale.setScalar(C.HAMMER.k); h.visible = false; HM.g.add(h); A.ham = h; }
    A.g = g; A.I = I; A.HMg = HM.g; A.tip = pawTips(I); calibrate(); return true; }
  const phaseAt = (k, u) => { const L = C.CYCLE[k]; let t = 0; for (const p of L) { if (u < t + p.s) return { p, f: (u - t) / p.s, t0: t }; t += p.s; } const p = L[L.length - 1]; return { p, f: 1, t0: t - p.s }; };
  function spot(HM, n) { const D = C.SPOTS[n];
    if (n === 'vault') return { x: D.x, y: 0, z: D.z, face: D.face };
    if (n === 'furnace') { const F = HM.furnace.position; return { x: F.x + D.dx, y: 0, z: F.z + D.dz, face: D.face }; }
    if (n === 'anvil') { const F = HM.anvil.position; return { x: F.x + D.dx, y: 0, z: F.z + D.dz, face: D.face }; }
    // on the anvil: where his feet go so the strike lands on D.hit (his own frame: x = his left, z = forward; the anvil body is scaled, its +x faces the horn and he faces it)
    const T = HM.anvilBody, k = T.scale.x, st = A.strike || { x: -0.17, z: 0.17 }; T.updateWorldMatrix(true, false); const w = HM.g.worldToLocal(T.localToWorld(V3(D.hit.lx - st.z / k, D.ly, D.hit.lz + st.x / k))); return { x: w.x, y: w.y, z: w.z, face: D.face }; }
  const toRoom = (x, y, z, p, yaw, out) => { const c = Math.cos(yaw), s = Math.sin(yaw); return out.set(p.x + x * c + z * s, p.y + y, p.z - x * s + z * c); };
  const _w = V3(0, 0, 0), _m = V3(0, 0, 0), _dir = V3(0, 0, 0), _up = V3(0, 0, 0), _pL = V3(0, 0, 0), _pR = V3(0, 0, 0), _sh = V3(0, 0, 0);
  // each arm: lower (about his forward axis) then swing forward (about the vertical), on top of the clip's own pose. t = [fwd deg, down deg]
  function armsTo(I, L, R) { for (const a of I.armB) { const t = a.k === 'L' ? L : R, s = a.k === 'L' ? -1 : 1; a.b.quaternion.copy(a.q0);
      _ax.set(0, 0, 1); _q.setFromAxisAngle(_ax, s * t[1] * Math.PI / 180); a.b.quaternion.premultiply(_q); _ax.set(0, 1, 0); _q.setFromAxisAngle(_ax, s * t[0] * Math.PI / 180); a.b.quaternion.premultiply(_q); } }
  // the paw's tip in its arm bone's own space, read once from the skin (the vertices that arm moves the most): his held things and the hammer follow the real paws
  function pawTips(I) { let sm = null; I.root.traverse((o) => { if (o.isSkinnedMesh && !sm) sm = o; }); const out = {}; if (!sm) return out; const sk = sm.skeleton, pos = sm.geometry.attributes.position, si = sm.geometry.attributes.skinIndex, sw = sm.geometry.attributes.skinWeight, v = V3(0, 0, 0);
    for (const side of ['L', 'R']) { const bi = sk.bones.findIndex((o) => o.name === 'arm.' + side); if (bi < 0) continue; const inv = sk.boneInverses[bi]; let best = null, bd = -1;
      for (let i = 0; i < pos.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (si.array[i * 4 + k] === bi) w += sw.array[i * 4 + k]; if (w < 0.6) continue; v.fromBufferAttribute(pos, i).applyMatrix4(sm.bindMatrix).applyMatrix4(inv); const d = v.length(); if (d > bd) { bd = d; best = v.clone(); } } if (best) out[side] = best; } return out; }
  const pawAt = (side, out) => { const a = A.I.armB.find((q) => q.k === side); out.copy(A.tip[side]); a.b.localToWorld(out); return A.HMg.worldToLocal(out); };
  const shoulderAt = (side, out) => { const a = A.I.armB.find((q) => q.k === side); a.b.getWorldPosition(out); return A.HMg.worldToLocal(out); };
  // the hammer in his right paw: at the paw, its haft lifted `wrist` degrees off the arm (shoulder -> paw) in the vertical plane; returns the head's point (HM.g space)
  const _hd = V3(0, 0, 0);
  function headAt(wrist, pos, quat) { pawAt('R', pos); shoulderAt('R', _sh); _dir.copy(pos).sub(_sh).normalize(); _up.set(0, 1, 0).addScaledVector(_dir, -_dir.y).normalize(); const u = wrist * Math.PI / 180;
    _m.copy(_dir).multiplyScalar(Math.cos(u)).addScaledVector(_up, Math.sin(u)).normalize(); quat.setFromUnitVectors(_ax.set(0, 1, 0), _m); const hd = A.ham.userData.head; return _hd.copy(hd).multiplyScalar(C.HAMMER.k).applyQuaternion(quat).add(pos); }
  // where the hammer lands in his own frame (the strike pose), read once when he is built; the work piece lies there
  function calibrate() { const H = C.HAMMER, g = A.g, I = A.I; if (!A.ham) return; armsTo(I, [100, 25], H.strike); g.updateMatrixWorld(true); const p0 = V3(0, 0, 0), q0 = new THREE.Quaternion(), h = headAt(H.strike[2], p0, q0).clone(); A.strike = g.worldToLocal(A.HMg.localToWorld(h)); for (const q of I.armB) q.b.quaternion.copy(q.q0); g.updateMatrixWorld(true); }
  function ingotSpot(HM, out) { const top = spot(HM, 'top'), s = A.strike || V3(0, 0, 0.18); return toRoom(s.x, 0.025, s.z, top, top.face, out); }
  function itemLook(k, r, which) { const id = which === 'out' ? r.out : Object.keys(r.in)[0], it = Craft.ITEMS[id], col = it && it.col ? it.col : C.ITEM.col; return { mesh: which === 'in' && k === 'furnace' ? A.item.ore : A.item.ingot, col }; }
  function frame(HM, dt) { if (!has() || !HM || !HM.g || !HM.furnace || !HM.anvilBody) return; const s = st(), show = s.on && HM.area !== 'basement' && HM.mode === 'in'; if (MS.manual && MS.hold) dt = 0; if (MS.manual && s.on && dt > 0) { s.last = Date.now(); advance(dt, false); }
    if (!show) { if (A.g) { A.g.visible = false; A.item.ore.visible = A.item.ingot.visible = false; if (A.ham) A.ham.visible = false; } return; } if (!build(HM)) return; const r = rec(s); if (!r) return; const I = A.I, g = A.g; g.visible = true;
    const { p, f } = phaseAt(s.k, Math.max(0, s.acc || 0)); A.ph = p.n; let pos, yaw = null, y = 0, walking = false, hop = false;
    const sp = (n) => spot(HM, n), face = (n) => sp(n).face;
    if (p.walk) { const a = sp(p.walk[0]), b = sp(p.walk[1]), u = ss(0, 1, f), len = Math.hypot(b.x - a.x, b.z - a.z); pos = { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u }; yaw = Math.atan2(b.x - a.x, b.z - a.z); walking = true; const d = u * len; y = C.WALK.bounce * Math.abs(Math.sin(Math.PI * d / C.WALK.len)); A.near = u < 0.5 ? p.walk[0] : p.walk[1]; }
    else if (p.hop) { const a = sp(p.hop[0]), b = sp(p.hop[1]), u = ss(0, 1, f); pos = { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u }; y = a.y + (b.y - a.y) * u + C.HOP.h * 4 * u * (1 - u); hop = true; A.near = 'anvil'; yaw = Math.atan2(b.x - a.x, b.z - a.z); if (p.hop[1] === 'top') yaw = face('top') * ss(0.4, 1, f) + yaw * (1 - ss(0.4, 1, f)); else yaw = face('top') * (1 - ss(0, 0.5, f)) + face('anvil') * ss(0, 0.5, f); }
    else { const a = sp(p.at); pos = { x: a.x, z: a.z }; y = a.y; yaw = face(p.face); A.near = p.at === 'top' ? 'anvil' : p.at; }
    if (yaw != null) { let d = yaw - A.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); A.yaw += d * Math.min(1, (dt || 0.033) * 10); if (!(dt > 0)) A.yaw = yaw; } if (!isFinite(A.yaw)) A.yaw = 0;
    A.pos.set(pos.x, y, pos.z); g.position.copy(A.pos); g.rotation.y = A.yaw;
    const want = walking || hop ? 'walk' : 'idle'; if (A.clip !== want) { NpcModels.play(I, want); A.clip = want; } if (I.act) I.act.timeScale = want === 'walk' ? C.WALK.rate : 1;
    for (const q of I.armB) q.b.quaternion.copy(q.q0); I.mixer.update(Math.max(0, dt || 0)); for (const q of I.armB) q.q0.copy(q.b.quaternion);
    const H = C.HAMMER; let aL = p.arms ? p.arms[0].slice() : [0, 15], aR = p.arms ? p.arms[1].slice() : [0, 15], wrist = p.wrist == null ? H.hold[2] : p.wrist;
    if (p.n === 'swing') { const w = (f * p.swings) % 1, k = ss(H.hit[0], H.hit[1], w) * (1 - ss(H.back[0], H.back[1], w)), L = (i) => H.cock[i] + (H.strike[i] - H.cock[i]) * k; aR = [L(0), L(1)]; wrist = L(2); aL = H.steady; }
    else if (p.stir) { aL[0] += 12 * Math.sin(f * TAU * 2); aR[0] += 12 * Math.sin(f * TAU * 2 + 1.6); }
    else if (p.push) { const b = Math.sin(Math.PI * Math.min(1, f / p.push)); aL[0] -= 30 * b; aR[0] -= 30 * b; aL[1] -= 14 * b; aR[1] -= 14 * b; }
    const k2 = 1 - Math.exp(-(dt || 0.033) * 14); for (const side of ['L', 'R']) { const t = side === 'L' ? aL : aR, c = A.arm[side]; if (!(dt > 0)) { c[0] = t[0]; c[1] = t[1]; } else { c[0] += (t[0] - c[0]) * k2; c[1] += (t[1] - c[1]) * k2; } }
    armsTo(I, A.arm.L, A.arm.R); g.updateMatrixWorld(true);
    if (A.ham) { A.ham.visible = !!p.hammer; if (p.hammer) headAt(wrist, A.ham.position, A.ham.quaternion); }
    const it = A.item; it.ore.visible = it.ingot.visible = false; let show2 = null, wp = null;
    if (p.item) { let vis = true; if (p.itemFrom != null && f < p.itemFrom) vis = false; if (p.itemTo != null && f > p.itemTo) vis = false; if (vis) show2 = { which: p.item, u: p.itemTo != null ? ss(0, p.itemTo, f) : 0 }; }
    if (p.toAnvil && f <= p.itemTo) show2 = { which: 'in', u: ss(0, p.itemTo, f), toAnvil: true };
    if (p.n === 'hopUp') wp = 'in'; else if (p.n === 'swing') wp = f > 0.93 ? 'out' : 'in'; else if (p.n === 'hopDn') wp = f < 0.7 ? 'out' : null; else if (p.n === 'place' && f > p.itemTo) wp = 'in';
    if (p.n === 'hopDn' && f >= 0.7) show2 = { which: 'out', u: 0 };
    const paw2 = (out) => { pawAt('L', _pL); pawAt('R', _pR); out.copy(_pL).add(_pR).multiplyScalar(0.5); out.y += 0.02; out.x += Math.sin(A.yaw) * 0.03; out.z += Math.cos(A.yaw) * 0.03; return out; };
    const place = (which, out) => { const o = itemLook(s.k, r, which); o.mesh.material.color.set(o.col); o.mesh.visible = true; o.mesh.position.copy(out); o.mesh.rotation.y = A.yaw; };
    if (show2) { paw2(_w); const fwd = (e, m) => { _w.x += Math.sin(A.yaw) * m * e; _w.z += Math.cos(A.yaw) * m * e; };
      if (p.n === 'feed') fwd(ss(0, p.itemTo, f), 0.32); else if (p.n === 'drop') fwd(ss(0, p.itemTo, f), 0.3);
      else if (show2.toAnvil) { const ip = ingotSpot(HM, V3(0, 0, 0)); const e = show2.u; _w.lerp(ip, e); _w.y += 0.18 * Math.sin(Math.PI * e); }
      else if (p.n === 'hopDn') { const ip = ingotSpot(HM, V3(0, 0, 0)); _m.copy(_w); _w.copy(ip).lerp(_m, ss(0.7, 1, f)); }
      place(show2.which, _w); }
    else if (wp) place(wp, ingotSpot(HM, V3(0, 0, 0)));
    A.walkD = walking ? 1 : 0; }
  // metres from her to him in the Ledge room (the pet view's Nearby)
  function dist() { if (!on() || typeof CharView === 'undefined' || !CharView.st || !CharView.st.gnd || !A.g || !A.g.visible) return null; const G = CharView.st.gnd; return Math.hypot(G.x - A.pos.x, G.z - A.pos.z); }

  // ---- View: the Ledge room's camera on him while he works; a tap on the scene (or the end of the job) releases it
  const VW = { on: false, p: null, look: V3(0, 0.4, 0) };
  function camHook(cam) { if (!VW.on || !on() || !A.g || !A.g.visible) { if (VW.on && !on()) unview(); return; } const D = C.VIEW[A.near] || C.VIEW.furnace, ang = A.yaw + D.az * 0, t = V3(A.pos.x, A.pos.y + 0.42, A.pos.z), k = 1 - Math.exp(-0.05 * 14);
    if (!VW.p) { VW.p = t.clone(); VW.look.copy(t); } VW.look.lerp(t, k); const want = V3(VW.look.x + Math.sin(D.az) * D.d, D.h, VW.look.z + Math.cos(D.az) * D.d); VW.p.lerp(want, k); cam.position.copy(VW.p); cam.lookAt(VW.look); }
  function view() { if (!on() || typeof CharView === 'undefined' || !CharView.st) return false; const tab = document.querySelector('nav#tabs [data-tab=home]'); if (tab && !(CharView.st.home)) tab.click();
    if (CharView.HM && CharView.HM.area === 'basement' && CharView.bsTo) CharView.bsTo('ledge'); VW.on = true; VW.p = null; CharView.st.homeCam = camHook; if (!VW.tapAway) { VW.tapAway = true; document.addEventListener('pointerdown', (e) => { if (VW.on && e.target && e.target.closest && e.target.closest('#charWrap canvas')) unview(); }, true); } return true; }
  function unview() { if (CharView.st.homeCam === camHook) CharView.st.homeCam = null; VW.on = false; VW.p = null; return true; }
  // dev / tests: put the cycle clock at a phase (and a fraction of it)
  function at(name, f) { const s = st(); if (!s.on) return false; let t = 0; for (const p of C.CYCLE[s.k]) { if (p.n === name) { s.acc = t + p.s * (f == null ? 0 : f); s.last = Date.now(); return true; } t += p.s; } return false; }
  const state = () => { const s = st(); return { on: !!s.on, slot: s.slot, k: s.k, i: s.i, acc: s.acc, made: s.made, phase: A.ph, near: A.near, pos: [A.pos.x, A.pos.y, A.pos.z], yaw: A.yaw, out: rec(s) && rec(s).out, hammer: !!(A.ham && A.ham.visible), strike: A.strike ? A.strike.toArray() : null, item: A.item.ore && A.item.ore.visible ? 'ore' : A.item.ingot && A.item.ingot.visible ? 'ingot' : null, viewing: VW.on }; };
  const MS = { cfg: C, manual: false, hold: false, on, slotOf, start, send: start, recall: () => stop('recall'), stop, step, advance, frame, dist, view, unview, at, state, station, stationName, pick, cycle: cyc, get actor() { return A; } };
  return MS;
})();

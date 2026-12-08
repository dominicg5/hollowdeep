/* ---------- IDLE SMITHING (Dominic 6 Dec 2026: "idle smithing for the main character and the mole being a selection"). Her fifth idle activity, in the CENTRE slot of the Lumen Circle with idle combat / mining / fishing / cooking: the Ledge's smithing station loop,
   vault -> furnace or anvil -> vault, one item per cycle (10.4 s at the furnace), with Craft.SMELT / Craft.SMITH recipes, the same Smithing level locks, and the Smithing XP of a made item (Skills.awardCraft) to HER. Ingredients leave the vault and the product goes back into it (Craft.moleDraw).
   WHO SMITHS is a selection: smither 'her' (the default) or 'mole' (a 5-star Pet takes her place; sending him unequips him, equipping him recalls him). Same loop, same numbers, same XP either way; only the actor differs.
   - HER: S.idle.main = { mode: 'smithing', smither: 'her', slot: 'c', k, i, acc, at, made, ... } through IdleCombat.registerMode, so the one idle timer pays it (every TICK_S, and on return from time away: AWAY_EFF of the cycles for at most AWAY_H hours), the lock-in halo
     reads it, and the tether rules are the other tasks' (TetherPorts.canRun('c'), starting one pays and stops the one before, a locked port stops it). In the Ledge room she runs the cycle on her own legs: she walks the vault -> furnace -> anvil route (the interactables' tap spots) and uses her own
     furnace reach and anvil forge strike with her own hammer and grip (char3d wkJob asks MoleSmith.herJob()); nothing on her body changes. Out of the Ledge the timer pays the same and nothing is animated.
   - THE MOLE: the same record with smither 'mole' at the centre, or his own job on a side slot (S.mole.smith, paid by this file's 1 s timer; the slot keeps its Combat lock, IDLE_SLOTS.UNLOCK_LV). His actor and View are as before: small paws, a hop onto the anvil, Theus' forge hammer scaled down.
   Animation = a pure function of the cycle clock (acc + the time since at), so a View, a reload and time away agree. Numbers: src/mole_smith_data.js.
   Public API: start({ smither, slot, k, i }) -> { ok, why? } (why: nogame | slot | locked | port | busy | none) stop(why) setSmither('her' | 'mole') state() running() smither() + the Mole's: on() slotOf() send({ slot }) recall() view() unview() dist() station() stationName(); frame(HM, dt) herJob() (char3d hooks), at(phase, f) manual hold cfg (dev / tests).
   Events: window 'hd:molesmith' { why } (start | stop | recall | short | smither ...). ---------- */
const MoleSmith = (() => {
  const C = MOLE_SMITH_CFG, TAU = Math.PI * 2, R = { halt: null }, H = { target: null, goalObj: null, goalFor: null, repath: 0, phase: null, job: null, arrived: false, walking: false };
  const has = () => typeof S !== 'undefined' && !!S && typeof Craft !== 'undefined';
  const st = () => { const m = S.mole = S.mole || {}; let s = m[C.SAVE]; if (!s || typeof s !== 'object') s = m[C.SAVE] = { on: false }; return s; };
  const IC = () => (typeof IdleCombat !== 'undefined' && IdleCombat.registerMode ? IdleCombat : null);
  const main = () => { const I = has() ? IC() : null, m = I ? I.main() : null; return m && m.mode === C.MODE ? m : null; };
  const cur = () => main() || (has() && st().on ? st() : null);   // the running record: her centre task (S.idle.main) or the Mole's own side-slot job
  const who = (s) => (s && s.smither) || 'mole';
  const pref = () => { const m = S.mole = S.mole || {}; return C.WHO.indexOf(m[C.PREF]) >= 0 ? m[C.PREF] : C.WHO_DEFAULT; };
  const fire = (why) => { try { window.dispatchEvent(new CustomEvent('hd:molesmith', { detail: { why } })); } catch (e) {} try { window.dispatchEvent(new CustomEvent('hd:idle', { detail: { main: IC() ? IC().main() : null } })); } catch (e) {} };
  const persist = () => { if (typeof save === 'function') try { save(); } catch (e) {} };
  // (Dominic 7 Dec) why a job ended on its own, kept in S.mole.smithHalt until the next Start so the Idle smithing row can show it (ore / bars: the vault ran out; full: the vault has no room; equipped: he was made her companion; port: the tether port locked; none: no recipe). A Stop, a swap or a start of another task clears it.
  const HALTS = { ore: 1, bars: 1, full: 1, equipped: 1, port: 1, none: 1 };
  function note(why, k) { const m = S.mole = S.mole || {}, h = why === 'short' ? (R.hwhy || (k === 'anvil' ? 'bars' : 'ore')) : why; if (HALTS[h]) m.smithHalt = h; else delete m.smithHalt; R.hwhy = null; persist(); }
  const halted = () => { const h = S.mole && S.mole.smithHalt; return HALTS[h] ? h : null; };
  const recs = (k) => (k === 'furnace' ? Craft.SMELT : k === 'anvil' ? Craft.SMITH : []);
  const rec = (s) => (s ? recs(s.k)[s.i] || null : null);
  const cyc = (k) => (C.CYCLE[k] || []).reduce((a, p) => a + p.s, 0);
  const vaultMax = (r) => { let c = Infinity; for (const k in r.in) c = Math.min(c, Math.floor(Craft.get('vault', k) / r.in[k])); return c === Infinity ? 0 : c; };
  const usable = (r) => !!r && !Craft.recLocked(r) && vaultMax(r) > 0 && Craft.fits('vault', r.out, 1);
  // the best unlocked recipe of the first station she can feed from the vault
  function pick(k0, i0) { if (k0 && i0 != null) { const r = recs(k0)[i0]; return r ? { k: k0, i: i0, r } : null; }
    for (const k of k0 ? [k0] : C.AUTO) { const L = recs(k); for (let i = L.length - 1; i >= 0; i--) if (usable(L[i])) return { k, i, r: L[i] }; } return null; }
  // n cycles' worth of product, straight between the vault's own stacks
  function produce(r, n) { let m = Math.min(n, vaultMax(r)); if (m > 0 && !Craft.fits('vault', r.out, m)) m = Math.min(m, Craft.fits('vault', r.out, 1) ? 1 : 0); if (!(m > 0) || Craft.recLocked(r)) return 0;
    return Craft.moleDraw(() => { for (const k in r.in) Craft.add('vault', k, -r.in[k] * m); const got = Craft.add('vault', r.out, m); if (typeof Skills !== 'undefined' && Skills.awardCraft) Skills.awardCraft(r, got); return got; }); }

  // ---- the cycle clock: dt real seconds into record s (R.halt says why it cannot go on: 'none' = no recipe, 'short' = the vault ran out / is full)
  function adv(dt, away, s) { R.halt = null; R.hwhy = null; if (!s) return 0; const r = rec(s); if (!r) { R.halt = 'none'; return 0; }
    s.acc = (+s.acc || 0) + dt * (away ? C.AWAY_EFF : 1); const L = cyc(s.k); let n = Math.floor(s.acc / L); if (n <= 0) return 0; s.acc -= n * L;
    if (away) n = Math.min(n, Math.floor(C.AWAY_H * 3600 / L)); const m = produce(r, n); s.made = (s.made || 0) + m; if (m > 0) persist(); if (m < n) { R.halt = 'short'; R.hwhy = vaultMax(r) > 0 ? 'full' : (s.k === 'anvil' ? 'bars' : 'ore'); } return m; }
  function pay(s, dt, away) { const x0 = xpNow(), m = adv(dt, away, s), r = rec(s);
    if (s === st() && dt > awayS()) { const L = R.away = R.away || { made: {}, xp: 0, slots: [] }; if (m > 0 && r) L.made[r.out] = (L.made[r.out] || 0) + m; L.xp += Math.max(0, xpNow() - x0); if (s.slot && !L.slots.includes(s.slot)) L.slots.push(s.slot); } /* (t1293u) the Mole's side-slot job paid for an away gap: kept for the While you were away card (AwayScreen.takeMole) */
    if (R.halt) stop(R.halt); return m; }
  const awayS = () => ((typeof CONFIG !== 'undefined' && CONFIG.awayThresholdRealSec) || C.AWAY_S);   // the gap that shows the While you were away card
  const takeAway = () => { const L = R.away || null; R.away = null; return L; };
  const advance = (dt, away) => pay(cur(), dt, away);
  // the Mole's side-slot job and the Mole-equipped check, once a second (the centre task is paid by the one idle timer)
  function step() { if (!has()) return; const s = cur(); if (!s) return; if (who(s) === 'mole' && S.eq && S.eq.companion === 'mole') return void stop('equipped');
    if (s !== st()) return; const now = Date.now(), dt = (now - (+s.at || now)) / 1000; s.at = now; if (dt > 0) pay(s, dt, dt > C.AWAY_S); }
  const hasMole = () => who(cur()) === 'mole';
  function start(opts) { opts = opts || {}; if (!has()) return { ok: false, why: 'nogame' };
    const slot = opts.slot == null ? C.SLOT : opts.slot, centre = slot === C.SLOT, wh = C.WHO.indexOf(opts.smither) >= 0 ? opts.smither : pref();
    if (C.WHO.indexOf(wh) >= 0) { const m0 = S.mole = S.mole || {}; m0[C.PREF] = wh; } /* the idle row shows who is selected */
    if (!centre && wh !== 'mole') return { ok: false, why: 'slot' }; // (a side slot is a beast's: only the Mole smiths from one)
    if (opts.slot != null && typeof IdleSlots !== 'undefined' && !IdleSlots.open(opts.slot)) return { ok: false, why: 'locked' }; /* (a side slot keeps its Combat level lock: IDLE_SLOTS.UNLOCK_LV) */
    if (centre && typeof TetherPorts !== 'undefined' && !TetherPorts.canRun(C.SLOT)) return { ok: false, why: 'port' }; /* (no idle task on a locked tether port) */
    const c = cur(); if (c) { if (c === main() && centre) { if (wh !== who(c)) setSmither(wh); return { ok: true, again: true, smither: who(c) }; }
      if (c === st() && !centre && wh === 'mole') { c.slot = slot; return { ok: true, again: true, smither: 'mole' }; } if (c === main() && !centre) return { ok: false, why: 'busy' }; stop('swap'); }
    const p = pick(opts.k, opts.i); if (!p) return { ok: false, why: 'none' }; if (typeof IdleCombat !== 'undefined' && IdleCombat.vacate) IdleCombat.vacate(slot, 'mole'); if (wh === 'mole' && S.eq && S.eq.companion === 'mole' && typeof Equip !== 'undefined') Equip.unequipCompanion();
    const now = Date.now(); if (S.mole) delete S.mole.smithHalt;
    if (!centre) { Object.assign(st(), { on: true, smither: 'mole', slot, k: p.k, i: p.i, acc: 0, at: now, made: 0 }); persist(); fire('start'); return { ok: true, smither: 'mole', k: p.k, i: p.i, out: p.r.out }; }
    const I = IC(); if (!I) return { ok: false, why: 'nogame' };
    if (typeof Cooking !== 'undefined' && Cooking.stop) { try { Cooking.stop('swap'); } catch (e) {} } if (typeof Fishing !== 'undefined' && Fishing.stopActive) { try { Fishing.stopActive('quiet'); } catch (e) {} } if (I.main()) I.stop('quiet'); /* the other activity pays up to now, then she switches */
    I.st().main = { mode: C.MODE, kind: C.MODE, id: C.MODE, name: C.NAME, level: 0, on: true, smither: wh, slot, k: p.k, i: p.i, acc: 0, made: 0, anchor: null, target: null, state: 'working', since: now, at: now, frac: 0, kills: 0, ore: 0, xp: 0, coins: 0 };
    if (typeof LumenCircle !== 'undefined') { try { const sl = LumenCircle.slot(C.SLOT); if (!(sl && sl.task && typeof LUMEN_CIRCLE_CFG !== 'undefined' && String(sl.task).indexOf(LUMEN_CIRCLE_CFG.LINK.PREFIX) === 0)) LumenCircle.setTask(C.SLOT, C.TASK); LumenCircle.setActive(C.SLOT, true); } catch (e) {} }
    H.target = null; H.goalObj = null; H.repath = 0; persist(); fire('start'); return { ok: true, smither: wh, k: p.k, i: p.i, out: p.r.out }; }
  function stop(why) { if (!has()) return false; const c = cur(); if (!c) return false;
    if (c === main()) { IC().stop(why || 'stop'); return true; } /* (IdleCombat pays up to now, clears the slot, then calls the mode's stop hook below) */
    c.on = false; note(why, c.k); fire(why || 'stop'); return true; }
  // who smiths: 'her' or 'mole'. Saved as the choice (S.mole[PREF]); a running task changes hands at once (the Mole comes off her side; she takes over by walking up to the station)
  function setSmither(w) { if (!has() || C.WHO.indexOf(w) < 0) return { ok: false, why: 'who' }; const c = cur();
    if (c && c === st() && w !== 'mole') return { ok: false, why: 'slot' }; // (a side slot's job is the Mole's)
    const m = S.mole = S.mole || {}; m[C.PREF] = w; if (c && who(c) !== w) { if (w === 'mole' && S.eq && S.eq.companion === 'mole' && typeof Equip !== 'undefined') Equip.unequipCompanion(); c.smither = w; H.target = null; H.goalObj = null; H.repath = 0; persist(); fire('smither'); } else persist(); return { ok: true, smither: w }; }
  const running = () => !!cur(), smither = () => (cur() ? who(cur()) : pref());
  const on = () => has() && !!cur() && hasMole(), slotOf = () => (on() ? cur().slot || C.SLOT : null);   // the MOLE is smithing (his row, his View, his place at her side)
  // the live cycle clock: what is paid (acc) plus the time since it was last paid (at), so the motion is smooth between the idle timer's ticks; a frozen test clock (MS.manual) is acc alone
  function clock(s) { let u = Math.max(0, +s.acc || 0); if (!MS.manual) u += Math.max(0, (Date.now() - (+s.at || Date.now())) / 1000); const L = cyc(s.k); return L ? u % L : u; }
  // the station she / he is at right now (vault / furnace / anvil), from the cycle clock the same way frame() sets A.near. Used by the Idle Menu Working chip.
  function station() { const s = cur(); if (!s) return null; const Lt = C.CYCLE[s.k] || []; let u = clock(s), p = null, f = 1;
    for (const q of Lt) { if (u < q.s) { p = q; f = q.s ? u / q.s : 0; break; } u -= q.s; } if (!p && Lt.length) p = Lt[Lt.length - 1];
    let n = null; if (p) { if (p.hop) n = 'anvil'; else if (p.at) n = p.at === 'top' ? 'anvil' : p.at; else if (p.walk) n = f < 0.5 ? p.walk[0] : p.walk[1]; }
    if (!n) n = who(s) === 'her' ? H.target : A.near === 'top' ? 'anvil' : A.near; return (n === 'vault' || n === 'furnace' || n === 'anvil') ? n : null; }
  const stationName = () => { const n = station(); return n && C.STATION ? C.STATION[n] : null; };
  setInterval(() => { try { if (!MS.manual) step(); } catch (e) { console.error(e); } }, C.TICK_MS);

  // ---- the idle timer's side (IdleCombat.registerMode): rate, the payout of the elapsed time, and the mode's stop
  const xpNow = () => (typeof Skills !== 'undefined' && Skills.xp ? +Skills.xp('smithing') || 0 : 0);
  function rate(m, away) { m = m || main(); const r = rec(m), Lc = m ? cyc(m.k) : 0, z = { ok: false, why: 'none', cyclesH: 0, xpH: 0, killsH: 0, coinsH: 0, oreH: 0 }; if (!r || !Lc) return z;
    return { ok: usable(r) || !!m.made, why: '', cyclesH: 3600 / Lc * (away ? C.AWAY_EFF : 1), xpH: 0, killsH: 0, coinsH: 0, oreH: 0, smithing: true, out: r.out }; }
  function credit(m, ms, away, extra) { const x0 = xpNow(), n = adv(ms / 1000, away, m), halt = R.halt, x1 = xpNow(), r = rate(m, away);
    const b = { mode: C.MODE, kind: C.MODE, id: C.MODE, name: m.name, level: 0, kills: 0, ore: 0, mined: 0, xp: Math.max(0, x1 - x0), coins: 0, lost: 0, ms, source: away ? 'away' : 'timer', away: !!away, rate: r, at: Date.now(), reason: halt === 'short' ? 'short' : '', stop: halt || '', ext: { made: n, smither: who(m), k: m.k, out: (rec(m) || {}).out } };
    if (extra) Object.assign(b, extra); return b; }
  function tick(m) { if (!m) return; const s = who(m) === 'her' ? (H.job ? 'working' : H.walking ? 'walking' : 'working') : 'working'; if (m.state !== s) m.state = s; }
  function stopHook(m, why) { note(why, m && m.k); fire(why || 'stop'); return true; }
  if (IC()) IC().registerMode(C.MODE, { rate, credit, tick, stop: stopHook });

  // ---- the animation: a pure function of the cycle clock (s.acc), so a View, a reload and time away all agree
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z), _q = new THREE.Quaternion(), _a = new THREE.Quaternion(), _ax = new THREE.Vector3();
  const A = { g: null, I: null, HMg: null, item: { ore: null, ingot: null }, ham: null, arm: { L: [0, 15, 0, 0], R: [0, 15, 0, 0] }, yaw: 0, pos: V3(-3, 0, -0.85), clip: null, walkD: 0, near: 'vault', ph: null, busy: false };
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
  // t[3] (optional, 0..1; t[2] is the hammer's wrist in HAMMER poses): how far the arm is brought round to point along C.CARRY.aim (his own frame: x his left, y up, z forward; the right arm mirrors x) - the walking carry
  const _aA = V3(0, 0, 0), _aB = V3(0, 0, 0), _aD = V3(0, 0, 0), _aq = new THREE.Quaternion(), _ap = new THREE.Quaternion(), _ag = new THREE.Quaternion(), _a0 = new THREE.Quaternion();
  function aimArm(a, aim, w) { const b = a.b; if (!A.tip || !A.tip[a.k] || !A.g) return; b.updateWorldMatrix(true, false); b.getWorldPosition(_aA); _aB.copy(A.tip[a.k]); b.localToWorld(_aB); _aB.sub(_aA); if (_aB.lengthSq() < 1e-10) return; _aB.normalize();
    A.g.getWorldQuaternion(_ag); _aD.set(a.k === 'L' ? aim[0] : -aim[0], aim[1], aim[2]).normalize().applyQuaternion(_ag); _aq.setFromUnitVectors(_aB, _aD); b.parent.getWorldQuaternion(_ap);
    _aq.premultiply(_a0.copy(_ap).invert()).multiply(_ap); _a0.copy(b.quaternion); b.quaternion.premultiply(_aq); _a0.slerp(b.quaternion, Math.min(1, w)); b.quaternion.copy(_a0); }
  function armsTo(I, L, R) { for (const a of I.armB) { const t = a.k === 'L' ? L : R, s = a.k === 'L' ? -1 : 1; a.b.quaternion.copy(a.q0);
      _ax.set(0, 0, 1); _q.setFromAxisAngle(_ax, s * t[1] * Math.PI / 180); a.b.quaternion.premultiply(_q); _ax.set(0, 1, 0); _q.setFromAxisAngle(_ax, s * t[0] * Math.PI / 180); a.b.quaternion.premultiply(_q);
      if (t[3] > 0.001 && C.CARRY) aimArm(a, C.CARRY.aim, t[3]); } }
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
  // ---- WHEN SHE SMITHS: she walks the cycle's route on her own legs (CharView.smithGo = the same walk a tap on the vault / furnace / anvil starts) and works with her own animations: while herJob() answers, char3d's wkJob plays her furnace reach / anvil forge strike
  // (her hammer and grip, her left hand steadying the work). The job is a pure function of the cycle clock: kind by the station, the loop's phase by the time since the job's first phase began (C.HER.LOOP_S per loop).
  const _fa = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  function herDrive(HM, dt, s) { H.job = null; H.arrived = false; H.walking = false; if (!s) { H.target = null; H.phase = null; return; }
    const CV = typeof CharView !== 'undefined' ? CharView : null, G = CV && CV.st && CV.st.gnd; if (!CV || !CV.smithSpot || !G || !G.home || !CV.st.home || HM.mode !== 'in' || HM.area === 'basement' || HM.anim) { H.target = null; return; }
    const Lt = C.CYCLE[s.k] || [], u = clock(s); let t = 0, jobU = null; const jobNames = (C.HER.JOB[s.k] || []);
    let p = null, f = 0; for (const q of Lt) { if (jobU == null && jobNames.indexOf(q.n) >= 0) jobU = t; if (!p && u < t + q.s) { p = q; f = (u - t) / q.s; } t += q.s; } if (!p) p = Lt[Lt.length - 1];
    if (!p) return; H.phase = p.n; const tgt = p.walk ? p.walk[1] : p.hop ? 'anvil' : p.at === 'top' ? 'anvil' : p.at, sp = CV.smithSpot(tgt); H.target = tgt; if (!sp) return;
    if (typeof Craft !== 'undefined' && Craft.JOB && Craft.JOB.on) return; // a batch she started by hand has her
    H.repath -= dt || 0; const d = Math.hypot(G.x - sp.x, G.z - sp.z), arrived = d < C.HER.ARRIVE_M && !G.goal; H.arrived = arrived;
    if (!arrived) { const mine = G.goal && G.goal === H.goalObj; H.walking = !!G.goal;
      if (!G.goal || (mine && H.goalFor !== tgt)) { if (!G.goal ? H.repath <= 0 && !(G.mv > 0.2) : true) { H.repath = C.HER.REPATH_S; if (CV.smithGo(sp.x, sp.z)) { H.goalObj = G.goal; H.goalFor = tgt; H.walking = !!G.goal; } } } /* (a goal someone else gave her - a tap, the walk pad - is left to finish; she is sent on again after it) */
      return; }
    G.face += _fa(G.face, sp.face) * (1 - Math.exp(-(dt > 0 ? dt : 0.033) * C.HER.FACE_K)); if (!(dt > 0)) G.face = sp.face;
    if ((tgt === 'furnace' || tgt === 'anvil') && jobU != null && jobNames.indexOf(p.n) >= 0 && u >= jobU) H.job = { kind: tgt, lp: ((u - jobU) / C.HER.LOOP_S) % 1, done: s.made || 0 }; }
  // char3d wkJob: the work job her own animations play (the same shape as Craft.JOB: on, kind, t0, done), or null
  function herJob() { const j = H.job; if (!j) return null; return { on: true, virtual: true, kind: j.kind, t0: (typeof performance !== 'undefined' ? performance.now() : Date.now()) - j.lp * (Craft.BATCH_MS || 1000), done: j.done }; }
  function frame(HM, dt) { if (!has() || !HM || !HM.g || !HM.furnace || !HM.anvilBody) return; let s = cur(); const rawDt = dt; if (MS.manual && MS.hold) dt = 0; if (MS.manual && s) { s.at = Date.now(); if (dt > 0) { pay(s, dt, false); s = cur(); } }
    herDrive(HM, rawDt, s && who(s) === 'her' ? s : null); /* (her walk runs on real frame time even while a test holds the clock) */ const show = !!s && who(s) === 'mole' && HM.area !== 'basement' && HM.mode === 'in';
    if (!show) { if (A.g) { if (A.I && A.I.root && typeof LockInHalo !== 'undefined') LockInHalo.tickIdle(A.I.root, false, rawDt || dt || 0, false); A.g.visible = false; A.item.ore.visible = A.item.ingot.visible = false; if (A.ham) A.ham.visible = false; } return; } if (!build(HM)) return; const r = rec(s); if (!r) return; const I = A.I, g = A.g; g.visible = true;
    const { p, f } = phaseAt(s.k, clock(s)); A.ph = p.n; let pos, yaw = null, y = 0, walking = false, hop = false;
    const sp = (n) => spot(HM, n), face = (n) => sp(n).face;
    if (p.walk) { const a = sp(p.walk[0]), b = sp(p.walk[1]), u = ss(0, 1, f), len = Math.hypot(b.x - a.x, b.z - a.z); pos = { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u }; yaw = Math.atan2(b.x - a.x, b.z - a.z); walking = true; const d = u * len; y = C.WALK.bounce * Math.abs(Math.sin(Math.PI * d / C.WALK.len)); A.near = u < 0.5 ? p.walk[0] : p.walk[1]; }
    else if (p.hop) { const a = sp(p.hop[0]), b = sp(p.hop[1]), u = ss(0, 1, f); pos = { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u }; y = a.y + (b.y - a.y) * u + C.HOP.h * 4 * u * (1 - u); hop = true; A.near = 'anvil'; yaw = Math.atan2(b.x - a.x, b.z - a.z); if (p.hop[1] === 'top') yaw = face('top') * ss(0.4, 1, f) + yaw * (1 - ss(0.4, 1, f)); else yaw = face('top') * (1 - ss(0, 0.5, f)) + face('anvil') * ss(0, 0.5, f); }
    else { const a = sp(p.at); pos = { x: a.x, z: a.z }; y = a.y; yaw = face(p.face); A.near = p.at === 'top' ? 'anvil' : p.at; }
    if (yaw != null) { let d = yaw - A.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); A.yaw += d * Math.min(1, (dt || 0.033) * 10); if (!(dt > 0)) A.yaw = yaw; } if (!isFinite(A.yaw)) A.yaw = 0;
    A.pos.set(pos.x, y, pos.z); g.position.copy(A.pos); g.rotation.y = A.yaw;
    const want = walking || hop ? 'walk' : 'idle'; if (A.clip !== want) { NpcModels.play(I, want); A.clip = want; } if (I.act) I.act.timeScale = want === 'walk' ? C.WALK.rate : 1;
    for (const q of I.armB) q.b.quaternion.copy(q.q0); I.mixer.update(Math.max(0, dt || 0)); for (const q of I.armB) q.q0.copy(q.b.quaternion);
    if (typeof LockInHalo !== 'undefined') LockInHalo.tickIdle(I.root, true, dt || 0, false); /* (t1214u: the same lock-in halo, sized to the Mole) */
    const H = C.HAMMER; let aL = p.arms ? p.arms[0].slice() : [0, 15], aR = p.arms ? p.arms[1].slice() : [0, 15]; /* (Dominic 7 Dec) walking: the cycle's station pose [130, 25] folded his arms into his belly over the walk clip; he walks on the clip's own arms, and with an item in his paws they come up forward in front of him (C.CARRY) */ if (p.walk && C.CARRY) { const c = p.item ? C.CARRY.arms.concat([0, 1]) : [0, 0, 0, 0]; aL = c.slice(); aR = c.slice(); } let wrist = p.wrist == null ? H.hold[2] : p.wrist;
    if (p.n === 'swing') { const w = (f * p.swings) % 1, k = ss(H.hit[0], H.hit[1], w) * (1 - ss(H.back[0], H.back[1], w)), L = (i) => H.cock[i] + (H.strike[i] - H.cock[i]) * k; aR = [L(0), L(1)]; wrist = L(2); aL = H.steady; }
    else if (p.stir) { aL[0] += 12 * Math.sin(f * TAU * 2); aR[0] += 12 * Math.sin(f * TAU * 2 + 1.6); }
    else if (p.push) { const b = Math.sin(Math.PI * Math.min(1, f / p.push)); aL[0] -= 30 * b; aR[0] -= 30 * b; aL[1] -= 14 * b; aR[1] -= 14 * b; }
    const k2 = 1 - Math.exp(-(dt || 0.033) * 14); for (const side of ['L', 'R']) { const t = side === 'L' ? aL : aR, c = A.arm[side]; if (!(dt > 0)) { c[0] = t[0]; c[1] = t[1]; c[3] = t[3] || 0; } else { c[0] += (t[0] - c[0]) * k2; c[1] += (t[1] - c[1]) * k2; c[3] = (c[3] || 0) + ((t[3] || 0) - (c[3] || 0)) * k2; } }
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
  const VW = { on: false, p: null, from: null, look: V3(0, 0.4, 0) };
  function camHook(cam) { if (!VW.on || !on() || !A.g || !A.g.visible) { if (VW.on && !on()) unview(); return; } const D = C.VIEW[A.near] || C.VIEW.furnace, ang = A.yaw + D.az * 0, t = V3(A.pos.x, A.pos.y + 0.42, A.pos.z), k = 1 - Math.exp(-0.05 * 14);
    if (!VW.p) { VW.p = t.clone(); VW.look.copy(t); } VW.look.lerp(t, k); const want = V3(VW.look.x + Math.sin(D.az) * D.d, D.h, VW.look.z + Math.cos(D.az) * D.d); VW.p.lerp(want, k); cam.position.copy(VW.p); cam.lookAt(VW.look); }
  // (Dominic 7 Dec) he only exists in the Ledge room, so a View has to show that room; where she came from is kept and she is put back there when the View ends (a tap on the scene, or his job ending), so a View never leaves her stuck inside the house
  function view() { if (!on() || typeof CharView === 'undefined' || !CharView.st) return false; const tab = document.querySelector('nav#tabs [data-tab=home]'), t0 = typeof ui !== 'undefined' && ui ? ui.tab : null; if (tab && !(CharView.st.home)) { if (!VW.on) VW.from = t0 && t0 !== 'home' ? t0 : null; tab.click(); }
    if (CharView.HM && CharView.HM.area === 'basement' && CharView.bsTo) CharView.bsTo('ledge'); VW.on = true; VW.p = null; CharView.st.homeCam = camHook; if (!VW.tapAway) { VW.tapAway = true; document.addEventListener('pointerdown', (e) => { if (VW.on && e.target && e.target.closest && e.target.closest('#charWrap canvas')) unview(); }, true); } return true; }
  function unview() { if (CharView.st.homeCam === camHook) CharView.st.homeCam = null; const was = VW.on, from = VW.from; VW.on = false; VW.p = null; VW.from = null;
    if (was && from) setTimeout(() => { try { if (typeof ui !== 'undefined' && ui && ui.tab === 'home') { const t = document.querySelector('nav#tabs [data-tab=' + from + ']'); if (t) t.click(); } } catch (e) {} }, 250); return true; }
  // dev / tests: put the cycle clock at a phase (and a fraction of it)
  function at(name, f) { const s = cur(); if (!s) return false; let t = 0; for (const p of C.CYCLE[s.k]) { if (p.n === name) { s.acc = t + p.s * (f == null ? 0 : f); s.at = Date.now(); return true; } t += p.s; } return false; }
  const state = () => { const s = cur(), w = s ? who(s) : null, rc = rec(s), G = typeof CharView !== 'undefined' && CharView.st && CharView.st.gnd; return { on: !!s, running: !!s, smither: w || pref(), mole: !!s && w === 'mole', slot: s ? s.slot || C.SLOT : null, k: s && s.k, i: s && s.i, acc: s && s.acc, made: s && s.made, phase: w === 'her' ? H.phase : A.ph, near: w === 'her' ? H.target : A.near, pos: w === 'her' && G ? [G.x, G.y || 0, G.z] : [A.pos.x, A.pos.y, A.pos.z], yaw: w === 'her' && G ? G.face : A.yaw, out: rc && rc.out, hammer: w === 'her' ? !!(H.job && H.job.kind === 'anvil') : !!(A.ham && A.ham.visible), strike: A.strike ? A.strike.toArray() : null, item: A.item.ore && A.item.ore.visible ? 'ore' : A.item.ingot && A.item.ingot.visible ? 'ingot' : null, viewing: VW.on, her: { target: H.target, arrived: H.arrived, walking: H.walking, job: H.job ? H.job.kind : null, lp: H.job ? H.job.lp : null }, centre: !!main(), halo: (w === 'mole' && A.I && A.I.root && typeof LockInHalo !== 'undefined') ? LockInHalo.stats(A.I.root) : { built: false } }; };
  const MS = { cfg: C, manual: false, hold: false, on, running, smither, setSmither, slotOf, start, send: (o) => start(Object.assign({ smither: 'mole' }, o || {})), recall: () => stop('recall'), stop, step, advance, takeAway, frame, herJob, dist, view, unview, at, state, station, stationName, pick, canMake: (k, i) => usable(recs(k)[i]), halted, cycle: cyc, get actor() { return A; } };
  return MS;
})();

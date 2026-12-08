/* ---------- Mole pet (Mia's mole_turnaround / mole_details / pet_mole): a chubby dark-furred mole with a pink star nose, closed happy eyes, rosy cheeks,
   pink hands and feet, a brass miner's lamp on a leather headband and a leather satchel on a cross strap. In Explore and on the Ledge he trots after her. He is a standard 5-star beginner pet now:
   his haul / fetch / tether abilities are gone, and tapping him opens the shared pet view (src/pet_view.js, PetView) like any beast. Equipped and dismissed from the Character tab's
   merged open slot (Equip.companion / Mole.start / Mole.stop). Public API: M (state) start() stop() tick(dt) build(solo) mix(I, dt) preview(slot) stopPreview() moleHit(sx, sy) dist() on ---------- */
const Mole = (() => {
  const M = { on: false, g: null, st: 'off', pos: null, face: 0, path: null, pi: 0, moved: 0, t: 0, cool: 0, replan: 0, goal: null, walk: 0 };
  const inLedge = () => typeof CharView !== 'undefined' && CharView.st && CharView.st.home && CharView.st.gnd;
  const onMap = () => typeof Explore !== 'undefined' && Explore.on;
  const live = () => onMap() || inLedge();
  const WS = () => inLedge() ? 1 : Explore.WS, H = NPC_MODELS.mole_pet.nativeH; // standing height in metres (her knee-to-hip: a pet she looks down at): Art's model's
  const worldScene = () => { if (inLedge()) return CharView.scene || (CharView.rig && CharView.rig.root && CharView.rig.root.parent) || (CharView.HM && CharView.HM.g && CharView.HM.g.parent) || null; return (typeof M3 !== 'undefined' && M3.scene) || null; };
  const hAt = (x, y) => inLedge() ? ((CharView.st.gnd && CharView.st.gnd.y) || 0) : Explore.hAt(x, y);
  // ---- model (t740u): Art's mole GLB (NPC_MODELS.mole_pet in src/creatures/data.js: game size, 0.78 m, feet on y 0, facing +z; clips Idle / Walk / Deposit),
  // built by NpcModels / Creatures like Mosby and Theus (chalk toon + ink). The procedural mole is gone. g is a group at her map scale (1 = 1 m); the GLB
  // instance goes in once it has loaded (g.userData.inst).
  const MR = () => NPC_MODELS.mole_pet;
  // the GLB instance (own bones + mixer): screenEnc for the map renderer, plain for the Mole screen's own renderer (outputEncoding sRGB)
  function inst(solo) { if (typeof NpcModels === 'undefined' || typeof Creatures === 'undefined') return null; NpcModels.make('mole_pet'); /* registers the row + starts the load */ if (!Creatures.ready('mole_pet')) return null;
    const I = solo ? Creatures.make('mole_pet') : NpcModels.spawn('mole_pet'); if (!I) return null; I.root.traverse((n) => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = !!solo; } }); I.key = null; return I; }
  // (Dominic, 26 Nov: "He needs to have the new mole's arms put to the sides while resting") at rest - the Idle clip, or no clip yet - arm.L / arm.R are
  // turned down by MR().armsRest (about the body's forward axis, through the shoulder pivot) on top of the clip; eased in / out over blendS as Idle starts /
  // ends, so Walk and Deposit play exactly as Art made them. The clip's own arm pose is put back before each mixer update, so the offset never builds up
  const _aq = new THREE.Quaternion(), _ax = new THREE.Vector3();
  function mix(I, dt) { const A = MR().armsRest; if (!A) return I.mixer.update(dt);
    const B = I.armB || (I.armB = ['L', 'R'].map((k) => { let b = null; I.root.traverse((o) => { if (o.isBone && o.name === 'arm.' + k) b = o; }); return b && { b, s: k === 'L' ? -1 : 1, q0: b.quaternion.clone() }; }).filter(Boolean));
    for (const a of B) a.b.quaternion.copy(a.q0); I.mixer.update(dt); for (const a of B) a.q0.copy(a.b.quaternion);
    const on = !I.key || I.key === 'idle' ? 1 : 0, w0 = I.armW == null ? on : I.armW; I.armW = w0 + Math.sign(on - w0) * Math.min(Math.abs(on - w0), dt / A.blendS);
    const w = I.armW * I.armW * (3 - 2 * I.armW); if (w <= 0) return; _ax.fromArray(A.axis);
    for (const a of B) { _aq.setFromAxisAngle(_ax, a.s * A.deg * Math.PI / 180 * w); a.b.quaternion.premultiply(_aq); } }
  function attach(g) { if (g.userData.inst) return g.userData.inst; const I = inst(g.userData.solo); if (!I) return null; g.add(I.root); g.userData.inst = I; let m0 = null; I.root.traverse((n) => { if (!m0 && n.isMesh) m0 = n; }); if (m0) m0.onBeforeRender = g.userData.guard; NpcModels.play(I, 'idle'); return I; }
  function build(solo) { const g = new THREE.Group(); g.name = 'petMole'; g.userData.solo = !!solo;
    // never drawn outside Explore or the Ledge when parented to a scene by mistake
    g.userData.guard = () => { if (g.userData.solo) return; if (typeof Explore !== 'undefined' && !Explore.on && !inLedge() && g.parent && g.parent.isScene) g.visible = false; };
    attach(g); return g; }
  // ---- walking: nav plan to a goal, then step along it
  function goTo(x, y) { if (inLedge()) { const P = CharView.navPlan(CharView.st.gnd, M.pos[0], M.pos[1], x, y); M.goal = [x, y]; M.path = P && P.pts && P.pts.length ? P.pts.map((p) => [p.x, p.z]) : [[x, y]]; M.pi = 0; return !!P; } const P = Explore.plan(M.pos[0], M.pos[1], x, y); M.goal = [x, y]; M.path = P && P.pts && P.pts.length ? P.pts.map((p) => [p[0], p[1]]) : [[x, y]]; M.pi = 0; return !!P; }
  function step(dt, spd) { if (!M.path || M.pi >= M.path.length) return true; let left = spd * dt; while (left > 0 && M.pi < M.path.length) { const [tx, ty] = M.path[M.pi], dx = tx - M.pos[0], dy = ty - M.pos[1], d = Math.hypot(dx, dy); if (d < 1e-3) { M.pi++; continue; } const k = Math.min(1, left / d); M.pos[0] += dx * k; M.pos[1] += dy * k; left -= d * k; M.moved += d * k; M.walk += d * k; const fa = Math.atan2(dx, dy); let df = fa - M.face; df = Math.atan2(Math.sin(df), Math.cos(df)); M.face += df * Math.min(1, dt * 10); if (k >= 1) M.pi++; else break; } { const [cx, cy, hit] = collideAt(M.pos[0], M.pos[1], WS() * 0.22); if (hit) { M.pos[0] = cx; M.pos[1] = cy; const w = M.path[M.pi]; if (w && solidAt(w[0], w[1], WS() * 0.22)) M.pi++; } } /* it slides round trees and boulders too, and skips a waypoint that sits inside one */ return M.pi >= M.path.length; }
  function collideAt(x, y, rad) { if (!inLedge()) return Explore.collide ? Explore.collide(x, y, rad) : [x, y, false]; const G = CharView.st.gnd, obs = (G && G.obs) || (CharView.HM && CharView.HM.obs) || []; let cx = x, cy = y, hit = false;
    for (const o of obs) { const dx = cx - o.x, dy = cy - (o.z != null ? o.z : o.y), d = Math.hypot(dx, dy), rr = (o.r || 0) + rad; if (d < rr && d > 1e-6) { const k = rr / d; cx = o.x + dx * k; cy = (o.z != null ? o.z : o.y) + dy * k; hit = true; } else if (d < rr) { cx += rad; hit = true; } }
    if (G && G.inb && !G.inb(cx, cy)) { if (G.circR) { const L = Math.hypot(cx, cy), R = Math.max(0.2, G.circR - rad); if (L > R && L > 1e-6) { cx *= R / L; cy *= R / L; hit = true; } } else if (G.bnd) { const B = G.bnd, p = rad; cx = Math.max(B.X0 + p, Math.min(B.X1 - p, cx)); cy = Math.max(B.Z0 + p, Math.min(B.Z1 - p, cy)); hit = true; } }
    return [cx, cy, hit]; }
  function solidAt(x, y, rad) { if (!inLedge()) return !!(Explore.solidAt && Explore.solidAt(x, y, rad)); const [cx, cy, hit] = collideAt(x, y, rad); return !!(hit && Math.hypot(cx - x, cy - y) > rad * 0.15); }
  function her() { if (inLedge()) { const G = CharView.st.gnd; return G ? [G.x, G.z] : null; } return Explore.here(); }
  function spawnNear() { const h = her(); if (!h) return false; const face = inLedge() ? (CharView.st.gnd.face || 0) : ((Explore.EX && Explore.EX.az) || 0); const x = h[0] - Math.sin(face) * WS() * 2.4, y = h[1] - Math.cos(face) * WS() * 2.4; let k = [x, y]; if (!inLedge() && Explore.reach) k = Explore.reach(x, y); M.pos = [k[0], k[1]]; M.path = null; return true; }
  function ensure() { if (!M.g) M.g = build(); const sc = worldScene(); if (!sc) return; if (!M.g.parent) sc.add(M.g); else if (M.g.parent !== sc) { M.g.parent.remove(M.g); sc.add(M.g); } }
  function start() { M.on = true; S.mole = Object.assign(S.mole || {}, { out: true }); M.st = 'follow'; M.cool = 0.5; if (live()) { ensure(); if (!M.pos) spawnNear(); M.g.visible = true; } if (typeof Equip !== 'undefined' && Equip.applyCompanion) Equip.applyCompanion('mole'); if (typeof save === 'function') save(); return true; }
  function stop() { M.on = false; S.mole = Object.assign(S.mole || {}, { out: false }); M.st = 'off'; park(); if (typeof Equip !== 'undefined' && Equip.applyCompanion) Equip.applyCompanion(null); if (typeof save === 'function') save(); return true; }
  function park() { M.path = null; if (M.g) { M.g.visible = false; if (M.g.parent) M.g.parent.remove(M.g); } M.pos = null; }
  // ---- per frame (Explore or the Ledge): he follows her, nothing else
  function tick(dt) { M.t += dt; if (!M.on || !live()) return; ensure(); if (!M.pos && !spawnNear()) return; const g = M.g, w = WS(), h = her(); if (!h) return; g.visible = true; M.replan -= dt;
    const dH = Math.hypot(h[0] - M.pos[0], h[1] - M.pos[1]); const partyOn = onMap() && typeof BeastParty !== 'undefined' && !!BeastParty.target(); if (dH > w * 60 && !partyOn) spawnNear(); // left far behind (a long run or a door): he pops up beside her (not while he is off fighting her target, t1290u)
    let spd = w * 3.4, moving = false;
    const party = onMap() && typeof BeastParty !== 'undefined' && (M.partyDt = dt, M.partyStep = (sp) => { const x0 = M.pos[0], y0 = M.pos[1]; step(dt, sp); return Math.hypot(M.pos[0] - x0, M.pos[1] - y0); }, BeastParty.steerMole()); // (t1290u) she is fighting: he joins her fight (src/beast_party.js)
    if (party) { moving = BeastParty.moleMoving(); if (moving) spd = w * 3.4 * BeastParty.CFG.SPEED_K; }
    else if (dH > w * 3.2) { if (M.replan <= 0 || !M.path) { const a = Math.atan2(M.pos[1] - h[1], M.pos[0] - h[0]); goTo(h[0] + Math.cos(a) * w * 2.2, h[1] + Math.sin(a) * w * 2.2); M.replan = 0.6; } spd = w * (3.4 + Math.min(9, (dH / w - 3) * 0.9)); moving = !step(dt, spd); } else { M.path = null; const fa = Math.atan2(h[0] - M.pos[0], h[1] - M.pos[1]); let df = fa - M.face; df = Math.atan2(Math.sin(df), Math.cos(df)); M.face += df * Math.min(1, dt * 4); }
    // pose (t740u): Art's clips. Walk while he moves (played at his speed: metres per cycle MR().walkStride, up to walkTsMax x), Idle at rest
    // (t741u) Art's Walk only carries him walkStride per cycle (a short waddle), far below his trot: past hop.v0 he bounds instead - hops of hop.len
    // (longer once the rate reaches hop.hzMax), paws off the ground but for the hop.contact share of each, so they never skate along the ground
    const R0 = MR(), HP = R0.hop, gy = hAt(M.pos[0], M.pos[1]), v = moving ? spd / w : 0, hk = v > HP.v0 ? 1 : 0; M.hk = (M.hk || 0) + (hk - (M.hk || 0)) * Math.min(1, dt * 10);
    let hy = 0; if (M.hk > 0.01) { const hz = Math.min(HP.hzMax, Math.max(v, HP.v0) / HP.len), L = Math.max(v, HP.v0) / hz; M.hop = ((M.hop || 0) + dt * hz) % 1; const u = M.hop / (1 - HP.contact * Math.min(1, HP.vRef / Math.max(v, 1e-3))); /* (the faster, the briefer each touch-down: the slide on it stays about the same) */ hy = u < 1 ? HP.h * Math.min(HP.hMaxK, L / HP.len) * Math.sin(Math.PI * u) * M.hk : 0; } else M.hop = 0;
    const PL = party && M.partyLunge ? M.partyLunge : [0, 0]; g.scale.setScalar(w); g.position.set(M.pos[0] + PL[0], gy + hy * w, M.pos[1] + PL[1]); g.rotation.set(HP.lean * M.hk, M.face, 0);
    const I = attach(g); if (I) { if (v > R0.walkMin) { NpcModels.play(I, 'walk'); if (I.act) I.act.timeScale = Math.min(R0.walkTsMax, v * I.clips[R0.clips.walk].duration / R0.walkStride); }
      else { NpcModels.play(I, 'idle'); if (I.act) I.act.timeScale = 1; }
      mix(I, dt); } }
  // ---- tap him in the world: the shared pet view opens (src/pet_view.js)
  function moleHit(sx, sy) { if (!M.g || !M.g.visible || !M.pos || typeof M3 === 'undefined' || !M3.project) return false; const w = WS(), a = M3.project(M.pos[0], M.pos[1], 0), b = M3.project(M.pos[0], M.pos[1], w * H); if (a[0] < -999) return false; const r = Math.max(30, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.75); return Math.hypot((a[0] + b[0]) / 2 - sx, (a[1] + b[1]) / 2 - sy) < r; }
  // metres from her (null when he is not out on the map)
  function dist() { const h = M.on && live() ? her() : null; return h && M.pos ? Math.hypot(h[0] - M.pos[0], h[1] - M.pos[1]) / WS() : null; }
  // ---- the pet view's turntable 3D preview (drag to turn him, like the Character screen)
  function preview(slot) { if (!slot || typeof THREE === 'undefined') return; if (M.pv) { try { M.pv.R.dispose(); M.pv.R.forceContextLoss(); } catch (e) {} M.pv = null; } /* (t577u: dispose() alone kept a whole WebGL context alive per preview) */ const cv = document.createElement('canvas'); slot.insertBefore(cv, slot.firstChild); let R; try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { return; }
    const w = slot.clientWidth || 320, h = slot.clientHeight || 220; R.setPixelRatio(Math.min(QUALITY.dpr, window.devicePixelRatio || 1)); R.setSize(w, h, false); R.outputEncoding = THREE.sRGBEncoding; const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, w / h, 0.05, 20); cam.position.set(0, 0.62, 3.1); cam.lookAt(0, 0.46, 0);
    sc.add(new THREE.HemisphereLight(0xfff1dc, 0x5a4236, 0.75)); const L1 = new THREE.DirectionalLight(0xfff0dc, 0.9); L1.position.set(1.4, 2.4, 2.6); sc.add(L1); const L2 = new THREE.DirectionalLight(0xbfd8ff, 0.35); L2.position.set(-2, 1, -1.5); sc.add(L2);
    const g = build(true); g.scale.setScalar(1 / H); /* (the screen frames a unit-tall mole) */ g.visible = true; sc.add(g); const gr = new THREE.Mesh(new THREE.CircleGeometry(0.62, 40), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25 })); gr.rotation.x = -Math.PI / 2; sc.add(gr);
    const P = M.pv = { R, sc, cam, g, yaw: 0.5, vy: 0.4, drag: null }; cv.addEventListener('pointerdown', (e) => { P.drag = e.clientX; P.vy = 0; try { cv.setPointerCapture(e.pointerId); } catch (_) {} }); cv.addEventListener('pointermove', (e) => { if (P.drag == null) return; P.yaw += (e.clientX - P.drag) * 0.012; P.vy = (e.clientX - P.drag) * 0.4; P.drag = e.clientX; }); const up = () => { P.drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    let t0 = performance.now(); const loop = (now) => { if (M.pv !== P || !cv.isConnected) { try { R.dispose(); } catch (e) {} if (M.pv === P) M.pv = null; return; } const dt = Math.min(0.05, (now - t0) / 1000); t0 = now; if (P.drag == null) { P.yaw += P.vy * dt; P.vy += (0.35 - P.vy) * Math.min(1, dt * 1.5); } g.rotation.y = P.yaw; { const I = attach(g); if (I) mix(I, dt); } R.render(sc, cam); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  function stopPreview() { if (!M.pv) return; try { M.pv.R.dispose(); M.pv.R.forceContextLoss(); } catch (e) {} M.pv = null; }
  // hook into Explore (per-frame tick, enter/exit)
  if (typeof Explore !== 'undefined') { const t0 = Explore.tick, x0 = Explore.exit, e0 = Explore.enter;
    Explore.tick = (dt) => { t0(dt); try { tick(dt); } catch (e) { console.error(e); } };
    const tp0 = Explore.tap; Explore.tap = (sx, sy, ...r) => { if (Explore.on && moleHit(sx, sy) && typeof PetView !== 'undefined') { PetView.open({ kind: 'mole' }); return 'mole'; } return tp0(sx, sy, ...r); };
    Explore.exit = (...a) => { const r = x0(...a); park(); return r; };
    Explore.enter = (...a) => { const r = e0(...a); if (r !== false) { S.mole = Object.assign(S.mole || {}, { on: false, haul: false });
      const want = (typeof Equip !== 'undefined' && Equip.companionOn) ? Equip.companionOn('mole') : S.mole.out !== false;
      S.mole.out = !!want; if (want) { if (!M.on) { M.on = true; M.st = 'follow'; M.cool = 0.5; } } else if (M.on) stop(); } return r; }; }
  const planTo = (x, y) => goTo(x, y); // (t1290u) BeastParty paths him to her target
  return { M, mix, start, stop, park, tick, build, moleHit, dist, preview, stopPreview, planTo, get on() { return M.on; } };
})();

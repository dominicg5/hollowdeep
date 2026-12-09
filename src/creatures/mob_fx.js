/* ---------- (t772u, Dominic 29 Nov) MobFx: a procedural layer on top of Art's creature clips. Every number is in MOB_FX (src/creatures/data.js).
   Creatures' player() calls MobFx.install(I) on every instance (playground and map): it wraps the mixer's update so after each clip pose this layer adds
     - flight (the hawk lifts off in a fight, flaps, lands and folds its wings down out of one), wings looped faster (the dragonfly),
     - attack moves (a swoop / lunge at her, the pebblepuff's hop, the toad's arm swing) timed to the row's atkHitAt,
     - attack effects (the drake's blue breath, the wisp's flame wave) and the wisp's flame aura,
     - a clean walk for the toad / mantis (their clip's leg tracks swapped for an even alternating gait),
     - a flinch in place of the Hit clip, and the coin-burst death in place of Death.
   The game tells it: MobFx.combat(I, on) each tick, MobFx.hit(I) on a hit (true = flinched, skip the Hit clip), MobFx.death(I) on a kill (true = no Death clip;
   hide the creature after MobFx.popS()), MobFx.reset(I) on respawn. Offsets move I.model inside I.root (metres, +z its front). ---------- */
const MobFx = (() => {
  const T = () => (typeof MOB_FX !== 'undefined' ? MOB_FX : null), D2R = Math.PI / 180, TAU = Math.PI * 2;
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const _gq = [1, 0, 0, 0]; const _zAxis = typeof THREE !== 'undefined' ? new THREE.Vector3(0, 0, 1) : null;
  let TX = null, CTX = null; const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _a = new THREE.Vector3(), _v = new THREE.Vector3(), _m = new THREE.Matrix4();
  function tex() { if (TX) return TX; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); TX = new THREE.CanvasTexture(c); return TX; }
  function coinTex() { if (CTX) return CTX; const u = typeof COIN_DROPS !== 'undefined' && COIN_DROPS.ICON && COIN_DROPS.ICON.one; CTX = u ? new THREE.TextureLoader().load(u) : tex(); if (u) { if ('colorSpace' in CTX) CTX.colorSpace = THREE.SRGBColorSpace; else CTX.encoding = THREE.sRGBEncoding; } return CTX; }
  const rowOf = (I) => { const t = T(), id = I.def && I.def.id; return t && id ? t.rows[id] || null : null; };
  // a bone's orientation in the model's frame (no scale), then a turn about a model-frame axis through the bone
  function mq(I, b, out) { out.identity(); for (let o = b; o && o !== I.model; o = o.parent) out.premultiply(o.quaternion); return out; }
  function turn(I, b, r, k) { if (!b || !k) return; mq(I, b, _q2).invert(); _a.set(r[0], r[1], r[2]).normalize().applyQuaternion(_q2); _q.setFromAxisAngle(_a, r[3] * k * D2R); b.quaternion.multiply(_q); }
  // (arena28 t834u+) keyframes [t, a, b, c...] in seconds since the Attack started, eased (smoothstep) key to key; holds the first / last key outside them
  function kf(K, t, out) { const n = K[0].length - 1; out.length = n; if (t <= K[0][0]) { for (let i = 0; i < n; i++) out[i] = K[0][i + 1]; return out; } for (let j = 1; j < K.length; j++) if (t <= K[j][0]) { const u = ss(K[j - 1][0], K[j][0], t); for (let i = 0; i < n; i++) out[i] = K[j - 1][i + 1] + (K[j][i + 1] - K[j - 1][i + 1]) * u; return out; } const L = K[K.length - 1]; for (let i = 0; i < n; i++) out[i] = L[i + 1]; return out; }
  const _kv = [], AX = [[1, 0, 0, 1], [0, 1, 0, 1], [0, 0, 1, 1]];
  function install(I) { const R = rowOf(I), S = I.fx = { R, t: 0, cur: null, curT: 0, combat: false, air: 0, walkW: 0, walkT: 0, fl: -1, dead: -1, p0: I.model.position.clone(), r0: I.model.rotation.x, s0: I.model.scale.clone(), parts: null, waveDone: true, emit: 0, gq: {} };
    const B = {}; for (const b of I.bones || []) B[b.name] = b; S.B = B; S.rest = I.rest || {};
    const p0 = I.play; I.play = (n, once) => { S.cur = n; S.curT = 0; S.waveDone = false; return p0(n, once); };
    if (!R) { wrap(I); return I; }
    const C = I.def.clips || {};
    if (R.wingK) { const re = new RegExp(R.wingRe || '^wing'), idle = I.clips[C.idle]; for (const k in I.clips) { const c = I.clips[k]; if (!c._fxW) { c._fxW = c.tracks.filter((t) => re.test(t.name.split('.')[0])); c.tracks = c.tracks.filter((t) => !re.test(t.name.split('.')[0])); } }
      if (idle && idle._fxW.length) { const wc = idle._fxWc || (idle._fxWc = new THREE.AnimationClip('fxWings', idle.duration, idle._fxW)), a = I.mixer.clipAction(wc); a.setLoop(THREE.LoopRepeat, Infinity); a.timeScale = R.wingK; a.play(); S.wingA = a; } }
    if (R.land) { const c = I.clips[R.land.clip]; S.land = {}; if (c) for (const n of R.land.bones) { const t = c.tracks.find((q) => q.name === n + '.quaternion'); if (t && B[n]) S.land[n] = new THREE.Quaternion().fromArray(t.values, 0); } } /* (t779) Art's Landed hold: its first key per wing bone */
    if (R.gait && R.gait.quad) { const Q = R.gait.quad, k = (I.def.size || 1), sc = I.model.scale.x; I.root.updateMatrixWorld(true); S.ik = {}; /* (arena28) the quad gait is two-bone IK in the model's side plane (y up, z forward): per leg the hip / knee / ankle at rest, in metres at size 1, and the rest angles of thigh and shin (psi = atan2(z, y)) */
      const P = (b) => { const v = b.getWorldPosition(new THREE.Vector3()); I.model.worldToLocal(v); return [v.y * sc / k, v.z * sc / k]; };
      for (const lg in Q.legs) { const b1 = B[lg + '.01'], b2 = B[lg + '.02'], b3 = B[lg + '.03']; if (!b1 || !b2 || !b3) continue; const h = P(b1), kn = P(b2), an = P(b3), l1 = Math.hypot(kn[0] - h[0], kn[1] - h[1]), l2 = Math.hypot(an[0] - kn[0], an[1] - kn[1]), p1 = Math.atan2(kn[1] - h[1], kn[0] - h[0]), p2 = Math.atan2(an[1] - kn[1], an[0] - kn[0]), pt = Math.atan2(an[1] - h[1], an[0] - h[0]);
        let sg = Math.sin(p1 - pt) >= 0 ? 1 : -1; S.ik[lg] = { l1, l2, p1, p2, y: an[0] - h[0], z: an[1] - h[1], sg }; }
      S.cycleM = 2 * Q.h / Q.duty; } /* one gait cycle = the ground the stance covers: a half-stroke h either side of the standing spot over duty of the cycle */
    if (R.hop) { const w = I.clips[C.walk]; if (w && !w._fxG) { w._fxG = true; w.tracks = []; /* (the bound replaces the whole Walk clip) */ } }
    if (R.gait) { const w = I.clips[C.walk]; if (w && !w._fxG) { const st = new Set(R.gait.strip); w._fxG = true; w.tracks = w.tracks.filter((t) => !st.has('*') && !st.has(t.name.split('.')[0])); /* ('*': the whole Walk clip is replaced by the gait) */ } S.walkDur = w ? w.duration : 1; }
    if ((R.breath || R.wave) && typeof THREE !== 'undefined') { const g = new THREE.Group(); g.name = 'mobFx'; I.root.add(g); S.parts = []; S.fxG = g; const col = R.breath ? R.breath.color : R.wave.color;
      for (let i = 0; i < T().PARTS; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(), color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false })); sp.visible = false; sp.raycast = () => {}; sp.renderOrder = 6; g.add(sp); S.parts.push({ sp, life: 0, max: 1, v: new THREE.Vector3(), s0: 0.1, s1: 0.3 }); } }
    if (R.aura) aura(I, R.aura);
    wrap(I); return I; }
  function aura(I, A) { const m = new THREE.MeshBasicMaterial({ color: A.color, transparent: true, opacity: A.opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide, fog: false }), U = { uT: { value: 0 }, uInf: { value: A.inflM }, uHz: { value: A.flickHz } };
    m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = 'uniform float uT; uniform float uInf; uniform float uHz;\n' + sh.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n#ifdef USE_SKINNING\n transformed += normalize(objectNormal) * uInf * (0.75 + 0.5 * sin(uT * uHz + position.y * 40.0 + position.x * 23.0));\n#endif'); };
    m.customProgramCacheKey = () => 'mobFxAura'; const L = []; I.model.traverse((o) => { if (o.isSkinnedMesh && !o.userData.isInk && !o.userData.fxAura) L.push(o); });
    for (const o of L) { const a = new THREE.SkinnedMesh(o.geometry, m); a.position.copy(o.position); a.quaternion.copy(o.quaternion); a.scale.copy(o.scale); a.bind(o.skeleton, o.bindMatrix); a.frustumCulled = false; a.castShadow = false; a.userData.fxAura = true; a.userData.isInk = true; /* (skipped like an ink hull by taps / colour checks) */ a.raycast = () => {}; a.renderOrder = 4; o.parent.add(a); }
    I.fx.auraU = U; }

  /* ---------- (Dominic 8 Dec 2026, t1346u: "I would have the glarehare jump instead of walking") R.hop: a hare's BOUND in place of the Walk clip. Only bones move (the mesh and its weights are untouched).
     The whole pose is built from the row's keyed table every frame (rest pose + body channels + two-bone IK on the four limbs), all in the model's own frame (units of the model, +y up, +z front):
       phase s (0..1 per hop) follows the DISTANCE the root really travels (one hop per D = species walk speed x periodS, in model units), so the feet cannot slide at any speed, on the map, in a fight or following her;
       a foot is PLANTED (z = land spot - D x (s - land), the ground speed) from its land phase to its lift phase, then swings (hermite, matching the plant's speed at both ends) with a keyed lift;
       body channels (hip drop dy / dz, hip pitch, chest / neck / head / tail / ears in degrees about the model's x) are periodic cubic splines of s.
     If the root stops while it is in the air it lands first (the clip is Idle by then), then eases out to Idle. ---------- */
  function crp(K, s) { const n = K.length; if (n === 1) return K[0][1]; s -= Math.floor(s); let a = n - 1; for (let j = 0; j < n; j++) if (s < K[j][0]) { a = j - 1; break; }
    const g = (k) => { const w = Math.floor(k / n), i = k - w * n; return [K[i][0] + w, K[i][1]]; }, p0 = g(a - 1), p1 = g(a), p2 = g(a + 1), p3 = g(a + 2), h = p2[0] - p1[0], t = (s - p1[0]) / h, t2 = t * t, t3 = t2 * t;
    const m1 = (p2[1] - p0[1]) / (p2[0] - p0[0]), m2 = (p3[1] - p1[1]) / (p3[0] - p1[0]);
    return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * h * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * h * m2; }
  const _hv = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], _hq = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()], _hX = new THREE.Vector3(1, 0, 0);
  function hopInit(I, R) { const H = R.hop, bones = I.bones || [], ix = {}; bones.forEach((b, i) => { ix[b.name] = i; }); if (!bones.length || ix.hips == null) return { ok: false };
    const par = bones.map((b) => (b.parent && ix[b.parent.name] != null ? ix[b.parent.name] : -1)), q0 = bones.map((b) => (I.rest[b.name] || b.quaternion).clone()), p0 = bones.map((b) => b.position.clone());
    const bm = new THREE.Matrix4(), ch = []; for (let o = bones[0].parent; o && o !== I.model; o = o.parent) ch.unshift(o); for (const o of ch) bm.multiply(new THREE.Matrix4().compose(o.position, o.quaternion, o.scale));
    const bp = new THREE.Vector3(), bq = new THREE.Quaternion(), bs = new THREE.Vector3(); bm.decompose(bp, bq, bs);
    const Hs = { ok: true, ix, par, q0, p0, bp, bq, k: bs.x, q: bones.map(() => new THREE.Quaternion()), p: bones.map(() => new THREE.Vector3()), MQ: bones.map(() => new THREE.Quaternion()), MP: bones.map(() => new THREE.Vector3()), RQ: [], RP: [], s: 0, on: false, w: 0, lp: null, limbs: [] };
    hopFk(Hs, q0, p0, Hs.RQ, Hs.RP); Hs.RQ = Hs.RQ.map((q) => q.clone()); Hs.RP = Hs.RP.map((v) => v.clone());
    for (const [nm, kind] of [['leg.L', 'hind'], ['leg.R', 'hind'], ['arm.L', 'fore'], ['arm.R', 'fore']]) { const i1 = ix[nm + '.01'], i2 = ix[nm + '.02'], i3 = ix[nm + '.03']; if (i1 == null || i2 == null || i3 == null) continue;
      const r1 = Hs.RP[i2].clone().sub(Hs.RP[i1]), r2 = Hs.RP[i3].clone().sub(Hs.RP[i2]); Hs.limbs.push({ nm, kind, i1, i2, i3, r1, r2, l1: Math.hypot(r1.y, r1.z), l2: Math.hypot(r2.y, r2.z), f1: Math.atan2(r1.z, r1.y), f2: Math.atan2(r2.z, r2.y) }); }
    return Hs; }
  // model-frame orientation / position of every bone from local quats qs / positions ps (bones are listed parents first)
  function hopFk(Hs, qs, ps, MQ, MP) { const n = qs.length; for (let i = 0; i < n; i++) { const pi = Hs.par[i]; if (!MQ[i]) { MQ[i] = new THREE.Quaternion(); MP[i] = new THREE.Vector3(); }
      if (pi < 0) { MQ[i].copy(Hs.bq).multiply(qs[i]); MP[i].copy(ps[i]).multiplyScalar(Hs.k).applyQuaternion(Hs.bq).add(Hs.bp); } else { MQ[i].copy(MQ[pi]).multiply(qs[i]); MP[i].copy(ps[i]).multiplyScalar(Hs.k).applyQuaternion(MQ[pi]).add(MP[pi]); } } }
  // the keyed pose at phase s -> Hs.q / Hs.p (local) for every bone
  function hopPose(Hs, H, s, D) { const n = Hs.q.length, MQ = Hs.MQ, MP = Hs.MP, q = Hs.q, p = Hs.p, B = H.body, fr = s - Math.floor(s), sm = (x) => x * x * (3 - 2 * x);
    for (let i = 0; i < n; i++) { q[i].copy(Hs.q0[i]); p[i].copy(Hs.p0[i]); }
    const done = new Set();
    for (let i = 0; i < n; i++) { if (done.has(i)) continue; const pi = Hs.par[i], nm = Hs.bones[i].name, Qp = pi < 0 ? Hs.bq : MQ[pi], Pp = pi < 0 ? Hs.bp : MP[pi];
      const lb = Hs.limbs.find((l) => l.i1 === i);
      if (!lb) { const key = B.rot[nm], deg = key ? crp(key, fr) : 0;
        if (nm === 'hips') { _hv[0].set(0, crp(B.dy, fr), crp(B.dz, fr)).applyQuaternion(_hq[0].copy(Qp).invert()).multiplyScalar(1 / Hs.k); p[i].add(_hv[0]); }
        MQ[i].copy(Qp).multiply(q[i]); if (deg) { _hq[1].setFromAxisAngle(_hX, deg * D2R); MQ[i].premultiply(_hq[1]); q[i].copy(_hq[0].copy(Qp).invert()).multiply(MQ[i]); }
        MP[i].copy(p[i]).multiplyScalar(Hs.k).applyQuaternion(Qp).add(Pp); continue; }
      // ---- a limb: ankle target (y, z in the model frame), two-bone IK in the model's y-z plane; each bone only turns about the model's x (no twist drift: the lateral lean of the rest pose is kept)
      const L = H[lb.kind], J = MP[i].copy(p[i]).multiplyScalar(Hs.k).applyQuaternion(Qp).add(Pp);
      let u = fr - L.land; u -= Math.floor(u); const ul = L.lift - L.land + (L.lift < L.land ? 1 : 0); let ty, tz;
      if (u <= ul) { tz = L.z - D * u; ty = L.gy; } else { const w = (u - ul) / (1 - ul), z0 = L.z - D * ul, mm = -D * (1 - ul), w2 = w * w, w3 = w2 * w;
        tz = (2 * w3 - 3 * w2 + 1) * z0 + (w3 - 2 * w2 + w) * mm + (-2 * w3 + 3 * w2) * L.z + (w3 - w2) * mm; ty = L.gy; if (L.dy) ty += crp(L.dy, w); if (L.dz) tz += crp(L.dz, w); if (L.tuck) { const g = crp(L.tuck, w); ty += (J.y + L.tk[0] - ty) * g; tz += (J.z + L.tk[1] - tz) * g; } /* (tuck: the paw drawn in toward a spot under the shoulder / hip, so a short limb stays bent in the air) */ }
      const vy = ty - J.y, vz = tz - J.z, d0 = Math.hypot(vy, vz) || 1e-6, d = Math.max(Math.abs(lb.l1 - lb.l2) * 1.002 + 1e-4, Math.min((lb.l1 + lb.l2) * 0.998, d0)), uy = vy / d0, uz = vz / d0, ny = -uz, nz = uy;
      const a = (lb.l1 * lb.l1 - lb.l2 * lb.l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, lb.l1 * lb.l1 - a * a)), sg = L.sg || 1; /* (which way the knee / elbow folds: +1 = to the left of the hip-to-ankle line looking along it - fixed, so it can never flip) */
      const ky = J.y + uy * a + sg * ny * h, kz = J.z + uz * a + sg * nz * h, ay = J.y + uy * d, az = J.z + uz * d;
      const wr = (x) => (x > Math.PI ? x - 2 * Math.PI : x < -Math.PI ? x + 2 * Math.PI : x), t1 = wr(Math.atan2(kz - J.z, ky - J.y) - lb.f1), t2 = wr(Math.atan2(az - kz, ay - ky) - lb.f2);
      MQ[lb.i1].setFromAxisAngle(_hX, t1).multiply(Hs.RQ[lb.i1]); q[lb.i1].copy(_hq[0].copy(Qp).invert()).multiply(MQ[lb.i1]); MP[lb.i2].set(J.x + lb.r1.x, ky, kz);
      MQ[lb.i2].setFromAxisAngle(_hX, t2).multiply(Hs.RQ[lb.i2]); q[lb.i2].copy(_hq[0].copy(MQ[lb.i1]).invert()).multiply(MQ[lb.i2]); MP[lb.i3].set(MP[lb.i2].x + lb.r2.x, ay, az);
      const fd = L.foot ? crp(L.foot, fr) : 0; MQ[lb.i3].setFromAxisAngle(_hX, fd * D2R).multiply(Hs.RQ[lb.i3]); q[lb.i3].copy(_hq[0].copy(MQ[lb.i2]).invert()).multiply(MQ[lb.i3]);
      done.add(lb.i2); done.add(lb.i3); } }
  function hopPost(I, S, R, dt) { const H = R.hop; let Hs = S.hopS; if (!Hs) { Hs = S.hopS = hopInit(I, R); if (Hs.ok) { Hs.bones = I.bones; Hs.D = 0; } } if (!Hs.ok) return;
    const cl = I.def.clips || {}, walking = S.cur === cl.walk && S.dead < 0, ms = (S.s0 && S.s0.x) || 1, T = H.periodS;
    Hs.D = (I.def.walkSpd || 0.5) * T / ms; /* one hop = the species walk speed x periodS of ground (model units), read live: the speed table can change */
    /* the ground it really covers: the root's own move, plus any parent group that moves it (the basement walks a group), each in world metres by the scales above it - a parent that only TURNS (the arena group follows the camera yaw) adds nothing */
    const ch = [I.root]; for (let o = I.root; o.parent && !o.parent.isScene; o = o.parent) ch.push(o.parent); let dd = 0, tot = 1; for (const o of ch) tot *= o.scale.x || 1;
    if (!Hs.lp || Hs.lp.length !== ch.length) Hs.lp = ch.map((o) => o.position.clone()); else { let up = 1; for (let i = ch.length - 1; i >= 0; i--) { const o = ch[i], l = Hs.lp[i]; dd += Math.hypot(o.position.x - l.x, o.position.z - l.z) * up; l.copy(o.position); up *= o.scale.x || 1; } }
    dd /= tot * ms; if (dd > 0.5 * Hs.D) dd = 0; /* (more than half a hop in one frame = it was put somewhere: no phantom hops) */
    if (walking) { if (!Hs.on) { Hs.on = true; Hs.s = H.startS; } let ds = dd / Hs.D; if (Hs.s - Math.floor(Hs.s) >= H.air0 && ds < 0.2 * dt / T) ds = dt / T * 0.85; /* (held back in the air - a wall, another creature: it still lands) */ Hs.s += ds; }
    else if (Hs.on) { const f = Hs.s - Math.floor(Hs.s); if (S.cur === cl.idle && S.dead < 0 && f >= H.air0) { Hs.s += dt / T; if (Hs.s - Math.floor(Hs.s) < f) Hs.on = false; } else Hs.on = false; }
    Hs.w += ((Hs.on ? 1 : 0) - Hs.w) * (1 - Math.exp(-dt * 10)); if (Hs.w < 0.01) { Hs.w = 0; return; }
    hopPose(Hs, H, Hs.s, Hs.D); const W = Hs.w, bones = I.bones;
    for (let i = 0; i < bones.length; i++) { const b = bones[i]; if (W >= 0.999) b.quaternion.copy(Hs.q[i]); else b.quaternion.slerp(Hs.q[i], W); }
    const hi = Hs.ix.hips; if (W >= 0.999) bones[hi].position.copy(Hs.p[hi]); else bones[hi].position.lerp(Hs.p[hi], W); }
  function wrap(I) { const up = I.mixer.update.bind(I.mixer); I.mixer.update = (dt) => { const r = up(dt); try { post(I, dt); } catch (e) { if (!I.fx.err) { I.fx.err = String(e); console.warn('MobFx', e); } } return r; }; }
  function emit(I, S, P, at, dir, spd, spread, life, sz) { const q = S.parts.find((x) => x.life <= 0); if (!q) return; q.sp.position.copy(at); const a = (Math.random() - 0.5) * 2 * spread * D2R, b = (Math.random() - 0.5) * 2 * spread * D2R; q.v.copy(dir).applyAxisAngle(_a.set(0, 1, 0), a); q.v.y += Math.sin(b); q.v.normalize().multiplyScalar(spd * (0.8 + Math.random() * 0.4)); q.life = q.max = life; q.s0 = sz[0]; q.s1 = sz[1]; q.sp.visible = true; q.sp.material.color.setHex(Math.random() < 0.3 ? P.core : P.color); }
  function post(I, dt) { const S = I.fx, R = S.R, t0 = T(); S.t += dt; S.curT += dt; if (!R && S.dead < 0 && S.fl < 0 && !S.spec) return; const m = I.model, C = I.def, cl = C.clips || {}, B = S.B; let oy = 0, oz = 0, ox = 0, lean = 0, sq = 1, sxz = 1, lz = 1, pitch = 0, roll = 0, yaw = 0;
    const atk = S.cur === cl.attack && S.dead < 0, at = S.curT, hit = C.atkHitAt || 0.4;
    /* a keyed pose (bone turns + root move, see the R.atk format above) at time t: the attack's own, and a boss special's (S.spec.pose, src/creatures/boss_specials.js) */
    const AT = (A, t) => { for (const n in A.bones) { const b = B[n]; if (!b) continue; kf(A.bones[n], t, _kv); for (let i = 0; i < 3; i++) if (_kv[i]) turn(I, b, AX[i], _kv[i]); }
      if (A.root) { kf(A.root, t, _kv); oz += _kv[0]; oy += _kv[1]; const pr = (_kv[2] || 0) * D2R, pz = _kv[3] || 0; pitch += pr; oy += Math.sin(pr) * pz; oz += pz * (1 - Math.cos(pr)); ox += _kv[4] || 0; roll += (_kv[5] || 0) * D2R; yaw += (_kv[6] || 0) * D2R; } };
    if (R) {
      // walk weight (eased) for the gait layer
      const walking = S.cur === cl.walk && S.dead < 0; S.walkW += ((walking ? 1 : 0) - S.walkW) * (1 - Math.exp(-dt * 10)); if (walking) S.walkT += dt;
      /* (snailnocurl, Dominic: 'when the cinderslug moves he should scrunch his body') R.scrunch {strideM, amp}: while it walks the body shortens and lengthens along its length (model z), inchworm style, one cycle per strideM metres actually travelled (creature metres, so the rhythm follows the crawl whatever the speed or size); the width and height swell as it shortens (volume kept). Eased in / out with the walk weight. A stretch / squash only - no bone turns, so never a curl */
      if (R.scrunch) { const Z = R.scrunch, p = I.root.position, k = I.def.size || 1; if (!S.sp) S.sp = p.clone(); const d = Math.hypot(p.x - S.sp.x, p.z - S.sp.z) / k; if (S.cur === cl.walk && d < 2) S.sd = (S.sd || 0) + d; S.sp.copy(p); const c = Math.sin((S.sd || 0) / Z.strideM * TAU) * Z.amp * S.walkW; lz = 1 + c; const bu = 1 / Math.sqrt(lz); sxz *= bu; sq *= bu; }
      if (R.hop) hopPost(I, S, R, dt);
      if (R.walkLiftM) oy += R.walkLiftM * S.walkW; /* (arena28: some Walk poses dip a few cm under the floor - lifted by the measured dip while it walks) */
      if (R.gait && (R.gait.strideM || R.gait.quad)) { const p = I.root.position, k = I.def.size || 1; if (!S.gp) S.gp = p.clone(); if (S.cur === cl.walk) S.gd = (S.gd || 0) + Math.hypot(p.x - S.gp.x, p.z - S.gp.z) / k; S.gp.copy(p); } /* (arena28 strideM: the gait phase follows the metres the root really travels - one cycle per strideM m of the model at size 1 - so the planted feet cannot slide, whatever the speed, size or push-back) */
      if (R.gait && S.walkW > 0.01) { const ph = (R.gait.quad ? (S.gd || 0) / S.cycleM : R.gait.strideM ? (S.gd || 0) / R.gait.strideM : S.walkT / (S.walkDur || 1)) * TAU; for (const n in R.gait.bones) { const g = R.gait.bones[n], b = B[n], r0 = S.rest[n]; if (!b || !r0) continue; const L = S.gq[n] || (S.gq[n] = new THREE.Quaternion(2, 0, 0, 0));
          /* (Walk's own tracks for these bones are gone, so when nothing else writes them they would keep last frame's pose: start from rest then) */ if (b.quaternion.equals(L)) b.quaternion.copy(r0); b.quaternion.slerp(r0, S.walkW); turn(I, b, g, (g[5] ? Math.max(0, Math.sin(ph + g[4] * D2R)) : Math.sin(ph + g[4] * D2R)) * S.walkW); L.copy(b.quaternion); }
        if (R.gait.quad) { const Q = R.gait.quad, w = S.walkW, cyc = ph / TAU; for (const lg in Q.legs) { const K = S.ik[lg]; if (!K) continue; let u = (cyc + Q.legs[lg]) % 1; if (u < 0) u += 1; const fr = lg.indexOf('legF') === 0, sw = u >= Q.duty, v = sw ? (u - Q.duty) / (1 - Q.duty) : 0, e = v * v * (3 - 2 * v), s1 = sw ? -1 + 2 * e : 1 - 2 * u / Q.duty, lift = sw ? Math.sin(Math.PI * v) : 0;
            /* (stance: the ankle stays at its standing height and slides back at the ground's speed; swing: eased forward, lifted liftM) */
            let ty = K.y + (fr ? Q.liftF : Q.liftH) * lift, tz = K.z + Q.h * s1; const d0 = Math.hypot(ty, tz), dm = (K.l1 + K.l2) * 0.998, dn = Math.abs(K.l1 - K.l2) * 1.002 + 1e-4, d = Math.max(dn, Math.min(dm, d0)); if (d !== d0) { ty *= d / d0; tz *= d / d0; }
            const pT = Math.atan2(tz, ty), al = Math.acos(Math.max(-1, Math.min(1, (K.l1 * K.l1 + d * d - K.l2 * K.l2) / (2 * K.l1 * d)))), p1 = pT + K.sg * al, ky = K.l1 * Math.cos(p1), kz = K.l1 * Math.sin(p1), p2 = Math.atan2(tz - kz, ty - ky), d1 = (p1 - K.p1) / D2R, d2 = (p2 - K.p2) / D2R;
            const seg = [[lg + '.01', d1], [lg + '.02', d2 - d1], [lg + '.03', -d2 + (fr ? Q.pawF : Q.pawH) * lift]];
            for (const [n, deg] of seg) { const b = B[n], r0 = S.rest[n]; if (!b || !r0) continue; const Lq = S.gq[n] || (S.gq[n] = new THREE.Quaternion(2, 0, 0, 0)); if (b.quaternion.equals(Lq)) b.quaternion.copy(r0); b.quaternion.slerp(r0, w); _gq[3] = deg; turn(I, b, _gq, w); Lq.copy(b.quaternion); } } }
        oy += (R.gait.bobM || 0) * Math.abs(Math.sin(ph)) * S.walkW; }
      // flight: lift off in a fight, land out of one; flap while up, wings folded down on the ground
      if (R.fly) { const F = R.fly, FM = F.flyWhenMoving; if (FM) { const p = I.root.position, k = I.root.scale.x || 1; if (!S.lp) S.lp = p.clone(); const dm = Math.hypot(p.x - S.lp.x, p.z - S.lp.z) / k; /* (t781u) moving = flying */
          if (dm < FM.jumpM && dt > 0 && dm / dt > FM.minV) S.mvT = FM.holdS; S.lp.copy(p); S.mvT = Math.max(0, (S.mvT || 0) - dt); }
        S.air += (((S.combat || S.mvT > 0 || F.always) && S.dead < 0 ? 1 : 0) - S.air) * (1 - Math.exp(-dt * 3 / F.easeS)); oy += F.h * S.air + F.bob * Math.sin(S.t * F.flapHz * TAU) * S.air;
        for (const n in R.wings) { const b = B[n], W = R.wings[n]; if (!b || !S.rest[n]) continue; b.quaternion.copy(S.rest[n]); const flap = Math.sin(S.t * F.flapHz * TAU) * S.air; turn(I, b, W.flap, flap); for (const f of W.fold || []) turn(I, b, f, 1 - S.air); }
        /* (t779) landed = Art's Landed pose on the wings and forewings, slerped to the flight pose (rest + flap) by S.air; written after the mixer, so it holds */
        if (S.land) for (const n in S.land) { const b = B[n]; if (!b) continue; _q3.copy(R.wings[n] ? b.quaternion : S.rest[n]); b.quaternion.copy(S.land[n]).slerp(_q3, S.air); } }
      // attack moves, timed to the hit
      if (atk) { const k = ss(hit * 0.25, hit, at) * (1 - ss(hit + 0.08, hit + ((R.lunge || R.jump || R.swing || {}).outS || 0.4), at));
        if (R.lunge) { oz += R.lunge.fwdM * k; oy += R.lunge.dyM * k; }
        if (R.jump) { const J = R.jump, u = (at - (hit - J.upS)) / J.upS; if (u > 0 && u < 1) oy += J.h * 4 * u * (1 - u); oz += J.fwdM * k; }
        if (R.swing) for (const r of R.swing.rot) turn(I, B[R.swing.bone], r, k);
        /* (arena28) R.atk: bone turns (degrees about the model's x / y / z, parent bones first) and a root move [dz m, dy m, pitch deg, pivot z m] keyed in time to the hit, over whatever the clip does */
        if (R.atk) { const A = R.atk; AT(A, at);
          if (A.sq) { kf(A.sq, at, _kv); sq *= _kv[0]; sxz = 1 + (1 - _kv[0]) * (A.sqBulge != null ? A.sqBulge : 0.6); } } } /* (clench: [t, y scale], the width swelling as it squashes) */
      // breath: a stream of flame from the mouth around the hit
      if (S.parts) { const P = R.breath; if (P && atk && at > hit + P.fromS && at < hit + P.toS) { const hb = B[P.bone]; if (hb) { S.emit += P.rate * dt; I.root.updateMatrixWorld(true); const mo = _v.fromArray(P.mouth); mq(I, hb, _q); const at3 = hb.localToWorld(new THREE.Vector3()); I.root.worldToLocal(at3); const sc = I.model.scale.x; at3.add(mo.multiplyScalar(sc));
            while (S.emit >= 1) { S.emit--; emit(I, S, P, at3, new THREE.Vector3(0, -0.12, 1), P.speed, P.spreadDeg, P.lifeS, P.sizeM); } } }
        const Wv = R.wave; if (Wv && atk && !S.waveDone && at >= hit - Wv.leadS) { S.waveDone = true; const reach = (C.atkReach || 0.9) + (C.bodyR || 0) + Wv.overM, spd = (reach - Wv.fromM) / Wv.leadS;
          for (let i = 0; i < Wv.n; i++) { const a = ((i / (Wv.n - 1)) - 0.5) * Wv.arcDeg * D2R, d = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)); emit(I, S, Wv, new THREE.Vector3(d.x * Wv.fromM, Wv.y, d.z * Wv.fromM), d, spd, 3, Wv.leadS + 0.15, Wv.sizeM); } }
        for (const q of S.parts) { if (q.life <= 0) continue; q.life -= dt; if (q.life <= 0) { q.sp.visible = false; q.sp.material.opacity = 0; continue; } const u = 1 - q.life / q.max; q.sp.position.addScaledVector(q.v, dt); q.v.y += 0.4 * dt; const s = q.s0 + (q.s1 - q.s0) * u; q.sp.scale.set(s, s, 1); q.sp.material.opacity = Math.min(1, 4 * (1 - u)) * 0.9; } }
      if (S.auraU) S.auraU.uT.value = S.t; }
    if (S.spec && S.spec.pose && S.dead < 0) AT(S.spec.pose, S.spec.t); /* (a boss special: Idle under it, this pose over it) */
    // flinch (instead of the Hit clip)
    if (S.fl >= 0) { const Fl = R && R.flinchFx ? Object.assign({}, t0.FLINCH, R.flinchFx) : t0.FLINCH; /* (snailnocurl: a row may override the flinch - the Caldera Snail turns its head / neck throw-back and squash off) */ S.fl += dt; const k = ss(0, Fl.inS, S.fl) * (1 - ss(Fl.inS, Fl.inS + Fl.outS, S.fl)); oz -= (Fl.backM || 0) * k; lean -= (Fl.leanDeg || 0) * D2R * k; sq = 1 - (1 - (Fl.squash || 1)) * k; if (Fl.shakeDeg) yaw += Fl.shakeDeg * D2R * k * Math.sin(S.fl * Fl.shakeHz * TAU);
      /* (arena28, 'wince, no bob back') the hit lands on the head and neck: the head throws back and shudders (bone turns, after the clip's pose), the body does not move */
      if (!S.hb) S.hb = (I.bones || []).filter((b) => /^(head|neck)(\.|$)/.test(b.name)).map((b) => ({ b, h: /^head/.test(b.name) })); for (const o of S.hb) if (Fl.headDeg || Fl.neckDeg || Fl.headShakeDeg) { turn(I, o.b, AX[0], -(o.h ? Fl.headDeg : Fl.neckDeg) * k); turn(I, o.b, AX[1], (o.h ? 1 : 0.5) * Fl.headShakeDeg * k * Math.sin(S.fl * Fl.shakeHz * TAU)); }
      if (S.fl > Fl.inS + Fl.outS) S.fl = -1; }
    // the coin-burst death: a swell, then gone
    let ds = 1; if (S.dead >= 0) { const Dd = t0.DEATH; S.dead += dt; const u = S.dead / Dd.popS; ds = u < 0.5 ? 1 + (Dd.swell - 1) * ss(0, 0.5, u) : Dd.swell * (1 - ss(0.5, 1, u)); }
    m.position.set(S.p0.x + ox, S.p0.y + oy, S.p0.z + oz); m.rotation.set(S.r0 + lean + pitch, yaw, roll); m.scale.set(S.s0.x * ds * sxz, S.s0.y * ds * sq, S.s0.z * ds * sxz * lz); }
  function combat(I, on) { if (I && I.fx) I.fx.combat = !!on; }
  function hit(I) { const S = I && I.fx; if (!S || !S.R || !S.R.flinch) return false; S.fl = 0; return true; }
  function popS() { const t = T(); return t ? t.DEATH.popS : 0; }
  function death(I) { const S = I && I.fx, t = T(); if (!S || !t) return false; S.dead = 0; S.fl = -1; burst(I); return true; }
  function reset(I) { const S = I && I.fx; if (!S) return; S.dead = -1; S.fl = -1; S.air = 0; I.model.position.copy(S.p0); I.model.rotation.x = S.r0; I.model.scale.copy(S.s0); }
  // a small rain of gold coins from where it stood: sprites in its parent's frame, run on their own frame loop
  const RAIN = []; let raf = 0;
  function burst(I) { const P = I.root.parent; if (!P) return; const Dd = T().DEATH, k = I.root.scale.x || 1, o = I.root.position, h = ((I.def.height || 1) * 0.5) * k, tx = coinTex();
    for (let i = 0; i < Dd.coins; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, fog: false })); const s = Dd.sizeM * k; sp.scale.set(s, s, 1); sp.position.set(o.x, o.y + h, o.z); sp.renderOrder = 7; sp.raycast = () => {}; P.add(sp);
      const a = Math.random() * TAU, ov = (Dd.outV[0] + Math.random() * (Dd.outV[1] - Dd.outV[0])) * k; RAIN.push({ sp, P, v: new THREE.Vector3(Math.cos(a) * ov, (Dd.upV[0] + Math.random() * (Dd.upV[1] - Dd.upV[0])) * k, Math.sin(a) * ov), y0: o.y, t: 0, life: Dd.lifeS * (0.8 + Math.random() * 0.4), g: Dd.g * k, fade: Dd.fadeS, spin: (Math.random() - 0.5) * 12 }); }
    if (!raf) { let last = performance.now(); const step = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; for (let i = RAIN.length - 1; i >= 0; i--) { const c = RAIN[i]; c.t += dt; c.v.y -= c.g * dt; c.sp.position.addScaledVector(c.v, dt); if (c.sp.position.y < c.y0) { c.sp.position.y = c.y0; c.v.set(0, 0, 0); } c.sp.material.rotation += c.spin * dt; c.sp.material.opacity = 1 - ss(c.life - c.fade, c.life, c.t);
          if (c.t >= c.life) { if (c.sp.parent) c.sp.parent.remove(c.sp); c.sp.material.dispose(); RAIN.splice(i, 1); } } raf = RAIN.length ? requestAnimationFrame(step) : 0; }; raf = requestAnimationFrame(step); } }
  // (arena28, t834u) the popbug's blast: an additive flash that swells to the blast radius and fades, a hot core, and a spray of embers; spec = the row's fuse table (blastR m, flashS, embers, colors)
  const BL = []; let blRaf = 0;
  const bTex = () => tex();
  function flashBurst(P, o, F) { const add = (sp) => { sp.raycast = () => {}; sp.renderOrder = 9; P.add(sp); return sp; }, mk = (col) => new THREE.SpriteMaterial({ map: bTex(), color: col, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false, opacity: 1 });
    const fc = F.flashColor, fl = add(new THREE.Sprite(mk(new THREE.Color(fc[0], fc[1], fc[2])))), co = add(new THREE.Sprite(mk(new THREE.Color(1, 0.95, 0.8)))), y0 = o.y, grav = 6 * (F.gravK || 1); fl.position.copy(o); co.position.copy(o);
    BL.push({ sp: fl, t: 0, life: F.flashS, s0: 0.3, s1: F.blastR * 2.8, y0, grav }, { sp: co, t: 0, life: F.flashS * 0.6, s0: 0.2, s1: F.blastR * 1.1, y0, grav });
    for (let i = 0; i < F.embers; i++) { const e = add(new THREE.Sprite(mk(new THREE.Color(fc[0], fc[1] * 0.6, fc[2])))), a = Math.random() * TAU, v = F.emberSpeed * (0.5 + Math.random() * 0.8); e.position.copy(o); BL.push({ sp: e, t: 0, life: F.emberS * (0.7 + Math.random() * 0.6), s0: F.emberM, s1: F.emberM * 0.3, v: new THREE.Vector3(Math.cos(a) * v, (1 + Math.random() * 2.2) * (F.gravK || 1), Math.sin(a) * v), y0, grav }); }
    kick(); }
  // (arena28, t834u) the popbug's blast: an additive flash that swells to the blast radius and fades, a hot core, and a spray of embers; spec = the row's fuse table (blastR m, flashS, embers, colors). scale (map: Explore.WS) is the parent-frame metres-to-units, so the flash matches blastR m on the map too
  function blast(I, F, scale) { const P = I && I.root && I.root.parent; if (!P) return; const k = scale > 0 ? scale : 1, o = I.root.position, Fs = k === 1 ? F : Object.assign({}, F, { blastR: F.blastR * k, emberSpeed: (F.emberSpeed || 3) * k, emberM: (F.emberM || 0.16) * k, gravK: k });
    flashBurst(P, new THREE.Vector3(o.x, o.y + (I.def.height || 0.6) * 0.5 * k, o.z), Fs); }
  // (arena28, t843u) projectiles - the snail's fireball. One shot flies from a launch point (model frame) to her over a fixed time (distance / speed) on an arc, homing a little on where she is
  // moving; a glowing sphere (never lit) with a halo and a short additive trail, pooled. Its colour is sampled from the creature's own texture's lava texels (lavaColor). At the end onHit(dist to her)
  // is called and a flash with embers marks the impact. The row's proj table holds every number (speed, size, launch, arc, trail, flash, embers).
  const PJ = { free: [], live: [] }, LV = {};
  function lavaColor(I, P) { const id = I.def.id; if (LV[id]) return LV[id]; let col = new THREE.Color(P.color[0], P.color[1], P.color[2]), src = 'fallback'; if (P.solid) col.convertSRGBToLinear(); /* (P.solid: a painted colour given as sRGB, drawn untonemapped - the boss lance) */ try { let img = null; I.model.traverse((o) => { if (!img && o.isMesh && o.material && o.material.map && o.material.map.image) img = o.material.map.image; }); if (img && P.lava) { const W = img.width, H = img.height, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0); const d = cx.getImageData(0, 0, W, H).data, Q = P.lava; let n = 0, r = 0, g = 0, b = 0;
        for (let i = 0; i < d.length; i += 4) if (d[i] > Q.minR && d[i] > d[i + 1] * Q.rg && d[i + 1] > d[i + 2] * Q.gb && d[i] - d[i + 2] > Q.rb) { n++; r += d[i]; g += d[i + 1]; b += d[i + 2]; } if (n > 20) { col = new THREE.Color().setRGB(r / n / 255, g / n / 255, b / n / 255, THREE.SRGBColorSpace); src = 'texture(' + n + 'px)'; } } } catch (e) { /* tainted / missing image: the row's fallback colour */ } col.src = src; return (LV[id] = col); }
  function shotMk() { const g = new THREE.Group(), core = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })), halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: bTex(), color: 0xffffff, transparent: true, depthWrite: false, depthTest: false, fog: false })), tr = [];
    core.raycast = () => {}; halo.raycast = () => {}; halo.renderOrder = 9; g.add(core); g.add(halo); const o = { g, core, halo, tr, hist: [] }; return o; }
  function shoot(I, P, aim, onHit) { const par = I.root.parent; if (!par) return null; if (PJ.live.length >= P.max) return null; const o = PJ.free.pop() || shotMk(), col = lavaColor(I, P);
    I.root.updateMatrixWorld(true); const a = I.model.localToWorld(_v.fromArray(P.launch).clone()); par.worldToLocal(a); const t0 = aim(new THREE.Vector3()); const L = Math.hypot(t0.x - a.x, t0.z - a.z);
    o.from = a; o.aim0 = t0.clone(); o.T = Math.max(P.minS || 0.3, Math.hypot(L, t0.y - a.y) / P.speed); o.t = 0; o.P = P; o.aim = aim; o.onHit = onHit; o.par = par; o.col = col; o.hist.length = 0; o.acc = 0; o.pp = null; o.core.quaternion.identity(); if (P.elong) o.core.quaternion.setFromUnitVectors(_zAxis, _v.copy(t0).sub(a).normalize()); for (const mt of [o.core.material, o.halo.material]) if (mt.toneMapped === !!P.solid) { mt.toneMapped = !P.solid; mt.needsUpdate = true; }
    o.core.scale.setScalar(P.size); o.core.material.color.copy(col).multiplyScalar(P.glow); o.halo.material.color.copy(col); o.halo.material.opacity = P.haloA; o.halo.scale.setScalar(P.size * P.haloK); o.g.position.copy(a); par.add(o.g); o.g.visible = true;
    while (o.tr.length < P.trail) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: bTex(), color: 0xffffff, transparent: true, depthWrite: false, depthTest: false, fog: false })); sp.raycast = () => {}; sp.renderOrder = 8; o.tr.push(sp); }
    for (const sp of o.tr) { sp.material.color.copy(col); if (sp.material.toneMapped === !!P.solid) { sp.material.toneMapped = !P.solid; sp.material.needsUpdate = true; } sp.visible = false; par.add(sp); }
    PJ.live.push(o); kick(); return o; }
  function pjStep(dt) { const aim = new THREE.Vector3(); for (let i = PJ.live.length - 1; i >= 0; i--) { const o = PJ.live[i], P = o.P; o.t += dt; const u = Math.min(1, o.t / o.T); o.aim(aim); const hx = o.aim0.x + (aim.x - o.aim0.x) * P.homing * u, hy = o.aim0.y + (aim.y - o.aim0.y) * P.homing * u, hz = o.aim0.z + (aim.z - o.aim0.z) * P.homing * u;
      o.g.position.set(o.from.x + (hx - o.from.x) * u, o.from.y + (hy - o.from.y) * u + P.arcM * 4 * u * (1 - u), o.from.z + (hz - o.from.z) * u); const pulse = 1 + 0.12 * Math.sin(o.t * 40); if (P.elong) { /* (a bolt, not a ball: the core stretched along its flight) */ if (!o.pp) o.pp = o.g.position.clone(); _v.copy(o.g.position).sub(o.pp); if (_v.lengthSq() > 1e-10) { _q.setFromUnitVectors(_zAxis, _v.normalize()); o.core.quaternion.copy(_q); } o.pp.copy(o.g.position); o.core.scale.set(P.size * pulse, P.size * pulse, P.size * P.elong); } else o.core.scale.setScalar(P.size * pulse);
      o.acc += dt; if (o.acc >= P.trailS / P.trail) { o.acc = 0; o.hist.unshift(o.g.position.clone()); if (o.hist.length > P.trail) o.hist.pop(); }
      for (let k = 0; k < o.tr.length; k++) { const sp = o.tr[k], h = o.hist[k]; if (!h) { sp.visible = false; continue; } sp.visible = true; sp.position.copy(h); const f = 1 - (k + 1) / (o.tr.length + 1); sp.scale.setScalar(P.size * P.haloK * 0.9 * f); sp.material.opacity = P.haloA * f; }
      if (u >= 1) { const g = o.g.position, d = Math.hypot(aim.x - g.x, aim.z - g.z); PJ.live.splice(i, 1); o.par.remove(o.g); for (const sp of o.tr) o.par.remove(sp); PJ.free.push(o); const F = { flashColor: [o.col.r, o.col.g, o.col.b], flashS: P.flashS, blastR: P.flashM / 2.8, embers: P.embers, emberSpeed: P.emberSpeed, emberS: 0.5, emberM: P.size * 0.7, gravK: P.k || 1 }; /* (P.k: metres-to-map-units, so the embers fall right at map scale) */
        flashBurst(o.par, g.clone(), F); try { o.onHit && o.onHit(d); } catch (e) { console.warn('MobFx proj', e); } o.par = o.aim = o.onHit = null; /* (t891u: a pooled shot no longer holds the arena it last flew in - its creatures' vertex arrays - after the arena closes) */ } } }
  function kick() { if (blRaf) return; let last = performance.now(); const step = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; pjStep(dt);
      for (let i = BL.length - 1; i >= 0; i--) { const c = BL[i]; c.t += dt; const u = Math.min(1, c.t / c.life), sc = c.s0 + (c.s1 - c.s0) * (c.v ? u : 1 - (1 - u) * (1 - u)); c.sp.scale.set(sc, sc, 1); c.sp.material.opacity = c.v ? 1 - u : (1 - u) * (1 - u); if (c.v) { c.v.y -= (c.grav || 6) * dt; c.sp.position.addScaledVector(c.v, dt); const fl = c.y0 != null ? c.y0 : 0.02; if (c.sp.position.y < fl) c.sp.position.y = fl; }
        if (c.t >= c.life) { if (c.sp.parent) c.sp.parent.remove(c.sp); c.sp.material.dispose(); BL.splice(i, 1); } } blRaf = (BL.length || PJ.live.length) ? requestAnimationFrame(step) : 0; }; blRaf = requestAnimationFrame(step); }
  // (t886u) the popbug's fuse, shared by the arena (char3d pgaHit) and the map (WorldGolems.strike). A hit that would leave it at or below belowHp - including a killing blow - lights the fuse and keeps it at at least 1 HP. Once lit, later hits cannot kill it: the blast is its death (it still pays coins and XP, and blastDmg if she is inside blastR). Materials are cloned per instance so a lit one does not tint every other popbug (Creatures.clone shares mats).
  const _fuseC = new THREE.Color();
  function fuseOf(C) { return C && C.fuse; }
  function fuseOwnMats(I) { if (!I || I.fuseOwn) return I; I.fuseOwn = true; const map = new Map(), cp = (m) => { if (!m) return m; if (map.has(m)) return map.get(m); const c = m.clone(); map.set(m, c); return c; };
    I.root.traverse((o) => { if (o.isMesh && o.material) o.material = Array.isArray(o.material) ? o.material.map(cp) : cp(o.material); }); if (I.mats) I.mats = I.mats.map(cp); return I; }
  function fuseTint(I, k, F) { if (!I) return; F = F || (I.def && I.def.fuse) || { color: [1, 0.1, 0.05], tint: 0.6, glow: 1 }; fuseOwnMats(I); if (!I.fuseM) I.fuseM = (I.mats || []).filter((q) => q.emissive && q.type !== 'MeshBasicMaterial').map((q) => ({ q, c: q.color.clone(), e: q.emissive.clone() }));
    const tint = F.tint != null ? F.tint : 0.6, glow = F.glow != null ? F.glow : 1; for (const o of I.fuseM) { o.q.color.copy(o.c).lerp(_fuseC.setRGB(F.color[0], F.color[1], F.color[2]), k * tint); o.q.emissive.setRGB(F.color[0] * k * glow, F.color[1] * k * glow, F.color[2] * k * glow); } }
  function fuseHit(g, C, dmg) { const F = fuseOf(C), n = Math.max(0, +dmg || 0); if (!F) { g.hp = Math.max(0, (g.hp || 0) - n); return { died: g.hp <= 0, lit: false, started: false }; }
    if (g.fuse != null) { g.hp = Math.max(1, g.hp - n); return { died: false, lit: true, started: false }; }
    const next = Math.max(0, (g.hp || 0) - n); if (next <= F.belowHp) { g.hp = Math.max(1, next); g.fuse = F.fuseS; g.fuseT = 0; g.fuseP = 0; g.hunt = true; return { died: false, lit: true, started: true }; }
    g.hp = next; return { died: false, lit: false, started: false }; }
  function fuseTick(g, C, I, dt) { const F = fuseOf(C); if (!F) return false; if (g.dead > 0) { g.fuse = null; if (I) fuseTint(I, 0, F); return false; }
    if (g.fuse == null) { if (g.hp > 0 && g.hp <= F.belowHp) { g.fuse = F.fuseS; g.fuseT = 0; g.fuseP = 0; g.hunt = true; } else return false; }
    g.fuse -= dt; g.fuseT = (g.fuseT || 0) + dt; const u = Math.max(0, Math.min(1, g.fuseT / F.fuseS)), hz = F.pulseHz[0] + (F.pulseHz[1] - F.pulseHz[0]) * u * u; g.fuseP = (g.fuseP || 0) + hz * dt * Math.PI * 2;
    if (I) fuseTint(I, 0.5 + 0.5 * Math.sin(g.fuseP - Math.PI / 2), F); return g.fuse <= 0; }
  return { install, combat, hit, death, reset, popS, blast, shoot, lavaColor, fuseHit, fuseTick, fuseTint, get blasts() { return BL.length; }, get shots() { return PJ.live.length; }, get shotPool() { return PJ.free.length; }, get rain() { return RAIN.length; } };
})();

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
  let TX = null, CTX = null; const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _a = new THREE.Vector3(), _v = new THREE.Vector3(), _m = new THREE.Matrix4();
  function tex() { if (TX) return TX; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); TX = new THREE.CanvasTexture(c); return TX; }
  function coinTex() { if (CTX) return CTX; const u = typeof COIN_DROPS !== 'undefined' && COIN_DROPS.ICON && COIN_DROPS.ICON.one; CTX = u ? new THREE.TextureLoader().load(u) : tex(); if (u) { if ('colorSpace' in CTX) CTX.colorSpace = THREE.SRGBColorSpace; else CTX.encoding = THREE.sRGBEncoding; } return CTX; }
  const rowOf = (I) => { const t = T(), id = I.def && I.def.id; return t && id ? t.rows[id] || null : null; };
  // a bone's orientation in the model's frame (no scale), then a turn about a model-frame axis through the bone
  function mq(I, b, out) { out.identity(); for (let o = b; o && o !== I.model; o = o.parent) out.premultiply(o.quaternion); return out; }
  function turn(I, b, r, k) { if (!b || !k) return; mq(I, b, _q2).invert(); _a.set(r[0], r[1], r[2]).normalize().applyQuaternion(_q2); _q.setFromAxisAngle(_a, r[3] * k * D2R); b.quaternion.multiply(_q); }
  function install(I) { const R = rowOf(I), S = I.fx = { R, t: 0, cur: null, curT: 0, combat: false, air: 0, walkW: 0, walkT: 0, fl: -1, dead: -1, p0: I.model.position.clone(), r0: I.model.rotation.x, s0: I.model.scale.clone(), parts: null, waveDone: true, emit: 0, gq: {} };
    const B = {}; for (const b of I.bones || []) B[b.name] = b; S.B = B; S.rest = I.rest || {};
    const p0 = I.play; I.play = (n, once) => { S.cur = n; S.curT = 0; S.waveDone = false; return p0(n, once); };
    if (!R) { wrap(I); return I; }
    const C = I.def.clips || {};
    if (R.wingK) { const re = new RegExp(R.wingRe || '^wing'), idle = I.clips[C.idle]; for (const k in I.clips) { const c = I.clips[k]; if (!c._fxW) { c._fxW = c.tracks.filter((t) => re.test(t.name.split('.')[0])); c.tracks = c.tracks.filter((t) => !re.test(t.name.split('.')[0])); } }
      if (idle && idle._fxW.length) { const wc = idle._fxWc || (idle._fxWc = new THREE.AnimationClip('fxWings', idle.duration, idle._fxW)), a = I.mixer.clipAction(wc); a.setLoop(THREE.LoopRepeat, Infinity); a.timeScale = R.wingK; a.play(); S.wingA = a; } }
    if (R.land) { const c = I.clips[R.land.clip]; S.land = {}; if (c) for (const n of R.land.bones) { const t = c.tracks.find((q) => q.name === n + '.quaternion'); if (t && B[n]) S.land[n] = new THREE.Quaternion().fromArray(t.values, 0); } } /* (t779) Art's Landed hold: its first key per wing bone */
    if (R.gait) { const w = I.clips[C.walk]; if (w && !w._fxG) { const st = new Set(R.gait.strip); w._fxG = true; w.tracks = w.tracks.filter((t) => !st.has(t.name.split('.')[0])); } S.walkDur = w ? w.duration : 1; }
    if ((R.breath || R.wave) && typeof THREE !== 'undefined') { const g = new THREE.Group(); g.name = 'mobFx'; I.root.add(g); S.parts = []; S.fxG = g; const col = R.breath ? R.breath.color : R.wave.color;
      for (let i = 0; i < T().PARTS; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(), color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false })); sp.visible = false; sp.raycast = () => {}; sp.renderOrder = 6; g.add(sp); S.parts.push({ sp, life: 0, max: 1, v: new THREE.Vector3(), s0: 0.1, s1: 0.3 }); } }
    if (R.aura) aura(I, R.aura);
    wrap(I); return I; }
  function aura(I, A) { const m = new THREE.MeshBasicMaterial({ color: A.color, transparent: true, opacity: A.opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide, fog: false }), U = { uT: { value: 0 }, uInf: { value: A.inflM }, uHz: { value: A.flickHz } };
    m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = 'uniform float uT; uniform float uInf; uniform float uHz;\n' + sh.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n#ifdef USE_SKINNING\n transformed += normalize(objectNormal) * uInf * (0.75 + 0.5 * sin(uT * uHz + position.y * 40.0 + position.x * 23.0));\n#endif'); };
    m.customProgramCacheKey = () => 'mobFxAura'; const L = []; I.model.traverse((o) => { if (o.isSkinnedMesh && !o.userData.isInk && !o.userData.fxAura) L.push(o); });
    for (const o of L) { const a = new THREE.SkinnedMesh(o.geometry, m); a.position.copy(o.position); a.quaternion.copy(o.quaternion); a.scale.copy(o.scale); a.bind(o.skeleton, o.bindMatrix); a.frustumCulled = false; a.castShadow = false; a.userData.fxAura = true; a.userData.isInk = true; /* (skipped like an ink hull by taps / colour checks) */ a.raycast = () => {}; a.renderOrder = 4; o.parent.add(a); }
    I.fx.auraU = U; }
  function wrap(I) { const up = I.mixer.update.bind(I.mixer); I.mixer.update = (dt) => { const r = up(dt); try { post(I, dt); } catch (e) { if (!I.fx.err) { I.fx.err = String(e); console.warn('MobFx', e); } } return r; }; }
  function emit(I, S, P, at, dir, spd, spread, life, sz) { const q = S.parts.find((x) => x.life <= 0); if (!q) return; q.sp.position.copy(at); const a = (Math.random() - 0.5) * 2 * spread * D2R, b = (Math.random() - 0.5) * 2 * spread * D2R; q.v.copy(dir).applyAxisAngle(_a.set(0, 1, 0), a); q.v.y += Math.sin(b); q.v.normalize().multiplyScalar(spd * (0.8 + Math.random() * 0.4)); q.life = q.max = life; q.s0 = sz[0]; q.s1 = sz[1]; q.sp.visible = true; q.sp.material.color.setHex(Math.random() < 0.3 ? P.core : P.color); }
  function post(I, dt) { const S = I.fx, R = S.R, t0 = T(); S.t += dt; S.curT += dt; if (!R && S.dead < 0 && S.fl < 0) return; const m = I.model, C = I.def, cl = C.clips || {}, B = S.B; let oy = 0, oz = 0, lean = 0, sq = 1;
    const atk = S.cur === cl.attack && S.dead < 0, at = S.curT, hit = C.atkHitAt || 0.4;
    if (R) {
      // walk weight (eased) for the gait layer
      const walking = S.cur === cl.walk && S.dead < 0; S.walkW += ((walking ? 1 : 0) - S.walkW) * (1 - Math.exp(-dt * 10)); if (walking) S.walkT += dt;
      if (R.gait && S.walkW > 0.01) { const ph = S.walkT / (S.walkDur || 1) * TAU; for (const n in R.gait.bones) { const g = R.gait.bones[n], b = B[n], r0 = S.rest[n]; if (!b || !r0) continue; const L = S.gq[n] || (S.gq[n] = new THREE.Quaternion(2, 0, 0, 0));
          /* (Walk's own tracks for these bones are gone, so when nothing else writes them they would keep last frame's pose: start from rest then) */ if (b.quaternion.equals(L)) b.quaternion.copy(r0); b.quaternion.slerp(r0, S.walkW); turn(I, b, g, Math.sin(ph + g[4] * D2R) * S.walkW); L.copy(b.quaternion); } oy += (R.gait.bobM || 0) * Math.abs(Math.sin(ph)) * S.walkW; }
      // flight: lift off in a fight, land out of one; flap while up, wings folded down on the ground
      if (R.fly) { const F = R.fly, FM = F.flyWhenMoving; if (FM) { const p = I.root.position, k = I.root.scale.x || 1; if (!S.lp) S.lp = p.clone(); const dm = Math.hypot(p.x - S.lp.x, p.z - S.lp.z) / k; /* (t781u) moving = flying */
          if (dm < FM.jumpM && dt > 0 && dm / dt > FM.minV) S.mvT = FM.holdS; S.lp.copy(p); S.mvT = Math.max(0, (S.mvT || 0) - dt); }
        S.air += (((S.combat || S.mvT > 0) && S.dead < 0 ? 1 : 0) - S.air) * (1 - Math.exp(-dt * 3 / F.easeS)); oy += F.h * S.air + F.bob * Math.sin(S.t * F.flapHz * TAU) * S.air;
        for (const n in R.wings) { const b = B[n], W = R.wings[n]; if (!b || !S.rest[n]) continue; b.quaternion.copy(S.rest[n]); const flap = Math.sin(S.t * F.flapHz * TAU) * S.air; turn(I, b, W.flap, flap); for (const f of W.fold || []) turn(I, b, f, 1 - S.air); }
        /* (t779) landed = Art's Landed pose on the wings and forewings, slerped to the flight pose (rest + flap) by S.air; written after the mixer, so it holds */
        if (S.land) for (const n in S.land) { const b = B[n]; if (!b) continue; _q3.copy(R.wings[n] ? b.quaternion : S.rest[n]); b.quaternion.copy(S.land[n]).slerp(_q3, S.air); } }
      // attack moves, timed to the hit
      if (atk) { const k = ss(hit * 0.25, hit, at) * (1 - ss(hit + 0.08, hit + ((R.lunge || R.jump || R.swing || {}).outS || 0.4), at));
        if (R.lunge) { oz += R.lunge.fwdM * k; oy += R.lunge.dyM * k; }
        if (R.jump) { const J = R.jump, u = (at - (hit - J.upS)) / J.upS; if (u > 0 && u < 1) oy += J.h * 4 * u * (1 - u); oz += J.fwdM * k; }
        if (R.swing) for (const r of R.swing.rot) turn(I, B[R.swing.bone], r, k); }
      // breath: a stream of flame from the mouth around the hit
      if (S.parts) { const P = R.breath; if (P && atk && at > hit + P.fromS && at < hit + P.toS) { const hb = B[P.bone]; if (hb) { S.emit += P.rate * dt; I.root.updateMatrixWorld(true); const mo = _v.fromArray(P.mouth); mq(I, hb, _q); const at3 = hb.localToWorld(new THREE.Vector3()); I.root.worldToLocal(at3); const sc = I.model.scale.x; at3.add(mo.multiplyScalar(sc));
            while (S.emit >= 1) { S.emit--; emit(I, S, P, at3, new THREE.Vector3(0, -0.12, 1), P.speed, P.spreadDeg, P.lifeS, P.sizeM); } } }
        const Wv = R.wave; if (Wv && atk && !S.waveDone && at >= hit - Wv.leadS) { S.waveDone = true; const reach = (C.atkReach || 0.9) + (C.bodyR || 0) + Wv.overM, spd = (reach - Wv.fromM) / Wv.leadS;
          for (let i = 0; i < Wv.n; i++) { const a = ((i / (Wv.n - 1)) - 0.5) * Wv.arcDeg * D2R, d = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)); emit(I, S, Wv, new THREE.Vector3(d.x * Wv.fromM, Wv.y, d.z * Wv.fromM), d, spd, 3, Wv.leadS + 0.15, Wv.sizeM); } }
        for (const q of S.parts) { if (q.life <= 0) continue; q.life -= dt; if (q.life <= 0) { q.sp.visible = false; q.sp.material.opacity = 0; continue; } const u = 1 - q.life / q.max; q.sp.position.addScaledVector(q.v, dt); q.v.y += 0.4 * dt; const s = q.s0 + (q.s1 - q.s0) * u; q.sp.scale.set(s, s, 1); q.sp.material.opacity = Math.min(1, 4 * (1 - u)) * 0.9; } }
      if (S.auraU) S.auraU.uT.value = S.t; }
    // flinch (instead of the Hit clip)
    if (S.fl >= 0) { const Fl = t0.FLINCH; S.fl += dt; const k = ss(0, Fl.inS, S.fl) * (1 - ss(Fl.inS, Fl.inS + Fl.outS, S.fl)); oz -= Fl.backM * k; lean -= Fl.leanDeg * D2R * k; sq = 1 - (1 - Fl.squash) * k; if (S.fl > Fl.inS + Fl.outS) S.fl = -1; }
    // the coin-burst death: a swell, then gone
    let ds = 1; if (S.dead >= 0) { const Dd = t0.DEATH; S.dead += dt; const u = S.dead / Dd.popS; ds = u < 0.5 ? 1 + (Dd.swell - 1) * ss(0, 0.5, u) : Dd.swell * (1 - ss(0.5, 1, u)); }
    m.position.set(S.p0.x, S.p0.y + oy, S.p0.z + oz); m.rotation.x = S.r0 + lean; m.scale.set(S.s0.x * ds, S.s0.y * ds * sq, S.s0.z * ds); }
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
  return { install, combat, hit, death, reset, popS, get rain() { return RAIN.length; } };
})();

/* ---------- (Dominic 4 Dec 2026, spec: hd-notes boss_special_attacks_v1.md; "Kirin and Unicorn specials every 3rd attack", "New specials at 1.5x Strength") BOSS_SPECIALS /
   BossSpecials: the signature special attacks of the three bosses' two non-snail bosses. Every number is in BOSS_SPECIALS below.
     - Heartwood Kirin, Heartwood Pulse: both horns fill solid teal and the mane plates lift, it holds still holdS (0.7 s); then a moss-and-teal ring (ringM m past its body)
       pulses out of its chest: one creature roll at MULT x Strength if she is inside, "Dodged" if not.
     - Gleamhorn Unicorn, Prism Lance: it stands tall (no thrust crouch) while the prism horn fills teal from base to tip over holdS; then a straight teal bolt leaves the horn tip
       (MobFx.shoot, 8 m/s, homing 0.3): one creature roll at MULT x Strength if it ends within hitR of her, "Dodged" if not.
   Both are every EVERY-th attack of the boss (the other attacks are the ordinary Attack clip); the special replaces that beat's clip with Idle + the procedural pose below.
   The Caldera Snail's fireball is NOT in here - it stays in data.js (SOP28_PROJ), WorldGolems.bite() only fires it on the map now.
   Public API: of(C) / due(C, n) / begin(g) / step(g, dt, env) / cancel(g) / free(I) / roll(C, P) / rateRow(C). The map's loop (WorldGolems.ai) is the only caller; nothing here is an arena (Attack Playground) feature. ---------- */
const BOSS_SPECIALS = {
  EVERY: 3,            // the 3rd, 6th, 9th ... attack is the special
  MULT: 1.5,           // x Strength (rounded: placeholder map Str 3 -> 5, Str 5 -> 8)
  COL: { teal: [0.16, 0.86, 0.74], moss: [0.42, 0.64, 0.22], brass: [0.9, 0.7, 0.28] }, // painted lumen teal, moss, brass (sRGB 0..1)
  rows: {
    heartwood_kirin: {
      name: 'Heartwood Pulse', kind: 'pulse', holdS: 0.7, totalS: 1.3,
      // which verts are the horns / the mane plates (one GLB mesh, no named parts): a vertex weighted mainly to one of these bones, inside the box (model units, feet on y 0), whose texel is the
      // given hue (0..1) / saturation / value. A triangle counts when all 3 of its verts do
      horn: { bones: ['head', 'neck.02'], box: [-0.2, 0.4, 0.2, 0.2, 0.7, 0.5], hue: [0.38, 0.58], minS: 0.15, minV: 0.3, sweep: false, inflM: 0.0015, glowInS: 0.3, outS: 0.35 },
      mane: { bones: ['neck.01', 'neck.02', 'head'], box: [-0.2, 0.3, 0.0, 0.2, 0.75, 0.5], hue: [0.08, 0.2], minS: 0.1, minV: 0.55, liftM: 0.22, liftInS: 0.4, outS: 0.35 }, // liftM: creature metres the plates stand out from the neck
      ring: { holdAfterS: 0.0, ringM: 2.5, growS: 0.4, fadeS: 0.25, y: 0.2, thick: 0.28, chestY: 0.5 }, // ringM: metres past its body surface; chestY: its height share where the chest ring starts
      // pose in the model's frame (MobFx's R.atk format: bone turns [t, deg x, y, z], root [t, dz m, dy m, pitch deg, pivot z m]) over the Idle clip, time = seconds into the special
      pose: { bones: {
        chest: [[0, 0, 0, 0], [0.45, -3, 0, 0], [0.7, -4, 0, 0], [0.85, 2, 0, 0], [1.3, 0, 0, 0]],
        'neck.01': [[0, 0, 0, 0], [0.45, -8, 0, 0], [0.7, -10, 0, 0], [0.85, 6, 0, 0], [1.3, 0, 0, 0]],
        'neck.02': [[0, 0, 0, 0], [0.45, -6, 0, 0], [0.7, -8, 0, 0], [0.85, 5, 0, 0], [1.3, 0, 0, 0]],
        head: [[0, 0, 0, 0], [0.45, -8, 0, 0], [0.7, -10, 0, 0], [0.85, 8, 0, 0], [1.3, 0, 0, 0]] },
        root: [[0, 0, 0], [0.45, -0.1, -0.12], [0.7, -0.1, -0.12], [0.85, 0.2, 0.0], [1.3, 0, 0]] },
    },
    gleamhorn_unicorn: {
      name: 'Prism Lance', kind: 'lance', holdS: 0.7, totalS: 1.15,
      horn: { bones: ['head', 'neck.02'], box: [-0.2, 0.45, 0.25, 0.2, 0.9, 0.6], hue: [0.38, 0.58], minS: 0.15, minV: 0.3, sweep: true, axis: [0, 1, 0.1], inflM: 0.0015, bandK: 0.55, band: 0.18, glowInS: 0.0, outS: 0.35 },
      bolt: { speed: 8, size: 0.3, haloK: 3.0, haloA: 0.55, glow: 1.0, elong: 3.2, arcM: 0.0, aimY: 0.95, hitR: 0.9, homing: 0.3, minS: 0.35, max: 3, trail: 8, trailS: 0.25, flashM: 0.8, flashS: 0.22, embers: 6, emberSpeed: 2.6, color: [0.16, 0.86, 0.74], solid: true },
      pose: { bones: {
        chest: [[0, 0, 0, 0], [0.4, -4, 0, 0], [0.7, -5, 0, 0], [0.85, 3, 0, 0], [1.15, 0, 0, 0]],
        'neck.01': [[0, 0, 0, 0], [0.4, -10, 0, 0], [0.7, -12, 0, 0], [0.85, 8, 0, 0], [1.15, 0, 0, 0]],
        'neck.02': [[0, 0, 0, 0], [0.4, -8, 0, 0], [0.7, -10, 0, 0], [0.85, 6, 0, 0], [1.15, 0, 0, 0]],
        head: [[0, 0, 0, 0], [0.4, -4, 0, 0], [0.7, -6, 0, 0], [0.85, 6, 0, 0], [1.15, 0, 0, 0]] },
        root: [[0, 0, 0], [0.4, 0, 0.1], [0.7, 0, 0.1], [0.85, -0.12, 0.0], [1.15, 0, 0]] },
    },
  },
};
const BossSpecials = (() => {
  const T = () => BOSS_SPECIALS, D2R = Math.PI / 180, ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const idOf = (C) => (C && (C.id || C.kind)) || '', of = (C) => T().rows[typeof C === 'string' ? C : idOf(C)] || null;
  const due = (C, n) => !!of(C) && n > 0 && n % T().EVERY === 0;                                             // is this boss's n-th (1-based) attack the special
  const str = (C) => Math.max(0, Math.round((+(C && C.str) || 0) * T().MULT));                                 // its Strength for the special
  const roll = (C, P) => Combat.creatureAttack(Object.assign({}, C, { str: str(C) }), P);                     // one creature roll at MULT x Strength
  const rateRow = (C) => (of(C) ? { every: T().EVERY, str: str(C) } : null);                                  // what the offline rate needs (idle_combat.js rate())
  const col = (a) => { const c = new THREE.Color(a[0], a[1], a[2]); if (typeof M3 !== 'undefined' && M3.renderer && M3.renderer.outputEncoding === THREE.sRGBEncoding) c.convertSRGBToLinear(); return c; }; // authored in sRGB; the map's renderer encodes sRGB on output
  // ---- which verts / triangles are the horns / the mane plates (per creature id, once; the loaded geometry is shared by every instance) ----
  const SEL = {}, IMG = {};
  function pixels(sm) { const im = sm.material.map && sm.material.map.image; if (!im) return null; if (IMG[im.src || sm.uuid]) return IMG[im.src || sm.uuid]; try { const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const cx = cv.getContext('2d'); cx.drawImage(im, 0, 0); return (IMG[im.src || sm.uuid] = cx.getImageData(0, 0, im.width, im.height)); } catch (e) { return null; } }
  function hsv(r, g, b) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d > 0) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h / 6, mx ? d / mx : 0, mx]; }
  function select(sm, Q, im) { const geo = sm.geometry, P = geo.attributes.position, J = geo.attributes.skinIndex, W = geo.attributes.skinWeight, UV = geo.attributes.uv, nm = sm.skeleton.bones.map((b) => b.name), n = P.count, m = new Uint8Array(n), B = Q.box;
    for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (x < B[0] || x > B[3] || y < B[1] || y > B[4] || z < B[2] || z > B[5]) continue;
      let bi = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = k === 0 ? W.getX(i) : k === 1 ? W.getY(i) : k === 2 ? W.getZ(i) : W.getW(i); if (w > bw) { bw = w; bi = k === 0 ? J.getX(i) : k === 1 ? J.getY(i) : k === 2 ? J.getZ(i) : J.getW(i); } } if (Q.bones.indexOf(nm[bi]) < 0) continue;
      if (im && Q.hue) { const u = Math.min(im.width - 1, Math.max(0, Math.floor(UV.getX(i) * im.width))), v = Math.min(im.height - 1, Math.max(0, Math.floor(UV.getY(i) * im.height))), o = (v * im.width + u) * 4, h = hsv(im.data[o] / 255, im.data[o + 1] / 255, im.data[o + 2] / 255); if (h[0] < Q.hue[0] || h[0] > Q.hue[1] || h[1] < Q.minS || h[2] < Q.minV) continue; }
      m[i] = 1; }
    return m; }
  // the compact piece: the verts of the triangles whose 3 verts are in the mask, re-indexed, with every attribute a skinned mesh needs; axis (the horn's direction): t 0 at its base .. 1 at its tip
  function piece(sm, mask, axis) { const geo = sm.geometry, A = geo.attributes, ix = geo.index ? geo.index.array : null, map = new Map(), vs = [], tri = [], n = ix ? ix.length : A.position.count;
    for (let t = 0; t < n; t += 3) { const a = ix ? ix[t] : t, b = ix ? ix[t + 1] : t + 1, c = ix ? ix[t + 2] : t + 2; if (!(mask[a] && mask[b] && mask[c])) continue; for (const v of [a, b, c]) { if (!map.has(v)) { map.set(v, vs.length); vs.push(v); } tri.push(map.get(v)); } }
    if (!vs.length) return null; const N = vs.length, pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), uv = new Float32Array(N * 2), ji = new A.skinIndex.array.constructor(N * 4), jw = new Float32Array(N * 4), tt = new Float32Array(N);
    let lo = 1e9, hi = -1e9; const ax = axis || [0, 1, 0], pr = new Float32Array(N);
    vs.forEach((v, i) => { pos[i * 3] = A.position.getX(v); pos[i * 3 + 1] = A.position.getY(v); pos[i * 3 + 2] = A.position.getZ(v); nor[i * 3] = A.normal.getX(v); nor[i * 3 + 1] = A.normal.getY(v); nor[i * 3 + 2] = A.normal.getZ(v); uv[i * 2] = A.uv.getX(v); uv[i * 2 + 1] = A.uv.getY(v);
      ji[i * 4] = A.skinIndex.getX(v); ji[i * 4 + 1] = A.skinIndex.getY(v); ji[i * 4 + 2] = A.skinIndex.getZ(v); ji[i * 4 + 3] = A.skinIndex.getW(v); jw[i * 4] = A.skinWeight.getX(v); jw[i * 4 + 1] = A.skinWeight.getY(v); jw[i * 4 + 2] = A.skinWeight.getZ(v); jw[i * 4 + 3] = A.skinWeight.getW(v);
      const p = pos[i * 3] * ax[0] + pos[i * 3 + 1] * ax[1] + pos[i * 3 + 2] * ax[2]; pr[i] = p; if (p < lo) lo = p; if (p > hi) hi = p; });
    let tip = 0; for (let i = 0; i < N; i++) { tt[i] = hi > lo ? (pr[i] - lo) / (hi - lo) : 0; if (pr[i] > pr[tip]) tip = i; }
    return { N, pos, nor, uv, ji, jw, tt, idx: new Uint16Array(tri), tip: [pos[tip * 3], pos[tip * 3 + 1], pos[tip * 3 + 2]], tipJ: [ji[tip * 4], ji[tip * 4 + 1], ji[tip * 4 + 2], ji[tip * 4 + 3]], tipW: [jw[tip * 4], jw[tip * 4 + 1], jw[tip * 4 + 2], jw[tip * 4 + 3]] }; }
  const bodyMesh = (I) => { let sm = null; I.root.traverse((o) => { if (!sm && o.isSkinnedMesh && !o.userData.isInk && !o.userData.fxAura) sm = o; }); return sm; };
  function selFor(I, sm, R) { const id = I.def.id; if (SEL[id]) return SEL[id]; const im = pixels(sm), o = (SEL[id] = {});
    for (const k of ['horn', 'mane']) if (R[k]) { const Q = R[k]; o[k] = piece(sm, select(sm, Q, im), Q.axis); }
    return o; }
  // ---- per instance: its overlay meshes (made on the first special, freed with the instance) ----
  function geoOf(pc, dyn) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(dyn ? pc.pos.slice() : pc.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(pc.nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(pc.uv, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(pc.ji, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(pc.jw, 4)); g.setAttribute('hdT', new THREE.BufferAttribute(pc.tt, 1)); g.setIndex(new THREE.BufferAttribute(pc.idx, 1)); return g; }
  function hornMat(R, sc) { const H = R.horn, C = T().COL, U = { uK: { value: 0 }, uA: { value: 1 }, uBrass: { value: col(C.brass) }, uBandK: { value: H.bandK || 0 }, uBand: { value: H.band || 0.1 }, uInf: { value: H.inflM / sc } };
    const m = new THREE.MeshBasicMaterial({ color: col(C.teal), transparent: true, depthWrite: true, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float hdT; varying float vT; uniform float uInf;').replace('#include <skinning_vertex>', '#include <skinning_vertex>\n vT = hdT;\n#ifdef USE_SKINNING\n transformed += normalize(objectNormal) * uInf;\n#endif');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vT; uniform float uK; uniform float uA; uniform vec3 uBrass; uniform float uBandK; uniform float uBand;').replace('#include <color_fragment>', '#include <color_fragment>\n if (vT >= uK) discard;\n float bd = 1.0 - smoothstep(0.0, uBand, uK - vT);\n diffuseColor.rgb = mix(diffuseColor.rgb, uBrass, bd * uBandK);\n diffuseColor.a *= uA;'); };
    m.customProgramCacheKey = () => 'bossHornGlow'; m.userData.U = U; return m; }
  function overlay(I, R) { if (I.bs) return I.bs; const sm = bodyMesh(I); if (!sm) return null; const S = selFor(I, sm, R), sc = I.model.scale.x || 1, O = I.bs = { sm, parts: [], horn: null, mane: null, rings: [], sc };
    const add = (mesh) => { mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false; mesh.raycast = () => {}; mesh.userData.isInk = true; mesh.userData.fxAura = true; mesh.visible = false; mesh.renderOrder = 5; sm.parent.add(mesh); O.parts.push(mesh); return mesh; };
    if (S.horn) { const m = new THREE.SkinnedMesh(geoOf(S.horn), hornMat(R, sc)); m.bind(sm.skeleton, sm.bindMatrix); O.horn = add(m); O.hornPc = S.horn; }
    if (S.mane) { const g = geoOf(S.mane, true), m = new THREE.SkinnedMesh(g, sm.material); m.bind(sm.skeleton, sm.bindMatrix); O.mane = add(m); O.manePc = S.mane; }
    return O; }
  function lift(O, k, R) { const m = O.mane; if (!m) return; m.visible = k > 0.01; if (!m.visible) return; const P = m.geometry.attributes.position, pc = O.manePc, d = R.mane.liftM * k / O.sc; for (let i = 0; i < pc.N; i++) { P.array[i * 3] = pc.pos[i * 3] + pc.nor[i * 3] * d; P.array[i * 3 + 1] = pc.pos[i * 3 + 1] + pc.nor[i * 3 + 1] * d; P.array[i * 3 + 2] = pc.pos[i * 3 + 2] + pc.nor[i * 3 + 2] * d; } P.needsUpdate = true; }
  // ---- the pulse ring (moss + teal, flat painted discs on the ground and at the chest, jagged like a brush edge) ----
  function ringGeo() { const g = new THREE.RingGeometry(0.8, 1, 40, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), r = Math.hypot(x, y), a = Math.atan2(y, x), j = r > 0.9 ? 1 + 0.07 * Math.sin(a * 11 + 1.3) + 0.04 * Math.sin(a * 23) : 1 - 0.03 * Math.sin(a * 7); P.setXYZ(i, x / r * r * j, y / r * r * j, 0); } return g; }
  let RG = null; const mkRing = (c, o) => { const m = new THREE.Mesh(RG || (RG = ringGeo()), new THREE.MeshBasicMaterial({ color: col(c), transparent: true, opacity: 1, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.rotation.x = -Math.PI / 2; m.raycast = () => {}; m.renderOrder = o; return m; };
  function ringStart(g, R, env) { const I = g.inst, par = I.root.parent, C = g.C, k = I.root.scale.x, O = I.bs, K = R.ring, C0 = T().COL, wp = I.root.position, ring = { t: 0, par, k, R: (C.bodyR || 0.5) + K.ringM, ms: [] };
    const mk = (c, o, y) => { const m = mkRing(c, o); m.userData.y = y; m.position.set(wp.x, wp.y + y * k, wp.z); par.add(m); ring.ms.push(m); return m; };
    mk(C0.moss, 6, K.y).userData.s = 1; mk(C0.teal, 7, K.y + 0.05).userData.s = 0.84; mk(C0.moss, 6, (C.height || 1) * K.chestY).userData.s = 0.8; mk(C0.teal, 7, (C.height || 1) * K.chestY + 0.05).userData.s = 0.66; O.rings.push(ring); }
  function ringStep(O, dt, R) { const K = R.ring; for (let i = O.rings.length - 1; i >= 0; i--) { const r = O.rings[i]; r.t += dt; const u = Math.min(1, r.t / K.growS), e = 1 - (1 - u) * (1 - u), a = 1 - ss(K.growS, K.growS + K.fadeS, r.t);
      for (const m of r.ms) { const s = (m.userData.s || 1), rad = Math.max(0.05, (0.35 + (r.R - 0.35) * e) * s * r.k); m.scale.set(rad, rad, 1); m.material.opacity = a; m.visible = a > 0.01; }
      if (r.t >= K.growS + K.fadeS) { for (const m of r.ms) { if (m.parent) m.parent.remove(m); m.material.dispose(); } O.rings.splice(i, 1); } } }
  // ---- the spec: begin / step / cancel ----
  function begin(g) { const I = g.inst, R = of(g.C); if (!I || !R) return 0; const O = overlay(I, R); g.spec = { t: 0, R, fired: false }; if (I.fx) I.fx.spec = { t: 0, pose: R.pose }; return R.totalS; }
  function paint(g, R, O, t) { const H = R.horn, hold = R.holdS; let kh;
    if (R.kind === 'lance') kh = t < hold ? ss(0, hold, t) : 1 - ss(hold + 0.05, hold + 0.05 + H.outS, t); else kh = t < hold ? ss(0, H.glowInS, t) : 1 - ss(hold, hold + H.outS, t);
    if (O.horn) { const U = O.horn.material.userData.U; O.horn.visible = kh > 0.005; U.uK.value = R.kind === 'lance' ? Math.min(1.05, (t < hold ? t / hold : 1) * 1.06) : 1.05; U.uA.value = R.kind === 'lance' ? Math.min(1, kh * 4 > 1 ? 1 : kh * 4) * (t > hold ? 1 - ss(hold + 0.05, hold + 0.05 + H.outS, t) : 1) : kh; }
    if (R.mane) lift(O, t < hold ? ss(0, R.mane.liftInS, t) : 1 - ss(hold, hold + R.mane.outS, t), R); }
  function step(g, dt, env) { const S = g.spec, I = g.inst; if (!S || !I || !I.bs) return false; const R = S.R, O = I.bs; S.t += dt; if (I.fx && I.fx.spec) I.fx.spec.t = S.t; paint(g, R, O, S.t); ringStep(O, dt, R);
    if (!S.fired && S.t >= R.holdS) { S.fired = true; fire(g, R, O, env); }
    if (S.t >= R.totalS) { end(g); return false; } return true; }
  function fire(g, R, O, env) { const I = g.inst, C = g.C;
    if (R.kind === 'pulse') { ringStart(g, R, env); const d = env.dist(); if (d != null && d <= R.ring.ringM) env.hurt(roll(C, env.stats())); else env.dodged(); return; }
    // the lance: a bolt from the horn tip (the tip's vertex, carried by the head bone) at her chest
    const pc = O.hornPc, sk = O.sm.skeleton; let tipM = null;
    if (pc) { I.root.updateMatrixWorld(true); const v = new THREE.Vector3(pc.tip[0], pc.tip[1], pc.tip[2]).applyMatrix4(O.sm.bindMatrix), b = pc.tipJ[0], bone = sk.bones[b]; v.applyMatrix4(sk.boneInverses[b]); bone.localToWorld(v); I.model.worldToLocal(v); tipM = v.toArray(); }
    const U = env.U, B = R.bolt, P = Object.assign({}, B, { launch: tipM || [0, 0.6, 0.5], speed: B.speed * U, size: B.size * U, arcM: B.arcM * U, hitR: B.hitR * U, flashM: B.flashM * U, emberSpeed: B.emberSpeed * U, k: U });
    const o = MobFx.shoot(I, P, (v) => env.aim(v, B.aimY), (d) => { if (!env.alive()) return; if (d <= P.hitR) env.hurt(roll(C, env.stats())); else env.dodged(); });
    if (!o) env.dodged(); }
  function end(g) { const I = g.inst; g.spec = null; if (I && I.fx) I.fx.spec = null; const O = I && I.bs; if (O) { for (const m of O.parts) m.visible = false; } }
  function cancel(g) { end(g); const O = g.inst && g.inst.bs; if (O) for (const r of O.rings) { for (const m of r.ms) { if (m.parent) m.parent.remove(m); m.material.dispose(); } O.rings.length = 0; } }
  function free(I) { const O = I && I.bs; if (!O) return; for (const m of O.parts) { if (m.parent) m.parent.remove(m); m.geometry.dispose(); if (m !== O.mane && m.material.dispose) m.material.dispose(); } for (const r of O.rings) for (const m of r.ms) { if (m.parent) m.parent.remove(m); m.material.dispose(); } I.bs = null; if (I.fx) I.fx.spec = null; }
  return { of, due, str, roll, rateRow, begin, step, cancel, free, get table() { return BOSS_SPECIALS; } };
})();

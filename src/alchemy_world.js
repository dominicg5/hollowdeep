/* ---------- ALCHEMY circles on the map (levels v2 §3-5): Craft / Coat / Fire circles and anchors are DRAPED meshes (a 0.25 m grid clipped to the circle, each vertex at the highest of 5 M3.meshH samples + 4 cm, polygonOffset, unlit,
   no depth write), textured with Art's approved circle tiers (alchemy_style_v1: Chalk v3, Bound, Prime; anchors the Teleport type circle). The look follows her Alchemy level at cast (V1-V13 radius 1.2 -> 1.8 m); Bound and up turn slowly.
   A Super is a rim curtain at its radius (192 segments on a +1.5 m copy of the ground) plus Art's Super I / II circle as the sky sigil 40 m up. Cast: rings scale out in 0.6 s (craft) / the rim fades in over 1.5 s (Super). At 0 / dismiss: fade 0.4 s.
   TEMP until Art draws them (ART_NEEDS.md): per-step layers L0-L5, role centre sigils on Chalk, the curtain texture (a code gradient in the type colour), the anchor beacon. Only the picture: Alchemy (src/alchemy.js) owns the state.
   API: tick(dt) (Explore.tick calls it) clear() | state() for tests. ---------- */
const AlchemyWorld = (() => {
  const C = ALCHEMY_CFG, A = C.ART, MESH = {}, TEX = {}; let grp = null, t = 0;
  const ok = () => typeof THREE !== 'undefined' && typeof M3 !== 'undefined' && M3.scene && typeof Explore !== 'undefined' && Explore.on && typeof Alchemy !== 'undefined';
  const WS = () => Explore.WS || 6.35, H = (x, y) => (M3.meshH ? M3.meshH(x, y) : 0);
  function tex(k, url) { const kk = url || k; if (TEX[kk]) return TEX[kk]; const tx = new THREE.TextureLoader().load(url || A.CIRCLE.replace('{k}', k)); if (THREE.sRGBEncoding) tx.encoding = THREE.sRGBEncoding; tx.center.set(0.5, 0.5); return (TEX[kk] = tx); }
  const curtainFlat = (col) => { const k = 'flat' + col; if (TEX[k]) return TEX[k]; const c = document.createElement('canvas'); c.width = c.height = 4; const x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, 4, 4); return (TEX[k] = new THREE.CanvasTexture(c)); };
  function curtainTex(col) { const k = 'cur' + col; if (TEX[k]) return TEX[k]; const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 128, 0, 0); g.addColorStop(0, col); g.addColorStop(0.15, col + 'cc'); g.addColorStop(1, col + '00'); x.fillStyle = g; x.fillRect(0, 0, 4, 128); const tx = new THREE.CanvasTexture(c); return (TEX[k] = tx); }
  const mat = (map, opt) => new THREE.MeshBasicMaterial(Object.assign({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false, side: THREE.DoubleSide, opacity: 0 }, opt || {}));
  // the drape: a square grid of CELL_M cells over the circle, heights from the terrain once at cast
  let DKLIFT = 0;
  function drape(x, y, rM, up) { const w = WS(), r = rM * w, n = Math.max(4, Math.ceil(2 * rM / C.PLACE.CELL_M)), g = new THREE.PlaneGeometry(2 * r, 2 * r, n, n), p = g.attributes.position, lift = (C.PLACE.LIFT_M + (up || 0)) * w + DKLIFT, s = C.PLACE.CELL_M * w * 0.5;
    g.rotateX(-Math.PI / 2); for (let i = 0; i < p.count; i++) { const vx = x + p.getX(i), vz = y + p.getZ(i); const h = Math.max(H(vx, vz), H(vx + s, vz), H(vx - s, vz), H(vx, vz + s), H(vx, vz - s)); p.setX(i, vx); p.setY(i, h + lift); p.setZ(i, vz); }
    p.needsUpdate = true; g.computeBoundingSphere(); return g; }
  function rim(x, y, R, Hm) { const w = WS(), N = C.SUPER.SEG, pos = [], uv = [], idx = [], lift = C.SUPER.LIFT_M * w, h = Hm * w;
    for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, px = x + Math.cos(a) * R * w, pz = y + Math.sin(a) * R * w; let g = 0; for (let k = -3; k <= 3; k++) { const b = a + k * 0.004; g += H(x + Math.cos(b) * R * w, y + Math.sin(b) * R * w); } g = g / 7 + lift;
      pos.push(px, g, pz, px, g + h, pz); uv.push(i / N * 24, 0, i / N * 24, 1); if (i < N) { const j = i * 2; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeBoundingSphere(); return geo; }
  // far-zoom ground band: a flat strip on the ring line whose width follows the camera distance, so the ring is a legible glowing line from a map-scale camera (the 8 m wall alone is a hair at that range)
  function flatRing(x, y, R) { const w = WS(), N = C.SUPER.SEG, dir = [], gy = [], pos = new Float32Array((N + 1) * 6), idx = []; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); let g = 0; for (let k = -3; k <= 3; k++) { const b = a + k * 0.004; g += H(x + Math.cos(b) * R * w, y + Math.sin(b) * R * w); } dir.push(c, s); gy.push(g / 7 + C.SUPER.LIFT_M * w * 0.3); if (i < N) { const j = i * 2; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx); geo.userData = { x, y, R: R * w, dir, gy, N }; flatSet(geo, 1); return geo; }
  function flatSet(geo, wid) { const u = geo.userData, p = geo.attributes.position; for (let i = 0; i <= u.N; i++) for (let s = 0; s < 2; s++) { const r = u.R + (s ? 0.5 : -0.5) * wid; p.setXYZ(i * 2 + s, u.x + u.dir[i * 2] * r, u.gy[i], u.y + u.dir[i * 2 + 1] * r); } p.needsUpdate = true; geo.computeBoundingSphere(); }
  const key = (q) => [q.role, q.x, q.y, q.cast, q.rank, q.L, q.rid].join('|');
  const tierTex = (q) => (q.role === 'super' ? A.TIER_TEX[3 + (q.rank || 0)] : A.TIER_TEX[Math.min(2, q.L >= 55 ? 2 : q.L >= 25 ? 1 : 0)]); // the look follows her level at cast (levels v2 §3)
  // ---- GLOW (v2, Dominic 7 Dec: "make the summon circles glow ... when making an item it'll pulsate"). Every flat circle is four layers: the ART (as before), an EMISSIVE copy (additive, so the lines burn),
  //      a GLYPH BAND layer (additive, only the outer rune ring, counter-turning) and a soft BLOOM + a light POOL on the ground (additive, lumen teal). All additive, unlit, no depth write: one extra draw each, no real lights.
  //      Idle: a slow 4 s breath. Brewing (she stands in it and Alchemy.making()): a 1.1 s heartbeat, the glyph band lagging the glow by a third of a beat. Super: the rim and the sky sigil breathe / beat the same way.
  //      No ctx.filter (iOS Safari lacks it): the bloom is eight offset copies of the art. API: ghost(spec | null), debug({ brew, phase }) for stills.
  const GL = C.GLOW, TEAL = GL.TEAL, RED = GL.RED, GCOL = { ok: TEAL, no: RED };
  function derived(key, paint, url) { if (TEX[key]) return TEX[key]; const cv = document.createElement('canvas'); cv.width = cv.height = 256; const t = new THREE.CanvasTexture(cv); t.center.set(0.5, 0.5); const o = { t, ready: false, cv };
    if (!url) { paint(cv.getContext('2d'), null); t.needsUpdate = true; o.ready = true; } else { const im = new Image(); im.onload = () => { paint(cv.getContext('2d'), im); t.needsUpdate = true; o.ready = true; }; im.src = url; }
    return (TEX[key] = o); }
  const poolTex = (c) => derived('pool' + c, (x) => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, c + '00'); g.addColorStop(0.3, c + '10'); g.addColorStop(0.5, c + 'a0'); g.addColorStop(0.6, c + '66'); g.addColorStop(0.8, c + '18'); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); });
  const bloomTex = (k, c) => derived('bloom' + k + c, (x, im) => { x.clearRect(0, 0, 256, 256); const S = 256 / 1.3, o = (256 - S) / 2; x.globalAlpha = 0.15; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, r = i % 2 ? 4 : 8; x.drawImage(im, o + Math.cos(a) * r, o + Math.sin(a) * r, S, S); } x.globalAlpha = 1; x.globalCompositeOperation = 'source-in'; x.fillStyle = c; x.fillRect(0, 0, 256, 256); }, A.CIRCLE.replace('{k}', k));
  const bandTex = (k, c) => derived('band' + k + c, (x, im) => { x.clearRect(0, 0, 256, 256); x.drawImage(im, 0, 0, 256, 256); x.globalCompositeOperation = 'destination-in'; const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, '#0000'); g.addColorStop(0.66, '#0000'); g.addColorStop(0.72, '#000f'); g.addColorStop(0.96, '#000f'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.globalCompositeOperation = 'source-in'; x.fillStyle = c; x.fillRect(0, 0, 256, 256); }, A.CIRCLE.replace('{k}', k));
  const add = (map, opt) => mat(map, Object.assign({ blending: THREE.AdditiveBlending, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }, opt || {}));
  const GHOST_URL = A.GHOST;
  function build(q, gh) { const o = { q, k: key(q), born: t, dying: null, parts: [], ghost: !!gh }, col = C.COL[(Alchemy.recipe(q.rid) || {}).t] || C.COL.Lumen, gc = gh ? GCOL[gh] : TEAL;
    if (q.role === 'super') { const R = Alchemy.radiusOf(q), Hm = C.SUPER.CURTAIN_M[q.rank || 0], cc = gh ? gc : col; const m1 = new THREE.Mesh(rim(q.x, q.y, R, Hm), mat(curtainTex(cc), { blending: THREE.AdditiveBlending, polygonOffset: false })); m1.renderOrder = 5; m1.frustumCulled = false;
      const sk = tierTex(q), sg = new THREE.Mesh(new THREE.PlaneGeometry(C.SUPER.SIGIL_M * WS(), C.SUPER.SIGIL_M * WS()), mat(gh ? tex('chalk_v3') : tex(sk), { blending: THREE.AdditiveBlending, polygonOffset: false })); sg.rotation.x = -Math.PI / 2; sg.position.set(q.x, H(q.x, q.y) + C.SUPER.SIGIL_UP_M * WS(), q.y); sg.renderOrder = 5;
      const hl = new THREE.Mesh(new THREE.PlaneGeometry(C.SUPER.SIGIL_M * WS() * 1.5, C.SUPER.SIGIL_M * WS() * 1.5), mat(poolTex(gc).t, { blending: THREE.AdditiveBlending, polygonOffset: false })); hl.rotation.x = -Math.PI / 2; hl.position.copy(sg.position); hl.renderOrder = 4;
      const mb = new THREE.Mesh(flatRing(q.x, q.y, R), mat(null, { color: new THREE.Color(cc).convertSRGBToLinear(), blending: THREE.AdditiveBlending, polygonOffset: false, toneMapped: false })); mb.renderOrder = 6; mb.frustumCulled = false; o.parts.push({ m: mb, op: 0.9, g: 'rimband', flat: true });
      o.parts.push({ m: m1, op: 0.55, g: 'rim', h0: Hm * WS() }, { m: sg, op: 0.85, spin: 240, g: 'sigil' }, { m: hl, op: 0.5, g: 'halo' }); }
    else { const tele = q.role === 'teleport', rM = tele ? C.ANCHOR.R_M : Alchemy.radiusOf(q), tk = tele ? A.TYPE_TEX.teleport : tierTex(q), sp = tele ? 0 : C.LOOK.SPIN_S[tk === 'chalk_v3' ? 'chalk' : tk] || 0, scale = !tele;
      const orig = tex(gh ? null : tk, gh ? GHOST_URL[gh] : null), base = orig.clone(); base.needsUpdate = true; base.center.set(0.5, 0.5); DKLIFT = 0; if (!tele && typeof FishDocks !== 'undefined' && FishDocks.deckAt) { const dk = FishDocks.deckAt(q.x, q.y); if (typeof dk === 'number') DKLIFT = Math.max(0, dk + 0.06 * WS() - H(q.x, q.y)); } // a dock's plank deck is a separate mesh above the terrain: lift every layer onto it (v1 note)
      const geo = drape(q.x, q.y, rM);
      const m = new THREE.Mesh(geo, mat(base, gh ? {} : {})); m.renderOrder = 4; o.parts.push({ m, op: gh ? 0.85 : 1, spin: sp, tx: base, scale, g: 'art', from: orig });
      const mk = (map, g, geoM, o2, spin, src) => { const tx = map.clone(); tx.needsUpdate = true; tx.center.set(0.5, 0.5); const mm = new THREE.Mesh(geoM, add(tx, { color: new THREE.Color(gc) })); mm.renderOrder = g === 'pool' ? 3 : 6; o.parts.push({ m: mm, op: o2, spin, tx, scale, g, src, from: map }); return mm; };
      const bk = gh ? 'chalk_v3' : tk; if (!gh) mk(tex(tk), 'emis', geo, 0.0, sp, null); else mk(tex(null, GHOST_URL[gh]), 'emis', geo, 0.0, sp, null); // the art again, additive (tinted teal, or the ghost's own colour): the lines burn
      const bt = bloomTex(bk, gc), bn = bandTex(bk, gc); mk(bt.t, 'bloom', drape(q.x, q.y, rM * GL.BLOOM_R, GL.BLOOM_UP_M), 0, 0, bt); mk(bn.t, 'band', geo, 0, sp ? sp * GL.BAND_SPIN : 0, bn); mk(poolTex(gc).t, 'pool', drape(q.x, q.y, rM * GL.POOL_R, GL.POOL_UP_M), 0, 0, null); }
    for (const p of o.parts) grp.add(p.m); return o; }
  function kill(o) { for (const p of o.parts) { grp.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); if (p.tx) p.tx.dispose(); } }
  function want() { const L = Alchemy.circles().map((q) => q); for (const a of Alchemy.anchors()) L.push({ role: 'teleport', x: a.x, y: a.y, slot: a.slot, L: 25 }); return L; }
  // the glow curve: idle breath 4 s; brewing heartbeat 1.1 s (band lags a third of a beat)
  let DBG = null;
  function glow(g, brew, T) { const P = 6.283, br = 0.5 + 0.5 * Math.sin(T * P / GL.BREATH_S), bt = Math.pow(0.5 + 0.5 * Math.sin(T * P / GL.BEAT_S), GL.BEAT_POW), bl = Math.pow(0.5 + 0.5 * Math.sin(T * P / GL.BEAT_S - GL.LAG), GL.BEAT_POW);
    if (g === 'art') return 1; const k = (brew ? GL.BREW : GL.IDLE)[g]; if (!k) return 1; return k[0] + k[1] * (brew ? (g === 'band' ? bl : bt) : br); }
  let syncT = 0;
  function tick(dt) { if (!ok()) { if (grp) grp.visible = false; return; } dt = Math.min(0.1, dt || 0.016); t += dt; if (!grp) { grp = new THREE.Group(); grp.name = 'alchemyCircles'; } if (grp.parent !== M3.scene) M3.scene.add(grp); grp.visible = true;
    if ((syncT -= dt) <= 0) { syncT = 0.25; const W = want(), keys = new Set(W.map(key)); for (const k of Object.keys(MESH)) if (!MESH[k].ghost && !keys.has(k) && MESH[k].dying == null) MESH[k].dying = t; for (const q of W) { const k = key(q); if (!MESH[k]) MESH[k] = build(q); else MESH[k].dying = null; } }
    const low = Alchemy.lum() < Alchemy.cap() * 0.1 && Alchemy.circles().length > 0; // lit but about to collapse: the glow flickers (levels v2 §3.4)
    const mk = Alchemy.making && Alchemy.making(), T = DBG && DBG.phase != null ? DBG.phase : t;
    for (const k of Object.keys(MESH)) { const o = MESH[k], age = t - o.born, fade = o.dying != null ? 1 - (t - o.dying) / 0.4 : 1; if (fade <= 0) { kill(o); delete MESH[k]; continue; }
      const brew = DBG && DBG.brew != null ? DBG.brew : !!(mk && mk.role === o.q.role && Alchemy.inCircle(o.q.role));
      for (const p of o.parts) { const inK = o.q.role === 'super' ? Math.min(1, age / 1.5) : Math.min(1, age / 0.6), fl = low && o.q.role !== 'teleport' ? 0.75 + 0.25 * Math.sin(t * 23) : 1;
        const gl = p.g ? glow(p.g, brew, T) : 1; // art: 1, the rest the glow curve
        p.m.material.opacity = (p.g === 'art' ? p.op : gl) * Math.min(inK, fade) * fl;
        if (p.flat) { const cx = o.q.x, cz = o.q.y, cp = M3.camera.position, dist = Math.hypot(cp.x - cx, cp.y - H(cx, cz), cp.z - cz), wid = Math.max(GL.BAND_MIN_M * WS(), GL.BAND_LOD * dist); if (!p.wc || Math.abs(wid - p.wc) > 0.08 * p.wc) { flatSet(p.m.geometry, wid); p.wc = wid; } }
        if (p.g === 'rim') { const cx = o.q.x, cz = o.q.y, cy = H(cx, cz), cp = M3.camera.position, dist = Math.hypot(cp.x - cx, cp.y - cy, cp.z - cz), want = Math.max(p.h0, GL.RIM_LOD * dist); // far-zoom LOD: the wall is 8 m / 16 m, a thread from a map-scale camera, so it grows to ~10% of the camera distance and the ring stays a visible glowing wall
          if (!p.hc || Math.abs(want - p.hc) > 0.08 * p.hc) { const pa = p.m.geometry.attributes.position; for (let i = 0; i < pa.count; i += 2) pa.setY(i + 1, pa.getY(i) + want); pa.needsUpdate = true; p.hc = want; } }
        if (p.from && p.tx && !p.tx.image && p.from.image) { p.tx.image = p.from.image; p.tx.needsUpdate = true; } // a clone made before its image arrived
        if (p.src && p.src.ready && !p.synced) { p.tx.needsUpdate = true; p.synced = 1; }
        if (p.scale) { const s = (0.15 + 0.85 * inK) * (brew && (p.g === 'bloom' || p.g === 'emis') ? 1 + GL.BREW_SCALE * (gl - 0.4) : 1); p.m.scale.set(s, 1, s); p.m.position.set(o.q.x * (1 - s), 0, o.q.y * (1 - s)); }
        if (p.spin) { if (p.tx) p.tx.rotation = t / p.spin * Math.PI * 2; else p.m.rotation.z = t / p.spin * Math.PI * 2; } } } }
  // the placement ghost (white-teal when valid, red when refused): the same four layers, no emissive copy of the art
  function ghost(sp) { if (MESH.__ghost) { kill(MESH.__ghost); delete MESH.__ghost; } if (!sp || !ok()) return null; if (!grp) { grp = new THREE.Group(); grp.name = 'alchemyCircles'; M3.scene.add(grp); } const q = sp.role === 'super' ? { role: 'super', x: sp.x, y: sp.y, rank: sp.rank || 0, L: Alchemy.level(), rid: sp.rid || 'fury_circle', cast: 3 } : { role: sp.role, x: sp.x, y: sp.y, L: Alchemy.level(), lvl: sp.lvl || 5, cast: sp.cast || 0, rid: sp.rid };
    const o = build(q, sp.ok === false ? 'no' : 'ok'); o.ghost = true; o.born = t - 5; MESH.__ghost = o; for (const p of o.parts) if (p.g === 'art' && sp.ok !== false) p.op = GL.GHOST_ART_OP; return o; }
  function debug(d) { DBG = d || null; }
  // the Super preview's marks (Art's 04c): real creature positions, gold inside the ring / red outside, the zone's wander radius dashed amber, a white dot where you stand. spec: { dots: [{ x, y, in }], me: { x, y }, zone: { x, y, rM }, dist } | null
  let MK = null;
  const mc = (hex) => new THREE.Color(hex).convertSRGBToLinear();
  function mring(cx, cy, Rm, wU, lift, col, dash) { const N = 360, pos = [], idx = [], w = WS(); for (let i = 0; i <= N; i++) { const a = i / N * 6.283185, c = Math.cos(a), s = Math.sin(a); for (const r of [Rm * w - wU / 2, Rm * w + wU / 2]) { const x = cx + c * r, z = cy + s * r; pos.push(x, H(x, z) + lift, z); } if (i < N && (!dash || Math.floor(i / 3) % 2 === 0)) { const j = i * 2; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: mc(col), toneMapped: false, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.renderOrder = 30; m.frustumCulled = false; return m; }
  function mdot(x, y, r, col, lift, op) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 0.6, 14), new THREE.MeshBasicMaterial({ color: mc(col), toneMapped: false, depthTest: false, transparent: op != null && op < 1, opacity: op == null ? 1 : op, fog: false })); m.position.set(x, H(x, y) + lift, y); m.renderOrder = 32; m.frustumCulled = false; return m; }
  // a creature marker: a flat disc with a dark outline disc under it (drawn first), dimmed when the creature is outside the ring
  function mmark(x, y, r, inn, lift) { const K = C.MARKS, op = inn ? 1 : K.OUT_OP, g = new THREE.Group(); g.add(mdot(x, y, r * K.OUTLINE_K, K.OUTLINE, lift, op)); const d = mdot(x, y, r, K.DOT, lift + 0.3, op); d.renderOrder = 33; g.add(d); return g; }
  function marks(sp) { if (MK) { M3.scene.remove(MK); MK.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); MK = null; } if (!sp || !ok()) return 0; const K = C.MARKS, d = sp.dist || 1000;
    MK = new THREE.Group(); MK.name = 'alchemyMarks'; if (sp.zone) MK.add(mring(sp.zone.x, sp.zone.y, sp.zone.rM, d * K.RING_K, K.LIFT_U[1], K.ZONE, true));
    for (const q of sp.dots || []) MK.add(mmark(q.x, q.y, d * K.DOT_K, q.in, K.LIFT_U[0])); if (sp.me) MK.add(mdot(sp.me.x, sp.me.y, d * K.ME_K, K.ME, K.LIFT_U[2])); M3.scene.add(MK); return MK.children.length; }

  function clear() { for (const k of Object.keys(MESH)) { kill(MESH[k]); delete MESH[k]; } }
  const state = () => Object.values(MESH).map((o) => ({ role: o.q.role, ghost: !!o.ghost, dying: o.dying != null, op: o.parts[0] ? o.parts[0].m.material.opacity : 0 }));
  return { tick, clear, state, ghost, debug, marks };
})();

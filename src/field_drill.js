/* ---------- Field drill v7 (Dominic, 1 Dec 2026, Art's drill_tetherless_v7 sheet): no stand, no rear shaft, no tether port.
   A deployed drill is the grooved auger bit with a small closed holder cap at its base, pitched ~36 deg with the tip buried in the
   ground / ore, and a see-through glowing rune halo hovering round the base, coplanar with the back cap, so it reads as holding the
   drill up. Eight tiers (bronze .. ember onyx) per the sheet's lineup.
   Cheap on iPhone: one cached geometry + material set per tier, shared by every drill of that tier (the bit is ONE vertex-coloured
   mesh + one ink hull; lumen adds its see-through crystal body, rune one unlit glowing band mesh with no glyphs); one shared halo material/texture; per
   drill only a small spark buffer. The per-frame tick allocates nothing.
   Local frame: metres, tip at the origin of the tilt node's -Z side, the bit running along +Z to the back cap; the group is scaled
   by Explore.WS. ---------- */
const DRILL_CFG = {
  FIELD_TETHERS: false, // (Dominic: remove all the tethers, keep the inventory tethers for now) no Ledge Tether ropes out in the field: no drill wiring, no drop tethers, no map cords
  MIGRATE: { STEP_MS: 300000 }, // the one-time pull of old field drills settles their offline time in 5 min steps first
  // (t861u) while a drill is on, coal is drawn from the vault and ore teleports into the vault on this interval.
  // BURN is coal per game hour by bit tier (the live fuel table; Explore.BITS[].burn stays in sync as a fallback).
  FUEL: { XFER_MS: 1000, BURN: { bronze: 2, iron: 4, steel: 7, gold: 12, mithril: 20, rune: 32, lumen: 50, onyx: 80 } },
  LEN: 2.0,             // m, tip to the back of the cap (the lineup's stubby thick auger, a little over her height)
  R0: 0.35,             // m, body radius at the cap end (stubby: about 2.9 diameters long)
  TAPER: 0.6,           // body profile exponent from the tip shoulder to the cap (lower = fuller, more barrel-like)
  GROOVE_SHADE: 0.6,    // channel floors darkened (vertex colour), like the sheet's shadowed channels
  BODY_END: 0.87,       // the grooved body runs up to this fraction of LEN, then the cap
  CAP: { r: 0.385, back: 0.016 }, // cap radius (m); the cap covers BODY_END .. 1 of the length; back bevel
  PITCH_DEG: 38,        // pitched down into the ground / ore (sheet: 35-38 deg)
  BURY: 0.16,           // m of the tip below the ground along the axis (Dominic: backed out so more of the bit shows; was 0.42)
  ENTRY_K: 0.42,        // the tip enters the ground this fraction of the ore cluster's size from its centre (the crystals' outer foot; was 0.3, which hid the bit in the crystals)
  SPIN_RPS: 1.1,        // bit spin while drilling
  SPIN_EASE: 3,         // 1/s ease of the spin up / down
  HALO: { additive: false, rIn: 0.46, rOut: 0.85, col: 0x3ff0e4, opacity: 1.0, spin: 0.22, pulseHz: 0.55, pulse: 0.14, bob: 0.012, z: 0.995, tex: 512 },
  SPARK: { N: 40, size: 0.06, rate: 30, life: [0.22, 0.42], speed: [1.0, 2.2], up: [1.1, 2.2], g: 6.5 }, // size m
  CHIP: { N: 30, size: 0.1, rate: 22, life: [0.35, 0.6], speed: [0.5, 1.3], up: [0.9, 1.8], g: 9, dirt: 0x5a3a22 }, // chips of dirt / ore thrown up at the entry
  MOUND: { rHole: 0.22, rRim: 0.44, rOut: 0.8, h: 0.12, chips: 16, dirt: 0x3e2314, dirtLit: 0x6e4126 }, // the crater ring where the bit goes in
  INK: { w: 0.007, col: 0x2a1a10 },
  GRID: { nu: 46, nvPerGroove: 22, nvMin: 44 },
  LUMEN: { emissive: 0x06524c, shell: 0.5, core: 0x9ffcf6, coreK: 0.5, fresnel: 0x4fe8f0, fresnelPow: 2.6, fresnelK: 0.75 },
  // per tier (the sheet's lineup). n starts, turns per start over the body, depth (fraction of radius), W = channel share of each groove period
  // (narrow deep channels, broad flat lands); tip: needle | star | spear | slim | crystal | ruby; cap: plain | rivets | studs | gear | pale | dark | brass | claw
  TIERS: {
    bronze: { body: 0xc4843f, cap: 0xa86e33, n: 2, turns: 2.0, depth: 0.30, W: 0.24, tip: 'needle', tipF: 0.30, sh: 0.5, capK: 'plain', shine: 26, spec: 0x3a2a14, spark: 0xffb35c },
    iron: { body: 0x6c7179, cap: 0x55595f, n: 2, turns: 2.2, depth: 0.28, W: 0.24, tip: 'star', tipF: 0.2, sh: 0.42, capK: 'rivets', accent: 0x3b3e43, shine: 22, spec: 0x2a2c30, spark: 0xffd9a0 },
    steel: { body: 0x9aa3ad, cap: 0x8a939d, n: 3, turns: 1.9, depth: 0.24, W: 0.24, tip: 'needle', tipF: 0.36, sh: 0.66, capK: 'studs', accent: 0x4a5058, shine: 40, spec: 0x50565e, spark: 0xe8f2ff },
    gold: { body: 0xe0ae3e, cap: 0xc99630, n: 2, turns: 2.4, depth: 0.26, W: 0.22, tip: 'spear', tipF: 0.36, sh: 0.66, capK: 'gear', accent: 0xb07f22, shine: 48, spec: 0x6a4e18, spark: 0xffe27a },
    mithril: { body: 0xc3d2e4, cap: 0xb3c3d8, n: 3, turns: 2.0, depth: 0.22, W: 0.20, tip: 'slim', tipF: 0.38, sh: 0.62, capK: 'pale', accent: 0x9cb2cc, shine: 50, spec: 0x5a6676, spark: 0xbfe0ff },
    rune: { body: 0x3a3f48, cap: 0x2b2f36, n: 2, turns: 2.0, depth: 0.26, W: 0.24, tip: 'needle', tipF: 0.34, sh: 0.66, capK: 'dark', shine: 30, spec: 0x30343a, bands: { col: 0xa070ff, at: [0.38, 0.60, 0.81], w: 0.075 }, spark: 0xb48cff },
    lumen: { body: 0x16a39a, cap: 0xb8893a, n: 2, turns: 1.6, depth: 0.30, W: 0.30, tip: 'crystal', tipF: 0.16, sh: 0.82, capK: 'brass', glass: true, shine: 80, spec: 0xbffff8, spark: 0x7ff4ff },
    onyx: { body: 0x23202a, cap: 0xb8893a, n: 2, turns: 2.6, depth: 0.26, W: 0.22, tip: 'ruby', tipF: 0.2, sh: 0.55, capK: 'claw', back: 0x1c1a20, accent: 0x8c6424, gem: 0xd23a4a, shine: 22, spec: 0x2a2630, spark: 0xc8301c },
  },
};
const FieldDrill = (() => {
  const C = DRILL_CFG, TAU = Math.PI * 2, DEG = Math.PI / 180, CACHE = {}; let HALO = null, INK = null, SPARKM = null, BANDM = null;
  const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // body radius before the grooves: a shallow convex taper from the tip shoulder to the cap
  function baseR(T, f) { const f0 = T.tipF, rs = C.R0 * T.sh, cone = T.tip === 'needle' || T.tip === 'slim' || T.tip === 'spear';
    if (f <= f0) return cone ? rs * Math.pow(Math.max(0, f) / f0, T.tip === 'spear' ? 0.85 : 1.0) : rs;
    const t = (f - f0) / (C.BODY_END - f0); return rs + (C.R0 - rs) * Math.pow(Math.max(0, Math.min(1, t)), C.TAPER); }
  // the grooved auger body on a helix-following grid: each column follows a groove, so the groove profile is resolved by the columns
  // and the rows only carry the taper and the twist (few triangles for deep clean grooves)
  function augerParts(T) { const nv = Math.max(C.GRID.nvMin, T.n * C.GRID.nvPerGroove), nu = C.GRID.nu, L = C.LEN, P = [], SH = [], idx = [];
    const f0 = (T.tip === 'needle' || T.tip === 'slim' || T.tip === 'spear') ? 0 : T.tipF, f1 = C.BODY_END + 0.01, cw = Math.cos(Math.PI * T.W);
    for (let i = 0; i <= nu; i++) { const f = f0 + (f1 - f0) * (i / nu), gt = (f - T.tipF) / (C.BODY_END - T.tipF), rb = baseR(T, f), tw = TAU * T.turns * Math.max(0, gt);
      const dep = T.depth * sstep(-0.12, 0.06, gt) * (1 - sstep(0.95, 1.0, gt));
      for (let j = 0; j <= nv; j++) { const s = j / nv, th = s * TAU + tw, c = Math.cos(s * TAU * T.n), g = sstep(cw - 0.07, cw + 0.05, c), r = rb * (1 - dep * g);
        P.push(Math.cos(th) * r, Math.sin(th) * r, f * L); const sh = 1 - C.GROOVE_SHADE * dep / (T.depth || 1) * g; SH.push(sh, sh, sh); } }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(SH, 3)); g.setIndex(idx); g.computeVertexNormals();
    const N = g.attributes.normal; for (let i = 0; i <= nu; i++) { const a = i * (nv + 1), b = a + nv; const x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
    return g; }
  // turn [geo, colour, pos, rotEuler, scale] parts into one non-indexed geometry with vertex colours
  function merge(items) { const P = [], Nn = [], Cc = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    for (const [g0, c, p, r, s] of items) { const g = g0.index ? g0.toNonIndexed() : g0; if (!g.attributes.normal) g.computeVertexNormals(); m.compose(v.set(...(p || [0, 0, 0])), q.setFromEuler(e.set(...(r || [0, 0, 0]))), s ? sc.set(...s) : sc.set(1, 1, 1)); g.applyMatrix4(m);
      const a = g.attributes.position, n = g.attributes.normal, vc = g.attributes.color; col.set(c).convertSRGBToLinear(); for (let i = 0; i < a.count; i++) { P.push(a.getX(i), a.getY(i), a.getZ(i)); Nn.push(n.getX(i), n.getY(i), n.getZ(i)); const k = vc ? vc.getX(i) : 1; if (vc && vc.itemSize >= 3 && g0.userData.rgb) Cc.push(col.r * vc.getX(i), col.g * vc.getY(i), col.b * vc.getZ(i)); else Cc.push(col.r * k, col.g * k, col.b * k); } if (g !== g0) g.dispose(); g0.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.computeBoundingSphere(); return g; }
  const lathe = (pts, s) => new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), s).rotateX(Math.PI / 2); // lathe about +Z (y -> z)
  // the holder cap: a short closed cylinder over the body's end with a bevelled flat back, then the tier's accents
  function capParts(T) { const L = C.LEN, z0 = C.BODY_END * L - 0.01, z1 = L, R = C.CAP.r, b = C.CAP.back, out = [], k = T.capK, flare = false;
    const prof = flare ? [[C.R0 * 0.9, z0 - 0.02], [R * 0.96, z0 + 0.03], [R * 1.02, z0 + 0.10], [R * 1.16, z1 - 0.03], [R * 1.12, z1 - b * 0.3], [R * 1.05, z1], [0.001, z1]]
      : [[C.R0 * 0.96, z0 - 0.015], [R * 0.97, z0], [R, z0 + 0.02], [R, z1 - b * 1.6], [R - b, z1], [0.001, z1]];
    out.push([lathe(prof, 32), T.cap]);
    if (T.back != null) out.push([lathe([[R * 0.78, z1 + 0.0015], [0.001, z1 + 0.0015]], 32), T.back]); // a darker back disc inside the rim (onyx: the sheet's black back with a brass ring)
    if (k !== 'dark') out.push([lathe([[R * 1.005, z0 + 0.035], [R * 1.035, z0 + 0.045], [R * 1.035, z0 + 0.075], [R * 1.005, z0 + 0.085]], 32), new THREE.Color(T.cap).multiplyScalar(0.8).getHex()]); // a raised band
    const zc = (z0 + z1) / 2;
    if (k === 'rivets') for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; out.push([new THREE.SphereGeometry(0.016, 8, 6), T.accent, [Math.cos(a) * R, Math.sin(a) * R, zc + 0.04]]); }
    if (k === 'studs') for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; out.push([new THREE.ConeGeometry(0.02, 0.03, 4).rotateZ(-Math.PI / 2), T.accent, [Math.cos(a) * (R + 0.012), Math.sin(a) * (R + 0.012), zc + 0.03], [0, 0, a]]); }
    if (k === 'gear' || k === 'claw') { const nT = k === 'gear' ? 14 : 5; for (let i = 0; i < nT; i++) { const a = (i + 0.5) / nT * TAU;
        if (k === 'gear') out.push([new THREE.BoxGeometry(0.03, 0.04, z1 - z0 - 0.02), T.accent, [Math.cos(a) * (R + 0.012), Math.sin(a) * (R + 0.012), zc], [0, 0, a]]);
        else out.push([new THREE.BoxGeometry(0.05, 0.05, 0.075), T.cap, [Math.cos(a) * (R + 0.022), Math.sin(a) * (R + 0.022), z0 + 0.02], [0, 0, a]], [new THREE.BoxGeometry(0.03, 0.035, 0.05), T.accent, [Math.cos(a) * (R + 0.05), Math.sin(a) * (R + 0.05), z0 + 0.06], [0, 0, a]]); } }
        return out; }
  // tips that are not part of the body surface
  function tipParts(T) { const L = C.LEN, f0 = T.tipF * L, rs = C.R0 * T.sh, out = [];
    if (T.tip === 'star') { out.push([new THREE.ConeGeometry(rs * 1.05, f0 * 0.95, 4).rotateX(-Math.PI / 2), T.body, [0, 0, f0 * 0.48], [0, 0, Math.PI / 4]]);
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; out.push([new THREE.ConeGeometry(0.045, 0.24, 4).rotateZ(-Math.PI / 2), T.body, [Math.cos(a) * 0.15, Math.sin(a) * 0.15, f0 * 0.62], [0, 0, a], [1, 0.45, 1]]); } }
    if (T.tip === 'ruby') { const gem = new THREE.OctahedronGeometry(1, 0); out.push([gem, T.gem, [0, 0, f0 * 0.5], [0, 0, Math.PI / 4], [rs * 1.25, rs * 1.25, f0 * 0.6]]);
      out.push([lathe([[rs * 1.02, f0 - 0.01], [rs * 1.18, f0 + 0.015], [rs * 1.02, f0 + 0.04]], 16), T.cap]); }
    return out; }
  function crystalTip(T) { const f0 = T.tipF * C.LEN, rs = C.R0 * T.sh; const g = new THREE.ConeGeometry(rs * 1.05, f0 * 1.02, 6).rotateX(-Math.PI / 2); g.translate(0, 0, f0 * 0.49); return g; }
  // rune: solid glowing lavender bands (closed sleeves on the lands; no glyphs). One unlit shared material so they glow without a second lit mesh.
  function bandGeo(T) { const B = T.bands, P = [], Nrm = []; for (const f of B.at) { const z0 = (f - B.w / 2) * C.LEN, z1 = (f + B.w / 2) * C.LEN, r0 = baseR(T, f - B.w / 2) * 1.015 + 0.003, r1 = baseR(T, f + B.w / 2) * 1.015 + 0.003;
    const g = lathe([[r0 * 0.86, z0], [r0, z0 + 0.004], [r1, z1 - 0.004], [r1 * 0.86, z1]], 40).toNonIndexed(), a = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < a.count; i++) { P.push(a.getX(i), a.getY(i), a.getZ(i)); Nrm.push(n.getX(i), n.getY(i), n.getZ(i)); } }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(Nrm, 3)); return out; }
  function bandMat() { return BANDM || (BANDM = new THREE.MeshBasicMaterial({ color: new THREE.Color(C.TIERS.rune.bands.col).convertSRGBToLinear(), toneMapped: false, fog: false })); }
  function canvasTex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; return t; }
  // a pseudo-rune: 2-4 short strokes in a small cell
  function glyph(x, rnd, s) { x.beginPath(); const n = 2 + Math.floor(rnd() * 3); for (let k = 0; k < n; k++) { const a = [rnd() - 0.5, rnd() - 0.5], b = [rnd() - 0.5, rnd() - 0.5]; x.moveTo(a[0] * s, a[1] * s * 1.3); if (rnd() < 0.35) x.arc(0, 0, s * 0.3, rnd() * TAU, rnd() * TAU + 2); else x.lineTo(b[0] * s, b[1] * s * 1.3); } x.stroke(); }
  function prng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function haloMat() { if (HALO) return HALO; const H = C.HALO, N = H.tex, ri = H.rIn / H.rOut;
    const tex = canvasTex(N, N, (x, w) => { const c = w / 2, R = w / 2 * 0.985, rnd = prng(7); x.translate(c, c);
      const band = (r0, r1, a) => { const g = x.createRadialGradient(0, 0, r0 * R, 0, 0, r1 * R); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r1 * R, 0, TAU); x.arc(0, 0, r0 * R, 0, TAU, true); x.fill(); };
      band(ri - 0.14, 1.06, 0.5); band(ri - 0.02, ri + 0.16, 0.35); band(0.86, 1.0, 0.35); // soft mist across the whole band, brighter at the rims
      for (let i = 0; i < 70; i++) { const a = rnd() * TAU, r = (ri + (1 - ri) * rnd()) * R, s = 6 + rnd() * 18; const g = x.createRadialGradient(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(a) * r, Math.sin(a) * r, s); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(Math.cos(a) * r - s, Math.sin(a) * r - s, s * 2, s * 2); }
      x.strokeStyle = 'rgba(255,255,255,0.95)'; x.shadowColor = 'rgba(255,255,255,0.9)'; x.shadowBlur = 16; x.lineCap = 'round';
      for (const [rr, lw] of [[ri + 0.035, 6.0], [0.955, 7.0], [ri + 0.13, 2.6], [0.87, 2.6]]) { x.lineWidth = lw; x.beginPath(); x.arc(0, 0, rr * R, 0, TAU); x.stroke(); }
      const rr = (ri + 0.13 + 0.87) / 2 * R, n = 24; x.lineWidth = 4.2; for (let i = 0; i < n; i++) { const a = i / n * TAU; x.save(); x.rotate(a); x.translate(rr, 0); x.rotate(Math.PI / 2); glyph(x, rnd, (0.88 - ri - 0.12) * R * 0.62); x.restore(); }
      for (let i = 0; i < 120; i++) { const a = rnd() * TAU, r = (ri - 0.04 + (1.06 - ri) * rnd()) * R; x.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.6})`; x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, 0.8 + rnd() * 1.6, 0, TAU); x.fill(); } });
    tex.generateMipmaps = true;
    HALO = new THREE.MeshBasicMaterial({ map: tex, color: H.col, transparent: true, opacity: H.opacity, blending: H.additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
    HALO.userData.base = H.opacity; return HALO; }
  function haloGeo() { const H = C.HALO; return CACHE._halo || (CACHE._halo = new THREE.RingGeometry(H.rIn * 0.8, H.rOut * 1.0, 64, 1)); }
  function inkMat() { return INK || (INK = new THREE.ShaderMaterial({ uniforms: { uW: { value: C.INK.w }, uC: { value: new THREE.Color(C.INK.col) } }, side: THREE.BackSide,
    vertexShader: 'uniform float uW; void main(){ vec3 p = position + normalize(normal) * uW; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'uniform vec3 uC; void main(){ gl_FragColor = vec4(uC, 1.0); }' })); }
  // one shared set per tier: { geo, mat, ink, glass?, bands? }
  function tierSet(key) { if (CACHE[key]) return CACHE[key]; const T = C.TIERS[key] || C.TIERS.bronze, items = [];
    const body = augerParts(T); let glassGeo = null;
    if (T.glass) { glassGeo = body; const tip = crystalTip(T); const m2 = merge([[glassGeo, T.body], [tip, T.body]]); glassGeo = m2; } else items.push([body, T.body]);
    for (const p of capParts(T)) items.push(p); for (const p of tipParts(T)) items.push(p);
    const set = { key, T, geo: merge(items), mat: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: T.shine, specular: T.spec, toneMapped: false }) };
    if (glassGeo) { const LU = C.LUMEN; set.glass = { geo: glassGeo, mat: new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: LU.shell, emissive: LU.emissive, shininess: T.shine, specular: T.spec, depthWrite: false, toneMapped: false }) };
      set.core = { geo: coreGeo(T), mat: new THREE.MeshBasicMaterial({ color: LU.core, toneMapped: false, fog: false }) };
      set.fres = { mat: fresnelMat() }; }
    if (T.bands) set.bands = { geo: bandGeo(T), mat: bandMat() };
    return (CACHE[key] = set); }
  // lumen: the glowing core inside the glass (a smooth spindle along the axis, seen through the shell and its channels)
  function coreGeo(T) { const L = C.LEN, k = C.LUMEN.coreK, pts = []; for (let i = 0; i <= 18; i++) { const f = 0.02 + (C.BODY_END - 0.02) * i / 18; pts.push([Math.max(0.004, baseR(T, Math.max(f, T.tipF * 0.6)) * k * (f < T.tipF ? f / T.tipF : 1)), f * L]); }
    pts[0][0] = 0.004; return lathe(pts, 20); }
  // lumen: a fresnel rim glow on the shell (additive, brighter at grazing angles)
  function fresnelMat() { return CACHE._fres || (CACHE._fres = new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(C.LUMEN.fresnel) }, uP: { value: C.LUMEN.fresnelPow }, uK: { value: C.LUMEN.fresnelK } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 uC; uniform float uP; uniform float uK; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uP) * uK; gl_FragColor = vec4(uC * f, 1.0); }' })); }
  function sparkMat() { return SPARKM || (SPARKM = new THREE.PointsMaterial({ vertexColors: true, size: C.SPARK.size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    map: canvasTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }) })); }
  // the bit (spins) inside the tilt node; null key = no bit (the halo still hovers, dim)
  function fillBit(u, key) { const B = u.bit; for (const c of [...B.children]) B.remove(c); u.key = key || null; if (!key) return;
    const S = tierSet(key), m = new THREE.Mesh(S.geo, S.mat); m.castShadow = true; m.name = 'drillV7Bit'; B.add(m); const ink = new THREE.Mesh(S.geo, inkMat()); B.add(ink);
    if (S.glass) { const cm = new THREE.Mesh(S.core.geo, S.core.mat); cm.renderOrder = 1; B.add(cm); const gm = new THREE.Mesh(S.glass.geo, S.glass.mat); gm.renderOrder = 2; B.add(gm);
      const fm = new THREE.Mesh(S.glass.geo, S.fres.mat); fm.renderOrder = 3; B.add(fm); }
    if (S.bands) { const bm = new THREE.Mesh(S.bands.geo, S.bands.mat); bm.name = 'drillV7Bands'; bm.renderOrder = 3; B.add(bm); }
    u.bitCol.setHex(S.T.spark); }
  // the crater ring at the entry: a low berm of dirt around a dark hole with a few ore chips on it (one mesh, cached per ore colour)
  function moundSet(oreHex) { const k = '_m' + oreHex; if (CACHE[k]) return CACHE[k]; const M = C.MOUND, rnd = prng(29), items = [];
    const prof = [[0.001, -0.03], [M.rHole * 0.7, -0.03], [M.rHole, 0.035], [(M.rHole + M.rRim) / 2, M.h], [M.rRim, M.h * 0.85], [(M.rRim + M.rOut) / 2, M.h * 0.35], [M.rOut, -0.01]];
    const lg = new THREE.LatheGeometry(prof.reverse().map(([r, y]) => new THREE.Vector2(r, y)), 28).toNonIndexed(); /* outside-in, so the faces point up / out */ lg.computeVertexNormals();
    const a = lg.attributes.position, cc = [], oc = new THREE.Color(oreHex), d0 = new THREE.Color(M.dirt).lerp(oc, 0.18).convertSRGBToLinear(), d1 = new THREE.Color(M.dirtLit).lerp(oc, 0.25).convertSRGBToLinear(), hole = new THREE.Color(0x140c07).convertSRGBToLinear(), t = new THREE.Color();
    for (let i = 0; i < a.count; i++) { const r = Math.hypot(a.getX(i), a.getZ(i)), n = 0.5 + 0.5 * Math.sin(a.getX(i) * 37 + a.getZ(i) * 23) * Math.cos(a.getZ(i) * 31 - a.getX(i) * 13);
      t.copy(d0).lerp(d1, n * sstep(M.rHole, M.rRim, r)).lerp(hole, 1 - sstep(M.rHole * 0.6, M.rHole * 1.25, r)); cc.push(t.r, t.g, t.b); }
    lg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); lg.userData.rgb = true; items.push([lg, 0xffffff]);
    for (let i = 0; i < M.chips; i++) { const an = rnd() * TAU, r = M.rHole * 1.1 + rnd() * (M.rOut - M.rHole * 1.3), s = 0.03 + rnd() * 0.045, y = M.h * (1 - Math.abs(r - M.rRim) / M.rOut) * 0.9;
      items.push([new THREE.DodecahedronGeometry(s, 0), rnd() < 0.55 ? oreHex : M.dirtLit, [Math.cos(an) * r, Math.max(0, y), Math.sin(an) * r], [rnd() * 3, rnd() * 3, rnd() * 3], [1, 0.6 + rnd() * 0.5, 1]]); }
    const geo = merge(items); return (CACHE[k] = { geo, mat: CACHE._mm || (CACHE._mm = new THREE.MeshLambertMaterial({ vertexColors: true })) }); }
  function chipMat() { return CACHE._chipM || (CACHE._chipM = new THREE.PointsMaterial({ vertexColors: true, size: C.CHIP.size, transparent: true, depthWrite: false, toneMapped: false,
    map: canvasTex(32, 32, (x) => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(16, 3); x.lineTo(29, 13); x.lineTo(24, 29); x.lineTo(7, 27); x.lineTo(3, 11); x.closePath(); x.fill(); }), alphaTest: 0.5 })); }
  function points(N, mat, name) { const pg = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), col = new Float32Array(N * 3); for (let i = 0; i < N; i++) pos[i * 3 + 1] = -99;
    pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3)); pg.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 3);
    const p = new THREE.Points(pg, mat); p.name = name; return { p, pos, col, vel: new Float32Array(N * 3), life: new Float32Array(N), N, wasLive: false }; }
  // one particle system step: emit at the entry (thrown up and away from the ore, i.e. towards +z / the back side), gravity, die at the ground
  function stepPts(q, S, dt, k, r, pick) { const P = q.pos, Vv = q.vel, L = q.life, Cc = q.col; let live = false;
    for (let i = 0; i < q.N; i++) { const i3 = i * 3;
      if (L[i] <= 0 && k > 0.05 && r() < k * dt * S.rate) { const th = r() * TAU, s2 = S.speed[0] + r() * (S.speed[1] - S.speed[0]); P[i3] = (r() - 0.5) * 0.1; P[i3 + 1] = 0.04; P[i3 + 2] = (r() - 0.5) * 0.1;
        Vv[i3] = Math.cos(th) * s2; Vv[i3 + 1] = S.up[0] + r() * (S.up[1] - S.up[0]); Vv[i3 + 2] = Math.sin(th) * s2 * 0.6 + 0.7; L[i] = S.life[0] + r() * (S.life[1] - S.life[0]);
        const cr = pick(); Cc[i3] = cr.r; Cc[i3 + 1] = cr.g; Cc[i3 + 2] = cr.b; }
      if (L[i] > 0) { live = true; L[i] -= dt; Vv[i3 + 1] -= S.g * dt; P[i3] += Vv[i3] * dt; P[i3 + 1] += Vv[i3 + 1] * dt; P[i3 + 2] += Vv[i3 + 2] * dt; if (L[i] <= 0 || P[i3 + 1] < -0.05) { L[i] = 0; P[i3 + 1] = -99; } } }
    q.p.visible = live; if (live || q.wasLive) { q.p.geometry.attributes.position.needsUpdate = true; q.p.geometry.attributes.color.needsUpdate = true; } q.wasLive = live; }
  /* build a field drill: the group's origin is where the axis meets the ground; yaw turns the bit's back away from the ore (+Z local = back) */
  function build(key, ore, o = {}) { const g = new THREE.Group(); g.name = 'fieldDrillV7'; const tilt = new THREE.Group(); tilt.name = 'tilt'; g.add(tilt);
    const pitch = (o.pitchDeg != null ? o.pitchDeg : C.PITCH_DEG) * DEG; tilt.rotation.x = -pitch; // raise the +Z (back) end up out of the ground
    const bit = new THREE.Group(); bit.name = 'bit'; bit.position.z = -C.BURY; tilt.add(bit);
    const halo = new THREE.Mesh(haloGeo(), haloMat()); halo.name = 'halo'; halo.renderOrder = 4; halo.position.z = C.HALO.z * C.LEN - C.BURY; tilt.add(halo);
    const oreHex = ore && typeof ore === 'number' ? ore : 0xff8a4a, MS = moundSet(oreHex), mound = new THREE.Mesh(MS.geo, MS.mat); mound.name = 'crater'; mound.receiveShadow = true; g.add(mound);
    const sp = points(C.SPARK.N, sparkMat(), 'sparks'), ch = points(C.CHIP.N, chipMat(), 'chips'); g.add(sp.p); g.add(ch.p);
    const u = g.userData; Object.assign(u, { v7: true, tilt, bit, halo, sp, ch, mound, rnd: prng(13 + (o.seed || 0)), spin: 0, t: (o.seed || 0) * 0.7,
      oreCol: new THREE.Color(oreHex), dirtCol: new THREE.Color(C.CHIP.dirt), bitCol: new THREE.Color(0xffb35c), pitch, yaw: o.yaw || 0 });
    g.rotation.y = o.yaw || 0; fillBit(u, key); return g; }
  function setTier(g, key) { const u = g && g.userData; if (!u || !u.v7) return; if ((key || null) !== u.key) fillBit(u, key); }
  function setOre(g, hexCol) { const u = g && g.userData; if (!u || !u.v7) return; u.oreCol.setHex(hexCol); const MS = moundSet(hexCol); if (u.mound.geometry !== MS.geo) u.mound.geometry = MS.geo; }
  // per frame: bit spin, halo spin / pulse / bob, sparks at the ground entry. No allocations.
  function tick(g, dt, on) { const u = g && g.userData; if (!u || !u.v7) return; const H = C.HALO; u.t += dt;
    const want = on && u.key ? C.SPIN_RPS * TAU : 0; u.spin += (want - u.spin) * (1 - Math.exp(-dt * C.SPIN_EASE)); u.bit.rotation.z -= u.spin * dt;
    u.halo.rotation.z += H.spin * dt * (u.key ? 1 : 0.4); u.halo.position.z = H.z * C.LEN - C.BURY + Math.sin(u.t * 1.3) * H.bob;
    const k = u.spin / (C.SPIN_RPS * TAU), r = u.rnd; stepPts(u.sp, C.SPARK, dt, k, r, () => (r() < 0.25 ? u.bitCol : u.oreCol)); stepPts(u.ch, C.CHIP, dt, k, r, () => (r() < 0.5 ? u.dirtCol : u.oreCol)); }
  // shared halo pulse (one material for every drill): call once per frame
  function tickShared(t) { if (HALO) HALO.opacity = HALO.userData.base * (1 - C.HALO.pulse * 0.5 + C.HALO.pulse * 0.5 * Math.sin(t * TAU * C.HALO.pulseHz)); }
  // world (map) tip / back positions for a drill at ground point gx, gz (map units), yaw, scale (map units per metre)
  function axisPoints(gx, gy, gz, yaw, sc, pitchDeg) { const p = (pitchDeg != null ? pitchDeg : C.PITCH_DEG) * DEG, cp = Math.cos(p), sp = Math.sin(p), sy = Math.sin(yaw), cy = Math.cos(yaw);
    const at = (z) => ({ x: gx + sy * cp * z * sc, y: gy + sp * z * sc, z: gz + cy * cp * z * sc }); return { tip: at(-C.BURY), back: at(C.LEN - C.BURY), halo: at(C.HALO.z * C.LEN - C.BURY) }; }
  function stats(g) { let meshes = 0, tris = 0; g.traverse((o) => { if (!o.isMesh && !o.isPoints) return; meshes++; if (o.isMesh) { const q = o.geometry; tris += (q.index ? q.index.count : q.attributes.position.count) / 3; } }); return { meshes, tris: Math.round(tris) }; }
  return { CFG: C, build, setTier, setOre, tick, tickShared, axisPoints, stats, tierSet, TIERS: Object.keys(C.TIERS) };
})();

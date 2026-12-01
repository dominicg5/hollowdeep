/* ---------- Field drill v7 (Dominic, 1 Dec 2026, Art's drill_tetherless_v7 sheet): no stand, no rear shaft, no tether port.
   A deployed drill is the grooved auger bit with a small closed holder cap at its base, pitched ~36 deg with the tip buried in the
   ground / ore, and a see-through glowing rune halo hovering round the base, coplanar with the back cap, so it reads as holding the
   drill up. Eight tiers (bronze .. ember onyx) per the sheet's lineup.
   Cheap on iPhone: one cached geometry + material set per tier, shared by every drill of that tier (the bit is ONE vertex-coloured
   mesh + one ink hull; lumen adds its see-through crystal body, rune its glowing bands); one shared halo material/texture; per
   drill only a small spark buffer. The per-frame tick allocates nothing.
   Local frame: metres, tip at the origin of the tilt node's -Z side, the bit running along +Z to the back cap; the group is scaled
   by Explore.WS. ---------- */
const DRILL_CFG = {
  FIELD_TETHERS: false, // (Dominic: remove all the tethers, keep the inventory tethers for now) no Ledge Tether ropes out in the field: no drill wiring, no drop tethers, no map cords
  MIGRATE: { STEP_MS: 300000 }, // the one-time pull of old field drills settles their offline time in 5 min steps first
  LEN: 2.4,             // m, tip to the back of the cap (a bit over her height; the sheet's game-cam bit is long)
  R0: 0.25,            // m, body radius at the cap end
  TAPER: 0.75,
  GROOVE_SHADE: 0.55,   // groove floors darkened (vertex colour), like the sheet's shadowed channels           // body profile exponent (1 = straight cone, lower = fuller)
  BODY_END: 0.90,       // the grooved body runs up to this fraction of LEN, then the cap
  CAP: { r: 0.28, back: 0.014 }, // cap radius (m); the cap covers BODY_END .. 1 of the length; back bevel
  PITCH_DEG: 36,        // pitched down into the ground / ore (sheet: 35-38 deg)
  BURY: 0.17,
  ENTRY_K: 0.12,        // the tip enters the ground this fraction of the ore cluster's size from its centre (its foot)           // m of the tip below the ground along the axis
  SPIN_RPS: 1.1,        // bit spin while drilling
  SPIN_EASE: 3,         // 1/s ease of the spin up / down
  HALO: { additive: false, rIn: 0.40, rOut: 0.78, col: 0x3ff0e4, opacity: 1.0, spin: 0.22, pulseHz: 0.55, pulse: 0.16, bob: 0.012, z: 0.995, tex: 512 },
  SPARK: { N: 48, size: 0.05, rate: 34, life: [0.22, 0.42], speed: [1.0, 2.2], up: [1.1, 2.2], g: 6.5 }, // size m
  INK: { w: 0.006, col: 0x2a1a10 },
  GRID: { nu: 56, nvPerGroove: 14, nvMin: 44 },
  // per tier (the sheet's lineup). body / cap colours, grooves: n starts, turns over the body, depth (fraction of radius), width (cos threshold),
  // tip: needle | star | spear | slim | crystal | ruby; cap: plain | rivets | studs | gear | flare | dark | brass | claw
  TIERS: {
    bronze: { body: 0xc4843f, cap: 0xa86e33, n: 2, turns: 2.0, depth: 0.36, width: 0.17, tip: 'needle', tipF: 0.26, capK: 'plain', shine: 26, spec: 0x3a2a14, spark: 0xffb35c },
    iron: { body: 0x6c7179, cap: 0x55595f, n: 2, turns: 2.1, depth: 0.34, width: 0.19, tip: 'star', tipF: 0.17, capK: 'rivets', accent: 0x3b3e43, shine: 22, spec: 0x2a2c30, spark: 0xffd9a0 },
    steel: { body: 0x9aa3ad, cap: 0x8a939d, n: 3, turns: 2.0, depth: 0.30, width: 0.20, tip: 'needle', tipF: 0.32, capK: 'studs', accent: 0x4a5058, shine: 40, spec: 0x50565e, spark: 0xe8f2ff },
    gold: { body: 0xe0ae3e, cap: 0xc99630, n: 3, turns: 1.7, depth: 0.32, width: 0.19, tip: 'spear', tipF: 0.32, capK: 'gear', accent: 0xb07f22, shine: 48, spec: 0x6a4e18, spark: 0xffe27a },
    mithril: { body: 0xc3d2e4, cap: 0xb3c3d8, n: 3, turns: 2.0, depth: 0.28, width: 0.22, tip: 'slim', tipF: 0.30, capK: 'flare', shine: 50, spec: 0x5a6676, spark: 0xbfe0ff },
    rune: { body: 0x3a3f48, cap: 0x2b2f36, n: 3, turns: 1.8, depth: 0.30, width: 0.20, tip: 'needle', tipF: 0.28, capK: 'dark', shine: 30, spec: 0x30343a, bands: { col: 0xa070ff, at: [0.36, 0.58, 0.80], w: 0.075 }, spark: 0xb48cff },
    lumen: { body: 0x6fe6e0, cap: 0xb8893a, n: 2, turns: 1.5, depth: 0.34, width: 0.17, tip: 'crystal', tipF: 0.16, capK: 'brass', glass: { opacity: 0.55, emissive: 0x168a8c }, shine: 70, spec: 0x9ffff8, spark: 0x7ff4ff },
    onyx: { body: 0x23202a, cap: 0xb8893a, n: 3, turns: 2.0, depth: 0.32, width: 0.19, tip: 'ruby', tipF: 0.15, capK: 'claw', back: 0x1c1a20, accent: 0x8c6424, gem: 0xd23a4a, shine: 22, spec: 0x2a2630, spark: 0xc8301c },
  },
};
const FieldDrill = (() => {
  const C = DRILL_CFG, TAU = Math.PI * 2, DEG = Math.PI / 180, CACHE = {}; let HALO = null, INK = null, SPARKM = null, BANDM = null;
  const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // body radius before the grooves: a shallow convex taper from the tip shoulder to the cap
  function baseR(T, f) { const f0 = T.tipF, rs = C.R0 * (T.tip === 'needle' || T.tip === 'slim' || T.tip === 'spear' ? 0.0 : 0.36);
    if (f <= f0 && (T.tip === 'needle' || T.tip === 'slim' || T.tip === 'spear')) return C.R0 * 0.42 * Math.pow(f / f0, T.tip === 'spear' ? 1.0 : 1.15) * (f0 > 0 ? 1 : 0);
    const t = (f - f0) / (C.BODY_END - f0); return (rs || C.R0 * 0.42) + (C.R0 - (rs || C.R0 * 0.42)) * Math.pow(Math.max(0, t), C.TAPER); }
  // the grooved auger body on a helix-following grid: each column follows a groove, so the groove profile is resolved by the columns
  // and the rows only carry the taper and the twist (few triangles for deep clean grooves)
  function augerParts(T) { const nv = Math.max(C.GRID.nvMin, T.n * C.GRID.nvPerGroove), nu = C.GRID.nu, L = C.LEN, P = [], SH = [], idx = [];
    const f0 = (T.tip === 'needle' || T.tip === 'slim' || T.tip === 'spear') ? 0 : T.tipF, f1 = C.BODY_END + 0.01;
    for (let i = 0; i <= nu; i++) { const f = f0 + (f1 - f0) * (i / nu), gt = (f - T.tipF) / (C.BODY_END - T.tipF), rb = baseR(T, f), tw = TAU * T.turns * Math.max(0, gt);
      const dep = T.depth * sstep(-0.02, 0.10, gt) * (1 - sstep(0.93, 1.0, gt));
      for (let j = 0; j <= nv; j++) { const s = j / nv, th = s * TAU + tw, c = Math.cos(s * TAU * T.n), g = sstep(1 - T.width * 2, 1 - T.width * 1.35, c), r = rb * (1 - dep * g);
        P.push(Math.cos(th) * r, Math.sin(th) * r, f * L); const sh = 1 - C.GROOVE_SHADE * dep / (T.depth || 1) * g; SH.push(sh, sh, sh); } }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(SH, 3)); g.setIndex(idx); g.computeVertexNormals();
    const N = g.attributes.normal; for (let i = 0; i <= nu; i++) { const a = i * (nv + 1), b = a + nv; const x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
    return g; }
  // turn [geo, colour, pos, rotEuler, scale] parts into one non-indexed geometry with vertex colours
  function merge(items) { const P = [], Nn = [], Cc = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    for (const [g0, c, p, r, s] of items) { const g = g0.index ? g0.toNonIndexed() : g0; if (!g.attributes.normal) g.computeVertexNormals(); m.compose(v.set(...(p || [0, 0, 0])), q.setFromEuler(e.set(...(r || [0, 0, 0]))), s ? sc.set(...s) : sc.set(1, 1, 1)); g.applyMatrix4(m);
      const a = g.attributes.position, n = g.attributes.normal, vc = g.attributes.color; col.set(c).convertSRGBToLinear(); for (let i = 0; i < a.count; i++) { P.push(a.getX(i), a.getY(i), a.getZ(i)); Nn.push(n.getX(i), n.getY(i), n.getZ(i)); const k = vc ? vc.getX(i) : 1; Cc.push(col.r * k, col.g * k, col.b * k); } if (g !== g0) g.dispose(); g0.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.computeBoundingSphere(); return g; }
  const lathe = (pts, s) => new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), s).rotateX(Math.PI / 2); // lathe about +Z (y -> z)
  // the holder cap: a short closed cylinder over the body's end with a bevelled flat back, then the tier's accents
  function capParts(T) { const L = C.LEN, z0 = C.BODY_END * L - 0.01, z1 = L, R = C.CAP.r, b = C.CAP.back, out = [], k = T.capK, flare = k === 'flare';
    const prof = flare ? [[C.R0 * 0.9, z0 - 0.02], [R * 0.96, z0 + 0.03], [R * 1.02, z0 + 0.10], [R * 1.16, z1 - 0.03], [R * 1.12, z1 - b * 0.3], [R * 1.05, z1], [0.001, z1]]
      : [[C.R0 * 0.96, z0 - 0.015], [R * 0.97, z0], [R, z0 + 0.02], [R, z1 - b * 1.6], [R - b, z1], [0.001, z1]];
    out.push([lathe(prof, 32), T.cap]);
    if (T.back != null) out.push([lathe([[R * 0.78, z1 + 0.0015], [0.001, z1 + 0.0015]], 32), T.back]); // a darker back disc inside the rim (onyx: the sheet's black back with a brass ring)
    if (k !== 'flare' && k !== 'dark') out.push([lathe([[R * 1.005, z0 + 0.035], [R * 1.035, z0 + 0.045], [R * 1.035, z0 + 0.075], [R * 1.005, z0 + 0.085]], 32), new THREE.Color(T.cap).multiplyScalar(0.8).getHex()]); // a raised band
    const zc = (z0 + z1) / 2;
    if (k === 'rivets') for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; out.push([new THREE.SphereGeometry(0.016, 8, 6), T.accent, [Math.cos(a) * R, Math.sin(a) * R, zc + 0.04]]); }
    if (k === 'studs') for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; out.push([new THREE.ConeGeometry(0.02, 0.03, 4).rotateZ(-Math.PI / 2), T.accent, [Math.cos(a) * (R + 0.012), Math.sin(a) * (R + 0.012), zc + 0.03], [0, 0, a]]); }
    if (k === 'gear' || k === 'claw') { const nT = k === 'gear' ? 14 : 5; for (let i = 0; i < nT; i++) { const a = (i + 0.5) / nT * TAU;
        if (k === 'gear') out.push([new THREE.BoxGeometry(0.03, 0.04, z1 - z0 - 0.02), T.accent, [Math.cos(a) * (R + 0.012), Math.sin(a) * (R + 0.012), zc], [0, 0, a]]);
        else out.push([new THREE.BoxGeometry(0.05, 0.05, 0.075), T.cap, [Math.cos(a) * (R + 0.022), Math.sin(a) * (R + 0.022), z0 + 0.02], [0, 0, a]], [new THREE.BoxGeometry(0.03, 0.035, 0.05), T.accent, [Math.cos(a) * (R + 0.05), Math.sin(a) * (R + 0.05), z0 + 0.06], [0, 0, a]]); } }
        return out; }
  // tips that are not part of the body surface
  function tipParts(T) { const L = C.LEN, f0 = T.tipF * L, rs = C.R0 * 0.36, out = [];
    if (T.tip === 'star') { out.push([new THREE.ConeGeometry(rs * 1.05, f0 * 0.95, 4).rotateX(-Math.PI / 2), T.body, [0, 0, f0 * 0.48], [0, 0, Math.PI / 4]]);
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; out.push([new THREE.ConeGeometry(0.03, 0.15, 4).rotateZ(-Math.PI / 2), T.body, [Math.cos(a) * 0.1, Math.sin(a) * 0.1, f0 * 0.62], [0, 0, a], [1, 0.45, 1]]); } }
    if (T.tip === 'ruby') { const gem = new THREE.OctahedronGeometry(1, 0); out.push([gem, T.gem, [0, 0, f0 * 0.5], [0, 0, Math.PI / 4], [rs * 1.7, rs * 1.7, f0 * 0.72]]);
      out.push([lathe([[rs * 1.02, f0 - 0.01], [rs * 1.18, f0 + 0.015], [rs * 1.02, f0 + 0.04]], 16), T.cap]); }
    return out; }
  function crystalTip(T) { const f0 = T.tipF * C.LEN, rs = C.R0 * 0.36; const g = new THREE.ConeGeometry(rs * 1.05, f0 * 1.02, 6).rotateX(-Math.PI / 2); g.translate(0, 0, f0 * 0.49); return g; }
  function bandGeo(T) { const B = T.bands, parts = []; for (const f of B.at) { const r = baseR(T, f) * 1.012 + 0.002; parts.push(new THREE.CylinderGeometry(r, baseR(T, f - B.w / 2) * 1.012 + 0.002, B.w * C.LEN, 32, 1, true).rotateX(Math.PI / 2).translate(0, 0, f * C.LEN)); }
    const P = [], U = []; for (const g of parts) { const n = g.index ? g.toNonIndexed() : g, a = n.attributes.position, uv = n.attributes.uv; for (let i = 0; i < a.count; i++) { P.push(a.getX(i), a.getY(i), a.getZ(i)); U.push(uv.getX(i) * 3, uv.getY(i)); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g; }
  function canvasTex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; return t; }
  // a pseudo-rune: 2-4 short strokes in a small cell
  function glyph(x, rnd, s) { x.beginPath(); const n = 2 + Math.floor(rnd() * 3); for (let k = 0; k < n; k++) { const a = [rnd() - 0.5, rnd() - 0.5], b = [rnd() - 0.5, rnd() - 0.5]; x.moveTo(a[0] * s, a[1] * s * 1.3); if (rnd() < 0.35) x.arc(0, 0, s * 0.3, rnd() * TAU, rnd() * TAU + 2); else x.lineTo(b[0] * s, b[1] * s * 1.3); } x.stroke(); }
  function prng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function haloMat() { if (HALO) return HALO; const H = C.HALO, N = H.tex, ri = H.rIn / H.rOut;
    const tex = canvasTex(N, N, (x, w) => { const c = w / 2, R = w / 2 * 0.985, rnd = prng(7); x.translate(c, c);
      const band = (r0, r1, a) => { const g = x.createRadialGradient(0, 0, r0 * R, 0, 0, r1 * R); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r1 * R, 0, TAU); x.arc(0, 0, r0 * R, 0, TAU, true); x.fill(); };
      band(ri - 0.1, 1.04, 0.3); // soft mist across the whole band
      for (let i = 0; i < 70; i++) { const a = rnd() * TAU, r = (ri + (1 - ri) * rnd()) * R, s = 6 + rnd() * 18; const g = x.createRadialGradient(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(a) * r, Math.sin(a) * r, s); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(Math.cos(a) * r - s, Math.sin(a) * r - s, s * 2, s * 2); }
      x.strokeStyle = 'rgba(255,255,255,0.95)'; x.shadowColor = 'rgba(255,255,255,0.9)'; x.shadowBlur = 6; x.lineCap = 'round';
      for (const [rr, lw] of [[ri + 0.03, 3.0], [0.965, 3.4], [ri + 0.12, 1.4], [0.88, 1.4]]) { x.lineWidth = lw; x.beginPath(); x.arc(0, 0, rr * R, 0, TAU); x.stroke(); }
      const rr = (ri + 0.12 + 0.88) / 2 * R, n = 26; x.lineWidth = 2.8; for (let i = 0; i < n; i++) { const a = i / n * TAU; x.save(); x.rotate(a); x.translate(rr, 0); x.rotate(Math.PI / 2); glyph(x, rnd, (0.88 - ri - 0.12) * R * 0.62); x.restore(); }
      for (let i = 0; i < 120; i++) { const a = rnd() * TAU, r = (ri - 0.04 + (1.06 - ri) * rnd()) * R; x.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.6})`; x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, 0.8 + rnd() * 1.6, 0, TAU); x.fill(); } });
    tex.generateMipmaps = true;
    HALO = new THREE.MeshBasicMaterial({ map: tex, color: H.col, transparent: true, opacity: H.opacity, blending: H.additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
    HALO.userData.base = H.opacity; return HALO; }
  function haloGeo() { const H = C.HALO; return CACHE._halo || (CACHE._halo = new THREE.RingGeometry(H.rIn * 0.8, H.rOut * 1.0, 64, 1)); }
  function inkMat() { return INK || (INK = new THREE.ShaderMaterial({ uniforms: { uW: { value: C.INK.w }, uC: { value: new THREE.Color(C.INK.col) } }, side: THREE.BackSide,
    vertexShader: 'uniform float uW; void main(){ vec3 p = position + normalize(normal) * uW; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'uniform vec3 uC; void main(){ gl_FragColor = vec4(uC, 1.0); }' })); }
  function bandMat() { return BANDM || (BANDM = (() => { const rnd = prng(11), tex = canvasTex(256, 64, (x, w, h) => { x.fillStyle = 'rgba(40,10,90,0.55)'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineWidth = 3; x.lineCap = 'round'; x.shadowColor = '#fff'; x.shadowBlur = 5;
      for (const y of [5, h - 5]) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); } for (let i = 0; i < 6; i++) { x.save(); x.translate((i + 0.5) / 6 * w, h / 2); glyph(x, rnd, h * 0.62); x.restore(); } });
    tex.wrapS = THREE.RepeatWrapping; return new THREE.MeshBasicMaterial({ map: tex, color: C.TIERS.rune.bands.col, transparent: true, side: THREE.FrontSide, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }); })()); }
  // one shared set per tier: { geo, mat, ink, glass?, bands? }
  function tierSet(key) { if (CACHE[key]) return CACHE[key]; const T = C.TIERS[key] || C.TIERS.bronze, items = [];
    const body = augerParts(T); let glassGeo = null;
    if (T.glass) { glassGeo = body; const tip = crystalTip(T); const m2 = merge([[glassGeo, T.body], [tip, T.body]]); glassGeo = m2; } else items.push([body, T.body]);
    for (const p of capParts(T)) items.push(p); for (const p of tipParts(T)) items.push(p);
    const set = { key, T, geo: merge(items), mat: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: T.shine, specular: T.spec, toneMapped: false }) };
    if (glassGeo) set.glass = { geo: glassGeo, mat: new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: T.glass.opacity, emissive: T.glass.emissive, shininess: T.shine, specular: T.spec, depthWrite: false, toneMapped: false }) };
    if (T.bands) set.bands = { geo: bandGeo(T), mat: bandMat() };
    return (CACHE[key] = set); }
  function sparkMat() { return SPARKM || (SPARKM = new THREE.PointsMaterial({ vertexColors: true, size: C.SPARK.size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    map: canvasTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }) })); }
  // the bit (spins) inside the tilt node; null key = no bit (the halo still hovers, dim)
  function fillBit(u, key) { const B = u.bit; for (const c of [...B.children]) B.remove(c); u.key = key || null; if (!key) return;
    const S = tierSet(key), m = new THREE.Mesh(S.geo, S.mat); m.castShadow = true; m.name = 'drillV7Bit'; B.add(m); const ink = new THREE.Mesh(S.geo, inkMat()); B.add(ink);
    if (S.glass) { const gm = new THREE.Mesh(S.glass.geo, S.glass.mat); gm.renderOrder = 2; B.add(gm); B.add(new THREE.Mesh(S.glass.geo, inkMat())); }
    if (S.bands) { const bm = new THREE.Mesh(S.bands.geo, S.bands.mat); bm.renderOrder = 3; B.add(bm); }
    u.bitCol.setHex(S.T.spark); }
  /* build a field drill: the group's origin is where the axis meets the ground; yaw turns the bit's back away from the ore (+Z local = back) */
  function build(key, ore, o = {}) { const g = new THREE.Group(); g.name = 'fieldDrillV7'; const tilt = new THREE.Group(); tilt.name = 'tilt'; g.add(tilt);
    const pitch = (o.pitchDeg != null ? o.pitchDeg : C.PITCH_DEG) * DEG; tilt.rotation.x = -pitch; // raise the +Z (back) end up out of the ground
    const bit = new THREE.Group(); bit.name = 'bit'; bit.position.z = -C.BURY; tilt.add(bit);
    const halo = new THREE.Mesh(haloGeo(), haloMat()); halo.name = 'halo'; halo.renderOrder = 4; halo.position.z = C.HALO.z * C.LEN - C.BURY; tilt.add(halo);
    const S = C.SPARK, N = S.N, pg = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), col = new Float32Array(N * 3); for (let i = 0; i < N; i++) pos[i * 3 + 1] = -99;
    pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3)); pg.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 3);
    const sp = new THREE.Points(pg, sparkMat()); sp.name = 'sparks'; g.add(sp);
    const u = g.userData; Object.assign(u, { v7: true, tilt, bit, halo, sp, pos, col, vel: new Float32Array(N * 3), life: new Float32Array(N), rnd: prng(13 + (o.seed || 0)), spin: 0, t: (o.seed || 0) * 0.7, acc: 0,
      oreCol: new THREE.Color(ore && typeof ore === 'number' ? ore : 0xff8a4a), bitCol: new THREE.Color(0xffb35c), pitch, yaw: o.yaw || 0 });
    g.rotation.y = o.yaw || 0; fillBit(u, key); return g; }
  function setTier(g, key) { const u = g && g.userData; if (!u || !u.v7) return; if ((key || null) !== u.key) fillBit(u, key); }
  function setOre(g, hexCol) { const u = g && g.userData; if (u && u.v7) u.oreCol.setHex(hexCol); }
  // per frame: bit spin, halo spin / pulse / bob, sparks at the ground entry. No allocations.
  function tick(g, dt, on) { const u = g && g.userData; if (!u || !u.v7) return; const S = C.SPARK, H = C.HALO; u.t += dt;
    const want = on && u.key ? C.SPIN_RPS * TAU : 0; u.spin += (want - u.spin) * (1 - Math.exp(-dt * C.SPIN_EASE)); u.bit.rotation.z -= u.spin * dt;
    u.halo.rotation.z += H.spin * dt * (u.key ? 1 : 0.4); u.halo.position.z = H.z * C.LEN - C.BURY + Math.sin(u.t * 1.3) * H.bob;
    const k = u.spin / (C.SPIN_RPS * TAU), P = u.pos, Vv = u.vel, L = u.life, Cc = u.col, r = u.rnd, cp = Math.cos(u.pitch), spt = Math.sin(u.pitch); let live = false;
    for (let i = 0; i < S.N; i++) { const i3 = i * 3;
      if (L[i] <= 0 && k > 0.05 && r() < k * dt * S.rate) { P[i3] = (r() - 0.5) * 0.08; P[i3 + 1] = 0.02; P[i3 + 2] = (r() - 0.5) * 0.08; const th = r() * TAU, s2 = S.speed[0] + r() * (S.speed[1] - S.speed[0]);
        Vv[i3] = Math.cos(th) * s2; Vv[i3 + 1] = S.up[0] + r() * (S.up[1] - S.up[0]); Vv[i3 + 2] = Math.sin(th) * s2 * 0.6 + cp * 0.9; L[i] = S.life[0] + r() * (S.life[1] - S.life[0]);
        const cr = r() < 0.25 ? u.bitCol : u.oreCol; Cc[i3] = cr.r; Cc[i3 + 1] = cr.g; Cc[i3 + 2] = cr.b; }
      if (L[i] > 0) { live = true; L[i] -= dt; Vv[i3 + 1] -= S.g * dt; P[i3] += Vv[i3] * dt; P[i3 + 1] += Vv[i3 + 1] * dt; P[i3 + 2] += Vv[i3 + 2] * dt; if (L[i] <= 0 || P[i3 + 1] < -0.05) { L[i] = 0; P[i3 + 1] = -99; } } }
    u.sp.visible = live; if (live || u.wasLive) { u.sp.geometry.attributes.position.needsUpdate = true; u.sp.geometry.attributes.color.needsUpdate = true; } u.wasLive = live; void spt; }
  // shared halo pulse (one material for every drill): call once per frame
  function tickShared(t) { if (HALO) HALO.opacity = HALO.userData.base * (1 - C.HALO.pulse * 0.5 + C.HALO.pulse * 0.5 * Math.sin(t * TAU * C.HALO.pulseHz)); }
  // world (map) tip / back positions for a drill at ground point gx, gz (map units), yaw, scale (map units per metre)
  function axisPoints(gx, gy, gz, yaw, sc, pitchDeg) { const p = (pitchDeg != null ? pitchDeg : C.PITCH_DEG) * DEG, cp = Math.cos(p), sp = Math.sin(p), sy = Math.sin(yaw), cy = Math.cos(yaw);
    const at = (z) => ({ x: gx + sy * cp * z * sc, y: gy + sp * z * sc, z: gz + cy * cp * z * sc }); return { tip: at(-C.BURY), back: at(C.LEN - C.BURY), halo: at(C.HALO.z * C.LEN - C.BURY) }; }
  function stats(g) { let meshes = 0, tris = 0; g.traverse((o) => { if (!o.isMesh && !o.isPoints) return; meshes++; if (o.isMesh) { const q = o.geometry; tris += (q.index ? q.index.count : q.attributes.position.count) / 3; } }); return { meshes, tris: Math.round(tris) }; }
  return { CFG: C, build, setTier, setOre, tick, tickShared, axisPoints, stats, tierSet, TIERS: Object.keys(C.TIERS) };
})();

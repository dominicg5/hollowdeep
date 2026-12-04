/* ---------- (Dominic 4 Dec 2026, for the Fly Fishing development: "a light mist/fog/cloud across the mid section of the hollow crevice to leave some things up to
   imagination") the Hollow's mist. A few big, soft, slowly drifting cloud sheets stacked across the MIDDLE depth of the Hollow pit: the rim and the upper wall stay clear, the
   mist gathers across the middle, and below it the deep Lumen glow is only guessed at through gaps. Look only: no collision, no gameplay, nothing to tap, and it never
   touches the ground she walks on (every sheet hangs inside the pit, well below the rim - CFG.MIN_BELOW_RIM_M keeps it so).
   Cost: CFG.LAYERS.length flat discs (72 x 9 verts each) sharing ONE 256x256 tileable noise texture and one tiny shader (2 texture reads per pixel). No lights, no
   volumetrics, no per-frame geometry work (one uniform update per sheet); off when the camera is far from the Hollow. All the numbers are in CREVICE_MIST_CFG below.
   Public API: CreviceMist.tick({ scene, camera, sky, night, meshH, hollowR }) once per frame from M3.render; .setEnabled(bool); .info(). ---------- */
const CREVICE_MIST_CFG = {
  ON: true,
  PIT_TOP: 1800,        // world height of the rim / plateau (CITY.summitH)
  PIT_DEPTH: 3800,      // rim to floor, world units (map3d PIT)
  M: 6.35,              // world units per metre
  // The sheets. d: depth below the rim as a fraction of the pit (0 rim .. 1 floor). op: peak opacity of that sheet. cell: noise cell size, world units (bigger = broader
  // puffs). sp: drift speed, world units / s (1 m/s = 6.35). dir: drift heading (rad). cov: noise thresholds - below the first the sheet is clear (the gaps), above the second it is full (smoothstep between), lower = hazier (so the deeper sheets close up into haze). sag: how far this sheet's surface wanders up / down, world units. warm: 0 = the live sky/fog colour, 1 = Lumen-warmed fog (the deeper sheets pick up the Hollow's glow).
  // Together: a puffier mid-pit band from d 0.22 (raised a little toward the mid-section, still well under the 25 m rim safety) closing up to haze by d 0.82, about 2280 wu (360 m) in a 3800 wu pit.
  LAYERS: [
    { d: 0.22, op: 0.26, cell: 3800, sp: 12, dir: 0.4, sag: 170, warm: 0.05, cov: [0.28, 0.80] },
    { d: 0.30, op: 0.34, cell: 3300, sp: 16, dir: 3.5, sag: 200, warm: 0.15, cov: [0.26, 0.76] },
    { d: 0.38, op: 0.42, cell: 3600, sp: 11, dir: 1.1, sag: 230, warm: 0.28, cov: [0.24, 0.72] },
    { d: 0.46, op: 0.48, cell: 3100, sp: 18, dir: 4.4, sag: 210, warm: 0.42, cov: [0.20, 0.68] },
    { d: 0.54, op: 0.52, cell: 4000, sp: 9, dir: 2.2, sag: 190, warm: 0.58, cov: [0.16, 0.64] },
    { d: 0.63, op: 0.52, cell: 3500, sp: 14, dir: 5.3, sag: 200, warm: 0.72, cov: [0.12, 0.60] },
    { d: 0.73, op: 0.50, cell: 4300, sp: 8, dir: 0.9, sag: 170, warm: 0.88, cov: [0.08, 0.54] },
    { d: 0.82, op: 0.46, cell: 4600, sp: 6, dir: 2.7, sag: 150, warm: 1.00, cov: [0.05, 0.48] }
  ],
  EDGE: [0.75, 1.0],    // radial fade (0 centre .. 1 pit wall): the sheet thins out before it meets the wall, so no hard line cuts across the rock
  EDGE_IN: 1.02,        // the disc reaches this far past the wall radius (tucked into the rock)
  NEAR_FADE_M: [40, 120], // fade out near the camera so the lens never clouds over (metres)
  COL_PALE: [0.75, 0.84, 0.91], COL_WARM: [0.98, 0.84, 0.64], // fallback = the day fog/sky (0xbfd5e8) -> Lumen-warmed fog
  NIGHT_DIM: 0.55,      // how much night darkens it
  SKY_MIX: 0.85,        // blend of the live sky / fog colour into the pale tint (the Hollow's own fog)
  SKY_MIX_WARM: 0.40,   // even the warm (deeper) sheets keep a share of the live sky / fog colour
  FINE: 0.14,           // share of the finer second noise read: lower = broader, puffier clouds (was 0.32, which read as thin smoke)
  FINE_SCALE: 1.55,     // how much finer the second read is (was 2.3)
  CONTRAST: 1.15,       // noise contrast around 0.5: lower = softer puff edges (was 1.5)
  SHOW_R: 12000,        // only drawn while the camera is within this of the Hollow centre (world units)
  MIN_BELOW_RIM_M: 25,  // safety: no sheet nearer the rim than this (metres), so the walkable lip, ladders and Wren are never inside it
  MOBILE_STEP: 2,       // on the mobile quality tier only every Nth sheet is drawn, the drawn ones a bit denser (OP x MOBILE_OP), so the look holds at half the fill cost
  MOBILE_OP: 1.35,
  NA: 72, NR: 9, NOISE: 256, RENDER_ORDER: 3, T0: 0 // T0: clock offset, seconds (tests pin the drift phase for stills)
};
const CreviceMist = (() => {
  const C = CREVICE_MIST_CFG, TAU = Math.PI * 2;
  let grp = null, TEX = null, built = false, on = C.ON, sheets = [];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  // a tileable, soft cloud noise: 4 octaves of periodic value noise, cubic-smoothed, in the red channel
  function noiseTex() { if (TEX) return TEX; const N = C.NOISE, data = new Uint8Array(N * N * 4); let s = 90210; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const oct = [[3, 0.55], [6, 0.28], [12, 0.12], [24, 0.05]].map(([g, a]) => { const L = new Float32Array(g * g); for (let i = 0; i < L.length; i++) L[i] = rnd(); return { g, a, L }; });
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (const o of oct) { const fx = (x / N) * o.g, fy = (y / N) * o.g, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, u = tx * tx * (3 - 2 * tx), w = ty * ty * (3 - 2 * ty), g = o.g, a = o.L[(y0 % g) * g + (x0 % g)], b = o.L[(y0 % g) * g + ((x0 + 1) % g)], c = o.L[((y0 + 1) % g) * g + (x0 % g)], d = o.L[((y0 + 1) % g) * g + ((x0 + 1) % g)]; v += o.a * (a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w); }
      const q = clamp((v - 0.5) * C.CONTRAST + 0.5, 0, 1) * 255, i = (y * N + x) * 4; data[i] = data[i + 1] = data[i + 2] = q; data[i + 3] = 255; }
    TEX = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); TEX.wrapS = TEX.wrapT = THREE.RepeatWrapping; TEX.minFilter = THREE.LinearMipmapLinearFilter; TEX.magFilter = THREE.LinearFilter; TEX.generateMipmaps = true; TEX.needsUpdate = true; return TEX; }
  const VS = `varying vec2 vXZ; varying float vRad; varying float vView; attribute float aRad;
    void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vXZ = wp.xz; vRad = aRad; vec4 mv = viewMatrix * wp; vView = -mv.z; gl_Position = projectionMatrix * mv; }`;
  const FS = `uniform sampler2D tN; uniform float uT; uniform float uCell; uniform vec2 uDrift; uniform float uOp; uniform vec3 uCol; uniform vec2 uCov; uniform vec2 uEdge; uniform vec2 uNear; uniform float uSeed; uniform float uFine; uniform float uFineSc;
    varying vec2 vXZ; varying float vRad; varying float vView;
    void main() {
      vec2 p = vXZ / uCell + uDrift * uT / uCell;
      float n1 = texture2D(tN, p + uSeed).r, n2 = texture2D(tN, p * uFineSc - uDrift * uT * 0.6 / uCell + vec2(0.37, 0.71) + uSeed).r;
      float n = n1 * (1.0 - uFine) + n2 * uFine;
      float a = smoothstep(uCov.x, uCov.y, n) * uOp * (1.0 - smoothstep(uEdge.x, uEdge.y, vRad)) * smoothstep(uNear.x, uNear.y, vView);
      if (a < 0.003) discard;
      gl_FragColor = vec4(uCol * (0.9 + 0.2 * n), a);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`;
  function wallR(meshH, hollowR, phi, y) { let lo = Math.max(50, hollowR(phi) - 3000), hi = hollowR(phi) + 300; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (meshH(Math.cos(phi) * m, Math.sin(phi) * m) > y) hi = m; else lo = m; } return (lo + hi) / 2; }
  function build(scene, meshH, hollowR) {
    built = true; grp = new THREE.Group(); grp.name = 'creviceMist'; const NA = C.NA, NR = C.NR, minY = C.PIT_TOP - C.MIN_BELOW_RIM_M * C.M;
    C.LAYERS.forEach((L, li) => {
      const y0 = Math.min(C.PIT_TOP - L.d * C.PIT_DEPTH, minY - L.sag), pos = new Float32Array((NA * NR + 1) * 3), rad = new Float32Array(NA * NR + 1), idx = [];
      pos[0] = 0; pos[1] = y0; pos[2] = 0; rad[0] = 0;
      for (let a = 0; a < NA; a++) { const phi = (a / NA) * TAU, R = wallR(meshH, hollowR, phi, y0) * C.EDGE_IN;
        for (let r = 1; r <= NR; r++) { const f = r / NR, rr = R * f, x = Math.cos(phi) * rr, z = Math.sin(phi) * rr, k = 1 + a * NR + (r - 1); // sag: a slow static swell so stacked sheets never read as flat plates
          pos[k * 3] = x; pos[k * 3 + 1] = y0 + L.sag * (Math.sin(x / 1900 + li * 1.7) * Math.cos(z / 1500 - li) * 0.5 + 0.1 * Math.sin(x / 520 + z / 610 + li)); pos[k * 3 + 2] = z; rad[k] = f; } }
      for (let a = 0; a < NA; a++) { const b = (a + 1) % NA; idx.push(0, 1 + a * NR, 1 + b * NR); for (let r = 1; r < NR; r++) { const p0 = 1 + a * NR + r - 1, p1 = 1 + b * NR + r - 1, p2 = p0 + 1, p3 = p1 + 1; idx.push(p0, p2, p1, p1, p2, p3); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aRad', new THREE.BufferAttribute(rad, 1)); g.setIndex(idx); g.computeBoundingSphere();
      const m = new THREE.ShaderMaterial({ uniforms: { tN: { value: noiseTex() }, uT: { value: 0 }, uCell: { value: L.cell }, uDrift: { value: new THREE.Vector2(Math.cos(L.dir) * L.sp, Math.sin(L.dir) * L.sp) }, uOp: { value: L.op }, uCol: { value: new THREE.Color(1, 1, 1) }, uCov: { value: new THREE.Vector2(L.cov[0], L.cov[1]) }, uEdge: { value: new THREE.Vector2(C.EDGE[0], C.EDGE[1]) }, uNear: { value: new THREE.Vector2(C.NEAR_FADE_M[0] * C.M, C.NEAR_FADE_M[1] * C.M) }, uSeed: { value: li * 0.173 }, uFine: { value: C.FINE }, uFineSc: { value: C.FINE_SCALE } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
      const mesh = new THREE.Mesh(g, m); mesh.name = 'creviceMist' + li; mesh.renderOrder = C.RENDER_ORDER; mesh.frustumCulled = true; mesh.matrixAutoUpdate = false; grp.add(mesh); sheets.push({ mesh, m, L, y: y0 }); });
    grp.visible = false; scene.add(grp); }
  const tc = { pale: null, warm: null };
  function tick(o) {
    if (!on || !o || !o.scene || !o.meshH) { if (grp) grp.visible = false; return; }
    if (!built) { if (typeof THREE === 'undefined') return; try { build(o.scene, o.meshH, o.hollowR); tc.pale = new THREE.Color(); tc.warm = new THREE.Color(); } catch (e) { built = true; grp = null; console.warn('CreviceMist: build failed', e); return; } }
    if (!grp) return; const cp = o.camera.position, near = Math.hypot(cp.x, cp.z) < C.SHOW_R; grp.visible = near; if (!near) return;
    const T = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000 + (C.T0 || 0), mob = typeof QUALITY !== 'undefined' && QUALITY.name === 'mobile' && C.MOBILE_STEP > 1, night = o.night || 0, dim = 1 - C.NIGHT_DIM * night;
    sheets.forEach((s, i) => { const u = s.m.uniforms, show = !mob || i % C.MOBILE_STEP === 0; s.mesh.visible = show; if (!show) return; u.uT.value = T; u.uOp.value = s.L.op * (mob ? C.MOBILE_OP : 1);
      tc.pale.setRGB(C.COL_PALE[0], C.COL_PALE[1], C.COL_PALE[2]); if (o.sky) tc.pale.lerp(o.sky, C.SKY_MIX); tc.warm.setRGB(C.COL_WARM[0], C.COL_WARM[1], C.COL_WARM[2]); if (o.sky) tc.warm.lerp(o.sky, C.SKY_MIX_WARM);
      u.uCol.value.copy(tc.pale).lerp(tc.warm, s.L.warm).multiplyScalar(dim); }); }
  return { tick, setEnabled: (b) => { on = !!b; if (grp) grp.visible = on && grp.visible; }, get enabled() { return on; }, cfg: C, info: () => ({ built, on, sheets: sheets.length, visible: !!(grp && grp.visible), ys: sheets.map((s) => Math.round(s.y)) }), get group() { return grp; } };
})();

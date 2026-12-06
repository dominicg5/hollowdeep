/* ---------- (Dominic 4 Dec 2026, for the Fly Fishing development; t984u: "actual clouds that are higher and lower and making it so you can't see the bottom. I want fictional
   wavy clouds that makes it feel like an ocean of white clouds that these fish are living in") the Hollow's cloud ocean. Stylised, not fog: five rolling cloud surfaces inside the
   Hollow pit, each a displaced mesh with billowy (cauliflower) tops, soft shaded undersides and a slow drifting swell:
     SEA    one dense, opaque surface across the whole pit, wall to wall (its edge tucks down into the rock), so the bottom of the Hollow can never be seen,
     SWELL  big separate white banks that rise out of it, partly covering it,
     TUFTS  smaller, higher puffs scattered above - the upper-mid pit.
   Look only: no collision, nothing to tap. Every cloud top stays CFG.MIN_BELOW_RIM_M under the rim, so the walkable lip, ladders and Wren are never in it.
   For the fishing sites: CreviceMist.band() gives the cloud ocean's heights (sea level, swell and tuft tops, the rim) and CreviceMist.surfaceY(x, z) the live height of the
   sea at a point, so fish can swim among the cloud tops. Cost: 3 meshes of about 9k triangles sharing ONE 256px noise texture and one shader (the sea is opaque, the other two
   are cut-out), no lights, no volumetrics, no per-frame CPU geometry work; off when the camera is far from the Hollow. All numbers are in CREVICE_MIST_CFG below.
   Public API: CreviceMist.tick({ scene, camera, sky, night, meshH, hollowR, sunDir, sunCol }) once per frame from M3.render; .setEnabled(bool); .info(); .band(); .surfaceY(x, z). ---------- */
const CREVICE_MIST_CFG = {
  ON: true,
  PIT_TOP: 1800,        // world height of the rim / plateau (CITY.summitH)
  PIT_DEPTH: 3800,      // rim to floor, world units (map3d PIT)
  M: 6.35,              // world units per metre
  // The cloud surfaces, lowest first. kind: 'sea' = opaque, wall to wall; 'bank' = cut-out clouds that rise out of the plane. d: base height as a fraction of the pit depth below the
  // rim (0 rim .. 1 floor). amp: how high the billows stand (world units); sea tops sit around d-height + amp * 0.65. cell: size of the billows, world units. gain: billow contrast.
  // sp / dir: drift speed (world units / s; 1 m/s = 6.35) and heading (rad). swell: height of the slow rolling waves (world units), swellLen: their wavelength, swellSp: their speed
  // (world units / s). cov: (banks) coverage thresholds on a broad noise - below the first no cloud, above the second full cloud. covCell: size of the banks. skirt: (sea) how far the edge
  // dips into the rock. edge: radial fade start for banks (0 centre .. 1 wall). op: opacity of a bank. 
  LAYERS: [
    { id: 'sea',   kind: 'sea',  d: 0.337, amp: 300, cell: 2700, gain: 1.6, sp: 9,  dir: 0.5, swell: 80, swellLen: 3300, swellSp: 70, skirt: 420, seed: 0.0 },
    { id: 'low',   kind: 'bank', d: 0.290, amp: 360, cell: 2400, gain: 1.6, sp: 11, dir: 2.4, swell: 60, swellLen: 2900, swellSp: 50, cov: [0.34, 0.64], covCell: 3800, edge: 0.78, op: 1.0, seed: 0.13, na: 120, nr: 28 },
    { id: 'swell', kind: 'bank', d: 0.237, amp: 380, cell: 2200, gain: 1.6, sp: 13, dir: 3.6, swell: 60, swellLen: 2600, swellSp: 55, cov: [0.38, 0.68], covCell: 4200, edge: 0.78, op: 1.0, seed: 0.31, na: 120, nr: 28 },
    { id: 'tufts', kind: 'bank', d: 0.200, amp: 300, cell: 1500, gain: 1.6, sp: 17, dir: 1.2, swell: 50, swellLen: 2100, swellSp: 45, cov: [0.44, 0.72], covCell: 3000, edge: 0.74, op: 1.0, seed: 0.67, na: 120, nr: 28 },
    { id: 'crown', kind: 'bank', d: 0.163, amp: 240, cell: 1300, gain: 1.6, sp: 19, dir: 5.2, swell: 40, swellLen: 1900, swellSp: 40, cov: [0.50, 0.78], covCell: 2600, edge: 0.72, op: 1.0, seed: 0.89, na: 112, nr: 26 }
  ],
  // The Heartwood (the Lumen Tree) stands on the inner wall with its trunk base at y 1150: clouds never rise above KEEP.Y near it, and the upper banks fade out around it, so
  // the trunk, its roots and its mound are never buried. R0: full keep-out radius from the trunk axis, R1: where clouds are back to full height (world units). Off when no tree.
  KEEP: { ON: true, Y: 1040, R0: 1500, R1: 3300 },


  NOISE_CONTRAST: 1.7,  // contrast of the cloud noise texture
  EDGE_IN: 1.04,        // the cloud surfaces reach this far past the wall radius at their base height (tucked into the rock)
  NEAR_FADE_M: [40, 120], // banks fade out near the camera so the lens never clouds over (metres)
  COL_LIT: [1.0, 0.99, 0.96],       // sunlit tops (times the live sun colour)
  COL_SHADE: [0.46, 0.57, 0.80],  // shaded sides and undersides (blended toward the live sky / fog colour)
  COL_WARM: [1.0, 0.80, 0.56],    // the Hollow's Lumen glow, in the deep creases between billows
  BRIGHT: 1.0,          // overall brightness (the renderer tone-maps, so whites need a little push)
  SKY_MIX: 0.30,        // blend of the live sky / fog colour into the shade colour
  WARM_AMT: 0.22,       // how much Lumen warmth shows in the creases
  NIGHT_DIM: 0.62,      // how much night darkens it
  SHOW_R: 12000,        // only drawn while the camera is within this of the Hollow centre (world units)
  MIN_BELOW_RIM_M: 25,  // safety: no cloud top nearer the rim than this (metres), so the walkable lip, ladders and Wren are never inside it
  BANK_SOLID: 0.15,     // (sky fish) a bank counts as cloud top where its coverage is over this (it starts to show at about 0.1)
  NA: 144, NR: 34, NOISE: 256, RENDER_ORDER: 3, T0: 0 // T0: clock offset, seconds (tests pin the drift phase for stills)
};
const CreviceMist = (() => {
  const C = CREVICE_MIST_CFG, TAU = Math.PI * 2;
  let grp = null, TEX = null, TDATA = null, built = false, on = C.ON, sheets = [];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000 + (C.T0 || 0);
  // a tileable cloud noise: 3 octaves of periodic value noise, cubic-smoothed, in the red channel (kept on the CPU too, so surfaceY() can read the same clouds the GPU draws)
  function noiseTex() { if (TEX) return TEX; const N = C.NOISE, data = new Uint8Array(N * N * 4); let s = 90210; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const oct = [[4, 0.56], [8, 0.30], [16, 0.14]].map(([g, a]) => { const L = new Float32Array(g * g); for (let i = 0; i < L.length; i++) L[i] = rnd(); return { g, a, L }; });
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (const o of oct) { const fx = (x / N) * o.g, fy = (y / N) * o.g, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, u = tx * tx * (3 - 2 * tx), w = ty * ty * (3 - 2 * ty), g = o.g, a = o.L[(y0 % g) * g + (x0 % g)], b = o.L[(y0 % g) * g + ((x0 + 1) % g)], c = o.L[((y0 + 1) % g) * g + (x0 % g)], d = o.L[((y0 + 1) % g) * g + ((x0 + 1) % g)]; v += o.a * (a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w); }
      const q = clamp((v - 0.5) * C.NOISE_CONTRAST + 0.5, 0, 1) * 255, i = (y * N + x) * 4; data[i] = data[i + 1] = data[i + 2] = q; data[i + 3] = 255; }
    TDATA = data; TEX = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); TEX.wrapS = TEX.wrapT = THREE.RepeatWrapping; TEX.minFilter = THREE.LinearFilter; TEX.magFilter = THREE.LinearFilter; TEX.generateMipmaps = false; TEX.needsUpdate = true; return TEX; }
  // ---- the cloud height field, in GLSL (vertex shader: the shape; fragment shader: edges and fine crease) and mirrored in JS below ----
  const FIELD = `uniform sampler2D tN; uniform float uT, uCell, uCovCell, uSea, uAmp, uY0, uGain, uSkirt, uSeed, uEdge, uSwellSp; uniform vec2 uDrift, uCov, uSwell; uniform vec2 uSwellDir; uniform vec4 uKeep; uniform float uKeepY;
    float sab(float v) { return sqrt(v * v + 0.018); }
    vec2 fld(vec2 p) { vec2 q = p / uCell + uDrift * uT / uCell;
      float a = texture2D(tN, q + uSeed).r, b = texture2D(tN, q * 2.3 + vec2(0.37, 0.71) + uSeed - uDrift * uT * 0.5 / uCell).r, c = texture2D(tN, q * 5.3 + vec2(0.11, 0.53) + uSeed + uDrift * uT * 0.8 / uCell).r;
      float H = clamp((0.52 * sab(2.0 * a - 1.0) + 0.28 * sab(2.0 * b - 1.0) + 0.20 * sab(2.0 * c - 1.0) - 0.12) * uGain, 0.0, 1.0);
      float m = 1.0; if (uSea < 0.5) m = smoothstep(uCov.x, uCov.y, texture2D(tN, p / uCovCell + uDrift * uT * 0.45 / uCovCell + uSeed * 3.0).r);
      return vec2(H, m); }
    float wave(vec2 p) { vec2 d = uSwellDir; vec2 e = vec2(-d.y, d.x); float k = 6.2831853 / uSwell.y;
      return uSwell.x * (sin(dot(p, d) * k + uT * uSwellSp) + 0.5 * sin(dot(p, e) * k * 1.7 - uT * uSwellSp * 0.7)); }
    float keepK(vec2 p) { return uKeep.w > 0.5 ? smoothstep(uKeep.z, uKeep.w, length(p - uKeep.xy)) : 1.0; }
    float disp(vec2 p, float f, out vec2 hm) { hm = fld(p); float tp = 1.0 - smoothstep(0.80, 1.0, f); float y;
      if (uSea > 0.5) y = uY0 + uAmp * (hm.x - 0.35) * tp + wave(p) * tp - uSkirt * smoothstep(0.86, 1.0, f);
      else y = uY0 + uAmp * pow(hm.y, 0.65) * (0.35 + 0.65 * hm.x) * tp + wave(p) * 0.5 * hm.y;
      if (y > uKeepY) y = uKeepY + (y - uKeepY) * keepK(p);
      return y; }`;
  const VS = `varying vec2 vXZ; varying float vRad; varying float vView; varying float vH; varying float vM; varying vec3 vN; attribute float aRad;
    ${FIELD}
    void main() { vec2 p = position.xz, hm; float y = disp(p, aRad, hm); float e = 70.0; vec2 h1, h2;
      float yx = disp(p + vec2(e, 0.0), aRad, h1), yz = disp(p + vec2(0.0, e), aRad, h2);
      vN = normalize(vec3((y - yx) * 8.0, e, (y - yz) * 8.0)); vH = hm.x; vM = hm.y; vXZ = p; vRad = aRad;
      vec4 wp = modelMatrix * vec4(p.x, y, p.y, 1.0); vec4 mv = viewMatrix * wp; vView = -mv.z; gl_Position = projectionMatrix * mv; }`;
  const FS = `varying vec2 vXZ; varying float vRad; varying float vView; varying float vH; varying float vM; varying vec3 vN; uniform float uOp; uniform vec3 uSun, uLit, uShade, uWarm, uTint; uniform vec2 uNear; uniform float uWarmAmt, uBright;
    ${FIELD}
    void main() {
      float fine = texture2D(tN, vXZ / (uCell * 0.23) + uDrift * uT / (uCell * 0.23) + uSeed * 7.0).r;
      float a = 1.0;
      if (uSea < 0.5) { a = smoothstep(0.0, 0.34, vM + (fine - 0.5) * 0.40) * uOp * (1.0 - smoothstep(uEdge, 1.0, vRad)) * smoothstep(uNear.x, uNear.y, vView) * (uY0 > uKeepY ? smoothstep(0.0, 0.6, keepK(vXZ)) : 1.0); if (a < 0.02) discard; }
      vec3 N = normalize(vN + vec3((fine - 0.5) * 0.35, 0.0, (fine - 0.5) * 0.25));
      float ndl = dot(N, normalize(uSun)), lit = smoothstep(0.46, 0.86, ndl * 0.5 + 0.5);
      float ao = smoothstep(0.10, 0.75, vH + (fine - 0.5) * 0.25);
      vec3 col = mix(uShade, uLit, lit) * mix(0.34, 1.0, ao);
      col += uWarm * (1.0 - ao) * uWarmAmt * (1.0 - lit * 0.6);
      if (uSea < 0.5) col *= mix(0.66, 1.0, smoothstep(0.12, 0.75, vM)); // banks: shaded rims where they thin out over the layer below
      col *= uBright;
      gl_FragColor = vec4(col * uTint, a);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`;
  function wallR(meshH, hollowR, phi, y) { let lo = Math.max(50, hollowR(phi) - 3000), hi = hollowR(phi) + 300; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (meshH(Math.cos(phi) * m, Math.sin(phi) * m) > y) hi = m; else lo = m; } return (lo + hi) / 2; }
  function layerMaxY(L) { const y0 = C.PIT_TOP - L.d * C.PIT_DEPTH; return y0 + (L.kind === 'sea' ? L.amp * 0.65 + L.swell * 1.5 : L.amp * 1.25 + L.swell * 0.75); } // the tallest the shader can stand (tests + safety)
  function build(scene, meshH, hollowR) {
    built = true; grp = new THREE.Group(); grp.name = 'creviceMist'; const minY = C.PIT_TOP - C.MIN_BELOW_RIM_M * C.M;
    const tree = (C.KEEP && C.KEEP.ON && typeof W !== 'undefined' && W && W.heartwood) ? W.heartwood : null;
    C.LAYERS.forEach((L, li) => {
      const NA = L.na || C.NA, NR = L.nr || C.NR, sea = L.kind === 'sea'; let y0 = C.PIT_TOP - L.d * C.PIT_DEPTH; const top = layerMaxY(L); if (top > minY) y0 -= top - minY; // never above the rim safety line
      const pos = new Float32Array((NA * NR + 1) * 3), rad = new Float32Array(NA * NR + 1), idx = [], Rs = new Float32Array(NA);
      pos[1] = y0;
      for (let a = 0; a < NA; a++) { const phi = (a / NA) * TAU, R = wallR(meshH, hollowR, phi, y0) * C.EDGE_IN; Rs[a] = R;
        for (let r = 1; r <= NR; r++) { const t = r / NR, f = 0.8 * t + 0.2 * Math.sqrt(t), rr = R * f, k = 1 + a * NR + (r - 1); pos[k * 3] = Math.cos(phi) * rr; pos[k * 3 + 1] = y0; pos[k * 3 + 2] = Math.sin(phi) * rr; rad[k] = f; } }
      for (let a = 0; a < NA; a++) { const b = (a + 1) % NA; idx.push(0, 1 + a * NR, 1 + b * NR); for (let r = 1; r < NR; r++) { const p0 = 1 + a * NR + r - 1, p1 = 1 + b * NR + r - 1, p2 = p0 + 1, p3 = p1 + 1; idx.push(p0, p2, p1, p1, p2, p3); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aRad', new THREE.BufferAttribute(rad, 1)); g.setIndex(idx);
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, y0, 0), Math.max(...Rs) * 1.1 + 400); // the shader moves vertices: keep the culling sphere generous
      const dir = new THREE.Vector2(Math.cos(L.dir), Math.sin(L.dir)), sdir = new THREE.Vector2(Math.cos(L.dir + 0.7), Math.sin(L.dir + 0.7));
      const U = { tN: { value: noiseTex() }, uT: { value: 0 }, uCell: { value: L.cell }, uCovCell: { value: L.covCell || 1 }, uSea: { value: sea ? 1 : 0 }, uAmp: { value: L.amp }, uY0: { value: y0 }, uGain: { value: L.gain },
        uSkirt: { value: L.skirt || 0 }, uSeed: { value: L.seed || 0 }, uEdge: { value: L.edge || 0.8 }, uDrift: { value: new THREE.Vector2(dir.x * L.sp, dir.y * L.sp) }, uCov: { value: new THREE.Vector2(...(L.cov || [0, 1])) },
        uSwell: { value: new THREE.Vector2(L.swell, L.swellLen) }, uSwellSp: { value: L.swellSp * TAU / L.swellLen }, uSwellDir: { value: sdir }, uKeep: { value: tree ? new THREE.Vector4(tree.x, tree.y, C.KEEP.R0, C.KEEP.R1) : new THREE.Vector4(0, 0, 0, 0) }, uKeepY: { value: tree ? C.KEEP.Y : 1e6 }, uOp: { value: L.op || 1 },
        uSun: { value: new THREE.Vector3(-0.55, 0.75, -0.45) }, uLit: { value: new THREE.Color(1, 1, 1) }, uShade: { value: new THREE.Color(0.6, 0.7, 0.86) }, uWarm: { value: new THREE.Color(1, 0.8, 0.56) }, uTint: { value: new THREE.Color(1, 1, 1) },
        uNear: { value: new THREE.Vector2(C.NEAR_FADE_M[0] * C.M, C.NEAR_FADE_M[1] * C.M) }, uWarmAmt: { value: C.WARM_AMT }, uBright: { value: C.BRIGHT } };
      const m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, transparent: !sea, depthWrite: sea, side: THREE.DoubleSide, fog: false });
      const mesh = new THREE.Mesh(g, m); mesh.name = 'creviceMist_' + L.id; mesh.renderOrder = C.RENDER_ORDER + li; mesh.frustumCulled = true; mesh.matrixAutoUpdate = false; grp.add(mesh);
      sheets.push({ mesh, m, L, y0, Rs, maxY: y0 + (top - (C.PIT_TOP - L.d * C.PIT_DEPTH)) }); });
    grp.visible = false; scene.add(grp); }
  // ---- JS mirror of the sea (for fish, tests): the same noise, the same maths as the vertex shader ----
  function tex(u, v) { const N = C.NOISE; u = u * N - 0.5; v = v * N - 0.5; const x0 = Math.floor(u), y0 = Math.floor(v), fx = u - x0, fy = v - y0, at = (x, y) => TDATA[(((y % N) + N) % N * N + (((x % N) + N) % N)) * 4] / 255;
    return at(x0, y0) * (1 - fx) * (1 - fy) + at(x0 + 1, y0) * fx * (1 - fy) + at(x0, y0 + 1) * (1 - fx) * fy + at(x0 + 1, y0 + 1) * fx * fy; }
  const sab = (v) => Math.sqrt(v * v + 0.018);
  function seaY(S, x, z, t, f) { const L = S.L, dir = [Math.cos(L.dir) * L.sp, Math.sin(L.dir) * L.sp], q = [x / L.cell + dir[0] * t / L.cell, z / L.cell + dir[1] * t / L.cell], sd = L.seed || 0;
    const a = tex(q[0] + sd, q[1] + sd), b = tex(q[0] * 2.3 + 0.37 + sd - dir[0] * t * 0.5 / L.cell, q[1] * 2.3 + 0.71 + sd - dir[1] * t * 0.5 / L.cell), c = tex(q[0] * 5.3 + 0.11 + sd + dir[0] * t * 0.8 / L.cell, q[1] * 5.3 + 0.53 + sd + dir[1] * t * 0.8 / L.cell), H = clamp((0.52 * sab(2 * a - 1) + 0.28 * sab(2 * b - 1) + 0.20 * sab(2 * c - 1) - 0.12) * L.gain, 0, 1);
    const k = TAU / L.swellLen, sw = L.swellSp * TAU / L.swellLen, d = [Math.cos(L.dir + 0.7), Math.sin(L.dir + 0.7)], e = [-d[1], d[0]], tp = 1 - sstep(0.80, 1.0, f);
    const wv = L.swell * (Math.sin((x * d[0] + z * d[1]) * k + t * sw) + 0.5 * Math.sin((x * e[0] + z * e[1]) * k * 1.7 - t * sw * 0.7));
    return S.y0 + L.amp * (H - 0.35) * tp + wv * tp - (L.skirt || 0) * sstep(0.86, 1.0, f); }
  function surfaceY(x, z, t) { const S = sheets[0]; if (!S || !TDATA) return null; const phi = Math.atan2(z, x), a = ((phi + TAU) % TAU) / TAU * S.Rs.length, i0 = Math.floor(a) % S.Rs.length, i1 = (i0 + 1) % S.Rs.length, fr = a - Math.floor(a), R = S.Rs[i0] * (1 - fr) + S.Rs[i1] * fr, r = Math.hypot(x, z);
    if (r > R) return null; const t01 = r / R, f = t01; return seaY(S, x, z, t == null ? clock() : t, f); } // f is approximate (the mesh packs its rings a little unevenly); good to a few world units
  // (sky fish, src/sky_fish.js) the highest VISIBLE cloud top at a point: the sea, or a bank where it stands solid (its coverage over BANK_SOLID), same maths as the shaders
  function topY(x, z, t) { const S0 = sheets[0]; if (!S0 || !TDATA) return null; t = t == null ? clock() : t; const phi = Math.atan2(z, x), r = Math.hypot(x, z), a0 = ((phi + TAU) % TAU) / TAU;
    const radAt = (S) => { const n = S.Rs.length, a = a0 * n, i0 = Math.floor(a) % n, i1 = (i0 + 1) % n, fr = a - Math.floor(a); return S.Rs[i0] * (1 - fr) + S.Rs[i1] * fr; };
    const R0 = radAt(S0); if (r > R0) return null; let y = seaY(S0, x, z, t, r / R0);
    for (let i = 1; i < sheets.length; i++) { const S = sheets[i], L = S.L, R = radAt(S), f = r / R; if (f >= (L.edge || 0.8)) continue; const dx = Math.cos(L.dir) * L.sp, dz = Math.sin(L.dir) * L.sp, sd = L.seed || 0;
      const m = sstep(L.cov[0], L.cov[1], tex(x / L.covCell + dx * t * 0.45 / L.covCell + sd * 3, z / L.covCell + dz * t * 0.45 / L.covCell + sd * 3)); if (m < C.BANK_SOLID) continue;
      const q0 = x / L.cell + dx * t / L.cell, q1 = z / L.cell + dz * t / L.cell, A = tex(q0 + sd, q1 + sd), B = tex(q0 * 2.3 + 0.37 + sd - dx * t * 0.5 / L.cell, q1 * 2.3 + 0.71 + sd - dz * t * 0.5 / L.cell), Cc = tex(q0 * 5.3 + 0.11 + sd + dx * t * 0.8 / L.cell, q1 * 5.3 + 0.53 + sd + dz * t * 0.8 / L.cell);
      const H = clamp((0.52 * sab(2 * A - 1) + 0.28 * sab(2 * B - 1) + 0.20 * sab(2 * Cc - 1) - 0.12) * L.gain, 0, 1), k = TAU / L.swellLen, sw = L.swellSp * TAU / L.swellLen, d = [Math.cos(L.dir + 0.7), Math.sin(L.dir + 0.7)], e = [-d[1], d[0]], tp = 1 - sstep(0.80, 1.0, f);
      const wv = L.swell * (Math.sin((x * d[0] + z * d[1]) * k + t * sw) + 0.5 * Math.sin((x * e[0] + z * e[1]) * k * 1.7 - t * sw * 0.7));
      y = Math.max(y, S.y0 + L.amp * Math.pow(m, 0.65) * (0.35 + 0.65 * H) * tp + wv * 0.5 * m); }
    return y; }
  const tc = { lit: null, shade: null, warm: null, sky: null };
  function tick(o) {
    if (!on || !o || !o.scene || !o.meshH) { if (grp) grp.visible = false; return; }
    if (!built) { if (typeof THREE === 'undefined') return; try { build(o.scene, o.meshH, o.hollowR); tc.lit = new THREE.Color(); tc.shade = new THREE.Color(); tc.warm = new THREE.Color(); } catch (e) { built = true; grp = null; console.warn('CreviceMist: build failed', e); return; } }
    if (!grp) return; const cp = o.camera.position, near = Math.hypot(cp.x, cp.z) < C.SHOW_R; grp.visible = near; if (!near) return;
    const T = clock(), night = o.night || 0, dim = 1 - C.NIGHT_DIM * night;
    tc.lit.setRGB(C.COL_LIT[0], C.COL_LIT[1], C.COL_LIT[2]); if (o.sunCol) { tc.lit.r *= 0.55 + 0.45 * o.sunCol.r; tc.lit.g *= 0.55 + 0.45 * o.sunCol.g; tc.lit.b *= 0.55 + 0.45 * o.sunCol.b; }
    tc.shade.setRGB(C.COL_SHADE[0], C.COL_SHADE[1], C.COL_SHADE[2]); if (o.sky) tc.shade.lerp(o.sky, C.SKY_MIX); tc.warm.setRGB(C.COL_WARM[0], C.COL_WARM[1], C.COL_WARM[2]);
    for (const s of sheets) { const u = s.m.uniforms; u.uT.value = T; u.uLit.value.copy(tc.lit); u.uShade.value.copy(tc.shade); u.uWarm.value.copy(tc.warm); u.uTint.value.setRGB(dim, dim, dim + 0.04 * night); if (o.sunDir) u.uSun.value.copy(o.sunDir); } }
  const band = () => { const q = C.LAYERS.map((L, i) => ({ id: L.id, base: sheets[i] ? sheets[i].y0 : C.PIT_TOP - L.d * C.PIT_DEPTH, top: sheets[i] ? sheets[i].maxY : layerMaxY(L) })); return { rim: C.PIT_TOP, safeTop: C.PIT_TOP - C.MIN_BELOW_RIM_M * C.M, layers: q, seaBase: q[0].base, seaTop: q[0].top, cloudTop: Math.max(...q.map((x) => x.top)) }; };
  return { tick, setEnabled: (b) => { on = !!b; if (grp) grp.visible = on && grp.visible; }, get enabled() { return on; }, cfg: C, band, surfaceY, topY, info: () => ({ built, on, sheets: sheets.length, visible: !!(grp && grp.visible), ys: sheets.map((s) => Math.round(s.y0)), maxYs: sheets.map((s) => Math.round(s.maxY)) }), get group() { return grp; }, get sheets() { return sheets; }, share: () => TEX ? { tex: TEX, VS, FS } : null };
})();

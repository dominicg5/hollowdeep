/* ---------- SKY FISH (Dominic 4 Dec 2026, t1026u; flight pass 6 Dec, t1067u: slightly smaller, closer to her, a brief flight instead of a jump, lower to the clouds)
   Ambience while she fishes at the Hollow: a few flying fish break the cloud ocean (CreviceMist) just off the dock, climb with a flap, glide and hover in a short
   curve near the cloud tops, then dive back in. Each flight breaks the cloud top with a soft puff on the way out and again on the way in.
   Look: the fish are Art's approved fish (fish_catch_anim_v1 rigs: Pipwing, Lumenkite, Heartfin, Glasslance, Rimsprite), baked by
   tools/skyfish/bake_skyfish.py into one flap atlas (assets/fx/skyfish_atlas.png: a row per species, a seamless 8-frame wing beat). In game each fish is a
   camera-facing card that turns to follow its path (nose up on the climb, level on the glide and hover, nose down into the dive), flips to face the way it travels,
   and flaps on the climb, during the glide, and again into the dive, with wings held open on the hover. Art's colours are kept (no tone mapping on the card);
   only the night dim and a little of the scene's haze are applied.
   Distance: flights start and end at least MIN_DIST from the camera, in the near cloud field in front of her (never out by the far wall or through the Lumen Tree).
   They stay off trees, docks and terrain at every fishing site. Flights happen in the camera's view (mostly), staggered: every slot waits its own random gap.
   Cost (iPhone): POOL fish cards + PUFFS puff cards, all built once (one shared 1x1 plane, one shared atlas, one shared puff texture), no lights, no per-frame
   allocation; a frame does a little arithmetic per airborne fish / live puff and sets a few uniforms. A failed placement is spread across frames (LAUNCH_FRAME
   attempts per tick, then FAIL_S) so a tight search cannot hitch the frame; tree keep-out uses a grid. Hidden (and the slots reset) whenever the camera is
   not on her Explore view at the Hollow, a menu or another tab is open, or the camera is under the ground. Scene cards only: nothing is added to #fishInput.
   Every number is in SKYFISH_CFG. Public API: SkyFish.tick({ scene, camera, sky, night, meshH }) once per frame from M3.render; .setEnabled(bool); .info();
   .force(n) (tests / review: start n flights now). ---------- */
const SKYFISH_CFG = {
  ON: true,
  POOL: 4,                 // fish cards (the hard cap on fish in the air at once)
  PUFFS: 12,               // cloud-puff cards (shared by all fish)
  SIGHT_N: 10, SIGHT_CLEAR: 40, // a flight is only started where its path clears the cloud hills in front of it (samples along the sight line, margin in world units)
  PATH_CLEAR: 40,           // along its own path the fish may not sit more than this far under a mid-path cloud top (world units; leaves room for the clouds to drift)
  GAP_S: [3.5, 9.0],       // each slot's random wait between its flights (seconds)
  FIRST_S: [0.6, 5.0],     // first wait after the view comes back
  // scale, distance, height and flight timing (t1067u)
  SIZE: [52, 70],          // card width (world units; 6.35 = 1 m): about 8-11 m; slightly smaller on screen than the old far leaps at this nearer range
  MIN_DIST: 1200, MAX_DIST: 3400, // distance from the camera, world units: the near-mid cloud vista, closer than the old far wall / tree band (3700-6400)
  VISTA_SX: [0.08, 0.92],  // a flight is only started if its cruise sits in this screen fraction (so it is not hidden behind the dock lip)
  VISTA_SY: [0.12, 0.42],  // ...the open cloud field above the dock lip and below the header, on an iPhone portrait view
  HEIGHT: [80, 120],       // cruise height above the local cloud top (world units; ~12-19 m), low in the cloud layer but clear of the billows
  DUR_S: [2.8, 4.0],       // total time in the air (seconds), long enough for a short flight to read
  CLIMB_U: 0.20,           // 0..1: flap and climb out of the cloud
  GLIDE_U: [0.20, 0.52],   // short glide with slower wing / fin flaps
  HOVER_U: [0.52, 0.70],   // a brief hover and side curve before the dive
  DIVE_U: 0.70,            // flap and dive back in
  HOVER_HOLD: 0.65,        // how much the hover slows forward travel (0 = no slow, 1 = a stall)
  HOVER_AMP: 8,            // hover float, world units
  GLIDE_BOB: 3,            // gentle glide undulation, world units
  CURVE: [18, 36],         // sideways curve amplitude, world units (sign picked per flight)
  RUN: [80, 180],          // horizontal distance covered per flight (world units; ~13-28 m)
  SUB: 16,                 // the path starts and ends this far under the cloud top
  IN_VIEW: 0.90,           // share of flights placed inside the current view
  VIEW_MARGIN: 0.78,       // ...within this fraction of the half field of view
  CROSS: 0.70,             // heading: within this many radians of square-on to the view line (so the flight reads side-on)
  PIT_R: 0.98,             // flight ends stay inside the cloud sea's wall (near the dock is the outer ring; 0.86 hid every close flight)
  TREE_R: 2400,            // keep-out from the Lumen Tree trunk (world units; covers the lower crown so a path cannot fly through it)
  SITE_TREE_R: 80,         // extra radius added to each map tree / pine near a fishing site (world units)
  SITE_TREE_K: 3.2,        // map-tree keep-out = r * SITE_TREE_K + SITE_TREE_R
  GROUND_CLEAR: 30,        // path must stay this far above meshH (docks, rim, terrain)
  SPECIES: [               // row in the atlas, pick weight, size factor
    { id: 'pipwing', row: 0, w: 3, s: 0.85 },
    { id: 'lumenkite', row: 1, w: 3, s: 1.0 },
    { id: 'heartfin', row: 2, w: 1.5, s: 1.15 },
    { id: 'glasslance', row: 3, w: 2, s: 1.05 },
    { id: 'rimsprite', row: 4, w: 2, s: 0.95 }
  ],
  ATLAS: 'assets/fx/skyfish_atlas.png', FRAMES: 8, ROWS: 5, CELL: [128, 96], TEX: [1024, 512],
  GLIDE_FRAME: 6,          // the atlas frame with the wings spread widest (held on the hover; mixed into the glide)
  FLAP_FPS: [16, 8, 13],   // wing-beat frame rate on the climb / glide / dive
  SQUASH: 0.06,            // card squash with the beat
  PITCH_MAX: 0.95,         // radians: the steepest the nose turns (shallower than a jump)
  DRAG: 0.10,              // horizontal ease: a little quicker out of the cloud than into it
  FOG_K: 0.10,             // share of the scene haze applied (low so colour still reads on the white cloud tops)
  PUFF: { SIZE: 1.15, GROW: 1.6, LIFE: 1.3, RISE: 12, OP: 0.95, WISPS: 2, WISP_SIZE: 0.8, WISP_LIFE: 0.9 }, // size x the fish card; wisps trail the fish briefly
  SHOW_R: 12000,           // camera within this of the Hollow centre
  RENDER_ORDER: 4,         // fish after the mist sheets (order 3); depth test off so a flight just above the cloud top is not buried in a billow
  LAUNCH_K: 24,            // placement attempts in one try-cycle (same search depth as before)
  LAUNCH_FRAME: 4,         // attempts in one tick: the rest continue on the next frame so a failed search cannot hitch
  FAIL_S: [0.45, 0.9],     // wait after a full failed try-cycle (was a fixed 0.3 s, which retried too hard when the vista was tight)
  DHI_STEP: 80,            // world units along the sight line when shrinking dHi (same as the flight pass)
  SEED: 0, T0: 0           // tests pin these
};
const SkyFish = (() => {
  const C = SKYFISH_CFG, TAU = Math.PI * 2;
  let on = C.ON, built = false, root = null, plane = null, atlas = null, puffTex = null, fish = [], puffs = [], shown = false, lastT = 0, frameN = 0, under = false, leaps = 0, maxAir = 0, tries = 0, why = {}; const note = (k) => { why[k] = (why[k] || 0) + 1; };
  let siteTrees = null, treeGrid = null, treeCell = 400, tyCache = null, launchMs = 0, launchN = 0, launchMax = 0;
  const U = { fogC: null, fogN: { value: 1e5 }, fogF: { value: 2e5 }, fogK: { value: C.FOG_K }, tint: { value: 1 }, lit: null, shade: null };
  let seed = (C.SEED >>> 0) || ((Math.random() * 4294967296) >>> 0); const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const rr = (a) => a[0] + (a[1] - a[0]) * rnd(), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const easeOut = (t) => { t = clamp(t, 0, 1); return 1 - (1 - t) * (1 - t); }, easeIn = (t) => { t = clamp(t, 0, 1); return t * t; };
  const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000 + (C.T0 || 0);
  const VS = `uniform vec4 uUV; uniform vec2 uSize; uniform float uRot, uFlip; varying vec2 vUv; varying float vDist;
    void main() { vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec2 p = position.xy * uSize; p.x *= uFlip; float c = cos(uRot), s = sin(uRot);
      mv.xy += vec2(c * p.x - s * p.y, s * p.x + c * p.y); vDist = -mv.z; vUv = uUV.xy + uv * uUV.zw; gl_Position = projectionMatrix * mv; }`;
  const FOG = `uniform vec3 uFogC; uniform float uFogN, uFogF, uFogK, uTint; varying float vDist;`;
  const FS_FISH = `uniform sampler2D tA; varying vec2 vUv; ${FOG}
    void main() { vec4 c = texture2D(tA, vUv); if (c.a < 0.35) discard; vec3 col = c.rgb * uTint; col = mix(col, uFogC, uFogK * smoothstep(uFogN, uFogF, vDist));
      gl_FragColor = vec4(col, smoothstep(0.35, 0.7, c.a));
      #include <encodings_fragment>
    }`;
  const FS_PUFF = `uniform sampler2D tP; uniform float uOp; uniform vec3 uLit, uShade; varying vec2 vUv; ${FOG}
    void main() { vec4 c = texture2D(tP, vUv); float a = c.a * uOp; if (a < 0.01) discard; vec3 col = mix(uShade, uLit, c.g) * uTint; col = mix(col, uFogC, uFogK * smoothstep(uFogN, uFogF, vDist));
      gl_FragColor = vec4(col, a);
      #include <encodings_fragment>
    }`;
  // a soft cauliflower billow: lit on top, shaded underneath (green channel = light, alpha = cover), drawn once on a canvas
  function makePuffTex() { const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'); let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const blobs = [[0.5, 0.62, 0.30], [0.30, 0.66, 0.21], [0.70, 0.66, 0.21], [0.40, 0.46, 0.20], [0.60, 0.44, 0.19], [0.5, 0.33, 0.15], [0.20, 0.74, 0.13], [0.80, 0.74, 0.13]];
    for (const [x, y, rad] of blobs) { const X = x * N, Y = y * N, R = rad * N * (0.92 + 0.16 * r()); const gr = g.createRadialGradient(X - R * 0.25, Y - R * 0.35, R * 0.1, X, Y, R);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(225,225,225,0.95)'); gr.addColorStop(0.85, 'rgba(150,150,150,0.55)'); gr.addColorStop(1, 'rgba(120,120,120,0)'); g.fillStyle = gr; g.beginPath(); g.arc(X, Y, R, 0, TAU); g.fill(); }
    const d = g.getImageData(0, 0, N, N), p = d.data; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, a = p[i + 3] / 255, l = p[i] / 255; const fade = 1 - sstep(0.80, 0.98, y / N); // flat, soft base where it meets the cloud top
      p[i] = p[i + 1] = Math.round(clamp(l * (1.08 - 0.42 * y / N), 0, 1) * 255); p[i + 2] = 255; p[i + 3] = Math.round(a * fade * 255); }
    g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(cv); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
  function build(scene) {
    built = true; root = new THREE.Group(); root.name = 'skyFish'; root.visible = false; scene.add(root);
    plane = new THREE.PlaneGeometry(1, 1);
    atlas = new THREE.TextureLoader().load(C.ATLAS); atlas.encoding = THREE.sRGBEncoding; atlas.generateMipmaps = true; atlas.minFilter = THREE.LinearMipmapLinearFilter; atlas.flipY = true;
    puffTex = makePuffTex();
    U.fogC = { value: new THREE.Color(0.75, 0.83, 0.91) }; U.lit = { value: new THREE.Color(1, 0.99, 0.96) }; U.shade = { value: new THREE.Color(0.55, 0.64, 0.82) };
    const common = () => ({ uUV: { value: new THREE.Vector4(0, 0, 1, 1) }, uSize: { value: new THREE.Vector2(1, 1) }, uRot: { value: 0 }, uFlip: { value: 1 }, uFogC: U.fogC, uFogN: U.fogN, uFogF: U.fogF, uFogK: U.fogK, uTint: U.tint });
    for (let i = 0; i < C.POOL; i++) { const u = common(); u.tA = { value: atlas };
      const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS_FISH, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
      const mesh = new THREE.Mesh(plane, m); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = C.RENDER_ORDER; mesh.name = 'skyFish_' + i; root.add(mesh);
      fish.push({ mesh, u, st: 0, wait: rr(C.FIRST_S), t: 0, T: 1, sx: 0, sz: 0, ex: 0, ez: 0, y0: 0, y1: 0, top0: 0, top1: 0, H: 0, curve: 0, size: 100, row: 0, ph: 0, above: false, wisps: 0, id: '' }); }
    for (let i = 0; i < C.PUFFS; i++) { const u = common(); u.tP = { value: puffTex }; u.uOp = { value: 0 }; u.uLit = U.lit; u.uShade = U.shade; u.uUV.value.set(0, 0, 1, 1);
      const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS_PUFF, transparent: true, depthWrite: false, toneMapped: false, fog: false });
      const mesh = new THREE.Mesh(plane, m); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 12; mesh.name = 'skyPuff_' + i; root.add(mesh);
      puffs.push({ mesh, u, t: 0, life: 1, x: 0, y: 0, z: 0, s: 1, grow: 1, rise: 0, op: 0, live: false }); }
  }
  // the cloud ocean's wall radius at an angle (CreviceMist's sea sheet), and the highest visible cloud top at a point
  function wallR(x, z) { const S = CreviceMist.sheets && CreviceMist.sheets[0]; if (!S) return 0; const n = S.Rs.length, a = ((Math.atan2(z, x) + TAU) % TAU) / TAU * n, i0 = Math.floor(a) % n, i1 = (i0 + 1) % n, f = a - Math.floor(a); return S.Rs[i0] * (1 - f) + S.Rs[i1] * f; }
  function topY(x, z) {
    if (tyCache) { const k = Math.round(x) + ',' + Math.round(z); const h = tyCache.get(k); if (h !== undefined) return h;
      let y; if (typeof CreviceMist.topY === 'function') { y = CreviceMist.topY(x, z); if (y == null && CreviceMist.surfaceY) y = CreviceMist.surfaceY(x, z); } else y = CreviceMist.surfaceY ? CreviceMist.surfaceY(x, z) : null;
      tyCache.set(k, y); return y; }
    if (typeof CreviceMist.topY === 'function') { const y = CreviceMist.topY(x, z); if (y != null) return y; } const y = CreviceMist.surfaceY(x, z); return y == null ? null : y; }
  // map trees / pines near the Hollow rim or any fishing site, cached once (W.objs is large)
  function treesNearSites() {
    if (siteTrees) return siteTrees; if (typeof W === 'undefined' || !W || !W.objs) return []; siteTrees = [];
    const sites = [];
    if (typeof FishSites !== 'undefined' && FishSites.list) { const L = FishSites.list() || []; for (const s of L) if (s && s.x != null) sites.push({ x: s.x, z: s.z != null ? s.z : s.y, r: 220 }); }
    if (typeof FishDocks !== 'undefined' && FishDocks.list) { const L = FishDocks.list() || []; for (const d of L) { try { const p = FishDocks.world(d, 0, 0, 0); sites.push({ x: p[0], z: p[2], r: 500 }); } catch (e) {} } }
    const inBand = (x, z) => { const r = Math.hypot(x, z); if (r < 4200) return true; for (const s of sites) if (Math.hypot(x - s.x, z - s.z) < s.r + 80) return true; return false; };
    if (typeof W !== 'undefined' && W && W.objs) for (const o of W.objs) {
      if (!o || (o.type !== 'tree' && o.type !== 'pine')) continue;
      if (!inBand(o.x, o.y)) continue;
      siteTrees.push({ x: o.x, y: o.y, r: (o.r || 14) * C.SITE_TREE_K + C.SITE_TREE_R });
    }
    treeGrid = new Map(); treeCell = 400;
    const put = (i, j, o) => { const k = i + ',' + j; let L = treeGrid.get(k); if (!L) treeGrid.set(k, L = []); L.push(o); };
    for (const o of siteTrees) { const r = o.r, x0 = Math.floor((o.x - r) / treeCell), x1 = Math.floor((o.x + r) / treeCell), y0 = Math.floor((o.y - r) / treeCell), y1 = Math.floor((o.y + r) / treeCell);
      for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) put(i, j, o); }
    return siteTrees;
  }
  function hitTree(x, z) {
    const T = typeof W !== 'undefined' && W && W.heartwood; if (T && Math.hypot(x - T.x, z - T.y) < C.TREE_R) return true;
    treesNearSites(); if (!treeGrid) return false;
    const L = treeGrid.get(Math.floor(x / treeCell) + ',' + Math.floor(z / treeCell)); if (!L) return false;
    for (let i = 0; i < L.length; i++) { const o = L[i]; if (Math.hypot(x - o.x, z - o.y) < o.r) return true; }
    return false;
  }
  function hitGround(x, y, z, meshH) {
    const fn = meshH || (typeof M3 !== 'undefined' && M3 && M3.meshH); if (!fn) return false;
    const h = fn(x, z); return h != null && y < h + C.GROUND_CLEAR;
  }
  function okSpot(x, z) { const R = wallR(x, z); if (!R || Math.hypot(x, z) > R * C.PIT_R) return false; if (hitTree(x, z)) return false; if (topY(x, z) == null) return false; return true; }
  function pickSpecies() { let tot = 0; for (const s of C.SPECIES) tot += s.w; let k = rnd() * tot; for (const s of C.SPECIES) { k -= s.w; if (k <= 0) return s; } return C.SPECIES[0]; }
  // time u (0..1) -> path parameter p, lingering in the hover window, then a drag ease onto s (0..1 along the run)
  function pathU(u) {
    const h0 = C.HOVER_U[0], h1 = C.HOVER_U[1], r = Math.max(0.08, 1 - C.HOVER_HOLD);
    const hoverSpan = (h1 - h0) * r, pHoverEnd = h0 + hoverSpan, remP = 1 - pHoverEnd, remU = Math.max(1e-6, 1 - h1);
    let p; if (u <= h0) p = u; else if (u <= h1) p = h0 + (u - h0) / Math.max(1e-6, h1 - h0) * hoverSpan; else p = pHoverEnd + (u - h1) / remU * remP;
    return p + C.DRAG * p * (1 - p);
  }
  function altAt(u, H) {
    const c0 = C.CLIMB_U, d0 = C.DIVE_U, rise = H + C.SUB;
    if (u <= c0) return easeOut(u / Math.max(1e-6, c0)) * rise;
    if (u >= d0) return (1 - easeIn((u - d0) / Math.max(1e-6, 1 - d0))) * rise;
    let alt = rise; const h0 = C.HOVER_U[0], h1 = C.HOVER_U[1];
    if (u > h0 && u < h1) alt += C.HOVER_AMP * Math.sin(Math.PI * (u - h0) / Math.max(1e-6, h1 - h0));
    else if (u > c0 && u < h0) alt += C.GLIDE_BOB * Math.sin(Math.PI * (u - c0) / Math.max(1e-6, h0 - c0));
    return alt;
  }
  const pose = { x: 0, y: 0, z: 0, s: 0 };
  function poseAt(sx, sz, ex, ez, y0, y1, H, curve, u) {
    const s = pathU(u), hx = ex - sx, hz = ez - sz, len = Math.hypot(hx, hz) || 1, px = -hz / len, pz = hx / len, k = Math.sin(Math.PI * s) * curve;
    pose.s = s; pose.x = sx + hx * s + px * k; pose.z = sz + hz * s + pz * k;
    const top = topY(pose.x, pose.z), base = (top != null ? top : (y0 + (y1 - y0) * u + C.SUB)) - C.SUB;
    pose.y = base + altAt(u, H); return pose;
  }
  function inVista(x, y, z, cam) {
    if (!cam || typeof THREE === 'undefined') return true;
    const v = (inVista._v || (inVista._v = new THREE.Vector3()));
    v.set(x, y, z).project(cam);
    if (v.z < 0 || v.z > 1) return false;
    const sx = (v.x + 1) * 0.5, sy = (1 - v.y) * 0.5;
    return sx > C.VISTA_SX[0] && sx < C.VISTA_SX[1] && sy > C.VISTA_SY[0] && sy < C.VISTA_SY[1];
  }
  // place a flight: start and end on the cloud tops, close to her, mostly inside the view, heading roughly square-on, clear of trees and terrain
  function launch(F, cam, meshH) { const t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const budget = C.LAUNCH_FRAME || 4, cap = C.LAUNCH_K || 24, step = C.DHI_STEP || 80; F._lk = F._lk || 0; tyCache = new Map();
    if (cam.updateMatrixWorld) cam.updateMatrixWorld(); const cp = cam.position, e = cam.matrixWorld.elements; let fx = -e[8], fz = -e[10]; let fl = Math.hypot(fx, fz);
    if (fl < 1e-5) { fx = -cp.x; fz = -cp.z; fl = Math.hypot(fx, fz) || 1; } fx /= fl; fz /= fl;
    const halfH = Math.atan(Math.tan((cam.fov || 40) * Math.PI / 360) * (cam.aspect || 0.5));
    let ok = false;
    for (let k = 0; k < budget && F._lk < cap; k++, F._lk++) { tries++; const inV = rnd() < C.IN_VIEW, a = inV ? (rnd() * 2 - 1) * halfH * C.VIEW_MARGIN : rnd() * TAU, ca = Math.cos(a), sa = Math.sin(a), dx = fx * ca - fz * sa, dz = fx * sa + fz * ca;
      let dHi = C.MAX_DIST; while (dHi > C.MIN_DIST && !okSpot(cp.x + dx * dHi, cp.z + dz * dHi)) dHi -= step; if (dHi <= C.MIN_DIST) { note('dHi'); continue; }
      const d = C.MIN_DIST + (dHi - C.MIN_DIST) * (0.05 + 0.70 * rnd()), mx = cp.x + dx * d, mz = cp.z + dz * d;
      const hd = Math.atan2(dz, dx) + (rnd() < 0.5 ? 1 : -1) * (Math.PI / 2 + (rnd() * 2 - 1) * C.CROSS), run = rr(C.RUN), hx = Math.cos(hd) * run * 0.5, hz = Math.sin(hd) * run * 0.5;
      const sx = mx - hx, sz = mz - hz, ex = mx + hx, ez = mz + hz, curve = (rnd() < 0.5 ? 1 : -1) * rr(C.CURVE);
      if (Math.hypot(sx - cp.x, sz - cp.z) < C.MIN_DIST || Math.hypot(ex - cp.x, ez - cp.z) < C.MIN_DIST) { note('endDist'); continue; } if (!okSpot(sx, sz) || !okSpot(ex, ez)) { note('endSpot'); continue; }
      const t0 = topY(sx, sz), t1 = topY(ex, ez); if (t0 == null || t1 == null) { note('topY'); continue; }
      const y0 = t0 - C.SUB, y1 = t1 - C.SUB, H = rr(C.HEIGHT);
      let clear = true, fail = 'path';
      for (let i = 0; i <= 8 && clear; i++) { const u = i / 8, p = poseAt(sx, sz, ex, ez, y0, y1, H, curve, u);
        if (!okSpot(p.x, p.z)) { clear = false; fail = 'pathSpot'; break; }
        if (hitGround(p.x, p.y, p.z, meshH)) { clear = false; fail = 'ground'; break; }
        const tp = topY(p.x, p.z); if (tp != null && p.y < tp - C.PATH_CLEAR) { clear = false; fail = 'underCloud'; break; }
        if (tp != null && p.y > tp + C.HEIGHT[1] + C.HOVER_AMP + C.SUB) { clear = false; fail = 'tooHigh'; break; } }
      if (!clear) { note(fail); continue; }
      // the cruise must sit in the visible cloud field, not behind the dock lip (near troughs project over the boards)
      const mid = poseAt(sx, sz, ex, ez, y0, y1, H, curve, (C.CLIMB_U + C.DIVE_U) * 0.5);
      if (!inVista(mid.x, mid.y, mid.z, cam)) { note('vista'); continue; }
      // the fish itself must sit above its own cloud top (already checked). Do not raise the flight or reject it
      // because a sight line from the dock clips a nearer swell — that was what forced the old high jump arcs.
      const sp = pickSpecies(); F.sx = sx; F.sz = sz; F.ex = ex; F.ez = ez; F.top0 = t0; F.top1 = t1; F.y0 = y0; F.y1 = y1; F.H = H; F.curve = curve; F.size = rr(C.SIZE) * sp.s; F.row = sp.row; F.id = sp.id;
      F.T = rr(C.DUR_S); F.t = 0; F.st = 1; F.ph = rnd() * C.FRAMES; F.above = false; F.wisps = 0; F.mesh.visible = true; F._lk = 0; leaps++; ok = true; break; }
    tyCache = null; const ms = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0; launchMs += ms; launchN++; if (ms > launchMax) launchMax = ms;
    if (ok) return true; if (F._lk >= cap) { F._lk = 0; return false; } return 'more'; }
  function puffAt(x, y, z, size, life, rise, op) { let P = null; for (const q of puffs) if (!q.live) { P = q; break; } if (!P) { let o = -1; for (const q of puffs) if (q.t / q.life > o) { o = q.t / q.life; P = q; } }
    P.live = true; P.t = 0; P.life = life; P.x = x; P.y = y; P.z = z; P.s = size; P.rise = rise; P.op = op; P.mesh.visible = true; P.u.uRot.value = (rnd() - 0.5) * 0.3; P.u.uFlip.value = rnd() < 0.5 ? 1 : -1; }
  function at(F, u) { return poseAt(F.sx, F.sz, F.ex, F.ez, F.y0, F.y1, F.H, F.curve, u); }
  function hideAll() { for (const F of fish) { F.mesh.visible = false; F.st = 0; F.wait = rr(C.FIRST_S); F._lk = 0; } for (const P of puffs) { P.live = false; P.mesh.visible = false; } }
  function visibleNow(o) { if (!on || !C.ON || typeof CreviceMist === 'undefined' || !CreviceMist.enabled || !CreviceMist.group || !CreviceMist.group.visible) return false;
    if (typeof ui !== 'undefined' && ui && (ui.modal || (ui.tab && ui.tab !== 'city'))) return false;
    if (typeof M3 !== 'undefined' && M3.st && !M3.st.camOv) return false; // her Explore view only (not the map overview)
    const cp = o.camera.position; if (Math.hypot(cp.x, cp.z) > C.SHOW_R) return false;
    if ((frameN % 15) === 1 && o.meshH) under = cp.y < o.meshH(cp.x, cp.z) - 2; return !under; }
  function tick(o) {
    if (!o || !o.scene || !o.camera || typeof THREE === 'undefined') return; frameN++;
    const now = clock(), dt = clamp(now - (lastT || now), 0, 0.1); lastT = now;
    const vis = visibleNow(o);
    if (!vis) { if (shown) { hideAll(); if (root) root.visible = false; shown = false; } return; }
    if (!built) { try { build(o.scene); } catch (e) { console.warn('SkyFish: build failed', e); on = false; return; } }
    if (!shown) { root.visible = true; shown = true; for (const F of fish) F.wait = rr(C.FIRST_S); }
    const sky = o.sky, night = o.night || 0; U.tint.value = 1 - 0.42 * night;
    if (sky && sky.fogColor) U.fogC.value.copy(sky.fogColor); if (sky && sky.fogNear != null) { U.fogN.value = sky.fogNear; U.fogF.value = sky.fogFar; }
    U.fogK.value = C.FOG_K;
    const S0 = CreviceMist.sheets[0]; if (S0) { const mu = S0.m.uniforms; U.lit.value.copy(mu.uLit.value); U.shade.value.copy(mu.uShade.value); }
    const cam = o.camera, e = cam.matrixWorld.elements, rx = e[0], ry = e[1], rz = e[2], ux = e[4], uy = e[5], uz = e[6];
    let air = 0, launching = false;
    for (const F of fish) {
      if (F.st === 0) { F.wait -= dt; if (F.wait <= 0 && !launching) { launching = true; const r = launch(F, cam, o.meshH); if (r === 'more') F.wait = 0; else if (!r) F.wait = rr(C.FAIL_S || [0.45, 0.9]); } if (F.st === 0) continue; }
      F.t += dt; const u = F.t / F.T; if (u >= 1) { F.st = 0; F.mesh.visible = false; F.wait = rr(C.GAP_S); continue; }
      air++;
      const p = at(F, u), x = p.x, y = p.y, z = p.z, s = p.s, surf = F.top0 + (F.top1 - F.top0) * s;
      const du = 0.004, q = at(F, Math.min(1, u + du)), vx = (q.x - x) * rx + (q.y - y) * ry + (q.z - z) * rz, vy = (q.x - x) * ux + (q.y - y) * uy + (q.z - z) * uz;
      F.mesh.position.set(x, y, z);
      F.mesh.material.depthTest = !inVista(x, y, z, cam); // over the open clouds: draw on top of billows; behind the dock lip: stay depth-tested so they do not paint on the boards
      // break the cloud top: a puff and a couple of trailing wisps on the way out, a puff on the way in
      const above = y > surf; if (above !== F.above) { if (F.t > 0.05) puffAt(x, surf, z, F.size * C.PUFF.SIZE * (above ? 1 : 1.15), C.PUFF.LIFE, C.PUFF.RISE, C.PUFF.OP); F.above = above; }
      if (above && F.wisps < C.PUFF.WISPS && y - surf > F.size * (0.35 + 0.55 * F.wisps)) { puffAt(x, y - F.size * 0.25, z, F.size * C.PUFF.WISP_SIZE * (1 - 0.25 * F.wisps), C.PUFF.WISP_LIFE, C.PUFF.RISE * 0.4, C.PUFF.OP * 0.7); F.wisps++; }
      // face the way it travels (the art faces left) and pitch with the path; flatten the nose on the hover
      const sg = vx >= 0 ? 1 : -1; let rot = clamp(Math.atan2(vy * sg, Math.abs(vx) + 1e-6), -C.PITCH_MAX, C.PITCH_MAX);
      const h0 = C.HOVER_U[0], h1 = C.HOVER_U[1], hk = (u > h0 && u < h1) ? sstep(h0, h0 + 0.04, u) * (1 - sstep(h1 - 0.04, h1, u)) : 0;
      rot = rot * (1 - 0.85 * hk); F.u.uFlip.value = -sg; F.u.uRot.value = rot;
      // wings: flap out of the cloud, slower flaps on the glide, wings held open on the hover, flap again into the dive
      let fr; const c0 = C.CLIMB_U, g1 = C.GLIDE_U[1], d0 = C.DIVE_U;
      if (u < c0) { F.ph += dt * C.FLAP_FPS[0]; fr = Math.floor(F.ph) % C.FRAMES; }
      else if (u < g1) { F.ph += dt * C.FLAP_FPS[1]; fr = Math.floor(F.ph) % C.FRAMES; if ((F.ph % C.FRAMES) > 3.2) fr = C.GLIDE_FRAME; }
      else if (u < d0) { fr = C.GLIDE_FRAME; F.ph = C.GLIDE_FRAME; }
      else { F.ph += dt * C.FLAP_FPS[2]; fr = Math.floor(F.ph) % C.FRAMES; }
      const beat = fr === C.GLIDE_FRAME ? 0 : Math.sin((F.ph / C.FRAMES) * TAU), sq = 1 + C.SQUASH * beat;
      const cw = C.CELL[0] / C.TEX[0], ch = C.CELL[1] / C.TEX[1]; F.u.uUV.value.set(fr * cw, 1 - (F.row + 1) * ch, cw, ch);
      F.u.uSize.value.set(F.size / sq, F.size * (C.CELL[1] / C.CELL[0]) * sq);
    }
    maxAir = Math.max(maxAir, air);
    for (const P of puffs) { if (!P.live) continue; P.t += dt; const k = P.t / P.life; if (k >= 1) { P.live = false; P.mesh.visible = false; continue; }
      const gr = 1 - Math.pow(1 - k, 2.2), sc = P.s * (0.45 + (C.PUFF.GROW - 0.45) * gr); P.mesh.position.set(P.x, P.y + P.rise * gr + sc * 0.30, P.z);
      P.u.uSize.value.set(sc, sc * 0.78); P.u.uOp.value = P.op * sstep(0, 0.07, k) * (1 - sstep(0.35, 1, k)); }
  }
  const info = () => ({ built, on: on && C.ON, shown, pool: fish.length, puffs: puffs.length, air: fish.filter((F) => F.st === 1).length, live: puffs.filter((P) => P.live).length, leaps, tries, why: Object.assign({}, why), maxAir, species: fish.filter((F) => F.st === 1).map((F) => F.id), trees: siteTrees ? siteTrees.length : 0, launch: { n: launchN, ms: +launchMs.toFixed(1), max: +launchMax.toFixed(2), avg: launchN ? +(launchMs / launchN).toFixed(2) : 0 } });
  function force(n) { let k = 0; for (const F of fish) { if (k >= (n || 1)) break; if (F.st === 0) { F.wait = 0.001 + k * 0.6; k++; } } return k; }
  return { tick, info, force, CFG: C, setEnabled: (b) => { on = !!b; if (!on) { hideAll(); if (root) root.visible = false; shown = false; } }, get enabled() { return on && C.ON; }, get group() { return root; } };
})();

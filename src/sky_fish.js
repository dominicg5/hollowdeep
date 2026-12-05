/* ---------- SKY FISH (Dominic 4 Dec 2026, t1026u: "a cool addition would be if you made a few distant flying fish jumping in and out of the clouds")
   Ambience only: a few far-off flying fish leap out of the Hollow's cloud ocean (CreviceMist), arc over it with their wings spread and a little flutter,
   and dive back in. Each leap breaks the cloud top with a soft cloud puff on the way out and again on the way in.
   Look: the fish are Art's approved fish (fish_catch_anim_v1 rigs: Pipwing, Lumenkite, Heartfin, Glasslance, Rimsprite), baked by
   tools/skyfish/bake_skyfish.py into one flap atlas (assets/fx/skyfish_atlas.png: a row per species, a seamless 8-frame wing beat). In game each fish is a
   camera-facing card that turns to follow its arc (nose up on the way out, level over the top, nose down into the dive), flips to face the way it travels,
   flutters on take-off, glides with its wings spread over the top and flutters again before the dive. Art's colours are kept (no tone mapping on the card);
   only the night dim and a little of the scene's haze are applied, as for anything that far away.
   Distance: every leap starts and ends at least MIN_DIST from the camera (beyond the Hollow's middle, toward the far wall), so they read as ambience,
   never as something to tap. Leaps happen in the camera's view (mostly), staggered: every slot waits its own random gap, so they are never in sync.
   Cost (iPhone): POOL fish cards + PUFFS puff cards, all built once (one shared 1x1 plane, one shared atlas, one shared puff texture), no lights, no per-frame
   allocation; a frame does a little arithmetic per airborne fish / live puff and sets a few uniforms. Hidden (and the slots reset) whenever the camera is
   not on her Explore view at the Hollow, a menu or another tab is open, or the camera is under the ground.
   Every number is in SKYFISH_CFG. Public API: SkyFish.tick({ scene, camera, sky, night, meshH }) once per frame from M3.render; .setEnabled(bool); .info();
   .force(n) (tests / review: start n leaps now). ---------- */
const SKYFISH_CFG = {
  ON: true,
  POOL: 4,                 // fish cards (the hard cap on fish in the air at once)
  PUFFS: 12,               // cloud-puff cards (shared by all fish)
  SIGHT_N: 10, SIGHT_CLEAR: 60, // a leap is only started where its apex clears the cloud hills in front of it (samples along the sight line, margin in world units)
  PATH_CLEAR: 60,           // along its own path the arc may not sit more than this far under a mid-path cloud top (world units; leaves room for the clouds to drift during the leap)
  GAP_S: [3.5, 9.0],       // each slot's random wait between its leaps (seconds)
  FIRST_S: [0.6, 5.0],     // first wait after the view comes back
  DUR_S: [1.9, 2.8],       // time in the air (seconds; the part above the cloud top)
  HEIGHT: [150, 420],      // apex above the cloud top (world units; 6.35 = 1 m)
  RUN: [520, 1100],        // horizontal distance covered per leap (world units)
  SIZE: [150, 220],        // card width (world units): about 30-35 px on an iPhone at the far side
  SUB: 70,                 // the arc starts and ends this far under the cloud top
  MIN_DIST: 3700, MAX_DIST: 6400, // distance from the camera, world units: past the Hollow's middle (the cloud sea is ~4800 across; she stands ~3300 from its centre)
  IN_VIEW: 0.85,           // share of leaps placed inside the current view
  VIEW_MARGIN: 0.82,       // ...within this fraction of the half field of view
  CROSS: 0.75,             // heading: within this many radians of square-on to the view line (so the arc reads side-on)
  PIT_R: 0.86,             // leap ends stay within this fraction of the cloud sea's wall radius
  TREE_R: 1700,            // and this far from the Lumen Tree trunk (inside its cloud keep-out the clouds sink)
  SPECIES: [               // row in the atlas, pick weight, size factor
    { id: 'pipwing', row: 0, w: 3, s: 0.85 },
    { id: 'lumenkite', row: 1, w: 3, s: 1.0 },
    { id: 'heartfin', row: 2, w: 1.5, s: 1.15 },
    { id: 'glasslance', row: 3, w: 2, s: 1.05 },
    { id: 'rimsprite', row: 4, w: 2, s: 0.95 }
  ],
  ATLAS: 'assets/fx/skyfish_atlas.png', FRAMES: 8, ROWS: 5, CELL: [128, 96], TEX: [1024, 512],
  GLIDE_FRAME: 6,          // the atlas frame with the wings spread widest (held while gliding)
  FLAP_FPS: [18, 13],      // wing-beat frame rate on take-off / before the dive
  GLIDE: [0.30, 0.66],     // the stretch of the arc (0..1) spent gliding
  SQUASH: 0.06,            // card squash with the beat
  PITCH_MAX: 1.15,         // radians: the steepest the nose turns
  DRAG: 0.16,              // horizontal ease: a little quicker out of the cloud than into it
  FOG_K: 0.55,             // share of the scene haze applied (the cloud sea itself is unfogged)
  PUFF: { SIZE: 1.25, GROW: 1.7, LIFE: 1.5, RISE: 30, OP: 0.95, WISPS: 2, WISP_SIZE: 0.8, WISP_LIFE: 1.0 }, // size x the fish card; wisps trail the fish briefly
  SHOW_R: 12000,           // camera within this of the Hollow centre
  RENDER_ORDER: 2,         // fish before the mist banks (so a nearer bank veils them); puffs after
  SEED: 0, T0: 0           // tests pin these
};
const SkyFish = (() => {
  const C = SKYFISH_CFG, TAU = Math.PI * 2;
  let on = C.ON, built = false, root = null, plane = null, atlas = null, puffTex = null, fish = [], puffs = [], shown = false, lastT = 0, frameN = 0, under = false, leaps = 0, maxAir = 0;
  const U = { fogC: null, fogN: { value: 1e5 }, fogF: { value: 2e5 }, fogK: { value: C.FOG_K }, tint: { value: 1 }, lit: null, shade: null };
  let seed = (C.SEED >>> 0) || ((Math.random() * 4294967296) >>> 0); const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const rr = (a) => a[0] + (a[1] - a[0]) * rnd(), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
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
      const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS_FISH, transparent: true, depthWrite: true, toneMapped: false, fog: false });
      const mesh = new THREE.Mesh(plane, m); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = C.RENDER_ORDER; mesh.name = 'skyFish_' + i; root.add(mesh);
      fish.push({ mesh, u, st: 0, wait: rr(C.FIRST_S), t: 0, T: 1, sx: 0, sz: 0, ex: 0, ez: 0, y0: 0, y1: 0, top0: 0, top1: 0, H: 0, size: 100, row: 0, ph: 0, above: false, wisps: 0, id: '' }); }
    for (let i = 0; i < C.PUFFS; i++) { const u = common(); u.tP = { value: puffTex }; u.uOp = { value: 0 }; u.uLit = U.lit; u.uShade = U.shade; u.uUV.value.set(0, 0, 1, 1);
      const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS_PUFF, transparent: true, depthWrite: false, toneMapped: false, fog: false });
      const mesh = new THREE.Mesh(plane, m); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 12; mesh.name = 'skyPuff_' + i; root.add(mesh);
      puffs.push({ mesh, u, t: 0, life: 1, x: 0, y: 0, z: 0, s: 1, grow: 1, rise: 0, op: 0, live: false }); }
  }
  // the cloud ocean's wall radius at an angle (CreviceMist's sea sheet), and the highest visible cloud top at a point
  function wallR(x, z) { const S = CreviceMist.sheets && CreviceMist.sheets[0]; if (!S) return 0; const n = S.Rs.length, a = ((Math.atan2(z, x) + TAU) % TAU) / TAU * n, i0 = Math.floor(a) % n, i1 = (i0 + 1) % n, f = a - Math.floor(a); return S.Rs[i0] * (1 - f) + S.Rs[i1] * f; }
  function topY(x, z) { if (typeof CreviceMist.topY === 'function') { const y = CreviceMist.topY(x, z); if (y != null) return y; } const y = CreviceMist.surfaceY(x, z); return y == null ? null : y; }
  function okSpot(x, z) { const R = wallR(x, z); if (!R || Math.hypot(x, z) > R * C.PIT_R) return false; const T = typeof W !== 'undefined' && W && W.heartwood; if (T && Math.hypot(x - T.x, z - T.y) < C.TREE_R) return false; return true; }
  function pickSpecies() { let tot = 0; for (const s of C.SPECIES) tot += s.w; let k = rnd() * tot; for (const s of C.SPECIES) { k -= s.w; if (k <= 0) return s; } return C.SPECIES[0]; }
  // place a leap: start and end on the cloud tops, far from the camera, mostly inside the view, heading roughly square-on to the view line
  function launch(F, cam) { const cp = cam.position, e = cam.matrixWorld.elements; let fx = -e[8], fz = -e[10]; const fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl;
    const halfH = Math.atan(Math.tan((cam.fov || 40) * Math.PI / 360) * (cam.aspect || 0.5));
    for (let k = 0; k < 16; k++) { const inV = rnd() < C.IN_VIEW, a = inV ? (rnd() * 2 - 1) * halfH * C.VIEW_MARGIN : rnd() * TAU, ca = Math.cos(a), sa = Math.sin(a), dx = fx * ca - fz * sa, dz = fx * sa + fz * ca;
      let dHi = C.MAX_DIST; while (dHi > C.MIN_DIST && !okSpot(cp.x + dx * dHi, cp.z + dz * dHi)) dHi -= 200; if (dHi <= C.MIN_DIST) continue; // the far wall along this line
      const d = C.MIN_DIST + (dHi - C.MIN_DIST) * (0.25 + 0.75 * rnd()), mx = cp.x + dx * d, mz = cp.z + dz * d;
      const hd = Math.atan2(dz, dx) + (rnd() < 0.5 ? 1 : -1) * (Math.PI / 2 + (rnd() * 2 - 1) * C.CROSS), run = rr(C.RUN), hx = Math.cos(hd) * run * 0.5, hz = Math.sin(hd) * run * 0.5;
      const sx = mx - hx, sz = mz - hz, ex = mx + hx, ez = mz + hz;
      if (Math.hypot(sx - cp.x, sz - cp.z) < C.MIN_DIST || Math.hypot(ex - cp.x, ez - cp.z) < C.MIN_DIST || !okSpot(sx, sz) || !okSpot(ex, ez)) continue;
      const t0 = topY(sx, sz), t1 = topY(ex, ez); if (t0 == null || t1 == null) continue;
      // raise the apex so the arc itself does not tunnel through a taller bank between its start and end (the test flags anything more than 300 wu under the local top)
      const y0 = t0 - C.SUB, y1 = t1 - C.SUB; let H = rr(C.HEIGHT);
      for (let i = 1; i <= 8; i++) { const u = i / 9, sm = u + C.DRAG * u * (1 - u), x = sx + (ex - sx) * sm, z = sz + (ez - sz) * sm, tp = topY(x, z); if (tp == null) continue;
        const need = (tp - C.PATH_CLEAR - (y0 + (y1 - y0) * u)) / (4 * u * (1 - u)) - C.SUB; if (need > H) H = need; }
      if (H > C.HEIGHT[1] * 1.6) continue;
      // the apex has to clear the cloud hills between the camera and the leap (else the whole leap hides behind a ridge and only the puffs show): raise it a little if not
      let seen = false; const my = (t0 + t1) / 2 - C.SUB / 2;
      for (let tries = 0; tries < 4 && !seen; tries++, H *= 1.25) { const ay = my + H; seen = true;
        for (let i = 1; i <= C.SIGHT_N; i++) { const f = i / (C.SIGHT_N + 1), x = cp.x + (mx - cp.x) * f, z = cp.z + (mz - cp.z) * f, y = cp.y + (ay - cp.y) * f, tp = topY(x, z); if (tp != null && y < tp + C.SIGHT_CLEAR) { seen = false; break; } } }
      if (!seen) continue;
      const sp = pickSpecies(); F.sx = sx; F.sz = sz; F.ex = ex; F.ez = ez; F.top0 = t0; F.top1 = t1; F.y0 = t0 - C.SUB; F.y1 = t1 - C.SUB; F.H = H / 1.25; F.size = rr(C.SIZE) * sp.s; F.row = sp.row; F.id = sp.id;
      // airtime above the cloud top is DUR_S; the arc starts SUB under it, so stretch the total to keep that
      F.T = rr(C.DUR_S) * 1.18; F.t = 0; F.st = 1; F.ph = rnd() * C.FRAMES; F.above = false; F.wisps = 0; F.mesh.visible = true; leaps++; return true; }
    return false; }
  function puffAt(x, y, z, size, life, rise, op) { let P = null; for (const q of puffs) if (!q.live) { P = q; break; } if (!P) { let o = -1; for (const q of puffs) if (q.t / q.life > o) { o = q.t / q.life; P = q; } }
    P.live = true; P.t = 0; P.life = life; P.x = x; P.y = y; P.z = z; P.s = size; P.rise = rise; P.op = op; P.mesh.visible = true; P.u.uRot.value = (rnd() - 0.5) * 0.3; P.u.uFlip.value = rnd() < 0.5 ? 1 : -1; }
  // arc position at u (0..1): horizontal with a little drag, vertical a ballistic parabola through the two cloud tops
  const arc = { x: 0, y: 0, z: 0, s: 0 };
  function at(F, u) { const s = u + C.DRAG * u * (1 - u); arc.s = s; arc.x = F.sx + (F.ex - F.sx) * s; arc.z = F.sz + (F.ez - F.sz) * s; arc.y = F.y0 + (F.y1 - F.y0) * u + 4 * (F.H + C.SUB) * u * (1 - u); return arc; }
  function hideAll() { for (const F of fish) { F.mesh.visible = false; F.st = 0; F.wait = rr(C.FIRST_S); } for (const P of puffs) { P.live = false; P.mesh.visible = false; } }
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
    if (!root.parent) o.scene.add(root);
    if (!shown) { root.visible = true; shown = true; }
    // shared look: haze, night dim, the cloud sea's live light colours for the puffs
    const fg = o.scene.fog; if (fg) { U.fogC.value.copy(fg.color); U.fogN.value = fg.near; U.fogF.value = fg.far; } else if (o.sky) U.fogC.value.copy(o.sky); U.tint.value = 1 - 0.55 * (o.night || 0);
    const S0 = CreviceMist.sheets[0]; if (S0) { const mu = S0.m.uniforms; U.lit.value.copy(mu.uLit.value); U.shade.value.copy(mu.uShade.value); }
    const cam = o.camera, e = cam.matrixWorld.elements, rx = e[0], ry = e[1], rz = e[2], ux = e[4], uy = e[5], uz = e[6];
    let air = 0;
    for (const F of fish) {
      if (F.st === 0) { F.wait -= dt; if (F.wait <= 0 && !launch(F, cam)) F.wait = 0.3; if (F.st === 0) continue; }
      F.t += dt; const u = F.t / F.T; if (u >= 1) { F.st = 0; F.mesh.visible = false; F.wait = rr(C.GAP_S); continue; }
      air++;
      const p = at(F, u), x = p.x, y = p.y, z = p.z, s = p.s, surf = F.top0 + (F.top1 - F.top0) * s;
      const du = 0.004, q = at(F, Math.min(1, u + du)), vx = (q.x - x) * rx + (q.y - y) * ry + (q.z - z) * rz, vy = (q.x - x) * ux + (q.y - y) * uy + (q.z - z) * uz;
      F.mesh.position.set(x, y, z);
      // break the cloud top: a puff and a couple of trailing wisps on the way out, a puff on the way in
      const above = y > surf; if (above !== F.above) { if (F.t > 0.05) puffAt(x, surf, z, F.size * C.PUFF.SIZE * (above ? 1 : 1.15), C.PUFF.LIFE, C.PUFF.RISE, C.PUFF.OP); F.above = above; }
      if (above && F.wisps < C.PUFF.WISPS && y - surf > F.size * (0.35 + 0.55 * F.wisps)) { puffAt(x, y - F.size * 0.25, z, F.size * C.PUFF.WISP_SIZE * (1 - 0.25 * F.wisps), C.PUFF.WISP_LIFE, C.PUFF.RISE * 0.4, C.PUFF.OP * 0.7); F.wisps++; }
      // face the way it travels (the art faces left) and pitch with the arc
      const sg = vx >= 0 ? 1 : -1, rot = clamp(Math.atan2(vy * sg, Math.abs(vx) + 1e-6), -C.PITCH_MAX, C.PITCH_MAX); F.u.uFlip.value = -sg; F.u.uRot.value = rot;
      // wings: flutter out of the cloud, glide spread over the top, flutter again into the dive
      const g0 = C.GLIDE[0], g1 = C.GLIDE[1]; let fr;
      if (u < g0) { F.ph += dt * C.FLAP_FPS[0]; fr = Math.floor(F.ph) % C.FRAMES; if (u > g0 - 0.06) fr = C.GLIDE_FRAME; }
      else if (u < g1) { fr = C.GLIDE_FRAME; F.ph = C.GLIDE_FRAME; }
      else { F.ph += dt * C.FLAP_FPS[1]; fr = Math.floor(F.ph) % C.FRAMES; }
      const beat = fr === C.GLIDE_FRAME ? 0 : Math.sin((F.ph / C.FRAMES) * TAU), sq = 1 + C.SQUASH * beat;
      const cw = C.CELL[0] / C.TEX[0], ch = C.CELL[1] / C.TEX[1]; F.u.uUV.value.set(fr * cw, 1 - (F.row + 1) * ch, cw, ch);
      F.u.uSize.value.set(F.size / sq, F.size * (C.CELL[1] / C.CELL[0]) * sq);
    }
    maxAir = Math.max(maxAir, air);
    for (const P of puffs) { if (!P.live) continue; P.t += dt; const k = P.t / P.life; if (k >= 1) { P.live = false; P.mesh.visible = false; continue; }
      const gr = 1 - Math.pow(1 - k, 2.2), sc = P.s * (0.45 + (C.PUFF.GROW - 0.45) * gr); P.mesh.position.set(P.x, P.y + P.rise * gr + sc * 0.30, P.z);
      P.u.uSize.value.set(sc, sc * 0.78); P.u.uOp.value = P.op * sstep(0, 0.07, k) * (1 - sstep(0.35, 1, k)); }
  }
  const info = () => ({ built, on: on && C.ON, shown, pool: fish.length, puffs: puffs.length, air: fish.filter((F) => F.st === 1).length, live: puffs.filter((P) => P.live).length, leaps, maxAir, species: fish.filter((F) => F.st === 1).map((F) => F.id) });
  function force(n) { let k = 0; for (const F of fish) { if (k >= (n || 1)) break; if (F.st === 0) { F.wait = 0.001 + k * 0.6; k++; } } return k; }
  return { tick, info, force, CFG: C, setEnabled: (b) => { on = !!b; if (!on) { hideAll(); if (root) root.visible = false; shown = false; } }, get enabled() { return on && C.ON; }, get group() { return root; } };
})();

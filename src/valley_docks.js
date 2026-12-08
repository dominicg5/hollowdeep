/* =====================================================================
   VALLEY FISHING DOCKS (Dominic t1266u: "The smaller crevices for the three fishing spots in the valley need one small dock in three equal distance areas").
   One small timber pier at each of the three valley fishing sinkholes (FishSites: Emberwound, Hushwood, Mirrorlake Docks). Each pier lies on the same side of its
   sinkhole - the side facing the middle of the world - so the three are spaced like the three crevices themselves. It runs from the walkable lip straight out over
   the opening toward the sinkhole's centre, in the Hollow fishing docks' look (src/fishing_docks.js), scaled down: a plank deck with joists and rim beams, square
   posts with X cross-bracing dropping into the cloud below, moss and a few hanging vines along the edges, and one short lantern post on the lip beside the foot.
   No railings and no invisible rail / lamp colliders: the whole deck is free to stand on. The deck is walkable (Explore hAt / nav), catches taps (M3.unproject ->
   ray), is exempt from the sinkholes' slide guard (push), and counts as standing at its site (Fishing.where). The fishing stand is near the outer end, and she faces
   the sinkhole's centre there (faceCentre), so the cast and the line go toward the centre.
   Local frame per dock (metres): origin = the sinkhole centre, u = out along the dock away from the centre (the foot is at small u, the end at large u), v = sideways.
   ===================================================================== */
const VALLEY_DOCKS_CFG = {
  ON: true,
  M: 6.35,                   // map units per metre
  SIDE: 'world_centre',      // each dock is on the side of its sinkhole that faces the middle of the world (same relative spot on every crevice)
  FOOT_IN_M: 4.5,            // the deck starts this far (m) outside the opening's edge, on the walkable lip
  END_IN_M: 7.0,             // the deck ends this far (m) inside the opening's edge
  WIDTH_M: 5.0,              // deck width (m)
  STAND_BACK_M: 1.3,         // the fishing stand is this far (m) back from the outer end
  DECK_T: 0.26, LIFT: 0.22,  // plank thickness; deck top above the highest lip ground under the foot (m)
  POST_W: 0.5, BRACE_W: 0.2, POST_DEPTH_M: 34, // posts drop this far (m) below the deck, into the cloud
  NAV_PAD: 0.3, TAP_PAD: 1.2,
  CUT_PAD_M: 0.15,           // the ground cut under the deck reaches this far (m) past the plank edges
  LAMP: { u_from_foot: 1.6, v: 3.3, w: 0.5, h: 1.1, box: 0.32, boxH: 0.4, capW: 0.56, capH: 0.34 },
  MOSS: { patches: 14, vines: 16, vineLen: [1.2, 3.6], seed: 23 },
  BUILD_R: 3600, SHOW_R: 6000,
  COL: { wood: [0.60, 0.47, 0.31], post: [0.42, 0.33, 0.25], dark: [0.28, 0.22, 0.17], moss: [0.31, 0.46, 0.17], lamp: 0xffd88a },
};
const ValleyDocks = (() => {
  const C = VALLEY_DOCKS_CFG, WS = C.M, TAU = Math.PI * 2;
  let D = null, root = null, mats = null;
  function ensure() { if (D) return D; if (typeof FishSites === 'undefined' || typeof M3 === 'undefined' || !M3.meshH || typeof W === 'undefined' || !W || !W.hTerms) return null;
    D = [];
    for (const s of FishSites.TABLE) { if (s.kind !== 'sinkhole') continue;
      const a = Math.atan2(-s.y, -s.x); // toward the middle of the world
      const Ux = -Math.cos(a), Uy = -Math.sin(a); // u grows from the foot toward the centre
      const d = { id: 'vdock_' + s.id, site: s.id, s, a, ox: s.x, oy: s.y, Ux, Uy, Vx: -Uy, Vy: Ux };
      const rEdge = s.hw / WS; d.u0 = rEdge + C.FOOT_IN_M; d.u1 = rEdge - C.END_IN_M; d.hw = C.WIDTH_M / 2;
      let g = -1e9; for (let u = d.u0 + 0.5; u <= d.u0 + 5; u += 0.75) for (let v = -d.hw; v <= d.hw; v += d.hw / 2) { const [x, , z] = world(d, u, v, 0); g = Math.max(g, M3.meshH(x, z)); }
      d.h0 = g + C.LIFT * WS; d.cx = s.x + Ux * ((d.u0 + d.u1) / 2) * WS; d.cy = s.y + Uy * ((d.u0 + d.u1) / 2) * WS; d.reach = (d.u0 + 8) * WS;
      D.push(d); }
    return D; }
  const world = (d, u, v, y) => [d.ox + (d.Ux * u + d.Vx * v) * WS, d.h0 + (y || 0) * WS, d.oy + (d.Uy * u + d.Vy * v) * WS];
  const local = (d, x, y) => { const dx = x - d.ox, dy = y - d.oy; return [(dx * d.Ux + dy * d.Uy) / WS, (dx * d.Vx + dy * d.Vy) / WS]; };
  // inside the deck rectangle (u from u1 (end) to u0 (foot)); pad shrinks it
  function inDeck(d, u, v, pad) { return u >= d.u1 + pad && u <= d.u0 - pad && Math.abs(v) <= d.hw - pad; }
  function deckAt(x, y) { if (!C.ON || !ensure()) return null; for (const d of D) { if (Math.abs(x - d.cx) > d.reach || Math.abs(y - d.cy) > d.reach) continue; const [u, v] = local(d, x, y); if (inDeck(d, u, v, 0)) return d.h0; } return null; }
  const walkable = (x, y) => { if (!C.ON || !ensure()) return false; for (const d of D) { if (Math.abs(x - d.cx) > d.reach || Math.abs(y - d.cy) > d.reach) continue; const [u, v] = local(d, x, y); if (inDeck(d, u, v, C.NAV_PAD)) return true; } return false; };
  function dockOf(x, y) { if (!C.ON || !ensure()) return null; for (const d of D) { if (Math.abs(x - d.cx) > d.reach || Math.abs(y - d.cy) > d.reach) continue; const [u, v] = local(d, x, y); if (inDeck(d, u, v, 0)) return d; } return null; }
  // the fishing stand: near the outer end, on the centre line; face = toward the sinkhole centre
  function stand(site) { if (!C.ON || !ensure()) return null; const d = D.find((q) => q.site === site || (FishSites.get(site) && FishSites.get(site).id === q.site)); if (!d) return null; const [x, , y] = world(d, d.u1 + C.STAND_BACK_M, 0, 0); return { x, y, face: Math.atan2(d.s.x - x, d.s.y - y), site: d.site }; }
  const stands = () => (C.ON && ensure() ? D.map((d) => stand(d.site)) : []);
  // turn her to face the centre of the sinkhole whose dock she stands on (true when she was on one)
  function faceCentre() { try { const h = Explore.here(); if (!h) return false; const d = dockOf(h[0], h[1]); if (!d) return false; const G = CharView.st.gnd; if (!G) return false; G.face = Math.atan2(d.s.x - h[0], d.s.y - h[1]); return true; } catch (e) { return false; } }
  // ---- taps: ray vs the deck plane
  function ray(ox, oy, oz, dx, dy, dz, tMax, pad) { if (!C.ON || !ensure()) return null; let best = null; pad = pad != null ? pad : C.TAP_PAD;
    for (const d of D) { if (!d.g || !d.g.visible) continue; if (dy >= 0) continue; const t = (d.h0 - oy) / dy; if (!(t > 0) || (tMax != null && t > tMax) || (best && t >= best.t)) continue;
      const x = ox + dx * t, z = oz + dz * t, [u, v] = local(d, x, z); if (!inDeck(d, u, v, -pad)) continue;
      const uc = Math.max(d.u1, Math.min(d.u0, u)), vc = Math.max(-d.hw, Math.min(d.hw, v)), [wx, , wz] = world(d, uc, vc, 0); best = { t, x: wx, z: wz, y: d.h0, dock: d.id }; }
    return best; }
  // a tap on the drop beside a plank, pulled onto the plank
  function snapWalk(x, y, maxD) { if (!C.ON || !ensure()) return null; maxD = maxD != null ? maxD : 6 * WS; let best = null, bd = maxD;
    for (const d of D) { const [u, v] = local(d, x, y); if (inDeck(d, u, v, C.NAV_PAD)) return [x, y];
      const uc = Math.max(d.u1 + C.NAV_PAD, Math.min(d.u0 - C.NAV_PAD, u)), vc = Math.max(-d.hw + C.NAV_PAD, Math.min(d.hw - C.NAV_PAD, v)); const [wx, , wz] = world(d, uc, vc, 0), dd = Math.hypot(wx - x, wz - y); if (dd < bd) { bd = dd; best = [wx, wz]; } }
    return best; }
  // the sinkhole guard (FishSites.push): a body on a valley dock is on planks, not sliding into the opening
  function push(x, y, r) { if (typeof FishSites === 'undefined') return null; if (deckAt(x, y) != null) return null; return FishSites.push(x, y, r); }
  // ---- walk grid: the deck's cells walk at deck height (after FishSites.nav blocked the opening)
  function nav(cls, h, nx, ny, REG, Cc) { if (!C.ON || !ensure()) return 0; let n = 0;
    for (const d of D) { const R = d.reach, i0 = Math.max(0, Math.floor((d.cx - R - REG.X0) / Cc)), i1 = Math.min(nx - 1, Math.ceil((d.cx + R - REG.X0) / Cc)), j0 = Math.max(0, Math.floor((d.cy - R - REG.Y0) / Cc)), j1 = Math.min(ny - 1, Math.ceil((d.cy + R - REG.Y0) / Cc));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = REG.X0 + i * Cc, y = REG.Y0 + j * Cc, [u, v] = local(d, x, y); if (!inDeck(d, u, v, C.NAV_PAD)) continue; const k = j * nx + i; cls[k] = 1; h[k] = d.h0; n++; } }
    return n; }
  // ---- geometry (same beam / texture approach as the Hollow fishing docks)
  function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
  const mkBuf = () => ({ p: [], n: [], c: [], uv: [], i: [] });
  function finish(b, mat, name) { if (!b.i.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); g.setIndex(b.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.name = name; return m; }
  function beam(b, p0, p1, w, t, c0, c1, uvk) { const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2], L = Math.hypot(dx, dy, dz); if (L < 1e-4) return; const ax = dx / L, ay = dy / L, az = dz / L;
    let ux = 0, uy = 1, uz = 0; if (Math.abs(ay) > 0.95) { ux = 1; uy = 0; uz = 0; }
    let sx = uy * az - uz * ay, sy = uz * ax - ux * az, sz = ux * ay - uy * ax; const sl = Math.hypot(sx, sy, sz) || 1; sx /= sl; sy /= sl; sz /= sl;
    const tx = ay * sz - az * sy, ty = az * sx - ax * sz, tz = ax * sy - ay * sx; c1 = c1 || c0; const hw = w / 2, ht = t / 2, k = uvk || 0.4;
    const pt = (e, s, q) => { const P = e ? p1 : p0; return [P[0] + sx * hw * s + tx * ht * q, P[1] + sy * hw * s + ty * ht * q, P[2] + sz * hw * s + tz * ht * q]; };
    const F = [[[[0, -1, -1], [0, 1, -1], [1, 1, -1], [1, -1, -1]], [-tx, -ty, -tz], w], [[[0, -1, 1], [1, -1, 1], [1, 1, 1], [0, 1, 1]], [tx, ty, tz], w], [[[0, -1, -1], [1, -1, -1], [1, -1, 1], [0, -1, 1]], [-sx, -sy, -sz], t], [[[0, 1, -1], [0, 1, 1], [1, 1, 1], [1, 1, -1]], [sx, sy, sz], t], [[[0, -1, -1], [0, -1, 1], [0, 1, 1], [0, 1, -1]], [-ax, -ay, -az], 0], [[[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]], [ax, ay, az], 0]];
    for (const [cs, nn, dim] of F) { const o = b.p.length / 3; cs.forEach(([e, s, q]) => { const P = pt(e, s, q), cc = e ? c1 : c0; b.p.push(P[0], P[1], P[2]); b.n.push(nn[0], nn[1], nn[2]); b.c.push(cc[0], cc[1], cc[2]);
        if (dim) b.uv.push(e * L / WS * k, (dim === w ? (s + 1) / 2 : (q + 1) / 2) * dim / WS * k); else b.uv.push((s + 1) / 2 * w / WS * k, (q + 1) / 2 * t / WS * k); }); b.i.push(o, o + 1, o + 2, o, o + 2, o + 3); } }
  function pyr(b, c, r, h, col) { const base = [[c[0] - r, c[1], c[2] - r], [c[0] + r, c[1], c[2] - r], [c[0] + r, c[1], c[2] + r], [c[0] - r, c[1], c[2] + r]], pk = [c[0], c[1] + h, c[2]]; for (let i = 0; i < 4; i++) { const p = base[i], q = base[(i + 1) % 4]; const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = pk[0] - p[0], vy = pk[1] - p[1], vz = pk[2] - p[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; const o = b.p.length / 3; for (const P of [p, q, pk]) { b.p.push(P[0], P[1], P[2]); b.n.push(nx / l, ny / l, nz / l); b.c.push(col[0], col[1], col[2]); b.uv.push(0, 0); } b.i.push(o, o + 1, o + 2); } }
  function tex(kind) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    if (kind === 'plank') { for (let y = 0; y < 8; y++) { const v = 150 + R() * 70 | 0; g.fillStyle = `rgb(${v},${v * 0.84 | 0},${v * 0.64 | 0})`; g.fillRect(0, y * 16, 128, 16); for (let k = 0; k < 14; k++) { const q = 120 + R() * 120 | 0; g.fillStyle = `rgba(${q},${q * 0.82 | 0},${q * 0.6 | 0},.45)`; g.fillRect(R() * 128, y * 16 + R() * 15, 20 + R() * 60, 1); } g.fillStyle = 'rgba(40,26,14,.7)'; g.fillRect(0, y * 16, 128, 1.5); if (R() < 0.5) { g.fillStyle = 'rgba(40,26,14,.8)'; g.fillRect(R() * 120, y * 16, 1.5, 16); } } }
    else if (kind === 'moss') { g.clearRect(0, 0, 128, 128); for (let k = 0; k < 90; k++) { const x = 10 + R() * 108, y = 128 - R() * R() * 110, c = R() < 0.5 ? [58, 104, 38] : [86, 134, 48]; g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; g.beginPath(); g.ellipse(x, y, 8 + R() * 10, 5 + R() * 6, R() * 3, 0, 7); g.fill(); } }
    else { g.clearRect(0, 0, 128, 128); for (let st = 0; st < 5; st++) { const x0 = 12 + st * 26 + R() * 8; g.strokeStyle = '#2f5a22'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, 0); for (let y = 0; y <= 128; y += 16) g.lineTo(x0 + Math.sin(y * 0.1 + st) * 4, y); g.stroke(); for (let y = 6; y < 128; y += 9) { g.fillStyle = R() < 0.5 ? '#4f8a30' : '#3c7226'; g.beginPath(); g.ellipse(x0 + (R() - 0.5) * 12, y, 5.5, 3.2, R() * 3, 0, 7); g.fill(); } } }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 2; return t; }
  function glowTex() { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); }
  function makeMats() { if (mats) return mats; const gt = glowTex(); mats = { wood: new THREE.MeshLambertMaterial({ map: tex('plank'), vertexColors: true, side: THREE.DoubleSide }), leaf: new THREE.MeshLambertMaterial({ map: tex('vine'), vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide }), moss: new THREE.MeshLambertMaterial({ map: tex('moss'), vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide }), lamp: new THREE.MeshBasicMaterial({ color: C.COL.lamp }), gt }; return mats; }
  function buildDock(d, meshH) { const g = new THREE.Group(); g.name = d.id; const M = makeMats(), CO = C.COL, r = rng(C.MOSS.seed + Math.round(d.a * 100)), wood = mkBuf(), leaf = mkBuf(), moss = mkBuf(), lamp = mkBuf();
    const WP = (u, v, y) => world(d, u, v, y), TH = C.DECK_T, jit = (c, a) => { const k = 1 + (r() - 0.5) * a; return [c[0] * k, c[1] * k, c[2] * k]; };
    const um = (d.u0 + d.u1) / 2;
    // deck planks (the plank texture runs across the deck: beam axis along v), joists, rim beams along both sides and across the end
    beam(wood, WP(um, -d.hw, -TH / 2), WP(um, d.hw, -TH / 2), (d.u0 - d.u1) * WS, TH * WS, jit(CO.wood, 0.08), null, 0.6);
    for (let u = d.u1 + 1; u < d.u0; u += 2.4) beam(wood, WP(u, -d.hw + 0.1, -TH - 0.16), WP(u, d.hw - 0.1, -TH - 0.16), 0.24 * WS, 0.28 * WS, CO.dark);
    for (const v of [-d.hw + 0.12, d.hw - 0.12]) beam(wood, WP(d.u1, v, -TH - 0.1), WP(d.u0, v, -TH - 0.1), 0.34 * WS, 0.5 * WS, jit(CO.post, 0.1));
    beam(wood, WP(d.u1 + 0.12, -d.hw, -TH - 0.1), WP(d.u1 + 0.12, d.hw, -TH - 0.1), 0.34 * WS, 0.5 * WS, jit(CO.post, 0.1));
    // support posts: pairs near the end and midway, X-braced across the deck
    const pu = [d.u1 + 0.6, (d.u1 + d.s.hw / WS) / 2 + 0.3].filter((u, i, A) => i === 0 || Math.abs(u - A[0]) > 2.2);
    const bot = d.h0 - C.POST_DEPTH_M * WS, mist = [0.78, 0.86, 0.93], fade = (c, t) => [c[0] + (mist[0] - c[0]) * t, c[1] + (mist[1] - c[1]) * t, c[2] + (mist[2] - c[2]) * t];
    for (const u of pu) { for (const v of [-d.hw + 0.35, d.hw - 0.35]) { const a = WP(u, v, -TH - 0.3), b = [a[0], bot, a[2]]; beam(wood, a, b, C.POST_W * WS, C.POST_W * WS, jit(CO.post, 0.12), fade(CO.post, 0.85), 0.25); }
      const lv = [2.2, 8, 15, 23]; for (let q = 0; q + 1 < lv.length; q++) { const ya = -TH - 0.3 - lv[q], yb = -TH - 0.3 - lv[q + 1], c0 = fade(CO.post, Math.min(0.85, lv[q] / 30));
        beam(wood, WP(u, -d.hw + 0.35, ya), WP(u, d.hw - 0.35, yb), C.BRACE_W * WS, C.BRACE_W * WS, c0); beam(wood, WP(u, d.hw - 0.35, ya), WP(u, -d.hw + 0.35, yb), C.BRACE_W * WS, C.BRACE_W * WS, c0); }
      if (pu.length > 1 && u === pu[0]) { const u2 = pu[1]; for (const v of [-d.hw + 0.35, d.hw - 0.35]) { const ya = -TH - 0.3 - 2.2, yb = -TH - 0.3 - 8, c0 = fade(CO.post, 0.1); beam(wood, WP(u, v, ya), WP(u2, v, yb), C.BRACE_W * WS, C.BRACE_W * WS, c0); beam(wood, WP(u2, v, ya), WP(u, v, yb), C.BRACE_W * WS, C.BRACE_W * WS, c0); } } }
    // one short lantern post on the lip beside the foot (off the deck, no collider)
    const LP = C.LAMP, lu = d.u0 + LP.u_from_foot, lv2 = LP.v; { const [lx, , lz] = WP(lu, lv2, 0), lh = (meshH(lx, lz) - d.h0) / WS;
      beam(wood, WP(lu, lv2, lh - 0.08), WP(lu, lv2, lh + LP.h), LP.w * WS, LP.w * WS, jit(CO.post, 0.1));
      const lc = WP(lu, lv2, lh + LP.h + LP.boxH * 0.5); beam(lamp, [lc[0], lc[1] - LP.boxH * 0.5 * WS, lc[2]], [lc[0], lc[1] + LP.boxH * 0.5 * WS, lc[2]], LP.box * WS, LP.box * WS, [1, 0.85, 0.5]);
      pyr(wood, WP(lu, lv2, lh + LP.h + LP.boxH), LP.capW * 0.5 * WS, LP.capH * WS, CO.dark);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.gt, color: new THREE.Color(1, 0.78, 0.42), transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sp.position.set(lc[0], lc[1], lc[2]); sp.scale.setScalar(3.0 * WS); sp.name = 'valleyDockLampGlow'; g.add(sp); d.glow = sp; }
    // moss and vines along the two long edges and the end
    const edgePt = () => { const e = r(); if (e < 0.4) return [d.u1 + r() * (d.u0 - d.u1), -d.hw]; if (e < 0.8) return [d.u1 + r() * (d.u0 - d.u1), d.hw]; return [d.u1, (r() * 2 - 1) * d.hw]; };
    for (let i = 0; i < C.MOSS.patches; i++) { const [u, v] = edgePt(), c = WP(u + (r() - 0.5) * 0.3, v + (r() - 0.5) * 0.3, -0.02), s = (0.5 + r() * 0.6) * WS, hh = s * (0.45 + r() * 0.3), col = jit([0.8, 0.95, 0.72], 0.3), yw = r() * Math.PI;
      for (let k = 0; k < 2; k++) { const a = yw + k * Math.PI / 2, dx = Math.cos(a) * s / 2, dz = Math.sin(a) * s / 2, o = moss.p.length / 3; [[-1, 0, 0, 0], [1, 0, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]].forEach(([sx, yy, uu, vv]) => { moss.p.push(c[0] + dx * sx, c[1] + yy * hh, c[2] + dz * sx); moss.n.push(0, 1, 0); moss.c.push(col[0], col[1], col[2]); moss.uv.push(uu, vv); }); moss.i.push(o, o + 1, o + 2, o, o + 2, o + 3); } }
    for (let i = 0; i < C.MOSS.vines; i++) { const [u, v] = edgePt(), len = (C.MOSS.vineLen[0] + r() * (C.MOSS.vineLen[1] - C.MOSS.vineLen[0])) * WS, top = WP(u, v, -0.1), ang = r() * Math.PI, w = (0.4 + r() * 0.3) * WS, dx = Math.cos(ang) * w / 2, dz = Math.sin(ang) * w / 2, base = leaf.p.length / 3, col = jit([0.85, 0.95, 0.8], 0.3);
      [[-1, 0], [1, 0], [1, -len], [-1, -len]].forEach(([sx, yy]) => { leaf.p.push(top[0] + dx * sx, top[1] + yy, top[2] + dz * sx); leaf.n.push(0, 1, 0); leaf.c.push(col[0], col[1], col[2]); });
      leaf.uv.push(0, 0, 1, 0, 1, 1, 0, 1); leaf.i.push(base, base + 1, base + 2, base, base + 2, base + 3); }
    for (const m of [finish(wood, M.wood, 'valleyDockWood'), finish(leaf, M.leaf, 'valleyDockFoliage'), finish(moss, M.moss, 'valleyDockMoss'), finish(lamp, M.lamp, 'valleyDockLamp')]) if (m) { m.castShadow = false; m.receiveShadow = true; g.add(m); }
    return g; }
  // (t1270u) tell the terrain shader where the deck footprints are, so the ground under the planks is cut (map3d uVD / uVDr)
  let uniDone = false;
  function syncUniforms() { if (uniDone) return; const U = M3.terrainU && M3.terrainU(); if (!U || !U.uVD) return; D.forEach((d, i) => { if (i > 2) return; U.uVD.value[i].set(d.ox, d.oy, d.Ux, d.Uy); U.uVDr.value[i].set(Math.min(d.u0, d.u1) - C.CUT_PAD_M, Math.max(d.u0, d.u1) + C.CUT_PAD_M, d.hw + C.CUT_PAD_M, 1); }); uniDone = true; }
  function tick(o) { if (!C.ON || !o || !o.scene || !o.camera || typeof THREE === 'undefined') return; if (!ensure()) return; const cp = o.camera.position; syncUniforms();
    if (!root) { root = new THREE.Group(); root.name = 'valleyDocks'; o.scene.add(root); } else if (!root.parent) o.scene.add(root);
    for (const d of D) { const dist = Math.hypot(cp.x - d.cx, cp.z - d.cy);
      if (!d.g && dist < C.BUILD_R) { try { d.g = buildDock(d, o.meshH || M3.meshH); root.add(d.g); } catch (e) { d.g = null; d.err = String(e && e.message || e); console.warn('ValleyDocks build failed', d.err); } }
      if (d.g) d.g.visible = dist < C.SHOW_R; } }
  // she casts on a valley dock: face the centre of its sinkhole
  if (typeof window !== 'undefined') window.addEventListener('hd:fishing', (e) => { const p = e && e.detail; if (!p || p.phase === 'stop') return; if (p.site === 'hollow_docks') return; faceCentre(); });
  return { CFG: C, ensure, list: () => ensure() || [], deckAt, walkable, dockOf, stand, stands, faceCentre, ray, snapWalk, push, nav, tick, world, local };
})();

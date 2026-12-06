/* =====================================================================
   FISHING DOCKS (Dominic 4 Dec, approved via Art: "3 of these docks going out into the Hollow crevice, equal distance apart"). Three weathered timber piers
   round the Hollow rim, 120 deg apart, each starting on a dirt-and-grass bank with grey rocks and reaching out over the drop toward the centre, from Art's approved
   concept (fishing_dock_v4_1_hero): a plank walkway, a wide stair up to a high square main deck (barrel, crate, coiled rope), a second stair down to a
   lower side deck, thick square posts with X cross-bracing dropping into the clouds, moss and hanging vines, glowing lantern posts, and a teal glow rising through the cloud.
   Every number is in DOCKS_CFG below (local metres: u = out from the rim toward the Hollow centre, v = sideways, y = up from the walkway).
   The docks are WALKABLE: Explore asks FishDocks.deckAt(x, y) for the deck height (hAt), FishDocks.nav() paints the walkway, stairs and decks into the walk grid (the bank end
   lies on the rim's own walkable ground, so it joins the rim walk), FishDocks.cols() are invisible collision circles along the old rail line (she cannot step off; the visible railing is off), and FishDocks.hit() keeps trees, rocks and ore
   off the footprint. Look and cost: one merged wood mesh, one foliage mesh, one lantern mesh and a few glow sprites per dock (about 8k triangles each), no lights, built lazily
   when the camera is near (FishDocks.tick, once per frame from M3.render) and hidden when it is far. The Lumen Tree (CREVICE_MIST_CFG.KEEP) is far from all three: DOCKS_CFG.KEEP
   checks it. Public API: tick(o), deckAt(x, y), ray(o, d) (taps: M3.unproject asks it so a tap on a plank lands on the plank), nav(cls, h, nx, ny, REG, C), cols(), hit(x, y, pad), list(), info(), CFG.
   ===================================================================== */
const DOCKS_CFG = {
  ON: true,
  M: 6.35,                    // map units per metre
  COUNT: 3, START_DEG: 32,    // dock k stands at START_DEG + k * 360 / COUNT degrees round the Hollow: 120 deg apart; 32 / 152 / 272 clear of every house, the Lumen Tree's trunk and every one of its roots
  KEEP: { TREE_MIN_U: 1400, ROOT_MIN_U: 300, HOME_MIN_U: 260 }, // the closest a dock may come to the Heartwood's trunk and to a house (map units); test/docks.js checks both
  BUILD_R: 4200, SHOW_R: 6500, // map units: built when the camera is nearer than BUILD_R to a dock, hidden past SHOW_R
  NAV_PAD: 0.3, TAP_PAD: 0.35, TAP_PAD_WALK: 1.4, SNAP_M: 14, // TAP_PAD m: depth-test / tight hits; TAP_PAD_WALK: generous tap picking (Dominic t1067u); SNAP_M: clamp a near-miss / void tap onto the nearest walkable plank
            // m: the walk grid keeps this far in from a deck's edge (a strip must stay >= 3.6 m wide so the 2.5 m cells join 4-connected at any angle)
  DECK_T: 0.3, BANK_LIFT: 0.3, // plank thickness (m); the walkway sits this far (m) above the highest ground under its bank end
  POST_BOTTOM_Y: 845,         // world height the posts end at (inside the cloud sea: CreviceMist sea top ~ 834)
  // the walkable parts (local metres). deck = level; stair = a ramp along `axis` from h[0] to h[1] (visible steps, walked as a smooth ramp). rim = the rim line, u = 0.
  PARTS: [
    { id: 'apron', kind: 'stair', u: [-18, -14],  v: [-2.3, 2.3], h: [-0.3, 0], axis: 'u', steps: 3 },
    { id: 'walk',  kind: 'deck',  u: [-14, 12],   v: [-2.3, 2.3], h: [0, 0] },
    { id: 'stair', kind: 'stair', u: [12, 18],    v: [-2.9, 2.9], h: [0, 2.6], axis: 'u', steps: 12 },
    { id: 'main',  kind: 'deck',  u: [18, 27.5],  v: [-4.5, 4.5], h: [2.6, 2.6] },
    { id: 'side',  kind: 'stair', u: [21.4, 26.2], v: [4.5, 9.5],  h: [2.6, 0.3], axis: 'v', steps: 10 },
    { id: 'low',   kind: 'deck',  u: [20, 28],    v: [9.5, 15],   h: [0.3, 0.3] },
  ],
  PATH: { u: [-36, -16], w: 4.2 }, // the dirt track across the bank to the walkway's foot
  SHOW_RAILS: false,          // Dominic 4 Dec 13:40 CST: "Docks look good but remove the railing". The RAILS polylines stay as invisible collision so she cannot walk off.
  RAIL_H: 1.05, RAIL_POST_STEP: 2.4, // m: post height and spacing, used only when SHOW_RAILS is on
  RAIL_COL_R: 0.3, RAIL_COL_STEP: 0.45, // m: invisible collision circles along each RAILS polyline (radius, spacing)
  // edge polylines of [u, v] (height follows the part under them; gaps are the stair mouths). Used for collision, moss and vines; drawn only if SHOW_RAILS.
  RAILS: [
    [[-17.6, -2.3], [12, -2.3]], [[-17.6, 2.3], [12, 2.3]], [[12, -2.3], [12, -2.9]], [[12, 2.3], [12, 2.9]],
    [[12, -2.9], [18, -2.9]], [[12, 2.9], [18, 2.9]],
    [[18, -4.5], [18, -2.9]], [[18, 2.9], [18, 4.5]],
    [[18, -4.5], [27.5, -4.5]], [[27.5, -4.5], [27.5, 4.5]], [[27.5, 4.5], [26.2, 4.5]], [[21.4, 4.5], [18, 4.5]],
    [[21.4, 4.5], [21.4, 9.5]], [[26.2, 4.5], [26.2, 9.5]],
    [[20, 9.5], [21.4, 9.5]], [[26.2, 9.5], [28, 9.5]], [[20, 9.5], [20, 15]], [[20, 15], [28, 15]], [[28, 15], [28, 9.5]],
  ],
  // support posts [u, v] (square timbers, top just under the deck, bottom in the cloud), X-braced to every aligned neighbour within BRACE_SPAN
  POSTS: [[3, -2.1], [3, 2.1], [8, -2.1], [8, 2.1], [12.6, -2.7], [12.6, 2.7], [15.2, -2.7], [15.2, 2.7],
          [18.3, -4.2], [18.3, 4.2], [22.8, -4.2], [22.8, 4.2], [27.2, -4.2], [27.2, 4.2],
          [20.4, 9.9], [27.6, 9.9], [20.4, 14.6], [27.6, 14.6], [21.6, 7.1], [26, 7.1]],
  POST_W: 0.7, BRACE_W: 0.26, BRACE_SPAN: 5.6, BRACE_DEPTHS: [2.6, 11, 22, 36, 54], // m below the deck for each X-brace level
  // lantern posts as in fishing_dock_v4_1_hero: four short thick posts with a pyramid cap and a glowing lamp. They stand on the bank grass and inset on the decks, not on a rail (Art, 4 Dec: drop the lamp posts that sat on the railings).
  LAMPS: [[-16.2, -3.9], [26.6, -3.7], [19.0, 3.7], [26.6, 13.9]], // bank grass left of the walkway foot; main deck far-left corner; main deck near-right corner; lower deck far-outer corner
  LAMP: { w: 0.58, h: 1.22, box: 0.36, boxH: 0.44, capW: 0.64, capH: 0.40, glow: 1.48, colR: 0.32 }, // m: post size/height, lantern box, pyramid cap, glow height, collision radius
  PROPS: { barrel: [26.3, -3.2], crate: [26.3, -1.7], rope: [24.0, -2.4] },
  MOSS: { patches: 64, vines: 88, vineLen: [1.6, 5.2], seed: 11 },
  GLOW: { colour: [0.12, 0.85, 0.72], depths: [12, 26, 44, 66, 92], size: [34, 48, 64, 84, 110], op: [0.85, 0.8, 0.7, 0.55, 0.4] }, // teal sprites under the deck, metres below it
  COL: { wood: [0.60, 0.47, 0.31], post: [0.42, 0.33, 0.25], dark: [0.28, 0.22, 0.17], moss: [0.31, 0.46, 0.17], dirt: [0.18, 0.125, 0.075], rock: [0.21, 0.21, 0.21], mist: [0.78, 0.86, 0.93], rope: [0.72, 0.6, 0.38], lamp: 0xffd88a, tealUnder: [0.1, 0.5, 0.45] },
  ROCKS: [[-17.5, 4.4, 1.7], [-14.5, -4.8, 1.2], [-22, -3.8, 1.9], [-12, 6, 1.0], [-26, 3.6, 1.3]], // [u, v, size m]: grey boulders on the bank
};
const FishDocks = (() => {
  const C = DOCKS_CFG, WS = C.M, TAU = Math.PI * 2;
  let D = null, root = null, tris = 0, mats = null, built = 0, lastNight = 0;
  // ---- placement: each dock's rim point, axes and base height, resolved once the world exists
  function ensure() { if (D) return D; if (typeof hollowR !== 'function' || typeof W === 'undefined' || !W || !W.hTerms || typeof M3 === 'undefined' || !M3.meshH) return null;
    D = []; for (let k = 0; k < C.COUNT; k++) { const deg = C.START_DEG + k * 360 / C.COUNT, a = deg * Math.PI / 180, R = hollowR(a), d = { k, id: 'dock' + (k + 1), deg, a, ox: Math.cos(a) * R, oy: Math.sin(a) * R, Ux: -Math.cos(a), Uy: -Math.sin(a), Vx: Math.sin(a), Vy: -Math.cos(a) };
      let g = -1e9; for (let u = -18; u <= 2; u += 1) for (let v = -2.4; v <= 2.4; v += 1.2) g = Math.max(g, M3.meshH(d.ox + (d.Ux * u + d.Vx * v) * WS, d.oy + (d.Uy * u + d.Vy * v) * WS));
      d.h0 = g + C.BANK_LIFT * WS; d.cx = d.ox + (d.Ux * 7 + d.Vx * 5) * WS; d.cy = d.oy + (d.Uy * 7 + d.Vy * 5) * WS; d.reach = 34 * WS; D.push(d); }
    return D; }
  const world = (d, u, v, y) => [d.ox + (d.Ux * u + d.Vx * v) * WS, d.h0 + (y || 0) * WS, d.oy + (d.Uy * u + d.Vy * v) * WS];
  const local = (d, x, y) => { const dx = x - d.ox, dy = y - d.oy; return [(dx * d.Ux + dy * d.Uy) / WS, (dx * d.Vx + dy * d.Vy) / WS]; };
  // height (m, above the dock's base) of a part at local (u, v), or null if outside it; pad shrinks the part
  function partH(P, u, v, pad) { if (u < P.u[0] + pad || u > P.u[1] - pad || v < P.v[0] + pad || v > P.v[1] - pad) return null; if (P.kind === 'deck') return P.h[0]; const t = P.axis === 'v' ? (v - P.v[0]) / (P.v[1] - P.v[0]) : (u - P.u[0]) / (P.u[1] - P.u[0]); return P.h[0] + (P.h[1] - P.h[0]) * Math.max(0, Math.min(1, t)); }
  function localH(u, v, pad) { for (const P of C.PARTS) { const h = partH(P, u, v, pad || 0); if (h != null) return h; } return null; }
  // the same, but eroded: the point must have deck on all sides within pad (the union's outer edge shrinks by pad; seams between parts stay open so the walk grid joins there)
  function innerH(u, v, pad) { const h = localH(u, v, 0); if (h == null) return null; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) if (localH(u + a * pad, v + b * pad, 0) == null) return null; return h; }
  // ---- walking: deck height under a point (world units), or null
  function deckAt(x, y) { if (!C.ON || !D) return null; for (const d of D) { if (Math.abs(x - d.cx) > d.reach || Math.abs(y - d.cy) > d.reach) continue; const [u, v] = local(d, x, y), h = localH(u, v, 0); if (h != null) return d.h0 + h * WS; } return null; }
  // ---- taps: the nearest walkable plank a camera ray meets (Dominic 4 Dec: "I can't seem to tap on the dock to walk on it" - M3.unproject marched the ray against the terrain only,
  //      so a tap on a deck over the drop fell straight through to the cloud / crevice floor far below and she walked somewhere else). Only docks that are built and shown catch taps.
  //      Analytic: each deck is a level plane and each stair a sloped plane in the dock's local frame; TAP_PAD (m) forgives taps just past a plank's edge. Returns { t, x, z, y, dock, part } or null.
  // nearest walkable point on a plank within maxD world units of (x, y), or null. A tap just past an edge or into the pad strip is pulled onto the walk grid (NAV_PAD inside the part) so goTo does not snap to the ground under the lip.
  function snapWalk(x, y, maxD) { if (!C.ON || !ensure()) return null; maxD = maxD != null ? maxD : (C.SNAP_M || 14) * WS; let best = null, bestD = maxD;
    for (const d of D) { if (Math.abs(x - d.cx) > d.reach + maxD || Math.abs(y - d.cy) > d.reach + maxD) continue; const [u, v] = local(d, x, y);
      if (innerH(u, v, C.NAV_PAD) != null) return [x, y];
      for (const P of C.PARTS) { const pad = C.NAV_PAD + 0.2, uc = Math.max(P.u[0] + pad, Math.min(P.u[1] - pad, u)), vc = Math.max(P.v[0] + pad, Math.min(P.v[1] - pad, v));
        if (innerH(uc, vc, C.NAV_PAD) == null) continue; const [wx, , wz] = world(d, uc, vc, 0), dd = Math.hypot(wx - x, wz - y); if (dd < bestD) { bestD = dd; best = [wx, wz]; } } }
    return best; }
    function ray(ox, oy, oz, dx, dy, dz, tMax, pad) { if (!C.ON || !D) return null; let best = null; pad = pad != null ? pad : (C.TAP_PAD || 0);
    for (const d of D) { if (!d.g || !d.g.visible) continue; const [u0, v0] = local(d, ox, oz), y0 = (oy - d.h0) / WS, du = (dx * d.Ux + dz * d.Uy) / WS, dv = (dx * d.Vx + dz * d.Vy) / WS, dyl = dy / WS;
      for (const P of C.PARTS) { let t; if (P.kind === 'deck') { if (dyl >= 0) continue; t = (P.h[0] - y0) / dyl; } else { const s0 = P.axis === 'v' ? v0 : u0, ds = P.axis === 'v' ? dv : du, a0 = P.axis === 'v' ? P.v[0] : P.u[0], a1 = P.axis === 'v' ? P.v[1] : P.u[1], b = (P.h[1] - P.h[0]) / (a1 - a0), den = dyl - b * ds; if (Math.abs(den) < 1e-9) continue; t = (P.h[0] + b * (s0 - a0) - y0) / den; }
        if (!(t > 0) || (tMax != null && t > tMax) || (best && t >= best.t)) continue; const u = u0 + du * t, v = v0 + dv * t; if (u < P.u[0] - pad || u > P.u[1] + pad || v < P.v[0] - pad || v > P.v[1] + pad) continue;
        // a tap in the pad strip lands on the nearest point of the plank itself
        const uc = Math.max(P.u[0], Math.min(P.u[1], u)), vc = Math.max(P.v[0], Math.min(P.v[1], v)), [x, , z] = world(d, uc, vc, 0); best = { t, x, z, y: oy + dy * t, dock: d.id, part: P.id }; } }
    return best; }
  function hit(x, y, pad) { if (!C.ON || !ensure()) return false; pad = pad || 0; const pm = pad / WS; for (const d of D) { if (Math.abs(x - d.cx) > d.reach + 400 + pad || Math.abs(y - d.cy) > d.reach + 400 + pad) continue; const [u, v] = local(d, x, y);
      for (const P of C.PARTS) if (u > P.u[0] - pm - 1 && u < P.u[1] + pm + 1 && v > P.v[0] - pm - 1 && v < P.v[1] + pm + 1) return true;
      if (u > C.PATH.u[0] - pm && u < C.PATH.u[1] + pm && Math.abs(v) < C.PATH.w / 2 + pm + 2) return true; for (const r of C.ROCKS) if (Math.hypot(u - r[0], v - r[1]) < r[2] + pm + 1) return true; } return false; }
  // the walk grid: every cell whose centre is inside a part (shrunk NAV_PAD so her body stays on the planks) is walkable at deck height (class 1: ordinary running ground, not a bridge)
  function nav(cls, h, nx, ny, REG, Cc, mask) { if (!C.ON || !ensure()) return 0; let n = 0;
    for (const d of D) { const R = d.reach + 100, i0 = Math.max(0, Math.floor((d.cx - R - REG.X0) / Cc)), i1 = Math.min(nx - 1, Math.ceil((d.cx + R - REG.X0) / Cc)), j0 = Math.max(0, Math.floor((d.cy - R - REG.Y0) / Cc)), j1 = Math.min(ny - 1, Math.ceil((d.cy + R - REG.Y0) / Cc));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = REG.X0 + i * Cc, y = REG.Y0 + j * Cc, [u, v] = local(d, x, y), hh = innerH(u, v, C.NAV_PAD); if (hh == null) continue; const k = j * nx + i; cls[k] = 1; h[k] = d.h0 + hh * WS; if (mask) mask[k] = 1; n++; } }
    return n; }
  // ---- invisible edge collision (circles of radius RAIL_COL_R, every RAIL_COL_STEP): she cannot step off a deck. The visible railing is off (SHOW_RAILS).
  let COLS = null;
  function cols() { if (COLS) return COLS; if (!C.ON || !ensure()) return []; COLS = []; for (const d of D) { for (const run of C.RAILS) for (let i = 0; i + 1 < run.length; i++) { const [u0, v0] = run[i], [u1, v1] = run[i + 1], L = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.ceil(L / C.RAIL_COL_STEP));
        for (let q = 0; q <= n; q++) { const t = q / n, [x, , z] = world(d, u0 + (u1 - u0) * t, v0 + (v1 - v0) * t, 0); COLS.push({ x, y: z, r: C.RAIL_COL_R * WS, key: 'dockrail' }); } } for (const [u, v] of C.LAMPS) { const [x, , z] = world(d, u, v, 0); COLS.push({ x, y: z, r: C.LAMP.colR * WS, key: 'docklamp' }); } } return COLS; }
  // ---- geometry: one merged, vertex-coloured mesh per material per dock
  function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
  function mkBuf() { return { p: [], n: [], c: [], uv: [], i: [] }; }
  function finish(b, mat, name) { if (!b.i.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); g.setIndex(b.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.name = name; m.frustumCulled = true; tris += b.i.length / 3; return m; }
  const cl = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // a box along p0 -> p1 (world units), cross-section w x t (units), colours c0 at p0 and c1 at p1; uvk = texture repeats per metre
  function beam(b, p0, p1, w, t, c0, c1, uvk) { const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2], L = Math.hypot(dx, dy, dz); if (L < 1e-4) return; const ax = dx / L, ay = dy / L, az = dz / L;
    let ux = 0, uy = 1, uz = 0; if (Math.abs(ay) > 0.95) { ux = 1; uy = 0; uz = 0; }
    let sx = uy * az - uz * ay, sy = uz * ax - ux * az, sz = ux * ay - uy * ax; const sl = Math.hypot(sx, sy, sz) || 1; sx /= sl; sy /= sl; sz /= sl;
    const tx = ay * sz - az * sy, ty = az * sx - ax * sz, tz = ax * sy - ay * sx; c1 = c1 || c0; const hw = w / 2, ht = t / 2, k = uvk || 0.4;
    const pt = (e, s, q) => { const P = e ? p1 : p0; return [P[0] + sx * hw * s + tx * ht * q, P[1] + sy * hw * s + ty * ht * q, P[2] + sz * hw * s + tz * ht * q]; };
    // each face: four [e, s, q] corners, its normal, and the extents its uv spans (along the beam, across the face)
    const F = [[[[0, -1, -1], [0, 1, -1], [1, 1, -1], [1, -1, -1]], [-tx, -ty, -tz], w], [[[0, -1, 1], [1, -1, 1], [1, 1, 1], [0, 1, 1]], [tx, ty, tz], w], [[[0, -1, -1], [1, -1, -1], [1, -1, 1], [0, -1, 1]], [-sx, -sy, -sz], t], [[[0, 1, -1], [0, 1, 1], [1, 1, 1], [1, 1, -1]], [sx, sy, sz], t], [[[0, -1, -1], [0, -1, 1], [0, 1, 1], [0, 1, -1]], [-ax, -ay, -az], 0], [[[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]], [ax, ay, az], 0]];
    for (const [cs, nn, dim] of F) { const o = b.p.length / 3; cs.forEach(([e, s, q], i) => { const P = pt(e, s, q), cc = e ? c1 : c0; b.p.push(P[0], P[1], P[2]); b.n.push(nn[0], nn[1], nn[2]); b.c.push(cc[0], cc[1], cc[2]);
        if (dim) b.uv.push(e * L / WS * k, (dim === w ? (s + 1) / 2 : (q + 1) / 2) * dim / WS * k); else b.uv.push((s + 1) / 2 * w / WS * k, (q + 1) / 2 * t / WS * k); }); b.i.push(o, o + 1, o + 2, o, o + 2, o + 3); } }
  // a vertical/axis-aligned box centred at a world point (sizes in units), optional yaw about up
  function block(b, c, sx, sy, sz, yaw, col, uvk) { const cs = Math.cos(yaw || 0), sn = Math.sin(yaw || 0), hx = sx / 2 * cs, hz = sx / 2 * sn; beam(b, [c[0] - hx, c[1], c[2] - hz], [c[0] + hx, c[1], c[2] + hz], sz, sy, col, col, uvk); }
  function pyr(b, c, r, h, col) { const base = [[c[0] - r, c[1], c[2] - r], [c[0] + r, c[1], c[2] - r], [c[0] + r, c[1], c[2] + r], [c[0] - r, c[1], c[2] + r]], pk = [c[0], c[1] + h, c[2]]; for (let i = 0; i < 4; i++) { const p = base[i], q = base[(i + 1) % 4], ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = pk[0] - p[0], vy = pk[1] - p[1], vz = pk[2] - p[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const o = b.p.length / 3; for (const P of [p, q, pk]) { b.p.push(P[0], P[1], P[2]); b.n.push(nx, ny, nz); b.c.push(col[0], col[1], col[2]); b.uv.push(0, 0); } b.i.push(o, o + 1, o + 2); } }
  function cyl(b, c, r, h, seg, col, c2) { const base = b.p.length / 3; c2 = c2 || col; for (let i = 0; i <= seg; i++) { const a = i / seg * TAU, cx = Math.cos(a), sz = Math.sin(a); for (const [yy, cc] of [[0, col], [h, c2]]) { b.p.push(c[0] + cx * r, c[1] + yy, c[2] + sz * r); b.n.push(cx, 0, sz); b.c.push(cc[0], cc[1], cc[2]); b.uv.push(i / seg * 2, yy / h); } }
    for (let i = 0; i < seg; i++) { const q = base + i * 2; b.i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    const cap = b.p.length / 3; b.p.push(c[0], c[1] + h, c[2]); b.n.push(0, 1, 0); b.c.push(c2[0], c2[1], c2[2]); b.uv.push(0.5, 0.5); for (let i = 0; i < seg; i++) { const a = i / seg * TAU; b.p.push(c[0] + Math.cos(a) * r, c[1] + h, c[2] + Math.sin(a) * r); b.n.push(0, 1, 0); b.c.push(c2[0], c2[1], c2[2]); b.uv.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5); }
    for (let i = 0; i < seg; i++) b.i.push(cap, cap + 1 + i, cap + 1 + (i + 1) % seg); }
  function torus(b, c, R, r, n, m, col) { const base = b.p.length / 3; for (let i = 0; i <= n; i++) { const a = i / n * TAU; for (let j = 0; j <= m; j++) { const t = j / m * TAU, cr = R + r * Math.cos(t), nx = Math.cos(a) * Math.cos(t), ny = Math.sin(t), nz = Math.sin(a) * Math.cos(t), k = 0.78 + 0.22 * Math.sin(i * 1.3 + j * 0.9);
        b.p.push(c[0] + Math.cos(a) * cr, c[1] + r * Math.sin(t), c[2] + Math.sin(a) * cr); b.n.push(nx, ny, nz); b.c.push(col[0] * k, col[1] * k, col[2] * k); b.uv.push(i / n * 4, j / m); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = base + i * (m + 1) + j, bb = a + m + 1; b.i.push(a, bb, a + 1, a + 1, bb, bb + 1); } }
  function tex(kind) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    if (kind === 'plank') { for (let y = 0; y < 8; y++) { const v = 150 + R() * 70 | 0; g.fillStyle = `rgb(${v},${v * 0.84 | 0},${v * 0.64 | 0})`; g.fillRect(0, y * 16, 128, 16); for (let k = 0; k < 14; k++) { const q = 120 + R() * 120 | 0; g.fillStyle = `rgba(${q},${q * 0.82 | 0},${q * 0.6 | 0},.45)`; g.fillRect(R() * 128, y * 16 + R() * 15, 20 + R() * 60, 1); } g.fillStyle = 'rgba(40,26,14,.7)'; g.fillRect(0, y * 16, 128, 1.5); if (R() < 0.5) { g.fillStyle = 'rgba(40,26,14,.8)'; g.fillRect(R() * 120, y * 16, 1.5, 16); } if (R() < 0.35) { g.fillStyle = 'rgba(50,32,18,.6)'; g.beginPath(); g.ellipse(R() * 128, y * 16 + 8, 3, 2, 0, 0, 7); g.fill(); } } }
    else if (kind === 'moss') { g.clearRect(0, 0, 128, 128); for (let k = 0; k < 90; k++) { const x = 10 + R() * 108, y = 128 - R() * R() * 110, a = 0.5 + R() * 0.5, c = R() < 0.5 ? [58, 104, 38] : [86, 134, 48]; g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; g.beginPath(); g.ellipse(x, y, 8 + R() * 10, 5 + R() * 6, R() * 3, 0, 7); g.fill(); } g.fillStyle = 'rgba(30,60,20,.5)'; for (let k = 0; k < 20; k++) g.fillRect(R() * 128, 100 + R() * 28, 2, 4); }
    else { g.clearRect(0, 0, 128, 128); for (let st = 0; st < 5; st++) { const x0 = 12 + st * 26 + R() * 8; g.strokeStyle = '#2f5a22'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, 0); for (let y = 0; y <= 128; y += 16) g.lineTo(x0 + Math.sin(y * 0.1 + st) * 4, y); g.stroke(); for (let y = 6; y < 128; y += 9) { g.fillStyle = R() < 0.5 ? '#4f8a30' : '#3c7226'; g.beginPath(); g.ellipse(x0 + (R() - 0.5) * 12, y, 5.5, 3.2, R() * 3, 0, 7); g.fill(); } } }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 2; return t; }
  function glowTex() { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(cv); return t; }
  function makeMats() { if (mats) return mats; const gt = glowTex(); mats = { wood: new THREE.MeshLambertMaterial({ map: tex('plank'), vertexColors: true, side: THREE.DoubleSide }), leaf: new THREE.MeshLambertMaterial({ map: tex('vine'), vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide }), moss: new THREE.MeshLambertMaterial({ map: tex('moss'), vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide }), lamp: new THREE.MeshBasicMaterial({ color: C.COL.lamp }), ground: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), gt,
      glow: (col, op, add) => new THREE.SpriteMaterial({ map: gt, color: new THREE.Color(col[0], col[1], col[2]), transparent: true, opacity: op, blending: add === false ? THREE.NormalBlending : THREE.AdditiveBlending, depthWrite: false, fog: false }) }; return mats; }
  function buildDock(d, meshH) { const g = new THREE.Group(); g.name = d.id; const M = makeMats(), CO = C.COL, r = rng(C.MOSS.seed + d.k * 31), wood = mkBuf(), leaf = mkBuf(), lamp = mkBuf(), gnd = mkBuf(), moss = mkBuf();
    const WP = (u, v, y) => world(d, u, v, y), TH = C.DECK_T, mist = CO.mist, fade = (c, t) => [c[0] + (mist[0] - c[0]) * t, c[1] + (mist[1] - c[1]) * t, c[2] + (mist[2] - c[2]) * t], jit = (c, a) => { const k = 1 + (r() - 0.5) * a; return [c[0] * k, c[1] * k, c[2] * k]; };
    // decks and stairs
    for (const P of C.PARTS) { const w = P.axis === 'v' ? P.u[1] - P.u[0] : P.v[1] - P.v[0], len = P.axis === 'v' ? P.v[1] - P.v[0] : P.u[1] - P.u[0], mid = [(P.u[0] + P.u[1]) / 2, (P.v[0] + P.v[1]) / 2];
      if (P.kind === 'deck') { const h = P.h[0]; beam(wood, WP(P.u[0], mid[1], h - TH / 2), WP(P.u[1], mid[1], h - TH / 2), (P.v[1] - P.v[0]) * WS, TH * WS, jit(CO.wood, 0.1), null, 0.6);
        // joists under the deck, a rim beam round it
        for (let u = P.u[0] + 1; u < P.u[1]; u += 3) beam(wood, WP(u, P.v[0] + 0.1, h - TH - 0.18), WP(u, P.v[1] - 0.1, h - TH - 0.18), 0.28 * WS, 0.3 * WS, CO.dark);
        for (const v of [P.v[0] + 0.12, P.v[1] - 0.12]) beam(wood, WP(P.u[0], v, h - TH - 0.1), WP(P.u[1], v, h - TH - 0.1), 0.4 * WS, 0.55 * WS, jit(CO.post, 0.1)); }
      else { const n = P.steps, ax = P.axis; const pt = (t, o, y) => ax === 'u' ? WP(P.u[0] + (P.u[1] - P.u[0]) * t, mid[1] + o, y) : WP(mid[0] + o, P.v[0] + (P.v[1] - P.v[0]) * t, y);
        for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, hh = P.h[0] + (P.h[1] - P.h[0]) * (t0 + t1) / 2, a = pt(t0, 0, hh - 0.09), bb = pt(t1, 0, hh - 0.09); beam(wood, a, bb, (ax === 'u' ? w : w) * WS * 0.96, 0.18 * WS, jit(CO.wood, 0.14), null, 0.6); }
        for (const o of [-w / 2 + 0.15, w / 2 - 0.15]) beam(wood, pt(0, o, P.h[0] - 0.42), pt(1, o, P.h[1] - 0.42), 0.3 * WS, 0.42 * WS, jit(CO.post, 0.08)); } }
    // visible guard rails: posts every RAIL_POST_STEP, a top rail and a mid rail. Off unless SHOW_RAILS. Lanterns are built separately, on the decks and bank as in the v4.1 sheet.
    if (C.SHOW_RAILS) for (const run of C.RAILS) for (let i = 0; i + 1 < run.length; i++) { const [u0, v0] = run[i], [u1, v1] = run[i + 1], L = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(L / C.RAIL_POST_STEP)), at = (t) => { const u = u0 + (u1 - u0) * t, v = v0 + (v1 - v0) * t; let h = localH(u, v, 0); if (h == null) h = localH(u + (u1 - u0) * 0.02, v + (v1 - v0) * 0.02, 0); if (h == null) h = localH(u - (u1 - u0) * 0.02, v - (v1 - v0) * 0.02, 0); return [u, v, h == null ? 0 : h]; };
      let pr = null; for (let q = 0; q <= n; q++) { const [u, v, h] = at(q / n), top = WP(u, v, h + C.RAIL_H), mid = WP(u, v, h + C.RAIL_H * 0.5), bot = WP(u, v, h - 0.05);
        beam(wood, bot, top, 0.28 * WS, 0.28 * WS, jit(CO.post, 0.1)); if (pr) { beam(wood, pr[0], top, 0.24 * WS, 0.17 * WS, CO.wood); beam(wood, pr[1], mid, 0.16 * WS, 0.12 * WS, CO.post); } pr = [top, mid]; } }
    // support posts to the cloud, X-braced to each aligned neighbour
    const bot = C.POST_BOTTOM_Y, P0 = C.POSTS.map(([u, v]) => { const h = localH(u, v, 0) != null ? localH(u, v, 0) : 0; return [u, v, h - TH - 0.45]; });
    for (const [u, v, y] of P0) { const a = WP(u, v, y), b = [a[0], bot, a[2]]; beam(wood, a, b, C.POST_W * WS, C.POST_W * WS, jit(CO.post, 0.12), fade(CO.post, 0.88), 0.25); }
    for (let i = 0; i < P0.length; i++) for (let j = i + 1; j < P0.length; j++) { const A = P0[i], B = P0[j], du = Math.abs(A[0] - B[0]), dv = Math.abs(A[1] - B[1]); if (!((du < 0.05 && dv < C.BRACE_SPAN && dv > 0.5) || (dv < 0.05 && du < C.BRACE_SPAN && du > 0.5))) continue;
      const lv = C.BRACE_DEPTHS; for (let q = 0; q < lv.length; q++) { const ya = Math.min(A[2], B[2]) - lv[q], c0 = fade(CO.post, Math.min(0.85, lv[q] / 70)); if (ya * WS + d.h0 < bot) break; beam(wood, WP(A[0], A[1], ya), WP(B[0], B[1], ya), C.BRACE_W * WS, C.BRACE_W * WS, c0);
        if (q + 1 < lv.length) { const yb = Math.min(A[2], B[2]) - lv[q + 1], c1 = fade(CO.post, Math.min(0.85, lv[q + 1] / 70)); if (yb * WS + d.h0 < bot) continue; beam(wood, WP(A[0], A[1], ya), WP(B[0], B[1], yb), C.BRACE_W * WS * 0.8, C.BRACE_W * WS * 0.8, c0, c1); beam(wood, WP(B[0], B[1], ya), WP(A[0], A[1], yb), C.BRACE_W * WS * 0.8, C.BRACE_W * WS * 0.8, c0, c1); } } }
    // props on the main deck: barrel, crate, coiled rope
    const mainH = C.PARTS.find((p) => p.id === 'main').h[0], B = WP(...C.PROPS.barrel, mainH), Cr = WP(...C.PROPS.crate, mainH), Rp = WP(...C.PROPS.rope, mainH);
    cyl(wood, B, 0.46 * WS, 0.95 * WS, 12, [0.55, 0.38, 0.22], [0.5, 0.35, 0.2]); for (const y of [0.18, 0.75]) cyl(wood, [B[0], B[1] + y * WS, B[2]], 0.485 * WS, 0.07 * WS, 12, [0.2, 0.17, 0.14]);
    block(wood, [Cr[0], Cr[1] + 0.42 * WS, Cr[2]], 0.84 * WS, 0.84 * WS, 0.84 * WS, 0.35, [0.63, 0.46, 0.28], 1); for (const s of [-1, 1]) block(wood, [Cr[0], Cr[1] + 0.42 * WS, Cr[2]], 0.9 * WS, 0.1 * WS, 0.9 * WS, 0.35, CO.dark, 1), void s;
    torus(wood, [Rp[0], Rp[1] + 0.11 * WS, Rp[2]], 0.5 * WS, 0.1 * WS, 18, 6, CO.rope); torus(wood, [Rp[0], Rp[1] + 0.3 * WS, Rp[2]], 0.42 * WS, 0.1 * WS, 16, 6, CO.rope); torus(wood, [Rp[0], Rp[1] + 0.48 * WS, Rp[2]], 0.3 * WS, 0.09 * WS, 14, 6, CO.rope);
    // lantern posts (v4.1): a short thick post on the deck or bank grass, a warm lamp box, a pyramid cap
    const lamps = [], LP = C.LAMP; for (const [u, v] of C.LAMPS) { let h = localH(u, v, 0); if (h == null) { const [x, , z] = WP(u, v, 0); h = (meshH(x, z) - d.h0) / WS; }
      beam(wood, WP(u, v, h - 0.08), WP(u, v, h + LP.h), LP.w * WS, LP.w * WS, jit(CO.post, 0.1));
      const lc = WP(u, v, h + LP.glow); beam(lamp, [lc[0], lc[1] - LP.boxH * 0.5 * WS, lc[2]], [lc[0], lc[1] + LP.boxH * 0.5 * WS, lc[2]], LP.box * WS, LP.box * WS, [1, 0.85, 0.5]);
      const capB = WP(u, v, h + LP.glow + LP.boxH * 0.5); pyr(wood, capB, LP.capW * 0.5 * WS, LP.capH * WS, CO.dark); lamps.push(lc); }
    // moss along the deck edges, hanging vines
    const edges = []; for (const run of C.RAILS) for (let i = 0; i + 1 < run.length; i++) edges.push([run[i], run[i + 1]]);
    const along = () => { const [A, Bq] = edges[Math.floor(r() * edges.length)], t = r(), u = A[0] + (Bq[0] - A[0]) * t, v = A[1] + (Bq[1] - A[1]) * t, h = localH(u, v, 0); return h == null ? null : [u, v, h]; };
    for (let i = 0; i < C.MOSS.patches; i++) { const q = along(); if (!q) continue; const c = WP(q[0] + (r() - 0.5) * 0.3, q[1] + (r() - 0.5) * 0.3, q[2] - 0.02), s = (0.55 + r() * 0.7) * WS, hh = s * (0.45 + r() * 0.3), col = jit([0.8, 0.95, 0.72], 0.3), yw = r() * Math.PI;
      for (let k = 0; k < 2; k++) { const a = yw + k * Math.PI / 2, dx = Math.cos(a) * s / 2, dz = Math.sin(a) * s / 2, o = moss.p.length / 3; [[-1, 0, 0, 0], [1, 0, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]].forEach(([sx, yy, uu, vv]) => { moss.p.push(c[0] + dx * sx, c[1] + yy * hh, c[2] + dz * sx); moss.n.push(0, 1, 0); moss.c.push(col[0], col[1], col[2]); moss.uv.push(uu, vv); }); moss.i.push(o, o + 1, o + 2, o, o + 2, o + 3); } }
    for (let i = 0; i < C.MOSS.vines; i++) { const q = along(); if (!q) continue; const len = (C.MOSS.vineLen[0] + r() * (C.MOSS.vineLen[1] - C.MOSS.vineLen[0])) * WS, top = WP(q[0], q[1], q[2] - 0.1), ang = r() * Math.PI, w = (0.45 + r() * 0.3) * WS, dx = Math.cos(ang) * w / 2, dz = Math.sin(ang) * w / 2, base = leaf.p.length / 3, col = jit([0.85, 0.95, 0.8], 0.3);
      const rep = Math.max(1, len / WS / 3); [[-1, 0, 0, 0], [1, 0, 1, 0], [1, -len, 1, rep], [-1, -len, 0, rep]].forEach(([sx, yy, uu, vv]) => { leaf.p.push(top[0] + dx * sx, top[1] + yy, top[2] + dz * sx); leaf.n.push(0, 1, 0); leaf.c.push(col[0], col[1], col[2]); leaf.uv.push(uu, 1 - vv * 0); });
      leaf.uv.splice(leaf.uv.length - 8, 8, 0, 0, 1, 0, 1, rep, 0, rep); leaf.i.push(base, base + 1, base + 2, base, base + 2, base + 3); }
    // the bank: a dirt track draped on the ground, and grey boulders
    { const P = C.PATH, n = 14, base = gnd.p.length / 3; for (let i = 0; i <= n; i++) { const u = P.u[0] + (P.u[1] - P.u[0]) * i / n; const tp = Math.min(1, (u - P.u[0]) / 8), tw = 0.55 + 0.45 * Math.sqrt(tp); for (const s of [-1, 0, 1]) { const v = s * P.w / 2 * tw * (1 + 0.25 * Math.sin(u * 0.6)), [x, , z] = WP(u, v, 0), y = meshH(x, z) + 0.35, k = s === 0 ? 1 : 0.9 + 0.12 * Math.sin(u * 1.7 + s), c = CO.dirt; gnd.p.push(x, y, z); gnd.n.push(0, 1, 0); gnd.c.push(c[0] * k, c[1] * k, c[2] * k); gnd.uv.push(0, 0); } }
      for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = base + i * 3 + j, b2 = a + 3; gnd.i.push(a, a + 1, b2, a + 1, b2 + 1, b2); } }
    for (const [u, v, s] of C.ROCKS) { const [x, , z] = WP(u, v, 0), y = meshH(x, z), rr = rng(Math.floor(u * 100 + v * 10 + 9)), n = 7, R = s * WS, col = jit(CO.rock, 0.25);
      const ring = (k, rad, hh, off) => Array.from({ length: n }, (_, i) => { const a = (i + off) / n * TAU + (rr() - 0.5) * 0.35, q = rad * (0.85 + rr() * 0.3); return [x + Math.cos(a) * q, y + hh + (rr() - 0.5) * 0.08 * R, z + Math.sin(a) * q]; });
      const r0 = ring(0, R, -0.12 * R, 0), r1 = ring(1, R * 0.88, 0.5 * R, 0.5), r2 = ring(2, R * 0.46, 0.86 * R, 0), top = [x + (rr() - 0.5) * 0.2 * R, y + 0.98 * R, z + (rr() - 0.5) * 0.2 * R];
      const tri = (p, q, w) => { const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = w[0] - p[0], vy = w[1] - p[1], vz = w[2] - p[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; if (ny < 0 && (p[1] + q[1] + w[1]) / 3 > y + 0.1 * R) { nx = -nx; ny = -ny; nz = -nz; }
        const o = gnd.p.length / 3, up = Math.max(0, ny), cc = [col[0] * (0.8 + 0.3 * up) * (0.9 + 0.2 * rr()) + CO.moss[0] * 0.4 * up * up, col[1] * (0.8 + 0.3 * up) + CO.moss[1] * 0.5 * up * up, col[2] * (0.8 + 0.3 * up) + CO.moss[2] * 0.2 * up * up]; for (const P of [p, q, w]) { gnd.p.push(P[0], P[1], P[2]); gnd.n.push(nx, ny, nz); gnd.c.push(cc[0], cc[1], cc[2]); gnd.uv.push(0, 0); } gnd.i.push(o, o + 1, o + 2); };
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(r0[i], r1[i], r0[j]); tri(r0[j], r1[i], r1[j]); tri(r1[i], r2[i], r1[j]); tri(r1[j], r2[i], r2[j]); tri(r2[i], top, r2[j]); } }
    for (const m of [finish(wood, M.wood, 'dockWood'), finish(leaf, M.leaf, 'dockFoliage'), finish(moss, M.moss, 'dockMoss'), finish(lamp, M.lamp, 'dockLamps'), finish(gnd, M.ground, 'dockGround')]) if (m) { if (m.name === 'dockWood' || m.name === 'dockGround') m.castShadow = false; g.add(m); }
    // glow: a halo round every lamp, and teal sprites stacked under the deck, rising through the cloud
    d.lamps = lamps; d.glows = []; for (const lc of lamps) { const s = new THREE.Sprite(M.glow([1, 0.78, 0.42], 0.75)); s.position.set(lc[0], lc[1], lc[2]); s.scale.setScalar(3.4 * WS); s.name = 'lampGlow'; g.add(s); d.glows.push(s); }
    const ctr = WP(22, 3, 0), GL = C.GLOW; d.teal = []; GL.depths.forEach((dep, i) => { const s = new THREE.Sprite(M.glow(GL.colour, GL.op[i], false)); s.position.set(ctr[0], ctr[1] - dep * WS, ctr[2]); s.scale.setScalar(GL.size[i] * WS); s.name = 'tealGlow'; s.userData.op = GL.op[i]; g.add(s); d.teal.push(s); });
    return g; }
  // ---- lazy build / cull, once per frame from M3.render
  function tick(o) { if (!C.ON || !o || !o.scene || !o.camera || typeof THREE === 'undefined') return; if (!ensure()) return; const cp = o.camera.position;
    if (!root) { root = new THREE.Group(); root.name = 'fishDocks'; o.scene.add(root); } else if (!root.parent) o.scene.add(root);
    for (const d of D) { const dist = Math.hypot(cp.x - d.cx, cp.z - d.cy, (cp.y - d.h0) * 0.5);
      if (!d.g && dist < C.BUILD_R) { try { d.g = buildDock(d, o.meshH || M3.meshH); root.add(d.g); built++; } catch (e) { d.g = null; d.err = String(e && e.message || e); console.warn('FishDocks build failed', d.err); d.dead = true; } }
      if (d.g) { d.g.visible = dist < C.SHOW_R; const nt = o.night || 0, k = 0.7 + 0.3 * Math.min(1, nt); for (const s of d.glows) s.material.opacity = 0.6 * k + 0.35 * nt; } }
  }
  const info = () => ({ docks: D ? D.length : 0, built: D ? D.filter((d) => d.g).length : 0, tris, errs: D ? D.filter((d) => d.err).map((d) => d.err) : [] });
  // true when (x, y) is on the walk area of any dock: on a plank and NAV_PAD inside its edge (the same test that paints the walk grid), seams between parts open
  function walkable(x, y) { if (!C.ON || !D) return false; for (const d of D) { if (Math.abs(x - d.cx) > d.reach || Math.abs(y - d.cy) > d.reach) continue; const [u, v] = local(d, x, y); if (innerH(u, v, C.NAV_PAD) != null) return true; } return false; }
  return { CFG: C, ensure, innerH, walkable, list: () => ensure() || [], tick, deckAt, snapWalk, ray, nav, cols, hit, info, localH, world, local, rebuild() { if (root) { root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); root.parent && root.parent.remove(root); root = null; } tris = 0; if (D) for (const d of D) d.g = null; } };
})();

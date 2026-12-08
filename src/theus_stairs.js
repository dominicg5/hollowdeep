/* ---- Theus's switchback stairs v2 (Art's concept: /workspace/mia/concepts/theus_stairs_v2, SPEC.md; Dominic approved it 8 Dec: "Yes, build the stairs like that").
   Four straight flights of 30 stone steps (riser 0.283 m, tread 0.96 m, 16.4 deg, 5.2 m wide) zigzag up the west flank of the anvil mountain from the valley floor to the top, joined by
   three rounded hairpin landings; the rock under them is the mountain's own (cut benches in the ground, battered rock bases under the outer edges, no gap under a flight).
   Plan frame (a, b), real metres: a = west from the mound centre (world x = C0x - a * WS), b = along world z, h = metres above the valley datum (HB). Layout numbers are Art's optimiser output (layout.json).
   Walking: a smooth-ish ramp under the treads (stairH, read by M3.meshH), nav corridor cells (nav) - never a climb; the geometry is only the look. */
const THEUS_STAIRS = (() => {
  const WS = 6.35, F = 1.3, U = WS * F, LIP = [8750, 6000], HB = 90, C0 = [LIP[0] - 104 * U, LIP[1]];
  const W = 5.2, NS = 30, R = 8.5 / 30, PB = 28.224 / 30; // width, steps a flight, riser, run (b) of one tread
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const LEGS = [{ dy: 1, hs: 0.25, bs: -14.112, be: 14.112, as: 55.6911, ae: 57.5447 }, { dy: -1, hs: 8.75, bs: 14.112, be: -14.112, as: 52.1621, ae: 47.6752 },
    { dy: 1, hs: 17.25, bs: -14.112, be: 14.112, as: 42.5767, ae: 44.6675 }, { dy: -1, hs: 25.75, bs: 14.112, be: -14.112, as: 39.3377, ae: 30.2801 }];
  LEGS.forEach((g, i) => { g.i = i; g.he = g.hs + NS * R; g.b0 = Math.min(g.bs, g.be); g.b1 = Math.max(g.bs, g.be); });
  // landings / arrival / foot: top h, outer a (ao) and inner a (ai), near edge bn (where the flights meet it), far edge bf, dy = which way the far edge lies
  const PLAT = [{ k: 'landing1', h: 8.75, ao: 57.5447, ai: 46.9621, bn: 14.112, bf: 17.712, dy: 1, rc: 2.4 }, { k: 'landing2', h: 17.25, ao: 47.6752, ai: 37.3767, bn: -14.112, bf: -17.712, dy: -1, rc: 2.4 },
    { k: 'landing3', h: 25.75, ao: 44.6675, ai: 34.1377, bn: 14.112, bf: 17.712, dy: 1, rc: 2.4 }, { k: 'arrival', h: 34.25, ao: 30.2801, ai: 23.5801, bn: -14.112, bf: -16.312, dy: -1, rc: 1.6 },
    { k: 'foot', h: 0.25, ao: 55.6911, ai: 50.4911, bn: -14.112, bf: -16.312, dy: 1, rc: 1.2, skipFar: true }];
  // (the foot's dy: its far edge lies at smaller b, the flight starts at bs = -14.1 and runs up +b; 'dy' = sign of (far - near) = -1 for the foot)
  PLAT[4].dy = -1; PLAT[4].ho = 0;
  const aOut = (g, b) => g.as + (g.ae - g.as) * (b - g.bs) / (g.be - g.bs);
  const toAB = (x, z) => [(C0[0] - x) / WS, (z - C0[1]) / WS], toW = (a, b, h) => [C0[0] - a * WS, HB + h * WS, C0[1] + b * WS];
  // the world rectangle (x0, x1, y0, y1) the fine terrain patch covers (src/map3d.js stairPatch): the whole stair plus a margin
  const box = () => { const p = [toW(66, -26, 0), toW(16, 26, 0)]; return [Math.min(p[0][0], p[1][0]), Math.max(p[0][0], p[1][0]), Math.min(p[0][2], p[1][2]), Math.max(p[0][2], p[1][2])]; };
  const inBox = (a, b) => a > 12 && a < 72 && b > -36 && b < 36;
  // is (a, b) on the plan of a landing (rounded far corners)? grow = metres beyond the edge
  function onPlat(P, a, b, grow) { const D = Math.abs(P.bf - P.bn), d = (b - P.bn) * P.dy, ao = P.ao + grow, ai = P.ai - grow; if (a < ai || a > ao || d < -grow - 0.01 || d > D + grow) return false;
    const rc = P.rc, ex = d - (D - rc); if (ex > 0 && (a < ai + rc || a > ao - rc)) { const cx = a < ai + rc ? ai + rc : ao - rc; if (Math.hypot(a - cx, ex) > rc + grow * 0.0 + (grow > 0 ? grow : 0)) return false; } return true; }
  // ---- the terrain: benches cut into the flank (cut only; the valley floor and the platform top are never raised)
  const CUT_IN = 1.5, CUT_OUT = 1.4, CUT_END = 1.4, CLEAR = 0.2;
  function cut(x, z, h) { const a = (C0[0] - x) / WS, b = (z - C0[1]) / WS; if (!inBox(a, b)) return h; let out = h;
    const lim = (tg, ea, eb, K) => { const e = Math.hypot(ea, eb); if (e < 20) { const l = tg + K * e * WS; if (l < out) out = l; } };
    for (const g of LEGS) { const bc = clamp(b, g.b0, g.b1), lat = a - aOut(g, bc), inner = lat < -W, ea = lat > 0 ? Math.max(0, lat - CUT_OUT) : (inner ? Math.max(0, -W - lat - CUT_IN) : 0), eb = Math.max(0, Math.abs(b - bc) - CUT_END);
      lim(HB + (g.hs + R * Math.abs(bc - g.bs) / PB - CLEAR) * WS, ea, eb, (inner || eb > 0) ? 10 : 3); }
    for (const P of PLAT) { const D = Math.abs(P.bf - P.bn), d = (b - P.bn) * P.dy, dc = clamp(d, 0, D), eb = Math.max(0, Math.abs(d - dc) - CUT_END), ea = a > P.ao ? Math.max(0, a - P.ao - CUT_OUT) : a < P.ai ? Math.max(0, P.ai - a - CUT_IN) : 0;
      lim(HB + (P.h - (P.k === 'foot' ? 0.12 : 0.35)) * WS, ea, eb, P.k === 'foot' ? 0.6 : (a < P.ai || eb > 0 ? 10 : 3)); }
    return out; }
  // ---- the walking surface (metres above HB) at plan point (a, b), or -1: smooth ramp blended 50/50 with the steps (the feet stay within ~7 cm of the stone)
  function surf(a, b) { let best = -1, ext = -1;
    for (const g of LEGS) { if (b < g.b0 || b > g.b1) continue; const lat = a - aOut(g, b); if (lat > 1.2 || lat < -W - 0.1) continue; const s = Math.abs(b - g.bs) / PB, i = Math.min(NS - 1, Math.floor(s)), f = s - i; const ramp = g.hs + R * (s + 0.5), st = g.hs + R * (i + sm(0, 0.4, f)), v = 0.5 * (ramp + st); if (lat > 0.35) ext = Math.max(ext, v); else best = Math.max(best, v); }
    for (const P of PLAT) if (onPlat(P, a, b, 0.2)) best = Math.max(best, P.h);
    return best >= 0 ? best : ext; } // (ext: up to 1.2 m past a flight's outer edge, only where nothing is under the walker: the walker's straight lines may cut across the 0.2-1.5 m gap between two flights, and the height must not drop there)
  function stairH(x, z) { const a = (C0[0] - x) / WS, b = (z - C0[1]) / WS; if (!inBox(a, b)) return null; const s = surf(a, b); return s < 0 ? null : HB + s * WS; }
  // the nav cells a walker may use: inside the treads (clear of the outer kerb) and the landings (clear of their kerb ring)
  function walkable(x, z) { const a = (C0[0] - x) / WS, b = (z - C0[1]) / WS; if (!inBox(a, b)) return false;
    for (const g of LEGS) { if (b < g.b0 - 0.2 || b > g.b1 + 0.2) continue; const lat = a - aOut(g, clamp(b, g.b0, g.b1)); if (lat <= -1.4 && lat >= -W + 1.0) return true; } // (a corridor 2.8 m wide on the stair's middle-outer part: the next flight up lies only 0.2 m to 1.5 m beyond the inner edge, so no two corridors are within one cell of each other)
    for (const P of PLAT) { const D = Math.abs(P.bf - P.bn), d = (b - P.bn) * P.dy, ins = P.k === 'foot' ? 0.2 : 0.8; if (a >= P.ai + ins && a <= P.ao - ins && d >= -0.8 && d <= D - (P.skipFar ? -1.2 : ins)) { return true; } }
    return false; }
  function nav(cls, h, nx, ny, REG, C) { let n = 0; const x0 = C0[0] - 75 * WS, x1 = C0[0] - 8 * WS, z0 = C0[1] - 38 * WS, z1 = C0[1] + 38 * WS;
    for (let j = Math.max(0, Math.floor((z0 - REG.Y0) / C)); j <= Math.min(ny - 1, Math.ceil((z1 - REG.Y0) / C)); j++) for (let i = Math.max(0, Math.floor((x0 - REG.X0) / C)); i <= Math.min(nx - 1, Math.ceil((x1 - REG.X0) / C)); i++) { const x = REG.X0 + i * C, z = REG.Y0 + j * C; if (walkable(x, z)) { cls[j * nx + i] = 1; n++; } else if (cls[j * nx + i] === 1 && typeof M3 !== 'undefined') { // (ground beside a flight that lies well below the steps is no way onto them: nobody walks up the outside of the kerb, nor steps over it from the valley)
        const a = (C0[0] - x) / WS, b = (z - C0[1]) / WS; for (const g of LEGS) { if (b < g.b0 + 1.5 || b > g.b1 - 1.5) continue; const lat = a - aOut(g, b); if (lat > 3.6 || lat < -W - 1.6) continue; const th = HB + (g.hs + R * (Math.abs(b - g.bs) / PB + 0.5)) * WS; if (Math.abs(M3.meshH(x, z) - th) > 0.45 * WS) { cls[j * nx + i] = 0; break; } } } }
    return n; }
  // ---- the centre line of the walk (design metres, [X, Y, Z, s] like FORGE.stairPath): foot -> 4 flights -> arrival
  function path() { const pts = [], mid = (g) => -2.8; const addLeg = (g) => { const n = Math.round(Math.abs(g.be - g.bs)); for (let k = 0; k <= n; k++) { const b = g.bs + (g.be - g.bs) * k / n; pts.push([aOut(g, b) + mid(g), b]); } };
    const bez = (p0, p1, p2, n) => { for (let k = 1; k < n; k++) { const t = k / n, u = 1 - t; pts.push([u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]); } };
    pts.push([LEGS[0].as + mid(LEGS[0]), -16.2], [LEGS[0].as + mid(LEGS[0]), -15.1]);
    for (let i = 0; i < 4; i++) { addLeg(LEGS[i]); if (i < 3) { const P = PLAT[i], g = LEGS[i], g2 = LEGS[i + 1], e = pts[pts.length - 1], s = [aOut(g2, g2.bs) + mid(g2), g2.bs], c = [(e[0] + s[0]) / 2, (P.bn + P.dy * (Math.abs(P.bf - P.bn) * 0.62 + 0.9))]; bez(e, c, s, 6); } }
    const A = PLAT[3], e = pts[pts.length - 1]; pts.push([e[0] - 1.2, -15], [e[0] - 2.4, (e[1] + A.bf) / 2]);
    const out = []; let s = 0; for (let i = 0; i < pts.length; i++) { const [a, b] = pts[i]; if (i) s += Math.hypot((a - pts[i - 1][0]) / F, (b - pts[i - 1][1]) / F); const w = toW(a, b, 0), hz = surf(a, b); out.push([104 + a / F, b / F, (Math.max(hz, 0) * WS) / U, s]); }
    return { P: out, L: s }; }
  return { WS, F, U, HB, C0, W, NS, R, PB, LEGS, PLAT, cut, stairH, surf, walkable, nav, path, toAB, toW, aOut, onPlat, inBox, box };
})();
/* ---- the look: clean cut stone treads and kerbs, rounded hairpin landings, battered rock bases that grow out of the flank (no gap under a flight, no tower). Two meshes (stone, rock); flat-shaded, one draw call each. */
THEUS_STAIRS.build = function (grp, opt) {
  const S = THEUS_STAIRS, { WS, HB, W, NS, R, PB, LEGS, PLAT, toW, aOut } = S; opt = opt || {};
  if (typeof M3 === 'undefined' || !M3.meshGridH || typeof THREE === 'undefined') return null;
  const hm = (a, b) => { const w = toW(a, b, 0); return (M3.meshGridH(w[0], w[2]) - HB) / WS; };
  const rnd = (x) => { const s = Math.sin(x * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const K = [{ p: [], c: [], u: [] }, { p: [], c: [], u: [] }]; let cur = K[0], seed = 1, TINT = [1, 1, 1];
  const BASE = [[0.34, 0.22, 0.125], [0.085, 0.06, 0.042]], USC = [WS * 2.4, WS * 4.5];
  const tri = (A, B, C, t) => { const w = [A, B, C].map((q) => toW(q[0], q[1], q[2])), o = [w[0], w[2], w[1]]; const j = 1 + (rnd(seed++) - 0.5) * 0.16 * (t.j === undefined ? 1 : t.j), kk = t.k * j, ci = K.indexOf(cur), sc = USC[ci];
    const e1 = [o[1][0] - o[0][0], o[1][1] - o[0][1], o[1][2] - o[0][2]], e2 = [o[2][0] - o[0][0], o[2][1] - o[0][1], o[2][2] - o[0][2]], nx = Math.abs(e1[1] * e2[2] - e1[2] * e2[1]), ny = Math.abs(e1[2] * e2[0] - e1[0] * e2[2]), nz = Math.abs(e1[0] * e2[1] - e1[1] * e2[0]);
    for (const v of o) { const kv = ci === 1 ? t.k * (1 + (rnd(Math.round(v[0] * 0.4) * 1.7 + Math.round(v[1] * 0.4) * 3.1 + Math.round(v[2] * 0.4) * 5.3) - 0.5) * 0.3) : kk; /* (the rock's tone varies per vertex, so it shades smoothly) */ cur.p.push(v[0], v[1], v[2]); cur.c.push(BASE[ci][0] * kv * TINT[0], BASE[ci][1] * kv * TINT[1], BASE[ci][2] * kv * TINT[2]); if (ny >= nx && ny >= nz) cur.u.push(v[0] / sc, v[2] / sc); else if (nx >= nz) cur.u.push(v[2] / sc, v[1] / sc); else cur.u.push(v[0] / sc, v[1] / sc); } };
  const quad = (A, B, C, D, t) => { tri(A, B, C, t); tri(A, C, D, t); };
  const TOP = { k: 1.0 }, BEV = { k: 1.18, j: 0.3 }, RISE = { k: 0.78 }, BED = { k: 0.55, j: 0 }, LIPT = { k: 1.06, j: 0.5 }, LIPS = { k: 0.86, j: 0.6 }, UND = { k: 0.6 }, GL = (f) => ({ k: 0.74 + 0.26 * f, j: 0.4 }), PAVE = { k: 0.97, j: 1.5 };
  const hash2 = (x, y, z) => rnd(Math.round(x * 3) * 12.9 + Math.round(y * 3) * 78.2 + Math.round(z * 3) * 37.7);
  const BAT1 = 0.09, BAT2 = 0.006, EMB = 0.7, prof = (d) => BAT1 * d + BAT2 * d * d, wallMax = [];
  // battered rock base under an outer edge: columns every ~1.5 m, rows ~1.6 m, bottom = the real ground (buried 0.7 m)
  const glacis = (pts, flip) => { cur = K[1]; const cols = [];
    for (const p of pts) { let d = 3; for (let it = 0; it < 8; it++) { const off = prof(d), h = hm(p.a + p.n[0] * off, p.b + p.n[1] * off) - EMB; d = Math.max(0.5, 0.5 * d + 0.5 * (p.T - h)); } if (!isFinite(d)) d = 3; d = Math.min(d, 18);
      const NR = Math.max(2, Math.ceil(d / 1.6)), col = []; for (let j = 0; j <= NR; j++) { const dj = d * j / NR, off = prof(dj), jit = j === 0 ? 0 : (hash2(p.a, p.b, dj) - 0.5) * 0.34 * Math.min(1, dj / 2); const bl = Math.max(0, 0.5 * Math.sin(1.25 * p.b + 0.55 * p.a + hash2(p.a, p.b, 0) * 6) + 0.5 * Math.sin(2.7 * p.b - 0.9 * p.a + 1.7)) * 0.55 * Math.min(1, d / 6) * Math.min(1, dj / 2.5) * (1 - 0.4 * (j === NR ? 1 : 0)); /* rounded fins of rock that grow out of the slope */ col.push([p.a + p.n[0] * (off + jit + bl), p.b + p.n[1] * (off + jit + bl), p.T - dj, 1 - j / NR]); } cols.push(col); wallMax.push(+d.toFixed(1)); }
    for (let i = 0; i + 1 < cols.length; i++) { const A = cols[i], B = cols[i + 1], nr = Math.min(A.length, B.length) - 1;
      for (let j = 0; j < nr; j++) { const f = (A[j][3] + A[j + 1][3] + B[j][3] + B[j + 1][3]) / 4, t = GL(f), q = (a, b, c, e) => flip ? quad(a, e, c, b, t) : quad(a, b, c, e, t); q(A[j].slice(0, 3), B[j].slice(0, 3), B[j + 1].slice(0, 3), A[j + 1].slice(0, 3)); }
      if (A.length !== B.length) { const lo = A.length < B.length ? A : B, hi = A.length < B.length ? B : A, lb = lo[lo.length - 1], cs = lo === A ? 0 : 1; for (let j = nr; j < hi.length - 1; j++) { const t = GL(0.3), x = lb.slice(0, 3), u = hi[j].slice(0, 3), v = hi[j + 1].slice(0, 3); if (cs ? !flip : flip) tri(x, v, u, t); else tri(x, u, v, t); } } }
    cur = K[0]; };
  // a low kerb block on an outer edge: (p, q) on the edge line, inward width lw, outward overhang ov, tops tp / tq, hangs dh below
  const kerb = (p, q, nm, tp, tq, lw, ov, dh) => { const pa = [p[0] + nm[0] * ov, p[1] + nm[1] * ov], qa = [q[0] + nm[0] * ov, q[1] + nm[1] * ov], pi = [p[0] - nm[0] * lw, p[1] - nm[1] * lw], qi = [q[0] - nm[0] * lw, q[1] - nm[1] * lw];
    quad([pa[0], pa[1], tp], [qa[0], qa[1], tq], [qi[0], qi[1], tq], [pi[0], pi[1], tp], LIPT);
    quad([pa[0], pa[1], tp - dh], [qa[0], qa[1], tq - dh], [qa[0], qa[1], tq], [pa[0], pa[1], tp], LIPS); quad([pi[0], pi[1], tp], [qi[0], qi[1], tq], [qi[0], qi[1], tq - dh], [pi[0], pi[1], tp - dh], LIPS);
    quad([pa[0], pa[1], tp], [pi[0], pi[1], tp], [pi[0], pi[1], tp - dh], [pa[0], pa[1], tp - dh], LIPS); quad([qa[0], qa[1], tq - dh], [qi[0], qi[1], tq - dh], [qi[0], qi[1], tq], [qa[0], qa[1], tq], LIPS); };
  const info = { legs: [], plats: [] };
  const flight = (g) => { const dy = g.dy, aO = (b) => aOut(g, b), Pn = (l, b, h) => [aO(b) - l, b, h], gp = 0.022, nos = Math.min(0.08, PB * 0.1);
    for (let i = 0; i < NS; i++) { const bf = g.bs + dy * i * PB, bk = g.bs + dy * (i + 1) * PB, bfT = bf + dy * nos, ht = g.hs + (i + 1) * R; cur = K[0];
      const cnt = rnd(i * 1.7 + g.i * 9.1) < 0.2 ? 1 : (rnd(i * 2.3 + g.i * 4.4) < 0.5 ? 2 : 3), cuts = [0]; for (let s = 1; s < cnt; s++) cuts.push(W * (s + (rnd(i * 3.1 + g.i + s * 7) - 0.5) * 0.7) / cnt); cuts.push(W);
      quad(Pn(0, bf, ht - 0.05), Pn(W, bf, ht - 0.05), Pn(W, bk, ht - 0.05), Pn(0, bk, ht - 0.05), BED);
      for (let s = 0; s < cnt; s++) { const la = cuts[s] + (s ? gp : 0), lb = cuts[s + 1] - (s < cnt - 1 ? gp : 0), tj = { k: TOP.k, j: 1.0 };
        quad(Pn(la, bfT, ht), Pn(lb, bfT, ht), Pn(lb, bk, ht), Pn(la, bk, ht), tj); quad(Pn(la, bf, ht - 0.06), Pn(lb, bf, ht - 0.06), Pn(lb, bfT, ht), Pn(la, bfT, ht), BEV); quad(Pn(la, bf, ht - R), Pn(lb, bf, ht - R), Pn(lb, bf, ht - 0.06), Pn(la, bf, ht - 0.06), { k: RISE.k, j: 1.0 }); }
      quad(Pn(W, bf, ht - 0.05), Pn(W, bk, ht - 0.05), Pn(W, bk, ht - 0.8), Pn(W, bf, ht - 0.8), UND); } // (the inner side of each step goes down into the bench)
    const tread = (b) => g.hs + R * (Math.abs(b - g.bs) / PB), sl = (g.ae - g.as) / (g.be - g.bs), nn = Math.hypot(sl, 1), nm = [1 / nn, -sl / nn], Lt = Math.abs(g.be - g.bs); let bc = g.bs, kc = 0; cur = K[0];
    while (Math.abs(bc - g.bs) < Lt - 1e-6) { const len = Math.min(0.8 + rnd(kc * 4.3 + g.i) * 1.1, Lt - Math.abs(bc - g.bs)), b1 = bc + dy * len, hj = 0.3 + rnd(kc * 7.7 + g.i * 3) * 0.14; kc++; const gb = 0.03 * dy; kerb([aO(bc), bc], [aO(b1 - gb), b1 - gb], nm, tread(bc) + hj, tread(b1) + hj, 0.5, 0.1, 0.9); bc = b1; }
    const pts = [], ns = Math.max(3, Math.round(Lt / 1.5)); for (let k = 0; k <= ns; k++) { const b = g.bs + dy * Lt * k / ns; pts.push({ a: aO(b) + 0.1, b, T: tread(b) - 0.15, n: nm }); } glacis(pts, dy < 0); info.legs.push({ i: g.i, kerbs: kc }); };
  const platform = (L) => { const h = L.h, dy = L.dy, bn = L.bn, bfar = L.bf, ao = L.ao, ai = L.ai, rc = Math.min(L.rc, (ao - ai) / 2 - 0.1, Math.abs(bfar - bn) - 0.2); cur = K[0];
    const ring = [[ao, bn]], arc = (cx, cb, a0, a1) => { for (let k = 0; k <= 6; k++) { const t = a0 + (a1 - a0) * k / 6; ring.push([cx + rc * Math.cos(t), cb + rc * Math.sin(t) * dy]); } };
    arc(ao - rc, bfar - dy * rc, 0, Math.PI / 2); arc(ai + rc, bfar - dy * rc, Math.PI / 2, Math.PI); ring.push([ai, bn]);
    const cen = [(ao + ai) / 2, (bn + bfar) / 2], poly = [[ao, bn], ...ring.slice(1, -1), [ai, bn]];
    for (let i = 0; i < poly.length; i++) { const q0 = poly[i], q1 = poly[(i + 1) % poly.length]; tri([cen[0], cen[1], h], [q0[0], q0[1], h], [q1[0], q1[1], h], PAVE); }
    const m = ring.length, outN = (p) => { const dx = p[0] - cen[0], db = p[1] - cen[1], l = Math.hypot(dx, db) || 1; return [dx / l, db / l]; }, segN = [];
    for (let i = 0; i + 1 < m; i++) { const p = ring[i], q = ring[i + 1], tx = q[0] - p[0], tb = q[1] - p[1], l = Math.hypot(tx, tb) || 1; let nx = tb / l, nb = -tx / l; const oc = outN([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]); if (nx * oc[0] + nb * oc[1] < 0) { nx = -nx; nb = -nb; } segN.push([nx, nb]); }
    const vN = ring.map((p, i) => { const a = segN[Math.max(0, i - 1)], b = segN[Math.min(segN.length - 1, i)], x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; });
    const pts = []; let kc = 0;
    for (let i = 0; i + 1 < m; i++) { const p = ring[i], q = ring[i + 1]; if (L.skipFar && i > 0 && i < m - 2 && Math.abs(p[1] - bfar) < 0.01 && Math.abs(q[1] - bfar) < 0.01) { if (pts.length) { glacis(pts, dy < 0); pts.length = 0; } continue; }
      const tx = q[0] - p[0], tb = q[1] - p[1], l = Math.hypot(tx, tb) || 1, nsub = Math.max(1, Math.round(l / 1.1)), sn = segN[i]; cur = K[0];
      for (let k = 0; k < nsub; k++) { const f0 = k / nsub, f1 = (k + 1) / nsub - 0.02 / l, P0 = [p[0] + tx * f0, p[1] + tb * f0], P1 = [p[0] + tx * f1, p[1] + tb * f1], hj = 0.28 + rnd(kc * 5.1 + h) * 0.14; kc++; kerb(P0, P1, sn, h + hj, h + hj, 0.5, 0.1, 0.9); }
      for (let k = 0; k <= nsub; k++) { if (k === 0 && pts.length) continue; const f = k / nsub, nvv = k === 0 ? vN[i] : (k === nsub ? vN[i + 1] : sn); pts.push({ a: p[0] + tx * f + nvv[0] * 0.1, b: p[1] + tb * f + nvv[1] * 0.1, T: h - 0.15, n: nvv }); } }
    if (pts.length) glacis(pts, dy < 0); info.plats.push(L.k); };
  for (const g of LEGS) flight(g); for (const L of PLAT) platform(L);
  // ---- materials: the stone (slabs, kerbs, paving) and the rock (the mountain's own colour); soft mottled textures, no bedding lines
  const mkTex = (seed0, big, amp, grain) => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c2 = cv.getContext('2d'); c2.fillStyle = '#b4b4b4'; c2.fillRect(0, 0, 256, 256); let sd = seed0; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 70; k++) { const q = 120 + rr() * 110 | 0, rad = big * (0.4 + rr() * 0.9), x0 = rr() * 256, y0 = rr() * 256; for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { const gr = c2.createRadialGradient(x0 + dx, y0 + dy, 1, x0 + dx, y0 + dy, rad); gr.addColorStop(0, `rgba(${q},${q},${q},${amp * (0.5 + rr() * 0.5)})`); gr.addColorStop(1, `rgba(${q},${q},${q},0)`); c2.fillStyle = gr; c2.fillRect(x0 + dx - rad, y0 + dy - rad, rad * 2, rad * 2); } }
    for (let k = 0; k < grain; k++) { const q = 110 + rr() * 140 | 0; c2.fillStyle = `rgba(${q},${q},${q},${0.06 + rr() * 0.12})`; c2.beginPath(); c2.ellipse(rr() * 256, rr() * 256, 0.5 + rr() * 1.8, 0.5 + rr() * 1.5, rr() * 3, 0, 6.3); c2.fill(); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; };
  const texS = mkTex(11, 40, 0.5, 700), texR = mkTex(23, 70, 0.35, 380), mats = [new THREE.MeshLambertMaterial({ map: texS, vertexColors: true, side: THREE.DoubleSide }), new THREE.MeshLambertMaterial({ map: texR, vertexColors: true, side: THREE.DoubleSide })];
  const smooth = (geo) => { const pa = geo.attributes.position.array, na = geo.attributes.normal.array, acc = new Map(), key = (i) => Math.round(pa[i * 3] * 3) + ',' + Math.round(pa[i * 3 + 1] * 3) + ',' + Math.round(pa[i * 3 + 2] * 3); const n = pa.length / 3;
    for (let i = 0; i < n; i++) { const k = key(i); let a = acc.get(k); if (!a) acc.set(k, a = [0, 0, 0]); a[0] += na[i * 3]; a[1] += na[i * 3 + 1]; a[2] += na[i * 3 + 2]; }
    for (let i = 0; i < n; i++) { const a = acc.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1; na[i * 3] = a[0] / l; na[i * 3 + 1] = a[1] / l; na[i * 3 + 2] = a[2] / l; } geo.attributes.normal.needsUpdate = true; };
  const meshes = []; K.forEach((k, i) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(k.p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(k.c, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(k.u, 2)); geo.computeVertexNormals(); if (i === 1) smooth(geo);
    const m = new THREE.Mesh(geo, mats[i]); m.name = i ? 'theusStairRock' : 'theusStairStone'; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; grp.add(m); meshes.push(m); });
  info.tris = (K[0].p.length + K[1].p.length) / 9; info.wallMax = wallMax; info.meshes = meshes; return info; };

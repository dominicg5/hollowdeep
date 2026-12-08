// (Dominic 8 Dec: "every area that's supposed to be walkable [must be] fully walkable, with plenty of walking routes up and down between the hollow platform, the Lumen tree and the valley")
// Walk-grid connectivity with the game's own limits, shared by test/noclimb.js (run inside the page on Explore.NV) and the offline notes harness.
// conn(NV, REG, C, WS, o): o.mode 'strict' (plain walking: nav class 1/3, never a steep-promoted cell NV.sl2) or 'game' (what the planner accepts: also the steep-promoted cells, whose
// taller steps it allows); edges are the planner's own: 8 neighbours, no diagonal across a blocked corner, a rise between two cells <= WS*1.85 (not on steep-promoted cells in 'game').
// o.sepBelow: routes only have to stay apart below this height (the ways DOWN from the plateau are what must differ; on the plateau itself they may share ground). o.groups = { name: { seeds: [[x, y], ...], r: free radius round the seeds } }, o.pairs = [[A, B], ...]; a route is a shortest walk A -> B; the next one must stay >= o.sep units from every
// earlier route except inside the free end zones (r round the seeds; for the valley: below o.valleyH + o.valleyBand). Returns { routes: {A>B: [{len, cells, minH, maxStep, steepCells}]}, ... }.
const conn = function conn(NV, REG, C, WS, o) {
  const { nx, ny, cls, h, hs, sl2 } = NV, N = nx * ny, H0 = NV.h0 || 0, sep = o.sep || 220, STEP = WS * 1.85, sc = Math.ceil(sep / C);
  const strict = o.mode !== 'game', walk = (k) => strict ? ((cls[k] === 1 || cls[k] === 3) && !(sl2 && sl2[k])) : cls[k] !== 0, ht = (k) => H0 + h[k] * hs;
  const cellOf = (x, y) => Math.round((y - REG.Y0) / C) * nx + Math.round((x - REG.X0) / C), xy = (k) => [REG.X0 + (k % nx) * C, REG.Y0 + ((k / nx) | 0) * C];
  const nearest = (x, y) => { const k0 = cellOf(x, y); if (walk(k0)) return k0; let best = -1, bd = 1e9; const i0 = k0 % nx, j0 = (k0 / nx) | 0; for (let r = 1; r < 40; r++) { for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; const a = i0 + di, b = j0 + dj; if (a < 0 || b < 0 || a >= nx || b >= ny) continue; const k = b * nx + a; if (walk(k) && di * di + dj * dj < bd) { bd = di * di + dj * dj; best = k; } } if (best >= 0) return best; } return -1; };
  const nb = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const edge = (n, m, di, dj) => { if (!walk(m)) return false; if (di && dj) { const i = n % nx, j = (n / nx) | 0; if (!walk(j * nx + i + di) || !walk((j + dj) * nx + i)) return false; } const cl = !strict && sl2 && (sl2[m] || sl2[n]); return cl || Math.abs(h[m] - h[n]) * hs <= STEP; };
  const heap = { k: new Float64Array(1 << 16), n: new Int32Array(1 << 16), l: 0 };
  const push = (f, n) => { if (heap.l >= heap.k.length) { const a = new Float64Array(heap.k.length * 2), b = new Int32Array(heap.k.length * 2); a.set(heap.k); b.set(heap.n); heap.k = a; heap.n = b; } let k = heap.l++; while (k > 0) { const p = (k - 1) >> 1; if (heap.k[p] <= f) break; heap.k[k] = heap.k[p]; heap.n[k] = heap.n[p]; k = p; } heap.k[k] = f; heap.n[k] = n; };
  const pop = () => { heap.f = heap.k[0]; const n = heap.n[0], lf = heap.k[--heap.l], ln = heap.n[heap.l]; let k = 0; for (;;) { const a = 2 * k + 1, b = a + 1; let m = -1; if (a < heap.l) m = a; if (b < heap.l && heap.k[b] < heap.k[a]) m = b; if (m < 0 || heap.k[m] >= lf) break; heap.k[k] = heap.k[m]; heap.n[k] = heap.n[m]; k = m; } heap.k[k] = lf; heap.n[k] = ln; return n; };
  const zone = (g) => { const z = new Uint8Array(N); if (g.low != null) { for (let k = 0; k < N; k++) if (walk(k) && ht(k) <= g.low + (g.band || 0)) z[k] = 1; } else for (const [x, y] of g.seeds) { const r = Math.ceil(g.r / C), k0 = nearest(x, y); if (k0 < 0) continue; const i0 = k0 % nx, j0 = (k0 / nx) | 0; for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { if (di * di + dj * dj > r * r) continue; const a = i0 + di, b = j0 + dj; if (a >= 0 && b >= 0 && a < nx && b < ny) z[b * nx + a] = 1; } } return z; };
  const target = (g) => { const t = new Uint8Array(N); if (g.low != null) { for (let k = 0; k < N; k++) if (walk(k) && ht(k) <= g.low) t[k] = 1; } else for (const [x, y] of g.seeds) { const k = nearest(x, y); if (k >= 0) t[k] = 1; } return t; };
  const src = (g) => { const s = []; if (g.low != null) { for (let k = 0; k < N; k++) if (walk(k) && ht(k) <= g.low) s.push(k); return s; } for (const [x, y] of g.seeds) { const k = nearest(x, y); if (k >= 0) s.push(k); } return s; };
  const out = { routes: {}, mode: o.mode || 'strict' };
  const dist = new Float64Array(N), par = new Int32Array(N);
  for (const [A, B] of o.pairs) { const GA = o.groups[A], GB = o.groups[B], zA = zone(GA), zB = zone(GB), tB = target(GB), sA = src(GA), blocked = new Uint8Array(N), list = []; for (const cs of (o.block || [])) for (const k of cs) { const i = k % nx, j = (k / nx) | 0; for (let dj = -sc; dj <= sc; dj++) for (let di = -sc; di <= sc; di++) { if (di * di + dj * dj > sc * sc) continue; const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < nx && b < ny) blocked[b * nx + a] = 1; } }
    for (let rt = 0; rt < (o.max || 8); rt++) { dist.fill(Infinity); par.fill(-1); heap.l = 0; let any = 0; for (const s of sA) { if (blocked[s] && !zA[s]) continue; dist[s] = 0; push(0, s); any++; } if (!any) break; let goal = -1;
      while (heap.l) { const n = pop(), d = dist[n]; if (heap.f > d) continue; if (tB[n]) { goal = n; break; } const i = n % nx, j = (n / nx) | 0; for (const [di, dj] of nb) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= nx || b >= ny) continue; const m = b * nx + a; if (blocked[m] && !zA[m] && !zB[m]) continue; if (!edge(n, m, di, dj)) continue; const L = (di && dj ? Math.SQRT2 : 1) * C, nd = d + L + Math.abs(h[m] - h[n]) * hs * 0.5; if (nd < dist[m]) { dist[m] = nd; par[m] = n; push(nd, m); } } }
      if (goal < 0) break; const cells = []; for (let k = goal; k !== -1; k = par[k]) cells.push(k); cells.reverse();
      let len = 0, minH = 1e9, maxH = -1e9, maxStep = 0, steep = 0, maxGrade = 0; for (let q = 0; q < cells.length; q++) { const k = cells[q], z = ht(k); minH = Math.min(minH, z); maxH = Math.max(maxH, z); if (sl2 && sl2[k]) steep++; if (q) { const L = Math.hypot(...[0, 1].map((c) => xy(k)[c] - xy(cells[q - 1])[c])), dz = Math.abs(h[k] - h[cells[q - 1]]) * hs; len += L; maxStep = Math.max(maxStep, dz); maxGrade = Math.max(maxGrade, dz / L); } }
      list.push({ len: Math.round(len), minH: Math.round(minH), maxH: Math.round(maxH), maxStepM: +(maxStep / WS).toFixed(2), maxGrade: +maxGrade.toFixed(2), steepCells: steep, from: xy(cells[0]).map(Math.round), to: xy(goal).map(Math.round), via: [0.25, 0.5, 0.75].map((f) => xy(cells[Math.floor(cells.length * f)]).map(Math.round)), cells });
      for (const k of cells) { const i = k % nx, j = (k / nx) | 0; for (let dj = -sc; dj <= sc; dj++) for (let di = -sc; di <= sc; di++) { if (di * di + dj * dj > sc * sc) continue; const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < nx && b < ny && (o.sepBelow == null || ht(b * nx + a) < o.sepBelow)) blocked[b * nx + a] = 1; } } }
    out.routes[A + '>' + B] = list; }
  return out; };

module.exports = conn;

// ---- the in-page proof: BFS over Explore.NV between the hollow platform, the Lumen Tree and the valley floor, both directions, strict (slope < SLOPE_WALK, no steep-promoted cell) and game (the planner's own rule)
// returns { strict: {A>B: [route...]}, game: {...}, ramps: [...], pts } with routes as sampled [x, y] lists (no cell arrays)
conn.core = function core(conn, NV, REG, C, WS, pl, gramps) {
  const groups = { hollow: { seeds: [[pl.rim.x, pl.rim.y], [pl.city.x, pl.city.y]], r: 500 }, tree: { seeds: [[pl.tree.x, pl.tree.y]], r: 2000 }, valley: { low: 330, band: 250 } }; // (the Lumen tree zone: the 2000 u of root-walled ground in front of its door, where every way out starts)
  const ramps = gramps.map((R) => ({ P: R.P, a: R.P[0], e: R.P[R.P.length - 1], L: R.L })); ramps.forEach((R, i) => { groups['rampEnd' + i] = { seeds: [R.e], r: 100 }; groups['rampMid' + i] = { seeds: [R.P[R.P.length >> 1]], r: 100 }; });
  const pairs = [['tree', 'valley'], ['valley', 'tree'], ['hollow', 'valley'], ['valley', 'hollow'], ['hollow', 'tree'], ['tree', 'hollow']]; ramps.forEach((_, i) => { pairs.push(['rampEnd' + i, 'valley'], ['tree', 'rampMid' + i], ['tree', 'rampEnd' + i]); });
  const out = { ramps: ramps.map((R) => ({ m: R.P[R.P.length >> 1].map(Math.round), a: R.a.map(Math.round), e: R.e.map(Math.round), L: Math.round(R.L) })), pl: { rim: [pl.rim.x, pl.rim.y], city: [pl.city.x, pl.city.y], tree: [pl.tree.x, pl.tree.y] } };
  const vp = pairs.filter((q) => q[1] === 'valley' || q[0] === 'valley'), op = pairs.filter((q) => !vp.includes(q)); // the ways DOWN must stay apart below 1500 u (the plateau is ~1800: routes may share the ground up there); every other pair stays apart all the way
  for (const mode of ['strict', 'game']) { const R = conn(NV, REG, C, WS, { mode, groups, pairs: vp, max: mode === 'strict' ? 8 : 5, sepBelow: 1500 }), R2 = conn(NV, REG, C, WS, { mode, groups, pairs: op, max: mode === 'strict' ? 8 : 5 }); Object.assign(R.routes, R2.routes); out[mode] = {};
    for (const k in R.routes) out[mode][k] = R.routes[k].map((r) => { const cs = r.cells, st = Math.max(1, Math.floor(cs.length / 400)), pts = [], xyq = (c) => [Math.round(REG.X0 + (c % NV.nx) * C), Math.round(REG.Y0 + ((c / NV.nx) | 0) * C)]; for (let q = 0; q < cs.length; q += st) pts.push(xyq(cs[q])); pts.push(xyq(cs[cs.length - 1])); delete r.cells; r.pts = pts; return r; }); }
  return out; };
conn.analyse = async (p) => p.evaluate(([src, csrc]) => { const conn = eval('(' + src + ')'), core = eval('(' + csrc + ')'); Explore.build(); const pl = {}; for (const q of Explore.places()) pl[q.id] = q; return core(conn, Explore.NV, Explore.REG, Explore.C, Explore.WS, pl, GRAND.ramps.list); }, [conn.toString(), conn.core.toString()]);

// asserts on the analysis (ok(cond, msg)); returns the strict routes for the walks and the map
conn.check = (A, ok) => {
  const S = A.strict, cnt = (k) => (S[k] || []).length, clean = (k) => (S[k] || []).every((r) => r.steepCells === 0 && r.maxStepM <= 1.85 + 1e-6 && r.maxGrade <= 0.62 + 1e-6);
  for (const [k, n] of [['tree>valley', 4], ['valley>tree', 4], ['hollow>valley', 4], ['valley>hollow', 4], ['hollow>tree', 3], ['tree>hollow', 3]]) ok(cnt(k) >= n && clean(k), `walk routes ${k.replace('>', ' -> ')}: ${cnt(k)} distinct (need ${n}+), each plain walking (no steep-promoted cell, rise <= 1.85 m a cell, grade <= 0.62): ${clean(k)}; lengths ${(S[k] || []).map((r) => r.len).join(', ')}`);
  A.ramps.forEach((R, i) => { const tail = (S['rampEnd' + i + '>valley'] || [])[0], up = (S['tree>rampMid' + i] || [])[0], e = (S['tree>rampEnd' + i] || [])[0];
    ok(!!tail && tail.len <= 3200 && tail.steepCells === 0, `Lumen ramp ${i}: its tail end walks down to the valley floor in ${tail ? tail.len : 'no'} m-units (<= 3200), plain walking ${tail ? tail.steepCells === 0 : false}, ends at ${tail ? tail.to.join(',') : '-'}, ${tail ? tail.minH : '-'} u high`);
    ok(!!up && !!e && e.pts.some((q) => Math.hypot(q[0] - R.m[0], q[1] - R.m[1]) < 200), `Lumen ramp ${i}: the plain-walking way from the tree to its end runs over the ramp (${e ? e.len : 'no route'} to its end, ${up ? up.len : 'no route'} to its middle)`); });
  // routes using each Lumen ramp: the tree -> valley set holds one route through every ramp's end region
  const used = A.ramps.map((R) => (S['tree>valley'] || []).some((r) => r.pts.some((q) => Math.hypot(q[0] - R.e[0], q[1] - R.e[1]) < 300))); ok(used.filter(Boolean).length >= 3, `tree -> valley routes pass the Lumen front ramps' tail ends: ${used.map((u, i) => 'ramp ' + i + ' ' + u).join(', ')}`);
  return S;
};

// ---- standalone: node test/noclimb_conn.js  (URL=http://127.0.0.1:PORT/index.html SHOT=/dir): the BFS proof, then the Character really walks down each Lumen front ramp to the valley floor and back up, hollow <-> Lumen tree,
// with stills: routes_overview.png (top-down map with the routes) and lumen_tail_slope.png
if (require.main === module) (async () => {
  const { chromium } = require('playwright-core'), fs = require('fs'); const URL = process.env.URL || 'http://localhost:8765/index.html', SHOT = process.env.SHOT || '', ALL = !!process.env.ALL;
  let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    const shot = async (n) => { if (!SHOT) return; fs.mkdirSync(SHOT, { recursive: true }); await p.waitForFunction(() => { const l = document.getElementById('cityLoader'), bt = document.getElementById('hdBoot'); return (!l || l.classList.contains('hidden')) && (!bt || !bt.classList.contains('on') || bt.classList.contains('out')); }, null, { timeout: 120000 }).catch(() => {}); await p.waitForTimeout(800); await p.screenshot({ path: SHOT + '/' + n + '.png', timeout: 180000 }); console.log('shot ' + n); };
    await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'load' });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 240000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} try { FirstGoal.dismiss(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof Explore !== 'undefined' && Explore.on && CharView.st.gnd, null, { timeout: 400000 });
    await p.evaluate(() => {
      window.__st = () => { const G = CharView.st.gnd; return !!(G && G.exC) || !!(CharView.an && CharView.an.act === 'climb'); };
      // walk through the waypoints with Explore.goTo + tick; climb ticks, the steepest ground met over ~24 u of walking, ticks over the plain-walking slope, the track
      window.__route = (wps, maxEach) => { const WS = Explore.WS; let climb = 0, ticks = 0, legsOk = 0, worst = 0, steepWin = 0, wins = 0, maxDrop = 0, bad = null; const track = []; let wx = null, wy = null, wz = 0;
        for (let li = 0; li < wps.length; li++) { const [x, y] = wps[li], P = Explore.goTo(x, y); if (!P) { bad = bad || 'no route to leg ' + li; continue; } const gx = P.pts[P.pts.length - 1][0], gy = P.pts[P.pts.length - 1][1]; let n = 0;
          while (n++ < maxEach) { Explore.tick(1 / 30); ticks++; if (window.__st()) climb++; const h = Explore.here(); if (ticks % 12 === 0) track.push([Math.round(h[0]), Math.round(h[1])]);
            const z = M3.meshH(h[0], h[1]); if (wx === null) { wx = h[0]; wy = h[1]; wz = z; } const d = Math.hypot(h[0] - wx, h[1] - wy); if (d >= 24) { const g = Math.abs(z - wz) / d; wins++; if (g > 0.62) steepWin++; worst = Math.max(worst, g); maxDrop = Math.max(maxDrop, Math.abs(z - wz) / WS); wx = h[0]; wy = h[1]; wz = z; }
            if (Math.hypot(h[0] - gx, h[1] - gy) < WS * 1.2) break; }
          const h = Explore.here(); if (Math.hypot(h[0] - gx, h[1] - gy) / WS < 2.5) legsOk++; else bad = bad || 'leg ' + li + ' stopped ' + (Math.hypot(h[0] - gx, h[1] - gy) / WS).toFixed(1) + ' m short'; }
        const h = Explore.here(); return { legs: wps.length, legsOk, climb, ticks, worstGrade: +worst.toFixed(2), steepWin, wins, maxDropPer24: +maxDrop.toFixed(2), end: h.map(Math.round), z: Math.round(M3.meshH(h[0], h[1])), bad, track }; };
      window.__direct = (tx, ty, up, dist, el, az) => { const ty3 = M3.meshH(tx, ty) + up; const P = new THREE.Vector3(tx + Math.sin(az) * Math.cos(el) * dist, ty3 + Math.sin(el) * dist, ty + Math.cos(az) * Math.cos(el) * dist);
        window.__forceCam = { P, L: new THREE.Vector3(tx, ty3, ty), D: 400, near: 1.2, far: 60000, fov: 50 };
        if (!Explore.tick.__wrapped) { const o = Explore.tick; const w = function (dt) { o.call(this, dt); if (window.__forceCam) M3.st.camOv = window.__forceCam; }; w.__wrapped = true; Explore.tick = w; }
        for (let i = 0; i < 2; i++) Explore.tick(1 / 30); try { M3.place(CityMap.cam, 'keep'); } catch (e) {} };
    });
    // ---- 1. the BFS proof
    const t0 = Date.now(); const A = await conn.analyse(p); console.log('BFS ' + (Date.now() - t0) + ' ms'); const S = conn.check(A, ok);
    for (const k of ['tree>valley', 'valley>tree', 'hollow>valley', 'valley>hollow', 'hollow>tree', 'tree>hollow']) console.log('  strict ' + k + ': ' + (A.strict[k] || []).map((r) => r.len + '[' + r.from + '>' + r.to + ']').join('  '));
    for (const k of ['tree>valley', 'hollow>valley']) console.log('  game   ' + k + ': ' + (A.game[k] || []).length + ' routes');
    fs.writeFileSync((process.env.NOTES || '/tmp') + '/conn_analysis.json', JSON.stringify(A));
    if (process.env.DUMPNV) { const dir = process.env.DUMPNV; fs.mkdirSync(dir, { recursive: true }); const D = await p.evaluate(() => { const NV = Explore.NV, b64 = (a) => { let s = ''; const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); for (let i = 0; i < u.length; i += 30000) s += String.fromCharCode.apply(null, u.subarray(i, i + 30000)); return btoa(s); }; const T = W.heartwood;
        return { meta: { nx: NV.nx, ny: NV.ny, h0: NV.h0, hs: NV.hs, REG: Explore.REG, C: Explore.C, places: Explore.places().map((q) => ({ id: q.id, x: q.x, y: q.y })) }, cls: b64(NV.cls), sl2: b64(NV.sl2), h: b64(NV.h), tree: { x: T.x, y: T.y, in: T.in, ramps: GRAND.ramps.list.map((R) => ({ P: R.P.map((q) => q.map(Math.round)), ha: R.ha, hb: R.hb })) } }; });
      fs.writeFileSync(dir + '/nv.json', JSON.stringify(D.meta)); fs.writeFileSync(dir + '/nv_tree.json', JSON.stringify(D.tree)); for (const k of ['cls', 'sl2', 'h']) fs.writeFileSync(dir + '/nv_' + k + '.bin', Buffer.from(D[k], 'base64')); console.log('dumped nav grid to ' + dir); }
    if (process.env.BFSONLY) { ok(errs.length === 0, 'no page errors'); await b.close(); console.log(fails ? `${fails} FAILED (BFS only)` : 'ALL PASS'); process.exit(fails ? 1 : 0); }
    // ---- 2. really walking: down each Lumen front ramp to the valley floor, and back up
    const walked = {};
    const rampWay = A.ramps.map((R, i) => { const tail = A.strict['rampEnd' + i + '>valley'][0]; return { i, tail: tail.pts }; });
    for (const rw of rampWay) { if (process.env.STILLONLY) break; if (!ALL && rw.i === 2 && process.env.QUICK) continue;
      const down = await p.evaluate(([i, tail, door]) => { const R = GRAND.ramps.list[i], P = R.P, wps = []; Explore.enter(door[0], door[1]); for (let q = 0; q < 8; q++) Explore.tick(1 / 30); for (let a = 0; a < P.length; a += Math.max(1, Math.round(P.length / 12))) wps.push(P[a]); wps.push(P[P.length - 1]); for (let t = 3; t < tail.length; t += 4) wps.push(tail[t]); wps.push(tail[tail.length - 1]); window.__wps = wps; return window.__route(wps, 9000); }, [rw.i, rw.tail, A.pl.tree]);
      ok(down.climb === 0 && down.legsOk === down.legs && !down.bad, `walked the Character down from the Lumen tree over ramp ${rw.i} to the valley floor: ${down.ticks} ticks, ${down.legsOk}/${down.legs} legs, climb ticks ${down.climb}, ended ${down.end} at ${down.z} u high, steepest ${down.worstGrade} over 24 u, ${down.steepWin}/${down.wins} windows over 0.62 ${down.bad || ''}`);
      walked['down' + rw.i] = down.track;
      const up = await p.evaluate(() => { const w = window.__wps.slice().reverse(); return window.__route(w, 9000); }); ok(up.climb === 0 && up.legsOk === up.legs && !up.bad, `walked back up over ramp ${rw.i} to the Lumen tree: ${up.ticks} ticks, ${up.legsOk}/${up.legs} legs, climb ticks ${up.climb}, ended ${up.end} at ${up.z} u high, steepest ${up.worstGrade} over 24 u ${up.bad || ''}`); walked['up' + rw.i] = up.track; }
    const hl = process.env.STILLONLY ? { a: { climb: 0, track: [] }, b: { climb: 0, track: [] } } : await p.evaluate(([rim, tree]) => { Explore.enter(rim[0], rim[1]); for (let q = 0; q < 8; q++) Explore.tick(1 / 30); const a = window.__route([tree], 9000), b = window.__route([rim], 9000); return { a, b }; }, [A.pl.rim, A.pl.tree]);
    ok(hl.a.climb === 0 && !hl.a.bad && hl.b.climb === 0 && !hl.b.bad, `walked hollow platform -> Lumen tree (${hl.a.ticks} ticks) and back (${hl.b.ticks} ticks), climb ticks ${hl.a.climb + hl.b.climb}`); walked.hollow = hl.a.track.concat(hl.b.track.reverse());
    // ---- 3. stills
    if (SHOT) {
      // the tail slope: the Character part way down ramp 0's tail (the front ramp), looking down it from the ramp end
      const still = async (ti, fr, dist, el, up, name) => { const tl = rampWay[ti].tail, E = A.ramps[ti].e, tm = tl[Math.min(tl.length - 1, Math.round(tl.length * fr))];
        await p.evaluate(([tm, E, U, dist, el, up]) => { Explore.enter(tm[0], tm[1]); for (let q = 0; q < 8; q++) Explore.tick(1 / 30); const az = Math.atan2(U[0] - tm[0], U[1] - tm[1]); window.__direct(tm[0], tm[1], up, dist, el, az); }, [tm, E, tl[Math.round(tl.length * Math.max(0, fr - 0.1))], dist, el, up]); await shot(name); await p.evaluate(() => { window.__forceCam = null; M3.st.camOv = null; }); };
      if (process.env.TRY) { let n = 0; for (const v of process.env.TRY.split(';')) { const [ti, fr, d, el, up] = v.split(',').map(Number); await still(ti, fr, d, el, up, 'try' + (n++) + '_r' + ti); } }
      await still(+(process.env.TAIL || 0), +(process.env.TF || 0.35), +(process.env.TD || 300), +(process.env.TEL || 0.22), +(process.env.TUP || 10), 'lumen_tail_slope');
      // the overview map: nav classes with the routes and the walked tracks drawn on it
      const png = await p.evaluate(([A, walked]) => { const NV = Explore.NV, REG = Explore.REG, C = Explore.C, X0 = -6600, X1 = 9800, Y0 = -7800, Y1 = 9800, PX = 14, W = Math.round((X1 - X0) / (C * 1) / 1 * 1 / 1), Hh = Math.round((Y1 - Y0) / C);
        const cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const g = cv.getContext('2d'), im = g.createImageData(W, Hh), d = im.data; const i0 = Math.round((X0 - REG.X0) / C), j0 = Math.round((Y0 - REG.Y0) / C);
        for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const k = (j0 + j) * NV.nx + i0 + i, o = (j * W + i) * 4, c = NV.cls[k], z = (NV.h0 + NV.h[k] * NV.hs) / 1900; let r = 20, gg = 22, bb = 28; if (c === 1 || c === 3) { const t = Math.max(0, Math.min(1, z)); r = 70 + 150 * t; gg = 84 + 140 * t; bb = 66 + 120 * t; if (NV.sl2[k]) { r = 240; gg = 170; bb = 40; } if (c === 3) { r = 80; gg = 120; bb = 220; } } d[o] = r; d[o + 1] = gg; d[o + 2] = bb; d[o + 3] = 255; }
        g.putImageData(im, 0, 0); const P = (q) => [(q[0] - X0) / C, (q[1] - Y0) / C]; const line = (pts, col, w, dash) => { g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash || []); g.beginPath(); pts.forEach((q, n) => { const [x, y] = P(q); n ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); g.setLineDash([]); };
        const cols = { 'tree>valley': ['#ff4040', '#ff9a30', '#ffe040', '#ff40c0', '#c06bff'], 'hollow>valley': ['#40ffd0', '#30c0ff', '#4080ff', '#a0ff40', '#20e090'], 'hollow>tree': ['#ffffff'] };
        for (const k in cols) (A.strict[k] || []).forEach((r, n) => { if (k === 'hollow>tree' && n > 2) return; line(r.pts, cols[k][n % cols[k].length], 5); });
        for (const k in walked) line(walked[k], '#101010', 2, [6, 5]);
        const dot = (q, col, txt) => { const [x, y] = P(q); g.fillStyle = col; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 2; g.stroke(); g.font = 'bold 22px sans-serif'; g.fillStyle = '#fff'; g.strokeText(txt, x + 15, y + 8); g.fillText(txt, x + 15, y + 8); };
        dot(A.pl.rim, '#ffffff', 'hollow platform (rim)'); dot(A.pl.city, '#ffffff', 'hollow platform (Colossus)'); dot(A.pl.tree, '#ffee00', 'Lumen tree door'); A.ramps.forEach((R, i) => { dot(R.e, '#ff8000', 'ramp ' + i + ' end'); dot(R.a, '#00c0ff', 'ramp ' + i + ' start'); }); for (const k of ['tree>valley', 'hollow>valley']) (A.strict[k] || []).forEach((r) => dot(r.to, '#30ff30', 'valley'));
        g.save(); g.translate(0, 796); g.fillStyle = 'rgba(0,0,0,.78)'; g.fillRect(14, 14, 926, 214); g.font = 'bold 26px sans-serif'; g.fillStyle = '#fff'; g.fillText('Walking routes (plain walking: slope < 0.62, rise <= 1.85 m a step)', 26, 46); g.font = '21px sans-serif';
        const n = (k) => (A.strict[k] || []).length; g.fillText('Lumen tree -> valley floor: ' + n('tree>valley') + ' routes (' + n('valley>tree') + ' back)  [red, orange, yellow, pink, violet]', 26, 80); g.fillText('hollow platform -> valley floor: ' + n('hollow>valley') + ' routes (' + n('valley>hollow') + ' back)  [teal, blue, ...]', 26, 108); g.fillText('hollow platform <-> Lumen tree: ' + n('hollow>tree') + ' routes (' + n('tree>hollow') + ' back)  [white: first 3]', 26, 136);
        g.fillText('dashed black: the Character\'s own walks (down and back up every ramp)', 26, 164); g.fillText('dark = not walkable, orange = steep but planner-walkable, grey-green = walkable (lighter = higher)', 26, 192); g.fillText('x ' + X0 + '..' + X1 + ', y ' + Y0 + '..' + Y1 + ' (1 px = ' + C + ' u)', 26, 218); g.restore();
        return cv.toDataURL('image/png'); }, [A, walked]);
      fs.writeFileSync(SHOT + '/routes_overview.png', Buffer.from(png.split(',')[1], 'base64')); console.log('shot routes_overview');
    }
    ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  } finally { await b.close(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();

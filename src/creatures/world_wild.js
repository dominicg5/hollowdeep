/* ---------- (Dominic via Art, 1 Dec 2026: 'plan the same quantities of each creature as we did with the golems. We should be spawning creatures around the hollow
   not in it'; 'Bosses should be tiered from level 15 then 25 then 35') the wild creatures on the overworld map: WILD_SPAWNS (src/creatures/wild_spawns.js) zones,
   placed, built, drawn and fought through WorldGolems (src/creatures/world_golems.js) - each wild creature is one more entry in its list, in a zone of its own
   (W.fields['w<zone>'], wild: true) instead of an ore field:
   - spawn: seeded picks inside its zone, then the golems' ring search; kept only on the golems' spawn ground (walkable, footprint <= SPAWN_SLOPE_DEG, NODE_CLEAR_M
     off every ore node, SPAWN_GAP_M from every golem and wild spawn already placed) that is also on her connected ground, in its zone's region / lake shore, and
     free(): outside every ore field + FIELD_CLEAR_M, outside the Hollow (+ HOLLOW_CLEAR_M), off the water (WATER_CLEAR_M) and the Forge works (FORGE_CLEAR_M)
   - wander: the golems' rules (its spawn's Voronoi cell inside its zone, <= MAX_SLOPE_DEG, off the rocks) + free() on every step, hunting too
   - its combat row: the creature's own row (model, clips, size) with the level from WILD_SPAWNS.LEVEL and stats from WILD_SPAWNS.TIERS (map only) ---------- */
const WorldWild = (() => {
  const D = () => WILD_SPAWNS, WS = () => Explore.WS, rows = {}, st = { zones: 0, n: 0, placed: 0, tries: 0, ring: 0, unfixed: 0, ms: 0 };
  function stats(lv) { const T = D().TIERS; let a = T[0], b = T[1]; for (let i = 0; i < T.length - 1; i++) { a = T[i]; b = T[i + 1]; if (lv <= b[0]) break; }
    const t = (lv - a[0]) / (b[0] - a[0]), f = (k) => Math.round(a[k] + (b[k] - a[k]) * t), hp = f(1); return { level: lv, hp, str: Math.max(1, f(2)), def: Math.max(0, f(3)), acc: f(4), xp: creatureXp(hp, lv) }; }
  function row(kind) { if (rows[kind]) return rows[kind]; const C = Creatures.get(kind), lv = D().LEVEL[kind]; if (!C || !lv) return null;
    return (rows[kind] = Object.assign({}, C, stats(lv), { wild: true, boss: D().BOSSES.includes(kind) })); }
  // the wild entries: one pseudo-field per zone, COUNT / BOSS_COUNT creatures (as the zone table splits them), a seeded first pick inside the zone
  function add(W) { const Z = D(); if (!Z.ON) return 0; let sd = Z.SEED; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647, u = WS(); let n = 0;
    Z.ZONES.forEach((z, zi) => { const [kind, x, y, Rm, cnt, reg, lake, shore, home] = z, C = row(kind); if (!C) return; const key = 'w' + String(zi).padStart(2, '0');
      W.fields[key] = { id: key, wild: true, kind, x, y, R: Rm * u, reg, lake, shore, home };
      for (let i = 0; i < cnt; i++) { const a = r() * 6.283, rr = Math.sqrt(r()) * Rm * u * 0.95, sx = x + Math.cos(a) * rr, sy = y + Math.sin(a) * rr;
        W.list.push({ id: 'w_' + kind + '_' + key + '_' + String(i).padStart(2, '0'), fid: key, kind, C, wild: true, extra: true, ax: sx, ay: sy, sx, sy, x: sx, y: sy, face: r() * 6.283, spawnSlope: null, wr: Rm * u, hp: C.hp, dead: 0, sink: 0, hunt: false, inst: null, anim: null, once: 0, atkT: 0, bite: 0, wp: null, pause: r() * 3, d: 1e9 }); n++; } });
    st.zones = Z.ZONES.length; st.n = n; return n; }
  // never in an ore field (+ FIELD_CLEAR_M), the Hollow (+ HOLLOW_CLEAR_M), the water or the Forge works
  function free(W, x, y) { const Z = D(), u = WS(), fc = Z.FIELD_CLEAR_M * u; for (const id in W.fields) { const f = W.fields[id]; if (f.wild) continue; if (Math.hypot(x - f.x, y - f.y) < f.R + fc) return false; }
    if (typeof hollowDist === 'function' && hollowDist(x, y) < Z.HOLLOW_CLEAR_M * u) return false;
    if (typeof GRAND !== 'undefined' && GRAND.wet && GRAND.wet(x, y, Z.WATER_CLEAR_M * u)) return false;
    if (typeof FORGE !== 'undefined' && FORGE.keepOut && FORGE.keepOut(x, y, Z.FORGE_CLEAR_M * u)) return false; return true; }
  function own(W, g, x, y) { const f = W.fields[g.fid]; return !!f && Math.hypot(x - f.x, y - f.y) <= f.R && free(W, x, y); }
  function onMain(x, y) { const NV = Explore.NV; if (!NV || !NV.comp) return true; if (NV.mainRef !== NV.size) { NV.mainRef = NV.size; NV.main = NV.size.indexOf(Math.max(...NV.size)); }
    const i = Math.floor((x - Explore.REG.X0) / Explore.C), j = Math.floor((y - Explore.REG.Y0) / Explore.C); if (i < 0 || j < 0 || i >= NV.nx || j >= NV.ny) return false; return NV.comp[j * NV.nx + i] === NV.main; }
  // the spawn check: the golems' (walkable, <= SPAWN_SLOPE_DEG, NODE_CLEAR_M, SPAWN_GAP_M) + its zone / region / lake shore + free() + her connected ground
  function okSpawn(W, H, g, x, y) { const T = WORLD_GOLEMS, u = WS(), f = W.fields[g.fid]; if (Math.hypot(x - f.x, y - f.y) > f.R) return false; if (Explore.clsAt(x, y) !== 1) return false;
    if (H.nodeDist(x, y) < T.NODE_CLEAR_M * u || !H.gapOK(x, y) || !free(W, x, y) || !onMain(x, y)) return false;
    if (f.reg >= 0 && typeof regionAt === 'function' && regionAt(x, y) !== f.reg) return false;
    if (f.lake >= 0) { const L = GRAND.water && GRAND.water.lakes && GRAND.water.lakes[f.lake]; if (L && GRAND.lakeE(L, x, y) > f.shore * u) return false; }
    return H.slopeDeg(x, y) <= T.SPAWN_SLOPE_DEG; }
  // placed once per ore-node set, after the golems (their spawns count for the gap): keep a good spot; else SPAWN_TRIES seeded picks in the zone; else the golems' ring search
  function place(W, H0) { const t0 = performance.now(), T = WORLD_GOLEMS, u = WS(), gap = T.SPAWN_GAP_M * u, cell = gap, grid = new Map(), key = (i, j) => i + ',' + j;
    const put = (x, y) => { const k = key(Math.floor(x / cell), Math.floor(y / cell)); (grid.get(k) || grid.set(k, []).get(k)).push([x, y]); };
    const gapOK = (x, y) => { const i = Math.floor(x / cell), j = Math.floor(y / cell); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = grid.get(key(i + a, j + b)); if (L) for (const p of L) if (Math.hypot(p[0] - x, p[1] - y) < gap) return false; } return true; };
    const H = Object.assign({ gapOK }, H0); for (const g of W.list) if (!g.wild) put(g.sx, g.sy); let sd = D().SEED + 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    Object.assign(st, { placed: 0, tries: 0, ring: 0, unfixed: 0 });
    for (const g of W.list) { if (!g.wild) continue; const f = W.fields[g.fid], at = !g.inst && g.x === g.sx && g.y === g.sy; let p = null;
      if (okSpawn(W, H, g, g.ax, g.ay)) p = [g.ax, g.ay];
      for (let k = 0; k < D().SPAWN_TRIES && !p; k++) { st.tries++; const a = r() * 6.283, rr = Math.sqrt(r()) * f.R, x = f.x + Math.cos(a) * rr, y = f.y + Math.sin(a) * rr; if (okSpawn(W, H, g, x, y)) p = [x, y]; }
      if (!p) { for (let rm = 1; rm <= f.R / u * 2 && !p; rm += rm < T.NUDGE_MAX_M ? 1 : T.FAR_STEP_M) { const nb = rm < T.NUDGE_MAX_M ? 16 : 32; for (let k = 0; k < nb && !p; k++) { const a = k * 2 * Math.PI / nb, x = g.ax + Math.cos(a) * rm * u, y = g.ay + Math.sin(a) * rm * u; if (okSpawn(W, H, g, x, y)) p = [x, y]; } } if (p) st.ring++; }
      if (p) { g.ax = p[0]; g.ay = p[1]; g.unfixed = false; st.placed++; } else { st.unfixed++; g.unfixed = true; p = [g.ax, g.ay]; }
      put(p[0], p[1]); g.sx = p[0]; g.sy = p[1]; if (at) { g.x = p[0]; g.y = p[1]; } }
    st.ms = +(performance.now() - t0).toFixed(1); }
  return { add, row, stats, free, own, okSpawn, place, onMain, get st() { return st; } };
})();

/* ---------- THREAD + BRAID DROPS (Dominic via Art, 3 Dec 2026: drop_table_v1 approved). A kill can drop a Thread (4 % active / 1 % idle, bosses 5 % / 1.25 %) and a boss kill can
   also drop a Braid (0.5 % / 0.12 %, never guaranteed, no pity). Numbers: THREAD_DROPS (src/threads/drops_data.js, generated from Mia's drop_table_model.py). Drops only: the
   Threads' effects are still NOT applied. Nothing raises the odds (Fortune and the Lure nodes do not touch Thread drops).
   One drop: roll the kill (active / idle) -> the tier from the creature's level band (Rare opens at Lv 8, Epic at Lv 15; boss split U 62 / R 30 / E 8) -> the Thread inside the tier by
   weight (Common / Uncommon: every Thread of the tier weighs 1, the creature's 2-3 favourites x8 / x5 / x3; Rare / Epic: only its favourites) -> the copies (Common x1-3, Uncommon x1-2,
   Rare / Epic x1). A tier with no open Thread for this creature falls one tier down. The optional Threads (Stride, Kindling, Iron, Gold) stay out of every pool.
   Hooks: WorldGolems.die -> onKill (every map kill), IdleCombat.settle -> settle (offline: a few binomial rolls for the whole batch, not a loop over the kills).
   Grants into ThreadKit.add (the bag the equip flow and the picker read); the toast is the global toast(), the same as the beast Knots toast.
   Events: window 'hd:threaddrop' { source: 'active' | 'idle', offline, creature, threads: [{ id, n, tier }], braids: [id] }.
   Public API (window.ThreadDrops):
     dist(id, level) -> { threadId: p }                chance each Thread is THE one picked, given a drop (the model's dist())
     perKill(id, source, level) -> { any, threads: {id: p}, braids: {id: p} }   chance per kill (Thread copies not counted)
     pick(id, level, def?) -> { id, tier, n } | null   one drop's Thread (no kill roll, nothing granted); def = a custom creature (tests)
     rollKill(id, source, level) -> { thread, braid }  one kill's roll, nothing granted
     onKill({ id, level, source }) -> result           roll + grant + toast (the map kill hook); source defaults to active / idle by IdleCombat.main()
     bulk(id, kills, source, level) -> result          n kills settled statistically (binomial per tier / Thread), nothing granted
     settle({ id, kills, level }) -> result            bulk as idle + grant + one toast (the offline hook)
     band(level) tierSplit(level) setRng(fn|null) seeded(seed) setOptional(bool) isBoss(id) ids() ---------- */
const ThreadDrops = (() => {
  const D = THREAD_DROPS, TI = D.TIERS;
  let rng = Math.random, optOn = !!D.OPTIONAL_ON;
  const has = () => typeof ThreadKit !== 'undefined' && typeof S !== 'undefined' && !!S;
  const isBoss = (id) => !!D.BOSSES[id];
  const def_ = (id) => D.BOSSES[id] || D.CREATURES[id] || null;
  const allowed = (t) => optOn || D.OPTIONAL.indexOf(t) < 0;
  const mode = () => (typeof IdleCombat !== 'undefined' && IdleCombat.main && IdleCombat.main() ? 'idle' : 'active');
  const bandOf = (lv) => { const B = D.BANDS; lv = Math.floor(+lv) || 1; for (const b of B) if (lv <= b.to) return b; return B[B.length - 1]; };
  const lvOf = (id, lv, def) => (lv > 0 ? lv : def && def.lv ? def.lv : 1);

  // ---- the pool for one tier, and the plan for one creature at one level (cached) ----
  function tierPool(def, tier, boss) { const out = [];
    if (boss) { for (const [t, w] of def.pool) if (D.TIER[t] === tier && allowed(t)) out.push([t, w]); return out; }
    const fav = {}; def.favs.forEach((t, i) => { fav[t] = D.MULT[i]; });
    if (tier === 'c' || tier === 'u') { for (const t in D.TIER) if (D.TIER[t] === tier && allowed(t)) out.push([t, fav[t] || 1]); return out; }
    def.favs.forEach((t, i) => { if (D.TIER[t] === tier && allowed(t)) out.push([t, D.MULT[i]]); }); return out; }
  const cache = new Map(); let wcache = new WeakMap();
  function plan(id, lv, def) { const boss = def ? !!def.pool : isBoss(id); def = def || def_(id); if (!def) return null; lv = lvOf(id, lv, def);
    const reg = def === D.BOSSES[id] || def === D.CREATURES[id], key = reg ? id + '@' + lv : '@' + lv, C = reg ? cache : (wcache.get(def) || wcache.set(def, new Map()).get(def)); if (C.has(key)) return C.get(key);
    const split = boss ? D.BOSS_SPLIT : bandOf(lv).split, acc = {};
    TI.forEach((tier, ti) => { const p = split[tier]; if (!(p > 0)) return; let k = ti, pl;
      for (;;) { const tk = TI[k]; pl = boss || lv >= D.OPEN[tk] ? tierPool(def, tk, boss) : []; if (pl.length || k === 0) break; k--; }
      if (!pl.length) return; const e = acc[k] || (acc[k] = { tier: TI[k], p: 0, pool: pl, total: pl.reduce((a, q) => a + q[1], 0) }); e.p += p; });
    const steps = Object.keys(acc).map(Number).sort((a, b) => a - b).map((k) => acc[k]); const P = { boss, lv, steps, sum: steps.reduce((a, s) => a + s.p, 0) };
    C.set(key, P); return P; }
  function dist(id, level) { const P = plan(id, level), out = {}; if (!P) return out;
    for (const s of P.steps) for (const [t, w] of s.pool) out[t] = (out[t] || 0) + s.p * w / s.total; return out; }
  const tierSplit = (level) => Object.assign({}, bandOf(level).split);

  // ---- one drop ----
  function copies(tier) { const q = D.QTY[tier]; let u = rng(); for (const [n, p] of q) { if ((u -= p) < 0) return n; } return q[q.length - 1][0]; }
  function pickIn(pool, total) { let u = rng() * total; for (const [t, w] of pool) { if ((u -= w) < 0) return t; } return pool[pool.length - 1][0]; }
  function pick(id, level, def) { const P = plan(id, level, def); if (!P || !P.steps.length) return null; let u = rng() * P.sum, s = P.steps[P.steps.length - 1];
    for (const q of P.steps) { if ((u -= q.p) < 0) { s = q; break; } } const t = pickIn(s.pool, s.total); return { id: t, tier: s.tier, n: copies(s.tier) }; }
  const rate = (boss, source) => D.RATE[boss ? 'boss' : 'regular'][source === 'idle' ? 'idle' : 'active'];
  function rollKill(id, source, level) { const def = def_(id); if (!def) return { thread: null, braid: null }; const boss = isBoss(id); source = source === 'idle' ? 'idle' : 'active';
    let braid = null; if (boss && rng() < D.BRAID[source]) braid = def.braids[rng() < 0.5 ? 0 : 1];   // the Braid roll and the Thread roll are separate, so a kill can give both
    const thread = rng() < rate(boss, source) ? pick(id, level) : null; return { thread, braid }; }
  function perKill(id, source, level) { const def = def_(id), o = { any: 0, threads: {}, braids: {} }; if (!def) return o; const boss = isBoss(id), p = rate(boss, source); o.any = p;
    const d = dist(id, level); for (const t in d) o.threads[t] = p * d[t]; if (boss) for (const b of def.braids) o.braids[b] = D.BRAID[source === 'idle' ? 'idle' : 'active'] / 2; return o; }

  // ---- n kills at once: the exact binomial by geometric skipping (cost ~ the number of drops, never the number of kills) ----
  function binom(n, p) { if (!(n > 0) || !(p > 0)) return 0; if (p >= 1) return n; const flip = p > 0.5, q = flip ? 1 - p : p, lq = Math.log1p(-q); let x = 0, i = -1;
    for (;;) { i += Math.floor(Math.log(1 - rng()) / lq) + 1; if (i >= n) break; x++; } return flip ? n - x : x; }
  // split n draws over weights (sequential conditional binomials = one multinomial)
  function split(n, ws) { const out = []; let rem = n, w = ws.reduce((a, b) => a + b, 0); ws.forEach((x, i) => { const c = i === ws.length - 1 ? rem : binom(rem, w > 0 ? Math.min(1, x / w) : 0); out.push(c); rem -= c; w -= x; }); return out; }
  function bulk(id, kills, source, level) { const def = def_(id), res = { id, kills: Math.max(0, Math.floor(+kills || 0)), source: source === 'idle' ? 'idle' : 'active', drops: 0, threads: {}, tiers: { c: 0, u: 0, r: 0, e: 0 }, braids: {} };
    if (!def || !res.kills) return res; const boss = isBoss(id), n = binom(res.kills, rate(boss, res.source));
    if (boss) { const nb = binom(res.kills, D.BRAID[res.source]); if (nb) { const a = binom(nb, 0.5); if (a) res.braids[def.braids[0]] = a; if (nb - a) res.braids[def.braids[1]] = nb - a; } }
    const P = plan(id, level); if (!P || !P.steps.length || !n) return res; res.drops = n;
    split(n, P.steps.map((s) => s.p)).forEach((cnt, si) => { const s = P.steps[si]; if (!cnt) return; res.tiers[s.tier] += cnt;
      split(cnt, s.pool.map((q) => q[1])).forEach((c, ti) => { if (!c) return; const t = s.pool[ti][0]; let m = c; if (s.tier === 'c' || s.tier === 'u') { m = 0; for (let k = 0; k < c; k++) m += copies(s.tier); } res.threads[t] = (res.threads[t] || 0) + m; }); });
    return res; }

  // ---- grant + show ----
  const T_ = () => D.TEXT, nm = (id) => { const it = typeof ThreadKit !== 'undefined' ? ThreadKit.item(id) : null; return it ? it.name : id; };
  const say = (m) => { if (typeof toast === 'function') toast(m); };
  const fire = (d) => { try { window.dispatchEvent(new CustomEvent('hd:threaddrop', { detail: d })); } catch (e) {} };
  const label = (t) => T_().thread.replace('{tier}', T_().rare[t.tier] || '').replace('{name}', nm(t.id).replace(/^Thread of /, '')).replace('{qty}', t.n > 1 ? ' \u00d7' + t.n : '');
  function onKill(k) { if (!has() || !k || !def_(k.id)) return null; const source = k.source || mode(), r = rollKill(k.id, source, k.level); if (!r.thread && !r.braid) return { source, thread: null, braid: null };
    const threads = [], braids = []; if (r.thread) { ThreadKit.add(r.thread.id, r.thread.n); threads.push(r.thread); } if (r.braid) { ThreadKit.add(r.braid, 1); braids.push(r.braid); }
    const list = threads.map((t) => '\ud83e\uddf5 ' + label(t)).concat(braids.map((b) => '\ud83e\uddf5 ' + nm(b))).join(', '); say(T_().drop.replace('{list}', list));
    fire({ source, offline: false, creature: k.id, threads, braids }); return { source, thread: r.thread, braid: r.braid }; }
  function settle(k) { if (!has() || !k || !def_(k.id)) return null; const b = bulk(k.id, k.kills, 'idle', k.level); const threads = [], braids = [];
    for (const t in b.threads) { ThreadKit.add(t, b.threads[t]); threads.push({ id: t, n: b.threads[t], tier: D.TIER[t] }); } for (const q in b.braids) { ThreadKit.add(q, b.braids[q]); for (let i = 0; i < b.braids[q]; i++) braids.push(q); }
    const nT = threads.reduce((a, t) => a + t.n, 0), part = [];
    if (nT) part.push('\ud83e\uddf5 ' + nT + (nT === 1 ? ' Thread' : ' Threads')); if (braids.length) part.push('\ud83e\uddf5 ' + braids.length + (braids.length === 1 ? ' Braid' : ' Braids'));
    const off = k.offline !== false; /* (idle timer) k.offline === false: an online timer batch: the plain 'Dropped:' toast, not 'While away:' */ if (part.length) say((off ? T_().away : T_().drop).replace('{list}', part.join(', '))); if (part.length) fire({ source: 'idle', offline: off, creature: k.id, threads, braids });
    return { kills: b.kills, drops: b.drops, tiers: b.tiers, threads, braids }; }

  const setRng = (f) => { rng = typeof f === 'function' ? f : Math.random; };
  const seeded = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const setOptional = (on) => { optOn = !!on; cache.clear(); wcache = new WeakMap(); };
  // (3 Dec, idle timer) while idle combat is on the visible kill pays nothing; the timer's batches do: every paid batch (online tick or time away) rolls its kills here, as idle, and its chips land on the While you were away card
  if (typeof IdleCombat !== 'undefined' && IdleCombat.onBatch) IdleCombat.onBatch('threads', (bt) => { const r = settle({ id: bt.kind, kills: bt.kills, level: bt.level, offline: bt.away }); if (!r) return null; const nT = r.threads.reduce((a, t) => a + t.n, 0), chips = [];
    if (nT) chips.push('\ud83e\uddf5 ' + nT + (nT === 1 ? ' Thread' : ' Threads')); if (r.braids.length) chips.push('\ud83e\uddf5 ' + r.braids.length + (r.braids.length === 1 ? ' Braid' : ' Braids')); return { drops: r.drops, threads: r.threads, braids: r.braids, chips }; });
  return { CFG: D, band: (lv) => bandOf(lv).id, tierSplit, dist, perKill, pick, rollKill, onKill, bulk, settle, setRng, seeded, setOptional, isBoss, ids: () => Object.keys(D.CREATURES).concat(Object.keys(D.BOSSES)), plan };
})();

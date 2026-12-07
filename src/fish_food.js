/* ---------- Fish food: weight roll, size grade, portions, the Fishing Stringer, cooked vs raw, beast feeding and combat meals (design: fish_size_food_v3.md).
   Numbers: FISH_FOOD (src/fish_food_data.js). State lives on S.fishFood (an unknown top-level key survives load()); it is created lazily by st().
   Raw fish on the stringer (and processed raw portions) stay raw. Only cooked portions can be eaten or fed; feed() and eat() refuse raw with why: 'raw'.
   FOOD TIERS (Art v2, FISH_FOOD.TIERS): a food item is a portion of one TIER (its fish's Fishing level floored to the 5-level step, tierOf) and one RARITY. raw and cooked are kept book[tier][rarity] = portions.
   Eating heals the tier's FLAT HP for that rarity (hpOf): no percentage of max HP and no per-fight cap. Feeding a beast pays Bond XP by the food's level and rarity (TIERS[].bond / BOND_CFG.FEED.XP), one item per feed, and spends the cheapest food first.
   FishFood.cook() is the hook a future Cooking skill will call (COOK table, cooking level is a placeholder and does not change yield yet). The skill and its UI are not built, so a normal session has nothing cooked, and nothing can be eaten or fed.
   No player-facing UI ships here (the placeholder Stringer screen is out of the build; Art will design it). No toasts.
   The Fishing skill (src/fishing.js) calls roll(species, { level, mode, rarity }) then catchFish(fish) for each landed fish, or catchStack(stack) for an away batch (grouped stacks).
   Bond XP: when Tether Bond is present, feeding goes through BeastBond.feed (the 10,000/day cap lives there, not also here). Until then XP is kept on S.fishFood.bondXp[uid] so it can be moved over. Feeding and eating pull from the backpack, then the vault, then the cooked book. ---------- */
const FishFood = (() => {
  const C = FISH_FOOD, R = C.RARITY;
  const has = () => typeof S !== 'undefined' && !!S;
  const SP = {}; for (const r of C.FISH) SP[r[0]] = { id: r[0], name: r[1], site: r[2], rarity: r[3], min: r[4], typ: r[5], max: r[6] };
  const ids = Object.keys(SP);
  const listeners = [];
  const fire = (ev, d) => { for (const f of listeners) { try { f(ev, d); } catch (e) { /* a listener must not break fishing */ } } };
  const save_ = () => { if (typeof save === 'function' && has()) save(); };
  const int = (v) => Math.max(0, Math.floor(+v || 0));
  const emptyStacks = () => { const o = {}; for (const r of C.RARITY_ORDER) o[r] = 0; return o; };
  // ---- food tiers: C.TIERS rows by level; a book is { '<tier lv>': { common, rare, super } } (portions)
  const TIER = {}; for (const t of C.TIERS) TIER[t.lv] = t;
  const TLV = C.TIERS.map((t) => t.lv).sort((a, b) => a - b);
  const levelOf = (sp) => { try { const r = typeof FISHING_CFG !== 'undefined' && FISHING_CFG.FISH ? FISHING_CFG.FISH.find((x) => x[0] === sp) : null; return r ? Math.max(1, Math.floor(+r[3] || 1)) : 1; } catch (e) { return 1; } };
  // a Fishing level -> its food tier: floor to the 5-level step (Lv 1-4 stay at 1), then the highest tier at or below it
  function tierAt(L) { L = Math.max(1, Math.floor(+L || 1)); const q = Math.max(TLV[0], Math.floor(L / C.STEP) * C.STEP); let t = TLV[0]; for (const v of TLV) if (v <= q) t = v; return t; }
  const tierOf = (sp) => tierAt(levelOf(sp));
  const hpOf = (tier, rarity) => { const t = TIER[tier], i = C.RARITY_ORDER.indexOf(rarity); return t && i >= 0 ? t.hp[i] : 0; };
  // Bond XP for one food item of this tier and rarity (size does not matter). From Lv 65 up the row holds the Lv 60 values already stored on the tier.
  const bondOf = (tier, rarity) => { const i = C.RARITY_ORDER.indexOf(rarity); if (i < 0) return 0; if (typeof BOND_CFG !== 'undefined' && BOND_CFG.FEED && BOND_CFG.FEED.XP) { const keys = Object.keys(BOND_CFG.FEED.XP).map(Number).sort((a, b) => a - b); let lv = Math.max(1, Math.floor(+tier || 1)); if (BOND_CFG.FEED.holdLv && lv > BOND_CFG.FEED.holdLv) lv = BOND_CFG.FEED.holdLv; let hit = keys[0]; for (const k of keys) if (k <= lv) hit = k; const row = BOND_CFG.FEED.XP[hit]; return row ? (row[i] || 0) : 0; } const t = TIER[tier] || TIER[60] || TIER[1]; return t && t.bond ? (t.bond[i] || 0) : 0; };
  const tierName = (tier) => (TIER[tier] ? TIER[tier].name : null);
  // the icon art a tier shows: its own, else the highest one painted at or below it
  const iconLv = (tier) => { let n = null; for (const t of C.TIERS) if (t.lv <= tier && t.icon != null) n = t.icon; return n != null ? n : (C.TIERS.find((t) => t.icon != null) || {}).icon; };
  const iconOf = (tier, k) => (k ? C.ICON_PT.replace('{n}', iconLv(tier)).replace('{k}', k) : C.ICON.replace('{n}', iconLv(tier)));
  const readBook = (p) => { const o = {}; if (p && typeof p === 'object' && !Array.isArray(p)) for (const k of Object.keys(p)) { const lv = +k; if (!TIER[lv] || !p[k] || typeof p[k] !== 'object') continue; const e = readStacks(p[k]); if (e.common + e.rare + e.super > 0) o[lv] = e; } return o; };
  const readStacks = (p) => { const o = emptyStacks(); if (p && typeof p === 'object') for (const r of C.RARITY_ORDER) o[r] = int(p[r]); return o; };
  const bookAdd = (b, tier, r, n) => { if (!(n > 0)) return; const e = b[tier] || (b[tier] = emptyStacks()); e[r] = int(e[r]) + n; };
  const bookHave = (b, r, tier) => { let n = 0; if (tier != null) return b[tier] ? int(b[tier][r]) : 0; for (const k of Object.keys(b)) n += int(b[k][r]); return n; };
  // take up to n portions of rarity r (one tier, or the LOWEST tier first); returns how many were taken
  function bookTake(b, r, n, tier) { let left = n; const ks = tier != null ? [tier] : Object.keys(b).map(Number).sort((a, c) => a - c);
    for (const k of ks) { if (left <= 0) break; const e = b[k]; if (!e) continue; const t = Math.min(left, int(e[r])); e[r] = int(e[r]) - t; left -= t; if (e.common + e.rare + e.super <= 0) delete b[k]; } return n - left; }
  const bookTotals = (b) => { const o = emptyStacks(); for (const k of Object.keys(b)) for (const r of C.RARITY_ORDER) o[r] += int(b[k][r]); return o; };
  const bookCopy = (b) => { const o = {}; for (const k of Object.keys(b)) o[k] = Object.assign({}, b[k]); return o; };
  const bondMod = () => (typeof BeastBond !== 'undefined' && BeastBond && typeof BeastBond.feed === 'function' ? BeastBond : null);

  // ---- state: stringer = raw fish; raw = processed-but-uncooked portions; cooked = the only feedable / edible stacks
  const legacyTier = (r) => { let t = null; for (const q of C.FISH) if (q[3] === r) { const v = tierOf(q[0]); if (t == null || v < t) t = v; } return t != null ? t : TLV[0]; };
  function migrate(s) {
    s = s || (has() ? S : null); if (!s) return null;
    let f = s[C.SAVE]; if (!f || typeof f !== 'object' || Array.isArray(f)) f = s[C.SAVE] = {};
    f.v = C.V; f.nextId = Math.max(1, int(f.nextId));
    f.stringer = (Array.isArray(f.stringer) ? f.stringer : []).filter((q) => q && SP[q.sp] && R[q.r] && q.w > 0 && C.GRADES.some((g) => g.id === q.g)).map((q) => { f.nextId = Math.max(f.nextId, int(q.id) + 1); return q; });
    // an older pouch (from before the cook split) is treated as raw, never as cooked, so it cannot be eaten or fed
    const legacy = f.pouch && typeof f.pouch === 'object' && !f.cooked && !f.raw ? f.pouch : null;
    // v1 kept portions by rarity alone ({ common, rare, super }); each count moves to the LOWEST tier that has a fish of that rarity (never a better meal than it was)
    const book = (p) => { if (p && typeof p === 'object' && !Array.isArray(p) && C.RARITY_ORDER.some((r) => typeof p[r] === 'number')) { const o = {}; for (const r of C.RARITY_ORDER) bookAdd(o, legacyTier(r), r, int(p[r])); return o; } return readBook(p); };
    f.raw = book(f.raw || legacy); f.cooked = book(f.cooked); delete f.pouch;
    f.rec = f.rec && typeof f.rec === 'object' && !Array.isArray(f.rec) ? f.rec : {}; for (const k of Object.keys(f.rec)) if (!SP[k]) delete f.rec[k];
    f.bondXp = f.bondXp && typeof f.bondXp === 'object' && !Array.isArray(f.bondXp) ? f.bondXp : {};
    f.fed = f.fed && typeof f.fed === 'object' && !Array.isArray(f.fed) ? f.fed : {};
    // seen[sp] = { n: catches ever, first: first catch time } (the Journal / Fish Book's caught / uncaught and counts; a stack counts its n). Older saves: { at } becomes first; a record with no seen entry gets one
    f.seen = f.seen && typeof f.seen === 'object' && !Array.isArray(f.seen) ? f.seen : {}; for (const k of Object.keys(f.seen)) { const q = f.seen[k]; if (!SP[k] || !(q && int(q.n) > 0)) { delete f.seen[k]; continue; } f.seen[k] = { n: int(q.n), first: +q.first || +q.at || (f.rec[k] && f.rec[k].at) || 0 }; }
    for (const k of Object.keys(f.rec)) if (!f.seen[k]) f.seen[k] = { n: Math.max(1, f.stringer.filter((x) => x.sp === k).reduce((a, x) => a + Math.max(1, Math.floor(+x.n || 1)), 0)), first: f.rec[k].at || 0 };
    return f;
  }
  const st = () => { const f = has() ? S[C.SAVE] : null; return f && f.v === C.V && f.cooked && f.raw && f.seen ? f : migrate(); };

  // ---- the roll
  const level = () => { try { return has() && typeof Skills !== 'undefined' && S.skills && S.skills.fishing != null ? Math.max(1, Skills.level('fishing')) : 1; } catch (e) { return 1; } };
  const exponent = (L) => Math.max(C.E_MIN, C.E_START - C.E_DROP * (Math.max(1, +L || 1) - 1) / (C.E_LEVEL - 1));
  const gradeOf = (t) => { for (const g of C.GRADES) if (t < g.below) return g; return C.GRADES[C.GRADES.length - 1]; };
  const grade = (id) => C.GRADES.find((g) => g.id === id) || null;
  const portionsOf = (gid) => { const g = grade(gid); return g ? g.portions : 0; };
  const cookedOf = (gid) => { const n = (C.COOK && C.COOK.PORTIONS && C.COOK.PORTIONS[gid]); return n != null ? n : portionsOf(gid); };
  // weights are stored to a millionth of a pound (records rank by the stored value); fmtW is the display rule (two decimals under 10 lb, one from 10 lb)
  const precW = (w) => Math.round(w * C.W_PREC) / C.W_PREC;
  const weightAt = (sp, t) => { const d = SP[sp]; return d ? precW(d.min + (d.max - d.min) * t) : 0; };
  const fmtW = (w) => { w = +w || 0; const k = Math.pow(10, C.DEC_BELOW); return w.toFixed(Math.round(w * k) / k < C.ROUND_BELOW ? C.DEC_BELOW : C.DEC_ABOVE); }; /* 9.996 shows as 10.0, not 10.00 */
  // the Colossal tail: U = (n + 1) / 2^64 from a 64-bit integer (crypto), or 1 - rnd() for a seeded test roll; s = min(1, -ln(U) / LAMBDA)
  function tailU(rnd) { if (rnd) return Math.max(Number.MIN_VALUE, 1 - rnd()); try { const a = new BigUint64Array(1); crypto.getRandomValues(a); return Number(a[0] + 1n) / 18446744073709551616; } catch (e) { return Math.max(Number.MIN_VALUE, 1 - Math.random()); } }
  const tailS = (rnd) => Math.min(1, -Math.log(tailU(rnd)) / C.TAIL.LAMBDA);
  // one catch: rarity comes from the cast (the lure) and defaults to the species' own; mode only tags the record ('active' | 'idle'). The rod, lure, rarity and mode never touch the weight roll.
  function roll(sp, o) {
    o = o || {}; const d = SP[sp]; if (!d) return null; const L = Math.max(1, Math.floor(+(o.level != null ? o.level : level()) || 1)), u = (o.rnd || Math.random)();
    let t = Math.pow(u, exponent(L)), max = false; const g = gradeOf(t);
    if (t >= C.TAIL.FLOOR) { const s = tailS(o.rnd); max = s >= 1; t = max ? 1 : C.TAIL.FLOOR + (1 - C.TAIL.FLOOR) * s; } // (the grade stays Colossal; only its spot in the band is re-rolled)
    const q = { id: 0, sp, r: R[o.rarity] ? o.rarity : d.rarity, w: max ? d.max : weightAt(sp, t), g: g.id, t, L, m: o.mode === 'idle' ? 'idle' : 'active', at: o.now || Date.now() }; if (max) q.max = true; return q;
  }
  // exact grade odds at a Fishing level: P(t < b) = b^(1/e) since t = u^e
  function odds(L) { const e = exponent(L); let prev = 0; return C.GRADES.map((g) => { const c = Math.min(1, Math.pow(Math.min(g.below, 1), 1 / e)), p = c - prev; prev = c; return { id: g.id, p, portions: g.portions }; }); }
  const expectedPortions = (L) => odds(L).reduce((a, g) => a + g.p * g.portions, 0);
  const expected = (L, rarity, tier) => { const p = expectedPortions(L), r = R[rarity], t = tier != null ? tier : 1; return { portions: p, bond: r ? bondOf(t, rarity) : 0, heal: r && tier != null ? p * hpOf(tier, rarity) : 0 }; }; // bond = one food item of that tier (size does not matter); heal = flat HP per catch if portions were cooked 1:1 with the size table

  // ---- the stringer: unlimited, raw fish only
  const nOf = (q) => Math.max(1, Math.floor(+q.n || 1)), wSumOf = (q) => (q.wSum != null ? +q.wSum : q.w * nOf(q));
  function catchFish(fish, o) {
    const f = st(); if (!f || !fish || !SP[fish.sp] || !R[fish.r]) return null;
    fish.id = f.nextId++; f.stringer.push(fish);
    const sn = f.seen[fish.sp], first = !sn; f.seen[fish.sp] = { n: (sn ? sn.n : 0) + nOf(fish), first: sn ? sn.first : (fish.at || Date.now()) };
    const old = f.rec[fish.sp], beat = !old || fish.w > old.w; if (beat) { f.rec[fish.sp] = { w: fish.w, g: fish.g, L: fish.L, m: fish.m, at: fish.at, r: fish.r }; if (fish.max) f.rec[fish.sp].max = true; }
    if (!o || !o.quiet) save_(); const res = { fish, record: !!(beat && old), first, max: !!fish.max }; fire('catch', res); return res;
  }
  // an away batch: a grouped stack { sp, r, g, n, w (its heaviest), wSum, t (that fish's t), L, m, at, max? } lands as ONE stringer entry (no per-fish objects for a 72 h haul)
  function catchStack(q, o) { if (!q || !(q.n >= 1)) return null; q.n = Math.floor(q.n); if (q.n === 1) delete q.n; if (q.wSum != null) q.wSum = precW(q.wSum); return catchFish(q, o); }
  // raw fish of species sp at rarity r on the stringer (a grouped stack counts its n)
  const rawCount = (sp, r) => { const f = st(); return f ? f.stringer.reduce((a, q) => a + (q.sp === sp && q.r === r ? nOf(q) : 0), 0) : 0; };
  // take ONE raw fish of species sp and rarity r (the Cooking skill): the lightest first, so the big ones stay. A grouped stack gives up one of its n at its average weight. Returns the fish { sp, r, w, g } or null. The caller saves.
  function takeRaw(sp, r) { const f = st(); if (!f) return null; let best = null, bw = Infinity;
    for (const q of f.stringer) { if (q.sp !== sp || q.r !== r) continue; const a = wSumOf(q) / nOf(q); if (a < bw) { bw = a; best = q; } } if (!best) return null;
    const n = nOf(best), out = { sp, r, w: precW(bw), g: best.g };
    if (n <= 1) f.stringer.splice(f.stringer.indexOf(best), 1); else { best.wSum = precW(wSumOf(best) - bw); best.n = n - 1; if (best.n === 1) delete best.n; }
    fire('take', out); return out; }
  // take up to n raw fish of species sp and rarity r in one go (Idle cooking's away batch), lightest first like takeRaw. Returns how many were taken. The caller saves.
  function takeRawN(sp, r, n) { const f = st(); n = Math.floor(+n || 0); if (!f || n < 1) return 0; const qs = f.stringer.filter((q) => q.sp === sp && q.r === r).sort((a, b) => wSumOf(a) / nOf(a) - wSumOf(b) / nOf(b)); let took = 0;
    for (const q of qs) { if (took >= n) break; const m = nOf(q), t = Math.min(m, n - took), a = wSumOf(q) / m; took += t;
      if (t >= m) f.stringer.splice(f.stringer.indexOf(q), 1); else { q.wSum = precW(wSumOf(q) - a * t); q.n = m - t; if (q.n === 1) delete q.n; } }
    if (took) fire('take', { sp, r, n: took }); return took; }
  const seen = (sp) => { const f = st(); return f && f.seen[sp] ? Object.assign({}, f.seen[sp]) : null; };
  const seenAll = () => { const f = st(), o = {}; if (f) for (const k of Object.keys(f.seen)) o[k] = Object.assign({}, f.seen[k]); return o; };
  const gradeMix = (L) => { const m = {}; for (const q of L) m[q.g] = (m[q.g] || 0) + nOf(q); return C.GRADES.filter((g) => m[g.id]).map((g) => ({ id: g.id, name: g.name, n: m[g.id] })); };
  function groups() {
    const f = st(); if (!f) return []; const by = {}; for (const q of f.stringer) (by[q.sp] = by[q.sp] || []).push(q);
    return ids.filter((k) => by[k]).map((k) => { const L = by[k], big = L.reduce((a, q) => (q.w > a.w ? q : a), L[0]), rar = {}; for (const q of L) rar[q.r] = (rar[q.r] || 0) + nOf(q);
      return { sp: k, name: SP[k].name, n: L.reduce((a, q) => a + nOf(q), 0), mix: gradeMix(L), biggest: { w: big.w, g: big.g }, record: f.rec[k] || null, totalLb: Math.round(L.reduce((a, q) => a + wSumOf(q), 0) * 10) / 10,
        rarity: C.RARITY_ORDER.filter((r) => rar[r]).map((r) => ({ id: r, n: rar[r] })), mixed: Object.keys(rar).length > 1, portions: L.reduce((a, q) => a + portionsOf(q.g) * nOf(q), 0) }; });
  }
  const list = (sp) => { const f = st(); return f ? f.stringer.filter((q) => q.sp === sp).sort((a, b) => b.w - a.w || a.id - b.id) : []; };
  const count = () => { const f = st(); return f ? f.stringer.reduce((a, q) => a + nOf(q), 0) : 0; }; // fish, a grouped stack counting its n
  const cooked = () => { const f = st(); return f ? bookCopy(f.cooked) : {}; };       // { '<tier lv>': { common, rare, super } }
  const rawPortions = () => { const f = st(); return f ? bookCopy(f.raw) : {}; };
  const cookedTotals = () => { const f = st(); return f ? bookTotals(f.cooked) : emptyStacks(); }; // portions by rarity, every tier together
  // the food items she holds, lowest tier first: { tier, rarity, n, name, hp, icon, iconPt: [@1x, @2x, @3x] }
  function foodList(book) { const f = st(), b = book || (f ? f.cooked : {}), out = [];
    for (const k of Object.keys(b).map(Number).sort((a, c) => a - c)) for (const r of C.RARITY_ORDER) { const n = int(b[k][r]); if (n > 0) out.push({ tier: k, rarity: r, n, name: tierName(k), hp: hpOf(k, r), icon: iconOf(k), iconPt: [1, 2, 3].map((x) => iconOf(k, x)) }); }
    return out; }
  const record = (sp) => { const f = st(); return f && f.rec[sp] ? Object.assign({}, f.rec[sp]) : null; };
  const pickFish = (f, what) => what === 'all' ? f.stringer.slice() : what && what.sp ? f.stringer.filter((q) => q.sp === what.sp) : f.stringer.filter((q) => (Array.isArray(what) ? what : [what]).includes(q.id));

  // ---- processing: raw fish -> raw portions (still uncooked, cannot be eaten or fed). what: a fish id, an array of ids, { sp }, or 'all'
  function process(what) {
    const f = st(); if (!f) return { fish: 0, portions: 0, got: {} };
    const pick = pickFish(f, what), got = {}; let n = 0, ps = 0;
    for (const q of pick) { const p = portionsOf(q.g) * nOf(q), t = tierOf(q.sp); bookAdd(got, t, q.r, p); bookAdd(f.raw, t, q.r, p); n += nOf(q); ps += p; }
    if (n) { const dead = new Set(pick); f.stringer = f.stringer.filter((q) => !dead.has(q)); save_(); fire('process', { fish: n, got }); }
    return { fish: n, got, portions: ps };
  }

  // ---- cooking: the hook a future Cooking skill will call. Raw fish (or already-processed raw portions) become cooked portions. Yield is COOK.YIELD at every level for now.
  const cookLevel = (o) => { if (o && o.level != null) return Math.max(C.COOK.LEVEL_MIN, Math.floor(+o.level || 1)); try { return typeof Skills !== 'undefined' && Skills.level && C.COOK.SKILL && S.skills && S.skills[C.COOK.SKILL] != null ? Math.max(C.COOK.LEVEL_MIN, Skills.level(C.COOK.SKILL)) : C.COOK.LEVEL_MIN; } catch (e) { return C.COOK.LEVEL_MIN; } };
  const cookYield = (L) => (C.COOK && C.COOK.YIELD != null ? C.COOK.YIELD : 1); // placeholder: cooking level is accepted and recorded, but does not change the yield yet
  function cook(what, o) {
    o = o || {}; const f = st(); if (!f) return { fish: 0, cooked: 0, got: {}, raw: 0, level: 1, yield: 1 };
    const L = cookLevel(o), y = cookYield(L), got = {}; let nFish = 0, nRaw = 0, nCooked = 0;
    if (what && what.rarity && !what.sp && what.fish == null) { // raw portions of one rarity (one tier if what.tier is set, else the lowest tier first)
      const r = what.rarity; if (!R[r]) return { ok: false, why: 'bad-rarity', fish: 0, cooked: 0, got, raw: 0, level: L, yield: y };
      const ks = (what.tier != null ? [what.tier] : Object.keys(f.raw).map(Number).sort((a, c) => a - c)); let left = int(what.n != null ? what.n : bookHave(f.raw, r, what.tier));
      for (const k of ks) { if (left <= 0) break; const take = bookTake(f.raw, r, left, k), c = Math.floor(take * y); if (!take) continue; left -= take; nRaw += take; nCooked += c; bookAdd(f.cooked, k, r, c); bookAdd(got, k, r, c); }
      if (nRaw) { save_(); fire('cook', { fish: 0, raw: nRaw, got, level: L }); }
      return { ok: nRaw > 0, fish: 0, raw: nRaw, cooked: nCooked, got, level: L, yield: y };
    }
    const pick = pickFish(f, what);
    for (const q of pick) { const c = Math.floor(cookedOf(q.g) * nOf(q) * y), t = tierOf(q.sp); bookAdd(got, t, q.r, c); bookAdd(f.cooked, t, q.r, c); nCooked += c; nFish += nOf(q); }
    if (nFish) { const dead = new Set(pick); f.stringer = f.stringer.filter((q) => !dead.has(q)); save_(); fire('cook', { fish: nFish, raw: 0, got, level: L }); }
    return { ok: nFish > 0, fish: nFish, raw: 0, cooked: nCooked, got, level: L, yield: y };
  }

  // ---- feeding a beast: cooked portions only. A raw fish or raw portions are refused with why: 'raw'.
  const isRawReq = (o) => !!(o && (o.raw || o.fish != null || o.source === 'raw' || o.source === 'stringer'));
  const dayKey = (ms) => { if (bondMod() && BeastBond.dayKey) return BeastBond.dayKey(ms); try { return new Intl.DateTimeFormat('en-CA', { timeZone: C.DAY_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms == null ? Date.now() : ms)); } catch (e) { return new Date(ms == null ? Date.now() : ms).toISOString().slice(0, 10); } };
  const sweet = () => { try { return typeof BeastTree !== 'undefined' ? Math.max(0, BeastTree.rank(C.SWEET_TOOTH.id) || 0) : 0; } catch (e) { return 0; } };
  const belly = () => { try { return typeof BeastTree !== 'undefined' ? Math.max(0, BeastTree.rank(C.FULL_BELLY.id) || 0) : 0; } catch (e) { return 0; } };
  const xpPer = (tier, r) => { if (r == null && (tier === 'common' || tier === 'rare' || tier === 'super')) { r = tier; tier = 1; } if (bondMod() && BeastBond.itemXp) return BeastBond.itemXp(tier, r); return bondOf(tier, r) * (1 + C.SWEET_TOOTH.per * sweet()); };
  function room(uid, now) { if (bondMod() && BeastBond.capLeft) return BeastBond.capLeft(uid, now); const f = st(); if (!f) return 0; const e = f.fed[uid], today = dayKey(now); return Math.max(0, C.FEED_CAP_XP - (e && e.day === today ? e.xp : 0)); }
  const fedToday = (uid, now) => { if (bondMod() && BeastBond.fedToday) return BeastBond.fedToday(uid, now); return C.FEED_CAP_XP - room(uid, now); };
  const owned = (uid) => (!!uid && typeof uid === 'object') /* a pet row that is not in the Beast roster (the Mole: src/pet_view.js) */ || typeof Beasts === 'undefined' || !Beasts.get || !!Beasts.get(uid);
  const bondXp = (uid) => { if (bondMod() && BeastBond.xpOf) return BeastBond.xpOf(uid); const f = st(); return f ? (Number(f.bondXp[uid]) || 0) : 0; };
  function grant(f, uid, xp, now) {
    // used only when BeastBond is not present: keep a ledger so the Bond module can take it over later. Never also called when BeastBond.feed already applied the cap.
    const today = dayKey(now), e = f.fed[uid] && f.fed[uid].day === today ? f.fed[uid] : (f.fed[uid] = { day: today, xp: 0 }); e.xp += xp;
    f.bondXp[uid] = (Number(f.bondXp[uid]) || 0) + xp;
  }
  const itemHave = (id) => { if (typeof Craft === 'undefined' || !id) return 0; try { return int(Craft.get('bag', id)) + int(Craft.get('vault', id)); } catch (e) { return 0; } };
  const itemTake = (id, n) => { if (!(n > 0) || typeof Craft === 'undefined' || !Craft.take) return 0; const have = itemHave(id), take = Math.min(have, int(n)); if (!take) return 0; return Craft.take(id, take) ? take : 0; };
  // cooked book + backpack + vault of one food:lvN_rarity (bag first, then vault, then the cooked book)
  function foodHave(f, tier, r) { return itemHave(foodId(tier, r)) + bookHave(f.cooked, r, tier); }
  function foodTake(f, tier, r, n) { n = int(n); const fromItems = itemTake(foodId(tier, r), n); return fromItems + bookTake(f.cooked, r, n - fromItems, tier); }
  function lowestTierWith(f, r) { const ts = new Set(Object.keys(f.cooked).map(Number)); for (const t of TLV) ts.add(t); const L = [...ts].sort((a, c) => a - c); for (const t of L) if (foodHave(f, t, r) > 0) return t; return null; }
  function feed(uid, o) {
    o = o || {}; const f = st(); if (!f) return { ok: false, why: 'no-save' };
    if (isRawReq(o)) return { ok: false, why: 'raw', room: room(uid, o.now) };
    if (!owned(uid)) return { ok: false, why: 'no-beast' };
    let r = o.rarity, tier = o.tier;
    if (typeof o.id === 'string') { const m = foodOfId(o.id); if (m) { r = m.rarity; tier = m.tier; } }
    if (!R[r]) return { ok: false, why: 'bad-rarity' };
    if (tier == null) tier = lowestTierWith(f, r);
    if (tier == null) return { ok: false, why: 'empty' };
    let have = foodHave(f, tier, r); if (o.n != null) have = Math.min(have, int(o.n)); if (have <= 0) return { ok: false, why: 'empty' };
    const BB = bondMod();
    if (BB) {
      const x = BB.feed(uid, { tier, rarity: r }, have, o.now);
      if (!x.ok) return { ok: false, why: x.why || 'cap', room: x.capLeft, spent: 0, xp: 0, tier, rarity: r };
      foodTake(f, tier, r, x.used); save_();
      const res = { ok: true, uid, rarity: r, tier, spent: x.used, xp: x.gained, leftover: 0, room: x.capLeft }; fire('feed', res); return res;
    }
    const rm = room(uid, o.now), per = xpPer(tier, r); if (rm <= 0) return { ok: false, why: 'cap', room: 0 };
    if (!(per > 0)) return { ok: false, why: 'none', room: rm };
    const spend = Math.min(have, Math.floor((rm + 1e-12) / per)); if (!(spend > 0)) return { ok: false, why: 'cap', room: rm, spent: 0, xp: 0 };
    const xp = spend * per;
    foodTake(f, tier, r, spend); grant(f, uid, xp, o.now); save_();
    const res = { ok: true, uid, rarity: r, tier, spent: spend, xp, leftover: 0, room: room(uid, o.now) }; fire('feed', res); return res;
  }
  // every cooked / carried food of a rarity (or all rarities), lowest Bond XP first
  function foodPool(f, rarity, tier) {
    const rows = [], want = rarity ? [rarity] : C.RARITY_ORDER, tiers = (tier != null ? [tier] : TLV.slice());
    for (const r of want) for (const t of tiers) { const n = foodHave(f, t, r); if (n > 0) rows.push({ tier: t, rarity: r, n }); }
    return rows;
  }
  // "Feed up to cap": cheapest food first until the daily cap or the food runs out. No item-count cap.
  function feedUpToCap(uid, o) {
    o = o || {}; if (isRawReq(o)) return { ok: false, why: 'raw', xp: 0, spent: 0, gulps: 0, room: room(uid, o.now) };
    const f = st(); if (!f) return { ok: false, why: 'no-save', xp: 0, spent: 0, gulps: 0 };
    const BB = bondMod(), rows = foodPool(f, o.rarity, o.tier);
    if (BB && BB.feedToCap) {
      const pool = {}; for (const r of rows) pool['food:lv' + r.tier + '_' + r.rarity] = r.n;
      const x = BB.feedToCap(uid, pool, o.now); let spent = 0;
      for (const k of Object.keys(x.used || {})) { const m = foodOfId(k); if (m && x.used[k]) spent += foodTake(f, m.tier, m.rarity, x.used[k]); }
      if (spent) save_();
      return { ok: spent > 0, xp: x.gained, spent, gulps: x.actions, why: spent > 0 ? (x.capLeft <= 0 ? 'cap' : 'done') : (room(uid, o.now) <= 0 ? 'cap' : 'empty'), room: x.capLeft };
    }
    let xp = 0, spent = 0, gulps = 0, why = 'empty';
    for (const r of rows) { const x = feed(uid, { rarity: r.rarity, tier: r.tier, n: r.n, now: o.now }); if (!x.ok) { if (x.why === 'cap') why = 'cap'; if (x.why === 'cap' || x.why === 'empty' || x.why === 'no-beast') break; return Object.assign({ xp, spent, gulps }, x); } xp += x.xp; spent += x.spent; gulps++; }
    return { ok: spent > 0, xp, spent, gulps, why: spent > 0 ? (room(uid, o.now) <= 0 ? 'cap' : 'done') : why, room: room(uid, o.now) };
  }

  // ---- combat: cooked portions only (never a raw fish, never raw portions). F = a Combat.newFight(). A meal heals its tier's FLAT HP for its rarity (hpOf): no percentage of max HP and no per-fight cap
  // (Combat.fightHeal leaves 'food' out of the cap). o.tier picks a tier; without it she eats the best tier she has of that rarity. A short cooldown stays.
  let eatAt = -1e9;
  const nowS = () => (typeof performance !== 'undefined' ? performance.now() / 1000 : Date.now() / 1000);
  const mealHp = (tier, r) => hpOf(tier, r) + C.FULL_BELLY.hp * belly(); // one meal's heal: the tier's flat HP + Full Belly
  function eat(F, rarity, o) {
    o = o || {}; const f = st(), now = o.now != null ? o.now : nowS(); if (!f || !F || !R[rarity]) return { ok: false, why: 'bad' };
    if (isRawReq(o)) return { ok: false, why: 'raw' };
    const pool = o.pool && typeof o.pool.have === 'function' && typeof o.pool.take === 'function' ? o.pool : null; // another cooked pool (the Tether slots' vault meals): o.tier names the meal's tier
    const have = Object.keys(f.cooked).map(Number).filter((k) => int(f.cooked[k][rarity]) > 0).sort((a, c) => c - a), tier = o.tier != null ? o.tier : (pool ? null : have[0]);
    if (pool && tier == null) return { ok: false, why: 'bad' };
    if (tier == null || (pool ? int(pool.have()) : bookHave(f.cooked, rarity, tier)) <= 0) return { ok: false, why: 'empty' }; if (now - eatAt < C.EAT_CD_S) return { ok: false, why: 'cooldown' };
    if (F.hp <= 0 || F.hp >= F.max) return { ok: false, why: 'full' };
    if (pool && !pool.take()) return { ok: false, why: 'empty' };
    const amt = mealHp(tier, rarity), got = typeof Combat !== 'undefined' && Combat.fightHeal ? Combat.fightHeal(F, amt, 'food') : Math.min(amt, F.max - F.hp);
    if (!pool) bookTake(f.cooked, rarity, 1, tier); eatAt = now; save_(); const res = { ok: true, rarity, tier, want: amt, healed: got, from: pool ? 'pool' : 'cooked' }; if (o.id) res.id = o.id; emitEat(res); return res;
  }
  const resetEat = () => { eatAt = -1e9; };
  const on = (fn) => { if (typeof fn === 'function') listeners.push(fn); };
  const emitEat = (res) => { fire('eat', res); try { window.dispatchEvent(new CustomEvent((C.EVENTS && C.EVENTS.EAT) || 'hd:eat', { detail: res })); } catch (e) { /* tests and the backpack wait on this; a missing window must not break eat */ } };
  // the character's current fight (playground first, then the world). No fight means HP is full (a new fight starts at max).
  let fightHook = null;
  const useFight = (F) => { fightHook = F || null; return fightHook; };
  function playerFight() {
    if (fightHook) return fightHook;
    try { if (typeof CharView !== 'undefined' && typeof CharView.meFight === 'function') { const F = CharView.meFight(); if (F) return F; } } catch (e) {}
    try { if (typeof WorldGolems !== 'undefined' && WorldGolems.W && WorldGolems.W.F) return WorldGolems.W.F; } catch (e) {}
    return null;
  }
  // Eat one cooked food item from the backpack (never raw, never the vault or the cooked book). Heals the current fight by the meal's flat HP.
  function eatBag(id, o) {
    o = o || {};
    const m = foodOfId(id);
    if (!m) { const res = { ok: false, why: 'not-food' }; emitEat(res); return res; }
    const it = (typeof Craft !== 'undefined' && Craft.ITEMS && Craft.ITEMS[id]) || {};
    if (!it.cooked) { const res = { ok: false, why: 'raw' }; emitEat(res); return res; }
    const F = o.fight || playerFight();
    if (!F) { const res = { ok: false, why: 'full', id }; emitEat(res); return res; }
    const pool = { have: () => (typeof Craft !== 'undefined' ? int(Craft.get('bag', id)) : 0), take: () => { if (typeof Craft === 'undefined' || int(Craft.get('bag', id)) <= 0) return false; return !!Craft.add('bag', id, -1); } };
    const res = eat(F, m.rarity, Object.assign({}, o, { pool, tier: m.tier, id }));
    if (res) res.id = id;
    if (res && !res.ok) emitEat(res); // eat() only emits a success; the backpack still waits on a failed Eat
    return res;
  }

  // ---- food items (Craft / Tether slots): food:lv<tier>_<rarity>, one per FISH_FOOD.TIERS row x rarity
  const foodId = (tier, r) => 'food:lv' + tier + '_' + r;
  const foodOfId = (id) => { const m = /^food:lv(\d+)_(common|rare|super)$/.exec(id || ''); return m && TIER[+m[1]] ? { tier: +m[1], rarity: m[2] } : null; };
  const legacyFoodId = (id) => { const m = /^food:(common|rare|super)$/.exec(id || ''); return m ? foodId(legacyTier(m[1]), m[1]) : null; };
  function foodItems(ITEMS) { if (!ITEMS) return; for (const t of TLV) for (const r of C.RARITY_ORDER) { const nm = tierName(t) || ('Lv ' + t);
    ITEMS[foodId(t, r)] = { name: nm, short: nm, emoji: '🍲', col: R[r].col, kind: 'food', cooked: true, rarity: r, tier: t }; } }
  if (typeof Craft !== 'undefined' && Craft.ITEMS) foodItems(Craft.ITEMS);

  return { CFG: C, SP, ids, foodId, foodOfId, legacyFoodId, foodItems, mealHp, tierAt, tierOf, legacyTier, hpOf, bondOf, tierName, iconOf, foodList, cookedTotals, migrate, st, level, exponent, gradeOf, grade, portionsOf, cookedOf, weightAt, fmtW, tailS, roll, odds, expectedPortions, expected, catchFish, catchStack, seen, seenAll, groups, list, count, cooked, rawPortions, rawCount, takeRaw, takeRawN, record, process, cook, cookLevel, cookYield,
    dayKey, room, fedToday, bondXp, xpPer, feed, feedUpToCap, eat, eatBag, playerFight, useFight, resetEat, on };
})();

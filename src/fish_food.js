/* ---------- Fish food: weight roll, size grade, portions, the Fishing Stringer, cooked vs raw, beast feeding and combat meals (design: fish_size_food_v3.md).
   Numbers: FISH_FOOD (src/fish_food_data.js). State lives on S.fishFood (an unknown top-level key survives load()); it is created lazily by st().
   Raw fish on the stringer (and processed raw portions) stay raw. Only cooked portions can be eaten or fed; feed() and eat() refuse raw with why: 'raw'.
   FishFood.cook() is the hook a future Cooking skill will call (COOK table, cooking level is a placeholder and does not change yield yet). The skill and its UI are not built, so a normal session has nothing cooked, and nothing can be eaten or fed.
   No player-facing UI ships here (the placeholder Stringer screen is out of the build; Art will design it). No toasts.
   The Fishing skill (src/fishing.js) calls roll(species, { level, mode, rarity }) then catchFish(fish) for each landed fish, or catchStack(stack) for an away batch (grouped stacks).
   Bond XP: when Tether Bond is present, feeding goes through BeastBond.feed (the 500/day cap lives there, not also here). Until then XP is kept on S.fishFood.bondXp[uid] so it can be moved over. ---------- */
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
  const readStacks = (p) => { const o = emptyStacks(); if (p && typeof p === 'object') for (const r of C.RARITY_ORDER) o[r] = int(p[r]); return o; };
  const bondMod = () => (typeof BeastBond !== 'undefined' && BeastBond && typeof BeastBond.feed === 'function' ? BeastBond : null);

  // ---- state: stringer = raw fish; raw = processed-but-uncooked portions; cooked = the only feedable / edible stacks
  function migrate(s) {
    s = s || (has() ? S : null); if (!s) return null;
    let f = s[C.SAVE]; if (!f || typeof f !== 'object' || Array.isArray(f)) f = s[C.SAVE] = {};
    f.v = C.V; f.nextId = Math.max(1, int(f.nextId));
    f.stringer = (Array.isArray(f.stringer) ? f.stringer : []).filter((q) => q && SP[q.sp] && R[q.r] && q.w > 0 && C.GRADES.some((g) => g.id === q.g)).map((q) => { f.nextId = Math.max(f.nextId, int(q.id) + 1); return q; });
    // an older pouch (from before the cook split) is treated as raw, never as cooked, so it cannot be eaten or fed
    const legacy = f.pouch && typeof f.pouch === 'object' && !f.cooked && !f.raw ? f.pouch : null;
    f.raw = readStacks(f.raw || legacy); f.cooked = readStacks(f.cooked); delete f.pouch;
    f.rec = f.rec && typeof f.rec === 'object' && !Array.isArray(f.rec) ? f.rec : {}; for (const k of Object.keys(f.rec)) if (!SP[k]) delete f.rec[k];
    f.bondXp = f.bondXp && typeof f.bondXp === 'object' && !Array.isArray(f.bondXp) ? f.bondXp : {};
    f.fed = f.fed && typeof f.fed === 'object' && !Array.isArray(f.fed) ? f.fed : {};
    // seen[sp] = { n: catches ever, at: first catch } (the Fish Book's caught / uncaught and counts; a stack counts its n)
    f.seen = f.seen && typeof f.seen === 'object' && !Array.isArray(f.seen) ? f.seen : {}; for (const k of Object.keys(f.seen)) if (!SP[k] || !(f.seen[k] && f.seen[k].n > 0)) delete f.seen[k];
    for (const k of Object.keys(f.rec)) if (!f.seen[k]) f.seen[k] = { n: 1, at: f.rec[k].at || 0 }; // (a save from before seen: its records were caught at least once)
    return f;
  }
  const st = () => { const f = has() ? S[C.SAVE] : null; return f && f.v === C.V && f.cooked && f.raw ? f : migrate(); };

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
  const expected = (L, rarity) => { const p = expectedPortions(L), r = R[rarity]; return { portions: p, bond: r ? p * r.bond : 0, heal: r ? Math.min(C.FIGHT_HEAL_CAP, p * r.heal) : 0, healUncapped: r ? p * r.heal : 0 }; };

  // ---- the stringer: unlimited, raw fish only
  const nOf = (q) => Math.max(1, Math.floor(+q.n || 1)), wSumOf = (q) => (q.wSum != null ? +q.wSum : q.w * nOf(q));
  function catchFish(fish, o) {
    const f = st(); if (!f || !fish || !SP[fish.sp] || !R[fish.r]) return null;
    fish.id = f.nextId++; f.stringer.push(fish);
    const sn = f.seen[fish.sp], first = !sn; f.seen[fish.sp] = { n: (sn ? sn.n : 0) + nOf(fish), at: sn ? sn.at : (fish.at || Date.now()) };
    const old = f.rec[fish.sp], beat = !old || fish.w > old.w; if (beat) { f.rec[fish.sp] = { w: fish.w, g: fish.g, L: fish.L, m: fish.m, at: fish.at, r: fish.r }; if (fish.max) f.rec[fish.sp].max = true; }
    if (!o || !o.quiet) save_(); const res = { fish, record: !!(beat && old), first, max: !!fish.max }; fire('catch', res); return res;
  }
  // an away batch: a grouped stack { sp, r, g, n, w (its heaviest), wSum, t (that fish's t), L, m, at, max? } lands as ONE stringer entry (no per-fish objects for a 72 h haul)
  function catchStack(q, o) { if (!q || !(q.n >= 1)) return null; q.n = Math.floor(q.n); if (q.n === 1) delete q.n; if (q.wSum != null) q.wSum = precW(q.wSum); return catchFish(q, o); }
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
  const cooked = () => { const f = st(); return f ? Object.assign({}, f.cooked) : emptyStacks(); };
  const rawPortions = () => { const f = st(); return f ? Object.assign({}, f.raw) : emptyStacks(); };
  const pouch = () => cooked(); // the Food Pouch is cooked portions only
  const record = (sp) => { const f = st(); return f && f.rec[sp] ? Object.assign({}, f.rec[sp]) : null; };
  const pickFish = (f, what) => what === 'all' ? f.stringer.slice() : what && what.sp ? f.stringer.filter((q) => q.sp === what.sp) : f.stringer.filter((q) => (Array.isArray(what) ? what : [what]).includes(q.id));

  // ---- processing: raw fish -> raw portions (still uncooked, cannot be eaten or fed). what: a fish id, an array of ids, { sp }, or 'all'
  function process(what) {
    const f = st(); if (!f) return { fish: 0, portions: 0, got: emptyStacks() };
    const pick = pickFish(f, what), got = emptyStacks(); let n = 0;
    for (const q of pick) { const p = portionsOf(q.g) * nOf(q); got[q.r] += p; f.raw[q.r] = int(f.raw[q.r]) + p; n += nOf(q); }
    if (n) { const dead = new Set(pick); f.stringer = f.stringer.filter((q) => !dead.has(q)); save_(); fire('process', { fish: n, got }); }
    return { fish: n, got, portions: got.common + got.rare + got.super };
  }

  // ---- cooking: the hook a future Cooking skill will call. Raw fish (or already-processed raw portions) become cooked portions. Yield is COOK.YIELD at every level for now.
  const cookLevel = (o) => { if (o && o.level != null) return Math.max(C.COOK.LEVEL_MIN, Math.floor(+o.level || 1)); try { return typeof Skills !== 'undefined' && Skills.level && C.COOK.SKILL && S.skills && S.skills[C.COOK.SKILL] != null ? Math.max(C.COOK.LEVEL_MIN, Skills.level(C.COOK.SKILL)) : C.COOK.LEVEL_MIN; } catch (e) { return C.COOK.LEVEL_MIN; } };
  const cookYield = (L) => (C.COOK && C.COOK.YIELD != null ? C.COOK.YIELD : 1); // placeholder: cooking level is accepted and recorded, but does not change the yield yet
  function cook(what, o) {
    o = o || {}; const f = st(); if (!f) return { fish: 0, cooked: 0, got: emptyStacks(), raw: 0, level: 1, yield: 1 };
    const L = cookLevel(o), y = cookYield(L), got = emptyStacks(); let nFish = 0, nRaw = 0;
    if (what && what.rarity && !what.sp && what.fish == null) {
      const r = what.rarity; if (!R[r]) return { ok: false, why: 'bad-rarity', fish: 0, cooked: 0, got, raw: 0, level: L, yield: y };
      const take = Math.min(int(what.n != null ? what.n : f.raw[r]), int(f.raw[r])), c = Math.floor(take * y);
      if (take) { f.raw[r] -= take; f.cooked[r] += c; nRaw = take; got[r] = c; save_(); fire('cook', { fish: 0, raw: take, got, level: L }); }
      return { ok: nRaw > 0, fish: 0, raw: nRaw, cooked: c, got, level: L, yield: y };
    }
    const pick = pickFish(f, what);
    for (const q of pick) { const c = Math.floor(cookedOf(q.g) * nOf(q) * y); got[q.r] += c; f.cooked[q.r] = int(f.cooked[q.r]) + c; nFish += nOf(q); }
    if (nFish) { const dead = new Set(pick); f.stringer = f.stringer.filter((q) => !dead.has(q)); save_(); fire('cook', { fish: nFish, raw: 0, got, level: L }); }
    return { ok: nFish > 0, fish: nFish, raw: 0, cooked: got.common + got.rare + got.super, got, level: L, yield: y };
  }

  // ---- feeding a beast: cooked portions only. A raw fish or raw portions are refused with why: 'raw'.
  const isRawReq = (o) => !!(o && (o.raw || o.fish != null || o.source === 'raw' || o.source === 'stringer'));
  const dayKey = (ms) => { if (bondMod() && BeastBond.dayKey) return BeastBond.dayKey(ms); try { return new Intl.DateTimeFormat('en-CA', { timeZone: C.DAY_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms == null ? Date.now() : ms)); } catch (e) { return new Date(ms == null ? Date.now() : ms).toISOString().slice(0, 10); } };
  const sweet = () => { try { return typeof BeastTree !== 'undefined' ? Math.max(0, BeastTree.rank(C.SWEET_TOOTH.id) || 0) : 0; } catch (e) { return 0; } };
  const belly = () => { try { return typeof BeastTree !== 'undefined' ? Math.max(0, BeastTree.rank(C.FULL_BELLY.id) || 0) : 0; } catch (e) { return 0; } };
  const xpPer = (r) => (bondMod() && BeastBond.portionXp ? BeastBond.portionXp(r) : Math.round(R[r].bond * (1 + C.SWEET_TOOTH.per * sweet()) * 100) / 100);
  function room(uid, now) { if (bondMod() && BeastBond.capLeft) return BeastBond.capLeft(uid, now); const f = st(); if (!f) return 0; const e = f.fed[uid], today = dayKey(now); return Math.max(0, C.FEED_CAP_XP - (e && e.day === today ? e.xp : 0)); }
  const fedToday = (uid, now) => { if (bondMod() && BeastBond.fedToday) return BeastBond.fedToday(uid, now); return C.FEED_CAP_XP - room(uid, now); };
  const owned = (uid) => typeof Beasts === 'undefined' || !Beasts.get || !!Beasts.get(uid);
  const bondXp = (uid) => { if (bondMod() && BeastBond.xpOf) return BeastBond.xpOf(uid); const f = st(); return f ? int(f.bondXp[uid]) : 0; };
  function grant(f, uid, xp, now) {
    // used only when BeastBond is not present: keep a ledger so the Bond module can take it over later. Never also called when BeastBond.feed already applied the cap.
    const today = dayKey(now), e = f.fed[uid] && f.fed[uid].day === today ? f.fed[uid] : (f.fed[uid] = { day: today, xp: 0 }); e.xp += xp;
    f.bondXp[uid] = int(f.bondXp[uid]) + xp;
  }
  function feed(uid, o) {
    o = o || {}; const f = st(); if (!f) return { ok: false, why: 'no-save' };
    if (isRawReq(o)) return { ok: false, why: 'raw', room: room(uid, o.now) };
    if (!owned(uid)) return { ok: false, why: 'no-beast' };
    const r = o.rarity; if (!R[r]) return { ok: false, why: 'bad-rarity' };
    let have = int(f.cooked[r]); if (o.n != null) have = Math.min(have, int(o.n)); if (have <= 0) return { ok: false, why: 'empty' };
    const BB = bondMod();
    if (BB) {
      const x = BB.feed(uid, r, have, o.now);
      if (!x.ok) return { ok: false, why: x.why || 'cap', room: x.capLeft, spent: 0, xp: 0 };
      f.cooked[r] -= x.used; save_();
      const res = { ok: true, uid, rarity: r, spent: x.used, xp: x.gained, leftover: 0, room: x.capLeft }; fire('feed', res); return res;
    }
    const rm = room(uid, o.now); if (rm <= 0) return { ok: false, why: 'cap', room: 0 };
    const per = xpPer(r), need = Math.max(1, Math.ceil(rm / per - 1e-9)), spend = Math.min(have, C.GULP, need), xp = Math.min(rm, Math.round(spend * per * 100) / 100);
    f.cooked[r] -= spend; grant(f, uid, xp, o.now); save_();
    const res = { ok: true, uid, rarity: r, spent: spend, xp, leftover: 0, room: room(uid, o.now) }; fire('feed', res); return res;
  }
  // "Feed up to cap": gulps from the cooked pouch (Common first, then Rare, Super; or only o.rarity) until the daily cap or the cooked food runs out
  function feedUpToCap(uid, o) {
    o = o || {}; if (isRawReq(o)) return { ok: false, why: 'raw', xp: 0, spent: 0, gulps: 0, room: room(uid, o.now) };
    const f = st(); if (!f) return { ok: false, why: 'no-save', xp: 0, spent: 0, gulps: 0 };
    const BB = bondMod(), order = o.rarity ? [o.rarity] : C.RARITY_ORDER;
    if (BB && BB.feedToCap) {
      const pool = emptyStacks(); for (const r of order) pool[r] = int(f.cooked[r]);
      const x = BB.feedToCap(uid, pool, o.now); let spent = 0;
      for (const r of C.RARITY_ORDER) if (x.used[r]) { f.cooked[r] -= x.used[r]; spent += x.used[r]; }
      if (spent) save_();
      return { ok: spent > 0, xp: x.gained, spent, gulps: x.actions, why: spent > 0 ? (x.capLeft <= 0 ? 'cap' : 'done') : (room(uid, o.now) <= 0 ? 'cap' : 'empty'), room: x.capLeft };
    }
    let xp = 0, spent = 0, gulps = 0, why = 'empty';
    for (const r of order) for (let i = 0; i < 100000; i++) { const x = feed(uid, { rarity: r, now: o.now }); if (!x.ok) { if (x.why === 'cap') why = 'cap'; if (x.why === 'cap' || x.why === 'empty' || x.why === 'no-beast') break; return Object.assign({ xp, spent, gulps }, x); } xp += x.xp; spent += x.spent; gulps++; }
    return { ok: spent > 0, xp, spent, gulps, why: spent > 0 ? (room(uid, o.now) <= 0 ? 'cap' : 'done') : why, room: room(uid, o.now) };
  }

  // ---- combat: cooked portions only (never a raw fish, never raw portions). F = a Combat.newFight(); the live 15% per-fight cap lives in Combat.fightHeal. A short cooldown stays.
  let eatAt = -1e9;
  const nowS = () => (typeof performance !== 'undefined' ? performance.now() / 1000 : Date.now() / 1000);
  function eat(F, rarity, o) {
    o = o || {}; const f = st(), now = o.now != null ? o.now : nowS(); if (!f || !F || !R[rarity]) return { ok: false, why: 'bad' };
    if (isRawReq(o)) return { ok: false, why: 'raw' };
    if (f.cooked[rarity] <= 0) return { ok: false, why: 'empty' }; if (now - eatAt < C.EAT_CD_S) return { ok: false, why: 'cooldown' };
    if (F.hp <= 0 || F.hp >= F.max) return { ok: false, why: 'full' };
    const capL = typeof Combat !== 'undefined' && Combat.HEAL_CAP ? Combat.HEAL_CAP : C.FIGHT_HEAL_CAP; if (F.cap != null && F.healed >= F.cap - 1e-9) return { ok: false, why: 'fight-cap', capL };
    const amt = F.max * R[rarity].heal * (1 + C.FULL_BELLY.per * belly()), got = typeof Combat !== 'undefined' && Combat.fightHeal ? Combat.fightHeal(F, amt, 'food') : Math.min(amt, F.max - F.hp);
    f.cooked[rarity]--; eatAt = now; save_(); const res = { ok: true, rarity, want: amt, healed: got }; fire('eat', res); return res;
  }
  const resetEat = () => { eatAt = -1e9; };
  const on = (fn) => { if (typeof fn === 'function') listeners.push(fn); };

  return { CFG: C, SP, ids, migrate, st, level, exponent, gradeOf, grade, portionsOf, cookedOf, weightAt, fmtW, tailS, roll, odds, expectedPortions, expected, catchFish, catchStack, seen, seenAll, groups, list, count, pouch, cooked, rawPortions, record, process, cook, cookLevel, cookYield,
    dayKey, room, fedToday, bondXp, xpPer, feed, feedUpToCap, eat, resetEat, on };
})();

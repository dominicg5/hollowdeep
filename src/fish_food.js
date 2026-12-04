/* ---------- Fish food: weight roll, size grade, portions, the Fishing Stringer, the Food Pouch, beast feeding and combat meals (design: fish_size_food_v3.md).
   Numbers: FISH_FOOD (src/fish_food_data.js). State lives on S.fishFood (an unknown top-level key survives load()); it is created lazily by st().
   Not built yet (Fly Fishing): the cast loop. When it exists it calls roll(species, { level, mode, rarity }) then catchFish(fish) for each landed fish, active or idle.
   Bond XP: feeding hands its XP to Beasts.addBond(uid, xp, 'feed') when the Tether Bond module provides it; until then it is kept on S.fishFood.bondXp[uid] so it can be moved over. ---------- */
const FishFood = (() => {
  const C = FISH_FOOD, R = C.RARITY;
  const has = () => typeof S !== 'undefined' && !!S;
  const SP = {}; for (const r of C.FISH) SP[r[0]] = { id: r[0], name: r[1], site: r[2], rarity: r[3], min: r[4], typ: r[5], max: r[6] };
  const ids = Object.keys(SP);
  const listeners = [];
  const fire = (ev, d) => { for (const f of listeners) { try { f(ev, d); } catch (e) { /* a listener must not break fishing */ } } };
  const toast_ = (m) => { if (typeof toast === 'function') toast(m); };
  const save_ = () => { if (typeof save === 'function' && has()) save(); };
  const int = (v) => Math.max(0, Math.floor(+v || 0));

  // ---- state
  function migrate(s) {
    s = s || (has() ? S : null); if (!s) return null;
    let f = s[C.SAVE]; if (!f || typeof f !== 'object' || Array.isArray(f)) f = s[C.SAVE] = {};
    f.v = C.V; f.nextId = Math.max(1, int(f.nextId));
    f.stringer = (Array.isArray(f.stringer) ? f.stringer : []).filter((q) => q && SP[q.sp] && R[q.r] && q.w > 0 && C.GRADES.some((g) => g.id === q.g)).map((q) => { f.nextId = Math.max(f.nextId, int(q.id) + 1); return q; });
    const p = f.pouch && typeof f.pouch === 'object' ? f.pouch : {}; f.pouch = {}; for (const r of C.RARITY_ORDER) f.pouch[r] = int(p[r]);
    f.rec = f.rec && typeof f.rec === 'object' && !Array.isArray(f.rec) ? f.rec : {}; for (const k of Object.keys(f.rec)) if (!SP[k]) delete f.rec[k];
    f.bondXp = f.bondXp && typeof f.bondXp === 'object' && !Array.isArray(f.bondXp) ? f.bondXp : {};
    f.fed = f.fed && typeof f.fed === 'object' && !Array.isArray(f.fed) ? f.fed : {};
    return f;
  }
  const st = () => { const f = has() ? S[C.SAVE] : null; return f && f.v === C.V ? f : migrate(); };

  // ---- the roll
  const level = () => { try { return has() && typeof Skills !== 'undefined' && S.skills && S.skills.fishing != null ? Math.max(1, Skills.level('fishing')) : 1; } catch (e) { return 1; } };
  const exponent = (L) => Math.max(C.E_MIN, C.E_START - C.E_DROP * (Math.max(1, +L || 1) - 1) / (C.E_LEVEL - 1));
  const gradeOf = (t) => { for (const g of C.GRADES) if (t < g.below) return g; return C.GRADES[C.GRADES.length - 1]; };
  const grade = (id) => C.GRADES.find((g) => g.id === id) || null;
  const portionsOf = (gid) => { const g = grade(gid); return g ? g.portions : 0; };
  const roundW = (w) => (w < C.ROUND_BELOW ? Math.round(w * 10) / 10 : Math.round(w));
  const weightAt = (sp, t) => { const d = SP[sp]; return d ? roundW(d.min + (d.max - d.min) * t) : 0; };
  // one catch: rarity comes from the cast (the lure) and defaults to the species' own; mode only tags the record ('active' | 'idle'). The rod, lure, rarity and mode never touch the weight roll.
  function roll(sp, o) {
    o = o || {}; const d = SP[sp]; if (!d) return null; const L = Math.max(1, Math.floor(+(o.level != null ? o.level : level()) || 1)), u = (o.rnd || Math.random)(), t = Math.pow(u, exponent(L)), g = gradeOf(t);
    return { id: 0, sp, r: R[o.rarity] ? o.rarity : d.rarity, w: weightAt(sp, t), g: g.id, t: Math.round(t * 1e4) / 1e4, L, m: o.mode === 'idle' ? 'idle' : 'active', at: o.now || Date.now() };
  }
  // exact grade odds at a Fishing level: P(t < b) = b^(1/e) since t = u^e
  function odds(L) { const e = exponent(L); let prev = 0; return C.GRADES.map((g) => { const c = Math.min(1, Math.pow(Math.min(g.below, 1), 1 / e)), p = c - prev; prev = c; return { id: g.id, p, portions: g.portions }; }); }
  const expectedPortions = (L) => odds(L).reduce((a, g) => a + g.p * g.portions, 0);
  const expected = (L, rarity) => { const p = expectedPortions(L), r = R[rarity]; return { portions: p, bond: r ? p * r.bond : 0, heal: r ? Math.min(C.FIGHT_HEAL_CAP, p * r.heal) : 0, healUncapped: r ? p * r.heal : 0 }; };

  // ---- the stringer: unlimited, fish only
  function catchFish(fish) {
    const f = st(); if (!f || !fish || !SP[fish.sp] || !R[fish.r]) return null;
    fish.id = f.nextId++; f.stringer.push(fish);
    const old = f.rec[fish.sp], beat = !old || fish.w > old.w; if (beat) f.rec[fish.sp] = { w: fish.w, g: fish.g, L: fish.L, m: fish.m, at: fish.at, r: fish.r };
    if (beat && old) toast_(`${C.RECORD_TOAST}: ${SP[fish.sp].name} ${fish.w} lb (${grade(fish.g).name})`); // the first catch of a species is the first entry, not a "beat"
    save_(); fire('catch', { fish, record: !!(beat && old), first: !old }); return { fish, record: !!(beat && old), first: !old };
  }
  const gradeMix = (L) => { const m = {}; for (const q of L) m[q.g] = (m[q.g] || 0) + 1; return C.GRADES.filter((g) => m[g.id]).map((g) => ({ id: g.id, name: g.name, n: m[g.id] })); };
  // grouped by species (design order): count, grade mix, biggest on the string, record, total lb (flavour only), rarity breakdown
  function groups() {
    const f = st(); if (!f) return []; const by = {}; for (const q of f.stringer) (by[q.sp] = by[q.sp] || []).push(q);
    return ids.filter((k) => by[k]).map((k) => { const L = by[k], big = L.reduce((a, q) => (q.w > a.w ? q : a), L[0]), rar = {}; for (const q of L) rar[q.r] = (rar[q.r] || 0) + 1;
      return { sp: k, name: SP[k].name, n: L.length, mix: gradeMix(L), biggest: { w: big.w, g: big.g }, record: f.rec[k] || null, totalLb: Math.round(L.reduce((a, q) => a + q.w, 0) * 10) / 10,
        rarity: C.RARITY_ORDER.filter((r) => rar[r]).map((r) => ({ id: r, n: rar[r] })), mixed: Object.keys(rar).length > 1, portions: L.reduce((a, q) => a + portionsOf(q.g), 0) }; });
  }
  const list = (sp) => { const f = st(); return f ? f.stringer.filter((q) => q.sp === sp).sort((a, b) => b.w - a.w || a.id - b.id) : []; };
  const count = () => { const f = st(); return f ? f.stringer.length : 0; };
  const pouch = () => { const f = st(); return f ? Object.assign({}, f.pouch) : { common: 0, rare: 0, super: 0 }; };
  const record = (sp) => { const f = st(); return f && f.rec[sp] ? Object.assign({}, f.rec[sp]) : null; };
  const addPortions = (f, r, n) => { f.pouch[r] = int(f.pouch[r]) + n; };

  // ---- processing: fish -> portions by rarity (the grade decides how many, never the pounds). what: a fish id, an array of ids, { sp }, or 'all'
  function process(what) {
    const f = st(); if (!f) return { fish: 0, portions: 0 };
    const pick = what === 'all' ? f.stringer.slice() : what && what.sp ? f.stringer.filter((q) => q.sp === what.sp) : f.stringer.filter((q) => (Array.isArray(what) ? what : [what]).includes(q.id));
    const got = { common: 0, rare: 0, super: 0 }; let n = 0; for (const q of pick) { const p = portionsOf(q.g); got[q.r] += p; addPortions(f, q.r, p); n++; }
    if (n) { const dead = new Set(pick); f.stringer = f.stringer.filter((q) => !dead.has(q)); save_(); fire('process', { fish: n, got }); }
    return { fish: n, got, portions: got.common + got.rare + got.super };
  }

  // ---- feeding a beast
  const dayKey = (ms) => { try { return new Intl.DateTimeFormat('en-CA', { timeZone: C.DAY_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms == null ? Date.now() : ms)); } catch (e) { return new Date(ms == null ? Date.now() : ms).toISOString().slice(0, 10); } };
  const sweet = () => { try { return typeof BeastTree !== 'undefined' ? Math.max(0, BeastTree.rank(C.SWEET_TOOTH.id) || 0) : 0; } catch (e) { return 0; } };
  const belly = () => { try { return typeof BeastTree !== 'undefined' ? Math.max(0, BeastTree.rank(C.FULL_BELLY.id) || 0) : 0; } catch (e) { return 0; } };
  const xpPer = (r) => Math.round(R[r].bond * (1 + C.SWEET_TOOTH.per * sweet()) * 100) / 100; // Sweet Tooth first, then the daily cap
  function room(uid, now) { const f = st(); if (!f) return 0; const e = f.fed[uid], today = dayKey(now); return Math.max(0, C.FEED_CAP_XP - (e && e.day === today ? e.xp : 0)); }
  const fedToday = (uid, now) => C.FEED_CAP_XP - room(uid, now);
  const owned = (uid) => typeof Beasts === 'undefined' || !Beasts.get || !!Beasts.get(uid);
  const bondXp = (uid) => { const f = st(); return f ? int(f.bondXp[uid]) : 0; };
  function grant(f, uid, xp, now) {
    const today = dayKey(now), e = f.fed[uid] && f.fed[uid].day === today ? f.fed[uid] : (f.fed[uid] = { day: today, xp: 0 }); e.xp += xp;
    if (typeof Beasts !== 'undefined' && Beasts.addBond) Beasts.addBond(uid, xp, 'feed'); else f.bondXp[uid] = int(f.bondXp[uid]) + xp;
  }
  // one gulp: o.fish = a stringer fish id (processed on the spot from its grade), or o.rarity + o.n = portions from the pouch. At most GULP portions; never past the daily cap (the portions
  // that would not count are not spent), and any leftover portions of a raw fish go to the pouch. o.now (ms) is the clock for the calendar day (tests).
  function feed(uid, o) {
    o = o || {}; const f = st(); if (!f) return { ok: false, why: 'no-save' }; if (!owned(uid)) return { ok: false, why: 'no-beast' };
    const rm = room(uid, o.now); if (rm <= 0) return { ok: false, why: 'cap', room: 0 };
    let r, have, fish = null;
    if (o.fish != null) { fish = f.stringer.find((q) => q.id === o.fish); if (!fish) return { ok: false, why: 'no-fish' }; r = fish.r; have = portionsOf(fish.g); }
    else { r = o.rarity; if (!R[r]) return { ok: false, why: 'bad-rarity' }; have = f.pouch[r]; if (o.n != null) have = Math.min(have, int(o.n)); if (have <= 0) return { ok: false, why: 'empty' }; }
    const per = xpPer(r), need = Math.max(1, Math.ceil(rm / per - 1e-9)), spend = Math.min(have, C.GULP, need), xp = Math.min(rm, Math.round(spend * per * 100) / 100), left = fish ? portionsOf(fish.g) - spend : 0;
    if (fish) { f.stringer = f.stringer.filter((q) => q !== fish); if (left > 0) addPortions(f, r, left); } else f.pouch[r] -= spend;
    grant(f, uid, xp, o.now); save_(); const res = { ok: true, uid, rarity: r, spent: spend, xp, leftover: left, room: room(uid, o.now) }; fire('feed', res); return res;
  }
  // "Feed up to cap": gulps from the pouch (Common first, then Rare, Super; or only o.rarity) until the daily cap or the food runs out
  function feedUpToCap(uid, o) {
    o = o || {}; let xp = 0, spent = 0, gulps = 0, why = 'empty'; const order = o.rarity ? [o.rarity] : C.RARITY_ORDER;
    for (const r of order) for (let i = 0; i < 100000; i++) { const x = feed(uid, { rarity: r, now: o.now }); if (!x.ok) { if (x.why === 'cap') why = 'cap'; if (x.why === 'cap' || x.why === 'empty' || x.why === 'no-beast') break; return Object.assign({ xp, spent, gulps }, x); } xp += x.xp; spent += x.spent; gulps++; }
    return { ok: spent > 0, xp, spent, gulps, why: spent > 0 ? (room(uid, o.now) <= 0 ? 'cap' : 'done') : why, room: room(uid, o.now) };
  }

  // ---- combat: eat portions only (never a raw fish). F = a Combat.newFight(); the live 15% per-fight cap lives in Combat.fightHeal. A short cooldown stays.
  let eatAt = -1e9;
  const nowS = () => (typeof performance !== 'undefined' ? performance.now() / 1000 : Date.now() / 1000);
  function eat(F, rarity, o) {
    o = o || {}; const f = st(), now = o.now != null ? o.now : nowS(); if (!f || !F || !R[rarity]) return { ok: false, why: 'bad' };
    if (f.pouch[rarity] <= 0) return { ok: false, why: 'empty' }; if (now - eatAt < C.EAT_CD_S) return { ok: false, why: 'cooldown' };
    if (F.hp <= 0 || F.hp >= F.max) return { ok: false, why: 'full' };
    const capL = typeof Combat !== 'undefined' && Combat.HEAL_CAP ? Combat.HEAL_CAP : C.FIGHT_HEAL_CAP; if (F.cap != null && F.healed >= F.cap - 1e-9) return { ok: false, why: 'fight-cap', capL };
    const amt = F.max * R[rarity].heal * (1 + C.FULL_BELLY.per * belly()), got = typeof Combat !== 'undefined' && Combat.fightHeal ? Combat.fightHeal(F, amt, 'food') : Math.min(amt, F.max - F.hp);
    f.pouch[rarity]--; eatAt = now; save_(); const res = { ok: true, rarity, want: amt, healed: got }; fire('eat', res); return res;
  }
  const resetEat = () => { eatAt = -1e9; };
  const on = (fn) => { if (typeof fn === 'function') listeners.push(fn); };

  return { CFG: C, SP, ids, migrate, st, level, exponent, gradeOf, grade, portionsOf, weightAt, roll, odds, expectedPortions, expected, catchFish, groups, list, count, pouch, record, process,
    dayKey, room, fedToday, bondXp, xpPer, feed, feedUpToCap, eat, resetEat, on };
})();

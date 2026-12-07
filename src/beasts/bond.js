/* ---------- TETHER BOND LEVEL (pet_food_v2.md): the rules. Numbers: BOND_CFG (src/beasts/bond_data.js). State on the beast row: bond (Bond XP, a number 0..MAX), feed { d: 'YYYY-MM-DD', x: XP fed that day },
   nm (a pet's own name), dly { d, i, c } (today's idle / combat Bond XP, for the pet view's Daily Bond XP; the feed ledger is feed); S.beasts.bondAt = the last idle accrual (ms); S.beasts.bondV = the Bond data version (2 = the 100,000 XP path). Bond XP comes only from idle tasks, combat training and feeding; kills / being owned give none, and feeding gives no Combat XP.
   Events: window 'hd:bond' { uid, id, stars, gained, src } on every XP gain (quiet: nothing redraws on it); window 'hd:beast' { why: 'star' | 'pet' | 'name', uid, id, stars, from?, src } when stars change.
   API: stars(x) progress(x) xpOf(uid) starsOf(uid) isPet(uid) | addXp(uid, n, src) accrue(now) combat(dt, force, level) hold(on) | feed(uid, spec, n) feedToCap(uid, pool) fedToday(uid) capLeft(uid) dayKey(now)
        today(uid) itemXp(tier, rarity) rateIdle(L) rateCombat(L) activityLevel(task) pack() personal(b) rename(uid, name) nameOf(b) | starsHtml(x, opt) panelHtml(uid) | text() ---------- */
const BeastBond = (() => {
  const C = BOND_CFG, F = C.FEED, MAX = C.STAR_AT[C.STAR_AT.length - 1], R = { hold: false, last: 0 };
  const has = () => typeof S !== 'undefined' && !!S && typeof Beasts !== 'undefined';
  const num = (v) => (Number.isFinite(+v) ? +v : 0);
  const fire = (why, extra) => { try { window.dispatchEvent(new CustomEvent('hd:beast', { detail: Object.assign({ why }, extra || {}) })); } catch (e) {} };
  const row = (x) => (typeof x === 'number' ? Beasts.get(x) : x);
  const xpOf = (x) => { migrate(); const q = row(x); return q ? Math.max(0, Math.min(MAX, num(q.bond))) : 0; };

  // ---- stars from XP ----
  const stars = (xp) => { let n = 0; for (const t of C.STAR_AT) if (xp >= t - 1e-9) n++; return n; };
  const starsOf = (x) => stars(xpOf(x)), isPet = (x) => starsOf(x) >= C.STAR_AT.length;
  // toward the next star: { stars, into, need, next } (for example 4000 / 8000 toward star 1); a pet reads { stars: 5, into: 0, need: 0, next: 0 }
  function progress(xp) { const s = stars(xp), lo = s ? C.STAR_AT[s - 1] : 0, hi = C.STAR_AT[s]; return hi == null ? { stars: s, into: 0, need: 0, next: 0 } : { stars: s, into: Math.floor(xp - lo + 1e-9), need: hi - lo, next: s + 1 }; }

  // ---- rates by activity level ----
  function bandOf(L) { L = Math.max(1, Math.floor(num(L) || 1)); const B = C.RATE_BANDS; let hit = B[0]; for (const b of B) if (L >= b.lo) hit = b; return hit; }
  const rateIdle = (L) => bandOf(L).idle;
  const rateCombat = (L) => bandOf(L).combat;
  const herCombat = () => { try { return typeof Combat !== 'undefined' && Combat.level ? Math.max(1, Combat.level()) : 1; } catch (e) { return 1; } };
  const creatureLevel = (kind) => { try { const D = typeof Creatures !== 'undefined' && Creatures.get ? Creatures.get(kind) : (typeof CREATURE_DATA !== 'undefined' ? CREATURE_DATA[kind] : null); return D && D.level > 0 ? D.level : 0; } catch (e) { return 0; } };
  const oreLevel = (id) => { try { return typeof Skills !== 'undefined' && Skills.oreUnlock ? Skills.oreUnlock(id) : 1; } catch (e) { return 1; } };
  const siteLevel = (site) => { try { const k = String(site || '').replace(/^fish_/, ''), SITES = typeof FISHING_CFG !== 'undefined' ? FISHING_CFG.SITES : null, row = SITES && (SITES[k] || SITES[site]); return row && row.need > 0 ? row.need : 0; } catch (e) { return 0; } };
  const drillOre = (id) => { try { const L = typeof S !== 'undefined' && S.drills && S.drills.list ? S.drills.list : []; const d = L.find((q) => q && String(q.id) === String(id)); return d && (d.type || d.ore || d.kind) || ''; } catch (e) { return ''; } };
  const fightLevel = () => { try { const g = typeof WorldGolems !== 'undefined' && WorldGolems.W && WorldGolems.W.tgt; const L = g && g.C && g.C.level; return L > 0 ? L : 0; } catch (e) { return 0; } };
  // the level of a LumenCircle task (or a fight). A chore / unknown task uses her Combat level, as pet_food_v2 assumes for pre-pet Tether chores.
  const smithLevel = () => { try { return typeof Skills !== 'undefined' && Skills.level ? Math.max(1, Skills.level('smithing')) : 1; } catch (e) { return 1; } };
  function activityLevel(task, fallback) {
    const t = task == null ? '' : String(task), fb = fallback == null ? herCombat() : fallback;
    if (!t) return fb;
    if (t.indexOf('idle:combat:') === 0) return creatureLevel(t.slice(12)) || fb;
    if (t.indexOf('idle:mine:') === 0) return oreLevel(t.slice(10)) || fb;
    if (t.indexOf('idle:fish:') === 0) return siteLevel(t.slice(10)) || fb;
    if (t === 'idle:smith' || t.indexOf('idle:smith') === 0) return smithLevel() || fb; // reuse her Smithing level with the existing rateIdle table (no pre-existing smithing band)
    if (typeof LUMEN_CIRCLE_CFG !== 'undefined' && LUMEN_CIRCLE_CFG.LINK && t.indexOf(LUMEN_CIRCLE_CFG.LINK.PREFIX) === 0) { const ore = drillOre(t.slice(LUMEN_CIRCLE_CFG.LINK.PREFIX.length)); return ore ? oreLevel(ore) : fb; }
    return fb;
  }

  // ---- v1 -> v2 save: the 10,000 XP curve is the same shape at 10x, so Bond XP (and today's fed XP) is multiplied; a beast never loses stars it already has.
  // A save with no bondV and any row already above the old max is treated as already on the new scale (do not multiply again).
  function migrate(s) {
    s = s || (has() ? S : null); if (!s || !s.beasts || typeof s.beasts !== 'object') return s;
    const b = s.beasts, M = C.MIGRATE; if ((b.bondV | 0) >= C.V) return s;
    const own = Array.isArray(b.owned) ? b.owned : [];
    const already = own.some((q) => num(q && q.bond) > M.oldMax + 1e-9);
    if (!already) for (const q of own) { if (!q || typeof q !== 'object') continue; q.bond = Math.max(0, num(q.bond) * M.xpMul); if (q.feed && typeof q.feed === 'object') q.feed.x = Math.max(0, num(q.feed.x) * M.xpMul); }
    b.bondV = C.V; return s;
  }
  function ready() { if (has()) migrate(S); }

  // ---- save: clean a row's Bond fields (Beasts.migrate). Call migrate() first so a v1 row is scaled before the new max clamp.
  function clean(q) { ready(); const o = { bond: Math.max(0, Math.min(MAX, num(q.bond))) }, f = q.feed;
    if (f && typeof f === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(String(f.d)) && num(f.x) > 0) o.feed = { d: String(f.d), x: Math.min(F.dailyCap, num(f.x)) };
    const y = q.dly; if (y && typeof y === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(String(y.d)) && (num(y.i) > 0 || num(y.c) > 0)) o.dly = { d: String(y.d), i: Math.max(0, num(y.i)), c: Math.max(0, num(y.c)) };
    if (typeof q.nm === 'string' && q.nm.trim() && o.bond >= MAX) o.nm = q.nm.trim().slice(0, C.NAME_MAX); return o; }

  // ---- XP in ----
  function addXp(uid, n, src) { ready(); const q = row(uid); n = num(n); if (!q || !(n > 0)) return 0; const before = xpOf(q), s0 = stars(before), g = Math.min(n, MAX - before); if (!(g > 0)) return 0;
    q.bond = before + g; if (src === 'idle' || src === 'combat') { const d0 = dayKey(), y = q.dly && q.dly.d === d0 ? q.dly : (q.dly = { d: d0, i: 0, c: 0 }); y[src === 'idle' ? 'i' : 'c'] += g; } /* today's uncapped sources, for the pet view */ const s1 = stars(q.bond), d = { uid: q.uid, id: q.id, stars: s1, src: src || '' };
    try { window.dispatchEvent(new CustomEvent('hd:bond', { detail: Object.assign({ gained: g }, d) })); } catch (e) {} // (every XP gain: a quiet event, the book does not redraw on it)
     for (let k = s0 + 1; k <= s1; k++) { fire('star', Object.assign({}, d, { stars: k, from: k - 1 })); if (k >= C.STAR_AT.length) fire('pet', d); } return g; } // (one 'star' event per star crossed)

  // idle Bond: a beast working its own idle-combat job in any of the 9 slots, and the Mole on idle smithing, earn rateIdle(activity level) per hour (online and after time away, from S.beasts.bondAt)
  const slotWorking = (id) => { if (typeof LumenCircle !== 'undefined' && LumenCircle.slot) { const s = LumenCircle.slot(id); return !!(s && s.active); } return id === 'c' && typeof IdleCombat !== 'undefined' && !!IdleCombat.main(); };
  const slotTask = (id) => { if (typeof LumenCircle !== 'undefined' && LumenCircle.slot) { const s = LumenCircle.slot(id); return s && s.task || null; } return null; };
  const moleBondRow = () => { try { return typeof PetView !== 'undefined' && PetView.moleRow ? PetView.moleRow() : null; } catch (e) { return null; } };
  function sheIdleCombat() { if (typeof IdleCombat === 'undefined' || !IdleCombat.main) return null; const m = IdleCombat.main(); if (!m || (m.mode && m.mode !== 'combat')) return null;
    const her = (m.fighter == null || m.fighter === 'her' || (IdleCombat.fighterIsHer && IdleCombat.fighterIsHer(m.fighter))); return her ? m : null; }
  function pushJob(out, q, level) { if (!q) return; const id = q.uid != null ? q.uid : q; if (out.some((j) => (j.q.uid != null && j.q.uid === id) || j.q === q)) return; out.push({ q, level }); }
  function idleJobs() { const out = [];
    if (typeof IdleCombat !== 'undefined') { const m = IdleCombat.main && IdleCombat.main();
      if (m && (m.mode === 'combat' || !m.mode) && m.fighter && m.fighter !== 'her') { const q = Beasts.get(m.fighter); if (q) pushJob(out, q, activityLevel(m.kind ? ('idle:combat:' + m.kind) : slotTask('c'))); }
      if (IdleCombat.slotJobs) for (const j of IdleCombat.slotJobs()) { if (!j || !j.kind || !j.fighter || j.fighter === 'her') continue; const q = Beasts.get(j.fighter); if (q) pushJob(out, q, activityLevel('idle:combat:' + j.kind)); } }
    if (typeof MoleSmith !== 'undefined' && MoleSmith.on && MoleSmith.on()) { const q = moleBondRow(); if (q) pushJob(out, q, activityLevel('idle:smith')); }
    return out; }
  function idleWorkers() { return idleJobs().map((j) => j.q); }
  function accrue(now) { if (!has()) return 0; ready(); const b = Beasts.st(); now = now || Date.now(); if (!(b.bondAt > 0)) { b.bondAt = now; return 0; }
    let ms = now - b.bondAt; if (ms <= 0) { b.bondAt = now; return 0; } if (C.OFFLINE_CAP_H > 0) ms = Math.min(ms, C.OFFLINE_CAP_H * 3600e3); b.bondAt = now;
    let t = 0; for (const j of idleJobs()) t += addXp(j.q, rateIdle(j.level) * ms / 3600e3, 'idle');
    // combat Bond: ONLY equipped active-slot (1-3) beasts, and only while SHE is in combat (a live fight, or idle combat with her as the fighter). Existing rateCombat table. Paid here so time away is covered (combat() is capped at COMBAT_DT_MAX_S per tick).
    const m = sheIdleCombat(); if (m) { const L = (m.kind && creatureLevel(m.kind)) || m.level || (m.row && m.row.level) || herCombat(), rate = rateCombat(L);
      for (const q of Beasts.activeBeasts()) if (Beasts.awake(q.uid)) t += addXp(q, rate * ms / 3600e3, 'combat'); }
    return t; }
  // combat training (a live map fight, not idle): the equipped active party's awake beasts earn rateCombat(fight level) per hour. Idle combat pays the same rate through accrue() instead, so this path stays off while IdleCombat.main() is set.
  const fighting = () => { if (typeof WorldGolems === 'undefined' || !WorldGolems.W) return false; const w = WorldGolems.W; return !!(w.eng && w.tgt && w.fought && !(w.dying > 0) && !(typeof IdleCombat !== 'undefined' && IdleCombat.main()) && Beasts.mode() === 'active'); };
  function combat(dt, force, level) { if (!has() || !(dt > 0) || !(force || fighting())) return 0; ready(); dt = Math.min(dt, C.COMBAT_DT_MAX_S);
    const L = level != null ? level : (fightLevel() || 1); const rate = rateCombat(L);
    let t = 0; for (const q of Beasts.activeBeasts()) if (Beasts.awake(q.uid)) t += addXp(q, rate * dt / 3600, 'combat'); return t; }
  const credit = (uid, src, hours, level) => addXp(uid, (src === 'combat' ? rateCombat(level) : rateIdle(level)) * hours, src);
  function clock() { if (R.hold || !has()) return; const now = Date.now(), dt = R.last ? (now - R.last) / 1000 : 0; R.last = now; try { accrue(now); combat(dt); } catch (e) { console.error(e); } }
  const hold = (on) => { R.hold = !!on; return R.hold; }; // tests drive accrue(now) / combat(dt, true, level) by hand

  // ---- feeding (one cooked food item = one feed; XP by the food's level and rarity; cap after Sweet Tooth; an item is spent only when its full XP fits) ----
  let DAYF = null; const dayKey = (now) => { try { return (DAYF || (DAYF = new Intl.DateTimeFormat('en-CA', { timeZone: F.tz, year: 'numeric', month: '2-digit', day: '2-digit' }))).format(new Date(now == null ? Date.now() : now)); } catch (e) { return new Date(now == null ? Date.now() : now).toISOString().slice(0, 10); } };
  const fedToday = (x, now) => { ready(); const q = row(x), f = q && q.feed; return f && f.d === dayKey(now) ? Math.min(F.dailyCap, num(f.x)) : 0; };
  // today's Bond XP by source for the pet view: feeding (capped, F.dailyCap), idle and combat (uncapped); a new day reads 0
  const today = (x, now) => { ready(); const q = row(x), y = q && q.dly, ok = y && y.d === dayKey(now); return { feed: fedToday(q, now), idle: ok ? num(y.i) : 0, combat: ok ? num(y.c) : 0, cap: F.dailyCap }; };
  const capLeft = (x, now) => Math.max(0, F.dailyCap - fedToday(x, now));
  const sweet = () => (typeof BeastTree !== 'undefined' && BeastTree.rank ? BeastTree.rank(F.sweetNode) * F.sweetPer : 0);
  const RAR = F.order || ['common', 'rare', 'super'];
  function xpRow(tier) {
    const T = F.XP || {}, keys = Object.keys(T).map(Number).sort((a, b) => a - b); if (!keys.length) return [0, 0, 0];
    let lv = Math.max(1, Math.floor(num(tier) || 1)); if (F.holdLv && lv > F.holdLv) lv = F.holdLv;
    let hit = keys[0]; for (const k of keys) if (k <= lv) hit = k; return T[hit] || [0, 0, 0];
  }
  const baseItemXp = (tier, rarity) => { const i = RAR.indexOf(rarity); return i >= 0 ? (xpRow(tier)[i] || 0) : 0; };
  // Sweet Tooth is not floored per item (a +10% Dock Fry Common is 1.1 XP). The 10,000 cap is applied after the bonus.
  const itemXp = (tier, rarity) => baseItemXp(tier, rarity) * (1 + sweet());
  function parseSpec(spec) {
    if (spec && typeof spec === 'object') {
      if (spec.id) { const p = parseSpec(spec.id); return p ? Object.assign({ n: spec.n }, p) : null; }
      if (spec.rarity && RAR.includes(spec.rarity)) return { tier: spec.tier != null ? +spec.tier : null, rarity: spec.rarity, n: spec.n };
      return null;
    }
    const s = String(spec || '');
    const m = /^food:lv(\d+)_(common|rare|super)$/.exec(s); if (m) return { tier: +m[1], rarity: m[2] };
    if (RAR.includes(s)) return { tier: null, rarity: s };
    return null;
  }
  // one feed action: up to n items of one food (tier + rarity). An item is spent only when its full XP fits in the remaining cap and in room to MAX. { ok, used, left, gained, capLeft, why }
  function feed(uid, spec, n, now) {
    ready(); const q = row(uid), sp = parseSpec(spec); if (!q || !sp) return { ok: false, why: 'none', used: 0, left: 0, gained: 0, capLeft: q ? capLeft(q, now) : 0 };
    if (sp.tier == null) return { ok: false, why: 'no-tier', used: 0, left: Math.max(0, Math.floor(num(n != null ? n : sp.n))), gained: 0, capLeft: capLeft(q, now) };
    const p = itemXp(sp.tier, sp.rarity); n = Math.floor(num(n != null ? n : (sp.n != null ? sp.n : 1)));
    if (!(p > 0) || n < 1) return { ok: false, why: 'none', used: 0, left: Math.max(0, n), gained: 0, capLeft: capLeft(q, now) };
    const room = Math.min(capLeft(q, now), MAX - xpOf(q)); if (!(room > 1e-9)) return { ok: false, why: xpOf(q) >= MAX ? 'max' : 'cap', used: 0, left: n, gained: 0, capLeft: capLeft(q, now) };
    const used = Math.min(n, Math.floor((room + 1e-12) / p)); // last item must fully fit (pet_food_v2: 7,692 Dock Fry Commons at +30%)
    if (!(used > 0)) return { ok: false, why: 'cap', used: 0, left: n, gained: 0, capLeft: capLeft(q, now) };
    const g = used * p, d = dayKey(now);
    addXp(q, g, 'feed'); q.feed = { d, x: Math.min(F.dailyCap, fedToday(q, now) + g) }; return { ok: true, used, left: n - used, gained: g, capLeft: capLeft(q, now), why: '', tier: sp.tier, rarity: sp.rarity };
  }
  // flatten a pool into { key, tier, rarity, n } rows. Accepts { 'food:lv1_common': n }, [{tier,rarity,n}], or a rarity-keyed map with a default / per-rarity tier.
  function poolRows(pool) {
    const rows = []; if (!pool) return rows;
    if (Array.isArray(pool)) { for (const x of pool) { const sp = parseSpec(x); if (sp && sp.tier != null) rows.push({ tier: sp.tier, rarity: sp.rarity, n: Math.floor(num(sp.n)) }); } return rows; }
    for (const k of Object.keys(pool)) {
      const n = Math.floor(num(pool[k])); if (n < 1) continue;
      const sp = parseSpec(k); if (sp && sp.tier != null) { rows.push({ tier: sp.tier, rarity: sp.rarity, n }); continue; }
    }
    return rows;
  }
  // 'Feed up to cap': cheapest food first (lowest item XP, then lower tier, then Common / Rare / Super) until the day's cap is full or the food runs out -> { used, left, gained, actions, capLeft }
  function feedToCap(uid, pool, now) {
    ready(); const rows = poolRows(pool).map((r) => Object.assign({}, r));
    rows.sort((a, b) => baseItemXp(a.tier, a.rarity) - baseItemXp(b.tier, b.rarity) || a.tier - b.tier || RAR.indexOf(a.rarity) - RAR.indexOf(b.rarity));
    const used = {}, left = {}; let gained = 0, actions = 0;
    for (const r of rows) {
      const k = 'food:lv' + r.tier + '_' + r.rarity; used[k] = 0; left[k] = r.n;
      if (r.n < 1) continue;
      const x = feed(uid, { tier: r.tier, rarity: r.rarity }, r.n, now);
      if (x.ok) { left[k] = x.left; used[k] = x.used; gained += x.gained; actions++; }
    }
    return { used, left, gained, actions, capLeft: capLeft(uid, now) };
  }

  // ---- bonuses ----
  // pack: one token per regular species with a Tethered Pet (first copy at 5 stars counts), three per boss species
  function pack() { const P = C.PACK, seen = new Set(); let T = 0; if (has()) for (const q of Beasts.owned()) if (xpOf(q) >= MAX && !seen.has(q.id)) { seen.add(q.id); T += P.tokens[Beasts.STATS[q.id] && Beasts.STATS[q.id].boss ? 'boss' : 'regular']; }
    const k = T / (T + P.K); return { T, species: [...seen], flatHp: P.flatHp * k, flat: P.flatOther * k, might: P.might * k }; }
  const personal = (x) => C.PERSONAL[Math.min(starsOf(x), C.PERSONAL.length - 1)] || 0;
  const nameOf = (x) => { const q = row(x); return q ? (q.nm && xpOf(q) >= MAX ? q.nm : Beasts.name(q.id)) : ''; };
  function rename(uid, name) { const q = row(uid); if (!q || xpOf(q) < MAX) return false; const t = String(name == null ? '' : name).replace(/[<>&"']/g, '').trim().slice(0, C.NAME_MAX); if (t) q.nm = t; else delete q.nm; fire('name', { uid: q.uid, id: q.id, stars: 5, src: 'name' }); return true; }

  // ---- star rows (Art's bond_stars_v1, via BOND_CFG.STAR_ART): only earned stars, centred; Bond 0 is empty; a partial shows progress to the next star ----
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sub = (t, o) => t.replace(/\{(\w+)\}/g, (m, k) => (o[k] != null ? o[k] : m));
  function css() { if (typeof document === 'undefined' || !document.head || document.getElementById('bdCss')) return; const s = document.createElement('style'); s.id = 'bdCss';
    s.textContent = `.bdSt{display:inline-flex;align-items:center;justify-content:center;gap:1px;vertical-align:middle;line-height:0;pointer-events:none}.bdSt i{display:block;font-style:normal}.bdSt img{width:var(--bdSz,16px);height:var(--bdSz,16px);display:block;object-fit:contain}`
      + `.bdSt[data-stars="0"]{display:none!important}.bdP{margin:8px 0 0;padding:6px 10px;display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;font:12px Georgia,serif;color:#f3e4c2;text-align:center}.bdP .bdSt{--bdSz:20px}.bdP b{font:700 12px Georgia,serif;color:#f6e7c4}.bdP span.n{margin-left:auto;color:#cdb592}`
      + `#meEq .mePet.full .bdSt{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);--bdSz:14px}`
      + `#bkBook .big .bdSt{position:absolute;left:50%;bottom:36px;transform:translateX(-50%);--bdSz:18px}#bkBook .cell .bdSt{--bdSz:12px;margin:1px 0 0}`
      + `.hbBond{display:flex;justify-content:center;margin:2px 0 3px}.hbBond .bdSt{--bdSz:16px}`
      + `.bdTag{position:absolute;left:0;top:0;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;gap:2px;pointer-events:none;z-index:8;text-shadow:0 1px 2px rgba(0,0,0,.7)}.bdTag .lv{font:700 11px/1 Georgia,serif;color:#f6e7c4;background:rgba(20,12,6,.55);border-radius:8px;padding:1px 6px}.bdTag .bdSt{--bdSz:14px}`
      + `.bdTile{width:110px;padding:8px 6px 7px;border-radius:10px;background:linear-gradient(#f7ecd4,#e8d4ae);box-shadow:0 0 0 1.5px #8a6234,0 2px 6px rgba(0,0,0,.35);text-align:center;color:#2b1a10;font:12px Georgia,serif}.bdTile img.ic{width:52px;height:52px;object-fit:contain;display:block;margin:0 auto 2px}.bdTile .nm{font:700 12px/1.15 Georgia,serif}.bdTile .lv{font:700 11px Georgia,serif;color:#5f4a33;margin:2px 0 3px}.bdTile .bdSt{--bdSz:16px}`;
    document.head.appendChild(s); }
  // one Art asset: @3x is the iPhone source, with a 1x/2x/3x srcset
  function artImg(kind) { const A = C.STAR_ART, f = A.files[kind]; if (!A.dir || !f) return ''; const src = `${A.dir}${f}@${A.prefer || 3}x${A.ext}`, set = (A.scales || [1, 2, 3]).map((n) => `${A.dir}${f}@${n}x${A.ext} ${n}x`).join(', ');
    return `<img src="${esc(src)}" srcset="${esc(set)}" alt="" draggable="false">`; }
  function starsHtml(xp, o) { css(); const p = progress(xp), n = p.stars, pet = n >= C.STAR_AT.length, mid = !pet && p.into > 0, kinds = [];
    if (!(n > 0 || mid)) return `<span class="bdSt" data-stars="0"></span>`; // Bond 0, no progress: nothing drawn (the empty span is hidden)
    for (let i = 0; i < n; i++) kinds.push(pet ? (i === C.STAR_AT.length - 1 ? 'badge' : 'pet') : 'filled');
    if (mid) kinds.push('partial');
    const h = kinds.map((k) => `<i data-k="${k}">${artImg(k)}</i>`).join('');
    const sz = o && o.size ? ` style="--bdSz:${o.size}px"` : '';
    return `<span class="bdSt${pet ? ' pet' : ''}" data-stars="${n}" data-partial="${mid ? 1 : 0}" role="img" aria-label="${sub(C.TEXT.stars, { n })}"${sz}>${h}</span>`; }
  // the species page's Bond panel for one copy: its stars, the progress to the next star, today's feeding
  function panelHtml(x) { const q = row(x); if (!q) return ''; const xp = xpOf(q), p = progress(xp), T = C.TEXT;
    return `<div class="bdP well" data-bond="${q.uid}">${starsHtml(xp, { size: 20 })}<b>${p.next ? sub(T.xp, { a: p.into, b: p.need }) : T.max}</b><span class="n">${sub(T.fed, { a: Math.floor(fedToday(q)), b: F.dailyCap })}</span></div>`; }
  // a Basement roster tile (no health bar): icon, name, Combat level, stars
  function tileHtml(x) { const q = row(x); if (!q || typeof Beasts === 'undefined') return ''; css();
    return `<div class="bdTile" data-bond-tile="${q.uid}"><img class="ic" src="assets/ui/creatures/${esc(q.id)}.webp" alt=""><div class="nm">${esc(nameOf(q))}</div><div class="lv">Lv ${Beasts.level(q)}</div>${starsHtml(xpOf(q), { size: 16 })}</div>`; }
  // a battle nameplate body: level + name, stars, then the caller supplies the health bar
  function plateStars(x) { const q = row(x); return q ? starsHtml(xpOf(q), { size: 16 }) : ''; }

  function text() { const p = pack(); return `Bond: ${p.T} pack tokens (+${p.flatHp.toFixed(1)} HP, +${p.flat.toFixed(1)} flat, +${(p.might * 100).toFixed(1)}%)\n` + Beasts.owned().map((q) => `#${q.uid} ${Beasts.name(q.id)} ${starsOf(q)}* ${xpOf(q).toFixed(1)} xp, fed ${fedToday(q).toFixed(0)}/${F.dailyCap}`).join('\n'); }

  if (typeof window !== 'undefined' && !window.__hdBondClock) { window.__hdBondClock = true; setInterval(clock, C.CLOCK_MS);
    const flush = () => { if (R.hold || !has()) return; try { accrue(Date.now()); if (typeof save === 'function') save(); } catch (e) {} };
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else clock(); }); for (const e of ['pagehide', 'freeze']) window.addEventListener(e, flush); for (const e of ['pageshow', 'focus']) window.addEventListener(e, clock); }
  if (typeof document !== 'undefined' && document.head) css();
  return { CFG: C, MAX, stars, progress, xpOf, starsOf, isPet, clean, migrate, addXp, accrue, combat, credit, hold, fighting, idleWorkers, idleJobs, feed, feedToCap, fedToday, capLeft, today, itemXp, baseItemXp, rateIdle, rateCombat, activityLevel, dayKey, pack, personal, nameOf, rename, starsHtml, panelHtml, tileHtml, plateStars, artImg, text };
})();

/* ---------- TETHER BOND LEVEL (pet_bond_v3.md): the rules. Numbers: BOND_CFG (src/beasts/bond_data.js). State on the beast row: bond (Bond XP, a number 0..MAX), feed { d: 'YYYY-MM-DD', x: XP fed that day },
   nm (a pet's own name); S.beasts.bondAt = the last idle accrual (ms). Bond XP comes only from idle tasks, combat training and feeding; kills / being owned give none, and feeding gives no Combat XP.
   Events: window 'hd:bond' { uid, id, stars, gained, src } on every XP gain (quiet: nothing redraws on it); window 'hd:beast' { why: 'star' | 'pet' | 'name', uid, id, stars, from?, src } when stars change.
   API: stars(x) progress(x) xpOf(uid) starsOf(uid) isPet(uid) | addXp(uid, n, src) accrue(now) combat(dt) hold(on) | feed(uid, rarity, n) feedToCap(uid, pool) fedToday(uid) capLeft(uid) dayKey(now)
        pack() personal(b) rename(uid, name) nameOf(b) | starsHtml(x, opt) panelHtml(uid) | text() ---------- */
const BeastBond = (() => {
  const C = BOND_CFG, F = C.FEED, MAX = C.STAR_AT[C.STAR_AT.length - 1], R = { hold: false, last: 0 };
  const has = () => typeof S !== 'undefined' && !!S && typeof Beasts !== 'undefined';
  const num = (v) => (Number.isFinite(+v) ? +v : 0);
  const fire = (why, extra) => { try { window.dispatchEvent(new CustomEvent('hd:beast', { detail: Object.assign({ why }, extra || {}) })); } catch (e) {} };
  const row = (x) => (typeof x === 'number' ? Beasts.get(x) : x);
  const xpOf = (x) => { const q = row(x); return q ? Math.max(0, Math.min(MAX, num(q.bond))) : 0; };

  // ---- stars from XP ----
  const stars = (xp) => { let n = 0; for (const t of C.STAR_AT) if (xp >= t - 1e-9) n++; return n; };
  const starsOf = (x) => stars(xpOf(x)), isPet = (x) => starsOf(x) >= C.STAR_AT.length;
  // toward the next star: { stars, into, need, next } (for example 400 / 800 toward star 1); a pet reads { stars: 5, into: 0, need: 0, next: 0 }
  function progress(xp) { const s = stars(xp), lo = s ? C.STAR_AT[s - 1] : 0, hi = C.STAR_AT[s]; return hi == null ? { stars: s, into: 0, need: 0, next: 0 } : { stars: s, into: Math.floor(xp - lo + 1e-9), need: hi - lo, next: s + 1 }; }

  // ---- save: clean a row's Bond fields (Beasts.migrate) ----
  function clean(q) { const o = { bond: Math.max(0, Math.min(MAX, num(q.bond))) }, f = q.feed;
    if (f && typeof f === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(String(f.d)) && num(f.x) > 0) o.feed = { d: String(f.d), x: Math.min(F.dailyCap, num(f.x)) };
    if (typeof q.nm === 'string' && q.nm.trim() && o.bond >= MAX) o.nm = q.nm.trim().slice(0, C.NAME_MAX); return o; }

  // ---- XP in ----
  function addXp(uid, n, src) { const q = row(uid); n = num(n); if (!q || !(n > 0)) return 0; const before = xpOf(q), s0 = stars(before), g = Math.min(n, MAX - before); if (!(g > 0)) return 0;
    q.bond = before + g; const s1 = stars(q.bond), d = { uid: q.uid, id: q.id, stars: s1, src: src || '' };
    try { window.dispatchEvent(new CustomEvent('hd:bond', { detail: Object.assign({ gained: g }, d) })); } catch (e) {} // (every XP gain: a quiet event, the book does not redraw on it)
     for (let k = s0 + 1; k <= s1; k++) { fire('star', Object.assign({}, d, { stars: k, from: k - 1 })); if (k >= C.STAR_AT.length) fire('pet', d); } return g; } // (one 'star' event per star crossed)

  // idle: every beast on an OPEN idle slot whose task is running earns IDLE_XP_H per hour; online (a steady clock) and after time away (the gap since S.beasts.bondAt) at the same rate
  const slotWorking = (id) => { if (typeof LumenCircle !== 'undefined' && LumenCircle.slot) { const s = LumenCircle.slot(id); return !!(s && s.active); } return id === 'c' && typeof IdleCombat !== 'undefined' && !!IdleCombat.main(); };
  function idleWorkers() { const b = Beasts.st(), out = []; for (const k of Beasts.openIdleSlots()) { const u = b.idle[k]; if (u != null && slotWorking(k)) { const q = Beasts.get(u); if (q) out.push(q); } } return out; }
  function accrue(now) { if (!has()) return 0; const b = Beasts.st(); now = now || Date.now(); if (!(b.bondAt > 0)) { b.bondAt = now; return 0; }
    let ms = now - b.bondAt; if (ms <= 0) { b.bondAt = now; return 0; } if (C.OFFLINE_CAP_H > 0) ms = Math.min(ms, C.OFFLINE_CAP_H * 3600e3); b.bondAt = now;
    let t = 0; for (const q of idleWorkers()) t += addXp(q, C.IDLE_XP_H * ms / 3600e3, 'idle'); return t; }
  // combat training: the active party's awake beasts earn COMBAT_XP_H per hour while she is in a fight (dt seconds per call); a Train session (not built) would call credit() at the same rate
  const fighting = () => { if (typeof WorldGolems === 'undefined' || !WorldGolems.W) return false; const w = WorldGolems.W; return !!(w.eng && w.tgt && w.fought && !(w.dying > 0) && !(typeof IdleCombat !== 'undefined' && IdleCombat.main()) && Beasts.mode() === 'active'); };
  function combat(dt, force) { if (!has() || !(dt > 0) || !(force || fighting())) return 0; dt = Math.min(dt, C.COMBAT_DT_MAX_S); let t = 0; for (const q of Beasts.activeBeasts()) if (Beasts.awake(q.uid)) t += addXp(q, C.COMBAT_XP_H * dt / 3600, 'combat'); return t; }
  const credit = (uid, src, hours) => addXp(uid, (src === 'combat' ? C.COMBAT_XP_H : C.IDLE_XP_H) * hours, src);
  function clock() { if (R.hold || !has()) return; const now = Date.now(), dt = R.last ? (now - R.last) / 1000 : 0; R.last = now; try { accrue(now); combat(dt); } catch (e) { console.error(e); } }
  const hold = (on) => { R.hold = !!on; return R.hold; }; // tests drive accrue(now) / combat(dt, true) by hand

  // ---- feeding ----
  const dayKey = (now) => { try { return new Intl.DateTimeFormat('en-CA', { timeZone: F.tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now == null ? Date.now() : now)); } catch (e) { return new Date(now == null ? Date.now() : now).toISOString().slice(0, 10); } };
  const fedToday = (x, now) => { const q = row(x), f = q && q.feed; return f && f.d === dayKey(now) ? Math.min(F.dailyCap, num(f.x)) : 0; };
  const capLeft = (x, now) => Math.max(0, F.dailyCap - fedToday(x, now));
  const sweet = () => (typeof BeastTree !== 'undefined' && BeastTree.rank ? BeastTree.rank(F.sweetNode) * F.sweetPer : 0);
  const portionXp = (rarity) => (F.portionXp[rarity] || 0) * (1 + sweet());
  // one feed action: up to `gulp` portions of one rarity. Sweet Tooth first, then the daily cap, so the cap cannot be bypassed. Food that cannot go in is not used: { ok, used, left, gained, capLeft, why }
  function feed(uid, rarity, n, now) { const q = row(uid), p = portionXp(rarity); n = Math.floor(num(n));
    if (!q || !(p > 0) || n < 1) return { ok: false, why: 'none', used: 0, left: Math.max(0, n), gained: 0, capLeft: q ? capLeft(q, now) : 0 };
    const room = Math.min(capLeft(q, now), MAX - xpOf(q)); if (!(room > 1e-9)) return { ok: false, why: xpOf(q) >= MAX ? 'max' : 'cap', used: 0, left: n, gained: 0, capLeft: capLeft(q, now) };
    const used = Math.min(n, F.gulp, Math.ceil(room / p - 1e-9)), g = Math.min(used * p, room), d = dayKey(now); // (the last portion that overshoots the cap is eaten for what room is left)
    addXp(q, g, 'feed'); q.feed = { d, x: Math.min(F.dailyCap, fedToday(q, now) + g) }; return { ok: true, used, left: n - used, gained: g, capLeft: capLeft(q, now), why: '' }; }
  // 'Feed up to cap': gulps of the pool { common, rare, super } (cheapest food first) until the day's cap is full or the food runs out -> { used, left, gained, actions, capLeft }
  function feedToCap(uid, pool, now) { const left = Object.assign({}, pool), used = {}; let gained = 0, actions = 0;
    for (const r of F.order) { used[r] = 0; for (let guard = 0; guard < 1000 && (left[r] | 0) > 0; guard++) { const x = feed(uid, r, left[r], now); if (!x.ok) break; left[r] -= x.used; used[r] += x.used; gained += x.gained; actions++; } }
    return { used, left, gained, actions, capLeft: capLeft(uid, now) }; }

  // ---- bonuses ----
  // pack: one token per regular species with a Tethered Pet (first copy at 5 stars counts), three per boss species
  function pack() { const P = C.PACK, seen = new Set(); let T = 0; if (has()) for (const q of Beasts.owned()) if (xpOf(q) >= MAX && !seen.has(q.id)) { seen.add(q.id); T += P.tokens[Beasts.STATS[q.id] && Beasts.STATS[q.id].boss ? 'boss' : 'regular']; }
    const k = T / (T + P.K); return { T, species: [...seen], flatHp: P.flatHp * k, flat: P.flatOther * k, might: P.might * k }; }
  const personal = (x) => C.PERSONAL[Math.min(starsOf(x), C.PERSONAL.length - 1)] || 0;
  const nameOf = (x) => { const q = row(x); return q ? (q.nm && xpOf(q) >= MAX ? q.nm : Beasts.name(q.id)) : ''; };
  function rename(uid, name) { const q = row(uid); if (!q || xpOf(q) < MAX) return false; const t = String(name == null ? '' : name).replace(/[<>&"']/g, '').trim().slice(0, C.NAME_MAX); if (t) q.nm = t; else delete q.nm; fire('name', { uid: q.uid, id: q.id, stars: 5, src: 'name' }); return true; }

  // ---- placeholder UI (Art draws the real stars: BOND_CFG.STAR_ART.src swaps them in) ----
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sub = (t, o) => t.replace(/\{(\w+)\}/g, (m, k) => (o[k] != null ? o[k] : m));
  function css() { if (typeof document === 'undefined' || !document.head || document.getElementById('bdCss')) return; const A = C.STAR_ART, s = document.createElement('style'); s.id = 'bdCss';
    s.textContent = `.bdSt{display:inline-flex;gap:1px;vertical-align:middle;line-height:1;font-size:12px;pointer-events:none}.bdSt i{font-style:normal;color:${A.color.empty}}.bdSt i.f{color:${A.color.full}}.bdSt.pet i{color:${A.color.pet}}.bdSt img{width:12px;height:12px;display:block}`
      + `.bdP{margin:8px 0 0;padding:6px 10px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font:12px Georgia,serif;color:#f3e4c2}.bdP .bdSt{font-size:17px}.bdP .bdSt img{width:17px;height:17px}.bdP b{font:700 12px Georgia,serif;color:#f6e7c4}.bdP span.n{margin-left:auto;color:#cdb592}`
      + `#meEq .mePet.full .bdSt{position:absolute;left:4px;bottom:4px}`; document.head.appendChild(s); }
  function starsHtml(xp, o) { css(); const A = C.STAR_ART, n = stars(xp), pet = n >= C.STAR_AT.length, one = (st) => (A.src ? `<img src="${esc(A.src.replace('{state}', st))}" alt="" draggable="false">` : A.glyph[st]);
    let h = ''; for (let i = 0; i < C.STAR_AT.length; i++) { const st = i < n ? (pet && i === C.STAR_AT.length - 1 ? 'pet' : 'full') : 'empty'; h += `<i class="${i < n ? 'f' : ''}">${one(st)}</i>`; }
    return `<span class="bdSt${pet ? ' pet' : ''}" data-stars="${n}" role="img" aria-label="${sub(C.TEXT.stars, { n })}">${h}</span>`; }
  // the species page's Bond panel for one copy: its stars, the progress to the next star, today's feeding
  function panelHtml(x) { const q = row(x); if (!q) return ''; const xp = xpOf(q), p = progress(xp), T = C.TEXT;
    return `<div class="bdP well" data-bond="${q.uid}">${starsHtml(xp)}<b>${p.next ? sub(T.xp, { a: p.into, b: p.need }) : T.max}</b><span class="n">${sub(T.fed, { a: Math.floor(fedToday(q)), b: F.dailyCap })}</span></div>`; }

  function text() { const p = pack(); return `Bond: ${p.T} pack tokens (+${p.flatHp.toFixed(1)} HP, +${p.flat.toFixed(1)} flat, +${(p.might * 100).toFixed(1)}%)\n` + Beasts.owned().map((q) => `#${q.uid} ${Beasts.name(q.id)} ${starsOf(q)}* ${xpOf(q).toFixed(1)} xp, fed ${fedToday(q).toFixed(0)}/${F.dailyCap}`).join('\n'); }

  if (typeof window !== 'undefined' && !window.__hdBondClock) { window.__hdBondClock = true; setInterval(clock, C.CLOCK_MS);
    const flush = () => { if (R.hold || !has()) return; try { accrue(Date.now()); if (typeof save === 'function') save(); } catch (e) {} };
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else clock(); }); for (const e of ['pagehide', 'freeze']) window.addEventListener(e, flush); for (const e of ['pageshow', 'focus']) window.addEventListener(e, clock); }
  if (typeof document !== 'undefined' && document.head) css();
  return { CFG: C, MAX, stars, progress, xpOf, starsOf, isPet, clean, addXp, accrue, combat, credit, hold, fighting, idleWorkers, feed, feedToCap, fedToday, capLeft, portionXp, dayKey, pack, personal, nameOf, rename, starsHtml, panelHtml, text };
})();

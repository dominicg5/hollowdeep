/* ---------- PET / BEAST VIEW (Dominic 6 Dec 2026, Art's pet_view_v1; numbers, words and styles in src/pet_view_data.js). Tap a beast or pet, in the Basement or following her on the map: this one view opens.
   The Mole is a standard 5-star beginner pet (his row lives at S.mole.pv; no haul / fetch). It shows the name and a Pet / Beast label, the picture, five Bond stars with Bond XP (thresholds BOND_CFG.STAR_AT),
   the Combat level and Combat XP, Daily Bond XP (variant B: feeding capped per beast per day, idle and combat uncapped), a Feed button that works only while she is next to him ("Nearby" / "Not nearby"),
   and the food picker (cooked food in her backpack, one tap = one item, through FishFood.feed -> BeastBond.feed, so the 10,000/day cap and Sweet Tooth stay in bond.js).
   A ref is { kind: 'mole' } or { kind: 'beast', uid }.
   API: open(ref) close() model(ref) near(ref) feed(ref, foodId) foods() refresh() isOpen() moleRow() setDist(fn|null) | CFG ---------- */
const PetView = (() => {
  const C = PET_VIEW_CFG, X = C.TEXT;
  let cur = null, timer = null, distFn = null, selStat = null;
  const has = () => typeof S !== 'undefined' && !!S && typeof BeastBond !== 'undefined' && typeof Beasts !== 'undefined';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fill = (t, o) => String(t).replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null ? o[k] : m));
  const fmt = (n) => Math.floor(+n || 0).toLocaleString('en-US');
  const say = (m) => { if (typeof toast === 'function') toast(m); };
  const keyOf = (ref) => (ref.kind === 'mole' ? C.KEYS.mole : C.KEYS.beast + ref.uid);

  // ---- the row behind a ref (the Mole's lives on S.mole; a beast's is its Beasts row)
  function moleRow() { if (typeof S === 'undefined' || !S) return null; const M = C.MOLE, m = S.mole = S.mole || {}; let r = m[M.save];
    if (!r || typeof r !== 'object') r = m[M.save] = { xp: M.xp, bond: BeastBond.CFG.STAR_AT[M.bondStars - 1] }; r.uid = 'mole'; r.id = M.id; return r; }
  const rowOf = (ref) => (ref && ref.kind === 'mole' ? moleRow() : ref && ref.uid != null ? Beasts.get(ref.uid) : null);

  // ---- is she next to him? metres from the live scene: a follower on the map (Mole.dist / Companion), a resident of the Basement meadow (BasementPets.dist)
  function dist(ref) { if (distFn) return distFn(ref); const key = keyOf(ref); let d = null;
    if (typeof Explore !== 'undefined' && Explore.on) d = ref.kind === 'mole' ? (typeof Mole !== 'undefined' && Mole.dist ? Mole.dist() : null) : (typeof Companion !== 'undefined' ? Companion.state(key).d : null);
    if (d == null && typeof BasementPets !== 'undefined' && BasementPets.dist) d = BasementPets.dist(key);
    if (d == null && ref.kind === 'mole' && typeof MoleSmith !== 'undefined' && MoleSmith.dist) d = MoleSmith.dist();
    return d; }
  const near = (ref) => { const d = dist(ref); return d != null && d <= C.NEAR_M; };

  // ---- cooked food in her backpack, highest food level first (then Super, Rare, Common)
  function foods() { const out = []; if (!has() || typeof Craft === 'undefined') return out;
    for (const id of Object.keys(S.backpack || {})) { const m = C.FOOD_RE.exec(id); if (!m) continue; const n = Craft.get('bag', id); if (!(n > 0)) continue; const tier = +m[1], rarity = m[2];
      out.push({ id, tier, rarity, n, name: (typeof FishFood !== 'undefined' && FishFood.tierName(tier)) || 'Lv ' + tier, xp: BeastBond.itemXp(tier, rarity) }); }
    return out.sort((a, b) => b.tier - a.tier || C.RARITY_ORDER.indexOf(a.rarity) - C.RARITY_ORDER.indexOf(b.rarity)); }

  // ---- the view model
  function model(ref) { const q = rowOf(ref); if (!q) return null; const B = BeastBond, xp = B.xpOf(q), pr = B.progress(xp), L = Beasts.level(q), cap = Beasts.xpToNext(q) === 0, Cb = typeof Combat !== 'undefined' ? Combat : null;
    const lo = Cb ? Cb.xpTo(L) : 0, hi = Cb ? Cb.xpTo(L + 1) : lo + 1, d = B.today(q), n = near(ref), fl = foods();
    return { ref, key: keyOf(ref), mole: ref.kind === 'mole', name: ref.kind === 'mole' ? C.MOLE.name : B.nameOf(q), cat: B.isPet(q) ? 'pet' : 'beast', creature: q.id, stars: pr.stars, bond: { into: pr.into, need: pr.need, max: pr.stars >= C.STARS },
      level: L, xp: { into: cap ? 0 : Math.max(0, Math.floor(q.xp - lo)), need: Math.max(1, Math.round(hi - lo)), capped: cap }, daily: { feed: d.feed, idle: d.idle, combat: d.combat, cap: d.cap, total: d.feed + d.idle + d.combat },
      near: n, foods: fl, canFeed: n && fl.length > 0 }; }

  // ---- markup (sections are re-rendered on their own, so the Mole's 3D canvas is never torn down)
  const stars = (m) => { const art = (k) => BeastBond.artImg(k), pet = m.stars >= C.STARS; let h = '';
    for (let i = 0; i < C.STARS; i++) h += i < m.stars ? `<i>${art(pet ? (i === C.STARS - 1 ? 'badge' : 'pet') : 'filled')}</i>` : `<i class="e">${art('filled')}</i>`;
    return `<div class="stars${pet ? ' pet' : ''}" role="img" aria-label="${fill(X.starsAria, { n: m.stars, t: C.STARS })}">${h}</div><span class="rate">${fill(X.bondOf, { n: m.stars, t: C.STARS })}</span>`; };
  const bond = (m) => `<div class="lbl"><span>${X.bondXp}</span><small>${m.bond.max ? X.max : fmt(m.bond.into) + ' / ' + fmt(m.bond.need)}</small></div><div class="bar rich${m.bond.max ? ' max' : ''}"><i style="width:${m.bond.max ? 100 : Math.round(100 * m.bond.into / m.bond.need)}%"></i></div>`;
  const combat = (m) => `<div class="lbl"><span class="big">${fill(X.combatLv, { n: m.level })}</span></div><div class="lbl" style="margin-top:4px"><span>${X.combatXp}</span><small>${m.xp.capped ? X.capped : fmt(m.xp.into) + ' / ' + fmt(m.xp.need)}</small></div><div class="bar xp"><i style="width:${m.xp.capped ? 100 : Math.round(100 * m.xp.into / m.xp.need)}%"></i></div>`;
  function daily(m) { const D = m.daily, p = (D.feed / D.cap * 100).toFixed(1);
    return `<div class="dbx"><h4>${X.daily}<span>${fill(X.today, { n: fmt(D.total) })}</span></h4>`
      + `<div class="dr"><b><u class="fc"></u>${X.feeding}</b><div class="sb"><i class="fc" style="width:${Math.min(100, p)}%"></i></div><em>${fmt(D.feed)} / ${fmt(D.cap)}</em></div>`
      + `<div class="dr"><b><u class="ic2"></u>${X.idle}</b><span class="unc">${X.uncapped}</span><em>${fmt(D.idle)}</em></div>`
      + `<div class="dr"><b><u class="cc"></u>${X.combat}</b><span class="unc">${X.uncapped}</span><em>${fmt(D.combat)}</em></div></div>`; }
  // display helpers for Pack Bonus (Art's pet_view_v3): one decimal on the pack line, two on the breakdown; a leading + on every addend (including 0)
  const decN = (n, d) => Number(n).toFixed(d);
  const signed = (n, d) => { const t = decN(n, d); return (Number(t) >= 0 ? '+' : '') + t; };
  function statsBox(m) { const q = rowOf(m.ref), S = q ? Beasts.stats(q, m.level, { parts: true }) : null, pk = BeastBond.pack(), K = C.STATS, P = C.PACK;
    if (!S || !S.parts) return '';
    const sel = K.keys.indexOf(selStat) >= 0 ? selStat : K.first, row = S.parts[sel];
    const tiles = K.keys.map((k) => `<button type="button" class="sw${k === sel ? ' on' : ''}" data-pv="stat" data-k="${k}"><span>${K.labels[k]}</span><b>${S[k]}</b></button>`).join('');
    return `<div class="stsBox"><div class="pkline"><span class="lb">${X.packBonus}</span><span class="nums"><b>${pk.T}</b> ${X.packTokens}<span><b>${signed(pk.flatHp, P.dec)}</b> ${X.packHp}</span><span><b>${signed(pk.flat, P.dec)}</b> ${X.packFlat}</span><span><b>${signed(pk.might * 100, P.dec)}</b>%</span></span></div>`
      + `<div class="sts">${tiles}</div><div class="brk" data-st="${sel}"><div class="nm">${K.labels[sel]}</div>`
      + `<span><i>${X.brkBase}</i><em>${decN(row.base, P.brk)}</em></span><span><i>${X.packBonus}</i><em>${signed(row.pack, P.brk)}</em></span>`
      + `<span><i>${X.brkStars}</i><em>${signed(row.stars, P.brk)}</em></span><span><i>${X.brkFang}</i><em>${signed(row.fang, P.brk)}</em></span></div></div>`; }
  // View sits beside Feed only while he is on a smithing job (Art's mole_view_control_v1). Nearby is the real distance, including MoleSmith.dist(); smithing itself does not flip the chip.
  const feedRow = (m) => { const v = m.mole && typeof MoleSmith !== 'undefined' && MoleSmith.on() ? `<button class="btn ghost" data-pv="mview">${X.view}</button>` : '';
    return `<button class="btn alt" data-pv="feed" ${m.canFeed ? '' : 'disabled'}>${X.feed}</button>${v}<span class="st ${m.near ? 'ok' : 'no'}">${m.near ? X.nearby : X.notNearby}</span>`; };
  const SEC = { stars, bond, combat, stats: statsBox, daily, feed: feedRow };
  const secHtml = (k, m) => SEC[k](m);
  function picture(m) { const art = m.mole && typeof Mole !== 'undefined' && Mole.preview ? null : C.ART.beast.replace('{id}', m.mole ? C.MOLE.id : m.creature);
    return art ? `<div class="mprev"><div class="gr"></div><img class="art" src="${art}" alt="" draggable="false"></div>` : `<div class="mprev" id="molePrev"><small>${X.hint}</small></div>`; }
  function viewHtml(m) { return `<div class="cxp moleScr petv" data-cxv="pet"><div class="row between"><h2>${fill(X.title, { name: esc(m.name) })}</h2><div class="hdrR"><button class="bkbtn" type="button" data-pv="book" aria-label="${X.book}"><img src="${C.BOOK.ICON}" alt="" draggable="false"></button><span class="tag${m.cat === 'pet' ? ' good' : ''}" data-pv-sec="cat">${X[m.cat]}</span><button type="button" class="navBtn navClose" data-pv="close" aria-label="${X.close}"></button></div></div>${picture(m)}`
    + `<div class="well2" data-pv-sec="stars">${stars(m)}</div><div data-pv-sec="bond">${bond(m)}</div><div data-pv-sec="combat">${combat(m)}</div><div data-pv-sec="stats">${statsBox(m)}</div><div data-pv-sec="daily">${daily(m)}</div><div class="frow" data-pv-sec="feed">${feedRow(m)}</div>`
    + `</div>`; }
  function rowsHtml(m) { const U = typeof COOKING_CFG !== 'undefined' ? COOKING_CFG.UI : null, H = typeof CookingPanel !== 'undefined' ? CookingPanel.H : null;
    return m.foods.map((f) => { const ic = U && H ? H.food(U, f.tier, f.rarity).replace(' class="ckFood"', '') : '🍲', xp = Number.isInteger(f.xp) ? f.xp : f.xp.toFixed(1);
      return `<div class="pr"><span class="ic">${ic}</span><div class="tx"><b>${esc(f.name)}</b><div class="l2"><i class="chip ${C.RARITY_CHIP[f.rarity]}">${esc(FISH_FOOD.RARITY[f.rarity].short)}</i><span class="cnt" style="margin:0">${fill(X.lvCount, { lv: f.tier, n: fmt(f.n) })}</span></div><div class="l2"><i class="chip xp">${fill(X.bondChip, { n: xp })}</i></div></div><button class="pb" data-pv="eat" data-id="${f.id}">${X.pickBtn}</button></div>`; }).join(''); }
  const pickerHtml = (m) => `<div class="cs pick" style="bottom:70px;max-height:70%"><div class="ph"><h3>${fill(X.pickTitle, { name: esc(m.name) })}</h3><button type="button" class="navBtn navClose x" data-bk="x" aria-label="${X.close}"></button></div><div class="lst" data-pv-sec="rows">${rowsHtml(m)}</div></div>`;
  // ---- the stats book: the star boosts (BOND_CFG) and the raw HP / Str / Def / Acc every STEP levels (Beasts.stats, { raw: true }), a sheet over the view
  const bookLevels = () => { const K = C.BOOK, cap = (typeof Combat !== 'undefined' && Combat.LV_MAX) || K.CAP, o = [K.FIRST]; for (let L = K.STEP; L <= cap; L += K.STEP) o.push(L); return o; };
  function bookHtml(m) { const K = BOND_CFG, n = K.PERSONAL.length - 1, top = m.creature;
    const boosts = K.PERSONAL.map((pct, i) => i === 0 ? '' : `<div class="sr${i === n ? ' s5' : ''}"><i>${BeastBond.artImg(i === n ? 'badge' : 'filled')}</i><span class="sn">${fill(X.boostStar, { n: i })}</span><span class="xp">${fill(X.boostXp, { n: fmt(K.STAR_AT[i - 1]) })}</span><span class="bf">${fill(X.boostFx, { n: Math.round(pct * 100) })}${i === n ? `<em>${X.petNote}</em>` : ''}</span></div>`).join('');
    const lv = bookLevels(), rows = lv.map((L) => { const s = Beasts.stats(top, L, { raw: true }); return `<tr><td>${fill(X.lvRow, { n: L })}</td><td>${s.hp}</td><td>${s.str}</td><td>${s.def}</td><td>${s.acc}</td></tr>`; }).join('');
    return `<div class="cs book" role="dialog" aria-label="${esc(fill(X.bookTitle, { name: m.name }))}"><div class="ph"><h3>${fill(X.bookTitle, { name: esc(m.name) })}</h3><button type="button" class="navBtn navClose x" data-bk="x" aria-label="${X.closeBook}"></button></div>`
      + `<div class="boosts"><h4>${X.boosts}<small>${X.boostsSub}</small></h4>${boosts}</div>`
      + `<div class="tblwrap"><h4>${X.tableTitle}<small>${fill(X.tableSub, { a: lv[0], b: lv[lv.length - 1] })}</small></h4><div class="sc"><table><thead><tr>${X.cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div></div></div>`; }
  function openBook() { const m = cur && model(cur); if (!m || typeof BeastBook === 'undefined') return false; BeastBook.showSheet(bookHtml(m), C.BOOK.KIND); return true; }
  const pickerOpen = () => typeof BeastBook !== 'undefined' && BeastBook.sheet === 'pvfeed';

  // ---- open / refresh / close
  function css() { if (typeof document === 'undefined' || document.getElementById('pvCss')) return; const s = document.createElement('style'); s.id = 'pvCss'; s.textContent = C.CSS; document.head.appendChild(s); }
  const isOpen = () => !!cur && typeof ui !== 'undefined' && ui.modal === C.MODAL;
  function open(ref) { if (!has() || typeof openModal !== 'function') return false; const m = model(ref); if (!m) return false; css(); if (typeof BeastBook !== 'undefined') BeastBook.close(); cur = ref; selStat = C.STATS.first;
    openModal(viewHtml(m), C.MODAL); if (m.mole && typeof Mole !== 'undefined' && Mole.preview) Mole.preview(document.querySelector('#modalBody #molePrev')); else if (typeof Mole !== 'undefined' && Mole.stopPreview) Mole.stopPreview();
    clearInterval(timer); timer = setInterval(refresh, C.REFRESH_MS); return true; }
  function refresh() { if (!isOpen()) { if (timer) { clearInterval(timer); timer = null; } return false; } const m = model(cur), root = document.querySelector('#modalBody .petv'); if (!m || !root) return false;
    for (const k of Object.keys(SEC)) { const el = root.querySelector(`[data-pv-sec="${k}"]`), h = secHtml(k, m); if (el && el._pv !== h) { el._pv = h; el.innerHTML = h; } }
    const tag = root.querySelector('[data-pv-sec="cat"]'); if (tag) { tag.textContent = X[m.cat]; tag.classList.toggle('good', m.cat === 'pet'); }
    if (pickerOpen()) { const lst = document.querySelector('#bkSheet [data-pv-sec="rows"]'), h = rowsHtml(m); if (!m.foods.length) BeastBook.close(); else if (lst && lst._pv !== h) { lst._pv = h; lst.innerHTML = h; } }
    return true; }
  function close() { if (typeof BeastBook !== 'undefined') BeastBook.close(); clearInterval(timer); timer = null; if (typeof Mole !== 'undefined' && Mole.stopPreview) Mole.stopPreview(); const was = isOpen(); cur = null; if (was && typeof closeModal === 'function') closeModal(); }

  // ---- feeding: one cooked item per tap, only while she is next to him
  function feed(ref, id) { const q = rowOf(ref); if (!q) return { ok: false, why: 'none' }; if (!near(ref)) { say(X.toast.far); return { ok: false, why: 'far' }; }
    const r = typeof FishFood !== 'undefined' ? FishFood.feed(ref.kind === 'mole' ? q : q.uid, { id, n: 1 }) : { ok: false, why: 'none' };
    if (!r.ok) say(X.toast[r.why === 'max' ? 'max' : r.why === 'cap' ? 'cap' : 'none']); else if (typeof save === 'function') save(); refresh(); return r; }
  function openPicker() { const m = cur && model(cur); if (!m) return false; if (!m.near) { say(X.toast.far); return false; } if (!m.foods.length) { say(X.toast.none); return false; }
    BeastBook.showSheet(pickerHtml(m), 'pvfeed'); return true; }
  if (typeof document !== 'undefined') document.addEventListener('click', (e) => { const t = e.target.closest('[data-pv]'); if (!t || t.disabled || !cur) return; const a = t.dataset.pv;
    if (a === 'close') return close(); if (a === 'book') return void openBook(); if (a === 'stat') { selStat = t.dataset.k; return void refresh(); } if (a === 'mview') { if (typeof MoleSmith !== 'undefined' && MoleSmith.view()) close(); return; } if (a === 'feed') return void openPicker(); if (a === 'eat') return void feed(cur, t.dataset.id); });
  const petRow = (id) => (id === C.MOLE.id ? moleRow() : null);
  return { CFG: C, petRow, open, openBook, bookHtml, close, model, near, feed, foods, refresh, isOpen, moleRow, setDist: (fn) => { distFn = typeof fn === 'function' ? fn : null; } };
})();

/* ---------- ALCHEMY BOOK (Art's Alchemy Book v1/v2, approved by Dominic 7 Dec 2026): the HUD book button beside the backpack, the Book sheet (lantern card with the idle refill from
   the real ports, Recipes tab, Circles tab) and the active-circle chips. Numbers come from Alchemy / AlchemyUpkeep; words and layout from ALCHEMY_BOOK_CFG / ALCHEMY_BOOK_CSS.
   Placing a circle (ghost -> Cast) is AlchemySummon. API: open(o), close(), isOpen(), render(), hud(show), sel(role), nums(), and a few helpers the summon bar shares. */
const AlchemyBook = (() => {
  const B = ALCHEMY_BOOK_CFG, T = B.TEXT, C = ALCHEMY_CFG, A = C.ART, TN = C.TIER_NAMES, U = AlchemyUpkeep, UC = ALCHEMY_UPKEEP_CFG;
  const M = { on: false, tab: 'recipes', filter: null, open: null, cast: {}, sel: {}, tapped: null, hudOn: false, sig: '' };
  const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o[k] != null ? o[k] : m));
  const ui = (k) => A.UI.replace('{id}', k), btn = (k, s) => A.BTN.replace('{k}', k).replace('{s}', s), cic = (k) => A.CIRCLE_ICON.replace('{k}', k), book = (s) => B.ART.BOOK.replace('{s}', s);
  const f1 = (n) => (Math.abs(n) >= 100 ? Math.round(n) : Math.round(n * 10) / 10).toFixed(Math.abs(n) >= 100 ? 0 : 1);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const REC = () => Alchemy.REC, L = () => Alchemy.level(), all = () => (typeof ALCHEMY_RECIPES !== 'undefined' ? ALCHEMY_RECIPES : []);
  const durT = (m) => (m >= 1 ? (Math.round(m * 10) / 10) + ' min' : Math.round(m * 60) + ' s');
  const qName = (q) => C.TEXT.QUALITY[q || 0];
  function css() { if (document.getElementById('abCss')) return; const s = document.createElement('style'); s.id = 'abCss'; s.textContent = ALCHEMY_BOOK_CSS; document.head.appendChild(s); }
  const stop = (e) => e.stopPropagation();
  const guard = (el) => { for (const e of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'wheel']) el.addEventListener(e, stop, { passive: true }); };

  // ---- numbers: the lantern now, and after a hypothetical cast (the placement bar)
  function nums(add) { const lv = L(), P = Alchemy.ports(), cs = Alchemy.circles().filter((q) => !add || q.role !== add.role).map((q) => ({ drain: Alchemy.drainOf(q) })); if (add && add.drain != null) cs.push({ drain: add.drain });
    const refill = U.refill(lv, P), net = U.net(lv, P, cs); return { lv, P, refill, net, drain: refill - net, n: cs.length, lum: Alchemy.lum(), cap: Alchemy.cap() }; }
  function portRate(p) { const R = UC.REFILL, w = R.ACT_W && R.ACT_W[p.kind] != null ? R.ACT_W[p.kind] : 1; return R.PORT_U[p.port] * w * U.potency(L()); }
  const slotOpen = (id) => (typeof IdleSlots !== 'undefined' ? IdleSlots.open(id) : id === 'c'), slotNeed = (id) => (typeof IdleSlots !== 'undefined' ? IdleSlots.need(id) : UC.REFILL.PORT_UNLOCK_LV[id]);
  const paused = (id) => { try { const j = typeof IdleCombat !== 'undefined' && IdleCombat.slotJob ? IdleCombat.slotJob(id) : null; return !!(j && j.state === 'paused'); } catch (e) { return false; } };
  function lantern() { const k = nums(), f = Math.max(0, Math.min(1, k.lum / Math.max(1, k.cap))), nt = k.net, PN = B.PORT_NAMES, ids = ['c'].concat(B.RING), run = {}; k.P.forEach((p) => (run[p.port] = p));
    const open = ids.filter(slotOpen), locked = ids.filter((id) => !slotOpen(id)), fm = Alchemy.fmtT;
    const nsub = nt < -1e-9 ? fill(T.EMPTIES, { t: fm(k.lum / -nt) }) : k.lum >= k.cap - 0.5 ? T.FULL : fill(T.FILLS, { t: fm((k.cap - k.lum) / Math.max(1e-6, nt)) });
    const chips = k.P.map((p) => `<span class="pc"><i>${PN[p.port]}</i><div><u>${B.KIND[p.kind] || p.kind}</u><b>${fill(T.PER_MIN, { v: f1(portRate(p)) })}</b></div></span>`).join('')
      + open.filter((id) => !run[id] && paused(id)).map((id) => `<span class="pc off"><i>${PN[id]}</i><div><u>${T.RESTING}</u><b>${T.PAUSED}</b></div></span>`).join('')
      + open.filter((id) => !run[id] && !paused(id)).map((id) => `<span class="pc off"><i>${PN[id]}</i><div><u>${T.NO_TASK}</u><b>${T.ZERO}</b></div></span>`).join('')
      + (locked.length ? `<span class="pc lkd"><div><u>${fill(T.MORE, { n: locked.length, lv: locked.map(slotNeed).join(' / ') })}</u></div></span>` : '');
    return `<div class="lc"><div class="lc1"><img src="${ui(f < 0.98 ? 'ui_lantern_partial' : 'ui_lantern_full')}" alt=""><div class="bar"><i style="width:${(f * 100).toFixed(1)}%"></i><b>${Math.floor(k.lum)} / ${k.cap}</b></div></div>
      <div class="lc2"><div class="st rf"><small><img src="${ui('ui_glyph_refill')}" alt="">${T.REFILL}</small><b>+${f1(k.refill)}<em>/min</em></b><span>${fill(T.RUNNING, { a: k.P.length, b: open.length })}</span></div>
      <div class="st dr"><small><img src="${ui('ui_glyph_drain')}" alt="">${T.DRAIN}</small><b>${k.n ? '\u2212' + f1(k.drain) : '0'}<em>/min</em></b><span>${k.n ? (k.n > 1 ? fill(T.MANY, { n: k.n }) : T.ONE) : T.NO_CIRCLE}</span></div>
      <div class="st nt"><small>${T.NET}</small><b class="${nt >= 0 ? 'pos' : 'neg'}">${nt >= 0 ? '+' : '\u2212'}${f1(Math.abs(nt))}<em>/min</em></b><span>${nsub}</span></div></div>
      <div class="lc3">${chips}</div></div>`; }

  // ---- lumen_labels_v1: option A, the stacked flow (Dominic picked A)
  const sgn = (v) => (v >= 0 ? '+' : '\u2212') + f1(Math.abs(v));
  const tsub = (k, nt) => (nt < -1e-9 ? fill(T.EMPTIES, { t: Alchemy.fmtT(k.lum / -nt) }) : k.lum >= k.cap - 0.5 ? T.FULL : fill(T.FILLS, { t: Alchemy.fmtT((k.cap - k.lum) / Math.max(1e-6, nt)) }));
  function portChips() { const k = nums(), PN = B.PORT_NAMES, ids = ['c'].concat(B.RING), run = {}; k.P.forEach((p) => (run[p.port] = p));
    const open = ids.filter(slotOpen), locked = ids.filter((id) => !slotOpen(id));
    return { open, html: k.P.map((p) => `<span class="pc"><i>${PN[p.port]}</i><div><u>${B.KIND_SHORT[p.kind] || B.KIND[p.kind] || p.kind}</u><b>${fill(T.PER_MIN, { v: f1(portRate(p)) })}</b></div></span>`).join('')
      + open.filter((id) => !run[id] && paused(id)).map((id) => `<span class="pc off"><i>${PN[id]}</i><div><u>${T.RESTING}</u><b>${T.PAUSED}</b></div></span>`).join('')
      + open.filter((id) => !run[id] && !paused(id)).map((id) => `<span class="pc off"><i>${PN[id]}</i><div><u>${T.NO_TASK}</u><b>${T.ZERO}</b></div></span>`).join('')
      + (locked.length ? `<span class="pc lkd"><div><u>${fill(T.MORE, { n: locked.length, lv: locked.map(slotNeed).join(' / ') })}</u></div></span>` : '') }; }
  function lanternV() { const k = nums(), f = Math.max(0, Math.min(1, k.lum / Math.max(1, k.cap))), nt = k.net, pc = portChips(), nsub = tsub(k, nt);
    const meter = `<div class="lc1"><img src="${ui(f < 0.98 ? 'ui_lantern_partial' : 'ui_lantern_full')}" alt=""><div class="lm"><div class="lname"><span>${T.LUMEN_NAME}</span></div>
      <div class="bar"><i style="width:${(f * 100).toFixed(1)}%"></i><b>${Math.floor(k.lum)} / ${k.cap}</b></div></div></div>`;
    const dval = k.n ? '\u2212' + f1(k.drain) : '0', dsub = k.n ? (k.n > 1 ? fill(T.USED_MANY, { n: k.n }) : T.USED_ONE) : T.USED_NONE, rsub = fill(T.RUNNING, { a: k.P.length, b: pc.open.length });
    const up = nt > 1e-9, dn = nt < -1e-9, tri = up ? '\u25B2' : dn ? '\u25BC' : '';
    const net = `<div class="nw ${dn ? 'n' : 'p'}"><small>${tri ? `<em class="tri ${up ? 'u' : 'd'}">${tri}</em>` : ''}${T.NET}</small><b class="${up ? 'pos' : dn ? 'neg' : ''}">${sgn(nt)}<em>/min</em></b><span>${nsub}</span></div>`;
    const gain = `<div class="gw"><div class="gh"><img src="${ui('ui_glyph_refill')}" alt=""><small>${T.GAIN}</small><b class="gt">+${f1(k.refill)}<em>/min</em></b><span>${fill(T.RUNNING_A, { a: k.P.length, b: pc.open.length })}</span></div><div class="lc3">${pc.html}</div></div>`;
    const used = `<div class="uw"><img src="${ui('ui_glyph_drain')}" alt=""><div class="ul"><small>${T.USED}</small><span>${dsub}</span></div><b>${dval}<em>/min</em></b></div>`;
    return `<div class="lc lvA">${meter}<div class="flow">${gain}${used}${net}</div></div>`; }

  // ---- ingredients (real counts)
  function img(k) { if (k.indexOf('alc:') === 0) { const p = Alchemy.parse(k); return p ? `<img src="${Alchemy.iconSrc(p.r.id)}" alt="">` : ''; }
    if (k.indexOf('drop:') === 0) return `<img src="${Alchemy.iconSrc(k)}" alt="">`;
    if (k.indexOf('fish:*') === 0) return typeof FISHING_UI !== 'undefined' ? `<img src="${FISHING_UI.G_FISH}" alt="">` : '';
    if (k.indexOf('fish:') === 0) return typeof FISHING_UI !== 'undefined' ? `<img src="${FISHING_UI.FISH.replace('{id}', k.slice(5))}" alt="">` : '';
    if (k.indexOf('food:') === 0) return typeof FishFood !== 'undefined' ? `<img src="${FishFood.iconOf(+String(k.slice(5)).replace(/^lv/, '').split('_')[0])}" alt="">` : '';
    return `<img src="assets/ui/items/${k.replace(/:/g, '__')}.png" alt="">`; }
  function inName(k) { if (k.indexOf('fish:*') === 0) return T.ANY_FISH; if (k.indexOf('fish:') === 0) return typeof FishFood !== 'undefined' && FishFood.SP[k.slice(5)] ? FishFood.SP[k.slice(5)].name : k.slice(5);
    if (k.indexOf('food:') === 0) return typeof FishFood !== 'undefined' ? FishFood.tierName(+k.slice(5)) : k; if (k.indexOf('alc:') === 0) { const p = Alchemy.parse(k); return p ? p.r.n : k; }
    if (k.indexOf('drop:') === 0) { const d = Alchemy.drop(k.slice(5)); return d ? d.name : k; } const it = typeof Craft !== 'undefined' && Craft.ITEMS[k]; return it ? it.name : k; }

  // ---- recipes tab
  const lockSvg = '<svg viewBox="0 0 10 10"><rect x="1.5" y="4.5" width="7" height="5" rx="1" fill="#fff"/><path d="M3 4.5V3a2 2 0 014 0v1.5" fill="none" stroke="#fff" stroke-width="1.3"/></svg>';
  const hasOpts = (r) => r.r === 'craft' || r.r === 'fire' || r.r === 'coat';
  function opts(r) { const role = r.r, lv = L(); return Alchemy.castRanks(role, r, lv).map((c) => { const mul = U.burnMul(role, r.l, lv, null, c), dr = U.drain(role, r.l, lv, null, c), qs = role === 'craft' || role === 'fire' ? U.qualitySteps(r.l, lv, c) : 0, base = (r.e && r.e.min) || 0;
    return { c, dr, off: Math.round((1 - mul) * 1000) / 10, qs, dur: base ? U.durationMin(base, r.l, lv, c) : 0, matched: U.isMatched(role, r.l, lv, null, c) }; }); }
  const castOf = (r, o) => { const want = M.cast[r.id]; return o.find((x) => x.c === want) || o[0]; };
  function recRow(r) { const lk = r.l > L(), o = !lk && hasOpts(r) ? opts(r) : null, sel = M.open === r.id;
    const best = o && o.length ? o[o.length - 1] : null, ins = lk ? '' : r.in.map(([k, n]) => { const h = Alchemy.haveOf(k), ok = h >= n || (k.indexOf('fish:*') === 0 && h > 0), mk = r.interim && r.interim.indexOf(k) >= 0 ? '<sup>\u2020</sup>' : /^(drop|fish):/.test(k) && k.indexOf('*') < 0 ? '<sup class="in">\u25C6</sup>' : '';
      return `<span class="${ok ? '' : 'no'}">${img(k)}${esc(inName(k))} ${ok ? '' : h + '/'}${n}${mk}</span>`; }).join('');
    const qn = best ? (best.qs ? qName(best.qs) : r.e && r.e.min ? qName(0) : '') : '';
    const sr = r.l >= 90 ? 1 : 0, res = lk ? '' : best ? `<div class="rs2">${qn ? `<b class="${best.qs === 2 ? 'm' : best.qs === 1 ? 'f' : ''}">${qn}</b>` : ''}<small>${best.dur ? durT(best.dur) + ' \u00b7 ' : ''}${TN[best.c]}</small><img class="tc" src="${cic(A.TIER_TEX[best.c])}" alt=""></div>`
      : r.r === 'super' ? `<div class="rs2"><small>${T.SUPER[sr]}</small><img class="tc" src="${cic(A.TIER_TEX[3 + sr])}" alt=""></div>` : r.r === 'teleport' ? `<div class="rs2"><small>${T.NO_DRAIN}</small><img class="tc" src="${cic('type_teleport')}" alt=""></div>` : '';
    let h = `<div class="rw${sel ? ' sel' : ''}${lk ? ' lk' : ''}" data-r="${r.id}"><div class="tile"><img src="${Alchemy.iconSrc(r.id)}" alt="">${best && best.qs ? Alchemy.badgeHTML(best.qs) : ''}</div><div class="mid"><div class="nm">${esc(r.n)}${r.out > 1 ? ` <span class="lvp" style="background:#2c7f74">\u00d7${r.out}</span>` : ''}<span class="lvp${lk ? ' lk' : ''}">${lk ? lockSvg : ''}Lv ${r.l}</span></div><div class="fx">${lk ? fill(T.UNLOCKS, { n: r.l }) : esc((r.fx || '').slice(0, B.FX_MAX))}</div>${lk ? '' : `<div class="ins">${ins || `<span>${T.OPEN_GROUND}</span>`}</div>`}</div>${res}</div>`;
    if (sel && o && o.length) { const cur = castOf(r, o); h += `<div class="opt"><div class="oh">${T.WHICH}<small>${T.WHICH_SUB}</small></div>${o.map((x) => `<div class="o${x === cur ? ' on' : ''}" data-o="${x.c}"><img src="${cic(A.TIER_TEX[x.c])}" alt=""><div class="t">${fill(T.CIRCLE, { t: TN[x.c] })}${x.matched ? T.MATCHES : ''}<small>${qName(x.qs)} \u00b7 ${durT(x.dur)}</small></div><div class="d">\u2212${f1(x.dr)}/min${x.off > 0 ? `<s>${fill(T.BURN, { p: x.off })}</s>` : x.qs ? `<s class="f">${T.LONGER[x.qs]}</s>` : ''}</div></div>`).join('')}<div class="cta" data-a="choose"><img src="${ui(A.SIGIL[r.r] || 'ui_sigil_craft')}" alt="">${T.CHOOSE}</div></div>`; }
    return h; }
  function famRows(f) { const lv = L(), rs = all().filter((r) => r.r === f.role && f.s.indexOf(r.s) >= 0).slice().sort((a, b) => a.l - b.l || all().indexOf(a) - all().indexOf(b));
    const known = rs.filter((r) => r.l <= lv), next = rs.find((r) => r.l > lv); return { known, list: next ? known.concat([next]) : known }; }
  function recipesPage() { const sig = (r) => `<img src="${ui(A.SIGIL[r])}" alt="">`;
    return `<div class="fl">${B.FILTERS.map((c) => `<span class="fc${M.filter === c[1] ? ' on' : ''}" data-f="${c[1] || ''}">${c[1] ? `<img src="${ui(A.SIGIL[c[1]])}" alt="">` : ''}${c[0]}</span>`).join('')}</div><div class="lg">${T.LEGEND.map((x) => `<span>${x}</span>`).join('')}</div>`
      + B.FAM.filter((f) => !M.filter || f.f === M.filter).map((f) => { const k = famRows(f); return `<div class="sec">${sig(f.role)}<h3>${f.h}<small>${f.sub}</small></h3><span class="ct">${fill(T.KNOWN, { n: k.known.length })}</span></div>${k.list.map(recRow).join('')}`; }).join(''); }

  // ---- the recipe each circle is cast for (tapped in Recipes; default: the role's newest known)
  function sel(role) { const lv = L(), R = REC(); let id = M.sel[role]; if (id && R[id] && R[id].l <= lv) return R[id]; const q = Alchemy.circle(role); if (q && q.rid && R[q.rid]) return R[q.rid];
    const rs = all().filter((r) => r.r === role && r.l <= lv && (role !== 'super' || r.l < 90)); return rs.length ? rs[rs.length - 1] : all().filter((r) => r.r === role).sort((a, b) => a.l - b.l)[0] || null; }
  const superFor = (rank) => { const r = sel('super'); if (!r) return null; const base = r.id.replace(/_ii$/, ''), R = REC(); return R[rank ? base + '_ii' : base] || r; };

  // ---- circles tab
  function card(role, c, r) { const lv = L(), q = Alchemy.circle(role), on = !!(q && q.cast === c), mul = U.burnMul(role, r.l, lv, null, c), dr = U.drain(role, r.l, lv, null, c), off = Math.round((1 - mul) * 1000) / 10, qs = role === 'craft' || role === 'fire' ? U.qualitySteps(r.l, lv, c) : 0, ok = r.l <= lv && Alchemy.castRanks(role, r, lv).includes(c);
    const tag = off > 0 ? `<span class="tg">${fill(T.MATCHED, { p: off })}</span>` : qs ? `<span class="tg g">${qName(qs)}</span>` : `<span class="tg n">${qName(0)}</span>`;
    return `<div class="cc${on ? ' on' : ''}${ok ? '' : ' lk'}">${on ? `<span class="ac">${T.ACTIVE}</span>` : ''}<img class="ci" src="${cic(A.TIER_TEX[c])}" alt=""><div class="tn">${TN[c]}</div><div class="dn">\u2212${f1(dr)}/min</div>${tag}${on ? `<div class="dis2" data-a="dismiss" data-role="${role}"><img src="${btn('dismiss', 'idle')}" alt="">${T.DISMISS}</div>` : `<button class="pick${ok ? '' : ' dis'}"${ok ? ` data-a="pick" data-role="${role}" data-c="${c}"` : ''}>${ok ? T.PICK : T.TOO_LOW}</button>`}</div>`; }
  const forRow = (r) => (r ? `<div class="sub">${fill(T.FOR, { n: esc(r.n), l: r.l })}</div>` : '');
  const minLv = (role) => Math.min(...all().filter((r) => r.r === role).map((r) => r.l));
  const sig = (r) => `<img src="${ui(A.SIGIL[r])}" alt="">`, spacer = '<div class="cc" style="visibility:hidden"></div>';
  function circlesPage() { const lv = L(), R = REC(), tp = (M.tapped && R[M.tapped]) || sel('craft'), rc = sel('coat'), rf = sel('fire');
    let h = '';
    if (tp) { const lo = tp.r === 'super' ? A.TIER_TEX.length - 2 + (tp.l >= 90 ? 1 : 0) : Alchemy.castRanks(tp.r, tp, lv)[0]; h += `<div class="cfor"><div class="tile"><img src="${Alchemy.iconSrc(tp.id)}" alt=""></div><div class="t">${fill(T.TAPPED, { n: esc(tp.n) })}<small>${tp.r === 'teleport' ? 'Lv ' + tp.l : fill(T.NEEDS, { l: tp.l, t: TN[lo != null ? lo : 0] })}</small></div><span class="ch" data-a="change">${T.CHANGE}</span></div>`; }
    const cr = sel('craft');
    h += `<div class="sec" data-s="craft">${sig('craft')}<h3>${B.CIRCLES.craft.h}<small>${B.CIRCLES.craft.sub}</small></h3><span class="ct">${T.ONE_AT}</span></div>${forRow(cr)}<div class="cards">${cr ? [0, 1, 2].map((c) => card('craft', c, cr)).join('') : ''}</div>`;
    for (const role of ['coat', 'fire']) { const r = role === 'coat' ? rc : rf; h += `<div class="sec" data-s="${role}">${sig(role)}<h3>${B.CIRCLES[role].h}<small>${B.CIRCLES[role].sub}</small></h3><span class="ct">${fill(T.OPENS, { n: minLv(role) })}</span></div>${forRow(r)}<div class="cards">${r ? [1, 2].map((c) => card(role, c, r)).join('') : ''}${spacer}</div>`; }
    const pc = Math.round(U.teleportCost('place', lv)), rcl = Math.round(U.teleportCost('recall', lv)), slots = UC.TELEPORT.SLOTS, have = Alchemy.anchors(), nS = Alchemy.anchorSlots(lv);
    const anch = slots.map(([alv], i) => { const s = i + 1, a = have.find((x) => x.slot === s), lk = s > nS;
      return `<div class="cc${lk ? ' lk' : ''}">${a ? `<span class="ac" style="background:#12302f">${T.PLACED}</span>` : ''}<img class="ci" src="${cic('type_teleport')}" alt=""><div class="tn">${fill(T.ANCHOR, { n: s })}</div><div class="dn free">${T.NO_DRAIN}</div><span class="tg n"${a && !lk ? ` data-a="recall" data-slot="${s}"` : ''}>${a ? fill(T.RECALL_C, { n: rcl }) : fill(T.PLACE_C, { n: pc })}</span>${lk ? `<div class="lkb"><b>${fill(T.ALC_LV, { n: alv })}</b></div>` : `<button class="pick" data-a="anchor" data-slot="${s}">${a ? T.MOVE : T.PLACE}</button>`}</div>`; }).join('');
    const sq = Alchemy.circle('super'), sp = (rk) => { const r = superFor(rk), need = all().filter((x) => x.r === 'super' && (rk ? x.l >= 90 : x.l < 90)).reduce((m, x) => Math.min(m, x.l), 999), lk = lv < need || !r, on = !!(sq && sq.rank === rk), rr = r || {}, d = U.circle('super', lv, lv, rk, 3 + rk).drain, m = Math.round(Alchemy.superR(rk, lv));
      return `<div class="cc${on ? ' on' : ''}${lk ? ' lk' : ''}">${on ? `<span class="ac">${T.ACTIVE}</span>` : ''}<img class="ci" src="${cic(A.TIER_TEX[3 + rk])}" alt=""><div class="tn">${T.SUPER[rk]}</div><div class="dn">\u2212${f1(lk ? U.circle('super', need, need, rk, 3 + rk).drain : d)}/min</div><span class="tg g">${fill(T.AREA, { m })}</span>${lk ? `<div class="lkb"><b>${fill(T.ALC_LV, { n: need })}</b></div>` : on ? `<div class="dis2" data-a="dismiss" data-role="super"><img src="${btn('dismiss', 'idle')}" alt="">${T.DISMISS}</div>` : `<button class="pick" data-a="pick" data-role="super" data-rid="${rr.id}">${T.PICK}</button>`}</div>`; };
    h += `<div class="sec" data-s="teleport">${sig('teleport')}<h3>${B.CIRCLES.teleport.h}<small>${B.CIRCLES.teleport.sub}</small></h3><span class="ct">${fill(T.SLOTS, { n: slots.length })}</span></div><div class="note">${fill(T.ANCHOR_NOTE, { n: rcl })}</div><div class="cards">${anch}</div>`;
    h += `<div class="sec" data-s="super">${sig('super')}<h3>${B.CIRCLES.super.h}<small>${B.CIRCLES.super.sub}</small></h3><span class="ct">${T.ONE_AT}</span></div><div class="note w">${T.SUPER_NOTE}</div><div class="cards">${sp(0)}${sp(1)}${spacer}</div>`;
    return h; }

  // ---- the sheet
  let root = null;
  function el() { if (!root) { root = document.createElement('div'); root.id = 'abk'; guard(root); root.addEventListener('click', onClick); document.body.appendChild(root); } return root; }
  function shell() { const lv = L(), act = Alchemy.circles().length, cs = A.TIER_TEX[0];
    return `<div class="dim" data-a="close"></div><div class="sh"><div class="lea"><span class="riv" style="left:5px;top:5px"></span><span class="riv" style="right:5px;top:5px"></span><span class="riv" style="left:5px;bottom:5px"></span><span class="riv" style="right:5px;bottom:5px"></span>
      <div class="hd"><img class="bk" src="${book('idle')}" alt=""><h2>${T.TITLE}</h2><span class="lv">${fill(T.LV, { n: lv })}</span><button class="x" aria-label="${T.CLOSE}" data-a="close"></button></div><div id="abLc">${lanternV()}</div>
      <div class="tabs"><div class="tb${M.tab === 'recipes' ? ' on' : ''}" data-t="recipes"><img src="${Alchemy.iconSrc('attack_potion_i')}" alt="">${T.TAB_REC}<small>${all().filter((r) => r.l <= lv).length}/${B.TOTAL}</small></div><div class="tb${M.tab === 'circles' ? ' on' : ''}" data-t="circles"><img src="${cic(cs)}" alt="">${T.TAB_CIR}<small>${act ? fill(T.ACTIVE_N, { n: act }) : T.NONE_ACTIVE}</small></div></div>
      <div class="pg"><span class="cap a"></span><span class="cap b"></span><span class="cap c"></span><span class="cap d"></span><div class="sc" id="abSc"><div class="in" id="abIn">${M.tab === 'recipes' ? recipesPage() : circlesPage()}</div></div></div></div></div>`; }
  function render(keep) { if (!M.on) return; const r = el(), sc = document.getElementById('abSc'), top = keep !== false && sc ? sc.scrollTop : 0; r.innerHTML = shell(); const n = document.getElementById('abSc'); if (n) n.scrollTop = top; }
  function lanternOnly() { const n = document.getElementById('abLc'); if (n) n.innerHTML = lanternV(); }
  function scrollTo(role) { const sc = document.getElementById('abSc'), t = sc && sc.querySelector(`.sec[data-s="${role}"]`); if (sc && role === 'craft') { sc.scrollTop = 0; return; } /* the craft section sits under "Tapped in Recipes" */ if (t) sc.scrollTop = t.getBoundingClientRect().top - document.getElementById('abIn').getBoundingClientRect().top - 6; }
  function open(o) { css(); o = o || {}; if (o.tab) M.tab = o.tab; M.on = true; el().classList.add('on'); render(false); if (o.scrollTo) scrollTo(o.scrollTo); hudSync(); return true; }
  function close() { M.on = false; if (root) { root.classList.remove('on'); root.innerHTML = ''; } hudSync(); }
  const isOpen = () => M.on;
  function onClick(e) { e.stopPropagation(); const t = e.target, R = REC(), get = (s) => t.closest(s);
    let n = get('[data-a]'); if (n) { const a = n.dataset.a, role = n.dataset.role;
      if (a === 'close') return close();
      if (a === 'change') { M.tab = 'recipes'; return render(false); }
      if (a === 'choose') { const r = R[M.open]; if (!r) return; M.sel[r.r] = r.id; M.tapped = r.id; const q = Alchemy.circle(r.r); if (q && Alchemy.castRanks(r.r, r).includes(q.cast)) Alchemy.select(r.id); M.tab = 'circles'; render(false); return scrollTo(r.r); }
      if (a === 'dismiss') { Alchemy.dismiss(role); return render(); }
      if (a === 'pick') { const rid = n.dataset.rid || (sel(role) || {}).id; if (!rid) return; close(); return AlchemySummon.start({ role, rid, cast: n.dataset.c != null ? +n.dataset.c : undefined }); }
      if (a === 'anchor') { close(); return AlchemySummon.start({ role: 'teleport', slot: +n.dataset.slot }); }
      if (a === 'recall') { const r = Alchemy.recall(+n.dataset.slot); if (r && r.ok) close(); else render(); return; }
      return; }
    n = get('[data-t]'); if (n) { M.tab = n.dataset.t; return render(false); }
    n = get('[data-f]'); if (n) { M.filter = n.dataset.f || null; return render(false); }
    n = get('[data-o]'); if (n && M.open) { M.cast[M.open] = +n.dataset.o; return render(); }
    n = get('.rw[data-r]'); if (n && !n.classList.contains('lk')) { const r = R[n.dataset.r]; if (!r) return; M.tapped = r.id;
      if (hasOpts(r)) { M.open = M.open === r.id ? null : r.id; return render(); }
      M.sel[r.r] = r.id; M.tab = 'circles'; render(false); return scrollTo(r.r); } }
  const castPref = (rid) => M.cast[rid];

  // ---- HUD: the book button left of the backpack (refill pill + lantern bar) and a chip per active circle
  let hb = null, hc = null;
  function hudRoot() { const bag = document.getElementById('exBagBtn'); return (bag && bag.parentNode) || document.getElementById('cityWrap') || document.body; }
  function hudSync() { const show = M.hudOn && !M.on; if (hb) hb.classList.toggle('on', show); if (hc) hc.classList.toggle('on', show && Alchemy.circles().length > 0); }
  // lumen_labels_v1: the far right end of the right-hand HUD column (Dominic t1239u): same right edge as the column's buttons, one 64 px step above the topmost one shown (Dev's placement)
  // book_btn_steady: hud() calls this local place() directly, which the HudColumn wrapper on the exported AlchemyBook.place never sees, so the top written here
  // (measured from #cityWrap, which is static and starts below the header) alternated with HudColumn's bottom slot: the Book button jumped 53 px up and down.
  // HudColumn owns the book button's slot, so hand over to it when it is loaded.
  function place() { if (typeof HudColumn !== 'undefined' && HudColumn.sync) { HudColumn.sync(); return; } if (!hb || !hb.parentNode) return; const par = hb.parentNode, pr = par.getBoundingClientRect(); let top = null, right = null;
    for (const id of B.HUD.COLUMN) { const e = document.getElementById(id); if (!e || !par.contains(e) || getComputedStyle(e).display === 'none' || !e.getBoundingClientRect().width) continue; const r = e.getBoundingClientRect(); if (top == null || r.top < top) { top = r.top; right = r.right; } }
    if (top == null) return; const l = (right - pr.left - hb.offsetWidth) + 'px', t = (top - pr.top - B.HUD.STEP_PX) + 'px'; if (hb.style.left !== l) hb.style.left = l; if (hb.style.top !== t) hb.style.top = t; hb.style.right = 'auto'; }
  function hud(show) { css(); M.hudOn = !!show; if (!show) { hudSync(); return; }
    const par = hudRoot(), bag = document.getElementById('exBagBtn');
    if (!hb) { hb = document.createElement('div'); hb.id = 'abBtn'; guard(hb); hb.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('button')) open(); }); }
    if (!hc) { hc = document.createElement('div'); hc.className = 'abChips'; guard(hc); hc.addEventListener('click', (e) => { e.stopPropagation(); const b = e.target.closest('[data-role]'); if (b) { Alchemy.dismiss(b.dataset.role); hud(true); } }); }
    if (hb.parentNode !== par) par.appendChild(hb); if (hc.parentNode !== par) par.appendChild(hc);
    place();
    const cs = Alchemy.circles(); /* hud_status_v1: the "+x/min" pill and the lantern bar over the book button are removed (the lantern is now in the bottom-left status HUD, src/status_hud.js) */
    if (!hb.dataset.sig) { hb.dataset.sig = '1'; hb.innerHTML = `<button aria-label="${T.TITLE}"></button>`; }
    const s2 = cs.map((q) => q.role + q.cast + q.rank + f1(Alchemy.drainOf(q))).join('|');
    if (hc.dataset.sig !== s2) { hc.dataset.sig = s2; hc.innerHTML = cs.map((q) => { const tex = q.role === 'super' ? A.TIER_TEX[3 + (q.rank || 0)] : A.TIER_TEX[q.cast];
      return `<div class="abChip"><img class="s" src="${ui(A.SIGIL[q.role])}" alt=""><img class="t" src="${cic(tex)}" alt=""><div>${fill(T.CHIP, { role: C.TEXT.ROLE[q.role], tier: q.role === 'super' ? T.SUPER[q.rank || 0] : TN[q.cast] })}<small><b>\u2212${f1(Alchemy.drainOf(q))}/min</b></small></div><button aria-label="${T.DISMISS}" data-role="${q.role}"></button><span class="dl" data-role="${q.role}">${T.DISMISS}</span></div>`; }).join(''); }
    hudSync(); }
  if (typeof window !== 'undefined') window.addEventListener('hd:alchemy', (e) => { const w = e.detail && e.detail.why; if (M.hudOn) hud(true); if (!M.on) return; if (w === 'tick') lanternOnly(); else render(); });
  return { open, close, isOpen, render, hud, place, sel, superFor, nums, castPref, fill, f1, ui, btn, cic, css, guard, get M() { return M; } };
})();

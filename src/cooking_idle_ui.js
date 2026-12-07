/* ---------- IDLE COOKING in the Idle Menu (Art's idle_menu_tasklist_v2 / idle_menu_cooking_v2 / idle_menu_running_v2, approved by Dominic via Art, 6 Dec 2026): the pieces src/idle_menu.js asks for. The logic and the timer are
   src/cooking_idle.js (IdleCook); the Idle Menu only calls these through its Idle Task registry (IDLE_TASKS) and a few one-line hooks, so the menu's own file stays as it was.
   task()      the Idle Task row ('Idle cooking' + the pot glyph, the .med.cook medallion)       glyph(cls)   the pot glyph
   setupHTML() the Idle cooking card: Stringer species rows (tap to queue / unqueue, the order badge), the queue chips, the one approved warning, Start      onAct(a, b)  its clicks (cpick | cgo)  -> true when handled
   runHTML(m, o) the running card's state line + rate chips + queue chips + warning          runBits(m, o) the same for the Idle Task list's running row          awayHTML(L, o) / lastAwayHTML(L, o)  the away card
   Words: COOKING_CFG.IDLE.TEXT (Art's); every number is the live skill value. ---------- */
const IdleCookUI = (() => {
  const C = COOKING_CFG, I = C.IDLE, X = I.TEXT, UI = C.UI, U = { q: [] };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fill = (t, o) => String(t).replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null ? o[k] : m));
  const fmt = (n) => Math.round(n || 0).toLocaleString('en-US');
  const H = () => (typeof CookingPanel !== 'undefined' ? CookingPanel.H : null);
  const fishI = (sp, cls) => H().fish(UI, sp, cls || '');
  const glyph = (cls) => (typeof Skills !== 'undefined' && Skills.iconImg ? Skills.iconImg('cooking', cls || 'g') : `<img class="${cls || 'g'}" src="${I.GLYPH}" alt="" draggable="false">`);
  const task = { id: 'cooking', act: 'clist', mode: I.MODE, med: 'cook', name: () => X.NAME, ready: () => typeof IdleCook !== 'undefined' && typeof Cooking !== 'undefined' && !!H(), ico: () => glyph('') };

  const CSS = `#idleMenu .imRow .med.cook{background:radial-gradient(circle at 50% 42%,#c9a24a,#5a3a14 72%)}
#idleMenu .imSlot .por.cook{object-fit:contain;padding:6px;box-sizing:border-box}
#idleMenu .chip.r{background:#dff5f1;border-color:#4fa99c}#idleMenu .chip.s{background:#fff1c9;border-color:#c9a24a}
#idleMenu .icSub{font:700 11.5px Georgia,serif;color:#5f4a33;margin:-2px 0 6px}
#idleMenu .icRow{position:relative;display:flex;align-items:center;gap:8px;height:36px;padding:0 2px;border-bottom:1px solid rgba(122,90,46,.3);cursor:pointer;box-sizing:border-box}
#idleMenu .icRow .icTile{position:relative;width:34px;height:34px;border-radius:9px;box-sizing:border-box;border:2.2px solid #c19443;box-shadow:0 0 0 1px #2b1a10;background:radial-gradient(circle at 50% 42%,#4a8a7e,#12302f 72%);display:flex;align-items:center;justify-content:center;flex:none}
#idleMenu .icRow .icTile img{width:26px;height:26px;object-fit:contain}
#idleMenu .icRow .icNm{font:14px/1.1 "Bree Serif",Georgia,serif;flex:1;color:#2b1a10;white-space:nowrap}
#idleMenu .icRow .icNm .chip{margin-left:2px;vertical-align:middle}
#idleMenu .icRow .icCnt{font:15px "Bree Serif",Georgia,serif;color:#2b1a10}
#idleMenu .icRow .icX{font:11px/1 system-ui;color:#7a5a2e;padding:0 2px}
#idleMenu .icRow .icNeed{font:700 11px Georgia,serif;color:#a33a2a;padding-right:2px}
#idleMenu .icRow.sel{background:rgba(127,243,232,.22);border-radius:8px}
#idleMenu .icRow.sel .icTile{border-color:#7ff3e8;box-shadow:0 0 0 1.4px #1e4d48}
#idleMenu .icRow.lock{cursor:default}#idleMenu .icRow.lock .icTile{background:radial-gradient(circle at 50% 42%,#4a4a44,#1e1e1c 72%);border-color:#8a7a5a}
#idleMenu .icRow.lock .icTile img{filter:grayscale(1) brightness(.55);opacity:.8}#idleMenu .icRow.lock .icNm{color:#6b5a45}
#idleMenu .icOrd{position:absolute;left:-6px;top:-5px;width:15px;height:15px;border-radius:50%;background:#2c7f74;border:1.3px solid #2b1a10;color:#fff;font:700 9px/12px "Bree Serif",Georgia,serif;text-align:center;z-index:2}
#idleMenu .icQ{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0 2px}
#idleMenu .icQp{display:inline-flex;align-items:center;gap:3px;height:20px;padding:0 6px 0 3px;border-radius:10px;background:#fff8ea;border:.9px solid #b9996a;font:700 10.5px Georgia,serif;color:#2b1a10;box-sizing:border-box}
#idleMenu .icQp img{width:14px;height:14px;object-fit:contain}
#idleMenu .icQp i{display:inline-flex;align-items:center;justify-content:center;width:13px;height:13px;border-radius:50%;background:#2c7f74;color:#fff;font:700 8px/13px "Bree Serif",Georgia,serif;font-style:normal}
#idleMenu .icQp.now{background:#dff5f1;border-color:#2c7f74}
#idleMenu .icWarn{margin:6px 0 0;padding:0 2px;font:700 11.5px/1.35 Georgia,serif;color:#5f4a33;text-align:left}
#idleMenu .icEmpty{padding:18px 10px;text-align:center}#idleMenu .icEmpty .eb{font:17px "Bree Serif",Georgia,serif;color:#2b1a10}#idleMenu .icEmpty .es{font:700 11.5px Georgia,serif;color:#5f4a33;margin-top:4px}
#idleMenu .icStart{margin-top:8px}
`;

  // ---- the setup card's picks (kept in the save: S.cooking.iq, in the order picked) ----
  const species = () => (typeof Cooking !== 'undefined' ? Cooking.species() : []);
  function enter() { const c = Cooking.st(), have = species(); U.q = ((c && c.iq) || []).filter((sp) => have.some((g) => g.sp === sp && g.ok)); }
  function toggle(sp) { const g = species().find((x) => x.sp === sp); const i = U.q.indexOf(sp); if (i >= 0) U.q.splice(i, 1); else if (g && g.ok) U.q.push(sp); else return false; const c = Cooking.st(); if (c) c.iq = U.q.slice(); return true; }
  const names = () => { const o = {}; for (const g of species()) o[g.sp] = g.name; return o; };
  const qchips = (q) => { const nm = names(); return q.length ? `<div class="icQ">` + q.map((sp, i) => `<span class="icQp${i === 0 ? ' now' : ''}"><i>${i + 1}</i>${fishI(sp, 'qi')}${esc(nm[sp] || sp)}</span>`).join('') + `</div>` : ''; };
  const warn = () => `<div class="icWarn">${esc(X.WARN)}</div>`;

  function setupHTML() { const T = C.TEXT, sp = species(), q = U.q.filter((k) => sp.some((g) => g.sp === k));
    const rows = sp.map((g) => { const o = q.indexOf(g.sp) + 1;
      return `<div class="icRow${o ? ' sel' : ''}${g.ok ? '' : ' lock'}" data-act="${g.ok ? 'cpick' : ''}" data-k="${esc(g.sp)}"><div class="icTile">${o ? `<div class="icOrd">${o}</div>` : ''}${fishI(g.sp)}</div>`
        + `<div class="icNm">${esc(g.name)} ${g.rars.map((x) => `<span class="chip ${H().rc(x.r)}">${esc(H().rar(x.r))}</span>`).join('')}</div>`
        + (g.ok ? `<div class="icCnt">&times;${g.n}</div>${o ? '<div class="icX">&#10005;</div>' : ''}` : `<div class="icNeed">${esc(fill(T.COOK_LV, { n: g.need }))}</div>`) + `</div>`; }).join('');
    return `<div class="imTR"><div class="imT">${esc(X.NAME)}</div><button type="button" class="navBtn navBack" data-act="back" aria-label="${esc(X.BACK)}"></button></div>`
      + (sp.length ? `<div class="icSub">${esc(X.SUB)}</div><div class="imList" data-cook-species>${rows}</div>${qchips(q)}`
        : `<div class="icEmpty"><div class="eb">${esc(T.EMPTY)}</div><div class="es">${esc(T.EMPTY_SUB)}</div></div>`)
      + warn() + `<div class="imBtns icStart"><button class="imB teal" data-act="cgo" style="flex:1"${q.length ? '' : ' disabled'}>${esc(X.START)}</button></div>`; }

  // returns false (not ours) | 'redraw' (a pick) | 'view' (open the setup card, picks loaded) | 'close' (started: the menu closes): clist opens the card, cpick toggles a species, cgo starts
  function onAct(a, b) { if (a === 'cpick') { toggle(b.dataset.k); return 'redraw'; }
    if (a === 'clist') { enter(); return 'view'; } if (a === 'cgo') return IdleCook.start(U.q.slice()).ok ? 'close' : 'redraw'; return false; }

  // ---- the running card (the centre panel) and the Idle Task list's running row ----
  const why = (r) => (r && r.why === 'full' ? C.TEXT.FULL : r && r.why === 'level' ? fill(C.TEXT.COOK_LV, { n: (() => { const g = species().filter((x) => !x.ok).sort((a, b) => a.need - b.need)[0]; return g ? g.need : ''; })() }) : '');
  function chips(m, o) { const r = IdleCook.mainRate(m), q = IdleCook.queueOf(m), bad = r && !r.ok ? why(r) : '';
    return `<div class="imChips">` + (r && r.ok ? `<span class="chip rate" data-idle-rate="xp">${o.img}${esc(fill(X.XPH, { n: fmt(r.xpH) }))}</span>` : bad ? `<span class="chip bad">${esc(bad)}</span>` : '') + `<span class="chip">${esc(fill(X.QUEUE, { n: q.length }))}</span></div>` + qchips(q); }
  function runHTML(m, o) { return `<div class="imState" style="color:${o.color}" data-idle-run="cooking">${glyph('')}${esc(fill(X.RUN, { name: X.NAME, fire: m.name, state: o.state }))}</div>` + chips(m, o) + warn(); }
  function runBits(m, o) { return { state: `<div class="imState" style="color:${o.color}">${glyph('')}${esc(o.state)} &middot; ${esc(m.name)}</div>`, chips: chips(m, o) + warn(), change: 'clist', changeLab: o.change }; }

  // ---- the away card ("While you were away"): the fire + time, the food made, Cooking XP, what stopped it ----
  const foodIcon = (id) => { const mm = /^food:lv(\d+)_(\w+)$/.exec(id); return mm ? H().food(UI, +mm[1], mm[2]).replace('class="ckFood"', 'class="fi" style="width:22px;height:22px"') : ''; };
  function awayHTML(L, o) { const e = L.ext || {}, fd = e.food || {}, ks = Object.keys(fd);
    return `<h3>${glyph('')}${esc(o.title)}</h3><div class="imChips"><span class="chip">${esc(L.name)}</span><span class="chip">${esc(o.dur(L.ms))}</span>${L.cappedFrom > L.ms ? `<span class="chip">${esc(o.max)}</span>` : ''}</div>`
      + (e.cooked > 0 ? `<div class="imChips">${ks.map((k) => `<span class="chip">${foodIcon(k)}&times;${fmt(fd[k])}</span>`).join('')}<span class="chip">${o.img}+${fmt(L.xp)} Cooking XP</span></div>` : '')
      + (L.reason ? `<div class="imChips"><span class="chip bad">${esc(why({ why: L.reason }))}</span></div>` : '')
      + `<div class="imOk"><button class="imB">${esc(o.ok)}</button></div>`; }
  function lastAwayHTML(L, o) { const e = L.ext || {}; if (!(e.cooked > 0)) return '';
    return `<div class="imSub">${esc(o.lastAway)}</div><div class="imChips"><span class="chip">${esc(o.dur(L.ms))}</span><span class="chip">${glyph('')}&times;${fmt(e.cooked)}</span><span class="chip">${o.img}+${fmt(L.xp)} Cooking XP</span></div>`; }

  return { CSS, task, glyph, enter, setupHTML, onAct, runHTML, runBits, awayHTML, lastAwayHTML, state: U };
})();

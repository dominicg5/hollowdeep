/* ---------- IDLE SMITHING in the Idle Menu (Art's idle_smithing_row_v1, approved by Dominic 6 Dec 2026): the pieces src/idle_menu.js asks for.
   The loop, the timer and who-smiths live in src/mole_smith.js (MoleSmith). This file draws the Idle Task row under Idle cooking, the You / Mole picker, and the two working rows (You: Working + Change / Stop; Mole: Working · station + View / Stop). The Mole is off the Beast row.
   Words and art: MOLE_SMITH_CFG.TEXT / UI. Short labels only. ---------- */
const IdleSmithUI = (() => {
  const C = MOLE_SMITH_CFG, X = C.TEXT, U = C.UI, I = C;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fill = (t, o) => String(t).replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null ? o[k] : m));
  const MS = () => (typeof MoleSmith !== 'undefined' ? MoleSmith : null);
  const glyph = (cls) => (typeof Skills !== 'undefined' && Skills.iconImg ? Skills.iconImg('smithing', cls || 'g') : `<img class="${cls || 'g'}" src="${U.GLYPH}" alt="" draggable="false">`);
  const task = { id: 'smithing', act: 'slist', mode: I.MODE, med: 'smith', name: () => X.NAME, ready: () => !!MS(), ico: () => glyph('') };

  const CSS = `
#idleMenu .imCard{padding:10px 12px}
#idleMenu .imRow{min-height:47px;padding:3px 2px;gap:8px}
#idleMenu .imBeast{margin-top:2px;min-height:44px}
#idleMenu .imRow .who{display:flex;align-items:center;gap:6px;margin-top:1px;color:#5f4a33;font:12.5px/1.25 Georgia,serif;white-space:nowrap}
#idleMenu .imRow .whoMed{flex:none;width:22px;height:22px;border-radius:50%;overflow:hidden;border:2px solid #c19443;box-shadow:0 0 0 1px #2b1a10;background:#12302f;display:block}
#idleMenu .imRow .whoMed img{width:100%;height:100%;object-fit:cover;object-position:center 20%;display:block}
#idleMenu .imRow[data-task=smithing] .dl,#idleMenu .imRow[data-task=combat] .dl{white-space:normal;overflow:visible;text-overflow:unset}
#idleMenu .imRow[data-task=smithing] .imActs,#idleMenu .imRow[data-task=combat] .imActs{display:flex;gap:6px;flex:none;align-items:center}
#idleMenu .imRow[data-task=smithing] .imActs .imB.row,#idleMenu .imRow[data-task=combat] .imActs .imB.row{padding:0 9px}
#idleMenu .imRow[data-task=smithing] .wk,#idleMenu .imRow[data-task=combat] .wk{white-space:nowrap}
#idleMenu .imRow[data-task=smithing].on,#idleMenu .imRow[data-task=combat].on{align-items:center;min-height:56px}
#idleMenu .imRow[data-task=smithing].on .txt .wk,#idleMenu .imRow[data-task=combat].on .txt .wk{display:inline-block;margin:3px 0 0}
#idleMenu .imRow .med.smith img{width:34px;height:34px;object-fit:contain}
#idleMenu .imSlot .por.smith{object-fit:contain;padding:6px;box-sizing:border-box}
`;

  const whoOf = () => { const m = MS(); return m && m.smither ? m.smither() : I.WHO_DEFAULT; };
  const picked = () => { try { const s = (typeof S !== 'undefined' && S && S.mole) || {}; return I.WHO.indexOf(s[I.PREF]) >= 0; } catch (e) { return false; } }; // a saved You / Mole pick (not the implicit default)
  const labOf = (w) => (w === 'mole' ? X.MOLE : X.YOU);
  const whoSrc = (w) => (w === 'mole' ? U.MOLE : U.YOU);
  const whoMed = (w) => `<span class="whoMed"><img src="${whoSrc(w)}" alt="" draggable="false"></span>`;
  const wkChip = (stn) => `<span class="wk">${esc(stn ? fill(X.WORKING_AT, { n: stn }) : X.WORKING)}</span>`;

  function row() { const m = MS(), run = !!(m && m.running()), w = whoOf(), lab = labOf(w);
    if (run && w === 'her') {
      return `<div class="imRow on" data-task="smithing"><span class="med smith">${glyph('')}</span><div class="txt"><div class="nm">${esc(X.NAME)}</div><div class="dl who">${whoMed('her')}${esc(lab)}${wkChip(null)}</div></div></div>`
        + `<div class="imBtns"><button class="imB" data-act="slist" style="flex:1.4">${esc(X.CHANGE)}</button><button class="imB ghost" data-act="sstop" style="flex:1">${esc(X.STOP)}</button></div>`;
    }
    if (run && w === 'mole') {
      const stn = m.stationName && m.stationName();
      return `<div class="imRow on" data-task="smithing"><span class="med smith">${glyph('')}</span><div class="txt"><div class="nm">${esc(X.NAME)}</div><div class="dl who">${whoMed('mole')}${esc(lab)}</div>${wkChip(stn)}</div>`
        + `<div class="imActs"><button class="imB ghost row" data-act="sview">${esc(X.VIEW)}</button><button class="imB ghost row" data-act="sstop">${esc(X.STOP)}</button></div></div>`;
    }
    const hh = m && m.halted && m.halted(), halt = hh && X.HALT[hh] ? `<div class="dl halt">${esc(X.HALT[hh])}</div>` : '';
    const who = picked() ? `<div class="dl who">${whoMed(w)}${esc(lab)}</div>` : '';
    return `<div class="imRow" data-task="smithing"><span class="med smith">${glyph('')}</span><div class="txt"><div class="nm">${esc(X.NAME)}</div>${who}${halt}</div><button class="imB teal row" data-act="slist">${esc(X.START)}</button></div>`; }

  function pickerHTML() {
    const rowOf = (w, name, src) => `<div class="imRow" data-who="${w}"><span class="med">${src ? `<img src="${src}" alt="" draggable="false">` : ''}</span><div class="txt"><div class="nm">${esc(name)}</div></div><button class="imB teal row" data-act="sgo" data-who="${w}">${esc(X.START)}</button></div>`;
    return `<div class="imTR"><div class="imT">${esc(X.NAME)}</div><button type="button" class="navBtn navBack" data-act="sback" aria-label="${esc(X.BACK)}"></button></div>`
      + `<div class="imList" data-smith-pick>` + rowOf('her', X.YOU, U.YOU) + rowOf('mole', X.MOLE, U.MOLE) + `</div>`; }

  // ---- what to smith (You or the Mole, centre or ring slot): Ingot (the furnace) and the anvil's categories, the same recipes and Smithing-level locks as the stations. A row's Start begins that exact recipe.
  const P = { who: 'her', slot: C.SLOT, cat: 'ingot' };
  const cats = () => [{ id: 'ingot', name: X.INGOT, icon: 'ingot:bronze' }].concat((typeof Craft !== 'undefined' && Craft.ANVIL_CATS ? Craft.ANVIL_CATS : []).filter((c) => c.id));
  const recList = (cat) => (cat === 'ingot' ? Craft.SMELT.map((r, i) => ['furnace', i, r]) : Craft.SMITH.map((r, i) => ['anvil', i, r]).filter((q) => q[2].tool === cat));
  const ico = (id) => (typeof itemIco === 'function' && itemIco(id)) || (Craft.ICON ? Craft.ICON(id) : '');
  function open(w, slot) { P.who = w === 'mole' ? 'mole' : 'her'; P.slot = slot == null ? C.SLOT : slot; P.cat = 'ingot'; }
  const haltHTML = () => { const m = MS(), hh = m && m.halted && m.halted(); return hh && X.HALT[hh] ? `<div class="dl halt">${esc(X.HALT[hh])}</div>` : ''; };
  function itemsHTML() { const m = MS(); if (!m || typeof Craft === 'undefined') return pickerHTML(); const cs = cats(); if (!cs.some((c) => c.id === P.cat)) P.cat = cs[0].id;
    const tabs = cs.map((c) => `<button type="button" class="imB sm${c.id === P.cat ? ' teal' : ' ghost'}" data-act="scat" data-cat="${c.id}" style="flex:1;padding:0 4px">${esc(c.name)}</button>`).join('');
    const rows = recList(P.cat).map(([k, i, r]) => { const lk = Craft.recLocked(r), ok = !lk && m.canMake(k, i);
      return `<div class="imRow" data-rec="${r.out}" data-k="${k}" data-i="${i}"><span class="med">${ico(r.out)}</span><div class="txt"><div class="nm">${esc(Craft.nm(r.out))}${lk ? `<span class="lv">Lv ${Craft.recLv(r)}</span>` : ''}</div></div><button class="imB teal row" data-act="srec" data-k="${k}" data-i="${i}" ${ok ? '' : 'disabled'}>${esc(X.START)}</button></div>`; }).join('');
    return `<div class="imTR"><div class="imT">${esc(X.NAME)}</div><button type="button" class="navBtn navBack" data-act="sback" aria-label="${esc(X.BACK)}"></button></div>`
      + `<div class="imBtns" data-smith-cats style="margin:0 0 6px">${tabs}</div><div class="imList" data-smith-items>${rows}</div>`; }

  // slist opens the picker; sgo starts or hands the task over (setSmither); sback returns to the list; sview frames the Mole and closes the menu; sstop ends the task
  // returns false | 'redraw' | 'view' | 'items' | 'slot' | 'task' | 'close'
  function onAct(a, b, slot, fromItems) {
    if (a === 'slist') return 'view';
    if (a === 'sback') return fromItems ? (P.slot === C.SLOT ? 'pick' : 'slot') : 'task'; // (Back from the item list returns to the You / Mole picker on the centre, to the slot on a ring slot)
    if (a === 'sview') { const m = MS(); if (m && m.view()) return 'close'; return 'redraw'; }
    if (a === 'sstop') { const m = MS(); if (m) m.stop('stop'); return 'task'; }
    if (a === 'sgo') { const m = MS(), w = (b && b.dataset.who) === 'mole' ? 'mole' : 'her'; if (!m) return false;
      if (m.running()) { const r = m.setSmither(w); return r && r.ok ? 'task' : 'redraw'; }
      open(w, C.SLOT); return 'items'; }
    if (a === 'sside') { if (!MS()) return false; open('mole', slot); return 'items'; }
    if (a === 'scat') { P.cat = (b && b.dataset.cat) || P.cat; return 'redraw'; }
    if (a === 'srec') { const m = MS(); if (!m || !b) return false; const r = m.start({ smither: P.who, slot: P.slot, k: b.dataset.k, i: +b.dataset.i }); return r && r.ok ? (P.slot === C.SLOT ? 'task' : 'slot') : 'redraw'; }
    return false; }

  // the centre panel's running line (fixes the old "Idle combat · Smithing"): the same short words as the row, no extra description
  function runHTML(m) { const w = (m && m.smither) || whoOf(), lab = labOf(w), stn = w === 'mole' && MS() && MS().stationName ? MS().stationName() : null;
    return `<div class="imState" style="color:#2c7f74" data-idle-run="smithing">${glyph('')}${esc(X.NAME)} · ${esc(lab)} · ${esc(stn ? fill(X.WORKING_AT, { n: stn }) : X.WORKING)}</div>`; }

  return { CSS, task, glyph, row, pickerHTML, itemsHTML, haltHTML, open, onAct, runHTML };
})();

/* ---------- (Dominic t888u) THE IDLE MENU: replaces the Drills HUD button. Laid out as the Lumen Circle (src/lumen_circle.js): the centre tether slot is hers
   (idle combat, src/idle_combat.js), the 8 ring slots are the circle's own (se capped), each linkable to a field drill. PLACEHOLDER LOOK: Art designs the final
   menu; every visual lives in IDLE_MENU_CSS + the small html builders below, so restyling touches only this file.
   IdleMenu.hud(show) - the HUD button (called from Explore.drillHud with playHudOk()); IdleMenu.open() / close() / select(slotId) / view('list'). ---------- */
const IDLE_MENU = {
  R: 118, SLOT: 52, CENTRE: 74,        // ring radius, outer / centre slot size (px)
  REFRESH_MS: 1000,                    // the open menu refreshes this often
  TEXT: { title: 'Idle', centreEmpty: 'Tether her here', intro: 'Tether her to the centre slot to idle. Pick a creature: she walks there and keeps fighting that kind, even while the game is closed.',
    combat: 'Idle combat', pick: 'Nearby enemies', none: 'No enemies within 300 m. Walk somewhere wild first.', strong: 'Too strong', noSword: 'Needs a sword in hand', stop: 'Stop', change: 'Change target', back: 'Back',
    allDrills: 'All drills', close: 'Close', locked: '🔒 This slot is capped: it can\'t be linked yet', unlockAt: 'Opens at Combat Lv {n}. One ring slot opens every 10 Combat levels.', noDrills: 'No drills are out in the field yet. Deploy a drill on an ore cluster first.',
    link: 'Link', unlink: 'Unlink', move: 'Move here', pause: 'Pause', resume: 'Resume', changeDrill: 'Change drill', emptySlot: 'Empty slot · link a drill',
    states: { walking: 'Walking to target', fighting: 'Fighting', resting: 'Resting (low HP)', waiting: 'Waiting for respawn', ko: 'Knocked out', paused: 'Paused (not on the map)' } },
};
const IDLE_MENU_CSS = `
#idleHud{position:absolute;right:12px;bottom:280px;z-index:7;display:none;width:64px;height:64px}#idleHud.on{display:block}
html:has(#skillTree.on) #idleHud{display:none!important}
#idleHud .ih{position:relative;width:64px;height:64px;border-radius:50%;border:2px solid #7fe3d6;background:radial-gradient(circle,#1d3b3c 0%,#0e1d22 70%);box-shadow:0 0 12px rgba(120,240,220,.55),0 3px 8px rgba(0,0,0,.4);color:#dffcf6;font:700 11px Georgia,serif;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0;cursor:pointer}
#idleHud .ih i{font-style:normal;font-size:20px;line-height:1}#idleHud .ih.act{border-color:#ffd25a;box-shadow:0 0 16px rgba(255,210,90,.7)}
#idleHud .ih .n{position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;border-radius:9px;background:#2fae5a;color:#fff;font:700 11px system-ui;line-height:18px;text-align:center}
#idleMenu{position:fixed;inset:0;z-index:70;display:none;align-items:flex-start;justify-content:center;background:rgba(4,8,12,.72);overflow-y:auto;padding:52px 0 24px}#idleMenu.on{display:flex}
#idleMenu .imCard{width:min(370px,94vw);border-radius:16px;background:#f6ecd4;color:#2b1a10;box-shadow:0 8px 30px rgba(0,0,0,.5);padding:12px 12px 10px;font:14px system-ui,sans-serif}
#idleMenu .imHead{display:flex;align-items:center;justify-content:space-between}#idleMenu .imHead h2{margin:0;font:700 20px Georgia,serif}
#idleMenu .imX{border:0;background:#4a2e1a;color:#fff3df;border-radius:8px;width:32px;height:32px;font-size:16px}
#idleMenu .imCircle{position:relative;width:300px;height:300px;margin:6px auto 4px;border-radius:50%;background:radial-gradient(circle,#173235 0%,#0d1c20 62%,#2a1c12 64%,#3a2616 70%,transparent 71%)}
#idleMenu .imCircle::before{content:'';position:absolute;inset:34px;border-radius:50%;border:2px solid rgba(127,227,214,.55);box-shadow:0 0 14px rgba(127,227,214,.35) inset}
#idleMenu .imSlot{position:absolute;transform:translate(-50%,-50%);border-radius:50%;border:2px solid #8a6a3e;background:#1b2a2c;color:#cfeee8;font:700 10px system-ui;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:2px;cursor:pointer;line-height:1.1}
#idleMenu .imSlot i{font-style:normal;font-size:17px}#idleMenu .imSlot.c i{font-size:24px}
#idleMenu .imSlot.on{border-color:#7fe3d6;box-shadow:0 0 12px rgba(127,227,214,.8);background:#1f4542}#idleMenu .imSlot.stall{border-color:#d8402a}#idleMenu .imSlot.paused{opacity:.7}
#idleMenu .imSlot.sel{outline:3px solid #ffd25a;outline-offset:2px}#idleMenu .imSlot.lock{background:#5a4630;color:#e8d6b0}
#idleMenu .imSlot.c.on{border-color:#ffd25a;box-shadow:0 0 18px rgba(255,210,90,.85);background:#3d3418}
#idleMenu .imPanel{border-radius:12px;background:#efe1c0;padding:8px 10px;min-height:70px}#idleMenu .imPanel h3{margin:0 0 4px;font:700 15px Georgia,serif}
#idleMenu .imDim{color:#6b5640;font-size:12.5px}#idleMenu .imRow{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 4px;border-top:1px solid rgba(110,80,40,.2)}
#idleMenu .imRow b{font-size:14px}#idleMenu .imRow .lv{display:inline-block;background:#4a2e1a;color:#fff3df;border-radius:6px;padding:0 5px;font:700 11px system-ui;margin-left:4px}
#idleMenu .imRow .dm{font:700 15px system-ui;color:#1e6b5e;white-space:nowrap}#idleMenu .imRow.no .dm{color:#a33}
#idleMenu .imBtns{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}#idleMenu button.imB{border:0;border-radius:9px;background:#4a2e1a;color:#fff3df;font:700 13px system-ui;padding:8px 12px}
#idleMenu button.imB.alt{background:#2c6b60}#idleMenu button.imB.ghost{background:transparent;color:#4a2e1a;box-shadow:inset 0 0 0 1.5px #4a2e1a}#idleMenu button.imB:disabled{opacity:.45}
#idleMenu .imChips{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}#idleMenu .imChips span{background:#fff8ea;border-radius:7px;padding:2px 7px;font:600 12px system-ui}
#idleMenu .imList{max-height:230px;overflow-y:auto}#idleMenu .imFoot{display:flex;justify-content:space-between;margin-top:8px}
#idleAway{position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:72;width:min(330px,90vw);border-radius:14px;background:#f6ecd4;color:#2b1a10;box-shadow:0 6px 24px rgba(0,0,0,.5);padding:10px 12px;font:14px system-ui,sans-serif;border:2px solid #7fe3d6}
#idleAway h3{margin:0 0 4px;font:700 16px Georgia,serif}#idleAway .imChips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}#idleAway .imChips span{background:#fff8ea;border-radius:7px;padding:2px 7px;font:700 13px system-ui}
#idleAway button{border:0;border-radius:9px;background:#4a2e1a;color:#fff3df;font:700 13px system-ui;padding:7px 14px;float:right}
`;
const IdleMenu = (() => {
  const T = IDLE_MENU.TEXT, M = { on: false, sel: 'c', view: '', el: null, hud: null, tm: null, sig: '' };
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fmt = (n) => { n = Math.round(n || 0); return n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'k' : n.toLocaleString('en-US'); };
  const dur = (ms) => { const m = Math.round(ms / 60000); return m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min' : m + ' min'; };
  function css() { if (document.getElementById('idleMenuCss')) return; const s = document.createElement('style'); s.id = 'idleMenuCss'; s.textContent = IDLE_MENU_CSS; document.head.appendChild(s); }
  const LC = () => (typeof LumenCircle !== 'undefined' ? LumenCircle : null);
  const drills = () => (typeof Explore !== 'undefined' && Explore.fieldDrills ? Explore.fieldDrills() : []);
  const drillById = (id) => drills().find((d) => d.id === id) || null;
  const stop = (e) => e.stopPropagation();
  const bootOn = () => { const b = document.getElementById('hdBoot'); return !!(b && b.classList.contains('on') && !b.classList.contains('out')); }; // the first 'Loading Colossus' screen (playHudOk does not see it)
  const oreName = (t) => { const O = typeof Explore !== 'undefined' && Explore.ORE_LOOK; return (O && O[t] && O[t].name) || (t ? t[0].toUpperCase() + t.slice(1) : '—'); };
  // ---- the HUD button (where the Drills button was) ----
  function hud(show) { css(); /* (under the boot screen, which covers it, as the other HUD buttons) */ let h = M.hud || document.getElementById('idleHud'); if (!h) { if (!show) return; h = M.hud = document.createElement('div'); h.id = 'idleHud'; h.setAttribute('aria-label', 'Idle Menu'); (document.getElementById('cityWrap') || document.body).appendChild(h);
      for (const e of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup']) h.addEventListener(e, stop); h.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('button.ih')) open(); }); }
    M.hud = h; h.classList.toggle('on', !!show); const m = IdleCombat.main(), nRun = drills().filter((d) => d.on).length, sig = (show ? 1 : 0) + '|' + (m ? m.kind + m.state : '') + '|' + nRun;
    if (h.dataset.sig === sig) return; h.dataset.sig = sig; if (!show) return;
    const title = m ? `Idle Menu: idle combat, ${m.name}` : 'Idle Menu'; h.innerHTML = `<button class="ih${m ? ' act' : ''}" title="${esc(title)}" aria-label="${esc(title)}"><i>${m ? '⚔️' : '✦'}</i>Idle${nRun ? `<span class="n">${nRun}</span>` : ''}</button>`; }
  // ---- the overlay ----
  function el() { if (M.el) return M.el; css(); const d = M.el = document.createElement('div'); d.id = 'idleMenu'; document.body.appendChild(d);
    for (const e of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'wheel']) d.addEventListener(e, stop, { passive: true });
    d.addEventListener('click', onClick); return d; }
  function open() { el().classList.add('on'); M.on = true; M.view = ''; M.sig = ''; render(); clearInterval(M.tm); M.tm = setInterval(() => { if (M.on) render(); }, IDLE_MENU.REFRESH_MS); refreshHud(); }
  function close() { if (M.el) M.el.classList.remove('on'); M.on = false; clearInterval(M.tm); refreshHud(); }
  const refreshHud = () => { if (typeof Explore !== 'undefined' && Explore.drillHud) Explore.drillHud(); };
  function select(id) { M.sel = id; M.view = ''; M.sig = ''; render(); }
  function view(v) { M.view = v; M.sig = ''; render(); }
  // ---- the circle ----
  function slotInfo(s) { const m = IdleCombat.main(); if (s.id === 'c') return m ? { cls: 'on', ico: '⚔️', lab: esc(m.name) } : { cls: '', ico: '✦', lab: esc(T.centreEmpty) };
    if (typeof IdleSlots !== 'undefined' && !IdleSlots.open(s.id)) return { cls: 'lock', ico: '🔒', lab: esc(IdleSlots.label(s.id)), lv: IdleSlots.need(s.id) }; /* (the label hook: data-lock-lv + IdleSlots.label) */
    if (s.locked) return { cls: 'lock', ico: '🔒', lab: 'Capped' }; const L = LC(), d = L ? drillById(L.linkOf(s.id)) : null; if (!d) return { cls: '', ico: '＋', lab: esc((LUMEN_CIRCLE_CFG.NAMES[s.id] || s.id)) };
    const ore = oreName(d.type); return { cls: d.off ? 'on paused' : d.on ? 'on' : 'stall', ico: '⛏', lab: esc(ore) + '<br>' + (d.off ? 'paused' : d.on ? 'running' : 'stalled') }; }
  function circleHTML() { const L = LC(), slots = L ? L.slots() : [{ id: 'c', ring: 'centre', angle: null }], R = IDLE_MENU.R, c = 150;
    return `<div class="imCircle">` + slots.map((s) => { const i = slotInfo(s), z = s.id === 'c' ? IDLE_MENU.CENTRE : IDLE_MENU.SLOT, a = (s.angle || 0) * Math.PI / 180, x = s.id === 'c' ? c : c + Math.sin(a) * R, y = s.id === 'c' ? c : c - Math.cos(a) * R;
      return `<button class="imSlot ${s.id === 'c' ? 'c ' : ''}${i.cls}${M.sel === s.id ? ' sel' : ''}" data-slot="${s.id}"${i.lv ? ` data-lock-lv="${i.lv}"` : ''} style="left:${x}px;top:${y}px;width:${z}px;height:${z}px" aria-label="Slot ${esc(s.id)}"><i>${i.ico}</i><span>${i.lab}</span></button>`; }).join('') + `</div>`; }
  // ---- the panel ----
  const why = (r) => (r && r.why === 'nosword' ? T.noSword : T.strong);
  const rateChips = (r) => r && r.ok ? `<span>≈ ${fmt(r.xpH)} XP/h</span><span>≈ ${fmt(r.coinsH)} coins/h</span>` : `<span>${why(r)}</span>`;
  function centreHTML() { const m = IdleCombat.main(), last = IdleCombat.st().last;
    const away = last && last.kills >= 0 && Date.now() - last.at < 6 * 3600e3 ? `<div class="imDim">${T.combat} while away (${dur(last.ms)}): ${fmt(last.kills)} kills · +${fmt(last.xp)} XP · +${fmt(last.coins)} coins</div>` : '';
    if (M.view === 'list' || (!m && M.view === 'list')) { const L = IdleCombat.nearby();
      return `<h3>${T.pick}</h3><div class="imList">` + (L.length ? L.map((b) => `<div class="imRow${b.est.ok ? '' : ' no'}" data-kind="${esc(b.kind)}"><div><b>${esc(b.name)}</b><span class="lv">Lv ${b.level}</span><div class="imDim">${b.alive} nearby · ${b.est.ok ? `≈ ${fmt(b.est.xpH)} XP/h · ${fmt(b.est.coinsH)} coins/h` : why(b.est)}</div></div><span class="dm">${b.nearM} m</span><button class="imB${b.est.ok ? ' alt' : ' ghost'}" data-act="go" data-kind="${esc(b.kind)}">Go</button></div>`).join('') : `<div class="imDim">${T.none}</div>`)
        + `</div><div class="imBtns"><button class="imB ghost" data-act="back">${T.back}</button></div>`; }
    if (!m) return `<h3>Centre · ${T.centreEmpty}</h3><div class="imDim">${T.intro}</div>${away}<div class="imBtns"><button class="imB alt" data-act="list">⚔️ ${T.combat}</button></div>`;
    const r = IdleCombat.rate(m.row, { walkM: m.walkM, nKind: m.nKind });
    return `<h3>⚔️ ${T.combat} · ${esc(m.name)} <span class="lv" style="font:700 11px system-ui">Lv ${m.level}</span></h3><div class="imDim">${esc(T.states[m.state] || m.state)}</div>`
      + `<div class="imChips"><span>${fmt(m.kills)} kills</span><span>+${fmt(m.xp)} XP</span><span>+${fmt(m.coins)} coins</span>${rateChips(r)}</div>${away}`
      + `<div class="imBtns"><button class="imB" data-act="list">${T.change}</button><button class="imB ghost" data-act="stop">${T.stop}</button></div>`; }
  function drillLine(d) { const ore = oreName(d.type), bit = d.tier ? d.tier : 'no bit'; let oh = 0; try { oh = d.on ? Explore.drillFlow(d).oreH : 0; } catch (e) {}
    return { ore, bit, oh, st: Explore.drillStatusText ? Explore.drillStatusText(d) : (d.on ? 'Running' : 'Idle') }; }
  function slotHTML(id) { const L = LC(); if (!L) return ''; const s = L.slot(id), name = LUMEN_CIRCLE_CFG.NAMES[id] || id; if (!s) return '';
    if (typeof IdleSlots !== 'undefined' && !IdleSlots.open(id)) return `<h3>🔒 ${esc(name)}</h3><div class="imDim">${esc(T.unlockAt.replace('{n}', IdleSlots.need(id)))}</div>`; if (s.locked) return `<h3>${esc(name)}</h3><div class="imDim">${T.locked}</div>`;
    const cur = drillById(L.linkOf(id)), D = drills(), slotOf = (did) => L.slots().find((q) => q.task === LUMEN_CIRCLE_CFG.LINK.PREFIX + did);
    if (cur && M.view !== 'link') { const x = drillLine(cur);
      return `<h3>⛏ ${esc(name)} · ${esc(cur.name || x.ore + ' drill')}</h3><div class="imChips"><span>${esc(x.ore)}</span><span>${esc(x.bit)} bit</span><span>${(Math.round(x.oh * 10) / 10).toFixed(1)} ore/h</span><span>${esc(x.st)}</span></div>`
        + `<div class="imBtns"><button class="imB alt" data-act="toggle" data-id="${esc(cur.id)}">${cur.off ? T.resume : T.pause}</button><button class="imB" data-act="relink">${T.changeDrill}</button><button class="imB ghost" data-act="unlink">${T.unlink}</button></div>`; }
    return `<h3>${esc(name)} · ${cur ? T.changeDrill : T.emptySlot}</h3><div class="imList">` + (D.length ? D.map((d) => { const x = drillLine(d), o = slotOf(d.id), on = cur && cur.id === d.id;
      return `<div class="imRow"><div><b>${esc(d.name || x.ore + ' drill')}</b><div class="imDim">${esc(x.ore)} · ${esc(x.bit)} bit · ${esc(x.st)}${o ? ' · in ' + esc(LUMEN_CIRCLE_CFG.NAMES[o.id] || o.id) : ''}</div></div>${on ? '' : `<button class="imB alt" data-act="link" data-id="${esc(d.id)}">${o ? T.move : T.link}</button>`}</div>`; }).join('') : `<div class="imDim">${T.noDrills}</div>`)
      + `</div>` + (cur ? `<div class="imBtns"><button class="imB ghost" data-act="back">${T.back}</button></div>` : ''); }
  function render() { const d = el(); if (!M.on) return; if (typeof IdleSlots !== 'undefined') IdleSlots.sync(); const html = `<div class="imCard"><div class="imHead"><h2>✦ ${T.title}</h2><button class="imX" data-act="close" aria-label="Close">✕</button></div>${circleHTML()}<div class="imPanel" data-slot-panel="${M.sel}">${M.sel === 'c' ? centreHTML() : slotHTML(M.sel)}</div>`
      + `<div class="imFoot"><button class="imB ghost" data-act="drills">${T.allDrills}</button><button class="imB" data-act="close">${T.close}</button></div></div>`;
    if (html === M.sig) return; const list = d.querySelector('.imList'), y = list ? list.scrollTop : 0; d.innerHTML = html; M.sig = html; const l2 = d.querySelector('.imList'); if (l2 && y) l2.scrollTop = y; }
  function onClick(e) { if (e.target === M.el) return close(); const sl = e.target.closest('[data-slot]'); if (sl && sl.classList.contains('imSlot')) return select(sl.dataset.slot);
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const a = b.dataset.act, L = LC();
    if (a === 'close') return close(); if (a === 'drills') { close(); if (Explore.drillPanel) Explore.drillPanel(true); return; }
    if (a === 'list') return view('list'); if (a === 'back') return view('');
    if (a === 'go') { if (IdleCombat.start(b.dataset.kind)) close(); else render(); return; }
    if (a === 'stop') { IdleCombat.stop(); M.sig = ''; return render(); }
    if (a === 'relink') return view('link'); if (a === 'unlink' && L) { L.unlink(M.sel); return view(''); }
    if (a === 'link' && L) { L.link(M.sel, b.dataset.id); return view(''); }
    if (a === 'toggle') { const dr = drillById(b.dataset.id); if (dr) { dr.off = !dr.off; if (dr.off) dr.on = false; if (typeof save === 'function') save(); } M.sig = ''; render(); refreshHud(); } }
  // ---- the 'While you were away' card (shown once the play screen is up, so never over a loading screen) ----
  function away(L) { if (!L || !(L.kills > 0 || L.reason)) return; const show = () => { if (bootOn() || !(typeof Explore !== 'undefined' && Explore.playHudOk && Explore.playHudOk())) return setTimeout(show, 500); css(); let c = document.getElementById('idleAway'); if (!c) { c = document.createElement('div'); c.id = 'idleAway'; document.body.appendChild(c); c.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('button')) c.remove(); }); }
      c.innerHTML = `<h3>⚔️ ${IDLE_CFG.TEXT.away}</h3><div class="imDim">${T.combat}: ${esc(L.name)} for ${dur(L.ms)}${L.cappedFrom > L.ms ? ' (capped)' : ''}</div>`
        + (L.reason ? `<div class="imDim">${L.reason === 'nosword' ? 'She had no sword in hand' : esc(L.name) + ' was too strong'}: nothing earned.</div>` : `<div class="imChips"><span>${fmt(L.kills)} kills</span><span>+${fmt(L.xp)} XP</span><span>+${fmt(L.coins)} coins</span></div>${L.lost > 0 ? `<div class="imDim">${fmt(L.lost)} coins didn't fit in the backpack.</div>` : ''}`)
        + `<button>OK</button>`; }; show(); }
  window.addEventListener('hd:idleaway', (e) => away(e.detail));
  window.addEventListener('hd:idle', () => { refreshHud(); if (M.on) { M.sig = ''; render(); } });
  return { hud, open, close, select, view, render, get st() { return M; } };
})();

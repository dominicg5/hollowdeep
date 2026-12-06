/* ---------- COOKING PANEL: Art's Cooking UI v2 (/workspace/mia/concepts/cooking_ui_v1, approved by Dominic via Art, 6 Dec 2026; mockups export/ui/cook_panel_dock_ready_v2, cook_panel_home_empty_v2, cook_bar_dock_cooking_v2).
   Two looks from one view model (Cooking.view()): the leather SHEET (Stringer species list with the queue order badges, the head fish -> food card, queue chips, Ready row, the warning, Close / Cook) while she is not cooking or has
   nothing to cook, and the cream BAR (head fish -> food, progress, queue chips, Stop) while a cook runs so the fire stays in view. Words are COOKING_CFG.TEXT, art paths COOKING_CFG.UI; every number shown is the live skill value.
   The logic never touches this markup. Hooks (called by src/cooking.js):  open(view)  show   update(view)  redraw   tick(view)  light redraw while a cook runs (bar, count, progress)   close()  hide   isOpen()
   Clicks (data-ck): pick (data-k = species: queue / unqueue) | cook | stop | close | more  ->  Cooking.toggle / start / stop / close. Shared with the Idle Menu card: CookingPanel.H (fish / food icons, queue chips). ---------- */
const CookingPanel = (() => {
  const ID = 'cookUI', esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fill = (t, o) => String(t).replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null ? o[k] : m));
  let on = false, last = null, bound = false;
  const el = () => document.getElementById(ID), isOpen = () => on && !!el();
  const rar = (r) => (typeof FISH_FOOD !== 'undefined' && FISH_FOOD.RARITY[r] ? FISH_FOOD.RARITY[r].short : r), rc = (r) => (r === 'rare' ? 'r' : r === 'super' ? 's' : '');
  const fish = (U, sp, cls) => { const f = (k) => fill(U.FISH, { id: sp, k }); return `<img class="${cls || 'ic'}" src="${f(2)}" srcset="${f(1)} 1x, ${f(2)} 2x, ${f(3)} 3x" alt="" draggable="false">`; };
  const foodLv = (U, tier) => { let n = U.FOOD_LEVELS[0]; for (const v of U.FOOD_LEVELS) if (v <= tier) n = v; return n; };
  const food = (U, tier, r) => { const f = (k) => fill(U.FOOD, { n: foodLv(U, tier), r, k }); return `<img class="ckFood" src="${f(2)}" srcset="${f(1)} 1x, ${f(2)} 2x, ${f(3)} 3x" alt="" draggable="false">`; };
  const fmtS = (n) => (Math.round(n * 10) / 10).toFixed(1);
  // the queue chips (selection order, the head highlighted): used here and by the Idle Menu's Idle cooking cards
  const qchips = (U, q) => (q.length ? `<div class="ckQ">` + q.map((x, i) => `<span class="ckQp${i === 0 ? ' now' : ''}"><i>${i + 1}</i>${fish(U, x.sp, 'qi')}${esc(x.name)}</span>`).join('') + `</div>` : '');

  const CSS = `#${ID}{position:fixed;inset:0;z-index:__Z__;font:13.5px Georgia,serif;color:#2b1a10;-webkit-user-select:none;user-select:none}
#${ID}.ckB{pointer-events:none}#${ID}.ckB .ckDim{display:none}
#${ID} .ckDim{position:absolute;inset:0;background:rgba(4,8,12,.38)}
#${ID} .ckSheet{position:absolute;left:8px;right:8px;max-width:374px;margin:0 auto;bottom:calc(6px + env(safe-area-inset-bottom));box-sizing:border-box;border-radius:20px;border:1.6px solid #2b1a10;padding:8px;background:linear-gradient(#667c36,#2f3b18);box-shadow:0 6px 18px rgba(0,0,0,.6)}
#${ID} .ckSheet.em{height:348px}
#${ID} .lea{position:relative;width:100%;height:100%;box-sizing:border-box;border-radius:13px;border:1.4px solid #4a2a12;background:linear-gradient(#b4763a,#8a5426);padding:10px 10px 8px}
#${ID} .lea::before{content:'';position:absolute;inset:5px;border-radius:9px;border:1px dashed rgba(232,207,152,.6);pointer-events:none}
#${ID} .lh{position:relative;display:flex;align-items:center;height:36px;padding:0 2px 0 4px}
#${ID} .lh h2{margin:0 0 0 7px;font:23px/1 "Bree Serif",Georgia,serif;color:#2b1a10}
#${ID} .lh .g{width:30px;height:30px}
#${ID} .lh .lv{margin-left:auto;margin-right:38px;font:700 12px Georgia,serif;color:#3a2210;background:rgba(244,232,200,.55);border:1px solid #7a5a2e;border-radius:8px;padding:2px 7px;white-space:nowrap}
#${ID} .lh .x{position:absolute;right:-2px;top:-1px;width:36px;height:36px;padding:0;border:0;background:center/contain no-repeat}
#${ID} .lsub{margin:2px 6px 6px;font:700 12px Georgia,serif;color:#3a2210}
#${ID} .ckGrid{display:block;padding:4px 6px 2px;border-radius:11px;border:1.3px solid #7a5a2e;background:linear-gradient(#f4e8c8,#e6d4a8)}
#${ID} .ckRows{max-height:var(--ckrows);overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y;scrollbar-width:none}#${ID} .ckRows::-webkit-scrollbar{display:none}
#${ID} .ckLt{position:relative;display:flex;align-items:center;gap:10px;height:44px;padding:0 6px;border-radius:9px;border-bottom:1px dashed rgba(122,90,46,.35);cursor:pointer;box-sizing:border-box}
#${ID} .ckLt .ckTile{position:relative;width:40px;height:40px;border-radius:10px;box-sizing:border-box;border:2.5px solid #c19443;box-shadow:0 0 0 1px #2b1a10,inset 0 0 0 1px #2b1a10;background:radial-gradient(circle at 50% 42%,#4a8a7e,#12302f 72%);display:flex;align-items:center;justify-content:center;flex:none}
#${ID} .ckTile img.ic{width:32px;height:32px;object-fit:contain}
#${ID} .ckMid{flex:1;min-width:0}
#${ID} .ckNm{font:15px/1.1 "Bree Serif",Georgia,serif;color:#2b1a10}
#${ID} .ckSub{display:flex;align-items:center;gap:6px;margin-top:2px;font:700 10.5px Georgia,serif;color:#5f4a33;white-space:nowrap}
#${ID} .ckCnt{font:17px "Bree Serif",Georgia,serif;color:#2b1a10;padding-right:2px}
#${ID} .ckNeed{font:700 11px Georgia,serif;color:#a33a2a;padding-right:6px}
#${ID} .ckXoff{font:11px/1 system-ui;color:#7a5a2e;padding:0 4px 0 2px}
#${ID} .ckLt.sel{background:rgba(127,243,232,.22)}
#${ID} .ckLt.sel .ckTile{border-color:#7ff3e8;box-shadow:0 0 0 1.5px #1e4d48,0 0 10px 2px rgba(127,243,232,.85),inset 0 0 0 1px #1e4d48}
#${ID} .ckOrd{position:absolute;left:-7px;top:-6px;width:18px;height:18px;border-radius:50%;background:#2c7f74;border:1.5px solid #2b1a10;color:#fff;font:700 11px/15px "Bree Serif",Georgia,serif;text-align:center;z-index:2}
#${ID} .ckLt.lock{cursor:default}
#${ID} .ckLt.lock .ckTile{background:radial-gradient(circle at 50% 42%,#4a4a44,#1e1e1c 72%);border-color:#8a7a5a}
#${ID} .ckLt.lock .ckTile img.ic{filter:grayscale(1) brightness(.55);opacity:.8}
#${ID} .ckLt.lock .ckNm{color:#6b5a45}
#${ID} .ckChip{display:inline-flex;align-items:center;gap:4px;height:19px;padding:0 7px;border-radius:6px;background:#fff8ea;border:.9px solid #b9996a;color:#2b1a10;font:700 11.5px Georgia,serif;white-space:nowrap;box-sizing:border-box}
#${ID} .ckChip.r{background:#dff5f1;border-color:#4fa99c}#${ID} .ckChip.s{background:#fff1c9;border-color:#c9a24a}
#${ID} .ckMore{text-align:center;font:700 11px Georgia,serif;color:#7a5a2e;padding:4px 0 1px;cursor:pointer}
#${ID} .ckDet{position:relative;display:flex;align-items:center;gap:8px;margin-top:8px;padding:8px 10px;border-radius:11px;border:1.3px solid #7a5a2e;background:linear-gradient(#f4e8c8,#e6d4a8)}
#${ID} .ckPair{display:flex;align-items:center;gap:2px;flex:none}
#${ID} .ckBig{width:48px;height:48px;border-radius:12px;box-sizing:border-box;border:3px solid #c19443;box-shadow:0 0 0 1px #2b1a10;background:radial-gradient(circle at 50% 42%,#4a8a7e,#12302f 72%);display:flex;align-items:center;justify-content:center;position:relative;flex:none}
#${ID} .ckBig img.ic{width:38px;height:38px;object-fit:contain}
#${ID} .ckArr{font:20px system-ui;color:#7a5a2e;width:18px;text-align:center}
#${ID} .ckFood{width:54px;height:54px}
#${ID} .ckTx{flex:1;min-width:0}
#${ID} .ckN{font:16px/1.1 "Bree Serif",Georgia,serif}
#${ID} .ckK{font:700 11.5px Georgia,serif;color:#5f4a33;margin:2px 0 4px}
#${ID} .ckOd{display:flex;gap:6px}
#${ID} .ckLeft{flex:none;text-align:center;line-height:1}
#${ID} .ckLeft b{display:block;font:22px "Bree Serif",Georgia,serif;color:#1e4d48}#${ID} .ckLeft span{font:700 11px Georgia,serif;color:#5f4a33}
#${ID} .ckQ{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;padding:0 2px}
#${ID} .ckQp{display:inline-flex;align-items:center;gap:3px;height:22px;padding:0 7px 0 3px;border-radius:11px;background:#fff8ea;border:.9px solid #b9996a;font:700 11px Georgia,serif;color:#2b1a10;box-sizing:border-box}
#${ID} .ckQp img{width:16px;height:16px;object-fit:contain}
#${ID} .ckQp i{display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;border-radius:50%;background:#2c7f74;color:#fff;font:700 9px/14px "Bree Serif",Georgia,serif;font-style:normal}
#${ID} .ckQp.now{background:#dff5f1;border-color:#2c7f74}
#${ID} .ckProw{display:flex;justify-content:space-between;align-items:center;margin:7px 4px 3px;font:700 11.5px Georgia,serif;color:#fff3df;text-shadow:0 1px 0 rgba(43,26,16,.6)}
#${ID} .ckProw .now{font:15px "Bree Serif",Georgia,serif;color:#fff3df}
#${ID} .ckPbar{height:13px;border-radius:7px;overflow:hidden;border:1px solid #4a2a12;background:#d9c69c;margin:0 2px}
#${ID} .ckPbar i{display:block;height:100%;background:linear-gradient(90deg,#2c7f74,#4fbfae)}
#${ID} .ckWarn{font:700 11.5px/1.35 Georgia,serif;text-align:center;color:#fff3df;text-shadow:0 1px 0 rgba(43,26,16,.45);margin:8px 6px 6px}
#${ID} .ckBtns{display:flex;gap:10px;margin-top:2px}
#${ID} button.imB{flex:1;height:42px;border-radius:12px;border:1px solid #2b1a10;color:#fff3df;font:17px "Bree Serif",Georgia,serif;box-shadow:0 2px 3px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,240,200,.18)}
#${ID} button.teal{background:linear-gradient(#3b9a8c,#1e5f56)}#${ID} button.brown{background:linear-gradient(#6a4428,#3e2412)}
#${ID} button[disabled]{opacity:.5;filter:grayscale(.5)}
#${ID} .ckEmpty{padding:28px 14px;text-align:center;border-radius:11px;border:1.3px solid #7a5a2e;background:linear-gradient(#f4e8c8,#e6d4a8)}
#${ID} .ckEmpty .eb{font:19px "Bree Serif",Georgia,serif;color:#2b1a10}#${ID} .ckEmpty .es{font:700 12px Georgia,serif;color:#5f4a33;margin-top:6px}
#${ID} .ckBar{pointer-events:auto;position:absolute;left:8px;right:8px;max-width:374px;margin:0 auto;bottom:calc(64px + env(safe-area-inset-bottom));box-sizing:border-box;padding:10px 12px 12px;border-radius:14px;border:2.5px solid #1e4d48;background:linear-gradient(#f4e8c8,#e6d4a8);box-shadow:0 4px 12px rgba(0,0,0,.5)}
#${ID} .ckHd{display:flex;align-items:center;gap:7px;font:18px "Bree Serif",Georgia,serif}#${ID} .ckHd img{width:26px;height:26px}#${ID} .ckHd .l{margin-left:auto;font:700 11px Georgia,serif;color:#5f4a33}
#${ID} .ckBmid{display:flex;align-items:center;gap:8px;margin-top:8px}
#${ID} .ckBmid .ckBig{width:46px;height:46px;border-radius:11px}#${ID} .ckBmid .ckBig img.ic{width:36px;height:36px}#${ID} .ckBmid .ckArr{font-size:18px;width:auto}#${ID} .ckBmid .ckFood{width:52px;height:52px}
#${ID} .ckBmid .ckOrd{width:16px;height:16px;font:700 10px/13px "Bree Serif",Georgia,serif;border-width:1.4px}
#${ID} .ckBmid .ckTx{margin-left:2px}#${ID} .ckBmid .ckK{font-size:11px;margin:2px 0 0}
#${ID} .ckBmid .ckLeft b{} #${ID} .ckBmid .ckLeft span{font-size:10.5px}
#${ID} .ckBrow{display:flex;justify-content:space-between;align-items:center;margin:8px 0 3px;font:700 12px Georgia,serif;color:#5f4a33}#${ID} .ckBrow .now{font:15px "Bree Serif",Georgia,serif;color:#1e6b5e}
#${ID} .ckTrack{height:12px;border-radius:6px;overflow:hidden;border:1px solid #7a5a2e;background:#d9c69c}#${ID} .ckTrack i{display:block;height:100%;background:linear-gradient(90deg,#2c7f74,#4fbfae)}
#${ID} .ckBar .ckQ{margin-top:8px;padding:0}
#${ID} button.stopb{display:block;width:100%;height:42px;margin-top:9px;border-radius:12px;border:1px solid #2b1a10;color:#fff3df;font:17px "Bree Serif",Georgia,serif;background:linear-gradient(#6a4428,#3e2412);box-shadow:0 2px 3px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,240,200,.18)}`;

  function sheet(v) { const T = v.text, U = v.ui, h = v.head, n = v.species.length, rows = U.ROWS, ready = n > 0, fn = (v.fire && v.fire.name) || '';
    const list = v.species.map((q) => `<div class="ckLt${q.ord ? ' sel' : ''}${q.ok ? '' : ' lock'}" data-ck="${q.ok ? 'pick' : ''}" data-k="${esc(q.sp)}"><div class="ckTile">${q.ord ? `<div class="ckOrd">${q.ord}</div>` : ''}${fish(U, q.sp)}</div>`
      + `<div class="ckMid"><div class="ckNm">${esc(q.name)}</div><div class="ckSub">${esc(fill(T.FISH_LV, { n: q.need }))} ${q.rars.map((x) => `<span class="ckChip ${rc(x.r)}">${esc(rar(x.r))}</span>`).join('')}</div></div>`
      + (q.ok ? `<div class="ckCnt">&times;${q.n}</div>${q.ord ? '<div class="ckXoff">&#10005;</div>' : ''}` : `<div class="ckNeed">${esc(fill(T.COOK_LV, { n: q.need }))}</div>`) + `</div>`).join('');
    const det = h ? `<div class="ckDet"><div class="ckPair"><div class="ckBig"><div class="ckOrd">${h.ord}</div>${fish(U, h.sp)}</div><div class="ckArr">&#10140;</div>${food(U, h.tier, h.rarity)}</div>`
      + `<div class="ckTx"><div class="ckN">${esc(h.food)}</div><div class="ckK">${esc(fill(T.FROM, { rarity: rar(h.rarity), fish: h.name }))}</div><div class="ckOd"><span class="ckChip">${esc(fill(T.EACH, { s: fmtS(v.secs) }))}</span><span class="ckChip">${esc(fill(T.XP, { n: h.xp.toLocaleString('en-US') }))}</span></div></div>`
      + `<div class="ckLeft"><b>${h.n}</b><span>${esc(T.LEFT)}</span></div></div>` : '';
    const sub = ready ? fill(T.SUB, { fire: fn }) : fill(T.SUB_EMPTY, { fire: fn });
    return `<div class="ckDim" data-ck="close"></div><div class="ckSheet ${ready ? 'rd' : 'em'}"><div class="lea"><div class="lh"><img class="g" src="${U.SKILL}" alt=""><h2>${esc(T.TITLE)}</h2><span class="lv">${esc(fill(T.LV, { n: v.level }))}</span><button type="button" class="x" data-ck="close" aria-label="${esc(T.CLOSE)}" style="background-image:url(${U.CLOSE})"></button></div>`
      + `<div class="lsub">${esc(sub)}</div>`
      + (ready ? `<div class="ckGrid"><div class="ckRows" style="--ckrows:${rows * 44}px">${list}</div>${n > rows ? `<div class="ckMore" data-ck="more">${esc(T.MORE)}</div>` : ''}</div>${det}${qchips(U, v.queue)}`
        + `<div class="ckProw"><div class="now">${esc(fill(T.READY, { n: v.queue.length }))}</div><div class="cyc">${esc(T.CYCLE)}</div></div><div class="ckPbar"><i style="width:0%"></i></div>`
        : `<div class="ckEmpty"><div class="eb">${esc(T.EMPTY)}</div><div class="es">${esc(T.EMPTY_SUB)}</div></div>`)
      + `<div class="ckWarn">${esc(T.WARN)}</div><div class="ckBtns"><button type="button" class="imB brown" data-ck="close">${esc(T.CLOSE)}</button><button type="button" class="imB teal" data-ck="cook"${v.canStart ? '' : ' disabled'}>${esc(T.COOK)}</button></div></div></div>`; }
  function bar(v) { const T = v.text, U = v.ui, h = v.head; if (!h) return '';
    return `<div class="ckBar"><div class="ckHd"><img src="${U.SKILL}" alt="">${esc(T.TITLE)} &middot; ${esc((v.fire && v.fire.name) || '')}<span class="l">${esc(fill(T.LV, { n: v.level }))}</span></div>`
      + `<div class="ckBmid"><div class="ckBig"><div class="ckOrd">${h.ord}</div>${fish(U, h.sp)}</div><div class="ckArr">&#10140;</div>${food(U, h.tier, h.rarity)}<div class="ckTx"><div class="ckN">${esc(h.food)}</div><div class="ckK">${esc(rar(h.rarity))} &middot; ${esc(fill(T.XP_EACH, { n: h.xp.toLocaleString('en-US') }))}</div></div><div class="ckLeft"><b id="ckLeft">${h.n}</b><span>${esc(T.LEFT)}</span></div></div>`
      + `<div class="ckBrow"><span class="now" id="ckNow">${esc(fill(T.COOKING, { s: fmtS(v.remain) }))}</span><span>${esc(fill(T.PER, { s: fmtS(v.secs) }))}</span></div><div class="ckTrack"><i id="ckBarI" style="width:${Math.round(v.progress * 100)}%"></i></div>`
      + qchips(U, v.queue) + `<button type="button" class="stopb" data-ck="stop">${esc(T.STOP)}</button></div>`; }
  const render = (v) => (v.running && v.head ? bar(v) : sheet(v));

  function mount() { let e = el(); if (e) return e; if (!document.getElementById(ID + 'Css')) { const s = document.createElement('style'); s.id = ID + 'Css'; s.textContent = CSS.replace('__Z__', (last && last.ui.Z) || 55); document.head.appendChild(s); }
    e = document.createElement('div'); e.id = ID; document.body.appendChild(e); return e; }
  function bind(e) { if (bound === e) return; bound = e;
    e.addEventListener('click', (ev) => { const b = ev.target.closest('[data-ck]'); if (!b || b.disabled) return; ev.stopPropagation(); const a = b.dataset.ck;
      if (a === 'pick') Cooking.toggle(b.dataset.k); else if (a === 'cook') Cooking.start(); else if (a === 'stop') Cooking.stop('stop'); else if (a === 'close') Cooking.close();
      else if (a === 'more') { const r = e.querySelector('.ckRows'); if (r) r.scrollTop = r.scrollHeight; } });
    for (const t of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'wheel']) e.addEventListener(t, (ev) => ev.stopPropagation(), { passive: true });
    e.addEventListener('scroll', (ev) => { const r = ev.target; if (!r.classList || !r.classList.contains('ckRows')) return; const m = e.querySelector('.ckMore'); if (m) m.style.visibility = r.scrollTop + r.clientHeight >= r.scrollHeight - 2 ? 'hidden' : ''; }, true); }
  function draw(v) { const e = el(); if (!e) return; const rs = e.querySelector('.ckRows'), top = rs ? rs.scrollTop : 0; last = v; e.className = v.running && v.head ? 'ckB' : 'ckS'; /* (not .bar / .sheet: the game's own CSS already owns those names) */ e.innerHTML = render(v); const r2 = e.querySelector('.ckRows'); if (r2 && top) r2.scrollTop = top; }
  function open(v) { last = v; const e = mount(); bind(e); on = true; draw(v); }
  function update(v) { if (isOpen()) draw(v); }
  function tick(v) { if (!isOpen()) return; const i = document.getElementById('ckBarI'), n = document.getElementById('ckNow'), l = document.getElementById('ckLeft'); if (!i || !n || !l) return draw(v); last = v;
    i.style.width = Math.round(v.progress * 100) + '%'; n.textContent = fill(v.text.COOKING, { s: fmtS(v.remain) }); l.textContent = v.head ? v.head.n : 0; }
  function close() { on = false; const e = el(); if (e) e.remove(); }
  return { render, open, update, tick, close, isOpen, ID, H: { fish, food, qchips, rar, rc, esc, fill, fmtS } };
})();

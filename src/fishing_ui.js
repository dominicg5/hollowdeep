/* ---------- FishingUI: Art's fishing UI v1.2 (/workspace/mia/concepts/fishing_ui_v1: spec.md, cast_hud_sheet_v1_1.png, lure_picker_sheet_v1_2.png; Dominic approved 4 Dec 2026).
   The CSS below is Art's fishing.css (the concept's new bits) with its selectors scoped to the game; words / sizes / paths are FISHING_UI (src/fishing_ui_data.js).
   - Cast HUD v1.1: one parchment panel above the tab bar, left of the right HUD stack, while she stands at a fishing spot (Cast) or fishes by hand (Stop): title + level, the beat
     track (cast / wait / bite / reel / catch, not to scale) with its countdown and the cycle line, the lure chip (opens the picker), the Spot chip (the Idle Menu's Fishing spots) and one
     big Stop / Cast button. No timing mini-game. The line and one plain lumen-teal bobber (rough chalky edge) are an SVG paint layer over the 3D view, re-projected every frame:
     cast = the bobber arcs from her hand to the cloud sea; wait = it rides with ripples; bite = it sinks halfway with a splash, a "!" and an amber beat (+ a haptic tick where the
     browser has one); reel = the line goes taut, the fish breaks the surface and a reel-spin mark turns at her hands. Catch: the reveal clip when FishReveal has one for the catch;
     otherwise (and after a reveal) the XP float and the one-line toast "<fish> · <lb> · <grade> → Stringer"; the next cast starts by itself (the beat clock never stops).
   - Lure picker v1.2: 5 x 2 grid in unlock order (in use / open / picked / level-locked), the detail (icon, name, Favours line, Rare / Super 1 in N from the lure's active odds), Close
     and In use / Use <lure> / Fishing Lv N.
   Chips (Art dev_check_v1): Lure, Stringer N (the last fish on the stringer; tapping it opens the Stringer menu, src/stringer_menu.js), Spot.
   API: FishingUI.picker(pickId) / closePicker(), FishingUI.hud() (re-check now), FishingUI.fishSrc(sp), lureSrc(id), lureSet(id), FishingUI.st. ---------- */
const FISHING_UI_CSS = (() => { const BREE = '"Bree Serif",Georgia,serif'; return `
#fishPaint{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:6;overflow:visible}
#fishPaint,#fishPaint *{pointer-events:none!important}
#fishInput{position:absolute;left:0;top:0;width:100%;height:100%;z-index:6;pointer-events:none;touch-action:none;-webkit-user-select:none;user-select:none}
#fishInput.on{pointer-events:auto}
#fishBar{position:absolute;left:8px;width:306px;max-width:calc(100% - 84px);bottom:62px;z-index:20;box-sizing:border-box;border-radius:12px;border:2px solid #1e4d48;background:linear-gradient(#f4e8c8,#e6d4a8);box-shadow:0 6px 20px rgba(0,0,0,.5);padding:9px 10px 10px;color:#2b1a10;font:13.5px Georgia,serif;font-variant-numeric:lining-nums;display:none;-webkit-user-select:none;user-select:none}
#fishBar.on{display:block}
#fishBar::before{content:'';position:absolute;inset:3px;border-radius:9px;border:.8px solid rgba(120,80,30,.27);pointer-events:none}
#fishBar .hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:5px}
#fishBar .hd .t{display:flex;align-items:center;gap:6px;font:16px/1.1 ${BREE}}
#fishBar .hd .t img{width:20px;height:20px}
#fishBar .hd .lvp{font:700 11px Georgia,serif;color:#5f4a33}
#fishBar .beats{position:relative;display:flex;gap:2px;height:12px;border-radius:6px;overflow:hidden;border:1px solid #7a5a2e;background:#d9c69c}
#fishBar .beats b{position:relative;display:block;height:100%;background:#cbb58a}
#fishBar .beats b.done{background:#7fb3a6}#fishBar .beats b.on{background:#cbb58a}
#fishBar .beats b.on i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#2c7f74,#4fbfae)}
#fishBar .beats b.on.hot i{background:linear-gradient(90deg,#c9822f,#f0b04a)}
#fishBar .blabs{display:flex;gap:2px;margin-top:2px;font:700 10.5px Georgia,serif;color:#8a7458}
#fishBar .blabs span{text-align:center;white-space:nowrap;overflow:visible}
#fishBar .blabs span.on{color:#1e6b5e}#fishBar .blabs span.on.hot{color:#b0573a}
#fishBar .brow{display:flex;justify-content:space-between;align-items:center;margin:6px 0 2px;font:700 12px Georgia,serif;color:#5f4a33}
#fishBar .brow .now{font:15px ${BREE};color:#1e6b5e}#fishBar .brow .now.hot{color:#b0573a}
#fishBar .imChips{display:flex;flex-wrap:nowrap;gap:4px;margin:7px 0 0}
#fishBar .chip{display:inline-flex;align-items:center;gap:4px;height:26px;padding:0 6px;border-radius:7px;background:#fff8ea;border:.9px solid #b9996a;color:#2b1a10;font:700 12px Georgia,serif;white-space:nowrap;cursor:pointer}
#fishBar .chip img{width:20px;height:20px;object-fit:contain}
#fishBar .chip.lure{background:#e8eef6;border-color:#7f95ae}
#fishBar .chip .dn{font-size:9px;opacity:.7}
#fishBar .act{display:flex;gap:8px;margin-top:8px}
#fishBar button.imB{flex:1;height:44px;border-radius:12px;border:1px solid #2b1a10;color:#fff3df;font:17px ${BREE};box-shadow:0 2px 3px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,240,200,.18);display:inline-flex;align-items:center;justify-content:center;gap:8px;cursor:pointer}
#fishBar button.stop{background:linear-gradient(#6a4428,#3e2412)}
#fishBar button.cast{background:linear-gradient(#3b9a8c,#1e5f56)}
#fishCall{position:absolute;left:50%;top:84px;transform:translateX(-50%);z-index:21;display:none;align-items:center;gap:7px;padding:6px 14px;border-radius:16px;border:2px solid #1e4d48;background:linear-gradient(#f4e8c8,#e6d4a8);box-shadow:0 4px 12px rgba(0,0,0,.45);font:18px ${BREE};color:#1e4d48;white-space:nowrap;pointer-events:none}
#fishCall.on{display:flex}#fishCall.hot{border-color:#7a2a1a;color:#a8322a}
.fishXpf{position:absolute;z-index:22;font:20px ${BREE};color:#e9fff6;text-shadow:0 2px 0 #1e4d48,0 0 6px rgba(0,0,0,.6);display:flex;align-items:center;gap:4px;pointer-events:none;white-space:nowrap}
.fishXpf img{width:20px;height:20px}
.fishToast{position:absolute;left:50%;top:132px;transform:translateX(-50%);z-index:80;padding:7px 14px;border-radius:12px;background:rgba(30,22,14,.92);border:1px solid #b88a38;color:#fff3df;font:700 13px Georgia,serif;white-space:nowrap;pointer-events:none}
#lureDim{position:fixed;inset:0;z-index:74;background:rgba(4,8,12,.62)}
#lureSheet{position:fixed;left:50%;transform:translateX(-50%);width:min(374px,calc(100vw - 16px));bottom:calc(6px + env(safe-area-inset-bottom,0px));height:${FISHING_UI.PICKER_H}px;z-index:75;box-sizing:border-box;border-radius:20px;border:1.6px solid #2b1a10;padding:8px;background:linear-gradient(#667c36,#2f3b18);box-shadow:0 6px 18px rgba(0,0,0,.6);color:#2b1a10;font:13.5px Georgia,serif;font-variant-numeric:lining-nums;-webkit-user-select:none;user-select:none}
#lureSheet .lea{position:relative;width:100%;height:100%;box-sizing:border-box;border-radius:13px;border:1.4px solid #4a2a12;background:linear-gradient(#b4763a,#8a5426);padding:10px}
#lureSheet .lea::before{content:'';position:absolute;inset:5px;border-radius:9px;border:1px dashed rgba(232,207,152,.6);pointer-events:none}
#lureSheet .lh{position:relative;display:flex;align-items:center;height:36px;padding:0 2px 0 4px}
#lureSheet .lh h2{margin:0 0 0 6px;font:24px/1 ${BREE};color:#2b1a10}
#lureSheet .lh .g{width:22px;height:22px}
#lureSheet .lh .x{position:absolute;right:-2px;top:-1px;width:36px;height:36px;border:0;padding:0;background:url(${FISHING_UI.CLOSE}) center/contain no-repeat;cursor:pointer}
#lureSheet .lsub{margin:2px 6px 6px;font:700 12px Georgia,serif;color:#3a2210}
#lureSheet .grid{display:grid;grid-template-columns:repeat(5,1fr);gap:8px 3px;padding:10px 4px 8px;border-radius:11px;border:1.3px solid #7a5a2e;background:linear-gradient(#f4e8c8,#e6d4a8)}
#lureSheet .lt{position:relative;display:flex;flex-direction:column;align-items:center;gap:1px;cursor:pointer}
#lureSheet .lt .tile{position:relative;width:52px;height:52px;border-radius:12px;box-sizing:border-box;border:2.5px solid #c19443;box-shadow:0 0 0 1px #2b1a10,inset 0 0 0 1px #2b1a10;background:radial-gradient(circle at 50% 42%,#4a8a7e,#12302f 72%);display:flex;align-items:center;justify-content:center}
#lureSheet .lt .tile img.ic{width:44px;height:44px;object-fit:contain}
#lureSheet .lt .nm{font:11px/1.1 ${BREE};color:#2b1a10;white-space:nowrap;margin-top:3px}
#lureSheet .lt .lv{font:700 10px/1.2 Georgia,serif;color:#5f4a33}
#lureSheet .lt.sel .tile{border-color:#7ff3e8;box-shadow:0 0 0 1.5px #1e4d48,0 0 10px 2px rgba(127,243,232,.85),inset 0 0 0 1px #1e4d48}
#lureSheet .lt.sel .ck{position:absolute;right:-6px;top:-6px;width:20px;height:20px;border-radius:50%;background:#2c7f74;border:1.5px solid #2b1a10;color:#fff;font:700 13px/18px system-ui;text-align:center}
#lureSheet .lt.lock .tile{background:radial-gradient(circle at 50% 42%,#4a4a44,#1e1e1c 72%);border-color:#8a7a5a}
#lureSheet .lt.lock .tile img.ic{filter:grayscale(1) brightness(.55);opacity:.8}
#lureSheet .lt.lock .tile .pl{position:absolute;left:50%;top:50%;width:22px;height:22px;transform:translate(-50%,-50%)}
#lureSheet .lt.lock .nm{color:#6b5a45}
#lureSheet .lt.lock .lv{color:#a33a2a}
#lureSheet .lt.pick .tile{outline:2.5px dashed #ffd46b;outline-offset:2px}
#lureSheet .det{display:flex;gap:10px;margin-top:9px;padding:10px;border-radius:11px;border:1.3px solid #7a5a2e;background:linear-gradient(#f4e8c8,#e6d4a8)}
#lureSheet .det .big{flex:none;width:72px;height:72px;border-radius:14px;box-sizing:border-box;border:3px solid #c19443;box-shadow:0 0 0 1px #2b1a10;background:radial-gradient(circle at 50% 42%,#4a8a7e,#12302f 72%);display:flex;align-items:center;justify-content:center}
#lureSheet .det .big img{width:62px;height:62px;object-fit:contain}
#lureSheet .det .big.lock img{filter:grayscale(.7) brightness(.7)}
#lureSheet .det .tx{flex:1;min-width:0}
#lureSheet .det .n{font:18px/1.15 ${BREE}}
#lureSheet .det .k{font:700 12px Georgia,serif;color:#5f4a33;margin:1px 0 5px}
#lureSheet .det .od{display:flex;flex-wrap:wrap;gap:5px}
#lureSheet .chip{display:inline-flex;align-items:center;gap:4px;height:21px;padding:0 7px;border-radius:6px;background:#fff8ea;border:.9px solid #b9996a;color:#2b1a10;font:700 12px Georgia,serif;white-space:nowrap}
#lureSheet .chip.r{background:#dff5f1;border-color:#4fa99c}#lureSheet .chip.s{background:#fff1c9;border-color:#c9a24a}
#lureSheet .btns{display:flex;gap:10px;margin-top:9px}
#lureSheet button.imB{flex:1;height:42px;border-radius:12px;border:1px solid #2b1a10;color:#fff3df;font:16px ${BREE};box-shadow:0 2px 3px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,240,200,.18);cursor:pointer}
#lureSheet button.teal{background:linear-gradient(#3b9a8c,#1e5f56)}
#lureSheet button.brown{background:linear-gradient(#6a4428,#3e2412)}
#lureSheet button[disabled]{opacity:.5;filter:grayscale(.5);cursor:default}
#lureSheet .det .fav{display:flex;flex-wrap:wrap;align-items:center;gap:2px 7px;margin:2px 0 6px;font:700 11.5px Georgia,serif;color:#3a2210}
#lureSheet .det .fav b{font:700 11.5px Georgia,serif;color:#5f4a33}
#lureSheet .det .fav span{display:inline-flex;align-items:center;gap:2px;white-space:nowrap}
#lureSheet .det .fav img{width:22px;height:17px;object-fit:contain}
`; })();
const FishingUI = (() => {
  const Q = FISHING_UI, T = Q.TEXT, C = FISHING_CFG;
  const U = { bar: null, paint: null, call: null, sig: '', raf: 0, poll: 0, pick: null, sheet: null, dim: null, ph: null, bang: 0, reel: 0, pend: null };
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fmt = (n) => Math.round(n || 0).toLocaleString('en-US');
  const fishSrc = (sp) => Q.FISH.replace('{id}', encodeURIComponent(sp));
  const lureSrc = (id) => Q.LURE.replace('{id}', encodeURIComponent(id));
  const lureSet = (id) => [1, 2, 3].map((k) => Q.LURE_PT.replace('{id}', encodeURIComponent(id)).replace('{k}', k) + ' ' + k + 'x').join(', ');
  const lureImg = (id, cls) => `<img${cls ? ` class="${cls}"` : ''} src="${Q.LURE_PT.replace('{id}', encodeURIComponent(id)).replace('{k}', 1)}" srcset="${lureSet(id)}" alt="" draggable="false">`;
  const G = (src, cls) => `<img${cls ? ` class="${cls}"` : ''} src="${src}" alt="" draggable="false">`;
  const fishName = (sp) => (typeof FishFood !== 'undefined' && FishFood.SP[sp] ? FishFood.SP[sp].name : sp);
  const fire = (n, d) => { try { window.dispatchEvent(new CustomEvent(n, { detail: d })); } catch (e) {} };
  function css() { if (document.getElementById('fishingUiCss')) return; const s = document.createElement('style'); s.id = 'fishingUiCss'; s.textContent = FISHING_UI_CSS; document.head.appendChild(s); }
  const host = () => document.getElementById('cityWrap') || document.body;
  const stopEv = (el) => { for (const e of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'wheel']) el.addEventListener(e, (ev) => ev.stopPropagation(), { passive: true }); };
  const playOk = () => typeof Explore !== 'undefined' && Explore.on && (!Explore.playHudOk || Explore.playHudOk());

  // ---- where the HUD should be: fishing by hand, or standing at a spot with no idle task running
  function state() { if (typeof Fishing === 'undefined') return null; const a = Fishing.active(); if (a) return { run: true, site: a.site, dock: a.dock, a };
    if (Fishing.idleMain && Fishing.idleMain()) return null; if (typeof IdleCombat !== 'undefined' && IdleCombat.main && IdleCombat.main()) return null;
    const w = Fishing.where(); if (!w) return null;
    if (w.dock != null) return null; // Dominic t1067u: the Cast button does not show while she is on the deck; it only appears in fish view (active(), above) or at a non-dock site
    return { run: false, site: w.site, dock: w.dock }; }
  const siteName = (id) => (C.SITES[id] ? C.SITES[id].name : id);
  const nowTxt = (ph, B, t) => { const b = B.find((q) => q.id === ph); if (!b) return ''; const left = Math.max(0, b.at + b.s - t).toFixed(1); return (T.now[ph] || '').replace('{s}', left); };
  function cycleTxt() { const r = Fishing.rod(), c = Fishing.cycle(r.speed || 1), cs = Math.abs(c - Math.round(c)) < 0.05 ? String(Math.round(c)) : c.toFixed(1);
    const g = r.grade ? r.grade[0].toUpperCase() + r.grade.slice(1) : '—'; return T.cycle.replace('{c}', cs).replace('{rod}', g).replace('{x}', (r.speed || 0).toFixed(2)); }
  const strN = () => (typeof FishFood !== 'undefined' ? FishFood.count() : 0);
  const strImg = () => { const L = typeof FishFood !== 'undefined' ? FishFood.st() : null, q = L && L.stringer.length ? L.stringer[L.stringer.length - 1] : null; return q ? `<img src="${fishSrc(q.sp)}" alt="">` : G(Q.G_FISH); };
  function barHTML(s) { const L = Fishing.level(), ph = s.run ? s.a.phase : null, B = Fishing.beats(Fishing.rod().speed || 1), i = ph ? B.findIndex((b) => b.id === ph) : -1, hot = ph === 'bite';
    const seg = B.map((b, k) => `<b class="${k < i ? 'done' : k === i ? 'on' + (hot ? ' hot' : '') : ''}" style="width:${Q.BEAT_W[b.id]}px" data-beat="${b.id}">${k === i ? '<i></i>' : ''}</b>`).join('');
    const labs = B.map((b, k) => `<span class="${k === i ? 'on' + (hot ? ' hot' : '') : ''}" style="width:${Q.BEAT_W[b.id]}px">${b.id === 'wait' || k === i ? Q.BEAT_LAB[b.id] : ''}</span>`).join('');
    const lu = Fishing.lure(), lname = (Fishing.LURE[lu] || {}).name || lu;
    return `<div class="hd"><div class="t">${G(Q.G_FISH)}${esc(T.title.replace('{site}', siteName(s.site)))}</div><span class="lvp">${T.lv.replace('{n}', L)}</span></div>`
      + `<div class="beats">${seg}</div><div class="blabs">${labs}</div><div class="brow"><span class="now${hot ? ' hot' : ''}"></span><span class="cyc">${esc(cycleTxt())}</span></div>`
      + `<div class="imChips"><span class="chip lure" data-fa="lure">${lureImg(lu)}${esc(lname)}<span class="dn">▼</span></span><span class="chip str" data-fa="stringer">${strImg()}${esc(T.stringer.replace('{n}', strN()))}</span><span class="chip" data-fa="spot">${T.spot}<span class="dn">▼</span></span></div>`
      + `<div class="act"><button class="imB ${s.run ? 'stop' : 'cast'}" data-fa="${s.run ? 'stop' : 'cast'}">${s.run ? T.stop : T.cast}</button></div>`; }
  function ensure() { css(); const h = host();
    if (!U.bar || !U.bar.isConnected) { const b = U.bar = document.createElement('div'); b.id = 'fishBar'; h.appendChild(b); stopEv(b); b.addEventListener('click', onBar); }
    if (!U.call || !U.call.isConnected) { const c = U.call = document.createElement('div'); c.id = 'fishCall'; h.appendChild(c); }
    if (!U.paint || !U.paint.isConnected) { h.insertAdjacentHTML('beforeend', `<svg id="fishPaint" xmlns="http://www.w3.org/2000/svg"><defs><filter id="fpGl"><feGaussianBlur stdDeviation="1.6"/></filter><filter id="fpRough" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.15"/></filter><pattern id="fpGrain" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="none"/><circle cx="1" cy="1" r=".55" fill="#1e4d48" opacity=".35"/><circle cx="3" cy="2.6" r=".45" fill="#bff7ef" opacity=".35"/></pattern><clipPath id="fpClip"><rect x="-14" y="-18" width="28" height="24"/></clipPath></defs><g id="fpG"></g></svg>`); U.paint = document.getElementById('fishPaint'); }
    ensureInput(); }
  function onBar(e) { const b = e.target.closest('[data-fa]'); if (!b) return; e.stopPropagation(); const a = b.dataset.fa, s = state();
    if (a === 'stop') { Fishing.stopActive('stop'); return tick(); }
    if (a === 'cast') { if (s) Fishing.startActive(s.site); return tick(); }
    if (a === 'lure') return picker();
    if (a === 'stringer' && typeof StringerMenu !== 'undefined') return StringerMenu.open(); // (Dominic 4 Dec) the Stringer chip opens the Stringer menu
    if (a === 'spot' && typeof IdleMenu !== 'undefined') { IdleMenu.open(); IdleMenu.select('c'); IdleMenu.view('flist'); } }
  // ---- per tick: show / hide, rebuild on a state change, then live numbers
  // (Art dev_check_v1 idle_btn_wait) the HUD Idle button belongs in every beat: a reveal overlay hides it, so re-check the HUD at each beat change
  const hudRefresh = () => { try { if (typeof Explore !== 'undefined' && Explore.drillHud) Explore.drillHud(); } catch (e) { console.error(e); } };
  function tick() { const s = playOk() ? state() : null; ensure();
    if (!s) { setInput(false); if (U.bar.classList.contains('on')) { U.bar.classList.remove('on'); U.call.classList.remove('on'); U.paint.querySelector('#fpG').innerHTML = ''; U.sig = ''; } if (!(typeof FishRig !== 'undefined' && FishRig.active())) stopRaf(); return; }
    const sig = [s.run ? 1 : 0, s.site, s.run ? s.a.phase : '', Fishing.lure(), Fishing.level(), Fishing.rod().grade, strN()].join('|');
    if (sig !== U.sig) { const ph0 = U.ph; U.sig = sig; U.ph = s.run ? s.a.phase : ''; U.bar.innerHTML = barHTML(s); U.bar.classList.add('on'); callout(s); if (ph0 !== U.ph) hudRefresh(); }
    setInput(!!s.run); live(s); if (s.run || (typeof FishRig !== 'undefined' && FishRig.active())) startRaf(); else { stopRaf(); U.paint.querySelector('#fpG').innerHTML = ''; } } /* (the idle fishing path runs FishRig with no active session: the rig keeps painting) */
  function callout(s) { const ph = s.run ? s.a.phase : null; U.call.className = ''; if (ph === 'bite') { U.call.textContent = T.callBite; U.call.className = 'on hot'; } else if (ph === 'reel') { U.call.textContent = T.callReel; U.call.className = 'on'; } }
  function live(s) { const now = U.bar.querySelector('.now'); if (!s.run) { if (now) now.textContent = ''; return; } const B = Fishing.beats(Fishing.rod().speed || 1), b = B.find((q) => q.id === s.a.phase), i = U.bar.querySelector('.beats b.on i');
    if (b && i) i.style.width = Math.round(Math.max(0, Math.min(1, (s.a.t - b.at) / Math.max(0.001, b.s))) * 100) + '%'; if (now) now.textContent = nowTxt(s.a.phase, B, s.a.t); }
  const startRaf = () => { if (!U.raf) U.raf = requestAnimationFrame(frame); };
  const stopRaf = () => { if (U.raf) cancelAnimationFrame(U.raf); U.raf = 0; };
  // one loop while a catch's rig is live (active fishing, or the idle path via FishRig): the rod's bend every frame, and the line + lure paint
  function frame() { U.raf = 0; const s = playOk() ? state() : null, N = typeof FishRig !== 'undefined' ? FishRig.now() : null; if ((!s || !s.run) && !N && !(U.bamt > 1e-4)) { rigTick(null); return tick(); }
    if (s && s.run) live(s); try { rigTick(N); } catch (e) {} try { const ps = s && s.run ? s : N ? ((w) => (w ? { site: w.site, dock: w.dock, run: false } : null))(Fishing.where()) : null; if (ps && playOk()) paint(ps, N); else { U.why = 'noPs'; U.paint.querySelector('#fpG').innerHTML = ''; } } catch (e) { U.err = String(e && e.stack || e); } U.raf = requestAnimationFrame(frame); }
  window.addEventListener('hd:fishrig', () => startRaf());

  // ---- camera + tap-away while the fish view is on (Dominic 4 Dec): after a cast, #fishPaint's full-screen SVG (filters, the line and bobber)
  // sat over #cityCanvas and swallowed pinch / drag / wheel on iPhone Safari, so the follow camera could not zoom or turn. A transparent HTML
  // layer (#fishInput) takes those gestures while she fishes: one-finger drag orbits, pinch or wheel zooms, a short tap on empty ground ends
  // the view (Stop does the same). A camera drag is never a hook / reel or away tap. HUD chips, Idle and Stop sit above this layer. She does
  // not walk or map-travel until the view has ended (Explore.goTo / ExMap.travelTo).
  const FI = { el: null, pts: new Map(), g: null, TAP: 8, TAP_MS: 600 };
  function ensureInput() { if (FI.el && FI.el.isConnected) return FI.el; const el = FI.el = document.createElement('div'); el.id = 'fishInput'; host().appendChild(el);
    el.addEventListener('pointerdown', fiDown); el.addEventListener('pointermove', fiMove); el.addEventListener('pointerup', fiUp); el.addEventListener('pointercancel', fiUp);
    el.addEventListener('wheel', fiWheel, { passive: false }); return el; }
  function setInput(on) { ensureInput(); FI.el.classList.toggle('on', !!on); if (!on) { FI.pts.clear(); FI.g = null; } }
  const fiPinch = () => { const p = [...FI.pts.values()]; return p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0; };
  function fiDown(e) { if (!FI.el.classList.contains('on')) return; e.stopPropagation(); try { FI.el.setPointerCapture(e.pointerId); } catch (x) {}
    FI.pts.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now() }); FI.g = FI.pts.size === 1 ? { tap: true } : { tap: false, d: fiPinch() }; }
  function fiMove(e) { const p = FI.pts.get(e.pointerId); if (!p) return; e.stopPropagation(); const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (FI.pts.size === 1) { if (Math.hypot(p.x - p.x0, p.y - p.y0) > FI.TAP && FI.g) FI.g.tap = false; if (FI.g && !FI.g.tap && typeof Explore !== 'undefined') Explore.orbit(dx, dy); }
    else if (FI.g && FI.g.d) { FI.g.tap = false; const d = fiPinch(); if (typeof Explore !== 'undefined') Explore.zoom(d / Math.max(1, FI.g.d)); FI.g.d = d; } }
  function fiUp(e) { const p = FI.pts.get(e.pointerId); FI.pts.delete(e.pointerId); e.stopPropagation();
    if (p && FI.g && FI.g.tap && !FI.pts.size && e.type === 'pointerup' && performance.now() - p.t0 < FI.TAP_MS) { if (!hitFx(p.x, p.y)) Fishing.stopActive('away'); }
    if (!FI.pts.size) FI.g = null; }
  function fiWheel(e) { if (!FI.el.classList.contains('on')) return; e.preventDefault(); e.stopPropagation(); if (typeof Explore !== 'undefined') Explore.zoom(Math.exp(-e.deltaY * 0.0015)); }
  function hitFx(/* cx, cy */) { return null; } /* hook / reel hits would be tested here; a drag never reaches this */

  // ---- the line + bobber (Art's v1.1 paint-over, drawn live): world points projected to the screen each frame
  const WS = () => (typeof FishSites !== 'undefined' ? FishSites.WS : 6.35);
  // M3.project gives px in the map canvas (#city3d); the paint layer can sit elsewhere in the page, so shift by the two boxes' offset
  const scr = (x, y, up, abs) => { if (typeof M3 === 'undefined' || !M3.project) return null; const p = M3.project(x, y, up, abs); if (!(p && p[0] > -999)) return null; const cv = document.getElementById('city3d'), sv = U.paint;
    if (cv && sv && sv.isConnected) { const a = cv.getBoundingClientRect(), b = sv.getBoundingClientRect(); return [p[0] + a.left - b.left, p[1] + a.top - b.top]; } return p; };
  // the rod in her right hand (her pose, the two-handed hold, the bend under load all included); null when no rod is built in her hand
  const _V = () => (typeof THREE !== 'undefined' ? new THREE.Vector3() : null);
  function rodObj() { try { const rg = typeof CharView !== 'undefined' ? CharView.rig : null, o = rg && rg.built && rg.built.swords && rg.built.swords.R; return o && o.userData.rod && o.visible && typeof Rods !== 'undefined' ? o : null; } catch (e) { return null; } }
  function tipWorld(o) { try { o.updateWorldMatrix(true, false); return o.localToWorld(Rods.pointAt(o, C.RIG.TIP_U)); } catch (e) { return null; } }
  // where the catch is fished: the old far landing point (map x, y: the dock's DOCK_U / DOCK_V, or the crevice's lip) = the distance the casts are a third of, and the water / cloud height at any point
  function ground(s) { const w = WS();
    if (s.dock != null && typeof FishDocks !== 'undefined') { const d = (FishDocks.list() || [])[s.dock]; if (!d) return null; const a = FishDocks.world(d, Q.DOCK_U, Q.DOCK_V, 0); let bd = null; try { bd = typeof CreviceMist !== 'undefined' && CreviceMist.band ? CreviceMist.band() : null; } catch (e) {}
      const ly = bd && bd.layers.find((q) => q.id === Q.DOCK_LAYER), Y = ly ? ly.top : bd ? bd.cloudTop : d.h0 - 60 * w; return { far: [a[0], a[2]], Y: () => Y }; }
    if (typeof FishSites !== 'undefined') { const S0 = FishSites.get(s.site), h = Explore.here(); if (!S0 || !h) return null; const q = spineAt(S0, h[0], h[1]), dx = h[0] - q[0], dy = h[1] - q[1], dd = Math.hypot(dx, dy) || 1, inn = Math.max(0, S0.hw - Q.CAST_IN_M * w), dn = -(1.6 + S0.depth * w * Q.SEA_DZ);
      return { far: [q[0] + dx / dd * inn, q[1] + dy / dd * inn], Y: (x, y) => M3.meshH(x, y) + dn }; }
    return null; }
  const _cl = (x, a, b) => Math.max(a, Math.min(b, x)), _ss = (x) => x * x * (3 - 2 * x);
  /* the rig's world points for this frame: the rod tip, the lure (cast: hanging from the tip, then flying to its landing; retrieve: sliding back toward her; hook + fight: close in, darting left and right) and her hand. All in the map's
     world (x, height, z = map y) so the line stays right from any camera angle. The landing comes from FishRig (a random angle and distance, never twice the same), her position and her facing (CharView.st.gnd.face): a third of the old distance out. */
  function rigWorld(s, N) { const h = Explore.here(), gr = ground(s), o = rodObj(); if (!h || !gr || !o) return null; const w = WS(), R = C.RIG, tip = tipWorld(o); if (!tip) return null; const gnd = CharView.st.gnd, base = gnd && isFinite(gnd.face) ? gnd.face : Math.atan2(gr.far[0] - h[0], gr.far[1] - h[1]);
    const d0 = Math.hypot(gr.far[0] - h[0], gr.far[1] - h[1]) || 20 * w, ang = base + N.land.a * Math.PI / 180, Ld = d0 * R.SPREAD.DIST_FRAC * N.land.k, lx = h[0] + Math.sin(ang) * Ld, ly = h[1] + Math.cos(ang) * Ld, Yw = (x, y) => gr.Y(x, y);
    const L = _V().set(lx, Yw(lx, ly), ly), nx = h[0] + Math.sin(base) * R.NEAR_M * w, ny = h[1] + Math.cos(base) * R.NEAR_M * w, Nr = _V().set(nx, Yw(nx, ny), ny), px = Math.cos(base), py = -Math.sin(base), sR = o.getWorldScale(_V()).y, K = C.CAST;
    const lure = _V(), now = performance.now() / 1000; let air = false, slack = 1, lat = 0;
    if (N.part === 'cast') { const hang = _V().copy(tip); hang.y -= K.HANG_ROD * Rods.CFG.L * sR; if (!U.lg || N.ct < 0.05) U.lg = hang.clone(); else U.lg.lerp(hang, K.LAG); const ct = N.ct;
      if (ct < K.RELEASE_S) { lure.copy(U.lg); U.rel = lure.clone(); } else { const fl = _cl((ct - K.RELEASE_S) / K.FLY_S, 0, 1), e = 1 - Math.pow(1 - fl, 2), R0 = U.rel || tip; lure.lerpVectors(R0, L, e); lure.y += K.ARC_FRAC * R0.distanceTo(L) * 4 * e * (1 - e); air = fl < 1; slack = air ? 0.15 : 1; N.fl = fl; } }
    else { let ret = 0; if (N.part === 'retrieve') ret = N.rp * R.IN_FRAC; else ret = R.IN_FRAC + (R.FIGHT.NEAR_FRAC - R.IN_FRAC) * (N.part === 'fight' ? N.fp : 0) + (N.part === 'reveal' ? R.FIGHT.NEAR_FRAC - R.IN_FRAC : 0); ret = _cl(ret, 0, 1);
      lure.lerpVectors(L, Nr, ret); if (N.part === 'retrieve') lat = Math.sin(now * Math.PI * 2 * R.RETRIEVE.WOBBLE_HZ + 1.7) * R.RETRIEVE.WOBBLE_M * w * (1 - ret * 0.5); else if (N.part === 'fight') lat = N.dart * R.FIGHT.DART_M * w; else if (N.part === 'hook') lat = 0;
      lure.x += px * lat; lure.z += py * lat; lure.y = Yw(lure.x, lure.z) + (N.part === 'fight' ? Math.abs(N.dart) * 0.25 * w : 0); slack = N.part === 'retrieve' ? 1 - N.tension : 0; }
    U.lureW = lure.clone(); return { tip, lure, air, slack, sR, o, hand: h }; }
  function anchors(s, N) { const h = Explore.here(); if (!h) return null; const w = WS(); let deck = null; try { deck = typeof FishDocks !== 'undefined' ? FishDocks.deckAt(h[0], h[1]) : null; } catch (e) {}
    const hand = deck != null ? scr(h[0], h[1], deck + Q.HAND_M * w, true) : scr(h[0], h[1], Q.HAND_M * w), W = rigWorld(s, N); if (!hand || !W) return null;
    const T = scr(W.tip.x, W.tip.z, W.tip.y, true), Lp = scr(W.lure.x, W.lure.z, W.lure.y, true); return T && Lp ? { hand, tip: T, lure: Lp, air: W.air, slack: W.slack, W } : null; }
  function spineAt(s, x, y) { const dx = s.bx - s.ax, dy = s.by - s.ay, l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (y - s.ay) * dy) / l2)) : 0; return [s.ax + dx * t, s.ay + dy * t]; }
  /* the rod bends toward the line under load (Rods.bend: FishRig tension -> the tip bend in m, FISHING_CFG.RIG.RETRIEVE / HOOK / FIGHT), eased so it flexes rather than jumps; the bend's direction is the lure's, in the rod's own frame
     (its +z is the eyes' side, up when she holds it; down toward the water is -z). Runs every frame the rig is live, and eases the rod straight again after. */
  function rigTick(N) { const o = rodObj(); if (!o) return; const R = C.RIG, now = performance.now(), dt = Math.min(0.1, (now - (U.bt || now)) / 1000); U.bt = now; let tgt = 0;
    if (N) { if (N.part === 'retrieve') tgt = R.RETRIEVE.BEND * (0.4 + N.tension); else if (N.part === 'hook') tgt = R.HOOK.BEND * _ss(_cl(N.ht / R.HOOK.SET_S, 0, 1)); else if (N.part === 'fight') tgt = R.FIGHT.BEND + R.FIGHT.BEND_PULSE * (N.tension - 0.85) / 0.15; }
    const ease = _cl(dt * (tgt > (U.bamt || 0) ? R.BEND_IN : R.BEND_OUT), 0, 1); U.bamt = (U.bamt || 0) + (tgt - (U.bamt || 0)) * ease; if (U.bamt < 1e-4 && !tgt) { U.bamt = 0; }
    let dx = U.bdx ?? 0, dz = U.bdz ?? -1; const tip = tipWorld(o); if (tip && U.lureW && N) { const v = U.lureW.clone().sub(tip), q = o.getWorldQuaternion(new THREE.Quaternion()).invert(); v.applyQuaternion(q); const l = Math.hypot(v.x, v.z); if (l > 1e-6) { const k = _cl(dt * 10, 0, 1); dx += (v.x / l - dx) * k; dz += (v.z / l - dz) * k; } }
    U.bdx = dx; U.bdz = dz; if (U.bamt > 0 || (o.userData.bnd && o.userData.bnd.amt)) Rods.bend(o, U.bamt, dx, dz); }
  const line = (d, w) => `<path d="${d}" fill="none" stroke="#7ff3e8" stroke-width="${(w || 1.4) + 2.4}" opacity=".35" filter="url(#fpGl)"/><path d="${d}" fill="none" stroke="#dffcf6" stroke-width="${w || 1.4}" stroke-linecap="round"/>`;
  // the line's end: a small lure (no float): a tiny amber teardrop with a glint, always drawn at the line's end
  const lureSvg = (x, y, ang) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(0)})"><circle r="${(C.RIG.LURE_R * 2.2).toFixed(1)}" fill="#ffd46b" opacity=".28" filter="url(#fpGl)"/><path d="M0 ${(-C.RIG.LURE_R * 1.2).toFixed(1)} Q${(C.RIG.LURE_R).toFixed(1)} 0 0 ${(C.RIG.LURE_R * 1.6).toFixed(1)} Q${(-C.RIG.LURE_R).toFixed(1)} 0 0 ${(-C.RIG.LURE_R * 1.2).toFixed(1)}Z" fill="#ffcf5a" stroke="#5b3a12" stroke-width=".8"/><circle cx="${(-C.RIG.LURE_R * 0.3).toFixed(1)}" cy="${(-C.RIG.LURE_R * 0.4).toFixed(1)}" r=".7" fill="#fff6d0"/></g>`;
  const ripple = (x, y, n, o) => Array.from({ length: n }, (_, k) => `<ellipse cx="${x.toFixed(1)}" cy="${(y + 3).toFixed(1)}" rx="${((15 + k * 9) * C.RIG.RIPPLE_K).toFixed(1)}" ry="${((4 + k * 2.4) * C.RIG.RIPPLE_K).toFixed(1)}" fill="none" stroke="#f4fbff" stroke-width="1.3" opacity="${Math.max(0, (o || .8) - k * .22).toFixed(2)}"/>`).join('');
  const splash = (x, y) => `<g fill="#f4fbff" opacity=".95" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${C.RIG.RIPPLE_K}) translate(${(-x).toFixed(1)} ${(-y).toFixed(1)})"><circle cx="${x - 12}" cy="${y - 8}" r="2.2"/><circle cx="${x + 14}" cy="${y - 10}" r="2"/><circle cx="${x - 6}" cy="${y - 16}" r="1.6"/><circle cx="${x + 9}" cy="${y - 18}" r="1.5"/></g>`;
  const P = (p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
  // the line from the rod's tip to the lure: slack (retrieve, cast) sags under its own weight, taut (hook, fight) is nearly straight with a slight bow that follows the darts
  const lineD = (T, Lp, slack, bow) => { const mx = (T[0] + Lp[0]) / 2 + (bow || 0), my = (T[1] + Lp[1]) / 2 + C.RIG.SAG_PX * slack; return `M${P(T)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${P(Lp)}`; };
  function paint(s, N) { const g = U.paint.querySelector('#fpG'); if (!N || N.part === 'reveal') { g.innerHTML = ''; return; } const A = anchors(s, N); if (!A) { U.why = 'noAnchors'; g.innerHTML = ''; return; }
    const T = A.tip, Lp = A.lure, now = performance.now() / 1000; let svg = '';
    if (N.part === 'cast') { const ang = Math.atan2(Lp[0] - T[0], -(Lp[1] - T[1])) * 180 / Math.PI * 0; svg = line(lineD(T, Lp, A.slack, 0)) + lureSvg(Lp[0], Lp[1], ang) + (!A.air && N.fl >= 1 ? ripple(Lp[0], Lp[1], 2, 0.9 * (1 - _cl((N.ct - C.CAST.RELEASE_S - C.CAST.FLY_S) / 0.5, 0, 1))) : ''); }
    else if (N.part === 'retrieve') { svg = line(lineD(T, Lp, A.slack, 0), 1.4) + ripple(Lp[0], Lp[1], 1, 0.55) + lureSvg(Lp[0], Lp[1], 0); }
    else if (N.part === 'hook') { if (U.bang !== N.n) { U.bang = N.n; try { if (navigator.vibrate) navigator.vibrate(Q.HAPTIC_MS); } catch (e) {} }
      svg = line(lineD(T, Lp, 0, 0), 1.9) + ripple(Lp[0], Lp[1], 3, 0.95) + lureSvg(Lp[0], Lp[1], 0) + splash(Lp[0], Lp[1])
        + `<g transform="translate(${Lp[0].toFixed(1)} ${(Lp[1] - Q.BANG_UP).toFixed(1)})"><circle r="15" fill="#ffd46b" stroke="#2b1a10" stroke-width="2"/><text x="0" y="7" text-anchor="middle" font-family="Bree Serif, Georgia, serif" font-size="21" fill="#a8322a">!</text></g>`; }
    else { const x = Lp[0], y = Lp[1], m = Q.REEL_MARK, rot = (now * 360 * C.RIG.FIGHT.CRANK_HZ * 0.5) % 360, dir = Math.sign(N.dart) || 1;
      svg = line(lineD(T, Lp, 0, -N.dart * 6), 1.9) + ripple(x, y - 2, 2, 0.8)
        + `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${dir} 1)"><path d="M-8 -2 Q-2 -14 10 -10 Q4 -2 12 4 Q0 6 -8 -2 Z" fill="#5cc0b4" stroke="#1f4c4a" stroke-width="1.3"/><circle cx="-3" cy="-4" r="1.3" fill="#1f4c4a"/></g>` + lureSvg(x, y, 0)
        + `<g fill="#f4fbff"><circle cx="${(x - 10).toFixed(1)}" cy="${(y - 10).toFixed(1)}" r="1.8"/><circle cx="${(x + 12).toFixed(1)}" cy="${(y - 8).toFixed(1)}" r="1.6"/><circle cx="${(x - 4).toFixed(1)}" cy="${(y - 18).toFixed(1)}" r="1.3"/></g>`; }
    g.innerHTML = svg; }

  // ---- the catch: the reveal clip if FishReveal plays one, then (or else at once) the XP float + the one-line toast
  function landed(d) { const f = d.fish, gname = typeof FishFood !== 'undefined' ? FishFood.grade(f.g).name : f.g, w = typeof FishFood !== 'undefined' ? FishFood.fmtW(f.w) : String(f.w);
    const show = () => { ensure(); const h = host(); const t = document.createElement('div'); t.className = 'fishToast'; t.textContent = T.toast.replace('{fish}', fishName(f.sp)).replace('{w}', w).replace('{grade}', gname); h.appendChild(t); setTimeout(() => t.remove(), Q.TOAST_S * 1000);
      let at = null; try { const s = state(); const A = s ? anchors(s) : null; at = A ? A.hand : null; } catch (e) {} const r = h.getBoundingClientRect(), X = at ? at[0] + Q.XP_AT[0] : r.width / 2 - 40, Y = at ? at[1] + Q.XP_AT[1] : r.height / 2;
      const x = document.createElement('div'); x.className = 'fishXpf'; x.innerHTML = `${G(Q.G_XP)}${esc(T.xp.replace('{n}', fmt(d.xp)))}`; x.style.left = X + 'px'; x.style.top = Y + 'px'; h.appendChild(x);
      x.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(0)', opacity: 1, offset: 0.6 }, { transform: `translateY(-${Q.XP_RISE}px)`, opacity: 0 }], { duration: Q.XP_FLOAT_S * 1000, easing: 'ease-out', fill: 'forwards' }); setTimeout(() => x.remove(), Q.XP_FLOAT_S * 1000 + 50); };
    if (typeof FishReveal !== 'undefined' && FishReveal.open() && FishReveal.open().sp === f.sp) U.pend = show; else show(); }
  window.addEventListener('hd:fishcatch', (e) => { const d = e.detail; if (d && d.fish && d.mode === 'active') landed(d); });
  window.addEventListener('hd:fishreveal', (e) => { const p = e.detail && e.detail.phase; if ((p === 'close' || p === 'fail') && U.pend) { const f = U.pend; U.pend = null; f(); } });
  window.addEventListener('hd:fishing', () => tick());
  window.addEventListener('hd:fishlure', () => { U.sig = ''; tick(); });

  // ---- the lure picker v1.2
  function pickerHTML() { const L = Fishing.lures(), lv = Fishing.level(), cur = Fishing.lure(), pick = U.pick || cur, u = L.find((x) => x.id === pick) || L[0], one = (p) => Math.round(100 / p);
    const tile = (x) => { const lock = !x.unlocked, sel = x.id === cur, pk = x.id === pick && !sel;
      return `<div class="lt${sel ? ' sel' : ''}${lock ? ' lock' : ''}${pk ? ' pick' : ''}" data-lu="${x.id}"><div class="tile">${lureImg(x.id, 'ic')}${lock ? G(Q.G_LOCK, 'pl') : ''}${sel ? '<span class="ck">✓</span>' : ''}</div><div class="nm">${esc(x.name)}</div><div class="lv">${T.lv.replace('{n}', x.level)}</div></div>`; };
    const lock = !u.unlocked, sel = u.id === cur;
    const btn = sel ? `<button class="imB teal" disabled>${T.inUse}</button>` : lock ? `<button class="imB teal" disabled>${T.lock.replace('{n}', u.level)}</button>` : `<button class="imB teal" data-lu-act="use">${esc(T.use.replace('{n}', u.name))}</button>`;
    return `<div class="lea"><div class="lh">${G(Q.G_FISH, 'g')}<h2>${T.lures}</h2></div>`
      + `<div class="lsub">${esc(T.lureSub.replace('{n}', lv))}</div><div class="grid">${L.map(tile).join('')}</div>`
      + `<div class="det"><div class="big${lock ? ' lock' : ''}">${G(lureSrc(u.id))}</div><div class="tx"><div class="n">${esc(u.name)}</div>${lock ? `<div class="k"><span style="color:#a33a2a">${T.needs.replace('{n}', u.level)}</span></div>` : ''}`
      + `<div class="fav"><b>${T.favours}</b>${u.fav.map((f) => `<span>${G(fishSrc(f))}${esc(fishName(f))}</span>`).join('')}</div><div class="od"><span class="chip r">${T.rare.replace('{n}', one(u.odds[1]))}</span><span class="chip s">${T.sup.replace('{n}', one(u.odds[2]))}</span></div></div></div>`
      + `<div class="btns"><button class="imB brown" data-lu-act="close">${T.close}</button>${btn}</div></div>`; }
  function picker(pick) { css(); U.pick = pick || null; if (!U.sheet) { const d = U.dim = document.createElement('div'); d.id = 'lureDim'; const s = U.sheet = document.createElement('div'); s.id = 'lureSheet'; s.setAttribute('role', 'dialog'); s.setAttribute('aria-label', T.lures);
      for (const el of [d, s]) { stopEv(el); document.body.appendChild(el); } d.addEventListener('click', (e) => { e.stopPropagation(); closePicker(); }); s.addEventListener('click', onSheet); }
    U.sheet.innerHTML = pickerHTML(); return true; }
  function onSheet(e) { e.stopPropagation(); const a = e.target.closest('[data-lu-act]'); if (a) { if (a.dataset.luAct === 'close') return closePicker(); if (a.dataset.luAct === 'use') { const r = Fishing.setLure(U.pick || Fishing.lure()); U.pick = null; if (U.sheet) U.sheet.innerHTML = pickerHTML(); return r; } }
    const t = e.target.closest('[data-lu]'); if (t) { U.pick = t.dataset.lu; U.sheet.innerHTML = pickerHTML(); } }
  function closePicker() { if (U.sheet) U.sheet.remove(); if (U.dim) U.dim.remove(); U.sheet = U.dim = null; U.pick = null; fire('hd:fishlure', { closed: true }); return true; }
  U.poll = setInterval(() => { try { tick(); } catch (e) {} }, 250);
  return { picker, closePicker, hud: tick, hit: hitFx, fishSrc, lureSrc, lureSet, lureImg, fishName, get st() { return U; } };
})();

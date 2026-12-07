/* ---------- ALCHEMY sheet + HUD button. Layout v8 §2 is the whole player view: ONE lantern meter (lumen blue, now / max), ONE net number (+0.4/min) with a clock when it is negative (58m), each circle with its own drain
   (the strained x1.5 drain on the extra ones) and a dismiss tap, Lumen food in the pack showing +N. No explanatory text. Art's approved pieces: skill icon, btn_alchemy_menu / cast / dismiss, ui_lantern_*, ui_sigil_*, ui_glyph_*,
   circle tier icons, every item icon. TEMP until Art's sheet pass (ART_NEEDS.md §2): the frame is the Cooking sheet's leather / cream look.
   Clicks (data-al): role (data-k) | pick (data-k = recipe) | tier (data-k = rank) | cast | dismiss (data-k = role) | make | stop | use (data-k = item) | coat (data-k = item, data-h = L|R) | place / recall (data-k = slot) | close.
   API: open(role?) close() isOpen() hud(show) render(). ---------- */
const AlchemyUI = (() => {
  const C = ALCHEMY_CFG, T = C.TEXT, A = C.ART, ID = 'alcUI', esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const M = { on: false, role: 'craft', sel: {}, tier: {}, el: null, hud: null, tm: 0, sig: '' };
  const ui = (k) => A.UI.replace('{id}', k), btn = (k, s) => A.BTN.replace('{k}', k).replace('{s}', s), cic = (k) => A.CIRCLE_ICON.replace('{k}', k);
  const f1 = (n) => (Math.abs(n) >= 100 ? Math.round(n) : Math.round(n * 10) / 10).toString();
  const unlockAt = { craft: 1, coat: 25, fire: 25, teleport: 25, super: 70 };
  const CSS = `#${ID}{position:fixed;inset:0;z-index:56;display:none;font:13px Georgia,serif;color:#2b1a10;-webkit-user-select:none;user-select:none}#${ID}.on{display:block}
#${ID} .dim{position:absolute;inset:0;background:rgba(4,8,12,.38)}
#${ID} .sh{position:absolute;left:8px;right:8px;max-width:374px;margin:0 auto;bottom:calc(6px + env(safe-area-inset-bottom));top:calc(64px + env(safe-area-inset-top));box-sizing:border-box;border-radius:20px;border:1.6px solid #2b1a10;padding:8px;background:linear-gradient(#1f5f5a,#0f2f2d);box-shadow:0 6px 18px rgba(0,0,0,.6)}
#${ID} .lea{position:relative;height:100%;box-sizing:border-box;border-radius:13px;border:1.4px solid #4a2a12;background:linear-gradient(#b4763a,#8a5426);padding:8px;display:flex;flex-direction:column;gap:6px}
#${ID} .hd{display:flex;align-items:center;gap:7px;height:40px}#${ID} .hd img.sk{width:34px;height:34px}#${ID} .hd h2{margin:0;font:22px/1 "Bree Serif",Georgia,serif}
#${ID} .hd .lv{margin-left:auto;font:700 12px Georgia,serif;background:rgba(244,232,200,.55);border:1px solid #7a5a2e;border-radius:8px;padding:2px 7px}
#${ID} .hd .x{width:36px;height:36px;border:0;background:url(assets/ui/icons/btn_close_idle.webp) center/contain no-repeat;cursor:pointer}
#${ID} .lan{display:flex;align-items:center;gap:6px;padding:4px 6px;border-radius:11px;border:1.3px solid #7a5a2e;background:linear-gradient(#f4e8c8,#e6d4a8)}
#${ID} .lan img{width:30px;height:30px}#${ID} .bar{position:relative;flex:1;height:18px;border-radius:9px;background:#12302f;border:1.2px solid #2b1a10;overflow:hidden}
#${ID} .bar i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#8ff8f0,#3ff0e4 60%,#1fb5ab)}#${ID} .bar b{position:absolute;inset:0;text-align:center;font:700 11px/16px system-ui;color:#fff;text-shadow:0 1px 2px #000}
#${ID} .net{font:700 12px system-ui;min-width:58px;text-align:right}#${ID} .net.neg{color:#a33a2a}#${ID} .net.pos{color:#1e6d64}#${ID} .clk{font:700 11px system-ui;color:#a33a2a}
#${ID} .cir{display:flex;flex-wrap:wrap;gap:5px}#${ID} .cr{display:flex;align-items:center;gap:4px;padding:2px 4px 2px 3px;border-radius:9px;background:rgba(18,48,47,.85);color:#e8fffb;font:700 11px system-ui}
#${ID} .cr img{width:24px;height:24px}#${ID} .cr .ds{width:30px;height:30px;border:0;padding:0;background:url(${btn('dismiss', 'idle')}) center/contain no-repeat;cursor:pointer}#${ID} .cr.st{outline:1.5px dashed #f08a2a}
#${ID} .tabs{display:flex;gap:4px}#${ID} .tb{flex:1;display:flex;flex-direction:column;align-items:center;gap:1px;padding:3px 0;border-radius:9px;border:1.3px solid #7a5a2e;background:#e6d4a8;font:700 10.5px Georgia,serif;cursor:pointer}
#${ID} .tb img{width:26px;height:26px}#${ID} .tb.on{background:#7ff3e8;border-color:#1e4d48}#${ID} .tb.lk{opacity:.45;cursor:default}
#${ID} .lst{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;border-radius:11px;border:1.3px solid #7a5a2e;background:linear-gradient(#f4e8c8,#e6d4a8);padding:2px 5px;scrollbar-width:none}#${ID} .lst::-webkit-scrollbar{display:none}
#${ID} .rw{display:flex;align-items:center;gap:8px;min-height:46px;padding:3px 4px;border-bottom:1px dashed rgba(122,90,46,.35);cursor:pointer}#${ID} .rw.sel{background:rgba(127,243,232,.25);border-radius:9px}#${ID} .rw.lk{opacity:.5;cursor:default}
#${ID} .tile{position:relative;width:40px;height:40px;flex:none;border-radius:10px;box-sizing:border-box;border:2.5px solid #c19443;box-shadow:0 0 0 1px #2b1a10;background:radial-gradient(circle at 50% 42%,#4a8a7e,#12302f 72%);display:flex;align-items:center;justify-content:center}
#${ID} .tile img{width:34px;height:34px;object-fit:contain}#${ID} .tile .q{position:absolute;right:-3px;bottom:-3px;font:700 9px/1 system-ui;color:#fff;background:#2c7f74;border:1px solid #2b1a10;border-radius:4px;padding:1px 2px}
#${ID} .mid{flex:1;min-width:0}#${ID} .nm{font:14.5px/1.1 "Bree Serif",Georgia,serif}#${ID} .ins{display:flex;flex-wrap:wrap;gap:3px 7px;margin-top:2px;font:700 10.5px system-ui;color:#5f4a33}
#${ID} .ins span{display:inline-flex;align-items:center;gap:2px}#${ID} .ins span.no{color:#a33a2a}#${ID} .ins img,#${ID} .ins .tmp{width:18px;height:18px;object-fit:contain}
#${ID} .tmp{display:inline-flex;align-items:center;justify-content:center;border:1.5px dashed #8a846e;border-radius:5px;background:repeating-linear-gradient(45deg,#6d6a60 0 3px,#5c594f 3px 6px);color:#f2ecd6;font:700 8px/1 system-ui;box-sizing:border-box}
#${ID} .tile .tmp{width:32px;height:32px;font-size:12px}
#${ID} .lvn{font:700 11px Georgia,serif;color:#a33a2a;white-space:nowrap}#${ID} .cnt{font:16px "Bree Serif",Georgia,serif}
#${ID} .ft{display:flex;align-items:center;gap:6px;min-height:52px;padding:3px 4px;border-radius:11px;background:rgba(18,48,47,.85);color:#e8fffb}
#${ID} .tiers{display:flex;gap:4px;flex:1;min-width:0;overflow-x:auto}#${ID} .ti{position:relative;flex:none;width:44px;height:44px;border-radius:50%;border:2px solid transparent;padding:0;background:#0b2423 center/86% no-repeat;cursor:pointer}
#${ID} .ti.on{border-color:#7ff3e8;box-shadow:0 0 8px #7ff3e8}#${ID} .ti b{position:absolute;left:50%;bottom:-3px;transform:translateX(-50%);font:700 9px/1 system-ui;color:#fff;background:#2c7f74;border-radius:4px;padding:1px 3px;white-space:nowrap}
#${ID} .dr{font:700 11px system-ui;text-align:right;white-space:nowrap}
#${ID} .bt{flex:none;width:58px;height:58px;border:0;padding:0;cursor:pointer;background:center/contain no-repeat}#${ID} .bt.cast{background-image:url(${btn('cast', 'idle')})}#${ID} .bt.cast:active{background-image:url(${btn('cast', 'pressed')})}#${ID} .bt.cast[disabled]{background-image:url(${btn('cast', 'disabled')});cursor:default}
#${ID} .pb{flex:none;min-width:64px;height:38px;border-radius:10px;border:1.5px solid #2b1a10;background:linear-gradient(#7ff3e8,#2c9f94);font:700 13px Georgia,serif;color:#10302d;cursor:pointer;padding:0 8px}#${ID} .pb[disabled]{opacity:.45;cursor:default}
#${ID} .pb.sm{min-width:0;height:30px;font-size:11.5px;padding:0 6px}
#${ID} .prog{flex:1;height:8px;border-radius:4px;background:#0b2423;overflow:hidden}#${ID} .prog i{display:block;height:100%;background:#3ff0e4}
#alcHud{position:absolute;right:12px;bottom:352px;z-index:7;display:none;width:64px;height:64px}#alcHud.on{display:block}html:has(#skillTree.on) #alcHud{display:none!important}
#alcHud button{display:block;width:64px;height:64px;border:0;padding:0;background:url(${btn('menu', 'idle')}) center/contain no-repeat;cursor:pointer;-webkit-tap-highlight-color:transparent}#alcHud button:active{background-image:url(${btn('menu', 'pressed')})}
#alcHud .lv{position:absolute;left:8px;right:8px;bottom:6px;height:5px;border-radius:3px;background:rgba(0,0,0,.55);overflow:hidden;pointer-events:none}#alcHud .lv i{display:block;height:100%;background:#3ff0e4}`;
  const css = () => { if (document.getElementById(ID + 'Css')) return; const s = document.createElement('style'); s.id = ID + 'Css'; s.textContent = CSS; document.head.appendChild(s); };
  const stop = (e) => e.stopPropagation();
  // ---- icons: Art's item icons; creature drops are TEMP tiles until Art draws them
  const initials = (n) => n.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  function img(k) { if (!k) return ''; if (k.indexOf('alc:') === 0) { const p = Alchemy.parse(k); return p ? `<img src="${Alchemy.iconSrc(p.r.id)}" alt="">` : ''; }
    if (k.indexOf('drop:') === 0) { const d = Alchemy.drop(k.slice(5)); return `<i class="tmp">${d ? initials(d.name) : '?'}</i>`; }
    if (k.indexOf('fish:*') === 0) return typeof FISHING_UI !== 'undefined' ? `<img src="${FISHING_UI.G_FISH}" alt="">` : '';
    if (k.indexOf('fish:') === 0) return typeof FISHING_UI !== 'undefined' ? `<img src="${FISHING_UI.FISH.replace('{id}', k.slice(5))}" alt="">` : '';
    if (k.indexOf('food:') === 0) { const t = +String(k.slice(5)).replace(/^lv/, '').split('_')[0]; return typeof FishFood !== 'undefined' ? `<img src="${FishFood.iconOf(t)}" alt="">` : ''; }
    return `<img src="assets/ui/items/${k.replace(/:/g, '__')}.png" alt="">`; }
  const inName = (k) => { if (k.indexOf('fish:*') === 0) return ''; if (k.indexOf('fish:') === 0) return typeof FishFood !== 'undefined' && FishFood.SP[k.slice(5)] ? FishFood.SP[k.slice(5)].name : k.slice(5); if (k.indexOf('food:') === 0) return typeof FishFood !== 'undefined' ? FishFood.tierName(+k.slice(5)) : ''; const it = typeof Craft !== 'undefined' && Craft.ITEMS[k]; return it ? it.name : k; };
  // ---- the sheet
  function el() { if (M.el) return M.el; css(); const d = M.el = document.createElement('div'); d.id = ID; document.body.appendChild(d); for (const e of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'wheel']) d.addEventListener(e, stop, { passive: true }); d.addEventListener('click', onClick); return d; }
  function open(role) { if (role) M.role = role; el().classList.add('on'); M.on = true; M.sig = ''; render(); clearInterval(M.tm); M.tm = setInterval(() => { if (M.on) render(); }, 500); refresh(); }
  function close() { if (M.el) M.el.classList.remove('on'); M.on = false; clearInterval(M.tm); refresh(); }
  const isOpen = () => M.on;
  const refresh = () => { if (typeof Explore !== 'undefined' && Explore.drillHud) try { Explore.drillHud(); } catch (e) {} };
  const L_ = () => Alchemy.level();
  function lanternHTML() { const l = Alchemy.lum(), c = Alchemy.cap(), n = Alchemy.net(), k = Alchemy.clock(), f = c > 0 ? l / c : 0, li = f <= 0.02 ? 0 : f >= 0.98 ? 2 : 1;
    return `<div class="lan"><img src="${ui(A.LANTERN[li])}" alt=""><div class="bar"><i style="width:${(f * 100).toFixed(1)}%"></i><b>${T.MAX.replace('{a}', Math.floor(l)).replace('{b}', c)}</b></div><span class="net ${n < -1e-9 ? 'neg' : 'pos'}">${T.NET.replace('{s}', (n >= 0 ? '+' : '') + f1(n))}</span>${k != null ? `<span class="clk">${Alchemy.fmtT(k)}</span>` : ''}</div>`; }
  function circlesHTML() { const cs = Alchemy.circles(); if (!cs.length) return ''; const sd = Alchemy.strained(); const ord = cs.map((q) => ({ q, d: Alchemy.drainOf(q) })).sort((a, b) => b.d - a.d);
    return `<div class="cir">${ord.map(({ q }, i) => `<span class="cr${i > 0 ? ' st' : ''}"><img src="${ui(A.SIGIL[q.role])}" alt=""><img src="${cic(A.TIER_TEX[q.cast])}" alt="">-${f1(sd[q.role])}/min<button class="ds" data-al="dismiss" data-k="${q.role}" aria-label="${T.DISMISS}"></button></span>`).join('')}</div>`; }
  function tabsHTML() { return `<div class="tabs">${['craft', 'coat', 'fire', 'super', 'teleport'].map((r) => { const lk = L_() < unlockAt[r]; return `<button class="tb${M.role === r ? ' on' : ''}${lk ? ' lk' : ''}" data-al="role" data-k="${r}" ${lk ? 'disabled' : ''}><img src="${ui(A.SIGIL[r])}" alt="">${lk ? T.LV.replace('{n}', unlockAt[r]) : T.ROLE[r]}</button>`; }).join('')}</div>`; }
  function insHTML(r) { return `<div class="ins">${r.in.map(([k, n]) => { const h = Alchemy.haveOf(k); return `<span class="${h >= n ? '' : 'no'}">${img(k)}${esc(inName(k))} ${h >= n ? '' : h + '/'}${n}</span>`; }).join('')}</div>`; }
  function recipeRows(role) { const L = L_(), list = Alchemy.recipes(role); let shown = list.filter((r) => r.l <= L); const nxt = list.find((r) => r.l > L); if (nxt) shown = shown.concat([nxt]);
    const sel = M.sel[role]; return shown.map((r) => { const lk = r.l > L, q = Alchemy.circle(role), out = r.out > 1 ? ` <span class="cnt">${T.X3.replace('{n}', r.out)}</span>` : '';
      return `<div class="rw${sel === r.id ? ' sel' : ''}${lk ? ' lk' : ''}" data-al="${lk ? '' : 'pick'}" data-k="${r.id}"><div class="tile"><img src="${Alchemy.iconSrc(r.id)}" alt=""></div><div class="mid"><div class="nm">${esc(r.n)}${out}</div>${role === 'super' ? '' : insHTML(r)}</div>${lk ? `<span class="lvn">${T.LV.replace('{n}', r.l)}</span>` : q && q.rid === r.id ? `<img src="${cic(A.TIER_TEX[q.cast])}" alt="" style="width:26px;height:26px">` : ''}</div>`; }).join(''); }
  function packRows(role) { // what she carries that this tab uses: drinks / tonics (Craft), coatings (Coat, applied to a sword), meals and Lumen food (Fire)
    const bag = (typeof S !== 'undefined' && S.backpack) || {}, ids = Object.keys(bag).filter((k) => k.indexOf('alc:') === 0 && bag[k] > 0).map((k) => ({ k, p: Alchemy.parse(k) })).filter((x) => x.p && x.p.r.r === role && x.p.r.s !== 'int');
    if (!ids.length) return ''; const c = Alchemy.coat();
    return ids.map(({ k, p }) => { const r = p.r, lum = r.s === 'food' ? '+' + Math.round(AlchemyUpkeep.foodLum(+r.in[0][0].slice(5), p.rar || 'common')) : '';
      const act = r.s === 'coat' ? ['L', 'R'].map((h, i) => `<button class="pb sm" data-al="coat" data-k="${k}" data-h="${h}">${T.TOOL[i]}${c[h] && c[h].n > 0 ? ' \u00b7 ' + c[h].n : ''}</button>`).join('') : `<button class="pb sm" data-al="use" data-k="${k}">${r.s === 'food' || r.s === 'fire' ? T.EAT : T.DRINK}</button>`;
      return `<div class="rw"><div class="tile"><img src="${Alchemy.iconSrc(r.id)}" alt="">${p.q ? `<b class="q">${p.q === 1 ? 'F' : 'M'}</b>` : ''}</div><div class="mid"><div class="nm">${esc(Alchemy.itemName(p))}</div><div class="ins"><span>${T.X3.replace('{n}', bag[k])}</span>${lum ? `<span>${lum}</span>` : ''}</div></div>${act}</div>`; }).join(''); }
  function anchorRows() { const L = L_(), n = Alchemy.anchorSlots(L), have = Alchemy.anchors(), pc = Math.round(AlchemyUpkeep.teleportCost('place', L)), rc = Math.round(AlchemyUpkeep.teleportCost('recall', L)), l = Alchemy.lum();
    return [1, 2, 3].map((s) => { const r = Alchemy.recipe('lumen_anchor_slot_' + s), a = have.find((q) => q.slot === s), lk = s > n;
      return `<div class="rw${lk ? ' lk' : ''}"><div class="tile"><img src="${Alchemy.iconSrc(r.id)}" alt=""></div><div class="mid"><div class="nm">${esc(r.n)}</div></div>${lk ? `<span class="lvn">${T.LV.replace('{n}', r.l)}</span>` : `<button class="pb sm" data-al="place" data-k="${s}" ${l >= pc ? '' : 'disabled'}>${a ? T.MOVE : T.PLACE} ${pc}</button>${a ? `<button class="pb sm" data-al="recall" data-k="${s}" ${l >= rc ? '' : 'disabled'}>${T.RECALL} ${rc}</button>` : ''}`}</div>`; }).join(''); }
  function footHTML(role) { const mk = Alchemy.making(); if (mk && mk.role === role) { const r = Alchemy.recipe(mk.rid); return `<div class="ft"><div class="tile"><img src="${Alchemy.iconSrc(r.id)}" alt=""></div><div class="prog"><i style="width:${Math.min(100, mk.t / mk.secs * 100).toFixed(0)}%"></i></div><span class="dr">${mk.n * r.out}</span><button class="pb" data-al="stop">${T.STOP}</button></div>`; }
    const rid = M.sel[role]; if (!rid) return ''; const r = Alchemy.recipe(rid); if (!r) return ''; const q = Alchemy.circle(role), ranks = Alchemy.castRanks(role, r), want = M.tier[role] != null && ranks.includes(M.tier[role]) ? M.tier[role] : ranks[ranks.length - 1], p = Alchemy.preview(role, rid, want);
    const standing = q && (role === 'super' ? q.rid === rid : ranks.includes(q.cast)), canMake = standing && role !== 'super' && Alchemy.inCircle(role) && !Alchemy.blocked(rid);
    const tiers = ranks.map((k) => { const pp = Alchemy.preview(role, rid, k), tag = pp.off > 0 ? T.OFF.replace('{p}', pp.off) : pp.quality ? T.QUALITY[pp.quality].slice(0, 1) : ''; return `<button class="ti${k === want ? ' on' : ''}" data-al="tier" data-k="${k}" style="background-image:url(${cic(A.TIER_TEX[k])})">${tag ? `<b>${tag}</b>` : ''}</button>`; }).join('');
    const ok = Alchemy.canCast(role, { rid, cast: want }).ok;
    return `<div class="ft"><div class="tiers">${tiers}</div><span class="dr">-${f1(p.drain)}/min</span>${standing && role !== 'super' ? `<button class="pb" data-al="make" ${canMake ? '' : 'disabled'}>${T.MAKE}</button>` : ''}<button class="bt cast" data-al="cast" aria-label="${T.CAST}" ${ok ? '' : 'disabled'}></button></div>`; }
  function render() { if (!M.on) return; const role = M.role, mk = Alchemy.making(); const sig = [role, M.sel[role], M.tier[role], Math.floor(Alchemy.lum()), Alchemy.cap(), Alchemy.net().toFixed(2), Alchemy.circles().map((q) => q.role + q.rid + q.cast).join(), mk ? mk.n + '|' + Math.floor(mk.t * 4) : '', JSON.stringify((typeof S !== 'undefined' && S.backpack) || {}).length, Alchemy.inCircle(role), JSON.stringify(Alchemy.coat())].join('#');
    if (sig === M.sig) return; M.sig = sig; const d = el(), sc = d.querySelector('.lst'), top = sc ? sc.scrollTop : 0;
    const body = role === 'teleport' ? anchorRows() : recipeRows(role) + packRows(role);
    d.innerHTML = `<div class="dim" data-al="close"></div><div class="sh"><div class="lea"><div class="hd"><img class="sk" src="assets/ui/items/skill__alchemy.png" alt=""><h2>${T.TITLE}</h2><span class="lv">${T.LV.replace('{n}', L_())}</span><button class="x" data-al="close" aria-label="${T.CLOSE}"></button></div>${lanternHTML()}${circlesHTML()}${tabsHTML()}<div class="lst">${body}</div>${role === 'teleport' ? '' : footHTML(role)}</div></div>`;
    const ns = d.querySelector('.lst'); if (ns) ns.scrollTop = top; }
  function onClick(e) { const t = e.target.closest('[data-al]'); if (!t || t.disabled) return; const a = t.dataset.al, k = t.dataset.k, role = M.role;
    if (a === 'close') return close();
    if (a === 'role') { M.role = k; }
    else if (a === 'pick') { M.sel[role] = M.sel[role] === k ? null : k; const q = Alchemy.circle(role); if (q && M.sel[role] && role !== 'super') Alchemy.select(k); }
    else if (a === 'tier') M.tier[role] = +k;
    else if (a === 'cast') { const rid = M.sel[role], r = Alchemy.recipe(rid), ranks = r ? Alchemy.castRanks(role, r) : [], want = M.tier[role] != null && ranks.includes(M.tier[role]) ? M.tier[role] : ranks[ranks.length - 1]; const res = Alchemy.cast(role, { rid, cast: want }); if (res.ok && role === 'super') close(); }
    else if (a === 'dismiss') Alchemy.dismiss(k);
    else if (a === 'make') Alchemy.make(M.sel[role]);
    else if (a === 'stop') Alchemy.stop('stop');
    else if (a === 'use') Alchemy.use(k);
    else if (a === 'coat') Alchemy.applyCoat(k, t.dataset.h);
    else if (a === 'place') Alchemy.placeAnchor(+k);
    else if (a === 'recall') { const r = Alchemy.recall(+k); if (r.ok) close(); }
    M.sig = ''; render(); }
  // ---- the HUD button (Art's btn_alchemy_menu), with the lantern's fill as a thin bar
  function hud(show) { css(); let h = M.hud || document.getElementById('alcHud'); if (!h) { if (!show) return; h = M.hud = document.createElement('div'); h.id = 'alcHud'; for (const e of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup']) h.addEventListener(e, stop); h.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('button')) open(); }); }
    const home = typeof CharView !== 'undefined' && CharView.st && CharView.st.home, cw = document.getElementById('charWrap'), root = home && cw && !cw.classList.contains('hidden') ? cw : document.getElementById('cityWrap') || document.body; /* as the Idle Menu button */ if (show && h.parentNode !== root) root.appendChild(h); M.hud = h; h.classList.toggle('on', !!show); if (!show) return;
    const f = Math.max(0, Math.min(1, Alchemy.lum() / Math.max(1, Alchemy.cap()))), sig = Math.round(f * 50); if (h.dataset.sig === String(sig)) return; h.dataset.sig = String(sig);
    h.innerHTML = `<button title="${T.TITLE}" aria-label="${T.TITLE}"></button><span class="lv"><i style="width:${(f * 100).toFixed(0)}%"></i></span>`; }
  if (typeof window !== 'undefined') window.addEventListener('hd:alchemy', (e) => { if (M.on && e.detail && e.detail.why !== 'tick') { M.sig = ''; render(); } if (M.hud && M.hud.classList.contains('on')) hud(true); });
  return { open, close, isOpen, hud, render, get M() { return M; } };
})();

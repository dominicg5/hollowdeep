/* ---------- TETHER SLOTS (Dominic 4 Dec 2026; look and flow: Art's Tether slots v1 sheets). A row of 5 slots in its own teal tray under the backpack's
   20 slots (the Backpack and the Backpack ⇄ Ledge Vault screen). Slot i opens at Combat Lv TETHER_CFG.UNLOCK[i]. Any item can be tethered to an open slot;
   the slot then shows that item's LEDGE VAULT total and draws straight from the vault from anywhere: one shared pool, nothing moves into the backpack
   (Craft.take / Craft.spare reach the vault for a tethered item; a plain withdraw still needs the vault). Choosing, changing or untethering a slot is only allowed at the Ledge Vault (Craft.atVault()); away from it, an open slot, Change or Untether shows TETHER_CFG.TEXT.needVault and does not open the picker. Viewing a tethered slot and drawing from it work from anywhere. Untether keeps everything in the vault.
   Idle combat eats through tethered cooked meals (combatEat, called from IdleCombat.tick) instead of the old "Eat food from vault" setting.
   Save: S.tetherSlots = { v, slots: [item id | null x 5] } (migrate(), called by load()). Events: window 'hd:tether' { action, slot, id }, 'hd:tethereat'.
   Public: CFG, migrate, slots, idOf, unlocked, openCount, stateOf, count, isTethered, tether, untether, estimate, rowHTML, tap, pick, combatEat, close, CSS. ---------- */
const TetherSlots = (() => {
  const C = TETHER_CFG, T = C.TEXT, N = C.UNLOCK.length;
  const has = () => typeof S !== 'undefined' && !!S;
  const CR = () => (typeof Craft !== 'undefined' ? Craft : null);
  const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null ? o[k] : m));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (n) => { n = Math.max(0, Math.floor(+n || 0)); return n >= 1e7 ? (n / 1e6).toFixed(n >= 1e8 ? 0 : 1).replace(/\.0$/, '') + 'M' : n >= 1e5 ? Math.floor(n / 1000) + 'k' : n.toLocaleString('en-US'); };
  const fire = (name, d) => { try { window.dispatchEvent(new CustomEvent(name, { detail: d })); } catch (e) {} };
  const okId = (id) => { const c = CR(); return typeof id === 'string' && !!c && !!c.ITEMS[id] && !c.isNote(id); };

  // ---- state
  function migrate(s) {
    s = s || (has() ? S : null); if (!s) return null;
    let t = s[C.SAVE]; if (!t || typeof t !== 'object' || Array.isArray(t)) t = s[C.SAVE] = {};
    const old = Array.isArray(t.slots) ? t.slots : [], seen = new Set();
    t.slots = []; for (let i = 0; i < N; i++) { const id = old[i]; t.slots.push(okId(id) && !seen.has(id) ? (seen.add(id), id) : null); }
    t.v = C.V; return t;
  }
  const st = () => { const t = has() ? S[C.SAVE] : null; return t && t.v === C.V && Array.isArray(t.slots) && t.slots.length === N ? t : migrate(); };
  const slots = () => { const t = st(); return t ? t.slots.slice() : Array(N).fill(null); };
  const idOf = (i) => slots()[i] || null;
  const level = () => { try { return typeof Combat !== 'undefined' && Combat.level ? Combat.level() : 1; } catch (e) { return 1; } };
  const unlocked = (i, lv) => i >= 0 && i < N && (lv == null ? level() : lv) >= C.UNLOCK[i];
  const openCount = (lv) => C.UNLOCK.filter((q) => (lv == null ? level() : lv) >= q).length;
  const count = (id) => { const c = CR(); return id && c ? c.get('vault', id) : 0; };
  const isTethered = (id) => { if (!id || !has()) return false; const s = slots(); for (let i = 0; i < N; i++) if (s[i] === id && unlocked(i)) return true; return false; };
  // THE LOOK of a slot: locked | open | tethered | low | empty (vault at 0; the tether stays set and refills with the vault)
  const lookOf = (n) => (n <= 0 ? 'empty' : n < C.LOW_BELOW ? 'low' : 'tethered');
  function stateOf(i) { if (!unlocked(i)) return 'locked'; const id = idOf(i); return id ? lookOf(count(id)) : 'open'; }

  const atVault = () => { try { return !!(typeof Craft !== 'undefined' && Craft.atVault && Craft.atVault()); } catch (e) { return false; } };
  const needVault = () => { if (atVault()) return false; toast(T.needVault); return true; };
  function tether(i, id) {
    if (needVault()) return false;
    const t = st(); if (!t || !unlocked(i) || !okId(id)) return false;
    for (let k = 0; k < N; k++) if (k !== i && t.slots[k] === id) t.slots[k] = null; // one slot per item
    t.slots[i] = id; if (typeof save === 'function') save(); fire('hd:tether', { action: 'tether', slot: i, id }); redraw(); return true;
  }
  function untether(i) { if (needVault()) return false; const t = st(); if (!t || !t.slots[i]) return false; const id = t.slots[i]; t.slots[i] = null; if (typeof save === 'function') save(); fire('hd:tether', { action: 'untether', slot: i, id }); redraw(); return true; }
  const redraw = () => { const c = CR(); if (c && c.refresh) try { c.refresh(); } catch (e) { console.error(e); } };

  // ---- idle combat: one cooked meal from the first tethered food slot (slot order) with any left in the vault; FishFood.eat does the heal (the tier's flat HP) and cooldown
  const foodOf = (id) => { const c = CR(), it = c && c.ITEMS[id]; return it && it.kind === 'food' && it.cooked && it.tier != null && typeof FISH_FOOD !== 'undefined' && FISH_FOOD.RARITY[it.rarity] ? { rarity: it.rarity, tier: it.tier } : null; };
  function combatEat(F, o) {
    if (!F || !(F.max > 0) || F.hp <= 0 || F.hp >= C.EAT_BELOW * F.max || typeof FishFood === 'undefined') return null;
    const s = slots(); for (let i = 0; i < N; i++) { const id = s[i], r = id && unlocked(i) && foodOf(id); if (!r || count(id) <= 0) continue;
      const pool = { have: () => count(id), take: () => !!CR().slotDraw(() => CR().add('vault', id, -1)) };
      const res = FishFood.eat(F, r.rarity, Object.assign({}, o || {}, { pool, tier: r.tier }));
      if (res && res.ok) { res.slot = i; res.id = id; fire('hd:tethereat', res); redraw(); }
      return res; }
    return null;
  }
  // ---- time away (Dominic 4 Dec: away idle combat eats tethered meals too, same rules as a live fight). Deterministic, per paid away batch (IdleCombat.onBatch):
  // every kill starts at her resume HP (Idle combat settings: the resume share with HP-wait on, full HP with it off) and takes the batch's expected damage per kill (rate().Dk).
  // If that leaves her under EAT_BELOW she eats in that fight: enough meals (each the tier's flat HP) to climb back to the line, at most one per FishFood cooldown
  // over the fight's length (rate().tF). Meals come from the tethered food slots in slot order, straight from the vault; the kill rate itself is unchanged (it is the timer's).
  function awayEat(bt) {
    if (!bt || !bt.away || !(bt.kills > 0) || !bt.rate || !bt.rate.ok || typeof FISH_FOOD === 'undefined' || typeof Combat === 'undefined') return null;
    const P = Combat.playerStats(), max = P.hp || 10, set = typeof IdleCombatSettings !== 'undefined' ? IdleCombatSettings.get() : { waitHp: true, restTo: 0.8 };
    const start = (set.waitHp ? set.restTo : 1) * max, low = start - (bt.rate.Dk || 0), line = C.EAT_BELOW * max; if (!(low < line)) return null;
    const cdMeals = Math.floor((bt.rate.tF || 0) / FISH_FOOD.EAT_CD_S) + 1;
    let left = bt.kills, total = 0; const used = {}, s = slots();
    for (let i = 0; i < N && left > 0; i++) { const id = s[i], r = id && unlocked(i) && foodOf(id); if (!r) continue; let have = count(id); if (have <= 0) continue;
      const h = FishFood.mealHp ? FishFood.mealHp(r.tier, r.rarity) : FishFood.hpOf(r.tier, r.rarity); if (!(h > 0)) continue; const per = Math.max(1, Math.min(Math.ceil((line - low) / h), cdMeals));
      const fed = Math.min(left, Math.floor(have / per)); let n = fed * per; left -= fed; if (left > 0 && have - n > 0) { n = have; left--; } // the last few meals feed one more fight
      if (n > 0 && CR().slotDraw(() => CR().add('vault', id, -n))) { used[id] = n; total += n; } }
    if (!total) return null; const res = { away: true, meals: total, used, kills: bt.kills }; fire('hd:tethereat', res); redraw();
    return { meals: total, used, chips: [total === 1 ? T.awayMeal : fill(T.awayMeals, { n: total })] };
  }
  if (typeof IdleCombat !== 'undefined' && IdleCombat.onBatch) IdleCombat.onBatch('tether', awayEat);
  // ~how long a food slot lasts in idle combat (estimate only; hidden while SHOW_EST is false)
  function estimate(id, n) { if (!C.SHOW_EST || !foodOf(id)) return null; n = n == null ? count(id) : n; const h = n / C.MEALS_PER_HOUR;
    if (h >= 36) return fill(T.days, { n: Math.round(h / 24) }); if (h >= 24) return T.day; if (h >= 1.5) return fill(T.hours, { n: Math.round(h) }); if (h >= 1) return T.hour; return T.under; }

  // ---- the row (Craft's Backpack and Backpack ⇄ Vault screens)
  const ICON = '<i aria-hidden="true"><svg viewBox="-12 -12 24 24"><circle r="10"/><circle r="6.2" stroke-dasharray="1.6 1.8"/><path d="M0-10V-6.5M10 0H6.5M0 10V6.5M-10 0H-6.5"/></svg></i>';
  const picOf = (id, n) => { const c = CR(); return c ? c.pic(id, n) : ''; };
  const nm = (id) => { const c = CR(); return c ? c.nm(id) : id; };
  function slotHTML(i, o) {
    o = o || {}; const look = o.look || stateOf(i), id = o.id !== undefined ? o.id : (look === 'locked' ? null : idOf(i)), n = o.n != null ? o.n : count(id);
    const lab = look === 'locked' ? fill(T.slotLocked, { n: i + 1, lv: C.UNLOCK[i] }) : id ? fill(T.slotItem, { n: i + 1, item: nm(id), c: fmt(n) }) : fill(T.slotOpen, { n: i + 1 });
    return `<div class="cxs tt s-${look}" data-tt="slot" data-i="${i}" data-look="${look}"${id ? ` data-id="${esc(id)}" data-n="${n}"` : ''} role="button" tabindex="0" aria-label="${esc(lab)}">`
      + `<i class="ttF" style="background-image:url(${C.ART.frame[look]})" aria-hidden="true"></i>`
      + (look === 'locked' ? `<span class="lv">Lv ${C.UNLOCK[i]}</span>` : id ? picOf(id, n) + `<b class="cxct">×${fmt(n)}</b>` : '') + '</div>';
  }
  function rowHTML(xfer) {
    if (!has() || !CR()) return ''; const lv = level();
    return `<div class="tHead">${ICON}${T.title}<small>${xfer ? T.subVault : fill(T.sub, { lv, n: openCount(lv) })}</small></div>`
      + `<div class="cxg cxg-tether" data-tt-row="1">${Array.from({ length: N }, (_, i) => slotHTML(i)).join('')}</div>`;
  }

  // ---- the layer over every screen: picker, confirm, tethered panel, locked card, toast
  const V = { view: null, i: 0, id: null, chip: 'all', q: '' };
  let L = null, toastEl = null, toastT = 0;
  function layer() { if (!L) { L = document.createElement('div'); L.id = 'ttLayer'; document.body.appendChild(L); } return L; }
  function show(view) { V.view = view; const el = layer(); el.innerHTML = view ? VIEWS[view]() : ''; el.classList.toggle('on', !!view); if (view === 'pick') { const q = el.querySelector('[data-tt-q]'); if (q) q.value = V.q; } }
  function close() { show(null); }
  const mini = (look) => `<div class="mini"><div class="cxs tt s-${look}"><i class="ttF" style="background-image:url(${C.ART.frame[look]})" aria-hidden="true"></i></div></div>`;
  const chipOf = (id) => { const c = CR(), it = c && c.ITEMS[id]; return (it && C.CHIP_OF[it.kind]) || 'other'; };
  const subOf = (id) => { const c = CR(), it = c && c.ITEMS[id]; if (!it) return ''; if (it.kind === 'food') return fill(T.cooked, { r: (FISH_FOOD.RARITY[it.rarity] || {}).short || it.rarity }); return C.SUB_OF[it.kind] || 'Item'; };
  function vaultItems() { const c = CR(); if (!c) return []; const s = slots(); return Object.keys(c.ITEMS).filter((id) => !c.isNote(id) && c.get('vault', id) > 0 && (s.indexOf(id) < 0 || s.indexOf(id) === V.i)); }
  function listed() { const q = V.q.trim().toLowerCase(); return vaultItems().filter((id) => (V.chip === 'all' || chipOf(id) === V.chip) && (!q || nm(id).toLowerCase().includes(q) || subOf(id).toLowerCase().includes(q))); }
  const chipName = (id) => (C.CHIPS.find((q) => q[0] === id) || [0, 'All'])[1];
  function listHTML() { const ids = listed();
    return `<div class="tlist">${ids.map((id) => { const n = count(id);
      return `<button type="button" class="trow" data-tt="pick" data-id="${esc(id)}"><span class="ic">${picOf(id, n)}</span><span class="nm"><b>${esc(nm(id))}</b><small>${esc(subOf(id))}</small></span><span class="tot">×${fmt(n)}<small>${T.inVault}</small></span></button>`; }).join('')
      || `<div class="tnone">${T.pickNone}</div>`}</div><div class="tfoot">${fill(ids.length === 1 ? T.pickFoot1 : T.pickFoot, { chip: chipName(V.chip), k: ids.length })}</div>`; }
  const VIEWS = {
    pick: () => `<div class="tdim" data-tt="close"></div><div class="tsheet kKit" role="dialog" aria-label="${esc(fill(T.pickT, { n: V.i + 1 }))}"><div class="tsh-h">${mini('open')}<div><h3>${fill(T.pickT, { n: V.i + 1 })}</h3><small>${T.pickS}</small></div><button type="button" class="kX" data-tt="close" aria-label="Close">✕</button></div>`
      + `<label class="tsearch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="M15 15L21 21"/></svg><input type="search" data-tt-q placeholder="${T.search}" autocomplete="off" enterkeyhint="search"></label>`
      + `<div class="tchips">${C.CHIPS.map(([k, l]) => `<button type="button" class="tchip${V.chip === k ? ' on' : ''}" data-tt="chip" data-v="${k}" aria-pressed="${V.chip === k}">${l}</button>`).join('')}</div><div class="tbody">${listHTML()}</div></div>`,
    conf: () => { const id = V.id, n = count(id), est = estimate(id, n);
      return `<div class="tdim" data-tt="back"></div><div class="tcard kKit" role="dialog"><h3>${esc(fill(T.confT, { item: nm(id), n: V.i + 1 }))}</h3>`
        + `<div class="pair"><div class="src">${picOf(id, n)}<em>×${fmt(n)}</em></div><span class="arr">→</span>${slotHTML(V.i, { look: lookOf(n), id, n })}</div>`
        + `<p>${fill(T.confP, { n: V.i + 1 })}</p><div class="facts"><div><b>×${fmt(n)}</b>${T.inVault}</div>${est ? `<div><b>${est}</b>${T.estS}</div>` : ''}</div>`
        + `<div class="tbtns"><button type="button" class="kBtn kCream" data-tt="back">${T.back}</button><button type="button" class="kBtn" data-tt="ok">${T.tether}</button></div></div>`; },
    menu: () => { const id = idOf(V.i), n = count(id), est = estimate(id, n);
      return `<div class="tdim" data-tt="close"></div><div class="tsheet kKit" role="dialog"><div class="tsh-h">${mini(stateOf(V.i))}<div><h3>${esc(fill(T.menuT, { n: V.i + 1, item: nm(id) }))}</h3><small>${fill(T.menuS, { c: fmt(n) })}</small></div><button type="button" class="kX" data-tt="close" aria-label="Close">✕</button></div>`
        + `<div class="facts">${est ? `<div><b>${est}</b>${T.estS2}</div>` : ''}<div><b>${esc(fill(T.lowB, { n: C.LOW_BELOW }))}</b>${T.lowS}</div></div>`
        + `<div class="tbtns"><button type="button" class="kBtn" data-tt="change">${T.change}</button><button type="button" class="kBtn kRed" data-tt="untether">${T.untether}</button></div><div class="tfoot">${T.untetherNote}</div></div>`; },
    lock: () => { const lv = C.UNLOCK[V.i], have = level();
      return `<div class="tdim" data-tt="close"></div><div class="tcard kKit" role="dialog"><div class="bigplate" style="background-image:url(${C.ART.lock})"></div><h3>${fill(T.lockT, { n: V.i + 1 })}</h3><p>${fill(T.lockP, { lv })}</p>`
        + `<div class="tbar"><i style="width:${(Math.max(0, Math.min(1, have / lv)) * 100).toFixed(1)}%"></i></div><div class="tbarL">${fill(T.lockBar, { have, lv })}</div>`
        + `<div class="ladder">${C.UNLOCK.map((q, k) => `<span class="${have >= q ? 'on' : ''}${k === V.i ? ' me' : ''}">Lv ${q}${have >= q ? '<br>' + T.open : k === V.i ? '<br>' + T.thisOne : ''}</span>`).join('')}</div>`
        + `<div class="tbtns"><button type="button" class="kBtn kCream" data-tt="close">${T.ok}</button></div></div>`; },
  };
  function toast(msg) { if (toastEl) toastEl.remove(); clearTimeout(toastT); toastEl = document.createElement('div'); toastEl.className = 'ttoast'; toastEl.setAttribute('role', 'status'); toastEl.textContent = msg; document.body.appendChild(toastEl); const el = toastEl; toastT = setTimeout(() => { el.remove(); if (toastEl === el) toastEl = null; }, C.TOAST_MS); }

  // tap a slot: open -> picker; tethered / low / empty -> its panel; locked -> the locked card
  function tap(i) { if (!(i >= 0 && i < N)) return false; V.i = i; const look = stateOf(i);
    if (look === 'locked') show('lock'); else if (look === 'open') { if (needVault()) return false; V.chip = 'all'; V.q = ''; if (vaultItems().some((id) => chipOf(id) === 'food')) V.chip = 'food'; show('pick'); } else show('menu'); return look; }
  function pick(id) { if (needVault()) return false; if (!okId(id) || !count(id)) return false; V.id = id; show('conf'); return true; }
  function act(a, el) {
    if (a === 'slot') return tap(+el.dataset.i);
    if (a === 'close') return close();
    if (a === 'chip') { V.chip = el.dataset.v; show('pick'); return; }
    if (a === 'pick') return pick(el.dataset.id);
    if (a === 'back') return show('pick');
    if (a === 'ok') { const i = V.i, id = V.id; close(); if (tether(i, id)) toast(fill(T.toast, { n: i + 1, item: nm(id) })); return; }
    if (a === 'change') { if (needVault()) return; V.chip = 'all'; V.q = ''; const id = idOf(V.i); if (id) V.chip = chipOf(id); show('pick'); return; }
    if (a === 'untether') { if (untether(V.i)) close(); }
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('click', (e) => { const t = e.target.closest && e.target.closest('[data-tt]'); if (!t || t.disabled) return; e.stopPropagation(); act(t.dataset.tt, t); });
    document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.cxs.tt[data-tt="slot"]')) { e.preventDefault(); act('slot', e.target); } else if (e.key === 'Escape' && V.view) close(); });
    document.addEventListener('input', (e) => { if (!e.target.matches || !e.target.matches('[data-tt-q]')) return; V.q = e.target.value || ''; const b = L && L.querySelector('.tbody'); if (b) b.innerHTML = listHTML(); });
  }

  // ---- Art's CSS (src/ of the concept), on the game's own kit classes (kKit / cxs / cxct / kBtn / kX); the slot itself is Art's exported frame PNG
  const CSS = `
:root{--ttTeal:#7ff3e8;--ttTeal2:#3fc9bd;--ttTealRgb:90,235,222;--ttAmber:#ffc45c;--ttEmber:#ec7254;--ttLocked:#9a8a64}
.kKit .cxg.cxg-tether{position:relative;overflow:visible;margin:2px -6px 10px!important;padding:12px 9px 14px!important;border-radius:12px;background:linear-gradient(#173f3e,#0c2524)!important;box-shadow:inset 0 3px 8px rgba(0,0,0,.6),inset 0 0 0 2px #5b3a18,0 0 0 1.5px rgba(255,222,170,.3)!important;gap:8px}
.kKit .cxs.tt,.cxs.tt{position:relative;overflow:visible;background:none!important;box-shadow:none!important;border-radius:7px;cursor:pointer;-webkit-tap-highlight-color:transparent;aspect-ratio:1/1}
.cxs.tt .ttF{position:absolute;left:-25%;top:-25%;width:150%;height:150%;background:center/100% 100% no-repeat;pointer-events:none;z-index:1}
.kKit .cxs.tt>.cxsv,.cxs.tt>.cxsv{z-index:2;width:56%!important;height:56%!important;top:calc(50% - 2px)!important;left:50%;transform:translate(-50%,-50%);position:absolute}
.cxs.tt.s-empty>.cxsv{filter:grayscale(.85) brightness(.7)}
.kKit .cxs.tt .cxct,.cxs.tt .cxct{position:absolute;z-index:3;left:50%;transform:translateX(-50%);bottom:-5px!important;padding:0 5px;border-radius:5px;font:700 10.5px/15px Georgia,serif;white-space:nowrap}
.cxs.tt.s-tethered .cxct{background:linear-gradient(#d8fff8,#7fe0d4);color:#04302c;box-shadow:0 0 0 1px #1f7a72,0 1px 3px rgba(0,0,0,.6)}
.cxs.tt.s-low .cxct{background:linear-gradient(#ffeebd,#ffc45c);color:#4a2a00;box-shadow:0 0 0 1px #9a6a10,0 1px 3px rgba(0,0,0,.6)}
.cxs.tt.s-empty .cxct{background:linear-gradient(#ffd8cc,#ec7254);color:#4a0f00;box-shadow:0 0 0 1px #8a3420,0 1px 3px rgba(0,0,0,.6)}
.cxs.tt .lv{position:absolute;left:50%;bottom:-5px;transform:translateX(-50%);z-index:3;padding:0 6px;border-radius:5px;background:linear-gradient(#1d3238,#0f1f24);color:#f3e4c2;font:700 10px/15px Georgia,serif;white-space:nowrap;box-shadow:0 0 0 1px #c8954a,0 1px 3px rgba(0,0,0,.6)}
.tHead{display:flex;align-items:center;gap:8px;margin:12px 2px 8px;color:var(--kInk);font:600 14px Georgia,serif}
.tHead i{flex:0 0 22px;height:22px;display:block}.tHead svg{width:22px;height:22px;fill:none;stroke:#1d8b82;stroke-width:1.6;filter:drop-shadow(0 0 2px rgba(90,235,222,.8))}
.tHead small{font:italic 11.5px Georgia,serif;color:#5a3c20;margin-left:auto}
.kKit .vaultpanel .cxvv{max-height:146px}
#bagSheet .cxg.cxg-tether{flex:none;position:relative;overflow:visible;grid-auto-rows:auto;margin:2px -2px 4px!important;padding:10px 5px 12px!important;border-radius:12px;background:linear-gradient(#173f3e,#0c2524)!important;box-shadow:inset 0 3px 8px rgba(0,0,0,.6),inset 0 0 0 2px #5b3a18,0 0 0 1.5px rgba(255,222,170,.3)!important;gap:6px}
#bagSheet .cxs.tt{aspect-ratio:1/1;min-height:0}#bagSheet .tHead{flex:none;margin:8px 2px 6px}
#ttLayer{position:fixed;inset:0;z-index:90;display:none}#ttLayer.on{display:block}
#ttLayer .tdim{position:fixed;inset:0;background:rgba(10,8,6,.55);z-index:20}
#ttLayer .tsheet{position:fixed;left:6px;right:6px;bottom:calc(6px + env(safe-area-inset-bottom,0px));z-index:30;padding:14px 12px 14px;border-radius:16px;background:linear-gradient(#f8eed6,#e8d4aa);color:var(--kInk);box-shadow:0 0 0 2px #a76d33,0 0 0 3px #4e2d12,0 -6px 24px rgba(0,0,0,.55);outline:1px dashed rgba(140,100,50,.55);outline-offset:-6px;font-family:Georgia,serif}
#ttLayer .tsh-h{display:flex;align-items:center;gap:10px;margin-bottom:8px}
#ttLayer .tsh-h .mini{position:relative;flex:0 0 46px;height:46px}#ttLayer .tsh-h .mini .cxs.tt{position:absolute;left:7px;top:7px;width:32px;height:32px}
#ttLayer .tsh-h h3{margin:0;font:700 18px Georgia,serif;color:var(--kInk)}
#ttLayer .tsh-h small{display:block;font:italic 12.5px Georgia,serif;color:#5a3c20}
#ttLayer .tsh-h .kX{margin-left:auto;width:38px;height:38px;min-width:38px;min-height:38px;line-height:38px;font-size:16px;border:0;display:grid;place-items:center}
#ttLayer .tsearch{display:flex;align-items:center;gap:8px;height:44px;padding:0 12px;border-radius:12px;background:#fbf3df;box-shadow:inset 0 2px 4px rgba(60,30,10,.25),0 0 0 1.5px #a76d33;color:#8a7250;font:15px Georgia,serif}
#ttLayer .tsearch svg{flex:none;width:18px;height:18px;stroke:#6e4a1c;fill:none;stroke-width:2.4;stroke-linecap:round}
#ttLayer .tsearch input{flex:1;min-width:0;height:100%;border:0;outline:0;background:none;color:var(--kInk);font:16px Georgia,serif;padding:0;-webkit-appearance:none;appearance:none}#ttLayer .tsearch input::placeholder{color:#8a7250}
#ttLayer .tchips{display:flex;gap:6px;margin:8px 0 6px;overflow-x:auto;scrollbar-width:none;padding:3px}#ttLayer .tchips::-webkit-scrollbar{display:none}
#ttLayer .tchip{flex:0 0 auto;min-height:36px;display:grid;place-items:center;padding:0 13px;border:0;border-radius:18px;font:700 13.5px Georgia,serif;color:#4a2e14;background:linear-gradient(#fff3d8,#e8cf9c);box-shadow:0 0 0 1.5px #a76d33,0 2px 2px rgba(0,0,0,.25);-webkit-tap-highlight-color:transparent}
#ttLayer .tchip.on{color:#eafffb;background:linear-gradient(#35a59c,#1d6c66);box-shadow:0 0 0 1.5px #0e403c,0 0 0 3px #e6bb68,0 2px 3px rgba(0,0,0,.4);text-shadow:0 1px 1px rgba(0,0,0,.4)}
#ttLayer .tlist{display:flex;flex-direction:column;gap:6px;margin-top:4px;max-height:min(46vh,380px);overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:2px}
#ttLayer .trow{display:flex;align-items:center;gap:10px;width:100%;min-height:56px;padding:4px 10px 4px 6px;border:0;border-radius:12px;background:rgba(255,246,222,.65);box-shadow:inset 0 0 0 1px rgba(110,62,24,.3);text-align:left;font:inherit;color:inherit;-webkit-tap-highlight-color:transparent}
#ttLayer .trow:active{background:rgba(120,230,220,.35);box-shadow:inset 0 0 0 2px #1d8b82,0 0 10px rgba(var(--ttTealRgb),.5)}
#ttLayer .trow .ic{position:relative;flex:0 0 46px;height:46px;border-radius:8px;background:radial-gradient(110% 95% at 50% 38%,#3f2716,#22130a);box-shadow:inset 0 3px 6px rgba(0,0,0,.65),0 0 0 2px #a76d33,0 0 0 3px #4e2d12}
#ttLayer .trow .ic .cxsv,#ttLayer .tcard .pair .src .cxsv{position:absolute;inset:4px;width:auto;height:auto;transform:none}
#ttLayer .trow .nm{flex:1;display:flex;flex-direction:column;line-height:1.15;min-width:0}
#ttLayer .trow .nm b{font:700 16px Georgia,serif;color:var(--kInk)}#ttLayer .trow .nm small{font:italic 12px Georgia,serif;color:#5a3c20}
#ttLayer .trow .tot{font:700 14.5px Georgia,serif;color:#0e5a54;text-align:right;line-height:1.1}#ttLayer .trow .tot small{display:block;font:italic 11px Georgia,serif;color:#5a3c20;font-weight:400}
#ttLayer .tnone{padding:14px 8px;text-align:center;font:italic 14px Georgia,serif;color:#5a3c20}
#ttLayer .tfoot{margin-top:8px;text-align:center;font:italic 12.5px Georgia,serif;color:#5a3c20}
#ttLayer .tcard{position:fixed;left:14px;right:14px;top:50%;transform:translateY(-52%);z-index:40;padding:18px 16px 16px;border-radius:18px;background:linear-gradient(#f8eed6,#e8d4aa);color:var(--kInk);box-shadow:0 0 0 2px #a76d33,0 0 0 4px #4e2d12,0 10px 30px rgba(0,0,0,.6);outline:1px dashed rgba(140,100,50,.55);outline-offset:-7px;font-family:Georgia,serif;text-align:center}
#ttLayer .tcard h3{margin:0 0 4px;font:700 19px/1.2 Georgia,serif}
#ttLayer .tcard p{margin:6px 6px 0;font:14px/1.35 Georgia,serif;color:#4a3320}
#ttLayer .tcard .pair{display:flex;align-items:center;justify-content:center;gap:10px;margin:8px 0 18px}
#ttLayer .tcard .pair .arr{font:700 24px Georgia,serif;color:#1d8b82}
#ttLayer .tcard .pair .cxs.tt{width:84px;height:84px;flex:0 0 84px;border-radius:9px}#ttLayer .tcard .pair .cxs.tt .cxct{font-size:11px}
#ttLayer .tcard .pair .src{position:relative;flex:0 0 84px;height:84px;border-radius:9px;background:radial-gradient(110% 95% at 50% 38%,#3f2716,#22130a);box-shadow:inset 0 3px 6px rgba(0,0,0,.65),0 0 0 2px #a76d33,0 0 0 3px #4e2d12}
#ttLayer .tcard .pair .src .cxsv{inset:7px}
#ttLayer .tcard .pair .src em{position:absolute;left:50%;bottom:-7px;transform:translateX(-50%);padding:0 6px;border-radius:5px;background:linear-gradient(#fcf2da,#e6cfa0);color:#2a160a;font:700 11px/16px Georgia,serif;font-style:normal;white-space:nowrap;box-shadow:0 0 0 1px #8a6234}
#ttLayer .facts{display:flex;justify-content:center;gap:8px;margin:12px 0 4px}#ttLayer .tsheet .facts{margin:8px 0 2px}
#ttLayer .facts div{flex:1;padding:6px 4px;border-radius:10px;background:rgba(110,62,24,.12);box-shadow:inset 0 0 0 1px rgba(110,62,24,.3);font:12px Georgia,serif;color:#5a4026;line-height:1.2;text-align:center}
#ttLayer .facts b{display:block;font:700 15px Georgia,serif;color:#0e5a54}
#ttLayer .tbtns{display:flex;gap:10px;margin-top:14px}
#ttLayer .tbtns .kBtn{flex:1;min-height:50px;padding:0 8px;display:grid;place-items:center;font:700 16px Georgia,serif;margin:0}#ttLayer .tbtns .kBtn.kCream{color:#33200f}
#ttLayer .tsheet .tbtns+.tfoot{margin-top:12px}
#ttLayer .tbar{height:12px;border-radius:7px;background:rgba(60,30,10,.35);box-shadow:inset 0 1px 3px rgba(0,0,0,.5);overflow:hidden;margin:8px 8px 2px}
#ttLayer .tbar i{display:block;height:100%;background:linear-gradient(#ffd98a,#c28a3e)}
#ttLayer .tbarL{font:700 13px Georgia,serif;color:#5a4026;margin-top:2px}
#ttLayer .bigplate{width:154px;height:154px;margin:-45px auto -39px;background:center/100% 100% no-repeat;pointer-events:none}
#ttLayer .ladder{display:flex;justify-content:space-between;margin:10px 6px 0;font:700 12px Georgia,serif;color:#5a3c20}
#ttLayer .ladder span{flex:1;text-align:center}#ttLayer .ladder span.on{color:#0e5a54}
.ttoast{position:fixed;top:calc(16px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:100002;white-space:nowrap;padding:9px 16px;border-radius:14px;background:linear-gradient(#1f4a48,#0f2c2b);color:#e6fffb;font:700 14px Georgia,serif;box-shadow:0 0 0 2px #7ff3e8,0 0 0 4px #4e2d12,0 6px 18px rgba(0,0,0,.5),0 0 16px rgba(var(--ttTealRgb),.5);pointer-events:none}
`.replace(/\n/g, '');
  if (typeof document !== 'undefined' && !document.getElementById('ttCss')) { const e = document.createElement('style'); e.id = 'ttCss'; e.textContent = CSS; document.head.appendChild(e); }

  return { CFG: C, migrate, st, slots, idOf, level, unlocked, openCount, stateOf, count, isTethered, tether, untether, combatEat, awayEat, estimate, slotHTML, rowHTML, tap, pick, close, view: () => V.view, CSS };
})();

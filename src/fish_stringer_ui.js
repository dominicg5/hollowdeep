/* ---------- NOT IN THE BUILD. Placeholder Stringer screen only.
   Dominic (4 Dec): Art will design the menus, buttons, food icons and rarity trim. This file is kept for reference and is not listed in build.sh, so FishStringer is undefined in a normal session. ---------- */
/* ---------- The Fishing Stringer screen (design: fish_size_food_v3.md section 5). A modal: the Food Pouch (portions by rarity), the stringer grouped by species
   (count, grade mix, biggest on the string, record, total lb as flavour, rarity breakdown), tap a species for its fish heaviest first, Process one / all, Feed a beast.
   FishStringer.open() is the entry point; no menu button points at it until Fly Fishing exists. ---------- */
const FishStringer = (() => {
  const F = () => FishFood, C = FISH_FOOD, T = C.TEXT;
  const U = { sp: null, feed: null, bound: false };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const lb = (w) => (w < 10 ? w.toFixed(1) : String(w)) + ' lb';
  const chip = (txt, col, bg) => `<span style="display:inline-block;padding:1px 7px;border-radius:9px;font:700 11px system-ui;color:${col || '#3b2f1e'};background:${bg || 'rgba(60,40,10,.1)'};margin:0 3px 3px 0">${txt}</span>`;
  const rcol = (r) => ({ common: ['#3b2f1e', 'rgba(60,40,10,.12)'], rare: ['#0d4a73', 'rgba(60,150,230,.2)'], super: ['#6a4a00', 'rgba(255,190,40,.35)'] })[r];
  const rchip = (r, n) => chip(`${C.RARITY[r].short}${n != null ? ' ' + n : ''}`, rcol(r)[0], rcol(r)[1]);
  const gname = (id) => F().grade(id).name;
  // the Food Pouch: one row per food item (tier icon, its name, rarity chip, flat HP, count); Feed spends that tier's portions (Bond XP is by rarity)
  function pouchHtml() {
    const L = F().foodList(), B = ownedBeasts().length;
    return `<div class="ffPouch" style="margin:6px 0 10px;padding:8px 10px;border-radius:12px;background:rgba(60,40,10,.08)"><div style="font:700 12px system-ui;opacity:.7">🎒 ${T.pouch}</div>`
      + L.map((x) => `<div class="ffFood" data-tier="${x.tier}" data-r="${x.rarity}" style="display:flex;align-items:center;gap:8px;margin-top:4px"><img src="${x.icon}" width="40" height="40" alt="" style="flex:none"><div style="flex:1;font:700 13px system-ui">${esc(x.name || 'Lv ' + x.tier)} ${rchip(x.rarity)}<span style="opacity:.7;font-weight:600"> +${x.hp} HP</span></div><b style="font:700 14px system-ui">× ${x.n}</b><button class="btn sm alt" data-ffx="pouch" data-r="${x.rarity}" data-t="${x.tier}" ${B ? '' : 'disabled'} style="padding:5px 9px">${T.feed}</button></div>`).join('')
      + (L.length ? '' : '<div style="font:12px system-ui;opacity:.6">Process fish to fill the pouch.</div>') + '</div>';
  }
  const ownedBeasts = () => (typeof Beasts !== 'undefined' && Beasts.owned ? Beasts.owned() : []);
  function groupHtml(g) {
    const open = U.sp === g.sp, rec = g.record;
    let h = `<div class="ffRow" data-ffx="sp" data-sp="${g.sp}" style="margin:6px 0;padding:9px 10px;border-radius:12px;background:${open ? 'rgba(60,40,10,.14)' : 'rgba(60,40,10,.07)'};cursor:pointer;touch-action:manipulation">`
      + `<div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font:700 15px system-ui">${esc(g.name)}</b><span style="font:700 13px system-ui">× ${g.n}</span></div>`
      + `<div style="margin-top:3px">${g.rarity.map((x) => rchip(x.id, g.mixed ? x.n : null)).join('')}${g.mix.map((m) => chip(`${m.n} ${m.name}`)).join('')}</div>`
      + `<div style="font:12px system-ui;opacity:.75">${T.biggest} ${lb(g.biggest.w)} (${gname(g.biggest.g)})${rec ? ` · ${T.record} ${lb(rec.w)} (${gname(rec.g)})` : ''} · ${lb(g.totalLb).replace(' lb', '')} lb total</div></div>`;
    if (open) h += `<div style="margin:-2px 0 8px 8px">${F().list(g.sp).map((q) => `<div style="display:flex;align-items:center;gap:6px;padding:5px 8px;border-radius:9px;background:rgba(255,255,255,.45);margin-bottom:4px"><div style="flex:1;font:600 13px system-ui">${lb(q.w)} · ${gname(q.g)} ${rchip(q.r)}<span style="opacity:.6;font-weight:500"> ${F().portionsOf(q.g)} portion${F().portionsOf(q.g) > 1 ? 's' : ''}</span></div><button class="btn sm alt" data-ffx="proc" data-id="${q.id}" style="padding:5px 9px">${T.process}</button><button class="btn sm" data-ffx="feedf" data-id="${q.id}" ${ownedBeasts().length ? '' : 'disabled'} style="padding:5px 9px">${T.feed}</button></div>`).join('')}</div>`;
    return h;
  }
  function feedHtml() {
    const f = U.feed, B = ownedBeasts(); if (!f) return '';
    return `<div style="margin:8px 0;padding:8px 10px;border-radius:12px;background:rgba(255,255,255,.55)"><div style="display:flex;justify-content:space-between"><b style="font:700 13px system-ui">Feed which beast?</b><button class="btn ghost sm" data-ffx="feedx" style="padding:3px 9px">Cancel</button></div>`
      + B.map((q) => { const used = F().fedToday(q.uid), cap = C.FEED_CAP_XP; return `<div style="display:flex;align-items:center;gap:8px;margin-top:6px"><div style="flex:1;font:600 13px system-ui">${esc(Beasts.name(q.id))}<div style="height:5px;border-radius:3px;background:rgba(60,40,10,.15);margin-top:3px"><div style="height:5px;border-radius:3px;background:#6fae6c;width:${Math.round(100 * used / cap)}%"></div></div><span style="font:11px system-ui;opacity:.65">${Math.round(used)}/${cap} Bond XP today</span></div><button class="btn sm" data-ffx="to" data-uid="${q.uid}" ${used >= cap ? 'disabled' : ''} style="padding:5px 9px">${f.fish != null ? T.feed : 'Feed'}</button>${f.fish == null ? `<button class="btn sm alt" data-ffx="cap" data-uid="${q.uid}" ${used >= cap ? 'disabled' : ''} style="padding:5px 9px">To cap</button>` : ''}</div>`; }).join('') + '</div>';
  }
  function html() {
    const G = F().groups(), n = F().count();
    return `<div class="ffSheet"><div style="display:flex;justify-content:space-between;align-items:center"><h2 style="margin:0">🎣 ${T.title}</h2><button class="btn ghost sm" data-ffx="close" style="padding:4px 10px">Close</button></div>`
      + `<div style="font:12px system-ui;opacity:.7;margin-top:2px">${n} fish hanging · no limit</div>` + pouchHtml() + feedHtml()
      + (G.length ? `<div style="display:flex;justify-content:space-between;align-items:center"><b style="font:700 13px system-ui;opacity:.75">By species · tap for each fish</b><button class="btn sm deep" data-ffx="all" style="padding:5px 10px">${T.processAll}</button></div>${G.map(groupHtml).join('')}` : `<div style="padding:18px 6px;text-align:center;font:13px system-ui;opacity:.65">${T.empty}</div>`) + '</div>';
  }
  function draw() { if (typeof ui === 'undefined' || ui.modal !== 'fish-stringer') return; const body = document.getElementById('modalBody'), y = (body.querySelector('.sheet') || body).scrollTop; body.innerHTML = html(); const sh = document.querySelector('#modal .sheet'); if (sh) sh.scrollTop = y; }
  function click(e) {
    if (typeof ui === 'undefined' || ui.modal !== 'fish-stringer') return; const b = e.target.closest('[data-ffx]'); if (!b || b.disabled) return; const a = b.dataset.ffx, d = b.dataset;
    if (a === 'close') { closeModal(); return; }
    if (a === 'sp') U.sp = U.sp === d.sp ? null : d.sp;
    else if (a === 'proc') { const r = F().process(+d.id); if (r.fish) toast(`+${r.portions} ${C.RARITY[C.RARITY_ORDER.find((k) => Object.values(r.got).some((e) => e[k]))].short} portion${r.portions > 1 ? 's' : ''}`); }
    else if (a === 'all') { const r = F().process('all'); if (r.fish) toast(`Processed ${r.fish} fish: ${r.portions} portions`); U.sp = null; }
    else if (a === 'feedf') U.feed = { fish: +d.id };
    else if (a === 'pouch') U.feed = { fish: null, rarity: d.r, tier: d.t != null ? +d.t : undefined };
    else if (a === 'feedx') U.feed = null;
    else if (a === 'to' || a === 'cap') {
      const f = U.feed; if (!f) return; const r = a === 'cap' ? F().feedUpToCap(+d.uid, { rarity: f.rarity, tier: f.tier }) : F().feed(+d.uid, f.fish != null ? { fish: f.fish } : { rarity: f.rarity, tier: f.tier });
      if (r && r.ok) toast(`+${Math.round(r.xp)} Bond XP${r.room <= 0 ? ' (daily cap)' : ''}`); else toast(r && r.why === 'cap' ? 'That beast is full for today' : 'Nothing to feed');
      if (!r || !r.ok || f.fish != null || F().foodList().filter((x) => x.rarity === f.rarity && (f.tier == null || x.tier === f.tier)).length === 0) U.feed = null;
    }
    draw();
  }
  function open() { if (!U.bound) { document.getElementById('modalBody').addEventListener('click', click); U.bound = true; } U.sp = null; U.feed = null; openModal(html(), 'fish-stringer'); }
  return { open, draw, html, state: U };
})();

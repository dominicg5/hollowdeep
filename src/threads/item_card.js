/* ---------- THREAD / BRAID DETAIL CARD (Dominic via Art, 3 Dec 2026: "If you select a braid it should show the stats" / "Give that to dev").
   Tapping a Thread or Braid in the Idle Menu's in-panel picker (the list that replaced the old Backpack) opens a cream parchment card: framed icon,
   name, a tier pill (Common / Uncommon / Rare / Epic, or "Braid · Boss drop"), one short line per stat with its v3 category dot, and Equip (the
   existing tpick flow). A Braid lists all three of its Thread effects (from ThreadKit / thread_list_v3.md; no invented magnitudes). A Thread shows
   its bag stack (×N) when more than one is held. No close control: tapping outside the card (the catcher) dismisses it. The list's selection ring
   is a light cream + gold hairline (lighter than Art's mock). Layout and sizes match Art's item_detail.py at 1× (card 310×131+, icon 50, name 16,
   stats 12, Equip 66×26). Effects are not applied in game; the card only shows them.
   Public API (window.ThreadItemCard): CSS, tier(item) stats(item) html(item, count) ---------- */
const ThreadItemCard = (() => {
  const BREE = '"Bree Serif",Georgia,serif', BODY = 'Georgia,serif';
  // tiers: prefer the live drop table (THREAD_DROPS.TIER on origin/main 60c0082); fall back to the v3 list
  const TIER_OF = {
    strength: 'common', accuracy: 'common', vigor: 'common', warding: 'common', bounty: 'common', insight: 'common', pick: 'common', study: 'common', tin: 'common',
    recovery: 'uncommon', mending: 'uncommon', vein: 'uncommon', copper: 'uncommon', coal: 'uncommon', foreman: 'uncommon', surplus: 'uncommon', stirring: 'uncommon', stride: 'uncommon',
    leeching: 'rare', parry: 'rare', bulwark: 'rare', call: 'rare', persistence: 'rare', kindling: 'rare', iron: 'rare', gold: 'rare',
    torque: 'epic', tempering: 'epic', endurance: 'epic', kinship: 'epic',
  };
  const TIER_LABEL = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic', braid: 'Braid · Boss drop' };
  // light wash of the frame colour + dark ink (Art's item_detail.py TIER_PILL)
  const TIER_PILL = {
    common:   { fill: '#b7b5b1', ink: '#3c3832' },
    uncommon: { fill: '#ccb19b', ink: '#502c14' },
    rare:     { fill: '#dacca3', ink: '#5a461c' },
    epic:     { fill: '#e9dab2', ink: '#5a4614' },
    braid:    { fill: '#d3c09b', ink: '#503712' },
  };
  const CSS = `
#idleMenu .imItemCatch{position:absolute;left:0;right:0;top:0;bottom:52px;z-index:8}
#idleMenu .imItemCard{position:absolute;left:24px;bottom:56px;width:310px;min-height:131px;box-sizing:border-box;padding:11px;border-radius:11px;z-index:9;
  background:linear-gradient(180deg,#fff8ea,#eee0bb);border:1px solid #c4a056;box-shadow:0 4px 10px rgba(20,12,6,.35),inset 0 0 0 0.5px #d4bc8c;color:#2b1a10}
#idleMenu .imItemCard .hd{display:flex;align-items:flex-start;gap:8px;min-height:50px}
#idleMenu .imItemCard .ic{flex:none;width:50px;height:50px;border-radius:8px;box-sizing:border-box;border:1.5px solid #b98c3e;background:#2a1c12;box-shadow:0 0 0 1px #2b1a10,inset 0 0 0 1px #2b1a10;overflow:hidden;display:flex;align-items:center;justify-content:center}
#idleMenu .imItemCard .ic img{width:50px;height:50px;object-fit:contain;display:block}
#idleMenu .imItemCard .meta{flex:1;min-width:0;padding-top:1px}
#idleMenu .imItemCard .nm{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 5px;min-width:0;font:16px/1.2 ${BREE};color:#2b1a10}
#idleMenu .imItemCard .nm b{font-weight:400;min-width:0;overflow:visible;white-space:normal}
#idleMenu .imItemCard .nm .stk{flex:none;font:12px/1.2 ${BREE};color:#5f4f3e}
#idleMenu .imItemCard .pill{display:inline-block;margin-top:6px;padding:1.5px 5px;border-radius:5.5px;font:700 8px/1.3 ${BODY};border:0.5px solid;vertical-align:middle;white-space:nowrap}
#idleMenu .imItemCard .eq{flex:none;width:66px;height:26px;margin-top:12px;border:0;border-radius:11px;padding:0;cursor:pointer;
  background:linear-gradient(180deg,#489688 0 40%,#378376 40% 100%);color:#fff8ea;font:14px/26px ${BREE};box-shadow:0 1.5px 0 #28645a;letter-spacing:.01em}
#idleMenu .imItemCard .eq:active{transform:translateY(1px);box-shadow:0 .5px 0 #28645a}
#idleMenu .imItemCard .sts{margin:9px 0 0;padding:0;list-style:none}
#idleMenu .imItemCard .sts li{display:flex;align-items:center;gap:8px;min-height:18px;font:12px/1.3 ${BREE};color:#2b1a10}
#idleMenu .imItemCard .sts .dot{flex:none;width:8px;height:8px;border-radius:50%;box-shadow:0 0 0 1px #2b1a10}
#idleMenu .imList{padding:3px 3px 0}
#idleMenu .imList.cardon{padding-bottom:140px}
#idleMenu .imList .imRow.sel{background:rgba(255,248,234,.5);border-radius:8px;border-bottom-color:transparent;
  box-shadow:0 0 0 2px #fff8ea,0 0 0 3.5px rgba(196,160,86,.7)}
`;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const TIER_MAP = { c: 'common', u: 'uncommon', r: 'rare', e: 'epic' };
  function tier(it) {
    if (it && it.kind === 'braid') return 'braid';
    const id = it && it.id;
    const d = (typeof THREAD_DROPS !== 'undefined' && THREAD_DROPS.TIER) ? THREAD_DROPS.TIER[id] : null;
    if (d && TIER_MAP[d]) return TIER_MAP[d];
    return (id && TIER_OF[id]) || 'common';
  }
  function stats(it) {
    if (!it) return [];
    const K = typeof ThreadKit !== 'undefined' ? ThreadKit : null;
    if (it.kind === 'braid' && it.parts && K) return it.parts.map((id) => { const q = K.item(id); return q ? { id: q.id, cat: q.cat, col: q.col, text: q.effect } : null; }).filter(Boolean);
    return [{ id: it.id, cat: it.cat, col: it.col, text: it.effect }];
  }
  function html(it, count) {
    if (!it) return '';
    const t = tier(it), pill = TIER_PILL[t] || TIER_PILL.common, n = Math.max(0, Math.floor(count || 0)), lines = stats(it);
    const stk = (it.kind !== 'braid' && n > 1) ? `<span class="stk" data-stack="${n}">\u00d7${n}</span>` : '';
    return `<div class="imItemCard" data-item-card="${esc(it.id)}" data-kind="${esc(it.kind)}">`
      + `<div class="hd"><span class="ic"><img src="${esc(it.icon)}" alt="" draggable="false"></span>`
      + `<div class="meta"><div class="nm"><b>${esc(it.name)}</b>${stk}</div>`
      + `<span class="pill" data-tier="${t}" style="background:${pill.fill};color:${pill.ink};border-color:${pill.ink}">${esc(TIER_LABEL[t])}</span></div>`
      + `<button class="eq" type="button" data-act="tpick" data-id="${esc(it.id)}">Equip</button></div>`
      + `<ul class="sts">` + lines.map((s) => `<li data-stat="${esc(s.id)}"><i class="dot" style="background:${esc(s.col)}"></i>${esc(s.text)}</li>`).join('') + `</ul>`
      + `</div>`;
  }
  return { CSS, tier, stats, html, TIER_OF, TIER_LABEL };
})();

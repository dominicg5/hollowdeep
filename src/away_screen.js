/* ---------- THE 'WHILE YOU WERE AWAY' SCREEN (Dominic, 6 Dec 2026; Art's away_screen_v1, approved). It replaces the old away card in src/idle_menu.js.
   One card per return: the time away (+ a cap chip only when the 72 h cap was hit), an XP-per-skill tile grid, then one section per task that really ran, with the game's real icons.
   Nothing is invented: the centre task's batch is the 'hd:idleaway' summary IdleCombat.accrue already builds (combat / mining / fishing / cooking), the drills are the ore
   the field drills mined during simulateAway() (their d.mined counters, before -> after), and the beasts are the Bond XP the idle slots earned for the gap (BeastBond.accrue),
   with the beast XP + captures of that same combat summary. Every number, text and path is in AWAY_SCREEN_CFG (src/away_screen_data.js).
   AwayScreen.model(input) -> { ms, capped, xp:{skill:n}, rows:[...] } ; .html(model) ; .show(input) draws it (waits for the play screen) ; .close() ; .input() reads what a return produced. ---------- */
const AwayScreen = (() => {
  const C = AWAY_SCREEN_CFG, X = C.TEXT, R = { snap: null, collect: false, L: null, sum: null };
  const fill = (t, o) => String(t).replace(/\{(\w+)\}/g, (m, k) => (o[k] != null ? o[k] : m));
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fmt = (n) => { n = Math.round(n || 0); return n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'k' : n.toLocaleString('en-US'); };
  const dur = (ms) => { const m = Math.round(ms / 60000); if (m >= 60 && m % 60 === 0) return Math.floor(m / 60) + ' h'; return m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min' : m + ' min'; }; // 72 h, 5 h 50 min, 45 min
  const T = () => (typeof IDLE_MENU !== 'undefined' ? IDLE_MENU.TEXT : {});
  const FUI = () => (typeof FISHING_UI !== 'undefined' ? FISHING_UI : null), CCFG = () => (typeof COOKING_CFG !== 'undefined' ? COOKING_CFG : null);
  const capH = () => (typeof CONFIG !== 'undefined' && CONFIG.offlineCapHours) || (typeof IdleCombat !== 'undefined' && IdleCombat.CFG.TIMER.CAP_H) || 72;
  const img = (src, cls) => `<img${cls ? ` class="${cls}"` : ''} src="${src}" alt="" draggable="false">`;
  const chip = (inner, cls) => `<span class="chip${cls ? ' ' + cls : ''}">${inner}</span>`;
  const itemSrc = (id) => C.ICON.replace('{id}', String(id).replace(/:/g, '__'));
  const oreSrc = (t) => C.ART.ore.replace('{id}', encodeURIComponent(t || 'tin'));
  const oreName = (t) => { const O = typeof Explore !== 'undefined' && Explore.ORE_LOOK; return (O && O[t] && O[t].name) || (t ? t[0].toUpperCase() + t.slice(1) : '-'); };
  const skillName = (k) => (k === 'fishing' && typeof FISHING_CFG !== 'undefined' ? FISHING_CFG.NAME : k === 'cooking' && CCFG() ? CCFG().NAME : C.NAMES[k]);
  const skillIcon = (k) => { const m = typeof Skills !== 'undefined' && Skills.SKILL_ICONS; return itemSrc((m && m[k]) || 'skill:' + k); };
  const xpOf = (k) => (typeof Skills === 'undefined' ? 0 : k === 'combat' ? (typeof S !== 'undefined' && S.combat && S.combat.xp) || 0 : Skills.xp(k) || 0);

  // ---- the model: what ran, in the order of C.ORDER ----
  // input = { L: the centre task's away summary (IdleCombat.st().last) | null, ms, capped, drill: { oreId: n }, drillXp, bond: n, sent: [species ids] }
  function model(inp) {
    inp = inp || {}; const L = inp.L || null, xp = {}, rows = {}, add = (k, n) => { if (n > 0) xp[k] = (xp[k] || 0) + n; };
    const ms = L ? L.ms : inp.ms || 0, capped = L ? L.cappedFrom > L.ms : !!inp.capped, mode = L ? (L.mode || 'combat') : '';
    const hookChips = []; if (L) for (const k in (L.ext || {})) for (const t of ((L.ext[k] && L.ext[k].chips) || [])) hookChips.push(t);
    if (L && mode === 'combat' && (L.kills > 0 || L.reason || hookChips.length)) { add('combat', L.xp);
      const bad = L.reason ? [L.reason === 'nosword' ? T().noSword : T().strong] : [];
      if (L.lost > 0) bad.push(fill(T().lost, { n: fmt(L.lost) }));
      rows.combat = { id: 'combat', icon: C.ART.swords, name: X.combat, sub: L.name, chips: (L.kills > 0 ? [{ ico: C.ART.swords, t: fill(X.kills, { n: fmt(L.kills) }) }] : []).concat(L.coins > 0 ? [{ ico: C.ART.coin, t: fill(X.coins, { n: fmt(L.coins) }) }] : [], hookChips.map((t) => ({ t }))), bad }; }
    if (L && mode === 'mining' && (L.ore > 0 || L.reason || L.lost > 0)) { add('mining', L.xp); const bad = [];
      if (L.reason) bad.push(L.reason === 'nopick' ? T().noPick : L.reason === 'weak' ? T().weakPick : L.reason === 'full' ? T().fullBag : T().strong); if (L.lost > 0) bad.push(fill(T().oreLost, { n: fmt(L.lost) }));
      rows.mining = { id: 'mining', icon: oreSrc(L.kind), name: X.mining, sub: L.name, chips: L.ore > 0 ? [{ ico: oreSrc(L.kind), t: fill(X.ore, { n: fmt(L.ore), name: L.name }) }] : [], bad }; }
    if (L && mode === 'fishing' && FUI() && (((L.ext || {}).casts > 0) || L.reason)) { const F = FUI().TEXT, e = L.ext || {}, R3 = e.fish || { common: 0, rare: 0, super: 0 }, fresh = e.fresh || []; add('fishing', L.xp);
      const FC = typeof FISHING_CFG !== 'undefined' ? FISHING_CFG.TEXT : {}, why = L.reason === 'level' ? fill(FC.lock || '', { n: L.need }) : L.reason === 'norod' ? FC.noRod : FC.far;
      rows.fishing = { id: 'fishing', icon: FUI().G_FISH, name: skillName('fishing'), sub: L.name, bad: L.reason ? [why] : [],
        chips: e.casts > 0 ? [{ ico: FUI().G_FISH, t: fill(F.casts, { n: fmt(e.casts) }) }, { rar: 'c', t: fill(F.rar.common, { n: fmt(R3.common) }) }, { rar: 'r', t: fill(F.rar.rare, { n: fmt(R3.rare) }) }, { rar: 's', t: fill(F.rar.super, { n: fmt(R3.super) }) }]
          .concat(fresh.map((sp) => ({ cls: 'new', ico: FUI().FISH.replace('{id}', encodeURIComponent(sp)), icoCls: 'sp', t: fill(F.fresh, { f: typeof FishFood !== 'undefined' && FishFood.SP[sp] ? FishFood.SP[sp].name : sp }) })), e.L1 > e.L0 ? [{ cls: 'lvup', t: fill(F.lvUp, { a: e.L0, b: e.L1 }) }] : []) : [] }; }
    if (L && mode === 'cooking' && CCFG() && (((L.ext || {}).cooked > 0) || L.reason)) { const e = L.ext || {}, fd = e.food || {}; add('cooking', L.xp);
      const lvNeed = () => { try { const g = Cooking.species().filter((x) => !x.ok).sort((a, b) => a.need - b.need)[0]; return g ? g.need : ''; } catch (er) { return ''; } };
      rows.cooking = { id: 'cooking', icon: C.ART.cook, name: X.cooking, sub: L.name, bad: L.reason === 'full' ? [CCFG().TEXT.FULL] : L.reason === 'level' ? [fill(CCFG().TEXT.COOK_LV, { n: lvNeed() })] : [],
        chips: Object.keys(fd).map((id) => { const m = /^food:lv(\d+)_(\w+)$/.exec(id); return m ? { ico: CCFG().UI.FOOD.replace('{n}', m[1]).replace('{r}', m[2]).replace('{k}', C.FOOD_SCALE), icoCls: 'fi', t: '&times;' + fmt(fd[id]), raw: true } : null; }).filter(Boolean) }; }
    const dr = Object.keys(inp.drill || {}).filter((k) => inp.drill[k] > 0);
    if (dr.length) { add('mining', inp.drillXp); rows.drill = { id: 'drill', icon: C.ART.drill, name: X.drill, sub: '', chips: dr.map((k) => ({ ico: oreSrc(k), t: fill(X.ore, { n: fmt(inp.drill[k]), name: oreName(k) }) })), bad: [] }; }
    // (t1293u) BEASTS AND PETS: one row per beast / pet that did something while away, in the same row style (round portrait, name, sub = what it worked on, chips).
    // L.jobs = one entry per idle job the away gap paid (IdleCombat.accrue: centre + side slots). inp.bondL = Bond XP per uid paid on this return. inp.mole = the Mole's side-slot smithing paid for the gap.
    const jobs = Array.isArray(inp.jobs) ? inp.jobs : (L && Array.isArray(L.jobs) ? L.jobs : null), bondL = inp.bondL || [], moleSide = inp.mole || null;
    const sent = inp.sent || [], bs = L && L.beasts, bond = inp.bond || 0;
    const BX = typeof Beasts !== 'undefined' ? Beasts : null, isMole = (u) => String(u) === 'mole';
    const rowOf = (u) => { if (isMole(u)) { try { return typeof PetView !== 'undefined' && PetView.moleRow ? PetView.moleRow() : null; } catch (e) { return null; } } return BX && BX.get ? BX.get(+u) : null; };
    const beastRows = [];
    if (jobs || moleSide || bondL.length) {
      const who = {}, W = (u) => who[String(u)] || (who[String(u)] = { uid: u, kills: 0, coins: 0, bxp: 0, bond: 0, cap: [], drops: [], subs: [], made: {}, smithXp: 0, smith: false, fought: false });
      const loose = [];   // captures from You's idle combat when no following beast earned XP from it
      for (const j of jobs || []) {
        const drops = []; for (const k in (j.ext || {})) for (const t of ((j.ext[k] && j.ext[k].chips) || [])) drops.push(t);
        if (j.mode === 'smithing') { if (j.fighter === 'mole') { const w = W('mole'); w.smith = true; const e = j.ext || {}; if (e.out && e.made > 0) w.made[e.out] = (w.made[e.out] || 0) + e.made; w.smithXp += j.xp || 0; } continue; }
        if (j.mode !== 'combat') continue;
        const bx = (j.beasts && j.beasts.xp) || [], cap = (j.beasts && j.beasts.captured) || [];
        if (j.fighter === 'her') {   // You fought: the following beasts (the equipped party) earn beast XP from it
          const got = bx.filter((q) => q && q.gained > 0); for (const q of got) W(q.uid).bxp += q.gained;
          if (got.length) for (const id of cap) W(got[0].uid).cap.push(id); else loose.push(...cap);
          continue; }
        const w = W(j.fighter); w.fought = true; w.kills += j.kills || 0; w.coins += j.coins || 0; if (j.name && !w.subs.includes(j.name)) w.subs.push(j.name);
        for (const q of bx) if (q && q.gained > 0) W(q.uid).bxp += q.gained;
        for (const id of cap) w.cap.push(id);
        for (const t of drops) if (!w.drops.includes(t)) w.drops.push(t);
      }
      if (moleSide) { const w = W('mole'); w.smith = true; for (const k in (moleSide.made || {})) if (moleSide.made[k] > 0) w.made[k] = (w.made[k] || 0) + moleSide.made[k]; w.smithXp += moleSide.xp || 0; }
      for (const q of bondL) if (q && q.gained > 0 && q.uid != null) W(q.uid).bond += q.gained;
      const lvOf = (u, gained) => { const q = rowOf(u); if (!q || !(gained > 0) || !BX) return null; const now = +(q.xp || 0), a = BX.level(Object.assign({}, q, { xp: Math.max(0, now - gained) })), b = BX.level(q); return b > a ? { a, b } : null; };
      const nameOf = (u) => { const q = rowOf(u); if (q && typeof BeastBond !== 'undefined' && BeastBond.nameOf) { const n = BeastBond.nameOf(q); if (n) return n; } if (isMole(u)) return C.MOLE_NAME; return q && BX ? BX.name(q.id) : ''; };
      const portOf = (u) => { const q = rowOf(u); return C.ART.creature.replace('{id}', (q && q.id) || (isMole(u) ? 'mole_pet' : 'tin_golem')); };
      const itemName = (id) => { const it = typeof Craft !== 'undefined' && Craft.ITEMS && Craft.ITEMS[id]; return (it && it.name) || id; };
      const capChips = (list) => { const caps = {}; for (const id of list) caps[id] = (caps[id] || 0) + 1; return Object.keys(caps).map((id) => ({ ico: C.ART.creature.replace('{id}', id), t: fill(X.capturedN, { n: fmt(caps[id]), name: BX ? BX.name(id) : id }) })); };
      for (const k of Object.keys(who)) { const w = who[k];
        const made = Object.keys(w.made).filter((id) => w.made[id] > 0), lv = lvOf(w.uid, w.bxp), chips = [];
        if (w.kills > 0) chips.push({ ico: C.ART.swords, t: fill(X.kills, { n: fmt(w.kills) }) });
        if (w.coins > 0) chips.push({ ico: C.ART.coin, t: fill(X.coins, { n: fmt(w.coins) }) });
        for (const id of made) chips.push({ ico: itemSrc(id), t: fill(X.made, { n: fmt(w.made[id]), name: itemName(id) }) });
        if (w.bxp > 0) chips.push({ t: fill(X.beastXp, { n: fmt(w.bxp) }) });
        if (lv) chips.push({ cls: 'lvup', t: fill(X.lv, { a: lv.a, b: lv.b }) });
        if (w.smithXp > 0) chips.push({ t: fill(X.smithXp, { n: fmt(w.smithXp) }) });
        if (w.bond > 0) chips.push({ ico: C.ART.star, icoCls: 'star', t: fill(X.bond, { n: fmt(w.bond) }) });
        for (const t of w.drops) chips.push({ t });
        chips.push(...capChips(w.cap));
        if (!chips.length) continue;
        beastRows.push({ id: 'beasts', meds: [portOf(w.uid)], name: nameOf(w.uid), sub: w.smith && !w.fought ? X.smithing : w.subs.join(', '), chips, bad: [] });
      }
      if (loose.length && beastRows.length) beastRows[beastRows.length - 1].chips.push(...capChips(loose));
      else if (loose.length) { const bxp0 = bs && bs.xp ? bs.xp.reduce((a, q) => a + (q.gained || 0), 0) : 0;
        beastRows.push({ id: 'beasts', meds: sent.map((id) => C.ART.creature.replace('{id}', id)), name: X.beasts, sub: sent.map((id) => (BX ? BX.name(id) : id)).join(', '), bad: [], chips: capChips(loose) }); void bxp0; }
      // the centre Combat row is You's own fight: when only beasts fought in the centre (L built from a beast's side slot), that row is the beast's, drawn above
      if (rows.combat && jobs && jobs.length && !jobs.some((j) => j.mode === 'combat' && j.slot === 'c')) delete rows.combat;
      else if (rows.combat && jobs) { const cj = jobs.find((j) => j.mode === 'combat' && j.slot === 'c');
        if (cj && cj.fighter !== 'her') delete rows.combat;
        else if (cj) { const hc = []; for (const k in (cj.ext || {})) for (const t of ((cj.ext[k] && cj.ext[k].chips) || [])) hc.push(t);
          rows.combat.chips = (cj.kills > 0 ? [{ ico: C.ART.swords, t: fill(X.kills, { n: fmt(cj.kills) }) }] : []).concat(cj.coins > 0 ? [{ ico: C.ART.coin, t: fill(X.coins, { n: fmt(cj.coins) }) }] : [], hc.map((t) => ({ t })));
          if (!rows.combat.chips.length && !rows.combat.bad.length) delete rows.combat; } }
    } else {
      const bxp = bs && bs.xp ? bs.xp.reduce((a, q) => a + (q.gained || 0), 0) : 0, cap = bs && bs.captured ? bs.captured.length : 0;
      if ((sent.length && (bond > 0 || bxp > 0)) || cap > 0) rows.beasts = { id: 'beasts', meds: sent.map((id) => C.ART.creature.replace('{id}', id)), name: X.beasts, sub: sent.map((id) => (typeof Beasts !== 'undefined' ? Beasts.name(id) : id)).join(', '), bad: [],
        chips: (bond > 0 ? [{ ico: C.ART.star, icoCls: 'star', t: fill(X.bond, { n: fmt(bond) }) }] : []).concat(bxp > 0 ? [{ t: fill(X.beastXp, { n: fmt(bxp) }) }] : [], cap > 0 ? [{ t: fill(X.captured, { n: fmt(cap) }) }] : []) };
    }
    const ordered = C.ORDER.map((k) => rows[k]).filter(Boolean), bi = C.ORDER.indexOf('beasts');
    const before = C.ORDER.slice(0, bi).flatMap((k) => (rows[k] ? [rows[k]] : [])), after = C.ORDER.slice(bi + 1).flatMap((k) => (rows[k] ? [rows[k]] : []));
    void ordered;
    return { ms, capped, xp, rows: before.concat(beastRows.length || rows.beasts ? (beastRows.length ? beastRows : [rows.beasts]) : [], after) }; }


  // ---- the markup (Art's classes: awTime / awXp / awList / awRow) ----
  const chipHTML = (c) => { const inner = (c.ico ? img(c.ico, c.icoCls || '') : '') + (c.rar ? '<i></i>' : '') + (c.raw ? c.t : esc(c.t)); return c.rar ? `<span class="chip rar ${c.rar}">${inner}</span>` : chip(inner, c.cls); };
  const rowHTML = (r) => `<div class="awRow" data-task="${r.id}"><div class="awRowH">${r.meds ? `<span class="awMeds">${r.meds.map((s) => img(s, 'awMed')).join('')}</span>` : img(r.icon, 'awRowIco')}<span class="awRowId"><span class="awRowName">${esc(r.name)}</span>${r.sub ? `<span class="awRowSub">${esc(r.sub)}</span>` : ''}</span></div>`
    + `<div class="imChips">${r.chips.map(chipHTML).join('')}${r.bad.map((t) => chip(esc(t), 'bad')).join('')}</div></div>`;
  function html(m) { const cells = C.SKILLS.filter((k) => m.xp[k] > 0).map((k) => `<div class="awXpItem" data-xp="${k}"><span class="awSk">${img(skillIcon(k))}</span><span class="awXpTxt"><span class="awXpAmt">${esc(fill(X.xp, { n: fmt(m.xp[k]) }))}</span><span class="awXpName">${esc(skillName(k))}</span></span></div>`);
    return `<h3>${esc(X.title)}</h3><div class="awTime">${chip(esc(dur(m.ms)))}${m.capped ? chip(esc(dur(capH() * 3600e3) + ' ' + X.max), 'cap') : ''}</div>`
      + (cells.length ? `<div class="awXp">${cells.join('')}</div>` : '') + `<div class="awList">${m.rows.map(rowHTML).join('')}</div><div class="imOk"><button class="imB">${esc(X.ok)}</button></div><div class="awFade" aria-hidden="true"></div>`; }

  // ---- the look: every number from AWAY_SCREEN_CFG ----
  const CSS = (() => { const K = C.CARD, TT = C.TITLE, XP = C.XP, RW = C.ROW, CH = C.CHIP, OK = C.OK, FD = C.FADE, B = C.FONT.title, BODY = C.FONT.body, A = `#${C.ID}`;
    return `${A}{position:fixed;left:50%;top:${K.top}px;transform:translateX(-50%);z-index:${K.z};width:min(${K.width}px,calc(100vw - ${K.sideGap}px));max-height:calc(100% - ${K.top}px - ${K.bottomGap}px);display:flex;flex-direction:column;box-sizing:border-box;padding:${K.pad};overflow:hidden;border-radius:${K.radius}px;border:${K.border};background:${K.bg};box-shadow:${K.shadow};color:${K.color};font:${K.size}px ${BODY};font-variant-numeric:lining-nums}
${A} h3{display:block;margin:0 0 ${TT.mb}px;font:${TT.size}px/${TT.line} ${B};color:${K.color}}
${A} .awTime{display:flex;flex-wrap:wrap;gap:${C.TIME.gap}px;margin:0 0 ${C.TIME.mb}px}
${A} .awXp{display:grid;grid-template-columns:repeat(${XP.cols},1fr);gap:${XP.gap}px;margin:0 0 ${XP.mb}px}
${A} .awXpItem{display:flex;align-items:center;gap:${XP.cellGap}px;min-width:0;background:${XP.cellBg};border:${XP.cellBorder};border-radius:${XP.cellRadius}px;padding:${XP.cellPad};box-sizing:border-box}
${A} .awSk{width:${XP.icon}px;height:${XP.icon}px;flex:none;border-radius:${XP.cellRadius}px;background:radial-gradient(110% 95% at 50% 38%,#3f2716,#22130a);box-shadow:inset 0 3px 6px rgba(0,0,0,.65),0 0 0 2px #a76d33,0 0 0 3px #4e2d12;display:flex;align-items:center;justify-content:center;overflow:hidden}
${A} .awSk img{width:${XP.iconPct}%;height:${XP.iconPct}%;object-fit:contain;pointer-events:none;filter:drop-shadow(0 1px 1px rgba(0,0,0,.45))}
${A} .awXpTxt{min-width:0;line-height:1.2}${A} .awXpAmt{display:block;font:700 ${XP.amt}px/1.2 ${BODY};color:${K.color};font-variant-numeric:lining-nums}${A} .awXpName{display:block;font:${XP.name}px/1.2 ${BODY};color:${XP.nameColor};overflow-wrap:break-word}
${A} .awList{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;touch-action:pan-y;padding:0 1px 2px}
${A} .awRow{padding:${RW.pad};border-top:${RW.rule}}
${A} .awRowH{display:flex;align-items:center;gap:${RW.headGap}px;margin:0 0 ${RW.headMb}px;min-width:0}${A} .awRowIco{width:${RW.icon}px;height:${RW.icon}px;flex:none;object-fit:contain}
${A} .awMeds{display:flex;align-items:center;gap:${RW.medGap}px;flex:none}${A} .awMed{width:${RW.med}px;height:${RW.med}px;flex:none;border-radius:50%;box-sizing:border-box;border:${RW.medBorder};box-shadow:0 0 0 1px ${K.color};background:${RW.medBg};overflow:hidden;display:block;object-fit:contain}
${A} .awRowId{min-width:0}${A} .awRowName{display:block;font:${RW.name}px/1.15 ${B};color:${K.color};overflow-wrap:break-word}${A} .awRowSub{display:block;font:${RW.sub}px/1.2 ${BODY};color:${RW.subColor};overflow-wrap:break-word;margin-top:1px}
${A} .imChips{display:flex;flex-wrap:wrap;gap:${CH.gap}px;margin:0}
${A} .chip{display:inline-flex;align-items:center;gap:${CH.inGap}px;height:${CH.h}px;padding:0 ${CH.padX}px;border-radius:${CH.radius}px;background:${CH.bg};border:${CH.border};color:${CH.color};font:700 ${CH.size}px ${BODY};white-space:nowrap;font-variant-numeric:lining-nums;max-width:100%;box-sizing:border-box}
${A} .chip img{width:${CH.icon}px;height:${CH.icon}px;object-fit:contain;flex:none}${A} .chip img.sp{width:${CH.sp[0]}px;height:${CH.sp[1]}px}${A} .chip img.fi{width:${CH.fi}px;height:${CH.fi}px}${A} .chip img.star{width:${CH.star}px;height:${CH.star}px}
${A} .chip.cap{background:${CH.cap.bg};border-color:${CH.cap.border}}${A} .chip.bad{background:${CH.bad.bg};border-color:${CH.bad.border};color:${CH.bad.color}}${A} .chip.new{background:${CH.fresh.bg};border-color:${CH.fresh.border}}${A} .chip.lvup{background:${CH.lvup.bg};border-color:${CH.lvup.border}}
${A} .rar i{display:inline-block;width:${C.RAR.dot}px;height:${C.RAR.dot}px;border-radius:50%;border:1px solid ${K.color};flex:none}${A} .rar.c i{background:${C.RAR.colours.c}}${A} .rar.r i{background:${C.RAR.colours.r}}${A} .rar.s i{background:${C.RAR.colours.s}}
${A} .imOk{display:flex;justify-content:flex-end;margin-top:${OK.mt}px;flex:none}${A} button.imB{height:${OK.h}px;min-width:${OK.minW}px;padding:0 ${OK.padX}px;border-radius:${OK.radius}px;border:${OK.border};background:${OK.bg};color:${OK.color};font:${OK.size}px ${B};box-shadow:${OK.shadow};cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap}
${A} .awFade{pointer-events:none;position:absolute;left:${FD.inset}px;right:${FD.inset}px;bottom:${FD.bottom}px;height:${FD.h}px;background:linear-gradient(to bottom,rgba(230,212,168,0),${FD.to});display:none;border-radius:0 0 10px 10px}${A}.hasOverflow:not(.atEnd) .awFade{display:block}`; })();

  const bootOn = () => { const b = document.getElementById('hdBoot'); return !!(b && b.classList.contains('on') && !b.classList.contains('out')); };
  const ready = () => !bootOn() && typeof Explore !== 'undefined' && Explore.playHudOk && Explore.playHudOk();
  const css = () => { if (document.getElementById('awayScreenCss')) return; const s = document.createElement('style'); s.id = 'awayScreenCss'; s.textContent = CSS; document.head.appendChild(s); };
  const close = () => { const c = document.getElementById(C.ID); if (c) c.remove(); };
  function draw(m) { css(); let c = document.getElementById(C.ID); if (!c) { c = document.createElement('div'); c.id = C.ID; document.body.appendChild(c); c.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('button')) c.remove(); }); }
    c.className = ''; c.innerHTML = html(m); const list = c.querySelector('.awList'), sync = () => { const over = list.scrollHeight > list.clientHeight + 1; c.classList.toggle('hasOverflow', over); c.classList.toggle('atEnd', !over || list.scrollTop + list.clientHeight >= list.scrollHeight - C.SCROLL_SLACK); };
    list.addEventListener('scroll', sync, { passive: true }); sync(); return c; }
  // show a return's card (shown once the play screen is up, so never over a loading screen). Returns the model, or null when nothing ran (no card).
  function show(inp) { const m = model(inp); if (!m.rows.length) return null; const go = () => { if (!ready()) return setTimeout(go, C.SHOW_RETRY_MS); draw(m); }; go(); return m; }

  // ---- what a return produced: the main task's summary + the drills' ore + the beasts' Bond XP ----
  const drillsNow = () => (typeof Explore !== 'undefined' && Explore.fieldDrills ? Explore.fieldDrills() : []);
  const snap = () => ({ drills: new Map(drillsNow().map((d) => [d.id, d.mined || 0])), mining: xpOf('mining') });
  function bondGap() { const out = { bond: 0, sent: [], list: [] }; if (typeof BeastBond === 'undefined' || typeof Beasts === 'undefined' || !Beasts.idleBeasts) return out;
    const on = (e) => { const d = e.detail || {}; if (!(d.gained > 0)) return; if (d.src === 'idle') out.bond += d.gained || 0;
      const k = out.list.find((q) => String(q.uid) === String(d.uid)); if (k) k.gained += d.gained; else out.list.push({ uid: d.uid, id: d.id, gained: d.gained, src: d.src }); }; window.addEventListener('hd:bond', on); /* (t1293u) per beast / pet, idle and combat Bond alike */
    try { BeastBond.accrue(Date.now()); } catch (e) { console.error(e); } finally { window.removeEventListener('hd:bond', on); } /* the same pay the Bond clock makes, a moment earlier: bondAt moves on, nothing is paid twice */
    try { out.sent = Beasts.idleBeasts().map((q) => q.id); } catch (e) { console.error(e); } return out; }
  function input(s0, L, sum) { const drill = {}; for (const d of drillsNow()) { const n = (d.mined || 0) - (s0.drills.get(d.id) || 0); if (n > 0 && d.type) drill[d.type] = (drill[d.type] || 0) + n; }
    const b = bondGap(), sp = typeof speed === 'function' ? speed() : 1; let mole = null; try { if (typeof MoleSmith !== 'undefined' && MoleSmith.step && MoleSmith.takeAway) { MoleSmith.step(); mole = MoleSmith.takeAway(); } } catch (e) { console.error(e); } /* (t1293u) the Mole's side-slot job pays from its own 1 s clock: pay it now (same clock, nothing twice) and read what the gap gave */
    return { L, drill, drillXp: s0.drillXp, bond: b.bond, sent: b.sent, bondL: b.list, mole, ms: sum && sum.gameMs ? sum.gameMs / sp : 0, capped: !!(sum && sum.cappedFrom > sum.gameMs) }; }

  // simulateAway() starts a return (the drills mine in it): note where they were. awayReturn(sum) ends it: IdleCombat's wrapper pays the main task there ('hd:idleaway'), then the card is drawn
  if (typeof simulateAway === 'function' && !simulateAway._away) { const s0 = simulateAway; simulateAway = function () { try { R.snap = snap(); } catch (e) { R.snap = null; } return s0.apply(this, arguments); }; simulateAway._away = true; }
  if (typeof awayReturn === 'function' && !awayReturn._away) { const a0 = awayReturn; awayReturn = function (sum) { const s0 = R.snap; R.snap = null; R.L = null; R.collect = true; if (s0) s0.drillXp = Math.max(0, xpOf('mining') - s0.mining);
      let r; try { r = a0.apply(this, arguments); } finally { R.collect = false; } const L = R.L; R.L = null; try { show(input(s0 || { drills: new Map(), mining: 0, drillXp: 0 }, L, sum)); } catch (e) { console.error(e); } return r; }; awayReturn._away = true; }
  // a summary that arrives on its own (a long hidden tab: the timer pays from its clock): its card alone
  // ... and when it does not (the timer's own clock pays first on a return), that card takes the drills, the Bond XP and the Mole's side-slot smithing noted for this return, once
  window.addEventListener('hd:idleaway', (e) => { if (R.collect) { R.L = e.detail; return; } const s0 = R.snap; R.snap = null;
    if (s0) { s0.drillXp = Math.max(0, xpOf('mining') - s0.mining); try { show(input(s0, e.detail, null)); } catch (er) { console.error(er); } return; }
    let mole = null; try { if (typeof MoleSmith !== 'undefined' && MoleSmith.step && MoleSmith.takeAway) { MoleSmith.step(); mole = MoleSmith.takeAway(); } } catch (er) { console.error(er); }
    let bl = []; try { bl = bondGap().list; } catch (er) { console.error(er); }
    show({ L: e.detail, mole, bondL: bl }); });
  return { CFG: C, model, html, show, close, draw, input, dur, fmt, ready, get css() { return CSS; } };
})();

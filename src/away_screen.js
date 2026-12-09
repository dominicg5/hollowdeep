/* ---------- THE 'WHILE YOU WERE AWAY' SCREEN (Dominic, 6 Dec 2026; Art's away_screen_v1, then v2 = the backpack list, approved 8 Dec 2026). It replaces the old away card in src/idle_menu.js.
   One card per return: the totals strip (Time away + a '72h max' cap chip only when the 72 h cap was hit, Items without the coins, XP), then one section per task that really ran:
   a header row (skill icon square or the beasts' round portraits, name, time, XP + gem, level-up ribbon) and that task's drops as 58 x 58 backpack-style tiles with quantity badges,
   sorted rare, uncommon, common, with rarity rims; 'to Vault' only where the game really vaults (idle mining). One Collect button. The reveal pops the tiles in and counts the badges up.
   Nothing is invented: the centre task's batch is the 'hd:idleaway' summary IdleCombat.accrue already builds (combat / mining / fishing / cooking), the drills are the ore
   the field drills mined during simulateAway() (their d.mined counters, before -> after), and the beasts are the Bond XP the idle slots earned for the gap (BeastBond.accrue),
   with the beast XP + captures of that same combat summary. Every number, text and path is in AWAY_SCREEN_CFG (src/away_screen_data.js).
   AwayScreen.model(input) -> { ms, capped, xp:{skill:n}, items, rows:[...] } ; .html(model) ; .show(input) draws it (waits for the play screen) ; .draw(model, { reveal:false }) ; .setTime(card, ms) ; .close() ; .input() reads what a return produced. ---------- */
const AwayScreen = (() => {
  const C = AWAY_SCREEN_CFG, X = C.TEXT, R = { snap: null, collect: false, L: null, sum: null, raf: 0 };
  const fill = (t, o) => String(t).replace(/\{(\w+)\}/g, (m, k) => (o[k] != null ? o[k] : m));
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fmt = (n) => { n = Math.round(n || 0); return n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'k' : n.toLocaleString('en-US'); };
  const fmtN = (n) => (n >= 1e9 ? (n / 1e9).toFixed(n >= 1e10 ? 0 : 1) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : n >= 1e4 ? Math.floor(n / 1000) + 'k' : n.toLocaleString('en-US')); // the backpack badge's count (Craft fmtN: >= 10,000 -> k, >= 1,000,000 -> M)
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
  const capName = (id) => (typeof Beasts !== 'undefined' && Beasts.name ? Beasts.name(id) : id);
  // a level range for a skill that gained `gained` XP on this return (the level it had before -> now), or null
  const lvRange = (k, gained) => { if (!(gained > 0) || typeof Skills === 'undefined' || !Skills.levelFromXp) return null; const now = xpOf(k), cap = k === 'combat' && Skills.COMBAT_MAX ? Skills.COMBAT_MAX : 1e9, a = Math.min(cap, Skills.levelFromXp(Math.max(0, now - gained))), b = Math.min(cap, Skills.levelFromXp(now)); return b > a ? { a, b } : null; };

  // ---- tiles: { key, ico, n, r: 'rare' | 'uncommon' | 'common', name, framed, vault, coin } ----
  const addTile = (list, t) => { if (!(t.n > 0)) return; const o = list.find((q) => q.key === t.key); if (o) o.n += t.n; else list.push(Object.assign({ r: 'common' }, t)); };
  const capTiles = (ids, list) => { const caps = {}; for (const id of ids) caps[id] = (caps[id] || 0) + 1; for (const id of Object.keys(caps)) addTile(list, { key: 'cap:' + id, ico: C.ART.creature.replace('{id}', id), n: caps[id], name: capName(id) }); };
  // what the batch hooks left in a summary's ext (Threads + Braids, Alchemy drops: tiles; anything else a hook reports as text: a small chip)
  function dropsOf(ext, tiles, notes) {
    for (const k in (ext || {})) { const e = ext[k]; if (!e) continue; let done = false;
      if (k === 'threads' && (Array.isArray(e.threads) || Array.isArray(e.braids)) && typeof ThreadKit !== 'undefined') { done = true;
        for (const t of e.threads || []) { const it = ThreadKit.item(t.id), cat = it && it.cat, K = typeof THREADS_CFG !== 'undefined' && THREADS_CFG.CATS[cat]; if (!it) continue; addTile(tiles, { key: 'thr:' + cat, ico: it.icon, n: t.n, name: fill(X.threads, { name: (K && K.name) || cat }), framed: true }); }
        for (const b of e.braids || []) { const it = ThreadKit.item(b); if (it) addTile(tiles, { key: 'braid:' + b, ico: it.icon, n: 1, name: it.name, framed: true, r: 'rare' }); } }
      else if (k === 'alchemy' && e.got && typeof Alchemy !== 'undefined' && Alchemy.iconSrc) { done = true;
        for (const id of Object.keys(e.got)) { let nm = id; try { nm = Alchemy.itemName ? Alchemy.itemName('drop:' + id) || id : id; } catch (er) { /* the id stands in */ } addTile(tiles, { key: 'alc:' + id, ico: Alchemy.iconSrc(id), n: e.got[id], name: nm }); } }
      if (!done) for (const t of e.chips || []) if (!notes.some((q) => q.t === t)) notes.push({ t }); }
  }

  // ---- the model: what ran, in the order of C.ORDER ----
  // input = { L: the centre task's away summary (IdleCombat.st().last) | null, ms, capped, drill: { oreId: n }, drillXp, bond: n, sent: [species ids] }
  function model(inp) {
    inp = inp || {}; const L = inp.L || null, xp = {}, rows = {}, add = (k, n) => { if (n > 0) xp[k] = (xp[k] || 0) + n; };
    const ms = L ? L.ms : inp.ms || 0, capped = L ? L.cappedFrom > L.ms : !!inp.capped, mode = L ? (L.mode || 'combat') : '';
    const row = (o) => Object.assign({ tiles: [], notes: [], bad: [], sub: '', ms }, o);
    const killsChip = (n) => (n > 0 ? [{ ico: C.ART.swords, t: fill(X.kills, { n: fmt(n) }) }] : []);
    if (L && mode === 'combat' && (L.kills > 0 || L.reason || Object.keys(L.ext || {}).length)) { const r = row({ id: 'combat', skill: 'combat', name: X.combat, sub: L.name, ms: L.ms, xp: L.xp, lv: lvRange('combat', L.xp), notes: killsChip(L.kills) });
      add('combat', L.xp); if (L.coins > 0) addTile(r.tiles, { key: 'coin', ico: C.ART.coin, n: L.coins, name: X.coins, coin: true }); dropsOf(L.ext, r.tiles, r.notes);
      if (L.reason) r.bad.push(L.reason === 'nosword' ? T().noSword : T().strong); if (L.lost > 0) r.bad.push(fill(T().lost, { n: fmt(L.lost) }));
      if (L.kills > 0 || L.reason || r.tiles.length || r.notes.length) rows.combat = r; }
    if (L && mode === 'mining' && (L.ore > 0 || L.reason || L.lost > 0)) { add('mining', L.xp); const r = row({ id: 'mining', skill: 'mining', name: X.mining, sub: L.name, ms: L.ms, xp: L.xp, mineXp: L.xp });
      if (L.reason) r.bad.push(L.reason === 'nopick' ? T().noPick : L.reason === 'weak' ? T().weakPick : L.reason === 'full' ? T().fullBag : T().strong); if (L.lost > 0) r.bad.push(fill(T().oreLost, { n: fmt(L.lost) }));
      if (L.bag != null || L.vault != null) { addTile(r.tiles, { key: 'ore:' + L.kind, ico: oreSrc(L.kind), n: L.bag || 0, name: L.name }); addTile(r.tiles, { key: 'ore-v:' + L.kind, ico: oreSrc(L.kind), n: L.vault || 0, name: L.name, vault: true }); }
      else addTile(r.tiles, { key: 'ore:' + L.kind, ico: oreSrc(L.kind), n: L.ore, name: L.name });
      rows.mining = r; }
    if (L && mode === 'fishing' && FUI() && (((L.ext || {}).casts > 0) || L.reason)) { const F = FUI().TEXT, e = L.ext || {}, fresh = e.fresh || []; add('fishing', L.xp);
      const FC = typeof FISHING_CFG !== 'undefined' ? FISHING_CFG.TEXT : {}, why = L.reason === 'level' ? fill(FC.lock || '', { n: L.need }) : L.reason === 'norod' ? FC.noRod : FC.far;
      const r = row({ id: 'fishing', skill: 'fishing', name: skillName('fishing'), sub: L.name, ms: L.ms, xp: L.xp, lv: e.L1 > e.L0 ? { a: e.L0, b: e.L1 } : null, bad: L.reason ? [why] : [] });
      if (e.casts > 0) r.notes.push({ ico: FUI().G_FISH, t: fill(F.casts, { n: fmt(e.casts) }) });
      for (const q of e.species || []) addTile(r.tiles, { key: 'fish:' + q.sp + '|' + q.r, ico: FUI().FISH.replace('{id}', encodeURIComponent(q.sp)), n: q.n, r: C.RARITY.fish[q.r] || 'common', name: typeof FishFood !== 'undefined' && FishFood.SP[q.sp] ? FishFood.SP[q.sp].name : q.sp });
      for (const sp of fresh) r.notes.push({ cls: 'new', ico: FUI().FISH.replace('{id}', encodeURIComponent(sp)), icoCls: 'sp', t: fill(F.fresh, { f: typeof FishFood !== 'undefined' && FishFood.SP[sp] ? FishFood.SP[sp].name : sp }) });
      rows.fishing = r; }
    if (L && mode === 'cooking' && CCFG() && (((L.ext || {}).cooked > 0) || L.reason)) { const e = L.ext || {}, fd = e.food || {}; add('cooking', L.xp);
      const lvNeed = () => { try { const g = Cooking.species().filter((x) => !x.ok).sort((a, b) => a.need - b.need)[0]; return g ? g.need : ''; } catch (er) { return ''; } };
      const r = row({ id: 'cooking', skill: 'cooking', name: X.cooking, sub: L.name, ms: e.activeMs > 0 ? Math.min(L.ms, e.activeMs) : L.ms, xp: L.xp, lv: e.levelTo > e.levelFrom ? { a: e.levelFrom, b: e.levelTo } : null, bad: L.reason === 'full' ? [CCFG().TEXT.FULL] : L.reason === 'level' ? [fill(CCFG().TEXT.COOK_LV, { n: lvNeed() })] : [] });
      for (const id of Object.keys(fd)) { const m = typeof FishFood !== 'undefined' && FishFood.foodOfId ? FishFood.foodOfId(id) : null; if (m) addTile(r.tiles, { key: id, ico: FishFood.iconOf(m.tier), n: fd[id], r: C.RARITY.fish[m.rarity] || 'common', name: FishFood.tierName ? FishFood.tierName(m.tier) : id }); }
      rows.cooking = r; }
    const dr = Object.keys(inp.drill || {}).filter((k) => inp.drill[k] > 0);
    if (dr.length) { add('mining', inp.drillXp); const r = row({ id: 'drill', skill: 'drill', name: X.drill, xp: inp.drillXp });
      for (const k of dr) addTile(r.tiles, { key: 'drill:' + k, ico: oreSrc(k), n: inp.drill[k], name: oreName(k) }); rows.drill = r; }
    // the Mining skill's level range covers the mining row's XP and the drills' (drills' XP is Mining XP): the ribbon sits on the Mining row, or on the Drill row when there is no Mining row
    { const mx = (rows.mining ? rows.mining.mineXp || 0 : 0) + (inp.drillXp > 0 && dr.length ? inp.drillXp : 0), lv = lvRange('mining', mx); if (lv) (rows.mining || rows.drill).lv = lv; }
    // (t1293u) BEASTS AND PETS: one row per beast / pet that did something while away, in the same row style (round portrait, name, sub = what it worked on, tiles).
    // L.jobs = one entry per idle job the away gap paid (IdleCombat.accrue: centre + side slots). inp.bondL = Bond XP per uid paid on this return. inp.mole = the Mole's side-slot smithing paid for the gap.
    const jobs = Array.isArray(inp.jobs) ? inp.jobs : (L && Array.isArray(L.jobs) ? L.jobs : null), bondL = inp.bondL || [], moleSide = inp.mole || null;
    const sent = inp.sent || [], bs = L && L.beasts, bond = inp.bond || 0;
    const BX = typeof Beasts !== 'undefined' ? Beasts : null, isMole = (u) => String(u) === 'mole';
    const rowOf = (u) => { if (isMole(u)) { try { return typeof PetView !== 'undefined' && PetView.moleRow ? PetView.moleRow() : null; } catch (e) { return null; } } return BX && BX.get ? BX.get(+u) : null; };
    const xpHead = (r, bondN, bxp, smithXp) => { const chips = [];
      if (bondN > 0) r.xpText = fill(X.bond, { n: fmt(bondN) }); else if (bxp > 0) r.xpText = fill(X.beastXp, { n: fmt(bxp) }); else if (smithXp > 0) r.xpText = fill(X.smithXp, { n: fmt(smithXp) });
      if (bondN > 0 && bxp > 0) chips.push({ t: fill(X.beastXp, { n: fmt(bxp) }) }); if (smithXp > 0 && r.xpText !== fill(X.smithXp, { n: fmt(smithXp) })) chips.push({ t: fill(X.smithXp, { n: fmt(smithXp) }) }); return chips; };
    const beastRows = [];
    if (jobs || moleSide || bondL.length) {
      const who = {}, W = (u) => who[String(u)] || (who[String(u)] = { uid: u, kills: 0, coins: 0, bxp: 0, bond: 0, ms: 0, cap: [], tiles: [], notes: [], made: {}, smithXp: 0, smith: false, fought: false, subs: [] });
      const loose = [];   // captures from You's idle combat when no following beast earned XP from it
      for (const j of jobs || []) {
        if (j.mode === 'smithing') { if (j.fighter === 'mole') { const w = W('mole'); w.smith = true; const e = j.ext || {}; if (e.out && e.made > 0) w.made[e.out] = (w.made[e.out] || 0) + e.made; w.smithXp += j.xp || 0; } continue; }
        if (j.mode !== 'combat') continue;
        const bx = (j.beasts && j.beasts.xp) || [], cap = (j.beasts && j.beasts.captured) || [];
        if (j.fighter === 'her') {   // You fought: the following beasts (the equipped party) earn beast XP from it
          const got = bx.filter((q) => q && q.gained > 0); for (const q of got) W(q.uid).bxp += q.gained;
          if (got.length) for (const id of cap) W(got[0].uid).cap.push(id); else loose.push(...cap);
          continue; }
        const w = W(j.fighter); w.fought = true; w.kills += j.kills || 0; w.coins += j.coins || 0; w.ms += j.ms || 0; if (j.name && !w.subs.includes(j.name)) w.subs.push(j.name);
        for (const q of bx) if (q && q.gained > 0) W(q.uid).bxp += q.gained;
        for (const id of cap) w.cap.push(id);
        dropsOf(j.ext, w.tiles, w.notes);
      }
      if (moleSide) { const w = W('mole'); w.smith = true; for (const k in (moleSide.made || {})) if (moleSide.made[k] > 0) w.made[k] = (w.made[k] || 0) + moleSide.made[k]; w.smithXp += moleSide.xp || 0; }
      for (const q of bondL) if (q && q.gained > 0 && q.uid != null) W(q.uid).bond += q.gained;
      const lvOf = (u, gained) => { const q = rowOf(u); if (!q || !(gained > 0) || !BX) return null; const now = +(q.xp || 0), a = BX.level(Object.assign({}, q, { xp: Math.max(0, now - gained) })), b = BX.level(q); return b > a ? { a, b } : null; };
      const nameOf = (u) => { const q = rowOf(u); if (q && typeof BeastBond !== 'undefined' && BeastBond.nameOf) { const n = BeastBond.nameOf(q); if (n) return n; } if (isMole(u)) return C.MOLE_NAME; return q && BX ? BX.name(q.id) : ''; };
      const portOf = (u) => { const q = rowOf(u); return C.ART.creature.replace('{id}', (q && q.id) || (isMole(u) ? 'mole_pet' : 'tin_golem')); };
      const itemName = (id) => { const it = typeof Craft !== 'undefined' && Craft.ITEMS && Craft.ITEMS[id]; return (it && it.name) || id; };
      for (const k of Object.keys(who)) { const w = who[k];
        const made = Object.keys(w.made).filter((id) => w.made[id] > 0), lv = lvOf(w.uid, w.bxp), tiles = [];
        if (w.coins > 0) addTile(tiles, { key: 'coin', ico: C.ART.coin, n: w.coins, name: X.coins, coin: true });
        for (const id of made) addTile(tiles, { key: 'made:' + id, ico: itemSrc(id), n: w.made[id], name: itemName(id) });
        for (const t of w.tiles) addTile(tiles, t); capTiles(w.cap, tiles);
        const r = row({ id: 'beasts', meds: [portOf(w.uid)], name: nameOf(w.uid), sub: w.smith && !w.fought ? C.SMITHING : w.subs.join(', '), ms: w.ms || ms, lv, tiles, notes: killsChip(w.kills) });
        r.notes.push(...xpHead(r, w.bond, w.bxp, w.smithXp), ...w.notes); r.hasData = r.xpText || tiles.length || r.notes.length || lv; if (!r.hasData) continue; beastRows.push(r);
      }
      if (loose.length && beastRows.length) capTiles(loose, beastRows[beastRows.length - 1].tiles);
      else if (loose.length) { const r = row({ id: 'beasts', meds: sent.map((id) => C.ART.creature.replace('{id}', id)), name: X.beasts, sub: sent.map(capName).join(', ') }); capTiles(loose, r.tiles); beastRows.push(r); }
      // the centre Combat row is You's own fight: when only beasts fought in the centre (L built from a beast's side slot), that row is the beast's, drawn above
      if (rows.combat && jobs && jobs.length && !jobs.some((j) => j.mode === 'combat' && j.slot === 'c')) delete rows.combat;
      else if (rows.combat && jobs) { const cj = jobs.find((j) => j.mode === 'combat' && j.slot === 'c');
        if (cj && cj.fighter !== 'her') delete rows.combat;
        else if (cj) { const r = rows.combat; r.tiles = []; r.notes = killsChip(cj.kills); r.ms = cj.ms || r.ms; if (cj.coins > 0) addTile(r.tiles, { key: 'coin', ico: C.ART.coin, n: cj.coins, name: X.coins, coin: true }); dropsOf(cj.ext, r.tiles, r.notes);
          if (!r.tiles.length && !r.notes.length && !r.bad.length) delete rows.combat; } }
    } else {
      const bxp = bs && bs.xp ? bs.xp.reduce((a, q) => a + (q.gained || 0), 0) : 0, cap = bs && bs.captured ? bs.captured : [];
      if ((sent.length && (bond > 0 || bxp > 0)) || cap.length > 0) { const r = row({ id: 'beasts', meds: sent.map((id) => C.ART.creature.replace('{id}', id)), name: X.beasts, sub: sent.map(capName).join(', ') }); r.notes.push(...xpHead(r, bond, bxp, 0)); capTiles(cap, r.tiles); rows.beasts = r; }
    }
    const before = C.ORDER.slice(0, C.ORDER.indexOf('beasts')).flatMap((k) => (rows[k] ? [rows[k]] : [])), after = C.ORDER.slice(C.ORDER.indexOf('beasts') + 1).flatMap((k) => (rows[k] ? [rows[k]] : []));
    const all = before.concat(beastRows.length ? beastRows : rows.beasts ? [rows.beasts] : [], after);
    let items = 0; for (const r of all) for (const t of r.tiles) if (!t.coin) items += t.n;   // the Items total never counts coins (they still show as their own tile)
    return { ms, capped, xp, items, rows: all }; }

  // ---- the markup ----
  const ORD = C.RARITY.order;
  const sortTiles = (tiles) => tiles.map((t, i) => [t, i]).sort((a, b) => (ORD[a[0].r || 'common'] - ORD[b[0].r || 'common']) || ((a[0].framed ? 1 : 0) - (b[0].framed ? 1 : 0)) || (a[1] - b[1])).map((q) => q[0]);
  const tileHTML = (t) => { const r = t.r || 'common', spark = r === 'rare' ? '<i class="awSpark"></i><i class="awSpark s2"></i>' : '';
    return `<div class="awTile r-${r}${t.framed ? ' framed' : ''}${t.vault ? ' vaulted' : ''}${t.coin ? ' coin' : ''}" data-n="${t.n}" data-r="${r}" data-key="${esc(t.key)}" aria-label="${esc(t.name || '')}">${img(t.ico, 'awIco' + (t.framed ? ' framed' : ''))}<b class="awQty">\u00D7${fmtN(t.n)}</b>${t.vault ? `<span class="awVault">${esc(X.vault)}</span>` : ''}${spark}</div>`; };
  const drillIco = () => { const h = typeof itemIco === 'function' ? itemIco(C.DRILL_ICON) : null; return h || img(C.DRILL_FALLBACK); };
  const chipHTML = (c) => chip((c.ico ? img(c.ico, c.icoCls || '') : '') + esc(c.t), c.cls);
  const rowHTML = (r) => { const head = r.meds ? `<span class="awMeds">${r.meds.map((s) => img(s, 'awMed')).join('')}</span>` : `<span class="awSk">${r.skill === 'drill' ? drillIco() : img(skillIcon(r.skill))}</span>`;
    const notes = r.notes.map(chipHTML).concat(r.bad.map((t) => chip(esc(t), 'bad')));
    return `<section class="awAct" data-task="${r.id}"><div class="awHd">${head}<span class="awId"><span class="awNm">${esc(r.name)}</span>${r.sub ? `<span class="awSub">${esc(r.sub)}</span>` : ''}</span>`
      + `<span class="awMeta"><span class="awTime">${esc(dur(r.ms))}</span>${r.xpText || r.xp > 0 ? `<span class="awXp">${img(C.ART.xp)}${esc(r.xpText || fill(X.xp, { n: fmt(r.xp) }))}</span>` : ''}</span>${r.lv ? `<span class="awLv">${esc(fill(X.lv, r.lv))}</span>` : ''}</div>`
      + (notes.length ? `<div class="awNotes">${notes.join('')}</div>` : '') + (r.tiles.length ? `<div class="awTiles">${sortTiles(r.tiles).map(tileHTML).join('')}</div>` : '') + `</section>`; };
  function html(m) { const tot = Object.keys(m.xp).reduce((a, k) => a + m.xp[k], 0);
    return `<h3>${esc(X.title)}</h3><div class="awTotals">`
      + `<div class="awTot" data-tot="time"><b>${esc(dur(m.ms))}</b><span>${esc(X.timeAway)}</span>${m.capped ? `<i class="awCap">${esc(fill(X.maxChip, { n: capH() }))}</i>` : ''}</div>`
      + `<div class="awTot" data-tot="items"><b>${fmtN(m.items || 0)}</b><span>${esc(X.items)}</span></div>`
      + `<div class="awTot" data-tot="xp"><b>${img(C.ART.xp)}${esc(fill(X.xp, { n: fmt(tot) }).replace(/ XP$/, ''))}</b><span>${esc(X.xpLabel)}</span></div></div>`
      + `<div class="awList">${m.rows.map(rowHTML).join('')}</div><div class="awFoot"><button class="imB">${esc(X.collect)}</button></div><div class="awFade" aria-hidden="true"></div>`; }

  // ---- the look: every number from AWAY_SCREEN_CFG ----
  const CSS = (() => { const K = C.CARD, TT = C.TITLE, TO = C.TOT, HD = C.HEAD, RB = C.RIBBON, CH = C.CHIP, TL = C.TILE, Q = TL.qty, V = TL.vault, RA = C.RARITY, CO = C.COLLECT, FD = C.FADE, B = C.FONT.title, BODY = C.FONT.body, A = `#${C.ID}`, slot = (ring) => `${TL.inset},${ring}`;
    return `${A}{position:fixed;left:50%;top:${K.top}px;transform:translateX(-50%);z-index:${K.z};width:min(${K.width}px,calc(100vw - ${K.sideGap}px));max-height:calc(100% - ${K.top}px - ${K.bottomGap}px);display:flex;flex-direction:column;box-sizing:border-box;padding:${K.pad};overflow:hidden;border-radius:${K.radius}px;border:${K.border};background:${K.bg};box-shadow:${K.shadow};color:${K.color};font:${K.size}px ${BODY};font-variant-numeric:lining-nums}
${A} h3{display:block;margin:0 0 ${TT.mb}px;font:${TT.size}px/${TT.line} ${B};color:${K.color};text-align:center}
${A} .awTotals{display:grid;grid-template-columns:1fr 1fr 1fr;gap:${TO.gap}px;margin:0 0 ${TO.mb}px;flex:none}
${A} .awTot{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:${TO.pad};border-radius:${TO.radius}px;background:${TO.bg};border:${TO.border};box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 1px 2px rgba(0,0,0,.18);min-width:0}
${A} .awTot b{font:${TO.val}px/1.05 ${B};color:${K.color};font-variant-numeric:lining-nums;display:inline-flex;align-items:center;gap:4px;white-space:nowrap}${A} .awTot b img{width:${TO.gem}px;height:${TO.gem}px;object-fit:contain}
${A} .awTot span{font:${TO.label}px/1.1 ${BODY};color:${TO.labelColor}}
${A} .awTot .awCap{position:absolute;top:${TO.cap.top}px;right:${TO.cap.right}px;padding:0 5px;border-radius:5px;background:${TO.cap.bg};border:${TO.cap.border};color:${TO.cap.color};font:700 ${TO.cap.size}px/14px ${BODY};white-space:nowrap;font-style:normal}
${A} .awList{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;touch-action:pan-y;padding:${C.LIST.pad}}
${A} .awAct{padding:${C.ACT.pad};border-top:${C.ACT.rule}}${A} .awAct:first-child{border-top:0}
${A} .awHd{display:flex;align-items:center;gap:${HD.gap}px;margin:0 0 ${HD.mb}px;min-width:0}
${A} .awSk{width:${HD.sq}px;height:${HD.sq}px;flex:none;border-radius:${HD.sqRadius}px;background:${TL.bg};box-shadow:${slot('0 0 0 2px #a76d33,0 0 0 3px #4e2d12')};display:flex;align-items:center;justify-content:center;overflow:hidden}
${A} .awSk img{width:${HD.sqIcon}%;height:${HD.sqIcon}%;object-fit:contain;filter:drop-shadow(0 1px 1px rgba(0,0,0,.45))}${A} .awSk .cxsv{width:${HD.sqIcon}%;height:${HD.sqIcon}%;flex:none;position:static;transform:none;margin:0;filter:drop-shadow(0 1px 1px rgba(0,0,0,.45))}
${A} .awMeds{display:flex;align-items:center;gap:${HD.medGap}px;flex:none}${A} .awMed{width:${HD.med}px;height:${HD.med}px;border-radius:50%;box-sizing:border-box;border:${HD.medBorder};box-shadow:0 0 0 1px ${K.color};background:${HD.medBg};object-fit:contain;display:block}
${A} .awId{min-width:0;flex:1 1 auto}${A} .awNm{display:block;font:${HD.name}px/1.1 ${B};color:${K.color};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}${A} .awSub{display:block;font:${HD.sub}px/1.2 ${BODY};color:${HD.subColor};white-space:nowrap;margin-top:1px;overflow:hidden;text-overflow:ellipsis}
${A} .awMeta{flex:none;display:flex;align-items:center;gap:6px}${A} .awTime{font:${HD.time}px/1 ${BODY};color:${HD.subColor};white-space:nowrap}
${A} .awXp{display:inline-flex;align-items:center;gap:3px;font:700 ${HD.xp}px/1 ${BODY};color:${K.color};white-space:nowrap}${A} .awXp img{width:${HD.gem}px;height:${HD.gem}px;object-fit:contain}
${A} .awLv{flex:none;padding:1px 7px 2px;border-radius:9px;background:${RB.bg};border:${RB.border};box-shadow:inset 0 1px 0 rgba(255,255,255,.55),0 1px 2px rgba(0,0,0,.3);color:${RB.color};font:700 ${RB.size}px/15px ${BODY};white-space:nowrap}
${A} .awNotes{display:flex;flex-wrap:wrap;gap:${CH.gap}px;margin:0 0 9px}
${A} .chip{display:inline-flex;align-items:center;gap:${CH.inGap}px;height:${CH.h}px;padding:0 ${CH.padX}px;border-radius:${CH.radius}px;background:${CH.bg};border:${CH.border};color:${CH.color};font:700 ${CH.size}px ${BODY};white-space:nowrap;font-variant-numeric:lining-nums;max-width:100%;box-sizing:border-box}
${A} .chip img{width:${CH.icon}px;height:${CH.icon}px;object-fit:contain;flex:none}${A} .chip img.sp{width:${CH.sp[0]}px;height:${CH.sp[1]}px}${A} .chip img.star{width:${CH.star}px;height:${CH.star}px}
${A} .chip.bad{background:${CH.bad.bg};border-color:${CH.bad.border};color:${CH.bad.color}}${A} .chip.new{background:${CH.fresh.bg};border-color:${CH.fresh.border}}
${A} .awTiles{display:flex;flex-wrap:wrap;gap:${TL.gapY}px ${TL.gapX}px;padding:${TL.pad}}
${A} .awTile{position:relative;width:${TL.size}px;height:${TL.size}px;flex:none;border-radius:${TL.radius}px;background:${TL.bg};box-shadow:${slot(TL.rim)};box-sizing:border-box}
${A} .awTile.r-uncommon{box-shadow:${slot(RA.uncommon)}}${A} .awTile.r-rare{box-shadow:${slot(RA.rare)}}
${A} .awTile .awIco{position:absolute;left:50%;top:calc(50% - ${TL.iconUp}px);width:${TL.icon}px;height:${TL.icon}px;transform:translate(-50%,-50%);object-fit:contain;filter:drop-shadow(0 1px 1px rgba(0,0,0,.55));pointer-events:none}
${A} .awTile.framed{background:none;box-shadow:none}${A} .awTile.framed .awIco.framed{left:0;top:0;width:100%;height:100%;transform:none;border-radius:8px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.45))}
${A} .awTile .awQty{position:absolute;left:50%;bottom:${Q.bottom}px;transform:translateX(-50%);padding:0 ${Q.padX}px;border-radius:5px;background:${Q.bg};color:${Q.color};font:700 ${Q.size}px/${Q.line}px ${BODY};white-space:nowrap;box-shadow:${Q.ring};z-index:3}
${A} .awTile .awVault{position:absolute;left:50%;top:${V.top}px;transform:translateX(-50%);padding:0 5px;border-radius:5px;background:${V.bg};color:${V.color};font:700 ${V.size}px/${V.line}px ${BODY};white-space:nowrap;box-shadow:${V.ring};z-index:4}
${A} .awTile .awSpark{position:absolute;right:-5px;top:-6px;width:16px;height:16px;z-index:4;pointer-events:none;background:radial-gradient(circle,rgba(255,248,220,.95) 0 12%,rgba(255,226,140,.0) 62%),conic-gradient(from 0deg,transparent 0 20%,rgba(255,240,190,.95) 25%,transparent 30% 45%,rgba(255,240,190,.95) 50%,transparent 55% 70%,rgba(255,240,190,.95) 75%,transparent 80%);clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%)}
${A} .awTile .awSpark.s2{right:auto;left:-3px;top:auto;bottom:14px;width:9px;height:9px;opacity:.8}
${A} .awFoot{flex:none;display:flex;justify-content:center;margin-top:${CO.mt}px}
${A} .awFoot button.imB{height:${CO.h}px;min-width:${CO.minW}px;padding:0 ${CO.padX}px;border-radius:${CO.radius}px;border:${CO.border};background:${CO.bg};color:${CO.color};font:${CO.size}px ${B};box-shadow:${CO.shadow};cursor:pointer}
${A} .awPop{opacity:var(--o,1);transform:scale(var(--s,1));transform-origin:50% 60%}${A} .awSpark{opacity:var(--sp,1)}
${A} .awFade{pointer-events:none;position:absolute;left:${FD.inset}px;right:${FD.inset}px;bottom:${FD.bottom}px;height:${FD.h}px;background:linear-gradient(to bottom,rgba(230,212,168,0),${FD.to});display:none;border-radius:0 0 10px 10px}${A}.hasOverflow:not(.atEnd) .awFade{display:block}`; })();

  // ---- the reveal: deterministic (setTime(card, ms) draws the card at that moment), driven by requestAnimationFrame ----
  const RV = C.REVEAL, clamp01 = (x) => Math.max(0, Math.min(1, x));
  const easeOutBack = (x) => { const c1 = RV.back, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
  // give every piece its start time; returns the moment the last piece has landed
  function plan(c) { const tiles = [...c.querySelectorAll('.awTile')], k = tiles.length, step = k ? Math.min(RV.tileStep, Math.max(20, (RV.maxMs - RV.tile0 - RV.collectLag - RV.collectPop - RV.pop) / k)) : RV.tileStep; let i = 0;
    for (const t of tiles) t.dataset.delay = Math.round(RV.tile0 + i++ * step);
    for (const a of c.querySelectorAll('.awAct')) { const f = a.querySelector('.awTile'); a.querySelector('.awHd').dataset.delay = Math.max(0, f ? +f.dataset.delay - RV.headLead : RV.tile0); }
    c.querySelector('h3').dataset.delay = RV.title; c.querySelector('.awTotals').dataset.delay = RV.totals;
    const fd = Math.round(RV.tile0 + k * step + RV.collectLag); c.querySelector('.awFoot').dataset.delay = fd; c.dataset.awEnd = fd + RV.collectPop + 130; return +c.dataset.awEnd; }
  function setTime(c, t) {
    const pop = (el, d, dur, flat) => { const x = clamp01((t - d) / dur); el.style.setProperty('--o', String(clamp01(x * 2.2))); el.style.setProperty('--s', String(x <= 0 ? RV.from : flat ? Math.min(1, easeOutBack(x)) : easeOutBack(x))); };   // flat: a header row never grows past its width (the list clips its sides)
    for (const el of [c.querySelector('h3'), c.querySelector('.awTotals'), c.querySelector('.awFoot'), ...c.querySelectorAll('.awHd')]) { el.classList.add('awPop'); pop(el, +el.dataset.delay, RV.headPop, el.classList.contains('awHd')); }
    for (const el of c.querySelectorAll('.awTile')) { el.classList.add('awPop'); const d = +el.dataset.delay; pop(el, d, RV.pop);
      const n = +el.dataset.n, cx = clamp01((t - d - RV.countLag) / RV.count), q = el.querySelector('.awQty'); q.textContent = '\u00D7' + fmtN(Math.round(n * easeOutCubic(cx)));
      const b = cx >= 1 ? 1 : 1 + 0.12 * Math.sin(Math.PI * cx) * (cx > 0.6 ? 1 : 0.4); q.style.transform = `translateX(-50%) scale(${cx <= 0 ? 0.8 : b})`;   // a gentle bounce as the count lands
      const sp = el.dataset.r === 'rare' ? clamp01((t - d - RV.pop * RV.sparkleAt) / RV.sparkle) : 0; el.querySelectorAll('.awSpark').forEach((e, i) => e.style.setProperty('--sp', String(i ? sp * 0.8 : sp))); } }
  // the finished card: every transient style gone
  function settle(c) { if (!c) return; cancelAnimationFrame(R.raf); R.raf = 0;
    for (const el of c.querySelectorAll('.awPop')) { el.classList.remove('awPop'); el.style.removeProperty('--o'); el.style.removeProperty('--s'); }
    for (const q of c.querySelectorAll('.awQty')) { q.textContent = '\u00D7' + fmtN(+q.parentNode.dataset.n); q.style.transform = ''; }
    for (const e of c.querySelectorAll('.awSpark')) e.style.removeProperty('--sp'); c.classList.remove('awRevealing'); c.classList.add('awDone'); }
  function reveal(c) { const end = plan(c), t0 = performance.now(); c.classList.add('awRevealing'); c.classList.remove('awDone'); setTime(c, 0);
    const go = (now) => { if (!c.isConnected) return; const t = now - t0; if (t >= end) return settle(c); setTime(c, t); R.raf = requestAnimationFrame(go); }; cancelAnimationFrame(R.raf); R.raf = requestAnimationFrame(go); }
  const calm = () => { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };

  const bootOn = () => { const b = document.getElementById('hdBoot'); return !!(b && b.classList.contains('on') && !b.classList.contains('out')); };
  const ready = () => !bootOn() && typeof Explore !== 'undefined' && Explore.playHudOk && Explore.playHudOk();
  const css = () => { if (document.getElementById('awayScreenCss')) return; const s = document.createElement('style'); s.id = 'awayScreenCss'; s.textContent = CSS; document.head.appendChild(s); };
  const close = () => { cancelAnimationFrame(R.raf); R.raf = 0; const c = document.getElementById(C.ID); if (c) c.remove(); };
  // o.reveal === false draws the finished card at once (no animation)
  function draw(m, o) { R.model = m; css(); let c = document.getElementById(C.ID); if (!c) { c = document.createElement('div'); c.id = C.ID; document.body.appendChild(c);
      c.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('button')) close(); else if (c.classList.contains('awRevealing')) settle(c); }); }   // Collect closes the card; a tap during the reveal lands it
    c.className = ''; c.innerHTML = html(m); const list = c.querySelector('.awList'), sync = () => { const over = list.scrollHeight > list.clientHeight + 1; c.classList.toggle('hasOverflow', over); c.classList.toggle('atEnd', !over || list.scrollTop + list.clientHeight >= list.scrollHeight - C.SCROLL_SLACK); };
    list.addEventListener('scroll', sync, { passive: true }); sync(); if (!(o && o.reveal === false) && !calm()) reveal(c); else { plan(c); c.classList.add('awDone'); } return c; }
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
  return { CFG: C, model, html, show, close, draw, input, dur, fmt, fmtN, ready, plan, setTime, settle, get last() { return R.model; }, get css() { return CSS; } };
})();

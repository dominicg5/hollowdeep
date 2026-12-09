/* ---------- ALCHEMY: the skill's logic (Art's design v8, approved by Dominic 7 Dec 2026: /workspace/mia/design/alchemy/alchemy_layout_v8.md; items alchemy_catalog_v3.md; looks and placement alchemy_levels_placement_v2.md).
   Numbers: ALCHEMY_UPKEEP_CFG + AlchemyUpkeep (src/alchemy_upkeep.js, the v8 maths unchanged), ALCHEMY_CFG (src/alchemy_data.js), ALCHEMY_RECIPES / ALCHEMY_DROPS (src/alchemy_recipes_data.js). XP: Skills 'alchemy'.
   The lantern (Lumenescence) is upkeep: circles drain it, running Lumen Circle ports refill it (TetherPorts.running() + beasts on idle combat + the Mole, as the design asks), at 0 every circle drops (anchors stay). Away: the same maths for up to 72 h.
   Circles: one per role (Craft / Coat / Fire / Super); a Craft-type circle is cast 3 m in front of her and she walks in to make things; a Super is centred on her feet. She can downcast a Craft-type circle to any unlocked tier at or above the recipe's
   brew tier: a matched circle gets the small burn discount, a higher one makes Fine / Masterwork drinks (layout v8 §4). Default = her highest unlocked circle (layout v8 §18 Q4 as written).
   Items are Craft items 'alc:<id>' (quality suffix '+f' / '+m'; Lumen food '@<rarity>'; flame meals '@<tier>_<rarity>') and creature drops 'drop:<id>'.
   Public API: st() level() lum() cap() net() clock() ports() circles() circle(role) cast(role, o) dismiss(role) canCast(role, o) inCircle(role) select(rid) make(rid) stop() making() recipes(role) recipe(id) have(r) use(id) applyCoat(id, hand)
     anchors() placeAnchor(slot) recall(slot) buffs() coat() onKill(k) stats(P) swing(stats, r) beastBoost(b, out) iconOf(id) check(role, x, y, r) tick() | events: window 'hd:alchemy' { why }. ---------- */
const Alchemy = (() => {
  const C = ALCHEMY_CFG, UC = ALCHEMY_UPKEEP_CFG, U = AlchemyUpkeep, T = C.TEXT, IP = C.ITEM_PREFIX, DP = C.DROP_PREFIX;
  const has = () => typeof S !== 'undefined' && !!S;
  const fire = (why, d) => { try { window.dispatchEvent(new CustomEvent('hd:alchemy', { detail: Object.assign({ why }, d || {}) })); } catch (e) {} };
  const say = (m) => { if (m && typeof toast === 'function') toast(m); };
  const now = () => Date.now();
  const WS = () => (typeof Explore !== 'undefined' && Explore.WS) || 6.35;
  const REC = {}, BY_ROLE = { craft: [], coat: [], fire: [], super: [], teleport: [] };
  for (const r of ALCHEMY_RECIPES) { REC[r.id] = r; (BY_ROLE[r.r] || (BY_ROLE[r.r] = [])).push(r); }
  for (const k in BY_ROLE) BY_ROLE[k].sort((a, b) => a.l - b.l || a.n.localeCompare(b.n));
  const DROP = {}, BY_CREATURE = {};
  const rateAt = (lv) => { let p = ALCHEMY_DROP_RATE.BY_LEVEL[0][1]; for (const [l, q] of ALCHEMY_DROP_RATE.BY_LEVEL) if (lv >= l) p = q; return p; };
  for (const [id, name, cr, kind, lv, sec] of ALCHEMY_DROPS) { const p = kind === 'core' ? ALCHEMY_DROP_RATE.CORE : kind === 'part' ? ALCHEMY_DROP_RATE.PART : rateAt(lv); DROP[id] = { id, name, cr, kind, lv, p };
    (BY_CREATURE[cr] = BY_CREATURE[cr] || []).push({ id, p }); for (const s of sec) (BY_CREATURE[s] = BY_CREATURE[s] || []).push({ id, p: p * ALCHEMY_DROP_RATE.SECONDARY_K }); }
  const RAR = ['common', 'rare', 'super'], QS = ['', '+f', '+m'];

  // ---- save: S.alchemy = { v, lum, at, circles: [{ role, rid, lvl, rank, cast, x, y, L, t0 }], anchors: [{ slot, x, y }], buffs: { fam: { id, until } }, coat: { L, R }, tonics: { uid: { id, until } }, ports: [{ port, kind }], xpf, made: { id: n } }
  function migrate(s) { s = s || (has() ? S : null); if (!s) return null; let c = s[C.SAVE]; if (!c || typeof c !== 'object' || Array.isArray(c)) c = s[C.SAVE] = {};
    const fresh = c.v == null; c.v = C.V; const L = lvl(s);
    if (!(c.lum >= 0)) c.lum = UC.CAP.START_FULL ? U.cap(L) : 0; c.at = +c.at || now();
    c.circles = Array.isArray(c.circles) ? c.circles.filter((q) => q && C.ROLES.includes(q.role) && q.role !== 'teleport') : [];
    c.anchors = Array.isArray(c.anchors) ? c.anchors.filter((q) => q && q.slot >= 1 && isFinite(q.x) && isFinite(q.y)) : [];
    for (const k of ['buffs', 'tonics', 'made']) if (!c[k] || typeof c[k] !== 'object' || Array.isArray(c[k])) c[k] = {};
    if (!c.coat || typeof c.coat !== 'object') c.coat = { L: null, R: null };
    c.ports = Array.isArray(c.ports) ? c.ports : []; c.xpf = +c.xpf || 0; if (fresh) c.at = now(); return c; }
  const st = () => { const c = has() ? S[C.SAVE] : null; return c && c.v === C.V ? c : migrate(); };
  const lvl = (s) => (typeof Skills !== 'undefined' ? Math.max(1, Skills.level(C.SKILL)) : 1);
  const level = () => lvl();
  const cap = () => U.cap(level());
  const lum = () => Math.min(st().lum, cap());
  const save_ = () => { if (typeof save === 'function') try { save(); } catch (e) {} };

  // ---- ports that are RUNNING (layout v8 §5): her own play / idle task on the centre (once), drills, beasts on idle combat, the Mole smithing. Capped ports never count.
  const RING = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];
  function ports(away) { const out = [], seen = {}; const add = (port, kind) => { if (seen[port]) return; seen[port] = 1; out.push({ port, kind }); };
    const can = (id) => typeof TetherPorts === 'undefined' || TetherPorts.canRun(id);
    const m = typeof IdleCombat !== 'undefined' && IdleCombat.main ? IdleCombat.main() : null;
    if (m && m.state !== 'paused' && can('c')) add('c', 'idle' + String(m.mode || 'combat').replace(/^./, (x) => x.toUpperCase()));
    else if (!away) add('c', 'idleCombat'); // she is playing by hand: the centre counts once (ACTIVE_CENTRE)
    if (typeof TetherPorts !== 'undefined') for (const q of TetherPorts.running()) if (q.kind === 'drill') add(q.slot, 'drill');
    if (typeof IdleCombat !== 'undefined' && IdleCombat.slotJob) for (const id of RING) { const j = IdleCombat.slotJob(id); if (j && j.state !== 'paused' && can(id)) add(id, 'beastCombat'); }
    if (typeof MoleSmith !== 'undefined' && MoleSmith.running && MoleSmith.on && MoleSmith.on() && MoleSmith.running()) { const sl = MoleSmith.slotOf ? MoleSmith.slotOf() : null; if (sl && can(sl)) add(sl, 'moleSmithing'); }
    return out; }

  // ---- circles
  const spell = (q) => (q.role === 'super' ? { lvl: level(), rank: q.rank } : { lvl: q.lvl, rank: null });
  const circleOf = (q, L) => { const s = spell(q); return U.circle(q.role, s.lvl, L == null ? level() : L, s.rank, q.cast); };
  const circles = () => st().circles.slice();
  const circle = (role) => st().circles.find((q) => q.role === role) || null;
  const csNow = (L) => st().circles.map((q) => circleOf(q, L));
  const drainOf = (q) => circleOf(q).drain;
  function net(running) { return U.net(level(), running || ports(), csNow()); }
  function clock() { const n = net(); return n >= -1e-9 ? null : lum() / -n; } // minutes to empty
  function strained() { const cs = st().circles.map((q) => ({ q, d: drainOf(q) })).sort((a, b) => b.d - a.d); const o = {}; cs.forEach((x, i) => { o[x.q.role] = i > 0 && cs.length > 1 ? x.d * UC.STACK.STRAIN : x.d; }); return o; }
  // the circle ranks she may cast for a spell: Craft / Coat / Fire from the recipe's brew tier up to her highest unlocked brew tier (Coat / Fire start at Bound); Super: the variant's own rank
  const topBrew = (L) => Math.min(U.reachedRank(L), 2);
  function castRanks(role, r, L) { L = L || level(); if (role === 'super') return [r.l >= 90 ? 4 : 3]; const lo = Math.max(U.brewRank(r.l), role === 'craft' ? 0 : 1), hi = topBrew(L); const o = []; for (let k = lo; k <= hi; k++) o.push(k); return o; }
  const matchRankOf = (role, r) => (role === 'super' ? (r.l >= 90 ? 4 : 3) : Math.max(U.matchRank(role, r.l, level()), role === 'craft' ? 0 : 1));
  const superRank = (r) => (r.l >= 90 ? 1 : 0);
  function preview(role, rid, cast) { const r = REC[rid], L = level(); if (!r || r.r !== role) return null; const ranks = castRanks(role, r, L); if (cast == null) cast = ranks[ranks.length - 1];
    const q = { role, rid, lvl: r.l, rank: role === 'super' ? superRank(r) : null, cast }; const c = circleOf(q, L);
    const mul = role === 'super' ? 1 : U.burnMul(role, r.l, L, null, cast), off = Math.round((1 - mul) * 1000) / 10;
    return { q, drain: c.drain, off, quality: role === 'craft' || role === 'fire' ? U.qualitySteps(r.l, L, cast) : 0, ranks, cast }; }
  function canCast(role, o) { o = o || {}; const r = REC[o.rid]; if (!r || r.r !== role) return { ok: false, why: 'recipe' }; if (r.l > level()) return { ok: false, why: 'level' };
    const p = preview(role, o.rid, o.cast); if (!p || !p.ranks.includes(p.cast)) return { ok: false, why: 'tier' };
    if (!U.canLight(lum(), p.drain)) return { ok: false, why: 'low', drain: p.drain };
    return { ok: true, drain: p.drain, p }; }
  const radiusM = (role, L) => { if (role === 'super') return 0; L = L || level(); const K = C.LOOK; if (L >= 99) return Math.min(K.R300, K.R1 + (K.R300 - K.R1) * (L - 99) / 201); const i = K.LEVELS.filter((x) => x <= L).length - 1; return K.R0 + (K.R1 - K.R0) * i / (K.LEVELS.length - 1); };
  const superR = (rank, L) => { const G = C.SUPER.GROW; L = L || level(); if (rank === 0) return C.SUPER.R_M[0]; if (L <= G.FROM) return C.SUPER.R_M[1]; return Math.min(G.CAP, C.SUPER.R_M[1] + (G.R_TO - C.SUPER.R_M[1]) * Math.min(1, (L - G.FROM) / (G.TO - G.FROM))); };
  const radiusOf = (q) => (q.role === 'super' ? superR(q.rank, q.L) : radiusM(q.role, q.L));
  function herPos() { try { if (typeof Explore !== 'undefined' && Explore.on && Explore.here) return Explore.here(); } catch (e) {} return null; }
  function herFace() { try { const G = CharView.worldGnd !== undefined ? CharView.worldGnd : CharView.st.gnd; return G ? G.face : 0; } catch (e) { return 0; } }
  function castPoint(role) { const h = herPos(); if (!h) return null; if (role === 'super') return { x: h[0], y: h[1] }; const r = radiusM(role), d = Math.max(C.PLACE.CAST_M, r + C.PLACE.CAST_PAD_M) * WS(), f = herFace(); return { x: h[0] + Math.sin(f) * d, y: h[1] + Math.cos(f) * d }; }
  const inFight = () => typeof WorldGolems !== 'undefined' && WorldGolems.W && !!WorldGolems.W.eng;
  const riding = () => !!(has() && S.mosbyRide && S.mosbyRide.on);
  // where a circle may be cast (levels v2 §4.2): returns 'ok' or a reason code (never shown)
  function check(role, x, y, rM) { if (typeof Explore === 'undefined' || !Explore.on) return 'scene'; if (riding()) return 'riding'; if (typeof CharView !== 'undefined' && CharView.st && (CharView.st.home || CharView.st.tree)) return 'scene';
    if (role === 'super') return 'ok'; if (inFight()) return 'fight';
    const P = C.PLACE, w = WS(), r = (rM || radiusM(role)) * w, H = (a, b) => (typeof M3 !== 'undefined' && M3.meshH ? M3.meshH(a, b) : 0);
    try { if (Explore.clsAt(x, y) !== 1) return 'ground'; const h0 = H(x, y); let lo = h0, hi = h0;
      for (let i = 0; i < P.PROBES; i++) { const a = i / P.PROBES * Math.PI * 2, px = x + Math.cos(a) * (r + P.PROBE_OUT_M * w), py = y + Math.sin(a) * (r + P.PROBE_OUT_M * w); if (Explore.clsAt(px, py) !== 1) return 'edge'; if (h0 - H(px, py) > P.MAX_DROP_M * w) return 'edge';
        const ix = x + Math.cos(a) * r, iy = y + Math.sin(a) * r, hh = H(ix, iy); lo = Math.min(lo, hh); hi = Math.max(hi, hh); }
      if (hi - lo > P.MAX_RANGE_M * w) return 'steep'; if (Math.atan2(hi - lo, 2 * r) * 180 / Math.PI > P.MAX_SLOPE_DEG) return 'steep';
      if (typeof GRAND !== 'undefined' && GRAND.wet && GRAND.wet(x, y, P.WATER_M * w)) return 'water';
      if (typeof FishDocks !== 'undefined' && FishDocks.deckAt && FishDocks.deckAt(x, y) != null) return 'dock';
      if (Explore.solidAt && Explore.solidAt(x, y, r + 0.3 * w)) return 'solid';
      if (typeof FORGE !== 'undefined' && FORGE.keepOut && FORGE.keepOut(x, y, r)) return 'forge';
      if (typeof Town !== 'undefined' && Town.hOver && Town.hOver(x, y) !== null) return 'town';
    } catch (e) { return 'error'; }
    return 'ok'; }
  function cast(role, o) { o = o || {}; const k = canCast(role, o); if (!k.ok) { if (k.why === 'low') say(T.LOW); return k; }
    const pt = o.x != null ? { x: o.x, y: o.y } : castPoint(role); if (!pt) return { ok: false, why: 'scene' };
    const why = check(role, pt.x, pt.y); if (why !== 'ok') { fire('refused', { role, why }); return { ok: false, why }; }
    const c = st(), q = Object.assign({}, k.p.q, { x: Math.round(pt.x * 10) / 10, y: Math.round(pt.y * 10) / 10, L: level(), t0: now() });
    c.circles = c.circles.filter((z) => z.role !== role).concat([q]); // one per role: re-summon replaces, no refund
    if (role === 'craft' || role === 'coat' || role === 'fire') { if (run.on && run.role === role) stop('recast'); }
    save_(); fire('cast', { role }); return { ok: true, circle: q }; }
  function dismiss(role) { const c = st(), n = c.circles.length; c.circles = c.circles.filter((q) => q.role !== role); if (run.on && run.role === role) stop('dismiss'); if (c.circles.length !== n) { save_(); fire('dismiss', { role }); return true; } return false; }
  function inCircle(role) { const q = circle(role), h = herPos(); if (!q || !h) return false; const r = role === 'super' ? radiusOf(q) : radiusOf(q) - C.PLACE.IN_PAD_M; return Math.hypot(h[0] - q.x, h[1] - q.y) <= r * WS(); }
  // switch the recipe a standing circle works on (the drain follows the recipe; the circle must be its brew tier or better)
  function select(rid) { const r = REC[rid]; if (!r) return false; const q = circle(r.r); if (!q || r.l > level() || !castRanks(r.r, r).includes(q.cast) || r.r === 'super') return false; if (q.rid === rid) return true; q.rid = rid; q.lvl = r.l; save_(); fire('select', { rid }); return true; }

  // ---- the lantern clock: exact segments (AlchemyUpkeep.advance). Online: live ports. After a gap (time away): the ports as they ran when she left, capped at AWAY.CAP_H
  let lastSave = 0;
  function payXp(x) { if (!(x > 0) || typeof Skills === 'undefined') return; const c = st(); c.xpf += x; const w = Math.floor(c.xpf); if (w > 0) { c.xpf -= w; Skills.addXp(C.SKILL, w); } }
  function advance(minutes, running, away) { const c = st(), L = level(); if (!(minutes > 0)) return null; const cs = csNow(L), res = away ? U.away({ lum: c.lum, circles: cs }, L, running, minutes / 60) : U.advance({ lum: c.lum, circles: cs }, minutes, L, running);
    c.lum = Math.max(0, Math.min(U.cap(L), res.lum)); payXp(res.xp); if (res.dropAt != null && c.circles.length) { c.circles = []; if (run.on) stop('out'); fire('out', { at: res.dropAt, away: !!away }); } return res; }
  function tick() { if (!has()) return; const c = st(), t = now(), gap = (t - c.at) / 1000; if (gap < 0) { c.at = t; return; }
    if (gap > 60) { const r = advance(gap / 60, c.ports && c.ports.length ? c.ports : ports(true), true); if (r && r.dropAt != null) say(T.AWAY_DROP.replace('{t}', fmtT(r.dropAt))); }
    else if (gap > 0) { const r = advance(gap / 60, ports(), false); if (r && r.dropAt != null) say(T.OUT); }
    c.at = t; c.ports = ports(true); buffTick(gap); if (t - lastSave > 15000) { lastSave = t; save_(); } fire('tick'); }
  const fmtT = (m) => { const h = Math.floor(m / 60), mm = Math.floor(m % 60); return h ? h + 'h ' + String(mm).padStart(2, '0') + 'm' : mm + 'm'; };
  function eatLum(v) { const c = st(), r = U.eat(level(), lum(), v); if (r == null) return false; c.lum = r; save_(); fire('eat', { v }); return true; }

  // ---- items: Craft items registered on demand (name, icon, kind 'alchemy'); variants carry quality / rarity / tier in the id
  function parse(id) { if (typeof id !== 'string') return null; if (id.indexOf(DP) === 0) { const d = DROP[id.slice(DP.length)]; return d ? { drop: d } : null; }
    if (id.indexOf(IP) !== 0) return null; const m = /^([a-z0-9_]+)(?:@(?:lv)?(\d+)?_?(common|rare|super)?)?(\+[fm])?$/.exec(id.slice(IP.length)); if (!m || !REC[m[1]]) return null;
    return { r: REC[m[1]], tier: m[2] ? +m[2] : null, rar: m[3] || null, q: m[4] === '+f' ? 1 : m[4] === '+m' ? 2 : 0 }; }
  const famOf = (r) => r.id.replace(/_(i|ii|iii|iv|v|vi|vii)$/, '');
  function itemName(p) { if (p.drop) return p.drop.name; let n = p.r.n; if (p.q) n = T.QUALITY[p.q] + ' ' + n; if (p.rar && typeof FISH_FOOD !== 'undefined' && FISH_FOOD.RARITY && FISH_FOOD.RARITY[p.rar]) n += ' (' + (FISH_FOOD.RARITY[p.rar].short || p.rar) + ')'; return n; }
  function ensureItem(id) { if (typeof Craft === 'undefined' || !Craft.ITEMS) return false; if (Craft.ITEMS[id]) return true; const p = parse(id); if (!p) return false; const nm = itemName(p);
    Craft.ITEMS[id] = { name: nm, short: nm, emoji: p.drop ? '\u2726' : '\u2697\ufe0f', col: p.drop ? '#9a9a8a' : C.COL[p.r.t] || '#3FF0E4', kind: 'alchemy', alc: true, drop: !!p.drop }; return true; }
  function registerAll() { if (typeof Craft === 'undefined' || !has()) return; for (const r of ALCHEMY_RECIPES) if (r.r !== 'super' && r.r !== 'teleport' && r.s !== 'food' && r.s !== 'fire') ensureItem(IP + r.id); for (const d in DROP) ensureItem(DP + d);
    const scan = (o) => { if (o && typeof o === 'object') for (const k of Object.keys(o)) if (k.indexOf(IP) === 0 || k.indexOf(DP) === 0) ensureItem(k); };
    scan(S.backpack); if (S.ledgeVault) scan(S.ledgeVault.gear); if (Array.isArray(S.bagOrder)) S.bagOrder.forEach((k) => k && ensureItem(k)); }
  // icon: Art's approved icon (items + creature drops); Fine / Masterwork get Art's 18 pt badge
  const iconSrc = (rid) => { const k = String(rid || '').replace(/^(?:alc|drop):/, '').split(/[@+]/)[0]; return C.ART.ITEM.replace('{id}', String(ALCHEMY_ICON_FILES[k] || k).split('/').pop()); };
  const badgeSrc = (q) => { const k = q === 2 ? 'masterwork' : 'fine', b = C.ART.BADGE; return { src: b.replace('{k}', k).replace('{d}', '2x'), srcset: [1, 2, 3].map((d) => b.replace('{k}', k).replace('{d}', d + 'x') + ' ' + d + 'x').join(', ') }; };
  const badgeHTML = (q) => { if (!q) return ''; const b = badgeSrc(q); return `<img class="alcQ" src="${b.src}" srcset="${b.srcset}" alt="${T.QUALITY[q]}" width="18" height="18">`; };
  function iconOf(id) { const p = parse(String(id || '').replace(/@t\d+$/, '')); if (!p) return null;
    return `<i class="cxsv cxico cxs1" style="background-image:url(${iconSrc(p.drop ? p.drop.id : p.r.id)})" aria-hidden="true">${badgeHTML(p.q)}</i>`; }
  if (typeof document !== 'undefined' && !document.getElementById('alcIcoCss')) { const st = document.createElement('style'); st.id = 'alcIcoCss'; st.textContent = '.alcQ{position:absolute;right:-3px;bottom:-3px;width:18px;height:18px;padding:0;border:0;pointer-events:none;filter:drop-shadow(0 1px 1px #000)}'; document.head.appendChild(st); }

  // ---- inputs (catalog v3: fish raw from the Stringer, cooked food from the backpack, everything else from the backpack)
  const bagN = (id) => (typeof Craft !== 'undefined' ? Craft.get('bag', id) : 0);
  const fishLv = (sp) => (typeof Skills !== 'undefined' && Skills.cookGate ? Skills.cookGate(sp) : 1);
  const raw = (sp, r) => (typeof FishFood !== 'undefined' && FishFood.rawCount ? FishFood.rawCount(sp, r) : 0);
  function fishPick(spec, n) { if (typeof FishFood === 'undefined' || !FishFood.SP) return null; const min = spec === '*' ? 0 : +spec.slice(1) || 0, ck = typeof Skills !== 'undefined' ? Skills.level('cooking') : 1;
    const sps = Object.keys(FishFood.SP).filter((sp) => fishLv(sp) >= min && fishLv(sp) <= ck).sort((a, b) => fishLv(a) - fishLv(b));
    for (const sp of sps) for (const r of RAR) if (raw(sp, r) >= n) return { sp, r }; return null; }
  function foodPick(tier, n) { for (const r of RAR) if (bagN('food:lv' + tier + '_' + r) >= n) return { id: 'food:lv' + tier + '_' + r, r }; return null; }
  function plan(r) { const out = []; for (const [k, n] of r.in) { if (k.indexOf('fish:*') === 0) { const f = fishPick(k.slice(5), n); if (!f) return null; out.push({ fish: f, n }); }
      else if (k.indexOf('fish:') === 0) { const sp = k.slice(5); let left = n; const take = []; for (const q of RAR) { const h = Math.min(left, raw(sp, q)); if (h > 0) { take.push([q, h]); left -= h; } } if (left > 0) return null; out.push({ sp, take }); }
      else if (k.indexOf('food:') === 0) { const f = foodPick(+k.slice(5), n); if (!f) return null; out.push({ id: f.id, n, rar: f.r, tier: +k.slice(5) }); }
      else { if (bagN(k) < n) return null; out.push({ id: k, n }); } } return out; }
  const have = (r) => !!plan(r);
  const haveOf = (k) => { if (k.indexOf('fish:*') === 0) return fishPick(k.slice(5), 1) ? 1 : 0; if (k.indexOf('fish:') === 0) return RAR.reduce((a, q) => a + raw(k.slice(5), q), 0); if (k.indexOf('food:') === 0) return RAR.reduce((a, q) => a + bagN('food:lv' + k.slice(5) + '_' + q), 0); return bagN(k); };
  function outId(r, pl, q) { if (r.s === 'food') { const f = pl.find((x) => x.rar); return IP + r.id + '@' + f.rar; }
    if (r.s === 'fire') { const f = pl.find((x) => x.fish), tier = typeof FishFood !== 'undefined' ? FishFood.tierOf(f.fish.sp) : 1; return IP + r.id + '@lv' + tier + '_' + f.fish.r + (r.e.min ? QS[q] : ''); }
    const timed = r.e.min || r.e.immuneS || r.e.beast; return IP + r.id + (timed ? QS[q] : ''); }

  // ---- making things at a circle (Cooking's timing: AlchemyUpkeep.craftS). She must stand in the circle; leaving pauses it
  const run = { on: false, role: null, rid: null, acc: 0, last: 0, timer: 0, n: 0 };
  const making = () => (run.on ? { role: run.role, rid: run.rid, n: run.n, secs: U.craftS(level()), t: run.acc } : null);
  function blocked(rid) { const r = REC[rid]; if (!r) return 'recipe'; if (r.l > level()) return 'level'; const q = circle(r.r); if (!q) return 'circle'; if (!castRanks(r.r, r).includes(q.cast)) return 'tier'; if (!inCircle(r.r)) return 'away'; const pl = plan(r); if (!pl) return 'empty';
    if (r.s === 'fire' && pl.some((x) => x.fish && fishLv(x.fish.sp) > (typeof Skills !== 'undefined' ? Skills.level('cooking') : 1))) return 'gate';
    const id = outId(r, pl, U.qualitySteps(r.l, level(), q.cast)); ensureItem(id); if (typeof Craft === 'undefined' || !Craft.fits('bag', id, r.out)) return 'full'; return null; }
  function makeOne(rid) { const r = REC[rid], q = circle(r.r), pl = plan(r); if (!pl) return null; const qual = r.r === 'craft' || r.r === 'fire' ? U.qualitySteps(r.l, level(), q.cast) : 0, id = outId(r, pl, qual); ensureItem(id);
    if (!Craft.add('bag', id, r.out)) return null; let cookXp = 0;
    for (const x of pl) { if (x.fish) { const t = FishFood.takeRawN(x.fish.sp, x.fish.r, x.n); cookXp += (Skills.cookXp ? Skills.cookXp(x.fish.sp, x.fish.r) : 0) * t; } else if (x.sp) { for (const [rr, h] of x.take) FishFood.takeRawN(x.sp, rr, h); } else Craft.add('bag', x.id, -x.n); }
    const xp = U.itemXp(r.k === 'super' ? 'potion' : r.k, r.l); payXp(xp); if (cookXp > 0 && typeof Skills !== 'undefined') Skills.addXp('cooking', Math.round(cookXp)); const c = st(); c.made[r.id] = (c.made[r.id] || 0) + r.out; save_(); fire('make', { rid, id, n: r.out, xp }); return id; }
  function make(rid) { if (!select(rid)) return { ok: false, why: blocked(rid) || 'circle' }; const b = blocked(rid); if (b) return { ok: false, why: b }; const r = REC[rid];
    Object.assign(run, { on: true, role: r.r, rid, acc: 0, last: now(), n: 0 }); clearInterval(run.timer); run.timer = setInterval(stepMake, 200); fire('making', { rid }); return { ok: true }; }
  function stepMake() { if (!run.on) return; const t = now(), dt = Math.min(0.5, (t - run.last) / 1000); run.last = t; const b = blocked(run.rid); if (b) { if (b === 'away') return; stop(b); return; }
    run.acc += dt; const s = U.craftS(level()); if (run.acc >= s) { run.acc -= s; if (makeOne(run.rid)) run.n++; else stop('empty'); } }
  function stop(why) { if (!run.on) return; run.on = false; clearInterval(run.timer); fire('stop', { why: why || 'stop', rid: run.rid }); }

  // ---- using what she made: drinks (timed buffs on her), Health (flat heal, outside the in-fight cap), Cleanse (immunity window), flame meals (heal + buff), Lumen food (+LUM), beast tonics (a beast's combat), coatings (at a Coat circle)
  const meFight = () => (typeof FishFood !== 'undefined' && FishFood.playerFight ? FishFood.playerFight() : null);
  const durMs = (p) => Math.min(UC.QUALITY.MAX_MIN, (p.r.e.min || 0) * UC.QUALITY.MUL[p.q || 0]) * 60000;
  function use(id) { const p = parse(id); if (!p || p.drop || bagN(id) < 1) return { ok: false, why: 'bad' }; const r = p.r, e = r.e, c = st();
    if (r.s === 'coat') return { ok: false, why: 'coat' };
    if (r.s === 'food') { const tier = +((r.in.find((x) => x[0].indexOf('food:') === 0) || ['food:1'])[0].slice(5)), v = U.foodLum(tier, p.rar || 'common'); if (!eatLum(v)) { say(T.FULL); return { ok: false, why: 'full' }; } Craft.add('bag', id, -1); return { ok: true, lum: v }; }
    if (r.s === 'beast') { const b = tonicTarget(e); if (!b) { say(T.NO_BEAST); return { ok: false, why: 'beast' }; } c.tonics[b.uid] = { id, until: now() + Math.min(UC.QUALITY.MAX_MIN, e.min * UC.QUALITY.MUL[p.q]) * 60000 }; Craft.add('bag', id, -1); save_(); fire('use', { id, beast: b.uid }); return { ok: true, beast: b.uid }; }
    if (e.heal != null || r.s === 'fire') { const F = meFight(); let amt = e.heal; if (r.s === 'fire') { const base = p.tier && typeof FishFood !== 'undefined' ? FishFood.hpOf(p.tier, p.rar || 'common') : 0; amt = Math.round(base * (e.healMul || 1)); }
      if (e.heal != null || !e.min) { if (!F || F.hp >= F.max || F.hp <= 0) { say(T.NO_FIGHT); return { ok: false, why: 'full' }; } }
      if (F && F.hp > 0 && F.hp < F.max && amt > 0 && typeof Combat !== 'undefined') Combat.fightHeal(F, amt, 'food'); }
    if (e.min && r.s !== 'beast') c.buffs[r.s === 'fire' ? 'meal' : famOf(r)] = { id, until: now() + durMs(p) };
    if (e.cleanse) c.buffs.cleanse = { id, until: now() + e.immuneS * UC.QUALITY.MUL[p.q || 0] * 1000 };
    if (e.ward) { const F = meFight(); if (F && F.hp > 0) F.shield = (F.shield || 0) + e.ward; }
    Craft.add('bag', id, -1); save_(); fire('use', { id }); return { ok: true }; }
  function tonicTarget(e) { if (typeof Beasts === 'undefined' || !Beasts.activeBeasts) return null; const L = Beasts.activeBeasts() || [], role = (b) => ((Beasts.STATS[b.id] || {}).role || '');
    const want = /Tank/.test(e.who) ? ['tank'] : /Bruiser|Striker/.test(e.who) ? ['bruiser', 'striker'] : /Sharpshooter/.test(e.who) ? ['sharpshooter'] : null;
    if (want) return L.find((b) => want.includes(role(b))) || null; return L.find((b) => role(b) === 'allrounder') || L[0] || null; }
  function applyCoat(id, hand) { const p = parse(id); if (!p || p.r.s !== 'coat' || bagN(id) < 1) return { ok: false, why: 'bad' }; if (!inCircle('coat')) { say(T.NEED_COAT); return { ok: false, why: 'away' }; }
    const k = hand === 'R' ? 'R' : 'L'; st().coat[k] = { id, n: p.r.e.charges }; Craft.add('bag', id, -1); save_(); fire('coat', { id, hand: k }); return { ok: true }; }
  const coat = () => st().coat;
  function buffTick(gap) { const c = st(), t = now(); for (const k of Object.keys(c.buffs)) if (!(c.buffs[k].until > t)) delete c.buffs[k]; for (const k of Object.keys(c.tonics)) if (!(c.tonics[k].until > t)) delete c.tonics[k];
    const sq = circle('super'); if (sq && superInside(sq)) { const e = (REC[sq.rid] || {}).e || {}; if (e.regen) { const F = meFight(); run.mend = (run.mend || 0) + Math.min(gap, 5); while (run.mend >= e.regen[1]) { run.mend -= e.regen[1]; if (F && F.hp > 0 && F.hp < F.max && typeof Combat !== 'undefined') Combat.fightHeal(F, e.regen[0], 'mending'); } } } }
  const buffs = () => { const c = st(), t = now(), o = []; for (const k of Object.keys(c.buffs)) if (c.buffs[k].until > t) o.push({ fam: k, id: c.buffs[k].id, left: (c.buffs[k].until - t) / 1000 }); return o; };
  // the Super's ring: her (or her idle fight's anchor) inside the radius
  function superInside(q) { const R = radiusOf(q) * WS(), h = herPos(); if (h && Math.hypot(h[0] - q.x, h[1] - q.y) <= R) return true; const m = typeof IdleCombat !== 'undefined' && IdleCombat.main ? IdleCombat.main() : null; return !!(m && m.anchor && Math.hypot(m.anchor.x - q.x, m.anchor.y - q.y) <= R); }
  // her stats (Combat.playerStats): drinks, flame meals, the Super while inside, Gleam / Leech coatings while they have charges
  function stats(P) { if (!has() || !P) return P; const c = st(), t = now(); const add = (e) => { if (!e) return; if (e.str) P.str += e.str; if (e.def) P.def += e.def; if (e.acc) P.acc += e.acc; if (e.haste) P.atkSpeed += e.haste; if (e.leech) P.lifesteal = (P.lifesteal || 0) + e.leech; if (e.ward) P.wardHp = (P.wardHp || 0) + e.ward; };
    for (const k of Object.keys(c.buffs)) { const b = c.buffs[k]; if (b.until > t) { const p = parse(b.id); if (p) add(p.r.e); } }
    const sq = circle('super'); if (sq && superInside(sq)) add((REC[sq.rid] || {}).e);
    for (const h of ['L', 'R']) { const k = c.coat[h]; if (k && k.n > 0) { const p = parse(k.id); if (p) add({ acc: p.r.e.acc, leech: p.r.e.leech }); } }
    return P; }
  // a swing that connects spends one charge on each coated sword; Flame adds its hit damage, Poison its ticks (interim: dealt with the hit until a damage-over-time system exists)
  function swing(stats_, r) { if (!has() || !r || !(r.dmg > 0)) return r; const c = st(); let spent = false;
    for (const h of ['L', 'R']) { const k = c.coat[h]; if (!k || !(k.n > 0)) continue; const p = parse(k.id); if (!p) continue; const e = p.r.e; if (e.dmg) r.dmg = Math.round(r.dmg * (1 + e.dmg)); if (e.poison) r.dmg += Math.round((stats_.str || 0) * e.poison[0] * e.poison[1]); k.n--; if (k.n <= 0) c.coat[h] = null; spent = true; }
    if (spent && Math.random() < 0.05) save_(); return r; }
  // beasts: a tonic on that beast, Hunt Circle while it fights inside the Super
  function beastBoost(b, out) { if (!has() || !b || !out) return out; const c = st(), t = c.tonics[b.uid]; if (t && t.until > now()) { const p = parse(t.id); if (p && p.r.e.beast) { const k = p.r.e.beast.stat; out[k] = Math.round(out[k] * (1 + p.r.e.beast.pct)); } }
    const sq = circle('super'); if (sq && superInside(sq)) { const e = (REC[sq.rid] || {}).e || {}; if (e.beastAll) for (const k of ['hp', 'str', 'def', 'acc']) out[k] = Math.round(out[k] * (1 + e.beastAll)); } return out; }

  // ---- anchors (catalog §6): permanent, never drain; place or move = PLACE_U x potency, recall = RECALL_U x potency, paid in full; not in a fight
  const anchorSlots = (L) => { let n = 0; for (const [lv, k] of UC.TELEPORT.SLOTS) if ((L || level()) >= lv) n = k; return n; };
  const anchors = () => st().anchors.slice();
  function placeAnchor(slot) { const L = level(); if (!(slot >= 1 && slot <= anchorSlots(L))) return { ok: false, why: 'slot' }; if (inFight()) { say(T.IN_FIGHT); return { ok: false, why: 'fight' }; }
    const h = herPos(); if (!h) return { ok: false, why: 'scene' }; const why = check('teleport', h[0], h[1], C.ANCHOR.R_M); if (why !== 'ok') { fire('refused', { role: 'teleport', why }); return { ok: false, why }; }
    const cost = U.teleportCost('place', L), c = st(); if (lum() < cost) { say(T.LOW); return { ok: false, why: 'low' }; } c.lum = lum() - cost;
    c.anchors = c.anchors.filter((a) => a.slot !== slot).concat([{ slot, x: Math.round(h[0] * 10) / 10, y: Math.round(h[1] * 10) / 10 }]); payXp(U.itemXp('anchor', [25, 55, 85][slot - 1] || 25)); save_(); fire('anchor', { slot }); return { ok: true, cost }; }
  function recall(slot) { const a = st().anchors.find((q) => q.slot === slot); if (!a) return { ok: false, why: 'slot' }; if (inFight()) { say(T.IN_FIGHT); return { ok: false, why: 'fight' }; } if (riding()) return { ok: false, why: 'riding' };
    const cost = U.teleportCost('recall', level()), c = st(); if (lum() < cost) { say(T.LOW); return { ok: false, why: 'low' }; } if (typeof Explore === 'undefined' || !Explore.enter) return { ok: false, why: 'scene' };
    c.lum = lum() - cost; const k = Explore.reach ? Explore.reach(a.x, a.y) : [a.x, a.y]; try { if (Explore.EX) Explore.EX.tp = (Explore.EX.tp || 0) + 1; } catch (e) {}
    if (Explore.on) Explore.enter(k[0], k[1]); else { Explore.EX.ret = { x: k[0], y: k[1], az: Explore.EX.az }; if (typeof setTab === 'function') setTab('city'); } save_(); fire('recall', { slot }); return { ok: true, cost }; }

  // ---- creature drops (catalog v3 §9): a second roll per kill, independent of Threads and coins; idle and away kills at IDLE_K of the rate
  const binom = (n, p) => { if (n <= 60) { let x = 0; for (let i = 0; i < n; i++) if (Math.random() < p) x++; return x; } const m = n * p, sd = Math.sqrt(n * p * (1 - p)); let u = 0, v = 0; while (!u) u = Math.random(); v = Math.random(); return Math.max(0, Math.min(n, Math.round(m + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)))); };
  function grant(id, n) { const k = DP + id; ensureItem(k); if (typeof Craft === 'undefined') return 0; const room = Craft.room('bag', k), g = Math.min(n, room); if (g > 0) Craft.add('bag', k, g); if (g < n && Craft.add) Craft.add('vault', k, n - g); return n; }
  function onKill(k) { if (!has() || !k || !BY_CREATURE[k.id]) return null; const got = []; for (const d of BY_CREATURE[k.id]) if (Math.random() < d.p) { grant(d.id, 1); got.push(d.id); }
    if (got.length) { say('\u2726 ' + got.map((g) => DROP[g].name).join(', ')); save_(); fire('drop', { creature: k.id, got }); } return got; }
  function settle(kind, kills) { const out = {}; if (!BY_CREATURE[kind] || !(kills > 0)) return out; for (const d of BY_CREATURE[kind]) { const n = binom(kills, d.p * ALCHEMY_DROP_RATE.IDLE_K); if (n) { grant(d.id, n); out[d.id] = (out[d.id] || 0) + n; } } return out; }
  if (typeof IdleCombat !== 'undefined' && IdleCombat.onBatch) IdleCombat.onBatch('alchemy', (bt) => { const o = settle(bt.kind, bt.kills), ks = Object.keys(o); if (!ks.length) return null; return { chips: ks.map((k) => '\u2726 ' + o[k] + ' ' + DROP[k].name), got: o }; });  /* (away v2) got = { dropId: n }: the While you were away card draws each as an item tile */

  // ---- recipes for the sheet
  const recipes = (role) => (BY_ROLE[role] || []).slice();
  const recipe = (id) => REC[id] || null;
  const drop = (id) => DROP[id] || null;
  const dropsOf = (cr) => (BY_CREATURE[cr] || []).slice();

  // ---- boot: register items, settle time away, then the clock
  let booted = false;
  function boot() { if (booted || !has() || typeof Craft === 'undefined') return false; booted = true; migrate(); registerAll(); tick(); setInterval(() => { try { tick(); } catch (e) { console.error(e); } }, C.TICK_MS);
    try { document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); }); } catch (e) {} return true; }
  if (typeof window !== 'undefined') { const tryBoot = () => { if (!boot()) setTimeout(tryBoot, 500); }; setTimeout(tryBoot, 0); }

  return { CFG: C, REC, DROP, st, migrate, level, lum, cap, net, clock, ports, circles, circle, csNow, drainOf, strained, castRanks, matchRankOf, preview, canCast, cast, dismiss, inCircle, check, castPoint, radiusM, radiusOf, superR, superInside, select,
    tick, advance, eatLum, parse, ensureItem, registerAll, itemName, iconOf, iconSrc, badgeHTML, plan, have, haveOf, blocked, make, makeOne, stop, making, use, applyCoat, coat, buffs, stats, swing, beastBoost,
    anchorSlots, anchors, placeAnchor, recall, onKill, settle, recipes, recipe, drop, dropsOf, herPos, famOf, boot, fmtT };
})();

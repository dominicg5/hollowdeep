/* ---------- ALCHEMY SUMMON (Art's Alchemy Book v1/v2 placement flow): Pick in the Book -> a live ghost on the ground (white-teal ok / red refused, AlchemyWorld.ghost) and the
   placement bar (lantern now -> after, verdict, Cast) -> Cast -> the HUD chip. Craft / Coat / Fire rings sit in front of you and follow as you walk; anchors and the Super are centred on you.
   The Super pulls the camera out over the whole ring and marks the nearest spawn zone's real creatures (gold inside, red outside) with an "X of Y inside" card (Art's 04c).
   Walking into your Craft / Coat / Fire ring starts brewing its recipe ("Walk into the ring to brew"). API: start(spec), cancel(), cast(), on(), tick(dt), state(). */
const AlchemySummon = (() => {
  const B = ALCHEMY_BOOK_CFG, T = B.TEXT, C = ALCHEMY_CFG, A = C.ART, TN = C.TIER_NAMES, U = AlchemyUpkeep, K = B.SUMMON, PV = B.PREVIEW;
  const S = { on: false, spec: null, pt: null, ok: false, why: '', gT: 0, gAt: null, gOk: null, mT: 0, cam: null, mist: [], cover: null, bar: null, mini: null, inside: {} };
  const BK = () => AlchemyBook, fill = (s, o) => BK().fill(s, o), f1 = (n) => BK().f1(n);
  const WS = () => (typeof Explore !== 'undefined' && Explore.WS) || 6.35;
  const here = () => { try { return typeof Explore !== 'undefined' && Explore.on && Explore.here ? Explore.here() : null; } catch (e) { return null; } };
  const REC = () => Alchemy.REC;

  // ---- where the ring goes and whether it may (Alchemy.check is the rule; the bar only words it)
  function spot() { const sp = S.spec, h = here(); if (!h) return null;
    if (sp.role === 'teleport') return { x: h[0], y: h[1], why: Alchemy.check('teleport', h[0], h[1], C.ANCHOR.R_M) };
    if (sp.role === 'super') return { x: h[0], y: h[1], why: Alchemy.check('super', h[0], h[1]) };
    const p = Alchemy.castPoint(sp.role); return p ? { x: p.x, y: p.y, why: Alchemy.check(sp.role, p.x, p.y) } : null; }
  function cost() { const sp = S.spec, lv = Alchemy.level(); if (sp.role === 'teleport') return { place: U.teleportCost('place', lv), recall: U.teleportCost('recall', lv) }; const p = Alchemy.preview(sp.role, sp.rid, sp.cast); return p; }

  // ---- the bar (Art's bar(o), on real numbers)
  function barHTML() { const sp = S.spec, r = REC()[sp.rid], lv = Alchemy.level(), cic = BK().cic, btn = BK().btn, ui = BK().ui; let o;
    if (sp.role === 'teleport') { const c = cost(), k = BK().nums(); o = { icon: cic('type_teleport'), title: fill(T.ANCHOR_T, { n: sp.slot }), sub: fill(T.ANCHOR_S, { c: Math.round(c.place), r: Math.round(c.recall) }), verdict: T.LANDS, lumAfter: Math.max(0, Math.floor(k.lum - c.place)), k }; }
    else { const p = cost(), k0 = BK().nums(), k = BK().nums({ role: sp.role, drain: p ? p.drain : 0 });
      if (sp.role === 'super') { const rk = p.q.rank || 0, m = Math.round(Alchemy.superR(rk, lv)); o = { icon: cic(A.TIER_TEX[3 + rk]), title: fill(T.SUPER_T, { rank: T.SUPER[rk], n: r.n }), sub: fill(T.SUPER_S, { fx: String(r.fx || '').replace(' and ', T.SUPER_FX_AND), m }), verdict: T.CENTRED, k, k0 }; }
      else { o = { icon: cic(A.TIER_TEX[p.cast]), title: fill(T.CRAFT_T, { role: C.TEXT.ROLE[sp.role], tier: TN[p.cast] }), sub: fill(T.CRAFT_S, { n: r.n, d: f1(p.drain), off: p.off > 0 ? fill(T.OFF, { p: p.off }) : '' }), verdict: T.GOOD, k, k0 };
        if (!S.ok && S.why !== 'low') { o.sub = fill(T.REFUSED_S, { n: r.n, role: C.TEXT.ROLE[sp.role].toLowerCase() }); o.verdict = T.REFUSED; } } }
    if (!S.ok && S.why === 'low') o.verdict = C.TEXT.LOW; else if (!S.ok && sp.role === 'teleport') { o.sub = fill(T.REFUSED_S, { n: fill(T.ANCHOR, { n: sp.slot }), role: C.TEXT.ROLE.teleport.toLowerCase() }); o.verdict = T.REFUSED; }
    const k = o.k, net = k.net, dr = k.n ? k.drain : 0;
    const line = `<div class="l1"><img src="${ui('ui_lantern_partial')}" alt=""><span>${Math.floor(k.lum)}${o.lumAfter != null ? ' \u00bb ' + o.lumAfter : ''} / ${k.cap}</span><span>${T.BAR_LINE.REFILL} <b>+${f1(k.refill)}</b></span><span>${T.BAR_LINE.DRAIN} <i>${dr > 0.04 ? '\u2212' + f1(dr) : '0'}</i></span><span class="n">${T.BAR_LINE.NET} <b style="color:${net >= 0 ? '#9df08a' : '#ff8a76'}">${net >= 0 ? '+' : '\u2212'}${f1(Math.abs(net))}/min</b></span></div>`;
    return `<button class="xx" aria-label="${T.CANCEL}" data-a="cancel"></button>${line}<div class="l2"><img class="ci" src="${o.icon}" alt=""><div class="tt"><h4>${o.title}</h4><p>${o.sub}</p><span class="vd ${S.ok ? 'ok' : 'no'}">${S.ok ? '\u2714' : '\u2716'} ${o.verdict}</span></div><div class="go"><button style="background-image:url(${btn('cast', S.ok ? 'idle' : 'disabled')})" aria-label="${T.CAST}" data-a="cast"${S.ok ? '' : ' disabled'}></button><small>${S.ok ? T.CAST : T.CANT}</small></div></div>`; }
  function drawBar() { if (!S.bar) { S.bar = document.createElement('div'); S.bar.className = 'abBar'; BK().guard(S.bar); S.bar.addEventListener('click', (e) => { e.stopPropagation(); const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'cancel') cancel(); else if (b.dataset.a === 'cast') cast(); }); document.body.appendChild(S.bar); }
    const h = barHTML(); if (S.bar.dataset.h !== h) { S.bar.dataset.h = h; S.bar.innerHTML = h; } }

  // ---- the ghost: re-draped only when you moved or the verdict changed
  function verdict(p) { const sp = S.spec; if (!p) return { ok: false, why: 'scene' }; if (p.why !== 'ok') return { ok: false, why: p.why };
    if (sp.role === 'teleport') return Alchemy.lum() >= U.teleportCost('place', Alchemy.level()) ? { ok: true, why: 'ok' } : { ok: false, why: 'low' };
    const k = Alchemy.canCast(sp.role, { rid: sp.rid, cast: sp.cast }); return k.ok ? { ok: true, why: 'ok' } : { ok: false, why: k.why }; }
  function ghostNow(force) { const sp = S.spec, p = spot(), v = verdict(p); S.pt = p; S.ok = v.ok; S.why = v.why; if (!p) { AlchemyWorld.ghost(null); S.gAt = null; return; }
    const far = sp.role === 'super' ? K.SUPER_MOVE_M : K.MOVE_M, moved = !S.gAt || Math.hypot(p.x - S.gAt.x, p.y - S.gAt.y) > far * WS();
    if (force || moved || S.gOk !== S.ok) { const r = REC()[sp.rid] || {}, pv = sp.role === 'teleport' ? null : Alchemy.preview(sp.role, sp.rid, sp.cast);
      AlchemyWorld.ghost({ role: sp.role, x: p.x, y: p.y, rank: pv && pv.q ? pv.q.rank : 0, rid: sp.rid, lvl: r.l, cast: pv ? pv.cast : 0, ok: S.ok }); S.gAt = { x: p.x, y: p.y }; S.gOk = S.ok; } }

  // ---- the Super preview: camera out over the whole ring, the nearest spawn zone's creatures marked, "X of Y inside"
  function nearestField(h) { if (typeof WorldGolems === 'undefined' || !WorldGolems.W || !WorldGolems.list) return null; const F = WorldGolems.W.fields; let best = null, bd = Infinity;
    for (const id in F) { const f = F[id], d = Math.hypot(h[0] - f.x, h[1] - f.y); if (d < bd) { bd = d; best = id; } } return best != null && bd <= Math.max(...WorldGolems.list.filter((g) => g.fid == best).map((g) => g.wr || 0), F[best].R || 0) ? best : null; /* inside its wander area */ }
  function cover() { const h = here(), sp = S.spec; if (!h) return null; const fid = nearestField(h); if (fid == null) return null; const f = WorldGolems.W.fields[fid], mem = WorldGolems.list.filter((g) => g.fid == fid); if (!mem.length) return null;
    const pv = Alchemy.preview('super', sp.rid), R = Alchemy.radiusOf({ role: 'super', rank: pv.q.rank || 0, L: Alchemy.level() }), w = WS(); let ins = 0, reach = 0; const dots = [];
    for (const g of mem) { const d = Math.hypot(g.x - h[0], g.y - h[1]) / w, inn = d <= R; reach = Math.max(reach, d); if (inn) ins++; dots.push({ x: g.x, y: g.y, in: inn }); }
    const nm = f.home || (mem[0].C && mem[0].C.name) || mem[0].kind, wr = Math.max(...mem.map((g) => g.wr || 0)) / w;
    return { inside: ins, total: mem.length, zone: nm, R: Math.round(R), reach: Math.round(reach), dots, me: { x: h[0], y: h[1] }, zoneRing: { x: f.x, y: f.y, rM: wr } }; }
  function drawCover() { const c = cover(), EX = Explore.EX; S.cover = c;
    AlchemyWorld.marks(c ? { dots: c.dots, me: c.me, zone: c.zoneRing, dist: EX.d * WS() } : null);
    if (!c) { if (S.mini) S.mini.style.display = 'none'; return; }
    if (!S.mini) { S.mini = document.createElement('div'); S.mini.className = 'abMini'; document.body.appendChild(S.mini); } S.mini.style.display = '';
    const h = `<div class="tx">${fill(T.COVER, { a: c.inside, b: c.total })}<small>${fill(T.COVER_S, { zone: c.zone, r: c.R, reach: c.reach })}</small></div>`; if (S.mini.innerHTML !== h) S.mini.innerHTML = h; }
  function camOut() { const EX = Explore.EX, sp = S.spec, pv = Alchemy.preview('super', sp.rid), R = Alchemy.radiusOf({ role: 'super', rank: pv.q.rank || 0, L: Alchemy.level() });
    try { if (Explore.vantageRelease) Explore.vantageRelease(); } catch (e) {} const fog = M3.scene && M3.scene.fog;
    S.cam = { d: EX.d, tilt: EX.tilt, far: M3.camera.far, fog: fog ? fog.far : null }; EX.d = PV.D_PER_M * R; EX.tilt = PV.TILT; M3.camera.far = PV.FAR; if (fog) fog.far = PV.FOG_FAR; M3.camera.updateProjectionMatrix();
    S.mist = M3.scene.children.filter((o) => o.type === 'Sprite' && o.visible && o.position.y > PV.MIST_Y[0] && o.position.y < PV.MIST_Y[1] && o.material && o.material.map); S.mist.forEach((o) => (o.visible = false)); }
  function camBack() { if (!S.cam) return; const EX = Explore.EX, fog = M3.scene && M3.scene.fog; EX.d = S.cam.d; EX.tilt = S.cam.tilt; M3.camera.far = S.cam.far; if (fog && S.cam.fog != null) fog.far = S.cam.fog; M3.camera.updateProjectionMatrix(); S.mist.forEach((o) => (o.visible = true)); S.mist = []; S.cam = null; }

  // ---- the flow
  function start(spec) { if (S.on) end(); if (typeof Explore === 'undefined' || !Explore.on) return false; spec = Object.assign({}, spec); const r = REC()[spec.rid];
    if (spec.role === 'teleport') spec.rid = spec.rid || 'lumen_anchor_slot_' + spec.slot; else if (!r || r.r !== spec.role) return false;
    if (spec.role !== 'teleport' && spec.role !== 'super' && spec.cast == null) spec.cast = BK().castPref(spec.rid);
    if (spec.role !== 'teleport' && spec.role !== 'super' && spec.cast == null) { const rk = Alchemy.castRanks(spec.role, r); spec.cast = rk[0]; }
    BK().css(); document.documentElement.classList.add('abPlacing'); Object.assign(S, { on: true, spec, gAt: null, gOk: null, gT: 0, mT: 0 }); if (spec.role === 'super') camOut(); ghostNow(true); drawBar(); if (spec.role === 'super') drawCover(); return true; }
  function end() { document.documentElement.classList.remove('abPlacing'); S.on = false; S.spec = null; try { AlchemyWorld.ghost(null); AlchemyWorld.marks(null); } catch (e) {} camBack(); for (const k of ['bar', 'mini']) if (S[k]) { S[k].remove(); S[k] = null; } S.cover = null; }
  function cancel() { if (!S.on) return; end(); }
  function cast() { if (!S.on) return { ok: false, why: 'off' }; const sp = S.spec; ghostNow(true); if (!S.ok) { drawBar(); return { ok: false, why: S.why }; }
    const r = sp.role === 'teleport' ? Alchemy.placeAnchor(sp.slot) : Alchemy.cast(sp.role, { rid: sp.rid, cast: sp.cast, x: S.pt.x, y: S.pt.y });
    if (r && r.ok) { end(); if (sp.role !== 'teleport' && sp.role !== 'super') S.inside[sp.role] = Alchemy.inCircle(sp.role); } else { S.ok = false; S.why = (r && r.why) || 'error'; drawBar(); } return r; }
  // brewing starts when you walk into your Craft / Coat / Fire ring (on the step in, not every frame you stand there)
  function brewWatch() { for (const role of ['craft', 'coat', 'fire']) { const q = Alchemy.circle(role), inn = !!(q && Alchemy.inCircle(role)), was = !!S.inside[role]; S.inside[role] = inn;
    if (inn && !was && q.rid && !Alchemy.making() && !Alchemy.blocked(q.rid)) Alchemy.make(q.rid); } }
  let pT = 0;
  function tick(dt) { dt = dt || 0.016; try { brewWatch(); if ((pT -= dt) <= 0) { pT = K.EVERY_S; BK().place(); } } catch (e) {} if (!S.on) return; if (typeof Explore === 'undefined' || !Explore.on) { end(); return; }
    if ((S.gT -= dt) <= 0) { S.gT = K.EVERY_S; ghostNow(false); drawBar(); }
    if (S.spec && S.spec.role === 'super' && (S.mT -= dt) <= 0) { S.mT = K.MARKS_S; drawCover(); } }
  const state = () => ({ on: S.on, spec: S.spec && Object.assign({}, S.spec), ok: S.ok, why: S.why, pt: S.pt && Object.assign({}, S.pt), cover: S.cover && { inside: S.cover.inside, total: S.cover.total, zone: S.cover.zone, R: S.cover.R, reach: S.cover.reach } });
  return { start, cancel, cast, tick, state, on: () => S.on };
})();

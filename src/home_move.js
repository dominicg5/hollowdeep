// ---- Mosby moves the player's real home (no copy). Confirm starts a real-time timer (HOME_MOVE_CFG); the house stays on its plot
// but cannot be entered until the wait is up, then the house itself is set down on the spot that was picked (S.homeAt, saved — it stays
// there on every reload). No turtle walks the house across the map (the walk code in src/mosby.js is left in place, unused). If the
// ground at the new spot is not dead level the house sits on the high side on its own small packed-earth apron (a plinth filling down
// to the lowest ground under it). Everything that hangs off the home follows it: door + ports + interior entry, the Tether Orb's
// teleport targets, the tether start points and their routes.
const HomeMove = (() => {
  const ST = { apron: null, now: null, lastBlock: null };
  const WSf = () => Explore.WS;
  function playerSolid() { return M3.solids ? M3.solids().find((q) => q.player) : null; }
  // the house's footprint radius (its model's bounding box, the player's larger house)
  function footR() { const P = playerSolid(); if (P) return Math.hypot(Math.max(-P.b[0], P.b[1]), Math.max(-P.b[2], P.b[3])) * P.w; const H = W.player; return typeof homeW === 'function' ? homeW(H) * 0.6 : 60; }
  function loopD(x, y) { if (typeof Mosby === 'undefined' || !Mosby.GLOOP) return 1e9; const L = Mosby.GLOOP; let m = 1e9; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)); m = Math.min(m, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)); } return m; }
  function ground(x, y, R) { let lo = 1e9, hi = -1e9; for (let a = 0; a < 12; a++) for (const f of [0.45, 1]) { const g = M3.meshH(x + Math.cos(a * 0.5236) * R * f, y + Math.sin(a * 0.5236) * R * f); lo = Math.min(lo, g); hi = Math.max(hi, g); } const c = M3.meshH(x, y); return { lo: Math.min(lo, c), hi: Math.max(hi, c) }; }
  // can a house be set down here? flat ground (every footprint sample under 15 deg, not mining ground or the forge's volcanic / scorched zone; houseGround), flat enough (<= 2.5 m of apron), dry, solid ground clear of crevices, other houses, the town, ore fields, the Lumen Tree,
  // and the giant's own loop (his feet), and somewhere she can walk
  function check(x, y) { const WS = WSf(), R = footR() + WS * 2, why = (t) => ({ ok: false, why: t });
    { const G = typeof houseGround === 'function' ? houseGround(x, y, R) : { ok: true }; if (!G.ok) return why(G.why === 'slope' ? 'flat' : G.why); } // t569u: flat ground first, so its reason is never masked
    if (Math.hypot(x, y) > CITY.R - 1600 || (typeof hollowDist === 'function' && hollowDist(x, y) < 150)) return why('edge');
    if (loopD(x, y) < WS * 50 + R) return why('giant');
    for (const h of M3.solids()) { if (h.player) continue; const r = Math.hypot(Math.max(-h.b[0], h.b[1]), Math.max(-h.b[2], h.b[3])) * h.w; if (Math.hypot(h.x - x, h.y - y) < R + r + WS * 3) return why('house'); }
    if ((typeof underHeartwood === 'function' && underHeartwood(x, y)) || (typeof nearHeartwood === 'function' && nearHeartwood(x, y))) return why('tree');
    if (typeof chasmDist === 'function' && chasmDist(x, y) < R + 8) return why('chasm');
    if ((typeof isWet === 'function' && isWet(x, y, R + WS * 4)) || (typeof GRAND !== 'undefined' && GRAND.wet && GRAND.wet(x, y, R + WS * 4))) return why('water');
    for (let a = 0; a < 12; a++) for (const f of [0, 0.5, 1]) { const px = x + Math.cos(a * 0.5236) * R * f, py = y + Math.sin(a * 0.5236) * R * f; if (typeof MosbyTalk !== 'undefined' && MosbyTalk.crackW(px, py) > 0) return why('crevice'); if (!Explore.clsAt(px, py) && !(W.player && Math.hypot(px - W.player.x, py - W.player.y) < R + WS * 2)) return why('ground'); }
    const g = ground(x, y, R); if (g.hi - g.lo > WS * 2.5) return why('slope');
    if (typeof Town !== 'undefined' && Town.hit && Town.hit(x, y, R + WS * 4)) return why('town');
    if (typeof FishSites !== 'undefined' && FishSites.hit(x, y, R + WS * 4)) return why('fishing site');
    for (const s of (Explore.ORE && Explore.ORE.spots) || []) if (Math.hypot(s.x - x, s.y - y) < (s.r || WS * 20) + R) return why('ore');
    if (typeof GRAND !== 'undefined' && GRAND.door && Math.hypot(GRAND.door.x - x, GRAND.door.y - y) < WS * 160) return why('tree');
    return { ok: true, elev: g.hi, lo: g.lo, R }; }
  const WHY = { flat: 'needs flat ground \u2014 too steep or ridged', mine: 'needs flat ground \u2014 this is mining ground', scorch: 'needs flat ground \u2014 volcanic, scorched earth', edge: 'too near the edge of things', tree: 'too close to the Lumen Tree', chasm: 'too near the drop', water: 'too wet for a house', crevice: 'cracked ground \u2014 it would split', ground: 'no ground to stand it on', slope: 'too steep for a house', house: 'too close to a neighbour', town: 'inside the town', ore: 'on an ore field', giant: 'right on the big fellow\u2019s walk' };
  // the trees, bushes and rocks standing on the new plot are cleared (the old plot keeps its bare clearing)
  function clearPlot(x, y, R) { const keep = (o) => Math.hypot(o.x - x, o.y - y) > R + 10 || o.type === 'home' || o.isPlayer; if (W.objs) { const drop = W.objs.filter((o) => !keep(o)); if (drop.length) { W.objs = W.objs.filter(keep); W.birchXT = null; if (W.buckets) for (const L of W.buckets.values()) for (let i = L.length - 1; i >= 0; i--) if (drop.includes(L[i])) L.splice(i, 1); } }
    if (W.birchXT && W.birchXT.list) W.birchXT.list = W.birchXT.list.filter(keep); }
  // the apron: a low packed-earth plinth under the footprint, its top at the house's sill line, its skirt down past the lowest ground
  function apron() { if (ST.apron) { ST.apron.parent && ST.apron.parent.remove(ST.apron); ST.apron.geometry.dispose(); ST.apron = null; } const P = W.player, HS = S.homeAt; if (!P || P.away || !HS || HS.elev == null) return null;
    const sol = playerSolid(); if (!sol) return null; const WS = WSf(), lo = HS.lo != null ? HS.lo : HS.elev, hgt = HS.elev - lo + WS * 0.8, sx = (sol.b[1] - sol.b[0]) * sol.w * 1.1, sz = (sol.b[3] - sol.b[2]) * sol.w * 1.1;
    const geo = new THREE.BoxGeometry(sx, hgt, sz), m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0x7c6446 })); const cx = (sol.b[0] + sol.b[1]) / 2 * sol.w, cz = (sol.b[2] + sol.b[3]) / 2 * sol.w;
    m.position.set(P.x + cx * sol.cs + cz * sol.sn, HS.elev - hgt / 2 + WS * 0.05, P.y - cx * sol.sn + cz * sol.cs); m.rotation.y = Math.atan2(sol.sn, sol.cs); m.name = 'homeApron'; m.receiveShadow = true; M3.scene.add(m); return (ST.apron = m); }
  function refreshAll() { if (typeof relocatePlayer === 'function') relocatePlayer(true); if (M3.refresh) M3.refresh(); if (typeof CityMap !== 'undefined' && CityMap.minimapBase) try { CityMap.minimapBase(); } catch (e) {} if (Explore.homeMoved) Explore.homeMoved(); apron(); }
  function fire(why, extra) { try { window.dispatchEvent(new CustomEvent('hd:homemove', { detail: Object.assign({ why }, extra || {}) })); } catch (e) {} }
  function trip() { return (typeof S !== 'undefined' && S && S.mosbyTrip) || null; }
  function nowMs() { return ST.now != null ? ST.now : Date.now(); }
  function etaSec(metres) {
    const C = typeof HOME_MOVE_CFG !== 'undefined' ? HOME_MOVE_CFG : { BASE_S: 0, SEC_PER_M: 3.6 / (1.7 * 1.15), MIN_S: 1, MAX_S: 24 * 3600 };
    const s = (C.BASE_S || 0) + Math.max(0, metres) * (C.SEC_PER_M != null ? C.SEC_PER_M : 3.6 / (1.7 * 1.15));
    const lo = C.MIN_S != null ? C.MIN_S : 0, hi = C.MAX_S != null ? C.MAX_S : 1e12;
    return Math.max(lo, Math.min(hi, s));
  }
  function pending() { const T = trip(); return !!(T && !T.done && T.home && T.t0 != null && T.eta != null); }
  function leftMs() { const T = trip(); if (!pending()) return 0; return Math.max(0, T.t0 + T.eta * 1000 - nowMs()); }
  function leftText() { const ms = leftMs(); return typeof fmtDur === 'function' ? fmtDur(ms) : (ms >= 60000 ? Math.floor(ms / 60000) + 'm ' + Math.floor((ms / 1000) % 60) + 's' : Math.max(1, Math.ceil(ms / 1000)) + 's'); }
  function blockMsg() { return 'Your home can\u2019t be entered yet \u2014 ' + leftText() + ' left'; }
  // Confirm: the house stays where it is; it just cannot be entered until the timer ends
  function depart() { fire('depart', { eta: trip() && trip().eta, t0: trip() && trip().t0 }); return true; }
  // arrival: the house itself is set down where it was picked; saved
  function arrive(T) { T = T || trip(); if (!T || !T.home || T.done) return false; T.done = true; T.at = Date.now(); const c = T.home; S.homeAt = { x: c.x, y: c.y, elev: c.elev, lo: c.lo, t: Date.now() }; delete S.homeDeleted; clearPlot(c.x, c.y, (c.R || footR()) + WSf() * 2); if (W.player) W.player.away = false; refreshAll(); if (typeof MosbyTalk !== 'undefined' && MosbyTalk.step === 'sent') MosbyTalk.close(); try { save(); } catch (e) {} fire('arrive', { home: S.homeAt }); return true; }
  function tick(t) { const n = t != null ? t : nowMs(); const T = trip(); if (!T || T.done || !T.home || T.t0 == null || T.eta == null) return false; if (n >= T.t0 + T.eta * 1000) return arrive(T); return false; }
  function blockEnter() { tick(); if (!pending()) return false; const text = blockMsg(); if (typeof toast === 'function') toast(text); ST.lastBlock = { at: Date.now(), text, left: leftMs() }; fire('block', ST.lastBlock); return true; }
  /* on load: finish a move whose wait already ended (real time, including while away), then put the apron back under a moved house once the models are in */
  { let aproned = false; setInterval(() => { tick(); if (aproned) return; if (typeof M3 === 'undefined' || M3.models !== 'ready' || !M3.scene) return; if (typeof S !== 'undefined' && S && S.homeAt) apron(); aproned = true; }, 1000); }
  return { check, WHY, footR, loopD, depart, arrive, apron, clearPlot, refreshAll, etaSec, pending, leftMs, leftText, blockMsg, blockEnter, tick, fire, trip,
    get apronMesh() { return ST.apron; }, get lastBlock() { return ST.lastBlock; },
    get tNow() { return ST.now; }, set tNow(v) { ST.now = v; } };
})();

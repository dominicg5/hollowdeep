/* ---------- THREADS + BRAIDS: the owned items and what is equipped in each Lumen Circle tether slot (Dominic via Art, 3 Dec 2026, thread_equip_v1).
   Numbers / names / colours: THREADS_CFG (src/threads/data.js). The 3D strands: ThreadStrands (src/threads/strands.js). The menu: src/idle_menu.js.
   Public API (window.ThreadKit):
     item(id) items(cat) cats()                        the item table (a Braid has kind 'braid' and three cats)
     owned(id) add(id, n) inv()                        the bag (count NOT counting what is equipped)
     sockets(slotId) -> [{ i, open, need, item }]      ring slots: 1 socket while the slot is open; centre: up to 3 (CENTRE_SOCKETS Combat levels)
     equip(slotId, i, itemId) unequip(slotId, i)       equip takes one from the bag (a swap puts the old one back); false if the socket is shut / none owned
     equipped(slotId) filled()                         filled() = [{ slot, i, item }] for every open, filled socket
     text()                                            one-line summary (tests / debug)
   Fires 'hd:threads' on window ({ detail: { slot, i, item } }). State: S.threadKit = { v, inv: { id: n }, eq: { slotId: [id|null, ...] } }.
   PLACEHOLDER: nothing drops Threads yet and no effect is applied; dev.grant() fills the bag for tests / screenshots. ---------- */
const ThreadKit = (() => {
  const C = THREADS_CFG, hexN = (h) => parseInt(String(h).slice(1), 16), has = () => typeof S !== 'undefined' && !!S, ITEMS = {}, ORDER = [];
  for (const [id, cat, name, eff] of C.THREADS) { const K = C.CATS[cat]; ITEMS[id] = { id, kind: 'thread', cat, cats: [cat], short: name, name: C.TEXT.of.replace('{name}', name), effect: eff, icon: C.ICON.replace('{id}', K.icon), col: K.col, strands: [hexN(K.col)], glows: [hexN(K.glow)] }; ORDER.push(id); }
  for (const [id, name, parts, icon] of C.BRAIDS) { const cats = parts.map((p) => ITEMS[p].cat); ITEMS[id] = { id, kind: 'braid', cat: cats[0], cats, parts, short: name, name, effect: parts.map((p) => ITEMS[p].short.replace(/^the /, '').replace(/^./, (c) => c.toUpperCase())).join(', '), icon: C.ICON.replace('{id}', icon), col: C.CATS[cats[0]].col, strands: cats.map((c) => hexN(C.CATS[c].col)), glows: cats.map((c) => hexN(C.CATS[c].glow)) }; ORDER.push(id); }
  function st() { const d = { v: C.V, inv: {}, eq: {} }; if (!has()) return d; const o = S.threadKit; if (!o || typeof o !== 'object') return (S.threadKit = d); if (!o.inv || typeof o.inv !== 'object') o.inv = {}; if (!o.eq || typeof o.eq !== 'object') o.eq = {}; return o; }
  const save_ = () => { if (typeof save === 'function') save(); };
  const fire = (detail) => { try { window.dispatchEvent(new CustomEvent('hd:threads', { detail })); } catch (e) {} };
  const lvl = () => (typeof Combat !== 'undefined' && Combat.level ? Combat.level() : 1);
  const item = (id) => ITEMS[id] || null;
  const items = (cat) => ORDER.map((id) => ITEMS[id]).filter((q) => !cat || cat === 'all' || q.cats.indexOf(cat) >= 0);
  const owned = (id) => Math.max(0, Math.floor(st().inv[id] || 0));
  function add(id, n) { n = Math.floor(n == null ? 1 : +n || 0); if (!ITEMS[id] || !n || !has()) return 0; const I = st().inv; I[id] = Math.max(0, (I[id] || 0) + n); if (!I[id]) delete I[id]; save_(); fire({ bag: id, n }); return n; }
  function inv() { const o = {}, I = st().inv; for (const k in I) if (ITEMS[k] && I[k] > 0) o[k] = I[k]; return o; }
  // is the slot itself open? (the Lumen Circle cap + the Combat-level gate on ring slots, src/idle_combat.js IDLE_SLOTS)
  function slotOpen(id) { if (id === 'c') return true; const L = typeof LumenCircle !== 'undefined' ? LumenCircle : null; if (L && (!L.slot(id) || L.isLocked(id))) return false; if (typeof IdleSlots !== 'undefined' && !IdleSlots.open(id)) return false; return !!L; }
  const count = (id) => (id === 'c' ? C.CENTRE_SOCKETS.length : C.RING_SOCKETS);
  const need = (id, i) => (id === 'c' ? C.CENTRE_SOCKETS[i] : 0);
  function sockets(id) { const n = count(id), E = st().eq[id] || [], so = slotOpen(id), L = lvl(), o = []; for (let i = 0; i < n; i++) { const nd = need(id, i); let open = so && L >= nd; if (typeof IdleSlots !== 'undefined' && IdleSlots.slotState) { const q = IdleSlots.slotState('thread', id, i); if (q) open = q.open; } o.push({ i, open, need: nd, item: open && E[i] ? item(E[i]) : null, held: E[i] || null }); } return o; }
  function equip(id, i, itemId) { const s = sockets(id)[i]; if (!s || !s.open || !ITEMS[itemId] || owned(itemId) < 1) return false; const T = st(), E = T.eq[id] = T.eq[id] || []; const old = E[i];
    if (old === itemId) return true; T.inv[itemId] = owned(itemId) - 1; if (!T.inv[itemId]) delete T.inv[itemId]; if (old && ITEMS[old]) T.inv[old] = owned(old) + 1; E[i] = itemId; save_(); fire({ slot: id, i, item: itemId, old: old || null }); return true; }
  function unequip(id, i) { const T = st(), E = T.eq[id]; if (!E || !E[i]) return false; const old = E[i]; E[i] = null; if (ITEMS[old]) T.inv[old] = owned(old) + 1; if (!E.some(Boolean)) delete T.eq[id]; save_(); fire({ slot: id, i, item: null, old }); return true; }
  const equipped = (id) => sockets(id).map((s) => (s.item ? s.item.id : null));
  function filled() { const o = [], E = st().eq; for (const id in E) sockets(id).forEach((s) => { if (s.item) o.push({ slot: id, i: s.i, item: s.item }); }); return o; }
  function text() { const f = filled(); return `Threads: ${Object.keys(inv()).length} kinds in the bag, ${f.length} equipped` + (f.length ? ' (' + f.map((q) => q.slot + q.i + ':' + q.item.id).join(' ') + ')' : ''); }
  const dev = { grant(n) { n = n || 3; for (const id of ORDER) add(id, ITEMS[id].kind === 'braid' ? 1 : n); return inv(); }, clear() { if (has()) S.threadKit = { v: C.V, inv: {}, eq: {} }; fire({}); } };
  return { CFG: C, item, items, cats: () => C.CATS, owned, add, inv, sockets, equip, unequip, equipped, filled, slotOpen, text, dev };
})();

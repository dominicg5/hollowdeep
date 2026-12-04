/* ---------- Tether ports (Dominic 4 Dec: "There is a port for tethers that is covered and that's the same look I want for all of the locked tethers.
   Also stop all idle drills if I do not have the unlocked port for it."). The Lumen Circle's floor ports were only covered (the brass cap) on one slot, se;
   the other locked ones got a dim + lock rune. Now ONE state function, TetherPorts.state(id), decides each port's look and the room draws exactly that:
   a locked port wears the brass cap, an unlocked port is bare. The same state gates work: a drill can't be linked or run on a capped port, and one already
   on a capped port (an old save, a lowered level, the owner flag cleared) is stopped on load / the next sync: unlinked and paused, nothing taken from the
   drill, its ore or the backpack. Idle tasks (IDLE_CFG.SLOT, the centre) take the same check. The lock itself is IdleSlots.slotState (src/idle_combat.js),
   plus the room's own se cap flag (LumenCircle.isLocked). Every number is in TETHER_PORTS. ---------- */
const TETHER_PORTS = {
  // the cap on a locked port, built once per slot in char3d.makeLumenRoom (metres, relative to the port's ring radius r)
  CAP: { rimTop: 0.03, rimBot: 0.01, h: 0.06, y: 0.05, domeK: 0.55, domeY: 0.08, domeSquash: 0.45, slit: [0.03, 0.012, 0.07], slitY: 0.112 },
  STOP: { pauseDrill: true,  // a drill taken off a locked port is also paused (the Idle Menu's own Pause: d.off), so it really stops; Resume is the player's call
    toast: { one: '🔒 A drill stopped: its port is locked', many: '🔒 {n} drills stopped: their ports are locked' } },
};
const TetherPorts = (() => {
  const T = TETHER_PORTS, has = () => typeof S !== 'undefined' && !!S;
  const lockedBy = (id) => { const g = typeof IdleSlots !== 'undefined' && IdleSlots.slotState ? IdleSlots.slotState(id) : null; return !!(g && g.locked); };
  const roomCap = (id) => typeof LumenCircle !== 'undefined' && LumenCircle.isLocked ? !!LumenCircle.isLocked(id) : false; // the se cap flag (S.lumenCircle.open)
  // the one decision: { id, capped, open, need, label }
  function state(id) { const g = typeof IdleSlots !== 'undefined' && IdleSlots.slotState ? IdleSlots.slotState(id) : null, capped = lockedBy(id) || roomCap(id);
    return { id, capped, open: !capped, need: g ? g.need : null, label: g ? g.label : '' }; }
  const capped = (id) => state(id).capped;
  // can a drill / idle task start or keep running on this port
  const canRun = (id) => !capped(id);
  // stop whatever is running on a capped port; returns the number of drills stopped
  function stopLocked() { if (!has() || typeof LumenCircle === 'undefined' || !S.lumenCircle) return 0; let n = 0; if (typeof IdleSlots !== 'undefined' && IdleSlots.sync) IdleSlots.sync(); /* the se cap flag follows its level first */
    for (const s of LumenCircle.slots()) { if (!capped(s.id)) continue;
      const task = String(s.task || '');
      if (task.indexOf(LUMEN_CIRCLE_CFG.LINK.PREFIX) === 0) { const did = task.slice(LUMEN_CIRCLE_CFG.LINK.PREFIX.length), d = S.drills && S.drills.list ? S.drills.list.find((q) => q.id === did) : null;
        LumenCircle.unlink(s.id); if (d) { if (T.STOP.pauseDrill) { d.off = true; d.on = false; } n++; } }
      else if (task.indexOf('idle:') === 0) { if (typeof IdleCombat !== 'undefined' && IdleCombat.main() && s.id === (typeof IDLE_CFG !== 'undefined' ? IDLE_CFG.SLOT : 'c')) IdleCombat.stop('port'); else LumenCircle.unlink(s.id); }
      else if (s.active) LumenCircle.setActive(s.id, false); }
    if (n) { if (typeof save === 'function') try { save(); } catch (e) {} if (typeof toast === 'function') toast(n === 1 ? T.STOP.toast.one : T.STOP.toast.many.replace('{n}', n)); }
    return n; }
  // (Dominic 4 Dec) the one list of idle tasks going right now, for the Idle Menu button's number: her own idle task (combat / mining, not paused) on her port,
  // plus every drill linked to an open port that is running (d.on and not paused). Capped ports never count. Read live each time, nothing is cached.
  function running() { const out = []; if (!has() || typeof LumenCircle === 'undefined') return out;
    const slot = typeof IDLE_CFG !== 'undefined' ? IDLE_CFG.SLOT : 'c', m = typeof IdleCombat !== 'undefined' && IdleCombat.main ? IdleCombat.main() : null;
    if (m && m.state !== 'paused' && canRun(slot)) out.push({ slot, kind: 'idle', id: m.mode || 'combat' });
    const L = S.drills && S.drills.list ? S.drills.list : [];
    for (const sl of LumenCircle.slots()) { if (capped(sl.id)) continue; const did = LumenCircle.linkOf(sl.id), d = did ? L.find((q) => q.id === did) : null; if (d && d.on && !d.off) out.push({ slot: sl.id, kind: 'drill', id: d.id }); }
    return out; }
  return { CFG: T, state, capped, canRun, stopLocked, running };
})();

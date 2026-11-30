/* ---------- The Lumen Circle room (Dominic via Art, 30 Nov 2026): a room further in the back of the Skill Tree room ----------
   Reached through the same open timber arch and short stone barrel-vault walkway as the house -> Skill Tree room, lined up on the same axis
   (house walkway -> past the tree -> this walkway: one straight path). Built in src/char3d.js (makeLumenRoom) from the numbers here.
   The floor circle: 1 centre slot + 8 outer slots (a compass: n = the far wall, s = the entry side, e = her right as she walks in).
   One outer slot, se (front right as she walks in), carries the locked brass cap.
   NEXT FEATURE (not built yet, no visible effect here): an active slot will show a small glowing circle of symbols hovering above it, and also above
   that slot's task out in the world (like the drill). The slot data and API below are the prep for it:
     LumenCircle.slots()            -> every slot { id, ring, angle, local, locked, active, task }
     LumenCircle.slot(id)           -> one slot (or null)
     LumenCircle.setActive(id, on)  -> false while locked; fires 'hd:lumencircle' on window
     LumenCircle.setTask(id, taskId)-> assign the task the slot drives (null clears)
     LumenCircle.unlock(id) / lock(id)
     LumenCircle.setTaskAnchor(taskId, fn) -> fn() returns the task's hover point in the world ({x,y,z}, the map's frame) or null
     LumenCircle.hoverAnchors()     -> [{ id, task, slot: {x,y,z} (home-scene point over the slot), world: {x,y,z}|null }] for the active slots
   State: S.lumenCircle = { v, open: { id: true }, active: { id: true }, task: { id: taskId } } (only what differs from the defaults). ---------- */
const LUMEN_CIRCLE_CFG = {
  V: 1,
  // the room (metres, the Ledge home frame); the walkway's centre line, width and arch height are the Skill Tree walkway's own (SKR.AX / AW / AH)
  ROOM: { W: 7.6, D: 7.6, RH: 4.2, CL: 0.96, WALL: 0.14 }, // inner width (x), inner depth (z), height, corridor length (as the house -> Skill Tree one), wall thickness
  // the floor circle, centred on the walkway's line; CZ = how far in from the entry wall its centre is (the room's middle)
  CIRCLE: { R: 2.55, CZ: 3.8, ring: 1.78, slotR: 0.23, centreR: 0.3, starR: 1.15, teal0: 1.42, teal1: 2.2 },
  // the slots: c = centre, the rest at compass angles (deg, 0 = n = the far wall, clockwise seen from above: e = +x = her right walking in)
  SLOTS: [
    { id: 'c', ring: 'centre', deg: null },
    { id: 'n', ring: 'outer', deg: 0 }, { id: 'ne', ring: 'outer', deg: 45 }, { id: 'e', ring: 'outer', deg: 90 }, { id: 'se', ring: 'outer', deg: 135, locked: true },
    { id: 's', ring: 'outer', deg: 180 }, { id: 'sw', ring: 'outer', deg: 225 }, { id: 'w', ring: 'outer', deg: 270 }, { id: 'nw', ring: 'outer', deg: 315 }],
  HOVER_Y: 1.15, // the future hover effect's anchor: this high over the slot's floor socket (m)
};
const LumenCircle = (() => {
  const C = LUMEN_CIRCLE_CFG, has = () => typeof S !== 'undefined' && !!S, BY = Object.fromEntries(C.SLOTS.map((s) => [s.id, s])), taskAt = {};
  let origin = null; // the circle's centre in the home scene, set by CharView when the room is built ({x, y, z})
  function st() { const d = { v: C.V, open: {}, active: {}, task: {} }; if (!has()) return d; const o = S.lumenCircle; if (!o || typeof o !== 'object') S.lumenCircle = d; else for (const k of ['open', 'active', 'task']) if (!o[k] || typeof o[k] !== 'object') o[k] = {}; return S.lumenCircle; }
  // slot centre relative to the circle's centre (x right, z toward the entry)
  function local(s) { if (s.deg == null) return { x: 0, z: 0 }; const a = s.deg * Math.PI / 180; return { x: +(Math.sin(a) * C.CIRCLE.ring).toFixed(4), z: +(-Math.cos(a) * C.CIRCLE.ring).toFixed(4) }; }
  function locked(id) { const s = BY[id]; return !!(s && s.locked && !st().open[id]); }
  function view(s) { const T = st(), L = local(s); return { id: s.id, ring: s.ring, angle: s.deg, local: L, r: s.ring === 'centre' ? C.CIRCLE.centreR : C.CIRCLE.slotR, locked: locked(s.id), active: !!T.active[s.id] && !locked(s.id), task: T.task[s.id] || null }; }
  function fire(id) { try { window.dispatchEvent(new CustomEvent('hd:lumencircle', { detail: { id, slot: BY[id] ? view(BY[id]) : null } })); } catch (e) {} }
  const saveSoon = () => { if (typeof save === 'function') save(); };
  function slot(id) { return BY[id] ? view(BY[id]) : null; }
  function slots() { return C.SLOTS.map(view); }
  function setActive(id, on) { if (!BY[id] || (on && locked(id))) return false; const T = st(); if (on) T.active[id] = true; else delete T.active[id]; saveSoon(); fire(id); return true; }
  function setTask(id, taskId) { if (!BY[id]) return false; const T = st(); if (taskId == null) delete T.task[id]; else T.task[id] = String(taskId); saveSoon(); fire(id); return true; }
  function unlock(id) { if (!BY[id] || !BY[id].locked) return false; st().open[id] = true; saveSoon(); fire(id); return true; }
  function lock(id) { if (!BY[id] || !BY[id].locked) return false; const T = st(); delete T.open[id]; delete T.active[id]; saveSoon(); fire(id); return true; }
  function setTaskAnchor(taskId, fn) { if (fn == null) delete taskAt[taskId]; else taskAt[taskId] = fn; }
  function slotAnchor(id) { const s = BY[id]; if (!s || !origin) return null; const L = local(s); return { x: origin.x + L.x, y: origin.y + C.HOVER_Y, z: origin.z + L.z }; }
  function taskAnchor(taskId) { const f = taskAt[taskId]; if (!f) return null; try { const p = f(); return p ? { x: p.x, y: p.y, z: p.z } : null; } catch (e) { return null; } }
  function hoverAnchors() { return slots().filter((s) => s.active).map((s) => ({ id: s.id, task: s.task, slot: slotAnchor(s.id), world: s.task ? taskAnchor(s.task) : null })); }
  function place(p) { origin = p ? { x: p.x, y: p.y || 0, z: p.z } : null; }
  return { CFG: C, slot, slots, setActive, setTask, unlock, lock, isLocked: locked, setTaskAnchor, slotAnchor, taskAnchor, hoverAnchors, place, get origin() { return origin ? Object.assign({}, origin) : null; } };
})();

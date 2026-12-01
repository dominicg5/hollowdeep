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
  HOVER_Y: 1.15, // the hover circle's anchor: this high over the slot's floor socket (m)
  // (Dominic, 30 Nov 2026) activated slots: a slot is linked to a drill out in the field through that drill's Ledge Tether (the test run); task id = 'drill:<drill id>'
  LINK: { PREFIX: 'drill:', SYNC_MS: 250, ANY_DRILL: true }, // ANY_DRILL (v7): with no field tethers, any deployed field drill can be linked // how often links are re-checked (a drill picked up or its tether unplugged clears its link)
  NAMES: { c: 'Centre', n: 'North', ne: 'North-east', e: 'East', se: 'South-east', s: 'South', sw: 'South-west', w: 'West', nw: 'North-west' },
  // the levitating symbol circle (PLACEHOLDER for Art: a procedural canvas ring - rims, tick marks, 8 simple glyphs - with an additive glow sprite)
  SIGIL: { r: 0.36, spin: 0.35, bob: 0.05, bobHz: 0.45, opacity: 0.9, col: 0x9ff7ea, glow: 'rgba(120,240,220,0.5)', glowK: 2.4, glyphs: 8, ticks: 36, tex: 256,
    mapR: 0.9, mapY: 3.0 }, // r / bob in metres in the room; out in the world the circle is mapR m across-radius and hovers mapY m over the drill's foot (x Explore.WS map units per metre)
  EFFECT: { drillOreMul: 1 }, // placeholder, OFF (1 = no change): a linked drill's ore/h multiplier, for when Dominic decides what an active link does
  TEXT: { title: 'Lumen Circle', intro: 'Link this slot to a drill out in the field. While linked the slot is active.', none: 'No drills are out in the field yet. Deploy a drill on an ore cluster first.',
    locked: '🔒 This slot is capped: it can\'t be linked yet', link: 'Link', move: 'Move here', unlink: 'Unlink', linked: 'Linked to', close: 'Close', elsewhere: 'linked to the {slot} slot' },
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
  // ---- activated slots: linked to a field drill through its Ledge Tether ----
  const drillOf = (task) => { if (!task || task.indexOf(C.LINK.PREFIX) !== 0 || !has() || !S.drills || !S.drills.list) return null; const id = task.slice(C.LINK.PREFIX.length); return S.drills.list.find((d) => d.id === id) || null; };
  const tethered = (d) => !!(d && !d.camp && (d.port || (C.LINK.ANY_DRILL && !(typeof DRILL_CFG !== 'undefined' && DRILL_CFG.FIELD_TETHERS)))); // a field drill strung to the Ledge door (v7: field tethers are gone, so any field drill)
  function linkable() { return has() && S.drills && S.drills.list ? S.drills.list.filter(tethered) : []; }
  function drillWorld(id) { const d = has() && S.drills && S.drills.list ? S.drills.list.find((q) => q.id === id) : null; if (!d || typeof M3 === 'undefined') return null; const WS = typeof Explore !== 'undefined' ? Explore.WS : 6.35;
    const m = typeof Explore !== 'undefined' && Explore.DRILL && Explore.DRILL.meshes ? Explore.DRILL.meshes.get(id) : null; let x, y, z;
    if (m && typeof THREE !== 'undefined') { const p = m.getWorldPosition(new THREE.Vector3()); x = p.x; y = p.y; z = p.z; } else if (d.sx != null && M3.meshH) { x = d.sx; z = d.sy; y = M3.meshH(x, z); } else return null;
    return { x, y: y + C.SIGIL.mapY * WS, z }; }
  function anchorFor(task) { const d = drillOf(task); if (d && !taskAt[task]) setTaskAnchor(task, () => drillWorld(d.id)); }
  // link a slot to a drill (activates it); the drill leaves any other slot it was on
  function link(id, drillId) { if (!BY[id] || locked(id)) return false; const task = C.LINK.PREFIX + drillId, d = drillOf(task); if (!tethered(d)) return false; const T = st();
    for (const k in T.task) if (k !== id && T.task[k] === task) { delete T.task[k]; delete T.active[k]; fire(k); }
    anchorFor(task); setTask(id, task); setActive(id, true); return true; }
  function unlink(id) { if (!BY[id]) return false; setActive(id, false); setTask(id, null); return true; }
  function linkOf(id) { const T = st(), d = drillOf(T.task[id]); return d ? d.id : null; }
  // a link whose drill is gone (picked up) or no longer on its tether clears itself, and its circles hide
  let lastSync = -1e9;
  function sync(force) { const now = typeof performance !== 'undefined' ? performance.now() : Date.now(); if (!force && now - lastSync < C.LINK.SYNC_MS) return; lastSync = now; if (!has() || !S.lumenCircle || !S.drills || !S.drills.list) return;
    const T = st(); for (const id in T.task) { const task = T.task[id]; if (task.indexOf(C.LINK.PREFIX) !== 0) continue; const d = drillOf(task); if (!tethered(d)) { unlink(id); setTaskAnchor(task, null); } else { anchorFor(task); if (!T.active[id] && !locked(id)) setActive(id, true); } } }
  function drillMul(d) { if (!d || C.EFFECT.drillOreMul === 1 || !has() || !S.lumenCircle) return 1; const T = st(), task = C.LINK.PREFIX + d.id; for (const id in T.task) if (T.task[id] === task && T.active[id]) return C.EFFECT.drillOreMul; return 1; }
  // ---- the picker (tap a slot in the room): the tethered field drills, Link / Move here / Unlink ----
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function drillLine(d) { let st2 = d.on ? 'Running' : 'Idle'; try { if (typeof Explore !== 'undefined' && Explore.drillFlow) { const f = Explore.drillFlow(d); if (d.on) st2 += ' \u00b7 ' + (Math.round(f.oreH * 10) / 10).toFixed(1) + ' ore/h'; } } catch (e) {} return st2; }
  function openPicker(id) { if (!BY[id]) return false; if (locked(id)) { if (typeof toast === 'function') toast(C.TEXT.locked); return false; } if (typeof openModal !== 'function') return false; sync(true);
    const X = C.TEXT, T = st(), cur = linkOf(id), L = linkable(), slotOf = (did) => Object.keys(T.task).find((k) => T.task[k] === C.LINK.PREFIX + did);
    const rows = L.map((d) => { const on = d.id === cur, other = !on && slotOf(d.id), btn = on ? `<button class="btn ghost sm" data-lc="unlink">${X.unlink}</button>` : `<button class="btn sm" data-lc="link" data-id="${esc(d.id)}">${other ? X.move : X.link}</button>`;
      return `<div class="switch" data-lc-row="${esc(d.id)}"><div><b>${esc(d.name || d.id)}</b><div class="dim">${esc(drillLine(d))}${other ? ' \u00b7 ' + esc(X.elsewhere.replace('{slot}', C.NAMES[other] || other)) : ''}${on ? ' \u00b7 ' + esc(X.linked) + ' this slot' : ''}</div></div>${btn}</div>`; }).join('');
    openModal(`<h2>\u2726 ${esc(X.title)} \u00b7 ${esc(C.NAMES[id] || id)}</h2><div class="small">${esc(X.intro)}</div><div data-lc-list>${rows || `<p class="dim">${esc(X.none)}</p>`}</div><div class="wrapgap" style="margin-top:10px"><button class="btn ghost" data-act="close">${esc(X.close)}</button></div>`, 'lumen');
    const root = document.getElementById('modalBody'); if (root) root.onclick = (e) => { const b = e.target.closest('[data-lc]'); if (!b) return; e.stopPropagation(); if (b.dataset.lc === 'link') link(id, b.dataset.id); else if (b.dataset.lc === 'unlink') unlink(id); openPicker(id); };
    PK.id = id; return true; }
  const PK = { id: null };
  // ---- the levitating symbol circles: one over each active slot in the room, one over its linked drill out in the world ----
  const SG = { room: {}, map: {}, roomPar: null, tex: null, glowTex: null, mapT: 0 };
  function sigilTex() { if (SG.tex) return SG.tex; const n = C.SIGIL.tex, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), h = n / 2, R = h * 0.96; x.translate(h, h); x.strokeStyle = '#ffffff'; x.fillStyle = '#ffffff'; x.lineCap = 'round';
    const ring = (r, w) => { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, Math.PI * 2); x.stroke(); }; ring(R, n * 0.018); ring(R * 0.8, n * 0.01); ring(R * 0.5, n * 0.012); ring(R * 0.18, n * 0.01);
    for (let i = 0; i < C.SIGIL.ticks; i++) { const a = i / C.SIGIL.ticks * Math.PI * 2, l = i % 3 ? 0.06 : 0.12; x.lineWidth = n * 0.008; x.beginPath(); x.moveTo(Math.cos(a) * R * 0.8, Math.sin(a) * R * 0.8); x.lineTo(Math.cos(a) * R * (0.8 + l), Math.sin(a) * R * (0.8 + l)); x.stroke(); }
    for (let i = 0; i < C.SIGIL.glyphs; i++) { const a = (i + 0.5) / C.SIGIL.glyphs * Math.PI * 2, rr = R * 0.65, s = n * 0.04; x.save(); x.translate(Math.cos(a) * rr, Math.sin(a) * rr); x.rotate(a + Math.PI / 2); x.lineWidth = n * 0.009; x.beginPath();
      switch (i % 4) { case 0: x.moveTo(0, -s); x.lineTo(s * 0.87, s * 0.5); x.lineTo(-s * 0.87, s * 0.5); x.closePath(); break; case 1: x.arc(0, 0, s * 0.8, 0, Math.PI * 2); x.moveTo(s * 0.2, 0); x.arc(0, 0, s * 0.2, 0, Math.PI * 2); break;
        case 2: x.moveTo(0, -s); x.lineTo(s * 0.7, 0); x.lineTo(0, s); x.lineTo(-s * 0.7, 0); x.closePath(); x.moveTo(-s * 0.7, 0); x.lineTo(s * 0.7, 0); break; default: x.moveTo(-s * 0.8, -s * 0.8); x.lineTo(s * 0.8, s * 0.8); x.moveTo(s * 0.8, -s * 0.8); x.lineTo(-s * 0.8, s * 0.8); x.moveTo(0, -s); x.lineTo(0, s); }
      x.stroke(); x.restore(); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; x.lineWidth = n * 0.008; x.beginPath(); x.moveTo(Math.cos(a) * R * 0.2, Math.sin(a) * R * 0.2); x.lineTo(Math.cos(a) * R * 0.48, Math.sin(a) * R * 0.48); x.stroke(); }
    SG.tex = new THREE.CanvasTexture(c); return SG.tex; }
  function glowTex() { if (SG.glowTex) return SG.glowTex; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, C.SIGIL.glow); g.addColorStop(1, 'rgba(120,240,220,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); SG.glowTex = new THREE.CanvasTexture(c); return SG.glowTex; }
  function makeSigil(r, unit, name) { const g = new THREE.Group(); g.name = name; const P = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: sigilTex(), color: C.SIGIL.col, transparent: true, opacity: C.SIGIL.opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    P.rotation.x = -Math.PI / 2; P.renderOrder = 5; P.raycast = () => {}; g.add(P); const G = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8, fog: false })); G.scale.setScalar(r * C.SIGIL.glowK); G.renderOrder = 4; G.raycast = () => {}; g.add(G);
    g.userData = { plane: P, glow: G, unit }; g.visible = false; return g; }
  function place3(g, p, t, ph) { const u = g.userData.unit, S2 = C.SIGIL; g.position.set(p.x, p.y + Math.sin(t * S2.bobHz * Math.PI * 2 + ph) * S2.bob * u, p.z); g.rotation.y = (t * S2.spin + ph) % (Math.PI * 2); g.userData.glow.material.opacity = 0.65 + 0.2 * Math.sin(t * 1.7 + ph); g.userData.at = p; g.visible = true; }
  function mountRoom(par) { SG.roomPar = par; for (const k in SG.room) { const g = SG.room[k]; if (g.parent) g.parent.remove(g); } SG.room = {}; }
  // in the room (CharView's Ledge scene, called from its Skill Tree room tick while the Lumen room is shown)
  function tickRoom(t) { sync(); if (!SG.roomPar) return; const T = st(); C.SLOTS.forEach((s, i) => { const on = !!T.active[s.id] && !locked(s.id) && !!drillOf(T.task[s.id]); let g = SG.room[s.id];
    if (!on) { if (g) g.visible = false; return; } if (!g) { g = SG.room[s.id] = makeSigil(C.SIGIL.r, 1, 'lumenSigil:' + s.id); SG.roomPar.add(g); } const a = slotAnchor(s.id); if (a) place3(g, a, t, i * 0.7); else g.visible = false; }); }
  // out in the world (the map scene, from Explore's tick): over each linked drill
  function tickMap(dt) { sync(); if (typeof M3 === 'undefined' || !M3.scene) return; SG.mapT += dt || 0; const T = st(), WS = typeof Explore !== 'undefined' ? Explore.WS : 6.35, live = {};
    C.SLOTS.forEach((s, i) => { const task = T.task[s.id]; if (!T.active[s.id] || locked(s.id) || !drillOf(task)) return; const p = taskAnchor(task); if (!p) return; live[s.id] = 1; let g = SG.map[s.id];
      if (!g) { g = SG.map[s.id] = makeSigil(C.SIGIL.mapR * WS, WS, 'lumenSigilMap:' + s.id); M3.scene.add(g); } else if (g.parent !== M3.scene) M3.scene.add(g); place3(g, p, SG.mapT, i * 0.7); g.userData.task = task; });
    for (const k in SG.map) if (!live[k]) SG.map[k].visible = false; }
  window.addEventListener('hd:lumencircle', () => { const T = st(); for (const k in SG.room) if (!T.active[k]) SG.room[k].visible = false; for (const k in SG.map) if (!T.active[k]) SG.map[k].visible = false; });
  function sigils() { const o = { room: {}, map: {} }; for (const w of ['room', 'map']) for (const k in SG[w]) { const g = SG[w][k]; o[w][k] = { visible: g.visible, inScene: !!g.parent, pos: g.position.toArray().map((v) => +v.toFixed(3)), at: g.userData.at || null, task: g.userData.task || null }; } return o; }
  function place(p) { origin = p ? { x: p.x, y: p.y || 0, z: p.z } : null; }
  return { CFG: C, link, unlink, linkOf, linkable, sync, drillMul, drillWorld, openPicker, mountRoom, tickRoom, tickMap, sigils, slot, slots, setActive, setTask, unlock, lock, isLocked: locked, setTaskAnchor, slotAnchor, taskAnchor, hoverAnchors, place, get origin() { return origin ? Object.assign({}, origin) : null; } };
})();

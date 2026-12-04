/* ---------- The Lumen Circle room (Dominic via Art, 30 Nov 2026): a room further in the back of the Skill Tree room ----------
   Reached through the same open timber arch and short stone barrel-vault walkway as the house -> Skill Tree room, lined up on the same axis
   (house walkway -> past the tree -> this walkway: one straight path). Built in src/char3d.js (makeLumenRoom) from the numbers here.
   The floor circle: 1 centre slot + 8 outer slots (a compass: n = the far wall, s = the entry side, e = her right as she walks in).
   One outer slot, se (front right as she walks in), carries the locked brass cap.
   An active linked slot shows a small glowing circle of symbols hovering above it in the Lumen Circle room. There is no second circle out in the
   world above the linked drill (t857u / t858u). The slot data and API below remain:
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
  // doorway collision / nav (metres, t953u). The visual timber arch stays the Skill Tree walkway's (SKR.AW x SKR.AH); these numbers only govern where she may stand and how the path is threaded through the opening.
  // CLEAR: inb half-width = AW/2 - CLEAR (her body radius 0.2 plus a little). MOUTH: how far the corridor inb extends into each room (was 0.5; widened so the neck overlaps the room floor, not a 5 cm pinch).
  // FUNNEL / FUNNEL_Z: extra half-width that tapers over this many metres into each room, chamfering the sharp jamb. PORCH: a centre-line waypoint this far into each room, so the follow carrot stays on the opening.
  DOOR: { CLEAR: 0.22, MOUTH: 0.8, FUNNEL: 0.85, FUNNEL_Z: 0.8, PORCH: 0.7 },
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
    mapR: 0.9, mapY: 3.0 },
  // (Dominic, 30 Nov 2026) an active slot's port hole lights up (PLACEHOLDER look for Art): a teal glow in the bore with a soft pulse, the rim ring brightened; fades with link / unlink
  PORT_GLOW: { col: 0x5fe8f0, rimCol: 0x9ff6f8, bore: 0.9, boreMin: 0.55, rim: 0.75, rimMin: 0.5, pulseHz: 0.55, fadeS: 0.45, rimIn: 0.035, rimOut: 0.05, y: 0.038, rimY: 0.074 },
  // ... and discrete motes of light rise from the port to its levitating circle (one pooled THREE.Points for every slot: no per-frame allocation)
  STREAM: { col: 0x5fe8f0, n: 4, speed: 0.42, size: 0.075, sway: 0.045, twist: 0.75, fadeIn: 0.15, fadeOut: 0.22, y0: 0.05, below: 0.04, tex: 32 }, // n motes per stream, speed m/s, size m, sway radius m, twist turns per rise, fade fractions of the rise, start height, stop this far under the circle
 // r / bob in metres in the room; out in the world the circle is mapR m across-radius and hovers mapY m over the drill's foot (x Explore.WS map units per metre)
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
  const gated = (id) => typeof IdleSlots !== 'undefined' && !IdleSlots.open(id); // (Dominic 2 Dec) ring slots open with Combat level (src/idle_combat.js IDLE_SLOTS)
  function link(id, drillId) { if (typeof IdleSlots !== 'undefined') IdleSlots.sync(); /* (the se cap comes off at its Combat level) */ if (!BY[id] || locked(id) || gated(id)) return false; const task = C.LINK.PREFIX + drillId, d = drillOf(task); if (!tethered(d)) return false; const T = st();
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
  function openPicker(id) { if (!BY[id]) return false; if (typeof IdleSlots !== 'undefined') IdleSlots.sync(); if (locked(id)) { if (typeof toast === 'function') toast(C.TEXT.locked); return false; } if (gated(id)) { if (typeof toast === 'function') toast('🔒 ' + IdleSlots.label(id)); return false; } if (typeof openModal !== 'function') return false; sync(true);
    const X = C.TEXT, T = st(), cur = linkOf(id), L = linkable(), slotOf = (did) => Object.keys(T.task).find((k) => T.task[k] === C.LINK.PREFIX + did);
    const rows = L.map((d) => { const on = d.id === cur, other = !on && slotOf(d.id), btn = on ? `<button class="btn ghost sm" data-lc="unlink">${X.unlink}</button>` : `<button class="btn sm" data-lc="link" data-id="${esc(d.id)}">${other ? X.move : X.link}</button>`;
      return `<div class="switch" data-lc-row="${esc(d.id)}"><div><b>${esc(d.name || d.id)}</b><div class="dim">${esc(drillLine(d))}${other ? ' \u00b7 ' + esc(X.elsewhere.replace('{slot}', C.NAMES[other] || other)) : ''}${on ? ' \u00b7 ' + esc(X.linked) + ' this slot' : ''}</div></div>${btn}</div>`; }).join('');
    openModal(`<h2>\u2726 ${esc(X.title)} \u00b7 ${esc(C.NAMES[id] || id)}</h2><div class="small">${esc(X.intro)}</div><div data-lc-list>${rows || `<p class="dim">${esc(X.none)}</p>`}</div><div class="wrapgap" style="margin-top:10px"><button class="btn ghost" data-act="close">${esc(X.close)}</button></div>`, 'lumen');
    const root = document.getElementById('modalBody'); if (root) root.onclick = (e) => { const b = e.target.closest('[data-lc]'); if (!b) return; e.stopPropagation(); if (b.dataset.lc === 'link') link(id, b.dataset.id); else if (b.dataset.lc === 'unlink') unlink(id); openPicker(id); };
    PK.id = id; return true; }
  const PK = { id: null };
  // ---- the levitating symbol circles: one over each active slot in the Lumen Circle room (none over the linked drill in the world, t857u/t858u) ----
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

  // (Dominic 3 Dec) the floor sockets follow the Idle Menu's lock state (IdleSlots.slotState): dim + a small lock rune, no glow or strand. The se brass cap is unchanged.
  const visLocked = (id) => typeof IdleSlots !== 'undefined' && IdleSlots.slotState ? !!IdleSlots.slotState(id).locked : locked(id);
  const LK = { slots: {}, threads: [], tex: null, lastLv: null };
  function lockTex() { if (LK.tex) return LK.tex; const n = 64, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d');
    x.clearRect(0, 0, n, n); x.translate(n / 2, n / 2); x.fillStyle = '#c4a056'; x.strokeStyle = '#8a6a3e'; x.lineWidth = 4;
    x.beginPath(); x.arc(0, -8, 10, Math.PI, 0, false); x.stroke(); // shackle
    x.beginPath(); x.roundRect ? x.roundRect(-13, -6, 26, 22, 4) : (x.rect(-13, -6, 26, 22)); x.fill(); x.stroke();
    x.fillStyle = '#2b1a10'; x.beginPath(); x.arc(0, 3, 3.2, 0, Math.PI * 2); x.fill(); x.fillRect(-1.4, 4, 2.8, 8); // keyhole
    const tex = new THREE.CanvasTexture(c); tex.needsUpdate = true; return (LK.tex = tex); }
  function makeRune(size, name) { const g = new THREE.Group(); g.name = name; g.raycast = () => {};
    const disc = new THREE.Mesh(new THREE.CircleGeometry(size, 24), new THREE.MeshBasicMaterial({ color: 0x1a1510, transparent: true, opacity: 0.78, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.046; disc.renderOrder = 5; disc.raycast = () => {}; g.add(disc);
    const icon = new THREE.Mesh(new THREE.PlaneGeometry(size * 1.15, size * 1.15), new THREE.MeshBasicMaterial({ map: lockTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide })); icon.rotation.x = -Math.PI / 2; icon.position.y = 0.052; icon.renderOrder = 6; icon.raycast = () => {}; g.add(icon);
    return g; }
  function mountLocks(M) { for (const id in LK.slots) { const q = LK.slots[id]; if (q.rune && q.rune.parent) q.rune.parent.remove(q.rune); if (q.dim && q.dim.parent) q.dim.parent.remove(q.dim); } LK.slots = {}; LK.threads.forEach((q) => { if (q.rune && q.rune.parent) q.rune.parent.remove(q.rune); }); LK.threads = [];
    C.SLOTS.forEach((s) => { const m = M[s.id]; if (!m || !m.g) return; const r = s.ring === 'centre' ? C.CIRCLE.centreR : C.CIRCLE.slotR;
      const dim = new THREE.Mesh(new THREE.CircleGeometry(r + 0.02, 24), new THREE.MeshBasicMaterial({ color: 0x0c0a08, transparent: true, opacity: 0.55, depthWrite: false })); dim.rotation.x = -Math.PI / 2; dim.position.y = 0.042; dim.renderOrder = 3; dim.visible = false; dim.raycast = () => {}; dim.name = 'lumenDim:' + s.id; m.g.add(dim);
      const rune = makeRune(r * 0.72, 'lumenLock:' + s.id); rune.visible = false; m.g.add(rune);
      LK.slots[s.id] = { rune, dim, cap: m.cap || null }; });
    const c = M.c && M.c.g, degs = (typeof THREAD_UI !== 'undefined' && THREAD_UI.CENTRE_DEG) ? THREAD_UI.CENTRE_DEG : [-38, 0, 38], nTh = (typeof THREADS_CFG !== 'undefined' && THREADS_CFG.CENTRE_SOCKETS) ? THREADS_CFG.CENTRE_SOCKETS.length : 3, rr = C.CIRCLE.centreR + 0.22;
    if (c) for (let i = 0; i < nTh; i++) { const a = (degs[i] || 0) * Math.PI / 180, rune = makeRune(0.09, 'lumenThreadLock:' + i); rune.position.set(Math.sin(a) * rr, 0, -Math.cos(a) * rr); rune.visible = false; c.add(rune); LK.threads.push({ id: 'c', i, rune }); }
    refreshLook(); }
  function refreshLook() { if (!LK.slots || !Object.keys(LK.slots).length) return; if (typeof IdleSlots !== 'undefined') { /* se cap via IdleSlots.sync's unlock; runes from slotState */ }
    for (const id in LK.slots) { const q = LK.slots[id], shut = visLocked(id), capOn = !!(q.cap && locked(id)); if (q.dim) q.dim.visible = shut; if (q.rune) q.rune.visible = shut && !capOn; }
    for (const q of LK.threads) { const st = (typeof IdleSlots !== 'undefined' && IdleSlots.slotState) ? IdleSlots.slotState('thread', q.id, q.i) : null; q.rune.visible = !!(st && st.locked); }
    LK.lastLv = typeof Combat !== 'undefined' && Combat.level ? Combat.level() : LK.lastLv; }
  function looks() { const o = { slots: {}, threads: {} }; for (const id in LK.slots) { const q = LK.slots[id], st = (typeof IdleSlots !== 'undefined' && IdleSlots.slotState) ? IdleSlots.slotState(id) : { open: !locked(id), locked: locked(id) }, P = PT.list.find((x) => x.id === id);
      o.slots[id] = { open: !!st.open, locked: !!st.locked, rune: !!(q.rune && q.rune.visible), cap: !!(q.cap && q.cap.visible), dim: !!(q.dim && q.dim.visible), glow: !!(P && P.bore && P.bore.visible && P.bore.material.opacity > 0.01) }; }
    for (const q of LK.threads) { const st = (typeof IdleSlots !== 'undefined' && IdleSlots.slotState) ? IdleSlots.slotState('thread', q.id, q.i) : null; o.threads[q.id + ':' + q.i] = { open: !!(st && st.open), locked: !!(st && st.locked), rune: !!(q.rune && q.rune.visible) }; } return o; }

  function mountRoom(par, slotMeshes) { SG.roomPar = par; for (const k in SG.room) { const g = SG.room[k]; if (g.parent) g.parent.remove(g); } SG.room = {}; mountPorts(par, slotMeshes || {}); mountLocks(slotMeshes || {}); }
  // ---- lit ports + rising motes (built once per room; per frame only numbers are written) ----
  const PT = { list: [], pts: null, pos: null, col: null, lastT: null, dotTex: null };
  function dotTex() { if (PT.dotTex) return PT.dotTex; const n = C.STREAM.tex, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); PT.dotTex = new THREE.CanvasTexture(c); return PT.dotTex; }
  function mountPorts(par, M) { if (PT.pts && PT.pts.parent) PT.pts.parent.remove(PT.pts); PT.list = []; const P = C.PORT_GLOW, SN = C.STREAM.n, add = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false };
    C.SLOTS.forEach((s, i) => { const m = M[s.id]; if (!m || !m.g) return; const r = s.ring === 'centre' ? C.CIRCLE.centreR : C.CIRCLE.slotR;
      const bore = new THREE.Mesh(new THREE.CircleGeometry(r - 0.015, 24), new THREE.MeshBasicMaterial(Object.assign({ color: P.col, opacity: 0 }, add))); bore.rotation.x = -Math.PI / 2; bore.position.y = P.y; bore.renderOrder = 4; bore.visible = false; bore.raycast = () => {}; bore.name = 'lumenPortBore:' + s.id; m.g.add(bore);
      const rim = new THREE.Mesh(new THREE.RingGeometry(r - P.rimIn, r + P.rimOut, 32), new THREE.MeshBasicMaterial(Object.assign({ color: P.rimCol, opacity: 0, side: THREE.DoubleSide }, add))); rim.rotation.x = -Math.PI / 2; rim.position.y = P.rimY; rim.renderOrder = 4; rim.visible = false; rim.raycast = () => {}; rim.name = 'lumenPortRim:' + s.id; m.g.add(rim);
      PT.list.push({ id: s.id, i, bore, rim, lv: 0, k0: PT.list.length * SN, y: new Float32Array(SN), a: new Float32Array(SN) }); });
    const N = PT.list.length * SN, geo = new THREE.BufferGeometry(); PT.pos = new Float32Array(N * 3); PT.col = new Float32Array(N * 3); geo.setAttribute('position', new THREE.BufferAttribute(PT.pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(PT.col, 3));
    PT.pts = new THREE.Points(geo, new THREE.PointsMaterial(Object.assign({ size: C.STREAM.size, map: dotTex(), vertexColors: true, sizeAttenuation: true }, add))); PT.pts.name = 'lumenStreams'; PT.pts.frustumCulled = false; PT.pts.renderOrder = 6; PT.pts.raycast = () => {}; PT.pts.visible = false; par.add(PT.pts); PT.lastT = null; }
  const ss01 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const PCOL = { r: 0, g: 0, b: 0 }; // (scratch, no per-frame allocation)
  function tickPorts(t, T) { if (!PT.pts) return; const gap = PT.lastT == null || t - PT.lastT > 0.5 || t < PT.lastT, dt = gap ? 0 : t - PT.lastT; PT.lastT = t; /* (after a gap - the room not shown - levels snap to their state) */ const P = C.PORT_GLOW, SM = C.STREAM, SN = SM.n, Sg = C.SIGIL, step = P.fadeS > 0 ? dt / P.fadeS : 1;
    const cr = ((SM.col >> 16) & 255) / 255, cg = ((SM.col >> 8) & 255) / 255, cb = (SM.col & 255) / 255; let any = false;
    const TH = threaded(); for (const q of PT.list) { const shut = visLocked(q.id), want = !shut && !!T.active[q.id] && !locked(q.id) && !!drillOf(T.task[q.id]) ? 1 : 0, wantG = !shut && (want || (TH[q.id] && !locked(q.id))) ? 1 : 0; q.lv = gap ? want : q.lv + Math.max(-step, Math.min(step, want - q.lv)); q.lg = gap || q.lg == null ? wantG : q.lg + Math.max(-step, Math.min(step, wantG - q.lg)); const lv = q.lv * q.lv * (3 - 2 * q.lv), lg = q.lg * q.lg * (3 - 2 * q.lg); /* (lg: the port glow - a drill link OR a Thread in the slot; lv: the drill's rising motes) */
      const pu = 0.5 + 0.5 * Math.sin(t * P.pulseHz * Math.PI * 2 + q.i * 0.9); q.bore.material.opacity = lg * (P.boreMin + (P.bore - P.boreMin) * pu); q.rim.material.opacity = lg * (P.rimMin + (P.rim - P.rimMin) * pu); q.bore.visible = q.rim.visible = lg > 0.001;
      const a = slotAnchor(q.id), ph = q.i * 0.7, top = a ? a.y + Math.sin(t * Sg.bobHz * Math.PI * 2 + ph) * Sg.bob - SM.below : 1, y0 = (origin ? origin.y : 0) + SM.y0, H = Math.max(0.1, top - y0), H0 = Math.max(0.1, C.HOVER_Y - SM.below - SM.y0); /* (the phase runs on the rest height H0 so the bob never jolts the motes; their heights stretch to the bobbing circle) */
      for (let k = 0; k < SN; k++) { const j = (q.k0 + k) * 3, u = ((t * SM.speed / H0) + k / SN + q.i * 0.137) % 1, al = lv * ss01(0, SM.fadeIn, u) * (1 - ss01(1 - SM.fadeOut, 1, u)), ang = (u * SM.twist + k / SN) * Math.PI * 2 + q.i, rr = SM.sway * (0.6 + 0.4 * Math.sin(u * Math.PI));
        const x = a ? a.x + Math.cos(ang) * rr : 0, z = a ? a.z + Math.sin(ang) * rr : 0, y = y0 + u * H; PT.pos[j] = x; PT.pos[j + 1] = y; PT.pos[j + 2] = z; PT.col[j] = cr * al; PT.col[j + 1] = cg * al; PT.col[j + 2] = cb * al; q.y[k] = y; q.a[k] = al; if (al > 0.002) any = true; } }
    PT.pts.geometry.attributes.position.needsUpdate = true; PT.pts.geometry.attributes.color.needsUpdate = true; PT.pts.visible = any; }
  // what the ports and streams are doing (tests / tuning): per slot its fade level, bore / rim opacity and each mote's height and brightness
  function ports() { const o = {}; for (const q of PT.list) o[q.id] = { lv: +q.lv.toFixed(3), bore: +q.bore.material.opacity.toFixed(3), rim: +q.rim.material.opacity.toFixed(3), lit: q.bore.visible, motes: Array.from(q.y).map((y, k) => ({ y: +y.toFixed(3), a: +q.a[k].toFixed(3) })) }; return { slots: o, pointsVisible: !!(PT.pts && PT.pts.visible), inScene: !!(PT.pts && PT.pts.parent) }; }
  // in the room (CharView's Ledge scene, called from its Skill Tree room tick while the Lumen room is shown)
  // (thread_equip_v1, 3 Dec) a slot with a Thread / Braid in it also shows its levitating circle, and each Thread drifts up to it as a strand (src/threads/strands.js)
  const threaded = () => { const o = {}; if (typeof ThreadKit !== 'undefined') for (const f of ThreadKit.filled()) o[f.slot] = true; return o; };
  function strandEnds(id) { const g = SG.room[id], s = BY[id]; if (!g || !g.visible || !s || !origin) return null; const L = local(s); return { a: { x: origin.x + L.x, y: origin.y + C.STREAM.y0 - 0.02, z: origin.z + L.z }, b: { x: g.position.x, y: g.position.y - THREADS_CFG.STRAND.TOP_GAP, z: g.position.z } }; }
  function tickRoom(t) { sync(); if (typeof IdleSlots !== 'undefined') IdleSlots.sync(); const lvNow = typeof Combat !== 'undefined' && Combat.level ? Combat.level() : null; if (lvNow != null && lvNow !== LK.lastLv) refreshLook(); if (!SG.roomPar) return; const T = st(), TH = threaded(); C.SLOTS.forEach((s, i) => { const on = !visLocked(s.id) && ((!!T.active[s.id] && !locked(s.id) && !!drillOf(T.task[s.id])) || (!!TH[s.id] && !locked(s.id))); let g = SG.room[s.id];
    if (!on) { if (g) g.visible = false; return; } if (!g) { g = SG.room[s.id] = makeSigil(C.SIGIL.r, 1, 'lumenSigil:' + s.id); SG.roomPar.add(g); } const a = slotAnchor(s.id); if (a) place3(g, a, t, i * 0.7); else g.visible = false; }); tickPorts(t, T); if (typeof ThreadStrands !== 'undefined') ThreadStrands.tickRoom(SG.roomPar, t, strandEnds); }
  // links still sync while she is out on the map; no symbol circle is spawned over the drill (t857u / t858u)
  function clearMapSigils() { for (const k in SG.map) { const g = SG.map[k]; g.visible = false; if (g.parent) g.parent.remove(g); } SG.map = {}; }
  function tickMap(dt) { sync(); clearMapSigils(); }
  window.addEventListener('hd:lumencircle', () => { const T = st(), TH = threaded(); for (const k in SG.room) if (!T.active[k] && !TH[k]) SG.room[k].visible = false; clearMapSigils(); refreshLook(); });
  window.addEventListener('hd:combat', () => { if (typeof IdleSlots !== 'undefined') IdleSlots.sync(); refreshLook(); });
  window.addEventListener('hd:threads', refreshLook);
  function sigils() { const o = { room: {}, map: {} }; for (const w of ['room', 'map']) for (const k in SG[w]) { const g = SG[w][k]; o[w][k] = { visible: g.visible, inScene: !!g.parent, pos: g.position.toArray().map((v) => +v.toFixed(3)), at: g.userData.at || null, task: g.userData.task || null }; } return o; }
  function place(p) { origin = p ? { x: p.x, y: p.y || 0, z: p.z } : null; }
  return { CFG: C, gated, link, unlink, linkOf, linkable, sync, drillMul, drillWorld, openPicker, mountRoom, tickRoom, tickMap, sigils, ports, looks, refreshLook, slot, slots, setActive, setTask, unlock, lock, isLocked: locked, setTaskAnchor, slotAnchor, taskAnchor, hoverAnchors, place, get origin() { return origin ? Object.assign({}, origin) : null; } };
})();

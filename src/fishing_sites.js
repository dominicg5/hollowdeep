/* =====================================================================
   FISHING SITES (Dominic 4 Dec: "Build the fishing sites as drawn"). Four places on the map where the coming Fly Fishing skill will cast a lumen line
   into open air: three walkable-lip sinkholes in the valley (the Emberwound 28 m, Hushwood 20 m, Mirrorlake Docks 28 m) and one short slot on the Hollow
   rim (43 x 12 m, NNE-SSW, beside the Lumen Tree). The numbers are the approved plan (/workspace/hd-notes/sinkholes/candidates.json), as world x / z
   (z is the map's y). Each site carries a fishing-spot id and its own PLACEHOLDER fish table; the skill itself is not built here.
   The map layers read this one table: the ground is cut over every opening and a rock shaft drops into darkness (map3d crevMask / buildCrevices), the walk
   grid blocks the opening and keeps the lip walkable (explore.js build), she cannot step in (collide), and scenery stays off the opening and its lip.
   CITY.crevices stays false: nothing here brings the old crack overlay back, and nothing here is part of world generation (no rnd() is drawn).
   ===================================================================== */
const FishSites = (() => {
  const WS = 6.35; // map units per metre
  const PLACEHOLDER = (id, n) => Array.from({ length: n }, (_, i) => ({ id: `${id}_${i + 1}`, name: `${id.replace(/_/g, ' ')} fish ${i + 1}`, tier: i + 1, placeholder: true })); // names and odds come with the skill
  // the table: kind 'sinkhole' = round opening of radius r (m); kind 'slot' = rounded slot len x wid (m) tip to tip, long axis at `bearing` degrees clockwise from north
  const TABLE = [
    { id: 'emberwound', spot: 'fish_emberwound', name: 'The Emberwound sinkhole', kind: 'sinkhole', x: 9038.9, z: -2647.4, r: 28, lip: 8, depth: 140, fish: PLACEHOLDER('emberwound', 3) },
    { id: 'hushwood', spot: 'fish_hushwood', name: 'Hushwood sinkhole', kind: 'sinkhole', x: -2653.0, z: 7858.0, r: 20, lip: 7, depth: 140, fish: PLACEHOLDER('hushwood', 3) },
    { id: 'mirrorlake_docks', spot: 'fish_mirrorlake_docks', name: 'Mirrorlake Docks sinkhole', kind: 'sinkhole', x: -10416.8, z: -2585.1, r: 28, lip: 8, depth: 140, fish: PLACEHOLDER('mirrorlake_docks', 3) },
    { id: 'hollow_rim', spot: 'fish_hollow_rim', name: 'Hollow rim crevice', kind: 'slot', x: 757.1, z: -2678.9, len: 43, wid: 12, bearing: 14.6, lip: 10, depth: 110, fish: PLACEHOLDER('hollow_rim', 3) },
  ];
  const GUARD_M = 1.2, BLOCK_U = 8; // she keeps this far (m) from an opening's edge; the walk grid blocks its cells out to this many units past the edge
  // derived geometry in map units: the spine (a circle's centre, or the slot's two cap centres) and the opening's half-width about it
  for (const s of TABLE) {
    s.y = s.z; s.hw = (s.kind === 'slot' ? s.wid : s.r * 2) / 2 * WS; s.lipU = s.lip * WS;
    if (s.kind === 'slot') { const b = s.bearing * Math.PI / 180, ux = Math.sin(b), uy = -Math.cos(b), h = Math.max(0, s.len / 2 * WS - s.hw); s.ux = ux; s.uy = uy; s.ax = s.x - ux * h; s.ay = s.y - uy * h; s.bx = s.x + ux * h; s.by = s.y + uy * h; }
    else { s.ax = s.bx = s.x; s.ay = s.by = s.y; s.ux = 1; s.uy = 0; }
    s.reach = Math.hypot(s.bx - s.ax, s.by - s.ay) / 2 + s.hw + s.lipU; Object.freeze(s.fish); Object.freeze(s);
  }
  const byId = new Map(TABLE.map((s) => [s.id, s])), bySpot = new Map(TABLE.map((s) => [s.spot, s]));
  // the nearest point on a site's spine, and the signed distance (map units) from a point to the opening's edge (< 0 inside the opening)
  function spine(s, x, y) { const dx = s.bx - s.ax, dy = s.by - s.ay, l2 = dx * dx + dy * dy; const t = l2 ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (y - s.ay) * dy) / l2)) : 0; return [s.ax + dx * t, s.ay + dy * t]; }
  function sd(s, x, y) { const [px, py] = spine(s, x, y); return Math.hypot(x - px, y - py) - s.hw; }
  const near = (s, x, y, pad) => Math.abs(x - s.x) < s.reach + (pad || 0) && Math.abs(y - s.y) < s.reach + (pad || 0);
  // nearest site to a point: { site, d } with d the signed distance (map units) to its opening's edge
  function edge(x, y) { let best = null; for (const s of TABLE) { const d = sd(s, x, y); if (!best || d < best.d) best = { site: s, d }; } return best; }
  // which site a point is at, and whether it stands in the opening or on the lip ring around it (pad widens the lip, map units)
  function at(x, y, pad) { for (const s of TABLE) { if (!near(s, x, y, pad)) continue; const d = sd(s, x, y); if (d < 0) return { site: s, zone: 'opening', d }; if (d < s.lipU + (pad || 0)) return { site: s, zone: 'lip', d }; } return null; }
  // scenery keep-off: true on an opening or its lip (plus pad map units); trees, rocks, props and scatter use it like Town.hit
  const hit = (x, y, pad) => !!at(x, y, pad);
  const inOpening = (x, y, pad) => { for (const s of TABLE) if (near(s, x, y, pad) && sd(s, x, y) < (pad || 0)) return s; return null; };
  // the Lumen Tree's great-root colliders are one wide circle per root segment, far wider than the root's footprint; on a site's lip ring (plus one nav cell) they stand aside so the ring is walkable all around (the real root footprint stays solid in the walk grid)
  const free = (x, y) => !!at(x, y, 16);
  // the guard: a body of radius r at (x, y) pushed out of any opening plus GUARD_M; returns [x, y] or null when it is clear (collide() in explore.js applies it)
  function push(x, y, r) { for (const s of TABLE) { if (!near(s, x, y, r + GUARD_M * WS)) continue; const g = GUARD_M * WS + (r || 0), [px, py] = spine(s, x, y); let dx = x - px, dy = y - py, d = Math.hypot(dx, dy); if (d >= s.hw + g) continue; if (d < 1e-4) { dx = -s.uy; dy = s.ux; d = 1; } const k = (s.hw + g + 0.05) / d; return [px + dx * k, py + dy * k]; } return null; }
  // the walk grid: every cell in an opening (plus a hair) is not walkable and not a tether lay; the lip is left as the ground's own walkable cells
  function nav(cls, nx, ny, REG, C, tb) { let n = 0; for (const s of TABLE) { const R = s.reach - s.lipU + BLOCK_U, i0 = Math.max(0, Math.floor((s.x - R - REG.X0) / C)), i1 = Math.min(nx - 1, Math.ceil((s.x + R - REG.X0) / C)), j0 = Math.max(0, Math.floor((s.y - R - REG.Y0) / C)), j1 = Math.min(ny - 1, Math.ceil((s.y + R - REG.Y0) / C));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (sd(s, REG.X0 + i * C, REG.Y0 + j * C) < BLOCK_U) { const k = j * nx + i; cls[k] = 0; if (tb) tb[k] = 0; n++; } } return n; }
  // the great roots are solid in the walk grid by sphere footprints, which over-reach the real root mesh; a lip cell the grid shut only for that reason is walkable again when no root mesh stands in her body's column there
  // (the ground's own class is kept: keep() takes it before the root step, reopen() puts it back after)
  function keep(cls, nx, ny, REG, C) { const cells = []; for (const s of TABLE) { const R = s.reach + C, i0 = Math.max(0, Math.floor((s.x - R - REG.X0) / C)), i1 = Math.min(nx - 1, Math.ceil((s.x + R - REG.X0) / C)), j0 = Math.max(0, Math.floor((s.y - R - REG.Y0) / C)), j1 = Math.min(ny - 1, Math.ceil((s.y + R - REG.Y0) / C));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * nx + i; if (cls[k] === 1 && hit(REG.X0 + i * C, REG.Y0 + j * C, 0)) cells.push(k); } } return cells; }
  function rootOcc(x, y, C) { const X = typeof M3 !== 'undefined' && M3.hwx, ms = X && X.rootMeshes; if (typeof THREE === 'undefined' || !ms || !ms.length) return true; if (!rootOcc.rc) rootOcc.rc = new THREE.Raycaster(); const rc = rootOcc.rc; rc.far = 12000;
    for (const [ox, oy] of [[0, 0], [C * 0.6, 0], [-C * 0.6, 0], [0, C * 0.6], [0, -C * 0.6]]) { const px = x + ox, py = y + oy, g = M3.meshH(px, py); rc.set(new THREE.Vector3(px, g + 6000, py), new THREE.Vector3(0, -1, 0)); const h = rc.intersectObjects(ms, false).map((r) => r.point.y).sort((a, b) => b - a);
      for (let i = 0; i < h.length; i++) { if (h[i] > g - 4 && h[i] < g + WS * 2.2) return true; if (i + 1 < h.length && h[i] >= g + WS * 2.2 && h[i + 1] <= g && (i % 2 === 0)) return true; } } return false; }
  function reopen(cls, tb, cells, nx, REG, C) { const X = typeof M3 !== 'undefined' && M3.hwx, ms = X && X.rootMeshes, was = []; if (ms) for (const m of ms) { was.push(m.material && m.material.side); if (m.material) m.material.side = THREE.DoubleSide; } let n = 0;
    for (const k of cells) { if (cls[k]) continue; const x = REG.X0 + (k % nx) * C, y = REG.Y0 + Math.floor(k / nx) * C; if (!rootOcc(x, y, C)) { cls[k] = 1; if (tb) tb[k] = 1; n++; } }
    if (ms) ms.forEach((m, i) => { if (m.material) m.material.side = was[i]; }); return n; }
  // standing spots on the lip for the skill and tests: k of them round the opening, ~3 m outside its edge (the middle of the guard's reach and the lip)
  function stand(id, k) { const s = byId.get(id); if (!s) return []; const out = [], N = k || 8, off = s.hw + 3 * WS; if (s.kind === 'sinkhole') { for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; out.push({ x: s.x + Math.cos(a) * off, y: s.y + Math.sin(a) * off, face: Math.atan2(-Math.sin(a), -Math.cos(a)) }); } return out; }
    const nx = -s.uy, ny = s.ux; for (let i = 0; i < N; i++) { const t = i / N, a = t * Math.PI * 2, px = s.x + Math.cos(a) * (s.len / 2 * WS + 3 * WS) * s.ux + Math.sin(a) * off * nx, py = s.y + Math.cos(a) * (s.len / 2 * WS + 3 * WS) * s.uy + Math.sin(a) * off * ny; const q = spine(s, px, py), dd = Math.hypot(px - q[0], py - q[1]); const f = dd > 1e-6 ? (s.hw + 3 * WS) / dd : 1; const x = q[0] + (px - q[0]) * f, y = q[1] + (py - q[1]) * f; out.push({ x, y, face: Math.atan2(q[1] - y, q[0] - x) }); } return out; }
  // the opening's outline for the ground-cut mask and the rock shaft: closed loop of n points { x, y, ox, oy (outward unit), sx, sy (nearest spine point) } from the edge
  function outline(s, n) { const out = [], hw = s.hw, L = Math.hypot(s.bx - s.ax, s.by - s.ay); if (s.kind === 'sinkhole' || L < 1e-6) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, ox = Math.cos(a), oy = Math.sin(a); out.push({ x: s.x + ox * hw, y: s.y + oy * hw, ox, oy, sx: s.x, sy: s.y }); } return out; }
    const nx = -s.uy, ny = s.ux, per = 2 * L + 2 * Math.PI * hw; for (let i = 0; i < n; i++) { let d = i / n * per, x, y, ox, oy, sx, sy;
      if (d < L) { sx = s.ax + s.ux * d; sy = s.ay + s.uy * d; ox = nx; oy = ny; } else if ((d -= L) < Math.PI * hw) { const a = d / hw, c = Math.cos(a), sn = Math.sin(a); sx = s.bx; sy = s.by; ox = nx * c + s.ux * sn; oy = ny * c + s.uy * sn; } else if ((d -= Math.PI * hw) < L) { sx = s.bx - s.ux * d; sy = s.by - s.uy * d; ox = -nx; oy = -ny; } else { d -= L; const a = d / hw, c = Math.cos(a), sn = Math.sin(a); sx = s.ax; sy = s.ay; ox = -nx * c - s.ux * sn; oy = -ny * c - s.uy * sn; }
      x = sx + ox * hw; y = sy + oy * hw; out.push({ x, y, ox, oy, sx, sy }); } return out; }
  // paints every opening (red) into the ground-cut mask's 2D context (the map3d crevMask transform is already set; world units) - a hair inside the edge, like the cracks
  function paint(g, x0, y0, S) { g.fillStyle = '#f00'; for (const s of TABLE) { if (s.x + s.reach < x0 - 200 || s.x - s.reach > x0 + S + 200 || s.y + s.reach < y0 - 200 || s.y - s.reach > y0 + S + 200) continue; const o = outline(s, s.kind === 'slot' ? 96 : 72); g.beginPath(); o.forEach((p, i) => { const x = p.sx + p.ox * (s.hw - 1.2), y = p.sy + p.oy * (s.hw - 1.2); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); g.fill(); } }
  const list = () => TABLE.slice(), get = (id) => byId.get(id) || bySpot.get(id) || null, fish = (id) => { const s = get(id); return s ? s.fish.slice() : []; };
  return { WS, TABLE, GUARD_M, list, get, fish, spotId: (id) => { const s = get(id); return s ? s.spot : null; }, edge, at, hit, free, inOpening, push, nav, keep, reopen, stand, outline, paint, sd };
})();

/* ---------- THREAD STRANDS (Dominic, verbatim: "I also want the threads and braids to be lightly flowing from the glowing slot to the levitating rune halo at the
   ledge so their is a literal physical look to it. Same could then apply to the hovering halo above the character").
   Each equipped Thread is one light strand in its category colour (a Braid is three strands plaited together, one per attribute colour). In the Lumen Circle
   room it runs from the slot's port up to the slot's levitating rune circle; out in the world it rises into the lock-in halo over her head (src/lockin_halo.js),
   its lower end fading into the air. A strand is a pinned thread with a slow travelling wave (it drifts, never whips) and a couple of bright beads riding up it.
   One pooled mesh per place (two crossed ribbons per strand, so it reads from any side); per frame only numbers are written, no allocation.
   Numbers: THREADS_CFG.STRAND / .HALO. Public API (window.ThreadStrands): tickRoom(parent, t, ends) tickHalo(group, alpha, dt, linear) room() halo() ---------- */
const ThreadStrands = (() => {
  const C = THREADS_CFG, SC = C.STRAND, TAU = Math.PI * 2;
  let TEX = null;
  function tex() { if (TEX) return TEX; const c = document.createElement('canvas'); c.width = 4; c.height = 32; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 32);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.3, 'rgba(255,255,255,0.28)'); g.addColorStop(0.46, 'rgba(255,255,255,0.95)'); g.addColorStop(0.54, 'rgba(255,255,255,0.95)'); g.addColorStop(0.7, 'rgba(255,255,255,0.28)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 4, 32); TEX = new THREE.CanvasTexture(c); return TEX; }
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const enc = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
  // ---- a pool of strands in one mesh ----
  function makePool(max, name, ro) { const seg = SC.SEG, vps = (seg + 1) * 4, N = max * vps, pos = new Float32Array(N * 3), col = new Float32Array(N * 4), uv = new Float32Array(N * 2), idx = [];
    for (let s = 0; s < max; s++) for (let r = 0; r < 2; r++) for (let j = 0; j < seg; j++) { const b = s * vps + r * 2 + j * 4, a0 = b, a1 = b + 1, b0 = b + 4, b1 = b + 5; idx.push(a0, b0, a1, a1, b0, b1); }
    for (let v = 0; v < N; v++) { uv[v * 2] = 0.5; uv[v * 2 + 1] = v % 2; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx); geo.setDrawRange(0, 0);
    // the thread itself: its true category colour (normal blend, RGBA per vertex), plus a faint additive sheen on the same geometry so it glows without washing to white
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex(), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }));
    m.name = name; m.frustumCulled = false; m.renderOrder = ro; m.raycast = () => {}; m.userData.noTone = true; m.visible = false;
    const gl = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex(), vertexColors: true, transparent: true, opacity: SC.SHEEN, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }));
    gl.name = name + ':sheen'; gl.frustumCulled = false; gl.renderOrder = ro + 1; gl.raycast = () => {}; gl.userData.noTone = true; m.add(gl);
    return { mesh: m, max, seg, vps, pos, col, n: 0, peak: 0 }; }
  const V = { a: [0, 0, 0], d: [0, 0, 0], s1: [0, 0, 0], s2: [0, 0, 0] };
  // write strand #P.n from a to b ({x,y,z}); o: { t, ph, lv, rgb: [r,g,b], k, nk (twine index / count), r (twine radius), fade0 (fade-in length at the bottom), w, sway }
  function strand(P, a, b, o) { if (P.n >= P.max) return; const seg = P.seg, base = P.n * P.vps; let dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
    // side vectors: s1 = d x up (or x if vertical), s2 = d x s1
    let s1x = dz, s1y = 0, s1z = -dx; let l1 = Math.hypot(s1x, s1z); if (l1 < 0.2) { s1x = 1; s1y = 0; s1z = 0; l1 = 1; } s1x /= l1; s1z /= l1;
    const s2x = dy * s1z - dz * s1y, s2y = dz * s1x - dx * s1z, s2z = dx * s1y - dy * s1x;
    const t = o.t, ph = o.ph || 0, W = o.w || SC.W, SW = o.sway == null ? SC.SWAY : o.sway, rgb = o.rgb, f0 = o.fade0 || 0;
    let peak = 0;
    for (let j = 0; j <= seg; j++) { const u = j / seg, env = Math.sin(Math.PI * u), e2 = Math.pow(env, 0.7);
      const w1 = Math.sin(TAU * (SC.WAVES * u - SC.SPEED * t) + ph), w2 = Math.sin(TAU * (0.63 * SC.WAVES * u - 0.71 * SC.SPEED * t) + ph * 1.7 + 1.1);
      let ox = env * SW * (s1x * w1 + s2x * 0.75 * w2), oy = env * SW * (s1y * w1 + s2y * 0.75 * w2), oz = env * SW * (s1z * w1 + s2z * 0.75 * w2);
      if (o.nk > 1) { const th = TAU * (o.k / o.nk) + TAU * SC.TWIST_TURNS * u - t * SC.TWIST_SPIN + ph * 0.2, r = (o.r || SC.TWIST) * e2, c = Math.cos(th) * r, s = Math.sin(th) * r; ox += s1x * c + s2x * s; oy += s1y * c + s2y * s; oz += s1z * c + s2z * s; }
      const px = a.x + dx * L * u + ox, py = a.y + dy * L * u + oy, pz = a.z + dz * L * u + oz;
      let bd = 0; for (let q = 0; q < SC.PULSE_N; q++) { let du = u - (((t * SC.PULSE_SPEED + q / SC.PULSE_N + ph * 0.159) % 1) + 1) % 1; bd += Math.exp(-(du * du) / (SC.PULSE_W * SC.PULSE_W)); } bd = Math.min(1, bd);
      const br = SC.BASE + SC.PULSE * bd, al = Math.min(1, (o.lv == null ? 1 : o.lv) * br * ss(0, f0 || 0.05, u) * (1 - ss(0.94, 1, u))), hw = W * (0.45 + 0.55 * env) * (1 + 0.35 * bd), wh = SC.BEAD_WHITE * bd;
      if (al > peak) peak = al;
      const v = base + j * 4; // ribbon 1 (s1), ribbon 2 (s2)
      const cr = rgb[0] + (1 - rgb[0]) * wh, cg = rgb[1] + (1 - rgb[1]) * wh, cb = rgb[2] + (1 - rgb[2]) * wh; // (a bead lifts toward white)
      const put = (vi, x, y, z) => { const k = vi * 3, k4 = vi * 4; P.pos[k] = x; P.pos[k + 1] = y; P.pos[k + 2] = z; P.col[k4] = cr; P.col[k4 + 1] = cg; P.col[k4 + 2] = cb; P.col[k4 + 3] = al; };
      put(v, px - s1x * hw, py - s1y * hw, pz - s1z * hw); put(v + 1, px + s1x * hw, py + s1y * hw, pz + s1z * hw); put(v + 2, px - s2x * hw, py - s2y * hw, pz - s2z * hw); put(v + 3, px + s2x * hw, py + s2y * hw, pz + s2z * hw); }
    P.n++; if (peak > P.peak) P.peak = peak; }
  // the ribbons above interleave per point: [r1a r1b r2a r2b] - so quads of ribbon r join point j (base + r*2 + j*4) to point j+1 (+4): see makePool's index
  function flush(P) { const g = P.mesh.geometry; g.setDrawRange(0, P.n * 2 * P.seg * 6); g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; P.mesh.visible = P.n > 0 && P.peak > 0.002; }
  const rgbOf = (hex) => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
  // ---- what is equipped -> per-slot cords (one per Thread, three per Braid), each with its own fade level ----
  function cords() { const by = {}; if (typeof ThreadKit === 'undefined') return by; for (const f of ThreadKit.filled()) { const L = by[f.slot] = by[f.slot] || []; f.item.strands.forEach((hex, j) => L.push({ key: f.slot + ':' + f.i + ':' + j, hex })); } return by; }
  // ---- the room: port -> levitating rune circle ----
  const RM = { P: null, par: null, fade: {}, lastT: null };
  function tickRoom(par, t, ends) { if (!par) return; if (!RM.P || RM.par !== par) { if (RM.P && RM.P.mesh.parent) RM.P.mesh.parent.remove(RM.P.mesh); RM.P = makePool(SC.MAX * 3, 'threadStrands', 7); RM.par = par; par.add(RM.P.mesh); RM.fade = {}; }
    const gap = RM.lastT == null || t - RM.lastT > 0.5 || t < RM.lastT, dt = gap ? 0 : t - RM.lastT; RM.lastT = t; const step = SC.FADE_S > 0 ? dt / SC.FADE_S : 1;
    const by = cords(), seen = {}; for (const slot in by) for (const c of by[slot]) { seen[c.key] = 1; const F = RM.fade[c.key] = RM.fade[c.key] || { lv: gap ? 1 : 0, hex: c.hex, slot }; F.hex = c.hex; F.want = 1; }
    for (const k in RM.fade) if (!seen[k]) RM.fade[k].want = 0;
    const P = RM.P; P.n = 0; P.peak = 0; const perSlot = {};
    for (const k in RM.fade) { const F = RM.fade[k]; F.lv = gap ? F.want : F.lv + Math.max(-step, Math.min(step, F.want - F.lv)); if (F.lv <= 0.001 && !F.want) { delete RM.fade[k]; continue; } (perSlot[F.slot] = perSlot[F.slot] || []).push(F); }
    let si = 0; for (const slot in perSlot) { const E = ends(slot); si++; if (!E) continue; const L = perSlot[slot]; L.forEach((F, k) => { const lv = F.lv * F.lv * (3 - 2 * F.lv); strand(P, E.a, E.b, { t, ph: si * 1.37 + k * 2.1, lv, rgb: rgbOf(F.hex), k, nk: L.length, r: SC.TWIST * (L.length > 3 ? 1.25 : 1) }); }); }
    flush(P); }
  // ---- the lock-in halo over her head: strands rise into the ring from the air below and outside it ----
  const HL = { P: null, g: null, t: 0 };
  function tickHalo(g, alpha, dt, linear) { if (!g) return; if (!HL.P || HL.g !== g) { HL.P = makePool(C.HALO.MAX * 3, 'haloStrands', 8); HL.g = g; g.add(HL.P.mesh); }
    HL.t += dt || 0; const H = C.HALO, P = HL.P, t = HL.t; P.n = 0; P.peak = 0; if (!(alpha > 0.002)) return flush(P);
    const list = []; const by = cords(); for (const slot in by) for (const c of by[slot]) list.push(c); const n = list.length; const per = {};
    // a Braid's three strands share one attach point (they plait), a Thread has its own
    const groups = []; for (const c of list) { const gk = c.key.replace(/:\d+$/, ''); if (!per[gk]) { per[gk] = []; groups.push(per[gk]); } per[gk].push(c); }
    const ng = groups.length, rot = t * 0.05; groups.forEach((G, gi) => { const phi = TAU * gi / Math.max(1, ng) + rot + 0.4, cx = Math.cos(phi), cz = Math.sin(phi);
      const b = { x: cx * H.R_IN, y: 0, z: cz * H.R_IN }, a = { x: cx * (H.R_IN + H.OUT), y: -H.DROP, z: cz * (H.R_IN + H.OUT) };
      G.forEach((c, k) => { let rgb = rgbOf(c.hex); if (linear) rgb = rgb.map(enc); /* (the map's overlay pass writes linear: pre-encode, as the halo itself does) */ strand(P, a, b, { t, ph: gi * 1.9 + k * 2.3, lv: alpha, rgb, k, nk: G.length, r: SC.TWIST * 0.7, fade0: H.LEN_FADE, w: H.W, sway: H.SWAY }); }); });
    flush(P); }
  function info(P) { return P ? { n: P.n, visible: P.mesh.visible, inScene: !!P.mesh.parent, peak: +P.peak.toFixed(3) } : { n: 0, visible: false, inScene: false, peak: 0 }; }
  return { tickRoom, tickHalo, room: () => Object.assign(info(RM.P), { fades: Object.fromEntries(Object.entries(RM.fade).map(([k, F]) => [k, +F.lv.toFixed(3)])) }), halo: () => info(HL.P), strand, makePool };
})();

/* ---------- THREAD STRANDS (Dominic, verbatim: "I also want the threads and braids to be lightly flowing from the glowing slot to the levitating rune halo at the
   ledge so their is a literal physical look to it. Same could then apply to the hovering halo above the character"; restyled to Art's tether_strands_v1: loose, thick,
   a slow breeze).
   Each equipped Thread is one slack strand: a solid core in its exact category hex with a wider same-hue additive glow (the lighter glow hex) round it. A Braid is its
   three Threads' strands loosely twisted together. In the Lumen Circle room a strand runs from the slot's port up to the slot's levitating rune circle; out in the world it
   rises into the lock-in halo over her head (src/lockin_halo.js), its lower end fading into the air. The sway is two slow bowing modes that each drift round in a circle
   (THREADS_CFG.STRAND.PERIOD_S), ends pinned. One pooled pair of meshes (glow + core, two crossed ribbons per strand) per place; per frame only numbers are written.
   Numbers: THREADS_CFG.STRAND / .HALO. Public API (window.ThreadStrands): tickRoom(parent, t, ends) tickHalo(group, alpha, dt, linear) room() halo() ---------- */
const ThreadStrands = (() => {
  const C = THREADS_CFG, SC = C.STRAND, TAU = Math.PI * 2;
  let TEX = null;
  function tex() { if (TEX) return TEX; const mk = (f) => { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 64); f(g); x.fillStyle = g; x.fillRect(0, 0, 4, 64); const t = new THREE.CanvasTexture(c); return t; };
    // core: a solid body with a soft rounded edge; glow: a smooth bell across the wider ribbon
    const core = mk((g) => { g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.1, 'rgba(255,255,255,0.7)'); g.addColorStop(0.22, 'rgba(255,255,255,1)'); g.addColorStop(0.78, 'rgba(255,255,255,1)'); g.addColorStop(0.9, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); });
    const glow = mk((g) => { for (let i = 0; i <= 8; i++) { const u = i / 8, a = Math.exp(-Math.pow((u - 0.5) / 0.2, 2)) * (1 - Math.pow(Math.abs(u - 0.5) * 2, 6)); g.addColorStop(u, `rgba(255,255,255,${a.toFixed(3)})`); } });
    return (TEX = { core, glow }); }
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const dec = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); // sRGB -> linear
  // ---- a pool of strands: two meshes (glow under, core over) ----
  function layer(max, map, additive, name, ro) { const seg = SC.SEG, vps = (seg + 1) * 4, N = max * vps, pos = new Float32Array(N * 3), col = new Float32Array(N * 4), uv = new Float32Array(N * 2), idx = [];
    for (let s = 0; s < max; s++) for (let r = 0; r < 2; r++) for (let j = 0; j < seg; j++) { const b = s * vps + r * 2 + j * 4; idx.push(b, b + 4, b + 1, b + 1, b + 4, b + 5); }
    for (let v = 0; v < N; v++) { uv[v * 2] = 0.5; uv[v * 2 + 1] = v % 2; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx); geo.setDrawRange(0, 0);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }));
    m.name = name; m.frustumCulled = false; m.renderOrder = ro; m.raycast = () => {}; m.userData.noTone = true; m.visible = false; return { mesh: m, pos, col }; }
  function makePool(max, name, ro) { const T = tex(), seg = SC.SEG, vps = (seg + 1) * 4, G = layer(max, T.glow, true, name + ':glow', ro), K = layer(max, T.core, false, name, ro + 1);
    const root = new THREE.Group(); root.name = name + 'Group'; root.add(G.mesh); root.add(K.mesh); root.userData.noTone = true; root.raycast = () => {};
    return { root, glow: G, core: K, mesh: K.mesh, max, seg, vps, n: 0, peak: 0 }; }
  // write strand #P.n from a to b ({x,y,z}); o: { t, ph, lv, core: [r,g,b], glow: [r,g,b], k, nk (twist index / count), r (twist radius), fade0, w, bw }
  function strand(P, a, b, o) { if (P.n >= P.max) return; const seg = P.seg, base = P.n * P.vps; let dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
    let s1x = dz, s1y = 0, s1z = -dx; let l1 = Math.hypot(s1x, s1z); if (l1 < 0.2) { s1x = 1; s1y = 0; s1z = 0; l1 = 1; } s1x /= l1; s1z /= l1;
    const s2x = dy * s1z - dz * s1y, s2y = dz * s1x - dx * s1z, s2z = dx * s1y - dy * s1x;
    const t = o.t, ph = o.ph || 0, W = (o.w || SC.W) * (o.nk > 1 ? SC.BRAID_W : 1), f0 = o.fade0 || 0.05, w0 = TAU * t / SC.PERIOD_S, th1 = w0 + ph, th2 = w0 * SC.MODE2_RATE + ph * 1.7 + 1.3;
    const c1 = Math.cos(th1), n1 = Math.sin(th1) * 0.6, c2 = Math.cos(th2), n2 = Math.sin(th2) * 0.6, cr = o.core, gr = o.glow; let peak = 0;
    for (let j = 0; j <= seg; j++) { const u = j / seg, env = Math.sin(Math.PI * u), e2 = Math.sin(TAU * u), A1 = SC.AMP1 * L * env, A2 = SC.AMP2 * L * e2 * Math.pow(env, 0.5);
      // mode 1 bows the whole strand sideways, mode 2 makes the slack S; each drifts round in its own slow circle
      let ox = A1 * (s1x * c1 + s2x * n1) + A2 * (s2x * c2 + s1x * n2), oy = A1 * (s1y * c1 + s2y * n1) + A2 * (s2y * c2 + s1y * n2), oz = A1 * (s1z * c1 + s2z * n1) + A2 * (s2z * c2 + s1z * n2);
      if (o.nk > 1) { const th = TAU * (o.k / o.nk) + TAU * SC.TWIST_TURNS * u + t * SC.TWIST_SPIN + ph * 0.3, br = 1 - SC.TWIST_BREATH * (0.5 - 0.5 * Math.sin(w0 * 1.3 + ph)), r = (o.r || SC.TWIST) * br * Math.pow(env, 0.6), c = Math.cos(th) * r, s = Math.sin(th) * r; ox += s1x * c + s2x * s; oy += s1y * c + s2y * s; oz += s1z * c + s2z * s; }
      const px = a.x + dx * L * u + ox, py = a.y + dy * L * u + oy, pz = a.z + dz * L * u + oz;
      const lv = o.lv == null ? 1 : o.lv, ends = ss(0, f0, u) * (1 - ss(0.95, 1, u)), bead = SC.BEAD * Math.exp(-Math.pow((u - (((t * SC.BEAD_SPEED + ph * 0.159) % 1) + 1) % 1) / SC.BEAD_W, 2));
      const ac = lv * ends, ag = Math.min(1, lv * ends * (SC.GLOW_A + bead)), hw = W * (SC.END_W + (1 - SC.END_W) * env), hg = hw * SC.GLOW_K; if (ac > peak) peak = ac;
      const v = base + j * 4;
      const put = (Ly, vi, x, y, z, k) => { const q = vi * 3, q4 = vi * 4; Ly.pos[q] = x; Ly.pos[q + 1] = y; Ly.pos[q + 2] = z; Ly.col[q4] = k[0]; Ly.col[q4 + 1] = k[1]; Ly.col[q4 + 2] = k[2]; Ly.col[q4 + 3] = k === cr ? ac : ag; };
      for (const [Ly, h, k] of [[P.core, hw, cr], [P.glow, hg, gr]]) { put(Ly, v, px - s1x * h, py - s1y * h, pz - s1z * h, k); put(Ly, v + 1, px + s1x * h, py + s1y * h, pz + s1z * h, k); put(Ly, v + 2, px - s2x * h, py - s2y * h, pz - s2z * h, k); put(Ly, v + 3, px + s2x * h, py + s2y * h, pz + s2z * h, k); } }
    P.n++; if (peak > P.peak) P.peak = peak; }
  function flush(P) { const n = P.n * 2 * P.seg * 6; for (const Ly of [P.glow, P.core]) { const g = Ly.mesh.geometry; g.setDrawRange(0, n); g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; Ly.mesh.visible = P.n > 0 && P.peak > 0.002; } }
  // the colour a hex must be handed to the shader as so the SCREEN shows exactly that hex: the Ledge renders through an sRGB output (the shader encodes, so give it linear); the map's overlay pass (where she is drawn, `linear`) writes its values as they are
  const rgbOf = (hex, linear) => { const o = [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255]; return linear ? o : o.map(dec); };
  // ---- what is equipped -> cords: one group per equipped item (a Thread = 1 strand, a Braid = its 3), grouped by slot ----
  function cords() { const by = {}; if (typeof ThreadKit === 'undefined') return by; for (const f of ThreadKit.filled()) (by[f.slot] = by[f.slot] || []).push({ key: f.slot + ':' + f.i, strands: f.item.strands.map((h, j) => ({ core: h, glow: f.item.glows[j] })) }); return by; }
  // ---- the room: port -> levitating rune circle ----
  const RM = { P: null, par: null, fade: {}, lastT: null };
  function tickRoom(par, t, ends) { if (!par) return; if (!RM.P || RM.par !== par) { if (RM.P && RM.P.root.parent) RM.P.root.parent.remove(RM.P.root); RM.P = makePool(SC.MAX * 3, 'threadStrands', 7); RM.par = par; par.add(RM.P.root); RM.fade = {}; }
    const gap = RM.lastT == null || t - RM.lastT > 0.5 || t < RM.lastT, dt = gap ? 0 : t - RM.lastT; RM.lastT = t; const step = SC.FADE_S > 0 ? dt / SC.FADE_S : 1;
    const by = cords(), seen = {}; for (const slot in by) for (const c of by[slot]) { seen[c.key] = 1; const F = RM.fade[c.key] = RM.fade[c.key] || { lv: gap ? 1 : 0, slot, c }; F.c = c; F.want = 1; }
    for (const k in RM.fade) if (!seen[k]) RM.fade[k].want = 0;
    const P = RM.P; P.n = 0; P.peak = 0; const perSlot = {};
    for (const k in RM.fade) { const F = RM.fade[k]; F.lv = gap ? F.want : F.lv + Math.max(-step, Math.min(step, F.want - F.lv)); if (F.lv <= 0.001 && !F.want) { delete RM.fade[k]; continue; } (perSlot[F.slot] = perSlot[F.slot] || []).push(F); }
    let si = 0; for (const slot in perSlot) { const E = ends(slot); si++; if (!E) continue; const L = perSlot[slot].sort((p, q) => (p.c.key < q.c.key ? -1 : 1)), ng = L.length;
      L.forEach((F, gi) => { const lv = F.lv * F.lv * (3 - 2 * F.lv), ang = TAU * gi / Math.max(1, ng) + si, sp = ng > 1 ? SC.SPREAD : 0, ox = Math.cos(ang) * sp, oz = Math.sin(ang) * sp, ph = si * 1.37 + gi * 2.1, S = F.c.strands, nk = S.length;
        const a = { x: E.a.x + ox, y: E.a.y, z: E.a.z + oz }, b = { x: E.b.x + ox, y: E.b.y, z: E.b.z + oz };
        S.forEach((q, k) => strand(P, a, b, { t, ph, lv, core: rgbOf(q.core), glow: rgbOf(q.glow), k, nk, r: SC.TWIST })); }); }
    flush(P); }
  // ---- the lock-in halo over her head: strands rise into the ring from the air below and outside it ----
  const HL = { P: null, g: null, t: 0 };
  function tickHalo(g, alpha, dt, linear) { if (!g) return; if (!HL.P || HL.g !== g) { HL.P = makePool(C.HALO.MAX * 3, 'haloStrands', 8); HL.g = g; g.add(HL.P.root); }
    HL.t += dt || 0; const H = C.HALO, P = HL.P, t = HL.t; P.n = 0; P.peak = 0; if (!(alpha > 0.002)) return flush(P);
    const groups = []; const by = cords(); for (const slot in by) for (const c of by[slot]) groups.push(c); const ng = groups.length, rot = t * 0.02;
    groups.forEach((G, gi) => { const phi = TAU * gi / Math.max(1, ng) + rot + 0.4, cx = Math.cos(phi), cz = Math.sin(phi), S = G.strands, nk = S.length;
      const b = { x: cx * H.R_IN, y: 0, z: cz * H.R_IN }, a = { x: cx * (H.R_IN + H.OUT), y: -H.DROP, z: cz * (H.R_IN + H.OUT) };
      S.forEach((q, k) => strand(P, a, b, { t, ph: gi * 1.9, lv: alpha, core: rgbOf(q.core, linear), glow: rgbOf(q.glow, linear), k, nk, r: SC.TWIST * 0.9, fade0: H.LEN_FADE, w: H.W })); });
    flush(P); }
  function info(P) { return P ? { n: P.n, visible: P.mesh.visible, inScene: !!P.root.parent, peak: +P.peak.toFixed(3) } : { n: 0, visible: false, inScene: false, peak: 0 }; }
  return { tickRoom, tickHalo, room: () => Object.assign(info(RM.P), { fades: Object.fromEntries(Object.entries(RM.fade).map(([k, F]) => [k, +F.lv.toFixed(3)])) }), halo: () => info(HL.P), strand, makePool };
})();

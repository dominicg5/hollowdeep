/* ---------- (Dominic via Art, 2 Dec 2026: "the concept art for idle mining and combat with a character", lockin_halo_v1) the lock-in halo.
   A wide, flat, glowing rune ring floats over her head while she is LOCKED IN - mining (standing at an ore node / a cliff vein, striking) or in combat (engaged
   with a creature: the map's golems and wild creatures, the playground arena) - and fades in and out. Looks and placement only: it is the drill's halo recipe
   (src/field_drill.js haloMat: teal 0x3ff0e4, normal blend, soft mist across the band, bright inner / outer rims, rune glyphs, sparkles, the same slow pulse and spin)
   re-proportioned to a thin band with a wispy glow round it, in two flat planes: the glyph ring and a counter-turning additive mist. No lights, two small meshes,
   two cached canvas textures. It is a child of her rig root, so it takes her map scale and never touches her body. CharView.isLockedIn decides WHEN (t894u: only idle combat / idle mining, via gearNow().lock). ---------- */
const LockInHalo = (() => {
  const CFG = {
    ON: true,
    COL: 0x3ff0e4,   // the drill halo's teal (DRILL_CFG.HALO.col)
    R: 0.95,         // outer radius of the glow, metres at her own scale (the ring itself ~0.76 of it: ~1.45 m across, wider than her shoulders)
    Y: 1.9,          // plane height above her feet, metres at her own scale (her head centre is ~1.39 m, helmet top ~1.55): the ring floats above the helmet - the high-tilt camera's front arc clears it
    BOB: 0.015, BOB_HZ: 0.5,
    IN_S: 0.45, OUT_S: 0.6,       // fade time constants (s): eased, no pop
    SPIN: 0.2, SPIN_FIGHT: 0.34,  // rad/s (drill: 0.22)
    PULSE: 0.14, PULSE_HZ: 0.55,  // the drill halo's pulse
    OP: 1.0, MIST_OP: 0.7, GLYPHS: 18, N: 512,
    RENDER_ORDER: 6
  };
  const TAU = Math.PI * 2; let TEX = null, GEO = null;
  function prng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function canvasTex(N, f) { const c = document.createElement('canvas'); c.width = c.height = N; f(c.getContext('2d'), N); const t = new THREE.CanvasTexture(c); if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; t.generateMipmaps = true; return t; }
  function glyph(x, rnd, s) { x.beginPath(); const n = 2 + Math.floor(rnd() * 3); for (let k = 0; k < n; k++) { const a = [rnd() - 0.5, rnd() - 0.5], b = [rnd() - 0.5, rnd() - 0.5]; x.moveTo(a[0] * s * 0.6, a[1] * s * 1.5); if (rnd() < 0.3) x.arc(0, 0, s * 0.28, rnd() * TAU, rnd() * TAU + 2); else x.lineTo(b[0] * s * 0.6, b[1] * s * 1.5); } x.stroke(); }
  // texture radius = 1 (the geometry's outer radius). Rims at 0.80 (outer) and 0.58 (inner), the glyphs between them, mist and a few wisps round it.
  function textures() { if (TEX) return TEX; const N = CFG.N, RO = 0.8, RI = 0.58;
    const ring = canvasTex(N, (x, w) => { const c = w / 2, R = w / 2 * 0.985, rnd = prng(11); x.translate(c, c);
      const band = (r0, r1, a) => { const g = x.createRadialGradient(0, 0, r0 * R, 0, 0, r1 * R); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r1 * R, 0, TAU); x.arc(0, 0, r0 * R, 0, TAU, true); x.fill(); };
      band(RI - 0.1, 0.99, 0.5); band(RI - 0.02, RI + 0.1, 0.4); band(RO - 0.1, RO + 0.04, 0.4); // soft mist over the band and out past the outer rim, brighter at the rims (the drill's)
      for (let i = 0; i < 60; i++) { const a = rnd() * TAU, r = (RI + (RO - RI) * rnd()) * R, s = 5 + rnd() * 14; const g = x.createRadialGradient(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(a) * r, Math.sin(a) * r, s); g.addColorStop(0, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(Math.cos(a) * r - s, Math.sin(a) * r - s, s * 2, s * 2); }
      x.strokeStyle = 'rgba(255,255,255,0.95)'; x.shadowColor = 'rgba(255,255,255,0.9)'; x.shadowBlur = 14; x.lineCap = 'round'; x.lineJoin = 'round';
      for (const [rr, lw] of [[RO, 5.0], [RI, 5.0], [RO - 0.02, 1.8], [RI + 0.02, 1.8]]) { x.lineWidth = lw; x.beginPath(); x.arc(0, 0, rr * R, 0, TAU); x.stroke(); } // the two bright rims, each with a thin inner line
      const rr = (RI + RO) / 2 * R, n = CFG.GLYPHS; x.lineWidth = 3.4; for (let i = 0; i < n; i++) { x.save(); x.rotate(i / n * TAU); x.translate(rr, 0); x.rotate(Math.PI / 2); glyph(x, rnd, (RO - RI - 0.07) * R * 0.95); x.restore(); } // the runes, upright round the band
      // the wisps: thin electric tendrils that creep out of the outer rim and a few that hang inside it
      x.shadowBlur = 10; x.lineWidth = 1.6; for (let i = 0; i < 26; i++) { const a0 = rnd() * TAU, len = 0.05 + rnd() * 0.14, out = rnd() < 0.8, rb = (out ? RO + 0.01 : RI - 0.01) * R, dir = out ? 1 : -1, hh = (0.05 + rnd() * 0.13) * R; x.globalAlpha = 0.35 + rnd() * 0.5; x.beginPath(); let a = a0, r = rb; x.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        for (let k = 1; k <= 6; k++) { a = a0 + len * k / 6 * (rnd() < 0.5 ? 1 : 1); r = rb + dir * hh * Math.sin(Math.PI * k / 6) * (0.4 + rnd() * 0.8); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.stroke(); } x.globalAlpha = 1; x.shadowBlur = 0;
      for (let i = 0; i < 110; i++) { const a = rnd() * TAU, r = (RI - 0.06 + (0.99 - RI + 0.06) * rnd()) * R; x.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.6})`; x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, 0.7 + rnd() * 1.5, 0, TAU); x.fill(); } }); // sparkles
    const mist = canvasTex(N / 2, (x, w) => { const c = w / 2, R = w / 2 * 0.985, rnd = prng(23); x.translate(c, c);
      const g = x.createRadialGradient(0, 0, 0.42 * R, 0, 0, R); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.45, 'rgba(255,255,255,0.55)'); g.addColorStop(0.62, 'rgba(255,255,255,0.28)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill();
      for (let i = 0; i < 40; i++) { const a = rnd() * TAU, r = (0.5 + 0.4 * rnd()) * R, s = 8 + rnd() * 22; const q = x.createRadialGradient(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(a) * r, Math.sin(a) * r, s); q.addColorStop(0, 'rgba(255,255,255,0.22)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(Math.cos(a) * r - s, Math.sin(a) * r - s, s * 2, s * 2); } });
    return (TEX = { ring, mist }); }
  const enc = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
  function build() { const T = textures(); GEO = GEO || new THREE.RingGeometry(0.3, 1, 64, 1).rotateX(-Math.PI / 2); // 'flat' ring: uv = position / outer radius, so the textures stay centred
    const mk = (map, add) => new THREE.MeshBasicMaterial({ map, color: CFG.COL, transparent: true, opacity: 0, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
    const g = new THREE.Group(); g.name = 'lockInHalo'; g.visible = false; g.renderOrder = CFG.RENDER_ORDER;
    const ring = new THREE.Mesh(GEO, mk(T.ring, false)), mist = new THREE.Mesh(GEO, mk(T.mist, true)); ring.name = 'ring'; mist.name = 'mist'; mist.scale.set(1.12, 1, 1.12); mist.position.y = -0.01; ring.renderOrder = CFG.RENDER_ORDER + 1; mist.renderOrder = CFG.RENDER_ORDER;
    for (const m of [ring, mist]) { m.userData.noTone = true; m.frustumCulled = false; m.castShadow = m.receiveShadow = false; g.add(m); }
    g.userData = { ring, mist, a: 0, t: 0, spin: CFG.SPIN, noTone: true, lin: null }; g.scale.setScalar(CFG.R); return g; }
  // the model's axis-aligned box in the root's own metres (bind-pose mesh bounds, ink outlines skipped, the halo itself skipped). Cached on root.userData.haloFit.
  // Used to size a beast / pet halo (Dominic 7 Dec, t1214u): the same lock-in ring, radius and height scaled to that box so a Popbug gets a small one and a big beast a larger one.
  const REF_H = 1.7, REF_HEAD = 1.55; // her standing height and helmet top (the halo's original subject): R and the gap above the head are scaled from these
  const _fitV = new THREE.Vector3(), _fitS = new THREE.Vector3();
  function unit() { return (typeof Explore !== 'undefined' && Explore.on) ? (Explore.WS || 1) * ((typeof CharView !== 'undefined' && CharView.EXK) || 1) : 1; }
  function fit(root) { if (!root) return null; if (root.userData && root.userData.haloFit) return root.userData.haloFit;
    root.updateMatrixWorld(true); const halo = root.getObjectByName && root.getObjectByName('lockInHalo'), vis = halo && halo.visible; if (halo) halo.visible = false;
    const box = new THREE.Box3();
    root.traverse((o) => { if (!o.isMesh || !o.geometry || o.userData.isInk) return; for (let p = o; p && p !== root; p = p.parent) if (p.name === 'lockInHalo') return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; if (!b) return;
      for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { _fitV.set(x, y, z).applyMatrix4(o.matrixWorld); box.expandByPoint(_fitV); } });
    if (halo) halo.visible = vis; if (box.isEmpty()) return null;
    root.getWorldScale(_fitS); const sx = Math.max(1e-6, _fitS.x); root.getWorldPosition(_fitV);
    const worldH = box.max.y - box.min.y, worldW = Math.max(box.max.x - box.min.x, box.max.z - box.min.z), worldTop = box.max.y - _fitV.y;
    const sizeW = Math.max(worldH, worldW * 0.7), k = sizeW / (REF_H * unit()), worldR = CFG.R * sizeW / REF_H, worldClear = (CFG.Y - REF_HEAD) * sizeW / REF_H;
    const out = { r: worldR / sx, y: (worldTop + worldClear) / sx, h: worldTop / sx, w: worldW / sx, k, worldSize: sizeW };
    if (root.userData) root.userData.haloFit = out; return out; }
  // rig = the rig ({ root }); lock = null | 'mine' | 'fight' (CharView.isLockedIn: only while S.idle.main is an idle combat she's engaged in, or idle mining she's actually doing); linear = she is drawn in the map's overlay pass (linear output, no tone mapping)
  // size (optional): { r, y } in the root's own metres. When set, the same ring is used at that size (beasts / the Mole) and her Thread strands are not drawn on it; spin is the idle spin (no fight / mine variant).
  function tick(rig, lock, dt, linear, size) { if (!CFG.ON || !rig || !rig.root) return null; let g = rig.halo; const want = lock ? 1 : 0;
    if (!g) { if (!want) return null; g = rig.halo = build(); } if (g.parent !== rig.root) rig.root.add(g);
    const u = g.userData, R = (size && size.r > 0) ? size.r : CFG.R, Y = (size && size.y > 0) ? size.y : CFG.Y, sc = R / CFG.R;
    u.t += dt; const k = 1 - Math.exp(-dt / (want ? CFG.IN_S : CFG.OUT_S)); u.a += (want - u.a) * k; if (!want && u.a < 0.02) u.a = 0; /* (2% - gone to the eye) */
    if (!u.a) { if (g.visible) g.visible = false; return g; } g.visible = true;
    if (u.lin !== !!linear) { u.lin = !!linear; const c = new THREE.Color(CFG.COL); if (linear) c.setRGB(enc(c.r), enc(c.g), enc(c.b)); /* (the overlay pass writes linear: pre-encode so it reads as the drill halo does) */ u.ring.material.color.copy(c); u.mist.material.color.copy(c); }
    const e = u.a * u.a * (3 - 2 * u.a), pu = 1 - CFG.PULSE * 0.5 + CFG.PULSE * 0.5 * Math.sin(u.t * TAU * CFG.PULSE_HZ);
    const spinWant = (size || lock !== 'fight') ? CFG.SPIN : CFG.SPIN_FIGHT; u.spin += (spinWant - u.spin) * (1 - Math.exp(-dt * 2)); u.ring.rotation.y -= u.spin * dt; u.mist.rotation.y += u.spin * 0.6 * dt;
    u.ring.material.opacity = CFG.OP * e * pu; u.mist.material.opacity = CFG.MIST_OP * e * (0.8 + 0.2 * Math.sin(u.t * TAU * CFG.PULSE_HZ * 0.7 + 1.3));
    g.position.y = Y + Math.sin(u.t * TAU * CFG.BOB_HZ) * CFG.BOB * sc + (1 - e) * -0.08 * sc; g.scale.setScalar(R * (0.86 + 0.14 * e));
    if (!size && typeof ThreadStrands !== 'undefined') ThreadStrands.tickHalo(g, e, dt, linear); /* (thread_equip_v1: each equipped Thread rises into the halo as a light strand; children of the halo, never of her body) */ return g; }
  // a beast or pet on an idle task (Dominic 7 Dec, t1214u): the same lock-in halo, sized to the model's bounding box, only while the task is on. linear is false (they are in the map / Ledge scene, not her overlay pass).
  function tickIdle(root, on, dt, linear) { if (!root) return null; const rig = root._idleHaloRig || (root._idleHaloRig = { root, halo: null }); if (!rig.halo && root.userData && root.userData.idleHalo) rig.halo = root.userData.idleHalo;
    const g = tick(rig, on ? 'idle' : null, dt || 0, !!linear, on ? fit(root) : (root.userData && root.userData.haloFit) || null); if (root.userData) root.userData.idleHalo = rig.halo; return g; }
  function stats(rig) { if (rig && rig.isObject3D) rig = rig._idleHaloRig || { root: rig, halo: rig.userData && rig.userData.idleHalo }; const g = rig && rig.halo; if (!g) return { built: false };
    let meshes = 0, tris = 0; g.traverse((o) => { if (o.isMesh) { meshes++; tris += o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3; } });
    if (rig.root) rig.root.updateMatrixWorld(true); const sy = (rig.root && rig.root.scale.y) || 1, hc = rig.B && rig.B.headC ? rig.root.worldToLocal(rig.B.headC.getWorldPosition(new THREE.Vector3())).y : 0, top = hc, wr = new THREE.Vector3();
    if (g.parent) g.getWorldScale(wr); const fitS = rig.root && rig.root.userData && rig.root.userData.haloFit;
    return { built: true, top: +top.toFixed(3), scale: +sy.toFixed(3), visible: g.visible, alpha: +g.userData.a.toFixed(3), meshes, tris, lights: (() => { let n = 0; g.traverse((o) => { if (o.isLight) n++; }); return n; })(), y: +g.position.y.toFixed(3), r: +g.scale.x.toFixed(3), worldR: +wr.x.toFixed(3), fit: fitS || null }; }
  return { CFG, tick, tickIdle, fit, stats, build };
})();

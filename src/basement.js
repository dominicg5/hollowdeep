/* ---------- The Basement (Dominic via Art, 3 Dec 2026: basement_v3 concepts, "include the wall concept as well ... go ahead and make it") ----------
   A meadow reached from the Ledge's Skill Tree room. In that room, well away from the tree (foreground right as she walks in), a brass ladder drops into a
   cream-gold glowing hole in the floor: no stonework, no floating halo, just a flat teal rune ring on the floor round the hole. Tapping the ladder does not
   climb or sink her: a cream-gold flash carries her straight to the Basement (Dominic: "just have the character skip to the basement"). There a ladder rises
   to a glowing opening in the sky; a plain soft light shaft, no rune halo or levitating ring (Dominic: "white levitating ring above the ladder ... needs to
   go away"), and no white ring or light pool on the grass at its foot. Tapping it flashes her back up next to the Ledge hole.
   The meadow is bounded by a ring wall painted to look like a far sunset horizon (timber posts, brass brackets, a stone base course, a little peeling
   paint); she can't walk through it. Dominic: "10x the width" — MEADOW.SCALE (10) multiplies the original 17 m radius to 170 m (100x the floor area).
   Light for iPhone: unlit / toon materials, canvas textures, instanced grass / flowers / posts / rocks (grass budget stays ~today's and follows her, so
   draw cost does not grow with the area), no extra lights.
   Built into CharView's Ledge scene (src/char3d.js: makeHome / iaHome / homeTick / the home render branch); this file owns the numbers, the meshes and
   the public API:
     Basement.area()            -> 'ledge' | 'basement' (saved: S.basement = { v, area } only while she is down there)
     Basement.enter({instant})  -> cream-gold flash, then she is in the meadow (instant: switch at once); false if the Ledge isn't open / busy
     Basement.exit({instant})   -> cream-gold flash, then she is back by the Ledge hole (instant: switch at once)
     Basement.busy()            -> a fade transition is playing
   Events on window: 'hd:basement' { detail: { area, phase: 'leave' | 'switch' | 'arrive', instant } }. ---------- */
const BASEMENT_CFG = {
  V: 1,
  // colours shared by both portals (Dominic: "make the top view the same halo and color light as the basement view")
  COL: { core: 0xfff6e2, light: 0xffe9b8, gold: 0xf2c66d, rim: 0xf7d98e, teal: 0x3ff0e4, tealDeep: 0x0f6f6a, brass: 0xb8873a, brassD: 0x8e6528, brassL: 0x6a4520, wood: 0x8a5a2e, flash: '#fff1d2' },
  // the rune ring texture (one canvas, used flat on the Ledge floor only — not as a floating halo)
  RUNES: { tex: 1024, n: 30, seed: 1203 },
  // the Ledge entrance, in the Skill Tree room's frame (the Ledge home frame, metres); the tree is at SKR.tx/tz (-2.5, -8.7)
  HOLE: { x: 1.6, z: -5.6, r: 0.62, depth: 2.5, rim: 0.03, ringIn: 0.74, ringOut: 1.22, aureole: 1.7, column: 1.7, motes: 16 },
  LADDER: { w: 0.58, gap: 0.3, rail: 0.06, rung: 0.035, top: 1.15, back: -0.06 }, // shared by both ladders; top = how far the Ledge ladder stands up out of the hole; back = its offset behind the hole centre
  // Dominic, 3 Dec: "10x the width" (100x the floor area). SCALE multiplies the original radius R0; R / walkR / beastR / post count / exit foot all follow it.
  // Grass and flower *budgets* stay at the original counts (one instanced mesh each) and follow her in a scatterR disc, so draw cost stays near today's.
  SCALE: 10,
  // the meadow (its own frame, centred on the origin; the Ledge rooms are hidden while she is here)
  MEADOW: { R0: 17, R: 17 * 10, wallH: 5.4, base: 0.55, posts: 20 * 10, lanterns: 10, seg: 240, tiles: 8, walkIn: 0.95, ground: 4, grass: 700, flowers: 90, rocks: 24, crystals: 16, sky: 420, scatterR: 16.5, beastR: 17 * 10 - 4, fog: [0xf4e2b8, 55, 230], bg: 0xf4e2b8 },
  EXIT: { x: 0, z: -2.6 * 10, top: 7.6, r: 1.25, beam: 0.85, beamLift: 2.0 }, // the sky ladder's foot (scaled with the meadow) and the opening; beamLift keeps the shaft off the grass
  // her arrival spots (personal-scale, not multiplied): she stands in front of the hole / the sky ladder
  SPOT: { ledge: 0.42, meadow: 0.62 },
  // cream-gold flash only (seconds); she does not climb or sink
  CLIMB: { flashOut: 0.4, flashIn: 0.5 },
  CAM: { el: 0.3, d: 9.5, dMax: 85, far: 700, ledgeEl: 0.75, ledgeD: 12, wallPad: 1.2 },
};

const Basement = (() => {
  const C = BASEMENT_CFG, TAU = Math.PI * 2;
  let HOOK = null; // set by CharView: { go(to, opts), busy(), open() }
  function sv() { return typeof S !== 'undefined' && S ? S : null; }
  function area() { const s = sv(); return s && s.basement && s.basement.area === 'basement' ? 'basement' : 'ledge'; }
  function saveArea(a) { const s = sv(); if (!s) return; if (a === 'basement') s.basement = { v: C.V, area: 'basement' }; else delete s.basement; if (typeof save === 'function') save(); }
  function emit(area, phase, instant) { try { window.dispatchEvent(new CustomEvent('hd:basement', { detail: { area, phase, instant: !!instant } })); } catch (e) {} if (typeof BasementMap !== 'undefined' && BasementMap.sync) BasementMap.sync(); }
  function attach(h) { HOOK = h; }
  function enter(o) { return !!(HOOK && HOOK.go('basement', o || {})); }
  function exit(o) { return !!(HOOK && HOOK.go('ledge', o || {})); }
  function busy() { return !!(HOOK && HOOK.busy()); }

  // ---------- shared bits ----------
  function rnd(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  function canvasTex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
  let RUNE_TX = null;
  // the rune halo: two fine teal rings with a band of carved runes between them, a soft teal glow round everything (transparent; ring radii are fractions of the quad)
  function runeTex() { if (RUNE_TX) return RUNE_TX; const R0 = C.RUNES, N = R0.tex, r = rnd(R0.seed);
    RUNE_TX = canvasTex(N, N, (x, w) => { const c = w / 2, ro = c * 0.97, ri = c * (C.HOLE.ringIn / C.HOLE.ringOut) * 1.0, mid = (ro + ri) / 2, bh = (ro - ri) * 0.5; x.translate(c, c); x.lineCap = 'round'; x.lineJoin = 'round';
      const glowRing = (rr, lw, a) => { x.strokeStyle = `rgba(63,240,228,${a})`; x.lineWidth = lw; x.beginPath(); x.arc(0, 0, rr, 0, TAU); x.stroke(); };
      // soft band glow under everything
      { const g = x.createRadialGradient(0, 0, ri * 0.9, 0, 0, ro * 1.02); g.addColorStop(0, 'rgba(63,240,228,0)'); g.addColorStop(0.18, 'rgba(63,240,228,0.16)'); g.addColorStop(0.5, 'rgba(63,240,228,0.1)'); g.addColorStop(0.84, 'rgba(63,240,228,0.18)'); g.addColorStop(1, 'rgba(63,240,228,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, ro * 1.02, 0, TAU); x.arc(0, 0, ri * 0.9, 0, TAU, true); x.fill(); }
      x.shadowColor = 'rgba(63,240,228,0.95)'; x.shadowBlur = N * 0.012;
      glowRing(ro - N * 0.006, N * 0.006, 0.95); glowRing(ri + N * 0.006, N * 0.006, 0.95); glowRing(ro - N * 0.018, N * 0.0022, 0.6); glowRing(ri + N * 0.018, N * 0.0022, 0.6);
      // runes: 2-4 straight strokes each, on a little stave, upright to the ring
      const n = R0.n; x.strokeStyle = 'rgba(150,255,246,0.98)'; x.lineWidth = N * 0.0065;
      for (let i = 0; i < n; i++) { const a = i / n * TAU; x.save(); x.rotate(a); x.translate(0, -mid); const h = bh * 0.78, wv = h * 0.46; x.beginPath();
        const kind = Math.floor(r() * 6); x.moveTo(0, -h / 2); x.lineTo(0, h / 2); // the stave
        if (kind === 0) { x.moveTo(0, -h / 2); x.lineTo(wv, -h / 6); x.moveTo(0, -h / 8); x.lineTo(wv, h / 6); }
        else if (kind === 1) { x.moveTo(0, -h / 3); x.lineTo(wv, -h / 2); x.moveTo(0, -h / 3 + h / 3); x.lineTo(wv, -h / 6); }
        else if (kind === 2) { x.moveTo(-wv / 1.4, -h / 4); x.lineTo(wv / 1.4, h / 4); x.moveTo(wv / 1.4, -h / 4); x.lineTo(-wv / 1.4, h / 4); }
        else if (kind === 3) { x.moveTo(0, -h / 2); x.lineTo(wv, -h / 4); x.lineTo(0, 0); }
        else if (kind === 4) { x.moveTo(-wv / 1.5, -h / 2); x.lineTo(0, -h / 4); x.lineTo(wv / 1.5, -h / 2); }
        else { x.moveTo(0, -h / 6); x.lineTo(wv * 0.9, h / 2); x.moveTo(0, -h / 6); x.lineTo(-wv * 0.9, h / 2); }
        x.stroke(); x.restore(); }
      // tiny dots between some runes
      x.fillStyle = 'rgba(150,255,246,0.9)'; for (let i = 0; i < n; i++) if (i % 3 === 1) { const a = (i + 0.5) / n * TAU; x.beginPath(); x.arc(Math.sin(a) * mid, -Math.cos(a) * mid, N * 0.005, 0, TAU); x.fill(); } });
    RUNE_TX.wrapS = RUNE_TX.wrapT = THREE.ClampToEdgeWrapping; return RUNE_TX; }
  function runeRing(rOut, op) { const m = new THREE.Mesh(new THREE.PlaneGeometry(rOut * 2, rOut * 2), new THREE.MeshBasicMaterial({ map: runeTex(), transparent: true, opacity: op == null ? 1 : op, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    m.name = 'basementRunes'; m.raycast = () => {}; m.renderOrder = 3; m.castShadow = false; m.receiveShadow = false; m.userData.base = op == null ? 1 : op; return m; }
  let GLOW_TX = null;
  function glowTex() { if (GLOW_TX) return GLOW_TX; GLOW_TX = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(0.6, 'rgba(255,255,255,0.14)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }); GLOW_TX.wrapS = GLOW_TX.wrapT = THREE.ClampToEdgeWrapping; return GLOW_TX; }
  function glow(par, col, size, op, pos) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.scale.setScalar(size); if (pos) s.position.copy(pos); s.raycast = () => {}; s.renderOrder = 5; par.add(s); return s; }
  // a column of light: an open tube, bright at one end and gone at the other (additive, vertex alpha)
  function lightColumn(r0, r1, h, col, a0, fromTop) { const geo = new THREE.CylinderGeometry(r1, r0, h, 32, 6, true), P = geo.attributes.position, cl = new THREE.Color(col), cols = new Float32Array(P.count * 4);
    for (let i = 0; i < P.count; i++) { const u = (P.getY(i) + h / 2) / h, k = fromTop ? u : 1 - u; const a = a0 * Math.pow(k, 1.6); cols.set([cl.r, cl.g, cl.b, a], i * 4); } geo.setAttribute('color', new THREE.BufferAttribute(cols, 4));
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); m.raycast = () => {}; m.renderOrder = 4; m.castShadow = false; return m; }
  // drifting motes (one Points cloud)
  let MOTE_TX = null;
  function motes(n, seed, col, size) { if (!MOTE_TX) { MOTE_TX = canvasTex(32, 32, (x) => { const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); }); }
    const r = rnd(seed), geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), seeds = []; for (let i = 0; i < n; i++) seeds.push({ a: r() * TAU, rr: r(), ph: r(), sp: 0.6 + r() * 0.8 }); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ map: MOTE_TX, color: col, size, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false })); p.frustumCulled = false; p.raycast = () => {}; p.renderOrder = 6; p.userData.seeds = seeds; return p; }
  function tickMotes(p, t, R, H, y0, dir) { const P = p.geometry.attributes.position, sd = p.userData.seeds; for (let i = 0; i < sd.length; i++) { const s = sd[i], u = (t * 0.18 * s.sp + s.ph) % 1, rr = R * Math.sqrt(s.rr) * (0.55 + 0.6 * u), a = s.a + t * 0.25 * s.sp; P.setXYZ(i, Math.cos(a) * rr, y0 + dir * u * H, Math.sin(a) * rr); } P.needsUpdate = true; p.material.opacity = 0.85; }
  // boxes merged into one geometry (non-indexed), optional per-vertex colour from a y -> colour function
  function mergeBoxes(list, colFn) { const pos = [], nor = [], col = []; for (const b of list) { const g = new THREE.BoxGeometry(b[0], b[1], b[2]).toNonIndexed(); g.translate(b[3], b[4], b[5]); const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); if (colFn) { const c = colFn(P.getY(i)); col.push(c.r, c.g, c.b); } } g.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); if (colFn) geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeBoundingSphere(); return geo; }
  // a ladder between y0 and y1 (rails at +-w/2, rungs every gap from y0 + gap/2), as box specs
  function ladderBoxes(y0, y1, L) { const out = [], h = y1 - y0, w = L.w; for (const s of [-1, 1]) out.push([L.rail, h, L.rail * 0.8, s * w / 2, y0 + h / 2, 0]); for (let y = y0 + L.gap * 0.6; y < y1 - 0.08; y += L.gap) out.push([w - L.rail * 0.4, L.rung, L.rung, 0, y, 0]); return out; }
  // vertical cream-gold fade: col at the ends where the light is (yLight +- fadeLen), brass elsewhere
  function fadeToLight(base, yLight, len, dir) { const b = new THREE.Color(base), l = new THREE.Color(C.COL.core), c = new THREE.Color(); return (y) => { const u = Math.max(0, Math.min(1, dir > 0 ? (y - (yLight - len)) / len : ((yLight + len) - y) / len)); return c.copy(b).lerp(l, u * u * (3 - 2 * u)); }; }

  // ---------- the Ledge entrance (child of the Skill Tree room's group; that room's floor gets a real round hole) ----------
  // K = CharView's kit { toon, part, stoneTex }; SKR = the Skill Tree room's numbers; obs = the Ledge's walk obstacles (the hole is one)
  function buildEntrance(room, SKR, obs, K) { const H = C.HOLE, L = C.LADDER, g = new THREE.Group(); g.name = 'basementEntrance'; g.position.set(H.x, 0, H.z); room.add(g);
    carveFloor(room, SKR, H);
    // the shaft: an open tube going down from the hole (we see its inside), dark bronze near the top, warming to cream-gold light at the bottom
    { const geo = new THREE.CylinderGeometry(H.r, H.r * 0.94, H.depth, 40, 1, true), m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: shaftTex(), side: THREE.BackSide, fog: false }));
      m.position.y = -H.depth / 2; m.name = 'basementShaft'; m.castShadow = false; m.receiveShadow = false; m.raycast = () => {}; g.add(m); }
    // the light at the bottom (the portal itself) and its bloom
    { const d = new THREE.Mesh(new THREE.CircleGeometry(H.r, 40), new THREE.MeshBasicMaterial({ color: C.COL.core, fog: false })); d.rotation.x = -Math.PI / 2; d.position.y = -H.depth + 0.01; d.name = 'basementPortalLight'; g.add(d); }
    const bloom = glow(g, C.COL.light, H.r * 2.6, 1, new THREE.Vector3(0, -H.depth + 0.35, 0)), bloom2 = glow(g, C.COL.gold, H.r * 2.3, 0.5, new THREE.Vector3(0, -0.5, 0)); /* the light welling up just under the rim */
    // the ladder: brass, standing in the hole a little behind its centre, its top well up out of the floor; below about a metre down it melts into the light
    const lad = new THREE.Group(); lad.position.z = L.back; g.add(lad); lad.name = 'basementLadder';
    { const top = K.toon(C.COL.brassL), above = mergeBoxes(ladderBoxes(-0.02, L.top, L)), below = mergeBoxes(ladderBoxes(-H.depth + 0.05, 0.0, L), fadeToLight(C.COL.brassD, -H.depth + 0.05, 1.5, -1));
      const mt = K.part(lad, above, top, [0, 0, 0], null, null, { shadow: true }); mt.name = 'basementLadderTop'; for (const s of [-1, 1]) K.part(lad, new THREE.SphereGeometry(L.rail * 0.75, 10, 8), top, [s * L.w / 2, L.top, 0]);
      const mb = new THREE.Mesh(below, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); mb.name = 'basementLadderDeep'; lad.add(mb); }
    // the bright gold rim, the floor aureole (the sky opening's colour), the flat teal rune ring, the column of light and the motes
    { const rim = new THREE.Mesh(new THREE.TorusGeometry(H.r + H.rim * 0.4, H.rim, 8, 56), new THREE.MeshBasicMaterial({ color: C.COL.rim, fog: false })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.004; rim.name = 'basementRim'; rim.castShadow = false; g.add(rim); }
    const aur = new THREE.Mesh(new THREE.RingGeometry(H.r * 0.98, H.aureole, 48, 1), new THREE.MeshBasicMaterial({ map: aureoleTex(H.r / H.aureole), color: C.COL.gold, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    ringUV(aur.geometry, H.aureole); aur.rotation.x = -Math.PI / 2; aur.position.y = 0.003; aur.renderOrder = 2; aur.raycast = () => {}; aur.name = 'basementAureole'; g.add(aur);
    const runes = runeRing(H.ringOut, 1); runes.rotation.x = -Math.PI / 2; runes.position.y = 0.006; g.add(runes);
    const col = lightColumn(H.r * 0.92, H.r * 1.25, H.column, C.COL.light, 0.36, false); col.position.y = H.column / 2 - 0.05; g.add(col);
    const mo = motes(H.motes, 77, C.COL.light, 0.06); g.add(mo);
    // a tap target over the hole (invisible) so tapping the light / ladder / ring all work
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(H.ringOut, H.ringOut, L.top + 0.2, 16), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = (L.top + 0.2) / 2; hit.name = 'basementHit'; g.add(hit);
    if (obs) obs.push({ x: H.x, z: H.z, r: H.r + 0.05, bsHole: true });
    const E = { g, lad, runes, aur, col, mo, bloom, bloom2, hit, cx: H.x, cz: H.z, ladZ: H.z + L.back };
    E.spot = { x: H.x, z: H.z + H.r + C.SPOT.ledge }; return E; }
  function tickEntrance(E, t) { if (!E) return; const pu = 0.5 + 0.5 * Math.sin(t * 1.9); E.runes.material.opacity = 0.82 + 0.18 * pu; E.aur.material.opacity = 0.8 + 0.15 * pu; E.col.material.opacity = 0.85 + 0.15 * Math.sin(t * 2.6);
    E.bloom.material.opacity = 0.85 + 0.12 * pu; tickMotes(E.mo, t, C.HOLE.r * 0.9, 1.6, -0.2, 1); }
  // the shaft's inside: smooth dark bronze under the rim, darkest a little way down, then warming into the cream-gold light at the bottom; faint rings + streaks so it reads as a deep round wall
  let SHAFT_TX = null;
  function shaftTex() { if (SHAFT_TX) return SHAFT_TX; const r = rnd(808); SHAFT_TX = canvasTex(256, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); /* canvas top = v 1 = the rim */
      g.addColorStop(0, '#8a6636'); g.addColorStop(0.05, '#4a3420'); g.addColorStop(0.2, '#3a2918'); g.addColorStop(0.42, '#6e522c'); g.addColorStop(0.62, '#c49e5a'); g.addColorStop(0.8, '#f3dca0'); g.addColorStop(1, '#fff6e0'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 18; i++) { const y = h * (0.06 + 0.8 * i / 18) + r() * 8; x.fillStyle = `rgba(0,0,0,${0.08 + r() * 0.08})`; x.fillRect(0, y, w, 2); x.fillStyle = `rgba(255,220,160,${0.03 + r() * 0.05})`; x.fillRect(0, y + 2, w, 1); }
      for (let i = 0; i < 40; i++) { const xx = r() * w, y0 = r() * h * 0.7, len = 30 + r() * 120; x.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,220,160'},${0.04 + r() * 0.05})`; x.fillRect(xx, y0, 1 + r() * 2, len); } });
    SHAFT_TX.wrapS = THREE.RepeatWrapping; SHAFT_TX.repeat.set(3, 1); return SHAFT_TX; }
  // soft radial falloff for an annulus (u from the inner radius out)
  const AUR = {}; function aureoleTex(k) { const key = k.toFixed(3); if (AUR[key]) return AUR[key]; const t = canvasTex(256, 4, (x, w) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.18, 'rgba(255,255,255,0.55)'); g.addColorStop(0.5, 'rgba(255,255,255,0.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, 4); }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return (AUR[key] = t); }
  function ringUV(geo, rOut) { const P = geo.attributes.position, uv = geo.attributes.uv; let rIn = 1e9; for (let i = 0; i < P.count; i++) rIn = Math.min(rIn, Math.hypot(P.getX(i), P.getY(i))); for (let i = 0; i < P.count; i++) uv.setXY(i, (Math.hypot(P.getX(i), P.getY(i)) - rIn) / (rOut - rIn), 0.5); }
  // the Skill Tree room's floor slab (its first child) gets the same slab with a round hole, same flagstone texture mapping
  function carveFloor(room, SKR, H) { const fl = room.children.find((m) => m.isMesh && m.geometry && m.geometry.type === 'BoxGeometry' && Math.abs(m.geometry.parameters.height - 0.08) < 1e-6 && m.geometry.parameters.width > 5); if (!fl) return null;
    const p = fl.geometry.parameters, xc = fl.position.x, zc = fl.position.z, W = p.width, D = p.depth, x0 = xc - W / 2, z0 = zc - D / 2, sh = new THREE.Shape();
    sh.moveTo(x0, -(z0 + D)); sh.lineTo(x0 + W, -(z0 + D)); sh.lineTo(x0 + W, -z0); sh.lineTo(x0, -z0); sh.lineTo(x0, -(z0 + D)); const hole = new THREE.Path(); hole.absarc(H.x, -H.z, H.r, 0, TAU, true); sh.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false, curveSegments: 40 }); geo.rotateX(-Math.PI / 2); geo.translate(-xc, -0.08 - fl.position.y, -zc); /* extrude z -> world y 0..0.08 -> -0.08..0 (floor top at y 0), shape y -> world -z */
    { const P = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, (P.getX(i) + W / 2) / W, 1 - (P.getZ(i) + D / 2) / D); }
    geo.computeVertexNormals(); const old = fl.geometry; fl.geometry = geo; old.dispose(); fl.name = 'skillRoomFloorHoled'; for (const ch of fl.children) if (ch.isMesh && ch.geometry === old) ch.geometry = geo; return fl; }

  // ---------- the meadow ----------
  function buildMeadow(K) { const M = C.MEADOW, X = C.EXIT, L = C.LADDER, g = new THREE.Group(); g.name = 'basementMeadow'; g.visible = false; const r = rnd(1203), obs = [];
    // sky dome (gradient, the real sky above the painted wall), sun, a few clouds
    { const geo = new THREE.SphereGeometry(M.sky, 32, 16), P = geo.attributes.position, cols = new Float32Array(P.count * 3), c = new THREE.Color(), zen = new THREE.Color(0x3f86d8), mid = new THREE.Color(0x8fc0e8), hor = new THREE.Color(0xf6e2ae);
      for (let i = 0; i < P.count; i++) { const e = Math.max(0, P.getY(i) / M.sky); if (e < 0.22) c.copy(hor).lerp(mid, e / 0.22); else c.copy(mid).lerp(zen, Math.min(1, (e - 0.22) / 0.6)); cols.set([c.r, c.g, c.b], i * 3); }
      geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); m.renderOrder = -10; m.raycast = () => {}; m.name = 'basementSky'; g.add(m); }
    const sunDir = new THREE.Vector3(-0.55, 0.62, -0.56).normalize(), sunS = M.sky / 85; glow(g, 0xfff3c4, 22 * sunS, 0.95, sunDir.clone().multiplyScalar(M.sky * 0.9)).renderOrder = -9; glow(g, 0xffffff, 7 * sunS, 1, sunDir.clone().multiplyScalar(M.sky * 0.89)).renderOrder = -9;
    { const ct = cloudTex(); for (let i = 0; i < 9; i++) { const a = r() * TAU, el = 0.16 + r() * 0.3, d = M.sky * 0.85, s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, transparent: true, opacity: 0.92, depthWrite: false, fog: false })); s.position.set(Math.cos(a) * Math.cos(el) * d, Math.sin(el) * d, Math.sin(a) * Math.cos(el) * d); const sc = (14 + r() * 14) * sunS; s.scale.set(sc, sc * 0.42, 1); s.renderOrder = -8; s.raycast = () => {}; g.add(s); } }
    // the ground: a grass disc a little past the wall, tufts and flowers (instanced), a few rocks (solid to her), teal crystals at the wall foot
    { const tx = new THREE.TextureLoader().load('assets/t_grass.webp'); tx.encoding = THREE.sRGBEncoding; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(M.R / 2.2, M.R / 2.2); tx.anisotropy = 4;
      const gm = new THREE.MeshBasicMaterial({ map: tx, color: new THREE.Color(0xd6ef9a) }); const gd = new THREE.Mesh(new THREE.CircleGeometry(M.R + M.ground, 160), gm); gd.rotation.x = -Math.PI / 2; gd.receiveShadow = true; gd.name = 'basementGround'; g.add(gd); }
    { const blade = new THREE.BufferGeometry(), v = []; for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI + 0.3, s = Math.sin(a), c = Math.cos(a), w = 0.035, h = 0.18 + (k % 2) * 0.07, lean = 0.05 * (k - 2); v.push(-c * w, 0, -s * w, c * w, 0, s * w, lean * c, h, lean * s); } blade.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); blade.computeVertexNormals();
      const tm = K.toon(0x6f9a3c, null, { side: THREE.DoubleSide }), im = new THREE.InstancedMesh(blade, tm, M.grass), o = new THREE.Object3D(), cc = new THREE.Color();
      const seeds = []; // placed in a scatterR disc around the exit ladder, then follow her (same budget as the old 17 m meadow)
      for (let i = 0; i < M.grass; i++) { let x, z; do { const a = r() * TAU, rr = Math.sqrt(r()) * M.scatterR; x = X.x + Math.cos(a) * rr; z = X.z + Math.sin(a) * rr; } while (Math.hypot(x - X.x, z - X.z) < 0.6 || Math.hypot(x, z) > M.R - 0.3); const rot = r() * TAU, s = 0.7 + r() * 0.9, sy = s * (0.8 + r() * 0.6); seeds.push({ rot, s, sy }); o.position.set(x, 0, z); o.rotation.set(0, rot, 0); o.scale.set(s, sy, s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, cc.setHSL(0.22 + r() * 0.06, 0.45 + r() * 0.15, 0.3 + r() * 0.14)); }
      im.instanceMatrix.needsUpdate = true; im.raycast = () => {}; im.castShadow = false; im.frustumCulled = false; im.name = 'basementGrass'; im.userData.seeds = seeds; g.add(im);
      const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), M.flowers), fseeds = [];
      for (let i = 0; i < M.flowers; i++) { let x, z; do { const a = r() * TAU, rr = Math.sqrt(r()) * M.scatterR; x = X.x + Math.cos(a) * rr; z = X.z + Math.sin(a) * rr; } while (Math.hypot(x - X.x, z - X.z) < 0.7 || Math.hypot(x, z) > M.R - 0.5); const s = 0.8 + r() * 0.7, y = 0.11 + r() * 0.06; fseeds.push({ s, y }); o.position.set(x, y, z); o.rotation.set(0, 0, 0); o.scale.setScalar(s); o.updateMatrix(); fl.setMatrixAt(i, o.matrix); fl.setColorAt(i, cc.set([0xf3d34a, 0xfff6e8, 0xf0a640, 0xe8e0ff][i % 4])); }
      fl.raycast = () => {}; fl.castShadow = false; fl.frustumCulled = false; fl.name = 'basementFlowers'; fl.userData.seeds = fseeds; g.add(fl); }
    { const rm = K.toon(0x6c675f), rk = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.4, 0), rm, M.rocks), o = new THREE.Object3D();
      for (let i = 0, n = 0; n < M.rocks && i < M.rocks * 8; i++) { const a = (n + r() * 0.6) / M.rocks * TAU, rr = 8 + r() * (M.R - 12), x = Math.cos(a) * rr, z = Math.sin(a) * rr; if (Math.hypot(x - X.x, z - X.z) < 5) continue; const s = 0.85 + r() * 1.0; o.position.set(x, 0.4 * s * 0.35, z); o.rotation.set(r() * 3, r() * 3, r() * 3); o.scale.set(s * 1.3, s * 0.7, s * 1.1); o.updateMatrix(); rk.setMatrixAt(n, o.matrix); obs.push({ x, z, r: 0.4 * s * 1.2 }); n++; }
      rk.instanceMatrix.needsUpdate = true; rk.castShadow = true; rk.name = 'basementRocks'; g.add(rk); }
    // the painted horizon wall: a ring facing in, a sunset field painted round it (MeshBasic: a painting, lit by nothing), on a stone base course, timber posts with brass brackets, a top beam
    const wall = new THREE.Group(); wall.name = 'basementWall'; g.add(wall);
    { const tx = wallTex(); tx.wrapS = THREE.RepeatWrapping; tx.repeat.set(M.tiles, 1); const geo = new THREE.CylinderGeometry(M.R, M.R, M.wallH - M.base, M.seg, 1, true), m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tx, side: THREE.BackSide }));
      m.position.y = M.base + (M.wallH - M.base) / 2; m.name = 'basementPaintedWall'; m.castShadow = false; wall.add(m);
      const st = K.stoneTex(1204, [118, 112, 102], 30); st.repeat.set(M.R * TAU / 2.4, 0.5); const bm = new THREE.Mesh(new THREE.CylinderGeometry(M.R - 0.02, M.R - 0.02, M.base, M.seg, 1, true), K.toon(0xffffff, st, { side: THREE.BackSide })); bm.position.y = M.base / 2; bm.name = 'basementWallBase'; wall.add(bm);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(M.R - 0.12, M.R - 0.12, 0.08, M.seg, 1, true), K.toon(0x9a9284, null, { side: THREE.BackSide })); cap.position.y = M.base + 0.02; wall.add(cap);
      const beamM = K.toon(0x5a3820), beamD = K.toon(0x462b18), brass = K.toon(C.COL.brass);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(M.R - 0.1, M.R - 0.1, 0.34, M.seg, 1, true), K.toon(0x5a3820, null, { side: THREE.BackSide })); top.position.y = M.wallH - 0.1; top.name = 'basementWallBeam'; wall.add(top);
      const lip = new THREE.Mesh(new THREE.RingGeometry(M.R - 0.24, M.R + 0.05, M.seg, 1), K.toon(0x462b18, null, { side: THREE.DoubleSide })); lip.rotation.x = -Math.PI / 2; lip.position.y = M.wallH + 0.07; wall.add(lip);
      const post = new THREE.BoxGeometry(0.34, M.wallH + 0.25, 0.28), brk = new THREE.BoxGeometry(0.42, 0.34, 0.08), band = new THREE.BoxGeometry(0.38, 0.12, 0.31);
      const pIM = new THREE.InstancedMesh(post, beamM, M.posts), bIM = new THREE.InstancedMesh(brk, brass, M.posts), dIM = new THREE.InstancedMesh(band, beamD, M.posts), gIM = new THREE.InstancedMesh(band, brass, M.posts), o = new THREE.Object3D();
      pIM.name = 'basementPosts'; bIM.name = 'basementBrackets'; dIM.name = 'basementBandsLo'; gIM.name = 'basementBandsMid';
      for (const im of [pIM, bIM, dIM, gIM]) { im.raycast = () => {}; im.frustumCulled = false; wall.add(im); }
      for (let i = 0; i < M.posts; i++) { const a = (i + 0.5) / M.posts * TAU, x = Math.cos(a), z = Math.sin(a), px = x * (M.R - 0.17), pz = z * (M.R - 0.17), ry = Math.atan2(-x, -z);
        const set = (im, lx, ly, lz) => { o.position.set(px, 0, pz); o.rotation.set(0, ry, 0); o.scale.set(1, 1, 1); o.updateMatrix(); const loc = new THREE.Matrix4().makeTranslation(lx, ly, lz); o.matrix.multiply(loc); im.setMatrixAt(i, o.matrix); };
        set(pIM, 0, (M.wallH + 0.25) / 2, 0); set(bIM, 0, M.wallH - 0.25, 0.16); set(dIM, 0, M.base + 0.25, 0); set(gIM, 0, M.wallH * 0.58, 0); }
      for (const im of [pIM, bIM, dIM, gIM]) im.instanceMatrix.needsUpdate = true;
      // a handful of lanterns (not one per post) so the far wall stays cheap
      const Ln = M.lanterns || 10; for (let i = 0; i < Ln; i++) { const a = (i + 0.5) / Ln * TAU, x = Math.cos(a), z = Math.sin(a), P = new THREE.Group(); P.position.set(x * (M.R - 0.17), 0, z * (M.R - 0.17)); P.rotation.y = Math.atan2(-x, -z); wall.add(P);
        const ln = new THREE.Group(); ln.position.set(0.0, 2.4, 0.36); P.add(ln); K.part(ln, new THREE.BoxGeometry(0.05, 0.05, 0.3), beamD, [0, 0.32, -0.12]); K.part(ln, new THREE.BoxGeometry(0.16, 0.24, 0.16), K.toon(0x2e2a26), [0, 0.06, 0]); const lg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.17, 0.12), new THREE.MeshBasicMaterial({ color: 0xffd98a })); lg.position.y = 0.06; ln.add(lg); glow(ln, 0xffc86a, 0.9, 0.55, new THREE.Vector3(0, 0.06, 0.02)); } }
    // teal crystal clusters at the wall foot (as in the wall concept)
    { const cm = new THREE.MeshBasicMaterial({ color: 0x46e6d6 }), cg = new THREE.ConeGeometry(0.07, 0.3, 5); for (let i = 0; i < M.crystals; i++) { const a = r() * TAU, rr = M.R - 0.55 - r() * 0.5, cl = new THREE.Group(); cl.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr); g.add(cl); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(cg, cm); m.position.set((r() - 0.5) * 0.18, 0.12, (r() - 0.5) * 0.18); m.rotation.set((r() - 0.5) * 0.7, 0, (r() - 0.5) * 0.7); m.scale.setScalar(0.7 + r() * 0.7); cl.add(m); } glow(cl, 0x5ff6e6, 0.7, 0.35, new THREE.Vector3(0, 0.15, 0)); } }
    // the exit: a tall ladder up to a glowing opening in the sky, a plain soft light shaft (no rune halo, no ring, no light pool on the grass)
    const ex = new THREE.Group(); ex.position.set(X.x, 0, X.z); ex.name = 'basementExit'; g.add(ex);
    { const mat = K.toon(C.COL.brassL), lad = new THREE.Group(); lad.name = 'basementSkyLadder'; ex.add(lad); const yF = X.top - 1.6; K.part(lad, mergeBoxes(ladderBoxes(0, yF, L)), mat, [0, 0, 0]);
      const up = new THREE.Mesh(mergeBoxes(ladderBoxes(yF, X.top + 0.05, L), fadeToLight(C.COL.brassL, X.top + 0.05, 1.6, 1)), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); lad.add(up); }
    const disc = glow(ex, C.COL.core, X.r * 2.4, 0.9, new THREE.Vector3(0, X.top, 0)); disc.name = 'basementSkyOpening'; disc.material.depthWrite = false;
    const sBloom = glow(ex, C.COL.light, X.r * 3.0, 0.4, new THREE.Vector3(0, X.top, 0));
    const lift = X.beamLift || 2, beamH = X.top - lift - 0.1, beam = lightColumn(X.beam * 0.7, X.beam * 1.05, beamH, C.COL.light, 0.14, true); beam.position.y = lift + beamH / 2; beam.name = 'basementSkyBeam'; ex.add(beam);
    const smo = motes(22, 91, C.COL.light, 0.08); ex.add(smo);
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 3.2, 12), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 1.6; hit.name = 'basementExitHit'; ex.add(hit);
    obs.push({ x: X.x, z: X.z, r: 0.3, bsLadder: true });
    const walkR = M.R - M.walkIn, Mo = { g, wall, ex, sBloom, beam, smo, disc, hit, obs, walkR, R: M.R, beastR: M.beastR, fog: new THREE.Fog(M.fog[0], M.fog[1], M.fog[2]), bg: new THREE.Color(M.bg), ladZ: X.z };
    Mo.spot = { x: X.x, z: X.z + C.SPOT.meadow }; return Mo; }
  function tickMeadow(Mo, t, gnd) { if (!Mo) return; const pu = 0.5 + 0.5 * Math.sin(t * 1.9); Mo.sBloom.material.opacity = 0.38 + 0.1 * pu; Mo.beam.material.opacity = 0.75 + 0.15 * Math.sin(t * 2.3); tickMotes(Mo.smo, t, 0.7, C.EXIT.top - (C.EXIT.beamLift || 2) - 0.4, (C.EXIT.beamLift || 2), 1); if (gnd) tickScatter(Mo, gnd.x, gnd.z); }
  // keep the grass / flower budget around her (a disc of radius scatterR, same density as the original 17 m meadow)
  function tickScatter(Mo, px, pz) { const M = C.MEADOW, X = C.EXIT, o = new THREE.Object3D(), rad = M.scatterR, lim = M.R - 0.3;
    const recyc = (im, kind, far) => { if (!im) return; const sd = im.userData.seeds; let moved = 0;
      for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, o.matrix); const x0 = o.matrix.elements[12], z0 = o.matrix.elements[14]; if (Math.hypot(x0 - px, z0 - pz) < far) continue;
        let x, z, k = 0; do { const a = Math.random() * TAU, rr = rad * (0.25 + Math.random() * 0.75); x = px + Math.cos(a) * rr; z = pz + Math.sin(a) * rr; } while ((Math.hypot(x - X.x, z - X.z) < 0.6 || Math.hypot(x, z) > lim) && ++k < 8);
        if (k >= 8) continue; const s = sd && sd[i]; o.position.set(x, kind === 'fl' ? (s && s.y || 0.12) : 0, z);
        if (kind === 'fl') { o.rotation.set(0, 0, 0); o.scale.setScalar(s && s.s || 1); } else { o.rotation.set(0, s && s.rot || 0, 0); o.scale.set(s && s.s || 1, s && s.sy || 1, s && s.s || 1); }
        o.updateMatrix(); im.setMatrixAt(i, o.matrix); moved++; }
      if (moved) im.instanceMatrix.needsUpdate = true; };
    recyc(Mo.g.getObjectByName('basementGrass'), 'gr', rad * 1.2); recyc(Mo.g.getObjectByName('basementFlowers'), 'fl', rad * 1.2); }
  let CLOUD_TX = null;
  function cloudTex() { if (CLOUD_TX) return CLOUD_TX; const r = rnd(55); CLOUD_TX = canvasTex(256, 128, (x, w, h) => { for (let i = 0; i < 16; i++) { const cx = 40 + r() * 176, cy = 60 + (r() - 0.3) * 30, rr = 18 + r() * 30, g = x.createRadialGradient(cx, cy, 0, cx, cy, rr); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.6, 'rgba(255,250,240,0.55)'); g.addColorStop(1, 'rgba(255,250,240,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); } x.globalCompositeOperation = 'source-atop'; const sh = x.createLinearGradient(0, 40, 0, 110); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(214,180,150,0.45)'); x.fillStyle = sh; x.fillRect(0, 0, w, h); }); CLOUD_TX.wrapS = CLOUD_TX.wrapT = THREE.ClampToEdgeWrapping; return CLOUD_TX; }
  // one tile of the painted wall: a sunset field (sky, sun, clouds, far purple mountains, a tree line, green fields), brush streaks, plank seams, peeling paint low down
  let WALL_TX = null;
  function wallTex() { if (WALL_TX) return WALL_TX; const r = rnd(4242), W = 2048, H = 640; WALL_TX = canvasTex(W, H, (x) => {
      const hz = H * 0.6; // the painted horizon
      { const g = x.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, '#6f7fb8'); g.addColorStop(0.28, '#c99a86'); g.addColorStop(0.62, '#f2a65a'); g.addColorStop(0.9, '#ffd27a'); g.addColorStop(1, '#ffe7a6'); x.fillStyle = g; x.fillRect(0, 0, W, hz + 4); }
      // the sun, low, with a warm bloom
      { const sx = W * 0.58, sy = hz - H * 0.05, g = x.createRadialGradient(sx, sy, 0, sx, sy, H * 0.55); g.addColorStop(0, 'rgba(255,240,190,0.95)'); g.addColorStop(0.12, 'rgba(255,214,120,0.7)'); g.addColorStop(0.45, 'rgba(255,170,80,0.25)'); g.addColorStop(1, 'rgba(255,160,80,0)'); x.fillStyle = g; x.fillRect(0, 0, W, hz); x.fillStyle = '#ffe7a8'; x.beginPath(); x.arc(sx, sy, H * 0.1, 0, Math.PI * 2); x.fill(); }
      // painted clouds: soft lumps, lit from below
      for (let i = 0; i < 14; i++) { const cx = r() * W, cy = H * (0.1 + r() * 0.3), n = 5 + Math.floor(r() * 5); for (let k = 0; k < n; k++) { const px = cx + (k - n / 2) * 34 + r() * 20, py = cy + (r() - 0.5) * 14, rr = 26 + r() * 30, g = x.createRadialGradient(px, py - rr * 0.3, 0, px, py, rr); g.addColorStop(0, 'rgba(255,236,200,0.85)'); g.addColorStop(0.7, 'rgba(244,176,130,0.55)'); g.addColorStop(1, 'rgba(240,160,120,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(px, py, rr * 1.4, rr * 0.6, 0, 0, Math.PI * 2); x.fill(); } }
      // mountain ranges, far (hazy violet) to near (dusky)
      const range = (base, amp, col, seed, rough) => { const q = rnd(seed); x.fillStyle = col; x.beginPath(); x.moveTo(0, hz + 4); let y = base; for (let X0 = 0; X0 <= W; X0 += 16) { y += (q() - 0.5) * rough; y = Math.max(base - amp, Math.min(base + amp * 0.3, y)); const pk = Math.sin(X0 / W * Math.PI * 2 * 3 + seed) * amp * 0.45; x.lineTo(X0, y - pk); } x.lineTo(W, hz + 4); x.closePath(); x.fill(); };
      range(hz - H * 0.13, H * 0.1, '#b48aa0', 11, 18); range(hz - H * 0.07, H * 0.08, '#8f6f8f', 23, 22); range(hz - H * 0.025, H * 0.04, '#6f6a6e', 37, 14);
      // the far fields, a tree line, nearer fields
      { const g = x.createLinearGradient(0, hz, 0, H); g.addColorStop(0, '#a9b860'); g.addColorStop(0.3, '#7ea446'); g.addColorStop(1, '#4f8a34'); x.fillStyle = g; x.fillRect(0, hz, W, H - hz); }
      for (let i = 0; i < 90; i++) { const tx = r() * W, ty = hz + 2 + r() * 8, th = 10 + r() * 22; x.fillStyle = r() < 0.5 ? '#3f5f34' : '#4d6b3a'; x.beginPath(); x.moveTo(tx, ty - th); x.lineTo(tx - th * 0.28, ty + 2); x.lineTo(tx + th * 0.28, ty + 2); x.closePath(); x.fill(); }
      for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(${r() < 0.5 ? '200,210,110' : '70,120,50'},0.25)`; x.lineWidth = 2 + r() * 4; const yy = hz + 20 + r() * (H - hz - 30); x.beginPath(); x.moveTo(0, yy); x.bezierCurveTo(W * 0.3, yy + (r() - 0.5) * 30, W * 0.7, yy + (r() - 0.5) * 30, W, yy); x.stroke(); }
      // brush streaks (painted look), then plank seams and weathering drips
      for (let i = 0; i < 260; i++) { const px = r() * W, py = r() * H, len = 30 + r() * 120; x.strokeStyle = `rgba(${r() < 0.5 ? '255,240,210' : '60,40,30'},${0.03 + r() * 0.05})`; x.lineWidth = 2 + r() * 6; x.beginPath(); x.moveTo(px, py); x.lineTo(px + len, py + (r() - 0.5) * 8); x.stroke(); }
      for (let px = 0; px < W; px += W / 16) { x.fillStyle = 'rgba(40,24,14,0.35)'; x.fillRect(px, 0, 3, H); x.fillStyle = 'rgba(255,240,210,0.08)'; x.fillRect(px + 3, 0, 2, H); }
      for (let i = 0; i < 40; i++) { const px = r() * W, py = r() * H * 0.3, len = 30 + r() * 120; const g = x.createLinearGradient(0, py, 0, py + len); g.addColorStop(0, 'rgba(70,50,40,0.22)'); g.addColorStop(1, 'rgba(70,50,40,0)'); x.fillStyle = g; x.fillRect(px, py, 2 + r() * 3, len); }
      // peeling paint low down: patches of grey plaster / stone showing through
      for (let i = 0; i < 7; i++) { const px = r() * W, py = H - 14 - r() * 70, rw = 22 + r() * 60, rh = 10 + r() * 22; x.fillStyle = '#9b958a'; x.beginPath(); for (let k = 0; k <= 14; k++) { const a = k / 14 * Math.PI * 2, rr = 0.7 + r() * 0.35; x.lineTo(px + Math.cos(a) * rw * rr, py + Math.sin(a) * rh * rr); } x.closePath(); x.fill(); x.strokeStyle = 'rgba(240,235,220,0.5)'; x.lineWidth = 2; x.stroke(); x.fillStyle = 'rgba(70,64,58,0.35)'; for (let k = 0; k < 6; k++) x.fillRect(px - rw * 0.5 + r() * rw, py - rh * 0.3 + r() * rh * 0.6, 10 + r() * 20, 3); } });
    return WALL_TX; }

  return { CFG: C, area, saveArea, emit, attach, enter, exit, busy, buildEntrance, tickEntrance, buildMeadow, tickMeadow, runeTex, get hooked() { return !!HOOK; } };
})();

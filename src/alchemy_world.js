/* ---------- ALCHEMY circles on the map (levels v2 §3-5): Craft / Coat / Fire circles and anchors are DRAPED meshes (a 0.25 m grid clipped to the circle, each vertex at the highest of 5 M3.meshH samples + 4 cm, polygonOffset, unlit,
   no depth write), textured with Art's approved circle tiers (alchemy_style_v1: Chalk v3, Bound, Prime; anchors the Teleport type circle). The look follows her Alchemy level at cast (V1-V13 radius 1.2 -> 1.8 m); Bound and up turn slowly.
   A Super is a rim curtain at its radius (192 segments on a +1.5 m copy of the ground) plus Art's Super I / II circle as the sky sigil 40 m up. Cast: rings scale out in 0.6 s (craft) / the rim fades in over 1.5 s (Super). At 0 / dismiss: fade 0.4 s.
   TEMP until Art draws them (ART_NEEDS.md): per-step layers L0-L5, role centre sigils on Chalk, the curtain texture (a code gradient in the type colour), the anchor beacon. Only the picture: Alchemy (src/alchemy.js) owns the state.
   API: tick(dt) (Explore.tick calls it) clear() | state() for tests. ---------- */
const AlchemyWorld = (() => {
  const C = ALCHEMY_CFG, A = C.ART, MESH = {}, TEX = {}; let grp = null, t = 0;
  const ok = () => typeof THREE !== 'undefined' && typeof M3 !== 'undefined' && M3.scene && typeof Explore !== 'undefined' && Explore.on && typeof Alchemy !== 'undefined';
  const WS = () => Explore.WS || 6.35, H = (x, y) => (M3.meshH ? M3.meshH(x, y) : 0);
  function tex(k) { if (TEX[k]) return TEX[k]; const tx = new THREE.TextureLoader().load(A.CIRCLE.replace('{k}', k)); if (THREE.sRGBEncoding) tx.encoding = THREE.sRGBEncoding; tx.center.set(0.5, 0.5); return (TEX[k] = tx); }
  function curtainTex(col) { const k = 'cur' + col; if (TEX[k]) return TEX[k]; const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 128, 0, 0); g.addColorStop(0, col); g.addColorStop(0.15, col + 'cc'); g.addColorStop(1, col + '00'); x.fillStyle = g; x.fillRect(0, 0, 4, 128); const tx = new THREE.CanvasTexture(c); return (TEX[k] = tx); }
  const mat = (map, opt) => new THREE.MeshBasicMaterial(Object.assign({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false, side: THREE.DoubleSide, opacity: 0 }, opt || {}));
  // the drape: a square grid of CELL_M cells over the circle, heights from the terrain once at cast
  function drape(x, y, rM) { const w = WS(), r = rM * w, n = Math.max(4, Math.ceil(2 * rM / C.PLACE.CELL_M)), g = new THREE.PlaneGeometry(2 * r, 2 * r, n, n), p = g.attributes.position, lift = C.PLACE.LIFT_M * w, s = C.PLACE.CELL_M * w * 0.5;
    g.rotateX(-Math.PI / 2); for (let i = 0; i < p.count; i++) { const vx = x + p.getX(i), vz = y + p.getZ(i); const h = Math.max(H(vx, vz), H(vx + s, vz), H(vx - s, vz), H(vx, vz + s), H(vx, vz - s)); p.setX(i, vx); p.setY(i, h + lift); p.setZ(i, vz); }
    p.needsUpdate = true; g.computeBoundingSphere(); return g; }
  function rim(x, y, R, Hm) { const w = WS(), N = C.SUPER.SEG, pos = [], uv = [], idx = [], lift = C.SUPER.LIFT_M * w, h = Hm * w;
    for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, px = x + Math.cos(a) * R * w, pz = y + Math.sin(a) * R * w; let g = 0; for (let k = -3; k <= 3; k++) { const b = a + k * 0.004; g += H(x + Math.cos(b) * R * w, y + Math.sin(b) * R * w); } g = g / 7 + lift;
      pos.push(px, g, pz, px, g + h, pz); uv.push(i / N * 24, 0, i / N * 24, 1); if (i < N) { const j = i * 2; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeBoundingSphere(); return geo; }
  const key = (q) => [q.role, q.x, q.y, q.cast, q.rank, q.L, q.rid].join('|');
  const tierTex = (q) => (q.role === 'super' ? A.TIER_TEX[3 + (q.rank || 0)] : A.TIER_TEX[Math.min(2, q.L >= 55 ? 2 : q.L >= 25 ? 1 : 0)]); // the look follows her level at cast (levels v2 §3)
  function build(q) { const o = { q, k: key(q), born: t, dying: null, parts: [] }, col = C.COL[(Alchemy.recipe(q.rid) || {}).t] || C.COL.Lumen;
    if (q.role === 'super') { const R = Alchemy.radiusOf(q), Hm = C.SUPER.CURTAIN_M[q.rank || 0]; const m1 = new THREE.Mesh(rim(q.x, q.y, R, Hm), mat(curtainTex(col), { blending: THREE.AdditiveBlending, polygonOffset: false })); m1.renderOrder = 5; m1.frustumCulled = false;
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(C.SUPER.SIGIL_M * WS(), C.SUPER.SIGIL_M * WS()), mat(tex(tierTex(q)), { blending: THREE.AdditiveBlending, polygonOffset: false })); sg.rotation.x = -Math.PI / 2; sg.position.set(q.x, H(q.x, q.y) + C.SUPER.SIGIL_UP_M * WS(), q.y); sg.renderOrder = 5;
      o.parts.push({ m: m1, op: 0.55 }, { m: sg, op: 0.85, spin: 240 }); }
    else { const rM = q.role === 'teleport' ? C.ANCHOR.R_M : Alchemy.radiusOf(q), tk = q.role === 'teleport' ? A.TYPE_TEX.teleport : tierTex(q), tx = tex(tk).clone(); tx.needsUpdate = true; tx.center.set(0.5, 0.5);
      const m = new THREE.Mesh(drape(q.x, q.y, rM), mat(tx)); m.renderOrder = 4; const sp = q.role === 'teleport' ? 0 : C.LOOK.SPIN_S[tk === 'chalk_v3' ? 'chalk' : tk] || 0; o.parts.push({ m, op: 1, spin: sp, tx, scale: q.role !== 'teleport' }); }
    for (const p of o.parts) grp.add(p.m); return o; }
  function kill(o) { for (const p of o.parts) { grp.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); if (p.tx) p.tx.dispose(); } }
  function want() { const L = Alchemy.circles().map((q) => q); for (const a of Alchemy.anchors()) L.push({ role: 'teleport', x: a.x, y: a.y, slot: a.slot, L: 25 }); return L; }
  let syncT = 0;
  function tick(dt) { if (!ok()) { if (grp) grp.visible = false; return; } dt = Math.min(0.1, dt || 0.016); t += dt; if (!grp) { grp = new THREE.Group(); grp.name = 'alchemyCircles'; } if (grp.parent !== M3.scene) M3.scene.add(grp); grp.visible = true;
    if ((syncT -= dt) <= 0) { syncT = 0.25; const W = want(), keys = new Set(W.map(key)); for (const k of Object.keys(MESH)) if (!keys.has(k) && MESH[k].dying == null) MESH[k].dying = t; for (const q of W) { const k = key(q); if (!MESH[k]) MESH[k] = build(q); else MESH[k].dying = null; } }
    const low = Alchemy.lum() < Alchemy.cap() * 0.1 && Alchemy.circles().length > 0; // lit but about to collapse: the glow flickers (levels v2 §3.4)
    for (const k of Object.keys(MESH)) { const o = MESH[k], age = t - o.born, fade = o.dying != null ? 1 - (t - o.dying) / 0.4 : 1; if (fade <= 0) { kill(o); delete MESH[k]; continue; }
      for (const p of o.parts) { const inK = o.q.role === 'super' ? Math.min(1, age / 1.5) : Math.min(1, age / 0.6), fl = low && o.q.role !== 'teleport' ? 0.75 + 0.25 * Math.sin(t * 23) : 1;
        p.m.material.opacity = p.op * Math.min(inK, fade) * fl; if (p.scale) { const s = 0.15 + 0.85 * inK; p.m.scale.set(s, 1, s); p.m.position.set(o.q.x * (1 - s), 0, o.q.y * (1 - s)); }
        if (p.spin) { if (p.tx) p.tx.rotation = t / p.spin * Math.PI * 2; else p.m.rotation.z = t / p.spin * Math.PI * 2; } } } }
  function clear() { for (const k of Object.keys(MESH)) { kill(MESH[k]); delete MESH[k]; } }
  const state = () => Object.values(MESH).map((o) => ({ role: o.q.role, dying: o.dying != null, op: o.parts[0] ? o.parts[0].m.material.opacity : 0 }));
  return { tick, clear, state };
})();

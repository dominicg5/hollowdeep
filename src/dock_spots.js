/* ---------- DockSpots (GD-118 / t1067u): soft, lightly pulsing lights on the very edge of the dock planks, shown only while she stands on that site (data: DOCK_SPOTS_CFG).
   The look is 3D emissive sprites in the map scene (shared materials, depthTest on, no PointLights, no per-frame allocation) so planks, posts and her body hide them.
   Invisible HTML hit targets (no painted glow) keep the same tap-to-select size and behaviour. A tap walks her to `stand` (Explore.goTo) and, on arrival, starts
   the live fishing sequence (Fishing.startActive). Lights hide in fish view, while the map is off, and when one is behind the camera or off screen.
   API: list(), tap(id), here(), pending(), covered(). ---------- */
const DockSpots = (() => {
  const C = DOCK_SPOTS_CFG; let L = null, sig = '', want = null, last = null; const SHOWN = new Map();
  let lay = { ox: 0, oy: 0, vw: 0, vh: 0, t: 0 }, camSig = '', coverAt = new Map();
  // 3D sprites (the visible lights): one shared halo + core material, a reused pool, no new objects or vectors in the frame loop
  let grp = null, haloMat = null, coreMat = null, tex = null; const POOL = new Map();
  const rgb = () => (C.COL || '120,236,214').split(',').map((n) => (+n || 0) / 255);
  function texGlow() { if (tex) return tex; if (typeof THREE === 'undefined') return null; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,250,1)'); r.addColorStop(0.32, 'rgba(255,255,255,0.85)'); r.addColorStop(0.62, 'rgba(255,255,255,0.22)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64); tex = new THREE.CanvasTexture(c); tex.needsUpdate = true; return tex; }
  function mats() { if (haloMat || typeof THREE === 'undefined') return; const t = texGlow(), col = rgb();
    haloMat = new THREE.SpriteMaterial({ map: t, color: new THREE.Color(col[0], col[1], col[2]), transparent: true, depthTest: true, depthWrite: false, toneMapped: false, fog: false, opacity: C.ALPHA[0], blending: THREE.NormalBlending });
    coreMat = new THREE.SpriteMaterial({ map: t, color: new THREE.Color(0.95, 1, 0.98), transparent: true, depthTest: true, depthWrite: false, toneMapped: false, fog: false, opacity: C.CORE_ALPHA[0], blending: THREE.NormalBlending }); }
  function group() { if (grp && grp.parent) return grp; if (typeof M3 === 'undefined' || !M3.scene || typeof THREE === 'undefined') return null; mats();
    if (!grp) { grp = new THREE.Group(); grp.name = 'dockSpots'; grp.matrixAutoUpdate = true; } M3.scene.add(grp); return grp; }
  function sprite(id) { let o = POOL.get(id); if (o) return o; const g = group(); if (!g) return null;
    const halo = new THREE.Sprite(haloMat), core = new THREE.Sprite(coreMat); for (const s of [halo, core]) { s.frustumCulled = false; s.renderOrder = 0; s.castShadow = false; s.receiveShadow = false; g.add(s); }
    core.renderOrder = 1; o = { halo, core, id }; POOL.set(id, o); return o; }
  function hide3d() { for (const o of POOL.values()) { o.halo.visible = false; o.core.visible = false; } if (grp) grp.visible = false; }
  // invisible HTML hit targets only (the painted CSS glow is gone: it drew through her and the dock). Same TAP_PX, pointer-events, and click path.
  const css = () => `#dockSpots{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:${C.Z};overflow:hidden}
#dockSpots .ds{position:absolute;left:0;top:0;width:${C.TAP_PX}px;height:${C.TAP_PX}px;margin:-${C.TAP_PX / 2}px 0 0 -${C.TAP_PX / 2}px;border-radius:50%;pointer-events:auto;touch-action:manipulation;-webkit-tap-highlight-color:transparent;cursor:pointer;will-change:transform;background:transparent}`;

  // a fire under a dock-spot hit target wins: do not swallow the pointer (the canvas then walks her to the fire and opens cooking)
  function canvasXY(e) { const cv = (typeof M3 !== 'undefined' && M3.renderer && M3.renderer.domElement) || document.getElementById('city3d') || document.getElementById('cityCanvas'); if (!cv) return null; const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function fireTap(e) { if (typeof Cooking === 'undefined') return false; const p = canvasXY(e); if (!p) return false; return (Cooking.hitCamp && Cooking.hitCamp(p[0], p[1]) >= 0) || (Cooking.nearCamp && !!Cooking.nearCamp(p[0], p[1])); }
  function cookTap(e) { const p = canvasXY(e); if (!p || !fireTap(e)) return false; if (typeof Explore !== 'undefined' && Explore.tap) Explore.tap(p[0], p[1]); return true; }
  function layer() { if (L && L.isConnected) return L; const host = document.getElementById('cityWrap'); if (!host) return null;
    if (!document.getElementById('dockSpotsCss')) { const s = document.createElement('style'); s.id = 'dockSpotsCss'; s.textContent = css(); document.head.appendChild(s); }
    L = document.createElement('div'); L.id = 'dockSpots'; L.setAttribute('aria-hidden', 'false'); host.appendChild(L);
    L.addEventListener('pointerdown', (e) => { const d = e.target.closest('.ds'); if (!d) return; if (fireTap(e)) return; e.stopPropagation(); }, true);
    L.addEventListener('click', (e) => { const d = e.target.closest('.ds'); if (!d) return; e.stopPropagation(); e.preventDefault(); if (cookTap(e)) return; tap(d.dataset.id); }, true);
    return L; }
  const fishing = () => { try { return !!((Fishing.active && Fishing.active()) || (Fishing.idleMain && Fishing.idleMain())); } catch (e) { return false; } };
  // the site she is on and its spots, in world (map) coordinates
  function here() { if (!C.ON || typeof Explore === 'undefined' || !Explore.on || typeof Fishing === 'undefined' || typeof M3 === 'undefined' || !M3.project) return null;
    const w = Fishing.where(); if (!w) return null; const R = C.SITES[w.site]; if (!R) return null; if (C.HIDE_WHEN.includes('fishing') && fishing()) return null;
    if (R.dock) { if (typeof FishDocks === 'undefined') return null; const d = (FishDocks.list() || [])[w.dock]; if (!d) return null;
      return { site: w.site, dock: w.dock, spots: R.SPOTS.map((s) => { const ev = s.edge || s.stand, hy = (FishDocks.localH(ev[0], ev[1]) || FishDocks.localH(s.stand[0], s.stand[1]) || 0) + (R.RING_LIFT || 0.06), p = FishDocks.world(d, ev[0], ev[1], hy), q = FishDocks.world(d, s.stand[0], s.stand[1], 0); const at = FishDocks.world(d, (s.at || ev)[0], (s.at || ev)[1], 0); return { id: w.dock + ':' + s.id, wx: p[0], wh: p[1], wy: p[2], sx: q[0], sy: q[2], ax: at[0], ay: at[2] }; }) }; }
    return null; }
  function clear() { if (L) L.innerHTML = ''; sig = ''; SHOWN.clear(); hide3d(); }
  // ---- the fishing vantage: when Fishing.active() starts, Explore eases the camera into DOCK_SPOTS_CFG.VANTAGE[site]. Orbit and zoom stay on that fish-view look-at (they do not fall back to the character). When fishing stops it eases back out
  let VK = '', VC = null;
  function drive() { if (typeof Explore === 'undefined' || !Explore.vantage || !C.VANTAGE) return; let a = null; try { a = Explore.on && typeof Fishing !== 'undefined' ? Fishing.active() : null; } catch (e) { a = null; }
    if (!a) { if (VC || (Explore.vantageReleased && Explore.vantageReleased()) || Explore.vantageOn()) { Explore.vantage(null); VC = null; VK = ''; } return; }
    if (Explore.vantageReleased && Explore.vantageReleased()) return; // a leftover release (older builds): do not lock the camera back onto the vantage
    const R = C.VANTAGE.sites[a.site] || C.VANTAGE.default, k = a.site + '|' + a.dock;
    if (k !== VK || !VC) { VK = k; let yaw = null; if (R.aim === 'dock' && typeof FishDocks !== 'undefined') { const d = (FishDocks.list() || [])[a.dock]; if (d) yaw = Math.atan2(d.Ux, d.Uy); }
      if (yaw == null) { const G = typeof CharView !== 'undefined' && CharView.st ? CharView.st.gnd : null; yaw = G ? G.face : 0; } VC = { yaw }; }
    Object.assign(VC, { ease: C.VANTAGE.ease }, R); if (R.bobber && R.bobber.layer) { let top = null; try { const bd = CreviceMist.band(), ly = bd && bd.layers.find((q) => q.id === R.bobber.layer); top = ly ? ly.top : bd ? bd.cloudTop : null; } catch (e) { top = null; } VC.bobber = Object.assign({}, R.bobber, top != null ? { y: top } : { drop: 47 }); }
    Explore.vantage(VC); }
  // a ring hidden when the dock's own planks stand between the camera and it
  function covered(s) { if (!C.HIDE_BEHIND || typeof FishDocks === 'undefined' || !FishDocks.ray || typeof M3 === 'undefined' || !M3.st || !M3.st.camOv) return false; const P = M3.st.camOv.P, dx = s.wx - P.x, dy = s.wh - P.y, dz = s.wy - P.z, L = Math.hypot(dx, dy, dz) || 1;
    try { return !!FishDocks.ray(P.x, P.y, P.z, dx / L, dy / L, dz / L, L - 4); } catch (e) { return false; } }
  // the canvas-to-layer offset is stable unless the layout changes; getBoundingClientRect every frame was forcing a layout on iPhone
  function layout(el) { const vw = el.clientWidth, vh = el.clientHeight; if (lay.t && lay.vw === vw && lay.vh === vh && (performance.now() - lay.t) < 500) return lay;
    const cv = document.getElementById('city3d'), cr = cv ? cv.getBoundingClientRect() : null, lr = el.getBoundingClientRect();
    lay = { ox: cr ? cr.left - lr.left : 0, oy: cr ? cr.top - lr.top : 0, vw, vh, t: performance.now() }; return lay; }
  function camMoved() { const P = M3.st && M3.st.camOv && M3.st.camOv.P; if (!P) return true; const k = (P.x * 2 | 0) + ',' + (P.y * 2 | 0) + ',' + (P.z * 2 | 0); if (k === camSig) return false; camSig = k; return true; }
  if (typeof addEventListener === 'function') addEventListener('resize', () => { lay.t = 0; }, { passive: true });
  function frame() { requestAnimationFrame(frame); try { drive(); } catch (e) {} let H = null; try { H = here(); } catch (e) { H = null; }
    const el = H || L ? layer() : null; if (!el) { hide3d(); return; } if (!H) { if (sig) { el.innerHTML = ''; sig = ''; SHOWN.clear(); coverAt.clear(); } hide3d(); return; }
    const box = layout(el), vw = box.vw, vh = box.vh, ox = box.ox, oy = box.oy, moved = camMoved(), on = [], seen = new Set();
    const u = 0.5 + 0.5 * Math.sin((performance.now() / 1000) * Math.PI * 2 / (C.PULSE_S || 3.2)), WS = (typeof Explore !== 'undefined' && Explore.WS) || 6.35, sH = (C.RING_PX[1] / 68) * WS * (0.92 + 0.16 * u), sC = (C.RING_PX[0] / 68) * WS * (0.92 + 0.16 * u);
    if (haloMat) haloMat.opacity = C.ALPHA[0] + (C.ALPHA[1] - C.ALPHA[0]) * u; if (coreMat) coreMat.opacity = C.CORE_ALPHA[0] + (C.CORE_ALPHA[1] - C.CORE_ALPHA[0]) * u;
    const g = group(); if (g) g.visible = true;
    for (const s of H.spots) { const p0 = M3.project(s.wx, s.wy, s.wh, true), p = p0 && [p0[0] + ox, p0[1] + oy]; if (!p || p[0] < C.EDGE_PX || p[1] < C.EDGE_PX || p[0] > vw - C.EDGE_PX || p[1] > vh - C.EDGE_PX) continue;
      let hid; if (!moved && coverAt.has(s.id)) hid = coverAt.get(s.id); else { hid = covered(s); coverAt.set(s.id, hid); } if (hid) continue; on.push(Object.assign({ x: p[0], y: p[1] }, s)); seen.add(s.id);
      const o = sprite(s.id), go = !!(want && want.id === s.id), kH = sH * (go ? 1.08 : 1), kC = sC * (go ? 1.12 : 1);
      if (o) { o.halo.position.set(s.wx, s.wh, s.wy); o.core.position.set(s.wx, s.wh, s.wy); o.halo.scale.set(kH, kH, 1); o.core.scale.set(kC, kC, 1); o.halo.visible = true; o.core.visible = true; } }
    for (const o of POOL.values()) if (!seen.has(o.id)) { o.halo.visible = false; o.core.visible = false; }
    const k = H.site + '|' + on.map((s) => s.id).join(','); if (k !== sig) { sig = k; /* (Dominic t1133u) keyed update: a light that stays keeps its element. innerHTML wiped them all whenever any one light hid or showed (the camera rides the stairs), and a tap whose element was replaced between touch-down and touch-up never fired its click */
      const keep = new Set(on.map((s) => s.id)); for (const e of [...el.querySelectorAll('.ds')]) if (!keep.has(e.dataset.id)) e.remove();
      for (const s of on) if (!el.querySelector(`.ds[data-id="${s.id}"]`)) { const e = document.createElement('div'); e.className = 'ds' + (want && want.id === s.id ? ' go' : ''); e.dataset.id = s.id; e.setAttribute('role', 'button'); e.setAttribute('aria-label', ''); el.appendChild(e); } }
    SHOWN.clear(); for (const s of on) { SHOWN.set(s.id, s); const d = el.querySelector(`.ds[data-id="${s.id}"]`); if (d) { const x = s.x.toFixed(1), y = s.y.toFixed(1); if (d.dataset.x !== x || d.dataset.y !== y) { d.dataset.x = x; d.dataset.y = y; d.style.transform = 'translate(' + x + 'px,' + y + 'px)'; } d.classList.toggle('go', !!(want && want.id === s.id)); } } }
  // a tap: walk to the plank beside it, then fish (the existing flow); a second tap elsewhere re-targets
  function tap(id) { const s = SHOWN.get(id) || ((here() || { spots: [] }).spots.find((q) => q.id === id)); if (!s) return { ok: false, why: 'gone' };
    const site = (here() || {}).site; want = { id, site };
    // arrival (or the walk ends short of it): on that site, she turns to the spot and fishing starts (Fishing.startActive: the existing flow, its own checks and messages)
    const go = () => { if (!want || want.id !== id) return; want = null; const w = Fishing.where(); if (!w || w.site !== site) return;
      try { const G = CharView.st.gnd, h = Explore.here(); if (G && h) G.face = Math.atan2(s.ax - h[0], s.ay - h[1]); } catch (e) {} want = null; last = Fishing.startActive(site); if (last && last.ok) clear(); };
    const h = (typeof Explore.here === 'function') ? Explore.here() : null;
    if (h && Math.hypot(h[0] - s.sx, h[1] - s.sy) < Explore.WS * 0.8) { go(); return { ok: true, id, site, already: true }; }
    const P = Explore.goTo(s.sx, s.sy, go, { noMark: true }); if (!P) { want = null; return { ok: false, why: 'path' }; }
    window.dispatchEvent(new CustomEvent('hd:dockspot', { detail: { id, site } })); return { ok: true, id, site }; }
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(frame);
  return { CFG: C, covered, last: () => last, list: () => [...SHOWN.values()].map((s) => ({ id: s.id, x: s.x, y: s.y, wx: s.wx, wy: s.wy, sx: s.sx, sy: s.sy })), tap, here, pending: () => want,
    mats: () => ({ halo: haloMat, core: coreMat }) };
})();

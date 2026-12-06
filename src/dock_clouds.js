/* ---------- DockClouds (Dominic 6 Dec 2026, t1083u): rolling clouds pushed up under the fishing docks. Numbers: DOCK_CLOUDS_CFG (src/dock_clouds_data.js).
   Reuses CreviceMist's noise texture and shaders (CreviceMist.share()) so the look matches the Hollow's cloud ocean. Built lazily once the docks and the mist exist,
   hidden when the camera is far. Look only: no collision, nothing to tap, not part of CreviceMist.topY (the sky fish keep using the pit ocean).
   Public API: DockClouds.tick({ scene, camera, sky, night, meshH, sunDir, sunCol }) once per frame from M3.render; .setEnabled(bool); .info(); .CFG. ---------- */
const DockClouds = (() => {
  const C = DOCK_CLOUDS_CFG, WS = C.M, TAU = Math.PI * 2;
  let root = null, built = false, on = C.ON, items = [], tc = { lit: null, shade: null, warm: null };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rng = (s) => { let x = (s * 1e4) >>> 0 || 1; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; };

  function footDist(u, v) {
    if (typeof DOCKS_CFG === 'undefined' || !DOCKS_CFG.PARTS) return 1e9;
    let dmin = 1e9, inside = false;
    for (const P of DOCKS_CFG.PARTS) {
      const u0 = Math.max(P.u[0], 0), u1 = P.u[1], v0 = P.v[0], v1 = P.v[1];
      if (u1 <= 0) continue;
      const du = u < u0 ? u0 - u : u > u1 ? u - u1 : 0, dv = v < v0 ? v0 - v : v > v1 ? v - v1 : 0, dd = Math.hypot(du, dv);
      if (dd === 0) inside = true; dmin = Math.min(dmin, dd);
    }
    return inside ? 0 : dmin;
  }
  function aRadAt(u, v) { let a = clamp(footDist(u, v) / C.FADE_M, 0, 1); if (u < 0) a = Math.max(a, clamp(-u / 2, 0, 1)); return a; }

  function mat(share, L, sea, y0) {
    const src = (typeof CreviceMist !== 'undefined' && CreviceMist.sheets && CreviceMist.sheets[sea ? 0 : 1]) ? CreviceMist.sheets[sea ? 0 : 1].m : null;
    const dir = new THREE.Vector2(Math.cos(L.dir), Math.sin(L.dir)), sdir = new THREE.Vector2(Math.cos(L.dir + 0.7), Math.sin(L.dir + 0.7));
    const apply = (U) => {
      U.tN.value = share.tex; U.uT.value = 0; U.uCell.value = L.cell; U.uCovCell.value = L.covCell || 1; U.uSea.value = sea ? 1 : 0;
      U.uAmp.value = L.amp; U.uY0.value = y0; U.uGain.value = L.gain; U.uSkirt.value = L.skirt || 0; U.uSeed.value = L.seed || 0;
      U.uEdge.value = L.edge || 0.8; U.uDrift.value.set(dir.x * L.sp, dir.y * L.sp); U.uCov.value.set(L.cov ? L.cov[0] : 0, L.cov ? L.cov[1] : 1);
      U.uSwell.value.set(L.swell, L.swellLen); U.uSwellSp.value = L.swellSp * TAU / L.swellLen; U.uSwellDir.value.copy(sdir);
      U.uKeep.value.set(0, 0, 0, 0); U.uKeepY.value = 1e6; U.uOp.value = L.op || 1;
      U.uNear.value.set(C.NEAR_FADE_M[0] * WS, C.NEAR_FADE_M[1] * WS);
      if (typeof CREVICE_MIST_CFG !== 'undefined') { U.uWarmAmt.value = CREVICE_MIST_CFG.WARM_AMT; U.uBright.value = CREVICE_MIST_CFG.BRIGHT; }
    };
    if (src) { const m = src.clone(); apply(m.uniforms); m.transparent = !sea; m.depthWrite = !!sea; m.depthTest = true; m.side = THREE.DoubleSide; m.fog = false; m.needsUpdate = true; return m; }
    const U = {
      tN: { value: share.tex }, uT: { value: 0 }, uCell: { value: L.cell }, uCovCell: { value: L.covCell || 1 }, uSea: { value: sea ? 1 : 0 },
      uAmp: { value: L.amp }, uY0: { value: y0 }, uGain: { value: L.gain }, uSkirt: { value: L.skirt || 0 }, uSeed: { value: L.seed || 0 },
      uEdge: { value: L.edge || 0.8 }, uDrift: { value: new THREE.Vector2(dir.x * L.sp, dir.y * L.sp) }, uCov: { value: new THREE.Vector2(...(L.cov || [0, 1])) },
      uSwell: { value: new THREE.Vector2(L.swell, L.swellLen) }, uSwellSp: { value: L.swellSp * TAU / L.swellLen }, uSwellDir: { value: sdir },
      uKeep: { value: new THREE.Vector4(0, 0, 0, 0) }, uKeepY: { value: 1e6 }, uOp: { value: L.op || 1 },
      uSun: { value: new THREE.Vector3(-0.55, 0.75, -0.45) }, uLit: { value: new THREE.Color(1, 1, 1) }, uShade: { value: new THREE.Color(0.6, 0.7, 0.86) },
      uWarm: { value: new THREE.Color(1, 0.8, 0.56) }, uTint: { value: new THREE.Color(1, 1, 1) },
      uNear: { value: new THREE.Vector2(C.NEAR_FADE_M[0] * WS, C.NEAR_FADE_M[1] * WS) },
      uWarmAmt: { value: CREVICE_MIST_CFG.WARM_AMT }, uBright: { value: CREVICE_MIST_CFG.BRIGHT }
    };
    return new THREE.ShaderMaterial({ uniforms: U, vertexShader: share.VS, fragmentShader: share.FS, transparent: !sea, depthWrite: !!sea, side: THREE.DoubleSide, fog: false });
  }
  function meshOf(g, m, name, order, cx, cy, y0, r) {
    const mesh = new THREE.Mesh(g, m); mesh.name = name; mesh.renderOrder = order; mesh.frustumCulled = true; mesh.matrixAutoUpdate = false;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, y0, cy), r); mesh.updateMatrix(); return mesh;
  }

  function fillGeo(d) {
    const u0 = C.U[0], u1 = C.U[1], v0 = C.V[0], v1 = C.V[1], nu = C.GU, nv = C.GV;
    const pos = new Float32Array((nu + 1) * (nv + 1) * 3), rad = new Float32Array((nu + 1) * (nv + 1)), idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = u0 + (u1 - u0) * (i / nu), v = v0 + (v1 - v0) * (j / nv), k = j * (nu + 1) + i, w = FishDocks.world(d, u, v, 0);
      pos[k * 3] = w[0]; pos[k * 3 + 1] = d.h0; pos[k * 3 + 2] = w[2]; rad[k] = aRadAt(u, v);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + (nu + 1), e = c + 1; idx.push(a, c, b, b, c, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aRad', new THREE.BufferAttribute(rad, 1)); g.setIndex(idx); return g;
  }
  function padsGeo(d) {
    const L = C.PAD, NA = L.na, NR = L.nr, pads = C.PADS, rnd = rng(17 + d.k * 91), pos = [], rad = [], idx = [];
    let base = 0;
    for (let p = 0; p < pads.length; p++) {
      const ju = (rnd() - 0.5) * 1.6, jv = (rnd() - 0.5) * 1.6, R = (C.RADIUS_M[0] + rnd() * (C.RADIUS_M[1] - C.RADIUS_M[0]));
      const cu = pads[p][0] + ju, cv = pads[p][1] + jv, c = FishDocks.world(d, cu, cv, 0);
      pos.push(c[0], d.h0, c[2]); rad.push(0);
      for (let a = 0; a < NA; a++) {
        const phi = (a / NA) * TAU, cs = Math.cos(phi), sn = Math.sin(phi);
        for (let r = 1; r <= NR; r++) {
          const f = r / NR, u = cu + cs * R * f, v = cv + sn * R * f, w = FishDocks.world(d, u, v, 0);
          pos.push(w[0], d.h0, w[2]); rad.push(f);
        }
      }
      const hub = base;
      for (let a = 0; a < NA; a++) { const b = (a + 1) % NA; idx.push(hub, hub + 1 + a * NR, hub + 1 + b * NR); for (let r = 1; r < NR; r++) { const p0 = hub + 1 + a * NR + r - 1, p1 = hub + 1 + b * NR + r - 1; idx.push(p0, p0 + 1, p1, p1, p0 + 1, p1 + 1); } }
      base += 1 + NA * NR;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aRad', new THREE.BufferAttribute(new Float32Array(rad), 1)); g.setIndex(idx); return g;
  }

  function y0Of(d, clearM, L, sea) {
    const top = L.amp * (sea ? 0.65 : 1.25) + L.swell * (sea ? 1.5 : 0.75);
    return d.h0 - clearM * WS - top;
  }
  function build(scene, share) {
    const docks = (typeof FishDocks !== 'undefined' && FishDocks.ensure()) || []; if (!docks.length) return false;
    root = new THREE.Group(); root.name = 'dockClouds';
    let tris = 0;
    for (const d of docks) {
      const yFill = y0Of(d, C.FILL_CLEAR_M, C.FILL, true), yPad = y0Of(d, C.CLEAR_M, C.PAD, false);
      const fillM = mat(share, C.FILL, true, yFill), padM = mat(share, C.PAD, false, yPad);
      const fg = fillGeo(d), pg = padsGeo(d), r = Math.max(d.reach, 40 * WS);
      const fm = meshOf(fg, fillM, 'dockCloudFill_' + d.id, C.RENDER_ORDER, d.cx, d.cy, yFill, r);
      const pm = meshOf(pg, padM, 'dockCloudPads_' + d.id, C.RENDER_ORDER + 1, d.cx, d.cy, yPad, r);
      root.add(fm); root.add(pm);
      const fi = fm.geometry.index ? fm.geometry.index.count / 3 : 0, pi = pm.geometry.index ? pm.geometry.index.count / 3 : 0; tris += fi + pi;
      items.push({ d, fill: fm, pads: pm, yFill, yPad, tris: fi + pi });
    }
    root.visible = false; scene.add(root); built = true; root.userData.tris = tris; return true;
  }

  function tick(o) {
    if (!on || !C.ON || !o || !o.scene || !o.camera || typeof THREE === 'undefined') { if (root) root.visible = false; return; }
    if (!built) {
      const share = (typeof CreviceMist !== 'undefined' && CreviceMist.share) ? CreviceMist.share() : null;
      if (!share) return;
      try { if (!build(o.scene, share)) return; tc.lit = new THREE.Color(); tc.shade = new THREE.Color(); tc.warm = new THREE.Color(); }
      catch (e) { built = true; root = null; console.warn('DockClouds: build failed', e); return; }
    }
    if (!root) return;
    if (!root.parent) o.scene.add(root);
    const cp = o.camera.position, T = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000 + ((typeof CREVICE_MIST_CFG !== 'undefined' && CREVICE_MIST_CFG.T0) || 0);
    const S0 = (typeof CreviceMist !== 'undefined' && CreviceMist.sheets && CreviceMist.sheets[0]) ? CreviceMist.sheets[0] : null;
    const src = S0 && S0.m && S0.m.uniforms;
    let any = false;
    for (const it of items) {
      const d = it.d, dist = Math.hypot(cp.x - d.cx, cp.z - d.cy, (cp.y - d.h0) * 0.5), vis = dist < C.SHOW_R;
      it.fill.visible = vis; it.pads.visible = vis; if (vis) any = true;
      for (const mesh of [it.fill, it.pads]) {
        const u = mesh.material && mesh.material.uniforms; if (!u || !u.uT) continue;
        u.uT.value = T;
        if (src) { u.uLit.value.copy(src.uLit.value); u.uShade.value.copy(src.uShade.value); u.uWarm.value.copy(src.uWarm.value); u.uTint.value.copy(src.uTint.value); if (src.uSun) u.uSun.value.copy(src.uSun.value); }
        else if (o.sunDir && u.uSun) u.uSun.value.copy(o.sunDir);
      }
    }
    root.visible = any;
  }

  const info = () => ({ built, on, docks: items.length, visible: !!(root && root.visible), tris: root && root.userData.tris || 0, ys: items.map((it) => [Math.round(it.yFill), Math.round(it.yPad)]), meshes: items.length * 2 });
  return { CFG: C, tick, setEnabled: (b) => { on = !!b; if (root && !on) root.visible = false; }, get enabled() { return on; }, info, get group() { return root; } };
})();

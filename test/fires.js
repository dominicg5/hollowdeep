// (Dominic via Art, 6 Dec 2026: cooking_fires_v1) The Ledge room's bed wall and door wall moved out (HM.XR / HM.FZ) so the cooking fireplace fits; the dock campfires beside each dock's bank end.
// Numbers: FIRE_CFG (src/fire_props_data.js). Room: walls, door, bed, floor bounds, walking round the fireplace. World: spot, collision, clear of the walkway, ground, no lights.
// STILLS=<dir> also writes home_fireplace.png and dock_campfire.png (iPhone portrait).
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html', STILLS = process.env.STILLS || '';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: STILLS ? 2 : 1 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
    await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => !!window.HD_READY && typeof S !== 'undefined' && S && typeof CharView !== 'undefined' && typeof FireProps !== 'undefined', null, { timeout: 240000 });
    ok(true, 'FireProps + FIRE_CFG load');
    const hide = () => p.evaluate(() => document.querySelectorAll('nav#tabs, #homeCtl, #hdBuild, #homeFade, #charHud, #toast, #mapDoorCtl, #top, header, #hdr, #bar, #devBar, #gear, #pause, .topbar, #idleHud, #drillHud, #millHud, #idleMenu, #bagSheet, #skillsSheet, #dockSpots').forEach((el) => { el.style.visibility = 'hidden'; }));
    // ---- the room
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} try { FirstGoal.dismiss(); } catch (e) {} document.querySelector('nav#tabs [data-tab=home]').click(); });
    await p.waitForFunction(() => CharView.st && CharView.st.home && CharView.HMP && CharView.HM.room, null, { timeout: 240000 });
    await p.waitForTimeout(1000);
    const R = await p.evaluate(async () => { const V = CharView, st = V.st, HM = V.HM, o = {}, sim = (n) => V.sim(1 / 30, n), G = () => st.gnd, HF = FIRE_CFG.HOME;
      st.paused = true; sim(30); if (HM.mode !== 'in') V.setHomeMode('in'); sim(30);
      o.dims = { XR: HM.XR, FZ: HM.FZ, W: HM.W, extR: HF.EXT_RIGHT, extF: HF.EXT_FRONT }; o.fire = !!HM.fireplace; o.rightX = HM.walls.right.position.x; o.frontZ = HM.walls.front.children[0].position.z; o.doorZ = HM.door.position.z; o.doorHit = HM.doorHit ? HM.doorHit.position.z : null;
      o.bed = HM.bed.position.x; o.chest = HM.chest.position.x; o.window = HM.window.position.x;
      const ln = []; HM.fireplace.traverse((m) => { if (m.isLight) ln.push(m.type); }); o.lights = ln.length; let meshes = 0, tris = 0; HM.fireplace.traverse((m) => { if (m.isMesh) { meshes++; tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; } }); o.meshes = meshes; o.tris = tris;
      const fo = HM.obs.filter((q) => Math.abs(q.x - (HM.XR - HF.BLOCK.x)) < 0.01 && Math.abs(q.z - HF.AT_Z) < 1.0); o.fireObs = fo.length;
      const inb = (x, z) => { const g = G(); return !!g.inb(x, z); }; o.inb = { door: inb(HM.dx, HM.FZ - 0.75), corner: inb(HM.XR - 0.4, HM.FZ - 0.5), bedSide: inb(HM.XR - 2.2, 0.75), out1: inb(HM.XR + 0.3, 0), out2: inb(0, HM.FZ + 0.4), vaultSide: inb(-HM.W / 2 + 0.85, -0.85) };
      const walk = (x0, z0, x1, z1) => { G().x = x0; G().z = z0; G().path = null; G().goal = null; sim(2); V.navTo(G(), x1, z1, null); let f = 0, off = 0, minC = 9; while (G().path && f < 1800) { sim(1); f++; const g = G(); if (!g.inb(g.x, g.z)) off++; for (const q of fo) minC = Math.min(minC, Math.hypot(g.x - q.x, g.z - q.z) - q.r); } return { f, off, minC: +minC.toFixed(2), d: +Math.hypot(G().x - x1, G().z - z1).toFixed(2), at: [+G().x.toFixed(2), +G().z.toFixed(2)] }; };
      o.toHearth = walk(HM.dx, HM.FZ - 0.75, HM.XR - 1.9, HF.AT_Z); o.intoHearth = walk(HM.XR - 1.9, HF.AT_Z, HM.XR - 0.3, HF.AT_Z); o.toBed = walk(HM.XR - 1.9, HF.AT_Z, HM.XR - 2.3, 0.75); o.toDoor = walk(HM.XR - 2.3, 0.75, HM.dx, HM.FZ - 0.75);
      o.toFurnace = walk(HM.dx, HM.FZ - 0.75, -0.7, -0.6); o.toVault = walk(-0.7, -0.6, -HM.W / 2 + 0.85, -0.85);
      const t0 = FireProps.info !== undefined ? 1 : 0; const u = [...HM.fireplace.children.filter((m) => m.material && m.material.uniforms)].map((m) => m.material.uniforms.uTime), a = u[0] ? u[0].value : -1; await new Promise((r) => setTimeout(r, 300)); FireProps.step(); o.clock = [a, u[0] ? u[0].value : -2];
      // the interior camera sees the room cut away on the near walls: the new right wall is the one that hides
      st.homeCam = (cam) => { cam.position.set(HM.XR + 1.5, 3, 1); cam.lookAt(0, 1, 0); }; V.advance(1 / 30, 4); o.rightHidden = !HM.walls.right.visible; st.homeCam = null; V.advance(1 / 30, 4); o.rightShown = HM.walls.right.visible;
      return o; });
    console.log(JSON.stringify(R));
    ok(R.dims.XR > 3.6 && R.dims.FZ > 2.8 && Math.abs(R.dims.XR - 3.6 - R.dims.extR) < 1e-6 && Math.abs(R.dims.FZ - 2.8 - R.dims.extF) < 1e-6, 'the bed wall and the door wall moved out by FIRE_CFG.HOME ' + JSON.stringify(R.dims));
    ok(Math.abs(R.rightX - (R.dims.XR + 0.07)) < 1e-6 && Math.abs(R.frontZ - (R.dims.FZ - 0.07)) < 1e-6, 'the right wall and the front wall slabs sit on the new lines (' + R.rightX + ', ' + R.frontZ + ')');
    ok(Math.abs(R.doorZ - R.dims.FZ) < 1e-6 && Math.abs(R.doorHit - (R.dims.FZ - 0.08)) < 1e-6, 'the door and its tap box moved with the front wall');
    ok(Math.abs(R.bed - (R.dims.XR - 1.0)) < 1e-6 && Math.abs(R.chest - (R.dims.XR - 0.38)) < 1e-6 && Math.abs(R.window - (R.dims.XR + 0.005)) < 1e-6, 'the bed, the bedside chest and the window moved out with the bed wall');
    ok(R.fire && R.lights === 0 && R.meshes <= 6 && R.tris < 12000, 'the fireplace: ' + R.meshes + ' meshes, ' + R.tris + ' tris, ' + R.lights + ' lights');
    ok(R.fireObs === 4, 'four walk-around circles stand in front of the fireplace (' + R.fireObs + ')');
    ok(R.inb.door && R.inb.corner && R.inb.bedSide && R.inb.vaultSide && !R.inb.out1 && !R.inb.out2, 'floor bounds: the door spot, the new corner, the bed side and the vault side are floor; past the new walls is not ' + JSON.stringify(R.inb));
    const wk = (w, m) => ok(w.off === 0 && w.d < 0.6 && w.f < 1700, m + ' ' + JSON.stringify(w));
    wk(R.toHearth, 'she walks from the door to the front of the fireplace on floor'); wk(R.toBed, 'and on to the bed side'); wk(R.toDoor, 'and back to the door spot'); wk(R.toFurnace, 'the furnace is still reachable'); wk(R.toVault, 'and the vault');
    ok(R.intoHearth.off === 0 && R.intoHearth.minC > -0.12 && R.intoHearth.d > 0.7, 'walking at the fireplace stops her outside its circles (nearest ' + R.intoHearth.minC + ' m, stopped ' + R.intoHearth.d + ' m short)');
    ok(R.clock[1] !== R.clock[0] && R.clock[1] >= 0, 'the flame clock runs (' + R.clock.join(' -> ') + ')');
    ok(R.rightHidden && R.rightShown, 'the new right wall cuts away when the camera is beyond it and returns after');
    if (STILLS) {
      await hide(); const shot = async (name, pos, look) => { await p.evaluate(([pos, look]) => { const C = CharView; C.st.homeCam = (cam) => { cam.position.set(pos[0], pos[1], pos[2]); cam.lookAt(look[0], look[1], look[2]); }; C.st.paused = true; C.st.noRender = false; C.advance(1 / 30, 6); }, [pos, look]); await p.waitForTimeout(500); await p.screenshot({ path: STILLS + '/' + name + '.png' }); };
      await p.evaluate(() => { const C = CharView, g = C.st.gnd; g.x = -1.2; g.z = C.HM.FZ - 1.2; g.face = Math.PI; g.path = null; g.goal = null; });
      await shot('home_fireplace', [-4.6, 8.4, 11.6], [3.4, 0.1, 1.7]); await shot('home_fireplace_close', [0.2, 1.7, 5.4], [4.2, 0.65, 2.9]); await shot('home_fireplace_face', [-1.6, 2.0, 3.2], [4.4, 0.7, 3.0]);
    }
    // ---- the dock campfires
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof FishDocks !== 'undefined' && FishDocks.ensure(), null, { timeout: 400000 });
    await p.evaluate(() => { try { FirstGoal.dismiss(); } catch (e) {} const d = FishDocks.list()[0], q = FishDocks.world(d, -12, 0, 0); Explore.enter(q[0], q[2], { d: 11, tilt: 0.42, az: 0, face: Math.atan2(d.Ux, d.Uy) }); });
    await p.waitForFunction(() => FireProps.info().camps >= 1, null, { timeout: 60000 }).catch(() => {});
    await p.waitForTimeout(1500);
    const Wd = await p.evaluate(() => { Explore.build(); const C = DOCKS_CFG, WS = C.M, CP = FIRE_CFG.CAMP, L = FishDocks.list(), SP = FireProps.spots(), out = { n: SP.length, docks: L.length, cols: FireProps.cols().length, camps: FireProps.info().camps };
      out.rM = FireProps.cols()[0].r / WS; const d = L[0], s = SP[0], [u, v] = FishDocks.local(d, s.x, s.z); out.local = [+u.toFixed(2), +v.toFixed(2)]; out.spot = [CP.SPOT.u, CP.SPOT.v];
      // clear of every walkable part and of the dirt track beside the walkway foot
      let minPart = 1e9; for (const P of C.PARTS) { const cx = Math.max(P.u[0], Math.min(P.u[1], u)), cz = Math.max(P.v[0], Math.min(P.v[1], v)); minPart = Math.min(minPart, Math.hypot(u - cx, v - cz)); } out.minPart = +(minPart - out.rM).toFixed(2); out.track = +(Math.abs(v) - C.PATH.w / 2 - out.rM).toFixed(2);
      out.footU = C.PARTS[0].u[0]; out.fromFoot = +(out.footU - u).toFixed(2);
      let minRock = 1e9; for (const r of C.ROCKS) minRock = Math.min(minRock, Math.hypot(u - r[0], v - r[1]) - r[2] * 0.5 - out.rM); out.minRock = +minRock.toFixed(2); let lamp = 1e9; for (const l of C.LAMPS) lamp = Math.min(lamp, Math.hypot(u - l[0], v - l[1]) - out.rM); out.minLamp = +lamp.toFixed(2);
      const g = s.g; out.built = !!g; if (g) { out.vis = g.visible; let lights = 0, meshes = 0, tris = 0; g.traverse((m) => { if (m.isLight) lights++; if (m.isMesh || m.isPoints) { meshes++; tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; } }); out.lights = lights; out.meshes = meshes; out.tris = Math.round(tris); out.gy = g.position.y; out.ground = M3.meshH(s.x, s.z); out.scale = g.scale.x / WS; }
      // routes: the bank to the main deck and back are as before and never touch the ring; a route aimed at its centre stops outside it
      const at = (uu, vv) => { const [x, , z] = FishDocks.world(d, uu, vv, 0); return [x, z]; }, near = (P) => { let m = 1e9; for (const q of P.pts) m = Math.min(m, Math.hypot(q[0] - s.x, q[1] - s.z) - s.r); return +(m / WS).toFixed(2); };
      const a = at(-30, 0), m = at(23, 0), up = Explore.plan(a[0], a[1], m[0], m[1]), dn = Explore.plan(m[0], m[1], a[0], a[1]); out.up = { ok: !!(up && up.pts.length > 1), near: up ? near(up) : null }; out.down = { ok: !!(dn && dn.pts.length > 1), near: dn ? near(dn) : null };
      const side = at(-28, 6.3), toFire = Explore.plan(side[0], side[1], s.x, s.z); out.toFire = toFire ? { near: near(toFire), endD: +(Math.hypot(toFire.pts[toFire.pts.length - 1][0] - s.x, toFire.pts[toFire.pts.length - 1][1] - s.z) / WS).toFixed(2) } : null;
      out.colHit = FireProps.hit(s.x, s.z, 0);
      out.clock = FIRE_CFG.ON; return out; });
    console.log(JSON.stringify(Wd));
    ok(Wd.n === Wd.docks && Wd.cols === Wd.docks && Wd.camps >= 1, 'a campfire beside each of the ' + Wd.docks + ' docks, each with a collision circle (' + Wd.camps + ' built near the camera)');
    ok(Math.abs(Wd.local[0] - Wd.spot[0]) < 0.05 && Math.abs(Wd.local[1] - Wd.spot[1]) < 0.05, 'placed at FIRE_CFG.CAMP.SPOT in the dock frame ' + JSON.stringify(Wd.local));
    ok(Wd.minPart > 2 && Wd.track > 1.5 && Wd.fromFoot > 1 && Wd.fromFoot < 8, 'just off the bank end of the walkway (' + Wd.fromFoot + ' m past its foot), clear of the planks (' + Wd.minPart + ' m) and the dirt track (' + Wd.track + ' m)');
    ok(Wd.minRock > 0.2 && Wd.minLamp > 1, 'clear of the bank boulders (' + Wd.minRock + ' m) and the lamp post (' + Wd.minLamp + ' m)');
    ok(Wd.built && Wd.vis && Wd.lights === 0 && Wd.meshes <= 5 && Wd.tris < 14000, 'built with ' + Wd.meshes + ' draws, ' + Wd.tris + ' tris, ' + Wd.lights + ' lights');
    ok(Math.abs(Wd.gy - Wd.ground) < 1.2 * 6.35, 'sits on the ground (' + Wd.gy.toFixed(1) + ' vs ' + Wd.ground.toFixed(1) + ')');
    ok(Wd.up.ok && Wd.down.ok && Wd.up.near > 1 && Wd.down.near > 1, 'the walk from the bank to the deck and back is unchanged and keeps clear of the ring ' + JSON.stringify([Wd.up, Wd.down]));
    ok(Wd.toFire && Wd.toFire.endD >= Wd.rM * 0.7, 'a route aimed at the fire stops outside the ring ' + JSON.stringify(Wd.toFire));
    if (STILLS) {
      await hide();
      const view = async (name, cu, cv, tu, tv, back, side, up, fov) => { await p.evaluate(([cu, cv, tu, tv, back, side, up, fov]) => { const d = FishDocks.list()[0], WS = DOCKS_CFG.M, C = FishDocks.world(d, cu, cv, 0), T = FishDocks.world(d, tu, tv, 0), dx = T[0] - C[0], dz = T[2] - C[2], yaw = Math.atan2(dx, dz), hd = Math.hypot(dx, dz) / WS, pitch = -Math.atan2(up, hd) * 180 / Math.PI;
          const gx = C[0] + (Math.sin(yaw) * back + Math.cos(yaw) * side) * WS, gz = C[2] + (Math.cos(yaw) * back - Math.sin(yaw) * side) * WS; Explore.enter(gx, gz, { d: 12, tilt: 0.3, az: 0, face: yaw }); Explore.vantage({ yaw, back, up, pitch, yawOff: 0, side, fov, ease: 0.02 }); }, [cu, cv, tu, tv, back, side, up, fov]); await p.waitForTimeout(2300); await p.screenshot({ path: STILLS + '/' + name + '.png' }); };
      await view('dock_campfire', -27.5, 2.0, -21.0, 6.3, 2.4, 1.5, 2.8, 40); await view('dock_campfire_wide', -14.0, -0.5, -21.0, 6.3, 3.0, 1.6, 4.6, 55);
    }
    ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
    console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
  } catch (e) { console.error(e); await b.close(); process.exit(1); }
})();

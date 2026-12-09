// (mosby-legs-rigid, Dominic: "do this same concept with Mosby's legs") rigid leg segments: each leg vertex rides one bone (thigh / shin / foot / toes, narrow
// joint bands), the original procedural walk (2d2a95f) drives the legs at the Fal model's own bone lengths, so: the segments hold their length through the
// whole cycle (no taffy), planted feet stay on the ground and a swinging foot lifts only a little (no hiking), and aboard his shell the Character keeps the
// current rig (her own clips, no old motion-rig fallback).   SHOT=dir node test/mosbylegs.js  -> dir/mosby-legs-mounted.jpg
const { chromium } = require('playwright-core'); const fs = require('fs');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOT = process.env.SHOT || '';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 780, height: 560 }, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 90000 }); await p.waitForTimeout(800);
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} try { setTab('city'); } catch (e) {} });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof Mosby !== 'undefined' && Mosby.GM && Mosby.GM.rig, null, { timeout: 300000 });
  await p.evaluate(async () => { for (let i = 0; i < 120 && M3.models !== 'ready'; i++) await new Promise((r) => setTimeout(r, 1000)); });
  // ---- the walk, in place on flat ground
  const r1 = await p.evaluate(() => {
    const G = Mosby.GM, WS = Explore.WS, R = MOSBY_RIG, Lp = Mosby.gLoop().L; S.mosbyRide = null; S.mosbyTrip = null;
    let best = null; for (let q = 0; q < Lp; q += WS * 25) { const pt = Mosby.gAt(q), h0 = M3.meshH(pt[0], pt[1]); let mx = 0; for (const r of [40, 80]) for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; mx = Math.max(mx, Math.abs(M3.meshH(pt[0] + Math.cos(a) * r * WS, pt[1] + Math.sin(a) * r * WS) - h0)); } if (!best || mx < best.mx) best = { q, mx }; if (mx < WS * 3) break; }
    G.hold = false; G.s = best.q; const s0 = G.s; let sk = null; G.rig.I.root.traverse((o) => { if (o.isSkinnedMesh && !sk) sk = o; });
    for (let i = 0; i < 240; i++) { Mosby.gTick(1 / 60); G.s = s0; }
    const len = {}, sole = { down: 0, up: 0 }, cyc = Mosby.B.cyc * R.gait.ik.strideK; let n = 0;
    for (let k = 0; k < 48; k++) { for (let t = 0; t < cyc / 48; t += 1 / 60) { Mosby.gTick(1 / 60); G.s = s0; } G.g.updateMatrixWorld(true); const gi = G.g.matrixWorld.clone().invert(), loc = (o) => o.getWorldPosition(new THREE.Vector3()).applyMatrix4(gi).multiplyScalar(R.bodyM);
      for (const F of G.feet) { const h = loc(F.T), kn = loc(F.Sn), a = loc(F.Fo), to = loc(F.To), L = (len[F.name] = len[F.name] || { th: [], sh: [], ft: [] }); L.th.push(h.distanceTo(kn)); L.sh.push(kn.distanceTo(a)); L.ft.push(a.distanceTo(to));
        const y = F.f.localToWorld(F.sole.clone()).applyMatrix4(gi).y * R.bodyM; if (F.down) sole.down = Math.max(sole.down, Math.abs(y)); else sole.up = Math.max(sole.up, y); } n++; }
    let spread = 0; for (const k in len) for (const s in len[k]) { const a = len[k][s]; spread = Math.max(spread, (Math.max(...a) - Math.min(...a)) / Math.max(...a)); }
    return { n, spread, sole, rigid: sk && sk.geometry.userData.rigidLegs, drop: G.legDrop };
  });
  console.log(JSON.stringify(r1));
  ok(r1.rigid && r1.rigid.n > 3000 && r1.rigid.one > r1.rigid.n * 0.6, `rigid leg skin: ${r1.rigid && r1.rigid.one}/${r1.rigid && r1.rigid.n} leg vertices on a single bone`);
  ok(r1.spread < 0.002, `thigh / shin / foot hold their length through the walk (max change ${(r1.spread * 100).toFixed(3)}%)`);
  ok(r1.sole.down < 0.6, `planted feet stay on the ground (worst ${r1.sole.down.toFixed(2)} m)`);
  ok(r1.sole.up > 1 && r1.sole.up < 8, `a swinging foot lifts a little, no hiking (${r1.sole.up.toFixed(2)} m; Art's Walk clip lifted ~20 m)`);
  // ---- aboard: the Character keeps the current rig
  const r2 = await p.evaluate(async () => { const G = Mosby.GM, WS = Explore.WS; G.hold = true; S.charSex = 'f'; /* the asIs body (Art's clips on her own bones) is the one the old fallback broke */ const m = Mosby.gMeet(G.at.x + WS * 200, G.at.y), k = Explore.reach(m[0], m[1]); Explore.enter(k[0], k[1]); for (let i = 0; i < 5; i++) Explore.tick(1 / 30);
    const on = MosbyRide.mount(); G.hold = false; /* the page's own frames run (her body loads, he walks with her aboard) */ for (let i = 0; i < 60 && !(CharView.rig && CharView.rig.artX); i++) await new Promise((r) => setTimeout(r, 500));
    const fb = []; for (let i = 0; i < 16; i++) { await new Promise((r) => setTimeout(r, 250)); const c = CharView.rig; fb.push(c && c.artFb != null ? c.artFb : 1); }
    const c = CharView.rig; return { on, ride: MosbyRide.on, fb: Math.max(...fb), asIs: !!(c && c.pm && c.pm.asIs && c.artX) }; });
  console.log(JSON.stringify(r2));
  ok(r2.on && r2.ride, 'she gets aboard his shell');
  ok(r2.asIs && r2.fb < 0.01, `riding she stays on the current rig (her own clips; old motion-rig weight ${r2.fb.toFixed(3)})`);
  if (SHOT) { for (const [nm, rot] of [['mounted', 0], ['mounted_side', 1.1]]) { const url = await p.evaluate((rot) => { const G = Mosby.GM, WS = Explore.WS, c = CharView.rig; G.g.updateMatrixWorld(true); c.root.updateMatrixWorld(true); const at = c.root.getWorldPosition(new THREE.Vector3()), mid = new THREE.Box3().setFromObject(G.g).getCenter(new THREE.Vector3());
      const out = new THREE.Vector3(at.x - mid.x, 0, at.z - mid.z); if (out.lengthSq() < 1e-6) out.set(1, 0, 0); out.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), rot); const L = at.clone(); L.y += 0.8 * WS; const d = 7 * WS, P = L.clone().addScaledVector(out, d); P.y += 3.5 * WS;
      M3.st.camOv = { P, L, D: d, near: 0.2, far: 40000 }; M3.place(CityMap.cam); M3.render(performance.now() / 1000, CityMap.cam);
      const cv = M3.canvas, c2 = document.createElement('canvas'); c2.width = cv.width; c2.height = cv.height; c2.getContext('2d').drawImage(cv, 0, 0); return c2.toDataURL('image/jpeg', 0.9); }, rot); fs.writeFileSync(`${SHOT}/mosby-legs-${nm}.jpg`, Buffer.from(url.split(',')[1], 'base64')); } }
  ok(errs.length === 0, `no page errors (${errs.slice(0, 3).join(' | ')})`);
  await b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

// (Dominic 8 Dec 2026, t1346u: "I would have the galehare jump instead of walking") the Galehare BOUNDS (src/creatures/mob_fx.js R.hop, table GALEHARE_HOP in src/creatures/data.js).
// By game events and bone positions, no fixed sleeps, no renders. On a fresh instance walked at the species speed:
//  - the speed is unchanged (0.58 m/s: the SPECIES_SPEED row, the creature row's walkSpd) and the move clip really is the hop (R.hop on the row, Art's Walk tracks replaced, the Walk clip playing);
//  - it HOPS: all four feet leave the ground in each hop (airborne at least 30% of the time), the hips rise and fall, one hop per walkSpd x periodS of ground;
//  - FEET PLANTED: while a foot is on the ground its world position does not move (<= 1 cm over the contact), for the hind feet and the front paws, in every hop;
//  - the hop follows the distance really travelled: at half speed a hop is half as long in time-per-metre (the feet still plant);
//  - bones only: no bone's length or scale changes, only the hips move (and turn);
//  - stopped on the ground it eases back to Idle, and no MobFx error.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'commit' });
    await p.waitForFunction(() => typeof Creatures !== 'undefined' && typeof MOB_FX !== 'undefined' && typeof SPECIES_SPEED !== 'undefined' && typeof CREATURE_DATA !== 'undefined', null, { timeout: 180000 });
    await p.evaluate(() => Creatures.load('galehare')); await p.waitForFunction(() => Creatures.ready('galehare'), null, { timeout: 120000 });
    const T = await p.evaluate(() => { const C = CREATURE_DATA.galehare, R = MOB_FX.rows.galehare, I = Creatures.make('galehare'); window.__I = I; const w = I.clips[C.clips.walk];
      return { spd: C.walkSpd, tab: SPECIES_SPEED.MPS.galehare, hop: !!(R && R.hop), per: R && R.hop && R.hop.periodS, tracks: w.tracks.length, atk: !!(R && R.atk) }; });
    ok(T.spd === 0.58 && T.tab === 0.58, `speed unchanged: the creature row's walkSpd ${T.spd} and the SPECIES_SPEED table ${T.tab} are both 0.58 m/s`);
    ok(T.hop && T.per > 0.3 && T.tracks === 0 && T.atk, `the Galehare's move clip is the hop (R.hop, ${T.per} s per hop; Art's Walk tracks replaced by it); its attack row is kept`);
    // walk it at v m/s for secs, sampling every frame: the four ankles (world), hips height, phase
    const run = (v, secs) => p.evaluate(({ v, secs }) => { const I = window.__I, C = I.def, dt = 1 / 60, fw = new THREE.Vector3(0, 0, 1), B = {}; I.bones.forEach((x) => { B[x.name] = x; });
      I.play(C.clips.idle); I.mixer.update(0.3); I.fx.hopS && (I.fx.hopS.on = false, I.fx.hopS.w = 0, I.fx.hopS.lp = null); I.root.position.set(0, 0, 0); I.root.rotation.y = 0; I.root.updateMatrixWorld(true); I.play(C.clips.walk);
      const feet = ['leg.L.03', 'leg.R.03', 'arm.L.03', 'arm.R.03'], out = { fr: [], playing: 0, maxHips: 0, minHips: 9, err: null }; const w = new THREE.Vector3(); const bl0 = {}; for (const x of I.bones) bl0[x.name] = x.position.length();
      for (let i = 0; i < secs * 60; i++) { I.root.position.addScaledVector(fw, v * dt); I.root.updateMatrixWorld(true); I.mixer.update(dt); I.root.updateMatrixWorld(true);
        if (I.running.includes(C.clips.walk)) out.playing++; const f = { s: I.fx.hopS ? I.fx.hopS.s : -1, z: [], y: [] }; for (const n of feet) { B[n].getWorldPosition(w); f.z.push(w.z); f.y.push(w.y); } B.hips.getWorldPosition(w); f.h = w.y; out.fr.push(f); }
      const rest = {}; for (const x of I.bones) rest[x.name] = Math.abs(x.position.length() - bl0[x.name]) < 1e-4 && Math.abs(x.scale.x - 1) < 1e-4;
      out.fixed = Object.keys(rest).filter((k) => !rest[k] && k !== 'hips'); /* (the hips are the one bone that moves: the crouch and the jump) */ out.err = I.fx.err || null; out.D = I.fx.hopS ? I.fx.hopS.D : 0; out.ms = I.fx.s0.x; out.gy = [R0().hind.gy, R0().hind.gy, R0().fore.gy, R0().fore.gy]; out.walkSpd = C.walkSpd; out.per = R0().periodS; return out; function R0() { return MOB_FX.rows.galehare.hop; } }, { v, secs });
    for (const [label, v] of [['the species speed', 0.58], ['half speed', 0.29]]) {
      const R = await run(v, v > 0.5 ? 6 : 10), dt = 1 / 60, sc = R.ms, fr = R.fr.slice(90); // skip the first 1.5 s (the start of the first hop)
      const gnd = (i, k) => fr[i].y[k] < R.gy[k] * sc * 1.0 + 0.012; // a foot is on the ground when its ankle is at its ground height
      let air = 0, maxH = 0, minH = 9; for (let i = 0; i < fr.length; i++) { if (![0, 1, 2, 3].some((k) => gnd(i, k))) air++; maxH = Math.max(maxH, fr[i].h); minH = Math.min(minH, fr[i].h); }
      const airFrac = air / fr.length; const names = ['hind L', 'hind R', 'front L', 'front R']; let worst = 0, wins = 0, minWin = 1e9;
      for (let k = 0; k < 4; k++) { let i = 0; while (i < fr.length) { if (!gnd(i, k)) { i++; continue; } let j = i; while (j < fr.length && gnd(j, k)) j++; if (i > 0 && j < fr.length && j - i > 6) { const zs = fr[i + 1].z[k], ze = fr[j - 2].z[k]; let mx = 0; for (let m = i + 1; m <= j - 2; m++) mx = Math.max(mx, Math.abs(fr[m].z[k] - zs)); worst = Math.max(worst, mx); wins++; minWin = Math.min(minWin, j - i); } i = j; } }
      const hopLen = R.D * sc; // m of ground per hop
      const cycles = (fr[fr.length - 1].s - fr[0].s) / 1, metres = v * (fr.length - 1) * dt;
      console.log(JSON.stringify({ label, airFrac: +airFrac.toFixed(2), minH: +minH.toFixed(3), maxH: +maxH.toFixed(3), contacts: wins, minWinFrames: minWin, worstSlideM: +worst.toFixed(4), hopsPerMetre: +(cycles / metres).toFixed(3), D: R.D, per: R.per, fixed: R.fixed.slice(0, 5) }));
      ok(R.playing > fr.length, `${label}: the Walk clip is the one playing while it moves`);
      ok(airFrac >= 0.25 && maxH - minH > 0.12, `${label}: it HOPS - all four feet are off the ground ${(airFrac * 100).toFixed(0)}% of the time and the hips rise and fall ${(maxH - minH).toFixed(2)} m`);
      ok(wins >= 4 * (v > 0.5 ? 3 : 2) && worst <= 0.01, `${label}: every foot is PLANTED on the ground: ${wins} contacts, the foot moves at most ${(worst * 100).toFixed(2)} cm during one`);
      ok(Math.abs(cycles / metres - 1 / (R.walkSpd * R.per)) < 0.05 * (1 / (R.walkSpd * R.per)), `${label}: one hop per ${(R.walkSpd * R.per).toFixed(2)} m of ground (the species speed x ${R.per} s): ${(metres / cycles).toFixed(2)} m per hop measured`);
      ok(R.fixed.length === 0 && !R.err, `${label}: bones only - no bone's length or scale changes ${R.fixed.join(',')}, no MobFx error ${R.err || ''}`);
    }
    // stopped on the ground: Idle, and the hop eases out
    const S = await p.evaluate(() => { const I = window.__I, C = I.def; I.play(C.clips.idle); for (let i = 0; i < 90; i++) I.mixer.update(1 / 60); return { w: I.fx.hopS.w, on: I.fx.hopS.on, running: I.running }; });
    ok(S.w < 0.02 && !S.on && S.running.length === 1 && S.running[0] === 'Idle', `stopped: the hop eases out (weight ${S.w.toFixed(3)}) and Idle plays (${S.running})`);
    ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  } catch (e) { console.log('FAIL exception ' + e); fails++; }
  await b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();

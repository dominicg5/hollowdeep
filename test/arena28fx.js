// (arena28 stage 2, Dominic t834u-t854u) the batch's new mechanics, by game events (PGA clock, load promises, logged calls), no fixed sleeps, no renders:
// the popbug's fuse (a hit at or below 4 HP, including a killing blow, lights it; blows by 5 s, coins, 5 HP to her only inside 2.5 m; later hits cannot cancel it), the snail's fireball (it leaves at the Attack's
// hit, the damage lands on impact, the shot goes back to the pool), the size / walk / flight / footprint tables, and her stand-off outside a long or giant body.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'commit' }); await p.waitForFunction(() => typeof setTab === 'function' && typeof CharView !== 'undefined', null, { timeout: 120000 }); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} S.charSex = 'f'; setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok, null, { timeout: 240000 }).catch(() => {}); await p.waitForFunction(() => Explore.on && CharView.st.gnd, null, { timeout: 120000 }).catch(() => {});
  await p.evaluate(() => setTab('char')); await p.waitForFunction(() => CharView.solo && CharView.rig, null, { timeout: 120000 });
  const tap = (sel) => p.evaluate((sel) => { const e = document.querySelector(sel); if (!e || e.disabled) return false; e.click(); return true; }, sel);
  await tap('#pvBtn'); await p.waitForSelector('#pvPanel [data-pvk="sword"]'); await tap('#pvPanel [data-pvk="sword"]'); await p.waitForSelector('#pvPanel [data-swg]');
  await tap('#pvPanel [data-swg="iron"]'); await tap('#pvPanel [data-swt="3"]'); await tap('#pvPanel [data-swh="R"]'); await p.waitForFunction(() => CharView.sw.w > 0.99, null, { timeout: 30000 }).catch(() => {});

  await tap('#swAtk'); await p.waitForFunction(() => CharView.pga.on, null, { timeout: 60000 });
  // the tables
  const D = await p.evaluate(() => { const F = CREATURE_DATA.popbug.fuse, P = CREATURE_DATA.caldera_snail.proj, R = MOB_FX.rows, fl = (id) => R[id] && R[id].fly;
    return { fuse: F && F.belowHp === 4 && F.fuseS === 5 && F.blastR === 2.5 && F.blastDmg === 5 && F.pulseHz[1] > F.pulseHz[0], proj: !!(P && P.speed > 0 && P.size > 0 && P.launch.length === 3 && P.hitR > 0),
      fly: ['mossglider_ray', 'lantern_angler'].every((id) => fl(id) && fl(id).always && fl(id).headY > 1.4 && fl(id).headY < 1.8 && Math.abs(fl(id).h + CREATURE_DATA[id].height / 2 - fl(id).headY) < 0.01), size: [['ledge_lynx', 10], ['sunspot_leopard', 7], ['slatescale_pangolin', 6]].every(([id, k]) => CREATURE_DATA[id].size === k),
      most: SOP28_IDS.filter((id) => (CREATURE_DATA[id].size || 1) >= 2).length, foot: SOP28_IDS.every((id) => CREATURE_DATA[id].foot && CREATURE_DATA[id].foot[0] >= CREATURE_DATA[id].foot[1] * 0.5),
      walk: ['sunarm_gibbon', 'goldgrain_griffin', 'gleamhorn_unicorn', 'coaldigger_badger'].every((id) => CREATURE_DATA[id].clipSpeed.walk >= 1.9), gait: !!(R.sunspot_leopard.gait && R.sunspot_leopard.gait.quad), wince: MOB_FX.FLINCH.backM === 0 && MOB_FX.FLINCH.leanDeg === 0 && MOB_FX.FLINCH.headDeg > 0 && MOB_FX.FLINCH.neckDeg > 0, sizes: SOP28_IDS.every((id) => { const k = CREATURE_DATA[id].size; return k >= 2 && k <= 10; }) }; });
  ok(D.fuse && D.proj && D.fly && D.size && D.most >= 18 && D.foot && D.walk && D.gait && D.wince && D.sizes, 'tables: popbug fuse (4 HP, 5 s, 2.5 m, 5 HP), snail proj, ray + angler on the one fly path at head height, lynx x10 / leopard x7 / pangolin x6, ' + D.most + ' rows x2 or more, a footprint per row, faster walks, the leopard gait, the hit wince (head and neck throw back, no body move), every row x2 to x10 ' + JSON.stringify(D));
  await p.evaluate(() => { CharView.st.gnd.x = 0; CharView.st.gnd.z = 0; CharView.pgaLoadAll(); });
  await p.waitForFunction(() => ['popbug', 'caldera_snail', 'ringmaw_centipede', 'ledge_lynx'].every((id) => { const m = CharView.pga.mobs.find((q) => q.id === id); return m && m.ready; }), null, { timeout: 300000 }).catch(() => {});
  // logs: her damage (Combat.fightHurt), coins (CoinDrops.kill), creature attacks and shots, in PGA clock; no popbug bites (only its blast hurts her here)
  await p.evaluate(() => { const H = window.__H = { hurt: [], coins: [], att: [], shot: [] }, clk = () => CharView.pga.clk; const fh = Combat.fightHurt; Combat.fightHurt = (F, d) => { H.hurt.push([clk(), d]); return fh(F, d); };
    const ck = CoinDrops.kill; CoinDrops.kill = (k, C, x, z) => { H.coins.push([clk(), C.id]); return ck(k, C, x, z); };
    const ca = Combat.creatureAttack; Combat.creatureAttack = (C, ps) => { if (C.id === 'popbug') return { dmg: 0, parried: false, miss: true }; const r = ca(C, ps); H.att.push([clk(), C.id, r.dmg]); return r; };
    const sh = MobFx.shoot; MobFx.shoot = (I, P, aim, cb) => { const o = sh(I, P, aim, cb); H.shot.push([clk(), I.def.id, !!o, I.fx.curT]); return o; };
    CREATURE_DATA.popbug.respawnS = 0.6; for (const m of CharView.pga.mobs) if (m.id !== 'popbug') CharView.pgaPlace(m.id, m.home[0], m.home[1], null, true); });
  const mob = (id) => p.evaluate((id) => { const m = CharView.pga.mobs.find((q) => q.id === id); return { hp: m.hp, dead: m.dead, fuse: m.fuse, ready: m.ready, shots: m.shots, landed: m.landed, hits: m.hits, clk: CharView.pga.clk, blasts: CharView.pga.blasts, blast: CharView.pga.blast }; }, id);
  const clkPast = (t) => p.waitForFunction((t) => CharView.pga.clk >= t, t, { timeout: 600000, polling: 50 });
  const fresh = async () => { await p.waitForFunction(() => { const m = CharView.pga.mobs.find((q) => q.id === 'popbug'); return m.dead <= 0 && m.hp === CREATURE_DATA.popbug.hp; }, null, { timeout: 400000, polling: 50 }); };
  const put = (d) => p.evaluate((d) => { const G = CharView.st.gnd; G.x = 0; G.z = 0; G.goal = null; CharView.pgaPlace('popbug', d, 0, -Math.PI / 2, true); }, d);
  // 1: above 4 HP no fuse; at or below it the fuse lights; a killing blow starts the fuse instead of killing it; later hits cannot cancel it
  await put(1.2); await p.evaluate(() => CharView.pgaDamage('popbug', 3)); const c1 = (await mob('popbug')).clk; await clkPast(c1 + 0.5); const a1 = await mob('popbug');
  await p.evaluate(() => CharView.pgaDamage('popbug', 2)); await p.waitForFunction(() => CharView.pga.mobs.find((q) => q.id === 'popbug').fuse != null, null, { timeout: 300000, polling: 30 }).catch(() => {}); const a2 = await mob('popbug');
  ok(a1.hp === 5 && a1.fuse === null && a2.hp === 3 && a2.fuse !== null && a2.fuse <= 5, `the fuse: none at ${a1.hp} HP (above 4), lit at ${a2.hp} HP (${a2.fuse} s left)`);
  const nc0 = await p.evaluate(() => window.__H.coins.length); await p.evaluate(() => CharView.pgaDamage('popbug', 8)); const k1 = await mob('popbug');
  ok(k1.hp > 0 && k1.dead <= 0 && k1.fuse != null && k1.blasts === 0, `hits after it is lit cannot cancel the fuse: still alive at ${k1.hp} HP, ${k1.fuse} s left, no blast`);
  // 2: a killing blow from full HP lights the fuse; left alone it blows within 5 s: coins, and 5 HP to her inside 2.5 m; the pulse quickens
  await fresh(); await put(1.2); const bBase = (await mob('popbug')).blasts; await p.evaluate(() => { CharView.pgaDamage('popbug', 99); const S = window.__S = []; (function fr() { const m = CharView.pga.mobs.find((q) => q.id === 'popbug'); if (!m.inst || (window.__b0 != null && CharView.pga.blasts > window.__b0 && m.dead > 0)) return; let e = 0; for (const q of m.inst.mats) if (q.emissive && q.type !== 'MeshBasicMaterial') e = Math.max(e, q.emissive.r); S.push([CharView.pga.clk, m.fuseP || 0, e]); requestAnimationFrame(fr); })(); });
  const b0 = await mob('popbug'); ok(b0.hp > 0 && b0.dead <= 0 && b0.fuse != null, `a killing blow starts the fuse instead of killing it (${b0.hp} HP, ${b0.fuse} s left)`);
  await p.evaluate((n) => { window.__b0 = n; }, bBase); await p.waitForFunction((n) => CharView.pga.blasts >= n + 1, bBase, { timeout: 400000, polling: 30 }).catch(() => {}); const b1 = await mob('popbug'); const H2 = await p.evaluate(() => window.__H);
  const lit = b0.clk, dtB = b1.blast ? b1.blast.clk - lit : null, hurtAt = H2.hurt.filter((h) => b1.blast && Math.abs(h[0] - b1.blast.clk) < 0.02), cn = H2.coins.filter((c) => b1.blast && Math.abs(c[0] - b1.blast.clk) < 0.02);
  const S = await p.evaluate(() => window.__S), at = (t) => { let k = 0; while (k < S.length - 1 && S[k + 1][0] <= t) k++; const a = S[k], b = S[Math.min(k + 1, S.length - 1)]; return b[0] > a[0] ? a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]) : a[1]; }, t0 = S.length ? S[0][0] : 0, tN = S.length ? S[S.length - 1][0] : 0, tm = (t0 + tN) / 2, rA = (at(tm) - at(t0)) / (tm - t0 || 1) / (2 * Math.PI), rB = (at(tN) - at(tm)) / (tN - tm || 1) / (2 * Math.PI), eMax = S.reduce((m, q) => Math.max(m, q[2]), 0), pA = +rA.toFixed(2), pB = +rB.toFixed(2);
  ok(b1.blasts === bBase + 1 && dtB !== null && dtB <= 5.05 && dtB > 4.7 && b1.blast.d <= 2.5 && b1.blast.hurt === 5 && hurtAt.some((h) => h[1] === 5) && cn.length === 1 && b1.dead > 0, `left alone it blows ${dtB && dtB.toFixed(2)} s after lighting (<= 5): coins paid (${cn.length}), ${b1.blast && b1.blast.d} m from her -> ${hurtAt.map((h) => h[1])} HP`);
  ok(pB > pA * 1.5 && pA >= 1 && eMax > 0.3 && tN - t0 > 4, `it pulses red, faster and faster: ${pA} pulses/s over the first half of the fuse, ${pB} over the second (red glow up to ${eMax.toFixed(2)})`);
  // 3: outside the blast radius it still blows and pays, but she takes nothing
  await fresh(); await put(7); const oBase = (await mob('popbug')).blasts; await p.evaluate(() => CharView.pgaDamage('popbug', 5)); const o0 = await mob('popbug'); await p.waitForFunction((n) => CharView.pga.blasts >= n + 1, oBase, { timeout: 400000, polling: 30 }).catch(() => {}); const o1 = await mob('popbug'); const H3 = await p.evaluate(() => window.__H);
  const oh = H3.hurt.filter((h) => o1.blast && Math.abs(h[0] - o1.blast.clk) < 0.02), oc = H3.coins.filter((c) => o1.blast && Math.abs(c[0] - o1.blast.clk) < 0.02);
  ok(o1.blasts === oBase + 1 && o1.blast.d > 2.5 && o1.blast.hurt === 0 && oh.length === 0 && oc.length === 1, `blown ${o1.blast && o1.blast.d} m from her (outside 2.5 m): coins paid (${oc.length}), 0 HP to her (${oh.length} hurts at the blast)`);
  // 4: the snail's fireball - launched at the Attack's hit, damage only when it lands, the shot back in the pool
  await p.evaluate(() => { const G = CharView.st.gnd; G.x = 0; G.z = 0; G.goal = null; CharView.pgaPlace('popbug', 20, 0, 0, true); CharView.pgaPlace('caldera_snail', -3.2, -1.2, Math.atan2(3.2, 1.2), true); CharView.pgaProvoke('caldera_snail'); });
  await p.waitForFunction(() => window.__H.att.filter((a) => a[1] === 'caldera_snail').length >= 2, null, { timeout: 600000, polling: 50 }).catch(() => {});
  const SN = await p.evaluate(() => { const H = window.__H; return { shot: H.shot.filter((s) => s[1] === 'caldera_snail'), att: H.att.filter((a) => a[1] === 'caldera_snail'), hurt: H.hurt, live: MobFx.shots, pool: MobFx.shotPool, m: CharView.pga.mobs.find((q) => q.id === 'caldera_snail') }; });
  const pair = SN.att.map((a) => { const s = SN.shot.filter((x) => x[0] <= a[0] + 1e-6).pop(); return s ? +(a[0] - s[0]).toFixed(3) : null; });
  ok(SN.shot.length >= 2 && SN.shot.every((s) => s[2] && s[3] >= 0.6 - 1e-3 && s[3] < 0.75) && pair.every((d) => d !== null && d >= 0.3 && d < 2), `the snail fires at its Attack's hit (clip ${SN.shot.map((s) => s[3].toFixed(2))} s) and each attack roll lands on impact, ${pair} s after its shot (never at the launch)`);
  const dm = SN.att.filter((a) => a[2] > 0), hurtOk = dm.every((a) => SN.hurt.some((h) => Math.abs(h[0] - a[0]) < 0.02 && h[1] === a[2]));
  ok(dm.length >= 1 && hurtOk && SN.m.hits >= 1 && SN.pool >= 1, `fireballs that land hurt her (${dm.map((a) => a[2])} HP, ${SN.m.hits} hits of ${SN.m.landed} landed); spent shots go back to the pool (${SN.pool} pooled, ${SN.live} in flight)`);
  // 5: her stand-off from the body surface (the footprint capsule) - a long centipede and the x10 lynx: she stops and swings outside the body, inside her reach
  const SO = [];
  for (const [id, x, z] of [['ringmaw_centipede', -11, 0], ['lumenjaw_croc', 0, 12], ['ledge_lynx', 0, -16]]) {
    await p.evaluate(([id, x, z]) => { const G = CharView.st.gnd; G.x = 0; G.z = 0; G.goal = null; CharView.pgaPlace('caldera_snail', -20, 0, 0, true); CharView.pgaPlace(id, x, z, Math.PI / 2, true); window.__sw0 = CharView.pga.swings.length; CharView.pgaEngage(id); }, [id, x, z]);
    await p.waitForFunction(() => CharView.pga.swings.length > window.__sw0, null, { timeout: 600000, polling: 50 }).catch(() => {});
    SO.push(await p.evaluate((id) => ({ id, gap: CharView.pgaGap(id), sw: CharView.pga.swings.length - window.__sw0 }), id)); await p.evaluate(() => CharView.pgaEnd && 0); }
  ok(SO.every((s) => s.sw >= 1 && s.gap >= 0.5 && s.gap <= 1.7 + 0.6), `she swings from outside the body, within her reach (gap to the body surface, m): ${JSON.stringify(SO)}`);
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();

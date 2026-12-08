// Status HUD (Art hud_status_v4 final: glass heart + miner's lantern, bottom left): fill level follows hp/max and lum/cap, the Book button's old "+x/min" pill and
// lantern bar are gone, and the + / - rate signs show for gaining / losing (none when balanced or full). No renders beyond the map.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'load' });
    await p.waitForTimeout(3000); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok, null, { timeout: 280000 }).catch(() => {});
    await p.waitForFunction(() => { const bt = document.getElementById('hdBoot'); return !(bt && bt.classList.contains('on')); }, null, { timeout: 240000 }).catch(() => {});
    await p.waitForTimeout(2500);
    const lvl = (set) => p.evaluate(async (o) => { StatusHud.set(o); await new Promise((r) => setTimeout(r, 300));
      const y = (sel) => { const g = document.querySelector(sel + ' .s4Lv'); return g ? parseFloat(g.style.transform.replace('translateY(', '')) : null; }; const M = StatusHud.T.META;
      const ex = (k, f) => { const m = M[k]; if (f <= 0) return m.gy1 + 3; if (f >= 1) return m.gy0 - 6; const x = f * 20, i = Math.floor(x); return Math.min(m.gy1 - 1.5, m.vol[i] + (m.vol[i + 1] - m.vol[i]) * (x - i)); };
      const hk = document.querySelector('.s4Hp').dataset.k, lk = document.querySelector('.s4Lm').dataset.k;
      return { hy: y('.s4Hp'), ly: y('.s4Lm'), hx: ex(hk, o.hp / o.max), lx: ex(lk, o.lum / o.cap), hk, lk, nums: [...document.querySelectorAll('#stHud .s4N')].map((e) => e.textContent) }; }, set);
    const A = await lvl({ hp: 20, max: 80, lum: 15, cap: 60, net: 0 }), Bm = await lvl({ hp: 40, max: 80, lum: 30, cap: 60, net: 0 }), C = await lvl({ hp: 80, max: 80, lum: 60, cap: 60, net: 0 });
    console.log(JSON.stringify({ A, Bm, C }));
    ok(A.hk === 'F_heart' && A.lk === 'F_lamp', 'the heart and the lantern are the approved C heart + B lantern combination (' + A.hk + ', ' + A.lk + ')');
    ok(Math.abs(A.hy - A.hx) < 0.8 && Math.abs(Bm.hy - Bm.hx) < 0.8 && Math.abs(C.hy - C.hx) < 0.8, 'heart fill level follows hp / max (25%, 50%, 100%)');
    ok(Math.abs(A.ly - A.lx) < 0.8 && Math.abs(Bm.ly - Bm.lx) < 0.8 && Math.abs(C.ly - C.lx) < 0.8, 'lantern fill level follows lum / cap (25%, 50%, 100%)');
    ok(A.hy > Bm.hy && Bm.hy > C.hy && A.ly > Bm.ly && Bm.ly > C.ly, 'more health / Lumenescence = a higher level');
    ok(Bm.nums.join() === '40,30', 'the numbers under the heart and lantern are hp and Lumenescence (' + Bm.nums + ')');
    const oldPill = await p.evaluate(() => { const h = document.getElementById('abBtn'); return { hud: !!h, btn: !!(h && h.querySelector('button')), pill: !!(h && (h.querySelector('.pl') || /\/min/.test(h.textContent))), bar: !!(h && h.querySelector('.lv')) }; });
    ok(oldPill.btn && !oldPill.pill && !oldPill.bar, 'the Book button stays, the "+x/min" pill and the blue lantern bar under it are gone ' + JSON.stringify(oldPill));
    const sg = async (net, lum) => { await p.evaluate((o) => StatusHud.set(o), { hp: 40, max: 80, lum, cap: 60, net }); await p.waitForTimeout(1500); return p.evaluate(() => { const l = document.querySelector('.s4Lm'); return { up: l.classList.contains('up'), down: l.classList.contains('down'), bal: l.classList.contains('bal'), ch: [...l.querySelectorAll('.s4Sg i')].map((i) => i.textContent).join('') }; }); };
    const up = await sg(1.2, 30), dn = await sg(-1.2, 30), bal = await sg(0, 30), full = await sg(1.2, 60), emp = await sg(-1.2, 0);
    ok(up.up && /^\++$/.test(up.ch), 'gaining shows the + signs ' + JSON.stringify(up));
    ok(dn.down && /^\u2212+$/.test(dn.ch), 'losing shows the \u2212 signs ' + JSON.stringify(dn));
    ok(bal.bal && !bal.up && !bal.down, 'balanced shows no signs');
    ok(!full.up && !emp.down, 'full never shows + and empty never shows \u2212');
    const real = await p.evaluate(() => { const l = StatusHud.live(); return typeof l.net === 'number' && l.cap > 0; });
    ok(real, 'the live values come from the game (hp, Lumenescence, cap, net rate)');
    ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  } finally { await b.close(); }
  console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();

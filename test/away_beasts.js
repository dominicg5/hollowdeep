// (t1293u) THE 'WHILE YOU WERE AWAY' CARD LISTS WHAT THE BEASTS AND PETS DID: a real return (simulateAway -> awayReturn) with You on idle combat in the centre, two beasts on idle combat in side slots
// (each with its own walk-based rate), a following beast in the active party, and the Mole on idle smithing in a side slot. Checks one row per beast / pet in the card's row style, the beast's own kills,
// and the Mole's smithing output. Waits on game events / DOM, never on fixed delays. URL=<served index.html>, SHOT=<dir> writes away_beasts.png.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:18877/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.route('**/version.json*', (r) => r.fulfill({ contentType: 'application/json', body: '{"b":"away-beasts-test"}' }));
    await p.goto(URL + '?t=' + Date.now());
    await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof AwayScreen !== 'undefined' && typeof MoleSmith !== 'undefined', null, { timeout: 120000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 240000 });
    await p.waitForFunction(() => { const bt = document.getElementById('hdBoot'); return !(bt && bt.classList.contains('on') && !bt.classList.contains('out')); }, null, { timeout: 200000 }).catch(() => {});
    await p.evaluate(() => { const F = Explore.ledgeFront(); Explore.enter(F.x, F.y); for (let i = 0; i < 8; i++) Explore.tick(1 / 30);
      const g = WorldGolems.list.find((q) => q.id === 'golem_tin_f01_00'), WS = Explore.WS, k = Explore.reach(g.sx + WS * 30, g.sy); Explore.enter(k[0], k[1]); for (let i = 0; i < 10; i++) Explore.tick(1 / 30);
      Combat.setLevel(35, S); Equip.unequipAll(); S.swordL = S.swordR = null; Craft.add('bag', 'tool:sword_iron', 1); Equip.equipSword('iron', 'R'); WorldGolems.W.F = null;
      const st = document.createElement('style'); st.textContent = '#hdUpd,#hdBuild,#toast{display:none !important}'; document.head.appendChild(st);
      IdleCombat.hold(true); BeastBond.hold(true); MoleSmith.manual = true; Beasts.setRng(() => 0.9999); save(); });
    await p.waitForFunction(() => { Explore.tick(1 / 30); return Creatures.ready('tin_golem') && Explore.playHudOk && Explore.playHudOk(); }, null, { timeout: 90000, polling: 100 });

    const R = await p.evaluate(async () => { const H = 3600e3, now = Date.now();
      S.idle = { v: 1, main: null, last: null };
      const fol = Beasts.dev.grant('pebblepuff').uid; Beasts.equipActive(fol, 0);          // a following beast (active party)
      const b1 = Beasts.dev.grant('lumen_mushroom').uid, b2 = Beasts.dev.grant('reed_crab').uid;
      IdleCombat.start('tin_golem'); const m = IdleCombat.main(); m.fighter = 'her';
      const s1 = IdleCombat.startSlot('n', 'tin_golem', b1), s2 = IdleCombat.startSlot('ne', 'tin_golem', b2);
      Craft.add('vault', 'ore:copper', 4000); Craft.add('vault', 'ore:tin', 4000); const ms = MoleSmith.send({ slot: 'e' });
      const jobs = IdleCombat.slotJobs().map((j) => ({ slot: j.slot, fighter: j.fighter }));
      for (const j of [m].concat(IdleCombat.slotJobs())) { j.at = now - 8 * H; j.frac = 0; }
      const moleRec = S.mole && S.mole.smith; if (moleRec) moleRec.at = now - 8 * H;
      S.beasts.bondAt = now - 8 * H;
      const sum = simulateAway(8 * H); awayReturn(sum);
      await new Promise((q) => { const t = () => (document.getElementById('idleAway') ? q() : setTimeout(t, 100)); t(); });
      const c = document.getElementById('idleAway'), L = IdleCombat.st().last;
      const rows = [...c.querySelectorAll('.awRow')].map((e) => ({ task: e.dataset.task, name: (e.querySelector('.awRowName') || {}).textContent, sub: ((e.querySelector('.awRowSub') || {}).textContent) || '', meds: [...e.querySelectorAll('.awMed')].map((i) => i.getAttribute('src').split('/').pop()), chips: [...e.querySelectorAll('.chip')].map((x) => x.textContent.trim()) }));
      const im = [...c.querySelectorAll('img')]; await Promise.all(im.map((i) => (i.complete ? 0 : new Promise((q) => { i.onload = i.onerror = q; }))));
      return { fol, b1, b2, s1, s2, ms, jobs, mole: MoleSmith.state(), L: L && { jobs: L.jobs, kills: L.kills }, rows, bad: im.filter((i) => !(i.naturalWidth > 0)).map((i) => i.getAttribute('src')), text: c.textContent }; });
    console.log(JSON.stringify(R, null, 1));
    const nm = (id) => id;
    const beastRows = R.rows.filter((r) => r.task === 'beasts');
    ok(R.s1 && R.s2 && R.ms && R.ms.ok, 'setup: two side-slot beasts on idle combat and the Mole on idle smithing in a side slot');
    ok(R.L && Array.isArray(R.L.jobs) && R.L.jobs.length >= 3, 'the away summary keeps one entry per idle job: ' + JSON.stringify(R.L && R.L.jobs && R.L.jobs.map((j) => j.slot + ':' + j.fighter)));
    ok(beastRows.length >= 3, 'one row per beast / pet on the card: ' + beastRows.map((r) => r.name).join(' | '));
    const sides = (R.L && R.L.jobs || []).filter((j) => j.slot !== 'c' && j.mode === 'combat');
    for (const j of sides) { const row = beastRows.find((r) => r.chips.some((c) => c === `${j.kills.toLocaleString('en-US')} kills`)); ok(j.kills > 0 && !!row, `side slot ${j.slot}: the beast's own ${j.kills} kills are on its row` + (row ? ' (' + row.name + ': ' + row.chips.join(' | ') + ')' : '')); }
    const moleRow = beastRows.find((r) => /Mole/.test(r.name));
    ok(!!moleRow && moleRow.chips.some((c) => /^\u00D7[\d,]+ /.test(c)), 'the Mole has a row with his smithing output: ' + (moleRow ? moleRow.chips.join(' | ') : 'none'));
    ok(!/\b(She|He|she|he)\b/.test(R.text), 'no She / He on the card');
    ok(R.bad.length === 0, 'every icon loads' + (R.bad.length ? ': ' + R.bad.join() : ''));
    if (process.env.SHOT) { await p.evaluate(() => { const st = document.createElement('style'); st.textContent = '#toasts{display:none !important}'; document.head.appendChild(st); const l = document.querySelector('#idleAway .awList'); l.scrollTop = l.scrollHeight; l.dispatchEvent(new Event('scroll')); });
      await p.screenshot({ path: process.env.SHOT + '/away_beasts.png', timeout: 170000 }); }
    ok(errs.filter((e) => !/favicon|WebGL|GPU/i.test(e)).length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  } finally { await b.close(); }
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

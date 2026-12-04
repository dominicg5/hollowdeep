// (Dominic 3 Dec 2026: the All drills button is no longer necessary; that info shows when you tap a slot with a drill.
// The idle combat preview drops the beast row and shows two buttons: Tethers (existing Socket 1/2/3 Equip) and Idle Task
// (registry of Idle combat / Idle mining, open for future idle skills). Idle Task has a Send / Recall row per slot, including the centre, without the old send-hint subtitle.)
// Waits on game events / frames (HD_READY, M3, boot screen, requestAnimationFrame), not fixed delays. SHOT=<dir> writes the four menu shots.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: process.env.SHOT ? 2 : 1 });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const frame = () => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'load' });
  await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 120000 });
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok, null, { timeout: 200000 });
  await p.waitForFunction(() => { const bt = document.getElementById('hdBoot'); return !(bt && bt.classList.contains('on')); }, null, { timeout: 200000 }).catch(() => console.log('boot screen still up'));
  await p.evaluate(() => { const F = Explore.ledgeFront(); Explore.enter(F.x, F.y); for (let i = 0; i < 12; i++) Explore.tick(1 / 30); Explore.drillHud(); });
  await p.waitForFunction(() => { Explore.drillHud(); const h = document.getElementById('idleHud'); return !!(h && h.classList.contains('on') && h.querySelector('button.ih')); }, null, { timeout: 60000 });

  // A. the Idle Menu home: two buttons, no All drills, Close centred, no beast preview
  const A = await p.evaluate(async () => { IdleMenu.open(); IdleMenu.select('c'); await new Promise((r) => requestAnimationFrame(r));
    const m = document.getElementById('idleMenu'), P = m.querySelector('.imPanel'), foot = m.querySelector('.imFoot');
    const acts = [...P.querySelectorAll('[data-act]')].map((x) => ({ act: x.dataset.act, txt: x.textContent.trim() }));
    const footBtns = [...(foot ? foot.querySelectorAll('button') : [])].map((x) => ({ act: x.dataset.act, txt: x.textContent.trim(), r: x.getBoundingClientRect() }));
    const sheet = m.querySelector('.imLeather').getBoundingClientRect();
    const close = footBtns.find((x) => x.act === 'close');
    const mid = close ? (close.r.left + close.r.right) / 2 : 0, sheetMid = (sheet.left + sheet.right) / 2;
    const title = P.querySelector('.imT'), home = P.querySelector('.imHome');
    const cR = P.getBoundingClientRect(), tR = title && title.getBoundingClientRect(), hR = home && home.getBoundingClientRect();
    const leather = m.querySelector('.imLeather'), circ = m.querySelector('.imCircle');
    const lR = leather && leather.getBoundingClientRect(), kR = circ && circ.getBoundingClientRect();
    const leftM = lR ? cR.left - lR.left : null, rightM = lR ? lR.right - cR.right : null;
    return { on: m.classList.contains('on'), acts, footBtns, footTxt: foot ? foot.textContent : '', panel: P.textContent, beast: !!P.querySelector('[data-beast-row]'), all: !!(m.querySelector('[data-act=drills]') || /All drills/i.test(m.textContent)),
      closeCx: mid, sheetMid, closeOff: Math.abs(mid - sheetMid), view: P.dataset.view, title: title && title.textContent.trim(),
      cardH: cR.height, gap: (hR && tR) ? hR.top - tR.bottom : null, btnUnder: !!(hR && tR && hR.top >= tR.bottom - 1),
      leftM, rightM, dxRing: (cR && kR) ? (cR.left + cR.right) / 2 - (kR.left + kR.right) / 2 : null, inside: !!(lR && cR.left >= lR.left - 0.5 && cR.right <= lR.right + 0.5) }; });
  console.log(JSON.stringify({ acts: A.acts, foot: A.footBtns.map((x) => x.act + ':' + x.txt), closeOff: A.closeOff, all: A.all, beast: A.beast, cardH: A.cardH, gap: A.gap }));
  ok(A.on && A.acts.some((x) => x.act === 'tethers' && /Tethers/.test(x.txt)) && A.acts.some((x) => x.act === 'task' && /Idle Task/.test(x.txt)), 'the centre slot panel shows Tethers and Idle Task');
  ok(A.acts.length === 2 && !A.acts.some((x) => x.act === 'list' || x.act === 'mlist'), 'the preview itself is just those two buttons (Idle combat / Idle mining live under Idle Task)');
  ok(!A.all && !A.footBtns.some((x) => x.act === 'drills') && A.footBtns.length === 1 && A.footBtns[0].act === 'close', 'the All drills button is gone; the footer has only Close');
  ok(A.closeOff < 20, `Close is centred in the footer (offset ${A.closeOff.toFixed(1)} px)`);
  ok(!A.beast && !/No beast|Fights beside her/.test(A.panel), 'the beast row is not on the slot home panel (it lives under Idle Task)');
  ok(A.btnUnder && A.gap != null && A.gap < 28 && A.cardH < 160, `the two buttons sit right under the title (gap ${A.gap && A.gap.toFixed(1)} px, panel ${A.cardH && A.cardH.toFixed(0)} px, no tall blank gap)`);
  ok(A.title === 'Tether here' && !/Centre/.test(A.panel), 'the main port pop-up is titled “Tether here” and does not say Centre');
  ok(A.inside && A.leftM != null && A.rightM != null && A.leftM > 4 && A.rightM > 4 && Math.abs(A.leftM - A.rightM) < 2 && Math.abs(A.dxRing) < 3, `the pop-up is centred in the Idle panel (margins ${A.leftM && A.leftM.toFixed(1)} / ${A.rightM && A.rightM.toFixed(1)} px, dx vs ring ${A.dxRing && A.dxRing.toFixed(1)} px)`);
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/menu.png', timeout: 170000 });
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/two_buttons.png', timeout: 170000 });

  // B. Idle Task on the centre/main slot: registry + a per-slot Send / Recall row, no send-hint subtitle; Idle combat opens the nearby list; Idle mining if present
  const B = await p.evaluate(async () => { document.querySelector('#idleMenu [data-act=task]').click(); await new Promise((r) => requestAnimationFrame(r));
    const P = document.querySelector('#idleMenu .imPanel');
    const tasks = [...P.querySelectorAll('[data-task]')].map((r) => ({ id: r.dataset.task, txt: r.textContent.trim() }));
    const acts = [...P.querySelectorAll('[data-act]')].map((x) => x.dataset.act);
    const hasMine = typeof IdleMine !== 'undefined';
    const beast = P.querySelector('[data-beast-row]');
    const cR = P.getBoundingClientRect();
    return { view: P.dataset.view, title: P.querySelector('.imT') && P.querySelector('.imT').textContent, tasks, acts, hasMine, panelSlot: P.dataset.slotPanel,
      beast: !!(beast), beastSlot: beast && beast.dataset.beastRow, beastTxt: beast ? beast.textContent : '', hint: /Fights beside her/.test(P.textContent),
      combat: tasks.some((t) => t.id === 'combat' && /Idle combat/.test(t.txt)),
      mining: tasks.some((t) => t.id === 'mining' && /Idle mining/.test(t.txt)), cardH: cR.height }; });
  console.log(JSON.stringify(B));
  ok(B.view === 'task' && /Idle Task/.test(B.title) && B.combat, 'Idle Task opens the registry with Idle combat');
  ok(B.hasMine ? B.mining : !B.mining, B.hasMine ? 'Idle mining is in the registry' : 'Idle mining is omitted until that skill is on the build');
  ok(B.panelSlot === 'c' && B.beast && B.beastSlot === 'c' && /No beast|Send|Recall/.test(B.beastTxt), 'the centre / main port Idle Task has its own beast Send / Recall row');
  ok(!B.hint, 'the “Fights beside her in idle combat” subtitle is gone');
  ok(B.cardH <= 308, `Idle Task panel hugs its rows (${B.cardH && B.cardH.toFixed(0)} px)`);
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/idle_task.png', timeout: 170000 });
  const B2 = await p.evaluate(async () => { document.querySelector('#idleMenu [data-act=list]').click(); await new Promise((r) => requestAnimationFrame(r));
    const P = document.querySelector('#idleMenu .imPanel');
    return { view: P.dataset.view, title: P.querySelector('.imT') && P.querySelector('.imT').textContent, rows: P.querySelectorAll('.imRow[data-kind]').length || P.querySelectorAll('.imEmpty').length }; });
  ok(B2.view === 'list' && /Nearby enemies/.test(B2.title), 'Idle combat from the registry opens the nearby-enemies list');
  await p.evaluate(async () => { document.querySelector('#idleMenu [data-act=back]').click(); await new Promise((r) => requestAnimationFrame(r)); document.querySelector('#idleMenu [data-act=back]').click(); await new Promise((r) => requestAnimationFrame(r)); });

  // C. Tethers: the same Socket 1/2/3 Equip rows
  const C = await p.evaluate(async () => { document.querySelector('#idleMenu [data-act=tethers]').click(); await new Promise((r) => requestAnimationFrame(r));
    const P = document.querySelector('#idleMenu .imPanel');
    const rows = [...P.querySelectorAll('[data-thr]')].map((r) => ({ i: r.dataset.thr, txt: r.textContent.trim(), eq: !!(r.querySelector('[data-act=tequip]')) }));
    return { view: P.dataset.view, title: P.querySelector('.imT') && P.querySelector('.imT').textContent, rows, n: rows.length, hasEquip: rows.some((r) => r.eq), txt: P.textContent }; });
  console.log(JSON.stringify({ view: C.view, title: C.title, n: C.n, rows: C.rows }));
  ok(C.view === 'teth' && C.title === 'Tethers' && !/Centre/.test(C.title) && C.n >= 1 && C.hasEquip && /Socket|Equip|Empty/.test(C.txt), 'Tethers opens the existing equipment sockets (Socket N with Equip); the title does not say Centre');
  await p.evaluate(async () => { document.querySelector('#idleMenu [data-act=back]').click(); await new Promise((r) => requestAnimationFrame(r)); });

  // D. a ring slot with a drill: the old All drills stats, plus slot actions, no All drills button, no beast preview
  const D0 = await p.evaluate(() => { Skills.migrate(); S.skills.mining = Math.max(S.skills.mining || 0, Skills.xpToReach(30)); if (!S.combat) Combat.migrate(); S.combat.xp = Math.max(S.combat.xp || 0, Math.ceil(Combat.xpTo(20)));
    if (S.res) S.res.coal = Math.max(S.res.coal || 0, 40); Craft.bag(); if (Craft.have('bit:mithril') < 1) Craft.add('bag', 'bit:mithril', 2);
    Explore.build(); const F = Explore.ledgeFront(), N = Explore.ORE.nodes.filter((n) => !n.cliff && Explore.oreStand(n)).sort((a, c) => Math.hypot(a.x - F.x, a.y - F.y) - Math.hypot(c.x - F.x, c.y - F.y));
    let d = null; for (const n of N.slice(0, 16)) { d = Explore.drillDeploy(n, { bit: 'mithril' }); if (d) break; } if (!d) return { err: 'no drill (slots ' + Skills.slotsUnlocked() + ')' };
    const linked = LumenCircle.link('n', d.id); return { id: d.id, type: d.type, tier: d.tier, linked, linkOf: LumenCircle.linkOf('n'), openN: IdleSlots.open('n') }; });
  console.log(JSON.stringify(D0));
  ok(D0 && !D0.err && D0.linked && D0.linkOf === D0.id, 'a field drill is linked to the North slot');
  const D = await p.evaluate(async () => { IdleMenu.select('n'); await new Promise((r) => requestAnimationFrame(r));
    const m = document.getElementById('idleMenu'), P = m.querySelector('.imPanel'), t = P.textContent;
    const tiles = {}; P.querySelectorAll('[data-drill-stats] [data-k]').forEach((e) => { tiles[e.dataset.k] = e.textContent.trim(); });
    const sum = P.querySelector('[data-drill-sum]'), next = P.querySelector('[data-drill-next]');
    const acts = [...P.querySelectorAll('[data-act]')].map((x) => x.dataset.act);
    let rate = 0, oh = 0, st = '', coal = 0, used = 0, slots = 0, flow = null;
    const d = Explore.fieldDrills().find((q) => q.id === LumenCircle.linkOf('n'));
    if (d && Explore.drillFlow) { flow = Explore.drillFlow(d); rate = flow.rate; oh = d.on ? flow.oreH : 0; st = Explore.drillStatusText(d); }
    coal = Math.floor((S.res && S.res.coal) || 0); used = Explore.fieldDrills().length; slots = Skills.slotsUnlocked();
    const slotsEl = {}; for (const e of m.querySelectorAll('.imSlot')) slotsEl[e.dataset.slot] = { sel: e.classList.contains('sel'), next: e.classList.contains('next'), lab: (e.querySelector('.lab') || {}).textContent || e.textContent };
    const cR = P.getBoundingClientRect();
    return { t, tiles, sum: sum && sum.textContent, next: next && next.textContent, acts, beast: !!P.querySelector('[data-beast-row]'), all: !!(m.querySelector('[data-act=drills]') || /All drills/i.test(m.textContent)),
      rate, oh, st, coal, used, slots, type: d && d.type, bit: d && d.tier, flowOn: !!(d && d.on), view: P.dataset.view, slotsEl, cardH: cR.height, panelSlot: P.dataset.slotPanel }; });
  console.log(JSON.stringify({ tiles: D.tiles, sum: D.sum, next: D.next, acts: D.acts, st: D.st, rate: D.rate, oh: D.oh, slotsEl: D.slotsEl, cardH: D.cardH }));
  ok(D.tiles.ore && new RegExp(D.tiles.ore, 'i').test(D.t) && /Copper|Tin|Iron|Gold|Coal|Mithril|Runite|Lumenite/.test(D.t), 'tapped drill slot: ore type');
  ok(D.tiles.bit && /Mithril bit/i.test(D.tiles.bit) && !/Drill Stand/.test(D.t), 'tapped drill slot: bit tier, no stand');
  ok(D.tiles.rate && D.tiles.rate.indexOf(Number(D.rate).toFixed(1)) >= 0 && /→/.test(D.tiles.rate) && /ore\/h/.test(D.tiles.rate), `tapped drill slot: ore/h → effective (${D.tiles.rate})`);
  ok(D.tiles.stat && /Running|Out of coal|Idle|No bit|too soft|Paused|Stalled/.test(D.tiles.stat), 'tapped drill slot: status');
  const coalN = D.sum && D.sum.match(/vault coal (\d+)/); ok(D.sum && new RegExp(D.used + ' / ' + D.slots + ' slots in use').test(D.sum) && /running/.test(D.sum) && coalN && Math.abs(+coalN[1] - D.coal) <= 1, 'tapped drill slot: slots in use, running total, vault coal');
  ok(D.next && (/Next slot: Mining/.test(D.next) || /All 9 slots unlocked/.test(D.next)) && /Mining Lv/.test(D.next), 'tapped drill slot: next slot / Mining level');
  ok(/ore\/h → vault/.test(D.t), 'tapped drill slot: ore/h → vault legend');
  ok(D.acts.includes('toggle') && D.acts.includes('relink') && D.acts.includes('unlink'), 'Pause / Change drill / Unlink stay on the slot');
  ok(D.acts.includes('tethers') && D.acts.includes('task'), 'Tethers and Idle Task stay reachable from a drill slot');
  ok(!D.all && !D.beast, 'no All drills button and no beast preview on the drill slot panel');
  ok(!/Centre/.test(D.t), 'an outer-slot pop-up does not say Centre');
  ok(D.panelSlot === 'n' && D.slotsEl.n && D.slotsEl.n.sel && !Object.keys(D.slotsEl).some((k) => k !== 'n' && D.slotsEl[k].sel), 'the gold selected highlight is on the tapped North slot, not another socket');
  ok(D.cardH > 140 && D.cardH <= 310, `the drill-slot panel still fits its stats (${D.cardH && D.cardH.toFixed(0)} px)`);
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/drill_slot.png', timeout: 170000 });
  const E = await p.evaluate(async () => { document.querySelector('#idleMenu [data-act=task]').click(); await new Promise((r) => requestAnimationFrame(r));
    const P = document.querySelector('#idleMenu .imPanel'); const beast = P.querySelector('[data-beast-row]');
    return { view: P.dataset.view, panelSlot: P.dataset.slotPanel, beastSlot: beast && beast.dataset.beastRow, beastTxt: beast ? beast.textContent : '', hint: /Fights beside her/.test(P.textContent) }; });
  console.log(JSON.stringify(E));
  ok(E.view === 'task' && E.panelSlot === 'n' && E.beastSlot === 'n' && /No beast|Send|Recall/.test(E.beastTxt), 'a ring slot Idle Task has its own beast Send / Recall row');
  ok(!E.hint, 'no send-hint subtitle on a ring slot Idle Task either');
  await p.evaluate(() => IdleMenu.close());

  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();

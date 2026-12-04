// Dominic 4 Dec: (1) a drill linked to the unlocked MAIN port shows in the Idle Menu on the map (drill panel + centre state), not just the combat / idle-task options;
// (2) the number on the Idle Menu button = idle tasks really running on open ports (TetherPorts.running), live, never locked ports; (3) the button's icon is the same 64 px box as the other round HUD buttons.
// Waits on HD_READY and game state. No renders.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'load' });
  await p.waitForFunction(() => !!window.HD_READY && typeof S !== 'undefined' && S && typeof TetherPorts !== 'undefined' && typeof IdleMenu !== 'undefined', null, { timeout: 300000 });
  const r = await p.evaluate(async () => { const o = {}, LC = LumenCircle, badge = () => { const e = document.querySelector('#idleHud .ih .n'); return e ? +e.textContent : 0; };
    try { closeModalQuiet(); } catch (e) {} if (!S.combat) Combat.migrate(); Combat.setLevel(1); Skills.migrate(); S.skills.mining = Math.max(S.skills.mining || 0, Skills.xpToReach(10));
    Explore.build(); if (Craft.get('bag', 'bit:bronze') < 4) Craft.add('bag', 'bit:bronze', 4);
    const N = Explore.ORE.nodes, near = N.filter((n) => !n.cliff && Explore.oreStand(n))[0], d = Explore.drillState().list.find((q) => !q.camp) || Explore.drillDeploy(near, { bit: 'bronze' }); if (!d) return { err: 'no drill' };
    S.lumenCircle = S.lumenCircle || {}; d.on = true; d.off = false;
    // (1) the main port
    o.linkC = LC.link('c', d.id); o.linkN = LC.link('n', d.id); /* n is locked at Combat 1 */
    IdleMenu.hud(true); IdleMenu.open(); IdleMenu.select('c'); IdleMenu.render();
    const panel = () => document.querySelector('#idleMenu .imPanel'), cslot = () => document.querySelector('#idleMenu [data-slot=c]');
    o.panel = { stats: !!panel().querySelector('[data-drill-stats]'), toggle: !!panel().querySelector('[data-act=toggle]'), relink: !!panel().querySelector('[data-act=relink]'), state: cslot().dataset.state, tasks: !!panel().querySelector('[data-idle-task]') };
    panel().querySelector('[data-act=toggle]').click(); o.paused = { off: d.off, state: cslot().dataset.state, running: TetherPorts.running().length }; panel().querySelector('[data-act=toggle]').click(); o.resumed = { off: d.off, state: cslot().dataset.state };
    // an idle task on the same port keeps the drill link
    d.on = true; d.off = false; const sl = LC.slot('c').task; S.idle = S.idle || { v: 1, main: null, last: null };
    // (2) the number
    IdleMenu.hud(true); IdleMenu.close(); const live = () => { IdleMenu.hud(true); return { n: TetherPorts.running().length, badge: badge() }; };
    o.n1 = live(); // the drill on the main port
    S.idle.main = { mode: 'combat', kind: 'x', name: 'Test', level: 1, state: 'fighting', anchor: { x: 0, y: 0 }, since: Date.now(), at: Date.now(), kills: 0, xp: 0, coins: 0 }; o.n2 = live(); // + her idle task
    d.off = true; d.on = false; o.n3 = live(); // the drill paused: only her task
    S.idle.main.state = 'paused'; o.n4 = live(); // nothing
    S.idle.main = null; d.off = false; d.on = true;
    // a drill sitting on a locked port (old save) never counts
    delete S.lumenCircle.task.c; S.lumenCircle.task.n = 'drill:' + d.id; S.lumenCircle.active = S.lumenCircle.active || {}; S.lumenCircle.active.n = true; o.locked = { capped: TetherPorts.capped('n'), running: TetherPorts.running().length, badgeBefore: live().badge };
    LC.sync(true); o.locked.after = { running: TetherPorts.running().length, off: d.off, link: LC.linkOf('n') };
    // (3) the icon box
    const cs = (e, pe) => getComputedStyle(e, pe || null), ih = document.querySelector('#idleHud .ih'), map = document.getElementById('exMapBtn'), bag = document.getElementById('exBagBtn');
    o.size = { btn: [cs(ih).width, cs(ih).height], art: [cs(ih, '::before').width, cs(ih, '::before').height, cs(ih, '::before').backgroundSize], map: [cs(map).width, cs(map).height, cs(map).backgroundSize], bag: [cs(bag).width, cs(bag).height], left: cs(ih, '::before').left, top: cs(ih, '::before').top, hudBox: [cs(document.getElementById('idleHud')).width, cs(map).right === cs(document.getElementById('idleHud')).right] };
    return o; });
  console.log(JSON.stringify(r));
  ok(r.linkC === true && r.linkN === false, 'a drill links to the open main port; the locked North port refuses it');
  ok(r.panel.stats && r.panel.toggle && r.panel.relink && r.panel.tasks, 'the main port panel shows the linked drill (stats, Pause, Change drill) and still offers Idle Task');
  ok(r.panel.state === 'running' || r.panel.state === 'stalled', `the main port's slot shows the drill state (${r.panel.state})`);
  ok(r.paused.off === true && r.paused.state === 'paused' && r.paused.running === 0 && r.resumed.off === false, 'Pause on the main-port drill pauses it (state paused, not counted); Resume brings it back');
  ok(r.n1.n === 1 && r.n1.badge === 1, `the number is 1 with the drill on the main port (${JSON.stringify(r.n1)})`);
  ok(r.n2.n === 2 && r.n2.badge === 2, `drill + her idle task = 2, also shown while an idle task runs (${JSON.stringify(r.n2)})`);
  ok(r.n3.n === 1 && r.n3.badge === 1, `a paused drill is not counted (${JSON.stringify(r.n3)})`);
  ok(r.n4.n === 0 && r.n4.badge === 0, `nothing running -> no number (${JSON.stringify(r.n4)})`);
  ok(r.locked.capped && r.locked.running === 0 && r.locked.badgeBefore === 0, `a drill on a locked port is never counted (${JSON.stringify(r.locked)})`);
  ok(r.locked.after.link === null && r.locked.after.off === true && r.locked.after.running === 0, 'and the next sync stops it and unlinks it');
  ok(r.size.btn[0] === '64px' && r.size.art[0] === '64px' && r.size.art[1] === '64px' && r.size.art[2] === 'contain' && r.size.map[0] === '64px' && r.size.bag[0] === '64px' && r.size.left === '0px' && r.size.top === '0px', `the Idle button's icon is the same 64 px box as the Map / Pack buttons (${JSON.stringify(r.size)})`);
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); process.exit(fails ? 1 : 0);
})();

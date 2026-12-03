// (Dominic, 2 Dec 2026) Idle Menu tether slots: the centre is open from the start, then one ring slot per 10 COMBAT levels (IDLE_SLOTS.UNLOCK_LV);
// a locked slot shows 'Combat Lv N' (data-lock-lv) and refuses links / the room picker; the se brass cap comes off at its level; the owner device is exempt
// (localStorage flag set only by ?owner=<code> whose SHA-256 matches; a wrong code does nothing; ?owner=off clears).
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const ready = () => p.waitForFunction(() => typeof S !== 'undefined' && S && typeof IdleSlots !== 'undefined' && typeof LumenCircle !== 'undefined', null, { timeout: 120000 });
  await p.goto(URL); await ready(); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} });
  const at = (L) => p.evaluate(async (L) => { localStorage.removeItem(IDLE_SLOTS.OWNER_KEY); S.combat.xp = L <= 1 ? 0 : Math.ceil(Combat.xpTo(L)); IdleMenu.open(); IdleMenu.select('c'); await new Promise((r) => requestAnimationFrame(r));
    const slots = {}; for (const e of document.querySelectorAll('#idleMenu .imSlot')) slots[e.dataset.slot] = { lock: e.classList.contains('lock'), nx: e.classList.contains('next'), lv: e.dataset.lockLv || null, txt: e.textContent };
    const o = { lv: Combat.level(), open: Object.keys(IDLE_SLOTS.UNLOCK_LV).filter((k) => IdleSlots.open(k)), slots, next: IdleSlots.next(), linkN: LumenCircle.link('n', 'nope'), gatedN: LumenCircle.gated('n'), pickN: LumenCircle.openPicker('n'), seCap: LumenCircle.isLocked('se') };
    IdleMenu.select('e'); o.panelE = document.querySelector('#idleMenu .imPanel').textContent; o.rungs = [...document.querySelectorAll('#idleMenu .rung')].map((r) => r.dataset.rung + ':' + (r.classList.contains('open') ? 'open' : r.classList.contains('next') ? 'next' : 'lock')).join(); IdleMenu.close(); try { closeModalQuiet(); } catch (e) {} return o; }, L);
  const T = await p.evaluate(() => IDLE_SLOTS.UNLOCK_LV); ok(T.c === 0 && ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'].map((k) => T[k]).join() === '10,20,30,40,50,60,70,80', `thresholds in the data table: ${JSON.stringify(T)}`);
  const a = await at(1); console.log(JSON.stringify(a).slice(0, 700));
  ok(a.lv === 1 && a.open.join() === 'c', 'Combat Lv 1: only the centre slot is open'); ok(a.slots.n.lock && a.slots.n.lv === '10' && /Combat Lv 10/.test(a.slots.n.txt) && /Combat Lv 80/.test(a.slots.nw.txt), 'locked ring slots show "Combat Lv N" (n 10 … nw 80)');
  ok(!a.slots.c.lock, 'the centre slot is not locked'); ok(!a.linkN && a.gatedN && !a.pickN, 'a locked slot refuses a link and the room picker'); ok(/Combat Lv 30/.test(a.panelE), 'the locked slot panel says when it opens');
  const b2 = await at(20); ok(b2.open.join() === 'c,n,ne' && b2.slots.e.lock && b2.next && b2.next.id === 'e' && b2.next.lv === 30, `Combat Lv 20: centre + n + ne open, next is e at 30 (${b2.open.join()})`);
  ok(b2.slots.e.nx && !b2.slots.se.nx && !b2.slots.ne.nx, 'the next socket to open (e at Lv 30) has the gold edge, only that one'); ok(/^c:open,n:open,ne:open,e:next,se:lock/.test(b2.rungs || ''), `the unlock ladder: ${b2.rungs}`);
  const c = await at(40); ok(c.open.includes('se') && !c.slots.se.lock && !c.seCap, 'Combat Lv 40: se opens and its brass cap comes off');
  const d = await at(80); ok(d.open.length === 9 && Object.values(d.slots).every((q) => !q.lock), 'Combat Lv 80: every slot is open');
  // owner device
  const o1 = await p.evaluate(async () => { S.combat.xp = 0; const bad = await IdleSlots.claim('not-the-code'); return { bad, owner: IdleSlots.owner(), open: IdleSlots.open('nw') }; });
  ok(!o1.bad && !o1.owner && !o1.open, 'a wrong owner code does nothing');
  const o2 = await p.evaluate(() => { localStorage.setItem(IDLE_SLOTS.OWNER_KEY, IDLE_SLOTS.OWNER_HASH); return { owner: IdleSlots.owner(), open: Object.keys(IDLE_SLOTS.UNLOCK_LV).filter((k) => IdleSlots.open(k)).length, label: IdleSlots.label('nw'), lv: Combat.level() }; });
  ok(o2.owner && o2.open === 9 && o2.label === '' && o2.lv === 1, 'the owner device (flag set by a matching code) has every slot open at Combat Lv 1');
  await p.goto(URL + '?owner=off'); await ready();
  const o3 = await p.evaluate(() => ({ owner: IdleSlots.owner(), url: location.search })); ok(!o3.owner && !/owner/.test(o3.url), '?owner=off clears the flag and the parameter leaves the address bar');
  await p.goto(URL + '?owner=guess123'); await ready(); const o4 = await p.evaluate(async () => { await new Promise((r) => setTimeout(r, 0)); return { owner: IdleSlots.owner(), url: location.search }; }); ok(!o4.owner && !/owner/.test(o4.url), 'a guessed ?owner= code is ignored');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();

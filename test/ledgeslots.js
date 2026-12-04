// (Dominic 3 Dec 2026) The Ledge lumen circle and the Idle Menu share IdleSlots.slotState: idle slots
// every 10 Combat levels, centre Thread sockets at 0/50/100, beast party slots at 1/100/220. The circle's
// lock runes / dim update live on hd:combat (and when Combat levels up in the room). Waits on events, not delays.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL, { timeout: 90000, waitUntil: 'load' });
  await p.waitForFunction(() => !!window.HD_READY && typeof S !== 'undefined' && S && typeof IdleSlots !== 'undefined' && typeof LumenCircle !== 'undefined' && typeof Combat !== 'undefined', null, { timeout: 240000 });
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} try { localStorage.removeItem(IDLE_SLOTS.OWNER_KEY); } catch (e) {} });

  const enterRoom = () => p.evaluate(() => { const V = CharView, st = V.st, HM = V.HM; try { closeModalQuiet(); } catch (e) {} document.querySelector('nav#tabs [data-tab=home]').click(); st.paused = true; V.sim(1 / 30, 30); if (HM.mode !== 'in') V.setHomeMode('in'); V.sim(1 / 30, 20); if (HM.lr && HM.lr.L) { const L = HM.lr.L; st.gnd.x = L.cx; st.gnd.z = L.cz + 2.4; st.gnd.path = null; st.gnd.goal = null; V.sim(1 / 30, 8); } return !!(HM.lr && LumenCircle.looks && Object.keys(LumenCircle.looks().slots).length); });
  const roomOn = await enterRoom();
  ok(roomOn, 'the Lumen Circle room is mounted so lock runes can be read');

  const agree = (L) => p.evaluate(async (L) => {
    const ev = new Promise((res) => { const on = (e) => { window.removeEventListener('hd:combat', on); res(e.detail); }; window.addEventListener('hd:combat', on); });
    const was = Combat.level(); Combat.setLevel(L);
    const detail = Combat.level() === was ? { level: L, was, skipped: true } : await ev;
    if (typeof IdleSlots !== 'undefined') IdleSlots.sync();
    if (typeof LumenCircle.refreshLook === 'function') LumenCircle.refreshLook();
    IdleMenu.open(); IdleMenu.select('c');
    const slots = {}; for (const e of document.querySelectorAll('#idleMenu .imSlot')) slots[e.dataset.slot] = { lock: e.classList.contains('lock'), lv: e.dataset.lockLv || null };
    const look = LumenCircle.looks ? LumenCircle.looks() : { slots: {}, threads: {} };
    const state = {}; for (const id of Object.keys(IDLE_SLOTS.UNLOCK_LV)) { const st = IdleSlots.slotState(id); state[id] = { open: st.open, locked: st.locked, need: st.need }; }
    const threads = [0, 1, 2].map((i) => IdleSlots.slotState('thread', 'c', i));
    const beasts = [0, 1, 2].map((i) => IdleSlots.slotState('beast', i));
    const menuTh = [...document.querySelectorAll('#idleMenu .imTh')].map((e) => ({ k: e.dataset.th, lock: e.classList.contains('l') }));
    IdleMenu.close();
    return { lv: Combat.level(), detail, slots, look, state, threads, beasts, menuTh, all: IdleSlots.allStates().map((q) => q.key + ':' + (q.open ? 'open' : 'lock') + '@' + q.need) };
  }, L);

  const a1 = await agree(1);
  console.log('lv1', JSON.stringify({ all: a1.all, look: a1.look, slots: a1.slots, threads: a1.threads, beasts: a1.beasts }).slice(0, 900));
  ok(a1.lv === 1 && a1.state.c.open && !a1.state.n.open && a1.state.n.need === 10, 'Combat Lv 1: slotState opens only the centre idle slot');
  ok(a1.slots.c && !a1.slots.c.lock && a1.slots.n.lock && a1.slots.nw.lock, 'the Idle Menu at Lv 1 locks every ring slot');
  const ring = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];
  ok(ring.every((id) => a1.look.slots[id] && a1.look.slots[id].locked === a1.slots[id].lock && a1.look.slots[id].locked === a1.state[id].locked), 'the circle and the menu agree at Lv 1: every ring slot is locked');
  ok(a1.look.slots.c && !a1.look.slots.c.locked && !a1.look.slots.c.rune && a1.look.slots.c.open, 'the centre socket on the circle stays unlocked at Lv 1');
  ok(ring.every((id) => a1.look.slots[id].rune || a1.look.slots[id].cap) && ring.every((id) => a1.look.slots[id].dim) && ring.every((id) => !a1.look.slots[id].glow), 'locked ring sockets on the circle are dim, show a lock rune or the se cap, and have no glow');
  ok(a1.threads[0].open && a1.threads[1].locked && a1.threads[1].need === 50 && a1.threads[2].need === 100, 'centre Thread sockets: 1st open at 0, 2nd locked until 50, 3rd until 100');
  ok(a1.look.threads['c:0'] && a1.look.threads['c:0'].open && !a1.look.threads['c:0'].rune && a1.look.threads['c:1'].locked && a1.look.threads['c:1'].rune && a1.look.threads['c:2'].rune, 'the circle marks locked centre Thread sockets with a lock rune, and leaves the open one clear');
  ok(a1.beasts[0].open && a1.beasts[0].need === 1 && a1.beasts[1].locked && a1.beasts[1].need === 100 && a1.beasts[2].need === 220, 'beast party slots: 1st open at 1, 2nd at 100, 3rd at 220');

  const a20 = await agree(20);
  ok(a20.detail && a20.detail.level === 20 && a20.detail.was === 1, 'Combat.setLevel(20) fired hd:combat (waited on the event, not a delay)');
  ok(a20.state.c.open && a20.state.n.open && a20.state.ne.open && a20.state.e.locked && a20.state.e.need === 30, 'Combat Lv 20: slotState opens c, n, ne; e stays locked until 30');
  ok(['c', 'n', 'ne'].every((id) => !a20.slots[id].lock && !a20.look.slots[id].locked && !a20.look.slots[id].rune) && ['e', 'se', 's', 'sw', 'w', 'nw'].every((id) => a20.slots[id].lock && a20.look.slots[id].locked && (a20.look.slots[id].rune || a20.look.slots[id].cap)), 'at Lv 20 the circle and the menu agree on which sockets are open');

  const a50 = await agree(50);
  ok(a50.threads[0].open && a50.threads[1].open && a50.threads[2].locked && a50.look.threads['c:1'] && a50.look.threads['c:1'].open && !a50.look.threads['c:1'].rune && a50.look.threads['c:2'].rune, 'Combat Lv 50: the 2nd centre Thread socket opens on both the menu state and the circle');
  ok(['c', 'n', 'ne', 'e', 'se', 's'].every((id) => a50.state[id].open && !a50.look.slots[id].locked) && ['sw', 'w', 'nw'].every((id) => a50.state[id].locked && a50.look.slots[id].locked), 'at Lv 50 idle slots through south are open, both views agree');

  const a100 = await agree(100);
  ok(a100.threads.every((q) => q.open) && a100.look.threads['c:2'] && a100.look.threads['c:2'].open && !a100.look.threads['c:2'].rune, 'Combat Lv 100: all three centre Thread sockets are open, no lock runes');
  ok(a100.beasts[0].open && a100.beasts[1].open && a100.beasts[2].locked, 'Combat Lv 100: the 2nd beast party slot opens, the 3rd stays locked until 220');
  ok(['c', 'n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'].every((id) => a100.state[id].open && !a100.look.slots[id].locked && !a100.look.slots[id].rune), 'Combat Lv 100: every idle slot is open on the menu and the circle');

  const a220 = await agree(220);
  ok(a220.beasts.every((q) => q.open), 'Combat Lv 220: all three beast party slots are open');

  // tapping a locked ring slot on the circle opens the matching Idle Menu entry (Combat back at 1 so n is locked)
  const tap = await p.evaluate(async () => {
    Combat.setLevel(1); if (typeof IdleSlots !== 'undefined') IdleSlots.sync(); if (LumenCircle.refreshLook) LumenCircle.refreshLook();
    try { IdleMenu.close(); } catch (e) {}
    const V = CharView, I = V.IA && V.IA.list.find((x) => x.key === 'lc:e'); if (!I) return { no: true };
    V.IA.opened = null; I.tap(); let f = 0; while (V.IA.opened !== 'lc:e' && f < 900) { V.sim(1 / 30, 1); f++; }
    const on = !!(document.getElementById('idleMenu') && document.getElementById('idleMenu').classList.contains('on'));
    const sel = document.querySelector('#idleMenu .imSlot.sel');
    const panel = (document.querySelector('#idleMenu .imPanel') || {}).textContent || '';
    IdleMenu.close();
    return { f, opened: V.IA.opened, on, sel: sel && sel.dataset.slot, panel, lock: !!(sel && sel.classList.contains('lock')) };
  });
  ok(!tap.no && tap.on && tap.sel === 'e' && tap.lock && /Combat Lv 30/.test(tap.panel), `tapping a locked slot on the circle opens that Idle Menu entry (${JSON.stringify(tap)})`);

  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();

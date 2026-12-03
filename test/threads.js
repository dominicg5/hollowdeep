// (Dominic via Art, 3 Dec 2026, thread_equip_v1) Threads + Braids in the Lumen Circle tether slots: one per open ring slot, the centre up to 3 (2nd at Combat 50,
// 3rd at 100); Equip / Swap / Remove through the Idle Menu's in-panel picker; a filled slot lights its port, shows its levitating rune circle and a strand drifts
// up to it; the same strands rise into the lock-in halo over her head (children of the halo, never her body). Saved. Waits on hd:ready / hd:threads, no renders.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const boot = async () => { await p.waitForFunction(() => !!window.HD_READY, null, { timeout: 240000 }).catch(() => {}); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok, null, { timeout: 200000 }).catch(() => {}); };
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'load' }); await boot();

  // data + sockets + equip rules
  const D = await p.evaluate(() => { const o = {}, K = ThreadKit, C = THREADS_CFG; if (!S.combat) Combat.migrate(); localStorage.removeItem(IDLE_SLOTS.OWNER_KEY); K.dev.clear();
    const lv = (L) => { S.combat.xp = L <= 1 ? 0 : Math.ceil(Combat.xpTo(L)); };
    o.n = { threads: K.items().filter((q) => q.kind === 'thread').length, braids: K.items().filter((q) => q.kind === 'braid').length, centre: C.CENTRE_SOCKETS.slice(), braidSlots: K.item('warlord').strands.length, cats: Object.keys(C.CATS).join() };
    lv(20); o.l20 = { c: K.sockets('c').map((s) => s.open), n: K.sockets('n').map((s) => s.open), e: K.slotOpen('e'), noneOwned: K.equip('c', 0, 'strength') };
    let ev = 0; const on = () => ev++; window.addEventListener('hd:threads', on); K.dev.grant(2);
    o.eq = { a: K.equip('c', 0, 'strength'), bag: K.owned('strength'), shut: K.equip('c', 1, 'vigor'), ringShut: K.equip('e', 0, 'vigor'), n: K.equip('n', 0, 'torque'), braid: K.equip('ne', 0, 'warlord'), braidBag: K.owned('warlord'), braid2: K.equip('n', 0, 'warlord') };
    o.swap = { s: K.equip('c', 0, 'vigor'), back: K.owned('strength'), vig: K.owned('vigor') };
    lv(60); o.l60 = { c: K.sockets('c').map((s) => s.open), two: K.equip('c', 1, 'insight'), three: K.equip('c', 2, 'call') };
    lv(100); o.l100 = { c: K.sockets('c').map((s) => s.open), three: K.equip('c', 2, 'call'), eq: K.equipped('c') };
    o.rm = { r: K.unequip('c', 1), bag: K.owned('insight'), again: K.unequip('c', 1) }; o.events = ev; window.removeEventListener('hd:threads', on); o.text = K.text(); return o; });
  ok(D.n.threads === 30 && D.n.braids === 6 && JSON.stringify(D.n.centre) === '[0,50,100]' && D.n.braidSlots === 3, 'data: 30 Threads + 6 Braids (Art v3 list), centre sockets open at Combat 0 / 50 / 100, a Braid carries three strand colours ' + JSON.stringify(D.n));
  ok(JSON.stringify(D.l20.c) === '[true,false,false]' && JSON.stringify(D.l20.n) === '[true]' && D.l20.e === false && D.l20.noneOwned === false, 'Combat 20: centre 1 open / 2 locked, North open (1 socket), East (Lv 30) shut, nothing equips from an empty bag ' + JSON.stringify(D.l20));
  ok(D.eq.a && D.eq.bag === 1 && !D.eq.shut && !D.eq.ringShut && D.eq.n && D.eq.braid && D.eq.braidBag === 0 && !D.eq.braid2, 'equip takes one from the bag; a locked centre socket and a shut ring slot refuse; a Braid takes one ring socket like a Thread ' + JSON.stringify(D.eq));
  ok(D.swap.s && D.swap.back === 2 && D.swap.vig === 1, 'swap puts the old Thread back in the bag ' + JSON.stringify(D.swap));
  ok(JSON.stringify(D.l60.c) === '[true,true,false]' && D.l60.two && !D.l60.three, 'Combat 60: the 2nd centre socket opens, the 3rd stays shut ' + JSON.stringify(D.l60));
  ok(JSON.stringify(D.l100.c) === '[true,true,true]' && D.l100.three && D.l100.eq.join() === 'vigor,insight,call', 'Combat 100: all three centre sockets hold a Thread ' + JSON.stringify(D.l100));
  ok(D.rm.r && D.rm.bag === 2 && !D.rm.again && D.events >= 8, 'Remove returns it to the bag; every change fires hd:threads ' + JSON.stringify(D.rm) + ' events ' + D.events);

  // the Idle Menu: rings on the rims, rows, the in-panel picker (Equip -> chips -> pick)
  const U = await p.evaluate(async () => { const o = {}, K = ThreadKit, q = (s) => document.querySelector(s), qa = (s) => [...document.querySelectorAll(s)], tick = () => new Promise((r) => requestAnimationFrame(() => r()));
    S.combat.xp = Math.ceil(Combat.xpTo(60)); K.dev.clear(); K.dev.grant(2); K.equip('c', 0, 'endurance'); K.equip('n', 0, 'torque'); K.equip('w', 0, 'warlord') /* (w opens at 70: refused) */;
    IdleMenu.open(); IdleMenu.select('c'); await tick();
    const rim = (id) => qa(`#idleMenu .imTh[data-th^="${id}:"]`).map((e) => e.classList[1]).join('');
    o.rims = { c: rim('c'), n: rim('n'), ne: rim('ne'), e: rim('e'), w: rim('w'), nw: rim('nw'), sw: rim('sw') }; o.strands = qa('#idleMenu .imStr path.co').length; o.halo = !!q('#idleMenu .imCHalo');
    o.rows = qa('#idleMenu [data-threads="c"] .imThr').map((e) => (e.dataset.item || '') + (e.classList.contains('lkd') ? 'L' : '') + (e.querySelector('[data-act=tequip]') ? 'B' : '')).join('|');
    q('#idleMenu [data-threads="c"] [data-act=tequip][data-i="1"]').click(); await tick();
    o.picker = { on: !!q('#idleMenu [data-thread-picker="1"]'), chips: qa('#idleMenu .imTChips button').length, rows: qa('#idleMenu [data-thread-list] .imRow').length, modal: !document.getElementById('modal').classList.contains('hidden') };
    q('#idleMenu [data-act=tchip][data-cat=beast]').click(); await tick(); o.beast = qa('#idleMenu [data-thread-list] .imRow').map((e) => e.dataset.pick).join();
    const got = new Promise((r) => window.addEventListener('hd:threads', (e) => r(e.detail), { once: true })); q('#idleMenu [data-act=tpick][data-id=call]').click(); o.ev = await got; await tick();
    o.after = { eq: K.equipped('c').join(), picker: !!q('#idleMenu [data-thread-picker]'), swap: qa('#idleMenu [data-threads="c"] [data-act=tequip]').map((e) => e.textContent).join() };
    IdleMenu.select('n'); await tick(); o.n = qa('#idleMenu [data-threads="n"] .imThr').map((e) => e.dataset.item || 'empty').join();
    IdleMenu.select('w'); await tick(); o.e = qa('#idleMenu [data-threads]').length;
    IdleMenu.select('n'); await tick(); q('#idleMenu [data-threads="n"] [data-act=tequip]').click(); await tick(); q('#idleMenu [data-act=tremove]').click(); await tick(); o.removed = { n: K.equipped('n').join(), bag: K.owned('torque') };
    IdleMenu.close(); return o; });
  ok(U.rims.c === 'fel' && U.rims.n === 'f' && U.rims.ne === 'e' && U.rims.e === 'e' && U.rims.sw === 'e' && U.rims.w === '' && U.rims.nw === '', 'menu at Combat 60: centre rim = filled + empty + locked ring, North filled, NE / E / SW empty rings, locked West (70) / North-west (80) none ' + JSON.stringify(U.rims));
  ok(U.strands >= 1 && U.halo, 'a filled ring slot draws its strand to the centre star; a filled centre gets the halo ' + JSON.stringify({ s: U.strands, h: U.halo }));
  ok(U.rows === 'enduranceB|B|L', 'centre panel: three Thread rows (Swap / Equip / locked Combat Lv 100) ' + U.rows);
  ok(U.picker.on && U.picker.chips === 7 && U.picker.rows > 30 && !U.picker.modal, 'Equip opens the picker IN the panel (no popup): 7 category chips, the owned Threads and Braids ' + JSON.stringify(U.picker));
  ok(U.beast === 'call,persistence,surplus,kinship,stirring,beastcaller', 'the Beast chip filters to the 5 Beast Threads + Beastcaller\'s Braid ' + U.beast);
  ok(U.ev && U.ev.slot === 'c' && U.ev.i === 1 && U.ev.item === 'call' && U.after.eq === 'endurance,call,' && !U.after.picker && U.after.swap === 'Swap,Swap', 'a pick equips into that socket and returns to the panel with Swap ' + JSON.stringify(U.after));
  ok(U.n === 'torque' && U.e === 0 && U.removed.n === '' && U.removed.bag === 2, 'North shows its Thread row; locked West has none; Remove empties the socket back into the bag ' + JSON.stringify({ n: U.n, e: U.e, r: U.removed }));

  // the room: port lit + rune circle + drifting strand per Thread (a Braid = 3)
  const R = await p.evaluate(() => { const o = {}, K = ThreadKit, V = CharView, st = V.st, HM = V.HM, LC = LumenCircle, sim = (n) => V.sim(1 / 30, n);
    S.combat.xp = Math.ceil(Combat.xpTo(100)); K.dev.clear(); K.dev.grant(2); K.equip('c', 0, 'endurance'); K.equip('c', 1, 'strength'); K.equip('w', 0, 'warlord'); K.equip('s', 0, 'insight');
    try { closeModalQuiet(); } catch (e) {} document.querySelector('nav#tabs [data-tab=home]').click(); st.paused = true; sim(30); if (HM.mode !== 'in') V.setHomeMode('in'); sim(30);
    const TS = ThreadStrands; o.room = TS.room(); const sg = LC.sigils().room, pt = LC.ports().slots; o.sig = { w: !!(sg.w && sg.w.visible), s: !!(sg.s && sg.s.visible), c: !!(sg.c && sg.c.visible), sw: !!(sg.sw && sg.sw.visible) }; o.lit = { w: pt.w.lit, s: pt.s.lit, sw: pt.sw.lit, motesW: Math.max(...pt.w.motes.map((m) => m.a)) };
    const mesh = HM.lr.g.getObjectByName('threadStrands'); o.parent = !!mesh && mesh.parent.parent === HM.lr.g; const P = mesh.geometry.attributes.position.array, mid = (14 * 4) * 3;
    const a = [P[mid], P[mid + 2]], b0 = [P[0], P[1], P[2]]; sim(15); const b = [P[mid], P[mid + 2]], b1 = [P[0], P[1], P[2]]; o.drift = +Math.hypot(a[0] - b[0], a[1] - b[1]).toFixed(4); o.pinned = +Math.hypot(b0[0] - b1[0], b0[1] - b1[1], b0[2] - b1[2]).toFixed(4);
    K.unequip('s', 0); sim(30); o.after = TS.room().n; o.sigS = !!(LC.sigils().room.s && LC.sigils().room.s.visible); o.litS = LC.ports().slots.s.lit; return o; });
  ok(R.room.n === 6 && R.room.visible && R.parent, 'room: 6 strands (centre 2 Threads, West Warlord\'s Braid x3, South 1) in the Lumen room ' + JSON.stringify(R.room));
  ok(R.sig.w && R.sig.s && R.sig.c && !R.sig.sw && R.lit.w && R.lit.s && !R.lit.sw && R.lit.motesW === 0, 'a Thread-filled slot lights its port and shows its levitating rune circle (no drill motes); an empty slot stays dark ' + JSON.stringify({ sig: R.sig, lit: R.lit }));
  ok(R.drift > 0.002 && R.pinned < 0.0005, 'the strand drifts (middle moves ' + R.drift + ' m in 0.5 s) while its port end stays pinned (' + R.pinned + ')');
  ok(R.after === 5 && !R.sigS && !R.litS, 'unequipping fades the strand out and the empty slot\'s circle + glow go ' + JSON.stringify({ n: R.after, sig: R.sigS, lit: R.litS }));

  // the lock-in halo over her: strands are children of the halo group, never of her body; they go with the halo
  const H = await p.evaluate(() => { const o = {}, rig = { root: new THREE.Group() }; for (let i = 0; i < 40; i++) LockInHalo.tick(rig, 'fight', 1 / 30, false); const g = rig.halo, m = g && g.getObjectByName('haloStrands');
    o.on = ThreadStrands.halo(); o.child = !!(m && m.parent.parent === g); for (let i = 0; i < 120; i++) LockInHalo.tick(rig, null, 1 / 30, false); o.off = { halo: g.visible, a: +g.userData.a.toFixed(3) };
    const her = CharView.worldRig || null; let inBody = false; if (her && her.root) her.root.traverse((x) => { if (x.name === 'haloStrands' && !(x.parent && x.parent.parent && x.parent.parent.name === 'lockInHalo')) inBody = true; }); o.inBody = inBody; return o; });
  ok(H.on.n === 5 && H.on.visible && H.child && !H.inBody, 'halo: the 5 strands rise into the lock-in halo, as its own children (not her body) ' + JSON.stringify(H));
  ok(!H.off.halo, 'they leave with the halo when she is no longer locked in ' + JSON.stringify(H.off));

  // saved
  await p.evaluate(() => { if (typeof save === 'function') save(); }); await p.reload({ waitUntil: 'load', timeout: 90000 }); await boot();
  const SV = await p.evaluate(() => ({ c: ThreadKit.equipped('c').join(), w: ThreadKit.equipped('w').join(), bag: ThreadKit.owned('insight') }));
  ok(SV.c === 'endurance,strength,' && SV.w === 'warlord' && SV.bag === 2, 'equipped Threads and the bag survive save + reload ' + JSON.stringify(SV));
  ok(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  } catch (e) { ok(false, 'threw ' + e.message); }
  await b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();

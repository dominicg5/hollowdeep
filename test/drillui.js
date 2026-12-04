// Drill bit setup UI (t860u/t861u: no Drill Stand; vault coal; ore to the vault): a backpack bit (Mithril bits seeded), its "Set up at nearest ore" menu (ore within a 5 s walk at her run speed, type + distance,
// or "No ore within 5 s walk"), confirm walks her there and deploys; one HUD button for all placed drills in the right-hand stack above Skills / Bag / Map (touch-sized, with a count badge, only when playHudOk() and at least one field drill is placed — hidden on the loading screen, in Dev view, and whenever a modal or overlay is open, including the drills menu itself); tapping it opens a read-only stats list (bit, ore/h → vault, effective, vault coal, status — no stand, hopper, Ledge Tether, angle, bit slots or pick-up / swap actions);
// those actions live on a proximity prompt at the drill itself; long-press still deploys
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOT = process.env.SHOT || '';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(1000); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 200000 }).catch(() => {}); await p.waitForFunction(() => { const bt = document.getElementById('hdBoot'); return !(bt && bt.classList.contains('on')); }, null, { timeout: 240000 }).catch(() => {}); /* (the boot screen is gone: playHudOk waits for it) */ await p.waitForTimeout(800);
  await p.evaluate(() => { Skills.migrate(); S.skills.mining = Math.max(S.skills.mining || 0, Skills.xpToReach(90)); }); // existing tests predate drill-slot unlocks; give all 9 slots so deploy checks stay about bits
  const shot = async (f) => { if (SHOT) { await p.waitForTimeout(1500); await p.screenshot({ path: SHOT + '/' + f }); } };
  const tick = (n) => p.evaluate((n) => { for (let i = 0; i < n; i++) Explore.tick(1 / 30); }, n);
  // (t888u) the Idle Menu button replaced the Drills button: it shows on the play screen with or without a placed drill
  const empty = await p.evaluate(async () => { if (!Explore.on) { const F = Explore.ledgeFront(); Explore.enter(F.x, F.y); for (let i = 0; i < 8; i++) Explore.tick(1 / 30); }
    Explore.drillHud(); const h = document.getElementById('idleHud');
    const vis = !!(h && h.classList.contains('on') && h.offsetParent !== null && h.querySelector('.ih'));
    const dev = (CityMap.setView('dev'), Explore.drillHud(), !!(document.getElementById('idleHud') && document.getElementById('idleHud').classList.contains('on')));
    CityMap.setView('char'); Explore.drillHud();
    return { vis, ok: typeof Explore.playHudOk === 'function' && Explore.playHudOk(), n: Explore.fieldDrills().length, dev }; });
  console.log(JSON.stringify(empty)); ok(empty.vis && empty.n === 0 && empty.ok, 'the Idle button shows on the Character-view play screen with no field drill placed (t888u)');
  ok(!empty.dev, 'the Drills button is hidden in Dev view');

  // seeded item
  const s0 = await p.evaluate(() => { Explore.build(); const WS = Explore.WS, N = Explore.ORE.nodes, D = Explore.drillState(), R = 5 * Explore.runSpeed() * WS;
    // a spot with no ore within reach (well clear of every node) and one ~12 m from a reachable ground node
    const H = Explore.doorSpots().find((q) => q.type === 'ledge'); let far = null; for (let k = 1; k < 400 && !far; k++) { const a = k * 2.399, r = WS * (20 + k * 3), q = Explore.reach(H.x + Math.cos(a) * r, H.y + Math.sin(a) * r); if (Explore.clsAt(q[0], q[1]) === 1 && N.every((n) => Math.hypot(n.x - q[0], n.y - q[1]) > R + WS * 15)) far = q; }
    const tgt = N.filter((n) => !n.cliff && Explore.oreStand(n)).sort((a, b) => Math.hypot(a.x - H.x, a.y - H.y) - Math.hypot(b.x - H.x, b.y - H.y))[0], st = Explore.oreStand(tgt);
    window.__T = { far, st, tgt: N.indexOf(tgt) }; return { left: D.left, item: Craft.get('bag', 'stand:drill'), stands: Craft.ITEMS ? !!Craft.ITEMS['stand:drill'] : false, bits: Craft.get('bag', 'bit:mithril'), R: R / WS, far: !!far, tgt: tgt && tgt.type }; });
  console.log(JSON.stringify(s0)); ok(!s0.item && !s0.stands && s0.bits > 0, `no Drill Stand item; Mithril bits seeded in the backpack (${s0.item} stands, ${s0.bits} bits)`); ok(s0.R > 15 && s0.R < 40, `5 s walk at her run speed = ${s0.R.toFixed(1)} m`);
  // far from ore: the menu says so
  if (s0.far) { const f = await p.evaluate(async () => { Explore.enter(__T.far[0], __T.far[1]); for (let i = 0; i < 10; i++) Explore.tick(1 / 30); document.getElementById('exBagBtn').click(); await new Promise((r) => setTimeout(r, 200));
      document.querySelector('.cxs.full[data-id="bit:mithril"]').click(); await new Promise((r) => setTimeout(r, 200)); const m = document.querySelector('.cxdrill'); return { m: !!m, txt: m && m.textContent, dis: m && m.querySelector('[data-cx=dset]').disabled }; });
    ok(f.m && /No ore within 5 s walk/.test(f.txt) && f.dis, `away from ore the drill menu says "No ore within 5 s walk" and Set up is disabled`); await shot('menu-none.png');
    await p.evaluate(() => { try { closeModalQuiet(); Craft.sheet(false); } catch (e) {} }); }
  // near ore: type + distance, confirm walks there and sets up
  const n1 = await p.evaluate(async () => { const WS = Explore.WS, st = __T.st, n = Explore.ORE.nodes[__T.tgt]; let k = null; for (const a of [0, 1.6, 3.1, 4.7, 0.8, 2.4, 3.9, 5.5]) { const q = Explore.reach(st[0] + Math.cos(a) * WS * 10, st[1] + Math.sin(a) * WS * 10); if (Explore.clsAt(q[0], q[1]) === 1 && Math.hypot(q[0] - st[0], q[1] - st[1]) > WS * 6) { k = q; break; } } if (!k) k = Explore.reach(st[0], st[1]);
    Explore.exit(); Explore.enter(k[0], k[1]); for (let i = 0; i < 20; i++) Explore.tick(1 / 30); const X = Explore.drillNear(); document.getElementById('exBagBtn').click(); await new Promise((r) => setTimeout(r, 200));
    document.querySelector('.cxs.full[data-id="bit:mithril"]').click(); await new Promise((r) => setTimeout(r, 200)); const m = document.querySelector('.cxdrill'); return { X: X.err ? X : { type: X.type, name: X.name, m: X.m, s: X.s, node: X.node }, txt: m && m.textContent, dis: m && m.querySelector('[data-cx=dset]').disabled }; });
  console.log(JSON.stringify(n1.X)); ok(!n1.X.err && n1.txt && n1.txt.includes(n1.X.name + ' ore') && /\d+ m away · [\d.]+ s walk/.test(n1.txt) && !n1.dis, `near ore the menu shows the ore type and distance (${n1.txt && n1.txt.replace(/\s+/g, ' ').slice(0, 90)})`); ok(n1.X.s <= 5, `nearest ore within 5 s walk (${n1.X.s} s)`);
  await shot('menu.png');
  const n2 = await p.evaluate(async () => { const D = Explore.drillState(), c0 = D.list.length, b0 = Craft.get('bag', 'bit:mithril'); document.querySelector('.cxdrill [data-cx=dset]').click(); await new Promise((r) => setTimeout(r, 100)); const pend = Explore.EX.pend, modal = !!document.querySelector('.cxdrill');
    let t = 0; while (Explore.EX.pend && t < 900) { Explore.tick(1 / 30); t++; } const d = D.list[D.list.length - 1], h = Explore.here(), n = Explore.ORE.nodes[d.node];
    return { pend, modal, t: +(t / 30).toFixed(1), added: D.list.length - c0, bit: b0 - Craft.get('bag', 'bit:mithril'), item: !Craft.get('bag', 'stand:drill'), tier: d.tier, stand: d.stand, node: d.node, dist: Math.hypot(n.x - h[0], n.y - h[1]) / Explore.WS, mesh: !!Explore.DRILL.meshes.get(d.id), panel: !!(document.getElementById('drillUse') && document.getElementById('drillUse').classList.contains('on')) }; });
  console.log(JSON.stringify(n2)); ok(n2.pend === 'drill' && !n2.modal, 'confirm closes the backpack and she sets off'); ok(n2.added === 1 && n2.bit === 1 && n2.item && n2.node === n1.X.node, `she walks there (${n2.t} s) and the drill is deployed on that ore; one Mithril bit used, no stand`); ok(n2.tier === 'mithril' && !n2.stand && n2.mesh, 'mithril bit set up with no stand, drill model on the map (same deploy as long-press)');
  await p.evaluate(() => Explore.drillPanel(null));
  // second drill -> still one HUD button for every placed drill
  const h2 = await p.evaluate(async () => { const D0 = Explore.drillState(), h = Explore.here(), used = new Set(D0.list.map((d) => d.node)), N = Explore.ORE.nodes;
    const n2 = N.filter((n, i) => !used.has(i) && !n.cliff && Explore.oreStand(n)).sort((a, b) => Math.hypot(a.x - h[0], a.y - h[1]) - Math.hypot(b.x - h[0], b.y - h[1]))[0];
    if (n2) { const st2 = Explore.oreStand(n2); Explore.enter(st2[0], st2[1]); for (let i = 0; i < 8; i++) Explore.tick(1 / 30); } // next free cluster can be more than a 5 s walk from the first (valley tin is ~17 m)
    const r = Explore.drillSetup(); let t = 0; while (Explore.EX.pend && t < 900) { Explore.tick(1 / 30); t++; } Explore.drillPanel(null); for (let i = 0; i < 20; i++) Explore.tick(1 / 30); Explore.drillHud();
    const R = (q) => { const e = document.querySelector(q); if (!e || e.offsetParent === null) return null; const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }, B = [...document.querySelectorAll('#idleHud .ih')].map((e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; });
    const hit = (a, c) => a && c && a[0] < c[2] && c[0] < a[2] && a[1] < c[3] && c[1] < a[3]; const others = ['#miniMap', '#exploreBar', '#exMapBtn', '#exBagBtn', '#exSkillsBtn', '#exHopBtn', '.cityBtns', '#cityInfo', '#ticker'].map((q) => [q, R(q)]).filter((x) => x[1]);
    const bag = R('#exBagBtn'), sk = R('#exSkillsBtn'), n = document.querySelector('#idleHud .ih .n');
    return { err: r.err || null, n: B.length, badge: n && n.textContent, B, over: others.filter(([q, o]) => B.some((bb) => hit(bb, o))).map((x) => x[0]), stack: B.length < 2 || B.every((bb, i) => i === 0 || bb[3] <= B[i - 1][1] + 0.5 || B[i - 1][3] <= bb[1] + 0.5), min: Math.min(...B.map((bb) => Math.min(bb[2] - bb[0], bb[3] - bb[1]))), hud: B[0] && bag && sk && Math.abs(B[0][2] - bag[2]) <= 2 && B[0][3] <= sk[1] + 1 }; });
  console.log(JSON.stringify(h2)); ok(h2.n === 1, `one Idle Menu HUD button for everything idle (${h2.n}; running-drill badge ${h2.badge})`); ok(!h2.over.length, `HUD button clear of the other buttons (${h2.over.join(',') || 'none'})`); ok(h2.min >= 44 && h2.hud, `touch-sized (${h2.min}px) in the right-hand stack above Skills and Bag`);
  await shot('hud.png');
  // tap the icon: the panel
  const pn = await p.evaluate(async () => { document.querySelector('#idleHud .ih').click(); await new Promise((r) => requestAnimationFrame(r)); const menu = document.getElementById('idleMenu'), noBtn = !menu.querySelector('[data-act=drills]'); if (typeof IdleMenu !== 'undefined') IdleMenu.close(); Explore.drillPanel(true); await new Promise((r) => requestAnimationFrame(r)); const c = document.getElementById('drillCtl'), t = c.textContent;
    const h = document.getElementById('idleHud');
    return { on: c.classList.contains('on'), t, hud: !!(h && h.classList.contains('on') && h.offsetParent !== null), acts: [...c.querySelectorAll('[data-k=act] button, .prow')].map((b) => b.textContent.trim()), bit: !!c.querySelector('[data-k=bit] button'), cards: c.querySelectorAll('.dcard').length, foot: /Actions live on the drill prompt/.test(t), noBtn }; });
  const T = pn.t; ok(pn.noBtn, 'the Idle Menu no longer has an All drills button'); ok(pn.on && !pn.hud, 'Explore.drillPanel still opens the drill stats menu and hides the HUD button');
  ok(pn.cards === 2 && pn.foot && !pn.bit && !pn.acts.length, 'stats menu lists every placed drill and has no bit slots or action buttons');
  ok(/Copper|Tin|Iron|Gold|Coal|Mithril|Runite|Lumenite/.test(T), 'panel: ore type');
  ok(/Mithril/.test(T) && !/Drill Stand/.test(T) && !/°/.test(T), 'panel: bit tier, no stand or angle');
  ok(/ore\/h/.test(T) && /Effective/i.test(T), 'panel: ore/h and effective');
  ok(/vault coal \d+/.test(T) && /ore\/h → vault/.test(T), 'panel: vault coal and ore/h → vault');
  ok(/Running|Out of coal|Idle|No bit|too soft/.test(T), 'panel: status');
  ok(!/Ledge Tether|Unwired|Hopper/i.test(T), 'panel: no hopper or Ledge Tether columns');
  const scrollCheck = async (label) => {
    const sc = await p.evaluate(() => {
      const box = document.getElementById('drillCtl'), list = box && box.querySelector('.dlist');
      if (!list) return { ok: false };
      const cs = getComputedStyle(list), boxCs = getComputedStyle(box);
      if (list.scrollHeight <= list.clientHeight + 8) {
        for (let i = 0; i < 12; i++) { const pad = document.createElement('div'); pad.className = 'dcard dpad'; pad.style.cssText = 'flex:0 0 80px;min-height:80px;height:80px;max-height:80px'; pad.textContent = 'pad ' + i; list.appendChild(pad); }
      }
      const can = list.scrollHeight > list.clientHeight + 8;
      const y = can ? Math.min(140, Math.max(48, Math.floor((list.scrollHeight - list.clientHeight) * 0.6))) : 0;
      list.scrollTop = y; const before = list.scrollTop, el = list;
      S.res.coal = 4321;
      Explore.drillUI(); for (let i = 0; i < 24; i++) Explore.tick(1 / 30);
      const list2 = box.querySelector('.dlist');
      const after = list2 ? list2.scrollTop : -1, same = list2 === el;
      list2 && list2.dispatchEvent(new WheelEvent('wheel', { deltaY: 80, bubbles: true, cancelable: true }));
      return { ok: true, can, before, after, same, mined: /vault coal 4321/.test(box.textContent),
        contain: /contain/.test((cs.overscrollBehavior || '') + (cs.overscrollBehaviorY || '')), pan: cs.touchAction === 'pan-y',
        listScroll: cs.overflowY === 'auto' || cs.overflowY === 'scroll', boxHidden: boxCs.overflow === 'hidden' || boxCs.overflowY === 'hidden',
        pinned: document.documentElement.classList.contains('drill-open'), page: window.scrollY }; });
    console.log(label, JSON.stringify(sc));
    ok(sc.ok && sc.can && sc.same && Math.abs(sc.after - sc.before) <= 2 && sc.mined, label + ': the drill menu keeps its scroll position and updates vault coal in place');
    ok(sc.contain && sc.pan && sc.listScroll && sc.boxHidden && sc.pinned && sc.page === 0, label + ': the list is the contained scroll container and the page stays put');
  };
  await scrollCheck('mobile touch');
  await p.setViewportSize({ width: 1280, height: 800 });
  await p.waitForTimeout(80);
  await scrollCheck('desktop');
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(80);
  await shot('panel.png');
  // no field tethers (FIELD_TETHERS false); pick up removes the drill and returns its bit to the backpack
  const pu = await p.evaluate(async () => { const D = Explore.drillState(); D.tetherM = 1e6; Explore.drillPanel(null);
    const d = D.list.filter((q) => !q.camp).slice(-1)[0], xy = [d.sx, d.sy];
    const at = Explore.reach(xy[0], xy[1]); Explore.enter(at[0], at[1]);
    for (let i = 0; i < 20; i++) Explore.tick(1 / 30);
    Explore.drillInteract(d);
    const near = Explore.drillNearMe(d), pr = Explore.DRILL.prompts && Explore.DRILL.prompts.get(d.id), prompt = Explore.DRILL.near === d && !(pr && pr.lab && pr.lab.visible); /* (t859u) no floating Drill chip; the tap prompt still opens */
    const u = document.getElementById('drillUse'), btn = (re) => [...u.querySelectorAll('button')].find((b) => re.test(b.textContent));
    const noTeth = !btn(/Tether to Ledge|Untether/); const n0 = D.list.length, i0 = Craft.get('bag', 'stand:drill'), b0 = Craft.get('bag', 'bit:mithril');
    btn(/Pick up drill/).click(); Explore.drillHud();
    return { near, prompt, use: u.classList.contains('on') === false, noTeth, gone: n0 - D.list.length, item: Craft.get('bag', 'stand:drill') - i0, bit: Craft.get('bag', 'bit:mithril') - b0, icons: document.querySelectorAll('#idleHud .ih').length, stats: document.getElementById('drillCtl').classList.contains('on') }; });
  console.log(JSON.stringify(pu)); ok(pu.near && pu.prompt, 'walking up to the drill makes it the near drill and opens its prompt on tap, with no floating Drill chip (t859u)');
  ok(pu.noTeth, 'the drill prompt has no Tether to Ledge / Untether (field tethers are off)');
  ok(pu.gone === 1 && pu.item === 0 && pu.bit === 1 && pu.icons === 1 && !pu.stats && pu.use, 'Pick up at the drill removes it, the HUD button remains for the other drill, and the bit goes back in the backpack (no stand)');
  // the old long-press deploy still works (and spends one bit, no stand)
  const lp = await p.evaluate(async () => { const D = Explore.drillState(), WS = Explore.WS, h = Explore.here(), used = new Set(D.list.map((d) => d.node)); const N = Explore.ORE.nodes; const n = N.filter((q) => !used.has(N.indexOf(q)) && !q.cliff).sort((a, b) => Math.hypot(a.x - h[0], a.y - h[1]) - Math.hypot(b.x - h[0], b.y - h[1]))[0];
    for (let i = 0; i < 5; i++) Explore.tick(1 / 30); const s = M3.project(n.x, n.y, n.s * 0.5), c0 = D.list.length, i0 = Craft.get('bag', 'bit:mithril'), r = Explore.longPress(s[0], s[1]); Explore.drillPanel(null); return { r, added: D.list.length - c0, item: i0 - Craft.get('bag', 'bit:mithril') }; });
  console.log(JSON.stringify(lp)); ok(lp.r && lp.added === 1 && lp.item === 1, 'long-press on an ore node still deploys a drill (and spends one bit)');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | ')); console.log(fails ? 'SOME FAILED' : 'ALL PASS');
  if (fails) process.exitCode = 1;
  } finally { await b.close().catch(() => {}); }
})().catch((e) => { console.error(e); process.exit(1); });

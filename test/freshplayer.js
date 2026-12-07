// (Dominic 4 Dec: clean up the fresh-player items from the review) Welcome, first goal, new-save kit, Real time, consistent tab icons, Beast Book title, owner-only Dev
// buttons, Idle Menu title / rates / slot hints, fight camera. Waits on game events and DOM state, not fixed delays. SHOT=<dir> also writes the stills.
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html';
const SHOT = process.env.SHOT || '';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const ARGS = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const CTX = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ARGS });
  try {
    const mk = async (init) => { const ctx = await b.newContext(CTX); if (init) await ctx.addInitScript(init); const p = await ctx.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); return p; };
    const shot = async (p, name) => { if (!SHOT) return; fs.mkdirSync(SHOT, { recursive: true }); const dest = path.join(SHOT, name); await p.screenshot({ path: dest, type: 'jpeg', quality: 78, timeout: 180000 }); console.log('shot', dest, fs.statSync(dest).size); };
    const ready = async (p) => { await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function' && typeof FreshPlayer !== 'undefined', null, { timeout: 120000 });
      await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 360000 });
      await p.waitForFunction(() => { const bt = document.getElementById('hdBoot'); return !(bt && bt.classList.contains('on')); }, null, { timeout: 240000 }).catch(() => console.log('boot screen still up')); };

    // ---- A. a brand-new player (empty storage, not the owner's device)
    const p = await mk(); await p.goto(URL, { timeout: 180000, waitUntil: 'load' }); await ready(p);
    await p.waitForFunction(() => ui.modal === 'welcome', null, { timeout: 150000 });
    const A = await p.evaluate(() => { const t = document.querySelector('#modalBody').textContent, bag = S.backpack || {};
      const btn = document.querySelector('.cityBtns'), vis = btn && btn.offsetParent !== null, devVis = (() => { const d = document.querySelector('[data-city=vdev]'); return !!(d && d.offsetParent !== null); })();
      return { t, coins: Gold.getGold(), tether: bag['tether:bronze'] || 0, bit: bag['bit:bronze'] || 0, coal: Math.round(S.res.coal), tm: S.testMode, pill: !!document.querySelector('#speedPill'), goal: S.goal, tetherM: S.drills && S.drills.tetherM, owner: IdleSlots.owner(), vis, devVis, cls: document.documentElement.className }; });
    console.log(JSON.stringify({ coins: A.coins, tether: A.tether, bit: A.bit, coal: A.coal, tm: A.tm, pill: A.pill, goal: A.goal, owner: A.owner, vis: A.vis }));
    ok(/Colossus/.test(A.t) && /Ledge/.test(A.t) && /Mining/.test(A.t) && /Smithing/.test(A.t) && /Combat/.test(A.t) && /Beast/.test(A.t) && /Idle Menu/.test(A.t) && /Hollow/.test(A.t), 'the Welcome describes Colossus, Ledge, Mining, Smithing, Combat, Beasts, the Idle Menu and the Hollow');
    ok(!/Capital|Outpost|Raid|Training|TEST MODE/.test(A.t), 'the Welcome no longer mentions Capital, Outposts, Raids, Training or test mode');
    ok(A.tm === false && !A.pill, 'a new save runs in real time (no speed pill, test mode off)');
    ok(A.coins === 250 && A.tether === 0 && A.bit === 1 && A.coal === 200 && !A.tetherM, `new-save kit is modest: ${A.coins} coins, ${A.bit} bit, ${A.coal} coal, ${A.tether} m tether coil`);
    ok(A.goal && A.goal.id === 'mine' && !A.goal.done, 'a new save has the first goal');
    ok(!A.owner && !A.vis && !A.devVis && !/hdOwner/.test(A.cls), 'a player does not see the Dev view buttons');
    ok(!/mined|first ore/i.test(await p.evaluate(() => (document.getElementById('firstGoal') || {}).textContent || '')), 'no goal card while the Welcome is open');
    await shot(p, '01_welcome.jpg');

    // ---- B. Begin -> the first goal card, on the map and on the Ledge
    await p.evaluate(() => document.querySelector('#modalBody [data-act=close]').click());
    await p.waitForFunction(() => { const e = document.getElementById('firstGoal'); return e && e.classList.contains('on'); }, null, { timeout: 150000 });
    const B = await p.evaluate(() => ({ tab: ui.tab, t: document.getElementById('firstGoal').textContent }));
    ok(B.tab === 'city' && /mine some ore/i.test(B.t) && /Ledge/.test(B.t), 'after Begin a first-goal card says to mine ore (' + B.t + ')');
    await shot(p, '02_first_goal.jpg');
    await p.evaluate(() => setTab('home'));
    await p.waitForFunction(() => /vein/.test((document.getElementById('firstGoal') || {}).textContent || '') && document.getElementById('firstGoal').classList.contains('on'), null, { timeout: 150000 });
    ok(true, 'the Ledge shows its own line of the goal');
    await shot(p, '02b_first_goal_ledge.jpg');
    const donePromise = p.evaluate(() => new Promise((r) => window.addEventListener('hd:firstgoal', (e) => { if (e.detail.state === 'done') r(true); })));
    await p.evaluate(() => Skills.awardMine('copper', 1));
    ok(await donePromise && await p.evaluate(() => S.goal.done && !document.getElementById('firstGoal').classList.contains('on')), 'mining the first ore completes the goal and hides the card');

    // ---- C. the tab bar: five images, one style
    const C = await p.evaluate(() => { const bs = [...document.querySelectorAll('nav#tabs button')]; return { n: bs.length, imgs: bs.map((x) => !!x.querySelector('img.tabi')), emoji: document.querySelectorAll('nav#tabs .tabe').length, src: bs.map((x) => (x.querySelector('img') || {}).src || ''), loaded: bs.map((x) => { const i = x.querySelector('img'); return !!(i && i.complete && i.naturalWidth > 0); }) }; });
    ok(C.n === 5 && C.imgs.every(Boolean) && C.emoji === 0 && C.loaded.every(Boolean) && new Set(C.src.map((s) => s.replace(/.*\//, '').replace(/[a-z]+\.webp/, ''))).size === 1, 'all five tabs are images from the same set, all loaded');

    // ---- D. Beast Book chapter title is not cut off
    await p.evaluate(() => { setTab('beasts'); Journal.open('beast'); }); // (Journal) the Beast Book opens from the Journal
    await p.waitForFunction(() => document.querySelector('#bkBook .row[data-n="5"] .nm'), null, { timeout: 150000 });
    const D = await p.evaluate(() => { const n = document.querySelector('#bkBook .row[data-n="5"] .nm'), r = n.getBoundingClientRect(), cs = getComputedStyle(n); return { txt: n.textContent, full: n.scrollHeight <= n.clientHeight + 1 && cs.textOverflow !== 'ellipsis' && cs.whiteSpace === 'normal', lines: Math.round(r.height / parseFloat(cs.lineHeight)) }; });
    ok(/Hushwood and the Lumen Tree/.test(D.txt) && D.full && D.lines <= 2, 'the long chapter title shows in full on up to two lines (' + D.txt + ', ' + D.lines + ' lines)');
    await shot(p, '03_tabs_beast_book.jpg');

    // ---- E. an existing save is left alone (its own context, a pre-migration-style save: test mode on, 2555 coins, 1500 m of tether, 5000 coal, no first goal). The tether branch shelves that coil; it must not be wiped, just moved to S.shelved.tetherMeters.
    const pOld = await mk(() => { try { localStorage.setItem('hollowdeep.save.v1', JSON.stringify({ v: 1, testMode: true, lastReal: Date.now() + 86400000, created: Date.now(), goldV: 2, tetherSeed: 1, backpack: { 'coin:gold': 2555, 'tether:bronze': 1500, 'bit:bronze': 1 }, res: { stone: 150, timber: 150, lumen: 80, moss: 0, iron: 0, coal: 5000, steel: 0, amber: 2, obsidian: 0 } })); } catch (e) {} });
    await pOld.goto(URL, { timeout: 180000, waitUntil: 'load' }); await ready(pOld);
    const E = await pOld.evaluate(() => { const bag = S.backpack || {}; return { modal: ui.modal, tm: S.testMode, goal: S.goal, coins: Gold.getGold(), tether: bag['tether:bronze'] || 0, coal: Math.round(S.res.coal || 0), card: !!(document.getElementById('firstGoal') && document.getElementById('firstGoal').classList.contains('on')), shelved: (S.shelved && S.shelved.tetherMeters && (S.shelved.tetherMeters.byGrade && S.shelved.tetherMeters.byGrade.bronze || S.shelved.tetherMeters.total)) || 0 }; });
    console.log(JSON.stringify(E));
    ok(E.modal !== 'welcome' && E.tm === false && !E.goal && !E.card, 'an existing save drops test mode, shows no Welcome and no first-goal card');
    ok(E.coins >= 2555 && E.tether === 0 && E.coal === 5000 && E.shelved >= 1500, `an existing save keeps its kit; coils are on the shelf (${E.coins} coins, ${E.tether} m in bag, ${E.shelved} m shelved, ${E.coal} coal)`);
    await pOld.context().close();

    // ---- F. Idle Menu + fight camera (back on the Colossus map, same setup as test/idlesettings.js)
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof Explore !== 'undefined' && typeof WorldGolems !== 'undefined' && WorldGolems.list && WorldGolems.list.length, null, { timeout: 120000 });
    const F0 = await p.evaluate(() => { const F = Explore.ledgeFront(); Explore.enter(F.x, F.y); for (let i = 0; i < 8; i++) Explore.tick(1 / 30);
      const g = WorldGolems.list.find((q) => q.id === 'golem_tin_f01_00'); if (!g) return { ok: false, why: 'no-golem', n: WorldGolems.list.length };
      const k = Explore.reach(g.sx + Explore.WS * 30, g.sy); Explore.enter(k[0], k[1]); for (let i = 0; i < 10; i++) Explore.tick(1 / 30);
      S.combat.xp = Math.ceil(Combat.xpTo(30)); Equip.unequipAll(); S.swordL = S.swordR = null; Craft.add('bag', 'tool:sword_iron', 1); Equip.equipSword('iron', 'R'); WorldGolems.W.F = null; save();
      return { ok: true, on: Explore.on, here: Explore.here(), sword: !!(S.swordR || S.swordL), gid: g.id }; });
    console.log('setup', JSON.stringify(F0));
    ok(F0.ok && F0.on && F0.sword, 'on the map next to a Tin Golem, with a sword in hand');
    await p.waitForFunction(() => { Explore.tick(1 / 30); return Creatures.ready('tin_golem'); }, null, { timeout: 90000, polling: 100 });
    const started = await p.evaluate(() => { const why = !IdleCombat.hasSword() ? 'nosword' : (IdleCombat.nearby().some((q) => q.kind === 'tin_golem') ? 'ok' : 'none-nearby');
      return { ok: !!IdleCombat.start('tin_golem'), why, n: IdleCombat.nearby().length, kinds: IdleCombat.nearby().map((q) => q.kind), here: Explore.here() }; });
    console.log('start', JSON.stringify(started));
    ok(started.ok, 'idle combat started on Tin Golems (' + started.why + ')');
    await p.waitForFunction(() => { const m = IdleCombat.main(), W = WorldGolems.W; return m && m.state === 'fighting' && W.eng && W.tgt && W.tgt.d < 12; }, null, { timeout: 120000, polling: 200 }).catch(() => console.log('not fighting yet'));
    // the camera settles: wait for the pull-back to finish (frames, no fixed sleep)
    await p.waitForFunction(() => { for (let i = 0; i < 8; i++) Explore.tick(1 / 30); const s = FightCam.st; return s.g && s.k > 1.15 && !s.swinging; }, null, { timeout: 60000, polling: 100 }).catch(() => {});
    const frames = (n) => p.evaluate((n) => new Promise((r) => { let i = 0; const f = () => (++i >= n ? r(true) : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
    const ang = () => p.evaluate(() => { const h = Explore.here(), g = FightCam.st.g; if (!g) return null; const d = Math.abs(Math.atan2(Math.sin(Explore.EX.az - Math.atan2(g.x - h[0], g.y - h[1])), Math.cos(Explore.EX.az - Math.atan2(g.x - h[0], g.y - h[1])))); return d * 180 / Math.PI; });
    const G = await p.evaluate(() => { const s = FightCam.st, g = s.g; return { k: s.k, tilt: s.tilt, size: g ? FightCam.sizeOf(g.C) : 0, name: g && g.C.name, max: FIGHT_CAM.PULL_MAX, behind: FIGHT_CAM.BEHIND_DEG, aim: FIGHT_CAM.AIM_DEG }; });
    console.log(JSON.stringify(G));
    ok(G.name === 'Tin Golem' && G.size >= 2.5 && G.k > 1.15 && G.k <= G.max, `the camera pulls back for the ${G.name} (x${G.k && G.k.toFixed(2)})`);
    // the bad case from the review: the orbit puts the Tin Golem between the lens and her. First without the fight camera (the old view), then with it
    await p.evaluate(() => { const h = Explore.here(), g = FightCam.st.g; window.__fcOld = FightCam.step; FightCam.step = () => ({ mul: 1, tilt: 0 }); Explore.EX.az = Math.atan2(g.x - h[0], g.y - h[1]) + 0.15; });
    await frames(6); await shot(p, 'before_fight_camera.jpg');
    await p.evaluate(() => { FightCam.step = window.__fcOld; });
    await p.waitForFunction(() => { for (let i = 0; i < 8; i++) Explore.tick(1 / 30); const s = FightCam.st; return s.g && s.k > 1.15 && !s.swinging; }, null, { timeout: 60000, polling: 100 }).catch(() => {});
    await frames(10);
    const A2 = await ang();
    ok(A2 != null && A2 >= G.behind, 'the Tin Golem no longer stands between the lens and her (' + (A2 && Math.round(A2)) + ' deg from the lens side)');
    await shot(p, '05_fight_camera.jpg');
    await p.evaluate(async () => { IdleMenu.open(); IdleMenu.select('c'); await new Promise((r) => requestAnimationFrame(r)); });
    const H = await p.evaluate(() => { const q = (s) => document.querySelector('#idleMenu ' + s); return { title: (q('.imCard .imT') || {}).textContent, kills: (q('[data-idle-rate=kills]') || {}).textContent, xp: (q('[data-idle-rate=xp]') || {}).textContent, labs: [...document.querySelectorAll('#idleMenu .imSlot[data-state=empty] .lab')].map((x) => x.textContent), centre: (q('.imSlot.c') || {}).getAttribute('aria-label') }; });
    console.log(JSON.stringify(H));
    ok(H.title === 'Idle combat' && !/Tether here/.test(JSON.stringify(H)), 'the Idle Menu panel is titled by the running task (' + H.title + ')');
    ok(/kills\/h/.test(H.kills || '') && /XP\/h/.test(H.xp || ''), 'it shows kills/h and XP/h while it runs (' + H.kills + ' · ' + H.xp + ')');
    ok(H.labs.length >= 1 && H.labs.every((l) => l === 'Link a drill'), 'the empty ring slots say what they are for (' + H.labs.length + ' labelled)');
    await shot(p, '04_idle_menu_running.jpg');
    // with no task the centre keeps its earlier wording
    await p.evaluate(() => { IdleMenu.close(); IdleCombat.stop('quiet'); IdleMenu.open(); IdleMenu.select('c'); });
    const H2 = await p.evaluate(() => document.querySelector('#idleMenu .imCard .imT').textContent);
    ok(H2 === 'Tether here', 'with no task the centre panel keeps "Tether here" (' + H2 + ')');
    ok(!p.errs.length, 'no page errors' + (p.errs.length ? ': ' + p.errs.slice(0, 3).join(' | ') : ''));

    // ---- G. the owner's device still sees the Dev view buttons; the clock is real time
    const o = await mk(() => { try { localStorage.setItem('hollowdeep.owner', '8128a02c03b72acbd31833a7358d2b370267b4e6547ad4d4edd106a48bf00155'); } catch (e) {} });
    await o.goto(URL, { timeout: 180000, waitUntil: 'load' }); await ready(o);
    const O = await o.evaluate(() => ({ tm: S.testMode, vis: !!(document.querySelector('[data-city=vdev]') || {}).offsetParent, owner: IdleSlots.owner(), pill: !!document.querySelector('#speedPill') }));
    ok(O.owner && O.tm === false && O.vis && !O.pill, 'the owner device runs in real time (no speed pill) and still sees the Dev view buttons');
    ok(!o.errs.length, 'no page errors on the owner device');
  } finally { await b.close(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();

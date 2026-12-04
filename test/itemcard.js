// (Dominic via Art, 3 Dec 2026) Thread / Braid detail card in the Idle Menu picker: tap a list row to open the parchment card (framed icon, name,
// tier pill, real stat lines with category dots, Equip); a Braid lists all three Thread effects; a Thread shows its ×N stack; tapping outside
// dismisses (no close control); Equip on the card uses the existing tpick flow. Waits on hd:ready / hd:threads, no fixed delays, no renders.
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

  const U = await p.evaluate(async () => { const o = {}, K = ThreadKit, C = ThreadItemCard, q = (s) => document.querySelector(s), qa = (s) => [...document.querySelectorAll(s)], tick = () => new Promise((r) => requestAnimationFrame(() => r()));
    if (!S.combat) Combat.migrate(); localStorage.removeItem(IDLE_SLOTS.OWNER_KEY);
    S.combat.xp = Math.ceil(Combat.xpTo(60)); K.dev.clear(); K.dev.grant(3);
    o.data = { strength: C.tier(K.item('strength')), warlord: C.tier(K.item('warlord')), kinship: C.tier(K.item('kinship')), recovery: C.tier(K.item('recovery')),
      sStats: C.stats(K.item('strength')).map((s) => s.cat + ':' + s.text), wStats: C.stats(K.item('warlord')).map((s) => s.cat + ':' + s.text), owned: K.owned('strength') };
    IdleMenu.open(); IdleMenu.select('c'); await tick();
    q('#idleMenu [data-threads="c"] [data-act=tequip][data-i="1"]').click(); await tick();
    o.picker = { on: !!q('#idleMenu [data-thread-picker="1"]'), card: !!q('#idleMenu [data-item-card]'), rows: qa('#idleMenu [data-thread-list] .imRow').length };

    // tap the Strength row (the name, not its Equip button) -> the Thread card, ×3, one stat line
    q('#idleMenu [data-thread-list] [data-act=tdetail][data-id=strength] .nm').click(); await tick();
    const th = q('#idleMenu [data-item-card=strength]');
    o.thread = { on: !!th, kind: th && th.dataset.kind, name: th && th.querySelector('.nm b') && th.querySelector('.nm b').textContent,
      stack: th && th.querySelector('[data-stack]') && th.querySelector('[data-stack]').textContent,
      nStack: th && +th.querySelector('[data-stack]').dataset.stack, tier: th && th.querySelector('[data-tier]') && th.querySelector('[data-tier]').dataset.tier,
      tierText: th && th.querySelector('[data-tier]') && th.querySelector('[data-tier]').textContent, stats: th ? qa('#idleMenu [data-item-card] [data-stat]').map((e) => e.dataset.stat + ':' + e.textContent.trim()) : [],
      eq: !!(th && th.querySelector('[data-act=tpick][data-id=strength]')), sel: !!q('#idleMenu [data-thread-list] .imRow.sel[data-pick=strength]'),
      catcher: !!q('#idleMenu [data-act=tdismiss]'), picker: !!q('#idleMenu [data-thread-picker]') };

    // tapping outside dismisses the card and leaves the picker open
    q('#idleMenu [data-act=tdismiss]').click(); await tick();
    o.gone = { card: !!q('#idleMenu [data-item-card]'), catcher: !!q('#idleMenu [data-act=tdismiss]'), sel: !!q('#idleMenu [data-thread-list] .imRow.sel'), picker: !!q('#idleMenu [data-thread-picker]') };

    // Warlord's Braid: three Thread stats, Braid · Boss drop, no stack
    q('#idleMenu [data-thread-list] [data-act=tdetail][data-id=warlord] .nm').click(); await tick();
    const br = q('#idleMenu [data-item-card=warlord]');
    o.braid = { on: !!br, name: br && br.querySelector('.nm b') && br.querySelector('.nm b').textContent,
      stack: !!(br && br.querySelector('[data-stack]')), tier: br && br.querySelector('[data-tier]') && br.querySelector('[data-tier]').dataset.tier,
      tierText: br && br.querySelector('[data-tier]') && br.querySelector('[data-tier]').textContent,
      stats: br ? qa('#idleMenu [data-item-card] [data-stat]').map((e) => e.dataset.stat + ':' + e.textContent.trim()) : [],
      eq: !!(br && br.querySelector('[data-act=tpick][data-id=warlord]')), sel: !!q('#idleMenu [data-thread-list] .imRow.sel[data-pick=warlord]') };

    // Equip on the card uses the existing flow (hd:threads, picker closes, socket filled)
    const got = new Promise((r) => window.addEventListener('hd:threads', (e) => r(e.detail), { once: true }));
    q('#idleMenu [data-item-card] [data-act=tpick][data-id=warlord]').click();
    o.ev = await got; await tick();
    o.after = { eq: K.equipped('c').join(), picker: !!q('#idleMenu [data-thread-picker]'), card: !!q('#idleMenu [data-item-card]'),
      swap: qa('#idleMenu [data-threads="c"] [data-act=tequip]').map((e) => e.textContent).join(), bag: K.owned('warlord') };
    IdleMenu.close(); return o; });

  ok(U.data.strength === 'common' && U.data.recovery === 'uncommon' && U.data.kinship === 'epic' && U.data.warlord === 'braid' && U.data.owned === 3, 'tiers from the v3 list and a grant(3) bag ' + JSON.stringify(U.data));
  ok(U.data.sStats.join() === 'combat:+Strength' && U.data.wStats.join() === 'combat:+Strength,combat:+Accuracy,hunting:+Coins per kill', 'stat lines are the real ThreadKit effects (a Braid lists all three) ' + JSON.stringify({ s: U.data.sStats, w: U.data.wStats }));
  ok(U.picker.on && !U.picker.card && U.picker.rows > 30, 'Equip opens the in-panel picker with no card yet ' + JSON.stringify(U.picker));
  ok(U.thread.on && U.thread.kind === 'thread' && U.thread.name === 'Thread of Strength' && U.thread.stack === '×3' && U.thread.nStack === 3 && U.thread.tier === 'common' && U.thread.tierText === 'Common' && U.thread.stats.join() === 'strength:+Strength' && U.thread.eq && U.thread.sel && U.thread.catcher && U.thread.picker, 'tapping Strength opens the card: name, Common pill, ×3, +Strength, Equip, a light selection ring ' + JSON.stringify(U.thread));
  ok(!U.gone.card && !U.gone.catcher && !U.gone.sel && U.gone.picker, 'tapping outside dismisses the card and keeps the picker open ' + JSON.stringify(U.gone));
  ok(U.braid.on && U.braid.name === "Warlord's Braid" && !U.braid.stack && U.braid.tier === 'braid' && U.braid.tierText === 'Braid · Boss drop' && U.braid.stats.join() === 'strength:+Strength,accuracy:+Accuracy,bounty:+Coins per kill' && U.braid.eq && U.braid.sel, "Warlord's Braid card: three Thread stats, Braid · Boss drop, no stack " + JSON.stringify(U.braid));
  ok(U.ev && U.ev.slot === 'c' && U.ev.i === 1 && U.ev.item === 'warlord' && U.after.eq === ',warlord,' && !U.after.picker && !U.after.card && U.after.swap === 'Equip,Swap' && U.after.bag === 0, 'Equip on the card fills that socket, closes the picker, and leaves Swap on the row ' + JSON.stringify(U.after));
  ok(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  } catch (e) { ok(false, 'threw ' + e.message); }
  await b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();

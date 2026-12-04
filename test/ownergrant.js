// Owner-gated one-shot: ?grant=beast,combat20 adds one Tin Golem and sets Combat XP to the locked curve's Lv 20,
// only while the owner flag is on, and only once (S.ownerGrants). The param is stripped. A guessed / missing owner does nothing.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
const base = URL.replace(/[#?].*$/, '');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    const ready = () => p.waitForFunction(() => typeof S !== 'undefined' && S && typeof OwnerGrant !== 'undefined' && typeof IdleSlots !== 'undefined' && typeof Beasts !== 'undefined' && typeof Combat !== 'undefined', null, { timeout: 120000 });
    const afterGrant = () => p.evaluate(() => OwnerGrant.pending);
    const snap = () => p.evaluate(() => {
      const o = (typeof Beasts !== 'undefined' && Beasts.owned()) || [];
      const st = (typeof Beasts !== 'undefined' && Beasts.STATS && Beasts.STATS.tin_golem) || {};
      return {
        owner: IdleSlots.owner(), lv: Combat.level(), xp: S.combat && S.combat.xp, need: Math.ceil(Combat.xpTo(20)),
        n: o.length, ids: o.map((q) => q.id), uid: o[0] && o[0].uid, flag: !!(S.ownerGrants && S.ownerGrants['beast,combat20']),
        url: location.search + location.hash, early: st.bloom === 'early' && st.boss === false,
      };
    });

    await p.goto(base + '?grant=beast,combat20'); await ready(); await afterGrant();
    const a = await snap();
    ok(!a.owner && a.lv === 1 && a.n === 0 && !a.flag && !/grant/.test(a.url), `without the owner flag the grant is ignored and the param leaves the address bar (lv ${a.lv}, n ${a.n}, url ${a.url})`);

    await p.evaluate(() => { localStorage.setItem(IDLE_SLOTS.OWNER_KEY, IDLE_SLOTS.OWNER_HASH); });
    await p.goto(base + '?grant=beast,combat20'); await ready(); await afterGrant();
    const b2 = await snap();
    ok(b2.owner && b2.early, 'Tin Golem is an early regular species (bloom early, not a boss)');
    ok(b2.lv === 20 && b2.xp === b2.need && b2.need > 0, `Combat XP is exactly the locked curve's level 20 (${b2.xp} === ceil(xpTo(20)=${b2.need}), lv ${b2.lv})`);
    ok(b2.n === 3 && b2.ids[0] === 'tin_golem' && b2.uid >= 1 && b2.flag && !/grant/.test(b2.url), `one captured Tin Golem is added, the flag is saved, the param is stripped (n ${b2.n} incl. the two auto beasts, url ${b2.url})`);
    const canEquip = await p.evaluate(() => { const q = Beasts.owned()[0]; return !!(q && Beasts.get(q.uid) && Beasts.where(q.uid) == null && Combat.BEAST_SLOT_LEVELS[0] <= Combat.level()); });
    ok(canEquip, 'the granted beast is owned, unassigned, and her first active slot is open (equippable)');

    await p.goto(base + '?grant=combat20,beast'); await ready(); await afterGrant();
    const c = await snap();
    ok(c.n === 3 && c.ids[0] === 'tin_golem' && c.lv === 20 && c.xp === c.need, `a second visit does not stack another beast or change Combat XP (n ${c.n}, lv ${c.lv})`);

    await p.evaluate(() => { localStorage.removeItem(IDLE_SLOTS.OWNER_KEY); });
    await p.goto(base + '?grant=beast,combat20'); await ready(); await afterGrant();
    const d = await snap();
    ok(d.n === 3 && d.lv === 20 && !d.owner, 'clearing the owner flag later does not add another beast on reload');

    ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  } finally { await b.close(); }
  console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

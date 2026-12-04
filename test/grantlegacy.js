// Dominic 4 Dec ("where is my level 20 and 2 beasts"): the Combat 20 + Pebblepuff + Galehare grant must reach his EXISTING save on a plain reload, with no ?grant= link
// and without the owner flag; once per save; never lowers a higher level; a brand-new save made after the cutoff gets nothing. Also with the owner flag.
// Waits on game state / OwnerGrant.pending, not fixed delays. No renders.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
const base = URL.replace(/[#?].*$/, '');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    const ready = async () => { await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof OwnerGrant !== 'undefined' && typeof IdleSlots !== 'undefined' && typeof Beasts !== 'undefined' && typeof Combat !== 'undefined', null, { timeout: 240000 }); await p.evaluate(() => OwnerGrant.pending); };
    const go = async (u) => { await p.goto(u || base, { timeout: 240000, waitUntil: 'domcontentloaded' }); await ready(); };
    const snap = () => p.evaluate(() => { const o = Beasts.owned(); return { owner: IdleSlots.owner(), lv: Combat.level(), xp: S.combat && S.combat.xp, need: Math.ceil(Combat.xpTo(20)), ids: o.map((q) => q.id).sort(), flag: Object.keys(S.ownerGrants || {}), created: S.created, url: location.search }; });
    // an older-style save, as Dominic's: made well before today, Combat 3, no beasts, no grant flags, no owner flag
    const oldSave = (lv, created) => p.evaluate(([lv, created]) => { try { localStorage.removeItem(IDLE_SLOTS.OWNER_KEY); } catch (e) {} Beasts.migrate(S); S.beasts.owned = []; S.beasts.idle = {}; delete S.ownerGrants; S.created = created; Combat.setLevel(lv, S); save(); return { lv: Combat.level(), n: Beasts.owned().length }; }, [lv, created]);
    const OLD = Date.parse('2026-11-20T12:00:00-06:00');

    await go(); // the first load makes a save to start from
    const seed = await oldSave(3, OLD); ok(seed.lv === 3 && seed.n === 0, `set up an older save: Combat ${seed.lv}, ${seed.n} beasts, no grant flag, no owner flag`);

    await go(); // a NORMAL reload: no params
    const a = await snap();
    ok(!a.owner && a.url === '', `a plain reload, no URL params, not an owner device (owner ${a.owner}, url '${a.url}')`);
    ok(a.lv === 20 && a.xp === a.need && a.need > 0, `existing save: Combat level 20 on a normal load, XP exactly the curve's level 20 (${a.xp} === ${a.need}, lv ${a.lv})`);
    ok(a.ids.join() === 'galehare,pebblepuff' && a.flag.join() === 'combat20,tetherbeasts', `Pebblepuff + Galehare are in the beast list the UI reads, flag saved (${a.ids}, ${a.flag})`);
    const ui = await p.evaluate(() => { const q = Beasts.owned()[0]; return { shown: Beasts.owned().length, name: Beasts.name('pebblepuff'), savedXp: JSON.parse(localStorage.getItem(CONFIG.saveKey)).combat.xp, savedOwned: JSON.parse(localStorage.getItem(CONFIG.saveKey)).beasts.owned.length, lvFromSave: Combat.level(JSON.parse(localStorage.getItem(CONFIG.saveKey))) }; });
    ok(ui.savedOwned === 2 && ui.lvFromSave === 20 && ui.savedXp === a.need, `it is written to the saved game too (localStorage: ${ui.savedOwned} beasts, level ${ui.lvFromSave})`);

    await go();
    const c = await snap();
    ok(c.ids.length === 2 && c.lv === 20, `a second reload does not stack beasts or change the level (${c.ids.length} beasts, lv ${c.lv})`);

    await oldSave(35, OLD); await go();
    const d = await snap();
    ok(d.lv === 35 && d.ids.length === 2, `a save already above 20 keeps its level (lv ${d.lv}) and still gets the two beasts once (${d.ids.length})`);

    await oldSave(3, Date.now()); await go();
    const e = await snap();
    ok(e.lv === 3 && e.ids.length === 0 && e.flag.length === 0, `a save created after the cutoff (a new player) gets nothing (lv ${e.lv}, ${e.ids.length} beasts)`);

    await oldSave(3, OLD); await p.evaluate(() => { localStorage.setItem(IDLE_SLOTS.OWNER_KEY, IDLE_SLOTS.OWNER_HASH); });
    await go();
    const f = await snap();
    ok(f.owner && f.lv === 20 && f.ids.length === 2, `with the owner flag the same older save also gets it on a plain reload (lv ${f.lv}, ${f.ids.length} beasts)`);

    await p.evaluate(() => { const key = CONFIG.saveKey, set = localStorage.setItem.bind(localStorage); localStorage.setItem = function (k, v) { if (k === key) return; return set(k, v); }; /* visibilitychange and pagehide both call save(); stop them rewriting the cleared game */ try { localStorage.removeItem(IDLE_SLOTS.OWNER_KEY); localStorage.removeItem(key); } catch (e) {} });
    await p.goto(base, { timeout: 240000, waitUntil: 'domcontentloaded' }); await ready();
    const g = await snap(); ok(g.lv === 1 && g.ids.length === 0 && g.flag.length === 0, `a brand-new player with no save gets nothing (lv ${g.lv}, ${g.ids.length} beasts)`);
    ok(errs.length === 0, 'no page errors ' + errs.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  process.exit(fails ? 1 : 0);
})();

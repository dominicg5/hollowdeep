// Dominic 4 Dec (t1049u): Bronze + the next two rods, swords and pickaxes, 2 of each, into his Ledge Vault on his EXISTING save, once, on a plain reload (no link, no owner flag);
// added to what the vault already holds; a new save made after the cutoff gets nothing. Waits on game state / OwnerGrant.pending. No renders.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
const base = URL.replace(/[#?].*$/, '');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); const toasts = [];
    await p.exposeFunction('__toast', (t) => toasts.push(t));
    await p.addInitScript(() => { const hook = () => { if (typeof toast === 'function' && !toast.__h) { const o = toast; window.toast = function (m) { try { window.__toast(String(m)); } catch (e) {} return o.apply(this, arguments); }; window.toast.__h = 1; } }; document.addEventListener('DOMContentLoaded', hook); });
    const ready = async () => { await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof OwnerGrant !== 'undefined' && typeof Craft !== 'undefined', null, { timeout: 240000 }); await p.evaluate(() => OwnerGrant.pending); };
    const go = async () => { await p.goto(base, { timeout: 240000, waitUntil: 'domcontentloaded' }); await ready(); };
    const IDS = ['tool:rod_bronze', 'tool:rod_iron', 'tool:rod_steel', 'tool:sword_bronze', 'tool:sword_iron', 'tool:sword_steel', 'tool:pick_bronze', 'tool:pick_iron', 'tool:pick_steel'];
    const snap = () => p.evaluate((IDS) => ({ v: IDS.map((id) => Craft.get('vault', id)), bag: IDS.map((id) => Craft.get('bag', id)), flag: Object.keys(S.ownerGrants || {}), other: Craft.get('vault', 'ore:copper'), owner: IdleSlots.owner(), url: location.search }), IDS);
    const oldSave = (created) => p.evaluate((created) => { try { localStorage.removeItem(IDLE_SLOTS.OWNER_KEY); } catch (e) {} S.ownerGrants = { 'combat20,tetherbeasts': 1 }; S.created = created;
      Craft.moleDraw(() => { Craft.add('vault', 'tool:sword_bronze', 1); Craft.add('vault', 'ore:copper', 40); }); save(); }, created);
    const OLD = Date.parse('2026-11-20T12:00:00-06:00');
    await go(); const list = await p.evaluate(() => OwnerGrant.vaultList(OwnerGrant.lookup('vaulttools')));
    ok(JSON.stringify(list) === JSON.stringify(IDS.map((id) => [id, 2])), 'the row: Bronze + the next two tiers of rods (ROD_CFG.ORDER), swords and pickaxes (Craft TIERS), 2 each ' + JSON.stringify(list));
    await oldSave(OLD); const s0 = await snap();
    await go(); const a = await snap();
    ok(!a.owner && a.url === '' && a.flag.includes('vaulttools'), 'a plain reload of an older save, not an owner device: the grant ran once (flag ' + a.flag + ')');
    ok(a.v.every((n, i) => n === s0.v[i] + 2) && a.v[3] === 3 && a.other === s0.other && a.bag.join() === s0.bag.join(), 'each of the 9 items +2 in the vault, added to what was there (Bronze Sword 1 -> 3, copper untouched, backpack untouched) ' + JSON.stringify([s0.v, a.v]));
    const tt = toasts.filter((t) => /promised grant/.test(t)); ok(tt.length === 1 && tt[0].startsWith('Your promised grant: 2 Bronze Fishing Rod'), 'the same toast as the earlier grant: ' + tt.join(' | '));
    await go(); const c = await snap(); ok(c.v.join() === a.v.join(), 'a second reload does not stack ' + c.v.join());
    await p.evaluate(() => { delete S.ownerGrants.vaulttools; save(); }); await oldSave(Date.now()); const n0 = await snap(); await go(); const d = await snap();
    ok(d.v.join() === n0.v.join() && !d.flag.includes('vaulttools'), 'a save created after the cutoff gets nothing ' + d.v.join());
    ok(errs.length === 0, 'no page errors ' + errs.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  process.exit(fails ? 1 : 0);
})();

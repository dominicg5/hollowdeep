// Climbing picks are gone: no meshes on her, no equip / inventory / skin / save leftovers. The mining pickaxe stays.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'load' });
  if (await p.isVisible('#modal:not(.hidden)')) await p.click('#modal [data-act=close]', { timeout: 120000, force: true }).catch(() => {});
  await p.waitForFunction(() => typeof CharView !== 'undefined' && CharView.st && typeof Craft !== 'undefined', null, { timeout: 180000 });
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} });

  const vis = () => p.evaluate(() => {
    const r = CharView.rig, out = { vis: 0, hooks: 0, named: 0, built: !!(r && r.built && r.built.climb), btn: !!document.querySelector('#charEquip [data-tool=climb]'), gear: !!document.querySelector('#charPick [data-gear=climb]'), held: CharView.an && CharView.an.eq && CharView.an.eq.held, tool: CharView.st.tool, toolMode: S.toolMode, act: CharView.an && CharView.an.act, pickVis: false, pickHand: false };
    if (r && r.built && r.built.pick) { out.pickVis = !!r.built.pick.visible; out.pickHand = r.built.pick.parent === r.B.hdR; }
    if (r && r.root) r.root.traverse((o) => { if (o.name === 'climbPick') { out.named++; if (o.visible) o.traverse((q) => { if ((q.isMesh || q.isPoints) && q.visible) out.vis++; }); } });
    for (const h of (r && r.built && r.built.climbHooks) || []) if (h && h.visible) out.hooks++;
    return out;
  });

  // Character tab, female, idle
  await p.evaluate(() => { setTab('char'); });
  await p.waitForTimeout(800);
  await p.evaluate(() => { const f = document.querySelector('#charSex [data-sex=f]'); if (f) f.click(); CharView.st.paused = true; CharView.sim(1 / 30, 30); });
  let v = await vis();
  ok(!v.btn && !v.gear && !v.built && v.vis === 0 && v.hooks === 0 && v.toolMode !== 'climb', 'Character tab: no Climbing Picks button, no grade tab, no meshes, toolMode is not climb (' + JSON.stringify(v) + ')');
  ok(v.pickVis && v.pickHand, 'the mining pickaxe is still in her right hand on the Character tab (' + JSON.stringify(v) + ')');

  // Trying the old setTool('climb') / saved toolMode must not bring meshes back
  await p.evaluate(() => { S.toolMode = 'climb'; CharView.setTool('climb'); CharView.sim(1 / 30, 90); });
  v = await vis();
  const forced = await p.evaluate(() => ({ toolMode: S.toolMode, tool: CharView.st.tool, held: CharView.an.eq && CharView.an.eq.held }));
  ok(v.vis === 0 && v.hooks === 0 && forced.toolMode !== 'climb' && forced.tool !== 'climb', 'setTool("climb") and a stale toolMode do not show picks or persist climb as the tool (' + JSON.stringify({ v, forced }) + ')');

  // Climb preview: she climbs, no pick meshes, toolMode not saved as climb
  await p.evaluate(() => { CharView.setTool('pick', true); const b = document.querySelector('#charAnim [data-anim=climb]'); if (b) b.click(); CharView.st.paused = true; CharView.sim(1 / 30, 90); });
  v = await vis();
  ok(v.act === 'climb' && v.vis === 0 && v.hooks === 0 && v.toolMode !== 'climb', 'Climb preview: she is on the wall, no pick meshes, toolMode is not climb (' + JSON.stringify(v) + ')');

  // Playground wall
  await p.evaluate(() => { const b = document.querySelector('#charAnim [data-anim=play]'); if (b) b.click(); CharView.st.paused = true; CharView.sim(1 / 30, 20); CharView.pgGo({ wall: true, x: 0, y: 3.2 }); for (let i = 0; i < 2000 && CharView.st.pg; i++) CharView.sim(1 / 30, 1); CharView.sim(1 / 30, 20); });
  v = await vis();
  ok(v.act === 'climb' && v.vis === 0 && v.hooks === 0, 'Playground wall climb: no climbing-pick meshes (' + JSON.stringify(v) + ')');

  // Mine preview still has the pickaxe
  await p.evaluate(() => { const b = document.querySelector('#charAnim [data-anim=mine]'); if (b) b.click(); CharView.sim(1 / 30, 60); });
  v = await vis();
  ok(v.act === 'mine' && v.pickVis && v.pickHand && v.vis === 0, 'Mine preview still uses the mining pickaxe, no climbing picks (' + JSON.stringify(v) + ')');

  // Ledge idle + force toolMode + climb
  await p.evaluate(() => { setTab('ledge'); });
  await p.waitForTimeout(1200);
  await p.evaluate(() => { CharView.st.paused = true; if (CharView.st.orb) { CharView.st.orb.az = 0.62; CharView.st.orb.el = 0.2; CharView.st.orb.d = 7.6; } CharView.sim(1 / 30, 40); });
  v = await vis();
  ok(v.vis === 0 && v.hooks === 0, 'Ledge idle: no climbing-pick meshes (' + JSON.stringify(v) + ')');
  await p.evaluate(() => { S.toolMode = 'climb'; CharView.setTool('climb', true); CharView.sim(1 / 30, 90); });
  v = await vis();
  ok(v.vis === 0 && v.hooks === 0, 'Ledge with a stale toolMode=climb: still no pick meshes (' + JSON.stringify(v) + ')');
  await p.evaluate(() => { if (CharView.pgGo) CharView.pgGo({ wall: true, x: 0.2, y: 3.0 }); for (let i = 0; i < 2500 && CharView.st.pg; i++) CharView.sim(1 / 30, 1); CharView.sim(1 / 30, 30); });
  v = await vis();
  ok(v.vis === 0 && v.hooks === 0, 'Ledge climb: no climbing-pick meshes (' + JSON.stringify(v) + ')');

  // Inventory / skins / save migration
  const bag = await p.evaluate(() => {
    const o = {};
    Craft.bag();
    o.haveIron = Craft.have('tool:climb_iron');
    o.haveGold = Craft.have('tool:climb_gold');
    o.base = Craft.BASE_GEAR.slice();
    o.climbInBase = Craft.BASE_GEAR.includes(Craft.CLIMB_BASE);
    o.add = Craft.add('bag', 'tool:climb_iron', 1);
    o.inBag = Craft.get('bag', 'tool:climb_iron');
    o.skins = Object.keys(Craft.skins());
    o.skinBuy = Craft.skinBuy('climb', 'gold');
    o.btn = !!document.querySelector('#charEquip [data-tool=climb]');
    // stale save
    S.climbPicksV = 0; S.climbGearV = 1; S.backpack['tool:climb_gold'] = 2; S.backpack['tool:climb_iron'] = 1; (S.ledgeVault.gear || (S.ledgeVault.gear = {})).climb_steel = 3; S.skins = S.skins || {}; S.skins.climb = { gold: 1 }; S.climbGrade = 'lumen'; S.toolMode = 'climb';
    if (S.bagOrder) S.bagOrder.push('tool:climb_gold');
    Craft.migrateNoClimbPicks();
    o.mig = { bagGold: Craft.get('bag', 'tool:climb_gold'), bagIron: Craft.get('bag', 'tool:climb_iron'), vault: !!(S.ledgeVault.gear && S.ledgeVault.gear.climb_steel), skins: !!((S.skins || {}).climb), grade: S.climbGrade, toolMode: S.toolMode, v: S.climbPicksV };
    Craft.open('exchange'); Craft.st.tab = 'skins'; Craft.open('exchange');
    const mh = (document.getElementById('modalBody') || {}).innerHTML || '';
    o.shop = { climbHead: /Climbing picks/i.test(mh), climbKind: /data-kind="climb"/.test(mh), tlink: /Climbing tether/i.test(mh) || /data-kind="tlink"/.test(mh) };
    try { closeModalQuiet(); } catch (e) {}
    return o;
  });
  ok(bag.haveIron === 0 && bag.haveGold === 0 && !bag.climbInBase && bag.add === 0 && bag.inBag === 0, 'inventory: climb-pick items are not owned, not in BASE_GEAR, and cannot be added (' + JSON.stringify(bag) + ')');
  ok(bag.skins.indexOf('climb') < 0 && bag.skinBuy === false, 'no climbing-pick skins and skinBuy("climb") is refused (' + JSON.stringify({ skins: bag.skins, skinBuy: bag.skinBuy }) + ')');
  ok(bag.mig.bagGold === 0 && bag.mig.bagIron === 0 && !bag.mig.vault && !bag.mig.skins && !bag.mig.grade && bag.mig.toolMode === 'pick' && bag.mig.v === 1, 'migrateNoClimbPicks drops leftover items, skins, climbGrade and a stale toolMode=climb (' + JSON.stringify(bag.mig) + ')');
  ok(!bag.shop.climbHead && !bag.shop.climbKind && bag.shop.tlink, 'Lumen Crystal shop lists tether looks, not climbing picks (' + JSON.stringify(bag.shop) + ')');

  // makeClimbPick stub has no meshes; her body unchanged (art still on)
  const body = await p.evaluate(() => {
    let n = 0; CharView.makeClimbPick('onyx').traverse((o) => { if (o.isMesh || o.isPoints) n++; });
    const r = CharView.rig;
    return { n, art: !!(r && r.art), sex: r && r.sex, headTop: r && r.pm && r.pm.headTop, name: r && r.root && r.root.name };
  });
  ok(body.n === 0 && body.art && body.sex === 'f' && body.headTop < 1.5, 'makeClimbPick is an empty stub; Art\'s female body is unchanged (' + JSON.stringify(body) + ')');

  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS');
  await b.close();
  process.exit(fails ? 1 : 0);
})();

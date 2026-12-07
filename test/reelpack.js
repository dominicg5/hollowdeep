// Equipped reel leaves the backpack (Dominic): it occupies Tool 2, not a bag slot, and comes back when unequipped.
// Holds after a reload. An equipped rod is not duplicated in the bag. Waits on HD_READY. STILLS=<dir> writes reel_equipped_pack.png.
const { chromium } = require('playwright-core');
const fs = require('fs');
const URL = process.env.URL || 'http://localhost:8765/index.html', STILLS = process.env.STILLS || '';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: STILLS ? 2 : 1 });
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    const ready = async () => {
      await p.waitForFunction(() => !!window.HD_READY && typeof S !== 'undefined' && S && typeof Craft !== 'undefined' && typeof Equip !== 'undefined' && typeof FishGear !== 'undefined', null, { timeout: 240000 });
      await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} try { FirstGoal.dismiss(); } catch (e) {} });
    };
    await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'domcontentloaded' });
    await ready();

    const A = await p.evaluate(() => {
      const o = {}, reel = FISH_GEAR.REEL.id, rod = 'tool:rod_twig';
      Equip.unequipAll();
      // start from a known bag: keep the Stringer, drop other non-keep items, grant one Twig rod and make sure the Reel is in the bag
      const dropLoose = () => { for (const k of Object.keys(S.backpack || {})) { const it = Craft.ITEMS[k]; if (it && it.keep && k !== reel) continue; Craft.add('bag', k, -Craft.get('bag', k)); } };
      dropLoose();
      if (!(Craft.have(rod) > 0)) Craft.add('bag', rod, 1);
      if (S.reel) Equip.restoreReel && Equip.restoreReel();
      if (!(Craft.get('bag', reel) > 0) && Craft.have(reel) <= 0) Craft.add('bag', reel, 1);
      const slots0 = Craft.order('bag').filter(Boolean).length, bagRod0 = Craft.get('bag', rod), bagReel0 = Craft.get('bag', reel);
      o.pre = { slots0, bagRod0, bagReel0, haveReel: Craft.have(reel), haveRod: Craft.have(rod) };
      const eqRod = Equip.equipRod('twig'), eqReel = Equip.equipReel();
      const slots1 = Craft.order('bag').filter(Boolean).length;
      const bag = Craft.order('bag').filter(Boolean);
      o.eq = { eqRod, eqReel, reelNow: Equip.reelNow(), rod: S.rod, slots1, bagReel: Craft.get('bag', reel), bagRod: Craft.get('bag', rod), haveReel: Craft.have(reel), haveRod: Craft.have(rod),
        bagHasReel: bag.includes(reel), bagRodN: bag.filter((id) => id === rod).length, htmlHasReel: /data-id="tool:reel"/.test(Craft.bagHTML(false)) };
      o.slotsSame = slots1 === slots0 - (bagReel0 > 0 ? 1 : 0);
      return o;
    });
    ok(A.pre.bagReel0 >= 1 && A.pre.bagRod0 === 1, 'setup: one rod and the reel start in the backpack ' + JSON.stringify(A.pre));
    ok(A.eq.eqRod && A.eq.eqReel && A.eq.reelNow && A.eq.rod === 'twig', 'rod and reel equip ' + JSON.stringify({ r: A.eq.eqRod, e: A.eq.eqReel, now: A.eq.reelNow, rod: A.eq.rod }));
    ok(A.eq.bagReel === 0 && !A.eq.bagHasReel && !A.eq.htmlHasReel && A.eq.haveReel === 1, 'equipped reel leaves the backpack and still counts as owned ' + JSON.stringify({ bag: A.eq.bagReel, have: A.eq.haveReel, html: A.eq.htmlHasReel }));
    ok(A.slotsSame, 'equipped reel does not occupy a backpack slot (slots ' + A.pre.slots0 + ' → ' + A.eq.slots1 + ')');
    ok(A.eq.bagRod === 1 && A.eq.bagRodN === 1 && A.eq.haveRod === 1, 'equipped rod is not duplicated in the backpack (bag ' + A.eq.bagRod + ', slots ' + A.eq.bagRodN + ')');

    // reload: the reel stays out of the backpack, ownership and Tool 2 hold
    await p.evaluate(() => { save(); });
    await p.reload({ waitUntil: 'domcontentloaded' });
    await ready();
    const B = await p.evaluate(() => {
      FishGear.ensure();
      const reel = FISH_GEAR.REEL.id, rod = 'tool:rod_twig', bag = Craft.order('bag').filter(Boolean);
      return { reelNow: Equip.reelNow(), rod: S.rod, bagReel: Craft.get('bag', reel), haveReel: Craft.have(reel), bagHasReel: bag.includes(reel),
        bagRod: Craft.get('bag', rod), bagRodN: bag.filter((id) => id === rod).length, haveRod: Craft.have(rod),
        htmlHasReel: /data-id="tool:reel"/.test(Craft.bagHTML(false)), slots: bag.length };
    });
    ok(B.reelNow && B.rod === 'twig' && B.bagReel === 0 && !B.bagHasReel && !B.htmlHasReel && B.haveReel === 1, 'after reload the equipped reel is still out of the backpack ' + JSON.stringify(B));
    ok(B.bagRod === 1 && B.bagRodN === 1 && B.haveRod === 1, 'after reload the equipped rod is still a single bag copy');

    // unequip reel, then the rod: reel returns to the bag once, not twice
    const C = await p.evaluate(() => {
      const reel = FISH_GEAR.REEL.id;
      const u1 = Equip.unequipReel(), slots = Craft.order('bag').filter(Boolean).length, bag1 = Craft.get('bag', reel), have1 = Craft.have(reel), now1 = Equip.reelNow();
      const u2 = Equip.unequipRod(), bag2 = Craft.get('bag', reel), have2 = Craft.have(reel);
      return { u1, slots, bag1, have1, now1, u2, bag2, have2 };
    });
    ok(C.u1 && !C.now1 && C.bag1 === 1 && C.have1 === 1, 'unequipping the reel puts one copy back in the backpack ' + JSON.stringify(C));
    ok(C.u2 && C.bag2 === 1 && C.have2 === 1, 'unequipping the rod does not duplicate the reel ' + JSON.stringify({ bag: C.bag2, have: C.have2 }));

    // leftover save: S.reel already true and the item still in the bag (old behaviour) is stowed on ensure
    const D = await p.evaluate(() => {
      const reel = FISH_GEAR.REEL.id;
      Equip.equipRod('twig');
      if (Craft.get('bag', reel) < 1) Craft.add('bag', reel, 1);
      S.reel = true;
      const mid = { bag: Craft.get('bag', reel), now: Equip.reelNow() };
      FishGear.ensure();
      return { mid, bag: Craft.get('bag', reel), have: Craft.have(reel), now: Equip.reelNow(), html: /data-id="tool:reel"/.test(Craft.bagHTML(false)) };
    });
    ok(D.mid.bag >= 1 && D.bag === 0 && D.have === 1 && D.now && !D.html, 'ensure stows a leftover bag reel when it is already equipped ' + JSON.stringify(D));

    if (STILLS) {
      await p.evaluate(() => {
        const rod = 'tool:rod_twig';
        if (!Equip.rodNow()) Equip.equipRod('twig');
        if (!Equip.reelNow()) Equip.equipReel();
        if (Craft.get('bag', 'food:lv1_common') < 1) Craft.add('bag', 'food:lv1_common', 2);
        Craft.open('bag');
      });
      await p.waitForSelector('#modalBody .cxg-bag', { timeout: 8000 });
      fs.mkdirSync(STILLS, { recursive: true });
      await p.screenshot({ path: STILLS.replace(/\/?$/, '/') + 'reel_equipped_pack.png', type: 'png' });
    }

    ok(errs.length === 0, 'no page errors ' + (errs[0] || ''));
  } finally { await b.close(); }
  if (fails) { console.log(fails + ' FAIL'); process.exit(1); }
  console.log('ok');
})().catch((e) => { console.error(e); process.exit(1); });

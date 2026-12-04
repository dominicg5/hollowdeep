// (t979u) the Mole companion shows in the Character tab's Pet slot as equipped, can be unequipped (he stops following / is hidden) and re-equipped.
// Also: v1 saves migrate him on unless S.mole.out was already false; a reload keeps the choice. No screenshots.
// (4 Dec) the Pet picker is an icon grid (the Mole + every tamed beast, equipped one highlighted, an Unequip tile) and an unequipped Mole stands in the Basement meadow (src/basement_pets.js), gone when equipped.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { if (!sessionStorage.getItem('molepet')) { sessionStorage.setItem('molepet', '1'); localStorage.clear(); } });
  const ready = async () => { await p.waitForFunction(() => !!window.HD_READY && !(document.getElementById('hdBoot') || { classList: { contains: () => false } }).classList.contains('on'), null, { timeout: 240000 }).catch(() => {}); };
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'commit' }); await ready();
  await p.waitForFunction(() => typeof Explore !== 'undefined' && Explore.on && typeof Mole !== 'undefined' && typeof Equip !== 'undefined', null, { timeout: 180000 }).catch(() => {});
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} });
  // give the mole a couple of ticks to spawn
  await p.waitForFunction(() => Mole.on && Mole.M && Mole.M.pos && Mole.M.g, null, { timeout: 60000 }).catch(() => {});

  const A = await p.evaluate(() => {
    const M = Mole.M, st = Equip.state();
    return {
      on: Mole.on, out: !!(S.mole && S.mole.out), vis: !!(M.g && M.g.visible && M.g.parent), st: M.st,
      companion: st.companion && st.companion.id, eqv: S.eq && S.eq.v, eqc: S.eq && S.eq.companion,
      slot: !!(document.querySelector('#meEq [data-mecmp]')), // character tab may be hidden
      beasts: (st.pets || []).map((q) => ({ locked: !!q.locked, id: q.id || null })).length
    };
  });
  ok(A.on && A.out && A.vis && A.companion === 'mole' && A.eqc === 'mole' && A.eqv === 2 && A.beasts === 3,
    'fresh save: the Mole is equipped (S.eq.v 2, companion mole) and out beside her on the map ' + JSON.stringify(A));

  // Character tab: the Pet slot shows him equipped (icon + label), beast slots unchanged
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('me'); });
  await p.waitForFunction(() => document.querySelector('#charWrap.me #meEq [data-mecmp]'), null, { timeout: 120000 }).catch(() => {});
  await p.waitForFunction(() => [...document.querySelectorAll('#meEq img')].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 30000 }).catch(() => {});
  const UI = await p.evaluate(() => {
    const slot = document.querySelector('#meEq [data-mecmp]'), ico = slot && slot.querySelector('img.bkIc');
    const pets = [...document.querySelectorAll('#meEq [data-mepet]')].map((e) => e.getAttribute('aria-label') || '');
    return {
      lab: slot && (slot.querySelector('.meLab') || {}).textContent,
      aria: slot && slot.getAttribute('aria-label'),
      full: !!(slot && slot.classList.contains('full')),
      ico: ico ? ico.getAttribute('src') : null,
      icoOk: !!(ico && ico.naturalWidth > 0),
      pets: pets.length,
      pet0: pets[0] || '',
      locked: pets.filter((s) => /locked/i.test(s)).length
    };
  });
  ok(UI.lab === 'Pet' && /Mole/.test(UI.aria) && UI.full && /mole_pet\.webp$/.test(UI.ico || '') && UI.icoOk && UI.pets === 3 && UI.locked === 2,
    'Character tab: Pet slot shows the Mole equipped (placeholder icon), three beast slots still there (two locked) ' + JSON.stringify(UI));

  // Unequip through the slot chooser
  await p.click('#meEq [data-mecmp]');
  await p.waitForSelector('#modalBody [data-mex=uncmp]', { timeout: 10000 }).catch(() => {});
  await p.click('#modalBody [data-mex=uncmp]').catch(() => {});
  await p.waitForFunction(() => !Equip.companionOn('mole') && !Mole.on, null, { timeout: 15000 }).catch(() => {});

  const U = await p.evaluate(() => {
    const slot = document.querySelector('#meEq [data-mecmp]'), M = Mole.M;
    return {
      companion: Equip.state().companion, eqc: S.eq && S.eq.companion, on: Mole.on, out: !!(S.mole && S.mole.out),
      vis: !!(M.g && M.g.visible), st: M.st, full: !!(slot && slot.classList.contains('full')),
      aria: slot && slot.getAttribute('aria-label'), modal: typeof ui !== 'undefined' ? ui.modal : null
    };
  });
  ok(!U.companion && !U.eqc && !U.on && U.out === false && !U.vis && U.st === 'off' && !U.full && /empty/i.test(U.aria || '') && !U.modal,
    'Unequip: Pet slot empty, Mole.off, hidden, S.mole.out false ' + JSON.stringify(U));

  // Back on the map he stays gone
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => Explore.on && !document.getElementById('charWrap').classList.contains('me'), null, { timeout: 120000 }).catch(() => {});
  await p.evaluate(() => { for (let i = 0; i < 30; i++) { try { Explore.tick(1 / 30); } catch (e) {} } });
  const MAP = await p.evaluate(() => ({ on: Mole.on, vis: !!(Mole.M.g && Mole.M.g.visible), out: !!(S.mole && S.mole.out), c: S.eq && S.eq.companion }));
  ok(!MAP.on && !MAP.vis && MAP.out === false && !MAP.c, 'back on the map after unequip: the Mole does not follow or show ' + JSON.stringify(MAP));

  // Re-equip from the Character tab chooser
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('me'); });
  await p.waitForFunction(() => document.querySelector('#charWrap.me #meEq [data-mecmp]'), null, { timeout: 60000 }).catch(() => {});
  await p.click('#meEq [data-mecmp]');
  await p.waitForSelector('#modalBody [data-mex=eqcmp][data-id=mole]', { timeout: 10000 }).catch(() => {});
  await p.click('#modalBody [data-mex=eqcmp][data-id=mole]').catch(() => {});
  await p.waitForFunction(() => Equip.companionOn('mole') && Mole.on, null, { timeout: 15000 }).catch(() => {});
  const R = await p.evaluate(() => {
    const slot = document.querySelector('#meEq [data-mecmp]'), M = Mole.M;
    return { companion: Equip.state().companion && Equip.state().companion.id, on: Mole.on, out: !!(S.mole && S.mole.out),
      vis: !!(M.g && M.g.visible), st: M.st, full: !!(slot && slot.classList.contains('full')), aria: slot && slot.getAttribute('aria-label') };
  });
  ok(R.companion === 'mole' && R.on && R.out && R.vis && R.st === 'follow' && R.full && /Mole/.test(R.aria || ''),
    'Re-equip: Pet slot shows the Mole, he is out and following again ' + JSON.stringify(R));

  // Reload keeps him equipped
  await p.evaluate(() => save());
  await p.reload({ waitUntil: 'commit' }); await ready();
  await p.waitForFunction(() => typeof Equip !== 'undefined' && typeof Mole !== 'undefined' && Explore.on, null, { timeout: 180000 }).catch(() => {});
  await p.waitForFunction(() => Mole.on && Mole.M && Mole.M.g, null, { timeout: 60000 }).catch(() => {});
  const RL = await p.evaluate(() => ({ c: S.eq && S.eq.companion, v: S.eq && S.eq.v, on: Mole.on, out: !!(S.mole && S.mole.out) }));
  ok(RL.c === 'mole' && RL.v === 2 && RL.on && RL.out, 'reload: the equipped Mole is still equipped and out ' + JSON.stringify(RL));

  // Unequip, reload: stays home
  await p.evaluate(() => Equip.unequipCompanion());
  await p.evaluate(() => save());
  await p.reload({ waitUntil: 'commit' }); await ready();
  await p.waitForFunction(() => typeof Equip !== 'undefined' && typeof Mole !== 'undefined' && Explore.on, null, { timeout: 180000 }).catch(() => {});
  await p.waitForTimeout(800);
  const RL2 = await p.evaluate(() => ({ c: S.eq && S.eq.companion, on: Mole.on, out: !!(S.mole && S.mole.out), vis: !!(Mole.M.g && Mole.M.g.visible) }));
  ok(!RL2.c && !RL2.on && RL2.out === false && !RL2.vis, 'reload after unequip: the Mole stays unequipped and hidden ' + JSON.stringify(RL2));

  // v1 save migration (in-page): no companion field
  const MG = await p.evaluate(() => {
    const run = (mole, eq) => {
      S.mole = mole; S.eq = eq; delete S.eqMigrated; Equip.migrate();
      return { c: S.eq.companion, v: S.eq.v, out: !!(S.mole && S.mole.out) };
    };
    const none = run(undefined, { v: 1, pick: true, pets: [null, null, null], tether: null });
    const outTrue = run({ out: true, on: false, haul: false }, { v: 1, pick: true, pets: [null, null, null], tether: null });
    const dismissed = run({ out: false, on: false, haul: false }, { v: 1, pick: true, pets: [null, null, null], tether: null });
    const v2keep = run({ out: false }, { v: 2, pick: true, pets: [null, null, null], tether: null, companion: null });
    const v2on = run({ out: true }, { v: 2, pick: true, pets: [null, null, null], tether: null, companion: 'mole' });
    return { none, outTrue, dismissed, v2keep, v2on };
  });
  ok(MG.none.c === 'mole' && MG.none.v === 2 && MG.none.out,
    'v1 save with no S.mole: Mole migrates in as equipped ' + JSON.stringify(MG.none));
  ok(MG.outTrue.c === 'mole' && MG.outTrue.out,
    'v1 save with S.mole.out true: Mole migrates in as equipped ' + JSON.stringify(MG.outTrue));
  ok(MG.dismissed.c == null && MG.dismissed.out === false,
    'v1 save with S.mole.out false: stays unequipped ' + JSON.stringify(MG.dismissed));
  ok(MG.v2keep.c == null && MG.v2on.c === 'mole',
    'v2 save keeps its stored companion ' + JSON.stringify({ keep: MG.v2keep, on: MG.v2on }));

  // ---- the Pet picker: an icon grid (the Mole + every tamed beast), the equipped one highlighted, Unequip as a tile
  const PK = await p.evaluate(async () => {
    Beasts.dev.grant('lumen_mushroom'); Beasts.dev.grant('tin_golem'); Beasts.dev.grant('ledge_lynx'); Equip.unequipCompanion(); save();
    try { closeModalQuiet(); } catch (e) {} setTab('me');
    await new Promise((r) => { const t0 = Date.now(), f = () => (document.querySelector('#charWrap.me #meEq [data-mecmp]') || Date.now() - t0 > 60000 ? r() : setTimeout(f, 100)); f(); });
    document.querySelector('#meEq [data-mecmp]').click();
    await new Promise((r) => setTimeout(r, 400));
    const grid = document.querySelector('#modalBody .cpGrid'), tiles = [...document.querySelectorAll('#modalBody .cpTile')];
    await new Promise((r) => { const t0 = Date.now(), f = () => (tiles.every((t) => !t.querySelector('img') || t.querySelector('img').complete) || Date.now() - t0 > 20000 ? r() : setTimeout(f, 100)); f(); });
    const owned = Beasts.owned().length;
    return { grid: !!grid, n: tiles.length, owned, names: tiles.map((t) => t.querySelector('b').textContent), imgs: tiles.every((t) => { const i = t.querySelector('img'); return i && i.naturalWidth > 0; }), btns: document.querySelectorAll('#modalBody .meOpts .btn.alt').length, on: tiles.filter((t) => t.classList.contains('on')).length, un: !!document.querySelector('#modalBody .cpTile.un'), mole: !!document.querySelector('#modalBody .cpTile[data-id=mole]') };
  });
  ok(PK.grid && PK.mole && PK.n === 1 + PK.owned && PK.owned >= 3 && PK.imgs && PK.btns === 0 && PK.on === 0 && !PK.un && /Mole/.test(PK.names.join()) && /Ledge Lynx/.test(PK.names.join()),
    'Pet picker (nothing equipped): icon grid with the Mole + every tamed beast, no plain buttons, no Unequip tile ' + JSON.stringify(PK));
  await p.click('#modalBody .cpTile[data-id=mole]').catch(() => {});
  await p.waitForFunction(() => Equip.companionOn('mole') && Mole.on, null, { timeout: 15000 }).catch(() => {});
  await p.click('#meEq [data-mecmp]'); await p.waitForSelector('#modalBody .cpTile.on', { timeout: 10000 }).catch(() => {});
  const PK2 = await p.evaluate(() => ({ c: Equip.state().companion && Equip.state().companion.id, on: [...document.querySelectorAll('#modalBody .cpTile.on')].map((t) => t.dataset.id), un: !!document.querySelector('#modalBody .cpTile.un'), moleOn: Mole.on }));
  ok(PK2.c === 'mole' && PK2.on.join() === 'mole' && PK2.un && PK2.moleOn, 'Pet picker: tapping the Mole tile equips him, he is highlighted, an Unequip tile appears ' + JSON.stringify(PK2));
  const uid = await p.evaluate(() => Beasts.owned().find((q) => q.id === 'ledge_lynx').uid);
  await p.click('#modalBody .cpTile[data-id="beast:' + uid + '"]').catch(() => {});
  await p.waitForFunction(() => /^beast:/.test(S.eq.companion || ''), null, { timeout: 15000 }).catch(() => {});
  const PK3 = await p.evaluate(() => { const slot = document.querySelector('#meEq [data-mecmp]'), ico = slot && slot.querySelector('img.bkIc'); return { c: S.eq.companion, name: Equip.state().companion && Equip.state().companion.name, moleOn: Mole.on, out: !!(S.mole && S.mole.out), ico: ico && ico.getAttribute('src'), lab: slot && slot.getAttribute('aria-label') }; });
  ok(PK3.c === 'beast:' + uid && PK3.name === 'Ledge Lynx' && !PK3.moleOn && PK3.out === false && /ledge_lynx\.webp$/.test(PK3.ico || ''), 'Pet picker: a tamed beast tile equips it into the Pet slot (icon shown), the Mole steps down ' + JSON.stringify(PK3));
  await p.click('#meEq [data-mecmp]'); await p.waitForSelector('#modalBody .cpTile.un', { timeout: 10000 }).catch(() => {});
  await p.click('#modalBody .cpTile.un').catch(() => {});
  await p.waitForFunction(() => !S.eq.companion, null, { timeout: 15000 }).catch(() => {});
  const PK4 = await p.evaluate(() => ({ c: S.eq.companion, aria: document.querySelector('#meEq [data-mecmp]').getAttribute('aria-label'), moleOn: Mole.on }));
  ok(!PK4.c && /empty/i.test(PK4.aria) && !PK4.moleOn, 'Pet picker: the Unequip tile empties the slot ' + JSON.stringify(PK4));

  // ---- the Basement: an unequipped Mole stands in the meadow, idling; equipped, he is gone from it
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} });
  const BS = async (fn, arg) => p.evaluate(fn, arg);
  await BS(() => { const V = CharView, st = V.st, HM = V.HM; document.querySelector('nav#tabs [data-tab=home]').click(); st.paused = true; V.sim(1 / 30, 30); if (HM.mode !== 'in') V.setHomeMode('in'); V.sim(1 / 30, 10); Equip.unequipCompanion(); Basement.enter({ instant: true }); V.sim(1 / 30, 20); });
  let B0 = null; for (let i = 0; i < 100; i++) { B0 = await BS(() => { CharView.sim(1 / 30, 6); const s = BasementPets.state('mole'); return Object.assign(s, { area: Basement.area(), pins: BasementPets.pins().map((q) => q.id + ':' + q.name), mapPins: BasementMap.beasts().map((q) => q.name) }); }); if (B0.visible) break; await p.waitForTimeout(600); }
  ok(B0.area === 'basement' && B0.want && B0.built && B0.visible && B0.parent === 'basementMeadow' && /^idle/i.test(B0.clip || '') && B0.pins.join() === 'mole_pet:Mole' && B0.mapPins.join() === 'Mole',
    'Basement: the unequipped Mole stands in the meadow idling, and shows on the Basement map ' + JSON.stringify(B0));
  const B1 = await BS(() => { Equip.equipCompanion('mole'); CharView.sim(1 / 30, 6); const s = BasementPets.state('mole'); return Object.assign(s, { pins: BasementPets.pins().length, mapPins: BasementMap.beasts().length }); });
  ok(B1.want === false && !B1.visible && B1.pins === 0 && B1.mapPins === 0, 'Basement: equipping the Mole takes him out of the meadow ' + JSON.stringify(B1));
  const B2 = await BS(() => { Equip.unequipCompanion(); CharView.sim(1 / 30, 6); const s = BasementPets.state('mole'); return Object.assign(s, { pins: BasementPets.pins().length }); });
  ok(B2.want && B2.visible && B2.pins === 1, 'Basement: unequipping brings him back to the meadow ' + JSON.stringify(B2));

  ok(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 4)));
  console.log(fails ? fails + ' FAILED' : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL crashed: ' + (e && e.stack || e)); process.exit(1); });

// Item tab v2: Backpack and Vault item cards (Art). Flavour line, kind chip, set-up icon option 2,
// Eat on cooked food beside Drop and Cancel, Cancel is a plain pill with no X. STILLS=<dir> writes bag, vault, drill, eat shots.
const { chromium } = require('playwright-core');
const fs = require('fs');
const URL = process.env.URL || 'http://localhost:8765/index.html', STILLS = process.env.STILLS || '';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: STILLS ? 2 : 1 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => !!window.HD_READY && typeof S !== 'undefined' && S && typeof Craft !== 'undefined' && typeof ITEM_TAB !== 'undefined' && typeof FishFood !== 'undefined', null, { timeout: 240000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} try { FirstGoal.dismiss(); } catch (e) {} });

    const R = await p.evaluate(async () => {
      const fr = () => new Promise((r) => requestAnimationFrame(() => r()));
      const dropNonBase = () => { const b = Object.keys(S.backpack || {}); for (const k of b) { if (Craft.ITEMS[k] && Craft.ITEMS[k].keep) continue; Craft.add('bag', k, -Craft.get('bag', k)); } };
      const pill = (root) => {
        const can = root && root.querySelector('[data-cx="mclose"]');
        if (!can) return { present: false };
        const cs = getComputedStyle(can);
        return {
          present: true,
          text: (can.textContent || '').trim(),
          cls: can.className,
          imgs: can.querySelectorAll('img').length,
          hasX: /[x×✕✖]/.test((can.textContent || '').replace(/Cancel/g, '')),
          bg: cs.backgroundImage,
          can: /\bcan\b/.test(can.className)
        };
      };
      const box = (el) => { const r = el.getBoundingClientRect(); return { t: Math.round(r.top), l: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height) }; };
      const o = {};
      dropNonBase();
      // clear vault coal/tin leftovers we care about
      for (const k of ['ore:coal', 'ore:tin', 'bit:steel', 'food:lv1_common']) {
        if (Craft.get('vault', k) > 0) Craft.add('vault', k, -Craft.get('vault', k));
      }
      Craft.add('bag', 'ore:coal', 148);
      Craft.add('bag', 'bit:steel', 4);
      Craft.add('bag', 'food:lv1_common', 2);
      Craft.add('bag', 'ore:tin', 1);
      Craft.add('vault', 'ore:coal', 1012);

      // ---- backpack coal
      Craft.open('bag');
      await fr();
      const coalSlot = document.querySelector('#modalBody .cxs.full[data-id="ore:coal"]');
      if (coalSlot) coalSlot.click();
      await fr(); await fr();
      const bag = document.querySelector('#modalBody .cxmenu.itc');
      o.bag = {
        present: !!bag,
        flavour: bag && (bag.querySelector('.itF') || {}).textContent,
        kind: bag && (bag.querySelector('.itk') || {}).textContent,
        howTo: !!(bag && /Carried in the backpack|Stored in the Ledge vault/.test(bag.textContent)),
        drop: !!(bag && bag.querySelector('[data-cx="del"]')),
        eat: !!(bag && bag.querySelector('[data-cx="eat"]')),
        cancel: pill(bag),
        name: bag && (bag.querySelector('.itN b') || {}).textContent
      };

      // ---- backpack cooked food: Eat beside Drop and Cancel; no Eat on ore
      const foodSlot = document.querySelector('#modalBody .cxs.full[data-id="food:lv1_common"]');
      if (foodSlot) foodSlot.click();
      await fr(); await fr();
      const food = document.querySelector('#modalBody .cxmenu.itc');
      const eatBtn = food && food.querySelector('[data-cx="eat"][data-id="food:lv1_common"]');
      const dropBtn = food && food.querySelector('[data-cx="del"]');
      const canBtn = food && food.querySelector('[data-cx="mclose"]');
      o.food = {
        present: !!food,
        eat: !!(eatBtn && eatBtn.textContent.trim() === 'Eat'),
        cls: eatBtn ? eatBtn.className : '',
        flavour: food && (food.querySelector('.itF') || {}).textContent,
        howTo: !!(food && food.querySelector('.cxds')),
        healIco: !!(eatBtn && eatBtn.querySelector('img[src*="btn_heal"]')),
        drop: !!dropBtn,
        cancel: pill(food),
        row: eatBtn && dropBtn && canBtn ? { eat: box(eatBtn), drop: box(dropBtn), can: box(canBtn) } : null
      };
      const tinSlot = document.querySelector('#modalBody .cxs.full[data-id="ore:tin"]');
      if (tinSlot) tinSlot.click();
      await fr(); await fr();
      o.tinEat = !!document.querySelector('#modalBody [data-cx="eat"]');

      // ---- drill bit, ore in reach, then none (no leftover radius)
      const prevNear = Explore.drillNear;
      Explore.drillNear = () => ({ type: 'copper', name: 'Copper', m: 12, s: 3, R: 22 });
      const bitSlot = document.querySelector('#modalBody .cxs.full[data-id="bit:steel"]');
      if (bitSlot) bitSlot.click();
      await fr(); await fr();
      let bit = document.querySelector('#modalBody .cxmenu.cxdrill.itc');
      const setup = bit && bit.querySelector('[data-cx="dset"]');
      o.drill = {
        present: !!bit,
        flavour: bit && (bit.querySelector('.itF') || {}).textContent,
        near: bit && (bit.querySelector('.cxnear') || {}).textContent,
        setup: setup && setup.textContent.trim(),
        setupSrc: setup && setup.querySelector('img') && setup.querySelector('img').getAttribute('src'),
        disabled: !!(setup && setup.disabled),
        radius: !!(bit && /\b22\s*m\b/.test(bit.textContent)),
        drop: !!(bit && bit.querySelector('[data-cx="del"]')),
        cancel: pill(bit)
      };
      Explore.drillNear = () => ({ err: 'none', R: 22 });
      Craft.st.menu = { w: 'bag', id: 'bit:steel' }; Craft.refresh();
      await fr(); await fr();
      bit = document.querySelector('#modalBody .cxmenu.cxdrill.itc');
      o.drillNone = {
        near: bit && (bit.querySelector('.cxnear') || {}).textContent,
        radius: !!(bit && /\b22\s*m\b/.test(bit.textContent)),
        disabled: !!(bit && bit.querySelector('[data-cx="dset"]') && bit.querySelector('[data-cx="dset"]').disabled)
      };
      Explore.drillNear = prevNear;

      // ---- vault transfer card
      Craft.open('xfer');
      await fr();
      Craft.st.menu = { w: 'vault', id: 'ore:coal', x: true }; Craft.refresh();
      await fr(); await fr();
      const vault = document.querySelector('#modalBody .cxmenu.itc');
      o.vault = {
        present: !!vault,
        flavour: vault && (vault.querySelector('.itF') || {}).textContent,
        kind: vault && (vault.querySelector('.itk') || {}).textContent,
        howTo: !!(vault && /Stored in the Ledge vault|Carried in the backpack/.test(vault.textContent)),
        qty: !!(vault && vault.querySelector('.itQ')),
        toLabel: vault && (vault.querySelector('.itQl') || {}).textContent,
        all: vault && [...vault.querySelectorAll('[data-cx="mv"]')].map((b) => b.textContent.trim()),
        eat: !!(vault && vault.querySelector('[data-cx="eat"]')),
        drop: !!(vault && vault.querySelector('[data-cx="del"]')),
        cancel: pill(vault),
        name: vault && (vault.querySelector('.itN b') || {}).textContent
      };

      // food on the transfer screen has no Eat
      Craft.st.menu = { w: 'bag', id: 'food:lv1_common', x: true }; Craft.refresh();
      await fr();
      o.xferEat = !!document.querySelector('#modalBody [data-cx="eat"]');

      o.icon = ITEM_TAB.IC.drill;
      o.css = !!document.getElementById('itemTabCss');
      try { closeModalQuiet(); } catch (e) {}
      return o;
    });

    ok(R.css && R.icon && /setup_opt2\.webp$/.test(R.icon), 'item tab CSS is injected and the set-up icon is setup_opt2 ' + R.icon);
    ok(R.bag.present && R.bag.name === 'Coal ore' && /ore/i.test(R.bag.kind || '') && R.bag.flavour === 'A fuel source that drives all of the Colossus.' && !R.bag.howTo,
      'backpack coal tab: name, ORE chip, Art flavour, no how-to ' + JSON.stringify({ kind: R.bag.kind, fl: R.bag.flavour }));
    const bagCan = R.bag.cancel;
    ok(bagCan.present && bagCan.text === 'Cancel' && bagCan.can && bagCan.imgs === 0 && !bagCan.hasX && (!bagCan.bg || bagCan.bg === 'none'),
      'backpack Cancel is a plain pill with the word Cancel and no X ' + JSON.stringify(bagCan));
    ok(R.bag.drop && !R.bag.eat, 'backpack coal has Drop and no Eat');

    ok(R.food.eat && /\bbtn\b/.test(R.food.cls) && /\bsm\b/.test(R.food.cls) && /\balt\b/.test(R.food.cls) && R.food.healIco && !R.food.howTo,
      'cooked food shows Eat (btn sm alt, heal icon) and no old description ' + R.food.cls);
    ok(R.food.flavour === 'Crisp, salty, and gone in three bites.', 'cooked food uses Art flavour for tier 1: ' + R.food.flavour);
    ok(R.food.drop && R.food.cancel.present && R.food.cancel.text === 'Cancel' && R.food.cancel.imgs === 0 && !R.food.cancel.hasX,
      'cooked food has Drop and a plain Cancel beside Eat');
    const row = R.food.row;
    ok(row && Math.abs(row.eat.t - row.drop.t) < 12 && Math.abs(row.drop.t - row.can.t) < 12 && row.eat.l < row.drop.l && row.drop.l < row.can.l,
      'Eat sits beside Drop and Cancel on one row ' + JSON.stringify(row));
    ok(!R.tinEat, 'raw / uncooked backpack ore has no Eat button');
    ok(!R.xferEat, 'the Backpack ⇄ Vault move menu has no Eat button');

    ok(R.drill.present && R.drill.setup === 'Set up drill' && R.drill.setupSrc && /setup_opt2\.webp$/.test(R.drill.setupSrc) && !R.drill.disabled && !R.drill.radius,
      'drill ready: Set up drill uses the wrench-and-bit icon, no leftover radius ' + JSON.stringify({ setup: R.drill.setup, src: R.drill.setupSrc, near: R.drill.near }));
    ok(R.drill.near && /Copper ore/.test(R.drill.near) && /12 m away/.test(R.drill.near) && /3 s walk/.test(R.drill.near),
      'drill ready shows the vein distance: ' + R.drill.near);
    ok(R.drill.flavour === 'Chews through rock that turns iron aside.' && R.drill.drop && R.drill.cancel.text === 'Cancel' && R.drill.cancel.imgs === 0,
      'steel bit flavour + Drop + plain Cancel');
    ok(R.drillNone.disabled && /No ore within a 5 s walk/.test(R.drillNone.near || '') && !R.drillNone.radius,
      'no-ore drill copy has no leftover radius: ' + R.drillNone.near);

    ok(R.vault.present && R.vault.name === 'Coal ore' && R.vault.flavour === 'A fuel source that drives all of the Colossus.' && !R.vault.howTo && R.vault.qty && /Backpack/i.test(R.vault.toLabel || ''),
      'vault transfer card: flavour, qty row to Backpack, no how-to ' + JSON.stringify({ fl: R.vault.flavour, to: R.vault.toLabel, all: R.vault.all }));
    ok(R.vault.all && R.vault.all.some((t) => /All\s*→\s*Backpack/.test(t)) && !R.vault.eat && !R.vault.drop,
      'vault card has All → Backpack and no Eat or Drop ' + JSON.stringify(R.vault.all));
    const vCan = R.vault.cancel;
    ok(vCan.present && vCan.text === 'Cancel' && vCan.can && vCan.imgs === 0 && !vCan.hasX && (!vCan.bg || vCan.bg === 'none'),
      'vault Cancel is a plain pill with the word Cancel and no X ' + JSON.stringify(vCan));

    if (STILLS) {
      fs.mkdirSync(STILLS, { recursive: true });
      const shot = async (name, fn) => {
        await p.evaluate(fn);
        await p.waitForSelector('#modalBody .cxmenu.itc', { timeout: 8000 });
        await p.waitForTimeout(80);
        await p.screenshot({ path: STILLS.replace(/\/?$/, '/') + name, type: 'png' });
      };
      await shot('bag.png', () => {
        if (Craft.get('bag', 'ore:coal') < 1) Craft.add('bag', 'ore:coal', 148);
        Craft.open('bag');
        const slot = document.querySelector('#modalBody .cxs.full[data-id="ore:coal"]');
        if (slot) slot.click();
      });
      await shot('vault.png', () => {
        const n = Craft.get('vault', 'ore:coal'); if (n) Craft.add('vault', 'ore:coal', -n);
        Craft.add('vault', 'ore:coal', 1012);
        Craft.open('xfer');
        Craft.st.menu = { w: 'vault', id: 'ore:coal', x: true }; Craft.refresh();
      });
      await shot('drill_setup.png', () => {
        if (Craft.get('bag', 'bit:steel') < 1) Craft.add('bag', 'bit:steel', 4);
        Explore.drillNear = () => ({ type: 'copper', name: 'Copper', m: 12, s: 3, R: 22 });
        Craft.open('bag');
        const slot = document.querySelector('#modalBody .cxs.full[data-id="bit:steel"]');
        if (slot) slot.click();
      });
      await shot('eat_food.png', () => {
        const id = 'food:lv1_common';
        if (Craft.get('bag', id) < 1) Craft.add('bag', id, 2);
        Craft.open('bag');
        const slot = document.querySelector('#modalBody .cxs.full[data-id="' + id + '"]');
        if (slot) slot.click();
      });
    }

    ok(errs.length === 0, 'no page errors ' + (errs[0] || ''));
  } finally { await b.close(); }
  if (fails) { console.log(fails + ' FAIL'); process.exit(1); }
  console.log('ok');
})().catch((e) => { console.error(e); process.exit(1); });

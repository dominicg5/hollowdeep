// Backpack Eat: every cooked food shows Eat when selected; one tap eats one item and heals the meal's flat HP.
// Waits on hd:eat (and HD_READY). Raw / uncooked items do not get Eat. STILLS=<dir> also writes eat_button.png.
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
    await p.waitForFunction(() => !!window.HD_READY && typeof S !== 'undefined' && S && typeof Craft !== 'undefined' && typeof FishFood !== 'undefined' && typeof Combat !== 'undefined', null, { timeout: 240000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} try { FirstGoal.dismiss(); } catch (e) {}
      const H = window.H = { ev: [] };
      window.addEventListener('hd:eat', (e) => H.ev.push(Object.assign({ at: performance.now() }, e.detail)));
      H.until = (fn, ms) => new Promise((res, rej) => { const t0 = performance.now(), f = () => { let v; try { v = fn(); } catch (e) { v = false; } if (v) return res(v); if (performance.now() - t0 > (ms || 20000)) return rej(new Error('timeout')); setTimeout(f, 40); }; f(); });
      H.waitEat = (n0, ok, ms) => H.until(() => H.ev.slice(n0).find((e) => (ok == null) || !!e.ok === !!ok), ms);
    });

    // ---- data: every cooked food has a flat HP heal; none are missing an effect
    const D = await p.evaluate(() => {
      const C = FISH_FOOD, o = { rows: [], missing: [], items: 0, cookedFlag: true };
      for (const t of C.TIERS) for (let i = 0; i < C.RARITY_ORDER.length; i++) {
        const r = C.RARITY_ORDER[i], id = FishFood.foodId(t.lv, r), it = Craft.ITEMS[id], hp = FishFood.hpOf(t.lv, r), meal = FishFood.mealHp(t.lv, r);
        o.items++; if (!it || !it.cooked || it.kind !== 'food') o.cookedFlag = false;
        o.rows.push({ id, name: it && it.name, lv: t.lv, rarity: r, hp, meal });
        if (!(hp > 0)) o.missing.push(id);
      }
      o.event = C.EVENTS && C.EVENTS.EAT;
      return o;
    });
    ok(D.event === 'hd:eat' && D.items === 63 && D.cookedFlag && D.missing.length === 0,
      'every cooked food item has kind food, cooked:true, and a flat HP heal (' + D.items + ' items)');

    // ---- backpack: Eat on cooked food, not on ore or a raw request; eating one drops the count and heals
    const R = await p.evaluate(async () => {
      const o = {}, id = 'food:lv1_common', ore = 'ore:tin';
      // make room and grant 3 Dock Fry (common Lv 1, 2 HP) plus a tin ore
      const dropNonBase = () => { const b = Object.keys(S.backpack || {}); for (const k of b) { if (Craft.ITEMS[k] && Craft.ITEMS[k].keep) continue; Craft.add('bag', k, -Craft.get('bag', k)); } };
      dropNonBase();
      Craft.add('bag', id, 3); Craft.add('bag', ore, 1);
      const F = Combat.newFight(Combat.playerStats()); F.hp = Math.max(1, Math.min(F.max - 10, 10));
      FishFood.useFight(F); FishFood.resetEat();
      o.hp0 = F.hp; o.max = F.max; o.want = FishFood.mealHp(1, 'common'); o.n0 = Craft.get('bag', id);

      Craft.open('bag');
      const slot = document.querySelector('#modalBody .cxs.full[data-id="' + id + '"]');
      if (slot) slot.click();
      await new Promise((r) => requestAnimationFrame(() => r()));
      const eat = document.querySelector('#modalBody [data-cx="eat"][data-id="' + id + '"]');
      o.btn = !!(eat && eat.textContent.trim() === 'Eat');
      o.cls = eat ? eat.className : '';
      o.blurb = !document.querySelector('#modalBody .cxds');
      document.querySelector('#modalBody .cxs.full[data-id="' + ore + '"]') && document.querySelector('#modalBody .cxs.full[data-id="' + ore + '"]').click();
      await new Promise((r) => requestAnimationFrame(() => r()));
      o.oreEat = !!document.querySelector('#modalBody [data-cx="eat"]');
      // back to the food and Eat
      document.querySelector('#modalBody .cxs.full[data-id="' + id + '"]').click();
      await new Promise((r) => requestAnimationFrame(() => r()));
      const n0 = H.ev.length;
      document.querySelector('#modalBody [data-cx="eat"][data-id="' + id + '"]').click();
      const ev = await H.waitEat(n0, true, 8000);
      o.n1 = Craft.get('bag', id); o.hp1 = F.hp; o.ev = ev && { ok: ev.ok, healed: ev.healed, tier: ev.tier, rarity: ev.rarity, id: ev.id, from: ev.from };
      o.stillBtn = !!document.querySelector('#modalBody [data-cx="eat"][data-id="' + id + '"]');
      // raw is refused; vault transfer has no Eat
      o.raw = FishFood.eatBag(id, { raw: true, fight: F }); // eatBag itself rejects only non-cooked items; eat() still refuses o.raw if passed through... eatBag doesn't forward raw. Check eat() + a fake id
      o.rawWhy = FishFood.eat(F, 'common', { raw: true, now: 1e9 }).why;
      Craft.open('xfer');
      const vs = document.querySelector('#modalBody .cxs.full[data-w="bag"][data-id="' + id + '"]');
      if (vs) vs.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); // transfer screen: long-press opens the move menu; a click moves the stack, so open the menu by setting it
      Craft.st.menu = { w: 'bag', id, x: true }; Craft.refresh();
      o.xferEat = !!document.querySelector('#modalBody [data-cx="eat"]');
      try { closeModalQuiet(); } catch (e) {}
      FishFood.useFight(null);
      return o;
    });
    ok(R.btn && /\bbtn\b/.test(R.cls) && /\bsm\b/.test(R.cls) && /\balt\b/.test(R.cls) && R.blurb, 'cooked food in the backpack shows an Eat button (btn sm alt) and no description ' + R.cls);
    ok(!R.oreEat, 'an uncooked backpack item (ore) has no Eat button');
    ok(!R.xferEat, 'the Backpack ⇄ Vault move menu has no Eat button');
    ok(R.ev && R.ev.ok && R.ev.tier === 1 && R.ev.rarity === 'common' && R.ev.id === 'food:lv1_common' && R.ev.from === 'pool', 'hd:eat fires on Eat with the selected food ' + JSON.stringify(R.ev));
    ok(R.n0 === 3 && R.n1 === 2, 'eating consumes one (3 → 2) ' + R.n0 + ' → ' + R.n1);
    ok(R.hp1 === R.hp0 + R.want && R.ev.healed === R.want, 'the meal heals its flat HP (' + R.want + '): ' + R.hp0 + ' → ' + R.hp1);
    ok(R.rawWhy === 'raw', 'FishFood.eat still refuses raw (' + R.rawWhy + ')');

    // still of the Eat button
    if (STILLS) {
      await p.evaluate(() => {
        const id = 'food:lv1_common';
        if (Craft.get('bag', id) < 1) Craft.add('bag', id, 1);
        Craft.open('bag');
        const slot = document.querySelector('#modalBody .cxs.full[data-id="' + id + '"]');
        if (slot) slot.click();
      });
      await p.waitForSelector('#modalBody [data-cx="eat"][data-id="food:lv1_common"]', { timeout: 8000 });
      fs.mkdirSync(STILLS, { recursive: true });
      await p.screenshot({ path: STILLS.replace(/\/?$/, '/') + 'eat_button.png', type: 'png' });
    }

    ok(errs.length === 0, 'no page errors ' + (errs[0] || ''));
  } finally { await b.close(); }
  if (fails) { console.log(fails + ' FAIL'); process.exit(1); }
  console.log('ok');
})().catch((e) => { console.error(e); process.exit(1); });


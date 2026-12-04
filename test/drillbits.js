// Drill bits at the anvil (v4, Dominic via Art): a Bits section, each bit costs only its own
// tier's bars, unlock is Smithing bar + 5, forge time 1 s, XP = bars × ANVIL_XP. New saves start
// with 1 Bronze bit (not 20 Mithril); old saves are left alone. SHOT=1 writes 390x844 DPR2
// list + selected shots to /workspace/hd-notes/screens/drill_bits/.
const { chromium } = require('playwright-core');
const fs = require('fs');
const { execFileSync } = require('child_process');
const URL = process.env.URL || 'http://localhost:8765/index.html';
const SHOT = process.env.SHOT || '1';
const OUT = '/workspace/hd-notes/screens/drill_bits';
const DOC = { bronze: 2620, iron: 2260, steel: 2690, gold: 1700, mithril: 1050, rune: 700, lumen: 510, onyx: 340 };
const UNLOCK = { bronze: 6, iron: 25, steel: 30, gold: 45, mithril: 60, rune: 75, lumen: 105, onyx: 130 };
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'commit' });
  await p.waitForTimeout(800);
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} try { setTab('city'); } catch (e) {} });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok, null, { timeout: 240000 }).catch(() => {});
  await p.waitForFunction(() => typeof Explore !== 'undefined' && Explore.on && typeof Craft !== 'undefined' && Craft.BIT_FORGE && typeof Skills !== 'undefined' && Skills.ANVIL_XP, null, { timeout: 120000 }).catch(() => {});

  const table = await p.evaluate(({ DOC, UNLOCK }) => {
    const C = Craft, K = Skills, G = Object.keys(DOC);
    const recs = G.map((g) => C.SMITH.find((r) => r.out === 'bit:' + g));
    const keys = Object.keys(C.BIT_FORGE);
    return {
      keys: keys.join(),
      bars: keys.map((g) => C.BIT_FORGE[g].bars),
      want: G.map((g) => DOC[g]),
      times: keys.map((g) => C.BIT_FORGE[g].timeMs),
      ins: recs.map((r) => r && r.in),
      onlyOwn: recs.every((r, i) => r && r.tool === 'bit' && Object.keys(r.in).length === 1 && r.in['ingot:' + G[i]] === DOC[G[i]]),
      lv: recs.map((r) => C.recLv(r)),
      wantLv: G.map((g) => UNLOCK[g]),
      off: K.TOOL_OFFSETS.bit,
      smith: G.map((g) => K.SMITH_LEVELS[g]),
      xp: recs.map((r) => C.recXp(r)),
      wantXp: G.map((g) => DOC[g] * K.ANVIL_XP[g]),
      batch: C.BATCH_MS,
      cats: (C.ANVIL_CATS || []).map((c) => c.id || 'soon').join(),
      icon: !!(typeof itemIco === 'function' && itemIco('bit:bronze'))
    };
  }, { DOC, UNLOCK });
  ok(table.keys === Object.keys(DOC).join() && table.bars.join() === table.want.join(),
    `BIT_FORGE bars match the v4 doc/model (${table.bars.join()} vs ${table.want.join()})`);
  ok(table.onlyOwn, `each recipe consumes only that tier's bars ${JSON.stringify(table.ins)}`);
  ok(table.times.every((t) => t === 1000) && table.batch === 1000, `forge time is 1 s (table ${table.times.join()}, BATCH_MS ${table.batch})`);
  ok(table.off === 5 && table.lv.join() === table.wantLv.join() && table.smith.join() === '1,20,25,40,55,70,100,125',
    `level gate is bar + 5 (${table.lv.join()} = ${table.smith.join()} + ${table.off})`);
  ok(table.xp.join() === table.wantXp.join(), `XP is bars × ANVIL_XP (${table.xp.join()})`);
  ok(table.cats === 'pick,sword,bit,soon', `anvil cats are Pickaxe, Sword, Bit, Coming soon (${table.cats})`);
  ok(table.icon, 'per-grade bit icons exist in the item atlas (itemIco bit:bronze)');

  const gate = await p.evaluate(() => {
    const C = Craft, K = Skills;
    const br = C.SMITH.find((r) => r.out === 'bit:bronze');
    const ir = C.SMITH.find((r) => r.out === 'bit:iron');
    const snap = { sk: S.skills && S.skills.smithing, bag: Object.assign({}, S.backpack), order: Array.isArray(S.bagOrder) ? S.bagOrder.slice() : S.bagOrder };
    const setLv = (L) => { S.skills = S.skills || {}; S.skills.smithing = K.xpToReach(L); };
    S.backpack = {}; S.bagOrder = [];
    C.add('bag', 'ingot:bronze', 2620); C.add('bag', 'ingot:iron', 2260);
    setLv(5);
    const at5 = { lv: K.level('smithing'), br: C.recLocked(br), ir: C.recLocked(ir), maxBr: C.maxMake(br), made: C.make(br, 1, 'bag'), bit: C.get('bag', 'bit:bronze'), bars: C.get('bag', 'ingot:bronze') };
    setLv(6);
    const at6 = { lv: K.level('smithing'), br: C.recLocked(br), ir: C.recLocked(ir), maxBr: C.maxMake(br) };
    S.backpack = snap.bag; S.bagOrder = snap.order; if (S.skills) S.skills.smithing = snap.sk;
    return { at5, at6 };
  });
  ok(gate.at5.lv === 5 && gate.at5.br === true && gate.at5.ir === true && gate.at5.maxBr === 0 && gate.at5.made === 0 && gate.at5.bit === 0 && gate.at5.bars === 2620,
    `at Smithing 5 the Bronze bit is locked: no make, bars untouched (${JSON.stringify(gate.at5)})`);
  ok(gate.at6.lv === 6 && gate.at6.br === false && gate.at6.ir === true && gate.at6.maxBr === 1,
    `at Smithing 6 the Bronze bit unlocks and Iron stays locked (${JSON.stringify(gate.at6)})`);

  const forge = await p.evaluate(() => {
    const C = Craft, K = Skills;
    const br = C.SMITH.find((r) => r.out === 'bit:bronze');
    const snap = { sk: S.skills && S.skills.smithing, bag: Object.assign({}, S.backpack), order: Array.isArray(S.bagOrder) ? S.bagOrder.slice() : S.bagOrder };
    S.backpack = {}; S.bagOrder = [];
    S.skills = S.skills || {}; S.skills.smithing = K.xpToReach(6);
    C.add('bag', 'ingot:bronze', 2620);
    C.add('bag', 'ingot:iron', 100);
    const xp0 = K.xp('smithing');
    const made = C.make(br, 1, 'bag');
    const out = {
      made, bit: C.get('bag', 'bit:bronze'), bronze: C.get('bag', 'ingot:bronze'), iron: C.get('bag', 'ingot:iron'),
      dxp: K.xp('smithing') - xp0, wantXp: C.recXp(br), lv: K.level('smithing')
    };
    S.backpack = snap.bag; S.bagOrder = snap.order; if (S.skills) S.skills.smithing = snap.sk;
    return out;
  });
  ok(forge.made === 1 && forge.bit === 1 && forge.bronze === 0 && forge.iron === 100 && forge.dxp === forge.wantXp && forge.wantXp === 2620 * 18,
    `forging a Bronze bit consumes only 2,620 bronze bars, grants the bit and ${forge.wantXp} XP (iron left ${forge.iron}; ${JSON.stringify(forge)})`);

  const saves = await p.evaluate(() => {
    const C = Craft;
    const snap = {
      bag: Object.assign({}, S.backpack), order: Array.isArray(S.bagOrder) ? S.bagOrder.slice() : S.bagOrder,
      md: S.mdSeed, ts: S.tetherSeed, split: S.drillSplit, unify: S.standUnify, noStand: S.noStand
    };
    // new save: first bag() with no mdSeed
    S.backpack = {}; S.bagOrder = []; delete S.mdSeed;
    C.bag();
    const neu = { md: S.mdSeed, bronze: C.get('bag', 'bit:bronze'), mith: C.get('bag', 'bit:mithril') };
    C.bag();
    const twice = { bronze: C.get('bag', 'bit:bronze'), mith: C.get('bag', 'bit:mithril') };
    // old save: mdSeed already set, 20 Mithril (and no bronze). bag() must not take or give bits
    S.backpack = { 'bit:mithril': 20 }; S.bagOrder = ['bit:mithril']; S.mdSeed = 1;
    C.bag();
    const old = { md: S.mdSeed, bronze: C.get('bag', 'bit:bronze'), mith: C.get('bag', 'bit:mithril') };
    S.backpack = snap.bag; S.bagOrder = snap.order; S.mdSeed = snap.md; S.tetherSeed = snap.ts;
    S.drillSplit = snap.split; S.standUnify = snap.unify; S.noStand = snap.noStand;
    return { neu, twice, old };
  });
  ok(saves.neu.md === 1 && saves.neu.bronze === 1 && saves.neu.mith === 0 && saves.twice.bronze === 1 && saves.twice.mith === 0,
    `a new save gets 1 Bronze bit and no 20 Mithril (second bag() does not add more) (${JSON.stringify(saves.neu)} / ${JSON.stringify(saves.twice)})`);
  ok(saves.old.md === 1 && saves.old.mith === 20 && saves.old.bronze === 0,
    `an old save is unchanged: still 20 Mithril, no Bronze added or taken (${JSON.stringify(saves.old)})`);

  // UI: open Bits, shoot the list, select Bronze (unlocked) showing cost / level / time / XP
  const ui = await p.evaluate(() => {
    const C = Craft, K = Skills;
    S.skills = S.skills || {}; S.skills.smithing = K.xpToReach(30);
    S.backpack = {}; S.bagOrder = [];
    C.add('bag', 'ingot:bronze', 2620);
    try { closeModalQuiet(); } catch (e) {}
    C.open('anvil');
    const bitTile = document.querySelector('#modalBody [data-cx=acat][data-v=bit]');
    if (bitTile) bitTile.click();
    const rows = [...document.querySelectorAll('#modalBody .smRw')];
    return {
      title: (document.querySelector('#modalBody .smT') || {}).textContent,
      n: rows.length,
      outs: rows.map((e) => e.dataset.out),
      text: rows.map((e) => e.textContent.replace(/\s+/g, ' ').trim())
    };
  });
  ok(ui.title === 'Bits' && ui.n === 8 && ui.outs.join() === Object.keys(DOC).map((g) => 'bit:' + g).join(),
    `Bits list shows all 8 grades (${ui.title}, ${ui.n}: ${ui.outs.join()})`);

  fs.mkdirSync(OUT, { recursive: true });
  if (SHOT) {
    const listPng = OUT + '/bits_list.png';
    await p.screenshot({ path: listPng, type: 'png' });
    const sel = await p.evaluate(() => {
      const row = document.querySelector('#modalBody .smRw[data-out="bit:bronze"] [data-cx=make]');
      if (row) row.click();
      const on = document.querySelector('#modalBody .smRw.on');
      return on ? on.textContent.replace(/\s+/g, ' ').trim() : '';
    });
    ok(/× 2,?620/.test(sel) && /Lv 6/.test(sel) && /1s/.test(sel) && /47,160 XP/.test(sel),
      `selected Bronze bit shows cost, level, time and XP (${sel})`);
    const selPng = OUT + '/bits_selected.png';
    await p.screenshot({ path: selPng, type: 'png' });
    execFileSync('python3', ['-c',
      "from pathlib import Path\nfrom PIL import Image\nOUT = Path('" + OUT + "')\n" +
      "for name in ('bits_list', 'bits_selected'):\n" +
      "    src = OUT / (name + '.png')\n" +
      "    dst = OUT / (name + '.jpg')\n" +
      "    im = Image.open(src).convert('RGB')\n" +
      "    print(name, 'size', im.size)\n" +
      "    wrote = False\n" +
      "    for q in (85, 80, 75, 70, 65, 60, 55, 50):\n" +
      "        im.save(dst, 'JPEG', quality=q, optimize=True, progressive=True)\n" +
      "        n = dst.stat().st_size\n" +
      "        print(f'{name} q={q} {n} bytes')\n" +
      "        if n < 250 * 1024:\n" +
      "            print('WROTE', dst, n, 'quality', q)\n" +
      "            wrote = True\n" +
      "            break\n" +
      "    if not wrote:\n" +
      "        raise SystemExit('STILL_OVER ' + name)\n" +
      "    src.unlink()\n"
    ], { stdio: 'inherit' });
  }

  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  console.log(fails ? fails + ' FAIL' : 'ALL PASS');
  await b.close();
  process.exit(fails ? 1 : 0);
})();

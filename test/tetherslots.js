// (Dominic 4 Dec, Art's Tether slots v1) the backpack's Tether slot row: unlock ladder, the five looks, the vault flow (picker -> confirm -> tethered -> panel),
// the locked card, one shared vault pool from anywhere, food 10 per slot, idle combat eating tethered meals, save + migration. Waits on game events (hd:tether, hd:tethereat).
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const boot = async () => { await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof Craft !== 'undefined' && typeof TetherSlots !== 'undefined' && typeof setTab === 'function', null, { timeout: 240000 }); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} }); };
  await p.goto(URL + '?t=' + Date.now(), { timeout: 120000 }); await boot();
  // a known start: Combat Lv 60, an empty vault food store, three meals in the vault, nothing tethered
  await p.evaluate(() => { S.combat.xp = Math.ceil(Combat.xpTo(60)); S.tetherSlots = null; TetherSlots.migrate(); const v = S.ledgeVault || (S.ledgeVault = {}); v.food = {};
    Craft.add('vault', 'food:common', 1240); Craft.add('vault', 'food:rare', 310); Craft.add('vault', 'food:super', 64); Craft.add('vault', 'ore:copper', 140); save(); });
  const evt = (name, fn) => p.evaluate(({ name, fn }) => new Promise((r) => { const t = setTimeout(() => r({ timeout: true }), 15000); window.addEventListener(name, (e) => { clearTimeout(t); r(e.detail); }, { once: true }); (0, eval)(fn); }), { name, fn });

  // A. stacking: food 10 per backpack slot; ores, coal and bars stay 500; bits 12
  const A = await p.evaluate(() => { const b0 = Object.assign({}, S.backpack), o0 = (S.bagOrder || []).slice(); for (const k of Object.keys(S.backpack)) delete S.backpack[k]; S.bagOrder = [];
    Craft.add('bag', 'food:common', 25); const slots = Craft.order('bag').filter((q) => q === 'food:common').length;
    const r = { per: [Craft.perSlot('food:common'), Craft.perSlot('food:super'), Craft.perSlot('ore:coal'), Craft.perSlot('ingot:iron'), Craft.perSlot('bit:bronze')], slots, item: Craft.ITEMS['food:rare'].name };
    S.backpack = b0; S.bagOrder = o0; Craft.order('bag'); return r; });
  ok(A.per.join() === '10,10,500,500,12' && A.slots === 3 && A.item === 'Rare meal', 'food stacks 10 per backpack slot (25 meals = 3 slots); ores, coal, bars 500; bits 12 ' + JSON.stringify(A));

  // B. unlock ladder Lv 1 / 50 / 100 / 150 / 200 and the slot looks at Lv 60
  const B = await p.evaluate(() => ({ lv: TetherSlots.level(), at: [1, 49, 50, 100, 199, 200].map((l) => TetherSlots.openCount(l)), looks: [0, 1, 2, 3, 4].map((i) => TetherSlots.stateOf(i)), cfg: TetherSlots.CFG.UNLOCK.join() }));
  ok(B.cfg === '1,50,100,150,200' && B.at.join() === '1,1,2,3,4,5', 'slots open at Combat Lv 1, 50, 100, 150, 200 ' + B.at.join());
  ok(B.lv === 60 && B.looks.join() === 'open,open,locked,locked,locked', 'at Combat Lv 60: two open, three locked ' + B.looks.join());

  // C. the Backpack: its own tray under the 4 x 5 rows, header with level + open count, Art's frames, footer; the 20-slot gauge is untouched
  const C = await p.evaluate(async () => { Craft.open('bag'); await new Promise((r) => requestAnimationFrame(r)); const m = document.getElementById('modalBody'), row = m.querySelector('.cxg-tether'), bag = m.querySelector('.cxg-bag');
    const sl = [...row.querySelectorAll('.cxs.tt')]; return { n: sl.length, inBag: bag.querySelectorAll('.cxs').length, after: !!(bag.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING), head: (m.querySelector('.tHead') || {}).textContent,
      frames: sl.map((q) => q.querySelector('.ttF').style.backgroundImage.replace(/.*\//, '').replace(/\.png.*/, '')).join(), lv: sl.map((q) => (q.querySelector('.lv') || {}).textContent || '').join(), gauge: (m.querySelector('.kGauge b') || {}).textContent, used: Craft.order('bag').filter(Boolean).length,
      foot: (m.querySelector('.kFoot') || {}).textContent }; });
  ok(C.n === 5 && C.inBag === 20 && C.after, 'Backpack: 5 Tether slots in their own row under the 20 normal slots');
  ok(C.head === 'Tether slotsCombat Lv 60 · 2 open', 'tray header "Tether slots" with "Combat Lv 60 · 2 open" (' + C.head + ')');
  ok(C.frames === 'frame_open_empty,frame_open_empty,frame_locked,frame_locked,frame_locked' && C.lv === ',,Lv 100,Lv 150,Lv 200', "Art's exported frames per look and the Lv badges " + C.frames);
  ok(C.gauge === C.used + ' / 20', 'the 4 x 5 gauge counts only the normal slots (' + C.gauge + ')');
  ok(C.foot === 'Ores, coal and bars stack to 500 per slot. Bits stack to 12. Food stacks to 10. Tether slots draw straight from the vault.', 'footer text');

  // D. tap the open slot 1 -> the picker (search, chips, rows with vault counts, footer); Food is preselected when the vault has food
  const D = await p.evaluate(async () => { document.querySelector('#modalBody .cxs.tt[data-i="0"]').click(); await new Promise((r) => requestAnimationFrame(r)); const L = document.getElementById('ttLayer');
    const rows = [...L.querySelectorAll('.trow')].map((r) => r.querySelector('.nm b').textContent + '|' + r.querySelector('.nm small').textContent + '|' + r.querySelector('.tot').textContent);
    const out = { view: TetherSlots.view(), title: L.querySelector('h3').textContent, chips: [...L.querySelectorAll('.tchip')].map((c) => c.textContent + (c.classList.contains('on') ? '*' : '')).join(), rows, foot: L.querySelector('.tfoot').textContent, search: !!L.querySelector('.tsearch input[placeholder="Search the vault"]') };
    const q = L.querySelector('[data-tt-q]'); q.value = 'rare'; q.dispatchEvent(new Event('input', { bubbles: true })); out.searched = [...L.querySelectorAll('.trow .nm b')].map((x) => x.textContent).join();
    q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); L.querySelector('.tchip[data-v="all"]').click(); out.all = L.querySelectorAll('.trow').length; L.querySelector('.tchip[data-v="food"]').click(); return out; });
  ok(D.view === 'pick' && D.title === 'Tether to Slot 1' && D.search && D.chips === 'All,Food*,Ore,Bars,Tools,Other', 'tap an open slot: "Tether to Slot 1" picker, search field, chips with Food on ' + D.chips);
  ok(D.rows.join(';') === 'Common meal|Cooked · Common|×1,240in vault;Rare meal|Cooked · Rare|×310in vault;Super meal|Cooked · Super|×64in vault' && D.foot === 'Food · 3 items. The slot draws from this total.', 'food rows with icon, name, subtitle, "in vault" totals; footer ' + D.foot);
  ok(D.searched === 'Rare meal' && D.all >= 4, 'search filters the list; All shows every vault item (' + D.all + ')');

  // E. pick Common meal -> confirm card -> Tether: the slot glows with the vault total, a toast says so (waits on hd:tether)
  const E1 = await p.evaluate(async () => { document.querySelector('#ttLayer .trow[data-id="food:common"]').click(); await new Promise((r) => requestAnimationFrame(r)); const L = document.getElementById('ttLayer');
    return { view: TetherSlots.view(), h: L.querySelector('.tcard h3').textContent, p: L.querySelector('.tcard p').textContent, facts: [...L.querySelectorAll('.facts div')].map((d) => d.textContent).join('|'), btns: [...L.querySelectorAll('.tbtns .kBtn')].map((x) => x.textContent).join(), prev: L.querySelector('.pair .cxs.tt').dataset.look }; });
  ok(E1.view === 'conf' && E1.h === 'Tether Common meal to Slot 1?' && E1.p === 'Slot 1 draws straight from the Ledge Vault. One shared pool: nothing moves into your backpack.' && E1.btns === 'Back,Tether' && E1.prev === 'tethered', 'confirm card: title, copy, Back / Tether, item -> slot preview');
  ok(E1.facts === '×1,240in vault|~6 daysidle combat · est.', 'confirm stats: "in vault" and "idle combat · est." (' + E1.facts + ')');
  const E2 = await evt('hd:tether', "document.querySelector('#ttLayer [data-tt=ok]').click(); window.__ttToast = (document.querySelector('.ttoast') || {}).textContent"); // (the toast text is read in the same task: a loaded box can take longer than its 2.6 s life)
  const E3 = await p.evaluate(async () => { await new Promise((r) => requestAnimationFrame(r)); const s = document.querySelector('#modalBody .cxs.tt[data-i="0"]');
    return { look: s.dataset.look, badge: (s.querySelector('.cxct') || {}).textContent, frame: s.querySelector('.ttF').style.backgroundImage.includes('frame_tethered'), icon: !!s.querySelector('.cxsv'), toast: window.__ttToast, view: TetherSlots.view(), bag: Craft.get('bag', 'food:common'), saved: JSON.parse(localStorage.getItem(CONFIG.saveKey)).tetherSlots.slots[0] }; });
  ok(E2.action === 'tether' && E2.slot === 0 && E2.id === 'food:common' && E3.saved === 'food:common', 'hd:tether fired and the save holds the tether');
  ok(E3.look === 'tethered' && E3.badge === '×1,240' && E3.frame && E3.icon && E3.view === null && E3.bag === 0, 'slot 1 tethered: bright frame, icon, teal badge ×1,240; nothing moved into the backpack');
  ok(E3.toast === 'Slot 1 tethered · Common meal', 'toast "Slot 1 tethered · Common meal"');

  // F. one shared pool from anywhere: spending a tethered item reaches the vault away from it; a plain withdraw still needs the vault; untethered items stay backpack-only
  const F = await p.evaluate(() => { closeModalQuiet(); const at = Craft.atVault(), sp = Craft.spare('food:common'), took = Craft.take('food:common', 2), left = Craft.get('vault', 'food:common');
    const mv = Craft.move('vault', 'bag', 'food:common', 1), rareSpare = Craft.spare('food:rare'), rareTake = Craft.take('food:rare', 1); Craft.add('vault', 'food:common', 2); return { at, sp, took, left, mv, rareSpare, rareTake, after: Craft.get('vault', 'food:common') }; });
  ok(!F.at && F.sp === 1240 && F.took && F.left === 1238 && F.mv === 0 && F.rareSpare === 0 && !F.rareTake && F.after === 1240, 'away from the vault: a tethered item is spent straight from the vault; withdraw still blocked; untethered items not reachable ' + JSON.stringify(F));

  // G. running low (< 100, amber) and vault empty (×0, ember, tether kept)
  const G = await p.evaluate(() => { const r = []; Craft.moleDraw(() => Craft.add('vault', 'food:common', -(1240 - 64))); Craft.open('bag'); let s = document.querySelector('#modalBody .cxs.tt[data-i="0"]'); r.push([TetherSlots.stateOf(0), s.querySelector('.cxct').textContent, s.querySelector('.ttF').style.backgroundImage.includes('frame_low')]);
    Craft.moleDraw(() => Craft.add('vault', 'food:common', -64)); Craft.refresh(); s = document.querySelector('#modalBody .cxs.tt[data-i="0"]'); r.push([TetherSlots.stateOf(0), s.querySelector('.cxct').textContent, s.querySelector('.ttF').style.backgroundImage.includes('frame_vault_empty'), TetherSlots.idOf(0), getComputedStyle(s.querySelector('.cxsv')).filter.includes('grayscale')]);
    Craft.add('vault', 'food:common', 1240); Craft.refresh(); r.push([TetherSlots.stateOf(0)]); return { r, low: TetherSlots.CFG.LOW_BELOW }; });
  ok(G.low === 100 && G.r[0].join() === 'low,×64,true', 'under 100 in the vault: amber "Running low" ' + G.r[0].join());
  ok(G.r[1].join() === 'empty,×0,true,food:common,true' && G.r[2][0] === 'tethered', 'vault empty: ember ×0, greyed icon, the tether stays set and refills ' + G.r[1].join());

  // H. tap the tethered slot -> its panel; Change item reopens the picker; Untether keeps the vault (waits on hd:tether)
  const H = await p.evaluate(async () => { document.querySelector('#modalBody .cxs.tt[data-i="0"]').click(); await new Promise((r) => requestAnimationFrame(r)); const L = document.getElementById('ttLayer');
    const out = { view: TetherSlots.view(), h: L.querySelector('h3').textContent, sub: L.querySelector('.tsh-h small').textContent, facts: [...L.querySelectorAll('.facts div')].map((d) => d.textContent).join('|'), btns: [...L.querySelectorAll('.tbtns .kBtn')].map((x) => x.textContent).join(), foot: L.querySelector('.tfoot').textContent };
    L.querySelector('[data-tt=change]').click(); out.change = TetherSlots.view() + ':' + L.querySelector('h3').textContent; L.querySelector('.kX').click(); out.closed = TetherSlots.view(); document.querySelector('#modalBody .cxs.tt[data-i="0"]').click(); return out; });
  ok(H.view === 'menu' && H.h === 'Slot 1 · Common meal' && H.sub === '×1,240 in vault · shared pool' && H.facts === '~6 daysof idle combat · est.|Low at <100slot turns amber' && H.btns === 'Change item,Untether' && H.foot === 'Untether keeps everything in the vault.', 'tethered panel: title, shared-pool line, estimate, low rule, buttons, footer');
  ok(H.change === 'pick:Tether to Slot 1' && H.closed === null, 'Change item reopens the picker');
  const H2 = await evt('hd:tether', "document.querySelector('#ttLayer [data-tt=untether]').click()");
  const H3 = await p.evaluate(() => ({ look: TetherSlots.stateOf(0), v: Craft.get('vault', 'food:common') }));
  ok(H2.action === 'untether' && H3.look === 'open' && H3.v === 1240, 'Untether: the slot is open again and the vault keeps all 1,240');

  // I. tap a locked slot -> "Slot 3 · Locked" with the level, progress and ladder
  const I = await p.evaluate(async () => { document.querySelector('#modalBody .cxs.tt[data-i="2"]').click(); await new Promise((r) => requestAnimationFrame(r)); const L = document.getElementById('ttLayer');
    const out = { view: TetherSlots.view(), h: L.querySelector('h3').textContent, p: L.querySelector('.tcard p').textContent, bar: L.querySelector('.tbarL').textContent, w: L.querySelector('.tbar i').style.width, lad: [...L.querySelectorAll('.ladder span')].map((s) => s.textContent + (s.classList.contains('on') ? '+' : '')).join(','), plate: L.querySelector('.bigplate').style.backgroundImage.includes('lock_plate'), btn: L.querySelector('.tbtns .kBtn').textContent };
    L.querySelector('.tbtns .kBtn').click(); out.closed = TetherSlots.view(); return out; });
  ok(I.view === 'lock' && I.h === 'Slot 3 · Locked' && I.p === 'Reach Combat Lv 100 to open this Tether slot.' && I.bar === 'Combat Lv 60 / 100' && parseFloat(I.w) === 60 && I.plate && I.btn === 'OK' && I.closed === null, 'locked card: title, level, progress bar 60 / 100, lock plate, OK ' + JSON.stringify(I));
  ok(I.lad === 'Lv 1open+,Lv 50open+,Lv 100◀ this,Lv 150,Lv 200', 'ladder with open and "◀ this" markers ' + I.lad);

  // J. any item can be tethered; a locked slot cannot; the Backpack ⇄ Vault screen has the same row
  const J = await p.evaluate(async () => { const a = TetherSlots.tether(1, 'ore:copper'), lockd = TetherSlots.tether(2, 'food:rare'); Craft.open('xfer', () => true); await new Promise((r) => requestAnimationFrame(r)); const m = document.getElementById('modalBody');
    const out = { a, lockd, xRow: m.querySelectorAll('.cxg-tether .cxs.tt').length, xHead: (m.querySelector('.tHead small') || {}).textContent, s2: m.querySelector('.cxs.tt[data-i="1"]').dataset.look, est: TetherSlots.estimate('ore:copper') };
    TetherSlots.untether(1); closeModalQuiet(); return out; });
  ok(J.a && !J.lockd && J.s2 === 'tethered' && J.est === null, 'any item can be tethered (Copper ore, no food estimate); a locked slot refuses');
  ok(J.xRow === 5 && J.xHead === 'draws from the vault', 'the Backpack ⇄ Ledge Vault screen shows the same Tether row');

  // K. idle combat eats through tethered cooked meals, straight from the vault (waits on hd:tethereat); above the eat line it does not
  const K = await p.evaluate(() => new Promise((res) => { TetherSlots.tether(0, 'food:rare'); FishFood.resetEat(); const cooked0 = JSON.stringify(FishFood.cooked()), v0 = Craft.get('vault', 'food:rare');
    const F = Combat.newFight(Combat.playerStats()); F.hp = Math.round(F.max * 0.3); const hp0 = F.hp; const t = setTimeout(() => res({ timeout: true }), 15000);
    window.addEventListener('hd:tethereat', (e) => { clearTimeout(t); const d = e.detail; FishFood.resetEat(); const F2 = Combat.newFight(Combat.playerStats()); F2.hp = Math.round(F2.max * 0.9);
      res({ ok: d.ok, slot: d.slot, id: d.id, healed: d.healed > 0, hpUp: F.hp > hp0, v: Craft.get('vault', 'food:rare'), v0, cooked: JSON.stringify(FishFood.cooked()) === cooked0, high: TetherSlots.combatEat(F2), wired: /TetherSlots\.combatEat/.test(IdleCombat.tick.toString()) }); }, { once: true });
    TetherSlots.combatEat(F); }));
  ok(K.ok && K.slot === 0 && K.id === 'food:rare' && K.healed && K.hpUp && K.v === K.v0 - 1 && K.cooked, 'idle combat eats one tethered Rare meal from the vault (heal applied, vault -1, the cooked pouch untouched) ' + JSON.stringify(K));
  ok(K.high === null && K.wired, 'no meal above the eat line; IdleCombat.tick calls TetherSlots.combatEat');

  // L. save + reload keeps the tethers; migration cleans a bad save
  await p.evaluate(() => { TetherSlots.untether(0); TetherSlots.tether(0, 'food:common'); TetherSlots.tether(1, 'ore:copper'); save(); });
  await p.reload(); await boot();
  const L = await p.evaluate(() => { const after = TetherSlots.slots(); const bad = { tetherSlots: { slots: ['nope', 'ore:coal', 'ore:coal', 'note:ore:coal'] } }; TetherSlots.migrate(bad); const none = {}; TetherSlots.migrate(none);
    return { after, bad: bad.tetherSlots, none: none.tetherSlots }; });
  ok(L.after.join() === 'food:common,ore:copper,,,', 'tethers persist across reload ' + L.after.join());
  ok(L.bad.v === 1 && L.bad.slots.join() === ',ore:coal,,,' && L.none.slots.length === 5 && L.none.slots.every((q) => q === null), 'migration: unknown ids, duplicates and notes are cleared; a save without tethers gets 5 empty slots');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  } catch (e) { console.log('FAIL exception ' + (e && e.stack || e)); fails++; }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})();

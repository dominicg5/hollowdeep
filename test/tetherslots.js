// (Dominic 4 Dec, Art's Tether slots v1) the backpack's Tether slot row: unlock ladder, the five looks, the vault flow (picker -> confirm -> tethered -> panel),
// the locked card, one shared vault pool from anywhere, food 10 per slot, idle combat eating tethered meals, save + migration. Choosing / changing / untethering a slot only at the Ledge Vault (Craft.atVault()); draws still work from anywhere. Waits on game events (hd:tether, hd:tethereat).
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const boot = async () => { await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof Craft !== 'undefined' && typeof TetherSlots !== 'undefined' && typeof setTab === 'function', null, { timeout: 240000 }); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} window.vaultAct = (fn) => { const stay = !!(Craft.atVault && Craft.atVault()); if (!stay) Craft.open('xfer', () => true); try { return fn(); } finally { if (!stay) { try { closeModalQuiet(); } catch (e) {} } } }; }); };
  await p.goto(URL + '?t=' + Date.now(), { timeout: 120000 }); await boot();
  // a known start: Combat Lv 60, an empty vault food store, three meals in the vault, nothing tethered
  await p.evaluate(() => { S.combat.xp = Math.ceil(Combat.xpTo(60)); S.tetherSlots = null; TetherSlots.migrate(); const v = S.ledgeVault || (S.ledgeVault = {}); v.food = {};
    Craft.add('vault', 'food:lv1_common', 1240); Craft.add('vault', 'food:lv10_rare', 310); Craft.add('vault', 'food:lv15_super', 64); Craft.add('vault', 'ore:copper', 140); save(); });
  const evt = (name, fn) => p.evaluate(({ name, fn }) => new Promise((r) => { const t = setTimeout(() => r({ timeout: true }), 15000); window.addEventListener(name, (e) => { clearTimeout(t); r(e.detail); }, { once: true }); (0, eval)(fn); }), { name, fn });

  // A. stacking: food 10 per backpack slot; ores, coal and bars stay 500; bits 12
  const A = await p.evaluate(() => { const b0 = Object.assign({}, S.backpack), o0 = (S.bagOrder || []).slice(); for (const k of Object.keys(S.backpack)) delete S.backpack[k]; S.bagOrder = [];
    Craft.add('bag', 'food:lv1_common', 25); const slots = Craft.order('bag').filter((q) => q === 'food:lv1_common').length;
    const r = { per: [Craft.perSlot('food:lv1_common'), Craft.perSlot('food:lv15_super'), Craft.perSlot('ore:coal'), Craft.perSlot('ingot:iron'), Craft.perSlot('bit:bronze')], slots, item: Craft.ITEMS['food:lv10_rare'].name };
    S.backpack = b0; S.bagOrder = o0; Craft.order('bag'); return r; });
  ok(A.per.join() === '10,10,500,500,12' && A.slots === 3 && A.item === 'Tin Cut', 'food stacks 10 per backpack slot (25 meals = 3 slots); ores, coal, bars 500; bits 12 ' + JSON.stringify(A));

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

  // D. at the Ledge Vault, tap the open slot 1 -> the picker (search, chips, rows with vault counts, footer); Food is preselected when the vault has food
  const D = await p.evaluate(async () => { Craft.open('xfer', () => true); await new Promise((r) => requestAnimationFrame(r)); document.querySelector('#modalBody .cxs.tt[data-i="0"]').click(); await new Promise((r) => requestAnimationFrame(r)); const L = document.getElementById('ttLayer');
    const rows = [...L.querySelectorAll('.trow')].map((r) => r.querySelector('.nm b').textContent + '|' + r.querySelector('.nm small').textContent + '|' + r.querySelector('.tot').textContent);
    const out = { view: TetherSlots.view(), title: L.querySelector('h3').textContent, chips: [...L.querySelectorAll('.tchip')].map((c) => c.textContent + (c.classList.contains('on') ? '*' : '')).join(), rows, foot: L.querySelector('.tfoot').textContent, search: !!L.querySelector('.tsearch input[placeholder="Search the vault"]') };
    const q = L.querySelector('[data-tt-q]'); q.value = 'rare'; q.dispatchEvent(new Event('input', { bubbles: true })); out.searched = [...L.querySelectorAll('.trow .nm b')].map((x) => x.textContent).join();
    q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); L.querySelector('.tchip[data-v="all"]').click(); out.all = L.querySelectorAll('.trow').length; L.querySelector('.tchip[data-v="food"]').click(); return out; });
  ok(D.view === 'pick' && D.title === 'Tether to Slot 1' && D.search && D.chips === 'All,Food*,Ore,Bars,Tools,Other', 'tap an open slot: "Tether to Slot 1" picker, search field, chips with Food on ' + D.chips);
  ok(D.rows.join(';') === 'Dock Fry|Cooked · Common|×1,240in vault;Tin Cut|Cooked · Rare|×310in vault;Copper Cut|Cooked · Super|×64in vault' && D.foot === 'Food · 3 items. The slot draws from this total.', 'food rows with icon, name, subtitle, "in vault" totals; footer ' + D.foot);
  ok(D.searched === 'Tin Cut' && D.all >= 4, 'search filters the list; All shows every vault item (' + D.all + ')');

  // E. pick Common meal -> confirm card -> Tether: the slot glows with the vault total, a toast says so (waits on hd:tether)
  const E1 = await p.evaluate(async () => { document.querySelector('#ttLayer .trow[data-id="food:lv1_common"]').click(); await new Promise((r) => requestAnimationFrame(r)); const L = document.getElementById('ttLayer');
    return { view: TetherSlots.view(), h: L.querySelector('.tcard h3').textContent, p: L.querySelector('.tcard p').textContent, facts: [...L.querySelectorAll('.facts div')].map((d) => d.textContent).join('|'), btns: [...L.querySelectorAll('.tbtns .kBtn')].map((x) => x.textContent).join(), prev: L.querySelector('.pair .cxs.tt').dataset.look }; });
  ok(E1.view === 'conf' && E1.h === 'Tether Dock Fry to Slot 1?' && E1.p === 'Slot 1 draws straight from the Ledge Vault. One shared pool: nothing moves into your backpack.' && E1.btns === 'Back,Tether' && E1.prev === 'tethered', 'confirm card: title, copy, Back / Tether, item -> slot preview');
  ok(E1.facts === '×1,240in vault', 'confirm stats: "in vault" only; the unknown "idle combat · est." stat is hidden (' + E1.facts + ')');
  const E2 = await evt('hd:tether', "document.querySelector('#ttLayer [data-tt=ok]').click(); window.__ttToast = (document.querySelector('.ttoast') || {}).textContent"); // (the toast text is read in the same task: a loaded box can take longer than its 2.6 s life)
  const E3 = await p.evaluate(async () => { await new Promise((r) => requestAnimationFrame(r)); const s = document.querySelector('#modalBody .cxs.tt[data-i="0"]');
    return { look: s.dataset.look, badge: (s.querySelector('.cxct') || {}).textContent, frame: s.querySelector('.ttF').style.backgroundImage.includes('frame_tethered'), icon: !!s.querySelector('.cxsv'), toast: window.__ttToast, view: TetherSlots.view(), bag: Craft.get('bag', 'food:lv1_common'), saved: JSON.parse(localStorage.getItem(CONFIG.saveKey)).tetherSlots.slots[0] }; });
  ok(E2.action === 'tether' && E2.slot === 0 && E2.id === 'food:lv1_common' && E3.saved === 'food:lv1_common', 'hd:tether fired and the save holds the tether');
  ok(E3.look === 'tethered' && E3.badge === '×1,240' && E3.frame && E3.icon && E3.view === null && E3.bag === 0, 'slot 1 tethered: bright frame, icon, teal badge ×1,240; nothing moved into the backpack');
  ok(E3.toast === 'Slot 1 tethered · Dock Fry', 'toast "Slot 1 tethered · Dock Fry"');

  // F. one shared pool from anywhere: spending a tethered item reaches the vault away from it; a plain withdraw still needs the vault; untethered items stay backpack-only
  const F = await p.evaluate(() => { closeModalQuiet(); const at = Craft.atVault(), sp = Craft.spare('food:lv1_common'), took = Craft.take('food:lv1_common', 2), left = Craft.get('vault', 'food:lv1_common');
    const mv = Craft.move('vault', 'bag', 'food:lv1_common', 1), rareSpare = Craft.spare('food:lv10_rare'), rareTake = Craft.take('food:lv10_rare', 1); Craft.add('vault', 'food:lv1_common', 2); return { at, sp, took, left, mv, rareSpare, rareTake, after: Craft.get('vault', 'food:lv1_common') }; });
  ok(!F.at && F.sp === 1240 && F.took && F.left === 1238 && F.mv === 0 && F.rareSpare === 0 && !F.rareTake && F.after === 1240, 'away from the vault: a tethered item is spent straight from the vault; withdraw still blocked; untethered items not reachable ' + JSON.stringify(F));

  // G. running low (< 100, amber) and vault empty (×0, ember, tether kept)
  const G = await p.evaluate(() => { const r = []; Craft.moleDraw(() => Craft.add('vault', 'food:lv1_common', -(1240 - 64))); Craft.open('bag'); let s = document.querySelector('#modalBody .cxs.tt[data-i="0"]'); r.push([TetherSlots.stateOf(0), s.querySelector('.cxct').textContent, s.querySelector('.ttF').style.backgroundImage.includes('frame_low')]);
    Craft.moleDraw(() => Craft.add('vault', 'food:lv1_common', -64)); Craft.refresh(); s = document.querySelector('#modalBody .cxs.tt[data-i="0"]'); r.push([TetherSlots.stateOf(0), s.querySelector('.cxct').textContent, s.querySelector('.ttF').style.backgroundImage.includes('frame_vault_empty'), TetherSlots.idOf(0), getComputedStyle(s.querySelector('.cxsv')).filter.includes('grayscale')]);
    Craft.add('vault', 'food:lv1_common', 1240); Craft.refresh(); r.push([TetherSlots.stateOf(0)]); return { r, low: TetherSlots.CFG.LOW_BELOW }; });
  ok(G.low === 100 && G.r[0].join() === 'low,×64,true', 'under 100 in the vault: amber "Running low" ' + G.r[0].join());
  ok(G.r[1].join() === 'empty,×0,true,food:lv1_common,true' && G.r[2][0] === 'tethered', 'vault empty: ember ×0, greyed icon, the tether stays set and refills ' + G.r[1].join());

  // H. at the vault, tap the tethered slot -> its panel; Change item reopens the picker; Untether keeps the vault (waits on hd:tether)
  const H = await p.evaluate(async () => { Craft.open('xfer', () => true); await new Promise((r) => requestAnimationFrame(r)); document.querySelector('#modalBody .cxs.tt[data-i="0"]').click(); await new Promise((r) => requestAnimationFrame(r)); const L = document.getElementById('ttLayer');
    const out = { view: TetherSlots.view(), h: L.querySelector('h3').textContent, sub: L.querySelector('.tsh-h small').textContent, facts: [...L.querySelectorAll('.facts div')].map((d) => d.textContent).join('|'), btns: [...L.querySelectorAll('.tbtns .kBtn')].map((x) => x.textContent).join(), foot: L.querySelector('.tfoot').textContent };
    L.querySelector('[data-tt=change]').click(); out.change = TetherSlots.view() + ':' + L.querySelector('h3').textContent; L.querySelector('.kX').click(); out.closed = TetherSlots.view(); document.querySelector('#modalBody .cxs.tt[data-i="0"]').click(); return out; });
  ok(H.view === 'menu' && H.h === 'Slot 1 · Dock Fry' && H.sub === '×1,240 in vault · shared pool' && H.facts === 'Low at <100slot turns amber' && H.btns === 'Change item,Untether' && H.foot === 'Untether keeps everything in the vault.', 'tethered panel: title, shared-pool line, low rule (no invented estimate), buttons, footer ' + H.facts);
  ok(H.change === 'pick:Tether to Slot 1' && H.closed === null, 'Change item reopens the picker');
  const H2 = await evt('hd:tether', "document.querySelector('#ttLayer [data-tt=untether]').click()");
  const H3 = await p.evaluate(() => ({ look: TetherSlots.stateOf(0), v: Craft.get('vault', 'food:lv1_common') }));
  ok(H2.action === 'untether' && H3.look === 'open' && H3.v === 1240, 'Untether: the slot is open again and the vault keeps all 1,240');

  // I. tap a locked slot -> "Slot 3 · Locked" with the level, progress and ladder
  const I = await p.evaluate(async () => { document.querySelector('#modalBody .cxs.tt[data-i="2"]').click(); await new Promise((r) => requestAnimationFrame(r)); const L = document.getElementById('ttLayer');
    const out = { view: TetherSlots.view(), h: L.querySelector('h3').textContent, p: L.querySelector('.tcard p').textContent, bar: L.querySelector('.tbarL').textContent, w: L.querySelector('.tbar i').style.width, lad: [...L.querySelectorAll('.ladder span')].map((s) => s.textContent + (s.classList.contains('on') ? '+' : '')).join(','), plate: L.querySelector('.bigplate').style.backgroundImage.includes('lock_plate'), btn: L.querySelector('.tbtns .kBtn').textContent };
    L.querySelector('.tbtns .kBtn').click(); out.closed = TetherSlots.view(); return out; });
  ok(I.view === 'lock' && I.h === 'Slot 3 · Locked' && I.p === 'Reach Combat Lv 100 to open this Tether slot.' && I.bar === 'Combat Lv 60 / 100' && parseFloat(I.w) === 60 && I.plate && I.btn === 'OK' && I.closed === null, 'locked card: title, level, progress bar 60 / 100, lock plate, OK ' + JSON.stringify(I));
  ok(I.lad === 'Lv 1open+,Lv 50open+,Lv 100◀ this,Lv 150,Lv 200', 'ladder with open and "◀ this" markers ' + I.lad);

  // V. choosing, changing or untethering a slot is only allowed at the Ledge Vault; viewing and drawing still work from anywhere
  const V = await p.evaluate(async () => {
    const wait = () => new Promise((r) => requestAnimationFrame(r));
    const toast = () => (document.querySelector('.ttoast') || {}).textContent || null;
    try { closeModalQuiet(); } catch (e) {}
    TetherSlots.close();
    const awayOpen = { at: !!Craft.atVault(), tap: TetherSlots.tap(0), view: TetherSlots.view(), toast: toast(), api: TetherSlots.tether(0, 'food:lv1_common'), id: TetherSlots.idOf(0) };
    Craft.open('xfer', () => true); await wait();
    const atTap = { at: !!Craft.atVault(), tap: TetherSlots.tap(0), view: TetherSlots.view() };
    const picked = TetherSlots.pick('food:lv1_common'), conf = TetherSlots.view();
    const tied = TetherSlots.tether(0, 'food:lv1_common'); TetherSlots.close(); closeModalQuiet();
    const awayDraw = { at: !!Craft.atVault(), took: Craft.take('food:lv1_common', 2), left: Craft.get('vault', 'food:lv1_common') };
    Craft.add('vault', 'food:lv1_common', 2);
    TetherSlots.tap(0); await wait();
    const awayMenu = { view: TetherSlots.view(), id: TetherSlots.idOf(0) };
    document.querySelector('#ttLayer [data-tt=change]').click(); await wait();
    const awayChange = { view: TetherSlots.view(), toast: toast() };
    document.querySelector('#ttLayer [data-tt=untether]').click(); await wait();
    const awayUnt = { view: TetherSlots.view(), toast: toast(), id: TetherSlots.idOf(0), api: TetherSlots.untether(0) };
    const awayPick = TetherSlots.pick('food:lv10_rare');
    Craft.open('xfer', () => true); await wait();
    document.querySelector('#ttLayer [data-tt=untether]').click(); await wait();
    const atUnt = { at: !!Craft.atVault(), id: TetherSlots.idOf(0), view: TetherSlots.view() };
    try { closeModalQuiet(); } catch (e) {}
    TetherSlots.close();
    return { awayOpen, atTap, picked, conf, tied, awayDraw, awayMenu, awayChange, awayUnt, awayPick, atUnt, need: TETHER_CFG.TEXT.needVault };
  });
  ok(!V.awayOpen.at && V.awayOpen.tap === false && V.awayOpen.view == null && V.awayOpen.toast === V.need && V.awayOpen.api === false && V.awayOpen.id == null, 'away from the vault: tap an open slot toasts, the picker stays closed, and tether() is refused ' + JSON.stringify(V.awayOpen));
  ok(V.atTap.at && V.atTap.tap === 'open' && V.atTap.view === 'pick' && V.picked && V.conf === 'conf' && V.tied, 'at the vault: tap opens the picker, pick() and tether() work');
  ok(!V.awayDraw.at && V.awayDraw.took && V.awayDraw.left === 1238, 'a tethered draw still works away from the vault ' + JSON.stringify(V.awayDraw));
  ok(V.awayMenu.view === 'menu' && V.awayMenu.id === 'food:lv1_common' && V.awayChange.view === 'menu' && V.awayChange.toast === V.need && V.awayUnt.id === 'food:lv1_common' && V.awayUnt.api === false && V.awayPick === false, 'away from the vault: the tethered panel still opens, but Change, Untether and pick() toast and do not change the slot');
  ok(V.atUnt.at && V.atUnt.id == null, 'at the vault, Untether clears the slot');

  // J. any item can be tethered; a locked slot cannot; the Backpack ⇄ Vault screen has the same row
  const J = await p.evaluate(async () => { Craft.open('xfer', () => true); const a = TetherSlots.tether(1, 'ore:copper'), lockd = TetherSlots.tether(2, 'food:lv10_rare'); await new Promise((r) => requestAnimationFrame(r)); const m = document.getElementById('modalBody');
    const out = { a, lockd, xRow: m.querySelectorAll('.cxg-tether .cxs.tt').length, xHead: (m.querySelector('.tHead small') || {}).textContent, s2: m.querySelector('.cxs.tt[data-i="1"]').dataset.look, est: TetherSlots.estimate('ore:copper') };
    TetherSlots.untether(1); closeModalQuiet(); return out; });
  ok(J.a && !J.lockd && J.s2 === 'tethered' && J.est === null, 'any item can be tethered (Copper ore, no food estimate); a locked slot refuses');
  ok(J.xRow === 5 && J.xHead === 'draws from the vault', 'the Backpack ⇄ Ledge Vault screen shows the same Tether row');

  // K. idle combat eats through tethered cooked meals, straight from the vault (waits on hd:tethereat); above the eat line it does not
  const K = await p.evaluate(() => new Promise((res) => { vaultAct(() => TetherSlots.tether(0, 'food:lv10_rare')); FishFood.resetEat(); const cooked0 = JSON.stringify(FishFood.cooked()), v0 = Craft.get('vault', 'food:lv10_rare');
    const F = Combat.newFight(Combat.playerStats()); F.hp = Math.round(F.max * 0.3); const hp0 = F.hp; const t = setTimeout(() => res({ timeout: true }), 15000);
    window.addEventListener('hd:tethereat', (e) => { clearTimeout(t); const d = e.detail; FishFood.resetEat(); const F2 = Combat.newFight(Combat.playerStats()); F2.hp = Math.round(F2.max * 0.9);
      res({ ok: d.ok, slot: d.slot, id: d.id, healed: d.healed > 0, hpUp: F.hp > hp0, v: Craft.get('vault', 'food:lv10_rare'), v0, cooked: JSON.stringify(FishFood.cooked()) === cooked0, high: TetherSlots.combatEat(F2), wired: /TetherSlots\.combatEat/.test(IdleCombat.tick.toString()) }); }, { once: true });
    TetherSlots.combatEat(F); }));
  ok(K.ok && K.slot === 0 && K.id === 'food:lv10_rare' && K.healed && K.hpUp && K.v === K.v0 - 1 && K.cooked, 'idle combat eats one tethered Rare meal from the vault (heal applied, vault -1, the cooked pouch untouched) ' + JSON.stringify(K));
  ok(K.high === null && K.wired, 'no meal above the eat line; IdleCombat.tick calls TetherSlots.combatEat');

  // M. 'send': every gain of a tethered item goes to the vault, from anywhere, even with a full backpack (mining, combat loot, smithing output); untethering stops it
  const M = await p.evaluate(() => { closeModalQuiet(); const b0 = JSON.stringify(S.backpack), o0 = JSON.stringify(S.bagOrder); for (const k of Object.keys(S.backpack)) delete S.backpack[k]; S.bagOrder = [];
    Craft.add('bag', 'tool:pick_bronze', 17); Craft.add('bag', 'coin:gold', 5); Craft.add('bag', 'ore:tin', 30); Craft.add('bag', 'ore:copper', 10); const full = Craft.order('bag').filter(Boolean).length; // 20 / 20
    vaultAct(() => { for (let i = 0; i < 5; i++) TetherSlots.untether(i); S.combat.xp = Math.ceil(Combat.xpTo(100)); TetherSlots.tether(0, 'ore:copper'); TetherSlots.tether(1, 'coin:gold'); TetherSlots.tether(2, 'ingot:bronze'); });
    const v = (id) => Craft.get('vault', id), g = (id) => Craft.get('bag', id), r = { full };
    // mining: a strike of 3 copper ore with the backpack full
    const c0 = v('ore:copper'), cb0 = g('ore:copper'); Explore.ORE.mining = { type: 'copper' }; r.mine = [Explore.mineGive('copper', 3), v('ore:copper') - c0, g('ore:copper') - cb0]; Explore.ORE.mining = null;
    // combat loot: a Lv 5 kill's coins
    const k0 = v('coin:gold'), gold0 = Gold.getGold(); const kl = CoinDrops.kill('tethertest', { level: 5 }, 0, 0); r.loot = [kl.bag, v('coin:gold') - k0, g('coin:gold'), kl.n, Gold.getGold() - gold0];
    // spending pulls the vault's coins too, from anywhere
    const sp0 = Gold.getGold(); r.spend = [Gold.spendGold(8), sp0 - Gold.getGold(), g('coin:gold')];
    // smithing: one Bronze bar from the backpack's copper + tin (the furnace's own recipe)
    const rec = Craft.SMELT.find((q) => q.out === 'ingot:bronze'); const b0v = v('ingot:bronze'); const made = Craft.make(rec, 1); r.smith = [made, v('ingot:bronze') - b0v, g('ingot:bronze'), JSON.stringify(rec.in)];
    // untether: gains go back to the backpack rule (full -> refused), and nothing moves
    vaultAct(() => TetherSlots.untether(0)); const c1 = v('ore:copper'), cb = g('ore:copper'); Explore.ORE.mining = { type: 'copper' }; r.after = [Explore.mineGive('copper', 2), v('ore:copper') - c1, g('ore:copper') - cb]; Explore.ORE.mining = null;
    // a withdraw of a tethered item stays in the vault (nothing moves into the backpack)
    r.wd = Craft.move('vault', 'bag', 'coin:gold', 1);
    vaultAct(() => { for (let i = 0; i < 5; i++) TetherSlots.untether(i); }); S.backpack = JSON.parse(b0); S.bagOrder = JSON.parse(o0); Craft.order('bag'); S.combat.xp = Math.ceil(Combat.xpTo(60)); return r; });
  console.log(JSON.stringify(M));
  ok(M.full === 20 && M.mine[0] === 3 && M.mine[1] === 3 && M.mine[2] === 0, 'mining a tethered ore with a full backpack: all 3 go to the vault total, none to the backpack');
  ok(M.loot[0] === true && M.loot[1] === M.loot[3] && M.loot[3] > 0 && M.loot[2] === 5 && M.loot[4] === M.loot[3], 'combat loot: a kill\'s coins go to the vault when coins are tethered (backpack coins unchanged)');
  ok(M.spend[0] === true && M.spend[1] === 8 && M.spend[2] === 0, 'spending tethered coins uses the backpack first, then the vault, from anywhere');
  ok(M.smith[0] === 1 && M.smith[1] === 1 && M.smith[2] === 0, 'smithing output: the Bronze bar lands in the vault with a full backpack ' + M.smith[3]);
  ok(M.after[0] === 2 && M.after[1] === 0 && M.after[2] === 2, 'untethered: copper gains go to the backpack again (its copper stack) and the vault total stays put');
  ok(M.wd === 0, 'withdrawing a tethered item keeps it in the vault');

  // N. time away eats tethered meals too (deterministic, same rule and caps), with a chip on the While you were away card
  const NN = await p.evaluate(() => { S.combat.xp = Math.ceil(Combat.xpTo(60)); vaultAct(() => { for (let i = 0; i < 5; i++) TetherSlots.untether(i); TetherSlots.tether(0, 'food:lv10_rare'); TetherSlots.tether(1, 'food:lv1_common'); });
    const P = Combat.playerStats(), max = P.hp; const bt = (kills, Dk, tF) => ({ away: true, kills, rate: { ok: true, Dk, tF } });
    const v0 = Craft.get('vault', 'food:lv10_rare'), c0 = Craft.get('vault', 'food:lv1_common'); IdleCombatSettings.set({ waitHp: true, restTo: 0.8 });
    const none = TetherSlots.awayEat(bt(50, 0.2 * max, 6)); // 0.8 - 0.2 = 0.6: above the line
    const live = TetherSlots.awayEat({ away: false, kills: 50, rate: { ok: true, Dk: 0.5 * max, tF: 6 } }); // a live timer batch: the visible fight eats instead
    const a = TetherSlots.awayEat(bt(40, 0.5 * max, 6)); const dRare = v0 - Craft.get('vault', 'food:lv10_rare');
    // the same batch again on a copy of the numbers gives the same count (deterministic)
    Craft.add('vault', 'food:lv10_rare', dRare); const a2 = TetherSlots.awayEat(bt(40, 0.5 * max, 6));
    // more fights than rare meals: the rest come from slot 2 (common)
    const per = Math.min(Math.ceil(0.2 * max / FishFood.mealHp(10, 'rare')), Math.floor(6 / FISH_FOOD.EAT_CD_S) + 1), v1 = Craft.get('vault', 'food:lv10_rare'); const bigK = Math.ceil(v1 / per) + 30; const b = TetherSlots.awayEat(bt(bigK, 0.5 * max, 6));
    const after = { rare: Craft.get('vault', 'food:lv10_rare'), common: c0 - Craft.get('vault', 'food:lv1_common') };
    vaultAct(() => { for (let i = 0; i < 5; i++) TetherSlots.untether(i); }); Craft.add('vault', 'food:lv10_rare', 310 - Craft.get('vault', 'food:lv10_rare')); Craft.add('vault', 'food:lv1_common', 1240 - Craft.get('vault', 'food:lv1_common'));
    const pool = { have: () => 1, take: () => true }, flat = [200, 5000].map((m) => { FishFood.resetEat(); const r = FishFood.eat({ hp: 10, max: m }, 'rare', { pool, tier: 10 }); return r.ok ? r.healed : -1; }); FishFood.resetEat();
    const mig = (() => { const v = S.ledgeVault.food, b0 = Object.assign({}, v); v.common = 7; delete v['lv1_common']; Craft.get('vault', 'food:lv1_common'); const got = Craft.get('vault', 'food:lv1_common'), gone = !('common' in S.ledgeVault.food); for (const k of Object.keys(v)) delete v[k]; Object.assign(v, b0); return got === 7 && gone; })();
    return { none, live, a, dRare, a2, b, after, per, flat, hp: FishFood.mealHp(10, 'rare'), mig }; });
  console.log(JSON.stringify(NN));
  ok(NN.none === null && NN.live === null, 'no away meals when a fight stays above the eat line, and none on live timer batches');
  const MN = 40 * NN.per; ok(NN.a && NN.a.meals === MN && NN.dRare === MN && NN.a.chips[0] === MN + ' meals eaten' && NN.a2 && NN.a2.meals === MN, 'away: 40 fights dropping her to 30% eat min(meals to climb back at the tier\'s flat HP, one per cooldown) Lv 10 Rare meals each, no fight cap; deterministic; card chip "' + MN + ' meals eaten"');
  ok(NN.flat[0] === NN.hp && NN.flat[1] === NN.hp && NN.hp === 5, 'a tethered Lv 10 Rare meal heals its flat 5 HP at 200 and at 5000 max HP ' + JSON.stringify(NN.flat));
  ok(NN.mig, 'an older vault food:common stack becomes food:lv1_common (count kept)');
  ok(NN.b && NN.after.rare === 0 && NN.after.common > 0 && NN.b.used['food:lv1_common'] === NN.after.common, 'when slot 1 runs out the rest come from the next food slot ' + JSON.stringify(NN.after));
  const AW = await p.evaluate(() => { const hooked = IdleCombat.onBatch.toString().length > 0; vaultAct(() => TetherSlots.tether(0, 'food:lv1_common')); const v0 = Craft.get('vault', 'food:lv1_common');
    // a real away settle: idle combat on a row that hits hard enough to need food
    Equip.unequipAll(); S.swordL = S.swordR = null; Craft.add('bag', 'tool:sword_iron', 1); Equip.equipSword('iron', 'R'); const P = Combat.playerStats(); let row = { level: 3, hp: 40, def: 0, str: 1, acc: 1, atkS: 3, xp: 5, respawnS: 30, sp: null }, r = null;
    for (let str = 1; str < 2000; str = Math.ceil(str * 1.15)) { row.str = str; r = IdleCombat.rate(row, { walkM: 10, nKind: 6 }); if (r.ok && r.Dk > 0.36 * P.hp) break; }
    IdleCombat.hold(true); IdleCombat.st().main = { mode: 'combat', kind: 'tin_golem', name: 'Tin Golem', level: 3, row, anchor: { x: 0, y: 0 }, walkM: 10, nKind: 6, target: null, state: 'walking', since: Date.now(), at: Date.now(), frac: 0, kills: 0, xp: 0, coins: 0 };
    const L = IdleCombat.settle(2 * 3600e3); const ext = L && L.ext && L.ext.tether; IdleCombat.st().main = null; IdleCombat.hold(false); vaultAct(() => TetherSlots.untether(0)); const used = v0 - Craft.get('vault', 'food:lv1_common'); Craft.add('vault', 'food:lv1_common', used);
    return { ok: r && r.ok, dk: r && +(r.Dk / P.hp).toFixed(2), kills: L && L.kills, chips: ext && ext.chips, meals: ext && ext.meals, used }; });
  console.log(JSON.stringify(AW));
  ok(AW.ok && AW.kills > 0 && AW.meals > 0 && AW.used === AW.meals && AW.chips && /meals? eaten$/.test(AW.chips[0]), 'a real away settle eats tethered meals from the vault and the While you were away card gets the chip ' + JSON.stringify(AW.chips));

  // O. the small backpack sheet over the map: the same Tether row and taps
  const O = await p.evaluate(async () => { vaultAct(() => TetherSlots.tether(0, 'food:lv1_common')); Craft.sheet(true); await new Promise((r) => requestAnimationFrame(r)); const sh = document.getElementById('bagSheet'), row = sh && sh.querySelector('.cxg-tether');
    const sl = row ? [...row.querySelectorAll('.cxs.tt')] : [], bag = sh.querySelector('.cxg-bag .cxs'), rb = row && row.getBoundingClientRect(), shb = sh.getBoundingClientRect(), s0 = sl[0] && sl[0].getBoundingClientRect(), b0 = bag && bag.getBoundingClientRect();
    const out = { n: sl.length, looks: sl.map((q) => q.dataset.look).join(), head: (sh.querySelector('.tHead') || {}).textContent, inside: rb && rb.bottom <= shb.bottom + 1 && rb.top >= shb.top, sq: s0 && Math.abs(s0.width - s0.height) < 1.5, colW: s0 && b0 && Math.abs(s0.width - b0.width) < 2 };
    sl[2].click(); out.lock = TetherSlots.view(); TetherSlots.close(); sl[0].click(); out.menu = TetherSlots.view(); TetherSlots.close(); sl[1].click(); out.pick = TetherSlots.view(); out.toast = (document.querySelector('.ttoast') || {}).textContent; out.need = TETHER_CFG.TEXT.needVault; TetherSlots.close(); out.ttZ = (parseInt(getComputedStyle(document.getElementById('ttLayer')).zIndex, 10) || 0) > (parseInt(getComputedStyle(sh).zIndex, 10) || 0);
    Craft.sheet(false); vaultAct(() => TetherSlots.untether(0)); return out; });
  ok(O.n === 5 && O.looks === 'tethered,open,locked,locked,locked' && O.head === 'Tether slotsCombat Lv 60 · 2 open' && O.inside && O.sq && O.colW, 'map backpack sheet: the same Tether row, square slots on the sheet\'s own columns, inside the sheet ' + JSON.stringify(O));
  ok(O.lock === 'lock' && O.menu === 'menu' && O.pick == null && O.toast === O.need && O.ttZ, 'map sheet taps open the locked card and tethered panel; an open slot toasts and does not open the picker away from the vault');

  // L. save + reload keeps the tethers; migration cleans a bad save
  await p.evaluate(() => { vaultAct(() => { TetherSlots.untether(0); TetherSlots.tether(0, 'food:lv1_common'); TetherSlots.tether(1, 'ore:copper'); }); save(); });
  await p.reload(); await boot();
  const L = await p.evaluate(() => { const after = TetherSlots.slots(); const bad = { tetherSlots: { slots: ['nope', 'ore:coal', 'ore:coal', 'note:ore:coal'] } }; TetherSlots.migrate(bad); const none = {}; TetherSlots.migrate(none);
    return { after, bad: bad.tetherSlots, none: none.tetherSlots }; });
  ok(L.after.join() === 'food:lv1_common,ore:copper,,,', 'tethers persist across reload ' + L.after.join());
  ok(L.bad.v === 1 && L.bad.slots.join() === ',ore:coal,,,' && L.none.slots.length === 5 && L.none.slots.every((q) => q === null), 'migration: unknown ids, duplicates and notes are cleared; a save without tethers gets 5 empty slots');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  } catch (e) { console.log('FAIL exception ' + (e && e.stack || e)); fails++; }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})();

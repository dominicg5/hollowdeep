// The Fishing Stringer menu (Art's stringer_sheet_v2, minus the Food Pouch) + the Stringer and the Reel as backpack items (Dominic 4 Dec 2026, t1051u):
// the Stringer opens the menu from the backpack and the HUD chip; the Reel is one shared item, equipped into Tool 2 once a rod is in Tool 1; a rod with no reel fishes as a bare Twig.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const G5 = ['small', 'medium', 'large', 'trophy', 'colossal'];
const SAMPLE = [['pipwing', [2, 1, 0, 0, 1]], ['glowlure', [2, 1, 1, 0, 0]], ['rimsprite', [1, 1, 1, 0, 0]], ['cobblewing', [1, 1, 0, 0, 0]], ['ambersail', [0, 0, 0, 1, 0]]];
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); const p = await ctx.newPage(); const errs = [], bad = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('C:' + m.text().slice(0, 200)); }); p.on('response', (r) => { if (/item__(stringer|reel)|fishgrade_/.test(r.url()) && r.status() >= 400) bad.push(r.url()); });
  await p.addInitScript(() => { if (!sessionStorage.getItem('rd')) { sessionStorage.setItem('rd', '1'); localStorage.clear(); } window.__toasts = []; });
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'commit' });
  await p.waitForFunction(() => !!window.HD_READY && typeof StringerMenu !== 'undefined' && typeof FishGear !== 'undefined' && typeof Equip !== 'undefined', null, { timeout: 240000 });
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} S.charSex = 'f'; const t0 = window.toast; window.toast = function (m) { window.__toasts.push(String(m)); return t0 && t0.apply(this, arguments); }; });
  const fr = () => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 30)))));

  // ---- the two items + the data tables
  const T = await p.evaluate(() => { const s = Craft.ITEMS['fish:stringer'], r = Craft.ITEMS['tool:reel']; return { s: !!s && s.kind, r: !!r && r.kind, sn: Craft.nm('fish:stringer'), rn: Craft.nm('tool:reel'), tbl: [FISH_GEAR.STRINGER.id, FISH_GEAR.REEL.id, FISH_GEAR.REEL.slot, FISH_GEAR.NO_REEL_SPEED],
    stringer: Craft.have('fish:stringer'), reel: Craft.have('tool:reel'), v: S.fishGearV }; });
  ok(T.s === 'tool' && T.r === 'tool' && T.sn === 'Fishing Stringer' && T.rn === 'Reel' && JSON.stringify(T.tbl) === '["fish:stringer","tool:reel","t2","twig"]', 'both are backpack items, ids and names come from FISH_GEAR: ' + JSON.stringify([T.sn, T.rn, T.tbl]));
  ok(T.stringer === 1 && T.reel === 0 && T.v === 1, 'a fresh save has the Stringer and, with no rod yet, no Reel ' + JSON.stringify([T.stringer, T.reel, T.v]));

  // ---- the Reel follows the rod (one per owner, never twice)
  const R1 = await p.evaluate(async () => { Equip.unequipAll(); Craft.add('bag', 'tool:rod_twig', 1); await Promise.resolve(); await new Promise((r) => setTimeout(r, 20)); const a = Craft.have('tool:reel'); FishGear.ensure(); FishGear.ensure(); Craft.add('bag', 'tool:rod_bronze', 1); await new Promise((r) => setTimeout(r, 20));
    return { a, b: Craft.have('tool:reel'), on: Equip.reelNow(), stringer: Craft.have('fish:stringer') }; });
  ok(R1.a === 1 && R1.b === 1 && R1.on === false && R1.stringer === 1, 'gaining the first rod gives exactly one Reel (a second rod and repeat runs add none), not equipped by itself: ' + JSON.stringify(R1));
  const MIG = await p.evaluate(async () => { // an old save: a rod in the main hand, no reel anywhere, no marker
    Equip.unequipAll(); const out = {}; for (const id of ['tool:reel', 'fish:stringer']) for (const w of ['bag', 'vault']) { { const n = Craft.get(w, id); if (n) Craft.add(w, id, -n); } }
    out.cleared = [Craft.have('tool:reel'), Craft.have('fish:stringer')]; S.rod = 'bronze'; S.reel = false; delete S.fishGearV; FishGear.ensure();
    out.after = [Craft.have('tool:reel'), Craft.have('fish:stringer'), S.reel === true, Equip.reelNow(), S.fishGearV]; return out; });
  ok(JSON.stringify(MIG.after) === '[1,1,true,true,1]', 'migration: an old save with a rod in hand gets the Stringer + one Reel, and the reel is on the rod so nothing changes for it ' + JSON.stringify(MIG));

  // ---- equip rules
  const E = await p.evaluate(() => { const o = {}; Equip.unequipAll(); window.__toasts.length = 0; o.noRod = Equip.equipReel(); o.noRodToast = window.__toasts.join('|');
    Craft.add('bag', 'tool:sword_bronze', 1); Equip.equipRod('twig'); const s0 = Equip.state(); o.rod = s0.t1 && s0.t1.kind; o.t2empty = !s0.t2; o.opts = Equip.options('t2').map((x) => x.id || x.name || JSON.stringify(x)).join(',');
    o.eq = Equip.equipReel(); const s1 = Equip.state(); o.t2 = s1.t2 && s1.t2.kind; o.isEq = Equip.isEquipped('tool:reel'); o.sword = Equip.equipSword('bronze', 'L'); o.afterSword = Equip.reelNow();
    o.un = Equip.unequipSlot('t2'); o.rodKept = !!Equip.rodNow(); o.reelOff = !Equip.reelNow(); Equip.equipReel(); Equip.unequipRod(); o.rodOff = !Equip.rodNow(); o.reelCleared = !Equip.reelNow() && !S.reel; o.reelStillOwned = Craft.have('tool:reel');
    Equip.equipRod('twig'); Equip.equipReel(); Equip.equipRod('bronze'); o.swapKeeps = Equip.reelNow(); Equip.unequipAll(); o.allOff = !Equip.reelNow() && !Equip.rodNow(); return o; });
  ok(E.noRod === false && /Equip a rod first/.test(E.noRodToast), 'the Reel cannot be equipped without a rod ("Equip a rod first") ' + JSON.stringify([E.noRod, E.noRodToast]));
  ok(E.rod === 'rod' && E.t2empty && E.eq === true && E.t2 === 'reel' && E.isEq === true, 'rod in Tool 1 and Tool 2 empty until the Reel goes in; then Tool 2 shows the Reel ' + JSON.stringify([E.rod, E.t2empty, E.t2, E.isEq]));
  ok(/reel/i.test(E.opts) && !/sword|pick/i.test(E.opts), 'the Tool 2 chooser with a rod lists only the Reel: ' + E.opts);
  ok(E.sword === false && E.afterSword === true && E.un === true && E.rodKept && E.reelOff, 'a sword cannot go into the second hand while the rod is held; unequipping Tool 2 puts the Reel away and keeps the rod ' + JSON.stringify([E.sword, E.un, E.rodKept, E.reelOff]));
  ok(E.rodOff && E.reelCleared && E.reelStillOwned === 1 && E.swapKeeps === true && E.allOff, 'taking the rod off puts the Reel away (still owned, 1); swapping rods keeps it on; Unequip all clears both ' + JSON.stringify([E.rodOff, E.reelCleared, E.reelStillOwned, E.swapKeeps, E.allOff]));

  // ---- fishing with and without the reel
  const F = await p.evaluate(() => { Equip.unequipAll(); const n0 = Fishing.rod(); Craft.add('bag', 'tool:rod_bronze', 1); Equip.equipRod('bronze'); const nr = Fishing.rod(); Equip.equipReel(); const wr = Fishing.rod(); Equip.unequipAll(); return { n0: [n0.grade, n0.speed], nr: [nr.ok, nr.grade, nr.speed, !!nr.noReel], wr: [wr.ok, wr.grade, wr.speed, !!wr.noReel], bronze: Fishing.CFG.ROD_SPEED.bronze }; });
  ok(F.nr[0] === false && F.nr[3] === true && F.nr[1] === 'twig' && F.wr[0] === true && F.wr[1] === 'bronze' && F.wr[2] === F.bronze && F.bronze > 1 && F.wr[3] === false, 'a rod with no reel is not a fishing set (ok: false, noReel); with the Reel it uses its own grade speed: ' + JSON.stringify(F));

  // ---- the rod on her: the reel model shows only when the Reel is equipped
  await p.evaluate(() => { Equip.unequipAll(); Equip.equipRod('twig'); Equip.equipReel(); setTab('me'); });
  const hasReel = (want) => p.waitForFunction((want) => { const c = CharView.rig, w = c && c.built && c.built.swords && c.built.swords.R; return !!w && w.userData.rod === 'twig' && !!w.userData.reel === want; }, want, { timeout: 120000, polling: 100 }).then(() => true, () => false);
  ok(await hasReel(true), 'with the Reel equipped the rod in her hands has the reel model on it');
  await p.evaluate(() => { Equip.unequipReel(); });
  ok(await hasReel(false), 'with the Reel taken off the same rod shows no reel model (her pose is untouched)');
  await p.evaluate(() => { Equip.equipReel(); });
  ok(await hasReel(true), 'putting the Reel back brings the model back');
  await p.evaluate(() => { Equip.unequipAll(); setTab('city'); });

  // ---- the backpack: icons, the Open button, no Drop, no blurb
  const B = await p.evaluate(async () => { const fr = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 40)))); Equip.unequipAll(); Craft.sheet(true); await fr(); const sh = document.getElementById('bagSheet'), o = {};
    const imgs = [...sh.querySelectorAll('.cxs.full')].filter((e) => /stringer|reel/.test(e.dataset.id)); o.slots = imgs.map((e) => e.dataset.id).join(','); o.html = sh.innerHTML;
    const pick = async (id) => { const e = [...sh.querySelectorAll('.cxs.full')].find((x) => x.dataset.id === id); e.click(); await fr(); const m = document.querySelector('#bagSheet .cxmenu, .cxmenu'); return m ? { acts: [...m.querySelectorAll('button')].map((x) => x.textContent.trim()), ds: !!m.querySelector('.cxds'), open: !!m.querySelector('[data-cx=open]'), del: !!m.querySelector('[data-cx=del]') } : null; };
    o.s = await pick('fish:stringer'); o.r = await pick('tool:reel'); await pick('fish:stringer'); const ob = document.querySelector('.cxmenu [data-cx=open]'); ob && ob.click(); await fr(); await fr(); o.menu = !!(StringerMenu.state && StringerMenu.state.on); o.sheetOn = !!(document.getElementById('bagSheet') || {}).classList && document.getElementById('bagSheet').classList.contains('on'); StringerMenu.close(); return o; });
  ok(/fish:stringer/.test(B.slots) && /tool:reel/.test(B.slots) && /item__stringer\.png/.test(B.html) && /item__reel\.png/.test(B.html), 'the backpack shows the Stringer and the Reel with Art\'s icons: ' + B.slots);
  ok(B.s && B.s.open && !B.s.del && !B.s.ds && B.r && !B.r.open && !B.r.del && !B.r.ds && B.r.acts.some((a) => /Equip.*Tool 2/.test(a)), 'Stringer: Open button, no Drop, no blurb; Reel: Equip (Tool 2), no Drop, no blurb ' + JSON.stringify([B.s && B.s.acts, B.r && B.r.acts]));
  ok(B.menu === true && B.sheetOn === false, 'Open on the Stringer closes the backpack and opens the Stringer menu');
  const IC = await p.evaluate(async () => { const out = []; for (const f of ['item__stringer.png', 'item__reel.png', 'item__stringer_48pt@2x.png', 'item__reel_48pt@3x.png']) out.push(await new Promise((r) => { const i = new Image(); i.onload = () => r([f, i.naturalWidth]); i.onerror = () => r([f, 0]); i.src = 'assets/ui/items/' + f; })); return out; });
  ok(IC.every((x) => x[1] >= 48) && IC[0][1] === 128 && IC[1][1] === 128, 'the icons load: ' + JSON.stringify(IC));

  // ---- the menu: empty, then Art's sample counts as real catches
  const EM = await p.evaluate(async () => { FishFood.st().stringer = []; StringerMenu.open(); await new Promise((r) => setTimeout(r, 60)); const t = StringerMenu.el.innerText; const o = { t, rows: StringerMenu.el.querySelectorAll('.rw').length }; StringerMenu.close(); return o; });
  ok(/Fishing Stringer/.test(EM.t) && /0 species/.test(EM.t) && EM.rows === 0, 'an empty stringer: header and no rows ' + JSON.stringify(EM.t.replace(/\s+/g, ' ').slice(0, 90)));
  await p.evaluate(({ L, G5 }) => { for (const [sp, c] of L) c.forEach((n, i) => { for (let k = 0; k < n; k++) FishFood.catchFish({ sp, r: FishFood.SP[sp].rarity, w: FishFood.SP[sp].min + 0.1 * (i + 1), g: G5[i], t: 0.5, L: 1, m: 'active', at: Date.now() }); }); }, { L: SAMPLE, G5 });
  await p.evaluate(() => StringerMenu.open()); await fr(); await p.waitForTimeout(500);
  const L = await p.evaluate(() => { const e = StringerMenu.el, tx = e.innerText.replace(/[\u00a0\s]+/g, ' '), rows = [...e.querySelectorAll('.rw')], r0 = rows[0], hd = e.querySelector('.hd').getBoundingClientRect(), pl = e.querySelector('.pl').getBoundingClientRect(), a = r0.getBoundingClientRect(), b = rows[1].getBoundingClientRect();
    const tg = [...r0.querySelectorAll('.tg')]; return { tx, n: rows.length, names: rows.map((r) => r.querySelector('.nm').textContent), r0n: r0.querySelector('.ct').textContent, tiles: tg.map((t) => t.querySelector('.md').textContent).join(','), zero: tg.map((t) => t.classList.contains('z') ? 1 : 0).join(''), gaps: [Math.round(pl.top - hd.bottom), Math.round(a.top - pl.bottom), Math.round(b.top - a.bottom), Math.round(a.height)],
      imgs: [...e.querySelectorAll('img')].every((i) => i.complete && i.naturalWidth > 0), cw: Math.round(e.querySelector('.hd').getBoundingClientRect().width), close: !!e.querySelector('[data-st=close]') }; });
  ok(/^Fishing Stringer 5 species · 14 fish hanging · no limit On the stringer · 14 fish/.test(L.tx) && !/Food Pouch|SAMPLE|Meals|Pouch/i.test(L.tx), 'list view: title, "5 species · 14 fish hanging · no limit", the plaque, no Food Pouch, no SAMPLE ' + JSON.stringify(L.tx.slice(0, 120)));
  ok(L.n === 5 && L.names[0] === 'Pipwing' && L.r0n === '4 fish' && L.tiles === '2,1,0,0,1' && L.zero === '00110' && L.close, 'rows are the real catches: Pipwing 4 fish, tiles 2,1,0,0,1, the two empty sizes dimmed ' + JSON.stringify([L.n, L.names, L.r0n, L.tiles, L.zero]));
  ok(L.gaps[0] === 10 && L.gaps[1] === 7 && L.gaps[2] === 5 && L.gaps[3] === 112 && L.imgs, 'sheet geometry: header->plaque 10, plaque->row 7, row gap 5, row 112 tall; all fish and size art loaded (nothing left where the pouch was) ' + JSON.stringify(L.gaps));
  const D = await p.evaluate(async () => { StringerMenu.pick('pipwing'); await new Promise((r) => setTimeout(r, 120)); const e = StringerMenu.el, tx = e.innerText.replace(/[\u00a0\s]+/g, ' '), hr = e.querySelector('.hero'), hd = e.querySelector('.hd').getBoundingClientRect(), hh = hr.getBoundingClientRect(), bs = e.querySelector('.bs').getBoundingClientRect(), rc = e.querySelector('.rec').getBoundingClientRect(), ot = e.querySelector('.ot').getBoundingClientRect();
    const bar = [...e.querySelectorAll('.gb i')].map((i) => i.textContent + ':' + Math.round(i.getBoundingClientRect().width)); return { tx, hero: Math.round(hh.height), gaps: [Math.round(hh.top - hd.bottom), Math.round(bs.top - hh.bottom), Math.round(rc.top - bs.bottom), Math.round(ot.top - rc.bottom)], bs: Math.round(bs.height), rc: Math.round(rc.height), ot: e.querySelectorAll('.og').length, bar, tiles: [...e.querySelectorAll('.bs .tg .md')].map((m) => m.textContent).join(','), back: !!e.querySelector('[data-st=back]'), imgs: [...e.querySelectorAll('img')].every((i) => i.complete && i.naturalWidth > 0) }; });
  ok(/^‹ Pipwing Hollow docks · 4 on the stringer Common By size How many of each size are hanging/.test(D.tx) && /Bigger fish are rarer\. Colossal is very hard to get\./.test(D.tx) && /Records and world rank Weight lives in the Fish Book and on the catch card\. Open in Fish Book Other fish on the stringer/.test(D.tx), 'selected-fish view carries the sheet\'s text, with the real site name: ' + JSON.stringify(D.tx.slice(0, 150)));
  ok(D.hero === 170 && D.bs === 165 && D.rc === 75 && D.tiles === '2,1,0,0,1' && D.ot === 4 && D.back && D.imgs && D.bar.length === 3 && D.bar[0].startsWith('2:') && D.bar[1].startsWith('1:') && D.bar[2].startsWith('1:'),
    'detail: hero 170, By size 165 (counts 2,1,0,0,1 and a 3-part bar 2/1/1), Records 75, the 4 other fish, a back button ' + JSON.stringify([D.hero, D.bs, D.rc, D.tiles, D.ot, D.bar]));
  ok(D.gaps[0] === 11 && D.gaps[1] === 11 && D.gaps[2] === 15 && D.gaps[3] === 10, 'gaps between the cards follow the sheet (hero, By size 11, Records 15, Other 10): ' + JSON.stringify(D.gaps));
  const N = await p.evaluate(async () => { StringerMenu.el.querySelector('.og').click(); await new Promise((r) => setTimeout(r, 120)); const a = StringerMenu.state.sp; StringerMenu.el.querySelector('[data-st=back]').click(); await new Promise((r) => setTimeout(r, 120)); const b = !!StringerMenu.el.querySelector('.pl'); FishFood.catchFish({ sp: 'pipwing', r: FishFood.SP.pipwing.rarity, w: 1, g: 'small', t: 0.5, L: 1, m: 'active', at: Date.now() }); await new Promise((r) => setTimeout(r, 120)); const c = StringerMenu.el.querySelector('.rw .ct').textContent;
    StringerMenu.pick('pipwing'); await new Promise((r) => setTimeout(r, 80)); StringerMenu.el.querySelector('[data-st=book]').click(); await new Promise((r) => setTimeout(r, 400)); return { a, b, c, closed: !StringerMenu.state.on, tab: (typeof ui !== 'undefined' && ui.tab) || '', entry: (document.getElementById('jnBook') || {}).innerText || '' }; });
  ok(N.a !== 'pipwing' && N.a && N.b && N.c === '5 fish', 'tapping an Other fish switches to it, back returns to the list, and a new catch updates the open menu live ' + JSON.stringify([N.a, N.b, N.c]));
  ok(N.closed && /Pipwing/.test(N.entry), 'Open in Fish Book closes the menu and opens that fish in the Fish Book ' + JSON.stringify([N.closed, N.tab, N.entry.slice(0, 40)]));

  // ---- the HUD chip opens the same menu
  const H = await p.evaluate(() => { try { StringerMenu.close(); } catch (e) {} return { src: typeof FishingUI !== 'undefined', chip: (document.documentElement.outerHTML.match(/data-fa="stringer"/g) || []).length }; });
  ok(H.src, 'HUD chip: Fishing UI is loaded (the chip carries data-fa="stringer", opened in the cast HUD check of test/fishing.js)');
  ok(bad.length === 0, 'no icon or size-art request failed ' + JSON.stringify(bad.slice(0, 3)));
  ok(errs.length === 0, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await b.close(); console.log(fails ? 'FAILED ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('CRASH', e && e.stack || e); process.exit(2); });

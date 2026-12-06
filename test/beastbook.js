// (Beast book v2, Art's mocks approved by Dominic 3 Dec 2026) THE BEASTS TAB AND THE TETHER BEAST BOOK: src/beasts/book_data.js + src/beasts/book.js, the Character
// screen's beast slots (src/equip.js) and the Idle Menu's beast row (src/idle_menu.js). The tab replaces the Backpack tab (the Backpack stays reachable), the cover
// with its 4 marks + 10 chapter rows, a chapter page with every cell state, a species page with Bind into Beast Knots (5 per spare regular copy) and its confirm sheet,
// the beast picker (Equip / Swap / Unequip), filled slots, and Send / Recall on an idle slot. Waits on the page's own DOM / events, never on fixed timers.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL); await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 120000 }); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 200000 });
  await p.waitForFunction(() => { const bt = document.getElementById('hdBoot'); return !(bt && bt.classList.contains('on')); }, null, { timeout: 200000 }).catch(() => console.log('boot screen still up'));
  const evt = (name, why) => p.evaluate(([n, w]) => new Promise((r) => { const f = (e) => { if (!w || (e.detail && e.detail.why === w)) { window.removeEventListener(n, f); r(e.detail); } }; window.addEventListener(n, f); setTimeout(() => r(null), 15000); }), [name, why]);

  // A. the tab bar: Beasts in place of Backpack, Art's book icon; the Backpack still opens from the map's Bag button and the Character screen
  const A = await p.evaluate(() => { const tabs = [...document.querySelectorAll('nav#tabs [data-tab]')], bt = document.querySelector('nav#tabs [data-tab=beasts]'), ic = bt && bt.querySelector('img');
    return { ids: tabs.map((t) => t.dataset.tab).join(), lab: bt && bt.textContent.trim(), icon: ic && ic.getAttribute('src'), iconOk: !!ic && ic.complete && ic.naturalWidth > 0, bagView: typeof VIEWS.bag === 'function', mapBag: !!document.getElementById('exBagBtn') }; });
  ok(A.ids === 'city,me,home,atk,beasts' && A.lab === 'Journal' && /assets\/ui\/tabs\/tab_journal\.webp$/.test(A.icon) && A.iconOk, 'tab bar: Colossus, Character, Ledge, Attack, Journal (Art\'s Journal icon; the Beast Book opens from it) - no Backpack tab ' + JSON.stringify(A));
  const mapBag = await p.evaluate(async () => { const bb = document.getElementById('exBagBtn'); if (!bb) return { has: false }; bb.click(); for (let i = 0; i < 60 && !Craft.sheetOn(); i++) await new Promise((r) => requestAnimationFrame(r)); const on = Craft.sheetOn(); Craft.sheet(false); return { has: true, on }; });
  ok(mapBag.has && mapBag.on, 'the Backpack opens from the map\'s round Bag button ' + JSON.stringify(mapBag));
  await p.click('nav#tabs [data-tab=me]'); await p.waitForSelector('#meEq [data-mebag]', { timeout: 120000 }); await p.click('#meEq [data-mebag]'); const charBag = await p.waitForFunction(() => Craft.sheetOn(), null, { timeout: 10000 }).then(() => true).catch(() => false);
  await p.evaluate(() => Craft.sheet(false)); ok(charBag, 'the Backpack opens from the Character screen\'s Backpack button');

  // B. the book's data: 10 chapters, every one of the 41 species in exactly one
  const B = await p.evaluate(() => { const ids = BEAST_BOOK.CHAPTERS.flatMap((c) => c.ids); return { n: BEAST_BOOK.CHAPTERS.length, total: ids.length, uniq: new Set(ids).size, same: ids.slice().sort().join() === Beasts.ids.slice().sort().join(), names: BEAST_BOOK.CHAPTERS.map((c) => c.name) }; });
  ok(B.n === 10 && B.total === 41 && B.uniq === 41 && B.same, '10 region chapters hold the 41 species, each once ' + B.names.join(' / '));

  // a mid-game save (Art's mock save): 10 species captured (Tin Golem and Ledge Lynx x2), 12 killed only, 6 seen only, the rest unseen; 21 Beast Knots
  await p.evaluate(() => { S.combat.xp = Math.ceil(Combat.xpTo(100)); S.beasts = null; Beasts.migrate(S); const bb = S.beasts;
    for (const [id, k, lvs] of [['lumen_mushroom', 4120, [34]], ['popbug', 231, [8]], ['reed_crab', 1740, [21]], ['mossmaw_toad', 1190, [23]], ['tin_golem', 2860, [52, 6]], ['pebblepuff', 1980, [19]], ['stonehide_hog', 1310, [27]], ['galehare', 277, [12]], ['ringmaw_centipede', 655, [15]], ['ledge_lynx', 318, [47, 3]]]) { bb.kills[id] = k; for (const L of lvs) { const q = Beasts.add(id); q.xp = L > 1 ? Math.ceil(Combat.xpTo(L)) : 0; } }
    for (const [id, k] of [['skyfin', 980], ['kelpie_yearling', 612], ['lantern_angler', 433], ['glassback_dragonfly', 350], ['mossglider_ray', 288], ['coaldigger_badger', 940], ['stalk_lurker', 402], ['sunspot_leopard', 210], ['sunarm_gibbon', 96], ['umbra_tarantula', 560], ['stonegaze_basilisk', 640], ['copper_golem', 1260]]) { bb.kills[id] = k; bb.seen[id] = 1; }
    for (const id of ['lumenjaw_croc', 'skytalon_hawk', 'goldgrain_griffin', 'heartwood_kirin', 'slatescale_pangolin', 'cinderslug']) bb.seen[id] = 1;
    bb.meter.ledge_lynx = 288; bb.knots = 21; const lynx = Beasts.owned().find((q) => q.id === 'ledge_lynx' && q.xp > 0); Beasts.equipActive(lynx.uid, 0); save(); });

  // C. the cover: 4 cover marks, 10 chapter rows with their progress line and three marks
  await p.click('nav#tabs [data-tab=beasts]'); await p.waitForSelector('#jnBook [data-jn=beast]'); await p.click('#jnBook [data-jn=beast]'); await p.waitForSelector('#bkBook [data-page=cover]'); // (Journal) the Beast Book opens from the Journal
  await p.evaluate(() => Promise.all([...document.querySelectorAll('#bkBook img')].map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; }))))); // (the page's images: wait for their load events)
  const C = await p.evaluate(() => { const q = (s) => [...document.querySelectorAll(s)]; return { title: document.querySelector('#bkBook h2').textContent, sub: document.querySelector('#bkBook .sub').textContent, cnt: document.querySelector('#bkBook .cnt').textContent,
    marks: q('#bkBook .cover > div').map((d) => d.dataset.cover + ':' + d.querySelector('i').textContent), rows: q('#bkBook .row').map((r) => r.querySelector('.nm').textContent.replace(/\s+/g, ' ').trim() + ' | ' + r.querySelector('.pr').textContent),
    stamps: q('#bkBook .row .mk').map((m) => [...m.querySelectorAll('img')].map((i) => i.getAttribute('src').split('/').pop()).join(' ')), imgs: q('#bkBook img').every((i) => i.complete && i.naturalWidth > 0), txt: document.getElementById('bkBook').textContent }; });
  console.log(JSON.stringify(C).slice(0, 900));
  ok(C.title === 'Tether Beasts' && C.sub === '22 killed · 28 seen of 41' && C.cnt === '10/41 captured' && C.marks.join() === 'rim:28/41,seal:22/41,knot:10/41,crown:0/3', 'cover: title, totals and the 4 cover marks (seen 28/41, killed 22/41, captured 10/41, bosses 0/3) ' + C.marks.join());
  ok(C.rows.length === 10 && C.rows[0] === '1 Lanternmoss Gardens | 2/2 seen · 2/2 killed · 2/2 captured' && C.rows[1] === '2 The Lakes | 8/9 seen · 7/9 killed · 2/9 captured' && C.rows[4] === '5 Hushwood and the Lumen Tree | 3/3 seen · 2/3 killed · 1/3 captured' && C.rows[9] === '10 The Emberwound | 0/6 seen · 0/6 killed · 0/6 captured', '10 chapter rows with seen / killed / captured (bosses included in all three) ' + C.rows.slice(0, 2).join(' ; '));
  ok(C.stamps[0] === 'mark_1_stamp.webp mark_1_knot.webp mark_1_seal.webp' && C.stamps[2] === 'mark_3_stamp.webp mark_3_off.webp mark_3_off.webp' && C.stamps[9] === 'mark_10_off.webp mark_10_off.webp mark_10_off.webp' && C.imgs, 'chapter marks: Gardens complete (stamp, knot, seal), Tin Fields stamp only, Emberwound none; every image loads ' + JSON.stringify([C.stamps[0], C.stamps[2], C.stamps[9], C.imgs]));
  ok(!/hollowdeep/i.test(C.txt), 'no old game name in the book');

  // D. a chapter page: The Lakes, every state in one grid
  await p.click('#bkBook .row[data-n="2"]'); await p.waitForSelector('#bkBook [data-page=ch2]');
  const D = await p.evaluate(() => { const cell = (id) => { const c = document.querySelector(`#bkBook .cell[data-id=${id}]`); return c && { st: c.dataset.st, n: c.querySelector('.n').textContent, q: (c.querySelector('.q') || {}).textContent || '', kb: !!c.querySelector('.kb'), f: getComputedStyle(c.querySelector('.pic')).filter }; };
    return { n: document.querySelectorAll('#bkBook .cell').length, h: document.querySelector('#bkBook h2').textContent, sub: document.querySelector('#bkBook .sub').textContent, strip: document.querySelectorAll('#bkBook .strip .bm').length, on: document.querySelector('#bkBook .strip .bm.on').dataset.n,
      pills: [...document.querySelectorAll('#bkBook .pill')].map((x) => x.textContent.trim()), crab: cell('reed_crab'), skyfin: cell('skyfin'), croc: cell('lumenjaw_croc'), leech: cell('mooring_leech'), rw: document.querySelector('#bkBook .rw').textContent }; });
  console.log(JSON.stringify(D).slice(0, 900));
  ok(D.n === 9 && D.h === 'The Lakes' && D.sub === 'Chapter 2 of 10' && D.strip === 11 && D.on === '2' && D.pills.join() === '8/9 seen,7/9 killed,2/9 captured', 'chapter 2 page: title, bookmark strip [Cover, 1-10] with 2 marked, progress pills, 9 cells');
  ok(D.crab.st === 'captured' && D.crab.kb && D.crab.q === '×1' && D.skyfin.st === 'killed' && /980/.test(D.skyfin.q) && !D.skyfin.kb && D.croc.st === 'seen' && D.croc.q === 'seen' && /grayscale/.test(D.croc.f) && D.leech.st === 'unseen' && D.leech.n === '???' && /brightness\(0\)/.test(D.leech.f), 'cell states: captured (knot badge, ×1), killed (kill count), seen (dimmed), unseen (black silhouette, ???)');
  ok(/Chapter rewards/.test(D.rw) && /not active yet/.test(D.rw) && /\+1\.5% coins per kill/.test(D.rw), 'chapter rewards panel (milestone wording; marked as not active yet)');
  const D2 = await p.evaluate(() => { document.querySelector('#bkBook .cell[data-id=mooring_leech]').click(); const pg = BeastBook.page; BeastBook.open(5); const k = document.querySelector('#bkBook .cell[data-id=heartwood_kirin]'); return { stay: pg, boss: k.classList.contains('boss') && !!k.querySelector('.bp'), st: k.dataset.st, pills: [...document.querySelectorAll('#bkBook .pill')].map((x) => x.textContent.trim()) }; });
  ok(D2.stay === 2 && D2.boss && D2.st === 'seen' && D2.pills.join() === '3/3 seen,2/3 killed,1/3 captured', 'an unseen cell does not open; a boss sits in the double brass frame with its BOSS plate; chapter 5 captured counts the boss in the total ' + JSON.stringify(D2));

  // E. a species page: Ledge Lynx x2 (Lv 47 + Lv 3), then Bind into Beast Knots through the confirm sheet
  await p.evaluate(() => BeastBook.open(6)); await p.click('#bkBook .cell[data-id=ledge_lynx]'); await p.waitForSelector('#bkBook [data-page="sp:ledge_lynx"]');
  const E = await p.evaluate(() => { const t = (s) => (document.querySelector(s) || {}).textContent || '', s = Beasts.stats('ledge_lynx', 47);
    return { h: t('#bkBook h2'), sub: t('#bkBook .sub'), lv: t('#bkBook .lvb'), role: t('#bkBook .role'), sw: [...document.querySelectorAll('#bkBook .stats .sw b')].map((b) => b.textContent).join('/'), want: [s.hp, s.str, s.def, s.acc].join('/'), duo: t('#bkBook .duo'), pity: t('#bkBook .pity .h'), bind: t('#bkBook .bind'), dis: document.querySelector('#bkBook .bind').disabled }; });
  ok(E.h === 'Ledge Lynx' && E.sub === 'Greystone Bluffs · Chapter 6' && E.lv === 'Lv 47' && E.role === 'Striker' && E.sw === E.want && E.sw === '88/27/8/57' && /Kills\s*318/.test(E.duo) && /×2/.test(E.duo), 'species page: its best copy\'s level and stats (Lv 47: 88/27/8/57), role, kills 318, owned ×2 ' + JSON.stringify(E));
  ok(/Pity 24%/.test(E.pity) && /Full at Active 300 · Idle 1,200/.test(E.pity) && /Bind into Beast Knots/.test(E.bind) && /\+5/.test(E.bind) && !E.dis, 'one pity meter (24%), and Bind into Beast Knots (+5) is on with a spare copy');
  await p.click('#bkBook .bind'); await p.waitForSelector('#bkSheet.on .conf');
  const F0 = await p.evaluate(() => ({ t: document.querySelector('#bkSheet .cs').textContent.replace(/\s+/g, ' '), uid: +document.querySelector('#bkSheet [data-bk=bind]').dataset.uid, low: Beasts.owned().filter((q) => q.id === 'ledge_lynx').sort((a, b) => a.xp - b.xp)[0].uid }));
  ok(/Bind a spare Ledge Lynx\?/.test(F0.t) && /Lv 3 · lowest spare copy/.test(F0.t) && /You keep the other: Lv 47/.test(F0.t) && /\+5\s*Beast Knots/.test(F0.t) && /21 → 26/.test(F0.t) && F0.uid === F0.low, 'confirm sheet: binds the lowest spare (Lv 3), keeps Lv 47, +5 Beast Knots, balance 21 → 26 ' + F0.t);
  const bound = evt('hd:book', 'bound'); await p.click('#bkSheet [data-bk=bind]'); const BD = await bound;
  const F = await p.evaluate(() => ({ knots: Beasts.knots(), n: Beasts.count('ledge_lynx'), left: Beasts.owned().filter((q) => q.id === 'ledge_lynx').map((q) => Beasts.level(q)).join(), sheet: document.getElementById('bkSheet').classList.contains('on'), dis: document.querySelector('#bkBook .bind').disabled, note: (document.querySelector('#bkBook .note') || {}).textContent, saved: JSON.parse(localStorage.getItem(CONFIG.saveKey)).beasts.knots }));
  ok(BD && BD.knots === 5 && F.knots === 26 && F.saved === 26 && F.n === 1 && F.left === '47' && !F.sheet && F.dis && F.note === 'Last copy: it stays in your book', 'Bind: +5 Beast Knots (26, saved), the Lv 47 stays, the button is now off with "Last copy" ' + JSON.stringify(F));

  // G. the Character screen: the merged open slot drawn filled, its pet/beast icon picker (Equip / Swap / Unequip), slot 2's book picker, a locked slot
  await p.click('nav#tabs [data-tab=me]'); await p.waitForSelector('#meEq .mePet.full', { timeout: 60000 });
  const G0 = await p.evaluate(() => { const s = document.querySelector('#meEq [data-mepet="0"]'), i = s.querySelector('.bkIc'); return { full: s.classList.contains('full'), ic: i && i.getAttribute('src'), lv: (s.querySelector('.bkLv') || {}).textContent, kb: !!s.querySelector('.bkKb'), loaded: i && i.complete && i.naturalWidth > 0, s1: document.querySelector('#meEq [data-mepet="1"]').className, s2: document.querySelector('#meEq [data-mepet="2"]').className, n: document.querySelectorAll('#meEq .meR .mePet').length, mecmp: s && s.hasAttribute('data-mecmp'), lab: (s.querySelector('.meLab') || {}).textContent }; });
  ok(G0.full && /creatures\/ledge_lynx\.webp$/.test(G0.ic) && G0.lv === 'Lv 47' && G0.kb && G0.loaded && G0.n === 3 && G0.mecmp && G0.lab === 'Beast' && !/full|locked/.test(G0.s1) && /locked/.test(G0.s2), 'merged slot 1 is drawn filled (frame + Ledge Lynx + knot badge + Lv 47, label Beast); only three slots: slot 2 open (Lv 100), slot 3 locked ' + JSON.stringify(G0));
  await p.click('#meEq [data-mepet="0"]'); await p.waitForSelector('#modalBody .cpTile.on');
  const G1 = await p.evaluate(() => { const tiles = [...document.querySelectorAll('#modalBody .cpTile')]; const on = tiles.filter((q) => q.classList.contains('on') && !q.classList.contains('un')); return { h: (document.querySelector('#modalBody h2') || {}).textContent, n: tiles.filter((q) => q.dataset.id).length, own: Beasts.owned().length, on: on.map((q) => q.dataset.id), un: !!document.querySelector('#modalBody .cpTile.un') }; });
  ok(G1.h === 'Pet' && G1.n === G1.own + 1 && G1.on[0] && /^beast:/.test(G1.on[0]) && G1.un, 'merged-slot picker: the existing pet/beast icon grid (title Pet), Mole + every owned beast, the equipped beast highlighted, Unequip ' + JSON.stringify(G1));
  const hog = await p.evaluate(() => Beasts.owned().find((q) => q.id === 'stonehide_hog').uid); await p.click(`#modalBody .cpTile[data-id="beast:${hog}"]`);
  await p.waitForFunction(() => /stonehide_hog/.test((document.querySelector('#meEq [data-mepet="0"] .bkIc') || { getAttribute: () => '' }).getAttribute('src') || ''), null, { timeout: 10000 }).catch(() => {});
  const G2 = await p.evaluate((h) => ({ a0: Beasts.activeUid(0), h, src: (document.querySelector('#meEq [data-mepet="0"] .bkIc') || { getAttribute: () => '' }).getAttribute('src'), lynx: Beasts.where(Beasts.owned().find((q) => q.id === 'ledge_lynx').uid), c: S.eq.companion }), hog);
  ok(G2.a0 === hog && G2.c === 'beast:' + hog && /stonehide_hog/.test(G2.src) && G2.lynx === null, 'Swap: Stonehide Hog takes the merged slot (drawn, in the combat party), the Ledge Lynx goes back to the book');
  await p.click('#meEq [data-mepet="1"]'); await p.waitForSelector('#bkSheet.on .pick'); const G3a = await p.evaluate(() => [...document.querySelectorAll('#bkSheet .pb')].map((b) => b.textContent));
  const lynx = await p.evaluate(() => Beasts.owned().find((q) => q.id === 'ledge_lynx').uid); let pk = evt('hd:book', 'pick'); await p.click(`#bkSheet .pb[data-uid="${lynx}"]`); await pk;
  await p.click('#meEq [data-mepet="0"]'); await p.waitForSelector('#modalBody .cpTile.un'); await p.click('#modalBody .cpTile.un'); await p.waitForFunction(() => !document.querySelector('#meEq [data-mepet="0"].full'), null, { timeout: 10000 }).catch(() => {});
  const G3 = await p.evaluate(() => ({ a: [Beasts.activeUid(0), Beasts.activeUid(1)], img0: document.querySelector('#meEq [data-mepet="0"] img').getAttribute('src').split('/').pop(), full1: document.querySelector('#meEq [data-mepet="1"]').classList.contains('full') }));
  const lockT = await p.evaluate(() => { document.querySelector('#meEq [data-mepet="2"]').click(); const t = document.querySelector('#toasts .toast:last-child'); return { t: t ? t.textContent : '', sheet: document.getElementById('bkSheet').classList.contains('on') }; });
  ok(G3a.every((t) => t === 'Equip') && G3.a[0] === null && G3.a[1] === lynx && G3.img0 === 'slot_pet_empty_256.png' && G3.full1 && /Combat Lv 220/.test(lockT.t) && !lockT.sheet, 'Equip into the empty slot 2 (book picker), Unequip the merged slot (back to the empty frame); the locked slot 3 only says it opens at Combat Lv 220 ' + JSON.stringify([G3, lockT]));

  // H. the Idle Menu: an idle slot's Beast row - Send (the picker) and Recall
  await p.click('nav#tabs [data-tab=city]'); await p.waitForFunction(() => typeof IdleMenu !== 'undefined' && Explore.on, null, { timeout: 120000 }).catch(() => {});
  await p.evaluate(() => { IdleMenu.open(); IdleMenu.select('n'); IdleMenu.view('task'); }); await p.waitForSelector('#idleMenu [data-beast-row="n"]');
  const H0 = await p.evaluate(() => { const r = document.querySelector('#idleMenu [data-beast-row="n"]'); return { t: r.textContent, btn: r.querySelector('[data-act]').dataset.act }; });
  await p.click('#idleMenu [data-act=bsend]'); await p.waitForSelector('#idleMenu [data-beast-pick="n"]');
  const H1 = await p.evaluate(() => ({ t: document.querySelector('#idleMenu .imT').textContent, n: document.querySelectorAll('#idleMenu [data-beast-pick] .imRow').length, own: Beasts.owned().length }));
  let as = evt('hd:beast', 'assign'); await p.click(`#idleMenu [data-act=bgo][data-uid="${lynx}"]`); await as; await p.waitForSelector('#idleMenu [data-beast-row="n"][data-uid]');
  const H2 = await p.evaluate((u) => ({ idle: Beasts.st().idle.n === u, where: Beasts.where(u), act: Beasts.activeUid(1), t: document.querySelector('#idleMenu [data-beast-row="n"]').textContent }), lynx);
  as = evt('hd:beast', 'assign'); await p.click('#idleMenu [data-act=brecall]'); await as; await p.waitForSelector('#idleMenu [data-beast-row="n"].none');
  const H3 = await p.evaluate(() => ({ idle: Beasts.st().idle.n == null })); await p.evaluate(() => IdleMenu.close());
  ok(H0.btn === 'bsend' && /No beast/.test(H0.t) && H1.t === 'North · Send a beast' && H1.n === H1.own, 'an empty idle slot: Beast row with Send; the Send picker lists every owned beast ' + JSON.stringify([H0, H1]));
  ok(H2.idle && H2.where && H2.where.mode === 'idle' && H2.act === null && /Ledge Lynx/.test(H2.t) && /Recall/.test(H2.t) && H3.idle, 'Send puts the Ledge Lynx on North (it leaves its active slot: one assignment at a time), Recall brings it back ' + JSON.stringify(H2));

  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  } catch (e) { console.log('FAIL exception ' + (e && e.stack || e)); fails++; }
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();

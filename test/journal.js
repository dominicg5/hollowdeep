// (Journal, Art's Journal v2 + Fish Book v2 sheets, approved by Dominic 4 Dec 2026) THE JOURNAL TAB: src/journal_data.js + src/journal.js. The Beasts tab is the
// Journal tab; the Beast Book (unchanged) and the Fish Book open from it. Fish Book: 24 tiles, uncaught stay hidden; a caught tile shows record lb, grade pill, World –.
// An entry: hero record, the five grade ranges (Art's weight grades v2), the bar + record marker, the world top-3 empty state. FishFood.seen[sp]: count + first catch.
// Catches are seeded here only (fishing is not built). Waits on the page's own DOM, never on fixed timers.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const N = (t) => String(t).replace(/\u00a0 · \u00a0/g, ' · ');
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }), p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now()); await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function' && typeof Journal !== 'undefined', null, { timeout: 240000 });
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  const ev = async (fn, a) => { const r = await p.evaluate(fn, a); return r === undefined ? r : JSON.parse(N(JSON.stringify(r))); }; // Art's spaced dots read as ' · '
  const imgs = () => p.evaluate(() => Promise.all([...document.querySelectorAll('#view img')].map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; }))))).then(() => p.evaluate(() => { const L = [...document.querySelectorAll('#view img')]; return { n: L.length, bad: L.filter((i) => !(i.naturalWidth > 0)).map((i) => i.getAttribute('src')), x3: L.filter((i) => i.srcset).every((i) => /@3x\.png$/.test(i.currentSrc)) }; }));

  // A. the tab: Journal, Art's icon; it opens the Journal home (two covers + the latest card, empty on a fresh save)
  const A = await ev(() => { const bt = document.querySelector('nav#tabs [data-tab=beasts]'), ic = bt.querySelector('img'); return { lab: bt.textContent.trim(), icon: ic.getAttribute('src'), ok: ic.complete && ic.naturalWidth > 0 }; });
  ok(A.lab === 'Journal' && /tab_journal\.webp$/.test(A.icon) && A.ok, 'the tab reads Journal with Art\'s journal icon ' + JSON.stringify(A));
  await p.click('nav#tabs [data-tab=beasts]', { timeout: 180000 }); await p.waitForSelector('#jnBook [data-page=home]');
  const H = await ev(() => { const q = (s) => document.querySelector(s); return { h2: q('#jnBook .hd h2').textContent, sub: q('#jnBook .hd .sub').textContent, covers: [...document.querySelectorAll('#jnBook .cv')].map((c) => c.querySelector('.tl').textContent + '|' + c.querySelector('.cs').textContent + '|' + c.querySelector('.op').textContent).join(), latest: q('#jnBook .lt').textContent }; });
  ok(H.h2 === 'Journal' && H.sub === 'Two books · beasts and fish' && /^Beast Book\|\d+\/\d+ captured\|Open →,Fish Book\|0\/24 caught\|Open →$/.test(H.covers) && /Nothing caught yet/.test(H.latest), 'Journal home: header, Beast Book + Fish Book covers with counts, the latest card empty on a fresh save ' + JSON.stringify(H));
  const IA = await imgs(); ok(IA.n >= 2 && !IA.bad.length && IA.x3, 'home art loads, 3x on a 3x screen ' + JSON.stringify(IA));

  // B. the Beast Book opens from the Journal unchanged; re-tapping the tab goes back to the Journal home
  await p.click('#jnBook [data-jn=beast]', { timeout: 180000 }); await p.waitForSelector('#bkBook [data-page=cover]');
  const B1 = await ev(() => ({ h2: document.querySelector('#bkBook h2').textContent, rows: document.querySelectorAll('#bkBook .row').length, jn: !!document.getElementById('jnBook'), book: Journal.book }));
  ok(B1.h2 === 'Tether Beasts' && B1.rows === 10 && !B1.jn && B1.book === 'beast', 'the Beast Book opens from the Journal, as it was (cover + 10 chapters) ' + JSON.stringify(B1));
  await p.click('nav#tabs [data-tab=beasts]', { timeout: 180000 }); await p.waitForSelector('#jnBook [data-page=home]'); ok(true, 're-tapping the Journal tab goes back to the Journal home');

  // C. the Fish Book on a fresh save: 24 hidden tiles, nothing about the fish leaks (no names, levels or sites)
  await p.click('#jnBook [data-jn=fish]', { timeout: 180000 }); await p.waitForSelector('#jnBook [data-page=fish]');
  const C = await ev(() => { const g = document.querySelector('#jnBook .grid'), t = [...g.children]; return { h2: document.querySelector('#jnBook .hd h2').textContent, sub: document.querySelector('#jnBook .hd .sub').textContent, back: !!document.querySelector('#jnBook .hd .jnX'), n: t.length, cols: getComputedStyle(g).gridTemplateColumns.split(' ').length, hidden: t.every((x) => x.classList.contains('u') && x.textContent === '???Not caught yet'), leak: FishFood.ids.some((id) => g.textContent.toLowerCase().includes(FishFood.SP[id].name.toLowerCase())) || /lv|level|hollow|ember|hush|mirror/i.test(g.textContent), sil: getComputedStyle(t[0].querySelector('.ic')).filter }; });
  ok(C.h2 === 'Fish Book' && C.sub === '0/24 caught · uncaught stay hidden' && C.back && C.n === 24 && C.cols === 4 && C.hidden && !C.leak && /brightness\(0\)/.test(C.sil), 'Fish Book: back button, 4 columns, 24 hidden tiles (silhouette, ???, Not caught yet), no names / levels / sites ' + JSON.stringify(C));

  // D. catches (seeded here only): the record is the heaviest; seen[sp] counts catches and keeps the first time
  const D = await ev(() => { const c = (sp, w, g, at, m) => FishFood.catchFish({ sp, r: FishFood.SP[sp].rarity, w, g, t: 0.5, L: 1, m, at });
    c('heartfin', 41.3, 'medium', 1764700000000, 'active'); c('heartfin', 89.37, 'colossal', 1764790000000, 'active'); c('heartfin', 12, 'small', 1764800000000, 'idle'); c('pipwing', 1.23, 'medium', 1764795000000, 'idle');
    return { rec: FishFood.record('heartfin'), seen: FishFood.seen('heartfin'), pip: FishFood.seen('pipwing'), none: FishFood.seen('caldersun') }; });
  ok(D.rec.w === 89.37 && D.rec.g === 'colossal' && D.seen.n === 3 && D.seen.first === 1764700000000 && D.pip.n === 1 && D.none === null, 'FishFood: rec keeps the heaviest, seen counts 3 Heartfin with the first-catch time ' + JSON.stringify(D));
  await p.evaluate(() => Journal.open('fish')); await p.waitForSelector('#jnBook .tl2.c');
  const D2 = await ev(() => { const t = (sp) => document.querySelector(`#jnBook .tl2[data-sp=${sp}]`), h = t('heartfin'), pp = t('pipwing');
    return { sub: document.querySelector('#jnBook .hd .sub').textContent, h: [...h.querySelectorAll('span,i')].map((e) => e.textContent).join('|'), pill: h.querySelector('.gp').className, glow: h.classList.contains('glow'), p: [...pp.querySelectorAll('span,i')].map((e) => e.textContent).join('|'), hidden: document.querySelectorAll('#jnBook .tl2.u').length, pillBg: getComputedStyle(h.querySelector('.gp')).backgroundImage }; });
  ok(D2.sub === '2/24 caught · uncaught stay hidden' && D2.h === 'Heartfin|89.4 lb|Colossal|World –' && /g-colossal/.test(D2.glow ? D2.pill : '') && D2.p === 'Pipwing|1.23 lb|Medium|World –' && D2.hidden === 22 && /168, 36, 44/.test(D2.pillBg),
    'caught tiles: name, record lb (2 decimals under 10 lb, 1 above), grade pill in its colour, World – (no backend); the Colossal tile glows ' + JSON.stringify(D2));
  const ID = await imgs(); ok(ID.n === 24 && !ID.bad.length && ID.x3, 'all 24 fish icons load at 3x ' + JSON.stringify(ID));
  const tapU = await ev(() => { document.querySelector('#jnBook .tl2.u').click(); return Journal.book + '|' + Journal.sp; }); ok(tapU === 'fish|null', 'an uncaught tile does not open an entry');

  // E. an entry: hero, the five grade ranges (Art's weight grades v2: Heartfin 8-40.8-69.5-85.9-89.2-90), the bar, the record marker in the Colossal band, the empty world top 3
  await p.click('#jnBook .tl2[data-sp=heartfin]', { timeout: 180000 }); await p.waitForSelector('#jnBook [data-page=entry]');
  const E = await ev(() => { const q = (s) => document.querySelector('#jnBook ' + s), seg = [...document.querySelectorAll('#jnBook .gbar i')].map((i) => i.getBoundingClientRect()), mk = q('.mk').getBoundingClientRect(), mx = mk.left + mk.width / 2;
    return { h2: q('.hd h2').textContent, sub: q('.hd .sub').textContent, hero: [...q('.hero').querySelectorAll('span')].map((e) => e.textContent).join('|'), badge: /badge_hero_colossal@3x\.png$/.test(q('.hero .bdg').getAttribute('src')),
      cols: [...document.querySelectorAll('#jnBook .rg .col')].map((c) => c.textContent).join(','), segs: seg.length, barW: Math.round(seg.reduce((a, r) => a + r.width, 0)), inCol: mx >= seg[4].left - 0.5 && mx <= seg[4].right + 0.5,
      h3: q('.rg h3').textContent, rs: q('.rg .s').textContent, wl: q('.wl').textContent, fake: /#1|#2|#3/.test(q('.wl').textContent) }; });
  ok(E.h2 === 'Heartfin' && E.sub === 'Super Rare · Hollow rim · Fish Book', 'entry header: name, rarity · site · Fish Book ' + JSON.stringify([E.h2, E.sub]));
  ok(/^Your record\|89\.4 lb\|\d+ (Dec|Nov) 2025 · Active\|World –$/.test(E.hero) && E.badge, 'hero: Colossal badge, Your record, weight, date · mode, World – ' + E.hero);
  ok(E.cols === 'Small8–40.81 portion,Medium40.8–69.52 portions,Large69.5–85.94 portions,Trophy85.9–89.27 portions,Colossal89.2–9010 portions' && E.h3 === 'Grade ranges · this species · lb' && E.rs === 'Size within Heartfin’s own 8–90 lb range. Bigger grades are rarer.',
    'grade ranges match Art\'s weight grades v2 (lb + portions 1/2/4/7/10) ' + E.cols);
  ok(E.segs === 5 && E.barW >= 312 && E.barW <= 316 && E.inCol, 'the bar has five segments and the record marker sits in the Colossal band ' + JSON.stringify({ segs: E.segs, w: E.barW, inCol: E.inCol }));
  ok(/World largest · Heartfin/.test(E.wl) && /World ranks coming soon/.test(E.wl) && /Your rank\s+World –/.test(E.wl) && !E.fake, 'world top 3: an empty state, no fake names or ranks ' + E.wl);
  const IE = await imgs(); ok(!IE.bad.length && IE.x3, 'entry art loads at 3x ' + JSON.stringify(IE));
  // every species: the ranges come straight from FISH_FOOD (min / max / GRADES)
  const R = await ev(() => FishFood.ids.every((id) => { const B = Journal.bands(id), d = FishFood.SP[id]; return B.length === 5 && B[0].lo === d.min && Math.abs(B[4].hi - d.max) < 1e-9 && B.map((b) => b.portions).join() === '1,2,4,7,10'; }));
  ok(R, 'every species: five bands from its FISH_FOOD min-max, portions 1/2/4/7/10');

  // F. back: entry -> Fish Book -> Journal home; the home's latest card shows the newest record
  await p.click('#jnBook .hd .jnX', { timeout: 180000 }); await p.waitForSelector('#jnBook [data-page=fish]'); await p.click('#jnBook .hd .jnX', { timeout: 180000 }); await p.waitForSelector('#jnBook [data-page=home]');
  const F = await ev(() => ({ lt: document.querySelector('#jnBook .lt').textContent, fish: document.querySelector('#jnBook .cv.fish .cs').textContent }));
  ok(/Latest in the Fish BookPipwing · 1\.23 lbWorld – · /.test(F.lt) && F.fish === '2/24 caught', 'back buttons walk entry -> Fish Book -> Journal; latest = the newest record ' + JSON.stringify(F));
  await p.click('#jnBook .lt', { timeout: 180000 }); await p.waitForSelector('#jnBook [data-page=entry][data-sp=pipwing]'); ok(true, 'the latest card opens that fish\'s entry');

  // G. an older save (a record, no seen) gains seen[sp] on migrate
  const G = await ev(() => { const s = { fishFood: { v: 1, rec: { veilfin: { w: 2.1, g: 'medium', L: 1, m: 'active', at: 1764000000000, r: 'common' } }, stringer: [] } }; FishFood.migrate(s); return s.fishFood.seen; });
  ok(G && G.veilfin && G.veilfin.n === 1 && G.veilfin.first === 1764000000000 && Object.keys(G).length === 1, 'migrate: an older record gains seen[sp] ' + JSON.stringify(G));
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  } catch (e) { ok(false, 'threw: ' + e.message); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})();

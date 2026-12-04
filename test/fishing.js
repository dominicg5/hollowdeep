// FISHING skill (src/fishing.js, FISHING_CFG in src/fishing_data.js, Skills 'fishing'; Dominic 4 Dec 2026). The shared Skills curve; fish gate by Fishing level and site, rods only set speed
// (a Twig x1.00 without ROD_CFG); XP = base x (1 + 3 t^10) (Art v2); lures_v3 rarity, idle Rare / Super at 1/4; the active beat clock; the idle timer mode with grouped away stacks and the 72 h cap;
// the Fish Book data (records, seen); no visible UI. The idle clock is driven by hand (IdleCombat.hold(true) + pulse / settle). Waits on game state, never on fixed delays.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: process.env.SHOT ? 2 : 1 })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => !!window.HD_READY && typeof S !== 'undefined' && S && typeof Fishing !== 'undefined' && typeof IdleCombat !== 'undefined', null, { timeout: 180000 });
  await p.evaluate(() => { window.TOASTS = []; const t0 = window.toast; window.toast = function (m) { TOASTS.push(String(m)); try { return t0.apply(this, arguments); } catch (e) {} }; IdleCombat.hold(true); });

  // ---- data + Skills wiring
  const D = await p.evaluate(() => { const C = FISHING_CFG, ff = {}; for (const r of FISH_FOOD.FISH) ff[r[0]] = r[3];
    return { n: C.FISH.length, same: C.FISH.every((r) => ff[r[0]] === r[2]), sites: Object.keys(C.SITES).every((k) => !!FishSites.get(k)) && C.FISH.every((r) => !!C.SITES[r[1]]),
      keys: Skills.SKILL_KEYS.includes('fishing'), book: Skills.BOOK_KEYS.includes('fishing'), name: Skills.NAMES.fishing, icon: Skills.SKILL_ICONS.fishing,
      lv35: (S.skills.fishing = Skills.xpToReach(35), Skills.level('fishing')), lv1: (S.skills.fishing = 0, Skills.level('fishing')), curve: Skills.xpToReach(40) };
  });
  ok(D.n === 24 && D.same && D.sites, 'FISHING_CFG: 24 fish, rarity matches FISH_FOOD, every site is a live FishSites id');
  ok(D.keys && D.name === 'Fishing' && D.icon === 'skill:fishing' && D.lv35 === 35 && D.lv1 === 1 && Math.round(D.curve) === 306325, "Skills: key 'fishing' named Fishing on the shared curve (xpToReach(40) = 306,325), icon hook skill:fishing");
  ok(!D.book, 'the Skills screen row stays off until Art draws the icon (BOOK_ROW false)');

  // ---- XP by size (Art v2 examples) and the unlock list
  const X = await p.evaluate(() => ({ base: ['pipwing', 'brasswing', 'shardmaw', 'heartfin', 'caldersun'].map((s) => Skills.fishBase(s)), lo: Skills.fishXp('pipwing', 0), hi: Skills.fishXp('pipwing', 1),
    ex: [Math.round(Skills.fishXp('pipwing', 0.97)), Math.round(Skills.fishXp('shardmaw', 0.85)), Math.round(Skills.fishXp('caldersun', 0.575))],
    E: Skills.unlockEntries('fishing').reduce((o, e) => { o[e.kind] = (o[e.kind] || 0) + 1; return o; }, {}), next: Skills.nextUnlock('fishing', 1).next, nx15: Skills.nextUnlock('fishing', 14).next }));
  ok(JSON.stringify(X.base) === '[45,260,320,650,1150]' && X.lo === 45 && X.hi === 180 && JSON.stringify(X.ex) === '[145,509,1164]', 'XP = base x (1 + 3 t^10): base 45 / 260 / 320 / 650 / 1,150; Pipwing 45 at t 0, 180 at the max; Art examples 145 / 509 / 1,164 ' + JSON.stringify(X));
  ok(X.E.fish === 24 && X.E.site === 4 && X.E.lure === 10 && X.E.use === 9 && X.next && X.next.level === 2 && X.next.name === 'Glowlure' && X.nx15.level === 15, "unlockEntries('fishing'): 24 fish, 4 sites, 10 lures, 9 rods; next at Lv 1 is Glowlure (2) " + JSON.stringify(X.E));
  const T = await p.evaluate(() => { TOASTS.length = 0; S.skills.fishing = Skills.xpToReach(7); Skills.awardFish({ sp: 'pipwing', t: 0, xp: Skills.xpToReach(8) - Skills.xpToReach(7) + 1 }); return TOASTS.slice(); });
  ok(T.some((m) => /Fishing level 8/.test(m) && /Hushwing/.test(m) && /Hushwood/.test(m) && /unlocked/.test(m)), 'level-up toast carries the unlock tail (Lv 8: Hushwing, Hushwood) ' + JSON.stringify(T));

  // ---- gates: sites by level, fish by level, rods never gate
  const G = await p.evaluate(() => { const F = Fishing, at = (L) => (S.skills.fishing = Skills.xpToReach(L)); at(7); const hw7 = F.canCast('hushwood'); at(8); const hw8 = F.canCast('hushwood'); const em = F.canCast('emberwound'); at(18); const em18 = F.canCast('emberwound');
    let s = 99; const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }, bad = [], tally = {};
    for (const L of [1, 5, 12, 16, 30]) for (let i = 0; i < 3000; i++) { const q = F.pick('hollow_rim', { level: L, rnd, mode: 'active' }); if (F.ROW[q.sp].level > L) bad.push(q.sp + '@' + L); if (L === 1) tally[q.sp] = 1; }
    const r11 = F.tierOdds('mirrorlake_docks', 11, 'active'), r12 = F.tierOdds('mirrorlake_docks', 12, 'active'), rim40 = F.tierOdds('hollow_rim', 40, 'active'), idle40 = F.tierOdds('hollow_rim', 40, 'idle'), hush = F.tierOdds('hushwood', 30, 'active');
    return { hw7, hw8, em, em18, bad: bad.slice(0, 5), only1: Object.keys(tally), r11, r12, rim40, idle40, hush, rod: F.rod(), c1: F.cycle(1), c37: F.cycle(3.7), beats: F.beats(1).map((x) => x.id + ':' + x.s.toFixed(1)).join(',') }; });
  ok(!G.hw7.ok && G.hw7.why === 'level' && G.hw7.need === 8 && G.hw8.ok && !G.em.ok && G.em.need === 18 && G.em18.ok, 'site locks: Hushwood Lv 8, Emberwound Lv 18 (Hollow rim and Mirrorlake Docks Lv 1)');
  ok(G.bad.length === 0 && JSON.stringify(G.only1) === '["pipwing"]', 'below its level a fish never bites (15,000 seeded casts); at Lv 1 the rim gives only Pipwing ' + G.bad.join(','));
  ok(G.r11.rare === 0 && Math.abs(G.r12.rare - 0.008) < 1e-9 && Math.abs(G.rim40.rare - 0.008) < 1e-9 && Math.abs(G.rim40.super - 0.0025) < 1e-9 && Math.abs(G.idle40.rare - 0.002) < 1e-9 && Math.abs(G.idle40.super - 0.000625) < 1e-9 && G.hush.rare === 0 && G.hush.super === 0,
    'rarity (lures_v3, Thread Fly): Rare 0.80% / Super 0.25% active, 1/4 idle; Rare from Lv 12; a site with no Rare / Super rolls Common ' + JSON.stringify([G.r12, G.idle40]));
  ok(G.rod.ok && G.rod.stub && G.rod.speed === 1 && Math.abs(G.c1 - 30) < 1e-9 && Math.abs(G.c37 - 30 / 3.7) < 1e-9 && G.beats === 'cast:1.5,wait:22.2,bite:0.8,reel:3.0,reveal:2.5', 'rod hook: no ROD_CFG = Twig x1.00; 30 s cycle (Ember Onyx 8.1 s), only the wait shrinks ' + G.beats);

  // ---- lures (rarity only; bait / charged wait for Cooking / Runecraft)
  const Lu = await p.evaluate(() => { S.skills.fishing = Skills.xpToReach(20); return { chum: Fishing.setLure('chum_bait'), long: Fishing.setLure('longshot'), jig: Fishing.setLure('needle_jig'), now: Fishing.lure(), back: Fishing.setLure('thread_fly').ok }; });
  ok(Lu.chum.why === 'soon' && Lu.long.why === 'level' && Lu.long.need === 24 && Lu.jig.ok && Lu.now === 'needle_jig' && Lu.back, 'lures: Chum Bait needs Cooking, Longshot Lv 24, Needle Jig at 20 is set');

  // ---- the Colossal tail (Art v2): seeded rolls; the exact max
  const Tl = await p.evaluate(() => { let s = 7; const r = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; let sum = 0, half = 0, n = 20000;
    for (let i = 0; i < n; i++) { const v = FishFood.tailS(r); sum += v; if (v >= 0.5) half++; }
    const seq = [0.99999999, 1 - 1e-9], it = () => seq.shift(); const mx = FishFood.roll('heartfin', { level: 1, rnd: it });
    const seq2 = [0.99999999, 0.3], c2 = FishFood.roll('heartfin', { level: 1, rnd: () => seq2.shift() });
    return { mean: sum / n, half, mx: [mx.g, mx.w, !!mx.max, mx.t], c2: [c2.g, c2.w, !!c2.max], fmt: [FishFood.fmtW(1.98123), FishFood.fmtW(89.2345)] }; });
  ok(Math.abs(Tl.mean - 1 / 17) < 0.004 && Tl.half <= 12 && Tl.mx[0] === 'colossal' && Tl.mx[1] === 90 && Tl.mx[2] && Tl.mx[3] === 1 && Tl.c2[0] === 'colossal' && Tl.c2[1] >= 89.18 && Tl.c2[1] < 90 && !Tl.c2[2],
    'Colossal tail: s = -ln(U)/17 (mean ' + Tl.mean.toFixed(4) + '), a true max is the species max with a MAX flag; a typical Colossal sits just above the floor ' + JSON.stringify([Tl.mx, Tl.c2]));
  ok(Tl.fmt[0] === '1.98' && Tl.fmt[1] === '89.2', 'weights shown with two decimals under 10 lb, one from 10 lb ' + Tl.fmt.join(' / '));

  // ---- active: the beat clock lands one catch a cycle; XP paid; stringer, record, seen; leaving the spot stops it
  const Ac = await p.evaluate(() => { S.skills.fishing = Skills.xpToReach(5); const ev = []; const h = (e) => ev.push(e.detail.phase); window.addEventListener('hd:fishing', h); const x0 = S.skills.fishing, n0 = FishFood.count();
    const far = Fishing.startActive('hollow_rim'); const r = Fishing.startActive('hollow_rim', { anywhere: true }); for (let i = 0; i < 15; i++) Fishing.step(2); const a = Fishing.active(); Fishing.stopActive(); window.removeEventListener('hd:fishing', h);
    const st = FishFood.st(), last = st.stringer[st.stringer.length - 1]; return { far: far.why, ok: r.ok, casts: a.casts, dx: S.skills.fishing - x0, dn: FishFood.count() - n0, phases: [...new Set(ev)].join(','), fish: last && { sp: last.sp, m: last.m }, rec: !!FishFood.record(last.sp), seen: FishFood.seen(last.sp), on: !!Fishing.active(), xpWant: Math.round(Skills.fishXp(last.sp, last.t)) }; });
  ok(Ac.far === 'far' && Ac.ok && Ac.casts === 1 && Ac.dn === 1 && Ac.dx === Ac.xpWant && Ac.dx >= 45 && Ac.fish.m === 'active' && Ac.rec && Ac.seen.n >= 1 && !Ac.on, 'active: away from a site it will not start; 30 s of beats land 1 catch on the stringer with its record, seen count and XP ' + JSON.stringify(Ac));
  ok(Ac.phases.startsWith('cast,wait,bite,reel,reveal'), 'active beats fire in order: ' + Ac.phases);

  // ---- idle: the timer mode, online batches one fish each, away = grouped stacks with the 72 h cap, XP as rate x hours
  const Id = await p.evaluate(() => { S.skills.fishing = Skills.xpToReach(20); S.idle = { v: 1, main: null, last: null }; const em = Fishing.startIdle('emberwound'); S.skills.fishing = Skills.xpToReach(12);
    const lock = Fishing.startIdle('emberwound'); S.skills.fishing = Skills.xpToReach(20); const r = Fishing.startIdle('hollow_rim'), m = IdleCombat.main(), sl = LumenCircle.slot('c');
    const t0 = m.at, n0 = FishFood.count(), e0 = FishFood.st().stringer.length; IdleCombat.pulse(t0 + 60000); const on = { dn: FishFood.count() - n0, de: FishFood.st().stringer.length - e0 };
    const rate = Fishing.rate(m, true), x0 = S.skills.fishing, n1 = FishFood.count(), e1 = FishFood.st().stringer.length; const L = IdleCombat.settle(100 * 3600e3);
    const dx = S.skills.fishing - x0, dn = FishFood.count() - n1, de = FishFood.st().stringer.length - e1, stacks = FishFood.st().stringer.slice(e1);
    const out = { em: em.ok, lock: lock.why, need: lock.need, ok: r.ok, mode: m.mode, task: sl && sl.task, lockIn: IdleCombat.lockedIn(), on, rate: { castsH: rate.castsH, xpH: Math.round(rate.xpH) }, L: L && { ms: L.ms, fish: L.ext && L.ext.fish ? L.ext.fish.common + L.ext.fish.rare + L.ext.fish.super : -1, mode: L.mode, xp: L.xp }, dx, dn, de, stack: stacks.find((q) => q.n > 1) || null, lvl: Skills.level('fishing') };
    Fishing.stopIdle('quiet'); out.after = IdleCombat.main(); return out; });
  console.log(JSON.stringify(Id));
  ok(Id.lock === 'level' && Id.need === 18 && Id.ok && Id.mode === 'fishing' && Id.task === 'idle:fish:hollow_rim' && Id.lockIn === 'fishing', 'idle: Emberwound locked under Lv 18; the rim starts on the centre slot (idle:fish:hollow_rim), lockedIn = fishing');
  ok(Id.on.dn === 2 && Id.on.de === 2, 'online: 60 s of the timer = 2 casts on a Twig, two single fish on the stringer');
  ok(Id.L && Id.L.ms === 72 * 3600e3 && Id.L.mode === 'fishing' && Id.dn === 72 * 120 && Id.L.fish === Id.dn && Id.de < 120 && Id.stack && Id.stack.n > 1 && Id.stack.wSum > 0,
    `away: 100 h pays the 72 h cap = ${Id.dn} casts as ${Id.de} grouped stacks (one entry per species + rarity + grade)`);
  ok(Math.abs(Id.dx - Id.rate.xpH * 72) / (Id.rate.xpH * 72) < 0.05 && Id.dx === Id.L.xp, `away XP ${Id.dx} = rate ${Id.rate.xpH}/h x 72 h (within 5%), same XP per hour as active`);
  ok(Id.after === null, 'stopIdle clears the idle main');

  // ---- the Fish Book data: records (stored precision, MAX flag), seen counts, uncaught
  const Fb = await p.evaluate(() => { const seen = FishFood.seenAll(), rec = FishFood.record('pipwing'); return { caught: Object.keys(seen).length, unc: FishFood.ids.filter((k) => !seen[k]).length, recW: rec && rec.w, n: seen.pipwing && seen.pipwing.n }; });
  ok(Fb.caught > 0 && Fb.caught + Fb.unc === 24 && Fb.n > 1 && Fb.recW > 0, 'Fish Book data: seen counts per species (a stack counts its n), records, uncaught = the rest ' + JSON.stringify(Fb));

  // ---- docks fish the rim; where() reads her spot
  const W = await p.evaluate(() => { const sp = FishSites.stand('hushwood', 8)[0], w = Fishing.where(sp.x, sp.y), far = Fishing.where(0, 0); let dock = 'skip';
    try { const D = FishDocks.list(); if (D && D.length) { const q = FishDocks.world(D[0], 22, 0); dock = FishDocks.deckAt(q[0], q[2]) != null ? Fishing.where(q[0], q[2]) : 'nodeck'; } } catch (e) { dock = 'err ' + e.message; } return { w, far, dock }; });
  ok(W.w && W.w.site === 'hushwood' && !W.far && (W.dock === 'skip' || (W.dock && W.dock.site === 'hollow_rim' && W.dock.dock === 0)), 'where(): a Hushwood lip spot is Hushwood; open ground is none; a Hollow dock deck fishes the rim ' + JSON.stringify(W.dock));

  // ---- catch reveal (Art's clips, FISH_REVEAL_CFG): active catches only; never a wrong baked number; muted + playsinline; only the shown fish loads; intro then loop until tapped
  const Rv = await p.evaluate(async () => { const C = FISH_REVEAL_CFG, ff = {}; for (const r of FISH_FOOD.FISH) ff[r[0]] = r[3];
    const rows = C.SAMPLE.length === 24 && FishFood.ids.every((k) => !!FishReveal.sample(k)) && C.SAMPLE.every((r) => ff[r[0]] === r[1]);
    const heads = await Promise.all(C.SAMPLE.flatMap((r) => { const u = FishReveal.src(r[0]); return [u.intro, u.loop].map((x) => fetch(x, { method: 'HEAD' }).then((q) => q.ok && /mp4/.test(q.headers.get('content-type') || '')).catch(() => false)); }));
    const H = { sp: 'heartfin', r: 'super', g: 'colossal', w: 89.2, t: 0.9906 };
    const can = [FishReveal.canShow(H).ok, FishReveal.canShow(Object.assign({}, H, { w: 89.3 })).why, FishReveal.canShow(Object.assign({}, H, { g: 'trophy' })).why, FishReveal.canShow({ sp: 'nope' }).why];
    window.dispatchEvent(new CustomEvent('hd:fishcatch', { detail: { fish: H, mode: 'idle' } })); const idleOpen = !!document.getElementById('fishReveal');
    S.skills.fishing = Skills.xpToReach(5); const real = Fishing.castOne('hollow_rim', { mode: 'active', noXp: true }), realWhy = FishReveal.canShow(real.fish).why, realOpen = !!FishReveal.open();
    return { rows, files: heads.filter(Boolean).length, can, idleOpen, realWhy, realOpen }; });
  ok(Rv.rows && Rv.files === 48, 'reveal data: 24 fish, rarity as FISH_FOOD, all 48 clips served as video/mp4 (' + Rv.files + ')');
  ok(Rv.can[0] === true && Rv.can[1] === 'baked' && Rv.can[2] === 'baked' && Rv.can[3] === 'noclip' && !Rv.idleOpen && !Rv.realOpen && (Rv.realWhy === 'baked' || Rv.realWhy === undefined),
    "the baked card text guard: only Art's exact card catch reveals (89.2 lb Colossal Super Heartfin); 89.3 lb or another grade lands silently; idle catches never reveal " + JSON.stringify(Rv));
  await p.evaluate(() => { window.REV = []; window.addEventListener('hd:fishreveal', (e) => REV.push(e.detail.phase + ':' + (e.detail.why || ''))); window.dispatchEvent(new CustomEvent('hd:fishcatch', { detail: { fish: { sp: 'heartfin', r: 'super', g: 'colossal', w: 89.2, t: 0.9906 }, mode: 'active' } }));
    const el = document.getElementById('fishReveal'); el && el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); });
  const V0 = await p.evaluate(() => { const vs = [...document.querySelectorAll('video')]; return { open: !!document.getElementById('fishReveal'), n: vs.length, src: vs.map((v) => v.getAttribute('src')), attrs: vs.every((v) => v.muted && v.playsInline && v.hasAttribute('playsinline') && v.hasAttribute('webkit-playsinline') && v.hasAttribute('muted')), loop: vs.map((v) => v.loop) }; });
  ok(V0.open && V0.n === 2 && V0.src.every((u) => /fish_reveal\/heartfin\/reveal(_loop)?\.mp4/.test(u)) && V0.attrs && JSON.stringify(V0.loop) === '[true,false]', 'an active catch opens the reveal: 2 muted playsinline videos, both Heartfin (nothing else loads); a tap during the intro is ignored ' + JSON.stringify(V0.src));
  let looped = true; try { await p.waitForFunction(() => REV.includes('loop:'), null, { timeout: 60000 }); } catch (e) { looped = false; }
  await p.waitForTimeout(1200); // mid-loop (Art's still: a Colossal Heartfin mid-loop)
  const V1 = await p.evaluate(() => { const [b, a] = [...document.querySelectorAll('#fishReveal video')]; return { a: { ended: a.ended, vis: a.style.visibility }, b: { paused: b.paused, t: b.currentTime, vis: b.style.visibility, w: b.videoWidth, h: b.videoHeight }, ev: REV.slice() }; });
  if (process.env.SHOT && looped) await p.screenshot({ path: process.env.SHOT, type: 'jpeg', quality: 90 });
  ok(looped && V1.a.ended && V1.a.vis === 'hidden' && !V1.b.paused && V1.b.t > 0 && V1.b.vis === 'visible' && V1.b.w === 540 && V1.b.h === 1120 && !V1.ev.some((x) => /fail/.test(x)), 'reveal.mp4 plays to its end, then reveal_loop.mp4 loops (540x1120, no autoplay failure) ' + JSON.stringify(V1));
  const V2 = await p.evaluate(() => { document.getElementById('fishReveal').dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); return { open: !!document.getElementById('fishReveal'), vids: document.querySelectorAll('video').length, ev: REV.slice() }; });
  ok(!V2.open && V2.vids === 0 && V2.ev.join(',') === 'intro:,loop:,close:tap', 'a tap after the intro closes it and drops both videos ' + V2.ev.join(','));

  // ---- no visible UI of ours
  const U = await p.evaluate(() => ({ dom: [...document.querySelectorAll('[id*=fish i],[class*=fish i],[data-fish]')].map((e) => e.id || e.className).slice(0, 5), txt: (() => { const tb = document.getElementById('toasts'), was = tb ? tb.style.display : null; if (tb) tb.style.display = 'none'; const m = (document.body.innerText || '').match(/Fishing (level|Lv)|Stringer|Food Pouch/); if (tb) tb.style.display = was; return m ? m[0] : false; })() }));
  ok(U.dom.length === 0 && !U.txt, 'no fishing screen, button or label in the page (toasts aside) ' + JSON.stringify(U));
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 2).join(' | '));
  console.log(fails ? fails + ' FAILED' : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})();

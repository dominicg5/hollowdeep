// Alchemy (design: /workspace/mia/design/alchemy/alchemy_layout_v8.md, catalog v3, placement v2). Part 1 (node): Art's v8 upkeep sim run against the ported game module (src/alchemy_upkeep.js, ALCHEMY_UPKEEP_CFG).
// Part 2 (browser): data + Skills row + icons, the lantern (cap, net, strained), placement + casting on the map, making (inputs, timer, quality, XP), drinking a buff into playerStats, coating a sword (charges spent on a swing),
// creature drops (kill + idle batch, Art's drop icons), anchors, the Alchemy Book + summon flow (no She / He text), time away dropping the circles. One run; no stills.
const { chromium } = require('playwright-core'), { execFileSync } = require('child_process'), path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
// ---- part 1: the v8 sim against the game module
{ let out = ''; try { out = execFileSync(process.execPath, [path.join(__dirname, 'alchemy_upkeep_sim.js'), '--quiet'], { encoding: 'utf8' }); } catch (e) { out = String(e.stdout || ''); }
  const pass = (out.match(/^PASS/gm) || []).length, fail = (out.match(/^FAIL/gm) || []).length; ok(pass >= 100 && fail === 0, `v8 upkeep sim on src/alchemy_upkeep.js: ${pass} pass, ${fail} fail`); if (fail) console.log(out.split('\n').filter((l) => /^FAIL/.test(l)).join('\n')); }
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); const miss = []; p.on('response', (r) => { if (r.status() >= 400 && /alchemy/.test(r.url())) miss.push(r.status() + ' ' + r.url().replace(/^https?:\/\/[^/]+\//, '')); });
    await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => !!window.HD_READY && typeof S !== 'undefined' && S && typeof Alchemy !== 'undefined' && typeof Craft !== 'undefined' && typeof FishDocks !== 'undefined', null, { timeout: 240000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} try { FirstGoal.dismiss(); } catch (e) {} try { IdleCombat.hold(true); } catch (e) {}
      const H = window.H = { ev: [], toasts: [] }; window.addEventListener('hd:alchemy', (e) => H.ev.push(e.detail)); const t0 = window.toast; window.toast = (m) => { H.toasts.push(String(m)); try { t0 && t0(m); } catch (e) {} };
      H.lv = (k, L) => { S.skills[k] = Skills.xpToReach(L); };
      H.stack = (sp, r, n) => { const w = FishFood.SP[sp].min; FishFood.catchStack({ id: 0, sp, r, g: 'small', n, w, wSum: w * n, t: 0, L: 1, m: 'active', at: Date.now() }, { quiet: true }); };
      H.until = (fn, ms) => new Promise((res, rej) => { const t0 = performance.now(), f = () => { let v; try { v = fn(); } catch (e) { v = false; } if (v) return res(v); if (performance.now() - t0 > (ms || 20000)) return rej(new Error('timeout ' + fn)); setTimeout(f, 50); }; f(); }); });

    // ---- data, Skills row, migration, icons
    const D = await p.evaluate(() => { const o = {}; o.n = ALCHEMY_RECIPES.length; o.icons = ALCHEMY_RECIPES.filter((r) => ALCHEMY_ICON_FILES[r.id]).length; o.drops = ALCHEMY_DROPS.length;
      delete S.skills.alchemy; delete S.alchemy; Skills.migrate(); o.xp0 = Skills.xp('alchemy'); o.st = Alchemy.st(); o.keys = Skills.BOOK_KEYS.slice(); o.ss = Skills.skillState('alchemy'); o.nu = Skills.nextUnlock('alchemy', 1).next;
      o.skIcon = SKILL_SCREEN_CFG.itemSrc(o.ss.icon); o.alcSrc = SKILL_SCREEN_CFG.itemSrc('alc:health_potion_i'); o.ico = itemIco('alc:attack_potion_i+f'); o.dropIco = itemIco('drop:spores'); o.dropSrc = SKILL_SCREEN_CFG.itemSrc('drop:spores'); o.food = { fry: Alchemy.iconSrc('glow_fry'), skewer: Alchemy.iconSrc('glow_skewer'), tin: Alchemy.iconSrc('glow_tin_cut'), copper: Alchemy.iconSrc('glow_copper_cut'), lumen: Alchemy.iconSrc('glow_lumen_cut'), gleam: Alchemy.iconSrc('glow_gleam_steak'), feast: Alchemy.iconSrc('glow_calder_feast') }; o.names = ALCHEMY_RECIPES.map((r) => r.n).join('|'); return o; });
    ok(D.n === 116 && D.icons === 116 && D.drops === 44, `catalog v3: ${D.n} recipes, ${D.icons} with Art's icons, ${D.drops} creature drops`);
    ok(D.xp0 === 0 && D.st.v === 1 && D.st.lum === 20 && D.keys.includes('alchemy') && D.ss.name === 'Alchemy' && D.skIcon === 'assets/ui/items/skill__alchemy.png' && D.nu && /^alc:/.test(D.nu.id), 'migration: Lv 1, a full 20 u lantern; Skills row with Art\'s skill icon and the next unlock ' + JSON.stringify([D.st.lum, D.nu && D.nu.name]));
    ok(/assets\/ui\/alchemy\/items\/health_potion_i\.webp/.test(D.alcSrc) && /attack_potion_i\.webp/.test(D.ico) && /badge_fine/.test(D.ico) && /spores\.webp/.test(D.dropIco) && /spores\.webp/.test(D.dropSrc), 'icons: Art\'s item icons (Fine badge), Art\'s creature drop icons');
    ok(!/delver/i.test(D.names), 'no "Delver" in recipe names');
    ok(/lanternbite\.webp$/.test(D.food.fry) && /glow_skewer\.webp$/.test(D.food.skewer) && /tinglow_cut\.webp$/.test(D.food.tin) && /copperglow_cut\.webp$/.test(D.food.copper) && /bright_cut\.webp$/.test(D.food.lumen) && /gleam_ration\.webp$/.test(D.food.gleam) && /calder_glow_feast\.webp$/.test(D.food.feast), 'Lumen food icons map by base dish (Dock Fry → lanternbite … Calder Feast → calder_glow_feast)');

    // ---- the lantern numbers (layout v8 §4) at Lv 30
    const N = await p.evaluate(() => { H.lv('alchemy', 30); const o = { cap: Alchemy.cap(), net0: Alchemy.net([]) }; o.pot = AlchemyUpkeep.potency(30); return o; });
    ok(N.cap === Math.round(20 + 2.5 * 29 + 0.025 * 29 * 29) && Math.abs(N.net0 - 0.1 * N.pot) < 1e-6, `Lv 30: cap ${N.cap} u, nothing running refills the 0.10 u floor x potency (${N.net0.toFixed(3)}/min)`);

    // ---- a castable spot on the map near the first dock; she stands in it
    const P = await p.evaluate(async () => { const d = FishDocks.list()[0]; let q = FishDocks.world(d, -30, 0, 0); Explore.enter(q[0], q[2], { d: 12, tilt: 0.3, az: 1.2, face: Math.atan2(d.Ux, d.Uy) }); for (let i = 0; i < 10; i++) Explore.tick(1 / 30);
      const h = Explore.here(), w = Explore.WS || 6.35, r = Alchemy.radiusM('craft'); let spot = null;
      for (let R = 0; R <= 80 && !spot; R += 4) for (let a = 0; a < 16 && !spot; a++) { const x = h[0] + Math.cos(a / 16 * 6.283) * R * w, y = h[1] + Math.sin(a / 16 * 6.283) * R * w; if (Alchemy.check('craft', x, y, r) === 'ok') spot = { x, y }; }
      if (!spot) return { spot: null }; Explore.enter(spot.x, spot.y, { d: 12, tilt: 0.3, az: 1.2, face: 0 }); for (let i = 0; i < 10; i++) Explore.tick(1 / 30); const hh = Explore.here(); spot.x = hh[0]; spot.y = hh[1];
      const o = { spot, r, ledge: (() => { const s0 = CharView.st.home; CharView.st.home = true; const k = Alchemy.check('craft', spot.x, spot.y, r); CharView.st.home = s0; return k; })() }; return o; });
    ok(!!P.spot && Math.abs(P.r - 1.45) < 0.01 && P.ledge === 'scene', `placement: found open ground; the Lv 30 look is ${P.r.toFixed(2)} m; refused on the Ledge (${P.ledge})`);

    // ---- cast + make: Tin Vial (ore), then Attack Potion I (vial + raw fish + drop), Fine in a Bound circle; drain, item XP
    const M = await p.evaluate(async (sp) => { const o = {}; S.alchemy.lum = Alchemy.cap(); Craft.add('bag', 'ore:tin', 3); Alchemy.dismiss('craft');
      o.ranks = Alchemy.castRanks('craft', Alchemy.recipe('tin_vial')); o.pre = Alchemy.preview('craft', 'tin_vial', 0);
      o.cast = Alchemy.cast('craft', { rid: 'tin_vial', cast: 1, x: sp.x, y: sp.y });
      const cq = Alchemy.circle('craft'); if (cq) { Explore.enter(cq.x, cq.y, { d: 12, tilt: 0.3, az: 1.2, face: 0 }); for (let i = 0; i < 8; i++) Explore.tick(1 / 30); }
      o.inC = Alchemy.inCircle('craft'); o.net = Alchemy.net([]); o.drain = Alchemy.drainOf(Alchemy.circle('craft'));
      const xp0 = Skills.xp('alchemy'); o.mk = Alchemy.make('tin_vial'); o.started = !!(o.mk && o.mk.ok && Alchemy.making()); Alchemy.stop();
      o.made = Alchemy.makeOne('tin_vial'); o.vial = Craft.get('bag', 'alc:tin_vial'); o.xp1 = Skills.xp('alchemy') - xp0;
      Alchemy.registerAll(); Craft.add('bag', 'drop:ichor', 1); H.stack('veilfin', 'common', 1); H.lv('cooking', 99); o.sel = Alchemy.select('attack_potion_i'); o.blk = Alchemy.blocked('attack_potion_i');
      o.mk2 = { ok: !!Alchemy.makeOne('attack_potion_i') }; o.pot = Craft.get('bag', 'alc:attack_potion_i+f'); o.vialAfter = Craft.get('bag', 'alc:tin_vial');
      for (let i = 0; i < 20; i++) Explore.tick(1 / 30); o.world = AlchemyWorld.state(); return o; }, P.spot);
    ok(M.ranks.join() === '0,1' && M.pre.off > 0 && M.cast.ok && M.inC, `cast: Tin Vial may be cast Chalk or Bound (Chalk matched -${M.pre.off}%); a Bound circle is lit and she stands in it`);
    ok(M.net < 0 && Math.abs(M.net - Math.min(0, N.net0 - M.drain)) < 1e-6, `net with one circle = min(0, refill - drain) = ${M.net.toFixed(3)}/min (drain ${M.drain.toFixed(3)})`);
    ok(M.mk.ok && M.started && M.made && M.vial >= 1 && M.xp1 > 0, `make: a Tin Vial from tin ore (Cooking's timer starts, then one vial), +${M.xp1} Alchemy XP`);
    ok(M.mk2.ok && M.pot === 1 && M.vialAfter === M.vial - 1, 'Attack Potion I (vial + raw Veilfin from the Stringer + Ichor) comes out Fine in a Bound circle ' + JSON.stringify([M.blk, M.mk2]));
    ok(M.world.some((w) => w.role === 'craft' && w.op > 0.5), 'the craft circle is drawn on the map (Art\'s Bound circle, draped) ' + JSON.stringify(M.world));

    // ---- drink: the buff reaches playerStats (Fine 1.5x duration); coat a sword in the Coat circle, a swing spends a charge
    const U = await p.evaluate((sp) => { const o = {}; const s0 = Combat.playerStats().str; o.use = Alchemy.use('alc:attack_potion_i+f'); o.dStr = Combat.playerStats().str - s0; const b = S.alchemy.buffs.attack_potion; o.mins = b ? (b.until - Date.now()) / 60000 : 0;
      Alchemy.ensureItem('alc:poison_coating_i'); Craft.add('bag', 'alc:poison_coating_i', 2); o.away = Alchemy.applyCoat('alc:poison_coating_i', 'L');
      o.cc = Alchemy.cast('coat', { rid: 'poison_coating_i', x: sp.x, y: sp.y }); o.coat = Alchemy.applyCoat('alc:poison_coating_i', 'L'); o.n0 = S.alchemy.coat.L && S.alchemy.coat.L.n;
      o.strained = Alchemy.strained(); o.d = { craft: Alchemy.drainOf(Alchemy.circle('craft')), coat: Alchemy.drainOf(Alchemy.circle('coat')) };
      const r = Combat.rollDamage(Object.assign(Combat.playerStats(), { acc: 1e6 }), { def: 0, rng: () => 0 }); o.n1 = S.alchemy.coat.L && S.alchemy.coat.L.n; o.dmg = r.dmg; return o; }, P.spot);
    ok(U.use.ok && U.dStr === 1 && U.mins > 4.4 && U.mins <= 4.5, `drink: Attack Potion I (Fine) gives +1 Strength for ${U.mins.toFixed(2)} min (3 min x 1.5)`);
    ok(!U.away.ok && U.cc.ok && U.coat.ok && U.n0 === 150 && U.n1 === 149, `coat: only inside the Coat circle; 150 charges, a hit spends one (${U.n0} -> ${U.n1})`);
    const hi = U.d.craft >= U.d.coat ? 'craft' : 'coat', lo = hi === 'craft' ? 'coat' : 'craft';
    ok(Math.abs(U.strained[hi] - U.d[hi]) < 1e-9 && Math.abs(U.strained[lo] - 1.5 * U.d[lo]) < 1e-9, 'two circles: the dearer drains as shown, the other strained x1.5 ' + JSON.stringify(U.strained));

    // ---- creature drops: a kill (forced roll), an idle batch; anchors
    const K = await p.evaluate(() => { const o = {}, r0 = Math.random; Math.random = () => 0; o.kill = Alchemy.onKill({ id: Alchemy.drop('spores').cr, level: 1 }); Math.random = r0; o.bat = Alchemy.settle(Alchemy.drop('spores').cr, 400);
      const l0 = Alchemy.lum(); o.anc = Alchemy.placeAnchor(1); o.anchors = Alchemy.anchors().length; o.paid = l0 - Alchemy.lum(); o.slots = Alchemy.anchorSlots(30); return o; });
    ok(K.kill.includes('spores') && Object.keys(K.bat).length > 0, 'creature drops: a kill rolls each drop it carries; idle batches pay at the idle rate ' + JSON.stringify(K.bat));
    ok(K.slots === 1 && K.anchors === 1 && K.paid > 0, `anchor: 1 slot at Lv 30, placed for ${K.paid.toFixed(1)} u`);

    // ---- the Alchemy Book (Art's v1/v2 mockups): HUD button + chips, lantern card from the real ports, Recipes / Circles tabs; then the summon flow: Pick -> ghost + bar -> Cast -> chip
    const V = await p.evaluate(() => { const o = {}; AlchemyBook.hud(true); o.btn = !!document.querySelector('#abBtn.on button'); o.chips = document.querySelectorAll('.abChips.on .abChip').length; o.nc = Alchemy.circles().length;
      AlchemyBook.open({ tab: 'recipes' }); const e = document.getElementById('abk'); o.on = e.classList.contains('on'); o.lc = !!e.querySelector('.lc .bar') && /gained from idle/i.test(e.querySelector(".lc").innerText); o.tabs = e.querySelectorAll('.tb').length;
      o.secs = e.querySelectorAll('.sec').length; o.rows = e.querySelectorAll('.rw').length; o.text = e.innerText; e.querySelector('.fc[data-f="coat"]').click(); o.coatSecs = e.querySelectorAll('.sec').length;
      e.querySelector('.fc[data-f=""]').click(); e.querySelector('.rw[data-r="tin_vial"]').click(); o.opt = e.querySelectorAll('.opt .o').length; e.querySelector('.cta').click(); o.tab = AlchemyBook.M.tab; o.cards = e.querySelectorAll('.cc').length; o.text += e.innerText;
      o.active = e.querySelectorAll('.cc.on').length; AlchemyBook.close(); o.off = !e.classList.contains('on'); o.btnBack = !!document.querySelector('#abBtn.on'); return o; });
    ok(V.btn && V.chips === V.nc && V.on && V.off && V.btnBack && V.lc && V.tabs === 2 && V.secs === 7 && V.rows > 6 && V.coatSecs === 1, `book: HUD button + ${V.chips} circle chips; lantern card with the idle refill; Recipes (7 sections, ${V.rows} rows, filter chips) / Circles tabs; opens / closes`);
    ok(V.opt >= 2 && V.tab === 'circles' && V.cards >= 12 && V.active === 2, `book: a recipe opens its circle choices (${V.opt}); "Choose circle" goes to the Circles tab (${V.cards} cards, ${V.active} active)`);
    ok(!/\b(She|He|she|he|Her|her|Delver)\b/.test(V.text), 'no She / He / Her / Delver in the book');
    const Z = await p.evaluate(async (sp) => { const o = {}; Alchemy.dismiss('craft'); S.alchemy.lum = Alchemy.cap(); Explore.enter(sp.x, sp.y, { d: 12, tilt: 0.3, az: 1.2, face: 0 }); for (let i = 0; i < 8; i++) Explore.tick(1 / 30);
      o.start = AlchemySummon.start({ role: 'craft', rid: 'tin_vial', cast: 0 }); for (let i = 0; i < 12; i++) Explore.tick(1 / 30); const st = AlchemySummon.state(); o.ok = st.ok; o.why = st.why; o.bar = !!document.querySelector('.abBar .go button'); o.barTx = (document.querySelector('.abBar') || {}).innerText || '';
      o.ghost = AlchemyWorld.state().some((w) => w.ghost); o.cast = AlchemySummon.cast(); o.lit = !!Alchemy.circle('craft'); o.barGone = !document.querySelector('.abBar'); o.ghostGone = !AlchemyWorld.state().some((w) => w.ghost);
      AlchemyBook.hud(true); o.chip = /Craft \u00b7 Chalk/.test((document.querySelector('.abChips') || {}).innerText || '');
      H.lv('alchemy', 72); const d0 = Explore.EX.d; o.sup = AlchemySummon.start({ role: 'super', rid: 'fury_circle' }); for (let i = 0; i < 4; i++) Explore.tick(1 / 30); o.dOut = Explore.EX.d; o.supTx = (document.querySelector('.abBar') || {}).innerText || ''; o.cover = AlchemySummon.state().cover;
      AlchemySummon.cancel(); o.dBack = Explore.EX.d === d0; o.marksGone = !M3.scene.getObjectByName('alchemyMarks'); H.lv('alchemy', 30); return o; }, P.spot);
    ok(Z.start && Z.bar && Z.ghost && Z.ok && /Craft \u00b7 Chalk circle/.test(Z.barTx) && /Good spot/.test(Z.barTx), `summon: Pick -> the ghost on open ground + the placement bar ("Craft \u00b7 Chalk circle", Good spot) ${Z.why}`);
    ok(Z.cast && Z.cast.ok && Z.lit && Z.barGone && Z.ghostGone && Z.chip, 'summon: Cast lights the circle, the bar and ghost go, the HUD chip shows "Craft \u00b7 Chalk"');
    ok(Z.sup && Math.abs(Z.dOut - 6.875 * 160) < 1 && /Super I \u00b7 Fury Circle/.test(Z.supTx) && /160 m/.test(Z.supTx) && Z.dBack && Z.marksGone, `Super I preview: 160 m centred on you, the camera pulls out over the ring and comes back on Cancel; zone card ${JSON.stringify(Z.cover)}`);
    ok(!/\b(She|He|she|he|Her|her)\b/.test(Z.barTx + Z.supTx), 'no She / He / Her in the placement bar');

    // ---- time away: 72 h cap; the circles drain and go out, anchors stay
    const A = await p.evaluate(() => { const c = S.alchemy; c.lum = 5; c.at = Date.now() - 3 * 3600 * 1000; c.ports = []; Alchemy.tick(); return { circles: Alchemy.circles().length, anchors: Alchemy.anchors().length, toast: H.toasts.find((t) => /^Circles went out after/.test(t)) || '' }; });
    ok(A.circles === 0 && A.anchors === 1 && !!A.toast, `away 3 h with 5 u: the circles went out ("${A.toast}"), the anchor stays`);
    ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
    ok(!miss.length, 'no missing Alchemy art ' + miss.slice(0, 5).join(' | '));
  } catch (e) { ok(false, 'threw: ' + (e && e.stack || e)); } finally { await b.close(); }
  console.log(fails ? `RESULT: ${fails} FAIL` : 'RESULT: all pass'); process.exitCode = fails ? 1 : 0;
})();

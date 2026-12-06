// (Dominic 6 Dec 2026, Art's pet_view_v1) the standard pet / beast view (src/pet_view.js, src/pet_view_data.js):
//  - a tap on the Mole or a following beast on the map, and on a pet or beast standing in the Basement, opens the one view; the Mole is a standard 5-star Pet, a beast is labelled Beast
//  - the view reads Bond stars + Bond XP, Combat level + Combat XP, Daily Bond XP (variant B: feeding / 10,000, idle and combat Uncapped), Nearby / Not nearby, and Feed only works while she is next to him
//  - the food picker lists the cooked food in her backpack (highest level first); one tap feeds one item through the 10,000/day cap; a full-Bond pet spends nothing
// (the backpack holds 20 slots and food stacks 10 per slot, so the sample counts here are smaller than the mock's.) Waits on game state (steps the game inside waitForFunction, no fixed delays). Stills: SHOTS=dir (default /workspace/hd-notes/screens/pet_view): the three mock states, Mole.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS || '/workspace/hd-notes/screens/pet_view';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
    await p.addInitScript(() => { if (!sessionStorage.getItem('pvt')) { sessionStorage.setItem('pvt', '1'); localStorage.clear(); } });
    await p.goto(URL + '?quality=mobile&t=' + Date.now(), { timeout: 120000, waitUntil: 'load' });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 240000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && Explore.on && CharView.st.gnd && typeof PetView !== 'undefined' && typeof Companion !== 'undefined', null, { timeout: 400000 });
    const E = (fn, a) => p.evaluate(fn, a);
    // step the game (Explore ticks) inside the page until cond holds; no timers
    const until = (cond, arg) => p.waitForFunction(([cond, arg]) => { const f = eval('(' + cond + ')'); for (let i = 0; i < 30; i++) { if (f(arg)) return true; Explore.tick(1 / 30); } return f(arg); }, [cond, arg], { timeout: 120000, polling: 'raf' }).then(() => true, () => false);
    // two painted frames (a game event, not a timer) before a still, and the Mole turned as in the mock
    const painted = () => E(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const shot = async (name) => { if (!SHOTS) return; await E(() => { if (typeof Mole !== 'undefined' && Mole.M.pv) { Mole.M.pv.vy = 0; Mole.M.pv.yaw = 0.55; } }); await painted(); await p.screenshot({ path: SHOTS + '/' + name + '.png', timeout: 150000 }); };
    const txt = (sel) => E((s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
    const view = () => E(() => { const r = document.querySelector('#modalBody .petv'); if (!r) return null; const q = (s) => r.querySelector(s), t = (s) => { const e = q(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; };
      return { title: t('h2'), tag: t('.tag'), tagGood: !!q('.tag.good'), stars: r.querySelectorAll('.stars i').length, starsOn: r.querySelectorAll('.stars i:not(.e)').length, bond: t('[data-pv-sec=bond]'), combat: t('[data-pv-sec=combat]'), daily: t('[data-pv-sec=daily]'),
        unc: r.querySelectorAll('.unc').length, feedDis: q('[data-pv=feed]').disabled, chip: t('.st'), chipOk: !!q('.st.ok'), art: !!q('img.art'), canvas: !!q('#molePrev canvas'), cap: r.querySelectorAll('.dr .sb').length }; });
    await E(() => { Explore.build(); Combat.setLevel(60); });
    // ---- data: the Mole (a standard 5-star beginner pet) and a 1-star beast with the mock's sample numbers; cooked food as in the picker mock
    const D = await E(() => { const dk = BeastBond.dayKey(), M = PetView.moleRow(), q = Beasts.dev.grant('reed_crab'), u = q.uid; const sp = (L, f) => Math.ceil(Combat.xpTo(L) + f * (Combat.xpTo(L + 1) - Combat.xpTo(L)));
      M.xp = sp(41, 0.7); M.feed = { d: dk, x: 2400 }; M.dly = { d: dk, i: 1900, c: 1100 }; q.bond = 8000 + 7350; q.xp = sp(18, 0.72); q.feed = { d: dk, x: 2400 }; q.dly = { d: dk, i: 1900, c: 1100 };
      for (const [id, n] of [['food:lv35_super', 3], ['food:lv30_rare', 8], ['food:lv20_common', 14], ['food:lv15_rare', 11], ['food:lv10_common', 20], ['food:lv1_common', 12]]) Craft.add('bag', id, n);
      return { u, mole: PetView.model({ kind: 'mole' }), beast: PetView.model({ kind: 'beast', uid: u }), foods: PetView.foods().map((f) => f.id + ':' + f.n).join() }; });
    await E((u) => { window.U = u; }, D.u);
    ok(D.mole.stars === 5 && D.mole.cat === 'pet' && D.mole.bond.max && D.mole.name === 'Mole' && D.mole.level === 41, 'the Mole is a standard 5-star Pet at Combat Lv 41 ' + JSON.stringify({ s: D.mole.stars, c: D.mole.cat, lv: D.mole.level }));
    ok(D.beast.stars === 1 && D.beast.cat === 'beast' && !D.beast.bond.max && D.beast.bond.into === 7350 && D.beast.bond.need === 12000 && D.beast.level === 18, 'a reed crab: 1 star, Bond 7,350 / 12,000, Combat Lv 18, labelled Beast ' + JSON.stringify(D.beast.bond));
    ok(D.mole.daily.feed === 2400 && D.mole.daily.idle === 1900 && D.mole.daily.combat === 1100 && D.mole.daily.cap === 10000 && D.mole.daily.total === 5400, 'Daily Bond XP reads feeding 2,400 + idle 1,900 + combat 1,100 = 5,400, cap 10,000 on feeding only ' + JSON.stringify(D.mole.daily));
    ok(D.foods.split(',')[0] === 'food:lv35_super:3' && D.foods.split(',').length === 6, 'cooked food in the backpack, highest level first: ' + D.foods);
    // ---- 1. a tap on the Mole on the map opens the view (a real touch on his projected body)
    ok(await until(`() => Mole.on && Mole.M.pos && Mole.M.g && Mole.M.g.visible && Mole.dist() != null`), 'the Mole follows her on the map');
    // map taps are read from the canvas (offsetX / offsetY): add the canvas's place on the page
    const tapAt = async (js, arg, onMap) => { const T = await E(js, arg); if (!T) return null; if (onMap) { const r = await E(() => { const c = (document.getElementById('city') || document.getElementById('city3d')).getBoundingClientRect(); return { x: c.left, y: c.top }; }); T.cx = T.x; T.cy = T.y; T.x += r.x; T.y += r.y; } await p.touchscreen.tap(T.x, T.y); return T; };
    // a touch that did not open the view: say what is under the finger, then run the same hit directly so the rest still checks
    const diag = async (T, how) => { const d = await E(([T, how]) => { const el = document.elementFromPoint(T.x, T.y); const o = { el: el ? (el.id || el.tagName) + '.' + String(el.className).slice(0, 30) : null, moleHit: typeof Mole !== 'undefined' ? Mole.moleHit(T.x, T.y) : null, open: PetView.isOpen() };
      if (how === 'explore') o.direct = Explore.tap(T.cx, T.cy); else if (how) { const r = BasementPets.rec(how); o.direct = r && r.g ? (r.g.userData.tap(), 'tap()') : null; } return o; }, [T, how]); console.log('  diag ' + JSON.stringify(d)); };
    // put a follower 2.5 m in front of the camera (on screen) so a real touch can reach him
    const front = (who) => E((who) => { const h = Explore.here(), w = Explore.WS, v = new THREE.Vector3(); M3.camera.getWorldDirection(v); const n = Math.hypot(v.x, v.z) || 1, x = h[0] + v.x / n * w * 2.5, y = h[1] + v.z / n * w * 2.5; const r = who === 'mole' ? Mole.M : Companion.rec(who); if (who === 'mole') { Mole.M.pos = [x, y]; Mole.M.path = null; } else { r.x = x; r.y = y; r.path = null; r.mode = 'idle'; } }, who);
    const projMole = () => { const w = Explore.WS, a = M3.project(Mole.M.pos[0], Mole.M.pos[1], w * 0.3); return { x: a[0], y: a[1] }; };
    await front('mole'); const T1 = await tapAt(projMole, null, true);
    const o1 = !!T1 && await until(`() => PetView.isOpen() && !!document.querySelector('#modalBody .petv')`); if (!o1) { await diag(T1, 'explore'); await until(`() => PetView.isOpen()`); }
    ok(o1, 'tapping the Mole opens the pet view ' + JSON.stringify(T1));
    const A = await view();
    ok(A && A.title === '🐾 Mole' && A.tag === 'Pet' && A.tagGood && A.stars === 5 && A.starsOn === 5, 'Mole: header + Pet label + five Bond stars ' + JSON.stringify(A && { t: A.title, tag: A.tag, s: A.starsOn }));
    ok(/Bond XP Max/.test(A.bond) && /Combat Lv 41/.test(A.combat) && /Combat XP [\d,]+ \/ [\d,]+/.test(A.combat), 'Bond XP Max; Combat Lv 41 with Combat XP into / needed ' + A.combat);
    ok(/Daily Bond XP 5,400 today/.test(A.daily) && /Feeding 2,400 \/ 10,000/.test(A.daily) && /Idle Uncapped 1,900/.test(A.daily) && /Combat Uncapped 1,100/.test(A.daily) && A.unc === 2 && A.cap === 1, 'Daily Bond XP variant B: feeding 2,400 / 10,000 (one bar), Idle and Combat Uncapped ' + A.daily);
    ok(A.canvas && !A.art && !A.feedDis && A.chip === 'Nearby' && A.chipOk, 'the Mole shows his live 3D turntable; Feed enabled, "Nearby" next to her');
    // (Art's pet_view_v2, Dominic approved 6 Dec 2026) the stats book: the Journal tab art left of the Pet / Beast label opens the star boosts (BOND_CFG) and raw HP / Str / Def / Acc every 10 levels to 300 (Beasts.stats raw)
    const BOOK = (id) => E((id) => { const b = document.querySelector('#modalBody .petv .bkbtn'), hr = document.querySelector('#modalBody .petv .hdrR'), tag = hr && hr.querySelector('.tag'); const r = { img: b && b.querySelector('img').getAttribute('src'), left: !!(b && tag && b.getBoundingClientRect().right <= tag.getBoundingClientRect().left) }; b.click(); const s = document.querySelector('#bkSheet.on .cs.book'); if (!s) return r;
      const rows = [...s.querySelectorAll('tbody tr')].map((x) => [...x.children].map((c) => c.textContent)), want = (L) => { const q = Beasts.stats(id, L, { raw: true }); return ['Lv ' + L, q.hp, q.str, q.def, q.acc].join('/'); };
      return Object.assign(r, { on: true, title: s.querySelector('.ph h3').textContent, boosts: [...s.querySelectorAll('.sr')].map((x) => x.textContent.replace(/\s+/g, ' ').trim()), n: rows.length, lvs: rows.map((x) => x[0]).join(','), match: rows.every((x) => x.join('/') === want(+x[0].slice(3))), cap: Combat.LV_MAX, sub: s.querySelector('.tblwrap h4 small').textContent, hdr: [...s.querySelectorAll('thead th')].map((x) => x.textContent).join(',') }); }, id);
    const bookOk = (B, nm, id) => { const lvs = ['1']; for (let l = 10; l <= B.cap; l += 10) lvs.push(l); ok(B.on && B.img === 'assets/ui/tabs/tab_journal.webp' && B.left && B.title === nm + ' · Stats', nm + ': the book button (Journal tab art) sits left of the Pet / Beast label and opens "' + nm + ' · Stats" ' + JSON.stringify([B.img, B.left, B.title]));
      ok(B.boosts.length === 5 && B.boosts.every((x, i) => x.indexOf((i + 1) + '★') === 0 && x.indexOf('+' + (i + 1) * 2 + '% HP, Str, Def, Acc') > 0) && /^5★100,000 XP/.test(B.boosts[4]) && /^1★8,000 XP/.test(B.boosts[0]) && /Tethered Pet/.test(B.boosts[4]), nm + ': star boosts 1-5★ from BOND_CFG (+2% .. +10%, XP 8,000 .. 100,000) ' + B.boosts.join(' | '));
      ok(B.cap === 300 && B.n === 31 && B.lvs === 'Lv ' + lvs.join(',Lv ').replace(/^Lv Lv/, 'Lv') && B.match && B.hdr === 'Lv,HP,Str,Def,Acc' && B.sub === 'Lv 1–300 · base, before star boosts', nm + ': 31 rows (Lv 1, 10, 20 .. 300), every cell = Beasts.stats(' + id + ', L, { raw: true }) ' + B.sub); };
    const closeBook = async () => { await p.click('#bkSheet .ph .x'); return until(`() => !document.querySelector('#bkSheet.on')`); };
    { const B0 = await BOOK('mole_pet'); bookOk(B0, 'Mole', 'mole_pet'); const M0 = await E(() => { const q = Beasts.stats('mole_pet', 1, { raw: true }), q3 = Beasts.stats('mole_pet', 300, { raw: true }); return [q.hp, q.str, q.def, q.acc, q3.hp, q3.str, q3.def, q3.acc].join('/'); }); ok(M0 === '14/2/1/18/298/62/16/138', 'Mole raw table Lv 1 = 14/2/1/18, Lv 300 = 298/62/16/138 ' + M0); ok(await closeBook(), 'the book closes with its ✕'); }
    // the Mole (5 stars = full Bond) spends nothing when fed
    const F0 = await E(() => { const n0 = Craft.get('bag', 'food:lv1_common'), r = PetView.feed({ kind: 'mole' }, 'food:lv1_common'); return { ok: r.ok, why: r.why, n0, n1: Craft.get('bag', 'food:lv1_common') }; });
    ok(!F0.ok && F0.why === 'max' && F0.n0 === F0.n1, 'feeding a full-Bond pet spends nothing ' + JSON.stringify(F0));
    await shot('pet_view_a_nearby_mole');
    // ---- 2. not nearby: Feed is disabled and a feed attempt does nothing
    const N = await E(() => { PetView.setDist(() => 12); PetView.refresh(); const v = document.querySelector('#modalBody .petv'), f = v.querySelector('[data-pv=feed]'), n0 = Craft.get('bag', 'food:lv1_common'); f.click(); const r = PetView.feed({ kind: 'mole' }, 'food:lv1_common');
      return { dis: f.disabled, chip: v.querySelector('.st').textContent, bad: !!v.querySelector('.st.no'), picker: BeastBook.sheet, why: r.why, n: n0 - Craft.get('bag', 'food:lv1_common') }; });
    ok(N.dis && N.chip === 'Not nearby' && N.bad && N.picker !== 'pvfeed' && N.why === 'far' && N.n === 0, 'not nearby: "Not nearby", Feed disabled, nothing opens or spends ' + JSON.stringify(N));
    await shot('pet_view_b_notnearby_mole');
    await E(() => { PetView.setDist(null); PetView.refresh(); });
    ok(await until(`() => document.querySelector('#modalBody .petv [data-pv=feed]') && !document.querySelector('#modalBody .petv [data-pv=feed]').disabled && PetView.near({ kind: 'mole' })`), 'next to her again: Feed is back');
    // ---- 3. the food picker
    await E(() => document.querySelector('#modalBody [data-pv=feed]').click());
    const P = await E(() => { const s = document.getElementById('bkSheet'); return { on: !!s && s.classList.contains('on') && BeastBook.sheet === 'pvfeed', title: (s.querySelector('h3') || {}).textContent, rows: [...s.querySelectorAll('.pr')].map((r) => ({ n: r.querySelector('b').textContent, rar: r.querySelector('.chip').textContent, cnt: r.querySelector('.cnt').textContent.replace(/\s+/g, ' '), xp: r.querySelector('.chip.xp').textContent, img: !!r.querySelector('.ic img'), btn: r.querySelector('.pb').textContent })) }; });
    ok(P.on && P.title === 'Feed Mole' && P.rows.length === 6 && P.rows[0].n === 'Calder Feast' && P.rows[0].rar === 'Super' && P.rows[0].cnt === 'Lv 35 · ×3' && P.rows[0].xp === '+32 Bond XP' && P.rows[5].n === 'Dock Fry' && P.rows[5].xp === '+1 Bond XP' && P.rows.every((r) => r.img && r.btn === 'Feed'), 'picker: Feed Mole, six cooked foods as the mock (name, rarity chip, Lv · ×count, +Bond XP, Feed) ' + JSON.stringify(P.rows.slice(0, 2)));
    await shot('pet_view_c_food_picker_mole');
    await E(() => { BeastBook.close(); PetView.close(); });
    ok(await until(`() => !PetView.isOpen() && !document.querySelector('#modalBody .petv')`), 'Close shuts the view');
    // ---- 4. a beast following her: tap opens the same view, labelled Beast; feeding spends one item, adds Bond XP and today's feeding, and honours the 10,000 daily cap
    await E(() => { Equip.setCompanion('beast:' + U, true); Companion.sync(); });
    ok(await until(`() => { const s = Companion.state('beast:' + U); return s.built && s.visible && s.d != null && s.shown; }`), 'the beast follows her');
    const projBeast = () => { const r = Companion.rec('beast:' + U), a = M3.project(r.x, r.y, r.h * Explore.WS * 0.5); return { x: a[0], y: a[1] }; };
    await front('beast:' + (await E(() => U))); const T2 = await tapAt(projBeast, null, true);
    const open2 = `() => PetView.isOpen() && document.querySelector('#modalBody .petv h2').textContent.indexOf('Reed Crab') > 0`; const o2 = !!T2 && await until(open2); if (!o2) { await diag(T2, 'explore'); await until(open2); }
    ok(o2, 'tapping a following beast opens the pet view ' + JSON.stringify(T2));
    const B = await view();
    ok(B.tag === 'Beast' && !B.tagGood && B.stars === 5 && B.starsOn === 1 && /Bond XP 7,350 \/ 12,000/.test(B.bond) && /Combat Lv 18/.test(B.combat) && B.art && !B.canvas && B.unc === 2, 'beast: Beast label, 1 of 5 stars, Bond XP 7,350 / 12,000, Combat Lv 18, art picture, same sections ' + JSON.stringify({ tag: B.tag, on: B.starsOn, bond: B.bond }));
    { const B1 = await BOOK('reed_crab'); bookOk(B1, 'Reed Crab', 'reed_crab'); ok(await closeBook(), 'the beast\'s book closes too'); }
    const Fd = await E(() => { const R = { kind: 'beast', uid: U }, a = PetView.model(R), n0 = Craft.get('bag', 'food:lv35_super'); const r = PetView.feed(R, 'food:lv35_super'), b = PetView.model(R);
      return { ok: r.ok, dn: n0 - Craft.get('bag', 'food:lv35_super'), dBond: BeastBond.xpOf(U) - (8000 + 7350), dFed: b.daily.feed - a.daily.feed, dom: document.querySelector('#modalBody [data-pv-sec=daily]').innerText.replace(/\s+/g, ' ') }; });
    ok(Fd.ok && Fd.dn === 1 && Fd.dBond === 32 && Fd.dFed === 32 && /Feeding 2,432 \/ 10,000/.test(Fd.dom), 'one Calder Feast Super: -1 item, +32 Bond XP, today\'s feeding 2,432 / 10,000 ' + JSON.stringify(Fd));
    const Cp = await E(() => { const R = { kind: 'beast', uid: U }, q = Beasts.get(U); q.feed = { d: BeastBond.dayKey(), x: 9990 }; const n0 = Craft.get('bag', 'food:lv35_super'), r1 = PetView.feed(R, 'food:lv35_super'), n1 = Craft.get('bag', 'food:lv35_super');
      let used = 0; for (let i = 0; i < 20; i++) { const n = Craft.get('bag', 'food:lv1_common'), r = PetView.feed(R, 'food:lv1_common'); if (r.ok) used += n - Craft.get('bag', 'food:lv1_common'); } return { r1: r1.why, kept: n0 === n1, used, fed: BeastBond.fedToday(U), left: BeastBond.capLeft(U) }; });
    ok(Cp.r1 === 'cap' && Cp.kept && Cp.used === 10 && Cp.fed === 10000 && Cp.left === 0, 'daily cap 10,000: a 32 XP item that does not fit is kept; 10 Dock Fry (+1 each) fill it exactly ' + JSON.stringify(Cp));
    await E(() => PetView.close());
    // ---- 5. the Basement: a tap on a pet or beast standing in the meadow opens the same view
    await E(() => { Equip.unequipCompanion(); const q = Beasts.dev.grant('pebblepuff'); window.U2 = q.uid; const V = CharView, st = V.st, HM = V.HM; document.querySelector('nav#tabs [data-tab=home]').click(); st.paused = true; V.sim(1 / 30, 30); if (HM.mode !== 'in') V.setHomeMode('in'); V.sim(1 / 30, 10); Basement.enter({ instant: true }); V.sim(1 / 30, 20); });
    const bsUntil = (cond) => p.waitForFunction((c) => { const f = eval('(' + c + ')'); for (let i = 0; i < 8; i++) { if (f()) return true; CharView.sim(1 / 30, 6); } return f(); }, cond, { timeout: 180000, polling: 'raf' }).then(() => true, () => false);
    ok(await bsUntil(`() => { const a = BasementPets.rec('pet:mole'), c = BasementPets.rec('beast:' + U2); return a && a.g && a.shown && c && c.g && c.shown; }`), 'the Mole and the beast stand in the meadow');
    const projBs = (key) => { const r = BasementPets.rec(key), v = new THREE.Vector3(); r.g.getWorldPosition(v); v.y += r.h * 0.5; v.project(CharView.cam); const c = document.querySelector('#charWrap canvas').getBoundingClientRect(); return { x: c.left + (v.x + 1) / 2 * c.width, y: c.top + (1 - v.y) / 2 * c.height }; };
    const T3 = await tapAt(projBs, 'pet:mole');
    const open3 = `() => PetView.isOpen() && document.querySelector('#modalBody .petv h2').textContent.indexOf('Mole') > 0`; const o3 = !!T3 && await bsUntil(open3); if (!o3) { await diag(T3, 'pet:mole'); await bsUntil(open3); }
    ok(o3, 'tapping the Mole in the Basement opens the pet view ' + JSON.stringify(T3));
    const Bm = await E(() => ({ near: PetView.near({ kind: 'mole' }), d: BasementPets.dist('pet:mole'), max: PET_VIEW_CFG.NEAR_M })); ok(Bm.near && Bm.d != null && Bm.d <= Bm.max, 'in the meadow she is next to the Mole (' + (Bm.d || 0).toFixed(1) + ' m)');
    await E(() => PetView.close());
    // the beasts roam the whole meadow (this one starts far off): stand it 2.5 m in front of the camera, beside the Mole, and wait until it is posed there
    await E(() => { const r = BasementPets.rec('beast:' + U2), g = CharView.st.gnd, v = new THREE.Vector3(); CharView.cam.getWorldDirection(v); const n = Math.hypot(v.x, v.z) || 1; r.x = g.x + v.x / n * 2.5 - v.z / n; r.z = g.z + v.z / n * 2.5 + v.x / n; r.mode = 'idle'; r.t = 1e6; });
    ok(await bsUntil(`() => { const r = BasementPets.rec('beast:' + U2); return r.shown && Math.abs(r.g.position.x - r.x) < 0.05 && Math.abs(r.g.position.z - r.z) < 0.05; }`), 'the beast stands in front of her');
    const T4 = await tapAt(projBs, 'beast:' + (await E(() => U2)));
    const open4 = `() => PetView.isOpen() && document.querySelector('#modalBody .petv h2').textContent.indexOf('Pebblepuff') > 0 && document.querySelector('#modalBody .petv .tag').textContent === 'Beast'`; const o4 = !!T4 && await bsUntil(open4); if (!o4) { await diag(T4, 'beast:' + (await E(() => U2))); await bsUntil(open4); }
    ok(o4, 'tapping a beast in the Basement opens the same view, labelled Beast ' + JSON.stringify(T4));
    const Bn = await E(() => { const d = BasementPets.dist('beast:' + U2), r = PetView.near({ kind: 'beast', uid: U2 }); return { d, r, same: r === (d != null && d <= PET_VIEW_CFG.NEAR_M) }; }); ok(Bn.d != null && Bn.same && Bn.r, 'Nearby follows her real distance (2.5 m) to that beast in the meadow ' + JSON.stringify(Bn));
    await E(() => PetView.close());
    // ---- 6. the Mole fights: real stats in the beast stats data, under the weakest beast; he earns Combat XP from kills on the same player-level cap
    const Mc = await E(() => { Equip.equipCompanion('mole'); const row = PetView.moleRow(), w = Beasts.stats('firedamp_tick', 1), m1 = Beasts.stats(row, 1), wL = Beasts.stats('firedamp_tick', 30), mL = Beasts.stats(row, 30), x0 = row.xp, inParty = Beasts.activeBeasts().some((q) => q.uid === 'mole'), k = Beasts.onKill({ id: 'reed_crab', xp: 40 }), gain = row.xp - x0;
      row.xp = 1e12; Beasts.onKill({ id: 'reed_crab', xp: 40 }); const lv = Beasts.level(row), her = Combat.level ? Combat.level() : null; Beasts.unequipActive(0); const base = BEAST_PETS.mole_pet; return { inParty, gain, m1, w, mL, wL, lv, her, capped: Beasts.xpToNext(row) === 0, inBook: Beasts.ids.includes('mole_pet'), sum: base.base.concat(base.growth).every((v) => v > 0) }; });
    const lt = (a, b) => a.hp <= b.hp && a.str <= b.str && a.acc <= b.acc && a.def <= b.def + 1 && a.hp + a.str + a.def + a.acc < b.hp + b.str + b.def + b.acc;
    ok(Mc.inParty && Mc.gain > 0 && lt(Mc.m1, Mc.w) && lt(Mc.mL, Mc.wL) && Mc.m1.hp > 0 && Mc.m1.str > 0 && Mc.m1.def > 0 && Mc.m1.acc > 0 && Mc.sum && !Mc.inBook && Mc.capped && Mc.lv <= 60, 'the Mole fights below the weakest beast, earns Combat XP from kills, and stops at her level ' + JSON.stringify(Mc));
    ok(errs.length === 0, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  } catch (e) { console.error(e); fails++; } finally { await b.close(); }
  console.log(fails ? 'FAILED ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();

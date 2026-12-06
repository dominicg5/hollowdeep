// (Dominic 6 Dec 2026, Art's pet_view_v3 Pack Bonus) the pet / beast view shows the live pack line, HP / Str / Def / Acc tiles, and a breakdown (Base, Pack Bonus, Stars, Fang) from Beasts.stats({ parts: true }).
// The 5★ stats-book note says pack tokens go toward Pack Bonus. The word "might" is never shown. Stills: SHOTS=dir (default /workspace/hd-notes/screens/pet_view_v3).
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS || '/workspace/hd-notes/screens/pet_view_v3';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
    await p.addInitScript(() => { if (!sessionStorage.getItem('pvp')) { sessionStorage.setItem('pvp', '1'); localStorage.clear(); } });
    await p.goto(URL + '?quality=mobile&t=' + Date.now(), { timeout: 120000, waitUntil: 'load' });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 240000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && Explore.on && CharView.st.gnd && typeof PetView !== 'undefined' && typeof BeastBond !== 'undefined', null, { timeout: 240000 });
    const E = (fn, a) => p.evaluate(fn, a);
    const painted = () => E(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const shot = async (name) => { await E(() => { if (typeof Mole !== 'undefined' && Mole.M && Mole.M.pv) { Mole.M.pv.vy = 0; Mole.M.pv.yaw = 0.55; } }); await painted(); await p.screenshot({ path: SHOTS + '/' + name + '.png', timeout: 150000 }); };
    const read = () => E(() => { const r = document.querySelector('#modalBody .petv'); if (!r) return null;
      const pk = (r.querySelector('.pkline') || {}).innerText.replace(/\s+/g, ' ').trim();
      const tiles = [...r.querySelectorAll('.sts .sw')].map((b) => ({ k: b.dataset.k, on: b.classList.contains('on'), t: b.innerText.replace(/\s+/g, ' ').trim() }));
      const brk = [...r.querySelectorAll('.brk span')].map((s) => s.innerText.replace(/\s+/g, ' ').trim());
      const nm = (r.querySelector('.brk .nm') || {}).textContent;
      return { title: (r.querySelector('h2') || {}).textContent, pack: pk, tiles, brk, nm, sel: (r.querySelector('.brk') || {}).dataset.st, text: r.innerText, might: /might/i.test(r.innerText) }; });
    await E(() => { Explore.build(); try { FirstGoal.dismiss(); } catch (e) {} Combat.setLevel(60, S); });
    // Art's sample pack: five regular species at 5★ plus a 1★ Reed Crab. The Mole is a 5★ Pet and is not in Beasts.owned(), so T = 5.
    const D = await E(() => { const MAX = BOND_CFG.STAR_AT[BOND_CFG.STAR_AT.length - 1], sp = (L, f) => Math.ceil(Combat.xpTo(L) + f * (Combat.xpTo(L + 1) - Combat.xpTo(L)));
      for (const id of ['lumen_mushroom', 'popbug', 'tin_golem', 'pebblepuff', 'mossmaw_toad']) { const q = Beasts.add(id); q.bond = MAX; }
      const crab = Beasts.add('reed_crab'); crab.bond = 8000 + 7350; crab.xp = sp(18, 0.72);
      const M = PetView.moleRow(); M.xp = sp(41, 0.7);
      const pk = BeastBond.pack(), m = Beasts.stats(M, 41, { parts: true }), c = Beasts.stats(crab, 18, { parts: true });
      return { T: pk.T, ownedMole: Beasts.owned().some((q) => q.id === 'mole_pet'), flatHp: +pk.flatHp.toFixed(1), flat: +pk.flat.toFixed(1), pct: +(pk.might * 100).toFixed(1),
        mole: { hp: m.hp, str: m.str, def: m.def, acc: m.acc, hpP: m.parts.hp }, crab: { hp: c.hp, str: c.str, def: c.def, acc: c.acc, hpP: c.parts.hp }, uid: crab.uid }; });
    ok(D.T === 5 && !D.ownedMole && D.flatHp === 1.8 && D.flat === 0.4 && D.pct === 2.2, 'sample pack: T = 5 (the Mole grants no token), +1.8 HP, +0.4 flat, +2.2% ' + JSON.stringify({ T: D.T, ownedMole: D.ownedMole, flatHp: D.flatHp, flat: D.flat, pct: D.pct }));
    ok(D.mole.hp === 60 && D.mole.str === 12 && D.mole.def === 4 && D.mole.acc === 39, 'Mole Combat Lv 41 at 5★: tiles 60 / 12 / 4 / 39 ' + JSON.stringify(D.mole));
    const mh = D.mole.hpP;
    ok(+mh.base.toFixed(2) === 52 && +mh.pack.toFixed(2) === 2.97 && +mh.stars.toFixed(2) === 5.5 && +mh.fang.toFixed(2) === 0 && mh.total === 60, 'Mole HP breakdown: Base 52.00, Pack Bonus +2.97, Stars +5.50, Fang +0.00 ' + JSON.stringify(mh));
    ok(D.crab.hp === 66 && D.crab.str === 8 && D.crab.def === 22 && D.crab.acc === 32, 'Reed Crab Combat Lv 18 at 1★: tiles 66 / 8 / 22 / 32 ' + JSON.stringify(D.crab));
    await E((u) => { window.U = u; }, D.uid);
    await E(() => PetView.open({ kind: 'mole' }));
    await p.waitForSelector('#modalBody .petv .pkline');
    const A = await read(); await shot('pet_view_pack_mole');
    ok(A && /Pack Bonus/.test(A.pack) && /5 pack tokens/.test(A.pack) && /\+1\.8 HP/.test(A.pack) && /\+0\.4 flat/.test(A.pack) && /\+2\.2%/.test(A.pack), 'Mole view Pack Bonus line: 5 pack tokens, +1.8 HP, +0.4 flat, +2.2% ' + (A && A.pack));
    ok(A.tiles.map((t) => t.t).join('|') === 'HP 60|Str 12|Def 4|Acc 39' && A.sel === 'hp' && A.nm === 'HP' && A.brk.join('|') === 'Base 52.00|Pack Bonus +2.97|Stars +5.50|Fang +0.00' && !A.might,
      'Mole: HP tile selected by default, breakdown in stats() order, no "might" ' + JSON.stringify({ tiles: A.tiles, brk: A.brk, might: A.might }));
    await shot('pet_view_pack_mole_hp');
    await E(() => document.querySelector('#modalBody .petv .sw[data-k=str]').click());
    const B = await read();
    const wantStr = await E(() => { const s = Beasts.stats(PetView.moleRow(), 41, { parts: true }).parts.str; const sgn = (n) => { const t = n.toFixed(2); return (Number(t) >= 0 ? '+' : '') + t; }; return ['Base ' + s.base.toFixed(2), 'Pack Bonus ' + sgn(s.pack), 'Stars ' + sgn(s.stars), 'Fang ' + sgn(s.fang)]; });
    ok(B.sel === 'str' && B.nm === 'Str' && B.tiles.find((t) => t.k === 'str').on && !B.tiles.find((t) => t.k === 'hp').on && B.brk.join('|') === wantStr.join('|'),
      'tapping Str switches the breakdown to Str ' + JSON.stringify({ brk: B.brk, want: wantStr }));
    await E(() => PetView.close());
    await E((u) => PetView.open({ kind: 'beast', uid: u }), D.uid);
    await p.waitForSelector('#modalBody .petv .pkline');
    const C = await read(); await shot('pet_view_pack_beast');
    ok(C.title.indexOf('Reed Crab') >= 0 && /5 pack tokens/.test(C.pack) && C.tiles.map((t) => t.t).join('|') === 'HP 66|Str 8|Def 22|Acc 32' && C.brk.join('|') === 'Base 61.10|Pack Bonus +3.18|Stars +1.29|Fang +0.00' && !C.might,
      'Reed Crab view: same pack line, tiles 66 / 8 / 22 / 32, HP breakdown 61.10 / +3.18 / +1.29 / +0.00 ' + JSON.stringify({ pack: C.pack, tiles: C.tiles, brk: C.brk }));
    await E(() => PetView.openBook());
    await p.waitForSelector('#bkSheet.on .cs.book');
    const BK = await E(() => { const s5 = document.querySelector('#bkSheet .sr.s5'); return { t: s5 && s5.innerText.replace(/\s+/g, ' ').trim(), might: /might/i.test(document.querySelector('#bkSheet').innerText) }; });
    ok(BK.t && /Tethered Pet/.test(BK.t) && /pack tokens toward Pack Bonus/.test(BK.t) && !/boost every owned beast/.test(BK.t) && !BK.might, 'stats book 5★ note: pack tokens go toward Pack Bonus, no "might" ' + JSON.stringify(BK));
    await E(() => { PetView.close(); });
    ok(errs.length === 0, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  } catch (e) { console.error(e); fails++; } finally { await b.close(); }
  console.log(fails ? 'FAILED ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();

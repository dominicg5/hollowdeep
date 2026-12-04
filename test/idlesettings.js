// (Dominic t961u / t962u) Idle combat settings: a gear on a running idle combat task opens a sheet
// (wait-for-HP; the old eat-from-vault box is gone: Tether slots feed idle combat). Combat only, not mining. Waits on game events (hd:idle, hd:idlesettings), not fixed delays.
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html';
const SHOT = process.env.SHOT || '/workspace/hd-notes/screens/idle_settings';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const boot = async () => { await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 120000 }); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 200000 });
    await p.waitForFunction(() => { const bt = document.getElementById('hdBoot'); return !(bt && bt.classList.contains('on')); }, null, { timeout: 200000 }).catch(() => console.log('boot screen still up')); };
  const shot = async (name) => { if (!SHOT) return; fs.mkdirSync(SHOT, { recursive: true }); const dest = path.join(SHOT, name); await p.screenshot({ path: dest, type: 'jpeg', quality: 78 }); console.log('shot', dest, fs.statSync(dest).size); };
  await p.goto(URL); await boot();
  await p.evaluate(() => { const F = Explore.ledgeFront(); Explore.enter(F.x, F.y); for (let i = 0; i < 8; i++) Explore.tick(1 / 30);
    const g = WorldGolems.list.find((q) => q.id === 'golem_tin_f01_00'), WS = Explore.WS, k = Explore.reach(g.sx + WS * 30, g.sy); Explore.enter(k[0], k[1]); for (let i = 0; i < 10; i++) Explore.tick(1 / 30);
    S.combat.xp = Math.ceil(Combat.xpTo(30)); Equip.unequipAll(); S.swordL = S.swordR = null; Craft.add('bag', 'tool:sword_iron', 1); Equip.equipSword('iron', 'R'); WorldGolems.W.F = null; save(); });
  await p.waitForFunction(() => { Explore.tick(1 / 30); return Creatures.ready('tin_golem'); }, null, { timeout: 90000, polling: 100 });

  // A. no running task: the Idle Task view has no settings gear
  const A = await p.evaluate(async () => { if (IdleCombat.main()) IdleCombat.stop('quiet'); IdleMenu.open(); IdleMenu.select('c'); IdleMenu.view('task');
    await new Promise((r) => requestAnimationFrame(r));
    return { gear: !!document.querySelector('#idleMenu [data-idle-set]'), tasks: !!document.querySelector('#idleMenu [data-idle-tasks]'), main: IdleCombat.main() }; });
  ok(A.tasks && !A.gear && !A.main, 'no settings gear when no idle combat is running');

  // A2. a running idle mining task still has no settings gear
  const A2 = await p.evaluate(async () => { IdleCombat.st().main = { mode: 'mining', kind: 'copper', name: 'Copper', state: 'mining', since: Date.now(), at: Date.now(), frac: 0, ore: 0, xp: 0, coins: 0 };
    window.dispatchEvent(new CustomEvent('hd:idle', { detail: { main: IdleCombat.main() } }));
    IdleMenu.view('task'); await new Promise((r) => requestAnimationFrame(r));
    const gear = !!document.querySelector('#idleMenu [data-idle-set]');
    const mineOn = !!document.querySelector('#idleMenu .imRow[data-task=mining][data-running]');
    IdleCombat.st().main = null; window.dispatchEvent(new CustomEvent('hd:idle', { detail: { main: null } }));
    return { gear, mineOn }; });
  ok(A2.mineOn && !A2.gear, 'a running idle mining task does not show the settings gear');

  // B. start idle combat: the gear appears on the running combat row
  const B0 = await p.evaluate(() => IdleCombat.start('tin_golem'));
  ok(B0, 'idle combat started on Tin Golems');
  const B = await p.evaluate(async () => { IdleMenu.open(); IdleMenu.select('c'); IdleMenu.view('task');
    await new Promise((r) => requestAnimationFrame(r));
    const row = document.querySelector('#idleMenu .imRow[data-task=combat][data-running]');
    return { gear: !!(row && row.querySelector('[data-idle-set]')), mineGear: !!document.querySelector('#idleMenu .imRow[data-task=mining] [data-idle-set]'), mode: IdleCombat.main() && IdleCombat.main().mode }; });
  ok(B.gear && B.mode === 'combat' && !B.mineGear, 'settings gear shows only on the running idle combat row');
  await shot('01_icon.jpg');

  // C. the sheet, defaults, a change, persist across reload (waits on hd:idlesettings)
  const C = await p.evaluate(async () => { document.querySelector('#idleMenu [data-idle-set]').click();
    await new Promise((r) => requestAnimationFrame(r));
    const sheet = document.querySelector('#idleMenu [data-idle-set-sheet]');
    const wait = document.querySelector('#idleMenu [data-act=waitHp]');
    const def = IdleCombatSettings.get();
    const changed = await new Promise((r) => { window.addEventListener('hd:idlesettings', (e) => r(e.detail), { once: true }); IdleCombatSettings.set({ waitHp: true, restTo: 0.7 }); });
    return { sheet: !!sheet, title: sheet && sheet.textContent.includes('Idle combat settings'), waitDef: def.waitHp, restToDef: def.restTo, restBelow: def.restBelow, waitInp: !!(wait && wait.checked), changed, eatBox: !!document.querySelector('#idleMenu [data-act=eatFood], #idleMenu [data-idle-food]'), eatText: !!(sheet && /Eat food/i.test(sheet.textContent)), hook: 'food' in IdleCombatSettings || 'tryEat' in IdleCombatSettings, defKeys: Object.keys(def).join() }; });
  console.log(JSON.stringify(C));
  ok(C.sheet && C.title && C.waitDef === true && C.restToDef === 0.8 && C.restBelow === 0.3, 'settings sheet opens; defaults are wait on, resume 80%, rest below 30%');
  ok(!C.eatBox && !C.eatText && !C.hook && C.defKeys === 'waitHp,restBelow,restTo', 'the "Eat food from vault" setting, its food picker and hook are gone (' + C.defKeys + ')');
  // shoot the default sheet (wait on, 80%) before changing values for the reload check
  await p.evaluate(() => { IdleCombatSettings.set({ waitHp: true, restTo: 0.8 }); IdleMenu.view('cset'); });
  await shot('02_sheet_hp.jpg');
  ok(C.changed && C.changed.waitHp === true && C.changed.restTo === 0.7 && !('eatFood' in C.changed), 'set() persists in memory and fires hd:idlesettings');
  await p.evaluate(() => IdleCombatSettings.set({ waitHp: true, restTo: 0.7 }));
  // an old v1 save that had the vault-eat box on: migrate() drops eatFood / foodId and keeps the rest
  const MG = await p.evaluate(() => { const old = { idle: { v: 1, main: null, last: null, settings: { v: 1, waitHp: false, restTo: 0.6, eatFood: true, foodId: 'food:common' } } }; IdleCombatSettings.migrate(old); return old.idle.settings; });
  ok(MG.v === 2 && !('eatFood' in MG) && !('foodId' in MG) && MG.waitHp === false && MG.restTo === 0.6, 'v1 -> v2 migration removes the eat-from-vault keys and keeps the HP settings ' + JSON.stringify(MG));

  await p.evaluate(() => { IdleCombat.hold(true); save(); });
  await p.reload(); await boot();
  const C2 = await p.evaluate(() => { const s = IdleCombatSettings.get(), q = S.idle.settings; return { s, saved: !!(S.idle && S.idle.settings), old: ('eatFood' in q) || ('foodId' in q), v: q.v, main: !!(IdleCombat.main() && IdleCombat.main().mode === 'combat') }; });
  console.log(JSON.stringify(C2));
  ok(C2.saved && C2.s.waitHp === true && C2.s.restTo === 0.7 && !C2.old && C2.v === 2, 'settings persist across reload (S.idle.settings, v2, no eat keys)');

  // D. wait-for-HP: rest below the rest value, stay resting under the threshold, resume at the threshold (hd:idle)
  const D = await p.evaluate(async () => {
    if (!IdleCombat.main() || IdleCombat.main().mode !== 'combat') { const okS = IdleCombat.start('tin_golem'); if (!okS) return { okS }; }
    IdleCombat.hold(true);
    const ev = [];
    const waitState = (want, after) => new Promise((r) => {
      const on = (e) => { const st = e.detail && e.detail.main && e.detail.main.state; ev.push(st); if (st === want || (want === 'not-resting' && st && st !== 'resting')) { window.removeEventListener('hd:idle', on); r(st); } };
      window.addEventListener('hd:idle', on);
      after();
      const now = IdleCombat.main() && IdleCombat.main().state;
      if (want === 'resting' ? now === 'resting' : now && now !== 'resting') { window.removeEventListener('hd:idle', on); r(now); }
      else setTimeout(() => { window.removeEventListener('hd:idle', on); r(IdleCombat.main() && IdleCombat.main().state); }, 50);
    });
    IdleCombatSettings.set({ waitHp: true, restTo: 0.8 });
    const s = IdleCombatSettings.get();
    if (typeof WorldGolems !== 'undefined' && WorldGolems.disengage) WorldGolems.disengage();
    const W = WorldGolems.W; W.eng = false; W.tgt = null; W.dying = 0;
    const F = W.F || (W.F = Combat.newFight(Combat.playerStats()));
    F.hp = F.max * (s.restBelow - 0.05);
    const a = await waitState('resting', () => IdleCombat.tick(0.05));
    F.hp = F.max * (s.restTo - 0.05);
    IdleCombat.tick(0.05);
    const b = IdleCombat.main().state, bOn = IdleCombat.R.restOn;
    F.hp = F.max * s.restTo;
    const c = await waitState('not-resting', () => IdleCombat.tick(0.05));
    const cOn = IdleCombat.R.restOn;
    // wait off: she does not rest at low HP
    IdleCombatSettings.set({ waitHp: false });
    if (WorldGolems.disengage) WorldGolems.disengage();
    W.eng = false; W.tgt = null; W.dying = 0; IdleCombat.R.restOn = false;
    F.hp = F.max * 0.1;
    IdleCombat.tick(0.05);
    const off = { state: IdleCombat.main().state, restOn: IdleCombat.R.restOn };
    const rOn = IdleCombat.rate(IdleCombat.main().row, { walkM: 20, nKind: 4 });
    IdleCombatSettings.set({ waitHp: true, restTo: 0.8 });
    const rOffWait = (() => { IdleCombatSettings.set({ waitHp: false }); return IdleCombat.rate(IdleCombat.main().row, { walkM: 20, nKind: 4 }); })();
    return { a, b, bOn, c, cOn, off, restBelow: s.restBelow, restTo: s.restTo, ev, tRwait: rOn.tR, tRoff: rOffWait.tR, rOffWaitOk: rOffWait.ok };
  });
  console.log(JSON.stringify(D));
  ok(D.a === 'resting', 'with HP-wait on she rests when HP is below the rest-below value (' + D.a + ')');
  ok(D.b === 'resting' && D.bOn, 'she keeps resting while HP is still under the resume threshold');
  ok(D.c && D.c !== 'resting' && !D.cOn, 'she resumes once HP reaches the threshold (state ' + D.c + ')');
  ok(D.off && D.off.state !== 'resting' && !D.off.restOn, 'with HP-wait off she does not rest at low HP');
  ok(D.rOffWaitOk && D.tRoff === 0, 'offline rate rest time is 0 when HP-wait is off (accrue uses this tR)');

  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
  } catch (e) { console.error(e); await b.close(); process.exit(1); }
})();

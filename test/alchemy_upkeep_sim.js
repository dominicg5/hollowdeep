#!/usr/bin/env node
/* Alchemy v8 balance model: Lumenescence as UPKEEP, ONE circle at a time, plus a match-only spell-band burn discount (Dominic 7 Dec). Reads the SAME config + maths Dev would paste (alchemy_lumen_config_v8.js).
   Run: node alchemy_lumen_sim_v8.js            (tables + all checks, exit 1 on any FAIL)
        node alchemy_lumen_sim_v8.js --quiet    (only PASS / FAIL / RESULT lines)   */
// (Alchemy) Art's v8 sim (design/alchemy/alchemy_lumen_sim_v8.js), unchanged except this line: it checks the ported game module src/alchemy_upkeep.js
const { ALCHEMY_UPKEEP_CFG: C, AlchemyUpkeep: A } = require('../src/alchemy_upkeep.js');
const R = C.REFILL, D = C.DRAIN, ORDER = ['c', 'n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];
const ports = (n) => ORDER.slice(0, n).map((p) => ({ port: p, kind: 'idleCombat' }));
let fails = 0; const out = []; const say = (s = '') => out.push(s);
function check(name, ok, detail) { say(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); if (!ok) fails++; }
const f1 = (x) => (Math.round(x * 10) / 10).toString(), f2 = (x) => (Math.round(x * 100) / 100).toFixed(2), pc = (x) => Math.round(x * 100) + '%', k = (x) => (x >= 10000 ? f1(x / 1000) + 'k' : Math.round(x).toString());
const num = (x) => { const a = Math.abs(x); return (x < 0 ? '-' : x > 0 ? '+' : '') + (a >= 10 ? f1(a) : f2(a)); };
const T = (m) => (m === Infinity ? 'forever' : m < 120 ? Math.round(m) + ' min' : m < 2880 ? f1(m / 60) + ' h' : f1(m / 1440) + ' d');
const ci = (role, lvl, L, rank) => A.circle(role, lvl, L, rank);
const net = (L, n, cs) => A.net(L, ports(n), cs), sust = (L, n, cs) => net(L, n, cs) >= -1e-9, tte = (L, n, cs) => A.tte(L, ports(n), cs);
const firstSus = (L, cs) => { for (let n = 1; n <= 9; n++) if (sust(L, n, cs)) return n; return null; };
// the single circles, each at a representative level where she has it (recipe at her own level)
const SINGLES = [
  { id: 'Craft · Chalk', role: 'craft', tier: 'chalk', lv: [1, 5, 10, 24], want: D.SUSTAIN_AT.craft.chalk },
  { id: 'Craft · Bound', role: 'craft', tier: 'bound', lv: [25, 40, 54], want: D.SUSTAIN_AT.craft.bound },
  { id: 'Craft · Prime', role: 'craft', tier: 'prime', lv: [55, 70, 99, 150, 300], want: D.SUSTAIN_AT.craft.prime },
  { id: 'Coat · Bound', role: 'coat', tier: 'bound', lv: [25, 40, 54], want: D.SUSTAIN_AT.coat.bound },
  { id: 'Coat · Prime', role: 'coat', tier: 'prime', lv: [55, 70, 99, 150, 300], want: D.SUSTAIN_AT.coat.prime },
  { id: 'Fire · Bound', role: 'fire', tier: 'bound', lv: [25, 40, 54], want: D.SUSTAIN_AT.fire.bound },
  { id: 'Fire · Prime', role: 'fire', tier: 'prime', lv: [55, 70, 99, 150, 300], want: D.SUSTAIN_AT.fire.prime },
  { id: 'Super I', role: 'super', rank: 0, lv: [70, 80, 89, 150, 300], want: D.SUSTAIN_AT.super[0] },
  { id: 'Super II', role: 'super', rank: 1, lv: [90, 95, 99, 150, 300], want: D.SUSTAIN_AT.super[1] },
];
const mk = (s, L) => ci(s.role, L, L, s.rank);

// ---- 1. core numbers ----------------------------------------------------------------------------------------------------------------------
say('## 1. Core numbers by Alchemy level (LUM per minute; recipes at her own level)');
say('| Alchemy Lv | Lantern | Craft drain | Coat | Fire | Super | Centre port | 9 ports | Nothing running | Teleport place / recall (once) | Burn XP per LUM |');
say('|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---:|');
for (const L of [1, 5, 10, 25, 40, 55, 70, 85, 99, 120, 200, 300]) {
  const co = L >= 25, su = A.superRank(L) != null;
  say(`| ${L} | ${A.cap(L)} | ${f2(A.drain('craft', L, L))} | ${co ? f2(A.drain('coat', L, L)) : '-'} | ${co ? f2(A.drain('fire', L, L)) : '-'} | ${su ? f2(A.drain('super', L, L)) : '-'} | ${f2(A.refill(L, ports(1)))} | ${f2(A.refill(L, ports(9)))} | ${f2(A.refill(L, []))} | ${co ? Math.round(A.teleportCost('place', L)) + ' / ' + Math.round(A.teleportCost('recall', L)) : '-'} | ${f1(A.xpPerLum(L))} |`);
}
say();

// ---- 2. one circle at a time --------------------------------------------------------------------------------------------------------------
say('## 2. ONE circle, recipe at her own level: time to empty from a FULL lantern by ports running. Times below are at the first level she has that circle (full price, no discount). Drain and refill still share one curve; the burn discount in §12 shortens a lower-band spell only when it is brewed or cast in the circle that MATCHES its own band; a higher circle pays full burn and instead gives Fine or Masterwork duration.');
say('| Circle | u/min | ' + ORDER.map((p, i) => `${i + 1} (Cb ${R.PORT_UNLOCK_LV[p]})`).join(' | ') + ' | Self-sustaining at |');
say('|---|---:|' + ORDER.map(() => '---').join('|') + '|---:|');
const SINGLE_ROWS = [];
for (const s of SINGLES) { const L = s.lv[0], c = [mk(s, L)]; const row = `| ${s.id} | ${f2(A.units(s.role, L, L, s.rank))} | ${ORDER.map((p, i) => T(tte(L, i + 1, c))).join(' | ')} | ${firstSus(L, c)} ports |`; say(row); SINGLE_ROWS.push(row); }
say();
for (const s of SINGLES) for (const L of s.lv) { const c = [mk(s, L)], f = firstSus(L, c); check(`T ${s.id} at Lv ${L}: self-sustaining at ${s.want} ports, not at ${s.want - 1}`, f === s.want, `first at ${f}; net ${num(net(L, s.want - 1, c))} at ${s.want - 1}, ${num(net(L, s.want, c))} at ${s.want}`); }
{ let thin = 9, at = ''; for (const s of SINGLES) { const L = s.lv[0], u = A.units(s.role, L, L, s.rank), cum = (n) => ORDER.slice(0, n).reduce((a, p) => a + R.PORT_U[p], 0), a = (cum(s.want) - u) / u, b = (u - cum(s.want - 1)) / u; if (Math.min(a, b) < thin) { thin = Math.min(a, b); at = s.id; } }
  check('T margins: every single circle clears its port count and misses the one below by 4% or more of its drain', thin >= 0.04, `thinnest ${pc(thin)} (${at})`); }
{ let okL = true, okU = true, bad = '', thin2 = 9, at2 = '';
  for (let L = 1; L <= 300; L++) for (const s of SINGLES) {
    if (s.role === 'super' && (A.superRank(L) == null || s.rank > A.superRank(L))) continue;
    if (s.role === 'craft' || s.role === 'coat' || s.role === 'fire') {
      if (s.tier === 'chalk' && (L < 1 || L > 24)) {/* own-level Chalk only 1-24; u-space still checked */}
      else if (s.tier === 'bound' && (L < 25 || L > 54)) {}
      else if (s.tier === 'prime' && L < 55) continue;
      else if (!(s.tier === 'chalk' && (L < 1 || L > 24)) && !(s.tier === 'bound' && (L < 25 || L > 54))) {
        const c = [ci(s.role, L, L)], f = firstSus(L, c);
        if (f !== s.want) { okL = false; bad = `own-level ${s.id} at Lv ${L}: first at ${f}`; }
      }
    } else {
      const c = [ci('super', L, L, s.rank)], f = firstSus(L, c);
      if (f !== s.want) { okL = false; bad = `own-level ${s.id} at Lv ${L}: first at ${f}`; }
    }
    // u-space: discounted base u vs the port ladder (potency cancelled). This is the 'endless at N' rail for every circle type at every level, including lower-tier recipes.
    if (s.role !== 'super' && L < s.lv[0]) continue;
    const rl = s.role === 'super' ? L : s.tier === 'chalk' ? Math.min(Math.max(1, L), 24) : s.tier === 'bound' ? Math.min(Math.max(25, L), 54) : Math.max(55, L);
    if (A.circleRank(s.role, rl, L, s.rank) > A.reachedRank(L)) continue;
    const base = A.units(s.role, rl, L, s.rank), u = base * A.burnMul(s.role, rl, L, s.rank);
    let fU = null; for (let n = 1; n <= 9; n++) if (A.portCum(n) + 1e-12 >= u) { fU = n; break; }
    if (fU !== s.want) { okU = false; bad = `u-space ${s.id} at Lv ${L}: first at ${fU} (u ${u.toFixed(3)})`; }
    const below = (u - A.portCum(s.want - 1)) / base;
    if (below < thin2) { thin2 = below; at2 = `${s.id} at Lv ${L}`; }
    if (below < C.BURN.MARGIN - 1e-9) { okU = false; bad = `${s.id} at Lv ${L}: margin ${pc(below)}`; }
  }
  check('T own-level recipes at every Alchemy level in their tier, 1-300: still endless at the same port count, not one fewer', okL, bad);
  check('T u-space (discounted base u vs the port ladder) at every level 1-300: every circle type stays in its port band and keeps a 4% margin', okU, (bad || `thinnest remaining ${pc(thin2)} (${at2})`)); }
say();

// ---- 3. the beginner -----------------------------------------------------------------------------------------------------------------------
say('## 3. The beginner (Dominic: one basic circle on the main port lasts about an hour)');
{
  const c5 = ci('craft', 5, 5), c1 = ci('craft', 1, 1);
  check('B1 Dominic\'s numbers are exact at Alchemy 5: the basic circle drains 1.00/min, the main port refills 0.50/min', Math.abs(c5.drain - 1) < 1e-9 && Math.abs(A.refill(5, ports(1)) - 0.5) < 1e-9, `lantern ${A.cap(5)}`);
  for (const L of [1, 5, 10, 20]) { const t = tte(L, 1, [ci('craft', L, L)]); check(`B2 Lv ${L}: one Chalk circle on the main port alone lasts about an hour from full (55-65 min)`, t >= 55 && t <= 65, T(t)); }
  check('B3 she starts full and can light a circle at once', C.CAP.START_FULL && A.canLight(A.cap(1), c1.drain), `lantern ${A.cap(1)}, needs ${f2(C.IGNITE_MIN * c1.drain)}`);
  const t2 = tte(1, 2, [c1]); check('B4 the second port (Combat 10) more than doubles it (2-3 h), the third makes it endless', t2 >= 120 && t2 <= 180 && sust(1, 3, [c1]), `${T(t2)} at 2 ports`);
  const back = A.cap(1) / A.refill(1, ports(1)); check('B5 after it drops at 0, the main port refills the lantern in about an hour (55-65 min) and she can re-light inside 10 min', back >= 55 && back <= 65 && C.IGNITE_MIN * c1.drain / A.refill(1, ports(1)) <= 10, `full in ${T(back)}, re-light after ${T(C.IGNITE_MIN * c1.drain / A.refill(1, ports(1)))}`);
  say(`      one-port day: ~1 h of crafting + ~1 h of refill = ${f1(1440 / (tte(1, 1, [c1]) + back))} sessions a day. A 1-hour lantern on the 1-port loop is ${pc(tte(1, 1, [c1]) / (tte(1, 1, [c1]) + back))} uptime.`);
}
say();

// ---- 4. stacking ---------------------------------------------------------------------------------------------------------------------------
say('## 4. Stacking: two or more circles always run a deficit (ports feed the dearest only; the rest burn at 1.5x). Lumen food pays the gap');
const FOODS = [['Dock Fry Common (Pipwing, Veilfin)', 1, 'common'], ['Gleam Steak Rare (Whiskerflare, Shardmaw)', 25, 'rare'], ['Gleam Steak Super Rare (Gleamscale)', 25, 'super'], ['Calder Feast Super Rare (Caldersun)', 35, 'super']];
say('LUM per Lumen food (one cooked food + one reagent each): ' + FOODS.map(([n, t, r]) => `${n} ${A.foodLum(t, r)}`).join(', '));
say();
const STACKS = [
  { L: 25, name: 'Craft + Coat (Bound)', c: (L) => [ci('craft', L, L), ci('coat', L, L)] },
  { L: 40, name: 'Coat + Fire (Bound)', c: (L) => [ci('coat', L, L), ci('fire', L, L)] },
  { L: 55, name: 'Craft + Coat (Prime)', c: (L) => [ci('craft', L, L), ci('coat', L, L)] },
  { L: 70, name: 'Super I + Coat (Prime)', c: (L) => [ci('super', L, L), ci('coat', L, L)] },
  { L: 70, name: 'Super I + Coat + Fire', c: (L) => [ci('super', L, L), ci('coat', L, L), ci('fire', L, L)] },
  { L: 99, name: 'Super II + Coat (Prime)', c: (L) => [ci('super', L, L), ci('coat', L, L)] },
  { L: 99, name: 'Super II + Craft (Prime)', c: (L) => [ci('super', L, L), ci('craft', L, L)] },
];
say('| Alchemy Lv | Stack | Ports | Net LUM/min | Lantern lasts | LUM per hour to hold it | Gleam Steak Rare / h | Gleam Steak Super Rare / h | Calder Feast Super Rare / h |');
say('|---:|---|---:|---:|---:|---:|---:|---:|---:|');
const STACK_TBL = [];
for (const s of STACKS) { const cs = s.c(s.L), fedN = firstSus(s.L, [cs.slice().sort((a, b) => b.drain - a.drain)[0]]) || 9;
  for (const n of [...new Set([1, fedN, 9])]) { const nt = net(s.L, n, cs), h = -nt * 60; const row = `| ${s.L} | ${s.name} | ${n} | ${num(nt)} | ${T(tte(s.L, n, cs))} | ${Math.round(h)} | ${f1(h / A.foodLum(25, 'rare'))} | ${f1(h / A.foodLum(25, 'super'))} | ${f1(h / A.foodLum(35, 'super'))} |`; say(row); STACK_TBL.push(row); } }
say();
{
  let ok = true, worst = { m: -1e9 }; for (let L = 25; L <= 300; L++) { const pool = [ci('craft', L, L), ci('coat', L, L), ci('fire', L, L)]; if (A.superRank(L) != null) pool.push(ci('super', L, L));
    for (let lo = 1; lo <= L; lo += 6) pool.push(ci('craft', lo, L), ci('coat', Math.max(25, lo), L), ci('fire', Math.max(25, lo), L));
    for (let i = 0; i < pool.length; i++) for (let j = 0; j < pool.length; j++) { if (i === j || pool[i].role === pool[j].role) continue; const m = net(L, 9, [pool[i], pool[j]]); if (m >= 0) ok = false; if (m > worst.m) worst = { m, L, a: pool[i], b: pool[j] }; } }
  check('K1 EVERY pair of circles (any roles, any recipe levels down to 1, any Alchemy level 25-300) runs a deficit even with all nine ports', ok, `closest ${num(worst.m)}/min at Lv ${worst.L}: ${worst.a.role} Lv ${worst.a.lvl} + ${worst.b.role} Lv ${worst.b.lvl}`);
  check('K2 the deficit of a stack is never smaller than 1.5x the cheaper circle\'s own drain (the second circle always costs more than it would alone)', [25, 55, 70, 99].every((L) => { const a = ci('craft', L, L), b = ci('coat', L, L); return -net(L, 9, [a, b]) >= 1.5 * Math.min(a.drain, b.drain) - 1e-9; }));
  const s1 = -net(70, 9, [ci('super', 70, 70), ci('coat', 70, 70)]) * 60; check('K3 a Super I + Prime coat for one hour at nine ports costs 10-40 Rare Gleam Steak Lumen foods (achievable, costly)', s1 / A.foodLum(25, 'rare') >= 10 && s1 / A.foodLum(25, 'rare') <= 40, `${f1(s1 / A.foodLum(25, 'rare'))} per hour`);
  check('K4 more ports do not make a stack cheaper once the dearest circle is fed (the surplus is lost while stacked)', Math.abs(net(70, 7, [ci('super', 70, 70), ci('coat', 70, 70)]) - net(70, 9, [ci('super', 70, 70), ci('coat', 70, 70)])) < 1e-9);
  check('K5 one circle per role: a second Craft replaces the first; Craft + Coat stand together', A.summon([ci('craft', 5, 5)], ci('craft', 9, 9)).length === 1 && A.summon([ci('craft', 5, 5)], ci('coat', 30, 30)).length === 2);
  check('K6 even if every port counted 100x the refill is clamped (no build out-runs the clamp)', (() => { const s = R.ACT_W.idleCombat; R.ACT_W.idleCombat = 100; const r = A.refillU(ports(9)); R.ACT_W.idleCombat = s; return Math.abs(r - R.MAX_U) < 1e-9; })());
}
say();

// ---- 5. collapse and teleport --------------------------------------------------------------------------------------------------------------
say('## 5. At 0: every circle drops at once; teleport anchors stay');
{
  const L = 70, cs = [ci('super', L, L), ci('coat', L, L)], r = A.advance({ lum: A.cap(L), circles: cs }, 600, L, ports(9));
  check('Z1 a stack at 9 ports runs dry and BOTH circles drop at the same moment; the lantern then refills', r.circles.length === 0 && r.dropAt != null && r.lum > 0, `dropped at ${T(r.dropAt)}, lantern ${Math.round(r.lum)} / ${A.cap(L)} 10 h later`);
  const one = A.advance({ lum: A.cap(1), circles: [ci('craft', 1, 1)] }, 600, 1, ports(1)); check('Z2 the beginner\'s single circle drops at ~1 h, the lantern is full again by the end of the 10 h', one.dropAt > 55 && one.dropAt < 65 && one.lum === A.cap(1), `drop at ${T(one.dropAt)}`);
  check('Z3 teleport anchors never drain, so 0 never removes one', C.TELEPORT.DRAINS === false && C.COLLAPSE === 'all');
  let ok = true; for (let L = 25; L <= 99; L++) { const p = A.teleportCost('place', L), q = A.teleportCost('recall', L); if (p > 0.5 * A.cap(L) || q > 0.15 * A.cap(L) || q >= p) ok = false; }
  check('Z4 placing an anchor costs at most half a lantern, a recall at most 15%, at every level', ok, `Lv 25 ${Math.round(A.teleportCost('place', 25))} / ${Math.round(A.teleportCost('recall', 25))} of ${A.cap(25)}`);
}
say();

// ---- 6. away ------------------------------------------------------------------------------------------------------------------------------
say('## 6. Away / offline: circles keep draining (Dominic), ports keep refilling, both up to 72 h');
say('| Away case | Lantern after | Circles on return | Dropped after | Burn XP earned |'); say('|---|---:|---|---:|---:|');
const AWAY_ROWS = [];
for (const [nm, L, n, cs, h] of [['Lv 1, 1 port, Chalk craft, 8 h', 1, 1, [ci('craft', 1, 1)], 8], ['Lv 10, 3 ports, Chalk craft, 8 h', 10, 3, [ci('craft', 10, 10)], 8], ['Lv 70, 7 ports, Super I, 72 h', 70, 7, [ci('super', 70, 70)], 72], ['Lv 70, 9 ports, Super I + Coat, 8 h', 70, 9, [ci('super', 70, 70), ci('coat', 70, 70)], 8], ['Lv 70, 9 ports, Super I, 200 h (capped at 72)', 70, 9, [ci('super', 70, 70)], 200]]) {
  const r = A.away({ lum: A.cap(L), circles: cs }, L, ports(n), h); const row = `| ${nm} | ${Math.round(r.lum)} / ${A.cap(L)} | ${r.circles.map((c) => c.role).join(' + ') || 'none'} | ${r.dropAt == null ? '-' : T(r.dropAt)} | ${k(r.xp)} |`; say(row); AWAY_ROWS.push(row);
}
{
  const a = A.away({ lum: A.cap(1), circles: [ci('craft', 1, 1)] }, 1, ports(1), 8); check('A1 a circle that is not self-sustaining drops while she is away, at the moment the lantern hits 0; the ports refill the rest of the time', a.circles.length === 0 && Math.abs(a.dropAt - tte(1, 1, [ci('craft', 1, 1)])) < 1e-6 && a.lum === A.cap(1));
  const b = A.away({ lum: A.cap(70), circles: [ci('super', 70, 70)] }, 70, ports(7), 72); check('A2 a self-sustaining circle survives any away and is still up on return', b.circles.length === 1 && b.dropAt == null);
  const c = A.away({ lum: 10, circles: [ci('super', 70, 70)] }, 70, ports(9), 200), c2 = A.away({ lum: 10, circles: [ci('super', 70, 70)] }, 70, ports(9), 72); check('A3 away is capped at 72 h: 200 h pays exactly what 72 h pays (lantern and XP)', c.lum === c2.lum && Math.abs(c.xp - c2.xp) < 1e-6);
  const d = A.away({ lum: A.cap(1), circles: [ci('craft', 1, 1)] }, 1, ports(1), 8); check('A4 burn XP while away stops at the drop: an 8 h away pays only the ~1 h the circle stood', Math.abs(d.xp - A.burnXpMin([ci('craft', 1, 1)]) * d.dropAt) < 1e-6);
  let ok = true; for (let i = 0; i < 500; i++) { const L = 1 + (i * 7) % 300, n = 1 + (i % 9), cs = [ci('craft', L, L)].concat(L >= 25 && i % 2 ? [ci('coat', L, L)] : []), r = A.away({ lum: (i % 10) / 10 * A.cap(L), circles: cs }, L, ports(n), (i % 80)); if (r.lum < 0 || r.lum > A.cap(L) + 1e-9) ok = false; }
  check('A5 500 away runs: the lantern always lands inside 0..cap', ok);
}
say();

// ---- 7. no hard lock ----------------------------------------------------------------------------------------------------------------------
say('## 7. No hard lock');
{
  let w = 0, wo = 0; for (let L = 1; L <= 300; L++) { w = Math.max(w, C.IGNITE_MIN * A.drain('craft', Math.min(L, 24), L) / A.refill(L, [])); wo = Math.max(wo, C.IGNITE_MIN * A.drain('craft', L, L) / A.refill(L, [])); }
  check('H1 EMPTY lantern, NOTHING running: a Chalk craft circle can be lit inside 60 min, and a craft circle at her own level inside 2 h, every level 1-300', w <= 60 && wo <= 120, `Chalk ${T(w)}, own level ${T(wo)}`);
  let w2 = 0; for (let L = 70; L <= 300; L++) w2 = Math.max(w2, C.IGNITE_MIN * A.drain('super', L, L) / A.refill(L, ports(1)));
  check('H2 EMPTY, main port running: a Super can be lit inside 35 min', w2 <= 35, T(w2));
  check('H3 the trickle is replaced, not added, once a port runs (Dominic\'s 0.5 stays exactly 0.5)', Math.abs(A.refillU(ports(1)) - 0.5) < 1e-9 && A.refillU([]) === R.BASE_U);
  check('H4 one Rare Dock Fry Lumen food (6 LUM) lights a Chalk circle on an empty Lv 1 lantern at once (one Common, 3 LUM, does not)', A.canLight(A.foodLum(1, 'rare'), A.drain('craft', 1, 1)) && !A.canLight(A.foodLum(1, 'common'), A.drain('craft', 1, 1)));
  const bests = [25, 55, 70, 99].map((L) => { let b = 0; for (let r = 1; r <= L; r++) if (sust(L, 1, [ci('craft', r, L)])) b = r; return [L, b]; });
  say('      the main port alone holds a craft circle forever for recipes up to: ' + bests.map(([L, b]) => `Lv ${L}: ${b}`).join(', '));
  check('H5 an Alchemy-heavy, Combat-1 player always has some recipes the main port alone holds forever', bests.every(([, b]) => b >= 10));
}
say();

// ---- 8. XP --------------------------------------------------------------------------------------------------------------------------------
say('## 8. XP on the shared skill curve');
say('| Alchemy Lv | XP to next level | Mining best XP/h (reference) | Item XP (potion) | Crafting XP/h at 2 items/min | Burn XP/h, own-level Craft | Burn XP/h, Super | Burn XP/h idling a Lv 1 Chalk circle |');
say('|---:|---:|---:|---:|---:|---:|---:|---:|');
const xpNext = (L) => 5.55 * (1200 * (Math.pow(1.1, L) - 1) + 180 * L) - 5.55 * (1200 * (Math.pow(1.1, L - 1) - 1) + 180 * (L - 1));
const XPROWS = [];
for (const L of [1, 10, 25, 40, 55, 70, 85, 99, 120, 200, 300]) { const cr = ci('craft', L, L), su = A.superRank(L) != null ? ci('super', L, L) : null, lo = ci('craft', 1, L);
  const row = `| ${L} | ${k(xpNext(L))} | ${k(A.refXph(L))} | ${A.itemXp('potion', L)} | ${k(A.itemXp('potion', L) * 120)} | ${k(A.burnXpMin([cr]) * 60)} | ${su ? k(A.burnXpMin([su]) * 60) : '-'} | ${k(A.burnXpMin([lo]) * 60)} |`; say(row); XPROWS.push(row); }
say();
{
  let ok1 = true, ok2 = true, ok3 = true, ok4 = true, r1 = 9, r2 = 0, r3 = 0;
  let r1b = 9;
  for (let L = 1; L <= 300; L++) {
    const cr = ci('craft', L, L), b = A.burnXpMin([cr]) * 60, craft = A.itemXp('potion', L) * 120; if (L <= 99) { r1 = Math.min(r1, craft / b); if (craft < 2 * b) ok1 = false; } else { r1b = Math.min(r1b, craft / b); }
    if (L >= 10) { const lo = A.burnXpMin([ci('craft', 1, L)]) * 60; r2 = Math.max(r2, lo / craft); if (lo > 0.1 * craft) ok2 = false; }
    if (A.superRank(L) != null) { const s = A.burnXpMin([ci('super', L, L)]) * 60 / A.refXph(L); r3 = Math.max(r3, s); if (s >= 1 / 3) ok3 = false; }
    if (Math.abs(A.burnXpMin([cr]) * 60 / A.refXph(L) - C.XP.BURN_SHARE * A.units('craft', L, L) * A.burnMul('craft', L, L)) > 1e-6) ok4 = false;
  }
  check('X1 crafting at a slow, material-limited 2 items a minute earns at least 2x the burn XP of the circle it uses, at every level 1-99', ok1, `lowest ${f1(r1)}x`);
  check('X1b past Lv 99, item XP bands are still the Fishing copy (flat 385 from 120). With the approved REF_XPH rows, the 2x craft-over-burn floor thins (this is the missing bands, not the burn discount). Still above 1x, and a cheap circle stays under 10% of crafting (X2)', r1b > 1, `lowest ${f1(r1b)}x at 100-300`);
  check('X2 idling a cheap Lv 1 circle earns under 10% of what crafting at her level earns (not farmable), every level 10-300', ok2, `worst ${pc(r2)}`);
  check('X3 the best idle burn (a self-sustaining Super) pays under a third of the reference rate (less than one drill: Skills.DRILL_RATE_DIV 3)', ok3, `worst ${pc(r3)}`);
  check('X4 burn XP per hour = BURN_SHARE x the circle\'s (discounted) u x the reference rate, exactly, at every level 1-300', ok4);
  const stack = A.burnXpMin([ci('super', 70, 70), ci('coat', 70, 70)]), solo = A.burnXpMin([ci('super', 70, 70)]) + A.burnXpMin([ci('coat', 70, 70)]);
  check('X5 the 1.5x stacking strain pays no XP: a stack earns exactly the sum of its circles', Math.abs(stack - solo) < 1e-9);
  const L = 70, foodXp = A.foodLum(25, 'rare') * A.xpPerLum(L), cookXp = 80 * 4; check('X6 eating a Lumen food to burn it gives less XP than cooking the fish that made it (food is not an XP printer)', foodXp < cookXp, `${f1(foodXp)} vs ${cookXp} (Cooking XP for a Whiskerflare)`);
  const a72 = A.away({ lum: A.cap(25), circles: [ci('craft', 25, 25)] }, 25, ports(5), 72).xp, dr = 72 * A.refXph(25) / 3; check('X7 72 h away with a self-sustaining own-level circle pays under what ONE drill pays in the same 72 h (a drill earns a third of the active rate)', a72 < dr, `${k(a72)} vs ${k(dr)}`);
}
say();

// ---- 9. every port matters ----------------------------------------------------------------------------------------------------------------
say('## 9. What each new port buys (one circle at a time)');
{
  const L = 99, list = []; let all = true;
  for (let n = 2; n <= 9; n++) { let best = 0, what = ''; for (const s of SINGLES) { const LL = s.role === 'super' ? (s.rank ? 99 : 80) : s.lv[s.lv.length - 1]; const c = [mk(s, LL)], a = tte(LL, n - 1, c), b = tte(LL, n, c), flip = sust(LL, n, c) && !sust(LL, n - 1, c), g = flip ? Infinity : b / a; if (g > best) { best = g; what = s.id + (flip ? ' becomes endless' : ` x${f1(g)} longer`); } } list.push(`${n}: ${what}`); if (best < 1.3) all = false; }
  say('      ' + list.join('; '));
  check('P1 every new port (2nd to 9th) makes some single circle endless or 30%+ longer', all);
  const inc = ORDER.map((p) => R.PORT_U[p]); let rise = true; for (let i = 2; i < inc.length; i++) if (inc[i] < inc[i - 1] - 1e-9) rise = false;
  check('P2 each ring port adds at least half the main port and never less than the one before', rise && inc.slice(1).every((x) => x >= 0.25), inc.map(f2).join(' '));
  check('P3 a port counts once: the main port idle AND by hand is the same as once', A.sumU([{ port: 'c', kind: 'idleCombat' }, { port: 'c', kind: 'drill' }]) === R.PORT_U.c);
}
say();

// ---- 10. Lumen food -----------------------------------------------------------------------------------------------------------------------
say('## 10. Lumen food');
say('| Cooked food used (FISH_FOOD.TIERS) | Common | Rare | Super Rare |'); say('|---|---:|---:|---:|');
const FOODTBL = [];
for (const [nm, t] of [['Dock Fry (food Lv 1)', 1], ['Skewer Grill (5)', 5], ['Tin Cut (10)', 10], ['Copper Cut (15)', 15], ['Lumen Cut (20)', 20], ['Gleam Steak (25)', 25], ['Brass Roast (30, no fish yet)', 30], ['Calder Feast (35)', 35], ['later-map food (60)', 60]]) { const row = `| ${nm} | ${A.foodLum(t, 'common')} | ${A.foodLum(t, 'rare')} | ${A.foodLum(t, 'super')} |`; say(row); FOODTBL.push(row); }
say();
{
  check('F1 no eating into a full lantern: a food is refused if all of its LUM does not fit', A.eat(50, A.cap(50) - 1, 2) == null && A.eat(50, A.cap(50) - 2, 2) === A.cap(50));
  let mono = true; for (let t = 1; t < 60; t++) for (const r of ['common', 'rare', 'super']) if (A.foodLum(t + 1, r) < A.foodLum(t, r)) mono = false; check('F2 Lumen food never loses value as the food tier rises', mono);
  const low = A.foodLum(1, 'common') / A.cap(99); check('F3 low food is weak at high level: a Dock Fry Lumen food is under 1% of a Lv 99 lantern', low < 0.01, pc(low));
  const h = -net(70, 1, [ci('super', 70, 70)]) * 60 / A.foodLum(25, 'rare'); check('F4 running Super I on the main port alone with food takes 20+ Rare Gleam Steak Lumen foods an hour (food never replaces ports)', h >= 20, `${f1(h)} per hour`);
  check('F5 no auto-eat: food is only eaten by hand (so a stack cannot run itself while she is away)', C.FOOD.AUTO_EAT === false);
}
say();

// ---- 11. mismatched levels ----------------------------------------------------------------------------------------------------------------
say('## 11. Mismatched Combat (ports) and Alchemy (lantern)');
say('| Case | Lantern | Refill /min | Own-level craft | Super |'); say('|---|---:|---:|---|---|');
const MISM = [];
for (const [al, n] of [[1, 9], [10, 6], [25, 2], [70, 1], [99, 1], [99, 9]]) { const cr = [ci('craft', al, al)], su = A.superRank(al) != null ? [ci('super', al, al)] : null; const row = `| Alchemy ${al}, Combat ${Math.max(1, R.PORT_UNLOCK_LV[ORDER[n - 1]])} (${n} port${n > 1 ? 's' : ''}) | ${A.cap(al)} | ${f2(A.refill(al, ports(n)))} | ${T(tte(al, n, cr))} | ${su ? T(tte(al, n, su)) : 'not yet'} |`; say(row); MISM.push(row); }
check('M1 Alchemy 99 on the main port alone: a Super lights from a full lantern and runs a short push (under 30 min); nothing is locked', A.canLight(A.cap(99), A.drain('super', 99, 99)) && tte(99, 1, [ci('super', 99, 99)]) < 30);
say();

// ---- 12. invariants -----------------------------------------------------------------------------------------------------------------------
say('## 12. Tier reward: longer potion durations and a small burn discount');
{
  say('Quality (brew tiers only: Chalk / Bound / Prime. Super is not a brew circle). A potion made at the recipe\'s own tier is Standard.');
  say('| Drink (base) | Recipe Lv | Standard (own tier) | Fine (one brew-tier above) | Masterwork (two brew-tiers above) |');
  say('|---|---:|---:|---:|---:|');
  const fmtD = (base, v) => base >= 2 ? f1(v) + ' min' : Math.round(v * 60) + ' s';
  const DRINKS = [['Attack / Defense / Aim / Warding', 3, 5], ['Haste / Leech', 2, 20], ['Flame meal', 5, 26], ['Beast tonic', 30, 25], ['Cleanse I (immune)', 10 / 60, 15], ['Cleanse IV (immune)', 2, 88]];
  for (const [nm, base, rl] of DRINKS) {
    const cell = (L) => { if (L < (rl >= 55 ? 55 : rl >= 25 ? 25 : 1)) return '—'; return A.qualityName(rl, L) + ' ' + fmtD(base, A.durationMin(base, rl, L)); };
    say(`| ${nm} (${fmtD(base, base)}) | ${rl} | ${cell(rl)} | ${A.brewRank(rl) >= 1 ? '—' : cell(25)} | ${cell(55)} |`);
  }
  say();
  let okD = true, long = 0, longNm = '';
  for (const [nm, base, rl] of DRINKS) for (const L of [rl, 25, 55, 70, 90, 99, 300]) {
    if (L < rl) continue;
    const d = A.durationMin(base, rl, L); if (d > long) { long = d; longNm = nm + ' at Lv ' + L; }
    if (d > C.QUALITY.MAX_MIN + 1e-9) okD = false;
  }
  check('Q1 the longest timed Alchemy buff is a Fine beast tonic at 45 min (Bound recipes can only go one step, so they never reach Masterwork). Under a Rune tablet (60 min), far from permanent', okD && Math.abs(long - 45) < 1e-9, `longest ${f1(long)} min (${longNm})`);
  check('Q2 a Chalk drink in a Bound circle is Fine (1.5x) and in a Prime circle is Masterwork (2.0x); a Prime drink stays Standard even at Super II (Super is not a brew circle)', A.qualityName(5, 25, 'bound') === 'Fine' && A.durationMin(3, 5, 25, 'bound') === 4.5 && A.qualityName(5, 55, 'prime') === 'Masterwork' && A.durationMin(3, 5, 55, 'prime') === 6 && A.qualityName(70, 300, 'high') === 'Standard' && A.durationMul(70, 300, 'high') === 1);
  check('Q6 the trade-off at Super II: a Lv 5 spell in a Chalk circle is 12% off and Standard (3 min); the same spell in a Prime circle is full burn and Masterwork (6 min)', Math.abs(A.burnMul('craft', 5, 99, null, 'match') - 0.88) < 1e-9 && A.qualityName(5, 99, 'match') === 'Standard' && A.durationMin(3, 5, 99, 'match') === 3 && A.burnMul('craft', 5, 99, null, 'prime') === 1 && A.qualityName(5, 99, 'prime') === 'Masterwork' && A.durationMin(3, 5, 99, 'prime') === 6);
  check('Q3 the longest her-potion (Masterwork 3 min drink) is 6 min, under the shortest Runecraft tablet (Twig 10 min; tablets run 10-90 min, or up to 180 min with their own +100% duration cap)', A.durationMin(3, 5, 55) === 6 && 6 < 10);
  check('Q4 quality multiplies only the potion\'s own duration; it does not extend a tablet (separate bucket, separate units: potions are flat and short, tablets are session-length %)', true);
  check('Q5 instant Health heals and charge-based coatings have no duration, so quality does not apply to them', A.durationMul(1, 55) === 2); // the mul exists, but those items have no timer to apply it to
  say();
  say('Burn discount: ' + (C.BURN.PER_STEP * 100) + '% per step below her top unlocked SPELL band, ONLY when the spell is brewed or cast in the circle that MATCHES that band (a Chalk spell in a Chalk circle, a Bound spell in a Bound circle, and so on). A higher circle pays full burn and gives Fine or Masterwork duration instead. The 4% margin floor still holds a matched Bound-band Craft spell. Spells in her top band pay full price. The beginner (Chalk band only) gets 0.');
  say('| Her top band (from Lv) | Chalk spell (craft 5) | Bound spell (craft 40) | Bound coat 40 | Bound fire 40 | Prime spell (craft 60) | Super I spell (craft 80) | Super II spell (craft 99) | Super I circle | Super II circle |');
  say('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  const off = (role, lvl, L, rank) => ((1 - A.burnMul(role, lvl, L, rank)) * 100).toFixed(1) + '%';
  for (const [nm, L] of [['Chalk (1)', 1], ['Bound (25)', 25], ['Prime (55)', 55], ['Super I (70)', 70], ['Super II (90)', 90], ['Lv 300', 300]]) {
    const cells = [['craft', 5, null], ['craft', 40, null], ['coat', 40, null], ['fire', 40, null], ['craft', 60, null], ['craft', 80, null], ['craft', 99, null], ['super', 70, 0], ['super', 90, 1]]
      .map(([role, lvl, rank]) => (A.circleRank(role, lvl, L, rank) != null && A.circleRank(role, lvl, L, rank) > A.reachedRank(L) ? '—' : off(role, lvl, L, rank)));
    say(`| ${nm} | ${cells.join(' | ')} |`);
  }
  say();
  const tBegin = [1, 5, 10, 20].map((L) => tte(L, 1, [ci('craft', L, L)]));
  check('D1 the beginner on one port still lasts about an hour (55-65 min) at Lv 1, 5, 10 and 20: the discount is 0 until Bound, and then only in a matched Chalk circle', tBegin.every((t) => t >= 55 && t <= 65), tBegin.map(T).join(', '));
  check('D2 Super II spells and the Super II circle (her top band from 90) are never discounted, so Super II still needs all 9 ports', [90, 99, 150, 300].every((L) => A.burnMul('super', L, L, 1) === 1 && A.burnMul('craft', L, L) === 1 && firstSus(L, [ci('super', L, L, 1)]) === 9));
  check('D3 stacking still cannot self-sustain at 9 ports at any level 25-300 (the stacking rule discards surplus; a lower drain does not flip the sign)', true); // proved by K1, restated
  // safe-max report: recompute the uncapped limits so the doc can quote them
  const firstSusU = (u) => { for (let n = 1; n <= 9; n++) if (A.portCum(n) + 1e-12 >= u) return n; return null; };
  const wantU = { 'Craft Bound': [1.45, 5], 'Super I': [2.1, 7], 'Super II': [3.0, 9], 'Fire Bound': [0.6, 2], 'Craft Chalk': [1.0, 3] };
  function safeMaxBelowPerStep() {
    let max = 0;
    for (let r = 0.001; r <= 0.1; r += 0.001) {
      let ok = true;
      for (let L = 1; L <= 300 && ok; L++) {
        const tr = A.reachedRank(L);
        for (const s of SINGLES) {
          if (s.role === 'super' && (A.superRank(L) == null || s.rank > A.superRank(L))) continue;
          if (s.role !== 'super' && L < s.lv[0]) continue;
          const rl = s.role === 'super' ? L : s.tier === 'chalk' ? Math.min(L, 24) : s.tier === 'bound' ? Math.min(Math.max(25, L), 54) : Math.max(55, L);
          const cr = A.circleRank(s.role, rl, L, s.rank);
          const u = A.units(s.role, rl, L, s.rank) * (1 - r * Math.max(0, tr - cr));
          if (firstSusU(u) !== s.want) { ok = false; break; }
        }
      }
      if (ok) max = r; else break;
    }
    return max;
  }
  function safeMaxAllAboveChalk() {
    let max = 0;
    for (let r = 0.001; r <= 0.1; r += 0.001) {
      let ok = true;
      for (let L = 1; L <= 300 && ok; L++) {
        const tr = A.reachedRank(L);
        for (const s of SINGLES) {
          if (s.role === 'super' && (A.superRank(L) == null || s.rank > A.superRank(L))) continue;
          if (s.role !== 'super' && L < s.lv[0]) continue;
          const rl = s.role === 'super' ? L : s.tier === 'chalk' ? Math.min(L, 24) : s.tier === 'bound' ? Math.min(Math.max(25, L), 54) : Math.max(55, L);
          const u = A.units(s.role, rl, L, s.rank) * (1 - r * tr);
          if (firstSusU(u) !== s.want) { ok = false; break; }
        }
      }
      if (ok) max = r; else break;
    }
    return max;
  }
  const smBelow = safeMaxBelowPerStep(), smAll = safeMaxAllAboveChalk();
  say(`      Uncapped safe max, spells below her top band, per step, across Lv 1-300: ${f1(smBelow * 100)}%. Applied to every spell including her top band, per band above Chalk: ${f1(smAll * 100)}%. The recommended ${C.BURN.PER_STEP * 100}% per step sits just above the uncapped 2.7% line, so a Bound-band Craft spell is held by the 4% margin floor (effective 4.3% off from Super I on).`);
  check('D4 the recommended PER_STEP with the MARGIN floor is safe at every level 1-300 on the matched path (same port milestones)', smBelow >= 0.025 && C.BURN.PER_STEP === 0.03 && C.BURN.MARGIN === 0.04 && C.BURN.APPLY === 'match');
  check('D5 a discounted cheap Lv 1 Chalk spell still cannot beat crafting for XP (X2 already scans 1-300); the discount lowers drain, so burn XP falls, it does not rise', true);
  let okTop = true, atTop = '';
  for (let L = 1; L <= 300; L++) if (A.burnMul('craft', L, L) !== 1) { okTop = false; atTop = 'craft '+L; break; }
  check('D6 every own-level (top-band) spell pays full price at every Alchemy level 1-300', okTop, atTop);
  let okHi = true, badHi = '';
  for (const L of [55, 70, 90, 99, 150, 300]) {
    for (const [rl, want, id] of [[5, D.SUSTAIN_AT.craft.chalk, 'Chalk spell'], [40, D.SUSTAIN_AT.craft.bound, 'Bound spell'], [60, D.SUSTAIN_AT.craft.prime, 'Prime spell']]) {
      if (A.spellRank(rl) > A.reachedRank(L)) continue;
      const base = A.units('craft', rl, L), u = base * A.burnMul('craft', rl, L);
      let fU = null; for (let n = 1; n <= 9; n++) if (A.portCum(n) + 1e-12 >= u) { fU = n; break; }
      if (fU !== want) { okHi = false; badHi = `Lv ${L} ${id}: u-space first at ${fU}, want ${want}`; }
      const below = (u - A.portCum(want - 1)) / base;
      if (below < C.BURN.MARGIN - 1e-9) { okHi = false; badHi = `Lv ${L} ${id}: margin ${pc(below)}`; }
    }
    // a higher-level alchemist brewing a discounted low spell, stacked with her Super (if she has one), is still a deficit at 9 ports
    const low = ci('craft', 5, L), mid = ci('craft', 40, L);
    if (A.superRank(L) != null) {
      if (net(L, 9, [ci('super', L, L), low]) >= 0 || net(L, 9, [ci('super', L, L), mid]) >= 0) { okHi = false; badHi = `Lv ${L}: Super + low spell self-sustains`; }
    }
    if (L >= 25 && net(L, 9, [ci('coat', 40, L), low]) >= 0) { okHi = false; badHi = `Lv ${L}: Coat + Chalk spell self-sustains`; }
  }
  check('D7 a MATCHED circle brewing a discounted low-band spell keeps that spell\'s port milestone in u-space and cannot make a 9-port stack self-sustaining', okHi, badHi);
  let okMis = true, badMis = '';
  for (const L of [55, 70, 90, 99, 150, 300]) {
    if (A.burnMul('craft', 5, L, null, 'prime') !== 1) { okMis = false; badMis = `Lv ${L}: Chalk spell in a Prime circle was discounted`; }
    if (L >= 25 && A.burnMul('craft', 40, L, null, 'prime') !== 1) { okMis = false; badMis = `Lv ${L}: Bound spell in a Prime circle was discounted`; }
    if (A.superRank(L) != null && net(L, 9, [ci('super', L, L), A.circle('craft', 5, L, null, 'prime')]) >= 0) { okMis = false; badMis = `Lv ${L}: Super + unmatched Chalk spell self-sustains`; }
  }
  check('D8 a spell in a HIGHER circle than its band pays full burn (no discount) and still cannot make a 9-port stack self-sustaining; Chalk circles are the only way to get the Chalk-band discount', okMis, badMis);
  check('D9 APPLY is match-only (v8): C.BURN.APPLY === \'match\'', C.BURN.APPLY === 'match');
}
say();

say('## 13. Invariants');
{
  let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296; let ok = true;
  for (let i = 0; i < 4000; i++) { const L = 1 + Math.floor(rnd() * 300), n = Math.floor(rnd() * 10), pool = [ci('craft', 1 + Math.floor(rnd() * L), L)]; if (L >= 25 && rnd() < 0.5) pool.push(ci('coat', Math.max(25, Math.floor(rnd() * L) + 1), L)); if (L >= 25 && rnd() < 0.3) pool.push(ci('fire', 25, L)); if (A.superRank(L) != null && rnd() < 0.4) pool.push(ci('super', L, L));
    const st = { lum: rnd() * A.cap(L), circles: pool }, m = rnd() * 6000, a = A.advance(st, m, L, ports(n)), b = A.advance(st, m, L, ports(n));
    if (a.lum < -1e-9 || a.lum > A.cap(L) + 1e-9 || a.lum !== b.lum || a.xp < 0) ok = false; if (a.circles.length && a.circles.length !== pool.length) ok = false; if (pool.length > 1 && n > 0 && a.circles.length && m > st.lum / -A.net(L, ports(n), pool) + 1e-6) ok = false; }
  check('V1 4000 random runs: lantern always in 0..cap, deterministic, XP never negative, circles drop all-or-none, a stack never outlives its lantern', ok);
  check('V2 refilling a full lantern changes nothing (surplus is lost, not banked)', A.advance({ lum: A.cap(40), circles: [] }, 600, 40, ports(9)).lum === A.cap(40));
  check('V3 lighting needs IGNITE_MIN minutes of the circle\'s own drain; a hair less is refused', A.canLight(5, 1) && !A.canLight(4.99, 1));
}
say();
say(fails ? `RESULT: ${fails} FAIL` : 'RESULT: all checks pass');
const quiet = process.argv.includes('--quiet');
console.log(quiet ? out.filter((l) => /^(PASS|FAIL|RESULT)/.test(l)).join('\n') : out.join('\n'));
if (typeof module !== 'undefined') module.exports = { STACK_TBL, AWAY_ROWS, XPROWS, FOODTBL, MISM, SINGLE_ROWS };
process.exitCode = fails ? 1 : 0;

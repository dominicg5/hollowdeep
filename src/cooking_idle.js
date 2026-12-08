/* ---------- IDLE COOKING (Art's idle_menu_*_v2 mockups, approved by Dominic via Art, 6 Dec 2026): her fourth idle activity, through the same centre tether slot of the Lumen Circle and the same Idle Menu as idle combat / mining / fishing.
   She cooks the raw fish of the species she queued from the Stringer, in the order she picked them, at a fire, and it only STARTS when she is already within reach of the Ledge fireplace or a dock campfire (COOKING_CFG.FIRE; out of reach: the short toast, nothing starts, she never auto-walks). Once running it keeps paying wherever she goes, and for time away. REWARDS COME FROM THE ONE IDLE TIMER
   (IdleCombat.accrue, src/idle_combat.js), exactly like idle mining: every IDLE_CFG.TIMER.TICK_S seconds, and on return from time away (from the saved S.idle.main.at, 72 h cap), the elapsed real time is cooked in ONE batch with the same step
   the fire panel uses (Cooking.cookN): the head species first, its rarities lowest first, one cook per COOKING_CFG.TIME seconds at her Cooking level (a level-up inside a batch speeds the rest up), 1 raw fish -> 1 food in the BACKPACK, the fish's
   Fishing XP per cook. A species the Cooking level does not reach (the gate) is skipped, never cooked. It stops (and tells the timer to switch off) when the backpack has no room for the next food or no raw fish of the queue are left.
   Nothing here draws the Idle Menu: the row, the setup card, the running card and the away card are src/cooking_idle_ui.js (IdleCookUI), hooked into src/idle_menu.js's Idle Task registry. S.idle.main = { mode: 'cooking', kind: 'cooking', name: <fire name>, queue: [<species>], fire: { type, i }, acc: <s into the current cook>, ... }.
   Every number is COOKING_CFG (TIME, IDLE). ---------- */
const IdleCook = (() => {
  const C = COOKING_CFG, I = C.IDLE, CK = Cooking, has = () => typeof S !== 'undefined' && !!S && typeof IdleCombat !== 'undefined';
  const main = () => { const m = has() ? IdleCombat.main() : null; return m && m.mode === I.MODE ? m : null; };
  const on = () => !!main();
  const say = (t) => { if (typeof toast === 'function') toast(t); };
  const evt = () => { try { window.dispatchEvent(new CustomEvent('hd:idle', { detail: { main: IdleCombat.main() } })); } catch (e) {} };
  const WS = () => CK.wsM();
  const here = () => (typeof Explore !== 'undefined' && Explore.on && Explore.here ? Explore.here() : null);

  // ---- which fire: only one she is already within reach of (Dominic 6 Dec: she has to be close to start). A dock campfire in reach, else the Ledge fireplace when she stands at it, else none
  const fireName = (f) => C.TEXT.FIRE[f && f.type === 'hearth' ? 'hearth' : 'camp'];
  const fireSpot = (f) => { const q = f && f.type === 'camp' ? CK.FS()[f.i] : null; return q ? { x: q.x, y: q.z, r: q.r } : null; };
  function nearFire(f) { if (!f) return false; if (f.type === 'hearth') return CK.hearthNear(); const sp = fireSpot(f), h = here(); return !!(sp && h) && Math.hypot(h[0] - sp.x, h[1] - sp.y) <= sp.r + C.FIRE.REACH_M * WS(); }
  function pickFire() { const h = here(), L = CK.FS(); if (h) { let bi = -1, bd = Infinity; L.forEach((q, i) => { const d = Math.hypot(q.x - h[0], q.z - h[1]); if (nearFire({ type: 'camp', i }) && d < bd) { bd = d; bi = i; } }); if (bi >= 0) return { type: 'camp', i: bi }; } return CK.hearthNear() ? { type: 'hearth', i: 0 } : null; }

  // ---- the queue and what the timer pays ----
  const queueOf = (m) => ((m && m.queue) || []).slice();
  function headOf(q) { for (const sp of q) { const g = CK.speciesOf(sp); if (g && g.ok && g.n > 0) return g; } return null; }
  // XP/h and cooks/h of a queue now (the head species' first rarity): the number the menu shows and the timer pays at
  function rateFor(q, away) { q = (q || []).filter((sp) => CK.speciesOf(sp)); const lv = CK.level(), bad = (why) => ({ ok: false, why, cooksH: 0, xpH: 0, killsH: 0, coinsH: 0 });
    if (!q.length) return bad('empty'); const g = headOf(q); if (!g) return bad(q.some((sp) => CK.speciesOf(sp)) ? 'level' : 'empty');
    if (typeof Craft !== 'undefined' && !Craft.fits('bag', g.item, 1)) return bad('full');
    const cooksH = 3600 / CK.secsAt(lv) * (away ? I.AWAY_EFF : 1); return { ok: true, cooksH, xpH: cooksH * g.xp, killsH: 0, coinsH: 0, cooking: lv, head: g.sp }; }
  const rate = (m, away) => rateFor(queueOf(m), away);
  const mainRate = (m, away) => rate(m || main(), away);

  // ---- start / stop ----
  function start(list) { if (!has() || typeof Craft === 'undefined') return { ok: false, why: 'noidle' }; if (typeof TetherPorts !== 'undefined' && !TetherPorts.canRun(I.SLOT)) return { ok: false, why: 'port' };
    const q = (list || []).filter((sp, i, a) => CK.speciesOf(sp) && a.indexOf(sp) === i), r = rateFor(q); if (!q.length) return { ok: false, why: 'empty' }; const f = pickFire(); if (!f) { CK.tooFar(); return { ok: false, why: 'far' }; } /* (not within reach of a fire: the short toast, nothing starts) */ if (!r.ok) { if (r.why === 'full' && typeof toast === 'function') toast(C.TEXT.FULL); return { ok: false, why: r.why }; }
    CK.stop('swap'); if (typeof Fishing !== 'undefined' && Fishing.stopActive) { try { Fishing.stopActive('quiet'); } catch (e) {} } if (IdleCombat.main()) IdleCombat.stop('quiet'); /* the other activity pays up to now, then she switches */
    const now = Date.now(), c = CK.st(); if (c) { c.iq = q.slice(); }
    IdleCombat.st().main = { mode: I.MODE, kind: I.MODE, name: fireName(f), level: 0, queue: q, fire: f, anchor: null, target: null, state: 'cooking', since: now, at: now, frac: 0, acc: 0, kills: 0, cooked: 0, ore: 0, xp: 0, coins: 0 };
    if (typeof LumenCircle !== 'undefined') { try { const sl = LumenCircle.slot(I.SLOT); if (!(sl && sl.task && typeof LUMEN_CIRCLE_CFG !== 'undefined' && String(sl.task).indexOf(LUMEN_CIRCLE_CFG.LINK.PREFIX) === 0)) LumenCircle.setTask(I.SLOT, I.TASK); LumenCircle.setActive(I.SLOT, true); } catch (e) {} }
    if (typeof save === 'function') save(); evt(); return { ok: true, queue: q, fire: f }; }
  const stopIdle = (why) => (on() ? IdleCombat.stop(why || 'stop') : false);
  function stop(m, why) { if (why === 'full') { say(C.TEXT.FULL); return true; } return why === 'quiet' || why === 'empty'; }

  // ---- each map frame (IdleCombat.tick routes here): only the picture of the state. She does not walk to the fire (she had to be there to start); the cooking itself is paid by the timer, near the fire or not ----
  const setState = (m, s) => { if (m.state === s) return; m.state = s; evt(); };
  function tick(m) { if (!here()) return setState(m, 'paused'); setState(m, rate(m).ok ? 'cooking' : 'waiting'); }

  // ---- THE TIMER'S PAYOUT (called by IdleCombat.accrue for a cooking main): cook the elapsed time off the queue, in order ----
  function credit(m, ms, away, extra) { const q = queueOf(m), made = {}, lv0 = CK.level(); let n = 0, xp = 0, why = '', guard = 0, spentS = 0; const eff = away ? I.AWAY_EFF : 1; let budget = (ms / 1000) * eff + (m.acc || 0);
    while (guard++ < 400) { const live = q.filter((sp) => CK.speciesOf(sp)); q.length = 0; q.push(...live); // (a species whose fish are gone has left the queue; the rest move up)
      if (!q.length) { why = 'empty'; break; } const g = headOf(q); if (!g) { why = 'level'; break; }
      const lv = CK.level(), t = CK.secsAt(lv), room = Craft.room('bag', g.item); if (room < 1) { why = 'full'; break; }
      let k = Math.min(g.rars[0].n, room, Math.floor(budget / t + 1e-9)); if (k < 1) break;
      const per = g.rars[0].xp; if (per > 0) { const need = Skills.xpToReach(lv + 1) - Skills.xp(C.SKILL); k = Math.min(k, Math.max(1, Math.ceil(need / per - 1e-9))); } // (stop at the level-up so the next cooks use the faster time)
      const r = CK.cookN(g.sp, g.rars[0].r, k); if (!r.n) { why = 'full'; break; }
      budget -= r.n * t; spentS += r.n * t; n += r.n; xp += r.xp; made[g.item] = (made[g.item] || 0) + r.n; }
    const rest = q.filter((sp) => CK.speciesOf(sp)); if (!rest.length && !why) why = 'empty';
    m.queue = rest; m.acc = why ? 0 : Math.max(0, Math.min(budget, CK.secsAt(CK.level()))); m.frac = 0; m.cooked = (m.cooked || 0) + n; m.xp = (m.xp || 0) + xp;
    const lv1 = CK.level(), r = rateFor(rest.length ? rest : queueOf(m), away), stopNow = why === 'full' || why === 'empty';
    const b = { mode: I.MODE, kind: I.MODE, id: I.MODE, name: m.name, level: 0, kills: 0, ore: 0, mined: 0, xp, coins: 0, lost: 0, ms, source: away ? 'away' : 'timer', away: !!away, rate: r, at: Date.now(), reason: why === 'level' ? 'level' : why === 'full' ? 'full' : why === 'empty' ? '' : (r.ok ? '' : r.why), stop: stopNow ? why : null,
      ext: { cooked: n, food: made, levelFrom: lv0, levelTo: lv1, left: rest.length, activeMs: Math.round(spentS / eff * 1000) } };  /* (away v2) activeMs: how long the fire really burned inside the gap: the Cooking row's time */
    if (extra) Object.assign(b, extra);
    if (n > 0 && typeof save === 'function' && !away) save(); try { window.dispatchEvent(new CustomEvent('hd:idlebatch', { detail: b })); } catch (e) {} return b; }

  if (typeof IdleCombat !== 'undefined' && IdleCombat.registerMode) IdleCombat.registerMode(I.MODE, { rate: mainRate, credit, tick, stop });
  return { CFG: C, main, on, start, stop: stopIdle, rate, rateFor, mainRate, credit, queueOf, headOf, pickFire, fireName };
})();

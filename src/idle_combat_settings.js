/* ---------- (Dominic t961u / t962u) IDLE COMBAT SETTINGS: a gear on a running idle combat task (Idle Menu, Idle Task
   view) opens a cream/brown sheet. Combat only — not idle mining or other IDLE_TASKS. Two controls:
   1. "Wait for HP to recover": when on, after a fight (the same moment IdleCombat already checks), if her HP is below
      REST_BELOW she stops and rests on the existing out-of-combat regen (Combat.REGEN / playerStats().regen, no new
      numbers) until REST_TO (the chosen threshold, default 80%). REST_BELOW stays in this table (default 30%).
   2. "Eat food from vault" plus a food picker. Food is not in the game yet: the picker shows "No food yet". The food
      system plugs in later through IdleCombatSettings.food.hook({ getFoods, consume }).
   Stored on the save as S.idle.settings (global for idle combat, not per slot: only one idle combat main exists).
   IdleCombatSettings.migrate() fills defaults on old saves (load() in src/game.js calls it; get() also migrates).
   Offline/accrue already simulates HP in IdleCombat.rate as rest time tR. When wait is off, tR is 0. When wait is on,
   tR is only the time to climb back to REST_TO if a fight would leave her below REST_BELOW after the walk regen. ---------- */
const IDLE_COMBAT_SET = {
  V: 1,
  WAIT_DEFAULT: true,     // the visible fight already rested between kills; the box starts checked
  REST_BELOW: 0.30,       // start resting when HP is under this share of max (after a fight, not mid-swing)
  REST_TO: 0.80,          // resume attacking once HP reaches this share (the player's threshold)
  REST_TO_MIN: 0.35,      // threshold floor (always above REST_BELOW)
  REST_TO_MAX: 1,
  REST_BELOW_MIN: 0.05,
  STEP: 0.05,             // 5% stepper
  ICON: 'assets/ui/icons/btn_tether_settings_idle.webp',
  ICON_ON: 'assets/ui/icons/btn_tether_settings_pressed.webp',
  TEXT: {
    settings: 'Settings',
    title: 'Idle combat settings',
    wait: 'Wait for HP to recover',
    restTo: 'Resume at {n}% HP',
    restBelow: 'Rest when below {n}% HP',
    eat: 'Eat food from vault',
    food: 'Food',
    noFood: 'No food yet',
    back: 'Back',
  },
};
const IdleCombatSettings = (() => {
  const C = IDLE_COMBAT_SET, T = C.TEXT;
  const has = () => typeof S !== 'undefined' && !!S;
  const clampTo = (n) => {
    n = Math.round((+n || C.REST_TO) / C.STEP) * C.STEP;
    return Math.max(C.REST_TO_MIN, Math.min(C.REST_TO_MAX, Math.round(n * 100) / 100));
  };
  const pct = (n) => Math.round((+n || 0) * 100);

  function migrate(s) {
    s = s || (has() ? S : null); if (!s) return s;
    if (!s.idle || typeof s.idle !== 'object' || Array.isArray(s.idle)) s.idle = { v: (typeof IDLE_CFG !== 'undefined' && IDLE_CFG.V) || 1, main: null, last: null };
    let q = s.idle.settings;
    if (!q || typeof q !== 'object' || Array.isArray(q)) q = s.idle.settings = {};
    q.v = C.V;
    q.waitHp = q.waitHp == null ? C.WAIT_DEFAULT : !!q.waitHp;
    q.restTo = clampTo(q.restTo);
    q.eatFood = !!q.eatFood;
    q.foodId = (typeof q.foodId === 'string' && q.foodId) ? q.foodId : null;
    return s;
  }

  function get() {
    migrate(has() ? S : null);
    const q = (has() && S.idle && S.idle.settings) || {};
    const restTo = clampTo(q.restTo);
    const restBelow = Math.max(C.REST_BELOW_MIN, Math.min(C.REST_BELOW, restTo - C.STEP));
    return { waitHp: q.waitHp == null ? C.WAIT_DEFAULT : !!q.waitHp, restBelow, restTo, eatFood: !!q.eatFood, foodId: q.foodId || null };
  }

  function set(patch) {
    migrate(has() ? S : null);
    const q = has() ? S.idle.settings : {};
    if (patch && typeof patch === 'object') {
      if ('waitHp' in patch) q.waitHp = !!patch.waitHp;
      if ('restTo' in patch) q.restTo = clampTo(patch.restTo);
      if ('eatFood' in patch) q.eatFood = !!patch.eatFood;
      if ('foodId' in patch) q.foodId = patch.foodId ? String(patch.foodId) : null;
    }
    if (typeof save === 'function') save();
    try { window.dispatchEvent(new CustomEvent('hd:idlesettings', { detail: get() })); } catch (e) {}
    return get();
  }

  // visible fight: after a kill (IdleCombat.tick, once she is no longer in a swing), rest while wait is on
  function shouldRest(hp, max, restOn) {
    const s = get(); if (!s.waitHp || !(max > 0)) return false;
    if (restOn) return hp < s.restTo * max;
    return hp < s.restBelow * max;
  }

  // offline / accrue: seconds of rest per kill-cycle. 0 when wait is off. Uses the same regen the rate() already had.
  function restSec(Dk, regen, tW, maxHP) {
    const s = get(); if (!s.waitHp || !(regen > 0) || !(maxHP > 0)) return 0;
    const start = s.restTo * maxHP, after = start - (Dk || 0) + regen * (tW || 0);
    if (after >= s.restBelow * maxHP) return 0;
    return Math.max(0, (start - after) / regen);
  }

  // ---- food hook (empty until the vault food system exists; do not invent items or heal amounts) ----
  let _foods = () => [], _consume = () => false;
  const food = {
    getFoods: () => { try { return _foods() || []; } catch (e) { return []; } },
    consume: (id) => { try { return !!_consume(id); } catch (e) { return false; } },
    hook: (h) => { if (!h || typeof h !== 'object') return food; if (typeof h.getFoods === 'function') _foods = h.getFoods; if (typeof h.consume === 'function') _consume = h.consume; return food; },
  };
  // later: if eatFood is on and a food is selected, consume() can be called from idle combat; heal numbers come from the food system
  function tryEat() { const s = get(); if (!s.eatFood || !s.foodId) return false; return food.consume(s.foodId); }

  const gearHTML = () => {
    const m = typeof IdleCombat !== 'undefined' && IdleCombat.main && IdleCombat.main();
    if (!m || (m.mode && m.mode !== 'combat')) return '';
    return `<button class="imSet" data-act="cset" data-idle-set="1" aria-label="${T.settings}" title="${T.settings}"></button>`;
  };

  const chk = (act, on, lab) => `<label class="imChk" data-act="${act}"><input type="checkbox" data-act="${act}"${on ? ' checked' : ''}><span class="box"></span>${lab}</label>`;

  function sheetHTML() {
    const s = get(), foods = food.getFoods();
    let foodBody = `<div class="imEmpty" data-idle-food="empty"><span>${T.noFood}</span></div>`;
    if (foods.length) {
      foodBody = `<div class="imList" data-idle-food="list">` + foods.map((f) => {
        const id = f && (f.id || f.kind) || '', name = (f && f.name) || id || 'Food', on = s.foodId === id;
        return `<button class="imRow${on ? ' on' : ''}" data-act="food" data-id="${id}"${id ? '' : ' disabled'}><span class="txt"><span class="nm">${name}</span></span></button>`;
      }).join('') + `</div>`;
    }
    return `<div class="imTR" data-idle-set-sheet="1"><div class="imT">${T.title}</div><button class="imB ghost sm" data-act="back">${T.back}</button></div>`
      + `<div class="imSetBody">`
      + chk('waitHp', s.waitHp, T.wait)
      + (s.waitHp ? `<div class="imStepWrap"><div class="imSub">${T.restTo.replace('{n}', pct(s.restTo))}</div>`
        + `<div class="imStep"><button type="button" class="imB ghost sm" data-act="hpTo" data-d="-1" aria-label="Lower">−</button>`
        + `<span class="imStepVal">${pct(s.restTo)}%</span>`
        + `<button type="button" class="imB ghost sm" data-act="hpTo" data-d="1" aria-label="Raise">+</button></div>`
        + `<div class="imHint">${T.restBelow.replace('{n}', pct(s.restBelow))}</div></div>` : '')
      + chk('eatFood', s.eatFood, T.eat)
      + (s.eatFood ? `<div class="imFood"><div class="imSub">${T.food}</div>${foodBody}</div>` : '')
      + `</div>`;
  }

  function onAct(act, el) {
    const boxOf = (el) => (el && el.matches && el.matches('input[type=checkbox]') ? el : el && el.querySelector && el.querySelector('input[type=checkbox]'));
    if (act === 'waitHp') { const box = boxOf(el); set({ waitHp: !!(box && box.checked) }); return true; }
    if (act === 'eatFood') { const box = boxOf(el); set({ eatFood: !!(box && box.checked) }); return true; }
    if (act === 'hpTo') { set({ restTo: get().restTo + ((el && +el.dataset.d) || 0) * C.STEP }); return true; }
    if (act === 'food') { set({ foodId: (el && el.dataset.id) || null }); return true; }
    return false;
  }

  const CSS = `
#idleMenu .imSet{flex:none;width:36px;height:36px;margin-left:4px;border:0;padding:0;border-radius:50%;background:url(${C.ICON}) center/contain no-repeat;cursor:pointer;-webkit-tap-highlight-color:transparent}
#idleMenu .imSet:active{background-image:url(${C.ICON_ON})}
#idleMenu .imSetBody{display:flex;flex-direction:column;gap:8px;padding:4px 0 2px;overflow-y:auto;-webkit-overflow-scrolling:touch}
#idleMenu .imChk{display:flex;align-items:center;gap:10px;font:15px ${'"Bree Serif",Georgia,serif'};color:#2b1a10;padding:4px 2px}
#idleMenu .imChk input{position:absolute;opacity:0;width:1px;height:1px}
#idleMenu .imChk .box{flex:none;width:22px;height:22px;box-sizing:border-box;border-radius:6px;border:1.2px solid #2b1a10;background:linear-gradient(#fff8ea,#e6d4a8);box-shadow:inset 0 1px 0 #fff}
#idleMenu .imChk input:checked + .box{background:linear-gradient(#3c8f81,#245a50);border-color:#16403a}
#idleMenu .imChk input:checked + .box::after{content:'';display:block;width:6px;height:11px;margin:2px 0 0 7px;border:solid #f2fff9;border-width:0 2.2px 2.2px 0;transform:rotate(45deg)}
#idleMenu .imStepWrap{padding:0 2px 4px 32px}
#idleMenu .imStep{display:flex;align-items:center;gap:10px;margin:4px 0}
#idleMenu .imStepVal{flex:1;text-align:center;font:20px ${'"Bree Serif",Georgia,serif'};color:#2b1a10}
#idleMenu .imStep .imB{width:36px;min-width:36px;padding:0}
#idleMenu .imHint{font:12.5px Georgia,serif;color:#5f4a33;margin:2px 0 4px}
#idleMenu .imFood{padding:0 2px 2px 32px}
#idleMenu .imFood .imEmpty{padding:12px 8px;min-height:48px}
`.replace(/\n/g, '');

  return { CFG: C, CSS, migrate, get, set, shouldRest, restSec, food, tryEat, gearHTML, sheetHTML, onAct };
})();

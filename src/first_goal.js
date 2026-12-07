/* ---------- (Dominic 4 Dec: a new player is not dropped on a bare floor with nothing to do) THE FIRST GOAL: one light hint after Begin, "mine your first ore", shown as
   a small card on the Colossus map and on the Ledge until some ore is mined (Mining XP above 0, by hand, by the drill or idle). Saved as S.goal = { id, done };
   only a NEW save gets one (FirstGoal.seed, from init / resetSave), so an existing save never sees it. The card waits while the Welcome modal (or any modal) is open.
   Every line of text and the card's place are in FIRST_GOAL. FirstGoal.show() / done() / dismiss() / state(); the game events hd:firstgoal { state: 'show' | 'done' | 'dismissed' }. ---------- */
const FIRST_GOAL = {
  ID: 'mine',
  TABS: { city: 'Your first goal: mine some ore. Tap <b>Ledge</b> below, then tap the ore vein on the cliff.', home: 'Your first goal: tap the ore vein on the cliff to mine your first ore.' },
  DONE: '⛏️ First ore mined! Mining XP grows as you work. Try Attack, or set yourself idling from the Idle Menu.',
  CHECK_MS: 500,
  TOP: { city: 112, home: 58 },     // CSS px below the top of the screen (the map's info line sits at the top of the Colossus screen; the Ledge's card starts lower)
  CSS: `#firstGoal{position:fixed;left:12px;right:12px;z-index:30;display:none;align-items:center;gap:8px;box-sizing:border-box;padding:7px 8px 7px 12px;border-radius:12px;border:1.4px solid #7a5a2e;background:linear-gradient(#f4e8c8,#e6d4a8);color:#2b1a10;font:600 13px/1.3 Georgia,serif;box-shadow:0 3px 10px rgba(0,0,0,.3);pointer-events:auto}
#firstGoal.on{display:flex}#firstGoal .fgT{flex:1}#firstGoal .fgX{flex:none;width:26px;height:26px;border:0;border-radius:50%;background:rgba(74,46,26,.14);color:#4a2e1a;font:700 15px/26px system-ui;padding:0;cursor:pointer}`,
};
const FirstGoal = (() => {
  const G = FIRST_GOAL; let el = null, tm = 0, last = '';
  const st = () => (typeof S !== 'undefined' && S && S.goal && S.goal.id === G.ID ? S.goal : null);
  const fire = (state) => { try { window.dispatchEvent(new CustomEvent('hd:firstgoal', { detail: { state } })); } catch (e) {} };
  const seed = (s) => { s.goal = { id: G.ID, done: false }; return s; };
  const mined = () => typeof Skills !== 'undefined' && Skills.xp && Skills.xp('mining') > 0;
  function ensure() { if (el) return el; const c = document.createElement('style'); c.id = 'firstGoalCss'; c.textContent = G.CSS; document.head.appendChild(c);
    el = document.createElement('div'); el.id = 'firstGoal'; el.setAttribute('role', 'status'); el.innerHTML = '<span class="fgT"></span><button class="fgX" type="button" aria-label="Hide">×</button>';
    el.querySelector('.fgX').addEventListener('click', dismiss); document.body.appendChild(el); return el; }
  const hide = () => { if (el) el.classList.remove('on'); last = ''; };
  function finish(state) { const g = st(); if (!g || g.done) return; g.done = true; if (state === 'done' && typeof toast === 'function') toast(G.DONE); hide(); if (typeof save === 'function') save(); fire(state); }
  const done = () => finish('done'), dismiss = () => finish('dismissed');
  function check() { const g = st(); if (!g || g.done) { hide(); return; }
    if (mined()) return done();
    const tab = typeof ui !== 'undefined' ? ui.tab : '', txt = G.TABS[tab];
    if (!txt || (typeof ui !== 'undefined' && ui.modal)) { hide(); return; }
    const e = ensure(), key = tab; e.style.top = `calc(env(safe-area-inset-top, 0px) + ${G.TOP[tab]}px)`;
    if (last !== key) { e.querySelector('.fgT').innerHTML = txt; last = key; e.classList.add('on'); fire('show'); } }
  function init() { if (tm || !st() || st().done) return; tm = setInterval(check, G.CHECK_MS); check(); }
  return { CFG: G, seed, init, check, done, dismiss, state: () => { const g = st(); return g ? (g.done ? 'done' : 'on') : 'none'; }, get el() { return el; } };
})();

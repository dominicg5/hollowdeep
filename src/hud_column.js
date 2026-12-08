/* ---------- The right-side HUD column (Dominic 7 Dec 2026: "I should not see my colossus map inside my ledge. The basement map should not show until I'm in the basement but it's also shifting my other icon buttons up like it's there";
   "The new icons for the idle menu and alchemy aren't visible inside the ledge as well.")
   One place decides which map button the current area gets, and the column is stacked bottom-up from the buttons that are actually showing, so a hidden map leaves no gap:
     HudColumn.area()   -> 'overworld' | 'ledge' | 'basement' | null   (the area she is shown in: the overworld map, the Ledge interior, the Basement meadow)
     HudColumn.mapFor() -> 'exMapBtn' (the Colossus map, overworld only) | 'bsMapBtn' (the Basement map, basement only) | null (the Ledge)
     HudColumn.column() -> the shown column buttons bottom-up with their bottom (px, in the column root)
   The Idle Menu and Alchemy Book buttons show in every area (their own playHudOk gate); only the map buttons change per area.
   Before: every button had a fixed CSS bottom (Map 88, Bag 152, Skills 216, Idle 280), so a hidden Map left an empty slot under the rest; the Colossus map button
   (Explore's HUD stack, shown on the map and the Ledge alike) also showed inside the Ledge and the Basement; and the Basement map button lived in #cityWrap while the
   Ledge's stack lives in #charWrap (which ends 64 px above the screen bottom), so in the Basement it sat a slot lower than the column with a gap above it. ---------- */
const HUD_COLUMN = {
  BASE: 88, // the lowest slot's bottom (px)
  STEP: 64, // one slot
  // bottom-up; a slot lists every button that can sit in it
  SLOTS: [
    { ids: ['exMapBtn', 'bsMapBtn'] },
    { ids: ['exBagBtn'] },
    { ids: ['exSkillsBtn'] },
    { ids: ['idleHud', 'drillHud'] },
  ],
};
const HudColumn = (() => {
  const Q = HUD_COLUMN;
  const V = () => (typeof CharView !== 'undefined' ? CharView : null);
  function area() {
    const v = V();
    if (v && v.st && v.st.home) return v.bsArea === 'basement' ? 'basement' : 'ledge';
    if (typeof Explore !== 'undefined' && Explore.on) return 'overworld';
    return null;
  }
  function mapFor(a) { a = a === undefined ? area() : a; return a === 'overworld' ? 'exMapBtn' : a === 'basement' ? 'bsMapBtn' : null; }
  function root() { const v = V(), cw = document.getElementById('charWrap'); if (v && v.st && v.st.home && cw && !cw.classList.contains('hidden')) return cw; const bag = document.getElementById('exBagBtn'); if (bag && bag.parentNode) return bag.parentNode; return document.getElementById('cityWrap') || document.body; }
  function css() { if (document.getElementById('hudColumnCss')) return; const s = document.createElement('style'); s.id = 'hudColumnCss'; s.textContent = '#exMapBtn.hcOff,#bsMapBtn.hcOff{display:none!important}'; document.head.appendChild(s); }
  const shown = (el) => !!(el && el.isConnected && el.offsetParent !== null && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden');
  let last = [];
  function sync() {
    if (typeof document === 'undefined') return null; css();
    const want = mapFor(), r = root();
    for (const id of ['exMapBtn', 'bsMapBtn']) { const el = document.getElementById(id); if (!el) continue;
      if (el.classList.contains('hcOff') !== (id !== want)) el.classList.toggle('hcOff', id !== want);
      if (id === 'bsMapBtn' && id === want && r && el.parentNode !== r) r.appendChild(el); }
    let y = Q.BASE; const out = [];
    for (const s of Q.SLOTS) {
      const els = s.ids.map((id) => document.getElementById(id)).filter(Boolean), vis = els.filter(shown);
      for (const el of els) { const v = y + 'px'; if (el.style.bottom !== v) el.style.bottom = v; }
      if (vis.length) { out.push({ id: vis[0].id, bottom: y }); y += Q.STEP; }
    }
    last = out;
    // the Alchemy Book button: one step above the topmost shown column button, positioned with bottom like the rest
    // (AlchemyBook.place uses top measured from its parent's box, which is off when that parent is not positioned, e.g. #cityWrap on the overworld)
    const bk = document.getElementById('abBtn');
    if (bk) { const v = y + 'px'; if (bk.style.top !== 'auto') bk.style.top = 'auto'; if (bk.style.bottom !== v) bk.style.bottom = v;
      if (bk.style.right !== '12px') bk.style.right = '12px'; if (bk.style.left && bk.style.left !== 'auto') bk.style.left = 'auto'; }
    return out;
  }
  let q = false; const soon = () => { if (q) return; q = true; requestAnimationFrame(() => { q = false; try { sync(); } catch (e) {} }); };
  if (typeof window !== 'undefined') {
    window.addEventListener('load', () => { soon(); try { new MutationObserver(soon).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] }); } catch (e) {} });
    // AlchemyBook.place (called from its hud) sets the book's top; re-stack right after it so the book keeps its bottom-based slot
    const hook = () => { if (typeof AlchemyBook !== 'undefined' && AlchemyBook.place && !AlchemyBook.place._hc) { const p0 = AlchemyBook.place; const w = function () { const r = p0.apply(this, arguments); try { sync(); } catch (e) {} return r; }; w._hc = true; AlchemyBook.place = w; } };
    hook(); setTimeout(hook, 1000);
    window.addEventListener('hd:basement', soon); setTimeout(soon, 0); setInterval(soon, 500);
  }
  return { CFG: Q, area, mapFor, root, sync, column: () => last.slice() };
})();

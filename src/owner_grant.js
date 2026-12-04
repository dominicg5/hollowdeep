/* ---------- Owner-only one-shot grants. Dominic's save lives in iPhone Safari localStorage, so a grant has to be applied in-game.
   Open the game with ?owner=<code>&grant=<id> (or ?grant=<id> if the owner flag is already on the device). The code itself is never
   in the source or a chat: /workspace/hd-notes/idle/OWNER_CODE.txt. Only IdleSlots.owner() can trigger a grant; a guessed code does
   nothing. Each grant is recorded on the save (S.ownerGrants[id]) so a reload cannot stack. The grant param is stripped from the URL.
   Definitions: OWNER_GRANT.TABLE. Does not change the XP curve or Tether Beasts rules. Applied after init() loads the save. ---------- */
const OWNER_GRANT = {
  PARAM: 'grant',
  SAVE: 'ownerGrants',
  // (t947u, Dominic: "Also give me a tether beast and make my combat level 20 so I can start testing more things")
  TABLE: {
    'beast,combat20': { id: 'beast,combat20', beast: 'tin_golem', combatLevel: 20 }, // Tin Golem: early regular (bloom early, not a boss)
  },
};
const OwnerGrant = (() => {
  const G = OWNER_GRANT;
  const flags = (s) => { s = s || (typeof S !== 'undefined' ? S : null); if (!s) return null; if (!s[G.SAVE] || typeof s[G.SAVE] !== 'object' || Array.isArray(s[G.SAVE])) s[G.SAVE] = {}; return s[G.SAVE]; };
  const keyOf = (raw) => String(raw || '').split(',').map((x) => x.trim()).filter(Boolean).sort().join(',');
  const lookup = (raw) => G.TABLE[keyOf(raw)] || G.TABLE[raw] || null;
  function apply(raw) {
    if (typeof IdleSlots === 'undefined' || !IdleSlots.owner()) return { ok: false, why: 'not-owner' };
    const row = lookup(raw); if (!row) return { ok: false, why: 'unknown' };
    const s = typeof S !== 'undefined' ? S : null; if (!s) return { ok: false, why: 'no-save' };
    if (typeof Combat !== 'undefined' && Combat.migrate) Combat.migrate(s);
    if (typeof Beasts !== 'undefined' && Beasts.migrate) Beasts.migrate(s);
    const f = flags(s); if (!f) return { ok: false, why: 'no-save' }; if (f[row.id]) return { ok: false, why: 'done', id: row.id };
    let beast = null;
    if (row.beast) { if (typeof Beasts === 'undefined') return { ok: false, why: 'no-beasts' }; beast = Beasts.add(row.beast, { source: 'owner-grant' }); if (!beast) return { ok: false, why: 'beast' }; }
    if (row.combatLevel != null) { if (typeof Combat === 'undefined') return { ok: false, why: 'no-combat' }; Combat.setLevel(row.combatLevel, s); }
    f[row.id] = Date.now();
    if (typeof save === 'function') try { save(); } catch (e) {}
    if (typeof toast === 'function') {
      const bits = [];
      if (beast && typeof Beasts !== 'undefined') bits.push(Beasts.name(row.beast) || row.beast);
      if (row.combatLevel != null) bits.push('Combat level ' + row.combatLevel);
      if (bits.length) toast('Owner grant: ' + bits.join(' + '));
    }
    return { ok: true, id: row.id, uid: beast && beast.uid, beast: row.beast, combatLevel: row.combatLevel };
  }
  function strip() {
    try {
      const q = new URLSearchParams(location.search); if (!q.has(G.PARAM)) return null;
      const raw = q.get(G.PARAM); q.delete(G.PARAM);
      history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
      return raw;
    } catch (e) { return null; }
  }
  // init() assigns S on DOMContentLoaded after the version gate; do not apply before the save is loaded
  function whenSave(fn) {
    let ran = false;
    const go = () => { if (ran) return true; if (!(typeof S !== 'undefined' && S)) return false; ran = true; fn(); return true; };
    if (go()) return;
    const kick = () => { if (go()) return; const t0 = Date.now(); const iv = setInterval(() => { if (go() || Date.now() - t0 > 120000) { clearInterval(iv); if (!ran) { ran = true; fn(); } } }, 20); };
    const afterGate = () => (window.HD_GATE || Promise.resolve(true)).then(() => { queueMicrotask(kick); setTimeout(kick, 0); });
    if (typeof document !== 'undefined' && document.readyState === 'loading') document.addEventListener('DOMContentLoaded', afterGate);
    else afterGate();
  }
  let settle; const pending = new Promise((r) => { settle = r; });
  function boot() {
    const raw = strip();
    if (raw == null || raw === '') { settle(null); return pending; }
    whenSave(() => {
      const go = () => { let out = null; try { out = apply(raw); } catch (e) { console.error(e); } settle(out); };
      if (typeof IdleSlots !== 'undefined' && IdleSlots.ready) IdleSlots.ready.then(go, go); else go();
    });
    return pending;
  }
  boot();
  return { CFG: G, apply, lookup, pending };
})();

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
    // (4 Dec, Dominic: "You still need to give me level 20 with a couple of tether beasts") Combat level 20 (raise only, never lowers) + two early regular beasts.
    // auto: also applied on an owner-marked device at the next load with no ?grant= needed (still once, S.ownerGrants); otherwise ?grant=tetherbeasts,combat20.
    // legacy (5 Dec, Dominic: "where the hell is my level 20 and 2 beasts"): his phone was never marked as the owner device, so the owner-only grant never ran. An auto row with `legacy`
    // is also given, on a normal load with no link, to an EXISTING save: one made before `legacy.before` (S.created; a save with no stamp is older still). A save made after that gets nothing.
    'combat20,tetherbeasts': { id: 'combat20,tetherbeasts', beasts: ['pebblepuff', 'galehare'], combatLevel: 20, raiseOnly: true, auto: true, legacy: { before: Date.parse('2026-12-04T11:00:00-06:00') } },
    // (4 Dec, Dominic t1049u: "give my account the first 3 rods starting with bronze, along with the same for swords (2 of each), and the pickaxes in my vault")
    // Bronze + the next two tiers (ROD_CFG.ORDER, Craft's TIERS for swords and pickaxes), 2 of each, ADDED to the Ledge Vault (nothing replaced). Same one-time legacy pattern as above.
    'vaulttools': { id: 'vaulttools', vault: { tiers: 3, from: 'bronze', n: 2, kinds: ['rod', 'sword', 'pick'] }, auto: true, legacy: { before: Date.parse('2026-12-04T18:00:00-06:00') } },
  },
  TEXT: { owner: 'Owner grant: ', legacy: 'Your promised grant: ' },
};
const OwnerGrant = (() => {
  const G = OWNER_GRANT;
  const flags = (s) => { s = s || (typeof S !== 'undefined' ? S : null); if (!s) return null; if (!s[G.SAVE] || typeof s[G.SAVE] !== 'object' || Array.isArray(s[G.SAVE])) s[G.SAVE] = {}; return s[G.SAVE]; };
  const keyOf = (raw) => String(raw || '').split(',').map((x) => x.trim()).filter(Boolean).sort().join(',');
  const lookup = (raw) => G.TABLE[keyOf(raw)] || G.TABLE[raw] || null;
  // an existing save, for a row with `legacy`: made before the cutoff (no S.created at all = an old save)
  const legacyOk = (s, row) => !!(row && row.legacy && s && (s.created == null || s.created < row.legacy.before));
  // a row's vault items: [[id, n], ...] (rods from ROD_CFG.ORDER, swords and pickaxes from Craft's TIERS, starting at `from`)
  function vaultList(row) { const V = row && row.vault; if (!V || typeof Craft === 'undefined') return []; const out = [];
    const tiersOf = (k) => (k === 'rod' ? (typeof ROD_CFG !== 'undefined' ? ROD_CFG.ORDER : []) : Craft.TIERS.map((q) => q[0])), pre = { rod: 'tool:rod_', sword: 'tool:sword_', pick: 'tool:pick_' };
    for (const k of V.kinds) { const T = tiersOf(k), i = T.indexOf(V.from); if (i < 0) continue; for (const g of T.slice(i, i + V.tiers)) if (Craft.ITEMS[pre[k] + g]) out.push([pre[k] + g, V.n]); }
    return out; }
  // opts.auto: the automatic pass at load (owner devices, and existing saves for `legacy` rows). A ?grant= link still needs the owner flag.
  function apply(raw, opts) {
    const row = lookup(raw); if (!row) return { ok: false, why: 'unknown' };
    const s = typeof S !== 'undefined' ? S : null; if (!s) return { ok: false, why: 'no-save' };
    const owner = typeof IdleSlots !== 'undefined' && !!IdleSlots.owner(), legacy = !owner && !!(opts && opts.auto) && legacyOk(s, row);
    if (!owner && !legacy) return { ok: false, why: 'not-owner' };
    if (typeof Combat !== 'undefined' && Combat.migrate) Combat.migrate(s);
    if (typeof Beasts !== 'undefined' && Beasts.migrate) Beasts.migrate(s);
    const f = flags(s); if (!f) return { ok: false, why: 'no-save' }; if (f[row.id]) return { ok: false, why: 'done', id: row.id };
    if (row.combatLevel != null && typeof Combat === 'undefined') return { ok: false, why: 'no-combat' };
    const vl = vaultList(row); if (row.vault && (!vl.length || !Craft.addAll('vault', vl))) return { ok: false, why: 'vault' }; /* all or nothing: a full vault adds nothing and leaves the flag unset (it retries next load) */ /* check first: nothing is added unless the whole row can apply, so a retry cannot stack beasts */
    let beast = null; const ids = (row.beasts || []).concat(row.beast ? [row.beast] : []), got = [];
    if (ids.length) { if (typeof Beasts === 'undefined') return { ok: false, why: 'no-beasts' }; for (const id of ids) { const b = Beasts.add(id, { source: 'owner-grant' }); if (!b) return { ok: false, why: 'beast' }; got.push(b); } beast = got[0]; }
    if (row.combatLevel != null) { if (typeof Combat === 'undefined') return { ok: false, why: 'no-combat' }; if (!row.raiseOnly || Combat.level(s) < row.combatLevel) Combat.setLevel(row.combatLevel, s); }
    f[row.id] = Date.now();
    if (typeof save === 'function') try { save(); } catch (e) {}
    if (typeof toast === 'function') {
      const bits = [];
      if (typeof Beasts !== 'undefined') ids.forEach((id) => bits.push(Beasts.name(id) || id));
      if (row.combatLevel != null) bits.push('Combat level ' + row.combatLevel);
      for (const [id, n] of vl) bits.push(n + ' ' + ((Craft.ITEMS[id] || {}).name || id));
      if (bits.length) toast((legacy ? G.TEXT.legacy : G.TEXT.owner) + bits.join(' + '));
    }
    return { ok: true, id: row.id, uid: beast && beast.uid, uids: got.map((b) => b.uid), beast: row.beast || ids[0], beasts: ids, combatLevel: row.combatLevel, vault: vl };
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
    const raw = strip(), has = raw != null && raw !== '';
    whenSave(() => {
      // a ?grant= applies that row; every owner device also takes the rows marked auto (once each), so Dominic needs no link for those
      const go = () => { let out = null; try { if (has) out = apply(raw); for (const k in G.TABLE) if (G.TABLE[k].auto) { const r = apply(k, { auto: true }); if (r.ok) out = r; } } catch (e) { console.error(e); } settle(out); };
      if (typeof IdleSlots !== 'undefined' && IdleSlots.ready) IdleSlots.ready.then(go, go); else go();
    });
    return pending;
  }
  boot();
  return { CFG: G, apply, lookup, pending, vaultList };
})();

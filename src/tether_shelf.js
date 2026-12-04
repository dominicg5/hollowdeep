/* ---------- Meters of tether, on the shelf (Dominic 4 Dec: "I forgot all of the meters of tether still exist. Remove all of that and put it away for possible future use.
   I have a ton of it in my vault"). The Ledge Tether coils (items tether:<grade>, counted in metres: Craft 'teth' items, S.backpack / S.ledgeVault.coils, the
   Tether Mill's braid spools) are out of play while TETHER_SHELF.ENABLED is false:
     - Craft defines no tether:<grade> items (nothing to drop, buy, sell, list, move, draw or show in the backpack, vault or HUD) and Craft.add refuses them;
     - the Tether Mill rolls no braid spools (queue refuses; Wren's Tethers were already gone);
     - on load TetherShelf.stash() moves every metre out of the backpack, the vault coils and the mill rack into S.shelved.tetherMeters (a dormant save field:
       { v, total, byGrade: { grade: metres }, at }), cancels queued braid jobs (their ingots go back to the vault), and clears the slot orders. Nothing is lost.
   To bring it back: set ENABLED true; TetherShelf.restore() puts the metres back in the vault. The definitions live in TETHER_SHELF.ITEMS and the old code paths
   (strand swap, drop tethers, field wiring) are untouched behind this flag. Notes: /workspace/hd-notes/tether_shelf/NOTES.md. ---------- */
const TETHER_SHELF = {
  ENABLED: false,
  FIELD: 'tetherMeters', PREFIX: 'tether:', V: 1,
  // the shelved item definition (was Craft: ITEMS['tether:' + k], one per grade, kind 'teth', measured in metres)
  ITEM: { emoji: '🪢', kind: 'teth', tool: 'lifeline', unit: 'm', name: '{n} Ledge Tether', short: '{n} Tether' },
  SEED_M: { bronze: 1500 },   // the old new-save starter coil, shelved for new saves too (was +1500 m Bronze in the backpack)
  TEXT: { mill: 'Meters of tether are on the shelf for now: the mill is resting', stashed: '🪢 Meters of tether are put away for later' },
};
/* ---------- The Tether Mill, its NPC and its skill (Dominic 4 Dec: "remove the Tether Mill (keep it somewhere we can bring it back) along with the NPC for it and any association
   with the skill needs to be gone"). While TETHER_MILL_SHELF.ENABLED is false:
     - src/shelved/tether_mill.js (the building, wheel pit, ledge, stream carve, Brannick the Hammer Keeper) and src/shelved/tether_mill_ui.js (panel, dialogue, queue, HUD
       hooks) are not in the build (build.sh adds them back with TETHER_MILL=1), so the world has no mill, no NPC, no map / minimap marker, no HUD button;
     - the Tethercraft skill is off the skill book, XP awards, level-up toasts and tabs (Skills reads TETHER_MILL_SHELF.ENABLED);
     - on load TetherShelf.stash() moves S.mill (queue, rack, dialogue state) and the Tethercraft XP into S.shelved.tetherMill and stops the queue first
       (unfinished spools' ingots go back to the pack / vault). Nothing is lost. Notes: /workspace/hd-notes/tether_shelf/NOTES.md. ---------- */
const TETHER_MILL_SHELF = {
  ENABLED: false,
  FIELD: 'tetherMill', SKILL: 'tethercraft', V: 1,
  // Craft.MILL: the mill's recipes (per grade: u = Tethercraft unlock level, ips = ingots per 100 m braid spool, s = seconds per spool, xp = Tethercraft XP per spool;
  // ci / cs / cx = the retired Wren's Tether ingots / seconds / XP)
  RECIPES: {
    bronze: { u: 1, ips: 4, s: 24.4, xp: 781, ci: 2, cs: 12, cx: 390 },
    iron: { u: 20, ips: 4, s: 30.4, xp: 1952, ci: 3, cs: 23, cx: 1464 },
    steel: { u: 25, ips: 4, s: 38.0, xp: 3470, ci: 5, cs: 47, cx: 4338 },
    gold: { u: 40, ips: 3, s: 47.7, xp: 6669, ci: 7, cs: 111, cx: 15561 },
    mithril: { u: 55, ips: 3, s: 59.6, xp: 18056, ci: 12, cs: 239, cx: 72222 },
    rune: { u: 70, ips: 2, s: 74.8, xp: 28412, ci: 18, cs: 673, cx: 255707 },
    lumen: { u: 100, ips: 2, s: 93.3, xp: 64848, ci: 28, cs: 1306, cx: 907878 },
    onyx: { u: 125, ips: 2, s: 116.0, xp: 197582, ci: 43, cs: 2495, cx: 4248006 }
  },
  TEXT: { stashed: '⚙️ The Tether Mill is put away for later' },
};
const TetherShelf = (() => {
  const T = TETHER_SHELF, has = () => typeof S !== 'undefined' && !!S;
  const enabled = () => !!T.ENABLED;
  const isId = (id) => typeof id === 'string' && id.indexOf(T.PREFIX) === 0;
  // the item definition for one grade, or null while shelved (Craft builds its item table through this)
  const item = (k, n, c) => (T.ENABLED ? Object.assign({}, T.ITEM, { name: T.ITEM.name.replace('{n}', n), short: T.ITEM.short.replace('{n}', n), col: c, grade: k }) : null);
  function shelf() { if (!has()) return null; if (!S.shelved || typeof S.shelved !== 'object') S.shelved = {}; let f = S.shelved[T.FIELD]; if (!f || typeof f !== 'object') f = S.shelved[T.FIELD] = { v: T.V, total: 0, byGrade: {}, at: 0 }; if (!f.byGrade) f.byGrade = {}; return f; }
  const put = (grade, m) => { m = Math.floor(+m || 0); if (m <= 0) return 0; const f = shelf(); f.byGrade[grade] = (f.byGrade[grade] || 0) + m; f.total = (f.total || 0) + m; f.at = Date.now(); return m; };
  const gradeOf = (id) => String(id).slice(T.PREFIX.length);
  const total = () => { const f = has() && S.shelved && S.shelved[T.FIELD]; return f ? Math.floor(f.total || 0) : 0; };
  // the new-save starter coil goes on the shelf instead of into the backpack
  function seed() { let n = 0; for (const g in T.SEED_M) n += put(g, T.SEED_M[g]); return n; }
  // move every metre out of play; safe to run every load (nothing left, nothing moves). Returns the metres moved.
  let busy = false;
  function stash() { if (!has() || T.ENABLED || busy || (S.shelved && S.shelved.tetherPass === T.V)) return 0; busy = true; let moved = 0; try {
    const take = (o) => { if (!o) return; for (const id of Object.keys(o)) if (isId(id)) { moved += put(gradeOf(id), o[id]); delete o[id]; } };
    take(S.backpack);
    const v = S.ledgeVault; if (v) { if (v.coils) for (const g of Object.keys(v.coils)) { moved += put(g, v.coils[g]); delete v.coils[g]; } take(v.gear); take(v.lines); }
    const m = S.mill; if (m && m.rack) take(m.rack); // the rack holds metres (100 per spool)
    for (const key of ['bagOrder', 'vaultOrder']) { const O = S[key]; if (Array.isArray(O)) for (let i = 0; i < O.length; i++) if (isId(O[i])) O[i] = null; }
    shelf(); S.shelved.tetherPass = T.V; // one pass per save: with the items undefined nothing can come back
    } finally { busy = false; }
    if (moved) { if (typeof save === 'function') try { save(); } catch (e) {} if (typeof toast === 'function') toast(T.TEXT.stashed); }
    return moved; }
  // the mill and its skill: stop the queue (every unfinished spool's / tether's ingots come back to the pack, else the vault), then move S.mill and the Tethercraft XP to S.shelved.tetherMill
  let busyM = false;
  function stashMill() { const M = TETHER_MILL_SHELF; if (!has() || M.ENABLED || busyM || (S.shelved && S.shelved.millPass === M.V)) return 0; busyM = true; let n = 0; try {
      const m = S.mill, xp = S.skills && S.skills[M.SKILL] > 0 ? S.skills[M.SKILL] : 0;
      if (m && Array.isArray(m.jobs) && typeof Craft !== 'undefined' && Craft.MILL) for (const j of m.jobs) { const left = Math.max(0, (j.n || 0) - (j.done || 0)), r = Craft.MILL[j.grade], per = r ? (j.tab === 'climb' ? r.ci : r.ips) : 0;
        if (left > 0 && per > 0) { const id = 'ingot:' + j.grade, k = left * per; if (!(Craft.fits('bag', id, k) && Craft.add('bag', id, k))) Craft.add('vault', id, k); } }
      if (m && Array.isArray(m.jobs)) { n = m.jobs.length; m.jobs = []; }
      if (S.shelved === undefined || typeof S.shelved !== 'object') S.shelved = {};
      if (m || xp) { S.shelved[M.FIELD] = { v: M.V, mill: m || null, skillXp: Math.floor(xp), at: Date.now() }; n = n || 1; }
      delete S.mill; if (S.skills) delete S.skills[M.SKILL];
      S.shelved.millPass = M.V;
    } finally { busyM = false; }
    if (n) { if (typeof save === 'function') try { save(); } catch (e) {} if (typeof toast === 'function') toast(M.TEXT.stashed); }
    return n; }
  const stashAll = () => stash() + stashMill();
  // (flag on) bring the mill state and Tethercraft XP back
  function restoreMill() { const M = TETHER_MILL_SHELF; if (!has() || !M.ENABLED) return false; const f = S.shelved && S.shelved[M.FIELD]; if (!f) return false; if (f.mill) S.mill = f.mill; if (f.skillXp > 0) { if (!S.skills) S.skills = {}; S.skills[M.SKILL] = f.skillXp; } delete S.shelved[M.FIELD]; delete S.shelved.millPass; return true; }
  // (flag on) put the shelved metres back in the vault
  function restore() { if (!has() || !T.ENABLED || typeof Craft === 'undefined') return 0; const f = shelf(); let n = 0; for (const g of Object.keys(f.byGrade)) { const m = Math.floor(f.byGrade[g] || 0); if (m > 0 && Craft.add('vault', T.PREFIX + g, m)) { n += m; delete f.byGrade[g]; } } f.total = Object.values(f.byGrade).reduce((a, b) => a + b, 0); return n; }
  return { CFG: T, enabled, isId, item, stash: stashAll, stashMeters: stash, stashMill, restore, restoreMill, seed, total, shelf, millOn: () => !!TETHER_MILL_SHELF.ENABLED };
})();

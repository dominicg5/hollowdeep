/* ---------- FishGear: the Fishing Stringer and the Reel as items (numbers / ids / words: FISH_GEAR, src/fish_gear_data.js; Dominic 4 Dec, t1051u).
   - Stringer: one per save, a backpack item (Craft.ITEMS['fish:stringer']); tapping it in the backpack offers Open, which opens the Stringer menu (src/stringer_menu.js).
   - Reel: ONE shared reel for every rod (Craft.ITEMS['tool:reel']). The rod stays in Tool 1; the Reel equips into Tool 2 (Equip.equipReel) while a rod is held, completing the set.
     S.reel = true while it is equipped; the item then leaves the backpack and comes back when it is unequipped. The rod model on the character shows its reel only then (char3d). You need both the rod and the Reel equipped to fish (Fishing.canCast).
   - ensure(): the one-time grant (S.fishGearV): everyone gets a Stringer; anyone who owns a rod (backpack, vault or in hand) gets one Reel, and a rod already in hand keeps its set up
     (the Reel goes into Tool 2 and out of the backpack) so nothing changes for a save that was fishing. It also runs whenever a rod is gained (a purchase, the anvil, a grant), so a new rod owner has a Reel.
   API: ensure(), reelOwned(), stringerOwned(), id.stringer / id.reel. ---------- */
const FishGear = (() => {
  const G = FISH_GEAR, has = () => typeof S !== 'undefined' && !!S, Cr = () => (typeof Craft !== 'undefined' ? Craft : null);
  const id = { stringer: G.STRINGER.id, reel: G.REEL.id };
  const owned = (i) => { const c = Cr(); return !!c && c.have(i) > 0; };
  const reelOwned = () => owned(id.reel), stringerOwned = () => owned(id.stringer);
  const ownsRod = () => { const c = Cr(); return !!c && typeof ROD_CFG !== 'undefined' && (ROD_CFG.ORDER.some((g) => c.rodOwned(g)) || (has() && !!S.rod)); };
  const give = (i) => { const c = Cr(); return !!c && !!(c.add('bag', i, 1) || c.add('vault', i, 1)); }; // the backpack first, the vault when it is full: nothing is lost
  let busy = false;
  function ensure() {
    if (!has() || busy || !Cr()) return false; busy = true; let changed = false;
    try {
      if (!stringerOwned() && give(id.stringer)) changed = true;
      if (ownsRod() && !reelOwned() && give(id.reel)) changed = true;
      if (S[G.SAVE.v] !== G.V) { S[G.SAVE.v] = G.V; if (S.rod && typeof Equip !== 'undefined' && Equip.rodNow() && reelOwned()) S[G.SAVE.reel] = true; changed = true; } // a rod in hand when this first runs keeps its reel on it
      if (S[G.SAVE.reel] && typeof Equip !== 'undefined' && Equip.stowReel && Equip.stowReel() > 0) changed = true; // equipped reel leaves the backpack (and stays out after a reload)
      if (changed && typeof save === 'function') try { save(); } catch (e) {}
    } finally { busy = false; }
    return changed;
  }
  return { CFG: G, id, ensure, reelOwned, stringerOwned, ownsRod };
})();

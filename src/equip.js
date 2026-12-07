/* ---------- Equipment (t791u / t793u, Dominic): what she has equipped, in its own slots ----------
   Nothing is on her unless it is equipped here: no pickaxe on her back, no sword sheaths. The slots (the Character tab):
     Tool 1 / Tool 2 - her two hands. A pickaxe is two-handed: it fills Tool 1 and Tool 2 shows 'taken' (no sword can go in while it is equipped).
                       Swords: Tool 1 = right hand, Tool 2 = left hand (S.swordR / S.swordL, the save fields the sword code already reads).
     Tether          - placeholder only (the tether system is being redesigned): always empty, not tappable.
     Beast 1..3      - three companion slots. Slot 1 is open and takes a pet (the Mole: src/pet_mole.js) or a Tether Beast; slots 2 and 3 are beasts only and open at Combat Lv 100 / 220 (Combat.BEAST_SLOT_LEVELS).
                       (v3) Slot 1 is the merged Pet + Beast 1 slot: a save that had both filled keeps the Beast slot's occupant and the other goes back to the book or the Basement, nothing lost.
   State: S.eq = { v, pick, pets, tether, companion } (pick = a pickaxe is equipped: S.worn.pick, or the Stickaxe when none; companion = an id from
   EQUIP_CFG.COMPANIONS, or 'beast:<uid>' kept in sync with Beasts.activeUid(0), or null). Invariant kept here: a real pickaxe in
   S.worn.pick is always equipped (never held out of sight), and a pickaxe and swords are never equipped together.
   Her pose / gear is still decided in one place (CharView gearNow + artPoseAsIs) - it reads Equip.pickOn() and the save's swords. */
const EQUIP_CFG = {
  V: 3, // v3: Pet + Beast 1 are one open slot (a pet or a beast). v2: a separate Pet slot (S.eq.companion) beside three Beast slots. v1 and older: the Mole was a hard-wired Explore follower (S.mole.out, default true) - those saves land with him equipped unless out === false
  PET_SLOTS: 3, // the three Tether Beast slots (open at Combat Lv 1 / 100 / 220: Combat.BEAST_SLOT_LEVELS; the beasts in them: Beasts.activeUid(i), src/beasts/beasts.js)
  START_PICK: true, // a new game starts with her Stickaxe equipped in Tool 1, so she can mine from the start
  // companion pets (the merged open slot, slot 1). icon: 128 x 128 transparent WebP, same as assets/ui/creatures/<id>.webp (object-fit contain at 76% of the slot)
  COMPANIONS: {
    mole: { id: 'mole', name: 'Mole', icon: 'assets/ui/creatures/mole_pet.webp', starter: true, kind: 'pet', basement: true } // basement: while unequipped he stands in the Basement (src/basement_pets.js, BASEMENT_PETS.RESIDENTS)
  },
  // (Dominic 4 Dec, merged slot) the open slot's picker: an icon grid of every pet she owns (COMPANIONS with starter / equipped) and every tamed Tether Beast (Beasts.owned(), one tile per copy,
  // id 'beast:<uid>', the creature icon assets/ui/creatures/<species>.webp). A tile's icon missing -> the paw placeholder. A not-yet-owned pet is not listed (the Beast book shows those).
  PICKER: { cols: 3, tile: 88, icon: 56, beastId: 'beast:{uid}', beastIcon: 'assets/ui/creatures/{id}.webp', paw: '\ud83d\udc3e', un: '\u2715', chipKinds: { pet: 'Pet', beast: 'Beast' },
    T: { title: 'Pet', unequip: 'Unequip', none: 'No pets yet', hint: 'Tap a pet to equip it', lv: 'Lv {n}', on: 'Equipped', slot: 'Slot {n}', idle: 'Idle' } },
  DEFAULT_COMPANION: 'mole', // a new game, and any v1 save that had not dismissed him, starts with the Mole in the merged open slot
  ART: 'assets/ui/equip/', // Art's approved slot PNGs (as-is): 256 for 1x-2.5x, 512 above
  ART_2X_DPR: 2.6,
  LABEL: { t1: 'Tool 1', t2: 'Tool 2', tether: 'Tether', pet: 'Beast', companion: 'Pet', bag: 'Backpack', title: 'Your Character', hint: 'Drag to turn \u00b7 pinch or scroll to zoom' },
  MSG: { twoHand: '\u26cf\ufe0f The pickaxe takes both hands: unequip it first', bothFull: 'Both tool slots are full: unequip one first', swordsOff: 'Swords put away: the pickaxe takes both hands', rodTwoHand: '\ud83c\udfa3 The rod takes both hands: unequip it first', rodOff: 'Swords put away: the rod takes both hands', noPick: '\u26cf\ufe0f Equip a pickaxe first (Character \u2192 Tool 1)', locked: 'Locked: unlocks at Combat Lv {n}', tether: 'The Tether slot is coming soon', companionOn: '\ud83d\udc3e {name} is coming with you', companionOff: '\ud83d\udc3e {name} is staying home', companionBasement: '\ud83d\udc3e {name} is waiting in the Basement' },
};
const Equip = (() => {
  const C = EQUIP_CFG, has = () => typeof S !== 'undefined' && !!S, toast_ = (m) => { if (typeof toast === 'function') toast(m); };
  const save_ = () => { if (typeof save === 'function') try { save(); } catch (e) {} };
  const Cr = () => (typeof Craft !== 'undefined' ? Craft : null);
  const W = () => (has() ? (S.worn || (S.worn = { pick: null })) : { pick: null });
  const swords = () => (has() ? [S.swordR || null, S.swordL || null] : [null, null]);
  // a fishing rod (src/rods.js): one, in Tool 1 (her right hand on the grip, the reel's handle on her left), S.rod = its grade. It stays in the backpack like a sword. (v5, Dominic: rods are two-handed,
  // ROD_CFG.TWO_HAND: she holds it with both hands). (Dominic 4 Dec, t1051u) Tool 2 is the Reel's slot: while a rod is held, Tool 2 takes only the one shared Reel (S.reel, FishGear), never a sword;
  // equipping a rod puts both swords away; a sword into Tool 1 replaces the rod (and the Reel goes back with it).
  // It is cleared here when the rod is no longer in the backpack (sold, dropped). The pickaxe is two-handed: rod and pickaxe are never equipped together.
  const rod2H = () => typeof ROD_CFG === 'undefined' || ROD_CFG.TWO_HAND !== false;
  const rodNow = () => { if (!has() || !S.rod) return null; const c = Cr(); if (typeof ROD_CFG === 'undefined' || !ROD_CFG.GRADES[S.rod] || (c && c.rodOwned && !c.rodOwned(S.rod))) { S.rod = null; return null; } return S.rod; };
  // the Reel (src/fish_gear.js, FISH_GEAR): S.reel = it sits in Tool 2. Only ever with a rod in Tool 1, and only while you still own it; anything else puts it back in the backpack.
  const reelId = () => (typeof FISH_GEAR !== 'undefined' ? FISH_GEAR.REEL.id : 'tool:reel');
  // take the equipped reel out of the backpack (or the vault) so it does not occupy a slot; no-op if it is already only in Tool 2
  function stowReel() { if (!has()) return false; const c = Cr(), id = reelId(); if (!c) return false; if (c.get('bag', id) > 0) return c.add('bag', id, -1) ? 1 : false; if (c.get('vault', id) > 0) return c.add('vault', id, -1) ? 1 : false; return 0; } // 1 = moved out, 0 = already only in Tool 2, false = failed
  // put a Tool 2 reel back in the backpack, or the vault when the backpack is full, then clear S.reel
  function restoreReel() { if (!has() || !S.reel) return false; S.reel = false; const c = Cr(), id = reelId(); if (!c) return true; if (c.get('bag', id) > 0 || c.get('vault', id) > 0) return true; if (c.fits('bag', id, 1) && c.add('bag', id, 1)) return true; c.add('vault', id, 1); return true; }
  const reelNow = () => { if (!has() || !S.reel) return false; if (!rodNow()) { restoreReel(); return false; } const c = Cr(); if (!c || !(c.have(reelId()) > 0)) { S.reel = false; return false; } return true; };
  // both the rod and the Reel must be on to fish (Fishing.rod / canCast use the same rule; IdleView.gearOk honours this when present)
  const fishReady = () => !!(rodNow() && (typeof FISH_GEAR === 'undefined' || reelNow()));
  function fresh(pick) { return { v: C.V, pick: !!pick, pets: Array.from({ length: C.PET_SLOTS }, () => null), tether: null, companion: C.DEFAULT_COMPANION || null }; }
  // old saves (once): she always had a pickaxe in hand (a real one in S.worn.pick, or the Stickaxe) unless swords filled her hands. Lossless: a real pickaxe
  // stays equipped (its swords come off - swords never leave the backpack, so nothing moves); a Stickaxe-only save with swords keeps the swords. Her back gear is gone.
  function migrate() { if (!has()) return; const c = Cr(); if (c && c.migrateWorn) try { c.migrateWorn(); } catch (e) {}
    const real = !!W().pick, sw = swords(), anySw = !!(sw[0] || sw[1]), old = S.eq && typeof S.eq === 'object' ? S.eq : null, E = fresh(real || (!anySw && C.START_PICK));
    if (old && Array.isArray(old.pets)) old.pets.forEach((p, i) => { if (i < C.PET_SLOTS) E.pets[i] = p || null; });
    // v2 Pet slot: keep a v2 companion as stored; older saves (and saves with no S.eq) get the Mole equipped unless he had already been dismissed (S.mole.out === false)
    if (old && Object.prototype.hasOwnProperty.call(old, 'companion')) E.companion = old.companion || null;
    else E.companion = (S.mole && S.mole.out === false) ? null : (C.DEFAULT_COMPANION || null);
    S.mole = Object.assign(S.mole || {}, { out: E.companion === 'mole' });
    const out = { at: new Date().toISOString(), pick: real ? W().pick : E.pick ? 'stick' : null, swords: sw.slice(), swordsOff: null, swSh: !!S.swSh, toolsStowed: !!S.toolsStowed, companion: E.companion };
    if (E.pick && anySw) { out.swordsOff = sw.slice(); S.swordR = S.swordL = null; S.swordTR = S.swordTL = null; }
    S.swSh = false; S.toolsStowed = false; S.eq = E; S.eqMigrated = out; mergePetBeast(); }
  // v3: Pet and Beast 1 are one open slot. If both were filled, keep the Beast slot's occupant (Beasts.activeUid(0)); a pet (the Mole) goes to the Basement, a different beast stays in the book (still owned). A beast that lived only in the Pet slot moves into Beast slot 1 so it stays in her combat party. Same beast in both is kept once, in sync.
  let merging = false;
  function mergePetBeast() { if (merging || !has() || !S.eq || typeof Beasts === 'undefined' || !Beasts.activeUid) return; merging = true; try { const E = S.eq, uid0 = Beasts.activeUid(0), c = E.companion || null, cUid = beastUid(c);
    if (uid0 != null) { if (c === 'mole' && typeof Mole !== 'undefined' && Mole.on && Mole.stop) { E.companion = 'beast:' + uid0; S.mole = Object.assign(S.mole || {}, { out: false }); Mole.stop(); } E.companion = 'beast:' + uid0; S.mole = Object.assign(S.mole || {}, { out: false }); }
    else if (cUid != null && Beasts.get && Beasts.get(cUid) && Beasts.equipActive) Beasts.equipActive(cUid, 0); } finally { merging = false; } }
  function eq() { if (!has()) return fresh(C.START_PICK); if (!S.eq || !(S.eq.v >= C.V)) migrate(); const E = S.eq;
    if (W().pick && !E.pick) { E.pick = true; } // (a real pickaxe put in her hand by any path - Theus, the dev chooser - is equipped)
    if (E.pick && (S.swordR || S.swordL)) { if (W().pick) { S.swordR = S.swordL = null; S.swordTR = S.swordTL = null; } else E.pick = false; } // (never both: a real pickaxe wins, else the swords)
    if (E.companion === undefined) { E.companion = (S.mole && S.mole.out === false) ? null : (C.DEFAULT_COMPANION || null); S.mole = Object.assign(S.mole || {}, { out: E.companion === 'mole' }); }
    if (E.companion && !compInfo(E.companion)) E.companion = null; // (a beast she released is no longer her pet)
    mergePetBeast(); return E; }
  const pickOn = () => !!eq().pick && !(has() && (S.swordR || S.swordL || rodNow()));
  const canMine = () => pickOn();
  function notify(why) { try { window.dispatchEvent(new CustomEvent('hd:equip', { detail: { why, state: state() } })); } catch (e) {} if (typeof CharView !== 'undefined' && CharView.gearRefresh) try { CharView.gearRefresh(); } catch (e) {} render(); }
  const pickName = () => { const id = W().pick, c = Cr(); return id && c ? c.nm(id) : 'Stickaxe'; };
  // a companion id -> { id, name, icon, kind, uid? } : a COMPANIONS row, or 'beast:<uid>' for a tamed Tether Beast she owns; null for anything else (a released beast, an unknown id)
  const beastUid = (id) => { const m = /^beast:(\d+)$/.exec(id || ''); return m ? +m[1] : null; };
  function compInfo(id) { if (!id) return null; const d = C.COMPANIONS[id]; if (d) return { id, name: d.name, icon: d.icon, kind: d.kind || 'pet', basement: !!d.basement };
    const uid = beastUid(id), q = uid != null && typeof Beasts !== 'undefined' && Beasts.get ? Beasts.get(uid) : null; if (!q) return null;
    return { id, uid, name: Beasts.name(q.id), icon: C.PICKER.beastIcon.replace('{id}', q.id), kind: 'beast', species: q.id, lv: Beasts.level(q) }; }
  function state() { const E = eq(), sw = swords(), p = pickOn(), cb = typeof Combat !== 'undefined' ? Combat : null, lock = (i) => !(cb && cb.beastSlots ? i < cb.beastSlots() : i < 1);
    const swS = (g, k) => (g ? { kind: 'sword', g, id: 'tool:sword_' + g, hand: k, t: has() && S['swordT' + k] != null ? S['swordT' + k] : (Cr() && Cr().swordTier ? Cr().swordTier(g) : 0) } : null);
    const rd = !p && rodNow(), rdS = rd ? { kind: 'rod', g: rd, id: 'tool:rod_' + rd, hand: 'R' } : null;
    return { t1: p ? { kind: 'pick', id: W().pick || null, grade: (has() && S.pickGrade) || 'stick', name: pickName(), twoHand: true } : rdS || swS(sw[0], 'R'), t2: p ? { kind: 'taken', by: 'pick' } : rdS && rod2H() ? (reelNow() ? { kind: 'reel', id: FISH_GEAR.REEL.id } : null) : swS(sw[1], 'L'), tether: null,
      companion: compInfo(E.companion),
      pets: E.pets.map((id, i) => ({ id: lock(i) ? null : (typeof Beasts !== 'undefined' ? Beasts.activeUid(i) : null), locked: lock(i), lv: cb && cb.BEAST_SLOT_LEVELS ? cb.BEAST_SLOT_LEVELS[i] : null })) }; }
  const isEquipped = (id) => { if (!id || !has()) return false; if (typeof FISH_GEAR !== 'undefined' && id === FISH_GEAR.REEL.id) return reelNow(); if (id === W().pick) return pickOn(); if (/^tool:rod_/.test(id)) return rodNow() === id.slice(9); const m = /^tool:sword_(\w+)$/.exec(id); return !!m && (S.swordR === m[1] || S.swordL === m[1]); };
  function clearRod() { if (!has() || !S.rod) return false; restoreReel(); S.rod = null; return true; } // (the Reel goes back to the backpack with the rod)
  function clearSwords() { if (!has() || !(S.swordR || S.swordL)) return false; S.swordR = S.swordL = null; S.swordTR = S.swordTL = null; return true; }
  // equip a pickaxe (an item id, or null / 'stick' for the Stickaxe): both tool slots; any swords come off (they stay in the backpack)
  function equipPick(id) { if (!has()) return false; const c = Cr(), E = eq(); let ok = true;
    if (id && id !== 'stick') ok = !!(c && c.equip(id)); else if (W().pick) ok = !!(c && c.unequip(W().pick)); // (the Stickaxe: a real pickaxe in hand goes back to the backpack first)
    if (!ok) return false; const off = clearSwords() || clearRod(); E.pick = true; save_(); if (off) toast_(C.MSG.swordsOff); notify('pick'); return true; }
  // take the pickaxe off: a real one goes back into the backpack (blocked, with the backpack's message, when it is full)
  function unequipPick() { if (!has()) return false; const c = Cr(), E = eq(); if (W().pick && !(c && c.unequip(W().pick))) return false; E.pick = false; save_(); notify('unpick'); return true; }
  // a sword in hand k ('R' = Tool 1, 'L' = Tool 2; none given = the first free one). Blocked while the two-handed pickaxe is equipped.
  function equipSword(g, k) { if (!has() || !g) return false; const c = Cr(); if (pickOn()) { toast_(C.MSG.twoHand); return false; }
    if (c && c.swordOwned && !c.swordOwned(g)) return false; if (typeof Combat !== 'undefined' && Combat.canEquip && !Combat.canEquip(g)) { toast_('\ud83d\udd12 Combat Lv ' + (Combat.swordUnlock ? Combat.swordUnlock(g) : '?') + ' to hold this sword'); return false; }
    if (rodNow()) { if (k === 'R') clearRod(); /* (a sword into Tool 1 takes the rod's place) */ else if (rod2H()) { toast_(C.MSG.rodTwoHand); return false; } } /* (the two-handed rod: no off-hand while it is held) */
    if (!k) k = !S.swordR && !rodNow() ? 'R' : !S.swordL ? 'L' : null; if (!k) { toast_(C.MSG.bothFull); return false; }
    S['sword' + k] = g; S['swordT' + k] = null; eq().pick = false; save_(); notify('sword'); return true; }
  // a rod into Tool 1 (blocked while the two-handed pickaxe is equipped; a sword in Tool 1 goes back to the backpack's side)
  function equipRod(g) { if (!has() || !g || typeof ROD_CFG === 'undefined' || !ROD_CFG.GRADES[g]) return false; const c = Cr(); if (pickOn()) { toast_(C.MSG.twoHand); return false; }
    if (c && c.rodOwned && !c.rodOwned(g)) return false; if (c && c.rodLocked && c.rodLocked(g)) { toast_('\ud83d\udd12 ' + FISHING_CFG.NAME + ' Lv ' + c.rodNeed(g) + ' to hold this rod'); return false; }
    const off = !!(S.swordR || (rod2H() && S.swordL)); S.swordR = null; S.swordTR = null; if (rod2H()) { S.swordL = null; S.swordTL = null; } S.rod = g; S.rodH = 'R'; eq().pick = false; save_(); if (off && rod2H()) toast_(C.MSG.rodOff); notify('rod'); return true; }
  function unequipRod() { if (!has() || !rodNow()) return false; restoreReel(); S.rod = null; save_(); notify('unrod'); return true; }
  // the Reel into Tool 2: needs a rod in Tool 1 and the Reel you own; the item leaves the backpack (or the vault) and comes back when it is unequipped
  function equipReel() { if (!has()) return false; const c = Cr(); if (!rodNow()) { toast_(FISH_GEAR.TEXT.needRod); return false; } if (!c || !(c.have(reelId()) > 0)) return false; if (stowReel() === false) return false; S.reel = true; save_(); notify('reel'); return true; }
  function unequipReel() { if (!has() || !reelNow()) return false; restoreReel(); save_(); notify('unreel'); return true; }
  function unequipSword(k) { if (!has() || !S['sword' + k]) return false; S['sword' + k] = null; S['swordT' + k] = null; save_(); notify('unsword'); return true; }
  // (the dev Character view's Try gear: a sword needs both hands free of the pickaxe - a real one goes back to the backpack first)
  function freeHandsForSwords() { if (!pickOn()) return true; if (W().pick) { const c = Cr(); if (!(c && c.unequip(W().pick))) return false; } eq().pick = false; save_(); return true; }
  function unequipSlot(s) { const st = state(); if (s === 't1' || s === 't2') { if (st.t1 && st.t1.kind === 'pick') return unequipPick(); if (st.t1 && st.t1.kind === 'rod') return s === 't1' ? unequipRod() : unequipReel(); return unequipSword(s === 't1' ? 'R' : 'L'); } return false; }
  function unequipAll() { let r = false; if (pickOn()) r = unequipPick(); if (rodNow() && unequipRod()) r = true; /* (the Reel goes with it) */ if (clearSwords()) { save_(); notify('unsword'); r = true; } return r; }
  // equip any backpack item (the backpack's Equip button): pickaxes and swords
  function equipItem(id) { const c = Cr(), it = c && c.ITEMS[id]; if (!it || it.kind !== 'tool') return false; if (it.tool === 'pick') return equipPick(id); if (it.sword) return equipSword(it.grade); if (it.rod) return equipRod(it.grade); if (it.reel) return equipReel(); return false; }
  // what can go into a slot now (the slot chooser): pickaxes in the backpack + the Stickaxe, swords she owns
  function options(slot) { const c = Cr(); if (!c || !has()) return []; const O = [], b = S.backpack || {}, p = pickOn();
    if (slot === 't1' || slot === 't2') { if (slot === 't1') { O.push({ id: 'stick', kind: 'pick', name: 'Stickaxe', on: p && !W().pick }); for (const id of Object.keys(b)) { const it = c.ITEMS[id]; if (b[id] > 0 && it && it.kind === 'tool' && it.tool === 'pick') O.push({ id, kind: 'pick', name: c.nm(id), lock: c.pickLocked && c.pickLocked(id) ? c.pickNeed(id) : 0 }); } }
      if (slot === 't1') for (const g of ROD_CFG.ORDER) if (c.rodOwned(g)) O.push({ id: 'tool:rod_' + g, kind: 'rod', g, name: c.nm('tool:rod_' + g), on: rodNow() === g, block: p ? 'twoHand' : '' });
      if (slot === 't2' && rodNow() && rod2H()) { if (c.have(FISH_GEAR.REEL.id) > 0) O.push({ id: FISH_GEAR.REEL.id, kind: 'reel', name: c.nm(FISH_GEAR.REEL.id), on: reelNow(), block: '' }); return O; } // (with a rod in hand Tool 2 takes only the Reel)
      for (const [g] of c.TIERS) if (c.swordOwned(g)) O.push({ id: 'tool:sword_' + g, kind: 'sword', g, name: c.nm('tool:sword_' + g), on: S.swordR === g || S.swordL === g, block: p || (slot === 't2' && rodNow() && rod2H()) ? 'twoHand' : '' }); }
    return O; }
  // ---------- the merged open slot (a pet or a beast). Source of truth: a pet lives in S.eq.companion; a beast lives in Beasts.active[0] and companion is kept equal to 'beast:<uid>'. Mole.start / stop keep the Mole in sync.
  const companionOn = (id) => { const c = eq().companion || null; return id ? c === id : !!c; };
  function applyCompanion(id) { if (!has()) return; const E = S.eq || eq(), next = id || null; if (next == null && E.companion && E.companion !== 'mole') return; /* (Mole.stop: only clears the Mole, never another pet) */ if ((E.companion || null) === next) return; E.companion = next; S.mole = Object.assign(S.mole || {}, { out: next === 'mole' }); save_(); render(); }
  function setCompanion(id, quiet) { if (!has()) return false; const info = compInfo(id), next = info ? id : null, E = eq(), prev = E.companion || null, prevUid = typeof Beasts !== 'undefined' && Beasts.activeUid ? Beasts.activeUid(0) : null;
    if (info && info.kind === 'beast' && info.uid != null && typeof Beasts !== 'undefined' && Beasts.equipActive) { if (prev === 'beast:' + info.uid && prevUid === info.uid) return true; const pi = compInfo(prev);
      if (prev === 'mole' && typeof Mole !== 'undefined' && Mole.stop) Mole.stop(); /* applyCompanion(null) only clears the Mole */
      const ok = Beasts.equipActive(info.uid, 0); if (!ok) return false; E.companion = 'beast:' + info.uid; S.mole = Object.assign(S.mole || {}, { out: false });
      save_(); if (!quiet) { toast_(C.MSG.companionOn.replace('{name}', info.name)); notify('companion'); } else render(); return true; }
    if (prev === next && !prevUid) return true; const pi = compInfo(prev);
    if (next === 'mole' && prevUid != null && Beasts.unequipActive) Beasts.unequipActive(0);
    if (next == null && prevUid != null && Beasts.unequipActive) Beasts.unequipActive(0);
    E.companion = next; S.mole = Object.assign(S.mole || {}, { out: next === 'mole' });
    if (next === 'mole' && typeof Mole !== 'undefined' && Mole.start) Mole.start(); else if (prev === 'mole' && next !== 'mole' && typeof Mole !== 'undefined' && Mole.stop) Mole.stop();
    save_(); if (!quiet) { const ni = compInfo(next); toast_(ni ? C.MSG.companionOn.replace('{name}', ni.name) : (pi ? (pi.basement ? C.MSG.companionBasement : C.MSG.companionOff).replace('{name}', pi.name) : '')); notify('companion'); } else render(); return true; }
  const equipCompanion = (id) => setCompanion(id); const unequipCompanion = () => setCompanion(null);
  function ownedCompanions() { return Object.values(C.COMPANIONS).filter((d) => d.starter || companionOn(d.id)); }
  // everything the Pet picker lists: the owned pets, then the tamed beasts (a copy each)
  function pickerList() { const out = ownedCompanions().map((d) => compInfo(d.id)); if (typeof Beasts !== 'undefined' && Beasts.owned) for (const q of Beasts.owned()) out.push(compInfo(C.PICKER.beastId.replace('{uid}', q.uid))); return out.filter(Boolean); }
  // ---------- the Character tab's equipment overlay (Art's slots, as-is) ----------
  const img = (n, cls, alt) => `<img class="${cls || ''}" src="${C.ART}256/${n}_256.png" srcset="${C.ART}256/${n}_256.png 1x, ${C.ART}512/${n}_512.png ${C.ART_2X_DPR}x" alt="${alt || ''}" draggable="false">`;
  const ico = (id) => { const c = Cr(); try { return c && c.pic ? c.pic(id, 1) : ''; } catch (e) { return ''; } };
  function slotHTML(s, x) { const L = C.LABEL;
    if (s === 't1' || s === 't2') { const lab = `<b class="meLab">${s === 't1' ? L.t1 : L.t2}</b>`;
      if (!x) return `<button class="meSlot meTool" data-meslot="${s}" aria-label="${s === 't1' ? L.t1 : L.t2}: empty">${img('slot_weapon_empty', 'meArt')}${lab}</button>`;
      if (x.kind === 'taken') return `<button class="meSlot meTool taken" data-meslot="${s}" aria-label="${L.t2}: taken by the two-handed ${x.by === 'rod' ? 'rod' : 'pickaxe'}">${img('slot_weapon_2h_taken', 'meArt')}${lab}</button>`;
      const bronze = x.kind === 'pick' && x.grade === 'bronze' && !(x.id || '').startsWith('tool:tpick_'); // (Art's filled slot is the Bronze Pickaxe; any other item sits in the bare frame with its own icon)
      return `<button class="meSlot meTool full" data-meslot="${s}" data-id="${x.id || 'stick'}" aria-label="${s === 't1' ? L.t1 : L.t2}: ${x.kind === 'pick' ? x.name : (Cr() ? Cr().nm(x.id) : x.g)}">${bronze ? img('slot_weapon_filled', 'meArt') : img('slot_empty', 'meArt') + `<span class="meIco">${x.id ? ico(x.id) : '\u26cf\ufe0f'}</span>`}${lab}</button>`; }
    if (s === 'tether') return `<div class="meSlot meTeth" data-meslot="tether" aria-label="${L.tether}: coming soon">${img('slot_tether_empty', 'meArt')}<b class="meLab">${L.tether}</b></div>`;
    return ''; }
  // (Beast book v2) a beast in its slot: Art has no filled beast slot yet, so the empty frame (slot_empty) + the beast's icon, the knot badge and its level (Art's mock 04).
  // Slot 1 (i === 0) is the merged open slot: it also carries data-mecmp so the existing pet/beast icon picker opens; its label is LABEL.pet ("Beast"), the same chip the first beast slot already used.
  const slot0Attr = (i) => (i === 0 ? ' data-mecmp="1"' : '');
  function petFull(uid, i) { const q = Beasts.get(uid), nm = Beasts.name(q.id), lv = Beasts.level(q);
    return `<button class="meSlot mePet full" data-mepet="${i}"${slot0Attr(i)} data-uid="${uid}" aria-label="Beast slot ${i + 1}: ${nm} Lv ${lv}">${img('slot_empty', 'meArt')}<img class="bkIc" src="assets/ui/creatures/${q.id}.webp" alt="" draggable="false"><img class="bkKb" src="assets/ui/beasts/knot_badge.webp" alt="" draggable="false"><b class="bkLv">Lv ${lv}</b>${typeof BeastBond !== 'undefined' ? BeastBond.starsHtml(BeastBond.xpOf(q)) : ''}${i === 0 ? `<b class="meLab top">${C.LABEL.pet}</b>` : ''}</button>`; }
  function petHTML(c, i) { const lab = `<b class="meLab top">${C.LABEL.pet}</b>`;
    if (!c) return `<button class="meSlot mePet meCmp" data-mepet="${i}"${slot0Attr(i)} aria-label="Beast slot ${i + 1}: empty">${img('slot_pet_empty', 'meArt')}${lab}</button>`;
    const ico = c.icon ? `<img class="bkIc" src="${c.icon}" alt="" draggable="false">` : `<span class="meIco">\ud83d\udc3e</span>`;
    return `<button class="meSlot mePet meCmp full" data-mepet="${i}"${slot0Attr(i)} data-id="${c.id}" aria-label="Beast slot ${i + 1}: ${c.name} (equipped)">${img('slot_empty', 'meArt')}${ico}${lab}</button>`; }
  function html() { const st = state(), L = C.LABEL, two = st.t1 && st.t1.kind === 'pick';
    const pets = st.pets.map((p, i) => p.locked ? `<button class="meSlot mePet locked" data-mepet="${i}" aria-label="Beast slot ${i + 1}: locked">${img('slot_pet_locked', 'meArt')}</button>` : p.id != null && typeof Beasts !== 'undefined' && Beasts.get(p.id) ? petFull(p.id, i) : (i === 0 && st.companion && st.companion.kind === 'pet' ? petHTML(st.companion, 0) : i === 0 ? petHTML(null, 0) : `<button class="meSlot mePet" data-mepet="${i}" aria-label="Beast slot ${i + 1}: empty">${img('slot_pet_empty', 'meArt')}</button>`)).join('');
    return `<div class="meCol meL">${slotHTML('t1', st.t1)}${two ? '<i class="me2h" aria-hidden="true"><b>2H</b></i>' : ''}${slotHTML('t2', st.t2)}${slotHTML('tether')}</div>`
      + `<div class="meCol meR">${pets}</div><button class="meBag" data-mebag="1" aria-label="Backpack: equip items">${img('btn_backpack', 'meArt')}<b class="meLab">${L.bag}</b></button>`; }
  function render() { if (typeof document === 'undefined') return; const el = document.getElementById('meEq'), w = document.getElementById('charWrap'); if (!el || !w || !w.classList.contains('me')) return; const h = html(); if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; } }
  // a slot's chooser (a small sheet): what can go in, and Unequip for what is there
  function chooser(s) { if (typeof openModal !== 'function') return; const st = state(), x = st[s], c = Cr(), O = options(s), L = C.LABEL, nm = (o) => o.name;
    const cur = x && x.kind !== 'taken' ? `<div class="meCur">${x.kind === 'pick' ? x.name : c.nm(x.id)} ${x.kind === 'pick' ? '<i class="tag2h">2H</i>' : ''}</div><button class="btn sm ghost" data-mex="un" data-s="${s}">Unequip</button>` : x && x.kind === 'taken' ? `<div class="meCur">Taken by the two-handed ${st.t1.name}</div><button class="btn sm ghost" data-mex="un" data-s="t1">Unequip the pickaxe</button>` : '<div class="meCur dim">Empty</div>';
    const list = O.filter((o) => !o.on).map((o) => `<button class="btn sm ${o.block || o.lock ? 'ghost' : 'alt'}" data-mex="eq" data-s="${s}" data-id="${o.id}" ${o.lock ? 'disabled' : ''}>${o.lock ? '\ud83d\udd12 ' : ''}${nm(o)}${o.kind === 'pick' ? ' \u00b7 2H' : ''}${o.lock ? ' (Mining Lv ' + o.lock + ')' : ''}</button>`).join('');
    openModal(`<h2>${s === 't1' ? L.t1 : L.t2}</h2>${cur}<div class="wrapgap meOpts">${list || `<span class="dim">${s === 't2' && st.t1 && st.t1.kind === 'rod' ? 'No reel to equip' : 'Nothing to equip: craft or buy a pickaxe or a sword'}</span>`}</div><button class="btn sm alt" data-mebag="1" style="margin-top:10px">\ud83c\udf92 Open the backpack</button><button class="btn ghost" style="width:100%;margin-top:12px" data-act="close">Close</button>`, 'equip'); }
  // (Dominic 4 Dec: "a full selection of beasts/pets to equip ... with the icons rather than a button") an icon tile per pet / tamed beast; the equipped one is highlighted; Unequip is a tile too
  const tileIcon = (c) => c.icon ? `<img src="${c.icon}" alt="" draggable="false" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'cpPh',textContent:'${C.PICKER.paw}'}))">` : `<span class="cpPh">${C.PICKER.paw}</span>`;
  function chooserCompanion() { if (typeof openModal !== 'function') return; const st = state(), x = st.companion, P = C.PICKER, T = P.T, list = pickerList();
    const tile = (c) => { const on = !!x && x.id === c.id, sub = c.kind === 'beast' && c.lv ? T.lv.replace('{n}', c.lv) : P.chipKinds[c.kind] || '';
      return `<button class="cpTile${on ? ' on' : ''}" data-mex="eqcmp" data-id="${c.id}" aria-label="${c.name}${on ? ' (' + T.on + ')' : ''}" aria-pressed="${on}"><span class="cpIc">${tileIcon(c)}</span><b>${c.name}</b><small>${sub}</small></button>`; };
    const un = x ? `<button class="cpTile un" data-mex="uncmp" aria-label="${T.unequip}"><span class="cpIc"><span class="cpPh">${P.un}</span></span><b>${T.unequip}</b><small>${x.name}</small></button>` : '';
    openModal(`<h2>${C.LABEL.companion}</h2><div class="cpHint">${T.hint}</div><div class="cpGrid" style="--cols:${P.cols};--tile:${P.tile}px;--cpic:${P.icon}px">${list.map(tile).join('')}${un}</div>${list.length ? '' : `<div class="meCur dim">${T.none}</div>`}<button class="btn ghost" style="width:100%;margin-top:12px" data-act="close">Close</button>`, 'equip'); }
  if (typeof document !== 'undefined') document.addEventListener('click', (e) => { const t = e.target.closest('[data-meslot],[data-mepet],[data-mecmp],[data-mebag],[data-mex]'); if (!t) return; const c = Cr();
    if (t.dataset.mebag) { if (typeof closeModalQuiet === 'function') closeModalQuiet(); if (c && c.sheet) c.sheet(true); else if (c && c.open) c.open('bag'); return; } // (t800u) the same backpack as on the map: its sheet, no title / count gauge
    if (t.dataset.mecmp != null) { return chooserCompanion(); }
    if (t.dataset.mepet != null) { const i = +t.dataset.mepet, p = state().pets[i]; if (p && p.locked) { toast_(C.MSG.locked.replace('{n}', p.lv)); return; } if (i === 0) return chooserCompanion(); if (typeof BeastBook !== 'undefined') BeastBook.picker(i); return; }
    if (t.dataset.meslot) { const s = t.dataset.meslot; if (s === 'tether') return toast_(C.MSG.tether); return chooser(s); }
    const a = t.dataset.mex, s = t.dataset.s, id = t.dataset.id; let ok = false;
    if (a === 'uncmp') ok = unequipCompanion(); else if (a === 'eqcmp') ok = equipCompanion(id);
    else if (a === 'un') ok = unequipSlot(s); else if (a === 'eq') { if (id === 'stick' || (c && c.ITEMS[id] && c.ITEMS[id].tool === 'pick')) ok = equipPick(id); else if (/^tool:rod_/.test(id)) ok = equipRod(id.slice(9)); else if (typeof FISH_GEAR !== 'undefined' && id === FISH_GEAR.REEL.id) ok = equipReel(); else { const g = id.replace('tool:sword_', ''); ok = equipSword(g, s === 't2' ? 'L' : s === 't1' ? 'R' : null); } }
    if (ok && typeof closeModalQuiet === 'function') closeModalQuiet(); render(); });
  if (typeof window !== 'undefined') window.addEventListener('hd:beast', (e) => { const d = e.detail || {}; if (d.why !== 'assign' || !has() || !S.eq) return;
    if (d.mode === 'active' && d.slot === 0 && d.uid != null) { const E = S.eq; if (E.companion === 'mole' && typeof Mole !== 'undefined' && Mole.stop) Mole.stop(); E.companion = 'beast:' + d.uid; S.mole = Object.assign(S.mole || {}, { out: false }); render(); }
    else if (d.mode == null && d.uid != null && S.eq.companion === 'beast:' + d.uid) { S.eq.companion = null; render(); } });
  return { CFG: C, state, pickOn, canMine, migrate, mergePetBeast, equipPick, unequipPick, equipSword, unequipSword, equipRod, unequipRod, rodNow, equipReel, unequipReel, reelNow, stowReel, restoreReel, fishReady, unequipSlot, unequipAll, equipItem, freeHandsForSwords, isEquipped, options, html, render, notify, chooser, chooserCompanion, companionOn, equipCompanion, unequipCompanion, applyCompanion, ownedCompanions, pickerList, compInfo, setCompanion };
})();

/* ---------- FISH_GEAR: the Fishing Stringer and the Reel as items (Dominic 4 Dec, t1051u: "the stringer should be an item and so should the reel ... The rod will be equipped
   separately and the reel will be equipped for the 2nd hand slot to complete the rod and reel set up"). Data only: ids, names, icons, slot rules and the one fishing rule.
   Logic: src/fish_gear.js (FishGear) + Craft (items, backpack menu) + Equip (the Tool 2 slot) + char3d (the reel model on the rod). Art's icons: concept stringer_reel_icons_v1. ---------- */
const FISH_GEAR = {
  SAVE: { v: 'fishGearV', reel: 'reel' },   // S.fishGearV = the one-time grant ran; S.reel = true while the Reel sits in Tool 2 (only ever with a rod in Tool 1)
  V: 1,
  STRINGER: { id: 'fish:stringer', name: 'Fishing Stringer', short: 'Stringer', emoji: '\ud83d\udc1f', col: '#2f9c8e', opens: true },  // everyone carries one; tap it in the backpack -> Open
  REEL: { id: 'tool:reel', name: 'Reel', short: 'Reel', emoji: '\ud83c\udfa3', col: '#2a6f86', slot: 't2' },                         // ONE shared reel for every rod (equips into Tool 2, the 2nd hand, while a rod is in Tool 1)
  ICON: 'assets/ui/items/item__{k}.png',                         // 128 px item icon, Art's export as-is (k = stringer | reel)
  ICON_PT: 'assets/ui/items/item__{k}_48pt@{n}x.png',            // 48 pt tile, @1x / @2x / @3x
  // The one fishing rule. A rod only works as a set: rod in Tool 1 + the Reel in Tool 2. With NO reel she still fishes (nothing blocks fishing silently), but at the bare Twig x1.00 speed,
  // exactly as with no rod at all: the rod's own speed needs the reel on it. (A reel with no rod is not possible: it only equips while a rod is held.)
  NO_REEL_SPEED: 'twig',                                         // the ROD_SPEED key used while a rod is held without the reel
  TEXT: { needRod: '\ud83c\udfa3 Equip a rod first', reelOn: '\u2705 Reel on the rod', reelOff: '\ud83c\udf92 Reel back in the backpack', open: 'Open' },
};

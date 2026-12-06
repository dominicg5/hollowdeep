/* ---------- Tether slots: the numbers and words (Dominic 4 Dec 2026, via Art's Tether slots v1 concept: /workspace/mia/concepts/tether_slots_v1/).
   One extra row of 5 slots under the backpack's 4 x 5 rows; it does not count toward the backpack's 20 slots or its gauge. Each slot is tethered to one item:
   the slot shows that item's Ledge Vault total and draws straight from the vault from anywhere (one shared pool: nothing moves into the backpack).
   Logic and look: src/tether_slots.js. Art's exported slot frames (brass slot, tint, rune halo, link pip, lock plate): assets/ui/tether_slots/. ---------- */
const TETHER_CFG = {
  SAVE: 'tetherSlots', V: 1,
  UNLOCK: [1, 50, 100, 150, 200], // Combat level that opens slot 1..5 (the slot count is this list's length)
  LOW_BELOW: 100,                 // under this many in the vault the slot turns amber ("Running low"); 0 is "Vault empty" (ember), and the tether stays set
  // PLACEHOLDERS (Dominic 4 Dec: "We don't know those numbers yet"). Kept here so they are easy to set later; neither is shown to the player.
  EAT_BELOW: 0.5,                 // PLACEHOLDER: idle combat eats a tethered meal when her HP is under this share of max (live and away; FishFood keeps its cooldown; a meal heals its food tier's flat HP, no fight cap)
  MEALS_PER_HOUR: 8,              // PLACEHOLDER: Art's sample rate for the "~N days of idle combat · est." stat, which stays hidden while SHOW_EST is false
  SHOW_EST: false,                // the estimate stat in the confirm card and the slot panel (hidden: no invented numbers)
  // which art each look uses (Art's @3x exports: 96 pt canvas, the slot is the middle 64 pt, so the glow has room)
  ART: {
    frame: { locked: 'assets/ui/tether_slots/frame_locked.png', open: 'assets/ui/tether_slots/frame_open_empty.png', tethered: 'assets/ui/tether_slots/frame_tethered.png',
      low: 'assets/ui/tether_slots/frame_low.png', empty: 'assets/ui/tether_slots/frame_vault_empty.png' },
    lock: 'assets/ui/tether_slots/lock_plate.png',
  },
  // picker filter chips: [id, label]; the item kinds each one shows (anything not listed is Other)
  CHIPS: [['all', 'All'], ['food', 'Food'], ['ore', 'Ore'], ['bars', 'Bars'], ['tools', 'Tools'], ['other', 'Other']],
  CHIP_OF: { food: 'food', ore: 'ore', ingot: 'bars', tool: 'tools', bit: 'tools', drill: 'tools', gear: 'tools' },
  SUB_OF: { ore: 'Ore', ingot: 'Bar', tool: 'Tool', bit: 'Drill bit', drill: 'Drill', gear: 'Gear', teth: 'Ledge Tether', tether: 'Tether braid', coin: 'Coins' },
  TOAST_MS: 2600,
  TEXT: {
    title: 'Tether slots',
    sub: 'Combat Lv {lv} · {n} open',
    subVault: 'draws from the vault',
    foot: 'Ores, coal and bars stack to 500 per slot. Bits stack to 12. Food stacks to 10. Tether slots draw straight from the vault.',
    pickT: 'Tether to Slot {n}', pickS: 'Pick an item from the vault', search: 'Search the vault', inVault: 'in vault',
    pickFoot: '{chip} · {k} items. The slot draws from this total.', pickFoot1: '{chip} · 1 item. The slot draws from this total.', pickNone: 'Nothing like that in the vault.',
    cooked: 'Cooked · {r}',
    confT: 'Tether {item} to Slot {n}?',
    confP: 'Slot {n} draws straight from the Ledge Vault. One shared pool: nothing moves into your backpack.',
    estS: 'idle combat · est.', estS2: 'of idle combat · est.',
    back: 'Back', tether: 'Tether',
    toast: 'Slot {n} tethered · {item}',
    needVault: 'Visit your vault to tether an item',
    menuT: 'Slot {n} · {item}', menuS: '×{c} in vault · shared pool',
    lowB: 'Low at <{n}', lowS: 'slot turns amber',
    change: 'Change item', untether: 'Untether', untetherNote: 'Untether keeps everything in the vault.',
    lockT: 'Slot {n} · Locked', lockP: 'Reach <b>Combat Lv {lv}</b> to open this Tether slot.', lockBar: 'Combat Lv {have} / {lv}',
    open: 'open', thisOne: '◀ this', ok: 'OK',
    slotOpen: 'Slot {n}: open. Tap to tether an item.', slotLocked: 'Slot {n}: locked until Combat Lv {lv}.', slotItem: 'Slot {n}: {item}, {c} in the vault.',
    awayMeals: '{n} meals eaten', awayMeal: '1 meal eaten', // (While you were away card: the existing chip line)
    days: '~{n} days', day: '~1 day', hours: '~{n} hours', hour: '~1 hour', under: 'under 1 hour',
  },
};

/* ---------- FISHING_UI: Art's fishing UI v1.2 (concept /workspace/mia/concepts/fishing_ui_v1, spec.md + sheets; Dominic approved 4 Dec 2026). Data only: paths, sizes, colours and words.
   src/fishing_ui.js draws the cast HUD, the line + bobber paint, the catch toast / XP float and the lure picker; src/idle_menu.js draws the Idle Menu's fishing parts with these. ---------- */
const FISHING_UI = {
  FISH: 'assets/ui/fish/{id}.webp',                 // Art's approved species sprites (fish_catch_anim_v1/work/fleet/sprites, Glowlure: flying_fish_v3), as webp
  LURE: 'assets/ui/items/lure__{id}.png',           // 128 px item icon (itemSrc('lure:<id>'))
  LURE_PT: 'assets/ui/lures/lure__{id}@{k}x.png',   // 48 pt tile / chip icon, @1x / @2x / @3x
  G_FISH: 'assets/ui/idle/g_fish.webp', BADGE: 'assets/ui/idle/badge_fishing.webp', G_XP: 'assets/ui/idle/g_xp.webp', G_LOCK: 'assets/ui/idle/g_lock.webp',
  CLOSE: 'assets/ui/icons/btn_close_idle.webp',
  STATE_COL: '#2a6f86',                             // the Fishing state (running line, badge disc)
  // the beat track: drawn widths (px) of cast / wait / bite / reel / catch. Not to scale: the wait is long and the short beats stay readable
  BEAT_W: { cast: 14, wait: 150, bite: 14, reel: 26, reveal: 22 },
  BEAT_LAB: { cast: 'Cast', wait: 'Retrieve', bite: 'Bite', reel: 'Reel', reveal: 'Catch' },
  // line + bobber (screen px, from Art's paint-over): the hand is HAND_M metres up from her feet; the bobber lands CAST_IN_M inside the opening's near edge on the cloud deck SEA_DZ x the site depth down (map3d fishClouds), or off a Hollow dock at (u, v) = (DOCK_U, DOCK_V) m in the dock's frame on the top of the Hollow's DOCK_LAYER cloud layer (CreviceMist.band()): fitted so the bobber lands where Art painted it in the dock shot
  HAND_M: 1.25, CAST_IN_M: 4, SEA_DZ: 0.10, DOCK_U: 212, DOCK_V: -82, DOCK_LAYER: 'crown', ARC_PX: 60, REEL_IN: 0.55, BOB_HZ: 0.5, BOB_PX: 1.6,
  BITE_SINK: 7, BANG_UP: 44, REEL_MARK: [22, -32], XP_AT: [-60, -66],
  HAPTIC_MS: 12,
  XP_FLOAT_S: 1.6, XP_RISE: 26, TOAST_S: 2.6,
  PICKER_H: 478,
  TEXT: {
    title: FISHING_CFG.NAME + ' · {site}', lv: 'Lv {n}', cycle: 'Cycle {c} s · {rod} ×{x}',
    now: { cast: 'Casting…', wait: 'Retrieving · {s} s', bite: 'Bite!', reel: 'Reeling · {s} s', reveal: 'Catch!' },
    callBite: 'Bite!', callReel: 'Reeling in…',
    stop: 'Stop', cast: 'Cast', spot: 'Spot', stringer: 'Stringer {n}',
    toast: '{fish} · {w} lb · {grade} → Stringer', xp: '+{n} XP',
    lures: 'Lures', lureSub: 'Lures boost rarity and favour some fish · ' + FISHING_CFG.NAME + ' Lv {n}', favours: 'Favours:', needs: 'Needs ' + FISHING_CFG.NAME + ' Lv {n}',
    rare: 'Rare 1 in {n}', sup: 'Super 1 in {n}', close: 'Close', inUse: 'In use', use: 'Use {n}', lock: FISHING_CFG.NAME + ' Lv {n}',
    // Idle Menu
    idle: 'Idle ' + FISHING_CFG.NAME, castsH: '≈ {n} casts/h', spots: 'Fishing spots', fishOf: '{a} / {b} fish', spotLock: FISHING_CFG.NAME + ' Lv {n} to cast there',
    casts: '{n} casts', xpGain: '+{n} ' + FISHING_CFG.NAME + ' XP', rar: { common: '{n} Common', rare: '{n} Rare', super: '{n} Super Rare' }, fresh: 'New: {f}', lvUp: FISHING_CFG.NAME + ' Lv {a} → {b}',
    states: { walking: 'Walking', fishing: FISHING_CFG.NAME, waiting: 'Waiting', paused: 'Paused' },
  },
};

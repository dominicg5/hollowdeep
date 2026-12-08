/* ---------- AWAY_SCREEN_CFG (Dominic, 6 Dec 2026: "Work with art on making a better 'while you were away' screen"; v1 approved, then v2 = Art's backpack list, approved 8 Dec 2026 from /workspace/mia/concepts/away_screen_v2/SPEC.md).
   Every layout number, colour, text and icon path of the 'While you were away' card is here; src/away_screen.js only reads it. ---------- */
const AWAY_SCREEN_CFG = {
  ID: 'idleAway',                       // the card's element id (the one the old card used)
  SHOW_RETRY_MS: 500,                   // wait for the play screen (never over a loading screen)
  FONT: { title: '"Bree Serif",Georgia,serif', body: 'Georgia,serif' },
  // the card: Art's v2 sheet, 390 x 844 frame
  CARD: { top: 56, width: 362, sideGap: 28, bottomGap: 76, pad: '12px 12px 10px', radius: 12, border: '2px solid #1e4d48', bg: 'linear-gradient(#f4e8c8,#e6d4a8)', shadow: '0 6px 20px rgba(0,0,0,.5)', color: '#2b1a10', z: 72, size: 13.5 },
  TITLE: { size: 22, line: 1.15, mb: 8 },
  // totals strip: Time away / Items / XP
  TOT: { gap: 6, mb: 4, pad: '6px 4px 5px', radius: 9, bg: 'linear-gradient(#fff6e0,#f1e1ba)', border: '1px solid #b08a4c', val: 20, label: 12, labelColor: '#5f4a33', gem: 18,
    cap: { top: -7, right: -4, size: 9.5, bg: 'linear-gradient(#fff1c9,#f3d98f)', border: '1px solid #a67c2e', color: '#4a2e0a' } },
  LIST: { pad: '2px 3px 4px' },
  // one activity: header row (skill square or round beast portraits, name + sub, time, XP, level ribbon), then its tiles
  ACT: { pad: '8px 0 10px', rule: '1px solid rgba(122,90,46,.35)' },
  HEAD: { gap: 8, mb: 9, sq: 34, sqRadius: 7, sqIcon: 78, med: 32, medGap: 3, medBorder: '2px solid #c19443', medBg: 'radial-gradient(circle at 50% 42%,#4a8a7e,#12302f 72%)', name: 17, sub: 12, subColor: '#5f4a33', time: 12.5, xp: 13, gem: 15 },
  RIBBON: { bg: 'linear-gradient(#ffe9a8,#e2b352 60%,#c8922f)', border: '1px solid #7a5214', color: '#3a2206', size: 11.5 },
  // the small chips for what is not an item (kills, casts, beast XP, Bond XP, meals eaten, new species, why it stopped)
  CHIP: { gap: 7, h: 24, padX: 8, radius: 6, inGap: 5, size: 12.5, icon: 18, sp: [22, 18], star: 14, bg: '#fff8ea', border: '.9px solid #b9996a', color: '#2b1a10',
    bad: { bg: '#f7d6c8', border: '#c98a72', color: '#8a2a1a' }, fresh: { bg: '#e4f2ea', border: '#7fae9f' } },
  // item tiles: the backpack slot frame (.kKit .cxs), 58 x 58, the icon 44 x 44 shifted up 6 px so the badge sits on the lower edge
  TILE: { size: 58, radius: 7, gapY: 12, gapX: 9, pad: '2px 3px 8px', icon: 44, iconUp: 6, bg: 'radial-gradient(110% 95% at 50% 38%,#3f2716,#22130a)', inset: 'inset 0 3px 6px rgba(0,0,0,.65)', rim: '0 0 0 2px #a76d33,0 0 0 3px #4e2d12,0 1px 0 3px rgba(255,222,170,.28)',
    qty: { bottom: 3, padX: 5, size: 10.5, line: 15, bg: 'linear-gradient(#fcf2da,#e6cfa0)', color: '#2a160a', ring: '0 0 0 1px #8a6234,0 1px 2px rgba(0,0,0,.5)' },
    vault: { top: -8, size: 9.5, line: 14, bg: 'linear-gradient(#d8fff8,#7fe0d4)', color: '#04302c', ring: '0 0 0 1px #1f7a72,0 1px 2px rgba(0,0,0,.5)' } },
  // rarity of a tile frame: common = the plain backpack rim
  RARITY: { order: { rare: 0, uncommon: 1, common: 2 },
    uncommon: '0 0 0 2px #4fd1c5,0 0 0 3px #16403a,0 0 8px 2px rgba(79,209,197,.5)', rare: '0 0 0 2px #ffd36a,0 0 0 3px #6a4a00,0 0 11px 3px rgba(255,211,106,.62)',
    fish: { super: 'rare', rare: 'uncommon', common: 'common' } },   // the game's fish / dish rarity -> the tile rim: super = brass, rare = teal, common = plain
  COLLECT: { h: 40, minW: 150, padX: 22, radius: 12, size: 18, mt: 8, bg: 'linear-gradient(#3c8f81,#245a50)', color: '#f2fff9', border: '1px solid #16403a', shadow: '0 2px 3px rgba(0,0,0,.35),inset 0 1px 0 rgba(220,255,240,.25)' },
  FADE: { h: 26, bottom: 58, inset: 2, to: '#e6d4a8' },     // the parchment fade over a list that scrolls
  SCROLL_SLACK: 2,
  // the reveal (ms): deterministic, AwayScreen.setTime(card, t). Long lists are compressed to MAX_MS so the card never takes long to settle
  REVEAL: { title: 0, totals: 80, tile0: 350, tileStep: 110, pop: 380, count: 650, countLag: 60, headLead: 160, headPop: 320, sparkleAt: 0.55, sparkle: 300, collectLag: 120, collectPop: 320, maxMs: 3200, back: 1.25, from: 0.4 },
  ORDER: ['combat', 'mining', 'fishing', 'drill', 'beasts', 'cooking'],   // the sections, top to bottom; only the ones that ran are drawn
  SKILLS: ['combat', 'mining', 'fishing', 'cooking'],
  NAMES: { combat: 'Combat', mining: 'Mining', fishing: 'Fly Fishing', cooking: 'Cooking' },   // used only when the game's own name is not loaded
  ICON: 'assets/ui/items/{id}.png',                      // an item id 'a:b' is the file a__b.png
  // the Drill row's skill square: the drill item of the backpack atlas (Art's painted drill, same style as the other skill icons); the plain drill-bit file if the atlas is not loaded
  DRILL_ICON: 'drill:mithril', DRILL_FALLBACK: 'assets/ui/items/tool__bit.png',
  ART: { swords: 'assets/ui/idle/g_swords.webp', xp: 'assets/ui/idle/g_xp.webp', fish: 'assets/ui/idle/g_fish.webp', coin: 'assets/ui/icons/coin.webp', star: 'assets/ui/bond/star_filled@2x.png', creature: 'assets/ui/creatures/{id}.webp', ore: 'assets/ui/items/ore__{id}.png', fishSp: 'assets/ui/fish/{id}.webp' },
  // text the game does not already have (the rest is read from IDLE_MENU.TEXT, FISHING_UI.TEXT, FISHING_CFG.TEXT and COOKING_CFG.TEXT, so a chip reads the same everywhere)
  TEXT: { title: 'While you were away', collect: 'Collect', timeAway: 'Time away', items: 'Items', xpLabel: 'XP', maxChip: '{n}h max', vault: 'to Vault', beasts: 'Beasts sent out', combat: 'Combat', mining: 'Mining', drill: 'Drill', cooking: 'Cooking',
    kills: '{n} kills', xp: '+{n} XP', bond: '+{n} Bond XP', beastXp: '+{n} beast XP', smithXp: '+{n} Smithing XP', lv: 'Lv {a} \u2192 {b}', coins: 'Coins', threads: '{name} Threads' },
  MOLE_NAME: 'Mole', SMITHING: 'Smithing',         // (t1293u) the Mole's row: his name, and the sub = his idle job
};

/* ---------- AWAY_SCREEN_CFG (Dominic, 6 Dec 2026: "Work with art on making a better 'while you were away' screen"; approved from Art's /workspace/mia/concepts/away_screen_v1).
   Every layout number, colour, text and icon path of the 'While you were away' card is here; src/away_screen.js only reads it. ---------- */
const AWAY_SCREEN_CFG = {
  ID: 'idleAway',                       // the card's element id (the one the old card used)
  SHOW_RETRY_MS: 500,                   // wait for the play screen (never over a loading screen)
  FONT: { title: '"Bree Serif",Georgia,serif', body: 'Georgia,serif' },
  // the card: Art's sheet, 390 x 844 frame
  CARD: { top: 56, width: 362, sideGap: 28, bottomGap: 76, pad: '14px 14px 10px', radius: 12, border: '2px solid #1e4d48', bg: 'linear-gradient(#f4e8c8,#e6d4a8)', shadow: '0 6px 20px rgba(0,0,0,.5)', color: '#2b1a10', z: 72, size: 13.5 },
  TITLE: { size: 22, line: 1.15, mb: 8 },
  TIME: { gap: 6, mb: 10 },
  XP: { cols: 2, gap: 6, mb: 2, cellPad: '5px 8px', cellGap: 8, cellBg: 'rgba(255,248,234,.7)', cellBorder: '.9px solid #c4a46a', cellRadius: 8, icon: 36, iconPct: 78, amt: 13.5, name: 12, nameColor: '#5f4a33' },
  ROW: { pad: '8px 0 6px', rule: '1px solid rgba(122,90,46,.35)', headGap: 8, headMb: 7, icon: 28, name: 16, sub: 12.5, subColor: '#5f4a33', med: 28, medGap: 4, medBorder: '2px solid #c19443', medBg: 'radial-gradient(circle at 50% 42%,#4a8a7e,#12302f 72%)' },
  CHIP: { gap: 7, h: 24, padX: 8, radius: 6, inGap: 5, size: 12.5, icon: 18, sp: [22, 18], fi: 20, star: 14, bg: '#fff8ea', border: '.9px solid #b9996a', color: '#2b1a10',
    cap: { bg: '#fff1c9', border: '#c9a24a' }, bad: { bg: '#f7d6c8', border: '#c98a72', color: '#8a2a1a' }, fresh: { bg: '#e4f2ea', border: '#7fae9f' }, lvup: { bg: '#fff1c9', border: '#c9a24a' } },
  RAR: { dot: 9, colours: { c: '#f3e6c4', r: '#4fd1c5', s: '#f0c24a' } },
  OK: { h: 36, minW: 72, mt: 8, padX: 16, radius: 12, size: 15, bg: 'linear-gradient(#6a4428,#3e2412)', color: '#fff3df', border: '1px solid #2b1a10', shadow: '0 2px 3px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,240,200,.18)' },
  FADE: { h: 26, bottom: 46, inset: 2, to: '#e6d4a8' },     // the parchment fade over a list that scrolls
  SCROLL_SLACK: 2,
  ORDER: ['combat', 'mining', 'fishing', 'drill', 'beasts', 'cooking'],   // the sections, top to bottom; only the ones that ran are drawn
  // the XP tile grid: order, and the Skills-screen icon of each skill (Skills.SKILL_ICONS: the standalone icons Dominic approved)
  SKILLS: ['combat', 'mining', 'fishing', 'cooking'],
  NAMES: { combat: 'Combat', mining: 'Mining', fishing: 'Fly Fishing', cooking: 'Cooking' },   // used only when the game's own name is not loaded
  ICON: 'assets/ui/items/{id}.png',                      // an item id 'a:b' is the file a__b.png
  ART: { swords: 'assets/ui/idle/g_swords.webp', xp: 'assets/ui/idle/g_xp.webp', cook: 'assets/ui/idle/g_cook.png', drill: 'assets/ui/items/map_drill.png', coin: 'assets/ui/icons/coin.webp', star: 'assets/ui/bond/star_filled@2x.png', fish: 'assets/ui/idle/g_fish.webp', creature: 'assets/ui/creatures/{id}.webp', ore: 'assets/ui/items/ore__{id}.png' },
  FOOD_SCALE: 2,                                         // COOKING_CFG.UI.FOOD @2x
  // text the game does not already have (the rest is read from IDLE_MENU.TEXT, FISHING_UI.TEXT, FISHING_CFG.TEXT and COOKING_CFG.TEXT, so a chip reads the same everywhere)
  TEXT: { title: 'While you were away', ok: 'OK', max: 'max', combat: 'Combat', mining: 'Mining', drill: 'Drill', beasts: 'Beasts sent out', cooking: 'Cooking',
    kills: '{n} kills', coins: '+{n} coins', ore: '{n} {name}', bond: '+{n} Bond XP', beastXp: '\uD83D\uDC3E +{n} beast XP', captured: '\uD83D\uDC3E {n} captured', xp: '+{n}', made: '\u00D7{n} {name}', smithXp: '+{n} Smithing XP', lv: 'Lv {a} \u2192 {b}', capturedN: '\uD83D\uDC3E {n} {name} captured' },
  MOLE_NAME: 'Mole', SMITHING: 'Smithing',         // (t1293u) the Mole's row: his name, and the sub = his idle job
};

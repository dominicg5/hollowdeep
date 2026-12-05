/* ---------- STRINGER_MENU: the Fishing Stringer menu's numbers, colours and words (Art's Fishing Stringer v2 sheet, /workspace/mia/concepts/fish_ui_v1/stringer_sheet_v2.jpg, built by
   build_fish_ui_v2.py; Dominic 4 Dec 2026 t1051u: "Yes without the food pouch and shift the views so it covers the empty space afterwards").
   Logic + markup + CSS: src/stringer_menu.js. Every size is CSS px: the sheet is iPhone 390 x 844 at 2x, so each sheet number is halved. NO Food Pouch, no SAMPLE tags. ---------- */
const STRINGER_MENU = {
  ART: 'assets/ui/fish_ui/',                       // fish_<sp>@Nx.png (row icon), fish_<sp>_big@Nx.png (hero), fishgrade_<sp>_<grade>@2x|3x.webp (Art's composed fish x grade tile, 66 x 70)
  TOP_GAP: 6,                                      // the leather panel starts this far under the game's top bar
  PANEL: { side: 12, max: 366, pad: 13, under: 40 }, // side margin, max width, inner padding; the panel runs `under` px off the bottom edge (Art: no bottom border)
  CARD_W: 340,
  HEAD_H: 48,
  PLAQUE: { h: 20, padX: 8, gap: 10 },             // "On the stringer · N fish": height, side padding, gap under the header
  ROW: { h: 112, gap: 5, icon: 30, iconX: 8, iconY: 3, nameX: 45, nameY: 13, siteY: 25, countR: 10, tileX: 5, tileY: 36, tileW: 66, tileH: 70, medX: 48, chipH: 12, chipGap: 6 },
  MED: { d: 17, pad: 2, font: 13, font2: 11.5 },   // the count medallion (drawn live: brass rim, cream face), its diameter, padding, digit size (one / two digits)
  DIM: 'grayscale(.85) brightness(.68) opacity(.8)', // a grade with none on the stringer (Art: 15% saturation, 68% value, 80% alpha)
  HERO: { h: 170, gap: 11, art: 150, artTop: 10, chipX: 9, chipY: 8, chipH: 16 },
  SIZE: { h: 165, gap: 11, tileY: 38, barX: 12, barY: 122, barW: 316, barH: 13, noteY: 141 },
  REC: { h: 75, gap: 15, btnX: 10, btnY: 39, btnW: 125, btnH: 28 },
  OTHER: { gap: 10, cols: 5, topPad: 27, rowStep: 72, endPad: 66, x: 13, colStep: 63, well: 44, icon: 40, med: 14, labelY: 60 },
  // species rarity chips (Art's RARITY: fill, ring, ink)
  RARITY: {
    common: { fill: '#ece0c8', fill2: '#d4c8b0', ring: '#8a6e48', ink: '#3b2f1e' },
    rare: { fill: '#bae2f0', fill2: '#a2cad8', ring: '#2882aa', ink: '#0a4a73' },
    super: { fill: '#ffe696', fill2: '#e7ce7e', ring: '#c49428', ink: '#6a4a00' },
  },
  // the proportion bar and the grade names use the Fish Book's colours: JOURNAL.GRADE_STYLE
  SITE_NAMES: {},                                  // overrides of FISH_FOOD.SITES names (none: the species' site name as the Fish Book shows it)
  TEXT: {
    title: 'Fishing Stringer', sub: '{s} species\u00a0 ·\u00a0 {n} fish hanging\u00a0 ·\u00a0 no limit', plaque: 'On the stringer\u00a0 ·\u00a0 {n} fish', fish: '{n} fish',
    bySize: 'By size', bySizeSub: 'How many of each size are hanging', rarer: 'Bigger fish are rarer. Colossal is very hard to get.',
    records: 'Records and world rank', recordsSub: 'Weight lives in the Fish Book and on the catch card.', openBook: 'Open in Fish Book',
    other: 'Other fish on the stringer', detailSub: '{site}\u00a0 ·\u00a0 {n} on the stringer', close: 'Close', back: 'Back',
  },
};

/* ---------- THE JOURNAL: the numbers and labels (Art's Journal v2 + Fish Book v2 sheets, approved by Dominic 4 Dec 2026).
   The Beasts tab is now the Journal tab: a home page with two books, the Beast Book (src/beasts/book.js, unchanged) and the Fish Book.
   Logic + markup: src/journal.js. Art: assets/ui/fish_ui/ (exported from Art's own sheet code) + assets/ui/tabs/tab_journal.webp.
   Sizes below are CSS px: the sheet is iPhone 390 x 844 at 2x, so every sheet number is halved. ---------- */
const JOURNAL = {
  ART: 'assets/ui/fish_ui/',
  TAB_ICON: 'assets/ui/tabs/tab_journal.webp',
  COLS: 4,                       // Fish Book grid columns
  TILE: { h: 107, gap: 5, icon: 46 }, // grid tile height, gap, fish icon
  HERO_ICON: 125, BADGE_H: 30,   // entry page: fish art and grade badge
  COVER: { w: 150, h: 430, minH: 280, reserve: 414, emblem: 95, icon: 75, ty: 0.68, sy: 0.78, oy: 0.88 }, // the two book covers (text at fractions of the height)
  COVER_EMBLEM: { beast: { hi: '#b080de', lo: '#4a2c68', icon: 'popbug' }, fish: { hi: '#60c8be', lo: '#12484a', icon: 'heartfin' } },
  // the grade bar: each grade's share of its species' weight range (FISH_FOOD.GRADES cut points), with a minimum width so Trophy / Colossal stay visible
  BAR_SHARE: { small: 0.40, medium: 0.35, large: 0.20, trophy: 0.04, colossal: 0.01 }, BAR_MIN: 8,
  // grade pills and bar segments (Art's GRADES colours: fill, fill2, ring, ink)
  GRADE_STYLE: {
    small: { fill: '#566e8e', fill2: '#3a4e6c', ring: '#8ca0ba', ink: '#e6ecf4' },
    medium: { fill: '#568460', fill2: '#346040', ring: '#96ba8c', ink: '#ecf4e6' },
    large: { fill: '#c46656', fill2: '#944438', ring: '#d69680', ink: '#fff0e8' },
    trophy: { fill: '#7c4878', fill2: '#522a56', ring: '#c49650', ink: '#ffecf8', gild: true },
    colossal: { fill: '#a8242c', fill2: '#601018', ring: '#dcaa50', ink: '#ffecdc', gild: true, glow: true },
  },
  // weight display (Art's fish_weight_grades_v2.md): records two decimals below 10 lb, one at 10 lb and up; range cut-offs the same, trailing zeros dropped
  WEIGHT: { recBelow10: 2, recAbove: 1, cutBelow10: 2, cutAbove: 1 },
  SITE_NAMES: { hollow_rim: 'Hollow rim', emberwound: 'Emberwound', hushwood: 'Hushwood', mirrorlake_docks: 'Mirrorlake Docks' },
  // no leaderboard backend yet: every world rank reads WORLD_NONE and the top-3 card shows its empty state
  LEADERBOARD: null,
  TEXT: {
    tab: 'Journal', title: 'Journal', sub: 'Two books · beasts and fish', beastBook: 'Beast Book', fishBook: 'Fish Book', open: 'Open →',
    fishCaught: '{n}/{t} caught', fishSub: '{n}/{t} caught · uncaught stay hidden', unknown: '???', notCaught: 'Not caught yet',
    latest: 'Latest in the Fish Book', latestNone: 'Nothing caught yet', latestNoneSub: 'Your newest record catch shows here',
    world: 'World #{n}', worldNone: 'World –', record: 'Your record', entrySub: '{r} · {site} · Fish Book',
    modes: { active: 'Active', idle: 'Idle' },
    ranges: 'Grade ranges · this species · lb', rangesSub: 'Size within {name}’s own {min}–{max} lb range. Bigger grades are rarer.',
    portion: '{n} portion', portions: '{n} portions', yourRecord: 'Your record',
    worldTitle: 'World largest · {name}', worldSub: 'Top 3 · your rank', soon: 'World ranks coming soon', soonSub: 'The top 3 show here once ranks are online',
    yourRank: 'Your rank', back: 'Back',
  },
};

/* ---------- PET / BEAST VIEW, data (Dominic 6 Dec 2026, Art's pet_view_v1: /workspace/mia/concepts/pet_view_v1, variant B of the Daily Bond XP section). Every number, word and style is here; the rules are src/pet_view.js.
   One view for every pet and beast (the Mole is a standard 5-star beginner pet): a header with the name and the Pet / Beast label, the picture (the Mole's live 3D turntable, a beast's art), five Bond stars,
   Bond XP, the Combat level and Combat XP, Daily Bond XP (feeding is capped per beast per day; idle and combat are uncapped), a Feed button that works only while she is next to him, and a Close button.
   Feeding opens the food picker (cooked food in her backpack). The caps live in BOND_CFG (src/beasts/bond_data.js), not here. ---------- */
const PET_VIEW_CFG = {
  V: 1,
  NEAR_M: 4,            // metres: she is "next to" a pet or beast within this (followers settle 2.2 m from her, beasts in the Basement roam the meadow)
  REFRESH_MS: 500,      // the open view re-reads Nearby / Daily Bond XP / Bond at this rate
  MODAL: 'petview',     // ui.modal kind
  // the Mole: a standard beginner pet. He starts at the top of the Bond path (5 stars = a Tethered Pet) and Combat Lv 1; his row lives at S.mole.pv
  MOLE: { id: 'mole_pet', name: 'Mole', save: 'pv', bondStars: 5, xp: 0 },
  KEYS: { mole: 'pet:mole', beast: 'beast:' },
  STARS: 5,
  // the stats book (Art's pet_view_v2, Dominic approved 6 Dec 2026): the Journal tab art as a button left of the Pet / Beast label; opens the star boosts (BOND_CFG.PERSONAL / STAR_AT) and the raw combat stats every STEP levels up to Combat.LV_MAX (CAP when it is missing)
  BOOK: { ICON: 'assets/ui/tabs/tab_journal.webp', KIND: 'pvbook', STEP: 10, CAP: 300, FIRST: 1 },
  // Pack Bonus + per-stat tiles (Art's pet_view_v3). The pack formula itself is BOND_CFG.PACK; these are display only (decimals, the first tile, the four labels).
  STATS: { keys: ['hp', 'str', 'def', 'acc'], labels: { hp: 'HP', str: 'Str', def: 'Def', acc: 'Acc' }, first: 'hp' },
  PACK: { dec: 1, brk: 2 },
  ART: { beast: 'assets/ui/creatures/{id}.webp' },
  FOOD_RE: /^food:lv(\d+)_(common|rare|super)$/,
  RARITY_CHIP: { common: 'rc', rare: 'rr', super: 'rs' }, RARITY_ORDER: ['super', 'rare', 'common'], // picker order: highest food level first, then Super, Rare, Common
  TEXT: {
    pet: 'Pet', beast: 'Beast', title: '🐾 {name}', hint: 'Drag to turn him', bondOf: '<b>{n}</b> / {t} Bond', bondXp: 'Bond XP', max: 'Max', capped: 'Capped',
    combatLv: 'Combat Lv {n}', combatXp: 'Combat XP', daily: 'Daily Bond XP', today: '{n} today', feeding: 'Feeding', idle: 'Idle', combat: 'Combat', uncapped: 'Uncapped',
    feed: '🍲 Feed', nearby: 'Nearby', notNearby: 'Not nearby', close: 'Close', pickTitle: 'Feed {name}', pickBtn: 'Feed', lvCount: 'Lv {lv} · ×{n}', bondChip: '+{n} Bond XP', starsAria: '{n} of {t} Bond stars',
    book: 'Stats book', bookTitle: '{name} · Stats', boosts: 'Star boosts', boostsSub: 'on all four combat stats', boostFx: '+{n}% HP, Str, Def, Acc', boostXp: '{n} XP', boostStar: '{n}★',
    petNote: 'Tethered Pet. First pet of a species adds pack tokens toward Pack Bonus.', tableTitle: 'Combat stats', tableSub: 'Lv {a}–{b} · base, before star boosts', lvRow: 'Lv {n}', cols: ['Lv', 'HP', 'Str', 'Def', 'Acc'], closeBook: 'Close',
    packBonus: 'Pack Bonus', packTokens: 'pack tokens', packHp: 'HP', packFlat: 'flat', brkBase: 'Base', brkStars: 'Stars', brkFang: 'Fang', view: 'View',
    toast: { max: 'Bond is full', cap: 'Daily feeding cap reached', far: 'Not nearby', none: 'No cooked food' },
  },
  CSS: `
.petv{gap:7px!important;position:relative}
.petv .mprev{height:128px!important}
.petv .mprev img.art{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);height:104px;width:104px;object-fit:contain;filter:drop-shadow(0 6px 4px rgba(0,0,0,.4))}
.petv .mprev .gr{position:absolute;left:50%;top:76%;width:112px;height:26px;margin-left:-56px;border-radius:50%;background:rgba(0,0,0,.28)}
.petv .well2{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border-radius:12px;background:rgba(74,46,26,.07);box-shadow:inset 0 0 0 1px rgba(110,80,40,.25);color:#3a2a18}
.petv .stars{display:flex;align-items:center;gap:3px}
.petv .stars img{width:27px;height:27px;display:block;object-fit:contain}
.petv .stars i{display:block;font-style:normal;line-height:0}.petv .stars i.e{filter:grayscale(1) brightness(.75);opacity:.32}
.petv .rate{font:700 12px Georgia,serif;color:#5f4a33}
.petv .rate b{font:700 17px Georgia,serif;color:#2b1a10}
.petv .lbl{display:flex;align-items:baseline;justify-content:space-between;font:700 12.5px Georgia,serif;color:#2b1a10}
.petv .lbl small{font:12px Georgia,serif;color:#5f4a33;font-weight:400}
.petv .lbl .big{font:700 15px Georgia,serif}
.petv .bar{margin:3px 0 0}
.petv .bar.max>i{background:linear-gradient(90deg,#4fa99c,#8fd6c6);box-shadow:0 0 8px rgba(79,169,156,.7)}
.petv .dbx{padding:8px 10px 9px;border-radius:12px;background:rgba(74,46,26,.07);box-shadow:inset 0 0 0 1px rgba(110,80,40,.25);color:#3a2a18;position:relative}
.petv .dbx h4{margin:0 0 4px;font:700 14px Georgia,serif;color:#2b1a10;display:flex;justify-content:space-between;align-items:baseline}
.petv .dbx h4 span{font:700 12.5px Georgia,serif}
.petv .dr{display:grid;grid-template-columns:62px 1fr auto;align-items:center;gap:8px;margin-top:5px;font:12.5px Georgia,serif}
.petv .dr b{font:700 12.5px Georgia,serif;display:flex;align-items:center;gap:5px}
.petv .dr b u{display:inline-block;width:9px;height:9px;border-radius:3px;text-decoration:none}
.petv .dr em{font:700 12.5px Georgia,serif;font-style:normal;text-align:right}
.petv .sb{height:7px;border-radius:7px;background:rgba(80,60,30,.17);overflow:hidden}.petv .sb i{display:block;height:100%;border-radius:7px}
.petv .fc{background:linear-gradient(90deg,#e0a84a,#ffd46b)}.petv .ic2{background:linear-gradient(90deg,#4f918d,#7cc2bb)}.petv .cc{background:linear-gradient(90deg,#b4503c,#d9806a)}
.petv .unc{justify-self:start;font:700 10.5px Georgia,serif;padding:1px 6px;border-radius:5px;background:#eadfc4;border:1px solid #b9996a;color:#5f4a33}
.petv .frow{display:flex;gap:8px;align-items:center}.petv .frow .btn{flex:1;min-height:46px}
.petv .st{flex:none;display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 10px;border-radius:99px;font:700 12px Georgia,serif;white-space:nowrap}
.petv .st.ok{background:#d3e8c9;border:1px solid #6fa15f;color:#25561e}.petv .st.no{background:#f2cfc4;border:1px solid #c27a64;color:#7a2a10}
#bkSheet .chip.rc{background:#f6ecd4;border:1px solid #b9996a;color:#5f4a33}#bkSheet .chip.rr{background:#dff5f1;border:1px solid #4fa99c;color:#1e5a4e}#bkSheet .chip.rs{background:#fff1c9;border:1px solid #c9a24a;color:#6a4a10}
#bkSheet .chip.xp{background:#e7f0da;border:1px solid #7fae6a;color:#2f5a1e}
#bkSheet .pr .tx .l2{display:flex;align-items:center;gap:5px;margin-top:4px}
#bkSheet .pr .cnt{font:700 12px Georgia,serif;color:#5f4a33}
#bkSheet .cs.book{top:70px;bottom:12px;max-height:none;display:flex;flex-direction:column;padding:12px 14px 18px;overflow:hidden}
#bkSheet .cs.book .ph{flex:none}
#bkSheet .cs.book .boosts{flex:none;margin:8px 0 10px}
#bkSheet .cs.book h4{margin:0 0 6px;font:700 14px Georgia,serif;color:#2b1a10;display:flex;justify-content:space-between;align-items:baseline}
#bkSheet .cs.book h4 small{font:12px Georgia,serif;font-weight:400;color:#5f4a33}
#bkSheet .cs.book .sr{display:grid;grid-template-columns:22px 32px 78px 1fr;align-items:center;gap:6px;min-height:28px;padding:3px 4px;border-bottom:1px solid rgba(122,90,46,.25);font:12.5px Georgia,serif;color:#2b1a10}
#bkSheet .cs.book .sr i{display:block;line-height:0;font-style:normal}
#bkSheet .cs.book .sr img{width:20px;height:20px;display:block;object-fit:contain}
#bkSheet .cs.book .sr .sn{font:700 13px Georgia,serif;color:#2b1a10}
#bkSheet .cs.book .sr .xp{color:#5f4a33;font:12px Georgia,serif;white-space:nowrap}
#bkSheet .cs.book .sr .bf{font:700 12.5px Georgia,serif;color:#2b1a10;line-height:1.25}
#bkSheet .cs.book .sr .bf em{display:block;margin-top:2px;font:12px Georgia,serif;font-style:normal;font-weight:400;color:#5f4a33;line-height:1.3}
#bkSheet .cs.book .sr.s5{background:rgba(79,169,156,.14);border-radius:8px;border-bottom:0;align-items:start;padding:6px 6px 7px;margin-top:2px}
#bkSheet .cs.book .tblwrap{flex:1;min-height:0;display:flex;flex-direction:column}
#bkSheet .cs.book .sc{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding-bottom:6px}
#bkSheet .cs.book table{width:100%;border-collapse:collapse;font:13px Georgia,serif;color:#2b1a10}
#bkSheet .cs.book thead th{position:sticky;top:0;background:#efe0bd;z-index:1;font:700 12px Georgia,serif;color:#5f4a33;text-align:right;padding:6px 8px;border-bottom:1.5px solid #a98454}
#bkSheet .cs.book thead th:first-child{text-align:left}
#bkSheet .cs.book td{text-align:right;padding:5px 8px;border-bottom:1px solid rgba(122,90,46,.25);font:700 13.5px Georgia,serif;color:#2b1a10}
#bkSheet .cs.book td:first-child{text-align:left;color:#5f4a33}
#bkSheet .cs.book tr:last-child td{border-bottom:0}
.petv .hdrR{display:flex;align-items:center;gap:8px;flex:none}
.petv .bkbtn{flex:none;width:36px;height:36px;padding:3px;border:0;border-radius:10px;cursor:pointer;background:radial-gradient(circle at 50% 46%,#f7ead0 0 54%,#6e4a1c 57%,#f0cd82 64%,#b07a34 80%,#5e3c14 100%);display:flex;align-items:center;justify-content:center;box-shadow:0 1px 2px rgba(0,0,0,.25)}
.petv .bkbtn img{width:26px;height:26px;object-fit:contain;display:block;pointer-events:none}
.petv .stsBox{position:relative;margin-top:2px;padding-top:2px}
.petv .pkline{display:flex;align-items:baseline;justify-content:space-between;gap:6px;flex-wrap:wrap;padding:5px 8px 6px;border-radius:12px;background:rgba(74,46,26,.07);box-shadow:inset 0 0 0 1px rgba(110,80,40,.25);color:#2b1a10;font:700 11.5px Georgia,serif}
.petv .pkline .lb{font:700 12.5px Georgia,serif;color:#2b1a10;white-space:nowrap}
.petv .pkline .nums{display:flex;flex-wrap:wrap;gap:7px;justify-content:flex-end;color:#5f4a33;font:700 11.5px Georgia,serif}
.petv .pkline .nums b{color:#2b1a10;font-weight:700}
.petv .sts{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px}
.petv .sw{display:flex;justify-content:space-between;align-items:center;height:28px;padding:0 8px;border:0;border-radius:8px;background:rgba(74,46,26,.07);box-shadow:inset 0 0 0 1px rgba(110,80,40,.25);font:700 12px Georgia,serif;color:#5f4a33;cursor:pointer;width:100%;text-align:left}
.petv .sw b{font:700 15px Georgia,serif;color:#2b1a10}
.petv .sw.on{box-shadow:inset 0 0 0 1.5px #8a6234;background:rgba(240,205,130,.28)}
.petv .brk{margin-top:6px;padding:4px 8px 6px;border-radius:10px;background:rgba(74,46,26,.07);box-shadow:inset 0 0 0 1px rgba(110,80,40,.25);display:grid;grid-template-columns:1fr 1fr;gap:3px 10px;font:700 11.5px Georgia,serif;color:#2b1a10}
.petv .brk .nm{grid-column:1/-1;font:700 11.5px Georgia,serif;color:#5f4a33;margin-bottom:1px}
.petv .brk span{display:flex;justify-content:space-between;gap:6px;align-items:baseline;min-width:0}
.petv .brk i{font:700 11.5px Georgia,serif;font-style:normal;color:#5f4a33;white-space:nowrap}
.petv .brk em{font:700 11.5px Georgia,serif;font-style:normal;color:#2b1a10;white-space:nowrap}
.petv .frow .btn[data-pv="mview"]{flex:none;min-width:84px;padding:10px 16px;min-height:46px}

`,
};

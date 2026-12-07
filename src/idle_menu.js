/* ---------- (Dominic t888u; Art's Idle Menu v2, approved 2 Dec 2026) THE IDLE MENU: replaces the Drills HUD button. Laid out as the Lumen Circle
   (src/lumen_circle.js): the centre tether slot is hers (idle combat, src/idle_combat.js), the 8 ring slots are the circle's own, each linkable to a field drill
   once its Combat level is reached (IDLE_SLOTS in src/idle_combat.js). The look is Art's v2 (/workspace/mia/ui/idle_menu_v2): sprites exported from Art's own kit
   into assets/ui/idle/ (plate, sockets in every state, badges, glyphs, HUD button), creature icons baked from the in-game models (assets/ui/creatures/,
   tools/bake_creature_icons.js), ore icons from the game's items. Short labels only. Every size / text / path is in IDLE_MENU; every style in IDLE_MENU_CSS.
   IdleMenu.hud(show) - the HUD button (called from Explore.drillHud with playHudOk()); IdleMenu.open() / close() / select(slotId) / view('list' | 'task' | 'teth').
   A tapped slot's home panel is two buttons: Tethers (the existing Socket 1/2/3 Equip rows) and Idle Task (a small IDLE_TASKS registry: Idle combat, Idle mining when present, future skills).
   Idle combat Start opens a You / Beast fighter pick (Art's idle_smithing_row_v1 typography). The Beast Send / Recall helper row is gone from the centre Idle Task list; ring slots still have it (Beasts.assignIdle). A ring slot with a drill shows that drill's stats (the old All drills panel: ore, bit, ore/h → vault, status, totals, vault coal); actions stay on the slot. The All drills footer button is gone; Close is centred. ---------- */
const IDLE_MENU = {
  ART: 'assets/ui/idle/',                                  // Art's v2 sprites (3x webp)
  CREATURE_ICON: 'assets/ui/creatures/{id}.webp',          // baked from the real model (tools/bake_creature_icons.js); the creature's data icon if missing
  ORE_ICON: 'assets/ui/items/ore__{id}.png',
  STAGE: { w: 390, h: 844 },                               // Art's frame (pt = CSS px); scaled down to fit smaller screens
  SHEET: { x: 8, y: 44, w: 374, h: 768 },
  CIRCLE: { d: 316, plate: 340, R: 113, top: 60 },         // plate diameter, its sprite, socket ring radius, top inside the sheet
  SLOT: 52, SLOT_ART: 84, CENTRE: 80, CENTRE_ART: 120, PORTRAIT: 54, ORE: 34, BADGE_OFF: 0.37,
  LAB_Y: 31, LAB_Y_C: 42,                                 // label top is this far below the slot's centre (under the visible disc, not the hit-box edge; Safari's button box can grow past SLOT/CENTRE)
  HUD_POLL_MS: 1000, REFRESH_MS: 1000,
  // the lower panel (imCard): top under the circle, bottom above the Close button. It is the one scroller: a running drill's stats + Tethers / Idle Task are taller than this box.
  CARD: { top: 392, bottom: 52 },
  DRILL: { tileGap: 6, tileMt: 4, btnMt: 6, btnPt: 2 },  // tighter gaps so Pause / Change / Unlink / Tethers / Idle Task sit up under the Running tile
  LAST_AWAY_H: 6,                                          // the centre panel shows the last away summary for this long
  STATE_COL: { walking: '#2c7f74', fighting: '#a8322a', resting: '#3c5f9a', waiting: '#9a6c2c', mining: '#8a5a1e', fishing: '#2a6f86', cooking: '#2a6f86', smithing: '#2c7f74', working: '#2c7f74', dead: '#7a2a2a', paused: '#6a6a66' }, // (fishing: Art's fishing UI v1, lumen blue-teal)
  STATE_ART: { walking: 'running', fighting: 'running', resting: 'running', waiting: 'running', mining: 'running', fishing: 'running', cooking: 'running', smithing: 'running', working: 'running', dead: 'stalled', paused: 'paused' }, // centre socket per state
  SHORT: { c: 'C', n: 'N', ne: 'NE', e: 'E', se: 'SE', s: 'S', sw: 'SW', w: 'W', nw: 'NW' },
  TEXT: { title: 'Idle', tether: 'Tether here', centre: 'Centre', slotHint: 'Link a drill', killsH: '≈ {n} kills/h', combat: 'Idle combat', pick: 'Nearby enemies', none: 'No enemies nearby', strong: 'Too strong', noSword: 'Needs a sword',
    stop: 'Stop', change: 'Change target', back: 'Back', close: 'Close', lastAway: 'Last away', nearby: '{n} nearby',
    tethers: 'Tethers', idleTask: 'Idle Task',
    link: 'Link', unlink: 'Unlink', move: 'Move here', pause: 'Pause', resume: 'Resume', changeDrill: 'Change drill', empty: 'Empty', noDrills: 'No drills in the field', noBit: 'No bit',
    rateToVault: 'ore/h → vault · status', slotsInUse: '{a} / {b} slots in use', drillNow: '{n} running · {r} ore/h now · vault coal {c}', nextSlot: 'Next slot: Mining {n}', allSlots: 'All 9 slots unlocked (last at Mining 90)', miningLv: 'Mining Lv {n}',
    oreHr: '{n} ore/hr',  // (Dominic 4 Dec) one plain rate on the drill panel, not the old two-number 'rate → vault' tile
    mine: 'Idle mining', pickOre: 'Nearby ore', noOre: 'No ore nearby', veins: '{n} veins', oreChip: '{n} ore', oreH: '≈ {n} ore/h', xpH: '≈ {n} XP/h', changeOre: 'Change ore', noPick: 'Needs a pickaxe', weakPick: 'Needs a stronger pickaxe', fullBag: 'Bag and vault full', oreLost: '{n} ore lost',
    start: 'Start', beast: 'Beast', noBeast: 'No beast', send: 'Send', recall: 'Recall', view: 'View', working: 'Working', workingAt: 'Working · {n}', sendTitle: '{s} · Send a beast', noBeasts: 'No beasts yet: capture one in combat', lv: 'Lv {n}', combatLv: 'Combat Lv {n}', max: 'Max', lost: '{n} coins lost', ok: 'OK',
    states: { walking: 'Walking', fighting: 'Fighting', resting: 'Resting', waiting: 'Waiting', mining: 'Mining', fishing: FISHING_CFG.NAME, cooking: 'Cooking', smithing: 'Smithing', working: 'Working', dead: 'Dead', paused: 'Paused' }, drill: { running: 'Running', stalled: 'Stalled', paused: 'Paused' } },
};
const IDLE_MENU_CSS = (() => { const A = IDLE_MENU.ART, Q = IDLE_MENU, C = Q.CIRCLE, BREE = '"Bree Serif",Georgia,serif', BODY = 'Georgia,serif'; return `
#idleHud{position:absolute;right:12px;bottom:280px;z-index:7;display:none;width:64px;height:64px}#idleHud.on{display:block}
html:has(#skillTree.on) #idleHud{display:none!important}
#idleHud .ih{position:relative;display:block;width:64px;height:64px;border:0;padding:0;margin:0;border-radius:50%;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
#idleHud .ih::before{content:'';position:absolute;left:0;top:0;width:64px;height:64px;background:url(${A}hud_idle.webp) center/contain no-repeat;pointer-events:none}/* (Dominic 4 Dec) the same 64 px box + contain as the other round HUD buttons (was a 78 px overhang) */
#idleHud .ih.lit::before{background-image:url(${A}hud_lit.webp)}#idleHud .ih.act::before{background-image:url(${A}hud_idling.webp)}#idleHud .ih.act.fish::before{background-image:url(${A}hud_idling_fishing.webp)}/* (Art fishing_idle_sprite_v1: the idling button with a rod badge while idle fishing) */#idleHud .ih:active::before{background-image:url(${A}hud_pressed.webp)}
#idleHud .ih .n{position:absolute;top:-1px;right:-1px;width:21px;height:21px;border-radius:50%;background:#f3e6c4;border:1px solid #2b1a10;box-sizing:border-box;color:#2b1a10;font:13px/19px ${BREE};text-align:center;font-variant-numeric:lining-nums}
#idleMenu{position:fixed;inset:0;z-index:70;display:none;background:rgba(4,8,12,.78);-webkit-backdrop-filter:blur(1.6px);backdrop-filter:blur(1.6px)}#idleMenu.on{display:block}
#idleMenu .imStage{position:absolute;left:calc(50% + (var(--sa-l, 0px) - var(--sa-r, 0px)) / 2);top:var(--sa-t, 0px);width:${Q.STAGE.w}px;height:${Q.STAGE.h}px;transform-origin:50% 0;transform:translateX(-50%) scale(var(--k,1))}
#idleMenu .imSheet{position:absolute;left:${Q.SHEET.x}px;top:${Q.SHEET.y}px;width:${Q.SHEET.w}px;height:${Q.SHEET.h}px;box-sizing:border-box;border-radius:20px;border:1.6px solid #2b1a10;padding:8px;background:linear-gradient(#667c36,#2f3b18);box-shadow:0 6px 18px rgba(0,0,0,.6);color:#2b1a10;font:13.5px ${BODY};font-variant-numeric:lining-nums}
#idleMenu .imLeather{position:relative;width:100%;height:100%;box-sizing:border-box;border-radius:13px;border:1.4px solid #4a2a12;background:linear-gradient(#b4763a,#8a5426)}
#idleMenu .imLeather::before{content:'';position:absolute;inset:5px;border-radius:9px;border:1px dashed rgba(232,207,152,.6);pointer-events:none}
#idleMenu .imHead{position:absolute;left:12px;top:12px;right:8px;height:40px;display:flex;align-items:center}
#idleMenu .imHead h2{margin:0 0 0 6px;font:27px/1 ${BREE};color:#2b1a10}#idleMenu .imHead .g{width:24px;height:24px}
#idleMenu .imX{position:absolute;right:0;top:1px;width:38px;height:38px;border:0;padding:0;border-radius:50%;background:url(assets/ui/icons/btn_close_idle.webp) center/contain no-repeat;cursor:pointer}#idleMenu .imX:active{background-image:url(assets/ui/icons/btn_close_pressed.webp)}
#idleMenu .imCircle{position:absolute;left:${(Q.SHEET.w - 16 - C.d) / 2}px;top:${C.top}px;width:${C.d}px;height:${C.d}px}
#idleMenu .imPlate{position:absolute;left:${(C.d - C.plate) / 2}px;top:${(C.d - C.plate) / 2}px;width:${C.plate}px;height:${C.plate}px;pointer-events:none}
#idleMenu .imGlow{position:absolute;left:${C.d / 2 - 60}px;top:${C.d / 2 - 60}px;width:120px;height:120px;pointer-events:none}
#idleMenu .imRune{position:absolute;left:${C.d / 2 - 10}px;top:${C.d / 2 - C.R * 0.98}px;width:20px;height:${C.R * 0.98}px;transform-origin:50% 100%;background:url(${A}rune.webp) center/100% 100% no-repeat;pointer-events:none}
#idleMenu .imSlot{position:absolute;display:block;box-sizing:border-box;transform:translate(-50%,-50%);border:0;padding:0;margin:0;background:none;border-radius:50%;cursor:pointer;-webkit-appearance:none;appearance:none;line-height:0;font-size:0;overflow:visible;-webkit-tap-highlight-color:transparent}
#idleMenu .imSlot>img{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none}
#idleMenu .imSlot .art{width:${Q.SLOT_ART}px;height:${Q.SLOT_ART}px}#idleMenu .imSlot.c .art{width:${Q.CENTRE_ART}px;height:${Q.CENTRE_ART}px}
#idleMenu .imSlot .ore{width:${Q.ORE}px;height:${Q.ORE}px}#idleMenu .imSlot.paused .ore{filter:grayscale(.75);opacity:.75}
#idleMenu .imSlot .por{width:${Q.PORTRAIT}px;height:${Q.PORTRAIT}px;border-radius:50%;background:radial-gradient(circle at 50% 42%,#4a8a7e,#12302f 72%);object-fit:contain}
#idleMenu .imSlot.dead .por,#idleMenu .imSlot.idlepaused .por{filter:grayscale(.8) brightness(.8)}
#idleMenu .imSlot .emo{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:26px;line-height:1;pointer-events:none}
#idleMenu .imSlot .bdg{position:absolute;width:18px;height:18px;left:calc(50% + ${Q.SLOT * Q.BADGE_OFF}px - 9px);top:calc(50% - ${Q.SLOT * Q.BADGE_OFF}px - 9px);pointer-events:none}
#idleMenu .imSlot.c .bdg{width:22px;height:22px;left:calc(50% + ${Q.CENTRE * 0.36}px - 11px);top:calc(50% - ${Q.CENTRE * 0.36}px - 11px)}
#idleMenu .imSlot .lab{position:absolute;left:50%;top:50%;margin-top:${Q.LAB_Y}px;transform:translate(-50%,0);white-space:nowrap;padding:1.5px 5px 2px;border-radius:6px;background:rgba(14,28,28,.84);border:.8px solid rgba(184,138,56,.9);color:#f4efe0;font:700 11px/1.2 ${BODY};box-shadow:0 1px 3px rgba(0,0,0,.45);pointer-events:none}
#idleMenu .imSlot.c .lab{margin-top:${Q.LAB_Y_C}px}#idleMenu .imSlot.next .lab{border-color:#ffd25a;box-shadow:0 0 0 1px #ffd25a,0 1px 4px rgba(255,210,90,.5)}
#idleMenu .imSlot.sel::after{content:'';position:absolute;inset:-3px;border-radius:50%;border:2px solid #ffd25a;box-shadow:0 0 8px rgba(255,210,90,.6);pointer-events:none}
#idleMenu .imCard{position:absolute;left:12px;right:12px;top:${Q.CARD.top}px;bottom:${Q.CARD.bottom}px;width:auto;height:auto;max-height:none;box-sizing:border-box;border-radius:11px;border:1.3px solid #7a5a2e;background:linear-gradient(#f4e8c8,#e6d4a8);box-shadow:0 2px 6px rgba(0,0,0,.35);padding:14px;display:flex;flex-direction:column;overflow:hidden}
#idleMenu .imCard::before{content:'';position:absolute;inset:3px;border-radius:8px;border:.8px solid rgba(120,80,30,.27);pointer-events:none}
#idleMenu .imT{display:flex;align-items:center;gap:6px;margin:2px 0 6px;font:17px/1.2 ${BREE};color:#2b1a10}#idleMenu .imT .g{width:20px;height:20px}
#idleMenu .imTR{display:flex;align-items:center;justify-content:space-between;padding-bottom:7px;margin-bottom:2px;border-bottom:1.2px solid #8a6a3e}#idleMenu .imTR .imT{margin:0}
#idleMenu .imSub{font:700 12px ${BODY};color:#5f4a33;margin:6px 0 4px}
#idleMenu .lv,#idleAway .lv{display:inline-block;padding:1px 5px;border-radius:5px;background:#4a2e1a;border:.8px solid #2b1a10;color:#fff3df;font:700 10.5px/1.3 ${BODY};vertical-align:middle}
#idleMenu .imChips,#idleAway .imChips{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}
#idleMenu .chip,#idleAway .chip{display:inline-flex;align-items:center;gap:4px;height:21px;padding:0 7px;border-radius:6px;background:#fff8ea;border:.9px solid #b9996a;color:#2b1a10;font:700 12.5px ${BODY};white-space:nowrap}
#idleMenu .chip img,#idleAway .chip img{width:15px;height:15px}#idleMenu .chip.rate{background:#e4f2ea;border-color:#7fae9f}#idleMenu .chip.bad,#idleAway .chip.bad{background:#f7d6c8;border-color:#c98a72;color:#8a2a1a}
#idleMenu .imState{display:flex;align-items:center;gap:6px;font:700 14px ${BODY};margin:0 0 4px}#idleMenu .imState img{width:20px;height:20px}
#idleMenu .imBtns{display:flex;gap:12px;margin-top:8px;padding-top:4px}#idleMenu .imBtns.imHome{margin-top:4px}
#idleMenu button.imB,#idleAway button.imB{height:42px;padding:0 16px;border-radius:12px;border:1px solid #2b1a10;background:linear-gradient(#6a4428,#3e2412);color:#fff3df;font:15px ${BREE};box-shadow:0 2px 3px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,240,200,.18);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap}
#idleMenu button.imB.teal{background:linear-gradient(#3c8f81,#245a50);border-color:#16403a;color:#f2fff9}#idleMenu button.imB.ghost{background:linear-gradient(#f3e8c8,#e3d3a8);border:1.4px solid #4a2e1a;color:#4a2e1a;box-shadow:0 2px 3px rgba(0,0,0,.25)}
#idleMenu button.imB:disabled{background:linear-gradient(#b8ab90,#a09479);border-color:#7a6a50;color:#e9e0cc}#idleMenu button.imB img{width:21px;height:21px}
#idleMenu button.imB.sm{height:28px;padding:0 10px;border-radius:9px;font-size:13px}#idleMenu button.imB.row{height:32px;padding:0 12px;font-size:13.5px;flex:none}
#idleMenu .imScroll{flex:1;min-height:0;overflow-x:hidden;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y}#idleMenu .imList{min-height:0}
#idleMenu .imRow{position:relative;display:flex;align-items:center;gap:10px;min-height:50px;padding:4px 2px;border-bottom:1px solid rgba(122,90,46,.3)}
#idleMenu .imRow .med{flex:none;width:40px;height:40px;border-radius:50%;box-sizing:border-box;border:3px solid #c19443;box-shadow:0 0 0 1px #2b1a10,inset 0 0 0 1px #2b1a10;background:radial-gradient(circle at 50% 42%,#4a8a7e,#12302f 72%);display:flex;align-items:center;justify-content:center;overflow:hidden;font-size:20px}
#idleMenu .imRow .med img{width:36px;height:36px;object-fit:contain}#idleMenu .imRow .med.ore{background:radial-gradient(circle,#3a5a58,#14292a)}#idleMenu .imRow .med.ore img{width:26px;height:26px}
#idleMenu .imRow .txt{flex:1;min-width:0}#idleMenu .imRow .nm{font:15px/1.25 ${BREE};color:#2b1a10;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#idleMenu .imRow .nm .lv{margin-left:4px}
#idleMenu .imRow .dl{font:12.5px/1.3 ${BODY};color:#5f4a33;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#idleMenu .imRow .dl .bad{color:#a33a2a;font-weight:700}#idleMenu [data-fish-spots] .imRow.no .dl{white-space:normal}#idleMenu [data-fighter-pick] .imRow .dl{white-space:normal;overflow:visible;text-overflow:unset}
#idleMenu .imRow .dm{flex:none;font:700 15px ${BREE};color:#1e6b5e;white-space:nowrap}#idleMenu .imRow.no .dm{color:#a33a2a}#idleMenu .imRow.no .med,#idleMenu .imRow.no .nm{opacity:.55}
#idleMenu .imRow .go{position:absolute;inset:0;width:100%;border:0;padding:0;background:transparent;cursor:pointer;border-radius:6px}#idleMenu .imRow .go:active{background:rgba(74,46,26,.1)}#idleMenu .imRow .go:disabled{cursor:default}
#idleMenu .imBeast{flex:none;min-height:46px;border-bottom:0;border-top:1px solid rgba(122,90,46,.3);margin-top:4px}#idleMenu .imBeast .med img{width:34px;height:34px}#idleMenu .imBeast.none .med{opacity:.6}
#idleMenu .imBeast .imActs{display:flex;gap:6px;flex:none;align-items:center}#idleMenu .imBeast .imActs .imB.row{padding:0 9px}
#idleMenu .imBeast .dl{white-space:normal;overflow:visible;text-overflow:unset}#idleMenu .imBeast .wk{white-space:nowrap}
#idleMenu .wk{display:inline-block;margin-left:5px;padding:0 6px;border-radius:6px;background:#e4f2ea;border:.9px solid #7fae9f;color:#1e5a4e;font:700 11px/16px Georgia,serif;vertical-align:middle}
#idleMenu .imEmpty{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#5f4a33;font:13.5px ${BODY}}#idleMenu .imEmpty img{width:30px;height:30px;opacity:.75}
#idleMenu .imTiles{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px}#idleMenu .imTiles[data-drill-stats]{gap:${Q.DRILL.tileGap}px;margin-top:${Q.DRILL.tileMt}px}#idleMenu .imTiles[data-drill-stats]+.imBtns{margin-top:${Q.DRILL.btnMt}px;padding-top:${Q.DRILL.btnPt}px}#idleMenu .imDrillMeta{font:12.5px ${BODY};color:#5f4a33;margin:5px 0 0;line-height:1.35}
#idleMenu .tile{height:34px;border-radius:8px;border:1px solid #b9996a;background:#fff8ea;display:flex;align-items:center;justify-content:center;font:15px ${BREE};color:#2b1a10;padding:0 6px;text-align:center}#idleMenu .tile.flow{font-size:13px}
#idleMenu .tile.running{background:#d4efe5;border-color:#7fae9f}#idleMenu .tile.stalled{background:#f7d6c8;border-color:#c98a72;color:#8a2a1a}#idleMenu .tile.paused{background:#e3dfd2;border-color:#a9a28f;color:#6a6a66}
#idleMenu .imLock{display:flex;align-items:center;gap:8px;font:17px ${BREE};margin:4px 0 10px}#idleMenu .imLock img{width:28px;height:28px}
#idleMenu .imLadder{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:auto}
#idleMenu .rung{position:relative;height:46px;border-radius:8px;border:1px solid #a9a28f;background:#e3dfd2;color:#8a8478;display:flex;align-items:center;justify-content:center;font:16px ${BREE}}
#idleMenu .rung i{position:absolute;left:7px;top:4px;font:700 10px ${BODY};font-style:normal}#idleMenu .rung b{position:absolute;right:6px;top:3px;font:700 11px ${BODY};color:#2c7f74}#idleMenu .rung img{position:absolute;right:4px;top:3px;width:15px;height:15px;opacity:.6}
#idleMenu .rung.open{background:#d4efe5;border-color:#7fae9f;color:#245a50}#idleMenu .rung.next{background:#ffeec0;border:2px solid #e0a82e;color:#5a3c16}#idleMenu .rung.next img{opacity:.9}
#idleMenu .imFoot{position:absolute;left:12px;right:12px;bottom:12px;display:flex;justify-content:center}#idleMenu .imFoot .imB{height:40px;width:108px}
#idleAway{position:fixed;left:50%;top:66px;transform:translateX(-50%);z-index:72;width:min(327px,90vw);box-sizing:border-box;border-radius:12px;border:2px solid #1e4d48;background:linear-gradient(#f4e8c8,#e6d4a8);box-shadow:0 6px 20px rgba(0,0,0,.5);padding:12px 12px 12px 14px;color:#2b1a10;font:13.5px ${BODY};font-variant-numeric:lining-nums}
#idleAway h3{display:flex;align-items:center;gap:8px;margin:0 0 6px;font:18px ${BREE}}#idleAway h3 img{width:20px;height:20px}
#idleAway .imOk{display:flex;justify-content:flex-end;margin-top:6px}#idleAway button.imB{height:36px;min-width:72px}
#idleMenu .imSlot .por.fish{object-fit:contain;padding:6px;box-sizing:border-box}
#idleMenu .chip.lure{background:#e8eef6;border-color:#7f95ae;cursor:pointer}#idleMenu .chip .dn{font-size:9px;opacity:.7;margin-left:1px}
#idleMenu .imRow .med.fish{background:radial-gradient(circle at 50% 42%,#3f7f86,#10283a 72%)}#idleMenu .imRow .med.fish img{width:36px;height:36px;object-fit:contain}
#idleAway .rar{display:inline-flex;align-items:center;gap:4px}#idleAway .rar i{display:inline-block;width:9px;height:9px;border-radius:50%;border:1px solid #2b1a10}
#idleAway .rar.c i{background:#f3e6c4}#idleAway .rar.r i{background:#4fd1c5}#idleAway .rar.s i{background:#f0c24a}
#idleAway .chip.new{background:#e4f2ea;border-color:#7fae9f}#idleAway .chip.lvup{background:#fff1c9;border-color:#c9a24a}#idleAway .chip img.sp{width:22px;height:18px;object-fit:contain}
`; })();
const IdleMenu = (() => {
  const Q = IDLE_MENU, T = Q.TEXT, A = Q.ART, M = { on: false, sel: 'c', view: '', el: null, hud: null, tm: null, sig: '', tsock: 0, tcat: 'all', titem: '' }; /* (tsock / tcat / titem: the Thread picker's socket, category chip, and open detail card, view 'thr') */
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fmt = (n) => { n = Math.round(n || 0); return n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'k' : n.toLocaleString('en-US'); };
  const dur = (ms) => { const m = Math.round(ms / 60000); return m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min' : m + ' min'; };
  const cap = (t) => (t ? String(t)[0].toUpperCase() + String(t).slice(1) : '');
  const img = (n, cls) => `<img class="${cls || 'g'}" src="${A}${n}.webp" alt="" draggable="false">`;
  const COIN = '<img src="assets/ui/icons/coin.webp" alt="" draggable="false">';
  function css() { if (document.getElementById('idleMenuCss')) return; const s = document.createElement('style'); s.id = 'idleMenuCss'; s.textContent = IDLE_MENU_CSS + (typeof ThreadUI !== 'undefined' ? ThreadUI.CSS : '') + (typeof ThreadItemCard !== 'undefined' ? ThreadItemCard.CSS : '') + (typeof IdleCombatSettings !== 'undefined' && IdleCombatSettings.CSS ? IdleCombatSettings.CSS : '') + (typeof IdleCookUI !== 'undefined' ? IdleCookUI.CSS : '') + (typeof IdleSmithUI !== 'undefined' ? IdleSmithUI.CSS : ''); document.head.appendChild(s); }
  const LC = () => (typeof LumenCircle !== 'undefined' ? LumenCircle : null);
  const TUI = () => (typeof ThreadUI !== 'undefined' && typeof ThreadKit !== 'undefined' ? ThreadUI : null);
  const thRows = (id, o) => (TUI() ? TUI().rows(id, o) : '');
  const GATE = () => (typeof IdleSlots !== 'undefined' ? IdleSlots : null);
  const drills = () => (typeof Explore !== 'undefined' && Explore.fieldDrills ? Explore.fieldDrills() : []);
  const drillById = (id) => drills().find((d) => d.id === id) || null;
  const stop = (e) => e.stopPropagation();
  const bootOn = () => { const b = document.getElementById('hdBoot'); return !!(b && b.classList.contains('on') && !b.classList.contains('out')); }; // the first 'Loading Colossus' screen (playHudOk does not see it)
  const oreName = (t) => { const O = typeof Explore !== 'undefined' && Explore.ORE_LOOK; return (O && O[t] && O[t].name) || cap(t) || '—'; };
  const slotName = (id) => (typeof LUMEN_CIRCLE_CFG !== 'undefined' && LUMEN_CIRCLE_CFG.NAMES[id]) || id;
  // pop-up titles never say “Centre”: the main port has no slot-name prefix (Dominic 4 Dec: get rid of the word centre on each pop-up)
  const panelHead = (id, rest) => { const n = (id && id !== 'c') ? slotName(id) : ''; return n && rest ? `${n} · ${rest}` : (n || rest || ''); };
  const lvl = () => (typeof Combat !== 'undefined' && Combat.level ? Combat.level() : 1);
  // a creature's real icon (baked from its in-game model); its data icon (emoji) if the file is missing
  const emoji = (kind) => { const C = typeof Creatures !== 'undefined' && Creatures.get && Creatures.get(kind); return (C && C.icon) || '⚔️'; };
  const creatureImg = (kind, cls) => `<img class="${cls}" src="${Q.CREATURE_ICON.replace('{id}', encodeURIComponent(kind))}" alt="" draggable="false" onerror="this.outerHTML='<span class=&quot;emo&quot;>${esc(emoji(kind))}</span>'">`;
  const oreImg = (t, cls) => `<img class="${cls}" src="${Q.ORE_ICON.replace('{id}', encodeURIComponent(t || 'tin'))}" alt="" draggable="false">`;
  // ---- fishing (Art's fishing UI v1: FISHING_UI in src/fishing_ui_data.js). The fish glyph replaces the crossed swords everywhere fishing shows
  const CK = () => (typeof IdleCookUI !== 'undefined' && IdleCookUI.task.ready() ? IdleCookUI : null); /* (Idle cooking: src/cooking_idle_ui.js) */
  const SM = () => (typeof IdleSmithUI !== 'undefined' && IdleSmithUI.task.ready() ? IdleSmithUI : null); /* (Idle smithing: src/smithing_idle_ui.js) */
  const ckO = (m) => ({ color: Q.STATE_COL[m.state] || '#2b1a10', state: T.states[m.state] || cap(m.state), img: img('g_xp', ''), change: T.change });
  const FU = () => (typeof FISHING_UI !== 'undefined' && typeof Fishing !== 'undefined' ? FISHING_UI : null);
  const FT = () => FISHING_UI.TEXT;
  const gFish = (cls) => `<img class="${cls || 'g'}" src="${FISHING_UI.G_FISH}" alt="" draggable="false">`;
  const fishImg = (sp, cls) => `<img class="${cls}" src="${FISHING_UI.FISH.replace('{id}', encodeURIComponent(sp))}" alt="" draggable="false">`;
  const fishWhy = (r) => (r && r.why === 'level' ? FISHING_CFG.TEXT.lock.replace('{n}', r.need) : r && r.why === 'norod' ? FISHING_CFG.TEXT.noRod : FISHING_CFG.TEXT.far);
  const fishRows = (site) => FISHING_CFG.FISH.filter((r) => r[1] === site);
  // ---- the HUD button (where the Drills button was): idle / drills running (lit + count) / idling (swords badge) ----
  function hud(show) { css(); /* (under the boot screen, which covers it, as the other HUD buttons) */ let h = M.hud || document.getElementById('idleHud'); if (!h) { if (!show) return; h = M.hud = document.createElement('div'); h.id = 'idleHud'; h.setAttribute('aria-label', 'Idle Menu'); (document.getElementById('cityWrap') || document.body).appendChild(h);
      for (const e of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup']) h.addEventListener(e, stop); h.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('button.ih')) open(); }); }
    M.hud = h; h.classList.toggle('on', !!show); const m = IdleCombat.main(), nRun = typeof TetherPorts !== 'undefined' ? TetherPorts.running().length : drills().filter((d) => d.on).length, /* the badge = idle tasks really running on open ports (TetherPorts.running) */ sig = (show ? 1 : 0) + '|' + (m ? m.kind + m.state : '') + '|' + nRun;
    if (h.dataset.sig === sig) return; h.dataset.sig = sig; if (!show) return;
    const title = m ? `Idle: ${m.name}` : 'Idle'; h.innerHTML = `<button class="ih${m ? (m.mode === 'fishing' ? ' act fish' : ' act') : nRun ? ' lit' : ''}" title="${esc(title)}" aria-label="${esc(title)}">${nRun ? `<span class="n">${nRun}</span>` : ''}</button>`; }
  // ---- the overlay ----
  function el() { if (M.el) return M.el; css(); const d = M.el = document.createElement('div'); d.id = 'idleMenu'; document.body.appendChild(d);
    for (const e of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'wheel']) d.addEventListener(e, stop, { passive: true });
    d.addEventListener('click', onClick); window.addEventListener('resize', () => { if (M.on) fit(); }); return d; }
  // safe-area insets (iPhone Safari, viewport-fit=cover). Zero on a plain 390×844 frame.
  function insets() { const p = document.createElement('div'); p.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.appendChild(p); const s = getComputedStyle(p), n = (v) => Math.max(0, parseFloat(v) || 0); const o = { t: n(s.paddingTop), r: n(s.paddingRight), b: n(s.paddingBottom), l: n(s.paddingLeft) }; p.remove(); return o; }
  function fit() { const i = insets(), w = Math.max(1, innerWidth - i.l - i.r), h = Math.max(1, innerHeight - i.t - i.b), k = Math.round(Math.min(1, w / Q.STAGE.w, h / Q.STAGE.h) * 1000) / 1000, rest = Math.max(0, h - Q.STAGE.h * k); if (M.el) { M.el.style.setProperty('--k', String(k)); M.el.style.setProperty('--sa-t', (i.t + rest / 2) + 'px'); M.el.style.setProperty('--sa-l', i.l + 'px'); M.el.style.setProperty('--sa-r', i.r + 'px'); } }
  function open() { el().classList.add('on'); M.on = true; M.view = ''; M.titem = ''; M.sig = ''; fit(); render(); clearInterval(M.tm); M.tm = setInterval(() => { if (M.on) render(); }, Q.REFRESH_MS); refreshHud(); }
  function close() { if (M.el) M.el.classList.remove('on'); M.on = false; M.titem = ''; clearInterval(M.tm); refreshHud(); }
  const refreshHud = () => { if (typeof Explore !== 'undefined' && Explore.drillHud) Explore.drillHud(); };
  function select(id) { M.sel = id; M.view = ''; M.titem = ''; M.sig = ''; render(); }
  function view(v) { M.view = v; if (v !== 'thr') M.titem = ''; M.sig = ''; render(); }
  // ---- the circle ----
  function nextLocked() { const G = GATE(); const n = G && G.next ? G.next() : null; return n ? n.id : null; }
  // (Dominic 4 Dec) the main port also carries a drill linked from the Lumen Circle room: shown here like a ring port's drill (art, ore, state) when no idle task is running
  const centreDrill = () => { const L = LC(); return L ? drillById(L.linkOf('c')) : null; };
  function slotHTMLc() { const m = IdleCombat.main(), sel = M.sel === 'c' ? '_sel' : '', cd = !m ? centreDrill() : null;
    if (cd) { const k = cd.off ? 'paused' : cd.on ? 'running' : 'stalled';
      return { cls: k === 'running' ? 'c on' : k === 'paused' ? 'c on idlepaused' : 'c dead', st: k, inner: img('centre_' + k + sel, 'art') + oreImg(cd.type, 'por') + (k === 'stalled' ? img('badge_stall', 'bdg') : k === 'paused' ? img('badge_pause', 'bdg') : ''), lab: `${oreName(cd.type)} · ${T.drill[k]}` }; }
    if (!m) return { cls: 'c', st: 'empty', inner: img('centre_empty' + sel, 'art'), lab: T.tether };
    const art = Q.STATE_ART[m.state] || 'running';
    const por = m.mode === 'cooking' && CK() ? CK().glyph('por cook') : m.mode === 'mining' ? oreImg(m.kind, 'por') : m.mode === 'fishing' && FU() ? (Fishing.last() ? fishImg(Fishing.last(), 'por fish') : gFish('por fish')) : m.mode === 'smithing' && SM() ? SM().glyph('por smith') : creatureImg(m.kind, 'por'); /* (fishing: the last fish caught is the portrait) */
    return { cls: 'c on' + (m.state === 'dead' ? ' dead' : m.state === 'paused' ? ' idlepaused' : ''), st: m.state, inner: img('centre_' + art + sel, 'art') + por + bdg(m.state, 'bdg'), lab: T.states[m.state] || cap(m.state) }; }
  function slotHTMLring(s, nxt) { const sel = M.sel === s.id ? '_sel' : '', G = GATE();
    const st = G && G.slotState ? G.slotState(s.id) : null; if (st && st.locked) return { cls: 'lock' + (st.next || nxt === s.id ? ' next' : ''), st: 'locked', lv: st.need, inner: img('sock_locked' + sel, 'art'), lab: st.label }; /* (the label hook: data-lock-lv + IdleSlots.slotState) */
    const wk = (IdleCombat.CFG.SLOT && IdleCombat.CFG.SLOT.TEXT.working) || T.working, job = (typeof IdleCombat !== 'undefined' && IdleCombat.slotJob) ? IdleCombat.slotJob(s.id) : null;
    if (job && job.fighter && job.fighter !== 'her') { const q = typeof Beasts !== 'undefined' ? Beasts.get(job.fighter) : null, nm = job.fighterName || (q && Beasts.name(q.id)) || '';
      return { cls: job.kind ? 'on' : '', st: job.kind ? 'running' : 'empty', inner: img((job.kind ? 'sock_running' : 'sock_empty') + sel, 'art') + (q ? creatureImg(q.id, 'ore') : ''), lab: nm ? `${nm} · ${wk}` : wk }; }
    if (typeof MoleSmith !== 'undefined' && MoleSmith.on && MoleSmith.on() && MoleSmith.slotOf && MoleSmith.slotOf() === s.id) { const moleSrc = (typeof MOLE_SMITH_CFG !== 'undefined' && MOLE_SMITH_CFG.UI) ? MOLE_SMITH_CFG.UI.MOLE : '', moleNm = (typeof MOLE_SMITH_CFG !== 'undefined' && MOLE_SMITH_CFG.TEXT) ? MOLE_SMITH_CFG.TEXT.MOLE : 'Mole';
      return { cls: 'on', st: 'running', inner: img('sock_running' + sel, 'art') + (moleSrc ? `<img class="ore" src="${moleSrc}" alt="" draggable="false">` : (SM() ? SM().glyph('ore') : '')), lab: `${moleNm} · ${wk}` }; }
    const L = LC(), d = L ? drillById(L.linkOf(s.id)) : null; if (!d) return { cls: '', st: 'empty', inner: img('sock_empty' + sel, 'art'), lab: T.slotHint };
    const k = d.off ? 'paused' : d.on ? 'running' : 'stalled';
    return { cls: k === 'running' ? 'on' : k === 'paused' ? 'on paused' : 'stall', st: k, inner: img('sock_' + k + sel, 'art') + oreImg(d.type, 'ore') + (k === 'stalled' ? img('badge_stall', 'bdg') : k === 'paused' ? img('badge_pause', 'bdg') : ''), lab: `${oreName(d.type)} · ${T.drill[k]}` }; }
  // one shared centre + radius for the plate, the 8 ring slots, the centre port, runes, glow, and Thread rings (no per-slot nudges). 0° is north, clockwise, 45° steps.
  function circleGeo() { const C = Q.CIRCLE, cx = C.d / 2, cy = C.d / 2, R = C.R;
    const at = (deg) => { const a = (deg || 0) * Math.PI / 180; return { x: cx + Math.sin(a) * R, y: cy - Math.cos(a) * R, angle: deg || 0 }; };
    return { cx, cy, c: cx, R, at, point: (s) => (s.id === 'c' || s.angle == null ? { x: cx, y: cy, angle: 0 } : at(s.angle)) }; }
  function circleHTML() { const L = LC(), slots = L ? L.slots() : [{ id: 'c', angle: null }], G = circleGeo(), nxt = nextLocked(), m = IdleCombat.main();
    const parts = slots.map((s) => { const i = s.id === 'c' ? slotHTMLc() : slotHTMLring(s, nxt), z = s.id === 'c' ? Q.CENTRE : Q.SLOT, p = G.point(s);
      return { s, i, a: p.angle, p, html: `<button class="imSlot ${i.cls}${M.sel === s.id ? ' sel' : ''}" data-slot="${s.id}" data-state="${i.st}"${i.lv ? ` data-lock-lv="${i.lv}"` : ''} style="left:${p.x}px;top:${p.y}px;width:${z}px;height:${z}px" aria-label="${esc(slotName(s.id) + (i.lab ? ': ' + i.lab : ''))}">${i.inner}${i.lab ? `<span class="lab">${esc(i.lab)}</span>` : ''}</button>` }; });
    const runes = parts.filter((q) => q.s.id !== 'c' && q.i.st === 'running').map((q) => `<i class="imRune" style="transform:rotate(${q.a}deg)"></i>`).join('');
    const glow = m && Q.STATE_ART[m.state] === 'running' ? img('centre_glow', 'imGlow') : '';
    const TH = TUI() ? TUI().circle({ c: G.c, cx: G.cx, cy: G.cy, slots: parts.map((q) => ({ id: q.s.id, angle: q.p.angle, x: q.p.x, y: q.p.y })) }) : { under: '', over: '' }; /* (thread_equip_v1: strands under the sockets, Thread rings over them) */
    return `<div class="imCircle">${img('plate', 'imPlate')}${runes}${glow}${TH.under}` + parts.filter((q) => q.s.id !== 'c').map((q) => q.html).join('') + parts.filter((q) => q.s.id === 'c').map((q) => q.html).join('') + TH.over + `</div>`; }
  // ---- the panel ----
  const why = (r) => (r && r.why === 'nosword' ? T.noSword : r && r.why === 'nopick' ? T.noPick : r && r.why === 'weak' ? T.weakPick : r && r.why === 'full' ? T.fullBag : T.strong);
  const bdg = (st, cls) => (st === 'mining' || st === 'cooking' || st === 'smithing' || st === 'working' ? '' : img('badge_' + (st === 'dead' ? 'ko' : Q.STATE_COL[st] ? st : 'fighting'), cls));
  const mineTotals = (o) => `<span class="chip">${oreImg(o.kind, '')}${T.oreChip.replace('{n}', fmt(o.ore))}</span><span class="chip">${img('g_xp', '')}+${fmt(o.xp)} Mining XP</span>`;
  const totals = (o) => `<span class="chip">${img('g_swords', '')}${fmt(o.kills)} kills</span><span class="chip">${img('g_xp', '')}+${fmt(o.xp)} XP</span><span class="chip">${COIN}+${fmt(o.coins)} coins</span>`;
  const fmtOreH = (r) => (Math.round((Number(r) || 0) * 10) / 10).toFixed(1);
  const fmtOreHr = (r) => { const n = Math.round((Number(r) || 0) * 10) / 10; return n % 1 ? n.toFixed(1) : String(Math.round(n)); };  // 120, or 16.5 if it is not a whole number
  const vaultCoal = () => (typeof S !== 'undefined' && S && S.res && S.res.coal) || 0;
  const homeBtns = () => `<div class="imBtns imHome"><button class="imB teal" data-act="tethers" style="flex:1">${T.tethers}</button>` + (M.sel === 'c' ? `<button class="imB teal" data-act="task" data-idle-task="1" style="flex:1">${T.idleTask}</button>` : '') + `</div>`;
  const combatRate = (m) => (typeof IdleCombat.mainRate === 'function' ? IdleCombat.mainRate(m) : (m && IdleCombat.rate(m.row, { walkM: m.walkM, nKind: m.nKind })));
  function lastAwayHTML(last) { if (!last || Date.now() - last.at >= Q.LAST_AWAY_H * 3600e3) return '';
    if (last.mode === 'mining') return (last.ore > 0 || last.reason) ? `<div class="imSub">${T.lastAway}</div><div class="imChips"><span class="chip">${dur(last.ms)}</span>${last.ore > 0 ? `<span class="chip">${oreImg(last.kind, '')}${T.oreChip.replace('{n}', fmt(last.ore))}</span><span class="chip">${img('g_xp', '')}+${fmt(last.xp)} Mining XP</span>` : ''}</div>` : '';
    if (last.mode === 'cooking' && CK()) return CK().lastAwayHTML(last, { dur, img: img('g_xp', ''), lastAway: T.lastAway });
    if (last.mode === 'fishing') { const n = (last.ext && last.ext.casts) || 0; return n > 0 && FU() ? `<div class="imSub">${T.lastAway}</div><div class="imChips"><span class="chip">${dur(last.ms)}</span><span class="chip">${gFish('')}${FT().casts.replace('{n}', fmt(n))}</span><span class="chip">${img('g_xp', '')}${FT().xpGain.replace('{n}', fmt(last.xp))}</span></div>` : ''; }
    if (last.mode === 'smithing') return ''; /* (Art's row v1 has no away summary; do not fall through to the combat card) */
    if (!(last.kills >= 0)) return '';
    return `<div class="imSub">${T.lastAway}</div><div class="imChips"><span class="chip">${dur(last.ms)}</span><span class="chip">${img('g_swords', '')}${fmt(last.kills)} kills</span></div><div class="imChips"><span class="chip">${img('g_xp', '')}+${fmt(last.xp)} XP</span><span class="chip">${COIN}+${fmt(last.coins)} coins</span></div>`; }
  function runningChip(m) { if (!m) return '';
    if (m.mode === 'cooking' && CK()) return CK().runHTML(m, ckO(m));
    if (m.mode === 'smithing' && SM()) return SM().runHTML(m);
    if (m.mode === 'fishing' && FU()) return `<div class="imState" style="color:${Q.STATE_COL[m.state] || '#2b1a10'}" data-idle-run="fishing">${gFish('')}${esc(FT().idle)} · ${esc(m.name)} · ${esc(T.states[m.state] || cap(m.state))}</div>` + rateChips(m);
    if (m.mode === 'mining') return `<div class="imState" style="color:${Q.STATE_COL[m.state] || '#2b1a10'}" data-idle-run="mining">${oreImg(m.kind, '')}${esc(T.mine)} · ${esc(m.name)} · ${esc(T.states[m.state] || cap(m.state))}</div>` + rateChips(m);
    const FX = (typeof IdleCombat !== 'undefined' && IdleCombat.CFG && IdleCombat.CFG.FIGHTER) ? IdleCombat.CFG.FIGHTER.TEXT : T, lab = (typeof IdleCombat !== 'undefined' && IdleCombat.fighterName) ? IdleCombat.fighterName() : FX.you || 'You';
    return `<div class="imState" style="color:${Q.STATE_COL.working || '#2c7f74'}" data-idle-run="combat">${img('g_swords', '')}${esc(T.combat)} · ${esc(lab)} · ${esc(FX.working || T.working)}</div>`; }
  // (fresh player) the running task's own rate, right under its state: kills per hour and XP per hour for combat, ore and XP per hour for mining (the same numbers the offline pay uses)
  // fishing: casts/h + XP/h, then the lure chip (opens the lure picker) and the rod speed; a refusal shows as the bad chip (FISHING_CFG.TEXT)
  function fishChips(m) { let r = null; try { r = Fishing.rate(m); } catch (e) {} const lu = Fishing.lure(), L = Fishing.LURE[lu] || {}, rod = Fishing.rod(), F = FT();
    const rodTxt = rod.ok ? `${cap(rod.grade)} ×${(rod.speed || 0).toFixed(2)}` : '';
    return (r && r.ok ? `<div class="imChips"><span class="chip rate" data-idle-rate="casts">${gFish('')}${F.castsH.replace('{n}', fmt(r.castsH))}</span><span class="chip rate" data-idle-rate="xp">${img('g_xp', '')}${T.xpH.replace('{n}', fmt(r.xpH))}</span></div>` : `<div class="imChips"><span class="chip bad">${esc(fishWhy(r))}</span></div>`)
      + `<div class="imChips"><span class="chip lure" data-act="flure">${typeof FishingUI !== 'undefined' ? FishingUI.lureImg(lu) : ''}${esc(L.name || lu)}<span class="dn">▼</span></span>${rodTxt ? `<span class="chip" data-idle-rod>${esc(rodTxt)}</span>` : ''}</div>`; }
  function rateChips(m) { if (m && m.mode === 'fishing' && FU()) return fishChips(m); let r = null; try { r = IdleCombat.mainRate(m); } catch (e) {} if (!r || !r.ok) return '';
    const xp = `<span class="chip rate" data-idle-rate="xp">${img('g_xp', '')}${T.xpH.replace('{n}', fmt(r.xpH))}</span>`;
    return `<div class="imChips">` + (m.mode === 'mining' ? `<span class="chip rate" data-idle-rate="ore">${oreImg(m.kind, '')}${T.oreH.replace('{n}', fmtOreH(r.oreH))}</span>` : `<span class="chip rate" data-idle-rate="kills">${img('g_swords', '')}${T.killsH.replace('{n}', fmtOreH(r.killsH))}</span>`) + xp + `</div>`; }
  const taskTitle = (m) => (m ? (m.mode === 'cooking' && CK() ? CK().task.name() : m.mode === 'mining' ? T.mine : m.mode === 'fishing' && FU() ? FT().idle : m.mode === 'smithing' && SM() ? SM().task.name() : T.combat) : T.tether); // the centre panel's title is the running task; with no task it stays 'Tether here' (Dominic's earlier wording)
  function listHTML() { const who = M.sel !== 'c' && IdleCombat.slotFighter ? IdleCombat.slotFighter(M.sel) : undefined, L = IdleCombat.nearby(who);
    return `<div class="imTR"><div class="imT">${T.pick}</div><button class="imB ghost sm" data-act="back">${T.back}</button></div>` + (L.length ? `<div class="imList">` + L.map((b) => { const ok = b.est && b.est.ok;
      return `<div class="imRow${ok ? '' : ' no'}" data-kind="${esc(b.kind)}"><span class="med">${creatureImg(b.kind, '')}</span><div class="txt"><div class="nm">${esc(b.name)}<span class="lv">${T.lv.replace('{n}', b.level)}</span></div>`
        + `<div class="dl">${T.nearby.replace('{n}', b.alive)} · ${ok ? `≈ ${fmt(b.est.xpH)} XP/h · ${fmt(b.est.coinsH)} coins/h` : `<span class="bad">${why(b.est)}</span>`}</div></div><span class="dm">${b.nearM} m</span>`
        + `<button class="go" data-act="go" data-kind="${esc(b.kind)}" aria-label="${esc(b.name)}"${ok ? '' : ' disabled'}></button></div>`; }).join('') + `</div>`
      : `<div class="imEmpty">${img('g_title', '')}<span>${T.none}</span></div>`); }
  function mineListHTML() { const L = typeof IdleMine !== 'undefined' ? IdleMine.nearby() : [];
    return `<div class="imTR"><div class="imT">${T.pickOre}</div><button class="imB ghost sm" data-act="back">${T.back}</button></div>` + (L.length ? `<div class="imList">` + L.map((b) => { const ok = b.est && b.est.ok;
      return `<div class="imRow${ok ? '' : ' no'}" data-kind="${esc(b.kind)}"><span class="med ore">${oreImg(b.kind, '')}</span><div class="txt"><div class="nm">${esc(b.name)}<span class="lv">${T.lv.replace('{n}', b.level)}</span></div>`
        + `<div class="dl">${T.veins.replace('{n}', b.alive)} · ${ok ? `${T.oreH.replace('{n}', fmt(b.est.oreH))} · ${T.xpH.replace('{n}', fmt(b.est.xpH))}` : `<span class="bad">${why(b.est)}</span>`}</div></div><span class="dm">${b.nearM} m</span>`
        + `<button class="go" data-act="mgo" data-kind="${esc(b.kind)}" aria-label="${esc(b.name)}"${ok ? '' : ' disabled'}></button></div>`; }).join('') + `</div>`
      : `<div class="imEmpty">${img('g_title', '')}<span>${T.noOre}</span></div>`); }
  // ---- Fishing spots (Art's idle_fishing sheet, like Nearby ore): each site, its Fishing level, fish unlocked there / total, XP/h, distance. Above her level: the .no row + 'Fishing Lv N to cast there'
  function fishSpotsHTML() { const F = FT(), L = Fishing.level(), h = typeof Explore !== 'undefined' && Explore.on ? Explore.here() : null, last = Fishing.last();
    const rows = Object.keys(FISHING_CFG.SITES).map((id) => { const S0 = FISHING_CFG.SITES[id], all = fishRows(id), open = all.filter((r) => r[3] <= L), r = Fishing.rate(id), ok = !!(r && r.ok);
      const ico = last && all.some((q) => q[0] === last) ? last : all.slice().sort((a, b) => a[3] - b[3])[0][0], dk = h ? Fishing.dist(id, h[0], h[1]) : null;
      const dm = dk != null ? Math.round(dk) + ' m' : '';
      return `<div class="imRow${ok ? '' : ' no'}" data-site="${esc(id)}"><span class="med fish">${fishImg(ico, '')}</span><div class="txt"><div class="nm">${esc(S0.name)}<span class="lv">${T.lv.replace('{n}', S0.need)}</span></div>`
        + `<div class="dl">${F.fishOf.replace('{a}', open.length).replace('{b}', all.length)} · ${ok ? T.xpH.replace('{n}', fmt(r.xpH)) : `<span class="bad">${esc(r && r.why === 'level' ? F.spotLock.replace('{n}', S0.need) : fishWhy(r))}</span>`}</div></div><span class="dm">${dm}</span>`
        + `<button class="go" data-act="fgo" data-kind="${esc(id)}" aria-label="${esc(S0.name)}"${ok ? '' : ' disabled'}></button></div>`; }).join('');
    return `<div class="imTR"><div class="imT">${F.spots}</div><button class="imB ghost sm" data-act="back">${T.back}</button></div><div class="imList" data-fish-spots>${rows}</div>`; }
  // ---- Idle Task registry: add an entry here to offer a new idle skill (timer modes still register with IdleCombat.registerMode) ----
  const IDLE_TASKS = [
    { id: 'combat', act: 'fpick', mode: 'combat', name: () => T.combat, ready: () => typeof IdleCombat !== 'undefined', ico: () => img('g_swords_btn', '') },
    { id: 'mining', act: 'mlist', mode: 'mining', name: () => T.mine, ready: () => typeof IdleMine !== 'undefined', ico: () => oreImg('copper', '') },
    { id: 'fishing', act: 'flist', mode: 'fishing', med: 'fish', name: () => FT().idle, ready: () => !!FU(), ico: () => gFish('') },
  ];
  if (typeof IdleCookUI !== 'undefined') IDLE_TASKS.push(IdleCookUI.task); // (Idle cooking: its own row, card and timer mode live in src/cooking_idle*.js)
  if (typeof IdleSmithUI !== 'undefined') IDLE_TASKS.push(IdleSmithUI.task); // (Idle smithing: its own row, picker and working rows live in src/smithing_idle_ui.js)
  const idleTasks = () => IDLE_TASKS.filter((t) => t.ready());
  function taskIsOn(t, m) { if (!m) return false; const mode = m.mode || 'combat'; return mode === t.mode; }
  function taskRunBits(t, m) { if (t.mode === 'cooking' && CK()) return CK().runBits(m, ckO(m)); if (t.mode === 'fishing') { const F = FT();
      return { state: `<div class="imState" style="color:${Q.STATE_COL[m.state] || '#2b1a10'}">${bdg(m.state, '')}${esc(T.states[m.state] || cap(m.state))} · ${esc(m.name)}</div>`,
        chips: `<div class="imChips"><span class="chip">${gFish('')}${F.casts.replace('{n}', fmt(m.casts))}</span><span class="chip">${img('g_xp', '')}${F.xpGain.replace('{n}', fmt(m.xp))}</span></div>` + fishChips(m), change: 'flist', changeLab: T.change }; }
    if (t.mode === 'mining') { const r = typeof IdleMine !== 'undefined' && IdleMine.mainRate ? IdleMine.mainRate(m) : null;
      return { state: `<div class="imState" style="color:${Q.STATE_COL[m.state] || '#2b1a10'}">${bdg(m.state, '')}${esc(T.states[m.state] || cap(m.state))}</div>`,
        chips: `<div class="imChips">${mineTotals(m)}</div><div class="imChips">${r && r.ok ? `<span class="chip rate">${oreImg(m.kind, '')}${T.oreH.replace('{n}', fmt(r.oreH))}</span><span class="chip rate">${img('g_xp', '')}${T.xpH.replace('{n}', fmt(r.xpH))}</span>` : `<span class="chip bad">${why(r)}</span>`}</div>`,
        change: 'mlist', changeLab: T.changeOre }; }
    const r = combatRate(m);
    return { state: `<div class="imState" style="color:${Q.STATE_COL[m.state] || '#2b1a10'}">${bdg(m.state, '')}${esc(T.states[m.state] || cap(m.state))}${m.level ? ` · ${esc(m.name)} <span class="lv">${T.lv.replace('{n}', m.level)}</span>` : ''}</div>`,
      chips: `<div class="imChips">${totals(m)}</div><div class="imChips">${r && r.ok ? `${r.killsH != null ? `<span class="chip rate">${img('g_swords', '')}≈ ${fmt(r.killsH)} kills/h</span>` : ''}<span class="chip rate">${img('g_xp', '')}≈ ${fmt(r.xpH)} XP/h</span><span class="chip rate">${COIN}≈ ${fmt(r.coinsH)} coins/h</span>` : `<span class="chip bad">${why(r)}</span>`}</div>`,
      change: 'list', changeLab: T.change }; }
  function fighterMed(who) { const F = IdleCombat.CFG.FIGHTER; if (who === 'her' || who == null) return `<span class="whoMed"><img src="${F.YOU}" alt="" draggable="false"></span>`;
    const q = typeof Beasts !== 'undefined' && Beasts.get ? Beasts.get(+who) : null; return q ? `<span class="whoMed">${creatureImg(q.id, '')}</span>` : `<span class="whoMed"><img src="${F.YOU}" alt="" draggable="false"></span>`; }
  function combatRow() { const F = IdleCombat.CFG.FIGHTER, X = F.TEXT, m = IdleCombat.main(), on = !!(m && (m.mode === 'combat' || !m.mode)), who = IdleCombat.fighter(), lab = IdleCombat.fighterName(), her = IdleCombat.fighterIsHer(), warn = her ? '' : `<div class="dl">${esc(X.warn)}</div>`;
    if (!on) return `<div class="imRow" data-task="combat"><span class="med">${img('g_swords_btn', '')}</span><div class="txt"><div class="nm">${esc(T.combat)}</div><div class="dl who">${fighterMed(who)}${esc(lab)}</div></div><button class="imB teal row" data-act="fpick">${esc(X.start)}</button></div>`;
    return `<div class="imRow on" data-task="combat"><span class="med">${img('g_swords_btn', '')}</span><div class="txt"><div class="nm">${esc(T.combat)}</div><div class="dl who">${fighterMed(who)}${esc(lab)}<span class="wk">${esc(X.working)}</span></div>${warn}</div></div>`
      + `<div class="imBtns"><button class="imB" data-act="fpick" style="flex:1.4">${esc(X.change)}</button><button class="imB ghost" data-act="stop" style="flex:1">${esc(X.stop)}</button></div>`; }
  function fighterPickHTML() { const F = IdleCombat.CFG.FIGHTER, X = F.TEXT, side = M.sel !== 'c', you = side ? '' : `<div class="imRow" data-who="her"><span class="med"><img src="${F.YOU}" alt="" draggable="false"></span><div class="txt"><div class="nm">${esc(X.you)}</div></div><button class="imB teal row" data-act="cgo" data-who="her">${esc(X.start)}</button></div>`;
    const L = (typeof Beasts !== 'undefined' ? Beasts.owned() : []).filter((q) => q.id !== 'mole' && q.id !== 'mole_pet').slice().sort((a, b) => Beasts.level(b) - Beasts.level(a) || a.uid - b.uid);
    const rows = L.map((q) => `<div class="imRow" data-who="${q.uid}"><span class="med">${creatureImg(q.id, '')}</span><div class="txt"><div class="nm">${esc(Beasts.name(q.id))}</div><div class="dl">${esc(X.warn)}</div></div><button class="imB teal row" data-act="cgo" data-who="${q.uid}">${esc(X.start)}</button></div>`).join('');
    return `<div class="imTR"><div class="imT">${esc(T.combat)}</div><button class="imB ghost sm" data-act="back">${esc(T.back)}</button></div><div class="imList" data-fighter-pick>${you}${rows}</div>`; }
  function taskRow(t) { if (t.mode === 'smithing' && SM()) return SM().row(); if (t.mode === 'combat') return combatRow(); const m = IdleCombat.main(), on = taskIsOn(t, m);
    if (!on) return `<div class="imRow" data-task="${t.id}"><span class="med${t.med ? ' ' + t.med : ''}">${t.ico()}</span><div class="txt"><div class="nm">${esc(t.name())}</div></div><button class="imB teal row" data-act="${t.act}">${T.start}</button></div>`;
    const x = taskRunBits(t, m);
    return `<div class="imRow on" data-task="${t.id}" data-running="1"><span class="med${t.med ? ' ' + t.med : ''}">${t.ico()}</span><div class="txt"><div class="nm">${esc(t.name())}<span class="wk">${T.working}</span></div></div></div>`
      + x.state + x.chips + `<div class="imBtns"><button class="imB" data-act="${x.change}" style="flex:1.4">${x.changeLab}</button><button class="imB ghost" data-act="stop" style="flex:1">${T.stop}</button></div>`; }
  function taskHTML() {
    if (M.view === 'list') return listHTML();
    if (M.view === 'fpick') return fighterPickHTML();
    if (M.view === 'mlist') return mineListHTML();
    if (M.view === 'flist' && FU()) return fishSpotsHTML();
    if (M.view === 'clist' && CK()) return CK().setupHTML();
    if (M.view === 'slist' && SM()) return SM().pickerHTML();
    return `<div class="imTR"><div class="imT">${T.idleTask}</div><button class="imB ghost sm" data-act="back">${T.back}</button></div>`
      + `<div class="imList" data-idle-tasks>` + idleTasks().map(taskRow).join('') + `</div>`; }
  function tethersHTML(id) { return `<div class="imTR"><div class="imT">${esc(panelHead(id, T.tethers))}</div><button class="imB ghost sm" data-act="back">${T.back}</button></div>` + (thRows(id) || `<div class="imEmpty"><span>${T.empty}</span></div>`); }
  function centreHomeHTML() { const m = IdleCombat.main(), last = IdleCombat.st().last, cd = !m ? centreDrill() : null;
    if (cd) return runningChip(m) + drillStatsHTML(cd, ''); // the drill on the main port: its stats + Pause / Change drill / Unlink, then Tethers and Idle Task
    return `<div class="imTR"><div class="imT">${esc(taskTitle(m))}</div></div>` + runningChip(m) + lastAwayHTML(m ? null : last) + homeBtns(); }
  function drillLine(d) { const ore = oreName(d.type), bit = d.tier ? cap(d.tier) + ' bit' : T.noBit; let rate = 0, oh = 0;
    try { if (typeof Explore !== 'undefined' && Explore.drillFlow) { const f = Explore.drillFlow(d); rate = (f && f.rate) || 0; oh = d.on ? (f.oreH || 0) : 0; } } catch (e) {}
    const k = d.off ? 'paused' : d.on ? 'running' : 'stalled'; return { ore, bit, rate, oh, k, st: d.off ? T.drill.paused : Explore.drillStatusText ? Explore.drillStatusText(d) : T.drill[k] }; }
  function drillSum() { const L = drills(), slots = typeof Skills !== 'undefined' ? Skills.slotsUnlocked() : 0, nxt = typeof Skills !== 'undefined' ? Skills.nextSlotLevel() : null, lv = typeof Skills !== 'undefined' ? Skills.level('mining') : 0;
    let tot = 0; for (const d of L) { try { if (d.on && typeof Explore !== 'undefined' && Explore.drillFlow) tot += Explore.drillFlow(d).oreH || 0; } catch (e) {} }
    return { used: L.length, slots, nxt, lv, nrun: L.filter((d) => d.on).length, tot, coal: Math.floor(vaultCoal()), nextTxt: nxt ? T.nextSlot.replace('{n}', nxt) : T.allSlots }; }
  function drillStatsHTML(cur, name) { const x = drillLine(cur), hr = x.k === 'running' ? x.oh : x.rate;
    return `<div class="imT">${oreImg(cur.type, 'g')}${name ? esc(name) + ' · ' : ''}${esc(cur.name || x.ore + ' drill')}</div>`
      + `<div class="imTiles" data-drill-stats data-drill-id="${esc(cur.id)}"><div class="tile" data-k="ore">${esc(x.ore)}</div><div class="tile" data-k="bit">${esc(x.bit)}</div><div class="tile flow" data-k="rate">${esc(T.oreHr.replace('{n}', fmtOreHr(hr)))}</div><div class="tile ${x.k}" data-k="stat">${esc(x.st)}</div></div>`
      + `<div class="imBtns"><button class="imB teal" data-act="toggle" data-id="${esc(cur.id)}" style="flex:1">${cur.off ? T.resume : T.pause}</button><button class="imB" data-act="relink" style="flex:1.3;padding:0 10px">${T.changeDrill}</button><button class="imB ghost" data-act="unlink" style="flex:1">${T.unlink}</button></div>`
      + homeBtns(); }
  function ladderHTML() { const G = GATE(); if (!G) return ''; const U = IDLE_SLOTS.UNLOCK_LV, nx = nextLocked(), L = lvl();
    return `<div class="imSub" style="margin-top:6px">${T.combatLv.replace('{n}', L)}</div><div class="imLadder">` + Object.keys(U).map((id) => { const o = G.open(id), cl = o ? 'open' : id === nx ? 'next' : '';
      return `<div class="rung ${cl}" data-rung="${id}"><i>${Q.SHORT[id]}</i>${o ? '<b>✓</b>' : img('g_lock', '')}${U[id] ? T.lv.replace('{n}', U[id]) : T.start}</div>`; }).join('') + `</div>`; }
  // ---- Beast Send / Recall on a ring-slot Idle Task view (Beasts.assignIdle). The centre slot has no helper row: idle combat is a You / Beast fighter pick. The Mole is a pick on the Idle smithing row, not this one.
  const BS = () => (typeof Beasts !== 'undefined' ? Beasts : null);
  const roleOf = (id) => { const d = BS() && BS().info(id); return d ? (typeof BEAST_BOOK !== 'undefined' && BEAST_BOOK.TEXT.roles[d.role]) || d.role : ''; };
  const MSM = () => (typeof MoleSmith !== 'undefined' && typeof PetView !== 'undefined' ? MoleSmith : null);
  function beastRow(id) { if (id === 'c') return ''; const b = BS(); if (!b) return ''; const uid = b.st().idle[id], q = uid != null ? b.get(uid) : null;
    if (q) return `<div class="imRow imBeast" data-beast-row="${esc(id)}" data-uid="${q.uid}"><span class="med">${creatureImg(q.id, '')}</span><div class="txt"><div class="nm">${esc(b.name(q.id))}</div><div class="dl">${T.lv.replace('{n}', b.level(q))} · ${esc(roleOf(q.id))}${IdleCombat.main() ? `<span class="wk">${T.working}</span>` : ''}</div></div><button class="imB ghost row" data-act="brecall">${T.recall}</button></div>`;
    return `<div class="imRow imBeast none" data-beast-row="${esc(id)}"><span class="med">🐾</span><div class="txt"><div class="nm">${T.noBeast}</div></div><button class="imB teal row" data-act="bsend"${b.owned().length ? '' : ' disabled'}>${T.send}</button></div>`; }
  function beastPickHTML(id) { if (id === 'c') return taskHTML(); const b = BS(), L = b ? b.owned().filter((q) => b.st().idle[id] !== q.uid).sort((x, y) => b.level(y) - b.level(x) || x.uid - y.uid) : [];
    const where = (q) => { const w = b.where(q.uid); return !w ? '' : w.mode === 'active' ? ` · Slot ${w.slot + 1}` : ` · ${esc(slotName(w.slot))}`; };
    return `<div class="imTR"><div class="imT">${esc(panelHead(id, T.sendTitle.replace('{s} · ', '').replace('{s}', '').trim()))}</div><button class="imB ghost sm" data-act="back">${T.back}</button></div>` + (L.length ? `<div class="imList" data-beast-pick="${esc(id)}">` + L.map((q) => `<div class="imRow" data-uid="${q.uid}"><span class="med">${creatureImg(q.id, '')}</span><div class="txt"><div class="nm">${esc(b.name(q.id))}</div><div class="dl">${T.lv.replace('{n}', b.level(q))} · ${esc(roleOf(q.id))}${where(q)}</div></div><button class="imB teal row" data-act="bgo" data-uid="${q.uid}">${T.send}</button></div>`).join('') + `</div>` : `<div class="imEmpty"><span>${T.noBeasts}</span></div>`); }
  const slotTxt = () => (typeof IdleCombat !== 'undefined' && IdleCombat.CFG.SLOT) ? IdleCombat.CFG.SLOT.TEXT : { working: T.working, combat: T.combat, smithing: T.mine };
  const moleOwned = () => { try { if (typeof Equip !== 'undefined' && Equip.ownedCompanions && Equip.ownedCompanions().some((d) => d.id === 'mole')) return true; } catch (e) {} try { if (typeof Beasts !== 'undefined' && Beasts.owned && Beasts.owned().some((q) => q.id === 'mole' || q.id === 'mole_pet')) return true; } catch (e) {} return false; };
  const moleOn = (id) => !!(typeof MoleSmith !== 'undefined' && MoleSmith.on && MoleSmith.on() && MoleSmith.slotOf && MoleSmith.slotOf() === id);
  function drillRows(id, cur) { const L = LC(), D = drills(), slotOf = (did) => L ? L.slots().find((q) => q.task === LUMEN_CIRCLE_CFG.LINK.PREFIX + did) : null;
    if (!D.length) return `<div class="imEmpty"><span>${T.noDrills}</span></div>`;
    return D.map((d) => { const x = drillLine(d), o = slotOf(d.id), on = cur && cur.id === d.id;
      return `<div class="imRow"><span class="med ore">${oreImg(d.type, '')}</span><div class="txt"><div class="nm">${esc(d.name || x.ore + ' drill')}</div><div class="dl">${esc(x.bit)} · ${esc(x.st)} · ${fmtOreH(x.rate)} ore/h${o ? ' · in ' + esc(slotName(o.id)) : ''}</div></div>${on ? '' : `<button class="imB row${o ? '' : ' teal'}" data-act="link" data-id="${esc(d.id)}">${o ? T.move : T.link}</button>`}</div>`; }).join(''); }
  function sideOfferHTML(id) { const L = LC(), cur = L ? drillById(L.linkOf(id)) : null, X = IdleCombat.CFG.FIGHTER.TEXT, Sx = slotTxt(), name = slotName(id);
    const combat = `<div class="imRow" data-task="combat"><span class="med">${img('g_swords_btn', '')}</span><div class="txt"><div class="nm">${esc(Sx.combat)}</div></div><button class="imB teal row" data-act="fpick">${esc(X.start)}</button></div>`;
    const smith = (moleOwned() && SM()) ? `<div class="imRow" data-task="smithing"><span class="med smith">${SM().glyph('')}</span><div class="txt"><div class="nm">${esc(Sx.smithing)}</div></div><button class="imB teal row" data-act="sside">${esc(X.start)}</button></div>` : '';
    return `<div class="imTR"><div class="imT">${esc(panelHead(id, T.empty))}</div></div><div class="imList" data-side-offer="${esc(id)}">` + drillRows(id, cur) + combat + smith + `</div>` + homeBtns(); }
  function sideCombatHTML(id) { const j = IdleCombat.slotJob(id), X = IdleCombat.CFG.FIGHTER.TEXT, name = slotName(id); if (!j) return sideOfferHTML(id);
    const lab = j.fighterName || IdleCombat.fighterName(j.fighter), warn = `<div class="dl">${esc(X.warn)}</div>`, wk = j.kind ? `<span class="wk">${esc(X.working)}</span>` : '';
    const btns = j.kind ? `<div class="imBtns"><button class="imB" data-act="fpick" style="flex:1.4">${esc(X.change)}</button><button class="imB ghost" data-act="sstop" style="flex:1">${esc(X.stop)}</button></div>`
      : `<div class="imBtns"><button class="imB teal" data-act="list" style="flex:1.4">${esc(X.start)}</button><button class="imB ghost" data-act="sstop" style="flex:1">${esc(X.stop)}</button></div>`;
    return `<div class="imTR"><div class="imT">${esc(panelHead(id, X.working))}</div></div>`
      + `<div class="imRow on" data-task="combat" data-slot-job="${esc(id)}"><span class="med">${img('g_swords_btn', '')}</span><div class="txt"><div class="nm">${esc(slotTxt().combat)}</div><div class="dl who">${fighterMed(j.fighter)}${esc(lab)}${wk}</div>${warn}</div></div>` + btns + homeBtns(); }
  function slotHTML(id) { const L = LC(); if (!L) return ''; const s = L.slot(id), name = slotName(id), G = GATE(); if (!s) return '';
    if (G && !G.open(id)) return `<div class="imT">${esc(name)}</div><div class="imLock">${img('g_lock', '')}${esc(G.label(id))}</div>${ladderHTML()}`;
    const job = (typeof IdleCombat !== 'undefined' && IdleCombat.slotJob) ? IdleCombat.slotJob(id) : null;
    if (job && M.view !== 'link') return sideCombatHTML(id);
    if (moleOn(id) && M.view !== 'link') return `<div class="imTR"><div class="imT">${esc(panelHead(id, slotTxt().smithing))}</div></div>` + (SM() ? SM().row() : '') + homeBtns();
    const cur = drillById(L.linkOf(id));
    if (cur && M.view !== 'link') return drillStatsHTML(cur, name);
    return sideOfferHTML(id); }
  function panelHTML() {
    if (M.view === 'thr' && TUI()) return TUI().picker(M.sel, M.tsock, M.tcat, panelHead(M.sel, ''), M.titem);
    if (M.view === 'beast') return beastPickHTML(M.sel);
    if (M.view === 'teth') return tethersHTML(M.sel);
    if (M.view === 'cset') { const m = IdleCombat.main(); if (!m || (m.mode && m.mode !== 'combat') || typeof IdleCombatSettings === 'undefined') return taskHTML(); return IdleCombatSettings.sheetHTML(); }
    if (M.sel !== 'c' && (M.view === 'fpick' || M.view === 'list')) return M.view === 'fpick' ? fighterPickHTML() : listHTML();
    if (M.sel !== 'c' && M.view === 'task') return slotHTML(M.sel);
    if (M.view === 'task' || M.view === 'list' || M.view === 'fpick' || M.view === 'mlist' || M.view === 'flist' || M.view === 'clist' || M.view === 'slist') return taskHTML();
    return M.sel === 'c' && M.view !== 'link' ? centreHomeHTML() : slotHTML(M.sel); }
  function render() { const d = el(); if (!M.on) return; if (GATE()) GATE().sync();
    const card = (M.view === 'thr' && M.titem && typeof ThreadItemCard !== 'undefined' && typeof ThreadKit !== 'undefined' && ThreadKit.item(M.titem)) ? `<i class="imItemCatch" data-act="tdismiss"></i>` + ThreadItemCard.html(ThreadKit.item(M.titem), ThreadKit.owned(M.titem)) : '';
    const html = `<div class="imStage"><div class="imSheet"><div class="imLeather"><div class="imHead">${img('g_title', 'g')}<h2>${T.title}</h2><button class="imX" data-act="close" aria-label="${T.close}"></button></div>${circleHTML()}`
      + `<div class="imCard imPanel" data-slot-panel="${M.sel}" data-view="${M.view || 'home'}"${M.view === 'thr' ? ' data-thread-picker="' + M.tsock + '"' : ''}><div class="imScroll">${panelHTML()}</div></div>`
      + `<div class="imFoot"><button class="imB" data-act="close">${T.close}</button></div>${card}</div></div></div>`;
    if (html === M.sig) return;
    const sc = d.querySelector('.imScroll'), y = sc ? sc.scrollTop : 0; /* (Dominic 4 Dec) a running drill rewrites the panel every tick; keep where you scrolled */
    d.innerHTML = html; M.sig = html; const sc2 = d.querySelector('.imScroll'); if (sc2) sc2.scrollTop = y;
    if (M.titem && sc2) { const row = sc2.querySelector('.imRow.sel'); if (row) row.scrollIntoView({ block: 'start', inline: 'nearest' }); } }
  function backView() { if (M.view === 'list') return view('fpick'); if (M.view === 'fpick') return M.sel === 'c' ? view('task') : view(''); if (M.view === 'mlist' || M.view === 'flist' || M.view === 'clist' || M.view === 'slist' || M.view === 'beast' || M.view === 'cset') return view('task'); if (M.view === 'thr') return view('teth'); return view(''); }
  function onClick(e) { if (e.target === M.el || e.target.classList.contains('imStage')) return close(); const sl = e.target.closest('[data-slot]'); if (sl && sl.classList.contains('imSlot')) return select(sl.dataset.slot);
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const a = b.dataset.act, L = LC();
    if (a === 'close') return close();
    if (a === 'tethers') return view('teth'); if (a === 'task') return view('task');
    if (a === 'cset') return view('cset');
    if (a === 'waitHp' || a === 'hpTo') { if (typeof IdleCombatSettings !== 'undefined' && IdleCombatSettings.onAct(a, b)) { M.sig = ''; return render(); } return; }
    if (a === 'fpick') return view('fpick');
    if (a === 'cgo') { const w = b.dataset.who === 'her' ? 'her' : +b.dataset.who; if (M.sel !== 'c') { if (w === 'her') return view(''); if (IdleCombat.setSlotFighter) IdleCombat.setSlotFighter(M.sel, w); const j = IdleCombat.slotJob && IdleCombat.slotJob(M.sel); return (j && j.kind) ? view('') : view('list'); }
      if (IdleCombat.setFighter) IdleCombat.setFighter(w); return (IdleCombat.main() && (IdleCombat.main().mode === 'combat' || !IdleCombat.main().mode)) ? view('task') : view('list'); }
    if (a === 'sside') { if (typeof MoleSmith !== 'undefined') MoleSmith.send({ slot: M.sel }); return view(''); }
    if (a === 'sstop') { if (IdleCombat.stopSlot) IdleCombat.stopSlot(M.sel); return view(''); }
    if (a === 'list') return view('list'); if (a === 'mlist') return view('mlist'); if (a === 'flist') return view('flist');
    if (CK() && (a === 'clist' || a === 'cpick' || a === 'cgo')) { const r = CK().onAct(a, b); if (r === 'view') return view('clist'); if (r === 'close') return close(); if (r) { M.sig = ''; render(); } return; }
    if (SM() && (a === 'slist' || a === 'sgo' || a === 'sback' || a === 'sview' || a === 'sstop')) { const r = SM().onAct(a, b); if (r === 'view') return view('slist'); if (r === 'task') return view('task'); if (r === 'close') return close(); if (r) { M.sig = ''; render(); } return; }
    if (a === 'fgo') { if (FU() && Fishing.startIdle(b.dataset.kind).ok) close(); else { M.sig = ''; render(); } return; }
    if (a === 'flure') { if (typeof FishingUI !== 'undefined') FishingUI.picker(); return; } if (a === 'back') return backView();
    // (thread_equip_v1) Equip / Swap -> the in-panel picker; a pick equips into that socket; Remove puts it back in the bag
    if (a === 'tequip') { M.tsock = +b.dataset.i || 0; M.tcat = 'all'; M.titem = ''; return view('thr'); } if (a === 'tback') return view('teth');
    if (a === 'tchip') { M.tcat = b.dataset.cat || 'all'; M.sig = ''; return render(); }
    if (a === 'tdetail') { M.titem = b.dataset.id || ''; M.sig = ''; return render(); }
    if (a === 'tdismiss') { M.titem = ''; M.sig = ''; return render(); }
    if (a === 'tpick' && typeof ThreadKit !== 'undefined') { ThreadKit.equip(M.sel, M.tsock, b.dataset.id); return view('teth'); }
    if (a === 'tremove' && typeof ThreadKit !== 'undefined') { ThreadKit.unequip(M.sel, M.tsock); return view('teth'); }
    if (a === 'bview') { if (MSM() && MSM().view()) close(); return; } if (a === 'bsend') { if (M.sel === 'c') return view('task'); return view('beast'); } if (a === 'brecall') { if (M.sel === 'c') { M.sig = ''; return render(); } if (MSM() && MSM().slotOf() === M.sel) MSM().recall(); else if (BS()) BS().unassignIdle(M.sel); M.sig = ''; return render(); } if (a === 'bgo') { if (M.sel === 'c') return view('task'); if (b.dataset.uid === 'mole') { if (MSM()) { const r = MSM().send({ slot: M.sel }); if (!r.ok) return render(); if (BS()) BS().unassignIdle(M.sel); } return view('task'); } if (MSM() && MSM().slotOf() === M.sel) MSM().recall(); if (BS()) BS().assignIdle(+b.dataset.uid, M.sel); return view('task'); }
    if (a === 'mgo') { if (typeof IdleMine !== 'undefined' && IdleMine.start(b.dataset.kind)) close(); else render(); return; }
    if (a === 'go') { if (M.sel !== 'c') { if (IdleCombat.startSlot(M.sel, b.dataset.kind)) view(''); else render(); return; } if (IdleCombat.start(b.dataset.kind)) close(); else render(); return; }
    if (a === 'stop') { if (M.sel !== 'c' && IdleCombat.slotJob && IdleCombat.slotJob(M.sel)) { IdleCombat.stopSlot(M.sel); return view(''); } IdleCombat.stop(); M.sig = ''; return view('task'); }
    if (a === 'relink') return view('link'); if (a === 'unlink' && L) { L.unlink(M.sel); return view(''); }
    if (a === 'link' && L) { L.link(M.sel, b.dataset.id); return view(''); }
    if (a === 'toggle') { const dr = drillById(b.dataset.id); if (dr) { dr.off = !dr.off; if (dr.off) dr.on = false; if (typeof save === 'function') save(); } M.sig = ''; render(); refreshHud(); } }
  // ---- the 'While you were away' card (shown once the play screen is up, so never over a loading screen) ----
  // the away card's extra chips: beast XP / captures, plus whatever an IdleCombat.onBatch listener returned as { chips: [...] } (Thread + Braid drops)
  const extras = (L) => { const c = [], b = L.beasts; if (b && b.xp && b.xp.length) c.push(`🐾 +${fmt(b.xp.reduce((a, q) => a + (q.gained || 0), 0))} beast XP`); if (b && b.captured && b.captured.length) c.push(`🐾 ${b.captured.length} captured`);
    for (const k in (L.ext || {})) for (const t of ((L.ext[k] && L.ext[k].chips) || [])) c.push(t); return c.length ? `<div class="imChips">${c.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div>` : ''; };
  // fishing's away card (Art's idle_fishing sheet): site + time, casts + Fishing XP, fish by rarity (reveal colours), new species, levels gained. No swords, coins or kills
  function fishAwayHTML(L) { const F = FT(), x = L.ext || {}, R = x.fish || { common: 0, rare: 0, super: 0 }, fresh = x.fresh || [];
    return `<h3>${gFish('')}${IDLE_CFG.TEXT.away}</h3><div class="imChips"><span class="chip">${esc(L.name)}</span><span class="chip">${dur(L.ms)}</span>${L.cappedFrom > L.ms ? `<span class="chip">${T.max}</span>` : ''}</div>`
      + (L.reason ? `<div class="imChips"><span class="chip bad">${esc(fishWhy({ why: L.reason }))}</span></div>` : '')
      + ((x.casts || 0) > 0 ? `<div class="imChips"><span class="chip">${gFish('')}${F.casts.replace('{n}', fmt(x.casts))}</span><span class="chip">${img('g_xp', '')}${F.xpGain.replace('{n}', fmt(L.xp))}</span></div>`
        + `<div class="imChips"><span class="chip rar c"><i></i>${F.rar.common.replace('{n}', fmt(R.common))}</span><span class="chip rar r"><i></i>${F.rar.rare.replace('{n}', fmt(R.rare))}</span><span class="chip rar s"><i></i>${F.rar.super.replace('{n}', fmt(R.super))}</span></div>` : '')
      + (fresh.length || x.L1 > x.L0 ? `<div class="imChips">${fresh.map((sp) => `<span class="chip new">${fishImg(sp, 'sp')}${esc(F.fresh.replace('{f}', typeof FishFood !== 'undefined' && FishFood.SP[sp] ? FishFood.SP[sp].name : sp))}</span>`).join('')}${x.L1 > x.L0 ? `<span class="chip lvup">${F.lvUp.replace('{a}', x.L0).replace('{b}', x.L1)}</span>` : ''}</div>` : '')
      + `<div class="imOk"><button class="imB">${T.ok}</button></div>`; }
  function away(L) { const fishing = !!(L && L.mode === 'fishing' && FU()); if (!L || L.mode === 'smithing' || !(L.kills > 0 || L.ore > 0 || L.reason || (fishing && L.ext && L.ext.casts > 0) || (L.mode === 'cooking' && L.ext && L.ext.cooked > 0))) return; const show = () => { if (bootOn() || !(typeof Explore !== 'undefined' && Explore.playHudOk && Explore.playHudOk())) return setTimeout(show, 500); css(); let c = document.getElementById('idleAway'); if (!c) { c = document.createElement('div'); c.id = 'idleAway'; document.body.appendChild(c); c.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('button')) c.remove(); }); }
      if (fishing) { c.innerHTML = fishAwayHTML(L); return; }
      if (L.mode === 'cooking' && CK()) { c.innerHTML = CK().awayHTML(L, { title: IDLE_CFG.TEXT.away, dur, max: T.max, ok: T.ok, img: img('g_xp', '') }); return; }
      const mn = L.mode === 'mining'; c.innerHTML = `<h3>${mn ? oreImg(L.kind, '') : img('g_swords', '')}${IDLE_CFG.TEXT.away}</h3><div class="imChips"><span class="chip">${esc(L.name)}</span><span class="chip">${dur(L.ms)}</span>${L.cappedFrom > L.ms ? `<span class="chip">${T.max}</span>` : ''}</div>`
        + (mn ? `${L.ore > 0 ? `<div class="imChips">${mineTotals(L)}</div>` : ''}${L.reason ? `<div class="imChips"><span class="chip bad">${why({ why: L.reason })}</span></div>` : ''}${L.lost > 0 ? `<div class="imChips"><span class="chip bad">${T.oreLost.replace('{n}', fmt(L.lost))}</span></div>` : ''}`
          : L.reason ? `<div class="imChips"><span class="chip bad">${L.reason === 'nosword' ? T.noSword : T.strong}</span></div>` : `<div class="imChips">${totals(L)}</div>${extras(L)}${L.lost > 0 ? `<div class="imChips"><span class="chip bad">${T.lost.replace('{n}', fmt(L.lost))}</span></div>` : ''}`)
        + `<div class="imOk"><button class="imB">${T.ok}</button></div>`; }; show(); }
  window.addEventListener('hd:idleaway', (e) => away(e.detail));
  window.addEventListener('hd:lumencircle', () => refreshHud());
  setInterval(() => { if (M.hud && M.hud.classList.contains('on')) refreshHud(); }, Q.HUD_POLL_MS); // the number follows drills starting / stalling / pausing: re-read live (the DOM only changes when the number does)
  window.addEventListener('hd:idle', () => { refreshHud(); if (M.on) { M.sig = ''; render(); } });
  window.addEventListener('hd:threads', () => { if (M.on) { M.sig = ''; render(); } });
  window.addEventListener('hd:molesmith', () => { if (M.on) { M.sig = ''; render(); } }); window.addEventListener('hd:beast', (e) => { if (M.on && e.detail && e.detail.why !== 'seen') { M.sig = ''; render(); } });
  window.addEventListener('hd:combat', () => { if (M.on) { M.sig = ''; render(); } });
  return { hud, open, close, select, view, render, get st() { return M; } };
})();

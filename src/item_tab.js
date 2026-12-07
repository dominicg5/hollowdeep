/* ---------- ITEM TAB v2 (Art, Dec 2026; Dominic approved): the card that opens when an item is tapped in the Backpack or the Ledge Vault. Data + CSS only; the markup is in craft.js (infoHead, menuHTML0, drillMenuHTML, delHTML).
   Basics only: art medallion + count, name, kind chip (metal dot), one flavour line, the one or two stats that matter, the actions that exist. No "carried in backpack", no how-to text. Set-up actions use the wrench-and-bit icon (setup_opt2). Cancel is a plain brass pill with the word Cancel, never an X. ---------- */
const ITEM_TAB = (() => {
  const FLAVOUR = {
    'ore:copper': 'Warm and soft, the first metal the Colossus gave up.',
    'ore:tin': 'Pale and plentiful. Bronze\u2019s quiet partner.',
    'ore:iron': 'Rust-red and honest. Every good tool starts here.',
    'ore:coal': 'A fuel source that drives all of the Colossus.',
    'ore:gold': 'Heavy, bright, and never in a hurry to be found.',
    'ore:mithril': 'Cold blue veins that hum when you hold them.',
    'ore:runite': 'Violet stone that remembers every strike.',
    'ore:lumenite': 'Teal light caught in rock. It glows without a flame.',
    'ore:onyx': 'Black glass with a furnace still burning inside.',
    'ingot:bronze': 'Copper and tin, wed in the furnace.',
    'ingot:iron': 'Dull, dependable, and ready for the anvil.',
    'ingot:steel': 'Iron tempered with coal. Sharper and harder.',
    'ingot:gold': 'A brick of sunlight that never tarnishes.',
    'ingot:mithril': 'Light as a held breath, hard as a mountain.',
    'ingot:rune': 'Violet metal still etched with old marks.',
    'ingot:lumen': 'Teal-bright and warm to the touch.',
    'ingot:onyx': 'Smelted from black fire. Handle with respect.',
    'bit:bronze': 'The first bite into the deep. Humble and willing.',
    'bit:iron': 'A sturdy tooth for stubborn stone.',
    'bit:steel': 'Chews through rock that turns iron aside.',
    'bit:gold': 'Shines in the dark, and bores through it too.',
    'bit:mithril': 'Slips through stone like cold water.',
    'bit:rune': 'Runes hum as it turns. The rock listens.',
    'bit:lumen': 'Cuts a teal trail through the dark.',
    'bit:onyx': 'It drinks the dark and spits out ore.',
    'tool:tpick_bronze': 'A trusty first pick, worn smooth by honest work.',
    'tool:tpick_iron': 'Swings true. Breaks ore, not promises.',
    'tool:tpick_steel': 'Keen edge, steady weight. Built for long shifts.',
    'tool:tpick_gold': 'Too fine for mud, too stubborn to quit.',
    'tool:tpick_mithril': 'Light in the hand, heavy in the vein.',
    'tool:tpick_rune': 'Every swing rings like a struck bell.',
    'tool:tpick_lumen': 'It lights the vein it is about to break.',
    'tool:tpick_onyx': 'Forged in ember and shadow. Veins part for it.',
    'tool:sword_bronze': 'Plain, bright, and quick to learn.',
    'tool:sword_iron': 'A steady blade for steady hands.',
    'tool:sword_steel': 'Keen enough to part the shadows.',
    'tool:sword_gold': 'Gleams in the dark like a promise.',
    'tool:sword_mithril': 'Thin as moonlight and twice as quick.',
    'tool:sword_rune': 'A violet edge that hums before a fight.',
    'tool:sword_lumen': 'Teal flame along the edge. It stays lit.',
    'tool:sword_onyx': 'Black glass edge, ember heart.',
    'tool:rod_twig': 'A bent twig, a line, and good faith.',
    'tool:rod_bronze': 'Warm brass guides and a patient spine.',
    'tool:rod_iron': 'Stiff and strong for a heavy bite.',
    'tool:rod_steel': 'Whips true and never loses its line.',
    'tool:rod_gold': 'The kind of rod that makes fish nervous.',
    'tool:rod_mithril': 'Feather-light with a cold, silver flex.',
    'tool:rod_rune': 'Hums softly when something bites.',
    'tool:rod_lumen': 'Casts a faint teal glow over still water.',
    'tool:rod_onyx': 'Dark as the deep water it fishes.',
    'fish:stringer': 'Keep your catch fresh, and keep count.',
    'tool:reel': 'Smooth turns, steady line, patient hands.',
    'coin:gold': 'Every coin rang at least once on the way here.',
    'gear:winch_iron': 'Always on your hip, ready to pull you home.',
    'tool:climb_iron': 'Bite the rock and hold. Everyone carries a pair.',
    'tool:tlink_bronze': 'A thin braid between you and the long fall.',
    'food:1': 'Crisp, salty, and gone in three bites.',
    'food:5': 'Charred on a stick, eaten while it is hot.',
    'food:10': 'A plain slab, plainly delicious.',
    'food:15': 'Golden edges and a little smoke.',
    'food:20': 'Glows faintly teal. Warms you to the toes.',
    'food:25': 'Sizzles bright. The whole camp turns to look.',
    'food:30': 'Slow-cooked until it shines like brass.',
    'food:35': 'A meal worth the whole trip back.',
  };
  const FLAVOUR_KIND = { food: 'Hearty, hot, and worth the wait.', ore: 'Rough stone with something good inside.', ingot: 'Smelted metal, ready for the anvil.', bit: 'A tooth for the deep.', tool: 'A good tool for honest work.', gear: 'Always close at hand.', coin: 'Small, round, and well travelled.' };
  const KIND = { ore: 'Ore', ingot: 'Ingot', bit: 'Drill bit', food: 'Meal', coin: 'Coin', gear: 'Gear', drill: 'Drill' };
  const PILL = { common: 'assets/ui/fish_card/pill_common@2x.png', rare: 'assets/ui/fish_card/pill_rare@2x.png', super: 'assets/ui/fish_card/pill_super@2x.png' };
  const RING = { common: '#8a6e48', rare: '#2882aa', super: '#c49428' };
  const IC = { speed: 'assets/ui/icons/set_speed.webp', burn: 'assets/ui/icons/set_fuel_full.webp', heal: 'assets/ui/icons/btn_heal_idle.webp', bond: 'assets/ui/idle/g_xp.webp', lock: 'assets/ui/icons/btn_locked_idle.webp', equip: 'assets/ui/icons/btn_equip_idle.webp', drop: 'assets/ui/icons/btn_drop_idle.webp', drill: 'assets/ui/icons/setup_opt2.webp', setup: ['assets/ui/icons/setup_opt2.webp'], toBag: 'assets/ui/icons/btn_backpack_idle.webp', toVault: 'assets/ui/icons/btn_vault_idle.webp', fish: 'assets/ui/idle/g_fish.webp' };
  const Q = ':is(#bagSheet,#modal) .cxmenu.itc';
  const CSS = `
${Q}{position:relative;display:flex;flex-direction:column;gap:0;padding:10px 13px 10px;border-radius:14px;background:radial-gradient(120% 90% at 50% 0,#fdf6e3 0,#f4e5c2 55%,#e8d3a4 100%);color:#33200f;
 box-shadow:0 0 0 2px #c79848,0 0 0 3.5px #4e2d12,0 10px 22px rgba(0,0,0,.55),inset 0 0 0 1px rgba(255,250,232,.85),inset 0 0 22px rgba(150,98,42,.28);outline:0;overflow:hidden}
${Q}::before{content:'';position:absolute;inset:0;pointer-events:none;border-radius:inherit;background:radial-gradient(circle at 9px 9px,#f6d98c 0 2px,#7a4f1c 2.6px,transparent 3.4px),radial-gradient(circle at calc(100% - 9px) 9px,#f6d98c 0 2px,#7a4f1c 2.6px,transparent 3.4px),radial-gradient(circle at 9px calc(100% - 9px),#f6d98c 0 2px,#7a4f1c 2.6px,transparent 3.4px),radial-gradient(circle at calc(100% - 9px) calc(100% - 9px),#f6d98c 0 2px,#7a4f1c 2.6px,transparent 3.4px)}
${Q} .itH{display:grid;grid-template-columns:62px 1fr;gap:12px;align-items:center}
${Q} .itM{position:relative;width:62px;height:62px;border-radius:15px;background:radial-gradient(110% 95% at 50% 38%,#4a2d19,#22130a);box-shadow:inset 0 3px 6px rgba(0,0,0,.7),0 0 0 2px #b9853b,0 0 0 3.5px #4e2d12,0 1px 0 3.5px rgba(255,222,170,.3);overflow:visible}
${Q} .itM::before{content:'';position:absolute;inset:4px;border-radius:12px;background:radial-gradient(circle at 50% 46%,color-mix(in srgb,var(--tc) 55%,transparent),transparent 68%);opacity:.7}
${Q} .itM.r-common{box-shadow:inset 0 3px 6px rgba(0,0,0,.7),0 0 0 2px ${RING.common},0 0 0 3.5px #4e2d12}
${Q} .itM.r-rare{box-shadow:inset 0 3px 6px rgba(0,0,0,.7),0 0 0 2px #4fb7d8,0 0 0 3.5px #1c4c66,0 0 8px 2px rgba(79,183,216,.45)}
${Q} .itM.r-super{box-shadow:inset 0 3px 6px rgba(0,0,0,.7),0 0 0 2px #ffd36a,0 0 0 3.5px #6a4a00,0 0 9px 3px rgba(255,211,106,.55)}
${Q} .itM .cxsv,${Q} .itM .cxi{position:absolute;inset:auto;left:50%;top:46%;width:50px;height:50px;transform:translate(-50%,-50%);flex:none;aspect-ratio:1/1}
${Q} .itM .cxtb{position:absolute;top:-6px;left:-6px}
${Q} .itM .cxct{position:absolute;left:50%;right:auto;bottom:-8px;transform:translateX(-50%);padding:0 6px;border-radius:6px;background:linear-gradient(#fcf2da,#e6cfa0);color:#2a160a;font:700 11px/16px Georgia,serif;white-space:nowrap;box-shadow:0 0 0 1px #8a6234,0 1px 2px rgba(0,0,0,.5)}
${Q} .itN{min-width:0;display:flex;flex-direction:column;gap:6px}
${Q} .itN>b{font:700 19px/1.1 Georgia,"Iowan Old Style",serif;color:#2a160a;text-shadow:0 1px 0 rgba(255,246,222,.7);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${Q} .itC{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
${Q} .itk{display:inline-flex;align-items:center;gap:5px;height:20px;padding:0 9px 0 6px;border-radius:10px;background:linear-gradient(#fdf4de,#e6d1a4);box-shadow:0 0 0 1px #a98450,0 1px 1px rgba(0,0,0,.25);font:700 10.5px/1 Georgia,serif;letter-spacing:.06em;text-transform:uppercase;color:#4a2f16}
${Q} .itk i{width:9px;height:9px;border-radius:50%;box-shadow:0 0 0 1px rgba(40,20,8,.65),inset 0 1px 1px rgba(255,255,255,.5)}
${Q} .itk.lk{background:linear-gradient(#f6d2c4,#e2a898);color:#7a2410;box-shadow:0 0 0 1px #b4553a}
${Q} .itk .itl{width:16px;height:16px;margin:0 -2px 0 -3px}
${Q} .itp{height:20px;width:auto;display:block}
${Q} .itD{display:block;height:9px;margin:12px 6px 4px;background:linear-gradient(90deg,transparent,#a77a40 18%,#a77a40 46%,transparent 46%) left center/50% 1.5px no-repeat,linear-gradient(90deg,transparent 54%,#a77a40 54%,#a77a40 82%,transparent) right center/50% 1.5px no-repeat;position:relative}
${Q} .itD::after{content:'';position:absolute;left:50%;top:50%;width:8px;height:8px;margin:-4px 0 0 -4px;background:#b9853b;transform:rotate(45deg);box-shadow:0 0 0 1.5px #5e3c14}
${Q} .itF{margin:0;text-align:center;font:italic 12.5px/1.25 Georgia,"Iowan Old Style",serif;color:#5a3c20;overflow-wrap:anywhere}
${Q} .itT{display:flex;gap:7px;margin-top:8px}
${Q} .itS{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:6px;padding:4px 8px;min-height:36px;border-radius:11px;background:linear-gradient(rgba(120,74,30,.17),rgba(120,74,30,.10));box-shadow:inset 0 1px 3px rgba(80,44,12,.35),inset 0 0 0 1px rgba(120,74,30,.4);justify-content:center}
${Q} .itS img{width:26px;height:26px;flex:none;object-fit:contain}
${Q} .itS b{font:700 15px/1 Georgia,serif;color:#2a160a}
${Q} .itS small{font:700 8.5px/1.1 Georgia,serif;letter-spacing:.07em;text-transform:uppercase;color:#6a4a28;max-width:64px}
${Q} .itS.lk b,${Q} .itS.lk small{color:#9a3418}
${Q} .itS.col{flex-direction:column;gap:2px;justify-content:center}${Q} .itS.col small{max-width:none}
${Q} .cxnear{margin-top:7px;border-radius:11px;padding:5px 10px;min-height:0;gap:6px}
${Q} .cxacts{display:flex;gap:8px;margin-top:9px;flex-wrap:wrap;align-items:stretch}
${Q} .cxacts .btn{min-height:42px;margin:0;box-sizing:border-box}
${Q} .cxacts .btn.itb{flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center;gap:7px;padding:3px 12px 3px 6px;border:0;border-radius:23px;font:700 15px/1 Georgia,serif;white-space:nowrap;background-image:none;cursor:pointer}
${Q} .cxacts .btn.itb img{width:32px;height:32px;flex:none}
${Q} .cxacts .btn.itb.pri{flex:1.6 1 0;color:#f6f0dc;text-shadow:0 1px 1px rgba(0,0,0,.55);background:radial-gradient(120% 110% at 50% 18%,#5fd6c8,#1f918a 52%,#0e5552);box-shadow:0 0 0 2px #edc374,0 0 0 3.5px #7a4f1c,0 4px 8px rgba(0,0,0,.4),inset 0 2px 0 rgba(255,255,255,.4),inset 0 -3px 6px rgba(0,0,0,.3)}
${Q} .cxacts .btn.itb.sec{color:#3a2412;text-shadow:0 1px 0 rgba(255,255,255,.55);background:radial-gradient(120% 110% at 50% 22%,#fff7e2,#ecd7aa 62%,#d3b37a);box-shadow:0 0 0 2px #c79848,0 0 0 3.5px #5e3c14,0 3px 6px rgba(0,0,0,.3),inset 0 2px 0 rgba(255,255,255,.7),inset 0 -3px 5px rgba(120,76,28,.25)}
${Q} .cxacts:has(.drop) .btn.itb:not(.drop):not(.can):not(.eat){flex:1 1 100%}
${Q} .cxacts .btn.itb.eat{flex:1 1 0}
${Q} .cxacts .btn.itb.drop{flex:1 1 0}
${Q} .cxacts>.btn.ghost{flex:1 1 0;min-width:116px}
${Q} [data-cx=mclose],${Q} .btn.itb.can{background-image:none!important;padding-left:12px!important;padding-right:12px!important}
${Q} .cxacts .btn.itb.can{flex:1 1 0;min-width:0;gap:0}
${Q} .cxacts:has(.drop) .btn.itb:not(.drop):not(.can):not(.eat){flex:1 1 100%}
${Q} .itBr{flex:1 1 100%!important;height:0;margin:0;padding:0;overflow:hidden;border:0;min-height:0}
${Q}.cxdel .cxacts .btn.itb.can{flex:1 1 100%}
${Q}.cxdel .cxacts .btn.itb.drop{padding:3px 6px 3px 4px;font-size:14px;gap:4px}${Q}.cxdel .cxacts .btn.itb img{width:28px;height:28px}${Q}.cxdel .cxacts>.btn.ghost{flex:1 1 100%}
#modal .cxmenu.itc .cxacts .btn.itb[data-cx=equip]{flex:1 1 100%}
${Q} .cxnear .cxsv{width:28px;height:28px;flex:0 0 28px}${Q} .cxnear span{flex-direction:row;align-items:baseline;gap:8px;flex-wrap:wrap}${Q} .cxnear b{font:700 13px Georgia,serif}${Q} .cxnear small{font:12px Georgia,serif;opacity:.8}
#modal .cxmenu.itc{position:sticky;bottom:6px;z-index:5}
/* (backpack-fix) the map backpack's item card floats over the bottom of the sheet (src/head.html: #bagSheet .cxmenu absolute); the position:relative above
   out-ranks that, which put the card in the sheet's flex flow and squashed the slot grid. Put the overlay back for the sheet only; the modal card is unchanged. */
#bagSheet .cxmenu.itc{position:absolute;left:4px;right:4px;bottom:4px;z-index:4}
${Q} .cxacts .btn.itb:disabled{filter:saturate(.55) brightness(.94);opacity:.82}
${Q} .cxacts .btn.itb:active{transform:translateY(1px)}
${Q} .itQ{display:flex;align-items:center;gap:5px;margin-top:9px}
${Q} .itQl{display:flex;align-items:center;gap:5px;font:700 10px/1.1 Georgia,serif;letter-spacing:.04em;text-transform:uppercase;color:#5a3c20;margin-right:auto;white-space:nowrap}
${Q} .itQl img{width:28px;height:28px}
${Q} .itQ .btn{min-width:40px;min-height:38px;padding:0 9px;border:0;border-radius:20px;font:700 14px Georgia,serif;color:#3a2412;background:radial-gradient(120% 110% at 50% 22%,#fff7e2,#ecd7aa 62%,#d3b37a);box-shadow:0 0 0 2px #c79848,0 0 0 3.5px #5e3c14,inset 0 2px 0 rgba(255,255,255,.7),inset 0 -3px 5px rgba(120,76,28,.25);margin:0 2px}
${Q} .itQ .btn:disabled{opacity:.5}
${Q} .itQ .cxin{width:50px;height:36px;margin:0 2px;text-align:center;border-radius:10px;font:700 14px Georgia,serif;background:#fbf3df;color:#2a160a;border:0;box-shadow:inset 0 2px 3px rgba(80,44,12,.4),0 0 0 2px #c79848,0 0 0 3.5px #5e3c14}
${Q} .itAsk{margin:10px 0 0;text-align:center;font:700 14px Georgia,serif;color:#7a2410}
`;
  if (typeof document !== 'undefined' && !document.getElementById('itemTabCss')) { const e = document.createElement('style'); e.id = 'itemTabCss'; e.textContent = CSS; document.head.appendChild(e); }
  return { FLAVOUR, FLAVOUR_KIND, KIND, PILL, RING, IC, CSS };
})();

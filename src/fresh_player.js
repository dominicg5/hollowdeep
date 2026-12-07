/* ---------- (Dominic 4 Dec: 'based on your review I would clean those items up for a fresh player') the FRESH PLAYER's first minutes. Every number and every line of
   text is in FRESH_PLAYER; nothing here touches an existing save except the owner gating, which is a CSS class.
   FreshPlayer.seed(s)         the new-save kit, called from init() / resetSave() in src/ui.js and src/game.js (never from newState() or load()): a modest start of coins, the Ledge drill's bit and some coal, no tether
                               coil and no tether-meter total (the tether-ports branch shelves tether meters), Real time unless this is the owner's device
   FreshPlayer.welcomeHTML()   the Welcome modal, written for the game as it is now (the Colossus map, her Ledge, Mining, Smithing, Combat, Beasts, the Idle Menu, the Hollow)
   FreshPlayer.owner()         the owner device (IdleSlots.owner(): the SHA-256 code check in src/idle_combat.js, never the code itself); the <html> class hdOwner shows the
                               map's Dev view buttons, which a player never sees
   The first goal after Begin lives in src/first_goal.js. ---------- */
const FRESH_PLAYER = {
  KIT: {
    coins: 250,              // Gold coins in the backpack (the old start was 2500 + the city's crowns)
    coal: 200,               // coal in the Ledge Vault for the Ledge drill: a bronze bit burns 2 coal/h, so 100 h
    tetherCoilM: 0,          // metres of Bronze tether coil in the backpack (was 1500): none; src/craft.js only seeds one while S.tetherSeed is unset
    drillsTetherM: 0,        // S.drills.tetherM, the old whole-save tether total (never read by anything); none
  },
  TEST_MODE: { newSave: false, ownerKeepsOn: true },   // a new save runs in real time; the owner's device still gets the x60 clock
  OWNER_CLASS: 'hdOwner',
  WELCOME: {
    title: 'Welcome to Colossus Idle',
    intro: 'You are a miner on the rim of <b>the Hollow</b>, a chasm that goes down forever. Here is what you can do:',
    rows: [
      ['🗺️', 'Colossus', 'the big map around the Hollow. Run about, tap anything, find ore and creatures.'],
      ['⛏️', 'Ledge', 'your camp on the Silverseam cliff. Tap the vein to mine ore. <b>Mining</b> and <b>Smithing</b> level up as you work.'],
      ['⚔️', 'Combat', 'tap a creature to fight it. Kills give XP and coins, and some creatures can be tamed.'],
      ['📖', 'Beasts', 'every creature you meet is added to your Beast Book.'],
      ['💤', 'Idle Menu', 'set yourself fighting or mining and you keep going while you are away (up to 72 hours).'],
      ['🕳️', 'The Hollow', 'the chasm at the heart of the map. Lumen, a living light, glows far below.'],
    ],
    kit: 'You start with <b>{coins} coins</b>, a <b>bronze drill bit</b> and a little <b>coal</b> for the Ledge drill.',
    save: 'Your game saves in this browser. On iPhone, Share, then Add to Home Screen, keeps it safe.',
    testNote: 'TEST MODE is on (owner): 1 game hour = 1 real minute.',
    begin: 'Begin',
  },
};
const FreshPlayer = (() => {
  const F = FRESH_PLAYER, K = F.KIT;
  const owner = () => { try { return typeof IdleSlots !== 'undefined' && !!IdleSlots.owner(); } catch (e) { return false; } };
  // the new-save kit (called with the object newState() is about to return). A loaded save never comes here.
  function seed(s) {
    s.gold = K.coins;                                      // src/gold.js folds S.gold into the backpack's Gold coins once (Gold.migrate)
    if (!(K.tetherCoilM > 0)) s.tetherSeed = 1;            // src/craft.js adds the 1500 m starter coil only while this is unset
    s.drills = { left: 0, tetherM: K.drillsTetherM, list: [], nid: 1, bit: 'mithril' };   // the shape src/explore.js drillState() would have made, with this coal
    s.res = s.res || {}; s.res.coal = Math.max(s.res.coal || 0, K.coal);
    s.testMode = F.TEST_MODE.newSave || (F.TEST_MODE.ownerKeepsOn && owner());
    return s; }
  function welcomeHTML() { const W = F.WELCOME, t = typeof S !== 'undefined' && S && S.testMode;
    return `<h2>${W.title}</h2><p>${W.intro}</p><ul class="small">` + W.rows.map(([i, n, d]) => `<li>${i} <b>${n}</b>: ${d}</li>`).join('') + `</ul>`
      + `<p class="small">${W.kit.replace('{coins}', K.coins)}</p><p class="dim">${W.save}${t ? ' ' + W.testNote : ''}</p>`
      + `<button class="btn" style="width:100%" data-act="close">${W.begin}</button>`; }
  // owner gating: the map's Dev view buttons (and its camera keys) exist for the owner's device only. A saved Dev view on a non-owner device goes back to the Character view.
  function syncOwner(late) { const on = owner(); document.documentElement.classList.toggle(F.OWNER_CLASS, on);
    if (!on && typeof CityMap !== 'undefined' && CityMap.mapView) { try { const v = CityMap.mapView(); if (v && v.mode === 'dev') { if (late === true && CityMap.setView) CityMap.setView('char'); else v.mode = 'char'; } } catch (e) {} } return on; }
  function init() { syncOwner(); if (typeof IdleSlots !== 'undefined' && IdleSlots.ready) IdleSlots.ready.then(() => syncOwner(true), () => syncOwner(true)); }
  return { CFG: F, seed, welcomeHTML, owner, syncOwner, init };
})();

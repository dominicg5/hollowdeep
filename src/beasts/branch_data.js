/* ---------- TETHER BEASTS SKILL BRANCH, data (Dominic approved v1.1). Spec: /workspace/mia/design/tether_beasts/skill_branch_v1_1.md.
   Every number of the branch is in this table; the code is src/beasts/branch.js (BeastTree) and the menu is the "Tether Beasts" bunch in src/skilltree.js.
   20 nodes in four limbs (Hunt, Fang, Camp, Bond). Paid in Beast Knots only (never Combat skill points). Bond is dormant (visible, cannot be bought) until pets exist.
   Costs: flat Knots per rank. Sum check: 4,325 without Bond, 5,365 with Bond (COST_CHECK; the runtime check is BeastTree.check(), the test asserts it).
   Percent bonuses are RELATIVE to the species' base chance / stat (+4% of 0.8% = 0.832%, not +4 points), added into one pool, and capped (CAPS).
   req (all must hold): combat = Combat level, own = beasts owned, node = { id: rank }, limb = Knots spent on the OTHER nodes of the node's own limb,
   killed = species killed (Book), regulars = regular species captured, dormant = cannot be bought yet (the "Soon" limb).
   live: 'live' = acts on a running system now; 'stats' = applies to the beast's stats (book / Beasts.stats), beasts do not fight yet so no fight uses it;
   'none' = no system exists yet (shown "Not active yet"); 'dormant' = Bond. ---------- */
const BEAST_TREE = {
  LIMBS: [{ id: 'hunt', name: 'Hunt', sub: 'Capture' }, { id: 'fang', name: 'Fang', sub: 'Beast combat' }, { id: 'camp', name: 'Camp', sub: 'Idle and offline' }, { id: 'bond', name: 'Bond', sub: 'Soon' }],
  // guard rails (spec 3 + balance guards)
  CAPS: { stat: 0.4, packHunt: 0.05 },   // (the capture pool cap, +50% / +30%, is BEAST_CFG.POOL_CAP in src/beasts/data.js)
  STAKEOUT_RUN: 100,                    // kills in a row on one species before Stakeout counts
  COST_CHECK: { noBond: 4325, all: 5365, limbs: { hunt: 1235, fang: 2270, camp: 820, bond: 1040 } },
  // short names + short effect text (the menu rows use text; the tray shows Now / Next / Max from per + u)
  // per = value per rank in percent (or 0 for a plain switch), u = unit text, fx = the effect key the code reads
  NODES: [
    { id: 'tracker', limb: 'hunt', name: 'Tracker', max: 1, cost: 10, req: { own: 1 }, shape: 'bud', fx: 'tracker', live: 'none', per: 0, u: '', text: 'Home region + nearest marker', long: 'The book page shows the species\u2019 home region, and a \u201cnearest\u201d marker on the map. No number.' },
    { id: 'fresh_trail', limb: 'hunt', name: 'Fresh Trail', max: 5, cost: 15, req: { node: { tracker: 1 } }, fx: 'capNew', live: 'live', per: 4, u: '% capture', text: '+4% capture, new species / rank', long: '+4% capture chance on regulars you have never captured. Max +20%.' },
    { id: 'stakeout', limb: 'hunt', name: 'Stakeout', max: 5, cost: 30, req: { combat: 30, limb: 25 }, fx: 'capRun', live: 'live', per: 2, u: '% capture', text: '+2% capture after 100 in a row', long: '+2% capture chance on regulars while you stay on one species for 100 kills in a row. Resets when you switch. Max +10%.' },
    { id: 'crown_scent', limb: 'hunt', name: 'Crown Scent', max: 4, cost: 100, req: { killed: 'heartwood_kirin', limb: 100 }, fx: 'capBoss', live: 'live', per: 5, u: '% boss', text: '+5% boss capture / rank', long: '+5% capture chance on bosses, active and idle. Max +20%. Adds no pity and no guarantee.' },
    { id: 'grand_lure', limb: 'hunt', name: 'Grand Lure', max: 1, cost: 600, req: { regulars: 19, limb: 300 }, shape: 'core', fx: 'capAll', live: 'live', per: 5, u: '% capture', text: '+5% capture, all regulars', long: '+5% capture chance on all regulars.' },

    { id: 'hearty', limb: 'fang', name: 'Hearty', max: 8, cost: 15, req: { own: 1 }, fx: 'hp', live: 'stats', per: 2, u: '% HP', text: '+2% beast HP / rank', long: '+2% beast max HP. Max +16%.' },
    { id: 'claws', limb: 'fang', name: 'Claws', max: 8, cost: 20, req: { limb: 30 }, fx: 'str', live: 'stats', per: 2, u: '% Str', text: '+2% beast Strength / rank', long: '+2% beast Strength. Max +16%.' },
    { id: 'hide', limb: 'fang', name: 'Hide', max: 8, cost: 15, req: { limb: 30 }, fx: 'def', live: 'stats', per: 2, u: '% Def', text: '+2% beast Defense / rank', long: '+2% beast Defense. Max +16%.' },
    { id: 'aim', limb: 'fang', name: 'Aim', max: 8, cost: 15, req: { limb: 30 }, fx: 'acc', live: 'stats', per: 2, u: '% Acc', text: '+2% beast Accuracy / rank', long: '+2% beast Accuracy. Max +16%. Hit chance still stops at the 60% cap.' },
    { id: 'boss_bite', limb: 'fang', name: 'Boss Bite', max: 5, cost: 50, req: { killed: 'heartwood_kirin', limb: 60 }, fx: 'bossBite', live: 'none', per: 2, u: '% boss', text: '+2% beast boss damage / rank', long: '+2% beast damage against bosses. Max +10%.' },
    { id: 'pounce', limb: 'fang', name: 'Pounce', max: 3, cost: 100, req: { combat: 50, limb: 150 }, fx: 'pounce', live: 'none', per: 20, u: '% damage', text: 'First swing +20% damage / rank', long: 'A beast\u2019s first swing of each fight deals +20% damage. Max +60%.' },
    { id: 'pack', limb: 'fang', name: 'Pack', max: 2, cost: 200, req: { combat: 100, limb: 300 }, fx: 'pack', live: 'stats', per: 2, u: '% Str', text: '+2% Str per other awake beast', long: 'Each other awake equipped beast gives this beast +2% Strength per rank. With 2 others, rank 2 is +8%.' },
    { id: 'alpha', limb: 'fang', name: 'Alpha', max: 1, cost: 800, req: { combat: 100, node: { hearty: 4, claws: 4, hide: 4, aim: 4 }, limb: 600 }, shape: 'core', fx: 'alpha', live: 'stats', per: 8, u: '% stats', text: 'Slot 1 beast +8% all stats', long: 'The beast in slot 1 gets +8% to HP, Strength, Defense and Accuracy.' },

    { id: 'night_lure', limb: 'camp', name: 'Night Lure', max: 5, cost: 40, req: { combat: 20, own: 1 }, fx: 'capIdle', live: 'live', per: 3, u: '% idle', text: '+3% idle capture / rank', long: '+3% capture chance on regulars in idle and offline combat only. Max +15%.' },
    { id: 'pack_hunt', limb: 'camp', name: 'Pack Hunt', max: 5, cost: 60, req: { combat: 50, limb: 40 }, fx: 'packHunt', live: 'live', per: 1, u: '% kills', text: '+1% idle kills/h / rank', long: '+1% idle kills per hour while a beast is awake. Max +5%.' },
    { id: 'cover', limb: 'camp', name: 'Cover', max: 4, cost: 80, req: { combat: 30, limb: 40 }, fx: 'cover', live: 'none', per: -5, u: '% share', text: 'Her hit share \u22125% / rank', long: 'Beasts take a bigger share of incoming hits. Her share of the even split drops 5% per rank. Max \u221220%: with one beast she takes 40% instead of 50%.' },

    { id: 'sweet_tooth', limb: 'bond', name: 'Sweet Tooth', max: 3, cost: 60, req: { dormant: 'Bond' }, fx: 'sweet', live: 'dormant', per: 10, u: '% food', text: '+10% food from each fish', long: '+10% food points from each fish fed. Max +30%.' },
    { id: 'warm_heart', limb: 'bond', name: 'Warm Heart', max: 3, cost: 100, req: { dormant: 'Bond' }, fx: 'warm', live: 'dormant', per: 1, u: '% boost', text: 'Pet stat boost +1% / rank', long: 'A Tethered Pet\u2019s stat boost is +1% higher per rank.' },
    { id: 'busy_paws', limb: 'bond', name: 'Busy Paws', max: 3, cost: 120, req: { dormant: 'Bond' }, fx: 'busy', live: 'dormant', per: 1, u: ' Bond', text: '2nd Pet Task slot opens sooner', long: 'The second Pet Task slot opens at Bond 9, then 8, then 7.' },
    { id: 'full_belly', limb: 'bond', name: 'Full Belly', max: 4, cost: 50, req: { dormant: 'Fly Fishing' }, fx: 'belly', live: 'dormant', per: 5, u: '% heal', text: 'Fish heal +5% more / rank', long: 'Each fish heals +5% more. Max +20%. Still inside the 15% healing cap per fight.' }
  ]
};

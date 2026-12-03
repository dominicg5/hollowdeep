/* ---------- THREADS + BRAIDS (Dominic via Art, 3 Dec 2026: thread_equip_v1 approved; list from /workspace/mia/design/threads/thread_list_v3.md).
   Data only. Threads are the drop items (one stat each), Braids the boss-only three-attribute items; a Braid takes one socket, same as a Thread.
   PLACEHOLDER: Threads and Braids do not drop yet and their effects are NOT applied (no stat hooks). The names, categories and one-line effects are Art's v3
   list; the icons are crops of Art's concept sheet (assets/ui/threads/, Art is redoing the colours, the knot frame and a Beastcaller's Braid icon).
   (Dominic, verbatim) "I want the main tether slot to allow up to 3 equips which the 2nd unlocks at level 50 and the 3rd unlocks at 100" -> CENTRE_SOCKETS (Combat level). ---------- */
const THREADS_CFG = {
  V: 1,
  ICON: 'assets/ui/threads/{id}.webp',
  // sockets per Lumen Circle slot: every unlocked ring slot has 1; the centre (main tether) has up to 3, each opening at a Combat level
  CENTRE_SOCKETS: [0, 50, 100],   // Combat level that opens the 1st / 2nd / 3rd centre socket
  RING_SOCKETS: 1,
  // categories: Art's v3 hexes (item art, colour dots, the strand CORE = this exact hex); 'glow' = the lighter same-hue glow round a strand (Art's tether_strands_v1; lifted for umber and moss so they read on the dark scene)
  CATS: {
    combat: { name: 'Combat', chip: 'Combat', col: '#B4442A', glow: '#F07848', icon: 't_combat' },
    hunting: { name: 'Hunting', chip: 'Hunt', col: '#4F6B3C', glow: '#8CB458', icon: 't_hunting' },
    hand: { name: 'Hand mining', chip: 'Mine', col: '#C4A056', glow: '#F3D578', icon: 't_hand' },
    drills: { name: 'Drills', chip: 'Drills', col: '#6A4A32', glow: '#A87242', icon: 't_drills' },
    idle: { name: 'Idle', chip: 'Idle', col: '#2A9A8C', glow: '#5EE8D6', icon: 't_idle' },
    beast: { name: 'Beast', chip: 'Beast', col: '#7B4EA3', glow: '#C890F0', icon: 't_beast' },
  },
  CHIPS: ['all', 'combat', 'hunting', 'hand', 'drills', 'idle', 'beast'],
  // Threads: [id, category, name (short for "Thread of ..."), one-line effect]
  THREADS: [
    ['strength', 'combat', 'Strength', '+Strength'], ['accuracy', 'combat', 'Accuracy', '+Accuracy'], ['vigor', 'combat', 'Vigor', '+Max HP'], ['warding', 'combat', 'Warding', '+Defense'],
    ['recovery', 'combat', 'Recovery', 'Heal after each battle'], ['leeching', 'combat', 'Leeching', 'Heal from damage dealt'], ['mending', 'combat', 'Mending', 'Faster HP regen'],
    ['parry', 'combat', 'Parry', 'Chance to block a hit'], ['bulwark', 'combat', 'Bulwark', 'Bigger starting shield'],
    ['bounty', 'hunting', 'Bounty', '+Coins per kill'], ['insight', 'hunting', 'Insight', '+Combat XP per kill'], ['stride', 'hunting', 'Stride', 'Faster running'],
    ['pick', 'hand', 'the Pick', 'Faster pickaxe swings'], ['vein', 'hand', 'the Vein', '+Ore per swing'], ['study', 'hand', 'Study', '+Mining XP'],
    ['torque', 'drills', 'Torque', '+Ore/h, all drills'], ['kindling', 'drills', 'Kindling', '\u2212Coal use'], ['foreman', 'drills', 'the Foreman', '+Mining XP from drills'],
    ['tempering', 'drills', 'Tempering', 'Bits count one tier harder'], ['tin', 'drills', 'Tin', '+Ore/h, tin drills'], ['copper', 'drills', 'Copper', '+Ore/h, copper drills'],
    ['coal', 'drills', 'Coal', '+Ore/h, coal drills'], ['iron', 'drills', 'Iron', '+Ore/h, iron drills'], ['gold', 'drills', 'Gold', '+Ore/h, gold drills'],
    ['endurance', 'idle', 'Endurance', '+Offline cap'],
    ['call', 'beast', 'the Call', '+Capture chance (active)'], ['persistence', 'beast', 'Persistence', '+Pity progress'], ['surplus', 'beast', 'Surplus', '+Threads from releases'],
    ['kinship', 'beast', 'Kinship', 'Share beast stats'], ['stirring', 'beast', 'Stirring', 'Beasts recover faster'],
  ],
  // Braids (boss drops): [id, name, [three Thread ids], icon (PLACEHOLDER crop)]
  BRAIDS: [
    ['warlord', "Warlord's Braid", ['strength', 'accuracy', 'bounty'], 'b_3hunt'], ['ironbark', 'Ironbark Braid', ['vigor', 'warding', 'parry'], 'b_plait'],
    ['lifebloom', 'Lifebloom Braid', ['recovery', 'leeching', 'mending'], 'b_plait'], ['deepdriller', "Deep Driller's Braid", ['torque', 'kindling', 'foreman'], 'b_3drill'],
    ['prospector', "Prospector's Braid", ['pick', 'vein', 'study'], 'b_2strand'], ['beastcaller', "Beastcaller's Braid", ['call', 'persistence', 'kinship'], 'b_plait'],
  ],
  // the strands (Art's tether_strands_v1, Dominic: "looser, thicker, a slow breeze not a flutter"): a loose, slack strand from the slot's glowing port up to its levitating rune
  // circle (room), and into the lock-in halo above her (world). Core = the exact category hex, a wider same-hue additive glow round it. A Braid = 3 strands loosely twisted.
  STRAND: {
    SEG: 32,              // segments per strand
    W: 0.03,              // core half-width at the middle (m); the ends taper to END_W of that
    END_W: 0.55,
    GLOW_K: 3.4, GLOW_A: 0.85, // glow ribbon half-width as a multiple of the core's, and its strength (additive, glow hex)
    BRAID_W: 0.72,        // a Braid's strands are this much thinner
    // the sway: two slow bowing modes, each drifting round in a circle (a breeze, never a flutter); amplitudes are fractions of the strand's length
    PERIOD_S: 14,         // one full drift cycle (s); Art's GIF loops in ~4 s, this is that motion at about a quarter of the speed
    AMP1: 0.1, AMP2: 0.085, MODE2_RATE: 0.73,
    BEAD: 0.18, BEAD_SPEED: 0.05, BEAD_W: 0.12, // a faint slow brightening that drifts up the glow
    FADE_S: 0.6,          // fade in / out (s)
    TWIST: 0.04, TWIST_TURNS: 1.25, TWIST_SPIN: 0.12, TWIST_BREATH: 0.35, // a Braid: strand spacing (m), turns along its length, drift (rad/s), how much the spacing opens and closes
    SPREAD: 0.07,         // several Threads in one slot: how far apart they stand round the port / circle centre (m)
    MAX: 12,              // pooled strand groups in the room (8 ring + 3 centre + 1 spare); a Braid's three strands count once
    TOP_GAP: 0.03,        // stop this far under the circle
  },
  HALO: {                 // strands into the lock-in halo above her head (in the halo's own unit space: ring radius ~0.69, scaled with the halo)
    MAX: 11, R_IN: 0.7, OUT: 0.5, DROP: 0.95, W: 0.03, LEN_FADE: 0.4, SPREAD: 0.05,
  },
  TEXT: { thread: 'Thread', empty: 'Empty', equip: 'Equip', swap: 'Swap', remove: 'Remove', back: 'Back', none: 'No Threads yet', all: 'All', socket: 'Socket {n}', locked: 'Combat Lv {n}', of: 'Thread of {name}' },
};

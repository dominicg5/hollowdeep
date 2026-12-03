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
  // categories: Art's v3 hexes (item art, colour dots); 'strand' = the 3D / menu strand colour (lifted where the official hex is too dark to read on the dark compass)
  CATS: {
    combat: { name: 'Combat', chip: 'Combat', col: '#B4442A', strand: 0xd8401f, icon: 't_combat' },
    hunting: { name: 'Hunting', chip: 'Hunt', col: '#4F6B3C', strand: 0x5fae38, icon: 't_hunting' },
    hand: { name: 'Hand mining', chip: 'Mine', col: '#C4A056', strand: 0xf0b832, icon: 't_hand' },
    drills: { name: 'Drills', chip: 'Drills', col: '#6A4A32', strand: 0xb8703a, icon: 't_drills' },
    idle: { name: 'Idle', chip: 'Idle', col: '#2A9A8C', strand: 0x18d0bc, icon: 't_idle' },
    beast: { name: 'Beast', chip: 'Beast', col: '#7B4EA3', strand: 0x9a52e0, icon: 't_beast' },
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
  // the strands: a light thread drifting from the slot's glowing port up to its levitating rune circle (room), and into the lock-in halo above her (world)
  STRAND: {
    SEG: 28,              // segments per strand
    W: 0.026,             // half-width at the middle (m); the ends taper
    SWAY: 0.055,          // sideways drift (m) at the middle of the strand
    WAVES: 1.15,          // wave crests along the strand
    SPEED: 0.32,          // crests travel up (strand-lengths per second)
    PULSE_N: 2, PULSE_W: 0.1, PULSE_SPEED: 0.38, PULSE: 0.35, BEAD_WHITE: 0.3, // beads of light riding up the strand (opacity boost, lift toward white)
    BASE: 0.8,            // strand opacity between beads
    SHEEN: 0.24,          // the additive glow pass on top (0 = none)
    FADE_S: 0.5,          // fade in / out (s)
    TWIST: 0.045, TWIST_TURNS: 1.0, TWIST_SPIN: 0.6, // (several strands in one slot, or a Braid's three) how far apart they twine (m), turns along the strand, twine drift (rad/s)
    MAX: 12,              // pooled strands in the room (8 ring + 3 centre + 1 spare)
    TOP_GAP: 0.03,        // stop this far under the circle
  },
  HALO: {                 // strands into the lock-in halo above her head (in the halo's own unit space: ring radius ~0.69, scaled with the halo)
    MAX: 11, R_IN: 0.7, OUT: 0.62, DROP: 0.95, SWAY: 0.06, W: 0.016, LEN_FADE: 0.45,
  },
  TEXT: { thread: 'Thread', empty: 'Empty', equip: 'Equip', swap: 'Swap', remove: 'Remove', back: 'Back', none: 'No Threads yet', all: 'All', socket: 'Socket {n}', locked: 'Combat Lv {n}', of: 'Thread of {name}' },
};

/* ---------- FISH_REVEAL_CFG: Art's approved catch reveals (fish_catch_anim_v1, v1.3 clean clips with the ghost-fin fix; Dominic approved through Art, 4 Dec 2026). Data only; src/fish_reveal.js plays them.
   Each fish has two clips under DIR/<fish>/: reveal.mp4 (intro + two loops, 4.8 s) then reveal_loop.mp4 (a seamless 2.4 s loop, frames 72-143) until tapped. 540x1120, 30 fps, H.264, no audio
   (re-encoded for phones from Art's clean masters at crf 23; the masters stay in Art's folder). The clean clips hold only the fish, background and effects: the card
   (NEW CATCH!, grade badge, name plate, rarity pill, divider, Tap to continue, MAX flag) is Art's layer art and the name / weight are live text, drawn by the game on top
   (Art's live_text_spec.md v1.3; positions are Art's card_layers/positions_1x.json, in 1x clip px, top-left). ---------- */
const FISH_REVEAL_CFG = {
  V: 'v1.3', DIR: 'assets/fish_reveal/', INTRO: 'reveal.mp4', LOOP: 'reveal_loop.mp4', W: 540, H: 1120, FPS: 30, INTRO_S: 0.8, LOOP_S: 2.4, REVEAL_S: 4.8, LOOP_F0: 72, LOOP_F: 72,
  MODES: ['active'], // idle / offline catches never reveal one by one (the away summary is Art's to draw)
  TAP_AFTER_S: 0.8, // taps during the intro are ignored, so a stray tap cannot skip the catch
  Z: 9000,
  // the clean clip is the card screen plus an 18 px replicated border: SCREEN covers the viewport (cover, centred) and the border sits off-screen
  SCREEN: { x: 18, y: 18, w: 504, h: 1084 },
  FISH: ['pipwing', 'glowlure', 'rimsprite', 'cobblewing', 'ambersail', 'grainwisp', 'chalkwhisk', 'tinlance', 'coppercoil', 'dunemoth', 'glasslance', 'lumenkite', 'shardmaw', 'heartfin', 'gleamscale',
    'slagwing', 'whiskerflare', 'caldersun', 'hushwing', 'amberpuff', 'seamwisp', 'veilfin', 'reedglint', 'brasswing'],
  // card layers: Art's PNGs at @2x / @3x (assets/ui/fish_card/<name>@<k>x.png); [x, y, w, h] at 1x
  LAYER: 'assets/ui/fish_card/{n}@{k}x.png',
  // rarity trim (Art's catch_frames_v1): one painted frame per rarity, centre punched so the clip and card show through.
  // Place the asset so the hole lines up with .frFrame. If k is the reveal scale (min(REVEAL.SIZE * vh / SCREEN.h, vw / SCREEN.w)):
  // CSS size = W*k x H*k, CSS position = frame left/top minus INSET*k. Unique ornaments sit in the corners; bands can 9-slice (INSET on each side).
  FRAME: { SRC: 'assets/ui/fish_card/catch_frame_{r}.png', SRC2: 'assets/ui/fish_card/catch_frame_{r}@{k}x.png', W: 636, H: 1216, INSET: 66, SLICE: [66, 66, 66, 66] },
  POS: {
    new_catch: [161, 175, 218, 20], tap_to_continue: [198, 1060, 145, 19],
    badge_small: [205, 744, 131, 52], badge_medium: [182, 741, 177, 58], badge_large: [178, 738, 185, 64], badge_trophy: [126, 723, 288, 82], badge_colossal: [31, 706, 478, 107],
    colossal_rays: [40, 540, 460, 460], plate_common: [74, 830, 393, 187], plate_rare: [74, 830, 393, 187], plate_super: [74, 830, 393, 187],
    pill_common: [118, 957, 119, 37], pill_rare: [118, 957, 81, 37], pill_super: [118, 957, 155, 37], divider: [118, 954, 2, 43], max_flag: [378, 811, 85, 39],
  },
  // timing: ui = easeOutCubic(clamp((f - UI_F0) / UI_F, 0, 1)); rise = floor((1 - ui) x RISE) px; every card element has opacity x ui
  UI_F0: 6, UI_F: 18, RISE: 18, RISE_K: { new_catch: 0.5, badge: 0.6 }, BADGE_C: [270, 770], BADGE_S0: 0.78,
  RAYS: { base: 0.20, amp: 0.07, period: 72, alpha: 0.5 }, // Colossal only: ra = (base + amp sin(2 pi f / period)) x ui, drawn at opacity ra x alpha
  MAX: { f0: 24, f: 6, s0: 1.25 }, // the MAX flag pops at f24, scale 1.25 -> 1 over 6 frames (exact species max only)
  // live text (Lilita One, Fredoka 600; assets/ui/fonts, OFL)
  NAME: { font: 'HDLilita', size: 76, min: 34, step: 2, maxW: 348, cx: 270, top: 844, col: '#FFF7E6' },
  WEIGHT: { font: 'HDLilita', size: 42, col: '#FFF7E6', top: 946, lbFont: 'HDFredoka', lbSize: 26, lbCol: 'rgba(255,236,200,.85)', lbTop: 963, lb: ' lb', gapPill: 19, gapW: 41, rowW: 504, rowX0: 18 },
  FONTS: [['HDLilita', 'assets/ui/fonts/LilitaOne.woff'], ['HDFredoka', 'assets/ui/fonts/Fredoka600-lb.woff']],
};

/* ---------- FISH_REVEAL_CFG: Art's approved catch reveals (fish_catch_anim_v1, v1.2; Dominic approved through Art, 4 Dec 2026). Data only; src/fish_reveal.js plays them.
   Each fish has two clips under DIR/<fish>/: reveal.mp4 (0.8 s intro + two loops, 4.8 s) then reveal_loop.mp4 (a seamless 2.4 s loop) until tapped. 540x1120, 30 fps, H.264, no audio
   (re-encoded for web from Art's masters at crf 20; the masters stay in Art's folder).
   The card text (grade badge, rarity pill, name, weight in lb) is baked into each clip with Art's example catch. Art has no text-free clip or overlay layer yet, so with
   LIVE_TEXT false a reveal plays only when the real catch shows exactly the baked grade, rarity and weight; any other catch lands with no reveal (never a wrong number on screen).
   SAMPLE rows: [fish, rarity, grade, weight as the card prints it] (Art's work/weights/example_catches.json). ---------- */
const FISH_REVEAL_CFG = {
  V: 'v1.2', DIR: 'assets/fish_reveal/', INTRO: 'reveal.mp4', LOOP: 'reveal_loop.mp4', W: 540, H: 1120, FPS: 30, INTRO_S: 0.8, LOOP_S: 2.4, REVEAL_S: 4.8,
  LIVE_TEXT: false, // true once Art ships text-free clips plus the card overlay; then every active catch reveals
  MODES: ['active'], // idle / offline catches never reveal one by one (the away summary is Art's to draw)
  TAP_AFTER_S: 0.8, // taps during the intro are ignored, so a stray tap cannot skip the catch
  Z: 9000,
  // Art's clips are phone mockups: a dark bezel (18 px) and rounded corners frame the card. SCREEN is the card area inside the bezel (clip px); the player scales the clip so
  // SCREEN covers the viewport (cover, centred) and the bezel sits off-screen. The mockup's notch pill (clip y 34-60, x 210-330) is inside SCREEN and still shows.
  SCREEN: { x: 18, y: 18, w: 504, h: 1084 },
  SAMPLE: [
    ['pipwing', 'common', 'colossal', '1.98'],
    ['glowlure', 'common', 'small', '1.70'],
    ['rimsprite', 'common', 'large', '4.30'],
    ['cobblewing', 'common', 'medium', '6.00'],
    ['ambersail', 'common', 'trophy', '17.5'],
    ['grainwisp', 'common', 'small', '2.80'],
    ['chalkwhisk', 'common', 'medium', '10.7'],
    ['tinlance', 'common', 'large', '25.6'],
    ['coppercoil', 'common', 'small', '6.20'],
    ['dunemoth', 'common', 'trophy', '29.1'],
    ['glasslance', 'rare', 'medium', '11.0'],
    ['lumenkite', 'rare', 'large', '37.2'],
    ['shardmaw', 'rare', 'trophy', '176.0'],
    ['heartfin', 'super', 'colossal', '89.2'],
    ['gleamscale', 'super', 'colossal', '218.2'],
    ['slagwing', 'common', 'small', '17.2'],
    ['whiskerflare', 'rare', 'trophy', '67.5'],
    ['caldersun', 'super', 'colossal', '238.0'],
    ['hushwing', 'common', 'medium', '6.00'],
    ['amberpuff', 'common', 'small', '1.50'],
    ['seamwisp', 'common', 'large', '11.9'],
    ['veilfin', 'common', 'medium', '2.10'],
    ['reedglint', 'common', 'small', '1.40'],
    ['brasswing', 'rare', 'medium', '32.4']
  ],
};

/* ---------- Tap a follower beast (Dominic 7 Dec 2026: "Both the beasts that are following me and the beasts in the basement should allow me to tap directly on them so I can see the beast menu and feed them").
   Loaded last so this wrapper is the OUTERMOST Explore.tap: a follower beast under the finger (Companion.hit, a fitted screen capsule) opens its pet view (PetView, where feeding is)
   before golems (no attack on her own beast), town folk, Theus, Mosby, idle-combat stop or tap-to-walk can take the tap. The Basement's residents are picked in char3d.js homeTap (BasementPets.tapAt). ---------- */
(() => {
  if (typeof Explore === 'undefined') return;
  function wrap() { if (!Explore.tap || Explore.tap._beastTap) return;
  const t0 = Explore.tap, f = function (sx, sy, ...r) {
    if (Explore.on && typeof Companion !== 'undefined' && Companion.hit && typeof PetView !== 'undefined') { const uid = Companion.hit(sx, sy); if (uid != null) { PetView.open({ kind: 'beast', uid }); return 'pet'; } }
    return t0.call(this, sx, sy, ...r); };
  for (const k in t0) if (k.startsWith('__')) f[k] = t0[k]; f._beastTap = true; Explore.tap = f; }
  wrap(); for (const ev of ['DOMContentLoaded', 'load']) window.addEventListener(ev, () => { wrap(); setTimeout(wrap, 0); });
  setTimeout(wrap, 1500); setTimeout(wrap, 6000);
  for (const ev of ['pointerdown', 'touchstart', 'pointerup', 'touchend']) document.addEventListener(ev, wrap, { capture: true, passive: true }); /* (before a tap is resolved, so a late wrapper cannot sit above this one; no per-frame cost) */
})();

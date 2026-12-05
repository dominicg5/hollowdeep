/* ---------- MAP FISH MARKERS (Dominic 4 Dec, via Art: fishing_map_marker_v1, approved). One marker on the pull-out map (ExMap) at each of the three Hollow docks (the middle of
   each dock's main deck, where she casts) and at each fishing crevice (FishSites: the centre of the opening). A spot is locked while the Fishing level is below its gate: grey
   badge with the padlock, a "Lv N" chip under it and the quieter label. Sizes, offsets, fonts and colours are Art's spec.md and sit in MAPFISH_CFG; the draw goes through ExMap's own
   icon loader (markImg), 72 px webp drawn at 36 px, centre anchor, like every other map icon. Public API: spots(), level(), need(key), draw(g, sp, x, y, img), CFG.
   ON MERGE with the fishing-skill branch nothing else is needed: need() reads FISHING_CFG.SITES[id].need and FISHING_CFG.DOCKS.need, level() reads Skills.level(FISHING_CFG.SKILL);
   without FISHING_CFG the player counts as Fishing Lv 1 and NEED below is used. ---------- */
const MAPFISH_CFG = {
  ON: true,
  ICON: { open: 'map_fish_spot', locked: 'map_fish_spot_locked', chip: 'map_fish_lvchip_backing', label: 'map_fish_label_backing', labelLocked: 'map_fish_label_backing_locked' }, // assets/ui/icons/<name>.webp (72 px basis; @3x.webp are Art's 108 px)
  FILL: 0.65,                                // badge drawn at MAP_MARK size x FILL: Art's badge fills 62/72 of its canvas, the other map icons ~40/72, so this reads the same size
  CHIP: { w: 30, h: 16, dy: 2,   /* below the badge edge */ font: '700 10px system-ui,sans-serif', ink: '#ffe9a8' }, // the Lv chip: top-centre at marker y + dy, text centred
  LABEL: { h: 18, top: 22, base: 9, /* above the shared marker's top edge, as ExMap's own pills */ cap: 9, pad: 12, font: '600 12px system-ui,sans-serif', ink: '#3a2a18', inkLocked: '#6e6252', pill: 'rgba(246,236,212,.94)', pillLocked: 'rgba(214,206,190,.88)' }, // the existing pill, locked spots quieter
  DOCK_DECK: 'main',                          // DOCKS_CFG.PARTS id the dock marker sits on
  DOCK_NAMES: ['Hollow Dock A', 'Hollow Dock B', 'Hollow Dock C'], // Art's mockup names; the code has none for docks
  SKIP: ['hollow_rim'],                      // crevices with no map marker (Dominic 4 Dec: rim marker removed; the crevice itself stays)
  NEED: { dock: 1, mirrorlake_docks: 1, hushwood: 8, emberwound: 18 }, // fallback gates (= FISHING_CFG.DOCKS.need / SITES[id].need on the fishing-skill branch)
};
const MapFish = (() => {
  const C = MAPFISH_CFG, F = () => (typeof FISHING_CFG !== 'undefined' ? FISHING_CFG : null);
  function level() { try { const f = F(); if (f && typeof Skills !== 'undefined' && Skills.level) return Math.max(1, Skills.level(f.SKILL || 'fishing')); } catch (e) {} return 1; }
  function need(key) { const f = F(); if (f) { const s = key === 'dock' ? f.DOCKS : f.SITES && f.SITES[key]; if (s && s.need != null) return s.need; } return C.NEED[key] != null ? C.NEED[key] : 1; }
  // every marker: { id, kind: 'dock' | 'site', x, y (world), name, need, locked }
  function spots() { const out = [], lv = level(); if (!C.ON) return out;
    if (typeof FishDocks !== 'undefined' && FishDocks.CFG && FishDocks.CFG.ON) { const P = FishDocks.CFG.PARTS.find((p) => p.id === C.DOCK_DECK); if (P) for (const d of FishDocks.list()) { const [x, , y] = FishDocks.world(d, (P.u[0] + P.u[1]) / 2, (P.v[0] + P.v[1]) / 2, 0), n = need('dock'); out.push({ id: d.id, kind: 'dock', x, y, name: C.DOCK_NAMES[d.k] || 'Hollow Dock ' + (d.k + 1), need: n, locked: lv < n }); } }
    if (typeof FishSites !== 'undefined') for (const s of FishSites.list()) { if (C.SKIP.includes(s.id)) continue; const n = need(s.id); out.push({ id: s.id, kind: 'site', x: s.x, y: s.y, name: s.name, need: n, locked: lv < n }); }
    return out; }
  // one marker at screen (x, y): badge, then (locked) the Lv chip, then the label pill above; img(name) is ExMap's loader (null until loaded)
  function draw(g, sp, x, y, img, size, lab) { if (lab == null) lab = true; const I = C.ICON, sz = size || 24, S = sz * C.FILL, L = C.LABEL, K = C.CHIP; g.save(); g.textAlign = 'center';
    const badge = img(sp.locked ? I.locked : I.open); if (badge) g.drawImage(badge, x - S / 2, y - S / 2, S, S); else { g.fillStyle = sp.locked ? '#76706a' : '#56968f'; g.strokeStyle = '#3a2a18'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, S / 2 - 2, 0, 6.3); g.fill(); g.stroke(); }
    if (!lab) { g.restore(); return true; } // zoomed out: badge only, like every other map icon
    if (sp.locked) { const chip = img(I.chip), cy = y + S / 2 + K.dy; if (chip) g.drawImage(chip, x - K.w / 2, cy, K.w, K.h); g.font = K.font; g.textBaseline = 'middle'; g.fillStyle = K.ink; g.fillText('Lv ' + sp.need, x, cy + K.h / 2 + 0.5); g.textBaseline = 'alphabetic'; }
    g.font = L.font; const w = g.measureText(sp.name).width + L.pad, bx = x - w / 2, by = y - sz / 2 - L.top, back = img(sp.locked ? I.labelLocked : I.label);
    if (back) { const c = L.cap, sw = back.width, sh = back.height, k = sh / L.h; g.drawImage(back, 0, 0, c * k, sh, bx, by, c, L.h); g.drawImage(back, c * k, 0, sw - 2 * c * k, sh, bx + c, by, w - 2 * c, L.h); g.drawImage(back, sw - c * k, 0, c * k, sh, bx + w - c, by, c, L.h); } // 9 px caps kept, the middle stretched
    else { g.fillStyle = sp.locked ? L.pillLocked : L.pill; g.beginPath(); g.roundRect ? g.roundRect(bx, by, w, L.h, L.h / 2) : g.rect(bx, by, w, L.h); g.fill(); }
    g.fillStyle = sp.locked ? L.inkLocked : L.ink; g.fillText(sp.name, x, y - sz / 2 - L.base); g.restore(); return true; }
  return { CFG: C, level, need, spots, draw };
})();

/* Skills screen layout (Art's skills_screen_v2, approved by Dominic 6 Dec 2026).
   Data only: phone spacing, chip / card icon sizes, and unlock-icon paths.
   src/skills.js draws the sheet; SKILL_SCREEN_CSS is built from these numbers. */
const SKILL_SCREEN_CFG = {
  LIST: { GAP: 10, PAD_T: 4, PAD_X: 2, PAD_B: 12 },
  ROW: { PAD: 10, GAP: 6 },
  CHIP: { MIN_H: 48, PAD_Y: 7, PAD_X: 8, GAP: 8, ICO: 36, THEN_ICO: 22 },
  CARD: { MIN_H: 48, PAD_Y: 7, PAD_X: 8, GAP: 8, ICO: 36 },
  // drill slots have no item id: Art's map-pin drill (skills_screen_v1/v2)
  SLOT_ICON: 'assets/ui/skill_unlock/drill_bit_bronze.png',
  BIT_ICON: 'assets/ui/skill_unlock/drill_bit_{id}.png',
  FISH_ICON: 'assets/ui/fish_ui/fish_{id}@3x.png',
  ITEM_ICON: 'assets/ui/items/{id}.png',
  ROD_ICON: 'assets/ui/icons/rod_{g}.webp',
  // kinds / id prefixes with no existing art: leave the slot empty so Art can make them
  NO_ICON: { kind: [], prefix: ['tether:'] },
  SITE_ICON: 'assets/ui/skill_unlock/site_{id}.png',
  // Pet / beast manager roles shown on a skill's detail unlock list (Dominic 6 Dec).
  // Add a row to repeat this for another skill or beast. Icon files live in UNLOCK_ICON;
  // Art drops them next to the v2 unlock exports, then they are copied here.
  UNLOCK_ICON: 'assets/ui/skill_unlock/{id}.png',
  ROLES: [
    { skill: 'smithing', level: 1, kind: 'role', name: 'Mole Smithing', id: 'mole_smithing' }
  ],

  itemSrc(id) {
    if (!id) return this.SLOT_ICON;
    const s = String(id);
    if (s.indexOf('fish:') === 0) return this.FISH_ICON.replace('{id}', s.slice(5));
    const rod = s.match(/^tool:rod_(.+)$/);
    if (rod) return this.ROD_ICON.replace('{g}', rod[1]);
    if (s.indexOf('bit:') === 0) return this.BIT_ICON.replace('{id}', s.slice(4));
    if (s.indexOf('alc:') === 0 && typeof ALCHEMY_CFG !== 'undefined' && typeof ALCHEMY_ICON_FILES !== 'undefined') { const k = s.slice(4).split(/[@+]/)[0]; return ALCHEMY_CFG.ART.ITEM.replace('{id}', String(ALCHEMY_ICON_FILES[k] || k).split('/').pop()); } // Art's Alchemy icons (alchemy_icons_v1)
    return this.ITEM_ICON.replace('{id}', s.replace(/:/g, '__'));
  },
  roleIcon(id) { return this.UNLOCK_ICON.replace('{id}', id); },
  // URL for a Next Unlock / detail-card icon, or null when there is no art yet
  unlockSrc(u) {
    if (!u) return null;
    const kind = u.kind || '';
    const id = u.id == null ? '' : String(u.id);
    if (u.icon) return u.icon;
    if (kind === 'role' && id) return this.roleIcon(id);
    if (kind === 'site' && id.indexOf('site:') === 0) return this.SITE_ICON.replace('{id}', id.slice(5));
    if (this.NO_ICON.kind.indexOf(kind) >= 0) return null;
    for (const p of this.NO_ICON.prefix) if (id.indexOf(p) === 0) return null;
    if (!id) return (kind === 'slot' || !kind) ? this.SLOT_ICON : null;
    return this.itemSrc(id);
  }
};

const SKILL_SCREEN_CSS = (() => {
  const L = SKILL_SCREEN_CFG.LIST, R = SKILL_SCREEN_CFG.ROW, H = SKILL_SCREEN_CFG.CHIP, K = SKILL_SCREEN_CFG.CARD;
  return `
#skillsSheet .skList{
  overflow-y:auto !important;overflow-x:hidden !important;overscroll-behavior:contain;touch-action:pan-y;
  gap:${L.GAP}px !important;padding:${L.PAD_T}px ${L.PAD_X}px ${L.PAD_B}px !important;
}
#skillsSheet .skRow{
  flex:0 0 auto !important;height:auto !important;min-height:0 !important;overflow:visible !important;
  padding:${R.PAD}px !important;row-gap:${R.GAP}px !important;align-items:center;
}
#skillsSheet .skChip{
  min-height:${H.MIN_H}px !important;padding:${H.PAD_Y}px ${H.PAD_X}px !important;gap:${H.GAP}px !important;
  align-items:center;min-width:0;
}
#skillsSheet .skChipIco{
  width:${H.ICO}px !important;height:${H.ICO}px !important;flex:none;
  background-size:contain !important;background-repeat:no-repeat !important;background-position:center !important;
}
#skillsSheet .skChipName{white-space:normal !important;overflow-wrap:break-word;word-break:break-word}
#skillsSheet .skName{white-space:normal !important;overflow-wrap:break-word;min-width:0}
#skillsSheet .skThenIco{
  width:${H.THEN_ICO}px !important;height:${H.THEN_ICO}px !important;flex:none;
  background-size:contain !important;background-repeat:no-repeat !important;background-position:center !important;
}
#skillsSheet .skChipThen{flex-wrap:wrap;align-items:center;gap:6px}
#skillsSheet .skCard{
  min-height:${K.MIN_H}px !important;padding:${K.PAD_Y}px ${K.PAD_X}px !important;column-gap:${K.GAP}px !important;
  align-items:center;
}
#skillsSheet .skCardIco{
  width:${K.ICO}px !important;height:${K.ICO}px !important;flex:none;
  background-size:contain !important;background-repeat:no-repeat !important;background-position:center !important;
}
#skillsSheet .skTabs{flex-wrap:wrap !important;overflow-x:visible}
#skillsSheet .skTabs button{flex:0 0 auto !important;padding:0 10px !important}
`;
})();

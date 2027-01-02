// Seamless-mist & gallery card artwork map for Compendium Magic Items.
// Keyed by magic item ID from `src/data/compendium/magic_items.json` (e.g. `mi_potion_healing`).
// Asset format: WebP stored in `public/assets/magic_items/`
//   - `url`: portrait for fullscreen detail page (960x1280)
//   - `thumbUrl`: lightweight preview for gallery cards & list rows (560x747)

function buildMagicItemEntry(id, alt, objectPosition = '50% 55%', opacity = 0.94) {
  return {
    url: `/assets/magic_items/${id}.webp`,
    thumbUrl: `/assets/magic_items/thumbs/${id}.webp`,
    alt,
    objectPosition,
    cropLeftPct: 0,
    opacity
  };
}

export const MAGIC_ITEM_ARTWORK = {
  mi_brooch_shielding: buildMagicItemEntry('mi_brooch_shielding', 'Брошь защиты', '50% 52%'),
  mi_cloak_billowing: buildMagicItemEntry('mi_cloak_billowing', 'Плащ развевания', '50% 50%'),
  mi_decanter_water: buildMagicItemEntry('mi_decanter_water', 'Графин бесконечной воды', '50% 52%'),
  mi_enduring_spellbook: buildMagicItemEntry('mi_enduring_spellbook', 'Неувядающая книга заклинаний', '50% 54%'),
  mi_goggles_night: buildMagicItemEntry('mi_goggles_night', 'Очки ночи', '50% 62%'),
  mi_hat_wizardry: buildMagicItemEntry('mi_hat_wizardry', 'Шляпа волшебства', '50% 52%'),
  mi_immovable_rod: buildMagicItemEntry('mi_immovable_rod', 'Неподвижный жезл', '50% 56%'),
  mi_luckstone: buildMagicItemEntry('mi_luckstone', 'Камень удачи', '50% 54%'),
  mi_moontouched_sword: buildMagicItemEntry('mi_moontouched_sword', 'Лунный клинок', '50% 42%'),
  mi_pearl_power: buildMagicItemEntry('mi_pearl_power', 'Жемчужина силы', '50% 56%'),
  mi_potion_greater_healing: buildMagicItemEntry('mi_potion_greater_healing', 'Зелье высшего лечения', '50% 54%'),
  mi_potion_healing: buildMagicItemEntry('mi_potion_healing', 'Зелье лечения', '50% 54%'),
  mi_potion_invisibility_oil: buildMagicItemEntry('mi_potion_invisibility_oil', 'Зелье роста', '50% 54%'),
  mi_rod_pact_keeper_1: buildMagicItemEntry('mi_rod_pact_keeper_1', 'Жезл хранителя договора +1', '50% 44%'),
  mi_ruby_war_mage: buildMagicItemEntry('mi_ruby_war_mage', 'Рубин боевого мага', '50% 54%'),
  mi_shield_plus1: buildMagicItemEntry('mi_shield_plus1', 'Магический щит +1', '50% 48%'),
  mi_spell_scroll_1: buildMagicItemEntry('mi_spell_scroll_1', 'Свиток заклинания (1-й круг)', '50% 64%'),
  mi_spell_scroll_cantrip: buildMagicItemEntry('mi_spell_scroll_cantrip', 'Свиток заклинания (заговор)', '50% 56%'),
  mi_wand_war_mage: buildMagicItemEntry('mi_wand_war_mage', 'Волшебная палочка боевого мага +1', '50% 80%'),
  mi_weapon_plus1: buildMagicItemEntry('mi_weapon_plus1', 'Магическое оружие +1', '50% 42%'),
  mi_winged_boots: buildMagicItemEntry('mi_winged_boots', 'Крылатые сапоги', '50% 56%')
};

export function getMagicItemArtwork(itemId) {
  if (!itemId) return null;
  return MAGIC_ITEM_ARTWORK[itemId] || null;
}

export function getMagicItemCardImage(itemId) {
  const entry = getMagicItemArtwork(itemId);
  if (!entry) return null;
  return entry.thumbUrl || entry.url;
}

// Seamless-mist & gallery card artwork map for Compendium Races (58/58 complete).
// Keyed by race ID from `src/data/compendium/races.json` (e.g. `race_human`, `race_elf`).
// Asset format: WebP stored in `public/assets/races/`
//   - `url`: portrait for fullscreen detail page (960x1280, ~74–150 KB)
//   - `thumbUrl`: lightweight preview for gallery cards (560x747, ~28–55 KB)

function buildRaceEntry(id, alt, objectPosition = '50% 15%', opacity = 0.94) {
  return {
    url: `/assets/races/${id}.webp`,
    thumbUrl: `/assets/races/thumbs/${id}.webp`,
    alt,
    objectPosition,
    cropLeftPct: 0,
    opacity
  };
}

export const RACE_ARTWORK = {
  race_aarakocra: buildRaceEntry('race_aarakocra', 'Ааракокра', '50% 15%'),
  race_aasimar: buildRaceEntry('race_aasimar', 'Аасимар', '50% 14%'),
  race_astral_elf: buildRaceEntry('race_astral_elf', 'Астральный эльф', '50% 15%'),
  race_autognome: buildRaceEntry('race_autognome', 'Автогном', '50% 21%'),
  race_bugbear: buildRaceEntry('race_bugbear', 'Багбир', '50% 16%'),
  race_centaur: buildRaceEntry('race_centaur', 'Кентавр', '50% 13%'),
  race_changeling: buildRaceEntry('race_changeling', 'Чейнджлинг', '50% 14%'),
  race_deep_gnome: buildRaceEntry('race_deep_gnome', 'Глубинный гном (Свирфнеблин)', '50% 21%'),
  race_dhampir: buildRaceEntry('race_dhampir', 'Дампир', '50% 14%'),
  race_dragonborn: buildRaceEntry('race_dragonborn', 'Драконорождённый', '50% 14%'),
  race_duergar: buildRaceEntry('race_duergar', 'Дуэргар', '50% 19%'),
  race_dwarf: buildRaceEntry('race_dwarf', 'Дварф', '50% 18%'),
  race_eladrin: buildRaceEntry('race_eladrin', 'Эладрин', '50% 13%'),
  race_elf: buildRaceEntry('race_elf', 'Эльф', '50% 14%'),
  race_fairy: buildRaceEntry('race_fairy', 'Фейри', '50% 16%'),
  race_firbolg: buildRaceEntry('race_firbolg', 'Фирболг', '50% 15%'),
  race_genasi: buildRaceEntry('race_genasi', 'Дженази', '50% 14%'),
  race_giff: buildRaceEntry('race_giff', 'Гифф', '50% 18%'),
  race_githyanki: buildRaceEntry('race_githyanki', 'Гитьянки', '50% 14%'),
  race_githzerai: buildRaceEntry('race_githzerai', 'Гицерай', '50% 14%'),
  race_gnome: buildRaceEntry('race_gnome', 'Гном', '50% 20%'),
  race_goblin: buildRaceEntry('race_goblin', 'Гоблин', '50% 21%'),
  race_goliath: buildRaceEntry('race_goliath', 'Голиаф', '50% 14%'),
  race_grung: buildRaceEntry('race_grung', 'Грунг', '50% 24%'),
  race_hadozee: buildRaceEntry('race_hadozee', 'Хадози', '50% 16%'),
  race_half_elf: buildRaceEntry('race_half_elf', 'Полуэльф', '50% 14%'),
  race_half_orc: buildRaceEntry('race_half_orc', 'Полуорк', '50% 14%'),
  race_halfling: buildRaceEntry('race_halfling', 'Полурослик', '50% 20%'),
  race_harengon: buildRaceEntry('race_harengon', 'Харенгон', '50% 19%'),
  race_hexblood: buildRaceEntry('race_hexblood', 'Гексблад', '50% 15%'),
  race_hobgoblin: buildRaceEntry('race_hobgoblin', 'Хобгоблин', '50% 16%'),
  race_human: buildRaceEntry('race_human', 'Человек', '50% 14%'),
  race_kalashtar: buildRaceEntry('race_kalashtar', 'Калаштар', '50% 14%'),
  race_kender: buildRaceEntry('race_kender', 'Кендер', '50% 20%'),
  race_kenku: buildRaceEntry('race_kenku', 'Кенку', '50% 16%'),
  race_khoravar: buildRaceEntry('race_khoravar', 'Кхоравар / Отмеченный драконом (вариант)', '50% 14%'),
  race_leonin: buildRaceEntry('race_leonin', 'Леонин', '50% 17%'),
  race_lizardfolk: buildRaceEntry('race_lizardfolk', 'Ящеролюд', '50% 15%'),
  race_locathah: buildRaceEntry('race_locathah', 'Локата', '50% 19%'),
  race_loxodon: buildRaceEntry('race_loxodon', 'Локсодон', '50% 20%'),
  race_minotaur: buildRaceEntry('race_minotaur', 'Минотавр', '50% 17%'),
  race_owlin: buildRaceEntry('race_owlin', 'Совлин', '50% 16%'),
  race_plasmoid: buildRaceEntry('race_plasmoid', 'Плазмоид', '50% 14%'),
  race_reborn: buildRaceEntry('race_reborn', 'Перерождённый', '50% 14%'),
  race_satyr: buildRaceEntry('race_satyr', 'Сатир', '50% 15%'),
  race_sea_elf: buildRaceEntry('race_sea_elf', 'Морской эльф', '50% 14%'),
  race_shadar_kai: buildRaceEntry('race_shadar_kai', 'Шадар-кай', '50% 14%'),
  race_shifter: buildRaceEntry('race_shifter', 'Оборотень (Шифтер)', '50% 16%'),
  race_simic_hybrid: buildRaceEntry('race_simic_hybrid', 'Симик-гибрид', '50% 15%'),
  race_tabaxi: buildRaceEntry('race_tabaxi', 'Табакси', '50% 16%'),
  race_thri_kreen: buildRaceEntry('race_thri_kreen', 'Три-крин', '50% 15%'),
  race_tiefling: buildRaceEntry('race_tiefling', 'Тифлинг', '50% 14%'),
  race_tortle: buildRaceEntry('race_tortle', 'Тортл', '50% 21%'),
  race_triton: buildRaceEntry('race_triton', 'Тритон', '50% 14%'),
  race_vedalken: buildRaceEntry('race_vedalken', 'Ведалкен', '50% 14%'),
  race_verdan: buildRaceEntry('race_verdan', 'Вердан', '50% 20%'),
  race_warforged: buildRaceEntry('race_warforged', 'Кованый', '50% 14%'),
  race_yuanti: buildRaceEntry('race_yuanti', 'Юань-ти', '50% 14%')
};

export function getRaceArtwork(raceId) {
  if (!raceId) return null;
  return RACE_ARTWORK[raceId] || null;
}

export function getRaceCardImage(raceId) {
  const entry = getRaceArtwork(raceId);
  if (!entry) return null;
  return entry.thumbUrl || entry.url || null;
}

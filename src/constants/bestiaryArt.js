// Gallery & detail artwork map for base Bestiary monsters.
// Keyed by monster ID from `src/data/compendium/bestiary.json` (e.g. `srd52_aboleth`).
// User-uploaded custom `monster.avatar` values always take priority over entries here.
// Recommended asset format: WebP (q82–85) stored in `public/assets/bestiary/`
//   - `url`: portrait for monster detail modal (~1000px, ~100–180 KB)
//   - `thumbUrl`: optional smaller preview for gallery cards (~600px wide, ~40–70 KB)
//
// Example entry:
// srd52_aboleth: {
//   url: '/assets/bestiary/srd52_aboleth.webp',
//   thumbUrl: '/assets/bestiary/thumbs/srd52_aboleth.webp',
//   alt: 'Аболет',
//   objectPosition: '50% 20%',
//   opacity: 1
// }

export const BESTIARY_ARTWORK = {
  srd52_aboleth: {
    url: '/assets/bestiary/srd52_aboleth.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_aboleth.webp',
    alt: 'Аболет',
    objectPosition: '50% 38%',
    opacity: 1
  },
  srd52_hell_hound: {
    url: '/assets/bestiary/srd52_hell_hound.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_hell_hound.webp',
    alt: 'Адская гончая',
    objectPosition: '50% 48%',
    opacity: 1
  },
  srd52_azer: {
    url: '/assets/bestiary/srd52_azer.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_azer.webp',
    alt: 'Азер',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_androsphinx: {
    url: '/assets/bestiary/srd52_androsphinx.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_androsphinx.webp',
    alt: 'Андросфинкс',
    objectPosition: '50% 32%',
    opacity: 1
  },
  srd52_ankheg: {
    url: '/assets/bestiary/srd52_ankheg.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_ankheg.webp',
    alt: 'Анкег',
    objectPosition: '50% 34%',
    opacity: 1
  },
  srd52_ankylosaurus: {
    url: '/assets/bestiary/srd52_ankylosaurus.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_ankylosaurus.webp',
    alt: 'Анкилозавр',
    objectPosition: '50% 54%',
    opacity: 1
  },
  srd52_archmage: {
    url: '/assets/bestiary/srd52_archmage.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_archmage.webp',
    alt: 'Архимаг',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_bugbear: {
    url: '/assets/bestiary/srd52_bugbear.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_bugbear.webp',
    alt: 'Багбир-воин',
    objectPosition: '50% 20%',
    opacity: 1
  },
  srd52_bugbear_stalker: {
    url: '/assets/bestiary/srd52_bugbear_stalker.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_bugbear_stalker.webp',
    alt: 'Багбир-сталкер',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_balor: {
    url: '/assets/bestiary/srd52_balor.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_balor.webp',
    alt: 'Балор',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_bandit: {
    url: '/assets/bestiary/srd52_bandit.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_bandit.webp',
    alt: 'Бандит',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_banshee: {
    url: '/assets/bestiary/srd52_banshee.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_banshee.webp',
    alt: 'Банши',
    objectPosition: '50% 20%',
    opacity: 1
  },
  srd52_polar_bear: {
    url: '/assets/bestiary/srd52_polar_bear.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_polar_bear.webp',
    alt: 'Белый медведь',
    objectPosition: '50% 42%',
    opacity: 1
  },
  srd52_pit_fiend: {
    url: '/assets/bestiary/srd52_pit_fiend.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_pit_fiend.webp',
    alt: 'Адское исчадие (Pit Fiend)',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_berserker: {
    url: '/assets/bestiary/srd52_berserker.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_berserker.webp',
    alt: 'Берсерк',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_imp: {
    url: '/assets/bestiary/srd52_imp.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_imp.webp',
    alt: 'Бес (Имп)',
    objectPosition: '50% 26%',
    opacity: 1
  },
  srd52_warhorse: {
    url: '/assets/bestiary/srd52_warhorse.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_warhorse.webp',
    alt: 'Боевой конь',
    objectPosition: '50% 34%',
    opacity: 1
  },
  srd52_gibbering_mouther: {
    url: '/assets/bestiary/srd52_gibbering_mouther.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_gibbering_mouther.webp',
    alt: 'Бормочущий ротовик',
    objectPosition: '50% 44%',
    opacity: 1
  },
  srd52_bearded_devil: {
    url: '/assets/bestiary/srd52_bearded_devil.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_bearded_devil.webp',
    alt: 'Бородатый дьявол',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_shambling_mound: {
    url: '/assets/bestiary/srd52_shambling_mound.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_shambling_mound.webp',
    alt: 'Бродячий холм',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_bulette: {
    url: '/assets/bestiary/srd52_bulette.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_bulette.webp',
    alt: 'Булетт (Сухопутная акула)',
    objectPosition: '50% 46%',
    opacity: 1
  },
  srd52_brown_bear: {
    url: '/assets/bestiary/srd52_brown_bear.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_brown_bear.webp',
    alt: 'Бурый медведь',
    objectPosition: '50% 38%',
    opacity: 1
  },
  srd52_vampire: {
    url: '/assets/bestiary/srd52_vampire.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_vampire.webp',
    alt: 'Вампир',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_vampire_spawn: {
    url: '/assets/bestiary/srd52_vampire_spawn.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_vampire_spawn.webp',
    alt: 'Вампирское отродье',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_pirate_captain: {
    url: '/assets/bestiary/srd52_pirate_captain.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_pirate_captain.webp',
    alt: 'Капитан пиратов',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_scout_captain: {
    url: '/assets/bestiary/srd52_scout_captain.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_scout_captain.webp',
    alt: 'Капитан разведчиков',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_guard_captain: {
    url: '/assets/bestiary/srd52_guard_captain.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_guard_captain.webp',
    alt: 'Капитан стражи',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_quasit: {
    url: '/assets/bestiary/srd52_quasit.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_quasit.webp',
    alt: 'Квазит',
    objectPosition: '50% 26%',
    opacity: 1
  },
  srd52_couatl: {
    url: '/assets/bestiary/srd52_couatl.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_couatl.webp',
    alt: 'Коатль',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_kobold: {
    url: '/assets/bestiary/srd52_kobold.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_kobold.webp',
    alt: 'Кобольд-воин',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_rug_of_smothering: {
    url: '/assets/bestiary/srd52_rug_of_smothering.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_rug_of_smothering.webp',
    alt: 'Ковёр-душитель',
    objectPosition: '50% 38%',
    opacity: 1
  },
  srd52_cockatrice: {
    url: '/assets/bestiary/srd52_cockatrice.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_cockatrice.webp',
    alt: 'Куролиск',
    objectPosition: '50% 38%',
    opacity: 1
  },
  srd52_barbed_devil: {
    url: '/assets/bestiary/srd52_barbed_devil.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_barbed_devil.webp',
    alt: 'Шипастый дьявол (гаматула)',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_warrior_commander: {
    url: '/assets/bestiary/srd52_warrior_commander.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_warrior_commander.webp',
    alt: 'Командир воинов',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_killer_whale: {
    url: '/assets/bestiary/srd52_killer_whale.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_killer_whale.webp',
    alt: 'Косатка',
    objectPosition: '50% 40%',
    opacity: 1
  },
  srd52_bone_devil: {
    url: '/assets/bestiary/srd52_bone_devil.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_bone_devil.webp',
    alt: 'Костяной дьявол',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_cat: {
    url: '/assets/bestiary/srd52_cat.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_cat.webp',
    alt: 'Кот',
    objectPosition: '50% 32%',
    opacity: 1
  },
  srd52_nightmare: {
    url: '/assets/bestiary/srd52_nightmare.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_nightmare.webp',
    alt: 'Кошмар',
    objectPosition: '50% 28%',
    opacity: 1
  },
  srd52_kraken: {
    url: '/assets/bestiary/srd52_kraken.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_kraken.webp',
    alt: 'Кракен',
    objectPosition: '50% 38%',
    opacity: 1
  },
  srd52_blood_hawk: {
    url: '/assets/bestiary/srd52_blood_hawk.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_blood_hawk.webp',
    alt: 'Кровавый ястреб',
    objectPosition: '50% 44%',
    opacity: 1
  },
  srd52_crocodile: {
    url: '/assets/bestiary/srd52_crocodile.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_crocodile.webp',
    alt: 'Крокодил',
    objectPosition: '50% 54%',
    opacity: 1
  },
  srd52_rat: {
    url: '/assets/bestiary/srd52_rat.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_rat.webp',
    alt: 'Крыса',
    objectPosition: '50% 42%',
    opacity: 1
  },
  srd52_xorn: {
    url: '/assets/bestiary/srd52_xorn.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_xorn.webp',
    alt: 'Зорн',
    objectPosition: '50% 34%',
    opacity: 1
  },
  srd52_cultist: {
    url: '/assets/bestiary/srd52_cultist.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_cultist.webp',
    alt: 'Культист',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_efreeti: {
    url: '/assets/bestiary/srd52_efreeti.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_efreeti.webp',
    alt: 'Ифрит',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_cultist_hierophant: {
    url: '/assets/bestiary/srd52_cultist_hierophant.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_cultist_hierophant.webp',
    alt: 'Иерофант культа',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_zombie: {
    url: '/assets/bestiary/srd52_zombie.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_zombie.webp',
    alt: 'Зомби',
    objectPosition: '50% 20%',
    opacity: 1
  },
  srd52_noble: {
    url: '/assets/bestiary/srd52_noble.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_noble.webp',
    alt: 'Знатный вельможа',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_winter_wolf: {
    url: '/assets/bestiary/srd52_winter_wolf.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_winter_wolf.webp',
    alt: 'Зимний волк',
    objectPosition: '50% 46%',
    opacity: 1
  },
  srd52_earth_elemental: {
    url: '/assets/bestiary/srd52_earth_elemental.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_earth_elemental.webp',
    alt: 'Земляной элементаль',
    objectPosition: '50% 28%',
    opacity: 1
  },
  srd52_green_hag: {
    url: '/assets/bestiary/srd52_green_hag.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_green_hag.webp',
    alt: 'Зелёная ведьма',
    objectPosition: '50% 28%',
    opacity: 1
  },
  srd52_priest: {
    url: '/assets/bestiary/srd52_priest.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_priest.webp',
    alt: 'Жрец',
    objectPosition: '50% 20%',
    opacity: 1
  },
  srd52_iron_golem: {
    url: '/assets/bestiary/srd52_iron_golem.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_iron_golem.webp',
    alt: 'Железный голем',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_unicorn: {
    url: '/assets/bestiary/srd52_unicorn.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_unicorn.webp',
    alt: 'Единорог',
    objectPosition: '50% 30%',
    opacity: 1
  },
  srd52_deva: {
    url: '/assets/bestiary/srd52_deva.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_deva.webp',
    alt: 'Дэва',
    objectPosition: '50% 28%',
    opacity: 1
  },
  srd52_duergar: {
    url: '/assets/bestiary/srd52_duergar.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_duergar.webp',
    alt: 'Дуэргар',
    objectPosition: '50% 26%',
    opacity: 1
  },
  srd52_stone_golem: {
    url: '/assets/bestiary/srd52_stone_golem.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_stone_golem.webp',
    alt: 'Каменный голем',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_druid: {
    url: '/assets/bestiary/srd52_druid.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_druid.webp',
    alt: 'Друид',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_drow: {
    url: '/assets/bestiary/srd52_drow.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_drow.webp',
    alt: 'Дроу',
    objectPosition: '50% 20%',
    opacity: 1
  },
  srd52_stone_giant: {
    url: '/assets/bestiary/srd52_stone_giant.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_stone_giant.webp',
    alt: 'Каменный великан',
    objectPosition: '50% 20%',
    opacity: 1
  },
  srd52_boar: {
    url: '/assets/bestiary/srd52_boar.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_boar.webp',
    alt: 'Кабан',
    objectPosition: '50% 44%',
    opacity: 1
  },
  srd52_dryad: {
    url: '/assets/bestiary/srd52_dryad.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_dryad.webp',
    alt: 'Дриада',
    objectPosition: '50% 20%',
    opacity: 1
  },
  srd52_dretch: {
    url: '/assets/bestiary/srd52_dretch.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_dretch.webp',
    alt: 'Дретч',
    objectPosition: '50% 30%',
    opacity: 1
  },
  srd52_ancient_black_dragon: {
    url: '/assets/bestiary/srd52_ancient_black_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_ancient_black_dragon.webp',
    alt: 'Древний чёрный дракон',
    objectPosition: '50% 48%',
    opacity: 1
  },
  srd52_ancient_blue_dragon: {
    url: '/assets/bestiary/srd52_ancient_blue_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_ancient_blue_dragon.webp',
    alt: 'Древний синий дракон',
    objectPosition: '50% 44%',
    opacity: 1
  },
  srd52_ancient_copper_dragon: {
    url: '/assets/bestiary/srd52_ancient_copper_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_ancient_copper_dragon.webp',
    alt: 'Древний медный дракон',
    objectPosition: '50% 32%',
    opacity: 1
  },
  srd52_ancient_silver_dragon: {
    url: '/assets/bestiary/srd52_ancient_silver_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_ancient_silver_dragon.webp',
    alt: 'Древний серебряный дракон',
    objectPosition: '50% 28%',
    opacity: 1
  },
  srd52_wyrmling_black_dragon: {
    url: '/assets/bestiary/srd52_wyrmling_black_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_wyrmling_black_dragon.webp',
    alt: 'Детеныш чёрного дракона',
    objectPosition: '50% 40%',
    opacity: 1
  },
  srd52_wyrmling_green_dragon: {
    url: '/assets/bestiary/srd52_wyrmling_green_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_wyrmling_green_dragon.webp',
    alt: 'Детеныш зелёного дракона',
    objectPosition: '50% 44%',
    opacity: 1
  },
  srd52_doppelganger: {
    url: '/assets/bestiary/srd52_doppelganger.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_doppelganger.webp',
    alt: 'Доппельгангер',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_dragon_turtle: {
    url: '/assets/bestiary/srd52_dragon_turtle.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_dragon_turtle.webp',
    alt: 'Дракон-черепаха',
    objectPosition: '50% 36%',
    opacity: 1
  },
  srd52_djinni: {
    url: '/assets/bestiary/srd52_djinni.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_djinni.webp',
    alt: 'Джинн',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_ancient_bronze_dragon: {
    url: '/assets/bestiary/srd52_ancient_bronze_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_ancient_bronze_dragon.webp',
    alt: 'Древний бронзовый дракон',
    objectPosition: '50% 28%',
    opacity: 1
  },
  srd52_ancient_green_dragon: {
    url: '/assets/bestiary/srd52_ancient_green_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_ancient_green_dragon.webp',
    alt: 'Древний зелёный дракон',
    objectPosition: '50% 32%',
    opacity: 1
  },
  srd52_wyrmling_blue_dragon: {
    url: '/assets/bestiary/srd52_wyrmling_blue_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_wyrmling_blue_dragon.webp',
    alt: 'Детеныш синего дракона',
    objectPosition: '50% 44%',
    opacity: 1
  },
  srd52_ancient_brass_dragon: {
    url: '/assets/bestiary/srd52_ancient_brass_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_ancient_brass_dragon.webp',
    alt: 'Древний латунный дракон',
    objectPosition: '50% 36%',
    opacity: 1
  },
  srd52_wyrmling_copper_dragon: {
    url: '/assets/bestiary/srd52_wyrmling_copper_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_wyrmling_copper_dragon.webp',
    alt: 'Детеныш медного дракона',
    objectPosition: '50% 44%',
    opacity: 1
  },
  srd52_ancient_white_dragon: {
    url: '/assets/bestiary/srd52_ancient_white_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_ancient_white_dragon.webp',
    alt: 'Древний белый дракон',
    objectPosition: '50% 54%',
    opacity: 1
  },
  srd52_ancient_red_dragon: {
    url: '/assets/bestiary/srd52_ancient_red_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_ancient_red_dragon.webp',
    alt: 'Древний красный дракон',
    objectPosition: '50% 28%',
    opacity: 1
  },
  srd52_drider: {
    url: '/assets/bestiary/srd52_drider.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_drider.webp',
    alt: 'Драйдер',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_ancient_gold_dragon: {
    url: '/assets/bestiary/srd52_ancient_gold_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_ancient_gold_dragon.webp',
    alt: 'Древний золотой дракон',
    objectPosition: '50% 28%',
    opacity: 1
  },
  srd52_wyrmling_silver_dragon: {
    url: '/assets/bestiary/srd52_wyrmling_silver_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_wyrmling_silver_dragon.webp',
    alt: 'Детеныш серебряного дракона',
    objectPosition: '50% 40%',
    opacity: 1
  },
  srd52_wyrmling_gold_dragon: {
    url: '/assets/bestiary/srd52_wyrmling_gold_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_wyrmling_gold_dragon.webp',
    alt: 'Детеныш золотого дракона',
    objectPosition: '50% 44%',
    opacity: 1
  },
  srd52_wyrmling_brass_dragon: {
    url: '/assets/bestiary/srd52_wyrmling_brass_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_wyrmling_brass_dragon.webp',
    alt: 'Детеныш латунного дракона',
    objectPosition: '50% 44%',
    opacity: 1
  },
  srd52_adult_gold_dragon: {
    url: '/assets/bestiary/srd52_adult_gold_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_adult_gold_dragon.webp',
    alt: 'Взрослый золотой дракон',
    objectPosition: '50% 52%',
    opacity: 1
  },
  srd52_shrieker: {
    url: '/assets/bestiary/srd52_shrieker.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_shrieker.webp',
    alt: 'Гриб-крикун',
    objectPosition: '50% 38%',
    opacity: 1
  },
  srd52_flesh_golem: {
    url: '/assets/bestiary/srd52_flesh_golem.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_flesh_golem.webp',
    alt: 'Голем из плоти',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_gorgon: {
    url: '/assets/bestiary/srd52_gorgon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_gorgon.webp',
    alt: 'Горгона',
    objectPosition: '50% 42%',
    opacity: 1
  },
  srd52_goblin_minion: {
    url: '/assets/bestiary/srd52_goblin_minion.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_goblin_minion.webp',
    alt: 'Гоблин-служка',
    objectPosition: '50% 26%',
    opacity: 1
  },
  srd52_goblin_boss: {
    url: '/assets/bestiary/srd52_goblin_boss.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_goblin_boss.webp',
    alt: 'Гоблин-вожак',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_gnoll: {
    url: '/assets/bestiary/srd52_gnoll.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_gnoll.webp',
    alt: 'Гнолл-воин',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_deep_gnome: {
    url: '/assets/bestiary/srd52_deep_gnome.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_deep_gnome.webp',
    alt: 'Глубинный гном (Свирфнеблин)',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_goblin: {
    url: '/assets/bestiary/srd52_goblin.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_goblin.webp',
    alt: 'Гоблин-воин',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_clay_golem: {
    url: '/assets/bestiary/srd52_clay_golem.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_clay_golem.webp',
    alt: 'Глиняный голем',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_bandit_crime_lord: {
    url: '/assets/bestiary/srd52_bandit_crime_lord.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_bandit_crime_lord.webp',
    alt: 'Главарь преступного мира',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_bandit_captain: {
    url: '/assets/bestiary/srd52_bandit_captain.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_bandit_captain.webp',
    alt: 'Главарь бандитов',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_gladiator: {
    url: '/assets/bestiary/srd52_gladiator.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_gladiator.webp',
    alt: 'Гладиатор',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_wyrmling_bronze_dragon: {
    url: '/assets/bestiary/srd52_wyrmling_bronze_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_wyrmling_bronze_dragon.webp',
    alt: 'Детеныш бронзового дракона',
    objectPosition: '50% 42%',
    opacity: 1
  },
  srd52_glabrezu: {
    url: '/assets/bestiary/srd52_glabrezu.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_glabrezu.webp',
    alt: 'Глабрезу',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_demilich: {
    url: '/assets/bestiary/srd52_demilich.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_demilich.webp',
    alt: 'Демилич',
    objectPosition: '50% 42%',
    opacity: 1
  },
  srd52_wyrmling_white_dragon: {
    url: '/assets/bestiary/srd52_wyrmling_white_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_wyrmling_white_dragon.webp',
    alt: 'Детеныш белого дракона',
    objectPosition: '50% 42%',
    opacity: 1
  },
  srd52_griffon: {
    url: '/assets/bestiary/srd52_griffon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_griffon.webp',
    alt: 'Грифон',
    objectPosition: '50% 34%',
    opacity: 1
  },
  srd52_tough: {
    url: '/assets/bestiary/srd52_tough.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_tough.webp',
    alt: 'Громила',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_wyrmling_red_dragon: {
    url: '/assets/bestiary/srd52_wyrmling_red_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_wyrmling_red_dragon.webp',
    alt: 'Детеныш красного дракона',
    objectPosition: '50% 42%',
    opacity: 1
  },
  srd52_grimlock: {
    url: '/assets/bestiary/srd52_grimlock.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_grimlock.webp',
    alt: 'Гримлок',
    objectPosition: '50% 22%',
    opacity: 1
  }
};

export function getBestiaryArtwork(monsterId) {
  if (!monsterId) return null;
  return BESTIARY_ARTWORK[monsterId] || null;
}

export function getBestiaryCardImage(monster) {
  if (monster?.avatar) return monster.avatar;
  const entry = getBestiaryArtwork(monster?.id);
  return entry?.thumbUrl || entry?.url || null;
}

export function getBestiaryDetailImage(monster) {
  if (monster?.avatar) return monster.avatar;
  const entry = getBestiaryArtwork(monster?.id);
  return entry?.url || entry?.thumbUrl || null;
}

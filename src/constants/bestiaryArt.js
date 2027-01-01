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
    url: '/assets/bestiary/srd52_hell_hound.webp?v=2',
    thumbUrl: '/assets/bestiary/thumbs/srd52_hell_hound.webp?v=2',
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
    url: '/assets/bestiary/srd52_polar_bear.webp?v=2',
    thumbUrl: '/assets/bestiary/thumbs/srd52_polar_bear.webp?v=2',
    alt: 'Белый медведь',
    objectPosition: '50% 46%',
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
    url: '/assets/bestiary/srd52_brown_bear.webp?v=2',
    thumbUrl: '/assets/bestiary/thumbs/srd52_brown_bear.webp?v=2',
    alt: 'Бурый медведь',
    objectPosition: '50% 46%',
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
    url: '/assets/bestiary/srd52_cat.webp?v=2',
    thumbUrl: '/assets/bestiary/thumbs/srd52_cat.webp?v=2',
    alt: 'Кот',
    objectPosition: '50% 40%',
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
    url: '/assets/bestiary/srd52_crocodile.webp?v=2',
    thumbUrl: '/assets/bestiary/thumbs/srd52_crocodile.webp?v=2',
    alt: 'Крокодил',
    objectPosition: '50% 52%',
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
    url: '/assets/bestiary/srd52_winter_wolf.webp?v=2',
    thumbUrl: '/assets/bestiary/thumbs/srd52_winter_wolf.webp?v=2',
    alt: 'Зимний волк',
    objectPosition: '50% 48%',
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
    url: '/assets/bestiary/srd52_clay_golem.webp?v=2',
    thumbUrl: '/assets/bestiary/thumbs/srd52_clay_golem.webp?v=2',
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
  },
  srd52_basilisk: {
    url: '/assets/bestiary/srd52_basilisk.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_basilisk.webp',
    alt: 'Василиск',
    objectPosition: '50% 48%',
    opacity: 1
  },
  srd52_riding_horse: {
    url: '/assets/bestiary/srd52_riding_horse.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_riding_horse.webp',
    alt: 'Верховой конь',
    objectPosition: '50% 34%',
    opacity: 1
  },
  srd52_warrior_veteran: {
    url: '/assets/bestiary/srd52_warrior_veteran.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_warrior_veteran.webp',
    alt: 'Ветеран',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_adult_white_dragon: {
    url: '/assets/bestiary/srd52_adult_white_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_adult_white_dragon.webp',
    alt: 'Взрослый белый дракон',
    objectPosition: '50% 42%',
    opacity: 1
  },
  srd52_adult_bronze_dragon: {
    url: '/assets/bestiary/srd52_adult_bronze_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_adult_bronze_dragon.webp',
    alt: 'Взрослый бронзовый дракон',
    objectPosition: '50% 32%',
    opacity: 1
  },
  srd52_adult_green_dragon: {
    url: '/assets/bestiary/srd52_adult_green_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_adult_green_dragon.webp',
    alt: 'Взрослый зелёный дракон',
    objectPosition: '50% 34%',
    opacity: 1
  },
  srd52_adult_red_dragon: {
    url: '/assets/bestiary/srd52_adult_red_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_adult_red_dragon.webp',
    alt: 'Взрослый красный дракон',
    objectPosition: '50% 30%',
    opacity: 1
  },
  srd52_adult_brass_dragon: {
    url: '/assets/bestiary/srd52_adult_brass_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_adult_brass_dragon.webp',
    alt: 'Взрослый латунный дракон',
    objectPosition: '50% 30%',
    opacity: 1
  },
  srd52_adult_copper_dragon: {
    url: '/assets/bestiary/srd52_adult_copper_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_adult_copper_dragon.webp',
    alt: 'Взрослый медный дракон',
    objectPosition: '50% 32%',
    opacity: 1
  },
  srd52_adult_silver_dragon: {
    url: '/assets/bestiary/srd52_adult_silver_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_adult_silver_dragon.webp',
    alt: 'Взрослый серебряный дракон',
    objectPosition: '50% 30%',
    opacity: 1
  },
  srd52_adult_blue_dragon: {
    url: '/assets/bestiary/srd52_adult_blue_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_adult_blue_dragon.webp',
    alt: 'Взрослый синий дракон',
    objectPosition: '50% 34%',
    opacity: 1
  },
  srd52_adult_black_dragon: {
    url: '/assets/bestiary/srd52_adult_black_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_adult_black_dragon.webp',
    alt: 'Взрослый чёрный дракон',
    objectPosition: '50% 38%',
    opacity: 1
  },
  srd52_wyvern: {
    url: '/assets/bestiary/srd52_wyvern.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_wyvern.webp',
    alt: 'Виверна',
    objectPosition: '50% 36%',
    opacity: 1
  },
  srd52_water_elemental: {
    url: '/assets/bestiary/srd52_water_elemental.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_water_elemental.webp',
    alt: 'Водяной элементаль',
    objectPosition: '50% 26%',
    opacity: 1
  },
  srd52_tough_boss: {
    url: '/assets/bestiary/srd52_tough_boss.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_tough_boss.webp',
    alt: 'Вожак громил',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_berserker_commander: {
    url: '/assets/bestiary/srd52_berserker_commander.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_berserker_commander.webp',
    alt: 'Вождь берсерков',
    objectPosition: '50% 20%',
    opacity: 1
  },
  srd52_air_elemental: {
    url: '/assets/bestiary/srd52_air_elemental.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_air_elemental.webp',
    alt: 'Воздушный элементаль',
    objectPosition: '50% 26%',
    opacity: 1
  },
  srd52_warrior_infantry: {
    url: '/assets/bestiary/srd52_warrior_infantry.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_warrior_infantry.webp',
    alt: 'Воин-пехотинец',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_wolf: {
    url: '/assets/bestiary/srd52_wolf.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_wolf.webp',
    alt: 'Волк',
    objectPosition: '50% 34%',
    opacity: 1
  },
  srd52_raven: {
    url: '/assets/bestiary/srd52_raven.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_raven.webp',
    alt: 'Ворон',
    objectPosition: '50% 30%',
    opacity: 1
  },
  srd52_vrock: {
    url: '/assets/bestiary/srd52_vrock.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_vrock.webp',
    alt: 'Врок',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_gargoyle: {
    url: '/assets/bestiary/srd52_gargoyle.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_gargoyle.webp',
    alt: 'Гаргулья',
    objectPosition: '50% 28%',
    opacity: 1
  },
  srd52_giant_shark: {
    url: '/assets/bestiary/srd52_giant_shark.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_giant_shark.webp',
    alt: 'Гигантская акула',
    objectPosition: '50% 44%',
    opacity: 1
  },
  srd52_giant_rat: {
    url: '/assets/bestiary/srd52_giant_rat.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_giant_rat.webp',
    alt: 'Гигантская крыса',
    objectPosition: '50% 46%',
    opacity: 1
  },
  srd52_giant_frog: {
    url: '/assets/bestiary/srd52_giant_frog.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_giant_frog.webp',
    alt: 'Гигантская лягушка',
    objectPosition: '50% 42%',
    opacity: 1
  },
  srd52_giant_ape: {
    url: '/assets/bestiary/srd52_giant_ape.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_giant_ape.webp',
    alt: 'Гигантская обезьяна',
    objectPosition: '50% 28%',
    opacity: 1
  },
  srd52_giant_wasp: {
    url: '/assets/bestiary/srd52_giant_wasp.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_giant_wasp.webp',
    alt: 'Гигантская оса',
    objectPosition: '50% 38%',
    opacity: 1
  },
  srd52_giant_owl: {
    url: '/assets/bestiary/srd52_giant_owl.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_giant_owl.webp',
    alt: 'Гигантская сова',
    objectPosition: '50% 28%',
    opacity: 1
  },
  srd52_giant_wolf_spider: {
    url: '/assets/bestiary/srd52_giant_wolf_spider.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_giant_wolf_spider.webp',
    alt: 'Гигантский волк-паук',
    objectPosition: '50% 48%',
    opacity: 1
  },
  srd52_giant_boar: {
    url: '/assets/bestiary/srd52_giant_boar.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_giant_boar.webp',
    alt: 'Гигантский кабан',
    objectPosition: '50% 42%',
    opacity: 1
  },
  srd52_giant_crocodile: {
    url: '/assets/bestiary/srd52_giant_crocodile.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_giant_crocodile.webp',
    alt: 'Гигантский крокодил',
    objectPosition: '50% 48%',
    opacity: 1
  },
  srd52_giant_elk: {
    url: '/assets/bestiary/srd52_giant_elk.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_giant_elk.webp',
    alt: 'Гигантский лось',
    objectPosition: '50% 32%',
    opacity: 1
  },
  srd52_giant_eagle: {
    url: '/assets/bestiary/srd52_giant_eagle.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_giant_eagle.webp',
    alt: 'Гигантский орёл',
    objectPosition: '50% 28%',
    opacity: 1
  },
  srd52_giant_spider: {
    url: '/assets/bestiary/srd52_giant_spider.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_giant_spider.webp',
    alt: 'Гигантский паук',
    objectPosition: '50% 44%',
    opacity: 1
  },
  srd52_giant_scorpion: {
    url: '/assets/bestiary/srd52_giant_scorpion.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_giant_scorpion.webp',
    alt: 'Гигантский скорпион',
    objectPosition: '50% 44%',
    opacity: 1
  },
  srd52_giant_constrictor: {
    url: '/assets/bestiary/srd52_giant_constrictor.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_giant_constrictor.webp',
    alt: 'Гигантский удав',
    objectPosition: '50% 42%',
    opacity: 1
  },
  srd52_hydra: {
    url: '/assets/bestiary/srd52_hydra.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_hydra.webp',
    alt: 'Гидра',
    objectPosition: '50% 34%',
    opacity: 1
  },
  srd52_hippogriff: {
    url: '/assets/bestiary/srd52_hippogriff.webp?v=2',
    thumbUrl: '/assets/bestiary/thumbs/srd52_hippogriff.webp?v=2',
    alt: 'Гиппогриф',
    objectPosition: '50% 30%',
    opacity: 1
  },
  srd52_mule: {
    url: '/assets/bestiary/srd52_mule.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_mule.webp',
    alt: 'Мул',
    objectPosition: '50% 34%',
    opacity: 1
  },
  srd52_ghoul: {
    url: '/assets/bestiary/srd52_ghoul.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_ghoul.webp',
    alt: 'Упырь',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_lion: {
    url: '/assets/bestiary/srd52_lion.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_lion.webp',
    alt: 'Лев',
    objectPosition: '50% 32%',
    opacity: 1
  },
  srd52_frost_giant: {
    url: '/assets/bestiary/srd52_frost_giant.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_frost_giant.webp',
    alt: 'Ледяной великан',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_ice_devil: {
    url: '/assets/bestiary/srd52_ice_devil.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_ice_devil.webp',
    alt: 'Ледяной дьявол',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_ice_mephit: {
    url: '/assets/bestiary/srd52_ice_mephit.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_ice_mephit.webp',
    alt: 'Ледяной мефит',
    objectPosition: '50% 28%',
    opacity: 1
  },
  srd52_flying_sword: {
    url: '/assets/bestiary/srd52_flying_sword.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_flying_sword.webp',
    alt: 'Летающий меч',
    objectPosition: '50% 42%',
    opacity: 1
  },
  srd52_lich: {
    url: '/assets/bestiary/srd52_lich.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_lich.webp',
    alt: 'Лич',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_elk: {
    url: '/assets/bestiary/srd52_elk.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_elk.webp',
    alt: 'Лось',
    objectPosition: '50% 30%',
    opacity: 1
  },
  srd52_dire_wolf: {
    url: '/assets/bestiary/srd52_dire_wolf.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_dire_wolf.webp',
    alt: 'Лютый волк',
    objectPosition: '50% 36%',
    opacity: 1
  },
  srd52_frog: {
    url: '/assets/bestiary/srd52_frog.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_frog.webp',
    alt: 'Лягушка',
    objectPosition: '50% 42%',
    opacity: 1
  },
  srd52_mage: {
    url: '/assets/bestiary/srd52_mage.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_mage.webp',
    alt: 'Маг',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_magma_mephit: {
    url: '/assets/bestiary/srd52_magma_mephit.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_magma_mephit.webp',
    alt: 'Магмовый мефит',
    objectPosition: '50% 30%',
    opacity: 1
  },
  srd52_mammoth: {
    url: '/assets/bestiary/srd52_mammoth.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_mammoth.webp',
    alt: 'Мамонт',
    objectPosition: '50% 34%',
    opacity: 1
  },
  srd52_manticore: {
    url: '/assets/bestiary/srd52_manticore.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_manticore.webp',
    alt: 'Мантикора',
    objectPosition: '50% 36%',
    opacity: 1
  },
  srd52_marilith: {
    url: '/assets/bestiary/srd52_marilith.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_marilith.webp',
    alt: 'Марилит',
    objectPosition: '50% 20%',
    opacity: 1
  },
  srd52_mastiff: {
    url: '/assets/bestiary/srd52_mastiff.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_mastiff.webp',
    alt: 'Мастиф',
    objectPosition: '50% 30%',
    opacity: 1
  },
  srd52_medusa: {
    url: '/assets/bestiary/srd52_medusa.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_medusa.webp',
    alt: 'Медуза',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_merfolk: {
    url: '/assets/bestiary/srd52_merfolk.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_merfolk.webp',
    alt: 'Мерфолк-страж',
    objectPosition: '50% 20%',
    opacity: 1
  },
  srd52_blink_dog: {
    url: '/assets/bestiary/srd52_blink_dog.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_blink_dog.webp',
    alt: 'Мерцающий пёс',
    objectPosition: '50% 30%',
    opacity: 1
  },
  srd52_mimic: {
    url: '/assets/bestiary/srd52_mimic.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_mimic.webp',
    alt: 'Мимик',
    objectPosition: '50% 38%',
    opacity: 1
  },
  srd52_minotaur: {
    url: '/assets/bestiary/srd52_minotaur.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_minotaur.webp',
    alt: 'Минотавр',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_minotaur_skeleton: {
    url: '/assets/bestiary/srd52_minotaur_skeleton.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_minotaur_skeleton.webp',
    alt: 'Минотавр-скелет',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_young_white_dragon: {
    url: '/assets/bestiary/srd52_young_white_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_young_white_dragon.webp',
    alt: 'Молодой белый дракон',
    objectPosition: '50% 42%',
    opacity: 1
  },
  srd52_young_bronze_dragon: {
    url: '/assets/bestiary/srd52_young_bronze_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_young_bronze_dragon.webp',
    alt: 'Молодой бронзовый дракон',
    objectPosition: '50% 34%',
    opacity: 1
  },
  srd52_young_green_dragon: {
    url: '/assets/bestiary/srd52_young_green_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_young_green_dragon.webp',
    alt: 'Молодой зелёный дракон',
    objectPosition: '50% 36%',
    opacity: 1
  },
  srd52_young_gold_dragon: {
    url: '/assets/bestiary/srd52_young_gold_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_young_gold_dragon.webp',
    alt: 'Молодой золотой дракон',
    objectPosition: '50% 36%',
    opacity: 1
  },
  srd52_young_red_dragon: {
    url: '/assets/bestiary/srd52_young_red_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_young_red_dragon.webp',
    alt: 'Молодой красный дракон',
    objectPosition: '50% 42%',
    opacity: 1
  },
  srd52_young_brass_dragon: {
    url: '/assets/bestiary/srd52_young_brass_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_young_brass_dragon.webp',
    alt: 'Молодой латунный дракон',
    objectPosition: '50% 38%',
    opacity: 1
  },
  srd52_young_copper_dragon: {
    url: '/assets/bestiary/srd52_young_copper_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_young_copper_dragon.webp',
    alt: 'Молодой медный дракон',
    objectPosition: '50% 34%',
    opacity: 1
  },
  srd52_young_silver_dragon: {
    url: '/assets/bestiary/srd52_young_silver_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_young_silver_dragon.webp',
    alt: 'Молодой серебряный дракон',
    objectPosition: '50% 34%',
    opacity: 1
  },
  srd52_young_blue_dragon: {
    url: '/assets/bestiary/srd52_young_blue_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_young_blue_dragon.webp',
    alt: 'Молодой синий дракон',
    objectPosition: '50% 42%',
    opacity: 1
  },
  srd52_young_black_dragon: {
    url: '/assets/bestiary/srd52_young_black_dragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_young_black_dragon.webp',
    alt: 'Молодой чёрный дракон',
    objectPosition: '50% 38%',
    opacity: 1
  },
  srd52_sea_hag: {
    url: '/assets/bestiary/srd52_sea_hag.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_sea_hag.webp',
    alt: 'Морская ведьма',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_ghast: {
    url: '/assets/bestiary/srd52_ghast.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_ghast.webp',
    alt: 'Вурдалак',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_mummy: {
    url: '/assets/bestiary/srd52_mummy.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_mummy.webp',
    alt: 'Мумия',
    objectPosition: '50% 20%',
    opacity: 1
  },
  srd52_nalfeshnee: {
    url: '/assets/bestiary/srd52_nalfeshnee.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_nalfeshnee.webp',
    alt: 'Налфешни',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_invisible_stalker: {
    url: '/assets/bestiary/srd52_invisible_stalker.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_invisible_stalker.webp',
    alt: 'Невидимый преследователь',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_rhinoceros: {
    url: '/assets/bestiary/srd52_rhinoceros.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_rhinoceros.webp',
    alt: 'Носорог',
    objectPosition: '50% 42%',
    opacity: 1
  },
  srd52_nothic: {
    url: '/assets/bestiary/srd52_nothic.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_nothic.webp',
    alt: 'Нотик',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_night_hag: {
    url: '/assets/bestiary/srd52_night_hag.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_night_hag.webp',
    alt: 'Ночная ведьма',
    objectPosition: '50% 20%',
    opacity: 1
  },
  srd52_cloud_giant: {
    url: '/assets/bestiary/srd52_cloud_giant.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_cloud_giant.webp',
    alt: 'Облачный великан',
    objectPosition: '50% 20%',
    opacity: 1
  },
  srd52_werewolf: {
    url: '/assets/bestiary/srd52_werewolf.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_werewolf.webp',
    alt: 'Оборотень-волк',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_wereboar: {
    url: '/assets/bestiary/srd52_wereboar.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_wereboar.webp',
    alt: 'Оборотень-кабан',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_wererat: {
    url: '/assets/bestiary/srd52_wererat.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_wererat.webp',
    alt: 'Оборотень-крыса',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_werebear: {
    url: '/assets/bestiary/srd52_werebear.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_werebear.webp',
    alt: 'Оборотень-медведь',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_weretiger: {
    url: '/assets/bestiary/srd52_weretiger.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_weretiger.webp',
    alt: 'Оборотень-тигр',
    objectPosition: '50% 20%',
    opacity: 1
  },
  srd52_commoner: {
    url: '/assets/bestiary/srd52_commoner.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_commoner.webp',
    alt: 'Обыватель',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_fire_giant: {
    url: '/assets/bestiary/srd52_fire_giant.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_fire_giant.webp',
    alt: 'Огненный великан',
    objectPosition: '50% 20%',
    opacity: 1
  },
  srd52_ogre: {
    url: '/assets/bestiary/srd52_ogre.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_ogre.webp',
    alt: 'Огр',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_ogre_zombie: {
    url: '/assets/bestiary/srd52_ogre_zombie.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_ogre_zombie.webp',
    alt: 'Огр-зомби',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_awakened_tree: {
    url: '/assets/bestiary/srd52_awakened_tree.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_awakened_tree.webp',
    alt: 'Оживлённое дерево',
    objectPosition: '50% 26%',
    opacity: 1
  },
  srd52_animated_armor: {
    url: '/assets/bestiary/srd52_animated_armor.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_animated_armor.webp',
    alt: 'Оживлённый доспех',
    objectPosition: '50% 20%',
    opacity: 1
  },
  srd52_awakened_shrub: {
    url: '/assets/bestiary/srd52_awakened_shrub.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_awakened_shrub.webp',
    alt: 'Оживлённый куст',
    objectPosition: '50% 34%',
    opacity: 1
  },
  srd52_deer: {
    url: '/assets/bestiary/srd52_deer.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_deer.webp',
    alt: 'Олень',
    objectPosition: '50% 32%',
    opacity: 1
  },
  srd52_oni: {
    url: '/assets/bestiary/srd52_oni.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_oni.webp',
    alt: 'Они (Огр-маг)',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_orc: {
    url: '/assets/bestiary/srd52_orc.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_orc.webp',
    alt: 'Орк',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_octopus: {
    url: '/assets/bestiary/srd52_octopus.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_octopus.webp',
    alt: 'Осьминог',
    objectPosition: '50% 36%',
    opacity: 1
  },
  srd52_otyugh: {
    url: '/assets/bestiary/srd52_otyugh.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_otyugh.webp',
    alt: 'Отьюг',
    objectPosition: '50% 32%',
    opacity: 1
  },
  srd52_hunter_shark: {
    url: '/assets/bestiary/srd52_hunter_shark.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_hunter_shark.webp',
    alt: 'Охотничья акула',
    objectPosition: '50% 42%',
    opacity: 1
  },
  srd52_ochre_jelly: {
    url: '/assets/bestiary/srd52_ochre_jelly.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_ochre_jelly.webp',
    alt: 'Охряное желе',
    objectPosition: '50% 42%',
    opacity: 1
  },
  srd52_panther: {
    url: '/assets/bestiary/srd52_panther.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_panther.webp',
    alt: 'Пантера',
    objectPosition: '50% 38%',
    opacity: 1
  },
  srd52_spider: {
    url: '/assets/bestiary/srd52_spider.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_spider.webp',
    alt: 'Паук',
    objectPosition: '50% 44%',
    opacity: 1
  },
  srd52_pegasus: {
    url: '/assets/bestiary/srd52_pegasus.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_pegasus.webp',
    alt: 'Пегас',
    objectPosition: '50% 30%',
    opacity: 1
  },
  srd52_pirate: {
    url: '/assets/bestiary/srd52_pirate.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_pirate.webp',
    alt: 'Пират',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_planetar: {
    url: '/assets/bestiary/srd52_planetar.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_planetar.webp',
    alt: 'Планетар',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_cloaker: {
    url: '/assets/bestiary/srd52_cloaker.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_cloaker.webp',
    alt: 'Плащевик (Клокер)',
    objectPosition: '50% 34%',
    opacity: 1
  },
  srd52_mummy_lord: {
    url: '/assets/bestiary/srd52_mummy_lord.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_mummy_lord.webp',
    alt: 'Повелитель мумий',
    objectPosition: '50% 20%',
    opacity: 1
  },
  srd52_acolyte: {
    url: '/assets/bestiary/srd52_acolyte.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_acolyte.webp',
    alt: 'Послушник',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_ghost: {
    url: '/assets/bestiary/srd52_ghost.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_ghost.webp',
    alt: 'Привидение',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_wraith: {
    url: '/assets/bestiary/srd52_wraith.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_wraith.webp',
    alt: 'Призрак',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_pseudodragon: {
    url: '/assets/bestiary/srd52_pseudodragon.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_pseudodragon.webp',
    alt: 'Псевдодракон',
    objectPosition: '50% 38%',
    opacity: 1
  },
  srd52_purple_worm: {
    url: '/assets/bestiary/srd52_purple_worm.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_purple_worm.webp',
    alt: 'Пурпурный червь',
    objectPosition: '50% 30%',
    opacity: 1
  },
  srd52_dust_mephit: {
    url: '/assets/bestiary/srd52_dust_mephit.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_dust_mephit.webp',
    alt: 'Пыльный мефит',
    objectPosition: '50% 32%',
    opacity: 1
  },
  srd52_scout: {
    url: '/assets/bestiary/srd52_scout.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_scout.webp',
    alt: 'Разведчик',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_rakshasa: {
    url: '/assets/bestiary/srd52_rakshasa.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_rakshasa.webp',
    alt: 'Ракшаса',
    objectPosition: '50% 20%',
    opacity: 1
  },
  srd52_remorhaz: {
    url: '/assets/bestiary/srd52_remorhaz.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_remorhaz.webp',
    alt: 'Ремораз',
    objectPosition: '50% 28%',
    opacity: 1
  },
  srd52_rust_monster: {
    url: '/assets/bestiary/srd52_rust_monster.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_rust_monster.webp',
    alt: 'Ржавник',
    objectPosition: '50% 42%',
    opacity: 1
  },
  srd52_reef_shark: {
    url: '/assets/bestiary/srd52_reef_shark.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_reef_shark.webp',
    alt: 'Рифовая акула',
    objectPosition: '50% 42%',
    opacity: 1
  },
  srd52_horned_devil: {
    url: '/assets/bestiary/srd52_horned_devil.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_horned_devil.webp',
    alt: 'Рогатый дьявол',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_roper: {
    url: '/assets/bestiary/srd52_roper.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_roper.webp',
    alt: 'Ропер',
    objectPosition: '50% 34%',
    opacity: 1
  },
  srd52_roc: {
    url: '/assets/bestiary/srd52_roc.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_roc.webp',
    alt: 'Рух',
    objectPosition: '50% 32%',
    opacity: 1
  },
  srd52_knight: {
    url: '/assets/bestiary/srd52_knight.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_knight.webp',
    alt: 'Рыцарь',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_death_knight: {
    url: '/assets/bestiary/srd52_death_knight.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_death_knight.webp',
    alt: 'Рыцарь смерти',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_saber_toothed_tiger: {
    url: '/assets/bestiary/srd52_saber_toothed_tiger.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_saber_toothed_tiger.webp',
    alt: 'Саблезубый тигр',
    objectPosition: '50% 38%',
    opacity: 1
  },
  srd52_salamander: {
    url: '/assets/bestiary/srd52_salamander.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_salamander.webp',
    alt: 'Саламандра',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_satyr: {
    url: '/assets/bestiary/srd52_satyr.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_satyr.webp',
    alt: 'Сатир',
    objectPosition: '50% 20%',
    opacity: 1
  },
  srd52_sahuagin: {
    url: '/assets/bestiary/srd52_sahuagin.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_sahuagin.webp',
    alt: 'Сахуагин-воин',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_gray_ooze: {
    url: '/assets/bestiary/srd52_gray_ooze.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_gray_ooze.webp',
    alt: 'Серая слизь',
    objectPosition: '50% 52%',
    opacity: 1
  },
  srd52_skeleton: {
    url: '/assets/bestiary/srd52_skeleton.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_skeleton.webp',
    alt: 'Скелет',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_scorpion: {
    url: '/assets/bestiary/srd52_scorpion.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_scorpion.webp',
    alt: 'Скорпион',
    objectPosition: '50% 42%',
    opacity: 1
  },
  srd52_elephant: {
    url: '/assets/bestiary/srd52_elephant.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_elephant.webp',
    alt: 'Слон',
    objectPosition: '50% 34%',
    opacity: 1
  },
  srd52_owl: {
    url: '/assets/bestiary/srd52_owl.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_owl.webp',
    alt: 'Сова',
    objectPosition: '50% 30%',
    opacity: 1
  },
  srd52_owlbear: {
    url: '/assets/bestiary/srd52_owlbear.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_owlbear.webp',
    alt: 'Совомедведь',
    objectPosition: '50% 30%',
    opacity: 1
  },
  srd52_solar: {
    url: '/assets/bestiary/srd52_solar.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_solar.webp',
    alt: 'Солар',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_fire_elemental: {
    url: '/assets/bestiary/srd52_fire_elemental.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_fire_elemental.webp',
    alt: 'Огненный элементаль',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_specter: {
    url: '/assets/bestiary/srd52_specter.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_specter.webp',
    alt: 'Спектр',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_sprite: {
    url: '/assets/bestiary/srd52_sprite.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_sprite.webp',
    alt: 'Спрайт',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_guard: {
    url: '/assets/bestiary/srd52_guard.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_guard.webp',
    alt: 'Стражник',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_gelatinous_cube: {
    url: '/assets/bestiary/srd52_gelatinous_cube.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_gelatinous_cube.webp',
    alt: 'Студенистый куб',
    objectPosition: '50% 48%',
    opacity: 1
  },
  srd52_incubus_succubus: {
    url: '/assets/bestiary/srd52_incubus_succubus.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_incubus_succubus.webp',
    alt: 'Суккуб / Инкуб',
    objectPosition: '50% 20%',
    opacity: 1
  },
  srd52_tarrasque: {
    url: '/assets/bestiary/srd52_tarrasque.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_tarrasque.webp',
    alt: 'Тарраск',
    objectPosition: '50% 34%',
    opacity: 1
  },
  srd52_shadow: {
    url: '/assets/bestiary/srd52_shadow.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_shadow.webp',
    alt: 'Тень',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_tiger: {
    url: '/assets/bestiary/srd52_tiger.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_tiger.webp',
    alt: 'Тигр',
    objectPosition: '50% 36%',
    opacity: 1
  },
  srd52_tyrannosaurus: {
    url: '/assets/bestiary/srd52_tyrannosaurus.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_tyrannosaurus.webp',
    alt: 'Тираннозавр Рекс',
    objectPosition: '50% 30%',
    opacity: 1
  },
  srd52_treant: {
    url: '/assets/bestiary/srd52_treant.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_treant.webp',
    alt: 'Трент (Энт)',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_triceratops: {
    url: '/assets/bestiary/srd52_triceratops.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_triceratops.webp',
    alt: 'Трицератопс',
    objectPosition: '50% 42%',
    opacity: 1
  },
  srd52_troll: {
    url: '/assets/bestiary/srd52_troll.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_troll.webp',
    alt: 'Тролль',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_assassin: {
    url: '/assets/bestiary/srd52_assassin.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_assassin.webp',
    alt: 'Убийца (Ассасин)',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_wight: {
    url: '/assets/bestiary/srd52_wight.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_wight.webp',
    alt: 'Умертвие',
    objectPosition: '50% 20%',
    opacity: 1
  },
  srd52_mage_apprentice: {
    url: '/assets/bestiary/srd52_mage_apprentice.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_mage_apprentice.webp',
    alt: 'Ученик мага',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_phase_spider: {
    url: '/assets/bestiary/srd52_phase_spider.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_phase_spider.webp',
    alt: 'Фазовый паук',
    objectPosition: '50% 42%',
    opacity: 1
  },
  srd52_shield_guardian: {
    url: '/assets/bestiary/srd52_shield_guardian.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_shield_guardian.webp',
    alt: 'Щитоносец',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_storm_giant: {
    url: '/assets/bestiary/srd52_storm_giant.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_storm_giant.webp',
    alt: 'Штормовой великан',
    objectPosition: '50% 20%',
    opacity: 1
  },
  srd52_spy: {
    url: '/assets/bestiary/srd52_spy.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_spy.webp',
    alt: 'Шпион',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_spined_devil: {
    url: '/assets/bestiary/srd52_spined_devil.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_spined_devil.webp',
    alt: 'Игольчатый дьявол',
    objectPosition: '50% 26%',
    opacity: 1
  },
  srd52_chuul: {
    url: '/assets/bestiary/srd52_chuul.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_chuul.webp',
    alt: 'Чуул',
    objectPosition: '50% 34%',
    opacity: 1
  },
  srd52_black_pudding: {
    url: '/assets/bestiary/srd52_black_pudding.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_black_pudding.webp',
    alt: 'Чёрный пудинг',
    objectPosition: '50% 44%',
    opacity: 1
  },
  srd52_black_bear: {
    url: '/assets/bestiary/srd52_black_bear.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_black_bear.webp',
    alt: 'Чёрный медведь',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_cyclops: {
    url: '/assets/bestiary/srd52_cyclops.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_cyclops.webp',
    alt: 'Циклоп',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_chain_devil: {
    url: '/assets/bestiary/srd52_chain_devil.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_chain_devil.webp',
    alt: 'Цепной дьявол',
    objectPosition: '50% 20%',
    opacity: 1
  },
  srd52_hill_giant: {
    url: '/assets/bestiary/srd52_hill_giant.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_hill_giant.webp',
    alt: 'Холмовой великан',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_hobgoblin_captain: {
    url: '/assets/bestiary/srd52_hobgoblin_captain.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_hobgoblin_captain.webp',
    alt: 'Хобгоблин-капитан',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_hobgoblin: {
    url: '/assets/bestiary/srd52_hobgoblin.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_hobgoblin.webp',
    alt: 'Хобгоблин-воин',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_poisonous_snake: {
    url: '/assets/bestiary/srd52_poisonous_snake.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_poisonous_snake.webp',
    alt: 'Ядовитая змея',
    objectPosition: '50% 28%',
    opacity: 1
  },
  srd52_erinyes: {
    url: '/assets/bestiary/srd52_erinyes.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_erinyes.webp',
    alt: 'Эриния',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_ettin: {
    url: '/assets/bestiary/srd52_ettin.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_ettin.webp',
    alt: 'Эттин',
    objectPosition: '50% 24%',
    opacity: 1
  },
  srd52_hawk: {
    url: '/assets/bestiary/srd52_hawk.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_hawk.webp',
    alt: 'Ястреб',
    objectPosition: '50% 22%',
    opacity: 1
  },
  srd52_chimera: {
    url: '/assets/bestiary/srd52_chimera.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_chimera.webp',
    alt: 'Химера',
    objectPosition: '50% 36%',
    opacity: 1
  },
  srd52_violet_fungus: {
    url: '/assets/bestiary/srd52_violet_fungus.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_violet_fungus.webp',
    alt: 'Фиолетовый гриб',
    objectPosition: '50% 34%',
    opacity: 1
  },
  srd52_hezrou: {
    url: '/assets/bestiary/srd52_hezrou.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_hezrou.webp',
    alt: 'Хезру',
    objectPosition: '50% 28%',
    opacity: 1
  },
  srd52_cultist_fanatic: {
    url: '/assets/bestiary/srd52_cultist_fanatic.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_cultist_fanatic.webp',
    alt: 'Фанатик культа',
    objectPosition: '50% 18%',
    opacity: 1
  },
  srd52_lizardfolk: {
    url: '/assets/bestiary/srd52_lizardfolk.webp',
    thumbUrl: '/assets/bestiary/thumbs/srd52_lizardfolk.webp',
    alt: 'Ящеролюд',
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

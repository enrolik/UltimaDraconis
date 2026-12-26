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

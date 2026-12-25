// Right-edge seamless-mist artwork for all 21 Compendium Class detail pages.
// To update or add a class portrait, change its entry by class ID below.
// Set `cropLeftPct` > 0 only if a source image has a baked-in margin on the left.

export const CLASS_ARTWORK = {
  class_barbarian: {
    url: '/assets/aistudio/_______ed0bb996.jpeg',
    alt: 'Варвар',
    objectPosition: '50% 14%',
    cropLeftPct: 0,
    opacity: 0.92
  },
  class_bard: {
    url: '/assets/aistudio/_____47665a94.jpeg',
    alt: 'Бард',
    objectPosition: '50% 16%',
    cropLeftPct: 0,
    opacity: 0.92
  },
  class_cleric: {
    url: '/assets/aistudio/_____b1a58047.jpeg',
    alt: 'Жрец',
    objectPosition: '50% 14%',
    cropLeftPct: 0,
    opacity: 0.92
  },
  class_druid: {
    url: '/assets/aistudio/______ad2a66e2.jpeg',
    alt: 'Друид',
    objectPosition: '50% 14%',
    cropLeftPct: 0,
    opacity: 0.92
  },
  class_fighter: {
    url: '/assets/aistudio/_____781f9ba2.jpeg',
    alt: 'Воин',
    objectPosition: '50% 14%',
    cropLeftPct: 0,
    opacity: 0.92
  },
  class_monk: {
    url: '/assets/aistudio/______8e7fb942.jpeg',
    alt: 'Монах',
    objectPosition: '50% 14%',
    cropLeftPct: 0,
    opacity: 0.92
  },
  class_paladin: {
    url: '/assets/aistudio/________8d6f89e5.jpeg',
    alt: 'Паладин',
    objectPosition: '50% 14%',
    cropLeftPct: 0,
    opacity: 0.92
  },
  class_ranger: {
    url: '/assets/aistudio/_________2a4a94c6.jpeg',
    alt: 'Следопыт',
    objectPosition: '50% 14%',
    cropLeftPct: 0,
    opacity: 0.92
  },
  class_rogue: {
    url: '/assets/aistudio/_____28bc4f76.jpeg',
    alt: 'Плут',
    objectPosition: '50% 14%',
    cropLeftPct: 0,
    opacity: 0.92
  },
  class_sorcerer: {
    url: '/assets/aistudio/________2a418409.jpeg',
    alt: 'Чародей',
    objectPosition: '50% 14%',
    cropLeftPct: 0,
    opacity: 0.92
  },
  class_warlock: {
    url: '/assets/aistudio/_______73a8cf45.jpeg',
    alt: 'Колдун',
    objectPosition: '50% 14%',
    cropLeftPct: 0,
    opacity: 0.92
  },
  class_wizard: {
    url: '/assets/aistudio/__________f9f43aef.jpeg',
    alt: 'Волшебник',
    objectPosition: '50% 14%',
    cropLeftPct: 0,
    opacity: 0.92
  },
  class_artificer: {
    url: '/assets/aistudio/_____________38ed1604.jpeg',
    alt: 'Изобретатель',
    objectPosition: '50% 18%',
    cropLeftPct: 0,
    opacity: 0.92
  },
  class_blood_hunter: {
    url: '/assets/aistudio/_________________4d9e58bf.jpeg',
    alt: 'Охотник на крови',
    objectPosition: '50% 14%',
    cropLeftPct: 0,
    opacity: 0.92
  },
  class_mystic: {
    url: '/assets/aistudio/_______6c45fbd2.jpeg',
    alt: 'Мистик',
    objectPosition: '50% 14%',
    cropLeftPct: 0,
    opacity: 0.92
  },
  class_pugilist: {
    url: '/assets/aistudio/_________7dfec6ad.jpeg',
    alt: 'Кулачник',
    objectPosition: '50% 14%',
    cropLeftPct: 0,
    opacity: 0.92
  },
  class_magus: {
    url: '/assets/aistudio/______908d5f8e.jpeg',
    alt: 'Магус',
    objectPosition: '50% 14%',
    cropLeftPct: 0,
    opacity: 0.92
  },
  class_savant: {
    url: '/assets/aistudio/_______dd192ee2.jpeg',
    alt: 'Савант',
    objectPosition: '50% 14%',
    cropLeftPct: 0,
    opacity: 0.92
  },
  class_alchemist: {
    url: '/assets/aistudio/________b4317b4f.jpeg',
    alt: 'Алхимик',
    objectPosition: '50% 14%',
    cropLeftPct: 0,
    opacity: 0.92
  },
  class_shaman: {
    url: '/assets/aistudio/______0f7cd9cb.jpeg',
    alt: 'Шаман',
    objectPosition: '50% 14%',
    cropLeftPct: 0,
    opacity: 0.92
  },
  class_warlord: {
    url: '/assets/aistudio/_____________032820b8.jpeg',
    alt: 'Военачальник',
    objectPosition: '50% 14%',
    cropLeftPct: 0,
    opacity: 0.92
  }
};

export function getClassArtwork(classId) {
  if (!classId) return null;
  return CLASS_ARTWORK[classId] || null;
}

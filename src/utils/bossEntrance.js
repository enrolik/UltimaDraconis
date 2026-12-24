export const BOSS_ENTRANCE_DURATION_MS = 6600;

export const DEFAULT_BOSS_ENTRANCE_CONFIG = {
  primaryColor: '#fbbf24',
  secondaryColor: '#e11d48',
  shape: 'star',
  effectCount: 3,
  subtitle: 'Появление'
};

export const BOSS_SHAPE_OPTIONS = [
  { id: 'star', label: 'Звезда' },
  { id: 'runes', label: 'Руны' },
  { id: 'wings', label: 'Крылья' },
  { id: 'abyss', label: 'Бездна' },
  { id: 'crown', label: 'Сияние' },
  { id: 'shards', label: 'Осколки' },
  { id: 'sand', label: 'Печать' },
  { id: 'quake', label: 'Разлом' }
];

export const BOSS_COLOR_PRESETS = [
  { id: 'imperial', label: 'Империя', primary: '#fbbf24', secondary: '#e11d48' },
  { id: 'flame', label: 'Пламя', primary: '#fb923c', secondary: '#dc2626' },
  { id: 'frost', label: 'Мороз', primary: '#e0f2fe', secondary: '#38bdf8' },
  { id: 'storm', label: 'Буря', primary: '#fde047', secondary: '#2563eb' },
  { id: 'necrotic', label: 'Некротика', primary: '#a3e635', secondary: '#7e22ce' },
  { id: 'venom', label: 'Яд', primary: '#4ade80', secondary: '#065f46' },
  { id: 'acid', label: 'Кислота', primary: '#bef264', secondary: '#1f2937' },
  { id: 'radiant', label: 'Небеса', primary: '#fef3c7', secondary: '#60a5fa' },
  { id: 'abyss', label: 'Пучина', primary: '#2dd4bf', secondary: '#0f766e' },
  { id: 'blood', label: 'Кровь', primary: '#cbd5e1', secondary: '#991b1b' },
  { id: 'sand', label: 'Пески', primary: '#fcd34d', secondary: '#92400e' },
  { id: 'void', label: 'Сумрак', primary: '#c4b5fd', secondary: '#4c1d95' }
];

export const LEGENDARY_BOSS_PRESETS = {
  // Abyss & Deep Sea
  srd52_aboleth: {
    primaryColor: '#2dd4bf',
    secondaryColor: '#6d28d9',
    shape: 'abyss',
    effectCount: 4,
    subtitle: 'Владыка глубин'
  },
  srd52_kraken: {
    primaryColor: '#38bdf8',
    secondaryColor: '#0f4c5c',
    shape: 'abyss',
    effectCount: 5,
    subtitle: 'Ужас пучины'
  },

  // Celestial, Sphinx & Sacred
  srd52_androsphinx: {
    primaryColor: '#fbbf24',
    secondaryColor: '#2563eb',
    shape: 'sand',
    effectCount: 4,
    subtitle: 'Страж тайн'
  },
  srd52_solar: {
    primaryColor: '#fef9c3',
    secondaryColor: '#f59e0b',
    shape: 'crown',
    effectCount: 5,
    subtitle: 'Глас небес'
  },
  srd52_unicorn: {
    primaryColor: '#f5d0fe',
    secondaryColor: '#fde68a',
    shape: 'crown',
    effectCount: 3,
    subtitle: 'Благословение рощи'
  },

  // Undead
  srd52_vampire: {
    primaryColor: '#e2e8f0',
    secondaryColor: '#9f1239',
    shape: 'wings',
    effectCount: 3,
    subtitle: 'Владыка ночи'
  },
  srd52_demilich: {
    primaryColor: '#6ee7b7',
    secondaryColor: '#4c1d95',
    shape: 'runes',
    effectCount: 4,
    subtitle: 'Пожиратель душ'
  },
  srd52_lich: {
    primaryColor: '#a3e635',
    secondaryColor: '#6b21a8',
    shape: 'runes',
    effectCount: 5,
    subtitle: 'Повелитель нежити'
  },
  srd52_mummy_lord: {
    primaryColor: '#fcd34d',
    secondaryColor: '#78350f',
    shape: 'sand',
    effectCount: 4,
    subtitle: 'Проклятие гробницы'
  },

  // Apocalypse
  srd52_tarrasque: {
    primaryColor: '#fb923c',
    secondaryColor: '#7f1d1d',
    shape: 'quake',
    effectCount: 5,
    subtitle: 'Вестник конца'
  },

  // Adult Chromatic Dragons
  srd52_adult_white_dragon: {
    primaryColor: '#e0f2fe',
    secondaryColor: '#7dd3fc',
    shape: 'shards',
    effectCount: 3,
    subtitle: 'Ледяное дыхание'
  },
  srd52_adult_black_dragon: {
    primaryColor: '#a3e635',
    secondaryColor: '#1e293b',
    shape: 'quake',
    effectCount: 3,
    subtitle: 'Дыхание болот'
  },
  srd52_adult_green_dragon: {
    primaryColor: '#4ade80',
    secondaryColor: '#14532d',
    shape: 'wings',
    effectCount: 3,
    subtitle: 'Ядовитый шёпот'
  },
  srd52_adult_blue_dragon: {
    primaryColor: '#93c5fd',
    secondaryColor: '#1d4ed8',
    shape: 'quake',
    effectCount: 4,
    subtitle: 'Гром пустыни'
  },
  srd52_adult_red_dragon: {
    primaryColor: '#fb923c',
    secondaryColor: '#dc2626',
    shape: 'wings',
    effectCount: 4,
    subtitle: 'Ярость огня'
  },

  // Adult Metallic Dragons
  srd52_adult_brass_dragon: {
    primaryColor: '#fcd34d',
    secondaryColor: '#b45309',
    shape: 'sand',
    effectCount: 3,
    subtitle: 'Песни пустыни'
  },
  srd52_adult_copper_dragon: {
    primaryColor: '#f59e0b',
    secondaryColor: '#0d9488',
    shape: 'wings',
    effectCount: 3,
    subtitle: 'Искра озорства'
  },
  srd52_adult_bronze_dragon: {
    primaryColor: '#d97706',
    secondaryColor: '#0284c7',
    shape: 'wings',
    effectCount: 3,
    subtitle: 'Буря побережья'
  },
  srd52_adult_silver_dragon: {
    primaryColor: '#f1f5f9',
    secondaryColor: '#64748b',
    shape: 'shards',
    effectCount: 3,
    subtitle: 'Холод небес'
  },
  srd52_adult_gold_dragon: {
    primaryColor: '#fde68a',
    secondaryColor: '#d97706',
    shape: 'crown',
    effectCount: 3,
    subtitle: 'Пламя доблести'
  },

  // Ancient Chromatic Dragons
  srd52_ancient_white_dragon: {
    primaryColor: '#f0f9ff',
    secondaryColor: '#0ea5e9',
    shape: 'shards',
    effectCount: 5,
    subtitle: 'Древний мороз'
  },
  srd52_ancient_black_dragon: {
    primaryColor: '#bef264',
    secondaryColor: '#0f172a',
    shape: 'abyss',
    effectCount: 5,
    subtitle: 'Древняя скверна'
  },
  srd52_ancient_green_dragon: {
    primaryColor: '#86efac',
    secondaryColor: '#064e3b',
    shape: 'wings',
    effectCount: 5,
    subtitle: 'Древний яд'
  },
  srd52_ancient_blue_dragon: {
    primaryColor: '#fef08a',
    secondaryColor: '#1e40af',
    shape: 'quake',
    effectCount: 5,
    subtitle: 'Древний гром'
  },
  srd52_ancient_red_dragon: {
    primaryColor: '#fde047',
    secondaryColor: '#b91c1c',
    shape: 'wings',
    effectCount: 5,
    subtitle: 'Древнее пламя'
  },

  // Ancient Metallic Dragons
  srd52_ancient_brass_dragon: {
    primaryColor: '#fde68a',
    secondaryColor: '#c2410c',
    shape: 'sand',
    effectCount: 5,
    subtitle: 'Древний зной'
  },
  srd52_ancient_copper_dragon: {
    primaryColor: '#fbbf24',
    secondaryColor: '#0f766e',
    shape: 'runes',
    effectCount: 5,
    subtitle: 'Древняя медь'
  },
  srd52_ancient_bronze_dragon: {
    primaryColor: '#f59e0b',
    secondaryColor: '#0369a1',
    shape: 'wings',
    effectCount: 5,
    subtitle: 'Древняя буря'
  },
  srd52_ancient_silver_dragon: {
    primaryColor: '#e2e8f0',
    secondaryColor: '#4f46e5',
    shape: 'shards',
    effectCount: 5,
    subtitle: 'Древнее серебро'
  },
  srd52_ancient_gold_dragon: {
    primaryColor: '#fffbeb',
    secondaryColor: '#eab308',
    shape: 'crown',
    effectCount: 5,
    subtitle: 'Древнее величие'
  }
};

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const VALID_SHAPES = new Set(BOSS_SHAPE_OPTIONS.map((s) => s.id));

export function hexToRgba(hex, alpha = 1) {
  const safe = HEX_RE.test(String(hex || '')) ? String(hex) : '#fbbf24';
  const r = parseInt(safe.slice(1, 3), 16);
  const g = parseInt(safe.slice(3, 5), 16);
  const b = parseInt(safe.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

export function normalizeBossEntranceConfig(raw, fallback = DEFAULT_BOSS_ENTRANCE_CONFIG) {
  const base = fallback || DEFAULT_BOSS_ENTRANCE_CONFIG;
  if (!raw || typeof raw !== 'object') {
    return { ...base };
  }
  const primaryColor = HEX_RE.test(String(raw.primaryColor || ''))
    ? String(raw.primaryColor)
    : base.primaryColor;
  const secondaryColor = HEX_RE.test(String(raw.secondaryColor || ''))
    ? String(raw.secondaryColor)
    : base.secondaryColor;
  const shape = VALID_SHAPES.has(raw.shape) ? raw.shape : base.shape;
  const rawCount = Number(raw.effectCount);
  const effectCount = Number.isFinite(rawCount)
    ? Math.max(1, Math.min(5, Math.round(rawCount)))
    : base.effectCount;
  const subtitle =
    typeof raw.subtitle === 'string' && raw.subtitle.trim()
      ? raw.subtitle.trim().slice(0, 32)
      : base.subtitle;
  return { primaryColor, secondaryColor, shape, effectCount, subtitle };
}

export function getLegendaryPresetForMonster(monsterId, fallbackName = '') {
  if (monsterId && LEGENDARY_BOSS_PRESETS[monsterId]) {
    return LEGENDARY_BOSS_PRESETS[monsterId];
  }
  const cleanName = String(fallbackName || '').trim().toLowerCase();
  if (!cleanName) return null;
  if (cleanName.includes('тарраск')) return LEGENDARY_BOSS_PRESETS.srd52_tarrasque;
  if (cleanName.includes('кракен')) return LEGENDARY_BOSS_PRESETS.srd52_kraken;
  if (cleanName.includes('аболет')) return LEGENDARY_BOSS_PRESETS.srd52_aboleth;
  if (cleanName.includes('андросфинкс')) return LEGENDARY_BOSS_PRESETS.srd52_androsphinx;
  if (cleanName.includes('солар')) return LEGENDARY_BOSS_PRESETS.srd52_solar;
  if (cleanName.includes('единорог')) return LEGENDARY_BOSS_PRESETS.srd52_unicorn;
  if (cleanName.includes('вампир')) return LEGENDARY_BOSS_PRESETS.srd52_vampire;
  if (cleanName.includes('демилич')) return LEGENDARY_BOSS_PRESETS.srd52_demilich;
  if (cleanName.includes('лич')) return LEGENDARY_BOSS_PRESETS.srd52_lich;
  if (cleanName.includes('повелитель мумий')) return LEGENDARY_BOSS_PRESETS.srd52_mummy_lord;
  const isAncient = cleanName.includes('древний');
  if (cleanName.includes('красный дракон'))
    return isAncient ? LEGENDARY_BOSS_PRESETS.srd52_ancient_red_dragon : LEGENDARY_BOSS_PRESETS.srd52_adult_red_dragon;
  if (cleanName.includes('белый дракон'))
    return isAncient ? LEGENDARY_BOSS_PRESETS.srd52_ancient_white_dragon : LEGENDARY_BOSS_PRESETS.srd52_adult_white_dragon;
  if (cleanName.includes('чёрный дракон') || cleanName.includes('черный дракон'))
    return isAncient ? LEGENDARY_BOSS_PRESETS.srd52_ancient_black_dragon : LEGENDARY_BOSS_PRESETS.srd52_adult_black_dragon;
  if (cleanName.includes('зелёный дракон') || cleanName.includes('зеленый дракон'))
    return isAncient ? LEGENDARY_BOSS_PRESETS.srd52_ancient_green_dragon : LEGENDARY_BOSS_PRESETS.srd52_adult_green_dragon;
  if (cleanName.includes('синий дракон'))
    return isAncient ? LEGENDARY_BOSS_PRESETS.srd52_ancient_blue_dragon : LEGENDARY_BOSS_PRESETS.srd52_adult_blue_dragon;
  if (cleanName.includes('золотой дракон'))
    return isAncient ? LEGENDARY_BOSS_PRESETS.srd52_ancient_gold_dragon : LEGENDARY_BOSS_PRESETS.srd52_adult_gold_dragon;
  if (cleanName.includes('серебряный дракон'))
    return isAncient ? LEGENDARY_BOSS_PRESETS.srd52_ancient_silver_dragon : LEGENDARY_BOSS_PRESETS.srd52_adult_silver_dragon;
  if (cleanName.includes('бронзовый дракон'))
    return isAncient ? LEGENDARY_BOSS_PRESETS.srd52_ancient_bronze_dragon : LEGENDARY_BOSS_PRESETS.srd52_adult_bronze_dragon;
  if (cleanName.includes('латунный дракон'))
    return isAncient ? LEGENDARY_BOSS_PRESETS.srd52_ancient_brass_dragon : LEGENDARY_BOSS_PRESETS.srd52_adult_brass_dragon;
  if (cleanName.includes('медный дракон'))
    return isAncient ? LEGENDARY_BOSS_PRESETS.srd52_ancient_copper_dragon : LEGENDARY_BOSS_PRESETS.srd52_adult_copper_dragon;
  return null;
}

export function resolveBossEntranceConfig(token) {
  const preset = getLegendaryPresetForMonster(
    token?.monsterId || token?.statblock?.monsterId,
    token?.name
  );
  const base = preset || DEFAULT_BOSS_ENTRANCE_CONFIG;
  if (token?.bossEntranceConfig && typeof token.bossEntranceConfig === 'object') {
    return normalizeBossEntranceConfig(token.bossEntranceConfig, base);
  }
  if (token?.statblock?.bossEntranceConfig && typeof token.statblock.bossEntranceConfig === 'object') {
    return normalizeBossEntranceConfig(token.statblock.bossEntranceConfig, base);
  }
  return normalizeBossEntranceConfig(null, base);
}

export function shouldUseBossEntrance(token) {
  if (!token || token.type !== 'enemy') return false;
  if (typeof token.bossEntrance === 'boolean') return token.bossEntrance;
  return Number(token.statblock?.legendaryActionsMax) > 0;
}

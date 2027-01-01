export const DEFAULT_WEATHER_CONFIG = {
  night: {
    enabled: false,
    intensity: 0.55 // 0 = ранний вечер, 1 = поздняя ночь
  },
  clouds: {
    enabled: false,
    speedCellsPerMin: 10, // скорость в клетках в минуту
    directionDeg: 115, // направление движения (0 = север/вверх, 90 = восток/вправо)
    density: 0.55,
    size: 1.0,
    softness: 0.65
  },
  wind: {
    enabled: false,
    directionDeg: 115,
    strength: 0.55,
    gusts: 0.45,
    streaksEnabled: true,
    streaksCount: 0.5,
    streaksLength: 0.55,
    streaksOpacity: 0.45,
    dustEnabled: true,
    dustCount: 0.45,
    dustSize: 0.45,
    dustColorPreset: 'normal', // 'normal' | 'sand'
    leavesEnabled: true,
    leavesCount: 0.35,
    leavesSize: 0.5,
    leavesPreset: 'autumn' // 'autumn' | 'summer' | 'mix'
  },
  rain: {
    enabled: false,
    strength: 0.6,
    dropSize: 0.5,
    splashes: 0.55,
    wetGround: 0.5,
    puddles: 0.45,
    haze: 0.4,
    lightning: 0.25,
    puddleZones: [] // [{ id, x, y, r }]
  },
  snow: {
    enabled: false,
    strength: 0.5, // 0 = еле идёт, 1 = снегопад
    count: 0.55,
    size: 0.5
  },
  fog: {
    enabled: false,
    density: 0.55
  }
};

export const LEAF_COLOR_PRESETS = [
  { id: 'autumn', label: 'Осенний' },
  { id: 'summer', label: 'Летний' },
  { id: 'mix', label: 'Смесь' }
];

export const DUST_COLOR_PRESETS = [
  { id: 'normal', label: 'Обычная' },
  { id: 'sand', label: 'Песчаная' }
];

export const WEATHER_PRESETS = {
  night: [
    { id: 'evening', label: 'Ранний вечер', values: { intensity: 0.18 } },
    { id: 'dusk', label: 'Сумерки', values: { intensity: 0.48 } },
    { id: 'midnight', label: 'Полночь', values: { intensity: 0.78 } },
    { id: 'pitch', label: 'Кромешная', values: { intensity: 1.0 } }
  ],
  clouds: [
    { id: 'light', label: 'Лёгкие', values: { speedCellsPerMin: 6, density: 0.3, size: 1.15, softness: 0.8 } },
    { id: 'partly', label: 'Переменные', values: { speedCellsPerMin: 12, density: 0.55, size: 1.0, softness: 0.65 } },
    { id: 'overcast', label: 'Пасмурно', values: { speedCellsPerMin: 18, density: 0.82, size: 1.35, softness: 0.55 } },
    { id: 'storm_clouds', label: 'Грозовые', values: { speedCellsPerMin: 34, density: 0.96, size: 1.6, softness: 0.42 } }
  ],
  wind: [
    {
      id: 'breeze',
      label: 'Бриз',
      values: {
        strength: 0.22,
        gusts: 0.2,
        streaksCount: 0.25,
        streaksLength: 0.35,
        streaksOpacity: 0.28,
        dustEnabled: true,
        dustCount: 0.15,
        dustColorPreset: 'normal',
        leavesEnabled: true,
        leavesCount: 0.2
      }
    },
    {
      id: 'fresh',
      label: 'Свежий',
      values: {
        strength: 0.52,
        gusts: 0.45,
        streaksCount: 0.55,
        streaksLength: 0.55,
        streaksOpacity: 0.45,
        dustEnabled: true,
        dustCount: 0.35,
        dustColorPreset: 'normal',
        leavesEnabled: true,
        leavesCount: 0.45
      }
    },
    {
      id: 'gale',
      label: 'Ураган',
      values: {
        strength: 0.92,
        gusts: 0.85,
        streaksCount: 0.9,
        streaksLength: 0.85,
        streaksOpacity: 0.72,
        dustEnabled: true,
        dustCount: 0.55,
        dustColorPreset: 'normal',
        leavesEnabled: true,
        leavesCount: 0.85
      }
    },
    {
      id: 'sandstorm',
      label: 'Песчаная буря',
      values: {
        strength: 0.95,
        gusts: 0.88,
        streaksCount: 0.72,
        streaksLength: 0.8,
        streaksOpacity: 0.55,
        dustEnabled: true,
        dustCount: 1.0,
        dustSize: 0.65,
        dustColorPreset: 'sand',
        leavesEnabled: false
      }
    }
  ],
  rain: [
    {
      id: 'summer',
      label: 'Летний',
      values: { strength: 0.14, dropSize: 0.35, splashes: 0.35, wetGround: 0.25, puddles: 0.18, haze: 0.12, lightning: 0 }
    },
    {
      id: 'rain',
      label: 'Дождь',
      values: { strength: 0.48, dropSize: 0.5, splashes: 0.55, wetGround: 0.55, puddles: 0.45, haze: 0.35, lightning: 0.1 }
    },
    {
      id: 'downpour',
      label: 'Ливень',
      values: { strength: 0.82, dropSize: 0.72, splashes: 0.8, wetGround: 0.82, puddles: 0.75, haze: 0.65, lightning: 0.38 }
    },
    {
      id: 'storm',
      label: 'Шторм',
      values: { strength: 1.0, dropSize: 0.88, splashes: 1.0, wetGround: 0.95, puddles: 0.92, haze: 0.88, lightning: 0.88 }
    }
  ],
  snow: [
    { id: 'flurries', label: 'Еле идёт', values: { strength: 0.08, count: 0.35, size: 0.45 } },
    { id: 'light_snow', label: 'Снежок', values: { strength: 0.42, count: 0.58, size: 0.55 } },
    { id: 'snowfall', label: 'Снегопад', values: { strength: 0.78, count: 0.85, size: 0.7 } },
    { id: 'blizzard', label: 'Метель', values: { strength: 1.0, count: 1.0, size: 0.8 } }
  ],
  fog: [
    { id: 'mist', label: 'Дымка', values: { density: 0.25 } },
    { id: 'morning', label: 'Утренний', values: { density: 0.52 } },
    { id: 'thick', label: 'Густой', values: { density: 0.8 } },
    { id: 'hedgehog', label: 'Непроглядный', values: { density: 1.0 } }
  ]
};

const clamp01 = (v, fallback = 0.5) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, n));
};

const clampRange = (v, min, max, fallback) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
};

export function normalizeWeatherConfig(rawConfig, legacyType = 'none', legacyIntensity = 0.65) {
  const d = DEFAULT_WEATHER_CONFIG;
  const src = rawConfig && typeof rawConfig === 'object' ? rawConfig : null;

  const base = {
    night: {
      enabled: Boolean(src?.night?.enabled),
      intensity: clamp01(src?.night?.intensity, d.night.intensity)
    },
    clouds: {
      enabled: Boolean(src?.clouds?.enabled),
      speedCellsPerMin: clampRange(src?.clouds?.speedCellsPerMin, 0, 60, d.clouds.speedCellsPerMin),
      directionDeg: ((Number(src?.clouds?.directionDeg ?? d.clouds.directionDeg) % 360) + 360) % 360,
      density: clamp01(src?.clouds?.density, d.clouds.density),
      size: clampRange(src?.clouds?.size, 0.35, 2.5, d.clouds.size),
      softness: clamp01(src?.clouds?.softness, d.clouds.softness)
    },
    wind: {
      enabled: Boolean(src?.wind?.enabled),
      directionDeg: ((Number(src?.wind?.directionDeg ?? d.wind.directionDeg) % 360) + 360) % 360,
      strength: clamp01(src?.wind?.strength, d.wind.strength),
      gusts: clamp01(src?.wind?.gusts, d.wind.gusts),
      streaksEnabled: src?.wind?.streaksEnabled !== false,
      streaksCount: clamp01(src?.wind?.streaksCount, d.wind.streaksCount),
      streaksLength: clamp01(src?.wind?.streaksLength, d.wind.streaksLength),
      streaksOpacity: clamp01(src?.wind?.streaksOpacity, d.wind.streaksOpacity),
      dustEnabled: src?.wind?.dustEnabled !== false,
      dustCount: clamp01(src?.wind?.dustCount, d.wind.dustCount),
      dustSize: clamp01(src?.wind?.dustSize, d.wind.dustSize),
      dustColorPreset: ['normal', 'sand'].includes(src?.wind?.dustColorPreset)
        ? src.wind.dustColorPreset
        : d.wind.dustColorPreset,
      leavesEnabled: src?.wind?.leavesEnabled !== false,
      leavesCount: clamp01(src?.wind?.leavesCount, d.wind.leavesCount),
      leavesSize: clamp01(src?.wind?.leavesSize, d.wind.leavesSize),
      leavesPreset: ['autumn', 'summer', 'mix'].includes(src?.wind?.leavesPreset)
        ? src.wind.leavesPreset
        : d.wind.leavesPreset
    },
    rain: {
      enabled: Boolean(src?.rain?.enabled),
      strength: clamp01(src?.rain?.strength, d.rain.strength),
      dropSize: clamp01(src?.rain?.dropSize, d.rain.dropSize),
      splashes: clamp01(src?.rain?.splashes, d.rain.splashes),
      wetGround: clamp01(src?.rain?.wetGround, d.rain.wetGround),
      puddles: clamp01(src?.rain?.puddles, d.rain.puddles),
      haze: clamp01(src?.rain?.haze, d.rain.haze),
      lightning: clamp01(src?.rain?.lightning, d.rain.lightning),
      puddleZones: Array.isArray(src?.rain?.puddleZones)
        ? src.rain.puddleZones
            .filter(
              (z) =>
                z &&
                typeof z.x === 'number' &&
                typeof z.y === 'number' &&
                typeof z.r === 'number' &&
                z.r > 4
            )
            .slice(0, 260)
        : []
    },
    snow: {
      enabled: Boolean(src?.snow?.enabled),
      strength: clamp01(src?.snow?.strength, d.snow.strength),
      count: clamp01(src?.snow?.count, d.snow.count),
      size: clamp01(src?.snow?.size, d.snow.size)
    },
    fog: {
      enabled: Boolean(src?.fog?.enabled),
      density: clamp01(src?.fog?.density, d.fog.density)
    }
  };

  if (!src && legacyType && legacyType !== 'none') {
    const inten = clamp01(legacyIntensity, 0.65);
    if (legacyType === 'night') {
      base.night.enabled = true;
      base.night.intensity = inten;
    } else if (legacyType === 'rain') {
      base.rain.enabled = true;
      base.rain.strength = inten;
      base.rain.lightning = 0;
    } else if (legacyType === 'storm') {
      base.rain.enabled = true;
      base.rain.strength = Math.max(0.75, inten);
      base.rain.lightning = Math.max(0.65, inten);
      base.wind.enabled = true;
      base.wind.strength = Math.max(0.65, inten);
    } else if (legacyType === 'snow') {
      base.snow.enabled = true;
      base.snow.strength = Math.max(0.45, inten);
      base.snow.count = inten;
    } else if (legacyType === 'fog') {
      base.fog.enabled = true;
      base.fog.density = inten;
    }
  }

  return base;
}

export function hasAnyWeatherEnabled(cfg) {
  if (!cfg) return false;
  return Boolean(
    cfg.night?.enabled ||
      cfg.clouds?.enabled ||
      cfg.wind?.enabled ||
      cfg.rain?.enabled ||
      cfg.snow?.enabled ||
      cfg.fog?.enabled
  );
}

export function clearAllWeatherConfig(cfg) {
  const normalized = normalizeWeatherConfig(cfg);
  return {
    ...normalized,
    night: { ...normalized.night, enabled: false },
    clouds: { ...normalized.clouds, enabled: false },
    wind: { ...normalized.wind, enabled: false },
    rain: { ...normalized.rain, enabled: false },
    snow: { ...normalized.snow, enabled: false },
    fog: { ...normalized.fog, enabled: false }
  };
}

export function resolveEffectiveWindDirectionDeg(cfg) {
  return ((Number(cfg?.wind?.directionDeg ?? 115) % 360) + 360) % 360;
}

export function resolveEffectiveCloudFlow(cfg) {
  if (cfg?.wind?.enabled) {
    const wStr = Math.max(0, Math.min(1, Number(cfg.wind.strength ?? 0.55)));
    return {
      syncedToWind: true,
      directionDeg: resolveEffectiveWindDirectionDeg(cfg),
      speedCellsPerMin: Math.round(2 + wStr * 56)
    };
  }
  return {
    syncedToWind: false,
    directionDeg: ((Number(cfg?.clouds?.directionDeg ?? 115) % 360) + 360) % 360,
    speedCellsPerMin: Math.max(0, Math.min(60, Number(cfg?.clouds?.speedCellsPerMin ?? 10)))
  };
}


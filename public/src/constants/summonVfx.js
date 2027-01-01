export const SUMMON_VFX_THEMES = [
  {
    id: 'divine',
    label: 'Божественный свет',
    short: 'Свет',
    hex: '#fbbf24',
    secondary: '#fef3c7',
    glow: 'rgba(251, 191, 36, 0.55)',
    pillar: true
  },
  {
    id: 'fire',
    label: 'Пламя',
    short: 'Пламя',
    hex: '#f97316',
    secondary: '#fed7aa',
    glow: 'rgba(249, 115, 22, 0.6)',
    pillar: true
  },
  {
    id: 'necrotic',
    label: 'Некромантия / Тени',
    short: 'Тени',
    hex: '#a855f7',
    secondary: '#e9d5ff',
    glow: 'rgba(168, 85, 247, 0.58)',
    pillar: false
  },
  {
    id: 'fey',
    label: 'Фейский туман',
    short: 'Фея',
    hex: '#34d399',
    secondary: '#fbcfe8',
    glow: 'rgba(52, 211, 153, 0.55)',
    pillar: false
  },
  {
    id: 'frost',
    label: 'Лёд / Астрал',
    short: 'Лёд',
    hex: '#38bdf8',
    secondary: '#e0f2fe',
    glow: 'rgba(56, 189, 248, 0.58)',
    pillar: true
  }
];

export function getSummonVfxMeta(themeId) {
  return SUMMON_VFX_THEMES.find((t) => t.id === themeId) || SUMMON_VFX_THEMES[0];
}

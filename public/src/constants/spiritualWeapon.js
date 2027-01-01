export const SPIRITUAL_WEAPON_FORMS = [
  { id: 'halberd', label: 'Алебарда', short: 'Алебарда' },
  { id: 'greatsword', label: 'Двуручный меч', short: 'Меч' },
  { id: 'warhammer', label: 'Боевой молот', short: 'Молот' },
  { id: 'spear', label: 'Копьё', short: 'Копьё' },
  { id: 'battleaxe', label: 'Секира', short: 'Секира' },
  { id: 'mace', label: 'Булава', short: 'Булава' }
];

export const SPIRITUAL_WEAPON_COLORS = [
  { id: 'gold', label: 'Небесное золото', hex: '#fbbf24', core: '#fef3c7' },
  { id: 'azure', label: 'Астральный лазурный', hex: '#38bdf8', core: '#e0f2fe' },
  { id: 'violet', label: 'Свет Селунэ', hex: '#c084fc', core: '#f3e8ff' },
  { id: 'crimson', label: 'Багровый гнев', hex: '#fb7185', core: '#ffe4e6' },
  { id: 'emerald', label: 'Изумруд жизни', hex: '#34d399', core: '#d1fae5' }
];

export function getSpiritualWeaponColorMeta(hexOrId) {
  return (
    SPIRITUAL_WEAPON_COLORS.find((c) => c.hex === hexOrId || c.id === hexOrId) ||
    SPIRITUAL_WEAPON_COLORS[0]
  );
}

export function getSpiritualWeaponDamageDice(slotLevel = 2) {
  const lvl = Math.max(2, Math.min(9, Number(slotLevel) || 2));
  const diceCount = 1 + Math.floor((lvl - 2) / 2);
  return `${diceCount}d8`;
}

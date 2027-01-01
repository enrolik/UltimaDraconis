// Утилиты масштабирования заклинаний D&D 5e (заговоры по уровню персонажа и ячейки более высоких кругов)

const normalizeName = (str) =>
  String(str || '')
    .trim()
    .toLowerCase()
    .replace(/ё/g, 'е');

// Таблица «Гибкого сотворения заклинаний» (PHB, Чародей)
export const SORCERY_SLOT_COSTS = {
  1: 2,
  2: 3,
  3: 5,
  4: 6,
  5: 7
};

// Официальные варианты Метамагии PHB (D&D 5e)
export const METAMAGIC_OPTIONS = [
  {
    id: 'careful',
    name: 'Осторожное',
    cost: 1,
    short: 'Автоуспех спасбр. союзникам',
    desc: 'Выбранные существа (до мод. ХАР) автоматически проходят спасбросок.'
  },
  {
    id: 'distant',
    name: 'Далёкое',
    cost: 1,
    short: 'Дист. ×2 (касание → 30 фт.)',
    desc: 'Удваивает дистанцию заклинания; заклинания с касанием получают дистанцию 30 фт.'
  },
  {
    id: 'empowered',
    name: 'Усиленное',
    cost: 1,
    stackable: true,
    short: 'Переброс костей урона',
    desc: 'Можно перебросить до мод. ХАР костей урона (можно сочетать с другой метамагией).'
  },
  {
    id: 'extended',
    name: 'Продлённое',
    cost: 1,
    short: 'Длительность ×2 (до 24 ч.)',
    desc: 'Удваивает длительность заклинания (от 1 мин. до максимума 24 часа).'
  },
  {
    id: 'heightened',
    name: 'Повышенное',
    cost: 3,
    short: 'Помеха цели на 1-й спасбр.',
    desc: 'Одно существо получает помеху на свой первый спасбросок против заклинания.'
  },
  {
    id: 'quickened',
    name: 'Ускоренное',
    cost: 2,
    short: 'Действие → бонусное',
    desc: 'Меняет время накладывания с «1 действие» на «1 бонусное действие».'
  },
  {
    id: 'subtle',
    name: 'Скрытное',
    cost: 1,
    short: 'Без В и С компонентов',
    desc: 'Сотворяется без вербального и соматического компонентов.'
  },
  {
    id: 'twinned',
    name: 'Удвоенное',
    cost: null,
    short: '2-я цель (= круг, мин. 1)',
    desc: 'Нацеливает на второе существо в пределах дистанции (не работает на «На себя» и заклинания с несколькими целями).'
  }
];

export const isSorcererClass = (className) => {
  const norm = normalizeName(className);
  return norm.includes('чароде') || norm.includes('sorcerer');
};

export const getSorcererLevel = (className, charLevel = 1) => {
  const norm = normalizeName(className);
  if (!isSorcererClass(norm)) return 0;
  // Поддержка мультикласса в формате «Чародей 5 / Колдун 2»
  const match = norm.match(/(?:чароде[йяею]|sorcerer)\s*(\d{1,2})/);
  if (match) {
    return Math.max(1, Math.min(20, parseInt(match[1], 10)));
  }
  return Math.max(1, Math.min(20, Number(charLevel) || 1));
};

export const getMaxSorceryPoints = (className, charLevel = 1) => {
  const sorcLvl = getSorcererLevel(className, charLevel);
  return sorcLvl >= 2 ? sorcLvl : 0;
};

export const getMetamagicCost = (optionId, castLevel = 0) => {
  const opt = METAMAGIC_OPTIONS.find((m) => m.id === optionId);
  if (!opt) return 0;
  if (optionId === 'twinned') {
    return Math.max(1, Number(castLevel) || 0);
  }
  return opt.cost || 1;
};

export const isSelfRangeSpell = (rangeStr) => {
  const norm = normalizeName(rangeStr);
  return norm.startsWith('на себя') || norm.startsWith('себя') || norm.startsWith('self');
};

export const parseSingleDiceFormula = (raw) => {
  const clean = String(raw || '')
    .replace(/\s+/g, '')
    .replace(/[дДкК]/g, 'd')
    .toLowerCase();
  if (!clean) return null;

  const match = clean.match(/^(\d*)d(\d+)([+-]\d+)?$/);
  if (!match) return null;

  const count = match[1] ? parseInt(match[1], 10) : 1;
  const sides = parseInt(match[2], 10);
  const mod = match[3] ? parseInt(match[3], 10) : 0;

  if (!Number.isFinite(count) || count < 1 || !Number.isFinite(sides) || sides < 2) {
    return null;
  }
  return { count, sides, mod };
};

export const formatDiceFormula = (count, sides, mod = 0) => {
  const safeCount = Math.max(1, Math.min(50, Math.round(count)));
  const safeSides = Math.max(2, Math.round(sides));
  const safeMod = Math.round(mod);
  if (safeMod > 0) return `${safeCount}d${safeSides}+${safeMod}`;
  if (safeMod < 0) return `${safeCount}d${safeSides}${safeMod}`;
  return `${safeCount}d${safeSides}`;
};

export const doubleDiceFormula = (raw) => {
  const clean = String(raw || '')
    .replace(/\s+/g, '')
    .replace(/[дДкК]/g, 'd')
    .toLowerCase();
  if (!clean) return '';
  return clean.replace(/(\d*)d(\d+)/g, (_, cntStr, sidesStr) => {
    const cnt = cntStr ? parseInt(cntStr, 10) : 1;
    return `${Math.min(50, cnt * 2)}d${sidesStr}`;
  });
};

export const getCantripTier = (charLevel) => {
  const lvl = Math.max(1, Math.min(20, Number(charLevel) || 1));
  if (lvl >= 17) return 4;
  if (lvl >= 11) return 3;
  if (lvl >= 5) return 2;
  return 1;
};

export const detectSpellSaveAbility = (description) => {
  const text = String(description || '');
  if (!text) return null;
  const m = text.match(
    /спасброс(?:ок|ка|ке|ку|ком)\s+(Силы|Ловкости|Телосложения|Интеллекта|Мудрости|Харизмы)/i
  );
  if (m) return m[1];
  const m2 = text.match(
    /(Силы|Ловкости|Телосложения|Интеллекта|Мудрости|Харизмы)\s*:\s*спасброс/i
  );
  return m2 ? m2[1] : null;
};

export const detectHealingSpell = (spell) => {
  const name = normalizeName(spell?.name);
  const desc = normalizeName(spell?.description);
  return (
    name.includes('лечен') ||
    name.includes('лечащ') ||
    name.includes('исцел') ||
    name.includes('молебен') ||
    name.includes('восстановлен') ||
    name.includes('аура живуч') ||
    desc.includes('восстанавливает') && desc.includes('хит')
  );
};

// Явная таблица нюансов D&D 5e для популярных заклинаний
const EXACT_UPCAST_RULES = {
  // Заговоры с особыми правилами
  'мистический заряд': {
    cantripMode: 'beams',
    note: 'Создаёт отдельные лучи: отдельный бросок атаки и урона на каждый луч.'
  },
  'громовой клинок': {
    cantripMode: 'blade',
    note: 'Уровень 5/11/17 добавляет +1d8/+2d8/+3d8 урона звуком к атаке оружием.'
  },
  'клинок зеленого пламени': {
    cantripMode: 'blade',
    note: 'Уровень 5/11/17 добавляет +1d8/+2d8/+3d8 урона огнём к атаке оружием.'
  },
  'погребальный звон': {
    cantripMode: 'standard',
    altDieSides: 12,
    note: '1d8 по нераненной цели, 1d12 по цели с неполными хитами.'
  },
  'указание': {
    cantripMode: 'none',
    note: 'Бонус 1d4 не увеличивается с уровнем персонажа.'
  },
  'сопротивление': {
    cantripMode: 'none',
    note: 'Бонус 1d4 не увеличивается с уровнем персонажа.'
  },
  'дубинка': {
    cantripMode: 'none',
    note: 'Оружейный урон 1d8 не масштабируется с уровнем.'
  },
  'волшебный камень': {
    cantripMode: 'none',
    note: 'Урон камня 1d6 + мод. базовой хар-ки не масштабируется с уровнем.'
  },

  // 1–9 круг: точные правила PHB/XGE/TCE
  'волшебная стрела': {
    mode: 'darts',
    baseUnits: 3,
    unitLabel: 'дротика',
    unitFormula: '1d4+1',
    dicePerStep: 1,
    sides: 4,
    modPerStep: 1,
    stepSize: 1,
    note: 'Каждый круг выше 1-го добавляет +1 дротик (1d4+1).'
  },
  'лечение ран': {
    mode: 'dice',
    dicePerStep: 1,
    sides: 8,
    stepSize: 1,
    addSpellMod: true,
    isHealing: true,
    note: 'Восстанавливает 1d8 + модификатор заклинательной хар-ки (+1d8 за круг).'
  },
  'лечащее слово': {
    mode: 'dice',
    dicePerStep: 1,
    sides: 4,
    stepSize: 1,
    addSpellMod: true,
    isHealing: true,
    note: 'Восстанавливает 1d4 + модификатор заклинательной хар-ки (+1d4 за круг).'
  },
  'множественное лечащее слово': {
    mode: 'dice',
    dicePerStep: 1,
    sides: 4,
    stepSize: 1,
    addSpellMod: true,
    isHealing: true,
    note: 'Восстанавливает 1d4 + модификатор заклинательной хар-ки (+1d4 за круг).'
  },
  'молебен лечения': {
    mode: 'dice',
    dicePerStep: 1,
    sides: 8,
    stepSize: 1,
    addSpellMod: true,
    isHealing: true,
    note: 'Восстанавливает 2d8 + модификатор заклинательной хар-ки (+1d8 за круг).'
  },
  'множественное лечение ран': {
    mode: 'dice',
    dicePerStep: 1,
    sides: 8,
    stepSize: 1,
    addSpellMod: true,
    isHealing: true,
    note: 'Восстанавливает 3d8 + модификатор заклинательной хар-ки (+1d8 за круг).'
  },
  'направляющий снаряд': {
    mode: 'dice',
    dicePerStep: 1,
    sides: 6,
    stepSize: 1,
    note: 'Каждый круг выше 1-го добавляет +1d6 урона излучением.'
  },
  'нанесение ран': {
    mode: 'dice',
    dicePerStep: 1,
    sides: 10,
    stepSize: 1,
    note: 'Каждый круг выше 1-го добавляет +1d10 урона некротикой.'
  },
  'волна грома': {
    mode: 'dice',
    dicePerStep: 1,
    sides: 8,
    stepSize: 1,
    note: 'Каждый круг выше 1-го добавляет +1d8 урона звуком.'
  },
  'огненные руки': {
    mode: 'dice',
    dicePerStep: 1,
    sides: 6,
    stepSize: 1,
    note: 'Каждый круг выше 1-го добавляет +1d6 урона огнём.'
  },
  'хроматическая сфера': {
    mode: 'dice',
    dicePerStep: 1,
    sides: 8,
    stepSize: 1,
    note: 'Каждый круг выше 1-го добавляет +1d8 урона.'
  },
  'адское возмездие': {
    mode: 'dice',
    dicePerStep: 1,
    sides: 10,
    stepSize: 1,
    note: 'Каждый круг выше 1-го добавляет +1d10 урона огнём.'
  },
  'диссонирующий шепот': {
    mode: 'dice',
    dicePerStep: 1,
    sides: 6,
    stepSize: 1,
    note: 'Каждый круг выше 1-го добавляет +1d6 урона психической энергией.'
  },
  'луч болезни': {
    mode: 'dice',
    dicePerStep: 1,
    sides: 8,
    stepSize: 1,
    note: 'Каждый круг выше 1-го добавляет +1d8 урона ядом.'
  },
  'ведьмин снаряд': {
    mode: 'dice',
    dicePerStep: 1,
    sides: 12,
    stepSize: 1,
    note: 'Только первоначальный урон растёт на +1d12 за круг.'
  },
  'ледяной нож': {
    mode: 'dice',
    dicePerStep: 1,
    sides: 6,
    stepSize: 1,
    note: 'Растёт только урон от взрыва (+1d6 холода за круг).'
  },
  'доспехи агатиса': {
    mode: 'none',
    note: 'Временные хиты и ответный урон растут на +5 за круг выше 1-го.'
  },
  'сон': {
    mode: 'dice',
    dicePerStep: 2,
    sides: 8,
    stepSize: 1,
    note: 'Каждый круг выше 1-го добавляет +2d8 к пулу хитов усыпления.'
  },
  'сглаз': {
    mode: 'duration',
    note: 'Урон 1d6 не растёт. На 3–4 кр. — 8 часов, на 5+ кр. — 24 часа.'
  },
  'метка охотника': {
    mode: 'duration',
    note: 'Урон 1d6 не растёт. На 3–4 кр. — 8 часов, на 5+ кр. — 24 часа.'
  },
  'благословение': {
    mode: 'targets',
    note: 'Бонус 1d4 не растёт. +1 дополнительное существо за круг выше 1-го.'
  },
  'порча': {
    mode: 'targets',
    note: 'Штраф 1d4 не растёт. +1 дополнительное существо за круг выше 1-го.'
  },
  'духовное оружие': {
    mode: 'dice',
    dicePerStep: 1,
    sides: 8,
    stepSize: 2,
    addSpellMod: true,
    note: '1d8 + мод. заклинательной хар-ки; +1d8 за каждые ДВА круга выше 2-го.'
  },
  'дребезги': {
    mode: 'dice',
    dicePerStep: 1,
    sides: 8,
    stepSize: 1,
    note: 'Каждый круг выше 2-го добавляет +1d8 урона звуком.'
  },
  'палящий луч': {
    mode: 'rays',
    baseUnits: 3,
    unitLabel: 'луча',
    unitFormula: '2d6',
    dicePerStep: 2,
    sides: 6,
    stepSize: 1,
    note: 'Каждый круг выше 2-го создаёт +1 дополнительный луч (2d6 каждый).'
  },
  'огненный шар': {
    mode: 'dice',
    dicePerStep: 1,
    sides: 6,
    stepSize: 1,
    note: 'Каждый круг выше 3-го добавляет +1d6 урона огнём.'
  },
  'молния': {
    mode: 'dice',
    dicePerStep: 1,
    sides: 6,
    stepSize: 1,
    note: 'Каждый круг выше 3-го добавляет +1d6 урона электричеством.'
  },
  'духовные стражи': {
    mode: 'dice',
    dicePerStep: 1,
    sides: 8,
    stepSize: 1,
    note: 'Каждый круг выше 3-го добавляет +1d8 урона.'
  },
  'огненная стена': {
    mode: 'dice',
    dicePerStep: 1,
    sides: 8,
    stepSize: 1,
    note: 'Каждый круг выше 4-го добавляет +1d8 урона огнём.'
  },
  'увядание': {
    mode: 'dice',
    dicePerStep: 1,
    sides: 8,
    stepSize: 1,
    note: 'Каждый круг выше 4-го добавляет +1d8 урона некротикой.'
  },
  'конус холода': {
    mode: 'dice',
    dicePerStep: 1,
    sides: 8,
    stepSize: 1,
    note: 'Каждый круг выше 5-го добавляет +1d8 урона холодом.'
  },
  'расщепление': {
    mode: 'dice',
    dicePerStep: 3,
    sides: 6,
    stepSize: 1,
    note: 'Каждый круг выше 6-го добавляет +3d6 урона силовым полем.'
  },
  'цепь молний': {
    mode: 'targets',
    note: 'Урон 10d8 не растёт. +1 дополнительный луч в новую цель за круг выше 6-го.'
  },
  'луч солнца': {
    mode: 'none',
    note: 'Урон 6d8 не увеличивается на более высоких кругах.'
  },
  'перст смерти': {
    mode: 'none',
    note: 'Урон 7d8+30 не увеличивается на более высоких кругах.'
  },
  'огненная буря': {
    mode: 'none',
    note: 'Урон 7d10 не увеличивается на более высоких кругах.'
  },
  'солнечный удар': {
    mode: 'none',
    note: 'Урон 12d6 не увеличивается на более высоких кругах.'
  },
  'метеоритный дождь': {
    mode: 'none',
    note: 'Заклинание 9 круга (максимальный круг).'
  }
};

function parseRuleFromText(spell) {
  const combined = `${spell?.higherLevels || ''}\n${spell?.description || ''}`;
  const lower = combined.toLowerCase().replace(/ё/g, 'е');

  // За каждые два круга выше N-го ... XкY
  const perTwoMatch = lower.match(
    /за каждые\s+(?:два|2)\s+круга[^.]{0,50}?(\d+)[dдк](\d+)/i
  );
  if (perTwoMatch) {
    return {
      mode: 'dice',
      dicePerStep: parseInt(perTwoMatch[1], 10),
      sides: parseInt(perTwoMatch[2], 10),
      stepSize: 2,
      note: `+${perTwoMatch[1]}d${perTwoMatch[2]} за каждые 2 круга выше ${Number(spell?.level) || 1}-го.`
    };
  }

  // На каждом круге выше N-го ... XкY
  const perOneMatch = lower.match(
    /(?:на каждом круге выше|за каждый круг выше|за каждую ячейку выше)[^.]{0,60}?(\d+)[dдк](\d+)/i
  );
  if (perOneMatch) {
    return {
      mode: 'dice',
      dicePerStep: parseInt(perOneMatch[1], 10),
      sides: parseInt(perOneMatch[2], 10),
      stepSize: 1,
      note: `+${perOneMatch[1]}d${perOneMatch[2]} за каждый круг выше ${Number(spell?.level) || 1}-го.`
    };
  }

  if (/дополнительн(?:ую|ое|ых)?\s+цел|еще одн(?:о|у)\s+сущест/.test(lower)) {
    return {
      mode: 'targets',
      note: 'На более высоких кругах добавляет дополнительные цели.'
    };
  }

  if (/длительность/.test(lower) && /высших|выше/.test(lower)) {
    return {
      mode: 'duration',
      note: 'На более высоких кругах увеличивается длительность.'
    };
  }

  return null;
}

export function getPluralRu(num, one, few, many) {
  const n = Math.abs(Math.round(num)) % 100;
  const n1 = n % 10;
  if (n > 10 && n < 20) return many;
  if (n1 > 1 && n1 < 5) return few;
  if (n1 === 1) return one;
  return many;
}

export function getSpellCastPreview({
  spell,
  castLevel,
  charLevel = 1,
  spellAbilityMod = 0
}) {
  const baseLevel = Math.max(0, Math.min(9, Number(spell?.level) || 0));
  const effLevel = baseLevel === 0 ? 0 : Math.max(baseLevel, Math.min(9, Number(castLevel) || baseLevel));
  const delta = Math.max(0, effLevel - baseLevel);
  const normName = normalizeName(spell?.name);
  const exactRule = EXACT_UPCAST_RULES[normName] || null;
  const parsedDice = parseSingleDiceFormula(spell?.damageDice);
  const saveAbility = detectSpellSaveAbility(spell?.description);
  const isHealing = Boolean(exactRule?.isHealing) || detectHealingSpell(spell);

  // Заговор (0 круг) — масштабируется по уровню персонажа
  if (baseLevel === 0) {
    const tier = getCantripTier(charLevel);
    const cantripMode = exactRule?.cantripMode || (parsedDice ? 'standard' : 'none');

    if (!parsedDice) {
      return {
        baseLevel: 0,
        castLevel: 0,
        delta: 0,
        tier,
        formula: '',
        unitFormula: '',
        unitCount: 1,
        unitLabel: '',
        isHealing,
        saveAbility,
        canUpcast: false,
        scalingNote: exactRule?.note || '',
        bonusLine: '',
        altFormula: ''
      };
    }

    if (cantripMode === 'beams') {
      return {
        baseLevel: 0,
        castLevel: 0,
        delta: 0,
        tier,
        formula: formatDiceFormula(parsedDice.count * tier, parsedDice.sides, parsedDice.mod * tier),
        unitFormula: formatDiceFormula(parsedDice.count, parsedDice.sides, parsedDice.mod),
        unitCount: tier,
        unitLabel: getPluralRu(tier, 'луч', 'луча', 'лучей'),
        isHealing,
        saveAbility,
        canUpcast: false,
        scalingNote: exactRule?.note || '',
        bonusLine:
          tier > 1
            ? `${tier} ${getPluralRu(tier, 'луч', 'луча', 'лучей')} (ур. ${charLevel}): ${tier} × ${formatDiceFormula(parsedDice.count, parsedDice.sides, parsedDice.mod)}`
            : `1 луч (ур. ${charLevel})`,
        altFormula: ''
      };
    }

    if (cantripMode === 'blade') {
      const extraDice = tier - 1;
      const bonusFormula = extraDice > 0 ? `${extraDice}d8` : '';
      return {
        baseLevel: 0,
        castLevel: 0,
        delta: 0,
        tier,
        formula: bonusFormula || formatDiceFormula(parsedDice.count, parsedDice.sides, parsedDice.mod),
        unitFormula: '',
        unitCount: 1,
        unitLabel: '',
        isHealing,
        saveAbility,
        canUpcast: false,
        scalingNote: exactRule?.note || '',
        bonusLine:
          extraDice > 0
            ? `Доп. урон к атаке оружием (ур. ${charLevel}): +${extraDice}d8`
            : `Доп. урон на 5-м уровне персонажа`,
        altFormula: ''
      };
    }

    if (cantripMode === 'none') {
      return {
        baseLevel: 0,
        castLevel: 0,
        delta: 0,
        tier: 1,
        formula: formatDiceFormula(parsedDice.count, parsedDice.sides, parsedDice.mod),
        unitFormula: '',
        unitCount: 1,
        unitLabel: '',
        isHealing,
        saveAbility,
        canUpcast: false,
        scalingNote: exactRule?.note || '',
        bonusLine: '',
        altFormula: ''
      };
    }

    // Стандартный заговор: 1x на 1-4, 2x на 5-10, 3x на 11-16, 4x на 17-20
    const scaledFormula = formatDiceFormula(
      parsedDice.count * tier,
      parsedDice.sides,
      parsedDice.mod
    );
    const altFormula = exactRule?.altDieSides
      ? formatDiceFormula(parsedDice.count * tier, exactRule.altDieSides, parsedDice.mod)
      : '';

    return {
      baseLevel: 0,
      castLevel: 0,
      delta: 0,
      tier,
      formula: scaledFormula,
      unitFormula: '',
      unitCount: 1,
      unitLabel: '',
      isHealing,
      saveAbility,
      canUpcast: false,
      scalingNote: exactRule?.note || '',
      bonusLine:
        tier > 1
          ? `Усиление заговора (ур. ${charLevel}): ${parsedDice.count}d${parsedDice.sides} → ${scaledFormula}`
          : '',
      altFormula
    };
  }

  // Заклинания 1–9 круга
  const rule = exactRule || parseRuleFromText(spell);
  const canUpcast = baseLevel > 0 && baseLevel < 9;
  const modBonus = rule?.addSpellMod ? Number(spellAbilityMod) || 0 : 0;

  let formula = String(spell?.damageDice || '').trim();
  let unitFormula = '';
  let unitCount = 1;
  let unitLabel = '';
  let bonusLine = '';
  let scalingNote = rule?.note || '';

  if (parsedDice && rule) {
    if (rule.mode === 'darts') {
      // Волшебная стрела: base 3 дротика (3d4+3), +1 дротик (1d4+1) за круг
      const count = (rule.baseUnits || 3) + delta;
      unitCount = count;
      unitLabel = getPluralRu(count, 'дротик', 'дротика', 'дротиков');
      unitFormula = formatDiceFormula(1, rule.sides || 4, rule.modPerStep ?? 1);
      formula = formatDiceFormula(
        count,
        rule.sides || 4,
        count * (rule.modPerStep ?? 1)
      );
      bonusLine =
        delta > 0
          ? `${count} ${unitLabel} (+${delta} за ${effLevel} круг)`
          : `${count} ${unitLabel} (по ${unitFormula})`;
    } else if (rule.mode === 'rays') {
      // Палящий луч: base 3 луча по 2d6, +1 луч за круг
      const count = (rule.baseUnits || 3) + delta;
      unitCount = count;
      unitLabel = getPluralRu(count, 'луч', 'луча', 'лучей');
      unitFormula = rule.unitFormula || formatDiceFormula(parsedDice.count, parsedDice.sides, parsedDice.mod);
      formula = formatDiceFormula(
        count * parsedDice.count,
        parsedDice.sides,
        count * parsedDice.mod
      );
      bonusLine =
        delta > 0
          ? `${count} ${unitLabel} по ${unitFormula} (+${delta} за ${effLevel} круг)`
          : `${count} ${unitLabel} по ${unitFormula}`;
    } else if (rule.mode === 'dice') {
      const stepSize = rule.stepSize || 1;
      const steps = Math.floor(delta / stepSize);
      const extraMod = parsedDice.mod === 0 && modBonus !== 0 ? modBonus : 0;

      if (rule.sides === parsedDice.sides) {
        const totalCount = parsedDice.count + steps * (rule.dicePerStep || 1);
        const totalMod = parsedDice.mod + extraMod;
        formula = formatDiceFormula(totalCount, parsedDice.sides, totalMod);
        if (steps > 0) {
          bonusLine = `Усиление на ${effLevel} круге: +${steps * (rule.dicePerStep || 1)}d${rule.sides}`;
        } else if (delta > 0 && stepSize === 2) {
          bonusLine = `Бонус появится на ${baseLevel + 2} круге (+${rule.dicePerStep || 1}d${rule.sides} за каждые 2 кр.)`;
        }
      } else {
        const baseFormatted = formatDiceFormula(
          parsedDice.count,
          parsedDice.sides,
          parsedDice.mod + extraMod
        );
        formula =
          steps > 0
            ? `${baseFormatted}+${steps * (rule.dicePerStep || 1)}d${rule.sides}`
            : baseFormatted;
        if (steps > 0) {
          bonusLine = `Усиление на ${effLevel} круге: +${steps * (rule.dicePerStep || 1)}d${rule.sides}`;
        }
      }
    } else if (rule.mode === 'targets' && delta > 0) {
      bonusLine = `+${delta} ${getPluralRu(delta, 'доп. цель', 'доп. цели', 'доп. целей')} за ${effLevel} круг`;
    } else if (rule.mode === 'duration' && delta > 0) {
      const durText =
        effLevel >= 5 ? '24 часа (концентрация)' : effLevel >= 3 ? '8 часов (концентрация)' : '1 час (концентрация)';
      bonusLine = `Длительность увеличена: ${durText}`;
    } else if (modBonus !== 0 && parsedDice.mod === 0) {
      formula = formatDiceFormula(parsedDice.count, parsedDice.sides, modBonus);
    }
  } else if (rule?.mode === 'targets' && delta > 0) {
    bonusLine = `+${delta} ${getPluralRu(delta, 'доп. цель', 'доп. цели', 'доп. целей')} за ${effLevel} круг`;
  } else if (rule?.mode === 'duration' && delta > 0) {
    bonusLine = 'Длительность увеличена на высоком круге';
  } else if (!scalingNote && parsedDice && canUpcast) {
    scalingNote = 'Формула не меняется автоматически — при необходимости поправьте вручную.';
  }

  return {
    baseLevel,
    castLevel: effLevel,
    delta,
    tier: 1,
    formula,
    unitFormula,
    unitCount,
    unitLabel,
    isHealing,
    saveAbility,
    canUpcast,
    scalingNote,
    bonusLine,
    altFormula: ''
  };
}

// Определяет стихию/тип урона (или лечение) заклинания по явному полю damageType либо по описанию
export function inferSpellDamageType(spell) {
  if (!spell) return '';
  const explicit = String(spell.damageType || '').trim();
  if (explicit) return explicit;

  const desc = String(spell.description || '').toLowerCase();
  if (!desc) return '';

  if (/урона?\s+огн|огненн[а-яё]+\s+урон/.test(desc)) return 'Огонь';
  if (/урона?\s+холод|урон\s+холод/.test(desc)) return 'Холод';
  if (/урона?\s+электрич|молние/.test(desc)) return 'Электричество';
  if (/урона?\s+звук/.test(desc)) return 'Звук';
  if (/урона?\s+излучен/.test(desc)) return 'Излучение';
  if (/урона?\s+некрот/.test(desc)) return 'Некротический';
  if (/урона?\s+психич/.test(desc)) return 'Психический';
  if (/урона?\s+силов/.test(desc)) return 'Силовое поле';
  if (/урона?\s+кислот/.test(desc)) return 'Кислота';
  if (/урона?\s+ядом|урон\s+ядом|урона?\s+яд\b/.test(desc)) return 'Яд';
  if (/колющ[а-яё]+\s+урон|урона?\s+колющ/.test(desc)) return 'Колющий';
  if (/рубящ[а-яё]+\s+урон|урона?\s+рубящ/.test(desc)) return 'Рубящий';
  if (/дробящ[а-яё]+\s+урон|урона?\s+дробящ/.test(desc)) return 'Дробящий';
  if (/восстанавливает[^.]{0,35}хит|исцеляет/.test(desc)) return 'Лечение';

  return '';
}


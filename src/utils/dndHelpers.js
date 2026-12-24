// Форматирование модификатора со знаком
export const formatMod = (mod) => (mod >= 0 ? `+${mod}` : `${mod}`);

// Расчет модификатора характеристики
export const getModifier = (score) => Math.floor(((Number(score) || 10) - 10) / 2);

// Бонус мастерства по уровню (1-20)
export const getProficiencyBonus = (level) => {
  const lvl = Math.max(1, Math.min(20, Number(level) || 1));
  return Math.ceil(lvl / 4) + 1;
};

// Таблица порогов опыта D&D 5e (уровни 1–20)
export const DND_XP_THRESHOLDS = [
  0, 300, 900, 2700, 6500,
  14000, 23000, 34000, 48000, 64000,
  85000, 100000, 120000, 140000, 165000,
  195000, 225000, 265000, 305000, 355000
];

export const getLevelFromXp = (xp) => {
  const val = Math.max(0, Number(xp) || 0);
  let lvl = 1;
  for (let i = 0; i < DND_XP_THRESHOLDS.length; i += 1) {
    if (val >= DND_XP_THRESHOLDS[i]) {
      lvl = i + 1;
    } else {
      break;
    }
  }
  return lvl;
};

export const getXpProgressInfo = (level, xp) => {
  const safeLevel = Math.max(1, Math.min(20, Number(level) || 1));
  const safeXp = Math.max(0, Math.floor(Number(xp) || 0));
  const currentFloor = DND_XP_THRESHOLDS[safeLevel - 1] ?? 0;
  const isMaxLevel = safeLevel >= 20;
  const nextThreshold = isMaxLevel
    ? DND_XP_THRESHOLDS[19]
    : DND_XP_THRESHOLDS[safeLevel] ?? DND_XP_THRESHOLDS[19];
  const span = Math.max(1, nextThreshold - currentFloor);
  const gainedInLevel = Math.max(0, safeXp - currentFloor);
  const pct = isMaxLevel ? 100 : Math.max(0, Math.min(100, (gainedInLevel / span) * 100));
  const remaining = isMaxLevel ? 0 : Math.max(0, nextThreshold - safeXp);

  return {
    level: safeLevel,
    xp: safeXp,
    currentFloor,
    nextThreshold,
    isMaxLevel,
    pct,
    remaining
  };
};

// Генератор коротких кодов комнат и кампаний
export const generateCode = () => Math.random().toString(36).substring(2, 8).toUpperCase();

export const getNowTimestamp = () => Date.now();

export const createUniqueId = (prefix = '') =>
  `${prefix ? `${prefix}_` : ''}${Date.now()}${Math.random().toString(36).slice(2, 5)}`;

export const rollSingleDie = (sides = 20) => Math.floor(Math.random() * Math.max(2, sides)) + 1;

// Сжатие изображения на клиенте в DataURL для безопасного хранения в Firestore
export const compressImageFile = (file, maxDim = 256, quality = 0.78, preserveAlpha = false) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(
          preserveAlpha
            ? canvas.toDataURL('image/png')
            : canvas.toDataURL('image/jpeg', quality)
        );
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

export const normalizeDiceFormula = (formulaStr) =>
  String(formulaStr || '')
    .replace(/\s+/g, '')
    .replace(/[дДкК]/g, 'd')
    .toLowerCase();

// Парсер и бросок формулы кубиков (напр. "1d20+5", "2d6+3", "1d8+3+1d6", "2к6+4")
export const rollDiceFormula = (formulaStr) => {
  const clean = normalizeDiceFormula(formulaStr);
  if (!clean) return null;
  const normalized = clean.startsWith('+') || clean.startsWith('-') ? clean : `+${clean}`;
  const tokens = normalized.match(/[+-](?:(?:\d+)?d\d+|\d+)/g);
  if (!tokens || tokens.join('') !== normalized) return null;

  const rolls = [];
  let sum = 0;
  let modifier = 0;
  let totalCount = 0;
  let lastSides = 0;
  let diceTermsCount = 0;

  for (const token of tokens) {
    const sign = token[0] === '-' ? -1 : 1;
    const body = token.slice(1);
    const dIdx = body.indexOf('d');
    if (dIdx !== -1) {
      diceTermsCount += 1;
      const rawCountStr = body.slice(0, dIdx);
      const rawCount = rawCountStr === '' ? 1 : parseInt(rawCountStr, 10);
      const rawSides = parseInt(body.slice(dIdx + 1), 10);
      if (!Number.isFinite(rawCount) || rawCount < 1 || !Number.isFinite(rawSides) || rawSides < 2) {
        return null;
      }
      const count = Math.min(50, rawCount);
      const sides = Math.min(1000, rawSides);
      totalCount += count;
      lastSides = sides;
      for (let i = 0; i < count; i++) {
        const r = Math.floor(Math.random() * sides) + 1;
        rolls.push(sign * r);
        sum += sign * r;
      }
    } else {
      modifier += sign * parseInt(body, 10);
    }
  }

  if (diceTermsCount === 0) return null;

  return {
    formula: clean,
    count: totalCount,
    sides: diceTermsCount === 1 ? lastSides : 0,
    rolls,
    modifier,
    total: sum + modifier
  };
};

const VALID_DND_DIE_SIDES = new Set([4, 6, 8, 10, 12, 20, 100]);

const DICE_FORMULA_IN_TEXT_RE =
  /(?<![A-Za-zА-Яа-яЁё0-9_])(\d{0,2}[dдк]\d{1,3}(?:\s*[+-]\s*(?:\d{1,2}[dдк]\d{1,3}|\d{1,3}))*)(?![A-Za-zА-Яа-яЁё0-9_])/gi;

// Разбивает текст на фрагменты обычного текста и распознанные формулы костей (только стандартные кости D&D)
export const splitTextWithDiceFormulas = (text) => {
  const source = String(text ?? '');
  if (!source) return [];

  const parts = [];
  let lastIdx = 0;
  DICE_FORMULA_IN_TEXT_RE.lastIndex = 0;

  let match;
  while ((match = DICE_FORMULA_IN_TEXT_RE.exec(source)) !== null) {
    const rawMatch = match[1];
    const startIdx = match.index;
    const normalized = normalizeDiceFormula(rawMatch);

    const diceTerms = [...normalized.matchAll(/(?:\d+)?d(\d+)/g)];
    if (
      diceTerms.length === 0 ||
      diceTerms.some((m) => !VALID_DND_DIE_SIDES.has(parseInt(m[1], 10)))
    ) {
      continue;
    }

    if (!rollDiceFormula(normalized)) {
      continue;
    }

    if (startIdx > lastIdx) {
      parts.push({ type: 'text', value: source.slice(lastIdx, startIdx) });
    }
    parts.push({ type: 'dice', raw: rawMatch, formula: normalized });
    lastIdx = startIdx + rawMatch.length;
  }

  if (lastIdx < source.length) {
    parts.push({ type: 'text', value: source.slice(lastIdx) });
  }

  return parts;
};

// Бонус урона Ярости варвара D&D 5e по уровню персонажа
export const getRageDamageBonus = (level) => {
  const lvl = Math.max(1, Math.min(20, Number(level) || 1));
  if (lvl >= 16) return 4;
  if (lvl >= 9) return 3;
  return 2;
};

// Кости Скрытой атаки плута D&D 5e по уровню персонажа
export const getSneakAttackDice = (level) => {
  const lvl = Math.max(1, Math.min(20, Number(level) || 1));
  return `${Math.ceil(lvl / 2)}d6`;
};

// Удваивает количество кубиков в формуле (для критического удара D&D 5e), оставляя модификаторы без изменений
export const doubleDiceInFormula = (formulaStr) => {
  const clean = normalizeDiceFormula(formulaStr);
  if (!clean) return clean;
  return clean.replace(/(\d*)d(\d+)/g, (_, cnt, sides) => {
    const baseCount = cnt ? parseInt(cnt, 10) : 1;
    const doubled = Math.min(100, Math.max(1, baseCount) * 2);
    return `${doubled}d${sides}`;
  });
};

// Разбирает и бросает либо формулу с кубиками (1d8+3), либо плоский модификатор (+2, +10, -5)
export const rollFlatOrDiceTerm = (formulaStr) => {
  const clean = normalizeDiceFormula(formulaStr);
  if (!clean) return null;
  if (/^[+-]?\d+$/.test(clean)) {
    const val = parseInt(clean, 10);
    return {
      formula: formatMod(val),
      count: 0,
      sides: 0,
      rolls: [],
      modifier: val,
      total: val
    };
  }
  return rollDiceFormula(clean);
};

// Выполняет бросок по сегментам (например: Рубящий 1d8+4, Огонь 1d6, Ярость +2) с подробной разбивкой для журнала
export const rollSegmentedDamage = (segments, options = {}) => {
  if (!Array.isArray(segments) || segments.length === 0) return null;

  const damageBreakdown = [];
  const allRolls = [];
  const formulaParts = [];
  let totalModifier = 0;
  let grandTotal = 0;
  let totalDiceCount = 0;

  for (const seg of segments) {
    if (!seg) continue;
    let rolled = null;
    if (Array.isArray(seg.rollsOverride)) {
      const mod = Number(seg.modifierOverride) || 0;
      const tot =
        typeof seg.totalOverride === 'number'
          ? seg.totalOverride
          : seg.rollsOverride.reduce((acc, v) => acc + v, 0) + mod;
      rolled = {
        formula: String(seg.formula || ''),
        count: seg.rollsOverride.length,
        sides: Number(seg.sidesOverride) || 0,
        rolls: seg.rollsOverride,
        modifier: mod,
        total: tot
      };
    } else {
      rolled = rollFlatOrDiceTerm(seg.formula);
    }

    if (!rolled) continue;

    damageBreakdown.push({
      label: String(seg.label || 'Урон'),
      category: String(seg.category || 'primary'),
      formula: String(seg.displayFormula || rolled.formula || ''),
      rolls: Array.isArray(rolled.rolls) ? rolled.rolls : [],
      modifier: Number(rolled.modifier) || 0,
      total: Number(rolled.total) || 0
    });

    allRolls.push(...(rolled.rolls || []));
    totalModifier += Number(rolled.modifier) || 0;
    grandTotal += Number(rolled.total) || 0;
    totalDiceCount += Number(rolled.count) || 0;
    formulaParts.push(String(seg.displayFormula || rolled.formula || ''));
  }

  if (damageBreakdown.length === 0) return null;

  return {
    formula: formulaParts.filter(Boolean).join(' + '),
    count: totalDiceCount,
    sides: typeof options.sides === 'number' ? options.sides : 0,
    rolls: allRolls,
    modifier: totalModifier,
    total: grandTotal,
    isCrit: typeof options.isCrit === 'boolean' ? options.isCrit : undefined,
    isFumble: typeof options.isFumble === 'boolean' ? options.isFumble : undefined,
    damageBreakdown
  };
};

// Цветовое оформление строк разбивки урона/бонусов в журнале бросков
export const getBreakdownSegmentStyle = (label = '', category = '') => {
  const lower = String(label || '').toLowerCase();
  if (lower.includes('огонь') || lower.includes('огнен')) {
    return {
      badge: 'bg-orange-500/15 border-orange-400/45 text-orange-300',
      total: 'text-orange-300'
    };
  }
  if (lower.includes('холод') || lower.includes('лед')) {
    return {
      badge: 'bg-sky-500/15 border-sky-400/45 text-sky-300',
      total: 'text-sky-300'
    };
  }
  if (lower.includes('электр') || lower.includes('молн')) {
    return {
      badge: 'bg-blue-500/15 border-blue-400/45 text-blue-300',
      total: 'text-blue-300'
    };
  }
  if (lower.includes('кислот')) {
    return {
      badge: 'bg-lime-500/15 border-lime-400/45 text-lime-300',
      total: 'text-lime-300'
    };
  }
  if (lower.includes('яд')) {
    return {
      badge: 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300',
      total: 'text-emerald-300'
    };
  }
  if (lower.includes('некрот') || lower.includes('проклят') || lower.includes('метка')) {
    return {
      badge: 'bg-purple-500/15 border-purple-400/45 text-purple-300',
      total: 'text-purple-300'
    };
  }
  if (lower.includes('излуч') || lower.includes('кара')) {
    return {
      badge: 'bg-yellow-500/15 border-yellow-400/45 text-yellow-200',
      total: 'text-yellow-300'
    };
  }
  if (lower.includes('психич')) {
    return {
      badge: 'bg-fuchsia-500/15 border-fuchsia-400/45 text-fuchsia-300',
      total: 'text-fuchsia-300'
    };
  }
  if (lower.includes('силов')) {
    return {
      badge: 'bg-indigo-500/15 border-indigo-400/45 text-indigo-300',
      total: 'text-indigo-300'
    };
  }
  if (lower.includes('звук')) {
    return {
      badge: 'bg-teal-500/15 border-teal-400/45 text-teal-300',
      total: 'text-teal-300'
    };
  }
  if (lower.includes('лечен') || lower.includes('исцел') || category === 'heal') {
    return {
      badge: 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300',
      total: 'text-emerald-300'
    };
  }
  if (lower.includes('ярость') || category === 'rage') {
    return {
      badge: 'bg-red-500/20 border-red-400/50 text-red-200',
      total: 'text-red-300'
    };
  }
  if (lower.includes('скрыт') || category === 'sneak') {
    return {
      badge: 'bg-emerald-500/15 border-emerald-400/45 text-emerald-200',
      total: 'text-emerald-300'
    };
  }
  if (lower.includes('благосл') || category === 'hit') {
    return {
      badge: 'bg-amber-500/15 border-amber-400/45 text-amber-200',
      total: 'text-amber-300'
    };
  }
  if (category === 'bonus') {
    return {
      badge: 'bg-amber-500/15 border-amber-400/40 text-amber-300',
      total: 'text-amber-300'
    };
  }
  return {
    badge: 'bg-rose-500/15 border-rose-400/40 text-rose-200',
    total: 'text-rose-200'
  };
};


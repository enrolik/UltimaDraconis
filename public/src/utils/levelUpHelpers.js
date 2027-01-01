import { getProficiencyBonus, getModifier, createUniqueId } from './dndHelpers.js';

let cachedClassesPromise = null;

export function loadClassesCatalog() {
  if (!cachedClassesPromise) {
    cachedClassesPromise = import('../data/compendium/classes.json')
      .then((mod) => {
        const data = mod?.default ?? mod;
        return Array.isArray(data) ? data : [];
      })
      .catch(() => {
        cachedClassesPromise = null;
        return [];
      });
  }
  return cachedClassesPromise;
}

export const ABILITY_OPTIONS = [
  { key: 'str', label: 'Сила', short: 'СИЛ' },
  { key: 'dex', label: 'Ловкость', short: 'ЛОВ' },
  { key: 'con', label: 'Телосложение', short: 'ТЕЛ' },
  { key: 'int', label: 'Интеллект', short: 'ИНТ' },
  { key: 'wis', label: 'Мудрость', short: 'МДР' },
  { key: 'cha', label: 'Харизма', short: 'ХАР' }
];

const CLASS_SPELL_ABILITY_MAP = {
  class_wizard: 'int',
  class_artificer: 'int',
  class_magus: 'int',
  class_cleric: 'wis',
  class_druid: 'wis',
  class_ranger: 'wis',
  class_shaman: 'wis',
  class_bard: 'cha',
  class_paladin: 'cha',
  class_sorcerer: 'cha',
  class_warlock: 'cha'
};

export function getClassDefaultSpellAbility(classId) {
  return CLASS_SPELL_ABILITY_MAP[classId] || null;
}

export function normalizeClassText(val) {
  return String(val || '')
    .trim()
    .toLowerCase()
    .replace(/ё/g, 'е');
}

export function findClassEntry(classes, classId, className) {
  if (!Array.isArray(classes) || classes.length === 0) return null;
  if (classId) {
    const byId = classes.find((c) => c.id === classId);
    if (byId) return byId;
  }
  const needle = normalizeClassText(className);
  if (!needle) return null;

  const exact = classes.find((c) => normalizeClassText(c.name) === needle);
  if (exact) return exact;

  // Match base Russian name before parenthesis, e.g. "Кулачник (Pugilist)" -> "Кулачник"
  const baseMatch = classes.find((c) => {
    const base = normalizeClassText(String(c.name || '').split('(')[0]);
    return base && (needle === base || needle.startsWith(`${base} `));
  });
  if (baseMatch) return baseMatch;

  return classes.find((c) => needle.includes(normalizeClassText(String(c.name || '').split('(')[0]))) || null;
}

export function findSubclassEntry(classEntry, subclassName) {
  if (!classEntry || !Array.isArray(classEntry.subclasses) || !subclassName) return null;
  const needle = normalizeClassText(subclassName);
  return (
    classEntry.subclasses.find((s) => normalizeClassText(s.name) === needle) ||
    classEntry.subclasses.find((s) => {
      const base = normalizeClassText(String(s.name || '').split('(')[0]);
      return base && base === needle;
    }) ||
    null
  );
}

export function parseHitDieSides(hitDieStr, fallback = 8) {
  const m = String(hitDieStr || '').trim().match(/(\d+)?\s*[dдк]\s*(\d+)/i);
  if (!m) return fallback;
  const sides = parseInt(m[2], 10);
  if (!Number.isFinite(sides)) return fallback;
  return Math.max(4, Math.min(20, sides));
}

export function getAverageHpGain(hitDieSides) {
  return Math.floor(hitDieSides / 2) + 1;
}

export function getSubclassUnlockLevel(classEntry) {
  if (!classEntry || !Array.isArray(classEntry.subclasses) || classEntry.subclasses.length === 0) {
    return null;
  }
  const levels = classEntry.subclasses.flatMap((s) =>
    (Array.isArray(s.features) ? s.features : [])
      .map((f) => Number(f?.level))
      .filter((n) => Number.isFinite(n) && n >= 1 && n <= 20)
  );
  if (levels.length > 0) return Math.min(...levels);
  return 3;
}

export function getAsiLevels(classEntry) {
  if (!classEntry || !Array.isArray(classEntry.progression)) {
    return [4, 8, 12, 16, 19];
  }
  const found = classEntry.progression
    .filter((row) => /увеличен|характеристик/i.test(String(row?.features || '')))
    .map((row) => Number(row.level))
    .filter((n) => Number.isFinite(n) && n >= 1 && n <= 20);
  return found.length > 0 ? found : [4, 8, 12, 16, 19];
}

export function getSpellSlotsArray(classEntry, level) {
  const empty = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  if (!classEntry || !Array.isArray(classEntry.progression)) return empty;
  const row = classEntry.progression.find((r) => Number(r.level) === Number(level));
  if (!row) return empty;

  if (Array.isArray(row.slots) && row.slots.some((n) => Number(n) > 0)) {
    return empty.map((_, idx) => Math.max(0, Number(row.slots[idx]) || 0));
  }

  // Pact Magic casters (e.g., Warlock, Shaman)
  const pactSlots = parseInt(row.extra?.pactSlots, 10);
  const slotLvl = parseInt(row.extra?.slotLvl, 10);
  if (Number.isFinite(pactSlots) && pactSlots > 0 && Number.isFinite(slotLvl) && slotLvl >= 1 && slotLvl <= 9) {
    const out = [...empty];
    out[slotLvl - 1] = pactSlots;
    return out;
  }

  return empty;
}

export function getSpellSlotDiffs(classEntry, fromLevel, toLevel) {
  const before = getSpellSlotsArray(classEntry, fromLevel);
  const after = getSpellSlotsArray(classEntry, toLevel);
  const isPact = Boolean(
    classEntry?.progression?.some((r) => r.extra?.pactSlots && r.extra?.slotLvl)
  );
  const changes = [];
  for (let i = 0; i < 9; i++) {
    if (before[i] !== after[i] || after[i] > 0) {
      changes.push({
        circle: i + 1,
        before: before[i],
        after: after[i],
        changed: before[i] !== after[i]
      });
    }
  }
  return {
    hasAny: changes.length > 0,
    hasChanges: changes.some((c) => c.changed),
    isPact,
    before,
    after,
    changes
  };
}

export function getExtraColumnsDiff(classEntry, fromLevel, toLevel) {
  if (!classEntry || !Array.isArray(classEntry.extraColumns) || !Array.isArray(classEntry.progression)) {
    return [];
  }
  const rowFrom = classEntry.progression.find((r) => Number(r.level) === Number(fromLevel));
  const rowTo = classEntry.progression.find((r) => Number(r.level) === Number(toLevel));
  if (!rowTo) return [];

  return classEntry.extraColumns
    .map((col) => {
      const before = String(rowFrom?.extra?.[col.key] ?? '—');
      const after = String(rowTo?.extra?.[col.key] ?? '—');
      return {
        key: col.key,
        label: col.label,
        before,
        after,
        changed: before !== after
      };
    })
    .filter((item) => item.changed || (item.after && item.after !== '—'));
}

function summarizeText(text, maxLen = 140) {
  const clean = String(text || '')
    .split('\n')
    .filter((line) => {
      const t = line.trim();
      if (!t) return false;
      if (/^\|[\s:|-]+\|$/.test(t)) return false;
      return true;
    })
    .map((line) =>
      line
        .trim()
        .replace(/^#{1,6}\s+/, '')
        .replace(/^\|+|\|+$/g, '')
        .replace(/\s*\|\s*/g, ' — ')
    )
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trim()}…`;
}

const PROGRESSION_UPGRADE_DESCRIPTIONS = {
  'class_druid:улучшение дикой формы (по 1/2)':
    'Ваш «Дикий облик» становится сильнее: теперь вы можете превращаться в зверей с показателем опасности до 1/2 и скоростью плавания (но всё ещё без скорости полёта). Остальные правила соответствуют базовому умению «Дикий облик».',
  'class_druid:улучшение дикой формы (по 1)':
    'Ваш «Дикий облик» достигает нового предела: теперь вы можете превращаться в зверей с показателем опасности до 1, включая существ со скоростью полёта. Остальные правила соответствуют базовому умению «Дикий облик».',
  'class_cleric:божественный канал (2/отдых)':
    'Теперь вы можете использовать умение «Божественный канал» дважды между короткими или продолжительными отдыхами. Завершение короткого или продолжительного отдыха восстанавливает все потраченные использования.',
  'class_cleric:божественный канал (3/отдых)':
    'Теперь вы можете использовать умение «Божественный канал» трижды между короткими или продолжительными отдыхами. Завершение короткого или продолжительного отдыха восстанавливает все потраченные использования.',
  'class_cleric:улучшение божественного вмешательства':
    'Ваше умение «Божественное вмешательство» теперь срабатывает автоматически при каждом обращении к божеству — бросок процентного кубика больше не требуется. После успешного вмешательства вы не можете использовать его повторно в течение 7 дней.',
  'class_ranger:улучшение избранного врага':
    'Вы выбираете ещё одного избранного врага, а также изучаете связанный с ним язык (если он им говорит). Вы получаете те же преимущества при выслеживании и проверках знаний, что и от базового умения «Избранный враг».',
  'class_ranger:улучшение исследователя природы':
    'Вы выбираете ещё один тип избранной местности и получаете в ней все преимущества базового умения «Исследователь природы» (удвоенный бонус мастерства для Интеллекта и Мудрости, скорость путешествий и ориентирование).',
  'class_alchemist:улучшенные зелья':
    'Ваши алхимические бомбы и зелья становятся мощнее за счёт накопленного опыта: увеличиваются урон и эффективность формул, доступных вашему классу, в соответствии с таблицей прогрессии алхимика.',
  'class_blood_hunter:изначальный обряд':
    'Вы изучаете ещё один Изначальный обряд для умения «Алый обряд»: Обряд пламени (урон огнём), Обряд мороза (урон холодом) или Обряд бури (урон электричеством). Выберите один обряд, который ещё не знаете.',
  'class_blood_hunter:тайный обряд':
    'Вы изучаете один Тайный обряд для умения «Алый обряд»: Обряд мёртвых (некротический урон), Обряд рёва (урон звуком) или Обряд провидца (психический урон). Он подчиняется общим правилам вашего «Алого обряда».'
};

const PARENT_FEATURE_ALIASES = [
  { match: /улучшение дикой формы/i, parent: 'дикий облик' },
  { match: /божественный канал/i, parent: 'божественный канал' },
  { match: /божественного вмешательства/i, parent: 'божественное вмешательство' },
  { match: /избранного врага/i, parent: 'избранный враг' },
  { match: /исследователя природы/i, parent: 'исследователь природы' },
  { match: /алый обряд|изначальный обряд|тайный обряд/i, parent: 'алый обряд' },
  { match: /проклятая кровь/i, parent: 'проклятая кровь' },
  { match: /улучшенные зелья/i, parent: 'бомбы' },
  { match: /сильный критический удар/i, parent: 'сильный критический удар' },
  { match: /дополнительная атака/i, parent: 'дополнительная атака' },
  { match: /всплеск действий/i, parent: 'всплеск действий' },
  { match: /несгибаемый|упорный/i, parent: 'несгибаемый' },
  { match: /уничтожение нежити/i, parent: 'уничтожение нежити' },
  { match: /таинственный арканум/i, parent: 'таинственный арканум' },
  { match: /великий дух тотема/i, parent: 'великий дух тотема' },
  { match: /вдохновение барда/i, parent: 'вдохновение барда' },
  { match: /песнь отдыха/i, parent: 'песнь отдыха' },
  { match: /тайны магии/i, parent: 'тайны магии' },
  { match: /компетентность/i, parent: 'компетентность' },
  { match: /аура защиты/i, parent: 'аура защиты' },
  { match: /аура отваги/i, parent: 'аура отваги' },
  { match: /метамагия/i, parent: 'метамагия' },
  { match: /псионическое мастерство/i, parent: 'псионическое мастерство' },
  { match: /псионическое усиление/i, parent: 'псионическое усиление' },
  { match: /боевой клич/i, parent: 'боевой клич' },
  { match: /удивительный интеллект/i, parent: 'удивительный интеллект' },
  { match: /ускоренные рефлексы/i, parent: 'ускоренные рефлексы' }
];

function getScaledFeatureDescription(classEntry, featureLabel, lvl) {
  const id = classEntry?.id || '';
  const norm = normalizeClassText(featureLabel);

  // Воин
  if (id === 'class_fighter') {
    if (norm.includes('дополнительная атака')) {
      const attacks = lvl >= 20 ? 4 : lvl >= 11 ? 3 : 2;
      return `Если вы в свой ход совершаете действие «Атака», вы можете совершить ${attacks} атаки вместо одной.`;
    }
    if (norm.includes('всплеск действий')) {
      const uses = lvl >= 17 ? 'дважды' : 'один раз';
      const limitNote = lvl >= 17 ? ' (но не более одного раза за ход)' : '';
      return `В свой ход вы можете совершить одно дополнительное действие помимо обычного и бонусного. Вы можете использовать это умение ${uses} между короткими или продолжительными отдыхами${limitNote}.`;
    }
    if (norm.includes('несгибаемый') || norm.includes('упорный')) {
      const uses = lvl >= 17 ? 'трижды' : lvl >= 13 ? 'дважды' : 'один раз';
      return `Вы можете перебросить проваленный спасбросок и должны использовать новый результат. Вы можете использовать это умение ${uses} между продолжительными отдыхами.`;
    }
  }

  // Варвар
  if (id === 'class_barbarian') {
    if (norm.includes('сильный критический удар')) {
      const extraDice = lvl >= 17 ? '3 дополнительные кости' : lvl >= 13 ? '2 дополнительные кости' : '1 дополнительную кость';
      return `При критическом попадании рукопашной атакой оружием вы добавляете ${extraDice} урона оружия.`;
    }
  }

  // Бард
  if (id === 'class_bard') {
    if (norm.includes('вдохновение барда')) {
      const die = lvl >= 15 ? 'к12' : lvl >= 10 ? 'к10' : lvl >= 5 ? 'к8' : 'к6';
      const reset =
        lvl >= 5
          ? 'Потраченные кости восстанавливаются после короткого или продолжительного отдыха.'
          : 'Потраченные кости восстанавливаются после продолжительного отдыха.';
      return `Бонусным действием вы даруете союзнику в пределах 60 фт. кость Вдохновения барда (${die}), которую он может прибавить к проверке характеристики, броску атаки или спасброску в течение 10 минут. Количество использований равно модификатору Харизмы (минимум 1). ${reset}`;
    }
    if (norm.includes('песнь отдыха')) {
      const die = lvl >= 17 ? '1к12' : lvl >= 13 ? '1к10' : lvl >= 9 ? '1к8' : '1к6';
      return `Во время короткого отдыха вы можете исполнить вдохновляющую песню: все союзники, слышащие вас и потратившие кости хитов для лечения, восстанавливают дополнительно ${die} хитов.`;
    }
    if (norm.includes('компетентность')) {
      const count = lvl >= 10 ? 'ещё 2 навыка (всего 4)' : '2 навыка';
      return `Выберите ${count}, которыми вы владеете: ваш бонус мастерства удваивается при любых проверках характеристик с использованием этих навыков.`;
    }
    if (norm.includes('тайны магии')) {
      const total = lvl >= 18 ? 6 : lvl >= 14 ? 4 : 2;
      const word = total >= 5 ? 'заклинаний' : 'заклинания';
      return `Вы изучаете 2 заклинания из списка любого класса (всего открыто ${total} тайных ${word}). Они считаются заклинаниями барда и не учитываются в общем пределе известных заклинаний.`;
    }
  }

  // Жрец
  if (id === 'class_cleric') {
    if (norm.includes('уничтожение нежити')) {
      const cr = lvl >= 17 ? '4' : lvl >= 14 ? '3' : lvl >= 11 ? '2' : lvl >= 8 ? '1' : '1/2';
      return `Когда нежить проваливает спасбросок против вашего «Изгнания нежити», она мгновенно уничтожается, если её показатель опасности (ПО) равен ${cr} или ниже.`;
    }
    if (norm.includes('божественный канал')) {
      const uses = lvl >= 18 ? 'трижды' : lvl >= 6 ? 'дважды' : 'один раз';
      return `Вы можете использовать умение «Божественный канал» ${uses} между короткими или продолжительными отдыхами. Завершение короткого или продолжительного отдыха восстанавливает все использования.`;
    }
    if (norm.includes('божественное вмешательство') && lvl >= 20) {
      return `Ваше обращение к божеству теперь срабатывает автоматически — бросок процентного кубика больше не требуется. После успешного вмешательства вы не можете использовать его повторно в течение 7 дней.`;
    }
  }

  // Друид
  if (id === 'class_druid') {
    if (norm.includes('дикий облик') || norm.includes('улучшение дикой формы')) {
      if (lvl >= 8) {
        return `Действием вы можете 2 раза между короткими или продолжительными отдыхами принять облик зверя с ПО до 1 (включая существ со скоростью плавания и полёта). Облик держится до половины уровня друида в часах.`;
      }
      if (lvl >= 4) {
        return `Действием вы можете 2 раза между короткими или продолжительными отдыхами принять облик зверя с ПО до 1/2 (включая плавающих существ, но без скорости полёта). Облик держится до половины уровня друида в часах.`;
      }
    }
  }

  // Паладин
  if (id === 'class_paladin') {
    if (norm.includes('аура защиты')) {
      const dist = lvl >= 18 ? '30 фт.' : '10 фт.';
      return `Пока вы в сознании, вы и все дружественные существа в пределах ${dist} получаете бонус к спасброскам, равный вашему модификатору Харизмы (минимум +1).`;
    }
    if (norm.includes('аура отваги')) {
      const dist = lvl >= 18 ? '30 фт.' : '10 фт.';
      return `Пока вы в сознании, вы и все дружественные существа в пределах ${dist} не можете быть испуганы.`;
    }
  }

  // Плут
  if (id === 'class_rogue') {
    if (norm.includes('компетентность')) {
      const note =
        lvl >= 6
          ? 'ещё 2 навыка (всего 4 навыка или воровские инструменты)'
          : '2 навыка (или один навык и воровские инструменты)';
      return `Выберите ${note}: ваш бонус мастерства удваивается при любых проверках с их использованием.`;
    }
  }

  // Чародей
  if (id === 'class_sorcerer') {
    if (norm.includes('метамагия')) {
      const count = lvl >= 17 ? 4 : lvl >= 10 ? 3 : 2;
      return `Вы знаете ${count} варианта Метамагии и можете усиливать свои заклинания за единицы чародейства.`;
    }
  }

  // Колдун
  if (id === 'class_warlock') {
    if (norm.includes('таинственный арканум')) {
      const circle = lvl >= 17 ? 9 : lvl >= 15 ? 8 : lvl >= 13 ? 7 : 6;
      return `Выберите одно заклинание колдуна ${circle}-го круга в качестве арканума. Вы можете сотворять его один раз без траты ячейки заклинания и восстанавливаете использование после продолжительного отдыха.`;
    }
  }

  // Военачальник
  if (id === 'class_warlord') {
    if (norm.includes('боевой клич')) {
      const uses = lvl >= 17 ? '3 раза' : lvl >= 13 ? '2 раза' : '1 раз';
      return `Вы можете вдохновлять союзников боевым кличем ${uses} между отдыхами, даруя им преимущества согласно правилам класса.`;
    }
  }

  // Мистик
  if (id === 'class_mystic') {
    if (norm.includes('псионическое усиление')) {
      const die = lvl >= 14 ? '2к8' : '1к8';
      return `Один раз в каждый ваш ход при попадании атакой оружием вы можете нанести дополнительно ${die} урона психической энергией.`;
    }
    if (norm.includes('псионическое мастерство')) {
      const uses = lvl >= 17 ? '4 раза' : lvl >= 15 ? '3 раза' : lvl >= 13 ? '2 раза' : '1 раз';
      return `Вы можете применять особое псионическое усиление ${uses} между продолжительными отдыхами.`;
    }
  }

  // Савант
  if (id === 'class_savant') {
    if (norm.includes('удивительный интеллект')) {
      const die = lvl >= 15 ? 'к12' : lvl >= 10 ? 'к10' : lvl >= 5 ? 'к8' : 'к6';
      return `Ваша кость «Удивительного интеллекта» теперь равна ${die}.`;
    }
    if (norm.includes('ускоренные рефлексы')) {
      const count = lvl >= 17 ? '3 реакции' : '2 реакции';
      return `Теперь между своими ходами вы можете совершать до ${count} (не более одной реакции на один триггер).`;
    }
  }

  // Шаман
  if (id === 'class_shaman') {
    if (norm.includes('великий дух тотема')) {
      const circle = lvl >= 17 ? 9 : lvl >= 15 ? 8 : lvl >= 13 ? 7 : 6;
      return `Выберите одно заклинание шамана ${circle}-го круга. Вы можете сотворять его один раз без траты ячейки заклинания и восстанавливаете использование после продолжительного отдыха.`;
    }
  }

  // Кровавый охотник
  if (id === 'class_blood_hunter') {
    if (norm.includes('проклятая кровь')) {
      const uses = lvl >= 17 ? '4 раза' : lvl >= 13 ? '3 раза' : lvl >= 6 ? '2 раза' : '1 раз';
      return `Вы можете использовать Проклятия крови ${uses} между короткими или продолжительными отдыхами.`;
    }
  }

  return null;
}

function findUpgradeDescription(classEntry, featureLabel, lvl) {
  const scaled = getScaledFeatureDescription(classEntry, featureLabel, lvl);
  if (scaled) return scaled;

  const normLabel = normalizeClassText(featureLabel);
  const directKey = `${classEntry.id}:${normLabel}`;
  if (PROGRESSION_UPGRADE_DESCRIPTIONS[directKey]) {
    return PROGRESSION_UPGRADE_DESCRIPTIONS[directKey];
  }

  const allDetailed = Array.isArray(classEntry.detailedFeatures) ? classEntry.detailedFeatures : [];
  const baseBeforeParen = normalizeClassText(featureLabel.split('(')[0]);

  let parent =
    allDetailed.find((f) => normalizeClassText(f?.name) === baseBeforeParen) ||
    allDetailed.find((f) => {
      const fn = normalizeClassText(f?.name);
      return fn && baseBeforeParen && (fn.includes(baseBeforeParen) || baseBeforeParen.includes(fn));
    }) ||
    null;

  if (!parent) {
    const aliasRule = PARENT_FEATURE_ALIASES.find((r) => r.match.test(featureLabel));
    if (aliasRule) {
      parent = allDetailed.find((f) => normalizeClassText(f?.name).includes(aliasRule.parent)) || null;
    }
  }

  if (parent && (parent.desc || parent.description)) {
    const baseDesc = String(parent.desc || parent.description).trim();
    return `Улучшение на ${lvl} уровне: ${featureLabel}.\n\n${baseDesc}`;
  }

  return `${featureLabel} — классовое умение «${classEntry.name}», открываемое или усиливаемое на ${lvl} уровне.`;
}

export function buildFeatureCandidates(classEntry, targetLevel, subclassEntry = null) {
  const lvl = Number(targetLevel);
  const items = [];
  const seenNames = new Set();

  const pushItem = (raw) => {
    const name = String(raw?.name || '').trim();
    if (!name) return;
    const norm = normalizeClassText(name);
    if (seenNames.has(norm)) return;
    seenNames.add(norm);
    const description = String(raw?.description || raw?.desc || '').trim();
    items.push({
      id: raw.id,
      name,
      level: lvl,
      source: raw.source || classEntry?.name || 'Класс',
      category: raw.category || 'Класс',
      summary: summarizeText(description),
      description,
      classId: classEntry?.id || '',
      subclassName: raw.subclassName || ''
    });
  };

  if (classEntry && Array.isArray(classEntry.detailedFeatures)) {
    classEntry.detailedFeatures
      .filter(
        (f) =>
          Number(f?.level) === lvl &&
          !/увеличен.*характеристик|повышен.*характеристик/i.test(String(f?.name || ''))
      )
      .forEach((f, idx) => {
        const scaledDesc = getScaledFeatureDescription(classEntry, f.name, lvl);
        pushItem({
          id: `${classEntry.id}_lvl${lvl}_cf_${idx}_${normalizeClassText(f.name).replace(/[^a-zа-я0-9]+/g, '_')}`,
          name: f.name,
          desc: scaledDesc || f.desc || f.description || '',
          source: classEntry.name,
          category: 'Класс'
        });
      });
  }

  // Also include subclass features unlocked at this level
  if (subclassEntry && Array.isArray(subclassEntry.features)) {
    subclassEntry.features
      .filter((f) => Number(f?.level) === lvl)
      .forEach((f, idx) => {
        pushItem({
          id: `${classEntry?.id || 'cls'}_lvl${lvl}_sf_${idx}_${normalizeClassText(f.name).replace(/[^a-zа-я0-9]+/g, '_')}`,
          name: f.name,
          desc: f.desc || f.description || '',
          source: subclassEntry.name,
          category: 'Подкласс',
          subclassName: subclassEntry.name
        });
      });
  }

  // Fill any remaining progression table names with their real parent/upgrade description
  if (classEntry && Array.isArray(classEntry.progression)) {
    const row = classEntry.progression.find((r) => Number(r.level) === lvl);
    const rawFeatures = String(row?.features || '').trim();
    if (rawFeatures && rawFeatures !== '—') {
      const unlockLvl = getSubclassUnlockLevel(classEntry);
      rawFeatures
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean)
        .forEach((part, idx) => {
          const norm = normalizeClassText(part);
          if (!norm) return;
          if (/увеличен|характеристик/i.test(part)) return;
          if (seenNames.has(norm)) return;
          // Skip redundant generic subclass header line if we already chose a subclass and added its features
          if (
            subclassEntry &&
            lvl === unlockLvl &&
            /путь|домен|круг|коллег|клятв|архетип|традиц|покровител|происхожд|спец|орден|бойцовский клуб|академи|поле исслед/i.test(part)
          ) {
            return;
          }
          // Skip if an existing detailed feature name contains this phrase
          const alreadyCovered = Array.from(seenNames).some(
            (n) => n.includes(norm) || norm.includes(n)
          );
          if (alreadyCovered) return;
          pushItem({
            id: `${classEntry.id}_lvl${lvl}_pf_${idx}_${norm.replace(/[^a-zа-я0-9]+/g, '_')}`,
            name: part,
            desc: findUpgradeDescription(classEntry, part, lvl),
            source: classEntry.name,
            category: 'Класс'
          });
        });
    }
  }

  return items;
}

export function buildLevelUpPreview({
  char,
  classEntry,
  fromLevel,
  toLevel,
  subclassName = ''
}) {
  const hitDieSides = classEntry
    ? parseHitDieSides(classEntry.hitDie, 8)
    : parseHitDieSides(char?.hitDice, 8);
  const conMod = getModifier(char?.stats?.con);
  const avgDie = getAverageHpGain(hitDieSides);
  const profBefore = getProficiencyBonus(fromLevel);
  const profAfter = getProficiencyBonus(toLevel);
  const subclassUnlockLevel = getSubclassUnlockLevel(classEntry);
  const asiLevels = getAsiLevels(classEntry);
  const spellDiff = getSpellSlotDiffs(classEntry, fromLevel, toLevel);
  const extrasDiff = getExtraColumnsDiff(classEntry, fromLevel, toLevel);
  const subclassEntry = findSubclassEntry(classEntry, subclassName);
  const featureCandidates = buildFeatureCandidates(classEntry, toLevel, subclassEntry);

  const needsSubclass =
    Boolean(classEntry?.subclasses?.length) &&
    subclassUnlockLevel !== null &&
    toLevel >= subclassUnlockLevel &&
    !char?.subclassName;

  const isSubclassUnlockLevel =
    Boolean(classEntry?.subclasses?.length) && subclassUnlockLevel === toLevel;

  const isAsiLevel = asiLevels.includes(toLevel);

  return {
    hitDieSides,
    conMod,
    avgDie,
    profBefore,
    profAfter,
    profChanged: profBefore !== profAfter,
    subclassUnlockLevel,
    needsSubclass,
    isSubclassUnlockLevel,
    isAsiLevel,
    spellDiff,
    extrasDiff,
    subclassEntry,
    featureCandidates
  };
}

function parsePositiveInt(val) {
  const s = String(val ?? '').trim();
  if (!s || s === '—' || s === '-') return null;
  if (/не огранич|∞|безлим/i.test(s)) return 99;
  const m = s.match(/\d+/);
  if (!m) return null;
  const n = parseInt(m[0], 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function getDesiredClassResources(classEntry, toLevel, statsAfter) {
  if (!classEntry) return [];
  const lvl = Math.max(1, Math.min(20, Number(toLevel) || 1));
  const row = Array.isArray(classEntry.progression)
    ? classEntry.progression.find((r) => Number(r.level) === lvl)
    : null;
  const extra = row?.extra || {};
  const chaMod = getModifier(statsAfter?.cha ?? 10);
  const specs = [];

  switch (classEntry.id) {
    case 'class_fighter':
      specs.push({ name: 'Второе дыхание', aliases: ['второе дыхание'], max: 1, resetOn: 'short' });
      if (lvl >= 2) {
        specs.push({
          name: 'Всплеск действий',
          aliases: ['всплеск действий'],
          max: lvl >= 17 ? 2 : 1,
          resetOn: 'short'
        });
      }
      if (lvl >= 9) {
        specs.push({
          name: 'Несгибаемый',
          aliases: ['несгибаемый', 'упорный'],
          max: lvl >= 17 ? 3 : lvl >= 13 ? 2 : 1,
          resetOn: 'long'
        });
      }
      break;
    case 'class_barbarian': {
      const rages = parsePositiveInt(extra.rages) ?? (lvl >= 20 ? 99 : lvl >= 17 ? 6 : lvl >= 12 ? 5 : lvl >= 6 ? 4 : lvl >= 3 ? 3 : 2);
      specs.push({ name: 'Ярость', aliases: ['ярость'], max: rages, resetOn: 'long' });
      break;
    }
    case 'class_monk':
      if (lvl >= 2) {
        const ki = parsePositiveInt(extra.ki) ?? lvl;
        specs.push({ name: 'Очки Ки', aliases: ['очки ки', 'очки ци', 'ки', 'ци'], max: ki, resetOn: 'short' });
      }
      break;
    case 'class_bard':
      specs.push({
        name: 'Вдохновение барда',
        aliases: ['вдохновение барда', 'бардовское вдохновение'],
        max: Math.max(1, chaMod),
        resetOn: lvl >= 5 ? 'short' : 'long'
      });
      break;
    case 'class_cleric':
      if (lvl >= 2) {
        const cd = parsePositiveInt(extra.cd) ?? (lvl >= 18 ? 3 : lvl >= 6 ? 2 : 1);
        specs.push({ name: 'Божественный канал', aliases: ['божественный канал'], max: cd, resetOn: 'short' });
      }
      break;
    case 'class_druid':
      if (lvl >= 2) {
        specs.push({ name: 'Дикий облик', aliases: ['дикий облик'], max: 2, resetOn: 'short' });
      }
      break;
    case 'class_paladin':
      specs.push({
        name: 'Наложение рук (хиты)',
        aliases: ['наложение рук (хиты)', 'наложение рук'],
        max: lvl * 5,
        resetOn: 'long'
      });
      specs.push({
        name: 'Божественное чувство',
        aliases: ['божественное чувство'],
        max: Math.max(1, 1 + chaMod),
        resetOn: 'long'
      });
      break;
    case 'class_pugilist': {
      const moxie = parsePositiveInt(extra.moxie);
      if (moxie) {
        specs.push({ name: 'Мокси', aliases: ['мокси'], max: moxie, resetOn: 'short' });
      }
      break;
    }
    case 'class_mystic': {
      const psi = parsePositiveInt(extra.psiPts);
      if (psi) {
        specs.push({ name: 'Очки псионики', aliases: ['очки псионики', 'пси-очки'], max: psi, resetOn: 'long' });
      }
      break;
    }
    case 'class_blood_hunter': {
      const curses = parsePositiveInt(extra.curses);
      if (curses) {
        specs.push({ name: 'Кровавый маледикт', aliases: ['кровавый маледикт'], max: curses, resetOn: 'short' });
      }
      break;
    }
    case 'class_warlord': {
      const pool = parsePositiveInt(extra.leadPool);
      if (pool) {
        specs.push({ name: 'Кости лидерства', aliases: ['кости лидерства'], max: pool, resetOn: 'short' });
      }
      break;
    }
    case 'class_savant': {
      const focus = parsePositiveInt(extra.focus);
      if (focus) {
        specs.push({ name: 'Фокус', aliases: ['фокус'], max: focus, resetOn: 'short' });
      }
      break;
    }
    case 'class_alchemist': {
      const reagents = parsePositiveInt(extra.reagents);
      if (reagents) {
        specs.push({ name: 'Кости реагентов', aliases: ['кости реагентов'], max: reagents, resetOn: 'long' });
      }
      break;
    }
    default:
      break;
  }

  return specs;
}

export function getClassResourceUpdates(classEntry, toLevel, existingResources = [], statsAfter = null) {
  const specs = getDesiredClassResources(classEntry, toLevel, statsAfter);
  if (specs.length === 0) {
    return { updates: [], nextResources: Array.isArray(existingResources) ? existingResources : [] };
  }

  const nextResources = (Array.isArray(existingResources) ? existingResources : []).map((r) => ({ ...r }));
  const updates = [];

  specs.forEach((spec) => {
    const specKey = getClassResourcePresetKey(spec.name);
    const idx = nextResources.findIndex((r) => {
      if (specKey && getClassResourcePresetKey(r?.name) === specKey) return true;
      const norm = normalizeClassText(r?.name);
      return spec.aliases.some((alias) => norm === alias || norm.includes(alias));
    });

    if (idx === -1) {
      const created = {
        id: createUniqueId('res'),
        name: spec.name,
        current: spec.max,
        max: spec.max,
        resetOn: spec.resetOn
      };
      nextResources.push(created);
      updates.push({
        name: spec.name,
        action: 'add',
        beforeMax: 0,
        afterMax: spec.max,
        resetOn: spec.resetOn
      });
    } else {
      const existing = nextResources[idx];
      const prevMax = Math.max(0, Number(existing.max) || 0);
      const prevReset = existing.resetOn || 'short';
      const maxChanged = prevMax !== spec.max;
      const resetChanged = prevReset !== spec.resetOn;
      if (maxChanged || resetChanged) {
        const prevCur = Math.max(0, Number(existing.current) || 0);
        const deltaMax = Math.max(0, spec.max - prevMax);
        nextResources[idx] = {
          ...existing,
          max: spec.max,
          current: Math.min(spec.max, prevCur + deltaMax),
          resetOn: spec.resetOn
        };
        updates.push({
          name: existing.name || spec.name,
          action: 'update',
          beforeMax: prevMax,
          afterMax: spec.max,
          resetOn: spec.resetOn,
          resetChanged
        });
      }
    }
  });

  return { updates, nextResources };
}

const CLASS_RESOURCE_I18N_MAP = [
  {
    key: 'resPreset.secondWind',
    exact: ['второе дыхание', 'друге дихання', 'second wind'],
    includes: ['второе дыхание', 'друге дихання', 'second wind']
  },
  {
    key: 'resPreset.actionSurge',
    exact: ['всплеск действий', 'сплеск дій', 'action surge'],
    includes: ['всплеск действий', 'сплеск дій', 'action surge']
  },
  {
    key: 'resPreset.indomitable',
    exact: ['несгибаемый', 'упорный', 'незламний', 'indomitable'],
    includes: ['несгибаемый', 'незламний', 'indomitable']
  },
  {
    key: 'resPreset.rage',
    exact: ['ярость', 'лють', 'rage'],
    includes: ['ярость', 'лють']
  },
  {
    key: 'resPreset.kiPoints',
    exact: ['очки ки', 'очки ци', 'ки', 'ци', 'очки кі', 'кі', 'ki points', 'ki'],
    includes: ['очки ки', 'очки ци', 'очки кі', 'ki points']
  },
  {
    key: 'resPreset.bardicInsp',
    exact: ['вдохновение барда', 'бардовское вдохновение', 'натхнення барда', 'бардівське натхнення', 'bardic inspiration'],
    includes: ['вдохновение барда', 'бардовское вдохновение', 'натхнення барда', 'бардівське натхнення', 'bardic inspiration']
  },
  {
    key: 'resPreset.channelDivinity',
    exact: ['божественный канал', 'божественний канал', 'channel divinity'],
    includes: ['божественный канал', 'божественний канал', 'channel divinity']
  },
  {
    key: 'resPreset.wildShape',
    exact: ['дикий облик', 'дика подоба', 'дикий вигляд', 'wild shape'],
    includes: ['дикий облик', 'дика подоба', 'дикий вигляд', 'wild shape']
  },
  {
    key: 'resPreset.layOnHands',
    exact: ['наложение рук (хиты)', 'наложение рук', 'накладання рук (хіти)', 'накладання рук', 'lay on hands (hp)', 'lay on hands'],
    includes: ['наложение рук', 'накладання рук', 'lay on hands']
  },
  {
    key: 'resPreset.divineSense',
    exact: ['божественное чувство', 'божественне чуття', 'божественне відчуття', 'divine sense'],
    includes: ['божественное чувство', 'божественне чуття', 'божественне відчуття', 'divine sense']
  },
  {
    key: 'resPreset.moxie',
    exact: ['мокси', 'моксі', 'moxie'],
    includes: ['мокси', 'моксі']
  },
  {
    key: 'resPreset.psiPoints',
    exact: ['очки псионики', 'пси-очки', 'очки псіоніки', 'псі-очки', 'psi points'],
    includes: ['очки псионики', 'пси-очки', 'очки псіоніки', 'псі-очки', 'psi points']
  },
  {
    key: 'resPreset.bloodMaledict',
    exact: ['кровавый маледикт', 'кривавий маледикт', 'blood maledict'],
    includes: ['кровавый маледикт', 'кривавий маледикт', 'blood maledict']
  },
  {
    key: 'resPreset.leadershipDice',
    exact: ['кости лидерства', 'кістки лідерства', 'leadership dice'],
    includes: ['кости лидерства', 'кістки лідерства', 'leadership dice']
  },
  {
    key: 'resPreset.focus',
    exact: ['фокус', 'focus'],
    includes: []
  },
  {
    key: 'resPreset.reagentDice',
    exact: ['кости реагентов', 'кістки реагентів', 'reagent dice'],
    includes: ['кости реагентов', 'кістки реагентів', 'reagent dice']
  }
];

export function getClassResourcePresetKey(resourceName) {
  const norm = String(resourceName || '')
    .trim()
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[’ʼ]/g, "'");
  if (!norm) return null;
  for (const entry of CLASS_RESOURCE_I18N_MAP) {
    if (entry.exact.includes(norm)) return entry.key;
  }
  for (const entry of CLASS_RESOURCE_I18N_MAP) {
    if (entry.includes.some((kw) => norm.includes(kw))) return entry.key;
  }
  return null;
}

export function localizeClassResourceName(resourceName, t) {
  const raw = String(resourceName ?? '');
  if (!raw || typeof t !== 'function') return raw;
  const key = getClassResourcePresetKey(raw);
  return key ? t(key, raw) : raw;
}


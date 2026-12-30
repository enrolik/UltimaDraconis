// Ukrainian & English localization helpers for Level-Up Wizard class names,
// extra progression column labels, subclass cards, and feature names/summaries.
import { SUBCLASS_I18N_CORE1 } from './subclassI18n_core1.js';
import { SUBCLASS_I18N_CORE2 } from './subclassI18n_core2.js';
import { SUBCLASS_I18N_CORE3 } from './subclassI18n_core3.js';
import {
  SUBCLASS_I18N_EXTRA,
  SUBCLASS_DESC_BY_CLASS_I18N
} from './subclassI18n_extra.js';

function normKey(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/\s+/g, ' ');
}

export const CLASS_NAME_I18N = {
  'бард': { uk: 'Бард', en: 'Bard' },
  'варвар': { uk: 'Варвар', en: 'Barbarian' },
  'воин': { uk: 'Воїн', en: 'Fighter' },
  'волшебник': { uk: 'Чарівник', en: 'Wizard' },
  'друид': { uk: 'Друїд', en: 'Druid' },
  'жрец': { uk: 'Жрець', en: 'Cleric' },
  'изобретатель': { uk: 'Винахідник', en: 'Artificer' },
  'колдун': { uk: 'Чаклун', en: 'Warlock' },
  'монах': { uk: 'Монах', en: 'Monk' },
  'паладин': { uk: 'Паладин', en: 'Paladin' },
  'плут': { uk: 'Плут', en: 'Rogue' },
  'следопыт': { uk: 'Слідопит', en: 'Ranger' },
  'чародей': { uk: 'Чародій', en: 'Sorcerer' },
  'мистик': { uk: 'Містик', en: 'Mystic' },
  'кулачник': { uk: 'Кулачник', en: 'Pugilist' },
  'алхимик': { uk: 'Алхімік', en: 'Alchemist' },
  'военачальник': { uk: 'Воєначальник', en: 'Warlord' },
  'кровавый охотник': { uk: 'Кривавий мисливець', en: 'Blood Hunter' },
  'магус': { uk: 'Магус', en: 'Magus' },
  'савант': { uk: 'Савант', en: 'Savant' },
  'шаман': { uk: 'Шаман', en: 'Shaman' },
  'егерь': { uk: 'Єгер', en: 'Jaeger' },
  'звездочет': { uk: 'Звіздар', en: 'Stargazer' },
  'хранитель рун': { uk: 'Хранитель рун', en: 'Runekeeper' },
  'неупокоенная душа': { uk: 'Неспокійна душа', en: 'Lingering Soul' }
};

export const EXTRA_COLUMN_LABEL_I18N = {
  'известные заговоры': { uk: 'Відомі замовляння', en: 'Cantrips Known' },
  'известные заклинания': { uk: 'Відомі заклинання', en: 'Spells Known' },
  'ярость': { uk: 'Лють', en: 'Rages' },
  'урон ярости': { uk: 'Шкода люті', en: 'Rage Damage' },
  'известные инфузии': { uk: 'Відомі інфузії', en: 'Infusions Known' },
  'инфузии предметов': { uk: 'Інфузії предметів', en: 'Infused Items' },
  'ячейки заклинаний': { uk: 'Комірки заклинань', en: 'Spell Slots' },
  'уровень ячеек': { uk: 'Рівень комірок', en: 'Slot Level' },
  'известные воззвания': { uk: 'Відомі відозви', en: 'Invocations Known' },
  'боевые искусства': { uk: 'Бойові мистецтва', en: 'Martial Arts' },
  'очки ци': { uk: 'Очки ці', en: 'Ki Points' },
  'скорость без доспехов': { uk: 'Швидкість без обладунків', en: 'Unarmored Movement' },
  'скрытая атака': { uk: 'Прихована атака', en: 'Sneak Attack' },
  'единицы чародейства': { uk: 'Одиниці чаклунства', en: 'Sorcery Points' },
  'известные таланты': { uk: 'Відомі таланти', en: 'Talents Known' },
  'известные дисциплины': { uk: 'Відомі дисципліни', en: 'Disciplines Known' },
  'пси-очки': { uk: 'Псі-очки', en: 'Psi Points' },
  'пси-лимит': { uk: 'Псі-ліміт', en: 'Psi Limit' },
  'кулачный бой': { uk: 'Кулачний бій', en: 'Fisticuffs' },
  'очки мокси': { uk: 'Очки моксі', en: 'Moxie Points' },
  'известные формулы': { uk: 'Відомі формули', en: 'Formulas Known' },
  'кости реагентов': { uk: 'Кістки реагентів', en: 'Reagent Dice' },
  'известные открытия': { uk: 'Відомі відкриття', en: 'Discoveries Known' },
  'воодушевляющее слово': { uk: 'Надихаюче слово', en: 'Rallying Word' },
  'известные приемы': { uk: 'Відомі прийоми', en: 'Exploits Known' },
  'кость приема': { uk: 'Кістка прийому', en: 'Exploit Die' },
  'кости приемов': { uk: 'Кістки прийомів', en: 'Exploit Dice' },
  'кость гемокрафта': { uk: 'Кістка гемокрафту', en: 'Hemocraft Die' },
  'известные проклятья крови': { uk: 'Відомі прокляття крові', en: 'Blood Curses Known' },
  'известные исследования': { uk: 'Відомі дослідження', en: 'Pursuits Known' },
  'связанные тотемы': { uk: 'Пов’язані тотеми', en: 'Bound Totems' },
  'конц.': { uk: 'Конц.', en: 'Focus' },
  'импульс': { uk: 'Імпульс', en: 'Momentum' },
  'заговоры': { uk: 'Замовляння', en: 'Cantrips' },
  'подгот.': { uk: 'Підгот.', en: 'Prepared' },
  'ячейки': { uk: 'Комірки', en: 'Slots' },
  'ур. ячеек': { uk: 'Рів. комірок', en: 'Slot Lvl' },
  'астеризмы': { uk: 'Астеризми', en: 'Asterisms' },
  'руны': { uk: 'Руни', en: 'Runes' }
};

export const SUBCLASS_I18N = {
  // === Bard (all 22 subclasses with names + descriptions) ===
  'коллегия доблести': {
    uk: 'Колегія Доблесті',
    en: 'College of Valor',
    ukDesc: 'Барди Колегії Доблесті — відважні скальди, чиї оповіді не дають забути великих героїв минулого й надихають на подвиги нинішніх героїв.',
    enDesc: 'Bards of the College of Valor are daring skalds whose tales keep alive the memory of great heroes of the past and inspire a new generation.'
  },
  'коллегия знаний': {
    uk: 'Колегія Знань',
    en: 'College of Lore',
    ukDesc: 'Барди Колегії Знань потроху обізнані про все на світі. Вони збирають крихти мудрості звідусіль — від наукових праць до народних байок.',
    enDesc: 'Bards of the College of Lore know something about most things, collecting bits of knowledge from sources as diverse as scholarly tomes and peasant tales.'
  },
  'коллегия мечей': {
    uk: 'Колегія Мечів',
    en: 'College of Swords',
    ukDesc: 'Бардів Колегії Мечів називають клинками: вони виступають на публіці, демонструючи віртуозне володіння зброєю та видовищні бойові трюки.',
    enDesc: 'Bards of the College of Swords are called blades, entertaining through daring feats of weapon prowess and dazzling combat flourishes.'
  },
  'коллегия очарования': {
    uk: 'Колегія Чарівності',
    en: 'College of Glamour',
    ukDesc: 'Колегія Чарівності відкрита для бардів, чия майстерність зростала в Царстві Фей або під наглядом істот, що жили там.',
    enDesc: 'The College of Glamour is the home of bards who mastered their craft in the vibrant realm of the Feywild or under the tutelage of someone who dwelled there.'
  },
  'коллегия шепотов': {
    uk: 'Колегія Шепотів',
    en: 'College of Whispers',
    ukDesc: 'Усі раді вітати бардів у своєму товаристві, і представники Колегії Шепотів використовують цю довіру собі на користь, збираючи таємниці й сіючи страх.',
    enDesc: 'Most folk are happy to welcome a bard into their midst. Bards of the College of Whispers use this to their advantage, uncovering secrets and turning them against others.'
  },
  'коллегия сатиры': {
    uk: 'Колегія Сатири',
    en: 'College of Satire',
    ukDesc: 'Бардів Колегії Сатири називають блазнями. Вони розважають глядачів від портових таверн до королівських дворів, поєднуючи дотепні історії та зухвалу акробатику.',
    enDesc: 'Bards of the College of Satire are called jesters, entertaining crowds from gritty dockside taverns to royal courts with sharp wit and daring acrobatics.'
  },
  'коллегия созидания': {
    uk: 'Колегія Творення',
    en: 'College of Creation',
    ukDesc: 'Барди цієї колегії вважають космос витвором мистецтва й плетуть Пісню Творення, наділяючи предмети іскрою життя та гармонії.',
    enDesc: 'Bards of the College of Creation believe the cosmos is a work of art, tapping into the Song of Creation to animate objects and weave magic into reality.'
  },
  'коллегия красноречия': {
    uk: 'Колегія Красномовства',
    en: 'College of Eloquence',
    ukDesc: 'Послідовники Колегії Красномовства присвячують себе ораторському мистецтву, силою переконання й логіки схиляючи слухачів на свій бік.',
    enDesc: 'Adherents of the College of Eloquence master the art of oratory, blending persuasion and logic to sway hearts and minds.'
  },
  'коллегия духов': {
    uk: 'Колегія Духів',
    en: 'College of Spirits',
    ukDesc: 'Барди Колегії Духів шукають сказання з прихованою силою та вдихають у них життя, закликаючи духовні втілення за допомогою окультних атрибутів.',
    enDesc: 'Bards of the College of Spirits seek out tales of inherent power and summon ghostly embodiments using occult focuses.'
  },
  'маг лорхолда': {
    uk: 'Маг Лорхолду',
    en: 'Mage of Lorehold',
    ukDesc: 'Маги Лорхолду досліджують сили, що рухають історією, черпаючи натхнення від мудреців і шукачів пригод минулого.',
    enDesc: 'Mages of Lorehold study the forces that drive history, drawing inspiration from sages and adventurers of the past.'
  },
  'маг сильверквилла': {
    uk: 'Маг Сільверквіллу',
    en: 'Mage of Silverquill',
    ukDesc: 'Маги Сільверквіллу відточують силу слів, спрямовуючи магію світла й тіні крізь промову, письмо або жести.',
    enDesc: 'Mages of Silverquill hone the power of words, channeling magic of light and shadow through speech, writing, or gestures.'
  },
  'коллегия древних': {
    uk: 'Колегія Стародавніх',
    en: 'College of the Ancients',
    ukDesc: 'Барди Колегії Стародавніх глибоко знаються на магії природи й мандрують дикими краями, збираючи стародавні знання землі.',
    enDesc: 'Bards of the College of the Ancients hold deep knowledge of primal magic, wandering the wilds to gather forgotten lore of the land.'
  },
  'коллегия ключей': {
    uk: 'Колегія Ключів',
    en: 'College of Keys',
    ukDesc: 'Барди Колегії Ключів вірять, що через виступ можна впливати на що завгодно — на людину, магію чи механізм.',
    enDesc: 'Bards of the College of Keys believe performance can unlock or manipulate anything—be it a person, a spell, or a mechanism.'
  },
  'коллегия раздора': {
    uk: 'Колегія Розбрату',
    en: 'College of Discord',
    ukDesc: 'Барди Колегії Розбрату виводять мистецтво виступу за звичні рамки гармонії, використовуючи дисонанс і непередбачувану енергію.',
    enDesc: 'Bards of the College of Discord push performance beyond traditional harmony, harnessing dissonance and volatile energy.'
  },
  'коллегия скорби': {
    uk: 'Колегія Скорботи',
    en: 'College of Mourning',
    ukDesc: 'Барди Колегії Скорботи спеціалізуються на супроводі переходу від життя до смерті, вшановуючи пам’ять полеглих.',
    enDesc: 'Bards of the College of Mourning ease the transition between life and death, honoring the fallen with solemn melodies.'
  },
  'коллегия эпической поэзии': {
    uk: 'Колегія Епічної Поезії',
    en: 'College of Epic Poetry',
    ukDesc: 'Учні цієї колегії присвячують себе створенню неповторного шедевра в традиції героїчного епосу.',
    enDesc: 'Bards trained in the College of Epic Poetry devote themselves to crafting a singular masterpiece in the tradition of heroic verse.'
  },
  'коллегия воспевателей': {
    uk: 'Колегія Оспівувачів',
    en: 'College of Chanters',
    ukDesc: 'Барди Колегії Оспівувачів навчені надихати військо й вести солдатів у бій розповідями про колишню славу.',
    enDesc: 'Bards of the College of Chanters inspire troops and guide soldiers on the battlefield with tales of past glory.'
  },
  'коллегия трагедии': {
    uk: 'Колегія Трагедії',
    en: 'College of Tragedy',
    ukDesc: 'Не всі великі історії закінчуються перемогою. Барди Колегії Трагедії черпають могутню магію з печалі, пафосу та відчаю.',
    enDesc: 'Not all great stories end in triumph. Bards of the College of Tragedy know that sorrow and pathos are potent sources of magic.'
  },
  'коллегия зеленого листа': {
    uk: 'Колегія Зеленого Листа',
    en: 'College of the Green Leaf',
    ukDesc: 'Заснована напівельфами колегія, барди якої бережуть спадщину предків та зміцнюють зв’язок із природою.',
    enDesc: 'Founded by half-elves preserving their varied ancestry, bards of the Green Leaf draw strength from elven lore and nature.'
  },
  'коллегия энтропии': {
    uk: 'Колегія Ентропії',
    en: 'College of Entropy',
    ukDesc: 'Мандрівні авантюристи й сміливі шукачі пригод, чиї дії цілковито непередбачувані та сповнені хаотичної сили.',
    enDesc: 'Wandering tricksters and daring thrill-seekers whose unpredictable performances tap directly into chaotic fortune.'
  },
  'коллегия авантюристов': {
    uk: 'Колегія Авантюристів',
    en: 'College of Adventurers',
    ukDesc: 'Барди Колегії Авантюристів вчаться в героїв давніх легенд і доводять майстерність на всі руки до досконалості.',
    enDesc: 'Bards of the College of Adventurers study the heroes of old legends, taking versatility to unmatched heights.'
  },
  'коллегия реквиемов': {
    uk: 'Колегія Реквіємів',
    en: 'College of Requiems',
    ukDesc: 'Похоронна пісня Колегії Реквіємів, сповнена акордів утрати, сплітає магію некромантії й здатна пробуджувати мертвих.',
    enDesc: 'The dirges of the College of Requiems weave necromantic magic through chords of loss, stirring even the bones of the dead.'
  },

  // === All other 24 classes (names + natural summaries) ===
  ...SUBCLASS_I18N_CORE1,
  ...SUBCLASS_I18N_CORE2,
  ...SUBCLASS_I18N_CORE3,
  ...SUBCLASS_I18N_EXTRA
};

export const FEATURE_NAME_I18N = {
  'вдохновение барда': { uk: 'Натхнення барда', en: 'Bardic Inspiration' },
  'использование заклинаний': { uk: 'Використання заклинань', en: 'Spellcasting' },
  'мастер на все руки': { uk: 'Майстер на всі руки', en: 'Jack of All Trades' },
  'песнь отдыха': { uk: 'Пісня відпочинку', en: 'Song of Rest' },
  'волшебное вдохновение': { uk: 'Чарівне натхнення', en: 'Magical Inspiration' },
  'компетентность': { uk: 'Компетентність', en: 'Expertise' },
  'увеличение характеристик': { uk: 'Збільшення характеристик', en: 'Ability Score Improvement' },
  'бардовская разносторонность': { uk: 'Бардівська різнобічність', en: 'Bardic Versatility' },
  'источник вдохновения': { uk: 'Джерело натхнення', en: 'Font of Inspiration' },
  'контрочарование': { uk: 'Контрчарування', en: 'Countercharm' },
  'тайны магии': { uk: 'Таємниці магії', en: 'Magical Secrets' },
  'превосходное вдохновение': { uk: 'Досконале натхнення', en: 'Superior Inspiration' },
  'дополнительная атака': { uk: 'Додаткова атака', en: 'Extra Attack' },
  'всплеск действий': { uk: 'Сплеск дій', en: 'Action Surge' },
  'несгибаемый': { uk: 'Незламний', en: 'Indomitable' },
  'упорный': { uk: 'Незламний', en: 'Indomitable' },
  'второе дыхание': { uk: 'Друге дихання', en: 'Second Wind' },
  'сильный критический удар': { uk: 'Потужний критичний удар', en: 'Brutal Critical' },
  'уничтожение нежити': { uk: 'Знищення нежиті', en: 'Destroy Undead' },
  'божественный канал': { uk: 'Божественний канал', en: 'Channel Divinity' },
  'божественное вмешательство': { uk: 'Божественне втручання', en: 'Divine Intervention' },
  'улучшение божественного вмешательства': { uk: 'Покращення божественного втручання', en: 'Divine Intervention Improvement' },
  'дикий облик': { uk: 'Дика подоба', en: 'Wild Shape' },
  'улучшение дикой формы': { uk: 'Покращення дикої подоби', en: 'Wild Shape Improvement' },
  'аура защиты': { uk: 'Аура захисту', en: 'Aura of Protection' },
  'аура отваги': { uk: 'Аура відваги', en: 'Aura of Courage' },
  'метамагия': { uk: 'Метамагія', en: 'Metamagic' },
  'таинственный арканум': { uk: 'Таємничий арканум', en: 'Mystic Arcanum' },
  'избранный враг': { uk: 'Обраний ворог', en: 'Favored Enemy' },
  'улучшение избранного врага': { uk: 'Покращення обраного ворога', en: 'Favored Enemy Improvement' },
  'исследователь природы': { uk: 'Дослідник природи', en: 'Natural Explorer' },
  'улучшение исследователя природы': { uk: 'Покращення дослідника природи', en: 'Natural Explorer Improvement' },
  'боевой клич': { uk: 'Бойовий клич', en: 'Battle Cry' },
  'псионическое усиление': { uk: 'Псіонічне посилення', en: 'Potent Psionics' },
  'псионическое мастерство': { uk: 'Псіонічна майстерність', en: 'Psionic Mastery' },
  'удивительный интеллект': { uk: 'Дивовижний інтелект', en: 'Adroit Intellect' },
  'ускоренные рефлексы': { uk: 'Прискорені рефлекси', en: 'Accelerated Reflexes' },
  'великий дух тотема': { uk: 'Великий дух тотема', en: 'Greater Totem Spirit' },
  'проклятая кровь': { uk: 'Проклята кров', en: 'Blood Maledict' },
  'улучшенные зелья': { uk: 'Покращені зілля', en: 'Improved Potions' },
  'изначальный обряд': { uk: 'Первісний обряд', en: 'Primal Rite' },
  'тайный обряд': { uk: 'Таємний обряд', en: 'Esoteric Rite' }
};

function localizeParenSuffix(suffix, language) {
  if (!suffix) return '';
  let s = suffix;
  if (language === 'uk') {
    s = s
      .replace(/навыка|навыков/gi, 'навички')
      .replace(/заклинания|заклинаний/gi, 'заклинання')
      .replace(/отдых/gi, 'відпочинок')
      .replace(/по\s/gi, 'ПО ');
  } else if (language === 'en') {
    s = s
      .replace(/к(\d+)/gi, 'd$1')
      .replace(/навыка|навыков/gi, 'skills')
      .replace(/заклинания|заклинаний/gi, 'spells')
      .replace(/отдых/gi, 'rest')
      .replace(/по\s/gi, 'CR ');
  }
  return s;
}

export function localizeClassName(name, language) {
  const raw = String(name ?? '');
  if (!raw || language === 'ru') return raw;
  const hit = CLASS_NAME_I18N[normKey(raw)];
  return (hit && hit[language]) || raw;
}

export function localizeExtraColumnLabel(label, language) {
  const raw = String(label ?? '');
  if (!raw || language === 'ru') return raw;
  const hit = EXTRA_COLUMN_LABEL_I18N[normKey(raw)];
  return (hit && hit[language]) || raw;
}

export function localizeSubclassName(name, language) {
  const raw = String(name ?? '');
  if (!raw || language === 'ru') return raw;
  const hit = SUBCLASS_I18N[normKey(raw)];
  return (hit && hit[language]) || raw;
}

export function localizeSubclassDescription(name, fallbackDesc, language, classId = '') {
  const raw = String(fallbackDesc ?? '');
  if (!raw || language === 'ru') return raw;
  const nk = normKey(name);
  if (classId) {
    const scoped = SUBCLASS_DESC_BY_CLASS_I18N[`${classId}:${nk}`];
    if (language === 'uk' && scoped?.ukDesc) return scoped.ukDesc;
    if (language === 'en' && scoped?.enDesc) return scoped.enDesc;
  }
  const hit = SUBCLASS_I18N[nk];
  if (language === 'uk' && hit?.ukDesc) return hit.ukDesc;
  if (language === 'en' && hit?.enDesc) return hit.enDesc;
  return raw;
}

export function localizeFeatureName(name, language) {
  const raw = String(name ?? '').trim();
  if (!raw || language === 'ru') return raw;
  const direct = FEATURE_NAME_I18N[normKey(raw)];
  if (direct && direct[language]) return direct[language];

  const m = raw.match(/^([^(]+?)(\s*\([^)]*\))$/);
  if (m) {
    const base = m[1].trim();
    const paren = m[2];
    const baseHit = FEATURE_NAME_I18N[normKey(base)];
    if (baseHit && baseHit[language]) {
      return `${baseHit[language]}${localizeParenSuffix(paren, language)}`;
    }
  }
  return raw;
}

const UPGRADE_DESC_I18N = {
  'class_druid:улучшение дикой формы (по 1/2)': {
    uk: 'Ваша «Дика подоба» стає сильнішою: тепер ви можете перетворюватися на звірів із показником небезпеки до 1/2 і швидкістю плавання (але все ще без швидкості польоту). Решта правил відповідають базовому вмінню.',
    en: 'Your Wild Shape grows stronger: you can now transform into beasts with a challenge rating up to 1/2 and a swimming speed (still no flying speed).'
  },
  'class_druid:улучшение дикой формы (по 1)': {
    uk: 'Ваша «Дика подоба» досягає нової межі: тепер ви можете перетворюватися на звірів із показником небезпеки до 1, включно з істотами зі швидкістю польоту.',
    en: 'Your Wild Shape reaches a new limit: you can now transform into beasts with a challenge rating up to 1, including creatures with a flying speed.'
  },
  'class_cleric:божественный канал (2/отдых)': {
    uk: 'Тепер ви можете використовувати вміння «Божественний канал» двічі між короткими або тривалими відпочинками. Відпочинок відновлює всі витрачені використання.',
    en: 'You can now use Channel Divinity twice between short or long rests. Finishing a rest regains all expended uses.'
  },
  'class_cleric:божественный канал (3/отдых)': {
    uk: 'Тепер ви можете використовувати вміння «Божественний канал» тричі між короткими або тривалими відпочинками. Відпочинок відновлює всі витрачені використання.',
    en: 'You can now use Channel Divinity three times between short or long rests. Finishing a rest regains all expended uses.'
  },
  'class_cleric:улучшение божественного вмешательства': {
    uk: 'Ваше «Божественне втручання» тепер спрацьовує автоматично при кожному зверненні до божества — кидок процентного кубика більше не потрібен. Повторно використати можна через 7 днів.',
    en: 'Your Divine Intervention succeeds automatically with no percentile roll required. Once successful, you cannot use it again for 7 days.'
  },
  'class_ranger:улучшение избранного врага': {
    uk: 'Ви обираєте ще одного обраного ворога та вивчаєте пов’язану з ним мову (якщо вона в нього є), отримуючи ті самі переваги під час вистежування й перевірок знань.',
    en: 'You choose one additional favored enemy and learn an associated language, gaining the same tracking and recall benefits.'
  },
  'class_ranger:улучшение исследователя природы': {
    uk: 'Ви обираєте ще один тип обраної місцевості та отримуєте в ній усі переваги вміння «Дослідник природи».',
    en: 'You choose an additional favored terrain and gain all benefits of Natural Explorer while traveling there.'
  },
  'class_alchemist:улучшенные зелья': {
    uk: 'Ваші алхімічні бомби та зілля стають потужнішими відповідно до таблиці прогресії алхіміка.',
    en: 'Your alchemical bombs and potions grow stronger in line with the alchemist progression table.'
  },
  'class_blood_hunter:изначальный обряд': {
    uk: 'Ви вивчаєте ще один Первісний обряд для вміння «Багряний обряд»: полум’я, морозу або бурі.',
    en: 'You learn an additional Primal Rite for your Crimson Rite feature: flame, frozen, or storm.'
  },
  'class_blood_hunter:тайный обряд': {
    uk: 'Ви вивчаєте один Таємний обряд для вміння «Багряний обряд»: мертвих, реву або провидця.',
    en: 'You learn an Esoteric Rite for your Crimson Rite feature: dead, roar, or oracle.'
  }
};

export function getLocalizedScaledFeatureDesc(classId, featureLabel, lvl, language) {
  if (!language || language === 'ru') return null;
  const norm = normKey(featureLabel);
  const direct = UPGRADE_DESC_I18N[`${classId}:${norm}`];
  if (direct && direct[language]) return direct[language];

  if (classId === 'class_bard') {
    if (norm.includes('песнь отдыха')) {
      const die = lvl >= 17 ? '1к12' : lvl >= 13 ? '1к10' : lvl >= 9 ? '1к8' : '1к6';
      const dieEn = die.replace('к', 'd');
      return language === 'uk'
        ? `Під час короткого відпочинку ви можете виконати надихаючу пісню: усі союзники, що чують вас і витратили кістки хітів для лікування, відновлюють додатково ${die} хітів.`
        : `During a short rest, you can perform an inspiring song: friendly creatures who hear it and regain HP from Hit Dice recover an extra ${dieEn} HP.`;
    }
    if (norm.includes('вдохновение барда')) {
      const die = lvl >= 15 ? 'к12' : lvl >= 10 ? 'к10' : lvl >= 5 ? 'к8' : 'к6';
      const dieEn = die.replace('к', 'd');
      return language === 'uk'
        ? `Бонусною дією ви даруєте союзнику в межах 60 фт. кістку Натхнення барда (${die}), яку можна додати до перевірки характеристики, атаки або рятівного кидка. ${lvl >= 5 ? 'Відновлюється після короткого або тривалого відпочинку.' : 'Відновлюється після тривалого відпочинку.'}`
        : `As a bonus action, grant an ally within 60 ft. a Bardic Inspiration die (${dieEn}) to add to an ability check, attack roll, or saving throw. ${lvl >= 5 ? 'Regains on short or long rest.' : 'Regains on long rest.'}`;
    }
    if (norm.includes('компетентность')) {
      return language === 'uk'
        ? `Оберіть ${lvl >= 10 ? 'ще 2 навички (усього 4)' : '2 навички'}, якими володієте: ваш бонус майстерності подвоюється для перевірок із цими навичками.`
        : `Choose ${lvl >= 10 ? '2 more skills (4 total)' : '2 skills'} you are proficient in: your proficiency bonus is doubled for ability checks using them.`;
    }
    if (norm.includes('тайны магии')) {
      const total = lvl >= 18 ? 6 : lvl >= 14 ? 4 : 2;
      return language === 'uk'
        ? `Ви вивчаєте 2 заклинання зі списку будь-якого класу (усього відкрито ${total}). Вони вважаються заклинаннями барда та не враховуються в ліміті відомих заклинань.`
        : `You learn 2 spells from any class list (${total} total). They count as bard spells and do not count against your spells known.`;
    }
  }

  if (classId === 'class_fighter') {
    if (norm.includes('дополнительная атака')) {
      const attacks = lvl >= 20 ? 4 : lvl >= 11 ? 3 : 2;
      return language === 'uk'
        ? `Якщо у свій хід ви виконуєте дію «Атака», ви можете здійснити ${attacks} атаки замість однієї.`
        : `When you take the Attack action on your turn, you can attack ${attacks} times instead of once.`;
    }
    if (norm.includes('всплеск действий')) {
      return language === 'uk'
        ? `У свій хід ви можете виконати одну додаткову дію. Використовується ${lvl >= 17 ? 'двічі' : 'один раз'} між короткими або тривалими відпочинками.`
        : `On your turn, take one additional action. Usable ${lvl >= 17 ? 'twice' : 'once'} between short or long rests.`;
    }
    if (norm.includes('несгибаемый') || norm.includes('упорный')) {
      return language === 'uk'
        ? `Ви можете перекинути провалений рятівний кидок і мусите використати новий результат (${lvl >= 17 ? 'тричі' : lvl >= 13 ? 'двічі' : 'один раз'} між тривалими відпочинками).`
        : `Reroll a failed saving throw and use the new roll (${lvl >= 17 ? 'three times' : lvl >= 13 ? 'twice' : 'once'} per long rest).`;
    }
  }

  if (classId === 'class_barbarian' && norm.includes('сильный критический удар')) {
    const extra = lvl >= 17 ? 3 : lvl >= 13 ? 2 : 1;
    return language === 'uk'
      ? `При критичному влучанні рукопашною атакою зброєю ви додаєте додаткових кісток шкоди зброї: ${extra}.`
      : `You can roll ${extra} additional weapon damage dice when determining extra damage for a critical hit with a melee attack.`;
  }

  if (classId === 'class_cleric') {
    if (norm.includes('уничтожение нежити')) {
      const cr = lvl >= 17 ? '4' : lvl >= 14 ? '3' : lvl >= 11 ? '2' : lvl >= 8 ? '1' : '1/2';
      return language === 'uk'
        ? `Невдалий рятівний кидок проти «Вигнання нежиті» миттєво знищує нежить із показником небезпеки (ПО) ${cr} або нижче.`
        : `Undead that fail their save against Turn Undead are instantly destroyed if their CR is ${cr} or lower.`;
    }
    if (norm.includes('божественный канал')) {
      return language === 'uk'
        ? `Ви можете застосовувати «Божественний канал» ${lvl >= 18 ? 'тричі' : lvl >= 6 ? 'двічі' : 'один раз'} між короткими або тривалими відпочинками.`
        : `You can use Channel Divinity ${lvl >= 18 ? 'three times' : lvl >= 6 ? 'twice' : 'once'} between short or long rests.`;
    }
    if (norm.includes('божественное вмешательство') && lvl >= 20) {
      return language === 'uk'
        ? 'Ваше звернення до божества тепер спрацьовує автоматично без кидка процентного кубика.'
        : 'Your call for divine intervention succeeds automatically with no percentile roll required.';
    }
  }

  if (classId === 'class_druid' && (norm.includes('дикий облик') || norm.includes('улучшение дикой формы'))) {
    if (lvl >= 8) {
      return language === 'uk'
        ? 'Двічі між відпочинками ви можете прийняти подобу звіра з ПО до 1 (включно з плаванням і польотом).'
        : 'Twice between rests, transform into a beast of CR 1 or lower (including swimming and flying speeds).';
    }
    if (lvl >= 4) {
      return language === 'uk'
        ? 'Двічі між відпочинками ви можете прийняти подобу звіра з ПО до 1/2 (включно з плаванням, без польоту).'
        : 'Twice between rests, transform into a beast of CR 1/2 or lower (including swimming, no flying speed).';
    }
  }

  if (classId === 'class_paladin') {
    const dist = lvl >= 18 ? '30 фт.' : '10 фт.';
    if (norm.includes('аура защиты')) {
      return language === 'uk'
        ? `Поки ви при свідомості, ви та союзники в межах ${dist} отримуєте бонус до рятівних кидків, рівний вашому модифікатору Харизми (мін. +1).`
        : `While conscious, you and allies within ${dist.replace('фт.', 'ft.')} add your Charisma modifier (min +1) to saving throws.`;
    }
    if (norm.includes('аура отваги')) {
      return language === 'uk'
        ? `Поки ви при свідомості, ви та союзники в межах ${dist} не можете бути наляканими.`
        : `While conscious, you and allies within ${dist.replace('фт.', 'ft.')} cannot be frightened.`;
    }
  }

  if (classId === 'class_rogue' && norm.includes('компетентность')) {
    return language === 'uk'
      ? `Оберіть ${lvl >= 6 ? 'ще 2 навички (усього 4 навички або злодійські інструменти)' : '2 навички (або навичку та злодійські інструменти)'}: бонус майстерності подвоюється.`
      : `Choose ${lvl >= 6 ? '2 more skills (4 total or thieves’ tools)' : '2 skills (or 1 skill and thieves’ tools)'}: double your proficiency bonus.`;
  }

  if (classId === 'class_sorcerer' && norm.includes('метамагия')) {
    const count = lvl >= 17 ? 4 : lvl >= 10 ? 3 : 2;
    return language === 'uk'
      ? `Ви знаєте ${count} варіанти Метамагії та можете посилювати заклинання за одиниці чаклунства.`
      : `You know ${count} Metamagic options to enhance your spells using sorcery points.`;
  }

  if (classId === 'class_warlock' && norm.includes('таинственный арканум')) {
    const circle = lvl >= 17 ? 9 : lvl >= 15 ? 8 : lvl >= 13 ? 7 : 6;
    return language === 'uk'
      ? `Оберіть одне заклинання чаклуна ${circle}-го кола. Ви можете творити його раз на тривалий відпочинок без витрати комірки.`
      : `Choose one level ${circle} warlock spell as your arcanum, castable once per long rest without a spell slot.`;
  }

  return null;
}

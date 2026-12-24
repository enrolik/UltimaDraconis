export const ABILITIES = [
  { key: 'str', label: 'Сила', short: 'СИЛ' },
  { key: 'dex', label: 'Ловкость', short: 'ЛОВ' },
  { key: 'con', label: 'Телосложение', short: 'ТЕЛ' },
  { key: 'int', label: 'Интеллект', short: 'ИНТ' },
  { key: 'wis', label: 'Мудрость', short: 'МДР' },
  { key: 'cha', label: 'Харизма', short: 'ХАР' },
];

export const SKILLS = [
  { key: 'acrobatics', label: 'Акробатика', ability: 'dex' },
  { key: 'animalHandling', label: 'Уход за животными', ability: 'wis' },
  { key: 'arcana', label: 'Магия', ability: 'int' },
  { key: 'athletics', label: 'Атлетика', ability: 'str' },
  { key: 'deception', label: 'Обман', ability: 'cha' },
  { key: 'history', label: 'История', ability: 'int' },
  { key: 'insight', label: 'Проницательность', ability: 'wis' },
  { key: 'intimidation', label: 'Запугивание', ability: 'cha' },
  { key: 'investigation', label: 'Анализ', ability: 'int' },
  { key: 'medicine', label: 'Медицина', ability: 'wis' },
  { key: 'nature', label: 'Природа', ability: 'int' },
  { key: 'perception', label: 'Внимательность', ability: 'wis' },
  { key: 'performance', label: 'Выступление', ability: 'cha' },
  { key: 'persuasion', label: 'Убеждение', ability: 'cha' },
  { key: 'religion', label: 'Религия', ability: 'int' },
  { key: 'sleightOfHand', label: 'Ловкость рук', ability: 'dex' },
  { key: 'stealth', label: 'Скрытность', ability: 'dex' },
  { key: 'survival', label: 'Выживание', ability: 'wis' },
];

export const SPELL_SCHOOLS = [
  'Воплощение',
  'Ограждение',
  'Прорицание',
  'Иллюзия',
  'Некромантия',
  'Преобразование',
  'Очарование',
  'Вызов'
];

export const PHYSICAL_DAMAGE_TYPES = [
  'Рубящий',
  'Дробящий',
  'Колющий'
];

export const ELEMENTAL_DAMAGE_TYPES = [
  'Огонь',
  'Холод',
  'Электричество',
  'Кислота',
  'Яд',
  'Некротический',
  'Излучение',
  'Психический',
  'Силовое поле',
  'Звук'
];

export const DAMAGE_TYPES = [
  ...PHYSICAL_DAMAGE_TYPES,
  ...ELEMENTAL_DAMAGE_TYPES
];

export const WEAPON_PROPERTIES = [
  'Фехтовальное',
  'Лёгкое',
  'Тяжёлое',
  'Двуручное',
  'Универсальное',
  'Метательное',
  'Боеприпасы',
  'Досягаемость',
  'Перезарядка',
  'Магическое',
  'Серебряное'
];

export const DEFAULT_COMBAT_MODIFIERS = {
  rollMode: 'normal',
  critMode: false,
  rage: false,
  bless: false,
  sneakAttack: false,
  huntersMark: false,
  divineSmite: false,
  smiteDice: '2d8',
  powerAttack: false
};

export const RICH_TEXT_COLORS = [
  { label: 'Светлый', hex: '#e2e8f0' },
  { label: 'Золотой', hex: '#fbbf24' },
  { label: 'Алый', hex: '#fb7185' },
  { label: 'Изумрудный', hex: '#34d399' },
  { label: 'Небесный', hex: '#38bdf8' },
  { label: 'Аметистовый', hex: '#c084fc' }
];

export const CLASS_RESOURCE_PRESETS = [
  { name: 'Второе дыхание', max: 1, resetOn: 'short' },
  { name: 'Всплеск действий', max: 1, resetOn: 'short' },
  { name: 'Ярость', max: 2, resetOn: 'long' },
  { name: 'Очки Ки', max: 2, resetOn: 'short' },
  { name: 'Вдохновение барда', max: 3, resetOn: 'long' },
  { name: 'Божественный канал', max: 1, resetOn: 'short' },
  { name: 'Наложение рук (хиты)', max: 5, resetOn: 'long' },
  { name: 'Дикий облик', max: 2, resetOn: 'short' }
];

export const AOE_COLORS = [
  { name: 'Огненный оранжевый', hex: '#f97316' },
  { name: 'Ледяной голубой', hex: '#38bdf8' },
  { name: 'Ядовитый зелёный', hex: '#22c55e' },
  { name: 'Некротический фиолетовый', hex: '#a855f7' },
  { name: 'Золотой свет', hex: '#eab308' },
  { name: 'Кроваво-красный', hex: '#ef4444' },
  { name: 'Белый', hex: '#f8fafc' }
];

export const TOKEN_CONDITIONS = [
  {
    id: 'blinded',
    label: 'Ослеплён',
    short: 'Слеп',
    icon: '🙈',
    badgeClass: 'bg-slate-800 border-slate-500 text-slate-200',
    ruleHint: 'D&D 5e: не видит карту и окружение, проваливает проверки зрения; атаки с помехой, атаки по нему с преимуществом.'
  },
  {
    id: 'poisoned',
    label: 'Отравлен',
    short: 'Яд',
    icon: '🤢',
    badgeClass: 'bg-emerald-950 border-emerald-500 text-emerald-300',
    ruleHint: 'D&D 5e: помеха на броски атаки и проверки характеристик.'
  },
  {
    id: 'prone',
    label: 'Сбит с ног',
    short: 'Лежит',
    icon: '🛌',
    badgeClass: 'bg-amber-950 border-amber-500 text-amber-300',
    ruleHint: 'D&D 5e: может только ползать (встать — половина скорости); помеха на атаки, ближние атаки по нему с преимуществом.'
  },
  {
    id: 'concentration',
    label: 'Концентрация',
    short: 'Конц.',
    icon: '🔮',
    badgeClass: 'bg-purple-950 border-purple-500 text-purple-300',
    ruleHint: 'D&D 5e: при получении урона спасбросок ТЕЛ (Сл 10 или половина урона).'
  },
  {
    id: 'cover',
    label: 'Укрытие',
    short: 'Укр.',
    icon: '🛡️',
    badgeClass: 'bg-sky-950 border-sky-500 text-sky-300',
    ruleHint: 'D&D 5e: +2 к КД и спасброскам Ловкости (1/2) или +5 (3/4).'
  },
  {
    id: 'invisible',
    label: 'Невидимка',
    short: 'Невид.',
    icon: '👻',
    badgeClass: 'bg-indigo-950 border-indigo-400 text-indigo-200',
    ruleHint: 'D&D 5e: скрыт от глаз противников; его атаки с преимуществом, атаки по нему с помехой.'
  }
];

export const CHARACTER_CONDITIONS = [
  { id: 'blinded', label: 'Ослеплён', short: 'Ослепл.', badgeClass: 'border-slate-500/60 bg-slate-800/80 text-slate-200', ruleHint: 'Проваливает проверки зрения; атаки с помехой, атаки по нему с преимуществом.' },
  { id: 'charmed', label: 'Очарован', short: 'Очар.', badgeClass: 'border-pink-500/50 bg-pink-950/60 text-pink-200', ruleHint: 'Не может атаковать очаровавшего; у того преимущество на социальные проверки против него.' },
  { id: 'deafened', label: 'Оглох', short: 'Оглох', badgeClass: 'border-zinc-500/60 bg-zinc-900/75 text-zinc-200', ruleHint: 'Не слышит и автоматически проваливает проверки, требующие слуха.' },
  { id: 'frightened', label: 'Испуган', short: 'Испуг', badgeClass: 'border-violet-500/55 bg-violet-950/65 text-violet-200', ruleHint: 'Помеха на проверки и атаки, пока видит источник страха; не может добровольно приближаться к нему.' },
  { id: 'grappled', label: 'Схвачен', short: 'Схвач.', badgeClass: 'border-orange-500/55 bg-orange-950/60 text-orange-200', ruleHint: 'Скорость равна 0, бонусы к скорости не действуют.' },
  { id: 'incapacitated', label: 'Недееспособен', short: 'Недеесп.', badgeClass: 'border-stone-500/60 bg-stone-900/75 text-stone-200', ruleHint: 'Не может совершать действия и реакции.' },
  { id: 'invisible', label: 'Невидим', short: 'Невид.', badgeClass: 'border-indigo-400/55 bg-indigo-950/60 text-indigo-200', ruleHint: 'Не виден без магии или особых чувств; атаки с преимуществом, по нему — с помехой.' },
  { id: 'paralyzed', label: 'Парализован', short: 'Парал.', badgeClass: 'border-yellow-500/60 bg-yellow-950/60 text-yellow-200', ruleHint: 'Недееспособен, не двигается и не говорит; автопровал Сил./Ловк., атаки с преимуществом, вблизи автокрит.' },
  { id: 'petrified', label: 'Окаменел', short: 'Камень', badgeClass: 'border-neutral-400/60 bg-neutral-900/80 text-neutral-200', ruleHint: 'Превращён в камень; сопротивление всему урону, иммунитет к яду и болезням, вес ×10.' },
  { id: 'poisoned', label: 'Отравлен', short: 'Яд', badgeClass: 'border-emerald-500/55 bg-emerald-950/60 text-emerald-200', ruleHint: 'Помеха на броски атак и проверки характеристик.' },
  { id: 'prone', label: 'Сбит с ног', short: 'Лежит', badgeClass: 'border-amber-500/55 bg-amber-950/60 text-amber-200', ruleHint: 'Может только ползать; помеха на атаки, ближние атаки по нему с преимуществом, дальние с помехой.' },
  { id: 'restrained', label: 'Опутан', short: 'Опутан', badgeClass: 'border-teal-500/55 bg-teal-950/60 text-teal-200', ruleHint: 'Скорость 0; атаки и спасброски Ловкости с помехой, атаки по нему с преимуществом.' },
  { id: 'stunned', label: 'Ошеломлён', short: 'Ошелом.', badgeClass: 'border-cyan-500/55 bg-cyan-950/60 text-cyan-200', ruleHint: 'Недееспособен, автопровал спасбросков Силы и Ловкости, атаки по нему с преимуществом.' },
  { id: 'unconscious', label: 'Без сознания', short: 'Б/созн.', badgeClass: 'border-rose-500/65 bg-rose-950/70 text-rose-200', ruleHint: 'Недееспособен, падает ничком, автопровал Сил./Ловк., в пределах 5 фт. попадания — криты.' },
  { id: 'concentration', label: 'Концентрация', short: 'Конц.', badgeClass: 'border-purple-500/55 bg-purple-950/60 text-purple-200', ruleHint: 'При уроне спасбросок Телосложения (Сл 10 или половина урона).' },
  { id: 'cover', label: 'Укрытие', short: 'Укр.', badgeClass: 'border-sky-500/55 bg-sky-950/60 text-sky-200', ruleHint: '+2 к КД и спасброскам Ловкости (половина) или +5 (три четверти).' }
];

export const TOKEN_AURA_RADII = [5, 10, 15, 20, 30, 40, 60];

export const TOKEN_AURAS = [
  {
    id: 'aura_protection',
    label: 'Аура защиты',
    defaultRadiusFt: 10,
    color: '#fbbf24',
    fillOpacity: 0.14,
    dashed: false,
    ruleHint: 'Паладин (6 ур.): вы и союзники в пределах 10 фт. (30 фт. на 18 ур.) получаете бонус к спасброскам, равный модификатору Харизмы.'
  },
  {
    id: 'aura_courage',
    label: 'Аура храбрости',
    defaultRadiusFt: 10,
    color: '#f59e0b',
    fillOpacity: 0.13,
    dashed: false,
    ruleHint: 'Паладин (10 ур.): вы и союзники в ауре не можете быть испуганы, пока вы в сознании.'
  },
  {
    id: 'aura_warding',
    label: 'Аура оберега',
    defaultRadiusFt: 10,
    color: '#34d399',
    fillOpacity: 0.14,
    dashed: false,
    ruleHint: 'Клятва Древних (7 ур.): сопротивление урону от заклинаний вам и союзникам в пределах ауры.'
  },
  {
    id: 'aura_conquest',
    label: 'Аура завоевания',
    defaultRadiusFt: 10,
    color: '#a855f7',
    fillOpacity: 0.16,
    dashed: true,
    ruleHint: 'Клятва Покорения (7 ур.): испуганные враги в ауре имеют скорость 0 и получают урон психической энергией.'
  },
  {
    id: 'aura_hate',
    label: 'Аура ненависти',
    defaultRadiusFt: 10,
    color: '#ef4444',
    fillOpacity: 0.15,
    dashed: true,
    ruleHint: 'Клятвопреступник (7 ур.): нежить и исчадия в ауре прибавляют модификатор Харизмы к урону рукопашных атак.'
  },
  {
    id: 'aura_life',
    label: 'Аура жизни',
    defaultRadiusFt: 30,
    color: '#10b981',
    fillOpacity: 0.11,
    dashed: false,
    ruleHint: 'Заклинание 4 ур.: сопротивление урону некротической энергией, максимум хитов не снижается, упавшие союзники восстанавливают 1 ХП.'
  },
  {
    id: 'aura_purity',
    label: 'Аура очищения',
    defaultRadiusFt: 30,
    color: '#38bdf8',
    fillOpacity: 0.11,
    dashed: false,
    ruleHint: 'Заклинание 4 ур.: союзники в ауре не могут стать больными, имеют сопротивление яду и преимущество на ряд спасбросков.'
  },
  {
    id: 'aura_vitality',
    label: 'Аура живучести',
    defaultRadiusFt: 30,
    color: '#84cc16',
    fillOpacity: 0.11,
    dashed: true,
    ruleHint: 'Заклинание 3 ур.: бонусным действием можно восстанавливать 2к6 ХП одному существу в пределах 30 фт.'
  },
  {
    id: 'spirit_guardians',
    label: 'Духовные стражи',
    defaultRadiusFt: 15,
    color: '#fde68a',
    fillOpacity: 0.15,
    dashed: true,
    ruleHint: 'Заклинание 3 ур.: труднопроходимая местность для врагов; 3к8 урона излучением или некротикой при входе или начале хода.'
  },
  {
    id: 'circle_power',
    label: 'Круг силы',
    defaultRadiusFt: 30,
    color: '#60a5fa',
    fillOpacity: 0.11,
    dashed: false,
    ruleHint: 'Заклинание 5 ур.: преимущество на спасброски от заклинаний и магии для вас и союзников в радиусе 30 фт.'
  },
  {
    id: 'antimagic_field',
    label: 'Антимаг. поле',
    defaultRadiusFt: 10,
    color: '#818cf8',
    fillOpacity: 0.17,
    dashed: true,
    ruleHint: 'Заклинание 8 ур.: подавляет все заклинания и магические эффекты внутри сферы радиусом 10 фт.'
  },
  {
    id: 'bright_light',
    label: 'Яркий свет',
    defaultRadiusFt: 20,
    color: '#fb923c',
    fillOpacity: 0.12,
    dashed: false,
    ruleHint: 'Факел / Свет: ярко освещённая область радиусом 20 фт.'
  },
  {
    id: 'dim_light',
    label: 'Тусклый свет',
    defaultRadiusFt: 40,
    color: '#d97706',
    fillOpacity: 0.08,
    dashed: true,
    ruleHint: 'Факел / Лампа: полумрак, лёгкое затенение (помеха на проверки Внимательности по зрению).'
  },
  {
    id: 'darkness',
    label: 'Тьма',
    defaultRadiusFt: 15,
    color: '#475569',
    fillOpacity: 0.42,
    dashed: true,
    ruleHint: 'Заклинание 2 ур.: магическая темнота радиусом 15 фт.; обычное и тёмное зрение не проникают внутрь.'
  }
];

export const EXHAUSTION_LEVELS = [
  { level: 1, effect: 'Помеха при проверках характеристик' },
  { level: 2, effect: 'Скорость уменьшается вдвое' },
  { level: 3, effect: 'Помеха при бросках атаки и спасбросках' },
  { level: 4, effect: 'Максимум хитов уменьшается вдвое' },
  { level: 5, effect: 'Скорость снижается до 0' },
  { level: 6, effect: 'Смерть' }
];

export const DEFAULT_SPELL_SLOTS = {
  1: { max: 2, used: 0 },
  2: { max: 0, used: 0 },
  3: { max: 0, used: 0 },
  4: { max: 0, used: 0 },
  5: { max: 0, used: 0 },
  6: { max: 0, used: 0 },
  7: { max: 0, used: 0 },
  8: { max: 0, used: 0 },
  9: { max: 0, used: 0 }
};

export const DEFAULT_CHARACTER = {
  name: 'Новый Герой',
  race: 'Человек',
  className: 'Воин',
  level: 1,
  xp: 0,
  background: 'Солдат',
  alignment: 'Законно-добрый',
  avatar: '',
  tokenFrame: 'default',
  tokenFrameScale: 1,
  tokenColor: '#38bdf8',
  tokenCustomFrame: '',
  tokenImageScale: 1,
  tokenImageX: 0,
  tokenImageY: 0,
  tokenImageFit: 'contain',
  portraitImageScale: 1,
  portraitImageX: 0,
  portraitImageY: 0,
  portraitImageFit: 'contain',
  tokenShowName: true,
  tokenShowHp: true,
  ac: 16,
  initiativeBonus: 0,
  speed: 30,
  inspiration: false,
  exhaustion: 0,
  hpMax: 12,
  hpCurrent: 12,
  hpTemp: 0,
  hitDice: '1к10',
  hitDiceCurrent: 1,
  deathSaves: { successes: 0, failures: 0 },
  stats: { str: 16, dex: 14, con: 14, int: 10, wis: 12, cha: 8 },
  saveProfs: { str: true, dex: false, con: true, int: false, wis: false, cha: false },
  skillProfs: { athletics: true, intimidation: true, perception: true },
  attacks: [
    { id: '1', name: 'Длинный меч', bonus: '+5', damage: '1d8+3', type: 'Рубящий' },
    { id: '2', name: 'Длинный лук', bonus: '+4', damage: '1d8+2', type: 'Колющий' }
  ],
  combatModifiers: DEFAULT_COMBAT_MODIFIERS,
  classResources: [
    { id: 'res_1', name: 'Второе дыхание', current: 1, max: 1, resetOn: 'short' }
  ],
  spellcastingAbility: 'none',
  spellSlots: DEFAULT_SPELL_SLOTS,
  spells: [
    {
      id: 'sp_1',
      name: 'Огненный снаряд',
      level: 0,
      school: 'Воплощение',
      castingTime: '1 действие',
      range: '120 фт.',
      components: 'В, С',
      duration: 'Мгновенная',
      prepared: true,
      concentration: false,
      isAttack: true,
      damageDice: '1d10',
      description: 'Вы мечете сгусток огня в существо или объект в пределах дистанции. При попадании цель получает 1к10 урона огнём.'
    },
    {
      id: 'sp_2',
      name: 'Огненный шар',
      level: 3,
      school: 'Воплощение',
      castingTime: '1 действие',
      range: '150 фт. (Сфера 20 фт.)',
      components: 'В, С, М',
      duration: 'Мгновенная',
      prepared: true,
      concentration: false,
      isAttack: false,
      damageDice: '8d6',
      description: 'Яркий луч устремляется из вашего указательного пальца в точку в пределах дистанции и взрывается пламенем в сфере радиусом 20 футов. Спасбросок Ловкости.'
    }
  ],
  currency: { gp: 15, sp: 40, cp: 0 },
  size: 'Средний',
  equipment: 'Кольчуга, щит, длинный меч, длинный лук, 20 стрел, набор путешественника.',
  features: 'Боевой стиль: Оборона (+1 к КД в доспехах).\nВторое дыхание: бонусным действием восстановить 1к10 + уровень хитов.',
  summons: [],
  feats: '',
  notes: 'Ищет пропавший фамильный клинок в землях Невервинтера.',
  personalityTraits: '',
  ideals: '',
  bonds: '',
  flaws: '',
  otherProficiencies: 'Все доспехи, щиты, простое и воинское оружие.',
  languages: 'Общий',
  allies: '',
  goals: '',
  backstory: '',
  appearance: {
    age: '',
    height: '',
    weight: '',
    eyes: '',
    skin: '',
    hair: ''
  }
};

export const WEATHER_PRESETS = [
  { id: 'none', label: 'Ясно' },
  { id: 'rain', label: 'Дождь' },
  { id: 'storm', label: 'Гроза' },
  { id: 'snow', label: 'Снег' },
  { id: 'fog', label: 'Туман' },
  { id: 'embers', label: 'Пепел и искры' },
  { id: 'night', label: 'Ночь / Сумерки' }
];

export const TOKEN_BORDER_COLORS = [
  { id: 'none', label: 'Без контура', hex: 'transparent' },
  { id: 'sky', label: 'Небесный', hex: '#38bdf8' },
  { id: 'crimson', label: 'Алый', hex: '#ef4444' },
  { id: 'gold', label: 'Золотой', hex: '#f59e0b' },
  { id: 'emerald', label: 'Изумрудный', hex: '#10b981' },
  { id: 'violet', label: 'Аметист', hex: '#a855f7' },
  { id: 'light', label: 'Светлый', hex: '#f8fafc' }
];

export const TOKEN_FRAMES = [
  { id: 'default', label: 'Контур', description: 'Ровное цветное кольцо' },
  { id: 'none', label: 'Без рамки', description: 'Чистый круг без обводки' },
  {
    id: 'clockwork_mech',
    label: 'Хронометр',
    description: 'Часы и шестерёнки',
    image: '/assets/aistudio/1namo4ont5mf1_35033ea2.png'
  },
  {
    id: 'ember_thorn',
    label: 'Огненный терн',
    description: 'Пылающие ветви',
    image: '/assets/aistudio/sbt4fapnt5mf1_f4ff2ff1.png'
  },
  {
    id: 'forest_vine',
    label: 'Лесная ветвь',
    description: 'Живая листва и лоза',
    image: '/assets/aistudio/5q3mj5ont5mf1_886ee883.png'
  },
  {
    id: 'celestial_crown',
    label: 'Небесная корона',
    description: 'Золотые и белые клинки',
    image: '/assets/aistudio/jhdb66ont5mf1_30ccf8ce.png'
  },
  {
    id: 'arcane_crystal',
    label: 'Кристалл арканы',
    description: 'Аметист и лунный металл',
    image: '/assets/aistudio/uv7jw4ont5mf1_459b5b86.png'
  },
  {
    id: 'storm_wings',
    label: 'Крылья бури',
    description: 'Сталь и бирюзовые перья',
    image: '/assets/aistudio/pdeqe6ont5mf1_d2149df1.png'
  },
  {
    id: 'raven_feathers',
    label: 'Перья ворона',
    description: 'Золотой виток и чёрные перья',
    image: '/assets/aistudio/fc8au4ont5mf1_1e93532b.png'
  },
  { id: 'crimson_thorns', label: 'Багровые шипы', description: 'Готические шипы и сталь' },
  { id: 'golden_crown', label: 'Золотой венец', description: 'Королевское золото' },
  { id: 'arcane_rune', label: 'Тайные руны', description: 'Магический круг' },
  { id: 'custom', label: 'Своя PNG', description: 'Загрузить файл' }
];

export const ATLAS_NODE_SHAPES = [
  { id: 'circle', label: 'Круг', clipPath: null, borderRadius: '9999px' },
  { id: 'rounded', label: 'Скруглённый', clipPath: null, borderRadius: '16px' },
  { id: 'square', label: 'Квадрат', clipPath: null, borderRadius: '6px' },
  {
    id: 'diamond',
    label: 'Ромб',
    clipPath: 'polygon(50% 3%, 97% 50%, 50% 97%, 3% 50%)',
    svgPoints: '50,3 97,50 50,97 3,50'
  },
  {
    id: 'hexagon',
    label: 'Гексагон',
    clipPath: 'polygon(50% 3%, 93% 26%, 93% 74%, 50% 97%, 7% 74%, 7% 26%)',
    svgPoints: '50,3 93,26 93,74 50,97 7,74 7,26'
  },
  {
    id: 'octagon',
    label: 'Восьмиуг.',
    clipPath: 'polygon(30% 3%, 70% 3%, 97% 30%, 97% 70%, 70% 97%, 30% 97%, 3% 70%, 3% 30%)',
    svgPoints: '30,3 70,3 97,30 97,70 70,97 30,97 3,70 3,30'
  },
  {
    id: 'shield',
    label: 'Щит',
    clipPath: 'polygon(50% 3%, 92% 16%, 89% 54%, 76% 79%, 50% 97%, 24% 79%, 11% 54%, 8% 16%)',
    svgPoints: '50,3 92,16 89,54 76,79 50,97 24,79 11,54 8,16'
  }
];

export const ATLAS_EDGE_STYLES = [
  { id: 'solid', label: 'Сплошная', dashArray: undefined },
  { id: 'dashed', label: 'Штрихованная', dashArray: '10 6' },
  { id: 'dotted', label: 'Пунктирная', dashArray: '2 6' },
  { id: 'dashdot', label: 'Штрих-пунктир', dashArray: '12 5 2 5' },
  { id: 'longdash', label: 'Длинный штрих', dashArray: '18 9' }
];

export const ATLAS_EDGE_COLORS = [
  { id: 'amber', label: 'Золотой', stroke: '#fbbf24', glow: '#f59e0b', highlight: '#fef08a' },
  { id: 'sky', label: 'Небесный', stroke: '#38bdf8', glow: '#0284c7', highlight: '#bae6fd' },
  { id: 'emerald', label: 'Изумрудный', stroke: '#34d399', glow: '#059669', highlight: '#a7f3d0' },
  { id: 'rose', label: 'Алый', stroke: '#fb7185', glow: '#e11d48', highlight: '#fecdd3' },
  { id: 'purple', label: 'Аметистовый', stroke: '#c084fc', glow: '#9333ea', highlight: '#e9d5ff' },
  { id: 'orange', label: 'Огненный', stroke: '#fb923c', glow: '#ea580c', highlight: '#fed7aa' },
  { id: 'slate', label: 'Серебряный', stroke: '#e2e8f0', glow: '#94a3b8', highlight: '#ffffff' }
];

export function resolveAtlasEdgeColor(colorValue) {
  if (colorValue) {
    const preset = ATLAS_EDGE_COLORS.find((c) => c.id === colorValue);
    if (preset) return preset;
    if (typeof colorValue === 'string' && colorValue.startsWith('#')) {
      return {
        id: colorValue,
        label: 'Свой цвет',
        stroke: colorValue,
        glow: colorValue,
        highlight: colorValue
      };
    }
  }
  return ATLAS_EDGE_COLORS[0];
}


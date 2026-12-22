import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Search, X, Check, Trash2, BookOpen, Clock, Crosshair,
  FlaskConical, Hourglass, Sparkles, ChevronDown, SlidersHorizontal, RotateCcw
} from 'lucide-react';
import { SPELL_SCHOOLS } from '../constants/dnd.js';
import {
  SPELL_CLASSES,
  ROMAN_CIRCLES
} from '../constants/grimoireSpells.js';

const PAGE_SIZE = 48;
let cachedSpells = null;

function matchCharacterSpellClass(rawClass) {
  if (!rawClass || typeof rawClass !== 'string') return 'all';
  const low = rawClass.toLowerCase();
  const hit = SPELL_CLASSES.find((cls) => low.includes(cls.toLowerCase()));
  return hit || 'all';
}

// Subtle, muted dark-fantasy jewel accents per school (never garish/neon)
const SCHOOL_THEME = {
  'Воплощение': { rgb: '214, 128, 100', color: '#dca088' },
  'Ограждение': { rgb: '118, 162, 198', color: '#9ac0dc' },
  'Прорицание': { rgb: '154, 178, 202', color: '#b6cce0' },
  'Иллюзия': { rgb: '164, 138, 202', color: '#c0aee0' },
  'Некромантия': { rgb: '122, 168, 148', color: '#98c4b0' },
  'Преобразование': { rgb: '204, 166, 98', color: '#dcc086' },
  'Очарование': { rgb: '198, 132, 162', color: '#d8a2ba' },
  'Вызов': { rgb: '104, 172, 166', color: '#8cc4be' }
};

const DEFAULT_SCHOOL_THEME = { rgb: '206, 158, 76', color: '#e6c276' };

const DAMAGE_TYPE_OPTIONS = [
  { value: 'all', label: 'Любой урон' },
  { value: 'fire', label: 'Огонь' },
  { value: 'cold', label: 'Холод' },
  { value: 'lightning', label: 'Молния' },
  { value: 'thunder', label: 'Звук' },
  { value: 'radiant', label: 'Излучение' },
  { value: 'necrotic', label: 'Некротика' },
  { value: 'psychic', label: 'Психика' },
  { value: 'force', label: 'Силовое поле' },
  { value: 'acid', label: 'Кислота' },
  { value: 'poison', label: 'Яд' }
];

const SAVE_TYPE_OPTIONS = [
  { value: 'all', label: 'Любой' },
  { value: 'any', label: 'Со спасброском' },
  { value: 'str', label: 'Сила' },
  { value: 'dex', label: 'Ловкость' },
  { value: 'con', label: 'Телосложение' },
  { value: 'int', label: 'Интеллект' },
  { value: 'wis', label: 'Мудрость' },
  { value: 'cha', label: 'Харизма' }
];

const CASTING_TIME_OPTIONS = [
  { value: 'all', label: 'Любое' },
  { value: 'action', label: '1 действие' },
  { value: 'bonus', label: 'Бонусное действие' },
  { value: 'reaction', label: 'Реакция' },
  { value: 'long', label: 'Долгое (мин./час)' }
];

const RANGE_OPTIONS = [
  { value: 'all', label: 'Любая' },
  { value: 'self', label: 'На себя' },
  { value: 'touch', label: 'Касание' },
  { value: '30', label: 'До 30 фт.' },
  { value: '60', label: '60 фт.' },
  { value: '120', label: '90–120 фт.' },
  { value: 'long', label: '150 фт. и более' }
];

const DURATION_OPTIONS = [
  { value: 'all', label: 'Любая' },
  { value: 'instant', label: 'Мгновенная' },
  { value: 'round', label: '1 раунд' },
  { value: '1min', label: 'До 1 мин.' },
  { value: '10min', label: 'До 10 мин.' },
  { value: '1h', label: 'До 1 часа' },
  { value: 'long', label: '8–24 часа' }
];

const SOURCE_LABELS = {
  PHB: 'Руководство игрока',
  XGE: 'Руководство Занатара',
  TCE: 'Котёл Таши',
  EGW: 'Путеводитель по Дикогорью',
  FTD: 'Сокровищница драконов Физбана',
  SCC: 'Стриксхейвен',
  AI: 'Acquisitions Inc.',
  AAG: 'Путеводитель астрального искателя',
  BMT: 'Книга многих вещей',
  HB: 'Homebrew'
};

const SOURCE_OPTIONS = [
  { value: 'all', label: 'Все источники' },
  { value: 'PHB', label: 'Руководство игрока' },
  { value: 'XGE', label: 'Руководство Занатара' },
  { value: 'TCE', label: 'Котёл Таши' },
  { value: 'EGW', label: 'Путеводитель по Дикогорью' },
  { value: 'FTD', label: 'Сокровищница драконов Физбана' },
  { value: 'SCC', label: 'Стриксхейвен' },
  { value: 'AI', label: 'Acquisitions Inc.' },
  { value: 'AAG', label: 'Путеводитель астрального искателя' },
  { value: 'BMT', label: 'Книга многих вещей' },
  { value: 'HB', label: 'Homebrew' }
];

const INITIAL_ADVANCED_FILTERS = {
  concentration: false,
  ritual: false,
  healing: false,
  damageType: 'all',
  saveType: 'all',
  castingTime: 'all',
  range: 'all',
  duration: 'all',
  source: 'all',
  compV: false,
  compS: false,
  compM: false,
  compNoM: false
};

function getSchoolStyle(school) {
  const t = SCHOOL_THEME[school] || DEFAULT_SCHOOL_THEME;
  return {
    '--sc-rgb': t.rgb,
    '--sc-color': t.color
  };
}

function parseSpellMeta(spell) {
  const desc = (spell?.description || '').toLowerCase();
  const casting = (spell?.castingTime || '').toLowerCase();
  const range = (spell?.range || '').toLowerCase();
  const duration = (spell?.duration || '').toLowerCase();
  const compHead = (spell?.components || '').split('(')[0].toUpperCase();

  const damageTypes = [];
  if (/урона огн/.test(desc)) damageTypes.push('fire');
  if (/урона холод/.test(desc)) damageTypes.push('cold');
  if (/урона электрич|молние/.test(desc)) damageTypes.push('lightning');
  if (/урона звук/.test(desc)) damageTypes.push('thunder');
  if (/урона излучен/.test(desc)) damageTypes.push('radiant');
  if (/урона некрот/.test(desc)) damageTypes.push('necrotic');
  if (/урона психич/.test(desc)) damageTypes.push('psychic');
  if (/урона силов/.test(desc)) damageTypes.push('force');
  if (/урона кислот/.test(desc)) damageTypes.push('acid');
  if (/урона ядом/.test(desc)) damageTypes.push('poison');

  const saves = [];
  if (/спасброск[а-яё ]{0,24}сил/.test(desc)) saves.push('str');
  if (/спасброск[а-яё ]{0,24}ловкост/.test(desc)) saves.push('dex');
  if (/спасброск[а-яё ]{0,24}телосложен/.test(desc)) saves.push('con');
  if (/спасброск[а-яё ]{0,24}интеллект/.test(desc)) saves.push('int');
  if (/спасброск[а-яё ]{0,24}мудрост/.test(desc)) saves.push('wis');
  if (/спасброск[а-яё ]{0,24}харизм/.test(desc)) saves.push('cha');
  const hasAnySave = saves.length > 0 || /спасброск/.test(desc);

  const isHealing = /восстанавливает[^.]{0,35}хит|исцеляет/.test(desc);

  let castingBucket = 'other';
  if (casting.includes('бонусн')) castingBucket = 'bonus';
  else if (casting.includes('реакц')) castingBucket = 'reaction';
  else if (casting.includes('мин') || casting.includes('час')) castingBucket = 'long';
  else if (casting.includes('действ')) castingBucket = 'action';

  let rangeBucket = 'other';
  if (range.includes('на себя')) rangeBucket = 'self';
  else if (range.includes('касание')) rangeBucket = 'touch';
  else if (range.includes('мил') || range.includes('500') || range.includes('150')) rangeBucket = 'long';
  else if (range.includes('120') || range.includes('90')) rangeBucket = '120';
  else if (range.includes('60')) rangeBucket = '60';
  else if (range.includes('30') || range.includes('10')) rangeBucket = '30';

  let durationBucket = 'other';
  if (duration.includes('мгновен')) durationBucket = 'instant';
  else if (duration.includes('раунд')) durationBucket = 'round';
  else if (duration.includes('24 час') || duration.includes('8 час')) durationBucket = 'long';
  else if (duration.includes('1 час') || duration.includes('до 1 час')) durationBucket = '1h';
  else if (duration.includes('10 мин')) durationBucket = '10min';
  else if (duration.includes('1 мин')) durationBucket = '1min';

  return {
    damageTypes,
    saves,
    hasAnySave,
    isHealing,
    castingBucket,
    rangeBucket,
    durationBucket,
    hasV: compHead.includes('В'),
    hasS: compHead.includes('С'),
    hasM: compHead.includes('М')
  };
}

const DAMAGE_SHORT_LABELS = {
  fire: 'Огонь',
  cold: 'Холод',
  lightning: 'Молния',
  thunder: 'Звук',
  radiant: 'Излучение',
  necrotic: 'Некротика',
  psychic: 'Психика',
  force: 'Сил. поле',
  acid: 'Кислота',
  poison: 'Яд'
};

// Shows ONLY combat/effect cues (never duplicates К / Р badges or school name)
function getSpellCue(spell, meta) {
  const dice = spell?.damageDice || '';
  const dmgLabel = meta?.damageTypes?.[0] ? DAMAGE_SHORT_LABELS[meta.damageTypes[0]] : '';

  if (meta?.isHealing) return dice ? `${dice} · Лечение` : 'Лечение';
  if (dice && dmgLabel) return `${dice} · ${dmgLabel}`;
  if (dice) return dice;
  if (dmgLabel) return dmgLabel;
  if (spell?.isAttack) return 'Атака';
  if (meta?.hasAnySave) return 'Спасбросок';
  return '';
}

function ForgedDropdown({
  id,
  value,
  options,
  onChange,
  openId,
  setOpenId,
  ariaLabel,
  className = '',
  menuAlign = 'right',
  minWidth = 'min-w-[138px]',
  menuMinWidth = 'min-w-[168px]'
}) {
  const containerRef = useRef(null);
  const isOpen = openId === id;

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpenId(null);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [isOpen, setOpenId]);

  const current = options.find((opt) => opt.value === value) || options[0];

  return (
    <div ref={containerRef} className={`relative shrink-0 ${className}`}>
      <button
        type="button"
        onClick={() => setOpenId(isOpen ? null : id)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
        data-open={isOpen ? 'true' : 'false'}
        data-filtered={value !== 'all' ? 'true' : 'false'}
        className={`ud-homm-dropdown-trigger w-full ${minWidth} px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs font-semibold cursor-pointer`}
      >
        <span className="truncate">{current?.label || ''}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className={`ud-homm-dropdown-menu absolute ${
            menuAlign === 'left' ? 'left-0' : 'right-0'
          } top-[calc(100%+5px)] ${menuMinWidth} max-h-[240px] overflow-y-auto ud-homm-scroll py-1.5 z-50`}
        >
          {options.map((opt, idx) => {
            const selected = value === opt.value;
            return (
              <div key={opt.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  data-selected={selected ? 'true' : 'false'}
                  onClick={() => {
                    onChange(opt.value);
                    setOpenId(null);
                  }}
                  className="ud-homm-dropdown-item w-full px-3 py-1.5 text-left text-xs flex items-center justify-between gap-2"
                >
                  <span className="truncate">{opt.label}</span>
                  {selected && <span className="ud-homm-diamond" aria-hidden="true" />}
                </button>
                {idx === 0 && options.length > 2 && (
                  <div className="ud-homm-dropdown-divider mx-2.5 my-1" aria-hidden="true" />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function GrimoireCorner({ className = '' }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <path
        d="M3 45V13C3 7.477 7.477 3 13 3H45"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeOpacity="0.9"
      />
      <path
        d="M8 40V15C8 11.134 11.134 8 15 8H40"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeOpacity="0.48"
      />
      <path d="M3 16L16 3" stroke="currentColor" strokeWidth="0.85" strokeOpacity="0.45" />
      <path
        d="M11 11L15 7L19 11L15 15Z"
        fill="currentColor"
        fillOpacity="0.28"
        stroke="currentColor"
        strokeWidth="1"
      />
      <circle cx="6.5" cy="6.5" r="1.8" fill="currentColor" fillOpacity="0.95" />
      <circle cx="29" cy="5.5" r="1.2" fill="currentColor" fillOpacity="0.65" />
      <circle cx="5.5" cy="29" r="1.2" fill="currentColor" fillOpacity="0.65" />
    </svg>
  );
}

function SchoolEmblemSvg({ school, className = 'w-8 h-8' }) {
  switch (school) {
    case 'Воплощение':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M24 6C26 14 35 18 35 28C35 35.18 30.075 41 24 41C17.925 41 13 35.18 13 28C13 22 17 18 19 14C20 17 21.5 18.5 22 20C22.5 14 23 10 24 6Z"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M24 22C26.5 26 29 28.5 29 32.5C29 35.5 26.8 38 24 38C21.2 38 19 35.5 19 32.5C19 29.5 21.5 26 24 22Z"
            fill="currentColor"
            fillOpacity="0.4"
          />
          <path d="M10 15L14 17M38 15L34 17M24 2V5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.7" />
        </svg>
      );
    case 'Ограждение':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M24 5L39 11V23C39 33 32.5 39.5 24 43C15.5 39.5 9 33 9 23V11L24 5Z"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M24 12L33 15.8V22.8C33 29.2 29.2 33.8 24 36.4C18.8 33.8 15 29.2 15 22.8V15.8L24 12Z"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeOpacity="0.6"
          />
          <path d="M24 17V31M18.5 23.5H29.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'Прорицание':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M6 24C10.8 15.6 17.1 12 24 12C30.9 12 37.2 15.6 42 24C37.2 32.4 30.9 36 24 36C17.1 36 10.8 32.4 6 24Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="24" r="6.5" stroke="currentColor" strokeWidth="1.7" />
          <circle cx="24" cy="24" r="2.6" fill="currentColor" />
          <path d="M24 5V8M24 40V43M13 8L15 11M35 8L33 11M13 40L15 37M35 40L33 37" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeOpacity="0.68" />
        </svg>
      );
    case 'Иллюзия':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="19" cy="24" r="11" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 2.5" />
          <circle cx="29" cy="24" r="11" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8" />
          <path d="M24 15L27 24L24 33L21 24L24 15Z" fill="currentColor" fillOpacity="0.45" stroke="currentColor" strokeWidth="1.1" />
          <circle cx="24" cy="24" r="1.8" fill="currentColor" />
        </svg>
      );
    case 'Некромантия':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M24 7C15.8 7 10 12.6 10 20.5C10 25.4 12.4 29.2 15.8 31.3V36.5C15.8 38 17 39.2 18.5 39.2H29.5C31 39.2 32.2 38 32.2 36.5V31.3C35.6 29.2 38 25.4 38 20.5C38 12.6 32.2 7 24 7Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="18.5" cy="22" r="3.4" fill="currentColor" fillOpacity="0.55" stroke="currentColor" strokeWidth="1" />
          <circle cx="29.5" cy="22" r="3.4" fill="currentColor" fillOpacity="0.55" stroke="currentColor" strokeWidth="1" />
          <path d="M24 27L22 30.5H26L24 27Z" fill="currentColor" />
          <path d="M20.5 35V39M24 35V39M27.5 35V39" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'Преобразование':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="16" stroke="currentColor" strokeWidth="1.6" strokeOpacity="0.72" />
          <path
            d="M24 9L38 33H10L24 9Z"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="25" r="5" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="24" cy="25" r="1.8" fill="currentColor" />
        </svg>
      );
    case 'Очарование':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M24 6L28.5 17.5L40 22L28.5 26.5L24 38L19.5 26.5L8 22L19.5 17.5L24 6Z"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="22" r="4.2" fill="currentColor" fillOpacity="0.38" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="37" cy="11" r="1.6" fill="currentColor" fillOpacity="0.75" />
          <circle cx="11" cy="35" r="1.6" fill="currentColor" fillOpacity="0.75" />
          <path d="M18 42H30" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeOpacity="0.65" />
        </svg>
      );
    case 'Вызов':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="16.5" stroke="currentColor" strokeWidth="1.6" strokeDasharray="4 3" strokeOpacity="0.78" />
          <circle cx="24" cy="24" r="11" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="M24 9L28 20L39 24L28 28L24 39L20 28L9 24L20 20L24 9Z"
            fill="currentColor"
            fillOpacity="0.2"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="24" r="2.2" fill="currentColor" />
        </svg>
      );
    default:
      return <Sparkles className={className} aria-hidden="true" />;
  }
}

export default function GrimoireModal({
  isOpen,
  onClose,
  onAddSpell,
  onRemoveSpell,
  knownSpellIds = [],
  knownSpellNames = [],
  characterClass = '',
  spells: spellsProp,
  embedded = false,
  onBackToCharacter = null
}) {
  const [loadedSpells, setLoadedSpells] = useState(() => spellsProp || cachedSpells || []);
  const [loadError, setLoadError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [classOverride, setClassOverride] = useState(null);
  const [schoolFilter, setSchoolFilter] = useState('all');
  const [circleOverride, setCircleOverride] = useState(null);
  const [advFilters, setAdvFilters] = useState(INITIAL_ADVANCED_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [activeSpell, setActiveSpell] = useState(null);
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const [pageState, setPageState] = useState({ key: '', count: PAGE_SIZE });
  const scrollRef = useRef(null);

  const spells = spellsProp || cachedSpells || loadedSpells;
  const active = isOpen || embedded;
  const isLoadingSpells = Boolean(
    active && !spellsProp && !cachedSpells && loadedSpells.length === 0 && !loadError
  );

  // Smart default filter: character's spellcasting class, otherwise circle 1
  const matchedCharClass = useMemo(
    () => matchCharacterSpellClass(characterClass),
    [characterClass]
  );
  const classFilter = classOverride ?? matchedCharClass;
  const circleFilter = circleOverride ?? 'all';
  const setClassFilter = useCallback((val) => setClassOverride(val), []);
  const setCircleFilter = useCallback((val) => setCircleOverride(val), []);

  const filterKey = useMemo(
    () =>
      JSON.stringify([
        searchQuery,
        classFilter,
        schoolFilter,
        circleFilter,
        advFilters
      ]),
    [searchQuery, classFilter, schoolFilter, circleFilter, advFilters]
  );

  const visibleCount = pageState.key === filterKey ? pageState.count : PAGE_SIZE;

  // Dynamic import of static JSON on first open (cached globally, 0 DB requests)
  useEffect(() => {
    if (!active || spellsProp || cachedSpells) return undefined;
    let cancelled = false;
    import('../data/spells.json')
      .then((mod) => {
        const list = Array.isArray(mod?.default) ? mod.default : [];
        cachedSpells = list;
        if (!cancelled) {
          setLoadedSpells(list);
          setLoadError('');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError('Не удалось загрузить базу заклинаний.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [active, spellsProp]);

  const classOptions = useMemo(
    () => [
      { value: 'all', label: 'Все классы' },
      ...SPELL_CLASSES.map((cls) => ({ value: cls, label: cls }))
    ],
    []
  );

  const spellMetaMap = useMemo(() => {
    const map = new Map();
    for (const sp of spells) {
      map.set(sp.id, parseSpellMeta(sp));
    }
    return map;
  }, [spells]);

  const activeAdvCount = useMemo(() => {
    let n = 0;
    if (advFilters.concentration) n += 1;
    if (advFilters.ritual) n += 1;
    if (advFilters.healing) n += 1;
    if (advFilters.damageType !== 'all') n += 1;
    if (advFilters.saveType !== 'all') n += 1;
    if (advFilters.castingTime !== 'all') n += 1;
    if (advFilters.range !== 'all') n += 1;
    if (advFilters.duration !== 'all') n += 1;
    if (advFilters.source !== 'all') n += 1;
    if (advFilters.compV) n += 1;
    if (advFilters.compS) n += 1;
    if (advFilters.compM) n += 1;
    if (advFilters.compNoM) n += 1;
    return n;
  }, [advFilters]);

  const resetAdvFilters = useCallback(() => {
    setAdvFilters(INITIAL_ADVANCED_FILTERS);
  }, []);

  const toggleAdvFlag = useCallback((key) => {
    setAdvFilters((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (key === 'compM' && next.compM) next.compNoM = false;
      if (key === 'compNoM' && next.compNoM) next.compM = false;
      return next;
    });
  }, []);

  const knownSet = useMemo(() => {
    const base = knownSpellIds instanceof Set ? Array.from(knownSpellIds) : Array.isArray(knownSpellIds) ? knownSpellIds : [];
    const set = new Set();
    for (const id of base) {
      if (!id) continue;
      set.add(id);
      set.add(String(id).replace(/^gr_/, ''));
    }
    return set;
  }, [knownSpellIds]);

  const knownNameSet = useMemo(() => {
    if (knownSpellNames instanceof Set) return knownSpellNames;
    return new Set(
      (Array.isArray(knownSpellNames) ? knownSpellNames : []).map((n) =>
        String(n || '').trim().toLowerCase()
      )
    );
  }, [knownSpellNames]);

  const isSpellKnown = useCallback(
    (spell) => {
      if (!spell) return false;
      if (knownSet.has(spell.id)) return true;
      const norm = String(spell.name || '').trim().toLowerCase();
      return Boolean(norm && knownNameSet.has(norm));
    },
    [knownSet, knownNameSet]
  );

  useEffect(() => {
    if (!active) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (openDropdownId) {
          e.stopPropagation();
          setOpenDropdownId(null);
        } else if (activeSpell) {
          e.stopPropagation();
          setActiveSpell(null);
        } else if (!embedded) {
          e.stopPropagation();
          onClose?.();
        }
      }
    };
    const prevOverflow = !embedded ? document.body.style.overflow : '';
    if (!embedded) document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      if (!embedded) document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [active, embedded, openDropdownId, activeSpell, onClose]);

  // Scroll back to the top row cleanly whenever any filter/search changes
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [filterKey, active]);

  const baseFiltered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return spells.filter((sp) => {
      if (classFilter !== 'all' && !(sp.classes || []).includes(classFilter)) {
        return false;
      }
      if (q && !sp.name.toLowerCase().includes(q) && !sp.school.toLowerCase().includes(q)) {
        return false;
      }
      const meta = spellMetaMap.get(sp.id);
      if (advFilters.concentration && !sp.concentration) return false;
      if (advFilters.ritual && !sp.ritual) return false;
      if (advFilters.healing && !meta?.isHealing) return false;
      if (advFilters.damageType !== 'all' && !meta?.damageTypes?.includes(advFilters.damageType)) {
        return false;
      }
      if (advFilters.saveType === 'any' && !meta?.hasAnySave) return false;
      if (
        advFilters.saveType !== 'all' &&
        advFilters.saveType !== 'any' &&
        !meta?.saves?.includes(advFilters.saveType)
      ) {
        return false;
      }
      if (advFilters.castingTime !== 'all' && meta?.castingBucket !== advFilters.castingTime) {
        return false;
      }
      if (advFilters.range !== 'all' && meta?.rangeBucket !== advFilters.range) {
        return false;
      }
      if (advFilters.duration !== 'all' && meta?.durationBucket !== advFilters.duration) {
        return false;
      }
      if (advFilters.source !== 'all' && (sp.source || 'PHB') !== advFilters.source) {
        return false;
      }
      if (advFilters.compV && !meta?.hasV) return false;
      if (advFilters.compS && !meta?.hasS) return false;
      if (advFilters.compM && !meta?.hasM) return false;
      if (advFilters.compNoM && meta?.hasM) return false;
      return true;
    });
  }, [spells, searchQuery, classFilter, advFilters, spellMetaMap]);

  const filteredSpells = useMemo(() => {
    return baseFiltered
      .filter((sp) => {
        if (schoolFilter !== 'all' && sp.school !== schoolFilter) return false;
        if (circleFilter !== 'all' && Number(sp.level) !== Number(circleFilter)) return false;
        return true;
      })
      .sort((a, b) => Number(a.level) - Number(b.level) || a.name.localeCompare(b.name, 'ru'));
  }, [baseFiltered, schoolFilter, circleFilter]);

  const schoolCounts = useMemo(() => {
    const counts = { all: 0 };
    for (const sc of SPELL_SCHOOLS) counts[sc] = 0;
    for (const sp of baseFiltered) {
      if (circleFilter !== 'all' && Number(sp.level) !== Number(circleFilter)) continue;
      counts.all += 1;
      if (counts[sp.school] !== undefined) counts[sp.school] += 1;
    }
    return counts;
  }, [baseFiltered, circleFilter]);

  const circleCounts = useMemo(() => {
    const counts = { all: 0 };
    for (let i = 0; i <= 9; i++) counts[i] = 0;
    for (const sp of baseFiltered) {
      if (schoolFilter !== 'all' && sp.school !== schoolFilter) continue;
      counts.all += 1;
      const lvl = Number(sp.level);
      if (lvl >= 0 && lvl <= 9) counts[lvl] += 1;
    }
    return counts;
  }, [baseFiltered, schoolFilter]);

  const knownCount = useMemo(() => {
    let matched = 0;
    for (const sp of spells) {
      if (isSpellKnown(sp)) matched += 1;
    }
    return Math.max(matched, knownNameSet.size);
  }, [spells, isSpellKnown, knownNameSet]);

  if (!active || (!embedded && typeof document === 'undefined')) return null;

  const activeSpellKnown = isSpellKnown(activeSpell);

  const shellContent = (
      <div
        className={`ud-homm-shell relative w-full ${
          embedded
            ? 'h-[min(860px,82vh)] min-h-[600px]'
            : 'max-w-[1220px] h-[min(880px,94vh)]'
        } flex flex-col gap-2`}
        onMouseDown={embedded ? undefined : (e) => e.stopPropagation()}
      >
        {/* Top bar above the book: Title + Search + Class filter + Filters toggle + Known count + Close */}
        <header className="ud-homm-topbar relative z-40 px-4 py-2 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="ud-homm-crest w-8 h-8 rounded-full flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </span>
            <div className="min-w-0 leading-tight">
              <h2 className="ud-homm-title text-base sm:text-lg font-bold truncate">
                Гримуар заклинаний
              </h2>
              <p className="ud-homm-subtitle text-[10px] uppercase tracking-[0.18em] truncate">
                Ultima Draconis
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-1 min-w-[240px] max-w-[580px] justify-end">
            <div className="relative flex-1 min-w-[130px]">
              <Search className="ud-homm-search-icon w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск по названию..."
                className="ud-homm-input w-full pl-8 pr-7 py-1.5 text-xs focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#b5a793] hover:text-[#f8e7bc]"
                  title="Очистить"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <ForgedDropdown
              id="class"
              value={classFilter}
              options={classOptions}
              onChange={setClassFilter}
              openId={openDropdownId}
              setOpenId={setOpenDropdownId}
              ariaLabel="Фильтр по классу"
              minWidth="min-w-[130px]"
              menuMinWidth="min-w-[162px]"
            />

            <button
              type="button"
              data-open={filtersOpen ? 'true' : 'false'}
              data-active={activeAdvCount > 0 ? 'true' : 'false'}
              onClick={() => {
                setFiltersOpen((prev) => !prev);
                setOpenDropdownId(null);
              }}
              className="ud-homm-filter-btn px-2.5 py-1.5 text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
              title="Дополнительные фильтры"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Фильтры</span>
              {activeAdvCount > 0 && (
                <span className="ud-homm-filter-badge min-w-[1.1rem] h-[1.1rem] px-1 rounded-full text-[10px] font-mono font-bold flex items-center justify-center leading-none">
                  {activeAdvCount}
                </span>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className="ud-homm-counter px-2.5 py-1.5 text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap"
              title="Изучено заклинаний в листе"
            >
              <Check className="w-3.5 h-3.5 text-[#dfb45e]" />
              <span className="hidden sm:inline">В листе:</span>
              <span className="font-mono font-bold text-[#f8e7bc]">{knownCount}</span>
            </div>

            {embedded ? (
              onBackToCharacter && (
                <button
                  type="button"
                  onClick={onBackToCharacter}
                  className="ud-homm-filter-btn px-2.5 py-1.5 text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
                  title="Вернуться к листу персонажа"
                >
                  <span>← К персонажу</span>
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="ud-homm-icon-btn w-8 h-8 flex items-center justify-center transition-colors"
                title="Закрыть Гримуар (Esc)"
                aria-label="Закрыть Гримуар"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </header>

        {/* Collapsible forged filter panel */}
        {filtersOpen && (
          <section
            aria-label="Расширенные фильтры заклинаний"
            className="ud-homm-filter-panel relative z-30 px-4 py-2.5 flex flex-col gap-2.5 shrink-0"
          >
            {/* Row 1: Quick toggles & components */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  data-active={advFilters.concentration ? 'true' : 'false'}
                  onClick={() => toggleAdvFlag('concentration')}
                  className="ud-homm-chip px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                >
                  Концентрация
                </button>
                <button
                  type="button"
                  data-active={advFilters.ritual ? 'true' : 'false'}
                  onClick={() => toggleAdvFlag('ritual')}
                  className="ud-homm-chip px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                >
                  Ритуал
                </button>
                <button
                  type="button"
                  data-active={advFilters.healing ? 'true' : 'false'}
                  onClick={() => toggleAdvFlag('healing')}
                  className="ud-homm-chip px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                >
                  Лечение
                </button>

                <span className="w-px h-4 bg-[#c4964a]/30 mx-1 hidden sm:inline-block" aria-hidden="true" />

                <span className="text-[10px] uppercase tracking-[0.12em] text-[#c4a878]/85 mr-0.5">
                  Комп.:
                </span>
                {[
                  { key: 'compV', label: 'В', title: 'Вербальный компонент' },
                  { key: 'compS', label: 'С', title: 'Соматический компонент' },
                  { key: 'compM', label: 'М', title: 'Материальный компонент' },
                  { key: 'compNoM', label: 'Без М', title: 'Без материальных компонентов' }
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    data-active={advFilters[item.key] ? 'true' : 'false'}
                    onClick={() => toggleAdvFlag(item.key)}
                    title={item.title}
                    className="ud-homm-chip px-2 py-1 text-[11px] font-semibold cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {activeAdvCount > 0 && (
                <button
                  type="button"
                  onClick={resetAdvFilters}
                  className="ud-homm-reset-btn px-2.5 py-1 text-[11px] font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Сбросить</span>
                </button>
              )}
            </div>

            {/* Row 2: Forged dropdown selectors */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-[10px] uppercase tracking-[0.1em] text-[#c9b084]/80">
                  Тип урона
                </span>
                <ForgedDropdown
                  id="damage"
                  value={advFilters.damageType}
                  options={DAMAGE_TYPE_OPTIONS}
                  onChange={(v) => setAdvFilters((p) => ({ ...p, damageType: v }))}
                  openId={openDropdownId}
                  setOpenId={setOpenDropdownId}
                  ariaLabel="Тип урона"
                  menuAlign="left"
                  minWidth="min-w-0"
                  menuMinWidth="min-w-[160px]"
                />
              </div>

              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-[10px] uppercase tracking-[0.1em] text-[#c9b084]/80">
                  Спасбросок
                </span>
                <ForgedDropdown
                  id="save"
                  value={advFilters.saveType}
                  options={SAVE_TYPE_OPTIONS}
                  onChange={(v) => setAdvFilters((p) => ({ ...p, saveType: v }))}
                  openId={openDropdownId}
                  setOpenId={setOpenDropdownId}
                  ariaLabel="Спасбросок"
                  menuAlign="left"
                  minWidth="min-w-0"
                  menuMinWidth="min-w-[160px]"
                />
              </div>

              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-[10px] uppercase tracking-[0.1em] text-[#c9b084]/80">
                  Время накладывания
                </span>
                <ForgedDropdown
                  id="casting"
                  value={advFilters.castingTime}
                  options={CASTING_TIME_OPTIONS}
                  onChange={(v) => setAdvFilters((p) => ({ ...p, castingTime: v }))}
                  openId={openDropdownId}
                  setOpenId={setOpenDropdownId}
                  ariaLabel="Время накладывания"
                  menuAlign="left"
                  minWidth="min-w-0"
                  menuMinWidth="min-w-[170px]"
                />
              </div>

              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-[10px] uppercase tracking-[0.1em] text-[#c9b084]/80">
                  Дистанция
                </span>
                <ForgedDropdown
                  id="range"
                  value={advFilters.range}
                  options={RANGE_OPTIONS}
                  onChange={(v) => setAdvFilters((p) => ({ ...p, range: v }))}
                  openId={openDropdownId}
                  setOpenId={setOpenDropdownId}
                  ariaLabel="Дистанция"
                  menuAlign="left"
                  minWidth="min-w-0"
                  menuMinWidth="min-w-[165px]"
                />
              </div>

              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-[10px] uppercase tracking-[0.1em] text-[#c9b084]/80">
                  Длительность
                </span>
                <ForgedDropdown
                  id="duration"
                  value={advFilters.duration}
                  options={DURATION_OPTIONS}
                  onChange={(v) => setAdvFilters((p) => ({ ...p, duration: v }))}
                  openId={openDropdownId}
                  setOpenId={setOpenDropdownId}
                  ariaLabel="Длительность"
                  menuAlign="right"
                  minWidth="min-w-0"
                  menuMinWidth="min-w-[160px]"
                />
              </div>

              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-[10px] uppercase tracking-[0.1em] text-[#c9b084]/80">
                  Источник
                </span>
                <ForgedDropdown
                  id="source"
                  value={advFilters.source}
                  options={SOURCE_OPTIONS}
                  onChange={(v) => setAdvFilters((p) => ({ ...p, source: v }))}
                  openId={openDropdownId}
                  setOpenId={setOpenDropdownId}
                  ariaLabel="Источник"
                  menuAlign="right"
                  minWidth="min-w-0"
                  menuMinWidth="min-w-[205px]"
                />
              </div>
            </div>
          </section>
        )}

        {/* Mobile/Tablet horizontal bookmark strips */}
        <div className="flex lg:hidden flex-col gap-1.5 px-0.5">
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            <button
              type="button"
              data-active={schoolFilter === 'all' ? 'true' : 'false'}
              onClick={() => setSchoolFilter('all')}
              className="ud-homm-tab-sm shrink-0 px-2.5 py-1 rounded text-[11px] font-semibold"
            >
              Все школы
            </button>
            {SPELL_SCHOOLS.map((sc) => (
              <button
                key={sc}
                type="button"
                data-active={schoolFilter === sc ? 'true' : 'false'}
                data-has-school="true"
                style={getSchoolStyle(sc)}
                onClick={() => setSchoolFilter(sc)}
                className="ud-homm-tab-sm shrink-0 px-2 py-1 text-[11px] font-semibold flex items-center gap-1.5"
              >
                <SchoolEmblemSvg school={sc} className="ud-homm-school-icon w-3.5 h-3.5" />
                <span>{sc}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            <button
              type="button"
              data-active={circleFilter === 'all' ? 'true' : 'false'}
              onClick={() => setCircleFilter('all')}
              className="ud-homm-tab-sm shrink-0 px-2.5 py-1 text-[11px] font-bold"
            >
              Все кр.
            </button>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => (
              <button
                key={lvl}
                type="button"
                data-active={circleFilter !== 'all' && Number(circleFilter) === lvl ? 'true' : 'false'}
                data-empty={circleCounts[lvl] === 0 ? 'true' : 'false'}
                onClick={() => setCircleFilter(lvl)}
                className="ud-homm-tab-sm shrink-0 min-w-[2rem] px-2 py-1 text-[11px] font-bold font-mono"
              >
                {lvl === 0 ? '0' : ROMAN_CIRCLES[lvl]}
              </button>
            ))}
          </div>
        </div>

        {/* Main HoMM Spellbook Frame with Left School Tabs & Right Circle Tabs */}
        <div className="relative flex-1 min-h-0 flex items-stretch lg:pl-[11.5rem] lg:pr-[3.25rem]">
          {/* LEFT EDGE — School of Magic Bookmarks (Все + 8 D&D schools) */}
          <nav
            aria-label="Закладки по школам магии"
            className="hidden lg:flex flex-col justify-center gap-1.5 absolute left-0 top-5 bottom-5 w-[11.5rem] z-20"
          >
            <button
              type="button"
              data-active={schoolFilter === 'all' ? 'true' : 'false'}
              style={getSchoolStyle('all')}
              onClick={() => setSchoolFilter('all')}
              className="ud-homm-school-tab w-full px-3 py-1.5 text-left text-[11px] font-semibold flex items-center justify-between gap-2"
            >
              <span className="flex items-center gap-2 whitespace-nowrap">
                <BookOpen className="ud-homm-school-icon w-3.5 h-3.5 shrink-0" />
                <span>Все школы</span>
              </span>
              <span className="ud-homm-tab-count text-[10px] font-mono shrink-0">{schoolCounts.all}</span>
            </button>

            {SPELL_SCHOOLS.map((sc) => (
              <button
                key={sc}
                type="button"
                data-active={schoolFilter === sc ? 'true' : 'false'}
                data-empty={schoolCounts[sc] === 0 ? 'true' : 'false'}
                data-has-school="true"
                style={getSchoolStyle(sc)}
                onClick={() => setSchoolFilter(sc)}
                className="ud-homm-school-tab w-full px-3 py-1.5 text-left text-[11px] font-semibold flex items-center justify-between gap-2"
                title={`${sc} (${schoolCounts[sc]})`}
              >
                <span className="flex items-center gap-2 whitespace-nowrap">
                  <SchoolEmblemSvg school={sc} className="ud-homm-school-icon w-4 h-4 shrink-0" />
                  <span>{sc}</span>
                </span>
                <span className="ud-homm-tab-count text-[10px] font-mono shrink-0">{schoolCounts[sc]}</span>
              </button>
            ))}
          </nav>

          {/* BOOK BODY — Grid of HoMM Spell Tiles */}
          <div
            className="ud-homm-book relative flex-1 min-h-0 flex flex-col overflow-hidden"
            style={getSchoolStyle(schoolFilter)}
          >
            {/* Ornamental SVG corners around the book */}
            <GrimoireCorner className="w-9 h-9 sm:w-11 sm:h-11 text-[#d9b366]/85 absolute top-1 left-1 z-20" />
            <GrimoireCorner className="w-9 h-9 sm:w-11 sm:h-11 text-[#d9b366]/85 absolute top-1 right-1 scale-x-[-1] z-20" />
            <GrimoireCorner className="w-9 h-9 sm:w-11 sm:h-11 text-[#d9b366]/85 absolute bottom-1 left-1 scale-y-[-1] z-20" />
            <GrimoireCorner className="w-9 h-9 sm:w-11 sm:h-11 text-[#d9b366]/85 absolute bottom-1 right-1 scale-[-1] z-20" />

            {/* Book page subheader */}
            <div className="ud-homm-book-header relative z-10 px-5 sm:px-7 pt-3.5 pb-2.5 flex items-center justify-between gap-3 shrink-0 shadow-[0_6px_14px_rgba(0,0,0,0.45)]">
              <div className="flex items-center gap-2 min-w-0">
                {schoolFilter !== 'all' && (
                  <SchoolEmblemSvg
                    school={schoolFilter}
                    className="ud-homm-school-icon w-4.5 h-4.5 shrink-0"
                  />
                )}
                <span className="ud-homm-section-heading text-sm sm:text-base font-bold truncate">
                  {schoolFilter === 'all' ? 'Все школы магии' : schoolFilter}
                  {' · '}
                  {circleFilter === 'all'
                    ? 'Все круги'
                    : Number(circleFilter) === 0
                    ? 'Заговоры (0 круг)'
                    : `${circleFilter} круг`}
                </span>
              </div>
              <span className="text-[11px] text-[#c9b288] font-mono shrink-0">
                {filteredSpells.length > visibleCount
                  ? `Показано ${visibleCount} из ${filteredSpells.length}`
                  : `Найдено: ${filteredSpells.length}`}
                {filteredSpells.length !== spells.length && spells.length > 0
                  ? ` (всего ${spells.length})`
                  : ''}
              </span>
            </div>

            {/* Spell Tile Grid */}
            <div
              ref={scrollRef}
              className="ud-homm-scroll flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 pt-4 pb-5 scroll-pt-4 scroll-pb-4"
            >
              {isLoadingSpells ? (
                <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center gap-3 text-[#d9c496]">
                  <BookOpen className="w-9 h-9 text-[#dfb45e] animate-pulse" />
                  <p className="text-sm font-semibold">Открываем страницы Гримуара…</p>
                </div>
              ) : loadError ? (
                <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center gap-2 text-[#e6b3b8]">
                  <BookOpen className="w-9 h-9 text-[#c46a72]/70" />
                  <p className="text-sm font-semibold">{loadError}</p>
                </div>
              ) : filteredSpells.length === 0 ? (
                <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center gap-2 text-[#a89b87]">
                  <BookOpen className="w-9 h-9 text-[#c4964a]/40" />
                  <p className="text-sm font-semibold text-[#f0d9a2]">Заклинаний не найдено</p>
                  <p className="text-xs text-[#9c8f7d] max-w-xs">
                    Попробуйте сбросить поиск или изменить школу, класс, круг или фильтры.
                  </p>
                  {activeAdvCount > 0 && (
                    <button
                      type="button"
                      onClick={resetAdvFilters}
                      className="ud-homm-reset-btn mt-1 px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Сбросить фильтры</span>
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2.5">
                    {filteredSpells.slice(0, visibleCount).map((sp) => {
                      const known = isSpellKnown(sp);
                      const meta = spellMetaMap.get(sp.id);
                      const cue = getSpellCue(sp, meta);
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          data-known={known ? 'true' : 'false'}
                          style={getSchoolStyle(sp.school)}
                          onClick={() => setActiveSpell(sp)}
                          className="ud-homm-tile group relative flex flex-col items-center text-center p-1.5 transition-colors focus:outline-none"
                          title={`${sp.name} (${sp.school}, ${Number(sp.level) === 0 ? 'Заговор' : `${sp.level} круг`})`}
                        >
                          {/* Compact framed icon box */}
                          <div className="ud-homm-tile-frame relative w-full h-[68px] sm:h-[74px] flex items-center justify-center overflow-hidden">
                            {/* Subtle inner frame tinted softly by school */}
                            <span className="ud-homm-tile-inner-line pointer-events-none absolute inset-1" />

                            {/* Circle Roman numeral seal (top-left) */}
                            <span className="ud-homm-circle-seal absolute top-1 left-1 min-w-[1.2rem] h-[1.15rem] px-1 text-[10px] font-mono font-bold flex items-center justify-center leading-none">
                              {ROMAN_CIRCLES[sp.level]}
                            </span>

                            {/* Checkmark badge for learned spells (top-right) */}
                            {known && (
                              <span
                                className="ud-homm-known-badge absolute top-1 right-1 w-[1.15rem] h-[1.15rem] rounded-full flex items-center justify-center"
                                title="Добавлено в лист"
                              >
                                <Check className="w-3 h-3 stroke-[3]" />
                              </span>
                            )}

                            {/* School emblem SVG tinted gently by school */}
                            <SchoolEmblemSvg
                              school={sp.school}
                              className="ud-homm-tile-emblem w-9 h-9 sm:w-10 sm:h-10 transition-transform duration-150 group-hover:scale-105"
                            />

                            {/* Single-format Concentration (К) & Ritual (Р) badges (bottom-right) */}
                            {(sp.concentration || sp.ritual) && (
                              <span className="absolute bottom-1 right-1 flex items-center gap-1">
                                {sp.concentration && (
                                  <span
                                    className="ud-homm-tag-conc min-w-[1.15rem] h-[1.1rem] px-1 text-[9.5px] font-bold flex items-center justify-center leading-none"
                                    title="Концентрация"
                                  >
                                    К
                                  </span>
                                )}
                                {sp.ritual && (
                                  <span
                                    className="ud-homm-tag-ritual min-w-[1.15rem] h-[1.1rem] px-1 text-[9.5px] font-bold flex items-center justify-center leading-none"
                                    title="Ритуал"
                                  >
                                    Р
                                  </span>
                                )}
                              </span>
                            )}
                          </div>

                          {/* Spell name wrapped cleanly up to 2 lines with fixed height */}
                          <span
                            title={sp.name}
                            className={`ud-homm-tile-name mt-1.5 w-full h-[2.26em] flex items-center justify-center font-semibold leading-[1.13] px-0.5 ${
                              known ? 'text-[#f8e7bc]' : 'text-[#e3dacb] group-hover:text-[#f8e7bc]'
                            }`}
                          >
                            <span className="line-clamp-2">{sp.name}</span>
                          </span>

                          {/* Combat/effect cue only (never duplicates К / Р) */}
                          <span className="ud-homm-tile-cue w-full h-[13px] text-[9.5px] leading-tight truncate px-0.5 mt-0.5">
                            {cue}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {filteredSpells.length > visibleCount && (
                    <div className="mt-4 flex justify-center">
                      <button
                        type="button"
                        onClick={() =>
                          setPageState((prev) => ({
                            key: filterKey,
                            count: (prev.key === filterKey ? prev.count : PAGE_SIZE) + PAGE_SIZE
                          }))
                        }
                        className="ud-homm-btn-primary px-5 py-2 text-xs font-bold flex items-center gap-2 cursor-pointer"
                      >
                        <span>Показать ещё</span>
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* RIGHT EDGE — Vertical Circle Bookmark Tabs (0–9 + Все) */}
          <nav
            aria-label="Закладки по кругам магии"
            className="hidden lg:flex flex-col justify-center gap-1.5 absolute right-0 top-5 bottom-5 w-[3.25rem] z-20"
          >
            <button
              type="button"
              data-active={circleFilter === 'all' ? 'true' : 'false'}
              onClick={() => setCircleFilter('all')}
              className="ud-homm-circle-tab py-1.5 px-1 text-[10px] font-bold tracking-wider"
              title={`Все круги (${circleCounts.all})`}
            >
              Все
            </button>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => (
              <button
                key={lvl}
                type="button"
                data-active={circleFilter !== 'all' && Number(circleFilter) === lvl ? 'true' : 'false'}
                data-empty={circleCounts[lvl] === 0 ? 'true' : 'false'}
                onClick={() => setCircleFilter(lvl)}
                className="ud-homm-circle-tab py-1.5 px-1 text-[11px] font-bold font-mono"
                title={
                  lvl === 0
                    ? `0 круг — Заговоры (${circleCounts[0]})`
                    : `${lvl} круг (${circleCounts[lvl]})`
                }
              >
                {lvl === 0 ? '0' : ROMAN_CIRCLES[lvl]}
              </button>
            ))}
          </nav>
        </div>

        {/* FLOATING SEPARATE BOOK SHEET — Spell Detail Overlay */}
        {activeSpell && (
          <div
            className="fixed inset-0 z-[10010] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
            onMouseDown={(e) => {
              e.stopPropagation();
              setActiveSpell(null);
            }}
          >
            <article
              onMouseDown={(e) => e.stopPropagation()}
              style={getSchoolStyle(activeSpell.school)}
              className="ud-homm-sheet relative w-full max-w-lg max-h-[88vh] flex flex-col overflow-hidden"
            >
              <GrimoireCorner className="w-8 h-8 text-[#d9b366]/85 absolute top-1 left-1 z-20" />
              <GrimoireCorner className="w-8 h-8 text-[#d9b366]/85 absolute top-1 right-1 scale-x-[-1] z-20" />
              <GrimoireCorner className="w-8 h-8 text-[#d9b366]/85 absolute bottom-1 left-1 scale-y-[-1] z-20" />
              <GrimoireCorner className="w-8 h-8 text-[#d9b366]/85 absolute bottom-1 right-1 scale-[-1] z-20" />

              {/* Sheet Header */}
              <div className="ud-homm-sheet-header px-6 pt-5 pb-3.5 flex items-start justify-between gap-3 shrink-0">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="ud-homm-sheet-medallion w-14 h-14 flex items-center justify-center shrink-0">
                    <SchoolEmblemSvg
                      school={activeSpell.school}
                      className="ud-homm-school-icon w-10 h-10"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="ud-homm-sheet-school text-[10px] uppercase tracking-[0.16em] font-semibold">
                      {activeSpell.school} ·{' '}
                      {Number(activeSpell.level) === 0
                        ? 'Заговор (0 круг)'
                        : `${activeSpell.level} круг`}
                    </div>
                    <h3 className="ud-homm-sheet-title text-xl sm:text-2xl font-bold leading-tight mt-0.5">
                      {activeSpell.name}
                    </h3>
                    <div className="flex flex-wrap items-center gap-1 mt-1.5">
                      {(activeSpell.classes || []).map((cls) => (
                        <span
                          key={cls}
                          className="ud-homm-class-chip px-1.5 py-0.5 text-[10px]"
                        >
                          {cls}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveSpell(null)}
                  className="ud-homm-icon-btn w-7 h-7 flex items-center justify-center shrink-0"
                  title="Закрыть лист"
                  aria-label="Закрыть лист"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Sheet Content */}
              <div className="ud-homm-scroll flex-1 min-h-0 overflow-y-auto px-6 py-4 space-y-4">
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="ud-homm-meta-box p-2.5">
                    <div className="ud-homm-meta-label text-[10px] uppercase tracking-wider flex items-center gap-1 mb-0.5">
                      <Clock className="w-3 h-3" /> Время накладывания
                    </div>
                    <div className="text-[#eee5d6] font-semibold">{activeSpell.castingTime}</div>
                  </div>
                  <div className="ud-homm-meta-box p-2.5">
                    <div className="ud-homm-meta-label text-[10px] uppercase tracking-wider flex items-center gap-1 mb-0.5">
                      <Crosshair className="w-3 h-3" /> Дистанция
                    </div>
                    <div className="text-[#eee5d6] font-semibold">{activeSpell.range}</div>
                  </div>
                  <div className="ud-homm-meta-box p-2.5">
                    <div className="ud-homm-meta-label text-[10px] uppercase tracking-wider flex items-center gap-1 mb-0.5">
                      <FlaskConical className="w-3 h-3" /> Компоненты
                    </div>
                    <div className="text-[#eee5d6] font-semibold">{activeSpell.components}</div>
                  </div>
                  <div className="ud-homm-meta-box p-2.5">
                    <div className="ud-homm-meta-label text-[10px] uppercase tracking-wider flex items-center gap-1 mb-0.5">
                      <Hourglass className="w-3 h-3" /> Длительность
                    </div>
                    <div className="text-[#eee5d6] font-semibold">{activeSpell.duration}</div>
                  </div>
                </div>

                {(activeSpell.damageDice || activeSpell.isAttack || activeSpell.concentration || activeSpell.ritual || activeSpell.source) && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeSpell.damageDice && (
                      <span className="ud-homm-formula-chip px-2.5 py-0.5 text-[11px] font-mono font-bold">
                        Формула: {activeSpell.damageDice}
                      </span>
                    )}
                    {activeSpell.isAttack && (
                      <span className="ud-homm-class-chip px-2 py-0.5 text-[11px]">
                        Атака заклинанием
                      </span>
                    )}
                    {activeSpell.concentration && (
                      <span className="ud-homm-class-chip px-2 py-0.5 text-[11px]">
                        Концентрация
                      </span>
                    )}
                    {activeSpell.ritual && (
                      <span className="ud-homm-class-chip px-2 py-0.5 text-[11px]">
                        Ритуал
                      </span>
                    )}
                    {activeSpell.source && (
                      <span className="ud-homm-class-chip px-2 py-0.5 text-[11px] text-[#e6c98a]">
                        Источник: {SOURCE_LABELS[activeSpell.source] || activeSpell.source}
                      </span>
                    )}
                  </div>
                )}

                <p className="ud-homm-sheet-desc text-sm text-[#e5dccd] leading-relaxed whitespace-pre-line">
                  {activeSpell.description}
                </p>

                {activeSpell.higherLevels && (
                  <div className="ud-homm-meta-box p-3 space-y-1">
                    <div className="ud-homm-meta-label text-[10px] uppercase tracking-wider font-semibold">
                      На более высоких кругах
                    </div>
                    <p className="text-xs text-[#e5dccd] leading-relaxed">
                      {activeSpell.higherLevels}
                    </p>
                  </div>
                )}
              </div>

              {/* Sheet Footer Actions */}
              <div className="ud-homm-sheet-footer px-6 py-3.5 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
                {activeSpellKnown ? (
                  <>
                    <span className="ud-homm-added-badge px-3.5 py-2 text-xs font-bold flex items-center gap-1.5">
                      Добавлено ✓
                    </span>

                    <div className="flex items-center gap-2">
                      {onRemoveSpell && (
                        <button
                          type="button"
                          onClick={() => onRemoveSpell(activeSpell.id, activeSpell.name)}
                          className="ud-homm-btn-danger px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Убрать</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setActiveSpell(null)}
                        className="ud-homm-btn-secondary px-3.5 py-2 text-xs font-semibold transition-colors"
                      >
                        Закрыть
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveSpell(null)}
                      className="ud-homm-btn-secondary px-3.5 py-2 text-xs font-semibold transition-colors"
                    >
                      Закрыть
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddSpell?.(activeSpell)}
                      className="ud-homm-btn-primary px-4 py-2 text-xs font-bold transition-colors"
                    >
                      + Добавить в лист
                    </button>
                  </>
                )}
              </div>
            </article>
          </div>
        )}
      </div>
  );

  if (embedded) {
    return shellContent;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Гримуар заклинаний"
      onMouseDown={onClose}
    >
      {shellContent}
    </div>,
    document.body
  );
}

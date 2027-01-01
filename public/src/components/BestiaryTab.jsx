import { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { collection, doc, updateDoc, deleteDoc, addDoc } from 'firebase/firestore';
import {
  X, Skull, Edit3, Plus, Trash2, Upload, Search, Crown, Wand2,
  LayoutGrid, List, ArrowLeft, ArrowUp, Shield, Heart, Footprints, RotateCcw,
  Swords, Filter, Copy, User, Flame, Eye, Mountain, Users, PawPrint,
  Cog, Sun, Sparkles, Sprout, Droplets, Wind, ChevronDown,
  EyeOff, Minus, MapPin, BookOpen, Gem, Zap, Info, Castle
} from 'lucide-react';
import { db, appId } from '../firebase.js';
import { ABILITIES } from '../constants/dnd.js';
import {
  getModifier, formatMod, createUniqueId, getNowTimestamp
} from '../utils/dndHelpers.js';
import { uploadMediaImage } from '../utils/mediaStorage.js';
import DiceFormulaText from './DiceFormulaText.jsx';
import { MonsterLegendaryActionsEditor, MonsterSpellsEditor } from './BestiaryExtrasEditor.jsx';
import { FantasySelect, FantasyNumberInput, FantasyCheckbox } from './FantasyControls.jsx';
import BossEntranceConfigEditor from './BossEntranceConfigEditor.jsx';
import {
  DEFAULT_BOSS_ENTRANCE_CONFIG,
  getLegendaryPresetForMonster,
  normalizeBossEntranceConfig
} from '../utils/bossEntrance.js';
import { useI18n } from '../i18n/useI18n.js';
import ClassArtworkBackdrop from './ClassArtworkBackdrop.jsx';
import {
  getBestiaryArtwork,
  getBestiaryCardImage,
  getBestiaryDetailImage
} from '../constants/bestiaryArt.js';
import { lockBodyScroll } from '../utils/scrollLock.js';

const EMPTY_SPELLCASTING = {
  enabled: false,
  ability: 'int',
  saveDc: 13,
  attackBonus: '+5',
  slots: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 },
  note: ''
};

const SPELL_ABILITY_LABELS = {
  int: 'Интеллект',
  wis: 'Мудрость',
  cha: 'Харизма'
};

const CREATURE_SIZE_OPTIONS = [
  { value: 'Крошечный', label: 'Крошечный', hint: '1×1' },
  { value: 'Маленький', label: 'Маленький', hint: '1×1' },
  { value: 'Средний', label: 'Средний', hint: '1×1' },
  { value: 'Большой', label: 'Большой', hint: '2×2' },
  { value: 'Огромный', label: 'Огромный', hint: '3×3' },
  { value: 'Громадный', label: 'Громадный', hint: '3×3' }
];

const CR_FILTER_OPTIONS = [
  { value: 'all', label: 'Любой ПО' },
  { value: '0-0.5', label: 'ПО 0 – 1/2', hint: 'лёгк.' },
  { value: '1-4', label: 'ПО 1 – 4', hint: 'низк.' },
  { value: '5-10', label: 'ПО 5 – 10', hint: 'средн.' },
  { value: '11-16', label: 'ПО 11 – 16', hint: 'выс.' },
  { value: '17+', label: 'ПО 17+', hint: 'эпик' }
];

const SORT_OPTIONS = [
  { value: 'name', label: 'По имени (А–Я)' },
  { value: 'cr_asc', label: 'ПО ↑ (легче)' },
  { value: 'cr_desc', label: 'ПО ↓ (опаснее)' },
  { value: 'hp_desc', label: 'Хиты ↓' },
  { value: 'ac_desc', label: 'КД ↓' }
];

const COMMON_CREATURE_TYPES = [
  'Аберрация',
  'Великан',
  'Гуманоид',
  'Дракон',
  'Зверь',
  'Исчадие',
  'Конструкт',
  'Монстр',
  'Небожитель',
  'Нежить',
  'Растение',
  'Слизь',
  'Фея',
  'Элементаль'
];

function parseCrValue(crRaw) {
  const s = String(crRaw ?? '0').trim().replace(',', '.');
  if (!s) return 0;
  if (s.includes('/')) {
    const [num, den] = s.split('/').map((n) => parseFloat(n));
    if (!Number.isNaN(num) && !Number.isNaN(den) && den > 0) return num / den;
  }
  const n = parseFloat(s);
  return Number.isNaN(n) ? 0 : n;
}

function getCrTier(crRaw) {
  const v = parseCrValue(crRaw);
  if (v >= 17) return 'epic';
  if (v >= 11) return 'high';
  if (v >= 5) return 'mid';
  if (v >= 1) return 'low';
  return 'trivial';
}

const VIEW_STORAGE_KEY = 'ud_bestiary_view_mode';

function getInitialViewMode() {
  try {
    const saved = localStorage.getItem(VIEW_STORAGE_KEY);
    return saved === 'list' ? 'list' : 'gallery';
  } catch {
    return 'gallery';
  }
}

const PAGE_SIZE = 24;

const CREATURE_TYPE_VISUALS = {
  'Аберрация': { icon: Eye, color: 'text-purple-300/75', glow: 'radial-gradient(circle at 50% 42%, rgba(168,85,247,0.22), transparent 68%)' },
  'Великан': { icon: Mountain, color: 'text-stone-300/75', glow: 'radial-gradient(circle at 50% 42%, rgba(168,162,158,0.2), transparent 68%)' },
  'Гуманоид': { icon: Users, color: 'text-amber-300/75', glow: 'radial-gradient(circle at 50% 42%, rgba(245,158,11,0.18), transparent 68%)' },
  'Дракон': { icon: Flame, color: 'text-orange-300/80', glow: 'radial-gradient(circle at 50% 42%, rgba(249,115,22,0.24), transparent 68%)' },
  'Зверь': { icon: PawPrint, color: 'text-lime-300/75', glow: 'radial-gradient(circle at 50% 42%, rgba(132,204,22,0.18), transparent 68%)' },
  'Исчадие': { icon: Flame, color: 'text-rose-400/80', glow: 'radial-gradient(circle at 50% 42%, rgba(244,63,94,0.24), transparent 68%)' },
  'Конструкт': { icon: Cog, color: 'text-sky-300/75', glow: 'radial-gradient(circle at 50% 42%, rgba(56,189,248,0.18), transparent 68%)' },
  'Монстр': { icon: Swords, color: 'text-amber-200/75', glow: 'radial-gradient(circle at 50% 42%, rgba(217,119,6,0.2), transparent 68%)' },
  'Небожитель': { icon: Sun, color: 'text-yellow-200/85', glow: 'radial-gradient(circle at 50% 42%, rgba(253,224,71,0.22), transparent 68%)' },
  'Нежить': { icon: Skull, color: 'text-emerald-300/70', glow: 'radial-gradient(circle at 50% 42%, rgba(16,185,129,0.2), transparent 68%)' },
  'Растение': { icon: Sprout, color: 'text-green-300/75', glow: 'radial-gradient(circle at 50% 42%, rgba(34,197,94,0.2), transparent 68%)' },
  'Слизь': { icon: Droplets, color: 'text-teal-300/80', glow: 'radial-gradient(circle at 50% 42%, rgba(45,212,191,0.22), transparent 68%)' },
  'Фея': { icon: Sparkles, color: 'text-fuchsia-300/80', glow: 'radial-gradient(circle at 50% 42%, rgba(217,70,239,0.22), transparent 68%)' },
  'Элементаль': { icon: Wind, color: 'text-cyan-300/80', glow: 'radial-gradient(circle at 50% 42%, rgba(6,182,212,0.22), transparent 68%)' }
};

function getCreatureTypeVisual(typeName) {
  return CREATURE_TYPE_VISUALS[typeName] || {
    icon: Skull,
    color: 'text-rose-400/50',
    glow: 'radial-gradient(circle at 50% 42%, rgba(244,63,94,0.16), transparent 68%)'
  };
}

export default function BestiaryTab({
  user,
  effectiveUid,
  bestiaryEntries = [],
  isLoadingBase = false,
  battlePickMode = false,
  onPickForBattle = null,
  onCancelBattlePick = null,
  onRoll,
  showToast
}) {
  const ownerUid = effectiveUid || user?.uid || '';
  const [pickQuantity, setPickQuantity] = useState(1);
  const [pickHidden, setPickHidden] = useState(true);
  const [pickPopover, setPickPopover] = useState(null);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onScroll = () => setShowScrollTop(window.scrollY > 420);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleScrollToTop = () => {
    if (typeof window === 'undefined') return;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (!pickPopover) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setPickPopover(null);
    };
    const onClose = () => setPickPopover(null);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onClose);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onClose);
    };
  }, [pickPopover]);

  const openPickPopover = (monster, triggerEl) => {
    if (!monster || !onPickForBattle || !triggerEl) return;
    const r = triggerEl.getBoundingClientRect();
    setPickQuantity(1);
    setPickHidden(true);
    setPickPopover({
      monster,
      rect: { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width }
    });
  };

  const confirmBattlePick = () => {
    if (!pickPopover?.monster || !onPickForBattle) return;
    const chosen = pickPopover.monster;
    const quantity = Math.max(1, Math.min(12, Number(pickQuantity) || 1));
    const hiddenForPlayers = pickHidden;
    setPickPopover(null);
    onPickForBattle(chosen, { quantity, hiddenForPlayers });
  };

  const renderBattlePickPopover = () => {
    if (!battlePickMode || !pickPopover || typeof document === 'undefined') return null;
    const { monster, rect } = pickPopover;
    const popWidth = 244;
    const popHeight = 166;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const centerX = rect.left + rect.width / 2;
    const left = Math.max(12, Math.min(vw - popWidth - 12, centerX - popWidth / 2));
    const roomAbove = rect.top - 12;
    const top =
      roomAbove >= popHeight
        ? rect.top - popHeight - 8
        : Math.min(vh - popHeight - 12, rect.bottom + 8);

    return createPortal(
      <div
        className="fixed inset-0 z-[9999]"
        onMouseDown={() => setPickPopover(null)}
        onTouchStart={() => setPickPopover(null)}
      >
        <div
          role="dialog"
          aria-label={`Добавить ${monster.name} на стол`}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          style={{ position: 'fixed', top, left, width: popWidth }}
          className="ud-ornate ud-bestiary-pick-popover rounded-xl p-3 space-y-2.5 font-serif text-slate-100 shadow-2xl"
        >
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800/80">
            <span className="text-xs font-bold text-amber-200 truncate">{monster.name}</span>
            <button
              type="button"
              onClick={() => setPickPopover(null)}
              className="p-0.5 rounded text-slate-400 hover:text-amber-200 cursor-pointer shrink-0"
              aria-label="Закрыть"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Количество */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-slate-300">Количество</span>
            <div className="ud-bestiary-pick-stepper inline-flex items-center rounded-lg overflow-hidden">
              <button
                type="button"
                onClick={() => setPickQuantity((q) => Math.max(1, q - 1))}
                disabled={pickQuantity <= 1}
                className="w-7 h-7 flex items-center justify-center text-slate-300 hover:text-amber-200 disabled:opacity-35 transition-colors cursor-pointer"
                aria-label="Уменьшить количество"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-7 text-center font-mono text-xs font-bold text-amber-200 tabular-nums select-none">
                {pickQuantity}
              </span>
              <button
                type="button"
                onClick={() => setPickQuantity((q) => Math.min(12, q + 1))}
                disabled={pickQuantity >= 12}
                className="w-7 h-7 flex items-center justify-center text-slate-300 hover:text-amber-200 disabled:opacity-35 transition-colors cursor-pointer"
                aria-label="Увеличить количество"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Скрыто / Видно */}
          <button
            type="button"
            data-hidden={pickHidden ? 'true' : 'false'}
            onClick={() => setPickHidden((prev) => !prev)}
            className="ud-bestiary-pick-hidden-toggle w-full px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
          >
            {pickHidden ? (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                <span>Скрыто от игроков</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" />
                <span>Видно всем</span>
              </>
            )}
          </button>

          {/* Подтверждение — сразу возвращает на стол */}
          <button
            type="button"
            onClick={confirmBattlePick}
            className="ud-bestiary-pick-btn w-full py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
          >
            {pickHidden ? <EyeOff className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />}
            <span>На стол{pickQuantity > 1 ? ` ×${pickQuantity}` : ''}</span>
          </button>
        </div>
      </div>,
      document.body
    );
  };

  const renderBattlePickBanner = () => {
    if (!battlePickMode) return null;
    return (
      <div className="ud-ornate ud-bestiary-pick-banner rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              setPickPopover(null);
              onCancelBattlePick?.();
            }}
            className="ud-bestiary-back-btn px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Вернуться на стол</span>
          </button>
          <div className="min-w-0">
            <div className="text-sm font-bold text-amber-200 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="truncate">Выбор существа на боевой стол</span>
            </div>
            <p className="text-[11px] text-slate-400">
              Найдите нужное существо и нажмите «На карту» — там можно задать количество и видимость.
            </p>
          </div>
        </div>
      </div>
    );
  };

  const { t } = useI18n();
  const [viewMode, setViewMode] = useState(getInitialViewMode);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [crFilter, setCrFilter] = useState('all');
  const [sizeFilter, setSizeFilter] = useState('all');
  const [onlyLegendary, setOnlyLegendary] = useState(false);
  const [onlyCasters, setOnlyCasters] = useState(false);
  const [sourceFilter, setSourceFilter] = useState('all');
  const [sortBy, setSortBy] = useState('name');
  const [pageState, setPageState] = useState({ key: '', count: PAGE_SIZE });

  const [selectedMonsterId, setSelectedMonsterId] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [newAction, setNewAction] = useState({
    name: '',
    bonus: '+4',
    damage: '1d6+2',
    desc: ''
  });

  const [form, setForm] = useState({
    name: '',
    creatureType: 'Гуманоид',
    size: 'Средний',
    cr: '1/4',
    ac: 12,
    hp: 11,
    hpFormula: '',
    speed: '30 фт.',
    avatar: '',
    stats: { str: 10, dex: 12, con: 10, int: 10, wis: 10, cha: 10 },
    skills: '',
    resistances: '',
    senses: '',
    languages: 'Общий',
    traits: '',
    actions: [{ id: 'act_1', name: 'Атака оружием', bonus: '+4', damage: '1d6+2', desc: '' }],
    legendaryActionsMax: 0,
    legendaryActionsNote: '',
    legendaryActions: [],
    bossEntrance: false,
    bossEntranceConfig: { ...DEFAULT_BOSS_ENTRANCE_CONFIG },
    spellcasting: { ...EMPTY_SPELLCASTING },
    spells: []
  });

  const handleChangeViewMode = (mode) => {
    setViewMode(mode);
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, mode);
    } catch {
      // ignore storage errors
    }
  };

  // Dynamic creature type options from existing monsters + standard D&D types
  const typeFilterOptions = useMemo(() => {
    const existingSet = new Set();
    for (const m of bestiaryEntries) {
      const t = (m.creatureType || m.type || '').trim();
      if (t) existingSet.add(t);
    }
    const ordered = Array.from(existingSet).sort((a, b) => a.localeCompare(b, 'ru'));
    return [
      { value: 'all', label: 'Все типы' },
      ...ordered.map((t) => ({ value: t, label: t }))
    ];
  }, [bestiaryEntries]);

  const sizeFilterOptions = useMemo(
    () => [
      { value: 'all', label: 'Любой размер' },
      ...CREATURE_SIZE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))
    ],
    []
  );

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
      typeFilter !== 'all' ||
      crFilter !== 'all' ||
      sizeFilter !== 'all' ||
      onlyLegendary ||
      onlyCasters ||
      sourceFilter !== 'all' ||
      sortBy !== 'name'
  );

  const resetFilters = () => {
    setSearchQuery('');
    setTypeFilter('all');
    setCrFilter('all');
    setSizeFilter('all');
    setOnlyLegendary(false);
    setOnlyCasters(false);
    setSourceFilter('all');
    setSortBy('name');
  };

  const personalCount = useMemo(
    () => bestiaryEntries.filter((m) => !m.isBase).length,
    [bestiaryEntries]
  );

  const baseCount = useMemo(
    () => bestiaryEntries.filter((m) => m.isBase).length,
    [bestiaryEntries]
  );

  // Pre-indexed search metadata for instant filtering across 300-600+ creatures
  const indexedMonsters = useMemo(
    () =>
      bestiaryEntries.map((m) => {
        const typeStr = (m.creatureType || m.type || '').trim();
        const hay = [
          m.name,
          typeStr,
          m.size,
          m.source,
          String(m.cr || ''),
          m.traits,
          m.skills,
          m.resistances,
          ...(Array.isArray(m.actions) ? m.actions.map((a) => `${a.name} ${a.desc || ''}`) : []),
          ...(Array.isArray(m.spells) ? m.spells.map((s) => s.name) : [])
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return {
          raw: m,
          typeLow: typeStr.toLowerCase(),
          sizeVal: m.size || 'Средний',
          crVal: parseCrValue(m.cr),
          hasLeg: Number(m.legendaryActionsMax) > 0,
          hasSpells: Array.isArray(m.spells) && m.spells.length > 0,
          hpNum: Number(m.hp) || 0,
          acNum: Number(m.ac) || 0,
          hay
        };
      }),
    [bestiaryEntries]
  );

  const filterKey = useMemo(
    () =>
      JSON.stringify([
        searchQuery,
        typeFilter,
        crFilter,
        sizeFilter,
        onlyLegendary,
        onlyCasters,
        sourceFilter,
        sortBy
      ]),
    [searchQuery, typeFilter, crFilter, sizeFilter, onlyLegendary, onlyCasters, sourceFilter, sortBy]
  );

  const visibleCount = pageState.key === filterKey ? pageState.count : PAGE_SIZE;

  const filteredMonsters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const typeLowFilter = typeFilter.toLowerCase();
    const list = indexedMonsters.filter((entry) => {
      const m = entry.raw;
      if (sourceFilter === 'base' && !m.isBase) return false;
      if (sourceFilter === 'custom' && m.isBase) return false;
      if (typeFilter !== 'all' && entry.typeLow !== typeLowFilter) return false;
      if (sizeFilter !== 'all' && entry.sizeVal !== sizeFilter) return false;
      if (onlyLegendary && !entry.hasLeg) return false;
      if (onlyCasters && !entry.hasSpells) return false;
      if (crFilter !== 'all') {
        const crVal = entry.crVal;
        if (crFilter === '0-0.5' && crVal > 0.5) return false;
        if (crFilter === '1-4' && (crVal < 1 || crVal > 4)) return false;
        if (crFilter === '5-10' && (crVal < 5 || crVal > 10)) return false;
        if (crFilter === '11-16' && (crVal < 11 || crVal > 16)) return false;
        if (crFilter === '17+' && crVal < 17) return false;
      }
      if (q && !entry.hay.includes(q)) return false;
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'cr_asc') {
        return a.crVal - b.crVal || (a.raw.name || '').localeCompare(b.raw.name || '', 'ru');
      }
      if (sortBy === 'cr_desc') {
        return b.crVal - a.crVal || (a.raw.name || '').localeCompare(b.raw.name || '', 'ru');
      }
      if (sortBy === 'hp_desc') {
        return b.hpNum - a.hpNum || (a.raw.name || '').localeCompare(b.raw.name || '', 'ru');
      }
      if (sortBy === 'ac_desc') {
        return b.acNum - a.acNum || (a.raw.name || '').localeCompare(b.raw.name || '', 'ru');
      }
      return (a.raw.name || '').localeCompare(b.raw.name || '', 'ru');
    });

    return list.map((e) => e.raw);
  }, [indexedMonsters, searchQuery, typeFilter, crFilter, sizeFilter, onlyLegendary, onlyCasters, sourceFilter, sortBy]);

  const visibleMonsters = useMemo(
    () => filteredMonsters.slice(0, visibleCount),
    [filteredMonsters, visibleCount]
  );
  const remainingCount = Math.max(0, filteredMonsters.length - visibleMonsters.length);

  const selectedMonster = selectedMonsterId
    ? bestiaryEntries.find((m) => m.id === selectedMonsterId) || null
    : null;

  const isMonsterDetailOpen = Boolean(selectedMonster && !isEditing);

  useEffect(() => {
    if (!isMonsterDetailOpen) return undefined;
    return lockBodyScroll();
  }, [isMonsterDetailOpen]);

  useEffect(() => {
    if (!isMonsterDetailOpen || typeof window === 'undefined') return undefined;

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (pickPopover) {
          setPickPopover(null);
        } else {
          setSelectedMonsterId('');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isMonsterDetailOpen, pickPopover]);

  const openCreateForm = () => {
    setEditingId(null);
    setNewAction({ name: '', bonus: '+4', damage: '1d6+2', desc: '' });
    setForm({
      name: '',
      creatureType: 'Гуманоид',
      size: 'Средний',
      cr: '1/4',
      ac: 12,
      hp: 11,
      hpFormula: '',
      speed: '30 фт.',
      avatar: '',
      stats: { str: 10, dex: 12, con: 10, int: 10, wis: 10, cha: 10 },
      skills: '',
      resistances: '',
      senses: '',
      languages: 'Общий',
      traits: '',
      actions: [{ id: 'act_1', name: 'Атака оружием', bonus: '+4', damage: '1d6+2', desc: '' }],
      legendaryActionsMax: 0,
      legendaryActionsNote: '',
      legendaryActions: [],
      bossEntrance: false,
      bossEntranceConfig: { ...DEFAULT_BOSS_ENTRANCE_CONFIG },
      spellcasting: { ...EMPTY_SPELLCASTING, slots: { ...EMPTY_SPELLCASTING.slots } },
      spells: []
    });
    setIsEditing(true);
  };

  const openEditForm = (m, asClone = false) => {
    setEditingId(asClone || m.isBase ? null : m.id);
    setNewAction({ name: '', bonus: '+4', damage: '1d6+2', desc: '' });
    setForm({
      name: asClone ? `${m.name || 'Существо'} (копия)` : m.name || '',
      creatureType: m.creatureType || m.type || 'Гуманоид',
      size: m.size || 'Средний',
      cr: m.cr || '1',
      ac: m.ac ?? 12,
      hp: m.hp ?? 15,
      hpFormula: m.hpFormula || '',
      speed: m.speed || '30 фт.',
      avatar: m.avatar || '',
      stats: m.stats || { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      skills: m.skills || '',
      resistances: m.resistances || '',
      senses: m.senses || '',
      languages: m.languages || '',
      traits: m.traits || '',
      actions: Array.isArray(m.actions) ? m.actions.map((a) => ({ ...a })) : [],
      legendaryActionsMax: Number(m.legendaryActionsMax) || 0,
      legendaryActionsNote: m.legendaryActionsNote || '',
      legendaryActions: Array.isArray(m.legendaryActions) ? m.legendaryActions.map((a) => ({ ...a })) : [],
      bossEntrance:
        typeof m.bossEntrance === 'boolean'
          ? m.bossEntrance
          : Number(m.legendaryActionsMax) > 0,
      bossEntranceConfig: normalizeBossEntranceConfig(
        m.bossEntranceConfig,
        getLegendaryPresetForMonster(m.id, m.name) || DEFAULT_BOSS_ENTRANCE_CONFIG
      ),
      spellcasting: {
        ...EMPTY_SPELLCASTING,
        ...(m.spellcasting || {}),
        slots: { ...EMPTY_SPELLCASTING.slots, ...(m.spellcasting?.slots || {}) }
      },
      spells: Array.isArray(m.spells) ? m.spells.map((s) => ({ ...s })) : []
    });
    setIsEditing(true);
  };

  const handleAddActionToForm = () => {
    if (!newAction.name.trim()) return;
    const created = {
      id: createUniqueId('act'),
      name: newAction.name.trim(),
      bonus: newAction.bonus.trim() || '+0',
      damage: newAction.damage.trim() || '1d6',
      desc: newAction.desc.trim()
    };
    setForm((prev) => ({
      ...prev,
      actions: [...(prev.actions || []), created]
    }));
    setNewAction({ name: '', bonus: '+4', damage: '1d6+2', desc: '' });
  };

  const handleMonsterAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { url, storedIn } = await uploadMediaImage(file, {
        folder: 'bestiary',
        ownerId: ownerUid,
        maxDim: 480,
        quality: 0.82,
        maxMb: 5
      });
      setForm((prev) => ({ ...prev, avatar: url }));
      showToast(
        storedIn === 'storage'
          ? 'Портрет существа загружен в облачное хранилище!'
          : 'Портрет существа сжат и загружен!'
      );
    } catch (err) {
      showToast(err?.message || 'Не удалось обработать изображение.');
    }
    e.target.value = '';
  };

  const handleSaveMonster = async (e) => {
    e.preventDefault();
    if (!ownerUid || !form.name.trim()) return;
    const colRef = collection(db, 'artifacts', appId, 'users', ownerUid, 'bestiary');
    const payload = {
      ...form,
      isBase: false,
      ac: Number(form.ac) || 10,
      hp: Number(form.hp) || 1,
      ownerUid
    };
    if (editingId) {
      await updateDoc(doc(colRef, editingId), { ...payload, updatedAt: getNowTimestamp() });
      setSelectedMonsterId(editingId);
      showToast('Карточка существа обновлена');
    } else {
      const created = await addDoc(colRef, { ...payload, createdAt: getNowTimestamp() });
      setSelectedMonsterId(created.id);
      showToast('Существо добавлено в ваш личный бестиарий!');
    }
    setIsEditing(false);
    setEditingId(null);
  };

  const handleDeleteMonster = async (id) => {
    if (!ownerUid) return;
    await deleteDoc(doc(db, 'artifacts', appId, 'users', ownerUid, 'bestiary', id));
    if (selectedMonsterId === id) setSelectedMonsterId('');
    showToast('Существо удалено из бестиария');
  };

  // ======================== EDIT / CREATE VIEW ========================
  if (isEditing) {
    return (
      <div className="ud-bestiary-scope max-w-4xl mx-auto space-y-4">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            className="ud-bestiary-back-btn px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>К бестиарию</span>
          </button>
        </div>

        <form
          onSubmit={handleSaveMonster}
          className="ud-ornate bg-slate-900 border border-amber-500/40 rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-lg font-bold text-amber-400 flex items-center gap-2">
              <Skull className="w-5 h-5 text-rose-400" />
              {editingId ? 'Редактировать существо' : 'Новое существо в личном Бестиарии'}
            </h3>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="text-slate-400 hover:text-white cursor-pointer"
              aria-label="Закрыть форму"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 items-start">
            <div className="relative group shrink-0">
              <div className="w-28 h-28 rounded-2xl bg-slate-950 border-2 border-rose-500/50 overflow-hidden flex items-center justify-center">
                {form.avatar ? (
                  <img src={form.avatar} alt="" className="w-full h-full object-cover" />
                ) : (
                  <Skull className="w-10 h-10 text-rose-500/40" />
                )}
              </div>
              <label className="absolute inset-0 bg-black/65 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl flex flex-col items-center justify-center cursor-pointer text-xs font-bold text-amber-300">
                <Upload className="w-4 h-4 mb-1" />
                <span>Загрузить</span>
                <input type="file" accept="image/*" onChange={handleMonsterAvatarUpload} className="hidden" />
              </label>
            </div>

            <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
              <div className="sm:col-span-2">
                <label className="text-[11px] text-slate-400 block mb-1">
                  Название существа
                </label>
                <input
                  type="text"
                  required
                  placeholder="Напр. Совомедведь или Древний Красный Дракон"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="ud-bestiary-input w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm font-bold text-amber-300 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  Опасность (ПО / CR)
                </label>
                <input
                  type="text"
                  placeholder="1/4, 2, 10..."
                  value={form.cr}
                  onChange={(e) => setForm({ ...form, cr: e.target.value })}
                  className="ud-bestiary-input w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm font-mono focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  Размер (влияет на токен)
                </label>
                <FantasySelect
                  accent="gold"
                  value={form.size}
                  options={CREATURE_SIZE_OPTIONS}
                  onChange={(val) => setForm({ ...form, size: val })}
                  triggerClassName="py-2 rounded-xl"
                  title="Размер существа (влияет на размер токена)"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  Тип существа
                </label>
                <input
                  type="text"
                  list="ud-creature-type-suggestions"
                  placeholder="Зверь, Нежить, Дракон..."
                  value={form.creatureType}
                  onChange={(e) => setForm({ ...form, creatureType: e.target.value })}
                  className="ud-bestiary-input w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-amber-500"
                />
                <datalist id="ud-creature-type-suggestions">
                  {COMMON_CREATURE_TYPES.map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  URL картинки (необяз.)
                </label>
                <input
                  type="text"
                  placeholder="https://..."
                  value={form.avatar?.startsWith('data:') ? '' : form.avatar}
                  onChange={(e) => setForm({ ...form, avatar: e.target.value })}
                  className="ud-bestiary-input w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">
                Класс Доспеха (КД)
              </label>
              <FantasyNumberInput
                accent="gold"
                stepper
                min={1}
                max={40}
                value={form.ac}
                onChange={(val) => setForm({ ...form, ac: val })}
                className="w-full"
                inputClassName="text-sky-300"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">
                Хиты (HP)
              </label>
              <FantasyNumberInput
                accent="gold"
                stepper
                min={1}
                max={9999}
                value={form.hp}
                onChange={(val) => setForm({ ...form, hp: val })}
                className="w-full"
                inputClassName="text-rose-300"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">
                Кости хитов
              </label>
              <input
                type="text"
                placeholder="7d10+21"
                value={form.hpFormula}
                onChange={(e) => setForm({ ...form, hpFormula: e.target.value })}
                className="ud-bestiary-input w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">
                Скорость
              </label>
              <input
                type="text"
                placeholder="40 фт., полет 60 фт."
                value={form.speed}
                onChange={(e) => setForm({ ...form, speed: e.target.value })}
                className="ud-bestiary-input w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {ABILITIES.map((ab) => {
              const val = form.stats?.[ab.key] ?? 10;
              return (
                <div
                  key={ab.key}
                  className="bg-slate-950 border border-slate-800 rounded-xl p-2 text-center"
                >
                  <span className="text-[10px] font-bold text-slate-400 block">
                    {ab.short}
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={val}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/\D/g, '');
                      setForm({
                        ...form,
                        stats: {
                          ...form.stats,
                          [ab.key]: raw === '' ? '' : Math.max(1, Math.min(30, parseInt(raw, 10)))
                        }
                      });
                    }}
                    onBlur={() => {
                      if (form.stats?.[ab.key] === '') {
                        setForm({ ...form, stats: { ...form.stats, [ab.key]: 10 } });
                      }
                    }}
                    className="w-full mt-1 py-1 rounded bg-slate-900 border border-slate-700 text-center font-mono text-sm font-bold text-amber-300 focus:outline-none focus:border-amber-500"
                  />
                  <span className="text-[10px] font-mono text-slate-500 mt-0.5 block">
                    ({formatMod(getModifier(val))})
                  </span>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">
                Спасброски и Навыки
              </label>
              <input
                type="text"
                placeholder="Лов +5, Скрытность +6, Внимательность +4"
                value={form.skills}
                onChange={(e) => setForm({ ...form, skills: e.target.value })}
                className="ud-bestiary-input w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">
                Сопротивления и Иммунитеты
              </label>
              <input
                type="text"
                placeholder="Устойчивость к огню; иммунитет к яду"
                value={form.resistances}
                onChange={(e) => setForm({ ...form, resistances: e.target.value })}
                className="ud-bestiary-input w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Чувства</label>
              <input
                type="text"
                placeholder="Тёмное зрение 60 фт."
                value={form.senses}
                onChange={(e) => setForm({ ...form, senses: e.target.value })}
                className="ud-bestiary-input w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Языки</label>
              <input
                type="text"
                placeholder="Общий, Драконий"
                value={form.languages}
                onChange={(e) => setForm({ ...form, languages: e.target.value })}
                className="ud-bestiary-input w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] text-slate-400 block mb-1">
              Особые умения и пассивные черты
            </label>
            <textarea
              rows={3}
              placeholder="Опишите пассивные способности, регенерацию, сопротивление магии..."
              value={form.traits}
              onChange={(e) => setForm({ ...form, traits: e.target.value })}
              className="ud-bestiary-input w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="space-y-2.5 bg-slate-950/70 border border-slate-800 rounded-xl p-3.5">
            <span className="text-xs font-bold text-rose-400 block">
              Действия и Атаки существа
            </span>

            {(form.actions || []).map((act) => (
              <div
                key={act.id}
                className="ud-bestiary-item flex items-center justify-between gap-2 bg-slate-900/5 border border-amber-200/35 rounded-lg px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-bold text-slate-200">{act.name}</span>{' '}
                  <span className="font-mono text-amber-400">({act.bonus})</span> —{' '}
                  <span className="font-mono text-rose-300">{act.damage}</span>
                  {act.desc && (
                    <p className="text-[11px] text-slate-400 mt-0.5">{act.desc}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setForm({ ...form, actions: form.actions.filter((a) => a.id !== act.id) })
                  }
                  className="text-slate-500 hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1">
              <input
                type="text"
                placeholder="Название (Укус, Когти)"
                value={newAction.name}
                onChange={(e) => setNewAction({ ...newAction, name: e.target.value })}
                className="ud-bestiary-input px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs"
              />
              <input
                type="text"
                placeholder="Попадание (+5)"
                value={newAction.bonus}
                onChange={(e) => setNewAction({ ...newAction, bonus: e.target.value })}
                className="ud-bestiary-input px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-center"
              />
              <input
                type="text"
                placeholder="Урон (2d6+3)"
                value={newAction.damage}
                onChange={(e) => setNewAction({ ...newAction, damage: e.target.value })}
                className="ud-bestiary-input px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-center"
              />
              <button
                type="button"
                onClick={handleAddActionToForm}
                className="ud-bestiary-add-btn px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs cursor-pointer"
              >
                + Действие
              </button>
            </div>
            <input
              type="text"
              placeholder="Описание эффекта атаки (например: цель должна пройти спасбросок Силы Сл 13...)"
              value={newAction.desc}
              onChange={(e) => setNewAction({ ...newAction, desc: e.target.value })}
              className="ud-bestiary-input w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs"
            />
          </div>

          <MonsterLegendaryActionsEditor
            maxCount={form.legendaryActionsMax}
            note={form.legendaryActionsNote}
            actions={form.legendaryActions}
            onChangeMaxCount={(val) => setForm((p) => ({ ...p, legendaryActionsMax: val }))}
            onChangeNote={(val) => setForm((p) => ({ ...p, legendaryActionsNote: val }))}
            onChangeActions={(next) => setForm((p) => ({ ...p, legendaryActions: next }))}
          />

          <div className="ud-bestiary-leg bg-slate-950/70 border border-amber-500/30 rounded-xl p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-xs font-bold text-amber-300">
                    Эпичное появление (анимация Босса)
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Медленная кинематографичная анимация при раскрытии токена на боевом столе.
                </p>
              </div>
              <FantasyCheckbox
                accent="gold"
                checked={Boolean(form.bossEntrance)}
                onChange={(checked) => setForm((p) => ({ ...p, bossEntrance: checked }))}
                label="Включить"
              />
            </div>
            {form.bossEntrance && (
              <BossEntranceConfigEditor
                value={form.bossEntranceConfig}
                onChange={(nextCfg) => setForm((p) => ({ ...p, bossEntranceConfig: nextCfg }))}
                previewName={form.name || 'Босс'}
              />
            )}
          </div>

          <MonsterSpellsEditor
            spellcasting={form.spellcasting}
            spells={form.spells}
            onChangeSpellcasting={(next) => setForm((p) => ({ ...p, spellcasting: next }))}
            onChangeSpells={(next) => setForm((p) => ({ ...p, spells: next }))}
          />

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-800/80">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400 text-amber-300 font-bold text-xs transition-colors cursor-pointer"
            >
              Сохранить существо
            </button>
          </div>
        </form>
      </div>
    );
  }

  // ======================== FULLSCREEN DETAIL STATBLOCK VIEW ========================
  // Rendered as a portal alongside the gallery/list so the underlying Bestiary
  // DOM (and its exact scroll position) stays intact when the modal closes.
  let monsterDetailOverlay = null;
  if (selectedMonster && typeof document !== 'undefined') {
    const crTier = getCrTier(selectedMonster.cr);
    const detailImg = getBestiaryDetailImage(selectedMonster);
    const detailArt = getBestiaryArtwork(selectedMonster.id);
    const monsterArtwork = detailImg
      ? {
          url: detailImg,
          objectPosition: detailArt?.objectPosition || '50% 20%',
          opacity: detailArt?.opacity ?? 1
        }
      : null;

    monsterDetailOverlay = createPortal(
      <div
        className="ud-comp-fullscreen ud-bestiary-scope fixed inset-0 z-[9990] flex flex-col font-serif text-slate-100 overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label={selectedMonster.name}
      >
        {/* Right-edge D&D sourcebook-style misted monster portrait (~8% zoomed out) */}
        {monsterArtwork && (
          <ClassArtworkBackdrop
            artwork={monsterArtwork}
            containerClassName="w-[70vw] sm:w-[57vw] lg:w-[51.5vw] max-w-[790px] translate-x-[10%]"
          />
        )}

        <header
          className={`relative z-10 shrink-0 px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3 ${
            monsterArtwork ? 'bg-transparent border-b border-transparent' : 'ud-comp-fullscreen-bar'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSelectedMonsterId('')}
              className="ud-bestiary-back-btn w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="Назад к «Бестиарию»"
              title="Назад к «Бестиарию» (Esc)"
            >
              <ArrowLeft className="w-4.5 h-4.5" />
            </button>
            <div className="min-w-0">
              <div className="text-[11px] text-slate-400 truncate flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedMonsterId('')}
                  className="text-slate-400 hover:text-amber-300 underline-offset-2 hover:underline transition-colors cursor-pointer"
                  title="Вернуться в раздел «Бестиарий»"
                >
                  Бестиарий
                </button>
                <span aria-hidden="true">·</span>
                <span className="truncate">
                  {selectedMonster.size || 'Средний'} · {selectedMonster.creatureType || selectedMonster.type || 'Существо'}
                </span>
              </div>
              <h2 className="ud-comp-fullscreen-title text-base sm:text-xl font-extrabold text-amber-200 truncate">
                {selectedMonster.name}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {battlePickMode && onPickForBattle && (
              <button
                type="button"
                onClick={(e) => openPickPopover(selectedMonster, e.currentTarget)}
                className="ud-bestiary-pick-btn px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>На карту</span>
              </button>
            )}
            {selectedMonster.isBase ? (
              <button
                type="button"
                onClick={() => openEditForm(selectedMonster, true)}
                className="ud-bestiary-back-btn px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Скопировать в свой личный бестиарий для редактирования"
              >
                <Copy className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Копировать себе</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openEditForm(selectedMonster)}
                  className="ud-bestiary-back-btn px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Изменить</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteMonster(selectedMonster.id)}
                  className="px-3 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900/75 text-rose-300 border border-rose-500/35 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Удалить существо"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Удалить</span>
                </button>
              </>
            )}
          </div>
        </header>

        <main className="ud-homm-scroll relative z-10 flex-1 min-h-0 overflow-y-auto px-4 sm:px-8 py-6 sm:py-8">
          <div
            className={`max-w-6xl mx-auto space-y-8 ${
              monsterArtwork ? 'lg:pr-[34%] xl:pr-[30%]' : ''
            }`}
          >
            {renderBattlePickBanner()}

            {/* Hero Strip: CR + unboxed core metrics (fallback icon only if no artwork) */}
            <div className="flex flex-col md:flex-row gap-6 items-start md:items-center">
              {!monsterArtwork && (
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl bg-slate-950 border border-amber-500/35 overflow-hidden flex items-center justify-center shrink-0 shadow-xl">
                  <Skull className="w-12 h-12 text-rose-500/45" />
                </div>
              )}

              <div className="flex-1 min-w-0 space-y-4 w-full">
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className="ud-bestiary-cr-badge px-2.5 py-0.5 font-mono text-xs font-bold"
                    data-tier={crTier}
                  >
                    ПО {selectedMonster.cr || '1/4'}
                  </span>
                  <span className="text-sm italic text-slate-300">
                    {selectedMonster.size || 'Средний'} · {selectedMonster.creatureType || selectedMonster.type || 'Существо'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 py-4 border-y border-amber-500/25">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-slate-400">
                      Класс доспеха
                    </div>
                    <div className="mt-1 font-mono text-xl font-bold text-sky-300 tabular-nums flex items-center gap-1.5">
                      <Shield className="w-4 h-4" /> {selectedMonster.ac}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-slate-400">
                      Хиты
                    </div>
                    <div className="mt-1 font-mono text-xl font-bold text-rose-300 tabular-nums flex items-center gap-1.5 flex-wrap">
                      <Heart className="w-4 h-4" />
                      <span>{selectedMonster.hp}</span>
                      {selectedMonster.hpFormula && (
                        <span className="text-sm font-normal text-slate-300">
                          (
                          <DiceFormulaText
                            text={selectedMonster.hpFormula}
                            onRoll={onRoll}
                            rollLabel={`${selectedMonster.name}: Хиты`}
                          />
                          )
                        </span>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-slate-400">
                      Скорость
                    </div>
                    <div className="mt-1 text-base font-bold text-emerald-300 flex items-center gap-1.5">
                      <Footprints className="w-4 h-4 shrink-0" />
                      <span>{selectedMonster.speed}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Ability Scores Row */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 sm:gap-3">
              {ABILITIES.map((ab) => {
                const score = selectedMonster.stats?.[ab.key] ?? 10;
                const mod = getModifier(score);
                return (
                  <button
                    key={ab.key}
                    onClick={() =>
                      onRoll(`${selectedMonster.name} — ${ab.label}`, `1d20${formatMod(mod)}`)
                    }
                    className="ud-comp-subclass-card hover:border-amber-400/65 p-3 text-center transition-all cursor-pointer"
                    title={`${t('bestiary.rollCheckTip', 'Бросить проверку:')} ${ab.label}`}
                  >
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 block">
                      {ab.short}
                    </span>
                    <span className="text-xl font-extrabold text-amber-300 font-mono block my-0.5 tabular-nums">
                      {formatMod(mod)}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500 tabular-nums">{score}</span>
                  </button>
                );
              })}
            </div>

            {/* Secondary Details */}
            {(selectedMonster.skills ||
              selectedMonster.resistances ||
              selectedMonster.senses ||
              selectedMonster.languages) && (
              <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3 py-4 border-y border-amber-500/20 text-sm text-slate-200 leading-relaxed">
                {selectedMonster.skills && (
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-amber-300/90">
                      {t('bestiary.skillsSaves', 'Навыки и спасброски')}
                    </dt>
                    <dd className="text-slate-200 mt-0.5">{selectedMonster.skills}</dd>
                  </div>
                )}
                {selectedMonster.resistances && (
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-amber-300/90">
                      {t('bestiary.resistances', 'Сопротивления / Иммунитеты')}
                    </dt>
                    <dd className="text-slate-200 mt-0.5">{selectedMonster.resistances}</dd>
                  </div>
                )}
                {selectedMonster.senses && (
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-amber-300/90">
                      {t('bestiary.senses', 'Чувства')}
                    </dt>
                    <dd className="text-slate-200 mt-0.5">{selectedMonster.senses}</dd>
                  </div>
                )}
                {selectedMonster.languages && (
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-amber-300/90">
                      {t('bestiary.languages', 'Языки')}
                    </dt>
                    <dd className="text-slate-200 mt-0.5">{selectedMonster.languages}</dd>
                  </div>
                )}
              </dl>
            )}

            {/* Description & Lore Lead */}
            {(selectedMonster.description || selectedMonster.lore) && (
              <section className="space-y-4">
                {selectedMonster.description && (
                  <div className="space-y-1.5">
                    <h4 className="text-base font-bold text-amber-300 border-b border-amber-500/25 pb-2 flex items-center gap-2">
                      <BookOpen className="w-4 h-4 shrink-0" />
                      <span>{t('bestiary.description', 'Описание')}</span>
                    </h4>
                    <p className="text-sm sm:text-base text-slate-200 leading-relaxed whitespace-pre-line">
                      {selectedMonster.description}
                    </p>
                  </div>
                )}
                {selectedMonster.lore && (
                  <div className="space-y-1.5 pt-1">
                    <h4 className="text-base font-bold text-amber-200/95 border-b border-amber-500/15 pb-1.5 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 shrink-0 text-amber-400" />
                      <span>{t('bestiary.lore', 'История и лор')}</span>
                    </h4>
                    <p className="text-sm sm:text-base text-slate-300 leading-relaxed whitespace-pre-line italic">
                      {selectedMonster.lore}
                    </p>
                  </div>
                )}
              </section>
            )}

            {/* Traits */}
            {selectedMonster.traits && (
              <section className="space-y-3">
                <h4 className="text-base font-bold text-amber-300 border-b border-amber-500/25 pb-2">
                  {t('bestiary.traitsHeading', 'Особенности и умения')}
                </h4>
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed whitespace-pre-line">
                  <DiceFormulaText
                    text={selectedMonster.traits}
                    onRoll={onRoll}
                    rollLabel={`${selectedMonster.name} — ${t('bestiary.traitRollLabel', 'Умение')}`}
                  />
                </p>
              </section>
            )}

            {/* Actions */}
            <section className="space-y-3">
              <h4 className="text-base font-bold text-rose-300 border-b border-rose-500/25 pb-2 flex items-center gap-2">
                <Swords className="w-4 h-4" />
                <span>{t('bestiary.actionsHeading', 'Действия')}</span>
              </h4>
              {(selectedMonster.actions || []).length === 0 ? (
                <p className="text-sm text-slate-500">{t('bestiary.noActions', 'Действия не указаны.')}</p>
              ) : (
                <div className="divide-y divide-amber-500/15">
                  {selectedMonster.actions.map((act) => (
                    <div
                      key={act.id}
                      className="py-3.5 first:pt-1 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="text-base font-bold text-slate-100">{act.name}</div>
                        {act.desc && (
                          <p className="text-sm text-slate-300 leading-relaxed">
                            <DiceFormulaText
                              text={act.desc}
                              onRoll={onRoll}
                              rollLabel={`${selectedMonster.name}: ${act.name}`}
                            />
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {act.bonus && (
                          <button
                            onClick={() =>
                              onRoll(`${selectedMonster.name}: ${act.name} (${t('bestiary.hitBtn', 'Попадание')})`, `1d20${act.bonus}`)
                            }
                            className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 hover:border-amber-400 hover:text-amber-200 font-mono text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {t('bestiary.hitBtn', 'Попадание')} {act.bonus}
                          </button>
                        )}
                        {act.damage && (
                          <button
                            onClick={() =>
                              onRoll(`${selectedMonster.name}: ${act.name} (${t('bestiary.damageBtn', 'Урон')})`, act.damage)
                            }
                            className="px-3 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 hover:bg-rose-500/30 hover:border-rose-400 hover:text-rose-200 font-mono text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {t('bestiary.damageBtn', 'Урон')} {act.damage}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Bonus Actions */}
            {Array.isArray(selectedMonster.bonusActions) && selectedMonster.bonusActions.length > 0 && (
              <section className="space-y-3">
                <h4 className="text-base font-bold text-emerald-300 border-b border-emerald-500/25 pb-2 flex items-center gap-2">
                  <Zap className="w-4 h-4" />
                  <span>{t('bestiary.bonusActions', 'Бонусные действия')}</span>
                </h4>
                <div className="divide-y divide-emerald-500/15">
                  {selectedMonster.bonusActions.map((ba, idx) => (
                    <div key={ba.id || idx} className="py-3 first:pt-1 space-y-1">
                      <div className="text-base font-bold text-emerald-200">{ba.name}</div>
                      {ba.desc && (
                        <p className="text-sm text-slate-300 leading-relaxed">
                          <DiceFormulaText
                            text={ba.desc}
                            onRoll={onRoll}
                            rollLabel={`${selectedMonster.name}: ${ba.name}`}
                          />
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Reactions */}
            {Array.isArray(selectedMonster.reactions) && selectedMonster.reactions.length > 0 && (
              <section className="space-y-3">
                <h4 className="text-base font-bold text-sky-300 border-b border-sky-500/25 pb-2 flex items-center gap-2">
                  <Shield className="w-4 h-4" />
                  <span>{t('bestiary.reactions', 'Реакции')}</span>
                </h4>
                <div className="divide-y divide-sky-500/15">
                  {selectedMonster.reactions.map((re, idx) => (
                    <div key={re.id || idx} className="py-3 first:pt-1 space-y-1">
                      <div className="text-base font-bold text-sky-200">{re.name}</div>
                      {re.desc && (
                        <p className="text-sm text-slate-300 leading-relaxed">
                          <DiceFormulaText
                            text={re.desc}
                            onRoll={onRoll}
                            rollLabel={`${selectedMonster.name}: ${re.name}`}
                          />
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Legendary Actions */}
            {Number(selectedMonster.legendaryActionsMax) > 0 && (
              <section className="ud-bestiary-leg-section space-y-3">
                <div className="ud-bestiary-leg-header flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/30 pb-2">
                  <h4 className="text-base font-bold text-amber-300 flex items-center gap-2 ud-bestiary-leg-title">
                    <Crown className="w-4 h-4 ud-bestiary-leg-icon" /> {t('bestiary.legendaryActions', 'Легендарные действия')}
                  </h4>
                  <span className="font-mono text-xs text-amber-300 inline-flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1" aria-hidden="true">
                      {Array.from({ length: Math.min(5, Number(selectedMonster.legendaryActionsMax) || 0) }).map(
                        (_, i) => (
                          <span key={i} className="ud-bestiary-leg-pip is-active is-tiny" />
                        )
                      )}
                    </span>
                    {selectedMonster.legendaryActionsMax} {t('bestiary.perRound', 'за раунд')}
                  </span>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {selectedMonster.legendaryActionsNote ||
                    `Существо может совершить ${selectedMonster.legendaryActionsMax} легендарных действия, выбирая из вариантов ниже. За один раз можно использовать только одно легендарное действие, и только в конце хода другого существа. Потраченные легендарные действия восстанавливаются в начале хода этого существа.`}
                </p>
                {(selectedMonster.legendaryActions || []).length > 0 && (
                  <div className="divide-y divide-amber-500/15">
                    {selectedMonster.legendaryActions.map((act) => (
                      <div
                        key={act.id}
                        className="py-3.5 first:pt-1 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-base font-bold text-amber-200">{act.name}</span>
                            <span className="text-xs font-mono text-amber-400/85">
                              ({act.cost || 1} {Number(act.cost) === 1 ? 'действие' : 'действия'})
                            </span>
                          </div>
                          {act.desc && (
                            <p className="text-sm text-slate-300 leading-relaxed">
                              <DiceFormulaText
                                text={act.desc}
                                onRoll={onRoll}
                                rollLabel={`${selectedMonster.name}: ${act.name}`}
                              />
                            </p>
                          )}
                        </div>
                        {(act.bonus || act.damage) && (
                          <div className="flex items-center gap-2 shrink-0">
                            {act.bonus && (
                              <button
                                onClick={() =>
                                  onRoll(
                                    `${selectedMonster.name}: ${act.name} (Попадание)`,
                                    `1d20${String(act.bonus).startsWith('+') || String(act.bonus).startsWith('-') ? act.bonus : `+${act.bonus}`}`
                                  )
                                }
                                className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 font-mono text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                              >
                                Попадание {act.bonus}
                              </button>
                            )}
                            {act.damage && (
                              <button
                                onClick={() =>
                                  onRoll(`${selectedMonster.name}: ${act.name} (Урон)`, act.damage)
                                }
                                className="px-3 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 hover:bg-rose-500/30 font-mono text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                              >
                                Урон {act.damage}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Spells */}
            {Array.isArray(selectedMonster.spells) && selectedMonster.spells.length > 0 && (() => {
              const sc = selectedMonster.spellcasting || EMPTY_SPELLCASTING;
              const activeSlots = [1, 2, 3, 4, 5, 6, 7, 8, 9]
                .map((lvl) => ({ lvl, max: Number(sc.slots?.[lvl]) || 0 }))
                .filter((x) => x.max > 0);
              return (
                <section className="ud-bestiary-spells-section space-y-3">
                  <div className="ud-bestiary-spells-header flex flex-wrap items-center justify-between gap-2 border-b border-purple-500/30 pb-2">
                    <h4 className="text-base font-bold text-purple-300 flex items-center gap-2 ud-bestiary-spells-title">
                      <Wand2 className="w-4 h-4 ud-bestiary-spells-icon" /> Заклинания
                    </h4>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 font-mono">
                      <span>{SPELL_ABILITY_LABELS[sc.ability] || 'Интеллект'}</span>
                      <span>·</span>
                      <span className="text-purple-200 font-bold ud-bestiary-spells-accent">Сл {sc.saveDc ?? 13}</span>
                      {sc.attackBonus && (
                        <>
                          <span>·</span>
                          <span className="text-amber-300 font-bold">Атака {sc.attackBonus}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {activeSlots.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                      <span className="font-semibold text-slate-400">Ячейки:</span>
                      {activeSlots.map((s) => (
                        <span
                          key={s.lvl}
                          className="ud-bestiary-slot-pill font-mono text-purple-200 px-2.5 py-0.5 rounded-md border border-purple-500/30 bg-slate-950/70"
                        >
                          {s.lvl} кр.: {s.max}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {selectedMonster.spells.map((sp) => (
                      <div
                        key={sp.id}
                        className="ud-comp-subclass-card p-4 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-bold text-slate-100">{sp.name}</div>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              {Number(sp.level) === 0 ? 'Заговор' : `${sp.level} круг`}
                              {sp.school ? ` · ${sp.school}` : ''}
                              {sp.usageType === 'atWill'
                                ? ' · неогр.'
                                : sp.usageType === 'perDay'
                                ? ` · ${sp.usesPerDay || 1}/д.`
                                : ''}
                            </div>
                            {(sp.castingTime || sp.range || sp.duration) && (
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                {[sp.castingTime, sp.range, sp.duration].filter(Boolean).join(' · ')}
                              </div>
                            )}
                          </div>

                          {(sp.attackBonus || sp.damage) && (
                            <div className="flex items-center gap-1.5 shrink-0">
                              {sp.attackBonus && (
                                <button
                                  onClick={() =>
                                    onRoll(
                                      `${selectedMonster.name}: ${sp.name} (Атака)`,
                                      `1d20${String(sp.attackBonus).startsWith('+') || String(sp.attackBonus).startsWith('-') ? sp.attackBonus : `+${sp.attackBonus}`}`
                                    )
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 font-mono text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  Атака {sp.attackBonus}
                                </button>
                              )}
                              {sp.damage && (
                                <button
                                  onClick={() =>
                                    onRoll(`${selectedMonster.name}: ${sp.name} (Урон)`, sp.damage)
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 hover:bg-rose-500/30 font-mono text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  Урон {sp.damage}
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {sp.description && (
                          <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                            <DiceFormulaText
                              text={sp.description}
                              onRoll={onRoll}
                              rollLabel={`${selectedMonster.name}: ${sp.name}`}
                            />
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              );
            })()}
            {/* Lair Actions */}
            {Array.isArray(selectedMonster.lairActions) && selectedMonster.lairActions.length > 0 && (
              <section className="space-y-3">
                <h4 className="text-base font-bold text-amber-300 border-b border-amber-500/25 pb-2 flex items-center gap-2">
                  <Castle className="w-4 h-4" />
                  <span>Действия логова</span>
                </h4>
                <ul className="space-y-2 text-sm text-slate-300 leading-relaxed list-disc list-inside marker:text-amber-400">
                  {selectedMonster.lairActions.map((la, idx) => (
                    <li key={idx}>
                      <DiceFormulaText
                        text={la}
                        onRoll={onRoll}
                        rollLabel={`${selectedMonster.name} — Логово`}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Habitat, Additional Details & Loot */}
            {(selectedMonster.habitat ||
              selectedMonster.additionalDetails ||
              selectedMonster.loot) && (
              <section className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-amber-500/20">
                {selectedMonster.habitat && (
                  <div className="ud-comp-subclass-card p-4 space-y-1.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Среда обитания</span>
                    </h4>
                    <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                      {selectedMonster.habitat}
                    </p>
                  </div>
                )}
                {selectedMonster.additionalDetails && (
                  <div className="ud-comp-subclass-card p-4 space-y-1.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                      <Info className="w-3.5 h-3.5" />
                      <span>Дополнительные подробности</span>
                    </h4>
                    <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                      {selectedMonster.additionalDetails}
                    </p>
                  </div>
                )}
                {selectedMonster.loot && (
                  <div className="ud-comp-subclass-card p-4 space-y-1.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                      <Gem className="w-3.5 h-3.5" />
                      <span>Добыча и трофеи</span>
                    </h4>
                    <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                      <DiceFormulaText
                        text={selectedMonster.loot}
                        onRoll={onRoll}
                        rollLabel={`${selectedMonster.name} — Добыча`}
                      />
                    </p>
                  </div>
                )}
              </section>
            )}
          </div>
        </main>
        {renderBattlePickPopover()}
      </div>,
      document.body
    );
  }

  // ======================== MAIN GALLERY / LIST VIEW ========================
  return (
    <>
      {monsterDetailOverlay}
      <div className="ud-bestiary-scope space-y-5">
        {renderBattlePickBanner()}
        {!selectedMonster && renderBattlePickPopover()}
      {/* Ornate Header + Filters + View Mode Switch */}
      <div className="ud-ornate ud-bestiary-toolbar rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
            <h2 className="ud-bestiary-main-title text-lg sm:text-xl font-bold text-amber-300 flex items-center gap-2.5">
              <Skull className="w-5 h-5 text-rose-400 shrink-0" />
              <span>{t('compendium.bestiary', 'Бестиарий')}</span>
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {t('bestiary.subtitleBase', 'Общий каталог')} ({baseCount}) + {t('bestiary.subtitlePersonal', 'ваши личные существа')} ({personalCount}, {t('bestiary.subtitleOnlyYou', 'видны только вам')})
              {filteredMonsters.length !== bestiaryEntries.length
                ? ` · ${t('bestiary.shownCount', 'Показано:')} ${filteredMonsters.length}`
                : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2">
            {/* Переключатель Галерея / Список */}
            <div className="ud-bestiary-view-switch inline-flex items-center p-0.5 gap-0.5" role="group" aria-label="View mode">
              <button
                type="button"
                data-active={viewMode === 'gallery' ? 'true' : 'false'}
                onClick={() => handleChangeViewMode('gallery')}
                className="ud-bestiary-view-btn px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                title={t('compendium.viewGallery', 'Галерея')}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>{t('compendium.viewGallery', 'Галерея')}</span>
              </button>
              <button
                type="button"
                data-active={viewMode === 'list' ? 'true' : 'false'}
                onClick={() => handleChangeViewMode('list')}
                className="ud-bestiary-view-btn px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                title={t('compendium.viewList', 'Список')}
              >
                <List className="w-3.5 h-3.5" />
                <span>{t('compendium.viewList', 'Список')}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={openCreateForm}
              className="ud-bestiary-create-btn px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t('bestiary.addCreature', 'Добавить существо')}</span>
            </button>
          </div>
        </div>

        {/* Строка поиска и фильтров */}
        <div className="ud-bestiary-filter-bar pt-3 space-y-2.5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
            <div className="relative md:col-span-4">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder={t('bestiary.searchPh', 'Поиск по имени, типу, атакам, заклинаниям...')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="ud-bestiary-input w-full pl-8 pr-8 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-amber-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 cursor-pointer"
                  aria-label={t('common.clearSearch', 'Очистить поиск')}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="md:col-span-2">
              <FantasySelect
                accent="gold"
                value={typeFilter}
                options={typeFilterOptions}
                onChange={setTypeFilter}
                triggerClassName="py-2 rounded-xl"
                title={t('bestiary.filterTypeTip', 'Фильтр по типу существа')}
              />
            </div>

            <div className="md:col-span-2">
              <FantasySelect
                accent="gold"
                value={crFilter}
                options={CR_FILTER_OPTIONS}
                onChange={setCrFilter}
                triggerClassName="py-2 rounded-xl"
                title={t('bestiary.filterCrTip', 'Фильтр по показателю опасности (ПО)')}
              />
            </div>

            <div className="md:col-span-2">
              <FantasySelect
                accent="gold"
                value={sizeFilter}
                options={sizeFilterOptions}
                onChange={setSizeFilter}
                triggerClassName="py-2 rounded-xl"
                title={t('bestiary.filterSizeTip', 'Фильтр по размеру существа')}
              />
            </div>

            <div className="md:col-span-2">
              <FantasySelect
                accent="gold"
                value={sortBy}
                options={SORT_OPTIONS}
                onChange={setSortBy}
                triggerClassName="py-2 rounded-xl"
                align="right"
                title={t('bestiary.sortTip', 'Сортировка списка')}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10.5px] uppercase tracking-wider text-slate-500 inline-flex items-center gap-1 mr-1">
                <Filter className="w-3 h-3" /> {t('common.filters', 'Фильтры')}:
              </span>
              <div className="ud-bestiary-view-switch inline-flex items-center p-0.5 gap-0.5" role="group" aria-label={t('bestiary.sourceAria', 'Источник существ')}>
                <button
                  type="button"
                  data-active={sourceFilter === 'all' ? 'true' : 'false'}
                  onClick={() => setSourceFilter('all')}
                  className="ud-bestiary-view-btn px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer"
                >
                  {t('bestiary.all', 'Все')} ({bestiaryEntries.length})
                </button>
                <button
                  type="button"
                  data-active={sourceFilter === 'base' ? 'true' : 'false'}
                  onClick={() => setSourceFilter('base')}
                  className="ud-bestiary-view-btn px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer"
                >
                  {t('bestiary.base', 'Базовые')} ({baseCount})
                </button>
                <button
                  type="button"
                  data-active={sourceFilter === 'custom' ? 'true' : 'false'}
                  onClick={() => setSourceFilter('custom')}
                  className="ud-bestiary-view-btn px-2.5 py-1 text-[11px] font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
                >
                  <User className="w-3 h-3" />
                  <span>{t('bestiary.mine', 'Мои')} ({personalCount})</span>
                </button>
              </div>
              <button
                type="button"
                data-active={onlyLegendary ? 'true' : 'false'}
                data-kind="legendary"
                onClick={() => setOnlyLegendary((v) => !v)}
                className="ud-bestiary-filter-chip px-2.5 py-1 text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Crown className="w-3 h-3" />
                <span>{t('bestiary.legendary', 'Легендарные')}</span>
              </button>
              <button
                type="button"
                data-active={onlyCasters ? 'true' : 'false'}
                data-kind="caster"
                onClick={() => setOnlyCasters((v) => !v)}
                className="ud-bestiary-filter-chip px-2.5 py-1 text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Wand2 className="w-3 h-3" />
                <span>{t('bestiary.withSpells', 'С заклинаниями')}</span>
              </button>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[11px] font-semibold text-amber-300/85 hover:text-amber-200 inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{t('bestiary.resetFilters', 'Сбросить фильтры')}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Empty States */}
      {isLoadingBase && bestiaryEntries.length === 0 ? (
        <div className="ud-ornate rounded-2xl p-14 flex flex-col items-center justify-center gap-3 text-slate-400">
          <div className="w-8 h-8 rounded-full border-2 border-amber-500/30 border-t-amber-400 animate-spin" />
          <span className="text-xs uppercase tracking-wider text-amber-300/90">
            {t('bestiary.loadingBase', 'Загрузка базы существ SRD 5.2 (2024/2025)...')}
          </span>
        </div>
      ) : bestiaryEntries.length === 0 ? (
        <div className="ud-ornate rounded-2xl p-14 text-center space-y-3">
          <Skull className="w-12 h-12 text-rose-400/40 mx-auto" />
          <p className="text-base font-bold text-amber-200">{t('bestiary.emptyTitle', 'Ваш Бестиарий пока пуст')}</p>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            {t('bestiary.emptyDesc', 'Добавляйте собственных монстров, боссов и NPC — все созданные записи сохраняются лично для вашего аккаунта и не попадают в общую базу сайта.')}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={openCreateForm}
              className="ud-bestiary-create-btn inline-flex items-center gap-1.5 px-5 py-2 rounded-xl font-bold text-xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t('bestiary.createFirst', 'Создать первое существо')}</span>
            </button>
          </div>
        </div>
      ) : filteredMonsters.length === 0 ? (
        <div className="ud-ornate rounded-2xl p-12 text-center space-y-2.5">
          <Search className="w-9 h-9 text-slate-600 mx-auto" />
          <p className="text-sm font-bold text-slate-300">{t('bestiary.notFound', 'По выбранным фильтрам ничего не найдено')}</p>
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-bold text-amber-300 hover:text-amber-200 inline-flex items-center gap-1.5 mt-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t('bestiary.resetFilters', 'Сбросить все фильтры')}</span>
          </button>
        </div>
      ) : viewMode === 'gallery' ? (
        /* ======================== GALLERY VIEW ======================== */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {visibleMonsters.map((m, mIdx) => {
            const typeVisual = getCreatureTypeVisual(m.creatureType || m.type);
            const TypeIcon = typeVisual.icon;
            const crTier = getCrTier(m.cr);
            const hasLeg = Number(m.legendaryActionsMax) > 0;
            const spellCount = Array.isArray(m.spells) ? m.spells.length : 0;
            const actCount = Array.isArray(m.actions) ? m.actions.length : 0;
            const isMimicHit =
              /мимик|mimic/i.test(searchQuery.trim()) &&
              (/мимик|mimic/i.test(String(m.name || '')) || mIdx === 0);
            return (
              <div
                key={m.id}
                onClick={() => setSelectedMonsterId(m.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedMonsterId(m.id);
                  }
                }}
                className={`ud-bestiary-card group rounded-2xl overflow-hidden flex flex-col cursor-pointer transition-all ${
                  isMimicHit ? 'ud-mimic-bite' : ''
                }`}
              >
                {/* Портретная шапка с градиентом и бейджами */}
                <div
                  className="ud-bestiary-card-media relative h-44 w-full overflow-hidden flex items-center justify-center"
                  style={!getBestiaryCardImage(m) ? { backgroundImage: typeVisual.glow } : undefined}
                >
                  {isMimicHit && (
                    <span className="absolute bottom-2 left-1/2 -translate-x-1/2 z-10 px-2.5 py-0.5 rounded-full bg-rose-950/90 border border-rose-400/70 text-[10px] font-bold text-rose-100 whitespace-nowrap shadow-lg">
                      Ой! Это был мимик!
                    </span>
                  )}
                  {(() => {
                    const cardImg = getBestiaryCardImage(m);
                    const artMeta = getBestiaryArtwork(m.id);
                    return cardImg ? (
                      <img
                        src={cardImg}
                        alt={m.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        style={{ objectPosition: artMeta?.objectPosition || '50% 20%' }}
                      />
                    ) : (
                      <TypeIcon className={`w-14 h-14 ${typeVisual.color} transition-transform duration-300 group-hover:scale-110`} />
                    );
                  })()}
                  <div className="ud-bestiary-card-vignette absolute inset-0 pointer-events-none" />

                  {/* Верхний левый угол — маркеры особенностей */}
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                    {hasLeg && (
                      <span
                        className="ud-bestiary-sigil w-6 h-6 rounded flex items-center justify-center"
                        data-kind="legendary"
                        title={`Легендарные действия: ${m.legendaryActionsMax}`}
                      >
                        <Crown className="w-3.5 h-3.5" />
                      </span>
                    )}
                    {spellCount > 0 && (
                      <span
                        className="ud-bestiary-sigil w-6 h-6 rounded flex items-center justify-center"
                        data-kind="caster"
                        title={`Заклинаний: ${spellCount}`}
                      >
                        <Wand2 className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>

                  {/* Верхний правый угол — ПО */}
                  <span
                    className="ud-bestiary-cr-badge absolute top-2.5 right-2.5 px-2 py-0.5 font-mono text-[11px] font-extrabold"
                    data-tier={crTier}
                  >
                    ПО {m.cr || '1/4'}
                  </span>

                  {/* Нижний край портрета — название */}
                  <div className="absolute inset-x-0 bottom-0 p-3">
                    <h3 className="ud-bestiary-card-name text-base font-extrabold text-amber-200 truncate leading-tight">
                      {m.name}
                    </h3>
                    <p className="text-[11px] italic text-slate-300/85 truncate mt-0.5">
                      {m.size || 'Средний'} · {m.creatureType || m.type || 'Существо'}
                    </p>
                  </div>
                </div>

                {/* Тело карточки — компактная статистика */}
                <div className="p-3 space-y-2.5 flex-1 flex flex-col justify-between">
                  <div className="grid grid-cols-3 gap-1.5 text-center font-mono text-[11px]">
                    <div className="ud-bestiary-stat-chip py-1.5 px-1 rounded-lg">
                      <div className="text-[9px] uppercase tracking-wider text-slate-500">КД</div>
                      <div className="font-extrabold text-sky-300">{m.ac}</div>
                    </div>
                    <div className="ud-bestiary-stat-chip py-1.5 px-1 rounded-lg">
                      <div className="text-[9px] uppercase tracking-wider text-slate-500">Хиты</div>
                      <div className="font-extrabold text-rose-300">{m.hp}</div>
                    </div>
                    <div className="ud-bestiary-stat-chip py-1.5 px-1 rounded-lg">
                      <div className="text-[9px] uppercase tracking-wider text-slate-500">Атаки</div>
                      <div className="font-extrabold text-amber-300">{actCount}</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/70">
                    {battlePickMode && onPickForBattle ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openPickPopover(m, e.currentTarget);
                        }}
                        className="ud-bestiary-pick-btn flex-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                        title="Выбрать количество, видимость и отправить на стол"
                      >
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span>На карту</span>
                      </button>
                    ) : (
                      <span className="text-[10.5px] text-slate-400 truncate flex items-center gap-1.5">
                        {!m.isBase && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[9.5px] font-bold shrink-0">
                            Моё
                          </span>
                        )}
                        <span className="truncate">{m.speed || '30 фт.'}</span>
                      </span>
                    )}
                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {m.isBase ? (
                        <button
                          type="button"
                          onClick={() => openEditForm(m, true)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-slate-800/80 transition-colors cursor-pointer"
                          title={t('bestiary.copyToMineTip', 'Скопировать в свой личный бестиарий')}
                          aria-label={t('bestiary.copyToMineTip', 'Скопировать себе')}
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditForm(m)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-slate-800/80 transition-colors cursor-pointer"
                            title={t('common.edit', 'Редактировать')}
                            aria-label={t('common.edit', 'Редактировать')}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMonster(m.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/60 transition-colors cursor-pointer"
                            title={t('common.delete', 'Удалить')}
                            aria-label={t('common.delete', 'Удалить')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ======================== LIST VIEW ======================== */
        <div className="ud-ornate ud-bestiary-list-panel rounded-2xl overflow-hidden">
          <div className="hidden md:grid grid-cols-12 gap-3 px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 ud-bestiary-list-head">
            <div className="col-span-4">{t('bestiary.colCreature', 'Существо')}</div>
            <div className="col-span-2">{t('bestiary.colTypeSize', 'Тип / Размер')}</div>
            <div className="col-span-1 text-center">{t('bestiary.colCr', 'ПО')}</div>
            <div className="col-span-1 text-center">{t('bestiary.colAc', 'КД')}</div>
            <div className="col-span-1 text-center">{t('bestiary.colHp', 'Хиты')}</div>
            <div className="col-span-2">{t('bestiary.colTraits', 'Особенности')}</div>
            <div className="col-span-1 text-right">{t('bestiary.colActions', 'Действия')}</div>
          </div>

          <div className="divide-y divide-slate-800/70 ud-bestiary-list-body">
            {visibleMonsters.map((m) => {
              const crTier = getCrTier(m.cr);
              const hasLeg = Number(m.legendaryActionsMax) > 0;
              const spellCount = Array.isArray(m.spells) ? m.spells.length : 0;
              const actCount = Array.isArray(m.actions) ? m.actions.length : 0;
              const typeVisual = getCreatureTypeVisual(m.creatureType || m.type);
              const TypeIcon = typeVisual.icon;
              return (
                <div
                  key={m.id}
                  onClick={() => setSelectedMonsterId(m.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedMonsterId(m.id);
                    }
                  }}
                  className="ud-bestiary-list-row grid grid-cols-1 md:grid-cols-12 gap-2.5 md:gap-3 px-4 py-3 items-center transition-colors cursor-pointer"
                >
                  <div className="md:col-span-4 flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0"
                      style={!getBestiaryCardImage(m) ? { backgroundImage: typeVisual.glow } : undefined}
                    >
                      {(() => {
                        const cardImg = getBestiaryCardImage(m);
                        const artMeta = getBestiaryArtwork(m.id);
                        return cardImg ? (
                          <img
                            src={cardImg}
                            alt={m.name}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                            style={{ objectPosition: artMeta?.objectPosition || '50% 20%' }}
                          />
                        ) : (
                          <TypeIcon className={`w-5 h-5 ${typeVisual.color}`} />
                        );
                      })()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-amber-200 truncate">{m.name}</div>
                      <div className="text-[11px] text-slate-400 truncate md:hidden">
                        {m.size || 'Средний'} · {m.creatureType || m.type} · ПО {m.cr || '1/4'}
                      </div>
                      <div className="text-[10.5px] text-slate-500 truncate hidden md:block">
                        {m.speed || '30 фт.'} · {t('bestiary.attacksShort', 'атак:')} {actCount}
                      </div>
                    </div>
                  </div>

                  <div className="hidden md:block md:col-span-2 min-w-0">
                    <div className="text-xs text-slate-200 truncate">
                      {m.creatureType || m.type || t('bestiary.colCreature', 'Существо')}
                    </div>
                    <div className="text-[10.5px] text-slate-500 truncate">
                      {m.size || 'Средний'}
                    </div>
                  </div>

                  <div className="hidden md:flex md:col-span-1 justify-center">
                    <span
                      className="ud-bestiary-cr-badge px-2 py-0.5 font-mono text-[11px] font-bold"
                      data-tier={crTier}
                    >
                      {m.cr || '1/4'}
                    </span>
                  </div>

                  <div className="hidden md:block md:col-span-1 text-center font-mono text-xs font-bold text-sky-300">
                    {m.ac}
                  </div>

                  <div className="hidden md:block md:col-span-1 text-center font-mono text-xs font-bold text-rose-300">
                    {m.hp}
                  </div>

                  <div className="md:col-span-2 flex flex-wrap items-center gap-1.5">
                    {hasLeg && (
                      <span
                        className="ud-bestiary-sigil px-1.5 py-0.5 rounded text-[10px] font-bold inline-flex items-center gap-1"
                        data-kind="legendary"
                      >
                        <Crown className="w-3 h-3" /> {m.legendaryActionsMax}
                      </span>
                    )}
                    {spellCount > 0 && (
                      <span
                        className="ud-bestiary-sigil px-1.5 py-0.5 rounded text-[10px] font-bold inline-flex items-center gap-1"
                        data-kind="caster"
                      >
                        <Wand2 className="w-3 h-3" /> {spellCount}
                      </span>
                    )}
                    {!hasLeg && spellCount === 0 && (
                      <span className="text-[10.5px] text-slate-600 hidden md:inline">—</span>
                    )}
                  </div>

                  <div
                    className="md:col-span-1 flex items-center justify-end gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {battlePickMode && onPickForBattle && (
                      <button
                        type="button"
                        onClick={(e) => openPickPopover(m, e.currentTarget)}
                        className="ud-bestiary-pick-btn px-2 py-1 rounded-lg text-[10.5px] font-bold flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap shrink-0"
                        title={t('bestiary.toMap', 'На карту')}
                      >
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span className="md:hidden">{t('bestiary.toMap', 'На карту')}</span>
                      </button>
                    )}
                    {!battlePickMode && (m.isBase ? (
                      <button
                        type="button"
                        onClick={() => openEditForm(m, true)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-slate-800/80 transition-colors cursor-pointer"
                        title={t('bestiary.copyToMineTip', 'Скопировать в свой личный бестиарий')}
                        aria-label={t('bestiary.copyToMineTip', 'Скопировать себе')}
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditForm(m)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-slate-800/80 transition-colors cursor-pointer"
                          title={t('common.edit', 'Редактировать')}
                          aria-label={t('common.edit', 'Редактировать')}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMonster(m.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/60 transition-colors cursor-pointer"
                          title={t('common.delete', 'Удалить')}
                          aria-label={t('common.delete', 'Удалить')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Pagination Footer ("Показать ещё" по 48 карточек) */}
      {!isLoadingBase && filteredMonsters.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
          <span className="text-[11px] font-mono text-slate-400 tabular-nums">
            {t('bestiary.shown', 'Показано')} <strong className="text-amber-300">{visibleMonsters.length}</strong> {t('compendium.of', 'из')}{' '}
            <strong className="text-slate-200">{filteredMonsters.length}</strong>
          </span>
          {remainingCount > 0 && (
            <button
              type="button"
              onClick={() =>
                setPageState({
                  key: filterKey,
                  count: visibleCount + PAGE_SIZE
                })
              }
              className="ud-bestiary-back-btn px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <ChevronDown className="w-4 h-4" />
              <span>{t('bestiary.showMore', 'Показать ещё')}</span>
            </button>
          )}
        </div>
      )}
      </div>

      {showScrollTop &&
        !isMonsterDetailOpen &&
        !isEditing &&
        typeof document !== 'undefined' &&
        createPortal(
          <button
            type="button"
            onClick={handleScrollToTop}
            title={t('bestiary.backToTop', 'Наверх')}
            aria-label={t('bestiary.backToTop', 'Наверх')}
            className="fixed right-2 sm:right-4 top-1/2 -translate-y-1/2 z-[125] w-10 h-10 bg-transparent border-0 flex items-center justify-center text-amber-300 hover:text-amber-200 drop-shadow-[0_0_8px_rgba(251,191,36,0.75)] drop-shadow-[0_0_18px_rgba(245,158,11,0.5)] hover:drop-shadow-[0_0_12px_rgba(253,224,71,0.95)] transition-all hover:scale-110 active:scale-95 focus:outline-none cursor-pointer"
          >
            <ArrowUp className="w-7 h-7" strokeWidth={2.4} />
          </button>,
          document.body
        )}
    </>
  );
}

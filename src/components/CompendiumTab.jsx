import { Fragment, useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Library,
  Skull,
  Shield,
  Sword,
  Sparkles,
  Award,
  Scroll,
  Users,
  Package,
  Search,
  X,
  Plus,
  Check,
  RotateCcw,
  Scale,
  Coins,
  Filter,
  Wand2,
  LayoutGrid,
  List,
  BookOpen,
  GraduationCap
} from 'lucide-react';
import BestiaryTab from './BestiaryTab.jsx';
import GrimoireModal from './GrimoireModal.jsx';
import CompendiumDetailModal from './CompendiumDetailModal.jsx';
import CompendiumReferenceView from './CompendiumReferenceView.jsx';
import { FantasySelect } from './FantasyControls.jsx';
import { useI18n } from '../i18n/useI18n.js';
import { getRaceArtwork, getRaceCardImage } from '../constants/raceArt.js';
import { getClassArtwork } from '../constants/classArt.js';
import { getMagicItemArtwork, getMagicItemCardImage } from '../constants/magicItemArt.js';

const RACES_PAGE_SIZE = 24;

const COMPENDIUM_SECTIONS = [
  { id: 'classes', label: 'Классы', icon: Shield, addable: false },
  { id: 'bestiary', label: 'Бестиарий', icon: Skull, addable: false },
  { id: 'spells', label: 'Заклинания', icon: Wand2, addable: false },
  { id: 'races', label: 'Расы и происхождения', icon: Users, addable: false },
  { id: 'feats', label: 'Черты', icon: Award, addable: false },
  { id: 'backgrounds', label: 'Предыстории', icon: Scroll, addable: false },
  { id: 'magic_items', label: 'Магические предметы', icon: Sparkles, addable: true },
  { id: 'gear', label: 'Снаряжение', icon: Package, addable: true },
  { id: 'armor', label: 'Доспехи', icon: Shield, addable: true },
  { id: 'weapons', label: 'Оружие', icon: Sword, addable: true },
  { id: 'beginners', label: 'Новичкам', icon: GraduationCap, addable: false, variant: 'gold' },
  { id: 'handbook', label: 'Справочник', icon: BookOpen, addable: false, variant: 'gold' }
];

const STATIC_LOADERS = {
  classes: () => import('../data/compendium/classes.json'),
  races: () => import('../data/compendium/races.json'),
  feats: () => import('../data/compendium/feats.json'),
  backgrounds: () => import('../data/compendium/backgrounds.json'),
  magic_items: () => import('../data/compendium/magic_items.json'),
  gear: () => import('../data/compendium/gear.json'),
  armor: () => import('../data/compendium/armor.json'),
  weapons: () => import('../data/compendium/weapons.json'),
  beginners: () => import('../data/beginnersGuide.js'),
  handbook: () => import('../data/rulesHandbook.js')
};

function mergeClassCoreOverlay(baseMod, overlayMod) {
  const baseList = Array.isArray(baseMod?.default) ? baseMod.default : [];
  const overlayList = Array.isArray(overlayMod?.default) ? overlayMod.default : [];
  const byId = new Map(overlayList.map((entry) => [entry.id, entry]));
  return {
    default: baseList.map((cls) => {
      const ov = byId.get(cls.id);
      return ov ? { ...cls, ...ov } : cls;
    })
  };
}

const STATIC_LOADERS_UK = {
  classes: () =>
    Promise.all([
      import('../data/compendium/classes.json'),
      import('../data/compendium/classes.core.uk.json')
    ]).then(([baseMod, overlayMod]) => mergeClassCoreOverlay(baseMod, overlayMod)),
  races: () => import('../data/compendium/races.uk.json'),
  feats: () => import('../data/compendium/feats.uk.json'),
  backgrounds: () => import('../data/compendium/backgrounds.uk.json'),
  magic_items: () => import('../data/compendium/magic_items.uk.json'),
  gear: () => import('../data/compendium/gear.uk.json'),
  armor: () => import('../data/compendium/armor.uk.json'),
  weapons: () => import('../data/compendium/weapons.uk.json'),
  beginners: () => import('../data/beginnersGuide.uk.js'),
  handbook: () => import('../data/rulesHandbook.uk.js')
};

const STATIC_LOADERS_EN = {
  classes: () =>
    Promise.all([
      import('../data/compendium/classes.json'),
      import('../data/compendium/classes.core.en.json')
    ]).then(([baseMod, overlayMod]) => mergeClassCoreOverlay(baseMod, overlayMod)),
  races: () => import('../data/compendium/races.en.json'),
  feats: () => import('../data/compendium/feats.en.json'),
  backgrounds: () => import('../data/compendium/backgrounds.en.json')
};

const RARITY_KEY_MAP = {
  Обычный: 'compendium.rarityCommon',
  Необычный: 'compendium.rarityUncommon',
  Редкий: 'compendium.rarityRare',
  'Очень редкий': 'compendium.rarityVeryRare',
  Легендарный: 'compendium.rarityLegendary',
  Артефакт: 'compendium.rarityArtifact'
};

const SECTION_CACHE = new Map();

const VIEW_STORAGE_KEY = 'ultima_draconis_compendium_view';

function getInitialViewMode() {
  try {
    const saved = localStorage.getItem(VIEW_STORAGE_KEY);
    return saved === 'list' ? 'list' : 'gallery';
  } catch {
    return 'gallery';
  }
}

const RARITY_ORDER = {
  Обычный: 1,
  Необычный: 2,
  Редкий: 3,
  'Очень редкий': 4,
  Легендарный: 5,
  Артефакт: 6
};

const RARITY_TIER_MAP = {
  Обычный: 'common',
  Необычный: 'uncommon',
  Редкий: 'rare',
  'Очень редкий': 'very_rare',
  Легендарный: 'legendary',
  Артефакт: 'artifact'
};

function isCoreClassSource(source) {
  return /(^|\b)(phb|srd)\b/i.test(String(source || ''));
}

function getSubclassPlural(count, t) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) {
    return `${count} ${t('compendium.subclassOne', 'подкласс')}`;
  }
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} ${t('compendium.subclassFew', 'подкласса')}`;
  }
  return `${count} ${t('compendium.subclassMany', 'подклассов')}`;
}

function getSectionMeta(sectionId) {
  return COMPENDIUM_SECTIONS.find((s) => s.id === sectionId) || COMPENDIUM_SECTIONS[0];
}

function getNumericWeight(item) {
  const raw = Number(item?.weight);
  return Number.isFinite(raw) && raw >= 0 ? raw : 0;
}

function canAddItemToBackpack(sectionId, item) {
  if (!item) return false;
  if (sectionId === 'gear' || sectionId === 'armor' || sectionId === 'weapons') return true;
  if (sectionId === 'magic_items') {
    return item.weight !== undefined && item.weight !== null && !Number.isNaN(Number(item.weight));
  }
  return false;
}

function formatWeight(weightVal, lbLabel = 'фунт.') {
  const n = getNumericWeight({ weight: weightVal });
  return `${n} ${lbLabel}`;
}

function getClassSourceGroup(item) {
  const src = String(item?.source || '');
  if (/PHB|SRD/i.test(src)) {
    return { key: 'core', order: 0, labelKey: 'compendium.classGroupCore', fallback: 'Базовые классы · PHB / SRD' };
  }
  if (/TCoE|Eberron|E:RftLW/i.test(src)) {
    return { key: 'officialExtra', order: 1, labelKey: 'compendium.classGroupOfficialExtra', fallback: 'Официальные дополнения · TCoE / Eberron' };
  }
  if (/Blood Hunter/i.test(src)) {
    return { key: 'thirdParty', order: 2, labelKey: 'compendium.classGroupThirdParty', fallback: 'Доп. источник · Blood Hunter' };
  }
  if (/\bUA\b|Unearthed Arcana/i.test(src)) {
    return { key: 'ua', order: 3, labelKey: 'compendium.classGroupUa', fallback: 'Unearthed Arcana (UA)' };
  }
  return { key: 'homebrew', order: 4, labelKey: 'compendium.classGroupHomebrew', fallback: 'Homebrew' };
}

function getRaceSourceGroup(item) {
  const src = String(item?.source || '');
  if (/^PHB/i.test(src)) {
    return { key: 'phb', order: 0, labelKey: 'compendium.raceGroupPhb', fallback: 'Базовые расы · PHB / SRD' };
  }
  if (/VGM|MPMM|EEPC|MTF/i.test(src)) {
    return { key: 'mpmm', order: 1, labelKey: 'compendium.raceGroupMpmm', fallback: 'Мультивселенная и монстры · MPMM / VGM / MTF' };
  }
  if (/VRGR/i.test(src)) {
    return { key: 'vrgr', order: 2, labelKey: 'compendium.raceGroupVrgr', fallback: 'Линии происхождения · Van Richten’s Guide (VRGR)' };
  }
  if (/ERLW|E:RLW/i.test(src)) {
    return { key: 'eberron', order: 3, labelKey: 'compendium.raceGroupEberron', fallback: 'Эберрон · Eberron (E:RLW)' };
  }
  if (/AAG|Spelljammer/i.test(src)) {
    return { key: 'spelljammer', order: 4, labelKey: 'compendium.raceGroupSpelljammer', fallback: 'Спеллджаммер · Astral Adventurer’s Guide' };
  }
  if (/GGR|MOoT|MOT|SCC|DSotDQ|WBtW/i.test(src)) {
    return { key: 'settings', order: 5, labelKey: 'compendium.raceGroupSettings', fallback: 'Миры и приключения · GGR / MOoT / SCC / WBtW / DSotDQ' };
  }
  return { key: 'other', order: 6, labelKey: 'compendium.raceGroupOther', fallback: 'Дополнительные источники' };
}

function getSourceGroupForSection(sectionId, item) {
  if (sectionId === 'classes') return getClassSourceGroup(item);
  if (sectionId === 'races') return getRaceSourceGroup(item);
  return null;
}

export default function CompendiumTab({
  user,
  effectiveUid,
  bestiaryEntries,
  isLoadingBestiary = false,
  activeChar,
  activeSection: controlledSection,
  onSectionChange,
  onAddToBackpack,
  onAddSpell,
  onRemoveSpell,
  customSpells = [],
  onSaveCustomSpell = null,
  onDeleteCustomSpell = null,
  knownSpellIds,
  knownSpellNames,
  onAddFeat = null,
  knownFeatIds = [],
  knownFeatNames = [],
  onBackToCharacter,
  bestiaryPickMode = false,
  onPickMonsterForBattle = null,
  onCancelBestiaryPick = null,
  onRoll,
  showToast
}) {
  const { t, language } = useI18n();
  const isUk = language === 'uk';
  const isEn = language === 'en';
  const langTag = isUk ? 'uk' : isEn ? 'en' : 'ru';
  const lbLabel = t('compendium.lb', 'фунт.');
  const [internalSection, setInternalSection] = useState('classes');
  const activeSection = controlledSection || internalSection;
  const activeLangKey =
    isUk && STATIC_LOADERS_UK[activeSection]
      ? 'uk'
      : isEn && STATIC_LOADERS_EN[activeSection]
        ? 'en'
        : 'ru';
  const activeCacheKey = `${activeSection}_${activeLangKey}`;
  const [sectionDataMap, setSectionDataMap] = useState(() => {
    const init = {};
    SECTION_CACHE.forEach((val, key) => {
      init[key] = val;
    });
    return init;
  });
  const [loadError, setLoadError] = useState('');

  const [viewMode, setViewMode] = useState(getInitialViewMode);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [rarityFilter, setRarityFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [detailItem, setDetailItem] = useState(null);
  const [recentlyAddedId, setRecentlyAddedId] = useState('');
  const [racePageState, setRacePageState] = useState({ key: '', count: RACES_PAGE_SIZE });
  const addedTimerRef = useRef(null);
  const handleCloseDetail = useCallback(() => setDetailItem(null), []);

  const handleChangeViewMode = (mode) => {
    setViewMode(mode);
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, mode);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => () => {
    if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
  }, []);

  // Lazy load JSON only when the active static section is opened
  useEffect(() => {
    const useUkLoader = isUk && Boolean(STATIC_LOADERS_UK[activeSection]);
    const useEnLoader = !useUkLoader && isEn && Boolean(STATIC_LOADERS_EN[activeSection]);
    const loader = useUkLoader
      ? STATIC_LOADERS_UK[activeSection]
      : useEnLoader
        ? STATIC_LOADERS_EN[activeSection]
        : STATIC_LOADERS[activeSection];
    if (!loader) return undefined;
    const cacheKey = `${activeSection}_${useUkLoader ? 'uk' : useEnLoader ? 'en' : 'ru'}`;
    if (SECTION_CACHE.has(cacheKey)) return undefined;

    let cancelled = false;

    loader()
      .then((mod) => {
        const rows =
          activeSection === 'beginners'
            ? mod?.BEGINNERS_GUIDE_CATEGORIES || []
            : activeSection === 'handbook'
              ? mod?.HANDBOOK_CATEGORIES || []
              : Array.isArray(mod?.default)
                ? mod.default
                : [];
        SECTION_CACHE.set(cacheKey, rows);
        if (!cancelled) {
          setSectionDataMap((prev) => ({ ...prev, [cacheKey]: rows }));
          setLoadError('');
        }
      })
      .catch((err) => {
        console.error('Ошибка загрузки раздела компендиума:', err);
        if (!cancelled) {
          setLoadError('Не удалось загрузить данные раздела.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeSection, isUk, isEn]);

  const handleSelectSection = (nextId) => {
    if (onSectionChange) {
      onSectionChange(nextId);
    } else {
      setInternalSection(nextId);
    }
    setSearchQuery('');
    setCategoryFilter('all');
    setRarityFilter('all');
    setSourceFilter('all');
    setDetailItem(null);
    setLoadError('');
  };

  const currentItems = useMemo(
    () => sectionDataMap[activeCacheKey] || [],
    [sectionDataMap, activeCacheKey]
  );

  const rarityOptions = useMemo(
    () => [
      { value: 'all', label: t('compendium.anyRarity', 'Любая редкость') },
      { value: 'Обычный', label: t('compendium.rarityCommon', 'Обычный') },
      { value: 'Необычный', label: t('compendium.rarityUncommon', 'Необычный') },
      { value: 'Редкий', label: t('compendium.rarityRare', 'Редкий') },
      { value: 'Очень редкий', label: t('compendium.rarityVeryRare', 'Очень редкий') },
      { value: 'Легендарный', label: t('compendium.rarityLegendary', 'Легендарный') },
      { value: 'Артефакт', label: t('compendium.rarityArtifact', 'Артефакт') }
    ],
    [t]
  );

  const classSourceOptions = useMemo(
    () => [
      { value: 'all', label: t('compendium.allSources', 'Все источники') },
      { value: 'core', label: t('compendium.coreSources', 'PHB / SRD (основные)') },
      { value: 'extra', label: t('compendium.extraSources', 'Доп. источники') }
    ],
    [t]
  );

  const raceSourceOptions = useMemo(() => {
    const present = new Map();
    for (const item of currentItems) {
      const grp = getRaceSourceGroup(item);
      if (!present.has(grp.key)) present.set(grp.key, grp);
    }
    const sorted = Array.from(present.values()).sort((a, b) => a.order - b.order);
    return [
      { value: 'all', label: t('compendium.allSources', 'Все источники') },
      ...sorted.map((g) => ({ value: g.key, label: t(g.labelKey, g.fallback) }))
    ];
  }, [currentItems, t]);

  const categoryOptions = useMemo(() => {
    const set = new Set();
    for (const item of currentItems) {
      if (item?.category) set.add(item.category);
    }
    const sorted = Array.from(set).sort((a, b) => a.localeCompare(b, langTag));
    return [
      { value: 'all', label: t('compendium.allCategories', 'Все категории') },
      ...sorted.map((c) => ({ value: c, label: c }))
    ];
  }, [currentItems, t, langTag]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = currentItems.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (activeSection === 'magic_items' && rarityFilter !== 'all' && item.rarity !== rarityFilter) {
        return false;
      }
      if (activeSection === 'classes' && sourceFilter !== 'all') {
        const core = isCoreClassSource(item.source);
        if (sourceFilter === 'core' && !core) return false;
        if (sourceFilter === 'extra' && core) return false;
      }
      if (activeSection === 'races' && sourceFilter !== 'all') {
        if (getRaceSourceGroup(item).key !== sourceFilter) return false;
      }
      if (q) {
        const subclassText = Array.isArray(item.subclasses)
          ? item.subclasses.flatMap((sc) =>
              typeof sc === 'string'
                ? [sc]
                : [sc?.name, sc?.source, sc?.description]
            )
          : [];
        const charText =
          item.suggestedCharacteristics && typeof item.suggestedCharacteristics === 'object'
            ? Object.values(item.suggestedCharacteristics)
            : [];
        const detailedFeatText = Array.isArray(item.detailedFeatures)
          ? item.detailedFeatures.flatMap((df) => [df?.name, df?.desc])
          : [];
        const hay = [
          item.name,
          item.category,
          item.source,
          item.rarity,
          item.summary,
          item.description,
          item.lore,
          item.deepLore,
          item.creation,
          item.quickBuild,
          item.appearance,
          item.names,
          item.properties,
          item.damageType,
          item.primaryAbility,
          item.prerequisite,
          item.skills,
          item.equipment,
          item.feature,
          ...(Array.isArray(item.traits) ? item.traits : []),
          ...(Array.isArray(item.subraces) ? item.subraces : []),
          ...(Array.isArray(item.benefits) ? item.benefits : []),
          ...(Array.isArray(item.equipmentDetails) ? item.equipmentDetails : []),
          ...(Array.isArray(item.features) ? item.features : []),
          ...detailedFeatText,
          ...charText,
          ...subclassText
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (activeSection === 'magic_items') {
      list.sort(
        (a, b) =>
          (RARITY_ORDER[a.rarity] || 99) - (RARITY_ORDER[b.rarity] || 99) ||
          (a.name || '').localeCompare(b.name || '', langTag)
      );
    } else if (activeSection === 'classes') {
      list.sort(
        (a, b) =>
          getClassSourceGroup(a).order - getClassSourceGroup(b).order ||
          (a.name || '').localeCompare(b.name || '', langTag)
      );
    } else if (activeSection === 'races') {
      list.sort(
        (a, b) =>
          getRaceSourceGroup(a).order - getRaceSourceGroup(b).order ||
          (a.name || '').localeCompare(b.name || '', langTag)
      );
    }
    return list;
  }, [currentItems, searchQuery, categoryFilter, rarityFilter, sourceFilter, activeSection, langTag]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
      categoryFilter !== 'all' ||
      (activeSection === 'magic_items' && rarityFilter !== 'all') ||
      ((activeSection === 'classes' || activeSection === 'races') && sourceFilter !== 'all')
  );

  const raceFilterKey = `${activeSection}|${searchQuery.trim().toLowerCase()}|${categoryFilter}|${sourceFilter}`;
  const isMimicSearch = /мимик|mimic/i.test(searchQuery.trim());
  const visibleRaceCount =
    racePageState.key === raceFilterKey ? racePageState.count : RACES_PAGE_SIZE;
  const visibleItems =
    activeSection === 'races' ? filteredItems.slice(0, visibleRaceCount) : filteredItems;
  const remainingItemsCount = Math.max(0, filteredItems.length - visibleItems.length);

  const isFeatKnown = (feat) => {
    if (!feat) return false;
    if (feat.id && knownFeatIds.includes(String(feat.id))) return true;
    const norm = String(feat.name || '').trim().toLowerCase();
    return Boolean(norm && knownFeatNames.includes(norm));
  };

  const handleAddClick = (rawItem) => {
    if (!rawItem) return;
    if (activeSection === 'feats') {
      if (!onAddFeat) return;
      if (!activeChar) {
        showToast?.(t('compendium.selectCharFirstFeat', 'Выберите персонажа, чтобы добавить черту.'));
        return;
      }
      const added = onAddFeat(rawItem);
      if (added) {
        setRecentlyAddedId(rawItem.id);
        if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
        addedTimerRef.current = setTimeout(() => setRecentlyAddedId(''), 1400);
      }
      return;
    }
    if (!onAddToBackpack) return;
    if (!activeChar) {
      showToast?.(t('compendium.selectCharFirst', 'Выберите персонажа, чтобы добавить предмет в рюкзак.'));
      return;
    }
    const isEquippable =
      rawItem.equippable !== undefined
        ? Boolean(rawItem.equippable)
        : activeSection === 'armor' || activeSection === 'weapons';
    const isStackable =
      rawItem.stackable !== undefined
        ? Boolean(rawItem.stackable)
        : activeSection === 'gear' && !isEquippable;

    const normalized = {
      ...rawItem,
      section: activeSection,
      weight: getNumericWeight(rawItem),
      quantity: 1,
      equipped: false,
      equippable: isEquippable,
      stackable: isStackable
    };
    onAddToBackpack(normalized);

    setRecentlyAddedId(rawItem.id);
    if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    addedTimerRef.current = setTimeout(() => setRecentlyAddedId(''), 1400);
  };

  const sectionMeta = getSectionMeta(activeSection);
  const sectionLabel = t(`compendium.${activeSection}`, sectionMeta.label);
  const SectionIcon = sectionMeta.icon;
  const isLoading = Boolean(STATIC_LOADERS[activeSection]) && !sectionDataMap[activeCacheKey] && !loadError;

  return (
    <div className="ud-compendium-scope space-y-5 font-serif">
      {/* Frameless Open Title + Sculpted Heraldic Section Tabs */}
      <section className="ud-compendium-header pt-2 pb-1 space-y-4">
        <div className="flex flex-col items-center text-center gap-1.5">
          <h2 className="ud-compendium-title text-xl sm:text-3xl font-bold text-amber-300 flex items-center justify-center gap-3 w-full">
            <Library className="w-5 h-5 sm:w-6 sm:h-6 text-amber-400 shrink-0" />
            <span>{t('compendium.title', 'Компендиум')}</span>
          </h2>
          <p className="text-[11px] sm:text-xs text-slate-300/85 max-w-2xl px-2 drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
            {t('compendium.subtitle', 'Справочник правил D&D 5e: классы, существа, расы, черты, реликвии и экипировка')}
          </p>
        </div>

        {/* 10 section tabs — sculpted hexagonal/ribbon plates */}
        <nav
          className="ud-compendium-tabs flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 pt-3"
          aria-label={t('compendium.title', 'Разделы компендиума')}
        >
          {COMPENDIUM_SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                data-active={active ? 'true' : 'false'}
                data-variant={sec.variant || undefined}
                onClick={() => handleSelectSection(sec.id)}
                className="ud-compendium-tab cursor-pointer whitespace-nowrap"
              >
                <span className="ud-compendium-tab-inner px-4 sm:px-5 py-1.5 text-xs font-bold flex items-center gap-1.5">
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{t(`compendium.${sec.id}`, sec.label)}</span>
                </span>
              </button>
            );
          })}
        </nav>
      </section>

      {/* Active Section Content */}
      {activeSection === 'bestiary' ? (
        <BestiaryTab
          user={user}
          effectiveUid={effectiveUid}
          bestiaryEntries={bestiaryEntries}
          isLoadingBase={isLoadingBestiary}
          battlePickMode={bestiaryPickMode}
          onPickForBattle={onPickMonsterForBattle}
          onCancelBattlePick={onCancelBestiaryPick}
          onRoll={onRoll}
          showToast={showToast}
        />
      ) : activeSection === 'spells' ? (
        <GrimoireModal
          isOpen
          embedded
          onAddSpell={onAddSpell}
          onRemoveSpell={onRemoveSpell}
          customSpells={customSpells}
          onSaveCustomSpell={onSaveCustomSpell}
          onDeleteCustomSpell={onDeleteCustomSpell}
          knownSpellIds={knownSpellIds}
          knownSpellNames={knownSpellNames}
          characterClass={activeChar?.className || ''}
          onBackToCharacter={onBackToCharacter}
        />
      ) : activeSection === 'beginners' || activeSection === 'handbook' ? (
        isLoading ? (
          <div className="ud-ornate rounded-2xl p-12 flex flex-col items-center justify-center gap-3 text-slate-400">
            <div className="w-8 h-8 rounded-full border-2 border-amber-500/30 border-t-amber-400 animate-spin" />
            <span className="text-xs tracking-wider uppercase text-amber-300/90">
              {t('compendium.loadingSection', 'Загрузка раздела')} «{sectionLabel}»...
            </span>
          </div>
        ) : loadError ? (
          <div className="ud-ornate rounded-2xl p-10 text-center text-rose-300 text-sm">
            {t('compendium.loadError', loadError)}
          </div>
        ) : (
          <CompendiumReferenceView
            key={`${activeSection}_${langTag}`}
            mode={activeSection}
            title={
              activeSection === 'beginners'
                ? t('compendium.beginners', 'Новичкам')
                : t('compendium.handbook', 'Справочник')
            }
            subtitle={
              activeSection === 'beginners'
                ? t('compendium.beginnersSubtitle', 'Быстрый старт в D&D 5e: как играть, как работают характеристики, все основные формулы и ответы на частые вопросы.')
                : t('compendium.handbookSubtitle', 'Удобный справочник по ключевым правилам: движения и действия, окружение, урон, хиты/смерть/отдых, характеристики, происхождение, состояния и болезни.')
            }
            categories={currentItems}
          />
        )
      ) : (
        <div className="space-y-4">
          {/* Search & Section Filter Bar */}
          <div className="ud-ornate ud-compendium-filters rounded-2xl p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-200">
                <SectionIcon className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{sectionLabel}</span>
                {!isLoading && (
                  <span className="text-[11px] font-mono font-normal text-slate-400">
                    ({filteredItems.length}
                    {filteredItems.length !== currentItems.length
                      ? ` ${t('compendium.of', 'из')} ${currentItems.length}`
                      : ''}
                    )
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setCategoryFilter('all');
                      setRarityFilter('all');
                      setSourceFilter('all');
                    }}
                    className="text-[11px] font-semibold text-amber-300/90 hover:text-amber-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{t('common.reset', 'Сбросить')}</span>
                  </button>
                )}

                <div
                  className="ud-bestiary-view-switch inline-flex items-center p-0.5 gap-0.5"
                  role="group"
                  aria-label="View mode"
                >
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
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <div
                className={`relative ${
                  activeSection === 'magic_items' || activeSection === 'classes' || activeSection === 'races'
                    ? 'md:col-span-6'
                    : 'md:col-span-8'
                }`}
              >
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder={`${t('compendium.searchInSection', 'Поиск в разделе')} «${sectionLabel}»...`}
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

              <div
                className={
                  activeSection === 'magic_items' || activeSection === 'classes' || activeSection === 'races'
                    ? 'md:col-span-3'
                    : 'md:col-span-4'
                }
              >
                <FantasySelect
                  accent="gold"
                  value={categoryFilter}
                  options={categoryOptions}
                  onChange={setCategoryFilter}
                  triggerClassName="py-2 rounded-xl"
                  title={t('compendium.colCategory', 'Категория')}
                />
              </div>

              {activeSection === 'magic_items' && (
                <div className="md:col-span-3">
                  <FantasySelect
                    accent="gold"
                    value={rarityFilter}
                    options={rarityOptions}
                    onChange={setRarityFilter}
                    triggerClassName="py-2 rounded-xl"
                    align="right"
                    title={t('compendium.anyRarity', 'Редкость')}
                  />
                </div>
              )}

              {(activeSection === 'classes' || activeSection === 'races') && (
                <div className="md:col-span-3">
                  <FantasySelect
                    accent="gold"
                    value={sourceFilter}
                    options={activeSection === 'classes' ? classSourceOptions : raceSourceOptions}
                    onChange={setSourceFilter}
                    triggerClassName="py-2 rounded-xl"
                    align="right"
                    title={t('compendium.colSource', 'Источник')}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Loading / Error / Empty / Cards */}
          {isLoading ? (
            <div className="ud-ornate rounded-2xl p-12 flex flex-col items-center justify-center gap-3 text-slate-400">
              <div className="w-8 h-8 rounded-full border-2 border-amber-500/30 border-t-amber-400 animate-spin" />
              <span className="text-xs tracking-wider uppercase text-amber-300/90">
                {t('compendium.loadingSection', 'Загрузка раздела')} «{sectionLabel}»...
              </span>
            </div>
          ) : loadError ? (
            <div className="ud-ornate rounded-2xl p-10 text-center text-rose-300 text-sm">
              {t('compendium.loadError', loadError)}
            </div>
          ) : filteredItems.length === 0 ? (
            isMimicSearch ? (
              <div className="ud-ornate ud-mimic-bite rounded-2xl p-10 text-center space-y-3 max-w-lg mx-auto">
                <div className="mx-auto w-20 h-16 flex items-center justify-center" aria-hidden="true">
                  <svg viewBox="0 0 88 68" className="w-full h-full drop-shadow-[0_6px_14px_rgba(225,29,72,0.35)]">
                    <path d="M10 34 C10 14, 24 8, 44 8 C64 8, 78 14, 78 34 Z" fill="#3a1c19" stroke="#d9a94e" strokeWidth="2.5" />
                    <path d="M10 34 L78 34 L74 60 L14 60 Z" fill="#2c1514" stroke="#d9a94e" strokeWidth="2.5" />
                    <path d="M16 34 L22 44 L28 34 L34 45 L40 34 L46 45 L52 34 L58 45 L64 34 L70 43 L74 34" fill="#fef3c7" stroke="#b91c1c" strokeWidth="1" />
                    <ellipse cx="44" cy="39" rx="14" ry="5" fill="#e11d48" />
                    <circle cx="31" cy="21" r="4" fill="#fbbf24" />
                    <circle cx="57" cy="21" r="4" fill="#fbbf24" />
                    <circle cx="31" cy="21" r="1.8" fill="#110a0d" />
                    <circle cx="57" cy="21" r="1.8" fill="#110a0d" />
                  </svg>
                </div>
                <p className="text-base font-bold text-rose-200">
                  {t('compendium.mimicTitle', 'Ой! Это был мимик!')}
                </p>
                <p className="text-xs text-slate-300/90 leading-relaxed">
                  {t('compendium.mimicDesc', 'Сундук клацнул зубами и проглотил все результаты в этом разделе. Поищи настоящего мимика в Бестиарии!')}
                </p>
                <button
                  type="button"
                  onClick={() => handleSelectSection('bestiary')}
                  className="ud-btn-obsidian px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Skull className="w-3.5 h-3.5 text-rose-300" />
                  <span>{t('compendium.mimicBtn', 'Заглянуть в Бестиарий')}</span>
                </button>
              </div>
            ) : (
              <div className="ud-ornate rounded-2xl p-12 text-center space-y-2">
                <Filter className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-sm font-bold text-slate-300">
                  {t('compendium.nothingFound', 'Ничего не найдено')}
                </p>
                <p className="text-xs text-slate-500">
                  {t('compendium.tryResetFilters', 'Попробуйте изменить запрос или сбросить фильтры.')}
                </p>
              </div>
            )
          ) : viewMode === 'gallery' ? (
            <div
              className={
                activeSection === 'races' ||
                activeSection === 'backgrounds' ||
                activeSection === 'classes' ||
                activeSection === 'magic_items'
                  ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5'
                  : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5'
              }
            >
              {visibleItems.map((item, idx) => {
                const isFeat = activeSection === 'feats';
                const showAdd = isFeat ? Boolean(onAddFeat) : canAddItemToBackpack(activeSection, item);
                const justAdded = isFeat ? (isFeatKnown(item) || recentlyAddedId === item.id) : recentlyAddedId === item.id;
                const rarityTier = item.rarity ? RARITY_TIER_MAP[item.rarity] || 'common' : '';
                const subclassCount = Array.isArray(item.subclasses) ? item.subclasses.length : 0;
                const raceCardImg = activeSection === 'races' ? getRaceCardImage(item.id) : null;
                const raceArtMeta = activeSection === 'races' ? getRaceArtwork(item.id) : null;
                const classArtMeta = activeSection === 'classes' ? getClassArtwork(item.id) : null;
                const magicItemCardImg = activeSection === 'magic_items' ? getMagicItemCardImage(item.id) : null;
                const magicItemArtMeta = activeSection === 'magic_items' ? getMagicItemArtwork(item.id) : null;
                const cardImg =
                  activeSection === 'races'
                    ? raceCardImg
                    : activeSection === 'magic_items'
                    ? magicItemCardImg
                    : classArtMeta?.url || null;
                const cardArtMeta =
                  activeSection === 'races'
                    ? raceArtMeta
                    : activeSection === 'magic_items'
                    ? magicItemArtMeta
                    : classArtMeta;
                const classGroup = getSourceGroupForSection(activeSection, item);
                const prevClassGroup =
                  classGroup && idx > 0
                    ? getSourceGroupForSection(activeSection, visibleItems[idx - 1])
                    : null;
                const showGroupDivider =
                  Boolean(classGroup) && (!prevClassGroup || prevClassGroup.key !== classGroup.key);
                return (
                  <Fragment key={item.id}>
                    {showGroupDivider && (
                      <div
                        className={`col-span-full flex items-center gap-3 ${
                          idx === 0 ? 'pt-0.5 pb-0.5' : 'pt-5 pb-0.5'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="h-px flex-1 bg-gradient-to-r from-transparent via-amber-400/50 to-amber-400/20"
                        />
                        <span className="inline-flex items-center gap-2 text-[10.5px] sm:text-[11px] font-bold uppercase tracking-[0.18em] text-amber-300/90 whitespace-nowrap">
                          <span aria-hidden="true" className="w-1.5 h-1.5 rotate-45 border border-amber-300/65 bg-amber-400/20" />
                          <span>{t(classGroup.labelKey, classGroup.fallback)}</span>
                          <span aria-hidden="true" className="w-1.5 h-1.5 rotate-45 border border-amber-300/65 bg-amber-400/20" />
                        </span>
                        <span
                          aria-hidden="true"
                          className="h-px flex-1 bg-gradient-to-l from-transparent via-amber-400/50 to-amber-400/20"
                        />
                      </div>
                    )}
                    <article
                      onClick={() => setDetailItem(item)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setDetailItem(item);
                        }
                      }}
                      className={`ud-compendium-card group relative rounded-2xl flex flex-col justify-between gap-3 cursor-pointer transition-all ${
                        cardImg ? 'overflow-hidden p-0' : 'p-4'
                      } ${isMimicSearch && idx === 0 ? 'ud-mimic-bite' : ''}`}
                    >
                    {isMimicSearch && idx === 0 && (
                      <div className="px-2.5 py-1 rounded-lg bg-rose-950/90 border border-rose-400/60 text-[10.5px] font-bold text-rose-200 self-start">
                        {t('compendium.mimicTitle', 'Ой! Это был мимик!')}
                      </div>
                    )}
                    {cardImg && (
                      <div className="relative h-44 w-full overflow-hidden bg-slate-950/80 border-b border-amber-500/20">
                        <img
                          src={cardImg}
                          alt={cardArtMeta?.alt || item.name}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          style={{ objectPosition: cardArtMeta?.objectPosition || '50% 14%' }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent pointer-events-none" />
                      </div>
                    )}
                    <div className={cardImg ? 'space-y-2 px-4 pt-1 flex-1' : 'space-y-2'}>
                      {/* Header */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="ud-compendium-card-title text-sm sm:text-base font-bold text-amber-200 leading-snug group-hover:text-amber-100">
                            {item.name}
                          </h3>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10.5px] text-slate-400">
                            {item.category && <span>{item.category}</span>}
                            {item.source && (
                              <span className="text-amber-300/75">· {item.source}</span>
                            )}
                            {item.rarity && (
                              <span
                                className="ud-rarity-pill px-1.5 py-0.5 rounded font-bold"
                                data-rarity={rarityTier}
                              >
                                {RARITY_KEY_MAP[item.rarity] ? t(RARITY_KEY_MAP[item.rarity], item.rarity) : item.rarity}
                              </span>
                            )}
                            {item.attunement && (
                              <span className="text-purple-300/90">· {t('compendium.attunementShort', 'настройка')}</span>
                            )}
                          </div>
                        </div>
                        {item.ac && (
                          <span className="ud-compendium-stat-tag font-mono text-[11px] font-bold px-2 py-0.5 shrink-0 text-sky-300">
                            {t('compendium.ac', 'КД')} {item.ac}
                          </span>
                        )}
                        {item.damage && (
                          <span className="ud-compendium-stat-tag font-mono text-[11px] font-bold px-2 py-0.5 shrink-0 text-rose-300">
                            {item.damage}
                          </span>
                        )}
                      </div>

                      {/* Key compact metadata */}
                      <div className="space-y-1 text-xs text-slate-300">
                        {item.primaryAbility && (
                          <div className="text-[11px] text-slate-400">
                            {t('compendium.primaryAbility', 'Ключевая:')} <span className="text-amber-200">{item.primaryAbility}</span>
                          </div>
                        )}
                        {item.bonuses && (
                          <div className="text-[11px] text-emerald-300/90 font-semibold">
                            {item.bonuses}
                          </div>
                        )}
                        {item.prerequisite && item.prerequisite !== 'Нет' && item.prerequisite !== 'Немає' && item.prerequisite !== 'None' && (
                          <div className="text-[11px] text-rose-300/90">
                            {t('compendium.requirement', 'Требование:')} {item.prerequisite}
                          </div>
                        )}
                        {item.skills && (
                          <div className="text-[11px] text-sky-300/90">
                            {t('compendium.skills', 'Навыки:')} {item.skills}
                          </div>
                        )}
                        {item.damageType && (
                          <div className="text-[11px] text-slate-400">
                            {t('compendium.damageType', 'Тип урона:')} <span className="text-slate-200">{item.damageType}</span>
                            {item.properties && item.properties !== '—'
                              ? ` · ${item.properties}`
                              : ''}
                          </div>
                        )}
                        {activeSection === 'armor' && (item.strengthReq !== '—' || item.stealth !== '—') && (
                          <div className="text-[11px] text-slate-400">
                            {item.strengthReq && item.strengthReq !== '—' && (
                              <span>{t('compendium.reqShort', 'Треб.:')} {item.strengthReq} </span>
                            )}
                            {item.stealth && item.stealth !== '—' && (
                              <span className="text-rose-300/90">· {t('compendium.stealth', 'Скрытность:')} {item.stealth}</span>
                            )}
                          </div>
                        )}
                        {(item.summary || item.description) && (
                          <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">
                            {item.summary || item.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Footer: cost/weight/subclasses + Add to Backpack */}
                    {(item.cost || item.weight !== undefined || showAdd || item.speed || subclassCount > 0) && (
                      <div
                        className={`flex items-center justify-between gap-2 pt-2.5 border-t border-slate-800/70 ${
                          cardImg ? 'px-4 pb-4' : ''
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-mono text-slate-400 tabular-nums">
                          {item.cost && (
                            <span className="inline-flex items-center gap-1 text-amber-300/90">
                              <Coins className="w-3 h-3" /> {item.cost}
                            </span>
                          )}
                          {item.weight !== undefined && (
                            <span className="inline-flex items-center gap-1 text-slate-300">
                              <Scale className="w-3 h-3 text-slate-500" /> {formatWeight(item.weight, lbLabel)}
                            </span>
                          )}
                          {item.speed && <span>{item.speed}</span>}
                          {activeSection === 'classes' && subclassCount > 0 && (
                            <span className="font-serif text-amber-300/80">
                              {getSubclassPlural(subclassCount, t)}
                            </span>
                          )}
                          {activeSection === 'classes' && Array.isArray(item.progression) && (
                            <span className="font-serif text-slate-500">{t('compendium.lvlRange', 'ур. 1–20')}</span>
                          )}
                        </div>

                        {showAdd && (
                          <button
                            type="button"
                            data-added={justAdded ? 'true' : 'false'}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAddClick(item);
                            }}
                            className="ud-add-backpack-btn px-2.5 py-1 text-[11px] font-bold flex items-center gap-1 shrink-0 transition-all cursor-pointer"
                            title={
                              isFeat
                                ? t('compendium.addFeatTooltip', 'Добавить черту в панель «Черты» активного персонажа')
                                : t('compendium.addTooltip', 'Добавить предмет в рюкзак активного персонажа')
                            }
                          >
                            {justAdded ? (
                              <>
                                <Check className="w-3 h-3" />
                                <span>{t('compendium.added', 'Добавлено')}</span>
                              </>
                            ) : (
                              <>
                                <Plus className="w-3 h-3" />
                                <span>
                                  {isFeat
                                    ? t('compendium.addToCharacter', 'Добавить персонажу')
                                    : t('compendium.addToBackpack', 'В рюкзак')}
                                </span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    )}
                    </article>
                  </Fragment>
                );
              })}
            </div>
          ) : (
            /* ======================== COMPENDIUM LIST VIEW ======================== */
            <div className="ud-ornate ud-bestiary-list-panel rounded-2xl overflow-hidden">
              <div className="hidden md:grid grid-cols-12 gap-3 px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 ud-bestiary-list-head">
                {activeSection === 'classes' ? (
                  <>
                    <div className="col-span-3">{t('compendium.colName', 'Название')}</div>
                    <div className="col-span-2">{t('compendium.colHitDie', 'Кость хитов')}</div>
                    <div className="col-span-4">{t('compendium.colPrimaryAbility', 'Осн. характеристики')}</div>
                    <div className="col-span-2">{t('compendium.colSource', 'Источник')}</div>
                    <div className="col-span-1 text-right">{t('compendium.colInfo', 'Инфо')}</div>
                  </>
                ) : activeSection === 'races' ? (
                  <>
                    <div className="col-span-3">{t('compendium.colName', 'Название')}</div>
                    <div className="col-span-3">{t('compendium.colSize', 'Размер')}</div>
                    <div className="col-span-2">{t('compendium.colSpeed', 'Скорость')}</div>
                    <div className="col-span-3">{t('compendium.colBonuses', 'Бонусы')}</div>
                    <div className="col-span-1 text-right">{t('compendium.colInfo', 'Инфо')}</div>
                  </>
                ) : activeSection === 'feats' ? (
                  <>
                    <div className="col-span-3">{t('compendium.colName', 'Название')}</div>
                    <div className="col-span-2">{t('compendium.colCategory', 'Категория')}</div>
                    <div className="col-span-3">{t('compendium.colPrerequisite', 'Требование')}</div>
                    <div className="col-span-3">{t('compendium.colSummary', 'Описание')}</div>
                    <div className="col-span-1 text-right">{t('compendium.colAddShort', 'Лист')}</div>
                  </>
                ) : activeSection === 'backgrounds' ? (
                  <>
                    <div className="col-span-3">{t('compendium.colName', 'Название')}</div>
                    <div className="col-span-3">{t('compendium.colSkills', 'Навыки')}</div>
                    <div className="col-span-3">{t('compendium.colToolsLanguages', 'Инструменты / Языки')}</div>
                    <div className="col-span-2">{t('compendium.colFeature', 'Черта')}</div>
                    <div className="col-span-1 text-right">{t('compendium.colInfo', 'Инфо')}</div>
                  </>
                ) : activeSection === 'magic_items' ? (
                  <>
                    <div className="col-span-4">{t('compendium.colName', 'Название')}</div>
                    <div className="col-span-4">{t('compendium.colCategoryRarity', 'Категория / Редкость')}</div>
                    <div className="col-span-2">{t('compendium.colAttunement', 'Настройка')}</div>
                    <div className="col-span-1">{t('compendium.colSource', 'Источник')}</div>
                    <div className="col-span-1 text-right">{t('compendium.colBackpack', 'Рюкзак')}</div>
                  </>
                ) : activeSection === 'gear' ? (
                  <>
                    <div className="col-span-4">{t('compendium.colName', 'Название')}</div>
                    <div className="col-span-3">{t('compendium.colCategory', 'Категория')}</div>
                    <div className="col-span-2">{t('compendium.colCost', 'Цена')}</div>
                    <div className="col-span-2">{t('compendium.colWeight', 'Вес')}</div>
                    <div className="col-span-1 text-right">{t('compendium.colBackpack', 'Рюкзак')}</div>
                  </>
                ) : activeSection === 'armor' ? (
                  <>
                    <div className="col-span-4">{t('compendium.colName', 'Название')}</div>
                    <div className="col-span-2">{t('compendium.colCategory', 'Категория')}</div>
                    <div className="col-span-2">{t('compendium.colAc', 'КД')}</div>
                    <div className="col-span-3">{t('compendium.colCostWeight', 'Цена / Вес')}</div>
                    <div className="col-span-1 text-right">{t('compendium.colBackpack', 'Рюкзак')}</div>
                  </>
                ) : (
                  <>
                    <div className="col-span-4">{t('compendium.colName', 'Название')}</div>
                    <div className="col-span-2">{t('compendium.colCategory', 'Категория')}</div>
                    <div className="col-span-2">{t('compendium.colDamage', 'Урон')}</div>
                    <div className="col-span-3">{t('compendium.colCostWeight', 'Цена / Вес')}</div>
                    <div className="col-span-1 text-right">{t('compendium.colBackpack', 'Рюкзак')}</div>
                  </>
                )}
              </div>

              <div className="divide-y divide-slate-800/70 ud-bestiary-list-body">
                {visibleItems.map((item, idx) => {
                  const isFeat = activeSection === 'feats';
                  const showAdd = isFeat ? Boolean(onAddFeat) : canAddItemToBackpack(activeSection, item);
                  const justAdded = isFeat ? (isFeatKnown(item) || recentlyAddedId === item.id) : recentlyAddedId === item.id;
                  const rarityTier = item.rarity ? RARITY_TIER_MAP[item.rarity] || 'common' : '';
                  const subclassCount = Array.isArray(item.subclasses) ? item.subclasses.length : 0;
                  const classGroup = getSourceGroupForSection(activeSection, item);
                  const prevClassGroup =
                    classGroup && idx > 0
                      ? getSourceGroupForSection(activeSection, visibleItems[idx - 1])
                      : null;
                  const showGroupDivider =
                    Boolean(classGroup) && (!prevClassGroup || prevClassGroup.key !== classGroup.key);

                  const actionCell = (
                    <div
                      className="md:col-span-1 flex items-center justify-end gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {showAdd ? (
                        <button
                          type="button"
                          data-added={justAdded ? 'true' : 'false'}
                          onClick={() => handleAddClick(item)}
                          className="ud-add-backpack-btn px-2 py-1 text-[10.5px] font-bold flex items-center gap-1 shrink-0 transition-all cursor-pointer whitespace-nowrap"
                          title={
                            isFeat
                              ? t('compendium.addFeatTooltip', 'Добавить черту в панель «Черты» активного персонажа')
                              : t('compendium.addTooltip', 'Добавить в рюкзак активного персонажа')
                          }
                        >
                          {justAdded ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span className="md:hidden">{t('compendium.added', 'Добавлено')}</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3 h-3" />
                              <span className="md:hidden">
                                {isFeat
                                  ? t('compendium.addToCharacter', 'Добавить персонажу')
                                  : t('compendium.addToBackpack', 'В рюкзак')}
                              </span>
                            </>
                          )}
                        </button>
                      ) : (
                        <span className="text-[11px] text-amber-300/75 hidden md:inline">→</span>
                      )}
                    </div>
                  );

                  return (
                    <Fragment key={item.id}>
                      {showGroupDivider && (
                        <div className="px-4 pt-3.5 pb-1.5 flex items-center gap-3 border-t-0">
                          <span
                            aria-hidden="true"
                            className="h-px flex-1 bg-gradient-to-r from-transparent via-amber-400/50 to-amber-400/20"
                          />
                          <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300/90 whitespace-nowrap">
                            <span aria-hidden="true" className="w-1.5 h-1.5 rotate-45 border border-amber-300/65 bg-amber-400/20" />
                            <span>{t(classGroup.labelKey, classGroup.fallback)}</span>
                            <span aria-hidden="true" className="w-1.5 h-1.5 rotate-45 border border-amber-300/65 bg-amber-400/20" />
                          </span>
                          <span
                            aria-hidden="true"
                            className="h-px flex-1 bg-gradient-to-l from-transparent via-amber-400/50 to-amber-400/20"
                          />
                        </div>
                      )}
                      <div
                        onClick={() => setDetailItem(item)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setDetailItem(item);
                          }
                        }}
                        className="ud-bestiary-list-row grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 px-4 py-3 items-center transition-colors cursor-pointer"
                      >
                      {activeSection === 'classes' ? (
                        <>
                          <div className="md:col-span-3 flex items-center gap-2.5 min-w-0">
                            {(() => {
                              const artMeta = getClassArtwork(item.id);
                              if (!artMeta?.url) return null;
                              return (
                                <img
                                  src={artMeta.url}
                                  alt={artMeta.alt || item.name}
                                  loading="lazy"
                                  decoding="async"
                                  className="w-9 h-9 rounded-lg object-cover border border-amber-500/25 shrink-0"
                                  style={{ objectPosition: artMeta.objectPosition || '50% 14%' }}
                                />
                              );
                            })()}
                            <div className="min-w-0">
                              <div className="font-bold text-sm text-amber-200 truncate">{item.name}</div>
                              {subclassCount > 0 && (
                                <div className="text-[10.5px] text-slate-500 truncate">
                                  {getSubclassPlural(subclassCount, t)} · {t('compendium.lvlRange', 'ур. 1–20')}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="md:col-span-2 min-w-0">
                            <span className="font-mono text-xs font-semibold text-amber-200/90">
                              {item.hitDie || '—'}
                            </span>
                          </div>
                          <div className="md:col-span-4 min-w-0 text-xs text-slate-300 truncate">
                            {item.primaryAbility || '—'}
                          </div>
                          <div className="hidden md:block md:col-span-2 min-w-0 text-[11px] text-amber-300/80 truncate">
                            {item.source || '—'}
                          </div>
                        </>
                      ) : activeSection === 'races' ? (
                        <>
                          <div className="md:col-span-3 flex items-center gap-2.5 min-w-0">
                            {(() => {
                              const thumb = getRaceCardImage(item.id);
                              const artMeta = getRaceArtwork(item.id);
                              if (!thumb) return null;
                              return (
                                <img
                                  src={thumb}
                                  alt={artMeta?.alt || item.name}
                                  loading="lazy"
                                  decoding="async"
                                  className="w-9 h-9 rounded-lg object-cover border border-amber-500/25 shrink-0"
                                  style={{ objectPosition: artMeta?.objectPosition || '50% 16%' }}
                                />
                              );
                            })()}
                            <div className="min-w-0">
                              <div className="font-bold text-sm text-amber-200 truncate">{item.name}</div>
                              <div className="text-[11px] text-slate-400 md:hidden truncate">
                                {[item.size, item.speed].filter(Boolean).join(' · ')}
                              </div>
                            </div>
                          </div>
                          <div className="hidden md:block md:col-span-3 min-w-0 text-xs text-slate-300 truncate">
                            {item.category && item.size
                              ? `${item.category} · ${item.size}`
                              : item.size || item.category || '—'}
                          </div>
                          <div className="hidden md:block md:col-span-2 min-w-0 text-xs font-mono text-amber-200/90 truncate">
                            {item.speed || '—'}
                          </div>
                          <div className="md:col-span-3 min-w-0 text-xs text-emerald-300/90 truncate">
                            {item.bonuses || '—'}
                          </div>
                        </>
                      ) : activeSection === 'feats' ? (
                        <>
                          <div className="md:col-span-3 min-w-0">
                            <div className="font-bold text-sm text-amber-200 truncate">{item.name}</div>
                            {item.category && (
                              <div className="text-[11px] text-slate-400 md:hidden truncate">{item.category}</div>
                            )}
                          </div>
                          <div className="hidden md:block md:col-span-2 min-w-0 text-xs text-slate-300 truncate">
                            {item.category || '—'}
                          </div>
                          <div className="md:col-span-3 min-w-0 text-xs text-rose-200/85 truncate">
                            {item.prerequisite || '—'}
                          </div>
                          <div className="hidden md:block md:col-span-3 min-w-0 text-xs text-slate-400 truncate">
                            {item.summary || '—'}
                          </div>
                        </>
                      ) : activeSection === 'backgrounds' ? (
                        <>
                          <div className="md:col-span-3 min-w-0">
                            <div className="font-bold text-sm text-amber-200 truncate">{item.name}</div>
                            {item.skills && (
                              <div className="text-[11px] text-sky-300/85 md:hidden truncate">{item.skills}</div>
                            )}
                          </div>
                          <div className="hidden md:block md:col-span-3 min-w-0 text-xs text-sky-300/90 truncate">
                            {item.skills || '—'}
                          </div>
                          <div className="hidden md:block md:col-span-3 min-w-0 text-xs text-slate-300 truncate">
                            {[item.tools, item.languages]
                              .filter((v) => v && v !== '—' && v !== 'Нет' && v !== 'Немає' && v !== 'None')
                              .join(' · ') || '—'}
                          </div>
                          <div className="md:col-span-2 min-w-0 text-xs text-amber-200/90 truncate">
                            {item.feature || '—'}
                          </div>
                        </>
                      ) : activeSection === 'magic_items' ? (
                        <>
                          <div className="md:col-span-4 flex items-center gap-2.5 min-w-0">
                            {(() => {
                              const thumb = getMagicItemCardImage(item.id);
                              const artMeta = getMagicItemArtwork(item.id);
                              if (!thumb) return null;
                              return (
                                <img
                                  src={thumb}
                                  alt={artMeta?.alt || item.name}
                                  loading="lazy"
                                  decoding="async"
                                  className="w-9 h-9 rounded-lg object-cover border border-amber-500/25 shrink-0"
                                  style={{ objectPosition: artMeta?.objectPosition || '50% 54%' }}
                                />
                              );
                            })()}
                            <div className="min-w-0">
                              <div className="font-bold text-sm text-amber-200 truncate">{item.name}</div>
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400 md:hidden mt-0.5">
                                {item.category && <span>{item.category}</span>}
                                {item.rarity && (
                                  <span
                                    className="ud-rarity-pill px-1.5 py-0.2 rounded font-bold text-[10px]"
                                    data-rarity={rarityTier}
                                  >
                                    {RARITY_KEY_MAP[item.rarity] ? t(RARITY_KEY_MAP[item.rarity], item.rarity) : item.rarity}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="hidden md:flex md:col-span-4 flex-wrap items-center gap-1.5 min-w-0">
                            {item.category && (
                              <span className="text-xs text-slate-300 truncate">{item.category}</span>
                            )}
                            {item.rarity && (
                              <span
                                className="ud-rarity-pill px-1.5 py-0.5 rounded font-bold text-[10px]"
                                data-rarity={rarityTier}
                              >
                                {item.rarity}
                              </span>
                            )}
                          </div>
                          <div className="hidden md:block md:col-span-2 min-w-0 text-xs">
                            {item.attunement ? (
                              <span className="text-purple-300/90 font-semibold">
                                {t('compendium.yes', 'Да')}
                              </span>
                            ) : (
                              <span className="text-slate-500">—</span>
                            )}
                          </div>
                          <div className="hidden md:block md:col-span-1 min-w-0 text-[10.5px] text-amber-300/80 truncate">
                            {item.source || '—'}
                          </div>
                        </>
                      ) : activeSection === 'gear' ? (
                        <>
                          <div className="md:col-span-4 min-w-0">
                            <div className="font-bold text-sm text-amber-200 truncate">{item.name}</div>
                            {item.category && (
                              <div className="text-[11px] text-slate-400 md:hidden truncate">{item.category}</div>
                            )}
                          </div>
                          <div className="hidden md:block md:col-span-3 min-w-0 text-xs text-slate-300 truncate">
                            {item.category || '—'}
                          </div>
                          <div className="hidden md:block md:col-span-2 min-w-0 text-xs font-mono text-amber-300/90 tabular-nums">
                            {item.cost || '—'}
                          </div>
                          <div className="hidden md:block md:col-span-2 min-w-0 text-xs font-mono text-slate-300 tabular-nums">
                            {item.weight !== undefined ? formatWeight(item.weight, lbLabel) : '—'}
                          </div>
                        </>
                      ) : activeSection === 'armor' ? (
                        <>
                          <div className="md:col-span-4 min-w-0">
                            <div className="font-bold text-sm text-amber-200 truncate">{item.name}</div>
                            {item.category && (
                              <div className="text-[11px] text-slate-400 md:hidden truncate">{item.category}</div>
                            )}
                          </div>
                          <div className="hidden md:block md:col-span-2 min-w-0 text-xs text-slate-300 truncate">
                            {item.category || '—'}
                          </div>
                          <div className="md:col-span-2 min-w-0 text-xs font-mono font-semibold text-sky-300 truncate">
                            {item.ac ? `${t('compendium.ac', 'КД')} ${item.ac}` : '—'}
                          </div>
                          <div className="hidden md:flex md:col-span-3 flex-wrap items-center gap-2 text-[11px] font-mono text-slate-400 tabular-nums">
                            {item.cost && <span className="text-amber-300/90">{item.cost}</span>}
                            {item.weight !== undefined && (
                              <span className="text-slate-300">{formatWeight(item.weight, lbLabel)}</span>
                            )}
                            {!item.cost && item.weight === undefined && (
                              <span className="text-slate-600">—</span>
                            )}
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="md:col-span-4 min-w-0">
                            <div className="font-bold text-sm text-amber-200 truncate">{item.name}</div>
                            {item.category && (
                              <div className="text-[11px] text-slate-400 md:hidden truncate">{item.category}</div>
                            )}
                          </div>
                          <div className="hidden md:block md:col-span-2 min-w-0 text-xs text-slate-300 truncate">
                            {item.category || '—'}
                          </div>
                          <div className="md:col-span-2 min-w-0 text-xs font-mono font-semibold text-rose-300 truncate">
                            {item.damage || '—'}
                          </div>
                          <div className="hidden md:flex md:col-span-3 flex-wrap items-center gap-2 text-[11px] font-mono text-slate-400 tabular-nums">
                            {item.cost && <span className="text-amber-300/90">{item.cost}</span>}
                            {item.weight !== undefined && (
                              <span className="text-slate-300">{formatWeight(item.weight, lbLabel)}</span>
                            )}
                            {!item.cost && item.weight === undefined && (
                              <span className="text-slate-600">—</span>
                            )}
                          </div>
                        </>
                      )}

                        {actionCell}
                      </div>
                    </Fragment>
                  );
                })}
              </div>
            </div>
          )}

          {activeSection === 'races' && filteredItems.length > 0 && (
            <div className="pt-4 flex flex-col items-center gap-2.5">
              <div className="text-[11px] text-slate-400">
                {t('compendium.shown', 'Показано')} <strong className="text-slate-200">{visibleItems.length}</strong> {t('compendium.of', 'из')}{' '}
                <strong className="text-slate-200">{filteredItems.length}</strong>
              </div>
              {remainingItemsCount > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setRacePageState({
                      key: raceFilterKey,
                      count: visibleRaceCount + RACES_PAGE_SIZE
                    })
                  }
                  className="ud-btn-obsidian px-5 py-2 text-xs font-bold cursor-pointer transition-colors"
                >
                  {t('compendium.showMore', 'Показать ещё')} ({Math.min(RACES_PAGE_SIZE, remainingItemsCount)})
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Fullscreen Compendium Detail Modal */}
      <CompendiumDetailModal
        item={detailItem}
        sectionId={activeSection}
        sectionLabel={sectionLabel}
        canAdd={Boolean(
          detailItem &&
            (activeSection === 'feats'
              ? Boolean(onAddFeat)
              : canAddItemToBackpack(activeSection, detailItem))
        )}
        justAdded={Boolean(
          detailItem &&
            (activeSection === 'feats'
              ? isFeatKnown(detailItem) || recentlyAddedId === detailItem.id
              : recentlyAddedId === detailItem.id)
        )}
        onClose={handleCloseDetail}
        onAddToBackpack={handleAddClick}
      />
    </div>
  );
}

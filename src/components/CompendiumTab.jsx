import { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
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
  Wand2
} from 'lucide-react';
import BestiaryTab from './BestiaryTab.jsx';
import GrimoireModal from './GrimoireModal.jsx';
import { FantasySelect } from './FantasyControls.jsx';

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
  { id: 'weapons', label: 'Оружие', icon: Sword, addable: true }
];

const STATIC_LOADERS = {
  classes: () => import('../data/compendium/classes.json'),
  races: () => import('../data/compendium/races.json'),
  feats: () => import('../data/compendium/feats.json'),
  backgrounds: () => import('../data/compendium/backgrounds.json'),
  magic_items: () => import('../data/compendium/magic_items.json'),
  gear: () => import('../data/compendium/gear.json'),
  armor: () => import('../data/compendium/armor.json'),
  weapons: () => import('../data/compendium/weapons.json')
};

const SECTION_CACHE = new Map();

const RARITY_ORDER = {
  Обычный: 1,
  Необычный: 2,
  Редкий: 3,
  'Очень редкий': 4,
  Легендарный: 5
};

const RARITY_OPTIONS = [
  { value: 'all', label: 'Любая редкость' },
  { value: 'Обычный', label: 'Обычный' },
  { value: 'Необычный', label: 'Необычный' },
  { value: 'Редкий', label: 'Редкий' },
  { value: 'Очень редкий', label: 'Очень редкий' },
  { value: 'Легендарный', label: 'Легендарный' }
];

const RARITY_TIER_MAP = {
  Обычный: 'common',
  Необычный: 'uncommon',
  Редкий: 'rare',
  'Очень редкий': 'very_rare',
  Легендарный: 'legendary'
};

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

function formatWeight(weightVal) {
  const n = getNumericWeight({ weight: weightVal });
  return Number.isInteger(n) ? `${n} фунт.` : `${n} фунт.`;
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
  knownSpellIds,
  knownSpellNames,
  onBackToCharacter,
  bestiaryPickMode = false,
  onPickMonsterForBattle = null,
  onCancelBestiaryPick = null,
  onRoll,
  showToast
}) {
  const [internalSection, setInternalSection] = useState('classes');
  const activeSection = controlledSection || internalSection;
  const [sectionDataMap, setSectionDataMap] = useState(() => {
    const init = {};
    SECTION_CACHE.forEach((val, key) => {
      init[key] = val;
    });
    return init;
  });
  const [loadError, setLoadError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [rarityFilter, setRarityFilter] = useState('all');
  const [detailItem, setDetailItem] = useState(null);
  const [recentlyAddedId, setRecentlyAddedId] = useState('');
  const addedTimerRef = useRef(null);

  useEffect(() => () => {
    if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
  }, []);

  // Lazy load JSON only when the active static section is opened
  useEffect(() => {
    const loader = STATIC_LOADERS[activeSection];
    if (!loader) return undefined;
    if (SECTION_CACHE.has(activeSection)) return undefined;

    let cancelled = false;

    loader()
      .then((mod) => {
        const rows = Array.isArray(mod?.default) ? mod.default : [];
        SECTION_CACHE.set(activeSection, rows);
        if (!cancelled) {
          setSectionDataMap((prev) => ({ ...prev, [activeSection]: rows }));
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
  }, [activeSection]);

  const handleSelectSection = (nextId) => {
    if (onSectionChange) {
      onSectionChange(nextId);
    } else {
      setInternalSection(nextId);
    }
    setSearchQuery('');
    setCategoryFilter('all');
    setRarityFilter('all');
    setDetailItem(null);
    setLoadError('');
  };

  const currentItems = useMemo(
    () => sectionDataMap[activeSection] || [],
    [sectionDataMap, activeSection]
  );

  const categoryOptions = useMemo(() => {
    const set = new Set();
    for (const item of currentItems) {
      if (item?.category) set.add(item.category);
    }
    const sorted = Array.from(set).sort((a, b) => a.localeCompare(b, 'ru'));
    return [
      { value: 'all', label: 'Все категории' },
      ...sorted.map((c) => ({ value: c, label: c }))
    ];
  }, [currentItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = currentItems.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (activeSection === 'magic_items' && rarityFilter !== 'all' && item.rarity !== rarityFilter) {
        return false;
      }
      if (q) {
        const hay = [
          item.name,
          item.category,
          item.rarity,
          item.summary,
          item.description,
          item.properties,
          item.damageType,
          item.primaryAbility,
          item.prerequisite,
          item.skills,
          item.feature,
          ...(Array.isArray(item.traits) ? item.traits : []),
          ...(Array.isArray(item.features) ? item.features : []),
          ...(Array.isArray(item.subclasses) ? item.subclasses : [])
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
          (a.name || '').localeCompare(b.name || '', 'ru')
      );
    }
    return list;
  }, [currentItems, searchQuery, categoryFilter, rarityFilter, activeSection]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() || categoryFilter !== 'all' || (activeSection === 'magic_items' && rarityFilter !== 'all')
  );

  const handleAddClick = (rawItem) => {
    if (!onAddToBackpack || !rawItem) return;
    if (!activeChar) {
      showToast?.('Выберите персонажа, чтобы добавить предмет в рюкзак.');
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
  const SectionIcon = sectionMeta.icon;
  const isLoading = Boolean(STATIC_LOADERS[activeSection]) && !sectionDataMap[activeSection] && !loadError;

  return (
    <div className="ud-compendium-scope space-y-5 font-serif">
      {/* Ornate Header + 9-Section Navigation Strip */}
      <section className="ud-ornate ud-compendium-header rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col items-center text-center gap-1">
          <h2 className="ud-compendium-title text-lg sm:text-2xl font-bold text-amber-300 flex items-center justify-center gap-2.5 w-full">
            <BookOpen className="w-5 h-5 text-amber-400 shrink-0" />
            <span>Компендиум</span>
          </h2>
          <p className="text-[11px] sm:text-xs text-slate-400">
            Справочник правил D&amp;D 5e: классы, существа, расы, черты, реликвии и экипировка
          </p>
        </div>

        {/* 9 section tabs */}
        <nav
          className="ud-compendium-tabs flex flex-wrap items-center justify-center gap-1.5 pt-2"
          aria-label="Разделы компендиума"
        >
          {COMPENDIUM_SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                data-active={active ? 'true' : 'false'}
                onClick={() => handleSelectSection(sec.id)}
                className="ud-compendium-tab px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{sec.label}</span>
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
          knownSpellIds={knownSpellIds}
          knownSpellNames={knownSpellNames}
          characterClass={activeChar?.className || ''}
          onBackToCharacter={onBackToCharacter}
        />
      ) : (
        <div className="space-y-4">
          {/* Search & Section Filter Bar */}
          <div className="ud-ornate ud-compendium-filters rounded-2xl p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-200">
                <SectionIcon className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{sectionMeta.label}</span>
                {!isLoading && (
                  <span className="text-[11px] font-mono font-normal text-slate-400">
                    ({filteredItems.length}
                    {filteredItems.length !== currentItems.length ? ` из ${currentItems.length}` : ''})
                  </span>
                )}
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCategoryFilter('all');
                    setRarityFilter('all');
                  }}
                  className="text-[11px] font-semibold text-amber-300/90 hover:text-amber-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Сбросить</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <div
                className={`relative ${
                  activeSection === 'magic_items' ? 'md:col-span-6' : 'md:col-span-8'
                }`}
              >
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder={`Поиск в разделе «${sectionMeta.label}»...`}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="ud-bestiary-input w-full pl-8 pr-8 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-amber-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 cursor-pointer"
                    aria-label="Очистить поиск"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className={activeSection === 'magic_items' ? 'md:col-span-3' : 'md:col-span-4'}>
                <FantasySelect
                  accent="gold"
                  value={categoryFilter}
                  options={categoryOptions}
                  onChange={setCategoryFilter}
                  triggerClassName="py-2 rounded-xl"
                  title="Фильтр по категории"
                />
              </div>

              {activeSection === 'magic_items' && (
                <div className="md:col-span-3">
                  <FantasySelect
                    accent="gold"
                    value={rarityFilter}
                    options={RARITY_OPTIONS}
                    onChange={setRarityFilter}
                    triggerClassName="py-2 rounded-xl"
                    align="right"
                    title="Фильтр по редкости"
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
                Загрузка раздела «{sectionMeta.label}»...
              </span>
            </div>
          ) : loadError ? (
            <div className="ud-ornate rounded-2xl p-10 text-center text-rose-300 text-sm">
              {loadError}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="ud-ornate rounded-2xl p-12 text-center space-y-2">
              <Filter className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-sm font-bold text-slate-300">Ничего не найдено</p>
              <p className="text-xs text-slate-500">
                Попробуйте изменить запрос или сбросить фильтры.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredItems.map((item) => {
                const showAdd = canAddItemToBackpack(activeSection, item);
                const justAdded = recentlyAddedId === item.id;
                const rarityTier = item.rarity ? RARITY_TIER_MAP[item.rarity] || 'common' : '';
                return (
                  <article
                    key={item.id}
                    onClick={() => setDetailItem(item)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setDetailItem(item);
                      }
                    }}
                    className="ud-compendium-card group rounded-2xl p-4 flex flex-col justify-between gap-3 cursor-pointer transition-all"
                  >
                    <div className="space-y-2">
                      {/* Header */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="ud-compendium-card-title text-sm sm:text-base font-bold text-amber-200 leading-snug group-hover:text-amber-100">
                            {item.name}
                          </h3>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10.5px] text-slate-400">
                            {item.category && <span>{item.category}</span>}
                            {item.rarity && (
                              <span
                                className="ud-rarity-pill px-1.5 py-0.5 rounded font-bold"
                                data-rarity={rarityTier}
                              >
                                {item.rarity}
                              </span>
                            )}
                            {item.attunement && (
                              <span className="text-purple-300/90">· настройка</span>
                            )}
                          </div>
                        </div>
                        {item.hitDie && (
                          <span className="ud-compendium-stat-tag font-mono text-[11px] font-bold px-2 py-0.5 shrink-0">
                            {item.hitDie}
                          </span>
                        )}
                        {item.ac && (
                          <span className="ud-compendium-stat-tag font-mono text-[11px] font-bold px-2 py-0.5 shrink-0 text-sky-300">
                            КД {item.ac}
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
                            Ключевая: <span className="text-amber-200">{item.primaryAbility}</span>
                          </div>
                        )}
                        {item.bonuses && (
                          <div className="text-[11px] text-emerald-300/90 font-semibold">
                            {item.bonuses}
                          </div>
                        )}
                        {item.prerequisite && item.prerequisite !== 'Нет' && (
                          <div className="text-[11px] text-rose-300/90">
                            Требование: {item.prerequisite}
                          </div>
                        )}
                        {item.skills && (
                          <div className="text-[11px] text-sky-300/90">
                            Навыки: {item.skills}
                          </div>
                        )}
                        {item.damageType && (
                          <div className="text-[11px] text-slate-400">
                            Тип урона: <span className="text-slate-200">{item.damageType}</span>
                            {item.properties && item.properties !== '—'
                              ? ` · ${item.properties}`
                              : ''}
                          </div>
                        )}
                        {activeSection === 'armor' && (item.strengthReq !== '—' || item.stealth !== '—') && (
                          <div className="text-[11px] text-slate-400">
                            {item.strengthReq && item.strengthReq !== '—' && (
                              <span>Треб.: {item.strengthReq} </span>
                            )}
                            {item.stealth && item.stealth !== '—' && (
                              <span className="text-rose-300/90">· Скрытность: {item.stealth}</span>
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

                    {/* Footer: cost/weight + Add to Backpack */}
                    {(item.cost || item.weight !== undefined || showAdd || item.speed) && (
                      <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-800/70">
                        <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-mono text-slate-400 tabular-nums">
                          {item.cost && (
                            <span className="inline-flex items-center gap-1 text-amber-300/90">
                              <Coins className="w-3 h-3" /> {item.cost}
                            </span>
                          )}
                          {item.weight !== undefined && (
                            <span className="inline-flex items-center gap-1 text-slate-300">
                              <Scale className="w-3 h-3 text-slate-500" /> {formatWeight(item.weight)}
                            </span>
                          )}
                          {item.speed && <span>{item.speed}</span>}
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
                            title="Добавить предмет в рюкзак активного персонажа"
                          >
                            {justAdded ? (
                              <>
                                <Check className="w-3 h-3" />
                                <span>Добавлено</span>
                              </>
                            ) : (
                              <>
                                <Plus className="w-3 h-3" />
                                <span>В рюкзак</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Ornate Detail Modal (non-scrolling outer ud-ornate frame) */}
      {detailItem &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onMouseDown={() => setDetailItem(null)}
            className="fixed inset-0 z-[9998] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onMouseDown={(e) => e.stopPropagation()}
              className="ud-ornate ud-compendium-modal w-full max-w-xl rounded-2xl bg-slate-900 border border-amber-500/40 shadow-2xl overflow-hidden"
            >
              <div className="ud-homm-scroll max-h-[84vh] overflow-y-auto p-5 sm:p-6 space-y-4 font-serif text-slate-100">
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800/80">
                  <div>
                    <h3 className="ud-compendium-card-title text-lg sm:text-xl font-extrabold text-amber-300">
                      {detailItem.name}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-400">
                      {detailItem.category && <span>{detailItem.category}</span>}
                      {detailItem.rarity && (
                        <span
                          className="ud-rarity-pill px-2 py-0.5 rounded font-bold text-[11px]"
                          data-rarity={RARITY_TIER_MAP[detailItem.rarity] || 'common'}
                        >
                          {detailItem.rarity}
                        </span>
                      )}
                      {detailItem.attunement && (
                        <span className="text-purple-300 font-semibold">· требует настройки</span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetailItem(null)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                    aria-label="Закрыть"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Stat chips */}
                <div className="flex flex-wrap gap-2 text-xs font-mono">
                  {detailItem.hitDie && (
                    <span className="ud-compendium-stat-tag px-2.5 py-1">Кость хитов: {detailItem.hitDie}</span>
                  )}
                  {detailItem.ac && (
                    <span className="ud-compendium-stat-tag px-2.5 py-1 text-sky-300">КД: {detailItem.ac}</span>
                  )}
                  {detailItem.damage && (
                    <span className="ud-compendium-stat-tag px-2.5 py-1 text-rose-300">
                      Урон: {detailItem.damage} {detailItem.damageType || ''}
                    </span>
                  )}
                  {detailItem.cost && (
                    <span className="ud-compendium-stat-tag px-2.5 py-1 text-amber-300">Цена: {detailItem.cost}</span>
                  )}
                  {detailItem.weight !== undefined && (
                    <span className="ud-compendium-stat-tag px-2.5 py-1">Вес: {formatWeight(detailItem.weight)}</span>
                  )}
                  {detailItem.size && (
                    <span className="ud-compendium-stat-tag px-2.5 py-1">Размер: {detailItem.size}</span>
                  )}
                  {detailItem.speed && (
                    <span className="ud-compendium-stat-tag px-2.5 py-1">Скорость: {detailItem.speed}</span>
                  )}
                </div>

                {(detailItem.summary || detailItem.description) && (
                  <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                    {detailItem.summary || detailItem.description}
                  </p>
                )}

                <div className="space-y-2 text-xs text-slate-300">
                  {detailItem.primaryAbility && (
                    <div><strong className="text-amber-300">Ключевая характеристика:</strong> {detailItem.primaryAbility}</div>
                  )}
                  {detailItem.savingThrows && (
                    <div><strong className="text-amber-300">Спасброски:</strong> {detailItem.savingThrows}</div>
                  )}
                  {detailItem.armorProf && (
                    <div><strong className="text-amber-300">Доспехи:</strong> {detailItem.armorProf}</div>
                  )}
                  {detailItem.weaponProf && (
                    <div><strong className="text-amber-300">Оружие:</strong> {detailItem.weaponProf}</div>
                  )}
                  {detailItem.bonuses && (
                    <div><strong className="text-emerald-300">Бонусы характеристик:</strong> {detailItem.bonuses}</div>
                  )}
                  {detailItem.prerequisite && (
                    <div><strong className="text-rose-300">Требование:</strong> {detailItem.prerequisite}</div>
                  )}
                  {detailItem.skills && (
                    <div><strong className="text-sky-300">Навыки:</strong> {detailItem.skills}</div>
                  )}
                  {detailItem.tools && detailItem.tools !== 'Нет' && (
                    <div><strong className="text-amber-300">Инструменты:</strong> {detailItem.tools}</div>
                  )}
                  {detailItem.languages && detailItem.languages !== 'Нет' && (
                    <div><strong className="text-amber-300">Языки:</strong> {detailItem.languages}</div>
                  )}
                  {detailItem.feature && (
                    <div><strong className="text-amber-300">Умение предыстории:</strong> {detailItem.feature}</div>
                  )}
                  {detailItem.properties && detailItem.properties !== '—' && (
                    <div><strong className="text-amber-300">Свойства:</strong> {detailItem.properties}</div>
                  )}
                  {detailItem.strengthReq && detailItem.strengthReq !== '—' && (
                    <div><strong className="text-amber-300">Требование к Силе:</strong> {detailItem.strengthReq}</div>
                  )}
                  {detailItem.stealth && detailItem.stealth !== '—' && (
                    <div><strong className="text-rose-300">Скрытность:</strong> {detailItem.stealth}</div>
                  )}
                </div>

                {Array.isArray(detailItem.features) && detailItem.features.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                      Ключевые умения
                    </h4>
                    <ul className="list-disc list-inside space-y-1 text-xs text-slate-300">
                      {detailItem.features.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {Array.isArray(detailItem.subclasses) && detailItem.subclasses.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                      Подклассы
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {detailItem.subclasses.map((sc) => (
                        <span key={sc} className="ud-compendium-stat-tag px-2 py-0.5 text-[11px]">
                          {sc}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {Array.isArray(detailItem.traits) && detailItem.traits.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                      Особенности
                    </h4>
                    <ul className="list-disc list-inside space-y-1 text-xs text-slate-300">
                      {detailItem.traits.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {canAddItemToBackpack(activeSection, detailItem) && (
                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800/80">
                    <button
                      type="button"
                      data-added={recentlyAddedId === detailItem.id ? 'true' : 'false'}
                      onClick={() => handleAddClick(detailItem)}
                      className="ud-add-backpack-btn px-4 py-2 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      {recentlyAddedId === detailItem.id ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Добавлено в рюкзак</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4" />
                          <span>В рюкзак</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

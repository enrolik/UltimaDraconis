import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Plus,
  Check,
  Shield,
  Sword,
  Sparkles,
  Coins,
  Scale,
  BookOpen,
  Table2,
  GitBranch,
  Heart,
  ScrollText,
  Compass,
  Zap,
  Layers,
  Package,
  Users,
  Feather,
  ListChecks,
  Search,
  X,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { useI18n } from '../i18n/useI18n.js';
import ClassArtworkBackdrop from './ClassArtworkBackdrop.jsx';
import { getClassArtwork } from '../constants/classArt.js';
import { getRaceArtwork } from '../constants/raceArt.js';

const RARITY_TIER_MAP = {
  Обычный: 'common',
  Необычный: 'uncommon',
  Редкий: 'rare',
  'Очень редкий': 'very_rare',
  Легендарный: 'legendary',
  Артефакт: 'artifact'
};

function formatWeight(weightVal) {
  const n = Number(weightVal);
  if (!Number.isFinite(n) || n < 0) return '0 фунт.';
  return `${n} фунт.`;
}

function renderSlotCircleHeaders(slotCircles) {
  if (!slotCircles) return null;
  return Array.from({ length: slotCircles }, (_, i) => (
    <th
      key={`sl_${i + 1}`}
      className="px-2 py-2.5 text-center font-mono text-[10.5px] font-bold whitespace-nowrap"
      title={`Ячейки ${i + 1}-го круга`}
    >
      {i + 1}
    </th>
  ));
}

function splitTopLevelFeatures(rawText) {
  const str = String(rawText || '').trim();
  if (!str || str === '—' || str === '-') return [];
  const parts = [];
  let current = '';
  let depth = 0;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    if (ch === '(') depth += 1;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) {
      const cleaned = current.trim();
      if (cleaned) parts.push(cleaned);
      current = '';
    } else {
      current += ch;
    }
  }
  const tail = current.trim();
  if (tail) parts.push(tail);
  return parts;
}

function normalizeFeatureLabel(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/(^|\s)(уровень|уровня|ур\.?|круг|круга|улучшение|способность)(?=$|\s)/g, ' ')
    .replace(/[^a-zа-яё0-9]+/gi, ' ')
    .trim();
}

function isSubclassPlaceholderFeature(label) {
  const s = String(label || '').trim().toLowerCase();
  return /^(умение\s+(пути|коллегии|домена|школы|круга|ордена|клятвы|священной\s+клятвы|архетипа|воинского\s+архетипа|покровителя|происхождения|традиции|магической\s+традиции|ремесла|конклава|специализации|подкласса|охоты|академии|академической\s+дисциплины|бойцовского\s+клуба|военной\s+академии|поля\s+исследований|спиритизма|эзотерического\s+ордена|дисциплины)|первобытный\s+путь|коллегия\s+бардов|божественный\s+домен|круг\s+друидов|воинский\s+архетип|монашеская\s+традиция|священная\s+клятва|архетип\s+следопыта|архетип\s+плута|происхождение\s+чародея|потусторонний\s+покровитель|магическая\s+традиция|школа\s+тяжёлых\s+ударов)(?=$|[\s,(.:;–—-])/i.test(
    s
  );
}

export default function CompendiumDetailModal({
  item,
  sectionId,
  sectionLabel,
  canAdd,
  justAdded,
  onClose,
  onAddToBackpack
}) {
  const { t } = useI18n();
  const [classTabState, setClassTabState] = useState({ itemId: null, tab: 'overview' });
  const classTab = classTabState.itemId === item?.id ? classTabState.tab : 'overview';
  const setClassTab = (tab) => setClassTabState({ itemId: item?.id ?? null, tab });

  const [subclassOriginState, setSubclassOriginState] = useState({ itemId: null, origin: 'all' });
  const subclassOrigin =
    subclassOriginState.itemId === item?.id ? subclassOriginState.origin : 'all';
  const setSubclassOrigin = (origin) =>
    setSubclassOriginState({ itemId: item?.id ?? null, origin });

  const [subclassSearchState, setSubclassSearchState] = useState({ itemId: null, query: '' });
  const subclassSearch =
    subclassSearchState.itemId === item?.id ? subclassSearchState.query : '';
  const setSubclassSearch = (query) =>
    setSubclassSearchState({ itemId: item?.id ?? null, query });

  const [expandedSubclassesState, setExpandedSubclassesState] = useState({ itemId: null, keys: [] });
  const expandedSubclassKeys =
    expandedSubclassesState.itemId === item?.id ? expandedSubclassesState.keys : [];
  const toggleSubclass = (key) => {
    setExpandedSubclassesState((prev) => {
      const current = prev.itemId === item?.id ? prev.keys : [];
      const next = current.includes(key)
        ? current.filter((k) => k !== key)
        : [...current, key];
      return { itemId: item?.id ?? null, keys: next };
    });
  };
  const setAllSubclassesExpanded = (keys) => {
    setExpandedSubclassesState({ itemId: item?.id ?? null, keys });
  };

  const [tableSubclassState, setTableSubclassState] = useState({ itemId: null, idx: -1 });
  const selectedTableSubclassIdx =
    tableSubclassState.itemId === item?.id ? tableSubclassState.idx : -1;
  const setSelectedTableSubclassIdx = (idx) =>
    setTableSubclassState({ itemId: item?.id ?? null, idx });

  const [tableSubclassMenuOpen, setTableSubclassMenuOpen] = useState(false);
  const [highlightedAnchorKey, setHighlightedAnchorKey] = useState('');

  const jumpToAnchor = (anchorId) => {
    if (!anchorId) return;
    setHighlightedAnchorKey(anchorId);
    setTimeout(() => {
      const el = document.getElementById(anchorId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
    setTimeout(() => {
      setHighlightedAnchorKey((prev) => (prev === anchorId ? '' : prev));
    }, 2400);
  };

  useEffect(() => {
    if (!item || typeof document === 'undefined') return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [item, onClose]);

  if (!item || typeof document === 'undefined') return null;

  const isClass = sectionId === 'classes' && Array.isArray(item.progression);
  const classArtwork = isClass
    ? getClassArtwork(item.id)
    : sectionId === 'races'
    ? getRaceArtwork(item.id)
    : null;
  const rarityTier = item.rarity ? RARITY_TIER_MAP[item.rarity] || 'common' : '';
  const extraColumns = Array.isArray(item.extraColumns) ? item.extraColumns : [];
  const slotCircles = Number(item.slotCircles) || 0;
  const subclasses = Array.isArray(item.subclasses) ? item.subclasses : [];
  const detailedFeatures = Array.isArray(item.detailedFeatures) ? item.detailedFeatures : [];
  const equipmentDetails = Array.isArray(item.equipmentDetails) ? item.equipmentDetails : [];

  const getSubclassOrigin = (sc) => {
    if (!sc || typeof sc === 'string') return 'official';
    if (sc.origin === 'ua' || sc.origin === 'homebrew' || sc.origin === 'official') {
      return sc.origin;
    }
    const src = String(sc.source || '');
    if (/UA|Unearthed Arcana/i.test(src)) return 'ua';
    if (/Homebrew|Неофиц|Unofficial/i.test(src)) return 'homebrew';
    return 'official';
  };

  const subclassCounts = subclasses.reduce(
    (acc, sc) => {
      const origin = getSubclassOrigin(sc);
      acc[origin] = (acc[origin] || 0) + 1;
      return acc;
    },
    { official: 0, ua: 0, homebrew: 0 }
  );

  const normalizedSubclassQuery = subclassSearch.trim().toLowerCase();
  const filteredSubclasses = subclasses.filter((sc) => {
    if (subclassOrigin !== 'all' && getSubclassOrigin(sc) !== subclassOrigin) return false;
    if (!normalizedSubclassQuery) return true;
    if (typeof sc === 'string') return sc.toLowerCase().includes(normalizedSubclassQuery);
    const hay = [
      sc?.name,
      sc?.source,
      sc?.description,
      ...(Array.isArray(sc?.features) ? sc.features.flatMap((f) => [f?.name, f?.desc]) : [])
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return hay.includes(normalizedSubclassQuery);
  });

  const ORIGIN_BADGE_MAP = {
    official: {
      label: 'Официальный',
      className: 'text-amber-300 border-amber-500/35 bg-amber-500/10'
    },
    ua: {
      label: 'Unearthed Arcana',
      className: 'text-sky-300 border-sky-500/35 bg-sky-500/10'
    },
    homebrew: {
      label: 'Homebrew',
      className: 'text-purple-300 border-purple-500/35 bg-purple-500/10'
    }
  };

  return createPortal(
    <div
      className="ud-comp-fullscreen fixed inset-0 z-[9990] flex flex-col font-serif text-slate-100 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={item.name}
    >
      {/* Right-edge D&D sourcebook-style torn-mist class portrait */}
      {classArtwork && <ClassArtworkBackdrop artwork={classArtwork} />}

      {/* Sticky Fullscreen Top Bar — permanently transparent over class artwork */}
      <div
        className={`relative z-10 shrink-0 ${
          classArtwork ? 'bg-transparent border-b border-transparent' : ''
        }`}
      >
        <header
          className={`shrink-0 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4 ${
            classArtwork ? 'bg-transparent' : 'ud-comp-fullscreen-bar'
          }`}
        >
          <div className="min-w-0 flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="ud-bestiary-back-btn w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              aria-label={`${t('compendium.backTo', 'Назад к')} «${sectionLabel}»`}
              title={`${t('compendium.backTo', 'Назад к')} «${sectionLabel}» (Esc)`}
            >
            <ArrowLeft className="w-4.5 h-4.5" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-400">
              <button
                type="button"
                onClick={onClose}
                className="text-slate-400 hover:text-amber-300 underline-offset-2 hover:underline transition-colors cursor-pointer"
                title={`Вернуться в раздел «${sectionLabel}»`}
              >
                {sectionLabel}
              </button>
              {item.category && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{item.category}</span>
                </>
              )}
              {item.source && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-300/85">{item.source}</span>
                </>
              )}
              {item.rarity && (
                <>
                  <span aria-hidden="true">·</span>
                  <span
                    className="ud-rarity-pill px-1.5 py-0.2 rounded font-bold text-[10px]"
                    data-rarity={rarityTier}
                  >
                    {item.rarity}
                  </span>
                </>
              )}
              {item.attunement && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-purple-300">Требуется настройка</span>
                </>
              )}
            </div>
            <h2 className="ud-comp-fullscreen-title text-xl sm:text-3xl font-bold truncate leading-tight mt-0.5">
              {item.name}
            </h2>
          </div>
        </div>

        {canAdd && (
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              data-added={justAdded ? 'true' : 'false'}
              onClick={() => onAddToBackpack?.(item)}
              className="ud-add-backpack-btn px-4 py-2 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
            >
              {justAdded ? (
                <>
                  <Check className="w-4 h-4" />
                  <span className="hidden sm:inline">
                    {sectionId === 'feats'
                      ? t('compendium.addedFeat', 'Добавлено персонажу')
                      : t('compendium.addedToBackpack', 'Добавлено в рюкзак')}
                  </span>
                  <span className="sm:hidden">{t('common.done', 'Готово')}</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">
                    {sectionId === 'feats'
                      ? t('compendium.addToCharacter', 'Добавить персонажу')
                      : t('compendium.toBackpack', 'В рюкзак')}
                  </span>
                  <span className="sm:hidden">{t('common.add', 'Добавить')}</span>
                </>
              )}
            </button>
          </div>
        )}
        </header>

        {/* Class Sub-Navigation Strip */}
        {isClass && (
          <nav
            className={`shrink-0 px-4 sm:px-8 flex items-center gap-1 overflow-x-auto ${
              classArtwork
                ? 'border-b border-transparent bg-transparent'
                : 'border-b border-amber-500/20 bg-slate-950/70'
            }`}
            aria-label={t('compendium.classSections', 'Разделы класса')}
          >
          {[
            { id: 'overview', label: t('compendium.classOverview', 'Обзор и лор'), icon: BookOpen },
            ...(detailedFeatures.length > 0
              ? [{ id: 'features', label: `${t('compendium.classFeatures', 'Классовые умения')} (${detailedFeatures.length})`, icon: ListChecks }]
              : []),
            { id: 'table', label: t('compendium.classTable', 'Таблица 1–20 уровней'), icon: Table2 },
            { id: 'subclasses', label: `${t('compendium.classSubclasses', 'Подклассы')} (${subclasses.length})`, icon: GitBranch }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = classTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-active={active ? 'true' : 'false'}
                onClick={() => setClassTab(tab.id)}
                className="ud-comp-subtab px-4 py-3 text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
        )}
      </div>

      {/* Fullscreen Scrollable Body */}
      <main className="ud-homm-scroll relative z-10 flex-1 min-h-0 overflow-y-auto px-4 sm:px-8 py-6 sm:py-8">
        <div
          className={`mx-auto space-y-8 ${
            classArtwork && classTab === 'overview'
              ? 'max-w-6xl lg:pr-[34%] xl:pr-[30%]'
              : 'max-w-6xl'
          }`}
        >
          {/* ===================== CLASS VIEW ===================== */}
          {isClass ? (
            <>
              {classTab === 'overview' && (
                <div className="space-y-8">
                  {/* Lead summary + unboxed key metrics */}
                  <div className="space-y-5">
                    {item.description ? (
                      <div className="space-y-2 max-w-4xl">
                        {item.summary && item.summary !== item.description && (
                          <p className="text-base sm:text-lg text-amber-200/95 italic leading-relaxed">
                            {item.summary}
                          </p>
                        )}
                        <p className="text-sm sm:text-base text-slate-200 leading-relaxed whitespace-pre-line">
                          {item.description}
                        </p>
                      </div>
                    ) : (
                      <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-4xl">
                        {item.summary}
                      </p>
                    )}

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-amber-500/25">
                      <div>
                        <div className="text-[11px] uppercase tracking-wider text-slate-400">
                          Кость хитов
                        </div>
                        <div className="mt-1 font-mono text-xl font-bold text-rose-300 tabular-nums flex items-center gap-1.5">
                          <Heart className="w-4 h-4" /> {item.hitDie}
                        </div>
                        {item.hpAt1st && (
                          <div className="text-[11px] text-slate-400 mt-0.5">{item.hpAt1st}</div>
                        )}
                      </div>

                      <div>
                        <div className="text-[11px] uppercase tracking-wider text-slate-400">
                          Ключевая
                        </div>
                        <div className="mt-1 text-base font-bold text-amber-200">
                          {item.primaryAbility}
                        </div>
                        {item.spellcastingAbility && (
                          <div className="text-[11px] text-purple-300 mt-0.5">
                            Магия: {item.spellcastingAbility}
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="text-[11px] uppercase tracking-wider text-slate-400">
                          Спасброски
                        </div>
                        <div className="mt-1 text-base font-bold text-sky-200">
                          {item.savingThrows}
                        </div>
                      </div>

                      <div>
                        <div className="text-[11px] uppercase tracking-wider text-slate-400">
                          Источник
                        </div>
                        <div className="mt-1 text-base font-bold text-amber-300">
                          {item.source || 'PHB / SRD'}
                        </div>
                        {item.hpAtHigher && (
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            За уровень: {item.hpAtHigher}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Proficiencies & Equipment */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <section className="space-y-4">
                      <h3 className="text-lg font-bold text-amber-300 flex items-center gap-2 border-b border-amber-500/25 pb-2">
                        <Shield className="w-4 h-4" />
                        <span>Владения</span>
                      </h3>
                      <dl className="space-y-3 text-sm leading-relaxed">
                        {item.armorProf && (
                          <div>
                            <dt className="text-xs text-amber-300/90 font-semibold">Доспехи</dt>
                            <dd className="text-slate-200">{item.armorProf}</dd>
                          </div>
                        )}
                        {item.weaponProf && (
                          <div>
                            <dt className="text-xs text-amber-300/90 font-semibold">Оружие</dt>
                            <dd className="text-slate-200">{item.weaponProf}</dd>
                          </div>
                        )}
                        {item.toolsProf && (
                          <div>
                            <dt className="text-xs text-amber-300/90 font-semibold">Инструменты</dt>
                            <dd className="text-slate-200">{item.toolsProf}</dd>
                          </div>
                        )}
                        {item.skillsProf && (
                          <div>
                            <dt className="text-xs text-amber-300/90 font-semibold">Навыки</dt>
                            <dd className="text-slate-200">{item.skillsProf}</dd>
                          </div>
                        )}
                      </dl>
                    </section>

                    <section className="space-y-4">
                      <h3 className="text-lg font-bold text-amber-300 flex items-center gap-2 border-b border-amber-500/25 pb-2">
                        <Sword className="w-4 h-4" />
                        <span>Ключевые особенности</span>
                      </h3>
                      <ul className="space-y-2 text-sm text-slate-200 leading-relaxed list-disc list-inside marker:text-amber-400">
                        {(item.features || []).map((feat, idx) => (
                          <li key={idx}>{feat}</li>
                        ))}
                      </ul>
                      {(equipmentDetails.length > 0 || item.startingEquipment) && (
                        <div className="pt-3 border-t border-slate-800/80 text-sm space-y-2">
                          <div className="text-xs text-amber-300/90 font-semibold flex items-center gap-1.5">
                            <Package className="w-3.5 h-3.5" />
                            <span>Стартовое снаряжение</span>
                          </div>
                          {equipmentDetails.length > 0 ? (
                            <ul className="space-y-1.5 text-slate-300 leading-relaxed list-disc list-inside marker:text-amber-400/80">
                              {equipmentDetails.map((eq, idx) => (
                                <li key={idx}>{eq}</li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-slate-300 leading-relaxed">{item.startingEquipment}</p>
                          )}
                        </div>
                      )}
                    </section>
                  </div>

                  {/* Creation, Quick Build & Multiclassing */}
                  {(item.creation || item.quickBuild || item.multiclassing) && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-4 border-t border-amber-500/20">
                      {item.creation && (
                        <section className="space-y-2">
                          <h3 className="text-base font-bold text-amber-300 flex items-center gap-2">
                            <Compass className="w-4 h-4 shrink-0" />
                            <span>Создание класса</span>
                          </h3>
                          <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                            {item.creation}
                          </p>
                        </section>
                      )}
                      {item.quickBuild && (
                        <section className="space-y-2">
                          <h3 className="text-base font-bold text-emerald-300 flex items-center gap-2">
                            <Zap className="w-4 h-4 shrink-0" />
                            <span>Совет быстрого создания</span>
                          </h3>
                          <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                            {item.quickBuild}
                          </p>
                        </section>
                      )}
                      {item.multiclassing && (
                        <section className="space-y-2">
                          <h3 className="text-base font-bold text-sky-300 flex items-center gap-2">
                            <Layers className="w-4 h-4 shrink-0" />
                            <span>Мультиклассирование</span>
                          </h3>
                          <dl className="space-y-2 text-sm leading-relaxed">
                            {item.multiclassing.requirements && (
                              <div>
                                <dt className="text-xs font-semibold text-sky-300/90">Требования</dt>
                                <dd className="text-slate-200">{item.multiclassing.requirements}</dd>
                              </div>
                            )}
                            {item.multiclassing.proficiencies && (
                              <div>
                                <dt className="text-xs font-semibold text-sky-300/90">
                                  Получаемые владения
                                </dt>
                                <dd className="text-slate-200">{item.multiclassing.proficiencies}</dd>
                              </div>
                            )}
                          </dl>
                        </section>
                      )}
                    </div>
                  )}

                  {/* Deep Lore */}
                  {item.deepLore && (
                    <section className="space-y-3 pt-4 border-t border-amber-500/20">
                      <h3 className="text-lg font-bold text-amber-300 flex items-center gap-2">
                        <ScrollText className="w-4 h-4 shrink-0" />
                        <span>Углублённая предыстория</span>
                      </h3>
                      <p className="text-sm sm:text-base text-slate-200 leading-relaxed whitespace-pre-line max-w-4xl">
                        {item.deepLore}
                      </p>
                    </section>
                  )}

                  {/* Quick Jump Buttons */}
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    {detailedFeatures.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setClassTab('features')}
                        className="ud-add-backpack-btn px-4 py-2.5 text-xs font-bold flex items-center gap-2 cursor-pointer"
                      >
                        <ListChecks className="w-4 h-4" />
                        <span>Классовые умения ({detailedFeatures.length})</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setClassTab('table')}
                      className="ud-bestiary-back-btn px-4 py-2.5 text-xs font-bold flex items-center gap-2 cursor-pointer"
                    >
                      <Table2 className="w-4 h-4" />
                      <span>Таблица 1–20 уровней</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setClassTab('subclasses')}
                      className="ud-bestiary-back-btn px-4 py-2.5 text-xs font-bold flex items-center gap-2 cursor-pointer"
                    >
                      <GitBranch className="w-4 h-4" />
                      <span>Подклассы ({subclasses.length})</span>
                    </button>
                  </div>
                </div>
              )}

              {classTab === 'features' && detailedFeatures.length > 0 && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-amber-500/25">
                    <h3 className="text-lg font-bold text-amber-300 flex items-center gap-2">
                      <ListChecks className="w-5 h-5" />
                      <span>Классовые умения ({detailedFeatures.length})</span>
                    </h3>
                    <span className="text-xs text-slate-400">
                      Подробное описание способностей по мере роста уровня
                    </span>
                  </div>

                  <div>
                    {detailedFeatures.map((feat, idx) => {
                      const anchorId = `ud_class_feat_${item.id}_${idx}`;
                      const isHighlighted = highlightedAnchorKey === anchorId;
                      return (
                        <article
                          key={`${feat.name}_${idx}`}
                          id={anchorId}
                          className={`rounded-xl transition-all duration-500 ${
                            isHighlighted
                              ? 'bg-amber-500/12 ring-1 ring-amber-400/55 px-3 -mx-3 shadow-[0_0_24px_rgba(245,158,11,0.16)]'
                              : ''
                          }`}
                        >
                          {idx > 0 && (
                            <div
                              aria-hidden="true"
                              className="h-px w-full bg-gradient-to-r from-transparent via-amber-500/35 to-transparent"
                            />
                          )}
                          <div className="py-5 space-y-2">
                            <div className="flex flex-wrap items-baseline gap-2.5">
                              <span className="font-mono text-xs font-bold text-amber-300/95 tabular-nums">
                                {feat.level} ур.
                              </span>
                              <span aria-hidden="true" className="text-amber-500/40">·</span>
                              <h4 className="text-base sm:text-lg font-bold text-amber-100">
                                {feat.name}
                              </h4>
                            </div>
                            <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed whitespace-pre-line max-w-4xl">
                              {feat.desc}
                            </p>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}

              {classTab === 'table' && (() => {
                const selectableSubclasses = subclasses
                  .map((sc, idx) => ({ sc, idx }))
                  .filter(
                    ({ sc }) =>
                      sc &&
                      typeof sc === 'object' &&
                      Array.isArray(sc.features) &&
                      sc.features.length > 0
                  );
                const selectedTableSubclassEntry =
                  selectedTableSubclassIdx >= 0
                    ? selectableSubclasses.find((e) => e.idx === selectedTableSubclassIdx) || null
                    : null;

                const findDetailedFeatureIndex = (label, level) => {
                  if (detailedFeatures.length === 0) return -1;
                  const normLabel = normalizeFeatureLabel(label);
                  const rawLower = String(label || '').trim().toLowerCase();
                  let match = detailedFeatures.findIndex(
                    (f) => String(f?.name || '').trim().toLowerCase() === rawLower
                  );
                  if (match !== -1) return match;
                  if (normLabel.length >= 3) {
                    match = detailedFeatures.findIndex((f) => {
                      const fn = normalizeFeatureLabel(f?.name);
                      return fn && (fn === normLabel || fn.includes(normLabel) || normLabel.includes(fn));
                    });
                    if (match !== -1) return match;
                  }
                  const sameLevelIdx = detailedFeatures.findIndex(
                    (f) => Number(f?.level) === Number(level)
                  );
                  return sameLevelIdx;
                };

                const handleJumpToClassFeature = (label, level) => {
                  const featIdx = findDetailedFeatureIndex(label, level);
                  setClassTab('features');
                  if (featIdx !== -1) {
                    jumpToAnchor(`ud_class_feat_${item.id}_${featIdx}`);
                  }
                };

                const handleJumpToSubclassFeature = (scEntry, sf, sfIdx) => {
                  const scKey = `${scEntry.sc.name || 'sc'}_${scEntry.idx}`;
                  setSubclassOrigin('all');
                  setSubclassSearch('');
                  setExpandedSubclassesState((prev) => {
                    const cur = prev.itemId === item?.id ? prev.keys : [];
                    return {
                      itemId: item?.id ?? null,
                      keys: cur.includes(scKey) ? cur : [...cur, scKey]
                    };
                  });
                  setClassTab('subclasses');
                  jumpToAnchor(`ud_sc_feat_${item.id}_${scEntry.idx}_${sfIdx}`);
                };

                return (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-bold text-amber-300">
                          Развитие класса с 1 по 20 уровень
                        </h3>
                        {slotCircles > 0 && (
                          <span className="text-xs text-amber-200/75 block mt-0.5">
                            Колонки 1–{slotCircles} показывают число ячеек заклинаний по кругам
                          </span>
                        )}
                      </div>

                      {selectableSubclasses.length > 0 && (
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setTableSubclassMenuOpen((prev) => !prev)}
                            className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap max-w-[260px] ${
                              selectedTableSubclassEntry
                                ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                                : 'bg-slate-950/75 border-amber-500/35 text-slate-200 hover:border-amber-400/60 hover:text-amber-200'
                            }`}
                          >
                            <GitBranch className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              {selectedTableSubclassEntry
                                ? selectedTableSubclassEntry.sc.name
                                : 'Подкласс в таблице'}
                            </span>
                            <ChevronDown
                              className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                                tableSubclassMenuOpen ? 'rotate-180' : ''
                              }`}
                            />
                          </button>

                          {tableSubclassMenuOpen && (
                            <div className="absolute right-0 top-full mt-1.5 z-40 w-72 max-h-72 overflow-y-auto rounded-xl bg-[#14100d]/98 border border-amber-500/45 shadow-2xl p-1.5 space-y-0.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedTableSubclassIdx(-1);
                                  setTableSubclassMenuOpen(false);
                                }}
                                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                  selectedTableSubclassIdx === -1
                                    ? 'bg-amber-500/20 text-amber-200'
                                    : 'text-slate-300 hover:bg-slate-900'
                                }`}
                              >
                                Без подкласса (только база)
                              </button>
                              <div className="h-px bg-amber-500/20 my-1" />
                              {selectableSubclasses.map((entry) => {
                                const active = selectedTableSubclassIdx === entry.idx;
                                return (
                                  <button
                                    key={`tbl_sc_${entry.idx}`}
                                    type="button"
                                    onClick={() => {
                                      setSelectedTableSubclassIdx(entry.idx);
                                      setTableSubclassMenuOpen(false);
                                    }}
                                    className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                                      active
                                        ? 'bg-amber-500/20 text-amber-200 font-bold'
                                        : 'text-slate-200 hover:bg-slate-900'
                                    }`}
                                  >
                                    <span className="truncate">{entry.sc.name}</span>
                                    <span className="text-[10px] font-mono text-slate-400 shrink-0">
                                      {entry.sc.features.length}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="ud-comp-table-wrap overflow-x-auto">
                      <table className="ud-comp-table w-full text-left border-collapse text-xs sm:text-[13px]">
                        <thead>
                          <tr>
                            <th className="ud-comp-sticky-col px-3 py-2.5 text-center font-mono whitespace-nowrap">
                              Ур.
                            </th>
                            <th className="px-3 py-2.5 text-center font-mono whitespace-nowrap">
                              БМ
                            </th>
                            {extraColumns.map((col) => (
                              <th
                                key={col.key}
                                className="px-3 py-2.5 text-center font-mono whitespace-nowrap"
                              >
                                {col.label}
                              </th>
                            ))}
                            <th className="px-3 py-2.5 min-w-[260px]">Умения уровня</th>
                            {renderSlotCircleHeaders(slotCircles)}
                          </tr>
                        </thead>
                        <tbody>
                          {item.progression.map((row) => {
                            const featureTokens = splitTopLevelFeatures(row.features);
                            const subclassFeatsAtLevel = selectedTableSubclassEntry
                              ? selectedTableSubclassEntry.sc.features
                                  .map((sf, sfIdx) => ({ sf, sfIdx }))
                                  .filter(({ sf }) => Number(sf?.level) === Number(row.level))
                              : [];
                            return (
                              <tr key={row.level}>
                                <td className="ud-comp-sticky-col px-3 py-2 text-center font-mono font-bold text-amber-300 tabular-nums">
                                  {row.level}
                                </td>
                                <td className="px-3 py-2 text-center font-mono text-sky-200 tabular-nums whitespace-nowrap">
                                  {row.pb}
                                </td>
                                {extraColumns.map((col) => (
                                  <td
                                    key={col.key}
                                    className="px-3 py-2 text-center font-mono text-amber-100 tabular-nums whitespace-nowrap"
                                  >
                                    {row.extra?.[col.key] ?? '—'}
                                  </td>
                                ))}
                                <td className="px-3 py-2 text-slate-200 leading-snug">
                                  {featureTokens.length === 0 && subclassFeatsAtLevel.length === 0 ? (
                                    <span className="text-slate-500">—</span>
                                  ) : (
                                    <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
                                      {featureTokens.map((tok, tIdx) => {
                                        const isClickable =
                                          detailedFeatures.length > 0 &&
                                          !isSubclassPlaceholderFeature(tok);
                                        return (
                                          <span key={`ft_${row.level}_${tIdx}`} className="inline-flex items-center">
                                            {isClickable ? (
                                              <button
                                                type="button"
                                                onClick={() => handleJumpToClassFeature(tok, row.level)}
                                                className="text-left text-slate-100 hover:text-amber-300 underline decoration-amber-500/35 hover:decoration-amber-300 underline-offset-2 transition-colors cursor-pointer"
                                              >
                                                {tok}
                                              </button>
                                            ) : (
                                              <span className={isSubclassPlaceholderFeature(tok) ? 'text-slate-400 italic' : ''}>
                                                {tok}
                                              </span>
                                            )}
                                            {tIdx < featureTokens.length - 1 && (
                                              <span className="text-slate-500 mr-0.5">,</span>
                                            )}
                                          </span>
                                        );
                                      })}
                                      {subclassFeatsAtLevel.map(({ sf, sfIdx }) => (
                                        <button
                                          key={`scf_${row.level}_${sfIdx}`}
                                          type="button"
                                          onClick={() =>
                                            handleJumpToSubclassFeature(
                                              selectedTableSubclassEntry,
                                              sf,
                                              sfIdx
                                            )
                                          }
                                          title={`Подкласс: ${selectedTableSubclassEntry.sc.name}`}
                                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 text-amber-200 text-[11px] font-semibold transition-colors cursor-pointer"
                                        >
                                          <GitBranch className="w-2.5 h-2.5 shrink-0" />
                                          <span>{sf.name}</span>
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </td>
                                {slotCircles > 0 &&
                                  Array.from({ length: slotCircles }, (_, idx) => {
                                    const val = row.slots?.[idx] ?? 0;
                                    return (
                                      <td
                                        key={`s_${idx}`}
                                        className={`px-2 py-2 text-center font-mono tabular-nums ${
                                          val > 0 ? 'text-amber-200 font-bold' : 'text-slate-600'
                                        }`}
                                      >
                                        {val > 0 ? val : '—'}
                                      </td>
                                    );
                                  })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}

              {classTab === 'subclasses' && (
                <div className="space-y-5">
                  <div className="flex flex-col gap-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <h3 className="text-lg font-bold text-amber-300">
                        Подклассы и специализации ({filteredSubclasses.length})
                      </h3>

                      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Фильтр источников подклассов">
                        {[
                          { id: 'all', label: `Все (${subclasses.length})` },
                          { id: 'official', label: `Официальные (${subclassCounts.official})` },
                          { id: 'ua', label: `UA (${subclassCounts.ua})` },
                          { id: 'homebrew', label: `Homebrew (${subclassCounts.homebrew})` }
                        ]
                          .filter((opt) => opt.id === 'all' || subclassCounts[opt.id] > 0)
                          .map((opt) => {
                            const active = subclassOrigin === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setSubclassOrigin(opt.id)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                                  active
                                    ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                                    : 'bg-slate-900/50 border-slate-700/70 text-slate-300 hover:border-amber-500/40 hover:text-amber-200'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="relative flex-1 max-w-md">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={subclassSearch}
                          onChange={(e) => setSubclassSearch(e.target.value)}
                          placeholder="Поиск подкласса по названию или умению..."
                          className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-950/75 border border-amber-500/30 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400 transition-colors"
                        />
                        {subclassSearch && (
                          <button
                            type="button"
                            onClick={() => setSubclassSearch('')}
                            aria-label="Очистить поиск"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-amber-300 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {filteredSubclasses.length > 0 && (() => {
                        const visibleKeys = filteredSubclasses.map((sc, idx) =>
                          typeof sc === 'string' ? `str_${sc}_${idx}` : `${sc.name || 'sc'}_${idx}`
                        );
                        const allExpanded =
                          visibleKeys.length > 0 &&
                          visibleKeys.every((k) => expandedSubclassKeys.includes(k));
                        return (
                          <button
                            type="button"
                            onClick={() =>
                              setAllSubclassesExpanded(allExpanded ? [] : visibleKeys)
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-500/25 bg-slate-950/50 text-xs font-semibold text-amber-200/90 hover:border-amber-400/55 hover:text-amber-100 transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
                          >
                            {allExpanded ? (
                              <>
                                <ChevronUp className="w-3.5 h-3.5" />
                                <span>Свернуть все</span>
                              </>
                            ) : (
                              <>
                                <ChevronDown className="w-3.5 h-3.5" />
                                <span>Развернуть все</span>
                              </>
                            )}
                          </button>
                        );
                      })()}
                    </div>
                  </div>

                  {filteredSubclasses.length === 0 ? (
                    <p className="text-sm text-slate-400">
                      По выбранному фильтру или запросу подклассы не найдены.
                    </p>
                  ) : (
                    <div className="divide-y-0">
                      {filteredSubclasses.map((sc, idx) => {
                        const key =
                          typeof sc === 'string' ? `str_${sc}_${idx}` : `${sc.name || 'sc'}_${idx}`;
                        const isExpanded = expandedSubclassKeys.includes(key);

                        if (typeof sc === 'string') {
                          return (
                            <div key={key}>
                              {idx > 0 && (
                                <div
                                  aria-hidden="true"
                                  className="h-px w-full bg-gradient-to-r from-transparent via-amber-500/25 to-transparent"
                                />
                              )}
                              <div className="py-3.5">
                                <h4 className="text-base font-bold text-amber-200">{sc}</h4>
                              </div>
                            </div>
                          );
                        }

                        const originKey = getSubclassOrigin(sc);
                        const originMeta = ORIGIN_BADGE_MAP[originKey] || ORIGIN_BADGE_MAP.official;
                        const featureCount = Array.isArray(sc.features) ? sc.features.length : 0;

                        return (
                          <article key={key}>
                            {idx > 0 && (
                              <div
                                aria-hidden="true"
                                className="h-px w-full bg-gradient-to-r from-transparent via-amber-500/25 to-transparent"
                              />
                            )}
                            <button
                              type="button"
                              onClick={() => toggleSubclass(key)}
                              aria-expanded={isExpanded}
                              className="w-full py-4 flex items-center justify-between gap-4 text-left group cursor-pointer transition-colors"
                            >
                              <div className="min-w-0 space-y-1">
                                <h4 className="text-base sm:text-lg font-bold text-amber-200 group-hover:text-amber-100 leading-snug transition-colors">
                                  {sc.name}
                                </h4>
                                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                  <span
                                    className={`text-[10.5px] font-bold px-2 py-0.5 rounded border whitespace-nowrap ${originMeta.className}`}
                                  >
                                    {originMeta.label}
                                  </span>
                                  {sc.source && (
                                    <span className="text-[11px] text-slate-400">
                                      {sc.source}
                                    </span>
                                  )}
                                  {featureCount > 0 && (
                                    <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                                      {featureCount} {featureCount === 1 ? 'умение' : featureCount < 5 ? 'умения' : 'умений'}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <span
                                className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                                  isExpanded
                                    ? 'border-amber-400/55 bg-amber-500/12 text-amber-200'
                                    : 'border-slate-700/70 text-slate-400 group-hover:border-amber-500/40 group-hover:text-amber-200'
                                }`}
                              >
                                <ChevronDown
                                  className={`w-4 h-4 transition-transform duration-200 ${
                                    isExpanded ? 'rotate-180' : ''
                                  }`}
                                />
                              </span>
                            </button>

                            {isExpanded && (
                              <div className="pb-6 pt-1 pl-1 sm:pl-4 space-y-4">
                                {sc.description && (
                                  <p className="text-sm sm:text-[15px] text-slate-200 leading-relaxed whitespace-pre-line max-w-4xl">
                                    {sc.description}
                                  </p>
                                )}
                                {featureCount > 0 && (
                                  <div className="max-w-4xl pt-1">
                                    {sc.features.map((sf, sfi) => {
                                      const origIdx = subclasses.indexOf(sc);
                                      const sfAnchorId = `ud_sc_feat_${item.id}_${origIdx}_${sfi}`;
                                      const isSfHighlighted = highlightedAnchorKey === sfAnchorId;
                                      return (
                                        <div
                                          key={sfi}
                                          id={sfAnchorId}
                                          className={`rounded-xl transition-all duration-500 ${
                                            isSfHighlighted
                                              ? 'bg-amber-500/12 ring-1 ring-amber-400/55 px-3 -mx-3 shadow-[0_0_24px_rgba(245,158,11,0.16)]'
                                              : ''
                                          }`}
                                        >
                                          {sfi > 0 && (
                                            <div
                                              aria-hidden="true"
                                              className="h-px w-full bg-gradient-to-r from-amber-500/20 via-amber-500/15 to-transparent"
                                            />
                                          )}
                                          <div className="py-3 text-sm leading-relaxed space-y-1">
                                            <div className="flex flex-wrap items-baseline gap-2">
                                              <span className="font-mono text-xs text-amber-400 font-bold tabular-nums">
                                                {sf.level} ур.
                                              </span>
                                              <span className="font-bold text-slate-100">{sf.name}</span>
                                            </div>
                                            <p className="text-slate-300 whitespace-pre-line">{sf.desc}</p>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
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
            </>
          ) : (
            /* ===================== ALL OTHER COMPENDIUM ITEMS ===================== */
            <div className="max-w-4xl mx-auto space-y-7">
              {/* Clean unboxed stat strip */}
              {(item.cost ||
                item.weight !== undefined ||
                item.ac ||
                item.damage ||
                item.hitDie ||
                item.size ||
                item.speed) && (
                <div className="flex flex-wrap gap-x-8 gap-y-4 py-4 border-y border-amber-500/25">
                  {item.ac && (
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-slate-400">
                        Класс доспеха
                      </div>
                      <div className="mt-0.5 font-mono text-xl font-bold text-sky-300 tabular-nums">
                        {item.ac}
                      </div>
                    </div>
                  )}
                  {item.damage && (
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-slate-400">Урон</div>
                      <div className="mt-0.5 font-mono text-xl font-bold text-rose-300 tabular-nums">
                        {item.damage}{' '}
                        {item.damageType && (
                          <span className="text-sm font-serif font-normal text-slate-300">
                            {item.damageType}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                  {item.cost && (
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-slate-400">Цена</div>
                      <div className="mt-0.5 font-mono text-xl font-bold text-amber-300 tabular-nums flex items-center gap-1.5">
                        <Coins className="w-4 h-4" /> {item.cost}
                      </div>
                    </div>
                  )}
                  {item.weight !== undefined && (
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-slate-400">Вес</div>
                      <div className="mt-0.5 font-mono text-xl font-bold text-slate-200 tabular-nums flex items-center gap-1.5">
                        <Scale className="w-4 h-4 text-slate-400" /> {formatWeight(item.weight)}
                      </div>
                    </div>
                  )}
                  {item.size && (
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-slate-400">
                        Размер
                      </div>
                      <div className="mt-0.5 text-lg font-bold text-slate-100">{item.size}</div>
                    </div>
                  )}
                  {item.speed && (
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-slate-400">
                        Скорость
                      </div>
                      <div className="mt-0.5 text-lg font-bold text-emerald-300">{item.speed}</div>
                    </div>
                  )}
                </div>
              )}

              {/* Description / Summary */}
              {(item.summary || item.description) && (
                <section className="space-y-2.5">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-amber-300 flex items-center gap-2">
                    <ScrollText className="w-4 h-4" />
                    <span>Описание</span>
                  </h3>
                  {item.description && item.summary && item.summary !== item.description && (
                    <p className="text-base text-amber-200/95 italic leading-relaxed">
                      {item.summary}
                    </p>
                  )}
                  <p className="text-base sm:text-lg text-slate-200 leading-relaxed whitespace-pre-line">
                    {item.description || item.summary}
                  </p>
                </section>
              )}

              {/* Lore & Appearance (Races / Backgrounds) */}
              {(item.lore || item.appearance) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-800/80">
                  {item.lore && (
                    <section className="space-y-2">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-amber-300 flex items-center gap-2">
                        <BookOpen className="w-4 h-4" />
                        <span>История и культура</span>
                      </h3>
                      <p className="text-sm sm:text-base text-slate-300 leading-relaxed whitespace-pre-line">
                        {item.lore}
                      </p>
                    </section>
                  )}
                  {item.appearance && (
                    <section className="space-y-2">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-amber-300 flex items-center gap-2">
                        <Users className="w-4 h-4" />
                        <span>Внешний вид</span>
                      </h3>
                      <p className="text-sm sm:text-base text-slate-300 leading-relaxed whitespace-pre-line">
                        {item.appearance}
                      </p>
                    </section>
                  )}
                </div>
              )}

              {/* Structured Details */}
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 pt-4 border-t border-slate-800/80 text-sm leading-relaxed">
                {item.bonuses && (
                  <div>
                    <dt className="text-xs font-semibold text-emerald-300">Бонусы характеристик</dt>
                    <dd className="text-slate-200">{item.bonuses}</dd>
                  </div>
                )}
                {item.prerequisite && (
                  <div>
                    <dt className="text-xs font-semibold text-rose-300">Требование</dt>
                    <dd className="text-slate-200">{item.prerequisite}</dd>
                  </div>
                )}
                {item.age && (
                  <div>
                    <dt className="text-xs font-semibold text-amber-300">Возраст</dt>
                    <dd className="text-slate-200">{item.age}</dd>
                  </div>
                )}
                {item.alignment && (
                  <div>
                    <dt className="text-xs font-semibold text-sky-300">Мировоззрение</dt>
                    <dd className="text-slate-200">{item.alignment}</dd>
                  </div>
                )}
                {item.names && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-semibold text-amber-300">Характерные имена</dt>
                    <dd className="text-slate-200">{item.names}</dd>
                  </div>
                )}
                {item.skills && (
                  <div>
                    <dt className="text-xs font-semibold text-sky-300">Навыки</dt>
                    <dd className="text-slate-200">{item.skills}</dd>
                  </div>
                )}
                {item.tools && item.tools !== 'Нет' && (
                  <div>
                    <dt className="text-xs font-semibold text-amber-300">Инструменты</dt>
                    <dd className="text-slate-200">{item.tools}</dd>
                  </div>
                )}
                {item.languages && item.languages !== 'Нет' && (
                  <div>
                    <dt className="text-xs font-semibold text-amber-300">Языки</dt>
                    <dd className="text-slate-200">{item.languages}</dd>
                  </div>
                )}
                {item.equipment && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5" />
                      <span>Стартовое снаряжение</span>
                    </dt>
                    <dd className="text-slate-200 mt-0.5">{item.equipment}</dd>
                  </div>
                )}
                {item.feature && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-semibold text-amber-300">Умение предыстории</dt>
                    <dd className="text-slate-200 mt-0.5">{item.feature}</dd>
                  </div>
                )}
                {item.properties && item.properties !== '—' && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-semibold text-amber-300">Особые свойства</dt>
                    <dd className="text-slate-200">{item.properties}</dd>
                  </div>
                )}
                {item.strengthReq && item.strengthReq !== '—' && (
                  <div>
                    <dt className="text-xs font-semibold text-amber-300">Требование к Силе</dt>
                    <dd className="text-slate-200">{item.strengthReq}</dd>
                  </div>
                )}
                {item.stealth && item.stealth !== '—' && (
                  <div>
                    <dt className="text-xs font-semibold text-rose-300">Скрытность</dt>
                    <dd className="text-slate-200">{item.stealth}</dd>
                  </div>
                )}
              </dl>

              {/* Feat Benefits */}
              {Array.isArray(item.benefits) && item.benefits.length > 0 && (
                <section className="space-y-2.5 pt-4 border-t border-slate-800/80">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-2">
                    <ListChecks className="w-4 h-4" />
                    <span>Механические эффекты</span>
                  </h3>
                  <ul className="list-disc list-inside space-y-2 text-sm sm:text-base text-slate-200 marker:text-emerald-400">
                    {item.benefits.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Race Subraces */}
              {Array.isArray(item.subraces) && item.subraces.length > 0 && (
                <section className="space-y-3 pt-4 border-t border-slate-800/80">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-amber-300 flex items-center gap-2">
                    <GitBranch className="w-4 h-4" />
                    <span>Подрасы и разновидности ({item.subraces.length})</span>
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {item.subraces.map((sr, i) => (
                      <div key={i} className="ud-comp-subclass-card p-4 text-sm text-slate-200 leading-relaxed">
                        {sr}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Background Suggested Characteristics */}
              {item.suggestedCharacteristics && typeof item.suggestedCharacteristics === 'object' && (
                <section className="space-y-3 pt-4 border-t border-slate-800/80">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-amber-300 flex items-center gap-2">
                    <Feather className="w-4 h-4" />
                    <span>Рекомендуемые черты характера</span>
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {[
                      { key: 'trait', label: 'Черта характера', color: 'text-amber-300' },
                      { key: 'ideal', label: 'Идеал', color: 'text-sky-300' },
                      { key: 'bond', label: 'Привязанность', color: 'text-emerald-300' },
                      { key: 'flaw', label: 'Слабость', color: 'text-rose-300' }
                    ]
                      .filter((c) => item.suggestedCharacteristics[c.key])
                      .map((c) => (
                        <div key={c.key} className="ud-comp-subclass-card p-4 space-y-1">
                          <div className={`text-xs font-bold uppercase tracking-wider ${c.color}`}>
                            {c.label}
                          </div>
                          <p className="text-sm text-slate-200 leading-relaxed">
                            {item.suggestedCharacteristics[c.key]}
                          </p>
                        </div>
                      ))}
                  </div>
                </section>
              )}

              {/* Traits list */}
              {Array.isArray(item.traits) && item.traits.length > 0 && (
                <section className="space-y-2.5 pt-4 border-t border-slate-800/80">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-amber-300 flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    <span>Особенности</span>
                  </h3>
                  <ul className="list-disc list-inside space-y-2 text-sm sm:text-base text-slate-200 marker:text-amber-400">
                    {item.traits.map((tr, i) => (
                      <li key={i}>{tr}</li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}
        </div>
      </main>
    </div>,
    document.body
  );
}

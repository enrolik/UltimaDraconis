import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Heart,
  Dices,
  Sparkles,
  Award,
  ChevronLeft,
  ChevronRight,
  Check,
  Shield,
  BookOpen,
  ArrowRight,
  Search,
  Flame,
  Crown
} from 'lucide-react';
import {
  ABILITY_OPTIONS,
  buildLevelUpPreview,
  findClassEntry,
  findSubclassEntry,
  getClassDefaultSpellAbility,
  getClassResourceUpdates,
  localizeClassResourceName,
  normalizeClassText
} from '../utils/levelUpHelpers.js';
import { formatMod, getModifier, DND_XP_THRESHOLDS, rollSingleDie } from '../utils/dndHelpers.js';
import { DEFAULT_SPELL_SLOTS } from '../constants/dnd.js';
import { FantasyCheckbox, FantasySelect } from './FantasyControls.jsx';
import ClassRichText from './ClassRichText.jsx';
import { useI18n } from '../i18n/useI18n.js';
import {
  localizeClassName,
  localizeExtraColumnLabel,
  localizeSubclassName,
  localizeSubclassDescription,
  localizeFeatureName,
  getLocalizedScaledFeatureDesc
} from '../data/compendium/classesLevelUpI18n.js';

const STEPS = [
  { id: 'hp', labelKey: 'lvlup.stepHp', fallback: 'Здоровье' },
  { id: 'magic', labelKey: 'lvlup.stepMagic', fallback: 'Магия и бонусы' },
  { id: 'features', labelKey: 'lvlup.stepFeatures', fallback: 'Умения' },
  { id: 'summary', labelKey: 'lvlup.stepSummary', fallback: 'Итог' }
];

export default function LevelUpWizardModal(props) {
  if (!props.isOpen || !props.activeChar || typeof document === 'undefined') return null;
  const isSpecial = Boolean(props.activeChar.isSpecial);
  const fromLevel = isSpecial
    ? Math.max(1, Number(props.activeChar.level) || 1)
    : Math.max(1, Math.min(20, Number(props.activeChar.level) || 1));
  const toLevel = isSpecial
    ? Math.max(fromLevel + 1, Number(props.targetLevel) || fromLevel + 1)
    : Math.max(fromLevel + 1, Math.min(20, Number(props.targetLevel) || fromLevel + 1));
  return (
    <LevelUpWizardContent
      key={`${props.activeChar.id}_${fromLevel}_${toLevel}`}
      {...props}
      fromLevel={fromLevel}
      toLevel={toLevel}
    />
  );
}

function LevelUpWizardContent({
  onClose,
  activeChar,
  classesCatalog = [],
  fromLevel,
  toLevel,
  targetXp = null,
  onApply,
  onQuickManual,
  onRoll
}) {
  const { t, language } = useI18n();
  const classEntry = useMemo(
    () => findClassEntry(classesCatalog, activeChar?.classId, activeChar?.className),
    [classesCatalog, activeChar?.classId, activeChar?.className]
  );

  const isSpecial = Boolean(activeChar?.isSpecial);
  const [step, setStep] = useState(0);
  const [hpMode, setHpMode] = useState('avg'); // 'avg' | 'roll'
  const [rolledDie, setRolledDie] = useState(null);
  const [applyClassResources, setApplyClassResources] = useState(true);
  const [selectedSubclassName, setSelectedSubclassName] = useState(activeChar?.subclassName || '');
  const [selectedExtraSubclasses, setSelectedExtraSubclasses] = useState(() =>
    Array.isArray(activeChar?.extraSubclasses)
      ? activeChar.extraSubclasses.map((s) => String(s || '').trim()).filter(Boolean)
      : []
  );
  const [showSubclassPicker, setShowSubclassPicker] = useState(false);
  const [subclassSearch, setSubclassSearch] = useState('');
  const [asiMode, setAsiMode] = useState('skip'); // 'plus2' | 'plus1_1' | 'skip'
  const [asiStatA, setAsiStatA] = useState(() =>
    classEntry?.primaryAbility ? detectPrimaryAbilityKey(classEntry.primaryAbility) : 'str'
  );
  const [asiStatB, setAsiStatB] = useState('con');
  const [featureOverrides, setFeatureOverrides] = useState({});
  const [expandedFeatureId, setExpandedFeatureId] = useState(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const preview = useMemo(
    () =>
      buildLevelUpPreview({
        char: activeChar,
        classEntry,
        fromLevel,
        toLevel,
        subclassName: selectedSubclassName
      }),
    [activeChar, classEntry, fromLevel, toLevel, selectedSubclassName]
  );

  const existingFeatureNames = useMemo(
    () =>
      new Set(
        (Array.isArray(activeChar.classFeatureList) ? activeChar.classFeatureList : []).map((f) =>
          normalizeClassText(f?.name)
        )
      ),
    [activeChar.classFeatureList]
  );

  const isFeatureChecked = (feat) => {
    if (featureOverrides[feat.id] !== undefined) return Boolean(featureOverrides[feat.id]);
    return !existingFeatureNames.has(normalizeClassText(feat.name));
  };

  const currentHpMax = Math.max(1, Number(activeChar.hpMax) || 1);
  const currentHpCur = Math.max(0, Number(activeChar.hpCurrent) || 0);
  const currentHitDiceCur = Math.max(
    0,
    Math.min(fromLevel, activeChar.hitDiceCurrent ?? fromLevel)
  );

  // Account for CON boost if ASI raises CON on this level!
  const statsBefore = activeChar.stats || { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
  const statsAfter = { ...statsBefore };
  const statCap = isSpecial ? 99 : 20;
  if (preview.isAsiLevel && asiMode === 'plus2' && asiStatA) {
    statsAfter[asiStatA] = Math.min(statCap, (Number(statsAfter[asiStatA]) || 10) + 2);
  } else if (preview.isAsiLevel && asiMode === 'plus1_1') {
    if (asiStatA) statsAfter[asiStatA] = Math.min(statCap, (Number(statsAfter[asiStatA]) || 10) + 1);
    if (asiStatB && asiStatB !== asiStatA) {
      statsAfter[asiStatB] = Math.min(statCap, (Number(statsAfter[asiStatB]) || 10) + 1);
    }
  }
  const conModBefore = getModifier(statsBefore.con);
  const conModAfter = getModifier(statsAfter.con);
  const conDiff = conModAfter - conModBefore;
  // Retroactive +1 HP per previous level if CON modifier increased
  const conRetroBonus = conDiff > 0 ? conDiff * fromLevel : 0;

  const rawDieValue = hpMode === 'roll' ? (rolledDie ?? preview.avgDie) : preview.avgDie;
  const levelHpGain = Math.max(1, rawDieValue + conModAfter);
  const totalHpGain = levelHpGain + conRetroBonus;
  const nextHpMax = currentHpMax + totalHpGain;
  const nextHpCurrent = currentHpCur + totalHpGain;

  const handleRollHitDie = () => {
    const val = rollSingleDie(preview.hitDieSides);
    const total = Math.max(1, val + conModAfter);
    const formula = `1d${preview.hitDieSides}${formatMod(conModAfter)}`;
    setHpMode('roll');
    setRolledDie(val);
    onRoll?.(
      t('lvlup.rollHitDieLabel', 'Кость хитов (Ур. {level})').replace('{level}', String(toLevel)),
      formula,
      null,
      {
        formula,
        rolls: [val],
        dieType: preview.hitDieSides,
        modifier: conModAfter,
        total
      }
    );
  };

  const filteredSubclasses = (classEntry?.subclasses || []).filter((sub) => {
    const q = normalizeClassText(subclassSearch);
    if (!q) return true;
    const locName = localizeSubclassName(sub.name, language);
    const locDesc = localizeSubclassDescription(
      sub.name,
      sub.description,
      language,
      classEntry?.id
    );
    return (
      normalizeClassText(sub.name).includes(q) ||
      normalizeClassText(sub.description).includes(q) ||
      normalizeClassText(locName).includes(q) ||
      normalizeClassText(locDesc).includes(q)
    );
  });

  const selectedFeaturesToAdd = preview.featureCandidates.filter(isFeatureChecked);

  const selectedSubEntry = findSubclassEntry(classEntry, selectedSubclassName);

  const resourcePlan = getClassResourceUpdates(
    classEntry,
    toLevel,
    activeChar.classResources,
    statsAfter
  );

  const handleConfirm = () => {
    const targetFloor = DND_XP_THRESHOLDS[toLevel - 1] ?? 0;
    const nextXp =
      typeof targetXp === 'number'
        ? Math.max(Number(activeChar.xp) || 0, targetXp)
        : Math.max(Number(activeChar.xp) || 0, targetFloor);

    const existingList = Array.isArray(activeChar.classFeatureList)
      ? activeChar.classFeatureList
      : [];
    const getBaseFeatureKey = (name) =>
      normalizeClassText(String(name || '').split('(')[0]).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const isSameScalingFamily = (a, b) => {
      if (!a || !b) return false;
      if (a === b) return true;
      if (
        (a.includes('несгибаемый') || a.includes('упорный')) &&
        (b.includes('несгибаемый') || b.includes('упорный'))
      ) {
        return true;
      }
      if (a.includes('дикой формы') && b.includes('дикий облик')) return true;
      if (a.includes('дикий облик') && b.includes('дикой формы')) return true;
      if (a.includes('божественного вмешательства') && b.includes('божественное вмешательство')) return true;
      if (a.includes('избранного врага') && b.includes('избранный враг')) return true;
      if (a.includes('исследователя природы') && b.includes('исследователь природы')) return true;
      return false;
    };

    const nextFeatureList = existingList.map((f) => ({ ...f }));
    const appendedFeatures = [];
    selectedFeaturesToAdd.forEach((feat) => {
      const exactIdx = nextFeatureList.findIndex(
        (f) => normalizeClassText(f?.name) === normalizeClassText(feat.name)
      );
      if (exactIdx !== -1) {
        nextFeatureList[exactIdx] = { ...nextFeatureList[exactIdx], ...feat };
        return;
      }
      const nextBase = getBaseFeatureKey(feat.name);
      const isScalable = feat.category === 'Класс' && nextBase.length >= 4;
      const familyIdx = isScalable
        ? nextFeatureList.findIndex(
            (f) =>
              f?.category === 'Класс' &&
              isSameScalingFamily(getBaseFeatureKey(f?.name), nextBase) &&
              !/тайны магии|компетентность/i.test(nextBase)
          )
        : -1;
      if (familyIdx !== -1) {
        nextFeatureList[familyIdx] = {
          ...nextFeatureList[familyIdx],
          ...feat,
          id: nextFeatureList[familyIdx].id || feat.id
        };
      } else {
        nextFeatureList.push(feat);
        appendedFeatures.push(feat);
      }
    });

    const patch = {
      level: toLevel,
      xp: Math.max(0, Math.floor(nextXp)),
      hpMax: nextHpMax,
      hpCurrent: nextHpCurrent,
      hitDice: `${toLevel}к${preview.hitDieSides}`,
      hitDiceCurrent: Math.min(toLevel, currentHitDiceCur + 1),
      classFeatureList: nextFeatureList
    };

    if (classEntry && !activeChar.classId) {
      patch.classId = classEntry.id;
    }

    if (selectedSubclassName !== (activeChar.subclassName || '')) {
      patch.subclassName = selectedSubclassName;
    }
    if (isSpecial) {
      patch.extraSubclasses = selectedExtraSubclasses.filter(
        (s) => s && s !== selectedSubclassName
      );
    }

    if (preview.isAsiLevel && asiMode !== 'skip') {
      patch.stats = statsAfter;
    }

    if (preview.spellDiff.hasAny) {
      const currentSlots = { ...DEFAULT_SPELL_SLOTS, ...(activeChar.spellSlots || {}) };
      const nextSlots = {};
      for (let circle = 1; circle <= 9; circle++) {
        const nextMax = preview.spellDiff.after[circle - 1] || 0;
        const prevSlot = currentSlots[circle] || { max: 0, used: 0 };
        nextSlots[circle] = {
          max: nextMax,
          used: Math.min(Number(prevSlot.used) || 0, nextMax)
        };
      }
      patch.spellSlots = nextSlots;

      if ((!activeChar.spellcastingAbility || activeChar.spellcastingAbility === 'none') && classEntry) {
        const defaultAbility = getClassDefaultSpellAbility(classEntry.id);
        if (defaultAbility) {
          patch.spellcastingAbility = defaultAbility;
        }
      }
    }

    if (applyClassResources && resourcePlan.updates.length > 0) {
      patch.classResources = resourcePlan.nextResources;
    }

    onApply?.(patch, {
      fromLevel,
      toLevel,
      hpGain: totalHpGain,
      addedFeaturesCount: appendedFeatures.length,
      updatedResourcesCount: applyClassResources ? resourcePlan.updates.length : 0
    });
  };

  const canChooseSubclassNow =
    Boolean(classEntry?.subclasses?.length) &&
    (preview.needsSubclass || preview.isSubclassUnlockLevel || showSubclassPicker);

  return createPortal(
    <div
      className="fixed inset-0 z-[9990] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 font-serif"
      role="dialog"
      aria-modal="true"
      aria-label={t('lvlup.dialogLabel', 'Мастер повышения уровня')}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="ud-ornate ud-modal-polish relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-[#0c0a0e]/98 border border-amber-500/45 shadow-[0_28px_80px_rgba(0,0,0,0.9)] text-slate-100 overflow-hidden"
      >
        {/* Header */}
        <div className="shrink-0 px-5 pt-4 pb-3 border-b border-amber-500/20 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-amber-300">
              <Sparkles className="w-4 h-4 shrink-0" />
              <h3 className="text-base sm:text-lg font-extrabold tracking-wide uppercase">
                {t('lvlup.title', 'Повышение уровня')}
              </h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 truncate">
              {activeChar.name || t('lvlup.heroFallback', 'Герой')} ·{' '}
              {localizeClassName(classEntry?.name || activeChar.className, language) ||
                t('lvlup.noClassFallback', 'Без класса')}
              {selectedSubclassName
                ? ` (${localizeSubclassName(selectedSubclassName, language)})`
                : ''}{' '}
              ·{' '}
              <span className="text-amber-200 font-mono font-bold">
                {t('lvlup.levelRange', 'Ур. {from} → {to}')
                  .replace('{from}', String(fromLevel))
                  .replace('{to}', String(toLevel))}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ud-modal-close p-1.5 shrink-0"
            aria-label={t('common.close', 'Закрыть')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Stepper bar */}
        <div className="shrink-0 px-5 py-2.5 border-b border-amber-500/15 bg-slate-950/55 flex items-center gap-1 sm:gap-2 overflow-x-auto">
          {STEPS.map((s, idx) => {
            const isActive = idx === step;
            const isDone = idx < step;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(idx)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-amber-500/20 text-amber-200 border border-amber-400/60'
                    : isDone
                    ? 'text-emerald-300/90 hover:bg-slate-900/60 border border-transparent'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full text-[10px] font-mono font-bold flex items-center justify-center shrink-0 ${
                    isActive
                      ? 'bg-amber-400 text-slate-950'
                      : isDone
                      ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {isDone ? <Check className="w-2.5 h-2.5" /> : idx + 1}
                </span>
                <span>{t(s.labelKey, s.fallback)}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {!classEntry && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 px-3.5 py-2.5 text-xs text-amber-200/90 leading-relaxed">
              {t(
                'lvlup.classNotFound',
                'Класс «{name}» не найден в компендиуме — вы всё равно можете повысить уровень и хиты, а чтобы подтягивались умения, ячейки и подклассы, выберите класс из выпадающего списка в шапке персонажа.'
              ).replace('{name}', activeChar.className || '—')}
            </div>
          )}

          {/* STEP 1: HP */}
          {step === 0 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setHpMode('avg')}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
                    hpMode === 'avg'
                      ? 'bg-amber-500/15 border-amber-400/75 shadow-[0_0_20px_rgba(245,158,11,0.12)]'
                      : 'bg-slate-950/60 border-amber-500/20 hover:border-amber-400/45'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-amber-100">
                      {t('lvlup.hpAvgTitle', 'Среднее значение')}
                    </span>
                    {hpMode === 'avg' && <Check className="w-4 h-4 text-amber-300 shrink-0" />}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    {t('lvlup.hpAvgDesc', 'Надёжный стандарт D&D 5e: {avg} + {con} ({mod})')
                      .replace('{avg}', String(preview.avgDie))
                      .replace('{con}', t('abilityShort.con', 'ТЕЛ'))
                      .replace('{mod}', formatMod(conModAfter))}
                  </p>
                  <div className="text-base font-mono font-extrabold text-emerald-300 pt-1">
                    {t('lvlup.hpGain', '+{val} хитов').replace(
                      '{val}',
                      String(Math.max(1, preview.avgDie + conModAfter))
                    )}
                  </div>
                </button>

                <div
                  className={`p-3.5 rounded-xl border text-left transition-all space-y-1.5 ${
                    hpMode === 'roll'
                      ? 'bg-amber-500/15 border-amber-400/75 shadow-[0_0_20px_rgba(245,158,11,0.12)]'
                      : 'bg-slate-950/60 border-amber-500/20 hover:border-amber-400/45'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-amber-100">
                      {t('lvlup.hpRollTitle', 'Бросить кубик (1{die}{sides})')
                        .replace('{die}', t('lvlup.dieLetter', 'к'))
                        .replace('{sides}', String(preview.hitDieSides))}
                    </span>
                    {hpMode === 'roll' && <Check className="w-4 h-4 text-amber-300 shrink-0" />}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    {t('lvlup.hpRollDesc', 'Выпадает от 1 до {sides} + {con} ({mod})')
                      .replace('{sides}', String(preview.hitDieSides))
                      .replace('{con}', t('abilityShort.con', 'ТЕЛ'))
                      .replace('{mod}', formatMod(conModAfter))}
                  </p>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-base font-mono font-extrabold text-emerald-300">
                      {rolledDie !== null
                        ? t('lvlup.hpRollResult', '{rolled} → +{gain} хитов')
                            .replace('{rolled}', String(rolledDie))
                            .replace('{gain}', String(Math.max(1, rolledDie + conModAfter)))
                        : t('lvlup.hpNotRolled', 'Не брошено')}
                    </span>
                    <button
                      type="button"
                      onClick={handleRollHitDie}
                      className="px-3 py-1.5 rounded-lg bg-amber-500/25 hover:bg-amber-500/35 border border-amber-400/70 text-amber-100 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                    >
                      <Dices className="w-3.5 h-3.5" />
                      {rolledDie !== null
                        ? t('lvlup.rerollBtn', 'Перебросить')
                        : t('lvlup.rollBtn', 'Бросить')}
                    </button>
                  </div>
                </div>
              </div>

              {/* Manual tweak if rolled/house-ruled at table */}
              {hpMode === 'roll' && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/55 px-3.5 py-2.5">
                  <span className="text-xs text-slate-300">
                    {t(
                      'lvlup.manualDieLabel',
                      'Значение на кубике (можно ввести свой бросок со стола):'
                    )}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={preview.hitDieSides}
                    value={rolledDie ?? preview.avgDie}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      if (!Number.isFinite(v)) return;
                      setRolledDie(Math.max(1, Math.min(preview.hitDieSides, v)));
                    }}
                    className="w-16 px-2 py-1 rounded-lg bg-slate-900 border border-amber-500/35 text-center font-mono text-sm text-amber-200 focus:outline-none focus:border-amber-400"
                  />
                </div>
              )}

              {/* Preview bar */}
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/15 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Heart className="w-5 h-5 text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-slate-400">
                      {t('lvlup.maxHpLabel', 'Максимум хитов')}
                    </div>
                    <div className="text-lg font-mono font-extrabold text-slate-100 flex items-center gap-2">
                      <span>{currentHpMax}</span>
                      <ArrowRight className="w-4 h-4 text-emerald-400" />
                      <span className="text-emerald-300">{nextHpMax}</span>
                      <span className="text-xs font-semibold text-emerald-400/90">
                        (+{totalHpGain})
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    {t('sheet.hitDice', 'Кости хитов')}
                  </div>
                  <div className="text-sm font-mono font-bold text-amber-200">
                    {fromLevel}
                    {t('lvlup.dieLetter', 'к')}
                    {preview.hitDieSides} → {toLevel}
                    {t('lvlup.dieLetter', 'к')}
                    {preview.hitDieSides}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: PROFICIENCY, SPELL SLOTS & CLASS EXTRAS */}
          {step === 1 && (
            <div className="space-y-4">
              {/* Proficiency Bonus */}
              <div className="rounded-xl border border-amber-500/25 bg-slate-950/65 p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Shield className="w-5 h-5 text-amber-400 shrink-0" />
                  <div>
                    <div className="text-sm font-bold text-amber-100">
                      {t('lvlup.profBonusTitle', 'Бонус мастерства')}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {preview.profChanged
                        ? t('lvlup.profChangedDesc', 'Автоматически растёт на этом уровне!')
                        : t('lvlup.profSameDesc', 'Остаётся прежним (растёт на 5, 9, 13 и 17 ур.)')}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 font-mono text-base font-extrabold">
                  <span className="text-slate-300">+{preview.profBefore}</span>
                  {preview.profChanged && (
                    <>
                      <ArrowRight className="w-4 h-4 text-amber-400" />
                      <span className="text-amber-300">+{preview.profAfter}</span>
                    </>
                  )}
                </div>
              </div>

              {/* Spell Slots */}
              {preview.spellDiff.hasAny && (
                <div className="rounded-xl border border-purple-500/30 bg-purple-950/12 p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-purple-300 shrink-0" />
                      <span className="text-sm font-bold text-purple-100">
                        {preview.spellDiff.isPact
                          ? t('lvlup.pactSlots', 'Ячейки договора')
                          : t('lvlup.spellSlots', 'Ячейки заклинаний')}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-purple-300/90 flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      {t('lvlup.autoUpdate', 'Обновятся автоматически')}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {preview.spellDiff.changes.map((c) => (
                      <div
                        key={c.circle}
                        className={`rounded-lg border px-2.5 py-2 text-center ${
                          c.changed
                            ? 'border-purple-400/55 bg-purple-500/15'
                            : 'border-slate-800 bg-slate-950/50'
                        }`}
                      >
                        <div className="text-[10px] uppercase tracking-wider text-slate-400">
                          {t('lvlup.circleLabel', '{circle} круг').replace(
                            '{circle}',
                            String(c.circle)
                          )}
                        </div>
                        <div className="text-sm font-mono font-bold mt-0.5 flex items-center justify-center gap-1">
                          <span className={c.changed ? 'text-slate-400' : 'text-slate-200'}>
                            {c.before}
                          </span>
                          {c.changed && (
                            <>
                              <span className="text-purple-400">→</span>
                              <span className="text-purple-200">{c.after}</span>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Class Extra Progression Columns */}
              {preview.extrasDiff.length > 0 && (
                <div className="rounded-xl border border-amber-500/20 bg-slate-950/60 p-3.5 space-y-2.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-300/90">
                    {t('lvlup.classParams', 'Параметры класса ({name})').replace(
                      '{name}',
                      localizeClassName(classEntry?.name || '', language)
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {preview.extrasDiff.map((item) => (
                      <div
                        key={item.key}
                        className={`rounded-lg border px-3 py-2 ${
                          item.changed
                            ? 'border-amber-400/50 bg-amber-500/12'
                            : 'border-slate-800 bg-slate-950/60'
                        }`}
                      >
                        <div className="text-[10.5px] text-slate-400 truncate">
                          {localizeExtraColumnLabel(item.label, language)}
                        </div>
                        <div className="text-sm font-mono font-bold mt-0.5 flex items-center gap-1.5">
                          <span className={item.changed ? 'text-slate-400' : 'text-slate-200'}>
                            {item.before}
                          </span>
                          {item.changed && (
                            <>
                              <span className="text-amber-400">→</span>
                              <span className="text-amber-200">{item.after}</span>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Class Resources Auto-add / Upgrade */}
              {resourcePlan.updates.length > 0 && (
                <div className="rounded-xl border border-amber-500/35 bg-gradient-to-br from-amber-950/22 via-slate-950/75 to-slate-950/85 p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Flame className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="text-sm font-bold text-amber-100">
                        {t('sheet.classResources', 'Ресурсы Класса')}
                      </span>
                    </div>
                    <FantasyCheckbox
                      checked={applyClassResources}
                      onChange={setApplyClassResources}
                      accent="gold"
                      label={t('lvlup.resourcesAutoLabel', 'Добавить / обновить автоматически')}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {resourcePlan.updates.map((res) => (
                      <div
                        key={res.name}
                        className="rounded-xl border border-amber-400/35 bg-slate-950/70 px-3 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-amber-100 truncate">
                            {localizeClassResourceName(res.name, t)}
                          </div>
                          <div className="text-[10.5px] text-slate-400">
                            {res.action === 'add'
                              ? t('lvlup.resourceNew', 'Новый ресурс · ')
                              : t('lvlup.resourceUpdate', 'Обновление · ')}
                            {res.resetOn === 'short'
                              ? t('lvlup.restShortLower', 'короткий отдых')
                              : t('lvlup.restLongLower', 'долгий отдых')}
                          </div>
                        </div>
                        <div className="font-mono text-xs font-extrabold text-amber-300 shrink-0 whitespace-nowrap">
                          {res.action === 'add'
                            ? t('lvlup.pcs', '{count} шт.').replace('{count}', String(res.afterMax))
                            : `${res.beforeMax} → ${res.afterMax}`}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!preview.spellDiff.hasAny &&
                preview.extrasDiff.length === 0 &&
                resourcePlan.updates.length === 0 && (
                <div className="text-xs text-slate-400 text-center py-4">
                  {t(
                    'lvlup.noMagicChanges',
                    'На этом уровне нет изменений ячеек заклинаний или особых счётчиков класса.'
                  )}
                </div>
              )}
            </div>
          )}

          {/* STEP 3: SUBCLASS, ASI & NEW CLASS FEATURES */}
          {step === 2 && (
            <div className="space-y-4">
              {/* Subclass section */}
              {classEntry?.subclasses?.length > 0 && (
                <div className="rounded-xl border border-amber-500/25 bg-slate-950/65 p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-amber-200 flex items-center gap-2">
                        <span>
                          {isSpecial
                            ? t('special.wizardSubclassesTitle', 'Подклассы (Особый режим)')
                            : t('special.wizardSubclassTitle', 'Подкласс (архетип)')}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {(() => {
                          const allPicked = [selectedSubclassName, ...(isSpecial ? selectedExtraSubclasses : [])].filter(Boolean);
                          if (allPicked.length > 0) {
                            const localizedPicked = allPicked.map((s) =>
                              localizeSubclassName(s, language)
                            );
                            return t('special.wizardPickedLabel', 'Выбрано: {list}').replace(
                              '{list}',
                              localizedPicked.join(', ')
                            );
                          }
                          if (isSpecial) return t('special.wizardMultiHint', 'Можно выбрать сразу несколько подклассов');
                          return toLevel >= (preview.subclassUnlockLevel ?? 3)
                            ? t('special.wizardUnlockAt', 'Открывается на {level} уровне — выберите подкласс').replace('{level}', String(preview.subclassUnlockLevel))
                            : t('special.wizardAvailableAt', 'Станет доступен на {level} уровне').replace('{level}', String(preview.subclassUnlockLevel));
                        })()}
                      </div>
                    </div>
                    {!canChooseSubclassNow && (isSpecial || toLevel >= (preview.subclassUnlockLevel ?? 3)) && (
                      <button
                        type="button"
                        onClick={() => setShowSubclassPicker(true)}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-500/35 text-[11px] font-semibold text-amber-200 cursor-pointer"
                      >
                        {isSpecial
                          ? t('special.wizardPickSubclassesBtn', 'Выбрать подклассы')
                          : t('special.wizardChangeBtn', 'Изменить')}
                      </button>
                    )}
                    {canChooseSubclassNow && selectedSubclassName && (
                      <button
                        type="button"
                        onClick={() => setShowSubclassPicker(false)}
                        className="px-2.5 py-1 rounded-lg text-[11px] text-slate-400 hover:text-amber-200 cursor-pointer"
                      >
                        {t('special.wizardHideListBtn', 'Скрыть список')}
                      </button>
                    )}
                  </div>

                  {canChooseSubclassNow && (
                    <div className="space-y-2 pt-1">
                      {classEntry.subclasses.length > 5 && (
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={subclassSearch}
                            onChange={(e) => setSubclassSearch(e.target.value)}
                            placeholder={t('special.wizardSearchSubclass', 'Поиск подкласса...')}
                            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700/80 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                          />
                        </div>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-1">
                        {filteredSubclasses.map((sub) => {
                          const isPrimary = selectedSubclassName === sub.name;
                          const isExtra = isSpecial && selectedExtraSubclasses.includes(sub.name);
                          const isPicked = isPrimary || isExtra;
                          return (
                            <button
                              key={sub.name}
                              type="button"
                              onClick={() => {
                                if (!isSpecial) {
                                  setSelectedSubclassName(sub.name);
                                  return;
                                }
                                if (isPrimary) {
                                  const [nextPrimary = '', ...rest] = selectedExtraSubclasses;
                                  setSelectedSubclassName(nextPrimary);
                                  setSelectedExtraSubclasses(rest);
                                } else if (isExtra) {
                                  setSelectedExtraSubclasses((prev) => prev.filter((s) => s !== sub.name));
                                } else if (!selectedSubclassName) {
                                  setSelectedSubclassName(sub.name);
                                } else {
                                  setSelectedExtraSubclasses((prev) => [...prev, sub.name]);
                                }
                              }}
                              className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
                                isPicked
                                  ? 'bg-amber-500/18 border-amber-400/75 text-amber-100'
                                  : 'bg-slate-900/70 border-slate-800 hover:border-amber-500/40 text-slate-200'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold leading-snug">
                                  {localizeSubclassName(sub.name, language)}
                                </span>
                                {isPicked && <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                              </div>
                              {sub.description && (
                                <p className="text-[11px] text-slate-400 line-clamp-2 leading-snug">
                                  {localizeSubclassDescription(
                                    sub.name,
                                    sub.description,
                                    language,
                                    classEntry?.id
                                  )}
                                </p>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ASI section */}
              {preview.isAsiLevel && (
                <div className="rounded-xl border border-sky-500/30 bg-sky-950/15 p-3.5 space-y-3">
                  <div>
                    <div className="text-sm font-bold text-sky-200 flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-sky-300" />
                      {t('lvlup.asiTitle', 'Увеличение характеристик (Ур. {level})').replace(
                        '{level}',
                        String(toLevel)
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {t(
                        'lvlup.asiDesc',
                        'Можно повысить характеристики прямо здесь или пропустить, чтобы добавить черту из Компендиума.'
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: 'plus2', label: t('lvlup.asiPlus2', '+2 к одной') },
                      { id: 'plus1_1', label: t('lvlup.asiPlus1_1', '+1 и +1 к двум') },
                      { id: 'skip', label: t('lvlup.asiSkip', 'Пропустить (черта)') }
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setAsiMode(opt.id)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                          asiMode === opt.id
                            ? 'bg-sky-500/25 border-sky-400/75 text-sky-100'
                            : 'bg-slate-900/70 border-slate-700 text-slate-300 hover:border-sky-500/45'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {asiMode !== 'skip' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-300/85 block">
                          {asiMode === 'plus2'
                            ? t('lvlup.asiStatPlus2', 'Характеристика (+2)')
                            : t('lvlup.asiStatFirst', 'Первая характеристика (+1)')}
                        </label>
                        <FantasySelect
                          value={asiStatA}
                          accent="sky"
                          options={ABILITY_OPTIONS.map((a) => {
                            const cur = Number(statsBefore[a.key]) || 10;
                            const next = Math.min(statCap, cur + (asiMode === 'plus2' ? 2 : 1));
                            return {
                              value: a.key,
                              label: t(`ability.${a.key}`, a.label),
                              hint: `${cur} → ${next}`
                            };
                          })}
                          onChange={(nextKey) => {
                            setAsiStatA(nextKey);
                            if (nextKey === asiStatB) {
                              const fallback = ABILITY_OPTIONS.find((a) => a.key !== nextKey);
                              if (fallback) setAsiStatB(fallback.key);
                            }
                          }}
                          triggerClassName="rounded-xl py-2.5 px-3 text-xs font-semibold"
                        />
                      </div>

                      {asiMode === 'plus1_1' && (
                        <div className="space-y-1">
                          <label className="text-[11px] text-slate-300/85 block">
                            {t('lvlup.asiStatSecond', 'Вторая характеристика (+1)')}
                          </label>
                          <FantasySelect
                            value={asiStatB}
                            accent="sky"
                            options={ABILITY_OPTIONS.filter((a) => a.key !== asiStatA).map((a) => {
                              const cur = Number(statsBefore[a.key]) || 10;
                              const next = Math.min(statCap, cur + 1);
                              return {
                                value: a.key,
                                label: t(`ability.${a.key}`, a.label),
                                hint: `${cur} → ${next}`
                              };
                            })}
                            onChange={setAsiStatB}
                            triggerClassName="rounded-xl py-2.5 px-3 text-xs font-semibold"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* New Features checklist */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    {t('lvlup.newFeaturesTitle', 'Новые умения в «Способности и Умения»')}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {selectedFeaturesToAdd.length} / {preview.featureCandidates.length}
                  </span>
                </div>

                {preview.featureCandidates.length === 0 ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-950/50 px-3.5 py-4 text-xs text-slate-400 text-center">
                    {t(
                      'lvlup.noNewFeatures',
                      'На {level} уровне отдельных новых умений в таблице класса нет.'
                    ).replace('{level}', String(toLevel))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {preview.featureCandidates.map((feat) => {
                      const checked = isFeatureChecked(feat);
                      const expanded = expandedFeatureId === feat.id;
                      const localizedName = localizeFeatureName(feat.name, language);
                      const locSubSource = localizeSubclassName(feat.source, language);
                      const localizedSource =
                        locSubSource !== feat.source
                          ? locSubSource
                          : localizeClassName(feat.source, language);
                      const localizedDesc = getLocalizedScaledFeatureDesc(
                        feat.classId || classEntry?.id,
                        feat.name,
                        feat.level,
                        language
                      );
                      const displayDescription = localizedDesc || feat.description;
                      const displaySummary = localizedDesc || feat.summary;
                      return (
                        <div
                          key={feat.id}
                          className={`rounded-xl border transition-colors overflow-hidden ${
                            checked
                              ? 'border-amber-400/50 bg-slate-950/75'
                              : 'border-slate-800 bg-slate-950/40 opacity-75'
                          }`}
                        >
                          <div className="flex items-start gap-2.5 p-3">
                            <div className="pt-0.5 shrink-0">
                              <FantasyCheckbox
                                checked={checked}
                                accent="gold"
                                onChange={(nextChecked) =>
                                  setFeatureOverrides((prev) => ({
                                    ...prev,
                                    [feat.id]: nextChecked
                                  }))
                                }
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => setExpandedFeatureId(expanded ? null : feat.id)}
                              className="flex-1 min-w-0 text-left cursor-pointer space-y-0.5"
                            >
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-bold text-amber-200 leading-snug">
                                  {localizedName}
                                </span>
                                <span className="text-[10.5px] text-slate-400">
                                  {t('lvlup.levelShort', 'Ур. {level}').replace(
                                    '{level}',
                                    String(feat.level)
                                  )}{' '}
                                  · {localizedSource}
                                </span>
                              </div>
                              {expanded ? (
                                <div className="pt-1">
                                  <ClassRichText text={displayDescription} compact />
                                </div>
                              ) : (
                                <p className="text-xs text-slate-300/85 leading-relaxed line-clamp-2">
                                  {displaySummary}
                                </p>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 4: SUMMARY */}
          {step === 3 && (
            <div className="space-y-4">
              {/* Hero crest header */}
              <div className="relative overflow-hidden rounded-2xl border border-amber-400/40 bg-gradient-to-br from-[#1d150c]/95 via-[#110e13]/95 to-[#0b0a0d]/95 p-4 shadow-[0_12px_36px_rgba(0,0,0,0.55)]">
                <div className="pointer-events-none absolute -top-12 right-0 w-44 h-44 rounded-full bg-amber-500/12 blur-3xl" />
                <div className="relative flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl border border-amber-400/50 bg-gradient-to-br from-amber-500/25 to-amber-900/25 flex items-center justify-center text-amber-200 shadow-[0_0_16px_rgba(245,158,11,0.2)] shrink-0">
                      <Crown className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-base font-extrabold text-amber-100 truncate">
                        {activeChar.name || t('lvlup.heroFallback', 'Герой')}
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        {localizeClassName(classEntry?.name || activeChar.className, language) ||
                          t('lvlup.noClassFallback', 'Без класса')}
                        {(selectedSubEntry?.name || selectedSubclassName) && (
                          <span className="text-amber-300/85">
                            {' '}·{' '}
                            {localizeSubclassName(
                              selectedSubEntry?.name || selectedSubclassName,
                              language
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl border border-amber-400/45 bg-amber-500/12 px-3 py-1.5 font-mono text-sm font-extrabold">
                    <span className="text-slate-300">
                      {t('lvlup.levelShort', 'Ур. {level}').replace('{level}', String(fromLevel))}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
                    <span className="text-amber-200">{toLevel}</span>
                  </div>
                </div>
              </div>

              {/* Ornate stat tiles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <SummaryTile
                  icon={Heart}
                  tone="emerald"
                  label={t('lvlup.maxHpLabel', 'Максимум хитов')}
                  value={`${currentHpMax} → ${nextHpMax}`}
                  badge={`+${totalHpGain}`}
                />
                <SummaryTile
                  icon={Dices}
                  tone="amber"
                  label={t('sheet.hitDice', 'Кости хитов')}
                  value={`${fromLevel}${t('lvlup.dieLetter', 'к')}${preview.hitDieSides} → ${toLevel}${t('lvlup.dieLetter', 'к')}${preview.hitDieSides}`}
                  badge={`+1${t('lvlup.dieLetter', 'к')}${preview.hitDieSides}`}
                />
                <SummaryTile
                  icon={Shield}
                  tone={preview.profChanged ? 'amber' : 'slate'}
                  label={t('lvlup.profBonusTitle', 'Бонус мастерства')}
                  value={
                    preview.profChanged
                      ? `+${preview.profBefore} → +${preview.profAfter}`
                      : `+${preview.profAfter}`
                  }
                  badge={
                    preview.profChanged
                      ? t('lvlup.profGrewBadge', 'вырос!')
                      : t('lvlup.profSameBadge', 'без изм.')
                  }
                />
                <SummaryTile
                  icon={Sparkles}
                  tone={selectedSubEntry?.name || selectedSubclassName ? 'amber' : 'slate'}
                  label={t('lvlup.subclassLabel', 'Подкласс')}
                  value={
                    selectedSubEntry?.name || selectedSubclassName
                      ? localizeSubclassName(
                          selectedSubEntry?.name || selectedSubclassName,
                          language
                        )
                      : t('lvlup.subclassNone', 'Не выбран')
                  }
                />
                {preview.spellDiff.hasAny && (
                  <SummaryTile
                    icon={BookOpen}
                    tone="purple"
                    label={
                      preview.spellDiff.isPact
                        ? t('lvlup.pactSlots', 'Ячейки договора')
                        : t('lvlup.spellSlots', 'Ячейки заклинаний')
                    }
                    value={t('lvlup.slotsWillUpdate', 'Обновятся')}
                  />
                )}
                {preview.isAsiLevel && (
                  <SummaryTile
                    icon={Award}
                    tone={asiMode !== 'skip' ? 'sky' : 'slate'}
                    label={t('lvlup.abilitiesLabel', 'Характеристики')}
                    value={
                      asiMode === 'skip'
                        ? t('lvlup.forFeat', 'Под черту')
                        : asiMode === 'plus2'
                        ? `${t(`ability.${asiStatA}`, abilityLabel(asiStatA))} +2`
                        : `${t(`ability.${asiStatA}`, abilityLabel(asiStatA))} +1, ${t(`ability.${asiStatB}`, abilityLabel(asiStatB))} +1`
                    }
                  />
                )}
              </div>

              {applyClassResources && resourcePlan.updates.length > 0 && (
                <div className="rounded-xl border border-amber-400/30 bg-gradient-to-br from-amber-950/18 to-slate-950/75 p-3.5 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300/90 flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5" /> {t('sheet.classResources', 'Ресурсы Класса')} ({resourcePlan.updates.length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {resourcePlan.updates.map((res) => (
                      <div
                        key={res.name}
                        className="rounded-lg border border-amber-400/35 bg-amber-500/10 px-2.5 py-1 text-xs flex items-center gap-1.5"
                      >
                        <span className="text-amber-100 font-semibold">
                          {localizeClassResourceName(res.name, t)}
                        </span>
                        <span className="font-mono text-amber-300 text-[11px]">
                          {res.action === 'add'
                            ? `+${res.afterMax}`
                            : `${res.beforeMax}→${res.afterMax}`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedFeaturesToAdd.length > 0 && (
                <div className="rounded-xl border border-amber-400/25 bg-slate-950/65 p-3.5 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-200/85">
                    {t(
                      'lvlup.summaryFeaturesTitle',
                      'Добавятся в «Способности и Умения» ({count})'
                    ).replace('{count}', String(selectedFeaturesToAdd.length))}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedFeaturesToAdd.map((f) => (
                      <span
                        key={f.id}
                        className="px-2.5 py-1 rounded-lg border border-amber-400/30 bg-amber-500/10 text-xs text-amber-100"
                      >
                        {localizeFeatureName(f.name, language)}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 px-5 py-3.5 border-t border-amber-500/20 bg-slate-950/65 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> {t('lvlup.backBtn', 'Назад')}
              </button>
            ) : (
              onQuickManual && (
                <button
                  type="button"
                  onClick={onQuickManual}
                  className="text-[11px] text-slate-400 hover:text-amber-200 underline underline-offset-2 cursor-pointer"
                >
                  {t('lvlup.quickManualBtn', 'Просто +1 вручную')}
                </button>
              )
            )}
          </div>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
              className="px-4 py-2 rounded-xl bg-amber-500/22 hover:bg-amber-500/34 border border-amber-400/75 text-amber-100 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {t('lvlup.nextBtn', 'Далее')} <ChevronRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleConfirm}
              className="px-5 py-2 rounded-xl bg-emerald-500/25 hover:bg-emerald-500/38 border border-emerald-400/80 text-emerald-100 text-xs font-bold flex items-center gap-1.5 shadow-[0_0_20px_rgba(16,185,129,0.2)] transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" /> {t('lvlup.finishBtn', 'Завершить повышение')}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

const TONE_STYLES = {
  emerald: {
    card: 'border-emerald-500/35 bg-gradient-to-br from-emerald-950/28 via-[#0f1312]/90 to-[#0a0b0c]/95',
    icon: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-300',
    value: 'text-emerald-200',
    badge: 'text-emerald-300/90 border-emerald-400/35 bg-emerald-500/12'
  },
  amber: {
    card: 'border-amber-500/35 bg-gradient-to-br from-amber-950/28 via-[#14100b]/90 to-[#0a090c]/95',
    icon: 'border-amber-400/45 bg-amber-500/15 text-amber-300',
    value: 'text-amber-100',
    badge: 'text-amber-200/95 border-amber-400/35 bg-amber-500/12'
  },
  purple: {
    card: 'border-purple-500/35 bg-gradient-to-br from-purple-950/28 via-[#120e16]/90 to-[#0a090d]/95',
    icon: 'border-purple-400/45 bg-purple-500/15 text-purple-300',
    value: 'text-purple-100',
    badge: 'text-purple-200 border-purple-400/35 bg-purple-500/12'
  },
  sky: {
    card: 'border-sky-500/35 bg-gradient-to-br from-sky-950/28 via-[#0d1216]/90 to-[#0a0b0e]/95',
    icon: 'border-sky-400/45 bg-sky-500/15 text-sky-300',
    value: 'text-sky-100',
    badge: 'text-sky-200 border-sky-400/35 bg-sky-500/12'
  },
  slate: {
    card: 'border-slate-700/60 bg-gradient-to-br from-slate-900/75 to-[#0b0a0e]/95',
    icon: 'border-slate-600/55 bg-slate-800/70 text-slate-300',
    value: 'text-slate-100',
    badge: 'text-slate-400 border-slate-700 bg-slate-900/80'
  }
};

function SummaryTile({ icon: Icon, label, value, badge, tone = 'slate' }) {
  const st = TONE_STYLES[tone] || TONE_STYLES.slate;
  return (
    <div className={`rounded-xl border px-3.5 py-3 flex items-center gap-3 shadow-inner ${st.card}`}>
      <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${st.icon}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10.5px] uppercase tracking-wider text-slate-400 truncate">
            {label}
          </span>
          {badge && (
            <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border shrink-0 ${st.badge}`}>
              {badge}
            </span>
          )}
        </div>
        <div className={`text-sm font-mono font-extrabold leading-snug mt-0.5 truncate ${st.value}`}>
          {value}
        </div>
      </div>
    </div>
  );
}

function abilityLabel(key) {
  return ABILITY_OPTIONS.find((a) => a.key === key)?.label || key;
}

function detectPrimaryAbilityKey(primaryStr) {
  const s = normalizeClassText(primaryStr);
  if (s.includes('ловк')) return 'dex';
  if (s.includes('тело')) return 'con';
  if (s.includes('интел')) return 'int';
  if (s.includes('мудр')) return 'wis';
  if (s.includes('хариз')) return 'cha';
  return 'str';
}

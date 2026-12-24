import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X, Flame, Sparkles, Crosshair, RotateCcw, AlertTriangle, BookOpen, Shield, Heart, Zap
} from 'lucide-react';
import {
  getSpellCastPreview,
  doubleDiceFormula,
  getPluralRu,
  METAMAGIC_OPTIONS,
  SORCERY_SLOT_COSTS,
  getMetamagicCost,
  isSelfRangeSpell,
  inferSpellDamageType
} from '../utils/spellCasting.js';
import {
  formatMod,
  rollSegmentedDamage,
  getBreakdownSegmentStyle
} from '../utils/dndHelpers.js';
import { ROMAN_CIRCLES } from '../constants/grimoireSpells.js';

export default function CastSpellModal({
  spell,
  onClose,
  currentSlots,
  charLevel = 1,
  spellAbilityKey = 'none',
  spellAbilityMod = 0,
  spellAttackBonus = 0,
  spellSaveDC = 10,
  isSorcerer = false,
  sorcererLevel = 0,
  sorceryPointsMax = 0,
  sorceryPointsRemaining = 0,
  onSpendSlot,
  onSpendSorceryPoints,
  onCreateSorcerySlot,
  onToggleSpellFreeCast,
  onRoll,
  showToast
}) {
  const baseLevel = Math.max(0, Math.min(9, Number(spell?.level) || 0));
  const isCantrip = baseLevel === 0;

  const defaultCastLevel = useMemo(() => {
    if (isCantrip) return 0;
    if (spell?.castFreeByDefault) return baseLevel;
    for (let lvl = baseLevel; lvl <= 9; lvl++) {
      const s = currentSlots?.[lvl] || { max: 0, used: 0 };
      const free = Math.max(0, (Number(s.max) || 0) - (Number(s.used) || 0));
      if (free > 0) return lvl;
    }
    return baseLevel;
  }, [baseLevel, isCantrip, currentSlots, spell?.castFreeByDefault]);

  const [castLevel, setCastLevel] = useState(defaultCastLevel);
  // 'slot' | 'free' | 'ritual'
  const [castMode, setCastMode] = useState(() => {
    if (isCantrip) return 'free';
    if (spell?.castFreeByDefault) return 'free';
    return 'slot';
  });
  const [slotAlreadySpent, setSlotAlreadySpent] = useState(false);
  const [selectedMetamagic, setSelectedMetamagic] = useState([]);
  const [metamagicAlreadySpent, setMetamagicAlreadySpent] = useState(false);
  const [metamagicOpen, setMetamagicOpen] = useState(false);
  const [customFormula, setCustomFormula] = useState(null);
  const [useAltDie, setUseAltDie] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const isRitualMode = castMode === 'ritual';
  const isFreeMode = castMode === 'free';
  const effectiveCastLevel = isCantrip ? 0 : isRitualMode ? baseLevel : castLevel;

  const preview = useMemo(
    () =>
      getSpellCastPreview({
        spell,
        castLevel: effectiveCastLevel,
        charLevel,
        spellAbilityMod: spellAbilityKey !== 'none' ? spellAbilityMod : 0
      }),
    [spell, effectiveCastLevel, charLevel, spellAbilityMod, spellAbilityKey]
  );

  const spellElement = useMemo(
    () => (preview.isHealing ? 'Лечение' : inferSpellDamageType(spell)),
    [spell, preview.isHealing]
  );
  const spellElementStyle = useMemo(
    () =>
      spellElement
        ? getBreakdownSegmentStyle(spellElement, spellElement === 'Лечение' ? 'heal' : 'element')
        : null,
    [spellElement]
  );

  const selectedSlotInfo = useMemo(() => {
    if (isCantrip || isRitualMode || isFreeMode) return { max: 0, used: 0, free: 0 };
    const s = currentSlots?.[effectiveCastLevel] || { max: 0, used: 0 };
    const max = Number(s.max) || 0;
    const used = Number(s.used) || 0;
    return { max, used, free: Math.max(0, max - used) };
  }, [currentSlots, effectiveCastLevel, isCantrip, isRitualMode, isFreeMode]);

  const metamagicCostTotal = useMemo(
    () => selectedMetamagic.reduce((sum, id) => sum + getMetamagicCost(id, effectiveCastLevel), 0),
    [selectedMetamagic, effectiveCastLevel]
  );

  const activeMetamagicNames = useMemo(
    () =>
      selectedMetamagic
        .map((id) => METAMAGIC_OPTIONS.find((m) => m.id === id)?.name)
        .filter(Boolean),
    [selectedMetamagic]
  );

  const autoFormula = useAltDie && preview.altFormula ? preview.altFormula : preview.formula;
  const activeFormula = (customFormula !== null ? customFormula : autoFormula).trim();
  const activeUnitFormula = preview.unitFormula || '';
  const critFormula = activeFormula ? doubleDiceFormula(activeFormula) : '';
  const critUnitFormula = activeUnitFormula ? doubleDiceFormula(activeUnitFormula) : '';

  const isMultiProjectile = preview.unitCount > 1 && Boolean(activeUnitFormula);
  const hasAttackRoll = Boolean(spell?.isAttack) && spellAbilityKey !== 'none';
  const hasDamageOrEffect = Boolean(activeFormula);

  const isSelfRange = isSelfRangeSpell(spell?.range);
  const isAlreadyBonusAction = String(spell?.castingTime || '').toLowerCase().includes('бонус');
  const sorceryCreateCost = !isCantrip ? SORCERY_SLOT_COSTS[effectiveCastLevel] || 0 : 0;
  const canCreateMissingSlot =
    isSorcerer &&
    castMode === 'slot' &&
    !slotAlreadySpent &&
    effectiveCastLevel >= 1 &&
    effectiveCastLevel <= 5 &&
    selectedSlotInfo.free <= 0 &&
    sorceryPointsRemaining >= sorceryCreateCost;

  const handleSelectCircle = (lvl) => {
    if (isRitualMode) setCastMode('slot');
    setCastLevel(lvl);
    setCustomFormula(null);
  };

  const handleChangeCastMode = (nextMode) => {
    setCastMode(nextMode);
    setCustomFormula(null);
    if (nextMode === 'ritual') {
      setCastLevel(baseLevel);
    }
  };

  const handleToggleMetamagic = (opt) => {
    if (metamagicAlreadySpent) return;
    setSelectedMetamagic((prev) => {
      if (prev.includes(opt.id)) {
        return prev.filter((id) => id !== opt.id);
      }
      // Официальное правило D&D 5e: только 1 метамагия, кроме «Усиленного» (Empowered)
      const next = opt.stackable
        ? [...prev, opt.id]
        : [...prev.filter((id) => METAMAGIC_OPTIONS.find((m) => m.id === id)?.stackable), opt.id];
      const nextCost = next.reduce((sum, id) => sum + getMetamagicCost(id, effectiveCastLevel), 0);
      if (nextCost > sorceryPointsRemaining) {
        showToast?.(`Недостаточно единиц чародейства (нужно ${nextCost}, доступно ${sorceryPointsRemaining}).`);
        return prev;
      }
      return next;
    });
  };

  const consumeResourcesIfNeeded = () => {
    if (!metamagicAlreadySpent && selectedMetamagic.length > 0) {
      if (metamagicCostTotal > sorceryPointsRemaining) {
        showToast?.(`Недостаточно единиц чародейства (нужно ${metamagicCostTotal})!`);
        return false;
      }
    }

    if (!isCantrip && castMode === 'slot' && !slotAlreadySpent) {
      if (selectedSlotInfo.free <= 0) {
        showToast?.(`Нет свободных ячеек ${effectiveCastLevel} круга! Выберите «Без ячейки» или создайте ячейку.`);
        return false;
      }
      onSpendSlot?.(effectiveCastLevel);
      setSlotAlreadySpent(true);
    }

    if (!metamagicAlreadySpent && selectedMetamagic.length > 0) {
      onSpendSorceryPoints?.(metamagicCostTotal);
      setMetamagicAlreadySpent(true);
    }

    return true;
  };

  const buildLabel = (suffix = '') => {
    const circleTag = isCantrip
      ? ''
      : isRitualMode
      ? ' (Ритуал)'
      : isFreeMode
      ? effectiveCastLevel > baseLevel
        ? ` (${effectiveCastLevel} кр., без ячейки)`
        : ' (Без ячейки)'
      : effectiveCastLevel > baseLevel
      ? ` (${effectiveCastLevel} круг)`
      : ` (${baseLevel} кр.)`;
    const metaTag =
      activeMetamagicNames.length > 0 ? ` [${activeMetamagicNames.join(', ')}]` : '';
    const part = suffix ? ` — ${suffix}` : '';
    return `Заклинание: ${spell.name}${circleTag}${metaTag}${part}`;
  };

  const buildSpellMeta = () => ({
    ...spell,
    level: effectiveCastLevel,
    castLevel: effectiveCastLevel,
    damageType: spellElement || ''
  });

  const handleRollAttack = () => {
    if (!consumeResourcesIfNeeded()) return;
    const attackSuffix = isMultiProjectile ? 'Атака (луч)' : 'Атака';
    onRoll(buildLabel(attackSuffix), `1d20${formatMod(spellAttackBonus)}`, buildSpellMeta());
    if (!hasDamageOrEffect) onClose();
  };

  const handleRollEffect = (formulaToRoll, suffix = '', closeAfter = false) => {
    if (!formulaToRoll) return;
    if (!consumeResourcesIfNeeded()) return;
    const parsedBreakdown = spellElement
      ? rollSegmentedDamage([
          {
            label: spellElement,
            category: spellElement === 'Лечение' ? 'heal' : 'element',
            formula: formulaToRoll,
            displayFormula: formulaToRoll
          }
        ])
      : null;
    onRoll(buildLabel(suffix), formulaToRoll, buildSpellMeta(), parsedBreakdown);
    if (closeAfter) onClose();
  };

  const handleCastNoDice = () => {
    if (!consumeResourcesIfNeeded()) return;
    onRoll(buildLabel(), null, buildSpellMeta());
    onClose();
  };

  const singleUnitName = preview.unitLabel.includes('луч') ? 'луч' : 'дротик';

  if (typeof document === 'undefined' || !spell) return null;

  return createPortal(
    <div
      onMouseDown={onClose}
      className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Сотворение: ${spell.name}`}
        onMouseDown={(e) => e.stopPropagation()}
        className="ud-ornate ud-modal-polish w-full max-w-lg rounded-2xl bg-slate-900 border border-amber-500/40 shadow-2xl p-4 sm:p-5 space-y-4 font-serif text-slate-100 max-h-[92dvh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Flame className="w-4 h-4 text-amber-400 shrink-0" />
              <h3 className="text-base font-bold text-amber-300 leading-tight">
                {spell.name}
              </h3>
              {spell.concentration && (
                <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[10px] font-bold">
                  Концентрация
                </span>
              )}
              {spell.ritual && (
                <span className="px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-500/40 text-sky-300 text-[10px] font-bold">
                  Ритуал
                </span>
              )}
              {spellElement && spellElementStyle && (
                <span
                  className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${spellElementStyle.badge}`}
                >
                  {spellElement}
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-400 mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5">
              <span>
                {isCantrip ? `Заговор (ур. ${charLevel})` : `Базовый круг: ${baseLevel}`}
              </span>
              {spell.school && <span>• {spell.school}</span>}
              {spell.range && <span>• {spell.range}</span>}
              {preview.saveAbility && spellAbilityKey !== 'none' && (
                <span className="text-amber-200/90 inline-flex items-center gap-1">
                  • <Shield className="w-3 h-3" /> Спасбр. {preview.saveAbility}: СЛ {spellSaveDC}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="ud-modal-close p-1.5 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Spell circle selector & casting source mode (only for leveled spells 1–9) */}
        {!isCantrip && (
          <div className="space-y-2.5">
            {/* Source mode switcher */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={slotAlreadySpent}
                onClick={() => handleChangeCastMode('slot')}
                className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-colors ${
                  castMode === 'slot'
                    ? 'bg-purple-500/20 border-purple-400 text-purple-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                За ячейку
              </button>
              <button
                type="button"
                disabled={slotAlreadySpent}
                onClick={() => handleChangeCastMode('free')}
                className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1 transition-colors ${
                  castMode === 'free'
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
                title="Классовая способность, черта, свиток или предмет — без траты ячейки"
              >
                <Zap className="w-3 h-3" />
                <span>Без ячейки</span>
              </button>
              {spell.ritual && (
                <button
                  type="button"
                  disabled={slotAlreadySpent}
                  onClick={() => handleChangeCastMode('ritual')}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1 transition-colors ${
                    castMode === 'ritual'
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <BookOpen className="w-3 h-3" />
                  <span>Ритуал (+10 мин.)</span>
                </button>
              )}
            </div>

            {!isRitualMode && (
              <>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  {isFreeMode ? 'Круг сотворения (без траты ячейки)' : 'Круг ячейки для сотворения'}
                </span>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                  {Array.from({ length: 10 - baseLevel }, (_, idx) => baseLevel + idx).map((lvl) => {
                    const s = currentSlots?.[lvl] || { max: 0, used: 0 };
                    const max = Number(s.max) || 0;
                    const used = Number(s.used) || 0;
                    const free = Math.max(0, max - used);
                    const isSelected = castLevel === lvl;
                    const hasAnyMax = max > 0;
                    const isAvailable = isFreeMode || free > 0;

                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => handleSelectCircle(lvl)}
                        className={`rounded-xl border px-2 py-2 text-center transition-all flex flex-col items-center gap-0.5 ${
                          isSelected
                            ? isFreeMode
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 shadow-sm'
                              : 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-sm'
                            : isAvailable
                            ? 'bg-slate-950 border-slate-700 text-slate-200 hover:border-amber-500/50'
                            : hasAnyMax
                            ? 'bg-slate-950/60 border-slate-800 border-dashed text-slate-500 hover:border-slate-600'
                            : 'bg-slate-950/40 border-slate-800/70 text-slate-500 hover:border-slate-700'
                        }`}
                      >
                        <span className="text-xs font-extrabold tracking-wide">
                          {ROMAN_CIRCLES[lvl] || lvl} кр.
                        </span>
                        {!isFreeMode && (
                          <span
                            className={`text-[10px] font-mono ${
                              isSelected
                                ? free > 0
                                  ? 'text-emerald-300'
                                  : 'text-rose-300/90'
                                : free > 0
                                ? 'text-emerald-400/80'
                                : 'text-slate-600'
                            }`}
                          >
                            {hasAnyMax ? `${free}/${max}` : '0'}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {castMode === 'slot' && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2">
                <span
                  className={
                    slotAlreadySpent
                      ? 'text-emerald-300 font-semibold'
                      : selectedSlotInfo.free > 0
                      ? 'text-slate-200'
                      : 'text-rose-300/90 flex items-center gap-1'
                  }
                >
                  {slotAlreadySpent ? (
                    `Ячейка ${effectiveCastLevel} круга потрачена`
                  ) : selectedSlotInfo.free > 0 ? (
                    `Спишется 1 ячейка ${effectiveCastLevel} круга (останется ${selectedSlotInfo.free - 1}/${selectedSlotInfo.max})`
                  ) : (
                    <>
                      <AlertTriangle className="w-3 h-3 shrink-0" /> Нет свободных ячеек {effectiveCastLevel} кр.
                    </>
                  )}
                </span>

                {canCreateMissingSlot && (
                  <button
                    type="button"
                    onClick={() => onCreateSorcerySlot?.(effectiveCastLevel, sorceryCreateCost)}
                    className="px-2.5 py-1 rounded-lg bg-rose-950/80 hover:bg-rose-800/80 border border-rose-400/60 text-rose-100 font-bold text-[10px] transition-colors shrink-0"
                  >
                    Создать за {sorceryCreateCost} ед.
                  </button>
                )}
              </div>
            )}

            {isFreeMode && (
              <div className="text-[11px] text-emerald-200/90 bg-emerald-950/25 border border-emerald-500/30 rounded-xl px-3 py-2 space-y-1.5">
                <div>
                  Классовая способность, черта или предмет — ячейка заклинаний не тратится.
                </div>
                {onToggleSpellFreeCast && (
                  <label className="flex items-center gap-2 cursor-pointer select-none text-slate-300">
                    <input
                      type="checkbox"
                      checked={Boolean(spell.castFreeByDefault)}
                      onChange={(e) => onToggleSpellFreeCast(spell.id, e.target.checked)}
                      className="accent-emerald-500 rounded"
                    />
                    <span>Открывать всегда без ячейки (способность)</span>
                  </label>
                )}
              </div>
            )}

            {isRitualMode && (
              <div className="text-[11px] text-sky-300/90 bg-sky-950/30 border border-sky-500/30 rounded-xl px-3 py-2">
                Ритуал занимает на 10 минут дольше, но не тратит ячейку заклинаний (только базовый {baseLevel} круг).
              </div>
            )}
          </div>
        )}

        {/* Sorcerer Metamagic selector */}
        {isSorcerer && sorceryPointsMax > 0 && (
          <div className="rounded-xl bg-rose-950/25 border border-rose-500/35 p-3 space-y-2">
            <button
              type="button"
              onClick={() => setMetamagicOpen((v) => !v)}
              className="w-full flex items-center justify-between gap-2 text-left"
            >
              <span className="text-[11px] font-bold uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-rose-400" />
                Метамагия
                {activeMetamagicNames.length > 0 && (
                  <span className="normal-case font-semibold text-rose-200">
                    ({activeMetamagicNames.join(', ')} · {metamagicCostTotal} ед.)
                  </span>
                )}
              </span>
              <span className="text-[11px] font-mono font-bold text-rose-200 shrink-0">
                {sorceryPointsRemaining}/{sorceryPointsMax} ед. {metamagicOpen ? '▲' : '▼'}
              </span>
            </button>

            {metamagicOpen && (
              <div className="space-y-2 pt-1">
                {sorcererLevel < 3 && (
                  <div className="text-[10px] text-rose-200/75">
                    По правилам D&D 5e метамагия открывается на 3-м уровне Чародея.
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {METAMAGIC_OPTIONS.map((opt) => {
                    const cost = getMetamagicCost(opt.id, effectiveCastLevel);
                    const isSelected = selectedMetamagic.includes(opt.id);
                    const invalidReason =
                      opt.id === 'twinned' && isSelfRange
                        ? 'Нельзя для «На себя»'
                        : opt.id === 'quickened' && isAlreadyBonusAction
                        ? 'Уже бонусное действие'
                        : opt.id === 'empowered' && !hasDamageOrEffect
                        ? 'Нет костей урона'
                        : '';
                    const isDisabled =
                      metamagicAlreadySpent ||
                      Boolean(invalidReason) ||
                      (!isSelected && cost > sorceryPointsRemaining);

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => handleToggleMetamagic(opt)}
                        title={invalidReason || opt.desc}
                        className={`rounded-lg border px-2.5 py-1.5 text-left transition-all ${
                          isSelected
                            ? 'bg-rose-600/30 border-rose-400 text-rose-100'
                            : isDisabled
                            ? 'bg-slate-950/50 border-slate-800 text-slate-600 cursor-not-allowed'
                            : 'bg-slate-950/80 border-slate-800 hover:border-rose-500/50 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
                          <span className="truncate">{opt.name}</span>
                          <span className="font-mono text-rose-300 shrink-0">{cost} ед.</span>
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {invalidReason || opt.short}
                        </div>
                      </button>
                    );
                  })}
                </div>
                {metamagicAlreadySpent && (
                  <div className="text-[10px] text-emerald-300 font-semibold">
                    Единицы чародейства уже списаны для этого сотворения.
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Scaling summary & formula editor */}
        {(hasDamageOrEffect || preview.bonusLine || preview.scalingNote) && (
          <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3 space-y-2.5">
            {preview.bonusLine && (
              <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{preview.bonusLine}</span>
              </div>
            )}

            {preview.altFormula && (
              <div className="flex items-center gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    setUseAltDie(false);
                    setCustomFormula(null);
                  }}
                  className={`px-2.5 py-1 rounded-lg border font-semibold transition-colors ${
                    !useAltDie
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-slate-900 border-slate-700 text-slate-400'
                  }`}
                >
                  Целая цель ({preview.formula})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUseAltDie(true);
                    setCustomFormula(null);
                  }}
                  className={`px-2.5 py-1 rounded-lg border font-semibold transition-colors ${
                    useAltDie
                      ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                      : 'bg-slate-900 border-slate-700 text-slate-400'
                  }`}
                >
                  Ранена ({preview.altFormula})
                </button>
              </div>
            )}

            {autoFormula && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-400 shrink-0 flex items-center gap-1">
                  {preview.isHealing ? (
                    <>
                      <Heart className="w-3.5 h-3.5 text-emerald-400" /> Лечение:
                    </>
                  ) : (
                    'Формула:'
                  )}
                </span>
                <input
                  type="text"
                  value={activeFormula}
                  onChange={(e) => setCustomFormula(e.target.value)}
                  className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 focus:border-amber-400 focus:outline-none font-mono font-bold text-amber-200 text-xs"
                  placeholder="Напр. 8d6"
                />
                {customFormula !== null && (
                  <button
                    type="button"
                    onClick={() => setCustomFormula(null)}
                    title="Вернуть расчётную формулу"
                    className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-400 hover:text-amber-300"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {preview.scalingNote && (
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {preview.scalingNote}
              </p>
            )}
          </div>
        )}

        {spell.concentration && (
          <div className="text-[11px] text-amber-200/85 bg-amber-950/30 border border-amber-500/30 rounded-xl px-3 py-2 flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>
              Заклинание требует концентрации: если вы уже концентрируетесь на другом заклинании, оно прервётся.
            </span>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          {hasAttackRoll && (
            <button
              type="button"
              onClick={handleRollAttack}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Crosshair className="w-3.5 h-3.5 text-amber-300" />
              <span>Атака (1d20{formatMod(spellAttackBonus)})</span>
            </button>
          )}

          {hasDamageOrEffect && isMultiProjectile && (
            <>
              <button
                type="button"
                onClick={() =>
                  handleRollEffect(activeUnitFormula, `1 ${singleUnitName}`, false)
                }
                className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 text-amber-200 font-bold text-xs flex items-center gap-1.5 transition-colors"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>
                  1 {singleUnitName} ({activeUnitFormula})
                </span>
              </button>
              {hasAttackRoll && critUnitFormula && (
                <button
                  type="button"
                  onClick={() => handleRollEffect(critUnitFormula, 'Крит луча', false)}
                  className="px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/60 text-rose-200 font-bold text-xs transition-colors"
                  title="Критический удар: удваиваются только кости"
                >
                  Крит ({critUnitFormula})
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  handleRollEffect(
                    activeFormula,
                    `все ${preview.unitCount} ${getPluralRu(preview.unitCount, singleUnitName, singleUnitName === 'луч' ? 'луча' : 'дротика', singleUnitName === 'луч' ? 'лучей' : 'дротиков')}`,
                    true
                  )
                }
                className="px-3.5 py-2 rounded-xl bg-amber-500/25 hover:bg-amber-500/35 border border-amber-400 text-amber-100 font-bold text-xs transition-colors"
              >
                Все {preview.unitCount} ({activeFormula})
              </button>
            </>
          )}

          {hasDamageOrEffect && !isMultiProjectile && (
            <>
              <button
                type="button"
                onClick={() =>
                  handleRollEffect(
                    activeFormula,
                    preview.isHealing ? 'Лечение' : hasAttackRoll ? 'Урон' : '',
                    !hasAttackRoll
                  )
                }
                className={`px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all ${
                  preview.isHealing
                    ? 'bg-emerald-600/80 hover:bg-emerald-500/85 border border-emerald-400/60 text-white'
                    : 'bg-amber-500/25 hover:bg-amber-500/35 border border-amber-400 text-amber-100'
                }`}
              >
                {preview.isHealing ? (
                  <Heart className="w-3.5 h-3.5" />
                ) : (
                  <Flame className="w-3.5 h-3.5 text-amber-300" />
                )}
                <span>
                  {preview.isHealing
                    ? `Исцелить (${activeFormula})`
                    : hasAttackRoll
                    ? `Урон (${activeFormula})`
                    : `Сотворить (${activeFormula})`}
                </span>
              </button>
              {hasAttackRoll && critFormula && critFormula !== activeFormula && (
                <button
                  type="button"
                  onClick={() => handleRollEffect(critFormula, 'Крит', false)}
                  className="px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/60 text-rose-200 font-bold text-xs transition-colors"
                  title="Критический удар: удваиваются только кости"
                >
                  Крит ({critFormula})
                </button>
              )}
            </>
          )}

          {!hasAttackRoll && !hasDamageOrEffect && (
            <button
              type="button"
              onClick={handleCastNoDice}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Flame className="w-3.5 h-3.5 text-amber-300" />
              <span>Сотворить</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-semibold text-xs transition-colors"
          >
            {slotAlreadySpent || metamagicAlreadySpent ? 'Готово' : 'Отмена'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

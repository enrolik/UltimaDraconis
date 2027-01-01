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
  normalizeDiceFormula,
  rollSingleDie,
  rollSegmentedDamage,
  getBreakdownSegmentStyle
} from '../utils/dndHelpers.js';
import { ROMAN_CIRCLES } from '../constants/grimoireSpells.js';
import { useI18n } from '../i18n/useI18n.js';

function rollIndividualDiceFormula(formulaStr) {
  const clean = normalizeDiceFormula(formulaStr);
  if (!clean) return null;
  const normalized = clean.startsWith('+') || clean.startsWith('-') ? clean : `+${clean}`;
  const tokens = normalized.match(/[+-](?:(?:\d+)?d\d+|\d+)/g);
  if (!tokens || tokens.join('') !== normalized) return null;

  const dice = [];
  let modifier = 0;
  let seq = 0;

  for (const token of tokens) {
    const sign = token[0] === '-' ? -1 : 1;
    const body = token.slice(1);
    const dIdx = body.indexOf('d');
    if (dIdx !== -1) {
      const rawCountStr = body.slice(0, dIdx);
      const rawCount = rawCountStr === '' ? 1 : parseInt(rawCountStr, 10);
      const rawSides = parseInt(body.slice(dIdx + 1), 10);
      if (!Number.isFinite(rawCount) || rawCount < 1 || !Number.isFinite(rawSides) || rawSides < 2) {
        return null;
      }
      const count = Math.min(50, rawCount);
      const sides = Math.min(1000, rawSides);
      for (let i = 0; i < count; i++) {
        const val = rollSingleDie(sides);
        dice.push({
          id: `ed_${seq++}`,
          sides,
          sign,
          value: val,
          originalValue: val,
          rerolled: false
        });
      }
    } else {
      modifier += sign * parseInt(body, 10);
    }
  }

  if (dice.length === 0) return null;
  return { formula: clean, displayFormula: formulaStr, dice, modifier };
}

export default function CastSpellModal({
  spell,
  onClose,
  currentSlots,
  charLevel = 1,
  spellAbilityKey = 'none',
  spellAbilityMod = 0,
  spellAttackBonus = 0,
  spellSaveDC = 10,
  charismaMod = null,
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
  const { t } = useI18n();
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
  // Empowered Spell interactive reroll state
  const [empoweredState, setEmpoweredState] = useState(null);

  const actualChaMod =
    typeof charismaMod === 'number' && Number.isFinite(charismaMod)
      ? charismaMod
      : Number(spellAbilityMod) || 0;
  const maxEmpoweredRerolls = Math.max(1, actualChaMod);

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

  const commitEffectRoll = (formulaToRoll, suffix = '', closeAfter = false, override = null) => {
    if (!consumeResourcesIfNeeded()) return false;
    let parsedBreakdown = null;
    if (override) {
      const rollsSigned = override.dice.map((d) => d.sign * d.value);
      const total = rollsSigned.reduce((acc, v) => acc + v, 0) + override.modifier;
      const segLabel = spellElement || (preview.isHealing ? 'Лечение' : 'Урон');
      parsedBreakdown = rollSegmentedDamage(
        [
          {
            label: segLabel,
            category: preview.isHealing || segLabel === 'Лечение' ? 'heal' : 'element',
            formula: formulaToRoll,
            displayFormula: formulaToRoll,
            rollsOverride: rollsSigned,
            modifierOverride: override.modifier,
            totalOverride: total
          }
        ],
        {
          sides: override.dice.every((d) => d.sides === override.dice[0]?.sides)
            ? override.dice[0]?.sides || 0
            : 0
        }
      );
    } else if (spellElement) {
      parsedBreakdown = rollSegmentedDamage([
        {
          label: spellElement,
          category: spellElement === 'Лечение' ? 'heal' : 'element',
          formula: formulaToRoll,
          displayFormula: formulaToRoll
        }
      ]);
    }
    onRoll(buildLabel(suffix), formulaToRoll, buildSpellMeta(), parsedBreakdown);
    if (closeAfter) onClose();
    return true;
  };

  const handleRollEffect = (formulaToRoll, suffix = '', closeAfter = false) => {
    if (!formulaToRoll) return;
    if (selectedMetamagic.includes('empowered')) {
      const rolled = rollIndividualDiceFormula(formulaToRoll);
      if (rolled && rolled.dice.length > 0) {
        setEmpoweredState({
          ...rolled,
          suffix,
          closeAfter,
          selectedIds: []
        });
        return;
      }
    }
    commitEffectRoll(formulaToRoll, suffix, closeAfter);
  };

  const handleToggleEmpoweredDie = (dieId) => {
    setEmpoweredState((prev) => {
      if (!prev) return prev;
      const target = prev.dice.find((d) => d.id === dieId);
      if (!target || target.rerolled) return prev;
      if (prev.selectedIds.includes(dieId)) {
        return { ...prev, selectedIds: prev.selectedIds.filter((id) => id !== dieId) };
      }
      const alreadyRerolled = prev.dice.filter((d) => d.rerolled).length;
      const remaining = Math.max(0, maxEmpoweredRerolls - alreadyRerolled);
      if (prev.selectedIds.length >= remaining) {
        showToast?.(
          remaining === 0
            ? `Лимит перебросов исчерпан (${maxEmpoweredRerolls} из ${maxEmpoweredRerolls}, мод. ХАР ${formatMod(actualChaMod)}).`
            : `Можно выбрать не более ${maxEmpoweredRerolls} ${getPluralRu(maxEmpoweredRerolls, 'кости', 'костей', 'костей')} (мод. ХАР ${formatMod(actualChaMod)}).`
        );
        return prev;
      }
      return { ...prev, selectedIds: [...prev.selectedIds, dieId] };
    });
  };

  const handleRerollEmpowered = () => {
    setEmpoweredState((prev) => {
      if (!prev || prev.selectedIds.length === 0) return prev;
      const alreadyRerolled = prev.dice.filter((d) => d.rerolled).length;
      const remaining = Math.max(0, maxEmpoweredRerolls - alreadyRerolled);
      if (remaining <= 0) return prev;
      const selSet = new Set(prev.selectedIds.slice(0, remaining));
      const nextDice = prev.dice.map((d) => {
        if (!selSet.has(d.id) || d.rerolled) return d;
        return {
          ...d,
          value: rollSingleDie(d.sides),
          rerolled: true
        };
      });
      return {
        ...prev,
        dice: nextDice,
        selectedIds: []
      };
    });
  };

  const handleConfirmEmpowered = () => {
    if (!empoweredState) return;
    const rerolledParts = empoweredState.dice
      .filter((d) => d.rerolled)
      .map((d) => `${d.originalValue}→${d.value}`);
    const rerollSuffix = rerolledParts.length > 0 ? `переброс: ${rerolledParts.join(', ')}` : '';
    const fullSuffix = [empoweredState.suffix, rerollSuffix].filter(Boolean).join(' · ');
    const ok = commitEffectRoll(
      empoweredState.displayFormula,
      fullSuffix,
      empoweredState.closeAfter,
      empoweredState
    );
    if (ok) {
      setEmpoweredState(null);
    }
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
        aria-label={`${t('cast.ariaPrefix')} ${spell.name}`}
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
                  {t('cast.concentration')}
                </span>
              )}
              {spell.ritual && (
                <span className="px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-500/40 text-sky-300 text-[10px] font-bold">
                  {t('cast.ritual')}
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
                {isCantrip
                  ? t('cast.cantripLvl').replace('{lvl}', String(charLevel))
                  : t('cast.baseCircle').replace('{lvl}', String(baseLevel))}
              </span>
              {spell.school && <span>• {spell.school}</span>}
              {spell.range && <span>• {spell.range}</span>}
              {preview.saveAbility && spellAbilityKey !== 'none' && (
                <span className="text-amber-200/90 inline-flex items-center gap-1">
                  • <Shield className="w-3 h-3" />{' '}
                  {t('cast.saveDc')
                    .replace('{ability}', preview.saveAbility)
                    .replace('{dc}', String(spellSaveDC))}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close', 'Закрыть')}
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
                {t('cast.modeSlot')}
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
                title={t('cast.modeFreeTitle')}
              >
                <Zap className="w-3 h-3" />
                <span>{t('cast.modeFree')}</span>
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
                  <span>{t('cast.modeRitual')}</span>
                </button>
              )}
            </div>

            {!isRitualMode && (
              <>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  {isFreeMode ? t('cast.circleFreeLabel') : t('cast.circleSlotLabel')}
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
                          {ROMAN_CIRCLES[lvl] || lvl} {t('cast.circleShort')}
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
                    t('cast.slotSpent').replace('{lvl}', String(effectiveCastLevel))
                  ) : selectedSlotInfo.free > 0 ? (
                    t('cast.slotWillSpend')
                      .replace('{lvl}', String(effectiveCastLevel))
                      .replace('{left}', String(selectedSlotInfo.free - 1))
                      .replace('{max}', String(selectedSlotInfo.max))
                  ) : (
                    <>
                      <AlertTriangle className="w-3 h-3 shrink-0" />{' '}
                      {t('cast.noSlots').replace('{lvl}', String(effectiveCastLevel))}
                    </>
                  )}
                </span>

                {canCreateMissingSlot && (
                  <button
                    type="button"
                    onClick={() => onCreateSorcerySlot?.(effectiveCastLevel, sorceryCreateCost)}
                    className="px-2.5 py-1 rounded-lg bg-rose-950/80 hover:bg-rose-800/80 border border-rose-400/60 text-rose-100 font-bold text-[10px] transition-colors shrink-0"
                  >
                    {t('cast.createSlot').replace('{cost}', String(sorceryCreateCost))}
                  </button>
                )}
              </div>
            )}

            {isFreeMode && (
              <div className="text-[11px] text-emerald-200/90 bg-emerald-950/25 border border-emerald-500/30 rounded-xl px-3 py-2 space-y-1.5">
                <div>{t('cast.freeNote')}</div>
                {onToggleSpellFreeCast && (
                  <label className="flex items-center gap-2 cursor-pointer select-none text-slate-300">
                    <input
                      type="checkbox"
                      checked={Boolean(spell.castFreeByDefault)}
                      onChange={(e) => onToggleSpellFreeCast(spell.id, e.target.checked)}
                      className="accent-emerald-500 rounded"
                    />
                    <span>{t('cast.freeDefaultToggle')}</span>
                  </label>
                )}
              </div>
            )}

            {isRitualMode && (
              <div className="text-[11px] text-sky-300/90 bg-sky-950/30 border border-sky-500/30 rounded-xl px-3 py-2">
                {t('cast.ritualNote').replace('{lvl}', String(baseLevel))}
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
                {t('cast.metamagic')}
                {activeMetamagicNames.length > 0 && (
                  <span className="normal-case font-semibold text-rose-200">
                    ({activeMetamagicNames.join(', ')} · {metamagicCostTotal} {t('cast.ptsShort')})
                  </span>
                )}
              </span>
              <span className="text-[11px] font-mono font-bold text-rose-200 shrink-0">
                {sorceryPointsRemaining}/{sorceryPointsMax} {t('cast.ptsShort')} {metamagicOpen ? '▲' : '▼'}
              </span>
            </button>

            {metamagicOpen && (
              <div className="space-y-2 pt-1">
                {sorcererLevel < 3 && (
                  <div className="text-[10px] text-rose-200/75">{t('cast.metamagicLvlNote')}</div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {METAMAGIC_OPTIONS.map((opt) => {
                    const cost = getMetamagicCost(opt.id, effectiveCastLevel);
                    const isSelected = selectedMetamagic.includes(opt.id);
                    const invalidReason =
                      opt.id === 'twinned' && isSelfRange
                        ? t('cast.invalidSelf')
                        : opt.id === 'quickened' && isAlreadyBonusAction
                        ? t('cast.invalidBonus')
                        : opt.id === 'empowered' && !hasDamageOrEffect
                        ? t('cast.invalidNoDice')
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
                          <span className="font-mono text-rose-300 shrink-0">
                            {cost} {t('cast.ptsShort')}
                          </span>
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
                    {t('cast.spSpent')}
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
                  {t('cast.fullTarget')} ({preview.formula})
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
                  {t('cast.injuredTarget')} ({preview.altFormula})
                </button>
              </div>
            )}

            {autoFormula && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-400 shrink-0 flex items-center gap-1">
                  {preview.isHealing ? (
                    <>
                      <Heart className="w-3.5 h-3.5 text-emerald-400" /> {t('cast.healing')}
                    </>
                  ) : (
                    t('cast.formula')
                  )}
                </span>
                <input
                  type="text"
                  value={activeFormula}
                  onChange={(e) => setCustomFormula(e.target.value)}
                  className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 focus:border-amber-400 focus:outline-none font-mono font-bold text-amber-200 text-xs"
                  placeholder={t('cast.formulaPlaceholder')}
                />
                {customFormula !== null && (
                  <button
                    type="button"
                    onClick={() => setCustomFormula(null)}
                    title={t('cast.resetFormulaTitle')}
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
            <span>{t('cast.concWarning')}</span>
          </div>
        )}

        {/* Interactive Empowered Spell reroll panel */}
        {empoweredState ? (() => {
          const rerolledCount = empoweredState.dice.filter((d) => d.rerolled).length;
          const remainingRerolls = Math.max(0, maxEmpoweredRerolls - rerolledCount);
          const currentTotal =
            empoweredState.dice.reduce((s, d) => s + d.sign * d.value, 0) +
            empoweredState.modifier;

          return (
          <div className="rounded-2xl border border-rose-400/50 bg-gradient-to-br from-rose-950/35 via-slate-950/90 to-[#0e0a12] p-4 space-y-3.5 shadow-[0_12px_36px_rgba(0,0,0,0.45)]">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-rose-200 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{t('cast.empoweredTitle')}</span>
                </div>
                <p className="text-[11px] text-slate-300/85 mt-0.5 leading-snug">
                  {remainingRerolls === 0
                    ? t('cast.empoweredDone')
                        .replace('{used}', String(rerolledCount))
                        .replace('{max}', String(maxEmpoweredRerolls))
                    : t('cast.empoweredHint')
                        .replace('{rem}', String(remainingRerolls))
                        .replace('{max}', String(maxEmpoweredRerolls))
                        .replace('{mod}', formatMod(actualChaMod))}
                </p>
              </div>
              <div className="text-right shrink-0">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  {remainingRerolls === 0 ? t('cast.finalTotal') : t('cast.currentTotal')}
                </div>
                <div className="text-xl font-mono font-extrabold text-amber-300 leading-none mt-0.5">
                  {currentTotal}
                </div>
              </div>
            </div>

            {/* Die grid */}
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {empoweredState.dice.map((die) => {
                const isSelected = empoweredState.selectedIds.includes(die.id);
                const isLow = !die.rerolled && die.value <= Math.max(1, Math.floor(die.sides / 3));
                const improved = die.rerolled && die.value > die.originalValue;
                const worsened = die.rerolled && die.value < die.originalValue;
                const isDisabledDie = die.rerolled || (!isSelected && remainingRerolls <= 0);
                return (
                  <button
                    key={die.id}
                    type="button"
                    disabled={isDisabledDie}
                    onClick={() => handleToggleEmpoweredDie(die.id)}
                    className={`relative rounded-xl border px-2 py-2.5 flex flex-col items-center justify-center transition-all ${
                      die.rerolled
                        ? improved
                          ? 'bg-emerald-950/45 border-emerald-400/70 text-emerald-200 cursor-default'
                          : worsened
                          ? 'bg-rose-950/45 border-rose-400/55 text-rose-200 cursor-default'
                          : 'bg-amber-950/35 border-amber-400/55 text-amber-200 cursor-default'
                        : isSelected
                        ? 'bg-rose-500/25 border-rose-400 ring-1 ring-rose-300/70 text-rose-100 scale-[1.03] cursor-pointer shadow-[0_0_16px_rgba(244,63,94,0.22)]'
                        : remainingRerolls <= 0
                        ? 'bg-slate-900/55 border-slate-800 text-slate-500 cursor-not-allowed'
                        : isLow
                        ? 'bg-slate-900/90 border-rose-500/45 hover:border-rose-400 text-rose-200 cursor-pointer'
                        : 'bg-slate-900/85 border-slate-700 hover:border-amber-400/60 text-slate-100 cursor-pointer'
                    }`}
                  >
                    <span className="text-[9.5px] font-mono uppercase tracking-wider text-slate-400 leading-none">
                      {die.sign < 0 ? '−' : ''}к{die.sides}
                    </span>
                    <span className="text-lg font-mono font-extrabold leading-tight mt-0.5 tabular-nums">
                      {die.value}
                    </span>
                    {die.rerolled && (
                      <span className="text-[9.5px] font-mono text-slate-300/85 leading-none mt-0.5">
                        {die.originalValue}→{die.value}
                      </span>
                    )}
                    {!die.rerolled && isSelected && (
                      <span className="text-[9px] font-bold text-rose-200 leading-none mt-0.5">
                        {t('cast.rerollTag')}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {empoweredState.modifier !== 0 && (
              <div className="text-[11px] text-slate-400 text-right font-mono">
                {t('cast.modifier')} {formatMod(empoweredState.modifier)}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-rose-500/20">
              <div className="text-[11px] text-slate-300 flex items-center gap-2 flex-wrap">
                {rerolledCount > 0 && (
                  <span className="text-emerald-300 font-semibold">
                    {t('cast.rerolled')} {rerolledCount}/{maxEmpoweredRerolls}
                  </span>
                )}
                {remainingRerolls > 0 && (
                  <span>
                    {t('cast.selected')}{' '}
                    <span className="font-mono font-bold text-rose-200">
                      {empoweredState.selectedIds.length} / {remainingRerolls}
                    </span>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 ml-auto">
                {remainingRerolls > 0 && (
                  <button
                    type="button"
                    disabled={empoweredState.selectedIds.length === 0}
                    onClick={handleRerollEmpowered}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all ${
                      empoweredState.selectedIds.length > 0
                        ? 'bg-rose-600/35 hover:bg-rose-500/45 border-rose-400 text-rose-100 cursor-pointer'
                        : 'bg-slate-900/60 border-slate-700 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>
                      {t('cast.rerollBtn')} ({empoweredState.selectedIds.length})
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleConfirmEmpowered}
                  className="px-4 py-2 rounded-xl bg-amber-500/25 hover:bg-amber-500/38 border border-amber-400 text-amber-100 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Flame className="w-3.5 h-3.5 text-amber-300" />
                  <span>
                    {t('cast.commitLog')} ({currentTotal})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setEmpoweredState(null)}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
                >
                  {t('cast.back')}
                </button>
              </div>
            </div>
          </div>
          );
        })() : (
        /* Action buttons */
        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          {hasAttackRoll && (
            <button
              type="button"
              onClick={handleRollAttack}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Crosshair className="w-3.5 h-3.5 text-amber-300" />
              <span>
                {t('cast.attack')} (1d20{formatMod(spellAttackBonus)})
              </span>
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
                  title={t('cast.critTitle')}
                >
                  {t('cast.crit')} ({critUnitFormula})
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
                {t('cast.allUnits')} {preview.unitCount} ({activeFormula})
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
                    ? `${t('cast.healBtn')} (${activeFormula})`
                    : hasAttackRoll
                    ? `${t('cast.damageBtn')} (${activeFormula})`
                    : `${t('cast.castBtn')} (${activeFormula})`}
                </span>
              </button>
              {hasAttackRoll && critFormula && critFormula !== activeFormula && (
                <button
                  type="button"
                  onClick={() => handleRollEffect(critFormula, 'Крит', false)}
                  className="px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/60 text-rose-200 font-bold text-xs transition-colors"
                  title={t('cast.critTitle')}
                >
                  {t('cast.crit')} ({critFormula})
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
              <span>{t('cast.castBtn')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-semibold text-xs transition-colors"
          >
            {slotAlreadySpent || metamagicAlreadySpent
              ? t('common.done', 'Готово')
              : t('common.cancel', 'Отмена')}
          </button>
        </div>
        )}
      </div>
    </div>,
    document.body
  );
}

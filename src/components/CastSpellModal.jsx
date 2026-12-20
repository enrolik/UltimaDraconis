import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X, Flame, Sparkles, Crosshair, RotateCcw, AlertTriangle, BookOpen, Shield, Heart
} from 'lucide-react';
import {
  getSpellCastPreview,
  doubleDiceFormula,
  getPluralRu
} from '../utils/spellCasting.js';
import { formatMod } from '../utils/dndHelpers.js';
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
  onSpendSlot,
  onRoll,
  showToast
}) {
  const baseLevel = Math.max(0, Math.min(9, Number(spell?.level) || 0));
  const isCantrip = baseLevel === 0;

  const defaultCastLevel = useMemo(() => {
    if (isCantrip) return 0;
    for (let lvl = baseLevel; lvl <= 9; lvl++) {
      const s = currentSlots?.[lvl] || { max: 0, used: 0 };
      const free = Math.max(0, (Number(s.max) || 0) - (Number(s.used) || 0));
      if (free > 0) return lvl;
    }
    return baseLevel;
  }, [baseLevel, isCantrip, currentSlots]);

  const [castLevel, setCastLevel] = useState(defaultCastLevel);
  const [asRitual, setAsRitual] = useState(false);
  const [spendSlot, setSpendSlot] = useState(() => {
    if (isCantrip) return false;
    const s = currentSlots?.[defaultCastLevel] || { max: 0, used: 0 };
    return (Number(s.max) || 0) > (Number(s.used) || 0);
  });
  const [slotAlreadySpent, setSlotAlreadySpent] = useState(false);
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

  const effectiveCastLevel = isCantrip ? 0 : asRitual ? baseLevel : castLevel;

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

  const selectedSlotInfo = useMemo(() => {
    if (isCantrip || asRitual) return { max: 0, used: 0, free: 0 };
    const s = currentSlots?.[effectiveCastLevel] || { max: 0, used: 0 };
    const max = Number(s.max) || 0;
    const used = Number(s.used) || 0;
    return { max, used, free: Math.max(0, max - used) };
  }, [currentSlots, effectiveCastLevel, isCantrip, asRitual]);

  const autoFormula = useAltDie && preview.altFormula ? preview.altFormula : preview.formula;
  const activeFormula = (customFormula !== null ? customFormula : autoFormula).trim();
  const activeUnitFormula = preview.unitFormula || '';
  const critFormula = activeFormula ? doubleDiceFormula(activeFormula) : '';
  const critUnitFormula = activeUnitFormula ? doubleDiceFormula(activeUnitFormula) : '';

  const isMultiProjectile = preview.unitCount > 1 && Boolean(activeUnitFormula);
  const hasAttackRoll = Boolean(spell?.isAttack) && spellAbilityKey !== 'none';
  const hasDamageOrEffect = Boolean(activeFormula);

  const handleSelectCircle = (lvl) => {
    setAsRitual(false);
    setCastLevel(lvl);
    setCustomFormula(null);
    if (!slotAlreadySpent) {
      const s = currentSlots?.[lvl] || { max: 0, used: 0 };
      const free = Math.max(0, (Number(s.max) || 0) - (Number(s.used) || 0));
      setSpendSlot(free > 0);
    }
  };

  const handleToggleRitual = () => {
    const next = !asRitual;
    setAsRitual(next);
    setCustomFormula(null);
    if (next) {
      setCastLevel(baseLevel);
      setSpendSlot(false);
    } else if (!slotAlreadySpent) {
      const s = currentSlots?.[castLevel] || { max: 0, used: 0 };
      setSpendSlot(Math.max(0, (Number(s.max) || 0) - (Number(s.used) || 0)) > 0);
    }
  };

  const consumeSlotIfNeeded = () => {
    if (isCantrip || asRitual || !spendSlot || slotAlreadySpent) return true;
    if (selectedSlotInfo.free <= 0) {
      showToast?.(`Нет свободных ячеек ${effectiveCastLevel} круга!`);
      return false;
    }
    onSpendSlot?.(effectiveCastLevel);
    setSlotAlreadySpent(true);
    setSpendSlot(false);
    return true;
  };

  const buildLabel = (suffix = '') => {
    const circleTag = isCantrip
      ? ''
      : asRitual
      ? ' (Ритуал)'
      : effectiveCastLevel > baseLevel
      ? ` (${effectiveCastLevel} круг)`
      : ` (${baseLevel} кр.)`;
    const part = suffix ? ` — ${suffix}` : '';
    return `Заклинание: ${spell.name}${circleTag}${part}`;
  };

  const buildSpellMeta = () => ({
    ...spell,
    level: effectiveCastLevel,
    castLevel: effectiveCastLevel
  });

  const handleRollAttack = () => {
    if (!consumeSlotIfNeeded()) return;
    const attackSuffix = isMultiProjectile ? 'Атака (луч)' : 'Атака';
    onRoll(buildLabel(attackSuffix), `1d20${formatMod(spellAttackBonus)}`, buildSpellMeta());
    if (!hasDamageOrEffect) onClose();
  };

  const handleRollEffect = (formulaToRoll, suffix = '', closeAfter = false) => {
    if (!formulaToRoll) return;
    if (!consumeSlotIfNeeded()) return;
    onRoll(buildLabel(suffix), formulaToRoll, buildSpellMeta());
    if (closeAfter) onClose();
  };

  const handleCastNoDice = () => {
    if (!consumeSlotIfNeeded()) return;
    onRoll(buildLabel(), null, buildSpellMeta());
    onClose();
  };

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
        className="ud-ornate w-full max-w-lg rounded-2xl bg-slate-900 border border-amber-500/40 shadow-2xl p-5 space-y-4 font-serif text-slate-100 max-h-[92vh] overflow-y-auto"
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
            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-200 hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Spell circle selector (only for leveled spells 1–9) */}
        {!isCantrip && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Круг ячейки для сотворения
              </span>
              {spell.ritual && (
                <button
                  type="button"
                  onClick={handleToggleRitual}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 transition-colors ${
                    asRitual
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                      : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-sky-500/50'
                  }`}
                >
                  <BookOpen className="w-3 h-3" />
                  <span>Как ритуал (+10 мин.)</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
              {Array.from({ length: 10 - baseLevel }, (_, idx) => baseLevel + idx).map((lvl) => {
                const s = currentSlots?.[lvl] || { max: 0, used: 0 };
                const max = Number(s.max) || 0;
                const used = Number(s.used) || 0;
                const free = Math.max(0, max - used);
                const isSelected = !asRitual && castLevel === lvl;
                const hasAnyMax = max > 0;
                const isAvailable = free > 0;

                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => handleSelectCircle(lvl)}
                    className={`rounded-xl border px-2 py-2 text-center transition-all flex flex-col items-center gap-0.5 ${
                      isSelected
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-sm'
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
                    <span
                      className={`text-[10px] font-mono ${
                        isSelected
                          ? isAvailable
                            ? 'text-emerald-300'
                            : 'text-rose-300/90'
                          : isAvailable
                          ? 'text-emerald-400/80'
                          : 'text-slate-600'
                      }`}
                    >
                      {hasAnyMax ? `${free}/${max}` : '0'}
                    </span>
                  </button>
                );
              })}
            </div>

            {!asRitual && (
              <div className="flex items-center justify-between gap-2 text-[11px] bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={spendSlot && !slotAlreadySpent}
                    disabled={slotAlreadySpent || selectedSlotInfo.free <= 0}
                    onChange={(e) => setSpendSlot(e.target.checked)}
                    className="accent-amber-500 rounded"
                  />
                  <span
                    className={
                      slotAlreadySpent
                        ? 'text-emerald-300 font-semibold'
                        : selectedSlotInfo.free > 0
                        ? 'text-slate-200'
                        : 'text-slate-500'
                    }
                  >
                    {slotAlreadySpent
                      ? `Ячейка ${effectiveCastLevel} круга уже потрачена`
                      : `Потратить 1 ячейку ${effectiveCastLevel} круга`}
                  </span>
                </label>

                {!slotAlreadySpent && selectedSlotInfo.free <= 0 && (
                  <span className="text-rose-300/90 flex items-center gap-1 shrink-0">
                    <AlertTriangle className="w-3 h-3" /> Нет свободных
                  </span>
                )}
              </div>
            )}

            {asRitual && (
              <div className="text-[11px] text-sky-300/90 bg-sky-950/30 border border-sky-500/30 rounded-xl px-3 py-2">
                Ритуал занимает на 10 минут дольше, но не тратит ячейку заклинаний (только базовый {baseLevel} круг).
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
                  handleRollEffect(
                    activeUnitFormula,
                    `1 ${getPluralRu(1, preview.unitLabel.includes('луч') ? 'луч' : 'дротик', 'луча', 'лучей')}`,
                    false
                  )
                }
                className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 text-amber-200 font-bold text-xs flex items-center gap-1.5 transition-colors"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>1 {preview.unitLabel.includes('луч') ? 'луч' : 'дротик'} ({activeUnitFormula})</span>
              </button>
              {hasAttackRoll && critUnitFormula && (
                <button
                  type="button"
                  onClick={() =>
                    handleRollEffect(critUnitFormula, 'Крит луча', false)
                  }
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
                    `все ${preview.unitCount} ${preview.unitLabel}`,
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
            {slotAlreadySpent ? 'Готово' : 'Отмена'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check, Edit3, Eye, EyeOff, Flame, Plus, Sword, Trash2, X
} from 'lucide-react';
import {
  ABILITIES,
  ELEMENTAL_DAMAGE_TYPES,
  PHYSICAL_DAMAGE_TYPES
} from '../constants/dnd.js';
import { createUniqueId, formatMod, getModifier } from '../utils/dndHelpers.js';
import DiceFormulaText from './DiceFormulaText.jsx';

const INITIAL_WEAPON_FORM = {
  id: null,
  name: '',
  ability: 'str',
  proficient: true,
  extraBonus: 0,
  damageDice: '1d8',
  addAbilityToDamage: true,
  damageType: 'Рубящий',
  elementalType: 'none',
  elementalDamage: '1d6',
  notes: '',
  showNotes: true
};

function normalizeDicePart(raw, fallback = '1d6') {
  const cleaned = String(raw || '').replace(/\s+/g, '').replace(/[кК]/g, 'd');
  return cleaned || fallback;
}

function buildMainDamageFormula(form, abilityMod) {
  const baseDice = normalizeDicePart(form.damageDice, '1d6');
  const modTotal =
    (form.addAbilityToDamage && form.ability !== 'none' ? abilityMod : 0) +
    (Number(form.extraBonus) || 0);
  if (modTotal === 0) return baseDice;
  return `${baseDice}${formatMod(modTotal)}`;
}

function resolveAttackDisplay(atk, stats, profBonus) {
  const hasStructuredHit = atk.ability !== undefined || atk.proficient !== undefined;
  let hitBonus = atk.bonus || '+0';
  if (hasStructuredHit) {
    const abKey = atk.ability || 'str';
    const abMod = abKey !== 'none' ? getModifier(stats?.[abKey]) : 0;
    const profAdd = atk.proficient ? profBonus : 0;
    const extraAdd = Number(atk.extraBonus) || 0;
    hitBonus = formatMod(abMod + profAdd + extraAdd);
  }

  let mainDamage = atk.damage || '1d6';
  if (atk.damageDice) {
    const abKey = atk.ability || 'str';
    const abMod = abKey !== 'none' ? getModifier(stats?.[abKey]) : 0;
    mainDamage = buildMainDamageFormula(
      {
        damageDice: atk.damageDice,
        addAbilityToDamage: atk.addAbilityToDamage ?? true,
        ability: abKey,
        extraBonus: atk.extraBonus ?? 0
      },
      abMod
    );
  }

  const hasElemental =
    atk.elementalType &&
    atk.elementalType !== 'none' &&
    String(atk.elementalDamage || '').trim() !== '';
  const elementalDice = hasElemental ? normalizeDicePart(atk.elementalDamage, '1d6') : '';
  const fullRollDamage = hasElemental ? `${mainDamage}+${elementalDice}` : mainDamage;
  const fullDisplayDamage = hasElemental ? `${mainDamage} + ${elementalDice}` : mainDamage;

  return {
    hitBonus,
    mainDamage,
    hasElemental,
    elementalDice,
    fullRollDamage,
    fullDisplayDamage
  };
}

function mapAttackToForm(atk, stats, profBonus) {
  if (atk.ability !== undefined || atk.damageDice !== undefined) {
    return {
      id: atk.id,
      name: atk.name || '',
      ability: atk.ability || 'str',
      proficient: atk.proficient ?? true,
      extraBonus: Number(atk.extraBonus) || 0,
      damageDice: atk.damageDice || '1d8',
      addAbilityToDamage: atk.addAbilityToDamage ?? true,
      damageType: atk.damageType || atk.type || 'Рубящий',
      elementalType: atk.elementalType || 'none',
      elementalDamage: atk.elementalDamage || '1d6',
      notes: atk.notes || '',
      showNotes: atk.showNotes ?? true
    };
  }

  // Обратная совместимость для атак старого формата (только bonus/damage/type)
  const strMod = getModifier(stats?.str);
  const dexMod = getModifier(stats?.dex);
  const parsedBonus = parseInt(String(atk.bonus || '0').replace(/\s+/g, ''), 10) || 0;
  let guessedAbility = 'str';
  let guessedProf = true;
  let guessedExtra = 0;

  if (parsedBonus === dexMod + profBonus) {
    guessedAbility = 'dex';
    guessedProf = true;
  } else if (parsedBonus === strMod + profBonus) {
    guessedAbility = 'str';
    guessedProf = true;
  } else if (parsedBonus === dexMod) {
    guessedAbility = 'dex';
    guessedProf = false;
  } else if (parsedBonus === strMod) {
    guessedAbility = 'str';
    guessedProf = false;
  } else {
    guessedExtra = parsedBonus - (strMod + profBonus);
  }

  const dmgClean = String(atk.damage || '1d6').replace(/\s+/g, '').toLowerCase();
  const diceMatch = dmgClean.match(/^(\d*d\d+)/);
  const guessedDice = diceMatch ? diceMatch[1] : dmgClean || '1d6';

  return {
    id: atk.id,
    name: atk.name || '',
    ability: guessedAbility,
    proficient: guessedProf,
    extraBonus: guessedExtra,
    damageDice: guessedDice,
    addAbilityToDamage: dmgClean.includes('+') || dmgClean.includes('-'),
    damageType: atk.type || 'Рубящий',
    elementalType: 'none',
    elementalDamage: '1d6',
    notes: atk.notes || '',
    showNotes: atk.showNotes ?? true
  };
}

export default function AttacksCombatPanel({
  attacks,
  stats,
  profBonus,
  onUpdateAttacks,
  onRoll,
  showToast
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [weaponForm, setWeaponForm] = useState(INITIAL_WEAPON_FORM);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  const openCreateModal = () => {
    setWeaponForm({ ...INITIAL_WEAPON_FORM });
    setModalOpen(true);
  };

  const openEditModal = (atk) => {
    setWeaponForm(mapAttackToForm(atk, stats, profBonus));
    setModalOpen(true);
  };

  const selectedAbilityMod =
    weaponForm.ability !== 'none' ? getModifier(stats?.[weaponForm.ability]) : 0;
  const computedHitNum =
    selectedAbilityMod +
    (weaponForm.proficient ? profBonus : 0) +
    (Number(weaponForm.extraBonus) || 0);
  const computedHitStr = formatMod(computedHitNum);
  const computedMainDmg = buildMainDamageFormula(weaponForm, selectedAbilityMod);

  const handleSaveWeapon = (e) => {
    e.preventDefault();
    const trimmedName = weaponForm.name.trim();
    if (!trimmedName) return;

    const cleanDice = normalizeDicePart(weaponForm.damageDice, '1d6');
    const hasElemental = weaponForm.elementalType !== 'none';
    const cleanElemDice = hasElemental
      ? normalizeDicePart(weaponForm.elementalDamage, '1d6')
      : '';

    const payload = {
      id: weaponForm.id || createUniqueId('atk'),
      name: trimmedName,
      ability: weaponForm.ability,
      proficient: Boolean(weaponForm.proficient),
      extraBonus: Number(weaponForm.extraBonus) || 0,
      bonus: computedHitStr,
      damageDice: cleanDice,
      addAbilityToDamage: Boolean(weaponForm.addAbilityToDamage),
      damage: computedMainDmg,
      damageType: weaponForm.damageType || 'Рубящий',
      type: weaponForm.damageType || 'Рубящий',
      elementalType: hasElemental ? weaponForm.elementalType : 'none',
      elementalDamage: cleanElemDice,
      notes: weaponForm.notes.trim(),
      showNotes: Boolean(weaponForm.showNotes)
    };

    if (weaponForm.id) {
      onUpdateAttacks((attacks || []).map((a) => (a.id === weaponForm.id ? payload : a)));
      showToast(`Оружие «${payload.name}» обновлено!`);
    } else {
      onUpdateAttacks([...(attacks || []), payload]);
      showToast(`Оружие «${payload.name}» добавлено!`);
    }
    setModalOpen(false);
  };

  const handleToggleCardNotes = (atkId) => {
    onUpdateAttacks(
      (attacks || []).map((a) =>
        a.id === atkId ? { ...a, showNotes: !(a.showNotes ?? true) } : a
      )
    );
  };

  const handleRemoveAttack = (atkId) => {
    onUpdateAttacks((attacks || []).filter((a) => a.id !== atkId));
  };

  return (
    <>
      <div className="bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
            <Sword className="w-4 h-4" /> Атаки и Боевые Действия
          </h3>

          <button
            type="button"
            onClick={openCreateModal}
            title="Добавить оружие или атаку"
            aria-label="Добавить оружие"
            className="w-8 h-8 rounded-xl bg-amber-500/15 hover:bg-amber-500 border border-amber-500/40 text-amber-300 hover:text-slate-950 flex items-center justify-center transition-all"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {(attacks || []).length === 0 ? (
          <div className="text-center py-4 px-3 rounded-xl bg-slate-950/60 border border-dashed border-slate-800 text-xs text-slate-500">
            Список оружия пуст. Нажмите «+» справа, чтобы добавить атаку.
          </div>
        ) : (
          <div className="space-y-2">
            {(attacks || []).map((atk) => {
              const resolved = resolveAttackDisplay(atk, stats, profBonus);
              const primaryType = atk.damageType || atk.type || 'Рубящий';
              const hasNotes = Boolean(atk.notes && atk.notes.trim());
              const notesVisible = hasNotes && (atk.showNotes ?? true);

              return (
                <div
                  key={atk.id}
                  className="bg-slate-950 border border-slate-800 rounded-xl p-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-semibold text-sm text-slate-200 min-w-[120px]">
                      <div>{atk.name}</div>
                      <div className="text-[10px] text-slate-400 font-normal flex flex-wrap items-center gap-1">
                        <span>{primaryType}</span>
                        {resolved.hasElemental && (
                          <span className="text-amber-300/90">
                            · +{resolved.elementalDice} {atk.elementalType}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => onRoll(`Атака: ${atk.name}`, `1d20${resolved.hitBonus}`)}
                        className="px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500 hover:text-slate-950 font-mono text-xs font-bold transition-colors"
                      >
                        Попадание {resolved.hitBonus}
                      </button>

                      <button
                        type="button"
                        onClick={() => onRoll(`Урон: ${atk.name}`, resolved.fullRollDamage)}
                        className="px-3 py-1 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 hover:bg-rose-500 hover:text-white font-mono text-xs font-bold transition-colors"
                      >
                        Урон {resolved.fullDisplayDamage}
                      </button>

                      {hasNotes && (
                        <button
                          type="button"
                          onClick={() => handleToggleCardNotes(atk.id)}
                          className={`p-1 transition-colors ${
                            notesVisible
                              ? 'text-amber-300 hover:text-amber-200'
                              : 'text-slate-500 hover:text-slate-300'
                          }`}
                          title={notesVisible ? 'Скрыть заметки' : 'Показать заметки'}
                        >
                          {notesVisible ? (
                            <Eye className="w-4 h-4" />
                          ) : (
                            <EyeOff className="w-4 h-4" />
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => openEditModal(atk)}
                        className="p-1 text-slate-500 hover:text-amber-400"
                        title="Редактировать оружие"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRemoveAttack(atk.id)}
                        className="p-1 text-slate-500 hover:text-rose-400"
                        title="Удалить оружие"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {notesVisible && (
                    <div className="mt-2 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400 leading-relaxed whitespace-pre-wrap">
                      <DiceFormulaText text={atk.notes} onRoll={onRoll} rollLabel={atk.name} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {modalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onMouseDown={() => setModalOpen(false)}
            className="fixed inset-0 z-[9998] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4"
          >
            <form
              onSubmit={handleSaveWeapon}
              onMouseDown={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-slate-900 border border-amber-500/40 rounded-2xl p-5 shadow-2xl space-y-4 text-slate-100 font-serif"
            >
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800">
                <div>
                  <h3 className="text-sm sm:text-base font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
                    <Sword className="w-4 h-4" />
                    {weaponForm.id ? 'Редактировать оружие' : 'Добавить оружие'}
                  </h3>
                  <div className="text-[11px] text-slate-400 mt-0.5 font-mono tabular-nums">
                    Попадание: <span className="text-amber-300 font-bold">{computedHitStr}</span>
                    {' · '}
                    Урон:{' '}
                    <span className="text-rose-300 font-bold">
                      {computedMainDmg}
                      {weaponForm.elementalType !== 'none'
                        ? ` + ${normalizeDicePart(weaponForm.elementalDamage, '1d6')} (${weaponForm.elementalType})`
                        : ''}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 1. Название */}
              <div>
                <label className="text-[11px] uppercase tracking-wider text-slate-400 block mb-1.5">
                  Название оружия / атаки
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="Напр. Длинный меч, Лук пламени, Кинжал..."
                  value={weaponForm.name}
                  onChange={(e) => setWeaponForm({ ...weaponForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* 2. Характеристика на попадание + Владение */}
              <div className="space-y-2.5 p-3.5 rounded-xl bg-slate-950/75 border border-slate-800">
                <div className="text-[11px] uppercase tracking-wider text-slate-400">
                  Характеристика, влияющая на попадание
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
                  {ABILITIES.map((ab) => {
                    const mod = getModifier(stats?.[ab.key]);
                    const selected = weaponForm.ability === ab.key;
                    return (
                      <button
                        key={ab.key}
                        type="button"
                        onClick={() => setWeaponForm({ ...weaponForm, ability: ab.key })}
                        className={`py-1.5 px-1 rounded-lg border text-center transition-all ${
                          selected
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-sm'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                        }`}
                      >
                        <div className="text-[10px] font-bold">{ab.short}</div>
                        <div className="text-xs font-mono tabular-nums font-bold">
                          {formatMod(mod)}
                        </div>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setWeaponForm({ ...weaponForm, ability: 'none' })}
                    className={`py-1.5 px-1 rounded-lg border text-center transition-all ${
                      weaponForm.ability === 'none'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-sm'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                    }`}
                  >
                    <div className="text-[10px] font-bold">НЕТ</div>
                    <div className="text-xs font-mono font-bold">+0</div>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setWeaponForm({ ...weaponForm, proficient: !weaponForm.proficient })
                    }
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all ${
                      weaponForm.proficient
                        ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center ${
                        weaponForm.proficient
                          ? 'bg-emerald-500 border-emerald-300 text-slate-950'
                          : 'border-slate-600'
                      }`}
                    >
                      {weaponForm.proficient && <Check className="w-3 h-3" />}
                    </span>
                    <span>
                      Владение на попадание{' '}
                      <span className="font-mono tabular-nums font-bold">
                        (+{profBonus})
                      </span>
                    </span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-400">Бонус (+0..+3):</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={weaponForm.extraBonus}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/(?!^)-|[^0-9-]/g, '');
                        setWeaponForm({
                          ...weaponForm,
                          extraBonus: raw === '' || raw === '-' ? 0 : parseInt(raw, 10)
                        });
                      }}
                      className="w-12 py-1 rounded-lg bg-slate-900 border border-slate-700 text-center font-mono tabular-nums text-xs font-bold text-amber-300 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
              </div>

              {/* 3. Основной тип урона и кость урона */}
              <div className="space-y-2.5 p-3.5 rounded-xl bg-slate-950/75 border border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] uppercase tracking-wider text-slate-400">
                    Основной урон и тип
                  </span>
                  {weaponForm.ability !== 'none' && (
                    <button
                      type="button"
                      onClick={() =>
                        setWeaponForm({
                          ...weaponForm,
                          addAbilityToDamage: !weaponForm.addAbilityToDamage
                        })
                      }
                      className={`text-[11px] flex items-center gap-1.5 transition-colors ${
                        weaponForm.addAbilityToDamage
                          ? 'text-amber-300'
                          : 'text-slate-500'
                      }`}
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded border flex items-center justify-center ${
                          weaponForm.addAbilityToDamage
                            ? 'bg-amber-500 border-amber-300 text-slate-950'
                            : 'border-slate-600'
                        }`}
                      >
                        {weaponForm.addAbilityToDamage && <Check className="w-2.5 h-2.5" />}
                      </span>
                      <span>
                        Мод. хар-ки к урону ({formatMod(selectedAbilityMod)})
                      </span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <div className="sm:col-span-4">
                    <input
                      type="text"
                      placeholder="1d8"
                      value={weaponForm.damageDice}
                      onChange={(e) =>
                        setWeaponForm({ ...weaponForm, damageDice: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-center font-mono text-xs font-bold text-rose-300 focus:outline-none focus:border-amber-500"
                      title="Кость основного урона (напр. 1d8 или 2d6)"
                    />
                  </div>

                  <div className="sm:col-span-8 grid grid-cols-3 gap-1.5">
                    {PHYSICAL_DAMAGE_TYPES.map((physType) => {
                      const active = weaponForm.damageType === physType;
                      return (
                        <button
                          key={physType}
                          type="button"
                          onClick={() =>
                            setWeaponForm({ ...weaponForm, damageType: physType })
                          }
                          className={`py-2 px-2 rounded-xl border text-xs font-semibold transition-all ${
                            active
                              ? 'bg-rose-500/20 border-rose-400 text-rose-200 shadow-sm'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                          }`}
                        >
                          {physType}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 4. Дополнительный стихийный урон */}
              <div className="space-y-2.5 p-3.5 rounded-xl bg-slate-950/75 border border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-amber-400" />
                    Дополнительный стихийный урон
                  </span>
                  {weaponForm.elementalType !== 'none' && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-400">Кость:</span>
                      <input
                        type="text"
                        placeholder="1d6"
                        value={weaponForm.elementalDamage}
                        onChange={(e) =>
                          setWeaponForm({ ...weaponForm, elementalDamage: e.target.value })
                        }
                        className="w-16 px-2 py-1 rounded-lg bg-slate-900 border border-amber-500/40 text-center font-mono text-xs font-bold text-amber-300 focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setWeaponForm({ ...weaponForm, elementalType: 'none' })
                    }
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all ${
                      weaponForm.elementalType === 'none'
                        ? 'bg-slate-800 border-slate-500 text-slate-100'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Нет
                  </button>
                  {ELEMENTAL_DAMAGE_TYPES.map((elem) => {
                    const active = weaponForm.elementalType === elem;
                    return (
                      <button
                        key={elem}
                        type="button"
                        onClick={() =>
                          setWeaponForm({ ...weaponForm, elementalType: elem })
                        }
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all ${
                          active
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                        }`}
                      >
                        {elem}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5. Самая последняя панелька: Заметки для описания (показывать или нет) */}
              <div className="space-y-2 p-3.5 rounded-xl bg-slate-950/75 border border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] uppercase tracking-wider text-slate-400">
                    Заметки и описание
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setWeaponForm({ ...weaponForm, showNotes: !weaponForm.showNotes })
                    }
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 transition-all ${
                      weaponForm.showNotes
                        ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {weaponForm.showNotes ? (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Показывать</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Скрыты</span>
                      </>
                    )}
                  </button>
                </div>

                <textarea
                  rows={2}
                  placeholder="Свойства оружия, дальность, особые эффекты..."
                  value={weaponForm.notes}
                  onChange={(e) => setWeaponForm({ ...weaponForm, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-amber-500 resize-y"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 shadow-lg shadow-amber-500/20 transition-all"
                >
                  <Check className="w-4 h-4" />
                  <span>{weaponForm.id ? 'Сохранить' : 'Добавить оружие'}</span>
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}
    </>
  );
}

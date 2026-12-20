import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronsDown,
  ChevronsUp,
  Edit3,
  Eye,
  EyeOff,
  Flame,
  Plus,
  Shield,
  Sparkles,
  Sword,
  Trash2,
  X,
  Zap
} from 'lucide-react';
import {
  ABILITIES,
  DAMAGE_TYPES,
  DEFAULT_COMBAT_MODIFIERS,
  ELEMENTAL_DAMAGE_TYPES,
  PHYSICAL_DAMAGE_TYPES,
  WEAPON_PROPERTIES
} from '../constants/dnd.js';
import {
  createUniqueId,
  doubleDiceInFormula,
  formatMod,
  getBreakdownSegmentStyle,
  getModifier,
  getRageDamageBonus,
  getSneakAttackDice,
  rollSegmentedDamage,
  rollSingleDie
} from '../utils/dndHelpers.js';
import DiceFormulaText from './DiceFormulaText.jsx';

const SMITE_DICE_OPTIONS = ['2d8', '3d8', '4d8', '5d8'];
const CRIT_THRESHOLD_OPTIONS = [
  { value: 20, label: '20 (обычный)' },
  { value: 19, label: '19–20 (Чемпион / Проклятие)' },
  { value: 18, label: '18–20 (Мастер)' }
];

const INITIAL_WEAPON_FORM = {
  id: null,
  name: '',
  attackMode: 'melee',
  ability: 'str',
  proficient: true,
  extraBonus: 0,
  damageDice: '1d8',
  versatileDice: '1d10',
  usingTwoHands: false,
  addAbilityToDamage: true,
  damageType: 'Рубящий',
  extraDamages: [],
  properties: [],
  critThreshold: 20,
  dueling: false,
  allowRage: false,
  notes: '',
  showNotes: true
};

function normalizeDicePart(raw, fallback = '1d6') {
  const cleaned = String(raw || '').replace(/\s+/g, '').replace(/[кКдД]/g, 'd');
  return cleaned || fallback;
}

function normalizeExtraDamages(atk) {
  if (Array.isArray(atk?.extraDamages) && atk.extraDamages.length > 0) {
    return atk.extraDamages
      .filter((item) => item && item.type && item.type !== 'none')
      .map((item, idx) => ({
        id: item.id || `edmg_${idx}`,
        type: String(item.type),
        dice: normalizeDicePart(item.dice, '1d6')
      }));
  }
  if (
    atk?.elementalType &&
    atk.elementalType !== 'none' &&
    String(atk.elementalDamage || '').trim() !== ''
  ) {
    return [
      {
        id: 'legacy_elem',
        type: String(atk.elementalType),
        dice: normalizeDicePart(atk.elementalDamage, '1d6')
      }
    ];
  }
  return [];
}

function buildMainDamageFormula(form, abilityMod, extraFlat = 0) {
  const isVersatileActive =
    Array.isArray(form.properties) &&
    form.properties.includes('Универсальное') &&
    form.usingTwoHands &&
    String(form.versatileDice || '').trim() !== '';
  const baseDice = normalizeDicePart(
    isVersatileActive ? form.versatileDice : form.damageDice,
    '1d6'
  );
  const modTotal =
    (form.addAbilityToDamage && form.ability !== 'none' ? abilityMod : 0) +
    (Number(form.extraBonus) || 0) +
    (Number(extraFlat) || 0);
  if (modTotal === 0) return baseDice;
  return `${baseDice}${formatMod(modTotal)}`;
}

function inferAttackMode(atk) {
  if (atk?.attackMode === 'melee' || atk?.attackMode === 'ranged') return atk.attackMode;
  const props = Array.isArray(atk?.properties) ? atk.properties : [];
  if (props.includes('Боеприпасы')) return 'ranged';
  const lower = String(atk?.name || '').toLowerCase();
  if (/(лук|арбалет|праща|пистолет|мушкет|дротик|короткий лук|длинный лук)/.test(lower)) {
    return 'ranged';
  }
  return 'melee';
}

function resolveAttackDisplay(atk, stats, profBonus, combatMods, level) {
  const hasStructuredHit = atk.ability !== undefined || atk.proficient !== undefined;
  let baseHitNum = parseInt(String(atk.bonus || '0').replace(/\s+/g, ''), 10) || 0;

  if (hasStructuredHit) {
    const abKey = atk.ability || 'str';
    const abMod = abKey !== 'none' ? getModifier(stats?.[abKey]) : 0;
    const profAdd = atk.proficient ? profBonus : 0;
    const extraAdd = Number(atk.extraBonus) || 0;
    baseHitNum = abMod + profAdd + extraAdd;
  }

  const effectiveHitNum = baseHitNum + (combatMods.powerAttack ? -5 : 0);
  const hitBonus = formatMod(effectiveHitNum);
  const baseHitBonus = formatMod(baseHitNum);

  const props = Array.isArray(atk.properties) ? atk.properties : [];
  const attackMode = inferAttackMode(atk);
  const isVersatile = props.includes('Универсальное');
  const usingTwoHands = Boolean(atk.usingTwoHands);

  let mainDamage = atk.damage || '1d6';
  if (atk.damageDice) {
    const abKey = atk.ability || 'str';
    const abMod = abKey !== 'none' ? getModifier(stats?.[abKey]) : 0;
    mainDamage = buildMainDamageFormula(
      {
        damageDice: atk.damageDice,
        versatileDice: atk.versatileDice,
        usingTwoHands,
        properties: props,
        addAbilityToDamage: atk.addAbilityToDamage ?? true,
        ability: abKey,
        extraBonus: atk.extraBonus ?? 0
      },
      abMod
    );
  }

  const extraDamages = normalizeExtraDamages(atk);
  const duelingApplies = Boolean(atk.dueling) && !usingTwoHands;
  const abKey = atk.ability || 'str';
  const rageApplies =
    Boolean(combatMods.rage) &&
    ((attackMode === 'melee' && abKey === 'str') || Boolean(atk.allowRage));
  const rageBonus = rageApplies ? getRageDamageBonus(level) : 0;
  const sneakDice = combatMods.sneakAttack ? getSneakAttackDice(level) : '';
  const markDice = combatMods.huntersMark ? '1d6' : '';
  const smiteDice = combatMods.divineSmite ? combatMods.smiteDice || '2d8' : '';
  const powerDmg = combatMods.powerAttack ? 10 : 0;

  const previewParts = [mainDamage];
  for (const ed of extraDamages) {
    previewParts.push(ed.dice);
  }
  if (duelingApplies) previewParts.push('2');
  if (rageBonus > 0) previewParts.push(String(rageBonus));
  if (sneakDice) previewParts.push(sneakDice);
  if (markDice) previewParts.push(markDice);
  if (smiteDice) previewParts.push(smiteDice);
  if (powerDmg > 0) previewParts.push(String(powerDmg));

  return {
    attackMode,
    properties: props,
    isVersatile,
    usingTwoHands,
    critThreshold: Number(atk.critThreshold) || 20,
    baseHitNum,
    effectiveHitNum,
    baseHitBonus,
    hitBonus,
    mainDamage,
    extraDamages,
    duelingApplies,
    rageBonus,
    sneakDice,
    markDice,
    smiteDice,
    powerDmg,
    fullDisplayDamage: previewParts.join(' + ')
  };
}

function mapAttackToForm(atk, stats, profBonus) {
  if (atk.ability !== undefined || atk.damageDice !== undefined) {
    return {
      id: atk.id,
      name: atk.name || '',
      attackMode: inferAttackMode(atk),
      ability: atk.ability || 'str',
      proficient: atk.proficient ?? true,
      extraBonus: Number(atk.extraBonus) || 0,
      damageDice: atk.damageDice || '1d8',
      versatileDice: atk.versatileDice || '1d10',
      usingTwoHands: Boolean(atk.usingTwoHands),
      addAbilityToDamage: atk.addAbilityToDamage ?? true,
      damageType: atk.damageType || atk.type || 'Рубящий',
      extraDamages: normalizeExtraDamages(atk),
      properties: Array.isArray(atk.properties) ? [...atk.properties] : [],
      critThreshold: Number(atk.critThreshold) || 20,
      dueling: Boolean(atk.dueling),
      allowRage: Boolean(atk.allowRage),
      notes: atk.notes || '',
      showNotes: atk.showNotes ?? true
    };
  }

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
    ...INITIAL_WEAPON_FORM,
    id: atk.id,
    name: atk.name || '',
    attackMode: inferAttackMode(atk),
    ability: guessedAbility,
    proficient: guessedProf,
    extraBonus: guessedExtra,
    damageDice: guessedDice,
    addAbilityToDamage: dmgClean.includes('+') || dmgClean.includes('-'),
    damageType: atk.type || 'Рубящий',
    extraDamages: normalizeExtraDamages(atk),
    notes: atk.notes || '',
    showNotes: atk.showNotes ?? true
  };
}

export default function AttacksCombatPanel({
  attacks,
  stats,
  profBonus,
  level = 1,
  combatModifiers = {},
  onUpdateCombatModifiers,
  onUpdateAttacks,
  onRoll,
  showToast
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [weaponForm, setWeaponForm] = useState(INITIAL_WEAPON_FORM);

  const activeMods = {
    ...DEFAULT_COMBAT_MODIFIERS,
    ...(combatModifiers && typeof combatModifiers === 'object' ? combatModifiers : {})
  };
  const rageBonusValue = getRageDamageBonus(level);
  const sneakDiceValue = getSneakAttackDice(level);

  const updateMods = (patch) => {
    if (!onUpdateCombatModifiers) return;
    onUpdateCombatModifiers({ ...activeMods, ...patch });
  };

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  const openCreateModal = () => {
    setWeaponForm({ ...INITIAL_WEAPON_FORM, extraDamages: [], properties: [] });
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
  const computedMainDmg = buildMainDamageFormula(
    weaponForm,
    selectedAbilityMod,
    weaponForm.dueling && !weaponForm.usingTwoHands ? 2 : 0
  );

  const handleToggleElementChip = (elemType) => {
    const existing = weaponForm.extraDamages.find((ed) => ed.type === elemType);
    if (existing) {
      setWeaponForm({
        ...weaponForm,
        extraDamages: weaponForm.extraDamages.filter((ed) => ed.id !== existing.id)
      });
    } else {
      setWeaponForm({
        ...weaponForm,
        extraDamages: [
          ...weaponForm.extraDamages,
          { id: createUniqueId('edmg'), type: elemType, dice: '1d6' }
        ]
      });
    }
  };

  const handleAddCustomExtraDamage = () => {
    setWeaponForm({
      ...weaponForm,
      extraDamages: [
        ...weaponForm.extraDamages,
        { id: createUniqueId('edmg'), type: 'Огонь', dice: '1d6' }
      ]
    });
  };

  const handleToggleProperty = (propName) => {
    const exists = weaponForm.properties.includes(propName);
    const nextProps = exists
      ? weaponForm.properties.filter((p) => p !== propName)
      : [...weaponForm.properties, propName];
    const nextTwoHands =
      propName === 'Универсальное' && exists ? false : weaponForm.usingTwoHands;
    setWeaponForm({
      ...weaponForm,
      properties: nextProps,
      usingTwoHands: nextTwoHands
    });
  };

  const handleSaveWeapon = (e) => {
    e.preventDefault();
    const trimmedName = weaponForm.name.trim();
    if (!trimmedName) return;

    const cleanDice = normalizeDicePart(weaponForm.damageDice, '1d6');
    const cleanVersatileDice = normalizeDicePart(weaponForm.versatileDice, '1d10');
    const cleanExtras = (weaponForm.extraDamages || [])
      .filter((ed) => ed && ed.type && ed.type !== 'none')
      .map((ed) => ({
        id: ed.id || createUniqueId('edmg'),
        type: String(ed.type),
        dice: normalizeDicePart(ed.dice, '1d6')
      }));

    const baseMainForStorage = buildMainDamageFormula(weaponForm, selectedAbilityMod, 0);
    const firstElem = cleanExtras[0] || null;

    const payload = {
      id: weaponForm.id || createUniqueId('atk'),
      name: trimmedName,
      attackMode: weaponForm.attackMode === 'ranged' ? 'ranged' : 'melee',
      ability: weaponForm.ability,
      proficient: Boolean(weaponForm.proficient),
      extraBonus: Number(weaponForm.extraBonus) || 0,
      bonus: computedHitStr,
      damageDice: cleanDice,
      versatileDice: cleanVersatileDice,
      usingTwoHands:
        weaponForm.properties.includes('Универсальное') && Boolean(weaponForm.usingTwoHands),
      addAbilityToDamage: Boolean(weaponForm.addAbilityToDamage),
      damage: baseMainForStorage,
      damageType: weaponForm.damageType || 'Рубящий',
      type: weaponForm.damageType || 'Рубящий',
      extraDamages: cleanExtras,
      elementalType: firstElem ? firstElem.type : 'none',
      elementalDamage: firstElem ? firstElem.dice : '',
      properties: weaponForm.properties,
      critThreshold: Number(weaponForm.critThreshold) || 20,
      dueling: Boolean(weaponForm.dueling),
      allowRage: Boolean(weaponForm.allowRage),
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

  const handleToggleTwoHands = (atkId) => {
    onUpdateAttacks(
      (attacks || []).map((a) =>
        a.id === atkId ? { ...a, usingTwoHands: !a.usingTwoHands } : a
      )
    );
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

  const handleRollHit = (atk, resolved) => {
    const rollMode = activeMods.rollMode || 'normal';
    const critThreshold = resolved.critThreshold || 20;
    const hitNum = resolved.baseHitNum;

    if (
      rollMode === 'normal' &&
      !activeMods.bless &&
      !activeMods.powerAttack &&
      critThreshold === 20
    ) {
      onRoll(`Атака: ${atk.name}`, `1d20${resolved.baseHitBonus}`);
      return;
    }

    const r1 = rollSingleDie(20);
    const r2 = rollMode !== 'normal' ? rollSingleDie(20) : null;
    const d20Rolls = r2 !== null ? [r1, r2] : [r1];
    const chosenD20 =
      rollMode === 'advantage'
        ? Math.max(r1, r2)
        : rollMode === 'disadvantage'
        ? Math.min(r1, r2)
        : r1;

    const isCrit = chosenD20 >= critThreshold;
    const isFumble = chosenD20 === 1;
    const modeTag =
      rollMode === 'advantage' ? 'Преим.' : rollMode === 'disadvantage' ? 'Помеха' : '';

    const segments = [
      {
        label: modeTag ? `Попадание (${modeTag})` : 'Попадание',
        category: 'hit',
        formula: `${r2 !== null ? '2d20' : '1d20'}${formatMod(hitNum)}`,
        rollsOverride: d20Rolls,
        modifierOverride: hitNum,
        totalOverride: chosenD20 + hitNum,
        sidesOverride: 20
      }
    ];

    if (activeMods.bless) {
      segments.push({
        label: 'Благословение',
        category: 'hit',
        formula: '1d4'
      });
    }

    if (activeMods.powerAttack) {
      segments.push({
        label: '−5 / +10',
        category: 'bonus',
        formula: '-5'
      });
    }

    const parsed = rollSegmentedDamage(segments, {
      sides: r2 === null ? 20 : 0,
      isCrit,
      isFumble
    });

    const titleTags = [modeTag, activeMods.bless ? 'Благосл.' : '', activeMods.powerAttack ? '−5' : '']
      .filter(Boolean)
      .join(', ');
    const rollTitle = titleTags ? `Атака (${titleTags}): ${atk.name}` : `Атака: ${atk.name}`;
    onRoll(rollTitle, parsed?.formula || `1d20${resolved.hitBonus}`, null, parsed);
  };

  const handleRollDamage = (atk, resolved) => {
    const isCritRoll = Boolean(activeMods.critMode);
    const primaryType = atk.damageType || atk.type || 'Рубящий';
    const maybeDouble = (formula) => (isCritRoll ? doubleDiceInFormula(formula) : formula);

    const segments = [
      {
        label: primaryType,
        category: 'primary',
        formula: maybeDouble(resolved.mainDamage)
      }
    ];

    for (const ed of resolved.extraDamages) {
      segments.push({
        label: ed.type,
        category: 'elemental',
        formula: maybeDouble(ed.dice)
      });
    }

    if (resolved.duelingApplies) {
      segments.push({
        label: 'Дуэлянт',
        category: 'bonus',
        formula: '+2'
      });
    }

    if (resolved.rageBonus > 0) {
      segments.push({
        label: 'Ярость',
        category: 'rage',
        formula: `+${resolved.rageBonus}`
      });
    }

    if (resolved.sneakDice) {
      segments.push({
        label: 'Скрытая атака',
        category: 'sneak',
        formula: maybeDouble(resolved.sneakDice)
      });
    }

    if (resolved.markDice) {
      segments.push({
        label: 'Метка / Проклятие',
        category: 'elemental',
        formula: maybeDouble(resolved.markDice)
      });
    }

    if (resolved.smiteDice) {
      segments.push({
        label: 'Бож. кара · Излучение',
        category: 'elemental',
        formula: maybeDouble(resolved.smiteDice)
      });
    }

    if (resolved.powerDmg > 0) {
      segments.push({
        label: '−5 / +10',
        category: 'bonus',
        formula: '+10'
      });
    }

    const parsed = rollSegmentedDamage(segments, {
      isCrit: isCritRoll,
      isFumble: false
    });

    const rollTitle = isCritRoll ? `Урон (Крит ×2): ${atk.name}` : `Урон: ${atk.name}`;
    onRoll(rollTitle, parsed?.formula || resolved.mainDamage, null, parsed);
  };

  return (
    <>
      <div className="ud-ornate relative bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-5 space-y-3">
        <div className="ud-section-header-with-add flex items-center justify-between gap-2">
          <h3 className="ud-section-title text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
            <Sword className="w-4 h-4 shrink-0" /> <span>Атаки и Боевые Действия</span>
          </h3>

          <button
            type="button"
            onClick={openCreateModal}
            title="Добавить оружие или атаку"
            aria-label="Добавить оружие"
            className="ud-section-add-btn w-8 h-8 rounded-xl bg-amber-500/15 hover:bg-amber-500/30 border border-amber-500/40 hover:border-amber-400 text-amber-300 hover:text-amber-200 flex items-center justify-center transition-all shrink-0"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Боевые модификаторы D&D 5e */}
        <div className="ud-combat-mods-bar bg-slate-950/70 border border-slate-800/90 rounded-xl p-2.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="ud-combat-mode-group flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800">
              <button
                type="button"
                onClick={() => updateMods({ rollMode: 'normal' })}
                className={`px-2 py-1 rounded-md text-[10px] font-bold border transition-colors ${
                  activeMods.rollMode === 'normal'
                    ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Обычн.
              </button>
              <button
                type="button"
                onClick={() =>
                  updateMods({
                    rollMode: activeMods.rollMode === 'advantage' ? 'normal' : 'advantage'
                  })
                }
                title="Бросить 2d20 на попадание и выбрать больший результат"
                className={`px-2 py-1 rounded-md text-[10px] font-bold border flex items-center gap-1 transition-colors ${
                  activeMods.rollMode === 'advantage'
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                    : 'border-transparent text-slate-400 hover:text-emerald-300'
                }`}
              >
                <ChevronsUp className="w-3 h-3" /> Преим.
              </button>
              <button
                type="button"
                onClick={() =>
                  updateMods({
                    rollMode: activeMods.rollMode === 'disadvantage' ? 'normal' : 'disadvantage'
                  })
                }
                title="Бросить 2d20 на попадание и выбрать меньший результат"
                className={`px-2 py-1 rounded-md text-[10px] font-bold border flex items-center gap-1 transition-colors ${
                  activeMods.rollMode === 'disadvantage'
                    ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                    : 'border-transparent text-slate-400 hover:text-rose-300'
                }`}
              >
                <ChevronsDown className="w-3 h-3" /> Помеха
              </button>
            </div>

            <button
              type="button"
              onClick={() => updateMods({ critMode: !activeMods.critMode })}
              title="Критический удар D&D 5e: удваивает все кости урона (модификаторы не удваиваются)"
              className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1 transition-all ${
                activeMods.critMode
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 shadow-sm shadow-emerald-500/20'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-emerald-300 hover:border-emerald-500/40'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>Крит ×2 костей</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => updateMods({ rage: !activeMods.rage })}
              title={`Ярость варвара (D&D 5e): +${rageBonusValue} к урону рукопашных атак Силой, сопротивление физ. урону`}
              className={`px-2 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1 transition-all ${
                activeMods.rage
                  ? 'bg-red-500/20 border-red-400 text-red-200 shadow-sm'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-red-300 hover:border-red-500/40'
              }`}
            >
              <Flame className="w-3 h-3" />
              <span>Ярость +{rageBonusValue}</span>
            </button>

            <button
              type="button"
              onClick={() => updateMods({ bless: !activeMods.bless })}
              title="Благословение (заклинание 1 круга): +1d4 к броскам попадания"
              className={`px-2 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1 transition-all ${
                activeMods.bless
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-sm'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-amber-300 hover:border-amber-500/40'
              }`}
            >
              <Shield className="w-3 h-3" />
              <span>Благосл. +1d4</span>
            </button>

            <button
              type="button"
              onClick={() => updateMods({ sneakAttack: !activeMods.sneakAttack })}
              title={`Скрытая атака плута (D&D 5e, ур. ${level}): +${sneakDiceValue} к урону (раз в ход)`}
              className={`px-2 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1 transition-all ${
                activeMods.sneakAttack
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 shadow-sm'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-emerald-300 hover:border-emerald-500/40'
              }`}
            >
              <span>Скрытая +{sneakDiceValue}</span>
            </button>

            <button
              type="button"
              onClick={() => updateMods({ huntersMark: !activeMods.huntersMark })}
              title="Метка охотника / Проклятие (Hex): +1d6 к урону при попадании"
              className={`px-2 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1 transition-all ${
                activeMods.huntersMark
                  ? 'bg-purple-500/20 border-purple-400 text-purple-200 shadow-sm'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-purple-300 hover:border-purple-500/40'
              }`}
            >
              <span>Метка +1d6</span>
            </button>

            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => updateMods({ divineSmite: !activeMods.divineSmite })}
                title="Божественная кара паладина: +2d8..+5d8 урона Излучением"
                className={`px-2 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1 transition-all ${
                  activeMods.divineSmite
                    ? 'bg-yellow-500/20 border-yellow-400 text-yellow-200 shadow-sm'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-yellow-300 hover:border-yellow-500/40'
                }`}
              >
                <Zap className="w-3 h-3" />
                <span>Кара +{activeMods.smiteDice || '2d8'}</span>
              </button>
              {activeMods.divineSmite && (
                <div className="flex items-center bg-slate-900 border border-yellow-500/35 rounded-lg p-0.5">
                  {SMITE_DICE_OPTIONS.map((diceOpt) => (
                    <button
                      key={diceOpt}
                      type="button"
                      onClick={() => updateMods({ smiteDice: diceOpt })}
                      className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold transition-colors ${
                        (activeMods.smiteDice || '2d8') === diceOpt
                          ? 'bg-yellow-400 text-slate-950'
                          : 'text-slate-400 hover:text-yellow-200'
                      }`}
                    >
                      {diceOpt}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => updateMods({ powerAttack: !activeMods.powerAttack })}
              title="Мастер двуручного оружия / Меткий стрелок: −5 к попаданию, +10 к урону"
              className={`px-2 py-1 rounded-lg border text-[10px] font-bold font-mono transition-all ${
                activeMods.powerAttack
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-sm'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-amber-300 hover:border-amber-500/40'
              }`}
            >
              −5 / +10
            </button>
          </div>
        </div>

        {(attacks || []).length === 0 ? (
          <div className="ud-weapon-empty text-center py-4 px-3 rounded-xl bg-slate-950/60 border border-dashed border-slate-800 text-xs text-slate-500">
            Список оружия пуст. Нажмите «+» справа, чтобы добавить атаку.
          </div>
        ) : (
          <div className="space-y-2.5">
            {(attacks || []).map((atk) => {
              const resolved = resolveAttackDisplay(atk, stats, profBonus, activeMods, level);
              const primaryType = atk.damageType || atk.type || 'Рубящий';
              const hasNotes = Boolean(atk.notes && atk.notes.trim());
              const notesVisible = hasNotes && (atk.showNotes ?? true);

              return (
                <div
                  key={atk.id}
                  className="ud-weapon-card relative bg-slate-950 border border-slate-800 rounded-xl p-2.5"
                >
                  <div className="ud-weapon-actions absolute top-2 right-2 flex items-center gap-0.5 z-10">
                    {hasNotes && (
                      <button
                        type="button"
                        onClick={() => handleToggleCardNotes(atk.id)}
                        className={`ud-weapon-action-btn p-1 transition-colors ${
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
                      className="ud-weapon-action-btn p-1 text-slate-500 hover:text-amber-400 transition-colors"
                      title="Редактировать оружие"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRemoveAttack(atk.id)}
                      className="ud-weapon-action-btn ud-weapon-delete-btn p-1 text-slate-500 hover:text-rose-400 transition-colors"
                      title="Удалить оружие"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div
                    className={`flex flex-wrap items-center justify-between gap-2 ${
                      hasNotes ? 'pr-[76px]' : 'pr-[52px]'
                    }`}
                  >
                    <div className="font-semibold text-sm text-slate-200 min-w-[140px] flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="ud-weapon-name">{atk.name}</span>
                        {resolved.isVersatile && (
                          <button
                            type="button"
                            onClick={() => handleToggleTwoHands(atk.id)}
                            data-active={resolved.usingTwoHands ? 'true' : 'false'}
                            title="Универсальное оружие: переключить хват (1 рука / 2 руки)"
                            className={`ud-weapon-grip-btn px-1.5 py-0.5 rounded border text-[9px] font-mono font-bold transition-colors ${
                              resolved.usingTwoHands
                                ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-amber-200'
                            }`}
                          >
                            {resolved.usingTwoHands ? '2Р' : '1Р'}
                          </button>
                        )}
                        {resolved.critThreshold < 20 && (
                          <span className="ud-weapon-crit-badge px-1.5 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/40 text-[9px] font-mono text-emerald-300">
                            Крит {resolved.critThreshold}–20
                          </span>
                        )}
                      </div>
                      <div className="ud-weapon-meta text-[10px] text-slate-400 font-normal flex flex-wrap items-center gap-1 mt-0.5">
                        <span>{primaryType}</span>
                        {resolved.extraDamages.map((ed) => {
                          const style = getBreakdownSegmentStyle(ed.type, 'elemental');
                          return (
                            <span
                              key={ed.id}
                              className={`px-1 py-0.5 rounded border text-[9px] font-semibold leading-none ${style.badge}`}
                            >
                              +{ed.dice} {ed.type}
                            </span>
                          );
                        })}
                        {resolved.duelingApplies && (
                          <span className="text-amber-300/90">· +2 Дуэлянт</span>
                        )}
                        {resolved.rageBonus > 0 && (
                          <span className="text-red-300 font-semibold">
                            · +{resolved.rageBonus} Ярость
                          </span>
                        )}
                        {resolved.sneakDice && (
                          <span className="text-emerald-300 font-semibold">
                            · +{resolved.sneakDice} Скрыт.
                          </span>
                        )}
                        {resolved.markDice && (
                          <span className="text-purple-300 font-semibold">
                            · +{resolved.markDice} Метка
                          </span>
                        )}
                        {resolved.smiteDice && (
                          <span className="text-yellow-300 font-semibold">
                            · +{resolved.smiteDice} Кара
                          </span>
                        )}
                        {resolved.powerDmg > 0 && (
                          <span className="text-amber-300 font-semibold">· +10</span>
                        )}
                      </div>
                      {resolved.properties.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1 mt-1">
                          <span className="ud-weapon-mode text-[9px] text-slate-500">
                            {resolved.attackMode === 'ranged' ? 'Дальноб.' : 'Рукоп.'}
                          </span>
                          {resolved.properties.map((prop) => (
                            <span
                              key={prop}
                              className="ud-weapon-prop px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-[9px] text-slate-400"
                            >
                              {prop}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 min-w-0 max-w-full shrink-0">
                      <button
                        type="button"
                        onClick={() => handleRollHit(atk, resolved)}
                        className="ud-weapon-hit-btn px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 hover:border-amber-400 hover:text-amber-200 font-mono text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
                      >
                        Попадание {resolved.hitBonus}
                        {activeMods.bless ? '+1d4' : ''}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRollDamage(atk, resolved)}
                        data-crit={activeMods.critMode ? 'true' : 'false'}
                        title={`${activeMods.critMode ? 'Крит урон ' : 'Урон '}${resolved.fullDisplayDamage}`}
                        className={`ud-weapon-dmg-btn px-3 py-1 rounded-lg border font-mono text-xs font-bold whitespace-nowrap truncate min-w-0 max-w-[165px] transition-colors ${
                          activeMods.critMode
                            ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200 hover:bg-emerald-500/30 hover:border-emerald-400'
                            : 'bg-rose-500/15 border-rose-500/40 text-rose-300 hover:bg-rose-500/30 hover:border-rose-400 hover:text-rose-200'
                        }`}
                      >
                        {activeMods.critMode ? 'Крит урон ' : 'Урон '}
                        {resolved.fullDisplayDamage}
                      </button>
                    </div>
                  </div>

                  {notesVisible && (
                    <div className="ud-weapon-notes mt-2 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400 leading-relaxed whitespace-pre-wrap">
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
                      {weaponForm.extraDamages.map(
                        (ed) => ` + ${normalizeDicePart(ed.dice, '1d6')} (${ed.type})`
                      )}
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

              {/* 1. Название и тип атаки */}
              <div className="space-y-2.5">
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

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setWeaponForm({ ...weaponForm, attackMode: 'melee' })}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      weaponForm.attackMode === 'melee'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Рукопашная атака
                  </button>
                  <button
                    type="button"
                    onClick={() => setWeaponForm({ ...weaponForm, attackMode: 'ranged' })}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      weaponForm.attackMode === 'ranged'
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Дальнобойная атака
                  </button>
                </div>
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
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300'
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
                    <span className="text-[11px] text-slate-400">Маг. бонус (+0..+3):</span>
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
                        weaponForm.addAbilityToDamage ? 'text-amber-300' : 'text-slate-500'
                      }`}
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded border flex items-center justify-center ${
                          weaponForm.addAbilityToDamage
                            ? 'bg-amber-500/25 border-amber-400 text-amber-300'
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

                {weaponForm.properties.includes('Универсальное') && (
                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-800/80">
                    <span className="text-[11px] text-amber-300">
                      Кость двумя руками (Универсальное):
                    </span>
                    <input
                      type="text"
                      placeholder="1d10"
                      value={weaponForm.versatileDice}
                      onChange={(e) =>
                        setWeaponForm({ ...weaponForm, versatileDice: e.target.value })
                      }
                      className="w-20 px-2.5 py-1 rounded-lg bg-slate-900 border border-amber-500/40 text-center font-mono text-xs font-bold text-amber-300 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                )}
              </div>

              {/* 4. Дополнительный стихийный урон (множественный выбор) */}
              <div className="space-y-2.5 p-3.5 rounded-xl bg-slate-950/75 border border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-amber-400" />
                    Дополнительный стихийный урон (можно несколько)
                  </span>
                  <button
                    type="button"
                    onClick={handleAddCustomExtraDamage}
                    className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-semibold text-amber-300 flex items-center gap-1 transition-colors"
                  >
                    <Plus className="w-3 h-3" /> Добавить ещё
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {ELEMENTAL_DAMAGE_TYPES.map((elem) => {
                    const active = weaponForm.extraDamages.some((ed) => ed.type === elem);
                    const style = getBreakdownSegmentStyle(elem, 'elemental');
                    return (
                      <button
                        key={elem}
                        type="button"
                        onClick={() => handleToggleElementChip(elem)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all ${
                          active
                            ? style.badge
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                        }`}
                      >
                        {elem}
                      </button>
                    );
                  })}
                </div>

                {weaponForm.extraDamages.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                    {weaponForm.extraDamages.map((ed, idx) => (
                      <div
                        key={ed.id || idx}
                        className="flex items-center gap-2 bg-slate-900/90 border border-slate-800 rounded-xl px-2.5 py-1.5"
                      >
                        <select
                          value={ed.type}
                          onChange={(e) => {
                            const nextType = e.target.value;
                            setWeaponForm({
                              ...weaponForm,
                              extraDamages: weaponForm.extraDamages.map((item) =>
                                item.id === ed.id ? { ...item, type: nextType } : item
                              )
                            });
                          }}
                          className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-semibold text-slate-200 focus:outline-none focus:border-amber-500"
                        >
                          {DAMAGE_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>

                        <input
                          type="text"
                          placeholder="1d6"
                          value={ed.dice}
                          onChange={(e) => {
                            const nextDice = e.target.value;
                            setWeaponForm({
                              ...weaponForm,
                              extraDamages: weaponForm.extraDamages.map((item) =>
                                item.id === ed.id ? { ...item, dice: nextDice } : item
                              )
                            });
                          }}
                          className="w-20 px-2 py-1 rounded-lg bg-slate-950 border border-amber-500/40 text-center font-mono text-xs font-bold text-amber-300 focus:outline-none focus:border-amber-400"
                          title="Кость или формула (напр. 1d6, 2d8, 1d4+2)"
                        />

                        <button
                          type="button"
                          onClick={() =>
                            setWeaponForm({
                              ...weaponForm,
                              extraDamages: weaponForm.extraDamages.filter(
                                (item) => item.id !== ed.id
                              )
                            })
                          }
                          className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                          title="Удалить этот доп. урон"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 5. Правила и свойства D&D 5e */}
              <div className="space-y-2.5 p-3.5 rounded-xl bg-slate-950/75 border border-slate-800">
                <div className="text-[11px] uppercase tracking-wider text-slate-400">
                  Свойства оружия и правила D&D 5e
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {WEAPON_PROPERTIES.map((prop) => {
                    const active = weaponForm.properties.includes(prop);
                    return (
                      <button
                        key={prop}
                        type="button"
                        onClick={() => handleToggleProperty(prop)}
                        className={`px-2 py-1 rounded-lg border text-[11px] font-semibold transition-all ${
                          active
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                        }`}
                      >
                        {prop}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1.5 border-t border-slate-800/80">
                  <button
                    type="button"
                    onClick={() =>
                      setWeaponForm({ ...weaponForm, dueling: !weaponForm.dueling })
                    }
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all ${
                      weaponForm.dueling
                        ? 'bg-amber-500/15 border-amber-400/60 text-amber-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center ${
                        weaponForm.dueling
                          ? 'bg-amber-500/25 border-amber-400 text-amber-300'
                          : 'border-slate-600'
                      }`}
                    >
                      {weaponForm.dueling && <Check className="w-3 h-3" />}
                    </span>
                    <span>Дуэлянт (+2 к урону)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setWeaponForm({ ...weaponForm, allowRage: !weaponForm.allowRage })
                    }
                    title="Автоматически применяется для рукопашной атаки с Силой; включите, если Ярость должна работать всегда для этого оружия"
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all ${
                      weaponForm.allowRage
                        ? 'bg-red-500/15 border-red-400/60 text-red-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center ${
                        weaponForm.allowRage
                          ? 'bg-red-500/25 border-red-400 text-red-300'
                          : 'border-slate-600'
                      }`}
                    >
                      {weaponForm.allowRage && <Check className="w-3 h-3" />}
                    </span>
                    <span>Всегда учитывать Ярость</span>
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-slate-400">Диапазон критического удара:</span>
                  <div className="flex items-center gap-1">
                    {CRIT_THRESHOLD_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setWeaponForm({ ...weaponForm, critThreshold: opt.value })}
                        title={opt.label}
                        className={`px-2 py-1 rounded-lg border text-[10px] font-mono font-bold transition-all ${
                          (Number(weaponForm.critThreshold) || 20) === opt.value
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {opt.value === 20 ? '20' : `${opt.value}–20`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 6. Заметки и описание */}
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
                  className="px-5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400 text-amber-300 font-extrabold text-xs flex items-center gap-1.5 shadow-lg shadow-amber-500/15 transition-all"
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

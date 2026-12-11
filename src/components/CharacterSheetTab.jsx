import { useState, useEffect, useRef } from 'react';
import {
  Moon, User, Shield, BookOpen, Sword, Check, Edit3, Sparkles, Plus, Trash2,
  Upload, Heart, Wand2, Flame, Scroll, Award, Backpack, Eye, Zap, Navigation,
  Settings, X, RotateCcw
} from 'lucide-react';
import {
  ABILITIES, SKILLS, SPELL_SCHOOLS, DAMAGE_TYPES,
  CLASS_RESOURCE_PRESETS, DEFAULT_SPELL_SLOTS,
  TOKEN_BORDER_COLORS, TOKEN_FRAMES
} from '../constants/dnd.js';
import {
  compressImageFile, getModifier, formatMod, getProficiencyBonus
} from '../utils/dndHelpers.js';
import RichCharacterTextBlock from './RichCharacterTextBlock.jsx';
import TokenFrameVisual from './TokenFrameVisual.jsx';

export default function CharacterSheetTab({
  characters,
  activeChar,
  saveStatus,
  onSelectChar,
  onCreateChar,
  onDeleteChar,
  onUpdateChar,
  onRoll,
  showToast
}) {
  const [sheetSubTab, setSheetSubTab] = useState('main');
  const [charToDelete, setCharToDelete] = useState(null);
  const [tokenSettingsOpen, setTokenSettingsOpen] = useState(false);
  const [newAttack, setNewAttack] = useState({ name: '', bonus: '+0', damage: '1d6', type: 'Рубящий' });
  const [editingAttackId, setEditingAttackId] = useState(null);
  const [editingAttackData, setEditingAttackData] = useState({
    name: '',
    bonus: '',
    damage: '',
    type: ''
  });
  const [showAddResource, setShowAddResource] = useState(false);
  const [newResource, setNewResource] = useState({
    name: '',
    max: 2,
    resetOn: 'short'
  });
  const [spellLevelFilter, setSpellLevelFilter] = useState('all');
  const [showAddSpell, setShowAddSpell] = useState(false);
  const [spellAbilityOpen, setSpellAbilityOpen] = useState(false);
  const spellAbilityRef = useRef(null);
  const [addDamageTypeOpen, setAddDamageTypeOpen] = useState(false);
  const addDamageTypeRef = useRef(null);
  const [editDamageTypeOpen, setEditDamageTypeOpen] = useState(false);
  const editDamageTypeRef = useRef(null);

  useEffect(() => {
    const handleOutsideDropdowns = (e) => {
      if (spellAbilityRef.current && !spellAbilityRef.current.contains(e.target)) {
        setSpellAbilityOpen(false);
      }
      if (addDamageTypeRef.current && !addDamageTypeRef.current.contains(e.target)) {
        setAddDamageTypeOpen(false);
      }
      if (editDamageTypeRef.current && !editDamageTypeRef.current.contains(e.target)) {
        setEditDamageTypeOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideDropdowns);
    document.addEventListener('touchstart', handleOutsideDropdowns);
    return () => {
      document.removeEventListener('mousedown', handleOutsideDropdowns);
      document.removeEventListener('touchstart', handleOutsideDropdowns);
    };
  }, []);

  const [newSpell, setNewSpell] = useState({
    name: '',
    level: 1,
    school: 'Воплощение',
    castingTime: '1 действие',
    range: '60 фт.',
    components: 'В, С',
    duration: 'Мгновенная',
    concentration: false,
    isAttack: false,
    damageDice: '',
    description: ''
  });

  if (!activeChar) {
    return (
      <div className="p-12 text-center font-serif text-slate-400 text-sm">
        Загрузка листа персонажа...
      </div>
    );
  }

  const profBonus = getProficiencyBonus(activeChar.level);
  const perceptionProfLevel = activeChar.skillProfs?.perception
    ? Number(activeChar.skillProfs.perception)
    : 0;
  const passivePerception =
    10 + getModifier(activeChar.stats?.wis) + perceptionProfLevel * profBonus;

  const insightProfLevel = activeChar.skillProfs?.insight
    ? Number(activeChar.skillProfs.insight)
    : 0;
  const passiveInsight =
    10 + getModifier(activeChar.stats?.wis) + insightProfLevel * profBonus;

  const investigationProfLevel = activeChar.skillProfs?.investigation
    ? Number(activeChar.skillProfs.investigation)
    : 0;
  const passiveInvestigation =
    10 + getModifier(activeChar.stats?.int) + investigationProfLevel * profBonus;

  const strScore = Number(activeChar.stats?.str) || 10;
  const strMod = getModifier(strScore);
  const longJumpRunning = Math.max(0, strScore);
  const longJumpStanding = Math.floor(longJumpRunning / 2);
  const highJumpRunning = Math.max(0, 3 + strMod);
  const highJumpStanding = Math.floor(highJumpRunning / 2);

  const spellAbilityKey = activeChar.spellcastingAbility || 'none';
  const spellAbilityMod =
    spellAbilityKey !== 'none' ? getModifier(activeChar.stats?.[spellAbilityKey]) : 0;
  const spellSaveDC = 8 + profBonus + spellAbilityMod;
  const spellAttackBonus = profBonus + spellAbilityMod;
  const currentSlots = activeChar.spellSlots || DEFAULT_SPELL_SLOTS;
  const spellsList = activeChar.spells || [];
  const classResourcesList = Array.isArray(activeChar.classResources)
    ? activeChar.classResources
    : [];

  const creatureSize = activeChar.size || 'Средний';
  const sizeCarryMult =
    creatureSize === 'Крошечный'
      ? 0.5
      : creatureSize === 'Большой'
      ? 2
      : creatureSize === 'Огромный'
      ? 4
      : 1;
  const carryCapacity = Math.floor(strScore * 15 * sizeCarryMult);
  const pushDragLift = carryCapacity * 2;
  const dailyFoodWater =
    creatureSize === 'Крошечный'
      ? { food: '1/4 фунта', water: '1/4 галлона' }
      : creatureSize === 'Большой'
      ? { food: '4 фунта', water: '4 галлона' }
      : creatureSize === 'Огромный'
      ? { food: '16 фунтов', water: '16 галлонов' }
      : { food: '1 фунт', water: '1 галлон' };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 256, 0.8);
      await onUpdateChar({ avatar: dataUrl });
      showToast('Аватар токена обновлён!');
    } catch {
      showToast('Не удалось загрузить изображение.');
    }
  };

  const handleCustomFrameUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 256, 0.9, true);
      await onUpdateChar({ tokenFrame: 'custom', tokenCustomFrame: dataUrl });
      showToast('Своя рамка PNG загружена!');
    } catch {
      showToast('Не удалось загрузить рамку.');
    }
    e.target.value = '';
  };

  const handleStatChange = (key, rawVal) => {
    const nextStats = { ...(activeChar.stats || {}) };
    if (rawVal === '') {
      nextStats[key] = '';
    } else {
      nextStats[key] = Math.max(1, Math.min(30, parseInt(rawVal, 10)));
    }
    onUpdateChar({ stats: nextStats });
  };

  const toggleSaveProf = (key) => {
    const next = { ...(activeChar.saveProfs || {}), [key]: !activeChar.saveProfs?.[key] };
    onUpdateChar({ saveProfs: next });
  };

  const cycleSkillProf = (key) => {
    const cur = activeChar.skillProfs?.[key] ? Number(activeChar.skillProfs[key]) : 0;
    const nextVal = (cur + 1) % 3;
    onUpdateChar({ skillProfs: { ...(activeChar.skillProfs || {}), [key]: nextVal } });
  };

  const addAttack = (e) => {
    e.preventDefault();
    if (!newAttack.name.trim()) return;
    const created = {
      id: Date.now().toString(),
      name: newAttack.name.trim(),
      bonus: newAttack.bonus.trim() || '+0',
      damage: newAttack.damage.trim() || '1d6',
      type: newAttack.type.trim() || 'Обычный'
    };
    onUpdateChar({ attacks: [...(activeChar.attacks || []), created] });
    setNewAttack({ name: '', bonus: '+0', damage: '1d6', type: 'Рубящий' });
  };

  const startEditAttack = (atk) => {
    setEditingAttackId(atk.id);
    setEditingAttackData({
      name: atk.name || '',
      bonus: atk.bonus || '+0',
      damage: atk.damage || '1d6',
      type: atk.type || ''
    });
  };

  const saveEditAttack = (e) => {
    e.preventDefault();
    const updated = (activeChar.attacks || []).map((a) =>
      a.id === editingAttackId
        ? {
            ...a,
            name: editingAttackData.name.trim() || a.name,
            bonus: editingAttackData.bonus.trim() || '+0',
            damage: editingAttackData.damage.trim() || '1d6',
            type: editingAttackData.type.trim() || 'Обычный'
          }
        : a
    );
    onUpdateChar({ attacks: updated });
    setEditingAttackId(null);
    showToast('Атака обновлена!');
  };

  const removeAttack = (id) => {
    onUpdateChar({ attacks: (activeChar.attacks || []).filter((a) => a.id !== id) });
  };

  const handleAddResource = (e) => {
    e.preventDefault();
    if (!newResource.name.trim()) return;
    const maxVal = Math.max(1, Math.min(999, Number(newResource.max) || 1));
    const created = {
      id: 'res_' + Date.now().toString(),
      name: newResource.name.trim(),
      current: maxVal,
      max: maxVal,
      resetOn: newResource.resetOn || 'short'
    };
    onUpdateChar({ classResources: [...classResourcesList, created] });
    setNewResource({ name: '', max: 2, resetOn: 'short' });
    setShowAddResource(false);
    showToast(`Ресурс «${created.name}» добавлен!`);
  };

  const handleUpdateResource = (resId, patch) => {
    const updated = classResourcesList.map((r) => {
      if (r.id !== resId) return r;
      const next = { ...r, ...patch };
      const maxNum = Math.max(1, Number(next.max) || 1);
      next.max = maxNum;
      next.current = Math.max(0, Math.min(maxNum, Number(next.current) ?? 0));
      return next;
    });
    onUpdateChar({ classResources: updated });
  };

  const handleRemoveResource = (resId) => {
    onUpdateChar({
      classResources: classResourcesList.filter((r) => r.id !== resId)
    });
  };

  const handleLongRest = () => {
    const resetSlots = {};
    Object.keys(currentSlots).forEach((lvl) => {
      resetSlots[lvl] = { ...currentSlots[lvl], used: 0 };
    });
    const restoredResources = classResourcesList.map((r) =>
      r.resetOn === 'short' || r.resetOn === 'long'
        ? { ...r, current: Math.max(1, Number(r.max) || 1) }
        : r
    );
    const restoredCount = classResourcesList.filter(
      (r) => (r.resetOn === 'short' || r.resetOn === 'long') && r.current < r.max
    ).length;

    onUpdateChar({
      hpCurrent: activeChar.hpMax,
      spellSlots: resetSlots,
      classResources: restoredResources
    });
    showToast(
      restoredCount > 0
        ? `Долгий отдых завершён: хиты, ячейки и ресурсы класса (${restoredCount}) восстановлены!`
        : 'Долгий отдых завершён: хиты и ячейки заклинаний восстановлены!'
    );
  };

  const handleShortRest = () => {
    const diceStr = String(activeChar.hitDice || '1d8').trim();
    const match = diceStr.match(/(\d+)?\s*[dдк]\s*(\d+)/i);
    const dieSides = match ? parseInt(match[2], 10) : 8;
    const conMod = getModifier(activeChar.stats?.con);
    const rolled = Math.floor(Math.random() * dieSides) + 1;
    const healed = Math.max(1, rolled + conMod);
    const curHp = Number(activeChar.hpCurrent) || 0;
    const maxHp = Number(activeChar.hpMax) || 10;
    const nextHp = Math.min(maxHp, curHp + healed);
    const actualHealed = nextHp - curHp;

    const restoredShortResources = classResourcesList.map((r) =>
      r.resetOn === 'short' ? { ...r, current: Math.max(1, Number(r.max) || 1) } : r
    );
    const restoredShortNames = classResourcesList
      .filter((r) => r.resetOn === 'short' && r.current < r.max)
      .map((r) => r.name);

    const patch = { classResources: restoredShortResources };
    if (actualHealed > 0) {
      patch.hpCurrent = nextHp;
    }
    onUpdateChar(patch);

    if (actualHealed > 0) {
      onRoll(`Короткий отдых (кость хитов)`, `1d${dieSides}${formatMod(conMod)}`);
    }

    const resSuffix =
      restoredShortNames.length > 0 ? ` Восстановлено: ${restoredShortNames.join(', ')}.` : '';
    if (actualHealed > 0) {
      showToast(
        `Короткий отдых: +${actualHealed} HP (${rolled} ${formatMod(conMod)}).${resSuffix}`
      );
    } else {
      showToast(`Короткий отдых завершён.${resSuffix || ' Все доступные ресурсы уже полны.'}`);
    }
  };

  const handleSlotMaxChange = (lvl, raw) => {
    const val = raw === '' ? '' : Math.max(0, Math.min(9, parseInt(raw, 10)));
    const curUsed = currentSlots[lvl]?.used || 0;
    onUpdateChar({
      spellSlots: {
        ...currentSlots,
        [lvl]: {
          max: val,
          used: typeof val === 'number' ? Math.min(curUsed, val) : curUsed
        }
      }
    });
  };

  const toggleSlotPip = (lvl, idx) => {
    const slot = currentSlots[lvl] || { max: 0, used: 0 };
    const nextUsed = idx < slot.used ? idx : idx + 1;
    onUpdateChar({
      spellSlots: {
        ...currentSlots,
        [lvl]: { ...slot, used: nextUsed }
      }
    });
  };

  const handleAddSpell = (e) => {
    e.preventDefault();
    if (!newSpell.name.trim()) return;
    const created = {
      ...newSpell,
      id: 'sp_' + Date.now().toString(),
      prepared: true
    };
    onUpdateChar({ spells: [...spellsList, created] });
    setNewSpell({
      name: '',
      level: 1,
      school: 'Воплощение',
      castingTime: '1 действие',
      range: '60 фт.',
      components: 'В, С',
      duration: 'Мгновенная',
      concentration: false,
      isAttack: false,
      damageDice: '',
      description: ''
    });
    setShowAddSpell(false);
    showToast(`Заклинание «${created.name}» добавлено!`);
  };

  const toggleSpellPrepared = (id) => {
    onUpdateChar({
      spells: spellsList.map((s) => (s.id === id ? { ...s, prepared: !s.prepared } : s))
    });
  };

  const removeSpell = (id) => {
    onUpdateChar({ spells: spellsList.filter((s) => s.id !== id) });
  };

  const handleCastSpell = (sp) => {
    const lvl = Number(sp.level) || 0;
    if (lvl > 0) {
      const slot = currentSlots[lvl] || { max: 0, used: 0 };
      if ((slot.used || 0) < (slot.max || 0)) {
        onUpdateChar({
          spellSlots: {
            ...currentSlots,
            [lvl]: { ...slot, used: (slot.used || 0) + 1 }
          }
        });
      } else {
        showToast(`Нет свободных ячеек ${lvl} круга!`);
      }
    }
    if (sp.isAttack && spellAbilityKey !== 'none') {
      onRoll(`Заклинание: ${sp.name} (Атака)`, `1d20${formatMod(spellAttackBonus)}`, sp);
    } else if (sp.damageDice) {
      onRoll(`Заклинание: ${sp.name}`, sp.damageDice, sp);
    } else {
      onRoll(sp.name, null, sp);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/90 border border-slate-800 rounded-2xl p-3">
        <div className="flex flex-wrap items-center gap-2">
          {characters.map((c) => (
            <button
              key={c.id}
              onClick={() => onSelectChar(c.id)}
              className={`px-3 py-1.5 rounded-xl text-left border transition-all ${
                c.id === activeChar.id
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <div className="text-xs font-serif font-bold leading-tight">
                {c.name || 'Безымянный'} (ур. {c.level || 1})
              </div>
              <div
                className={`text-[10px] leading-tight mt-0.5 ${
                  c.id === activeChar.id ? 'text-slate-900/80 font-medium' : 'text-slate-500'
                }`}
              >
                {[c.race, c.className].filter(Boolean).join(' • ') || 'Без расы и класса'}
              </div>
            </button>
          ))}
          <button
            onClick={onCreateChar}
            disabled={characters.length >= 10}
            title={characters.length >= 10 ? 'Достигнут максимум (10 персонажей)' : 'Создать нового героя'}
            className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed border border-dashed border-slate-700 text-xs font-semibold text-amber-300 flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5 font-serif" /> Новый герой ({characters.length}/10)
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-serif text-slate-500">
            {saveStatus === 'saving'
              ? 'Сохранение...'
              : saveStatus === 'error'
              ? 'Ошибка сохранения'
              : '✓ Сохранено в облаке'}
          </span>
          {characters.length > 1 && (
            <button
              onClick={() => setCharToDelete(activeChar)}
              className="p-1.5 rounded-lg font-serif text-slate-500 hover:text-rose-400"
              title="Удалить текущего персонажа"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {charToDelete && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/40 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-serif font-bold text-rose-300">Подтверждение удаления персонажа</h3>
            <p className="text-xs font-serif sm:text-sm text-slate-300 leading-relaxed">
              Вы действительно хотите удалить персонажа{' '}
              <strong className="text-amber-300">«{charToDelete.name || 'Безымянный'}»</strong>?
              Это действие нельзя отменить.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCharToDelete(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-serif font-semibold text-slate-200"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={async () => {
                  const id = charToDelete.id;
                  setCharToDelete(null);
                  await onDeleteChar(id);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-serif font-bold text-white"
              >
                Удалить персонажа
              </button>
            </div>
          </div>
        </div>
      )}

      {tokenSettingsOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setTokenSettingsOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900 border border-amber-500/40 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Settings className="w-4 h-4 text-amber-400" />
                <h4 className="text-sm font-bold text-amber-300">
                  Настройка токена для боевого стола
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setTokenSettingsOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Живой предпросмотр на тактической клетке */}
            <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 flex flex-col items-center justify-center relative overflow-hidden">
              <div
                className="absolute inset-0 opacity-25 pointer-events-none"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(245,158,11,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(245,158,11,0.35) 1px, transparent 1px)',
                  backgroundSize: '32px 32px'
                }}
              />
              <div className="relative z-10 flex flex-col items-center py-3">
                {(activeChar.tokenShowName ?? true) && (
                  <div
                    className="mb-1.5 text-[11px] font-semibold text-slate-100 max-w-[140px] truncate"
                    style={{ textShadow: '0 1px 3px rgba(2,6,23,0.98)' }}
                  >
                    {activeChar.name || 'Герой'}
                  </div>
                )}
                <div className="w-24 h-24">
                  <TokenFrameVisual
                    avatar={activeChar.avatar}
                    name={activeChar.name}
                    color={activeChar.tokenColor || '#38bdf8'}
                    tokenFrame={activeChar.tokenFrame || 'default'}
                    customFrameUrl={activeChar.tokenCustomFrame || ''}
                    frameScale={activeChar.tokenFrameScale ?? 1}
                    imageScale={activeChar.tokenImageScale ?? 1}
                    imageX={activeChar.tokenImageX ?? 0}
                    imageY={activeChar.tokenImageY ?? 0}
                    showHpBar={activeChar.tokenShowHp ?? true}
                    hpPct={Math.max(
                      0,
                      Math.min(100, ((activeChar.hpCurrent ?? 10) / (activeChar.hpMax || 10)) * 100)
                    )}
                    initialsClass="text-lg"
                  />
                </div>
              </div>
              <span className="relative z-10 text-[10px] text-slate-400 mt-1">
                Так ваш токен видят все участники на боевом столе
              </span>
            </div>

            {/* Выбор рамки токена */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Рамка токена
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-64 overflow-y-auto pr-1 py-1">
                {TOKEN_FRAMES.map((frame) => {
                  const active = (activeChar.tokenFrame || 'default') === frame.id;
                  return (
                    <button
                      key={frame.id}
                      type="button"
                      onClick={() => onUpdateChar({ tokenFrame: frame.id })}
                      className={`p-2 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
                        active
                          ? 'bg-amber-500/15 border-amber-400 text-amber-200 shadow-sm'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="w-9 h-9 p-0.5 shrink-0">
                        <TokenFrameVisual
                          avatar={activeChar.avatar}
                          name={activeChar.name}
                          color={activeChar.tokenColor || '#38bdf8'}
                          tokenFrame={frame.id}
                          customFrameUrl={activeChar.tokenCustomFrame || ''}
                          imageScale={activeChar.tokenImageScale ?? 1}
                          imageX={activeChar.tokenImageX ?? 0}
                          imageY={activeChar.tokenImageY ?? 0}
                          compact
                          initialsClass="text-[9px]"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{frame.label}</div>
                        <div className="text-[10px] text-slate-400 truncate">{frame.description}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {(activeChar.tokenFrame || 'default') === 'custom' && (
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400">
                    Загрузите PNG-рамку с прозрачным фоном:
                  </span>
                  <label className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold cursor-pointer flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{activeChar.tokenCustomFrame ? 'Заменить PNG' : 'Выбрать PNG'}</span>
                    <input
                      type="file"
                      accept="image/png,image/webp,image/*"
                      onChange={handleCustomFrameUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              )}

              {(activeChar.tokenFrame || 'default') !== 'default' &&
                (activeChar.tokenFrame || 'default') !== 'none' && (
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-300">Размер рамки</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-amber-300">
                          {Math.round((activeChar.tokenFrameScale ?? 1) * 100)}%
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateChar({ tokenFrameScale: 1 })}
                          className="text-[10px] text-slate-400 hover:text-amber-300 flex items-center gap-0.5"
                          title="Сбросить размер рамки"
                        >
                          <RotateCcw className="w-3 h-3" /> 100%
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0.65}
                      max={1.75}
                      step={0.02}
                      value={activeChar.tokenFrameScale ?? 1}
                      onChange={(e) =>
                        onUpdateChar({ tokenFrameScale: parseFloat(e.target.value) })
                      }
                      className="w-full h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                    />
                  </div>
                )}
            </div>

            {/* Цвет контура */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Цвет контура
                </span>
                <span className="text-[10px] text-slate-500">
                  {(activeChar.tokenColor || '#38bdf8') === 'transparent'
                    ? 'Контур скрыт'
                    : activeChar.tokenColor || '#38bdf8'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {TOKEN_BORDER_COLORS.map((c) => {
                  const isActive = (activeChar.tokenColor || '#38bdf8') === c.hex;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      title={c.label}
                      onClick={() => onUpdateChar({ tokenColor: c.hex })}
                      style={
                        c.hex === 'transparent'
                          ? undefined
                          : { backgroundColor: c.hex }
                      }
                      className={`h-7 rounded-full border transition-transform flex items-center justify-center ${
                        c.hex === 'transparent'
                          ? 'px-2.5 bg-slate-950 text-[11px] font-semibold text-slate-300'
                          : 'w-7'
                      } ${
                        isActive
                          ? 'border-white scale-110 ring-2 ring-amber-400/70'
                          : 'border-slate-700 hover:scale-105'
                      }`}
                    >
                      {c.hex === 'transparent' ? 'Без контура' : null}
                    </button>
                  );
                })}
                <label
                  title="Выбрать произвольный цвет контура"
                  className="ml-auto px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <span>RGB</span>
                  <input
                    type="color"
                    value={
                      activeChar.tokenColor && activeChar.tokenColor !== 'transparent'
                        ? activeChar.tokenColor
                        : '#38bdf8'
                    }
                    onChange={(e) => onUpdateChar({ tokenColor: e.target.value })}
                    className="w-5 h-5 rounded-full bg-transparent border-0 p-0 cursor-pointer"
                  />
                </label>
              </div>
            </div>

            {/* Кадрирование портрета */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Положение и масштаб портрета
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateChar({ tokenImageScale: 1, tokenImageX: 0, tokenImageY: 0 })
                  }
                  className="text-[11px] text-amber-400 hover:text-amber-300 flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> Сброс
                </button>
              </div>
              <div className="space-y-2 text-[11px]">
                <div className="flex items-center gap-3">
                  <span className="w-20 text-slate-400 shrink-0">Приближение</span>
                  <input
                    type="range"
                    min={1}
                    max={2.2}
                    step={0.05}
                    value={activeChar.tokenImageScale ?? 1}
                    onChange={(e) =>
                      onUpdateChar({ tokenImageScale: parseFloat(e.target.value) })
                    }
                    className="flex-1 h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                  />
                  <span className="w-10 text-right font-mono text-amber-300">
                    {Number(activeChar.tokenImageScale ?? 1).toFixed(2)}×
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-20 text-slate-400 shrink-0">Сдвиг X</span>
                  <input
                    type="range"
                    min={-40}
                    max={40}
                    step={2}
                    value={activeChar.tokenImageX ?? 0}
                    onChange={(e) =>
                      onUpdateChar({ tokenImageX: parseInt(e.target.value, 10) })
                    }
                    className="flex-1 h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                  />
                  <span className="w-10 text-right font-mono text-slate-300">
                    {activeChar.tokenImageX ?? 0}%
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-20 text-slate-400 shrink-0">Сдвиг Y</span>
                  <input
                    type="range"
                    min={-40}
                    max={40}
                    step={2}
                    value={activeChar.tokenImageY ?? 0}
                    onChange={(e) =>
                      onUpdateChar({ tokenImageY: parseInt(e.target.value, 10) })
                    }
                    className="flex-1 h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                  />
                  <span className="w-10 text-right font-mono text-slate-300">
                    {activeChar.tokenImageY ?? 0}%
                  </span>
                </div>
              </div>
            </div>

            {/* Отображение на боевом столе */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateChar({ tokenShowName: !(activeChar.tokenShowName ?? true) })
                }
                className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between transition-colors ${
                  activeChar.tokenShowName ?? true
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <span>Имя над токеном</span>
                <span className="font-mono text-[11px]">
                  {activeChar.tokenShowName ?? true ? 'Вкл' : 'Скрыто'}
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateChar({ tokenShowHp: !(activeChar.tokenShowHp ?? true) })
                }
                className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between transition-colors ${
                  activeChar.tokenShowHp ?? true
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <span>Дуга ХП под токеном</span>
                <span className="font-mono text-[11px]">
                  {activeChar.tokenShowHp ?? true ? 'Вкл' : 'Скрыто'}
                </span>
              </button>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setTokenSettingsOpen(false)}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
              >
                Готово
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-slate-900 border border-amber-500/25 rounded-2xl p-4 sm:p-5 shadow-xl">
        <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center">
          <div className="flex items-start gap-2 shrink-0">
            <div className="relative group shrink-0">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-slate-950 border-2 border-amber-500/50 flex items-center justify-center overflow-hidden shadow-inner">
                {activeChar.avatar ? (
                  <img src={activeChar.avatar} alt={activeChar.name} className="w-full h-full object-cover" />
                ) : (
                  <Shield className="w-10 h-10 text-amber-500/40" />
                )}
              </div>
              <label className="absolute inset-0 bg-black/65 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl flex flex-col items-center justify-center cursor-pointer text-[11px] font-serif font-semibold text-amber-300">
                <Upload className="w-4 h-4 mb-1" />
                <span>Токен</span>
                <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
              </label>
            </div>

            {activeChar.avatar && (
              <button
                type="button"
                onClick={() => setTokenSettingsOpen(true)}
                title="Настройка отображения токена на боевом столе"
                className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 hover:border-amber-500/60 text-slate-300 hover:text-amber-300 shadow transition-colors"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 w-full">
            <div className="sm:col-span-2">
              <label className="text-[11px] uppercase tracking-wider font-serif text-slate-400">Имя Персонажа</label>
              <input
                type="text"
                value={activeChar.name || ''}
                onChange={(e) => onUpdateChar({ name: e.target.value })}
                className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-base font-bold text-amber-300 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="text-[11px] uppercase tracking-wider font-serif text-slate-400">Раса / Народ</label>
              <input
                type="text"
                value={activeChar.race || ''}
                onChange={(e) => onUpdateChar({ race: e.target.value })}
                className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="text-[11px] uppercase tracking-wider font-serif text-slate-400">Класс</label>
              <input
                type="text"
                value={activeChar.className || ''}
                onChange={(e) => onUpdateChar({ className: e.target.value })}
                className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="text-[11px] uppercase tracking-wider font-serif text-slate-400">Уровень</label>
              <input
                type="text"
                inputMode="numeric"
                value={activeChar.level ?? ''}
                onFocus={(e) => e.target.select()}
                onChange={(e) => {
                  const raw = e.target.value.replace(/\D/g, '');
                  if (raw === '') {
                    onUpdateChar({ level: '' });
                    return;
                  }
                  onUpdateChar({ level: Math.max(1, Math.min(20, parseInt(raw, 10))) });
                }}
                onBlur={() => {
                  if (!activeChar.level) onUpdateChar({ level: 1 });
                }}
                className="w-full mt-1 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-sm font-mono font-serif font-bold text-amber-400 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="text-[11px] uppercase tracking-wider font-serif text-slate-400">Предыстория</label>
              <input
                type="text"
                value={activeChar.background || ''}
                onChange={(e) => onUpdateChar({ background: e.target.value })}
                className="w-full mt-1 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 font-serif text-sm focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="text-[11px] uppercase tracking-wider font-serif text-slate-400">Мировоззрение</label>
              <input
                type="text"
                value={activeChar.alignment || ''}
                onChange={(e) => onUpdateChar({ alignment: e.target.value })}
                className="w-full mt-1 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-sm focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="bg-slate-950/90 border border-amber-500/30 rounded-xl px-3 py-1.5 flex flex-col justify-center">
              <span className="text-[10px] uppercase tracking-wider font-serif text-slate-400">Бонус Мастерства</span>
              <span className="text-lg font-extrabold text-amber-400 font-mono">
                {formatMod(profBonus)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/90 border border-slate-800 rounded-2xl p-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setSheetSubTab('main')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
              sheetSubTab === 'main'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Shield className="w-4 h-4 font-serif" /> Характеристики и Бой
          </button>

          <button
            onClick={() => setSheetSubTab('spells')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
              sheetSubTab === 'spells'
                ? 'bg-purple-600 text-white shadow-sm shadow-purple-600/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Wand2 className="w-4 h-4 font-serif" /> Заклинания ({spellsList.length})
          </button>

          <button
            onClick={() => setSheetSubTab('story')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
              sheetSubTab === 'story'
                ? 'bg-emerald-500 text-slate-950 shadow-sm shadow-emerald-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <BookOpen className="w-4 h-4 font-serif" /> История и Личность
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleShortRest}
            className="px-3.5 py-2 rounded-xl bg-teal-950/70 hover:bg-teal-900/80 border border-teal-500/40 text-teal-200 text-xs font-serif font-semibold flex items-center gap-1.5 transition-all"
            title="Потратить кость хитов (1к + мод. ТЕЛ) и восстановить ресурсы короткого отдыха"
          >
            <Heart className="w-3.5 h-3.5 text-emerald-400 font-serif" /> Короткий отдых
          </button>

          <button
            onClick={handleLongRest}
            className="px-3.5 py-2 rounded-xl bg-indigo-950/70 hover:bg-indigo-900/80 border border-indigo-500/40 text-indigo-200 text-xs font-serif font-semibold flex items-center gap-1.5 transition-all"
            title="Восстановить все хиты, ячейки заклинаний и ресурсы класса"
          >
            <Moon className="w-3.5 h-3.5 text-amber-300 font-serif" /> Долгий отдых
          </button>
        </div>
      </div>

      {sheetSubTab === 'spells' && (
        <div className="space-y-6 font-serif">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div ref={spellAbilityRef} className="relative bg-slate-900 border border-purple-500/30 rounded-2xl p-4">
              <label className="text-[11px] uppercase tracking-wider text-slate-400 font-serif block mb-1.5">
                Базовая характеристика заклинаний
              </label>
              {(() => {
                const options = [
                  { value: 'none', title: 'Нет (не заклинатель)', sub: 'Заклинания без базовой характеристики' },
                  { value: 'int', title: 'Интеллект', sub: 'Волшебник, Изобретатель, Мистический рыцарь' },
                  { value: 'wis', title: 'Мудрость', sub: 'Жрец, Друид, Следопыт, Монах' },
                  { value: 'cha', title: 'Харизма', sub: 'Бард, Колдун, Паладин, Чародей' }
                ];
                const currentOpt = options.find((o) => o.value === spellAbilityKey) || options[0];
                return (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setSpellAbilityOpen((prev) => !prev)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-950/80 border border-slate-800 hover:border-purple-500/50 text-left flex items-center justify-between gap-2 transition-all shadow-inner"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-purple-300 truncate">{currentOpt.title}</div>
                        <div className="text-[10px] text-slate-500 truncate">{currentOpt.sub}</div>
                      </div>
                      <svg
                        className={`w-4 h-4 text-purple-400 shrink-0 transition-transform duration-200 ${
                          spellAbilityOpen ? 'rotate-180' : ''
                        }`}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </button>

                    {spellAbilityOpen && (
                      <div className="absolute left-0 right-0 mt-2 bg-slate-900/95 backdrop-blur-xl border border-purple-500/40 rounded-2xl p-1.5 shadow-2xl z-30 space-y-1">
                        {options.map((opt) => {
                          const isSelected = opt.value === spellAbilityKey;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                onUpdateChar({ spellcastingAbility: opt.value });
                                setSpellAbilityOpen(false);
                              }}
                              className={`w-full px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 transition-all ${
                                isSelected
                                  ? 'bg-purple-600/25 border border-purple-400/50 text-purple-200 shadow-sm'
                                  : 'hover:bg-slate-800/80 border border-transparent text-slate-300'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-bold truncate">{opt.title}</div>
                                <div className="text-[10px] text-slate-400 truncate">{opt.sub}</div>
                              </div>
                              {isSelected && <Check className="w-4 h-4 text-purple-300 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            <div className="bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-4 flex flex-col items-center justify-center">
              <span className="text-[11px] uppercase tracking-wider text-slate-400">
                Сложность спасброска (Сл)
              </span>
              <span className="text-3xl font-extrabold text-purple-300 mt-1 font-mono">
                {spellAbilityKey === 'none' ? '—' : spellSaveDC}
              </span>
            </div>

            <div className="bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-4 flex flex-col items-center justify-center">
              <span className="text-[11px] uppercase tracking-wider text-slate-400">
                Бонус атаки заклинанием
              </span>
              {spellAbilityKey === 'none' ? (
                <span className="text-3xl font-extrabold text-slate-600 mt-1 font-mono">—</span>
              ) : (
                <button
                  onClick={() => onRoll('Атака заклинанием', `1d20${formatMod(spellAttackBonus)}`)}
                  className="text-3xl font-extrabold text-amber-400 hover:scale-105 transition-transform mt-1 font-mono"
                  title="Бросить атаку заклинанием"
                >
                  {formatMod(spellAttackBonus)}
                </button>
              )}
            </div>
          </div>

          <div className="bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-purple-300 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-400" /> Ячейки заклинаний по кругам
              </h4>
              <span className="text-[11px] text-slate-500">
                Укажите максимум ячеек и отмечайте потраченные кружки
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-3 gap-3">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => {
                const slot = currentSlots[lvl] || { max: 0, used: 0 };
                const max = slot.max || 0;
                const used = slot.used || 0;
                return (
                  <div
                    key={lvl}
                    className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-purple-950/70 border border-purple-500/30 text-purple-300 font-mono text-xs font-bold">
                        {lvl} круг
                      </span>
                      <div className="flex items-center gap-1 text-[11px] text-slate-400">
                        <span>Макс:</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={slot.max ?? ''}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => handleSlotMaxChange(lvl, e.target.value.replace(/\D/g, ''))}
                          onBlur={() => {
                            if (slot.max === '') handleSlotMaxChange(lvl, '0');
                          }}
                          className="w-10 py-0.5 rounded bg-slate-900 border border-slate-700 text-center font-mono text-xs text-slate-200 focus:outline-none focus:border-purple-500"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-1 flex-wrap justify-end">
                      {max === 0 ? (
                        <span className="text-[11px] text-slate-600 italic">нет</span>
                      ) : (
                        Array.from({ length: max }).map((_, idx) => {
                          const isSpent = idx < used;
                          return (
                            <button
                              key={idx}
                              onClick={() => toggleSlotPip(lvl, idx)}
                              title={isSpent ? 'Ячейка потрачена (нажмите, чтобы восстановить)' : 'Ячейка доступна'}
                              className={`w-4 h-4 rounded-full border transition-all ${
                                isSpent
                                  ? 'bg-slate-800 border-slate-600'
                                  : 'bg-purple-500 border-purple-300 shadow-sm shadow-purple-500/50'
                              }`}
                            />
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                onClick={() => setSpellLevelFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  spellLevelFilter === 'all'
                    ? 'bg-purple-600 border-purple-400 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                Все ({spellsList.length})
              </button>
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => {
                const count = spellsList.filter((s) => Number(s.level) === lvl).length;
                if (count === 0 && lvl > 3) return null;
                return (
                  <button
                    key={lvl}
                    onClick={() => setSpellLevelFilter(lvl)}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all shrink-0 ${
                      spellLevelFilter === lvl
                        ? 'bg-purple-600 border-purple-400 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {lvl === 0 ? 'Заговоры' : `${lvl} кр.`} ({count})
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => setShowAddSpell(!showAddSpell)}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-1.5 transition-all"
            >
              <Plus className="w-4 h-4" /> Добавить заклинание
            </button>
          </div>

          {showAddSpell && (
            <form
              onSubmit={handleAddSpell}
              className="bg-slate-900 border border-purple-500/40 rounded-2xl p-5 space-y-4"
            >
              <h4 className="text-sm font-bold text-purple-300">Новое заклинание / Заговор</h4>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Название (Щит, Лечащее слово...)"
                  value={newSpell.name}
                  onChange={(e) => setNewSpell({ ...newSpell, name: e.target.value })}
                  className="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-purple-500"
                />
                <select
                  value={newSpell.level}
                  onChange={(e) => setNewSpell({ ...newSpell, level: Number(e.target.value) })}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-purple-500"
                >
                  <option value={0}>0 круг (Заговор)</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((l) => (
                    <option key={l} value={l}>
                      {l} круг
                    </option>
                  ))}
                </select>
                <select
                  value={newSpell.school}
                  onChange={(e) => setNewSpell({ ...newSpell, school: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-purple-500"
                >
                  {SPELL_SCHOOLS.map((sc) => (
                    <option key={sc} value={sc}>
                      {sc}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <input
                  type="text"
                  placeholder="Время (1 действие)"
                  value={newSpell.castingTime}
                  onChange={(e) => setNewSpell({ ...newSpell, castingTime: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-purple-500"
                />
                <input
                  type="text"
                  placeholder="Дистанция / Площадь (60 фт.)"
                  value={newSpell.range}
                  onChange={(e) => setNewSpell({ ...newSpell, range: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-purple-500"
                />
                <input
                  type="text"
                  placeholder="Компоненты (В, С, М)"
                  value={newSpell.components}
                  onChange={(e) => setNewSpell({ ...newSpell, components: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-purple-500"
                />
                <input
                  type="text"
                  placeholder="Длительность (Мгновенная)"
                  value={newSpell.duration}
                  onChange={(e) => setNewSpell({ ...newSpell, duration: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                <input
                  type="text"
                  placeholder="Кубики урона/лечения (напр. 3d8)"
                  value={newSpell.damageDice}
                  onChange={(e) => setNewSpell({ ...newSpell, damageDice: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono focus:outline-none focus:border-purple-500"
                />
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newSpell.isAttack}
                    onChange={(e) => setNewSpell({ ...newSpell, isAttack: e.target.checked })}
                    className="accent-purple-500"
                  />
                  Требует бросок атаки заклинанием
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newSpell.concentration}
                    onChange={(e) => setNewSpell({ ...newSpell, concentration: e.target.checked })}
                    className="accent-amber-500"
                  />
                  Концентрация (К)
                </label>
              </div>

              <textarea
                rows={3}
                placeholder="Описание эффекта заклинания, спасброски и масштабирование на высоких кругах..."
                value={newSpell.description}
                onChange={(e) => setNewSpell({ ...newSpell, description: e.target.value })}
                className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-purple-500"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddSpell(false)}
                  className="px-4 py-2 rounded-xl text-xs text-slate-400"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs"
                >
                  Сохранить в гримуар
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {spellsList
              .filter((s) => spellLevelFilter === 'all' || Number(s.level) === Number(spellLevelFilter))
              .sort((a, b) => (Number(a.level) || 0) - (Number(b.level) || 0))
              .map((sp) => {
                const lvl = Number(sp.level) || 0;
                return (
                  <div
                    key={sp.id}
                    className={`bg-slate-900 border rounded-2xl p-4 flex flex-col justify-between space-y-3 transition-all ${
                      sp.prepared || lvl === 0
                        ? 'border-purple-500/35'
                        : 'border-slate-800 opacity-75'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {lvl > 0 && (
                            <button
                              onClick={() => toggleSpellPrepared(sp.id)}
                              title={sp.prepared ? 'Подготовлено' : 'Не подготовлено'}
                              className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${
                                sp.prepared
                                  ? 'bg-purple-500 border-purple-300 text-white'
                                  : 'border-slate-600 hover:border-purple-400'
                              }`}
                            >
                              {sp.prepared && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                            </button>
                          )}
                          <div>
                            <h5 className="font-bold text-sm text-purple-200 flex items-center gap-1.5">
                              {sp.name}
                              {sp.concentration && (
                                <span
                                  className="px-1.5 py-0.2 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-mono"
                                  title="Требует концентрации"
                                >
                                  К
                                </span>
                              )}
                            </h5>
                            <span className="text-[11px] text-slate-400">
                              {lvl === 0 ? 'Заговор' : `${lvl} круг`} • {sp.school}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => handleCastSpell(sp)}
                            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-1 shadow-sm"
                            title={lvl > 0 ? 'Сотворить (потратит 1 ячейку)' : 'Сотворить заговор'}
                          >
                            <Flame className="w-3.5 h-3.5 text-amber-300" /> Сотворить
                          </button>

                          <button
                            onClick={() => removeSpell(sp.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-400"
                            title="Удалить заклинание"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 text-[11px] bg-slate-950/70 p-2 rounded-xl border border-slate-800/80 text-slate-300">
                        <div>
                          <span className="text-slate-500">Время:</span> {sp.castingTime}
                        </div>
                        <div>
                          <span className="text-slate-500">Дистанция:</span> {sp.range}
                        </div>
                        <div>
                          <span className="text-slate-500">Комп.:</span> {sp.components}
                        </div>
                        <div>
                          <span className="text-slate-500">Длит.:</span> {sp.duration}
                        </div>
                      </div>

                      {sp.damageDice && (
                        <div className="text-xs font-mono text-amber-300">
                          Эффект / Урон: <span className="font-bold">{sp.damageDice}</span>
                          {sp.isAttack && spellAbilityKey !== 'none' && (
                            <span className="text-slate-400 ml-2">(Атака {formatMod(spellAttackBonus)})</span>
                          )}
                        </div>
                      )}

                      <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                        {sp.description}
                      </p>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {sheetSubTab === 'story' && (
        <div className="space-y-5 font-serif">
          <div className="bg-slate-900 border border-amber-500/30 rounded-2xl p-5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <User className="w-4 h-4" /> Описание внешности персонажа
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { key: 'age', label: 'Возраст', placeholder: '28 лет' },
                { key: 'height', label: 'Рост', placeholder: '182 см' },
                { key: 'weight', label: 'Вес', placeholder: '80 кг' },
                { key: 'eyes', label: 'Цвет глаз', placeholder: 'Серые' },
                { key: 'skin', label: 'Кожа', placeholder: 'Смуглая' },
                { key: 'hair', label: 'Волосы', placeholder: 'Чёрные' }
              ].map((field) => (
                <div key={field.key} className="bg-slate-950/90 border border-slate-800 rounded-xl p-2.5">
                  <label className="text-[10px] uppercase tracking-wider text-slate-400 block mb-1">
                    {field.label}
                  </label>
                  <input
                    type="text"
                    placeholder={field.placeholder}
                    value={activeChar.appearance?.[field.key] || ''}
                    onChange={(e) =>
                      onUpdateChar({
                        appearance: {
                          ...(activeChar.appearance || {}),
                          [field.key]: e.target.value
                        }
                      })
                    }
                    className="w-full bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-200 focus:outline-none focus:border-amber-500"
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-4 space-y-3">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-sky-400 block mb-1.5">
                  Прочие владения (Доспехи, Оружие, Инструменты)
                </label>
                <textarea
                  rows={3}
                  placeholder="Владение инструментами кузнеца, воровскими инструментами, щитами..."
                  value={activeChar.otherProficiencies || ''}
                  onChange={(e) => onUpdateChar({ otherProficiencies: e.target.value })}
                  className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 leading-relaxed focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-sky-400 block mb-1.5">
                  Языки
                </label>
                <input
                  type="text"
                  placeholder="Общий, Эльфийский, Дварфийский..."
                  value={activeChar.languages || ''}
                  onChange={(e) => onUpdateChar({ languages: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div className="bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-4 space-y-3">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-emerald-400 block mb-1.5">
                  Союзники и Организации
                </label>
                <textarea
                  rows={2}
                  placeholder="Гильдии, ордена, покровители, верные спутники..."
                  value={activeChar.allies || ''}
                  onChange={(e) => onUpdateChar({ allies: e.target.value })}
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 leading-relaxed focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-emerald-400 block mb-1.5">
                  Цели и Задачи
                </label>
                <textarea
                  rows={2}
                  placeholder="Личные квесты, долгосрочные амбиции и текущие задачи..."
                  value={activeChar.goals || ''}
                  onChange={(e) => onUpdateChar({ goals: e.target.value })}
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 leading-relaxed focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          <div className="bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-5 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Scroll className="w-4 h-4" /> История персонажа (Предыстория и Биография)
            </h3>
            <textarea
              ref={(el) => {
                if (el) {
                  el.style.height = 'auto';
                  el.style.height = `${Math.max(200, el.scrollHeight)}px`;
                }
              }}
              value={activeChar.backstory || ''}
              onChange={(e) => {
                e.target.style.height = 'auto';
                e.target.style.height = `${Math.max(200, e.target.scrollHeight)}px`;
                onUpdateChar({ backstory: e.target.value });
              }}
              placeholder="Напишите историю жизни вашего героя, его прошлое, поворотные события и причину, по которой он отправился в путь..."
              className="w-full min-h-[200px] p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200 leading-relaxed resize-y overflow-hidden focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>
      )}

      {sheetSubTab === 'main' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-3.5">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                Характеристики, Спасброски и Навыки
              </h3>
            </div>

            {ABILITIES.map((ab) => {
              const score = activeChar.stats?.[ab.key] ?? 10;
              const mod = getModifier(score);
              const isSaveProf = Boolean(activeChar.saveProfs?.[ab.key]);
              const saveTotal = mod + (isSaveProf ? profBonus : 0);
              const linkedSkills = SKILLS.filter((sk) => sk.ability === ab.key);

              return (
                <div
                  key={ab.key}
                  className="bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 hover:border-amber-500/35 rounded-2xl p-3.5 flex gap-3.5 transition-all"
                >
                  <div className="w-24 shrink-0 bg-slate-950/90 border border-slate-800/90 rounded-xl p-2.5 flex flex-col items-center justify-center text-center">
                    <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                      {ab.label}
                    </span>
                    <button
                      onClick={() => onRoll(`Проверка: ${ab.label}`, `1d20${formatMod(mod)}`)}
                      className="my-1 text-2xl font-extrabold text-amber-400 hover:scale-110 transition-transform font-mono"
                      title={`Бросить проверку: ${ab.label}`}
                    >
                      {formatMod(mod)}
                    </button>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={activeChar.stats?.[ab.key] ?? ''}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => handleStatChange(ab.key, e.target.value.replace(/\D/g, ''))}
                      onBlur={() => {
                        if (activeChar.stats?.[ab.key] === '') handleStatChange(ab.key, '10');
                      }}
                      className="w-14 py-0.5 rounded-lg bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 text-center text-xs font-mono text-slate-300 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="flex-1 flex flex-col justify-center space-y-1.5 min-w-0">
                    <div className="flex items-center justify-between px-2.5 py-1 rounded-xl bg-slate-950/80 border border-slate-800/80">
                      <button
                        onClick={() => toggleSaveProf(ab.key)}
                        className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center transition-colors shrink-0 ${
                          isSaveProf ? 'bg-amber-500 border-amber-400' : 'border-slate-600 hover:border-slate-400'
                        }`}
                        title="Владение спасброском"
                      />
                      <span className="text-xs font-semibold text-slate-300 flex-1 ml-2 truncate">
                        Спасбросок
                      </span>
                      <button
                        onClick={() => onRoll(`Спасбросок: ${ab.label}`, `1d20${formatMod(saveTotal)}`)}
                        className="font-mono text-xs font-bold text-amber-400 hover:underline ml-2"
                      >
                        {formatMod(saveTotal)}
                      </button>
                    </div>

                    {linkedSkills.length > 0 ? (
                      <div className="space-y-1 pt-0.5">
                        {linkedSkills.map((sk) => {
                          const profLevel = activeChar.skillProfs?.[sk.key]
                            ? Number(activeChar.skillProfs[sk.key])
                            : 0;
                          const total = mod + profLevel * profBonus;

                          return (
                            <div
                              key={sk.key}
                              className="flex items-center justify-between px-2.5 py-1 rounded-lg hover:bg-slate-800/60 transition-colors"
                            >
                              <button
                                onClick={() => cycleSkillProf(sk.key)}
                                title="Нажмите: Нет → Владение → Компетентность (x2)"
                                className={`w-4 h-4 rounded-full border flex items-center justify-center text-[9px] font-bold transition-all shrink-0 ${
                                  profLevel === 2
                                    ? 'bg-purple-500 border-purple-300 text-white'
                                    : profLevel === 1
                                    ? 'bg-amber-500 border-amber-300 text-slate-950'
                                    : 'border-slate-600 hover:border-slate-400'
                                }`}
                              >
                                {profLevel === 2 ? '2' : profLevel === 1 ? '✓' : ''}
                              </button>

                              <span className="text-xs text-slate-200 flex-1 ml-2 truncate">
                                {sk.label}
                              </span>

                              <button
                                onClick={() => onRoll(`Навык: ${sk.label}`, `1d20${formatMod(total)}`)}
                                className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 font-mono text-xs font-bold text-amber-400 hover:border-amber-500 ml-2"
                              >
                                {formatMod(total)}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="px-2.5 py-1 text-[11px] text-slate-500 italic">
                        Нет привязанных навыков
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            <div className="bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-3.5 space-y-2 shadow-md">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400">
                <Eye className="w-3.5 h-3.5 shrink-0" />
                <span>Пассивные чувства</span>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-slate-950/90 border border-slate-800/90">
                  <span className="text-slate-200 font-medium">Пассивная Мудрость (Внимательность)</span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 border border-amber-500/35 font-mono text-sm font-extrabold text-amber-400">
                    {passivePerception}
                  </span>
                </div>

                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-slate-950/90 border border-slate-800/90">
                  <span className="text-slate-200 font-medium">Пассивная Мудрость (Проницательность)</span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 border border-amber-500/35 font-mono text-sm font-extrabold text-amber-400">
                    {passiveInsight}
                  </span>
                </div>

                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-slate-950/90 border border-slate-800/90">
                  <span className="text-slate-200 font-medium">Пассивный Интеллект (Анализ)</span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 border border-amber-500/35 font-mono text-sm font-extrabold text-amber-400">
                    {passiveInvestigation}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-slate-900/5 backdrop-blur-xl border border-emerald-500/35 rounded-2xl p-3.5 space-y-2 shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
                  <Navigation className="w-3.5 h-3.5 shrink-0" />
                  <span>Прыжки (от Силы {strScore})</span>
                </div>
                <span className="text-[10px] text-slate-500">Правила D&D 5e</span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="px-3 py-2 rounded-xl bg-slate-950/90 border border-slate-800/90 space-y-1">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                    Прыжок в длину
                  </span>
                  <div className="flex items-baseline justify-between">
                    <span className="text-slate-400 text-[11px]">С разбегом (10 фт):</span>
                    <span className="font-mono font-extrabold text-emerald-300 text-sm">
                      {longJumpRunning} фт.
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-slate-500 text-[11px]">С места:</span>
                    <span className="font-mono font-bold text-slate-300 text-xs">
                      {longJumpStanding} фт.
                    </span>
                  </div>
                </div>

                <div className="px-3 py-2 rounded-xl bg-slate-950/90 border border-slate-800/90 space-y-1">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                    Прыжок в высоту
                  </span>
                  <div className="flex items-baseline justify-between">
                    <span className="text-slate-400 text-[11px]">С разбегом (10 фт):</span>
                    <span className="font-mono font-extrabold text-sky-300 text-sm">
                      {highJumpRunning} фт.
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-slate-500 text-[11px]">С места:</span>
                    <span className="font-mono font-bold text-slate-300 text-xs">
                      {highJumpStanding} фт.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-xl p-2.5 flex flex-col items-center">
                  <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400">
                    <Shield className="w-3.5 h-3.5 text-sky-400" />
                    <span>КД</span>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={activeChar.ac ?? ''}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/\D/g, '');
                      onUpdateChar({ ac: raw === '' ? '' : parseInt(raw, 10) });
                    }}
                    onBlur={() => {
                      if (activeChar.ac === '') onUpdateChar({ ac: 10 });
                    }}
                    className="w-14 mt-1 text-center text-lg font-extrabold bg-slate-950 border border-slate-800 rounded-lg py-0.5 text-sky-300 font-mono focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div className="bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-xl p-2.5 flex flex-col items-center">
                  <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400">
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    <span>Инициатива</span>
                  </div>
                  <button
                    onClick={() => {
                      const initTotal =
                        getModifier(activeChar.stats?.dex) + (Number(activeChar.initiativeBonus) || 0);
                      onRoll('Инициатива', `1d20${formatMod(initTotal)}`);
                    }}
                    className="mt-1 text-lg font-extrabold text-amber-400 hover:scale-105 transition-transform font-mono py-0.5"
                    title="Бросить инициативу"
                  >
                    {formatMod(
                      getModifier(activeChar.stats?.dex) + (Number(activeChar.initiativeBonus) || 0)
                    )}
                  </button>
                </div>

                <div className="bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-xl p-2.5 flex flex-col items-center">
                  <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400">
                    <Navigation className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Скорость</span>
                  </div>
                  <div className="flex items-center gap-1 mt-1">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={activeChar.speed ?? ''}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/\D/g, '');
                        onUpdateChar({ speed: raw === '' ? '' : parseInt(raw, 10) });
                      }}
                      onBlur={() => {
                        if (activeChar.speed === '') onUpdateChar({ speed: 30 });
                      }}
                      className="w-14 text-center text-lg font-extrabold bg-slate-950 border border-slate-800 rounded-lg py-0.5 text-emerald-300 font-mono focus:outline-none focus:border-emerald-500"
                    />
                    <span className="text-[10px] text-slate-500">фт.</span>
                  </div>
                </div>

                <div className="bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-xl p-2.5 flex flex-col items-center">
                  <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400">
                    <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                    <span>Владение</span>
                  </div>
                  <button
                    onClick={() => onRoll('Проверка с бонусом владения', `1d20${formatMod(profBonus)}`)}
                    className="mt-1 text-lg font-extrabold text-purple-300 hover:scale-105 transition-transform font-mono py-0.5"
                    title={`Автоматически от уровня ${activeChar.level || 1} (нажмите для броска 1d20${formatMod(profBonus)})`}
                  >
                    {formatMod(profBonus)}
                  </button>
                </div>
              </div>

              <div
                className={`rounded-xl px-3.5 py-2 border flex items-center justify-between gap-2 transition-all ${
                  activeChar.inspiration
                    ? 'bg-amber-950/35 border-amber-500/50 shadow-sm shadow-amber-500/10'
                    : 'bg-slate-900 border-slate-800'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onUpdateChar({ inspiration: !activeChar.inspiration })}
                  className="flex items-center gap-2.5 text-left group"
                >
                  <div
                    className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-all ${
                      activeChar.inspiration
                        ? 'bg-amber-500 border-amber-300 text-slate-950 shadow-sm shadow-amber-500/40'
                        : 'bg-slate-950 border-slate-700 text-slate-600 group-hover:border-amber-500/50'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span
                      className={`text-xs font-bold block leading-tight ${
                        activeChar.inspiration ? 'text-amber-300' : 'text-slate-300'
                      }`}
                    >
                      Вдохновение
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {activeChar.inspiration
                        ? 'Активно — даёт преимущество на один бросок атаки, спасбросок или проверку характеристики'
                        : 'Нажмите, чтобы отметить получение вдохновения'}
                    </span>
                  </div>
                </button>
              </div>
            </div>

            <div className="bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-4 space-y-3">
              {(() => {
                const curHpNum = Number(activeChar.hpCurrent) || 0;
                const maxHpNum = Math.max(1, Number(activeChar.hpMax) || 1);
                const hpRatio = Math.max(0, Math.min(1, curHpNum / maxHpNum));
                const hpTheme =
                  hpRatio > 0.66
                    ? {
                        iconWrap: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400',
                        input: 'border-emerald-500/45 text-emerald-300 focus:border-emerald-400'
                      }
                    : hpRatio > 0.33
                    ? {
                        iconWrap: 'bg-amber-500/15 border-amber-500/35 text-amber-400',
                        input: 'border-amber-500/45 text-amber-300 focus:border-amber-400'
                      }
                    : {
                        iconWrap: 'bg-rose-500/15 border-rose-500/35 text-rose-400',
                        input: 'border-rose-500/45 text-rose-300 focus:border-rose-400'
                      };

                return (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${hpTheme.iconWrap}`}
                      >
                        <Heart className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
                          Пункты Здоровья (Хиты)
                        </span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={activeChar.hpCurrent ?? ''}
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => {
                              const raw = e.target.value.replace(/\D/g, '');
                              onUpdateChar({ hpCurrent: raw === '' ? '' : parseInt(raw, 10) });
                            }}
                            onBlur={() => {
                              if (activeChar.hpCurrent === '') onUpdateChar({ hpCurrent: 0 });
                            }}
                            className={`w-16 px-2 py-0.5 rounded-lg bg-slate-950 border text-lg font-extrabold font-mono text-center focus:outline-none transition-colors ${hpTheme.input}`}
                            title="Текущие хиты"
                          />
                          <span className="text-slate-500 font-bold">/</span>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={activeChar.hpMax ?? ''}
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => {
                              const raw = e.target.value.replace(/\D/g, '');
                              onUpdateChar({ hpMax: raw === '' ? '' : Math.max(1, parseInt(raw, 10)) });
                            }}
                            onBlur={() => {
                              if (!activeChar.hpMax) onUpdateChar({ hpMax: 1 });
                            }}
                            className="w-16 px-2 py-0.5 rounded-lg bg-slate-950 border border-slate-800 text-base font-bold text-slate-300 font-mono text-center focus:outline-none focus:border-amber-500"
                            title="Максимум хитов"
                          />
                        </div>
                      </div>

                      <div className="pl-3 border-l border-slate-800">
                        <span className="text-[11px] uppercase tracking-wider text-sky-400 block">
                          Врем. хиты
                        </span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={activeChar.hpTemp ?? ''}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => {
                            const raw = e.target.value.replace(/\D/g, '');
                            onUpdateChar({ hpTemp: raw === '' ? '' : Math.max(0, parseInt(raw, 10)) });
                          }}
                          onBlur={() => {
                            if (activeChar.hpTemp === '') onUpdateChar({ hpTemp: 0 });
                          }}
                          className="w-16 mt-0.5 px-2 py-0.5 rounded-lg bg-slate-950 border border-sky-500/40 text-base font-extrabold text-sky-300 font-mono text-center focus:outline-none focus:border-sky-400"
                          title="Временные хиты (снимаются первыми при получении урона)"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      {[-5, -1, +1, +5].map((delta) => (
                        <button
                          key={delta}
                          onClick={() => {
                            let curHp = activeChar.hpCurrent || 0;
                            let tempHp = activeChar.hpTemp || 0;
                            if (delta < 0) {
                              let dmg = Math.abs(delta);
                              if (tempHp > 0) {
                                const absorbed = Math.min(tempHp, dmg);
                                tempHp -= absorbed;
                                dmg -= absorbed;
                              }
                              curHp = Math.max(0, curHp - dmg);
                            } else {
                              curHp = Math.min(activeChar.hpMax, curHp + delta);
                            }
                            onUpdateChar({ hpCurrent: curHp, hpTemp: tempHp });
                          }}
                          className={`px-2.5 py-1 rounded-lg font-mono text-xs font-bold border transition-all ${
                            delta < 0
                              ? 'bg-rose-950/60 border-rose-500/40 text-rose-300 hover:bg-rose-900/60'
                              : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/60'
                          }`}
                        >
                          {delta > 0 ? `+${delta}` : delta}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}

              <div className="pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">Кости хитов:</span>
                  <input
                    type="text"
                    value={activeChar.hitDice || '1к8'}
                    onChange={(e) => onUpdateChar({ hitDice: e.target.value })}
                    className="w-16 px-2 py-0.5 rounded-lg bg-slate-950 border border-slate-800 font-mono text-center"
                  />
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <span className="text-emerald-400 font-semibold">Успехи:</span>
                    {[1, 2, 3].map((n) => (
                      <button
                        key={n}
                        onClick={() =>
                          onUpdateChar({
                            deathSaves: {
                              ...activeChar.deathSaves,
                              successes: activeChar.deathSaves?.successes === n ? n - 1 : n
                            }
                          })
                        }
                        className={`w-3.5 h-3.5 rounded-full border ${
                          (activeChar.deathSaves?.successes || 0) >= n
                            ? 'bg-emerald-500 border-emerald-300'
                            : 'border-slate-600'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-rose-400 font-semibold">Провалы:</span>
                    {[1, 2, 3].map((n) => (
                      <button
                        key={n}
                        onClick={() =>
                          onUpdateChar({
                            deathSaves: {
                              ...activeChar.deathSaves,
                              failures: activeChar.deathSaves?.failures === n ? n - 1 : n
                            }
                          })
                        }
                        className={`w-3.5 h-3.5 rounded-full border ${
                          (activeChar.deathSaves?.failures || 0) >= n
                            ? 'bg-rose-500 border-rose-300'
                            : 'border-slate-600'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-amber-400" /> Ресурсы Класса
                </h3>

                <button
                  type="button"
                  onClick={() => setShowAddResource((prev) => !prev)}
                  className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500 hover:text-slate-950 border border-amber-500/40 text-amber-300 font-bold text-[11px] flex items-center gap-1 transition-all"
                >
                  <Plus className="w-3 h-3" /> Добавить
                </button>
              </div>

              {showAddResource && (
                <form
                  onSubmit={handleAddResource}
                  className="bg-slate-950/90 border border-amber-500/40 rounded-xl p-2.5 space-y-2"
                >
                  <div className="flex flex-wrap gap-1">
                    {CLASS_RESOURCE_PRESETS.map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() =>
                          setNewResource({
                            name: preset.name,
                            max: preset.max,
                            resetOn: preset.resetOn
                          })
                        }
                        className="px-2 py-0.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/40 text-[10px] text-slate-300 transition-colors"
                      >
                        {preset.name} ({preset.max})
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 items-center">
                    <input
                      type="text"
                      required
                      placeholder="Название (Ярость, Очки Ки...)"
                      value={newResource.name}
                      onChange={(e) => setNewResource({ ...newResource, name: e.target.value })}
                      className="sm:col-span-5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                    />
                    <div className="sm:col-span-2 flex items-center gap-1 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1">
                      <span className="text-[10px] text-slate-400">Макс:</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={newResource.max}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/\D/g, '');
                          setNewResource({
                            ...newResource,
                            max: raw === '' ? '' : Math.max(1, Math.min(999, parseInt(raw, 10)))
                          });
                        }}
                        onBlur={() => {
                          if (!newResource.max) setNewResource({ ...newResource, max: 1 });
                        }}
                        className="w-full bg-transparent text-xs font-mono font-bold text-amber-300 text-center focus:outline-none"
                      />
                    </div>
                    <select
                      value={newResource.resetOn}
                      onChange={(e) => setNewResource({ ...newResource, resetOn: e.target.value })}
                      className="sm:col-span-3 px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                    >
                      <option value="short">Короткий отдых</option>
                      <option value="long">Долгий отдых</option>
                      <option value="manual">Вручную</option>
                    </select>
                    <button
                      type="submit"
                      className="sm:col-span-2 py-1 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors"
                    >
                      Создать
                    </button>
                  </div>
                </form>
              )}

              {classResourcesList.length === 0 ? (
                <div className="text-center py-2.5 px-3 rounded-xl bg-slate-950/60 border border-dashed border-slate-800 text-[11px] text-slate-500">
                  Нет счётчиков ресурсов. Нажмите «Добавить» для отслеживания Ярости, Ки или зарядов.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {classResourcesList.map((res) => {
                    const cur = Math.max(0, Number(res.current) || 0);
                    const max = Math.max(1, Number(res.max) || 1);
                    const isShort = res.resetOn === 'short';
                    const isLong = res.resetOn === 'long';
                    const showPips = max <= 8;

                    return (
                      <div
                        key={res.id}
                        className="bg-slate-950/90 border border-slate-800 hover:border-amber-500/35 rounded-xl px-2.5 py-2 flex flex-col gap-1.5 transition-all"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-bold text-xs text-slate-100 truncate">
                              {res.name}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const order = ['short', 'long', 'manual'];
                                const nextMode =
                                  order[(order.indexOf(res.resetOn || 'short') + 1) % order.length];
                                handleUpdateResource(res.id, { resetOn: nextMode });
                              }}
                              title="Нажмите, чтобы сменить условие восстановления на отдыхе"
                              className={`shrink-0 px-1.5 py-0.2 rounded border text-[9px] font-semibold transition-colors ${
                                isShort
                                  ? 'bg-teal-950/70 border-teal-500/40 text-teal-300'
                                  : isLong
                                  ? 'bg-indigo-950/70 border-indigo-500/40 text-indigo-300'
                                  : 'bg-slate-900 border-slate-700 text-slate-400'
                              }`}
                            >
                              {isShort ? '↻ Кор.' : isLong ? '☾ Долг.' : '• Ручн.'}
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemoveResource(res.id)}
                            className="p-0.5 text-slate-600 hover:text-rose-400 transition-colors shrink-0"
                            title="Удалить счётчик ресурса"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          {showPips ? (
                            <div className="flex items-center gap-1 flex-wrap">
                              {Array.from({ length: max }).map((_, idx) => {
                                const filled = idx < cur;
                                return (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => {
                                      const nextCur = idx < cur ? idx : idx + 1;
                                      handleUpdateResource(res.id, { current: nextCur });
                                    }}
                                    title={
                                      filled
                                        ? 'Заряд доступен (нажмите, чтобы потратить)'
                                        : 'Заряд потрачен (нажмите, чтобы восстановить)'
                                    }
                                    className={`w-3.5 h-3.5 rounded-full border transition-all ${
                                      filled
                                        ? isShort
                                          ? 'bg-teal-400 border-teal-200 shadow-sm shadow-teal-400/40'
                                          : 'bg-amber-400 border-amber-200 shadow-sm shadow-amber-400/40'
                                        : 'bg-slate-900 border-slate-600 hover:border-slate-400'
                                    }`}
                                  />
                                );
                              })}
                            </div>
                          ) : (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleUpdateResource(res.id, { current: cur - 1 })}
                                className="px-1.5 py-0.2 rounded bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-rose-300 font-mono text-[11px] font-bold"
                              >
                                −1
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateResource(res.id, { current: cur + 1 })}
                                className="px-1.5 py-0.2 rounded bg-emerald-950/60 hover:bg-emerald-900/70 border border-emerald-500/40 text-emerald-300 font-mono text-[11px] font-bold"
                              >
                                +1
                              </button>
                            </div>
                          )}

                          <div className="flex items-center gap-0.5 font-mono text-[11px] shrink-0">
                            <input
                              type="text"
                              inputMode="numeric"
                              value={cur}
                              onFocus={(e) => e.target.select()}
                              onChange={(e) => {
                                const raw = e.target.value.replace(/\D/g, '');
                                handleUpdateResource(res.id, {
                                  current: raw === '' ? 0 : parseInt(raw, 10)
                                });
                              }}
                              className="w-8 py-0.2 rounded bg-slate-900 border border-slate-700 text-center font-bold text-amber-300 focus:outline-none focus:border-amber-500"
                              title="Текущий запас"
                            />
                            <span className="text-slate-500">/</span>
                            <input
                              type="text"
                              inputMode="numeric"
                              value={max}
                              onFocus={(e) => e.target.select()}
                              onChange={(e) => {
                                const raw = e.target.value.replace(/\D/g, '');
                                if (raw !== '') {
                                  handleUpdateResource(res.id, {
                                    max: Math.max(1, Math.min(999, parseInt(raw, 10)))
                                  });
                                }
                              }}
                              className="w-8 py-0.2 rounded bg-slate-900 border border-slate-700 text-center text-slate-300 focus:outline-none focus:border-amber-500"
                              title="Максимум зарядов"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-5 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <Sword className="w-4 h-4" /> Атаки и Боевые Действия
              </h3>

              <div className="space-y-2">
                {(activeChar.attacks || []).map((atk) =>
                  editingAttackId === atk.id ? (
                    <form
                      key={atk.id}
                      onSubmit={saveEditAttack}
                      className="bg-slate-950 border border-amber-500/50 rounded-xl p-2.5 space-y-2"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                        <input
                          type="text"
                          required
                          placeholder="Название"
                          value={editingAttackData.name}
                          onChange={(e) =>
                            setEditingAttackData({ ...editingAttackData, name: e.target.value })
                          }
                          className="sm:col-span-2 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-amber-200 focus:outline-none focus:border-amber-500"
                        />
                        <div ref={editDamageTypeRef} className="relative sm:col-span-2">
                          <button
                            type="button"
                            onClick={() => setEditDamageTypeOpen((prev) => !prev)}
                            className="w-full px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-amber-500/50 text-xs text-slate-200 flex items-center justify-between gap-1.5 transition-colors"
                          >
                            <span className="truncate">{editingAttackData.type || 'Рубящий'}</span>
                            <svg
                              className={`w-3.5 h-3.5 text-amber-400 shrink-0 transition-transform ${
                                editDamageTypeOpen ? 'rotate-180' : ''
                              }`}
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <polyline points="6 9 12 15 18 9" />
                            </svg>
                          </button>
                          {editDamageTypeOpen && (
                            <div className="absolute left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-slate-900/95 backdrop-blur-xl border border-amber-500/40 rounded-xl p-1 shadow-2xl z-30 space-y-0.5">
                              {DAMAGE_TYPES.map((dmgType) => {
                                const selected = (editingAttackData.type || 'Рубящий') === dmgType;
                                return (
                                  <button
                                    key={dmgType}
                                    type="button"
                                    onClick={() => {
                                      setEditingAttackData({ ...editingAttackData, type: dmgType });
                                      setEditDamageTypeOpen(false);
                                    }}
                                    className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center justify-between transition-colors ${
                                      selected
                                        ? 'bg-amber-500/20 text-amber-300 font-bold'
                                        : 'text-slate-300 hover:bg-slate-800'
                                    }`}
                                  >
                                    <span>{dmgType}</span>
                                    {selected && <Check className="w-3.5 h-3.5 text-amber-400" />}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1">
                            <span className="text-[10px] text-slate-400">Попадание:</span>
                            <input
                              type="text"
                              placeholder="+5"
                              value={editingAttackData.bonus}
                              onChange={(e) =>
                                setEditingAttackData({ ...editingAttackData, bonus: e.target.value })
                              }
                              className="w-16 px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-center text-amber-300 focus:outline-none focus:border-amber-500"
                            />
                          </div>
                          <div className="flex items-center gap-1">
                            <span className="text-[10px] text-slate-400">Урон:</span>
                            <input
                              type="text"
                              placeholder="1d8+3"
                              value={editingAttackData.damage}
                              onChange={(e) =>
                                setEditingAttackData({ ...editingAttackData, damage: e.target.value })
                              }
                              className="w-20 px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-center text-rose-300 focus:outline-none focus:border-amber-500"
                            />
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingAttackId(null)}
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
                          >
                            Отмена
                          </button>
                          <button
                            type="submit"
                            className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" /> Сохранить
                          </button>
                        </div>
                      </div>
                    </form>
                  ) : (
                    <div
                      key={atk.id}
                      className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-xl p-2.5"
                    >
                      <div className="font-semibold text-sm text-slate-200 min-w-[120px]">
                        {atk.name}
                        <span className="block text-[10px] text-slate-500">{atk.type}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => onRoll(`Атака: ${atk.name}`, `1d20${atk.bonus}`)}
                          className="px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 font-mono text-xs font-bold hover:bg-amber-500 hover:text-slate-950 transition-colors"
                        >
                          Попадание {atk.bonus}
                        </button>

                        <button
                          onClick={() => onRoll(`Урон: ${atk.name}`, atk.damage)}
                          className="px-3 py-1 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 font-mono text-xs font-bold hover:bg-rose-500 hover:text-white transition-colors"
                        >
                          Урон {atk.damage}
                        </button>

                        <button
                          onClick={() => startEditAttack(atk)}
                          className="p-1 text-slate-500 hover:text-amber-400"
                          title="Редактировать атаку"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => removeAttack(atk.id)}
                          className="p-1 text-slate-500 hover:text-rose-400"
                          title="Удалить атаку"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )
                )}
              </div>

              <form onSubmit={addAttack} className="grid grid-cols-2 sm:grid-cols-6 gap-2 pt-2">
                <input
                  type="text"
                  placeholder="Оружие / Заговор"
                  value={newAttack.name}
                  onChange={(e) => setNewAttack({ ...newAttack, name: e.target.value })}
                  className="col-span-2 px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-amber-500"
                />
                <div ref={addDamageTypeRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setAddDamageTypeOpen((prev) => !prev)}
                    className="w-full px-2.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 hover:border-amber-500/50 text-xs text-slate-200 flex items-center justify-between gap-1 transition-colors"
                    title="Выберите тип урона"
                  >
                    <span className="truncate">{newAttack.type || 'Рубящий'}</span>
                    <svg
                      className={`w-3.5 h-3.5 text-amber-400 shrink-0 transition-transform ${
                        addDamageTypeOpen ? 'rotate-180' : ''
                      }`}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </button>
                  {addDamageTypeOpen && (
                    <div className="absolute left-0 min-w-[165px] mt-1.5 max-h-52 overflow-y-auto bg-slate-900/95 backdrop-blur-xl border border-amber-500/40 rounded-xl p-1 shadow-2xl z-30 space-y-0.5">
                      {DAMAGE_TYPES.map((dmgType) => {
                        const selected = (newAttack.type || 'Рубящий') === dmgType;
                        return (
                          <button
                            key={dmgType}
                            type="button"
                            onClick={() => {
                              setNewAttack({ ...newAttack, type: dmgType });
                              setAddDamageTypeOpen(false);
                            }}
                            className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center justify-between transition-colors ${
                              selected
                                ? 'bg-amber-500/20 text-amber-300 font-bold'
                                : 'text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            <span>{dmgType}</span>
                            {selected && <Check className="w-3.5 h-3.5 text-amber-400" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
                <input
                  type="text"
                  placeholder="+5"
                  value={newAttack.bonus}
                  onChange={(e) => setNewAttack({ ...newAttack, bonus: e.target.value })}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-center focus:outline-none focus:border-amber-500"
                />
                <input
                  type="text"
                  placeholder="1d8+3"
                  value={newAttack.damage}
                  onChange={(e) => setNewAttack({ ...newAttack, damage: e.target.value })}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-center focus:outline-none focus:border-amber-500"
                />
                <button
                  type="submit"
                  className="col-span-2 sm:col-span-1 px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs hover:bg-amber-400"
                >
                  + Добавить
                </button>
              </form>
            </div>

            <div className="space-y-4">
              <div className="bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                    <Backpack className="w-4 h-4" /> Кошель и Монеты
                  </h4>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
                    <span className="text-slate-100 font-bold">ПМ:</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={activeChar.currency?.pp ?? ''}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/\D/g, '');
                        onUpdateChar({
                          currency: { ...activeChar.currency, pp: raw === '' ? '' : parseInt(raw, 10) }
                        });
                      }}
                      onBlur={() => {
                        if (activeChar.currency?.pp === '') {
                          onUpdateChar({ currency: { ...activeChar.currency, pp: 0 } });
                        }
                      }}
                      className="w-14 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-center focus:outline-none focus:border-amber-500"
                    />
                    <span className="text-amber-400 font-bold">ЗМ:</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={activeChar.currency?.gp ?? ''}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/\D/g, '');
                        onUpdateChar({
                          currency: { ...activeChar.currency, gp: raw === '' ? '' : parseInt(raw, 10) }
                        });
                      }}
                      onBlur={() => {
                        if (activeChar.currency?.gp === '') {
                          onUpdateChar({ currency: { ...activeChar.currency, gp: 0 } });
                        }
                      }}
                      className="w-14 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-center focus:outline-none focus:border-amber-500"
                    />
                    <span className="text-slate-300 font-bold">СМ:</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={activeChar.currency?.sp ?? ''}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/\D/g, '');
                        onUpdateChar({
                          currency: { ...activeChar.currency, sp: raw === '' ? '' : parseInt(raw, 10) }
                        });
                      }}
                      onBlur={() => {
                        if (activeChar.currency?.sp === '') {
                          onUpdateChar({ currency: { ...activeChar.currency, sp: 0 } });
                        }
                      }}
                      className="w-14 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-center focus:outline-none focus:border-amber-500"
                    />
                    <span className="text-orange-400 font-bold">ММ:</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={activeChar.currency?.cp ?? ''}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/\D/g, '');
                        onUpdateChar({
                          currency: { ...activeChar.currency, cp: raw === '' ? '' : parseInt(raw, 10) }
                        });
                      }}
                      onBlur={() => {
                        if (activeChar.currency?.cp === '') {
                          onUpdateChar({ currency: { ...activeChar.currency, cp: 0 } });
                        }
                      }}
                      className="w-14 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-center focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                    <Backpack className="w-4 h-4" /> Снаряжение и Инвентарь
                  </h4>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative group flex flex-col items-center">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                        Грузоподъёмность
                      </span>
                      <div className="px-3 py-1 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs font-bold text-slate-200">
                        {carryCapacity} / {pushDragLift} фунт.
                      </div>
                      <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-full mb-1.5 right-0 z-20 whitespace-nowrap bg-slate-100 text-slate-900 rounded-xl px-3 py-2 text-xs shadow-xl border border-slate-300">
                        <div>
                          Еды в день: <strong>{dailyFoodWater.food}</strong>
                        </div>
                        <div>
                          Воды в день: <strong>{dailyFoodWater.water}</strong>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-center">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                        Размер
                      </label>
                      <select
                        value={creatureSize}
                        onChange={(e) => onUpdateChar({ size: e.target.value })}
                        className="px-3 py-1 rounded-xl bg-slate-950 border border-slate-800 text-xs font-semibold text-slate-200 focus:outline-none focus:border-amber-500"
                      >
                        <option value="Крошечный">Крошечный</option>
                        <option value="Маленький">Маленький</option>
                        <option value="Средний">Средний</option>
                        <option value="Большой">Большой</option>
                        <option value="Огромный">Огромный</option>
                      </select>
                    </div>
                  </div>
                </div>
                <RichCharacterTextBlock
                  value={activeChar.equipment || ''}
                  onChange={(val) => onUpdateChar({ equipment: val })}
                  placeholder="Перечислите доспехи, оружие, зелья, магические предметы и походное снаряжение..."
                  minHeight={150}
                />
              </div>

              <div className="bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-5 space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" /> Способности и Умения
                </h4>
                <RichCharacterTextBlock
                  value={activeChar.features || ''}
                  onChange={(val) => onUpdateChar({ features: val })}
                  placeholder="Опишите расовые особенности, классовые способности и умения архетипа..."
                  minHeight={150}
                />
              </div>

              <div className="bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-5 space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-purple-400" /> Черты
                </h4>
                <RichCharacterTextBlock
                  value={activeChar.feats || ''}
                  onChange={(val) => onUpdateChar({ feats: val })}
                  placeholder="Перечислите выбранные черты персонажа (Мастер больших двуручных, Бдительный, Боевой заклинатель...)"
                  minHeight={130}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

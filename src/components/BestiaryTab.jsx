import { useState, useMemo } from 'react';
import { collection, doc, updateDoc, deleteDoc, addDoc } from 'firebase/firestore';
import { X, Skull, Edit3, Plus, Trash2, Upload, Search, Crown, Wand2 } from 'lucide-react';
import { db, appId } from '../firebase.js';
import { ABILITIES } from '../constants/dnd.js';
import { compressImageFile, getModifier, formatMod, createUniqueId, getNowTimestamp } from '../utils/dndHelpers.js';
import DiceFormulaText from './DiceFormulaText.jsx';
import { MonsterLegendaryActionsEditor, MonsterSpellsEditor } from './BestiaryExtrasEditor.jsx';

const EMPTY_SPELLCASTING = {
  enabled: false,
  ability: 'int',
  saveDc: 13,
  attackBonus: '+5',
  slots: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 },
  note: ''
};

const SPELL_ABILITY_LABELS = {
  int: 'Интеллект',
  wis: 'Мудрость',
  cha: 'Харизма'
};

export default function BestiaryTab({
  user,
  campaignCode,
  bestiaryEntries,
  onRoll,
  showToast
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMonsterId, setSelectedMonsterId] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [newAction, setNewAction] = useState({
    name: '',
    bonus: '+4',
    damage: '1d6+2',
    desc: ''
  });

  const [form, setForm] = useState({
    name: '',
    creatureType: 'Гуманоид',
    size: 'Средний',
    cr: '1/4',
    ac: 12,
    hp: 11,
    hpFormula: '',
    speed: '30 фт.',
    avatar: '',
    stats: { str: 10, dex: 12, con: 10, int: 10, wis: 10, cha: 10 },
    skills: '',
    resistances: '',
    senses: '',
    languages: 'Общий',
    traits: '',
    actions: [{ id: 'act_1', name: 'Атака оружием', bonus: '+4', damage: '1d6+2', desc: '' }],
    legendaryActionsMax: 0,
    legendaryActionsNote: '',
    legendaryActions: [],
    spellcasting: { ...EMPTY_SPELLCASTING },
    spells: []
  });

  const filteredMonsters = useMemo(() => {
    if (!searchQuery.trim()) return bestiaryEntries;
    const q = searchQuery.toLowerCase();
    return bestiaryEntries.filter(
      (m) =>
        m.name?.toLowerCase().includes(q) ||
        (m.creatureType || m.type || '')?.toLowerCase().includes(q) ||
        String(m.cr || '').toLowerCase().includes(q)
    );
  }, [bestiaryEntries, searchQuery]);

  const selectedMonster =
    filteredMonsters.find((m) => m.id === selectedMonsterId) ||
    filteredMonsters[0] ||
    null;
  const activeSelectedMonsterId = selectedMonster?.id || '';

  const openCreateForm = () => {
    setEditingId(null);
    setNewAction({ name: '', bonus: '+4', damage: '1d6+2', desc: '' });
    setForm({
      name: '',
      creatureType: 'Гуманоид',
      size: 'Средний',
      cr: '1/4',
      ac: 12,
      hp: 11,
      hpFormula: '',
      speed: '30 фт.',
      avatar: '',
      stats: { str: 10, dex: 12, con: 10, int: 10, wis: 10, cha: 10 },
      skills: '',
      resistances: '',
      senses: '',
      languages: 'Общий',
      traits: '',
      actions: [{ id: 'act_1', name: 'Атака оружием', bonus: '+4', damage: '1d6+2', desc: '' }],
      legendaryActionsMax: 0,
      legendaryActionsNote: '',
      legendaryActions: [],
      spellcasting: { ...EMPTY_SPELLCASTING, slots: { ...EMPTY_SPELLCASTING.slots } },
      spells: []
    });
    setIsEditing(true);
  };

  const openEditForm = (m) => {
    setEditingId(m.id);
    setNewAction({ name: '', bonus: '+4', damage: '1d6+2', desc: '' });
    setForm({
      name: m.name || '',
      creatureType: m.creatureType || m.type || 'Гуманоид',
      size: m.size || 'Средний',
      cr: m.cr || '1',
      ac: m.ac ?? 12,
      hp: m.hp ?? 15,
      hpFormula: m.hpFormula || '',
      speed: m.speed || '30 фт.',
      avatar: m.avatar || '',
      stats: m.stats || { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      skills: m.skills || '',
      resistances: m.resistances || '',
      senses: m.senses || '',
      languages: m.languages || '',
      traits: m.traits || '',
      actions: Array.isArray(m.actions) ? m.actions : [],
      legendaryActionsMax: Number(m.legendaryActionsMax) || 0,
      legendaryActionsNote: m.legendaryActionsNote || '',
      legendaryActions: Array.isArray(m.legendaryActions) ? m.legendaryActions : [],
      spellcasting: {
        ...EMPTY_SPELLCASTING,
        ...(m.spellcasting || {}),
        slots: { ...EMPTY_SPELLCASTING.slots, ...(m.spellcasting?.slots || {}) }
      },
      spells: Array.isArray(m.spells) ? m.spells : []
    });
    setIsEditing(true);
  };

  const handleAddActionToForm = () => {
    if (!newAction.name.trim()) return;
    const created = {
      id: createUniqueId('act'),
      name: newAction.name.trim(),
      bonus: newAction.bonus.trim() || '+0',
      damage: newAction.damage.trim() || '1d6',
      desc: newAction.desc.trim()
    };
    setForm((prev) => ({
      ...prev,
      actions: [...(prev.actions || []), created]
    }));
    setNewAction({ name: '', bonus: '+4', damage: '1d6+2', desc: '' });
  };

  const handleMonsterAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 360, 0.82);
      setForm((prev) => ({ ...prev, avatar: dataUrl }));
      showToast('Портрет существа загружен!');
    } catch {
      showToast('Не удалось обработать изображение.');
    }
  };

  const handleSaveMonster = async (e) => {
    e.preventDefault();
    if (!user || !form.name.trim()) return;
    const colRef = collection(db, 'artifacts', appId, 'public', 'data', `bestiary_${campaignCode}`);
    const payload = {
      ...form,
      ac: Number(form.ac) || 10,
      hp: Number(form.hp) || 1
    };
    if (editingId) {
      await updateDoc(doc(colRef, editingId), { ...payload, updatedAt: getNowTimestamp() });
      setSelectedMonsterId(editingId);
      showToast('Карточка существа обновлена');
    } else {
      const created = await addDoc(colRef, { ...payload, createdAt: getNowTimestamp() });
      setSelectedMonsterId(created.id);
      showToast('Существо добавлено в бестиарий!');
    }
    setIsEditing(false);
    setEditingId(null);
  };

  const handleDeleteMonster = async (id) => {
    if (!user) return;
    await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', `bestiary_${campaignCode}`, id));
    if (selectedMonsterId === id) setSelectedMonsterId('');
    showToast('Существо удалено из бестиария');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="ud-ornate lg:col-span-4 bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-4 space-y-3 shadow-xl">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-amber-400 flex items-center gap-2">
              <Skull className="w-5 h-5 text-rose-400" /> Бестиарий
            </h2>
          </div>

          <button
            onClick={openCreateForm}
            className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400 text-amber-300 font-bold text-xs flex items-center gap-1.5 shadow-md shadow-amber-500/15 transition-all"
          >
            <Plus className="w-4 h-4" /> Добавить
          </button>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Поиск..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="space-y-1.5 max-h-[600px] overflow-y-auto pr-1">
          {filteredMonsters.length === 0 ? (
            <div className="text-center py-10 px-3 border border-dashed border-slate-800 rounded-xl space-y-1.5">
              <p className="text-xs font-semibold text-slate-400">Список существ пуст</p>
              <p className="text-[11px] text-slate-500">
                Нажмите кнопку «Добавить» выше, чтобы создать монстра или противника.
              </p>
            </div>
          ) : (
            filteredMonsters.map((m) => {
              const isSelected = !isEditing && m.id === activeSelectedMonsterId;
              return (
                <button
                  key={m.id}
                  onClick={() => {
                    setIsEditing(false);
                    setSelectedMonsterId(m.id);
                  }}
                  className={`w-full text-left p-2.5 rounded-xl border flex items-center gap-3 transition-all ${
                    isSelected
                      ? 'bg-amber-500/15 border-amber-500 text-amber-100 shadow-sm'
                      : 'bg-slate-950/90 border-slate-800 hover:border-slate-700 text-slate-300'
                  }`}
                >
                  <div className="w-11 h-11 rounded-xl bg-slate-900 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                    {m.avatar ? (
                      <img src={m.avatar} alt={m.name} className="w-full h-full object-cover" />
                    ) : (
                      <Skull className="w-5 h-5 text-rose-400/70" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-sm truncate">{m.name}</div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {m.size} {m.creatureType} · ПО {m.cr || '1/4'}
                      {Number(m.legendaryActionsMax) > 0 && ' · лег.'}
                      {Array.isArray(m.spells) && m.spells.length > 0 && ' · магия'}
                    </div>
                  </div>
                  <div className="text-right font-mono text-[11px] shrink-0">
                    <div className="text-sky-400 font-bold">КД {m.ac}</div>
                    <div className="text-rose-400">HP {m.hp}</div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="lg:col-span-8">
        {isEditing ? (
          <form
            onSubmit={handleSaveMonster}
            className="ud-ornate bg-slate-900 border border-amber-500/40 rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold text-amber-400">
                {editingId ? 'Редактировать существо' : 'Новое существо в Бестиарии'}
              </h3>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 items-start">
              <div className="relative group shrink-0">
                <div className="w-28 h-28 rounded-2xl bg-slate-950 border-2 border-rose-500/50 overflow-hidden flex items-center justify-center">
                  {form.avatar ? (
                    <img src={form.avatar} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <Skull className="w-10 h-10 text-rose-500/40" />
                  )}
                </div>
                <label className="absolute inset-0 bg-black/65 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl flex flex-col items-center justify-center cursor-pointer text-xs font-bold text-amber-300">
                  <Upload className="w-4 h-4 mb-1" />
                  <span>Загрузить</span>
                  <input type="file" accept="image/*" onChange={handleMonsterAvatarUpload} className="hidden" />
                </label>
              </div>

              <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
                <div className="sm:col-span-2">
                  <label className="text-[11px] text-slate-400 block mb-1">
                    Название существа
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Напр. Совомедведь или Древний Красный Дракон"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm font-bold text-amber-300 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">
                    Опасность (ПО / CR)
                  </label>
                  <input
                    type="text"
                    placeholder="1/4, 2, 10..."
                    value={form.cr}
                    onChange={(e) => setForm({ ...form, cr: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">
                    Размер (влияет на токен)
                  </label>
                  <select
                    value={form.size}
                    onChange={(e) => setForm({ ...form, size: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs"
                  >
                    <option value="Крошечный">Крошечный (1×1)</option>
                    <option value="Маленький">Маленький (1×1)</option>
                    <option value="Средний">Средний (1×1)</option>
                    <option value="Большой">Большой (2×2)</option>
                    <option value="Огромный">Огромный (3×3)</option>
                    <option value="Громадный">Громадный (3×3)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">
                    Тип существа
                  </label>
                  <input
                    type="text"
                    placeholder="Зверь, Нежить, Дракон..."
                    value={form.creatureType}
                    onChange={(e) => setForm({ ...form, creatureType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs"
                  />
                </div>

                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">
                    URL картинки (необяз.)
                  </label>
                  <input
                    type="text"
                    placeholder="https://..."
                    value={form.avatar?.startsWith('data:') ? '' : form.avatar}
                    onChange={(e) => setForm({ ...form, avatar: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  Класс Доспеха (КД)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={form.ac}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setForm({ ...form, ac: e.target.value.replace(/\D/g, '') })}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-sm font-mono font-bold text-sky-300 focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  Хиты (HP)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={form.hp}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setForm({ ...form, hp: e.target.value.replace(/\D/g, '') })}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-sm font-mono font-bold text-rose-300 focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  Кости хитов
                </label>
                <input
                  type="text"
                  placeholder="7d10+21"
                  value={form.hpFormula}
                  onChange={(e) => setForm({ ...form, hpFormula: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  Скорость
                </label>
                <input
                  type="text"
                  placeholder="40 фт., полет 60 фт."
                  value={form.speed}
                  onChange={(e) => setForm({ ...form, speed: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {ABILITIES.map((ab) => {
                const val = form.stats?.[ab.key] ?? 10;
                return (
                  <div
                    key={ab.key}
                    className="bg-slate-950 border border-slate-800 rounded-xl p-2 text-center"
                  >
                    <span className="text-[10px] font-bold text-slate-400 block">
                      {ab.short}
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={val}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/\D/g, '');
                        setForm({
                          ...form,
                          stats: {
                            ...form.stats,
                            [ab.key]: raw === '' ? '' : Math.max(1, Math.min(30, parseInt(raw, 10)))
                          }
                        });
                      }}
                      onBlur={() => {
                        if (form.stats?.[ab.key] === '') {
                          setForm({ ...form, stats: { ...form.stats, [ab.key]: 10 } });
                        }
                      }}
                      className="w-full mt-1 py-1 rounded bg-slate-900 border border-slate-700 text-center font-mono text-sm font-bold text-amber-300 focus:outline-none focus:border-amber-500"
                    />
                    <span className="text-[10px] font-mono text-slate-500 mt-0.5 block">
                      ({formatMod(getModifier(val))})
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  Спасброски и Навыки
                </label>
                <input
                  type="text"
                  placeholder="Лов +5, Скрытность +6, Внимательность +4"
                  value={form.skills}
                  onChange={(e) => setForm({ ...form, skills: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  Сопротивления и Иммунитеты
                </label>
                <input
                  type="text"
                  placeholder="Устойчивость к огню; иммунитет к яду"
                  value={form.resistances}
                  onChange={(e) => setForm({ ...form, resistances: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Чувства</label>
                <input
                  type="text"
                  placeholder="Тёмное зрение 60 фт."
                  value={form.senses}
                  onChange={(e) => setForm({ ...form, senses: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Языки</label>
                <input
                  type="text"
                  placeholder="Общий, Драконий"
                  value={form.languages}
                  onChange={(e) => setForm({ ...form, languages: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] text-slate-400 block mb-1">
                Особые умения и пассивные черты
              </label>
              <textarea
                rows={3}
                placeholder="Опишите пассивные способности, регенерацию, сопротивление магии..."
                value={form.traits}
                onChange={(e) => setForm({ ...form, traits: e.target.value })}
                className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="space-y-2.5 bg-slate-950/70 border border-slate-800 rounded-xl p-3.5">
              <span className="text-xs font-bold text-rose-400 block">
                Действия и Атаки существа
              </span>

              {(form.actions || []).map((act) => (
                <div
                  key={act.id}
                  className="flex items-center justify-between gap-2 bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-lg px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-bold text-slate-200">{act.name}</span>{' '}
                    <span className="font-mono text-amber-400">({act.bonus})</span> —{' '}
                    <span className="font-mono text-rose-300">{act.damage}</span>
                    {act.desc && (
                      <p className="text-[11px] text-slate-400 mt-0.5">{act.desc}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, actions: form.actions.filter((a) => a.id !== act.id) })
                    }
                    className="text-slate-500 hover:text-rose-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1">
                <input
                  type="text"
                  placeholder="Название (Укус, Когти)"
                  value={newAction.name}
                  onChange={(e) => setNewAction({ ...newAction, name: e.target.value })}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs"
                />
                <input
                  type="text"
                  placeholder="Попадание (+5)"
                  value={newAction.bonus}
                  onChange={(e) => setNewAction({ ...newAction, bonus: e.target.value })}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-center"
                />
                <input
                  type="text"
                  placeholder="Урон (2d6+3)"
                  value={newAction.damage}
                  onChange={(e) => setNewAction({ ...newAction, damage: e.target.value })}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-center"
                />
                <button
                  type="button"
                  onClick={handleAddActionToForm}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs"
                >
                  + Действие
                </button>
              </div>
              <input
                type="text"
                placeholder="Описание эффекта атаки (например: цель должна пройти спасбросок Силы Сл 13...)"
                value={newAction.desc}
                onChange={(e) => setNewAction({ ...newAction, desc: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs"
              />
            </div>

            <MonsterLegendaryActionsEditor
              maxCount={form.legendaryActionsMax}
              note={form.legendaryActionsNote}
              actions={form.legendaryActions}
              onChangeMaxCount={(val) => setForm((p) => ({ ...p, legendaryActionsMax: val }))}
              onChangeNote={(val) => setForm((p) => ({ ...p, legendaryActionsNote: val }))}
              onChangeActions={(next) => setForm((p) => ({ ...p, legendaryActions: next }))}
            />

            <MonsterSpellsEditor
              spellcasting={form.spellcasting}
              spells={form.spells}
              onChangeSpellcasting={(next) => setForm((p) => ({ ...p, spellcasting: next }))}
              onChangeSpells={(next) => setForm((p) => ({ ...p, spells: next }))}
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-white"
              >
                Отмена
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400 text-amber-300 font-bold text-xs transition-colors"
              >
                Сохранить существо
              </button>
            </div>
          </form>
        ) : selectedMonster ? (
          <div className="ud-ornate bg-slate-900 border border-rose-500/30 rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xl">
            <div className="flex flex-col sm:flex-row gap-5 items-start justify-between border-b border-slate-800 pb-5">
              <div className="flex items-start gap-4">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-slate-950 border-2 border-rose-500/50 overflow-hidden flex items-center justify-center shrink-0 shadow-lg">
                  {selectedMonster.avatar ? (
                    <img
                      src={selectedMonster.avatar}
                      alt={selectedMonster.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Skull className="w-12 h-12 text-rose-500/40" />
                  )}
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-xl sm:text-2xl font-extrabold text-amber-300">
                      {selectedMonster.name}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-lg bg-rose-950/70 border border-rose-500/40 text-rose-300 font-mono text-xs font-bold">
                      ПО {selectedMonster.cr || '1/4'}
                    </span>
                  </div>
                  <p className="text-xs italic text-slate-400 mt-1">
                    {selectedMonster.size} {selectedMonster.creatureType}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 mt-3 text-xs">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-sky-300 font-mono font-bold">
                      КД: {selectedMonster.ac}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-rose-300 font-mono font-bold inline-flex items-center gap-1 flex-wrap">
                      <span>Хиты: {selectedMonster.hp}</span>
                      {selectedMonster.hpFormula && (
                        <span>
                          (
                          <DiceFormulaText
                            text={selectedMonster.hpFormula}
                            onRoll={onRoll}
                            rollLabel={`${selectedMonster.name}: Хиты`}
                          />
                          )
                        </span>
                      )}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-emerald-300">
                      Скорость: {selectedMonster.speed}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-start">
                <button
                  onClick={() => openEditForm(selectedMonster)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold flex items-center gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Изменить
                </button>
                <button
                  onClick={() => handleDeleteMonster(selectedMonster.id)}
                  className="p-2 rounded-xl bg-rose-950/50 hover:bg-rose-900/60 text-rose-300 border border-rose-500/30"
                  title="Удалить существо"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {ABILITIES.map((ab) => {
                const score = selectedMonster.stats?.[ab.key] ?? 10;
                const mod = getModifier(score);
                return (
                  <button
                    key={ab.key}
                    onClick={() =>
                      onRoll(`${selectedMonster.name} — ${ab.label}`, `1d20${formatMod(mod)}`)
                    }
                    className="bg-slate-950 hover:bg-slate-800/80 border border-slate-800 hover:border-amber-500/50 rounded-xl p-2.5 text-center transition-all"
                    title={`Бросить проверку: ${ab.label}`}
                  >
                    <span className="text-[10px] font-bold text-slate-400 block">
                      {ab.short}
                    </span>
                    <span className="text-lg font-extrabold text-amber-400 font-mono block my-0.5">
                      {formatMod(mod)}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">{score}</span>
                  </button>
                );
              })}
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-1.5 text-xs text-slate-300">
              {selectedMonster.skills && (
                <div>
                  <span className="font-bold text-amber-400">Навыки и спасброски:</span>{' '}
                  {selectedMonster.skills}
                </div>
              )}
              {selectedMonster.resistances && (
                <div>
                  <span className="font-bold text-amber-400">
                    Сопротивления / Иммунитеты:
                  </span>{' '}
                  {selectedMonster.resistances}
                </div>
              )}
              {selectedMonster.senses && (
                <div>
                  <span className="font-bold text-amber-400">Чувства:</span>{' '}
                  {selectedMonster.senses}
                </div>
              )}
              {selectedMonster.languages && (
                <div>
                  <span className="font-bold text-amber-400">Языки:</span>{' '}
                  {selectedMonster.languages}
                </div>
              )}
            </div>

            {selectedMonster.traits && (
              <div className="space-y-1.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 border-b border-slate-800 pb-1">
                  Особенности и Умения
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                  <DiceFormulaText
                    text={selectedMonster.traits}
                    onRoll={onRoll}
                    rollLabel={`${selectedMonster.name} — Умение`}
                  />
                </p>
              </div>
            )}

            <div className="space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-rose-400 border-b border-slate-800 pb-1">
                Действия
              </h4>
              {(selectedMonster.actions || []).length === 0 ? (
                <p className="text-xs text-slate-500">Действия не указаны.</p>
              ) : (
                <div className="space-y-2">
                  {selectedMonster.actions.map((act) => (
                    <div
                      key={act.id}
                      className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="space-y-0.5">
                        <div className="text-sm font-bold text-slate-100">{act.name}</div>
                        {act.desc && (
                          <p className="text-xs text-slate-400">
                            <DiceFormulaText
                              text={act.desc}
                              onRoll={onRoll}
                              rollLabel={`${selectedMonster.name}: ${act.name}`}
                            />
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {act.bonus && (
                          <button
                            onClick={() =>
                              onRoll(`${selectedMonster.name}: ${act.name} (Попадание)`, `1d20${act.bonus}`)
                            }
                            className="px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 hover:border-amber-400 hover:text-amber-200 font-mono text-xs font-bold transition-colors"
                          >
                            Попадание {act.bonus}
                          </button>
                        )}
                        {act.damage && (
                          <button
                            onClick={() =>
                              onRoll(`${selectedMonster.name}: ${act.name} (Урон)`, act.damage)
                            }
                            className="px-3 py-1 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 hover:bg-rose-500/30 hover:border-rose-400 hover:text-rose-200 font-mono text-xs font-bold transition-colors"
                          >
                            Урон {act.damage}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {Number(selectedMonster.legendaryActionsMax) > 0 && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/35 pb-1">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5" /> Легендарные действия
                  </h4>
                  <span className="font-mono text-[11px] text-amber-300">
                    {selectedMonster.legendaryActionsMax} за раунд
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {selectedMonster.legendaryActionsNote ||
                    `Существо может совершить ${selectedMonster.legendaryActionsMax} легендарных действия, выбирая из вариантов ниже. За один раз можно использовать только одно легендарное действие, и только в конце хода другого существа. Потраченные легендарные действия восстанавливаются в начале хода этого существа.`}
                </p>
                {(selectedMonster.legendaryActions || []).length > 0 && (
                  <div className="space-y-2">
                    {selectedMonster.legendaryActions.map((act) => (
                      <div
                        key={act.id}
                        className="bg-slate-950 border border-amber-500/30 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-amber-200">{act.name}</span>
                            <span className="text-[11px] font-mono text-amber-400/85">
                              ({act.cost || 1} {Number(act.cost) === 1 ? 'действие' : 'действия'})
                            </span>
                          </div>
                          {act.desc && (
                            <p className="text-xs text-slate-400">
                              <DiceFormulaText
                                text={act.desc}
                                onRoll={onRoll}
                                rollLabel={`${selectedMonster.name}: ${act.name}`}
                              />
                            </p>
                          )}
                        </div>
                        {(act.bonus || act.damage) && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            {act.bonus && (
                              <button
                                onClick={() =>
                                  onRoll(
                                    `${selectedMonster.name}: ${act.name} (Попадание)`,
                                    `1d20${String(act.bonus).startsWith('+') || String(act.bonus).startsWith('-') ? act.bonus : `+${act.bonus}`}`
                                  )
                                }
                                className="px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 font-mono text-xs font-bold transition-colors"
                              >
                                Попадание {act.bonus}
                              </button>
                            )}
                            {act.damage && (
                              <button
                                onClick={() =>
                                  onRoll(`${selectedMonster.name}: ${act.name} (Урон)`, act.damage)
                                }
                                className="px-3 py-1 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 hover:bg-rose-500/30 font-mono text-xs font-bold transition-colors"
                              >
                                Урон {act.damage}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {Array.isArray(selectedMonster.spells) && selectedMonster.spells.length > 0 && (() => {
              const sc = selectedMonster.spellcasting || EMPTY_SPELLCASTING;
              const activeSlots = [1, 2, 3, 4, 5, 6, 7, 8, 9]
                .map((lvl) => ({ lvl, max: Number(sc.slots?.[lvl]) || 0 }))
                .filter((x) => x.max > 0);
              return (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-purple-500/35 pb-1">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                      <Wand2 className="w-3.5 h-3.5" /> Заклинания
                    </h4>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300 font-mono">
                      <span>{SPELL_ABILITY_LABELS[sc.ability] || 'Интеллект'}</span>
                      <span>·</span>
                      <span className="text-purple-200 font-bold">Сл {sc.saveDc ?? 13}</span>
                      {sc.attackBonus && (
                        <>
                          <span>·</span>
                          <span className="text-amber-300 font-bold">Атака {sc.attackBonus}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {activeSlots.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                      <span className="font-semibold">Ячейки:</span>
                      {activeSlots.map((s) => (
                        <span key={s.lvl} className="font-mono text-purple-200">
                          {s.lvl} кр.: {s.max}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="space-y-2">
                    {selectedMonster.spells.map((sp) => (
                      <div
                        key={sp.id}
                        className="bg-slate-950 border border-purple-500/25 rounded-xl p-3 space-y-1.5"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-sm font-bold text-slate-100">{sp.name}</span>
                              <span className="text-[11px] text-slate-400">
                                · {Number(sp.level) === 0 ? 'Заговор' : `${sp.level} круг`}
                                {sp.school ? ` · ${sp.school}` : ''}
                                {sp.usageType === 'atWill'
                                  ? ' · неогр.'
                                  : sp.usageType === 'perDay'
                                  ? ` · ${sp.usesPerDay || 1}/д.`
                                  : ''}
                              </span>
                            </div>
                            {(sp.castingTime || sp.range || sp.duration) && (
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                {[sp.castingTime, sp.range, sp.duration].filter(Boolean).join(' · ')}
                              </div>
                            )}
                          </div>

                          {(sp.attackBonus || sp.damage) && (
                            <div className="flex items-center gap-1.5 shrink-0">
                              {sp.attackBonus && (
                                <button
                                  onClick={() =>
                                    onRoll(
                                      `${selectedMonster.name}: ${sp.name} (Атака)`,
                                      `1d20${String(sp.attackBonus).startsWith('+') || String(sp.attackBonus).startsWith('-') ? sp.attackBonus : `+${sp.attackBonus}`}`
                                    )
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 font-mono text-xs font-bold transition-colors"
                                >
                                  Атака {sp.attackBonus}
                                </button>
                              )}
                              {sp.damage && (
                                <button
                                  onClick={() =>
                                    onRoll(`${selectedMonster.name}: ${sp.name} (Урон)`, sp.damage)
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 hover:bg-rose-500/30 font-mono text-xs font-bold transition-colors"
                                >
                                  Урон {sp.damage}
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {sp.description && (
                          <p className="text-xs text-slate-400 leading-relaxed whitespace-pre-line">
                            <DiceFormulaText
                              text={sp.description}
                              onRoll={onRoll}
                              rollLabel={`${selectedMonster.name}: ${sp.name}`}
                            />
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        ) : (
          <div className="bg-slate-900/50 border border-dashed border-slate-800 rounded-2xl p-16 text-center space-y-2">
            <Skull className="w-12 h-12 text-slate-700 mx-auto" />
            <p className="text-sm font-semibold text-slate-400">
              Выберите существо из списка слева
            </p>
            <p className="text-xs text-slate-500">
              Или нажмите «Добавить», чтобы занести нового монстра, босса или NPC в Бестиарий кампании.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

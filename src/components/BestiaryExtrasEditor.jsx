import { useState, useMemo } from 'react';
import { Crown, Sparkles, Search, Plus, Trash2, BookOpen, Wand2, ChevronDown, ChevronUp } from 'lucide-react';
import { createUniqueId } from '../utils/dndHelpers.js';

const SPELL_LEVEL_LABELS = [
  'Заговор',
  '1 круг',
  '2 круг',
  '3 круг',
  '4 круг',
  '5 круг',
  '6 круг',
  '7 круг',
  '8 круг',
  '9 круг'
];

export function MonsterLegendaryActionsEditor({
  maxCount = 0,
  note = '',
  actions = [],
  onChangeMaxCount,
  onChangeNote,
  onChangeActions
}) {
  const [draft, setDraft] = useState({
    name: '',
    cost: 1,
    bonus: '',
    damage: '',
    desc: ''
  });

  const enabled = Number(maxCount) > 0;
  const safeMax = Math.max(0, Math.min(5, Number(maxCount) || 0));

  const handleAdd = () => {
    if (!draft.name.trim()) return;
    const item = {
      id: createUniqueId('leg'),
      name: draft.name.trim(),
      cost: Math.max(1, Math.min(3, Number(draft.cost) || 1)),
      bonus: draft.bonus.trim(),
      damage: draft.damage.trim(),
      desc: draft.desc.trim()
    };
    onChangeActions([...(actions || []), item]);
    setDraft({ name: '', cost: 1, bonus: '', damage: '', desc: '' });
  };

  return (
    <div className="space-y-3 bg-slate-950/70 border border-amber-500/30 rounded-xl p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Crown className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="text-xs font-bold text-amber-300">
            Легендарные действия (по правилам D&D 5e)
          </span>
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => onChangeMaxCount(e.target.checked ? 3 : 0)}
            className="rounded border-slate-600 bg-slate-900 accent-amber-500"
          />
          <span>Включить</span>
        </label>
      </div>

      {enabled && (
        <div className="space-y-3 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
            <div className="sm:col-span-4 flex items-center gap-2">
              <label className="text-[11px] text-slate-400 whitespace-nowrap">Очков за раунд:</label>
              <select
                value={safeMax}
                onChange={(e) => onChangeMaxCount(Number(e.target.value) || 3)}
                className="w-20 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono font-bold text-amber-300 focus:outline-none focus:border-amber-400"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-8 text-[11px] text-slate-400 leading-snug">
              Используется только 1 действие за раз в конце хода другого существа. Потраченные очки восстанавливаются в начале хода этого монстра.
            </div>
          </div>

          <input
            type="text"
            placeholder="Особое примечание к правилам (необяз., иначе подставится стандартный текст D&D 5e)"
            value={note}
            onChange={(e) => onChangeNote(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
          />

          {(actions || []).length > 0 && (
            <div className="space-y-1.5">
              {actions.map((act) => (
                <div
                  key={act.id}
                  className="flex items-start justify-between gap-2 bg-slate-900/90 border border-amber-400/25 rounded-lg px-3 py-2 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-amber-200">{act.name}</span>
                      <span className="text-[10px] font-mono text-amber-400/90">
                        · {act.cost || 1} {Number(act.cost) === 1 ? 'действие' : 'действия'}
                      </span>
                      {act.bonus && <span className="font-mono text-amber-300">({act.bonus})</span>}
                      {act.damage && <span className="font-mono text-rose-300">{act.damage}</span>}
                    </div>
                    {act.desc && <p className="text-[11px] text-slate-400">{act.desc}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeActions(actions.filter((a) => a.id !== act.id))}
                    className="text-slate-500 hover:text-rose-400 p-0.5 shrink-0"
                    title="Удалить"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2 pt-1 border-t border-slate-800/80">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                placeholder="Название (Удар хвостом, Взмах крыльями)"
                value={draft.name}
                onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                className="sm:col-span-5 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs focus:outline-none focus:border-amber-400"
              />
              <select
                value={draft.cost}
                onChange={(e) => setDraft((p) => ({ ...p, cost: Number(e.target.value) || 1 }))}
                className="sm:col-span-2 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-amber-300 focus:outline-none focus:border-amber-400"
                title="Стоимость в легендарных действиях"
              >
                <option value={1}>Стоит 1</option>
                <option value={2}>Стоит 2</option>
                <option value={3}>Стоит 3</option>
              </select>
              <input
                type="text"
                placeholder="Попад. (+11)"
                value={draft.bonus}
                onChange={(e) => setDraft((p) => ({ ...p, bonus: e.target.value }))}
                className="sm:col-span-2 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-center focus:outline-none focus:border-amber-400"
              />
              <input
                type="text"
                placeholder="Урон (2d8+6)"
                value={draft.damage}
                onChange={(e) => setDraft((p) => ({ ...p, damage: e.target.value }))}
                className="sm:col-span-3 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-center focus:outline-none focus:border-amber-400"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder="Описание эффекта (напр.: совершает проверку Внимательности / откидывает на 10 фт...)"
                value={draft.desc}
                onChange={(e) => setDraft((p) => ({ ...p, desc: e.target.value }))}
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs focus:outline-none focus:border-amber-400"
              />
              <button
                type="button"
                onClick={handleAdd}
                className="px-3.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 text-amber-200 font-bold text-xs whitespace-nowrap shrink-0"
              >
                + Легенд. действие
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const DEFAULT_SPELLCASTING = {
  enabled: false,
  ability: 'int',
  saveDc: 13,
  attackBonus: '+5',
  slots: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 },
  note: ''
};

export function MonsterSpellsEditor({
  spellcasting,
  spells = [],
  onChangeSpellcasting,
  onChangeSpells
}) {
  const sc = {
    ...DEFAULT_SPELLCASTING,
    ...(spellcasting || {}),
    slots: { ...DEFAULT_SPELLCASTING.slots, ...(spellcasting?.slots || {}) }
  };

  const [grimoireOpen, setGrimoireOpen] = useState(false);
  const [grimoireSpells, setGrimoireSpells] = useState([]);
  const [grimoireLoading, setGrimoireLoading] = useState(false);
  const [grimoireQuery, setGrimoireQuery] = useState('');
  const [grimoireLevel, setGrimoireLevel] = useState('all');
  const [pickUsageType, setPickUsageType] = useState('slot');
  const [pickUsesPerDay, setPickUsesPerDay] = useState(1);

  const [customOpen, setCustomOpen] = useState(false);
  const [customDraft, setCustomDraft] = useState({
    name: '',
    level: 1,
    school: 'Воплощение',
    castingTime: '1 действие',
    range: '60 футов',
    components: 'В, С',
    duration: 'Мгновенная',
    attackBonus: '',
    damage: '',
    saveDc: '',
    usageType: 'slot',
    usesPerDay: 1,
    description: ''
  });

  const handleToggleGrimoire = () => {
    setCustomOpen(false);
    const nextOpen = !grimoireOpen;
    setGrimoireOpen(nextOpen);
    if (nextOpen && grimoireSpells.length === 0 && !grimoireLoading) {
      setGrimoireLoading(true);
      import('../data/spells.json')
        .then((mod) => {
          setGrimoireSpells(Array.isArray(mod.default) ? mod.default : []);
        })
        .finally(() => {
          setGrimoireLoading(false);
        });
    }
  };

  const filteredGrimoire = useMemo(() => {
    const q = grimoireQuery.trim().toLowerCase();
    return grimoireSpells
      .filter((s) => {
        if (grimoireLevel !== 'all' && Number(s.level) !== Number(grimoireLevel)) return false;
        if (!q) return true;
        return (
          s.name?.toLowerCase().includes(q) ||
          s.school?.toLowerCase().includes(q) ||
          s.description?.toLowerCase().includes(q)
        );
      })
      .slice(0, 40);
  }, [grimoireSpells, grimoireQuery, grimoireLevel]);

  const hasContent = Boolean(sc.enabled) || (spells || []).length > 0;

  const handlePickGrimoireSpell = (sp) => {
    const lvl = Number(sp.level) || 0;
    const usage = lvl === 0 ? 'atWill' : pickUsageType;
    const created = {
      id: createUniqueId('msp'),
      source: 'grimoire',
      grimoireId: sp.id || '',
      name: sp.name || 'Заклинание',
      level: lvl,
      school: sp.school || '',
      castingTime: sp.castingTime || '',
      range: sp.range || '',
      components: sp.components || '',
      duration: sp.duration || '',
      concentration: Boolean(sp.concentration),
      attackBonus: sp.isAttack ? sc.attackBonus || '' : '',
      damage: sp.damageDice || '',
      saveDc: '',
      usageType: usage,
      usesPerDay: usage === 'perDay' ? Math.max(1, Number(pickUsesPerDay) || 1) : 0,
      description: sp.description || ''
    };
    onChangeSpells([...(spells || []), created]);
    if (!sc.enabled) {
      onChangeSpellcasting({ ...sc, enabled: true });
    }
  };

  const handleAddCustomSpell = () => {
    if (!customDraft.name.trim()) return;
    const lvl = Math.max(0, Math.min(9, Number(customDraft.level) || 0));
    const usage = lvl === 0 && customDraft.usageType === 'slot' ? 'atWill' : customDraft.usageType;
    const created = {
      id: createUniqueId('msp'),
      source: 'custom',
      grimoireId: '',
      name: customDraft.name.trim(),
      level: lvl,
      school: customDraft.school.trim(),
      castingTime: customDraft.castingTime.trim(),
      range: customDraft.range.trim(),
      components: customDraft.components.trim(),
      duration: customDraft.duration.trim(),
      concentration: false,
      attackBonus: customDraft.attackBonus.trim(),
      damage: customDraft.damage.trim(),
      saveDc: customDraft.saveDc.trim(),
      usageType: usage,
      usesPerDay: usage === 'perDay' ? Math.max(1, Number(customDraft.usesPerDay) || 1) : 0,
      description: customDraft.description.trim()
    };
    onChangeSpells([...(spells || []), created]);
    if (!sc.enabled) {
      onChangeSpellcasting({ ...sc, enabled: true });
    }
    setCustomDraft({
      name: '',
      level: 1,
      school: 'Воплощение',
      castingTime: '1 действие',
      range: '60 футов',
      components: 'В, С',
      duration: 'Мгновенная',
      attackBonus: '',
      damage: '',
      saveDc: '',
      usageType: 'slot',
      usesPerDay: 1,
      description: ''
    });
    setCustomOpen(false);
  };

  return (
    <div className="space-y-3 bg-slate-950/70 border border-purple-500/30 rounded-xl p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Wand2 className="w-4 h-4 text-purple-300 shrink-0" />
          <span className="text-xs font-bold text-purple-200">
            Использование заклинаний ({(spells || []).length})
          </span>
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={hasContent && sc.enabled}
            onChange={(e) => onChangeSpellcasting({ ...sc, enabled: e.target.checked })}
            className="rounded border-slate-600 bg-slate-900 accent-purple-500"
          />
          <span>Заклинатель</span>
        </label>
      </div>

      {(sc.enabled || (spells || []).length > 0) && (
        <div className="space-y-3 pt-1">
          {/* Spellcasting metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Базовая характеристика</label>
              <select
                value={sc.ability || 'int'}
                onChange={(e) => onChangeSpellcasting({ ...sc, ability: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-purple-400"
              >
                <option value="int">Интеллект</option>
                <option value="wis">Мудрость</option>
                <option value="cha">Харизма</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">СЛ спасброска</label>
              <input
                type="number"
                min={1}
                max={35}
                value={sc.saveDc ?? 13}
                onChange={(e) => onChangeSpellcasting({ ...sc, saveDc: Number(e.target.value) || 10 })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-xs text-purple-200 text-center focus:outline-none focus:border-purple-400"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Бонус атаки закл.</label>
              <input
                type="text"
                placeholder="+5"
                value={sc.attackBonus || ''}
                onChange={(e) => onChangeSpellcasting({ ...sc, attackBonus: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-xs text-amber-300 text-center focus:outline-none focus:border-purple-400"
              />
            </div>
          </div>

          {/* Spell slots grid */}
          <div className="space-y-1">
            <div className="text-[10px] text-slate-400">
              Ячейки заклинаний по кругам (оставьте 0, если используются только неогр. / раз в день):
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-9 gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => (
                <div key={lvl} className="bg-slate-900 border border-slate-800 rounded-lg p-1 text-center">
                  <span className="text-[9px] font-bold text-slate-400 block">{lvl} кр.</span>
                  <input
                    type="number"
                    min={0}
                    max={9}
                    value={sc.slots?.[lvl] ?? 0}
                    onChange={(e) =>
                      onChangeSpellcasting({
                        ...sc,
                        slots: {
                          ...sc.slots,
                          [lvl]: Math.max(0, Math.min(9, Number(e.target.value) || 0))
                        }
                      })
                    }
                    className="w-full mt-0.5 bg-slate-950 border border-slate-700 rounded text-center font-mono text-xs text-purple-200 focus:outline-none focus:border-purple-400"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Action buttons to add spells */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleGrimoire}
              className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                grimoireOpen
                  ? 'bg-purple-500/25 border-purple-400 text-purple-100'
                  : 'bg-slate-900 hover:bg-slate-800 border-purple-500/45 text-purple-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Из Гримуара</span>
              {grimoireOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setGrimoireOpen(false);
                setCustomOpen((v) => !v);
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                customOpen
                  ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-amber-300'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Своё заклинание</span>
            </button>
          </div>

          {/* Grimoire picker drawer */}
          {grimoireOpen && (
            <div className="bg-slate-900/95 border border-purple-500/35 rounded-xl p-3 space-y-2.5">
              <div className="flex flex-wrap gap-2 items-center">
                <div className="relative flex-1 min-w-[160px]">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Поиск заклинания (Огненный шар, Контрзаклинание...)"
                    value={grimoireQuery}
                    onChange={(e) => setGrimoireQuery(e.target.value)}
                    className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-purple-400"
                  />
                </div>
                <select
                  value={grimoireLevel}
                  onChange={(e) => setGrimoireLevel(e.target.value)}
                  className="px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200"
                >
                  <option value="all">Все круги</option>
                  {SPELL_LEVEL_LABELS.map((lbl, idx) => (
                    <option key={idx} value={idx}>
                      {lbl}
                    </option>
                  ))}
                </select>
                <select
                  value={pickUsageType}
                  onChange={(e) => setPickUsageType(e.target.value)}
                  className="px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-purple-200"
                  title="Как тратится добавляемое заклинание"
                >
                  <option value="slot">По ячейкам</option>
                  <option value="atWill">Неограниченно</option>
                  <option value="perDay">Раз в день</option>
                </select>
                {pickUsageType === 'perDay' && (
                  <input
                    type="number"
                    min={1}
                    max={9}
                    value={pickUsesPerDay}
                    onChange={(e) => setPickUsesPerDay(Number(e.target.value) || 1)}
                    className="w-12 px-1.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 font-mono text-xs text-center text-amber-300"
                    title="Сколько раз в день"
                  />
                )}
              </div>

              <div className="max-h-56 overflow-y-auto space-y-1 pr-1">
                {grimoireLoading ? (
                  <p className="text-xs text-slate-400 py-4 text-center">Загрузка Гримуара...</p>
                ) : filteredGrimoire.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">Заклинания не найдены.</p>
                ) : (
                  filteredGrimoire.map((sp) => (
                    <div
                      key={sp.id || sp.name}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-950/90 border border-slate-800 hover:border-purple-400/45 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-slate-100">{sp.name}</span>{' '}
                        <span className="text-[10px] text-slate-400">
                          · {SPELL_LEVEL_LABELS[Number(sp.level) || 0]}
                          {sp.damageDice ? ` · ${sp.damageDice}` : ''}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handlePickGrimoireSpell(sp)}
                        className="px-2.5 py-1 rounded-md bg-purple-500/20 hover:bg-purple-500/35 border border-purple-400/50 text-purple-100 text-[11px] font-bold shrink-0"
                      >
                        Добавить
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Custom spell form */}
          {customOpen && (
            <div className="bg-slate-900/95 border border-amber-500/35 rounded-xl p-3 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  placeholder="Название заклинания"
                  value={customDraft.name}
                  onChange={(e) => setCustomDraft((p) => ({ ...p, name: e.target.value }))}
                  className="sm:col-span-5 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                />
                <select
                  value={customDraft.level}
                  onChange={(e) => setCustomDraft((p) => ({ ...p, level: Number(e.target.value) }))}
                  className="sm:col-span-2 px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                >
                  {SPELL_LEVEL_LABELS.map((lbl, idx) => (
                    <option key={idx} value={idx}>
                      {lbl}
                    </option>
                  ))}
                </select>
                <select
                  value={customDraft.usageType}
                  onChange={(e) => setCustomDraft((p) => ({ ...p, usageType: e.target.value }))}
                  className="sm:col-span-3 px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                >
                  <option value="slot">По ячейкам</option>
                  <option value="atWill">Неограниченно</option>
                  <option value="perDay">Врожд. (X/день)</option>
                </select>
                {customDraft.usageType === 'perDay' && (
                  <input
                    type="number"
                    min={1}
                    max={9}
                    value={customDraft.usesPerDay}
                    onChange={(e) => setCustomDraft((p) => ({ ...p, usesPerDay: Number(e.target.value) || 1 }))}
                    className="sm:col-span-2 px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 font-mono text-xs text-center"
                    title="Использований в день"
                  />
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  placeholder="Атака (+7)"
                  value={customDraft.attackBonus}
                  onChange={(e) => setCustomDraft((p) => ({ ...p, attackBonus: e.target.value }))}
                  className="px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 font-mono text-xs"
                />
                <input
                  type="text"
                  placeholder="Урон (6d6)"
                  value={customDraft.damage}
                  onChange={(e) => setCustomDraft((p) => ({ ...p, damage: e.target.value }))}
                  className="px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 font-mono text-xs"
                />
                <input
                  type="text"
                  placeholder="Дистанция (60 фт.)"
                  value={customDraft.range}
                  onChange={(e) => setCustomDraft((p) => ({ ...p, range: e.target.value }))}
                  className="px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                />
                <input
                  type="text"
                  placeholder="Время (1 действие)"
                  value={customDraft.castingTime}
                  onChange={(e) => setCustomDraft((p) => ({ ...p, castingTime: e.target.value }))}
                  className="px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                />
              </div>

              <textarea
                rows={2}
                placeholder="Описание эффекта, спасброска или особенностей..."
                value={customDraft.description}
                onChange={(e) => setCustomDraft((p) => ({ ...p, description: e.target.value }))}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs resize-none"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCustomOpen(false)}
                  className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white"
                >
                  Отмена
                </button>
                <button
                  type="button"
                  onClick={handleAddCustomSpell}
                  className="px-3.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400 text-amber-200 text-xs font-bold"
                >
                  Добавить заклинание
                </button>
              </div>
            </div>
          )}

          {/* Added spells list */}
          {(spells || []).length > 0 && (
            <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
              {spells.map((sp) => (
                <div
                  key={sp.id}
                  className="flex items-center justify-between gap-2 bg-slate-900/90 border border-purple-500/25 rounded-lg px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-purple-300 shrink-0" />
                      <span className="font-bold text-slate-100">{sp.name}</span>
                      <span className="text-[10px] text-slate-400">
                        · {SPELL_LEVEL_LABELS[Number(sp.level) || 0]}
                        {sp.usageType === 'atWill'
                          ? ' · неогр.'
                          : sp.usageType === 'perDay'
                          ? ` · ${sp.usesPerDay || 1}/д.`
                          : ' · ячейка'}
                      </span>
                      {sp.damage && <span className="font-mono text-rose-300">{sp.damage}</span>}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeSpells(spells.filter((item) => item.id !== sp.id))}
                    className="text-slate-500 hover:text-rose-400 p-0.5 shrink-0"
                    title="Удалить заклинание"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

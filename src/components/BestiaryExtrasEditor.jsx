import { useState, useMemo } from 'react';
import { Crown, Sparkles, Search, Plus, Trash2, BookOpen, Wand2, ChevronDown, ChevronUp } from 'lucide-react';
import { createUniqueId } from '../utils/dndHelpers.js';
import {
  FantasyCheckbox,
  FantasySelect,
  FantasySegmented,
  FantasyNumberInput
} from './FantasyControls.jsx';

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

const LEGENDARY_POINTS_OPTIONS = [1, 2, 3, 4, 5].map((n) => ({
  value: n,
  label: String(n),
  title: `${n} ${n === 1 ? 'очко' : n < 5 ? 'очка' : 'очков'} за раунд`
}));

const LEGENDARY_COST_OPTIONS = [
  { value: 1, label: '1', title: 'Стоит 1 легендарное действие' },
  { value: 2, label: '2', title: 'Стоит 2 легендарных действия' },
  { value: 3, label: '3', title: 'Стоит 3 легендарных действия' }
];

const SPELL_ABILITY_OPTIONS = [
  { value: 'int', label: 'Интеллект', hint: 'ИНТ' },
  { value: 'wis', label: 'Мудрость', hint: 'МДР' },
  { value: 'cha', label: 'Харизма', hint: 'ХАР' }
];

const GRIMOIRE_LEVEL_OPTIONS = [
  { value: 'all', label: 'Все круги' },
  ...SPELL_LEVEL_LABELS.map((lbl, idx) => ({ value: idx, label: lbl }))
];

const SPELL_LEVEL_OPTIONS = SPELL_LEVEL_LABELS.map((lbl, idx) => ({
  value: idx,
  label: lbl
}));

const GRIMOIRE_USAGE_OPTIONS = [
  { value: 'slot', label: 'По ячейкам' },
  { value: 'atWill', label: 'Неограниченно' },
  { value: 'perDay', label: 'Раз в день' }
];

const CUSTOM_USAGE_OPTIONS = [
  { value: 'slot', label: 'По ячейкам' },
  { value: 'atWill', label: 'Неограниченно' },
  { value: 'perDay', label: 'Врожд. (X/день)' }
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
  const safeMax = Math.max(1, Math.min(5, Number(maxCount) || 3));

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
    <div className="ud-bestiary-leg space-y-3 bg-slate-950/70 border border-amber-500/30 rounded-xl p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Crown className="w-4 h-4 text-amber-400 shrink-0 ud-bestiary-leg-icon" />
          <span className="text-xs font-bold text-amber-300 ud-bestiary-leg-title">
            Легендарные действия (по правилам D&D 5e)
          </span>
        </div>

        <FantasyCheckbox
          accent="gold"
          checked={enabled}
          onChange={(checked) => onChangeMaxCount(checked ? 3 : 0)}
          label="Включить"
        />
      </div>

      {enabled && (
        <div className="space-y-3 pt-1">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 ud-bestiary-meta-bar rounded-lg px-3 py-2 border border-amber-500/20 bg-slate-900/50">
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <span className="text-[11px] font-semibold text-slate-300 whitespace-nowrap ud-bestiary-label">
                Очков за раунд:
              </span>
              <FantasySegmented
                accent="gold"
                value={safeMax}
                options={LEGENDARY_POINTS_OPTIONS}
                onChange={(val) => onChangeMaxCount(Number(val) || 3)}
                title="Количество легендарных действий за раунд"
              />
              <div className="flex items-center gap-1.5 pl-0.5" aria-hidden="true">
                {Array.from({ length: 5 }).map((_, i) => (
                  <span
                    key={i}
                    className={`ud-bestiary-leg-pip ${i < safeMax ? 'is-active' : ''}`}
                  />
                ))}
              </div>
            </div>
            <p className="text-[11px] text-slate-400 leading-snug sm:border-l sm:border-slate-800 sm:pl-3 ud-bestiary-hint">
              1 действие за раз в конце хода другого существа. Очки восстанавливаются в начале хода монстра.
            </p>
          </div>

          <input
            type="text"
            placeholder="Особое примечание к правилам (необяз., иначе подставится стандартный текст D&D 5e)"
            value={note}
            onChange={(e) => onChangeNote(e.target.value)}
            className="ud-bestiary-input w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
          />

          {(actions || []).length > 0 && (
            <div className="space-y-1.5">
              {actions.map((act) => (
                <div
                  key={act.id}
                  className="ud-bestiary-item ud-bestiary-leg-card flex items-start justify-between gap-2 bg-slate-900/90 border border-amber-400/25 rounded-lg px-3 py-2 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-amber-200">{act.name}</span>
                      <span className="text-[10px] font-mono text-amber-400/90 inline-flex items-center gap-1">
                        ·
                        <span className="inline-flex items-center gap-0.5">
                          {Array.from({ length: Math.max(1, Math.min(3, Number(act.cost) || 1)) }).map(
                            (_, i) => (
                              <span key={i} className="ud-bestiary-leg-pip is-active is-tiny" />
                            )
                          )}
                        </span>
                        {act.cost || 1} {Number(act.cost) === 1 ? 'действие' : 'действия'}
                      </span>
                      {act.bonus && <span className="font-mono text-amber-300">({act.bonus})</span>}
                      {act.damage && <span className="font-mono text-rose-300">{act.damage}</span>}
                    </div>
                    {act.desc && <p className="text-[11px] text-slate-400">{act.desc}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeActions(actions.filter((a) => a.id !== act.id))}
                    className="text-slate-500 hover:text-rose-400 p-0.5 shrink-0 cursor-pointer"
                    title="Удалить"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2 pt-2 border-t border-slate-800/80 ud-bestiary-divider">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <input
                type="text"
                placeholder="Название (Удар хвостом, Взмах крыльями)"
                value={draft.name}
                onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                className="ud-bestiary-input sm:col-span-5 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs focus:outline-none focus:border-amber-400"
              />
              <div className="sm:col-span-3 flex items-center justify-between sm:justify-center gap-1.5">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider ud-bestiary-label">
                  Цена:
                </span>
                <FantasySegmented
                  accent="gold"
                  size="xs"
                  value={draft.cost}
                  options={LEGENDARY_COST_OPTIONS}
                  onChange={(val) => setDraft((p) => ({ ...p, cost: Number(val) || 1 }))}
                  title="Стоимость в легендарных действиях"
                />
              </div>
              <input
                type="text"
                placeholder="Попад. (+11)"
                value={draft.bonus}
                onChange={(e) => setDraft((p) => ({ ...p, bonus: e.target.value }))}
                className="ud-bestiary-input sm:col-span-2 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-center focus:outline-none focus:border-amber-400"
              />
              <input
                type="text"
                placeholder="Урон (2d8+6)"
                value={draft.damage}
                onChange={(e) => setDraft((p) => ({ ...p, damage: e.target.value }))}
                className="ud-bestiary-input sm:col-span-2 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-center focus:outline-none focus:border-amber-400"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder="Описание эффекта (напр.: совершает проверку Внимательности / откидывает на 10 фт...)"
                value={draft.desc}
                onChange={(e) => setDraft((p) => ({ ...p, desc: e.target.value }))}
                className="ud-bestiary-input flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs focus:outline-none focus:border-amber-400"
              />
              <button
                type="button"
                onClick={handleAdd}
                className="ud-bestiary-add-btn px-3.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 text-amber-200 font-bold text-xs whitespace-nowrap shrink-0 cursor-pointer transition-colors"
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
    <div className="ud-bestiary-spells space-y-3 bg-slate-950/70 border border-purple-500/30 rounded-xl p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Wand2 className="w-4 h-4 text-purple-300 shrink-0 ud-bestiary-spells-icon" />
          <span className="text-xs font-bold text-purple-200 ud-bestiary-spells-title">
            Использование заклинаний ({(spells || []).length})
          </span>
        </div>

        <FantasyCheckbox
          accent="arcane"
          checked={hasContent && sc.enabled}
          onChange={(checked) => onChangeSpellcasting({ ...sc, enabled: checked })}
          label="Заклинатель"
        />
      </div>

      {(sc.enabled || (spells || []).length > 0) && (
        <div className="space-y-3 pt-1">
          {/* Spellcasting metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="text-[10px] text-slate-400 block mb-1 ud-bestiary-label">
                Базовая характеристика
              </label>
              <FantasySelect
                accent="arcane"
                value={sc.ability || 'int'}
                options={SPELL_ABILITY_OPTIONS}
                onChange={(val) => onChangeSpellcasting({ ...sc, ability: val })}
                title="Базовая характеристика заклинателя"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 block mb-1 ud-bestiary-label">
                СЛ спасброска
              </label>
              <FantasyNumberInput
                accent="arcane"
                stepper
                min={1}
                max={35}
                value={sc.saveDc ?? 13}
                onChange={(val) => onChangeSpellcasting({ ...sc, saveDc: val || 10 })}
                className="w-full"
                inputClassName="py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 block mb-1 ud-bestiary-label">
                Бонус атаки закл.
              </label>
              <input
                type="text"
                placeholder="+5"
                value={sc.attackBonus || ''}
                onChange={(e) => onChangeSpellcasting({ ...sc, attackBonus: e.target.value })}
                className="ud-bestiary-input w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-xs text-amber-300 text-center focus:outline-none focus:border-purple-400"
              />
            </div>
          </div>

          {/* Spell slots grid */}
          <div className="space-y-1.5">
            <div className="text-[10px] text-slate-400 ud-bestiary-hint">
              Ячейки заклинаний по кругам (оставьте 0, если используются только неогр. / раз в день):
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-9 gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => {
                const count = Number(sc.slots?.[lvl]) || 0;
                return (
                  <div
                    key={lvl}
                    className="ud-bestiary-slot-cell rounded-lg p-1.5 text-center transition-all"
                    data-nonzero={count > 0 ? 'true' : 'false'}
                  >
                    <span className="text-[9px] font-bold text-slate-400 block mb-1 ud-bestiary-slot-label">
                      {lvl} кр.
                    </span>
                    <FantasyNumberInput
                      accent="arcane"
                      compact
                      stepper
                      min={0}
                      max={9}
                      value={count}
                      onChange={(val) =>
                        onChangeSpellcasting({
                          ...sc,
                          slots: {
                            ...sc.slots,
                            [lvl]: Math.max(0, Math.min(9, Number(val) || 0))
                          }
                        })
                      }
                      className="w-full"
                      inputClassName="text-[11px] py-0.5"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action buttons to add spells */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleGrimoire}
              className="ud-bestiary-action-btn px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              data-accent="arcane"
              data-active={grimoireOpen ? 'true' : 'false'}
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
              className="ud-bestiary-action-btn px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              data-accent="gold"
              data-active={customOpen ? 'true' : 'false'}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Своё заклинание</span>
            </button>
          </div>

          {/* Grimoire picker drawer */}
          {grimoireOpen && (
            <div className="ud-bestiary-subdrawer bg-slate-900/95 border border-purple-500/35 rounded-xl p-3 space-y-2.5" data-accent="arcane">
              <div className="flex flex-wrap gap-2 items-center">
                <div className="relative flex-1 min-w-[160px]">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Поиск заклинания (Огненный шар, Контрзаклинание...)"
                    value={grimoireQuery}
                    onChange={(e) => setGrimoireQuery(e.target.value)}
                    className="ud-bestiary-input w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-purple-400"
                  />
                </div>
                <FantasySelect
                  accent="arcane"
                  value={grimoireLevel}
                  options={GRIMOIRE_LEVEL_OPTIONS}
                  onChange={(val) => setGrimoireLevel(val)}
                  className="min-w-[120px]"
                  title="Фильтр по кругу заклинания"
                />
                <FantasySelect
                  accent="arcane"
                  value={pickUsageType}
                  options={GRIMOIRE_USAGE_OPTIONS}
                  onChange={(val) => setPickUsageType(val)}
                  className="min-w-[138px]"
                  title="Как тратится добавляемое заклинание"
                  align="right"
                />
                {pickUsageType === 'perDay' && (
                  <FantasyNumberInput
                    accent="gold"
                    compact
                    stepper
                    min={1}
                    max={9}
                    value={pickUsesPerDay}
                    onChange={(val) => setPickUsesPerDay(Math.max(1, Number(val) || 1))}
                    className="w-[74px]"
                    inputClassName="text-xs py-1"
                    title="Сколько раз в день"
                  />
                )}
              </div>

              <div className="max-h-56 overflow-y-auto space-y-1 pr-1 ud-homm-scroll">
                {grimoireLoading ? (
                  <p className="text-xs text-slate-400 py-4 text-center">Загрузка Гримуара...</p>
                ) : filteredGrimoire.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">Заклинания не найдены.</p>
                ) : (
                  filteredGrimoire.map((sp) => (
                    <div
                      key={sp.id || sp.name}
                      className="ud-bestiary-item flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-950/90 border border-slate-800 hover:border-purple-400/45 text-xs transition-colors"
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
                        className="ud-bestiary-pick-btn px-2.5 py-1 rounded-md bg-purple-500/20 hover:bg-purple-500/35 border border-purple-400/50 text-purple-100 text-[11px] font-bold shrink-0 cursor-pointer transition-colors"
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
            <div className="ud-bestiary-subdrawer bg-slate-900/95 border border-amber-500/35 rounded-xl p-3 space-y-2.5" data-accent="gold">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  placeholder="Название заклинания"
                  value={customDraft.name}
                  onChange={(e) => setCustomDraft((p) => ({ ...p, name: e.target.value }))}
                  className="ud-bestiary-input sm:col-span-5 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs focus:outline-none focus:border-amber-400"
                />
                <FantasySelect
                  accent="gold"
                  value={customDraft.level}
                  options={SPELL_LEVEL_OPTIONS}
                  onChange={(val) => setCustomDraft((p) => ({ ...p, level: Number(val) }))}
                  className="sm:col-span-2"
                  title="Круг заклинания"
                />
                <FantasySelect
                  accent="gold"
                  value={customDraft.usageType}
                  options={CUSTOM_USAGE_OPTIONS}
                  onChange={(val) => setCustomDraft((p) => ({ ...p, usageType: val }))}
                  className={customDraft.usageType === 'perDay' ? 'sm:col-span-3' : 'sm:col-span-5'}
                  title="Способ использования"
                />
                {customDraft.usageType === 'perDay' && (
                  <FantasyNumberInput
                    accent="gold"
                    compact
                    stepper
                    min={1}
                    max={9}
                    value={customDraft.usesPerDay}
                    onChange={(val) =>
                      setCustomDraft((p) => ({ ...p, usesPerDay: Math.max(1, Number(val) || 1) }))
                    }
                    className="sm:col-span-2 w-full"
                    inputClassName="text-xs py-1"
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
                  className="ud-bestiary-input px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 font-mono text-xs focus:outline-none focus:border-amber-400"
                />
                <input
                  type="text"
                  placeholder="Урон (6d6)"
                  value={customDraft.damage}
                  onChange={(e) => setCustomDraft((p) => ({ ...p, damage: e.target.value }))}
                  className="ud-bestiary-input px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 font-mono text-xs focus:outline-none focus:border-amber-400"
                />
                <input
                  type="text"
                  placeholder="Дистанция (60 фт.)"
                  value={customDraft.range}
                  onChange={(e) => setCustomDraft((p) => ({ ...p, range: e.target.value }))}
                  className="ud-bestiary-input px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs focus:outline-none focus:border-amber-400"
                />
                <input
                  type="text"
                  placeholder="Время (1 действие)"
                  value={customDraft.castingTime}
                  onChange={(e) => setCustomDraft((p) => ({ ...p, castingTime: e.target.value }))}
                  className="ud-bestiary-input px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs focus:outline-none focus:border-amber-400"
                />
              </div>

              <textarea
                rows={2}
                placeholder="Описание эффекта, спасброска или особенностей..."
                value={customDraft.description}
                onChange={(e) => setCustomDraft((p) => ({ ...p, description: e.target.value }))}
                className="ud-bestiary-input w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs resize-none focus:outline-none focus:border-amber-400"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCustomOpen(false)}
                  className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="button"
                  onClick={handleAddCustomSpell}
                  className="ud-bestiary-add-btn px-3.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400 text-amber-200 text-xs font-bold cursor-pointer transition-colors"
                >
                  Добавить заклинание
                </button>
              </div>
            </div>
          )}

          {/* Added spells list */}
          {(spells || []).length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-slate-800/80 ud-bestiary-divider">
              {spells.map((sp) => (
                <div
                  key={sp.id}
                  className="ud-bestiary-item ud-bestiary-spell-card flex items-center justify-between gap-2 bg-slate-900/90 border border-purple-500/25 rounded-lg px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-purple-300 shrink-0 ud-bestiary-spells-icon" />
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
                    className="text-slate-500 hover:text-rose-400 p-0.5 shrink-0 cursor-pointer"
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

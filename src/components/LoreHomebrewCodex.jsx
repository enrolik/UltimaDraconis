import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { collection, doc, addDoc, updateDoc, deleteDoc, onSnapshot } from 'firebase/firestore';
import {
  Scroll, Plus, Search, Edit3, Trash2, X, Pin, Eye, EyeOff,
  Swords, Sparkles, Users, Coins, Crown, BookOpen
} from 'lucide-react';
import { db, appId } from '../firebase.js';
import { getNowTimestamp } from '../utils/dndHelpers.js';
import DiceFormulaText from './DiceFormulaText.jsx';
import { FantasySelect, FantasyCheckbox } from './FantasyControls.jsx';
import { useI18n } from '../i18n/useI18n.js';

const RULE_CATEGORIES = [
  { id: 'all', labelKey: 'codex.catAll', fallback: 'Все правила', icon: BookOpen },
  { id: 'combat', labelKey: 'codex.catCombat', fallback: 'Бой и механики', icon: Swords },
  { id: 'magic', labelKey: 'codex.catMagic', fallback: 'Магия и заклинания', icon: Sparkles },
  { id: 'races_classes', labelKey: 'codex.catRacesClasses', fallback: 'Расы и классы', icon: Users },
  { id: 'items', labelKey: 'codex.catItems', fallback: 'Предметы и экономика', icon: Coins },
  { id: 'world', labelKey: 'codex.catWorld', fallback: 'Законы мира', icon: Crown },
  { id: 'other', labelKey: 'codex.catOther', fallback: 'Прочее', icon: Scroll }
];

function getCategoryMeta(catId) {
  return RULE_CATEGORIES.find((c) => c.id === catId) || RULE_CATEGORIES[RULE_CATEGORIES.length - 1];
}

function formatRuleDate(ts, language) {
  if (!ts) return '';
  const locale = language === 'uk' ? 'uk-UA' : language === 'en' ? 'en-US' : 'ru-RU';
  try {
    return new Date(ts).toLocaleDateString(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  } catch {
    return '';
  }
}

export default function LoreHomebrewCodex({
  user,
  actorUid,
  profile,
  activeWorld,
  isDM,
  onRoll,
  showToast
}) {
  const { t, language } = useI18n();
  const categoryOptions = useMemo(
    () =>
      RULE_CATEGORIES.filter((c) => c.id !== 'all').map((c) => ({
        value: c.id,
        label: t(c.labelKey, c.fallback)
      })),
    [t]
  );
  const [rawRules, setRawRules] = useState([]);
  const [loadedKey, setLoadedKey] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selectedRuleId, setSelectedRuleId] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState(null);
  const [ruleToDelete, setRuleToDelete] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formState, setFormState] = useState({
    title: '',
    category: 'combat',
    summary: '',
    content: '',
    dmNote: '',
    isPinned: false,
    hiddenForPlayers: false
  });

  const worldKey = activeWorld?.code || activeWorld?.id || '';
  const isWorldOwner = Boolean(activeWorld && actorUid && activeWorld.hostId === actorUid);
  const canEdit = Boolean(user && isDM && worldKey);
  const loading = Boolean(user && worldKey && loadedKey !== worldKey);
  const rules = useMemo(
    () => (user && worldKey && loadedKey === worldKey ? rawRules : []),
    [user, worldKey, loadedKey, rawRules]
  );

  useEffect(() => {
    if (!user || !worldKey) return undefined;
    const currentKey = worldKey;
    const rulesCol = collection(db, 'artifacts', appId, 'public', 'data', `lore_rules_${currentKey}`);
    const unsub = onSnapshot(
      rulesCol,
      (snap) => {
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        items.sort((a, b) => {
          const pinDiff = Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned));
          if (pinDiff !== 0) return pinDiff;
          return (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0);
        });
        setRawRules(items);
        setLoadedKey(currentKey);
      },
      (err) => {
        console.error('Ошибка чтения летописи правил:', err);
        setRawRules([]);
        setLoadedKey(currentKey);
      }
    );
    return () => unsub();
  }, [user, worldKey]);

  const visibleRules = useMemo(
    () => (isDM ? rules : rules.filter((r) => !r.hiddenForPlayers)),
    [rules, isDM]
  );

  const filteredRules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleRules.filter((r) => {
      if (categoryFilter !== 'all' && (r.category || 'other') !== categoryFilter) return false;
      if (!q) return true;
      const hay = `${r.title || ''} ${r.summary || ''} ${r.content || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [visibleRules, categoryFilter, searchQuery]);

  const categoryCounts = useMemo(() => {
    const counts = { all: visibleRules.length };
    for (const r of visibleRules) {
      const key = r.category || 'other';
      counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
  }, [visibleRules]);

  const selectedRule = useMemo(() => {
    if (!filteredRules.length) return null;
    return filteredRules.find((r) => r.id === selectedRuleId) || filteredRules[0];
  }, [filteredRules, selectedRuleId]);

  const openCreateModal = () => {
    if (!canEdit) return;
    setEditingRule(null);
    setFormState({
      title: '',
      category: categoryFilter === 'all' ? 'combat' : categoryFilter,
      summary: '',
      content: '',
      dmNote: '',
      isPinned: false,
      hiddenForPlayers: false
    });
    setModalOpen(true);
  };

  const openEditModal = (rule) => {
    if (!canEdit || !rule) return;
    setEditingRule(rule);
    setFormState({
      title: rule.title || '',
      category: rule.category || 'other',
      summary: rule.summary || '',
      content: rule.content || '',
      dmNote: rule.dmNote || '',
      isPinned: Boolean(rule.isPinned),
      hiddenForPlayers: Boolean(rule.hiddenForPlayers)
    });
    setModalOpen(true);
  };

  const handleSaveRule = async (e) => {
    e.preventDefault();
    if (!canEdit || saving) return;
    const title = formState.title.trim();
    const content = formState.content.trim();
    if (!title) {
      showToast?.(t('codex.toastNeedTitle', 'Укажите название правила.'));
      return;
    }
    if (!content) {
      showToast?.(t('codex.toastNeedContent', 'Добавьте текст правила.'));
      return;
    }

    setSaving(true);
    try {
      const rulesCol = collection(db, 'artifacts', appId, 'public', 'data', `lore_rules_${worldKey}`);
      const now = getNowTimestamp();
      const payload = {
        title,
        category: formState.category || 'other',
        summary: formState.summary.trim(),
        content,
        dmNote: formState.dmNote.trim(),
        isPinned: Boolean(formState.isPinned),
        hiddenForPlayers: Boolean(formState.hiddenForPlayers),
        updatedAt: now
      };

      if (editingRule?.id) {
        await updateDoc(doc(rulesCol, editingRule.id), payload);
        setSelectedRuleId(editingRule.id);
        showToast?.(t('codex.toastUpdated', 'Правило обновлено.'));
      } else {
        const ref = await addDoc(rulesCol, {
          ...payload,
          authorId: actorUid,
          authorName: profile?.displayName || t('codex.dmFallback', 'Мастер'),
          createdAt: now
        });
        setSelectedRuleId(ref.id);
        showToast?.(t('codex.toastAdded', 'Правило добавлено в Летопись!'));
      }
      setModalOpen(false);
      setEditingRule(null);
    } catch (err) {
      console.error('Ошибка сохранения правила:', err);
      showToast?.(t('codex.toastSaveErr', 'Не удалось сохранить правило.'));
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePin = async (rule) => {
    if (!canEdit || !rule?.id) return;
    try {
      const rulesCol = collection(db, 'artifacts', appId, 'public', 'data', `lore_rules_${worldKey}`);
      await updateDoc(doc(rulesCol, rule.id), {
        isPinned: !rule.isPinned,
        updatedAt: getNowTimestamp()
      });
    } catch (err) {
      console.error('Ошибка закрепления правила:', err);
      showToast?.(t('codex.toastUpdateErr', 'Не удалось обновить правило.'));
    }
  };

  const handleToggleVisibility = async (rule) => {
    if (!canEdit || !rule?.id) return;
    try {
      const rulesCol = collection(db, 'artifacts', appId, 'public', 'data', `lore_rules_${worldKey}`);
      const nextHidden = !rule.hiddenForPlayers;
      await updateDoc(doc(rulesCol, rule.id), {
        hiddenForPlayers: nextHidden,
        updatedAt: getNowTimestamp()
      });
      showToast?.(
        nextHidden
          ? t('codex.toastHidden', 'Правило скрыто от игроков.')
          : t('codex.toastShown', 'Правило теперь видно игрокам.')
      );
    } catch (err) {
      console.error('Ошибка изменения видимости:', err);
      showToast?.(t('codex.toastVisErr', 'Не удалось обновить видимость.'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!canEdit || !ruleToDelete?.id) return;
    const canDelete = !ruleToDelete.authorId || ruleToDelete.authorId === actorUid || isWorldOwner;
    if (!canDelete) {
      showToast?.(t('codex.toastOnlyOwnerDel', 'Удалить правило может только его автор или владелец мира.'));
      setRuleToDelete(null);
      return;
    }
    try {
      const rulesCol = collection(db, 'artifacts', appId, 'public', 'data', `lore_rules_${worldKey}`);
      await deleteDoc(doc(rulesCol, ruleToDelete.id));
      if (selectedRuleId === ruleToDelete.id) setSelectedRuleId('');
      showToast?.(
        t('codex.toastDeleted', 'Правило «{name}» удалено.').replace('{name}', ruleToDelete.title)
      );
    } catch (err) {
      console.error('Ошибка удаления правила:', err);
      showToast?.(t('codex.toastDelErr', 'Не удалось удалить правило.'));
    } finally {
      setRuleToDelete(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start font-serif">
      {/* Left Navigation Sidebar — inner scroll container keeps .ud-ornate corner plates intact */}
      <aside className="ud-ornate lg:col-span-4 xl:col-span-3 relative flex flex-col rounded-2xl bg-slate-950/88 border border-amber-500/30 shadow-[0_18px_40px_rgba(0,0,0,0.6)] lg:sticky lg:top-20 lg:max-h-[calc(100vh-120px)]">
        <div className="m-[5px] p-3 space-y-3 overflow-y-auto ud-homm-scroll flex-1 min-h-0">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-amber-500/20">
            <div className="flex items-center gap-2 min-w-0">
              <Scroll className="w-4 h-4 text-amber-400 shrink-0" />
              <h3 className="text-sm font-bold text-amber-200 truncate">{t('codex.title', 'Летопись мира')}</h3>
            </div>
            {canEdit && (
              <button
                type="button"
                onClick={openCreateModal}
                className="px-2.5 py-1 rounded-lg bg-amber-500/18 hover:bg-amber-500/30 border border-amber-400/55 text-amber-200 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t('codex.add', 'Добавить')}</span>
              </button>
            )}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('codex.searchPh', 'Поиск по правилам...')}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700/80 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {RULE_CATEGORIES.map((cat) => {
              const count = categoryCounts[cat.id] || 0;
              if (cat.id !== 'all' && count === 0 && categoryFilter !== cat.id) return null;
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                      : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-amber-200 hover:border-amber-500/35'
                  }`}
                >
                  {t(cat.labelKey, cat.fallback)}
                  {count > 0 && <span className="ml-1 opacity-70">{count}</span>}
                </button>
              );
            })}
          </div>

          <div className="space-y-1 pt-1">
            {loading ? (
              <div className="py-6 text-center text-xs text-slate-500">{t('codex.loading', 'Загрузка свода правил…')}</div>
            ) : filteredRules.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">
                {visibleRules.length === 0
                  ? t('codex.emptyList', 'Правил пока нет.')
                  : t('codex.notFoundShort', 'Ничего не найдено.')}
              </div>
            ) : (
              filteredRules.map((rule) => {
                const isSelected = selectedRule?.id === rule.id;
                const catMeta = getCategoryMeta(rule.category);
                const CatIcon = catMeta.icon;
                return (
                  <button
                    key={rule.id}
                    type="button"
                    onClick={() => setSelectedRuleId(rule.id)}
                    className={`w-full text-left px-3 py-2 rounded-xl border transition-all cursor-pointer flex items-start gap-2.5 ${
                      isSelected
                        ? 'bg-amber-500/16 border-amber-400/60 text-amber-100 shadow-[0_0_16px_rgba(245,158,11,0.12)]'
                        : 'bg-slate-900/45 border-slate-800/70 text-slate-300 hover:bg-slate-900/80 hover:border-amber-500/35'
                    }`}
                  >
                    <CatIcon
                      className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                        isSelected ? 'text-amber-300' : 'text-amber-500/60'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {rule.isPinned && (
                          <Pin className="w-3 h-3 text-amber-400 shrink-0" title={t('codex.pinned', 'Закреплено')} />
                        )}
                        <span className="text-xs font-bold truncate">{rule.title}</span>
                        {rule.hiddenForPlayers && (
                          <EyeOff
                            className="w-3 h-3 text-slate-400 shrink-0 ml-auto"
                            title={t('codex.hidden', 'Скрыто от игроков')}
                          />
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate mt-0.5">
                        {rule.summary || t(catMeta.labelKey, catMeta.fallback)}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </aside>

      {/* Right Reading Pane */}
      <section className="ud-ornate lg:col-span-8 xl:col-span-9 relative rounded-2xl bg-slate-950/88 border border-amber-500/30 shadow-[0_18px_40px_rgba(0,0,0,0.6)] min-h-[380px]">
        <div className="m-[5px] p-5 sm:p-7">
          {loading ? (
            <div className="py-20 text-center text-sm text-slate-400">
              {t('codex.opening', 'Открываем страницы Летописи…')}
            </div>
          ) : !selectedRule ? (
            <div className="py-16 px-4 flex flex-col items-center text-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
                <Scroll className="w-7 h-7 text-amber-400/80" />
              </div>
              <div className="space-y-1.5 max-w-md">
                <h3 className="text-lg font-bold text-amber-200">
                  {visibleRules.length === 0
                    ? t('codex.emptyTitle', 'Летопись этого мира пока пуста')
                    : t('codex.notFoundTitle', 'По вашему запросу ничего не найдено')}
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  {canEdit
                    ? t('codex.emptyDmDesc', 'Добавьте сюда домашние правила (homebrew), особые законы магии, изменения рас или экономики — игроки смогут читать их в любое время.')
                    : visibleRules.length === 0
                    ? t('codex.emptyPlayerDesc', 'Мастер ещё не записал домашние правила для этого мира. Как только они появятся, вы увидите их здесь.')
                    : t('codex.notFoundDesc', 'Попробуйте сбросить поиск или выбрать другую категорию слева.')}
                </p>
              </div>
              {canEdit && visibleRules.length === 0 && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/70 text-amber-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t('codex.addFirstRule', 'Добавить первое правило')}</span>
                </button>
              )}
            </div>
          ) : (
            (() => {
              const catMeta = getCategoryMeta(selectedRule.category);
              const CatIcon = catMeta.icon;
              const updatedLabel = formatRuleDate(selectedRule.updatedAt || selectedRule.createdAt, language);
              const canDelete =
                canEdit &&
                (!selectedRule.authorId || selectedRule.authorId === actorUid || isWorldOwner);
              return (
                <article className="space-y-6">
                  <header className="pb-4 border-b border-amber-500/25 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                        <span className="inline-flex items-center gap-1.5 text-amber-300/90 uppercase tracking-wider">
                          <CatIcon className="w-3.5 h-3.5" />
                          {t(catMeta.labelKey, catMeta.fallback)}
                        </span>
                        {selectedRule.isPinned && (
                          <span className="inline-flex items-center gap-1 text-amber-200 border border-amber-400/40 bg-amber-500/12 px-2 py-0.5 rounded-md">
                            <Pin className="w-3 h-3" /> {t('codex.pinned', 'Закреплено')}
                          </span>
                        )}
                        {selectedRule.hiddenForPlayers && (
                          <span className="inline-flex items-center gap-1 text-slate-300 border border-slate-600/60 bg-slate-800/70 px-2 py-0.5 rounded-md">
                            <EyeOff className="w-3 h-3" /> {t('codex.draftBadge', 'Черновик (скрыто)')}
                          </span>
                        )}
                      </div>

                      {canEdit && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleTogglePin(selectedRule)}
                            title={selectedRule.isPinned ? t('codex.unpin', 'Открепить') : t('codex.pinTop', 'Закрепить вверху')}
                            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                              selectedRule.isPinned
                                ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                                : 'bg-slate-900/80 border-slate-700/80 text-slate-400 hover:text-amber-200 hover:border-amber-500/45'
                            }`}
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleVisibility(selectedRule)}
                            title={
                              selectedRule.hiddenForPlayers
                                ? t('codex.showPlayers', 'Показать игрокам')
                                : t('codex.hidePlayers', 'Скрыть от игроков')
                            }
                            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                              selectedRule.hiddenForPlayers
                                ? 'bg-slate-800 border-slate-600 text-slate-200'
                                : 'bg-slate-900/80 border-slate-700/80 text-slate-400 hover:text-amber-200 hover:border-amber-500/45'
                            }`}
                          >
                            {selectedRule.hiddenForPlayers ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(selectedRule)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-900/80 hover:bg-amber-500/18 border border-slate-700/80 hover:border-amber-400/55 text-slate-200 hover:text-amber-200 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">{t('codex.edit', 'Изменить')}</span>
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setRuleToDelete(selectedRule)}
                              title={t('codex.deleteRuleTip', 'Удалить правило')}
                              className="p-1.5 rounded-lg bg-rose-950/55 hover:bg-rose-900/75 border border-rose-500/35 text-rose-300 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <h2 className="text-xl sm:text-2xl font-extrabold text-amber-200 leading-snug">
                      {selectedRule.title}
                    </h2>

                    {selectedRule.summary && (
                      <p className="text-sm italic text-slate-300/90 leading-relaxed">
                        {selectedRule.summary}
                      </p>
                    )}
                  </header>

                  <div className="text-sm sm:text-[15px] text-slate-200 leading-7 whitespace-pre-line max-w-4xl">
                    <DiceFormulaText
                      text={selectedRule.content}
                      onRoll={onRoll}
                      rollLabel={selectedRule.title}
                    />
                  </div>

                  {isDM && selectedRule.dmNote && (
                    <div className="p-4 rounded-xl bg-slate-900/75 border border-amber-500/30 space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300/90 flex items-center gap-1.5">
                        <EyeOff className="w-3.5 h-3.5" /> {t('codex.dmNoteTitle', 'Заметка Мастера (скрыто от игроков)')}
                      </div>
                      <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed whitespace-pre-line">
                        {selectedRule.dmNote}
                      </p>
                    </div>
                  )}

                  <footer className="pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span>{t('codex.author', 'Автор:')} {selectedRule.authorName || t('codex.dmFallback', 'Мастер')}</span>
                    {updatedLabel && <span>{t('codex.updated', 'Обновлено:')} {updatedLabel}</span>}
                  </footer>
                </article>
              );
            })()
          )}
        </div>
      </section>

      {/* Create / Edit Rule Modal */}
      {modalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[9992] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm font-serif"
            onClick={() => setModalOpen(false)}
          >
            <form
              onSubmit={handleSaveRule}
              onClick={(e) => e.stopPropagation()}
              className="ud-ornate relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-slate-950/98 border border-amber-500/45 shadow-[0_24px_70px_rgba(0,0,0,0.85)] text-slate-100"
            >
              <div className="m-[5px] flex flex-col max-h-[calc(90vh-10px)] overflow-hidden">
                <div className="px-5 py-4 border-b border-amber-500/20 flex items-center justify-between gap-3 shrink-0">
                  <h3 className="text-base sm:text-lg font-bold text-amber-200 flex items-center gap-2">
                    <Scroll className="w-4 h-4 text-amber-400" />
                    <span>
                      {editingRule
                        ? t('codex.modalEditTitle', 'Редактировать правило')
                        : t('codex.modalNewTitle', 'Новое домашнее правило')}
                    </span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-amber-200 hover:bg-slate-800/70 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 space-y-4 overflow-y-auto ud-homm-scroll flex-1 min-h-0">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-8 space-y-1">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-300/85">
                        {t('codex.fieldTitle', 'Название правила *')}
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={140}
                        value={formState.title}
                        onChange={(e) => setFormState((p) => ({ ...p, title: e.target.value }))}
                        placeholder={t('codex.fieldTitlePh', 'Например: Фланкирование и критические удары')}
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                      />
                    </div>
                    <div className="sm:col-span-4 space-y-1">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-300/85">
                        {t('codex.fieldSection', 'Раздел')}
                      </label>
                      <FantasySelect
                        value={formState.category}
                        onChange={(val) => setFormState((p) => ({ ...p, category: val }))}
                        options={categoryOptions}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-300/85">
                      {t('codex.fieldSummary', 'Краткое пояснение')}
                    </label>
                    <input
                      type="text"
                      maxLength={240}
                      value={formState.summary}
                      onChange={(e) => setFormState((p) => ({ ...p, summary: e.target.value }))}
                      placeholder={t('codex.fieldSummaryPh', 'Короткая строка, которая видна в оглавлении (необязательно)')}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-300/85">
                      {t('codex.fieldContent', 'Описание правила *')}
                    </label>
                    <textarea
                      required
                      rows={8}
                      value={formState.content}
                      onChange={(e) => setFormState((p) => ({ ...p, content: e.target.value }))}
                      placeholder={t('codex.fieldContentPh', 'Опишите правило, условия применения и примеры. Формулы бросков вроде 1d6 или 2d8+3 станут кликабельными.')}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400 leading-relaxed resize-y"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {t('codex.fieldDmNote', 'Заметка для Мастера (игроки не видят)')}
                    </label>
                    <textarea
                      rows={3}
                      value={formState.dmNote}
                      onChange={(e) => setFormState((p) => ({ ...p, dmNote: e.target.value }))}
                      placeholder={t('codex.fieldDmNotePh', 'Личные пометки, баланс или исключения (необязательно)')}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900/75 border border-slate-700/80 text-xs sm:text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70 resize-y"
                    />
                  </div>

                  <div className="flex flex-wrap gap-5 pt-1">
                    <FantasyCheckbox
                      checked={formState.isPinned}
                      onChange={(checked) => setFormState((p) => ({ ...p, isPinned: checked }))}
                      label={t('codex.checkPin', 'Закрепить вверху списка')}
                    />
                    <FantasyCheckbox
                      checked={formState.hiddenForPlayers}
                      onChange={(checked) =>
                        setFormState((p) => ({ ...p, hiddenForPlayers: checked }))
                      }
                      label={t('codex.checkDraft', 'Скрыть от игроков (черновик)')}
                    />
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-amber-500/20 flex items-center justify-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-white cursor-pointer"
                  >
                    {t('common.cancel', 'Отмена')}
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-xl bg-amber-500/22 hover:bg-amber-500/35 border border-amber-400/75 text-amber-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {saving
                      ? t('codex.saving', 'Сохранение…')
                      : editingRule
                      ? t('codex.save', 'Сохранить')
                      : t('codex.publish', 'Опубликовать правило')}
                  </button>
                </div>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* Delete Confirmation Modal */}
      {ruleToDelete &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[9993] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm font-serif"
            onClick={() => setRuleToDelete(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl bg-slate-950 border border-rose-500/45 p-5 space-y-4 shadow-2xl"
            >
              <h4 className="text-base font-bold text-rose-200">{t('codex.deleteConfirmTitle', 'Удалить правило?')}</h4>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {t('codex.deleteConfirmBody', 'Запись «{name}» будет удалена из Летописи этого мира.').replace('{name}', ruleToDelete.title)}
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRuleToDelete(null)}
                  className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  {t('common.cancel', 'Отмена')}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="px-4 py-2 rounded-xl bg-rose-950/80 hover:bg-rose-900 border border-rose-500/50 text-rose-200 text-xs font-bold cursor-pointer"
                >
                  {t('common.delete', 'Удалить')}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

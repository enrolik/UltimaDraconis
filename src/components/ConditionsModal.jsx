import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Eye, X, Check, Search, RotateCcw } from 'lucide-react';
import { CHARACTER_CONDITIONS } from '../constants/dnd.js';
import { lockBodyScroll } from '../utils/scrollLock.js';
import { useI18n } from '../i18n/useI18n.js';

export default function ConditionsModal({ open, activeConditions = [], onToggle, onClearAll, onClose }) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');

  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;
    return lockBodyScroll();
  }, [open]);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  const activeSet = new Set(Array.isArray(activeConditions) ? activeConditions : []);
  const localizedConditions = CHARACTER_CONDITIONS.map((cond) => ({
    ...cond,
    displayLabel: t(`condition.${cond.id}.label`, cond.label),
    displayHint: t(`condition.${cond.id}.hint`, cond.ruleHint)
  }));
  const normalizedQuery = query.trim().toLowerCase();
  const filtered = localizedConditions.filter((cond) => {
    if (!normalizedQuery) return true;
    return (
      cond.displayLabel.toLowerCase().includes(normalizedQuery) ||
      cond.displayHint.toLowerCase().includes(normalizedQuery) ||
      cond.label.toLowerCase().includes(normalizedQuery)
    );
  });

  const activeList = localizedConditions.filter((c) => activeSet.has(c.id));

  return createPortal(
    <div
      className="fixed inset-0 z-[9995] bg-black/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 font-serif"
      role="dialog"
      aria-modal="true"
      aria-label={t('conditions.title', 'Состояния персонажа')}
      onMouseDown={() => onClose?.()}
    >
      <div
        className="ud-ornate ud-modal-polish w-full max-w-4xl max-h-[88dvh] flex flex-col overflow-hidden text-slate-100"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="shrink-0 px-5 sm:px-6 py-4 border-b border-amber-500/25 flex items-center justify-between gap-4 bg-[#141014]">
          <div className="min-w-0 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg border border-teal-400/35 bg-teal-950/40 flex items-center justify-center shrink-0">
              <Eye className="w-4.5 h-4.5 text-teal-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-bold text-amber-200 leading-tight">
                {t('conditions.title', 'Состояния персонажа')}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {activeList.length > 0
                  ? t(
                      'conditions.activeSummary',
                      'Активно состояний: {count}. Нажмите на карточку, чтобы снять или добавить.'
                    ).replace('{count}', String(activeList.length))
                  : t('conditions.emptySummary', 'Нажмите на состояние, чтобы наложить его на персонажа.')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeList.length > 0 && (
              <button
                type="button"
                onClick={() => onClearAll?.()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700/80 bg-slate-900/70 text-xs font-semibold text-slate-300 hover:border-amber-400/45 hover:text-amber-200 transition-colors cursor-pointer"
                title={t('conditions.clearAllTitle', 'Снять все активные состояния')}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t('conditions.clearAll', 'Снять все')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onClose?.()}
              className="ud-modal-close w-8 h-8 flex items-center justify-center shrink-0 cursor-pointer"
              aria-label={t('common.close', 'Закрыть')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Search + active summary strip */}
        <div className="shrink-0 px-5 sm:px-6 py-3 border-b border-amber-500/15 bg-[#110e12] flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('conditions.searchPlaceholder', 'Найти состояние или эффект...')}
              className="w-full pl-9 pr-8 py-1.5 rounded-lg bg-[#0b090c] border border-amber-500/25 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-teal-400/60 transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={t('common.clearSearch', 'Очистить поиск')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-amber-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {activeList.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              {activeList.map((cond) => (
                <button
                  key={cond.id}
                  type="button"
                  onClick={() => onToggle?.(cond.id)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-teal-400/40 bg-teal-950/50 text-[11px] font-semibold text-teal-200 hover:bg-teal-900/60 transition-colors cursor-pointer"
                  title={t('conditions.clickToRemove', 'Нажмите, чтобы снять')}
                >
                  <span>{cond.displayLabel}</span>
                  <X className="w-3 h-3 opacity-80" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Scrollable clean grid with high-contrast untruncated effects */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-4 bg-[#0d0a0e]">
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">
              {t('conditions.notFound', 'По запросу «{query}» ничего не найдено.').replace('{query}', query)}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filtered.map((cond) => {
                const isActive = activeSet.has(cond.id);
                return (
                  <button
                    key={cond.id}
                    type="button"
                    onClick={() => onToggle?.(cond.id)}
                    aria-pressed={isActive}
                    className={`w-full text-left rounded-xl p-4 border transition-all cursor-pointer flex flex-col gap-2 ${
                      isActive
                        ? 'bg-[#112224] border-teal-400/65 shadow-[0_0_18px_rgba(45,212,191,0.12)]'
                        : 'bg-[#151217] border-slate-700/60 hover:border-amber-400/45 hover:bg-[#1a161d]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`text-base font-bold leading-snug ${
                          isActive ? 'text-teal-200' : 'text-amber-100'
                        }`}
                      >
                        {cond.displayLabel}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold shrink-0 border ${
                          isActive
                            ? 'bg-teal-500/20 border-teal-400/50 text-teal-200'
                            : 'bg-slate-900/70 border-slate-700/70 text-slate-400'
                        }`}
                      >
                        {isActive && <Check className="w-3 h-3" />}
                        <span>{isActive ? t('conditions.active', 'Активно') : t('conditions.select', 'Выбрать')}</span>
                      </span>
                    </div>

                    <p className="text-[13px] text-slate-200/90 leading-relaxed whitespace-normal break-words">
                      {cond.displayHint}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

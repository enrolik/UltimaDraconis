import { useEffect, useState } from 'react';
import { ChevronsDown, ChevronsUp, Minus, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { formatMod, getBreakdownSegmentStyle } from '../utils/dndHelpers.js';
import { useI18n } from '../i18n/useI18n.js';

function DieVectorIcon({ sides = 20, className = 'w-5 h-5' }) {
  if (sides === 4) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <path d="M12 3.5 3.5 19h17L12 3.5Z" />
        <path d="M12 3.5v11.5" />
        <path d="M3.5 19 12 15l8.5 4" />
      </svg>
    );
  }

  if (sides === 6) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <rect x="4" y="4" width="16" height="16" rx="3" />
        <circle cx="9" cy="9" r="0.9" fill="currentColor" />
        <circle cx="15" cy="9" r="0.9" fill="currentColor" />
        <circle cx="12" cy="12" r="0.9" fill="currentColor" />
        <circle cx="9" cy="15" r="0.9" fill="currentColor" />
        <circle cx="15" cy="15" r="0.9" fill="currentColor" />
      </svg>
    );
  }

  if (sides === 8) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <path d="M12 2.5 4 12l8 9.5 8-9.5-8-9.5Z" />
        <path d="M4 12h16" />
        <path d="M12 2.5 12 21.5" />
      </svg>
    );
  }

  if (sides === 10) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <path d="M12 2.5 4.5 11.5 12 21.5l7.5-10L12 2.5Z" />
        <path d="M4.5 11.5 12 14.5l7.5-3" />
        <path d="M12 2.5v12" />
      </svg>
    );
  }

  if (sides === 12) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <path d="M12 2.5 20.5 8.8 17.3 19H6.7L3.5 8.8 12 2.5Z" />
        <path d="M12 6.8 16.5 10.1 14.8 15.5H9.2L7.5 10.1 12 6.8Z" />
        <path d="M12 2.5v4.3" />
        <path d="m20.5 8.8-4 1.3" />
        <path d="m17.3 19-2.5-3.5" />
        <path d="m6.7 19 2.5-3.5" />
        <path d="m3.5 8.8 4 1.3" />
      </svg>
    );
  }

  if (sides === 100) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <circle cx="8" cy="8.5" r="2.5" />
        <circle cx="16" cy="15.5" r="2.5" />
        <path d="m17.5 6.5-11 11" />
      </svg>
    );
  }

  // Классический векторный икосаэдр d20 в стиле иконок листа персонажа
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 2.2 20.2 7v10L12 21.8 3.8 17V7L12 2.2Z" />
      <path d="M12 2.2 7.2 9.4h9.6L12 2.2Z" />
      <path d="m7.2 9.4 4.8 7.8 4.8-7.8" />
      <path d="m3.8 7 3.4 2.4-3.4 7.6" />
      <path d="m20.2 7-3.4 2.4 3.4 7.6" />
      <path d="m3.8 17 8.2.2 8.2-.2" />
      <path d="M12 17.2v4.6" />
    </svg>
  );
}

const TOP_DICE_ROW = [4, 6, 8, 10];
const BOTTOM_DICE_ROW = [12, 20, 100];

export default function DiceDrawer({
  localRolls,
  rollFeedOpen,
  setRollFeedOpen,
  onClearRolls,
  diceDrawerOpen,
  setDiceDrawerOpen,
  quickDiceCounts,
  setQuickDiceCounts,
  onRollQuickPool,
  battleActive = false,
  hasFooter = true
}) {
  const { language, t } = useI18n();
  const timeLocale = language === 'uk' ? 'uk-UA' : language === 'en' ? 'en-US' : 'ru-RU';
  const [quickModifier, setQuickModifier] = useState(0);
  const [footerOffset, setFooterOffset] = useState(0);

  useEffect(() => {
    if (!hasFooter || battleActive || typeof window === 'undefined') {
      const id = window.requestAnimationFrame(() => setFooterOffset(0));
      return () => window.cancelAnimationFrame(id);
    }
    let rafId = 0;
    const updateOffset = () => {
      rafId = 0;
      const footerEl = document.getElementById('ud-site-footer');
      if (!footerEl) {
        setFooterOffset((prev) => (prev === 0 ? prev : 0));
        return;
      }
      const rect = footerEl.getBoundingClientRect();
      const overlap = Math.max(0, Math.ceil(window.innerHeight - rect.top));
      setFooterOffset((prev) => (Math.abs(prev - overlap) > 0.5 ? overlap : prev));
    };
    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateOffset);
    };
    updateOffset();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    if (ro && document.body) ro.observe(document.body);
    const footerEl = document.getElementById('ud-site-footer');
    if (ro && footerEl) ro.observe(footerEl);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      ro?.disconnect();
    };
  }, [hasFooter, battleActive]);

  const selectedEntries = Object.entries(quickDiceCounts).filter(([, qty]) => qty > 0);
  const hasSelection = selectedEntries.length > 0;
  const modSuffix =
    quickModifier > 0 ? ` + ${quickModifier}` : quickModifier < 0 ? ` − ${Math.abs(quickModifier)}` : '';
  const poolSummary = hasSelection
    ? `${selectedEntries.map(([s, q]) => `${q}d${s}`).join(' + ')}${modSuffix}`
    : '';

  const incrementDie = (sides) => {
    setQuickDiceCounts((prev) => ({
      ...prev,
      [sides]: Math.min(30, (prev[sides] || 0) + 1)
    }));
  };

  const decrementDie = (sides) => {
    setQuickDiceCounts((prev) => {
      const next = { ...prev };
      if ((next[sides] || 0) <= 1) delete next[sides];
      else next[sides] -= 1;
      return next;
    });
  };

  const footerClearanceStyle =
    !battleActive && hasFooter && footerOffset > 0
      ? { bottom: `${footerOffset + 12}px` }
      : undefined;

  return (
    <div
      style={footerClearanceStyle}
      className={`fixed right-3 sm:right-4 z-[130] flex flex-col items-end gap-2 ${
        battleActive
          ? 'bottom-[max(146px,calc(env(safe-area-inset-bottom)+140px))] sm:bottom-4'
          : 'bottom-[max(12px,env(safe-area-inset-bottom))] sm:bottom-4'
      }`}
    >
      {rollFeedOpen && localRolls.length > 0 && (
        <div className="ud-ornate ud-modal-polish w-[min(368px,calc(100vw-24px))] max-h-[min(320px,55dvh)] flex flex-col bg-slate-950/88 backdrop-blur-2xl border border-amber-400/30 rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.85),0_0_30px_rgba(245,158,11,0.08)] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-amber-500/10 via-slate-900/60 to-transparent border-b border-amber-200/15 shrink-0">
            <div className="flex items-center gap-2">
              <DieVectorIcon
                sides={20}
                className="w-4 h-4 text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.45)] shrink-0"
              />
              <span className="text-[11px] font-serif font-bold uppercase tracking-wider text-amber-300">
                {t('dice.logTitle', 'Журнал бросков')}
              </span>
            </div>
            <div className="flex items-center gap-1">
              {onClearRolls && (
                <button
                  type="button"
                  onClick={onClearRolls}
                  className="px-2 py-1 rounded-lg text-[10px] font-serif font-semibold text-slate-400 hover:text-rose-300 hover:bg-rose-950/50 transition-colors flex items-center gap-1"
                  title={t('dice.clearLogTitle', 'Очистить журнал бросков')}
                >
                  <Trash2 className="w-3 h-3" />
                  <span>{t('dice.clear', 'Очистить')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setRollFeedOpen(false)}
                className="ud-modal-close p-1.5 sm:p-1"
                title={t('dice.hideLog', 'Скрыть журнал')}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="overflow-y-auto p-3 space-y-2">
            {localRolls.map((r, idx) => {
              const isLatest = idx === 0;
              const hasRolls = Array.isArray(r.rolls) && r.rolls.length > 0;
              const hasBreakdown = Array.isArray(r.damageBreakdown) && r.damageBreakdown.length > 0;
              const timeStr = r.timestamp
                ? new Date(r.timestamp).toLocaleTimeString(timeLocale, {
                    hour: '2-digit',
                    minute: '2-digit'
                  })
                : '';

              return (
                <div
                  key={r.id}
                  className={`relative p-2.5 rounded-xl border transition-all overflow-hidden ${
                    r.isCrit
                      ? 'bg-gradient-to-r from-emerald-950/65 via-slate-900/75 to-slate-950/80 border-emerald-400/45 shadow-[0_0_16px_rgba(16,185,129,0.12)]'
                      : r.isFumble
                      ? 'bg-gradient-to-r from-rose-950/65 via-slate-900/75 to-slate-950/80 border-rose-400/45 shadow-[0_0_16px_rgba(244,63,94,0.12)]'
                      : isLatest
                      ? 'bg-gradient-to-r from-amber-500/12 via-slate-900/75 to-slate-950/80 border-amber-300/35 shadow-[0_0_16px_rgba(245,158,11,0.08)]'
                      : 'bg-slate-900/55 border-slate-800/85 hover:border-amber-200/25'
                  }`}
                >
                  <div
                    aria-hidden="true"
                    className={`absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full ${
                      r.isCrit
                        ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]'
                        : r.isFumble
                        ? 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.7)]'
                        : isLatest
                        ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)]'
                        : 'bg-slate-700'
                    }`}
                  />

                  <div className="flex items-center justify-between gap-3 pl-2">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-serif font-bold text-xs text-slate-100 truncate">
                          {r.label}
                        </span>
                        {timeStr && (
                          <span className="text-[10px] font-mono tabular-nums text-slate-500 shrink-0">
                            {timeStr}
                          </span>
                        )}
                      </div>

                      {hasBreakdown ? (
                        <div className="space-y-1">
                          {r.damageBreakdown.map((seg, segIdx) => {
                            const segStyle = getBreakdownSegmentStyle(seg.label, seg.category);
                            const segRolls = Array.isArray(seg.rolls) ? seg.rolls : [];
                            return (
                              <div
                                key={`${r.id}_seg_${segIdx}`}
                                className="flex items-center justify-between gap-1.5 rounded-lg bg-slate-950/65 border border-slate-800/80 px-1.5 py-1"
                              >
                                <div className="flex flex-wrap items-center gap-1 min-w-0">
                                  <span
                                    className={`px-1.5 py-0.5 rounded border text-[9px] font-serif font-bold leading-none shrink-0 ${segStyle.badge}`}
                                  >
                                    {seg.label}
                                  </span>
                                  {seg.formula && (
                                    <span className="text-[9px] font-mono text-slate-400">
                                      {seg.formula}
                                    </span>
                                  )}
                                  {segRolls.slice(0, 6).map((val, rollIdx) => (
                                    <span
                                      key={`${r.id}_${segIdx}_${rollIdx}`}
                                      className="px-1 py-0.5 rounded bg-slate-900 border border-slate-700/80 font-mono tabular-nums text-[10px] font-bold leading-none text-slate-100"
                                    >
                                      {val}
                                    </span>
                                  ))}
                                  {segRolls.length > 6 && (
                                    <span className="text-[9px] font-mono text-slate-400">
                                      +{segRolls.length - 6}
                                    </span>
                                  )}
                                  {seg.modifier !== 0 && segRolls.length > 0 && (
                                    <span
                                      className={`text-[10px] font-mono tabular-nums font-bold ${
                                        seg.modifier > 0
                                          ? 'text-emerald-300/90'
                                          : 'text-rose-300/90'
                                      }`}
                                    >
                                      {formatMod(seg.modifier)}
                                    </span>
                                  )}
                                </div>
                                <span
                                  className={`text-[11px] font-mono tabular-nums font-extrabold shrink-0 ${segStyle.total}`}
                                >
                                  = {seg.total}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1">
                          {r.formula && (
                            <span className="text-[10px] font-mono text-slate-400 mr-0.5">
                              {r.formula}
                            </span>
                          )}
                          {hasRolls &&
                            r.rolls.slice(0, 8).map((val, rollIdx) => (
                              <span
                                key={`${r.id}_${rollIdx}`}
                                className={`px-1.5 py-0.5 rounded-md border font-mono tabular-nums text-[10px] font-bold leading-none ${
                                  r.isCrit && val === 20
                                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                                    : r.isFumble && val === 1
                                    ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                                    : 'bg-slate-950/85 border-slate-700/80 text-slate-200'
                                }`}
                              >
                                {val}
                              </span>
                            ))}
                          {hasRolls && r.rolls.length > 8 && (
                            <span className="text-[10px] font-mono text-slate-400">
                              +{r.rolls.length - 8}
                            </span>
                          )}
                          {r.modifier !== 0 && (
                            <span
                              className={`text-[10px] font-mono tabular-nums font-bold px-1 ${
                                r.modifier > 0
                                  ? 'text-emerald-300/90'
                                  : 'text-rose-300/90'
                              }`}
                            >
                              {formatMod(r.modifier)}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div
                      className={`min-w-[46px] px-2.5 py-1.5 rounded-xl border flex flex-col items-center justify-center shrink-0 ${
                        r.isCrit
                          ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.2)]'
                          : r.isFumble
                          ? 'bg-rose-500/15 border-rose-400/50 text-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.2)]'
                          : isLatest
                          ? 'bg-amber-500/15 border-amber-400/45 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.15)]'
                          : 'bg-slate-950/80 border-slate-700/80 text-amber-300/90'
                      }`}
                    >
                      <span className="font-mono tabular-nums font-extrabold text-base leading-none">
                        {r.total}
                      </span>
                      {(r.isCrit || r.isFumble) && (
                        <span className="text-[9px] font-serif font-bold uppercase tracking-wider mt-0.5 leading-none">
                          {r.isCrit ? t('dice.crit', 'Крит') : t('dice.fumble', 'Провал')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {diceDrawerOpen && (
        <div className="ud-ornate ud-modal-polish w-[min(344px,calc(100vw-24px))] bg-slate-950/92 backdrop-blur-xl border border-amber-500/35 rounded-2xl p-3.5 sm:p-4 shadow-[0_22px_55px_rgba(0,0,0,0.82)] space-y-3.5">
          <div className="flex items-center justify-between border-b border-amber-500/20 pb-2.5">
            <div className="flex items-center gap-2">
              <DieVectorIcon sides={20} className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="text-xs font-serif font-bold uppercase tracking-wider text-amber-300">
                {t('dice.quickTitle', 'Быстрые кубы')}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {(hasSelection || quickModifier !== 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setQuickDiceCounts({});
                    setQuickModifier(0);
                  }}
                  className="ud-btn-obsidian px-2.5 py-1 text-[11px] flex items-center gap-1"
                  title={t('dice.resetTitle', 'Очистить выбранные кубы и модификатор')}
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{t('dice.reset', 'Сброс')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setDiceDrawerOpen(false)}
                className="ud-modal-close p-1.5 sm:p-1"
                title={t('common.close', 'Закрыть')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="grid grid-cols-4 gap-2">
              {TOP_DICE_ROW.map((sides) => {
                const count = quickDiceCounts[sides] || 0;
                const isSelected = count > 0;
                return (
                  <div
                    key={sides}
                    className={`relative h-[64px] rounded-xl border transition-all select-none ${
                      isSelected
                        ? 'bg-amber-500/15 border-amber-400/75 text-amber-200 shadow-inner shadow-amber-500/10'
                        : 'bg-slate-900/75 border-slate-800 hover:border-amber-500/45 text-slate-200 hover:bg-slate-900'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => incrementDie(sides)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        if (isSelected) decrementDie(sides);
                      }}
                      title={
                        isSelected
                          ? `d${sides} (${t('dice.selectedCount', 'выбрано:')} ${count}) — ${t('dice.dieHelp', 'ЛКМ: +1, ПКМ или «−»: убрать')}`
                          : `${t('dice.addDie', 'Добавить')} d${sides} ${t('dice.toRoll', 'в бросок')}`
                      }
                      className="w-full h-full flex flex-col items-center justify-center gap-1 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                    >
                      <DieVectorIcon
                        sides={sides}
                        className={`w-5 h-5 transition-transform ${
                          isSelected
                            ? 'text-amber-300 scale-105'
                            : 'text-amber-400/80'
                        }`}
                      />
                      <span className="font-mono tabular-nums text-[11px] font-bold leading-none">
                        d{sides}
                      </span>
                    </button>

                    {isSelected && (
                      <>
                        <span className="absolute top-1 right-1.5 text-[10px] font-mono tabular-nums font-extrabold text-amber-300 pointer-events-none">
                          ×{count}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            decrementDie(sides);
                          }}
                          title={`${t('dice.removeOneDie', 'Убрать один')} d${sides}`}
                          className="absolute top-1 left-1 w-4 h-4 rounded-md bg-slate-950/90 hover:bg-rose-950 border border-slate-700/80 hover:border-rose-500/60 text-slate-300 hover:text-rose-200 flex items-center justify-center text-[10px] leading-none transition-colors"
                        >
                          <Minus className="w-2.5 h-2.5" />
                        </button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {BOTTOM_DICE_ROW.map((sides) => {
                const count = quickDiceCounts[sides] || 0;
                const isSelected = count > 0;
                return (
                  <div
                    key={sides}
                    className={`relative h-[64px] rounded-xl border transition-all select-none ${
                      isSelected
                        ? 'bg-amber-500/15 border-amber-400/75 text-amber-200 shadow-inner shadow-amber-500/10'
                        : 'bg-slate-900/75 border-slate-800 hover:border-amber-500/45 text-slate-200 hover:bg-slate-900'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => incrementDie(sides)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        if (isSelected) decrementDie(sides);
                      }}
                      title={
                        isSelected
                          ? `d${sides} (${t('dice.selectedCount', 'выбрано:')} ${count}) — ${t('dice.dieHelp', 'ЛКМ: +1, ПКМ или «−»: убрать')}`
                          : `${t('dice.addDie', 'Добавить')} d${sides} ${t('dice.toRoll', 'в бросок')}`
                      }
                      className="w-full h-full flex flex-col items-center justify-center gap-1 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                    >
                      <DieVectorIcon
                        sides={sides}
                        className={`w-5 h-5 transition-transform ${
                          isSelected
                            ? 'text-amber-300 scale-105'
                            : 'text-amber-400/80'
                        }`}
                      />
                      <span className="font-mono tabular-nums text-[11px] font-bold leading-none">
                        d{sides}
                      </span>
                    </button>

                    {isSelected && (
                      <>
                        <span className="absolute top-1 right-1.5 text-[10px] font-mono tabular-nums font-extrabold text-amber-300 pointer-events-none">
                          ×{count}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            decrementDie(sides);
                          }}
                          title={`${t('dice.removeOneDie', 'Убрать один')} d${sides}`}
                          className="absolute top-1 left-1 w-4 h-4 rounded-md bg-slate-950/90 hover:bg-rose-950 border border-slate-700/80 hover:border-rose-500/60 text-slate-300 hover:text-rose-200 flex items-center justify-center text-[10px] leading-none transition-colors"
                        >
                          <Minus className="w-2.5 h-2.5" />
                        </button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                onRollQuickPool({
                  mode: 'advantage',
                  modifier: quickModifier
                })
              }
              title={`${t('dice.advTitle', 'Бросить 2d20 с преимуществом (выбирается больший)')}${
                quickModifier !== 0 ? ` ${formatMod(quickModifier)}` : ''
              }`}
              className="h-10 sm:h-9 px-2.5 rounded-md bg-emerald-950/45 hover:bg-emerald-900/55 border border-emerald-500/40 hover:border-emerald-400 text-emerald-300 text-xs font-serif font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <ChevronsUp className="w-4 h-4 shrink-0" />
              <span className="truncate">{t('dice.advantage', 'Преимущество')}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onRollQuickPool({
                  mode: 'disadvantage',
                  modifier: quickModifier
                })
              }
              title={`${t('dice.disTitle', 'Бросить 2d20 с помехой (выбирается меньший)')}${
                quickModifier !== 0 ? ` ${formatMod(quickModifier)}` : ''
              }`}
              className="h-10 sm:h-9 px-2.5 rounded-md bg-rose-950/45 hover:bg-rose-900/55 border border-rose-500/40 hover:border-rose-400 text-rose-300 text-xs font-serif font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
            >
              <ChevronsDown className="w-4 h-4 shrink-0" />
              <span className="truncate">{t('dice.disadvantage', 'Помеха')}</span>
            </button>
          </div>

          <div className="flex items-center gap-2 pt-0.5">
            <div className="flex items-center bg-slate-900 border border-amber-500/25 rounded-md p-1 shrink-0">
              <button
                type="button"
                onClick={() => setQuickModifier((m) => Math.max(-20, m - 1))}
                title={t('dice.modDec', 'Уменьшить модификатор')}
                className="w-8 h-8 sm:w-7 sm:h-7 rounded hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setQuickModifier(0)}
                title={t('dice.modReset', 'Модификатор к броску (нажмите для сброса в 0)')}
                className={`min-w-[44px] px-1.5 text-center font-mono tabular-nums text-xs font-bold transition-colors ${
                  quickModifier === 0
                    ? 'text-slate-400'
                    : quickModifier > 0
                    ? 'text-emerald-300'
                    : 'text-rose-300'
                }`}
              >
                {formatMod(quickModifier)}
              </button>
              <button
                type="button"
                onClick={() => setQuickModifier((m) => Math.min(30, m + 1))}
                title={t('dice.modInc', 'Увеличить модификатор')}
                className="w-8 h-8 sm:w-7 sm:h-7 rounded hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              disabled={!hasSelection}
              onClick={() => onRollQuickPool({ modifier: quickModifier })}
              className="ud-btn-gold flex-1 h-10 sm:h-9 px-3 active:scale-[0.98] disabled:opacity-45 font-serif font-bold text-xs truncate transition-all"
            >
              {hasSelection ? `${t('dice.rollPool', 'Кинуть')} · ${poolSummary}` : t('dice.pickDice', 'Выберите кубы')}
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2">
        {localRolls.length > 0 && (
          <button
            type="button"
            onClick={() => setRollFeedOpen(!rollFeedOpen)}
            className="px-3.5 py-2 rounded-2xl bg-slate-950/85 backdrop-blur-xl border border-amber-400/35 hover:border-amber-300/70 text-xs font-serif font-bold text-amber-200 shadow-2xl transition-colors flex items-center gap-2"
          >
            <span className="text-slate-400 font-normal">{t('dice.lastRoll', 'Бросок:')}</span>
            <span className="font-mono tabular-nums font-extrabold text-amber-300">
              {localRolls[0].total}
            </span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setDiceDrawerOpen(!diceDrawerOpen)}
          className={`p-1 bg-transparent border-0 flex items-center justify-center transition-all hover:scale-105 active:scale-95 focus:outline-none ${
            diceDrawerOpen
              ? 'text-amber-200 drop-shadow-[0_0_10px_rgba(253,224,71,0.9)] drop-shadow-[0_0_22px_rgba(245,158,11,0.75)]'
              : 'text-amber-300 hover:text-amber-200 drop-shadow-[0_0_8px_rgba(251,191,36,0.75)] drop-shadow-[0_0_18px_rgba(245,158,11,0.55)] hover:drop-shadow-[0_0_12px_rgba(253,224,71,0.95)]'
          }`}
          title={t('dice.quickTitle', 'Быстрые кубы')}
          aria-label={t('dice.quickTitle', 'Быстрые кубы')}
        >
          <DieVectorIcon sides={20} className="w-11 h-11" />
        </button>
      </div>
    </div>
  );
}

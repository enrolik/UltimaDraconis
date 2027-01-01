import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Dices, Pencil, Sword, X } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n.js';

function resolveModifierText(bonus) {
  const n = Number(bonus) || 0;
  if (n > 0) return `+${n}`;
  if (n < 0) return `${n}`;
  return '+0';
}

export default function InitiativeRollOverlay({
  rollEvent,
  isDM = false,
  actorUid = '',
  onRollEntry,
  onManualEntry,
  onRollAll,
  onStartCombat,
  onClose
}) {
  const { t } = useI18n();
  const entries = useMemo(() => {
    const raw = Array.isArray(rollEvent?.entries) ? rollEvent.entries : [];
    const results = rollEvent?.results && typeof rollEvent.results === 'object'
      ? rollEvent.results
      : {};
    return raw
      .filter((e) => e && (isDM || !e.hiddenForPlayers))
      .map((e) => {
        const res = results[e.id];
        return res ? { ...e, ...res } : e;
      });
  }, [rollEvent, isDM]);

  const [manualDrafts, setManualDrafts] = useState({});
  const [editingIds, setEditingIds] = useState({});
  const [spinningMap, setSpinningMap] = useState({});
  const [spinNumbers, setSpinNumbers] = useState({});
  const prevRolledAtRef = useRef({});
  const spinTimersRef = useRef({});

  const rollId = rollEvent?.id || '';

  // Clear local UI state when a new initiative lobby starts
  useEffect(() => {
    prevRolledAtRef.current = {};
    const timers = spinTimersRef.current;
    Object.values(timers).forEach(clearTimeout);
    spinTimersRef.current = {};
    const resetTid = setTimeout(() => {
      setManualDrafts({});
      setEditingIds({});
      setSpinningMap({});
      setSpinNumbers({});
    }, 0);
    return () => {
      clearTimeout(resetTid);
      Object.values(spinTimersRef.current).forEach(clearTimeout);
      spinTimersRef.current = {};
    };
  }, [rollId]);

  // Trigger a brief tumbling d20 animation whenever a combatant rolls dice
  useEffect(() => {
    if (!rollId || entries.length === 0) return;

    entries.forEach((entry) => {
      if (!entry?.id) return;
      const stamped = Number(entry.rolledAt) || 0;
      const prevStamp = prevRolledAtRef.current[entry.id] || 0;
      if (entry.ready && !entry.manual && stamped > 0 && stamped !== prevStamp) {
        prevRolledAtRef.current[entry.id] = stamped;
        if (spinTimersRef.current[entry.id]) {
          clearTimeout(spinTimersRef.current[entry.id]);
        }
        const startTid = setTimeout(() => {
          setSpinningMap((prev) => ({ ...prev, [entry.id]: true }));
        }, 0);
        spinTimersRef.current[`start_${entry.id}`] = startTid;
        spinTimersRef.current[entry.id] = setTimeout(() => {
          setSpinningMap((prev) => {
            if (!prev[entry.id]) return prev;
            const next = { ...prev };
            delete next[entry.id];
            return next;
          });
        }, 720);
      } else if (entry.ready && entry.manual && stamped > 0) {
        prevRolledAtRef.current[entry.id] = stamped;
      }
    });
  }, [rollId, entries]);

  // Tumble random d20 faces for any currently spinning entry
  const spinKey = Object.keys(spinningMap)
    .filter((id) => spinningMap[id])
    .sort()
    .join('|');
  useEffect(() => {
    if (!spinKey) return undefined;
    const ids = spinKey.split('|').filter(Boolean);
    const interval = setInterval(() => {
      setSpinNumbers((prev) => {
        const next = { ...prev };
        ids.forEach((id) => {
          next[id] = 1 + Math.floor(Math.random() * 20);
        });
        return next;
      });
    }, 60);
    return () => clearInterval(interval);
  }, [spinKey]);

  if (!rollEvent || entries.length === 0 || typeof document === 'undefined') return null;

  const readyCount = entries.filter((e) => Boolean(e.ready)).length;
  const totalCount = entries.length;
  const allReady = readyCount === totalCount;
  const isAnySpinning = Boolean(spinKey);

  const displayEntries = [...entries].sort((a, b) => {
    const aReady = a.ready && !spinningMap[a.id] ? 1 : 0;
    const bReady = b.ready && !spinningMap[b.id] ? 1 : 0;
    if (aReady !== bReady) return bReady - aReady;
    if (aReady && bReady) {
      return (
        (Number(b.total) || 0) - (Number(a.total) || 0) ||
        (Number(b.nat) || 0) - (Number(a.nat) || 0) ||
        String(a.name || '').localeCompare(String(b.name || ''))
      );
    }
    return String(a.name || '').localeCompare(String(b.name || ''));
  });

  const rankById = displayEntries.reduce((acc, entry) => {
    const isLanded = Boolean(entry.ready) && !spinningMap[entry.id];
    if (isLanded) {
      acc.count += 1;
      acc.map[entry.id] = acc.count;
    }
    return acc;
  }, { count: 0, map: {} }).map;

  const canControlEntry = (entry) => {
    if (isDM) return true;
    return Boolean(actorUid && entry.ownerId && entry.ownerId === actorUid);
  };

  const commitManualValue = (entry) => {
    const raw = manualDrafts[entry.id];
    if (raw === undefined || String(raw).trim() === '') return;
    const parsed = parseInt(String(raw).trim(), 10);
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.max(-10, Math.min(99, parsed));
    onManualEntry?.(entry.id, clamped);
    setEditingIds((prev) => {
      if (!prev[entry.id]) return prev;
      const next = { ...prev };
      delete next[entry.id];
      return next;
    });
    setManualDrafts((prev) => ({ ...prev, [entry.id]: '' }));
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[10010] bg-black/78 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 font-serif"
      role="dialog"
      aria-modal="true"
      aria-label={t('initOverlay.aria')}
    >
      <div
        className="ud-ornate w-full max-w-2xl max-h-[88dvh] flex flex-col overflow-hidden bg-gradient-to-b from-[#161210]/96 to-[#0c0a09]/98 border border-amber-400/45 rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.85),0_0_40px_rgba(245,158,11,0.14)] text-slate-100"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="relative px-4 sm:px-5 py-4 border-b border-amber-500/25 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
              <Dices
                className={`w-5 h-5 text-amber-300 ${
                  allReady && !isAnySpinning ? '' : 'ud-init-header-spin'
                }`}
              />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-[0.28em] text-amber-300/80">
                {t('initOverlay.eyebrow')}
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#ebd39c] tracking-wide truncate">
                {allReady ? t('initOverlay.titleReady') : t('initOverlay.titleRolling')}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            title={isDM ? t('initOverlay.closeDm') : t('initOverlay.closePlayer')}
            className="ud-modal-close w-8 h-8 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Combatants list */}
        <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-5 py-3.5 space-y-2">
          {displayEntries.map((entry) => {
            const isSpinning = Boolean(spinningMap[entry.id]);
            const isLanded = Boolean(entry.ready) && !isSpinning;
            const isManual = Boolean(entry.manual);
            const nat = entry.nat !== null && entry.nat !== undefined ? Number(entry.nat) : null;
            const bonus = Number(entry.bonus) || 0;
            const total =
              entry.total !== null && entry.total !== undefined ? Number(entry.total) : null;
            const isCrit = isLanded && !isManual && nat === 20;
            const isFumble = isLanded && !isManual && nat === 1;
            const isEnemy = entry.type === 'enemy';
            const canEdit = canControlEntry(entry);
            const isEditingManual = Boolean(editingIds[entry.id]) || (!entry.ready && canEdit);
            const rankNum = rankById[entry.id] || null;

            const shownDie = isSpinning
              ? spinNumbers[entry.id] ?? (nat || 10)
              : isLanded && !isManual && nat !== null
              ? nat
              : null;

            return (
              <div
                key={entry.id}
                className={`flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3 px-3 py-2.5 rounded-xl border transition-all duration-300 ${
                  isCrit
                    ? 'border-amber-300/75 bg-amber-500/15 shadow-[0_0_20px_rgba(245,158,11,0.22)]'
                    : isFumble
                    ? 'border-rose-500/60 bg-rose-950/35'
                    : isLanded
                    ? 'border-amber-500/25 bg-[#191410]/85'
                    : canEdit
                    ? 'border-amber-400/40 bg-[#1c1610]/85'
                    : 'border-slate-800/80 bg-[#110f0e]/70'
                }`}
              >
                {/* Rank number */}
                <span
                  className={`w-6 text-center font-mono text-xs font-bold shrink-0 ${
                    rankNum === 1
                      ? 'text-amber-300'
                      : rankNum
                      ? 'text-slate-400'
                      : 'text-slate-600'
                  }`}
                >
                  {rankNum ? `#${rankNum}` : '·'}
                </span>

                {/* Avatar */}
                <div
                  className={`w-9 h-9 rounded-full overflow-hidden shrink-0 border-2 flex items-center justify-center bg-slate-950 ${
                    isEnemy ? 'border-rose-500/65' : 'border-sky-400/65'
                  }`}
                >
                  {entry.avatar ? (
                    <img
                      src={entry.avatar}
                      alt={entry.name || ''}
                      style={entry.objectPosition ? { objectPosition: entry.objectPosition } : undefined}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs font-bold text-slate-200">
                      {(entry.name || '?').slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>

                {/* Name & formula */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-sm font-bold text-slate-100 truncate">
                      {entry.name || t('initOverlay.defaultName')}
                    </span>
                    {isCrit && (
                      <span className="text-[10px] font-mono font-bold text-amber-300 shrink-0">
                        {t('initOverlay.crit')}
                      </span>
                    )}
                    {isFumble && (
                      <span className="text-[10px] font-mono font-bold text-rose-300 shrink-0">
                        {t('initOverlay.fumble')}
                      </span>
                    )}
                    {isLanded && isManual && (
                      <span className="text-[10px] font-mono text-amber-200/80 shrink-0">
                        {t('initOverlay.manualTag')}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                    {isLanded
                      ? isManual
                        ? t('initOverlay.manualNote').replace('{mod}', resolveModifierText(bonus))
                        : t('initOverlay.rolledNote')
                            .replace('{nat}', String(nat))
                            .replace('{mod}', resolveModifierText(bonus))
                      : isSpinning
                      ? t('initOverlay.spinningNote').replace('{mod}', resolveModifierText(bonus))
                      : canEdit
                      ? t('initOverlay.promptNote').replace('{mod}', resolveModifierText(bonus))
                      : t('initOverlay.waitingNote').replace('{mod}', resolveModifierText(bonus))}
                  </div>
                </div>

                {/* Controls + result */}
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto">
                  {canEdit && (isEditingManual || !entry.ready) && !isSpinning && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingIds((prev) => {
                            if (!prev[entry.id]) return prev;
                            const next = { ...prev };
                            delete next[entry.id];
                            return next;
                          });
                          onRollEntry?.(entry.id);
                        }}
                        title={t('initOverlay.rollD20')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/55 text-amber-200 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Dices className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{t('initOverlay.d20Short')}</span>
                      </button>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          commitManualValue(entry);
                        }}
                        className="flex items-center gap-1"
                      >
                        <input
                          type="number"
                          inputMode="numeric"
                          min={-10}
                          max={99}
                          value={manualDrafts[entry.id] ?? ''}
                          onChange={(e) =>
                            setManualDrafts((prev) => ({
                              ...prev,
                              [entry.id]: e.target.value
                            }))
                          }
                          placeholder={total !== null ? String(total) : '15'}
                          aria-label={t('initOverlay.inputAria').replace('{name}', entry.name || t('initOverlay.defaultName'))}
                          className="w-12 px-1.5 py-1.5 rounded-lg bg-slate-950/90 border border-slate-700 focus:border-amber-400 text-center font-mono text-xs font-bold text-slate-100 placeholder:text-slate-600 focus:outline-none tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <button
                          type="submit"
                          title={t('initOverlay.applyValue')}
                          aria-label={t('initOverlay.applyValue')}
                          className="p-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 transition-colors cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    </>
                  )}

                  {canEdit && entry.ready && !isEditingManual && !isSpinning && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onRollEntry?.(entry.id)}
                        title={t('initOverlay.rerollD20')}
                        aria-label={t('initOverlay.rerollD20')}
                        className="p-1.5 rounded-lg bg-slate-900/75 hover:bg-amber-500/20 border border-slate-700/80 hover:border-amber-400/50 text-slate-300 hover:text-amber-200 transition-colors cursor-pointer"
                      >
                        <Dices className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setManualDrafts((prev) => ({
                            ...prev,
                            [entry.id]: total !== null ? String(total) : ''
                          }));
                          setEditingIds((prev) => ({ ...prev, [entry.id]: true }));
                        }}
                        title={t('initOverlay.enterManual')}
                        aria-label={t('initOverlay.enterManual')}
                        className="p-1.5 rounded-lg bg-slate-900/75 hover:bg-amber-500/20 border border-slate-700/80 hover:border-amber-400/50 text-slate-300 hover:text-amber-200 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {/* Tumbling or landed d20 badge */}
                  {(isSpinning || (isLanded && !isManual && shownDie !== null)) && (
                    <div
                      className={`relative w-9 h-9 flex items-center justify-center shrink-0 rounded-xl border font-mono text-sm font-extrabold tabular-nums ${
                        isSpinning
                          ? 'ud-init-d20-spin bg-slate-900/90 border-slate-700 text-slate-300'
                          : isCrit
                          ? 'ud-init-d20-land bg-amber-500/25 border-amber-300 text-amber-200 shadow-[0_0_16px_rgba(245,158,11,0.35)]'
                          : isFumble
                          ? 'ud-init-d20-land bg-rose-950/75 border-rose-400 text-rose-200'
                          : 'ud-init-d20-land bg-[#201912] border-amber-500/50 text-amber-200'
                      }`}
                    >
                      {shownDie}
                    </div>
                  )}

                  {/* Total score */}
                  <div className="w-10 text-right font-mono tabular-nums shrink-0">
                    {isLanded && total !== null ? (
                      <span
                        className={`text-xl font-extrabold leading-none ${
                          isCrit
                            ? 'text-amber-300'
                            : isFumble
                            ? 'text-rose-300'
                            : 'text-[#ebd39c]'
                        }`}
                      >
                        {total}
                      </span>
                    ) : (
                      <span className="text-lg font-bold text-slate-600">—</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <footer className="px-4 sm:px-5 py-3.5 border-t border-amber-500/20 flex flex-wrap items-center justify-between gap-2.5">
          <div className="text-xs text-slate-400 font-mono tabular-nums">
            {t('initOverlay.readyCount')} <span className="text-amber-300 font-bold">{readyCount}</span> / {totalCount}
            {!isDM && (
              <span className="ml-2 font-serif text-slate-400">
                · {allReady ? t('initOverlay.waitingDm') : t('initOverlay.playerPrompt')}
              </span>
            )}
          </div>

          {isDM && (
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onRollAll}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 hover:border-amber-500/45 text-slate-200 hover:text-amber-200 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Dices className="w-3.5 h-3.5" />
                <span>{allReady ? t('initOverlay.rerollAll') : t('initOverlay.rollRemaining')}</span>
              </button>
              <button
                type="button"
                onClick={onStartCombat}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/25 hover:bg-amber-500/35 border border-amber-400/70 text-amber-100 text-xs font-bold tracking-wide transition-colors cursor-pointer whitespace-nowrap shadow-[0_0_20px_rgba(245,158,11,0.18)]"
              >
                <Sword className="w-3.5 h-3.5" />
                <span>{t('initOverlay.startCombat')}</span>
              </button>
            </div>
          )}
        </footer>
      </div>
    </div>,
    document.body
  );
}

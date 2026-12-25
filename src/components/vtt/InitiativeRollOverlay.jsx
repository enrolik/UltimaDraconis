import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Dices, Sword, X } from 'lucide-react';

function resolveModifierText(bonus) {
  const n = Number(bonus) || 0;
  if (n > 0) return `+${n}`;
  if (n < 0) return `${n}`;
  return '+0';
}

export default function InitiativeRollOverlay({ rollEvent, isDM = false, onClose }) {
  const entries = useMemo(() => {
    const raw = Array.isArray(rollEvent?.entries) ? rollEvent.entries : [];
    return raw.filter((e) => e && (isDM || !e.hiddenForPlayers));
  }, [rollEvent, isDM]);

  const [revealedCount, setRevealedCount] = useState(0);
  const [sortedDone, setSortedDone] = useState(false);
  const [spinNumbers, setSpinNumbers] = useState({});

  const totalCount = entries.length;
  const rollId = rollEvent?.id || '';

  // Rapidly tumble unrevealed dice numbers at ~60ms cadence
  useEffect(() => {
    if (!rollId || totalCount === 0) return undefined;
    if (revealedCount >= totalCount) return undefined;

    const interval = setInterval(() => {
      setSpinNumbers((prev) => {
        const next = { ...prev };
        for (let i = revealedCount; i < totalCount; i += 1) {
          const item = entries[i];
          if (item?.id) next[item.id] = 1 + Math.floor(Math.random() * 20);
        }
        return next;
      });
    }, 60);

    return () => clearInterval(interval);
  }, [rollId, totalCount, revealedCount, entries]);

  // Reset & stagger-reveal each combatant's natural d20 roll
  useEffect(() => {
    if (!rollId || totalCount === 0) return undefined;
    const timers = [];
    timers.push(
      setTimeout(() => {
        setRevealedCount(0);
        setSortedDone(false);
      }, 0)
    );

    const baseDelay = 620;
    const stepDelay = Math.max(130, Math.min(260, Math.floor(1500 / totalCount)));

    for (let i = 0; i < totalCount; i += 1) {
      timers.push(
        setTimeout(() => {
          setRevealedCount(i + 1);
        }, baseDelay + i * stepDelay)
      );
    }

    const revealFinishMs = baseDelay + totalCount * stepDelay + 280;
    timers.push(
      setTimeout(() => {
        setSortedDone(true);
      }, revealFinishMs)
    );

    timers.push(
      setTimeout(() => {
        onClose?.();
      }, revealFinishMs + 3400)
    );

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [rollId, totalCount, onClose]);

  if (!rollEvent || totalCount === 0 || typeof document === 'undefined') return null;

  const displayEntries = sortedDone
    ? [...entries].sort(
        (a, b) =>
          (Number(b.total) || 0) - (Number(a.total) || 0) ||
          (Number(b.nat) || 0) - (Number(a.nat) || 0) ||
          String(a.name || '').localeCompare(String(b.name || ''))
      )
    : entries;

  const isRevealed = (entry) => {
    if (sortedDone) return true;
    const origIdx = entries.findIndex((e) => e.id === entry.id);
    return origIdx !== -1 && origIdx < revealedCount;
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[10010] bg-black/78 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 font-serif"
      role="dialog"
      aria-modal="true"
      aria-label="Бросок инициативы"
      onMouseDown={() => {
        if (sortedDone) onClose?.();
      }}
    >
      <div
        className="ud-ornate w-full max-w-xl max-h-[88dvh] flex flex-col overflow-hidden bg-gradient-to-b from-[#161210]/96 to-[#0c0a09]/98 border border-amber-400/45 rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.85),0_0_40px_rgba(245,158,11,0.14)] text-slate-100"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="relative px-5 py-4 border-b border-amber-500/25 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
              <Dices
                className={`w-5 h-5 text-amber-300 ${sortedDone ? '' : 'ud-init-header-spin'}`}
              />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-[0.28em] text-amber-300/80">
                Начало боя
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#ebd39c] tracking-wide truncate">
                {sortedDone ? 'Порядок инициативы' : 'Бросок инициативы…'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="ud-modal-close w-8 h-8 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Combatants list */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 py-3.5 space-y-2">
          {displayEntries.map((entry, idx) => {
            const revealed = isRevealed(entry);
            const nat = Number(entry.nat) || 1;
            const bonus = Number(entry.bonus) || 0;
            const total = Number(entry.total) || nat + bonus;
            const isCrit = revealed && nat === 20;
            const isFumble = revealed && nat === 1;
            const isEnemy = entry.type === 'enemy';
            const shownDie = revealed ? nat : spinNumbers[entry.id] ?? nat;

            return (
              <div
                key={entry.id}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl border transition-all duration-300 ${
                  isCrit
                    ? 'border-amber-300/75 bg-amber-500/15 shadow-[0_0_20px_rgba(245,158,11,0.22)]'
                    : isFumble
                    ? 'border-rose-500/60 bg-rose-950/35'
                    : revealed
                    ? 'border-amber-500/25 bg-[#191410]/85'
                    : 'border-slate-800/80 bg-[#110f0e]/70'
                }`}
              >
                {/* Rank number */}
                <span
                  className={`w-6 text-center font-mono text-xs font-bold shrink-0 ${
                    sortedDone
                      ? idx === 0
                        ? 'text-amber-300'
                        : 'text-slate-400'
                      : 'text-slate-600'
                  }`}
                >
                  {sortedDone ? `#${idx + 1}` : '·'}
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
                      {entry.name || 'Боец'}
                    </span>
                    {isCrit && (
                      <span className="text-[10px] font-mono font-bold text-amber-300 shrink-0">
                        КРИТ!
                      </span>
                    )}
                    {isFumble && (
                      <span className="text-[10px] font-mono font-bold text-rose-300 shrink-0">
                        ПРОВАЛ
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                    {revealed
                      ? `к20 (${nat}) ${resolveModifierText(bonus)}`
                      : `к20 (?) ${resolveModifierText(bonus)}`}
                  </div>
                </div>

                {/* Tumbling d20 badge */}
                <div
                  className={`relative w-10 h-10 flex items-center justify-center shrink-0 rounded-xl border font-mono text-sm font-extrabold tabular-nums ${
                    revealed
                      ? isCrit
                        ? 'ud-init-d20-land bg-amber-500/25 border-amber-300 text-amber-200 shadow-[0_0_16px_rgba(245,158,11,0.35)]'
                        : isFumble
                        ? 'ud-init-d20-land bg-rose-950/75 border-rose-400 text-rose-200'
                        : 'ud-init-d20-land bg-[#201912] border-amber-500/50 text-amber-200'
                      : 'ud-init-d20-spin bg-slate-900/90 border-slate-700 text-slate-300'
                  }`}
                >
                  {shownDie}
                </div>

                {/* Total score */}
                <div className="w-11 text-right font-mono tabular-nums shrink-0">
                  {revealed ? (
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
            );
          })}
        </div>

        {/* Footer */}
        <footer className="px-5 py-3.5 border-t border-amber-500/20 flex items-center justify-between gap-3">
          <div className="text-[11px] text-slate-400">
            {sortedDone
              ? 'Порядок сохранён в ленте боя'
              : `Бросаем… ${revealedCount} / ${totalCount}`}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/55 text-amber-200 text-xs font-bold tracking-wide transition-colors cursor-pointer"
          >
            <Sword className="w-3.5 h-3.5" />
            <span>{sortedDone ? 'В бой!' : 'Пропустить'}</span>
          </button>
        </footer>
      </div>
    </div>,
    document.body
  );
}

import { Dices, X } from 'lucide-react';
import { formatMod } from '../utils/dndHelpers.js';

export default function DiceDrawer({
  localRolls,
  rollFeedOpen,
  setRollFeedOpen,
  diceDrawerOpen,
  setDiceDrawerOpen,
  quickDiceCounts,
  setQuickDiceCounts,
  onRollQuickPool
}) {
  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2">
      {rollFeedOpen && localRolls.length > 0 && (
        <div className="w-72 sm:w-80 max-h-64 overflow-y-auto bg-slate-900/95 backdrop-blur-md border border-slate-700 rounded-2xl p-3 shadow-2xl space-y-2">
          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
            <span className="text-[11px] font-serif font-bold uppercase tracking-wider text-amber-400">
              Журнал бросков
            </span>
            <button
              onClick={() => setRollFeedOpen(false)}
              className="text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {localRolls.map((r) => (
            <div
              key={r.id}
              className={`p-2 rounded-xl border text-xs ${
                r.isCrit
                  ? 'bg-emerald-950/60 border-emerald-500/50'
                  : r.isFumble
                  ? 'bg-rose-950/60 border-rose-500/50'
                  : 'bg-slate-950 border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-200 truncate">{r.label}</span>
                <span
                  className={`font-mono font-extrabold text-sm ${
                    r.isCrit ? 'text-emerald-400' : r.isFumble ? 'text-rose-400' : 'text-amber-400'
                  }`}
                >
                  {r.total}
                </span>
              </div>
              <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                {r.formula}: [{r.rolls.join(', ')}] {r.modifier !== 0 ? formatMod(r.modifier) : ''}
              </div>
            </div>
          ))}
        </div>
      )}

      {diceDrawerOpen && (
        <div className="w-72 bg-slate-900/95 backdrop-blur-md border border-amber-500/40 rounded-2xl p-3.5 shadow-2xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-serif font-bold text-amber-400">Быстрые кубы</span>
            <button
              onClick={() => setDiceDrawerOpen(false)}
              className="text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {[4, 6, 8, 10, 12, 20, 100].map((sides) => {
              const count = quickDiceCounts[sides] || 0;
              return (
                <div key={sides} className="relative flex flex-col">
                  <button
                    type="button"
                    onClick={() =>
                      setQuickDiceCounts((prev) => ({
                        ...prev,
                        [sides]: Math.min(30, (prev[sides] || 0) + 1)
                      }))
                    }
                    className={`py-1.5 rounded-xl border font-mono text-xs font-bold transition-colors ${
                      count > 0
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                        : 'bg-slate-950 hover:bg-amber-500 hover:text-slate-950 border-slate-800'
                    }`}
                  >
                    {count > 0 ? `${count}d${sides}` : `d${sides}`}
                  </button>
                  {count > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setQuickDiceCounts((prev) => {
                          const next = { ...prev };
                          if (next[sides] <= 1) delete next[sides];
                          else next[sides] -= 1;
                          return next;
                        })
                      }
                      title="Уменьшить на 1"
                      className="mt-1 py-0.5 rounded-lg bg-slate-950 hover:bg-rose-950 border border-slate-800 text-[10px] font-mono text-slate-400 hover:text-rose-300"
                    >
                      −1
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-1.5">
            {Object.values(quickDiceCounts).some((v) => v > 0) && (
              <button
                type="button"
                onClick={() => setQuickDiceCounts({})}
                className="px-2.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 text-xs"
                title="Сбросить выбранные кубы"
              >
                Сброс
              </button>
            )}
            <button
              type="button"
              disabled={!Object.values(quickDiceCounts).some((v) => v > 0)}
              onClick={onRollQuickPool}
              className="flex-1 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-serif font-bold text-xs transition-colors"
            >
              {Object.values(quickDiceCounts).some((v) => v > 0)
                ? `Кинуть (${Object.entries(quickDiceCounts)
                    .filter(([, q]) => q > 0)
                    .map(([s, q]) => `${q}d${s}`)
                    .join(' + ')})`
                : 'Выберите кубы'}
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2">
        {localRolls.length > 0 && (
          <button
            onClick={() => setRollFeedOpen(!rollFeedOpen)}
            className="px-3 py-2.5 rounded-2xl bg-slate-900 border border-slate-700 text-xs font-bold text-amber-300 shadow-lg hover:border-amber-500"
          >
            Последний: {localRolls[0].total}
          </button>
        )}
        <button
          onClick={() => setDiceDrawerOpen(!diceDrawerOpen)}
          className="w-12 h-12 font-serif rounded-2xl bg-gradient-to-br from-amber-500 to-red-600 text-slate-950 flex items-center justify-center shadow-xl shadow-amber-500/25 hover:scale-105 transition-transform"
          title="Бросить кубики"
        >
          <Dices className="w-6 h-6 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );
}

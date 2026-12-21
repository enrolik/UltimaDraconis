import { useId, useState } from 'react';
import { ChevronDown, ChevronUp, Sparkles, ArrowRightLeft } from 'lucide-react';
import { SORCERY_SLOT_COSTS } from '../utils/spellCasting.js';

function CrimsonCrystal({ active, size = 22 }) {
  const gradId = `ud-sp-${useId().replace(/:/g, '')}`;
  const height = Math.round(size * 1.28);
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 24 30"
      aria-hidden="true"
      className={`transition-all duration-200 ${
        active
          ? 'drop-shadow-[0_0_6px_rgba(225,29,72,0.75)] scale-100'
          : 'opacity-45 scale-95'
      }`}
    >
      {active ? (
        <>
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ff4d6d" />
              <stop offset="48%" stopColor="#be123c" />
              <stop offset="100%" stopColor="#4c0519" />
            </linearGradient>
          </defs>
          <polygon
            points="12,1.5 21,10.5 18,22.5 12,28.5 6,22.5 3,10.5"
            fill={`url(#${gradId})`}
            stroke="#fda4af"
            strokeWidth="1.2"
          />
          <polygon
            points="12,1.5 21,10.5 12,13.5 3,10.5"
            fill="#fb7185"
            opacity="0.55"
          />
          <polygon
            points="12,1.5 12,13.5 3,10.5"
            fill="#ffe4e6"
            opacity="0.45"
          />
          <polygon
            points="12,13.5 18,22.5 12,28.5 6,22.5"
            fill="#881337"
            opacity="0.65"
          />
          <line
            x1="12"
            y1="1.5"
            x2="12"
            y2="28.5"
            stroke="#fecdd3"
            strokeWidth="0.6"
            opacity="0.55"
          />
        </>
      ) : (
        <>
          <polygon
            points="12,1.5 21,10.5 18,22.5 12,28.5 6,22.5 3,10.5"
            fill="rgba(24, 12, 18, 0.72)"
            stroke="#64748b"
            strokeWidth="1.2"
          />
          <polyline
            points="8,11 12,14 10,20"
            fill="none"
            stroke="#475569"
            strokeWidth="0.9"
            opacity="0.7"
          />
        </>
      )}
    </svg>
  );
}

export default function SorceryPointsPanel({
  sorcererLevel,
  maxPoints,
  usedPoints,
  currentSlots,
  onSetUsedPoints,
  onCreateSlot,
  onConvertSlotToPoints
}) {
  const [fontOpen, setFontOpen] = useState(false);

  const safeUsed = Math.max(0, Math.min(maxPoints, Number(usedPoints) || 0));
  const remaining = Math.max(0, maxPoints - safeUsed);

  const handleCrystalClick = (idx) => {
    // idx — индекс кристалла (слева направо): сначала доступные, затем потраченные
    const nextUsed = idx < remaining ? maxPoints - idx : maxPoints - idx - 1;
    onSetUsedPoints(Math.max(0, Math.min(maxPoints, nextUsed)));
  };

  if (maxPoints <= 0) {
    return (
      <div className="ud-ornate bg-slate-900/5 backdrop-blur-xl border border-rose-500/30 rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <CrimsonCrystal active={false} size={18} />
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-rose-300">
              Единицы чародейства
            </div>
            <div className="text-[11px] text-slate-400">
              Источник магии открывается на 2-м уровне Чародея (сейчас {sorcererLevel} ур.)
            </div>
          </div>
        </div>
      </div>
    );
  }

  const convertibleCircles = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((lvl) => {
    const s = currentSlots?.[lvl] || { max: 0, used: 0 };
    return (Number(s.max) || 0) - (Number(s.used) || 0) > 0;
  });

  return (
    <div className="ud-ornate bg-gradient-to-r from-rose-950/35 via-slate-900/55 to-rose-950/25 backdrop-blur-xl border border-rose-500/40 rounded-2xl px-4 py-3 space-y-2.5 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-xs font-bold uppercase tracking-wider text-rose-300 flex items-center gap-1.5 shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-rose-400" />
            Единицы чародейства
          </span>
          <span className="px-2 py-0.5 rounded-lg bg-rose-950/75 border border-rose-500/45 text-rose-200 font-mono text-xs font-extrabold tabular-nums">
            {remaining}/{maxPoints}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setFontOpen((v) => !v)}
          className="px-2.5 py-1 rounded-xl bg-rose-950/55 hover:bg-rose-900/60 border border-rose-500/35 text-rose-200 text-[11px] font-semibold flex items-center gap-1.5 transition-colors"
          title="Гибкое сотворение заклинаний (обмен с ячейками)"
        >
          <ArrowRightLeft className="w-3 h-3 text-rose-300" />
          <span>Гибкое сотворение</span>
          {fontOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      </div>

      {/* Алые кристаллы */}
      <div className="flex flex-wrap items-center gap-1.5">
        {Array.from({ length: maxPoints }).map((_, idx) => {
          const isActive = idx < remaining;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleCrystalClick(idx)}
              title={
                isActive
                  ? 'Единица доступна (нажмите, чтобы потратить)'
                  : 'Единица потрачена (нажмите, чтобы восстановить)'
              }
              className="p-0.5 rounded-md hover:bg-rose-500/15 transition-colors focus:outline-none"
            >
              <CrimsonCrystal active={isActive} size={20} />
            </button>
          );
        })}
      </div>

      {/* Гибкое сотворение (PHB p.101) */}
      {fontOpen && (
        <div className="pt-2.5 border-t border-rose-500/25 grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
          <div className="space-y-1.5">
            <span className="font-bold text-rose-200/90 block">
              Создать ячейку (бонусное действие)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[1, 2, 3, 4, 5].map((lvl) => {
                const cost = SORCERY_SLOT_COSTS[lvl];
                const canAfford = remaining >= cost;
                return (
                  <button
                    key={lvl}
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onCreateSlot(lvl, cost)}
                    className={`px-2 py-1 rounded-lg border font-mono font-bold transition-colors ${
                      canAfford
                        ? 'bg-rose-950/70 hover:bg-rose-800/70 border-rose-400/50 text-rose-100'
                        : 'bg-slate-950/50 border-slate-800 text-slate-600 cursor-not-allowed'
                    }`}
                    title={`Потратить ${cost} ед. чародейства и получить 1 ячейку ${lvl} круга`}
                  >
                    {lvl} кр. ({cost})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="font-bold text-rose-200/90 block">
              Ячейка → кристаллы (бонусное действие)
            </span>
            {convertibleCircles.length === 0 ? (
              <span className="text-slate-500 italic block">Нет свободных ячеек</span>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {convertibleCircles.map((lvl) => {
                  const canGain = safeUsed > 0;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      disabled={!canGain}
                      onClick={() => onConvertSlotToPoints(lvl)}
                      className={`px-2 py-1 rounded-lg border font-mono font-bold transition-colors ${
                        canGain
                          ? 'bg-purple-950/70 hover:bg-purple-800/70 border-purple-400/50 text-purple-100'
                          : 'bg-slate-950/50 border-slate-800 text-slate-600 cursor-not-allowed'
                      }`}
                      title={`Потратить 1 ячейку ${lvl} круга и восстановить до ${lvl} ед. чародейства`}
                    >
                      {lvl} кр. → +{Math.min(lvl, safeUsed)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

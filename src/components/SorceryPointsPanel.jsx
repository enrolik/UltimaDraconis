import { useId, useState } from 'react';
import { ChevronDown, ChevronUp, ArrowRightLeft, Minus, Plus, Flame } from 'lucide-react';
import { SORCERY_SLOT_COSTS } from '../utils/spellCasting.js';
import { SorceryCrystalIcon } from './FantasyIcons.jsx';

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
          ? 'drop-shadow-[0_0_7px_rgba(225,29,72,0.82)] scale-100'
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
      <div className="ud-ornate ud-sorcery-panel rounded-2xl px-5 py-4 flex flex-col items-center text-center gap-2">
        <h3 className="ud-sorcery-title flex items-center justify-center gap-2 w-full text-xs sm:text-sm font-bold uppercase tracking-[0.14em] text-rose-300">
          <SorceryCrystalIcon className="w-4 h-4 text-rose-400 shrink-0" />
          <span>Единицы чародейства</span>
        </h3>
        <div className="flex items-center gap-2.5 text-[11px] text-slate-400">
          <CrimsonCrystal active={false} size={16} />
          <span>Источник магии открывается на 2-м уровне Чародея (сейчас {sorcererLevel} ур.)</span>
        </div>
      </div>
    );
  }

  const convertibleCircles = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((lvl) => {
    const s = currentSlots?.[lvl] || { max: 0, used: 0 };
    return (Number(s.max) || 0) - (Number(s.used) || 0) > 0;
  });

  return (
    <div className="ud-ornate ud-sorcery-panel rounded-2xl px-5 py-4 space-y-3.5 shadow-xl">
      {/* Центрированный заголовок с рубиново-золотыми линиями */}
      <div className="flex flex-col items-center text-center gap-2.5">
        <h3 className="ud-sorcery-title flex items-center justify-center gap-2 w-full text-xs sm:text-sm font-bold uppercase tracking-[0.14em] text-rose-300">
          <SorceryCrystalIcon className="w-4 h-4 text-rose-400 shrink-0 drop-shadow-[0_0_6px_rgba(244,63,94,0.65)]" />
          <span>Единицы чародейства</span>
        </h3>

        {/* Счётчик единиц в стиле сайта + переключатель «Гибкое сотворение» */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <div
            className="ud-sorcery-counter inline-flex items-stretch overflow-hidden"
            title={`Доступно ${remaining} из ${maxPoints} ед. чародейства`}
          >
            <button
              type="button"
              disabled={remaining <= 0}
              onClick={() => onSetUsedPoints(Math.min(maxPoints, safeUsed + 1))}
              className="ud-sorcery-step-btn w-7 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label="Потратить 1 единицу чародейства"
              title="Потратить 1 единицу"
            >
              <Minus className="w-3 h-3" />
            </button>
            <div className="ud-sorcery-counter-val px-3 py-1 flex items-baseline gap-1 font-mono tabular-nums">
              <span className="text-sm font-extrabold text-rose-200 leading-none">{remaining}</span>
              <span className="text-[11px] text-rose-400/75 leading-none">/</span>
              <span className="text-xs font-bold text-slate-400 leading-none">{maxPoints}</span>
            </div>
            <button
              type="button"
              disabled={safeUsed <= 0}
              onClick={() => onSetUsedPoints(Math.max(0, safeUsed - 1))}
              className="ud-sorcery-step-btn w-7 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label="Восстановить 1 единицу чародейства"
              title="Восстановить 1 единицу"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>

          <button
            type="button"
            data-open={fontOpen ? 'true' : 'false'}
            onClick={() => setFontOpen((v) => !v)}
            className="ud-sorcery-font-toggle px-3 py-1.5 text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            title="Гибкое сотворение заклинаний (обмен между кристаллами и ячейками)"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>Гибкое сотворение</span>
            {fontOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {/* Алые кристаллы по центру */}
      <div className="ud-sorcery-tray flex flex-wrap items-center justify-center gap-1.5 py-1.5 px-2">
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
              className="ud-sorcery-crystal-btn p-0.5 rounded-md transition-transform duration-150 hover:scale-110 active:scale-95 focus:outline-none cursor-pointer"
            >
              <CrimsonCrystal active={isActive} size={21} />
            </button>
          );
        })}
      </div>

      {/* Гибкое сотворение (PHB p.101) — открытая двухколоночная панель с алыми акцентами */}
      {fontOpen && (
        <div className="ud-sorcery-exchange pt-3.5 grid grid-cols-1 md:grid-cols-2 gap-4 text-[11px]">
          <div className="ud-sorcery-ex-col space-y-2">
            <div className="flex items-center justify-center md:justify-start gap-1.5">
              <Flame className="w-3.5 h-3.5 text-rose-400" />
              <span className="ud-sorcery-ex-heading font-bold uppercase tracking-wider text-[10px]">
                Создать ячейку
              </span>
              <span className="text-[10px] text-slate-500 font-normal">· бон. действ.</span>
            </div>
            <div className="flex flex-wrap justify-center md:justify-start gap-1.5">
              {[1, 2, 3, 4, 5].map((lvl) => {
                const cost = SORCERY_SLOT_COSTS[lvl];
                const canAfford = remaining >= cost;
                return (
                  <button
                    key={lvl}
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onCreateSlot(lvl, cost)}
                    data-kind="create"
                    className="ud-sorcery-ex-btn px-2.5 py-1.5 flex items-center gap-1.5 font-mono transition-all cursor-pointer disabled:cursor-not-allowed"
                    title={`Потратить ${cost} ед. чародейства и получить 1 ячейку ${lvl} круга`}
                  >
                    <span className="font-extrabold text-[11px]">{lvl} кр.</span>
                    <span className="ud-sorcery-ex-cost text-[9.5px] font-semibold">
                      −{cost} ед.
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="ud-sorcery-ex-col ud-sorcery-ex-col-right space-y-2">
            <div className="flex items-center justify-center md:justify-start gap-1.5">
              <SorceryCrystalIcon className="w-3.5 h-3.5 text-rose-400" />
              <span className="ud-sorcery-ex-heading font-bold uppercase tracking-wider text-[10px]">
                Ячейка → кристаллы
              </span>
              <span className="text-[10px] text-slate-500 font-normal">· бон. действ.</span>
            </div>
            {convertibleCircles.length === 0 ? (
              <span className="text-slate-500 italic block text-center md:text-left py-1">
                Нет свободных ячеек для обмена
              </span>
            ) : (
              <div className="flex flex-wrap justify-center md:justify-start gap-1.5">
                {convertibleCircles.map((lvl) => {
                  const canGain = safeUsed > 0;
                  const gain = Math.min(lvl, safeUsed);
                  return (
                    <button
                      key={lvl}
                      type="button"
                      disabled={!canGain}
                      onClick={() => onConvertSlotToPoints(lvl)}
                      data-kind="convert"
                      className="ud-sorcery-ex-btn px-2.5 py-1.5 flex items-center gap-1.5 font-mono transition-all cursor-pointer disabled:cursor-not-allowed"
                      title={`Потратить 1 ячейку ${lvl} круга и восстановить до ${lvl} ед. чародейства`}
                    >
                      <span className="font-extrabold text-[11px]">{lvl} кр.</span>
                      <span className="ud-sorcery-ex-gain text-[9.5px] font-semibold">
                        → +{gain}
                      </span>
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

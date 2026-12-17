import { Dices } from 'lucide-react';
import { splitTextWithDiceFormulas } from '../utils/dndHelpers.js';

export default function DiceFormulaText({
  text,
  onRoll,
  rollLabel = 'Бросок из текста',
  buttonClassName = ''
}) {
  if (!text) return null;
  if (typeof onRoll !== 'function') {
    return <>{text}</>;
  }

  const parts = splitTextWithDiceFormulas(text);
  const hasDice = parts.some((p) => p.type === 'dice');
  if (!hasDice) {
    return <>{text}</>;
  }

  return (
    <>
      {parts.map((part, idx) => {
        if (part.type === 'text') {
          return <span key={`t_${idx}`}>{part.value}</span>;
        }
        return (
          <button
            key={`d_${idx}_${part.formula}`}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRoll(`${rollLabel}: ${part.raw}`, part.formula);
            }}
            title={`Нажмите, чтобы бросить ${part.raw}`}
            className={
              buttonClassName ||
              'inline-flex items-center gap-1 px-1.5 py-0.5 mx-0.5 rounded-md bg-amber-500/15 hover:bg-amber-500/30 border border-amber-500/45 hover:border-amber-400 text-amber-300 hover:text-amber-200 font-mono text-[0.92em] font-bold leading-none align-baseline transition-colors cursor-pointer'
            }
          >
            <Dices className="w-3 h-3 shrink-0" />
            <span>{part.raw}</span>
          </button>
        );
      })}
    </>
  );
}

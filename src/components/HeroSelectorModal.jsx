import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Check, Plus, Shield, Trash2, Users, X } from 'lucide-react';

export default function HeroSelectorModal({
  open,
  onClose,
  characters,
  activeCharId,
  onSelectChar,
  onCreateChar,
  onRequestDeleteChar
}) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      onMouseDown={onClose}
      className="fixed inset-0 z-[9998] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4"
    >
      <div
        onMouseDown={(e) => e.stopPropagation()}
        className="ud-ornate w-full max-w-md max-h-[85vh] flex flex-col bg-slate-900 border border-amber-500/40 rounded-2xl shadow-2xl overflow-hidden text-slate-100 font-serif"
      >
        <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-800 shrink-0">
          <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
            <Users className="w-4 h-4" /> Выбор героя ({characters.length}/10)
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-2 overflow-y-auto flex-1">
          {characters.map((c) => {
            const isActive = c.id === activeCharId;
            return (
              <div
                key={c.id}
                className={`flex items-center justify-between gap-2.5 p-2.5 rounded-xl border transition-all ${
                  isActive
                    ? 'bg-amber-500/15 border-amber-400 text-amber-100 shadow-sm'
                    : 'bg-slate-950/85 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectChar(c.id);
                    onClose();
                  }}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left"
                >
                  <div className="w-11 h-11 rounded-xl bg-slate-900 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                    {c.avatar ? (
                      <img
                        src={c.avatar}
                        alt={c.name || 'Герой'}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Shield className="w-5 h-5 text-amber-500/45" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold truncate flex items-center gap-1.5">
                      <span className="truncate">{c.name || 'Безымянный'}</span>
                      <span className="text-[11px] font-mono tabular-nums text-amber-400 shrink-0">
                        ур. {c.level || 1}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 truncate mt-0.5">
                      {[c.race, c.className].filter(Boolean).join(' · ') || 'Без расы и класса'}
                    </div>
                  </div>
                  {isActive && <Check className="w-4 h-4 text-amber-400 shrink-0" />}
                </button>

                {characters.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onClose();
                      onRequestDeleteChar(c);
                    }}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-900 transition-colors shrink-0"
                    title="Удалить героя"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="p-4 pt-3 border-t border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => {
              onCreateChar();
              onClose();
            }}
            disabled={characters.length >= 10}
            className="w-full py-2.5 px-4 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400 disabled:opacity-50 disabled:cursor-not-allowed text-amber-300 font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/15 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Новый герой ({characters.length}/10)</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

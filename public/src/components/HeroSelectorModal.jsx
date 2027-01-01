import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Check, Plus, Shield, Trash2, Users, X } from 'lucide-react';
import { useI18n } from '../i18n/useI18n.js';

export default function HeroSelectorModal({
  open,
  onClose,
  characters,
  activeCharId,
  onSelectChar,
  onCreateChar,
  onRequestDeleteChar
}) {
  const { t } = useI18n();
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
        className="ud-ornate ud-modal-polish w-full max-w-md max-h-[85dvh] flex flex-col bg-slate-900 border border-amber-500/40 rounded-2xl shadow-2xl overflow-hidden text-slate-100 font-serif"
      >
        <div className="relative flex items-center justify-center px-5 py-3.5 border-b border-amber-500/20 shrink-0">
          <h3 className="ud-modal-title w-full text-sm font-bold uppercase text-amber-300 px-7">
            <Users className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{t('hero.title', 'Выбор героя')} ({characters.length}/10)</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close', 'Закрыть')}
            className="ud-modal-close absolute right-4 top-1/2 -translate-y-1/2 p-1.5"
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
                        alt={c.name || t('hero.defaultAlt', 'Герой')}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Shield className="w-5 h-5 text-amber-500/45" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold truncate flex items-center gap-1.5">
                      <span className="truncate">{c.name || t('hero.unnamed', 'Безымянный')}</span>
                      <span className="text-[11px] font-mono tabular-nums text-amber-400 shrink-0">
                        {t('hero.lvlShort', 'ур.')} {c.level || 1}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 truncate mt-0.5">
                      {[c.race, c.className].filter(Boolean).join(' · ') || t('hero.noRaceClass', 'Без расы и класса')}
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
                    title={t('hero.deleteTitle', 'Удалить героя')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="p-4 pt-3 border-t border-amber-500/20 shrink-0">
          <button
            type="button"
            onClick={() => {
              onCreateChar();
              onClose();
            }}
            disabled={characters.length >= 10}
            className="ud-btn-gold w-full py-2.5 px-4 disabled:opacity-50 disabled:cursor-not-allowed font-extrabold text-xs flex items-center justify-center gap-1.5 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>{t('hero.newHero', 'Новый герой')} ({characters.length}/10)</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

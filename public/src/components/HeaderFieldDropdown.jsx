import { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Edit3, Search } from 'lucide-react';

/**
 * Portal-rendered dropdown for character sheet header metadata fields
 * (Race/Species, Background, Alignment), matching the Class dropdown styling.
 */
export default function HeaderFieldDropdown({
  value = '',
  displayValue = '',
  placeholder = '',
  ariaLabel = '',
  title = '',
  items = [],
  onSelect,
  onCustomChange,
  showChevron = true,
  searchable = false,
  searchPlaceholder = 'Поиск...',
  emptyText = 'Ничего не найдено',
  customBtnLabel = 'Свой вариант (вручную)...',
  customLabel = 'Своё значение:',
  customPlaceholder = '',
  backLabel = '← К списку',
  doneLabel = 'Готово',
  clearLabel = '',
  onClear = null,
  onOpenChange = null,
  wrapperClassName = '',
  triggerClassName = '',
  triggerButtonClassName = ''
}) {
  const [open, setOpen] = useState(false);
  const [customMode, setCustomMode] = useState(false);
  const [query, setQuery] = useState('');
  const [menuStyle, setMenuStyle] = useState(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const hay = `${item.label || ''} ${item.value || ''} ${item.meta || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [items, query]);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (e) => {
      const inTrigger = triggerRef.current?.contains(e.target);
      const inMenu = menuRef.current?.contains(e.target);
      if (!inTrigger && !inMenu) {
        setOpen(false);
        setCustomMode(false);
        setQuery('');
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setCustomMode(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const updatePos = () => {
      const el = triggerRef.current;
      if (!el || typeof window === 'undefined') return;
      const rect = el.getBoundingClientRect();
      const gap = 6;
      const margin = 10;
      const width = Math.min(288, Math.max(rect.width, 232), window.innerWidth - margin * 2);
      const spaceBelow = window.innerHeight - rect.bottom - gap - margin;
      const spaceAbove = rect.top - gap - margin;
      const openUpward = spaceBelow < 220 && spaceAbove > spaceBelow;
      const left = Math.max(margin, Math.min(rect.left, window.innerWidth - width - margin));
      setMenuStyle({
        position: 'fixed',
        left: `${left}px`,
        width: `${width}px`,
        maxHeight: `${Math.max(150, Math.min(340, openUpward ? spaceAbove : spaceBelow))}px`,
        zIndex: 10050,
        ...(openUpward
          ? { bottom: `${Math.max(margin, window.innerHeight - rect.top + gap)}px` }
          : { top: `${Math.max(margin, rect.bottom + gap)}px` })
      });
    };
    updatePos();
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, true);
    return () => {
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos, true);
    };
  }, [open]);

  const shownText = displayValue || value || placeholder;
  const hasValue = Boolean(value);

  return (
    <div ref={triggerRef} className={`relative ${wrapperClassName}`}>
      <button
        type="button"
        onClick={() => {
          setCustomMode(false);
          setQuery('');
          setOpen((prev) => {
            const next = !prev;
            onOpenChange?.(next);
            return next;
          });
        }}
        aria-label={ariaLabel || placeholder}
        aria-expanded={open}
        title={title || (hasValue ? shownText : placeholder)}
        className={
          triggerButtonClassName ||
          `w-full px-2 py-1 rounded-lg bg-transparent hover:bg-slate-950/25 border-0 text-sm text-slate-100 drop-shadow focus:outline-none focus:bg-slate-950/25 transition-colors flex items-center justify-between gap-1 text-left cursor-pointer ${triggerClassName}`
        }
      >
        <span className={`truncate ${hasValue ? '' : 'text-slate-100/85'}`}>
          {shownText}
        </span>
        {showChevron && (
          <ChevronDown className="w-3.5 h-3.5 text-amber-200/75 shrink-0" />
        )}
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            style={menuStyle || { position: 'fixed', left: 0, top: 0, zIndex: 10050, width: 256 }}
            onMouseDown={(e) => e.stopPropagation()}
            className="flex flex-col rounded-xl border border-amber-400/50 bg-[#0f0d12]/98 backdrop-blur-xl shadow-[0_20px_55px_rgba(0,0,0,0.92),0_0_24px_rgba(245,158,11,0.12)] overflow-hidden font-serif"
          >
            {customMode ? (
              <div className="p-3 space-y-2.5">
                <div className="text-[11px] text-slate-300/85">
                  {customLabel}
                </div>
                <input
                  type="text"
                  autoFocus
                  value={value}
                  onChange={(e) => onCustomChange?.(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setOpen(false);
                      setCustomMode(false);
                    }
                  }}
                  placeholder={customPlaceholder}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-amber-500/40 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                />
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setCustomMode(false)}
                    className="text-[11px] text-slate-400 hover:text-amber-200 cursor-pointer"
                  >
                    {backLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      setCustomMode(false);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/65 text-[11px] font-bold text-amber-200 cursor-pointer"
                  >
                    {doneLabel}
                  </button>
                </div>
              </div>
            ) : (
              <>
                {searchable && (
                  <div className="shrink-0 p-2 border-b border-amber-500/20 bg-slate-950/60">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-amber-300/60 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        autoFocus
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={searchPlaceholder}
                        className="w-full pl-8 pr-2.5 py-1 rounded-lg bg-slate-900/90 border border-amber-500/30 text-xs text-slate-100 placeholder:text-slate-400/80 focus:outline-none focus:border-amber-400/70"
                      />
                    </div>
                  </div>
                )}

                <div className="flex-1 min-h-0 overflow-y-auto py-1 ud-homm-scroll">
                  {filteredItems.length === 0 ? (
                    <div className="px-3 py-3 text-center text-[11px] text-slate-400">
                      {emptyText}
                    </div>
                  ) : (
                    filteredItems.map((item) => {
                      const isSelected = Boolean(value) && item.value === value;
                      return (
                        <button
                          key={item.id || item.value}
                          type="button"
                          onClick={() => {
                            onSelect?.(item);
                            setOpen(false);
                            setQuery('');
                          }}
                          className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-amber-500/20 text-amber-100 font-bold'
                              : 'text-slate-200 hover:bg-amber-500/10 hover:text-amber-100'
                          }`}
                        >
                          <span className="truncate">{item.label}</span>
                          {item.meta && (
                            <span className="text-[10px] font-mono text-amber-300/75 shrink-0 max-w-[46%] truncate">
                              {item.meta}
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>

                {onClear && hasValue && (
                  <button
                    type="button"
                    onClick={() => {
                      onClear();
                      setOpen(false);
                      setQuery('');
                    }}
                    className="shrink-0 w-full px-3 py-1.5 border-t border-slate-800/80 bg-slate-950/60 text-left text-[11px] text-rose-300/85 hover:bg-rose-500/12 cursor-pointer"
                  >
                    {clearLabel || 'Убрать'}
                  </button>
                )}

                {onCustomChange && (
                  <button
                    type="button"
                    onClick={() => setCustomMode(true)}
                    className="shrink-0 w-full px-3 py-2 border-t border-amber-500/25 bg-slate-950/75 text-left text-[11px] text-amber-300/90 hover:bg-amber-500/15 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" />
                    {customBtnLabel}
                  </button>
                )}
              </>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}

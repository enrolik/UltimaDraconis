import { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Minus, Plus } from 'lucide-react';

/**
 * Custom forged checkbox styled to match both Classic and Fantasy themes.
 */
export function FantasyCheckbox({
  checked = false,
  onChange,
  label,
  accent = 'gold',
  disabled = false,
  className = ''
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={Boolean(checked)}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
      className={`ud-fc-check group inline-flex items-center gap-2 text-xs select-none transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${className}`}
      data-checked={checked ? 'true' : 'false'}
      data-accent={accent}
    >
      <span className="ud-fc-check-track relative inline-flex items-center justify-center shrink-0">
        <span className="ud-fc-check-box inline-flex items-center justify-center transition-all">
          <Check
            className={`w-3 h-3 stroke-[3] transition-all duration-150 ${
              checked ? 'opacity-100 scale-100' : 'opacity-0 scale-50'
            }`}
          />
        </span>
      </span>
      {label && <span className="ud-fc-check-label leading-none">{label}</span>}
    </button>
  );
}

/**
 * Custom dropdown select with portaled floating obsidian/slate menu (never clipped by overflow).
 */
export function FantasySelect({
  value,
  options = [],
  onChange,
  placeholder = 'Выбрать...',
  accent = 'gold',
  title,
  disabled = false,
  className = '',
  triggerClassName = '',
  align = 'left'
}) {
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState(null);
  const rootRef = useRef(null);
  const menuRef = useRef(null);

  const updateMenuPosition = useCallback(() => {
    const el = rootRef.current;
    if (!el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const gap = 6;
    const viewportMargin = 8;
    const spaceBelow = window.innerHeight - rect.bottom - gap - viewportMargin;
    const spaceAbove = rect.top - gap - viewportMargin;
    const estimatedHeight = Math.min(240, Math.max(88, options.length * 34 + 12));
    const openUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;
    const maxHeight = Math.max(110, Math.min(240, openUpward ? spaceAbove : spaceBelow));

    const nextStyle = {
      position: 'fixed',
      minWidth: `${Math.max(rect.width, 76)}px`,
      maxWidth: `${Math.min(260, window.innerWidth - viewportMargin * 2)}px`,
      zIndex: 10050,
      maxHeight: `${maxHeight}px`
    };

    if (openUpward) {
      nextStyle.bottom = `${Math.max(viewportMargin, window.innerHeight - rect.top + gap)}px`;
    } else {
      nextStyle.top = `${Math.max(viewportMargin, rect.bottom + gap)}px`;
    }

    if (align === 'right') {
      const rightPos = Math.max(viewportMargin, window.innerWidth - rect.right);
      nextStyle.right = `${rightPos}px`;
    } else {
      const leftPos = Math.max(
        viewportMargin,
        Math.min(rect.left, window.innerWidth - Math.max(rect.width, 96) - viewportMargin)
      );
      nextStyle.left = `${leftPos}px`;
    }

    setMenuStyle(nextStyle);
  }, [align, options.length]);

  useEffect(() => {
    if (!open) return undefined;
    updateMenuPosition();
    const handlePointerDown = (e) => {
      const inTrigger = rootRef.current?.contains(e.target);
      const inMenu = menuRef.current?.contains(e.target);
      if (!inTrigger && !inMenu) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleReposition = () => updateMenuPosition();
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, updateMenuPosition]);

  const selected = options.find((opt) => String(opt.value) === String(value));

  return (
    <div
      ref={rootRef}
      className={`relative ${open ? 'z-40' : 'z-10'} ${className}`}
      data-accent={accent}
      data-open={open ? 'true' : 'false'}
    >
      <button
        type="button"
        disabled={disabled}
        title={title}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (!open) updateMenuPosition();
          setOpen((v) => !v);
        }}
        className={`ud-fc-select-trigger w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${triggerClassName}`}
        data-accent={accent}
        data-open={open ? 'true' : 'false'}
      >
        <span className="truncate text-left">
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ud-fc-select-chevron ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open &&
        menuStyle &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={menuStyle}
            onMouseDown={(e) => e.stopPropagation()}
            className="ud-fc-select-menu overflow-y-auto p-1 space-y-0.5 ud-homm-scroll font-serif"
            data-accent={accent}
          >
            {options.map((opt) => {
              const active = String(opt.value) === String(value);
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange?.(opt.value);
                    setOpen(false);
                  }}
                  className="ud-fc-select-option w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer"
                  data-active={active ? 'true' : 'false'}
                  data-accent={accent}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className="ud-fc-option-pip shrink-0"
                      data-active={active ? 'true' : 'false'}
                      aria-hidden="true"
                    />
                    <span className="truncate">{opt.label}</span>
                  </span>
                  {opt.hint && (
                    <span className="ud-fc-option-hint text-[10px] font-mono shrink-0">
                      {opt.hint}
                    </span>
                  )}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
}

/**
 * Tactile forged segmented buttons (e.g., legendary action points 1..5 or cost 1..3).
 */
export function FantasySegmented({
  value,
  options = [],
  onChange,
  accent = 'gold',
  size = 'sm',
  title,
  className = ''
}) {
  return (
    <div
      className={`ud-fc-seg inline-flex items-center p-0.5 gap-0.5 ${className}`}
      data-accent={accent}
      data-size={size}
      title={title}
      role="group"
    >
      {options.map((opt) => {
        const active = String(opt.value) === String(value);
        return (
          <button
            key={String(opt.value)}
            type="button"
            aria-pressed={active}
            title={opt.title}
            onClick={() => onChange?.(opt.value)}
            className="ud-fc-seg-btn font-mono font-bold transition-all cursor-pointer whitespace-nowrap"
            data-active={active ? 'true' : 'false'}
            data-accent={accent}
            data-size={size}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Spinner-free forged numeric input with optional minus/plus stepper buttons.
 */
export function FantasyNumberInput({
  value,
  onChange,
  min = 0,
  max = 99,
  step: stepSize = 1,
  allowNegative = false,
  accent = 'gold',
  stepper = false,
  compact = false,
  title,
  className = '',
  inputClassName = ''
}) {
  const numVal = value === '' || value === null || value === undefined ? '' : Number(value);
  const clamp = (n) => Math.max(min, Math.min(max, n));

  const adjust = (delta) => {
    const base = numVal === '' || Number.isNaN(numVal) ? Math.max(min, 0) : numVal;
    const raw = base + delta;
    const rounded = stepSize < 1 ? Math.round(raw * 10) / 10 : raw;
    onChange?.(clamp(rounded));
  };

  return (
    <div
      className={`ud-fc-num inline-flex items-stretch overflow-hidden ${className}`}
      data-accent={accent}
      data-compact={compact ? 'true' : 'false'}
      data-nonzero={Number(numVal) > 0 ? 'true' : 'false'}
      title={title}
    >
      {stepper && (
        <button
          type="button"
          onClick={() => adjust(-stepSize)}
          disabled={numVal !== '' && numVal <= min}
          className="ud-fc-num-btn shrink-0 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
          aria-label="Уменьшить"
        >
          <Minus className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
        </button>
      )}
      <input
        type="text"
        inputMode={allowNegative ? 'text' : 'numeric'}
        value={numVal}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const pattern = allowNegative ? /(?!^)-|[^0-9.-]/g : stepSize < 1 ? /[^0-9.]/g : /\D/g;
          const cleaned = e.target.value.replace(pattern, '');
          if (cleaned === '' || cleaned === '-') {
            onChange?.(allowNegative && cleaned === '-' ? '-' : min);
            return;
          }
          const parsed = stepSize < 1 ? parseFloat(cleaned) : parseInt(cleaned, 10);
          if (!Number.isNaN(parsed)) {
            onChange?.(clamp(parsed));
          }
        }}
        className={`ud-fc-num-input w-full min-w-0 bg-transparent text-center font-mono font-bold focus:outline-none ${inputClassName}`}
      />
      {stepper && (
        <button
          type="button"
          onClick={() => adjust(stepSize)}
          disabled={numVal !== '' && numVal >= max}
          className="ud-fc-num-btn shrink-0 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
          aria-label="Увеличить"
        >
          <Plus className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
        </button>
      )}
    </div>
  );
}

import { useState, useEffect, useRef } from 'react';
import { RICH_TEXT_COLORS } from '../constants/dnd.js';

export default function RichCharacterTextBlock({ value, onChange, placeholder, minHeight = 140 }) {
  const editorRef = useRef(null);
  const [toolbarPos, setToolbarPos] = useState(null);

  const normalizeHtml = (raw) => {
    if (!raw) return '';
    if (/<[a-z][\s\S]*>/i.test(raw)) return raw;
    return raw
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br>');
  };

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const desired = normalizeHtml(value);
    if (el.innerHTML !== desired && document.activeElement !== el) {
      el.innerHTML = desired;
    }
  }, [value]);

  const updateToolbarFromSelection = () => {
    const el = editorRef.current;
    const sel = window.getSelection();
    if (!el || !sel || sel.rangeCount === 0 || sel.isCollapsed) {
      setToolbarPos(null);
      return;
    }
    const range = sel.getRangeAt(0);
    if (!el.contains(range.commonAncestorContainer)) {
      setToolbarPos(null);
      return;
    }
    const text = sel.toString();
    if (!text.trim()) {
      setToolbarPos(null);
      return;
    }
    const rect = range.getBoundingClientRect();
    const hostRect = el.parentElement.getBoundingClientRect();
    setToolbarPos({
      top: Math.max(-44, rect.top - hostRect.top - 42),
      left: Math.max(8, Math.min(hostRect.width - 255, rect.left - hostRect.left))
    });
  };

  const applyFormat = (cmd, arg = null) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    try {
      document.execCommand('styleWithCSS', false, true);
    } catch {}
    document.execCommand(cmd, false, arg);
    onChange(el.innerHTML);
    setTimeout(updateToolbarFromSelection, 0);
  };

  return (
    <div className="relative">
      {toolbarPos && (
        <div
          onMouseDown={(e) => e.preventDefault()}
          style={{ top: `${toolbarPos.top}px`, left: `${toolbarPos.left}px` }}
          className="absolute z-30 flex items-center gap-1 bg-slate-900/95 backdrop-blur-xl border border-amber-500/50 rounded-xl px-2 py-1 shadow-2xl"
        >
          <button
            type="button"
            onClick={() => applyFormat('bold')}
            className="w-7 h-7 rounded-lg hover:bg-slate-800 text-slate-100 font-extrabold text-xs flex items-center justify-center transition-colors"
            title="Жирный"
          >
            Ж
          </button>
          <button
            type="button"
            onClick={() => applyFormat('italic')}
            className="w-7 h-7 rounded-lg hover:bg-slate-800 text-slate-100 italic font-serif text-xs flex items-center justify-center transition-colors"
            title="Курсив"
          >
            К
          </button>
          <div className="w-px h-4 bg-slate-700 mx-0.5" />
          <div className="flex items-center gap-1">
            {RICH_TEXT_COLORS.map((c) => (
              <button
                key={c.hex}
                type="button"
                onClick={() => applyFormat('foreColor', c.hex)}
                style={{ backgroundColor: c.hex }}
                title={`Цвет текста: ${c.label}`}
                className="w-4 h-4 rounded-full border border-slate-700 hover:scale-115 transition-transform"
              />
            ))}
          </div>
        </div>
      )}

      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={(e) => onChange(e.currentTarget.innerHTML)}
        onMouseUp={updateToolbarFromSelection}
        onKeyUp={updateToolbarFromSelection}
        onBlur={() => setTimeout(() => setToolbarPos(null), 150)}
        style={{ minHeight: `${minHeight}px` }}
        className="w-full p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200 leading-relaxed focus:outline-none focus:border-amber-500 whitespace-pre-wrap break-words empty:before:content-[attr(data-placeholder)] empty:before:text-slate-500 empty:before:pointer-events-none"
      />
    </div>
  );
}

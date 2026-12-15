import { useState, useEffect, useRef, Fragment } from 'react';
import { Edit3 } from 'lucide-react';
import { RICH_TEXT_COLORS } from '../constants/dnd.js';
import DiceFormulaText from './DiceFormulaText.jsx';

const SAFE_COLOR_RE = /^(#[0-9a-fA-F]{3,8}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\))$/;

function normalizeHtml(raw) {
  if (!raw) return '';
  if (/<[a-z][\s\S]*>/i.test(raw)) return raw;
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>');
}

function renderDomNode(node, keyPrefix, onRoll, rollLabel) {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent;
    if (!text) return null;
    if (typeof onRoll === 'function') {
      return <DiceFormulaText key={keyPrefix} text={text} onRoll={onRoll} rollLabel={rollLabel} />;
    }
    return <Fragment key={keyPrefix}>{text}</Fragment>;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return null;

  const tag = node.tagName.toLowerCase();
  if (tag === 'script' || tag === 'style' || tag === 'iframe' || tag === 'object') {
    return null;
  }
  if (tag === 'br') {
    return <br key={keyPrefix} />;
  }

  const children = Array.from(node.childNodes).map((child, idx) =>
    renderDomNode(child, `${keyPrefix}_${idx}`, onRoll, rollLabel)
  );

  if (tag === 'b' || tag === 'strong') {
    return <strong key={keyPrefix}>{children}</strong>;
  }
  if (tag === 'i' || tag === 'em') {
    return <em key={keyPrefix}>{children}</em>;
  }
  if (tag === 'u') {
    return <u key={keyPrefix}>{children}</u>;
  }
  if (tag === 'ul') {
    return (
      <ul key={keyPrefix} className="list-disc pl-5 my-1">
        {children}
      </ul>
    );
  }
  if (tag === 'ol') {
    return (
      <ol key={keyPrefix} className="list-decimal pl-5 my-1">
        {children}
      </ol>
    );
  }
  if (tag === 'li') {
    return <li key={keyPrefix}>{children}</li>;
  }
  if (tag === 'p' || tag === 'div') {
    return <div key={keyPrefix}>{children.length > 0 ? children : <br />}</div>;
  }
  if (tag === 'span' || tag === 'font') {
    const rawColor = (node.style?.color || node.getAttribute('color') || '').trim();
    const safeColor = SAFE_COLOR_RE.test(rawColor) ? rawColor : undefined;
    return (
      <span key={keyPrefix} style={safeColor ? { color: safeColor } : undefined}>
        {children}
      </span>
    );
  }

  return <Fragment key={keyPrefix}>{children}</Fragment>;
}

export function RichCharacterReadOnlyView({ html, placeholder, onRoll, rollLabel }) {
  const normalized = normalizeHtml(html);
  const plainText = normalized.replace(/<[^>]*>/g, '').trim();
  if (!plainText) {
    return placeholder ? <span className="text-slate-500">{placeholder}</span> : null;
  }

  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return <DiceFormulaText text={plainText} onRoll={onRoll} rollLabel={rollLabel} />;
  }

  const doc = new DOMParser().parseFromString(`<div>${normalized}</div>`, 'text/html');
  const root = doc.body.firstChild;
  if (!root) return null;

  return Array.from(root.childNodes).map((child, idx) =>
    renderDomNode(child, `n_${idx}`, onRoll, rollLabel)
  );
}

export default function RichCharacterTextBlock({
  value,
  onChange,
  placeholder,
  minHeight = 140,
  onRoll,
  rollLabel = 'Бросок из описания'
}) {
  const containerRef = useRef(null);
  const editorRef = useRef(null);
  const formatTimerRef = useRef(null);
  const blurTimerRef = useRef(null);
  const [toolbarPos, setToolbarPos] = useState(null);
  const interactiveReadMode = typeof onRoll === 'function';
  const [isEditing, setIsEditing] = useState(!interactiveReadMode);

  useEffect(() => {
    return () => {
      if (formatTimerRef.current) clearTimeout(formatTimerRef.current);
      if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isEditing) return;
    const el = editorRef.current;
    if (!el) return;
    const desired = normalizeHtml(value);
    if (el.innerHTML !== desired && document.activeElement !== el) {
      el.innerHTML = desired;
    }
  }, [value, isEditing]);

  useEffect(() => {
    if (interactiveReadMode && isEditing) {
      editorRef.current?.focus();
    }
  }, [isEditing, interactiveReadMode]);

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
    if (formatTimerRef.current) clearTimeout(formatTimerRef.current);
    formatTimerRef.current = setTimeout(() => {
      formatTimerRef.current = null;
      updateToolbarFromSelection();
    }, 0);
  };

  return (
    <div ref={containerRef} className="relative group">
      {isEditing && toolbarPos && (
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

      {interactiveReadMode && !isEditing ? (
        <div
          role="textbox"
          tabIndex={0}
          onClick={() => setIsEditing(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsEditing(true);
            }
          }}
          style={{ minHeight: `${minHeight}px` }}
          title="Нажмите на текст для редактирования или на формулу костей для броска"
          className="relative w-full p-3.5 pr-9 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-sm text-slate-200 leading-relaxed whitespace-pre-wrap break-words cursor-text transition-colors"
        >
          <span className="absolute top-2.5 right-2.5 p-1 rounded-lg bg-slate-900/90 border border-slate-800 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            <Edit3 className="w-3.5 h-3.5" />
          </span>
          <RichCharacterReadOnlyView
            html={value}
            placeholder={placeholder}
            onRoll={onRoll}
            rollLabel={rollLabel}
          />
        </div>
      ) : (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          data-placeholder={placeholder}
          onInput={(e) => onChange(e.currentTarget.innerHTML)}
          onMouseUp={updateToolbarFromSelection}
          onKeyUp={updateToolbarFromSelection}
          onBlur={() => {
            if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
            blurTimerRef.current = setTimeout(() => {
              blurTimerRef.current = null;
              setToolbarPos(null);
              if (
                interactiveReadMode &&
                (!containerRef.current || !containerRef.current.contains(document.activeElement))
              ) {
                setIsEditing(false);
              }
            }, 150);
          }}
          style={{ minHeight: `${minHeight}px` }}
          className="w-full p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200 leading-relaxed focus:outline-none focus:border-amber-500 whitespace-pre-wrap break-words empty:before:content-[attr(data-placeholder)] empty:before:text-slate-500 empty:before:pointer-events-none"
        />
      )}
    </div>
  );
}

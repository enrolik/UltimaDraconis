import { useState, useEffect, useRef, Fragment } from 'react';
import {
  Edit3,
  RotateCcw,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  RemoveFormatting,
  ChevronDown,
  Palette
} from 'lucide-react';
import { RICH_TEXT_COLORS } from '../constants/dnd.js';
import DiceFormulaText from './DiceFormulaText.jsx';
import { useI18n } from '../i18n/useI18n.js';

const SAFE_COLOR_RE = /^(#[0-9a-fA-F]{3,8}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\))$/;
const SAFE_FONT_SIZE_RE = /^(1[0-9]|2[0-8]|3[0-2])px$/;
const RICH_TAG_RE = /<\/?(?:div|p|br|b|strong|i|em|u|s|strike|del|ul|ol|li|span|font)\b[^>]*>/i;

const FONT_SIZE_OPTIONS = [
  { id: '2', label: 'Мелкий', px: '12px' },
  { id: '3', label: 'Обычный', px: '14px' },
  { id: '4', label: 'Средний', px: '16px' },
  { id: '5', label: 'Крупный', px: '19px' },
  { id: '6', label: 'Заголовок', px: '23px' }
];

const LEGACY_SIZE_MAP = {
  1: '11px',
  2: '12px',
  3: '14px',
  4: '16px',
  5: '19px',
  6: '23px',
  7: '28px'
};

function normalizeHtml(raw) {
  if (!raw) return '';
  const str = String(raw);
  if (RICH_TAG_RE.test(str)) return str;
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>');
}

function sanitizeCommittedHtml(rawHtml) {
  const str = String(rawHtml ?? '');
  const stripped = str
    .replace(/<br\s*\/?>/gi, '')
    .replace(/<\/?(?:div|p|span|b|strong|i|em|u|s|strike|del|font|ul|ol|li)[^>]*>/gi, '')
    .replace(/&nbsp;/gi, ' ')
    .trim();
  if (!stripped) return '';
  return str;
}

function placeCaretAtEnd(el) {
  if (!el || typeof window === 'undefined' || typeof document === 'undefined') return;
  try {
    const sel = window.getSelection();
    if (!sel) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);
  } catch {}
}

function placeCaretAtPoint(el, clientX, clientY) {
  if (!el || typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const sel = window.getSelection();
    if (!sel) return false;
    let range = null;
    if (typeof document.caretRangeFromPoint === 'function') {
      const candidate = document.caretRangeFromPoint(clientX, clientY);
      if (candidate && el.contains(candidate.startContainer)) {
        range = candidate;
      }
    } else if (typeof document.caretPositionFromPoint === 'function') {
      const pos = document.caretPositionFromPoint(clientX, clientY);
      if (pos && el.contains(pos.offsetNode)) {
        range = document.createRange();
        range.setStart(pos.offsetNode, pos.offset);
        range.collapse(true);
      }
    }
    if (range) {
      sel.removeAllRanges();
      sel.addRange(range);
      return true;
    }
  } catch {}
  return false;
}

function stripInlineColorFromNode(node) {
  if (!node || node.nodeType !== Node.ELEMENT_NODE) return;
  if (node.style && node.style.color) {
    node.style.removeProperty('color');
    const nextStyle = node.getAttribute('style')?.trim() || '';
    if (!nextStyle) node.removeAttribute('style');
  }
  if (node.tagName === 'FONT' && node.hasAttribute('color')) {
    node.removeAttribute('color');
  }
}

function hasInlineColor(node) {
  if (!node || node.nodeType !== Node.ELEMENT_NODE) return false;
  if (node.style && node.style.color) return true;
  if (node.tagName === 'FONT' && node.hasAttribute('color')) return true;
  return false;
}

function isBareInlineWrapper(node) {
  return (
    node &&
    node.nodeType === Node.ELEMENT_NODE &&
    (node.tagName === 'SPAN' || node.tagName === 'FONT') &&
    node.attributes.length === 0
  );
}

function unwrapElement(node) {
  const parent = node?.parentNode;
  if (!parent) return;
  while (node.firstChild) {
    parent.insertBefore(node.firstChild, node);
  }
  parent.removeChild(node);
}

function stripColorsInSubtree(rootNode) {
  if (!rootNode) return;
  const elements = [];
  const walker = document.createTreeWalker(rootNode, NodeFilter.SHOW_ELEMENT);
  let cur = walker.nextNode();
  while (cur) {
    elements.push(cur);
    cur = walker.nextNode();
  }
  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i];
    stripInlineColorFromNode(el);
    if (isBareInlineWrapper(el)) {
      unwrapElement(el);
    }
  }
}

function clearColorFromSelection(editorEl) {
  if (!editorEl || typeof window === 'undefined') return false;
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return false;
  const range = sel.getRangeAt(0);
  if (!editorEl.contains(range.commonAncestorContainer)) return false;

  const coloredAncestors = [];
  const preservedTags = [];
  let node =
    range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
      ? range.commonAncestorContainer
      : range.commonAncestorContainer.parentElement;

  while (node && node !== editorEl) {
    if (hasInlineColor(node)) {
      coloredAncestors.push(node);
    }
    node = node.parentElement;
  }

  const outermostColored =
    coloredAncestors.length > 0 ? coloredAncestors[coloredAncestors.length - 1] : null;

  if (outermostColored) {
    let cur =
      range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
        ? range.commonAncestorContainer
        : range.commonAncestorContainer.parentElement;
    while (cur && cur !== outermostColored) {
      const tag = cur.tagName;
      if (
        tag === 'B' ||
        tag === 'STRONG' ||
        tag === 'I' ||
        tag === 'EM' ||
        tag === 'U' ||
        tag === 'S' ||
        tag === 'STRIKE'
      ) {
        preservedTags.push(tag.toLowerCase());
      }
      cur = cur.parentElement;
    }
    const outerTag = outermostColored.tagName;
    if (
      outerTag === 'B' ||
      outerTag === 'STRONG' ||
      outerTag === 'I' ||
      outerTag === 'EM' ||
      outerTag === 'U' ||
      outerTag === 'S' ||
      outerTag === 'STRIKE'
    ) {
      preservedTags.push(outerTag.toLowerCase());
    }
  }

  const middleFrag = range.extractContents();
  stripColorsInSubtree(middleFrag);

  if (!outermostColored || !outermostColored.parentNode) {
    const firstNode = middleFrag.firstChild;
    const lastNode = middleFrag.lastChild;
    range.insertNode(middleFrag);
    if (firstNode && lastNode) {
      const nextRange = document.createRange();
      nextRange.setStartBefore(firstNode);
      nextRange.setEndAfter(lastNode);
      sel.removeAllRanges();
      sel.addRange(nextRange);
    }
    editorEl.normalize();
    return true;
  }

  const afterRange = document.createRange();
  afterRange.setStart(range.endContainer, range.endOffset);
  afterRange.setEndAfter(outermostColored);
  const afterFrag = afterRange.extractContents();

  let middleToInsert = middleFrag;
  if (preservedTags.length > 0) {
    let wrapper = null;
    let innermost = null;
    for (let i = preservedTags.length - 1; i >= 0; i--) {
      const tagEl = document.createElement(preservedTags[i]);
      if (!wrapper) wrapper = tagEl;
      else innermost.appendChild(tagEl);
      innermost = tagEl;
    }
    innermost.appendChild(middleFrag);
    const wrapFrag = document.createDocumentFragment();
    wrapFrag.appendChild(wrapper);
    middleToInsert = wrapFrag;
  }

  const parent = outermostColored.parentNode;
  const insertRef = outermostColored.nextSibling;

  if (!outermostColored.textContent && !outermostColored.querySelector('br')) {
    parent.removeChild(outermostColored);
  }

  const firstMiddle = middleToInsert.firstChild;
  const lastMiddle = middleToInsert.lastChild;
  parent.insertBefore(middleToInsert, insertRef);

  const hasAfterContent =
    Boolean(afterFrag.textContent) ||
    Boolean(afterFrag.querySelector && afterFrag.querySelector('br'));
  if (hasAfterContent) {
    parent.insertBefore(afterFrag, lastMiddle ? lastMiddle.nextSibling : insertRef);
  }

  editorEl.normalize();

  if (firstMiddle && lastMiddle) {
    try {
      const nextRange = document.createRange();
      nextRange.setStartBefore(firstMiddle);
      nextRange.setEndAfter(lastMiddle);
      sel.removeAllRanges();
      sel.addRange(nextRange);
    } catch {}
  }

  return true;
}

function resolveSafeFontSize(node) {
  const inlineSize = (node.style?.fontSize || '').trim();
  if (SAFE_FONT_SIZE_RE.test(inlineSize)) return inlineSize;
  const attrSize = (node.getAttribute?.('size') || '').trim();
  if (attrSize && LEGACY_SIZE_MAP[attrSize]) return LEGACY_SIZE_MAP[attrSize];
  return undefined;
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
    return (
      <strong key={keyPrefix} className="font-bold">
        {children}
      </strong>
    );
  }
  if (tag === 'i' || tag === 'em') {
    return (
      <em key={keyPrefix} className="italic">
        {children}
      </em>
    );
  }
  if (tag === 'u') {
    return <u key={keyPrefix}>{children}</u>;
  }
  if (tag === 's' || tag === 'strike' || tag === 'del') {
    return <s key={keyPrefix}>{children}</s>;
  }
  if (tag === 'ul') {
    return (
      <ul key={keyPrefix} className="list-disc pl-5 my-1 space-y-0.5">
        {children}
      </ul>
    );
  }
  if (tag === 'ol') {
    return (
      <ol key={keyPrefix} className="list-decimal pl-5 my-1 space-y-0.5">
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
    const safeSize = resolveSafeFontSize(node);
    const rawWeight = (node.style?.fontWeight || '').trim().toLowerCase();
    const rawStyle = (node.style?.fontStyle || '').trim().toLowerCase();
    const rawDeco = (node.style?.textDecoration || node.style?.textDecorationLine || '').trim().toLowerCase();
    const spanStyle = {};
    if (safeColor) spanStyle.color = safeColor;
    if (safeSize) {
      spanStyle.fontSize = safeSize;
      spanStyle.lineHeight = '1.45';
    }
    if (rawWeight === 'bold' || rawWeight === 'bolder' || Number(rawWeight) >= 600) {
      spanStyle.fontWeight = 'bold';
    }
    if (rawStyle === 'italic' || rawStyle === 'oblique') {
      spanStyle.fontStyle = 'italic';
    }
    const decoParts = [];
    if (rawDeco.includes('underline')) decoParts.push('underline');
    if (rawDeco.includes('line-through')) decoParts.push('line-through');
    if (decoParts.length > 0) {
      spanStyle.textDecoration = decoParts.join(' ');
    }
    return (
      <span key={keyPrefix} style={Object.keys(spanStyle).length > 0 ? spanStyle : undefined}>
        {children}
      </span>
    );
  }

  return <Fragment key={keyPrefix}>{children}</Fragment>;
}

export function RichCharacterReadOnlyView({ html, placeholder, onRoll, rollLabel }) {
  const normalized = normalizeHtml(html);

  if (!normalized) {
    return placeholder ? <span className="text-slate-500">{placeholder}</span> : null;
  }

  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    const fallbackText = normalized.replace(/<[^>]*>/g, '').trim();
    if (!fallbackText) {
      return placeholder ? <span className="text-slate-500">{placeholder}</span> : null;
    }
    return <DiceFormulaText text={fallbackText} onRoll={onRoll} rollLabel={rollLabel} />;
  }

  const doc = new DOMParser().parseFromString(`<div>${normalized}</div>`, 'text/html');
  const root = doc.body.firstChild;
  const visibleText = (root?.textContent || '').replace(/\u00a0/g, ' ').trim();
  if (!root || !visibleText) {
    return placeholder ? <span className="text-slate-500">{placeholder}</span> : null;
  }

  return Array.from(root.childNodes).map((child, idx) =>
    renderDomNode(child, `n_${idx}`, onRoll, rollLabel)
  );
}

const DEFAULT_ACTIVE_FORMATS = {
  bold: false,
  italic: false,
  underline: false,
  strike: false,
  ul: false,
  ol: false,
  sizeId: '3'
};

export default function RichCharacterTextBlock({
  value,
  onChange,
  placeholder,
  minHeight = 140,
  fillHeight = false,
  onRoll,
  rollLabel
}) {
  const { t } = useI18n();
  const effectiveRollLabel = rollLabel || t('rich.defaultRollLabel');
  const containerRef = useRef(null);
  const editorRef = useRef(null);
  const blurTimerRef = useRef(null);
  const saveTimerRef = useRef(null);

  const onChangeRef = useRef(onChange);
  const draftHtmlRef = useRef(normalizeHtml(value));
  const dirtyRef = useRef(false);
  const isComposingRef = useRef(false);
  const mountedEditorRef = useRef(false);
  const pendingClickPointRef = useRef(null);

  const interactiveReadMode = typeof onRoll === 'function';
  const [isEditing, setIsEditing] = useState(!interactiveReadMode);
  const [activeFormats, setActiveFormats] = useState(DEFAULT_ACTIVE_FORMATS);
  const [sizeMenuOpen, setSizeMenuOpen] = useState(false);
  const [colorMenuOpen, setColorMenuOpen] = useState(false);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const syncFormatState = () => {
    const el = editorRef.current;
    if (!el || typeof document === 'undefined') return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !el.contains(sel.anchorNode)) {
      return;
    }
    try {
      const rawSize = String(document.queryCommandValue('fontSize') || '');
      const matchedSize = FONT_SIZE_OPTIONS.find((opt) => opt.id === rawSize);
      setActiveFormats({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        strike: document.queryCommandState('strikeThrough'),
        ul: document.queryCommandState('insertUnorderedList'),
        ol: document.queryCommandState('insertOrderedList'),
        sizeId: matchedSize ? matchedSize.id : '3'
      });
    } catch {}
  };

  useEffect(() => {
    if (!isEditing) return undefined;
    const handleSelChange = () => syncFormatState();
    document.addEventListener('selectionchange', handleSelChange);
    return () => document.removeEventListener('selectionchange', handleSelChange);
  }, [isEditing]);

  const commitDraftNow = (rawHtmlOverride = null) => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const rawHtml =
      typeof rawHtmlOverride === 'string'
        ? rawHtmlOverride
        : editorRef.current
        ? editorRef.current.innerHTML
        : draftHtmlRef.current;
    const cleanHtml = sanitizeCommittedHtml(rawHtml);
    draftHtmlRef.current = cleanHtml;
    dirtyRef.current = false;
    onChangeRef.current?.(cleanHtml);
  };

  const scheduleDraftCommit = (nextHtml) => {
    draftHtmlRef.current = nextHtml;
    dirtyRef.current = true;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;
      if (!dirtyRef.current || isComposingRef.current) return;
      const cleanHtml = sanitizeCommittedHtml(draftHtmlRef.current);
      draftHtmlRef.current = cleanHtml;
      dirtyRef.current = false;
      onChangeRef.current?.(cleanHtml);
    }, 240);
  };

  useEffect(() => {
    return () => {
      if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (dirtyRef.current) {
        const cleanHtml = sanitizeCommittedHtml(draftHtmlRef.current);
        dirtyRef.current = false;
        onChangeRef.current?.(cleanHtml);
      }
    };
  }, []);

  useEffect(() => {
    if (!isEditing) {
      mountedEditorRef.current = false;
      if (!dirtyRef.current) {
        draftHtmlRef.current = normalizeHtml(value);
      }
      return;
    }

    const el = editorRef.current;
    if (!el) return;

    const justEnteredEdit = !mountedEditorRef.current || el.dataset.richInit !== '1';
    mountedEditorRef.current = true;

    if (justEnteredEdit) {
      el.dataset.richInit = '1';
      const initialHtml = dirtyRef.current ? draftHtmlRef.current : normalizeHtml(value);
      if (el.innerHTML !== initialHtml) {
        el.innerHTML = initialHtml;
      }
      if (interactiveReadMode) {
        const pt = pendingClickPointRef.current;
        pendingClickPointRef.current = null;
        const sx = window.scrollX;
        const sy = window.scrollY;
        el.focus({ preventScroll: true });
        const placed = pt ? placeCaretAtPoint(el, pt.clientX, pt.clientY) : false;
        if (!placed) {
          placeCaretAtEnd(el);
        }
        if (window.scrollX !== sx || window.scrollY !== sy) {
          window.scrollTo(sx, sy);
        }
      }
      syncFormatState();
      return;
    }

    if (dirtyRef.current || isComposingRef.current || document.activeElement === el) {
      return;
    }

    const desired = normalizeHtml(value);
    if (el.innerHTML !== desired) {
      el.innerHTML = desired;
      draftHtmlRef.current = desired;
    }
  }, [value, isEditing, interactiveReadMode]);

  const focusEditorPreserve = () => {
    const el = editorRef.current;
    if (!el) return null;
    if (blurTimerRef.current) {
      clearTimeout(blurTimerRef.current);
      blurTimerRef.current = null;
    }
    if (document.activeElement !== el) {
      el.focus({ preventScroll: true });
    }
    return el;
  };

  const applyFormat = (cmd, arg = null) => {
    const el = focusEditorPreserve();
    if (!el) return;
    try {
      document.execCommand('styleWithCSS', false, cmd === 'foreColor');
    } catch {}
    document.execCommand(cmd, false, arg);
    commitDraftNow(el.innerHTML);
    syncFormatState();
  };

  const applyFontSize = (sizeOpt) => {
    const el = focusEditorPreserve();
    if (!el) return;
    try {
      document.execCommand('styleWithCSS', false, false);
      document.execCommand('fontSize', false, sizeOpt.id);
      // Convert newly inserted <font size="..."> into crisp px inline style
      const fontNodes = el.querySelectorAll('font[size]');
      fontNodes.forEach((node) => {
        const mapped = LEGACY_SIZE_MAP[node.getAttribute('size')];
        if (mapped) {
          node.removeAttribute('size');
          node.style.fontSize = mapped;
        }
      });
    } catch {}
    setSizeMenuOpen(false);
    commitDraftNow(el.innerHTML);
    syncFormatState();
  };

  const applyResetColor = () => {
    const el = focusEditorPreserve();
    if (!el) return;
    if (clearColorFromSelection(el)) {
      commitDraftNow(el.innerHTML);
    }
    setColorMenuOpen(false);
    syncFormatState();
  };

  const handleEnterEdit = (clickCoords = null) => {
    if (blurTimerRef.current) {
      clearTimeout(blurTimerRef.current);
      blurTimerRef.current = null;
    }
    pendingClickPointRef.current = clickCoords;
    setIsEditing(true);
  };

  const toolbarBtnClass = (active = false) =>
    `ud-rich-tool-btn h-7 min-w-7 px-1.5 rounded-lg flex items-center justify-center gap-1 text-xs transition-colors cursor-pointer ${
      active
        ? 'bg-amber-500/25 text-amber-200 border border-amber-400/60'
        : 'text-slate-300 border border-transparent hover:bg-slate-800/90 hover:text-amber-200'
    }`;

  return (
    <div
      ref={containerRef}
      className={fillHeight ? 'relative group flex-1 min-h-0 flex flex-col' : 'relative group'}
    >
      {interactiveReadMode && !isEditing ? (
        <div
          key="readonly"
          role="textbox"
          tabIndex={0}
          onClick={(e) => {
            if (e.target instanceof Element && e.target.closest('button')) return;
            handleEnterEdit({ clientX: e.clientX, clientY: e.clientY });
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleEnterEdit(null);
            }
          }}
          style={{ minHeight: fillHeight ? 0 : `${minHeight}px` }}
          title={t('rich.readTitle')}
          className={`ud-rich-surface relative w-full p-3.5 pr-9 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-sm text-slate-200 leading-relaxed whitespace-pre-wrap break-words cursor-text transition-colors ${
            fillHeight ? 'flex-1 min-h-0 overflow-y-auto' : ''
          }`}
        >
          <span className="ud-rich-edit-badge absolute top-2.5 right-2.5 p-1 rounded-lg bg-slate-900/90 border border-slate-800 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            <Edit3 className="w-3.5 h-3.5" />
          </span>
          <RichCharacterReadOnlyView
            html={value}
            placeholder={placeholder}
            onRoll={onRoll}
            rollLabel={effectiveRollLabel}
          />
        </div>
      ) : (
        <div
          className={`ud-rich-editor-shell rounded-xl bg-slate-950 border border-slate-800 focus-within:border-amber-500/80 transition-colors overflow-visible ${
            fillHeight ? 'flex-1 min-h-0 flex flex-col' : ''
          }`}
        >
          {/* Fixed Top Formatting Toolbar */}
          <div
            onMouseDown={(e) => e.preventDefault()}
            className="ud-rich-topbar shrink-0 flex flex-wrap items-center gap-0.5 px-2 py-1.5 border-b border-slate-800/90 bg-slate-900/75 rounded-t-xl select-none"
          >
            {/* Basic styles */}
            <button
              type="button"
              onClick={() => applyFormat('bold')}
              className={toolbarBtnClass(activeFormats.bold)}
              title={`${t('rich.bold')} (Ctrl+B)`}
              aria-label={t('rich.bold')}
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applyFormat('italic')}
              className={toolbarBtnClass(activeFormats.italic)}
              title={`${t('rich.italic')} (Ctrl+I)`}
              aria-label={t('rich.italic')}
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applyFormat('underline')}
              className={toolbarBtnClass(activeFormats.underline)}
              title={`${t('rich.underline')} (Ctrl+U)`}
              aria-label={t('rich.underline')}
            >
              <Underline className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applyFormat('strikeThrough')}
              className={toolbarBtnClass(activeFormats.strike)}
              title={t('rich.strike')}
              aria-label={t('rich.strike')}
            >
              <Strikethrough className="w-3.5 h-3.5" />
            </button>

            <div className="w-px h-4 bg-slate-700/80 mx-1" />

            {/* Lists */}
            <button
              type="button"
              onClick={() => applyFormat('insertUnorderedList')}
              className={toolbarBtnClass(activeFormats.ul)}
              title={t('rich.ul')}
              aria-label={t('rich.ul')}
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applyFormat('insertOrderedList')}
              className={toolbarBtnClass(activeFormats.ol)}
              title={t('rich.ol')}
              aria-label={t('rich.ol')}
            >
              <ListOrdered className="w-3.5 h-3.5" />
            </button>

            <div className="w-px h-4 bg-slate-700/80 mx-1" />

            {/* Font size selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setColorMenuOpen(false);
                  setSizeMenuOpen((prev) => !prev);
                }}
                className={toolbarBtnClass(sizeMenuOpen)}
                title={t('rich.fontSize')}
              >
                <span className="px-0.5 text-[11px] font-semibold whitespace-nowrap">
                  {t(`rich.size.${activeFormats.sizeId}`, t('rich.size.3'))}
                </span>
                <ChevronDown className="w-3 h-3 opacity-75" />
              </button>
              {sizeMenuOpen && (
                <div className="ud-rich-dropdown absolute left-0 top-full mt-1 z-40 min-w-[136px] py-1 rounded-xl bg-slate-900 border border-amber-400/45 shadow-2xl">
                  {FONT_SIZE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => applyFontSize(opt)}
                      className="w-full px-3 py-1.5 text-left text-slate-200 hover:bg-slate-800 hover:text-amber-200 flex items-center justify-between gap-2 transition-colors"
                    >
                      <span style={{ fontSize: opt.id === '6' ? '16px' : opt.px }}>
                        {t(`rich.size.${opt.id}`, opt.label)}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">{opt.px}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Text color picker */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setSizeMenuOpen(false);
                  setColorMenuOpen((prev) => !prev);
                }}
                className={toolbarBtnClass(colorMenuOpen)}
                title={t('rich.textColor')}
                aria-label={t('rich.textColor')}
              >
                <Palette className="w-3.5 h-3.5" />
              </button>
              {colorMenuOpen && (
                <div className="ud-rich-dropdown absolute left-0 top-full mt-1 z-40 p-2 rounded-xl bg-slate-900 border border-amber-400/45 shadow-2xl flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={applyResetColor}
                    title={t('rich.resetColor')}
                    aria-label={t('rich.resetColor')}
                    className="w-5 h-5 rounded-full border border-slate-500/80 bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors shrink-0"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                  </button>
                  {RICH_TEXT_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => {
                        applyFormat('foreColor', c.hex);
                        setColorMenuOpen(false);
                      }}
                      style={{ backgroundColor: c.hex }}
                      title={c.label}
                      aria-label={c.label}
                      className="w-5 h-5 rounded-full border border-slate-700 hover:scale-110 transition-transform shrink-0"
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="w-px h-4 bg-slate-700/80 mx-1" />

            {/* Clear formatting */}
            <button
              type="button"
              onClick={() => applyFormat('removeFormat')}
              className={toolbarBtnClass(false)}
              title={t('rich.clearFormat')}
              aria-label={t('rich.clearFormat')}
            >
              <RemoveFormatting className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Editable content area */}
          <div
            key="editable"
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            data-placeholder={placeholder}
            onFocus={() => {
              if (blurTimerRef.current) {
                clearTimeout(blurTimerRef.current);
                blurTimerRef.current = null;
              }
              syncFormatState();
            }}
            onCompositionStart={() => {
              isComposingRef.current = true;
            }}
            onCompositionEnd={(e) => {
              isComposingRef.current = false;
              scheduleDraftCommit(e.currentTarget.innerHTML);
            }}
            onInput={(e) => {
              const html = e.currentTarget.innerHTML;
              draftHtmlRef.current = html;
              dirtyRef.current = true;
              if (!isComposingRef.current) {
                scheduleDraftCommit(html);
              }
            }}
            onPaste={(e) => {
              e.preventDefault();
              const clipboard = e.clipboardData;
              let plainText = clipboard?.getData('text/plain') || '';
              if (!plainText) {
                const htmlData = clipboard?.getData('text/html') || '';
                if (htmlData && typeof DOMParser !== 'undefined') {
                  const parsedDoc = new DOMParser().parseFromString(htmlData, 'text/html');
                  plainText = parsedDoc.body?.textContent || '';
                }
              }
              const cleanText = String(plainText).replace(/\r\n?/g, '\n');
              if (!cleanText) return;

              const el = e.currentTarget;
              let inserted = false;
              try {
                inserted = document.execCommand('insertText', false, cleanText);
              } catch {}

              if (!inserted) {
                const sel = window.getSelection();
                if (sel && sel.rangeCount > 0) {
                  const range = sel.getRangeAt(0);
                  if (el.contains(range.commonAncestorContainer)) {
                    range.deleteContents();
                    const frag = document.createDocumentFragment();
                    const lines = cleanText.split('\n');
                    let lastNode = null;
                    lines.forEach((line, idx) => {
                      if (idx > 0) {
                        const br = document.createElement('br');
                        frag.appendChild(br);
                        lastNode = br;
                      }
                      if (line.length > 0) {
                        const txt = document.createTextNode(line);
                        frag.appendChild(txt);
                        lastNode = txt;
                      }
                    });
                    range.insertNode(frag);
                    if (lastNode) {
                      const nextRange = document.createRange();
                      nextRange.setStartAfter(lastNode);
                      nextRange.collapse(true);
                      sel.removeAllRanges();
                      sel.addRange(nextRange);
                    }
                  }
                }
              }

              scheduleDraftCommit(el.innerHTML);
            }}
            onMouseUp={syncFormatState}
            onKeyUp={syncFormatState}
            onBlur={(e) => {
              isComposingRef.current = false;
              const currentHtml = e.currentTarget.innerHTML;
              if (dirtyRef.current || saveTimerRef.current || currentHtml !== draftHtmlRef.current) {
                commitDraftNow(currentHtml);
              }
              if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
              blurTimerRef.current = setTimeout(() => {
                blurTimerRef.current = null;
                setSizeMenuOpen(false);
                setColorMenuOpen(false);
                if (
                  interactiveReadMode &&
                  (!containerRef.current || !containerRef.current.contains(document.activeElement))
                ) {
                  setIsEditing(false);
                }
              }, 160);
            }}
            style={{ minHeight: fillHeight ? 0 : `${minHeight}px` }}
            className={`ud-rich-surface ud-rich-editable w-full p-3.5 rounded-b-xl bg-transparent text-sm text-slate-200 leading-relaxed focus:outline-none whitespace-pre-wrap break-words empty:before:content-[attr(data-placeholder)] empty:before:text-slate-500 empty:before:pointer-events-none ${
              fillHeight ? 'flex-1 min-h-0 overflow-y-auto' : ''
            }`}
          />
        </div>
      )}
    </div>
  );
}

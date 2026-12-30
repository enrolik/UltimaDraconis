import { Fragment, useMemo } from 'react';
import { useI18n } from '../i18n/useI18n.js';

const ABILITY_RE =
  '(?:Сил[аеуы]|Силой|Ловкост[иью]|Телосложени[еяюи]|Телосложением|Интеллект[ауе]?|Интеллектом|Мудрост[иью]|Харизм[аеуы]|Харизмой)';
const DICE_RE = '(?:\\d+\\s*[кd]\\s*\\d+|\\b[кd](?:4|6|8|10|12|20|100)\\b)';
const QUOTE_RE = '«[^»\\n]{1,70}»';
const CURRENCY_RE = '\\b\\d+(?:[.,]\\d+)?\\s*(?:зм|см|мм|эм|пм)\\.';
const MECHANIC_RE =
  '(?:\\bСл\\b|\\bКД\\b|бонус[ауом]?\\s+мастерства|спасброс(?:ок|ка|ку|ки|ков|ками|ком|ке)|продолжительн(?:ый|ого|ому|ым|ом)\\s+отдых(?:а|у|ом|е)?|длительн(?:ый|ого|ому|ым|ом)\\s+отдых(?:а|у|ом|е)?|коротк(?:ий|ого|ому|им|ом)\\s+отдых(?:а|у|ом|е)?|ячейк[аиуе]\\s+заклинан(?:ия|ий)|мультиклассирован(?:ие|ия|ию|ием|ии)|преимуществ[оа]|помех[аиу]|временны(?:х|е|ми)\\s+хит(?:ов|ы|ами))';

const LORE_TOKEN_REGEX = new RegExp(
  `(${QUOTE_RE})|(${CURRENCY_RE})|(${DICE_RE})|(${ABILITY_RE})|(${MECHANIC_RE})`,
  'giu'
);

const COMPACT_TOKEN_REGEX = new RegExp(`(${QUOTE_RE})|(${DICE_RE})`, 'giu');

const INLINE_LABEL_PREFIX_RE =
  /^(Минимальные значения характеристик\.|Получаемые владения\.|Заклинания\.|Классовые умения\.|Дополнительные правила\.|Быстрое создание\.|Хиты\.|Владения\.|Снаряжение\.|Совет\.)\s+([\s\S]+)$/;

function normalizeSpellLookupKey(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/\s+/g, ' ')
    .trim();
}

function renderWithSpellLinks(segment, spellMatcher, onSpellClick, keyPrefix, renderFallback, t) {
  if (!segment || !spellMatcher || !onSpellClick) {
    return renderFallback(segment, keyPrefix);
  }
  const { regex, map, singleWordRegex, allowSingleWords } = spellMatcher;
  const activeRegex = allowSingleWords ? singleWordRegex : regex;
  if (!activeRegex) return renderFallback(segment, keyPrefix);

  activeRegex.lastIndex = 0;
  const out = [];
  let lastIdx = 0;
  let m;
  let i = 0;

  while ((m = activeRegex.exec(segment)) !== null) {
    // Expect group 1 to be the actual spell name (excluding boundary chars if any)
    const full = m[0];
    const matchedSpell = m[1] || full;
    const matchStart = m.index + full.indexOf(matchedSpell);
    const matchEnd = matchStart + matchedSpell.length;
    const spellObj = map.get(normalizeSpellLookupKey(matchedSpell));
    if (!spellObj) continue;

    if (matchStart > lastIdx) {
      const before = segment.slice(lastIdx, matchStart);
      out.push(
        <Fragment key={`${keyPrefix}_txt_${i}`}>
          {renderFallback(before, `${keyPrefix}_t_${i}`)}
        </Fragment>
      );
    }
    out.push(
      <button
        key={`${keyPrefix}_sp_${i}`}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onSpellClick(spellObj);
        }}
        title={`${t ? t('classRich.openSpell', 'Открыть заклинание:') : 'Открыть заклинание:'} ${spellObj.name} (${spellObj.level === 0 ? (t ? t('classRich.cantrip', 'Заговор') : 'Заговор') : `${spellObj.level} ${t ? t('classRich.lvlShort', 'ур.') : 'ур.'}`})`}
        className="inline font-medium text-violet-300 hover:text-violet-200 underline decoration-violet-400/55 hover:decoration-violet-200 underline-offset-2 transition-colors cursor-pointer"
      >
        {matchedSpell}
      </button>
    );
    lastIdx = matchEnd;
    i += 1;
  }

  if (lastIdx === 0) return renderFallback(segment, keyPrefix);
  if (lastIdx < segment.length) {
    out.push(
      <Fragment key={`${keyPrefix}_tail`}>
        {renderFallback(segment.slice(lastIdx), `${keyPrefix}_tl`)}
      </Fragment>
    );
  }
  return out;
}

function renderHighlightedInline(
  text,
  highlightLore,
  keyPrefix,
  spellMatcher = null,
  onSpellClick = null,
  inSpellTable = false,
  t = null
) {
  if (!text) return null;
  if (spellMatcher && onSpellClick) {
    const matcherForCtx = inSpellTable
      ? { ...spellMatcher, allowSingleWords: true }
      : spellMatcher;
    return renderWithSpellLinks(
      text,
      matcherForCtx,
      onSpellClick,
      keyPrefix,
      (plain, subKey) => renderHighlightedTokens(plain, highlightLore, subKey),
      t
    );
  }
  return renderHighlightedTokens(text, highlightLore, keyPrefix);
}

function renderHighlightedTokens(text, highlightLore, keyPrefix) {
  if (!text) return null;
  const regex = highlightLore ? LORE_TOKEN_REGEX : COMPACT_TOKEN_REGEX;
  regex.lastIndex = 0;
  const parts = [];
  let lastIndex = 0;
  let match;
  let idx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (highlightLore) {
      const [, quote, currency, dice, ability, mechanic] = match;
      if (quote) {
        parts.push(
          <span key={`${keyPrefix}_q_${idx}`} className="text-amber-200 font-medium">
            {token}
          </span>
        );
      } else if (currency) {
        parts.push(
          <span key={`${keyPrefix}_c_${idx}`} className="font-mono font-semibold text-amber-300">
            {token}
          </span>
        );
      } else if (dice) {
        parts.push(
          <span
            key={`${keyPrefix}_d_${idx}`}
            className="font-mono font-semibold text-rose-300 whitespace-nowrap"
          >
            {token}
          </span>
        );
      } else if (ability) {
        parts.push(
          <span key={`${keyPrefix}_a_${idx}`} className="text-sky-300 font-medium">
            {token}
          </span>
        );
      } else if (mechanic) {
        const lower = token.toLowerCase();
        const cls = lower.includes('отдых')
          ? 'text-emerald-300 font-medium'
          : lower.includes('заклинан') || lower.includes('мультикласс')
          ? 'text-purple-300 font-medium'
          : lower === 'сл' || lower === 'кд'
          ? 'font-mono font-bold text-amber-300'
          : 'text-emerald-300/95';
        parts.push(
          <span key={`${keyPrefix}_m_${idx}`} className={cls}>
            {token}
          </span>
        );
      } else {
        parts.push(token);
      }
    } else {
      const [, quote, dice] = match;
      if (quote) {
        parts.push(
          <span key={`${keyPrefix}_q_${idx}`} className="text-amber-200/95 font-medium">
            {token}
          </span>
        );
      } else if (dice) {
        parts.push(
          <span
            key={`${keyPrefix}_d_${idx}`}
            className="font-mono font-semibold text-rose-300/95 whitespace-nowrap"
          >
            {token}
          </span>
        );
      } else {
        parts.push(token);
      }
    }
    lastIndex = regex.lastIndex;
    idx += 1;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function splitMarkdownRow(line) {
  let trimmed = String(line || '').trim();
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
  if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);
  return trimmed.split('|').map((cell) => cell.trim());
}

function isSeparatorLine(line) {
  const cells = splitMarkdownRow(line);
  return cells.length >= 2 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function parseAlignments(separatorLine) {
  return splitMarkdownRow(separatorLine).map((cell) => {
    const left = cell.startsWith(':');
    const right = cell.endsWith(':');
    if (left && right) return 'center';
    if (right) return 'right';
    return 'left';
  });
}

function isCompactTableCell(text) {
  const t = String(text || '').trim();
  return /^(\d+([-–—]\d+)?|\d*[кd]\d+|\+\d+|—|-|\d+\s*фут\.?|\d+\s*фт\.?|[а-яё]{1,10})$/i.test(t);
}

function parseBlocks(rawText) {
  const lines = String(rawText || '').replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i += 1;
      continue;
    }

    // Markdown headings: ## Title / ### Title
    const headingMatch = trimmed.match(/^(#{2,3})\s+(.+)$/);
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length,
        text: headingMatch[2].trim()
      });
      i += 1;
      continue;
    }

    // GFM pipe table: header row + separator row + 1+ body rows
    if (
      trimmed.startsWith('|') &&
      i + 1 < lines.length &&
      isSeparatorLine(lines[i + 1].trim())
    ) {
      const headers = splitMarkdownRow(trimmed);
      const alignments = parseAlignments(lines[i + 1].trim());
      const rows = [];
      let j = i + 2;
      while (j < lines.length) {
        const rowTrim = lines[j].trim();
        if (!rowTrim.startsWith('|')) break;
        const cells = splitMarkdownRow(rowTrim);
        if (cells.length === 0) break;
        rows.push(headers.map((_, ci) => cells[ci] ?? ''));
        j += 1;
      }
      blocks.push({ type: 'table', headers, alignments, rows });
      i = j;
      continue;
    }

    // Bullet list
    if (/^[•-]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[•-]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[•-]\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'list', items });
      continue;
    }

    // Regular paragraph (preserve soft line breaks inside a contiguous block)
    const paraLines = [];
    while (i < lines.length) {
      const next = lines[i].trim();
      if (!next) break;
      if (/^(#{2,3})\s+/.test(next)) break;
      if (/^[•-]\s+/.test(next)) break;
      if (
        next.startsWith('|') &&
        i + 1 < lines.length &&
        isSeparatorLine(lines[i + 1].trim())
      ) {
        break;
      }
      paraLines.push(next);
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'paragraph', lines: paraLines });
    }
  }

  return blocks;
}

export default function ClassRichText({
  text,
  className = '',
  highlightLore = false,
  compact = false,
  spellMatcher = null,
  onSpellClick = null
}) {
  const { t } = useI18n();
  const blocks = useMemo(() => parseBlocks(text), [text]);
  if (blocks.length === 0) return null;

  // In deepLore, style the very first vignette block(s) before the first ## heading slightly like flavor quotes
  const firstHeadingIdx = highlightLore
    ? blocks.findIndex((b) => b.type === 'heading')
    : -1;
  const introEndIdx =
    highlightLore && firstHeadingIdx > 0 && firstHeadingIdx <= 4 ? firstHeadingIdx : 0;

  return (
    <div className={`${compact ? 'space-y-2' : 'space-y-3'} ${className}`}>
      {blocks.map((block, bIdx) => {
        if (block.type === 'heading') {
          if (block.level === 2) {
            return (
              <div
                key={`h2_${bIdx}`}
                className={compact ? 'pt-2 pb-0.5' : 'pt-4 pb-1'}
              >
                <h4
                  className={`font-bold text-amber-300 tracking-wide ${
                    compact ? 'text-xs sm:text-sm' : 'text-base sm:text-lg'
                  }`}
                >
                  {block.text}
                </h4>
                <div
                  aria-hidden="true"
                  className="mt-1 h-px w-full bg-gradient-to-r from-amber-500/45 via-amber-500/15 to-transparent"
                />
              </div>
            );
          }
          return (
            <h5
              key={`h3_${bIdx}`}
              className={`font-bold text-amber-200/95 tracking-wide ${
                compact ? 'text-xs pt-1' : 'text-sm sm:text-base pt-2'
              }`}
            >
              {block.text}
            </h5>
          );
        }

        if (block.type === 'table') {
          return (
            <div
              key={`tbl_${bIdx}`}
              className="my-2 overflow-x-auto rounded-xl border border-amber-500/35 bg-[#0c0a0f]/90 shadow-[0_6px_22px_rgba(0,0,0,0.45)]"
            >
              <table className={`w-full border-collapse ${compact ? 'text-[11px]' : 'text-xs sm:text-[13px]'}`}>
                <thead>
                  <tr className="bg-gradient-to-r from-amber-950/65 via-amber-900/35 to-amber-950/65 border-b border-amber-500/35">
                    {block.headers.map((header, hi) => {
                      const align = block.alignments[hi] || 'left';
                      const alignCls =
                        align === 'center'
                          ? 'text-center'
                          : align === 'right'
                          ? 'text-right'
                          : 'text-left';
                      return (
                        <th
                          key={`th_${hi}`}
                          className={`${compact ? 'px-2.5 py-1.5' : 'px-3 py-2'} font-bold text-amber-200 tracking-wide ${alignCls} ${
                            isCompactTableCell(header) ? 'whitespace-nowrap' : ''
                          }`}
                        >
                          {header}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, ri) => (
                    <tr
                      key={`tr_${ri}`}
                      className="border-b border-amber-500/12 last:border-b-0 even:bg-amber-500/[0.035] hover:bg-amber-500/[0.08] transition-colors"
                    >
                      {row.map((cell, ci) => {
                        const align = block.alignments[ci] || 'left';
                        const alignCls =
                          align === 'center'
                            ? 'text-center'
                            : align === 'right'
                            ? 'text-right'
                            : 'text-left';
                        const isDieOrNum = /^(\d+([-–—]\d+)?|\d*[кd]\d+)$/i.test(cell.trim());
                        const isSpellTable = block.headers.some((h) =>
                          /заклинан|заговор|круга/i.test(String(h || ''))
                        );
                        return (
                          <td
                            key={`td_${ri}_${ci}`}
                            className={`${compact ? 'px-2.5 py-1.5' : 'px-3 py-2'} align-top leading-relaxed ${alignCls} ${
                              isDieOrNum
                                ? 'font-mono font-bold text-amber-300 tabular-nums whitespace-nowrap'
                                : 'text-slate-200'
                            }`}
                          >
                            {renderHighlightedInline(
                              cell,
                              highlightLore,
                              `tbl_${bIdx}_${ri}_${ci}`,
                              spellMatcher,
                              onSpellClick,
                              isSpellTable,
                              t
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (block.type === 'list') {
          return (
            <ul
              key={`ul_${bIdx}`}
              className={`list-disc list-inside space-y-1.5 marker:text-amber-400 ${
                compact ? 'text-xs' : 'text-sm sm:text-[15px]'
              } text-slate-200 leading-relaxed`}
            >
              {block.items.map((itemText, li) => (
                <li key={`li_${li}`}>
                  {renderHighlightedInline(
                    itemText,
                    highlightLore,
                    `ul_${bIdx}_${li}`,
                    spellMatcher,
                    onSpellClick,
                    false,
                    t
                  )}
                </li>
              ))}
            </ul>
          );
        }

        const isFlavorIntro = highlightLore && bIdx < introEndIdx;
        const fullPara = block.lines.join('\n');
        const labelMatch = highlightLore ? fullPara.match(INLINE_LABEL_PREFIX_RE) : null;

        if (isFlavorIntro) {
          return (
            <p
              key={`p_${bIdx}`}
              className={`pl-3.5 border-l-2 border-amber-500/45 italic text-amber-100/90 leading-relaxed whitespace-pre-line ${
                compact ? 'text-xs' : 'text-sm sm:text-[15px]'
              }`}
            >
              {block.lines.map((ln, li) => (
                <Fragment key={`il_${li}`}>
                  {li > 0 && '\n'}
                  {renderHighlightedInline(
                    ln,
                    true,
                    `p_${bIdx}_${li}`,
                    spellMatcher,
                    onSpellClick,
                    false,
                    t
                  )}
                </Fragment>
              ))}
            </p>
          );
        }

        if (labelMatch) {
          return (
            <p
              key={`p_${bIdx}`}
              className={`text-slate-200 leading-relaxed whitespace-pre-line ${
                compact ? 'text-xs' : 'text-sm sm:text-[15px]'
              }`}
            >
              <span className="font-bold text-amber-200">{labelMatch[1]}</span>{' '}
              {renderHighlightedInline(
                labelMatch[2],
                highlightLore,
                `p_${bIdx}_lbl`,
                spellMatcher,
                onSpellClick,
                false,
                t
              )}
            </p>
          );
        }

        return (
          <p
            key={`p_${bIdx}`}
            className={`leading-relaxed whitespace-pre-line ${
              compact ? 'text-xs text-slate-300' : 'text-sm sm:text-[15px] text-slate-200'
            }`}
          >
            {block.lines.map((ln, li) => (
              <Fragment key={`pl_${li}`}>
                {li > 0 && '\n'}
                {renderHighlightedInline(
                  ln,
                  highlightLore,
                  `p_${bIdx}_${li}`,
                  spellMatcher,
                  onSpellClick,
                  false,
                  t
                )}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

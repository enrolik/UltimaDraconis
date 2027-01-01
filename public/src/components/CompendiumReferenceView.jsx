import { useMemo, useState, useRef } from 'react';
import {
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  GraduationCap,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  RotateCcw
} from 'lucide-react';
import { useI18n } from '../i18n/useI18n.js';

function normalizeText(value) {
  return String(value || '').toLowerCase();
}

function collectArticleSearchText(article, categoryTitle) {
  const parts = [
    categoryTitle,
    article.title,
    article.subtitle,
    article.summary
  ];
  for (const section of article.sections || []) {
    if (section.heading) parts.push(section.heading);
    if (Array.isArray(section.paragraphs)) {
      parts.push(...section.paragraphs);
    }
    if (Array.isArray(section.list)) {
      for (const item of section.list) {
        if (item.title) parts.push(item.title);
        if (item.text) parts.push(item.text);
      }
    }
    if (section.table) {
      if (Array.isArray(section.table.headers)) parts.push(...section.table.headers);
      if (Array.isArray(section.table.rows)) {
        for (const row of section.table.rows) {
          parts.push(...row);
        }
      }
    }
    if (section.callout) {
      if (section.callout.title) parts.push(section.callout.title);
      if (section.callout.text) parts.push(section.callout.text);
    }
  }
  return parts.filter(Boolean).join(' ').toLowerCase();
}

const CALLOUT_STYLES = {
  gold: {
    box: 'border-amber-400/40 bg-amber-500/10 text-amber-100',
    title: 'text-amber-300',
    Icon: Sparkles
  },
  emerald: {
    box: 'border-emerald-400/35 bg-emerald-500/10 text-emerald-100',
    title: 'text-emerald-300',
    Icon: ShieldCheck
  },
  slate: {
    box: 'border-sky-400/30 bg-sky-500/8 text-slate-200',
    title: 'text-sky-300',
    Icon: AlertCircle
  }
};

export default function CompendiumReferenceView({
  mode = 'handbook',
  title,
  subtitle,
  categories = []
}) {
  const { t } = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArticleId, setSelectedArticleId] = useState('');
  const [activeCategoryFilter, setActiveCategoryFilter] = useState('all');
  const articleTopRef = useRef(null);

  const flatArticles = useMemo(() => {
    const out = [];
    for (const cat of categories) {
      for (const art of cat.articles || []) {
        out.push({
          ...art,
          categoryId: cat.id,
          categoryTitle: cat.title,
          categoryShortTitle: cat.shortTitle || cat.title,
          searchText: collectArticleSearchText(art, cat.title)
        });
      }
    }
    return out;
  }, [categories]);

  const filteredArticles = useMemo(() => {
    const q = normalizeText(searchQuery.trim());
    return flatArticles.filter((art) => {
      if (activeCategoryFilter !== 'all' && art.categoryId !== activeCategoryFilter) {
        return false;
      }
      if (q && !art.searchText.includes(q)) {
        return false;
      }
      return true;
    });
  }, [flatArticles, activeCategoryFilter, searchQuery]);

  const groupedCategories = useMemo(() => {
    const allowedIds = new Set(filteredArticles.map((a) => a.id));
    return categories
      .map((cat) => ({
        ...cat,
        articles: (cat.articles || []).filter((a) => allowedIds.has(a.id))
      }))
      .filter((cat) => cat.articles.length > 0);
  }, [categories, filteredArticles]);

  const activeArticle = useMemo(() => {
    if (filteredArticles.length === 0) return null;
    const found = filteredArticles.find((a) => a.id === selectedArticleId);
    return found || filteredArticles[0];
  }, [filteredArticles, selectedArticleId]);

  const activeIndex = activeArticle
    ? filteredArticles.findIndex((a) => a.id === activeArticle.id)
    : -1;
  const prevArticle = activeIndex > 0 ? filteredArticles[activeIndex - 1] : null;
  const nextArticle =
    activeIndex >= 0 && activeIndex < filteredArticles.length - 1
      ? filteredArticles[activeIndex + 1]
      : null;

  const handleSelectArticle = (articleId, shouldScroll = false) => {
    setSelectedArticleId(articleId);
    if (shouldScroll && articleTopRef.current) {
      articleTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const HeaderIcon = mode === 'beginners' ? GraduationCap : BookOpen;
  const showCategoryChips = categories.length > 1;
  const hasFilters = Boolean(searchQuery.trim()) || activeCategoryFilter !== 'all';

  return (
    <div className="space-y-4">
      {/* Top Search & Chapter Bar */}
      <div className="ud-ornate ud-compendium-filters rounded-2xl p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-200">
            <HeaderIcon className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{title}</span>
            <span className="text-[11px] font-mono font-normal text-slate-400">
              ({filteredArticles.length}
              {filteredArticles.length !== flatArticles.length
                ? ` ${t('compendiumRef.ofTotal', 'из')} ${flatArticles.length}`
                : ''})
            </span>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveCategoryFilter('all');
              }}
              className="text-[11px] font-semibold text-amber-300/90 hover:text-amber-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{t('compendiumRef.reset', 'Сбросить')}</span>
            </button>
          )}
        </div>

        {subtitle && (
          <p className="text-xs text-slate-300/85 leading-relaxed">{subtitle}</p>
        )}

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              mode === 'beginners'
                ? t('compendiumRef.searchBeginners', 'Поиск по руководству (например, формула, КД, кубик, преимущество)...')
                : t('compendiumRef.searchHandbook', 'Поиск по справочнику (например, укрытие, истощение, схватка, сон)...')
            }
            className="ud-bestiary-input w-full pl-8 pr-8 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-amber-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 cursor-pointer"
              aria-label={t('common.clearSearch', 'Очистить поиск')}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {showCategoryChips && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={() => setActiveCategoryFilter('all')}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                activeCategoryFilter === 'all'
                  ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                  : 'border-slate-700/70 bg-slate-950/60 text-slate-300 hover:border-amber-400/40 hover:text-amber-200'
              }`}
            >
              {t('compendiumRef.allChapters', 'Все главы')}
            </button>
            {categories.map((cat) => {
              const active = activeCategoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategoryFilter(cat.id)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                      : 'border-slate-700/70 bg-slate-950/60 text-slate-300 hover:border-amber-400/40 hover:text-amber-200'
                  }`}
                >
                  {cat.shortTitle || cat.title}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Content Grid */}
      {filteredArticles.length === 0 ? (
        <div className="ud-ornate rounded-2xl p-10 text-center space-y-2">
          <BookOpen className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-sm font-bold text-slate-200">{t('compendiumRef.notFoundTitle', 'По запросу ничего не найдено')}</p>
          <p className="text-xs text-slate-400">{t('compendiumRef.notFoundHint', 'Попробуйте другое слово или сбросьте фильтр главы.')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Table of Contents Sidebar */}
          <aside className="lg:col-span-4 xl:col-span-3 ud-ornate rounded-2xl lg:sticky lg:top-4 flex flex-col max-h-[60vh] lg:max-h-[calc(100vh-8rem)]">
            <div className="m-[5px] p-2.5 sm:p-3 space-y-3 overflow-y-auto flex-1 min-h-0">
              {groupedCategories.map((cat) => (
                <div key={cat.id} className="space-y-1.5">
                  {showCategoryChips && (
                    <div className="px-2 pt-1 text-[10.5px] font-bold uppercase tracking-[0.14em] text-amber-300/85 border-b border-amber-500/20 pb-1">
                      {cat.title}
                    </div>
                  )}
                  <div className="space-y-1">
                    {cat.articles.map((art) => {
                      const isActive = activeArticle?.id === art.id;
                      return (
                        <button
                          key={art.id}
                          type="button"
                          onClick={() => handleSelectArticle(art.id, true)}
                          className={`w-full text-left px-2.5 py-2 rounded-xl border transition-all cursor-pointer ${
                            isActive
                              ? 'border-amber-400/65 bg-amber-500/15 text-amber-100 shadow-[inset_0_0_0_1px_rgba(251,191,36,0.18)]'
                              : 'border-transparent bg-slate-950/35 text-slate-300 hover:border-amber-400/30 hover:bg-slate-900/60 hover:text-amber-100'
                          }`}
                        >
                          <div className="text-xs font-bold leading-snug">{art.title}</div>
                          {art.summary && mode === 'beginners' && (
                            <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-2 leading-snug">
                              {art.summary}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </aside>

          {/* Article Reader */}
          {activeArticle && (
            <article
              ref={articleTopRef}
              className="lg:col-span-8 xl:col-span-9 ud-ornate rounded-2xl p-5 sm:p-7 space-y-6 scroll-mt-4"
            >
              <header className="space-y-2 border-b border-amber-500/25 pb-4">
                {showCategoryChips && (
                  <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-300/80">
                    {activeArticle.categoryTitle}
                  </div>
                )}
                <h3 className="text-xl sm:text-2xl font-bold text-amber-200 leading-tight">
                  {activeArticle.title}
                </h3>
                {(activeArticle.subtitle || activeArticle.summary) && (
                  <p className="text-xs sm:text-sm text-slate-300/90 leading-relaxed">
                    {activeArticle.subtitle || activeArticle.summary}
                  </p>
                )}
              </header>

              <div className="space-y-6">
                {(activeArticle.sections || []).map((section, sIdx) => (
                  <section key={section.heading || `sec-${sIdx}`} className="space-y-3">
                    {section.heading && (
                      <h4 className="text-sm sm:text-base font-bold text-amber-300 flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="w-1.5 h-1.5 rotate-45 border border-amber-300/75 bg-amber-400/25 shrink-0"
                        />
                        <span>{section.heading}</span>
                      </h4>
                    )}

                    {Array.isArray(section.paragraphs) &&
                      section.paragraphs.map((p, pIdx) => (
                        <p
                          key={pIdx}
                          className="text-xs sm:text-sm text-slate-200/95 leading-relaxed"
                        >
                          {p}
                        </p>
                      ))}

                    {Array.isArray(section.list) && (
                      <ul className="space-y-2">
                        {section.list.map((entry, lIdx) => (
                          <li
                            key={lIdx}
                            className="rounded-xl border border-amber-500/15 bg-slate-950/45 px-3.5 py-2.5 text-xs sm:text-sm text-slate-200/95 leading-relaxed"
                          >
                            {entry.title && (
                              <strong className="text-amber-200 mr-1.5">{entry.title}</strong>
                            )}
                            <span>{entry.text}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {section.table && Array.isArray(section.table.rows) && (
                      <div className="overflow-x-auto rounded-xl border border-amber-500/25 bg-slate-950/55">
                        <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
                          {Array.isArray(section.table.headers) && (
                            <thead>
                              <tr className="border-b border-amber-500/25 bg-amber-500/10 text-amber-200">
                                {section.table.headers.map((h, hIdx) => (
                                  <th
                                    key={hIdx}
                                    className="px-3 py-2 font-bold whitespace-nowrap first:min-w-[140px]"
                                  >
                                    {h}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                          )}
                          <tbody className="divide-y divide-slate-800/80">
                            {section.table.rows.map((row, rIdx) => (
                              <tr
                                key={rIdx}
                                className="hover:bg-amber-500/5 transition-colors align-top"
                              >
                                {row.map((cell, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className={`px-3 py-2 leading-snug ${
                                      cIdx === 0
                                        ? 'font-semibold text-amber-100/95'
                                        : 'text-slate-200/90'
                                    }`}
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {section.callout && (() => {
                      const style = CALLOUT_STYLES[section.callout.tone] || CALLOUT_STYLES.gold;
                      const CalloutIcon = style.Icon;
                      return (
                        <div
                          className={`rounded-xl border p-3.5 sm:p-4 flex items-start gap-3 ${style.box}`}
                        >
                          <CalloutIcon className={`w-4 h-4 shrink-0 mt-0.5 ${style.title}`} />
                          <div className="space-y-1 text-xs sm:text-sm leading-relaxed">
                            {section.callout.title && (
                              <div className={`font-bold ${style.title}`}>
                                {section.callout.title}
                              </div>
                            )}
                            <div>{section.callout.text}</div>
                          </div>
                        </div>
                      );
                    })()}
                  </section>
                ))}
              </div>

              {/* Prev / Next Navigation */}
              {(prevArticle || nextArticle) && (
                <footer className="pt-4 border-t border-amber-500/20 flex flex-wrap items-center justify-between gap-2.5">
                  {prevArticle ? (
                    <button
                      type="button"
                      onClick={() => handleSelectArticle(prevArticle.id, true)}
                      className="ud-btn-obsidian px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5 text-amber-300" />
                      <span className="truncate max-w-[200px] sm:max-w-[260px]">
                        {prevArticle.title}
                      </span>
                    </button>
                  ) : (
                    <span />
                  )}
                  {nextArticle && (
                    <button
                      type="button"
                      onClick={() => handleSelectArticle(nextArticle.id, true)}
                      className="ud-btn-obsidian px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ml-auto"
                    >
                      <span className="truncate max-w-[200px] sm:max-w-[260px]">
                        {nextArticle.title}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-amber-300" />
                    </button>
                  )}
                </footer>
              )}
            </article>
          )}
        </div>
      )}
    </div>
  );
}

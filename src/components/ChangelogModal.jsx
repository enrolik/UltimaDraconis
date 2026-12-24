import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ScrollText, Sparkles } from 'lucide-react';
import {
  CHANGELOG_KIND_META,
  CHANGELOG_RELEASES,
  LATEST_CHANGELOG_VERSION
} from '../data/changelog.js';
import { useI18n } from '../i18n/useI18n.js';

export default function ChangelogModal({ isOpen, onClose }) {
  const { t } = useI18n();
  const [kindFilter, setKindFilter] = useState('all');

  const filterOptions = [
    { id: 'all', label: t('changelog.filterAll', 'Все') },
    { id: 'new', label: t('changelog.filterNew', 'Новое') },
    { id: 'improved', label: t('changelog.filterImproved', 'Улучшено') },
    { id: 'fixed', label: t('changelog.filterFixed', 'Исправлено') }
  ];

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const filteredReleases = CHANGELOG_RELEASES.map((release) => ({
    ...release,
    visibleChanges:
      kindFilter === 'all'
        ? release.changes
        : release.changes.filter((c) => c.kind === kindFilter)
  })).filter((r) => r.visibleChanges.length > 0);

  return createPortal(
    <div
      className="fixed inset-0 z-[9996] bg-black/80 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-6 font-serif"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ud-changelog-title"
    >
      <div className="ud-ornate ud-modal-polish bg-slate-900 border border-amber-500/40 rounded-2xl w-full max-w-4xl max-h-[90dvh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <header className="shrink-0 px-5 sm:px-6 py-4 border-b border-amber-500/25 flex flex-wrap items-center justify-between gap-3 bg-slate-950/60">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg border border-amber-400/45 bg-amber-500/15 flex items-center justify-center text-amber-300 shrink-0">
              <ScrollText className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2
                  id="ud-changelog-title"
                  className="text-base sm:text-lg font-bold text-amber-200 tracking-wide truncate"
                >
                  {t('changelog.title', 'Список изменений')}
                </h2>
                <span className="px-2 py-0.5 border border-amber-400/40 bg-amber-500/10 text-[10px] font-mono font-bold text-amber-300 uppercase tracking-wider">
                  v{LATEST_CHANGELOG_VERSION}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                {t('changelog.subtitle', 'Полная история развития Ultima Draconis от первого выпуска до сегодня')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <div className="hidden sm:flex items-center gap-1" role="group" aria-label={t('changelog.title', 'Фильтр изменений')}>
              {filterOptions.map((opt) => {
                const active = kindFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setKindFilter(opt.id)}
                    className={`px-2.5 py-1 text-[11px] font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'border-amber-400/75 bg-amber-500/20 text-amber-200'
                        : 'border-amber-500/20 bg-slate-950/70 text-slate-400 hover:text-amber-200 hover:border-amber-400/45'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg border border-amber-500/25 bg-slate-950/70 hover:bg-slate-800 text-slate-300 hover:text-amber-200 transition-colors cursor-pointer"
              aria-label={t('common.close', 'Закрыть')}
              title={t('common.close', 'Закрыть')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Mobile filter row */}
        <div className="sm:hidden shrink-0 px-4 py-2.5 border-b border-amber-500/15 bg-slate-950/40 flex items-center gap-1.5 overflow-x-auto">
          {filterOptions.map((opt) => {
            const active = kindFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setKindFilter(opt.id)}
                className={`px-2.5 py-1 text-[11px] font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-amber-400/75 bg-amber-500/20 text-amber-200'
                    : 'border-amber-500/20 bg-slate-950/70 text-slate-400 hover:text-amber-200'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Releases Feed */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-8">
          {filteredReleases.map((release, idx) => (
            <article
              key={release.version}
              className={idx > 0 ? 'pt-7 border-t border-amber-500/20 space-y-4' : 'space-y-4'}
            >
              {/* Illustrated Banner */}
              <div className="relative overflow-hidden rounded-xl border border-amber-500/35 bg-slate-950 shadow-xl">
                <div className={`relative w-full overflow-hidden ${idx === 0 ? 'aspect-[16/8]' : 'aspect-[16/6.8]'}`}>
                  <img
                    src={release.image}
                    alt={release.imageAlt || release.title}
                    loading={idx < 2 ? 'eager' : 'lazy'}
                    className="w-full h-full object-cover object-center"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#0b090c] via-[#0b090c]/55 to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-r from-[#0b090c]/75 via-transparent to-transparent"
                  />

                  <div className="absolute bottom-0 inset-x-0 p-4 sm:p-5 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 border border-amber-400/60 bg-amber-500/20 text-[10px] font-mono font-bold text-amber-200 uppercase tracking-wider backdrop-blur-sm">
                        v{release.version}
                      </span>
                      <span className="text-[11px] text-amber-100/80 tracking-wide">
                        {release.date}
                      </span>
                      {release.featured && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-amber-300/50 bg-slate-950/75 text-[10px] font-bold text-amber-200 uppercase tracking-wider">
                          <Sparkles className="w-2.5 h-2.5 text-amber-300" />
                          {t('changelog.latest', 'Последнее')}
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg sm:text-2xl font-bold text-amber-100 drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] leading-snug">
                      {release.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-200/90 max-w-2xl drop-shadow">
                      {release.subtitle}
                    </p>
                  </div>
                </div>
              </div>

              {/* Change Items */}
              <ul className="space-y-2.5 px-1">
                {release.visibleChanges.map((item, cIdx) => {
                  const meta = CHANGELOG_KIND_META[item.kind] || CHANGELOG_KIND_META.improved;
                  return (
                    <li
                      key={`${release.version}_${cIdx}`}
                      className="flex flex-col sm:flex-row sm:items-baseline gap-1.5 sm:gap-3 py-2 border-b border-amber-500/10 last:border-b-0"
                    >
                      <span
                        className={`inline-flex items-center justify-center self-start shrink-0 min-w-[96px] px-2 py-0.5 border text-[10px] font-bold uppercase tracking-wider ${meta.className}`}
                      >
                        {t(meta.labelKey, meta.label)}
                      </span>
                      <span className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                        {item.text}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </article>
          ))}
        </div>

        {/* Footer */}
        <footer className="shrink-0 px-5 sm:px-6 py-3 border-t border-amber-500/25 bg-slate-950/60 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400">
            Ultima Draconis • {t('changelog.footerVersion', 'Актуальная версия')} v{LATEST_CHANGELOG_VERSION}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="ud-btn-obsidian px-5 py-1.5 text-xs font-bold cursor-pointer"
          >
            {t('common.close', 'Закрыть')}
          </button>
        </footer>
      </div>
    </div>,
    document.body
  );
}

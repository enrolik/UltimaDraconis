import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Heart, ExternalLink, Copy, Check, X } from 'lucide-react';
import { useI18n } from '../i18n/useI18n.js';

export const MONOBANK_JAR_URL = 'https://send.monobank.ua/jar/7A9SsU5Rjo';
export const MONOBANK_QR_SRC = '/assets/monobank_qr.png?v=2';

export default function SupportProjectModal({ isOpen, onClose, showToast }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2200);
    return () => clearTimeout(timer);
  }, [copied]);

  if (!isOpen || typeof document === 'undefined') return null;

  const handleCopy = () => {
    const onDone = () => {
      setCopied(true);
      showToast?.(t('support.copiedToast', 'Ссылка на банку Monobank скопирована!'));
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(MONOBANK_JAR_URL).then(onDone).catch(() => {
        showToast?.(t('support.copyError', 'Не удалось скопировать ссылку.'));
      });
      return;
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = MONOBANK_JAR_URL;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      onDone();
    } catch {
      showToast?.(t('support.copyError', 'Не удалось скопировать ссылку.'));
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9994] flex items-center justify-center p-4 bg-black/78 backdrop-blur-sm font-serif"
      role="dialog"
      aria-modal="true"
      aria-label={t('support.title', 'Поддержать проект')}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="ud-ornate relative w-full max-w-md rounded-2xl bg-slate-950/98 border border-amber-500/45 shadow-[0_24px_70px_rgba(0,0,0,0.88)] text-slate-100"
      >
        <div className="m-[5px] p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <h3 className="text-lg sm:text-xl font-extrabold text-amber-200 flex items-center gap-2">
                <Heart className="w-5 h-5 text-amber-400 shrink-0" />
                <span>{t('support.title', 'Поддержать проект')}</span>
              </h3>
              <p className="text-xs sm:text-sm text-slate-300/85 leading-relaxed">
                {t(
                  'support.subtitle',
                  'Если вам нравится Ultima Draconis, вы можете поддержать развитие проекта через банку Monobank — отсканируйте QR-код или перейдите по ссылке.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('common.close', 'Закрыть')}
              className="p-1.5 rounded-lg text-slate-400 hover:text-amber-200 hover:bg-slate-800/70 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mx-auto w-full max-w-[260px] aspect-square rounded-2xl overflow-hidden border border-amber-500/35 bg-white p-2 shadow-lg">
            <img
              src={MONOBANK_QR_SRC}
              alt={t('support.qrAlt', 'QR-код банки Monobank для поддержки проекта')}
              className="w-full h-full object-contain block select-none"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <a
              href={MONOBANK_JAR_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 px-4 py-2.5 rounded-xl bg-amber-500/22 hover:bg-amber-500/34 border border-amber-400/75 text-amber-100 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-4 h-4 shrink-0" />
              <span>{t('support.openJar', 'Открыть банку Monobank')}</span>
            </a>
            <button
              type="button"
              onClick={handleCopy}
              className="px-4 py-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 hover:border-amber-500/45 text-slate-200 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-emerald-200">{t('support.copied', 'Скопировано')}</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 shrink-0" />
                  <span>{t('support.copyLink', 'Копировать')}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

import { useEffect, useState } from 'react';
import { Play, RotateCcw, X } from 'lucide-react';
import BossEntranceOverlay from './BossEntranceOverlay.jsx';
import {
  BOSS_COLOR_PRESETS,
  BOSS_ENTRANCE_DURATION_MS,
  BOSS_SHAPE_OPTIONS,
  hexToRgba,
  normalizeBossEntranceConfig
} from '../utils/bossEntrance.js';
import { useI18n } from '../i18n/useI18n.js';

function ShapeMiniIcon({ shape, color }) {
  return (
    <svg viewBox="0 0 28 28" className="w-4 h-4 shrink-0" aria-hidden="true">
      {shape === 'runes' && (
        <>
          <circle cx="14" cy="14" r="10.5" fill="none" stroke={color} strokeWidth="1.5" />
          <circle cx="14" cy="14" r="6.5" fill="none" stroke={color} strokeWidth="1" strokeDasharray="2.5 2" />
          <line x1="14" y1="3" x2="14" y2="7" stroke={color} strokeWidth="1.4" />
          <line x1="14" y1="21" x2="14" y2="25" stroke={color} strokeWidth="1.4" />
        </>
      )}
      {shape === 'wings' && (
        <>
          <path d="M14 16 C10 10 5 8 2 10 C4 14 7 17 11 19" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M14 16 C18 10 23 8 26 10 C24 14 21 17 17 19" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="14" cy="14" r="3.2" fill="none" stroke={color} strokeWidth="1.4" />
        </>
      )}
      {shape === 'abyss' && (
        <>
          {[0, 90, 180, 270].map((deg) => (
            <path
              key={deg}
              d="M14 5 Q20 7 22 12"
              fill="none"
              stroke={color}
              strokeWidth="1.6"
              strokeLinecap="round"
              transform={`rotate(${deg} 14 14)`}
            />
          ))}
          <circle cx="14" cy="14" r="3.5" fill="none" stroke={color} strokeWidth="1.2" />
        </>
      )}
      {shape === 'crown' && (
        <>
          <polygon points="14,2 16.5,10 25,14 16.5,18 14,26 11.5,18 3,14 11.5,10" fill="none" stroke={color} strokeWidth="1.5" />
          <circle cx="14" cy="14" r="4" fill="none" stroke={color} strokeWidth="1" />
        </>
      )}
      {shape === 'shards' && (
        <>
          <polygon points="14,2 22,8 22,20 14,26 6,20 6,8" fill="none" stroke={color} strokeWidth="1.5" />
          <polygon points="14,6 20,19 8,19" fill="none" stroke={color} strokeWidth="1.1" />
        </>
      )}
      {shape === 'sand' && (
        <>
          <rect x="6.5" y="6.5" width="15" height="15" fill="none" stroke={color} strokeWidth="1.4" />
          <rect x="6.5" y="6.5" width="15" height="15" fill="none" stroke={color} strokeWidth="1.3" transform="rotate(45 14 14)" />
        </>
      )}
      {shape === 'quake' && (
        <>
          <polygon points="14,3 18,7 24,6 22,12 26,16 20,20 18,25 13,22 7,24 6,18 2,14 7,10 6,5 11,6" fill="none" stroke={color} strokeWidth="1.4" />
          <polyline points="14,7 11,13 16,16 13,21" fill="none" stroke={color} strokeWidth="1.4" />
        </>
      )}
      {shape === 'star' && (
        <>
          <polygon points="14,3 23,19 5,19" fill="none" stroke={color} strokeWidth="1.4" />
          <polygon points="14,25 23,9 5,9" fill="none" stroke={color} strokeWidth="1.4" />
        </>
      )}
    </svg>
  );
}

function getReadableAccent(primary, secondary) {
  const dark = ['#1e293b', '#0f172a', '#1f2937', '#0f4c5c', '#14532d', '#064e3b', '#065f46', '#4c1d95', '#6b21a8'];
  return dark.includes(String(secondary || '').toLowerCase()) ? primary : secondary;
}

export default function BossEntranceConfigEditor({
  value,
  onChange,
  previewName = '',
  compact = false
}) {
  const { t } = useI18n();
  const cfg = normalizeBossEntranceConfig(value);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);

  useEffect(() => {
    if (!previewPlaying) return undefined;
    const timer = setTimeout(() => setPreviewPlaying(false), BOSS_ENTRANCE_DURATION_MS + 100);
    return () => clearTimeout(timer);
  }, [previewPlaying, previewKey]);

  const updateField = (patch) => {
    const next = normalizeBossEntranceConfig({ ...cfg, ...patch }, cfg);
    onChange?.(next);
  };

  const triggerPreview = () => {
    setPreviewOpen(true);
    setPreviewPlaying(false);
    requestAnimationFrame(() => {
      setPreviewKey((k) => k + 1);
      setPreviewPlaying(true);
    });
  };

  const accentSub = getReadableAccent(cfg.primaryColor, cfg.secondaryColor);

  return (
    <div className={compact ? 'space-y-2.5 pt-2' : 'space-y-3 pt-2.5'}>
      <div className="h-px bg-gradient-to-r from-transparent via-amber-500/25 to-transparent" />

      {/* Color presets + custom pickers */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300/85">
            {t('bossEditor.colors', 'Цвета анимации')}
          </span>
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1 text-[10px] text-slate-400 cursor-pointer">
              <span>{t('bossEditor.primaryShort', 'Осн.')}</span>
              <input
                type="color"
                value={cfg.primaryColor}
                onChange={(e) => updateField({ primaryColor: e.target.value })}
                className="w-5 h-5 rounded border border-amber-500/40 bg-transparent p-0 cursor-pointer"
                aria-label={t('bossEditor.primaryAria', 'Основной цвет анимации')}
              />
            </label>
            <label className="inline-flex items-center gap-1 text-[10px] text-slate-400 cursor-pointer">
              <span>{t('bossEditor.secondaryShort', 'Доп.')}</span>
              <input
                type="color"
                value={cfg.secondaryColor}
                onChange={(e) => updateField({ secondaryColor: e.target.value })}
                className="w-5 h-5 rounded border border-amber-500/40 bg-transparent p-0 cursor-pointer"
                aria-label={t('bossEditor.secondaryAria', 'Дополнительный цвет анимации')}
              />
            </label>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {BOSS_COLOR_PRESETS.map((preset) => {
            const isSelected =
              cfg.primaryColor.toLowerCase() === preset.primary.toLowerCase() &&
              cfg.secondaryColor.toLowerCase() === preset.secondary.toLowerCase();
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  updateField({
                    primaryColor: preset.primary,
                    secondaryColor: preset.secondary
                  })
                }
                title={preset.label}
                aria-label={preset.label}
                className={`w-6 h-6 rounded-full transition-all cursor-pointer relative ${
                  isSelected
                    ? 'ring-2 ring-amber-300 ring-offset-1 ring-offset-slate-950 scale-110'
                    : 'opacity-80 hover:opacity-100'
                }`}
                style={{
                  background: `linear-gradient(135deg, ${preset.primary} 0%, ${preset.secondary} 100%)`
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Shapes */}
      <div className="space-y-1.5">
        <span className="block text-[10px] font-bold uppercase tracking-wider text-amber-300/85">
          {t('bossEditor.shape', 'Форма печати')}
        </span>
        <div className="grid grid-cols-4 gap-1.5">
          {BOSS_SHAPE_OPTIONS.map((opt) => {
            const active = cfg.shape === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateField({ shape: opt.id })}
                className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold flex flex-col items-center justify-center gap-1 border transition-colors cursor-pointer ${
                  active
                    ? 'border-amber-400/70 bg-amber-500/15 text-amber-200'
                    : 'border-slate-800/80 bg-transparent text-slate-400 hover:border-amber-500/35 hover:text-amber-200'
                }`}
              >
                <ShapeMiniIcon shape={opt.id} color={active ? cfg.primaryColor : '#94a3b8'} />
                <span className="truncate max-w-full">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom caption / subtitle */}
      <div className="space-y-1">
        <label className="block text-[10px] font-bold uppercase tracking-wider text-amber-300/85">
          {t('bossEditor.subtitleLabel', 'Подпись / титул босса')}
        </label>
        <input
          type="text"
          maxLength={32}
          value={cfg.subtitle || ''}
          onChange={(e) => updateField({ subtitle: e.target.value })}
          placeholder={t('bossEditor.defaultSubtitle', 'Появление')}
          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950/60 border-b border-amber-500/35 text-xs text-amber-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
        />
      </div>

      {/* Effect count + preview button */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="space-y-1">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-amber-300/85">
            {t('bossEditor.effectsLabel', 'Волны и эффекты')} ({cfg.effectCount})
          </span>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => updateField({ effectCount: n })}
                className={`w-7 h-7 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                  cfg.effectCount === n
                    ? 'border-amber-400/75 bg-amber-500/20 text-amber-200'
                    : 'border-slate-800 bg-transparent text-slate-400 hover:border-amber-500/40 hover:text-amber-200'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={triggerPreview}
          className="px-3 py-1.5 rounded-lg border border-amber-400/45 bg-amber-500/10 hover:bg-amber-500/20 text-[11px] font-bold text-amber-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer self-end"
        >
          {previewOpen ? <RotateCcw className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          <span>{previewOpen ? t('bossEditor.replay', 'Повторить') : t('bossEditor.preview', 'Предпросмотр')}</span>
        </button>
      </div>

      {/* Persistent preview panel (stays visible after animation ends) */}
      {previewOpen && (
        <div className="relative h-44 w-full overflow-hidden rounded-xl bg-slate-950/90 border border-amber-500/25 flex items-center justify-center">
          <button
            type="button"
            onClick={() => {
              setPreviewPlaying(false);
              setPreviewOpen(false);
            }}
            className="absolute top-2 right-2 z-20 p-1 rounded-lg text-slate-400 hover:text-amber-200 hover:bg-slate-900/80 transition-colors cursor-pointer"
            title={t('bossEditor.hidePreview', 'Скрыть предпросмотр')}
            aria-label={t('bossEditor.hidePreview', 'Скрыть предпросмотр')}
          >
            <X className="w-3.5 h-3.5" />
          </button>

          <div className="relative w-12 h-12 flex items-center justify-center">
            {/* Idle ornate nameplate shown when animation finishes */}
            {!previewPlaying && (
              <div className="absolute -top-9 left-1/2 -translate-x-1/2 flex flex-col items-center whitespace-nowrap pointer-events-none">
                <span
                  className="text-[7px] font-bold uppercase tracking-[0.22em] opacity-90"
                  style={{
                    color: accentSub,
                    textShadow: '0 1px 3px rgba(0,0,0,0.98)'
                  }}
                >
                  {cfg.subtitle || t('bossEditor.defaultSubtitle', 'Появление')}
                </span>
                <div className="flex items-center gap-1">
                  <span
                    className="w-1 h-1 rotate-45 shrink-0"
                    style={{ backgroundColor: cfg.primaryColor, boxShadow: `0 0 6px ${hexToRgba(cfg.primaryColor, 0.8)}` }}
                  />
                  <span
                    className="text-[11px] font-serif font-extrabold uppercase tracking-[0.1em]"
                    style={{
                      color: cfg.primaryColor,
                      textShadow: `0 1px 4px rgba(0,0,0,1), 0 0 10px ${hexToRgba(cfg.secondaryColor, 0.7)}`
                    }}
                  >
                    {previewName || t('bossEditor.defaultBoss', 'Босс')}
                  </span>
                  <span
                    className="w-1 h-1 rotate-45 shrink-0"
                    style={{ backgroundColor: cfg.primaryColor, boxShadow: `0 0 6px ${hexToRgba(cfg.primaryColor, 0.8)}` }}
                  />
                </div>
                <span
                  className="w-16 h-px mt-0.5"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${hexToRgba(cfg.primaryColor, 0.85)}, transparent)`
                  }}
                />
              </div>
            )}

            <div
              key={previewPlaying ? `prev_tok_${previewKey}` : 'prev_tok_idle'}
              className={`${
                previewPlaying ? 'ud-boss-token-emerge' : ''
              } w-12 h-12 rounded-full border-2 shadow-lg flex items-center justify-center text-xs font-bold`}
              style={{
                borderColor: cfg.primaryColor,
                backgroundColor: '#120d14',
                color: cfg.primaryColor,
                boxShadow: `0 0 16px ${hexToRgba(cfg.secondaryColor, 0.45)}`
              }}
            >
              {(previewName || t('bossEditor.defaultBoss', 'Босс')).slice(0, 1).toUpperCase()}
            </div>

            {previewPlaying && (
              <BossEntranceOverlay
                key={`prev_vfx_${previewKey}`}
                name={previewName || t('bossEditor.defaultBoss', 'Босс')}
                active
                config={cfg}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

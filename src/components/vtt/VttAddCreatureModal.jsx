import { createPortal } from 'react-dom';
import {
  Skull,
  X,
  BookOpen,
  ArrowRight,
  Upload,
  Trash2,
  ChevronDown,
  RotateCcw,
  Heart,
  Shield,
  Dices,
  Maximize2,
  Minus,
  Plus,
  Eye,
  EyeOff,
  MapPin,
  Crown
} from 'lucide-react';
import { TOKEN_FRAMES, TOKEN_BORDER_COLORS } from '../../constants/dnd.js';
import { rollSingleDie } from '../../utils/dndHelpers.js';
import TokenFrameVisual from '../TokenFrameVisual.jsx';
import BossEntranceConfigEditor from '../BossEntranceConfigEditor.jsx';
import { DEFAULT_BOSS_ENTRANCE_CONFIG } from '../../utils/bossEntrance.js';
import { useI18n } from '../../i18n/useI18n.js';

export default function VttAddCreatureModal({
  open,
  onClose,
  enemyForm,
  setEnemyForm,
  onSubmit,
  bestiaryEntries,
  onOpenBestiaryPicker,
  isDraggingEnemyImage,
  setIsDraggingEnemyImage,
  enemyImagePanelOpen,
  setEnemyImagePanelOpen,
  enemyFramePanelOpen,
  setEnemyFramePanelOpen,
  enemyImageDragRef,
  enemyPreviewStageRef,
  enemyAvatarInputRef,
  processEnemyAvatarFile,
  handleEnemyAvatarUpload,
  handleEnemyCustomFrameUpload
}) {
  const { t } = useI18n();
  if (!open || typeof document === 'undefined') return null;
  const activeFrameId =
    enemyForm.tokenFrame === 'default' ? 'none' : enemyForm.tokenFrame || 'none';
  const activeFrameMeta = TOKEN_FRAMES.find((f) => f.id === activeFrameId);

  return createPortal(
    <div
      onMouseDown={onClose}
      className="fixed inset-0 z-[9998] bg-black/78 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        className="ud-ornate ud-enemy-modal w-full max-w-lg rounded-2xl bg-slate-900 border border-amber-500/40 shadow-2xl overflow-hidden text-slate-100"
      >
        <form
          onSubmit={onSubmit}
          className="ud-homm-scroll max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 font-serif"
        >
          {/* Centered sculpted header with side gold hairlines (inspired by Passive Senses) */}
          <div className="relative flex items-center justify-center pt-0.5 pb-1">
            <h3 className="ud-enemy-modal-title w-full text-center text-sm sm:text-base font-bold uppercase tracking-[0.14em] text-amber-200 flex items-center justify-center gap-2">
              <Skull className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{t('vttAdd.title')}</span>
            </h3>
            <button
              type="button"
              onClick={onClose}
              className="absolute right-0 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-amber-200 hover:bg-slate-800/80 transition-colors cursor-pointer"
              aria-label={t('common.close')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Altar CTA: Jump straight to Compendium Bestiary in Battle Pick Mode */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenBestiaryPicker?.();
            }}
            className="ud-enemy-bestiary-cta w-full px-3.5 py-3 rounded-xl flex items-center justify-between gap-3 text-left transition-all cursor-pointer group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="ud-enemy-bestiary-emblem w-10 h-10 rounded-full flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4 text-amber-300" />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold text-amber-200 group-hover:text-amber-100 truncate">
                  {t('vttAdd.bestiaryCta')}
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  {bestiaryEntries.length > 0
                    ? t('vttAdd.bestiaryCount').replace('{n}', String(bestiaryEntries.length))
                    : t('vttAdd.bestiaryEmpty')}
                </div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-amber-400 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
          </button>

          {/* Divider */}
          <div className="ud-enemy-divider flex items-center gap-3 text-[10px] uppercase tracking-[0.18em] text-slate-500">
            <span className="flex-1 h-px bg-slate-800/80 ud-enemy-divider-line" />
            <span>{t('vttAdd.orManual')}</span>
            <span className="flex-1 h-px bg-slate-800/80 ud-enemy-divider-line" />
          </div>

          {/* Creature Name */}
          <div>
            <label
              htmlFor="ud-enemy-name-input"
              className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-slate-400 block mb-1.5 text-center"
            >
              {t('vttAdd.nameLabel')}
            </label>
            <input
              id="ud-enemy-name-input"
              type="text"
              required
              placeholder={t('vttAdd.namePlaceholder')}
              value={enemyForm.name}
              onChange={(e) => setEnemyForm({ ...enemyForm, name: e.target.value })}
              className="ud-enemy-name-input w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm font-semibold text-center text-amber-100 placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Живой предпросмотр и загрузка портрета на тактической клетке */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
            }}
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer?.files?.[0];
              if (file) processEnemyAvatarFile(file);
            }}
            className="ud-enemy-preview-altar rounded-2xl bg-slate-950 border border-slate-800 p-4 flex flex-col items-center justify-center relative overflow-hidden space-y-3"
          >
            <div
              className="absolute inset-0 opacity-25 pointer-events-none"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(245,158,11,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(245,158,11,0.35) 1px, transparent 1px)',
                backgroundSize: '32px 32px'
              }}
            />

            <input
              ref={enemyAvatarInputRef}
              type="file"
              accept="image/*"
              onChange={handleEnemyAvatarUpload}
              className="hidden"
            />

            <div className="relative z-10 flex flex-col items-center pt-2">
              <div
                className="mb-1.5 text-[11px] font-semibold text-slate-100 max-w-[160px] truncate"
                style={{ textShadow: '0 1px 3px rgba(2,6,23,0.98)' }}
              >
                {enemyForm.name || t('vttAdd.defaultEnemy')}
              </div>
              <div
                ref={enemyPreviewStageRef}
                onClick={() => {
                  if (!enemyForm.avatar) {
                    enemyAvatarInputRef.current?.click();
                  }
                }}
                onMouseDown={(e) => {
                  if (!enemyForm.avatar) return;
                  e.preventDefault();
                  enemyImageDragRef.current = {
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: enemyForm.tokenImageX ?? 0,
                    origY: enemyForm.tokenImageY ?? 0,
                    sizePx: e.currentTarget.clientWidth || 144
                  };
                  setIsDraggingEnemyImage(true);
                }}
                onTouchStart={(e) => {
                  if (!enemyForm.avatar || !e.touches?.[0]) return;
                  enemyImageDragRef.current = {
                    startX: e.touches[0].clientX,
                    startY: e.touches[0].clientY,
                    origX: enemyForm.tokenImageX ?? 0,
                    origY: enemyForm.tokenImageY ?? 0,
                    sizePx: e.currentTarget.clientWidth || 144
                  };
                  setIsDraggingEnemyImage(true);
                }}
                className={`relative w-36 h-36 sm:w-40 sm:h-40 flex items-center justify-center shrink-0 select-none ${
                  enemyForm.avatar
                    ? isDraggingEnemyImage
                      ? 'cursor-grabbing'
                      : 'cursor-grab'
                    : 'cursor-pointer'
                }`}
                title={
                  enemyForm.avatar
                    ? t('vttAdd.dragTitle')
                    : t('vttAdd.dropTitle')
                }
              >
                <TokenFrameVisual
                  avatar={enemyForm.avatar || ''}
                  name={enemyForm.name || t('vttAdd.defaultInitials')}
                  color={enemyForm.color || '#ef4444'}
                  tokenFrame={
                    enemyForm.tokenFrame === 'default'
                      ? 'none'
                      : enemyForm.tokenFrame || 'none'
                  }
                  customFrameUrl={enemyForm.tokenCustomFrame || ''}
                  frameScale={enemyForm.tokenFrameScale ?? 1}
                  imageScale={enemyForm.tokenImageScale ?? 1}
                  imageX={enemyForm.tokenImageX ?? 0}
                  imageY={enemyForm.tokenImageY ?? 0}
                  imageFit={enemyForm.tokenImageFit || 'contain'}
                  disableImageTransition={isDraggingEnemyImage}
                  allowBorderOnNone={true}
                  showHpBar={true}
                  hpPct={100}
                  sizeClass="w-32 h-32 sm:w-36 sm:h-36"
                  initialsClass="text-2xl"
                />
              </div>
            </div>

            <span className="relative z-10 text-[10px] text-slate-400 text-center">
              {enemyForm.avatar
                ? t('vttAdd.dragHint')
                : t('vttAdd.dropHint')}
            </span>

            <div className="relative z-10 w-full flex items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => enemyAvatarInputRef.current?.click()}
                className="flex-1 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-amber-500/50 text-xs font-semibold text-amber-300 flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Upload className="w-4 h-4" />
                <span>{enemyForm.avatar ? t('vttAdd.changePhoto') : t('vttAdd.uploadPhoto')}</span>
              </button>
              {enemyForm.avatar && (
                <button
                  type="button"
                  onClick={() => {
                    setEnemyImagePanelOpen(false);
                    setEnemyForm((prev) => ({
                      ...prev,
                      avatar: '',
                      tokenImageScale: 1,
                      tokenImageX: 0,
                      tokenImageY: 0,
                      tokenImageFit: 'contain'
                    }));
                  }}
                  className="p-2 rounded-xl bg-slate-900 hover:bg-rose-950/70 border border-slate-700 hover:border-rose-500/40 text-slate-400 hover:text-rose-300 transition-colors"
                  title={t('vttAdd.removePhoto')}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Сворачиваемое кадрирование портрета */}
          {enemyForm.avatar && (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
              <button
                type="button"
                onClick={() => setEnemyImagePanelOpen((prev) => !prev)}
                className="w-full flex items-center justify-between gap-2 text-left group"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 group-hover:text-slate-200 transition-colors">
                    {t('vttAdd.imgPos')}
                  </span>
                  <span className="text-[11px] font-mono text-amber-300/85">
                    {Number(enemyForm.tokenImageScale ?? 1).toFixed(2)}×
                  </span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 group-hover:text-amber-300 transition-transform duration-200 ${
                    enemyImagePanelOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {enemyImagePanelOpen && (
                <div className="pt-2.5 mt-2.5 border-t border-slate-800/80 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-slate-500">
                      {t('vttAdd.imgPosHint')}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setEnemyForm((prev) => ({
                          ...prev,
                          tokenImageScale: 1,
                          tokenImageX: 0,
                          tokenImageY: 0,
                          tokenImageFit: 'contain'
                        }))
                      }
                      className="text-[11px] text-amber-400 hover:text-amber-300 flex items-center gap-1 shrink-0"
                      title={t('vttAdd.resetPosTitle')}
                    >
                      <RotateCcw className="w-3 h-3" /> {t('vttAdd.resetShort')}
                    </button>
                  </div>

                  <div className="space-y-2 text-[11px]">
                    <div className="flex items-center justify-between gap-2 pb-1">
                      <span className="text-slate-400">{t('vttAdd.fitLabel')}</span>
                      <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            setEnemyForm((prev) => ({
                              ...prev,
                              tokenImageFit: 'contain'
                            }))
                          }
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                            (enemyForm.tokenImageFit || 'contain') === 'contain'
                              ? 'bg-amber-500/25 text-amber-200'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {t('vttAdd.fitContain')}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEnemyForm((prev) => ({
                              ...prev,
                              tokenImageFit: 'cover'
                            }))
                          }
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                            (enemyForm.tokenImageFit || 'contain') === 'cover'
                              ? 'bg-amber-500/25 text-amber-200'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {t('vttAdd.fitCover')}
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="w-20 text-slate-400 shrink-0">{t('vttAdd.zoom')}</span>
                      <input
                        type="range"
                        min={0.5}
                        max={4}
                        step={0.05}
                        value={enemyForm.tokenImageScale ?? 1}
                        onChange={(e) =>
                          setEnemyForm({
                            ...enemyForm,
                            tokenImageScale: parseFloat(e.target.value)
                          })
                        }
                        className="flex-1 h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                      />
                      <span className="w-10 text-right font-mono text-amber-300">
                        {Number(enemyForm.tokenImageScale ?? 1).toFixed(2)}×
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="w-20 text-slate-400 shrink-0">{t('vttAdd.shiftX')}</span>
                      <input
                        type="range"
                        min={-80}
                        max={80}
                        step={1}
                        value={enemyForm.tokenImageX ?? 0}
                        onChange={(e) =>
                          setEnemyForm({
                            ...enemyForm,
                            tokenImageX: parseInt(e.target.value, 10)
                          })
                        }
                        className="flex-1 h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                      />
                      <span className="w-10 text-right font-mono text-slate-300">
                        {enemyForm.tokenImageX ?? 0}%
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="w-20 text-slate-400 shrink-0">{t('vttAdd.shiftY')}</span>
                      <input
                        type="range"
                        min={-80}
                        max={80}
                        step={1}
                        value={enemyForm.tokenImageY ?? 0}
                        onChange={(e) =>
                          setEnemyForm({
                            ...enemyForm,
                            tokenImageY: parseInt(e.target.value, 10)
                          })
                        }
                        className="flex-1 h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                      />
                      <span className="w-10 text-right font-mono text-slate-300">
                        {enemyForm.tokenImageY ?? 0}%
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Сворачиваемый выбор рамки токена и цвета контура (только при «Без рамки») */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
            <button
              type="button"
              onClick={() => setEnemyFramePanelOpen((prev) => !prev)}
              className="w-full flex items-center justify-between gap-2 text-left group"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 group-hover:text-slate-200 transition-colors">
                  {t('vttAdd.frameTitle')}
                </span>
                <span className="text-[11px] text-amber-300/85 truncate">
                  {t(`frame.${activeFrameId}.label`, activeFrameMeta?.label || t('frame.none.label'))}
                </span>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 group-hover:text-amber-300 transition-transform duration-200 shrink-0 ${
                  enemyFramePanelOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {enemyFramePanelOpen && (
              <div className="pt-2.5 mt-2.5 border-t border-slate-800/80 space-y-3">
                <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1 py-0.5">
                  {TOKEN_FRAMES.filter(
                    (f) =>
                      f.id !== 'default' &&
                      (f.id !== 'custom' || Boolean(enemyForm.tokenCustomFrame))
                  ).map((frame) => {
                    const currentFrameId =
                      enemyForm.tokenFrame === 'default'
                        ? 'none'
                        : enemyForm.tokenFrame || 'none';
                    const active = currentFrameId === frame.id;
                    return (
                      <button
                        key={frame.id}
                        type="button"
                        onClick={() =>
                          setEnemyForm({ ...enemyForm, tokenFrame: frame.id })
                        }
                        className={`p-2 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
                          active
                            ? 'bg-amber-500/15 border-amber-400 text-amber-200 shadow-sm'
                            : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="w-9 h-9 p-0.5 shrink-0">
                          <TokenFrameVisual
                            avatar={enemyForm.avatar || ''}
                            name={enemyForm.name || t('vttAdd.defaultInitials')}
                            color={enemyForm.color || '#ef4444'}
                            tokenFrame={frame.id}
                            customFrameUrl={enemyForm.tokenCustomFrame || ''}
                            imageScale={enemyForm.tokenImageScale ?? 1}
                            imageX={enemyForm.tokenImageX ?? 0}
                            imageY={enemyForm.tokenImageY ?? 0}
                            imageFit={enemyForm.tokenImageFit || 'contain'}
                            allowBorderOnNone={true}
                            compact
                            initialsClass="text-[9px]"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">
                            {t(`frame.${frame.id}.label`, frame.label)}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {t(`frame.${frame.id}.desc`, frame.description)}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400">
                    {t('vttAdd.customPngHint')}
                  </span>
                  <label className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold cursor-pointer flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{enemyForm.tokenCustomFrame ? t('vttAdd.replacePng') : t('vttAdd.choosePng')}</span>
                    <input
                      type="file"
                      accept="image/png,image/webp,image/*"
                      onChange={handleEnemyCustomFrameUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {(enemyForm.tokenFrame || 'none') !== 'default' &&
                  (enemyForm.tokenFrame || 'none') !== 'none' && (
                    <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-300">{t('vttAdd.frameScale')}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-amber-300">
                            {Math.round((enemyForm.tokenFrameScale ?? 1) * 100)}%
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setEnemyForm({ ...enemyForm, tokenFrameScale: 1 })
                            }
                            className="text-[10px] text-slate-400 hover:text-amber-300 flex items-center gap-0.5"
                            title={t('vttAdd.resetFrameScale')}
                          >
                            <RotateCcw className="w-3 h-3" /> 100%
                          </button>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={0.65}
                        max={1.75}
                        step={0.02}
                        value={enemyForm.tokenFrameScale ?? 1}
                        onChange={(e) =>
                          setEnemyForm({
                            ...enemyForm,
                            tokenFrameScale: parseFloat(e.target.value)
                          })
                        }
                        className="w-full h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                      />
                    </div>
                  )}

                {((enemyForm.tokenFrame || 'none') === 'none' ||
                  enemyForm.tokenFrame === 'default') && (
                  <div className="pt-2.5 border-t border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        {t('vttAdd.borderColor')}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {enemyForm.color === 'transparent'
                          ? t('vttAdd.borderHidden')
                          : enemyForm.color || '#ef4444'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {TOKEN_BORDER_COLORS.map((preset) => {
                        const isTransparent = preset.hex === 'transparent';
                        const isSelected = enemyForm.color === preset.hex;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            title={t(`border.${preset.id}`, preset.label)}
                            onClick={() =>
                              setEnemyForm({ ...enemyForm, color: preset.hex })
                            }
                            style={
                              isTransparent ? undefined : { backgroundColor: preset.hex }
                            }
                            className={`h-7 rounded-full border transition-transform flex items-center justify-center ${
                              isTransparent
                                ? 'px-2.5 bg-slate-900 text-[11px] font-semibold text-slate-300'
                                : 'w-7'
                            } ${
                              isSelected
                                ? 'border-white scale-110 ring-2 ring-amber-400/70'
                                : 'border-slate-700 hover:scale-105'
                            }`}
                          >
                            {isTransparent ? t('border.none') : null}
                          </button>
                        );
                      })}
                      <label
                        title={t('vttAdd.borderCustomTitle')}
                        className="ml-auto px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-300 flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>RGB</span>
                        <input
                          type="color"
                          value={
                            enemyForm.color && enemyForm.color !== 'transparent'
                              ? enemyForm.color
                              : '#ef4444'
                          }
                          onChange={(e) =>
                            setEnemyForm({ ...enemyForm, color: e.target.value })
                          }
                          className="w-5 h-5 rounded-full bg-transparent border-0 p-0 cursor-pointer"
                        />
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sculpted Circular Stat Medallions (echoing Passive Senses) */}
          <div className="pt-1 space-y-2.5">
            <div className="ud-enemy-stats-title text-[10.5px] font-bold uppercase tracking-[0.16em] text-amber-200/90 text-center flex items-center justify-center gap-2">
              <span>{t('vttAdd.paramsTitle')}</span>
            </div>

            <div className="ud-enemy-medallion-grid grid grid-cols-4 gap-2 sm:gap-3 pt-1">
              {/* Хиты (HP) */}
              <div className="ud-enemy-stat-medallion flex flex-col items-center" data-stat="hp">
                <div className="ud-enemy-med-disc">
                  <Heart className="w-3.5 h-3.5 text-rose-400 ud-enemy-med-icon" />
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label={t('vttAdd.hpAria')}
                    value={enemyForm.hp}
                    onChange={(e) =>
                      setEnemyForm({
                        ...enemyForm,
                        hp: parseInt(e.target.value.replace(/\D/g, '') || '0', 10)
                      })
                    }
                    className="ud-enemy-med-input tabular-nums"
                  />
                </div>
                <span className="ud-enemy-med-label">{t('vttAdd.hp')}</span>
              </div>

              {/* КД (AC) */}
              <div className="ud-enemy-stat-medallion flex flex-col items-center" data-stat="ac">
                <div className="ud-enemy-med-disc">
                  <Shield className="w-3.5 h-3.5 text-sky-400 ud-enemy-med-icon" />
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label={t('vttAdd.acAria')}
                    value={enemyForm.ac}
                    onChange={(e) =>
                      setEnemyForm({
                        ...enemyForm,
                        ac: parseInt(e.target.value.replace(/\D/g, '') || '0', 10)
                      })
                    }
                    className="ud-enemy-med-input tabular-nums"
                  />
                </div>
                <span className="ud-enemy-med-label">{t('vttAdd.ac')}</span>
              </div>

              {/* Инициатива */}
              <div className="ud-enemy-stat-medallion flex flex-col items-center" data-stat="init">
                <div className="ud-enemy-med-disc">
                  <Dices className="w-3.5 h-3.5 text-amber-300 ud-enemy-med-icon" />
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label={t('vttAdd.initAria')}
                    value={enemyForm.initiative}
                    onChange={(e) =>
                      setEnemyForm({
                        ...enemyForm,
                        initiative: parseInt(
                          e.target.value.replace(/(?!^)-|[^0-9-]/g, '') || '0',
                          10
                        )
                      })
                    }
                    className="ud-enemy-med-input tabular-nums"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const rolled = rollSingleDie(20);
                    setEnemyForm((prev) => ({ ...prev, initiative: rolled }));
                  }}
                  className="ud-enemy-med-label ud-enemy-med-roll-btn inline-flex items-center gap-1 cursor-pointer"
                  title={t('vttAdd.initRollTitle')}
                >
                  <span>{t('vttAdd.init')}</span>
                  <Dices className="w-3 h-3 opacity-80" />
                </button>
              </div>

              {/* Размер (клик переключает 1×1 → 2×2 → 3×3) */}
              <div className="ud-enemy-stat-medallion flex flex-col items-center" data-stat="size">
                <button
                  type="button"
                  onClick={() =>
                    setEnemyForm((prev) => ({
                      ...prev,
                      size: prev.size === 1 ? 2 : prev.size === 2 ? 3 : 1
                    }))
                  }
                  className="ud-enemy-med-disc cursor-pointer"
                  title={t('vttAdd.sizeTitle')}
                >
                  <Maximize2 className="w-3.5 h-3.5 text-purple-300 ud-enemy-med-icon" />
                  <span className="ud-enemy-med-value tabular-nums">
                    {enemyForm.size}×{enemyForm.size}
                  </span>
                </button>
                <span className="ud-enemy-med-label">
                  {enemyForm.size === 3
                    ? t('vttAdd.sizeHuge')
                    : enemyForm.size === 2
                    ? t('vttAdd.sizeLarge')
                    : t('vttAdd.size')}
                </span>
              </div>
            </div>
          </div>

          {/* Spawn Controls: Quantity & Hidden by Default */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-800/80">
            <div className="ud-bestiary-pick-stepper inline-flex items-center rounded-xl overflow-hidden">
              <span className="px-2.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-400 select-none">
                {t('vttAdd.qty')}
              </span>
              <button
                type="button"
                onClick={() =>
                  setEnemyForm((prev) => ({
                    ...prev,
                    quantity: Math.max(1, (Number(prev.quantity) || 1) - 1)
                  }))
                }
                disabled={(Number(enemyForm.quantity) || 1) <= 1}
                className="w-8 h-8 flex items-center justify-center text-slate-300 hover:text-amber-200 disabled:opacity-35 transition-colors cursor-pointer"
                aria-label={t('vttAdd.qtyDec')}
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-7 text-center font-mono text-sm font-bold text-amber-200 tabular-nums select-none">
                {Math.max(1, Math.min(12, Number(enemyForm.quantity) || 1))}
              </span>
              <button
                type="button"
                onClick={() =>
                  setEnemyForm((prev) => ({
                    ...prev,
                    quantity: Math.min(12, (Number(prev.quantity) || 1) + 1)
                  }))
                }
                disabled={(Number(enemyForm.quantity) || 1) >= 12}
                className="w-8 h-8 flex items-center justify-center text-slate-300 hover:text-amber-200 disabled:opacity-35 transition-colors cursor-pointer"
                aria-label={t('vttAdd.qtyInc')}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              data-hidden={enemyForm.hiddenForPlayers !== false ? 'true' : 'false'}
              onClick={() =>
                setEnemyForm((prev) => ({
                  ...prev,
                  hiddenForPlayers: !(prev.hiddenForPlayers !== false)
                }))
              }
              className="ud-bestiary-pick-hidden-toggle px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
            >
              {enemyForm.hiddenForPlayers !== false ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>{t('vttAdd.hiddenForPlayers')}</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span>{t('vttAdd.visibleAll')}</span>
                </>
              )}
            </button>

            <button
              type="button"
              aria-pressed={Boolean(enemyForm.bossEntrance)}
              onClick={() =>
                setEnemyForm((prev) => ({
                  ...prev,
                  bossEntrance: !prev.bossEntrance
                }))
              }
              title={t('vttAdd.bossEntranceTitle')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all cursor-pointer whitespace-nowrap ${
                enemyForm.bossEntrance
                  ? 'bg-amber-500/20 border-amber-400/70 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.2)]'
                  : 'bg-slate-950/70 border-slate-700/80 text-slate-400 hover:border-amber-500/40 hover:text-amber-200'
              }`}
            >
              <Crown className="w-3.5 h-3.5 shrink-0" />
              <span>{t('vttAdd.bossEntrance')}</span>
            </button>
          </div>

          {enemyForm.bossEntrance && (
            <BossEntranceConfigEditor
              compact
              value={enemyForm.bossEntranceConfig || DEFAULT_BOSS_ENTRANCE_CONFIG}
              onChange={(nextCfg) =>
                setEnemyForm((prev) => ({
                  ...prev,
                  bossEntranceConfig: nextCfg
                }))
              }
              previewName={enemyForm.name || t('vttAdd.defaultBoss')}
            />
          )}

          {/* Footer Actions */}
          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 transition-colors cursor-pointer"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              className="ud-bestiary-pick-btn flex-1 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              {enemyForm.hiddenForPlayers !== false ? (
                <EyeOff className="w-3.5 h-3.5" />
              ) : (
                <MapPin className="w-3.5 h-3.5" />
              )}
              <span>
                {t('vttAdd.toMap')}
                {(Number(enemyForm.quantity) || 1) > 1
                  ? ` ×${Math.max(1, Math.min(12, Number(enemyForm.quantity) || 1))}`
                  : ''}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

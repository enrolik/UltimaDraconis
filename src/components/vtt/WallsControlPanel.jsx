import { useState, useEffect } from 'react';
import {
  BrickWall,
  DoorClosed,
  DoorOpen,
  AppWindow,
  Eraser,
  MousePointer2,
  Magnet,
  Undo2,
  Trash2,
  ScanEye,
  Eye,
  EyeOff,
  X
} from 'lucide-react';
import { useI18n } from '../../i18n/useI18n.js';

export default function WallsControlPanel({
  fogState,
  wallTool,
  setWallTool,
  snapWallsToGrid,
  setSnapWallsToGrid,
  showWallsOverlay,
  setShowWallsOverlay,
  onToggleDynamicVision,
  onChangeVisionRange,
  onUndoWall,
  onClearWalls,
  onFinishChain,
  hasActiveChain,
  onClose
}) {
  const { t } = useI18n();
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!confirmClear) return undefined;
    const timer = setTimeout(() => setConfirmClear(false), 3200);
    return () => clearTimeout(timer);
  }, [confirmClear]);

  const wallCount = fogState.walls.filter((w) => w.type === 'wall').length;
  const doorCount = fogState.walls.filter((w) => w.type === 'door').length;
  const windowCount = fogState.walls.filter((w) => w.type === 'window').length;
  const totalWalls = fogState.walls.length;
  const rangeCells = fogState.visionRangeCells || 12;
  const rangeFeet = rangeCells * 5;

  const tools = [
    {
      id: 'wall',
      label: t('vtt.wallToolWall', 'Стена'),
      icon: BrickWall,
      activeCls: 'bg-amber-500/20 border-amber-400/70 text-amber-200'
    },
    {
      id: 'door',
      label: t('vtt.wallToolDoor', 'Дверь'),
      icon: DoorClosed,
      activeCls: 'bg-rose-500/20 border-rose-400/65 text-rose-200'
    },
    {
      id: 'window',
      label: t('vtt.wallToolWindow', 'Окно'),
      icon: AppWindow,
      activeCls: 'bg-sky-500/20 border-sky-400/65 text-sky-200'
    },
    {
      id: 'toggle_door',
      label: t('vtt.wallToolToggleDoor', 'Двери'),
      icon: DoorOpen,
      activeCls: 'bg-emerald-500/20 border-emerald-400/65 text-emerald-200'
    },
    {
      id: 'erase',
      label: t('vtt.wallToolErase', 'Ластик'),
      icon: Eraser,
      activeCls: 'bg-rose-500/20 border-rose-400/65 text-rose-200'
    },
    {
      id: 'pan',
      label: t('vtt.wallToolPan', 'Обзор'),
      icon: MousePointer2,
      activeCls: 'bg-slate-600/35 border-slate-400/60 text-slate-100'
    }
  ];

  return (
    <div
      data-vtt-ui="true"
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      className="ud-vtt-fog-bar absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-[28] w-[244px] max-w-[calc(100vw-24px)] max-h-[min(74dvh,calc(100%-120px))] flex flex-col bg-slate-950/92 backdrop-blur-2xl border border-amber-400/35 rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.85),inset_0_0_0_2px_rgba(15,23,42,0.85),inset_0_0_0_3px_rgba(245,158,11,0.2)] overflow-hidden text-slate-100"
    >
      {/* Заголовок панели */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-amber-200/15 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <BrickWall className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="text-[11px] font-serif font-bold uppercase tracking-wider text-amber-300 truncate">
            {t('vtt.wallsTitle', 'Стены и обзор')}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          title={t('common.close', 'Закрыть')}
          aria-label={t('common.close', 'Закрыть')}
          className="p-0.5 rounded-lg text-slate-400 hover:text-amber-200 hover:bg-slate-800/70 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="p-2.5 space-y-2 overflow-y-auto">
        {/* Динамический обзор */}
        <div className="bg-slate-900/65 rounded-lg p-2 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-200 truncate">
              <ScanEye className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">{t('vtt.dynamicVision', 'Авто-обзор')}</span>
            </span>
            <button
              type="button"
              onClick={onToggleDynamicVision}
              className={`px-1.5 py-0.5 bg-transparent border-0 text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1 transition-colors cursor-pointer shrink-0 ${
                fogState.dynamicVision
                  ? 'text-emerald-400 hover:text-emerald-300'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full transition-colors ${
                  fogState.dynamicVision
                    ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]'
                    : 'bg-slate-600'
                }`}
              />
              <span>{fogState.dynamicVision ? t('weather.on') : t('weather.off')}</span>
            </button>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-[10.5px]">
              <span className="text-slate-400 truncate">
                {t('vtt.visionRange', 'Радиус обзора')}
              </span>
              <span className="font-mono font-bold text-amber-400 shrink-0">
                {rangeCells} ({rangeFeet} {t('vtt.ftShort', 'фт.')})
              </span>
            </div>
            <input
              type="range"
              min={3}
              max={30}
              step={1}
              value={rangeCells}
              onChange={(e) => onChangeVisionRange(Number(e.target.value))}
              className="ud-weather-range w-full h-1.5 bg-slate-800 rounded-lg appearance-none accent-amber-500 cursor-pointer"
            />
          </div>
        </div>

        {/* Инструменты рисования стен/дверей */}
        <div className="bg-slate-900/65 rounded-lg p-1.5 space-y-1.5">
          <div className="grid grid-cols-2 gap-1">
            {tools.map((item) => {
              const Icon = item.icon;
              const active = wallTool === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setWallTool(item.id)}
                  className={`h-7 px-2 rounded-md text-[10.5px] font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer ${
                    active
                      ? item.activeCls
                      : 'border-transparent bg-slate-950/55 text-slate-400 hover:text-slate-200 hover:bg-slate-800/70'
                  }`}
                >
                  <Icon className="w-3 h-3 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          {hasActiveChain && (
            <button
              type="button"
              onClick={onFinishChain}
              className="w-full h-6 rounded-md bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 text-[10px] font-semibold transition-colors cursor-pointer"
            >
              {t('vtt.wallFinishChain', 'Завершить линию (Esc)')}
            </button>
          )}
        </div>

        {/* Настройки сетки и отображения */}
        <div className="bg-slate-900/65 rounded-lg p-1.5 grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => setSnapWallsToGrid((v) => !v)}
            title={t('vtt.wallSnapGrid', 'Привязка к сетке')}
            className={`h-7 px-2 rounded-md text-[10px] font-semibold border flex items-center justify-center gap-1 transition-colors cursor-pointer ${
              snapWallsToGrid
                ? 'bg-amber-500/18 border-amber-400/60 text-amber-200'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Magnet className="w-3 h-3 shrink-0" />
            <span className="truncate">{t('vtt.wallSnapShort', 'Сетка')}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowWallsOverlay((v) => !v)}
            title={t('vtt.wallShowOverlay', 'Показывать линии мастеру')}
            className={`h-7 px-2 rounded-md text-[10px] font-semibold border flex items-center justify-center gap-1 transition-colors cursor-pointer ${
              showWallsOverlay
                ? 'bg-sky-500/18 border-sky-400/60 text-sky-200'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {showWallsOverlay ? (
              <Eye className="w-3 h-3 shrink-0" />
            ) : (
              <EyeOff className="w-3 h-3 shrink-0" />
            )}
            <span className="truncate">{t('vtt.wallShowShort', 'Линии')}</span>
          </button>
        </div>

        {/* Счётчик */}
        {totalWalls > 0 && (
          <div className="flex items-center justify-between px-1.5 text-[10px] font-mono text-slate-400">
            <span className="flex items-center gap-1">
              <span className="w-2 h-0.5 rounded bg-amber-400 inline-block" />
              {wallCount}
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-0.5 rounded bg-rose-400 inline-block" />
              {doorCount}
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-0.5 rounded bg-sky-400 inline-block" />
              {windowCount}
            </span>
          </div>
        )}

        {/* Подсказка */}
        <p className="px-1 text-[10px] leading-snug text-slate-400">
          {wallTool === 'toggle_door'
            ? t('vtt.wallHintToggleDoor', 'Нажмите на дверь, чтобы открыть или закрыть её.')
            : wallTool === 'erase'
            ? t('vtt.wallHintErase', 'Нажмите на линию, чтобы удалить её.')
            : wallTool === 'pan'
            ? t('vtt.wallHintPan', 'Свободное перемещение карты. Панель остаётся открытой.')
            : t(
                'vtt.wallHintDraw',
                'Кликайте по углам для рисования линии. Правый клик или Esc — завершить.'
              )}
        </p>

        {/* Отмена / Очистить */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onUndoWall}
            disabled={totalWalls === 0}
            className="flex-1 h-7 px-2 rounded-lg bg-slate-900/65 hover:bg-slate-800/90 text-[10.5px] font-semibold text-slate-300 hover:text-amber-200 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center gap-1 transition-colors cursor-pointer"
          >
            <Undo2 className="w-3 h-3 shrink-0" />
            <span>{t('vtt.fogUndo', 'Отменить')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!confirmClear) {
                setConfirmClear(true);
                return;
              }
              setConfirmClear(false);
              onClearWalls();
            }}
            disabled={totalWalls === 0}
            className={`flex-1 h-7 px-2 rounded-lg text-[10.5px] font-semibold disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center gap-1 transition-colors cursor-pointer ${
              confirmClear
                ? 'bg-rose-600/80 text-white'
                : 'bg-slate-900/65 hover:bg-rose-950/60 text-slate-300 hover:text-rose-200'
            }`}
          >
            <Trash2 className="w-3 h-3 shrink-0" />
            <span>
              {confirmClear
                ? t('vtt.wallClearConfirm', 'Точно?')
                : t('vtt.clear', 'Очистить')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

import { useRef } from 'react';
import {
  Sun,
  Moon,
  Cloud,
  Wind,
  CloudRain,
  Snowflake,
  CloudFog,
  Volume2,
  VolumeX,
  X,
  Paintbrush,
  Eraser,
  Undo2,
  Trash2,
  Navigation
} from 'lucide-react';
import {
  DUST_COLOR_PRESETS,
  LEAF_COLOR_PRESETS,
  WEATHER_PRESETS,
  hasAnyWeatherEnabled,
  resolveEffectiveCloudFlow
} from '../constants/weather.js';

function DirectionDial({ value = 115, onChange, disabled = false, label = 'Направление' }) {
  const dialRef = useRef(null);

  const updateAngleFromPointer = (clientX, clientY) => {
    if (disabled || !dialRef.current) return;
    const rect = dialRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    // 0° = вверх (север), 90° = вправо (восток), 180° = вниз (юг), 270° = влево (запад)
    let deg = Math.round((Math.atan2(dx, -dy) * 180) / Math.PI);
    deg = ((deg % 360) + 360) % 360;
    onChange(deg);
  };

  const handlePointerDown = (e) => {
    if (disabled) return;
    e.preventDefault();
    const move = (ev) => {
      const cx = ev.touches ? ev.touches[0].clientX : ev.clientX;
      const cy = ev.touches ? ev.touches[0].clientY : ev.clientY;
      updateAngleFromPointer(cx, cy);
    };
    const up = () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
      window.removeEventListener('touchmove', move);
      window.removeEventListener('touchend', up);
    };
    move(e);
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
    window.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('touchend', up);
  };

  const cardinalLabel = (() => {
    const dirs = ['С', 'СВ', 'В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ'];
    return dirs[Math.round(value / 45) % 8];
  })();

  return (
    <div className="ud-weather-card ud-weather-dial bg-slate-900/75 border border-slate-800/90 rounded-xl p-2.5 flex items-center justify-between gap-3">
      <div className="space-y-1 min-w-0">
        <div className="ud-weather-label text-[11px] text-slate-300 font-medium">{label}</div>
        <div className="flex items-center gap-1.5">
          <span className="ud-weather-value font-mono text-xs font-bold text-amber-300">{Math.round(value)}°</span>
          <span className="ud-weather-cardinal px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-[10px] font-bold text-slate-300">
            {cardinalLabel}
          </span>
        </div>
        {disabled && (
          <div className="text-[10px] text-amber-300/90 leading-tight">
            Синхронизировано с направлением ветра
          </div>
        )}
      </div>

      <div
        ref={dialRef}
        onMouseDown={handlePointerDown}
        onTouchStart={handlePointerDown}
        title={disabled ? 'Управляется ветром' : 'Потяните для выбора направления'}
        className={`ud-weather-dial-face relative w-14 h-14 rounded-full border shrink-0 flex items-center justify-center select-none ${
          disabled
            ? 'bg-slate-950/60 border-slate-800 opacity-60 cursor-not-allowed'
            : 'bg-slate-950 border-amber-500/40 hover:border-amber-400 cursor-crosshair shadow-inner'
        }`}
      >
        <span className="ud-weather-dial-cardinal absolute top-0.5 text-[8px] font-bold text-slate-500">С</span>
        <span className="ud-weather-dial-cardinal absolute right-1 text-[8px] font-bold text-slate-500">В</span>
        <span className="ud-weather-dial-cardinal absolute bottom-0.5 text-[8px] font-bold text-slate-500">Ю</span>
        <span className="ud-weather-dial-cardinal absolute left-1 text-[8px] font-bold text-slate-500">З</span>
        <div
          style={{ transform: `rotate(${value}deg)` }}
          className="w-7 h-7 flex items-center justify-center transition-transform duration-75"
        >
          <Navigation className="ud-weather-dial-needle w-4 h-4 text-amber-400 fill-amber-400/30" />
        </div>
      </div>
    </div>
  );
}

function WeatherSlider({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  displayValue,
  onChange,
  disabled = false,
  hint = ''
}) {
  return (
    <div className={`space-y-1 ${disabled ? 'opacity-65' : ''}`}>
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="ud-weather-label text-slate-300 truncate">{label}</span>
        <span className="ud-weather-value font-mono font-bold shrink-0 text-amber-400">{displayValue}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => {
          if (!disabled) onChange(Number(e.target.value));
        }}
        className={`ud-weather-range w-full h-1.5 bg-slate-800 rounded-lg appearance-none accent-amber-500 ${
          disabled ? 'cursor-not-allowed' : 'cursor-pointer'
        }`}
      />
      {hint && <div className="text-[10px] text-amber-300/90 leading-tight">{hint}</div>}
    </div>
  );
}

function isPresetMatched(layerCfg, values) {
  if (!layerCfg || !values) return false;
  return Object.entries(values).every(([k, v]) => {
    const cur = layerCfg[k];
    if (typeof v === 'number') {
      return typeof cur === 'number' && Math.abs(cur - v) <= 0.025;
    }
    return cur === v;
  });
}

function QuickPresetsBar({ presets, layerCfg, onApply }) {
  if (!Array.isArray(presets) || presets.length === 0) return null;
  return (
    <div className="ud-weather-card bg-slate-900/75 border border-slate-800/90 rounded-xl p-2 space-y-1.5">
      <div className="ud-weather-section-label text-[10px] font-bold uppercase tracking-wider text-amber-400/90">
        Быстрые пресеты
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {presets.map((preset) => {
          const active = Boolean(layerCfg?.enabled) && isPresetMatched(layerCfg, preset.values);
          return (
            <button
              key={preset.id}
              type="button"
              data-active={active ? 'true' : 'false'}
              onClick={() => onApply(preset.values)}
              className={`ud-weather-preset px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors truncate ${
                active
                  ? 'bg-amber-500/20 border-amber-400/70 text-amber-200 shadow-sm'
                  : 'bg-slate-950/90 border-slate-800 text-slate-300 hover:border-amber-500/40 hover:text-amber-200'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const WEATHER_STRIP_ITEMS = [
  { id: 'clear', title: 'Ясно — отключить всю погоду', icon: Sun, hasPanel: false },
  { id: 'night', title: 'Ночь', icon: Moon, hasPanel: true },
  { id: 'clouds', title: 'Тени облаков', icon: Cloud, hasPanel: true },
  { id: 'wind', title: 'Ветер', icon: Wind, hasPanel: true },
  { id: 'rain', title: 'Дождь', icon: CloudRain, hasPanel: true },
  { id: 'snow', title: 'Снег', icon: Snowflake, hasPanel: true },
  { id: 'fog', title: 'Туман', icon: CloudFog, hasPanel: true }
];

const PANEL_TITLES = {
  night: 'Ночь',
  clouds: 'Тени облаков',
  wind: 'Ветер',
  rain: 'Дождь',
  snow: 'Снег',
  fog: 'Туман'
};

export default function VttWeatherControls({
  weatherConfig,
  onUpdateWeather,
  onClearAllWeather,
  activeWeatherTab,
  setActiveWeatherTab,
  onCloseDock,
  weatherSoundEnabled,
  onToggleWeatherSound,
  weatherSoundVolume = 0.75,
  onChangeWeatherSoundVolume,
  puddleBrushActive,
  setPuddleBrushActive,
  puddleBrushErase,
  setPuddleBrushErase,
  puddleBrushRadius,
  setPuddleBrushRadius
}) {
  const anyActive = hasAnyWeatherEnabled(weatherConfig);
  const puddleZones = weatherConfig.rain?.puddleZones || [];

  const updateLayer = (layerKey, patch) => {
    onUpdateWeather((prev) => ({
      ...prev,
      [layerKey]: {
        ...prev[layerKey],
        ...patch
      }
    }));
  };

  const applyPreset = (layerKey, values) => {
    updateLayer(layerKey, { ...values, enabled: true });
  };

  const handleSelectWeatherIcon = (itemId) => {
    if (itemId === 'clear') {
      setPuddleBrushActive(false);
      setActiveWeatherTab(null);
      onClearAllWeather();
      return;
    }
    if (itemId !== 'rain' && puddleBrushActive) {
      setPuddleBrushActive(false);
    }
    setActiveWeatherTab((prev) => (prev === itemId ? null : itemId));
  };

  const activeLayerEnabled = activeWeatherTab
    ? Boolean(weatherConfig?.[activeWeatherTab]?.enabled)
    : false;

  return (
    <div
      data-vtt-ui="true"
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      className="absolute left-16 top-1/2 -translate-y-1/2 z-30 flex items-center gap-2"
    >
      {/* Вертикальная панель только с иконками (без названий) */}
      <div className="ud-weather-strip flex flex-col gap-1 bg-slate-950/92 backdrop-blur-2xl border border-amber-400/30 p-1.5 rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.85),0_0_24px_rgba(245,158,11,0.08)]">
        {WEATHER_STRIP_ITEMS.map((item) => {
          const IconComp = item.icon;
          const isLayerEnabled =
            item.id === 'clear' ? !anyActive : Boolean(weatherConfig?.[item.id]?.enabled);
          const isPanelOpen = item.hasPanel && activeWeatherTab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              data-active={isPanelOpen ? 'true' : 'false'}
              data-enabled={isLayerEnabled ? 'true' : 'false'}
              data-weather-id={item.id}
              onClick={() => handleSelectWeatherIcon(item.id)}
              title={item.title}
              aria-label={item.title}
              className={`ud-weather-icon-btn relative w-9 h-9 rounded-xl flex items-center justify-center transition-colors border ${
                isPanelOpen
                  ? 'bg-amber-500/20 border-amber-400/70 text-amber-300 shadow-sm'
                  : isLayerEnabled
                  ? item.id === 'clear'
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                    : 'bg-emerald-950/55 border-emerald-500/45 text-emerald-300'
                  : 'border-transparent text-slate-400 hover:bg-slate-800/80 hover:text-amber-300'
              }`}
            >
              <IconComp className="w-4 h-4" />
              {item.id !== 'clear' && isLayerEnabled && (
                <span className="ud-weather-icon-dot absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Личная панель настроек выбранной погоды (кроме Ясно) */}
      {activeWeatherTab && PANEL_TITLES[activeWeatherTab] && (() => {
        const ActiveWeatherIcon =
          WEATHER_STRIP_ITEMS.find((i) => i.id === activeWeatherTab)?.icon || Cloud;
        return (
        <div
          data-weather={activeWeatherTab}
          className="ud-ornate ud-weather-panel w-[calc(100vw-136px)] sm:w-[376px] max-w-[388px] max-h-[76vh] flex flex-col bg-slate-950/92 backdrop-blur-2xl border border-amber-400/30 rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.85),0_0_30px_rgba(245,158,11,0.08)] overflow-hidden text-slate-100"
        >
          {/* Заголовок панели + кнопка Вкл/Выкл по центру без фона + закрытие */}
          <div className="ud-weather-header grid grid-cols-[minmax(0,1.45fr)_auto_minmax(0,0.55fr)] items-center gap-2 px-3.5 py-2.5 border-b border-slate-800/90 shrink-0">
            <span className="ud-weather-title flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400 min-w-0">
              <span className="ud-weather-title-medal shrink-0 flex items-center justify-center">
                <ActiveWeatherIcon className="w-3.5 h-3.5" />
              </span>
              <span className="whitespace-nowrap">{PANEL_TITLES[activeWeatherTab]}</span>
            </span>

            <button
              type="button"
              data-enabled={activeLayerEnabled ? 'true' : 'false'}
              onClick={() =>
                updateLayer(activeWeatherTab, { enabled: !activeLayerEnabled })
              }
              title={activeLayerEnabled ? 'Выключить эффект' : 'Включить эффект'}
              className={`ud-weather-power justify-self-center px-1.5 py-0.5 bg-transparent border-0 text-[11px] font-extrabold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeLayerEnabled
                  ? 'text-emerald-400 hover:text-emerald-300'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              <span
                className={`ud-weather-power-dot w-1.5 h-1.5 rounded-full transition-colors ${
                  activeLayerEnabled
                    ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]'
                    : 'bg-slate-600'
                }`}
              />
              <span>{activeLayerEnabled ? 'Вкл' : 'Выкл'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPuddleBrushActive(false);
                setActiveWeatherTab(null);
              }}
              onDoubleClick={onCloseDock}
              title="Закрыть панель настроек"
              className="ud-weather-close justify-self-end p-1 rounded-lg text-slate-400 hover:text-amber-300 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="ud-weather-body relative p-3 space-y-2.5 overflow-y-auto">
            {/* Быстрые пресеты для выбранной погоды */}
            <QuickPresetsBar
              presets={WEATHER_PRESETS[activeWeatherTab]}
              layerCfg={weatherConfig[activeWeatherTab]}
              onApply={(values) => applyPreset(activeWeatherTab, values)}
            />

            {/* 1. Ночь */}
            {activeWeatherTab === 'night' && (
              <>
                <div className="ud-weather-card bg-slate-900/75 border border-slate-800/90 rounded-xl p-2.5 space-y-2">
                  <WeatherSlider
                    label="Интенсивность"
                    value={Math.round(weatherConfig.night.intensity * 100)}
                    min={0}
                    max={100}
                    displayValue={
                      weatherConfig.night.intensity < 0.34
                        ? 'Ранний вечер'
                        : weatherConfig.night.intensity < 0.72
                        ? 'Сумерки'
                        : 'Поздняя ночь'
                    }
                    onChange={(v) => updateLayer('night', { intensity: v / 100 })}
                  />
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span>Ранний вечер</span>
                    <span>Поздняя ночь</span>
                  </div>
                </div>
              </>
            )}

            {/* 2. Тени облаков */}
            {activeWeatherTab === 'clouds' &&
              (() => {
                const cloudFlow = resolveEffectiveCloudFlow(weatherConfig);
                return (
                  <>
                    <div className="ud-weather-card bg-slate-900/75 border border-slate-800/90 rounded-xl p-2.5 space-y-2.5">
                      <WeatherSlider
                        label="Скорость потока"
                        value={Math.round(cloudFlow.speedCellsPerMin)}
                        min={0}
                        max={60}
                        step={1}
                        disabled={cloudFlow.syncedToWind}
                        hint={cloudFlow.syncedToWind ? 'Задаётся силой ветра' : ''}
                        displayValue={`${Math.round(cloudFlow.speedCellsPerMin)} кл/мин`}
                        onChange={(v) => updateLayer('clouds', { speedCellsPerMin: v })}
                      />
                    </div>

                    <DirectionDial
                      label="Направление облаков"
                      disabled={cloudFlow.syncedToWind}
                      value={cloudFlow.directionDeg}
                      onChange={(deg) => updateLayer('clouds', { directionDeg: deg })}
                    />

                    <div className="ud-weather-card bg-slate-900/75 border border-slate-800/90 rounded-xl p-2.5 space-y-2.5">
                      <WeatherSlider
                        label="Плотность"
                        value={Math.round(weatherConfig.clouds.density * 100)}
                        displayValue={`${Math.round(weatherConfig.clouds.density * 100)}%`}
                        onChange={(v) => updateLayer('clouds', { density: v / 100 })}
                      />
                      <WeatherSlider
                        label="Размер"
                        value={Math.round(weatherConfig.clouds.size * 100)}
                        min={35}
                        max={250}
                        step={5}
                        displayValue={`${weatherConfig.clouds.size.toFixed(2)}×`}
                        onChange={(v) => updateLayer('clouds', { size: v / 100 })}
                      />
                      <WeatherSlider
                        label="Мягкость края"
                        value={Math.round(weatherConfig.clouds.softness * 100)}
                        displayValue={`${Math.round(weatherConfig.clouds.softness * 100)}%`}
                        onChange={(v) => updateLayer('clouds', { softness: v / 100 })}
                      />
                    </div>
                  </>
                );
              })()}

            {/* 3. Ветер */}
            {activeWeatherTab === 'wind' && (
              <>
                <DirectionDial
                  label="Направление ветра"
                  value={weatherConfig.wind.directionDeg}
                  onChange={(deg) => updateLayer('wind', { directionDeg: deg })}
                />

                <div className="ud-weather-card bg-slate-900/75 border border-slate-800/90 rounded-xl p-2.5 space-y-2.5">
                  <WeatherSlider
                    label="Сила ветра"
                    value={Math.round(weatherConfig.wind.strength * 100)}
                    displayValue={`${Math.round(weatherConfig.wind.strength * 100)}%`}
                    onChange={(v) => updateLayer('wind', { strength: v / 100 })}
                  />
                  <WeatherSlider
                    label="Порывы"
                    value={Math.round(weatherConfig.wind.gusts * 100)}
                    displayValue={`${Math.round(weatherConfig.wind.gusts * 100)}%`}
                    onChange={(v) => updateLayer('wind', { gusts: v / 100 })}
                  />
                </div>

                <div className="ud-weather-card bg-slate-900/75 border border-slate-800/90 rounded-xl p-2.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="ud-weather-section-label text-[10px] font-bold uppercase tracking-wider text-amber-400/90">
                      Струи ветра
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateLayer('wind', {
                          streaksEnabled: weatherConfig.wind.streaksEnabled === false
                        })
                      }
                      className={`bg-transparent border-0 text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors ${
                        weatherConfig.wind.streaksEnabled !== false
                          ? 'text-emerald-400 hover:text-emerald-300'
                          : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          weatherConfig.wind.streaksEnabled !== false
                            ? 'bg-emerald-400'
                            : 'bg-slate-600'
                        }`}
                      />
                      <span>{weatherConfig.wind.streaksEnabled !== false ? 'Вкл' : 'Выкл'}</span>
                    </button>
                  </div>
                  <WeatherSlider
                    label="Количество"
                    value={Math.round(weatherConfig.wind.streaksCount * 100)}
                    displayValue={`${Math.round(weatherConfig.wind.streaksCount * 100)}%`}
                    onChange={(v) => updateLayer('wind', { streaksCount: v / 100 })}
                  />
                  <WeatherSlider
                    label="Длина"
                    value={Math.round(weatherConfig.wind.streaksLength * 100)}
                    displayValue={`${Math.round(weatherConfig.wind.streaksLength * 100)}%`}
                    onChange={(v) => updateLayer('wind', { streaksLength: v / 100 })}
                  />
                  <WeatherSlider
                    label="Прозрачность"
                    value={Math.round(weatherConfig.wind.streaksOpacity * 100)}
                    displayValue={`${Math.round(weatherConfig.wind.streaksOpacity * 100)}%`}
                    onChange={(v) => updateLayer('wind', { streaksOpacity: v / 100 })}
                  />
                </div>

                <div className="ud-weather-card bg-slate-900/75 border border-slate-800/90 rounded-xl p-2.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="ud-weather-section-label text-[10px] font-bold uppercase tracking-wider text-amber-400/90">
                      Пыль
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateLayer('wind', {
                          dustEnabled: weatherConfig.wind.dustEnabled === false
                        })
                      }
                      className={`bg-transparent border-0 text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors ${
                        weatherConfig.wind.dustEnabled !== false
                          ? 'text-emerald-400 hover:text-emerald-300'
                          : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          weatherConfig.wind.dustEnabled !== false
                            ? 'bg-emerald-400'
                            : 'bg-slate-600'
                        }`}
                      />
                      <span>{weatherConfig.wind.dustEnabled !== false ? 'Вкл' : 'Выкл'}</span>
                    </button>
                  </div>
                  <WeatherSlider
                    label="Количество"
                    value={Math.round(weatherConfig.wind.dustCount * 100)}
                    displayValue={`${Math.round(weatherConfig.wind.dustCount * 100)}%`}
                    onChange={(v) => updateLayer('wind', { dustCount: v / 100 })}
                  />
                  <WeatherSlider
                    label="Размер"
                    value={Math.round(weatherConfig.wind.dustSize * 100)}
                    displayValue={`${Math.round(weatherConfig.wind.dustSize * 100)}%`}
                    onChange={(v) => updateLayer('wind', { dustSize: v / 100 })}
                  />
                  <div className="space-y-1">
                    <div className="text-[11px] text-slate-300">Цвет пыли</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {DUST_COLOR_PRESETS.map((preset) => {
                        const active = (weatherConfig.wind.dustColorPreset || 'normal') === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            data-active={active ? 'true' : 'false'}
                            onClick={() => updateLayer('wind', { dustColorPreset: preset.id })}
                            className={`ud-weather-preset px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                              active
                                ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                                : 'bg-slate-950/90 border-slate-800 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="ud-weather-card bg-slate-900/75 border border-slate-800/90 rounded-xl p-2.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="ud-weather-section-label text-[10px] font-bold uppercase tracking-wider text-amber-400/90">
                      Листья
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateLayer('wind', {
                          leavesEnabled: weatherConfig.wind.leavesEnabled === false
                        })
                      }
                      className={`bg-transparent border-0 text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors ${
                        weatherConfig.wind.leavesEnabled !== false
                          ? 'text-emerald-400 hover:text-emerald-300'
                          : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          weatherConfig.wind.leavesEnabled !== false
                            ? 'bg-emerald-400'
                            : 'bg-slate-600'
                        }`}
                      />
                      <span>{weatherConfig.wind.leavesEnabled !== false ? 'Вкл' : 'Выкл'}</span>
                    </button>
                  </div>
                  <WeatherSlider
                    label="Количество"
                    value={Math.round(weatherConfig.wind.leavesCount * 100)}
                    displayValue={`${Math.round(weatherConfig.wind.leavesCount * 100)}%`}
                    onChange={(v) => updateLayer('wind', { leavesCount: v / 100 })}
                  />
                  <WeatherSlider
                    label="Размер"
                    value={Math.round(weatherConfig.wind.leavesSize * 100)}
                    displayValue={`${Math.round(weatherConfig.wind.leavesSize * 100)}%`}
                    onChange={(v) => updateLayer('wind', { leavesSize: v / 100 })}
                  />
                  <div className="space-y-1">
                    <div className="text-[11px] text-slate-300">Пресет цветов</div>
                    <div className="grid grid-cols-3 gap-1">
                      {LEAF_COLOR_PRESETS.map((preset) => {
                        const active = weatherConfig.wind.leavesPreset === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            data-active={active ? 'true' : 'false'}
                            onClick={() => updateLayer('wind', { leavesPreset: preset.id })}
                            className={`ud-weather-preset px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                              active
                                ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                                : 'bg-slate-950/90 border-slate-800 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* 4. Дождь */}
            {activeWeatherTab === 'rain' && (
              <>
                <div className="ud-weather-card bg-slate-900/75 border border-slate-800/90 rounded-xl p-2.5 space-y-2.5">
                  <div className="ud-weather-section-label text-[10px] font-bold uppercase tracking-wider text-amber-400/90">
                    Капли
                  </div>
                  <div className="space-y-1">
                    <WeatherSlider
                      label="Сила дождя"
                      value={Math.round(weatherConfig.rain.strength * 100)}
                      displayValue={`${Math.round(weatherConfig.rain.strength * 100)}%`}
                      onChange={(v) => updateLayer('rain', { strength: v / 100 })}
                    />
                    <div className="flex items-center justify-between text-[10px] text-slate-500">
                      <span>Летний дождик</span>
                      <span className="text-amber-300/85">
                        {weatherConfig.rain.strength <= 0.25
                          ? 'Летний дождик'
                          : weatherConfig.rain.strength <= 0.6
                          ? 'Умеренный дождь'
                          : weatherConfig.rain.strength <= 0.85
                          ? 'Сильный ливень'
                          : 'Штормовой дождь'}
                      </span>
                      <span>Штормовой</span>
                    </div>
                  </div>
                  <WeatherSlider
                    label="Размер капель"
                    value={Math.round(weatherConfig.rain.dropSize * 100)}
                    displayValue={`${Math.round(weatherConfig.rain.dropSize * 100)}%`}
                    onChange={(v) => updateLayer('rain', { dropSize: v / 100 })}
                  />
                  <WeatherSlider
                    label="Брызги"
                    value={Math.round(weatherConfig.rain.splashes * 100)}
                    displayValue={`${Math.round(weatherConfig.rain.splashes * 100)}%`}
                    onChange={(v) => updateLayer('rain', { splashes: v / 100 })}
                  />
                </div>

                <div className="ud-weather-card bg-slate-900/75 border border-slate-800/90 rounded-xl p-2.5 space-y-2.5">
                  <div className="ud-weather-section-label text-[10px] font-bold uppercase tracking-wider text-amber-400/90">
                    Земля и воздух от дождя
                  </div>
                  <WeatherSlider
                    label="Мокрая земля"
                    value={Math.round(weatherConfig.rain.wetGround * 100)}
                    displayValue={`${Math.round(weatherConfig.rain.wetGround * 100)}%`}
                    onChange={(v) => updateLayer('rain', { wetGround: v / 100 })}
                  />
                  <WeatherSlider
                    label="Лужи"
                    value={Math.round(weatherConfig.rain.puddles * 100)}
                    displayValue={`${Math.round(weatherConfig.rain.puddles * 100)}%`}
                    onChange={(v) => updateLayer('rain', { puddles: v / 100 })}
                  />
                  <WeatherSlider
                    label="Пелена ливня"
                    value={Math.round(weatherConfig.rain.haze * 100)}
                    displayValue={`${Math.round(weatherConfig.rain.haze * 100)}%`}
                    onChange={(v) => updateLayer('rain', { haze: v / 100 })}
                  />
                  <WeatherSlider
                    label="Молнии"
                    value={Math.round(weatherConfig.rain.lightning * 100)}
                    displayValue={`${Math.round(weatherConfig.rain.lightning * 100)}%`}
                    onChange={(v) => updateLayer('rain', { lightning: v / 100 })}
                  />
                </div>

                {/* Выделение зоны луж на карте */}
                <div className="ud-weather-card bg-slate-900/75 border border-slate-800/90 rounded-xl p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="ud-weather-section-label text-[10px] font-bold uppercase tracking-wider text-amber-400/90">
                      Зона луж на карте
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      Зон: {puddleZones.length}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (puddleBrushActive && !puddleBrushErase) {
                          setPuddleBrushActive(false);
                        } else {
                          setPuddleBrushErase(false);
                          setPuddleBrushActive(true);
                        }
                      }}
                      data-active={puddleBrushActive && !puddleBrushErase ? 'true' : 'false'}
                      className={`ud-weather-preset flex-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors ${
                        puddleBrushActive && !puddleBrushErase
                          ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                          : 'bg-slate-950/90 border-slate-800 text-slate-300 hover:border-amber-500/40'
                      }`}
                    >
                      <Paintbrush className="w-3.5 h-3.5" />
                      <span>{puddleBrushActive && !puddleBrushErase ? 'Рисование' : 'Выделить зону'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (puddleBrushActive && puddleBrushErase) {
                          setPuddleBrushActive(false);
                        } else {
                          setPuddleBrushErase(true);
                          setPuddleBrushActive(true);
                        }
                      }}
                      title="Ластик зон луж"
                      className={`p-1.5 rounded-xl border transition-colors ${
                        puddleBrushActive && puddleBrushErase
                          ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                          : 'bg-slate-950/90 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Eraser className="w-3.5 h-3.5" />
                    </button>

                    {puddleZones.length > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            updateLayer('rain', {
                              puddleZones: puddleZones.slice(0, -1)
                            })
                          }
                          title="Убрать последнюю область"
                          className="p-1.5 rounded-xl border bg-slate-950/90 border-slate-800 text-slate-400 hover:text-amber-300 transition-colors"
                        >
                          <Undo2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateLayer('rain', { puddleZones: [] })}
                          title="Очистить все зоны луж"
                          className="p-1.5 rounded-xl border bg-rose-950/40 border-rose-500/30 text-rose-300 hover:bg-rose-900/50 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>

                  {puddleBrushActive && (
                    <WeatherSlider
                      label="Размер кисти"
                      value={puddleBrushRadius}
                      min={20}
                      max={160}
                      step={5}
                      displayValue={`${puddleBrushRadius} px`}
                      onChange={setPuddleBrushRadius}
                    />
                  )}
                </div>
              </>
            )}

            {/* 5. Снег */}
            {activeWeatherTab === 'snow' && (
              <div className="ud-weather-card bg-slate-900/75 border border-slate-800/90 rounded-xl p-2.5 space-y-2.5">
                <div className="space-y-1">
                  <WeatherSlider
                    label="Сила снегопада"
                    value={Math.round((weatherConfig.snow.strength ?? 0.5) * 100)}
                    displayValue={`${Math.round((weatherConfig.snow.strength ?? 0.5) * 100)}%`}
                    onChange={(v) => updateLayer('snow', { strength: v / 100 })}
                  />
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span>Еле идёт</span>
                    <span className="text-amber-300/85">
                      {(weatherConfig.snow.strength ?? 0.5) <= 0.25
                        ? 'Еле идёт'
                        : (weatherConfig.snow.strength ?? 0.5) <= 0.6
                        ? 'Лёгкий снег'
                        : (weatherConfig.snow.strength ?? 0.5) <= 0.85
                        ? 'Снежная метель'
                        : 'Снегопад'}
                    </span>
                    <span>Снегопад</span>
                  </div>
                </div>
                <WeatherSlider
                  label="Количество снежинок"
                  value={Math.round(weatherConfig.snow.count * 100)}
                  displayValue={`${Math.round(weatherConfig.snow.count * 100)}%`}
                  onChange={(v) => updateLayer('snow', { count: v / 100 })}
                />
                <WeatherSlider
                  label="Размер"
                  value={Math.round(weatherConfig.snow.size * 100)}
                  displayValue={`${Math.round(weatherConfig.snow.size * 100)}%`}
                  onChange={(v) => updateLayer('snow', { size: v / 100 })}
                />
              </div>
            )}

            {/* 6. Туман */}
            {activeWeatherTab === 'fog' && (
              <div className="ud-weather-card bg-slate-900/75 border border-slate-800/90 rounded-xl p-2.5 space-y-2">
                <WeatherSlider
                  label="Плотность"
                  value={Math.round(weatherConfig.fog.density * 100)}
                  displayValue={`${Math.round(weatherConfig.fog.density * 100)}%`}
                  onChange={(v) => updateLayer('fog', { density: v / 100 })}
                />
              </div>
            )}

            {/* Общий звук и регулятор громкости погоды */}
            <div className="ud-weather-card ud-weather-sound-box bg-slate-900/75 border border-slate-800/90 rounded-xl p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  data-enabled={weatherSoundEnabled ? 'true' : 'false'}
                  onClick={onToggleWeatherSound}
                  className={`ud-weather-sound-toggle flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                    weatherSoundEnabled
                      ? 'text-amber-300 hover:text-amber-200'
                      : 'text-slate-400 hover:text-amber-200'
                  }`}
                >
                  {weatherSoundEnabled ? (
                    <Volume2 className="w-3.5 h-3.5" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )}
                  <span>Звук погоды</span>
                </button>
                <span className="ud-weather-value font-mono text-[11px] font-bold text-amber-300">
                  {Math.round(weatherSoundVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={Math.round(weatherSoundVolume * 100)}
                onChange={(e) => onChangeWeatherSoundVolume?.(Number(e.target.value) / 100)}
                aria-label="Громкость звука погоды"
                className="ud-weather-range w-full h-1.5 bg-slate-800 rounded-lg appearance-none accent-amber-500 cursor-pointer"
              />
            </div>
          </div>
        </div>
        );
      })()}
    </div>
  );
}

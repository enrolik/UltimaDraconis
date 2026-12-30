import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Anchor,
  ArrowRight,
  Castle,
  Check,
  Compass,
  Crown,
  Edit3,
  Eye,
  EyeOff,
  Flag,
  Flame,
  Gem,
  Home,
  Image as ImageIcon,
  Landmark,
  Link2,
  MapPin,
  Mountain,
  RotateCcw,
  Scroll,
  Shield,
  Ship,
  Skull,
  Sparkles,
  Sword,
  Tent,
  TowerControl,
  Trash2,
  Trees,
  Upload,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { createUniqueId } from '../utils/dndHelpers.js';
import { uploadMediaImage } from '../utils/mediaStorage.js';
import { getLoreImageFitClass, getLoreImageStyle } from '../constants/atlasIcons.js';
import { useI18n } from '../i18n/useI18n.js';

const MAP_PIN_ICONS = [
  { id: 'pin', label: 'Метка', Icon: MapPin },
  { id: 'castle', label: 'Замок', Icon: Castle },
  { id: 'city', label: 'Город / Таверна', Icon: Home },
  { id: 'tower', label: 'Башня', Icon: TowerControl },
  { id: 'ruins', label: 'Руины / Храм', Icon: Landmark },
  { id: 'camp', label: 'Лагерь', Icon: Tent },
  { id: 'forest', label: 'Лес', Icon: Trees },
  { id: 'mountain', label: 'Горы / Пещера', Icon: Mountain },
  { id: 'port', label: 'Порт', Icon: Anchor },
  { id: 'ship', label: 'Корабль / Море', Icon: Ship },
  { id: 'danger', label: 'Опасность', Icon: Skull },
  { id: 'battle', label: 'Битва', Icon: Sword },
  { id: 'shield', label: 'Гарнизон', Icon: Shield },
  { id: 'crown', label: 'Столица', Icon: Crown },
  { id: 'flame', label: 'Очаг / Вулкан', Icon: Flame },
  { id: 'gem', label: 'Сокровище', Icon: Gem },
  { id: 'quest', label: 'Задание', Icon: Scroll },
  { id: 'magic', label: 'Магия / Портал', Icon: Sparkles },
  { id: 'eye', label: 'Тайник / Обзор', Icon: Eye },
  { id: 'flag', label: 'Ориентир', Icon: Flag }
];

const MAP_PIN_COLORS = [
  { id: 'amber', label: 'Золотой', hex: '#fbbf24' },
  { id: 'emerald', label: 'Изумрудный', hex: '#34d399' },
  { id: 'sky', label: 'Небесный', hex: '#38bdf8' },
  { id: 'rose', label: 'Алый', hex: '#fb7185' },
  { id: 'purple', label: 'Аметистовый', hex: '#c084fc' },
  { id: 'orange', label: 'Огненный', hex: '#fb923c' },
  { id: 'slate', label: 'Светлый', hex: '#f1f5f9' }
];

function getPinIconComponent(iconId) {
  return (MAP_PIN_ICONS.find((item) => item.id === iconId) || MAP_PIN_ICONS[0]).Icon;
}

export default function LoreWorldMap({
  worldMapImage = '',
  worldMapPins = [],
  loreEntries = [],
  canEdit = false,
  isDM = false,
  actorUid = '',
  onUpdateWorldMap,
  onOpenEntryInTiles,
  showToast
}) {
  const { t } = useI18n();
  const viewportRef = useRef(null);
  const mapSurfaceRef = useRef(null);
  const fileInputRef = useRef(null);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isEditingMap, setIsEditingMap] = useState(false);
  const [placingPinMode, setPlacingPinMode] = useState(false);
  const [selectedPinId, setSelectedPinId] = useState('');
  const [editingPinForm, setEditingPinForm] = useState(null);
  const [savingMap, setSavingMap] = useState(false);
  const [dragPinState, setDragPinState] = useState(null);

  const panDragRef = useRef(null);
  const pinDragRef = useRef(null);
  const ignoreNextSurfaceClickRef = useRef(false);

  const entryMap = useMemo(
    () => new Map(loreEntries.map((item) => [item.id, item])),
    [loreEntries]
  );

  const pinsList = useMemo(
    () => (Array.isArray(worldMapPins) ? worldMapPins : []),
    [worldMapPins]
  );

  const selectedPin = useMemo(
    () => pinsList.find((p) => p.id === selectedPinId) || null,
    [pinsList, selectedPinId]
  );

  const canEditMap = Boolean(isDM && canEdit);
  const effectiveEditingMap = canEditMap && isEditingMap;
  const effectivePlacingPinMode = effectiveEditingMap && placingPinMode;
  const effectiveEditingPinForm = effectiveEditingMap ? editingPinForm : null;

  const activeLinkedEntry = selectedPin?.entryId
    ? entryMap.get(selectedPin.entryId) || null
    : null;

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onNativeWheel = (e) => {
      if (e.target instanceof Element && e.target.closest('[data-map-overlay="true"]')) {
        return;
      }
      e.preventDefault();
      const step = e.deltaY < 0 ? 0.14 : -0.14;
      setZoom((prev) => Math.max(0.5, Math.min(3.5, Number((prev + step).toFixed(2)))));
    };
    el.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => el.removeEventListener('wheel', onNativeWheel);
  }, [worldMapImage]);

  useEffect(() => {
    const handleMove = (e) => {
      if (pinDragRef.current && mapSurfaceRef.current) {
        const drag = pinDragRef.current;
        const dx = e.clientX - drag.startX;
        const dy = e.clientY - drag.startY;
        if (!drag.moved && Math.hypot(dx, dy) > 5) {
          drag.moved = true;
        }
        if (drag.moved) {
          const rect = mapSurfaceRef.current.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            const nextX = Math.max(
              1,
              Math.min(99, Number((((e.clientX - rect.left) / rect.width) * 100).toFixed(2)))
            );
            const nextY = Math.max(
              1,
              Math.min(99, Number((((e.clientY - rect.top) / rect.height) * 100).toFixed(2)))
            );
            drag.latestX = nextX;
            drag.latestY = nextY;
            setDragPinState({ id: drag.pinId, x: nextX, y: nextY });
          }
        }
        return;
      }

      if (panDragRef.current) {
        const pDrag = panDragRef.current;
        const dx = e.clientX - pDrag.startX;
        const dy = e.clientY - pDrag.startY;
        if (!pDrag.moved && Math.hypot(dx, dy) > 4) {
          pDrag.moved = true;
          ignoreNextSurfaceClickRef.current = true;
        }
        setPan({
          x: pDrag.origPanX + dx,
          y: pDrag.origPanY + dy
        });
      }
    };

    const handleUp = async () => {
      if (pinDragRef.current) {
        const finished = pinDragRef.current;
        pinDragRef.current = null;
        setDragPinState(null);
        if (finished.moved && typeof finished.latestX === 'number' && onUpdateWorldMap) {
          ignoreNextSurfaceClickRef.current = true;
          const nextPins = pinsList.map((p) =>
            p.id === finished.pinId ? { ...p, x: finished.latestX, y: finished.latestY } : p
          );
          await onUpdateWorldMap({ worldMapPins: nextPins });
        }
      }
      if (panDragRef.current) {
        panDragRef.current = null;
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [pinsList, onUpdateWorldMap]);

  const handleToggleEditMode = () => {
    setIsEditingMap((prev) => {
      const next = !prev;
      if (!next) {
        setPlacingPinMode(false);
        setEditingPinForm(null);
      }
      return next;
    });
  };

  const handleMapUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onUpdateWorldMap) return;
    setSavingMap(true);
    try {
      const { url, storedIn } = await uploadMediaImage(file, {
        folder: 'world',
        maxDim: 1600,
        quality: 0.84,
        maxMb: 10
      });
      await onUpdateWorldMap({ worldMapImage: url });
      setZoom(1);
      setPan({ x: 0, y: 0 });
      showToast?.(
        storedIn === 'storage'
          ? 'Карта мира загружена в облачное хранилище!'
          : 'Карта мира сжата и загружена!'
      );
    } catch (err) {
      showToast?.(err?.message || 'Не удалось загрузить изображение карты.');
    } finally {
      setSavingMap(false);
    }
  };

  const handleRemoveMap = async () => {
    if (!onUpdateWorldMap) return;
    setSavingMap(true);
    try {
      await onUpdateWorldMap({ worldMapImage: '' });
      setSelectedPinId('');
      setEditingPinForm(null);
      setPlacingPinMode(false);
      showToast?.('Изображение карты удалено.');
    } finally {
      setSavingMap(false);
    }
  };

  const handleSurfaceClick = async (e) => {
    if (ignoreNextSurfaceClickRef.current) {
      ignoreNextSurfaceClickRef.current = false;
      return;
    }
    if (!effectivePlacingPinMode || !mapSurfaceRef.current || !onUpdateWorldMap) {
      if (selectedPinId && !effectiveEditingPinForm) {
        setSelectedPinId('');
      }
      return;
    }

    const rect = mapSurfaceRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const x = Math.max(
      1,
      Math.min(99, Number((((e.clientX - rect.left) / rect.width) * 100).toFixed(2)))
    );
    const y = Math.max(
      1,
      Math.min(99, Number((((e.clientY - rect.top) / rect.height) * 100).toFixed(2)))
    );

    const newPin = {
      id: createUniqueId('pin'),
      x,
      y,
      icon: 'pin',
      color: '#fbbf24',
      title: '',
      note: '',
      entryId: ''
    };

    const nextPins = [...pinsList, newPin];
    setSavingMap(true);
    try {
      await onUpdateWorldMap({ worldMapPins: nextPins });
      setPlacingPinMode(false);
      setSelectedPinId(newPin.id);
      setEditingPinForm({ ...newPin });
      showToast?.(t('map.pinPlaced', 'Метка поставлена! Выберите иконку и свяжите её с записью.'));
    } catch {
      showToast?.(t('map.pinSaveErr', 'Не удалось сохранить метку на карте.'));
    } finally {
      setSavingMap(false);
    }
  };

  const handleSavePinForm = async (e) => {
    e.preventDefault();
    if (!editingPinForm || !onUpdateWorldMap) return;
    setSavingMap(true);
    try {
      const cleaned = {
        ...editingPinForm,
        title: String(editingPinForm.title || '').trim(),
        note: String(editingPinForm.note || '').trim(),
        entryId: String(editingPinForm.entryId || '')
      };
      const nextPins = pinsList.map((p) => (p.id === cleaned.id ? cleaned : p));
      await onUpdateWorldMap({ worldMapPins: nextPins });
      setSelectedPinId(cleaned.id);
      setEditingPinForm(null);
      showToast?.(t('map.pinSaved', 'Метка сохранена!'));
    } finally {
      setSavingMap(false);
    }
  };

  const handleDeletePin = async (pinId) => {
    if (!onUpdateWorldMap) return;
    setSavingMap(true);
    try {
      const nextPins = pinsList.filter((p) => p.id !== pinId);
      await onUpdateWorldMap({ worldMapPins: nextPins });
      if (selectedPinId === pinId) setSelectedPinId('');
      if (editingPinForm?.id === pinId) setEditingPinForm(null);
      showToast?.(t('map.pinDeleted', 'Метка удалена с карты.'));
    } finally {
      setSavingMap(false);
    }
  };

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const canViewSecret = Boolean(
    activeLinkedEntry &&
      (isDM || (activeLinkedEntry.authorId && activeLinkedEntry.authorId === actorUid))
  );

  const selectedPinDisplayPos = useMemo(() => {
    if (!selectedPin) return null;
    if (dragPinState && dragPinState.id === selectedPin.id) {
      return { x: dragPinState.x, y: dragPinState.y };
    }
    return { x: selectedPin.x, y: selectedPin.y };
  }, [selectedPin, dragPinState]);

  return (
    <div className="space-y-3">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleMapUpload}
        className="hidden"
      />

      {!worldMapImage ? (
        <div className="relative bg-slate-900/50 border border-dashed border-slate-800 rounded-2xl p-12 text-center space-y-3">
          {canEditMap && (
            <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleToggleEditMode}
                title={isEditingMap ? t('map.editDone', 'Завершить редактирование карты') : t('map.edit', 'Редактировать карту')}
                aria-label={t('map.edit', 'Редактировать карту')}
                className={`w-8 h-8 rounded-xl border flex items-center justify-center shadow-lg transition-all ${
                  isEditingMap
                    ? 'bg-amber-500/20 border-amber-400 text-amber-300 shadow-amber-500/15'
                    : 'bg-slate-900/95 hover:bg-slate-800 border-slate-700/90 text-amber-400 hover:text-amber-300'
                }`}
              >
                <Edit3 className="w-4 h-4" />
              </button>
              {isEditingMap && (
                <button
                  type="button"
                  disabled={savingMap}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl bg-slate-900/95 hover:bg-slate-800 border border-slate-700/90 text-xs font-semibold text-amber-300 flex items-center gap-1.5 shadow-lg transition-colors disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{t('map.upload', 'Загрузить карту')}</span>
                </button>
              )}
            </div>
          )}

          <ImageIcon className="w-12 h-12 text-slate-600 mx-auto" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-300">
              {t('map.emptyTitle', 'Карта мира ещё не загружена')}
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {canEditMap
                ? t('map.emptyDm', 'Нажмите на иконку карандаша в левом верхнем углу, чтобы загрузить карту материка, города или региона и расставить метки.')
                : t('map.emptyPlayer', 'Мастер ещё не загрузил карту этого мира.')}
            </p>
          </div>
          {canEditMap && isEditingMap && (
            <button
              type="button"
              disabled={savingMap}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400 text-amber-300 font-bold text-xs shadow-lg shadow-amber-500/15 transition-all"
            >
              <Upload className="w-4 h-4" /> {t('map.uploadImg', 'Загрузить картинку карты')}
            </button>
          )}
        </div>
      ) : (
        <div className="relative flex flex-col sm:block gap-3">
          {/* Интерактивная область карты */}
          <div
            ref={viewportRef}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              panDragRef.current = {
                startX: e.clientX,
                startY: e.clientY,
                origPanX: pan.x,
                origPanY: pan.y,
                moved: false
              };
            }}
            className={`relative w-full h-[560px] sm:h-[760px] lg:h-[82dvh] min-h-[580px] overflow-hidden rounded-2xl border border-amber-500/30 bg-slate-950 shadow-2xl flex items-center justify-center select-none ${
              effectivePlacingPinMode
                ? 'cursor-crosshair'
                : 'cursor-grab active:cursor-grabbing'
            }`}
          >
            <div
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: 'center center'
              }}
              className="transition-transform duration-75 ease-out"
            >
              <div
                ref={mapSurfaceRef}
                onClick={handleSurfaceClick}
                className="relative inline-block"
              >
                <img
                  src={worldMapImage}
                  alt={t('map.alt', 'Карта мира')}
                  draggable={false}
                  className="max-w-[92vw] sm:max-w-[82vw] max-h-[520px] sm:max-h-[720px] lg:max-h-[78dvh] w-auto h-auto object-contain block pointer-events-none select-none rounded-lg shadow-2xl"
                />

                {pinsList.map((pin) => {
                  const IconComp = getPinIconComponent(pin.icon);
                  const linked = pin.entryId ? entryMap.get(pin.entryId) : null;
                  const pinLabel = pin.title || linked?.name || t('map.pinDefault', 'Метка');
                  const isSelected = selectedPinId === pin.id;
                  const displayX =
                    dragPinState && dragPinState.id === pin.id ? dragPinState.x : pin.x;
                  const displayY =
                    dragPinState && dragPinState.id === pin.id ? dragPinState.y : pin.y;
                  const pinScale = 1 / Math.sqrt(Math.max(0.5, zoom));

                  return (
                    <div
                      key={pin.id}
                      style={{
                        left: `${displayX}%`,
                        top: `${displayY}%`,
                        transform: `translate(-50%, -50%) scale(${pinScale})`
                      }}
                      className={`absolute group ${isSelected ? 'z-20' : 'z-10'}`}
                    >
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          if (e.button !== 0) return;
                          if (effectiveEditingMap && !effectivePlacingPinMode) {
                            pinDragRef.current = {
                              pinId: pin.id,
                              startX: e.clientX,
                              startY: e.clientY,
                              moved: false
                            };
                          }
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (ignoreNextSurfaceClickRef.current) {
                            ignoreNextSurfaceClickRef.current = false;
                            return;
                          }
                          if (effectivePlacingPinMode) return;
                          setEditingPinForm(null);
                          setSelectedPinId((prev) => (prev === pin.id ? '' : pin.id));
                        }}
                        title={
                          effectiveEditingMap
                            ? `${pinLabel} (нажмите для настройки, перетащите для перемещения)`
                            : pinLabel
                        }
                        style={{
                          borderColor: pin.color || '#fbbf24',
                          color: pin.color || '#fbbf24'
                        }}
                        className={`w-8 h-8 rounded-full border-2 flex items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.85)] transition-transform ${
                          isSelected
                            ? 'bg-slate-950 scale-125 ring-4 ring-amber-400/35'
                            : 'bg-slate-950/90 hover:scale-115'
                        }`}
                      >
                        <IconComp className="w-4 h-4" />
                      </button>

                      {!isSelected && (
                        <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-full mt-1 px-2 py-0.5 rounded-md bg-slate-950/90 border border-slate-700/80 text-[10px] font-bold text-slate-100 whitespace-nowrap shadow-lg opacity-0 group-hover:opacity-100 transition-opacity">
                          {pinLabel}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Компактная панелька прямо возле нажатой метки */}
                {selectedPin && selectedPinDisplayPos && !effectiveEditingPinForm && (() => {
                  const PinIcon = getPinIconComponent(selectedPin.icon);
                  const cat = activeLinkedEntry?.category;
                  const catLabel =
                    cat === 'npc' ? 'Персонаж (NPC)' : cat === 'event' ? 'Событие' : 'Локация';
                  const titleText =
                    selectedPin.title || activeLinkedEntry?.name || 'Метка на карте';

                  const openLeft = selectedPinDisplayPos.x > 58;
                  const alignBottom = selectedPinDisplayPos.y > 62;
                  const alignTop = selectedPinDisplayPos.y < 24;

                  return (
                    <div
                      style={{
                        left: `${selectedPinDisplayPos.x}%`,
                        top: `${selectedPinDisplayPos.y}%`,
                        transform: `scale(${1 / Math.max(0.5, zoom)})`,
                        transformOrigin: '0 0'
                      }}
                      className="absolute z-40 pointer-events-none"
                    >
                      <div
                        data-map-overlay="true"
                        onPointerDown={(e) => e.stopPropagation()}
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          ...(openLeft ? { right: '22px' } : { left: '22px' }),
                          ...(alignBottom
                            ? { bottom: '-18px' }
                            : alignTop
                            ? { top: '-18px' }
                            : { top: '0px', transform: 'translateY(-50%)' })
                        }}
                        className="pointer-events-auto absolute w-64 sm:w-72 bg-slate-950/94 backdrop-blur-xl border border-amber-500/45 rounded-2xl shadow-[0_18px_45px_rgba(0,0,0,0.88)] overflow-hidden text-left"
                      >
                        <div className="px-3.5 py-2.5 border-b border-slate-800/80 flex items-start justify-between gap-2 bg-slate-900/65">
                          <div className="flex items-start gap-2 min-w-0">
                            <div
                              style={{
                                borderColor: selectedPin.color || '#fbbf24',
                                color: selectedPin.color || '#fbbf24'
                              }}
                              className="w-7 h-7 rounded-lg bg-slate-950 border flex items-center justify-center shrink-0 mt-0.5"
                            >
                              <PinIcon className="w-3.5 h-3.5" />
                            </div>
                            <div className="min-w-0">
                              {activeLinkedEntry && (
                                <span
                                  className={`text-[9px] font-bold uppercase tracking-wider block ${
                                    cat === 'npc'
                                      ? 'text-sky-400'
                                      : cat === 'event'
                                      ? 'text-amber-400'
                                      : 'text-emerald-400'
                                  }`}
                                >
                                  {catLabel}
                                </span>
                              )}
                              <h4 className="text-xs font-extrabold text-slate-100 leading-snug break-words">
                                {titleText}
                              </h4>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {canEditMap && isEditingMap && (
                              <button
                                type="button"
                                onClick={() => setEditingPinForm({ ...selectedPin })}
                                className="p-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/70 text-amber-300"
                                title={t('map.pinSetup', 'Настройка метки')}
                              >
                                <Edit3 className="w-3 h-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setSelectedPinId('')}
                              className="p-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/70 text-slate-400 hover:text-white"
                              title={t('common.close', 'Закрыть')}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <div className="p-3 space-y-2.5 text-xs max-h-72 overflow-y-auto">
                          {activeLinkedEntry?.image && (
                            <div className="w-full h-24 rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
                              <img
                                src={activeLinkedEntry.image}
                                alt={activeLinkedEntry.name}
                                style={getLoreImageStyle(activeLinkedEntry)}
                                className={`w-full h-full ${getLoreImageFitClass(activeLinkedEntry)}`}
                              />
                            </div>
                          )}

                          {selectedPin.note && (
                            <div className="px-2.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-100 text-[11px] leading-relaxed">
                              {selectedPin.note}
                            </div>
                          )}

                          {activeLinkedEntry ? (
                            <>
                              {(activeLinkedEntry.origin ||
                                activeLinkedEntry.faction ||
                                activeLinkedEntry.eraDate) && (
                                <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-[10px] text-amber-300/90">
                                  {activeLinkedEntry.origin && (
                                    <span className="flex items-center gap-1">
                                      <Compass className="w-3 h-3" /> {activeLinkedEntry.origin}
                                    </span>
                                  )}
                                  {activeLinkedEntry.faction && (
                                    <span className="flex items-center gap-1">
                                      <Shield className="w-3 h-3" /> {activeLinkedEntry.faction}
                                    </span>
                                  )}
                                  {activeLinkedEntry.eraDate && (
                                    <span className="font-mono text-slate-400">
                                      {activeLinkedEntry.eraDate}
                                    </span>
                                  )}
                                </div>
                              )}

                              <p className="text-[11px] text-slate-300 leading-relaxed line-clamp-4 whitespace-pre-line">
                                {activeLinkedEntry.description ||
                                  t('lore.noDescYet', 'Подробное описание пока не добавлено.')}
                              </p>

                              {activeLinkedEntry.dmSecret && canViewSecret && (
                                <div className="px-2 py-1 rounded-lg bg-purple-950/40 border border-purple-500/30 text-[10px] text-purple-200 flex items-center gap-1.5">
                                  <EyeOff className="w-3 h-3 shrink-0" />
                                  <span className="truncate">{t('map.dmSecretBadge', 'Есть скрытая заметка Мастера')}</span>
                                </div>
                              )}

                              <button
                                type="button"
                                onClick={() => onOpenEntryInTiles?.(activeLinkedEntry.id)}
                                className="w-full py-2 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400 text-amber-300 font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/15 transition-all"
                              >
                                <span>{t('map.explore', 'Ознакомиться')}</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <div className="space-y-2 text-center py-1">
                              <p className="text-[11px] text-slate-400">
                                {t('map.noLinkYet', 'К этой метке ещё не привязана запись из хроники.')}
                              </p>
                              {canEditMap && isEditingMap && (
                                <button
                                  type="button"
                                  onClick={() => setEditingPinForm({ ...selectedPin })}
                                  className="w-full py-1.5 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/45 text-amber-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                                >
                                  <Link2 className="w-3.5 h-3.5" /> {t('map.linkEntry', 'Привязать запись')}
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Панель зума и выплывающее редактирование карты в левом нижнем углу */}
            <div
              data-map-overlay="true"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-3 left-3 z-30 flex items-center gap-1 bg-slate-900/95 border border-slate-700/90 p-1 rounded-xl shadow-lg"
            >
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-amber-400 transition-colors"
                title={t('map.zoomOut', 'Отдалить карту')}
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="px-1.5 font-mono text-[11px] font-bold text-slate-200 min-w-[44px] text-center tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3.5, Number((z + 0.15).toFixed(2))))}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-amber-400 transition-colors"
                title={t('map.zoomIn', 'Приблизить карту')}
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <div className="w-px h-4 bg-slate-800 mx-0.5" />
              <button
                type="button"
                onClick={handleResetView}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-amber-400 active:bg-amber-500/20 active:text-amber-300 transition-colors"
                title={t('map.resetView', 'Сбросить масштаб и позицию')}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              {canEditMap && (
                <>
                  <div className="w-px h-4 bg-slate-800 mx-0.5" />
                  <div className="relative flex items-center">
                    <button
                      type="button"
                      onClick={handleToggleEditMode}
                      title={isEditingMap ? t('map.editDone', 'Завершить редактирование карты') : t('map.edit', 'Редактировать карту')}
                      aria-label={t('map.edit', 'Редактировать карту')}
                      className={`p-1.5 rounded-lg transition-colors ${
                        isEditingMap
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'hover:bg-slate-800 text-amber-400 hover:text-amber-300'
                      }`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    {isEditingMap && (
                      <div className="absolute bottom-full mb-2 right-0 flex items-center gap-1 bg-slate-900/95 backdrop-blur-xl border border-amber-500/40 p-1 rounded-xl shadow-2xl z-40">
                        <button
                          type="button"
                          disabled={savingMap}
                          onClick={() => fileInputRef.current?.click()}
                          title={t('map.change', 'Сменить карту')}
                          aria-label={t('map.change', 'Сменить карту')}
                          className="p-1.5 rounded-lg hover:bg-slate-800 text-amber-300 transition-colors disabled:opacity-50"
                        >
                          <Upload className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingPinForm(null);
                            setPlacingPinMode((prev) => !prev);
                          }}
                          title={placingPinMode ? t('map.cancelPin', 'Отменить постановку метки') : t('map.placePin', 'Поставить метку')}
                          aria-label={placingPinMode ? t('map.cancelPin', 'Отменить постановку метки') : t('map.placePin', 'Поставить метку')}
                          className={`p-1.5 rounded-lg transition-colors ${
                            placingPinMode
                              ? 'bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/60'
                              : 'hover:bg-slate-800 text-amber-300'
                          }`}
                        >
                          {placingPinMode ? (
                            <X className="w-3.5 h-3.5" />
                          ) : (
                            <MapPin className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={savingMap}
                          onClick={handleRemoveMap}
                          title={t('map.remove', 'Удалить изображение карты')}
                          aria-label={t('map.remove', 'Удалить изображение карты')}
                          className="p-1.5 rounded-lg hover:bg-rose-950/90 text-rose-300 transition-colors disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Панель редактирования метки (открывается только в режиме редактирования Мастером) */}
          {canEditMap && isEditingMap && editingPinForm && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              className="sm:absolute sm:top-3 sm:right-3 sm:w-80 w-full sm:max-h-[calc(100%-1.5rem)] z-30 bg-slate-950/94 backdrop-blur-xl border border-amber-500/40 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
            >
              <form
                onSubmit={handleSavePinForm}
                className="flex flex-col max-h-full overflow-y-auto p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                    {t('map.pinSetup', 'Настройка метки')}
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditingPinForm(null)}
                    className="p-1 rounded-lg text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Выбор иконки */}
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase tracking-wider text-slate-400 block">
                    {t('map.pinIcon', 'Иконка метки')}
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {MAP_PIN_ICONS.map(({ id, label, Icon }) => {
                      const active = editingPinForm.icon === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setEditingPinForm({ ...editingPinForm, icon: id })}
                          title={label}
                          className={`h-8 rounded-lg border flex items-center justify-center transition-all ${
                            active
                              ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-100 hover:border-slate-600'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Цвет */}
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase tracking-wider text-slate-400 block">
                    {t('map.pinColor', 'Цвет метки')}
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {MAP_PIN_COLORS.map((c) => {
                      const active = (editingPinForm.color || '#fbbf24') === c.hex;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setEditingPinForm({ ...editingPinForm, color: c.hex })}
                          title={c.label}
                          style={{ backgroundColor: c.hex }}
                          className={`w-6 h-6 rounded-full border-2 transition-transform ${
                            active
                              ? 'border-white scale-115 shadow-lg'
                              : 'border-slate-900 opacity-75 hover:opacity-100'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Связь с записью хроники */}
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Link2 className="w-3 h-3 text-amber-400" /> {t('map.linkedEntry', 'Связанная запись хроники')}
                  </label>
                  <select
                    value={editingPinForm.entryId || ''}
                    onChange={(e) =>
                      setEditingPinForm({ ...editingPinForm, entryId: e.target.value })
                    }
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                  >
                    <option value="">{t('map.noLink', 'Без привязки к записи')}</option>
                    {loreEntries.map((entry) => (
                      <option key={entry.id} value={entry.id}>
                        {entry.name} (
                        {entry.category === 'npc'
                          ? 'NPC'
                          : entry.category === 'event'
                          ? 'Событие'
                          : 'Локация'}
                        )
                      </option>
                    ))}
                  </select>
                </div>

                {/* Название и заметка */}
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase tracking-wider text-slate-400 block">
                    {t('map.titleOpt', 'Название на карте (необязательно)')}
                  </label>
                  <input
                    type="text"
                    placeholder={
                      editingPinForm.entryId
                        ? entryMap.get(editingPinForm.entryId)?.name || t('map.autoFromEntry', 'Авто от записи')
                        : t('map.titlePh', 'Напр. Невервинтер, Башня мага...')
                    }
                    value={editingPinForm.title}
                    onChange={(e) =>
                      setEditingPinForm({ ...editingPinForm, title: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase tracking-wider text-slate-400 block">
                    {t('map.noteLabel', 'Краткая заметка на метке')}
                  </label>
                  <textarea
                    rows={2}
                    placeholder={t('map.notePh', 'Короткая подсказка на карте...')}
                    value={editingPinForm.note}
                    onChange={(e) =>
                      setEditingPinForm({ ...editingPinForm, note: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-amber-500 resize-none"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    disabled={savingMap}
                    onClick={() => handleDeletePin(editingPinForm.id)}
                    className="px-2.5 py-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/35 text-rose-300 text-xs font-semibold flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> {t('common.delete', 'Удалить')}
                  </button>

                  <button
                    type="submit"
                    disabled={savingMap}
                    className="px-4 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400 text-amber-300 font-extrabold text-xs flex items-center gap-1.5 shadow-md transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" /> {t('common.save', 'Сохранить')}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

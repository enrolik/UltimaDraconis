import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Link2,
  RotateCcw,
  Scroll,
  Sparkles,
  Star,
  Users,
  ZoomIn,
  ZoomOut
} from 'lucide-react';

// Детерминированный псевдослучайный сдвиг по ID записи, чтобы стартовые позиции не скакали
function hashIdToUnit(str, salt = 0) {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

const WORLD_WIDTH = 1200;
const WORLD_HEIGHT = 760;

export default function LoreAtlasCanvas({
  entries,
  allEntries,
  selectedEntryId,
  onSelectEntry,
  canEdit,
  onCreateQuickLink
}) {
  const containerRef = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [hoveredId, setHoveredId] = useState('');
  const [linkSourceId, setLinkSourceId] = useState('');
  const [isLinkingMode, setIsLinkingMode] = useState(false);

  // Базовые позиции узлов (вычисляются силовым графом и обновляются при перетаскивании)
  const nodesRef = useRef(new Map());
  const dragRef = useRef(null);
  const panDragRef = useRef(null);
  const [tick, setTick] = useState(0);

  const visibleIds = useMemo(() => new Set(entries.map((e) => e.id)), [entries]);

  // Собираем двунаправленные рёбра для всех видимых узлов
  const edges = useMemo(() => {
    const entryMap = new Map(allEntries.map((e) => [e.id, e]));
    const edgeMap = new Map();

    allEntries.forEach((source) => {
      const links = Array.isArray(source.links) ? source.links : [];
      links.forEach((lnk) => {
        if (!lnk?.targetId || lnk.targetId === source.id) return;
        if (!entryMap.has(lnk.targetId)) return;
        if (!visibleIds.has(source.id) || !visibleIds.has(lnk.targetId)) return;

        const pairKey = [source.id, lnk.targetId].sort().join('__');
        const existing = edgeMap.get(pairKey);
        if (!existing) {
          edgeMap.set(pairKey, {
            id: pairKey,
            a: source.id,
            b: lnk.targetId,
            label: lnk.label || ''
          });
        } else if (!existing.label && lnk.label) {
          existing.label = lnk.label;
        }
      });
    });

    return Array.from(edgeMap.values());
  }, [allEntries, visibleIds]);

  // Количество связей у каждого узла (для определения «крупных хабов»)
  const degreeMap = useMemo(() => {
    const counts = new Map();
    edges.forEach((edge) => {
      counts.set(edge.a, (counts.get(edge.a) || 0) + 1);
      counts.set(edge.b, (counts.get(edge.b) || 0) + 1);
    });
    return counts;
  }, [edges]);

  // Соседи выбранного или наведённого узла для подсветки связей
  const focusId = hoveredId || selectedEntryId;
  const focusNeighbors = useMemo(() => {
    const set = new Set();
    if (!focusId) return set;
    set.add(focusId);
    edges.forEach((e) => {
      if (e.a === focusId) set.add(e.b);
      if (e.b === focusId) set.add(e.a);
    });
    return set;
  }, [focusId, edges]);

  // Инициализация и мягкая силовая раскладка узлов при изменении списка записей/связей
  useEffect(() => {
    const map = nodesRef.current;
    const activeIds = new Set(entries.map((e) => e.id));

    for (const key of map.keys()) {
      if (!activeIds.has(key)) map.delete(key);
    }

    const cx = WORLD_WIDTH / 2;
    const cy = WORLD_HEIGHT / 2;

    entries.forEach((item, idx) => {
      if (!map.has(item.id)) {
        const angle = hashIdToUnit(item.id, 11) * Math.PI * 2 + idx * 0.45;
        const dist = item.isMain
          ? 70 + hashIdToUnit(item.id, 23) * 110
          : 150 + hashIdToUnit(item.id, 37) * 210;
        map.set(item.id, {
          x: cx + Math.cos(angle) * dist,
          y: cy + Math.sin(angle) * dist * 0.72,
          phaseX: hashIdToUnit(item.id, 53) * Math.PI * 2,
          phaseY: hashIdToUnit(item.id, 79) * Math.PI * 2,
          speed: 0.55 + hashIdToUnit(item.id, 97) * 0.45,
          pinned: false
        });
      }
    });

    // Несколько итераций силовой раскладки для аккуратного разнесения кружков
    const ids = entries.map((e) => e.id);
    for (let iter = 0; iter < 55; iter++) {
      const forces = new Map(ids.map((id) => [id, { fx: 0, fy: 0 }]));

      // Отталкивание между узлами
      for (let i = 0; i < ids.length; i++) {
        for (let j = i + 1; j < ids.length; j++) {
          const idA = ids[i];
          const idB = ids[j];
          const nA = map.get(idA);
          const nB = map.get(idB);
          let dx = nB.x - nA.x;
          let dy = nB.y - nA.y;
          let dist = Math.hypot(dx, dy) || 0.1;
          const minDist = 138;
          if (dist < minDist * 2.1) {
            const push = ((minDist * 1.35) / Math.max(dist, 28)) * 18;
            const ux = dx / dist;
            const uy = dy / dist;
            forces.get(idA).fx -= ux * push;
            forces.get(idA).fy -= uy * push;
            forces.get(idB).fx += ux * push;
            forces.get(idB).fy += uy * push;
          }
        }
      }

      // Притяжение по связям
      edges.forEach((edge) => {
        const nA = map.get(edge.a);
        const nB = map.get(edge.b);
        if (!nA || !nB) return;
        const dx = nB.x - nA.x;
        const dy = nB.y - nA.y;
        const dist = Math.hypot(dx, dy) || 1;
        const targetDist = 165;
        const pull = (dist - targetDist) * 0.065;
        const ux = dx / dist;
        const uy = dy / dist;
        forces.get(edge.a).fx += ux * pull;
        forces.get(edge.a).fy += uy * pull;
        forces.get(edge.b).fx -= ux * pull;
        forces.get(edge.b).fy -= uy * pull;
      });

      // Лёгкое притяжение к центру и удержание в границах холста
      ids.forEach((id) => {
        const node = map.get(id);
        if (node.pinned) return;
        const f = forces.get(id);
        f.fx += (cx - node.x) * 0.018;
        f.fy += (cy - node.y) * 0.022;
        node.x = Math.max(85, Math.min(WORLD_WIDTH - 85, node.x + Math.max(-18, Math.min(18, f.fx))));
        node.y = Math.max(85, Math.min(WORLD_HEIGHT - 85, node.y + Math.max(-18, Math.min(18, f.fy))));
      });
    }

    setTick((t) => t + 1);
  }, [entries, edges]);

  // Плавное покачивание кружков и соединяющих линий (~30 fps)
  const [timeSec, setTimeSec] = useState(0);
  useEffect(() => {
    let rafId = 0;
    let lastUpdate = 0;
    const start = performance.now();

    const loop = (now) => {
      if (now - lastUpdate >= 32) {
        lastUpdate = now;
        setTimeSec((now - start) / 1000);
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Вычисление живых координат с учётом плавания
  const livePositions = useMemo(() => {
    const result = new Map();
    const map = nodesRef.current;

    entries.forEach((item) => {
      const node = map.get(item.id);
      if (!node) return;
      const isDraggingThis = dragRef.current?.id === item.id;
      const ampX = isDraggingThis ? 0 : item.isMain ? 5.5 : 8.5;
      const ampY = isDraggingThis ? 0 : item.isMain ? 4.5 : 7.5;
      const floatX = Math.sin(timeSec * node.speed + node.phaseX) * ampX;
      const floatY = Math.cos(timeSec * node.speed * 0.85 + node.phaseY) * ampY;
      result.set(item.id, {
        x: node.x + floatX,
        y: node.y + floatY
      });
    });

    return result;
  }, [entries, timeSec, tick]);

  const handleNodePointerDown = (e, item) => {
    e.stopPropagation();
    const node = nodesRef.current.get(item.id);
    if (!node) return;
    dragRef.current = {
      id: item.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: node.x,
      origY: node.y,
      moved: false
    };
  };

  const handleCanvasPointerDown = (e) => {
    if (e.button !== 0) return;
    panDragRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y
    };
  };

  const handlePointerMove = (e) => {
    if (dragRef.current) {
      const dx = (e.clientX - dragRef.current.startClientX) / zoom;
      const dy = (e.clientY - dragRef.current.startClientY) / zoom;
      if (Math.hypot(dx, dy) > 4) {
        dragRef.current.moved = true;
      }
      const node = nodesRef.current.get(dragRef.current.id);
      if (node) {
        node.x = Math.max(60, Math.min(WORLD_WIDTH - 60, dragRef.current.origX + dx));
        node.y = Math.max(60, Math.min(WORLD_HEIGHT - 60, dragRef.current.origY + dy));
        node.pinned = true;
        setTick((t) => t + 1);
      }
      return;
    }

    if (panDragRef.current) {
      const dx = e.clientX - panDragRef.current.startClientX;
      const dy = e.clientY - panDragRef.current.startClientY;
      setPan({
        x: panDragRef.current.origPanX + dx,
        y: panDragRef.current.origPanY + dy
      });
    }
  };

  const handlePointerUp = async () => {
    if (dragRef.current) {
      const { id, moved } = dragRef.current;
      dragRef.current = null;
      if (!moved) {
        if (isLinkingMode && canEdit) {
          if (!linkSourceId) {
            setLinkSourceId(id);
          } else if (linkSourceId === id) {
            setLinkSourceId('');
          } else {
            const firstId = linkSourceId;
            setLinkSourceId('');
            setIsLinkingMode(false);
            await onCreateQuickLink(firstId, id);
          }
        } else {
          onSelectEntry(id);
        }
      }
    }
    panDragRef.current = null;
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onNativeWheel = (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.1 : -0.1;
      setZoom((prev) => Math.max(0.55, Math.min(1.85, Number((prev + delta).toFixed(2)))));
    };
    el.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => el.removeEventListener('wheel', onNativeWheel);
  }, []);

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div className="bg-slate-950/90 border border-amber-500/30 rounded-2xl overflow-hidden shadow-2xl flex flex-col">
      {/* Панель управления Атласом */}
      <div className="px-3.5 py-2.5 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block" /> NPC
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" /> Локация
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" /> Событие
          </span>
          <span className="hidden sm:flex items-center gap-1 text-amber-300/80">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> Крупнее — главные записи
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {canEdit && (
            <button
              type="button"
              onClick={() => {
                setIsLinkingMode((prev) => !prev);
                setLinkSourceId('');
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-all ${
                isLinkingMode
                  ? 'bg-amber-500 border-amber-400 text-slate-950 shadow-sm'
                  : 'bg-slate-950 hover:bg-slate-800 border-slate-700 text-amber-300'
              }`}
              title="Выберите два кружка на атласе, чтобы соединить их линией"
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>
                {isLinkingMode
                  ? linkSourceId
                    ? 'Выберите 2-ю запись'
                    : 'Выберите 1-ю запись'
                  : 'Связать на карте'}
              </span>
            </button>
          )}

          <div className="flex items-center bg-slate-950 border border-slate-800 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.15).toFixed(2))))}
              className="p-1 text-slate-400 hover:text-white"
              title="Отдалить"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 text-[11px] font-mono text-slate-300 min-w-[42px] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.85, Number((z + 0.15).toFixed(2))))}
              className="p-1 text-slate-400 hover:text-white"
              title="Приблизить"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              className="p-1 text-slate-400 hover:text-amber-300 border-l border-slate-800 ml-0.5 pl-1.5"
              title="Сбросить масштаб"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Интерактивный холст Атласа */}
      <div
        ref={containerRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="relative h-[470px] sm:h-[580px] w-full overflow-hidden select-none cursor-grab active:cursor-grabbing bg-[radial-gradient(circle_at_center,_rgba(245,158,11,0.08)_0%,_rgba(15,23,42,0.96)_62%,_rgba(2,6,23,1)_100%)]"
      >
        {/* Декоративные орбиты атласа */}
        <div
          className="absolute inset-0 pointer-events-none opacity-25"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(251, 191, 36, 0.25) 1px, transparent 0)',
            backgroundSize: '36px 36px'
          }}
        />

        <div
          className="absolute inset-0 origin-center"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`
          }}
        >
          {/* SVG-слой с плавающими соединительными линиями */}
          <svg
            viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
            className="w-full h-full overflow-visible pointer-events-none"
          >
            <defs>
              <filter id="atlas-line-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {edges.map((edge, idx) => {
              const posA = livePositions.get(edge.a);
              const posB = livePositions.get(edge.b);
              if (!posA || !posB) return null;

              const isHighlighted =
                focusId && (edge.a === focusId || edge.b === focusId);
              const isDimmed = Boolean(focusId) && !isHighlighted;

              const mx = (posA.x + posB.x) / 2;
              const my = (posA.y + posB.y) / 2;
              const dx = posB.x - posA.x;
              const dy = posB.y - posA.y;
              const len = Math.hypot(dx, dy) || 1;
              const nx = -dy / len;
              const ny = dx / len;

              // Небольшой живой изгиб линии, который плавно дышит
              const wave = Math.sin(timeSec * 1.1 + idx * 1.7) * 14;
              const cx = mx + nx * (18 + wave);
              const cy = my + ny * (18 + wave);

              const pathD = `M ${posA.x} ${posA.y} Q ${cx} ${cy} ${posB.x} ${posB.y}`;

              return (
                <g key={edge.id} style={{ opacity: isDimmed ? 0.18 : 1 }}>
                  <path
                    d={pathD}
                    fill="none"
                    stroke={isHighlighted ? '#fbbf24' : '#64748b'}
                    strokeWidth={isHighlighted ? 2.6 : 1.5}
                    strokeDasharray={isHighlighted ? '6 4' : 'none'}
                    strokeOpacity={isHighlighted ? 0.95 : 0.48}
                    filter={isHighlighted ? 'url(#atlas-line-glow)' : undefined}
                  />
                  {isHighlighted && edge.label && (
                    <g transform={`translate(${(posA.x + 2 * cx + posB.x) / 4}, ${(posA.y + 2 * cy + posB.y) / 4})`}>
                      <rect
                        x={-Math.min(72, edge.label.length * 3.6 + 10)}
                        y={-10}
                        width={Math.min(144, edge.label.length * 7.2 + 20)}
                        height={20}
                        rx={6}
                        fill="#0f172a"
                        fillOpacity="0.92"
                        stroke="#f59e0b"
                        strokeOpacity="0.55"
                        strokeWidth="1"
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#fde68a"
                        fontSize="10"
                        fontWeight="600"
                      >
                        {edge.label.length > 20 ? `${edge.label.slice(0, 19)}…` : edge.label}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Плавающие кружки записей */}
          <div className="absolute inset-0 pointer-events-none">
            {entries.map((item) => {
              const pos = livePositions.get(item.id);
              if (!pos) return null;

              const isNpc = item.category === 'npc';
              const isEvent = item.category === 'event';
              const degree = degreeMap.get(item.id) || 0;
              const isMajor = Boolean(item.isMain) || degree >= 3;
              const isSelected = selectedEntryId === item.id;
              const isLinkSource = linkSourceId === item.id;
              const isNeighbor = focusNeighbors.has(item.id);
              const isDimmed = Boolean(focusId) && !isNeighbor;

              const sizePx = item.isMain ? 76 : isMajor ? 64 : 52;
              const leftPct = (pos.x / WORLD_WIDTH) * 100;
              const topPct = (pos.y / WORLD_HEIGHT) * 100;

              const ringClass = isLinkSource
                ? 'border-amber-300 ring-4 ring-amber-400/50 shadow-lg shadow-amber-500/40'
                : isSelected
                ? 'border-amber-400 ring-4 ring-amber-500/35 shadow-xl shadow-amber-500/30'
                : isNpc
                ? 'border-sky-400/80 hover:border-sky-300'
                : isEvent
                ? 'border-amber-400/80 hover:border-amber-300'
                : 'border-emerald-400/80 hover:border-emerald-300';

              return (
                <div
                  key={item.id}
                  onPointerDown={(e) => handleNodePointerDown(e, item)}
                  onMouseEnter={() => setHoveredId(item.id)}
                  onMouseLeave={() => setHoveredId('')}
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    transform: 'translate(-50%, -50%)',
                    opacity: isDimmed ? 0.35 : 1
                  }}
                  className="absolute pointer-events-auto cursor-pointer flex flex-col items-center group transition-opacity duration-200"
                >
                  <div
                    style={{ width: `${sizePx}px`, height: `${sizePx}px` }}
                    className={`relative rounded-full border-2 bg-slate-900 overflow-hidden flex items-center justify-center shadow-lg transition-transform duration-150 group-hover:scale-105 ${ringClass}`}
                  >
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        draggable={false}
                        className="w-full h-full object-cover pointer-events-none"
                      />
                    ) : isNpc ? (
                      <Users className={`${isMajor ? 'w-7 h-7' : 'w-5 h-5'} text-sky-400`} />
                    ) : isEvent ? (
                      <Scroll className={`${isMajor ? 'w-7 h-7' : 'w-5 h-5'} text-amber-400`} />
                    ) : (
                      <Compass className={`${isMajor ? 'w-7 h-7' : 'w-5 h-5'} text-emerald-400`} />
                    )}

                    {item.isMain && (
                      <span
                        title="Главная запись"
                        className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center shadow"
                      >
                        <Sparkles className="w-3 h-3" />
                      </span>
                    )}
                  </div>

                  <div
                    className={`mt-1.5 px-2 py-0.5 rounded-md text-center max-w-[130px] truncate transition-colors ${
                      isSelected
                        ? 'bg-amber-500 text-slate-950 font-bold text-[11px] shadow'
                        : 'bg-slate-950/85 border border-slate-800/80 text-slate-200 font-semibold text-[10px]'
                    }`}
                  >
                    {item.name}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Подсказка снизу */}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between pointer-events-none text-[10px] text-slate-400/90">
          <span className="px-2 py-1 rounded-lg bg-slate-950/80 border border-slate-800/80">
            Тяните кружки для расстановки · Клик — открыть запись и её связи
          </span>
          <span className="hidden sm:inline px-2 py-1 rounded-lg bg-slate-950/80 border border-slate-800/80">
            Связей на атласе: {edges.length}
          </span>
        </div>
      </div>
    </div>
  );
}

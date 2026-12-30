import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Anchor,
  Edit3,
  EyeOff,
  Image as ImageIcon,
  Link2,
  RotateCcw,
  Search,
  Spline,
  Star,
  Trash2,
  Upload,
  Waves,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import {
  ATLAS_EDGE_COLORS,
  ATLAS_EDGE_STYLES,
  ATLAS_NODE_SHAPES,
  resolveAtlasEdgeColor
} from '../constants/dnd.js';
import {
  ATLAS_ARCHIVE_IMAGE_ICON_ID,
  ATLAS_ENTRY_ICONS,
  LORE_CATEGORIES,
  getLoreCategoryMeta,
  getAtlasEntryIconComponent,
  getLoreImageFitClass,
  getLoreImageStyle
} from '../constants/atlasIcons.js';
import { uploadMediaImage } from '../utils/mediaStorage.js';
import { useI18n } from '../i18n/useI18n.js';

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
const MIN_ZOOM = 0;
const MAX_ZOOM = 2;

export function AtlasShapePreviewIcon({ shapeId = 'circle', className = 'w-4 h-4' }) {
  const shape = ATLAS_NODE_SHAPES.find((s) => s.id === shapeId) || ATLAS_NODE_SHAPES[0];
  if (shape.id === 'circle') {
    return (
      <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
        <circle
          cx="50"
          cy="50"
          r="42"
          fill="currentColor"
          fillOpacity="0.18"
          stroke="currentColor"
          strokeWidth="8"
        />
      </svg>
    );
  }
  if (shape.id === 'rounded') {
    return (
      <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
        <rect
          x="10"
          y="10"
          width="80"
          height="80"
          rx="22"
          fill="currentColor"
          fillOpacity="0.18"
          stroke="currentColor"
          strokeWidth="8"
        />
      </svg>
    );
  }
  if (shape.id === 'square') {
    return (
      <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
        <rect
          x="12"
          y="12"
          width="76"
          height="76"
          rx="8"
          fill="currentColor"
          fillOpacity="0.18"
          stroke="currentColor"
          strokeWidth="8"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <polygon
        points={shape.svgPoints}
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function LoreAtlasCanvas({
  entries,
  allEntries,
  selectedEntryId,
  onSelectEntry,
  onClearSelection,
  searchQuery = '',
  onSearchChange,
  categoryFilter = 'all',
  onCategoryFilterChange,
  canEdit,
  isDM = false,
  isEditMode = false,
  onToggleEditMode,
  onCreateQuickLink,
  onUpdateEntryShape,
  onUpdateEntryIcon,
  atlasBgImage = '',
  atlasBgSize = 100,
  atlasBgBlur = 0,
  onUpdateAtlasBg,
  atlasEdgeStyle = 'solid',
  atlasEdgeColor = 'amber',
  atlasFloating = true,
  onUpdateAtlasStyle,
  onUpdateLinkStyle,
  showToast,
  fullscreenInspector = null
}) {
  const { t } = useI18n();
  const canActuallyEdit = Boolean(isDM && canEdit && isEditMode);
  const containerRef = useRef(null);
  const worldLayerRef = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [hoveredId, setHoveredId] = useState('');
  const [frozenNode, setFrozenNode] = useState(null);

  // Локальные контролы вокруг выбранного узла на атласе
  const [activeActionsNodeId, setActiveActionsNodeId] = useState('');
  const [openShapeMenuNodeId, setOpenShapeMenuNodeId] = useState('');
  const [openIconMenuNodeId, setOpenIconMenuNodeId] = useState('');
  const [manualLinkState, setManualLinkState] = useState(null);
  const manualLinkRef = useRef(null);
  const [clickLinkSourceId, setClickLinkSourceId] = useState('');

  const [bgPopoverOpen, setBgPopoverOpen] = useState(false);
  const [selectedEdgePopup, setSelectedEdgePopup] = useState(null);
  const [bgDraft, setBgDraft] = useState(null);
  const bgCommitTimerRef = useRef(null);

  // Базовые позиции узлов (вычисляются силовым графом и обновляются при перетаскивании)
  const nodesRef = useRef(new Map());
  const dragRef = useRef(null);
  const panDragRef = useRef(null);
  const [nodeMapState, setNodeMapState] = useState({});
  const [draggingId, setDraggingId] = useState('');

  const edgeStyleObj = useMemo(
    () => ATLAS_EDGE_STYLES.find((s) => s.id === atlasEdgeStyle) || ATLAS_EDGE_STYLES[0],
    [atlasEdgeStyle]
  );
  const edgeColorObj = useMemo(
    () => resolveAtlasEdgeColor(atlasEdgeColor),
    [atlasEdgeColor]
  );

  const effectiveBgImage = bgDraft?.image !== undefined ? bgDraft.image : atlasBgImage;
  const effectiveBgSize = bgDraft?.size !== undefined ? bgDraft.size : (atlasBgSize ?? 100);
  const effectiveBgBlur = bgDraft?.blur !== undefined ? bgDraft.blur : (atlasBgBlur ?? 0);

  useEffect(() => {
    return () => {
      if (bgCommitTimerRef.current) clearTimeout(bgCommitTimerRef.current);
    };
  }, []);

  const scheduleBgCommit = (nextPatch) => {
    if (!onUpdateAtlasBg) return;
    setBgDraft((prev) => ({ ...(prev || {}), ...nextPatch }));
    if (bgCommitTimerRef.current) clearTimeout(bgCommitTimerRef.current);
    bgCommitTimerRef.current = setTimeout(async () => {
      bgCommitTimerRef.current = null;
      try {
        await onUpdateAtlasBg(nextPatch);
      } finally {
        setBgDraft(null);
      }
    }, 220);
  };

  const commitBgImmediate = async (nextPatch) => {
    if (!onUpdateAtlasBg) return;
    if (bgCommitTimerRef.current) {
      clearTimeout(bgCommitTimerRef.current);
      bgCommitTimerRef.current = null;
    }
    setBgDraft((prev) => ({ ...(prev || {}), ...nextPatch }));
    try {
      await onUpdateAtlasBg(nextPatch);
    } finally {
      setBgDraft(null);
    }
  };

  const handleBgFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      const { url, storedIn } = await uploadMediaImage(file, {
        folder: 'atlas',
        maxDim: 1400,
        quality: 0.82,
        maxMb: 10
      });
      await commitBgImmediate({ image: url });
      showToast?.(
        storedIn === 'storage'
          ? 'Фон атласа загружен в облачное хранилище!'
          : 'Фон атласа сжат и загружен!'
      );
    } catch (err) {
      showToast?.(err?.message || 'Не удалось обработать изображение фона.');
    }
  };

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
            label: lnk.label || '',
            edgeStyle: lnk.edgeStyle || '',
            edgeColor: lnk.edgeColor || ''
          });
        } else {
          if (!existing.label && lnk.label) {
            existing.label = lnk.label;
          }
          if (!existing.edgeStyle && lnk.edgeStyle) {
            existing.edgeStyle = lnk.edgeStyle;
          }
          if (!existing.edgeColor && lnk.edgeColor) {
            existing.edgeColor = lnk.edgeColor;
          }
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
    const rafId = requestAnimationFrame(() => {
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

      // Несколько итераций силовой раскладки для аккуратного разнесения узлов
      const ids = entries.map((e) => e.id);
      for (let iter = 0; iter < 55; iter++) {
        const forces = new Map(ids.map((id) => [id, { fx: 0, fy: 0 }]));

        for (let i = 0; i < ids.length; i++) {
          for (let j = i + 1; j < ids.length; j++) {
            const idA = ids[i];
            const idB = ids[j];
            const nA = map.get(idA);
            const nB = map.get(idB);
            const dx = nB.x - nA.x;
            const dy = nB.y - nA.y;
            const dist = Math.hypot(dx, dy) || 0.1;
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

      const snapshot = {};
      map.forEach((val, key) => {
        snapshot[key] = { ...val };
      });
      setNodeMapState(snapshot);
    });
    return () => cancelAnimationFrame(rafId);
  }, [entries, edges]);

  // Плавное покачивание узлов и соединяющих линий на нативной частоте экрана (отключается в статичном режиме)
  const [timeSec, setTimeSec] = useState(0);
  useEffect(() => {
    if (!atlasFloating || entries.length === 0) {
      return undefined;
    }
    let rafId = 0;
    const start = performance.now();

    const loop = (now) => {
      setTimeSec((now - start) / 1000);
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [atlasFloating, entries.length]);

  // Вычисление живых координат с учётом плавания (выбранный или перетаскиваемый узел замирает)
  const livePositions = useMemo(() => {
    const result = new Map();

    entries.forEach((item) => {
      const node = nodeMapState[item.id];
      if (!node) return;
      const isDraggingThis = draggingId === item.id;
      const isSelectedThis = selectedEntryId === item.id;
      const hasCapturedFreeze = isSelectedThis && frozenNode?.id === item.id;
      const ampX =
        !atlasFloating || isDraggingThis || (isSelectedThis && !hasCapturedFreeze)
          ? 0
          : item.isMain
          ? 4.5
          : 7;
      const ampY =
        !atlasFloating || isDraggingThis || (isSelectedThis && !hasCapturedFreeze)
          ? 0
          : item.isMain
          ? 3.8
          : 6;
      const effectiveTime = hasCapturedFreeze ? frozenNode.t : timeSec;
      const slowSpeed = node.speed * 0.55;
      const floatX = ampX === 0 ? 0 : Math.sin(effectiveTime * slowSpeed + node.phaseX) * ampX;
      const floatY = ampY === 0 ? 0 : Math.cos(effectiveTime * slowSpeed * 0.85 + node.phaseY) * ampY;
      result.set(item.id, {
        x: node.x + floatX,
        y: node.y + floatY,
        bx: node.x,
        by: node.y,
        fx: floatX,
        fy: floatY
      });
    });

    return result;
  }, [entries, nodeMapState, timeSec, draggingId, selectedEntryId, frozenNode, atlasFloating]);

  const getWorldCoordsAndHit = (clientX, clientY, excludeId) => {
    const wr = worldLayerRef.current?.getBoundingClientRect();
    if (!wr || !wr.width || !wr.height) return null;
    const wx = ((clientX - wr.left) / wr.width) * WORLD_WIDTH;
    const wy = ((clientY - wr.top) / wr.height) * WORLD_HEIGHT;
    const pxPerWorldX = wr.width / WORLD_WIDTH;
    const pxPerWorldY = wr.height / WORLD_HEIGHT;

    let hitId = '';
    let bestDist = Infinity;
    for (const item of entries) {
      if (item.id === excludeId) continue;
      const pos = livePositions.get(item.id);
      if (!pos) continue;
      const degree = degreeMap.get(item.id) || 0;
      const isMajor = Boolean(item.isMain) || degree >= 3;
      const sizePx = item.isMain ? 76 : isMajor ? 64 : 52;
      const radiusPx = (sizePx * Math.max(0.25, zoom)) / 2 + 16;
      const distPx = Math.hypot((pos.x - wx) * pxPerWorldX, (pos.y - wy) * pxPerWorldY);
      if (distPx <= radiusPx && distPx < bestDist) {
        bestDist = distPx;
        hitId = item.id;
      }
    }

    if (hitId) {
      const hitPos = livePositions.get(hitId);
      return {
        wx: hitPos?.x ?? wx,
        wy: hitPos?.y ?? wy,
        hitId
      };
    }

    return { wx, wy, hitId: '' };
  };

  const handleStartManualLink = (e, item, pos) => {
    if (!canActuallyEdit) return;
    e.stopPropagation();
    e.preventDefault();
    setBgPopoverOpen(false);
    setSelectedEdgePopup(null);
    setOpenShapeMenuNodeId('');
    setOpenIconMenuNodeId('');
    setClickLinkSourceId('');

    const hit = getWorldCoordsAndHit(e.clientX, e.clientY, item.id);
    const startX = pos?.x ?? hit?.wx ?? WORLD_WIDTH / 2;
    const startY = pos?.y ?? hit?.wy ?? WORLD_HEIGHT / 2;
    manualLinkRef.current = {
      sourceId: item.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      moved: false
    };
    setManualLinkState({
      sourceId: item.id,
      targetX: hit?.wx ?? startX,
      targetY: hit?.wy ?? startY,
      hoverTargetId: ''
    });
  };

  const handleNodePointerDown = (e, item) => {
    e.stopPropagation();
    setBgPopoverOpen(false);
    setSelectedEdgePopup(null);

    if (clickLinkSourceId && canActuallyEdit) {
      if (clickLinkSourceId === item.id) {
        setClickLinkSourceId('');
        setManualLinkState(null);
      } else {
        const srcId = clickLinkSourceId;
        setClickLinkSourceId('');
        setManualLinkState(null);
        onCreateQuickLink(srcId, item.id);
      }
      return;
    }

    if (openShapeMenuNodeId && openShapeMenuNodeId !== item.id) {
      setOpenShapeMenuNodeId('');
    }
    if (openIconMenuNodeId && openIconMenuNodeId !== item.id) {
      setOpenIconMenuNodeId('');
    }

    const node = nodesRef.current.get(item.id);
    const livePos = livePositions.get(item.id);
    dragRef.current = {
      id: item.id,
      canDrag: canActuallyEdit && Boolean(node),
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: livePos?.x ?? node?.x ?? WORLD_WIDTH / 2,
      origY: livePos?.y ?? node?.y ?? WORLD_HEIGHT / 2,
      moved: false
    };
    if (containerRef.current?.setPointerCapture && e.pointerId != null) {
      try {
        containerRef.current.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported for this event source
      }
    }
  };

  const handleCanvasPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    setBgPopoverOpen(false);
    setSelectedEdgePopup(null);
    setActiveActionsNodeId('');
    setOpenShapeMenuNodeId('');
    setOpenIconMenuNodeId('');
    if (clickLinkSourceId) {
      setClickLinkSourceId('');
      setManualLinkState(null);
    }
    panDragRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
      moved: false
    };
    if (e.currentTarget?.setPointerCapture && e.pointerId != null) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported
      }
    }
  };

  const handlePointerMove = (e) => {
    if (manualLinkRef.current) {
      const linkInfo = manualLinkRef.current;
      if (Math.hypot(e.clientX - linkInfo.startClientX, e.clientY - linkInfo.startClientY) > 8) {
        linkInfo.moved = true;
      }
      const hit = getWorldCoordsAndHit(e.clientX, e.clientY, linkInfo.sourceId);
      if (hit) {
        setManualLinkState({
          sourceId: linkInfo.sourceId,
          targetX: hit.wx,
          targetY: hit.wy,
          hoverTargetId: hit.hitId
        });
      }
      return;
    }

    if (clickLinkSourceId) {
      const hit = getWorldCoordsAndHit(e.clientX, e.clientY, clickLinkSourceId);
      if (hit) {
        setManualLinkState({
          sourceId: clickLinkSourceId,
          targetX: hit.wx,
          targetY: hit.wy,
          hoverTargetId: hit.hitId
        });
      }
      return;
    }

    if (dragRef.current) {
      const dragId = dragRef.current.id;
      const distMoved = Math.hypot(
        e.clientX - dragRef.current.startClientX,
        e.clientY - dragRef.current.startClientY
      );
      if (distMoved > 4) {
        if (!dragRef.current.moved) {
          dragRef.current.moved = true;
          if (dragRef.current.canDrag) {
            setDraggingId(dragId);
          }
        }
        if (openShapeMenuNodeId) setOpenShapeMenuNodeId('');
        if (openIconMenuNodeId) setOpenIconMenuNodeId('');
      }
      if (!dragRef.current.moved || !dragRef.current.canDrag) return;
      const safeZoom = Math.max(0.05, zoom);
      const rect = containerRef.current?.getBoundingClientRect();
      const scaleX = rect?.width ? WORLD_WIDTH / rect.width : 1;
      const scaleY = rect?.height ? WORLD_HEIGHT / rect.height : 1;
      const dx = ((e.clientX - dragRef.current.startClientX) / safeZoom) * scaleX;
      const dy = ((e.clientY - dragRef.current.startClientY) / safeZoom) * scaleY;
      const node = nodesRef.current.get(dragId);
      if (node) {
        node.x = Math.max(60, Math.min(WORLD_WIDTH - 60, dragRef.current.origX + dx));
        node.y = Math.max(60, Math.min(WORLD_HEIGHT - 60, dragRef.current.origY + dy));
        node.pinned = true;
        const nextNode = { ...node };
        setNodeMapState((prev) => ({ ...prev, [dragId]: nextNode }));
      }
      return;
    }

    if (panDragRef.current) {
      const dx = e.clientX - panDragRef.current.startClientX;
      const dy = e.clientY - panDragRef.current.startClientY;
      if (Math.hypot(dx, dy) > 4) {
        panDragRef.current.moved = true;
      }
      setPan({
        x: panDragRef.current.origPanX + dx,
        y: panDragRef.current.origPanY + dy
      });
    }
  };

  const handlePointerUp = async (e) => {
    if (containerRef.current?.releasePointerCapture && e?.pointerId != null) {
      try {
        if (containerRef.current.hasPointerCapture?.(e.pointerId)) {
          containerRef.current.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore if pointer was already released
      }
    }
    if (manualLinkRef.current) {
      const linkInfo = manualLinkRef.current;
      manualLinkRef.current = null;
      const hit = getWorldCoordsAndHit(e.clientX, e.clientY, linkInfo.sourceId);

      if (hit?.hitId && hit.hitId !== linkInfo.sourceId) {
        setManualLinkState(null);
        setClickLinkSourceId('');
        await onCreateQuickLink(linkInfo.sourceId, hit.hitId);
      } else if (!linkInfo.moved) {
        // Пользователь кликнул по иконке связи без перетаскивания — ведём линию за курсором до клика по цели
        setClickLinkSourceId(linkInfo.sourceId);
        if (hit) {
          setManualLinkState({
            sourceId: linkInfo.sourceId,
            targetX: hit.wx,
            targetY: hit.wy,
            hoverTargetId: ''
          });
        }
      } else {
        setManualLinkState(null);
        setClickLinkSourceId('');
      }
      return;
    }

    if (dragRef.current) {
      const { id, moved, canDrag } = dragRef.current;
      dragRef.current = null;
      setDraggingId('');
      if (!moved) {
        if (openShapeMenuNodeId && openShapeMenuNodeId !== id) {
          setOpenShapeMenuNodeId('');
        }
        if (openIconMenuNodeId && openIconMenuNodeId !== id) {
          setOpenIconMenuNodeId('');
        }
        setFrozenNode({ id, t: timeSec });
        setActiveActionsNodeId(canActuallyEdit ? id : '');
        onSelectEntry(id);
      } else if (canDrag) {
        setFrozenNode({ id, t: timeSec });
      }
      return;
    }

    if (panDragRef.current) {
      const wasMoved = panDragRef.current.moved;
      panDragRef.current = null;
      if (!wasMoved) {
        setHoveredId('');
        setFrozenNode(null);
        setActiveActionsNodeId('');
        onClearSelection?.();
      }
    }
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onNativeWheel = (e) => {
      if (e.target instanceof Element && e.target.closest('[data-atlas-overlay="true"]')) {
        return;
      }
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.1 : -0.1;
      setZoom((prev) =>
        Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((prev + delta).toFixed(2))))
      );
    };
    el.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => el.removeEventListener('wheel', onNativeWheel);
  }, []);

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const visualZoom = Math.max(0.03, zoom);

  // Вычисляем геометрию кривых линий один раз для SVG и HTML-подписей связей
  const edgeGeometries = useMemo(() => {
    return edges
      .map((edge, idx) => {
        const posA = livePositions.get(edge.a);
        const posB = livePositions.get(edge.b);
        if (!posA || !posB) return null;

        const isHighlighted = focusId && (edge.a === focusId || edge.b === focusId);
        const isDimmed = Boolean(focusId) && !isHighlighted;

        const mx = (posA.x + posB.x) / 2;
        const my = (posA.y + posB.y) / 2;
        const dx = posB.x - posA.x;
        const dy = posB.y - posA.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;

        const wave = Math.sin(timeSec * 1.1 + idx * 1.7) * 14;
        const cx = mx + nx * (18 + wave);
        const cy = my + ny * (18 + wave);

        const midCurveX = (posA.x + 2 * cx + posB.x) / 4;
        const midCurveY = (posA.y + 2 * cy + posB.y) / 4;

        return {
          ...edge,
          posA,
          posB,
          pathD: `M ${posA.x} ${posA.y} Q ${cx} ${cy} ${posB.x} ${posB.y}`,
          midLeftPct: (midCurveX / WORLD_WIDTH) * 100,
          midTopPct: (midCurveY / WORLD_HEIGHT) * 100,
          isHighlighted,
          isDimmed
        };
      })
      .filter(Boolean);
  }, [edges, livePositions, focusId, timeSec]);

  const activeManualLinkSourcePos = manualLinkState
    ? livePositions.get(manualLinkState.sourceId)
    : null;

  return (
    <div className="bg-slate-950/90 border border-amber-500/30 rounded-2xl overflow-hidden shadow-2xl flex flex-col">
      {/* Интерактивный холст Атласа */}
      <div
        ref={containerRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        style={{ touchAction: 'none' }}
        className={`relative w-full h-[560px] sm:h-[760px] lg:h-[82dvh] min-h-[580px] overflow-hidden select-none touch-none bg-[radial-gradient(circle_at_center,_rgba(245,158,11,0.08)_0%,_rgba(15,23,42,0.96)_62%,_rgba(2,6,23,1)_100%)] ${
          manualLinkState
            ? 'cursor-crosshair'
            : 'cursor-grab active:cursor-grabbing'
        }`}
      >
        {/* Пользовательский фон с настройкой размера и блюра */}
        {effectiveBgImage && (
          <div className="absolute inset-0 overflow-hidden pointer-events-none flex items-center justify-center">
            <img
              src={effectiveBgImage}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="w-full h-full object-cover select-none transition-transform duration-75"
              style={{
                transform: `scale(${effectiveBgSize / 100})`,
                filter: effectiveBgBlur > 0 ? `blur(${effectiveBgBlur}px)` : undefined
              }}
            />
            <div className="absolute inset-0 bg-slate-950/35" />
          </div>
        )}

        {/* Декоративные орбиты атласа */}
        <div
          className="absolute inset-0 pointer-events-none opacity-25"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(251, 191, 36, 0.25) 1px, transparent 0)',
            backgroundSize: '36px 36px'
          }}
        />

        <div
          ref={worldLayerRef}
          className="absolute inset-0 origin-center"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${visualZoom})`
          }}
        >
          {/* SVG-слой со сплошными и заметными соединительными линиями */}
          <svg
            viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
            preserveAspectRatio="none"
            className="w-full h-full overflow-visible pointer-events-none"
          >
            <defs>
              <filter id="atlas-line-glow" x="-25%" y="-25%" width="150%" height="150%">
                <feGaussianBlur stdDeviation="3.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {edgeGeometries.map((edge) => {
              const resolvedStyle = edge.edgeStyle
                ? ATLAS_EDGE_STYLES.find((s) => s.id === edge.edgeStyle) || edgeStyleObj
                : edgeStyleObj;
              const resolvedColor = edge.edgeColor
                ? resolveAtlasEdgeColor(edge.edgeColor)
                : edgeColorObj;
              const isSelectedEdge = selectedEdgePopup?.edgeId === edge.id;
              const canEditEdge = Boolean(isDM && onUpdateLinkStyle);

              const handleEdgeSelect = (e) => {
                if (!canEditEdge) return;
                e.stopPropagation();
                e.preventDefault();
                setBgPopoverOpen(false);
                setOpenShapeMenuNodeId('');
                setOpenIconMenuNodeId('');
                const rect = containerRef.current?.getBoundingClientRect();
                const localX = rect ? e.clientX - rect.left : 200;
                const localY = rect ? e.clientY - rect.top : 200;
                const containerW = rect?.width || 800;
                const containerH = rect?.height || 600;
                setSelectedEdgePopup((prev) =>
                  prev?.edgeId === edge.id
                    ? null
                    : {
                        edgeId: edge.id,
                        a: edge.a,
                        b: edge.b,
                        x: localX,
                        y: localY,
                        containerW,
                        containerH
                      }
                );
              };

              return (
                <g key={edge.id} style={{ opacity: edge.isDimmed && !isSelectedEdge ? 0.35 : 1 }}>
                  {/* Мягкое внешнее свечение линии */}
                  <path
                    d={edge.pathD}
                    fill="none"
                    stroke={
                      isSelectedEdge || edge.isHighlighted
                        ? resolvedColor.highlight
                        : resolvedColor.glow
                    }
                    strokeWidth={isSelectedEdge ? 9 : edge.isHighlighted ? 7.5 : 4.8}
                    strokeOpacity={isSelectedEdge ? 0.45 : edge.isHighlighted ? 0.38 : 0.18}
                    strokeDasharray={resolvedStyle.dashArray}
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                  {/* Настраиваемая линия связи */}
                  <path
                    d={edge.pathD}
                    fill="none"
                    stroke={
                      isSelectedEdge || edge.isHighlighted
                        ? resolvedColor.highlight
                        : resolvedColor.stroke
                    }
                    strokeWidth={isSelectedEdge ? 4 : edge.isHighlighted ? 3.5 : 2.3}
                    strokeOpacity={isSelectedEdge || edge.isHighlighted ? 0.98 : 0.82}
                    strokeDasharray={resolvedStyle.dashArray}
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                    filter={isSelectedEdge || edge.isHighlighted ? 'url(#atlas-line-glow)' : undefined}
                  />
                  {/* Широкая невидимая зона клика для удобного редактирования линии */}
                  {canEditEdge && (
                    <path
                      d={edge.pathD}
                      fill="none"
                      stroke="transparent"
                      strokeWidth={18}
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                      style={{ pointerEvents: 'stroke' }}
                      className="cursor-pointer"
                      onPointerDown={handleEdgeSelect}
                    />
                  )}
                </g>
              );
            })}

            {/* Временная линия при ручном проведении связи к другой записи */}
            {manualLinkState && activeManualLinkSourcePos && (
              <g>
                <line
                  x1={activeManualLinkSourcePos.x}
                  y1={activeManualLinkSourcePos.y}
                  x2={manualLinkState.targetX}
                  y2={manualLinkState.targetY}
                  stroke="#f59e0b"
                  strokeWidth={7}
                  strokeOpacity={0.35}
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
                <line
                  x1={activeManualLinkSourcePos.x}
                  y1={activeManualLinkSourcePos.y}
                  x2={manualLinkState.targetX}
                  y2={manualLinkState.targetY}
                  stroke="#fef08a"
                  strokeWidth={3.2}
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  filter="url(#atlas-line-glow)"
                />
                <circle
                  cx={manualLinkState.targetX}
                  cy={manualLinkState.targetY}
                  r={manualLinkState.hoverTargetId ? 9 : 5}
                  fill={manualLinkState.hoverTargetId ? '#fde047' : '#fbbf24'}
                  fillOpacity={0.9}
                />
              </g>
            )}
          </svg>

          {/* Подписи связей в HTML-слое, чтобы текст не искажался при любом размере окна */}
          <div className="absolute inset-0 pointer-events-none">
            {edgeGeometries.map((edge) => {
              if (!edge.label) return null;
              return (
                <div
                  key={`label_${edge.id}`}
                  style={{
                    left: `${edge.midLeftPct}%`,
                    top: `${edge.midTopPct}%`,
                    transform: 'translate(-50%, -50%)',
                    opacity: edge.isDimmed ? 0.25 : 1
                  }}
                  className={`absolute px-2 py-0.5 rounded-md text-[10px] font-semibold max-w-[140px] truncate transition-opacity ${
                    edge.isHighlighted
                      ? 'bg-slate-950/95 border border-amber-400 text-amber-200 shadow-lg shadow-amber-500/20'
                      : 'bg-slate-950/85 border border-amber-500/45 text-amber-200/90'
                  }`}
                >
                  {edge.label}
                </div>
              );
            })}
          </div>

          {/* Плавающие узлы записей выбранной формы + всплывающие кнопки «Связать» и «Форма» */}
          <div className="absolute inset-0 pointer-events-none">
            {entries.map((item) => {
              const pos = livePositions.get(item.id);
              if (!pos) return null;

              const catMeta = getLoreCategoryMeta(item.category);
              const degree = degreeMap.get(item.id) || 0;
              const isMajor = Boolean(item.isMain) || degree >= 3;
              const isSelected = selectedEntryId === item.id;
              const isManualLinkSource = manualLinkState?.sourceId === item.id;
              const isManualLinkTarget = manualLinkState?.hoverTargetId === item.id;
              const isNeighbor = focusNeighbors.has(item.id);
              const isHighlightedNeighbor =
                Boolean(focusId) && isNeighbor && item.id !== focusId && !manualLinkState;

              const shapeObj =
                ATLAS_NODE_SHAPES.find((s) => s.id === (item.atlasShape || 'circle')) ||
                ATLAS_NODE_SHAPES[0];

              const sizePx = item.isMain ? 76 : isMajor ? 64 : 52;
              const baseLeftPct = ((pos.bx ?? pos.x) / WORLD_WIDTH) * 100;
              const baseTopPct = ((pos.by ?? pos.y) / WORLD_HEIGHT) * 100;
              const floatPxX = pos.fx || 0;
              const floatPxY = pos.fy || 0;
              const flyoutToLeft = pos.x > WORLD_WIDTH * 0.66;
              const iconFlyoutBelow = pos.y < 235;
              const iconFlyoutAlign =
                pos.x < 200
                  ? 'left-0'
                  : pos.x > WORLD_WIDTH - 200
                  ? 'right-0'
                  : 'left-1/2 -translate-x-1/2';
              const showNodeActions =
                activeActionsNodeId === item.id &&
                isSelected &&
                canActuallyEdit &&
                !manualLinkState;
              const isShapeFlyoutOpen =
                openShapeMenuNodeId === item.id &&
                activeActionsNodeId === item.id &&
                isSelected &&
                canActuallyEdit;
              const isIconFlyoutOpen =
                openIconMenuNodeId === item.id &&
                activeActionsNodeId === item.id &&
                isSelected &&
                canActuallyEdit;

              const showArchiveImage =
                item.atlasIcon === ATLAS_ARCHIVE_IMAGE_ICON_ID && Boolean(item.image);
              const NodeFallbackIcon = getAtlasEntryIconComponent(
                item.atlasIcon,
                item.category
              );

              const glowColor = isManualLinkTarget
                ? 'rgba(254, 240, 138, 0.42)'
                : isManualLinkSource || isSelected || isHighlightedNeighbor
                ? 'rgba(251, 191, 36, 0.36)'
                : `rgba(${catMeta.glowRgb}, ${item.isMain ? 0.3 : 0.22})`;

              const glowMidColor = isManualLinkTarget
                ? 'rgba(254, 240, 138, 0.16)'
                : isManualLinkSource || isSelected || isHighlightedNeighbor
                ? 'rgba(251, 191, 36, 0.13)'
                : `rgba(${catMeta.glowRgb}, 0.08)`;

              const ringClass = isManualLinkTarget
                ? 'border-amber-200 ring-4 ring-amber-300/75 shadow-xl shadow-amber-400/50'
                : isManualLinkSource
                ? 'border-amber-300 ring-4 ring-amber-400/55 shadow-lg shadow-amber-500/40'
                : isSelected
                ? 'border-amber-400 ring-4 ring-amber-500/35 shadow-xl shadow-amber-500/30'
                : isHighlightedNeighbor
                ? 'border-amber-300 ring-2 ring-amber-400/55 shadow-lg shadow-amber-500/25'
                : catMeta.ringClass;

              const polyStrokeColor = isManualLinkTarget
                ? '#fef08a'
                : isManualLinkSource || isSelected || isHighlightedNeighbor
                ? '#fbbf24'
                : catMeta.strokeHex;

              return (
                <div
                  key={item.id}
                  onPointerDown={(e) => handleNodePointerDown(e, item)}
                  onMouseEnter={() => setHoveredId(item.id)}
                  onMouseLeave={() => setHoveredId('')}
                  style={{
                    left: `${baseLeftPct}%`,
                    top: `${baseTopPct}%`,
                    transform: `translate3d(calc(-50% + ${floatPxX.toFixed(2)}px), calc(-50% + ${floatPxY.toFixed(2)}px), 0)`,
                    willChange: atlasFloating ? 'transform' : 'auto',
                    opacity: isDM && item.hiddenForPlayers ? 0.54 : 1,
                    zIndex:
                      isShapeFlyoutOpen || isIconFlyoutOpen
                        ? 40
                        : isSelected || isManualLinkTarget || isHighlightedNeighbor
                        ? 30
                        : 10
                  }}
                  className="absolute pointer-events-auto cursor-pointer flex items-center justify-center group transition-opacity duration-200"
                >
                  <div className="relative flex items-center justify-center">
                    {/* Лёгкое фоновое свечение за каждой иконкой записи */}
                    <div
                      aria-hidden="true"
                      style={{
                        width: `${Math.round(sizePx * 1.75)}px`,
                        height: `${Math.round(sizePx * 1.75)}px`,
                        background: `radial-gradient(circle, ${glowColor} 0%, ${glowMidColor} 45%, transparent 74%)`
                      }}
                      className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none transition-transform duration-200 group-hover:scale-110"
                    />

                    {/* Всплывающая кнопка «Связать» слева от выбранной записи */}
                    {showNodeActions && (
                      <button
                        type="button"
                        onPointerDown={(e) => handleStartManualLink(e, item, pos)}
                        onClick={(e) => e.stopPropagation()}
                        className="absolute -left-9 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-slate-900/95 hover:bg-amber-500/30 border border-amber-400/70 hover:border-amber-400 text-amber-300 hover:text-amber-200 flex items-center justify-center shadow-lg transition-all hover:scale-110 z-20 cursor-crosshair"
                        title="Зажмите и проведите линию к другой записи (или нажмите и выберите цель)"
                      >
                        <Link2 className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {/* Всплывающая кнопка «Иконка» сверху */}
                    {showNodeActions && onUpdateEntryIcon && (
                      <div
                        className="absolute -top-9 left-1/2 -translate-x-1/2 z-30"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenShapeMenuNodeId('');
                            setOpenIconMenuNodeId((prev) =>
                              prev === item.id ? '' : item.id
                            );
                          }}
                          className={`w-7 h-7 rounded-full border flex items-center justify-center shadow-lg transition-all hover:scale-110 ${
                            isIconFlyoutOpen
                              ? 'bg-amber-500/30 border-amber-400 text-amber-200 scale-110'
                              : 'bg-slate-900/95 hover:bg-amber-500/30 border-amber-400/70 hover:border-amber-400 text-amber-300 hover:text-amber-200'
                          }`}
                          title="Выбрать иконку записи"
                        >
                          <NodeFallbackIcon className="w-3.5 h-3.5" />
                        </button>

                        {isIconFlyoutOpen && (
                          <div
                            data-atlas-overlay="true"
                            onPointerDown={(e) => e.stopPropagation()}
                            className={`absolute ${
                              iconFlyoutBelow ? 'top-full mt-2' : 'bottom-full mb-2'
                            } ${iconFlyoutAlign} w-64 bg-slate-900/95 backdrop-blur-xl border border-amber-500/45 rounded-2xl p-2.5 shadow-2xl z-50 space-y-2`}
                          >
                            <div className="flex items-center justify-between px-0.5">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300/90">
                                Иконка записи
                              </span>
                              <button
                                type="button"
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  await onUpdateEntryIcon(item.id, '');
                                  setOpenIconMenuNodeId('');
                                }}
                                className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold border transition-colors ${
                                  !item.atlasIcon
                                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                                    : 'bg-slate-950/80 border-slate-700 text-slate-300 hover:border-amber-500/40 hover:text-amber-300'
                                }`}
                                title="Иконка по категории записи"
                              >
                                Авто
                              </button>
                            </div>
                            <div className="grid grid-cols-6 gap-1">
                              <button
                                type="button"
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  await onUpdateEntryIcon(item.id, ATLAS_ARCHIVE_IMAGE_ICON_ID);
                                  setOpenIconMenuNodeId('');
                                }}
                                title={
                                  item.image
                                    ? 'Картинка архива'
                                    : 'Картинка архива (добавьте фото в запись)'
                                }
                                className={`h-8 rounded-xl border flex items-center justify-center overflow-hidden transition-all ${
                                  item.atlasIcon === ATLAS_ARCHIVE_IMAGE_ICON_ID
                                    ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                                    : 'bg-slate-950/90 border-slate-800 text-slate-300 hover:border-amber-500/50 hover:text-amber-300'
                                }`}
                              >
                                {item.image ? (
                                  <img
                                    src={item.image}
                                    alt="Картинка архива"
                                    style={getLoreImageStyle(item)}
                                    className={`w-full h-full ${getLoreImageFitClass(item)}`}
                                  />
                                ) : (
                                  <ImageIcon className="w-4 h-4" />
                                )}
                              </button>
                              {ATLAS_ENTRY_ICONS.map(({ id: iconId, label, Icon }) => {
                                const active = item.atlasIcon === iconId;
                                return (
                                  <button
                                    key={iconId}
                                    type="button"
                                    onClick={async (e) => {
                                      e.stopPropagation();
                                      await onUpdateEntryIcon(item.id, iconId);
                                      setOpenIconMenuNodeId('');
                                    }}
                                    title={label}
                                    className={`h-8 rounded-xl border flex items-center justify-center transition-all ${
                                      active
                                        ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                                        : 'bg-slate-950/90 border-slate-800 text-slate-300 hover:border-amber-500/50 hover:text-amber-300'
                                    }`}
                                  >
                                    <Icon className="w-4 h-4" />
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Всплывающая кнопка «Форма» справа от выбранной записи + выплывающий в сторону список форм */}
                    {showNodeActions && onUpdateEntryShape && (
                      <div
                        className="absolute -right-9 top-1/2 -translate-y-1/2 z-30"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenIconMenuNodeId('');
                            setOpenShapeMenuNodeId((prev) =>
                              prev === item.id ? '' : item.id
                            );
                          }}
                          className={`w-7 h-7 rounded-full border flex items-center justify-center shadow-lg transition-all hover:scale-110 ${
                            isShapeFlyoutOpen
                              ? 'bg-amber-500/30 border-amber-400 text-amber-200 scale-110'
                              : 'bg-slate-900/95 hover:bg-amber-500/30 border-amber-400/70 hover:border-amber-400 text-amber-300 hover:text-amber-200'
                          }`}
                          title="Выбрать форму записи на атласе"
                        >
                          <AtlasShapePreviewIcon
                            shapeId={item.atlasShape || 'circle'}
                            className="w-3.5 h-3.5"
                          />
                        </button>

                        {isShapeFlyoutOpen && (
                          <div
                            data-atlas-overlay="true"
                            onPointerDown={(e) => e.stopPropagation()}
                            className={`absolute top-1/2 -translate-y-1/2 ${
                              flyoutToLeft ? 'right-full mr-2' : 'left-full ml-2'
                            } w-52 bg-slate-900/95 backdrop-blur-xl border border-amber-500/45 rounded-2xl p-2 shadow-2xl z-50 space-y-1.5`}
                          >
                            <div className="px-1 text-[10px] font-bold uppercase tracking-wider text-amber-300/90">
                              Форма записи
                            </div>
                            <div className="grid grid-cols-2 gap-1">
                              {ATLAS_NODE_SHAPES.map((shape) => {
                                const active = (item.atlasShape || 'circle') === shape.id;
                                return (
                                  <button
                                    key={shape.id}
                                    type="button"
                                    onClick={async (e) => {
                                      e.stopPropagation();
                                      await onUpdateEntryShape(item.id, shape.id);
                                      setOpenShapeMenuNodeId('');
                                    }}
                                    className={`px-2 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 transition-all ${
                                      active
                                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                                        : 'bg-slate-950/90 border-slate-800 text-slate-300 hover:border-slate-700'
                                    }`}
                                  >
                                    <AtlasShapePreviewIcon
                                      shapeId={shape.id}
                                      className={`w-3.5 h-3.5 shrink-0 ${
                                        active ? 'text-amber-300' : 'text-slate-400'
                                      }`}
                                    />
                                    <span className="truncate">{shape.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Сам узел выбранной формы */}
                    <div
                      style={{
                        width: `${sizePx}px`,
                        height: `${sizePx}px`,
                        filter: shapeObj.clipPath
                          ? isManualLinkTarget
                            ? 'drop-shadow(0 0 14px rgba(254,240,138,0.8))'
                            : isManualLinkSource || isSelected
                            ? 'drop-shadow(0 0 10px rgba(245,158,11,0.55))'
                            : 'drop-shadow(0 6px 12px rgba(2,6,23,0.7))'
                          : undefined
                      }}
                      className={`relative z-10 transition-transform duration-150 ${
                        isManualLinkTarget ? 'scale-110' : 'group-hover:scale-105'
                      }`}
                    >
                      {shapeObj.clipPath ? (
                        <>
                          <div
                            style={{ clipPath: shapeObj.clipPath }}
                            className="w-full h-full bg-slate-900 overflow-hidden flex items-center justify-center"
                          >
                            {showArchiveImage ? (
                              <img
                                src={item.image}
                                alt={item.name}
                                draggable={false}
                                style={getLoreImageStyle(item)}
                                className={`w-full h-full ${getLoreImageFitClass(item)} select-none`}
                              />
                            ) : (
                              <NodeFallbackIcon
                                className={`${isMajor ? 'w-7 h-7' : 'w-5 h-5'} ${catMeta.textClass}`}
                              />
                            )}
                          </div>
                          <svg
                            viewBox="0 0 100 100"
                            className="absolute inset-0 w-full h-full pointer-events-none"
                            aria-hidden="true"
                          >
                            {(isSelected || isManualLinkSource || isManualLinkTarget) && (
                              <polygon
                                points={shapeObj.svgPoints}
                                fill="none"
                                stroke="#fbbf24"
                                strokeOpacity="0.4"
                                strokeWidth="8"
                                strokeLinejoin="round"
                              />
                            )}
                            <polygon
                              points={shapeObj.svgPoints}
                              fill="none"
                              stroke={polyStrokeColor}
                              strokeWidth={
                                isSelected || isManualLinkSource || isManualLinkTarget ? 4.5 : 3.2
                              }
                              strokeLinejoin="round"
                            />
                          </svg>
                        </>
                      ) : (
                        <div
                          style={{ borderRadius: shapeObj.borderRadius }}
                          className={`w-full h-full border-2 bg-slate-900 overflow-hidden flex items-center justify-center shadow-lg ${ringClass}`}
                        >
                          {showArchiveImage ? (
                            <img
                              src={item.image}
                              alt={item.name}
                              draggable={false}
                              style={getLoreImageStyle(item)}
                              className={`w-full h-full ${getLoreImageFitClass(item)} select-none`}
                            />
                          ) : (
                            <NodeFallbackIcon
                              className={`${isMajor ? 'w-7 h-7' : 'w-5 h-5'} ${catMeta.textClass}`}
                            />
                          )}
                        </div>
                      )}
                    </div>
                    {isDM && item.hiddenForPlayers && (
                      <span
                        title={t('atlas.hiddenFromPlayers', 'Скрыто от игроков')}
                        className="absolute -top-1.5 -left-1.5 z-30 w-5 h-5 rounded-full bg-slate-950/90 border border-amber-400/75 text-amber-300 flex items-center justify-center shadow pointer-events-none"
                      >
                        <EyeOff className="w-3 h-3" />
                      </span>
                    )}
                  </div>

                  <div
                    className={`absolute top-full mt-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-md text-center max-w-[130px] truncate transition-colors pointer-events-none ${
                      isSelected
                        ? 'bg-amber-500 text-slate-950 font-bold text-[10px] shadow'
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

        {entries.length === 0 && allEntries.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 px-4">
            <div className="bg-slate-950/75 backdrop-blur-md border border-amber-500/25 rounded-2xl px-5 py-3 text-center shadow-xl">
              <p className="text-xs sm:text-sm font-semibold text-slate-300">
                {t('atlas.emptyState', 'В летописи пока нет записей для отображения на атласе')}
              </p>
            </div>
          </div>
        )}

        {/* Верхний центр: закреплённый поиск по хронике с мягким свечением на фоне */}
        {onSearchChange && (
          <div
            data-atlas-overlay="true"
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 z-20 w-52 sm:w-72 max-w-[calc(100%-6.5rem)]"
          >
            <div
              aria-hidden="true"
              className="absolute -inset-2 rounded-2xl bg-amber-400/20 blur-xl opacity-85 pointer-events-none"
            />
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-amber-300/80 absolute left-3 pointer-events-none" />
              <input
                type="text"
                placeholder={t('atlas.searchPlaceholder', 'Поиск по хронике...')}
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="w-full pl-8 pr-8 py-1.5 rounded-xl bg-slate-950/85 backdrop-blur-md border border-amber-500/35 text-xs text-slate-100 placeholder:text-slate-400 shadow-[0_0_24px_rgba(245,158,11,0.18)] focus:outline-none focus:border-amber-400 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  title={t('atlas.clearSearch', 'Очистить поиск')}
                  aria-label={t('atlas.clearSearch', 'Очистить поиск')}
                  className="absolute right-2 p-0.5 rounded-md text-slate-400 hover:text-amber-300 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Нижний центр: прозрачный кликабельный сортировщик по категориям (совмещён с подсказками) + латинский девиз */}
        <div
          data-atlas-overlay="true"
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-14 sm:bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1 max-w-[calc(100%-1.5rem)]"
        >
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 sm:gap-x-3.5 gap-y-1">
            {[
              {
                id: 'all',
                label: t('lore.all', 'Все'),
                dotClass: 'bg-gradient-to-br from-sky-400 via-amber-400 to-emerald-400',
                activeTextClass: 'text-white'
              },
              ...LORE_CATEGORIES.map((c) => ({
                id: c.id,
                label: t(`loreCat.${c.id}.pluralLabel`, c.pluralLabel),
                dotClass: c.dotClass,
                activeTextClass: c.activeTextClass
              })),
              {
                id: 'main',
                label: t('lore.mainEntries', 'Главные записи'),
                isStar: true,
                activeTextClass: 'text-amber-300'
              }
            ].map((cat) => {
              const isActive = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onCategoryFilterChange?.(cat.id)}
                  className={`px-1 py-0.5 bg-transparent flex items-center gap-1.5 text-[11px] font-semibold transition-colors drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] ${
                    isActive
                      ? `${cat.activeTextClass} opacity-100`
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {cat.isStar ? (
                    <Star
                      className={`w-2.5 h-2.5 fill-amber-400 text-amber-400 shrink-0 ${
                        isActive ? 'opacity-100' : 'opacity-80'
                      }`}
                    />
                  ) : (
                    <span
                      className={`w-2 h-2 rounded-full inline-block shrink-0 shadow-sm ${
                        cat.dotClass
                      } ${isActive ? 'ring-1 ring-white/45 opacity-100' : 'opacity-80'}`}
                    />
                  )}
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
          <p className="text-xs sm:text-sm font-serif uppercase tracking-wider text-slate-300/80 text-center pointer-events-none select-none drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
            VERBA VOLANT, SCRIPTA MANENT
          </p>
        </div>

        {/* Слот инспектора выбранной записи поверх атласа */}
        {fullscreenInspector}

        {/* Панель зума и выплывающее редактирование атласа в левом нижнем углу */}
        <div
          data-atlas-overlay="true"
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="ud-zoom-bar absolute bottom-3 left-3 z-30 flex items-center gap-1 bg-slate-900/95 border border-slate-700/90 p-1 rounded-xl shadow-lg"
        >
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.max(MIN_ZOOM, Number((z - 0.1).toFixed(2))))
            }
            className="ud-zoom-btn p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-amber-400 transition-colors"
            title={t('atlas.zoomOut', 'Отдалить')}
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="ud-zoom-value px-1.5 font-mono text-[11px] font-bold text-slate-200 min-w-[44px] text-center tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.min(MAX_ZOOM, Number((z + 0.1).toFixed(2))))
            }
            className="ud-zoom-btn p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-amber-400 transition-colors"
            title={t('atlas.zoomIn', 'Приблизить')}
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <div className="ud-zoom-divider w-px h-4 bg-slate-800 mx-0.5" />
          <button
            type="button"
            onClick={handleResetView}
            className="ud-zoom-btn p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-amber-400 active:bg-amber-500/20 active:text-amber-300 transition-colors"
            title={t('atlas.resetView', 'Сбросить масштаб и позицию')}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {isDM && onToggleEditMode && (
            <>
              <div className="ud-zoom-divider w-px h-4 bg-slate-800 mx-0.5" />
              <div className="relative flex items-center">
                <button
                  type="button"
                  data-active={isEditMode ? 'true' : 'false'}
                  onClick={() => {
                    setBgPopoverOpen(false);
                    setSelectedEdgePopup(null);
                    setOpenShapeMenuNodeId('');
                    setOpenIconMenuNodeId('');
                    if (isEditMode) {
                      setActiveActionsNodeId('');
                      setClickLinkSourceId('');
                      setManualLinkState(null);
                    }
                    onToggleEditMode();
                  }}
                  title={
                    isEditMode
                      ? t('atlas.editModeEnd', 'Завершить редактирование атласа')
                      : t('atlas.editModeStart', 'Режим редактирования атласа')
                  }
                  aria-label={t('atlas.editModeStart', 'Режим редактирования атласа')}
                  className={`ud-zoom-btn p-1.5 rounded-lg transition-colors ${
                    isEditMode
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'hover:bg-slate-800 text-amber-400 hover:text-amber-300'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>

                {canActuallyEdit && (onUpdateAtlasBg || onUpdateAtlasStyle) && (
                  <div className="ud-zoom-bar absolute bottom-full mb-2 right-0 flex items-center gap-1 bg-slate-900/95 backdrop-blur-xl border border-amber-500/40 p-1 rounded-xl shadow-2xl z-40">
                    {onUpdateAtlasBg && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedEdgePopup(null);
                          setBgPopoverOpen((prev) => !prev);
                        }}
                        className={`p-1.5 rounded-lg transition-colors ${
                          bgPopoverOpen
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'hover:bg-slate-800 text-amber-300'
                        }`}
                        title={t('atlas.bgBtnTip', 'Загрузить и настроить фоновую картинку атласа')}
                        aria-label={t('atlas.bgBtnTip', 'Загрузить и настроить фоновую картинку атласа')}
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {onUpdateAtlasBg && (
                      <button
                        type="button"
                        onClick={() => {
                          commitBgImmediate({ floating: !atlasFloating });
                        }}
                        className={`p-1.5 rounded-lg transition-colors flex items-center gap-1 text-[10px] font-semibold px-2 whitespace-nowrap ${
                          atlasFloating
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'hover:bg-slate-800 text-slate-300'
                        }`}
                        title={
                          atlasFloating
                            ? t('atlas.floatingTip', 'Режим записей: Плавающие (нажмите, чтобы сделать статичными)')
                            : t('atlas.staticTip', 'Режим записей: Статичные (нажмите, чтобы сделать плавающими)')
                        }
                        aria-label={
                          atlasFloating
                            ? t('atlas.makeStaticAria', 'Сделать записи статичными')
                            : t('atlas.makeFloatingAria', 'Сделать записи плавающими')
                        }
                        aria-pressed={atlasFloating}
                      >
                        {atlasFloating ? (
                          <>
                            <Waves className="w-3.5 h-3.5 shrink-0" />
                            <span>{t('atlas.floating', 'Плавающие')}</span>
                          </>
                        ) : (
                          <>
                            <Anchor className="w-3.5 h-3.5 shrink-0" />
                            <span>{t('atlas.static', 'Статичные')}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </>
          )}


          {canActuallyEdit && onUpdateAtlasBg && bgPopoverOpen && (
            <div className="absolute left-0 bottom-full mb-14 w-72 sm:w-80 max-w-[calc(100vw-2rem)] bg-slate-900/95 backdrop-blur-xl border border-amber-500/40 rounded-2xl p-3.5 shadow-2xl z-50 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5" /> {t('atlas.bgTitle', 'Фон атласа')}
                </span>
                <button
                  type="button"
                  onClick={() => setBgPopoverOpen(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <label className="flex-1 px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 hover:border-amber-500/50 text-xs font-semibold text-amber-300 flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {effectiveBgImage
                      ? t('atlas.bgChange', 'Сменить картинку')
                      : t('atlas.bgUpload', 'Загрузить картинку')}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleBgFileUpload}
                    className="hidden"
                  />
                </label>
                {effectiveBgImage && (
                  <button
                    type="button"
                    onClick={() =>
                      commitBgImmediate({ image: '', size: 100, blur: 0 })
                    }
                    className="p-2 rounded-xl bg-slate-950 hover:bg-rose-950/70 border border-slate-700 hover:border-rose-500/40 text-slate-400 hover:text-rose-300 transition-colors"
                    title={t('atlas.bgRemove', 'Убрать фон')}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <input
                type="text"
                placeholder={t('atlas.bgUrlPh', 'Или вставьте URL изображения...')}
                value={effectiveBgImage?.startsWith('data:') ? '' : effectiveBgImage || ''}
                onChange={(e) => scheduleBgCommit({ image: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />

              {effectiveBgImage && (
                <div className="space-y-2.5 pt-1 border-t border-slate-800/80 text-[11px]">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-300 font-semibold">{t('atlas.bgSize', 'Размер фона')}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-amber-300">
                          {Math.round(effectiveBgSize)}%
                        </span>
                        <button
                          type="button"
                          onClick={() => commitBgImmediate({ size: 100 })}
                          className="text-[10px] text-slate-400 hover:text-amber-300"
                        >
                          100%
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={25}
                      max={250}
                      step={5}
                      value={effectiveBgSize}
                      onChange={(e) =>
                        scheduleBgCommit({ size: parseInt(e.target.value, 10) })
                      }
                      className="w-full h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-300 font-semibold">{t('atlas.bgBlur', 'Размытие (блюр)')}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-amber-300">
                          {Math.round(effectiveBgBlur)} px
                        </span>
                        {effectiveBgBlur > 0 && (
                          <button
                            type="button"
                            onClick={() => commitBgImmediate({ blur: 0 })}
                            className="text-[10px] text-slate-400 hover:text-amber-300"
                          >
                            0 px
                          </button>
                        )}
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={24}
                      step={1}
                      value={effectiveBgBlur}
                      onChange={(e) =>
                        scheduleBgCommit({ blur: parseInt(e.target.value, 10) })
                      }
                      className="w-full h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {selectedEdgePopup && isDM && onUpdateLinkStyle && (() => {
          const activeEdge = edges.find((e) => e.id === selectedEdgePopup.edgeId);
          if (!activeEdge) return null;
          const entryA = allEntries.find((e) => e.id === activeEdge.a);
          const entryB = allEntries.find((e) => e.id === activeEdge.b);
          const resolvedEdgeStyle = activeEdge.edgeStyle
            ? ATLAS_EDGE_STYLES.find((s) => s.id === activeEdge.edgeStyle) || edgeStyleObj
            : edgeStyleObj;
          const resolvedEdgeColor = activeEdge.edgeColor
            ? resolveAtlasEdgeColor(activeEdge.edgeColor)
            : edgeColorObj;
          const hasCustom = Boolean(activeEdge.edgeStyle || activeEdge.edgeColor);
          const containerW = selectedEdgePopup.containerW || 800;
          const containerH = selectedEdgePopup.containerH || 600;
          const popupW = 288;
          const popupH = 340;
          const left = Math.max(12, Math.min(containerW - popupW - 12, selectedEdgePopup.x + 12));
          const top = Math.max(12, Math.min(containerH - popupH - 12, selectedEdgePopup.y - 24));

          return (
            <div
              data-atlas-overlay="true"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              style={{ left: `${left}px`, top: `${top}px`, width: `${popupW}px` }}
              className="absolute max-w-[calc(100vw-2rem)] bg-[#14100d]/96 backdrop-blur-xl border border-amber-400/50 rounded-2xl p-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.85)] z-50 space-y-3"
            >
              <div className="flex items-start justify-between gap-2 pb-2 border-b border-amber-500/20">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <Spline className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('atlas.edgeStyleTitle', 'Вид линии')}</span>
                  </div>
                  <div className="text-[10px] text-slate-400 truncate mt-0.5">
                    {entryA?.name || t('atlas.edgeEntryFallback', 'Запись')} ↔ {entryB?.name || t('atlas.edgeEntryFallback', 'Запись')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedEdgePopup(null)}
                  className="text-slate-400 hover:text-white cursor-pointer shrink-0"
                  aria-label={t('common.close', 'Закрыть')}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateLinkStyle(activeEdge.a, activeEdge.b, null)}
                  className={`px-2 py-1.5 rounded-lg border text-[10px] font-semibold transition-colors cursor-pointer ${
                    !hasCustom
                      ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                      : 'bg-slate-950/75 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t('atlas.edgeStyleGlobal', 'Общий стиль')}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateLinkStyle(activeEdge.a, activeEdge.b, {
                      edgeStyle: activeEdge.edgeStyle || 'dashed'
                    })
                  }
                  className={`px-2 py-1.5 rounded-lg border text-[10px] font-semibold transition-colors cursor-pointer ${
                    hasCustom
                      ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                      : 'bg-slate-950/75 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t('atlas.edgeStyleCustom', 'Свой стиль')}
                </button>
              </div>

              <div className="space-y-1">
                {ATLAS_EDGE_STYLES.map((styleOpt) => {
                  const active = resolvedEdgeStyle.id === styleOpt.id;
                  return (
                    <button
                      key={styleOpt.id}
                      type="button"
                      onClick={() =>
                        onUpdateLinkStyle(activeEdge.a, activeEdge.b, { edgeStyle: styleOpt.id })
                      }
                      className={`w-full px-2.5 py-1.5 rounded-xl border flex items-center justify-between gap-2 text-[11px] font-semibold transition-all cursor-pointer ${
                        active
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-slate-950/85 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span className="truncate">{t(`edgeStyle.${styleOpt.id}`, styleOpt.label)}</span>
                      <svg
                        viewBox="0 0 80 12"
                        className="w-16 h-3 shrink-0"
                        aria-hidden="true"
                      >
                        <line
                          x1="2"
                          y1="6"
                          x2="78"
                          y2="6"
                          stroke={resolvedEdgeColor.stroke}
                          strokeWidth="2.5"
                          strokeDasharray={styleOpt.dashArray}
                          strokeLinecap="round"
                        />
                      </svg>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                <span className="text-[10.5px] font-semibold text-slate-300 block">
                  {t('atlas.edgeColorLabel', 'Цвет линии')}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateLinkStyle(activeEdge.a, activeEdge.b, { edgeColor: '' })
                    }
                    className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold transition-colors cursor-pointer ${
                      !activeEdge.edgeColor
                        ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t('atlas.edgeColorGlobal', 'Общий')}
                  </button>
                  {ATLAS_EDGE_COLORS.map((cOpt) => {
                    const active = activeEdge.edgeColor === cOpt.id;
                    const colorLabel = t(`edgeColor.${cOpt.id}`, cOpt.label);
                    return (
                      <button
                        key={cOpt.id}
                        type="button"
                        title={colorLabel}
                        aria-label={colorLabel}
                        onClick={() =>
                          onUpdateLinkStyle(activeEdge.a, activeEdge.b, { edgeColor: cOpt.id })
                        }
                        className={`w-5 h-5 rounded-full border-2 transition-transform cursor-pointer ${
                          active
                            ? 'border-white scale-110 ring-2 ring-amber-400/50'
                            : 'border-slate-700 hover:scale-105'
                        }`}
                        style={{ backgroundColor: cOpt.stroke }}
                      />
                    );
                  })}
                  <label
                    title={t('atlas.edgeColorCustomTip', 'Выбрать свой цвет')}
                    className={`w-5 h-5 rounded-full border-2 cursor-pointer flex items-center justify-center overflow-hidden transition-transform relative ${
                      typeof activeEdge.edgeColor === 'string' &&
                      activeEdge.edgeColor.startsWith('#')
                        ? 'border-white scale-110 ring-2 ring-amber-400/50'
                        : 'border-slate-600 hover:scale-105'
                    }`}
                    style={{
                      background:
                        typeof activeEdge.edgeColor === 'string' &&
                        activeEdge.edgeColor.startsWith('#')
                          ? activeEdge.edgeColor
                          : 'conic-gradient(#fbbf24, #fb7185, #c084fc, #38bdf8, #34d399, #fbbf24)'
                    }}
                  >
                    <input
                      type="color"
                      value={resolvedEdgeColor.stroke}
                      onChange={(e) =>
                        onUpdateLinkStyle(activeEdge.a, activeEdge.b, { edgeColor: e.target.value })
                      }
                      className="opacity-0 w-0 h-0 absolute"
                    />
                  </label>
                </div>
              </div>
            </div>
          );
        })()}

        {manualLinkState && (
          <div className="hidden sm:block absolute bottom-3 right-3 pointer-events-none text-[10px] z-20 px-2.5 py-1 rounded-lg border bg-slate-950/85 border-amber-500/40 text-amber-200">
            {t('atlas.manualLinkHint', 'Проведите линию к другой записи и отпустите (или кликните по ней)')}
          </div>
        )}
      </div>
    </div>
  );
}

import { useEffect, useRef } from 'react';
import {
  readFogPoint,
  getBlockingWallSegments,
  computeVisibilityPolygon
} from '../../utils/fogOfWar.js';
import { useI18n } from '../../i18n/useI18n.js';

function drawFogShape(ctx, shape, cw, ch) {
  if (!shape) return;
  const isReveal = shape.mode === 'reveal';
  ctx.globalCompositeOperation = isReveal ? 'destination-out' : 'source-over';
  ctx.fillStyle = '#06070b';
  ctx.strokeStyle = '#06070b';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Subtle soft feather on edges so transitions look atmospheric rather than harsh
  const feather = Math.max(3, Math.round(cw * 0.008));
  ctx.shadowColor = '#06070b';
  ctx.shadowBlur = feather;

  if (shape.kind === 'rect') {
    const x = (Number(shape.x) || 0) * cw;
    const y = (Number(shape.y) || 0) * ch;
    const w = (Number(shape.w) || 0) * cw;
    const h = (Number(shape.h) || 0) * ch;
    if (w > 0 && h > 0) {
      ctx.fillRect(x, y, w, h);
    }
  } else if (shape.kind === 'brush' && Array.isArray(shape.points) && shape.points.length > 0) {
    const r = Math.max(2, (Number(shape.r) || 0.06) * cw);
    if (shape.points.length === 1) {
      const p0 = readFogPoint(shape.points[0]);
      const px = p0.x * cw;
      const py = p0.y * ch;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.lineWidth = r * 2;
      ctx.beginPath();
      const first = readFogPoint(shape.points[0]);
      ctx.moveTo(first.x * cw, first.y * ch);
      for (let i = 1; i < shape.points.length; i += 1) {
        const pt = readFogPoint(shape.points[i]);
        ctx.lineTo(pt.x * cw, pt.y * ch);
      }
      ctx.stroke();
    }
  }

  ctx.shadowBlur = 0;
}

export default function FogOfWarLayer({
  fog,
  mapWidth,
  mapHeight,
  gridSize = 50,
  isDm,
  draftShape,
  cursorNorm,
  isFogToolActive,
  fogBrushRadius,
  fogMode,
  visionOrigins = [],
  showWalls = false,
  isWallToolActive = false,
  wallTool = 'wall',
  wallAnchorNorm = null,
  wallCursorNorm = null,
  hoveredWallId = null,
  onToggleDoor = null
}) {
  const { t } = useI18n();
  const canvasRef = useRef(null);
  const safeW = Math.max(100, Number(mapWidth) || 1400);
  const safeH = Math.max(100, Number(mapHeight) || 1000);
  const maxDim = 1600;
  const scale = Math.min(1, maxDim / Math.max(safeW, safeH));
  const canvasW = Math.max(100, Math.round(safeW * scale));
  const canvasH = Math.max(100, Math.round(safeH * scale));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !fog?.enabled) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasW, canvasH);
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowBlur = 0;

    if (fog.baseHidden || fog.dynamicVision) {
      ctx.fillStyle = '#06070b';
      ctx.fillRect(0, 0, canvasW, canvasH);
    }

    for (let i = 0; i < fog.shapes.length; i += 1) {
      drawFogShape(ctx, fog.shapes[i], canvasW, canvasH);
    }

    if (draftShape) {
      drawFogShape(ctx, draftShape, canvasW, canvasH);
    }

    // Dynamic raycasted visibility polygons punched out from active player tokens
    if (fog.dynamicVision && Array.isArray(visionOrigins) && visionOrigins.length > 0) {
      const segs = getBlockingWallSegments(fog.walls, canvasW, canvasH);
      const maxRadiusPx = Math.max(2, Number(fog.visionRangeCells) || 12) * (Number(gridSize) || 50) * scale;
      const feather = Math.max(3, Math.round(canvasW * 0.006));

      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#06070b';
      ctx.shadowColor = '#06070b';
      ctx.shadowBlur = feather;

      for (let i = 0; i < visionOrigins.length; i += 1) {
        const origin = visionOrigins[i];
        const ox = origin.x * scale;
        const oy = origin.y * scale;
        const poly = computeVisibilityPolygon(ox, oy, segs, maxRadiusPx);
        if (poly.length < 3) continue;
        ctx.beginPath();
        ctx.moveTo(poly[0].x, poly[0].y);
        for (let j = 1; j < poly.length; j += 1) {
          ctx.lineTo(poly[j].x, poly[j].y);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.shadowBlur = 0;
    }

    ctx.globalCompositeOperation = 'source-over';
  }, [fog, draftShape, canvasW, canvasH, gridSize, scale, visionOrigins]);

  const walls = Array.isArray(fog?.walls) ? fog.walls : [];
  const shouldRenderWallsOverlay =
    isDm && (showWalls || isWallToolActive) && (walls.length > 0 || (isWallToolActive && (wallAnchorNorm || wallCursorNorm)));
  const shouldRenderInteractiveDoors =
    !isWallToolActive && isDm && walls.some((w) => w.type === 'door') && Boolean(onToggleDoor);

  const isRevealMode = fogMode === 'reveal';
  const showRectPreview =
    isDm && isFogToolActive && draftShape && draftShape.kind === 'rect';
  const showBrushCursor =
    isDm && isFogToolActive && cursorNorm && fogBrushRadius > 0;

  if (
    !fog?.enabled &&
    !(isDm && isFogToolActive) &&
    !shouldRenderWallsOverlay &&
    !shouldRenderInteractiveDoors
  ) {
    return null;
  }

  const wallStrokeW = Math.max(2.6, safeW * 0.0028);
  const previewColor =
    wallTool === 'door' ? '#fb7185' : wallTool === 'window' ? '#38bdf8' : '#fbbf24';

  return (
    <>
      {fog?.enabled && (
        <canvas
          ref={canvasRef}
          width={canvasW}
          height={canvasH}
          aria-hidden="true"
          style={{
            width: `${safeW}px`,
            height: `${safeH}px`,
            opacity: isDm ? fog.opacityDm : 1
          }}
          className="absolute top-0 left-0 pointer-events-none z-[15]"
        />
      )}

      {(showRectPreview || showBrushCursor || shouldRenderWallsOverlay) && (
        <svg
          width={safeW}
          height={safeH}
          viewBox={`0 0 ${safeW} ${safeH}`}
          aria-hidden="true"
          className="absolute top-0 left-0 pointer-events-none z-[49]"
        >
          {shouldRenderWallsOverlay &&
            walls.map((w) => {
              const x1 = w.x1 * safeW;
              const y1 = w.y1 * safeH;
              const x2 = w.x2 * safeW;
              const y2 = w.y2 * safeH;
              const mx = (x1 + x2) / 2;
              const my = (y1 + y2) / 2;
              const isHovered = hoveredWallId === w.id;
              const strokeColor = isHovered
                ? wallTool === 'erase'
                  ? '#f43f5e'
                  : '#fef08a'
                : w.type === 'door'
                ? w.open
                  ? '#34d399'
                  : '#fb7185'
                : w.type === 'window'
                ? '#38bdf8'
                : '#f59e0b';
              const dash =
                w.type === 'window'
                  ? `${wallStrokeW * 2.6} ${wallStrokeW * 1.8}`
                  : w.type === 'door' && w.open
                  ? `${wallStrokeW * 1.8} ${wallStrokeW * 1.8}`
                  : undefined;

              return (
                <g key={w.id}>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#020617"
                    strokeOpacity={0.75}
                    strokeWidth={wallStrokeW + 2.8}
                    strokeLinecap="round"
                  />
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={strokeColor}
                    strokeWidth={isHovered ? wallStrokeW + 1.4 : wallStrokeW}
                    strokeLinecap="round"
                    strokeDasharray={dash}
                  />
                  {isWallToolActive && (
                    <>
                      <circle cx={x1} cy={y1} r={wallStrokeW * 1.15} fill="#0f172a" stroke={strokeColor} strokeWidth={1.6} />
                      <circle cx={x2} cy={y2} r={wallStrokeW * 1.15} fill="#0f172a" stroke={strokeColor} strokeWidth={1.6} />
                    </>
                  )}
                  {w.type === 'door' && (
                    <circle
                      cx={mx}
                      cy={my}
                      r={Math.max(5.5, wallStrokeW * 2.1)}
                      fill={w.open ? '#064e3b' : '#4c0519'}
                      stroke={w.open ? '#34d399' : '#fb7185'}
                      strokeWidth={1.8}
                    />
                  )}
                </g>
              );
            })}

          {isWallToolActive && wallAnchorNorm && wallCursorNorm && (
            <line
              x1={wallAnchorNorm.x * safeW}
              y1={wallAnchorNorm.y * safeH}
              x2={wallCursorNorm.x * safeW}
              y2={wallCursorNorm.y * safeH}
              stroke={previewColor}
              strokeWidth={wallStrokeW}
              strokeLinecap="round"
              strokeDasharray={`${Math.max(6, safeW * 0.006)} ${Math.max(4, safeW * 0.004)}`}
            />
          )}

          {isWallToolActive && wallAnchorNorm && (
            <circle
              cx={wallAnchorNorm.x * safeW}
              cy={wallAnchorNorm.y * safeH}
              r={Math.max(5, wallStrokeW * 1.8)}
              fill={previewColor}
              stroke="#020617"
              strokeWidth={1.8}
            />
          )}

          {isWallToolActive && wallCursorNorm && ['wall', 'door', 'window'].includes(wallTool) && (
            <circle
              cx={wallCursorNorm.x * safeW}
              cy={wallCursorNorm.y * safeH}
              r={Math.max(4, wallStrokeW * 1.4)}
              fill="rgba(15,23,42,0.7)"
              stroke={previewColor}
              strokeWidth={1.8}
            />
          )}

          {showRectPreview && (
            <rect
              x={draftShape.x * safeW}
              y={draftShape.y * safeH}
              width={draftShape.w * safeW}
              height={draftShape.h * safeH}
              fill={isRevealMode ? 'rgba(56, 189, 248, 0.14)' : 'rgba(244, 63, 94, 0.18)'}
              stroke={isRevealMode ? '#38bdf8' : '#fb7185'}
              strokeWidth={Math.max(2, safeW * 0.0022)}
              strokeDasharray={`${Math.max(6, safeW * 0.007)} ${Math.max(4, safeW * 0.005)}`}
            />
          )}
          {showBrushCursor && (
            <circle
              cx={cursorNorm.x * safeW}
              cy={cursorNorm.y * safeH}
              r={fogBrushRadius * safeW}
              fill={isRevealMode ? 'rgba(56, 189, 248, 0.12)' : 'rgba(244, 63, 94, 0.16)'}
              stroke={isRevealMode ? '#38bdf8' : '#fb7185'}
              strokeWidth={Math.max(1.8, safeW * 0.002)}
              strokeDasharray={`${Math.max(5, safeW * 0.006)} ${Math.max(4, safeW * 0.004)}`}
            />
          )}
        </svg>
      )}

      {/* Интерактивные ручки дверей для быстрого открытия/закрытия мастером прямо в режиме перемещения */}
      {isDm && (showWalls || fog?.dynamicVision) && onToggleDoor && !isWallToolActive && (
        <div
          aria-hidden="false"
          style={{ width: `${safeW}px`, height: `${safeH}px` }}
          className="absolute top-0 left-0 pointer-events-none z-[50]"
        >
          {walls
            .filter((w) => w.type === 'door')
            .map((w) => {
              const mx = ((w.x1 + w.x2) / 2) * safeW;
              const my = ((w.y1 + w.y2) / 2) * safeH;
              return (
                <button
                  key={`door_btn_${w.id}`}
                  type="button"
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    onToggleDoor(w.id);
                  }}
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    onToggleDoor(w.id);
                  }}
                  title={
                    w.open
                      ? t('vtt.wallCloseDoor', 'Закрыть дверь')
                      : t('vtt.wallOpenDoor', 'Открыть дверь')
                  }
                  style={{ left: `${mx}px`, top: `${my}px` }}
                  className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border flex items-center justify-center shadow-lg transition-transform hover:scale-110 cursor-pointer ${
                    w.open
                      ? 'bg-emerald-950/90 border-emerald-400 text-emerald-300'
                      : 'bg-rose-950/90 border-rose-400 text-rose-300'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${w.open ? 'bg-emerald-300' : 'bg-rose-400'}`} />
                </button>
              );
            })}
        </div>
      )}
    </>
  );
}

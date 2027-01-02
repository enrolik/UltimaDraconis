export const DEFAULT_FOG_STATE = {
  enabled: false,
  baseHidden: true,
  opacityDm: 0.62,
  dynamicVision: false,
  visionRangeCells: 12,
  shapes: [],
  walls: []
};

export const FOG_MAX_SHAPES = 250;
export const FOG_MAX_WALLS = 300;

export function readFogPoint(pt) {
  if (!pt) return { x: 0, y: 0 };
  if (Array.isArray(pt)) {
    return { x: Number(pt[0]) || 0, y: Number(pt[1]) || 0 };
  }
  return { x: Number(pt.x) || 0, y: Number(pt.y) || 0 };
}

export function roundNorm(value) {
  return Math.round(value * 10000) / 10000;
}

function clampNorm(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return roundNorm(Math.max(0, Math.min(1, num)));
}

export function normalizeFogWalls(rawWalls) {
  if (!Array.isArray(rawWalls)) return [];
  const out = [];
  for (let i = 0; i < rawWalls.length && out.length < FOG_MAX_WALLS; i += 1) {
    const w = rawWalls[i];
    if (!w || typeof w !== 'object') continue;
    const x1 = clampNorm(w.x1);
    const y1 = clampNorm(w.y1);
    const x2 = clampNorm(w.x2);
    const y2 = clampNorm(w.y2);
    if (Math.hypot(x2 - x1, y2 - y1) < 0.002) continue;
    const rawType = w.type;
    const type = rawType === 'door' || rawType === 'window' ? rawType : 'wall';
    out.push({
      id: typeof w.id === 'string' && w.id ? w.id : `w_${i}_${Math.round(x1 * 999)}`,
      x1,
      y1,
      x2,
      y2,
      type,
      open: type === 'door' ? Boolean(w.open) : false
    });
  }
  return out;
}

export function normalizeFogState(raw) {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_FOG_STATE, shapes: [], walls: [] };
  }
  const opacityRaw = Number(raw.opacityDm);
  const opacityDm = Number.isFinite(opacityRaw)
    ? Math.max(0.25, Math.min(0.9, opacityRaw))
    : DEFAULT_FOG_STATE.opacityDm;
  const rangeRaw = Number(raw.visionRangeCells);
  const visionRangeCells = Number.isFinite(rangeRaw)
    ? Math.max(2, Math.min(40, Math.round(rangeRaw)))
    : DEFAULT_FOG_STATE.visionRangeCells;
  const shapes = Array.isArray(raw.shapes)
    ? raw.shapes.filter(Boolean).map((shape) => {
        if (shape.kind !== 'brush' || !Array.isArray(shape.points)) return shape;
        return {
          ...shape,
          points: shape.points.map((pt) => {
            const p = readFogPoint(pt);
            return { x: roundNorm(p.x), y: roundNorm(p.y) };
          })
        };
      })
    : [];
  const walls = normalizeFogWalls(raw.walls);
  return {
    enabled: Boolean(raw.enabled),
    baseHidden: raw.baseHidden !== false,
    opacityDm,
    dynamicVision: Boolean(raw.dynamicVision),
    visionRangeCells,
    shapes,
    walls
  };
}

export function distToSegmentSq(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 0.000001) {
    return (px - x1) * (px - x1) + (py - y1) * (py - y1);
  }
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  return (px - projX) * (px - projX) + (py - projY) * (py - projY);
}

/**
 * Find the closest wall/door/window within maxDistPx of a pixel point.
 */
export function findNearestWall(walls, px, py, mapW, mapH, maxDistPx = 14, filterType = null) {
  if (!Array.isArray(walls) || walls.length === 0) return null;
  const safeW = Math.max(1, Number(mapW) || 1);
  const safeH = Math.max(1, Number(mapH) || 1);
  const maxSq = maxDistPx * maxDistPx;
  let best = null;
  let bestSq = maxSq;
  for (let i = 0; i < walls.length; i += 1) {
    const w = walls[i];
    if (!w) continue;
    if (filterType && w.type !== filterType) continue;
    const dSq = distToSegmentSq(px, py, w.x1 * safeW, w.y1 * safeH, w.x2 * safeW, w.y2 * safeH);
    if (dSq <= bestSq) {
      bestSq = dSq;
      best = w;
    }
  }
  return best;
}

/**
 * Returns line-of-sight blocking segments in pixel coordinates
 * (solid walls, closed doors, and outer map boundary).
 */
export function getBlockingWallSegments(walls, mapW, mapH) {
  const safeW = Math.max(1, Number(mapW) || 1);
  const safeH = Math.max(1, Number(mapH) || 1);
  const segments = [
    { x1: 0, y1: 0, x2: safeW, y2: 0 },
    { x1: safeW, y1: 0, x2: safeW, y2: safeH },
    { x1: safeW, y1: safeH, x2: 0, y2: safeH },
    { x1: 0, y1: safeH, x2: 0, y2: 0 }
  ];
  if (!Array.isArray(walls)) return segments;
  for (let i = 0; i < walls.length; i += 1) {
    const w = walls[i];
    if (!w) continue;
    if (w.type === 'window') continue;
    if (w.type === 'door' && w.open) continue;
    const x1 = (Number(w.x1) || 0) * safeW;
    const y1 = (Number(w.y1) || 0) * safeH;
    const x2 = (Number(w.x2) || 0) * safeW;
    const y2 = (Number(w.y2) || 0) * safeH;
    if (Math.hypot(x2 - x1, y2 - y1) < 1) continue;
    segments.push({ x1, y1, x2, y2 });
  }
  return segments;
}

function raySegmentIntersectT(ox, oy, rdx, rdy, seg) {
  const sdx = seg.x2 - seg.x1;
  const sdy = seg.y2 - seg.y1;
  const denom = rdx * sdy - rdy * sdx;
  if (Math.abs(denom) < 1e-8) return null;
  const qpx = seg.x1 - ox;
  const qpy = seg.y1 - oy;
  const t = (qpx * sdy - qpy * sdx) / denom;
  const u = (qpx * rdy - qpy * rdx) / denom;
  if (t >= 0 && u >= -1e-6 && u <= 1 + 1e-6) {
    return t;
  }
  return null;
}

/**
 * Exact 2D raycast visibility polygon centered at (ox, oy), clipped to maxRadiusPx
 * and blocked by opaque wall/closed-door segments.
 */
export function computeVisibilityPolygon(ox, oy, segments, maxRadiusPx) {
  const rMax = Math.max(20, Number(maxRadiusPx) || 400);
  const pad = rMax * 1.15;
  const angles = [];

  // Base uniform ring so circular radius is smooth even with few/no walls
  const ringSteps = 48;
  for (let i = 0; i < ringSteps; i += 1) {
    angles.push(-Math.PI + (i * Math.PI * 2) / ringSteps);
  }

  // Only include nearby endpoints to keep casting ultra-fast on large dungeons
  const localSegs = [];
  for (let i = 0; i < segments.length; i += 1) {
    const s = segments[i];
    const minX = Math.min(s.x1, s.x2);
    const maxX = Math.max(s.x1, s.x2);
    const minY = Math.min(s.y1, s.y2);
    const maxY = Math.max(s.y1, s.y2);
    if (maxX < ox - pad || minX > ox + pad || maxY < oy - pad || minY > oy + pad) {
      continue;
    }
    localSegs.push(s);
    const a1 = Math.atan2(s.y1 - oy, s.x1 - ox);
    const a2 = Math.atan2(s.y2 - oy, s.x2 - ox);
    angles.push(a1 - 0.00018, a1, a1 + 0.00018);
    angles.push(a2 - 0.00018, a2, a2 + 0.00018);
  }

  angles.sort((a, b) => a - b);

  // Deduplicate nearly identical angles
  const uniqueAngles = [];
  for (let i = 0; i < angles.length; i += 1) {
    if (uniqueAngles.length === 0 || angles[i] - uniqueAngles[uniqueAngles.length - 1] > 0.00004) {
      uniqueAngles.push(angles[i]);
    }
  }

  const pts = [];
  for (let i = 0; i < uniqueAngles.length; i += 1) {
    const a = uniqueAngles[i];
    const rdx = Math.cos(a);
    const rdy = Math.sin(a);
    let minT = rMax;
    for (let j = 0; j < localSegs.length; j += 1) {
      const t = raySegmentIntersectT(ox, oy, rdx, rdy, localSegs[j]);
      if (t !== null && t < minT) {
        minT = t;
      }
    }
    pts.push({
      x: ox + rdx * minT,
      y: oy + rdy * minT
    });
  }

  return pts;
}

/**
 * Returns true if segment A->B does not cross any blocking wall/closed door.
 */
export function hasLineOfSight(ax, ay, bx, by, segments) {
  const dx = bx - ax;
  const dy = by - ay;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return true;
  const rdx = dx / dist;
  const rdy = dy / dist;
  for (let i = 0; i < segments.length; i += 1) {
    const t = raySegmentIntersectT(ax, ay, rdx, rdy, segments[i]);
    if (t !== null && t > 1 && t < dist - 1.5) {
      return false;
    }
  }
  return true;
}

/**
 * Checks whether a pixel coordinate (px, py) is visible to any origin in visionOrigins.
 */
export function isPointVisibleFromOrigins(px, py, visionOrigins, segments, maxRadiusPx) {
  if (!Array.isArray(visionOrigins) || visionOrigins.length === 0) return false;
  const rMax = Math.max(20, Number(maxRadiusPx) || 400);
  const rSq = rMax * rMax;
  for (let i = 0; i < visionOrigins.length; i += 1) {
    const o = visionOrigins[i];
    const dx = px - o.x;
    const dy = py - o.y;
    if (dx * dx + dy * dy > rSq) continue;
    if (hasLineOfSight(o.x, o.y, px, py, segments)) {
      return true;
    }
  }
  return false;
}

/**
 * Exact hit-test determining whether a normalized point (nx, ny) on the map
 * is currently revealed under the given Fog of War state.
 */
export function isPointRevealedByFog(fog, nx, ny, mapW, mapH) {
  if (!fog || !fog.enabled) return true;
  const safeW = Math.max(1, Number(mapW) || 1);
  const safeH = Math.max(1, Number(mapH) || 1);
  const px = nx * safeW;
  const py = ny * safeH;
  let revealed = !fog.baseHidden;

  for (let i = 0; i < fog.shapes.length; i += 1) {
    const s = fog.shapes[i];
    if (!s) continue;
    if (s.kind === 'rect') {
      const rx = Number(s.x) || 0;
      const ry = Number(s.y) || 0;
      const rw = Number(s.w) || 0;
      const rh = Number(s.h) || 0;
      if (nx >= rx && nx <= rx + rw && ny >= ry && ny <= ry + rh) {
        revealed = s.mode === 'reveal';
      }
    } else if (s.kind === 'brush' && Array.isArray(s.points) && s.points.length > 0) {
      const rPx = Math.max(1, (Number(s.r) || 0.06) * safeW);
      const rSq = rPx * rPx;
      let hit = false;
      if (s.points.length === 1) {
        const pt = readFogPoint(s.points[0]);
        const dx = px - pt.x * safeW;
        const dy = py - pt.y * safeH;
        hit = dx * dx + dy * dy <= rSq;
      } else {
        for (let j = 1; j < s.points.length; j += 1) {
          const p0 = readFogPoint(s.points[j - 1]);
          const p1 = readFogPoint(s.points[j]);
          const dSq = distToSegmentSq(
            px,
            py,
            p0.x * safeW,
            p0.y * safeH,
            p1.x * safeW,
            p1.y * safeH
          );
          if (dSq <= rSq) {
            hit = true;
            break;
          }
        }
      }
      if (hit) {
        revealed = s.mode === 'reveal';
      }
    }
  }

  return revealed;
}

export function isTokenHiddenByFog(
  token,
  pos,
  gridSize,
  fog,
  mapW,
  mapH,
  visionOrigins = null,
  blockingSegments = null
) {
  if (!fog || !fog.enabled || !token || !pos) return false;
  const safeW = Math.max(1, Number(mapW) || 1);
  const safeH = Math.max(1, Number(mapH) || 1);
  const gs = Number(gridSize) || 50;
  const tokenPx = gs * (Number(token.size) || 1);
  const cx = (Number(pos.x) || 0) + tokenPx / 2;
  const cy = (Number(pos.y) || 0) + tokenPx / 2;

  if (fog.dynamicVision && Array.isArray(visionOrigins)) {
    const segs = blockingSegments || getBlockingWallSegments(fog.walls, safeW, safeH);
    const maxRadiusPx = Math.max(2, Number(fog.visionRangeCells) || 12) * gs;
    if (isPointVisibleFromOrigins(cx, cy, visionOrigins, segs, maxRadiusPx)) {
      return false;
    }
  }

  return !isPointRevealedByFog(fog, cx / safeW, cy / safeH, safeW, safeH);
}

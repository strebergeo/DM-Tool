import React, { useId } from 'react';
import { BattleEdgeType } from '../types/dnd';
import { TorchCellLight } from '../utils/lineOfSight';

interface BattlemapEdgesOverlayProps {
  edges?: Record<string, BattleEdgeType>;
  openEdgeDoors?: string[];
  cellPx: number;
  cols?: number;
  rows?: number;
  torchColorLight?: TorchCellLight[];
  visibleCells?: boolean[];
  hoverEdgeKey?: string | null;
  hoverEdgeType?: BattleEdgeType | null;
  previewEdgeKeys?: string[];
  previewEdgeMode?: BattleEdgeType | 'erase' | null;
  interactiveDoors?: boolean;
  onToggleEdgeDoor?: (edgeKey: string) => void;
}

type WallStyleType = 'wall' | 'wall_wood' | 'wall_cave';

interface ParsedEdge {
  key: string;
  orient: 'h' | 'v';
  ex: number;
  ey: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  type: BattleEdgeType;
}

function parseEdgeKey(
  key: string,
  cellPx: number
): Omit<ParsedEdge, 'type'> | null {
  const [orient, coords] = key.split(':');
  if ((orient !== 'h' && orient !== 'v') || !coords) return null;
  const [exStr, eyStr] = coords.split(',');
  const ex = Number(exStr);
  const ey = Number(eyStr);
  if (!Number.isFinite(ex) || !Number.isFinite(ey)) return null;

  const isHoriz = orient === 'h';
  const x1 = ex * cellPx;
  const y1 = ey * cellPx;
  const x2 = isHoriz ? (ex + 1) * cellPx : x1;
  const y2 = isHoriz ? y1 : (ey + 1) * cellPx;

  return { key, orient, ex, ey, x1, y1, x2, y2 };
}

const WALL_STYLE_META: Record<
  WallStyleType,
  {
    outerStroke: string;
    innerFill: string;
    lineCap: 'square' | 'round';
  }
> = {
  wall: {
    outerStroke: '#64748B',
    innerFill: '#1D2430',
    lineCap: 'square',
  },
  wall_wood: {
    outerStroke: '#A67449',
    innerFill: '#5C381D',
    lineCap: 'square',
  },
  wall_cave: {
    outerStroke: '#7A6B5D',
    innerFill: '#352C25',
    lineCap: 'round',
  },
};

export const BattlemapEdgesOverlay: React.FC<BattlemapEdgesOverlayProps> = ({
  edges = {},
  openEdgeDoors = [],
  cellPx,
  cols = 0,
  rows = 0,
  torchColorLight,
  visibleCells,
  hoverEdgeKey = null,
  hoverEdgeType = null,
  previewEdgeKeys = [],
  previewEdgeMode = null,
  interactiveDoors = false,
  onToggleEdgeDoor,
}) => {
  const rawUid = useId();
  const uid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');

  const thickness = Math.max(7, Math.round(cellPx * 0.19));
  const half = thickness / 2;

  const wallsByStyle: Record<WallStyleType, ParsedEdge[]> = {
    wall: [],
    wall_wood: [],
    wall_cave: [],
  };
  const openings: ParsedEdge[] = [];

  for (const [key, type] of Object.entries(edges)) {
    const parsed = parseEdgeKey(key, cellPx);
    if (!parsed) continue;
    const item: ParsedEdge = { ...parsed, type };
    if (type === 'wall' || type === 'wall_wood' || type === 'wall_cave') {
      wallsByStyle[type].push(item);
    } else if (type === 'door' || type === 'window') {
      openings.push(item);
    }
  }

  const renderPreview = (key: string, type: BattleEdgeType | 'erase') => {
    const parsed = parseEdgeKey(key, cellPx);
    if (!parsed) return null;
    const isHoriz = parsed.orient === 'h';
    const isWall = type === 'wall' || type === 'wall_wood' || type === 'wall_cave';
    const extraCorner = isWall || type === 'erase' ? half : 0;

    const style: React.CSSProperties = isHoriz
      ? {
          left: parsed.ex * cellPx - extraCorner,
          top: parsed.ey * cellPx - half,
          width: cellPx + extraCorner * 2,
          height: thickness,
        }
      : {
          left: parsed.ex * cellPx - half,
          top: parsed.ey * cellPx - extraCorner,
          width: thickness,
          height: cellPx + extraCorner * 2,
        };

    const previewColor =
      type === 'erase'
        ? 'bg-red-500/80 ring-1 ring-red-300'
        : type === 'wall_wood'
        ? 'bg-amber-600/85 ring-1 ring-amber-200'
        : type === 'wall_cave'
        ? 'bg-stone-400/80 ring-1 ring-stone-200'
        : type === 'wall'
        ? 'bg-slate-200/80 ring-1 ring-white/70'
        : type === 'door'
        ? 'bg-[#D4A14B]/85 ring-1 ring-[#F5D08A]'
        : 'bg-sky-400/85 ring-1 ring-sky-200';

    return (
      <div
        key={`preview-${key}`}
        style={style}
        className={`pointer-events-none absolute z-30 rounded-full ${previewColor}`}
      />
    );
  };

  const renderOpening = (edge: ParsedEdge) => {
    const isHoriz = edge.orient === 'h';
    const openHeight = Math.max(9, Math.round(cellPx * 0.24));
    const openHalf = openHeight / 2;

    const boxStyle: React.CSSProperties = isHoriz
      ? {
          left: edge.ex * cellPx,
          top: edge.ey * cellPx - openHalf,
          width: cellPx,
          height: openHeight,
        }
      : {
          left: edge.ex * cellPx - openHalf,
          top: edge.ey * cellPx,
          width: openHeight,
          height: cellPx,
        };

    if (edge.type === 'window') {
      const w = isHoriz ? cellPx : openHeight;
      const h = isHoriz ? openHeight : cellPx;

      // Sample adjacent cells' torch lighting so light visibly shines through the glass
      const sideA = isHoriz
        ? { x: edge.ex, y: edge.ey - 1 }
        : { x: edge.ex - 1, y: edge.ey };
      const sideB = { x: edge.ex, y: edge.ey };

      const getSideInfo = (sx: number, sy: number) => {
        if (cols <= 0 || rows <= 0 || sx < 0 || sx >= cols || sy < 0 || sy >= rows) {
          return { light: null as TorchCellLight | null, visible: false };
        }
        const idx = sy * cols + sx;
        return {
          light: torchColorLight?.[idx] ?? null,
          visible: visibleCells ? visibleCells[idx] === true : true,
        };
      };

      const infoA = getSideInfo(sideA.x, sideA.y);
      const infoB = getSideInfo(sideB.x, sideB.y);
      const intA = infoA.light?.intensity ?? 0;
      const intB = infoB.light?.intensity ?? 0;
      const dominant = intA >= intB ? infoA.light : infoB.light;
      const hasGlassLight =
        Boolean(dominant && dominant.intensity > 0.05) &&
        (infoA.visible || infoB.visible);

      const glassRgb = hasGlassLight && dominant
        ? `${dominant.r}, ${dominant.g}, ${dominant.b}`
        : '56, 189, 248';
      const glassFillAlpha = hasGlassLight && dominant
        ? Math.min(0.8, 0.38 + dominant.intensity * 0.42)
        : 0.36;
      const strokeColor = hasGlassLight && dominant
        ? `rgb(${dominant.r}, ${dominant.g}, ${dominant.b})`
        : '#38BDF8';
      const mullionColor = hasGlassLight ? 'rgba(255, 255, 255, 0.85)' : '#BAE6FD';

      const beamLength = Math.round(cellPx * 0.95);
      const beamSpread = Math.round(cellPx * 0.28);
      const shineTowardsB = hasGlassLight && infoB.visible && intA >= intB;
      const shineTowardsA = hasGlassLight && infoA.visible && intB > intA;
      const beamAlpha = hasGlassLight && dominant ? Math.min(0.36, 0.14 + dominant.intensity * 0.24) : 0;

      return (
        <div
          key={edge.key}
          style={boxStyle}
          title="Fenster (Licht & Sicht frei)"
          className="pointer-events-none absolute z-[16]"
        >
          {/* Directional light shaft shining through the glass pane */}
          {shineTowardsB && (
            <div
              className="pointer-events-none absolute"
              style={
                isHoriz
                  ? {
                      left: -beamSpread * 0.35,
                      top: openHalf,
                      width: cellPx + beamSpread * 0.7,
                      height: beamLength,
                      background: `linear-gradient(to bottom, rgba(${glassRgb}, ${beamAlpha.toFixed(3)}), rgba(${glassRgb}, 0) 92%)`,
                      clipPath: 'polygon(12% 0%, 88% 0%, 100% 100%, 0% 100%)',
                    }
                  : {
                      left: openHalf,
                      top: -beamSpread * 0.35,
                      width: beamLength,
                      height: cellPx + beamSpread * 0.7,
                      background: `linear-gradient(to right, rgba(${glassRgb}, ${beamAlpha.toFixed(3)}), rgba(${glassRgb}, 0) 92%)`,
                      clipPath: 'polygon(0% 12%, 100% 0%, 100% 100%, 0% 88%)',
                    }
              }
            />
          )}
          {shineTowardsA && (
            <div
              className="pointer-events-none absolute"
              style={
                isHoriz
                  ? {
                      left: -beamSpread * 0.35,
                      bottom: openHalf,
                      width: cellPx + beamSpread * 0.7,
                      height: beamLength,
                      background: `linear-gradient(to top, rgba(${glassRgb}, ${beamAlpha.toFixed(3)}), rgba(${glassRgb}, 0) 92%)`,
                      clipPath: 'polygon(0% 0%, 100% 0%, 88% 100%, 12% 100%)',
                    }
                  : {
                      right: openHalf,
                      top: -beamSpread * 0.35,
                      width: beamLength,
                      height: cellPx + beamSpread * 0.7,
                      background: `linear-gradient(to left, rgba(${glassRgb}, ${beamAlpha.toFixed(3)}), rgba(${glassRgb}, 0) 92%)`,
                      clipPath: 'polygon(0% 0%, 100% 12%, 100% 88%, 0% 100%)',
                    }
              }
            />
          )}

          <svg
            viewBox={`0 0 ${w} ${h}`}
            className="relative h-full w-full overflow-visible"
            style={{
              filter: `drop-shadow(0 0 ${hasGlassLight ? 8 : 6}px rgba(${glassRgb}, ${hasGlassLight ? 0.8 : 0.5}))`,
            }}
          >
            {isHoriz ? (
              <>
                <rect
                  x={1}
                  y={1}
                  width={w - 2}
                  height={h - 2}
                  rx={2}
                  fill="#0C2438"
                  stroke={strokeColor}
                  strokeWidth={1.2}
                />
                <rect
                  x={4}
                  y={2.2}
                  width={w - 8}
                  height={h - 4.4}
                  rx={1}
                  fill={`rgba(${glassRgb}, ${glassFillAlpha.toFixed(2)})`}
                />
                <line
                  x1={6}
                  y1={h * 0.36}
                  x2={w - 6}
                  y2={h * 0.36}
                  stroke="rgba(255, 255, 255, 0.65)"
                  strokeWidth={1}
                />
                <rect x={0} y={0.5} width={4} height={h - 1} rx={1} fill="#334155" stroke="#94A3B8" strokeWidth={0.7} />
                <rect x={w - 4} y={0.5} width={4} height={h - 1} rx={1} fill="#334155" stroke="#94A3B8" strokeWidth={0.7} />
                <line x1={w * 0.34} y1={1.5} x2={w * 0.34} y2={h - 1.5} stroke={mullionColor} strokeWidth={1.1} />
                <line x1={w * 0.66} y1={1.5} x2={w * 0.66} y2={h - 1.5} stroke={mullionColor} strokeWidth={1.1} />
                <line x1={4} y1={h * 0.5} x2={w - 4} y2={h * 0.5} stroke={mullionColor} strokeOpacity={0.55} strokeWidth={0.8} />
              </>
            ) : (
              <>
                <rect
                  x={1}
                  y={1}
                  width={w - 2}
                  height={h - 2}
                  rx={2}
                  fill="#0C2438"
                  stroke={strokeColor}
                  strokeWidth={1.2}
                />
                <rect
                  x={2.2}
                  y={4}
                  width={w - 4.4}
                  height={h - 8}
                  rx={1}
                  fill={`rgba(${glassRgb}, ${glassFillAlpha.toFixed(2)})`}
                />
                <line
                  x1={w * 0.36}
                  y1={6}
                  x2={w * 0.36}
                  y2={h - 6}
                  stroke="rgba(255, 255, 255, 0.65)"
                  strokeWidth={1}
                />
                <rect x={0.5} y={0} width={w - 1} height={4} rx={1} fill="#334155" stroke="#94A3B8" strokeWidth={0.7} />
                <rect x={0.5} y={h - 4} width={w - 1} height={4} rx={1} fill="#334155" stroke="#94A3B8" strokeWidth={0.7} />
                <line x1={1.5} y1={h * 0.34} x2={w - 1.5} y2={h * 0.34} stroke={mullionColor} strokeWidth={1.1} />
                <line x1={1.5} y1={h * 0.66} x2={w - 1.5} y2={h * 0.66} stroke={mullionColor} strokeWidth={1.1} />
                <line x1={w * 0.5} y1={4} x2={w * 0.5} y2={h - 4} stroke={mullionColor} strokeOpacity={0.55} strokeWidth={0.8} />
              </>
            )}
          </svg>
        </div>
      );
    }

    // Textured Door (closed or swung-open)
    const isOpen = openEdgeDoors.includes(edge.key);
    const canClick = Boolean(interactiveDoors && onToggleEdgeDoor);
    const w = isHoriz ? cellPx : openHeight;
    const h = isHoriz ? openHeight : cellPx;

    return (
      <div
        key={edge.key}
        style={boxStyle}
        onMouseDown={(e) => {
          if (!canClick || e.button !== 0) return;
          e.stopPropagation();
          onToggleEdgeDoor?.(edge.key);
        }}
        title={
          canClick
            ? isOpen
              ? 'Offene Tür (Klicken zum Schließen)'
              : 'Geschlossene Tür (Klicken zum Öffnen)'
            : 'Tür'
        }
        className={`absolute z-[17] transition-all ${
          canClick
            ? 'pointer-events-auto cursor-pointer hover:brightness-125'
            : 'pointer-events-none'
        }`}
      >
        <svg viewBox={`0 0 ${w} ${h}`} className="h-full w-full overflow-visible">
          {isHoriz ? (
            <>
              {/* Frame jambs */}
              <rect x={0} y={0} width={4.5} height={h} rx={1} fill="#26190E" stroke="#C89B54" strokeWidth={0.8} />
              <rect x={w - 4.5} y={0} width={4.5} height={h} rx={1} fill="#26190E" stroke="#C89B54" strokeWidth={0.8} />
              {isOpen ? (
                <>
                  {/* Swing arc */}
                  <path
                    d={`M ${w - 4.5} ${h * 0.5} A ${w - 9} ${w - 9} 0 0 1 ${4.5 + (w - 9) * 0.32} ${h * 0.5 + (w - 9) * 0.72}`}
                    fill="none"
                    stroke="rgba(245, 208, 138, 0.5)"
                    strokeWidth={1}
                    strokeDasharray="2.5 2.5"
                  />
                  {/* Swung-open wooden door leaf */}
                  <g transform={`translate(4.5, ${h * 0.5}) rotate(66)`}>
                    <rect
                      x={0}
                      y={-2.8}
                      width={Math.max(10, w - 10)}
                      height={5.6}
                      rx={1.2}
                      fill="#7D4E28"
                      stroke="#F5D08A"
                      strokeWidth={0.9}
                    />
                    <line
                      x1={2}
                      y1={-0.6}
                      x2={Math.max(8, w - 12)}
                      y2={-0.6}
                      stroke="rgba(30,14,4,0.45)"
                      strokeWidth={0.7}
                    />
                    <circle cx={Math.max(6, w - 14)} cy={0} r={1.3} fill="#F5D08A" />
                  </g>
                </>
              ) : (
                <>
                  {/* Closed wooden door slab */}
                  <rect
                    x={3.5}
                    y={1}
                    width={w - 7}
                    height={h - 2}
                    rx={1.4}
                    fill="#7C4D27"
                    stroke="#F5D08A"
                    strokeWidth={1}
                  />
                  {/* Wood grain lines */}
                  <line x1={6} y1={h * 0.34} x2={w - 6} y2={h * 0.34} stroke="rgba(35, 16, 5, 0.5)" strokeWidth={0.9} />
                  <line x1={6} y1={h * 0.66} x2={w - 6} y2={h * 0.66} stroke="rgba(255, 215, 170, 0.16)" strokeWidth={0.8} />
                  {/* Iron hinge straps */}
                  <rect x={5.5} y={1.4} width={3.2} height={h - 2.8} rx={0.5} fill="#1E293B" stroke="#94A3B8" strokeWidth={0.45} />
                  <rect x={w - 8.7} y={1.4} width={3.2} height={h - 2.8} rx={0.5} fill="#1E293B" stroke="#94A3B8" strokeWidth={0.45} />
                  {/* Brass ring handle */}
                  <circle cx={w * 0.5} cy={h * 0.5} r={2} fill="#F5D08A" stroke="#451A03" strokeWidth={0.6} />
                </>
              )}
            </>
          ) : (
            <>
              <rect x={0} y={0} width={w} height={4.5} rx={1} fill="#26190E" stroke="#C89B54" strokeWidth={0.8} />
              <rect x={0} y={h - 4.5} width={w} height={4.5} rx={1} fill="#26190E" stroke="#C89B54" strokeWidth={0.8} />
              {isOpen ? (
                <>
                  <path
                    d={`M ${w * 0.5} ${h - 4.5} A ${h - 9} ${h - 9} 0 0 0 ${w * 0.5 + (h - 9) * 0.72} ${4.5 + (h - 9) * 0.32}`}
                    fill="none"
                    stroke="rgba(245, 208, 138, 0.5)"
                    strokeWidth={1}
                    strokeDasharray="2.5 2.5"
                  />
                  <g transform={`translate(${w * 0.5}, 4.5) rotate(24)`}>
                    <rect
                      x={-2.8}
                      y={0}
                      width={5.6}
                      height={Math.max(10, h - 10)}
                      rx={1.2}
                      fill="#7D4E28"
                      stroke="#F5D08A"
                      strokeWidth={0.9}
                    />
                    <line
                      x1={-0.6}
                      y1={2}
                      x2={-0.6}
                      y2={Math.max(8, h - 12)}
                      stroke="rgba(30,14,4,0.45)"
                      strokeWidth={0.7}
                    />
                    <circle cx={0} cy={Math.max(6, h - 14)} r={1.3} fill="#F5D08A" />
                  </g>
                </>
              ) : (
                <>
                  <rect
                    x={1}
                    y={3.5}
                    width={w - 2}
                    height={h - 7}
                    rx={1.4}
                    fill="#7C4D27"
                    stroke="#F5D08A"
                    strokeWidth={1}
                  />
                  <line x1={w * 0.34} y1={6} x2={w * 0.34} y2={h - 6} stroke="rgba(35, 16, 5, 0.5)" strokeWidth={0.9} />
                  <line x1={w * 0.66} y1={6} x2={w * 0.66} y2={h - 6} stroke="rgba(255, 215, 170, 0.16)" strokeWidth={0.8} />
                  <rect x={1.4} y={5.5} width={w - 2.8} height={3.2} rx={0.5} fill="#1E293B" stroke="#94A3B8" strokeWidth={0.45} />
                  <rect x={1.4} y={h - 8.7} width={w - 2.8} height={3.2} rx={0.5} fill="#1E293B" stroke="#94A3B8" strokeWidth={0.45} />
                  <circle cx={w * 0.5} cy={h * 0.5} r={2} fill="#F5D08A" stroke="#451A03" strokeWidth={0.6} />
                </>
              )}
            </>
          )}
        </svg>
      </div>
    );
  };

  const activePreviews =
    previewEdgeKeys.length > 0 && previewEdgeMode
      ? previewEdgeKeys.map((key) => renderPreview(key, previewEdgeMode))
      : hoverEdgeKey && hoverEdgeType
      ? [renderPreview(hoverEdgeKey, hoverEdgeType)]
      : null;

  const hasAnyWall =
    wallsByStyle.wall.length > 0 ||
    wallsByStyle.wall_wood.length > 0 ||
    wallsByStyle.wall_cave.length > 0;

  return (
    <div className="pointer-events-none absolute inset-0">
      {/* Unified Multi-Pass SVG Layer for Seamless Wall Joins & Continuous Textures */}
      {hasAnyWall && (
        <svg className="pointer-events-none absolute inset-0 z-[15] h-full w-full overflow-visible">
          <defs>
            {/* Continuous Stone Masonry Pattern */}
            <pattern
              id={`${uid}-pat-wall`}
              width={24}
              height={24}
              patternUnits="userSpaceOnUse"
            >
              <rect width={24} height={24} fill="#212936" />
              <path
                d="M0 12 H24 M12 0 V12 M0 12 V24 M24 12 V24"
                stroke="rgba(0,0,0,0.58)"
                strokeWidth={1.2}
              />
              <path
                d="M1 1.5 H11 M1 13.5 H23 M13 1.5 H23"
                stroke="rgba(226,232,240,0.16)"
                strokeWidth={0.8}
              />
              <circle cx={6} cy={6} r={0.9} fill="rgba(148,163,184,0.14)" />
              <circle cx={18} cy={18} r={0.9} fill="rgba(148,163,184,0.14)" />
            </pattern>

            {/* Continuous Wood Timber Pattern */}
            <pattern
              id={`${uid}-pat-wall_wood`}
              width={20}
              height={20}
              patternUnits="userSpaceOnUse"
            >
              <rect width={20} height={20} fill="#5C381D" />
              <path
                d="M0 4 Q5 2.5 10 4.5 T20 4 M0 10 Q6 11.5 12 9.5 T20 10 M0 16 Q5 14.5 11 16.5 T20 16"
                fill="none"
                stroke="rgba(28,12,3,0.48)"
                strokeWidth={1}
              />
              <path
                d="M0 6.8 Q8 7.8 20 6.5 M0 13.2 Q9 12.2 20 13.5"
                fill="none"
                stroke="rgba(255,214,165,0.15)"
                strokeWidth={0.7}
              />
              <circle cx={5} cy={10} r={1} fill="rgba(28,12,3,0.5)" />
              <circle cx={15} cy={4} r={0.9} fill="rgba(28,12,3,0.5)" />
            </pattern>

            {/* Continuous Cave Rock Pattern */}
            <pattern
              id={`${uid}-pat-wall_cave`}
              width={28}
              height={28}
              patternUnits="userSpaceOnUse"
            >
              <rect width={28} height={28} fill="#352C25" />
              <polygon
                points="0,12 7,4 16,9 24,2 28,11 28,20 19,17 9,23 0,18"
                fill="rgba(15,10,8,0.36)"
              />
              <path
                d="M2 8 L10 5 L17 11 L26 6 M3 21 L12 16 L21 23 L27 18"
                fill="none"
                stroke="rgba(214,199,182,0.2)"
                strokeWidth={0.95}
                strokeLinecap="round"
              />
            </pattern>
          </defs>

          {(['wall_cave', 'wall_wood', 'wall'] as WallStyleType[]).map((styleKey) => {
            const list = wallsByStyle[styleKey];
            if (list.length === 0) return null;
            const meta = WALL_STYLE_META[styleKey];
            const patternUrl = `url(#${uid}-pat-${styleKey})`;

            return (
              <g
                key={styleKey}
                style={{ filter: 'drop-shadow(0 0 3px rgba(0,0,0,0.85))' }}
              >
                {/* Pass 1: Continuous outer border casing across all segments */}
                {list.map((e) => (
                  <line
                    key={`outer-${e.key}`}
                    x1={e.x1}
                    y1={e.y1}
                    x2={e.x2}
                    y2={e.y2}
                    stroke={meta.outerStroke}
                    strokeWidth={thickness + 2}
                    strokeLinecap={meta.lineCap}
                  />
                ))}
                {/* Pass 2: Solid interior fill covers inner border seams at every joint */}
                {list.map((e) => (
                  <line
                    key={`fill-${e.key}`}
                    x1={e.x1}
                    y1={e.y1}
                    x2={e.x2}
                    y2={e.y2}
                    stroke={meta.innerFill}
                    strokeWidth={thickness - 1}
                    strokeLinecap={meta.lineCap}
                  />
                ))}
                {/* Pass 3: World-locked seamless texture overlay */}
                {list.map((e) => (
                  <line
                    key={`tex-${e.key}`}
                    x1={e.x1}
                    y1={e.y1}
                    x2={e.x2}
                    y2={e.y2}
                    stroke={patternUrl}
                    strokeWidth={thickness - 1}
                    strokeLinecap={meta.lineCap}
                    opacity={0.96}
                  />
                ))}
              </g>
            );
          })}
        </svg>
      )}

      {/* Textured Doors & Windows */}
      {openings.map((edge) => renderOpening(edge))}

      {/* Drag / Hover Previews */}
      {activePreviews}
    </div>
  );
};

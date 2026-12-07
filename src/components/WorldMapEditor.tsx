import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Eraser,
  Grid,
  MapPin,
  PaintBucket,
  Plus,
  RefreshCw,
  Route,
  Trash2,
} from 'lucide-react';
import { PoiKind, WorldMapState, WorldPath, WorldPoi, WorldTerrain } from '../types/dnd';
import { generateProceduralWorldMap } from '../data/mapPresets';
import { createId } from '../utils/dice';

interface WorldMapEditorProps {
  maps: WorldMapState[];
  activeMapId: string;
  onSelectMap: (id: string) => void;
  onUpdateMap: (map: WorldMapState) => void;
  onCreateMap: (map: WorldMapState) => void;
  onDeleteMap: (id: string) => void;
}

const TERRAIN_META: Record<
  WorldTerrain,
  { label: string; color: string; accent: string }
> = {
  deep_water: { label: 'Tiefsee', color: '#142B47', accent: '#1D3F66' },
  shallow_water: { label: 'Flachwasser', color: '#1F4B73', accent: '#2D6696' },
  coast: { label: 'Küste / Strand', color: '#C2B280', accent: '#D6C89A' },
  plains: { label: 'Ebene', color: '#587A45', accent: '#6E9258' },
  forest: { label: 'Wald', color: '#2E5233', accent: '#1E3822' },
  hills: { label: 'Hügel', color: '#78724B', accent: '#91895E' },
  mountains: { label: 'Gebirge', color: '#5A5D66', accent: '#D8DDE6' },
  swamp: { label: 'Sumpf', color: '#3B4A38', accent: '#526647' },
  desert: { label: 'Wüste', color: '#B5945B', accent: '#CCA96C' },
  tundra: { label: 'Tundra / Eis', color: '#B8C6D1', accent: '#DCE6EE' },
  volcanic: { label: 'Vulkan / Asche', color: '#382B2B', accent: '#D9532F' },
};

const POI_META: Record<PoiKind, { label: string; symbol: string; color: string }> = {
  city: { label: 'Großstadt', symbol: '★', color: '#F59E0B' },
  village: { label: 'Dorf', symbol: '●', color: '#E2E8F0' },
  fortress: { label: 'Festung', symbol: '■', color: '#94A3B8' },
  ruin: { label: 'Ruine', symbol: '▲', color: '#CBD5E1' },
  dungeon: { label: 'Dungeon', symbol: '◆', color: '#EF4444' },
  port: { label: 'Hafen', symbol: '⚓', color: '#38BDF8' },
  tavern: { label: 'Taverne', symbol: '♦', color: '#FB923C' },
  tower: { label: 'Turm', symbol: '▲', color: '#A78BFA' },
  camp: { label: 'Lager', symbol: '△', color: '#84CC16' },
  danger: { label: 'Gefahr', symbol: '✕', color: '#F87171' },
};

type ToolMode = 'brush' | 'fill' | 'poi' | 'path' | 'erase_poi';

export const WorldMapEditor: React.FC<WorldMapEditorProps> = ({
  maps,
  activeMapId,
  onSelectMap,
  onUpdateMap,
  onCreateMap,
  onDeleteMap,
}) => {
  const activeMap = maps.find((m) => m.id === activeMapId) ?? maps[0];
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [tool, setTool] = useState<ToolMode>('brush');
  const [selectedTerrain, setSelectedTerrain] = useState<WorldTerrain>('forest');
  const [brushSize, setBrushSize] = useState<1 | 3 | 5>(1);
  const [selectedPoiKind, setSelectedPoiKind] = useState<PoiKind>('city');
  const [poiLabelInput, setPoiLabelInput] = useState('Neuer Ort');
  const [pathKind, setPathKind] = useState<'road' | 'trail' | 'river'>('road');
  const [draftPathPoints, setDraftPathPoints] = useState<{ x: number; y: number }[]>([]);
  const [selectedPoiId, setSelectedPoiId] = useState<string | null>(null);
  const [isPainting, setIsPainting] = useState(false);
  const [hoverCell, setHoverCell] = useState<{ x: number; y: number } | null>(null);

  const cellSize = 26;
  const width = activeMap.cols * cellSize;
  const height = activeMap.rows * cellSize;

  // Render map onto HTML5 canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);

    // 1. Draw terrain tiles + deterministic micro-detail
    for (let y = 0; y < activeMap.rows; y++) {
      for (let x = 0; x < activeMap.cols; x++) {
        const t = activeMap.terrain[y * activeMap.cols + x] || 'deep_water';
        const meta = TERRAIN_META[t];
        const px = x * cellSize;
        const py = y * cellSize;

        ctx.fillStyle = meta.color;
        ctx.fillRect(px, py, cellSize, cellSize);

        // Organic terrain glyph details
        const hash = ((x * 73856093) ^ (y * 19349663)) & 255;
        ctx.strokeStyle = meta.accent;
        ctx.fillStyle = meta.accent;
        ctx.lineWidth = 1.2;

        if (t === 'forest') {
          // Two small pine triangles
          ctx.beginPath();
          ctx.moveTo(px + 9, py + 5);
          ctx.lineTo(px + 4, py + 16);
          ctx.lineTo(px + 14, py + 16);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(px + 18, py + 9);
          ctx.lineTo(px + 13, py + 21);
          ctx.lineTo(px + 23, py + 21);
          ctx.closePath();
          ctx.fill();
        } else if (t === 'mountains') {
          ctx.beginPath();
          ctx.moveTo(px + 3, py + 22);
          ctx.lineTo(px + 13, py + 4);
          ctx.lineTo(px + 23, py + 22);
          ctx.closePath();
          ctx.fillStyle = '#444750';
          ctx.fill();
          // Snow cap
          ctx.beginPath();
          ctx.moveTo(px + 9, py + 11);
          ctx.lineTo(px + 13, py + 4);
          ctx.lineTo(px + 17, py + 11);
          ctx.closePath();
          ctx.fillStyle = meta.accent;
          ctx.fill();
        } else if (t === 'hills') {
          ctx.beginPath();
          ctx.arc(px + 13, py + 18, 8, Math.PI, 0);
          ctx.stroke();
        } else if (t === 'deep_water' || t === 'shallow_water') {
          if (hash % 3 === 0) {
            ctx.beginPath();
            ctx.moveTo(px + 5, py + 13);
            ctx.quadraticCurveTo(px + 13, py + 10, px + 21, py + 13);
            ctx.stroke();
          }
        } else if (t === 'desert') {
          ctx.beginPath();
          ctx.moveTo(px + 4, py + 16);
          ctx.quadraticCurveTo(px + 13, py + 11, px + 22, py + 16);
          ctx.stroke();
        } else if (t === 'swamp') {
          ctx.fillRect(px + 7, py + 12, 2, 7);
          ctx.fillRect(px + 16, py + 8, 2, 8);
        } else if (t === 'volcanic') {
          ctx.beginPath();
          ctx.moveTo(px + 6, py + 20);
          ctx.lineTo(px + 13, py + 7);
          ctx.lineTo(px + 20, py + 20);
          ctx.stroke();
        }
      }
    }

    // 2. Grid lines
    if (activeMap.showGrid) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= activeMap.cols; x++) {
        ctx.beginPath();
        ctx.moveTo(x * cellSize + 0.5, 0);
        ctx.lineTo(x * cellSize + 0.5, height);
        ctx.stroke();
      }
      for (let y = 0; y <= activeMap.rows; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * cellSize + 0.5);
        ctx.lineTo(width, y * cellSize + 0.5);
        ctx.stroke();
      }
    }

    // 3. Paths (roads, trails, rivers)
    const renderPath = (pts: { x: number; y: number }[], kind: WorldPath['kind']) => {
      if (pts.length < 2) return;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (kind === 'river') {
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 5;
      } else if (kind === 'road') {
        ctx.strokeStyle = '#D4A14B';
        ctx.lineWidth = 3.5;
      } else {
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
      }
      ctx.beginPath();
      pts.forEach((pt, idx) => {
        const cx = pt.x * cellSize + cellSize / 2;
        const cy = pt.y * cellSize + cellSize / 2;
        if (idx === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      });
      ctx.stroke();
      ctx.restore();
    };

    activeMap.paths.forEach((p) => renderPath(p.points, p.kind));
    if (draftPathPoints.length > 0) {
      renderPath(draftPathPoints, pathKind);
      draftPathPoints.forEach((pt) => {
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(pt.x * cellSize + cellSize / 2, pt.y * cellSize + cellSize / 2, 4, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // 4. Hover brush preview
    if (hoverCell && (tool === 'brush' || tool === 'fill')) {
      const r = tool === 'fill' ? 0 : Math.floor(brushSize / 2);
      ctx.strokeStyle = 'rgba(212, 161, 75, 0.9)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(
        (hoverCell.x - r) * cellSize + 1,
        (hoverCell.y - r) * cellSize + 1,
        (r * 2 + 1) * cellSize - 2,
        (r * 2 + 1) * cellSize - 2
      );
    }

    // 5. POIs
    activeMap.pois.forEach((poi) => {
      const meta = POI_META[poi.kind];
      const cx = poi.x * cellSize + cellSize / 2;
      const cy = poi.y * cellSize + cellSize / 2;
      const isSelected = poi.id === selectedPoiId;

      ctx.fillStyle = '#0D1015';
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isSelected ? '#FFFFFF' : meta.color;
      ctx.lineWidth = isSelected ? 2.5 : 1.5;
      ctx.stroke();

      ctx.fillStyle = meta.color;
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(meta.symbol, cx, cy + 0.5);

      // Label with readable dark backing
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      const textWidth = ctx.measureText(poi.label).width;
      ctx.fillStyle = 'rgba(13, 16, 21, 0.82)';
      ctx.fillRect(cx - textWidth / 2 - 4, cy + 12, textWidth + 8, 16);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(poi.label, cx, cy + 20);
    });
  }, [activeMap, draftPathPoints, hoverCell, brushSize, tool, pathKind, selectedPoiId, width, height]);

  const getCellFromEvent = (e: React.MouseEvent<HTMLCanvasElement>): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = Math.floor(((e.clientX - rect.left) * scaleX) / cellSize);
    const y = Math.floor(((e.clientY - rect.top) * scaleY) / cellSize);
    if (x < 0 || x >= activeMap.cols || y < 0 || y >= activeMap.rows) return null;
    return { x, y };
  };

  const paintAt = (cx: number, cy: number) => {
    const radius = Math.floor(brushSize / 2);
    const nextTerrain = [...activeMap.terrain];
    let changed = false;

    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const tx = cx + dx;
        const ty = cy + dy;
        if (tx >= 0 && tx < activeMap.cols && ty >= 0 && ty < activeMap.rows) {
          const idx = ty * activeMap.cols + tx;
          if (nextTerrain[idx] !== selectedTerrain) {
            nextTerrain[idx] = selectedTerrain;
            changed = true;
          }
        }
      }
    }

    if (changed) {
      onUpdateMap({ ...activeMap, terrain: nextTerrain });
    }
  };

  const floodFill = (startX: number, startY: number) => {
    const target = activeMap.terrain[startY * activeMap.cols + startX];
    if (target === selectedTerrain) return;
    const nextTerrain = [...activeMap.terrain];
    const queue: [number, number][] = [[startX, startY]];
    const visited = new Set<number>();

    while (queue.length > 0) {
      const [x, y] = queue.shift()!;
      const idx = y * activeMap.cols + x;
      if (visited.has(idx)) continue;
      visited.add(idx);
      if (nextTerrain[idx] !== target) continue;
      nextTerrain[idx] = selectedTerrain;

      if (x > 0) queue.push([x - 1, y]);
      if (x < activeMap.cols - 1) queue.push([x + 1, y]);
      if (y > 0) queue.push([x, y - 1]);
      if (y < activeMap.rows - 1) queue.push([x, y + 1]);
    }
    onUpdateMap({ ...activeMap, terrain: nextTerrain });
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const cell = getCellFromEvent(e);
    if (!cell) return;

    if (tool === 'brush') {
      setIsPainting(true);
      paintAt(cell.x, cell.y);
    } else if (tool === 'fill') {
      floodFill(cell.x, cell.y);
    } else if (tool === 'poi') {
      const existing = activeMap.pois.find((p) => p.x === cell.x && p.y === cell.y);
      if (existing) {
        setSelectedPoiId(existing.id);
        return;
      }
      const newPoi: WorldPoi = {
        id: createId('poi'),
        x: cell.x,
        y: cell.y,
        kind: selectedPoiKind,
        label: poiLabelInput.trim() || POI_META[selectedPoiKind].label,
      };
      onUpdateMap({ ...activeMap, pois: [...activeMap.pois, newPoi] });
      setSelectedPoiId(newPoi.id);
    } else if (tool === 'erase_poi') {
      const filtered = activeMap.pois.filter(
        (p) => Math.abs(p.x - cell.x) > 0 || Math.abs(p.y - cell.y) > 0
      );
      if (filtered.length !== activeMap.pois.length) {
        onUpdateMap({ ...activeMap, pois: filtered });
      }
    } else if (tool === 'path') {
      setDraftPathPoints((prev) => [...prev, cell]);
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const cell = getCellFromEvent(e);
    setHoverCell(cell);
    if (isPainting && tool === 'brush' && cell) {
      paintAt(cell.x, cell.y);
    }
  };

  const commitDraftPath = () => {
    if (draftPathPoints.length < 2) {
      setDraftPathPoints([]);
      return;
    }
    const newPath: WorldPath = {
      id: createId('path'),
      kind: pathKind,
      points: draftPathPoints,
    };
    onUpdateMap({ ...activeMap, paths: [...activeMap.paths, newPath] });
    setDraftPathPoints([]);
  };

  const exportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `${activeMap.name.toLowerCase().replace(/\s+/g, '_')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const selectedPoi = activeMap.pois.find((p) => p.id === selectedPoiId) ?? null;

  return (
    <div className="flex flex-col gap-4">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Weltkarte auswählen"
            value={activeMap.id}
            onChange={(e) => onSelectMap(e.target.value)}
            className="h-10 rounded-lg border border-slate-700 bg-[#161B22] px-3 text-sm font-medium text-slate-100 focus:border-[#D4A14B] focus:outline-none"
          >
            {maps.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <input
            type="text"
            aria-label="Kartenname"
            value={activeMap.name}
            onChange={(e) => onUpdateMap({ ...activeMap, name: e.target.value })}
            className="h-10 w-48 rounded-lg border border-slate-700 bg-[#161B22] px-3 text-sm text-slate-100 focus:border-[#D4A14B] focus:outline-none"
          />

          <button
            type="button"
            onClick={() => onCreateMap(generateProceduralWorldMap(`Region ${maps.length + 1}`))}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-700 bg-[#161B22] px-3 text-sm font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4 text-[#D4A14B]" />
            Neue Karte
          </button>

          {maps.length > 1 && (
            <button
              type="button"
              onClick={() => onDeleteMap(activeMap.id)}
              title="Aktuelle Karte löschen"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-800 bg-[#161B22] px-3 text-sm text-slate-400 transition-colors hover:border-red-800 hover:text-red-400 whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onUpdateMap({ ...activeMap, showGrid: !activeMap.showGrid })}
            className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeMap.showGrid
                ? 'border-[#D4A14B]/60 bg-[#D4A14B]/15 text-[#F5D08A]'
                : 'border-slate-700 bg-[#161B22] text-slate-300'
            }`}
          >
            <Grid className="h-4 w-4" />
            Raster
          </button>

          <button
            type="button"
            onClick={() => {
              const fresh = generateProceduralWorldMap(activeMap.name, activeMap.cols, activeMap.rows);
              onUpdateMap({ ...fresh, id: activeMap.id });
            }}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-700 bg-[#161B22] px-3 text-sm font-medium text-slate-200 transition-colors hover:border-slate-500 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-4 w-4" />
            Landschaft neu würfeln
          </button>

          <button
            type="button"
            onClick={exportPng}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#D4A14B] px-4 text-sm font-semibold text-[#0D1015] transition-colors hover:bg-[#E0B15E] whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" />
            PNG Export
          </button>
        </div>
      </div>

      {/* Editor Layout */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[280px_1fr]">
        {/* Left Tool Panel */}
        <div className="flex flex-col gap-5 rounded-xl border border-slate-800 bg-[#161B22] p-4">
          {/* Tool Mode Switcher */}
          <div>
            <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-400">Werkzeug</h3>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'brush', label: 'Pinsel', icon: PaintBucket },
                { id: 'fill', label: 'Füllen', icon: PaintBucket },
                { id: 'poi', label: 'Ort setzen', icon: MapPin },
                { id: 'path', label: 'Weg / Fluss', icon: Route },
                { id: 'erase_poi', label: 'Ort löschen', icon: Eraser },
              ].map((item) => {
                const Icon = item.icon;
                const active = tool === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTool(item.id as ToolMode);
                      setDraftPathPoints([]);
                    }}
                    className={`flex h-9 items-center gap-2 rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#D4A14B] text-[#0D1015]'
                        : 'bg-[#0D1015] text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Terrain Palette */}
          {(tool === 'brush' || tool === 'fill') && (
            <>
              {tool === 'brush' && (
                <div>
                  <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-400">
                    Pinselgröße
                  </h3>
                  <div className="grid grid-cols-3 gap-1.5">
                    {([1, 3, 5] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setBrushSize(sz)}
                        className={`h-9 rounded-lg text-xs font-mono-num font-medium transition-colors ${
                          brushSize === sz
                            ? 'bg-slate-200 text-slate-950'
                            : 'bg-[#0D1015] text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {sz}×{sz}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-400">
                  Landschaftstypen
                </h3>
                <div className="grid grid-cols-1 gap-1">
                  {(Object.keys(TERRAIN_META) as WorldTerrain[]).map((t) => {
                    const meta = TERRAIN_META[t];
                    const active = selectedTerrain === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setSelectedTerrain(t)}
                        className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                          active
                            ? 'bg-slate-800 text-white ring-1 ring-[#D4A14B]'
                            : 'text-slate-300 hover:bg-[#0D1015]'
                        }`}
                      >
                        <span
                          className="h-4 w-4 shrink-0 rounded border border-white/20"
                          style={{ backgroundColor: meta.color }}
                        />
                        <span>{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* POI Controls */}
          {tool === 'poi' && (
            <div className="flex flex-col gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-400">
                  Ortsname
                </label>
                <input
                  type="text"
                  value={poiLabelInput}
                  onChange={(e) => setPoiLabelInput(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-3 text-sm text-slate-100 focus:border-[#D4A14B] focus:outline-none"
                />
              </div>
              <div>
                <h3 className="mb-1.5 text-xs font-semibold text-slate-400">Symbol</h3>
                <div className="grid grid-cols-2 gap-1.5">
                  {(Object.keys(POI_META) as PoiKind[]).map((k) => {
                    const meta = POI_META[k];
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setSelectedPoiKind(k)}
                        className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                          selectedPoiKind === k
                            ? 'bg-slate-800 text-white ring-1 ring-[#D4A14B]'
                            : 'bg-[#0D1015] text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <span style={{ color: meta.color }}>{meta.symbol}</span>
                        <span className="truncate">{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Path Controls */}
          {tool === 'path' && (
            <div className="flex flex-col gap-3">
              <div>
                <h3 className="mb-1.5 text-xs font-semibold text-slate-400">Linienart</h3>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'road', label: 'Straße' },
                    { id: 'trail', label: 'Pfad' },
                    { id: 'river', label: 'Fluss' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPathKind(item.id as 'road' | 'trail' | 'river')}
                      className={`h-9 rounded-lg text-xs font-medium ${
                        pathKind === item.id
                          ? 'bg-[#D4A14B] text-[#0D1015]'
                          : 'bg-[#0D1015] text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-xs leading-relaxed text-slate-400">
                Klicke mehrere Punkte auf der Karte an, um Wegpunkte zu setzen ({draftPathPoints.length} Punkte).
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={commitDraftPath}
                  disabled={draftPathPoints.length < 2}
                  className="h-9 flex-1 rounded-lg bg-[#D4A14B] px-3 text-xs font-semibold text-[#0D1015] disabled:opacity-40"
                >
                  Weg speichern
                </button>
                <button
                  type="button"
                  onClick={() => setDraftPathPoints([])}
                  className="h-9 rounded-lg border border-slate-700 px-3 text-xs text-slate-300 hover:bg-slate-800"
                >
                  Abbrechen
                </button>
              </div>
              {activeMap.paths.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateMap({
                      ...activeMap,
                      paths: activeMap.paths.slice(0, -1),
                    })
                  }
                  className="h-8 rounded-lg border border-slate-800 text-xs text-slate-400 hover:text-red-400"
                >
                  Letzten Weg entfernen
                </button>
              )}
            </div>
          )}

          {/* Selected POI Editor */}
          {selectedPoi && (
            <div className="border-t border-slate-800 pt-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#D4A14B]">Ausgewählter Ort</span>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateMap({
                      ...activeMap,
                      pois: activeMap.pois.filter((p) => p.id !== selectedPoi.id),
                    });
                    setSelectedPoiId(null);
                  }}
                  className="text-xs text-red-400 hover:underline"
                >
                  Entfernen
                </button>
              </div>
              <input
                type="text"
                value={selectedPoi.label}
                onChange={(e) =>
                  onUpdateMap({
                    ...activeMap,
                    pois: activeMap.pois.map((p) =>
                      p.id === selectedPoi.id ? { ...p, label: e.target.value } : p
                    ),
                  })
                }
                className="mb-2 h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 text-sm text-white focus:border-[#D4A14B] focus:outline-none"
              />
              <textarea
                rows={2}
                placeholder="Spielleiter-Notiz zu diesem Ort..."
                value={selectedPoi.note || ''}
                onChange={(e) =>
                  onUpdateMap({
                    ...activeMap,
                    pois: activeMap.pois.map((p) =>
                      p.id === selectedPoi.id ? { ...p, note: e.target.value } : p
                    ),
                  })
                }
                className="w-full rounded-lg border border-slate-700 bg-[#0D1015] p-2 text-xs text-slate-200 focus:border-[#D4A14B] focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* Main Canvas Viewport */}
        <div className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-[#11151C] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>
              Kartengröße: <strong className="font-mono-num text-slate-200">{activeMap.cols}×{activeMap.rows}</strong> Felder · Orte: <strong className="font-mono-num text-slate-200">{activeMap.pois.length}</strong>
            </span>
            {hoverCell && (
              <span className="font-mono-num">
                Feld ({hoverCell.x + 1}, {hoverCell.y + 1}) ·{' '}
                {TERRAIN_META[activeMap.terrain[hoverCell.y * activeMap.cols + hoverCell.x]]?.label}
              </span>
            )}
          </div>
          <div className="overflow-auto rounded-lg border border-slate-800 bg-[#0D1015]">
            <canvas
              ref={canvasRef}
              width={width}
              height={height}
              onMouseDown={handleCanvasMouseDown}
              onMouseMove={handleCanvasMouseMove}
              onMouseUp={() => setIsPainting(false)}
              onMouseLeave={() => {
                setIsPainting(false);
                setHoverCell(null);
              }}
              className="block max-w-full cursor-crosshair"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Expand,
  Maximize2,
  Minimize2,
  RotateCcw,
  Shrink,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { BattleMapState } from '../types/dnd';
import { BATTLE_TILE_META, tileBorderColor } from '../data/battlemapTiles';
import { createEmptyBattleMap } from '../data/mapPresets';
import {
  computePlayerVisibilityAndLight,
  isTokenVisibleToPlayers,
} from '../utils/lineOfSight';
import { BattlemapEdgesOverlay } from './BattlemapEdgesOverlay';
import { BattleObjectLayer, FloorTextureLayer } from './BattlemapTileDecor';
import { TokenDamageCracks } from './TokenDamageCracks';

function loadBattlemapFromStorage(): BattleMapState {
  try {
    const raw = window.localStorage.getItem('dm_battlemap');
    if (raw) return JSON.parse(raw) as BattleMapState;
  } catch {
    // Ignore storage read errors
  }
  return createEmptyBattleMap();
}

export const PlayerBattlemapView: React.FC = () => {
  const [battlemap, setBattlemap] = useState<BattleMapState>(loadBattlemapFromStorage);
  const [zoom, setZoom] = useState(1);
  const [showGrid, setShowGrid] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('dm_show_grid') === 'true';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'dm_show_grid') setShowGrid(e.newValue === 'true');
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [fitMode, setFitMode] = useState<'contain' | 'cover'>('contain');
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );
  const [hudActive, setHudActive] = useState(true);
  const [viewportSize, setViewportSize] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1920,
    height: typeof window !== 'undefined' ? window.innerHeight : 1080,
  }));

  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const fullscreenDismissedRef = useRef(false);
  const wasFullscreenRef = useRef(false);
  const hudTimerRef = useRef<number | null>(null);

  const revealHud = useCallback(() => {
    setHudActive(true);
    if (hudTimerRef.current !== null) {
      window.clearTimeout(hudTimerRef.current);
    }
    hudTimerRef.current = window.setTimeout(() => {
      setHudActive(false);
    }, 2800);
  }, []);

  const enterFullscreen = useCallback(async () => {
    if (typeof document === 'undefined' || document.fullscreenElement) return;
    try {
      await document.documentElement.requestFullscreen?.();
      fullscreenDismissedRef.current = false;
    } catch {
      // Browser blocked automatic fullscreen without direct gesture
    }
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (typeof document === 'undefined') return;
    try {
      if (document.fullscreenElement) {
        fullscreenDismissedRef.current = true;
        await document.exitFullscreen();
      } else {
        fullscreenDismissedRef.current = false;
        await document.documentElement.requestFullscreen?.();
      }
    } catch {
      // Ignore fullscreen toggle errors
    }
  }, []);

  const handleExitMonitor = useCallback(async () => {
    fullscreenDismissedRef.current = true;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore exit fullscreen error
    }

    window.close();

    // Fallback if browser blocks closing a non-script-opened tab
    window.setTimeout(() => {
      if (!window.closed) {
        window.location.href = window.location.pathname;
      }
    }, 120);
  }, []);

  // Attempt automatic fullscreen on mount + track viewport & fullscreen state
  useEffect(() => {
    enterFullscreen();
    revealHud();

    const updateSize = () => {
      setViewportSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    const onFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement);
      if (wasFullscreenRef.current && !active) {
        fullscreenDismissedRef.current = true;
      }
      wasFullscreenRef.current = active;
      setIsFullscreen(active);
      updateSize();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      }
    };

    window.addEventListener('resize', updateSize);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('keydown', onKeyDown);

    return () => {
      if (hudTimerRef.current !== null) {
        window.clearTimeout(hudTimerRef.current);
      }
      window.removeEventListener('resize', updateSize);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [enterFullscreen, revealHud, toggleFullscreen]);

  // Listen for live map updates from DM screen
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'dm_battlemap' && e.newValue) {
        try {
          setBattlemap(JSON.parse(e.newValue) as BattleMapState);
        } catch {
          // Ignore malformed JSON
        }
      }
    };
    window.addEventListener('storage', onStorage);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel('meisterschirm_battlemap_sync');
      channel.onmessage = (event) => {
        if (event.data?.type === 'APP_QUIT') {
          window.close();
          return;
        }
        if (event.data?.type === 'BATTLEMAP_SYNC' && event.data.battlemap) {
          setBattlemap(event.data.battlemap as BattleMapState);
        }
      };
    }

    return () => {
      window.removeEventListener('storage', onStorage);
      channel?.close();
    };
  }, []);

  const cellSize = 48;
  const baseMapWidth = Math.max(1, battlemap.cols * cellSize);
  const baseMapHeight = Math.max(1, battlemap.rows * cellSize);

  const fitScale = useMemo(() => {
    const scaleX = viewportSize.width / baseMapWidth;
    const scaleY = viewportSize.height / baseMapHeight;
    return fitMode === 'cover' ? Math.max(scaleX, scaleY) : Math.min(scaleX, scaleY);
  }, [viewportSize.width, viewportSize.height, baseMapWidth, baseMapHeight, fitMode]);

  // Beim Wechsel der Karte / Rastergröße / des Startpunkts: Ansicht auf den im Map-Creator
  // gesetzten Startpunkt der Spielertokens zentrieren (ohne Startpunkt: ganze Karte mittig).
  const startX = battlemap.startPosition?.x;
  const startY = battlemap.startPosition?.y;
  const fitScaleRef = useRef(fitScale);
  fitScaleRef.current = fitScale;
  useEffect(() => {
    const hasStart =
      startX !== undefined &&
      startY !== undefined &&
      startX >= 0 &&
      startY >= 0 &&
      startX < battlemap.cols &&
      startY < battlemap.rows;
    if (!hasStart) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    // Mindestens ~64 px pro Kachel auf dem Monitor, damit der Startpunkt wirklich die Mitte ist
    const baseScale = fitScaleRef.current;
    const nextZoom = Math.min(6, Math.max(1, 64 / (cellSize * baseScale)));
    const scale = baseScale * nextZoom;
    const mapW = battlemap.cols * cellSize;
    const mapH = battlemap.rows * cellSize;
    const maxX = Math.max(0, (mapW * scale - viewportSize.width) / 2);
    const maxY = Math.max(0, (mapH * scale - viewportSize.height) / 2);
    const wantX = (mapW / 2 - (startX + 0.5) * cellSize) * scale;
    const wantY = (mapH / 2 - (startY + 0.5) * cellSize) * scale;
    setZoom(nextZoom);
    setPan({
      x: Math.round(Math.min(maxX, Math.max(-maxX, wantX))),
      y: Math.round(Math.min(maxY, Math.max(-maxY, wantY))),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [battlemap.id, battlemap.cols, battlemap.rows, startX, startY]);

  const effectiveScale = fitScale * zoom;

  // Kartenkanten bleiben fest: Die Karte lässt sich nur so weit verschieben, wie sie das Bild füllt –
  // nie ins Leere links/oben/rechts/unten. Ist sie kleiner als das Bild, bleibt sie mittig.
  const clampPan = (x: number, y: number, scale: number) => {
    const maxX = Math.max(0, (baseMapWidth * scale - viewportSize.width) / 2);
    const maxY = Math.max(0, (baseMapHeight * scale - viewportSize.height) / 2);
    return {
      x: Math.round(Math.min(maxX, Math.max(-maxX, x))),
      y: Math.round(Math.min(maxY, Math.max(-maxY, y))),
    };
  };

  // visibleCells: cell in player sight (or un-fogged if no player tokens); dissolves dynamically as players move/open doors
  // torchLight / torchColorLight: multi-color ambient light cast by torches, passing through glass windows
  const { visibleCells, torchLight, torchColorLight } = useMemo(
    () => computePlayerVisibilityAndLight(battlemap),
    [battlemap]
  );

  return (
    <div
      className="relative flex h-screen w-screen select-none items-center justify-center overflow-hidden bg-[#05070A]"
      onMouseDown={(e) => {
        revealHud();
        pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
        setIsPanning(true);
        setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
      }}
      onMouseMove={(e) => {
        revealHud();
        if (!isPanning) return;
        setPan(clampPan(e.clientX - panStart.x, e.clientY - panStart.y, effectiveScale));
      }}
      onMouseUp={(e) => {
        setIsPanning(false);
        const start = pointerDownPosRef.current;
        pointerDownPosRef.current = null;
        if (
          start &&
          !isFullscreen &&
          !fullscreenDismissedRef.current &&
          Math.hypot(e.clientX - start.x, e.clientY - start.y) < 5
        ) {
          enterFullscreen();
        }
      }}
      onMouseLeave={() => {
        setIsPanning(false);
        pointerDownPosRef.current = null;
      }}
      onWheel={(e) => {
        revealHud();
        // Zoom auf die Mausposition: der Punkt unter dem Mauszeiger bleibt an seiner Stelle
        const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
        const nextZoom = Math.min(6, Math.max(0.5, Number((zoom * factor).toFixed(3))));
        if (nextZoom === zoom) return;
        const nextScale = fitScale * nextZoom;
        const cx = viewportSize.width / 2;
        const cy = viewportSize.height / 2;
        const localX = (e.clientX - cx - pan.x) / effectiveScale;
        const localY = (e.clientY - cy - pan.y) / effectiveScale;
        setZoom(nextZoom);
        setPan(
          clampPan(
            e.clientX - cx - localX * nextScale,
            e.clientY - cy - localY * nextScale,
            nextScale
          )
        );
      }}
    >
      {/* Clean Battlemap Canvas auto-scaled to fill the monitor */}
      <div
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${effectiveScale})`,
          transformOrigin: 'center center',
          willChange: 'transform',
        }}
        className={`relative shadow-2xl ${
          isPanning ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div
          className="relative"
          style={{
            width: baseMapWidth,
            height: baseMapHeight,
            display: 'grid',
            gridTemplateColumns: `repeat(${battlemap.cols}, ${cellSize}px)`,
            gridTemplateRows: `repeat(${battlemap.rows}, ${cellSize}px)`,
          }}
        >
          {battlemap.tiles.map((tile, idx) => {
            const x = idx % battlemap.cols;
            const y = Math.floor(idx / battlemap.cols);
            const cellKey = `${x},${y}`;
            const meta = BATTLE_TILE_META[tile];
            const customColor = battlemap.tileColors?.[cellKey];
            const bgColor = tile === 'empty' ? 'transparent' : customColor || meta.bg;
            const borderCol = tileBorderColor(tile, showGrid);
            const cellObject = battlemap.objects?.[cellKey];
            const isVisible = visibleCells[idx];
            const cellLight = torchColorLight[idx];
            const light = torchLight[idx] ?? 0;
            return (
              <div
                key={idx}
                style={{ backgroundColor: bgColor, borderColor: borderCol }}
                className="relative border-[0.5px]"
              >
                {tile !== 'empty' && <FloorTextureLayer tile={tile} x={x} y={y} />}
                {isVisible && light > 0 && cellLight && (
                  <div
                    className="pointer-events-none absolute inset-0 z-[3]"
                    style={{
                      backgroundColor: `rgba(${cellLight.r}, ${cellLight.g}, ${cellLight.b}, ${(light * 0.27).toFixed(3)})`,
                      boxShadow: `inset 0 0 16px rgba(${cellLight.r}, ${cellLight.g}, ${cellLight.b}, ${(light * 0.24).toFixed(3)})`,
                    }}
                  />
                )}
                {isVisible && light <= 0.04 && (
                  <div className="pointer-events-none absolute inset-0 z-[3] bg-[#04060B]/28" />
                )}
                {tile === 'pillar' && !cellObject && isVisible && (
                  <BattleObjectLayer objectType="pillar" />
                )}
                {tile === 'door' && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    {battlemap.openDoors?.includes(idx) ? (
                      <div className="relative flex h-1 w-full items-center justify-between border border-[#D4A14B]/50 bg-[#D4A14B]/30 px-1">
                        <span className="text-[9px] font-bold text-[#F5D08A]">/</span>
                      </div>
                    ) : (
                      <div className="relative inset-x-1 flex h-2.5 w-[calc(100%-8px)] items-center justify-center rounded-sm border border-[#F5D08A]/70 bg-[#8C5E35] shadow-sm">
                        <div className="h-1 w-1 rounded-full bg-[#F5D08A]" />
                      </div>
                    )}
                  </div>
                )}
                {tile === 'window' && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-1">
                    <div
                      className="relative flex h-2 w-full items-center justify-center rounded-sm border"
                      style={
                        isVisible && light > 0 && cellLight
                          ? {
                              borderColor: `rgb(${cellLight.r}, ${cellLight.g}, ${cellLight.b})`,
                              backgroundColor: `rgba(${cellLight.r}, ${cellLight.g}, ${cellLight.b}, 0.42)`,
                              boxShadow: `0 0 10px rgba(${cellLight.r}, ${cellLight.g}, ${cellLight.b}, 0.55)`,
                            }
                          : {
                              borderColor: 'rgba(56, 189, 248, 0.9)',
                              backgroundColor: 'rgba(56, 189, 248, 0.3)',
                              boxShadow: '0 0 8px rgba(56, 189, 248, 0.35)',
                            }
                      }
                    >
                      <div className="h-full w-0.5 bg-white/80" />
                    </div>
                  </div>
                )}
                {tile === 'difficult' && (
                  <div className="absolute inset-0 bg-[radial-gradient(#9CA3AF_1px,transparent_1px)] [background-size:8px_8px] opacity-35" />
                )}
                {isVisible && (
                  <BattleObjectLayer
                    objectType={cellObject}
                    torchColor={battlemap.torchColors?.[cellKey]}
                    x={x}
                    y={y}
                    allObjects={battlemap.objects}
                  />
                )}
                {!isVisible && (
                  <div className="pointer-events-none absolute inset-0 z-20 bg-[#05070A]" />
                )}
              </div>
            );
          })}

          <BattlemapEdgesOverlay
            edges={battlemap.edges}
            openEdgeDoors={battlemap.openEdgeDoors}
            cellPx={cellSize}
            cols={battlemap.cols}
            rows={battlemap.rows}
            torchColorLight={torchColorLight}
            visibleCells={visibleCells}
          />

          {battlemap.tokens.map((tok) => {
            if (!isTokenVisibleToPlayers(battlemap, tok)) {
              return null;
            }
            const pxSize = tok.size * cellSize;
            const stage = tok.damageStage ?? 0;
            return (
              <div
                key={tok.id}
                style={{
                  left: tok.x * cellSize + 3,
                  top: tok.y * cellSize + 3,
                  width: pxSize - 6,
                  height: pxSize - 6,
                  backgroundColor: tok.color,
                }}
                className={`absolute z-10 flex items-center justify-center rounded-full border-2 shadow-lg ${
                  stage === 4
                    ? 'border-red-700/80 opacity-50 grayscale'
                    : stage === 3
                    ? 'border-red-500 ring-2 ring-red-500/60'
                    : stage === 2
                    ? 'border-amber-400/90'
                    : 'border-white/85'
                }`}
              >
                {tok.imageUrl ? (
                  <img
                    src={tok.imageUrl}
                    alt={tok.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full rounded-full object-cover"
                  />
                ) : (
                  <span className="text-sm font-bold tracking-tight text-white drop-shadow">
                    {tok.shortLabel}
                  </span>
                )}
                <TokenDamageCracks
                  stage={stage}
                  isPlayer={tok.kind === 'player'}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Prompt for OS fullscreen if browser blocked automatic fullscreen on window open */}
      {!isFullscreen && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          onMouseUp={(e) => e.stopPropagation()}
          className="fixed top-4 left-1/2 z-40 -translate-x-1/2"
        >
          <button
            type="button"
            onClick={enterFullscreen}
            className="inline-flex items-center gap-2 rounded-lg border border-[#D4A14B]/70 bg-[#11151C]/95 px-4 py-2 text-xs font-semibold text-[#F5D08A] shadow-2xl backdrop-blur-sm transition-colors hover:bg-[#D4A14B] hover:text-[#0D1015]"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span>Vollbild aktivieren (F)</span>
          </button>
        </div>
      )}

      {/* Top-Right Fullscreen Toggle & Beenden Button */}
      <div
        onMouseDown={(e) => e.stopPropagation()}
        onMouseUp={(e) => e.stopPropagation()}
        className={`fixed top-4 right-4 z-40 flex items-center gap-2 transition-opacity duration-300 ${
          hudActive ? 'opacity-100' : 'opacity-25 hover:opacity-100'
        }`}
      >
        <button
          type="button"
          onClick={toggleFullscreen}
          title={isFullscreen ? 'Vollbild verlassen (F)' : 'Vollbild aktivieren (F)'}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#11151C]/90 px-3 text-xs font-medium text-slate-200 shadow-lg backdrop-blur-sm transition-colors hover:border-[#D4A14B] hover:text-white"
        >
          {isFullscreen ? (
            <>
              <Minimize2 className="h-3.5 w-3.5 text-[#D4A14B]" />
              <span>Fenster</span>
            </>
          ) : (
            <>
              <Maximize2 className="h-3.5 w-3.5 text-[#D4A14B]" />
              <span>Vollbild</span>
            </>
          )}
        </button>
        <button
          type="button"
          onClick={handleExitMonitor}
          title="2. Monitor beenden und schließen"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-800/80 bg-[#1A1014]/90 px-3.5 text-xs font-semibold text-red-200 shadow-lg backdrop-blur-sm transition-colors hover:border-red-500 hover:bg-red-700 hover:text-white"
        >
          <X className="h-4 w-4" />
          <span>Beenden</span>
        </button>
      </div>

      {/* Minimal Floating Scaling & Zoom Controls */}
      <div
        onMouseDown={(e) => e.stopPropagation()}
        onMouseUp={(e) => e.stopPropagation()}
        className={`fixed bottom-4 right-4 z-30 flex items-center gap-1 rounded-lg border border-slate-800 bg-[#11151C]/90 p-1 shadow-xl backdrop-blur-sm transition-opacity duration-300 ${
          hudActive ? 'opacity-100' : 'opacity-25 hover:opacity-100'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            setFitMode((m) => (m === 'contain' ? 'cover' : 'contain'));
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          title={
            fitMode === 'contain'
              ? 'Bildschirm komplett ausfüllen (ohne schwarze Ränder)'
              : 'Gesamte Karte vollständig einpassen'
          }
          className={`inline-flex h-8 items-center gap-1 rounded px-2 text-xs font-medium transition-colors ${
            fitMode === 'cover'
              ? 'bg-[#D4A14B] text-[#0D1015]'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          {fitMode === 'cover' ? (
            <>
              <Shrink className="h-3.5 w-3.5" />
              <span>Einpassen</span>
            </>
          ) : (
            <>
              <Expand className="h-3.5 w-3.5" />
              <span>Voll füllen</span>
            </>
          )}
        </button>
        <div className="mx-0.5 h-4 w-px bg-slate-800" />
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
          title="Herauszoomen"
          className="inline-flex h-8 w-8 items-center justify-center rounded text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          <ZoomOut className="h-4 w-4" />
        </button>
        <span className="w-12 text-center font-mono-num text-xs text-slate-300">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(6, Number((z + 0.15).toFixed(2))))}
          title="Heranzoomen"
          className="inline-flex h-8 w-8 items-center justify-center rounded text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          <ZoomIn className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          title="Ansicht zentrieren"
          className="inline-flex h-8 w-8 items-center justify-center rounded text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

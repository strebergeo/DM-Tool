import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Copy,
  Crosshair,
  Eraser,
  EyeOff,
  Grid,
  Hand,
  Layers,
  Lock,
  Paintbrush,
  Play,
  Plus,
  RotateCcw,
  Save,
  Square,
  Trash2,
  ChevronDown,
} from 'lucide-react';
import {
  BattleEdgeType,
  BattleMapState,
  BattleObjectType,
  BattleTile,
  TorchLightColor,
} from '../types/dnd';
import {
  BATTLE_TILE_META,
  CREATOR_EDGE_TOOLS,
  CREATOR_FLOOR_COLOR_PRESETS,
  CREATOR_GROUND_TILES,
  CREATOR_OBJECT_CATEGORIES,
  CREATOR_OBJECT_TOOLS,
  CREATOR_WALL_VARIANTS,
  TORCH_LIGHT_PRESETS,
  getTorchLightPreset,
  isLightSource,
  tileBorderColor,
} from '../data/battlemapTiles';
import {
  createEmptyBattleMap,
  isStandardBattleMap,
  MAX_CUSTOM_BATTLEMAP_SIZE,
  MAX_STANDARD_BATTLEMAP_SIZE,
  resizeBattleMap,
  getBattleMapMinSize,
  cropBattleMapToContent,
} from '../data/mapPresets';
import { createId } from '../utils/dice';
import {
  cloneFloorsForCopy,
  createAdjacentFloor,
  deleteBattlemapFloor,
  findAdjacentFloorForStair,
  getSortedFloors,
  setStairWithMirror,
  switchBattlemapFloor,
  syncCurrentFloorIntoFloors,
} from '../utils/battlemapFloors';
import { computeTorchColorLightMap } from '../utils/lineOfSight';
import { MapViewport, useMapCamera } from './MapViewport';
import { BattlemapEdgesOverlay } from './BattlemapEdgesOverlay';
import {
  BattleObjectIcon,
  BattleObjectLayer,
  FloorTextureLayer,
} from './BattlemapTileDecor';

interface BattlemapCreatorProps {
  battlemaps: BattleMapState[];
  /** Neue, noch nie gespeicherte Karte – erscheint nicht in der Liste, bis sie gespeichert ist */
  newMap?: BattleMapState;
  activeBattlemapId: string;
  draftMap?: BattleMapState;
  onUpdateDraft: (map: BattleMapState) => void;
  onDiscardDraft: () => void;
  onSelectBattlemap: (id: string) => void;
  onUpdateBattlemap: (map: BattleMapState) => void;
  onCreateBattlemap: (map: BattleMapState) => void;
  onSaveAsBattlemap: (map: BattleMapState) => void;
  onDeleteBattlemap: (id: string) => void;
  onOpenInPlayMode: () => void;
}

type CreatorBrush =
  | 'cursor'
  | 'tile'
  | 'color_only'
  | 'object'
  | 'edge'
  | 'room'
  | 'fog_set'
  | 'fog_clear'
  | 'start_pos'
  | 'pan';

interface EdgeDragState {
  button: 'left' | 'right';
  mode: 'line' | 'room';
  startGx: number;
  startGy: number;
  startEdge: string | null;
}

export const BattlemapCreator: React.FC<BattlemapCreatorProps> = ({
  battlemaps,
  newMap,
  activeBattlemapId,
  draftMap,
  onUpdateDraft,
  onDiscardDraft,
  onSelectBattlemap,
  onUpdateBattlemap,
  onCreateBattlemap,
  onSaveAsBattlemap,
  onDeleteBattlemap,
  onOpenInPlayMode,
}) => {
  const isNewUnsaved = Boolean(newMap && newMap.id === activeBattlemapId);
  const savedBattlemap =
    battlemaps.find((m) => m.id === activeBattlemapId) ??
    (isNewUnsaved ? newMap! : undefined) ??
    battlemaps[0];
  const battlemap = draftMap ?? savedBattlemap;
  const isStandard = isStandardBattleMap(savedBattlemap);
  const maxGridSize = isStandard
    ? MAX_STANDARD_BATTLEMAP_SIZE
    : MAX_CUSTOM_BATTLEMAP_SIZE;
  const hasUnsavedChanges = Boolean(draftMap);
  const updateDraft = onUpdateDraft;

  const [brushMode, setBrushMode] = useState<CreatorBrush>('cursor');
  const [toolTab, setToolTab] = useState<'malen' | 'bauen' | 'objekte' | 'karte'>('malen');
  const [selectedTile, setSelectedTile] = useState<BattleTile>('stone');
  const [selectedFloorColor, setSelectedFloorColor] = useState<string>('');
  const [selectedObject, setSelectedObject] = useState<BattleObjectType>('torch');
  const [selectedTorchColor, setSelectedTorchColor] = useState<TorchLightColor>('amber');
  const [selectedStairType, setSelectedStairType] = useState<'stairs_up' | 'stairs_down'>('stairs_up');
  const [selectedWallStyle, setSelectedWallStyle] = useState<
    'wall' | 'wall_wood' | 'wall_cave'
  >('wall');
  const [selectedEdge, setSelectedEdge] = useState<BattleEdgeType>('wall');
  const [hoverEdgeKey, setHoverEdgeKey] = useState<string | null>(null);
  const [previewEdgeKeys, setPreviewEdgeKeys] = useState<string[]>([]);
  const [previewEdgeMode, setPreviewEdgeMode] = useState<BattleEdgeType | 'erase' | null>(null);
  const [isPainting, setIsPainting] = useState(false);
  const [isRightPainting, setIsRightPainting] = useState(false);
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const [brushSize, setBrushSize] = useState<number>(1);
  const [hoverCell, setHoverCell] = useState<{ x: number; y: number } | null>(null);
  const [colsInput, setColsInput] = useState<number>(battlemap.cols);
  const [rowsInput, setRowsInput] = useState<number>(battlemap.rows);
  // Feste Bühne: Kachelgröße (cellPx), Verschieben und Zoomen kommen aus der gemeinsamen Kamera
  const camera = useMapCamera({
    cols: battlemap.cols,
    rows: battlemap.rows,
    resetKey: battlemap.id,
    // Sehr große Karten (z. B. neue 120×120-Karte) starten oben links mit bequemer Kachelgröße
    comfortableStart: { minCellPx: 20, startCellPx: 40 },
    // Obere/linke Kante der Karte bleibt fest an der Bühnenkante (bessere Orientierung)
    pinTopLeft: true,
  });
  const cellPx = camera.cellPx;
  const isPanning = camera.isPanning;
  const [savedNotice, setSavedNotice] = useState(false);
  const [savedSizeLabel, setSavedSizeLabel] = useState('');
  const [copyModalOpen, setCopyModalOpen] = useState(false);
  const [copyNameInput, setCopyNameInput] = useState('');
  const [torchColorPopupOpen, setTorchColorPopupOpen] = useState(false);
  const [stairsPopupOpen, setStairsPopupOpen] = useState(false);
  const [bloodPopupOpen, setBloodPopupOpen] = useState(false);
  const [wallPopupOpen, setWallPopupOpen] = useState(false);
  const [gridPopupOpen, setGridPopupOpen] = useState(false);
  const [gridNotice, setGridNotice] = useState<string | null>(null);
  const [activeObjCategory, setActiveObjCategory] = useState<string | null>(null);

  const torchColorLight = useMemo(() => computeTorchColorLightMap(battlemap), [battlemap]);
  const sortedFloors = useMemo(() => getSortedFloors(battlemap), [battlemap]);
  const activeFloorId = battlemap.activeFloorId ?? sortedFloors[0]?.id;

  const gridRef = useRef<HTMLDivElement>(null);
  const edgeDragRef = useRef<EdgeDragState | null>(null);
  const previewEdgeKeysRef = useRef<string[]>([]);
  const previewEdgeModeRef = useRef<BattleEdgeType | 'erase' | null>(null);
  const lastRightClickTimeRef = useRef<number>(0);
  const lastRightClickCellRef = useRef<string>('');

  useEffect(() => {
    setColsInput(battlemap.cols);
    setRowsInput(battlemap.rows);
  }, [battlemap.id, battlemap.cols, battlemap.rows]);

  // Spacebar toggle for smooth drag-to-pan navigation & Escape to reset selection/tool
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' &&
        !e.repeat &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'SELECT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        setIsSpacePressed(true);
      }
      if (e.code === 'Escape') {
        setBrushMode('cursor');
        setEdgePreview([], null);
        edgeDragRef.current = null;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpacePressed(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const getBrushAffectedCells = (
    cx: number,
    cy: number,
    size: number
  ): { x: number; y: number }[] => {
    const cells: { x: number; y: number }[] = [];
    if (size <= 1) {
      if (cx >= 0 && cx < battlemap.cols && cy >= 0 && cy < battlemap.rows) {
        cells.push({ x: cx, y: cy });
      }
      return cells;
    }
    if (size === 2) {
      for (let dy = 0; dy <= 1; dy++) {
        for (let dx = 0; dx <= 1; dx++) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx >= 0 && nx < battlemap.cols && ny >= 0 && ny < battlemap.rows) {
            cells.push({ x: nx, y: ny });
          }
        }
      }
      return cells;
    }
    const half = Math.floor(size / 2);
    for (let dy = -half; dy <= half; dy++) {
      for (let dx = -half; dx <= half; dx++) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx >= 0 && nx < battlemap.cols && ny >= 0 && ny < battlemap.rows) {
          cells.push({ x: nx, y: ny });
        }
      }
    }
    return cells;
  };

  const hoverBrushSet = useMemo(() => {
    if (
      !hoverCell ||
      brushSize <= 1 ||
      (brushMode !== 'tile' &&
        brushMode !== 'color_only' &&
        brushMode !== 'fog_set' &&
        brushMode !== 'fog_clear')
    ) {
      return null;
    }
    const affected = getBrushAffectedCells(hoverCell.x, hoverCell.y, brushSize);
    return new Set(affected.map((c) => `${c.x},${c.y}`));
  }, [hoverCell, brushSize, brushMode, battlemap.cols, battlemap.rows]);

  const applyAtCell = (x: number, y: number) => {
    if (brushMode === 'cursor') return;
    const idx = y * battlemap.cols + x;
    const cellKey = `${x},${y}`;

    if (brushMode === 'tile') {
      const affected = getBrushAffectedCells(x, y, brushSize);
      const nextTiles = [...battlemap.tiles];
      const nextColors = { ...(battlemap.tileColors ?? {}) };
      let changed = false;
      const desiredColor = selectedTile === 'empty' ? '' : selectedFloorColor;

      for (const cell of affected) {
        const cIdx = cell.y * battlemap.cols + cell.x;
        const cKey = `${cell.x},${cell.y}`;
        const currentColor = nextColors[cKey] ?? '';
        if (nextTiles[cIdx] !== selectedTile || currentColor !== desiredColor) {
          nextTiles[cIdx] = selectedTile;
          if (desiredColor) {
            nextColors[cKey] = desiredColor;
          } else {
            delete nextColors[cKey];
          }
          changed = true;
        }
      }
      if (changed) {
        updateDraft({
          ...battlemap,
          tiles: nextTiles,
          tileColors: nextColors,
        });
      }
    } else if (brushMode === 'color_only') {
      const affected = getBrushAffectedCells(x, y, brushSize);
      const nextColors = { ...(battlemap.tileColors ?? {}) };
      let changed = false;

      for (const cell of affected) {
        const cIdx = cell.y * battlemap.cols + cell.x;
        if (battlemap.tiles[cIdx] === 'empty') continue;
        const cKey = `${cell.x},${cell.y}`;
        const currentColor = nextColors[cKey] ?? '';
        if (currentColor !== selectedFloorColor) {
          if (selectedFloorColor) {
            nextColors[cKey] = selectedFloorColor;
          } else {
            delete nextColors[cKey];
          }
          changed = true;
        }
      }
      if (changed) {
        updateDraft({ ...battlemap, tileColors: nextColors });
      }
    } else if (brushMode === 'object') {
      const currentObjects = battlemap.objects ?? {};
      const currentTorchColors = battlemap.torchColors ?? {};
      const existingColor = currentTorchColors[cellKey] ?? 'amber';
      if (
        currentObjects[cellKey] === selectedObject &&
        (!isLightSource(selectedObject) || existingColor === selectedTorchColor)
      ) {
        return;
      }
      if (selectedObject === 'stairs_up' || selectedObject === 'stairs_down') {
        const updatedMap = setStairWithMirror(battlemap, cellKey, selectedObject);
        updateDraft(updatedMap);
        return;
      }
      const nextTorchColors = { ...currentTorchColors };
      if (isLightSource(selectedObject) && selectedTorchColor !== 'amber') {
        nextTorchColors[cellKey] = selectedTorchColor;
      } else {
        delete nextTorchColors[cellKey];
      }
      updateDraft({
        ...battlemap,
        objects: {
          ...currentObjects,
          [cellKey]: selectedObject,
        },
        torchColors: nextTorchColors,
      });
    } else if (brushMode === 'fog_set') {
      const affected = getBrushAffectedCells(x, y, brushSize);
      const next = [...battlemap.fog];
      let changed = false;
      for (const cell of affected) {
        const cIdx = cell.y * battlemap.cols + cell.x;
        if (!next[cIdx]) {
          next[cIdx] = true;
          changed = true;
        }
      }
      if (changed) {
        updateDraft({ ...battlemap, fog: next });
      }
    } else if (brushMode === 'fog_clear') {
      const affected = getBrushAffectedCells(x, y, brushSize);
      const next = [...battlemap.fog];
      let changed = false;
      for (const cell of affected) {
        const cIdx = cell.y * battlemap.cols + cell.x;
        if (next[cIdx]) {
          next[cIdx] = false;
          changed = true;
        }
      }
      if (changed) {
        updateDraft({ ...battlemap, fog: next });
      }
    } else if (brushMode === 'start_pos') {
      updateDraft({
        ...battlemap,
        startPosition: { x, y },
      });
    }
  };

  // Karte, die während eines Rechtsklick-Ziehens fortlaufend aktualisiert wird. So bauen mehrere
  // schnell aufeinanderfolgende Löschungen aufeinander auf und bringen nichts Gelöschtes zurück.
  const rightEraseMapRef = useRef<BattleMapState | null>(null);

  const computeClear = (base: BattleMapState, x: number, y: number): BattleMapState | null => {
    const cellKey = `${x},${y}`;

    if (brushMode === 'start_pos') {
      if (base.startPosition?.x === x && base.startPosition?.y === y) {
        return { ...base, startPosition: undefined };
      }
      return null;
    }

    // Rechtsklick löscht immer das Objekt auf der Zelle, macht aber keine Kacheln transparent
    const nextObjects = base.objects ? { ...base.objects } : {};
    const nextTorchColors = base.torchColors ? { ...base.torchColors } : {};
    let objectDeleted = false;

    if (nextObjects[cellKey]) {
      delete nextObjects[cellKey];
      delete nextTorchColors[cellKey];
      objectDeleted = true;
    }

    if (brushMode === 'color_only') {
      const affected = getBrushAffectedCells(x, y, brushSize);
      const nextColors = { ...(base.tileColors ?? {}) };
      let colorsChanged = false;
      for (const cell of affected) {
        const cKey = `${cell.x},${cell.y}`;
        if (nextColors[cKey]) {
          delete nextColors[cKey];
          colorsChanged = true;
        }
      }
      if (colorsChanged || objectDeleted) {
        return {
          ...base,
          objects: nextObjects,
          torchColors: nextTorchColors,
          tileColors: nextColors,
        };
      }
      return null;
    }

    if (objectDeleted) {
      return { ...base, objects: nextObjects, torchColors: nextTorchColors };
    }
    return null;
  };

  const clearAtCell = (x: number, y: number) => {
    const base = rightEraseMapRef.current ?? battlemap;
    const next = computeClear(base, x, y);
    if (!next) return;
    rightEraseMapRef.current = next;
    updateDraft(next);
  };

  const getGridCoords = (
    clientX: number,
    clientY: number
  ): { gx: number; gy: number } | null => {
    const el = gridRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const gx = (clientX - rect.left) / cellPx;
    const gy = (clientY - rect.top) / cellPx;
    if (
      gx < -0.5 ||
      gy < -0.5 ||
      gx > battlemap.cols + 0.5 ||
      gy > battlemap.rows + 0.5
    ) {
      return null;
    }
    return { gx, gy };
  };

  const getNearestEdgeKey = (clientX: number, clientY: number): string | null => {
    const coords = getGridCoords(clientX, clientY);
    if (!coords) return null;
    const { gx, gy } = coords;

    const clampedYForV = Math.max(0, Math.min(battlemap.rows - 0.001, gy));
    const vx = Math.max(0, Math.min(battlemap.cols, Math.round(gx)));
    const vy = Math.max(0, Math.min(battlemap.rows - 1, Math.floor(clampedYForV)));
    const dv = Math.abs(gx - vx);

    const clampedXForH = Math.max(0, Math.min(battlemap.cols - 0.001, gx));
    const hy = Math.max(0, Math.min(battlemap.rows, Math.round(gy)));
    const hx = Math.max(0, Math.min(battlemap.cols - 1, Math.floor(clampedXForH)));
    const dh = Math.abs(gy - hy);

    return dv < dh ? `v:${vx},${vy}` : `h:${hx},${hy}`;
  };

  const computeStraightLineEdges = (
    startGx: number,
    startGy: number,
    curGx: number,
    curGy: number,
    startEdge: string | null
  ): string[] => {
    const rawDx = curGx - startGx;
    const rawDy = curGy - startGy;
    if (Math.hypot(rawDx, rawDy) < 0.35) {
      return startEdge ? [startEdge] : [];
    }

    const keys: string[] = [];
    if (Math.abs(rawDx) >= Math.abs(rawDy)) {
      let lineY = Math.max(0, Math.min(battlemap.rows, Math.round(startGy)));
      let xStart: number;
      let xEnd: number;

      if (startEdge?.startsWith('h:')) {
        const [ex, ey] = startEdge.slice(2).split(',').map(Number);
        lineY = ey;
        if (curGx >= ex) {
          xStart = ex;
          xEnd = Math.max(ex + 1, Math.min(battlemap.cols, Math.round(curGx)));
        } else {
          xStart = Math.max(0, Math.round(curGx));
          xEnd = ex + 1;
        }
      } else {
        const startVx = startEdge?.startsWith('v:')
          ? Number(startEdge.slice(2).split(',')[0])
          : Math.max(0, Math.min(battlemap.cols, Math.round(startGx)));
        const endVx = Math.max(0, Math.min(battlemap.cols, Math.round(curGx)));
        xStart = Math.min(startVx, endVx);
        xEnd = Math.max(startVx, endVx);
        if (xStart === xEnd && startEdge) return [startEdge];
      }

      for (let x = Math.max(0, xStart); x < Math.min(battlemap.cols, xEnd); x++) {
        keys.push(`h:${x},${lineY}`);
      }
    } else {
      let lineX = Math.max(0, Math.min(battlemap.cols, Math.round(startGx)));
      let yStart: number;
      let yEnd: number;

      if (startEdge?.startsWith('v:')) {
        const [ex, ey] = startEdge.slice(2).split(',').map(Number);
        lineX = ex;
        if (curGy >= ey) {
          yStart = ey;
          yEnd = Math.max(ey + 1, Math.min(battlemap.rows, Math.round(curGy)));
        } else {
          yStart = Math.max(0, Math.round(curGy));
          yEnd = ey + 1;
        }
      } else {
        const startVy = startEdge?.startsWith('h:')
          ? Number(startEdge.slice(2).split(',')[1])
          : Math.max(0, Math.min(battlemap.rows, Math.round(startGy)));
        const endVy = Math.max(0, Math.min(battlemap.rows, Math.round(curGy)));
        yStart = Math.min(startVy, endVy);
        yEnd = Math.max(startVy, endVy);
        if (yStart === yEnd && startEdge) return [startEdge];
      }

      for (let y = Math.max(0, yStart); y < Math.min(battlemap.rows, yEnd); y++) {
        keys.push(`v:${lineX},${y}`);
      }
    }

    return keys;
  };

  const computeRoomEdges = (
    cx0: number,
    cy0: number,
    cx1: number,
    cy1: number
  ): string[] => {
    const minX = Math.max(0, Math.min(cx0, cx1));
    const maxX = Math.min(battlemap.cols, Math.max(cx0, cx1) + 1);
    const minY = Math.max(0, Math.min(cy0, cy1));
    const maxY = Math.min(battlemap.rows, Math.max(cy0, cy1) + 1);
    const keys: string[] = [];

    for (let x = minX; x < maxX; x++) {
      keys.push(`h:${x},${minY}`);
      keys.push(`h:${x},${maxY}`);
    }
    for (let y = minY; y < maxY; y++) {
      keys.push(`v:${minX},${y}`);
      keys.push(`v:${maxX},${y}`);
    }
    return keys;
  };

  const setEdgePreview = (
    keys: string[],
    mode: BattleEdgeType | 'erase' | null
  ) => {
    previewEdgeKeysRef.current = keys;
    previewEdgeModeRef.current = mode;
    setPreviewEdgeKeys(keys);
    setPreviewEdgeMode(mode);
  };

  const commitEdgeDrag = () => {
    const drag = edgeDragRef.current;
    if (!drag) return;
    const keys = previewEdgeKeysRef.current;
    const mode = previewEdgeModeRef.current;

    edgeDragRef.current = null;
    setEdgePreview([], null);

    if (keys.length === 0 || !mode) return;

    const currentEdges = battlemap.edges ?? {};
    const nextEdges: Record<string, BattleEdgeType> = { ...currentEdges };
    let nextOpenEdgeDoors = [...(battlemap.openEdgeDoors ?? [])];
    let changed = false;

    if (mode === 'erase') {
      for (const k of keys) {
        if (nextEdges[k]) {
          delete nextEdges[k];
          changed = true;
        }
      }
      if (changed) {
        const keySet = new Set(keys);
        nextOpenEdgeDoors = nextOpenEdgeDoors.filter((k) => !keySet.has(k));
      }
    } else {
      for (const k of keys) {
        if (nextEdges[k] !== mode) {
          nextEdges[k] = mode;
          changed = true;
        }
      }
      if (changed && mode !== 'door') {
        const keySet = new Set(keys);
        nextOpenEdgeDoors = nextOpenEdgeDoors.filter((k) => !keySet.has(k));
      }
    }

    if (changed) {
      updateDraft({
        ...battlemap,
        edges: nextEdges,
        openEdgeDoors: nextOpenEdgeDoors,
      });
    }
  };

  const commitEdgeDragRef = useRef(commitEdgeDrag);
  commitEdgeDragRef.current = commitEdgeDrag;

  useEffect(() => {
    const onWindowMouseUp = () => {
      if (edgeDragRef.current) {
        commitEdgeDragRef.current();
      }
      rightEraseMapRef.current = null;
      setIsPainting(false);
      setIsRightPainting(false);
    };
    window.addEventListener('mouseup', onWindowMouseUp);
    return () => window.removeEventListener('mouseup', onWindowMouseUp);
  }, []);

  const handlePanStart = (clientX: number, clientY: number) => {
    camera.beginPan(clientX, clientY);
  };

  const handlePanEnd = () => {
    commitEdgeDrag();
    setIsPainting(false);
    setIsRightPainting(false);
  };

  // Pfeil-Knöpfe: Ansicht schwenken (positive Werte = nach rechts/unten schauen)
  const scrollByOffset = (dx: number, dy: number) => {
    camera.panBy(-dx, -dy);
  };

  const scrollToCenter = () => {
    camera.fit();
  };

  // Das Raster darf wachsen, aber nie Gezeichnetes abschneiden: Die Zielgröße wird mindestens so groß
  // wie der bereits bearbeitete Bereich (alle Ebenen). Leere Ränder rechts/unten fallen weg.
  const handleApplyGridSize = (nextCols: number, nextRows: number) => {
    const min = getBattleMapMinSize(battlemap);
    const wantCols = Math.round(nextCols);
    const wantRows = Math.round(nextRows);
    const cols = Math.max(wantCols, min.cols);
    const rows = Math.max(wantRows, min.rows);
    const clamped = cols !== wantCols || rows !== wantRows;
    const resized = resizeBattleMap(battlemap, cols, rows);
    setColsInput(resized.cols);
    setRowsInput(resized.rows);
    updateDraft(resized);
    if (clamped) {
      setGridNotice(
        `Kleiner geht es nicht: Bis ${min.cols}×${min.rows} ist schon etwas gezeichnet. Größe auf ${resized.cols}×${resized.rows} gesetzt.`
      );
      setGridPopupOpen(true);
    } else {
      setGridNotice(null);
      setGridPopupOpen(false);
    }
  };

  const handleSaveSnapshot = () => {
    const syncedDraft = syncCurrentFloorIntoFloors(battlemap);
    const clampTokenList = (tokens: BattleMapState['tokens']) =>
      tokens.map((tok) => ({
        ...tok,
        x: Math.min(battlemap.cols - tok.size, Math.max(0, tok.x)),
        y: Math.min(battlemap.rows - tok.size, Math.max(0, tok.y)),
      }));

    // Preserve live token positions/HP/turn state from each saved floor while committing Creator edits
    const liveTokens = clampTokenList(savedBattlemap.tokens);
    const mergedFloors = syncedDraft.floors?.map((draftFloor) => {
      const savedFloor = savedBattlemap.floors?.find((sf) => sf.id === draftFloor.id);
      if (savedFloor) {
        return {
          ...draftFloor,
          tokens: clampTokenList(savedFloor.tokens),
          activeTurnTokenId: savedFloor.activeTurnTokenId ?? draftFloor.activeTurnTokenId,
        };
      }
      if (draftFloor.id === syncedDraft.activeFloorId && !savedBattlemap.floors) {
        return {
          ...draftFloor,
          tokens: liveTokens,
          activeTurnTokenId: savedBattlemap.activeTurnTokenId ?? null,
        };
      }
      return draftFloor;
    });

    const hasSolidTiles =
      syncedDraft.tiles.some((t) => t !== 'empty') ||
      (mergedFloors ?? []).some((f) => f.tiles.some((t) => t !== 'empty'));
    if (!hasSolidTiles) {
      alert('Eine Map ohne feste Bodenkacheln (nur transparente Kacheln) kann nicht gespeichert werden.');
      return;
    }

    const activeFloorTokens =
      mergedFloors?.find((f) => f.id === syncedDraft.activeFloorId)?.tokens ?? liveTokens;

    // Beim Speichern auf den bearbeiteten Bereich zuschneiden (neue Karten starten mit der Maximalfläche)
    const toSave = cropBattleMapToContent({
      ...syncedDraft,
      floors: mergedFloors,
      tokens: activeFloorTokens,
      combatRound: savedBattlemap.combatRound,
      activeTurnTokenId: savedBattlemap.activeTurnTokenId,
    });
    onUpdateBattlemap(toSave);
    setSavedSizeLabel(
      toSave.cols !== battlemap.cols || toSave.rows !== battlemap.rows
        ? ` · zugeschnitten auf ${toSave.cols}×${toSave.rows}`
        : ''
    );
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const openDuplicateModal = () => {
    const suggestedName = isStandard
      ? `${battlemap.name.replace(/^Standard:\s*/i, '')} (Eigen)`
      : `${battlemap.name} (Kopie)`;
    setCopyNameInput(suggestedName);
    setCopyModalOpen(true);
  };

  const handleConfirmDuplicate = () => {
    const clonedFloorState = cloneFloorsForCopy(battlemap);
    const hasSolidTiles =
      battlemap.tiles.some((t) => t !== 'empty') ||
      (clonedFloorState.floors ?? []).some((f) => f.tiles.some((t) => t !== 'empty'));
    if (!hasSolidTiles) {
      alert('Eine Map ohne feste Bodenkacheln (nur transparente Kacheln) kann nicht gespeichert werden.');
      setCopyModalOpen(false);
      return;
    }

    const cleanName = copyNameInput.trim() || `${battlemap.name} (Kopie)`;
    const {
      isStandard: _ignoredStd,
      standardKind: _ignoredKind,
      ...restMap
    } = battlemap;
    const activeClonedTokens = clonedFloorState.floors?.find(
      (f) => f.id === clonedFloorState.activeFloorId
    )?.tokens;

    const copy: BattleMapState = {
      ...restMap,
      id: `bmap_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      name: cleanName,
      tiles: [...battlemap.tiles],
      fog: [...battlemap.fog],
      edges: battlemap.edges ? { ...battlemap.edges } : {},
      openEdgeDoors: battlemap.openEdgeDoors ? [...battlemap.openEdgeDoors] : [],
      tileColors: battlemap.tileColors ? { ...battlemap.tileColors } : {},
      objects: battlemap.objects ? { ...battlemap.objects } : {},
      torchColors: battlemap.torchColors ? { ...battlemap.torchColors } : {},
      tokens:
        activeClonedTokens ??
        battlemap.tokens.map((t) => ({ ...t, id: createId('tok') })),
      floors: clonedFloorState.floors,
      activeFloorId: clonedFloorState.activeFloorId,
    };
    setCopyModalOpen(false);
    onSaveAsBattlemap(copy);
  };

  return (
    <div
      className="flex flex-col gap-4"
      onMouseUp={handlePanEnd}
    >
      {/* Top Bar: Map File Management + Switch to Play Mode */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Karte im Creator auswählen"
            value={isNewUnsaved ? '' : battlemap.id}
            onChange={(e) => e.target.value && onSelectBattlemap(e.target.value)}
            className="h-9 rounded-lg border border-slate-700 bg-[#161B22] px-3 text-xs font-medium text-slate-100 focus:border-[#D4A14B] focus:outline-none"
          >
            {/* Nur Anzeige im geschlossenen Feld – steht NICHT in der aufgeklappten Liste */}
            {isNewUnsaved && (
              <option value="" hidden disabled>
                Neue Karte – noch nicht gespeichert
              </option>
            )}
            {battlemaps.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.cols}×{m.rows})
              </option>
            ))}
          </select>

          {isStandard ? (
            <div
              title="Standard-Karte ist dauerhaft geschützt — nutze „Als Kopie“, um sie unter eigenem Namen zu speichern"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#161B22]/80 px-3 text-xs font-medium text-slate-300"
            >
              <Lock className="h-3.5 w-3.5 text-[#D4A14B]" />
              <span>{battlemap.name}</span>
            </div>
          ) : (
            <input
              type="text"
              value={battlemap.name}
              onChange={(e) => updateDraft({ ...battlemap, name: e.target.value })}
              aria-label="Kartenname"
              className="h-9 w-48 rounded-lg border border-slate-700 bg-[#161B22] px-3 text-xs font-medium text-white focus:border-[#D4A14B] focus:outline-none"
            />
          )}

          <button
            type="button"
            onClick={handleSaveSnapshot}
            title="Änderungen speichern und auf die Battlemap übernehmen"
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
              hasUnsavedChanges
                ? 'border border-[#D4A14B] bg-[#D4A14B] text-[#0D1015] hover:bg-[#E0B15E]'
                : 'border border-slate-700 bg-[#161B22] text-slate-200 hover:border-[#D4A14B]'
            }`}
          >
            <Save className={`h-3.5 w-3.5 ${hasUnsavedChanges ? 'text-[#0D1015]' : 'text-[#D4A14B]'}`} />
            {savedNotice ? `Gespeichert${savedSizeLabel}` : hasUnsavedChanges ? 'Speichern*' : 'Speichern'}
          </button>

          {hasUnsavedChanges && (
            <button
              type="button"
              onClick={onDiscardDraft}
              title="Ungespeicherte Entwurfs-Änderungen verwerfen"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#161B22] px-2.5 text-xs font-medium text-slate-300 hover:border-red-700 hover:text-red-300 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Verwerfen
            </button>
          )}

          <button
            type="button"
            onClick={openDuplicateModal}
            title="Aktuelle Karte unter einem neuen Namen als eigene Kopie speichern"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#161B22] px-3 text-xs font-medium text-slate-200 hover:border-slate-500 whitespace-nowrap"
          >
            <Copy className="h-3.5 w-3.5" />
            Als Kopie
          </button>

          <button
            type="button"
            onClick={() =>
              onCreateBattlemap(
                createEmptyBattleMap(
                  `Battlemap ${battlemaps.length + 1}`,
                  MAX_CUSTOM_BATTLEMAP_SIZE,
                  MAX_CUSTOM_BATTLEMAP_SIZE
                )
              )
            }
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#161B22] px-3 text-xs font-medium text-slate-200 hover:border-slate-500 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5 text-[#D4A14B]" />
            Neue leere Karte
          </button>

          {/* Kartengröße (Raster): kompakt in der Kopfzeile, damit die Karte den Platz bekommt */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setGridNotice(null);
                setGridPopupOpen((o) => !o);
              }}
              title={
                isStandard
                  ? 'Standard-Karten sind auf 25×25 begrenzt – über „Als Kopie“ kannst du Karten erweitern'
                  : `Kartengröße ändern (bis ${maxGridSize}×${maxGridSize} Felder)`
              }
              aria-expanded={gridPopupOpen}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border bg-[#161B22] px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                gridPopupOpen ? 'border-[#D4A14B] text-white' : 'border-slate-700 text-slate-200 hover:border-[#D4A14B]'
              }`}
            >
              <Grid className="h-3.5 w-3.5 text-[#D4A14B]" />
              <span className="font-mono-num">{battlemap.cols}×{battlemap.rows}</span>
              <ChevronDown className="h-3 w-3 text-slate-400" />
            </button>
            {gridPopupOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => {
                    setGridNotice(null);
                    setGridPopupOpen(false);
                  }}
                />
                <div className="absolute left-0 top-full z-40 mt-1 flex w-72 flex-col gap-3 rounded-xl border border-slate-700 bg-[#161B22] p-3 shadow-2xl">
                  <span className="text-xs text-slate-400">
                    Kartengröße in Feldern (max. {maxGridSize}×{maxGridSize})
                  </span>
                  {(() => {
                    const min = getBattleMapMinSize(battlemap);
                    return (
                      <span className="text-[11px] text-slate-500">
                        Gezeichnetes bleibt immer erhalten: kleinste Größe jetzt{' '}
                        <strong className="font-mono-num text-slate-300">
                          {min.cols}×{min.rows}
                        </strong>
                      </span>
                    );
                  })()}
                  {gridNotice && (
                    <span className="rounded-md border border-[#D4A14B]/40 bg-[#D4A14B]/10 px-2 py-1.5 text-[11px] text-[#F5D08A]">
                      {gridNotice}
                    </span>
                  )}
                  <div className="flex items-end gap-2">
                <label className="flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                  Breite
                  <input
                    type="number"
                    min={8}
                    max={maxGridSize}
                    aria-label="Rasterbreite"
                    value={colsInput}
                    onChange={(e) => {
                      const v = Number(e.target.value) || 8;
                      setColsInput(Math.min(maxGridSize, v));
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        handleApplyGridSize(colsInput, rowsInput);
                      }
                    }}
                    className="h-9 w-24 rounded-md border border-slate-700 bg-[#0D1015] text-center font-mono-num text-sm normal-case tracking-normal text-white focus:border-[#D4A14B] focus:outline-none"
                  />
                </label>
                    <span className="pb-2 text-slate-400">×</span>
                <label className="flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                  Höhe
                  <input
                    type="number"
                    min={6}
                    max={maxGridSize}
                    aria-label="Rasterhöhe"
                    value={rowsInput}
                    onChange={(e) => {
                      const v = Number(e.target.value) || 6;
                      setRowsInput(Math.min(maxGridSize, v));
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        handleApplyGridSize(colsInput, rowsInput);
                      }
                    }}
                    className="h-9 w-24 rounded-md border border-slate-700 bg-[#0D1015] text-center font-mono-num text-sm normal-case tracking-normal text-white focus:border-[#D4A14B] focus:outline-none"
                  />
                </label>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        handleApplyGridSize(colsInput, rowsInput);
                      }}
                      className="h-9 rounded-md bg-[#D4A14B] px-3 text-[13px] font-semibold text-[#0D1015] hover:bg-[#E0B15E]"
                    >
                      Anwenden
                    </button>
                    <button
                      type="button"
                      title="Rastergröße so setzen, dass die Karte genau die sichtbare Bühne füllt"
                      onClick={() => {
                        const size = camera.screenGridSize(48);
                        if (size) {
                          handleApplyGridSize(
                            Math.min(maxGridSize, size.cols),
                            Math.min(maxGridSize, size.rows)
                          );
                        }
                      }}
                      className="h-9 rounded-md border border-slate-700 bg-[#0D1015] px-3 text-[13px] font-medium text-slate-200 hover:border-[#D4A14B]"
                    >
                      An Bildschirm
                    </button>
                    {!isStandard && (
                      <button
                        type="button"
                        title={`Fläche auf das Maximum (${maxGridSize}×${maxGridSize}) erweitern – beim Speichern wird wieder auf den bearbeiteten Bereich zugeschnitten`}
                        onClick={() => {
                          handleApplyGridSize(maxGridSize, maxGridSize);
                        }}
                        className="h-9 rounded-md border border-slate-700 bg-[#0D1015] px-3 text-[13px] font-medium text-slate-200 hover:border-[#D4A14B]"
                      >
                        Max
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {!isNewUnsaved && !isStandard && battlemaps.some((m) => m.id === battlemap.id) && (
            <button
              type="button"
              onClick={() => onDeleteBattlemap(battlemap.id)}
              title="Karte löschen"
              className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-800 bg-[#161B22] px-2.5 text-slate-400 hover:border-red-800 hover:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenInPlayMode}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#D4A14B] px-4 text-xs font-semibold text-[#0D1015] transition-colors hover:bg-[#E0B15E] whitespace-nowrap"
        >
          <Play className="h-3.5 w-3.5" />
          Bespielbare Map öffnen
        </button>
      </div>

      {/* Zwei Spalten ab breitem Fenster: Werkzeuge links, feste Karten-Bühne rechts (bleibt beim Scrollen im Bild) */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
      {/* Pure Builder Toolbar: Ground + Floor Colors + Walls/Objects + Pre-Fog + Grid */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-[#161B22] p-3.5 xl:w-[460px] xl:shrink-0">
        {/* Immer sichtbar: Mauszeiger und Verschieben */}
        <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBrushMode('cursor')}
              title="Mauszeiger (kein Werkzeug aktiv)"
              className={`inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium transition-colors whitespace-nowrap ${
                brushMode === 'cursor'
                  ? 'bg-amber-600/30 text-amber-300 ring-1 ring-amber-500'
                  : 'bg-[#0D1015] text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-800'
              }`}
            >
              <span>Mauszeiger</span>
            </button>
            <button
              type="button"
              onClick={() => setBrushMode((m) => (m === 'pan' ? 'tile' : 'pan'))}
              title="Karte frei mit der Maus verschieben (oder Leertaste / mittlere Maustaste gedrückt halten)"
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium whitespace-nowrap transition-colors ${
                brushMode === 'pan' || isSpacePressed
                  ? 'bg-sky-500 font-semibold text-white ring-1 ring-sky-300'
                  : 'bg-[#0D1015] text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Hand className="h-3.5 w-3.5" />
              <span>Verschieben</span>
            </button>
        </div>

        {/* Ebenen: immer sichtbar */}
    {/* Multi-Floor Switcher & Auto-Room Copy */}
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
        <Layers className="h-3.5 w-3.5 text-[#D4A14B]" />
        Ebenen:
      </span>
      <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-[#0D1015] p-0.5">
        {sortedFloors.map((floor) => {
          const isActive = floor.id === activeFloorId;
          return (
            <button
              key={floor.id}
              type="button"
              onClick={() => updateDraft(switchBattlemapFloor(battlemap, floor.id))}
              className={`h-8 rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#D4A14B] font-semibold text-[#0D1015]'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {floor.name}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        onClick={() => updateDraft(createAdjacentFloor(battlemap, 'up', true))}
        title="Neue Ebene darüber anlegen — Böden, Wände, Türen, Fenster & Treppen dieser Ebene werden direkt mitkopiert"
        className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-700 bg-[#0D1015] px-2 text-[11px] font-medium text-slate-200 hover:border-[#D4A14B] hover:text-[#F5D08A] whitespace-nowrap"
      >
        <ArrowUp className="h-3 w-3 text-[#D4A14B]" />
        <span>Darüber</span>
      </button>
      <button
        type="button"
        onClick={() => updateDraft(createAdjacentFloor(battlemap, 'down', true))}
        title="Neue Ebene darunter anlegen — Räume & Treppen werden mitkopiert"
        className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-700 bg-[#0D1015] px-2 text-[11px] font-medium text-slate-200 hover:border-[#D4A14B] hover:text-[#F5D08A] whitespace-nowrap"
      >
        <ArrowDown className="h-3 w-3 text-sky-400" />
        <span>Darunter</span>
      </button>
      {sortedFloors.length > 1 && activeFloorId && (
        <button
          type="button"
          onClick={() => updateDraft(deleteBattlemapFloor(battlemap, activeFloorId))}
          title="Aktuelle Ebene löschen"
          className="inline-flex h-8 items-center justify-center rounded-md border border-slate-800 bg-[#0D1015] px-2 text-slate-400 hover:border-red-800 hover:text-red-400"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      )}
    </div>

        {/* Reiter: nur der aktive Bereich ist sichtbar */}
        <div role="tablist" aria-label="Werkzeug-Bereiche" className="grid grid-cols-4 gap-1 rounded-lg border border-slate-800 bg-[#0D1015] p-1">
            <button
              type="button"
              role="tab"
              aria-selected={toolTab === 'malen'}
              onClick={() => setToolTab('malen')}
              className={`h-9 rounded-md px-2 text-[13px] font-semibold transition-colors ${
                toolTab === 'malen'
                  ? 'bg-[#D4A14B] text-[#0D1015]'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              Malen
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={toolTab === 'bauen'}
              onClick={() => setToolTab('bauen')}
              className={`h-9 rounded-md px-2 text-[13px] font-semibold transition-colors ${
                toolTab === 'bauen'
                  ? 'bg-[#D4A14B] text-[#0D1015]'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              Bauen
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={toolTab === 'objekte'}
              onClick={() => setToolTab('objekte')}
              className={`h-9 rounded-md px-2 text-[13px] font-semibold transition-colors ${
                toolTab === 'objekte'
                  ? 'bg-[#D4A14B] text-[#0D1015]'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              Objekte
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={toolTab === 'karte'}
              onClick={() => setToolTab('karte')}
              className={`h-9 rounded-md px-2 text-[13px] font-semibold transition-colors ${
                toolTab === 'karte'
                  ? 'bg-[#D4A14B] text-[#0D1015]'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              Karte
            </button>
        </div>

        {toolTab === 'malen' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                Böden:
              </span>
              <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-[#0D1015] p-1">
                {CREATOR_GROUND_TILES.map(({ key, label }) => {
                  const meta = BATTLE_TILE_META[key];
                  const active = brushMode === 'tile' && selectedTile === key;
                  const swatchColor =
                    key !== 'empty' && selectedFloorColor ? selectedFloorColor : meta.bg;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setSelectedTile(key);
                        setBrushMode('tile');
                      }}
                      title={meta.label}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-slate-800 text-white ring-1 ring-[#D4A14B]'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <span
                        className="h-3 w-3 shrink-0 rounded border border-white/20"
                        style={{ backgroundColor: swatchColor }}
                      />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                Farbe:
              </span>
              <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-[#0D1015] p-1">
                {CREATOR_FLOOR_COLOR_PRESETS.map(({ label, hex }) => {
                  const active = selectedFloorColor === hex;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => {
                        setSelectedFloorColor(hex);
                        if (brushMode !== 'tile' && brushMode !== 'color_only') {
                          setBrushMode('tile');
                        }
                      }}
                      title={hex ? `Bodenfarbe: ${label} (${hex})` : 'Standardfarbe des Bodens'}
                      className={`inline-flex h-9 items-center justify-center rounded-md px-1.5 text-[11px] font-medium transition-colors ${
                        active
                          ? 'bg-slate-800 text-white ring-1 ring-[#D4A14B]'
                          : 'text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {hex ? (
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-white/25"
                          style={{ backgroundColor: hex }}
                        />
                      ) : (
                        <span className="px-0.5">Std</span>
                      )}
                    </button>
                  );
                })}
                <label
                  title="Eigene Bodenfarbe frei wählen"
                  className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-md px-1 text-[11px] text-slate-300 hover:bg-slate-800"
                >
                  <input
                    type="color"
                    aria-label="Eigene Bodenfarbe wählen"
                    value={selectedFloorColor || '#5c4028'}
                    onChange={(e) => {
                      setSelectedFloorColor(e.target.value);
                      if (brushMode !== 'tile' && brushMode !== 'color_only') {
                        setBrushMode('color_only');
                      }
                    }}
                    className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setBrushMode((m) => (m === 'color_only' ? 'tile' : 'color_only'))
                  }
                  title="Nur vorhandene Böden umfärben (Maserung bleibt erhalten)"
                  className={`inline-flex h-9 items-center gap-1 rounded-md px-2 text-[11px] font-medium whitespace-nowrap transition-colors ${
                    brushMode === 'color_only'
                      ? 'bg-[#D4A14B] font-semibold text-[#0D1015]'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Paintbrush className="h-3 w-3" />
                  <span>Umfärben</span>
                </button>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                Pinsel:
              </span>
              <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-[#0D1015] p-1">
                {[
                  { size: 1, label: '1×1', title: 'Einzelnes Feld (1×1)' },
                  { size: 2, label: '2×2', title: 'Kompakter Pinsel (2×2 Felder)' },
                  { size: 3, label: '3×3', title: 'Großer Pinsel (3×3 Felder)' },
                  { size: 5, label: '5×5', title: 'Riesiger Pinsel (5×5 Felder)' },
                ].map(({ size, label, title }) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setBrushSize(size)}
                    title={title}
                    className={`inline-flex h-9 items-center justify-center rounded-md px-2 text-xs font-semibold font-mono-num transition-colors ${
                      brushSize === size
                        ? 'bg-[#D4A14B] text-[#0D1015]'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {toolTab === 'bauen' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                Bauten (Kanten):
              </span>
              <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-[#0D1015] p-1">
                {(() => {
                  const activeVariant =
                    CREATOR_WALL_VARIANTS.find((w) => w.key === selectedWallStyle) ??
                    CREATOR_WALL_VARIANTS[0];
                  const isWallBrushActive =
                    brushMode === 'edge' &&
                    (selectedEdge === 'wall' ||
                      selectedEdge === 'wall_wood' ||
                      selectedEdge === 'wall_cave');
                  return (
                    <div className="relative inline-flex items-center">
                      <button
                        type="button"
                        onClick={() => {
                          if (isWallBrushActive) {
                            setWallPopupOpen((prev) => !prev);
                          } else {
                            setSelectedEdge(selectedWallStyle);
                            setBrushMode('edge');
                            setWallPopupOpen(true);
                          }
                        }}
                        title={`${activeVariant.label} (Erneuter Klick öffnet Mauertyp-Auswahl)`}
                        className={`inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                          isWallBrushActive
                            ? 'bg-slate-800 text-white ring-1 ring-[#D4A14B]'
                            : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                        }`}
                      >
                        <span
                          className="h-2 w-3.5 shrink-0 rounded-full border"
                          style={{
                            backgroundColor: activeVariant.color,
                            borderColor: activeVariant.border,
                          }}
                        />
                        <span>{activeVariant.label}</span>
                      </button>

                      {wallPopupOpen && (
                        <div
                          className="absolute left-0 top-full z-50 mt-1.5 w-48 rounded-xl border border-slate-700 bg-[#161B22] p-2 shadow-2xl"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="mb-1.5 px-2 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                            Mauertyp wählen
                          </div>
                          <div className="flex flex-col gap-1">
                            {CREATOR_WALL_VARIANTS.map((variant) => {
                              const isSel = selectedWallStyle === variant.key;
                              return (
                                <button
                                  key={variant.key}
                                  type="button"
                                  onClick={() => {
                                    setSelectedWallStyle(variant.key);
                                    setSelectedEdge(variant.key);
                                    if (brushMode !== 'room') {
                                      setBrushMode('edge');
                                    }
                                    setWallPopupOpen(false);
                                  }}
                                  className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                                    isSel
                                      ? 'bg-[#D4A14B]/20 text-[#F5D08A] ring-1 ring-[#D4A14B]/40'
                                      : 'text-slate-200 hover:bg-slate-800'
                                  }`}
                                >
                                  <span
                                    className="h-3 w-3 shrink-0 rounded-full border"
                                    style={{
                                      backgroundColor: variant.color,
                                      borderColor: variant.border,
                                    }}
                                  />
                                  <span className="truncate">{variant.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
                {CREATOR_EDGE_TOOLS.filter((t) => t.key !== 'wall').map(
                  ({ key, label, color, border }) => {
                    const active = brushMode === 'edge' && selectedEdge === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setSelectedEdge(key);
                          setBrushMode('edge');
                        }}
                        title={`${label} als gerade Linie zwischen Kacheln ziehen`}
                        className={`inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-slate-800 text-white ring-1 ring-[#D4A14B]'
                            : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                        }`}
                      >
                        <span
                          className="h-1.5 w-3.5 shrink-0 rounded-full border"
                          style={{ backgroundColor: color, borderColor: border }}
                        />
                        <span>{label}</span>
                      </button>
                    );
                  }
                )}
                <button
                  type="button"
                  onClick={() => setBrushMode('room')}
                  title="Kompletten Raum mit 4 Wänden (im gewählten Mauertyp) aufziehen"
                  className={`inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                    brushMode === 'room'
                      ? 'bg-slate-800 text-white ring-1 ring-[#D4A14B]'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Square className="h-3 w-3 text-slate-300" />
                  <span>Raum</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {toolTab === 'objekte' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                Objekte:
              </span>
              <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0D1015] p-1">
                {CREATOR_OBJECT_CATEGORIES.map((cat) => {
                  const isCatActive = cat.items.some((i) => i.key === selectedObject);
                  const isPopoverOpen = activeObjCategory === cat.category;
                  const activeItem = cat.items.find((i) => i.key === selectedObject) || cat.items[0];

                  return (
                    <div key={cat.category} className="relative inline-flex items-center">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveObjCategory((prev) => (prev === cat.category ? null : cat.category));
                        }}
                        title={`${cat.label} Kategorie öffnen`}
                        className={`inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                          isCatActive && brushMode === 'object'
                            ? 'bg-slate-800 text-white ring-1 ring-[#D4A14B]'
                            : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                        }`}
                      >
                        <BattleObjectIcon
                          type={isCatActive ? selectedObject : activeItem.key}
                          torchColor={selectedTorchColor}
                          className="h-3.5 w-3.5 shrink-0"
                        />
                        <span>{cat.label}</span>
                        <ChevronDown className="h-3 w-3 opacity-60" />
                      </button>

                      {isPopoverOpen && (
                        <div
                          className="absolute left-0 top-full z-50 mt-1.5 w-52 rounded-xl border border-slate-700 bg-[#161B22] p-2 shadow-2xl"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="mb-1.5 px-2 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                            {cat.label} wählen
                          </div>
                          <div className="flex flex-col gap-1">
                            {cat.items.map((item) => {
                              const isSelected = selectedObject === item.key && brushMode === 'object';
                              return (
                                <button
                                  key={item.key}
                                  type="button"
                                  onClick={() => {
                                    setSelectedObject(item.key);
                                    setBrushMode('object');
                                    if (item.key === 'stairs_up') setSelectedStairType('stairs_up');
                                    if (item.key === 'stairs_down') setSelectedStairType('stairs_down');
                                    setActiveObjCategory(null);
                                  }}
                                  className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                                    isSelected
                                      ? 'bg-slate-800 text-white ring-1 ring-[#D4A14B]'
                                      : 'text-slate-200 hover:bg-slate-800'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 truncate">
                                    <BattleObjectIcon
                                      type={item.key}
                                      torchColor={isLightSource(item.key) ? selectedTorchColor : undefined}
                                      className="h-3.5 w-3.5 shrink-0"
                                    />
                                    <span className="truncate">{item.label}</span>
                                  </div>
                                  {isLightSource(item.key) && (
                                    <span
                                      className="h-2.5 w-2.5 rounded-full border border-white/30 shrink-0"
                                      style={{ backgroundColor: getTorchLightPreset(selectedTorchColor).hex }}
                                    />
                                  )}
                                </button>
                              );
                            })}

                            {/* Extra sub-options for Light (Torch Color Picker) */}
                            {cat.items.some((i) => isLightSource(i.key)) && isLightSource(selectedObject) && (
                              <div className="mt-2 border-t border-slate-800 pt-2">
                                <div className="mb-1 px-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                                  Lichtfarbe
                                </div>
                                <div className="grid grid-cols-5 gap-1">
                                  {TORCH_LIGHT_PRESETS.map((preset) => (
                                    <button
                                      key={preset.key}
                                      type="button"
                                      onClick={() => {
                                        setSelectedTorchColor(preset.key);
                                        setBrushMode('object');
                                      }}
                                      title={preset.label}
                                      className={`h-6 rounded-md border flex items-center justify-center transition-all ${
                                        selectedTorchColor === preset.key
                                          ? 'border-white ring-2 ring-[#D4A14B]'
                                          : 'border-slate-700 hover:scale-105'
                                      }`}
                                      style={{ backgroundColor: preset.hex }}
                                    />
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {toolTab === 'karte' && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">Nebel & Start</span>
              <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBrushMode('fog_set')}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium whitespace-nowrap ${
                brushMode === 'fog_set'
                  ? 'bg-[#D4A14B] font-semibold text-[#0D1015]'
                  : 'bg-[#0D1015] text-slate-300 hover:bg-slate-800'
              }`}
            >
              <EyeOff className="h-3.5 w-3.5" />
              Start-Nebel
            </button>
            <button
              type="button"
              onClick={() => setBrushMode('fog_clear')}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium whitespace-nowrap ${
                brushMode === 'fog_clear'
                  ? 'bg-[#D4A14B] font-semibold text-[#0D1015]'
                  : 'bg-[#0D1015] text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Eraser className="h-3.5 w-3.5" />
              Nebel weg
            </button>
            <button
              type="button"
              onClick={() => setBrushMode('start_pos')}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium whitespace-nowrap ${
                brushMode === 'start_pos'
                  ? 'bg-[#D4A14B] font-semibold text-[#0D1015]'
                  : 'bg-[#0D1015] text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Crosshair className="h-3.5 w-3.5 text-emerald-400" />
              Startposition
            </button>
              </div>
            </div>
            <div className="flex flex-col items-start gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">Ebene</span>
            <button
              type="button"
              onClick={() =>
                updateDraft({
                  ...battlemap,
                  tiles: new Array(battlemap.cols * battlemap.rows).fill('empty'),
                  fog: new Array(battlemap.cols * battlemap.rows).fill(false),
                  edges: {},
                  openEdgeDoors: [],
                  tileColors: {},
                  objects: {},
                  torchColors: {},
                })
              }
              className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-700 bg-[#0D1015] px-3 text-[13px] font-medium text-slate-300 transition-colors hover:border-red-800 hover:text-red-300"
            >
              Ebene leeren (Transparent)
            </button>
            </div>
          </div>
        )}

        {/* Pro Tip Helper Line */}
        <div className="flex flex-wrap items-center justify-between border-t border-slate-800/80 pt-2 text-[11px] text-slate-400">
          <span>
            {brushMode === 'room' ? (
              <>
                💡 <strong>Linksklick &amp; Ziehen:</strong> Kompletten Raum (4 Wände) aufziehen · <strong>Rechtsklick / Ziehen:</strong> Wand-Linie entfernen
              </>
            ) : brushMode === 'edge' ? (
              <>
                💡 <strong>Klick oder Ziehen:</strong> Gerade Wand-, Tür- oder Fenster-Linie ohne Zickzack zeichnen · <strong>Rechtsklick / Ziehen:</strong> Linie entfernen
              </>
            ) : brushMode === 'object' ? (
              <>
                💡 <strong>Linksklick:</strong> Objekt auf Boden platzieren · <strong>Rechtsklick:</strong> Objekt entfernen (Boden bleibt erhalten)
              </>
            ) : brushMode === 'start_pos' ? (
              <>
                💡 <strong>Linksklick:</strong> Spieler-Startposition festlegen (dort werden Spielertokens generiert) · <strong>Rechtsklick:</strong> Startposition löschen
              </>
            ) : brushMode === 'color_only' ? (
              <>
                💡 <strong>Linksklick:</strong> Vorhandenen Boden umfärben (Maserung bleibt) · <strong>Rechtsklick:</strong> Auf Standardfarbe zurücksetzen
              </>
            ) : (
              <>
                💡 <strong>Linksklick:</strong> Boden setzen · <strong>Rechtsklick:</strong> Boden entfernen (Transparent)
              </>
            )}
          </span>
          <span className="text-slate-500">
            Navigation: <strong>Leertaste + Ziehen</strong>, <strong>Mittlere Maustaste</strong> oder Steuerkreuz unten rechts
          </span>
        </div>
      </div>

      {/* Builder Canvas */}
      <div className="flex min-w-0 flex-1 flex-col gap-2 rounded-xl border border-slate-800 bg-[#11151C] p-2 xl:sticky xl:top-2 xl:self-start">
        <div className="relative">
          <MapViewport
            camera={camera}
            onMouseDown={(e) => {
              if (e.button === 1 || isSpacePressed || brushMode === 'pan') {
                e.preventDefault();
                handlePanStart(e.clientX, e.clientY);
              }
            }}
            onMouseUp={handlePanEnd}
            onContextMenu={(e) => e.preventDefault()}
            className={
              isSpacePressed || brushMode === 'pan'
                ? isPanning
                  ? 'cursor-grabbing'
                  : 'cursor-grab'
                : ''
            }
          >
            <div
              ref={gridRef}
              onMouseMove={(e) => {
                if (
                  (brushMode !== 'edge' && brushMode !== 'room') ||
                  isSpacePressed ||
                  isPanning
                ) {
                  if (hoverEdgeKey) setHoverEdgeKey(null);
                  return;
                }

                const coords = getGridCoords(e.clientX, e.clientY);
                const drag = edgeDragRef.current;

                if (drag && coords) {
                  setHoverEdgeKey(null);
                  if (drag.mode === 'room') {
                    const cx = Math.max(0, Math.min(battlemap.cols - 1, Math.floor(coords.gx)));
                    const cy = Math.max(0, Math.min(battlemap.rows - 1, Math.floor(coords.gy)));
                    setEdgePreview(
                      computeRoomEdges(drag.startGx, drag.startGy, cx, cy),
                      selectedWallStyle
                    );
                  } else {
                    setEdgePreview(
                      computeStraightLineEdges(
                        drag.startGx,
                        drag.startGy,
                        coords.gx,
                        coords.gy,
                        drag.startEdge
                      ),
                      drag.button === 'right' ? 'erase' : selectedEdge
                    );
                  }
                  return;
                }

                if (brushMode === 'room' && coords) {
                  setHoverEdgeKey(null);
                  const cx = Math.max(0, Math.min(battlemap.cols - 1, Math.floor(coords.gx)));
                  const cy = Math.max(0, Math.min(battlemap.rows - 1, Math.floor(coords.gy)));
                  setEdgePreview(computeRoomEdges(cx, cy, cx, cy), selectedWallStyle);
                  return;
                }

                if (previewEdgeKeys.length > 0) {
                  setEdgePreview([], null);
                }
                const edgeKey = getNearestEdgeKey(e.clientX, e.clientY);
                setHoverEdgeKey(edgeKey);
              }}
              onMouseLeave={() => {
                setHoverEdgeKey(null);
                if (!edgeDragRef.current && previewEdgeKeys.length > 0) {
                  setEdgePreview([], null);
                }
                setHoverCell(null);
              }}
              className="relative select-none"
              style={{
                width: battlemap.cols * cellPx,
                height: battlemap.rows * cellPx,
                display: 'grid',
                gridTemplateColumns: `repeat(${battlemap.cols}, ${cellPx}px)`,
                gridTemplateRows: `repeat(${battlemap.rows}, ${cellPx}px)`,
                backgroundImage:
                  'radial-gradient(circle, rgba(255,255,255,0.08) 1px, transparent 1px)',
                backgroundSize: `${cellPx}px ${cellPx}px`,
              }}
            >
              {battlemap.tiles.map((tile, idx) => {
                const x = idx % battlemap.cols;
                const y = Math.floor(idx / battlemap.cols);
                const cellKey = `${x},${y}`;
                const meta = BATTLE_TILE_META[tile];
                const customColor = battlemap.tileColors?.[cellKey];
                const bgColor = tile === 'empty' ? 'transparent' : customColor || meta.bg;
                const borderCol = tileBorderColor(tile, true);
                const cellObject = battlemap.objects?.[cellKey];
                const isFogged = battlemap.fog[idx];
                const cellLight = torchColorLight[idx];
                const light = cellLight?.intensity ?? 0;
                const isBrushHovered = hoverBrushSet?.has(cellKey) ?? false;

                return (
                  <div
                    key={idx}
                    onContextMenu={(e) => e.preventDefault()}
                    onDoubleClick={(e) => {
                      e.preventDefault();
                      if (cellObject === 'stairs_up' || cellObject === 'stairs_down') {
                        const target = findAdjacentFloorForStair(battlemap, cellObject);
                        if (target) {
                          updateDraft(switchBattlemapFloor(battlemap, target.id));
                        } else {
                          updateDraft(
                            createAdjacentFloor(
                              battlemap,
                              cellObject === 'stairs_up' ? 'up' : 'down',
                              true
                            )
                          );
                        }
                      }
                    }}
                    onMouseDown={(e) => {
                      if (e.button === 1 || isSpacePressed || brushMode === 'pan') {
                        handlePanStart(e.clientX, e.clientY);
                        return;
                      }
                      if (e.button === 2) {
                        e.preventDefault();
                        e.stopPropagation();
                        if (brushMode === 'edge' || brushMode === 'room') {
                          const coords = getGridCoords(e.clientX, e.clientY);
                          if (!coords) return;
                          const startEdge = getNearestEdgeKey(e.clientX, e.clientY);
                          edgeDragRef.current = {
                            button: 'right',
                            mode: brushMode === 'room' ? 'room' : 'line',
                            startGx: coords.gx,
                            startGy: coords.gy,
                            startEdge,
                          };
                          setEdgePreview(startEdge ? [startEdge] : [], 'erase');
                          return;
                        }
                        // Doppel-Rechtsklick auf dieselbe Zelle: zurück zum Mauszeiger
                        const now = Date.now();
                        if (now - lastRightClickTimeRef.current < 400 && lastRightClickCellRef.current === cellKey) {
                          setBrushMode('cursor');
                          setEdgePreview([], null);
                          edgeDragRef.current = null;
                          lastRightClickTimeRef.current = 0;
                          lastRightClickCellRef.current = '';
                          return;
                        }
                        lastRightClickTimeRef.current = now;
                        lastRightClickCellRef.current = cellKey;
                        // Rechte Maustaste gedrückt halten: alle überfahrenen Zellen werden gelöscht
                        rightEraseMapRef.current = null;
                        setIsRightPainting(true);
                        clearAtCell(x, y);
                        return;
                      }
                      if (e.button === 0) {
                        if (brushMode === 'edge' || brushMode === 'room') {
                          const coords = getGridCoords(e.clientX, e.clientY);
                          if (!coords) return;
                          if (brushMode === 'room') {
                            const cx = Math.max(0, Math.min(battlemap.cols - 1, Math.floor(coords.gx)));
                            const cy = Math.max(0, Math.min(battlemap.rows - 1, Math.floor(coords.gy)));
                            edgeDragRef.current = {
                              button: 'left',
                              mode: 'room',
                              startGx: cx,
                              startGy: cy,
                              startEdge: null,
                            };
                            setEdgePreview(
                              computeRoomEdges(cx, cy, cx, cy),
                              selectedWallStyle
                            );
                          } else {
                            const startEdge = getNearestEdgeKey(e.clientX, e.clientY);
                            edgeDragRef.current = {
                              button: 'left',
                              mode: 'line',
                              startGx: coords.gx,
                              startGy: coords.gy,
                              startEdge,
                            };
                            setEdgePreview(startEdge ? [startEdge] : [], selectedEdge);
                          }
                          return;
                        }
                        setIsPainting(true);
                        applyAtCell(x, y);
                      }
                    }}
                    onMouseEnter={() => {
                      setHoverCell({ x, y });
                      if (isPanning || brushMode === 'edge' || brushMode === 'room') return;
                      if (isPainting) applyAtCell(x, y);
                      else if (isRightPainting) clearAtCell(x, y);
                    }}
                    style={{
                      backgroundColor: bgColor,
                      borderColor: borderCol,
                    }}
                    className={`relative border-[0.5px] transition-colors ${
                      isSpacePressed || brushMode === 'pan'
                        ? 'cursor-grab'
                        : brushMode === 'edge' || brushMode === 'room'
                        ? 'cursor-crosshair'
                        : 'cursor-crosshair hover:brightness-110'
                    }`}
                  >
                    {isBrushHovered && (
                      <div className="pointer-events-none absolute inset-0 z-[7] bg-[#D4A14B]/20 ring-1 ring-inset ring-[#D4A14B]/70" />
                    )}
                    {tile !== 'empty' && <FloorTextureLayer tile={tile} x={x} y={y} />}
                    {light > 0 && cellLight && (
                      <div
                        className="pointer-events-none absolute inset-0 z-[3]"
                        style={{
                          backgroundColor: `rgba(${cellLight.r}, ${cellLight.g}, ${cellLight.b}, ${(light * 0.27).toFixed(3)})`,
                          boxShadow: `inset 0 0 15px rgba(${cellLight.r}, ${cellLight.g}, ${cellLight.b}, ${(light * 0.24).toFixed(3)})`,
                        }}
                      />
                    )}
                    {tile === 'pillar' && !cellObject && (
                      <BattleObjectLayer objectType="pillar" />
                    )}
                    {tile === 'door' && (
                      <div className="absolute inset-x-1 top-1/2 flex h-2.5 -translate-y-1/2 items-center justify-center rounded-sm border border-[#F5D08A]/70 bg-[#8C5E35] shadow-sm">
                        <div className="h-1 w-1 rounded-full bg-[#F5D08A]" />
                      </div>
                    )}
                    {tile === 'window' && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-1">
                        <div
                          className="relative flex h-2 w-full items-center justify-center rounded-sm border"
                          style={
                            light > 0 && cellLight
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
                    <BattleObjectLayer
                      objectType={cellObject}
                      torchColor={battlemap.torchColors?.[cellKey]}
                      x={x}
                      y={y}
                      allObjects={battlemap.objects}
                    />
                    {battlemap.startPosition?.x === x && battlemap.startPosition?.y === y && (
                      <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600/90 text-white shadow-lg ring-2 ring-white/80 text-[10px] font-bold" title="Spieler-Startposition">
                          S
                        </div>
                      </div>
                    )}
                    {isFogged && (
                      <div className="absolute inset-0 z-10 bg-[#05070A]/65" />
                    )}
                  </div>
                );
              })}

              <BattlemapEdgesOverlay
                edges={battlemap.edges}
                openEdgeDoors={battlemap.openEdgeDoors}
                cellPx={cellPx}
                cols={battlemap.cols}
                rows={battlemap.rows}
                torchColorLight={torchColorLight}
                hoverEdgeKey={
                  brushMode === 'edge' && !isSpacePressed && !isPanning
                    ? hoverEdgeKey
                    : null
                }
                hoverEdgeType={brushMode === 'edge' ? selectedEdge : null}
                previewEdgeKeys={
                  (brushMode === 'edge' || brushMode === 'room') && !isSpacePressed && !isPanning
                    ? previewEdgeKeys
                    : []
                }
                previewEdgeMode={
                  brushMode === 'edge' || brushMode === 'room' ? previewEdgeMode : null
                }
              />
            </div>
          </MapViewport>

          {/* Quick Floating Pan Controls & Center Button */}
          <div className="pointer-events-auto absolute bottom-4 right-4 z-20 flex items-center gap-1 rounded-xl border border-slate-700/80 bg-[#161B22]/90 p-1.5 shadow-xl backdrop-blur-md">
            <button
              type="button"
              title="Nach links schwenken"
              onClick={() => scrollByOffset(-180, 0)}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700 bg-[#0D1015] text-slate-300 transition-colors hover:border-[#D4A14B] hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
            <div className="flex flex-col gap-1">
              <button
                type="button"
                title="Nach oben schwenken"
                onClick={() => scrollByOffset(0, -180)}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700 bg-[#0D1015] text-slate-300 transition-colors hover:border-[#D4A14B] hover:text-white"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Nach unten schwenken"
                onClick={() => scrollByOffset(0, 180)}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700 bg-[#0D1015] text-slate-300 transition-colors hover:border-[#D4A14B] hover:text-white"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
            </div>
            <button
              type="button"
              title="Nach rechts schwenken"
              onClick={() => scrollByOffset(180, 0)}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700 bg-[#0D1015] text-slate-300 transition-colors hover:border-[#D4A14B] hover:text-white"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <div className="mx-1 h-6 w-px bg-slate-700" />
            <div className="flex items-center gap-1 text-xs text-slate-400">
              <button
                type="button"
                onClick={() => camera.zoomBy(1 / 1.15)}
                className="h-8 w-7 rounded-md border border-slate-700 bg-[#0D1015] font-mono-num text-slate-200 hover:border-slate-500"
              >
                -
              </button>
              <span className="w-11 text-center font-mono-num text-[11px] text-slate-300">
                {cellPx}px
              </span>
              <button
                type="button"
                onClick={() => camera.zoomBy(1.15)}
                className="h-8 w-7 rounded-md border border-slate-700 bg-[#0D1015] font-mono-num text-slate-200 hover:border-slate-500"
              >
                +
              </button>
            </div>
            <div className="mx-1 h-6 w-px bg-slate-700" />
            <button
              type="button"
              title="Ganze Karte einpassen und zentrieren"
              onClick={scrollToCenter}
              className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0D1015] px-2 text-[11px] font-medium text-slate-200 transition-colors hover:border-[#D4A14B] hover:text-white"
            >
              <Crosshair className="h-3.5 w-3.5 text-[#D4A14B]" />
              <span>Einpassen</span>
            </button>
          </div>
        </div>
          <div className="flex flex-wrap items-center gap-2 pt-2 text-xs text-slate-400">
          <span>
            Karten-Baufläche:{' '}
            <strong className="font-mono-num text-slate-200">
              {battlemap.cols}×{battlemap.rows}
            </strong>{' '}
            Felder
          </span>
          {hasUnsavedChanges && (
            <span className="rounded bg-[#D4A14B]/15 px-2 py-0.5 text-[11px] font-medium text-[#F5D08A] ring-1 ring-[#D4A14B]/35">
              Entwurf (Battlemap bleibt unverändert bis „Speichern“)
            </span>
          )}
          </div>
      </div>
      </div>

      {copyModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => setCopyModalOpen(false)}
          >
            <div
              className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#161B22] p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-display text-lg font-semibold text-white">
                Karte als Kopie speichern
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Vergib einen neuen Namen für deine eigene bearbeitbare Kopie von „{battlemap.name}“.
              </p>

              <div className="mt-4">
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Neuer Kartenname
                </label>
                <input
                  type="text"
                  autoFocus
                  onFocus={(e) => e.target.select()}
                  value={copyNameInput}
                  onChange={(e) => setCopyNameInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleConfirmDuplicate();
                    if (e.key === 'Escape') setCopyModalOpen(false);
                  }}
                  placeholder="z.B. Taverne Erdgeschoss"
                  className="h-10 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-3 text-sm text-white focus:border-[#D4A14B] focus:outline-none"
                />
              </div>

              <div className="mt-6 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setCopyModalOpen(false)}
                  className="h-9 rounded-lg border border-slate-700 bg-[#0D1015] px-4 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white"
                >
                  Abbrechen
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDuplicate}
                  className="h-9 rounded-lg bg-[#D4A14B] px-4 text-xs font-semibold text-[#0D1015] hover:bg-[#E0B15E]"
                >
                  Kopie speichern
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

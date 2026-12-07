import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Crosshair,
  Dices,
  DoorClosed,
  DoorOpen,
  ExternalLink,
  Eye,
  EyeOff,
  Footprints,
  Hand,
  Layers,
  Monitor,
  PencilRuler,
  Ruler,
  Search,
  Shield,
  Skull,
  Trash2,
  Users,
  Zap,
} from 'lucide-react';
import {
  BattleMapState,
  BattleToken,
  Monster,
  PlayerCharacter,
} from '../types/dnd';
import { BATTLE_TILE_META, TORCH_LIGHT_PRESETS, tileBorderColor } from '../data/battlemapTiles';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { isStandardBattleMap } from '../data/mapPresets';
import { createId, rollD20 } from '../utils/dice';
import {
  ensurePartyTokensOnMap,
  getMonsterVision,
  getNextMonsterNumber,
  getPlayerVision,
  resolveTokenStats,
} from '../utils/tokenStats';
import {
  computePlayerVisibilityAndLight,
  hasLineOfSight,
  isTokenVisibleToPlayers,
} from '../utils/lineOfSight';
import {
  createAdjacentFloor,
  findAdjacentFloorForStair,
  getSortedFloors,
  moveTokenToFloor,
  switchBattlemapFloor,
} from '../utils/battlemapFloors';
import { InitiativeField } from './InitiativeField';
import { HpDeltaControls } from './HpDeltaControls';
import { DeathSavesControls } from './DeathSavesControls';
import { BattlemapEdgesOverlay } from './BattlemapEdgesOverlay';
import { BattleObjectIcon, BattleObjectLayer, FloorTextureLayer } from './BattlemapTileDecor';
import { computeDamageStage, TokenDamageCracks } from './TokenDamageCracks';

interface BattlemapPlayProps {
  battlemaps: BattleMapState[];
  activeBattlemapId: string;
  onSelectBattlemap: (id: string) => void;
  onUpdateBattlemap: (map: BattleMapState) => void;
  onOpenCreator: () => void;
  party: PlayerCharacter[];
  monsters: Monster[];
}

type PlayTool = 'none' | 'fog_add' | 'fog_clear' | 'measure' | 'pan';

type ContextMenuState =
  | {
      kind: 'cell';
      x: number;
      y: number;
      clientX: number;
      clientY: number;
    }
  | {
      kind: 'token';
      tokenId: string;
      clientX: number;
      clientY: number;
    };

function getLineCells(x0: number, y0: number, x1: number, y1: number): Set<string> {
  const cells = new Set<string>();
  let cx = x0;
  let cy = y0;
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;

  while (true) {
    cells.add(`${cx},${cy}`);
    if (cx === x1 && cy === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      cx += sx;
    }
    if (e2 < dx) {
      err += dx;
      cy += sy;
    }
  }
  return cells;
}

export const BattlemapPlay: React.FC<BattlemapPlayProps> = ({
  battlemaps,
  activeBattlemapId,
  onSelectBattlemap,
  onUpdateBattlemap,
  onOpenCreator,
  party,
  monsters,
}) => {
  const battlemap =
    battlemaps.find((m) => m.id === activeBattlemapId) ?? battlemaps[0];

  const [tool, setTool] = useState<PlayTool>('none');
  const [selectedTokenId, setSelectedTokenId] = useState<string | null>(null);
  const [draggingTokenId, setDraggingTokenId] = useState<string | null>(null);
  const tokenPressInfoRef = useRef<{ id: string; wasSelected: boolean; moved: boolean } | null>(null);
  const [isFogDragging, setIsFogDragging] = useState(false);
  const [showGrid, setShowGrid] = useLocalStorage<boolean>('dm_show_grid', false);
  const [measureStart, setMeasureStart] = useState<{ x: number; y: number } | null>(null);
  const [measureEnd, setMeasureEnd] = useState<{ x: number; y: number } | null>(null);
  const [measureLocked, setMeasureLocked] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [monsterQuery, setMonsterQuery] = useState('');
  const [customTokenName, setCustomTokenName] = useState('Wache');
  const [cellPx, setCellPx] = useState<number>(42);
  const [previewPlayerView, setPreviewPlayerView] = useState(false);
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const [isPanning, setIsPanning] = useState(false);

  const { visibleCells, torchLight, torchColorLight } = useMemo(
    () => computePlayerVisibilityAndLight(battlemap),
    [battlemap]
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const panStartRef = useRef<{ x: number; y: number; scrollLeft: number; scrollTop: number }>({
    x: 0,
    y: 0,
    scrollLeft: 0,
    scrollTop: 0,
  });
  const rightClickDragStartRef = useRef<{ x: number; y: number; hasDragged: boolean } | null>(null);

  useEffect(() => {
    const onWindowMouseUp = () => {
      if (rightClickDragStartRef.current) {
        rightClickDragStartRef.current = null;
      }
      setIsPanning(false);
    };
    window.addEventListener('mouseup', onWindowMouseUp);
    return () => window.removeEventListener('mouseup', onWindowMouseUp);
  }, []);

  const toggleDoor = (cellIdx: number) => {
    const currentOpen = battlemap.openDoors ?? [];
    const isOpen = currentOpen.includes(cellIdx);
    const nextOpen = isOpen
      ? currentOpen.filter((idx) => idx !== cellIdx)
      : [...currentOpen, cellIdx];
    onUpdateBattlemap({
      ...battlemap,
      openDoors: nextOpen,
    });
  };

  const toggleEdgeDoor = (edgeKey: string) => {
    const currentOpen = battlemap.openEdgeDoors ?? [];
    const isOpen = currentOpen.includes(edgeKey);
    const nextOpen = isOpen
      ? currentOpen.filter((k) => k !== edgeKey)
      : [...currentOpen, edgeKey];
    onUpdateBattlemap({
      ...battlemap,
      openEdgeDoors: nextOpen,
    });
  };

  const handlePanStart = (clientX: number, clientY: number) => {
    if (!containerRef.current) return;
    setIsPanning(true);
    panStartRef.current = {
      x: clientX,
      y: clientY,
      scrollLeft: containerRef.current.scrollLeft,
      scrollTop: containerRef.current.scrollTop,
    };
  };

  const handlePanMove = (clientX: number, clientY: number) => {
    if (!isPanning || !containerRef.current) return;
    const dx = clientX - panStartRef.current.x;
    const dy = clientY - panStartRef.current.y;
    containerRef.current.scrollLeft = panStartRef.current.scrollLeft - dx;
    containerRef.current.scrollTop = panStartRef.current.scrollTop - dy;
  };

  const lastStairTransferRef = useRef<{ tokenId: string; time: number } | null>(null);

  const handlePanEnd = () => {
    setIsPanning(false);
    if (draggingTokenId) {
      const draggedTok = battlemap.tokens.find((t) => t.id === draggingTokenId);
      const cellObj = draggedTok ? battlemap.objects?.[`${draggedTok.x},${draggedTok.y}`] : undefined;
      const currentTokenId = draggingTokenId;
      setDraggingTokenId(null);

      if (draggedTok && (cellObj === 'stairs_up' || cellObj === 'stairs_down')) {
        const now = Date.now();
        const last = lastStairTransferRef.current;
        if (!last || last.tokenId !== currentTokenId || now - last.time > 1200) {
          lastStairTransferRef.current = { tokenId: currentTokenId, time: now };
          const targetFloor = findAdjacentFloorForStair(battlemap, cellObj);
          if (targetFloor) {
            onUpdateBattlemap(
              moveTokenToFloor(battlemap, draggedTok.id, targetFloor.id)
            );
          } else {
            const created = createAdjacentFloor(
              battlemap,
              cellObj === 'stairs_up' ? 'up' : 'down',
              true
            );
            const newFloorId = created.activeFloorId;
            if (newFloorId) {
              const backToSource = switchBattlemapFloor(
                created,
                activeFloorId ?? created.floors![0].id
              );
              onUpdateBattlemap(
                moveTokenToFloor(backToSource, draggedTok.id, newFloorId)
              );
            }
          }
        }
      }
    }
  };

  const scrollByOffset = (dx: number, dy: number) => {
    containerRef.current?.scrollBy({ left: dx, top: dy, behavior: 'smooth' });
  };

  const scrollToCenter = () => {
    if (!containerRef.current) return;
    const maxScrollX = containerRef.current.scrollWidth - containerRef.current.clientWidth;
    const maxScrollY = containerRef.current.scrollHeight - containerRef.current.clientHeight;
    containerRef.current.scrollTo({
      left: Math.max(0, maxScrollX / 2),
      top: Math.max(0, maxScrollY / 2),
      behavior: 'auto',
    });
  };

  useEffect(() => {
    if (!containerRef.current) return;
    const el = containerRef.current;
    const w = el.clientWidth - 24;
    const h = el.clientHeight - 24;
    if (w > 0 && h > 0) {
      const fitX = w / battlemap.cols;
      const fitY = h / battlemap.rows;
      const best = Math.floor(Math.min(fitX, fitY));
      setCellPx(Math.max(36, Math.min(72, best)));
    }
  }, [battlemap.id, battlemap.cols, battlemap.rows]);

  useEffect(() => {
    scrollToCenter();
  }, [battlemap.id, cellPx]);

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
      if (e.key === 'Escape') {
        setContextMenu(null);
        setSelectedTokenId(null);
        setTool('none');
        setMeasureStart(null);
        setMeasureEnd(null);
        setMeasureLocked(false);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpacePressed(false);
        setIsPanning(false);
      }
    };
    const onWindowClick = () => setContextMenu(null);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('click', onWindowClick);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('click', onWindowClick);
    };
  }, []);

  useEffect(() => {
    const { updatedMap, addedCount } = ensurePartyTokensOnMap(battlemap, party);
    if (addedCount > 0) {
      onUpdateBattlemap(updatedMap);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [battlemap.id]);

  const sortedTokens = useMemo(() => {
    return [...battlemap.tokens]
      .map((tok) => ({
        tok,
        stats: resolveTokenStats(tok, party, monsters),
      }))
      .sort((a, b) => {
        if (b.stats.initiative !== a.stats.initiative) {
          return b.stats.initiative - a.stats.initiative;
        }
        if (b.stats.initBonus !== a.stats.initBonus) {
          return b.stats.initBonus - a.stats.initBonus;
        }
        return a.tok.name.localeCompare(b.tok.name, 'de');
      });
  }, [battlemap.tokens, party, monsters]);

  const activeTurnTokenId = useMemo(() => {
    if (sortedTokens.length === 0) return null;
    const exists = sortedTokens.some((item) => item.tok.id === battlemap.activeTurnTokenId);
    return exists ? (battlemap.activeTurnTokenId ?? sortedTokens[0].tok.id) : sortedTokens[0].tok.id;
  }, [sortedTokens, battlemap.activeTurnTokenId]);

  const combatRound = battlemap.combatRound ?? 1;

  const focusedTokenEntry = useMemo(() => {
    if (!selectedTokenId) return null;
    return sortedTokens.find((item) => item.tok.id === selectedTokenId) ?? null;
  }, [selectedTokenId, sortedTokens]);

  const sortedFloors = useMemo(() => getSortedFloors(battlemap), [battlemap]);
  const activeFloorId = battlemap.activeFloorId ?? sortedFloors[0]?.id;
  const hasStairsOnFloor = useMemo(
    () =>
      Object.values(battlemap.objects ?? {}).some(
        (obj) => obj === 'stairs_up' || obj === 'stairs_down'
      ),
    [battlemap.objects]
  );

  const focusedTokenStairObj = focusedTokenEntry
    ? battlemap.objects?.[`${focusedTokenEntry.tok.x},${focusedTokenEntry.tok.y}`]
    : undefined;
  const focusedStairDirection =
    focusedTokenStairObj === 'stairs_up' || focusedTokenStairObj === 'stairs_down'
      ? focusedTokenStairObj
      : null;
  const focusedStairTarget = focusedStairDirection
    ? findAdjacentFloorForStair(battlemap, focusedStairDirection)
    : undefined;

  const toggleTool = (next: Exclude<PlayTool, 'none'>) => {
    setTool((prev) => {
      const target = prev === next ? 'none' : next;
      if (target !== 'measure') {
        setMeasureStart(null);
        setMeasureEnd(null);
        setMeasureLocked(false);
      }
      return target;
    });
  };

  const stopMeasuring = () => {
    setTool('none');
    setMeasureStart(null);
    setMeasureEnd(null);
    setMeasureLocked(false);
  };

  const applyFogAt = (x: number, y: number) => {
    const idx = y * battlemap.cols + x;
    if (tool === 'fog_add') {
      if (battlemap.fog[idx]) return;
      const next = [...battlemap.fog];
      next[idx] = true;
      onUpdateBattlemap({ ...battlemap, fog: next });
    } else if (tool === 'fog_clear') {
      if (!battlemap.fog[idx]) return;
      const next = [...battlemap.fog];
      next[idx] = false;
      onUpdateBattlemap({ ...battlemap, fog: next });
    }
  };

  const handleCellMouseDown = (e: React.MouseEvent, x: number, y: number) => {
    if (e.button !== 0) return;
    if (tool === 'fog_add' || tool === 'fog_clear') {
      setIsFogDragging(true);
      applyFogAt(x, y);
    } else if (tool === 'measure') {
      if (e.detail >= 2) {
        stopMeasuring();
        return;
      }
      if (
        measureStart &&
        !measureLocked &&
        (measureStart.x !== x || measureStart.y !== y)
      ) {
        setMeasureEnd({ x, y });
        setMeasureLocked(true);
      } else {
        setMeasureStart({ x, y });
        setMeasureEnd({ x, y });
        setMeasureLocked(false);
      }
    } else {
      const cellIdx = y * battlemap.cols + x;
      const cellObj = battlemap.objects?.[`${x},${y}`];
      if (battlemap.tiles[cellIdx] === 'door') {
        toggleDoor(cellIdx);
      } else if (cellObj === 'stairs_up' || cellObj === 'stairs_down') {
        const targetFloor = findAdjacentFloorForStair(battlemap, cellObj);
        if (targetFloor) {
          onUpdateBattlemap(switchBattlemapFloor(battlemap, targetFloor.id));
        } else {
          onUpdateBattlemap(
            createAdjacentFloor(battlemap, cellObj === 'stairs_up' ? 'up' : 'down', true)
          );
        }
      } else {
        setSelectedTokenId(null);
      }
    }
  };

  const handleCellMouseEnter = (x: number, y: number) => {
    if (draggingTokenId) {
      if (tokenPressInfoRef.current && tokenPressInfoRef.current.id === draggingTokenId) {
        tokenPressInfoRef.current.moved = true;
      }
      const draggedTok = battlemap.tokens.find((t) => t.id === draggingTokenId);
      if (draggedTok) {
        const sameCell = x === draggedTok.x && y === draggedTok.y;
        const openDoors = battlemap.openDoors ? new Set(battlemap.openDoors) : undefined;
        const openEdgeDoors = battlemap.openEdgeDoors ? new Set(battlemap.openEdgeDoors) : undefined;

        const pathClear =
          sameCell ||
          hasLineOfSight(battlemap, draggedTok.x, draggedTok.y, x, y, {
            openDoors,
            openEdgeDoors,
            blockFog: false,
          });

        if (pathClear) {
          onUpdateBattlemap({
            ...battlemap,
            tokens: battlemap.tokens.map((tok) =>
              tok.id === draggingTokenId
                ? {
                    ...tok,
                    x: Math.min(battlemap.cols - tok.size, Math.max(0, x)),
                    y: Math.min(battlemap.rows - tok.size, Math.max(0, y)),
                  }
                : tok
            ),
          });
        }
      }
      return;
    }


    if (isFogDragging && (tool === 'fog_add' || tool === 'fog_clear')) {
      applyFogAt(x, y);
    }
    if (tool === 'measure' && measureStart && !measureLocked) {
      setMeasureEnd({ x, y });
    }
  };

  const placePlayerAt = (pc: PlayerCharacter, x: number, y: number) => {
    const alreadyPlaced = battlemap.tokens.some(
      (t) => t.kind === 'player' && t.sourceId === pc.id
    );
    if (alreadyPlaced) {
      setContextMenu(null);
      return;
    }
    const initials = pc.name
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    const rolledInit = rollD20(pc.initiativeBonus).total;
    const tok: BattleToken = {
      id: createId('tok'),
      name: pc.name,
      shortLabel: initials,
      kind: 'player',
      x,
      y,
      size: 1,
      color: pc.tokenColor,
      currentHp: pc.currentHp,
      maxHp: pc.maxHp,
      ac: pc.ac,
      conditions: [],
      sourceId: pc.id,
      initiative: rolledInit,
      initBonus: pc.initiativeBonus,
      speed: pc.speed,
      vision: getPlayerVision(pc),
    };
    onUpdateBattlemap({ ...battlemap, tokens: [...battlemap.tokens, tok] });
    setContextMenu(null);
  };

  const placeMonsterAt = (mon: Monster, x: number, y: number) => {
    const sizeMap: Record<Monster['size'], 1 | 2 | 3 | 4> = {
      Winzig: 1,
      Klein: 1,
      Mittel: 1,
      Groß: 2,
      Riesig: 3,
      Gigantisch: 4,
    };
    const size = sizeMap[mon.size] ?? 1;
    const monsterNumber = getNextMonsterNumber(battlemap.tokens, mon);
    const shortLabel = mon.name
      .split(/[\s-]+/)
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    const dexMod = Math.floor((mon.abilities.dex - 10) / 2);
    const rolledInit = rollD20(dexMod).total;

    const tok: BattleToken = {
      id: createId('tok'),
      name: `${mon.name} ${monsterNumber}`,
      shortLabel: `${shortLabel}${monsterNumber}`,
      kind: 'monster',
      x: Math.min(battlemap.cols - size, Math.max(0, x)),
      y: Math.min(battlemap.rows - size, Math.max(0, y)),
      size,
      color: '#B91C1C',
      currentHp: mon.hp,
      maxHp: mon.hp,
      ac: mon.ac,
      conditions: [],
      sourceId: mon.id,
      imageUrl: mon.imageUrl,
      initiative: rolledInit,
      initBonus: dexMod,
      speed: mon.speed,
      vision: getMonsterVision(mon),
    };
    onUpdateBattlemap({ ...battlemap, tokens: [...battlemap.tokens, tok] });
    setContextMenu(null);
  };

  const placeCustomAt = (x: number, y: number) => {
    const name = customTokenName.trim() || 'NSC';
    const rolledInit = rollD20(0).total;
    const tok: BattleToken = {
      id: createId('tok'),
      name,
      shortLabel: name.slice(0, 2).toUpperCase(),
      kind: 'npc',
      x,
      y,
      size: 1,
      color: '#475569',
      currentHp: 12,
      maxHp: 12,
      ac: 12,
      conditions: [],
      initiative: rolledInit,
      initBonus: 0,
      speed: '9 m',
      vision: 'Normal (18 m)',
    };
    onUpdateBattlemap({ ...battlemap, tokens: [...battlemap.tokens, tok] });
    setContextMenu(null);
  };

  const updateToken = (id: string, patch: Partial<BattleToken>) => {
    onUpdateBattlemap({
      ...battlemap,
      tokens: battlemap.tokens.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    });
  };

  const adjustTokenHp = (tok: BattleToken, delta: number) => {
    const nextHp = Math.min(tok.maxHp, Math.max(0, tok.currentHp + delta));
    updateToken(tok.id, {
      currentHp: nextHp,
      deathSaves: nextHp > 0 ? { successes: 0, failures: 0 } : tok.deathSaves,
    });
  };

  const rerollAllInitiatives = () => {
    if (battlemap.tokens.length === 0) return;
    const updatedTokens = battlemap.tokens.map((tok) => {
      const stats = resolveTokenStats(tok, party, monsters);
      return {
        ...tok,
        initBonus: stats.initBonus,
        speed: stats.speed,
        vision: stats.vision,
        initiative: rollD20(stats.initBonus).total,
      };
    });
    const nextFirst = [...updatedTokens].sort((a, b) => {
      const ai = a.initiative ?? 0;
      const bi = b.initiative ?? 0;
      if (bi !== ai) return bi - ai;
      return (b.initBonus ?? 0) - (a.initBonus ?? 0);
    })[0];

    onUpdateBattlemap({
      ...battlemap,
      tokens: updatedTokens,
      combatRound: 1,
      activeTurnTokenId: nextFirst?.id ?? null,
    });
  };

  const rerollSingleInitiative = (tok: BattleToken) => {
    const stats = resolveTokenStats(tok, party, monsters);
    updateToken(tok.id, {
      initBonus: stats.initBonus,
      initiative: rollD20(stats.initBonus).total,
    });
  };

  const advanceTurn = () => {
    if (sortedTokens.length === 0) return;
    const currentIdx = sortedTokens.findIndex((item) => item.tok.id === activeTurnTokenId);
    const isWrap = currentIdx === -1 || currentIdx + 1 >= sortedTokens.length;
    const nextIdx = isWrap ? 0 : currentIdx + 1;
    const nextRound = currentIdx !== -1 && isWrap ? combatRound + 1 : combatRound;
    const nextTokId = sortedTokens[nextIdx].tok.id;

    onUpdateBattlemap({
      ...battlemap,
      combatRound: nextRound,
      activeTurnTokenId: nextTokId,
    });
  };

  const measureDx =
    measureStart && measureEnd ? Math.abs(measureEnd.x - measureStart.x) : 0;
  const measureDy =
    measureStart && measureEnd ? Math.abs(measureEnd.y - measureStart.y) : 0;
  const distanceSquares = Math.max(measureDx, measureDy);
  const dmgDiagonalSquares =
    distanceSquares + Math.floor(Math.min(measureDx, measureDy) / 2);
  const directMeters = Math.hypot(measureDx, measureDy) * 1.5;

  const measureLineCells = useMemo(() => {
    if (tool !== 'measure' || !measureStart || !measureEnd) return null;
    return getLineCells(measureStart.x, measureStart.y, measureEnd.x, measureEnd.y);
  }, [tool, measureStart, measureEnd]);

  const filteredMonsters = monsters.filter((m) =>
    m.name.toLowerCase().includes(monsterQuery.trim().toLowerCase())
  );

  const contextToken =
    contextMenu?.kind === 'token'
      ? battlemap.tokens.find((t) => t.id === contextMenu.tokenId) ?? null
      : null;

  const contextTokenStats = contextToken
    ? resolveTokenStats(contextToken, party, monsters)
    : null;

  // Compute Chebyshev distance from focused token footprint for DM-only Movement & Vision ranges
  const getChebyshevFromToken = (tok: BattleToken, cx: number, cy: number) => {
    const minX = tok.x;
    const maxX = tok.x + tok.size - 1;
    const minY = tok.y;
    const maxY = tok.y + tok.size - 1;
    const dx = cx < minX ? minX - cx : cx > maxX ? cx - maxX : 0;
    const dy = cy < minY ? minY - cy : cy > maxY ? cy - maxY : 0;
    return Math.max(dx, dy);
  };

  return (
    <div
      className="flex flex-col gap-4"
      onMouseUp={() => {
        handlePanEnd();
        setIsFogDragging(false);
        if (
          tokenPressInfoRef.current &&
          tokenPressInfoRef.current.wasSelected &&
          !tokenPressInfoRef.current.moved
        ) {
          setSelectedTokenId(null);
        }
        tokenPressInfoRef.current = null;
        setDraggingTokenId(null);
        if (
          tool === 'measure' &&
          measureStart &&
          measureEnd &&
          (measureStart.x !== measureEnd.x || measureStart.y !== measureEnd.y)
        ) {
          setMeasureLocked(true);
        }
      }}
    >
      {/* Top Bar: Select Map to Play, Live Fog/Measure/Range Controls, Zoom, 2nd Monitor */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#161B22] p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Karte zum Bespielen auswählen"
            value={battlemap.id}
            onChange={(e) => onSelectBattlemap(e.target.value)}
            className="h-9 rounded-lg border border-slate-700 bg-[#0D1015] px-3 text-xs font-medium text-slate-100 focus:border-[#D4A14B] focus:outline-none"
          >
            {battlemaps.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.cols}×{m.rows})
              </option>
            ))}
          </select>

          {!isStandardBattleMap(battlemap) && (
          <button
            type="button"
            onClick={onOpenCreator}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0D1015] px-3 text-xs font-medium text-slate-200 hover:border-slate-500 whitespace-nowrap"
          >
            <PencilRuler className="h-3.5 w-3.5 text-[#D4A14B]" />
            Im Creator bearbeiten
          </button>
          )}

          <div className="mx-1 h-5 w-px bg-slate-800" />

          {[
            { id: 'fog_add', label: 'Nebel +', icon: EyeOff },
            { id: 'fog_clear', label: 'Nebel -', icon: Eye },
            { id: 'measure', label: 'Messen', icon: Ruler },
            { id: 'pan', label: 'Verschieben', icon: Hand },
          ].map((m) => {
            const Icon = m.icon;
            const active = tool === m.id || (m.id === 'pan' && isSpacePressed);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => toggleTool(m.id as Exclude<PlayTool, 'none'>)}
                title={
                  m.id === 'pan'
                    ? 'Karte verschieben (oder Leertaste / mittlere Maustaste gedrückt halten)'
                    : undefined
                }
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? m.id === 'pan'
                      ? 'bg-sky-500 font-semibold text-white ring-1 ring-sky-300'
                      : 'bg-[#D4A14B] font-semibold text-[#0D1015]'
                    : 'bg-[#0D1015] text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {Icon && <Icon className="h-3.5 w-3.5 shrink-0" />}
                <span>{m.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() =>
              onUpdateBattlemap({
                ...battlemap,
                fog: new Array(battlemap.cols * battlemap.rows).fill(false),
              })
            }
            className="h-9 rounded-lg border border-slate-800 bg-[#0D1015] px-2.5 text-xs text-slate-300 hover:border-slate-600 hover:text-white whitespace-nowrap"
          >
            Nebel aufdecken
          </button>
          <button
            type="button"
            onClick={() =>
              onUpdateBattlemap({
                ...battlemap,
                fog: new Array(battlemap.cols * battlemap.rows).fill(true),
              })
            }
            className="h-9 rounded-lg border border-slate-800 bg-[#0D1015] px-2.5 text-xs text-slate-300 hover:border-slate-600 hover:text-white whitespace-nowrap"
          >
            Alles vernebeln
          </button>
          <button
            type="button"
            onClick={() => setShowGrid((prev) => !prev)}
            title="Raster zwischen den Kacheln ein-/ausblenden (gilt auch für den zweiten Monitor)"
            className={`h-9 rounded-lg border px-2.5 text-xs whitespace-nowrap ${
              showGrid
                ? 'border-[#D4A14B] bg-[#D4A14B]/15 text-[#F5D08A]'
                : 'border-slate-800 bg-[#0D1015] text-slate-300 hover:border-slate-600 hover:text-white'
            }`}
          >
            Raster {showGrid ? 'an' : 'aus'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 text-xs text-slate-400">
            <button
              type="button"
              onClick={() => setCellPx((p) => Math.max(20, p - 4))}
              className="h-9 w-8 rounded-lg border border-slate-700 bg-[#0D1015] font-mono-num text-slate-200 hover:border-slate-500"
              title="Kleiner"
            >
              -
            </button>
            <span className="w-11 text-center font-mono-num text-[11px] text-slate-300">
              {cellPx}px
            </span>
            <button
              type="button"
              onClick={() => setCellPx((p) => Math.min(84, p + 4))}
              className="h-9 w-8 rounded-lg border border-slate-700 bg-[#0D1015] font-mono-num text-slate-200 hover:border-slate-500"
              title="Größer"
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={() => setPreviewPlayerView((v) => !v)}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
              previewPlayerView
                ? 'bg-amber-400 text-[#0D1015] shadow-lg ring-2 ring-amber-400/50'
                : 'border border-slate-700 bg-[#0D1015] text-slate-200 hover:border-[#D4A14B]'
            }`}
            title="Vorschau aktivieren: Zeigt die Karte genau so, wie die Spieler sie sehen (Monster hinter Wänden und im Nebel ausgeblendet)"
          >
            {previewPlayerView ? (
              <Eye className="h-3.5 w-3.5 text-[#0D1015]" />
            ) : (
              <EyeOff className="h-3.5 w-3.5 text-amber-400" />
            )}
            <span>Spieler-Sicht {previewPlayerView ? 'Aktiv' : 'Vorschau'}</span>
          </button>

          <a
            href="?view=player-battlemap"
            target="_blank"
            title="Spieler-Ansicht im Vollbild auf dem 2. Monitor öffnen"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#D4A14B] px-3.5 text-xs font-semibold text-[#0D1015] transition-colors hover:bg-[#E0B15E] whitespace-nowrap"
          >
            <Monitor className="h-3.5 w-3.5" />
            2. Monitor
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Main Split: Left Tactical Map — Right DM-Only Initiative & Token Stats */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_360px]">
        {/* Left: Playable Tactical Board */}
        <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-slate-800 bg-[#11151C] p-4">
          {previewPlayerView && (
            <div className="flex items-center justify-between rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              <span className="flex items-center gap-2">
                <EyeOff className="h-4 w-4 shrink-0 text-amber-400" />
                <span>
                  <strong>Spieler-Sicht Vorschau:</strong> Monster hinter Wänden oder im Nebel sind vor den Spielern verborgen und hier ausgeblendet.
                </span>
              </span>
              <button
                type="button"
                onClick={() => setPreviewPlayerView(false)}
                className="ml-2 font-medium text-amber-300 underline hover:text-white"
              >
                Vorschau beenden
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>
              Spielfeld:{' '}
              <strong className="font-mono-num text-slate-200">
                {battlemap.cols}×{battlemap.rows}
              </strong>{' '}
              Felder · Tokens:{' '}
              <strong className="font-mono-num text-slate-200">
                {battlemap.tokens.length}
              </strong>
            </span>

            {tool === 'measure' ? (
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="font-mono-num font-semibold text-[#D4A14B]">
                  {measureStart && measureEnd ? (
                    <>
                      Abstand: {distanceSquares} Felder · {(distanceSquares * 1.5).toFixed(1)} m ({distanceSquares * 5} ft)
                      {measureDx > 0 && measureDy > 0 && (
                        <span className="ml-2 font-normal text-amber-200/80">
                          · Diagonal-Regel: {(dmgDiagonalSquares * 1.5).toFixed(1)} m · Luftlinie: {directMeters.toFixed(1)} m
                        </span>
                      )}
                    </>
                  ) : (
                    'Auf ein Feld klicken oder ziehen (auch diagonal) · Doppelklick beendet Messen'
                  )}
                </span>
              </div>
            ) : focusedTokenEntry ? (
              <div className="flex flex-wrap items-center gap-3 text-[11px]">
                <span className="font-medium text-slate-200">
                  {focusedTokenEntry.tok.name}:
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  <span className="h-2 w-2 rounded-sm bg-emerald-400/70" />
                  Bewegung {focusedTokenEntry.stats.moveSquares} F. ({focusedTokenEntry.stats.speed})
                </span>
                <span className="inline-flex items-center gap-1 text-sky-300">
                  <span className="h-2 w-2 rounded-sm border border-sky-400/80" />
                  Sicht {focusedTokenEntry.stats.visionSquares} F. ({focusedTokenEntry.stats.vision})
                </span>
                {focusedTokenEntry && focusedStairDirection && (
                  <button
                    type="button"
                    onClick={() => {
                      if (focusedStairTarget) {
                        onUpdateBattlemap(
                          moveTokenToFloor(
                            battlemap,
                            focusedTokenEntry.tok.id,
                            focusedStairTarget.id
                          )
                        );
                      } else {
                        const created = createAdjacentFloor(
                          battlemap,
                          focusedStairDirection === 'stairs_up' ? 'up' : 'down',
                          true
                        );
                        const newFloorId = created.activeFloorId;
                        if (newFloorId) {
                          const backToSource = switchBattlemapFloor(
                            created,
                            activeFloorId ?? created.floors![0].id
                          );
                          onUpdateBattlemap(
                            moveTokenToFloor(
                              backToSource,
                              focusedTokenEntry.tok.id,
                              newFloorId
                            )
                          );
                        }
                      }
                    }}
                    className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#D4A14B]/70 bg-[#D4A14B]/15 px-2.5 text-[11px] font-semibold text-[#F5D08A] hover:bg-[#D4A14B] hover:text-[#0D1015]"
                  >
                    {focusedStairDirection === 'stairs_up' ? (
                      <ArrowUp className="h-3 w-3" />
                    ) : (
                      <ArrowDown className="h-3 w-3" />
                    )}
                    <span>
                      {focusedTokenEntry.tok.name.split(' ')[0]} →{' '}
                      {focusedStairTarget
                        ? focusedStairTarget.name
                        : focusedStairDirection === 'stairs_up'
                        ? 'Ebene darüber anlegen'
                        : 'Ebene darunter anlegen'}
                    </span>
                  </button>
                )}
              </div>
            ) : (
              <span>
                Token anklicken für Reichweite · Ziehen zum Bewegen · Treppe anklicken für Ebenen-Wechsel · Leertaste + Ziehen zum Verschieben
              </span>
            )}
          </div>

          {(sortedFloors.length > 1 || hasStairsOnFloor) && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#0D1015] px-3 py-1.5 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <Layers className="h-3.5 w-3.5 text-[#D4A14B]" />
                  Ebenen:
                </span>
                <div className="flex flex-wrap items-center gap-1">
                  {sortedFloors.map((floor) => {
                    const isActive = floor.id === activeFloorId;
                    return (
                      <button
                        key={floor.id}
                        type="button"
                        onClick={() =>
                          onUpdateBattlemap(switchBattlemapFloor(battlemap, floor.id))
                        }
                        className={`h-7 rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          isActive
                            ? 'bg-[#D4A14B] font-semibold text-[#0D1015]'
                            : 'bg-[#161B22] text-slate-300 hover:bg-slate-800 hover:text-white'
                        }`}
                      >
                        {floor.name}
                        {floor.tokens.length > 0 && (
                          <span
                            className={`ml-1.5 font-mono-num text-[10px] ${
                              isActive ? 'text-[#0D1015]/80' : 'text-slate-400'
                            }`}
                          >
                            ({floor.tokens.length})
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateBattlemap(createAdjacentFloor(battlemap, 'up', true))
                }
                title="Neue Ebene darüber anlegen — Räume & Wände dieser Ebene werden mitkopiert"
                className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-700 bg-[#161B22] px-2 text-[11px] font-medium text-slate-200 hover:border-[#D4A14B] hover:text-[#F5D08A]"
              >
                <ArrowUp className="h-3 w-3 text-[#D4A14B]" />
                <span>+ Ebene darüber</span>
              </button>
            </div>
          )}

          <div className="relative">
            <div
              ref={containerRef}
              onMouseDown={(e) => {
                if (e.button === 1 || e.button === 2 || isSpacePressed || tool === 'pan') {
                  e.preventDefault();
                  if (e.button === 2) {
                    rightClickDragStartRef.current = { x: e.clientX, y: e.clientY, hasDragged: false };
                  }
                  handlePanStart(e.clientX, e.clientY);
                }
              }}
              onMouseMove={(e) => {
                if (isPanning) {
                  if (rightClickDragStartRef.current) {
                    const dist = Math.hypot(e.clientX - rightClickDragStartRef.current.x, e.clientY - rightClickDragStartRef.current.y);
                    if (dist > 3) {
                      rightClickDragStartRef.current.hasDragged = true;
                    }
                  }
                  handlePanMove(e.clientX, e.clientY);
                }
              }}
              onMouseUp={handlePanEnd}
              className={`overflow-auto rounded-lg border border-slate-800 bg-[#080B10] p-3 ${
                isSpacePressed || tool === 'pan'
                  ? isPanning
                    ? 'cursor-grabbing'
                    : 'cursor-grab'
                  : ''
              }`}
              style={{
                maxHeight: 'calc(100vh - 260px)',
                minHeight: '380px',
              }}
            >
              <div
                onDoubleClick={() => {
                  if (tool === 'measure') {
                    stopMeasuring();
                  }
                }}
                className="relative select-none"
                style={{
                  width: battlemap.cols * cellPx,
                  height: battlemap.rows * cellPx,
                  display: 'grid',
                  gridTemplateColumns: `repeat(${battlemap.cols}, ${cellPx}px)`,
                  gridTemplateRows: `repeat(${battlemap.rows}, ${cellPx}px)`,
                }}
              >
                {battlemap.tiles.map((tile, idx) => {
                  const x = idx % battlemap.cols;
                  const y = Math.floor(idx / battlemap.cols);
                  const cellKey = `${x},${y}`;
                  const meta = BATTLE_TILE_META[tile];
                  const customColor = battlemap.tileColors?.[cellKey];
                  const bgColor = tile === 'empty' ? meta.bg : customColor || meta.bg;
                  const cellObject = battlemap.objects?.[cellKey];
                  const isVisibleToPlayers = visibleCells[idx];
                  const cellLight = torchColorLight[idx];
                  const light = torchLight[idx] ?? 0;
                  const showCellObject = !previewPlayerView || isVisibleToPlayers;
                  const showAmbientLight =
                    light > 0 && (!previewPlayerView || isVisibleToPlayers);
                  const showUnlitDim =
                    previewPlayerView && isVisibleToPlayers && light <= 0.04;
                  const showPlayerFog = previewPlayerView
                    ? !isVisibleToPlayers
                    : battlemap.fog[idx];
                  const isMeasurePath = measureLineCells?.has(cellKey) ?? false;

                  let inMoveRange = false;
                  let inVisionRange = false;
                  if (focusedTokenEntry && tile !== 'wall') {
                    const dist = getChebyshevFromToken(focusedTokenEntry.tok, x, y);
                    if (dist > 0) {
                      if (dist <= focusedTokenEntry.stats.moveSquares) {
                        inMoveRange = true;
                      } else if (dist <= focusedTokenEntry.stats.visionSquares) {
                        inVisionRange = true;
                      }
                    }
                  }

                  return (
                    <div
                      key={idx}
                      onMouseDown={(e) => {
                        if (e.button === 1 || isSpacePressed || tool === 'pan') {
                          e.preventDefault();
                          handlePanStart(e.clientX, e.clientY);
                          return;
                        }
                        if (e.button === 2) {
                          e.preventDefault();
                          rightClickDragStartRef.current = { x: e.clientX, y: e.clientY, hasDragged: false };
                          handlePanStart(e.clientX, e.clientY);
                          return;
                        }
                        handleCellMouseDown(e, x, y);
                      }}
                      onMouseEnter={() => {
                        if (isPanning) return;
                        handleCellMouseEnter(x, y);
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (rightClickDragStartRef.current?.hasDragged) {
                          return;
                        }
                        setMonsterQuery('');
                        setContextMenu({
                          kind: 'cell',
                          x,
                          y,
                          clientX: e.clientX,
                          clientY: e.clientY,
                        });
                      }}
                      style={{
                        backgroundColor: bgColor,
                        borderColor: tileBorderColor(tile, showGrid),
                      }}
                      title={
                        cellObject === 'stairs_up'
                          ? 'Treppe nach oben — Klicken zum Wechseln auf höhere Ebene'
                          : cellObject === 'stairs_down'
                          ? 'Treppe nach unten — Klicken zum Wechseln auf tiefere Ebene'
                          : undefined
                      }
                      className={`relative border-[0.5px] transition-colors ${
                        isSpacePressed || tool === 'pan'
                          ? 'cursor-grab'
                          : tool === 'none' &&
                            (cellObject === 'stairs_up' ||
                              cellObject === 'stairs_down' ||
                              tile === 'door')
                          ? 'cursor-pointer'
                          : tool === 'none'
                          ? 'cursor-default'
                          : 'cursor-crosshair'
                      }`}
                    >
                      {tile !== 'empty' && <FloorTextureLayer tile={tile} x={x} y={y} />}
                      {showAmbientLight && cellLight && (
                        <div
                          className="pointer-events-none absolute inset-0 z-[3]"
                          style={{
                            backgroundColor: `rgba(${cellLight.r}, ${cellLight.g}, ${cellLight.b}, ${(light * 0.27).toFixed(3)})`,
                            boxShadow: `inset 0 0 16px rgba(${cellLight.r}, ${cellLight.g}, ${cellLight.b}, ${(light * 0.24).toFixed(3)})`,
                          }}
                        />
                      )}
                      {showUnlitDim && (
                        <div className="pointer-events-none absolute inset-0 z-[3] bg-[#04060B]/28" />
                      )}
                      {tile === 'pillar' && !cellObject && showCellObject && (
                        <BattleObjectLayer objectType="pillar" />
                      )}
                    {tile === 'door' && (
                      <div
                        title={
                          battlemap.openDoors?.includes(idx)
                            ? 'Offene Tür (Klicken zum Schließen)'
                            : 'Geschlossene Tür (Klicken zum Öffnen)'
                        }
                        className="pointer-events-none absolute inset-0 flex items-center justify-center"
                      >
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
                      <div
                        title="Fenster (Licht & Blickfeld frei, blockiert Bewegung)"
                        className="pointer-events-none absolute inset-0 flex items-center justify-center p-1"
                      >
                        <div
                          className="relative flex h-2 w-full items-center justify-center rounded-sm border"
                          style={
                            showAmbientLight && cellLight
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
                    {showCellObject && (
                      <BattleObjectLayer
                        objectType={cellObject}
                        torchColor={battlemap.torchColors?.[cellKey]}
                        x={x}
                        y={y}
                        allObjects={battlemap.objects}
                      />
                    )}
                    {inMoveRange && (
                      <div className="pointer-events-none absolute inset-0 z-[8] bg-emerald-400/14 ring-1 ring-inset ring-emerald-400/40" />
                    )}
                    {inVisionRange && (
                      <div className="pointer-events-none absolute inset-0 z-[8] bg-sky-400/7 ring-1 ring-inset ring-sky-400/20" />
                    )}
                    {isMeasurePath && (
                      <div className="pointer-events-none absolute inset-0 z-[9] bg-[#D4A14B]/25 ring-1 ring-inset ring-[#D4A14B]/70" />
                    )}
                    {showPlayerFog && (
                      <div
                        className={`pointer-events-none absolute inset-0 ${
                          previewPlayerView ? 'z-20 bg-[#05070A]' : 'z-[12] bg-[#05070A]/65'
                        }`}
                      />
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
                visibleCells={previewPlayerView ? visibleCells : undefined}
                interactiveDoors={!isSpacePressed && tool === 'none'}
                onToggleEdgeDoor={toggleEdgeDoor}
              />

              {/* Always-Draggable Tokens (DM view includes HP bar & Initiative badge; 2nd monitor does NOT) */}
              {battlemap.tokens.map((tok) => {
                const isVisToPlayers = isTokenVisibleToPlayers(battlemap, tok);
                if (previewPlayerView && tok.kind !== 'player' && !isVisToPlayers) {
                  return null;
                }
                const isSelected = tok.id === selectedTokenId;
                const isTurn = tok.id === activeTurnTokenId;
                const pxSize = tok.size * cellPx;
                const stats = resolveTokenStats(tok, party, monsters);
                const hpPct =
                  tok.maxHp > 0
                    ? Math.max(0, Math.min(100, (tok.currentHp / tok.maxHp) * 100))
                    : 0;

                const deathSuccesses = tok.deathSaves?.successes ?? 0;
                const deathFailures = tok.deathSaves?.failures ?? 0;
                const isDead = tok.currentHp === 0 && deathFailures >= 3;
                const isStabilized = tok.currentHp === 0 && !isDead && deathSuccesses >= 3;
                const damageStage = computeDamageStage(tok.currentHp, tok.maxHp);
                const hideMonsterStats = previewPlayerView && tok.kind !== 'player';

                return (
                  <div
                    key={tok.id}
                    onMouseDown={(e) => {
                      if (e.button === 1 || isSpacePressed || tool === 'pan') {
                        return;
                      }
                      if (e.button !== 0) return;
                      e.stopPropagation();
                      tokenPressInfoRef.current = {
                        id: tok.id,
                        wasSelected: tok.id === selectedTokenId,
                        moved: false,
                      };
                      setSelectedTokenId(tok.id);
                      setDraggingTokenId(tok.id);
                      setContextMenu(null);
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setSelectedTokenId(tok.id);
                      setContextMenu({
                        kind: 'token',
                        tokenId: tok.id,
                        clientX: e.clientX,
                        clientY: e.clientY,
                      });
                    }}
                    style={{
                      left: tok.x * cellPx + 2,
                      top: tok.y * cellPx + 2,
                      width: pxSize - 4,
                      height: pxSize - 4,
                      backgroundColor: tok.color,
                    }}
                    title={
                      previewPlayerView
                        ? `${tok.name}${
                            damageStage === 4
                              ? ' · Kampfunfähig'
                              : damageStage === 3
                              ? ' · Dem Tode nahe'
                              : damageStage === 2
                              ? ' · Schwer verletzt'
                              : ''
                          }`
                        : `${tok.name} · TP ${tok.currentHp}/${tok.maxHp} · RK ${tok.ac} · Ini ${stats.initiative} · Bew. ${stats.speed} · Sicht ${stats.vision}${
                            tok.currentHp === 0
                              ? ` · Rettungswürfe: ${deathSuccesses}/3 Erfolge, ${deathFailures}/3 Fehlschläge`
                              : ''
                          }`
                    }
                    className={`absolute flex items-center justify-center rounded-full border-2 shadow-md transition-transform ${
                      tool === 'none'
                        ? 'cursor-grab active:cursor-grabbing'
                        : 'pointer-events-none'
                    } ${
                      isSelected || isTurn
                        ? 'z-20 scale-105 border-[#F5D08A] ring-2 ring-[#D4A14B]/50'
                        : isStabilized && !hideMonsterStats
                        ? 'z-10 border-emerald-400 ring-2 ring-emerald-500/40 hover:z-20'
                        : tok.currentHp === 0 && !isDead
                        ? 'z-10 border-red-500/90 ring-2 ring-red-500/35 hover:z-20'
                        : damageStage === 3
                        ? 'z-10 border-red-500 ring-2 ring-red-500/55 hover:z-20'
                        : damageStage === 2
                        ? 'z-10 border-amber-400/90 hover:z-20'
                        : 'z-10 border-white/80 hover:z-20'
                    } ${
                      isDead || (tok.kind !== 'player' && tok.currentHp === 0)
                        ? 'opacity-50 grayscale'
                        : tok.currentHp === 0
                        ? 'opacity-85'
                        : ''
                    }`}
                  >
                    {tok.imageUrl ? (
                      <img
                        src={tok.imageUrl}
                        alt={tok.name}
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="pointer-events-none h-full w-full rounded-full object-cover"
                      />
                    ) : (
                      <span className="pointer-events-none text-xs font-bold tracking-tight text-white drop-shadow">
                        {tok.shortLabel}
                      </span>
                    )}

                    {/* Visual Damage Cracks (always visible, scaled by remaining HP %) */}
                    <TokenDamageCracks
                      stage={damageStage}
                      isPlayer={tok.kind === 'player'}
                      hideSkull={tok.kind === 'player' && !isDead}
                    />

                    {/* DM-Only AC (RK) & Initiative Badges (hidden in Player View) */}
                    {!previewPlayerView && (cellPx >= 30 || tok.size >= 2) && (
                      <div className="pointer-events-none absolute -top-2 left-1/2 z-20 flex -translate-x-1/2 items-center gap-0.5 whitespace-nowrap">
                        <span
                          title={`Rüstungsklasse ${tok.ac}`}
                          className="inline-flex h-3.5 items-center gap-0.5 rounded bg-[#0D1015]/95 px-1 font-mono-num text-[9px] font-semibold leading-none text-sky-300 shadow-sm ring-1 ring-slate-700"
                        >
                          <Shield className="h-2 w-2 shrink-0 text-sky-400" />
                          {tok.ac}
                        </span>
                        <span
                          title={`Initiative ${stats.initiative}`}
                          className="inline-flex h-3.5 items-center gap-0.5 rounded bg-[#0D1015]/95 px-1 font-mono-num text-[9px] font-semibold leading-none text-[#F5D08A] shadow-sm ring-1 ring-slate-700"
                        >
                          <Zap className="h-2 w-2 shrink-0 text-[#D4A14B]" />
                          {stats.initiative}
                        </span>
                      </div>
                    )}

                    {/* DM-Only Player Visibility Indicator (Wall / Fog LOS) for Monsters & NPCs */}
                    {tok.kind !== 'player' && !previewPlayerView && (
                      <span
                        title={
                          isVisToPlayers
                            ? 'Für Spieler sichtbar (im Sichtfeld & außerhalb Nebel)'
                            : 'Vor Spielern verborgen (hinter Wand oder im Nebel)'
                        }
                        className={`pointer-events-none absolute -left-1 bottom-1 z-20 flex h-3.5 w-3.5 items-center justify-center rounded-full border shadow ${
                          isVisToPlayers
                            ? 'border-emerald-500/80 bg-slate-900 text-emerald-400'
                            : 'border-amber-500/80 bg-slate-900 text-amber-400 ring-1 ring-amber-500/30'
                        }`}
                      >
                        {isVisToPlayers ? (
                          <Eye className="h-2 w-2" />
                        ) : (
                          <EyeOff className="h-2 w-2" />
                        )}
                      </span>
                    )}

                    {/* DM-Only Bottom Bar (hidden on Monster/NPC tokens in Player View) */}
                    {!hideMonsterStats &&
                      (tok.currentHp === 0 ? (
                        <div className="pointer-events-none absolute -bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-full border border-slate-700 bg-[#0D1015]/95 px-1 py-0.5 shadow">
                          {[0, 1, 2].map((i) => (
                            <span
                              key={`s${i}`}
                              className={`h-1.5 w-1.5 rounded-full ${
                                i < deathSuccesses ? 'bg-emerald-400' : 'bg-slate-700'
                              }`}
                            />
                          ))}
                          <span className="mx-0.5 h-2 w-px bg-slate-700" />
                          {[0, 1, 2].map((i) => (
                            <span
                              key={`f${i}`}
                              className={`h-1.5 w-1.5 rounded-full ${
                                i < deathFailures ? 'bg-red-500' : 'bg-slate-700'
                              }`}
                            />
                          ))}
                        </div>
                      ) : (
                        <div className="pointer-events-none absolute -bottom-1.5 left-0.5 right-0.5 flex flex-col items-center">
                          <div className="h-1.5 w-full overflow-hidden rounded-full border border-[#0D1015] bg-[#0D1015]">
                            <div
                              className={`h-full transition-all ${
                                hpPct > 50
                                  ? 'bg-emerald-500'
                                  : hpPct > 25
                                  ? 'bg-amber-500'
                                  : 'bg-red-500'
                              }`}
                              style={{ width: `${hpPct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                  </div>
                );
              })}

              {/* Diagonal Spell & Ranged Attack Measurement Line Overlay */}
              {tool === 'measure' && measureStart && measureEnd && (
                <>
                  <svg
                    width={battlemap.cols * cellPx}
                    height={battlemap.rows * cellPx}
                    className="pointer-events-none absolute inset-0 z-20"
                  >
                    <line
                      x1={(measureStart.x + 0.5) * cellPx}
                      y1={(measureStart.y + 0.5) * cellPx}
                      x2={(measureEnd.x + 0.5) * cellPx}
                      y2={(measureEnd.y + 0.5) * cellPx}
                      stroke="#0D1015"
                      strokeWidth={5}
                      strokeLinecap="round"
                    />
                    <line
                      x1={(measureStart.x + 0.5) * cellPx}
                      y1={(measureStart.y + 0.5) * cellPx}
                      x2={(measureEnd.x + 0.5) * cellPx}
                      y2={(measureEnd.y + 0.5) * cellPx}
                      stroke="#D4A14B"
                      strokeWidth={2.5}
                      strokeDasharray="6 4"
                      strokeLinecap="round"
                    />
                    <circle
                      cx={(measureStart.x + 0.5) * cellPx}
                      cy={(measureStart.y + 0.5) * cellPx}
                      r={4.5}
                      fill="#D4A14B"
                      stroke="#0D1015"
                      strokeWidth={1.5}
                    />
                    <circle
                      cx={(measureEnd.x + 0.5) * cellPx}
                      cy={(measureEnd.y + 0.5) * cellPx}
                      r={5}
                      fill="#F5D08A"
                      stroke="#0D1015"
                      strokeWidth={1.5}
                    />
                  </svg>

                  <div
                    style={{
                      left: Math.min(
                        battlemap.cols * cellPx - 140,
                        Math.max(8, (measureEnd.x + 0.5) * cellPx + 10)
                      ),
                      top: Math.max(8, (measureEnd.y + 0.5) * cellPx - 32),
                    }}
                    className="pointer-events-none absolute z-30 rounded-md border border-[#D4A14B]/70 bg-[#0D1015]/95 px-2 py-1 font-mono-num text-[11px] font-semibold text-[#F5D08A] shadow-lg whitespace-nowrap"
                  >
                    {(distanceSquares * 1.5).toFixed(1)} m · {distanceSquares} F.
                    {measureDx > 0 && measureDy > 0 && (
                      <span className="ml-1.5 text-[10px] font-normal text-slate-300">
                        (Diag. {(dmgDiagonalSquares * 1.5).toFixed(1)} m)
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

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
            <button
              type="button"
              title="Auf Kartenmitte zentrieren"
              onClick={scrollToCenter}
              className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0D1015] px-2 text-[11px] font-medium text-slate-200 transition-colors hover:border-[#D4A14B] hover:text-white"
            >
              <Crosshair className="h-3.5 w-3.5 text-[#D4A14B]" />
              <span>Zentrieren</span>
            </button>
          </div>
        </div>
      </div>

        {/* Right: DM-Only Initiative Order & Placed Token Stats */}
        <aside className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-[#11151C] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Initiative &amp; Token-Status
              </h2>
              <p className="text-[11px] text-slate-400">
                Runde <span className="font-mono-num text-[#D4A14B]">{combatRound}</span> · Nur SL-Ansicht
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={rerollAllInitiatives}
                disabled={sortedTokens.length === 0}
                title="Initiative für alle platzierten Tokens neu würfeln"
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 text-xs font-medium text-slate-200 hover:border-[#D4A14B] disabled:opacity-40 whitespace-nowrap"
              >
                <Dices className="h-3.5 w-3.5 text-[#D4A14B]" />
                Würfeln
              </button>
              <button
                type="button"
                onClick={advanceTurn}
                disabled={sortedTokens.length === 0}
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#D4A14B] px-2.5 text-xs font-semibold text-[#0D1015] hover:bg-[#E0B15E] disabled:opacity-40 whitespace-nowrap"
              >
                Nächster
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {sortedTokens.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-slate-800 bg-[#0D1015]/60 px-4 py-10 text-center">
              <p className="text-xs font-medium text-slate-300">
                Noch keine Tokens platziert
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Rechtsklicke auf ein Feld der Battlemap, um Spieler oder Monster mit automatischer Initiative zu setzen.
              </p>
            </div>
          ) : (
            <div className="flex max-h-[620px] flex-col gap-2 overflow-y-auto pr-0.5">
              {sortedTokens.map(({ tok, stats }, index) => {
                const isTurn = tok.id === activeTurnTokenId;
                const isSelected = tok.id === selectedTokenId;
                const hpPct =
                  tok.maxHp > 0
                    ? Math.max(0, Math.min(100, (tok.currentHp / tok.maxHp) * 100))
                    : 0;
                const deathSuccesses = tok.deathSaves?.successes ?? 0;
                const deathFailures = tok.deathSaves?.failures ?? 0;

                return (
                  <div
                    key={tok.id}
                    onClick={() =>
                      setSelectedTokenId((prev) => (prev === tok.id ? null : tok.id))
                    }
                    className={`cursor-pointer rounded-lg border px-3 py-2.5 transition-colors ${
                      isTurn
                        ? 'border-[#D4A14B] bg-[#1A2029]'
                        : isSelected
                        ? 'border-sky-400/70 bg-[#18202B]'
                        : 'border-slate-800 bg-[#161B22] hover:border-slate-700'
                    } ${tok.currentHp === 0 && !isSelected ? 'opacity-75' : ''}`}
                  >
                    {/* Reduced Default Row: Initiative + Name + Life (HP) */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <InitiativeField
                          ariaLabel={`Initiative für ${tok.name}`}
                          value={stats.initiative}
                          onCommit={(next) =>
                            updateToken(tok.id, { initiative: next })
                          }
                          className={`h-7 w-9 shrink-0 rounded-md border text-center font-mono-num text-xs font-semibold focus:border-[#D4A14B] focus:outline-none ${
                            isTurn
                              ? 'border-[#D4A14B] bg-[#D4A14B]/15 text-[#F5D08A]'
                              : 'border-slate-700 bg-[#0D1015] text-slate-100'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/60"
                              style={{ backgroundColor: tok.color }}
                            />
                            <span className="truncate text-xs font-semibold text-white">
                              {index + 1}. {tok.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 text-[10px] leading-tight">
                            <span
                              className={
                                tok.kind === 'player'
                                  ? 'text-emerald-400/90'
                                  : tok.kind === 'monster'
                                  ? 'text-red-400/90'
                                  : 'text-slate-400'
                              }
                            >
                              {tok.kind === 'player'
                                ? 'Spieler'
                                : tok.kind === 'monster'
                                ? 'Monster'
                                : 'NSC'}
                            </span>
                            {tok.kind !== 'player' && (
                              <span
                                className={`rounded px-1 text-[9px] font-medium ${
                                  isTokenVisibleToPlayers(battlemap, tok)
                                    ? 'border border-emerald-800/60 bg-emerald-950/70 text-emerald-400'
                                    : 'border border-amber-800/60 bg-amber-950/70 text-amber-400'
                                }`}
                                title={
                                  isTokenVisibleToPlayers(battlemap, tok)
                                    ? 'Im Sichtfeld der Spieler'
                                    : 'Vor Spielern verborgen (hinter Wand oder im Nebel)'
                                }
                              >
                                {isTokenVisibleToPlayers(battlemap, tok) ? 'Sichtbar' : 'Verborgen'}
                              </span>
                            )}
                            {isTurn && (
                              <span className="font-semibold text-[#D4A14B]">
                                · Am Zug
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {tok.currentHp === 0 && !isSelected && (
                          <div
                            className="flex items-center gap-0.5"
                            title={`Rettungswürfe: ${deathSuccesses}/3 Erfolge, ${deathFailures}/3 Fehlschläge`}
                          >
                            {[0, 1, 2].map((i) => (
                              <span
                                key={`cs${i}`}
                                className={`h-1.5 w-1.5 rounded-full ${
                                  i < deathSuccesses ? 'bg-emerald-400' : 'bg-slate-700'
                                }`}
                              />
                            ))}
                            <span className="mx-0.5 h-2 w-px bg-slate-700" />
                            {[0, 1, 2].map((i) => (
                              <span
                                key={`cf${i}`}
                                className={`h-1.5 w-1.5 rounded-full ${
                                  i < deathFailures ? 'bg-red-500' : 'bg-slate-700'
                                }`}
                              />
                            ))}
                          </div>
                        )}
                        <span
                          className={`font-mono-num text-xs font-semibold ${
                            tok.currentHp === 0
                              ? 'text-red-400'
                              : hpPct <= 25
                              ? 'text-amber-300'
                              : 'text-slate-100'
                          }`}
                        >
                          {tok.currentHp}/{tok.maxHp} TP
                        </span>
                        {isSelected ? (
                          <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
                        )}
                      </div>
                    </div>

                    {/* Slim Life Bar */}
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#0D1015]">
                      <div
                        className={`h-full transition-all ${
                          hpPct > 50
                            ? 'bg-emerald-500'
                            : hpPct > 25
                            ? 'bg-amber-500'
                            : 'bg-red-500'
                        }`}
                        style={{ width: `${hpPct}%` }}
                      />
                    </div>

                    {/* Expanded Details Only When Selected */}
                    {isSelected && (
                      <div className="mt-2.5 border-t border-slate-800/80 pt-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <HpDeltaControls
                            size="sm"
                            onDamage={(amount) => adjustTokenHp(tok, -amount)}
                            onHeal={(amount) => adjustTokenHp(tok, amount)}
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              rerollSingleInitiative(tok);
                            }}
                            title={`Initiative nach D&D-Regel würfeln (W20${stats.initBonus >= 0 ? `+${stats.initBonus}` : stats.initBonus})`}
                            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-slate-700 bg-[#0D1015] px-2 font-mono-num text-[11px] text-slate-300 hover:border-[#D4A14B] hover:text-[#D4A14B]"
                          >
                            <Dices className="h-3.5 w-3.5 text-[#D4A14B]" />
                            <span>
                              W20{stats.initBonus >= 0 ? `+${stats.initBonus}` : stats.initBonus}
                            </span>
                          </button>
                        </div>

                        <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-[11px]">
                          <div className="rounded bg-[#0D1015] px-2 py-1">
                            <div className="flex items-center gap-1 text-[10px] text-slate-400">
                              <Shield className="h-2.5 w-2.5 text-sky-400" />
                              RK
                            </div>
                            <div className="font-mono-num font-semibold text-sky-200">
                              {tok.ac}
                            </div>
                          </div>

                          <div className="rounded bg-[#0D1015] px-2 py-1">
                            <div className="flex items-center gap-1 text-[10px] text-slate-400">
                              <Footprints className="h-2.5 w-2.5 text-emerald-400" />
                              Bewegung
                            </div>
                            <div
                              className="truncate font-mono-num font-semibold text-emerald-300"
                              title={`${stats.speed} (${stats.moveSquares} Felder)`}
                            >
                              {stats.speed} ({stats.moveSquares}F)
                            </div>
                          </div>

                          <div className="rounded bg-[#0D1015] px-2 py-1">
                            <div className="flex items-center gap-1 text-[10px] text-slate-400">
                              <Eye className="h-2.5 w-2.5 text-sky-400" />
                              Sichtweite
                            </div>
                            <div
                              className="truncate font-semibold text-sky-300"
                              title={`${stats.vision} (${stats.visionSquares} Felder)`}
                            >
                              {stats.vision}
                            </div>
                          </div>
                        </div>

                        {stats.savingThrows && (
                          <div className="mt-2 text-[10px] text-slate-400">
                            <span className="font-semibold text-slate-300">Rettungswürfe:</span>{' '}
                            <span className="font-mono-num text-slate-300">{stats.savingThrows}</span>
                          </div>
                        )}

                        {tok.currentHp === 0 && (
                          <div className="mt-2">
                            <DeathSavesControls
                              compact
                              successes={deathSuccesses}
                              failures={deathFailures}
                              onChange={(next) => updateToken(tok.id, { deathSaves: next })}
                              onCritHeal={() =>
                                updateToken(tok.id, {
                                  currentHp: 1,
                                  deathSaves: { successes: 0, failures: 0 },
                                })
                              }
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </div>

      {/* Right-Click Context Menu */}
      {contextMenu && (
        <div
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            left: Math.min(contextMenu.clientX, window.innerWidth - 310),
            top: Math.min(contextMenu.clientY, window.innerHeight - 430),
          }}
          className="fixed z-50 w-76 rounded-xl border border-slate-700 bg-[#161B22] p-3 shadow-2xl"
        >
          {contextMenu.kind === 'cell' ? (
            <div className="flex flex-col gap-3">
              <div className="border-b border-slate-800 pb-2 text-xs font-semibold text-[#D4A14B]">
                Feld ({contextMenu.x + 1}, {contextMenu.y + 1}) — Aktionen &amp; Tokens
              </div>

              {(() => {
                const cIdx = contextMenu.y * battlemap.cols + contextMenu.x;
                const isDoor = battlemap.tiles[cIdx] === 'door';
                if (!isDoor) return null;
                const isOpen = battlemap.openDoors?.includes(cIdx);
                return (
                  <button
                    type="button"
                    onClick={() => {
                      toggleDoor(cIdx);
                      setContextMenu(null);
                    }}
                    className="flex w-full items-center justify-between rounded-lg border border-[#D4A14B]/40 bg-[#D4A14B]/15 px-3 py-2 text-xs font-semibold text-[#F5D08A] transition-colors hover:bg-[#D4A14B]/25"
                  >
                    <span className="flex items-center gap-2">
                      {isOpen ? (
                        <DoorClosed className="h-4 w-4 text-amber-400" />
                      ) : (
                        <DoorOpen className="h-4 w-4 text-emerald-400" />
                      )}
                      <span>{isOpen ? 'Tür schließen' : 'Tür öffnen'}</span>
                    </span>
                    <span className="text-[10px] text-slate-300">
                      {isOpen ? '(Blockiert Sicht)' : '(Gibt Sicht frei)'}
                    </span>
                  </button>
                );
              })()}

              {(() => {
                const cKey = `${contextMenu.x},${contextMenu.y}`;
                if (battlemap.objects?.[cKey] !== 'torch') return null;
                const activeColor = battlemap.torchColors?.[cKey] ?? 'amber';
                return (
                  <div className="rounded-lg border border-slate-800 bg-[#0D1015] p-2">
                    <div className="mb-1.5 text-[11px] font-semibold text-slate-300">
                      Fackel-Lichtfarbe ändern
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {TORCH_LIGHT_PRESETS.map((preset) => (
                        <button
                          key={preset.key}
                          type="button"
                          onClick={() => {
                            const nextColors = { ...(battlemap.torchColors ?? {}) };
                            if (preset.key === 'amber') {
                              delete nextColors[cKey];
                            } else {
                              nextColors[cKey] = preset.key;
                            }
                            onUpdateBattlemap({ ...battlemap, torchColors: nextColors });
                          }}
                          className={`inline-flex h-6 items-center gap-1 rounded px-1.5 text-[11px] transition-colors ${
                            activeColor === preset.key
                              ? 'bg-slate-800 font-semibold text-white ring-1 ring-[#D4A14B]'
                              : 'text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: preset.hex }}
                          />
                          <span>{preset.shortLabel}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {(() => {
                const cKey = `${contextMenu.x},${contextMenu.y}`;
                const obj = battlemap.objects?.[cKey];
                if (obj !== 'stairs_up' && obj !== 'stairs_down') return null;
                const targetFloor = findAdjacentFloorForStair(battlemap, obj);
                return (
                  <button
                    type="button"
                    onClick={() => {
                      if (targetFloor) {
                        onUpdateBattlemap(switchBattlemapFloor(battlemap, targetFloor.id));
                      } else {
                        onUpdateBattlemap(
                          createAdjacentFloor(
                            battlemap,
                            obj === 'stairs_up' ? 'up' : 'down',
                            true
                          )
                        );
                      }
                      setContextMenu(null);
                    }}
                    className="flex w-full items-center justify-between rounded-lg border border-[#D4A14B]/40 bg-[#D4A14B]/15 px-3 py-2 text-xs font-semibold text-[#F5D08A] transition-colors hover:bg-[#D4A14B]/25"
                  >
                    <span className="flex items-center gap-2">
                      {obj === 'stairs_up' ? (
                        <ArrowUp className="h-4 w-4" />
                      ) : (
                        <ArrowDown className="h-4 w-4" />
                      )}
                      <span>
                        {targetFloor
                          ? `Zu ${targetFloor.name} wechseln`
                          : obj === 'stairs_up'
                          ? 'Ebene darüber anlegen (Räume kopieren)'
                          : 'Ebene darunter anlegen (Räume kopieren)'}
                      </span>
                    </span>
                  </button>
                );
              })()}

              {(() => {
                const cKey = `${contextMenu.x},${contextMenu.y}`;
                const existingObj = battlemap.objects?.[cKey];
                return (
                  <div className="rounded-lg border border-slate-800 bg-[#0D1015] p-2">
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-300">
                      <span>Blut &amp; Spuren</span>
                      {existingObj && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextObjs = { ...(battlemap.objects ?? {}) };
                            delete nextObjs[cKey];
                            onUpdateBattlemap({ ...battlemap, objects: nextObjs });
                            setContextMenu(null);
                          }}
                          className="text-[10px] text-red-400 hover:text-red-300"
                        >
                          Objekt entfernen
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}

              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
                  <Users className="h-3 w-3" />
                  Spieler
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {party.map((pc) => {
                    const alreadyPlaced = battlemap.tokens.some(
                      (t) => t.kind === 'player' && t.sourceId === pc.id
                    );
                    return (
                      <button
                        key={pc.id}
                        type="button"
                        disabled={alreadyPlaced}
                        title={
                          alreadyPlaced
                            ? `${pc.name} ist bereits auf der Battlemap platziert`
                            : `${pc.name} platzieren`
                        }
                        onClick={() => placePlayerAt(pc, contextMenu.x, contextMenu.y)}
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors ${
                          alreadyPlaced
                            ? 'cursor-not-allowed border-slate-800 bg-[#0D1015]/50 text-slate-500'
                            : 'border-slate-700 bg-[#0D1015] text-slate-200 hover:border-[#D4A14B]'
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${alreadyPlaced ? 'opacity-40' : ''}`}
                          style={{ backgroundColor: pc.tokenColor }}
                        />
                        <span>{pc.name.split(' ')[0]}</span>
                        {alreadyPlaced && <span className="text-[10px] text-emerald-400">✓</span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
                  <Skull className="h-3 w-3" />
                  Monster
                </div>
                <div className="relative mb-1.5">
                  <Search className="pointer-events-none absolute left-2 top-2 h-3.5 w-3.5 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Monster suchen..."
                    value={monsterQuery}
                    onChange={(e) => setMonsterQuery(e.target.value)}
                    autoFocus
                    className="h-8 w-full rounded-md border border-slate-700 bg-[#0D1015] pl-7 pr-2 text-xs text-white focus:border-[#D4A14B] focus:outline-none"
                  />
                </div>
                <div className="flex max-h-36 flex-col gap-1 overflow-y-auto pr-1">
                  {filteredMonsters.map((mon) => (
                    <button
                      key={mon.id}
                      type="button"
                      onClick={() => placeMonsterAt(mon, contextMenu.x, contextMenu.y)}
                      className="flex items-center justify-between rounded-md bg-[#0D1015] px-2.5 py-1.5 text-left text-xs text-slate-200 hover:bg-slate-800 hover:text-white"
                    >
                      <span className="truncate">{mon.name}</span>
                      <span className="ml-2 shrink-0 font-mono-num text-[11px] text-[#D4A14B]">
                        HG {mon.cr}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-800 pt-2">
                <div className="mb-1 text-[11px] font-semibold text-slate-400">
                  Eigener Token / NSC
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={customTokenName}
                    onChange={(e) => setCustomTokenName(e.target.value)}
                    className="h-8 min-w-0 flex-1 rounded-md border border-slate-700 bg-[#0D1015] px-2 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => placeCustomAt(contextMenu.x, contextMenu.y)}
                    className="h-8 rounded-md bg-[#D4A14B] px-2.5 text-xs font-semibold text-[#0D1015] hover:bg-[#E0B15E]"
                  >
                    Setzen
                  </button>
                </div>
              </div>
            </div>
          ) : contextToken && contextTokenStats ? (
            <div className="flex flex-col gap-2.5">
              <div className="border-b border-slate-800 pb-2 text-xs font-semibold text-[#D4A14B]">
                Token bearbeiten
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Name</label>
                <input
                  type="text"
                  value={contextToken.name}
                  onChange={(e) =>
                    updateToken(contextToken.id, {
                      name: e.target.value,
                      shortLabel: e.target.value.slice(0, 2).toUpperCase() || '?',
                    })
                  }
                  className="h-8 w-full rounded-md border border-slate-700 bg-[#0D1015] px-2.5 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <div>
                  <label className="mb-1 block text-[10px] text-slate-400">TP</label>
                  <input
                    type="number"
                    min={0}
                    value={contextToken.currentHp}
                    onChange={(e) =>
                      updateToken(contextToken.id, {
                        currentHp: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="h-8 w-full rounded-md border border-slate-700 bg-[#0D1015] text-center font-mono-num text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] text-slate-400">Max TP</label>
                  <input
                    type="number"
                    min={1}
                    value={contextToken.maxHp}
                    onChange={(e) =>
                      updateToken(contextToken.id, {
                        maxHp: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="h-8 w-full rounded-md border border-slate-700 bg-[#0D1015] text-center font-mono-num text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] text-slate-400">RK</label>
                  <input
                    type="number"
                    min={1}
                    value={contextToken.ac}
                    onChange={(e) =>
                      updateToken(contextToken.id, {
                        ac: Math.max(1, Number(e.target.value) || 10),
                      })
                    }
                    className="h-8 w-full rounded-md border border-slate-700 bg-[#0D1015] text-center font-mono-num text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <label className="mb-1 block text-[10px] text-slate-400">Bewegung</label>
                  <input
                    type="text"
                    value={contextToken.speed ?? contextTokenStats.speed}
                    onChange={(e) =>
                      updateToken(contextToken.id, { speed: e.target.value })
                    }
                    className="h-8 w-full rounded-md border border-slate-700 bg-[#0D1015] px-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] text-slate-400">Initiative</label>
                  <div className="flex gap-1">
                    <InitiativeField
                      ariaLabel={`Initiative für ${contextToken.name}`}
                      value={contextTokenStats.initiative}
                      onCommit={(next) =>
                        updateToken(contextToken.id, { initiative: next })
                      }
                      className="h-8 min-w-0 flex-1 rounded-md border border-slate-700 bg-[#0D1015] text-center font-mono-num text-xs text-white focus:border-[#D4A14B] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => rerollSingleInitiative(contextToken)}
                      title={`W20${contextTokenStats.initBonus >= 0 ? `+${contextTokenStats.initBonus}` : contextTokenStats.initBonus} würfeln`}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-700 bg-[#0D1015] text-[#D4A14B] hover:border-[#D4A14B]"
                    >
                      <Dices className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[10px] text-slate-400">Sichtweite</label>
                <input
                  type="text"
                  value={contextToken.vision ?? contextTokenStats.vision}
                  onChange={(e) =>
                    updateToken(contextToken.id, { vision: e.target.value })
                  }
                  className="h-8 w-full rounded-md border border-slate-700 bg-[#0D1015] px-2 text-xs text-white"
                />
              </div>

              <div>
                <span className="mb-1 block text-[10px] text-slate-400">Größe</span>
                <div className="grid grid-cols-4 gap-1">
                  {([1, 2, 3, 4] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => updateToken(contextToken.id, { size: sz })}
                      className={`h-7 rounded text-xs font-mono-num ${
                        contextToken.size === sz
                          ? 'bg-[#D4A14B] font-semibold text-[#0D1015]'
                          : 'bg-[#0D1015] text-slate-300'
                      }`}
                    >
                      {sz}×{sz}
                    </button>
                  ))}
                </div>
              </div>

              {sortedFloors.length > 1 && (
                <div>
                  <span className="mb-1 block text-[10px] text-slate-400">
                    Auf andere Ebene verschieben
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {sortedFloors
                      .filter((f) => f.id !== activeFloorId)
                      .map((floor) => (
                        <button
                          key={floor.id}
                          type="button"
                          onClick={() => {
                            onUpdateBattlemap(
                              moveTokenToFloor(battlemap, contextToken.id, floor.id)
                            );
                            setContextMenu(null);
                          }}
                          className="h-7 rounded border border-slate-700 bg-[#0D1015] px-2 text-[11px] text-slate-200 hover:border-[#D4A14B] hover:text-[#F5D08A]"
                        >
                          → {floor.name}
                        </button>
                      ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  onUpdateBattlemap({
                    ...battlemap,
                    tokens: battlemap.tokens.filter((t) => t.id !== contextToken.id),
                  });
                  setSelectedTokenId(null);
                  setContextMenu(null);
                }}
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-red-900/60 bg-red-950/50 text-xs font-medium text-red-300 hover:bg-red-900/60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Token entfernen
              </button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};

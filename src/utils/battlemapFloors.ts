import { BattleMapFloor, BattleMapState, BattleObjectType, BattleTile, BattleToken, TorchLightColor } from '../types/dnd';
import { createId } from './dice';

function formatFloorName(level: number): string {
  if (level >= 1) return `Ebene ${level}`;
  if (level === 0) return 'Ebene 0 (EG)';
  return `Keller (${level})`;
}

function extractFloorSnapshot(map: BattleMapState, id: string, level: number, name: string): BattleMapFloor {
  return {
    id,
    level,
    name,
    tiles: [...map.tiles],
    fog: [...map.fog],
    tokens: [...map.tokens],
    openDoors: map.openDoors ? [...map.openDoors] : [],
    edges: map.edges ? { ...map.edges } : {},
    openEdgeDoors: map.openEdgeDoors ? [...map.openEdgeDoors] : [],
    tileColors: map.tileColors ? { ...map.tileColors } : {},
    objects: map.objects ? { ...map.objects } : {},
    torchColors: map.torchColors ? { ...map.torchColors } : {},
    activeTurnTokenId: map.activeTurnTokenId ?? null,
  };
}

function applyFloorToMap(map: BattleMapState, floor: BattleMapFloor, floors: BattleMapFloor[]): BattleMapState {
  return {
    ...map,
    activeFloorId: floor.id,
    floors,
    tiles: [...floor.tiles],
    fog: [...floor.fog],
    tokens: [...floor.tokens],
    openDoors: floor.openDoors ? [...floor.openDoors] : [],
    edges: floor.edges ? { ...floor.edges } : {},
    openEdgeDoors: floor.openEdgeDoors ? [...floor.openEdgeDoors] : [],
    tileColors: floor.tileColors ? { ...floor.tileColors } : {},
    objects: floor.objects ? { ...floor.objects } : {},
    torchColors: floor.torchColors ? { ...floor.torchColors } : {},
    activeTurnTokenId: floor.activeTurnTokenId ?? null,
  };
}

export function ensureBattlemapFloors(map: BattleMapState): BattleMapState {
  if (map.floors && map.floors.length > 0) {
    const activeId = map.activeFloorId && map.floors.some((f) => f.id === map.activeFloorId)
      ? map.activeFloorId
      : map.floors[0].id;
    return activeId === map.activeFloorId ? map : { ...map, activeFloorId: activeId };
  }

  const defaultFloorId = `floor_${map.id}_1`;
  const initialFloor = extractFloorSnapshot(map, defaultFloorId, 1, 'Ebene 1');
  return {
    ...map,
    activeFloorId: defaultFloorId,
    floors: [initialFloor],
  };
}

export function syncCurrentFloorIntoFloors(map: BattleMapState): BattleMapState {
  if (!map.floors || map.floors.length === 0) return map;
  const activeId = map.activeFloorId ?? map.floors[0].id;
  const nextFloors = map.floors.map((f) =>
    f.id === activeId ? extractFloorSnapshot(map, f.id, f.level, f.name) : f
  );
  return { ...map, activeFloorId: activeId, floors: nextFloors };
}

export function getSortedFloors(map: BattleMapState): BattleMapFloor[] {
  const ensured = ensureBattlemapFloors(syncCurrentFloorIntoFloors(map));
  return [...(ensured.floors ?? [])].sort((a, b) => a.level - b.level);
}

export function switchBattlemapFloor(map: BattleMapState, targetFloorId: string): BattleMapState {
  const synced = syncCurrentFloorIntoFloors(ensureBattlemapFloors(map));
  const floors = synced.floors ?? [];
  const target = floors.find((f) => f.id === targetFloorId);
  if (!target || target.id === synced.activeFloorId) return synced;
  return applyFloorToMap(synced, target, floors);
}

export function createAdjacentFloor(
  map: BattleMapState,
  direction: 'up' | 'down',
  copyRoomsFromCurrent = true
): BattleMapState {
  const synced = syncCurrentFloorIntoFloors(ensureBattlemapFloors(map));
  const floors = synced.floors ?? [];
  const currentFloor =
    floors.find((f) => f.id === synced.activeFloorId) ?? floors[0];

  const existingLevels = floors.map((f) => f.level);
  const nextLevel =
    direction === 'up'
      ? Math.max(...existingLevels) + 1
      : Math.min(...existingLevels) - 1;

  const copiedObjects: Record<string, BattleObjectType> = {};
  if (copyRoomsFromCurrent && currentFloor.objects) {
    for (const [key, obj] of Object.entries(currentFloor.objects)) {
      if (obj === 'pillar') {
        copiedObjects[key] = 'pillar';
      } else if (obj === 'stairs_up') {
        copiedObjects[key] = direction === 'up' ? 'stairs_down' : 'stairs_down';
      } else if (obj === 'stairs_down') {
        copiedObjects[key] = direction === 'down' ? 'stairs_up' : 'stairs_up';
      }
    }
  }

  const totalCells = synced.cols * synced.rows;
  const newFloor: BattleMapFloor = copyRoomsFromCurrent
    ? {
        id: createId('floor'),
        level: nextLevel,
        name: formatFloorName(nextLevel),
        tiles: [...currentFloor.tiles],
        fog: [...currentFloor.fog],
        tokens: [],
        openDoors: [],
        edges: currentFloor.edges ? { ...currentFloor.edges } : {},
        openEdgeDoors: [],
        tileColors: currentFloor.tileColors ? { ...currentFloor.tileColors } : {},
        objects: copiedObjects,
        torchColors: {},
        activeTurnTokenId: null,
      }
    : {
        id: createId('floor'),
        level: nextLevel,
        name: formatFloorName(nextLevel),
        tiles: new Array(totalCells).fill('empty'),
        fog: new Array(totalCells).fill(false),
        tokens: [],
        openDoors: [],
        edges: {},
        openEdgeDoors: [],
        tileColors: {},
        objects: {},
        torchColors: {},
        activeTurnTokenId: null,
      };

  const nextFloors = [...floors, newFloor].sort((a, b) => a.level - b.level);
  return applyFloorToMap(synced, newFloor, nextFloors);
}

export function setStairWithMirror(
  map: BattleMapState,
  cellKey: string,
  stairType: 'stairs_up' | 'stairs_down'
): BattleMapState {
  const synced = syncCurrentFloorIntoFloors(ensureBattlemapFloors(map));
  const floors = synced.floors ?? [];
  const currentIdx = floors.findIndex((f) => f.id === synced.activeFloorId);
  if (currentIdx === -1) return synced;

  const currentFloor = floors[currentIdx];
  const nextCurrentObjects = { ...(currentFloor.objects ?? {}), [cellKey]: stairType };

  const targetLevelDelta = stairType === 'stairs_up' ? 1 : -1;
  const targetLevel = currentFloor.level + targetLevelDelta;
  let targetFloor = floors.find((f) => f.level === targetLevel);

  let nextFloors = [...floors];
  const mirrorStairType = stairType === 'stairs_up' ? 'stairs_down' : 'stairs_up';

  if (!targetFloor) {
    targetFloor = {
      id: createId('floor'),
      level: targetLevel,
      name: formatFloorName(targetLevel),
      tiles: [...currentFloor.tiles],
      fog: [...currentFloor.fog],
      tokens: [],
      openDoors: [],
      edges: currentFloor.edges ? { ...currentFloor.edges } : {},
      openEdgeDoors: [],
      tileColors: currentFloor.tileColors ? { ...currentFloor.tileColors } : {},
      objects: { [cellKey]: mirrorStairType } as Record<string, BattleObjectType>,
      torchColors: {},
      activeTurnTokenId: null,
    };
    nextFloors.push(targetFloor);
  } else {
    const nextTargetObjects: Record<string, BattleObjectType> = {
      ...(targetFloor.objects ?? {}),
      [cellKey]: mirrorStairType,
    };
    nextFloors = nextFloors.map((f) =>
      f.id === targetFloor!.id ? { ...f, objects: nextTargetObjects } : f
    );
  }

  nextFloors = nextFloors.map((f) =>
    f.id === currentFloor.id ? { ...f, objects: nextCurrentObjects } : f
  ).sort((a, b) => a.level - b.level);

  const activeUpdated = nextFloors.find((f) => f.id === currentFloor.id) ?? currentFloor;
  return applyFloorToMap(synced, activeUpdated, nextFloors);
}

export function ensureSeamlessCanvasCapacity(
  map: BattleMapState,
  targetGx: number,
  targetGy: number
): BattleMapState {
  const cols = map.cols;
  const rows = map.rows;
  if (targetGx >= 0 && targetGx < cols && targetGy >= 0 && targetGy < rows) {
    return map;
  }

  // Expand map seamlessly to accommodate painted tile outside current boundaries
  const minX = Math.min(0, targetGx);
  const maxX = Math.max(cols - 1, targetGx);
  const minY = Math.min(0, targetGy);
  const maxY = Math.max(rows - 1, targetGy);

  const newCols = Math.max(cols, maxX - minX + 1 + 6);
  const newRows = Math.max(rows, maxY - minY + 1 + 6);
  const offsetX = minX < 0 ? Math.abs(minX) + 3 : 0;
  const offsetY = minY < 0 ? Math.abs(minY) + 3 : 0;

  const expandLayer = <
    TLayer extends {
      tiles: BattleTile[];
      fog: boolean[];
      tokens: BattleMapState['tokens'];
      edges?: BattleMapState['edges'];
      openEdgeDoors?: string[];
      tileColors?: BattleMapState['tileColors'];
      objects?: BattleMapState['objects'];
      torchColors?: BattleMapState['torchColors'];
    }
  >(
    layer: TLayer
  ): TLayer => {
    const tiles: BattleTile[] = new Array(newCols * newRows).fill('empty');
    const fog: boolean[] = new Array(newCols * newRows).fill(false);

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const oldIdx = y * cols + x;
        const newX = x + offsetX;
        const newY = y + offsetY;
        const newIdx = newY * newCols + newX;
        tiles[newIdx] = layer.tiles[oldIdx] ?? 'empty';
        fog[newIdx] = layer.fog[oldIdx] ?? false;
      }
    }

    const nextEdges: BattleMapState['edges'] = {};
    if (layer.edges) {
      for (const [key, val] of Object.entries(layer.edges)) {
        const [orient, coords] = key.split(':');
        if (!coords) continue;
        const [exStr, eyStr] = coords.split(',');
        const ex = Number(exStr) + offsetX;
        const ey = Number(eyStr) + offsetY;
        if (orient === 'h') {
          nextEdges[`h:${ex},${ey}`] = val;
        } else if (orient === 'v') {
          nextEdges[`v:${ex},${ey}`] = val;
        }
      }
    }

    const nextOpenEdgeDoors = (layer.openEdgeDoors ?? []).map((k) => {
      const [orient, coords] = k.split(':');
      if (!coords) return k;
      const [exStr, eyStr] = coords.split(',');
      const ex = Number(exStr) + offsetX;
      const ey = Number(eyStr) + offsetY;
      return `${orient}:${ex},${ey}`;
    });

    const shiftCellMap = <T,>(source?: Record<string, T>): Record<string, T> => {
      const out: Record<string, T> = {};
      if (!source) return out;
      for (const [key, val] of Object.entries(source)) {
        const [xStr, yStr] = key.split(',');
        const cx = Number(xStr) + offsetX;
        const cy = Number(yStr) + offsetY;
        out[`${cx},${cy}`] = val;
      }
      return out;
    };

    const nextTileColors = shiftCellMap(layer.tileColors);
    const nextObjects = shiftCellMap(layer.objects);
    const nextTorchColors = shiftCellMap(layer.torchColors);

    const tokens = layer.tokens.map((tok) => ({
      ...tok,
      x: tok.x + offsetX,
      y: tok.y + offsetY,
    }));

    return {
      ...layer,
      tiles,
      fog,
      tokens,
      edges: nextEdges,
      openEdgeDoors: nextOpenEdgeDoors,
      tileColors: nextTileColors,
      objects: nextObjects,
      torchColors: nextTorchColors,
    };
  };

  const expandedActive = expandLayer(map);
  const expandedFloors = map.floors?.map((floor) =>
    floor.id === map.activeFloorId
      ? {
          ...floor,
          tiles: expandedActive.tiles,
          fog: expandedActive.fog,
          tokens: expandedActive.tokens,
          edges: expandedActive.edges,
          openEdgeDoors: expandedActive.openEdgeDoors,
          tileColors: expandedActive.tileColors,
          objects: expandedActive.objects,
          torchColors: expandedActive.torchColors,
        }
      : expandLayer(floor)
  );

  return {
    ...expandedActive,
    cols: newCols,
    rows: newRows,
    floors: expandedFloors,
  };
}

export function deleteBattlemapFloor(map: BattleMapState, floorId: string): BattleMapState {
  const synced = syncCurrentFloorIntoFloors(ensureBattlemapFloors(map));
  const floors = synced.floors ?? [];
  if (floors.length <= 1) return synced;

  const sorted = [...floors].sort((a, b) => a.level - b.level);
  const removedIdx = sorted.findIndex((f) => f.id === floorId);
  if (removedIdx === -1) return synced;

  const remaining = sorted.filter((f) => f.id !== floorId);
  if (synced.activeFloorId !== floorId) {
    return { ...synced, floors: remaining };
  }

  const fallback = remaining[Math.max(0, removedIdx - 1)] ?? remaining[0];
  return applyFloorToMap(synced, fallback, remaining);
}

export function renameBattlemapFloor(
  map: BattleMapState,
  floorId: string,
  name: string
): BattleMapState {
  const synced = syncCurrentFloorIntoFloors(ensureBattlemapFloors(map));
  const cleanName = name.trim();
  if (!cleanName) return synced;
  const nextFloors = (synced.floors ?? []).map((f) =>
    f.id === floorId ? { ...f, name: cleanName } : f
  );
  return { ...synced, floors: nextFloors };
}

export function findAdjacentFloorForStair(
  map: BattleMapState,
  stairType: 'stairs_up' | 'stairs_down'
): BattleMapFloor | undefined {
  const synced = syncCurrentFloorIntoFloors(ensureBattlemapFloors(map));
  const sorted = [...(synced.floors ?? [])].sort((a, b) => a.level - b.level);
  const currentIdx = sorted.findIndex((f) => f.id === synced.activeFloorId);
  if (currentIdx === -1) return undefined;
  return stairType === 'stairs_up' ? sorted[currentIdx + 1] : sorted[currentIdx - 1];
}

export function moveTokenToFloor(
  map: BattleMapState,
  tokenId: string,
  targetFloorId: string
): BattleMapState {
  const synced = syncCurrentFloorIntoFloors(ensureBattlemapFloors(map));
  const floors = synced.floors ?? [];
  const targetFloor = floors.find((f) => f.id === targetFloorId);
  if (!targetFloor) return synced;

  let foundToken: BattleToken | undefined;
  for (const f of floors) {
    const match = f.tokens.find((t) => t.id === tokenId);
    if (match) {
      foundToken = match;
      break;
    }
  }

  if (!foundToken) return synced;
  const clampedToken = {
    ...foundToken,
    x: Math.min(synced.cols - foundToken.size, Math.max(0, foundToken.x)),
    y: Math.min(synced.rows - foundToken.size, Math.max(0, foundToken.y)),
  };

  const nextFloors = floors.map((f) => {
    const filteredTokens = f.tokens.filter((t) => t.id === tokenId);
    const cleanTokens = f.tokens.filter((t) => t.id !== tokenId);
    if (filteredTokens.length > 0) {
      return {
        ...f,
        tokens: cleanTokens,
        activeTurnTokenId: f.activeTurnTokenId === tokenId ? null : f.activeTurnTokenId,
      };
    }
    if (f.id === targetFloorId) {
      return {
        ...f,
        tokens: [...cleanTokens, clampedToken],
      };
    }
    return f;
  });

  const updatedTarget = nextFloors.find((f) => f.id === targetFloorId) ?? targetFloor;
  return applyFloorToMap(synced, updatedTarget, nextFloors);
}

export function cloneFloorsForCopy(map: BattleMapState): {
  floors?: BattleMapFloor[];
  activeFloorId?: string;
} {
  const synced = syncCurrentFloorIntoFloors(map);
  if (!synced.floors || synced.floors.length === 0) {
    return {};
  }
  const idMap = new Map<string, string>();
  const clonedFloors: BattleMapFloor[] = synced.floors.map((f) => {
    const newId = createId('floor');
    idMap.set(f.id, newId);
    return {
      ...f,
      id: newId,
      tiles: [...f.tiles],
      fog: [...f.fog],
      openDoors: f.openDoors ? [...f.openDoors] : [],
      edges: f.edges ? { ...f.edges } : {},
      openEdgeDoors: f.openEdgeDoors ? [...f.openEdgeDoors] : [],
      tileColors: f.tileColors ? { ...f.tileColors } : {},
      objects: f.objects ? { ...f.objects } : {},
      torchColors: f.torchColors ? { ...f.torchColors } : {},
      tokens: f.tokens.map((t) => ({ ...t, id: createId('tok') })),
      activeTurnTokenId: null,
    };
  });
  return {
    floors: clonedFloors,
    activeFloorId: idMap.get(synced.activeFloorId ?? '') ?? clonedFloors[0]?.id,
  };
}

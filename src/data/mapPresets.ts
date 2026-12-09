import { BattleMapState, BattleTile, WorldMapState, WorldTerrain } from '../types/dnd';

export function generateProceduralWorldMap(
  name = 'Nebelmark-Küste',
  cols = 36,
  rows = 24,
  seed = Date.now()
): WorldMapState {
  const terrain: WorldTerrain[] = new Array(cols * rows).fill('deep_water');

  // Simple deterministic pseudo-random generator
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  // Multi-octave trigonometric value noise for organic continents
  const ox1 = rand() * 10;
  const oy1 = rand() * 10;
  const ox2 = rand() * 10;
  const oy2 = rand() * 10;

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const nx = x / cols - 0.5;
      const ny = y / rows - 0.5;
      const dist = Math.sqrt(nx * nx * 1.15 + ny * ny * 1.45);

      const wave1 = Math.sin(x * 0.24 + ox1) * Math.cos(y * 0.26 + oy1) * 0.28;
      const wave2 = Math.sin(x * 0.52 + ox2) * Math.sin(y * 0.48 + oy2) * 0.14;
      const moisture = Math.cos(x * 0.31 + oy1) * Math.sin(y * 0.35 + ox2);

      const elevation = 0.62 - dist * 1.05 + wave1 + wave2;
      const idx = y * cols + x;

      if (elevation < -0.08) {
        terrain[idx] = 'deep_water';
      } else if (elevation < 0.03) {
        terrain[idx] = 'shallow_water';
      } else if (elevation < 0.09) {
        terrain[idx] = 'coast';
      } else if (elevation > 0.44) {
        terrain[idx] = ny < -0.18 ? 'tundra' : 'mountains';
      } else if (elevation > 0.31) {
        terrain[idx] = 'hills';
      } else if (moisture > 0.36 && elevation < 0.2) {
        terrain[idx] = 'swamp';
      } else if (moisture < -0.45 && ny > 0.05) {
        terrain[idx] = 'desert';
      } else if (moisture > 0.05) {
        terrain[idx] = 'forest';
      } else {
        terrain[idx] = 'plains';
      }
    }
  }

  return {
    id: `wmap_${seed}`,
    name,
    cols,
    rows,
    showGrid: true,
    terrain,
    pois: [
      { id: 'poi_1', x: Math.floor(cols * 0.42), y: Math.floor(rows * 0.55), kind: 'city', label: 'Eichenhafen' },
      { id: 'poi_2', x: Math.floor(cols * 0.58), y: Math.floor(rows * 0.38), kind: 'fortress', label: 'Wachturm Eisengrat' },
      { id: 'poi_3', x: Math.floor(cols * 0.33), y: Math.floor(rows * 0.34), kind: 'dungeon', label: 'Versunkene Krypta' },
    ],
    paths: [
      {
        id: 'path_1',
        kind: 'road',
        points: [
          { x: Math.floor(cols * 0.42), y: Math.floor(rows * 0.55) },
          { x: Math.floor(cols * 0.5), y: Math.floor(rows * 0.47) },
          { x: Math.floor(cols * 0.58), y: Math.floor(rows * 0.38) },
        ],
      },
    ],
  };
}

export const MAX_STANDARD_BATTLEMAP_SIZE = 25;
export const MAX_CUSTOM_BATTLEMAP_SIZE = 120;

export function createEmptyBattleMap(
  name = 'Neue Battlemap',
  cols?: number,
  rows?: number,
  fillTile: BattleTile = 'empty',
  id?: string,
  maxSize = MAX_CUSTOM_BATTLEMAP_SIZE
): BattleMapState {
  const defaultCols =
    cols ??
    (typeof window !== 'undefined'
      ? Math.min(90, Math.max(32, Math.floor((window.innerWidth - 320) / 36)))
      : 44);
  const defaultRows =
    rows ??
    (typeof window !== 'undefined'
      ? Math.min(70, Math.max(22, Math.floor((window.innerHeight - 220) / 36)))
      : 32);
  const safeCols = Math.min(maxSize, Math.max(8, Math.round(defaultCols)));
  const safeRows = Math.min(maxSize, Math.max(6, Math.round(defaultRows)));
  return {
    id:
      id ??
      `bmap_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    name,
    cols: safeCols,
    rows: safeRows,
    tiles: new Array(safeCols * safeRows).fill(fillTile),
    fog: new Array(safeCols * safeRows).fill(false),
    tokens: [],
    edges: {},
    openEdgeDoors: [],
    tileColors: {},
    objects: {},
    torchColors: {},
  };
}

const STANDARD_SPECS: {
  kind: 'stone' | 'wood' | 'grass';
  name: string;
  fixedId: string;
}[] = [
  { kind: 'stone', name: 'Standard: Stein', fixedId: 'bmap_std_stone' },
  { kind: 'wood', name: 'Standard: Holz', fixedId: 'bmap_std_wood' },
  { kind: 'grass', name: 'Standard: Wiese', fixedId: 'bmap_std_grass' },
];

/** Hat die Karte mindestens eine feste (nicht transparente) Bodenkachel – auf irgendeiner Ebene? */
export function hasSolidTiles(map: BattleMapState): boolean {
  return (
    map.tiles.some((t) => t !== 'empty') ||
    (map.floors ?? []).some((f) => f.tiles.some((t) => t !== 'empty'))
  );
}

/** Eigene, gespeicherte Karte: keine Standard-Karte und nicht nur transparent. Nur diese erscheinen im Creator. */
export function isCreatorListed(map: BattleMapState): boolean {
  return !isStandardBattleMap(map) && hasSolidTiles(map);
}

/** Karten für den Spielmodus: Standard-Karten (Schnellkampf) plus alle Karten mit festen Kacheln. */
export function isPlayListed(map: BattleMapState): boolean {
  return isStandardBattleMap(map) || hasSolidTiles(map);
}

export function isStandardBattleMap(map: BattleMapState): boolean {
  if (map.isStandard || map.standardKind) return true;
  if (/^\s*standard\s*:/i.test(map.name ?? '')) return true;
  return STANDARD_SPECS.some(
    (spec) => map.id === spec.fixedId || map.name === spec.name
  );
}

export function createStandardBattleMaps(useFixedIds = false): BattleMapState[] {
  return STANDARD_SPECS.map((spec) => ({
    ...createEmptyBattleMap(
      spec.name,
      20,
      14,
      spec.kind,
      useFixedIds ? spec.fixedId : undefined
    ),
    isStandard: true,
    standardKind: spec.kind,
  }));
}

export function ensureStandardBattleMaps(
  maps: BattleMapState[],
  useFixedIds = false
): { maps: BattleMapState[]; changed: boolean } {
  let changed = false;
  const next = maps.map((m) => {
    const matched = STANDARD_SPECS.find(
      (spec) =>
        m.standardKind === spec.kind ||
        m.id === spec.fixedId ||
        m.name === spec.name
    );
    if (matched && (!m.isStandard || m.standardKind !== matched.kind)) {
      changed = true;
      return { ...m, isStandard: true, standardKind: matched.kind };
    }
    return m;
  });

  const missing: BattleMapState[] = [];
  for (const spec of STANDARD_SPECS) {
    const exists = next.some(
      (m) =>
        m.standardKind === spec.kind ||
        m.id === spec.fixedId ||
        m.name === spec.name
    );
    if (!exists) {
      changed = true;
      missing.push({
        ...createEmptyBattleMap(
          spec.name,
          20,
          14,
          spec.kind,
          useFixedIds ? spec.fixedId : undefined
        ),
        isStandard: true,
        standardKind: spec.kind,
      });
    }
  }

  return {
    maps: missing.length > 0 ? [...missing, ...next] : next,
    changed,
  };
}

export function resizeBattleMap(
  map: BattleMapState,
  newCols: number,
  newRows: number
): BattleMapState {
  const maxDim = isStandardBattleMap(map)
    ? MAX_STANDARD_BATTLEMAP_SIZE
    : MAX_CUSTOM_BATTLEMAP_SIZE;
  const cols = Math.min(maxDim, Math.max(8, Math.round(newCols)));
  const rows = Math.min(maxDim, Math.max(6, Math.round(newRows)));

  const resizeLayer = <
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
    const tiles: BattleTile[] = new Array(cols * rows).fill('empty');
    const fog: boolean[] = new Array(cols * rows).fill(false);

    const copyCols = Math.min(map.cols, cols);
    const copyRows = Math.min(map.rows, rows);
    for (let y = 0; y < copyRows; y++) {
      for (let x = 0; x < copyCols; x++) {
        const oldIdx = y * map.cols + x;
        const newIdx = y * cols + x;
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
        const ex = Number(exStr);
        const ey = Number(eyStr);
        if (orient === 'h' && ex >= 0 && ex < cols && ey >= 0 && ey <= rows) {
          nextEdges[key] = val;
        } else if (orient === 'v' && ex >= 0 && ex <= cols && ey >= 0 && ey < rows) {
          nextEdges[key] = val;
        }
      }
    }

    const nextOpenEdgeDoors = (layer.openEdgeDoors ?? []).filter((k) =>
      Boolean(nextEdges[k])
    );

    const filterCellMap = <T,>(source?: Record<string, T>): Record<string, T> => {
      const out: Record<string, T> = {};
      if (!source) return out;
      for (const [key, val] of Object.entries(source)) {
        const [xStr, yStr] = key.split(',');
        const cx = Number(xStr);
        const cy = Number(yStr);
        if (cx >= 0 && cx < cols && cy >= 0 && cy < rows) {
          out[key] = val;
        }
      }
      return out;
    };

    const nextTileColors = filterCellMap(layer.tileColors);
    const nextObjects = filterCellMap(layer.objects);
    const nextTorchColors = filterCellMap(layer.torchColors);

    const tokens = layer.tokens.map((tok) => ({
      ...tok,
      x: Math.min(cols - tok.size, Math.max(0, tok.x)),
      y: Math.min(rows - tok.size, Math.max(0, tok.y)),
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

  const resizedActive = resizeLayer(map);
  const resizedFloors = map.floors?.map((floor) =>
    floor.id === map.activeFloorId
      ? {
          ...floor,
          tiles: resizedActive.tiles,
          fog: resizedActive.fog,
          tokens: resizedActive.tokens,
          edges: resizedActive.edges,
          openEdgeDoors: resizedActive.openEdgeDoors,
          tileColors: resizedActive.tileColors,
          objects: resizedActive.objects,
          torchColors: resizedActive.torchColors,
        }
      : resizeLayer(floor)
  );

  return {
    ...resizedActive,
    cols,
    rows,
    floors: resizedFloors,
  };
}

/**
 * Kleinste Rastergröße (Spalten × Zeilen), die alles bereits Gezeichnete behält – über alle Ebenen:
 * Böden, Objekte, Farben, Kanten/Wände/Türen, Spielfiguren und Startposition.
 * Die Karte wächst von links oben, daher zählt nur die rechte/untere Grenze des Inhalts.
 * Mindestgröße ist 8×6. Leere Karten liefern genau diese Mindestgröße.
 */
export function getBattleMapMinSize(map: BattleMapState): { cols: number; rows: number } {
  const layers = [map, ...(map.floors ?? [])];
  let maxX = -1;
  let maxY = -1;
  const include = (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < 0 || y < 0 || x >= map.cols || y >= map.rows) return;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };
  const includeCellKeys = (source?: Record<string, unknown>) => {
    if (!source) return;
    for (const key of Object.keys(source)) {
      const [xs, ys] = key.split(',');
      include(Number(xs), Number(ys));
    }
  };
  for (const layer of layers) {
    for (let i = 0; i < layer.tiles.length; i++) {
      if (layer.tiles[i] !== 'empty') include(i % map.cols, Math.floor(i / map.cols));
    }
    includeCellKeys(layer.objects);
    includeCellKeys(layer.tileColors);
    for (const key of Object.keys(layer.edges ?? {})) {
      const [orient, coords] = key.split(':');
      if (!coords) continue;
      const [exs, eys] = coords.split(',');
      const ex = Number(exs);
      const ey = Number(eys);
      if (orient === 'h') {
        include(ex, ey - 1);
        include(ex, ey);
      } else if (orient === 'v') {
        include(ex - 1, ey);
        include(ex, ey);
      }
    }
    for (const tok of layer.tokens) {
      for (let dx = 0; dx < tok.size; dx++) {
        for (let dy = 0; dy < tok.size; dy++) include(tok.x + dx, tok.y + dy);
      }
    }
    if (layer.startPosition) include(layer.startPosition.x, layer.startPosition.y);
  }
  return { cols: Math.max(8, maxX + 1), rows: Math.max(6, maxY + 1) };
}

/**
 * Schneidet eine Karte auf den bearbeiteten Bereich zu (Böden, Objekte, Farben, Kanten,
 * Startposition und Spielfiguren – über alle Ebenen). Alle Koordinaten werden passend
 * verschoben. Standard-Karten bleiben unverändert; die Mindestgröße (8×6) bleibt erhalten.
 */
export function cropBattleMapToContent(map: BattleMapState): BattleMapState {
  if (isStandardBattleMap(map)) return map;

  type Layer = Pick<
    BattleMapState,
    | 'tiles'
    | 'fog'
    | 'tokens'
    | 'edges'
    | 'openEdgeDoors'
    | 'tileColors'
    | 'objects'
    | 'torchColors'
    | 'openDoors'
    | 'startPosition'
  >;
  const layers: Layer[] = [map, ...(map.floors ?? [])];

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const include = (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < 0 || y < 0 || x >= map.cols || y >= map.rows) return;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };
  const includeCellKeys = (source?: Record<string, unknown>) => {
    if (!source) return;
    for (const key of Object.keys(source)) {
      const [xs, ys] = key.split(',');
      include(Number(xs), Number(ys));
    }
  };

  for (const layer of layers) {
    for (let i = 0; i < layer.tiles.length; i++) {
      if (layer.tiles[i] !== 'empty') include(i % map.cols, Math.floor(i / map.cols));
    }
    includeCellKeys(layer.objects);
    includeCellKeys(layer.tileColors);
    for (const key of Object.keys(layer.edges ?? {})) {
      const [orient, coords] = key.split(':');
      if (!coords) continue;
      const [exs, eys] = coords.split(',');
      const ex = Number(exs);
      const ey = Number(eys);
      if (orient === 'h') {
        include(ex, ey - 1);
        include(ex, ey);
      } else if (orient === 'v') {
        include(ex - 1, ey);
        include(ex, ey);
      }
    }
    for (const tok of layer.tokens) {
      for (let dx = 0; dx < tok.size; dx++) {
        for (let dy = 0; dy < tok.size; dy++) include(tok.x + dx, tok.y + dy);
      }
    }
    if (layer.startPosition) include(layer.startPosition.x, layer.startPosition.y);
  }

  if (!Number.isFinite(minX)) return map;

  // Mindestgröße einhalten
  const MIN_COLS = 8;
  const MIN_ROWS = 6;
  if (maxX - minX + 1 < MIN_COLS) {
    maxX = Math.min(map.cols - 1, minX + MIN_COLS - 1);
    minX = Math.max(0, maxX - MIN_COLS + 1);
  }
  if (maxY - minY + 1 < MIN_ROWS) {
    maxY = Math.min(map.rows - 1, minY + MIN_ROWS - 1);
    minY = Math.max(0, maxY - MIN_ROWS + 1);
  }
  const cols = maxX - minX + 1;
  const rows = maxY - minY + 1;
  if (cols === map.cols && rows === map.rows) return map;

  const shiftCellMap = <T,>(source?: Record<string, T>): Record<string, T> => {
    const out: Record<string, T> = {};
    if (!source) return out;
    for (const [key, val] of Object.entries(source)) {
      const [xs, ys] = key.split(',');
      const nx = Number(xs) - minX;
      const ny = Number(ys) - minY;
      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) out[`${nx},${ny}`] = val;
    }
    return out;
  };
  const shiftEdgeKey = (key: string): string | null => {
    const [orient, coords] = key.split(':');
    if (!coords) return null;
    const [exs, eys] = coords.split(',');
    const nx = Number(exs) - minX;
    const ny = Number(eys) - minY;
    if (orient === 'h' && nx >= 0 && nx < cols && ny >= 0 && ny <= rows) return `h:${nx},${ny}`;
    if (orient === 'v' && nx >= 0 && nx <= cols && ny >= 0 && ny < rows) return `v:${nx},${ny}`;
    return null;
  };

  const shiftLayer = <TLayer extends Layer>(layer: TLayer): TLayer => {
    const tiles: BattleTile[] = new Array(cols * rows).fill('empty');
    const fog: boolean[] = new Array(cols * rows).fill(false);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const oldIdx = (y + minY) * map.cols + (x + minX);
        tiles[y * cols + x] = layer.tiles[oldIdx] ?? 'empty';
        fog[y * cols + x] = layer.fog[oldIdx] ?? false;
      }
    }

    const edges: NonNullable<BattleMapState['edges']> = {};
    for (const [key, val] of Object.entries(layer.edges ?? {})) {
      const next = shiftEdgeKey(key);
      if (next) edges[next] = val;
    }
    const openEdgeDoors = (layer.openEdgeDoors ?? [])
      .map(shiftEdgeKey)
      .filter((k): k is string => k !== null && Boolean(edges[k]));

    const openDoors = (layer.openDoors ?? [])
      .map((idx) => {
        const nx = (idx % map.cols) - minX;
        const ny = Math.floor(idx / map.cols) - minY;
        return nx >= 0 && nx < cols && ny >= 0 && ny < rows ? ny * cols + nx : -1;
      })
      .filter((idx) => idx >= 0);

    const tokens = layer.tokens.map((tok) => ({
      ...tok,
      x: Math.min(cols - tok.size, Math.max(0, tok.x - minX)),
      y: Math.min(rows - tok.size, Math.max(0, tok.y - minY)),
    }));

    const start = layer.startPosition
      ? { x: layer.startPosition.x - minX, y: layer.startPosition.y - minY }
      : undefined;
    const startInside =
      start && start.x >= 0 && start.x < cols && start.y >= 0 && start.y < rows ? start : undefined;

    return {
      ...layer,
      tiles,
      fog,
      tokens,
      edges,
      openEdgeDoors,
      openDoors,
      tileColors: shiftCellMap(layer.tileColors),
      objects: shiftCellMap(layer.objects),
      torchColors: shiftCellMap(layer.torchColors),
      startPosition: startInside,
    };
  };

  return {
    ...shiftLayer(map),
    cols,
    rows,
    floors: map.floors?.map((floor) => shiftLayer(floor)),
  };
}

export function createBattleMapPreset(
  preset: 'tavern' | 'dungeon' | 'forest_clearing' | 'dragon_lair'
): BattleMapState {
  const cols = 22;
  const rows = 14;
  const tiles: BattleTile[] = new Array(cols * rows).fill('stone');
  const fog: boolean[] = new Array(cols * rows).fill(false);

  const setTile = (x: number, y: number, t: BattleTile) => {
    if (x >= 0 && x < cols && y >= 0 && y < rows) {
      tiles[y * cols + x] = t;
    }
  };

  if (preset === 'tavern') {
    tiles.fill('wood');
    for (let x = 0; x < cols; x++) {
      setTile(x, 0, 'wall');
      setTile(x, rows - 1, 'wall');
    }
    for (let y = 0; y < rows; y++) {
      setTile(0, y, 'wall');
      setTile(cols - 1, y, 'wall');
    }
    setTile(10, rows - 1, 'door');
    setTile(11, rows - 1, 'door');
    // Bar counter & pillars
    for (let x = 3; x <= 8; x++) setTile(x, 3, 'pillar');
    setTile(8, 2, 'pillar');
    setTile(14, 5, 'pillar');
    setTile(14, 9, 'pillar');
    setTile(6, 8, 'difficult');
    setTile(7, 8, 'difficult');
    setTile(16, 7, 'difficult');
  } else if (preset === 'dungeon') {
    tiles.fill('stone');
    for (let x = 0; x < cols; x++) {
      setTile(x, 0, 'wall');
      setTile(x, rows - 1, 'wall');
    }
    for (let y = 0; y < rows; y++) {
      setTile(0, y, 'wall');
      setTile(cols - 1, y, 'wall');
      if (y !== 6 && y !== 7) setTile(8, y, 'wall');
    }
    setTile(8, 6, 'door');
    setTile(8, 7, 'door');
    setTile(13, 3, 'pillar');
    setTile(13, 10, 'pillar');
    setTile(17, 3, 'pillar');
    setTile(17, 10, 'pillar');
    for (let y = 4; y <= 9; y++) {
      setTile(19, y, 'water');
      setTile(20, y, 'water');
    }
  } else if (preset === 'forest_clearing') {
    tiles.fill('grass');
    // River cutting diagonally
    for (let i = 0; i < rows; i++) {
      const rx = Math.min(cols - 2, Math.max(1, 14 + Math.floor(Math.sin(i * 0.5) * 2)));
      setTile(rx, i, 'water');
      setTile(rx + 1, i, 'water');
    }
    // Bridge
    setTile(14, 6, 'wood');
    setTile(15, 6, 'wood');
    setTile(16, 6, 'wood');
    setTile(14, 7, 'wood');
    setTile(15, 7, 'wood');
    setTile(16, 7, 'wood');
    // Trees & brush
    const trees = [
      [2, 2], [4, 4], [3, 10], [6, 11], [9, 2], [11, 11], [19, 3], [18, 10],
    ];
    trees.forEach(([tx, ty]) => setTile(tx, ty, 'pillar'));
    const brush = [
      [5, 5], [5, 6], [8, 8], [9, 8], [18, 5], [19, 6],
    ];
    brush.forEach(([bx, by]) => setTile(bx, by, 'difficult'));
  } else if (preset === 'dragon_lair') {
    tiles.fill('stone');
    for (let x = 0; x < cols; x++) {
      setTile(x, 0, 'wall');
      setTile(x, rows - 1, 'wall');
    }
    for (let y = 0; y < rows; y++) {
      setTile(0, y, 'wall');
      setTile(cols - 1, y, 'wall');
    }
    // Lava fissures
    for (let x = 11; x <= 19; x++) {
      setTile(x, 2, 'lava');
      setTile(x, 11, 'lava');
    }
    setTile(18, 3, 'lava');
    setTile(18, 10, 'lava');
    setTile(8, 4, 'pillar');
    setTile(8, 9, 'pillar');
    setTile(14, 5, 'difficult');
    setTile(15, 6, 'difficult');
    setTile(14, 8, 'difficult');
  }

  const labelMap = {
    tavern: 'Taverne „Zum Rußigen Amboss“',
    dungeon: 'Versunkenes Gewölbe',
    forest_clearing: 'Waldlichtung an der Furt',
    dragon_lair: 'Obsidian-Drachenhort',
  };

  return {
    id: `bmap_${preset}`,
    name: labelMap[preset],
    cols,
    rows,
    tiles,
    fog,
    tokens: [
      {
        id: 'tok_thorek',
        name: 'Thorek Eisenhammer',
        shortLabel: 'TH',
        kind: 'player',
        x: 3,
        y: 6,
        size: 1,
        color: '#D97706',
        currentHp: 44,
        maxHp: 44,
        ac: 18,
        conditions: [],
        sourceId: 'pc_thorek',
      },
      {
        id: 'tok_lyra',
        name: 'Lyra Schattenblatt',
        shortLabel: 'LY',
        kind: 'player',
        x: 2,
        y: 8,
        size: 1,
        color: '#16A34A',
        currentHp: 42,
        maxHp: 42,
        ac: 16,
        conditions: [],
        sourceId: 'pc_lyra',
      },
      {
        id: 'tok_goblin_1',
        name: 'Goblin-Späher 1',
        shortLabel: 'G1',
        kind: 'monster',
        x: 12,
        y: 5,
        size: 1,
        color: '#DC2626',
        currentHp: 7,
        maxHp: 7,
        ac: 15,
        conditions: [],
        sourceId: 'mon_goblin',
        imageUrl: '/src/assets/images/monster_goblin_scout_1796464325340.jpg',
      },
      {
        id: 'tok_owlbear_1',
        name: 'Eulenbär',
        shortLabel: 'EB',
        kind: 'monster',
        x: 15,
        y: 7,
        size: 2,
        color: '#991B1B',
        currentHp: 59,
        maxHp: 59,
        ac: 13,
        conditions: [],
        sourceId: 'mon_owlbear',
        imageUrl: '/src/assets/images/monster_owlbear_1796464325415.jpg',
      },
    ],
  };
}

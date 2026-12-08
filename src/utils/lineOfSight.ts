import { BattleMapState, BattleToken } from '../types/dnd';
import { getTorchLightPreset, isLightSource } from '../data/battlemapTiles';
import { metersToSquares, parseMaxMeters } from './tokenStats';

export interface LosOptions {
  openDoors?: Set<number>;
  openEdgeDoors?: Set<string>;
  blockFog?: boolean;
}

/**
 * Checks whether a given grid cell (legacy full-tile wall/door) blocks line of sight.
 */
export function isTileSightBlocking(
  map: BattleMapState,
  x: number,
  y: number,
  openDoors?: Set<number>
): boolean {
  if (x < 0 || x >= map.cols || y < 0 || y >= map.rows) return true;
  const idx = y * map.cols + x;
  const tile = map.tiles[idx];

  if (tile === 'wall' || tile === 'window') return true;

  if (tile === 'door') {
    if (openDoors && openDoors.has(idx)) return false;
    if (map.openDoors && map.openDoors.includes(idx)) return false;
    return true;
  }

  return false;
}

/**
 * Checks whether a grid border edge ('h:x,y' or 'v:x,y') blocks line of sight.
 * - 'wall', 'wall_wood', 'wall_cave', 'window': always blocks sight
 * - 'door': blocks sight unless in openEdgeDoors
 */
export function isEdgeSightBlocking(
  map: BattleMapState,
  orientation: 'h' | 'v',
  ex: number,
  ey: number,
  openEdgeDoors?: Set<string>
): boolean {
  if (!map.edges) return false;
  const key = `${orientation}:${ex},${ey}`;
  const edge = map.edges[key];
  if (!edge) return false;

  if (edge === 'wall' || edge === 'wall_wood' || edge === 'wall_cave' || edge === 'window') return true;
  if (edge === 'door') {
    if (openEdgeDoors && openEdgeDoors.has(key)) return false;
    if (map.openEdgeDoors && map.openEdgeDoors.includes(key)) return false;
    return true;
  }

  return false;
}

/**
 * Exact DDA raycasting line-of-sight test from center of (x0, y0) to center of (x1, y1).
 * Accounts for edge walls/doors/windows, legacy tile walls/doors, corner seals, and fog.
 */
export function hasLineOfSight(
  map: BattleMapState,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  options?: LosOptions
): boolean {
  if (x1 < 0 || x1 >= map.cols || y1 < 0 || y1 >= map.rows) return false;
  if (x0 < 0 || x0 >= map.cols || y0 < 0 || y0 >= map.rows) return false;

  const blockFog = options?.blockFog !== false;
  const openDoors =
    options?.openDoors ??
    (map.openDoors ? new Set(map.openDoors) : undefined);
  const openEdgeDoors =
    options?.openEdgeDoors ??
    (map.openEdgeDoors ? new Set(map.openEdgeDoors) : undefined);

  const targetIdx = y1 * map.cols + x1;
  if (blockFog && map.fog[targetIdx]) {
    return false;
  }

  if (x0 === x1 && y0 === y1) {
    return true;
  }

  const dx = x1 - x0;
  const dy = y1 - y0;
  const stepX = dx > 0 ? 1 : dx < 0 ? -1 : 0;
  const stepY = dy > 0 ? 1 : dy < 0 ? -1 : 0;

  const tDeltaX = dx === 0 ? Infinity : Math.abs(1 / dx);
  const tDeltaY = dy === 0 ? Infinity : Math.abs(1 / dy);

  let tMaxX = dx === 0 ? Infinity : 0.5 * tDeltaX;
  let tMaxY = dy === 0 ? Infinity : 0.5 * tDeltaY;

  let cx = x0;
  let cy = y0;

  while (cx !== x1 || cy !== y1) {
    if (Math.abs(tMaxX - tMaxY) < 1e-9) {
      // Exact corner traversal between (cx, cy) and (cx + stepX, cy + stepY)
      const vx = stepX > 0 ? cx + 1 : cx;
      const hy = stepY > 0 ? cy + 1 : cy;

      const path1Blocked =
        isEdgeSightBlocking(map, 'v', vx, cy, openEdgeDoors) ||
        isEdgeSightBlocking(map, 'h', cx + stepX, hy, openEdgeDoors) ||
        isTileSightBlocking(map, cx + stepX, cy, openDoors);

      const path2Blocked =
        isEdgeSightBlocking(map, 'h', cx, hy, openEdgeDoors) ||
        isEdgeSightBlocking(map, 'v', vx, cy + stepY, openEdgeDoors) ||
        isTileSightBlocking(map, cx, cy + stepY, openDoors);

      if (path1Blocked && path2Blocked) {
        return false;
      }

      cx += stepX;
      cy += stepY;
      tMaxX += tDeltaX;
      tMaxY += tDeltaY;
    } else if (tMaxX < tMaxY) {
      const vx = stepX > 0 ? cx + 1 : cx;
      if (isEdgeSightBlocking(map, 'v', vx, cy, openEdgeDoors)) {
        return false;
      }
      cx += stepX;
      tMaxX += tDeltaX;
    } else {
      const hy = stepY > 0 ? cy + 1 : cy;
      if (isEdgeSightBlocking(map, 'h', cx, hy, openEdgeDoors)) {
        return false;
      }
      cy += stepY;
      tMaxY += tDeltaY;
    }

    const idx = cy * map.cols + cx;
    if (blockFog && map.fog[idx]) {
      return false;
    }

    if ((cx !== x1 || cy !== y1) && isTileSightBlocking(map, cx, cy, openDoors)) {
      return false;
    }
  }

  return true;
}

/**
 * Determines whether a monster or NPC token is visible to the players.
 *
 * Rules:
 * 1. Player tokens are always visible to players.
 * 2. If no player tokens exist on the map, tokens outside fog are visible.
 * 3. If player tokens exist: A monster/NPC is only visible if AT LEAST ONE player
 *    token has an unobstructed line of sight (not blocked by walls, closed doors, or fog)
 *    to at least one square of the monster's footprint, within the player's vision range.
 */
export function isTokenVisibleToPlayers(
  map: BattleMapState,
  tok: BattleToken,
  options?: LosOptions
): boolean {
  if (tok.kind === 'player') return true;

  const playerTokens = map.tokens.filter((t) => t.kind === 'player');
  const openDoors =
    options?.openDoors ??
    (map.openDoors ? new Set(map.openDoors) : undefined);
  const openEdgeDoors =
    options?.openEdgeDoors ??
    (map.openEdgeDoors ? new Set(map.openEdgeDoors) : undefined);

  if (playerTokens.length === 0) {
    for (let dy = 0; dy < tok.size; dy++) {
      for (let dx = 0; dx < tok.size; dx++) {
        const cx = tok.x + dx;
        const cy = tok.y + dy;
        if (cx >= 0 && cx < map.cols && cy >= 0 && cy < map.rows) {
          const idx = cy * map.cols + cx;
          if (!map.fog[idx]) return true;
        }
      }
    }
    return false;
  }

  const torchLight = computeTorchLightMap(map, { openDoors, openEdgeDoors });

  for (let dy = 0; dy < tok.size; dy++) {
    for (let dx = 0; dx < tok.size; dx++) {
      const tx = tok.x + dx;
      const ty = tok.y + dy;
      if (tx < 0 || tx >= map.cols || ty < 0 || ty >= map.rows) continue;

      const targetIdx = ty * map.cols + tx;
      const litByTorch = torchLight[targetIdx] > 0.08;

      for (const p of playerTokens) {
        const dist = Math.max(Math.abs(tx - p.x), Math.abs(ty - p.y));
        const maxVisionSquares = metersToSquares(parseMaxMeters(p.vision), 16);
        const effectiveRange = litByTorch
          ? Math.max(maxVisionSquares, 28)
          : maxVisionSquares;

        if (dist <= effectiveRange) {
          if (
            hasLineOfSight(map, p.x, p.y, tx, ty, {
              openDoors,
              openEdgeDoors,
              blockFog: false,
            })
          ) {
            return true;
          }
        }
      }
    }
  }

  return false;
}

export const TORCH_LIGHT_RADIUS = 4.5;

export interface TorchCellLight {
  intensity: number;
  r: number;
  g: number;
  b: number;
}

/**
 * Computes per-cell RGB ambient light (intensity 0..1 + blended RGB) cast by placed torches,
 * passing cleanly through glass windows while remaining blocked by solid walls and closed doors.
 */
export function computeTorchColorLightMap(
  map: BattleMapState,
  options?: Pick<LosOptions, 'openDoors' | 'openEdgeDoors'>
): TorchCellLight[] {
  const total = map.cols * map.rows;
  const result: TorchCellLight[] = Array.from({ length: total }, () => ({
    intensity: 0,
    r: 251,
    g: 191,
    b: 36,
  }));
  if (!map.objects) return result;

  const torches: { x: number; y: number; r: number; g: number; b: number }[] = [];
  for (const [key, obj] of Object.entries(map.objects)) {
    if (!isLightSource(obj)) continue;
    const [xStr, yStr] = key.split(',');
    const tx = Number(xStr);
    const ty = Number(yStr);
    if (tx >= 0 && tx < map.cols && ty >= 0 && ty < map.rows) {
      const preset = getTorchLightPreset(map.torchColors?.[key]);
      torches.push({ x: tx, y: ty, r: preset.r, g: preset.g, b: preset.b });
    }
  }

  if (torches.length === 0) return result;

  const openDoors =
    options?.openDoors ??
    (map.openDoors ? new Set(map.openDoors) : undefined);
  const openEdgeDoors =
    options?.openEdgeDoors ??
    (map.openEdgeDoors ? new Set(map.openEdgeDoors) : undefined);
  const maxStep = Math.ceil(TORCH_LIGHT_RADIUS);

  const maxIntensity = new Array<number>(total).fill(0);
  const weightSum = new Array<number>(total).fill(0);
  const rSum = new Array<number>(total).fill(0);
  const gSum = new Array<number>(total).fill(0);
  const bSum = new Array<number>(total).fill(0);

  for (const torch of torches) {
    const minY = Math.max(0, torch.y - maxStep);
    const maxY = Math.min(map.rows - 1, torch.y + maxStep);
    const minX = Math.max(0, torch.x - maxStep);
    const maxX = Math.min(map.cols - 1, torch.x + maxStep);

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const dist = Math.hypot(x - torch.x, y - torch.y);
        if (dist > TORCH_LIGHT_RADIUS) continue;

        if (
          hasLineOfSight(map, torch.x, torch.y, x, y, {
            openDoors,
            openEdgeDoors,
            blockFog: false,
          })
        ) {
          const intensity = Math.max(0, Math.min(1, 1 - dist / (TORCH_LIGHT_RADIUS + 0.45)));
          if (intensity <= 0) continue;
          const idx = y * map.cols + x;
          if (intensity > maxIntensity[idx]) {
            maxIntensity[idx] = intensity;
          }
          weightSum[idx] += intensity;
          rSum[idx] += torch.r * intensity;
          gSum[idx] += torch.g * intensity;
          bSum[idx] += torch.b * intensity;
        }
      }
    }
  }

  for (let i = 0; i < total; i++) {
    if (weightSum[i] > 0) {
      result[i] = {
        intensity: maxIntensity[i],
        r: Math.round(rSum[i] / weightSum[i]),
        g: Math.round(gSum[i] / weightSum[i]),
        b: Math.round(bSum[i] / weightSum[i]),
      };
    }
  }

  return result;
}

/**
 * Computes per-cell warm/colored ambient light intensity (0..1) cast by placed torches,
 * blocked by walls and closed doors while passing through glass windows.
 */
export function computeTorchLightMap(
  map: BattleMapState,
  options?: Pick<LosOptions, 'openDoors' | 'openEdgeDoors'>
): number[] {
  return computeTorchColorLightMap(map, options).map((cell) => cell.intensity);
}

/**
 * Computes player-visible cells (where fog dissolves) and multi-color ambient torch light levels.
 * When player tokens exist on the map, rooms outside unobstructed player sight remain
 * shrouded in fog and dissolve as soon as a player has line-of-sight within vision range
 * (or sees through an open door or glass window into a torch-lit area).
 */
export function computePlayerVisibilityAndLight(
  map: BattleMapState
): {
  visibleCells: boolean[];
  torchLight: number[];
  torchColorLight: TorchCellLight[];
} {
  const total = map.cols * map.rows;
  const visibleCells = new Array<boolean>(total).fill(false);
  const openDoors = map.openDoors ? new Set(map.openDoors) : undefined;
  const openEdgeDoors = map.openEdgeDoors
    ? new Set(map.openEdgeDoors)
    : undefined;

  const torchColorLight = computeTorchColorLightMap(map, { openDoors, openEdgeDoors });
  const torchLight = torchColorLight.map((c) => c.intensity);
  const playerObservers = map.tokens
    .filter((t) => t.kind === 'player')
    .map((t) => ({
      x: t.x,
      y: t.y,
      visionSquares: metersToSquares(parseMaxMeters(t.vision), 16),
    }));

  if (playerObservers.length === 0) {
    for (let i = 0; i < total; i++) {
      visibleCells[i] = map.fog[i] === false;
    }
    return { visibleCells, torchLight, torchColorLight };
  }

  for (let y = 0; y < map.rows; y++) {
    for (let x = 0; x < map.cols; x++) {
      const idx = y * map.cols + x;
      const litByTorch = torchLight[idx] > 0.08;

      for (const obs of playerObservers) {
        const dist = Math.max(Math.abs(x - obs.x), Math.abs(y - obs.y));
        const effectiveRange = litByTorch
          ? Math.max(obs.visionSquares, 28)
          : obs.visionSquares;

        if (
          dist <= effectiveRange &&
          hasLineOfSight(map, obs.x, obs.y, x, y, {
            openDoors,
            openEdgeDoors,
            blockFog: false,
          })
        ) {
          visibleCells[idx] = true;
          break;
        }
      }
    }
  }

  return { visibleCells, torchLight, torchColorLight };
}

/**
 * Determines whether a specific grid cell (and placed objects on it) is
 * currently within unobstructed player line of sight & vision range.
 */
export function isCellVisibleToPlayers(
  map: BattleMapState,
  x: number,
  y: number,
  options?: LosOptions
): boolean {
  if (x < 0 || x >= map.cols || y < 0 || y >= map.rows) return false;
  const idx = y * map.cols + x;
  const blockFog = options?.blockFog !== false;

  if (blockFog && map.fog[idx]) {
    return false;
  }

  const playerTokens = map.tokens.filter((t) => t.kind === 'player');
  if (playerTokens.length === 0) {
    return !map.fog[idx];
  }

  const openDoors =
    options?.openDoors ??
    (map.openDoors ? new Set(map.openDoors) : undefined);
  const openEdgeDoors =
    options?.openEdgeDoors ??
    (map.openEdgeDoors ? new Set(map.openEdgeDoors) : undefined);

  for (const p of playerTokens) {
    const dist = Math.max(Math.abs(x - p.x), Math.abs(y - p.y));
    const maxVisionSquares = metersToSquares(parseMaxMeters(p.vision), 16);

    if (
      dist <= maxVisionSquares &&
      hasLineOfSight(map, p.x, p.y, x, y, {
        openDoors,
        openEdgeDoors,
        blockFog,
      })
    ) {
      return true;
    }
  }

  return false;
}

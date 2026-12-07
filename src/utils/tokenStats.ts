import { BattleMapState, BattleToken, Monster, PlayerCharacter } from '../types/dnd';
import { findDndRace } from '../data/dndRaces';
import { createId, rollD20 } from './dice';

export function getPlayerVision(pc: PlayerCharacter): string {
  if (pc.customRaceVision && pc.customRaceVision.trim().length > 0) {
    return pc.customRaceVision.trim();
  }

  const allSubclasses = [
    pc.subclass ?? '',
    ...(pc.classes ?? []).map((c) => c.subclass ?? ''),
  ]
    .join(' ')
    .toLowerCase();
  const isGloomStalker =
    allSubclasses.includes('düsternispirscher') || allSubclasses.includes('gloom stalker');

  const raceDef = findDndRace(pc.race);
  if (raceDef) {
    const baseVision = raceDef.vision;
    if (isGloomStalker) {
      if (baseVision.toLowerCase().includes('dunkelsicht 18')) {
        return 'Dunkelsicht 27 m';
      }
      if (baseVision.toLowerCase().includes('normal')) {
        return 'Dunkelsicht 18 m';
      }
    }
    return baseVision;
  }

  const race = pc.race.toLowerCase();
  if (race.includes('drow')) {
    return 'Dunkelsicht 36 m';
  }
  if (
    race.includes('thri-kreen') ||
    race.includes('thrikreen') ||
    race.includes('zwerg') ||
    race.includes('elf') ||
    race.includes('tiefling') ||
    race.includes('gnom') ||
    race.includes('halbork') ||
    race.includes('ork') ||
    race.includes('aasimar') ||
    race.includes('tabaxi') ||
    race.includes('plasmoid')
  ) {
    return isGloomStalker ? 'Dunkelsicht 27 m' : 'Dunkelsicht 18 m';
  }
  if (isGloomStalker) {
    return 'Dunkelsicht 18 m';
  }
  return 'Normal (18 m)';
}

export function getMonsterVision(mon: Monster): string {
  const raw = mon.senses || '';
  const cleaned = raw
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.length > 0 && !part.toLowerCase().startsWith('passive wahrnehmung'));

  if (cleaned.length > 0) {
    return cleaned.join(', ');
  }
  return 'Normal (18 m)';
}

export function parseFirstMeters(text?: string): number | null {
  if (!text) return null;
  const match = text.match(/(\d+(?:[.,]\d+)?)\s*m\b/i);
  if (!match) return null;
  const val = parseFloat(match[1].replace(',', '.'));
  return Number.isFinite(val) ? val : null;
}

export function parseMaxMeters(text?: string): number | null {
  if (!text) return null;
  const matches = [...text.matchAll(/(\d+(?:[.,]\d+)?)\s*m\b/gi)];
  if (matches.length === 0) return null;
  let maxVal = 0;
  for (const m of matches) {
    const val = parseFloat(m[1].replace(',', '.'));
    if (Number.isFinite(val) && val > maxVal) {
      maxVal = val;
    }
  }
  return maxVal > 0 ? maxVal : null;
}

export function metersToSquares(meters: number | null, fallbackSquares: number): number {
  if (meters === null || meters <= 0) return fallbackSquares;
  return Math.max(1, Math.round(meters / 1.5));
}

export interface ResolvedTokenStats {
  speed: string;
  vision: string;
  moveSquares: number;
  visionSquares: number;
  initBonus: number;
  initiative: number;
  savingThrows?: string;
}

export function resolveTokenStats(
  tok: BattleToken,
  party: PlayerCharacter[],
  monsters: Monster[]
): ResolvedTokenStats {
  const linkedPc =
    tok.kind === 'player' && tok.sourceId
      ? party.find((p) => p.id === tok.sourceId)
      : undefined;
  const linkedMon =
    tok.kind === 'monster' && tok.sourceId
      ? monsters.find((m) => m.id === tok.sourceId)
      : undefined;

  const speed = tok.speed || linkedPc?.speed || linkedMon?.speed || '9 m';
  const vision =
    tok.vision ||
    (linkedPc ? getPlayerVision(linkedPc) : undefined) ||
    (linkedMon ? getMonsterVision(linkedMon) : undefined) ||
    'Normal (18 m)';

  const initBonus =
    tok.initBonus ??
    (linkedPc
      ? linkedPc.initiativeBonus
      : linkedMon
      ? Math.floor((linkedMon.abilities.dex - 10) / 2)
      : 0);

  const initiative = tok.initiative ?? initBonus;

  const moveMeters = parseFirstMeters(speed);
  const visionMeters = parseMaxMeters(vision);

  const savingThrows = linkedPc?.savingThrows || linkedMon?.savingThrows || undefined;

  return {
    speed,
    vision,
    moveSquares: metersToSquares(moveMeters, 6),
    visionSquares: metersToSquares(visionMeters, 12),
    initBonus,
    initiative,
    savingThrows,
  };
}

export function getNextMonsterNumber(tokens: BattleToken[], mon: Monster): number {
  const sameTokens = tokens.filter(
    (t) => t.kind === 'monster' && t.sourceId === mon.id
  );
  if (sameTokens.length === 0) return 1;
  let maxNum = sameTokens.length;
  for (const t of sameTokens) {
    const match = t.name.match(/\s(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (Number.isFinite(n) && n > maxNum) {
        maxNum = n;
      }
    }
  }
  return maxNum + 1;
}

export function ensurePartyTokensOnMap(
  map: BattleMapState,
  party: PlayerCharacter[]
): { updatedMap: BattleMapState; addedCount: number } {
  const existingPlayerIds = new Set(
    map.tokens
      .filter((t) => t.kind === 'player' && t.sourceId)
      .map((t) => t.sourceId as string)
  );

  const missingPlayers = party.filter((pc) => !existingPlayerIds.has(pc.id));
  if (missingPlayers.length === 0) {
    return { updatedMap: map, addedCount: 0 };
  }

  const occupied = new Set<string>();
  for (const tok of map.tokens) {
    for (let dy = 0; dy < tok.size; dy++) {
      for (let dx = 0; dx < tok.size; dx++) {
        occupied.add(`${tok.x + dx},${tok.y + dy}`);
      }
    }
  }

  const findStartPositionCell = (startIndex: number): { x: number; y: number } => {
    if (map.startPosition) {
      const { x: sx, y: sy } = map.startPosition;
      const offsets = [
        { dx: 0, dy: 0 },
        { dx: 1, dy: 0 },
        { dx: 0, dy: 1 },
        { dx: -1, dy: 0 },
        { dx: 0, dy: -1 },
        { dx: 1, dy: 1 },
        { dx: -1, dy: 1 },
        { dx: 1, dy: -1 },
        { dx: -1, dy: -1 },
        { dx: 2, dy: 0 },
        { dx: 0, dy: 2 },
      ];
      const offset = offsets[startIndex % offsets.length] || { dx: startIndex, dy: 0 };
      const extraCircle = Math.floor(startIndex / offsets.length);
      const targetX = Math.max(0, Math.min(map.cols - 1, sx + offset.dx + (extraCircle > 0 ? extraCircle : 0)));
      const targetY = Math.max(0, Math.min(map.rows - 1, sy + offset.dy));
      const idx = targetY * map.cols + targetX;
      if (!occupied.has(`${targetX},${targetY}`) && map.tiles[idx] !== 'wall') {
        return { x: targetX, y: targetY };
      }
    }
    const maxCornerCol = Math.min(map.cols, 4);
    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < maxCornerCol; x++) {
        const idx = y * map.cols + x;
        if (map.tiles[idx] !== 'wall' && !occupied.has(`${x},${y}`)) {
          return { x, y };
        }
      }
    }
    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        const idx = y * map.cols + x;
        if (map.tiles[idx] !== 'wall' && !occupied.has(`${x},${y}`)) {
          return { x, y };
        }
      }
    }
    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        if (!occupied.has(`${x},${y}`)) {
          return { x, y };
        }
      }
    }
    return { x: 0, y: 0 };
  };

  const additions: BattleToken[] = missingPlayers.map((pc, index) => {
    const pos = findStartPositionCell(index);
    occupied.add(`${pos.x},${pos.y}`);
    const initials = pc.name
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

    return {
      id: createId('tok'),
      name: pc.name,
      shortLabel: initials,
      kind: 'player',
      x: pos.x,
      y: pos.y,
      size: 1,
      color: pc.tokenColor,
      currentHp: pc.currentHp,
      maxHp: pc.maxHp,
      ac: pc.ac,
      conditions: [],
      sourceId: pc.id,
      initiative: rollD20(pc.initiativeBonus).total,
      initBonus: pc.initiativeBonus,
      speed: pc.speed,
      vision: getPlayerVision(pc),
    };
  });

  return {
    updatedMap: {
      ...map,
      tokens: [...map.tokens, ...additions],
    },
    addedCount: additions.length,
  };
}

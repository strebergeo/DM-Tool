import {
  BattleEdgeType,
  BattleObjectType,
  BattleTile,
  TorchLightColor,
} from '../types/dnd';

export const BATTLE_TILE_META: Record<
  BattleTile,
  { label: string; bg: string; border: string }
> = {
  empty: { label: 'Leer (Transparent)', bg: 'transparent', border: 'rgba(255, 255, 255, 0.08)' },
  stone: { label: 'Steinboden', bg: '#323846', border: '#434B5C' },
  wood: { label: 'Holzboden', bg: '#6B492D', border: '#523721' },
  grass: { label: 'Wiese', bg: '#345834', border: '#436E43' },
  water: { label: 'Wasser', bg: '#1D5280', border: '#2A6DA3' },
  lava: { label: 'Lava', bg: '#B83214', border: '#E04D1F' },
  wall: { label: 'Mauer', bg: '#0D1015', border: '#475569' },
  door: { label: 'Tür', bg: '#8C5E35', border: '#D4A14B' },
  window: { label: 'Fenster', bg: '#16222F', border: '#38BDF8' },
  pillar: { label: 'Säule', bg: '#181C24', border: '#64748B' },
  difficult: { label: 'Schwierig', bg: '#3E3A28', border: '#6B623B' },
  void: { label: 'Abgrund', bg: '#07090C', border: '#1E293B' },
};

/** Bodenarten, bei denen zwischen den Kacheln keine Linie sichtbar sein soll (nahtloser Übergang) */
const SEAMLESS_TILES = new Set<BattleTile>(['stone', 'wood', 'grass', 'water', 'lava', 'difficult', 'void']);

/**
 * Randfarbe einer Kachel. Böden gehen nahtlos ineinander über; Raster nur auf Wunsch (dezent).
 * Türen, Fenster, Mauern und Säulen behalten ihren Rand, damit sie erkennbar bleiben.
 */
export function tileBorderColor(tile: BattleTile, showGrid: boolean): string {
  if (tile === 'empty') return 'transparent';
  if (SEAMLESS_TILES.has(tile)) return showGrid ? 'rgba(255, 255, 255, 0.10)' : 'transparent';
  return BATTLE_TILE_META[tile].border;
}

export const CREATOR_GROUND_TILES: { key: BattleTile; label: string }[] = [
  { key: 'empty', label: 'Transparent' },
  { key: 'stone', label: 'Stein' },
  { key: 'wood', label: 'Holz' },
  { key: 'grass', label: 'Wiese' },
  { key: 'water', label: 'Wasser' },
  { key: 'lava', label: 'Lava' },
];

export const CREATOR_FLOOR_COLOR_PRESETS: { label: string; hex: string }[] = [
  { label: 'Standard', hex: '' },
  { label: 'Schiefer', hex: '#2D3442' },
  { label: 'Sandstein', hex: '#7A644B' },
  { label: 'Dunkelholz', hex: '#422B1A' },
  { label: 'Eiche', hex: '#7B5534' },
  { label: 'Moos', hex: '#2B4C32' },
  { label: 'Tiefsee', hex: '#153A5E' },
  { label: 'Karmesin', hex: '#6E2727' },
  { label: 'Obsidian', hex: '#191C24' },
];

export interface TorchLightPreset {
  key: TorchLightColor;
  label: string;
  shortLabel: string;
  hex: string;
  coreHex: string;
  rgb: string;
  r: number;
  g: number;
  b: number;
}

export const TORCH_LIGHT_PRESETS: TorchLightPreset[] = [
  {
    key: 'amber',
    label: 'Feuer (Warm)',
    shortLabel: 'Warm',
    hex: '#F97316',
    coreHex: '#FEF08A',
    rgb: '251, 191, 36',
    r: 251,
    g: 191,
    b: 36,
  },
  {
    key: 'red',
    label: 'Rotes Licht (Blut / Gefahr)',
    shortLabel: 'Rot',
    hex: '#EF4444',
    coreHex: '#FECACA',
    rgb: '239, 68, 68',
    r: 239,
    g: 68,
    b: 68,
  },
  {
    key: 'blue',
    label: 'Blaues Licht (Arkan / Eis)',
    shortLabel: 'Blau',
    hex: '#38BDF8',
    coreHex: '#E0F2FE',
    rgb: '56, 189, 248',
    r: 56,
    g: 189,
    b: 248,
  },
  {
    key: 'purple',
    label: 'Lilafarbenes Licht (Magie)',
    shortLabel: 'Lila',
    hex: '#A855F7',
    coreHex: '#F3E8FF',
    rgb: '168, 85, 247',
    r: 168,
    g: 85,
    b: 247,
  },
  {
    key: 'green',
    label: 'Grünes Licht (Gift / Nekromantie)',
    shortLabel: 'Grün',
    hex: '#22C55E',
    coreHex: '#DCFCE7',
    rgb: '34, 197, 94',
    r: 34,
    g: 197,
    b: 94,
  },
];

export function getTorchLightPreset(color?: TorchLightColor): TorchLightPreset {
  return TORCH_LIGHT_PRESETS.find((p) => p.key === color) ?? TORCH_LIGHT_PRESETS[0];
}

export const LIGHT_OBJECTS = new Set<BattleObjectType>([
  'torch',
  'campfire',
  'brazier',
  'magic_crystal',
  'chandelier',
  'glow_mushroom',
]);

export function isLightSource(obj?: BattleObjectType): boolean {
  return obj ? LIGHT_OBJECTS.has(obj) : false;
}

export interface ObjectCategoryDef {
  category: string;
  label: string;
  items: { key: BattleObjectType; label: string }[];
}

export const CREATOR_OBJECT_CATEGORIES: ObjectCategoryDef[] = [
  {
    category: 'light',
    label: 'Lichtquellen',
    items: [
      { key: 'torch', label: 'Fackel' },
      { key: 'campfire', label: 'Lagerfeuer' },
      { key: 'brazier', label: 'Kohlebecken' },
      { key: 'magic_crystal', label: 'Magischer Kristall' },
      { key: 'chandelier', label: 'Kronleuchter' },
      { key: 'glow_mushroom', label: 'Leuchtpilze' },
    ],
  },
  {
    category: 'furniture',
    label: 'Möbel',
    items: [
      { key: 'table', label: 'Tisch' },
      { key: 'chair', label: 'Stuhl' },
      { key: 'bed', label: 'Bett' },
      { key: 'bookshelf', label: 'Bücherregal' },
      { key: 'wardrobe', label: 'Schrank' },
      { key: 'weapon_rack', label: 'Waffenständer' },
      { key: 'desk', label: 'Schreibtisch' },
      { key: 'throne', label: 'Thron' },
    ],
  },
  {
    category: 'dungeon',
    label: 'Dungeon & Gruft',
    items: [
      { key: 'chest', label: 'Schatzkiste' },
      { key: 'barrel', label: 'Fass' },
      { key: 'pillar', label: 'Säule' },
      { key: 'altar', label: 'Altar' },
      { key: 'coffin', label: 'Sarkophag' },
      { key: 'cage', label: 'Eiserner Käfig' },
    ],
  },
  {
    category: 'stairs',
    label: 'Treppen',
    items: [
      { key: 'stairs_up', label: 'Treppe ↑' },
      { key: 'stairs_down', label: 'Treppe ↓' },
    ],
  },
  {
    category: 'nature',
    label: 'Natur & Gelände',
    items: [
      { key: 'tree', label: 'Baum' },
      { key: 'bush', label: 'Busch' },
      { key: 'boulder', label: 'Felsbrocken' },
      { key: 'well', label: 'Steinbrunnen' },
    ],
  },
  {
    category: 'hazards',
    label: 'Fallen & Gefahren',
    items: [
      { key: 'trap', label: 'Bärenfalle' },
      { key: 'spike_trap', label: 'Stachelfalle' },
      { key: 'magic_glyph', label: 'Magische Glyphe' },
      { key: 'web', label: 'Spinnweben' },
    ],
  },
  {
    category: 'blood',
    label: 'Blut & Knochen',
    items: [
      { key: 'skeleton', label: 'Skelett' },
      { key: 'grave', label: 'Grab' },
      { key: 'gravestone', label: 'Grabstein' },
      { key: 'blood_splatter', label: 'Blutfleck' },
      { key: 'blood_trail', label: 'Blutspur' },
      { key: 'blood_pool', label: 'Blutlache' },
    ],
  },
];

export const CREATOR_OBJECT_TOOLS = CREATOR_OBJECT_CATEGORIES.flatMap((c) => c.items);

export const CREATOR_STRUCTURE_TILES: { key: BattleTile; label: string }[] = [
  { key: 'wall', label: 'Mauer' },
  { key: 'door', label: 'Tür' },
  { key: 'window', label: 'Fenster' },
];

export const CREATOR_WALL_VARIANTS: {
  key: 'wall' | 'wall_wood' | 'wall_cave';
  label: string;
  color: string;
  border: string;
}[] = [
  { key: 'wall', label: 'Steinwand', color: '#272D38', border: '#94A3B8' },
  { key: 'wall_wood', label: 'Holzwand', color: '#6E4726', border: '#B9834E' },
  { key: 'wall_cave', label: 'Cave-Wand', color: '#3F352E', border: '#8C7A6B' },
];

export const CREATOR_EDGE_TOOLS: {
  key: BattleEdgeType;
  label: string;
  color: string;
  border: string;
}[] = [
  { key: 'wall', label: 'Mauer', color: '#272D38', border: '#94A3B8' },
  { key: 'door', label: 'Tür', color: '#8C5E35', border: '#D4A14B' },
  { key: 'window', label: 'Fenster', color: '#38BDF8', border: '#7DD3FC' },
];

export const CREATOR_PAINT_TILES: { key: BattleTile; label: string }[] = [
  ...CREATOR_GROUND_TILES,
  ...CREATOR_STRUCTURE_TILES,
];

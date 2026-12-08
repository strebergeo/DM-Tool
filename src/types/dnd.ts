export type AppSection =
  | 'worldmap'
  | 'battlemap'
  | 'battlemap_creator'
  | 'initiative'
  | 'npc'
  | 'monsters'
  | 'spells'
  | 'party'
  | 'rules';

export interface AbilityScores {
  str: number;
  dex: number;
  con: number;
  int: number;
  wis: number;
  cha: number;
}

export interface MonsterTrait {
  name: string;
  description: string;
}

export interface MonsterAction {
  name: string;
  description: string;
  attackBonus?: number;
  damageDice?: string;
  damageType?: string;
}

export interface Monster {
  id: string;
  name: string;
  subtitle?: string;
  quote?: string;
  size: 'Winzig' | 'Klein' | 'Mittel' | 'Groß' | 'Riesig' | 'Gigantisch';
  type: string;
  alignment: string;
  ac: number;
  acNote?: string;
  hp: number;
  hpFormula: string;
  speed: string;
  abilities: AbilityScores;
  savingThrows?: string;
  skills?: string;
  resistances?: string;
  immunities?: string;
  conditionImmunities?: string;
  senses: string;
  languages: string;
  cr: string;
  xp: number;
  traits: MonsterTrait[];
  actions: MonsterAction[];
  reactions?: MonsterTrait[];
  legendaryActions?: MonsterTrait[];
  tactics?: string;
  behaviorNotes?: string[];
  loot?: string[];
  imageUrl?: string;
  isCustom?: boolean;
}

export type SpellSchool =
  | 'Bannmagie'
  | 'Beschwörung'
  | 'Erkenntnismagie'
  | 'Hervorrufung'
  | 'Illusion'
  | 'Nekromantie'
  | 'Verzauberung'
  | 'Verwandlung';

export interface Spell {
  id: string;
  name: string;
  level: number; // 0 = Zaubertrick
  school: SpellSchool;
  castingTime: string;
  range: string;
  components: string;
  material?: string;
  duration: string;
  concentration: boolean;
  ritual: boolean;
  classes: string[];
  description: string;
  higherLevels?: string;
  diceFormula?: string;
  isCustom?: boolean;
}

export interface ClassResource {
  id: string;
  name: string;
  current: number;
  max: number;
}

export interface SpellSlotLevel {
  level: number;
  current: number;
  max: number;
  isPact?: boolean;
}

export interface CharacterClassEntry {
  className: string;
  level: number;
  subclass?: string;
}

export interface PlayerCharacter {
  id: string;
  name: string;
  playerName: string;
  race: string;
  customRaceVision?: string;
  customRaceTraits?: string;
  className: string;
  subclass?: string;
  level: number;
  classes?: CharacterClassEntry[];
  background: string;
  ac: number;
  maxHp: number;
  currentHp: number;
  tempHp: number;
  initiativeBonus: number;
  speed: string;
  proficiencyBonus: number;
  abilities: AbilityScores;
  savingThrows: string;
  proficiencies?: string;
  hitDie?: string;
  passivePerception: number;
  passiveInvestigation: number;
  passiveInsight: number;
  languages: string;
  resources: ClassResource[];
  spellSlots: SpellSlotLevel[];
  equipment: string;
  notes: string;
  conditions: string[];
  tokenColor: string;
}

export interface NPC {
  id: string;
  name: string;
  titleRole: string;
  race: string;
  gender: string;
  age: string;
  alignment: string;
  stature: string;
  skinTone: string;
  hair: string;
  eyes: string;
  clothing: string;
  distinctiveFeature: string;
  moodPose: string;
  background: string;
  personalityTrait: string;
  ideal: string;
  bond: string;
  flaw: string;
  secret: string;
  speechStyle: string;
  locationMet: string;
  artStyle: string;
  imagePrompt: string;
  dialogueHook?: string;
  roleplayTip?: string;
  imageUrl?: string;
  notes?: string;
  createdAt: string;
}

export interface ActiveCondition {
  name: string;
  rounds: number | null; // null = unbegrenzt
}

export interface Combatant {
  id: string;
  name: string;
  kind: 'player' | 'monster' | 'npc' | 'lair';
  initiative: number;
  initBonus: number;
  ac: number;
  currentHp: number;
  maxHp: number;
  tempHp: number;
  conditions: ActiveCondition[];
  concentrationSpell?: string;
  deathSaves?: { successes: number; failures: number };
  sourceId?: string;
  notes?: string;
}

export type WorldTerrain =
  | 'deep_water'
  | 'shallow_water'
  | 'coast'
  | 'plains'
  | 'forest'
  | 'hills'
  | 'mountains'
  | 'swamp'
  | 'desert'
  | 'tundra'
  | 'volcanic';

export type PoiKind =
  | 'city'
  | 'village'
  | 'fortress'
  | 'ruin'
  | 'dungeon'
  | 'port'
  | 'tavern'
  | 'tower'
  | 'camp'
  | 'danger';

export interface WorldPoi {
  id: string;
  x: number;
  y: number;
  kind: PoiKind;
  label: string;
  note?: string;
}

export interface WorldPath {
  id: string;
  kind: 'road' | 'trail' | 'river';
  points: { x: number; y: number }[];
}

export interface WorldMapState {
  id: string;
  name: string;
  cols: number;
  rows: number;
  showGrid: boolean;
  terrain: WorldTerrain[];
  pois: WorldPoi[];
  paths: WorldPath[];
}

export type BattleTile =
  | 'empty'
  | 'stone'
  | 'wood'
  | 'grass'
  | 'water'
  | 'lava'
  | 'wall'
  | 'door'
  | 'window'
  | 'pillar'
  | 'difficult'
  | 'void';

export interface BattleToken {
  id: string;
  name: string;
  shortLabel: string;
  kind: 'player' | 'monster' | 'npc';
  x: number;
  y: number;
  size: 1 | 2 | 3 | 4;
  color: string;
  currentHp: number;
  maxHp: number;
  ac: number;
  conditions: string[];
  sourceId?: string;
  imageUrl?: string;
  initiative?: number;
  initBonus?: number;
  speed?: string;
  vision?: string;
  deathSaves?: { successes: number; failures: number };
  damageStage?: 0 | 1 | 2 | 3 | 4;
}

export type BattleEdgeType = 'wall' | 'wall_wood' | 'wall_cave' | 'door' | 'window';

export type BattleObjectType =
  | 'torch'
  | 'campfire'
  | 'brazier'
  | 'magic_crystal'
  | 'chandelier'
  | 'chest'
  | 'barrel'
  | 'table'
  | 'chair'
  | 'bed'
  | 'bookshelf'
  | 'wardrobe'
  | 'weapon_rack'
  | 'desk'
  | 'throne'
  | 'pillar'
  | 'altar'
  | 'coffin'
  | 'cage'
  | 'tree'
  | 'bush'
  | 'boulder'
  | 'glow_mushroom'
  | 'well'
  | 'trap'
  | 'spike_trap'
  | 'magic_glyph'
  | 'web'
  | 'stairs_up'
  | 'stairs_down'
  | 'skeleton'
  | 'grave'
  | 'gravestone'
  | 'blood_splatter'
  | 'blood_trail'
  | 'blood_pool';

export type TorchLightColor = 'amber' | 'red' | 'blue' | 'purple' | 'green';

export interface BattleMapFloor {
  id: string;
  level: number;
  name: string;
  tiles: BattleTile[];
  fog: boolean[];
  tokens: BattleToken[];
  openDoors?: number[];
  edges?: Record<string, BattleEdgeType>;
  openEdgeDoors?: string[];
  tileColors?: Record<string, string>;
  objects?: Record<string, BattleObjectType>;
  torchColors?: Record<string, TorchLightColor>;
  activeTurnTokenId?: string | null;
  startPosition?: { x: number; y: number };
}

export interface BattleMapState {
  id: string;
  name: string;
  cols: number;
  rows: number;
  tiles: BattleTile[];
  fog: boolean[];
  tokens: BattleToken[];
  combatRound?: number;
  activeTurnTokenId?: string | null;
  openDoors?: number[];
  edges?: Record<string, BattleEdgeType>;
  openEdgeDoors?: string[];
  tileColors?: Record<string, string>;
  objects?: Record<string, BattleObjectType>;
  torchColors?: Record<string, TorchLightColor>;
  floors?: BattleMapFloor[];
  activeFloorId?: string;
  isStandard?: boolean;
  standardKind?: 'stone' | 'wood' | 'grass';
  startPosition?: { x: number; y: number };
}

export interface DiceRollEntry {
  id: string;
  label: string;
  formula: string;
  rolls: number[];
  modifier: number;
  total: number;
  mode: 'normal' | 'advantage' | 'disadvantage';
  timestamp: string;
}

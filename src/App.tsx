import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  Dices,
  Download,
  FolderPlus,
  Grid3X3,
  Layers,
  Pencil,
  PencilRuler,
  Plus,
  Power,
  Skull,
  Sparkles,
  Swords,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  AppSection,
  BattleMapState,
  BattleToken,
  Combatant,
  DiceRollEntry,
  Monster,
  NPC,
  PlayerCharacter,
  Spell,
  WorldMapState,
} from './types/dnd';
import { INITIAL_MONSTERS } from './data/monsters';
import { INITIAL_SPELLS } from './data/spells';
import { INITIAL_NPCS } from './data/npcTables';
import { INITIAL_PARTY } from './data/partyPresets';
import {
  createEmptyBattleMap,
  createStandardBattleMaps,
  ensureStandardBattleMaps,
  generateProceduralWorldMap,
  isCreatorListed,
  isPlayListed,
  isStandardBattleMap,
  MAX_CUSTOM_BATTLEMAP_SIZE,
} from './data/mapPresets';
import { useLocalStorage } from './hooks/useLocalStorage';
import { createId, rollD20 } from './utils/dice';
import {
  getMonsterVision,
  getNextMonsterNumber,
  getPlayerVision,
} from './utils/tokenStats';
import { WorldMapEditor } from './components/WorldMapEditor';
import { BattlemapCreator } from './components/BattlemapCreator';
import { BattlemapPlay } from './components/BattlemapPlay';
import { InitiativeTracker } from './components/InitiativeTracker';
import { NpcGenerator } from './components/NpcGenerator';
import { MonsterBestiary } from './components/MonsterBestiary';
import { SpellbookView } from './components/SpellbookView';
import { PartyView } from './components/PartyView';
import { RulesReference } from './components/RulesReference';
import { DiceTrayDrawer } from './components/DiceTrayDrawer';
import { PlayerBattlemapView } from './components/PlayerBattlemapView';
import { computeDamageStage } from './components/TokenDamageCracks';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';

export interface Campaign {
  id: string;
  name: string;
  worldMaps: WorldMapState[];
  activeWorldMapId: string;
  battlemaps: BattleMapState[];
  activeBattlemapId: string;
  party: PlayerCharacter[];
  combatState: {
    combatants: Combatant[];
    round: number;
    activeTurnIndex: number;
  };
  npcs: NPC[];
  monsters: Monster[];
  spells: Spell[];
}

const DEFAULT_CAMPAIGN_ID = 'camp_default_1';

const INITIAL_CAMPAIGNS: Campaign[] = [
  {
    id: DEFAULT_CAMPAIGN_ID,
    name: 'Hauptkampagne: Nebelmark',
    worldMaps: [generateProceduralWorldMap('Nebelmark-Küste', 36, 24, 173201)],
    activeWorldMapId: 'wmap_173201',
    battlemaps: createStandardBattleMaps(true),
    activeBattlemapId: 'bmap_std_stone',
    party: INITIAL_PARTY,
    combatState: { combatants: [], round: 1, activeTurnIndex: 0 },
    npcs: INITIAL_NPCS,
    monsters: INITIAL_MONSTERS,
    spells: INITIAL_SPELLS,
  },
];

const NAV_ITEMS: { id: AppSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'worldmap', label: 'Karteneditor', icon: Compass },
  { id: 'battlemap', label: 'Battlemap', icon: Grid3X3 },
  { id: 'battlemap_creator', label: 'Map-Creator', icon: PencilRuler },
  { id: 'initiative', label: 'Initiative', icon: Swords },
  { id: 'npc', label: 'NSC-Schmiede', icon: UserPlus },
  { id: 'monsters', label: 'Monsterkarten', icon: Skull },
  { id: 'spells', label: 'Zauberbuch', icon: Sparkles },
  { id: 'party', label: 'Spieler-Details', icon: Users },
  { id: 'rules', label: 'Regelwerk', icon: BookOpen },
];

export default function App() {
  const isPlayerMonitor =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('view') === 'player-battlemap';

  if (isPlayerMonitor) {
    return <PlayerBattlemapView />;
  }

  return <DmWorkbench />;
}

function DmWorkbench() {
  const [section, setSection] = useLocalStorage<AppSection>('dm_active_section', 'battlemap');

  // Campaigns Management State
  const [campaigns, setCampaigns] = useLocalStorage<Campaign[]>('dm_campaigns_list_v1', INITIAL_CAMPAIGNS);
  const [activeCampaignId, setActiveCampaignId] = useLocalStorage<string>(
    'dm_active_campaign_id',
    DEFAULT_CAMPAIGN_ID
  );
  const [campaignDropdownOpen, setCampaignDropdownOpen] = useState(false);
  const [newCampaignModalOpen, setNewCampaignModalOpen] = useState(false);
  const [newCampaignName, setNewCampaignName] = useState('');
  const [editingCampId, setEditingCampId] = useState<string | null>(null);
  const [editingCampName, setEditingCampName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [creatorDrafts, setCreatorDrafts] = useState<Record<string, BattleMapState>>({});
  // Neue Karte im Creator: existiert nur hier im Speicher, bis sie erfolgreich gespeichert wurde
  const [newMap, setNewMap] = useState<BattleMapState | null>(null);
  const [appEnded, setAppEnded] = useState(false);
  // Beenden-Knopf gibt es nur in der exe (läuft über http), nicht in einer direkt geöffneten HTML-Datei
  const canQuit = typeof window !== 'undefined' && window.location.protocol.startsWith('http') && window.location.hostname === '127.0.0.1';
  const quitApp = async () => {
    const hasUnsaved = Object.keys(creatorDrafts).length > 0;
    if (hasUnsaved && !window.confirm('Es gibt ungespeicherte Änderungen im Map-Creator. Trotzdem beenden?')) return;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel('meisterschirm_battlemap_sync');
        ch.postMessage({ type: 'APP_QUIT' });
        ch.close();
      }
      await fetch('/__quit', { method: 'POST', headers: { 'X-Meisterschirm-Quit': '1' } });
    } catch {
      // Server evtl. schon weg – trotzdem als beendet anzeigen
    }
    setAppEnded(true);
    window.close();
  };
  const [creatorMapId, setCreatorMapId] = useState<string>('');

  const startRenameCamp = (camp: Campaign, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingCampId(camp.id);
    setEditingCampName(camp.name);
  };

  const saveRenameCamp = (campId: string, e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation();
    const trimmed = editingCampName.trim();
    if (trimmed) {
      setCampaigns(prev => prev.map(c => c.id === campId ? { ...c, name: trimmed } : c));
      showNotice(`Kampagne in „${trimmed}“ umbenannt.`);
    }
    setEditingCampId(null);
  };

  const exportCampaign = (camp: Campaign, e: React.MouseEvent) => {
    e.stopPropagation();
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(camp, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `${camp.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_dnd_campaign.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showNotice(`Kampagne „${camp.name}“ exportiert.`);
  };

  const handleImportCampaign = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (!json.id || !json.name || !Array.isArray(json.battlemaps)) {
          throw new Error('Ungültiges Kampagnen-Format');
        }
        let importedCamp = json as Campaign;
        if (campaigns.some(c => c.id === importedCamp.id)) {
          importedCamp = { ...importedCamp, id: createId('camp'), name: `${importedCamp.name} (Import)` };
        }
        setCampaigns(prev => [...prev, importedCamp]);
        setActiveCampaignId(importedCamp.id);
        setCampaignDropdownOpen(false);
        showNotice(`Kampagne „${importedCamp.name}“ erfolgreich importiert.`);
      } catch (err) {
        showNotice('Fehler beim Importieren der Kampagne (ungültige JSON-Datei).');
      }
      if (e.target) e.target.value = '';
    };
    reader.readAsText(file);
  };

  // Upgrade untouched legacy placeholder map and ensure all campaigns always have the 3 standard maps
  useEffect(() => {
    setCampaigns((prev) => {
      let changed = false;
      const next = prev.map((camp) => {
        if (camp.battlemaps.length === 1) {
          const m = camp.battlemaps[0];
          const isUntouchedLegacy =
            m.name === 'Schlossruine' &&
            m.tiles.every((t) => t === 'empty') &&
            Object.keys(m.edges ?? {}).length === 0 &&
            Object.keys(m.objects ?? {}).length === 0 &&
            Object.keys(m.tileColors ?? {}).length === 0 &&
            m.tokens.every((tok) => tok.kind === 'player');
          if (isUntouchedLegacy) {
            changed = true;
            const std = createStandardBattleMaps(camp.id === DEFAULT_CAMPAIGN_ID);
            return {
              ...camp,
              battlemaps: std,
              activeBattlemapId: std[0].id,
            };
          }
        }

        const ensured = ensureStandardBattleMaps(
          camp.battlemaps,
          camp.id === DEFAULT_CAMPAIGN_ID
        );
        if (ensured.changed) {
          changed = true;
          return {
            ...camp,
            battlemaps: ensured.maps,
            activeBattlemapId: camp.activeBattlemapId || ensured.maps[0]?.id || '',
          };
        }
        return camp;
      });
      return changed ? next : prev;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeCampaign =
    campaigns.find((c) => c.id === activeCampaignId) ?? campaigns[0] ?? INITIAL_CAMPAIGNS[0];

  const updateActiveCampaign = (patch: Partial<Campaign>) => {
    setCampaigns((prev) =>
      prev.map((c) => (c.id === activeCampaign.id ? { ...c, ...patch } : c))
    );
  };

  const worldMaps = activeCampaign.worldMaps;
  const activeWorldMapId = activeCampaign.activeWorldMapId;
  const battlemaps = activeCampaign.battlemaps;
  const activeBattlemapId = activeCampaign.activeBattlemapId || battlemaps[0]?.id || '';
  const party = activeCampaign.party;
  const combatState = activeCampaign.combatState;
  const npcs = activeCampaign.npcs;
  const monsters = activeCampaign.monsters;
  const spells = activeCampaign.spells;

  const playableMaps = battlemaps.filter(isPlayListed);
  const creatorMaps = battlemaps.filter(isCreatorListed);
  const activeBattlemap =
    playableMaps.find((m) => m.id === activeBattlemapId) ??
    playableMaps[0] ??
    battlemaps[0] ??
    createEmptyBattleMap('Standard');

  const resolvedCreatorId =
    newMap && creatorMapId === newMap.id
      ? newMap.id
      : creatorMaps.some((m) => m.id === creatorMapId)
        ? creatorMapId
        : (creatorMaps[0]?.id ?? newMap?.id ?? '');

  // Gibt es keine eigene Karte, startet der Creator automatisch mit einer neuen (ungespeicherten) Karte
  useEffect(() => {
    if (section !== 'battlemap_creator') return;
    if (creatorMaps.length === 0 && !newMap) {
      const fresh = createEmptyBattleMap('Neue Battlemap', MAX_CUSTOM_BATTLEMAP_SIZE, MAX_CUSTOM_BATTLEMAP_SIZE);
      setNewMap(fresh);
      setCreatorMapId(fresh.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section, creatorMaps.length, newMap]);

  // Kampagnenwechsel: ungespeicherte neue Karte und Auswahl zurücksetzen
  const lastCampaignRef = useRef(activeCampaignId);
  useEffect(() => {
    if (lastCampaignRef.current === activeCampaignId) return;
    lastCampaignRef.current = activeCampaignId;
    setNewMap(null);
    setCreatorMapId('');
    setCreatorDrafts({});
  }, [activeCampaignId]);

  // Sync purely visual map data + player sight radius (no HP, AC, Initiative, Speed, or monster stats) to 2nd monitor
  useEffect(() => {
    if (!activeBattlemap) return;
    const playerSafeMap: BattleMapState = {
      id: activeBattlemap.id,
      name: activeBattlemap.name,
      cols: activeBattlemap.cols,
      rows: activeBattlemap.rows,
      tiles: activeBattlemap.tiles,
      fog: activeBattlemap.fog,
      openDoors: activeBattlemap.openDoors,
      edges: activeBattlemap.edges,
      openEdgeDoors: activeBattlemap.openEdgeDoors,
      tileColors: activeBattlemap.tileColors,
      objects: activeBattlemap.objects,
      torchColors: activeBattlemap.torchColors,
      startPosition: activeBattlemap.startPosition,
      tokens: activeBattlemap.tokens.map((t) => {
        const linkedPc =
          t.kind === 'player' && t.sourceId
            ? party.find((p) => p.id === t.sourceId)
            : undefined;
        return {
          id: t.id,
          name: t.name,
          shortLabel: t.shortLabel,
          kind: t.kind,
          x: t.x,
          y: t.y,
          size: t.size,
          color: t.color,
          currentHp: 0,
          maxHp: 0,
          ac: 0,
          conditions: [],
          imageUrl: t.imageUrl,
          vision:
            t.kind === 'player'
              ? t.vision || (linkedPc ? getPlayerVision(linkedPc) : 'Normal (18 m)')
              : undefined,
          damageStage: computeDamageStage(t.currentHp, t.maxHp),
        };
      }),
    };
    try {
      window.localStorage.setItem('dm_battlemap', JSON.stringify(playerSafeMap));
    } catch {
      // Ignore quota errors
    }
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel('meisterschirm_battlemap_sync');
    channel.postMessage({ type: 'BATTLEMAP_SYNC', battlemap: playerSafeMap });
    return () => channel.close();
  }, [activeBattlemap, party]);

  const [rollHistory, setRollHistory] = useState<DiceRollEntry[]>([]);
  const [diceOpen, setDiceOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const addRollLog = (label: string, formula: string, total: number, rolls: number[]) => {
    setRollHistory((prev) => [
      {
        id: createId('roll'),
        label,
        formula,
        rolls,
        modifier: 0,
        total,
        mode: 'normal',
        timestamp: new Date().toLocaleTimeString('de-DE', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      },
      ...prev.slice(0, 39),
    ]);
  };

  const sendMonsterToInitiative = (mon: Monster) => {
    const dexMod = Math.floor((mon.abilities.dex - 10) / 2);
    const existingCount = combatState.combatants.filter((c) => c.sourceId === mon.id).length;
    const entry: Combatant = {
      id: createId('cmb'),
      name: existingCount === 0 ? mon.name : `${mon.name} ${existingCount + 1}`,
      kind: 'monster',
      initiative: rollD20(dexMod).total,
      initBonus: dexMod,
      ac: mon.ac,
      currentHp: mon.hp,
      maxHp: mon.hp,
      tempHp: 0,
      conditions: [],
      sourceId: mon.id,
    };
    updateActiveCampaign({
      combatState: {
        ...combatState,
        combatants: [...combatState.combatants, entry],
      },
    });
    showNotice(`${entry.name} (Ini ${entry.initiative}) zum Initiativetracker hinzugefügt.`);
  };

  const placeMonsterOnBattlemap = (mon: Monster) => {
    const sizeMap: Record<Monster['size'], 1 | 2 | 3 | 4> = {
      Winzig: 1,
      Klein: 1,
      Mittel: 1,
      Groß: 2,
      Riesig: 3,
      Gigantisch: 4,
    };
    const monsterNumber = getNextMonsterNumber(activeBattlemap.tokens, mon);
    const shortLabel = mon.name
      .split(/[\s-]+/)
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

    const dexMod = Math.floor((mon.abilities.dex - 10) / 2);
    const rolledInit = rollD20(dexMod).total;

    const token: BattleToken = {
      id: createId('tok'),
      name: `${mon.name} ${monsterNumber}`,
      shortLabel: `${shortLabel}${monsterNumber}`,
      kind: 'monster',
      x: Math.min(activeBattlemap.cols - (sizeMap[mon.size] ?? 1), 10),
      y: Math.min(activeBattlemap.rows - (sizeMap[mon.size] ?? 1), 5),
      size: sizeMap[mon.size] ?? 1,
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
    const updatedMaps = battlemaps.map((m) =>
      m.id === activeBattlemap.id ? { ...m, tokens: [...m.tokens, token] } : m
    );
    updateActiveCampaign({ battlemaps: updatedMaps });
    setSection('battlemap');
    showNotice(`${token.name} (Ini ${rolledInit}) auf der Battlemap platziert.`);
  };

  const sendNpcToInitiative = (npc: NPC) => {
    const entry: Combatant = {
      id: createId('cmb'),
      name: npc.name,
      kind: 'npc',
      initiative: rollD20(1).total,
      initBonus: 1,
      ac: 12,
      currentHp: 18,
      maxHp: 18,
      tempHp: 0,
      conditions: [],
      sourceId: npc.id,
    };
    updateActiveCampaign({
      combatState: {
        ...combatState,
        combatants: [...combatState.combatants, entry],
      },
    });
    showNotice(`${npc.name} zum Initiativetracker hinzugefügt.`);
  };

  const createNewCampaign = () => {
    const name = newCampaignName.trim() || `Kampagne ${campaigns.length + 1}`;
    const newCamp: Campaign = {
      id: createId('camp'),
      name,
      worldMaps: [generateProceduralWorldMap(`${name} - Welt`, 36, 24, Date.now())],
      activeWorldMapId: '',
      battlemaps: createStandardBattleMaps(false),
      activeBattlemapId: '',
      party: INITIAL_PARTY,
      combatState: { combatants: [], round: 1, activeTurnIndex: 0 },
      npcs: INITIAL_NPCS,
      monsters: INITIAL_MONSTERS,
      spells: INITIAL_SPELLS,
    };
    newCamp.activeWorldMapId = newCamp.worldMaps[0].id;
    newCamp.activeBattlemapId = newCamp.battlemaps[0].id;

    setCampaigns((prev) => [...prev, newCamp]);
    setActiveCampaignId(newCamp.id);
    setNewCampaignName('');
    setNewCampaignModalOpen(false);
    setCampaignDropdownOpen(false);
    showNotice(`Kampagne „${name}“ gestartet.`);
  };

  const deleteCampaign = (campId: string) => {
    if (campaigns.length <= 1) {
      showNotice('Die letzte verbleibende Kampagne kann nicht gelöscht werden.');
      return;
    }
    const remaining = campaigns.filter((c) => c.id !== campId);
    setCampaigns(remaining);
    if (activeCampaignId === campId) {
      setActiveCampaignId(remaining[0].id);
    }
    setCampaignDropdownOpen(false);
    showNotice('Kampagne gelöscht.');
  };

  const activeNav = NAV_ITEMS.find((n) => n.id === section) ?? NAV_ITEMS[0];

  return (
    <div className="flex min-h-screen flex-col bg-[#0D1015] text-[#ECEEF2]">
      {/* Top Bar: Campaign Switcher & Global Dice Tray */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-6 border-b border-slate-800 bg-[#0D1015]/95 px-6 py-3.5 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setSection('battlemap');
            }}
            className="font-display text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Dungeon Tool
          </a>
          <span className="shrink-0 text-[10px] text-slate-600" title="Build-Stand dieser Version">
            Build {__BUILD_ID__}
          </span>

          <div className="relative">
            <button
              type="button"
              onClick={() => setCampaignDropdownOpen((prev) => !prev)}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-700 bg-[#161B22] px-3 text-xs font-semibold text-slate-100 hover:border-[#D4A14B]"
            >
              <Layers className="h-3.5 w-3.5 text-[#D4A14B]" />
              <span className="max-w-[180px] truncate">{activeCampaign.name}</span>
              <ChevronDown className="h-3 w-3 text-slate-400" />
            </button>

            {campaignDropdownOpen && (
              <div
                className="absolute left-0 top-full z-50 mt-1.5 w-72 rounded-xl border border-slate-700 bg-[#161B22] p-2 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="mb-2 px-2.foss py-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                  Kampagnen-Auswahl
                </div>
                <div className="flex max-h-60 flex-col gap-1 overflow-y-auto">
                  {campaigns.map((camp) => {
                    const isActive = camp.id === activeCampaign.id;
                    const isEditing = editingCampId === camp.id;
                    return (
                      <div
                        key={camp.id}
                        onClick={() => {
                          if (!isEditing) {
                            setActiveCampaignId(camp.id);
                            setCampaignDropdownOpen(false);
                          }
                        }}
                        className={`group flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-xs transition-colors ${
                          isActive
                            ? 'bg-[#D4A14B]/15 font-semibold text-[#F5D08A] ring-1 ring-[#D4A14B]/40'
                            : 'text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        {isEditing ? (
                          <div className="flex flex-1 items-center gap-1.5 pr-1" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="text"
                              autoFocus
                              value={editingCampName}
                              onChange={(e) => setEditingCampName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') saveRenameCamp(camp.id, e);
                                if (e.key === 'Escape') setEditingCampId(null);
                              }}
                              className="h-7 w-full rounded border border-slate-600 bg-[#0D1015] px-2 text-xs text-white focus:border-[#D4A14B] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={(e) => saveRenameCamp(camp.id, e)}
                              className="text-emerald-400 hover:text-emerald-300"
                              title="Speichern"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); setEditingCampId(null); }}
                              className="text-slate-400 hover:text-slate-200"
                              title="Abbrechen"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="flex min-w-0 items-center gap-2">
                              <span className="h-2 w-2 rounded-full bg-[#D4A14B]" />
                              <span className="truncate">{camp.name}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={(e) => startRenameCamp(camp, e)}
                                className="text-slate-400 hover:text-[#D4A14B]"
                                title="Kampagne umbenennen"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => exportCampaign(camp, e)}
                                className="text-slate-400 hover:text-sky-400"
                                title="Kampagne exportieren (JSON)"
                              >
                                <Download className="h-3.5 w-3.5" />
                              </button>
                              {campaigns.length > 1 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    deleteCampaign(camp.id);
                                  }}
                                  className="text-slate-400 hover:text-red-400"
                                  title="Kampagne löschen"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-2 flex flex-col gap-2 border-t border-slate-800 pt-2">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCampaignDropdownOpen(false);
                        setNewCampaignModalOpen(true);
                      }}
                      className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#D4A14B] text-xs font-semibold text-[#0D1015] hover:bg-[#E0B15E]"
                    >
                      <FolderPlus className="h-3.5 w-3.5" />
                      Neue Kampagne
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-[#0D1015] text-xs font-semibold text-slate-200 hover:border-slate-500 hover:text-white"
                      title="Kampagne aus JSON-Datei importieren"
                    >
                      <Upload className="h-3.5 w-3.5 text-[#D4A14B]" />
                      Importieren
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCampaignDropdownOpen(false);
                      quitApp();
                    }}
                    className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-red-900/60 bg-red-950/40 text-xs font-semibold text-red-200 hover:bg-red-900/60 hover:text-white transition-colors"
                    title="Programm komplett beenden (verhindert Taskmanager-Hänger)"
                  >
                    <Power className="h-3.5 w-3.5 text-red-400" />
                    Meisterschirm beenden
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json"
                    onChange={handleImportCampaign}
                    className="hidden"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div className="lg:hidden">
            <PWAInstallButton />
          </div>
          <button
            type="button"
            onClick={() => setDiceOpen(true)}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#D4A14B] px-4 text-xs font-semibold text-[#0D1015] transition-colors hover:bg-[#E0B15E] whitespace-nowrap shrink-0"
          >
            <Dices className="h-4 w-4" />
            Würfeln
          </button>
          {canQuit && (
            <button
              type="button"
              onClick={quitApp}
              title="Meisterschirm komplett beenden"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-700 bg-[#161B22] px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-red-700 hover:text-red-300 whitespace-nowrap shrink-0"
            >
              <Power className="h-4 w-4" />
              Beenden
            </button>
          )}
        </div>
      </header>

      {appEnded && (
        <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center gap-3 bg-[#0D1015] text-center">
          <Power className="h-10 w-10 text-[#D4A14B]" />
          <p className="font-display text-xl font-semibold text-white">Meisterschirm wurde beendet</p>
          <p className="text-sm text-slate-400">Du kannst dieses Fenster jetzt schließen. Deine Daten sind gespeichert.</p>
        </div>
      )}

      {/* Main Workspace Shell */}
      <div className="flex flex-1 flex-col lg:flex-row">
        {/* Left Navigation Sidebar */}
        <aside className="flex w-full shrink-0 flex-col justify-between border-b border-slate-800 bg-[#11151C] p-4 lg:w-60 lg:border-b-0 lg:border-r">
          <div className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex h-10 items-center gap-2.5 rounded-lg px-3 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#1C222B] text-[#F5D08A] ring-1 ring-[#D4A14B]/40'
                      : 'text-slate-400 hover:bg-[#161B22] hover:text-slate-100'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#D4A14B]' : ''}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 hidden border-t border-slate-800 pt-4 lg:flex lg:flex-col lg:gap-2">
            <div className="text-xs text-slate-400">
              Aktive Kampagne: <strong className="text-slate-200">{activeCampaign.name}</strong>
            </div>
            <button
              type="button"
              onClick={() => setNewCampaignModalOpen(true)}
              className="inline-flex h-8 w-full items-center justify-center gap-1 rounded-lg border border-slate-700 bg-[#0D1015] text-xs text-slate-300 hover:border-slate-500 hover:text-white"
            >
              <Plus className="h-3.5 w-3.5 text-[#D4A14B]" />
              Neue Kampagne
            </button>
            <PWAInstallButton fullWidth />
          </div>
        </aside>

        {/* Active Module Viewport */}
        <main className="min-w-0 flex-1 p-5 lg:p-7">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <div className="mb-1 text-xs text-slate-400">
                Kampagne: <span className="font-medium text-[#D4A14B]">{activeCampaign.name}</span>
              </div>
              <h1 className="font-display text-2xl font-semibold tracking-tight text-white">
                {activeNav.label}
              </h1>
            </div>
            {toastMessage && (
              <div className="rounded-lg border border-[#D4A14B]/50 bg-[#D4A14B]/15 px-3 py-1.5 text-xs font-medium text-[#F5D08A]">
                {toastMessage}
              </div>
            )}
          </div>

          {section === 'worldmap' && (
            <WorldMapEditor
              maps={worldMaps}
              activeMapId={activeWorldMapId}
              onSelectMap={(id) => updateActiveCampaign({ activeWorldMapId: id })}
              onUpdateMap={(updated) =>
                updateActiveCampaign({
                  worldMaps: worldMaps.map((m) => (m.id === updated.id ? updated : m)),
                })
              }
              onCreateMap={(created) => {
                updateActiveCampaign({
                  worldMaps: [...worldMaps, created],
                  activeWorldMapId: created.id,
                });
              }}
              onDeleteMap={(id) => {
                const remaining = worldMaps.filter((m) => m.id !== id);
                updateActiveCampaign({
                  worldMaps: remaining,
                  activeWorldMapId: remaining[0]?.id ?? '',
                });
              }}
            />
          )}

          {section === 'battlemap' && activeBattlemap && (
            <BattlemapPlay
              battlemaps={playableMaps}
              activeBattlemapId={activeBattlemap.id}
              onSelectBattlemap={(id) => updateActiveCampaign({ activeBattlemapId: id })}
              onUpdateBattlemap={(updated) =>
                updateActiveCampaign({
                  battlemaps: battlemaps.map((m) => (m.id === updated.id ? updated : m)),
                })
              }
              onOpenCreator={() => setSection('battlemap_creator')}
              party={party}
              monsters={monsters}
            />
          )}

          {section === 'battlemap_creator' && resolvedCreatorId && (
            <BattlemapCreator
              battlemaps={creatorMaps}
              newMap={newMap ?? undefined}
              activeBattlemapId={resolvedCreatorId}
              draftMap={creatorDrafts[resolvedCreatorId]}
              onUpdateDraft={(nextDraft) =>
                setCreatorDrafts((prev) => ({
                  ...prev,
                  [resolvedCreatorId]: nextDraft,
                }))
              }
              onDiscardDraft={() =>
                setCreatorDrafts((prev) => {
                  const next = { ...prev };
                  delete next[resolvedCreatorId];
                  return next;
                })
              }
              onSelectBattlemap={(id) => {
                if (newMap && id !== newMap.id) {
                  const hasWork = Boolean(creatorDrafts[newMap.id]);
                  if (
                    hasWork &&
                    !window.confirm('Die neue Karte ist noch nicht gespeichert und geht verloren. Trotzdem wechseln?')
                  ) {
                    return;
                  }
                  setCreatorDrafts((prev) => {
                    const next = { ...prev };
                    delete next[newMap.id];
                    return next;
                  });
                  setNewMap(null);
                }
                setCreatorMapId(id);
              }}
              onUpdateBattlemap={(updated) => {
                if (newMap && updated.id === newMap.id) {
                  // Erstes erfolgreiches Speichern: Karte erscheint ab jetzt in der Liste
                  updateActiveCampaign({ battlemaps: [...battlemaps, updated] });
                  setNewMap(null);
                } else {
                  updateActiveCampaign({
                    battlemaps: battlemaps.map((m) => (m.id === updated.id ? updated : m)),
                  });
                }
                setCreatorMapId(updated.id);
                setCreatorDrafts((prev) => {
                  const next = { ...prev };
                  delete next[updated.id];
                  return next;
                });
                showNotice(`Karte „${updated.name}“ gespeichert und in die Battlemap-Liste übernommen.`);
              }}
              onCreateBattlemap={(created) => {
                if (newMap && creatorDrafts[newMap.id]) {
                  if (!window.confirm('Die aktuelle neue Karte ist noch nicht gespeichert und geht verloren. Trotzdem eine neue anlegen?')) {
                    return;
                  }
                }
                setCreatorDrafts((prev) => {
                  const next = { ...prev };
                  if (newMap) delete next[newMap.id];
                  return next;
                });
                setNewMap(created);
                setCreatorMapId(created.id);
              }}
              onSaveAsBattlemap={(copy) => {
                updateActiveCampaign({ battlemaps: [...battlemaps, copy] });
                setCreatorMapId(copy.id);
                showNotice(`Battlemap als „${copy.name}“ gespeichert.`);
              }}
              onDeleteBattlemap={(id) => {
                const target = battlemaps.find((m) => m.id === id);
                if (!target || isStandardBattleMap(target)) {
                  showNotice('Standard-Karten können nicht gelöscht werden.');
                  return;
                }
                const remaining = battlemaps.filter((m) => m.id !== id);
                updateActiveCampaign({
                  battlemaps: remaining,
                  activeBattlemapId:
                    activeBattlemapId === id ? (remaining[0]?.id ?? '') : activeBattlemapId,
                });
                setCreatorMapId('');
                setCreatorDrafts((prev) => {
                  const next = { ...prev };
                  delete next[id];
                  return next;
                });
              }}
              onOpenInPlayMode={() => {
                if (newMap && resolvedCreatorId === newMap.id) {
                  showNotice('Bitte die Karte zuerst speichern, danach kann sie bespielt werden.');
                  return;
                }
                updateActiveCampaign({ activeBattlemapId: resolvedCreatorId });
                setSection('battlemap');
              }}
            />
          )}

          {section === 'initiative' && (
            <InitiativeTracker
              combatants={combatState.combatants}
              round={combatState.round}
              activeTurnIndex={combatState.activeTurnIndex}
              onUpdateState={(combatants, round, activeTurnIndex) =>
                updateActiveCampaign({
                  combatState: { combatants, round, activeTurnIndex },
                })
              }
              party={party}
              monsters={monsters}
            />
          )}

          {section === 'npc' && (
            <NpcGenerator
              npcs={npcs}
              onSaveNpc={(npc) => {
                const exists = npcs.some((n) => n.id === npc.id);
                const nextNpcs = exists
                  ? npcs.map((n) => (n.id === npc.id ? npc : n))
                  : [npc, ...npcs];
                updateActiveCampaign({ npcs: nextNpcs });
              }}
              onDeleteNpc={(id) =>
                updateActiveCampaign({ npcs: npcs.filter((n) => n.id !== id) })
              }
              onSendNpcToInitiative={sendNpcToInitiative}
            />
          )}

          {section === 'monsters' && (
            <MonsterBestiary
              monsters={monsters}
              onSaveMonster={(mon) => {
                const exists = monsters.some((m) => m.id === mon.id);
                const nextMonsters = exists
                  ? monsters.map((m) => (m.id === mon.id ? mon : m))
                  : [mon, ...monsters];
                updateActiveCampaign({ monsters: nextMonsters });
              }}
              onDeleteMonster={(id) =>
                updateActiveCampaign({ monsters: monsters.filter((m) => m.id !== id) })
              }
              onSendToInitiative={sendMonsterToInitiative}
              onPlaceOnBattlemap={placeMonsterOnBattlemap}
              onRollLog={addRollLog}
              onNotice={showNotice}
            />
          )}

          {section === 'spells' && (
            <SpellbookView
              spells={spells}
              onSaveSpell={(sp) => {
                const exists = spells.some((s) => s.id === sp.id);
                const nextSpells = exists
                  ? spells.map((s) => (s.id === sp.id ? sp : s))
                  : [sp, ...spells];
                updateActiveCampaign({ spells: nextSpells });
              }}
              onDeleteSpell={(id) =>
                updateActiveCampaign({ spells: spells.filter((s) => s.id !== id) })
              }
              onRollLog={addRollLog}
            />
          )}


          {section === 'party' && (
            <PartyView
              party={party}
              onSaveCharacter={(pc) => {
                const prevPc = party.find((p) => p.id === pc.id);
                const hpEditedInParty = Boolean(prevPc && prevPc.currentHp !== pc.currentHp);
                const exists = party.some((p) => p.id === pc.id);
                const nextParty = exists
                  ? party.map((p) => (p.id === pc.id ? pc : p))
                  : [...party, pc];

                const initials = pc.name
                  .split(' ')
                  .map((w) => w[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();

                const syncTokenList = (list: BattleToken[]) =>
                  list.map((tok) => {
                    if (tok.kind !== 'player' || tok.sourceId !== pc.id) return tok;
                    const nextHp = hpEditedInParty
                      ? Math.min(pc.maxHp, pc.currentHp)
                      : Math.min(pc.maxHp, tok.currentHp);
                    return {
                      ...tok,
                      name: pc.name,
                      shortLabel: initials || tok.shortLabel,
                      color: pc.tokenColor,
                      ac: pc.ac,
                      maxHp: pc.maxHp,
                      currentHp: nextHp,
                      deathSaves:
                        nextHp > 0 ? { successes: 0, failures: 0 } : tok.deathSaves,
                      initBonus: pc.initiativeBonus,
                      speed: pc.speed,
                      vision: getPlayerVision(pc),
                    };
                  });

                const nextBattlemaps = battlemaps.map((map) => ({
                  ...map,
                  tokens: syncTokenList(map.tokens),
                  floors: map.floors?.map((f) => ({
                    ...f,
                    tokens: syncTokenList(f.tokens),
                  })),
                }));

                updateActiveCampaign({
                  party: nextParty,
                  battlemaps: nextBattlemaps,
                });
              }}
              onDeleteCharacter={(id) => {
                const nextParty = party.filter((p) => p.id !== id);
                const filterTokens = (list: BattleToken[]) =>
                  list.filter((tok) => !(tok.kind === 'player' && tok.sourceId === id));
                const nextBattlemaps = battlemaps.map((map) => ({
                  ...map,
                  tokens: filterTokens(map.tokens),
                  floors: map.floors?.map((f) => ({
                    ...f,
                    tokens: filterTokens(f.tokens),
                  })),
                }));
                updateActiveCampaign({
                  party: nextParty,
                  battlemaps: nextBattlemaps,
                });
              }}
              onLongRestAll={() => {
                const nextParty = party.map((pc) => ({
                  ...pc,
                  currentHp: pc.maxHp,
                  tempHp: 0,
                  conditions: [],
                  resources: pc.resources.map((r) => ({ ...r, current: r.max })),
                  spellSlots: pc.spellSlots.map((s) => ({ ...s, current: s.max })),
                }));
                const healTokens = (list: BattleToken[]) =>
                  list.map((tok) => {
                    if (tok.kind !== 'player' || !tok.sourceId) return tok;
                    const matched = party.find((p) => p.id === tok.sourceId);
                    const fullHp = matched?.maxHp ?? tok.maxHp;
                    return {
                      ...tok,
                      maxHp: fullHp,
                      currentHp: fullHp,
                      deathSaves: { successes: 0, failures: 0 },
                    };
                  });
                const nextBattlemaps = battlemaps.map((map) => ({
                  ...map,
                  tokens: healTokens(map.tokens),
                  floors: map.floors?.map((f) => ({
                    ...f,
                    tokens: healTokens(f.tokens),
                  })),
                }));
                updateActiveCampaign({
                  party: nextParty,
                  battlemaps: nextBattlemaps,
                });
                showNotice('Lange Rast abgeschlossen: TP, Zauberplätze & Ressourcen aufgefüllt.');
              }}
            />
          )}

          {section === 'rules' && <RulesReference />}
        </main>
      </div>

      {/* New Campaign Modal */}
      {newCampaignModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setNewCampaignModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#161B22] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-semibold text-white">
              Neue Kampagne starten
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Jede Kampagne besitzt eigene Welten, Battlemaps, Abenteurergruppen und Monster.
            </p>

            <div className="mt-4">
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Kampagnenname
              </label>
              <input
                type="text"
                autoFocus
                placeholder="z.B. Fluch des Strahd"
                value={newCampaignName}
                onChange={(e) => setNewCampaignName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') createNewCampaign();
                }}
                className="h-10 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-3 text-sm text-white focus:border-[#D4A14B] focus:outline-none"
              />
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setNewCampaignModalOpen(false)}
                className="h-9 rounded-lg border border-slate-700 bg-[#0D1015] px-4 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={createNewCampaign}
                className="h-9 rounded-lg bg-[#D4A14B] px-4 text-xs font-semibold text-[#0D1015] hover:bg-[#E0B15E]"
              >
                Kampagne erstellen
              </button>
            </div>
          </div>
        </div>
      )}

      <DiceTrayDrawer
        open={diceOpen}
        onClose={() => setDiceOpen(false)}
        history={rollHistory}
        onAddEntry={(entry) => setRollHistory((prev) => [entry, ...prev.slice(0, 39)])}
        onClearHistory={() => setRollHistory([])}
      />
      <OfflineIndicator />
    </div>
  );
}

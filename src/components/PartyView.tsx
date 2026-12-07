import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Layers,
  Moon,
  Plus,
  Shield,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { CharacterClassEntry, PlayerCharacter } from '../types/dnd';
import { abilityMod, createId, formatMod } from '../utils/dice';
import {
  ABILITY_LABELS_DE,
  DND_CLASSES,
  applyAbilitiesChange,
  applyClassesChange,
  checkMulticlassPrerequisites,
  findDndClass,
  formatCharacterClasses,
  formatHitDicePool,
  getCharacterClasses,
  getTotalLevel,
} from '../data/dndClasses';
import {
  CUSTOM_HOMEBREW_RACE_VALUE,
  EXOTIC_RACES,
  RACE_VISION_OPTIONS,
  STANDARD_RACES,
  applyRaceSelection,
  findDndRace,
} from '../data/dndRaces';
import { HpDeltaControls } from './HpDeltaControls';

interface PartyViewProps {
  party: PlayerCharacter[];
  onSaveCharacter: (pc: PlayerCharacter) => void;
  onDeleteCharacter: (id: string) => void;
  onLongRestAll: () => void;
}

export const PartyView: React.FC<PartyViewProps> = ({
  party,
  onSaveCharacter,
  onDeleteCharacter,
  onLongRestAll,
}) => {
  const [selectedId, setSelectedId] = useState<string>(party[0]?.id ?? '');
  const selectedPc = party.find((p) => p.id === selectedId) ?? party[0];

  const handleAddCharacter = () => {
    const base: PlayerCharacter = {
      id: createId('pc'),
      name: 'Neuer Gefährte',
      playerName: 'Spieler',
      race: 'Mensch',
      className: 'Kämpfer',
      level: 1,
      classes: [{ className: 'Kämpfer', level: 1 }],
      background: 'Soldat',
      ac: 16,
      maxHp: 12,
      currentHp: 12,
      tempHp: 0,
      initiativeBonus: 2,
      speed: '9 m',
      proficiencyBonus: 2,
      abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 12, cha: 10 },
      savingThrows: 'STÄ +5, KON +4',
      passivePerception: 13,
      passiveInvestigation: 10,
      passiveInsight: 11,
      languages: 'Gemeinsprache',
      resources: [],
      spellSlots: [],
      equipment: 'Kettenhemd, Langschwert, Schild',
      notes: '',
      conditions: [],
      tokenColor: '#0284C7',
    };
    const fresh = applyClassesChange(base, [{ className: 'Kämpfer', level: 1 }], {
      recalcHpMode: 'average',
    });
    onSaveCharacter(fresh);
    setSelectedId(fresh.id);
  };

  const characterClasses = selectedPc ? getCharacterClasses(selectedPc) : [];
  const totalLevel = selectedPc ? getTotalLevel(characterClasses) : 1;
  const isMulticlass = characterClasses.length > 1;
  const matchedPrimaryClass = selectedPc
    ? findDndClass(characterClasses[0]?.className ?? selectedPc.className)
    : undefined;
  const matchedRace = selectedPc ? findDndRace(selectedPc.race) : undefined;
  const isCustomHomebrewRace = Boolean(selectedPc && !matchedRace);
  const prereqCheck = selectedPc
    ? checkMulticlassPrerequisites(characterClasses, selectedPc.abilities)
    : { met: true, missing: [] };

  const activeProficiencies =
    selectedPc?.proficiencies ?? matchedPrimaryClass?.proficiencies ?? '';

  const handleUpdateClassEntry = (
    index: number,
    patch: Partial<CharacterClassEntry>,
    recalcHpMode: 'delta' | 'average' = 'delta'
  ) => {
    if (!selectedPc) return;
    const next = characterClasses.map((entry, idx) =>
      idx === index ? { ...entry, ...patch } : entry
    );
    onSaveCharacter(applyClassesChange(selectedPc, next, { recalcHpMode }));
  };

  const handleAddMulticlass = () => {
    if (!selectedPc || totalLevel >= 20) return;
    const usedNames = new Set(characterClasses.map((c) => c.className.toLowerCase()));
    const available = DND_CLASSES.filter((c) => !usedNames.has(c.name.toLowerCase()));
    if (available.length === 0) return;

    // Bevorzuge eine Klasse, deren 2024-Attributvoraussetzung bereits erfüllt ist
    const preferred =
      available.find(
        (c) =>
          checkMulticlassPrerequisites(
            characterClasses,
            selectedPc.abilities,
            c.name
          ).met
      ) ?? available[0];

    const next: CharacterClassEntry[] = [
      ...characterClasses,
      { className: preferred.name, level: 1, subclass: '' },
    ];
    onSaveCharacter(applyClassesChange(selectedPc, next, { recalcHpMode: 'delta' }));
  };

  const handleRemoveClassEntry = (index: number) => {
    if (!selectedPc || characterClasses.length <= 1) return;
    const next = characterClasses.filter((_, idx) => idx !== index);
    onSaveCharacter(applyClassesChange(selectedPc, next, { recalcHpMode: 'delta' }));
  };

  const handleRaceSelectChange = (value: string) => {
    if (!selectedPc) return;
    if (value === CUSTOM_HOMEBREW_RACE_VALUE) {
      onSaveCharacter({
        ...selectedPc,
        race: 'Eigenes Homebrew-Volk',
        customRaceVision: selectedPc.customRaceVision || 'Normal (18 m)',
        customRaceTraits: selectedPc.customRaceTraits || '',
      });
      return;
    }
    onSaveCharacter(applyRaceSelection(selectedPc, value));
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Party Summary Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#161B22] p-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">
            Abenteurergruppe ({party.length} Charaktere)
          </h2>
          <p className="text-xs text-slate-400">
            Passive Sinne, Trefferpunkte, Multiklassen (D&amp;D 5e 2024), Zauberplätze und Völker auf einen Blick.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onLongRestAll}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0D1015] px-3 text-xs font-medium text-slate-200 hover:border-[#D4A14B] whitespace-nowrap"
          >
            <Moon className="h-3.5 w-3.5 text-[#D4A14B]" />
            Lange Rast (Gruppe auffüllen)
          </button>
          <button
            type="button"
            onClick={handleAddCharacter}
            title="Neuen Charakter auf Stufe 1 anlegen"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#D4A14B] px-3 text-xs font-semibold text-[#0D1015] hover:bg-[#E0B15E] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            Charakter hinzufügen (St. 1)
          </button>
        </div>
      </div>

      {/* Party Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {party.map((pc) => {
          const isSelected = selectedPc?.id === pc.id;
          const hpPct = pc.maxHp > 0 ? Math.max(0, Math.min(100, (pc.currentHp / pc.maxHp) * 100)) : 0;
          const pcClassesLabel = formatCharacterClasses(pc);

          return (
            <div
              key={pc.id}
              onClick={() => setSelectedId(pc.id)}
              className={`cursor-pointer rounded-xl border p-4 transition-colors ${
                isSelected
                  ? 'border-[#D4A14B] bg-[#1C222B]'
                  : 'border-slate-800 bg-[#161B22] hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: pc.tokenColor }}
                    />
                    <span className="truncate font-display text-base font-semibold text-white">
                      {pc.name}
                    </span>
                  </div>
                  <div
                    className="mt-0.5 text-xs text-slate-400"
                    title={(() => {
                      const r = findDndRace(pc.race);
                      if (!r) {
                        const parts = [pc.race, pc.customRaceVision, pc.customRaceTraits].filter(Boolean);
                        return parts.join(' · ');
                      }
                      return `${r.name} (${r.abilityBonuses}) · ${r.vision} · ${r.traits
                        .map((t) => `${t.name}: ${t.description}`)
                        .join(' | ')}`;
                    })()}
                  >
                    {pc.race} · {pcClassesLabel}
                  </div>
                </div>
                <div className="inline-flex shrink-0 items-center gap-1 font-mono-num text-xs font-semibold text-slate-200">
                  <Shield className="h-3.5 w-3.5 text-[#D4A14B]" />
                  {pc.ac}
                </div>
              </div>

              <div className="mt-3">
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-slate-400">TP</span>
                  <span className="font-mono-num font-semibold text-white">
                    {pc.currentHp}/{pc.maxHp}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#0D1015]">
                  <div
                    className={`h-full ${
                      hpPct > 50 ? 'bg-emerald-500' : hpPct > 25 ? 'bg-amber-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-800 pt-2.5 text-center text-[11px]">
                <div>
                  <div className="text-slate-400">Pass. Wahrn.</div>
                  <div className="font-mono-num font-semibold text-white">
                    {pc.passivePerception}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Pass. Nachf.</div>
                  <div className="font-mono-num font-semibold text-white">
                    {pc.passiveInvestigation}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Ini-Bonus</div>
                  <div className="font-mono-num font-semibold text-white">
                    {formatMod(pc.initiativeBonus)}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Player Detailed Editor */}
      {selectedPc && (
        <div className="rounded-xl border border-slate-800 bg-[#161B22] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="color"
                value={selectedPc.tokenColor}
                onChange={(e) => onSaveCharacter({ ...selectedPc, tokenColor: e.target.value })}
                aria-label="Token-Farbe"
                className="h-9 w-9 cursor-pointer rounded border border-slate-700 bg-transparent"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-xl font-semibold text-white">
                    {selectedPc.name}
                  </h3>
                  <span className="rounded border border-slate-700 bg-[#0D1015] px-2 py-0.5 font-mono-num text-[11px] text-[#D4A14B]">
                    Gesamtstufe {totalLevel}
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Spieler: {selectedPc.playerName} · {selectedPc.race} · {formatCharacterClasses(selectedPc)} · {selectedPc.background}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <HpDeltaControls
                size="md"
                onDamage={(amount) =>
                  onSaveCharacter({
                    ...selectedPc,
                    currentHp: Math.max(0, selectedPc.currentHp - amount),
                  })
                }
                onHeal={(amount) =>
                  onSaveCharacter({
                    ...selectedPc,
                    currentHp: Math.min(selectedPc.maxHp, selectedPc.currentHp + amount),
                  })
                }
              />
              {party.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    const next = party.find((p) => p.id !== selectedPc.id);
                    onDeleteCharacter(selectedPc.id);
                    if (next) setSelectedId(next.id);
                  }}
                  className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-800 px-2.5 text-slate-400 hover:border-red-800 hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Left Column: Core Identity, Race/Homebrew, Multiclassing & Combat Numbers */}
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Charaktername</label>
                  <input
                    type="text"
                    value={selectedPc.name}
                    onChange={(e) => onSaveCharacter({ ...selectedPc, name: e.target.value })}
                    className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 text-xs text-white focus:border-[#D4A14B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Spieler</label>
                  <input
                    type="text"
                    value={selectedPc.playerName}
                    onChange={(e) => onSaveCharacter({ ...selectedPc, playerName: e.target.value })}
                    className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 text-xs text-white focus:border-[#D4A14B] focus:outline-none"
                  />
                </div>
                <div className="group relative">
                  <label className="mb-1 flex items-center gap-1 text-xs text-slate-400">
                    <span>Volk / Rasse</span>
                    {matchedRace && <Info className="h-3 w-3 text-[#D4A14B]/80" />}
                  </label>
                  <select
                    aria-label="Volk / Rasse"
                    value={matchedRace ? matchedRace.name : CUSTOM_HOMEBREW_RACE_VALUE}
                    onChange={(e) => handleRaceSelectChange(e.target.value)}
                    className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 text-xs text-white focus:border-[#D4A14B] focus:outline-none"
                  >
                    <optgroup label="Standardvölker (D&D 5e / 2024)">
                      {STANDARD_RACES.map((race) => (
                        <option key={race.id} value={race.name}>
                          {race.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Exotische & Homebrew-Völker">
                      {EXOTIC_RACES.map((race) => (
                        <option key={race.id} value={race.name}>
                          {race.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Benutzerdefiniert">
                      <option value={CUSTOM_HOMEBREW_RACE_VALUE}>
                        {isCustomHomebrewRace
                          ? `Homebrew: ${selectedPc.race || 'Eigenes Volk'}`
                          : '+ Eigene Homebrew-Rasse…'}
                      </option>
                    </optgroup>
                  </select>

                  {matchedRace && (
                    <div className="pointer-events-none invisible absolute left-0 top-full z-40 mt-2 w-80 rounded-xl border border-[#D4A14B]/50 bg-[#0D1015]/98 p-3.5 opacity-0 shadow-2xl transition-opacity duration-150 group-hover:visible group-hover:opacity-100">
                      <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
                        <span className="font-display text-sm font-semibold text-white">
                          {matchedRace.name}
                        </span>
                        <span className="font-mono-num text-[10px] font-semibold text-[#D4A14B]">
                          {matchedRace.category === 'exotic' ? 'Exotisch / Homebrew' : 'Standard'}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-300">
                        <span>
                          <span className="text-slate-500">Tempo:</span>{' '}
                          <strong className="font-mono-num text-emerald-300">{matchedRace.speed}</strong>
                        </span>
                        <span>
                          <span className="text-slate-500">Sicht:</span>{' '}
                          <strong className="text-sky-300">{matchedRace.vision}</strong>
                        </span>
                      </div>

                      <div className="mt-1 text-[11px] text-slate-400">
                        <span className="text-slate-500">Attribute:</span> {matchedRace.abilityBonuses}
                      </div>

                      <div className="mt-1 text-[11px] text-slate-400">
                        <span className="text-slate-500">Sprachen:</span> {matchedRace.languages}
                      </div>

                      {matchedRace.proficiencies && (
                        <div className="mt-1 text-[11px] text-slate-400">
                          <span className="text-slate-500">Volks-Übungen:</span>{' '}
                          {matchedRace.proficiencies}
                        </div>
                      )}

                      <div className="mt-2.5 flex flex-col gap-1.5 border-t border-slate-800 pt-2">
                        {matchedRace.traits.map((trait) => (
                          <div key={trait.name} className="text-[11px] leading-snug text-slate-300">
                            <span className="font-semibold text-[#F5D08A]">{trait.name}:</span>{' '}
                            {trait.description}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs text-slate-400">Hintergrund</label>
                  <input
                    type="text"
                    value={selectedPc.background}
                    onChange={(e) => onSaveCharacter({ ...selectedPc, background: e.target.value })}
                    className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 text-xs text-white focus:border-[#D4A14B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Bewegungsrate</label>
                  <input
                    type="text"
                    value={selectedPc.speed}
                    onChange={(e) => onSaveCharacter({ ...selectedPc, speed: e.target.value })}
                    className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 font-mono-num text-xs text-white focus:border-[#D4A14B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Sprachen</label>
                  <input
                    type="text"
                    value={selectedPc.languages}
                    onChange={(e) => onSaveCharacter({ ...selectedPc, languages: e.target.value })}
                    className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 text-xs text-white focus:border-[#D4A14B] focus:outline-none"
                  />
                </div>
              </div>

              {/* Custom Homebrew Race Editor */}
              {isCustomHomebrewRace && (
                <div className="rounded-lg border border-[#D4A14B]/40 bg-[#0D1015] p-3">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#F5D08A]">
                    <Sparkles className="h-3.5 w-3.5" />
                    Eigene Homebrew-Rasse
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] text-slate-400">Volksname</label>
                      <input
                        type="text"
                        value={selectedPc.race}
                        onChange={(e) => onSaveCharacter({ ...selectedPc, race: e.target.value })}
                        placeholder="z. B. Thri-kreen (Variante), Kitsune…"
                        className="h-8 w-full rounded border border-slate-700 bg-[#161B22] px-2 text-xs text-white focus:border-[#D4A14B] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-slate-400">Sichtweite / Sinne</label>
                      <select
                        aria-label="Homebrew-Sichtweite"
                        value={selectedPc.customRaceVision || 'Normal (18 m)'}
                        onChange={(e) =>
                          onSaveCharacter({ ...selectedPc, customRaceVision: e.target.value })
                        }
                        className="h-8 w-full rounded border border-slate-700 bg-[#161B22] px-2 text-xs text-white focus:border-[#D4A14B] focus:outline-none"
                      >
                        {RACE_VISION_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="mt-2">
                    <label className="mb-1 block text-[11px] text-slate-400">
                      Volksmerkmale &amp; Homebrew-Regeln
                    </label>
                    <textarea
                      rows={2}
                      value={selectedPc.customRaceTraits ?? ''}
                      onChange={(e) =>
                        onSaveCharacter({ ...selectedPc, customRaceTraits: e.target.value })
                      }
                      placeholder="Besondere Fähigkeiten, Resistenzen, natürliche RK, Telepathie…"
                      className="w-full rounded border border-slate-700 bg-[#161B22] p-2 text-xs text-slate-100 focus:border-[#D4A14B] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Multiclassing Section (D&D 5e 2024) */}
              <div className="rounded-lg border border-slate-800 bg-[#0D1015] p-3.5">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Layers className="h-3.5 w-3.5 text-[#D4A14B]" />
                    <span className="text-xs font-semibold text-slate-200">
                      Klassen &amp; Multiklassen (D&amp;D 5e 2024)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-[11px] text-slate-400">
                      Gesamt: <strong className="text-white">{totalLevel}</strong>/20
                    </span>
                    <button
                      type="button"
                      disabled={totalLevel >= 20 || characterClasses.length >= DND_CLASSES.length}
                      onClick={handleAddMulticlass}
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-[#D4A14B]/50 bg-[#D4A14B]/10 px-2 text-[11px] font-medium text-[#F5D08A] hover:bg-[#D4A14B]/20 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus className="h-3 w-3" />
                      Multiklasse
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  {characterClasses.map((entry, idx) => {
                    const clsDef = findDndClass(entry.className);
                    const otherLevels = characterClasses.reduce(
                      (sum, c, i) => (i === idx ? sum : sum + c.level),
                      0
                    );
                    const maxLevelForRow = Math.max(1, 20 - otherLevels);
                    const otherClassNames = new Set(
                      characterClasses
                        .filter((_, i) => i !== idx)
                        .map((c) => c.className.toLowerCase())
                    );

                    return (
                      <div
                        key={`${idx}-${entry.className}`}
                        className="rounded-lg border border-slate-800 bg-[#161B22] p-2.5"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          {isMulticlass && idx === 0 && (
                            <span
                              title="Startklasse: bestimmt volle Stufe-1-TP und Rettungswurf-Übungen (D&D 2024)"
                              className="shrink-0 rounded bg-[#D4A14B]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#D4A14B]"
                            >
                              Start
                            </span>
                          )}

                          <div className="group relative min-w-[140px] flex-1">
                            <select
                              aria-label={idx === 0 ? 'Startklasse' : `Multiklasse ${idx + 1}`}
                              value={clsDef ? clsDef.name : entry.className}
                              onChange={(e) =>
                                handleUpdateClassEntry(
                                  idx,
                                  { className: e.target.value },
                                  idx === 0 && characterClasses.length === 1 ? 'average' : 'delta'
                                )
                              }
                              className="h-8 w-full rounded border border-slate-700 bg-[#0D1015] px-2 text-xs text-white focus:border-[#D4A14B] focus:outline-none"
                            >
                              {!clsDef && entry.className && (
                                <option value={entry.className}>{entry.className}</option>
                              )}
                              {DND_CLASSES.map((cls) => {
                                const alreadyUsed = otherClassNames.has(cls.name.toLowerCase());
                                return (
                                  <option
                                    key={cls.id}
                                    value={cls.name}
                                    disabled={alreadyUsed}
                                  >
                                    {cls.name} (W{cls.hitDie})
                                    {alreadyUsed ? ' — bereits gewählt' : ''}
                                  </option>
                                );
                              })}
                            </select>

                            {clsDef && (
                              <div className="pointer-events-none invisible absolute left-0 top-full z-40 mt-2 w-80 rounded-xl border border-[#D4A14B]/50 bg-[#0D1015]/98 p-3.5 opacity-0 shadow-2xl transition-opacity duration-150 group-hover:visible group-hover:opacity-100">
                                <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
                                  <span className="font-display text-sm font-semibold text-white">
                                    {clsDef.name}
                                  </span>
                                  <span className="font-mono-num text-[11px] font-semibold text-[#D4A14B]">
                                    Trefferwürfel: W{clsDef.hitDie}
                                  </span>
                                </div>

                                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-300">
                                  <span>
                                    <span className="text-slate-500">Rettungswürfe:</span>{' '}
                                    <strong className="text-[#F5D08A]">
                                      {clsDef.savingThrows
                                        .map((s) => ABILITY_LABELS_DE[s])
                                        .join(', ')}
                                    </strong>
                                  </span>
                                  <span>
                                    <span className="text-slate-500">Multiklasse ab:</span>{' '}
                                    <strong className="text-sky-300">
                                      {clsDef.multiclassPrereq.label}
                                    </strong>
                                  </span>
                                </div>

                                <div className="mt-1 text-[11px] text-slate-400">
                                  <span className="text-slate-500">
                                    {idx === 0 ? 'Start-Übungen:' : 'Multiklassen-Übungen (2024):'}
                                  </span>{' '}
                                  {idx === 0 ? clsDef.proficiencies : clsDef.multiclassProficiencies}
                                </div>

                                <div className="mt-2.5 flex flex-col gap-1.5 border-t border-slate-800 pt-2">
                                  <div className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                                    Klassen-Merkmale (D&amp;D 2024)
                                  </div>
                                  {clsDef.features.map((feat) => (
                                    <div
                                      key={feat.name}
                                      className="text-[11px] leading-snug text-slate-300"
                                    >
                                      <span className="font-semibold text-[#F5D08A]">
                                        {feat.name}:
                                      </span>{' '}
                                      {feat.description}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>

                          <select
                            aria-label={`Stufe für ${entry.className}`}
                            value={entry.level}
                            onChange={(e) =>
                              handleUpdateClassEntry(
                                idx,
                                { level: Number(e.target.value) || 1 },
                                'delta'
                              )
                            }
                            className="h-8 w-24 shrink-0 rounded border border-slate-700 bg-[#0D1015] px-2 font-mono-num text-xs text-white focus:border-[#D4A14B] focus:outline-none"
                          >
                            {Array.from({ length: maxLevelForRow }, (_, i) => i + 1).map((lvl) => (
                              <option key={lvl} value={lvl}>
                                St. {lvl}
                              </option>
                            ))}
                          </select>

                          <input
                            type="text"
                            value={entry.subclass ?? ''}
                            onChange={(e) =>
                              handleUpdateClassEntry(idx, { subclass: e.target.value }, 'delta')
                            }
                            placeholder={
                              entry.level >= 3 ? 'Unterklasse (z. B. Mystischer Ritter)' : 'Unterklasse (ab St. 3)'
                            }
                            className="h-8 min-w-[150px] flex-1 rounded border border-slate-700 bg-[#0D1015] px-2 text-xs text-slate-200 placeholder:text-slate-500 focus:border-[#D4A14B] focus:outline-none"
                          />

                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveClassEntry(idx)}
                              title="Multiklasse entfernen"
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-slate-800 text-slate-400 hover:border-red-800 hover:text-red-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* D&D 5e 2024 Multiclass Prerequisite & Rule Feedback */}
                {isMulticlass && (
                  <div
                    className={`mt-2.5 flex items-start gap-2 rounded-md border px-2.5 py-2 text-[11px] ${
                      prereqCheck.met
                        ? 'border-emerald-900/60 bg-emerald-950/30 text-emerald-300'
                        : 'border-amber-800/60 bg-amber-950/30 text-amber-200'
                    }`}
                  >
                    {prereqCheck.met ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                    )}
                    <div className="leading-snug">
                      {prereqCheck.met ? (
                        <span>
                          <strong>D&amp;D 2024 Voraussetzungen erfüllt.</strong> Rettungswürfe zählen nur von der Startklasse ({characterClasses[0].className}); Halbzauberer-Stufen werden bei Zauberplätzen aufgerundet.
                        </span>
                      ) : (
                        <span>
                          <strong>2024-Voraussetzung nicht erfüllt (SL-Override aktiv):</strong>{' '}
                          {prereqCheck.missing.join(' · ')}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Combat & Passive Stats Grid */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">RK</label>
                  <input
                    type="number"
                    value={selectedPc.ac}
                    onChange={(e) =>
                      onSaveCharacter({ ...selectedPc, ac: Number(e.target.value) || 10 })
                    }
                    className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 font-mono-num text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Aktuelle TP</label>
                  <input
                    type="number"
                    value={selectedPc.currentHp}
                    onChange={(e) =>
                      onSaveCharacter({ ...selectedPc, currentHp: Number(e.target.value) || 0 })
                    }
                    className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 font-mono-num text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Max TP</label>
                  <input
                    type="number"
                    value={selectedPc.maxHp}
                    onChange={(e) =>
                      onSaveCharacter({ ...selectedPc, maxHp: Number(e.target.value) || 1 })
                    }
                    className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 font-mono-num text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Ini-Bonus</label>
                  <input
                    type="number"
                    value={selectedPc.initiativeBonus}
                    onChange={(e) =>
                      onSaveCharacter({
                        ...selectedPc,
                        initiativeBonus: Number(e.target.value) || 0,
                      })
                    }
                    className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 font-mono-num text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Pass. Wahrnehmung</label>
                  <input
                    type="number"
                    value={selectedPc.passivePerception}
                    onChange={(e) =>
                      onSaveCharacter({
                        ...selectedPc,
                        passivePerception: Number(e.target.value) || 10,
                      })
                    }
                    className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 font-mono-num text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Pass. Nachforschung</label>
                  <input
                    type="number"
                    value={selectedPc.passiveInvestigation}
                    onChange={(e) =>
                      onSaveCharacter({
                        ...selectedPc,
                        passiveInvestigation: Number(e.target.value) || 10,
                      })
                    }
                    className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 font-mono-num text-xs text-white"
                  />
                </div>
                <div className="col-span-2">
                  <label className="mb-1 block text-xs text-slate-400">Pass. Motiv erkennen</label>
                  <input
                    type="number"
                    value={selectedPc.passiveInsight}
                    onChange={(e) =>
                      onSaveCharacter({
                        ...selectedPc,
                        passiveInsight: Number(e.target.value) || 10,
                      })
                    }
                    className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 font-mono-num text-xs text-white"
                  />
                </div>
              </div>
            </div>

            {/* Right Column: Abilities, Proficiencies, Resources, Spell Slots & Notes */}
            <div className="flex flex-col gap-4">
              <div>
                <div className="mb-1.5 text-xs font-semibold text-slate-400">Attribute</div>
                <div className="grid grid-cols-6 gap-2">
                  {(
                    [
                      ['str', 'STÄ'],
                      ['dex', 'GES'],
                      ['con', 'KON'],
                      ['int', 'INT'],
                      ['wis', 'WEI'],
                      ['cha', 'CHA'],
                    ] as const
                  ).map(([key, lbl]) => (
                    <div
                      key={key}
                      className="rounded-lg border border-slate-800 bg-[#0D1015] p-2 text-center"
                    >
                      <div className="text-[10px] font-semibold text-slate-400">{lbl}</div>
                      <input
                        type="number"
                        value={selectedPc.abilities[key]}
                        onChange={(e) =>
                          onSaveCharacter(
                            applyAbilitiesChange(selectedPc, {
                              ...selectedPc.abilities,
                              [key]: Number(e.target.value) || 10,
                            })
                          )
                        }
                        className="mt-0.5 w-full bg-transparent text-center font-mono-num text-sm font-semibold text-white focus:outline-none"
                      />
                      <div className="font-mono-num text-[11px] text-[#D4A14B]">
                        {formatMod(abilityMod(selectedPc.abilities[key]))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Übungsbonus, Trefferwürfel, Rettungswürfe & Übungen */}
              <div className="rounded-lg border border-slate-800 bg-[#0D1015] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-slate-400">
                      Übungsbonus:{' '}
                      <strong className="font-mono-num text-[#D4A14B]">
                        +{selectedPc.proficiencyBonus}
                      </strong>
                    </span>
                    <span className="text-slate-400">
                      Trefferwürfel:{' '}
                      <strong className="font-mono-num text-slate-200">
                        {formatHitDicePool(selectedPc)}
                      </strong>
                    </span>
                  </div>
                  <div className="text-slate-400">
                    Rettungswürfe:{' '}
                    <strong className="font-mono-num text-slate-200">
                      {selectedPc.savingThrows || '—'}
                    </strong>
                  </div>
                </div>
                <div className="mt-2 border-t border-slate-800/80 pt-2">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                    Klassen-Übungen (Rüstungen, Waffen &amp; Werkzeuge)
                  </label>
                  <input
                    type="text"
                    value={activeProficiencies}
                    onChange={(e) =>
                      onSaveCharacter({ ...selectedPc, proficiencies: e.target.value })
                    }
                    className="h-8 w-full rounded border border-slate-800 bg-[#161B22] px-2 text-xs text-slate-200 focus:border-[#D4A14B] focus:outline-none"
                  />
                </div>
              </div>

              {selectedPc.resources.length > 0 && (
                <div>
                  <div className="mb-1.5 text-xs font-semibold text-slate-400">
                    Klassenressourcen
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {selectedPc.resources.map((res) => (
                      <div
                        key={res.id}
                        className="flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0D1015] px-3 py-1.5 text-xs"
                      >
                        <span className="font-medium text-slate-200">{res.name}</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              onSaveCharacter({
                                ...selectedPc,
                                resources: selectedPc.resources.map((r) =>
                                  r.id === res.id
                                    ? { ...r, current: Math.max(0, r.current - 1) }
                                    : r
                                ),
                              })
                            }
                            className="h-5 w-5 rounded border border-slate-700 bg-[#161B22] font-mono-num text-xs text-slate-300 hover:border-slate-500"
                          >
                            −
                          </button>
                          <span className="min-w-[36px] text-center font-mono-num font-semibold text-[#D4A14B]">
                            {res.max >= 99 ? '∞' : `${res.current}/${res.max}`}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onSaveCharacter({
                                ...selectedPc,
                                resources: selectedPc.resources.map((r) =>
                                  r.id === res.id
                                    ? { ...r, current: Math.min(r.max, r.current + 1) }
                                    : r
                                ),
                              })
                            }
                            className="h-5 w-5 rounded border border-slate-700 bg-[#161B22] font-mono-num text-xs text-slate-300 hover:border-slate-500"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedPc.spellSlots.length > 0 && (
                <div>
                  <div className="mb-1.5 text-xs font-semibold text-slate-400">
                    Zauberplätze (klicken zum Verbrauchen/Erneuern)
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {selectedPc.spellSlots.map((slot) => {
                      const slotKey = `${slot.level}-${slot.isPact ? 'pact' : 'std'}`;
                      return (
                        <div
                          key={slotKey}
                          className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${
                            slot.isPact
                              ? 'border-violet-800/60 bg-violet-950/20'
                              : 'border-slate-800 bg-[#0D1015]'
                          }`}
                        >
                          <span
                            className={`font-mono-num text-xs ${
                              slot.isPact ? 'text-violet-300' : 'text-slate-400'
                            }`}
                            title={
                              slot.isPact
                                ? 'Hexenmeister-Paktmagie (regeneriert bei Kurzer & Langer Rast)'
                                : 'Standard-Zauberplätze (regenerieren bei Langer Rast)'
                            }
                          >
                            {slot.isPact ? `Pakt Gr. ${slot.level}` : `Gr. ${slot.level}`}
                          </span>
                          <div className="flex gap-1">
                            {Array.from({ length: slot.max }).map((_, idx) => {
                              const available = idx < slot.current;
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() =>
                                    onSaveCharacter({
                                      ...selectedPc,
                                      spellSlots: selectedPc.spellSlots.map((s) =>
                                        s.level === slot.level &&
                                        Boolean(s.isPact) === Boolean(slot.isPact)
                                          ? {
                                              ...s,
                                              current: available ? idx : idx + 1,
                                            }
                                          : s
                                      ),
                                    })
                                  }
                                  className={`h-4 w-4 rounded border transition-colors ${
                                    available
                                      ? slot.isPact
                                        ? 'border-violet-400 bg-violet-400'
                                        : 'border-[#D4A14B] bg-[#D4A14B]'
                                      : 'border-slate-700 bg-transparent'
                                  }`}
                                  title={
                                    slot.isPact
                                      ? `Paktmagie-Platz Grad ${slot.level} (Kurze Rast)`
                                      : `Zauberplatz Grad ${slot.level}`
                                  }
                                />
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Ausrüstung &amp; Magisches
                  </label>
                  <textarea
                    rows={2}
                    value={selectedPc.equipment}
                    onChange={(e) => onSaveCharacter({ ...selectedPc, equipment: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-[#0D1015] p-2 text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Spielleiter-Notizen &amp; Geheimnisse
                  </label>
                  <textarea
                    rows={2}
                    value={selectedPc.notes}
                    onChange={(e) => onSaveCharacter({ ...selectedPc, notes: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-[#0D1015] p-2 text-xs text-slate-100"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

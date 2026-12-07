import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Dices,
  Plus,
  RotateCcw,
  Shield,
  Skull,
  Trash2,
  Users,
} from 'lucide-react';
import { Combatant, Monster, PlayerCharacter } from '../types/dnd';
import { CONDITION_NAMES } from '../data/rules';
import { createId, rollD20 } from '../utils/dice';
import { InitiativeField } from './InitiativeField';
import { HpDeltaControls } from './HpDeltaControls';
import { DeathSavesControls } from './DeathSavesControls';

interface InitiativeTrackerProps {
  combatants: Combatant[];
  round: number;
  activeTurnIndex: number;
  onUpdateState: (combatants: Combatant[], round: number, activeTurnIndex: number) => void;
  party: PlayerCharacter[];
  monsters: Monster[];
}

export const InitiativeTracker: React.FC<InitiativeTrackerProps> = ({
  combatants,
  round,
  activeTurnIndex,
  onUpdateState,
  party,
  monsters,
}) => {
  const [selectedMonsterId, setSelectedMonsterId] = useState(monsters[0]?.id ?? '');
  const [monsterCount, setMonsterCount] = useState(2);
  const [customName, setCustomName] = useState('');
  const [customInit, setCustomInit] = useState(12);
  const [customAc, setCustomAc] = useState(13);
  const [customHp, setCustomHp] = useState(20);

  const sortedCombatants = [...combatants].sort((a, b) => {
    if (b.initiative !== a.initiative) return b.initiative - a.initiative;
    return b.initBonus - a.initBonus;
  });

  const safeActiveIndex =
    sortedCombatants.length === 0
      ? 0
      : Math.min(activeTurnIndex, sortedCombatants.length - 1);

  const nextTurn = () => {
    if (sortedCombatants.length === 0) return;
    const isWrap = safeActiveIndex + 1 >= sortedCombatants.length;
    const nextIdx = isWrap ? 0 : safeActiveIndex + 1;
    const nextRound = isWrap ? round + 1 : round;

    // Decrement condition rounds for the combatant starting their turn
    const actingId = sortedCombatants[nextIdx].id;
    const updated = sortedCombatants.map((c) => {
      if (c.id !== actingId) return c;
      return {
        ...c,
        conditions: c.conditions
          .map((cond) =>
            cond.rounds === null ? cond : { ...cond, rounds: cond.rounds - 1 }
          )
          .filter((cond) => cond.rounds === null || cond.rounds > 0),
      };
    });
    onUpdateState(updated, nextRound, nextIdx);
  };

  const prevTurn = () => {
    if (sortedCombatants.length === 0) return;
    if (safeActiveIndex === 0) {
      onUpdateState(
        sortedCombatants,
        Math.max(1, round - 1),
        round > 1 ? sortedCombatants.length - 1 : 0
      );
    } else {
      onUpdateState(sortedCombatants, round, safeActiveIndex - 1);
    }
  };

  const rerollAllInitiatives = () => {
    const updated = combatants.map((c) => ({
      ...c,
      initiative: rollD20(c.initBonus).total,
    }));
    onUpdateState(updated, 1, 0);
  };

  const addPartyToCombat = () => {
    const existingSourceIds = new Set(combatants.map((c) => c.sourceId));
    const additions: Combatant[] = party
      .filter((pc) => !existingSourceIds.has(pc.id))
      .map((pc) => ({
        id: createId('cmb'),
        name: pc.name,
        kind: 'player',
        initiative: rollD20(pc.initiativeBonus).total,
        initBonus: pc.initiativeBonus,
        ac: pc.ac,
        currentHp: pc.currentHp,
        maxHp: pc.maxHp,
        tempHp: pc.tempHp,
        conditions: pc.conditions.map((name) => ({ name, rounds: null })),
        deathSaves: { successes: 0, failures: 0 },
        sourceId: pc.id,
      }));
    if (additions.length === 0) return;
    onUpdateState([...combatants, ...additions], round, safeActiveIndex);
  };

  const addMonstersToCombat = () => {
    const mon = monsters.find((m) => m.id === selectedMonsterId);
    if (!mon) return;
    const dexMod = Math.floor((mon.abilities.dex - 10) / 2);
    const existingCount = combatants.filter((c) => c.sourceId === mon.id).length;
    const additions: Combatant[] = [];
    for (let i = 0; i < monsterCount; i++) {
      const idx = existingCount + i + 1;
      additions.push({
        id: createId('cmb'),
        name: monsterCount === 1 && existingCount === 0 ? mon.name : `${mon.name} ${idx}`,
        kind: 'monster',
        initiative: rollD20(dexMod).total,
        initBonus: dexMod,
        ac: mon.ac,
        currentHp: mon.hp,
        maxHp: mon.hp,
        tempHp: 0,
        conditions: [],
        sourceId: mon.id,
      });
    }
    onUpdateState([...combatants, ...additions], round, safeActiveIndex);
  };

  const addCustomCombatant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    const entry: Combatant = {
      id: createId('cmb'),
      name: customName.trim(),
      kind: 'npc',
      initiative: customInit,
      initBonus: 0,
      ac: customAc,
      currentHp: customHp,
      maxHp: customHp,
      tempHp: 0,
      conditions: [],
    };
    onUpdateState([...combatants, entry], round, safeActiveIndex);
    setCustomName('');
  };

  const applyHpChange = (id: string, delta: number) => {
    const updated = combatants.map((c) => {
      if (c.id !== id) return c;
      if (delta < 0) {
        let dmg = Math.abs(delta);
        let nextTemp = c.tempHp;
        if (nextTemp > 0) {
          const absorbed = Math.min(nextTemp, dmg);
          nextTemp -= absorbed;
          dmg -= absorbed;
        }
        return {
          ...c,
          tempHp: nextTemp,
          currentHp: Math.max(0, c.currentHp - dmg),
        };
      }
      const healedHp = Math.min(c.maxHp, c.currentHp + delta);
      return {
        ...c,
        currentHp: healedHp,
        deathSaves: healedHp > 0 ? { successes: 0, failures: 0 } : c.deathSaves,
      };
    });
    onUpdateState(updated, round, safeActiveIndex);
  };

  const updateCombatant = (id: string, patch: Partial<Combatant>) => {
    onUpdateState(
      combatants.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      round,
      safeActiveIndex
    );
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_320px]">
      {/* Left: Initiative Ledger */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#161B22] p-4">
          <div className="flex items-center gap-6">
            <div>
              <div className="text-xs text-slate-400">Kampfrunde</div>
              <div className="font-display text-2xl font-semibold text-[#D4A14B] tabular-nums">
                Runde {round}
              </div>
            </div>
            <div className="h-9 w-px bg-slate-800" />
            <div>
              <div className="text-xs text-slate-400">Am Zug</div>
              <div className="text-base font-semibold text-white">
                {sortedCombatants[safeActiveIndex]?.name ?? 'Kein Kämpfer'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={prevTurn}
              disabled={sortedCombatants.length === 0}
              className="inline-flex h-10 items-center gap-1 rounded-lg border border-slate-700 bg-[#0D1015] px-3 text-sm font-medium text-slate-200 hover:border-slate-500 disabled:opacity-40 whitespace-nowrap"
            >
              <ChevronLeft className="h-4 w-4" />
              Zurück
            </button>
            <button
              type="button"
              onClick={nextTurn}
              disabled={sortedCombatants.length === 0}
              className="inline-flex h-10 items-center gap-1 rounded-lg bg-[#D4A14B] px-4 text-sm font-semibold text-[#0D1015] hover:bg-[#E0B15E] disabled:opacity-40 whitespace-nowrap"
            >
              Nächster Zug
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={rerollAllInitiatives}
              disabled={sortedCombatants.length === 0}
              title="Alle Initiativen neu würfeln"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0D1015] px-3 text-sm text-slate-200 hover:border-slate-500 disabled:opacity-40 whitespace-nowrap"
            >
              <Dices className="h-4 w-4 text-[#D4A14B]" />
              Neu würfeln
            </button>
            <button
              type="button"
              onClick={() => onUpdateState([], 1, 0)}
              disabled={sortedCombatants.length === 0}
              title="Kampf leeren"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0D1015] px-3 text-sm text-slate-400 hover:border-red-800 hover:text-red-400 disabled:opacity-40 whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Combatant Rows */}
        {sortedCombatants.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#161B22]/50 px-6 py-16 text-center">
            <p className="font-display text-lg text-slate-200">Noch kein Kampf aktiv</p>
            <p className="mt-1 max-w-md text-sm text-slate-400">
              Füge rechts die Gefährten-Gruppe oder Monster aus dem Bestiarium hinzu, um die Zugreihenfolge zu starten.
            </p>
            <button
              type="button"
              onClick={addPartyToCombat}
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-[#D4A14B] px-4 text-sm font-semibold text-[#0D1015] hover:bg-[#E0B15E]"
            >
              <Users className="h-4 w-4" />
              Spielergruppe einladen
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {sortedCombatants.map((c, index) => {
              const isActive = index === safeActiveIndex;
              const hpPct = c.maxHp > 0 ? Math.max(0, Math.min(100, (c.currentHp / c.maxHp) * 100)) : 0;

              return (
                <div
                  key={c.id}
                  className={`rounded-xl border p-4 transition-colors ${
                    isActive
                      ? 'border-[#D4A14B] bg-[#1A2029]'
                      : 'border-slate-800 bg-[#161B22]'
                  } ${c.currentHp === 0 ? 'opacity-75' : ''}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    {/* Left: Initiative & Name */}
                    <div className="flex items-center gap-3.5">
                      <div className="flex flex-col items-center gap-1">
                        <InitiativeField
                          ariaLabel={`Initiative für ${c.name}`}
                          value={c.initiative}
                          onCommit={(next) =>
                            updateCombatant(c.id, { initiative: next })
                          }
                          className={`h-10 w-14 rounded-lg border text-center font-mono-num text-base font-semibold focus:border-[#D4A14B] focus:outline-none ${
                            isActive
                              ? 'border-[#D4A14B] bg-[#D4A14B]/15 text-[#F5D08A]'
                              : 'border-slate-700 bg-[#0D1015] text-slate-200'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateCombatant(c.id, {
                              initiative: rollD20(c.initBonus).total,
                            })
                          }
                          title={`W20${c.initBonus >= 0 ? `+${c.initBonus}` : c.initBonus} würfeln`}
                          className="inline-flex items-center gap-1 font-mono-num text-[10px] text-slate-400 hover:text-[#D4A14B]"
                        >
                          <Dices className="h-3 w-3 text-[#D4A14B]" />
                          W20{c.initBonus >= 0 ? `+${c.initBonus}` : c.initBonus}
                        </button>
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-base font-semibold text-white">{c.name}</span>
                          {isActive && (
                            <span className="text-xs font-semibold text-[#D4A14B]">
                              · Am Zug
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
                          <span>
                            {c.kind === 'player'
                              ? 'Spieler'
                              : c.kind === 'monster'
                              ? 'Monster'
                              : 'NSC / Ereignis'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-mono-num text-slate-300">
                            <Shield className="h-3 w-3 text-slate-400" />
                            RK {c.ac}
                          </span>
                          {c.concentrationSpell && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-sky-400">
                                Konz.: {c.concentrationSpell}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: HP Controls */}
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="w-36">
                        <div className="mb-1 flex items-baseline justify-between text-xs">
                          <span className="text-slate-400">Trefferpunkte</span>
                          <span className="font-mono-num font-semibold text-white">
                            {c.currentHp}/{c.maxHp}
                            {c.tempHp > 0 ? ` (+${c.tempHp})` : ''}
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-[#0D1015]">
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

                      <HpDeltaControls
                        size="md"
                        onDamage={(amount) => applyHpChange(c.id, -amount)}
                        onHeal={(amount) => applyHpChange(c.id, amount)}
                      />

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateState(
                            combatants.filter((item) => item.id !== c.id),
                            round,
                            safeActiveIndex
                          )
                        }
                        title="Aus Kampf entfernen"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 text-slate-400 hover:border-red-800 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Conditions & Death Saves Bar */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value=""
                        onChange={(e) => {
                          const condName = e.target.value;
                          if (!condName) return;
                          if (c.conditions.some((item) => item.name === condName)) return;
                          updateCombatant(c.id, {
                            conditions: [...c.conditions, { name: condName, rounds: 1 }],
                          });
                        }}
                        className="h-8 rounded-md border border-slate-700 bg-[#0D1015] px-2 text-xs text-slate-300"
                      >
                        <option value="">+ Zustand (1+ Rd.)</option>
                        {CONDITION_NAMES.map((cond) => (
                          <option key={cond} value={cond}>
                            {cond}
                          </option>
                        ))}
                      </select>

                      {c.conditions.map((cond) => (
                        <span
                          key={cond.name}
                          className="inline-flex items-center gap-1.5 text-xs text-amber-300"
                        >
                          <span>{cond.name}</span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCombatant(c.id, {
                                conditions: c.conditions.map((item) =>
                                  item.name === cond.name
                                    ? {
                                        ...item,
                                        rounds: item.rounds === null ? 1 : item.rounds + 1,
                                      }
                                    : item
                                ),
                              })
                            }
                            className="font-mono-num text-slate-400 hover:text-white"
                            title="Rundendauer erhöhen"
                          >
                            ({cond.rounds === null ? '∞' : `${cond.rounds} Rd.`})
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateCombatant(c.id, {
                                conditions: c.conditions.filter((i) => i.name !== cond.name),
                              })
                            }
                            className="text-slate-500 hover:text-red-400"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>

                    {/* Death Saves when Combatant is at 0 HP */}
                    {c.kind !== 'lair' && c.currentHp === 0 && (
                      <DeathSavesControls
                        successes={c.deathSaves?.successes ?? 0}
                        failures={c.deathSaves?.failures ?? 0}
                        onChange={(next) =>
                          updateCombatant(c.id, { deathSaves: next })
                        }
                        onCritHeal={() =>
                          updateCombatant(c.id, {
                            currentHp: 1,
                            deathSaves: { successes: 0, failures: 0 },
                          })
                        }
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Right: Add Combatants Panel */}
      <div className="flex flex-col gap-5 rounded-xl border border-slate-800 bg-[#161B22] p-4">
        <div>
          <h3 className="mb-2 text-sm font-semibold text-white">Gefährten hinzufügen</h3>
          <p className="mb-3 text-xs text-slate-400">
            Importiert alle Spielercharaktere mit automatischem W20+Initiative-Wurf.
          </p>
          <button
            type="button"
            onClick={addPartyToCombat}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#0D1015] text-sm font-medium text-slate-100 hover:border-[#D4A14B]"
          >
            <Users className="h-4 w-4 text-[#D4A14B]" />
            Ganze Gruppe würfeln & laden
          </button>
        </div>

        <div className="border-t border-slate-800 pt-4">
          <h3 className="mb-2 text-sm font-semibold text-white">Monster aus Bestiarium</h3>
          <div className="flex flex-col gap-2.5">
            <select
              value={selectedMonsterId}
              onChange={(e) => setSelectedMonsterId(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-3 text-sm text-slate-100 focus:border-[#D4A14B] focus:outline-none"
            >
              {monsters.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} (HG {m.cr} · {m.hp} TP)
                </option>
              ))}
            </select>
            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-400">Anzahl:</label>
              <input
                type="number"
                min={1}
                max={12}
                value={monsterCount}
                onChange={(e) => setMonsterCount(Math.min(12, Math.max(1, Number(e.target.value) || 1)))}
                className="h-9 w-16 rounded-lg border border-slate-700 bg-[#0D1015] text-center font-mono-num text-sm text-white"
              />
              <button
                type="button"
                onClick={addMonstersToCombat}
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#D4A14B] px-3 text-sm font-semibold text-[#0D1015] hover:bg-[#E0B15E]"
              >
                <Skull className="h-4 w-4" />
                Hinzufügen
              </button>
            </div>
          </div>
        </div>

        <form onSubmit={addCustomCombatant} className="border-t border-slate-800 pt-4">
          <h3 className="mb-2 text-sm font-semibold text-white">Eigener Eintrag / Hortaktion</h3>
          <div className="flex flex-col gap-2.5">
            <input
              type="text"
              placeholder="z.B. Hauptmann Vane oder Hortaktion"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-3 text-sm text-white focus:border-[#D4A14B] focus:outline-none"
            />
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Ini</label>
                <InitiativeField
                  ariaLabel="Eigene Initiative"
                  value={customInit}
                  onCommit={(next) => setCustomInit(next)}
                  className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] text-center font-mono-num text-sm text-white focus:border-[#D4A14B] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">RK</label>
                <input
                  type="number"
                  value={customAc}
                  onChange={(e) => setCustomAc(Number(e.target.value) || 10)}
                  className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] text-center font-mono-num text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">TP</label>
                <input
                  type="number"
                  value={customHp}
                  onChange={(e) => setCustomHp(Math.max(1, Number(e.target.value) || 1))}
                  className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] text-center font-mono-num text-sm text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-[#0D1015] text-sm font-medium text-slate-200 hover:border-slate-500"
            >
              <Plus className="h-4 w-4" />
              Eintragen
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

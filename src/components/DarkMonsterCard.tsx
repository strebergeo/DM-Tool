import React from 'react';
import {
  Copy,
  Dices,
  Edit3,
  MapPin,
  Plus,
  Skull,
  Swords,
  Trash2,
  Upload,
  Shield,
  Zap,
  Sparkles,
} from 'lucide-react';
import { Monster } from '../types/dnd';
import { abilityMod, formatMod, rollD20, rollFormula } from '../utils/dice';

interface DarkMonsterCardProps {
  monster: Monster;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onSendToInitiative: () => void;
  onPlaceOnBattlemap: () => void;
  onRollLog: (label: string, formula: string, total: number, rolls: number[]) => void;
  canDelete: boolean;
}

export const DarkMonsterCard: React.FC<DarkMonsterCardProps> = ({
  monster,
  onEdit,
  onDuplicate,
  onDelete,
  onSendToInitiative,
  onPlaceOnBattlemap,
  onRollLog,
  canDelete,
}) => {
  const [lastRoll, setLastRoll] = React.useState<string | null>(null);

  const rollAction = (actionName: string, attackBonus?: number, damageDice?: string) => {
    const parts: string[] = [];
    if (typeof attackBonus === 'number') {
      const atk = rollD20(attackBonus);
      const crit = atk.rolls[0] === 20 ? ' (KRIT!)' : atk.rolls[0] === 1 ? ' (PATZER)' : '';
      parts.push(`Treffer: ${atk.total} [${atk.rolls[0]}${formatMod(attackBonus)}]${crit}`);
      onRollLog(`${monster.name} · ${actionName} (Angriff)`, atk.formula, atk.total, atk.rolls);
    }
    if (damageDice) {
      const dmg = rollFormula(damageDice);
      parts.push(`Schaden: ${dmg.total} [${dmg.rolls.join('+')}]`);
      onRollLog(`${monster.name} · ${actionName} (Schaden)`, dmg.formula, dmg.total, dmg.rolls);
    }
    setLastRoll(`${actionName}: ${parts.join(' · ')}`);
  };

  const abilityEntries: { key: keyof Monster['abilities']; label: string }[] = [
    { key: 'str', label: 'ST' },
    { key: 'dex', label: 'GE' },
    { key: 'con', label: 'KO' },
    { key: 'int', label: 'IN' },
    { key: 'wis', label: 'WE' },
    { key: 'cha', label: 'CH' },
  ];

  return (
    <div className="flex flex-col gap-4">
      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSendToInitiative}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#D4A14B] px-3 text-xs font-semibold text-[#0D1015] hover:bg-[#E0B15E] whitespace-nowrap cursor-pointer shadow"
          >
            <Swords className="h-3.5 w-3.5" />
            In Initiative würfeln
          </button>
          <button
            type="button"
            onClick={onPlaceOnBattlemap}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#363F50] bg-[#141A23] px-3 text-xs font-medium text-slate-200 hover:border-[#D4A14B] whitespace-nowrap cursor-pointer shadow"
          >
            <MapPin className="h-3.5 w-3.5 text-[#D4A14B]" />
            Auf Battlemap setzen
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D4A14B]/60 bg-[#D4A14B]/15 px-3 text-xs font-semibold text-[#F8E7C0] hover:bg-[#D4A14B]/25 whitespace-nowrap cursor-pointer shadow"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Karte bearbeiten (Bilder & Werte)
          </button>
          <button
            type="button"
            onClick={onDuplicate}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#363F50] bg-[#141A23] px-3 text-xs font-medium text-slate-200 hover:border-slate-500 whitespace-nowrap cursor-pointer shadow"
          >
            <Copy className="h-3.5 w-3.5" />
            Duplizieren
          </button>
          {canDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-[#363F50] bg-[#141A23] px-2.5 text-slate-400 hover:border-red-800 hover:text-red-400 cursor-pointer shadow"
              title="Monster löschen"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {lastRoll && (
        <div className="rounded-lg border border-[#D4A14B]/50 bg-[#D4A14B]/10 px-4 py-2.5 font-mono-num text-xs font-medium text-[#F8E7C0] shadow-inner">
          Wurf-Ergebnis — {lastRoll}
        </div>
      )}

      {/* Dark Fantasy Codex Monster Card Container (Matching Reference Image) */}
      <div className="relative overflow-hidden rounded-xl border-2 border-[#593D22] bg-[#0E0B08] text-[#ECEEF2] shadow-2xl p-6 sm:p-8">
        {/* Subtle Ornamental Corner Accents */}
        <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-[#A67C46] m-2 pointer-events-none opacity-60" />
        <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-[#A67C46] m-2 pointer-events-none opacity-60" />
        <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-[#A67C46] m-2 pointer-events-none opacity-60" />
        <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-[#A67C46] m-2 pointer-events-none opacity-60" />

        {/* Top Header: Name, Subtitle & Quote */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-[#3D2C1E] pb-5 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-[#2A1D13] border border-[#7C5A38] text-[#D4A14B]">
              <Skull className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#F8E7C0]">
                {monster.name}
              </h2>
              {monster.subtitle && (
                <p className="text-sm font-display italic text-[#C2A26F]">{monster.subtitle}</p>
              )}
            </div>
          </div>
          {monster.quote && (
            <div className="max-w-md text-right md:self-center">
              <p className="font-display italic text-sm text-[#A89078] leading-snug">
                „{monster.quote}“
              </p>
            </div>
          )}
        </div>

        {/* Main 2-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column (Artwork, Actions, Special Ability) - ~7 cols */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            {/* Monster Artwork */}
            <div className="relative overflow-hidden rounded-xl border border-[#422F20] bg-[#16110D] shadow-inner group">
              {monster.imageUrl ? (
                <img
                  src={monster.imageUrl}
                  alt={monster.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-80 sm:h-96 object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="w-full h-72 flex flex-col items-center justify-center text-[#755E49] gap-2 p-6 text-center">
                  <Skull className="w-12 h-12 text-[#593D22]" />
                  <p className="text-xs">Kein Bild vorhanden. Klicke auf „Karte bearbeiten“, um ein eigenes KI-Bild hochzuladen.</p>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0E0B08] via-transparent to-transparent opacity-80 pointer-events-none" />
              <div className="absolute bottom-3 left-3 px-3 py-1 rounded bg-[#0E0B08]/80 border border-[#422F20] text-xs font-mono-num text-[#D4A14B]">
                {monster.size} · {monster.type}
              </div>
            </div>

            {/* Attacks / Actions Grid */}
            {monster.actions.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-display text-base font-bold text-[#D4A14B] border-b border-[#3D2C1E] pb-1 flex items-center gap-2">
                  <Swords className="w-4 h-4" />
                  Angriffe & Aktionen (Klickbar zum Würfeln)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {monster.actions.map((act, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-[#3D2C1E] bg-[#14100C] p-4 flex flex-col justify-between shadow-md hover:border-[#7C5A38] transition-colors"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="font-display font-bold text-sm text-[#F8E7C0]">{act.name}</span>
                          {(typeof act.attackBonus === 'number' || act.damageDice) && (
                            <button
                              type="button"
                              onClick={() => rollAction(act.name, act.attackBonus, act.damageDice)}
                              className="inline-flex items-center gap-1 rounded bg-[#593D22] hover:bg-[#7C5A38] px-2 py-1 font-mono-num text-xs font-semibold text-[#F8E7C0] cursor-pointer shadow"
                            >
                              <Dices className="w-3.5 h-3.5" />
                              {typeof act.attackBonus === 'number' ? formatMod(act.attackBonus) : ''}
                              {typeof act.attackBonus === 'number' && act.damageDice ? ' · ' : ''}
                              {act.damageDice ?? ''}
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-[#B3A08D] leading-relaxed">{act.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Special Ability Box (if traits exist) */}
            {monster.traits.length > 0 && (
              <div className="rounded-xl border border-[#593D22] bg-[#14100C] p-4 shadow-md space-y-2">
                <h3 className="font-display text-sm font-bold text-[#D4A14B] flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  {monster.traits[0].name}
                </h3>
                <p className="text-xs text-[#C4B29E] leading-relaxed">
                  {monster.traits[0].description}
                </p>
              </div>
            )}
          </div>

          {/* Right Column (Stats, Abilities, Traits, Behavior, Loot) - ~5 cols */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            {/* Grundwerte Panel */}
            <div className="rounded-xl border border-[#3D2C1E] bg-[#14100C] p-4 shadow-md space-y-3">
              <h3 className="font-display text-sm font-bold text-[#D4A14B] border-b border-[#3D2C1E] pb-1.5">
                Grundwerte
              </h3>

              <div className="text-xs space-y-1 text-[#C4B29E]">
                <div>
                  <strong className="text-[#ECEEF2]">Kreaturentyp:</strong> {monster.size}es Wesen ({monster.type}), {monster.alignment}
                </div>
                <div>
                  <strong className="text-[#ECEEF2]">Herausforderungsgrad:</strong> <span className="font-mono-num font-semibold text-[#D4A14B]">CR {monster.cr} ({monster.xp} EP)</span>
                </div>
                <div>
                  <strong className="text-[#ECEEF2]">Rüstungsklasse:</strong> <span className="font-mono-num font-semibold">{monster.ac}</span> {monster.acNote ? `(${monster.acNote})` : ''}
                </div>
                <div>
                  <strong className="text-[#ECEEF2]">Trefferpunkte:</strong> <span className="font-mono-num font-semibold">{monster.hp}</span> <span className="text-[11px] text-[#A89078]">({monster.hpFormula})</span>
                </div>
                <div>
                  <strong className="text-[#ECEEF2]">Bewegungsrate:</strong> {monster.speed}
                </div>
              </div>

              {/* 6 Ability Scores Block */}
              <div className="grid grid-cols-6 gap-1.5 pt-2 text-center">
                {abilityEntries.map(({ key, label }) => {
                  const val = monster.abilities[key];
                  const mod = abilityMod(val);
                  return (
                    <div key={key} className="rounded-lg bg-[#1F1711] border border-[#3D2C1E] py-1.5 px-1 shadow-inner">
                      <div className="text-[10px] font-bold text-[#A89078]">{label}</div>
                      <div className="text-xs font-mono-num font-bold text-[#ECEEF2]">{val}</div>
                      <div className="text-[11px] font-mono-num text-[#D4A14B]">{formatMod(mod)}</div>
                    </div>
                  );
                })}
              </div>

              {/* Saves, Skills, Senses, Languages */}
              <div className="text-[11px] space-y-1 pt-1 text-[#B3A08D] border-t border-[#3D2C1E]">
                {monster.savingThrows && (
                  <div><strong className="text-[#ECEEF2]">Rettungswürfe:</strong> {monster.savingThrows}</div>
                )}
                {monster.skills && (
                  <div><strong className="text-[#ECEEF2]">Fertigkeiten:</strong> {monster.skills}</div>
                )}
                {monster.senses && (
                  <div><strong className="text-[#ECEEF2]">Sinne:</strong> {monster.senses}</div>
                )}
                {monster.languages && (
                  <div><strong className="text-[#ECEEF2]">Sprachen:</strong> {monster.languages}</div>
                )}
              </div>
            </div>

            {/* Eigenschaften (Traits) */}
            {monster.traits.length > 1 && (
              <div className="rounded-xl border border-[#3D2C1E] bg-[#14100C] p-4 shadow-md space-y-2">
                <h3 className="font-display text-sm font-bold text-[#D4A14B] border-b border-[#3D2C1E] pb-1.5">
                  Eigenschaften
                </h3>
                <div className="space-y-2 text-xs">
                  {monster.traits.slice(1).map((tr, i) => (
                    <p key={i} className="text-[#C4B29E] leading-relaxed">
                      <strong className="text-[#ECEEF2]">{tr.name}:</strong> {tr.description}
                    </p>
                  ))}
                </div>
              </div>
            )}

            {/* Verhalten / Tactics */}
            {(monster.tactics || (monster.behaviorNotes && monster.behaviorNotes.length > 0)) && (
              <div className="rounded-xl border border-[#3D2C1E] bg-[#14100C] p-4 shadow-md space-y-2">
                <h3 className="font-display text-sm font-bold text-[#D4A14B] border-b border-[#3D2C1E] pb-1.5">
                  Verhalten & Taktik
                </h3>
                {monster.behaviorNotes && monster.behaviorNotes.length > 0 ? (
                  <ul className="list-disc list-inside space-y-1 text-xs text-[#C4B29E]">
                    {monster.behaviorNotes.map((note, idx) => (
                      <li key={idx} className="leading-relaxed">{note}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-[#C4B29E] leading-relaxed">{monster.tactics}</p>
                )}
              </div>
            )}

            {/* Beute / Loot */}
            {monster.loot && monster.loot.length > 0 && (
              <div className="rounded-xl border border-[#3D2C1E] bg-[#14100C] p-4 shadow-md space-y-2">
                <h3 className="font-display text-sm font-bold text-[#D4A14B] border-b border-[#3D2C1E] pb-1.5">
                  Beute (Loot)
                </h3>
                <ul className="list-disc list-inside space-y-1 text-xs text-[#C4B29E]">
                  {monster.loot.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

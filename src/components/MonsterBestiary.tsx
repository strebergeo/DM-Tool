import React, { useState } from 'react';
import {
  Copy,
  Plus,
  Search,
  Skull,
  Trash2,
} from 'lucide-react';
import { Monster } from '../types/dnd';
import { createId } from '../utils/dice';
import { DarkMonsterCard } from './DarkMonsterCard';
import { MonsterEditorModal } from './MonsterEditorModal';

interface MonsterBestiaryProps {
  monsters: Monster[];
  onSaveMonster: (monster: Monster) => void;
  onDeleteMonster: (id: string) => void;
  onSendToInitiative: (monster: Monster) => void;
  onPlaceOnBattlemap: (monster: Monster) => void;
  onRollLog: (label: string, formula: string, total: number, rolls: number[]) => void;
  onNotice: (msg: string) => void;
}

export const MonsterBestiary: React.FC<MonsterBestiaryProps> = ({
  monsters,
  onSaveMonster,
  onDeleteMonster,
  onSendToInitiative,
  onPlaceOnBattlemap,
  onRollLog,
  onNotice,
}) => {
  const [selectedId, setSelectedId] = useState<string>(monsters[0]?.id ?? '');
  const [search, setSearch] = useState('');
  const [crFilter, setCrFilter] = useState('Alle');
  const [isEditingModalOpen, setIsEditingModalOpen] = useState(false);

  const selectedMonster = monsters.find((m) => m.id === selectedId) ?? monsters[0];

  const crOptions = ['Alle', '1/4', '1/2', '1', '2', '3', '5', '10', '20'];

  const filtered = monsters.filter((m) => {
    const q = search.trim().toLowerCase();
    const matchesQ =
      !q ||
      m.name.toLowerCase().includes(q) ||
      m.type.toLowerCase().includes(q) ||
      (m.subtitle && m.subtitle.toLowerCase().includes(q));
    const matchesCr = crFilter === 'Alle' || m.cr === crFilter;
    return matchesQ && matchesCr;
  });

  const createEmptyMonster = () => {
    const fresh: Monster = {
      id: createId('mon'),
      name: 'Neues Monster',
      subtitle: 'Titel oder Ehrentitel',
      quote: 'Ein treffendes Zitat über das Monster...',
      size: 'Groß',
      type: 'Ungeheuer',
      alignment: 'chaotisch böse',
      ac: 16,
      acNote: 'natürliche Rüstung',
      hp: 120,
      hpFormula: '16W10 + 32',
      speed: '12 m',
      abilities: { str: 18, dex: 14, con: 16, int: 10, wis: 12, cha: 12 },
      senses: 'Dunkelsicht 18 m, passive Wahrnehmung 14',
      languages: 'Gemeinsprache',
      cr: '5',
      xp: 1800,
      traits: [
        { name: 'Magische Resistenz', description: 'Das Monster hat Vorteil bei Rettungswürfen gegen Zauber.' },
      ],
      actions: [
        {
          name: 'Klauen-Hieb',
          description: '+7 zum Treffen, Reichweite 1,5 m, 2W8+4 Hiebschaden.',
          attackBonus: 7,
          damageDice: '2W8+4',
          damageType: 'Hieb',
        },
      ],
      tactics: 'Greift unerbittlich an.',
      behaviorNotes: ['Erwartet Eindringlinge im Zentrum des Raumes.', 'Setzt in Runde 1 Spezialfähigkeiten ein.'],
      loot: ['Magisches Artefakt', 'Wertvolle Monsterteile'],
      isCustom: true,
    };
    onSaveMonster(fresh);
    setSelectedId(fresh.id);
    setIsEditingModalOpen(true);
    onNotice('Neues Monster im Codex-Design erstellt.');
  };

  const duplicateMonster = () => {
    if (!selectedMonster) return;
    const copy: Monster = {
      ...selectedMonster,
      id: createId('mon'),
      name: `${selectedMonster.name} (Kopie)`,
      isCustom: true,
    };
    onSaveMonster(copy);
    setSelectedId(copy.id);
    setIsEditingModalOpen(true);
    onNotice('Monster dupliziert.');
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[300px_1fr]">
      {/* Left: Filterable Monster List */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#262C38] bg-[#141A23] p-4 shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-[#F8E7C0]">Monster-Codex</h2>
          <button
            type="button"
            onClick={createEmptyMonster}
            className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#D4A14B] px-2.5 text-xs font-semibold text-[#0D1015] hover:bg-[#c2913e] whitespace-nowrap cursor-pointer shadow"
          >
            <Plus className="h-3.5 w-3.5" />
            Neu
          </button>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Monster, Titel oder Typ suchen..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 w-full rounded-lg border border-[#262C38] bg-[#0D1015] pl-8 pr-3 text-xs text-slate-100 focus:border-[#D4A14B] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          {crOptions.map((cr) => (
            <button
              key={cr}
              type="button"
              onClick={() => setCrFilter(cr)}
              className={`h-7 rounded-md px-2 text-xs font-mono-num cursor-pointer ${
                crFilter === cr
                  ? 'bg-[#D4A14B] font-semibold text-[#0D1015]'
                  : 'bg-[#0D1015] text-slate-400 hover:text-white border border-[#262C38]'
              }`}
            >
              {cr === 'Alle' ? 'Alle HG' : `HG ${cr}`}
            </button>
          ))}
        </div>

        <div className="flex max-h-[600px] flex-col gap-1.5 overflow-y-auto pr-1">
          {filtered.map((m) => {
            const active = selectedMonster?.id === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedId(m.id)}
                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#D4A14B] bg-[#1C2331]'
                    : 'border-[#262C38] bg-[#0D1015]/60 hover:border-slate-700'
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-[#F8E7C0]">{m.name}</div>
                  {m.subtitle && <div className="truncate text-[11px] text-[#A89078] italic">{m.subtitle}</div>}
                  <div className="truncate text-xs text-slate-400">
                    {m.size} · {m.type}
                  </div>
                </div>
                <span className="shrink-0 font-mono-num text-xs font-semibold text-[#D4A14B]">
                  HG {m.cr}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Dark Fantasy Codex Card */}
      {selectedMonster ? (
        <>
          <DarkMonsterCard
            monster={selectedMonster}
            onEdit={() => setIsEditingModalOpen(true)}
            onDuplicate={duplicateMonster}
            onDelete={() => {
              const next = monsters.find((m) => m.id !== selectedMonster.id);
              onDeleteMonster(selectedMonster.id);
              if (next) setSelectedId(next.id);
              onNotice('Monster gelöscht.');
            }}
            onSendToInitiative={() => onSendToInitiative(selectedMonster)}
            onPlaceOnBattlemap={() => onPlaceOnBattlemap(selectedMonster)}
            onRollLog={onRollLog}
            canDelete={monsters.length > 1}
          />

          {isEditingModalOpen && (
            <MonsterEditorModal
              monster={selectedMonster}
              onSave={onSaveMonster}
              onClose={() => setIsEditingModalOpen(false)}
              onNotice={onNotice}
            />
          )}
        </>
      ) : (
        <div className="flex flex-col items-center justify-center p-12 bg-[#141A23] border border-[#262C38] rounded-xl text-slate-400">
          <Skull className="w-12 h-12 mb-3 text-slate-600" />
          <p>Kein Monster ausgewählt.</p>
        </div>
      )}
    </div>
  );
};

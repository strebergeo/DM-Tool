import React, { useState } from 'react';
import { Dices, Plus, Search, Trash2 } from 'lucide-react';
import { Spell, SpellSchool } from '../types/dnd';
import { createId, rollFormula } from '../utils/dice';

interface SpellbookViewProps {
  spells: Spell[];
  onSaveSpell: (spell: Spell) => void;
  onDeleteSpell: (id: string) => void;
  onRollLog: (label: string, formula: string, total: number, rolls: number[]) => void;
}

const SCHOOLS: SpellSchool[] = [
  'Bannmagie',
  'Beschwörung',
  'Erkenntnismagie',
  'Hervorrufung',
  'Illusion',
  'Nekromantie',
  'Verzauberung',
  'Verwandlung',
];

const CLASSES = [
  'Alle',
  'Barde',
  'Druide',
  'Hexenmeister',
  'Kleriker',
  'Magier',
  'Paladin',
  'Waldläufer',
  'Zauberer',
];

export const SpellbookView: React.FC<SpellbookViewProps> = ({
  spells,
  onSaveSpell,
  onDeleteSpell,
  onRollLog,
}) => {
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<number | 'all'>('all');
  const [classFilter, setClassFilter] = useState('Alle');
  const [schoolFilter, setSchoolFilter] = useState<string>('Alle');
  const [onlyConcentration, setOnlyConcentration] = useState(false);
  const [selectedId, setSelectedId] = useState<string>(spells[0]?.id ?? '');
  const [showNewForm, setShowNewForm] = useState(false);
  const [lastSpellRoll, setLastSpellRoll] = useState<string | null>(null);

  // New spell draft
  const [draftName, setDraftName] = useState('');
  const [draftLevel, setDraftLevel] = useState(1);
  const [draftSchool, setDraftSchool] = useState<SpellSchool>('Hervorrufung');
  const [draftRange, setDraftRange] = useState('18 m');
  const [draftDice, setDraftDice] = useState('2W8');
  const [draftDesc, setDraftDesc] = useState('');

  const filtered = spells.filter((s) => {
    const q = search.trim().toLowerCase();
    const matchesQ =
      !q || s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q);
    const matchesLevel = levelFilter === 'all' || s.level === levelFilter;
    const matchesClass = classFilter === 'Alle' || s.classes.includes(classFilter);
    const matchesSchool = schoolFilter === 'Alle' || s.school === schoolFilter;
    const matchesConc = !onlyConcentration || s.concentration;
    return matchesQ && matchesLevel && matchesClass && matchesSchool && matchesConc;
  });

  const selectedSpell = spells.find((s) => s.id === selectedId) ?? filtered[0] ?? spells[0];

  const handleCreateSpell = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftName.trim()) return;
    const created: Spell = {
      id: createId('sp'),
      name: draftName.trim(),
      level: draftLevel,
      school: draftSchool,
      castingTime: '1 Aktion',
      range: draftRange || '18 m',
      components: 'V, G',
      duration: 'Sofort',
      concentration: false,
      ritual: false,
      classes: ['Magier'],
      description: draftDesc.trim() || 'Eigener Hausregel-Zauber.',
      diceFormula: draftDice.trim() || undefined,
      isCustom: true,
    };
    onSaveSpell(created);
    setSelectedId(created.id);
    setShowNewForm(false);
    setDraftName('');
    setDraftDesc('');
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#161B22] p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Zauber oder Effekt suchen..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-56 rounded-lg border border-slate-700 bg-[#0D1015] pl-8 pr-3 text-xs text-white focus:border-[#D4A14B] focus:outline-none"
            />
          </div>

          <select
            value={levelFilter}
            onChange={(e) =>
              setLevelFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
            }
            className="h-9 rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 text-xs text-slate-100"
          >
            <option value="all">Alle Grade</option>
            <option value="0">Zaubertrick (0)</option>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => (
              <option key={lvl} value={lvl}>
                Grad {lvl}
              </option>
            ))}
          </select>

          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 text-xs text-slate-100"
          >
            {CLASSES.map((cl) => (
              <option key={cl} value={cl}>
                {cl === 'Alle' ? 'Alle Klassen' : cl}
              </option>
            ))}
          </select>

          <select
            value={schoolFilter}
            onChange={(e) => setSchoolFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 text-xs text-slate-100"
          >
            <option value="Alle">Alle Schulen</option>
            {SCHOOLS.map((sc) => (
              <option key={sc} value={sc}>
                {sc}
              </option>
            ))}
          </select>

          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={onlyConcentration}
              onChange={(e) => setOnlyConcentration(e.target.checked)}
              className="accent-[#D4A14B]"
            />
            Nur Konzentration
          </label>
        </div>

        <button
          type="button"
          onClick={() => setShowNewForm((v) => !v)}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#D4A14B] px-3 text-xs font-semibold text-[#0D1015] hover:bg-[#E0B15E] whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" />
          Neuer Zauber
        </button>
      </div>

      {showNewForm && (
        <form
          onSubmit={handleCreateSpell}
          className="grid grid-cols-1 gap-3 rounded-xl border border-[#D4A14B]/40 bg-[#161B22] p-4 md:grid-cols-4"
        >
          <input
            type="text"
            required
            placeholder="Zaubername"
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            className="h-9 rounded-lg border border-slate-700 bg-[#0D1015] px-3 text-xs text-white"
          />
          <select
            value={draftLevel}
            onChange={(e) => setDraftLevel(Number(e.target.value))}
            className="h-9 rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 text-xs text-white"
          >
            <option value={0}>Zaubertrick (0)</option>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((l) => (
              <option key={l} value={l}>
                Grad {l}
              </option>
            ))}
          </select>
          <select
            value={draftSchool}
            onChange={(e) => setDraftSchool(e.target.value as SpellSchool)}
            className="h-9 rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 text-xs text-white"
          >
            {SCHOOLS.map((sc) => (
              <option key={sc} value={sc}>
                {sc}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Reichweite (z.B. 18 m)"
              value={draftRange}
              onChange={(e) => setDraftRange(e.target.value)}
              className="h-9 w-1/2 rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 text-xs text-white"
            />
            <input
              type="text"
              placeholder="Würfel (z.B. 3W6)"
              value={draftDice}
              onChange={(e) => setDraftDice(e.target.value)}
              className="h-9 w-1/2 rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 font-mono-num text-xs text-white"
            />
          </div>
          <textarea
            rows={2}
            placeholder="Wirkung & Regeltext..."
            value={draftDesc}
            onChange={(e) => setDraftDesc(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#0D1015] p-2.5 text-xs text-white md:col-span-3"
          />
          <button
            type="submit"
            className="h-9 self-end rounded-lg bg-[#D4A14B] px-4 text-xs font-semibold text-[#0D1015]"
          >
            Speichern
          </button>
        </form>
      )}

      {/* Split List + Spell Details */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_1fr]">
        <div className="flex max-h-[620px] flex-col gap-1.5 overflow-y-auto rounded-xl border border-slate-800 bg-[#161B22] p-3">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              Keine Zauber für diesen Filter gefunden.
            </div>
          ) : (
            filtered.map((sp) => {
              const active = selectedSpell?.id === sp.id;
              return (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(sp.id);
                    setLastSpellRoll(null);
                  }}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                    active
                      ? 'border-[#D4A14B] bg-[#1C222B]'
                      : 'border-slate-800/80 bg-[#0D1015]/60 hover:border-slate-700'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-white">{sp.name}</div>
                    <div className="truncate text-xs text-slate-400">
                      {sp.school} · {sp.range}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono-num text-xs text-[#D4A14B]">
                    {sp.level === 0 ? 'Trick' : `Gr. ${sp.level}`}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {selectedSpell && (
          <div className="rounded-xl border border-slate-800 bg-[#161B22] p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-white">
                  {selectedSpell.name}
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  {selectedSpell.level === 0
                    ? `Zaubertrick der ${selectedSpell.school}`
                    : `Grad ${selectedSpell.level} · ${selectedSpell.school}`}
                  {selectedSpell.ritual ? ' · Ritual' : ''}
                  {selectedSpell.concentration ? ' · Konzentration' : ''}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {selectedSpell.diceFormula && (
                  <button
                    type="button"
                    onClick={() => {
                      const res = rollFormula(selectedSpell.diceFormula!);
                      onRollLog(
                        `Zauber: ${selectedSpell.name}`,
                        res.formula,
                        res.total,
                        res.rolls
                      );
                      setLastSpellRoll(`${res.total} (${res.formula}: [${res.rolls.join('+')}])`);
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#D4A14B] px-3 font-mono-num text-xs font-semibold text-[#0D1015] hover:bg-[#E0B15E]"
                  >
                    <Dices className="h-3.5 w-3.5" />
                    Würfeln ({selectedSpell.diceFormula})
                  </button>
                )}
                {selectedSpell.isCustom && (
                  <button
                    type="button"
                    onClick={() => onDeleteSpell(selectedSpell.id)}
                    className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-800 px-2.5 text-slate-400 hover:border-red-800 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {lastSpellRoll && (
              <div className="mt-4 rounded-lg border border-[#D4A14B]/40 bg-[#D4A14B]/10 px-4 py-2 font-mono-num text-xs text-[#F5D08A]">
                Zauberwurf: {lastSpellRoll}
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 gap-4 border-b border-slate-800 pb-4 text-xs sm:grid-cols-4">
              <div>
                <div className="text-slate-400">Zeitaufwand</div>
                <div className="mt-0.5 font-medium text-white">{selectedSpell.castingTime}</div>
              </div>
              <div>
                <div className="text-slate-400">Reichweite</div>
                <div className="mt-0.5 font-medium text-white">{selectedSpell.range}</div>
              </div>
              <div>
                <div className="text-slate-400">Komponenten</div>
                <div className="mt-0.5 font-medium text-white">{selectedSpell.components}</div>
              </div>
              <div>
                <div className="text-slate-400">Wirkungsdauer</div>
                <div className="mt-0.5 font-medium text-white">{selectedSpell.duration}</div>
              </div>
            </div>

            {selectedSpell.material && (
              <p className="mt-3 text-xs italic text-slate-400">
                Materialkomponente: {selectedSpell.material}
              </p>
            )}

            <p className="mt-4 text-sm leading-relaxed text-slate-200">
              {selectedSpell.description}
            </p>

            {selectedSpell.higherLevels && (
              <div className="mt-4 rounded-lg border border-slate-800 bg-[#0D1015] p-3.5 text-xs leading-relaxed text-slate-300">
                <strong className="text-[#D4A14B]">Auf höheren Graden:</strong>{' '}
                {selectedSpell.higherLevels}
              </div>
            )}

            <div className="mt-5 text-xs text-slate-400">
              Klassen: <span className="text-slate-200">{selectedSpell.classes.join(', ')}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Dices, Trash2, X } from 'lucide-react';
import { DiceRollEntry } from '../types/dnd';
import { createId, rollD20, rollFormula } from '../utils/dice';

interface DiceTrayDrawerProps {
  open: boolean;
  onClose: () => void;
  history: DiceRollEntry[];
  onAddEntry: (entry: DiceRollEntry) => void;
  onClearHistory: () => void;
}

export const DiceTrayDrawer: React.FC<DiceTrayDrawerProps> = ({
  open,
  onClose,
  history,
  onAddEntry,
  onClearHistory,
}) => {
  const [modifier, setModifier] = useState(0);
  const [mode, setMode] = useState<'normal' | 'advantage' | 'disadvantage'>('normal');
  const [customExpr, setCustomExpr] = useState('2W6+3');

  if (!open) return null;

  const rollStandard = (sides: number) => {
    if (sides === 20) {
      const res = rollD20(modifier, mode);
      onAddEntry({
        id: createId('roll'),
        label: 'W20-Probe',
        formula: res.formula,
        rolls: res.rolls,
        modifier: res.modifier,
        total: res.total,
        mode: res.mode,
        timestamp: new Date().toLocaleTimeString('de-DE', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      });
      return;
    }

    const expr = `1W${sides}${modifier === 0 ? '' : modifier > 0 ? `+${modifier}` : modifier}`;
    const res = rollFormula(expr);
    onAddEntry({
      id: createId('roll'),
      label: `W${sides}`,
      formula: res.formula,
      rolls: res.rolls,
      modifier: res.modifier,
      total: res.total,
      mode: 'normal',
      timestamp: new Date().toLocaleTimeString('de-DE', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    });
  };

  const rollCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customExpr.trim()) return;
    const res = rollFormula(customExpr);
    onAddEntry({
      id: createId('roll'),
      label: 'Freier Wurf',
      formula: res.formula,
      rolls: res.rolls,
      modifier: res.modifier,
      total: res.total,
      mode: 'normal',
      timestamp: new Date().toLocaleTimeString('de-DE', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60">
      <div className="flex h-full w-full max-w-md flex-col border-l border-slate-800 bg-[#12161D] p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <Dices className="h-5 w-5 text-[#D4A14B]" />
            <h2 className="font-display text-lg font-semibold text-white">Würfelbecher</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Schließen"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode & Modifier */}
        <div className="mt-4 flex flex-col gap-3">
          <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-slate-800 bg-[#0D1015] p-1">
            {[
              { id: 'normal', label: 'Normal' },
              { id: 'advantage', label: 'Vorteil' },
              { id: 'disadvantage', label: 'Nachteil' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id as 'normal' | 'advantage' | 'disadvantage')}
                className={`h-8 rounded-md text-xs font-medium transition-colors ${
                  mode === m.id
                    ? 'bg-[#D4A14B] font-semibold text-[#0D1015]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#161B22] px-3 py-2">
            <span className="text-xs text-slate-400">Modifikator</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setModifier((m) => m - 1)}
                className="h-7 w-7 rounded border border-slate-700 bg-[#0D1015] font-mono-num text-xs text-white"
              >
                -
              </button>
              <span className="w-10 text-center font-mono-num text-sm font-semibold text-[#D4A14B]">
                {modifier >= 0 ? `+${modifier}` : modifier}
              </span>
              <button
                type="button"
                onClick={() => setModifier((m) => m + 1)}
                className="h-7 w-7 rounded border border-slate-700 bg-[#0D1015] font-mono-num text-xs text-white"
              >
                +
              </button>
            </div>
          </div>

          {/* Standard Polyhedral Dice */}
          <div className="grid grid-cols-4 gap-2">
            {[4, 6, 8, 10, 12, 20, 100].map((sides) => (
              <button
                key={sides}
                type="button"
                onClick={() => rollStandard(sides)}
                className={`h-11 rounded-lg border font-mono-num text-sm font-semibold transition-colors ${
                  sides === 20
                    ? 'col-span-2 border-[#D4A14B]/70 bg-[#D4A14B]/15 text-[#F5D08A] hover:bg-[#D4A14B]/25'
                    : 'border-slate-700 bg-[#161B22] text-slate-200 hover:border-[#D4A14B]'
                }`}
              >
                W{sides}
              </button>
            ))}
          </div>

          {/* Custom Expression */}
          <form onSubmit={rollCustom} className="flex gap-2">
            <input
              type="text"
              value={customExpr}
              onChange={(e) => setCustomExpr(e.target.value)}
              placeholder="z.B. 8W6 oder 2W8+4"
              className="h-9 flex-1 rounded-lg border border-slate-700 bg-[#0D1015] px-3 font-mono-num text-xs text-white focus:border-[#D4A14B] focus:outline-none"
            />
            <button
              type="submit"
              className="h-9 rounded-lg bg-[#D4A14B] px-3 text-xs font-semibold text-[#0D1015] hover:bg-[#E0B15E]"
            >
              Würfeln
            </button>
          </form>
        </div>

        {/* History */}
        <div className="mt-5 flex flex-1 flex-col overflow-hidden border-t border-slate-800 pt-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Wurf-Protokoll</span>
            {history.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-400"
              >
                <Trash2 className="h-3 w-3" />
                Leeren
              </button>
            )}
          </div>

          <div className="flex flex-1 flex-col gap-2 overflow-y-auto pr-1">
            {history.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                Noch keine Würfe in dieser Sitzung.
              </p>
            ) : (
              history.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#161B22] px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium text-white">{item.label}</div>
                    <div className="font-mono-num text-[11px] text-slate-400">
                      {item.formula} · [{item.rolls.join(', ')}] · {item.timestamp}
                    </div>
                  </div>
                  <div className="ml-3 font-mono-num text-lg font-bold text-[#D4A14B]">
                    {item.total}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

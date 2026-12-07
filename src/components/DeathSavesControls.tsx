import React, { useState } from 'react';
import { Check, Dices, Skull } from 'lucide-react';
import { rollD20 } from '../utils/dice';

interface DeathSavesControlsProps {
  successes: number;
  failures: number;
  onChange: (next: { successes: number; failures: number }) => void;
  onCritHeal?: () => void;
  compact?: boolean;
}

export const DeathSavesControls: React.FC<DeathSavesControlsProps> = ({
  successes,
  failures,
  onChange,
  onCritHeal,
  compact = false,
}) => {
  const [lastRollText, setLastRollText] = useState<string | null>(null);

  const isDead = failures >= 3;
  const isStabilized = !isDead && successes >= 3;

  const handleToggleSuccess = (idx: number) => {
    const target = idx + 1;
    onChange({
      successes: successes === target ? idx : target,
      failures,
    });
  };

  const handleToggleFailure = (idx: number) => {
    const target = idx + 1;
    onChange({
      successes,
      failures: failures === target ? idx : target,
    });
  };

  const handleRollDeathSave = () => {
    const roll = rollD20(0).total;
    if (roll === 20) {
      setLastRollText('W20: 20 (+1 TP!)');
      if (onCritHeal) {
        onCritHeal();
      } else {
        onChange({ successes: 3, failures });
      }
      return;
    }
    if (roll === 1) {
      setLastRollText('W20: 1 (2× Fehlschlag)');
      onChange({ successes, failures: Math.min(3, failures + 2) });
      return;
    }
    if (roll >= 10) {
      setLastRollText(`W20: ${roll} (Erfolg)`);
      onChange({ successes: Math.min(3, successes + 1), failures });
    } else {
      setLastRollText(`W20: ${roll} (Fehlschlag)`);
      onChange({ successes, failures: Math.min(3, failures + 1) });
    }
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`rounded-md border border-slate-800 bg-[#0D1015] ${
        compact ? 'px-2.5 py-2' : 'px-3 py-2'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11px]">
          <span className="font-semibold text-slate-300">Rettungswürfe</span>
          {isDead && (
            <span className="inline-flex items-center gap-1 font-semibold text-red-400">
              <Skull className="h-3 w-3" />
              Tot
            </span>
          )}
          {isStabilized && (
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-400">
              <Check className="h-3 w-3" />
              Stabil
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleRollDeathSave}
          disabled={isDead || isStabilized}
          title="Todesschutzwurf würfeln (W20)"
          className="inline-flex h-6 items-center gap-1 rounded border border-slate-700 bg-[#161B22] px-2 font-mono-num text-[10px] font-medium text-slate-200 hover:border-[#D4A14B] hover:text-[#D4A14B] disabled:opacity-40"
        >
          <Dices className="h-3 w-3 text-[#D4A14B]" />
          W20
        </button>
      </div>

      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-3">
        {/* 3 Erfolge */}
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-emerald-400">Erfolge</span>
          <div className="flex items-center gap-1">
            {[0, 1, 2].map((idx) => {
              const active = idx < successes;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleToggleSuccess(idx)}
                  aria-label={`Erfolg ${idx + 1}`}
                  className={`h-3.5 w-3.5 rounded-full border transition-colors ${
                    active
                      ? 'border-emerald-400 bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)]'
                      : 'border-slate-600 bg-transparent hover:border-emerald-500/70'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* 3 Fehlschläge */}
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-red-400">Fehlschläge</span>
          <div className="flex items-center gap-1">
            {[0, 1, 2].map((idx) => {
              const active = idx < failures;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleToggleFailure(idx)}
                  aria-label={`Fehlschlag ${idx + 1}`}
                  className={`h-3.5 w-3.5 rounded-full border transition-colors ${
                    active
                      ? 'border-red-400 bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.5)]'
                      : 'border-slate-600 bg-transparent hover:border-red-500/70'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {lastRollText && (
        <div className="mt-1 font-mono-num text-[10px] text-[#D4A14B]">
          Letzter Wurf: {lastRollText}
        </div>
      )}
    </div>
  );
};

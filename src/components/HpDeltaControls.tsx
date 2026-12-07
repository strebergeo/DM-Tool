import React, { useState } from 'react';

interface HpDeltaControlsProps {
  onDamage: (amount: number) => void;
  onHeal: (amount: number) => void;
  size?: 'sm' | 'md';
}

export const HpDeltaControls: React.FC<HpDeltaControlsProps> = ({
  onDamage,
  onHeal,
  size = 'sm',
}) => {
  const [dmgInput, setDmgInput] = useState('');
  const [healInput, setHealInput] = useState('');

  const submitDamage = () => {
    const val = parseInt(dmgInput, 10);
    if (Number.isFinite(val) && val > 0) {
      onDamage(val);
      setDmgInput('');
    }
  };

  const submitHeal = () => {
    const val = parseInt(healInput, 10);
    if (Number.isFinite(val) && val > 0) {
      onHeal(val);
      setHealInput('');
    }
  };

  const heightCls = size === 'md' ? 'h-9' : 'h-7';
  const inputWidthCls = size === 'md' ? 'w-12 text-xs' : 'w-10 text-xs';

  return (
    <div
      className="flex shrink-0 items-center gap-1.5"
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className={`flex ${heightCls} items-center overflow-hidden rounded-md border border-red-900/60 bg-[#0D1015] focus-within:border-red-500`}
        title="Schaden eingeben (Enter oder auf − klicken)"
      >
        <button
          type="button"
          onClick={submitDamage}
          className="flex h-full items-center bg-red-950/75 px-2 font-mono-num text-xs font-bold text-red-300 transition-colors hover:bg-red-900/80"
          aria-label="Schaden anwenden"
        >
          −
        </button>
        <input
          type="text"
          inputMode="numeric"
          placeholder="0"
          aria-label="TP abziehen"
          value={dmgInput}
          onChange={(e) => setDmgInput(e.target.value.replace(/\D/g, ''))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              submitDamage();
            }
          }}
          className={`h-full ${inputWidthCls} bg-transparent px-1 text-center font-mono-num text-red-200 placeholder:text-slate-600 focus:outline-none`}
        />
      </div>

      <div
        className={`flex ${heightCls} items-center overflow-hidden rounded-md border border-emerald-900/60 bg-[#0D1015] focus-within:border-emerald-500`}
        title="Heilung eingeben (Enter oder auf + klicken)"
      >
        <button
          type="button"
          onClick={submitHeal}
          className="flex h-full items-center bg-emerald-950/75 px-2 font-mono-num text-xs font-bold text-emerald-300 transition-colors hover:bg-emerald-900/80"
          aria-label="Heilung anwenden"
        >
          +
        </button>
        <input
          type="text"
          inputMode="numeric"
          placeholder="0"
          aria-label="TP hinzufügen"
          value={healInput}
          onChange={(e) => setHealInput(e.target.value.replace(/\D/g, ''))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              submitHeal();
            }
          }}
          className={`h-full ${inputWidthCls} bg-transparent px-1 text-center font-mono-num text-emerald-200 placeholder:text-slate-600 focus:outline-none`}
        />
      </div>
    </div>
  );
};

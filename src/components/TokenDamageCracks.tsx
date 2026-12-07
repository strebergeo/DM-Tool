import React from 'react';
import { Skull } from 'lucide-react';

export type DamageStage = 0 | 1 | 2 | 3 | 4;

export function computeDamageStage(currentHp: number, maxHp: number): DamageStage {
  if (maxHp <= 0) return 0;
  if (currentHp <= 0) return 4;
  const pct = (currentHp / maxHp) * 100;
  if (pct <= 25) return 3;
  if (pct <= 50) return 2;
  if (pct <= 75) return 1;
  return 0;
}

interface TokenDamageCracksProps {
  stage: DamageStage;
  isPlayer?: boolean;
  hideSkull?: boolean;
}

export const TokenDamageCracks: React.FC<TokenDamageCracksProps> = ({
  stage,
  isPlayer = false,
  hideSkull = false,
}) => {
  if (stage === 0) return null;

  // Player tokens only show subtle cracks once heavily bloodied or critical (<= 50%)
  if (isPlayer && stage === 1) return null;

  const isCritical = stage === 3;
  const isDown = stage === 4;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
      {/* Subtle wound tint */}
      {stage >= 2 && (
        <div
          className={`absolute inset-0 ${
            isDown
              ? 'bg-black/55'
              : isCritical
              ? 'animate-pulse bg-red-600/28'
              : 'bg-red-700/15'
          }`}
          style={{
            boxShadow: isCritical
              ? 'inset 0 0 10px rgba(239, 68, 68, 0.75)'
              : stage === 2
              ? 'inset 0 0 7px rgba(220, 38, 38, 0.45)'
              : undefined,
          }}
        />
      )}

      {/* Progressive SVG Cracks */}
      <svg
        viewBox="0 0 40 40"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        {/* Stage 1+: Hairline edge fracture */}
        <path
          d="M32 6 L27 12 L29 16 L24 20"
          fill="none"
          stroke="rgba(10, 12, 16, 0.85)"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M32 6 L27 12 L29 16 L24 20"
          fill="none"
          stroke={isCritical ? 'rgba(252, 165, 165, 0.9)' : 'rgba(226, 232, 240, 0.55)'}
          strokeWidth="0.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Stage 2+: Second branching crack (<= 50% HP / Bloodied) */}
        {stage >= 2 && (
          <>
            <path
              d="M7 30 L13 25 L16 27 L21 21 L24 20"
              fill="none"
              stroke="rgba(10, 12, 16, 0.9)"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M7 30 L13 25 L16 27 L21 21 L24 20"
              fill="none"
              stroke={isCritical ? '#F87171' : 'rgba(248, 113, 113, 0.75)'}
              strokeWidth="1.05"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M27 12 L22 10 L19 6"
              fill="none"
              stroke="rgba(10, 12, 16, 0.8)"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M27 12 L22 10 L19 6"
              fill="none"
              stroke={isCritical ? '#FCA5A5' : 'rgba(248, 113, 113, 0.6)'}
              strokeWidth="0.8"
              strokeLinecap="round"
            />
          </>
        )}

        {/* Stage 3+: Heavy shattered fractures across the token (<= 25% HP / Near Death) */}
        {stage >= 3 && (
          <>
            <path
              d="M6 12 L13 15 L15 20 L21 21 L26 28 L33 32"
              fill="none"
              stroke="rgba(10, 12, 16, 0.95)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M6 12 L13 15 L15 20 L21 21 L26 28 L33 32"
              fill="none"
              stroke="#EF4444"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M21 21 L18 33 L19 37"
              fill="none"
              stroke="rgba(10, 12, 16, 0.9)"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <path
              d="M21 21 L18 33 L19 37"
              fill="none"
              stroke="#FCA5A5"
              strokeWidth="0.95"
              strokeLinecap="round"
            />
          </>
        )}
      </svg>

      {/* Stage 4: 0 HP Skull */}
      {isDown && !hideSkull && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Skull className="h-4 w-4 text-red-400 drop-shadow" />
        </div>
      )}
    </div>
  );
};

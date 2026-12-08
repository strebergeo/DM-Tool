import React from 'react';
import { BattleObjectType, BattleTile, TorchLightColor } from '../types/dnd';
import { getTorchLightPreset, isLightSource } from '../data/battlemapTiles';

interface FloorTextureLayerProps {
  tile: BattleTile;
  x: number;
  y: number;
}

export const FloorTextureLayer: React.FC<FloorTextureLayerProps> = ({ tile, x, y }) => {
  const variant = (x * 7 + y * 13) % 4;
  const alt = (x + y) % 2;

  if (tile === 'wood') {
    const jointX1 = alt === 0 ? 14 : 26;
    const jointX2 = alt === 0 ? 28 : 11;
    const hasKnot = (x * 3 + y * 5) % 3 === 0;
    return (
      <svg
        viewBox="0 0 40 40"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        {/* Plank horizontal seams & highlights */}
        <line x1="0" y1="0" x2="40" y2="0" stroke="rgba(0,0,0,0.32)" strokeWidth="0.9" />
        <line x1="0" y1="20" x2="40" y2="20" stroke="rgba(0,0,0,0.32)" strokeWidth="0.9" />
        <line x1="0" y1="21" x2="40" y2="21" stroke="rgba(255,225,180,0.10)" strokeWidth="0.6" />

        {/* Vertical plank joints */}
        <line x1={jointX1} y1="0" x2={jointX1} y2="20" stroke="rgba(0,0,0,0.32)" strokeWidth="0.8" />
        <line x1={jointX2} y1="20" x2={jointX2} y2="40" stroke="rgba(0,0,0,0.32)" strokeWidth="0.8" />

        {/* Organic wood grain waves */}
        <path
          d={
            variant % 2 === 0
              ? 'M0 4 Q12 6 24 3 T40 5 M0 9 Q15 7 28 10 T40 8'
              : 'M0 5 Q10 3 22 6 T40 4 M0 10 Q14 11 26 8 T40 10'
          }
          fill="none"
          stroke="rgba(20,10,4,0.24)"
          strokeWidth="0.8"
        />
        <path
          d={
            variant < 2
              ? 'M0 18 Q13 20 26 17 T40 19 M0 23 Q16 21 30 24 T40 22'
              : 'M0 19 Q11 17 24 20 T40 18 M0 24 Q14 25 28 22 T40 24'
          }
          fill="none"
          stroke="rgba(20,10,4,0.22)"
          strokeWidth="0.8"
        />
        <path
          d="M0 32 Q12 34 25 31 T40 33 M0 36 Q18 35 31 37 T40 36"
          fill="none"
          stroke="rgba(255,215,165,0.10)"
          strokeWidth="0.7"
        />

        {/* Subtle wood knot */}
        {hasKnot && (
          <g opacity="0.32">
            <ellipse cx={alt === 0 ? 31 : 21} cy="20" rx="2.6" ry="1.3" fill="none" stroke="#1E1006" strokeWidth="0.9" />
            <circle cx={alt === 0 ? 31 : 21} cy="20" r="0.7" fill="#1E1006" />
          </g>
        )}
      </svg>
    );
  }

  if (tile === 'stone') {
    // Nahtloses Steinmuster: Fugenlinien laufen über Kachelkanten hinweg, keine Rahmen pro Kachel
    const splitTop = alt === 0 ? 23 : 17; // Fuge in der oberen Steinreihe (zusätzlich zur Fuge an der Kachelkante)
    const splitBot = alt === 0 ? 13 : 28; // Fuge in der unteren Reihe
    const hasCrack = (x * 5 + y * 7) % 3 === 0;
    return (
      <svg
        viewBox="0 0 40 40"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        {/* Leichte Tonunterschiede der Steine – bis zum Rand, ohne Lücken */}
        <rect x="0" y="0" width={splitTop} height="20" fill="rgba(255,255,255,0.03)" />
        <rect x={splitBot} y="20" width={40 - splitBot} height="20" fill="rgba(0,0,0,0.08)" />

        {/* Fugen: waagerecht auf Höhe 0 und 20, senkrecht versetzt */}
        <line x1="0" y1="0" x2="40" y2="0" stroke="rgba(0,0,0,0.30)" strokeWidth="0.8" />
        <line x1="0" y1="20" x2="40" y2="20" stroke="rgba(0,0,0,0.30)" strokeWidth="0.8" />
        <line x1="0" y1="0" x2="0" y2="20" stroke="rgba(0,0,0,0.28)" strokeWidth="0.8" />
        <line x1={splitTop} y1="0" x2={splitTop} y2="20" stroke="rgba(0,0,0,0.28)" strokeWidth="0.8" />
        <line x1={splitBot} y1="20" x2={splitBot} y2="40" stroke="rgba(0,0,0,0.28)" strokeWidth="0.8" />

        {/* Mineral flecks */}
        <circle cx={6 + variant * 2} cy="8" r="0.8" fill="rgba(255,255,255,0.14)" />
        <circle cx={32 - variant * 2} cy="12" r="0.7" fill="rgba(0,0,0,0.28)" />
        <circle cx={9 + variant} cy="31" r="0.9" fill="rgba(0,0,0,0.26)" />
        <circle cx="29" cy={27 + variant} r="0.7" fill="rgba(255,255,255,0.12)" />

        {/* Hairline stone crack */}
        {hasCrack && (
          <path
            d={alt === 0 ? 'M25 6 L29 10 L27 14 L32 17' : 'M4 25 L9 29 L7 34 L11 37'}
            fill="none"
            stroke="rgba(0,0,0,0.30)"
            strokeWidth="0.8"
            strokeLinecap="round"
          />
        )}
      </svg>
    );
  }

  if (tile === 'grass') {
    const ox = (variant * 3) % 7;
    return (
      <svg
        viewBox="0 0 40 40"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        {/* Subtle organic meadow patches */}
        <ellipse cx={12 + ox} cy="13" rx="8" ry="5" fill="rgba(165,235,120,0.07)" />
        <ellipse cx={28 - ox} cy="29" rx="9" ry="6" fill="rgba(10,30,10,0.16)" />

        {/* Grass blade tufts */}
        <path
          d={`M${8 + ox} 15 L${7 + ox} 10 M${9 + ox} 15 L${10 + ox} 9 M${10 + ox} 15 L${12 + ox} 11`}
          fill="none"
          stroke="rgba(175,240,130,0.26)"
          strokeWidth="0.9"
          strokeLinecap="round"
        />
        <path
          d={`M${27 - ox} 30 L${25 - ox} 25 M${28 - ox} 30 L${28 - ox} 24 M${29 - ox} 30 L${32 - ox} 26`}
          fill="none"
          stroke="rgba(15,45,15,0.38)"
          strokeWidth="0.9"
          strokeLinecap="round"
        />
        {alt === 0 && (
          <path
            d="M30 11 L29 7 M31 11 L33 8"
            fill="none"
            stroke="rgba(190,245,140,0.22)"
            strokeWidth="0.8"
            strokeLinecap="round"
          />
        )}
      </svg>
    );
  }

  if (tile === 'water') {
    return (
      <svg
        viewBox="0 0 40 40"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path
          d={
            alt === 0
              ? 'M3 10 Q10 7 17 10 T31 10 M7 24 Q15 21 23 24 T37 24 M4 34 Q12 31 20 34 T34 34'
              : 'M5 13 Q13 10 21 13 T36 13 M3 27 Q11 24 19 27 T35 27'
          }
          fill="none"
          stroke="rgba(186,230,253,0.22)"
          strokeWidth="1"
          strokeLinecap="round"
        />
        <circle cx={10 + variant * 6} cy={17} r="0.9" fill="rgba(224,242,254,0.35)" />
      </svg>
    );
  }

  if (tile === 'lava') {
    return (
      <svg
        viewBox="0 0 40 40"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path
          d="M2 8 L13 14 L22 9 L36 16 M4 28 L16 23 L26 30 L38 25"
          fill="none"
          stroke="rgba(254,240,138,0.55)"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <ellipse cx={12 + variant * 4} cy="19" rx="5" ry="3.2" fill="rgba(25,8,4,0.48)" />
        <ellipse cx={29 - variant * 3} cy="33" rx="6" ry="3.5" fill="rgba(25,8,4,0.45)" />
      </svg>
    );
  }

  return null;
};

interface BattleObjectIconProps {
  type: BattleObjectType;
  className?: string;
  torchColor?: TorchLightColor;
  x?: number;
  y?: number;
  allObjects?: Record<string, BattleObjectType>;
}

export const BattleObjectIcon: React.FC<BattleObjectIconProps> = ({
  type,
  className = 'h-full w-full',
  torchColor,
  x,
  y,
  allObjects,
}) => {
  // Gewählte Lichtfarbe – wird von allen Lichtquellen (Fackel, Lagerfeuer, Kohlebecken,
  // Kristall, Kronleuchter, Leuchtpilze) übernommen. Ohne Auswahl: warmes Feuerlicht.
  const preset = getTorchLightPreset(torchColor);
  switch (type) {
    case 'torch': {
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <circle cx="20" cy="18" r="14" fill={`rgba(${preset.rgb}, 0.28)`} />
          <line x1="20" y1="34" x2="20" y2="20" stroke="#78350F" strokeWidth="4" strokeLinecap="round" />
          <rect x="15" y="18" width="10" height="4" rx="1.5" fill="#475569" stroke="#1E293B" strokeWidth="1" />
          <path d="M20 5 C25 10 26 16 20 19 C14 16 15 10 20 5 Z" fill={preset.hex} />
          <path d="M20 8 C23 11 23.5 16 20 18 C16.5 16 17 11 20 8 Z" fill={preset.coreHex} />
          <circle cx="20" cy="14" r="2" fill="#FFFFFF" opacity="0.9" />
        </svg>
      );
    }

    case 'chest':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <rect x="8" y="12" width="24" height="17" rx="2.5" fill="rgba(0,0,0,0.45)" transform="translate(1.5,1.5)" />
          <rect x="8" y="12" width="24" height="17" rx="2.5" fill="#7C4A21" stroke="#3B210C" strokeWidth="1.5" />
          <line x1="8" y1="18" x2="32" y2="18" stroke="#3B210C" strokeWidth="1.4" />
          <rect x="12" y="12" width="3" height="17" fill="#D4A14B" />
          <rect x="25" y="12" width="3" height="17" fill="#D4A14B" />
          <rect x="18" y="16" width="4" height="5" rx="1" fill="#F5D08A" stroke="#78350F" strokeWidth="0.9" />
        </svg>
      );

    case 'barrel':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <circle cx="21" cy="21" r="11" fill="rgba(0,0,0,0.4)" />
          <circle cx="20" cy="20" r="11" fill="#854D22" stroke="#3B210C" strokeWidth="1.5" />
          <circle cx="20" cy="20" r="8.5" fill="none" stroke="#64748B" strokeWidth="1.4" />
          <line x1="12" y1="16" x2="28" y2="16" stroke="#4B2A10" strokeWidth="1" />
          <line x1="11" y1="20" x2="29" y2="20" stroke="#4B2A10" strokeWidth="1" />
          <line x1="12" y1="24" x2="28" y2="24" stroke="#4B2A10" strokeWidth="1" />
          <circle cx="24" cy="17" r="1.4" fill="#291608" />
        </svg>
      );

    case 'table':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <rect x="6" y="10" width="28" height="20" rx="2" fill="rgba(0,0,0,0.4)" transform="translate(1.5,1.5)" />
          <rect x="6" y="10" width="28" height="20" rx="2" fill="#8B5A2B" stroke="#4A2D11" strokeWidth="1.5" />
          <line x1="6" y1="16" x2="34" y2="16" stroke="#5C3A1B" strokeWidth="1" />
          <line x1="6" y1="23" x2="34" y2="23" stroke="#5C3A1B" strokeWidth="1" />
          {/* Little mug & parchment */}
          <rect x="22" y="14" width="7" height="9" rx="0.8" fill="#E5DEC9" opacity="0.85" />
          <circle cx="13" cy="22" r="2.4" fill="#94A3B8" stroke="#334155" strokeWidth="0.9" />
        </svg>
      );

    case 'chair':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <rect x="13" y="12" width="14" height="16" rx="2" fill="rgba(0,0,0,0.35)" transform="translate(1.2,1.2)" />
          <rect x="13" y="14" width="14" height="13" rx="2" fill="#9A6738" stroke="#4A2D11" strokeWidth="1.4" />
          <rect x="12" y="10" width="16" height="5" rx="1.5" fill="#5C3818" stroke="#361E0A" strokeWidth="1.2" />
        </svg>
      );

    case 'bed':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <rect x="9" y="6" width="22" height="28" rx="2.5" fill="rgba(0,0,0,0.4)" transform="translate(1.5,1.5)" />
          <rect x="9" y="6" width="22" height="28" rx="2.5" fill="#5C3A1B" stroke="#2D1A09" strokeWidth="1.5" />
          <rect x="12" y="9" width="16" height="6" rx="1.5" fill="#E2E8F0" />
          <rect x="11" y="16" width="18" height="16" rx="1" fill="#991B1B" stroke="#7F1D1D" strokeWidth="0.8" />
          <line x1="11" y1="20" x2="29" y2="20" stroke="#F87171" strokeWidth="0.8" opacity="0.5" />
        </svg>
      );

    case 'pillar':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <circle cx="21.5" cy="21.5" r="12" fill="rgba(0,0,0,0.45)" />
          <rect x="8" y="8" width="24" height="24" rx="4" fill="#475569" stroke="#1E293B" strokeWidth="1.5" />
          <circle cx="20" cy="20" r="9.5" fill="#64748B" stroke="#94A3B8" strokeWidth="1.2" />
          <circle cx="20" cy="20" r="5" fill="#475569" opacity="0.55" />
        </svg>
      );

    case 'altar':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <rect x="7" y="9" width="26" height="22" rx="2" fill="rgba(0,0,0,0.45)" transform="translate(1.5,1.5)" />
          <rect x="7" y="9" width="26" height="22" rx="2" fill="#475569" stroke="#1E293B" strokeWidth="1.5" />
          <rect x="10" y="12" width="20" height="16" rx="1" fill="#334155" stroke="#D4A14B" strokeWidth="1.2" />
          <circle cx="20" cy="20" r="4.5" fill="none" stroke="#F5D08A" strokeWidth="1.3" />
          <circle cx="20" cy="20" r="1.5" fill="#38BDF8" />
        </svg>
      );

    case 'tree':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <circle cx="22" cy="22" r="14" fill="rgba(0,0,0,0.38)" />
          <circle cx="16" cy="18" r="9" fill="#14532D" />
          <circle cx="25" cy="17" r="9" fill="#166534" />
          <circle cx="20" cy="25" r="9" fill="#15803D" />
          <circle cx="20" cy="18" r="8" fill="#22C55E" opacity="0.45" />
          <circle cx="20" cy="20" r="2.2" fill="#713F12" opacity="0.7" />
        </svg>
      );

    case 'campfire':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <circle cx="20" cy="22" r="12" fill={`rgba(${preset.rgb}, 0.2)`} />
          <path d="M12 28 L28 26 M14 24 L26 28" stroke="#451A03" strokeWidth="3" strokeLinecap="round" />
          <path d="M20 9 C16 16, 14 18, 17 24 C20 27, 23 25, 25 21 C27 17, 24 13, 20 9 Z" fill={preset.hex} opacity="0.9" />
          <path d="M20 14 C18 18, 17 20, 19 22 C21 24, 22 22, 23 20 C24 18, 22 16, 20 14 Z" fill={preset.coreHex} />
        </svg>
      );

    case 'brazier':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <ellipse cx="20" cy="30" rx="10" ry="4" fill="rgba(0,0,0,0.4)" />
          <path d="M11 18 L14 28 L26 28 L29 18 Z" fill="#334155" stroke="#1E293B" strokeWidth="1.2" />
          <ellipse cx="20" cy="18" rx="9" ry="3" fill="#0F172A" />
          <ellipse cx="20" cy="18" rx="7" ry="2" fill={preset.hex} opacity="0.85" />
          <path d="M17 12 C15 15, 17 17, 20 14 C23 17, 25 15, 23 12 Z" fill={preset.hex} />
          <path d="M19 13 C18.5 15, 19.5 16, 20 15 C20.5 16, 21.5 15, 21 13 Z" fill={preset.coreHex} />
        </svg>
      );

    case 'magic_crystal':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <ellipse cx="20" cy="32" rx="8" ry="4" fill={`rgba(${preset.rgb}, 0.25)`} />
          <polygon points="20,6 14,24 20,30 26,24" fill={preset.hex} stroke="rgba(15,23,42,0.45)" strokeWidth="1" />
          <polygon points="20,6 17,24 20,30" fill={preset.coreHex} opacity="0.8" />
          <polygon points="12,14 9,28 15,31" fill={preset.hex} stroke="rgba(15,23,42,0.45)" strokeWidth="0.8" opacity="0.75" />
          <polygon points="28,16 25,30 31,28" fill={preset.hex} stroke="rgba(15,23,42,0.45)" strokeWidth="0.8" opacity="0.9" />
        </svg>
      );

    case 'chandelier':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <circle cx="20" cy="20" r="14" fill="none" stroke="#334155" strokeWidth="2" strokeDasharray="3 3" />
          <circle cx="20" cy="20" r="3" fill="#1E293B" />
          <circle cx="20" cy="7" r="4" fill={`rgba(${preset.rgb}, 0.3)`} />
          <circle cx="8" cy="20" r="4" fill={`rgba(${preset.rgb}, 0.3)`} />
          <circle cx="32" cy="20" r="4" fill={`rgba(${preset.rgb}, 0.3)`} />
          <circle cx="20" cy="33" r="4" fill={`rgba(${preset.rgb}, 0.3)`} />
          <circle cx="20" cy="7" r="2" fill={preset.hex} />
          <circle cx="8" cy="20" r="2" fill={preset.hex} />
          <circle cx="32" cy="20" r="2" fill={preset.hex} />
          <circle cx="20" cy="33" r="2" fill={preset.hex} />
          <circle cx="20" cy="7" r="0.9" fill={preset.coreHex} />
          <circle cx="8" cy="20" r="0.9" fill={preset.coreHex} />
          <circle cx="32" cy="20" r="0.9" fill={preset.coreHex} />
          <circle cx="20" cy="33" r="0.9" fill={preset.coreHex} />
        </svg>
      );

    case 'bookshelf':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <rect x="7" y="6" width="26" height="28" rx="2" fill="#451A03" stroke="#291608" strokeWidth="1.5" />
          <rect x="9" y="8" width="22" height="24" fill="#1E1006" />
          <line x1="9" y1="16" x2="31" y2="16" stroke="#291608" strokeWidth="2" />
          <line x1="9" y1="24" x2="31" y2="24" stroke="#291608" strokeWidth="2" />
          <rect x="11" y="10" width="3" height="6" fill="#DC2626" />
          <rect x="15" y="11" width="2" height="5" fill="#2563EB" />
          <rect x="18" y="9" width="4" height="7" fill="#16A34A" />
          <rect x="11" y="18" width="3" height="6" fill="#9333EA" />
          <rect x="15" y="19" width="5" height="5" fill="#D97706" />
        </svg>
      );

    case 'wardrobe':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <rect x="8" y="7" width="24" height="26" rx="2" fill="#5C3A1B" stroke="#2B1506" strokeWidth="1.5" />
          <line x1="20" y1="7" x2="20" y2="33" stroke="#2B1506" strokeWidth="1.5" />
          <circle cx="18" cy="20" r="1" fill="#D4A14B" />
          <circle cx="22" cy="20" r="1" fill="#D4A14B" />
        </svg>
      );

    case 'weapon_rack':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <rect x="10" y="8" width="20" height="24" rx="2" fill="#3E2723" stroke="#1B120E" strokeWidth="1.4" />
          <line x1="14" y1="14" x2="26" y2="26" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
          <circle cx="26" cy="26" r="1.5" fill="#B45309" />
          <line x1="26" y1="14" x2="14" y2="26" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'desk':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <rect x="7" y="11" width="26" height="18" rx="2" fill="#78350F" stroke="#451A03" strokeWidth="1.4" />
          <rect x="14" y="14" width="8" height="6" rx="0.5" fill="#FEF3C7" />
          <circle cx="26" cy="17" r="2.5" fill="#0284C7" />
        </svg>
      );

    case 'throne':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <ellipse cx="20" cy="30" rx="12" ry="6" fill="rgba(0,0,0,0.4)" />
          <path d="M12 34 L12 10 C12 6, 28 6, 28 10 L28 34 Z" fill="#7F1D1D" stroke="#450A0A" strokeWidth="1.5" />
          <path d="M14 32 L14 11 C14 8, 26 8, 26 11 L26 32 Z" fill="#991B1B" />
          <rect x="10" y="24" width="20" height="8" rx="2" fill="#B91C1C" stroke="#450A0A" strokeWidth="1.2" />
          <circle cx="20" cy="11" r="2.5" fill="#FBBF24" />
        </svg>
      );

    case 'coffin':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <ellipse cx="20" cy="30" rx="11" ry="5" fill="rgba(0,0,0,0.4)" />
          <polygon points="20,6 28,12 28,30 12,30 12,12" fill="#475569" stroke="#1E293B" strokeWidth="1.4" />
          <polygon points="20,9 25,14 25,27 15,27 15,14" fill="#334155" />
          <line x1="20" y1="12" x2="20" y2="25" stroke="#94A3B8" strokeWidth="1.2" />
          <line x1="16" y1="16" x2="24" y2="16" stroke="#94A3B8" strokeWidth="1.2" />
        </svg>
      );

    case 'cage':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <rect x="8" y="8" width="24" height="26" rx="2" fill="none" stroke="#334155" strokeWidth="2.5" />
          <line x1="14" y1="8" x2="14" y2="34" stroke="#64748B" strokeWidth="1.5" />
          <line x1="20" y1="8" x2="20" y2="34" stroke="#64748B" strokeWidth="1.5" />
          <line x1="26" y1="8" x2="26" y2="34" stroke="#64748B" strokeWidth="1.5" />
          <line x1="8" y1="20" x2="32" y2="20" stroke="#64748B" strokeWidth="1.5" />
        </svg>
      );

    case 'bush':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <circle cx="20" cy="22" r="13" fill="rgba(0,0,0,0.35)" />
          <circle cx="15" cy="20" r="9" fill="#166534" />
          <circle cx="25" cy="19" r="9" fill="#15803D" />
          <circle cx="20" cy="24" r="9" fill="#22C55E" opacity="0.8" />
        </svg>
      );

    case 'boulder':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <ellipse cx="20" cy="23" rx="13" ry="10" fill="rgba(0,0,0,0.4)" />
          <path d="M9 24 C8 15, 14 10, 23 12 C32 14, 34 22, 31 29 C28 35, 11 32, 9 24 Z" fill="#64748B" stroke="#334155" strokeWidth="1.5" />
          <path d="M12 21 C15 14, 25 15, 27 22" fill="none" stroke="#94A3B8" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );

    case 'glow_mushroom':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <ellipse cx="20" cy="30" rx="9" ry="4" fill={`rgba(${preset.rgb}, 0.25)`} />
          <path d="M18 20 L18 32 M22 22 L22 32" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
          <path d="M13 18 C13 10, 27 10, 27 18 Z" fill={preset.hex} stroke="rgba(15,23,42,0.45)" strokeWidth="1" />
          <circle cx="17" cy="14" r="1" fill={preset.coreHex} />
          <circle cx="23" cy="15" r="1.2" fill={preset.coreHex} />
          <circle cx="20" cy="12" r="0.8" fill={preset.coreHex} />
        </svg>
      );

    case 'well':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <circle cx="20" cy="22" r="13" fill="rgba(0,0,0,0.4)" />
          <circle cx="20" cy="22" r="11" fill="#475569" stroke="#1E293B" strokeWidth="1.5" />
          <circle cx="20" cy="22" r="7" fill="#0284C7" />
          <line x1="11" y1="13" x2="11" y2="31" stroke="#5C3A1B" strokeWidth="2" />
          <line x1="29" y1="13" x2="29" y2="31" stroke="#5C3A1B" strokeWidth="2" />
          <line x1="11" y1="13" x2="29" y2="13" stroke="#78350F" strokeWidth="2" />
        </svg>
      );

    case 'spike_trap':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <rect x="7" y="7" width="26" height="26" rx="2" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
          <polygon points="20,10 22,18 20,22 18,18" fill="#E2E8F0" stroke="#0F172A" strokeWidth="0.8" />
          <polygon points="12,18 16,21 14,24 11,21" fill="#CBD5E1" stroke="#0F172A" strokeWidth="0.8" />
          <polygon points="28,18 29,21 26,24 24,21" fill="#CBD5E1" stroke="#0F172A" strokeWidth="0.8" />
          <polygon points="20,26 23,30 20,32 17,30" fill="#E2E8F0" stroke="#0F172A" strokeWidth="0.8" />
        </svg>
      );

    case 'magic_glyph':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <circle cx="20" cy="20" r="15" fill="rgba(59,130,246,0.15)" stroke="#3B82F6" strokeWidth="1.2" strokeDasharray="4 2" />
          <circle cx="20" cy="20" r="10" fill="none" stroke="#60A5FA" strokeWidth="1" />
          <polygon points="20,8 28,26 12,26" fill="none" stroke="#9333EA" strokeWidth="1.2" />
          <circle cx="20" cy="20" r="2" fill="#3B82F6" />
        </svg>
      );

    case 'web':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <line x1="5" y1="5" x2="35" y2="35" stroke="#E2E8F0" strokeWidth="0.8" opacity="0.7" />
          <line x1="35" y1="5" x2="5" y2="35" stroke="#E2E8F0" strokeWidth="0.8" opacity="0.7" />
          <line x1="20" y1="5" x2="20" y2="35" stroke="#E2E8F0" strokeWidth="0.8" opacity="0.7" />
          <line x1="5" y1="20" x2="35" y2="20" stroke="#E2E8F0" strokeWidth="0.8" opacity="0.7" />
          <path d="M 20 10 Q 25 15, 30 20 Q 25 25, 20 30 Q 15 25, 10 20 Q 15 15, 20 10 Z" fill="none" stroke="#F8FAFC" strokeWidth="1" opacity="0.8" />
        </svg>
      );

    case 'trap':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <rect x="9" y="9" width="22" height="22" rx="2" fill="#1E293B" stroke="#64748B" strokeWidth="1.4" />
          <line x1="12" y1="12" x2="28" y2="28" stroke="#94A3B8" strokeWidth="1.4" />
          <line x1="28" y1="12" x2="12" y2="28" stroke="#94A3B8" strokeWidth="1.4" />
          <circle cx="14" cy="14" r="1.8" fill="#CBD5E1" />
          <circle cx="26" cy="14" r="1.8" fill="#CBD5E1" />
          <circle cx="14" cy="26" r="1.8" fill="#CBD5E1" />
          <circle cx="26" cy="26" r="1.8" fill="#CBD5E1" />
          <circle cx="20" cy="20" r="2.5" fill="#EF4444" opacity="0.85" />
        </svg>
      );

    case 'skeleton':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <ellipse cx="20" cy="22" rx="10" ry="8" fill="rgba(0,0,0,0.3)" />
          {/* Skull */}
          <circle cx="16" cy="18" r="4" fill="#E2E8F0" stroke="#475569" strokeWidth="0.8" />
          <circle cx="15" cy="17" r="0.9" fill="#0F172A" />
          <circle cx="17.5" cy="17" r="0.9" fill="#0F172A" />
          {/* Spine & Ribs */}
          <path d="M19 21 L28 26" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
          <line x1="21" y1="21" x2="24" y2="18" stroke="#CBD5E1" strokeWidth="1.2" strokeLinecap="round" />
          <line x1="23" y1="23" x2="27" y2="21" stroke="#CBD5E1" strokeWidth="1.2" strokeLinecap="round" />
          <line x1="25" y1="25" x2="29" y2="24" stroke="#CBD5E1" strokeWidth="1.2" strokeLinecap="round" />
          {/* Bones scattered */}
          <line x1="12" y1="27" x2="20" y2="31" stroke="#CBD5E1" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="12" cy="27" r="1.2" fill="#E2E8F0" />
          <circle cx="20" cy="31" r="1.2" fill="#E2E8F0" />
        </svg>
      );

    case 'grave':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <ellipse cx="20" cy="24" rx="12" ry="7" fill="#3E2723" stroke="#271C12" strokeWidth="1" />
          <ellipse cx="20" cy="23" rx="9" ry="5" fill="#4E342E" />
          {/* Wooden cross on grave */}
          <line x1="20" y1="10" x2="20" y2="26" stroke="#5D4037" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="15" y1="15" x2="25" y2="15" stroke="#5D4037" strokeWidth="2" strokeLinecap="round" />
          <circle cx="20" cy="10" r="1.5" fill="#3E2723" />
        </svg>
      );

    case 'gravestone':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <ellipse cx="20" cy="30" rx="11" ry="5" fill="rgba(0,0,0,0.35)" />
          {/* Stone headstone */}
          <path d="M12 32 L12 16 C12 10, 28 10, 28 16 L28 32 Z" fill="#64748B" stroke="#334155" strokeWidth="1.4" />
          <path d="M14 30 L14 17 C14 12, 26 12, 26 17 L26 30 Z" fill="#475569" />
          {/* Etched Cross */}
          <line x1="20" y1="18" x2="20" y2="26" stroke="#94A3B8" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="17" y1="21" x2="23" y2="21" stroke="#94A3B8" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case 'stairs_up':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <rect x="5" y="5" width="30" height="30" rx="2.5" fill="#1E2430" stroke="#78512A" strokeWidth="1.5" />
          {/* Ascending stone/wood steps getting brighter toward the top */}
          <rect x="7" y="28" width="26" height="5" fill="#4A321D" />
          <rect x="7" y="22.5" width="26" height="5" fill="#634326" />
          <rect x="7" y="17" width="26" height="5" fill="#7D5632" />
          <rect x="7" y="11.5" width="26" height="5" fill="#996B40" />
          <rect x="7" y="6.5" width="26" height="4.5" fill="#B68352" />
          {/* Side banisters */}
          <line x1="7" y1="6.5" x2="7" y2="33" stroke="#D4A14B" strokeWidth="1.4" />
          <line x1="33" y1="6.5" x2="33" y2="33" stroke="#D4A14B" strokeWidth="1.4" />
          {/* Upward directional arrow */}
          <path
            d="M20 9 L25 16 L21.8 16 L21.8 29 L18.2 29 L18.2 16 L15 16 Z"
            fill="#FDE68A"
            stroke="#0D1015"
            strokeWidth="1"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'stairs_down':
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <rect x="5" y="5" width="30" height="30" rx="2.5" fill="#090C11" stroke="#475569" strokeWidth="1.5" />
          {/* Descending steps fading into shadow at bottom */}
          <rect x="7" y="6.5" width="26" height="4.5" fill="#78512A" />
          <rect x="7" y="11.5" width="26" height="5" fill="#5C3D21" />
          <rect x="7" y="17" width="26" height="5" fill="#412B18" />
          <rect x="7" y="22.5" width="26" height="5" fill="#2A1D12" />
          <rect x="7" y="28" width="26" height="5" fill="#130E0A" />
          {/* Side banisters */}
          <line x1="7" y1="6.5" x2="7" y2="33" stroke="#94A3B8" strokeWidth="1.3" />
          <line x1="33" y1="6.5" x2="33" y2="33" stroke="#94A3B8" strokeWidth="1.3" />
          {/* Downward directional arrow */}
          <path
            d="M20 31 L25 24 L21.8 24 L21.8 11 L18.2 11 L18.2 24 L15 24 Z"
            fill="#7DD3FC"
            stroke="#0D1015"
            strokeWidth="1"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'blood_splatter': {
      const posX = x ?? 3;
      const posY = y ?? 7;
      const rot = ((posX * 19 + posY * 31) % 4) * 90;
      const alt = (posX + posY) % 3;
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <g transform={`rotate(${rot} 20 20)`}>
            {/* Fine outward spatter droplets */}
            <circle cx="8" cy="9" r="1.3" fill="#6B0F1A" opacity="0.85" />
            <circle cx="6" cy="18" r="0.9" fill="#991B1B" opacity="0.9" />
            <circle cx="32" cy="7" r="1.1" fill="#7F1D1D" opacity="0.9" />
            <circle cx="35" cy="19" r="1.4" fill="#6B0F1A" opacity="0.85" />
            <circle cx="10" cy="33" r="1.2" fill="#7F1D1D" opacity="0.8" />
            <circle cx="29" cy="32" r="1.5" fill="#580505" opacity="0.9" />
            <circle cx="16" cy="36" r="0.8" fill="#991B1B" opacity="0.75" />
            <circle cx="34" cy="27" r="0.9" fill="#7F1D1D" opacity="0.8" />
            <circle cx="14" cy="5" r="0.8" fill="#580505" opacity="0.8" />

            {/* Dynamic impact splatter streaks */}
            <path
              d={
                alt === 0
                  ? 'M20 20 Q12 14 7 13 M20 20 Q26 12 31 8 M20 20 Q28 26 33 28 M20 20 Q13 27 9 32'
                  : alt === 1
                  ? 'M20 20 Q11 17 6 18 M20 20 Q27 10 33 7 M20 20 Q31 22 36 21 M20 20 Q14 29 11 35'
                  : 'M20 20 Q14 11 9 8 M20 20 Q29 14 34 11 M20 20 Q25 29 28 34 M20 20 Q11 25 7 28'
              }
              fill="none"
              stroke="#7F1D1D"
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity="0.85"
            />

            {/* Central main splatter pool with jagged edges */}
            <path
              d="M17 13 C23 11 27 14 28 18 C29 21 26 25 24 27 C21 30 16 29 14 26 C11 23 12 16 17 13 Z"
              fill="#580505"
            />
            <path
              d="M18 15 C22 13 25 15 26 18 C27 21 24 24 22 25 C19 27 16 26 15 24 C13 21 14 17 18 15 Z"
              fill="#7F1D1D"
              opacity="0.9"
            />
            {/* Specular wet highlight */}
            <circle cx="21" cy="18" r="1.8" fill="#EF4444" opacity="0.45" />
            <circle cx="22" cy="17" r="0.8" fill="#FCA5A5" opacity="0.6" />
          </g>
        </svg>
      );
    }

    case 'blood_pool': {
      const posX = x ?? 4;
      const posY = y ?? 8;
      const rot = ((posX * 13 + posY * 23) % 4) * 90;
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <g transform={`rotate(${rot} 20 20)`}>
            {/* Sub-surface soaking halo */}
            <ellipse cx="20" cy="20" rx="14" ry="12" fill="#3B0707" opacity="0.4" />

            {/* Droplets around perimeter */}
            <circle cx="6" cy="15" r="1.2" fill="#580505" opacity="0.8" />
            <circle cx="34" cy="14" r="1.4" fill="#6B0F1A" opacity="0.85" />
            <circle cx="33" cy="28" r="1.1" fill="#7F1D1D" opacity="0.9" />
            <circle cx="9" cy="29" r="1.3" fill="#580505" opacity="0.85" />
            <circle cx="21" cy="5" r="1" fill="#7F1D1D" opacity="0.8" />
            <circle cx="23" cy="35" r="1.2" fill="#580505" opacity="0.8" />

            {/* Main puddle blob */}
            <path
              d="M12 16 C9 11 17 8 24 9 C30 10 33 15 31 22 C29 29 23 32 16 30 C10 28 8 22 12 16 Z"
              fill="#4A0505"
            />
            <path
              d="M14 17 C11 13 18 10 23 11 C28 12 30 16 29 21 C27 27 22 29 17 28 C12 26 11 21 14 17 Z"
              fill="#7F1D1D"
              opacity="0.88"
            />

            {/* Thick coagulated blood clot center */}
            <ellipse cx="21" cy="19" rx="6" ry="4.5" fill="#380404" />
            {/* Wet specular light sheen */}
            <ellipse cx="19" cy="17" rx="4" ry="2" fill="#DC2626" opacity="0.4" />
            <ellipse cx="18" cy="16.5" rx="1.8" ry="0.9" fill="#FCA5A5" opacity="0.55" />
          </g>
        </svg>
      );
    }

    case 'blood_trail': {
      const cx = x ?? 0;
      const cy = y ?? 0;
      const isTrail = (nx: number, ny: number) => allObjects?.[`${nx},${ny}`] === 'blood_trail';

      const left = x !== undefined && y !== undefined ? isTrail(cx - 1, cy) : false;
      const right = x !== undefined && y !== undefined ? isTrail(cx + 1, cy) : false;
      const up = x !== undefined && y !== undefined ? isTrail(cx, cy - 1) : false;
      const down = x !== undefined && y !== undefined ? isTrail(cx, cy + 1) : false;

      const count = (left ? 1 : 0) + (right ? 1 : 0) + (up ? 1 : 0) + (down ? 1 : 0);

      // Icon preview or isolated single cell
      if (count === 0) {
        return (
          <svg viewBox="0 0 40 40" className={className}>
            <path
              d="M 6 22 C 12 16, 22 24, 34 18 L 34 26 C 22 30, 12 24, 6 28 Z"
              fill="#4A0505"
              opacity="0.9"
            />
            <path d="M 5 20 Q 20 23, 35 18" stroke="#380404" strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M 6 24 Q 21 26, 35 22" stroke="#7F1D1D" strokeWidth="3" strokeLinecap="round" fill="none" />
            <circle cx="12" cy="15" r="1.5" fill="#7F1D1D" />
            <circle cx="28" cy="28" r="1.8" fill="#580505" />
          </svg>
        );
      }

      // Horizontal straight
      if ((left || right) && !up && !down) {
        return (
          <svg viewBox="0 0 40 40" className={className}>
            <path
              d="M 0 10 C 10 8, 30 12, 40 10 L 40 30 C 30 32, 10 28, 0 30 Z"
              fill="#4A0505"
              opacity="0.95"
            />
            <path
              d="M 0 14 C 15 12, 25 18, 40 13 L 40 27 C 25 22, 15 28, 0 26 Z"
              fill="#7F1D1D"
              opacity="0.9"
            />
            <path d="M 0 17 Q 20 21, 40 17" stroke="#380404" strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M 0 21 Q 20 19, 40 22" stroke="#EF4444" strokeWidth="1.2" strokeLinecap="round" opacity="0.5" fill="none" />
            <circle cx="20" cy="19" r="1.5" fill="#380404" />
          </svg>
        );
      }

      // Vertical straight
      if ((up || down) && !left && !right) {
        return (
          <svg viewBox="0 0 40 40" className={className}>
            <path
              d="M 10 0 C 8 10, 12 30, 10 40 L 30 40 C 32 30, 28 10, 30 0 Z"
              fill="#4A0505"
              opacity="0.95"
            />
            <path
              d="M 14 0 C 12 15, 18 25, 13 40 L 27 40 C 22 25, 28 15, 26 0 Z"
              fill="#7F1D1D"
              opacity="0.9"
            />
            <path d="M 17 0 Q 21 20, 17 40" stroke="#380404" strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M 21 0 Q 19 20, 22 40" stroke="#EF4444" strokeWidth="1.2" strokeLinecap="round" opacity="0.5" fill="none" />
            <circle cx="20" cy="20" r="1.5" fill="#380404" />
          </svg>
        );
      }

      // Corner Left & Down
      if (left && down && !right && !up) {
        return (
          <svg viewBox="0 0 40 40" className={className}>
            <path d="M 0 10 C 15 10, 30 20, 30 40 L 10 40 C 10 25, 5 15, 0 30 Z" fill="#4A0505" opacity="0.95" />
            <path d="M 0 14 C 18 14, 26 22, 26 40 L 14 40 C 14 24, 8 18, 0 20 Z" fill="#7F1D1D" opacity="0.9" />
            <path d="M 0 17 Q 18 17, 21 40" stroke="#380404" strokeWidth="4" strokeLinecap="round" fill="none" />
            <circle cx="16" cy="28" r="1.5" fill="#380404" />
          </svg>
        );
      }

      // Corner Left & Up
      if (left && up && !right && !down) {
        return (
          <svg viewBox="0 0 40 40" className={className}>
            <path d="M 0 30 C 15 30, 30 20, 30 0 L 10 0 C 10 15, 5 25, 0 10 Z" fill="#4A0505" opacity="0.95" />
            <path d="M 0 26 C 18 26, 26 18, 26 0 L 14 0 C 14 16, 8 22, 0 20 Z" fill="#7F1D1D" opacity="0.9" />
            <path d="M 0 23 Q 18 23, 21 0" stroke="#380404" strokeWidth="4" strokeLinecap="round" fill="none" />
            <circle cx="16" cy="12" r="1.5" fill="#380404" />
          </svg>
        );
      }

      // Corner Right & Down
      if (right && down && !left && !up) {
        return (
          <svg viewBox="0 0 40 40" className={className}>
            <path d="M 40 10 C 25 10, 10 20, 10 40 L 30 40 C 30 25, 35 15, 40 30 Z" fill="#4A0505" opacity="0.95" />
            <path d="M 40 14 C 22 14, 14 22, 14 40 L 26 40 C 26 24, 32 18, 40 20 Z" fill="#7F1D1D" opacity="0.9" />
            <path d="M 40 17 Q 22 17, 19 40" stroke="#380404" strokeWidth="4" strokeLinecap="round" fill="none" />
            <circle cx="24" cy="28" r="1.5" fill="#380404" />
          </svg>
        );
      }

      // Corner Right & Up
      if (right && up && !left && !down) {
        return (
          <svg viewBox="0 0 40 40" className={className}>
            <path d="M 40 30 C 25 30, 10 20, 10 0 L 30 0 C 30 15, 35 25, 40 10 Z" fill="#4A0505" opacity="0.95" />
            <path d="M 40 26 C 22 26, 14 18, 14 0 L 26 0 C 26 16, 32 22, 40 20 Z" fill="#7F1D1D" opacity="0.9" />
            <path d="M 40 23 Q 22 23, 19 0" stroke="#380404" strokeWidth="4" strokeLinecap="round" fill="none" />
            <circle cx="24" cy="12" r="1.5" fill="#380404" />
          </svg>
        );
      }

      // T-crossing / crossroad / multi-direction
      return (
        <svg viewBox="0 0 40 40" className={className}>
          <path
            d="M 0 10 C 10 12, 30 10, 40 12 L 40 28 C 30 30, 10 28, 0 30 Z"
            fill="#4A0505"
            opacity="0.95"
          />
          {up && (
            <path d="M 10 0 L 10 20 L 30 20 L 30 0 Z" fill="#4A0505" opacity="0.95" />
          )}
          {down && (
            <path d="M 10 40 L 10 20 L 30 20 L 30 40 Z" fill="#4A0505" opacity="0.95" />
          )}
          <path d="M 0 17 Q 20 21, 40 17" stroke="#380404" strokeWidth="4" strokeLinecap="round" fill="none" />
          {up && <path d="M 20 0 L 20 20" stroke="#380404" strokeWidth="3.5" strokeLinecap="round" fill="none" />}
          {down && <path d="M 20 20 L 20 40" stroke="#380404" strokeWidth="3.5" strokeLinecap="round" fill="none" />}
          <ellipse cx="20" cy="20" rx="5" ry="4" fill="#2B0505" />
          <circle cx="20" cy="20" r="1.8" fill="#EF4444" opacity="0.65" />
        </svg>
      );
    }
  }
};

interface BattleObjectLayerProps {
  objectType?: BattleObjectType;
  torchColor?: TorchLightColor;
  x?: number;
  y?: number;
  allObjects?: Record<string, BattleObjectType>;
}

export const BattleObjectLayer: React.FC<BattleObjectLayerProps> = ({
  objectType,
  torchColor,
  x,
  y,
  allObjects,
}) => {
  if (!objectType) return null;
  const torchPreset = isLightSource(objectType) ? getTorchLightPreset(torchColor) : null;

  return (
    <div className="pointer-events-none absolute inset-0 z-[5] flex items-center justify-center p-0.5">
      {torchPreset && (
        <div
          className="pointer-events-none absolute -inset-3 rounded-full"
          style={{
            background: `radial-gradient(circle, rgba(${torchPreset.rgb}, 0.34) 0%, rgba(${torchPreset.rgb}, 0.12) 48%, transparent 74%)`,
          }}
        />
      )}
      <BattleObjectIcon
        type={objectType}
        torchColor={torchColor}
        x={x}
        y={y}
        allObjects={allObjects}
        className="relative h-full w-full drop-shadow-sm"
      />
    </div>
  );
};

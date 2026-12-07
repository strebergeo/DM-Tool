export function abilityMod(score: number): number {
  return Math.floor((score - 10) / 2);
}

export function formatMod(mod: number): string {
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

export function rollDie(sides: number): number {
  return Math.floor(Math.random() * sides) + 1;
}

export interface ParsedRollResult {
  formula: string;
  rolls: number[];
  modifier: number;
  total: number;
}

/**
 * Parses expressions like "2W6+3", "1d20-1", "4W8", "1W20 + 5"
 */
export function rollFormula(rawFormula: string): ParsedRollResult {
  const cleaned = rawFormula.replace(/\s+/g, '').replace(/[wW]/g, 'd');
  const match = cleaned.match(/^(\d*)d(\d+)([+-]\d+)?$/i);
  if (!match) {
    const flat = parseInt(cleaned, 10);
    if (!Number.isNaN(flat)) {
      return { formula: rawFormula, rolls: [], modifier: flat, total: flat };
    }
    const r = rollDie(20);
    return { formula: '1W20', rolls: [r], modifier: 0, total: r };
  }

  const count = Math.min(50, Math.max(1, parseInt(match[1] || '1', 10)));
  const sides = Math.min(1000, Math.max(2, parseInt(match[2], 10)));
  const modifier = match[3] ? parseInt(match[3], 10) : 0;

  const rolls: number[] = [];
  let sum = 0;
  for (let i = 0; i < count; i++) {
    const val = rollDie(sides);
    rolls.push(val);
    sum += val;
  }

  return {
    formula: `${count}W${sides}${modifier === 0 ? '' : modifier > 0 ? `+${modifier}` : modifier}`,
    rolls,
    modifier,
    total: sum + modifier,
  };
}

export function rollD20(
  modifier = 0,
  mode: 'normal' | 'advantage' | 'disadvantage' = 'normal'
): ParsedRollResult & { mode: 'normal' | 'advantage' | 'disadvantage' } {
  if (mode === 'normal') {
    const r = rollDie(20);
    return {
      formula: `1W20${modifier === 0 ? '' : formatMod(modifier)}`,
      rolls: [r],
      modifier,
      total: r + modifier,
      mode,
    };
  }
  const r1 = rollDie(20);
  const r2 = rollDie(20);
  const chosen = mode === 'advantage' ? Math.max(r1, r2) : Math.min(r1, r2);
  return {
    formula: `2W20 (${mode === 'advantage' ? 'Vorteil' : 'Nachteil'})${modifier === 0 ? '' : formatMod(modifier)}`,
    rolls: [r1, r2],
    modifier,
    total: chosen + modifier,
    mode,
  };
}

export function createId(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}

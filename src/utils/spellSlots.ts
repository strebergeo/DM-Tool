import { CharacterClassEntry, SpellSlotLevel } from '../types/dnd';

// Standard D&D 5e (2024) Full Caster table (levels 1-20), slot counts for Spell Levels 1-9
const FULL_CASTER_TABLE: number[][] = [
  [2], // 1
  [3], // 2
  [4, 2], // 3
  [4, 3], // 4
  [4, 3, 2], // 5
  [4, 3, 3], // 6
  [4, 3, 3, 1], // 7
  [4, 3, 3, 2], // 8
  [4, 3, 3, 3, 1], // 9
  [4, 3, 3, 3, 2], // 10
  [4, 3, 3, 3, 2, 1], // 11
  [4, 3, 3, 3, 2, 1], // 12
  [4, 3, 3, 3, 2, 1, 1], // 13
  [4, 3, 3, 3, 2, 1, 1], // 14
  [4, 3, 3, 3, 2, 1, 1, 1], // 15
  [4, 3, 3, 3, 2, 1, 1, 1], // 16
  [4, 3, 3, 3, 2, 1, 1, 1, 1], // 17
  [4, 3, 3, 3, 3, 1, 1, 1, 1], // 18
  [4, 3, 3, 3, 3, 2, 1, 1, 1], // 19
  [4, 3, 3, 3, 3, 2, 2, 1, 1], // 20
];

// D&D 5e 2024 Half Caster table (Paladin, Waldläufer, Konstrukteur — Zauberwirken ab Stufe 1)
const HALF_CASTER_TABLE: number[][] = [
  [2], // 1
  [2], // 2
  [3], // 3
  [3], // 4
  [4, 2], // 5
  [4, 2], // 6
  [4, 3], // 7
  [4, 3], // 8
  [4, 3, 2], // 9
  [4, 3, 2], // 10
  [4, 3, 3], // 11
  [4, 3, 3], // 12
  [4, 3, 3, 1], // 13
  [4, 3, 3, 1], // 14
  [4, 3, 3, 2], // 15
  [4, 3, 3, 2], // 16
  [4, 3, 3, 3, 1], // 17
  [4, 3, 3, 3, 1], // 18
  [4, 3, 3, 3, 2], // 19
  [4, 3, 3, 3, 2], // 20
];

// Third Caster table (Mystischer Ritter / Eldritch Knight, Arkaner Betrüger / Arcane Trickster)
const THIRD_CASTER_TABLE: number[][] = [
  [], // 1
  [], // 2
  [2], // 3
  [3], // 4
  [3], // 5
  [3], // 6
  [4, 2], // 7
  [4, 2], // 8
  [4, 2], // 9
  [4, 3], // 10
  [4, 3], // 11
  [4, 3], // 12
  [4, 3, 2], // 13
  [4, 3, 2], // 14
  [4, 3, 2], // 15
  [4, 3, 3], // 16
  [4, 3, 3], // 17
  [4, 3, 3], // 18
  [4, 3, 3, 1], // 19
  [4, 3, 3, 1], // 20
];

// Warlock / Hexenmeister Pact Magic progression: [slotLevel, slotCount]
const PACT_MAGIC_TABLE: [number, number][] = [
  [1, 1], // 1
  [1, 2], // 2
  [2, 2], // 3
  [2, 2], // 4
  [3, 2], // 5
  [3, 2], // 6
  [4, 2], // 7
  [4, 2], // 8
  [5, 2], // 9
  [5, 2], // 10
  [5, 3], // 11
  [5, 3], // 12
  [5, 3], // 13
  [5, 3], // 14
  [5, 3], // 15
  [5, 3], // 16
  [5, 4], // 17
  [5, 4], // 18
  [5, 4], // 19
  [5, 4], // 20
];

export type CasterProgression = 'full' | 'half' | 'third' | 'pact' | 'none' | 'unknown';

export function detectCasterProgression(className: string, subclass = ''): CasterProgression {
  const cls = className.trim().toLowerCase();
  const sub = subclass.trim().toLowerCase();

  if (
    sub.includes('mystisch') ||
    sub.includes('eldritch') ||
    sub.includes('arkaner betrüger') ||
    sub.includes('arkaner gauner') ||
    sub.includes('arcane trickster') ||
    cls.includes('mystisch') ||
    cls.includes('eldritch') ||
    cls.includes('arkaner betrüger') ||
    cls.includes('arcane trickster')
  ) {
    return 'third';
  }

  if (cls.includes('hexenmeister') || cls.includes('warlock')) {
    return 'pact';
  }

  if (
    cls.includes('barde') ||
    cls.includes('bardin') ||
    cls.includes('bard') ||
    cls.includes('kleriker') ||
    cls.includes('cleric') ||
    cls.includes('druide') ||
    cls.includes('druidin') ||
    cls.includes('druid') ||
    cls.includes('zauberer') ||
    cls.includes('zauberin') ||
    cls.includes('sorcerer') ||
    cls.includes('magier') ||
    cls.includes('wizard')
  ) {
    return 'full';
  }

  if (
    cls.includes('paladin') ||
    cls.includes('waldläufer') ||
    cls.includes('ranger') ||
    cls.includes('artificer') ||
    cls.includes('konstrukteur') ||
    cls.includes('magieschmied')
  ) {
    return 'half';
  }

  if (
    cls.includes('barbar') ||
    cls.includes('kämpfer') ||
    cls.includes('fighter') ||
    cls.includes('mönch') ||
    cls.includes('monk') ||
    cls.includes('schurke') ||
    cls.includes('schurkin') ||
    cls.includes('rogue')
  ) {
    return 'none';
  }

  return 'unknown';
}

export function getProficiencyBonusForLevel(level: number): number {
  const clamped = Math.max(1, Math.min(20, Math.floor(level) || 1));
  return Math.ceil(clamped / 4) + 1;
}

function preserveSlotUsage(
  level: number,
  max: number,
  isPact: boolean,
  previousSlots: SpellSlotLevel[]
): SpellSlotLevel {
  const exact = previousSlots.find(
    (s) => s.level === level && Boolean(s.isPact) === isPact
  );
  const fallbackPact = isPact
    ? previousSlots.find((s) => s.isPact) ?? (previousSlots.length === 1 ? previousSlots[0] : undefined)
    : undefined;
  const prev = exact ?? fallbackPact;
  const current = prev
    ? Math.max(0, Math.min(max, prev.current + (max - prev.max)))
    : max;
  return isPact ? { level, current, max, isPact: true } : { level, current, max };
}

export function getSpellSlotsForLevel(
  className: string,
  level: number,
  subclass = '',
  previousSlots: SpellSlotLevel[] = []
): SpellSlotLevel[] {
  const clampedLevel = Math.max(1, Math.min(20, Math.floor(level) || 1));
  const progression = detectCasterProgression(className, subclass);

  if (progression === 'unknown') {
    return previousSlots;
  }

  if (progression === 'none') {
    return [];
  }

  if (progression === 'pact') {
    const [slotLevel, slotCount] = PACT_MAGIC_TABLE[clampedLevel - 1];
    return [preserveSlotUsage(slotLevel, slotCount, true, previousSlots)];
  }

  const table =
    progression === 'full'
      ? FULL_CASTER_TABLE
      : progression === 'half'
      ? HALF_CASTER_TABLE
      : THIRD_CASTER_TABLE;

  const counts = table[clampedLevel - 1] ?? [];
  return counts.map((max, idx) => preserveSlotUsage(idx + 1, max, false, previousSlots));
}

/**
 * Berechnet Zauberplätze nach D&D 5e 2024 Multiklassen-Regeln (PHB 2024):
 * - Einzelne Zauberwirkerklasse nutzt ihre eigene Tabelle.
 * - Bei mehreren Zauberwirkerklassen:
 *   Vollzauberer (Barde, Druide, Kleriker, Magier, Zauberer): volle Stufen
 *   Halbzauberer (Paladin, Waldläufer, Konstrukteur): halbe Stufen AUFGERUNDET (2024-Regel!)
 *   Drittelzauberer (Mystischer Ritter / Arkaner Betrüger ab St. 3): Drittel-Stufen ABGERUNDET
 * - Paktmagie (Hexenmeister) wird immer separat geführt (Kurze Rast).
 */
export function getMulticlassSpellSlots(
  classes: CharacterClassEntry[],
  previousSlots: SpellSlotLevel[] = []
): SpellSlotLevel[] {
  const validClasses = classes.filter((c) => c.className.trim().length > 0 && c.level > 0);
  if (validClasses.length === 0) return [];

  if (validClasses.length === 1) {
    const only = validClasses[0];
    return getSpellSlotsForLevel(only.className, only.level, only.subclass ?? '', previousSlots);
  }

  let warlockLevel = 0;
  const standardCasters: { entry: CharacterClassEntry; progression: 'full' | 'half' | 'third' }[] = [];
  let hasUnknown = false;

  for (const entry of validClasses) {
    const prog = detectCasterProgression(entry.className, entry.subclass ?? '');
    if (prog === 'pact') {
      warlockLevel += entry.level;
    } else if (prog === 'full' || prog === 'half') {
      standardCasters.push({ entry, progression: prog });
    } else if (prog === 'third' && entry.level >= 3) {
      standardCasters.push({ entry, progression: prog });
    } else if (prog === 'unknown') {
      hasUnknown = true;
    }
  }

  if (hasUnknown && standardCasters.length === 0 && warlockLevel === 0) {
    return previousSlots;
  }

  const result: SpellSlotLevel[] = [];

  if (standardCasters.length === 1) {
    // Nur eine klassische Zauberwirkerklasse (+ z.B. Kämpfer oder Hexenmeister): eigene Tabelle nutzen
    const single = standardCasters[0];
    result.push(
      ...getSpellSlotsForLevel(
        single.entry.className,
        single.entry.level,
        single.entry.subclass ?? '',
        previousSlots
      )
    );
  } else if (standardCasters.length > 1) {
    let effectiveCasterLevel = 0;
    for (const { entry, progression } of standardCasters) {
      if (progression === 'full') {
        effectiveCasterLevel += entry.level;
      } else if (progression === 'half') {
        // D&D 5e 2024 PHB: Halbzauberer werden bei Multiklassen aufgerundet
        effectiveCasterLevel += Math.ceil(entry.level / 2);
      } else if (progression === 'third') {
        effectiveCasterLevel += Math.floor(entry.level / 3);
      }
    }

    const clampedEffective = Math.max(0, Math.min(20, effectiveCasterLevel));
    if (clampedEffective > 0) {
      const counts = FULL_CASTER_TABLE[clampedEffective - 1] ?? [];
      counts.forEach((max, idx) => {
        result.push(preserveSlotUsage(idx + 1, max, false, previousSlots));
      });
    }
  }

  if (warlockLevel > 0) {
    const clampedWarlock = Math.max(1, Math.min(20, warlockLevel));
    const [slotLevel, slotCount] = PACT_MAGIC_TABLE[clampedWarlock - 1];
    result.push(preserveSlotUsage(slotLevel, slotCount, true, previousSlots));
  }

  return result;
}

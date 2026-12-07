import {
  AbilityScores,
  CharacterClassEntry,
  ClassResource,
  PlayerCharacter,
} from '../types/dnd';
import { abilityMod, formatMod } from '../utils/dice';
import {
  getMulticlassSpellSlots,
  getProficiencyBonusForLevel,
} from '../utils/spellSlots';

export type AbilityKey = keyof AbilityScores;

export interface DndClassTrait {
  name: string;
  description: string;
}

export interface MulticlassPrerequisite {
  mode: 'all' | 'any';
  abilities: AbilityKey[];
  minScore: number;
  label: string;
}

export interface DndClassDefinition {
  id: string;
  name: string;
  aliases: string[];
  hitDie: number;
  savingThrows: [AbilityKey, AbilityKey];
  proficiencies: string;
  multiclassPrereq: MulticlassPrerequisite;
  multiclassProficiencies: string;
  features: DndClassTrait[];
  buildResources: (
    level: number,
    abilities: AbilityScores,
    prevResources?: ClassResource[]
  ) => ClassResource[];
}

export const ABILITY_LABELS_DE: Record<AbilityKey, string> = {
  str: 'STÄ',
  dex: 'GES',
  con: 'KON',
  int: 'INT',
  wis: 'WEI',
  cha: 'CHA',
};

function mergeResourceCount(
  id: string,
  name: string,
  max: number,
  prevResources?: ClassResource[]
): ClassResource {
  const prev = prevResources?.find((r) => r.id === id || r.name.startsWith(name.split(' (')[0]));
  const current = prev
    ? Math.max(0, Math.min(max, prev.current + (max - prev.max)))
    : max;
  return { id, name, current, max };
}

export const DND_CLASSES: DndClassDefinition[] = [
  {
    id: 'barbar',
    name: 'Barbar',
    aliases: ['barbarin', 'barbarian'],
    hitDie: 12,
    savingThrows: ['str', 'con'],
    proficiencies: 'Leichte & Mittlere Rüstungen, Schilde, Einfache & Kriegswaffen',
    multiclassPrereq: { mode: 'all', abilities: ['str'], minScore: 13, label: 'STÄ 13' },
    multiclassProficiencies: 'Schilde, Kriegswaffen',
    features: [
      { name: 'Kampfrausch (2024)', description: 'Resistenz gegen Wucht-, Stich- & Hiebschaden, Bonusschaden, Vorteil auf STÄ-Würfe & -Rettungswürfe.' },
      { name: 'Waffenmeisterung', description: 'Beherrscht Waffen-Meisterungseigenschaften für bis zu 2–4 Nahkampfwaffen.' },
      { name: 'Brutaler Schlag', description: 'Tausche Vorteil ab St. 9 gegen Extra-Schaden & taktische Effekte.' },
    ],
    buildResources: (level, _ab, prev) => {
      const rages = level >= 17 ? 6 : level >= 12 ? 5 : level >= 6 ? 4 : level >= 3 ? 3 : 2;
      return [mergeResourceCount('res_rage', 'Kampfrausch', rages, prev)];
    },
  },
  {
    id: 'barde',
    name: 'Barde',
    aliases: ['bardin', 'bard'],
    hitDie: 8,
    savingThrows: ['dex', 'cha'],
    proficiencies: 'Leichte Rüstungen, Einfache Waffen, 3 Musikinstrumente',
    multiclassPrereq: { mode: 'all', abilities: ['cha'], minScore: 13, label: 'CHA 13' },
    multiclassProficiencies: 'Leichte Rüstungen, 1 Fertigkeit, 1 Musikinstrument',
    features: [
      { name: 'Bardische Inspiration (2024)', description: 'Bonuswürfel (W6–W12) für Verbündete nach einem verfehlten W20-Wurf (CHA-Mod., ab St. 5 auch Kurze Rast).' },
      { name: 'Alleskönner', description: 'Halber Übungsbonus auf nicht geübte Fertigkeiten (ab St. 2).' },
      { name: 'Quelle der Inspiration', description: 'Stellt Bardische Inspiration auch über Zauberplätze wieder her.' },
    ],
    buildResources: (_level, ab, prev) => {
      const max = Math.max(1, abilityMod(ab.cha));
      return [mergeResourceCount('res_insp', 'Bardische Inspiration', max, prev)];
    },
  },
  {
    id: 'druide',
    name: 'Druide',
    aliases: ['druidin', 'druid'],
    hitDie: 8,
    savingThrows: ['int', 'wis'],
    proficiencies: 'Leichte Rüstungen, Schilde, Einfache Waffen, Kräuterkundeausrüstung',
    multiclassPrereq: { mode: 'all', abilities: ['wis'], minScore: 13, label: 'WEI 13' },
    multiclassProficiencies: 'Leichte Rüstungen, Schilde',
    features: [
      { name: 'Urordnung (2024)', description: 'Wähle Magier (+1 Zaubertrick & Naturkunde-Bonus) oder Hüter (Mittlere Rüstungen & Kriegswaffen).' },
      { name: 'Tiergestalt', description: 'Verwandlung als Bonusaktion ab St. 2 (2×, ab St. 6: 3×, ab St. 17: 4×).' },
      { name: 'Wilder Gefährte', description: 'Verbrauche Tiergestalt für Vertrauten finden.' },
    ],
    buildResources: (level, _ab, prev) => {
      if (level < 2) return [];
      const uses = level >= 17 ? 4 : level >= 6 ? 3 : 2;
      return [mergeResourceCount('res_wild', 'Tiergestalt', uses, prev)];
    },
  },
  {
    id: 'hexenmeister',
    name: 'Hexenmeister',
    aliases: ['hexenmeisterin', 'warlock'],
    hitDie: 8,
    savingThrows: ['wis', 'cha'],
    proficiencies: 'Leichte Rüstungen, Einfache Waffen',
    multiclassPrereq: { mode: 'all', abilities: ['cha'], minScore: 13, label: 'CHA 13' },
    multiclassProficiencies: 'Leichte Rüstungen',
    features: [
      { name: 'Paktmagie', description: 'Separate Zauberplätze auf höchstem Grad; regenerieren nach jeder Kurzen oder Langen Rast.' },
      { name: 'Schaurige Anrufungen (2024)', description: 'Schon ab Stufe 1 verfügbar (inkl. Pakt der Klinge, des Buchs oder der Kette).' },
      { name: 'Magische List', description: 'Ab St. 2 einmal pro Langer Rast halbe Paktmagie-Plätze durch 1-Minuten-Ritual erneuern.' },
    ],
    buildResources: (level, _ab, prev) => {
      const res: ClassResource[] = [];
      if (level >= 2) {
        res.push(mergeResourceCount('res_cunning', 'Magische List', 1, prev));
      }
      if (level >= 11) {
        const arcanumCount = level >= 17 ? 4 : level >= 15 ? 3 : level >= 13 ? 2 : 1;
        res.push(mergeResourceCount('res_arcanum', 'Mystisches Arkanum', arcanumCount, prev));
      }
      return res;
    },
  },
  {
    id: 'kaempfer',
    name: 'Kämpfer',
    aliases: ['kämpferin', 'fighter'],
    hitDie: 10,
    savingThrows: ['str', 'con'],
    proficiencies: 'Alle Rüstungen, Schilde, Einfache & Kriegswaffen',
    multiclassPrereq: {
      mode: 'any',
      abilities: ['str', 'dex'],
      minScore: 13,
      label: 'STÄ 13 oder GES 13',
    },
    multiclassProficiencies: 'Leichte & Mittlere Rüstungen, Schilde, Kriegswaffen',
    features: [
      { name: 'Durchatmen (2024)', description: 'Bonusaktion: 1W10 + Kämpferstufe TP heilen (2× ab St. 1, 3× ab St. 4, 4× ab St. 10).' },
      { name: 'Waffenmeisterung & Kampfstil', description: 'Meisterungseigenschaften für 3–6 Waffen sowie Kampfstil-Talent.' },
      { name: 'Aktionsschub', description: 'Ab St. 2 zusätzliche Aktion im Zug (in 2024 keine Magie-Aktion).' },
    ],
    buildResources: (level, _ab, prev) => {
      const swUses = level >= 10 ? 4 : level >= 4 ? 3 : 2;
      const res: ClassResource[] = [
        mergeResourceCount('res_sw', 'Durchatmen', swUses, prev),
      ];
      if (level >= 2) {
        res.push(mergeResourceCount('res_surge', 'Aktionsschub', level >= 17 ? 2 : 1, prev));
      }
      return res;
    },
  },
  {
    id: 'kleriker',
    name: 'Kleriker',
    aliases: ['klerikerin', 'cleric'],
    hitDie: 8,
    savingThrows: ['wis', 'cha'],
    proficiencies: 'Leichte & Mittlere Rüstungen, Schilde, Einfache Waffen',
    multiclassPrereq: { mode: 'all', abilities: ['wis'], minScore: 13, label: 'WEI 13' },
    multiclassProficiencies: 'Leichte & Mittlere Rüstungen, Schilde',
    features: [
      { name: 'Göttliche Ordnung (2024)', description: 'Wähle Beschützer (Schwere Rüstung & Kriegswaffen) oder Thaumaturg (+1 Zaubertrick & Religion/Arkana-Bonus).' },
      { name: 'Göttliche Macht fokussieren', description: 'Ab St. 2 (2×, ab St. 6: 3×, ab St. 18: 4×) für Göttlichen Funken & Untote vertreiben.' },
      { name: 'Göttlicher Eingriff', description: 'Wirke ab St. 10 einen Kleriker-Zauber bis Grad 5 ohne Materialkosten.' },
    ],
    buildResources: (level, _ab, prev) => {
      if (level < 2) return [];
      const uses = level >= 18 ? 4 : level >= 6 ? 3 : 2;
      return [mergeResourceCount('res_cd', 'Göttliche Macht fokussieren', uses, prev)];
    },
  },
  {
    id: 'konstrukteur',
    name: 'Konstrukteur',
    aliases: ['konstrukteurin', 'artificer', 'magieschmied'],
    hitDie: 8,
    savingThrows: ['con', 'int'],
    proficiencies: 'Leichte & Mittlere Rüstungen, Schilde, Einfache Waffen, Diebes- & Bastlerwerkzeug',
    multiclassPrereq: { mode: 'all', abilities: ['int'], minScore: 13, label: 'INT 13' },
    multiclassProficiencies: 'Leichte & Mittlere Rüstungen, Schilde, Diebes- & Bastlerwerkzeug',
    features: [
      { name: 'Magische Infusionen', description: 'Verzaubere Rüstungen, Waffen und Gegenstände dauerhaft mit magischen Boni.' },
      { name: 'Halbzauberer ab Stufe 1', description: 'Bereitet Zauber ab Stufe 1 vor; zählt bei Multiklassen aufgerundet.' },
      { name: 'Geistesblitz', description: 'Addiere INT-Modifikator als Reaktion zu einem Wurf oder Rettungswurf (ab St. 7).' },
    ],
    buildResources: (level, _ab, prev) => {
      if (level < 2) return [];
      const infusions = level >= 18 ? 6 : level >= 14 ? 5 : level >= 10 ? 4 : level >= 6 ? 3 : 2;
      return [mergeResourceCount('res_inf', 'Aktive Infusionen', infusions, prev)];
    },
  },
  {
    id: 'magier',
    name: 'Magier',
    aliases: ['magierin', 'wizard'],
    hitDie: 6,
    savingThrows: ['int', 'wis'],
    proficiencies: 'Einfache Waffen',
    multiclassPrereq: { mode: 'all', abilities: ['int'], minScore: 13, label: 'INT 13' },
    multiclassProficiencies: 'Keine zusätzlichen Übungen',
    features: [
      { name: 'Arkane Erholung', description: 'Regeneriert bei Kurzer Rast Zauberplätze bis insgesamt Magierstufe / 2 (aufgerundet).' },
      { name: 'Gelehrter (2024)', description: 'Ab St. 2 Expertise in einer Wissensfertigkeit (Arkana, Geschichte, Natur, Nachforschung oder Religion).' },
      { name: 'Zauberbuch & Rituale', description: 'Ritualzauber direkt aus dem Buch ohne Vorbereitung wirken.' },
    ],
    buildResources: (_level, _ab, prev) => [
      mergeResourceCount('res_ar', 'Arkane Erholung', 1, prev),
    ],
  },
  {
    id: 'moench',
    name: 'Mönch',
    aliases: ['monk'],
    hitDie: 8,
    savingThrows: ['str', 'dex'],
    proficiencies: 'Einfache Waffen, Leichte Kriegswaffen, 1 Handwerkswerkzeug oder Musikinstrument',
    multiclassPrereq: { mode: 'all', abilities: ['dex', 'wis'], minScore: 13, label: 'GES 13 & WEI 13' },
    multiclassProficiencies: 'Einfache Waffen, Kurzschwerter',
    features: [
      { name: 'Kampfkunst (2024)', description: 'Kampfkunstwürfel startet bei W6 (steigt bis W12); waffenloser Stoß als Bonusaktion ohne Fokuskosten.' },
      { name: 'Fokuspunkte (Ki)', description: 'Ab St. 2 gleich Mönchstufe für Schlaghagel, Geduldige Verteidigung & Schritt des Windes.' },
      { name: 'Angriffe abwehren', description: 'Ab St. 3 Nah- und Fernkampfschaden als Reaktion um 1W10 + GES + Mönchstufe reduzieren.' },
    ],
    buildResources: (level, _ab, prev) => {
      if (level < 2) return [];
      return [mergeResourceCount('res_ki', 'Fokuspunkte (Ki)', level, prev)];
    },
  },
  {
    id: 'paladin',
    name: 'Paladin',
    aliases: [],
    hitDie: 10,
    savingThrows: ['wis', 'cha'],
    proficiencies: 'Alle Rüstungen, Schilde, Einfache & Kriegswaffen',
    multiclassPrereq: { mode: 'all', abilities: ['str', 'cha'], minScore: 13, label: 'STÄ 13 & CHA 13' },
    multiclassProficiencies: 'Leichte & Mittlere Rüstungen, Schilde, Kriegswaffen',
    features: [
      { name: 'Zauberwirken ab St. 1 (2024)', description: 'Halbzauberer ab Stufe 1; zählt bei Multiklassen aufgerundet.' },
      { name: 'Handauflegen (Bonusaktion)', description: 'Heilt Wunden als Bonusaktion aus einem göttlichen TP-Pool (Paladinstufe × 5).' },
      { name: 'Göttliches Niederstrecken', description: 'Ab St. 2 immer vorbereitet (1× pro Langer Rast gratis ohne Zauberplatz).' },
    ],
    buildResources: (level, _ab, prev) => {
      const res: ClassResource[] = [
        mergeResourceCount('res_loh', 'Handauflegen (TP-Pool)', level * 5, prev),
      ];
      if (level >= 3) {
        res.push(
          mergeResourceCount('res_pal_cd', 'Göttliche Macht (Paladin)', level >= 11 ? 3 : 2, prev)
        );
      }
      return res;
    },
  },
  {
    id: 'schurke',
    name: 'Schurke',
    aliases: ['schurkin', 'rogue'],
    hitDie: 8,
    savingThrows: ['dex', 'int'],
    proficiencies: 'Leichte Rüstungen, Einfache Waffen, Finesse-/Leichte Kriegswaffen, Diebeswerkzeug',
    multiclassPrereq: { mode: 'all', abilities: ['dex'], minScore: 13, label: 'GES 13' },
    multiclassProficiencies: 'Leichte Rüstungen, 1 Fertigkeit, Diebeswerkzeug',
    features: [
      { name: 'Hinterhältiger Angriff', description: 'Verursacht +1W6 pro 2 Schurkestufen (aufgerundet) bei Vorteil oder Verbündetem am Ziel.' },
      { name: 'Listige Aktion & Listiger Schlag (2024)', description: 'Ab St. 2 Verstecken/Sprinten/Rückzug als Bonusaktion; ab St. 5 W6 für taktische Effekte tauschen.' },
      { name: 'Waffenmeisterung', description: 'Meisterungseigenschaften für 2 Waffen mit Übung.' },
    ],
    buildResources: (level, _ab, prev) => {
      const dice = Math.ceil(level / 2);
      return [mergeResourceCount('res_sa', `Hinterhältiger Angriff (${dice}W6)`, 1, prev)];
    },
  },
  {
    id: 'waldlaeufer',
    name: 'Waldläufer',
    aliases: ['waldläuferin', 'ranger'],
    hitDie: 10,
    savingThrows: ['str', 'dex'],
    proficiencies: 'Leichte & Mittlere Rüstungen, Schilde, Einfache & Kriegswaffen',
    multiclassPrereq: { mode: 'all', abilities: ['dex', 'wis'], minScore: 13, label: 'GES 13 & WEI 13' },
    multiclassProficiencies: 'Leichte & Mittlere Rüstungen, Schilde, Kriegswaffen, 1 Fertigkeit',
    features: [
      { name: 'Zauberwirken ab St. 1 (2024)', description: 'Halbzauberer ab Stufe 1; zählt bei Multiklassen aufgerundet.' },
      { name: 'Bevorzugter Feind (2024)', description: 'Zeichen des Jägers immer vorbereitet und mehrfach pro Langer Rast ohne Zauberplatz.' },
      { name: 'Waffenmeisterung', description: 'Meisterungseigenschaften für 2 Waffen nach Wahl.' },
    ],
    buildResources: (level, _ab, prev) => {
      const freeMarks =
        level >= 17 ? 6 : level >= 13 ? 5 : level >= 9 ? 4 : level >= 5 ? 3 : 2;
      return [mergeResourceCount('res_hm', 'Zeichen des Jägers (Gratis)', freeMarks, prev)];
    },
  },
  {
    id: 'zauberer',
    name: 'Zauberer',
    aliases: ['zauberin', 'sorcerer'],
    hitDie: 6,
    savingThrows: ['con', 'cha'],
    proficiencies: 'Einfache Waffen',
    multiclassPrereq: { mode: 'all', abilities: ['cha'], minScore: 13, label: 'CHA 13' },
    multiclassProficiencies: 'Keine zusätzlichen Übungen',
    features: [
      { name: 'Angeborene Zauberei (2024)', description: 'Ab St. 1 (2× pro Langer Rast): 1 Minute +1 Zauber-SG und Vorteil auf Zauberangriffe.' },
      { name: 'Zaubereipunkte & Metamagie', description: 'Ab St. 2 Zaubereipunkte gleich Zaubererstufe zum Anpassen von Zaubern.' },
      { name: 'Quelle der Magie', description: 'Flexibler Tausch zwischen Zauberplätzen und Zaubereipunkten.' },
    ],
    buildResources: (level, _ab, prev) => {
      const res: ClassResource[] = [
        mergeResourceCount('res_innate', 'Angeborene Zauberei', 2, prev),
      ];
      if (level >= 2) {
        res.push(mergeResourceCount('res_sp', 'Zaubereipunkte', level, prev));
      }
      return res;
    },
  },
];

export function findDndClass(className: string): DndClassDefinition | undefined {
  const norm = className.trim().toLowerCase();
  return DND_CLASSES.find(
    (c) => c.name.toLowerCase() === norm || c.aliases.includes(norm)
  );
}

/**
 * Normalisiert bestehende (Legacy-)Charaktere ohne `classes`-Array auf eine konsistente Klassenliste.
 */
export function getCharacterClasses(pc: PlayerCharacter): CharacterClassEntry[] {
  if (pc.classes && pc.classes.length > 0) {
    return pc.classes.map((entry) => ({
      className: entry.className,
      level: Math.max(1, Math.min(20, Math.floor(entry.level) || 1)),
      subclass: entry.subclass,
    }));
  }
  return [
    {
      className: pc.className || 'Kämpfer',
      level: Math.max(1, Math.min(20, Math.floor(pc.level) || 1)),
      subclass: pc.subclass,
    },
  ];
}

export function getTotalLevel(classes: CharacterClassEntry[]): number {
  const total = classes.reduce((sum, c) => sum + Math.max(1, Math.floor(c.level) || 1), 0);
  return Math.max(1, Math.min(20, total));
}

export function formatCharacterClasses(pc: PlayerCharacter): string {
  const classes = getCharacterClasses(pc);
  return classes.map((c) => `${c.className} ${c.level}`).join(' / ');
}

export function formatHitDicePool(pc: PlayerCharacter): string {
  const classes = getCharacterClasses(pc);
  const byDie = new Map<number, number>();
  for (const entry of classes) {
    const def = findDndClass(entry.className);
    const die = def?.hitDie ?? 8;
    byDie.set(die, (byDie.get(die) ?? 0) + entry.level);
  }
  return [...byDie.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([die, count]) => `${count}×W${die}`)
    .join(' + ');
}

export function formatSavingThrows(
  classDef: DndClassDefinition,
  abilities: AbilityScores,
  proficiencyBonus: number
): string {
  return classDef.savingThrows
    .map((key) => {
      const bonus = abilityMod(abilities[key]) + proficiencyBonus;
      return `${ABILITY_LABELS_DE[key]} ${formatMod(bonus)}`;
    })
    .join(', ');
}

export function calculateAverageMaxHp(
  hitDie: number,
  level: number,
  conScore: number
): number {
  const conMod = abilityMod(conScore);
  const clampedLvl = Math.max(1, Math.min(20, level));
  const lvl1 = Math.max(1, hitDie + conMod);
  const perLvl = Math.max(1, hitDie / 2 + 1 + conMod);
  return Math.max(1, lvl1 + (clampedLvl - 1) * perLvl);
}

/**
 * Berechnet die durchschnittlichen Max-TP über alle Klassen (D&D 5e 2024):
 * Nur Stufe 1 der Startklasse erhält den vollen Trefferwürfel; jede weitere Stufe erhält Durchschnitt (W/2 + 1 + KON).
 */
export function calculateMulticlassAverageMaxHp(
  classes: CharacterClassEntry[],
  conScore: number
): number {
  const conMod = abilityMod(conScore);
  let totalHp = 0;
  classes.forEach((entry, index) => {
    const def = findDndClass(entry.className);
    const die = def?.hitDie ?? 8;
    const perLvl = Math.max(1, die / 2 + 1 + conMod);
    if (index === 0) {
      const lvl1 = Math.max(1, die + conMod);
      totalHp += lvl1 + Math.max(0, entry.level - 1) * perLvl;
    } else {
      totalHp += entry.level * perLvl;
    }
  });
  return Math.max(1, totalHp);
}

export function mergeMulticlassProficiencies(classes: CharacterClassEntry[]): string {
  const items: string[] = [];
  const seen = new Set<string>();

  classes.forEach((entry, index) => {
    const def = findDndClass(entry.className);
    if (!def) return;
    const raw = index === 0 ? def.proficiencies : def.multiclassProficiencies;
    if (!raw || raw.toLowerCase().startsWith('keine')) return;
    for (const part of raw.split(',')) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        items.push(trimmed);
      }
    }
  });

  return items.join(', ');
}

export interface MulticlassPrereqCheck {
  met: boolean;
  missing: string[];
}

/**
 * Prüft die D&D 5e 2024 Multiklassen-Voraussetzungen (Attribut ≥ 13 in Startklasse & allen Zusatzklassen).
 */
export function checkMulticlassPrerequisites(
  classes: CharacterClassEntry[],
  abilities: AbilityScores,
  extraClassName?: string
): MulticlassPrereqCheck {
  const toCheck = [...classes.map((c) => c.className)];
  if (extraClassName && !toCheck.some((n) => n.toLowerCase() === extraClassName.toLowerCase())) {
    toCheck.push(extraClassName);
  }
  if (toCheck.length <= 1) {
    return { met: true, missing: [] };
  }

  const missing: string[] = [];
  for (const name of toCheck) {
    const def = findDndClass(name);
    if (!def) continue;
    const { mode, abilities: reqAbs, minScore, label } = def.multiclassPrereq;
    const ok =
      mode === 'all'
        ? reqAbs.every((k) => abilities[k] >= minScore)
        : reqAbs.some((k) => abilities[k] >= minScore);
    if (!ok) {
      missing.push(`${def.name}: ${label}`);
    }
  }

  return { met: missing.length === 0, missing };
}

function buildCombinedResources(
  classes: CharacterClassEntry[],
  abilities: AbilityScores,
  prevResources?: ClassResource[]
): ClassResource[] {
  const merged: ClassResource[] = [];
  const seenIds = new Set<string>();
  for (const entry of classes) {
    const def = findDndClass(entry.className);
    if (!def) continue;
    const classRes = def.buildResources(entry.level, abilities, prevResources);
    for (const r of classRes) {
      if (!seenIds.has(r.id)) {
        seenIds.add(r.id);
        merged.push(r);
      }
    }
  }
  return merged;
}

function clampClassesToMax20(classes: CharacterClassEntry[]): CharacterClassEntry[] {
  const sanitized: CharacterClassEntry[] = [];
  let remaining = 20;
  for (const entry of classes) {
    if (remaining <= 0) break;
    const lvl = Math.max(1, Math.min(remaining, Math.floor(entry.level) || 1));
    sanitized.push({
      className: entry.className,
      level: lvl,
      subclass: entry.subclass,
    });
    remaining -= lvl;
  }
  return sanitized.length > 0 ? sanitized : [{ className: 'Kämpfer', level: 1 }];
}

export function applyClassesChange(
  pc: PlayerCharacter,
  nextClassesRaw: CharacterClassEntry[],
  options?: { recalcHpMode?: 'delta' | 'average' }
): PlayerCharacter {
  const prevClasses = getCharacterClasses(pc);
  const nextClasses = clampClassesToMax20(nextClassesRaw);
  const totalLevel = getTotalLevel(nextClasses);
  const profBonus = getProficiencyBonusForLevel(totalLevel);

  const primaryEntry = nextClasses[0];
  const primaryDef = findDndClass(primaryEntry.className);
  const nextSlots = getMulticlassSpellSlots(nextClasses, pc.spellSlots);
  const nextResources = buildCombinedResources(nextClasses, pc.abilities, pc.resources);

  const prevAvgHp = calculateMulticlassAverageMaxHp(prevClasses, pc.abilities.con);
  const nextAvgHp = calculateMulticlassAverageMaxHp(nextClasses, pc.abilities.con);

  let nextMaxHp: number;
  if (options?.recalcHpMode === 'average') {
    nextMaxHp = nextAvgHp;
  } else {
    const hpDelta = nextAvgHp - prevAvgHp;
    nextMaxHp = Math.max(1, pc.maxHp + hpDelta);
  }

  const wasFullHp = pc.currentHp >= pc.maxHp;
  const hpIncrease = Math.max(0, nextMaxHp - pc.maxHp);
  const nextCurrentHp = wasFullHp
    ? nextMaxHp
    : Math.max(0, Math.min(nextMaxHp, pc.currentHp + hpIncrease));

  const combinedProficiencies = mergeMulticlassProficiencies(nextClasses);

  return {
    ...pc,
    classes: nextClasses,
    className: primaryDef?.name ?? primaryEntry.className,
    subclass: primaryEntry.subclass,
    level: totalLevel,
    hitDie: primaryDef ? `W${primaryDef.hitDie}` : pc.hitDie ?? 'W8',
    proficiencyBonus: profBonus,
    proficiencies: combinedProficiencies || pc.proficiencies,
    savingThrows: primaryDef
      ? formatSavingThrows(primaryDef, pc.abilities, profBonus)
      : pc.savingThrows,
    maxHp: nextMaxHp,
    currentHp: nextCurrentHp,
    spellSlots: nextSlots,
    resources: nextResources,
  };
}

export function applyClassSelection(
  pc: PlayerCharacter,
  nextClassName: string
): PlayerCharacter {
  const current = getCharacterClasses(pc);
  const nextClasses: CharacterClassEntry[] = [
    { ...current[0], className: nextClassName },
    ...current.slice(1),
  ];
  return applyClassesChange(pc, nextClasses, { recalcHpMode: 'average' });
}

export function applyLevelChange(
  pc: PlayerCharacter,
  nextLevelRaw: number
): PlayerCharacter {
  const current = getCharacterClasses(pc);
  const otherLevels = current.slice(1).reduce((s, c) => s + c.level, 0);
  const maxForFirst = Math.max(1, 20 - otherLevels);
  const nextFirstLevel = Math.max(1, Math.min(maxForFirst, Math.floor(nextLevelRaw) || 1));
  const nextClasses: CharacterClassEntry[] = [
    { ...current[0], level: nextFirstLevel },
    ...current.slice(1),
  ];
  return applyClassesChange(pc, nextClasses, { recalcHpMode: 'delta' });
}

export function applyAbilitiesChange(
  pc: PlayerCharacter,
  nextAbilities: AbilityScores
): PlayerCharacter {
  const classes = getCharacterClasses(pc);
  const primaryDef = findDndClass(classes[0].className);
  const totalLevel = getTotalLevel(classes);
  const profBonus = getProficiencyBonusForLevel(totalLevel);
  const nextDexMod = abilityMod(nextAbilities.dex);
  const prevDexMod = abilityMod(pc.abilities.dex);
  const initDelta = nextDexMod - prevDexMod;

  const nextConMod = abilityMod(nextAbilities.con);
  const prevConMod = abilityMod(pc.abilities.con);
  const conHpDelta = (nextConMod - prevConMod) * totalLevel;
  const nextMaxHp = Math.max(1, pc.maxHp + conHpDelta);
  const nextCurrentHp =
    pc.currentHp >= pc.maxHp
      ? nextMaxHp
      : Math.max(0, Math.min(nextMaxHp, pc.currentHp + Math.max(0, conHpDelta)));

  return {
    ...pc,
    abilities: nextAbilities,
    initiativeBonus: pc.initiativeBonus + initDelta,
    maxHp: nextMaxHp,
    currentHp: nextCurrentHp,
    savingThrows: primaryDef
      ? formatSavingThrows(primaryDef, nextAbilities, profBonus)
      : pc.savingThrows,
    resources: buildCombinedResources(classes, nextAbilities, pc.resources),
  };
}

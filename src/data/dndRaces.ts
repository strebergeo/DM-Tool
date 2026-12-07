import { PlayerCharacter } from '../types/dnd';

export interface DndRaceTrait {
  name: string;
  description: string;
}

export type RaceCategory = 'standard' | 'exotic';

export interface DndRaceDefinition {
  id: string;
  name: string;
  aliases: string[];
  category: RaceCategory;
  speed: string;
  vision: string;
  abilityBonuses: string;
  languages: string;
  proficiencies?: string;
  traits: DndRaceTrait[];
}

export const CUSTOM_HOMEBREW_RACE_VALUE = '__custom_homebrew__';

export const RACE_VISION_OPTIONS = [
  'Normal (18 m)',
  'Dunkelsicht 18 m',
  'Überlegene Dunkelsicht 36 m',
  'Blindsicht 9 m',
  'Erschütterungssinn 9 m',
  'Wahrer Blick 18 m',
];

export const DND_RACES: DndRaceDefinition[] = [
  // Standardvölker (D&D 5e / 2024 PHB)
  {
    id: 'mensch',
    name: 'Mensch',
    aliases: ['menschin', 'human'],
    category: 'standard',
    speed: '9 m',
    vision: 'Normal (18 m)',
    abilityBonuses: 'Hintergrund (2024) · +1 Talent',
    languages: 'Gemeinsprache (+1 Sprache)',
    traits: [
      {
        name: 'Einfallsreich (2024)',
        description: 'Erhält nach jeder Langen Rast Heroische Inspiration.',
      },
      {
        name: 'Vielseitig & Geschickt',
        description: 'Übung in einer zusätzlichen Fertigkeit sowie ein zusätzliches Herkunftstalent.',
      },
    ],
  },
  {
    id: 'bergzwerg',
    name: 'Bergzwerg',
    aliases: ['zwerg', 'mountain dwarf', 'dwarf'],
    category: 'standard',
    speed: '9 m',
    vision: 'Dunkelsicht 36 m',
    abilityBonuses: 'Hintergrund (2024) · Klassisch: +2 KON, +2 STÄ',
    languages: 'Gemeinsprache, Zwergisch',
    proficiencies: 'Leichte & Mittlere Rüstungen, Kampf-/Handbeile, Leichte & Kriegshämmer, Werkzeug',
    traits: [
      {
        name: 'Zwergische Zähigkeit',
        description: 'Vorteil bei Rettungswürfen gegen Gift und Resistenz gegen Giftschaden.',
      },
      {
        name: 'Steinkunde (2024)',
        description: 'Als Bonusaktion Erschütterungssinn 18 m auf Stein für 10 Minuten (ÜB× pro Langer Rast).',
      },
      {
        name: 'Zwergische Robustheit',
        description: 'Maximale Trefferpunkte erhöhen sich pro Stufe um +1.',
      },
    ],
  },
  {
    id: 'huegelzwerg',
    name: 'Hügelzwerg',
    aliases: ['hill dwarf'],
    category: 'standard',
    speed: '7,5 m',
    vision: 'Dunkelsicht 18 m',
    abilityBonuses: '+2 KON, +1 WEI',
    languages: 'Gemeinsprache, Zwergisch',
    proficiencies: 'Kampf-/Handbeile, Leichte & Kriegshämmer, Werkzeug (Schmied/Brauer/Steinmetz)',
    traits: [
      {
        name: 'Zwergische Zähigkeit',
        description: 'Vorteil bei Rettungswürfen gegen Gift und Resistenz gegen Giftschaden.',
      },
      {
        name: 'Zwergische Robustheit',
        description: 'Maximale Trefferpunkte erhöhen sich pro Stufe um +1.',
      },
      {
        name: 'Steinkunde',
        description: 'Doppelter Übungsbonus bei Intelligenz (Geschichte)-Würfen zu Steinmetzarbeiten.',
      },
    ],
  },
  {
    id: 'waldelf',
    name: 'Waldelf',
    aliases: ['elf', 'wood elf'],
    category: 'standard',
    speed: '10,5 m',
    vision: 'Dunkelsicht 18 m',
    abilityBonuses: 'Hintergrund (2024) · Klassisch: +2 GES, +1 WEI',
    languages: 'Gemeinsprache, Elfisch',
    proficiencies: 'Wahrnehmung (oder Überleben/Einsicht)',
    traits: [
      {
        name: 'Feenblut',
        description: 'Vorteil bei Rettungswürfen gegen Bezauberung; Magie kann dich nicht einschläfern.',
      },
      {
        name: 'Waldelfen-Linie (2024)',
        description: 'Bewegungsrate 10,5 m; Druidenkunst (St. 1), Schritt des Windes (St. 3), Spurloses Gehen (St. 5).',
      },
      {
        name: 'Trance',
        description: '4 Stunden Meditation ersetzen 8 Stunden Schlaf.',
      },
    ],
  },
  {
    id: 'hochelf',
    name: 'Hochelf',
    aliases: ['high elf'],
    category: 'standard',
    speed: '9 m',
    vision: 'Dunkelsicht 18 m',
    abilityBonuses: 'Hintergrund (2024) · Klassisch: +2 GES, +1 INT',
    languages: 'Gemeinsprache, Elfisch (+1 Sprache)',
    proficiencies: 'Wahrnehmung',
    traits: [
      {
        name: 'Feenblut',
        description: 'Vorteil bei Rettungswürfen gegen Bezauberung; Magie kann dich nicht einschläfern.',
      },
      {
        name: 'Hochelfen-Linie (2024)',
        description: 'Taschenspielerei (wechselbarer Magier-Zaubertrick), Magie entdecken (St. 3), Nebelschritt (St. 5).',
      },
      {
        name: 'Trance',
        description: '4 Stunden Meditation ersetzen 8 Stunden Schlaf.',
      },
    ],
  },
  {
    id: 'drow',
    name: 'Dunkelelf (Drow)',
    aliases: ['dunkelelf', 'drow'],
    category: 'standard',
    speed: '9 m',
    vision: 'Überlegene Dunkelsicht 36 m',
    abilityBonuses: 'Hintergrund (2024) · Klassisch: +2 GES, +1 CHA',
    languages: 'Gemeinsprache, Elfisch',
    proficiencies: 'Wahrnehmung',
    traits: [
      {
        name: 'Feenblut',
        description: 'Vorteil bei Rettungswürfen gegen Bezauberung; immun gegen magischen Schlaf.',
      },
      {
        name: 'Drow-Magie',
        description: 'Tanzende Lichter (St. 1), Feenfeuer (St. 3), Dunkelheit (St. 5).',
      },
      {
        name: 'Überlegene Dunkelsicht',
        description: 'Dunkelsicht bis 36 m.',
      },
    ],
  },
  {
    id: 'tiefling',
    name: 'Tiefling',
    aliases: [],
    category: 'standard',
    speed: '9 m',
    vision: 'Dunkelsicht 18 m',
    abilityBonuses: 'Hintergrund (2024) · Klassisch: +2 CHA, +1 INT',
    languages: 'Gemeinsprache, Infernalisch',
    traits: [
      {
        name: 'Teuflisches Erbe (2024)',
        description: 'Wähle Abgründisch (Gift), Chthonisch (Nekrotisch) oder Infernalisch (Feuer) für Resistenz & Zauber.',
      },
      {
        name: 'Andersweltliche Präsenz',
        description: 'Kennt den Zaubertrick Thaumaturgie sowie Erbe-Zauber auf St. 3 und St. 5.',
      },
    ],
  },
  {
    id: 'drachenbluetiger',
    name: 'Drachenblütiger',
    aliases: ['dragonborn'],
    category: 'standard',
    speed: '9 m',
    vision: 'Dunkelsicht 18 m',
    abilityBonuses: 'Hintergrund (2024) · Klassisch: +2 STÄ, +1 CHA',
    languages: 'Gemeinsprache, Drakonisch',
    traits: [
      {
        name: 'Odemwaffe (2024)',
        description: 'Ersetzt einen Angriff (ÜB× pro Langer Rast): 4,5-m-Kegel oder 9-m-Linie (1W10, steigt mit Stufe).',
      },
      {
        name: 'Schadensresistenz & Drakonischer Flug',
        description: 'Resistenz passend zur Abstammung; ab St. 5 einmal pro Langer Rast 10 Min. Fluggeschwindigkeit.',
      },
    ],
  },
  {
    id: 'goliath',
    name: 'Goliath',
    aliases: [],
    category: 'standard',
    speed: '10,5 m',
    vision: 'Normal (18 m)',
    abilityBonuses: 'Hintergrund (2024)',
    languages: 'Gemeinsprache, Riesisch',
    traits: [
      {
        name: 'Riesenerbe (2024)',
        description: 'Wähle Wolken-, Feuer-, Frost-, Hügel-, Stein- oder Sturmriesen-Gabe (ÜB× pro Langer Rast).',
      },
      {
        name: 'Große Gestalt & Kräftiger Bau',
        description: 'Ab St. 5 1×/Langer Rast für 10 Min. Größe Groß (+3 m Tempo, Vorteil auf STÄ); doppelte Traglast.',
      },
    ],
  },
  {
    id: 'aasimar',
    name: 'Aasimar',
    aliases: [],
    category: 'standard',
    speed: '9 m',
    vision: 'Dunkelsicht 18 m',
    abilityBonuses: 'Hintergrund (2024)',
    languages: 'Gemeinsprache, Himmlisch',
    traits: [
      {
        name: 'Himmlische Resistenz & Heilende Hände',
        description: 'Resistenz gegen gleißenden & nekrotischen Schaden; 1×/Langer Rast Heilung (ÜB×W4 TP).',
      },
      {
        name: 'Himmlische Offenbarung (ab St. 3)',
        description: 'Bonusaktion: Himmlische Flügel, Inneres Strahlen oder Nekrotischer Schleier für 1 Minute.',
      },
    ],
  },
  {
    id: 'ork',
    name: 'Ork',
    aliases: ['orc'],
    category: 'standard',
    speed: '9 m',
    vision: 'Überlegene Dunkelsicht 36 m',
    abilityBonuses: 'Hintergrund (2024)',
    languages: 'Gemeinsprache, Orkisch',
    traits: [
      {
        name: 'Adrenalinschub (2024)',
        description: 'Sprinten als Bonusaktion + temporäre TP in Höhe des Übungsbonus (ÜB× pro Kurzer/Langer Rast).',
      },
      {
        name: 'Unerbittliche Ausdauer',
        description: '1× pro Langer Rast: Fällst du auf 0 TP, bleibst du stattdessen bei 1 TP.',
      },
    ],
  },
  {
    id: 'leichtfuss_halbling',
    name: 'Leichtfuß-Halbling',
    aliases: ['halbling', 'halfling', 'lightfoot halfling'],
    category: 'standard',
    speed: '9 m',
    vision: 'Normal (18 m)',
    abilityBonuses: 'Hintergrund (2024) · Klassisch: +2 GES, +1 CHA',
    languages: 'Gemeinsprache, Halblingisch',
    traits: [
      {
        name: 'Glückspilz',
        description: 'Bei einer 1 auf dem W20 (Angriff, Fertigkeit, Rettungswurf) darfst du neu würfeln.',
      },
      {
        name: 'Tapfer & Halbling-Flinkheit',
        description: 'Vorteil gegen Verängstigt; Bewegung durch Felder größerer Kreaturen und Verstecken hinter ihnen.',
      },
    ],
  },
  {
    id: 'staemmiger_halbling',
    name: 'Stämmiger Halbling',
    aliases: ['stout halfling'],
    category: 'standard',
    speed: '7,5 m',
    vision: 'Normal (18 m)',
    abilityBonuses: '+2 GES, +1 KON',
    languages: 'Gemeinsprache, Halblingisch',
    traits: [
      {
        name: 'Stämmige Zähigkeit',
        description: 'Vorteil bei Rettungswürfen gegen Gift und Resistenz gegen Giftschaden.',
      },
      {
        name: 'Glückspilz & Tapfer',
        description: 'W20-Einsen neu würfeln; Vorteil bei Rettungswürfen gegen Verängstigt.',
      },
    ],
  },
  {
    id: 'felsengnom',
    name: 'Felsengnom',
    aliases: ['gnom', 'rock gnome', 'gnome'],
    category: 'standard',
    speed: '9 m',
    vision: 'Dunkelsicht 18 m',
    abilityBonuses: 'Hintergrund (2024) · Klassisch: +2 INT, +1 KON',
    languages: 'Gemeinsprache, Gnomisch',
    proficiencies: 'Bastlerwerkzeug',
    traits: [
      {
        name: 'Gnomische Gerissenheit',
        description: 'Vorteil bei allen INT-, WEI- und CHA-Rettungswürfen.',
      },
      {
        name: 'Felsengnom-Linie (2024)',
        description: 'Kennt Ausbessern & Taschenspielerei; erschafft winzige Uhrwerk-Geräte.',
      },
    ],
  },
  {
    id: 'waldgnom',
    name: 'Waldgnom',
    aliases: ['forest gnome'],
    category: 'standard',
    speed: '9 m',
    vision: 'Dunkelsicht 18 m',
    abilityBonuses: 'Hintergrund (2024) · Klassisch: +2 INT, +1 GES',
    languages: 'Gemeinsprache, Gnomisch',
    traits: [
      {
        name: 'Gnomische Gerissenheit',
        description: 'Vorteil bei allen INT-, WEI- und CHA-Rettungswürfen.',
      },
      {
        name: 'Natürlicher Illusionist & Tierfreund',
        description: 'Kennt Schwache Illusion und Mit Tieren sprechen (ÜB× pro Langer Rast).',
      },
    ],
  },
  {
    id: 'halbelf',
    name: 'Halbelf',
    aliases: ['half-elf'],
    category: 'standard',
    speed: '9 m',
    vision: 'Dunkelsicht 18 m',
    abilityBonuses: '+2 CHA, +1 auf zwei Attribute',
    languages: 'Gemeinsprache, Elfisch (+1 Sprache)',
    traits: [
      {
        name: 'Feenblut',
        description: 'Vorteil bei Rettungswürfen gegen Bezauberung; Magie kann dich nicht einschläfern.',
      },
      {
        name: 'Vielseitige Fertigkeiten',
        description: 'Übung in zwei beliebigen Fertigkeiten deiner Wahl.',
      },
    ],
  },
  {
    id: 'halbork',
    name: 'Halbork',
    aliases: ['half-orc'],
    category: 'standard',
    speed: '9 m',
    vision: 'Dunkelsicht 18 m',
    abilityBonuses: '+2 STÄ, +1 KON',
    languages: 'Gemeinsprache, Orkisch',
    proficiencies: 'Einschüchtern',
    traits: [
      {
        name: 'Unerbittliche Ausdauer',
        description: '1× pro Langer Rast: Fällst du auf 0 TP (nicht sofort tot), bleibst du stattdessen bei 1 TP.',
      },
      {
        name: 'Wilde Angriffe',
        description: 'Bei kritischem Nahkampftreffer mit einer Waffe einen zusätzlichen Waffenschadenswürfel werfen.',
      },
    ],
  },

  // Exotische & Homebrew-Völker (inkl. Thri-kreen)
  {
    id: 'thri_kreen',
    name: 'Thri-kreen',
    aliases: ['thrikreen', 'thri kreen', 'mantis'],
    category: 'exotic',
    speed: '9 m',
    vision: 'Dunkelsicht 18 m',
    abilityBonuses: 'Frei (+2/+1 oder +1/+1/+1)',
    languages: 'Gemeinsprache, Thri-kreen (Telepathie 36 m)',
    traits: [
      {
        name: 'Chamäleon-Panzer',
        description: 'Ohne Rüstung beträgt deine Grund-RK 13 + GES-Modifikator. Als Aktion passt du die Farbe deines Panzers an und erhältst Vorteil auf Geschicklichkeit (Heimlichkeit) beim Verstecken.',
      },
      {
        name: 'Sekundäre Arme',
        description: 'Du besitzt zwei kleinere Nebenarme, die Objekte manipulieren, Türen/Behälter öffnen, Gegenstände verstauen oder leichte Waffen führen können (keine Schilde).',
      },
      {
        name: 'Thri-kreen-Telepathie',
        description: 'Telepathische Kommunikation mit willigen Kreaturen bis 36 m, die mindestens eine Sprache beherrschen (du kannst sie beliebig aktivieren/beenden).',
      },
      {
        name: 'Schlaflos & Monstrosität',
        description: 'Du benötigst keinen Schlaf und bleibst bei einer Langen Rast voll wachsam (leichte Tätigkeit). Kreaturentyp: Monstrosität.',
      },
    ],
  },
  {
    id: 'warforged',
    name: 'Kriegsgeschmiedeter (Warforged)',
    aliases: ['warforged', 'kriegsgeschmiedeter'],
    category: 'exotic',
    speed: '9 m',
    vision: 'Normal (18 m)',
    abilityBonuses: 'Frei (+2/+1 oder +1/+1/+1)',
    languages: 'Gemeinsprache (+1 Sprache)',
    proficiencies: '1 Fertigkeit, 1 Handwerkswerkzeug',
    traits: [
      {
        name: 'Integrierter Schutz',
        description: '+1 Bonus auf die Rüstungsklasse; Rüstungen können direkt in den Körper integriert werden.',
      },
      {
        name: 'Konstrukt-Zähigkeit & Wachposten-Ruhe',
        description: 'Vorteil gegen Gift & Resistenz gegen Giftschaden; immun gegen Krankheiten, braucht kein Essen/Atmen/Schlaf (6 Std. Wachstarre).',
      },
    ],
  },
  {
    id: 'tabaxi',
    name: 'Tabaxi',
    aliases: ['katzenmensch'],
    category: 'exotic',
    speed: '9 m (Klettern 9 m)',
    vision: 'Dunkelsicht 18 m',
    abilityBonuses: 'Frei (+2/+1 oder +1/+1/+1)',
    languages: 'Gemeinsprache (+1 Sprache)',
    proficiencies: 'Wahrnehmung, Heimlichkeit',
    traits: [
      {
        name: 'Katzenhafte Agilität',
        description: 'Verdopple deine Bewegungsrate für einen Zug (lädt sich auf, sobald du 0 m in einem Zug bewegst).',
      },
      {
        name: 'Katzenkrallen',
        description: 'Klettergeschwindigkeit 9 m; waffenlose Krallenangriffe verursachen 1W6 + STÄ Hiebschaden.',
      },
    ],
  },
  {
    id: 'tortle',
    name: 'Schildkrötenvolk (Tortle)',
    aliases: ['tortle', 'schildkröte'],
    category: 'exotic',
    speed: '9 m',
    vision: 'Normal (18 m)',
    abilityBonuses: 'Frei (+2/+1 oder +1/+1/+1)',
    languages: 'Gemeinsprache, Aqual',
    proficiencies: 'Überleben (oder Naturkunde/Heilkunde/Wahrnehmung)',
    traits: [
      {
        name: 'Natürlicher Panzer',
        description: 'Feste Grund-RK 17 (kein GES-Bonus, Schilde zählen normal); keine normale Rüstung tragbar.',
      },
      {
        name: 'Panzer-Verteidigung & Luft anhalten',
        description: 'Aktion: Rückzug in den Panzer (+4 RK, Vorteil auf STÄ/KON-Rettungen); Luft bis zu 1 Stunde anhalten.',
      },
    ],
  },
  {
    id: 'changeling',
    name: 'Wechselbalg (Changeling)',
    aliases: ['changeling', 'wechselbalg'],
    category: 'exotic',
    speed: '9 m',
    vision: 'Normal (18 m)',
    abilityBonuses: 'Frei (+2/+1 oder +1/+1/+1)',
    languages: 'Gemeinsprache (+2 Sprachen)',
    proficiencies: '2 aus Täuschen, Einsicht, Einschüchtern, Auftritt, Überzeugen',
    traits: [
      {
        name: 'Gestaltwandler',
        description: 'Als Aktion beliebig Aussehen, Stimme, Größe (Klein/Mittel) und Merkmale einer gesehenen Gestalt annehmen.',
      },
      {
        name: 'Feenwesen',
        description: 'Kreaturentyp: Feenwesen.',
      },
    ],
  },
  {
    id: 'plasmoid',
    name: 'Plasmoid',
    aliases: ['schleimwesen'],
    category: 'exotic',
    speed: '9 m',
    vision: 'Dunkelsicht 18 m',
    abilityBonuses: 'Frei (+2/+1 oder +1/+1/+1)',
    languages: 'Gemeinsprache (+1 Sprache)',
    traits: [
      {
        name: 'Amorph & Pseudopod',
        description: 'Kann sich unbewaffnet durch 2,5 cm breite Spalten zwängen; Vorteil gegen gepackt; 3 m langer Tentakel als Bonusaktion.',
      },
      {
        name: 'Natürliche Resilienz',
        description: 'Resistenz gegen Säure- und Giftschaden sowie Vorteil auf Rettungswürfe gegen Vergiftet. Kreaturentyp: Schlick.',
      },
    ],
  },
  {
    id: 'genasi',
    name: 'Genasi',
    aliases: ['feuer-genasi', 'luft-genasi', 'erd-genasi', 'wasser-genasi'],
    category: 'exotic',
    speed: '9 m',
    vision: 'Dunkelsicht 18 m',
    abilityBonuses: 'Frei (+2/+1 oder +1/+1/+1)',
    languages: 'Gemeinsprache, Urtümlich',
    traits: [
      {
        name: 'Elementares Erbe',
        description: 'Wähle Erde, Feuer, Luft oder Wasser für passende Resistenz, Bewegungsart und angeborene Zauber.',
      },
    ],
  },
  {
    id: 'kenku',
    name: 'Kenku',
    aliases: ['rabenmensch'],
    category: 'exotic',
    speed: '9 m',
    vision: 'Normal (18 m)',
    abilityBonuses: 'Frei (+2/+1 oder +1/+1/+1)',
    languages: 'Gemeinsprache, Aural',
    proficiencies: '2 Fertigkeiten nach Wahl',
    traits: [
      {
        name: 'Perfekte Nachahmung',
        description: 'Imitiert jedes gehörte Geräusch und jede Stimme detailgetreu.',
      },
      {
        name: 'Kenku-Erinnerung',
        description: 'ÜB× pro Langer Rast: Vorteil bei einem Fertigkeitswurf, in dem du Übung besitzt.',
      },
    ],
  },
];

export const STANDARD_RACES = DND_RACES.filter((r) => r.category === 'standard');
export const EXOTIC_RACES = DND_RACES.filter((r) => r.category === 'exotic');

export function findDndRace(raceName: string): DndRaceDefinition | undefined {
  const norm = raceName.trim().toLowerCase();
  return DND_RACES.find(
    (r) => r.name.toLowerCase() === norm || r.aliases.includes(norm)
  );
}

export function applyRaceSelection(
  pc: PlayerCharacter,
  nextRaceName: string
): PlayerCharacter {
  const raceDef = findDndRace(nextRaceName);
  if (!raceDef) {
    return {
      ...pc,
      race: nextRaceName,
    };
  }

  return {
    ...pc,
    race: raceDef.name,
    speed: raceDef.speed,
    languages: raceDef.languages,
    customRaceVision: undefined,
    customRaceTraits: undefined,
  };
}

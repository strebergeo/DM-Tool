export interface RuleEntry {
  id: string;
  category: 'Zustände' | 'Kampf & Aktionen' | 'Proben & SG' | 'Rast, Licht & Reise';
  title: string;
  summary: string;
  details: string[];
  table?: { cols: string[]; rows: string[][] };
}

export const CONDITION_NAMES = [
  'Betäubt',
  'Bewusstlos',
  'Bezaubert',
  'Blind',
  'Erschöpft',
  'Festgesetzt',
  'Gelähmt',
  'Gepackt',
  'Kampfunfähig',
  'Liegend',
  'Taub',
  'Unsichtbar',
  'Verängstigt',
  'Vergiftet',
  'Versteinert',
  'Konzentration',
];

export const RULES_DATA: RuleEntry[] = [
  {
    id: 'cond_blind',
    category: 'Zustände',
    title: 'Blind (Blinded)',
    summary: 'Kreatur sieht nichts und scheitert automatisch an Sehproben.',
    details: [
      'Scheitert automatisch an jedem Attributswurf, der Sehen erfordert.',
      'Eigene Angriffswürfe haben Nachteil.',
      'Angriffswürfe gegen die blinde Kreatur haben Vorteil.',
    ],
  },
  {
    id: 'cond_charmed',
    category: 'Zustände',
    title: 'Bezaubert (Charmed)',
    summary: 'Kann den Bezauberer nicht angreifen; soziale Proben haben Vorteil.',
    details: [
      'Kann den Bezauberer nicht angreifen oder mit schädlichen Fähigkeiten/Zaubern anvisieren.',
      'Der Bezauberer hat Vorteil bei allen Attributswürfen zur sozialen Interaktion mit der Kreatur.',
    ],
  },
  {
    id: 'cond_deafened',
    category: 'Zustände',
    title: 'Taub (Deafened)',
    summary: 'Hört nichts und scheitert an Hörproben.',
    details: [
      'Scheitert automatisch an jedem Attributswurf, der Hören erfordert.',
    ],
  },
  {
    id: 'cond_frightened',
    category: 'Zustände',
    title: 'Verängstigt (Frightened)',
    summary: 'Nachteil auf Proben/Angriffe solange Quelle sichtbar; keine Annäherung.',
    details: [
      'Nachteil auf Attributswürfe und Angriffswürfe, solange sich die Quelle der Furcht im Sichtfeld befindet.',
      'Kann sich nicht willentlich näher auf die Quelle der Furcht zubewegen.',
    ],
  },
  {
    id: 'cond_grappled',
    category: 'Zustände',
    title: 'Gepackt (Grappled)',
    summary: 'Bewegungsrate wird 0; endet wenn der Greifer kampfunfähig wird.',
    details: [
      'Bewegungsrate wird zu 0 und profitiert von keinem Bonus auf Bewegungsrate.',
      'Endet, wenn der Greifer kampfunfähig wird oder ein Effekt die Kreatur aus der Reichweite entfernt.',
      'Befreien: Aktion für Athletik oder Akrobatik gegen Athletik des Greifers.',
    ],
  },
  {
    id: 'cond_incapacitated',
    category: 'Zustände',
    title: 'Kampfunfähig (Incapacitated)',
    summary: 'Kann keine Aktionen und keine Reaktionen ausführen.',
    details: [
      'Kann weder Aktionen noch Bonusaktionen noch Reaktionen ausführen.',
      'Verliert sofort jede laufende Konzentration auf Zauber.',
    ],
  },
  {
    id: 'cond_invisible',
    category: 'Zustände',
    title: 'Unsichtbar (Invisible)',
    summary: 'Ohne besondere Sinne unmöglich zu sehen; Vorteil auf Angriffe.',
    details: [
      'Gilt als stark verschleiert zum Verstecken; Position kann noch über Geräusche/Spuren geortet werden.',
      'Eigene Angriffswürfe haben Vorteil.',
      'Angriffswürfe gegen die unsichtbare Kreatur haben Nachteil.',
    ],
  },
  {
    id: 'cond_paralyzed',
    category: 'Zustände',
    title: 'Gelähmt (Paralyzed)',
    summary: 'Kampfunfähig, bewegungsunfähig; Treffer aus 1,5 m sind kritisch.',
    details: [
      'Ist kampfunfähig und kann sich weder bewegen noch sprechen.',
      'Scheitert automatisch an STÄ- und GES-Rettungswürfen.',
      'Angriffswürfe gegen die Kreatur haben Vorteil.',
      'Jeder Treffer eines Angreifers innerhalb von 1,5 m ist automatisch ein Kritischer Treffer.',
    ],
  },
  {
    id: 'cond_petrified',
    category: 'Zustände',
    title: 'Versteinert (Petrified)',
    summary: 'In Stein verwandelt; Resistenz gegen allen Schaden, Gewicht ×10.',
    details: [
      'Wird samt nichtmagischer Ausrüstung in feste, unbelebte Substanz verwandelt; Gewicht verzehnfacht sich.',
      'Kampfunfähig, keine Bewegung, kein Sprechen, nimmt Umgebung nicht wahr.',
      'Angriffe gegen sie haben Vorteil; scheitert automatisch an STÄ-/GES-Rettungswürfen.',
      'Resistenz gegen allen Schaden; immun gegen Gift und Krankheit.',
    ],
  },
  {
    id: 'cond_poisoned',
    category: 'Zustände',
    title: 'Vergiftet (Poisoned)',
    summary: 'Nachteil auf Angriffswürfe und Attributswürfe.',
    details: [
      'Hat Nachteil auf alle Angriffswürfe und Attributswürfe.',
    ],
  },
  {
    id: 'cond_prone',
    category: 'Zustände',
    title: 'Liegend (Prone)',
    summary: 'Kriecht nur (halbe Rate); Nahkampf hat Vorteil, Fernkampf Nachteil.',
    details: [
      'Einzige Bewegungsart ist Kriechen (kostet doppelte Bewegung); Aufstehen kostet halbe Bewegungsrate.',
      'Eigene Angriffswürfe haben Nachteil.',
      'Angriffswürfe aus bis zu 1,5 m Entfernung haben Vorteil; alle weiter entfernten Angriffe haben Nachteil.',
    ],
  },
  {
    id: 'cond_restrained',
    category: 'Zustände',
    title: 'Festgesetzt (Restrained)',
    summary: 'Bewegungsrate 0; Nachteil auf eigene Angriffe und GES-Rettungswürfe.',
    details: [
      'Bewegungsrate wird 0.',
      'Angriffswürfe gegen sie haben Vorteil; eigene Angriffswürfe haben Nachteil.',
      'Nachteil auf Geschicklichkeitsrettungswürfe.',
    ],
  },
  {
    id: 'cond_stunned',
    category: 'Zustände',
    title: 'Betäubt (Stunned)',
    summary: 'Kampfunfähig, keine Bewegung, scheitert an STÄ-/GES-Rettungswürfen.',
    details: [
      'Kampfunfähig, kann sich nicht bewegen und spricht nur stammelnd.',
      'Scheitert automatisch an STÄ- und GES-Rettungswürfen.',
      'Angriffswürfe gegen die Kreatur haben Vorteil.',
    ],
  },
  {
    id: 'cond_unconscious',
    category: 'Zustände',
    title: 'Bewusstlos (Unconscious)',
    summary: 'Kampfunfähig, liegend; Nahkampftreffer aus 1,5 m sind kritisch.',
    details: [
      'Kampfunfähig, lässt Gehaltenes fallen und fällt zu Boden (Liegend).',
      'Scheitert automatisch an STÄ- und GES-Rettungswürfen.',
      'Angriffe haben Vorteil; Treffer innerhalb von 1,5 m sind Kritische Treffer.',
    ],
  },
  {
    id: 'cond_exhaustion',
    category: 'Zustände',
    title: 'Erschöpfung (Exhaustion 1–6)',
    summary: 'Kumulative Stufen von Nachteil bis Tod auf Stufe 6.',
    details: [
      'Jede lange Rast mit ausreichend Nahrung und Wasser senkt die Erschöpfung um 1 Stufe.',
    ],
    table: {
      cols: ['Stufe', 'Auswirkung (kumulativ)'],
      rows: [
        ['1', 'Nachteil auf Attributswürfe'],
        ['2', 'Bewegungsrate halbiert'],
        ['3', 'Nachteil auf Angriffswürfe und Rettungswürfe'],
        ['4', 'Trefferpunktemaximum halbiert'],
        ['5', 'Bewegungsrate auf 0 gesenkt'],
        ['6', 'Tod'],
      ],
    },
  },
  {
    id: 'combat_actions',
    category: 'Kampf & Aktionen',
    title: 'Aktionen im Kampf',
    summary: 'Übersicht aller Standardaktionen pro Zug neben Bewegung und Bonusaktion.',
    details: [
      'Angriff: Nah- oder Fernkampfangriff (oder Packen / Stoßen statt eines Waffenangriffs).',
      'Zaubern: Wirkt einen Zauber mit Zeitaufwand 1 Aktion.',
      'Spurt (Dash): Verdoppelt die verbleibende Bewegungsrate für diesen Zug.',
      'Rückzug (Disengage): Deine Bewegung löst in diesem Zug keine Gelegenheitsangriffe aus.',
      'Ausweichen (Dodge): Angriffe gegen dich haben Nachteil, du hast Vorteil auf GES-Rettungswürfe.',
      'Hilfe (Help): Gibt einem Verbündeten Vorteil auf die nächste Probe oder den nächsten Angriff.',
      'Verstecken (Hide): Geschicklichkeitsprobe (Heimlichkeit), um verborgen zu werden.',
      'Bereithalten (Ready): Definiere Auslöser + Aktion; verbraucht Reaktion beim Auslösen.',
    ],
  },
  {
    id: 'combat_cover',
    category: 'Kampf & Aktionen',
    title: 'Deckung, Sicht & Gelegenheitsangriffe',
    summary: 'Boni auf RK/GES-Rettungswürfe und Regeln beim Verlassen der Nahkampfreichweite.',
    details: [
      'Halbe Deckung: +2 Bonus auf RK und GES-Rettungswürfe (z.B. niedrige Mauer, andere Kreatur).',
      'Dreivierteldeckung: +5 Bonus auf RK und GES-Rettungswürfe (z.B. Schießscharte, dicker Baumstamm).',
      'Volle Deckung: Kann nicht direkt als Ziel eines Angriffs oder Zaubers gewählt werden.',
      'Gelegenheitsangriff: Reaktion, wenn eine sichtbare feindliche Kreatur deine Reichweite verlässt (außer bei Rückzug oder Teleportation).',
    ],
  },
  {
    id: 'combat_concentration',
    category: 'Kampf & Aktionen',
    title: 'Konzentration, Todesschutzwürfe & Sturz',
    summary: 'Wichtige Überlebens- und Zauberregeln während des Kampfes.',
    details: [
      'Konzentration: Bei Schaden KON-Rettungswurf gegen SG 10 oder halben erlittenen Schaden (höherer Wert gilt).',
      'Todesschutzwürfe (bei 0 TP): W20 ohne Modifikatoren gegen SG 10. 3 Erfolge = stabil, 3 Fehlschläge = Tod. Natürliche 20 = +1 TP sofort; Natürliche 1 = 2 Fehlschläge.',
      'Schaden bei 0 TP: Jeder Treffer = 1 Fehlschlag (Kritischer Treffer = 2 Fehlschläge).',
      'Sturzschaden: 1W6 Wuchtschaden pro 3 m Fallhöhe (Maximum 20W6) + Zustand Liegend.',
    ],
  },
  {
    id: 'skills_dc',
    category: 'Proben & SG',
    title: 'Schwierigkeitsgrade (SG) & Fertigkeiten',
    summary: 'Richtwerte für spontane Attributswürfe am Tisch und passive Werte.',
    details: [
      'Passive Probe = 10 + alle Modifikatoren (Vorteil = +5, Nachteil = -5).',
      'Stärke: Athletik',
      'Geschicklichkeit: Akrobatik, Fingerfertigkeit, Heimlichkeit',
      'Intelligenz: Arkane Kunde, Geschichte, Nachforschung, Naturkunde, Religion',
      'Weisheit: Heilkunde, Motiv erkennen, Tierkunde, Überlebenskunst, Wahrnehmung',
      'Charisma: Auftreten, Einschüchtern, Täuschen, Überzeugen',
    ],
    table: {
      cols: ['Schwierigkeit', 'SG'],
      rows: [
        ['Sehr leicht', '5'],
        ['Leicht', '10'],
        ['Mittel', '15'],
        ['Schwer', '20'],
        ['Sehr schwer', '25'],
        ['Nahezu unmöglich', '30'],
      ],
    },
  },
  {
    id: 'rest_travel',
    category: 'Rast, Licht & Reise',
    title: 'Kurze & Lange Rast, Licht und Marschtempo',
    summary: 'Regeneration zwischen Kämpfen, Sichtweiten und Tagesreisen.',
    details: [
      'Kurze Rast (1 Stunde): Trefferwürfel ausgeben (pro Würfel + KON-Mod. TP heilen), bestimmte Klassenfähigkeiten regenerieren.',
      'Lange Rast (8 Stunden): Alle TP wiederhergestellt, Hälfte der max. Trefferwürfel zurück, alle Zauberplätze zurück, -1 Erschöpfungsstufe. Max. 1× pro 24 Stunden.',
      'Lichtquellen: Fackel = 6 m helles Licht + 6 m dämmrig (1 Std.); Abblendbare Laterne = 9 m hell + 9 m dämmrig (6 Std.).',
      'Dämmriges Licht = leicht verschleiert (Nachteil auf Wahrnehmung durch Sehen). Dunkelheit = stark verschleiert (Effekt wie Blind).',
    ],
    table: {
      cols: ['Marschtempo', 'Pro Stunde', 'Pro Tag', 'Auswirkung'],
      rows: [
        ['Schnell', '6 km', '45 km', '-5 auf Passive Wahrnehmung'],
        ['Normal', '4,5 km', '36 km', 'Keine'],
        ['Langsam', '3 km', '27 km', 'Heimlichkeit möglich'],
      ],
    },
  },
];

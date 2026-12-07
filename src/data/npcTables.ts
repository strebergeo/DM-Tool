import { NPC } from '../types/dnd';
import { createId } from '../utils/dice';

export interface RaceOption {
  label: string;
  enPrompt: string;
  firstNames: string[];
  surnames: string[];
  defaultSkin: string[];
  defaultFeatures: string[];
}

export const RACES: RaceOption[] = [
  {
    label: 'Mensch',
    enPrompt: 'human',
    firstNames: ['Albrecht', 'Seraphina', 'Klara', 'Henrik', 'Maren', 'Lukas', 'Valeria', 'Tobias'],
    surnames: ['von Eichenfels', 'Weber', 'Krämer', 'Stahlberg', 'Falkenflug', 'Richter', 'Berger'],
    defaultSkin: ['sonnengebräunte Haut mit feinen Lachfalten', 'blasse, wettergegerbte Haut', 'warme olivbraune Haut', 'sommersprossige, helle Haut'],
    defaultFeatures: ['markante Narbe über der linken Augenbraue', 'ein silberner Siegelring am Daumen', 'Tintenflecken an den Fingerknöcheln', 'ein abgewetzter Messingkompass am Gürtel'],
  },
  {
    label: 'Hochelf',
    enPrompt: 'high elf with pointed ears and noble refined features',
    firstNames: ['Aelar', 'Sylvaria', 'Theren', 'Lia', 'Caelum', 'Naivara', 'Galinndan', 'Elowen'],
    surnames: ['Sternenweber', 'Silberblatt', 'Morgentau', 'Mondglanz', 'Lichtkron'],
    defaultSkin: ['alabasterhelle, makellose Haut', 'kühle elfenbeinfarbene Haut mit perlmutternem Schimmer', 'sanft goldgetönte Haut'],
    defaultFeatures: ['feine arkane Tätowierung auf dem Handrücken', 'ein filigranes Silberdiadem', 'spitze Ohren mit goldenen Klemmen', 'ein altes ledergebundenes Zauberbuch'],
  },
  {
    label: 'Waldelf',
    enPrompt: 'wood elf with pointed ears and wild woodland grace',
    firstNames: ['Faelar', 'Keyleth', 'Sariel', 'Quarion', 'Brynja', 'Thia', 'Enialis'],
    surnames: ['Moosläufer', 'Fichtenschatten', 'Hirschruf', 'Wurzelhüter', 'Laubwind'],
    defaultSkin: ['kupferbraune, sonnengegerbte Haut', 'erdige olivfarbene Haut', 'rindenbraune Haut mit zarten Moos-Tätowierungen'],
    defaultFeatures: ['geflochtene Federsträhne im Haar', 'Holzamulett eines Waldschreins', 'schlanke Jagdbogen-Schwielen an den Fingern', 'Moos- und Harzspuren an den Stiefeln'],
  },
  {
    label: 'Dunkelelf (Drow)',
    enPrompt: 'drow dark elf with obsidian-grey skin and sharp angular features',
    firstNames: ['Drizztar', 'Viconia', 'Jarlaxle', 'Quenthel', 'Solaufein', 'Zireael', 'Malice'],
    surnames: ['Do’Urden', 'Baenre', 'Xorlarrin', 'Nachtklinge', 'Tiefenschatten'],
    defaultSkin: ['tiefgraue bis obsidianschwarze Haut', 'aschgraue Haut mit violettem Unterton', 'schieferdunkle Haut'],
    defaultFeatures: ['weißes, fast leuchtendes Haar', 'leise klirrender Spinnen-Broschenverschluss', 'lichtempfindliche, scharf blickende Augen', 'versteckte Wurfdolche am Unterarm'],
  },
  {
    label: 'Bergzwerg',
    enPrompt: 'mountain dwarf with sturdy broad shoulders and braided hair',
    firstNames: ['Thorin', 'Brynja', 'Dain', 'Helga', 'Gimli', 'Brokk', 'Katra', 'Tordek'],
    surnames: ['Eisenfaust', 'Granitbart', 'Ambossklang', 'Tiefenstollen', 'Erzbrecher'],
    defaultSkin: ['rötlich-braune, rußgefärbte Haut', 'raue, wetterfeste Haut', 'kräftige bronzefarbene Haut'],
    defaultFeatures: ['kunstvoll mit Eisenringen geflochtener Bart oder Zopf', 'eine gebrochene Nase aus einer alten Schlägerei', 'schwere Schmiedeschürze', 'Runengravur auf der Gürtelschnalle'],
  },
  {
    label: 'Tiefling',
    enPrompt: 'tiefling with curved horns, subtle demonic heritage and tail',
    firstNames: ['Morthos', 'Kallista', 'Damakos', 'Orianna', 'Akmenos', 'Veritas', 'Nemeia'],
    surnames: ['Schwelglut', 'Aschenherz', 'Tugend', 'Nachtschwur', 'Dämmerung'],
    defaultSkin: ['karminrote Haut', 'tiefes Violettgrau', 'warme zimtbraune Haut mit dunklem Schimmer', 'schieferblaue Haut'],
    defaultFeatures: ['geschwungene Widderhörner mit Messingringen', 'einfarbige, glühende Iris ohne Pupillen', 'schlanker Schweif mit verschlissenem Talisman', 'Schwefelgeruch und Brandnarbe am Handgelenk'],
  },
  {
    label: 'Drachenblütiger',
    enPrompt: 'dragonborn humanoid with reptilian snout, scales, and draconic crest',
    firstNames: ['Rhogar', 'Akra', 'Balasar', 'Mishann', 'Torinn', 'Sora', 'Kriv'],
    surnames: ['Flammenkamm', 'Sturmschuppe', 'Goldzahn', 'Kerrhylon', 'Verthisathurgiesh'],
    defaultSkin: ['bronzene und goldgesprenkelte Schuppen', 'tiefrote, hitzegehärtete Schuppen', 'stahlgraue bis silbrige Schuppen', 'smaragdgrüne Schuppen'],
    defaultFeatures: ['abgesplitterte Schuppe am Kiefer', 'Kamm aus gezackten Hörnern', 'schweres Clan-Wappen auf dem Brustpanzer', 'glimmende Glutpartikel beim Ausatmen'],
  },
  {
    label: 'Halbork',
    enPrompt: 'half-orc with muscular build, prominent lower tusks and fierce presence',
    firstNames: ['Grommash', 'Shautha', 'Dench', 'Baggi', 'Thokk', 'Emen', 'Ront'],
    surnames: ['Knochenbrecher', 'Stahlhauer', 'Graufels', 'Donnertritt', 'Narbenarm'],
    defaultSkin: ['olivgrüne, vernarbte Haut', 'graugrüne, derbe Haut', 'dunkle aschgrüne Haut'],
    defaultFeatures: ['hervorstehende Unterkiefer-Hauer (einer mit Silber geflickt)', 'rituelle Kriegsbemalung auf der Wange', 'zerfetzte Wolfspelz-Schulterplatte'],
  },
  {
    label: 'Halbling',
    enPrompt: 'halfling with youthful agile stature, warm expression and curly hair',
    firstNames: ['Milo', 'Rosie', 'Pippin', 'Lidda', 'Cade', 'Bree', 'Merric'],
    surnames: ['Teeblatt', 'Hügelbau', 'Schnellfuß', 'Krugkeller', 'Guterleib'],
    defaultSkin: ['rosige, freundliche Haut', 'warm gebräunte Haut mit Grübchen'],
    defaultFeatures: ['barfüßig oder in geflickten Lederschuhen', 'übergroße Gewürztasche und Tabakspfeife', 'stets ein verschmitztes Grinsen'],
  },
  {
    label: 'Gnom',
    enPrompt: 'gnome with expressive eyes, small inventive frame and wild hair',
    firstNames: ['Alston', 'Bimpnottin', 'Fonkin', 'Nissa', 'Zook', 'Ellywick'],
    surnames: ['Funkenwerfer', 'Zahnrad', 'Schelmenhut', 'Ningle', 'Turen'],
    defaultSkin: ['nussbraune Haut mit Rußflecken', 'rosige Haut und wache Blicke'],
    defaultFeatures: ['mehrlinsige Messingbrille auf der Stirn', 'abstehende Haarsträhnen voller kleiner Werkzeuge', 'bunte Weste voller Taschen'],
  },
  {
    label: 'Tabaxi',
    enPrompt: 'tabaxi feline humanoid catfolk with patterned fur and sleek agility',
    firstNames: ['Wolke auf dem Berg', 'Flinker Schatten', 'Bernsteinblick', 'Regentanz'],
    surnames: ['vom Fichtengrat', 'der Küstenpfade', 'des Nebeltals'],
    defaultSkin: ['goldenes Leopardenfell mit dunklen Rosetten', 'silbergraues Luchsfell mit Pinselohren', 'tiefschwarzes Pantherfell'],
    defaultFeatures: ['klimpernde Glasperlen im Schwanzfell', 'geschlitzte Katzenaugen', 'geknotetes Lederband voller Fundstücke'],
  },
];

export const ROLES = [
  'Schankwirt / Braumeister',
  'Waffenschmied',
  'Arkanist / Gelehrte',
  'Hauptmann der Stadtwache',
  'Kräuterkundige / Alchemist',
  'Heimliche Informantin / Hehlerin',
  'Wanderpriester / Akolyth',
  'Adliger Ratsherr / Diplomatin',
  'Karawanenführer / Händler',
  'Kopfgeldjäger / Waldläufer',
  'Totengräber / Grabwächter',
  'Gaukler / Barde',
];

export const STATURES = [
  'schlank und drahtig, mit wachen, federnden Bewegungen',
  'breitschultrig und muskulös, gezeichnet von harter Arbeit',
  'gedrungen, kräftig und tief verwurzelt wirkend',
  'hager und hochgewachsen, mit leicht gebeugter Haltung',
  'stattlich und gepflegt, mit aufrechter, gebieterischer Haltung',
  'zierlich und unscheinbar, doch mit schneller Reaktionsfähigkeit',
];

export const HAIR_OPTIONS = [
  'schulterlanges, zerzaustes dunkelbraunes Haar',
  'silberweißes Haar, streng nach hinten geflochten',
  'kupferrotes, lockiges Haar unter einer Wollmütze',
  'glattrasierter Schädel mit feinen Tätowierungen',
  'rabenschwarzes, ölig zurückgekämmtes Haar mit grauen Schläfen',
  'kurz geschorenes, strohblondes Haar',
];

export const EYE_OPTIONS = [
  'stechend bernsteinfarbene Augen voller Misstrauen',
  'warme, haselnussbraune Augen mit tiefen Lachfalten',
  'eiskalte graublaue Augen, die jeden Raum abschätzen',
  'smaragdgrüne Augen mit einem leichten Silberfleck',
  'müde, dunkelbraune Augen mit tiefen Schatten',
  'leuchtend goldene Augen ohne sichtbare Pupille',
];

export const CLOTHING_OPTIONS = [
  'abgetragener Wollumhang über verstärktem Lederwams mit Messingschnallen',
  'dunkelblaue Gelehrtenrobe mit besticktem Kragen und silbernem Gürtel',
  'rußgeschwärzte Lederschürze über grobem Leinenhemd und schweren Stiefeln',
  'samtene Ratsherren-Tunika in Weinrot mit Pelzbesatz und Siegelkette',
  'geflickte Reisekleidung in Moosgrün und Braun mit Umhängetasche',
  'poliertes Kettenhemd unter einem wettergegerbten Waffenrock',
];

export const MOOD_POSES = [
  'leicht vornübergebeugt im warmen Kerzenschein, ruhiger wachsamer Blick',
  'selbstbewusst mit verschränkten Armen vor dunklem Steinwall',
  'mit einem halb vollen Zinnkrug in der Hand, freundliches Schmunzeln',
  'nachdenklich über ein altes Pergament gebeugt, gedimmtes Laternenlicht',
  'aufmerksam zur Seite blickend, Hand nahe am Schwertknauf',
];

export const BACKGROUNDS = [
  'Ehemaliger Soldat, der nach einer verlorenen Schlacht desertierte und nun still in einer Grenzstadt lebt.',
  'Ausgestoßener Gelehrter einer großen Akademie, der auf eigene Faust verbotene Ruinen erforscht.',
  'Aufgewachsen in den schattigen Gassen eines Hafenbezirks; kennt jedes Schmugglernetz der Region.',
  'Verarmtes Mitglied eines einst stolzen Adelshauses, das nach Beweisen für eine alte Intrige sucht.',
  'Treuer Tempeldiener eines vergessenen Gottes, der heimlich Reliquien vor Plünderern schützt.',
  'Erfahrener Handwerker der Gilde, dessen Meisterstück vor Jahren gestohlen wurde.',
];

export const PERSONALITY_TRAITS = [
  'Spricht leise, sodass Zuhörer sich automatisch vorbeugen müssen.',
  'Sammelt kuriose Münzen, Knöpfe oder kleine mechanische Teile.',
  'Misstraut Magie zutiefst, respektiert aber gute Bezahlung.',
  'Macht stets trockene, galgenhumorige Bemerkungen in brenzligen Lagen.',
  'Notiert sich jede Begegnung heimlich in einem kleinen Lederbuch.',
  'Behandelt Fremde zunächst übertrieben höflich, bis sie ein Geheimnis preisgeben.',
];

export const IDEALS = [
  'Freiheit: Niemand sollte die Schulden oder Ketten eines anderen tragen.',
  'Wissen: Vergrabene Wahrheiten gehören ans Licht, egal wie gefährlich sie sind.',
  'Gemeinschaft: Das Dorf überlebt nur, wenn alle füreinander einstehen.',
  'Ehrgeiz: Eines Tages wird mein Name in den Chroniken stehen.',
  'Gleichgewicht: Jede Macht hat ihren Preis, und ich achte darauf, wer ihn zahlt.',
];

export const BONDS = [
  'Beschützt ein jüngeres Geschwisterteil, das von einer Diebesgilde bedroht wird.',
  'Hütet den letzten Schlüssel zu einer versiegelten Gruft unter der Stadt.',
  'Schuldet einem mysteriösen Waldläufer das Leben.',
  'Will die zerstörte Schmiede der Familie wieder aufbauen.',
];

export const FLAWS = [
  'Kann einer gut bezahlten Wette oder einem Glücksspiel kaum widerstehen.',
  'Unterschätzt regelmäßig die Entschlossenheit scheinbar schwacher Gegner.',
  'Verheimlicht eine langsame Verfluchung, die nachts Schmerzen verursacht.',
  'Lässt sich durch Schmeicheleien über vergangene Taten leicht ablenken.',
];

export const SECRETS = [
  'Arbeitet heimlich als Informant für die örtliche Kult-Zelle, um seine Schulden abzubezahlen.',
  'Besitzt eine gefälschte Adelsurkunde und ist gar nicht die Person, für die sie sich ausgibt.',
  'Weiß genau, wo der nächste Eingang zum Unterreich verborgen liegt, fürchtet sich aber davor.',
  'Hat vor Monaten ein magisches Artefakt im Keller versteckt, das langsam das Wasser verdirbt.',
  'Ist in Wahrheit ein ehemaliges Mitglied der Abenteurergruppe, die vor zehn Jahren verschwand.',
];

export const SPEECH_STYLES = [
  'Knapp, schnörkellos, räuspert sich oft zwischen Sätzen.',
  'Melodisch und bedächtig, benutzt altmodische Höflichkeitsformen.',
  'Rau, tief und voller Seemanns- oder Handwerker-Sprichwörter.',
  'Schnell und nervös, wiederholt die letzten zwei Worte anderer.',
];

export const ART_STYLES: { label: string; enPrompt: string }[] = [
  {
    label: 'Klassische Fantasy-Ölmalerei',
    enPrompt: 'painterly dark fantasy oil portrait, rich chiaroscuro lighting, textured brushstrokes, Dungeons & Dragons official rulebook art style',
  },
  {
    label: 'D&D Charakterkonzept-Art',
    enPrompt: 'detailed fantasy RPG character concept illustration, clean linework, rich color palette, atmospheric rim light, neutral dark background',
  },
  {
    label: 'Düsterer Realismus',
    enPrompt: 'gritty realistic medieval fantasy portrait, natural candlelight, weathered textures, cinematic depth of field',
  },
  {
    label: 'Aquarell & Tusche-Illustration',
    enPrompt: 'hand-inked fantasy book illustration with muted watercolor washes, fine crosshatching, parchment mood',
  },
];

export function buildImagePrompt(npc: Omit<NPC, 'id' | 'imagePrompt' | 'createdAt'>): string {
  const raceObj = RACES.find((r) => r.label === npc.race);
  const styleObj = ART_STYLES.find((s) => s.label === npc.artStyle) ?? ART_STYLES[0];
  const raceEn = raceObj ? raceObj.enPrompt : npc.race;

  return [
    `${styleObj.enPrompt}`,
    `Subject: ${npc.age} ${npc.gender} ${raceEn}, role: ${npc.titleRole}`,
    `Physique & skin: ${npc.stature}, ${npc.skinTone}`,
    `Hair & eyes: ${npc.hair}, ${npc.eyes}`,
    `Attire: ${npc.clothing}`,
    `Distinctive detail: ${npc.distinctiveFeature}`,
    `Pose & lighting: ${npc.moodPose}`,
    `No text, no watermark, crisp focal portrait.`,
  ]
    .filter(Boolean)
    .join('. ');
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateRandomNpc(partialLock?: Partial<NPC>): NPC {
  const race = partialLock?.race || pick(RACES).label;
  const raceObj = RACES.find((r) => r.label === race) ?? RACES[0];
  const gender = partialLock?.gender || pick(['Männlich', 'Weiblich', 'Divers']);
  const age = partialLock?.age || pick(['Junger Erwachsener', 'Mittleren Alters', 'Reif / Gezeichnet', 'Alt / Ehrwürdig']);
  const firstName = pick(raceObj.firstNames);
  const surname = pick(raceObj.surnames);

  const base: Omit<NPC, 'id' | 'imagePrompt' | 'createdAt'> = {
    name: partialLock?.name || `${firstName} ${surname}`,
    titleRole: partialLock?.titleRole || pick(ROLES),
    race,
    gender,
    age,
    alignment: partialLock?.alignment || pick(['Rechtschaffen Gut', 'Neutral Gut', 'Chaotisch Gut', 'Rechtschaffen Neutral', 'Neutral', 'Chaotisch Neutral', 'Neutral Böse']),
    stature: partialLock?.stature || pick(STATURES),
    skinTone: partialLock?.skinTone || pick(raceObj.defaultSkin),
    hair: partialLock?.hair || pick(HAIR_OPTIONS),
    eyes: partialLock?.eyes || pick(EYE_OPTIONS),
    clothing: partialLock?.clothing || pick(CLOTHING_OPTIONS),
    distinctiveFeature: partialLock?.distinctiveFeature || pick(raceObj.defaultFeatures),
    moodPose: partialLock?.moodPose || pick(MOOD_POSES),
    background: partialLock?.background || pick(BACKGROUNDS),
    personalityTrait: partialLock?.personalityTrait || pick(PERSONALITY_TRAITS),
    ideal: partialLock?.ideal || pick(IDEALS),
    bond: partialLock?.bond || pick(BONDS),
    flaw: partialLock?.flaw || pick(FLAWS),
    secret: partialLock?.secret || pick(SECRETS),
    speechStyle: partialLock?.speechStyle || pick(SPEECH_STYLES),
    locationMet: partialLock?.locationMet || 'Noch nicht begegnet',
    artStyle: partialLock?.artStyle || ART_STYLES[0].label,
    imageUrl: partialLock?.imageUrl,
    notes: partialLock?.notes || '',
  };

  return {
    ...base,
    id: createId('npc'),
    imagePrompt: buildImagePrompt(base),
    createdAt: new Date().toISOString(),
  };
}

export const INITIAL_NPCS: NPC[] = [
  {
    id: 'npc_bram_ironkeg',
    name: 'Bram Fassbinder',
    titleRole: 'Schankwirt / Braumeister',
    race: 'Bergzwerg',
    gender: 'Männlich',
    age: 'Reif / Gezeichnet',
    alignment: 'Neutral Gut',
    stature: 'gedrungen, kräftig und tief verwurzelt wirkend',
    skinTone: 'warme, sonnen- und herdfeuergerötete Haut mit Lachfalten',
    hair: 'kupferroter Bart mit drei dicken Eisenring-Zöpfen und schulterlangem Haar',
    eyes: 'warme, haselnussbraune Augen mit tiefen Lachfalten',
    clothing: 'abgenutzte Lederschürze voller Hopfenflecken über kariertem Wollhemd, Schlüsselbund am Gürtel',
    distinctiveFeature: 'schwerer Eichenhumpen in der linken Hand, kleiner Silberschlüssel am Gürtel',
    moodPose: 'mit einem halb vollen Zinnkrug im warmen Laternenlicht der Taverne, einladendes Lächeln',
    background: 'Ehemaliger Tunnelwächter, der nach einem Einsturz eine ruhige Taverne an der Handelsstraße übernahm.',
    personalityTrait: 'Merkt sich jedes Getränk, das ein Gast vor Jahren bestellt hat.',
    ideal: 'Gemeinschaft: Ein warmes Feuer und ein ehrliches Wort retten mehr Seelen als jede Klinge.',
    bond: 'Hütet die Taverne „Zum Rußigen Amboss“ als neutralen Treffpunkt für alle Fraktionen.',
    flaw: 'Schlägt keinem in Not einen Kredit ab, was ihn in Schulden bei der Händlergilde bringt.',
    secret: 'In seinem Bierkeller verbirgt sich hinter dem großen Eichenfass ein verschütteter Zugang zu einer alten Zwergenmine.',
    speechStyle: 'Herzhaft, dröhnend, lacht oft aus tiefster Kehle.',
    locationMet: 'Taverne „Zum Rußigen Amboss“',
    artStyle: 'Klassische Fantasy-Ölmalerei',
    imagePrompt:
      'Painterly dark fantasy character portrait of a seasoned mountain dwarf innkeeper with an intricately braided copper beard with iron rings, worn leather apron over plaid wool tunic, holding a wooden ale mug, warm tavern lantern rim light, dark neutral background. No text.',
    dialogueHook: '„Setzt euch ans Feuer, Reisende! Der erste Humpen geht aufs Haus, wenn ihr Neuigkeiten vom Ostpass bringt.“',
    roleplayTip: 'Reibt sich beim Nachdenken über den mittleren Bartzopf und spricht langsam, aber bestimmt.',
    imageUrl: '/src/assets/images/npc_dwarf_innkeeper_1796464324421.jpg',
    createdAt: '2026-12-01T12:00:00.000Z',
  },
  {
    id: 'npc_vaelis_starweave',
    name: 'Vaelis Sternenweber',
    titleRole: 'Arkanist / Gelehrte',
    race: 'Hochelf',
    gender: 'Männlich',
    age: 'Ehrwürdig / Zeitlos',
    alignment: 'Rechtschaffen Neutral',
    stature: 'schlank und hochgewachsen, mit ruhiger, gemessener Haltung',
    skinTone: 'kühle elfenbeinfarbene Haut',
    hair: 'langes silberweißes Haar mit zwei schmalen Zöpfen neben den spitzen Ohren',
    eyes: 'bernsteingoldene Augen mit ruhigem, durchdringendem Blick',
    clothing: 'tiefblaue indigofarbene Arkanisten-Robe mit feiner Messing-Stickerei und Sternbildern',
    distinctiveFeature: 'goldene Runen-Tätowierung auf der rechten Hand und altes ledergebundenes Buch unterm Arm',
    moodPose: 'nachdenklich neben einer einzelnen brennenden Kerze vor dunkler Steinmauer',
    background: 'Ehemaliger Archivar des Hohen Turms, der das Verschwinden mehrerer magischer Ley-Linien untersucht.',
    personalityTrait: 'Beantwortet Fragen gern mit Gegenfragen, um die Absichten seines Gegenübers zu prüfen.',
    ideal: 'Wissen: Verbotene Magie muss verstanden und bewacht werden, nicht verbrannt.',
    bond: 'Sucht nach dem dritten Band der Chroniken von Netheril.',
    flaw: 'Unterschätzt oft die Dringlichkeit sterblicher Probleme wegen seiner langen Lebensspanne.',
    secret: 'Die Rune auf seiner Hand ist ein Siegel, das einen gebundenen Schatten-Dämon in Zaum hält.',
    speechStyle: 'Melodisch, präzise, vermeidet Umgangssprache.',
    locationMet: 'Bibliothek von Silbermond',
    artStyle: 'Klassische Fantasy-Ölmalerei',
    imagePrompt:
      'Painterly dark fantasy character portrait of an enigmatic high elf arcanist with silver braided hair, golden rune tattoo on hand, deep indigo robes with brass constellation embroidery, holding an ancient leather tome, warm candlelight against dark stone. No text.',
    dialogueHook: '„Ihr sucht eine Antwort auf ein Rätsel, das ihr noch nicht einmal richtig zu stellen wisst.“',
    roleplayTip: 'Spricht mit sehr ruhiger, fast flüsternder Stimme und blinzelt kaum.',
    imageUrl: '/src/assets/images/npc_elf_arcanist_1796464324675.jpg',
    createdAt: '2026-12-01T12:05:00.000Z',
  },
];

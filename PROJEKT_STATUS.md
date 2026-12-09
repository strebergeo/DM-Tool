# PROJEKT_STATUS.md – D&D 5e Meisterschirm („Dungeon Tool“)

> **Für alle KIs und Entwickler: Diese Datei zuerst lesen und nach JEDER Änderung oder neuen Idee aktualisieren**
> (Changelog ergänzen, Backlog/Entscheidungen pflegen). Sie ist das gemeinsame Gedächtnis des Projekts.
> Sprache des Projekts und der Oberfläche: **Deutsch**.

## 1. Worum geht es?
Digitaler Meisterschirm für Spielleiter (DM) von D&D 5e: Kampagnen, Initiative, Monster, NSCs, Zauber, Regeln, Weltkarte und vor allem
eine **Battlemap** (taktisches Raster mit Tokens, Nebel des Krieges, Fackeln, Ebenen) samt **Map-Creator** und einer **Spieleransicht
auf einem zweiten Monitor**. Entwickelt vom Nutzer (DM) zusammen mit KI-Assistenten.

**Zielgruppe der Weitergabe:** Freunde ohne technisches Wissen. Deshalb: Endprodukt ist eine **Windows-.exe ohne Installation**
(kein Node.js nötig). Die .exe wird erst gebaut, wenn der Nutzer das Projekt für fertig erklärt.

## 2. Technik
- Frontend: React + TypeScript, Tailwind CSS (v4), Lucide Icons, Vite.
- Daten: ausschließlich `localStorage` im Browser (keine Datenbank). Export/Import als Datei für Kampagnen.
- `server.ts` (Express + `@google/genai`): KI-Endpunkte (`/api/...`). **Vorerst deaktiviert/nicht Teil der .exe** (siehe Entscheidungen).
- Windows-.exe: `launcher/main.go` (Go, nur Standardbibliothek) bettet die gebaute App ein, startet lokalen Server auf `127.0.0.1:47831`
  (feste Ports 47831–47835, damit `localStorage` immer am selben Ursprung liegt), öffnet Edge/Chrome im App-Modus (`--app=`),
  Heartbeat (`/__ping`), Beenden (`/__quit`, nur POST mit Header `X-Meisterschirm-Quit: 1`), ältere Instanz wird per Versions-Prüfsumme abgelöst.

## 3. Bauen / Starten (Details: ENTWICKLUNG.md)
- Entwickeln: `npm install --legacy-peer-deps`, `npm run dev`.
- Einzeldatei (läuft per Doppelklick, `file://`): `npx vite build -c vite.single.config.ts` → `dist-single/index.html`
  (Bilder verkleinert und eingebettet, PWA/Service-Worker durch Stub ersetzt, `__BUILD_ID__` = Build-Zeitstempel, in der Kopfzeile sichtbar).
- .exe: `./build-exe.sh` (braucht Go + Python/Pillow). Cross-Build für Windows von Linux möglich (`GOOS=windows`).

## 4. Ordnerübersicht
- `src/App.tsx` – Hauptzustand, Navigation, Kampagnen, Verdrahtung Battlemap/Creator.
- `src/components/BattlemapPlay.tsx` – Spielmodus (Tokens, Nebel, Messen, Raster-Knopf, 2. Monitor, Kanten/Türen).
- `src/components/BattlemapCreator.tsx` – Map-Creator (Böden, Wände, Türen, Fackeln, Ebenen, Entwürfe, Kategorisierte Objekt-Dropdowns, Cursor-Modus).
- `src/components/PlayerBattlemapView.tsx` – Spieleransicht (URL `?view=player-battlemap`).
- `src/components/BattlemapTileDecor.tsx` – Texturen und über 35 detaillierte SVG-Objekte (Lichtquellen, Möbel, Dungeon, Natur, Fallen, Blut & Knochen).
- `src/data/battlemapTiles.ts` – Kachelarten, Objekt-Kategorien (`CREATOR_OBJECT_CATEGORIES`), `tileBorderColor()`.
- `src/utils/` – Würfel, Sichtlinie (`lineOfSight` - blockiert durch Wände, Fenster, geschlossene Türen), Ebenen, Token-Werte, Zauberplätze.
- `launcher/` – Go-Starter der .exe. `server.ts` – KI-Server (inaktiv).

## 5. Wichtige Konzepte (bitte beachten!)
- **Standard-Karten** (Stein, Holz, Wiese; `isStandard`/`standardKind`, Name beginnt mit „Standard:“) sind nur für **Schnellkämpfe** im Spielmodus.
  Sie erscheinen **nie** im Map-Creator und sind dort nicht bearbeitbar/kopierbar/löschbar (`isStandardBattleMap`, `isCreatorListed` in `mapPresets.ts`).
- **Neue Karten im Creator** (`newMap`-State in `App.tsx`) existieren nur im Speicher und stehen **nicht** in der Kartenliste, bis sie erfolgreich
  gespeichert sind. Speichern geht nur mit mindestens einer festen (nicht transparenten) Kachel (`hasSolidTiles`). Nur-transparente Karten werden
  in Creator **und** Spielmodus-Liste ausgeblendet (nicht gelöscht).
- Creator hat eigene Auswahl (`creatorMapId`), unabhängig von der aktiven Karte im Spielmodus (`activeBattlemapId`).
- **Nahtlose Kacheln & Auto-Fit:** Böden haben keine Randlinien; Raster ist optional (`dm_show_grid`, Knopf „Raster an/aus“ im Spielmodus, gilt auch am 2. Monitor).
  Map-Creator und Spielmodus nutzen eine **feste Bühne** (`MapViewport.tsx`): keine Scrollbalken, Karte wird beim Laden automatisch eingepasst (größte Kachelgröße 8–128 px, bei der die ganze Karte sichtbar ist) und zentriert. Verschieben per Transform (mittlere Maustaste, Leertaste, Werkzeug „Verschieben“ oder Pfeil-Knöpfe), Mausrad zoomt auf die Mausposition, „Einpassen“ setzt die Ansicht zurück. `cellPx` bleibt die echte Pixelgröße einer Kachel (keine Skalierung), damit alle Maus-/Koordinatenberechnungen unverändert bleiben.
- **Objekt-Kategorien im Map-Creator:** Über 35 Objekte übersichtlich in Popover-Kategorien unterteilt:
  - *Lichtquellen*: Fackel (mit Farbauswahl), Lagerfeuer, Kohlebecken, Magischer Kristall, Kronleuchter.
  - *Möbel*: Tisch, Stuhl, Bett, Bücherregal, Schrank, Waffenständer, Schreibtisch, Thron.
  - *Dungeon & Gruft*: Schatzkiste, Fass, Säule, Altar, Sarkophag, Käfig, Treppen.
  - *Natur & Gelände*: Baum, Busch, Felsbrocken, Leuchtpilze, Steinbrunnen.
  - *Fallen & Gefahren*: Bärenfalle, Stachelfalle, Magische Glyphe, Spinnweben.
  - *Blut & Knochen*: Skelett, Grab, Grabstein, Blutspritzer, Blutspur, Blutlache.
- **Steuerung & Maus:** 
  - Im **Map-Creator**: Rechte Maustaste gedrückt halten + über Zellen ziehen **löscht fortlaufend alle überfahrenen Objekte** (kein Pan mehr per rechter Maustaste). Verschieben der Map: mittlere Maustaste, Leertaste gedrückt oder Werkzeug „Verschieben“ (`pan`). Im Wand/Kanten-Modus (`edge`/`room`) zieht die rechte Maustaste weiterhin Wände zum Löschen auf.
  - Auf der **Battlemap (Spielmodus)**: Rechte Maustaste öffnet das Kontextmenü (kein Pan per rechter Maustaste).
  - **Doppel-Rechtsklick** (zweimal auf dieselbe Zelle innerhalb 400 ms): Verlässt aktive Werkzeuge zurück zum Mauszeiger (`cursor`).
  - **Einzelner Rechtsklick**: Löscht gezielt Objekte oder radiert Wände/Kanten.
- **Creator-Listener mit `[]`-Abhängigkeiten** (z. B. `window`-mouseup) dürfen keine Funktionen aufrufen, die `battlemap` lesen, außer über Refs (`commitEdgeDragRef`), sonst arbeiten sie mit veraltetem Zustand. Rechtsklick-Löschen läuft deshalb über `rightEraseMapRef` (laufend aktualisierte Karte während des Ziehens).
- **Sichtlinie & Kollision:** Spieler-Tokens können nicht durch Mauern, Fenster oder geschlossene Türen gezogen werden.
- **Sync 2. Monitor:** `BroadcastChannel('meisterschirm_battlemap_sync')` + `localStorage`-Key `dm_battlemap` (spielersichere Karte, Monsterwerte entfernt).
- `localStorage`-Keys: `dm_campaigns_list_v1`, `dm_active_campaign_id`, `dm_active_section`, `dm_battlemap`, `dm_show_grid`.

## 6. Entscheidungen (mit Begründung)
| Datum | Entscheidung | Grund |
|---|---|---|
| 2026-12-06 | .exe über Go-Launcher + eingebettete Einzeldatei statt Electron | winzig (~6 MB), keine Installation, Edge ist auf Windows immer vorhanden |
| 2026-12-06 | KI-Assistent vorerst aus dem Grundgerüst genommen | kein API-Schlüssel in Weitergabe-Version; evtl. später als Modul (siehe Backlog) |
| 2026-12-06 | Karteneditor, Battlemap, Map-Creator bleiben vollständig erhalten | Kernfunktionen des Nutzers |
| 2026-12-07 | Auto-Fit Kachelgröße + zentrierter Start | Ersetzt am 2026-12-08 durch die feste Bühne (`MapViewport.tsx`): Scroll-basiertes Verschieben und der Auto-Fit mit Mindestgröße 36 px fühlten sich nicht flüssig an |
| 2026-12-08 | Feste Bühne mit Transform-Kamera in Creator, Spielmodus und Spieleransicht | Keine Scrollbalken, flüssiges Verschieben, Zoom auf Mausposition, Kartenfläche an Fensterauflösung gekoppelt |
| 2026-12-08 | Creator: Kartenkante oben/links fest an der Bühne (`pinTopLeft`) | Bessere Orientierung beim Bauen, Feld 0,0 bleibt immer an derselben Stelle; im Spielmodus nicht aktiv |
| 2026-12-08 | Battlemap (Spielmodus + Spieleransicht) zentriert immer auf den im Map-Creator gesetzten Startpunkt der Spielertokens (`focusCell` in `useMapCamera`) | Die Spieler starten dort, also soll die Ansicht beim Laden dort liegen statt auf der Kartenmitte. Ohne gesetzten Startpunkt: wie bisher ganze Karte zentriert |
| 2026-12-08 | Neue Karten im Creator starten bei 120×120 und werden beim Speichern zugeschnitten | Man arbeitet frei ohne ständig das Raster zu erweitern; gespeichert wird nur der genutzte Bereich. Beim erneuten Öffnen ist die Karte klein, „Max“ erweitert sie wieder |
| 2026-12-08 | Rechte Maustaste im Creator = Löschpinsel statt Pan | Mehrere Objekte lassen sich in einem Zug entfernen; Pan bleibt über Mittelklick/Leertaste/Werkzeug erreichbar |
| 2026-12-08 | Lichtfarbe gilt für alle Lichtquellen, Standard bleibt Warm (Amber) | Einheitliches Verhalten; Kristall und Leuchtpilze haben keine eigene Standardfarbe mehr |
| 2026-12-08 | Kategorisierte Objekt-Dropdowns im Map-Creator | Über 35 Objekte übersichtlich in Kategorien (Licht, Möbel, Dungeon, Natur, Fallen, Blut) eingeteilt für einfache Einrichtung von Häusern & Dungeons |

## 7. Changelog (neueste zuerst)
- **2026-12-09** Blutlache und Blutfleck realistischer (`BattlemapTileDecor.tsx`): Neue Hilfen `organicBlob`/`smoothClosedPath`/`bloodHash` erzeugen unregelmäßige, weich gerundete Formen, die pro Feld leicht anders aussehen. **Blutlache:** ausgelaufener Rand mit Ausläufern, drei Tiefenstufen (außen dünn und heller, innen dunkler), weicher Glanz, abgesetzte Tropfen. **Blutfleck:** gerichtetes Spritzmuster aus länglichen Tropfen, die nach außen kleiner werden, mit Sprühnebel und Aufprallpunkt.
- **2026-12-09** Battlemap (Spielmodus): Kleine gespeicherte Karten ließen sich durch die festen Kanten nicht mehr verschieben. Neue Option `pinFreeEnd` in `useMapCamera`: Nur die linke und obere Kante bleiben fest, nach links/oben lässt sich die Karte frei verschieben (mindestens ~96 px bleiben sichtbar), unabhängig von der Kartengröße. Der Map-Creator bleibt streng (Karte nur bis zum rechten/unteren Rand).
- **2026-12-09** Blutspur sieht jetzt wie eine Schmierspur aus statt wie ein Strahl (`BattlemapTileDecor.tsx`, `blood_trail`): Breite und Mittellinie schwanken sanft (Rauschen aus der globalen Feldposition, daher an jeder Zellkante identisch und nahtlos), Enden laufen spitz zu, Kurven/T/Kreuzungen werden mit rundem Knoten verbunden, dazu Spritzer neben der Spur und feuchte Glanzpunkte. Farben sind weicher abgestuft.
- **2026-12-09** Blutspur nahtlos (Grundlage, siehe oben) (`BattlemapTileDecor.tsx`): Ursache der Lücken war der 2-px-Innenabstand (`p-0.5`) in `BattleObjectLayer` und unterschiedliche Breiten an den Zellkanten. Jetzt zeichnet jede Zelle von der Mitte gerade Stücke zu den Nachbarn (Außenrand 10–30, Innenfläche 14–26, Kern 18–22 an jeder Kante gleich), 1,5 Einheiten Überstand mit deckenden Farben, kein Innenabstand und kein Schatten für `blood_trail`. Kurven, T-Stücke, Kreuzungen und Enden sind abgerundet. Einzelfeld und Werkzeug-Symbol unverändert.
- **2026-12-09** Map-Creator: Rastergröße ändern schneidet **nichts Gezeichnetes mehr ab**. `getBattleMapMinSize` (`mapPresets.ts`) liefert die kleinste Größe, die alle Ebenen behält (Böden, Objekte, Farben, Kanten, Spielfiguren, Startposition; min. 8×6). „Anwenden“ und „An Bildschirm“ werden darauf angehoben, das Größen-Fenster zeigt die kleinste mögliche Größe und einen Hinweis, wenn angehoben wurde. Leere Ränder rechts/unten fallen weiterhin weg.
- **2026-12-09** Battlemap (Spielmodus): Schwebendes Steuerkreuz unten rechts (Pfeile, „Einpassen“, „Startpunkt“) entfernt. Der Knopf **„Startpunkt“** sitzt jetzt in der oberen Werkzeugzeile neben „Spieler-Sicht Vorschau“ und „2. Monitor“ (nur sichtbar, wenn die Karte einen Startpunkt hat). Verschieben geht weiter per Ziehen mit Leertaste, Mittelklick oder Werkzeug „Verschieben“, Zoom über −/+ und Mausrad.
- **2026-12-08** Map-Creator: Raster steht nicht mehr als Leiste über der Karte oder im Reiter, sondern als kompakter Knopf mit der Kartengröße (z. B. „120×120“) in der oberen Aktionszeile neben „Neue leere Karte“. Ein Klick öffnet ein kleines Fenster (Breite × Höhe, Anwenden, An Bildschirm, Max). Dadurch bekommt die Karte den vollen Platz. Der Reiter „Karte“ enthält nur noch Nebel & Start und „Ebene leeren".
- **2026-12-08** Map-Creator: Kopfzeile über der Karte entfernt, damit die Werkzeugleiste direkt neben der Karte beginnt. **Ebenen** (Wechsel, Darüber/Darunter, Löschen) stehen als schmale Zeile über den Reitern. Reiter 4 heißt jetzt **Karte** und enthält Raster (Breite × Höhe, Anwenden, An Bildschirm, Max), Nebel & Start und „Ebene leeren“. Zoom (−/+ und px) sitzt im schwebenden Steuerkreuz unten rechts in der Karte, „Karten-Baufläche“ und der Entwurf-Hinweis stehen als Zeile unter der Karte.
- **2026-12-08** Map-Creator: Linke Werkzeugspalte neu geordnet (`BattlemapCreator.tsx`). Mauszeiger und Verschieben sind immer sichtbar, darunter vier Reiter: **Malen** (Böden, Farbe, Pinsel), **Bauen** (Wände, Türen, Fenster, Raum), **Objekte** (Kategorien), **Nebel & Start** (Start-Nebel, Nebel weg, Startposition). Raster (Breite × Höhe, Anwenden, An Bildschirm, Max) und Zoom (−/+) stehen jetzt in einer Leiste direkt über der Karte. Bedienelemente etwas größer (Höhe 36 px, Spalte 460 px breit).
- **2026-12-08** Battlemap: Beim Laden einer Karte (und bei Kartenwechsel/Ebenenwechsel) wird die Ansicht auf den im Map-Creator gesetzten **Startpunkt** zentriert (Kachelgröße mindestens 48 px im Spielmodus, ca. 64 px am 2. Monitor). `useMapCamera` hat dafür `focusCell`/`focusCellPx` und `focus()`; neuer Knopf „Startpunkt“ im Spielmodus (nur sichtbar, wenn ein Startpunkt gesetzt ist), „Einpassen“ zeigt weiterhin die ganze Karte. Spieleransicht: gleiche Zentrierung beim Laden. Fehler behoben: `startPosition` wurde nicht an den 2. Monitor synchronisiert (`playerSafeMap` in `App.tsx`). Nachtrag: Spielmodus nutzt ebenfalls `pinTopLeft` (linke/obere Kante fest, kein Herausschieben ins Leere; liegt der Startpunkt nahe am Rand, sitzt er links/oberhalb der Mitte). Spieleransicht: Pan so begrenzt, dass die Karte das Bild füllt (nie leerer Raum neben der Karte), ist sie kleiner, bleibt sie mittig.
- **2026-12-08** Map-Creator: Obere und linke Kartenkante (Feld 0,0) sind an der Bühnenkante fixiert (`pinTopLeft` in `useMapCamera`). Die Karte lässt sich nur noch nach links/oben schieben, bis der rechte bzw. untere Rand erreicht ist, nie ins Leere über oder links von der Karte. „Einpassen“ richtet die Karte oben links aus. Battlemap-Spielmodus bleibt unverändert (zentriert, freie Begrenzung).
- **2026-12-08** Map-Creator: Neue Karten starten mit der Maximalfläche (120×120). Große Karten öffnen oben links mit bequemer Kachelgröße (40 px) statt komplett eingepasst; „Einpassen“ zeigt weiterhin die ganze Karte. Beim **Speichern** wird die Karte automatisch auf den bearbeiteten Bereich zugeschnitten (`cropBattleMapToContent` in `mapPresets.ts`: Böden, Objekte, Farben, Kanten, Türen, Startposition, Spielfiguren, alle Ebenen; Mindestgröße 8×6; Standard-Karten unverändert). Der Speichern-Knopf zeigt die neue Größe. Neuer Knopf „Max“ erweitert eine gespeicherte Karte wieder auf 120×120.
- **2026-12-08** Feste Bühne (`src/components/MapViewport.tsx`, Hook `useMapCamera`) für Map-Creator und Battlemap-Spielmodus: Kartenfläche füllt den freien Platz im Fenster, keine Scrollbalken mehr; Verschieben per CSS-Transform (flüssig, mit sanfter Begrenzung), Mausrad-Zoom auf die Mausposition, „Einpassen“ wählt automatisch die größte Kachelgröße, bei der die ganze Karte sichtbar ist (auch beim Laden, bei neuer Rastergröße und bei Fenstergrößenänderung, solange nicht manuell verschoben/gezoomt). Spieleransicht (2. Monitor): Zoom auf die Mausposition, Pan begrenzt, Zoom bis 600 %. Creator: Zwei-Spalten-Layout ab 1280 px Breite (Werkzeuge links, Bühne rechts bleibt beim Scrollen im Bild), neuer Knopf „An Bildschirm“ setzt das Raster so, dass die Karte die Bühne bei ca. 48 px pro Kachel füllt.
- **2026-12-08** Map-Creator: Rechte Maustaste gedrückt halten löscht jetzt mehrere Objekte beim Darüberziehen, das Verschieben per rechter Maustaste wurde entfernt (Pan weiter per Mittelklick, Leertaste oder Werkzeug „Verschieben“). Doppel-Rechtsklick zum Verlassen des Werkzeugs gilt nur noch für dieselbe Zelle.
- **2026-12-08** Rechtsklick-Löschen im Map-Creator: Fehler behoben, bei dem ein zuvor gelöschtes Objekt beim nächsten Löschen wieder auftauchte. Ursache: Der einmalig registrierte `window`-mouseup-Listener rief eine veraltete `clearAtCell`-Version (alter `battlemap`-Stand) auf. Jetzt über `clearAtCellRef` immer die aktuelle Version.
- **2026-12-08** Lichtfarbe wirkt jetzt auf alle Lichtquellen (Fackel, Lagerfeuer, Kohlebecken, Magischer Kristall, Kronleuchter, Leuchtpilze): Icon, Leuchtschein und Lichtkegel nutzen die gewählte Farbe (`BattleObjectIcon` in `BattlemapTileDecor.tsx`). Die Lichtfarben-Auswahl erscheint in jeder Kategorie mit Lichtquellen (auch *Natur & Gelände* für Leuchtpilze); Vorschau-Icons im Dropdown zeigen die gewählte Farbe.
- **2026-12-08** Rechtsklick-Objektlöschung im Map-Creator korrigiert (Ereignisweiterleitung an Container behoben, sodass platzierte Möbel, Lichtquellen und Dungeon-Objekte nun präzise per Rechtsklick gelöscht werden).
- **2026-12-08** Über 35 neue & erweiterte Objekte mit logischen Kategorien (*Lichtquellen*, *Möbel*, *Dungeon & Gruft*, *Natur & Gelände*, *Fallen & Gefahren*, *Blut & Knochen*) und Dropdown-Popovern im Map-Creator ergänzt.
- **2026-12-07** Verschieben (Pan) per gedrückter rechter Maustaste im Map-Creator (außer im Wandmodus) und exklusives Kontextmenü auf der Battlemap.
- **2026-12-07** Auto-Fit & Zentrierung: Map-Editor und Spielmodus starten automatisch zentriert und skalieren Kacheln (36–72px, Zoom bis 84px) passend zur Auflösung.
- **2026-12-07** Durchgehende, kantenübergreifende Blutspuren und Token-Kollisionsprüfung (Wände, Fenster, geschlossene Türen).

## 8. Backlog / Ideen (noch NICHT umgesetzt)
- KI-Assistent später wieder einbauen, **ohne eigenen API-Schlüssel des Nutzers in der Weitergabe**.
- Verfeinern: Initiative-Tracker, Monster-Bestiarium, NSC-Generator, Gruppe/Spieler, Zauberbuch/Regeln.
- Sicherheitsabfrage beim Löschen der letzten eigenen Karte im Creator.
- Mac-/Linux-Build des Launchers.

## 9. Bekannte Einschränkungen
- Ohne Internet: Schriftart (Google Fonts) fällt auf Ersatzschrift zurück.
- Daten liegen nur im Browser-Speicher des jeweiligen Rechners → regelmäßig exportieren.
- Windows zeigt bei der unsignierten .exe eine SmartScreen-Warnung.

## 10. Regeln für KI-Assistenten
1. Vor Änderungen diese Datei lesen; danach Changelog + ggf. Entscheidungen/Backlog aktualisieren (Datum, kurze Begründung, Deutsch).
2. Karteneditor/Battlemap nicht verschlechtern; Standard-Karten bleiben aus dem Creator heraus.
3. Alte Datenformate (Export/Import, `localStorage`) abwärtskompatibel halten.
4. Vor Abgabe: `npx tsc --noEmit` und Build ausführen; Oberfläche im Browser prüfen.
5. .exe nur bauen, wenn der Nutzer es ausdrücklich verlangt.

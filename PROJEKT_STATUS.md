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
| 2026-12-08 | Neue Karten im Creator starten bei 120×120 und werden beim Speichern zugeschnitten | Man arbeitet frei ohne ständig das Raster zu erweitern; gespeichert wird nur der genutzte Bereich. Beim erneuten Öffnen ist die Karte klein, „Max“ erweitert sie wieder |
| 2026-12-08 | Rechte Maustaste im Creator = Löschpinsel statt Pan | Mehrere Objekte lassen sich in einem Zug entfernen; Pan bleibt über Mittelklick/Leertaste/Werkzeug erreichbar |
| 2026-12-08 | Lichtfarbe gilt für alle Lichtquellen, Standard bleibt Warm (Amber) | Einheitliches Verhalten; Kristall und Leuchtpilze haben keine eigene Standardfarbe mehr |
| 2026-12-08 | Kategorisierte Objekt-Dropdowns im Map-Creator | Über 35 Objekte übersichtlich in Kategorien (Licht, Möbel, Dungeon, Natur, Fallen, Blut) eingeteilt für einfache Einrichtung von Häusern & Dungeons |

## 7. Changelog (neueste zuerst)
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

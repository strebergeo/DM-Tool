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
- `src/components/BattlemapPlay.tsx` – Spielmodus (Tokens, Nebel, Messen, Raster-Knopf, 2. Monitor, Kanten/Türen, rechte Maustaste Pan).
- `src/components/BattlemapCreator.tsx` – Map-Creator (Böden, Wände, Türen, Fackeln, Ebenen, Entwürfe/Drafts, Cursor-Modus, rechte Maustaste Pan).
- `src/components/PlayerBattlemapView.tsx` – Spieleransicht (URL `?view=player-battlemap`).
- `src/components/BattlemapTileDecor.tsx` – Texturen der Kacheln (Stein/Holz/Gras/Wasser/Lava) und Objekte (durchgehende Blutspuren, Fackeln, Säulen, Treppen).
- `src/data/battlemapTiles.ts` – Kachelarten + `tileBorderColor()`; `src/data/mapPresets.ts` – Standard-Karten + Listen-Helfer.
- `src/utils/` – Würfel, Sichtlinie (`lineOfSight` - blockiert durch Wände, Fenster, geschlossene Türen), Ebenen (`battlemapFloors`), Token-Werte, Zauberplätze.
- `launcher/` – Go-Starter der .exe. `server.ts` – KI-Server (inaktiv).

## 5. Wichtige Konzepte (bitte beachten!)
- **Standard-Karten** (Stein, Holz, Wiese; `isStandard`/`standardKind`, Name beginnt mit „Standard:“) sind nur für **Schnellkämpfe** im Spielmodus.
  Sie erscheinen **nie** im Map-Creator und sind dort nicht bearbeitbar/kopierbar/löschbar (`isStandardBattleMap`, `isCreatorListed` in `mapPresets.ts`).
- **Neue Karten im Creator** (`newMap`-State in `App.tsx`) existieren nur im Speicher und stehen **nicht** in der Kartenliste, bis sie erfolgreich
  gespeichert sind. Speichern geht nur mit mindestens einer festen (nicht transparenten) Kachel (`hasSolidTiles`). Nur-transparente Karten werden
  in Creator **und** Spielmodus-Liste ausgeblendet (nicht gelöscht).
- Creator hat eigene Auswahl (`creatorMapId`), unabhängig von der aktiven Karte im Spielmodus (`activeBattlemapId`).
- **Nahtlose Kacheln & Auto-Fit:** Böden haben keine Randlinien; Raster ist optional (`dm_show_grid`, Knopf „Raster an/aus“ im Spielmodus, gilt auch am 2. Monitor).
  Karten im Editor und Spielmodus starten **zentriert** und passen sich automatisch an die Bildschirmauflösung an (Auto-Fit `cellPx` von 36px bis 72px bzw. Zoom 20px–84px), sodass ohne Scrollen so viele Kacheln wie möglich sichtbar sind.
- **Steuerung & Maus:** 
  - **Rechte Maustaste gedrückt halten + ziehen** verschiebt (pand) die Map im Creator und Spielmodus.
  - **Doppel-Rechtsklick** verlässt aktive Werkzeug-/Objekt- oder Wandmodi zurück zum reinen Mauszeiger (`cursor`).
  - **Einzelner Rechtsklick** löscht gezielt Objekte (Fackeln, Blut, Treppen usw.) oder radiert Wände/Kanten, ohne Kacheln transparent zu machen.
- **Sichtlinie & Kollision:** Spieler-Tokens können nicht durch Mauern, Fenster oder geschlossene Türen gezogen werden (nur durch geöffnete Türen).
- **Sync 2. Monitor:** `BroadcastChannel('meisterschirm_battlemap_sync')` + `localStorage`-Key `dm_battlemap` (spielersichere Karte, Monsterwerte entfernt).
- `localStorage`-Keys: `dm_campaigns_list_v1`, `dm_active_campaign_id`, `dm_active_section`, `dm_battlemap`, `dm_show_grid`.
- **Beenden-Knopf** in der Kopfzeile existiert nur in der .exe (Protokoll http + Host 127.0.0.1).

## 6. Entscheidungen (mit Begründung)
| Datum | Entscheidung | Grund |
|---|---|---|
| 2026-12-06 | .exe über Go-Launcher + eingebettete Einzeldatei statt Electron | winzig (~6 MB), keine Installation, Edge ist auf Windows immer vorhanden |
| 2026-12-06 | KI-Assistent vorerst aus dem Grundgerüst genommen | kein API-Schlüssel in Weitergabe-Version; evtl. später als Modul (siehe Backlog) |
| 2026-12-06 | Karteneditor, Battlemap, Map-Creator bleiben vollständig erhalten | Kernfunktionen des Nutzers |
| 2026-12-06 | Feste Ports für den lokalen Server | stabiler `localStorage`-Ursprung, Daten bleiben bei Updates erhalten |
| 2026-12-06 | Raster standardmäßig aus | Nutzerwunsch: Kacheln sollen fließend ineinander übergehen |
| 2026-12-07 | Auto-Fit Kachelgröße + zentrierter Start | Map-Editor und Spielmodus starten zentriert und passen sich ohne Scrollen an die Bildschirmauflösung an |
| 2026-12-07 | Rechte Maustaste zum Verschieben (Pan) | Vertraute Steuerung für DM-Karten; Einzel-Rechtsklick für Objektlöschung, Doppel-Rechtsklick für Werkzeug-Ausstieg |

## 7. Changelog (neueste zuerst)
- **2026-12-07** Verschieben (Pan) per gedrückter rechter Maustaste im Map-Editor und Spielmodus implementiert.
- **2026-12-07** Auto-Fit & Zentrierung: Map-Editor und Spielmodus starten automatisch zentriert und skalieren Kacheln (36–72px, Zoom bis 84px) passend zur Auflösung ohne störendes Scrollen.
- **2026-12-07** Nach Verlassen von Werkzeugen per Doppel-Rechtsklick oder Escape wird der reine Mauszeiger (`cursor`) statt Steinboden aktiviert.
- **2026-12-07** Durchgehende, kantenübergreifende Blutspuren (ohne Raster-Lücken) und verbesserte Blut-Texturen.
- **2026-12-07** Token-Kollisionsprüfung: Spieler-Tokens können nicht durch Wände, Fenster oder geschlossene Türen gezogen werden.
- **2026-12-07** Rechte-Maustaste-Löschung für alle Objekte (Fackel, Treppe, Blut etc.) und Wände, ohne dass Fliesen transparent werden; Doppel-Rechtsklick zum Verlassen von Werkzeugen.
- **2026-12-06** Nahtlose Kacheln: Randlinien bei Böden entfernt, Stein-/Holztextur neu (durchgehende Fugen), Raster-Knopf + Sync zum 2. Monitor.
- **2026-12-06** „Beenden“-Knopf (.exe) beendet den Hintergrundprozess sofort; Spieleransicht-Fenster schließt sich mit.

## 8. Backlog / Ideen (noch NICHT umgesetzt)
- KI-Assistent später wieder einbauen, **ohne eigenen API-Schlüssel des Nutzers in der Weitergabe**: (a) lokales Browser-Modell (WebLLM, ~1–2 GB, offline),
  (b) optional eigener Gemini-Schlüssel pro Nutzer in den Einstellungen. Als ein-/ausschaltbares Modul planen.
- Verfeinern (Reihenfolge offen, Nutzer entscheidet): Initiative-Tracker, Monster-Bestiarium, NSC-Generator, Gruppe/Spieler, Zauberbuch/Regeln.
- Sicherheitsabfrage beim Löschen der letzten eigenen Karte im Creator (aktuell ohne Rückfrage).
- Mac-/Linux-Build des Launchers (Code ist plattformneutral, nicht gebaut).
- Code-Signatur der .exe (Windows-SmartScreen-Warnung bei unsignierten Dateien).

## 9. Bekannte Einschränkungen
- Ohne Internet: Schriftart (Google Fonts) fällt auf Ersatzschrift zurück.
- Daten liegen nur im Browser-Speicher des jeweiligen Rechners → regelmäßig exportieren.
- Windows zeigt bei der unsignierten .exe eine SmartScreen-Warnung („Trotzdem ausführen“).

## 10. Regeln für KI-Assistenten
1. Vor Änderungen diese Datei lesen; danach Changelog + ggf. Entscheidungen/Backlog aktualisieren (Datum, kurze Begründung, Deutsch).
2. Karteneditor/Battlemap nicht verschlechtern; Standard-Karten bleiben aus dem Creator heraus.
3. Alte Datenformate (Export/Import, `localStorage`) abwärtskompatibel halten.
4. Vor Abgabe: `npx tsc --noEmit` und Build ausführen; Oberfläche im Browser prüfen.
5. .exe nur bauen, wenn der Nutzer es ausdrücklich verlangt.

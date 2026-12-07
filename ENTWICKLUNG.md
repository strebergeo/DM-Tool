# Dungeon Tool / Meisterschirm – Entwicklung

## Voraussetzung (nur zum Entwickeln)
Node.js 20+ (für die fertige .exe wird nichts davon gebraucht).

## Entwickeln
    npm install --legacy-peer-deps
    npm run dev          # läuft mit Server (inkl. KI-Funktionen, falls .env mit API-Schlüssel vorhanden)

## Einzeldatei (läuft per Doppelklick, ohne Server)
    npx vite build -c vite.single.config.ts      # -> dist-single/index.html
    (Bilder vorher verkleinern: siehe build-exe.sh, Schritt "PIL")

## Windows-.exe bauen (erst wenn das Projekt fertig ist)
Benötigt zusätzlich Go (https://go.dev) und Python mit Pillow.
    ./build-exe.sh       # -> Meisterschirm.exe

Die .exe enthält die App und startet einen lokalen Mini-Server (launcher/main.go),
öffnet ein App-Fenster (Edge/Chrome) und hat einen "Beenden"-Knopf.

## Ordner
- src/            React-App (Battlemap, Map-Creator, Initiative, NSC, Monster, Zauber, Regeln)
- server.ts       Server mit KI-Endpunkten (in der .exe nicht enthalten, vorerst deaktiviert)
- launcher/       Go-Starter für die .exe
- vite.single.config.ts, build-exe.sh   Build für Einzeldatei / .exe

#!/usr/bin/env bash
# Baut Meisterschirm.exe aus dem Quellcode (Windows-exe, ohne Node.js beim Endnutzer)
set -e
npm install --legacy-peer-deps --no-audit --no-fund
mkdir -p .single-assets
python3 - <<'PY'
from PIL import Image; import os,glob
for f in glob.glob('src/assets/images/*.jpg'):
    im=Image.open(f).convert('RGB'); im.thumbnail((640,640))
    im.save('.single-assets/'+os.path.basename(f),quality=78,optimize=True)
PY
npx vite build -c vite.single.config.ts
cp dist-single/index.html launcher/app.html
cd launcher
GOOS=windows GOARCH=amd64 go build -ldflags "-s -w -H=windowsgui" -o ../Meisterschirm.exe .
echo "Fertig: Meisterschirm.exe"

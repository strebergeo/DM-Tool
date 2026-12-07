#!/usr/bin/env bash
echo "Starte D&D Meisterschirm..."
if [ ! -d "node_modules" ]; then
    npm install --legacy-peer-deps
fi
npx tsx server.ts &
sleep 3
if command -v xdg-open &> /dev/null; then
    xdg-open http://localhost:3000
elif command -v open &> /dev/null; then
    open http://localhost:3000
fi
wait

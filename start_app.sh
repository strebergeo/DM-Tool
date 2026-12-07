#!/usr/bin/env bash
echo "Starte D&D Meisterschirm..."
if [ ! -d "dist" ]; then
    echo "Baue Anwendung..."
    npm run build
fi
node serve.js

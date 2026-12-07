@echo off
title D&D Meisterschirm - App
echo Starte D&D Meisterschirm...
if not exist dist (
    echo Baue Anwendung...
    call npm run build
)
node serve.js
pause

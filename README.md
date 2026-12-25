# Ranking Studio
An offline tier list and ranking app for Windows 10/11 x64 (Electron, React, TypeScript, Vite).

## Features
Multiple boards; editable, reorderable tiers; text and image items; mouse drag and drop; scores with automatic tier placement; notes; search; undo/redo (Ctrl+Z, Ctrl+Y; new board Ctrl+N; close panel Esc); JSON export and import.

## Run it
Install Node.js 24, then: `npm ci`, `npm run dev` (builds and opens the app; no hot reload).
Other commands: `npm run build`, `typecheck`, `lint`, `test`, `test:watch`, `clean`, and `dist:win` (on Windows; output in `release/`).

## Publish to GitHub
Create an empty repository on github.com, then in this folder:

    git init -b main
    git add .
    git commit -m "Ranking Studio"
    git remote add origin https://github.com/YOUR_NAME/ranking-studio.git
    git push -u origin main

**Download:** Actions tab → latest "Build Windows" run → Artifacts → `RankingStudio-Windows-x64` (a zip with both .exe files).
**Release:** `npm version patch`, then `git push --follow-tags`. For the first one: `git tag v1.0.0 && git push origin v1.0.0`.

The executables are unsigned, so SmartScreen may warn: "More info" → "Run anyway".

## Data and backups
Stored in `%APPDATA%\Ranking Studio\data.json` (images included). Each save is atomic and keeps the previous copy as `data.json.bak`. "Export all" makes a portable backup; "Import" adds its boards alongside yours.

## Troubleshooting
Unreadable data: close the app, copy that folder somewhere safe, and restore an export or `.bak` file.

## Layout
`src/main` (window, preload, storage), `src/renderer` (UI), `src/shared` (model and validation), `tests`, `.github/workflows`.

## Not yet included
Dashboard, templates, head-to-head, Top 10, star/letter/custom grades, category mode, comparison, statistics, PNG/text export, history view, settings and light theme, touch dragging, extra item/board fields, custom icon, data migrations.

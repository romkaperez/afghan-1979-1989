# AFGHAN 1979-1989 — desktop builder

Builds the Windows versions of the game from the files in this repository.

## What you need

- Windows 10 or 11
- [Node.js](https://nodejs.org) 20 or newer

## Build

```
cd desktop
npm install
npm run all     # AFGHAN-1979-1989-lite.exe (≈4 MB) and AFGHAN-1979-1989.exe (≈106 MB)
npm run setup   # AFGHAN-1979-1989-Setup.exe, the installer for the lite version
```

The files land in `desktop/dist`. Run `npm run all` once before `npm run setup`: the installer uses
the copy of NSIS that electron-builder downloads.

| Command | What it does |
| --- | --- |
| `npm start` | runs the game in a desktop window, without building anything |
| `npm run dist` | the big exe only: the game with its own Chromium (Electron), runs on older Windows too |
| `npm run light` | the small exe only: the game in Windows' built-in browser engine (WebView2, Neutralino) |
| `npm run setup` | the small exe and its installer (per-user, no administrator rights, shortcuts, uninstaller) |
| `npm run all` | the small and the big exe |

Every command first runs `prepare.js`. It copies the game into `desktop/app` and swaps the libraries loaded from the
internet (three.js, PeerJS) for local copies, so single player works offline. The libraries are downloaded once into
`desktop/vendor`. Multiplayer still needs the internet.

The version number shown in Windows is in three places: `package.json`, `light/neutralino.config.json` and
`installer/installer.nsi`.

## Сборка (по-русски)

Нужны Windows 10/11 и Node.js 20+. В папке `desktop`: `npm install`, потом `npm run all` (два exe), потом
`npm run setup` (установщик). Готовые файлы появятся в `desktop/dist`.

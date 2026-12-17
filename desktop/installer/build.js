// Builds the installer around the small exe with NSIS (the copy electron-builder keeps in its cache)
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const cache = path.join(process.env.LOCALAPPDATA || '', 'electron-builder', 'Cache');
const find = dir => { for (const e of fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }) : []) { const p = path.join(dir, e.name); if (e.isFile() && e.name === 'makensis.exe' && !/[\\/]Bin$/.test(dir)) return p; if (e.isDirectory()) { const r = find(p); if (r) return r; } } return null; };
const makensis = find(cache);
if (!makensis) throw new Error('NSIS not found: run "npm run dist" once so electron-builder downloads it');
execFileSync(makensis, ['-V2', path.join(__dirname, 'installer.nsi')], { cwd: __dirname, stdio: 'inherit' });
const out = path.join(__dirname, '..', 'dist', 'AFGHAN-1979-1989-Setup.exe');
console.log('built', out, (fs.statSync(out).size / 1048576).toFixed(1) + ' MB');

// The small build: the game in Windows' own browser engine (WebView2, built into Windows 10 and 11) instead of a bundled Chromium.
// One exe of a few megabytes with the game inside it. Run `npm run light` from the folder above.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');

const HERE = __dirname, ROOT = path.resolve(HERE, '..'), RES = path.join(HERE, 'resources');
const run = (cmd, args) => execFileSync(cmd, args, { cwd: HERE, stdio: 'inherit', shell: process.platform === 'win32' });

// the game files, already given local libraries by prepare.js
const neuClient = path.join(RES, 'neutralino.js'), keepClient = fs.existsSync(neuClient) ? fs.readFileSync(neuClient) : null;
fs.rmSync(RES, { recursive: true, force: true });
fs.cpSync(path.join(ROOT, 'app'), RES, { recursive: true });
if (keepClient) fs.writeFileSync(neuClient, keepClient);
fs.copyFileSync(path.join(ROOT, 'icon', 'icon.png'), path.join(RES, 'icon.png'));
fs.copyFileSync(path.join(ROOT, 'icon', 'icon.ico'), path.join(RES, 'favicon.ico'));
fs.copyFileSync(path.join(HERE, 'desktop.js'), path.join(RES, 'desktop.js'));

// the Neutralino runtime and its client script, downloaded once
const neu = path.join(ROOT, 'node_modules', '.bin', 'neu');
if (!fs.existsSync(path.join(HERE, 'bin')) || !fs.existsSync(neuClient)) run(neu, ['update']);   // the versions pinned in neutralino.config.json

// the page loads the desktop bridge before the game
let html = fs.readFileSync(path.join(RES, 'index.html'), 'utf8');
html = html.replace('<head>', '<head>\n<script src="__neutralino_globals.js"></script><script src="neutralino.js"></script><script src="desktop.js"></script>');
fs.writeFileSync(path.join(RES, 'index.html'), html);

// a new address for every version, so WebView2 never shows a page it kept from an older install
const cfgFile = path.join(HERE, 'neutralino.config.json');
const cfg = JSON.parse(fs.readFileSync(cfgFile, 'utf8'));
cfg.url = '/index.html?v=' + cfg.version;
fs.writeFileSync(cfgFile, JSON.stringify(cfg, null, 2) + '\n');

// one exe with the game embedded
run(neu, ['build', '--embed-resources']);
const name = cfg.cli.binaryName, built = path.join(HERE, 'dist', name, `${name}-win_x64.exe`);
const out = path.join(ROOT, 'dist', 'AFGHAN-1979-1989-lite.exe');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.copyFileSync(built, out);

// the file's own icon and its name in Explorer
const rcedit = path.join(ROOT, 'node_modules', 'rcedit', 'bin', 'rcedit-x64.exe');
execFileSync(rcedit, [out, '--set-icon', path.join(ROOT, 'icon', 'icon.ico'),
  '--set-version-string', 'FileDescription', 'AFGHAN 1979-1989', '--set-version-string', 'ProductName', 'AFGHAN 1979-1989',
  '--set-file-version', cfg.version, '--set-product-version', cfg.version], { stdio: 'inherit' });
console.log('built', out, (fs.statSync(out).size / 1048576).toFixed(1) + ' MB');

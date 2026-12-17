// Copies the game into ./app and points it at local copies of the libraries,
// so the desktop build starts without the internet (multiplayer still needs it to find the other players).
// Run again after every change to the game: `npm run dist` does it first.
const fs = require('fs');
const path = require('path');

// the game: the repository root when this folder sits inside it, otherwise a checkout named "afgan" next to it
const SRC = fs.existsSync(path.resolve(__dirname, '..', 'index.html')) ? path.resolve(__dirname, '..') : path.resolve(__dirname, '..', 'afgan');
const OUT = path.join(__dirname, 'app');
const LIBS = {
  'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js': 'three.min.js',
  'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/objects/Sky.js': 'Sky.js',
  'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/utils/BufferGeometryUtils.js': 'BufferGeometryUtils.js',
  'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js': 'peerjs.min.js',
};

async function main() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(path.join(OUT, 'lib'), { recursive: true });
  fs.copyFileSync(path.join(SRC, 'index.html'), path.join(OUT, 'index.html'));
  fs.cpSync(path.join(SRC, 'js'), path.join(OUT, 'js'), { recursive: true });

  // the libraries: downloaded once and kept in ./vendor, so later builds work offline too
  const vendor = path.join(__dirname, 'vendor');
  fs.mkdirSync(vendor, { recursive: true });
  let html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
  for (const [url, name] of Object.entries(LIBS)) {
    const keep = path.join(vendor, name);
    if (!fs.existsSync(keep)) {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`download failed: ${url} (${r.status})`);
      fs.writeFileSync(keep, Buffer.from(await r.arrayBuffer()));
      console.log('downloaded', name);
    }
    fs.copyFileSync(keep, path.join(OUT, 'lib', name));
    html = html.split(url).join('lib/' + name);
  }
  fs.writeFileSync(path.join(OUT, 'index.html'), html);
  // the multiplayer script loads PeerJS itself when a game is hosted or joined
  const mpFile = path.join(OUT, 'js', 'mp.js');
  let mp = fs.readFileSync(mpFile, 'utf8');
  for (const [url, name] of Object.entries(LIBS)) mp = mp.split(url).join('lib/' + name);
  fs.writeFileSync(mpFile, mp);
  const left = html.match(/https?:\/\/[^"' )]+\.js/g);
  if (left) console.warn('still loaded from the internet:', left.join(', '));
  console.log('game copied to', OUT);
}
main().catch(e => { console.error(e); process.exit(1); });

// Packs the PNG sizes into one .ico (PNG frames, readable by Windows Vista and later)
const fs = require('fs'), path = require('path');
const dir = __dirname, sizes = [16, 24, 32, 48, 64, 128, 256];
const frames = sizes.map(s => fs.readFileSync(path.join(dir, `icon-${s}.png`)));
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let off = head.length;
sizes.forEach((s, i) => {
  const e = 6 + 16 * i;
  head.writeUInt8(s >= 256 ? 0 : s, e); head.writeUInt8(s >= 256 ? 0 : s, e + 1);
  head.writeUInt8(0, e + 2); head.writeUInt8(0, e + 3);
  head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6);
  head.writeUInt32LE(frames[i].length, e + 8); head.writeUInt32LE(off, e + 12);
  off += frames[i].length;
});
fs.writeFileSync(path.join(dir, 'icon.ico'), Buffer.concat([head, ...frames]));
console.log('icon.ico written');

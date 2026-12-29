'use strict';
// ======================= CAMOUFLAGE SUITS =======================
// Real oversuits instead of a painted uniform. Grass: a net sewn over with tufts of green and dry grass, bast and leaves, a deep hood.
// The sniper's ragged suit (look.ghillie): strips of cloth and bast in the colours of what he wears. Winter and KZS: a loose smock
// with a skirt below the belt, wide trousers over the boots and a hood. The tufts are cards with a cut-out picture, one mesh per joint.
Object.assign(CAMO.snow, { base: '#b3b8bc', spots: ['#a4aab0'] });
const GHS = { m: null, cloth: { grassg: 'grass', snow: 'snow', kzs: 'kzs' } };
const ghsKind = l => l.ghillie ? l.ghillie === 'grass' ? 'grass' : 'rag' : GHS.cloth[l.camo] || null;

// ---- the leaves of the KZS: twigs with leaves in three tones, soft at the edges, no squares ----
const _ghsCanvas = camoCanvas;
camoCanvas = function (id) {
  const C = CAMO[id]; if (!C || !C.leaf) return _ghsCanvas(id);
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); let s = id.length * 977 + 41; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  x.fillStyle = C.base; x.fillRect(0, 0, N, N); x.lineCap = 'round';
  const all = (px, py, R, f) => { for (const a of [-N, 0, N]) for (const b of [-N, 0, N]) if (px + a > -R && px + a < N + R && py + b > -R && py + b < N + R) { x.save(); x.translate(px + a, py + b); f(); x.restore(); } };
  const leaf = (l, w) => { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(l * 0.25, -w, l * 0.7, -w * 0.9, l, 0); x.bezierCurveTo(l * 0.7, w * 0.9, l * 0.25, w, 0, 0); x.fill(); };
  for (let i = 0; i < 34; i++) { const px = r() * N, py = r() * N, R = 30 + r() * 46, a = r() * 3; x.fillStyle = C.spots[i % C.spots.length]; x.globalAlpha = 0.5; all(px, py, 110, () => { x.rotate(a); x.beginPath(); x.ellipse(0, 0, R, R * 0.55, 0, 0, 7); x.fill(); }); }
  { const q = document.createElement('canvas'); q.width = q.height = N; q.getContext('2d').drawImage(c, 0, 0); x.globalAlpha = 1; x.filter = 'blur(7px)'; x.drawImage(q, 0, 0); x.filter = 'none'; }   // once for the whole picture: a blur for every leaf takes seconds
  for (let i = 0; i < 62; i++) {
    const px = r() * N, py = r() * N, a = r() * 6.283, L = 46 + r() * 40, n = 5 + Math.floor(r() * 3), k = C.spots[i % C.spots.length], q = Array.from({ length: n * 2 + 1 }, () => [0.45 + r() * 0.5, 17 + r() * 15, 5 + r() * 4]);
    all(px, py, 130, () => { x.rotate(a); x.globalAlpha = 0.85; x.fillStyle = x.strokeStyle = k; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L / 2, 7, L, 0); x.stroke(); q.forEach(([t, l, w], j) => { x.save(); if (j < n * 2) { x.translate(((j >> 1) + 0.6) / n * L, 3); x.rotate((j % 2 ? 1 : -1) * t * 1.5); } else x.translate(L, 0); leaf(l, w); x.restore(); }); });
  }
  x.globalAlpha = 1; return c;
};

// ---- the picture of the tufts, hanging from the top edge: green blades, dry grass, bast, strips of cloth with a leaf or two ----
function ghsMat() {
  if (GHS.m) return GHS.m; const N = 256, c = document.createElement('canvas'); c.width = N * 4; c.height = N; const x = c.getContext('2d'); let s = 4711; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, g = v => `rgb(${v | 0},${v | 0},${v | 0})`;
  const blade = (X, a, l, w, v, bend) => { const ex = X + Math.sin(a) * l + bend, ey = Math.cos(a) * l, mx = X + Math.sin(a) * l * 0.5 - bend * 0.3, my = ey * 0.55; const G = x.createLinearGradient(0, 0, 0, ey); G.addColorStop(0, g(v * 0.62)); G.addColorStop(1, g(v)); x.fillStyle = G; x.beginPath(); x.moveTo(X - w, 0); x.quadraticCurveTo(mx - w, my, ex, ey); x.quadraticCurveTo(mx + w, my, X + w, 0); x.fill(); };
  for (let t = 0; t < 4; t++) {
    x.save(); x.beginPath(); x.rect(t * N + 2, 0, N - 4, N); x.clip(); x.translate(t * N, 0);
    if (t < 2) for (let i = 0; i < (t ? 34 : 26); i++) blade(40 + r() * 176, (r() - 0.5) * 0.62, 130 + r() * 118, t ? 2.2 + r() * 2 : 3.6 + r() * 4.4, 130 + r() * 120, (r() - 0.5) * 46);
    else if (t === 2) for (let i = 0; i < 46; i++) { x.strokeStyle = g(120 + r() * 125); x.lineWidth = 2 + r() * 2.6; let px = 34 + r() * 188, py = 0; const e = 120 + r() * 130; x.beginPath(); x.moveTo(px, 0); while (py < e) { py += 22; px += (r() - 0.5) * 17; x.lineTo(px, py); } x.stroke(); }
    else for (let i = 0; i < 9; i++) { const X = 34 + r() * 188, w = 9 + r() * 9, l = 120 + r() * 120, v = 140 + r() * 100; x.fillStyle = g(v); x.beginPath(); x.moveTo(X - w, 0); for (let k = 1; k <= 6; k++) x.lineTo(X - w * (0.8 + r() * 0.5) + k * 2 * (i % 3 - 1), l * k / 6); for (let k = 6; k >= 0; k--) x.lineTo(X + w * (0.8 + r() * 0.5) + k * 2 * (i % 3 - 1), l * k / 6 - 8 * r()); x.fill(); x.strokeStyle = g(v * 0.7); x.lineWidth = 1.5; for (const o of [-0.4, 0.3]) { x.beginPath(); x.moveTo(X + w * o, 4); x.lineTo(X + w * o + 12 * (i % 3 - 1), l * 0.9); x.stroke(); } }
    x.restore();
  }
  // under the cut-out the colour runs on, so no dark rim shows at a distance
  const im = x.getImageData(0, 0, N * 4, N), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 128) { if (d[i + 3] < 8) d[i] = d[i + 1] = d[i + 2] = 150; } 
  const t = new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)), N * 4, N, THREE.RGBAFormat); t.encoding = THREE.sRGBEncoding; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
  return GHS.m = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 1, alphaTest: 0.36, side: THREE.DoubleSide });
}
// one joint covered with tufts, like shingles. K: rings [y, rx, rz, cx, cz] from the top down; o: rows apart, width and length of a
// tuft, how far it stands off, skip(a, y) where there is none (a = 0 in front)
function ghsTufts(par, K, o) {
  const P = [], N = [], U = [], C = [], I = [], at = y => { let i = 0; while (i < K.length - 2 && y < K[i + 1][0]) i++; const a = K[i], b = K[i + 1], t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return [1, 2, 3, 4].map(k => lerp(a[k] || 0, b[k] || 0, t)); };
  const y0 = K[0][0], y1 = K[K.length - 1][0]; let odd = 0;
  for (let y = y0; y > y1; y -= o.row) {
    const [rx, rz] = at(y), n = Math.max(3, Math.round(6.283 * (rx + rz) / 2 / (o.w * 0.5))); odd ^= 1;
    for (let i = 0; i < n; i++) {
      const a = (i + odd * 0.5 + sdA(-0.35, 0.35)) / n * 6.283, yy = y + sdA(-0.4, 0.4) * o.row, k = o.skip ? o.skip(a > Math.PI ? 6.283 - a : a, yy) : 1; if (k <= 0) continue;
      const [ax, az, cx, cz] = at(yy), sn = Math.sin(a), cs = -Math.cos(a), px = cx + sn * ax, pz = cz + cs * az, l = o.len * sdA(0.65, 1.3) * k, w = o.w * sdA(0.8, 1.3) / 2, tw = sdA(-0.45, 0.45), tx = cs * Math.cos(tw) + sn * Math.sin(tw), tz = -sn * Math.cos(tw) + cs * Math.sin(tw), lean = sdA(-0.35, 0.35) * l, out = o.out * sdA(0.6, 1.6) * k, T = sdP(o.tiles), q = sdP(o.cols), v = sdA(0.72, 1.18), b = P.length / 3, f = Math.random() < 0.5;
      for (let j = 0; j <= 2; j++) {   // out from the body first, then down
        const t = j / 2, e = out * Math.sin(Math.min(1, t * 1.3) * 1.57) + 0.004, d = -l * (o.up && Math.random() < 0.5 ? -0.4 * t : t ** 1.25), s = v * (0.52 + 0.55 * t);
        for (const u of [-1, 1]) { P.push(px + sn * e + tx * u * w + tx * lean * t, yy + d, pz + cs * e + tz * u * w + tz * lean * t); N.push(sn * 0.8, 0.55, cs * 0.8); U.push((T + (f ? -u : u) * 0.47 + 0.5) / 4, t * 0.985 + 0.008); C.push(q[0] * s, q[1] * s, q[2] * s); }
      }
      for (const j of [0, 2]) I.push(b + j, b + j + 2, b + j + 1, b + j + 1, b + j + 2, b + j + 3);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  const m = part(par, g, ghsMat()); m.castShadow = false; m.userData.keep = m.userData.gh = true; return m;
}
// ---- the hood: closed over the crown, open for the face, two layers joined at the edge ----
const GHS_HOOD = [[0.152, 0.004, 0.004, 0, 0.012], [0.148, 0.045, 0.05, 0, 0.012], [0.128, 0.086, 0.096, 0, 0.012], [0.09, 0.11, 0.124, 0, 0.01], [0.04, 0.118, 0.134, 0, 0.01], [-0.02, 0.116, 0.132, 0, 0.014], [-0.075, 0.112, 0.124, 0, 0.018], [-0.12, 0.125, 0.12, 0, 0.012], [-0.155, 0.165, 0.125, 0, 0.008]];
function ghsHood(h, cl) {
  const n = 30, rows = [], ph = sdA(0, 6), P = [], U = [], C = [], I = []; for (let i = 0; i < GHS_HOOD.length - 1; i++) for (let j = 0; j < 4; j++) rows.push(GHS_HOOD[i].map((v, k) => lerp(v, GHS_HOOD[i + 1][k], j / 4))); rows.push(GHS_HOOD[GHS_HOOD.length - 1]);
  for (const L of [0, 1]) for (const [y, rx, rz, , cz] of rows) { const g = 0.98 * smooth(0.082, 0.045, y) * (1 - 0.6 * smooth(-0.07, -0.13, y)); for (let i = 0; i <= n; i++) { const a = g + (6.28318 - 2 * g) * i / n, edge = Math.min(i, n - i), d = 0.0045 * Math.sin(a * 5 + y * 38 + ph) + 0.004 * Math.sin(y * 85 + 2 * Math.sin(a * 2 + ph)) + (edge < 2 && g > 0.1 ? 0.007 : 0) - L * 0.009; P.push(Math.sin(a) * Math.max(0.002, rx + d), y - (L ? 0.004 : 0), cz - Math.cos(a) * Math.max(0.002, rz + d + (g > 0.1 && edge < 3 ? 0.012 : 0))); U.push(a * 0.2, y / 0.62); const q = (L ? 0.45 : 0.95 + 0.07 * Math.sin(y * 85 + 2 * Math.sin(a * 2 + ph))); C.push(q, q, q); } }
  const R = rows.length, w = n + 1; for (const L of [0, 1]) for (let r = 0; r < R - 1; r++) for (let i = 0; i < n; i++) { const a = (L * R + r) * w + i, b = a + 1, d = a + w, e = d + 1; L ? I.push(a, d, b, b, d, e) : I.push(a, b, d, b, e, d); }
  for (let r = 0; r < R - 1; r++) for (const i of [0, n]) { const a = r * w + i, b = a + w, c = a + R * w, d = b + R * w; i ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); }
  return part(h, sdGeo(P, U, C, I), cl);
}
const GHS_LEG = [[[0.05, 0.1, 0.108], [-0.14, 0.106, 0.112], [-0.3, 0.09, 0.096], [-0.47, 0.08, 0.086]], [[0.03, 0.08, 0.086], [-0.13, 0.084, 0.092], [-0.36, 0.08, 0.09]]], GHS_ARM = [[[0.05, 0.05, 0.056], [0, 0.07, 0.072], [-0.12, 0.062, 0.066], [-0.31, 0.054, 0.056]], [[0.03, 0.058, 0.058], [-0.1, 0.055, 0.056], [-0.2, 0.05, 0.05]]];
const ghsCols = (l, kind) => kind === 'grass' ? ['#66713a', '#7d8443', '#98915a', '#a89c63', '#4f5a2c', '#74663f'].map(sdLin).map(c => c.map(v => v * 2)) : [CAMO[l.camo] ? CAMO[l.camo].base : '#6f6a50', ...(CAMO[l.camo] ? CAMO[l.camo].spots : []), ...(l.camo === 'snow' ? ['#9fa4a6'] : ['#7c7350', '#5c5638'])].map(sdLin).map(c => c.map(v => v * 1.5));

// the man in his suit, after his uniform
const _ghsMan = manMore;
manMore = function (o) {
  const kind = ghsKind(o.look); if (!kind) return _ghsMan(o);
  const shag = kind === 'grass' || kind === 'rag', hood = shag || !['helmet', 'vdv', 'tank', 'pilot', 'beret'].includes(o.look.hat), hat = o.look.hat;
  if (hood) { for (const m of [...o.head.children]) if (m.isMesh) o.head.remove(m); o.look = { ...o.look, hat: 'hood' }; }
  _ghsMan(o); o.look = { ...o.look, hat };
  const { side, torso, head, legs, arms, look } = o, cl = look.camo ? sdCloth(look.camo) : o.cloth, muj = side === 'muj', ph = sdA(0, 6);
  if (hood) ghsHood(head, cl);
  if (shag) {
    const cols = ghsCols(look, kind), G = kind === 'grass', o1 = G ? { row: 0.047, w: 0.12, len: 0.19, out: 0.045, tiles: [0, 0, 1, 1, 2, 3], cols } : { row: 0.052, w: 0.115, len: 0.17, out: 0.032, tiles: [3, 3, 3, 2, 1], cols };
    ghsTufts(torso, [[0.63, 0.11, 0.1], [0.58, 0.16, 0.115], [0.5, 0.205, 0.145], [0.3, 0.2, 0.15], [0.05, 0.19, 0.142], [-0.12, 0.205, 0.15], ...(muj ? [[-0.36, 0.235, 0.18]] : [])], { ...o1, skip: (a, y) => a < 0.75 && y > 0.05 ? 0.45 : 1 });
    ghsTufts(head, GHS_HOOD.slice(1), { ...o1, row: 0.032, w: 0.085, len: 0.1, out: 0.026, up: G, skip: (a, y) => a < 1.12 && y < 0.075 ? 0 : a < 1.2 && y < 0.14 ? 0.42 : 1 });
    for (const l of legs) { ghsTufts(l.th, GHS_LEG[0], { ...o1, row: 0.07, len: o1.len * 0.95 }); ghsTufts(l.kn, GHS_LEG[1], { ...o1, row: 0.07, len: o1.len * 0.75, out: o1.out * 0.8 }); }
    for (const a of arms) { ghsTufts(a.sh, GHS_ARM[0], { ...o1, row: 0.06, w: 0.09, len: o1.len * 0.8, out: o1.out * 0.75 }); ghsTufts(a.el, GHS_ARM[1], { ...o1, row: 0.06, w: 0.075, len: o1.len * 0.55, out: o1.out * 0.6 }); }
    return;
  }
  // the loose suit: a skirt gathered under the belt, wide trousers over the boots with a drawn hem, wide sleeves; the hood thrown back under a helmet
  const fold = (a, y) => 0.007 * Math.sin(a * 7 + ph + 2 * Math.sin(a * 2)) + 0.003 * Math.sin(a * 15 + y * 25), sh = (a, y) => 0.92 + 0.1 * Math.sin(a * 7 + ph + 2 * Math.sin(a * 2));
  if (!muj) sdSkirt(torso, sdLoft([[0.02, 0.168, 0.121], [-0.03, 0.188, 0.137], [-0.13, 0.207, 0.153], [-0.25, 0.22, 0.166], [-0.256, 0.21, 0.156]], { seg: 32, step: 0.03, f: (a, y) => fold(a, y) * smooth(0.02, -0.15, y), c: sh }), cl);
  for (const l of legs) {
    part(l.th, sdLoft([[0.04, 0.1, 0.108], [-0.14, 0.11, 0.116], [-0.3, 0.099, 0.104], [-0.44, 0.092, 0.099], [-0.5, 0.084, 0.09]], { seg: 20, step: 0.028, f: (a, y) => 0.6 * fold(a, y) + 0.005 * Math.sin(y * 70 + 2 * Math.sin(a + ph)), c: (a, y) => 0.95 + 0.07 * Math.sin(y * 70 + 2 * Math.sin(a + ph)) }), cl);
    part(l.kn, sdLoft([[0.04, 0.084, 0.09], [-0.1, 0.092, 0.1, 0, 0.004], [-0.27, 0.094, 0.104, 0, 0.008], [-0.355, 0.083, 0.094, 0, 0.008], [-0.372, 0.068, 0.078, 0, 0.008], [-0.385, 0.072, 0.082, 0, 0.008]], { seg: 20, step: 0.022, f: (a, y) => 0.5 * fold(a, y) + 0.006 * Math.sin(y * 85 + 1.8 * Math.sin(a + ph)) * smooth(0.03, -0.1, y), c: (a, y) => 0.95 + 0.08 * Math.sin(y * 85 + 1.8 * Math.sin(a + ph)) - 0.12 * smooth(-0.3, -0.38, y) }), cl);
  }
  for (const a of arms) part(a.el, sdLoft([[0.03, 0.06, 0.061], [-0.06, 0.065, 0.066], [-0.17, 0.06, 0.062], [-0.205, 0.048, 0.05], [-0.222, 0.052, 0.054]], { seg: 16, step: 0.022, f: (q, y) => 0.005 * Math.sin(y * 105 + 1.8 * Math.sin(q + ph)), c: (q, y) => 0.95 + 0.08 * Math.sin(y * 105 + 1.8 * Math.sin(q + ph)) }), cl);
  if (!hood) part(torso, sdLoft([[0.64, 0.07, 0.03, 0, 0.085], [0.625, 0.115, 0.05, 0, 0.095], [0.57, 0.125, 0.058, 0, 0.11], [0.51, 0.08, 0.04, 0, 0.125], [0.49, 0.02, 0.02, 0, 0.13]], { seg: 20, step: 0.02, f: (a, y) => 0.006 * Math.sin(a * 5 + y * 40 + ph), c: (a, y) => 0.9 + 0.1 * Math.sin(y * 70 + a * 3) }), cl);
};
// the same shape for the far model, before it is taken from the plain figure (models.js)
function manSuit(o) {
  const kind = ghsKind(o.look); if (!kind) return; const shag = kind === 'grass' || kind === 'rag', col = shag ? new THREE.Color(kind === 'grass' ? '#69703c' : CAMO[o.look.camo] ? CAMO[o.look.camo].base : '#6f6a50').getHex() : 0, m = shag ? smat(col, 1) : o.cloth, j = shag ? 0.026 : 0.006, f = (a, y) => j * Math.sin(a * 5 + y * 60) * Math.sin(y * 47 + a * 2);
  const L = (g, K, n = 10) => part(g, sdLoft(K, { seg: n, step: 0.07, f }), m), hood = shag || !['helmet', 'vdv', 'tank', 'pilot', 'beret'].includes(o.look.hat);
  if (hood) part(o.head, sdLoft(GHS_HOOD.map(r => r.map((v, i) => i === 4 ? v + 0.02 : i ? v * 1.04 : v)), { seg: 12, step: 0.05, gap: 1.7, f }), m);
  if (shag) L(o.torso, [[0.63, 0.1, 0.1], [0.56, 0.19, 0.14], [0.3, 0.225, 0.175], [-0.18, 0.24, 0.185]], 14); else L(o.torso, [[0.03, 0.17, 0.125], [-0.25, 0.225, 0.168]], 12);
  for (const l of o.legs) { L(l.th, GHS_LEG[0]); L(l.kn, GHS_LEG[1]); } if (shag) for (const a of o.arms) { L(a.sh, GHS_ARM[0], 8); L(a.el, GHS_ARM[1], 8); }
}

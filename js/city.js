'use strict';
// ======================= THE CITY =======================
// Kabul: a grid of paved streets with panel blocks of five storeys, towers of nine to sixteen, brick houses with shops, a hotel, a palace on the
// square, a mosque, a bazaar and an unfinished building. Every block of flats has one open entrance: a hall and two rooms on each floor, a stair
// up to the roof, windows to shoot from. Its walls are not in BLD but in a list of their own (CT.O[].subs), looked at only by a ray or a step that
// comes to that entrance, so a hundred soldiers in the streets cost no more than in a kishlak. For the computer's soldiers the houses are closed.
const CT = { on: false, x: 0, z: 0, y: 0, B: [], O: [], F: [], lit: [], hx: 335, hz: 390, xs: [-330, -220, -110, 0, 110, 220, 330], zs: [-385, -275, -165, -55, 55, 165, 275, 385], G: null, s: 1, n: 0, H: [], N: [], far: null, fm: null, mk: null, t: 0 };
const ctR = () => (CT.s = (CT.s * 16807) % 2147483647) / 2147483647, ctA = (a, b) => a + (b - a) * ctR(), ctP = a => a[Math.floor(ctR() * a.length)];
// what stands in each block, from north to south, west to east
const CT_PLAN = ['moommm', 'mtmotm', 'tmohmt', 'mosSbm', 'tmaomt', 'mtpctm', 'mmommm'];
const ctGone = O => O.site ? O.ref.y1 < CT.y + 2 : !O.b.room;   // brought down by a nuclear blast (ruin.js)
const CT_BAY = 3.2, CT_FL = 3, CT_TH = 0.3;

// ---- the walls: four bays by four floors on one picture, windows where the open entrances have real ones ----
function ctFacade(base, seam, o = {}) {
  let lit = null; const P = 256, draw = (c, W, H, em) => {
    if (em) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); } else {
      c.fillStyle = base; c.fillRect(0, 0, W, H); for (let i = 0; i < 5200; i++) { const k = Math.random(); c.fillStyle = k < 0.5 ? `rgba(0,0,0,${Math.random() * 0.06})` : `rgba(255,250,235,${Math.random() * 0.07})`; c.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 5, 1 + Math.random() * 5); }
      if (o.brick) for (let y = 0; y < H; y += 8) for (let x = (y / 8 % 2) * 10; x < W; x += 20) { const k = 0.82 + Math.random() * 0.34; c.fillStyle = `rgba(${150 * k | 0},${104 * k | 0},${74 * k | 0},.85)`; c.fillRect(x, y, 18.5, 6.6); }
      else for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,245,225'},${Math.random() * 0.07})`; c.fillRect(i * P, j * P, P, P); }
      if (!o.brick) { c.strokeStyle = seam; c.lineWidth = 4; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * P, 0); c.lineTo(i * P, H); c.moveTo(0, i * P); c.lineTo(W, i * P); c.stroke(); } }
    }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const x = i * P + P * (0.5 - 0.75 / CT_BAY), w = P * 1.5 / CT_BAY, y = j * P + P * (1 - 2.3 / CT_FL), h = P * 1.45 / CT_FL, r = lit[i * 4 + j];
      if (em) { if (r < 0.34) { const q = r < 0.17 ? '#ffcf86' : '#ffe6bd'; c.fillStyle = q; c.fillRect(x + 6, y + 6, w - 12, h - 12); c.fillStyle = 'rgba(60,30,10,.5)'; c.fillRect(x + w / 2 - 3, y, 6, h); c.fillRect(x + 6, y + 6, w * (0.12 + r * 0.6), h - 12); } continue; }
      { const g = c.createLinearGradient(0, y + h, 0, y + h + P * 0.32); g.addColorStop(0, 'rgba(40,34,26,.34)'); g.addColorStop(1, 'rgba(40,34,26,0)'); c.fillStyle = g; c.fillRect(x - 4, y + h, w + 8, P * 0.32); }   // rain streaks under the sill
      c.fillStyle = o.brick ? '#cfc3a8' : 'rgba(228,222,208,.9)'; c.fillRect(x - 7, y - 7, w + 14, h + 14); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x, y, w, h);
      const g = c.createLinearGradient(x, y, x + w * 0.6, y + h); g.addColorStop(0, '#5d6c78'); g.addColorStop(0.45, '#2b343c'); g.addColorStop(1, '#171c21'); c.fillStyle = g; c.fillRect(x + 4, y + 6, w - 8, h - 9);
      if (r > 0.45) { c.fillStyle = ['rgba(196,178,150,.75)', 'rgba(150,70,54,.7)', 'rgba(110,130,120,.7)', 'rgba(205,200,188,.8)'][r * 97 % 4 | 0]; const q = w * (0.14 + (r * 7 % 1) * 0.22); c.fillRect(x + 4, y + 6, q, h - 9); c.fillRect(x + w - 4 - q, y + 6, q, h - 9); }
      if (r > 0.4 && r < 0.46) { c.fillStyle = '#7b6446'; c.fillRect(x + 3, y + 4, w - 6, h - 6); c.strokeStyle = '#3f3120'; c.lineWidth = 3; for (let q = 1; q < 4; q++) { c.beginPath(); c.moveTo(x, y + h * q / 4); c.lineTo(x + w, y + h * q / 4); c.stroke(); } }   // boarded up
      c.strokeStyle = o.frame || '#d8d4c8'; c.lineWidth = 6; c.strokeRect(x + 4, y + 5, w - 8, h - 9); c.lineWidth = 5; c.beginPath(); c.moveTo(x + w * 0.5, y + 4); c.lineTo(x + w * 0.5, y + h); c.moveTo(x + w * 0.5, y + h * 0.3); c.lineTo(x + w - 4, y + h * 0.3); c.stroke();
      c.fillStyle = 'rgba(210,204,190,.95)'; c.fillRect(x - 10, y + h, w + 20, 7);
    }
  };
  lit = Array.from({ length: 16 }, Math.random); const m = new THREE.MeshStandardMaterial({ roughness: 0.86, map: canvasTex(1024, 1024, (c, W, H) => draw(c, W, H, false)), emissiveMap: canvasTex(512, 512, (c, W, H) => { c.scale(0.5, 0.5); draw(c, W * 2, H * 2, true); }), emissive: 0xffffff, emissiveIntensity: 0 }); CT.lit.push(m); return m;
}
const CT_SIGNS = [['نان', '#8a2b1e'], ['دواخانه', '#1f6b45'], ['چای خانه', '#23507d'], ['کتاب فروشی', '#6b4a1f'], ['خیاطی', '#5b2f66'], ['میوه', '#2f6b2a'], ['قالین', '#7d1f2e'], ['عکاسی', '#274a5e']];
let CTM = null;
function ctMats() {
  if (CTM) return CTM; const mx = h => { const c = new THREE.Color(h).convertSRGBToLinear(); return { mix: [c.r * 1.05, c.g * 1.05, c.b * 1.05] }; }, noise = (base, n, a) => canvasTex(512, 512, (c, W, H) => { c.fillStyle = base; c.fillRect(0, 0, W, H); for (let i = 0; i < n; i++) { const k = Math.random(); c.fillStyle = k < 0.5 ? `rgba(0,0,0,${Math.random() * a})` : `rgba(255,248,232,${Math.random() * a})`; const s = Math.random() < 0.02 ? 30 : 3; c.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * s, 1 + Math.random() * s); } });
  const road = (W, H, mark) => canvasTex(W, H, (c) => { c.fillStyle = '#4b4a48'; c.fillRect(0, 0, W, H); for (let i = 0; i < 9000; i++) { const k = 50 + Math.random() * 60 | 0; c.fillStyle = `rgba(${k},${k},${k - 3},.35)`; c.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    for (let i = 0; i < 7; i++) { c.strokeStyle = 'rgba(24,23,22,.6)'; c.lineWidth = 1.6; c.beginPath(); let x = Math.random() * W, y = Math.random() * H; c.moveTo(x, y); for (let q = 0; q < 9; q++) { x += (Math.random() - 0.5) * 60; y += (Math.random() - 0.4) * 50; c.lineTo(x, y); } c.stroke(); } for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(38,37,36,.55)'; c.fillRect(Math.random() * W, Math.random() * H, 40 + Math.random() * 60, 30 + Math.random() * 60); } mark(c, W, H); });
  const po = { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 };
  CTM = {
    panel: ctFacade('#b3ada0', 'rgba(74,68,58,.75)'), beige: ctFacade('#c4b392', 'rgba(96,82,58,.7)', { frame: '#8fa3a6' }), tower: ctFacade('#a9b0b2', 'rgba(60,66,70,.75)', { frame: '#eceae2' }), brick: ctFacade('#8c7159', '#000', { brick: 1, frame: '#6b8a78' }),
    mix: new THREE.MeshStandardMaterial({ map: noise('#cfcfcf', 11000, 0.13), vertexColors: true, roughness: 0.92 }),   // everything plain is one material: the colour goes with the corners
    wall: mx(0xb0a898), conc: mx(0x8f8d87), inn: mx(0x8b8471), low: mx(0x52685f), floor: mx(0x5e5648), roof: mx(0x5a5853), dark: mx(0x1a1e22), red: mx(0x7a3a2c), blue: mx(0x3f6f86), green: mx(0x4d6b52), white: mx(0xcfc9ba), iron: mx(0x5b5f62), yellow: mx(0xc79a2c), gold: mx(0xd0a040), wood: mx(0x6a4c32), cloth: mx(0x9a5136),
    tile: new THREE.MeshStandardMaterial({ color: 0x25697a, roughness: 0.35 }), water: new THREE.MeshStandardMaterial({ color: 0x35606b, roughness: 0.15 }),
    ave: new THREE.MeshStandardMaterial({ roughness: 0.95, ...po, map: road(512, 512, (c, W, H) => { c.fillStyle = 'rgba(226,222,208,.8)'; c.fillRect(W / 2 - 6, 0, 4, H); c.fillRect(W / 2 + 3, 0, 4, H); for (const x of [W * 0.25, W * 0.75]) c.fillRect(x - 2, 40, 5, H * 0.42); }) }), st: new THREE.MeshStandardMaterial({ roughness: 0.95, ...po, map: road(256, 512, (c, W, H) => { c.fillStyle = 'rgba(222,218,204,.65)'; c.fillRect(W / 2 - 3, 60, 6, H * 0.36); }) }), x: new THREE.MeshStandardMaterial({ roughness: 0.95, ...po, map: road(256, 256, () => {}) }), zebra: new THREE.MeshStandardMaterial({ color: 0xbdb8aa, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }),
    walk: new THREE.MeshStandardMaterial({ roughness: 0.95, map: canvasTex(256, 256, (c, W, H) => { c.fillStyle = '#8d897f'; c.fillRect(0, 0, W, H); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const k = 128 + Math.random() * 26 | 0; c.fillStyle = `rgb(${k},${k - 4},${k - 14})`; c.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(0,0,0,${Math.random() * 0.14})`; c.fillRect(Math.random() * W, Math.random() * H, 3, 3); } }) }),
    shop: new THREE.MeshStandardMaterial({ roughness: 0.8, map: canvasTex(2048, 256, (c, W, H) => { CT_SIGNS.forEach(([t, k], i) => {   // eight shops of 3.2 m
      const x = i * 256; c.fillStyle = '#6f675a'; c.fillRect(x, 0, 256, H); c.fillStyle = k; c.fillRect(x + 6, 14, 244, 58); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x + 6, 58, 244, 14); c.fillStyle = '#f0e6cc'; c.font = 'bold 42px "Segoe UI", Tahoma, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x + 128, 42);
      if (i % 3 === 1) { for (let y = 82; y < H - 8; y += 9) { c.fillStyle = y / 9 % 2 < 1 ? '#7d8587' : '#666d70'; c.fillRect(x + 16, y, 224, 8); } } else { const g = c.createLinearGradient(x, 80, x + 120, H); g.addColorStop(0, '#46525a'); g.addColorStop(1, '#14181b'); c.fillStyle = g; c.fillRect(x + 16, 82, 146, 128); c.fillRect(x + 176, 82, 62, 166); c.fillStyle = 'rgba(190,140,80,.5)'; for (let q = 0; q < 9; q++) c.fillRect(x + 22 + q * 15, 180 - (q * 7 % 3) * 12, 11, 30 + (q * 7 % 3) * 12); c.strokeStyle = '#c5b896'; c.lineWidth = 5; c.strokeRect(x + 16, 82, 146, 128); c.strokeRect(x + 176, 82, 62, 168); } }); }) }),
  }; for (const k of ['panel', 'beige', 'tower', 'brick']) CTM[k].color.setScalar(0.62); for (const k of ['ave', 'st', 'x', 'walk']) CTM[k].color.setScalar(0.8); return CTM;
}

// ---- drawing: quads gathered by material, then one mesh for each ----
function ctSet() { return new Map(); }
function ctQuad(S, m, a, b, c, d, u0 = 0, v0 = 0, u1 = 1, v1 = 1) {   // counter-clockwise seen from outside, a lower left
  if (!S) return; const K = m.mix; if (K) m = CTM.mix; let q = S.get(m); if (!q) S.set(m, q = { p: [], n: [], u: [], c: [] }); if (K) for (let i = 0; i < 6; i++) q.c.push(K[0], K[1], K[2]); const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], bx = d[0] - a[0], by = d[1] - a[1], bz = d[2] - a[2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
  q.p.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) q.n.push(x, y, z); q.u.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
}
function ctGeo(q) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2)); if (q.c.length) g.setAttribute('color', new THREE.Float32BufferAttribute(q.c, 3)); return g; }
function ctBox(S, m, x0, x1, y0, y1, z0, z1, t = 3, bot = false) {   // a plain box, the texture laid in metres
  const X = (x1 - x0) / t, Y = (y1 - y0) / t, Z = (z1 - z0) / t;
  ctQuad(S, m, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], 0, 0, X, Y); ctQuad(S, m, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], 0, 0, X, Y); ctQuad(S, m, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], 0, 0, Z, Y); ctQuad(S, m, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], 0, 0, Z, Y);
  ctQuad(S, m, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 0, 0, X, Z); if (bot) ctQuad(S, m, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], 0, 0, X, Z);
}
const ctPut = (S, geo, m) => { const g = geo.index ? geo.toNonIndexed() : geo, K = m.mix; if (K) m = CTM.mix; let q = S.get(m); if (!q) S.set(m, q = { p: [], n: [], u: [], c: [] }); if (K) for (let i = 0; i < g.attributes.position.count; i++) q.c.push(K[0], K[1], K[2]); for (const [k, a] of [['p', 'position'], ['n', 'normal'], ['u', 'uv']]) for (const v of g.attributes[a].array) q[k].push(v); };
const ctCyl = (S, m, r0, r1, h, x, y, z, seg = 10) => { const g = new THREE.CylinderGeometry(r1, r0, h, seg); g.translate(x, y + h / 2, z); ctPut(S, g, m); };

// ---- a house: local u runs along it, w from the back to the front; f turns it: 0 front +x, 1 front -x, 2 front +z, 3 front -z ----
function ctFrame(x, z, f) { const s = f % 2 ? -1 : 1; return f < 2 ? (u, w, y) => [x + w * s, y, z - u * s] : (u, w, y) => [x + u * s, y, z + w * s]; }
// the bays where the entrances of a house stand, by its length: every one of them is open
const CT_DOORS = { 7: [1, 5], 9: [1, 7], 11: [2, 8], 17: [3, 8, 13], 19: [2, 7, 11, 16], 23: [3, 11, 19] };
function ctHouse(S, o) {   // o: { x, z, f, bays, dep, fl, mat, shop, balc }
  const C = ctMats(), Y = CT.y, W = ctFrame(o.x, o.z, o.f), L = o.bays * CT_BAY, D = o.dep, H = o.fl * CT_FL, mat = C[o.mat], hL = L / 2, hD = D / 2, g0 = o.shop ? 1 : 0;
  const quad = (S, m, u0, u1, y0, y1, w, back) => { const a = back ? u1 : u0, b = back ? u0 : u1; ctQuad(S, m, W(a, w, Y + y0), W(b, w, Y + y0), W(b, w, Y + y1), W(a, w, Y + y1), (a + hL) / CT_BAY / 4, y0 / CT_FL / 4, (b + hL) / CT_BAY / 4, y1 / CT_FL / 4); };
  const bx = (S, m, u0, u1, y0, y1, w0, w1, t, bot) => { const a = W(u0, w0, 0), b = W(u1, w1, 0); ctBox(S, m, Math.min(a[0], b[0]), Math.max(a[0], b[0]), Y + y0, Y + y1, Math.min(a[2], b[2]), Math.max(a[2], b[2]), t, bot); };
  const box = (u0, u1, y0, y1, w0, w1) => { const a = W(u0, w0, 0), b = W(u1, w1, 0); return { x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), z0: Math.min(a[2], b[2]), z1: Math.max(a[2], b[2]), y0: Y + y0, y1: Y + y1, kind: 'house' }; };
  const put = b => { BLD.push(b); return b; }, DO = (CT_DOORS[o.bays] || [o.bays >> 1]).map(b => [(b - 1) * CT_BAY - hL, (b + 2) * CT_BAY - hL]), out = (u, m = 0) => !DO.some(([a, b]) => u > a - m && u < b + m);
  // front and back, in pieces beside the open entrance
  const runs = []; { let a = -hL; for (const [b, c] of DO) { if (b - a > 0.1) runs.push([a, b]); a = c; } if (hL - a > 0.1) runs.push([a, hL]); }
  for (const [a, b] of runs) { quad(S, mat, a, b, g0 * CT_FL, H, hD, false); quad(S, mat, a, b, 0, H, -hD, true); if (o.shop) { const n = Math.round((b - a) / CT_BAY), k = Math.floor(ctR() * 8); ctQuad(S, C.shop, W(a, hD, Y), W(b, hD, Y), W(b, hD, Y + CT_FL), W(a, hD, Y + CT_FL), k / 8, 0, (k + n) / 8, 1); } const q = put(box(a, b, -1, H, -hD, hD)); q.city = 1; q.flat = Y + H; }
  // the parapet is solid by itself: between the entrances one walks over the whole roof
  const roof = (kind, ...a) => { const q = put(box(...a)); q.kind = kind; return q; }; for (const [a, b] of [...runs, ...DO]) for (const s of [-1, 1]) roof('wall', a, b, H, H + 0.6, s > 0 ? hD - 0.18 : -hD - 0.12, s > 0 ? hD + 0.12 : -hD + 0.18);
  for (const s of [-1, 1]) roof('wall', s > 0 ? hL - 0.18 : -hL - 0.12, s > 0 ? hL + 0.12 : -hL + 0.18, H, H + 0.6, -hD, hD);
  for (const s of [-1, 1]) { const a = s * hD, u = s * hL; ctQuad(S, C.wall, W(u, a, Y - 0.5), W(u, -a, Y - 0.5), W(u, -a, Y + H + 0.6), W(u, a, Y + H + 0.6), 0, 0, D / 4, H / 4); }   // the blind ends
  // the roof: a parapet, vents, a lift house, aerials
  const huts = DO.map(([a, b]) => [(a + b) / 2 - 1.75, (a + b) / 2 + 1.75]), rq = (a, b, c, d) => ctQuad(S, C.roof, W(a, d, Y + H), W(b, d, Y + H), W(b, c, Y + H), W(a, c, Y + H), 0, 0, (b - a) / 5, (d - c) / 5), hw = -hD + 4.6;
  { let a = -hL; for (const [b, c] of huts) { rq(a, b, -hD, hw); a = c; } rq(a, hL, -hD, hw); rq(-hL, hL, hw, hD); }
  bx(S, C.wall, -hL - 0.12, hL + 0.12, H - 0.25, H + 0.6, hD - 0.18, hD + 0.12, 3, true); bx(S, C.wall, -hL - 0.12, hL + 0.12, H - 0.25, H + 0.6, -hD - 0.12, -hD + 0.18, 3, true); for (const s of [-1, 1]) bx(S, C.wall, s > 0 ? hL - 0.18 : -hL - 0.12, s > 0 ? hL + 0.12 : -hL + 0.18, H - 0.25, H + 0.6, -hD, hD, 3, true);
  bx(S, C.conc, -hL - 0.08, hL + 0.08, -0.5, 0.35, hD, hD + 0.09); bx(S, C.conc, -hL - 0.08, hL + 0.08, -0.5, 0.35, -hD - 0.09, -hD);   // the plinth
  for (let i = 0; i < o.bays / 4; i++) { const u = -hL + 2 + ctR() * (L - 4), w = (ctR() - 0.3) * D * 0.5; if (huts.some(h => u > h[0] - 1.5 && u < h[1] + 1.5)) continue; bx(S, C.conc, u - 0.5, u + 0.5, H, H + 1.1, w - 0.4, w + 0.4); { const q = roof('wall', u - 0.5, u + 0.5, H, H + 1.1, w - 0.4, w + 0.4); q.city = 1; q.flat = Y + H + 1.1; } if (ctR() < 0.5) { ctCyl(S, C.iron, 0.03, 0.03, 3.2, ...W(u + 1.1, w, Y + H)); const [ax, , az] = W(u + 1.1, w, 0); for (const y of [2.4, 2.8, 3.1]) ctBox(S, C.iron, ax - 0.5, ax + 0.5, Y + H + y, Y + H + y + 0.03, az - 0.015, az + 0.015); } }
  if (o.fl > 8) for (const h of huts) { const u = (h[0] + h[1]) / 2 + (h[1] + 4.6 < hL ? 4.4 : -4.4); if (Math.abs(u) < hL - 1.6) { bx(S, C.wall, u - 1.5, u + 1.5, H, H + 2.8, -hD + 0.6, -hD + 4.6); roof('house', u - 1.5, u + 1.5, H, H + 2.8, -hD + 0.6, -hD + 4.6); } }
  // balconies up the front: some glazed in, some with washing
  if (o.balc) for (let i = 0; i < o.bays; i++) { const u = -hL + (i + 0.5) * CT_BAY; if (!out(u)) continue; const col = ctP([C.red, C.blue, C.green, C.white, C.white]); for (let k = 1; k < o.fl; k++) { const y = k * CT_FL; bx(S, C.conc, u - 1.45, u + 1.45, y - 0.12, y + 0.04, hD, hD + 1.15, 3, true); bx(S, ctR() < 0.75 ? col : C.wall, u - 1.45, u + 1.45, y + 0.04, y + 1.0, hD + 1.07, hD + 1.15); for (const s of [-1, 1]) bx(S, C.wall, u + s * 1.45 - (s > 0 ? 0.07 : 0), u + s * 1.45 + (s < 0 ? 0.07 : 0), y + 0.04, y + 1.0, hD, hD + 1.1); const r = ctR(); if (r < 0.22) { bx(S, C.dark, u - 1.4, u + 1.4, y + 1.0, y + 2.45, hD + 1.05, hD + 1.12); bx(S, C.white, u - 1.45, u + 1.45, y + 2.45, y + 2.55, hD, hD + 1.17); for (const q of [-1.42, -0.5, 0.42, 1.36]) bx(S, C.white, u + q, u + q + 0.06, y + 1, y + 2.45, hD + 1.03, hD + 1.15); } else if (r < 0.4) bx(S, ctP([C.white, C.cloth, C.blue]), u - 1.1, u - 0.2 + ctR(), y + 1.2, y + 2.0, hD + 0.88, hD + 0.9); } }
  const L0 = CT.O.length; for (const [a, b] of DO) ctOpen(o, { W, bx, box, quad, u: (a + b) / 2, D, H, n: o.fl, mat, C, S }); const Q = CT.O.slice(L0); CT.H.push({ L: Q, b: { x0: Math.min(...Q.map(q => q.b.x0)), x1: Math.max(...Q.map(q => q.b.x1)), z0: Math.min(...Q.map(q => q.b.z0)), z1: Math.max(...Q.map(q => q.b.z1)), y0: Y - 1, y1: Y + H + 3 } });
}
// the open entrance: three bays wide, all the way up. Built twice: walls with rooms behind them for the camera nearby, plain walls from afar
// the walls for the rays and the far picture are made with the map; P: the near walls, made floor by floor when somebody comes closer (ctMake)
function ctOpen(o, q, P) {
  const { W, bx, box, quad, u: U, D, H, n, mat, C, S } = q, hD = D / 2, E = 1.5 * CT_BAY, wa = -hD + 4.4, T = CT_TH, near = P ? P.near : null, far = P ? null : CT.far, subs = [], win = 0.75, add = P ? () => {} : (...a) => subs.push(box(...a));
  // the wall in rectangles round its windows
  const wall = (k, back) => {
    const w1 = back ? -hD : hD, w0 = back ? -hD + T : hD - T, y = k * CT_FL, holes = [-1, 0, 1].map(i => back && !i ? null : { c: U + i * CT_BAY, v0: !i && !k ? 0 : 0.85, v1: 2.3 }).filter(Boolean); let a = U - E; const R = [];
    for (const h of holes) { R.push([a, h.c - win, 0, CT_FL]); if (h.v0 > 0) R.push([h.c - win, h.c + win, 0, h.v0]); R.push([h.c - win, h.c + win, h.v1, CT_FL]); a = h.c + win; } R.push([a, U + E, 0, CT_FL]);
    for (const [u0, u1, v0, v1] of R) { quad(near, o.shop && !k && !back ? C.wall : mat, u0, u1, y + v0, y + v1, w1, back); add(u0, u1, y + v0, y + v1, Math.min(w0, w1), Math.max(w0, w1)); for (const [p, r, m] of v0 < 1.1 && v1 > 1.1 ? [[v0, 1.1, C.low], [1.1, v1, C.inn]] : [[v0, v1, v1 < 1.2 ? C.low : C.inn]]) quad(near, m, u0, u1, y + p, y + r, w0, !back); }
    for (const h of holes) { for (const s of [-1, 1]) { const u = h.c + s * win, i = s * (back ? -1 : 1) > 0; const A = W(u, i ? w0 : w1, CT.y + y + h.v0), B = W(u, i ? w1 : w0, CT.y + y + h.v0); s > 0 === !back ? ctQuad(near, C.wall, B, A, [A[0], A[1] + h.v1 - h.v0, A[2]], [B[0], B[1] + h.v1 - h.v0, B[2]]) : ctQuad(near, C.wall, A, B, [B[0], B[1] + h.v1 - h.v0, B[2]], [A[0], A[1] + h.v1 - h.v0, A[2]]); } bx(near, C.wall, h.c - win, h.c + win, y + h.v1 - 0.01, y + h.v1, Math.min(w0, w1), Math.max(w0, w1), 3, true); if (h.v0) bx(near, C.white, h.c - win - 0.06, h.c + win + 0.06, y + h.v0 - 0.05, y + h.v0 + 0.01, Math.min(w0, w1) - 0.06, Math.max(w0, w1) + 0.06, 3, true); }
  };
  for (let k = P ? P.k : 0; k < (P ? Math.min(n, P.k + 2) : n); k++) {
    const y = k * CT_FL, top = y + CT_FL; wall(k, false); wall(k, true);
    // the slab over this floor, with the well of the stair left out
    for (const [a, b, c, d] of [[U - E, U - 1.6, -hD + T, hD - T], [U + 1.6, U + E, -hD + T, hD - T], [U - 1.6, U + 1.6, wa, hD - T]]) { bx(near, C.inn, a, b, top - 0.22, top - 0.001, c, d, 3, true); bx(near, C.floor, a, b, top - 0.01, top, c, d); add(a, b, top - 0.22, top, c, d); if (!k) bx(near, C.floor, a, b, 0.0, 0.12, c, d); }
    // the walls of the hall with a doorway into each room
    for (const s of [-1, 1]) for (const [w0, w1, v0, v1] of [[-hD + T, wa + 0.5, 0, 2.78], [wa + 0.5, wa + 1.6, 2.1, 2.78], [wa + 1.6, hD - T, 0, 2.78]]) { const u = U + s * 1.6; bx(near, C.inn, u - 0.07, u + 0.07, y + v0, y + v1, w0, w1); if (!v0) bx(near, C.low, u - 0.08, u + 0.08, y, y + 1.1, w0, w1); add(u - 0.07, u + 0.07, y + v0, y + v1, w0, w1); }
    // the walls towards the neighbours: without them one looks straight through the rest of the house
    for (const s of [-1, 1]) { const e = U + s * E, i = t => [Math.min(e, e - s * t), Math.max(e, e - s * t)]; bx(near, C.inn, ...i(0.08), y, top - 0.2, -hD + T, hD - T); bx(near, C.low, ...i(0.09), y, y + 1.1, -hD + T, hD - T); add(...i(0.08), y, top, -hD, hD); }
    // two flights, the landing between them, the wall that holds them
    const m = -hD + 1.6, half = CT_FL / 2, N = 9; bx(near, C.conc, U - 1.53, U + 1.53, y + half - 0.18, y + half, -hD + T, m, 3, true); add(U - 1.53, U + 1.53, y + half - 0.18, y + half, -hD + T, m); bx(near, C.inn, U - 0.06, U + 0.06, y, top + (k === n - 1 ? 1 : 0), m, wa); add(U - 0.06, U + 0.06, y, top, m, wa);
    for (let i = 0; i < N; i++) { const st = (wa - m) / N, r = half / N; bx(near, C.conc, U - 1.53, U - 0.06, y + i * r - 0.12, y + (i + 1) * r, wa - (i + 1) * st, wa - i * st, 3, true); bx(near, C.conc, U + 0.06, U + 1.53, y + half + i * r - 0.12, y + half + (i + 1) * r, m + i * st, m + (i + 1) * st, 3, true); }
    if (!k) { bx(near, C.inn, U + 0.06, U + 1.53, 0, half + 1.2, wa - 0.1, wa); add(U + 0.06, U + 1.53, 0, half + 1.2, wa - 0.1, wa); }
    // the partition between the two rooms of a flat, open beside the hall; what stands in them is made when somebody comes near (cityin.js)
    for (const s of [-1, 1]) { const a = U + s * 2.75, b = U + s * E, i = (v0, v1, m, t) => bx(near, m, Math.min(a, b), Math.max(a, b), y + v0, y + v1, wa + 0.3 - t, wa + 0.3 + t); i(0, 2.78, C.inn, 0.05); i(0, 1.1, C.low, 0.06); add(Math.min(a, b), Math.max(a, b), y, y + 2.78, wa + 0.25, wa + 0.35); }
  }
  if (P) { P.k += 2; if (P.k >= n) bx(near, C.conc, U - 1.6, U - 0.06, H - 0.2, H, wa - 0.05, wa); return; }
  // the way out to the roof
  for (const Z of [S]) { bx(Z, C.wall, U - 1.75, U - 1.6, H, H + 2.5, -hD, wa + 0.2); bx(Z, C.wall, U + 1.6, U + 1.75, H, H + 2.5, -hD, wa + 0.2); bx(Z, C.wall, U - 1.6, U + 1.6, H, H + 2.5, -hD, -hD + 0.2); bx(Z, C.roof, U - 1.9, U + 1.9, H + 2.5, H + 2.65, -hD - 0.1, wa + 0.5, 3, true); }
  add(U - 1.75, U - 1.6, H, H + 2.65, -hD, wa + 0.2); add(U + 1.6, U + 1.75, H, H + 2.65, -hD, wa + 0.2); add(U - 1.6, U + 1.6, H, H + 2.65, -hD, -hD + 0.2); add(U - 1.9, U + 1.9, H + 2.5, H + 2.65, -hD, wa + 0.5);
  // the front of that hut: a doorway over the upper flight, a wall over the well beside it, an iron door standing open, a step and a lamp
  for (const [u0, u1, v0, v1] of [[-1.6, 0.12, 0, 2.5], [1.42, 1.6, 0, 2.5], [0.12, 1.42, 2.08, 2.5]]) { bx(S, C.wall, U + u0, U + u1, H + v0, H + v1, wa + 0.04, wa + 0.2, 3, true); add(U + u0, U + u1, H + v0, H + v1, wa + 0.04, wa + 0.2); }
  bx(S, C.iron, U + 1.44, U + 1.49, H + 0.03, H + 2.05, wa + 0.2, wa + 1.42); for (const v of [0.35, 1.05, 1.75]) bx(S, C.dark, U + 1.425, U + 1.5, H + v, H + v + 0.06, wa + 0.22, wa + 1.4, 3, true); bx(S, C.yellow, U + 1.4, U + 1.44, H + 1, H + 1.14, wa + 1.28, wa + 1.33, 3, true); add(U + 1.44, U + 1.49, H, H + 2.05, wa + 0.2, wa + 1.42);
  for (const u of [0.09, 1.4]) bx(S, C.iron, U + u, U + u + 0.05, H, H + 2.1, wa + 0.02, wa + 0.22); bx(S, C.iron, U + 0.09, U + 1.45, H + 2.05, H + 2.1, wa + 0.02, wa + 0.22, 3, true); bx(S, C.white, U + 0.7, U + 0.86, H + 2.22, H + 2.36, wa + 0.2, wa + 0.3, 3, true);
  // from afar: the painted windows and a dark doorway
  const fs = far.get(mat), f0 = fs ? fs.p.length : 0; quad(far, mat, U - E, U + E, 0, H, hD, false); quad(far, mat, U - E, U + E, 0, H, -hD, true); for (const s of [-1, 1]) bx(S, C.wood, U + s * 1.12 - 0.36, U + s * 1.12 + 0.36, 0.1, 2.3, hD + 0.02, hD + 0.07);   // the leaves of the door stand open
  bx(S, C.conc, U - 1.5, U + 1.5, 2.5, 2.66, hD, hD + 1.7, 3, true); for (const s of [-1, 1]) bx(S, C.conc, U + s * 1.4 - 0.08, U + s * 1.4 + 0.08, 0, 2.5, hD + 1.5, hD + 1.66); bx(S, C.conc, U - 1.5, U + 1.5, -0.3, 0.1, hD, hD + 1.7);   // the porch
  const b = box(U - E, U + E, -1, H, -hD, hD); b.room = true; b.city = 1; b.fl = CT.y + 0.12; BLD.push(b); const Mk = { o, q: { ...q, S: null } };
  const back = f => { const s = o.f % 2 ? -1 : 1; return o.f < 2 ? p => [-(p.z - o.z) * s, (p.x - o.x) * s] : p => [(p.x - o.x) * s, (p.z - o.z) * s]; }; b.O = { b, subs, U, E, hD, wa, H, n, W, f: o.f, loc: back(), Mk, x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2, N: null, on: false, mat, f0, fp: far.get(mat).p.slice(f0), men: -9 }; b.O.rb = { ...b, y1: b.y1 + 2.8 }; CT.O.push(b.O);   // rb: for the rays, with the hut on the roof
  { const p = box(U - 1.5, U + 1.5, 2.5, 2.66, hD, hD + 1.7), top = CT.y + 2.66; CT.F.push({ O: b.O, x0: p.x0, x1: p.x1, z0: p.z0, z1: p.z1, fl: (px, pz, y) => y + 0.55 >= top ? top : -1e9 }); }   // one lands on the porch
}
// how high the floor is under a man at the height y: the highest one he can step on
function ctFloor(O, x, z, y) {
  const [u0, w] = O.loc({ x, z }), u = u0 - O.U, Y = CT.y, top = y + 0.55; let r = -1e9; const c = h => { h += Y; if (h <= top && h > r) r = h; };
  c(0.12); if (Math.abs(u) < 1.6 && w < O.wa) {
    const m = -O.hD + 1.6, h = CT_FL / 2, t = clamp((O.wa - w) / (O.wa - m), 0, 1); for (let k = 0; k < O.n; k++) c(k * CT_FL + (w <= m ? h : u < 0 ? h * t : CT_FL - h * t)); if (!r) r = Y;
  } else for (let k = 1; k <= O.n; k++) c(k * CT_FL);
  return r;
}
{ const f = vlFloor; vlFloor = function (x, z, y) {
  if (!CT.on) return f(x, z, y); const B = PL.body, py = B ? B.pos.y : y;
  for (const b of bldNear(x, z)) if (b.city && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) {
    if (b.room) { const O = b.O; if (O) return Math.max(y, ctFloor(O, x, z, py)); } else { const t = b.flat ?? b.y1 - 0.6; if (py > t - 0.6) return Math.max(y, t); }
  }
  for (const F of CT.F) if (!ctGone(F.O) && x > F.x0 && x < F.x1 && z > F.z0 && z < F.z1) return Math.max(y, F.fl(x, z, py));
  return f(x, z, y);
}; }
{ const f = collideCircle; collideCircle = function (p, r, h = 1.8) {   // the rooms: only for the player
  let hit = f(p, r, h); if (!CT.on || !COL_IN) return hit;
  for (const O of CT.O) if (!ctGone(O) && p.x > O.b.x0 - 1 && p.x < O.b.x1 + 1 && p.z > O.b.z0 - 1 && p.z < O.b.z1 + 1) for (const b of O.subs) {
    if (p.y + h < b.y0 || p.y > b.y1 - 0.4 || p.x + r < b.x0 || p.x - r > b.x1 || p.z + r < b.z0 || p.z - r > b.z1) continue; const cx = clamp(p.x, b.x0, b.x1), cz = clamp(p.z, b.z0, b.z1), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz; if (d2 >= r * r) continue; hit = true;
    if (d2 > 1e-6) { const d = Math.sqrt(d2); p.x = cx + dx / d * r; p.z = cz + dz / d * r; } else { const l = p.x - b.x0, R = b.x1 - p.x, q = p.z - b.z0, B = b.z1 - p.z, m = Math.min(l, R, q, B); if (m === l) p.x = b.x0 - r; else if (m === R) p.x = b.x1 + r; else if (m === q) p.z = b.z0 - r; else p.z = b.z1 + r; }
  }
  return hit;
}; }
function ctSlab(b, o, d, t1) {   // where the ray enters a box, or -1
  let t0 = 0, a, c, i; if (Math.abs(d.x) < 1e-9) { if (o.x < b.x0 || o.x > b.x1) return -1; } else { i = 1 / d.x; a = (b.x0 - o.x) * i; c = (b.x1 - o.x) * i; if (a > c) { const q = a; a = c; c = q; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) return -1; }
  if (Math.abs(d.z) < 1e-9) { if (o.z < b.z0 || o.z > b.z1) return -1; } else { i = 1 / d.z; a = (b.z0 - o.z) * i; c = (b.z1 - o.z) * i; if (a > c) { const q = a; a = c; c = q; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) return -1; }
  if (Math.abs(d.y) < 1e-9) { if (o.y < b.y0 || o.y > b.y1) return -1; } else { i = 1 / d.y; a = (b.y0 - o.y) * i; c = (b.y1 - o.y) * i; if (a > c) { const q = a; a = c; c = q; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) return -1; }
  return t0;
}
{ const f = rayBld; rayBld = function (o, d, maxD) {
  let r = f(o, d, maxD); if (!CT.on) return r; const R = CT.hx + 60, Q = CT.hz + 60; if (Math.abs(o.x - CT.x) > R + maxD || Math.abs(o.z - CT.z) > Q + maxD) return r; let best = r ? r.t : maxD;
  for (const h of CT.H) if (ctSlab(h.b, o, d, best) >= 0) for (const O of h.L) { if (ctGone(O) || ctSlab(O.rb || O.b, o, d, best) < 0) continue; for (const b of O.subs) { const t = ctSlab(b, o, d, best); if (t >= 0 && t < best) { best = t; r = { t, b: O.b }; } } }
  return r;
}; }

// ---- the plan ----
function buildCity(V) {
  const p = placeXZ(V), C = ctMats(), S = ctSet(), Y = heightAt(p.x, p.z); CT.on = true; CT.x = p.x; CT.z = p.z; CT.y = Y; CT.s = 20011 + MAP.seed; CT.O.length = CT.F.length = CT.H.length = CT.N.length = 0; CT.far = ctSet(); CT.mk = null; for (let i = 0; i < 5; i++) ctR();
  PLACES.city = { x: p.x, z: p.z, r: 520, kind: 'city', spots: [] };
  ctStreets(S, C, p, Y);
  CT_PLAN.forEach((row, j) => [...row].forEach((t, i) => { const x = p.x - 275 + i * 110, z = p.z - 330 + j * 110; (CT_KIND[t] || CT_KIND.m)(S, C, x, z, Y, i, j); }));
  for (const [m, q] of S) {   // in squares of 220 m, so that what is behind the camera is not drawn
    const T = new Map(); for (let i = 0; i < q.p.length; i += 18) { const k = Math.floor((q.p[i] - p.x + 330) / 220) * 10 + Math.floor((q.p[i + 2] - p.z + 440) / 220); let t = T.get(k); if (!t) T.set(k, t = { p: [], n: [], u: [], c: [] }); for (let a = i; a < i + 18; a++) { t.p.push(q.p[a]); t.n.push(q.n[a]); if (q.c.length) t.c.push(q.c[a]); } const u = i / 18 * 12; for (let a = u; a < u + 12; a++) t.u.push(q.u[a]); }
    const flat = m === C.ave || m === C.st || m === C.x || m === C.walk || m === C.zebra; for (const t of T.values()) { const o = new THREE.Mesh(ctGeo(t), m); o.castShadow = !flat; o.receiveShadow = true; o.userData.city = 1; WORLD.group.add(o); CT.G.push(o); }
  }
  // the fronts of the entrances as seen from afar: one mesh of each kind for the whole city; a front that gives way to real windows sinks into the ground
  CT.fm = new Map(); for (const [m, q] of CT.far) { const o = new THREE.Mesh(ctGeo(q), m); o.castShadow = o.receiveShadow = true; WORLD.group.add(o); CT.G.push(o); CT.fm.set(m, o); } CT.far = null;
}
function ctStreets(S, C, p, Y) {
  const f = (m, x0, x1, z0, z1, y, u, v, turn) => turn ? ctQuad(S, m, [x0, Y + y, z0], [x0, Y + y, z1], [x1, Y + y, z1], [x1, Y + y, z0], 0, 0, u, v) : ctQuad(S, m, [x0, Y + y, z1], [x1, Y + y, z1], [x1, Y + y, z0], [x0, Y + y, z0], 0, 0, u, v), HZ = CT.hz + 5, W = x => x ? 5 : 9;
  const X = CT.xs, Z = CT.zs; for (const x of X) { const w = W(x); let a = -HZ; for (const z of [...Z, null]) { const b = z === null ? HZ : z - 5; if (b > a) f(x ? C.st : C.ave, p.x + x - w, p.x + x + w, p.z + a, p.z + b, 0.1, 1, (b - a) / (x ? 20 : 18)); if (z !== null) { f(C.x, p.x + x - w, p.x + x + w, p.z + z - 5, p.z + z + 5, 0.1, w / 5, 1); a = z + 5; if (Math.abs(x) < 120) for (const s of [-1, 1]) for (let q = -w + 0.6; q < w - 0.5; q += 1.1) f(C.zebra, p.x + x + q, p.x + x + q + 0.55, p.z + z + s * 7 - 1.4, p.z + z + s * 7 + 1.4, 0.11, 1, 1); } } }
  for (const z of Z) for (let i = 0; i < X.length - 1; i++) { const a = X[i] + W(X[i]), b = X[i + 1] - W(X[i + 1]); f(C.st, p.x + a, p.x + b, p.z + z - 5, p.z + z + 5, 0.1, 1, (b - a) / 20, true); }
  // pavements round every block, lamps and poplars along them
  for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) {
    const x0 = p.x + X[i] + W(X[i]), x1 = p.x + X[i + 1] - W(X[i + 1]), z0 = p.z + Z[j] + 5, z1 = p.z + Z[j + 1] - 5, w = 3; for (const [a, b, c, d] of [[x0, x1, z0, z0 + w], [x0, x1, z1 - w, z1], [x0, x0 + w, z0 + w, z1 - w], [x1 - w, x1, z0 + w, z1 - w]]) { ctBox(S, C.walk, a, b, Y - 0.2, Y + 0.18, c, d, 4); }
    for (let z = z0 + 9; z < z1 - 5; z += 18) for (const s of [0, 1]) { const x = s ? x1 - 0.6 : x0 + 0.6; if ((Math.round((z - z0) / 18) + s) % 2) ctLamp(S, C, x, z, Y, s ? 1 : -1); else if (ctR() < 0.75) TREES.push([s ? x1 - 1.4 : x0 + 1.4, z, 0]); }
  }
}
function ctLamp(S, C, x, z, Y, s) { ctCyl(S, C.iron, 0.09, 0.055, 7.2, x, Y, z, 7); ctBox(S, C.iron, Math.min(x, x + s * 1.6), Math.max(x, x + s * 1.6), Y + 7.1, Y + 7.18, z - 0.04, z + 0.04); ctBox(S, C.white, x + s * 1.6 - 0.3, x + s * 1.6 + 0.3, Y + 7.0, Y + 7.12, z - 0.12, z + 0.12, 3, true); }
const ctSolid = (x0, x1, z0, z1, y0, y1, flat) => { const b = solid(x0, x1, z0, z1, y0, y1, 'house'); b.city = 1; b.flat = flat ?? y1; return b; };
const ctBlock = (S, m, x0, x1, z0, z1, Y, h, t) => { ctBox(S, m, x0, x1, Y - 0.4, Y + h, z0, z1, t); ctSolid(x0, x1, z0, z1, Y - 1, Y + h); };
function ctYard(S, C, x, z, Y) {   // a courtyard: a sandpit, swings, benches, a transformer house, garages
  ctBox(S, C.walk, x - 1.2, x + 1.2, Y - 0.2, Y + 0.1, z - 42, z + 42, 4); const s = ctR() < 0.5 ? 1 : -1;
  ctBlock(S, C.brick, x + s * 11 - 3, x + s * 11 + 3, z + 20, z + 25, Y, 3.4, 12); for (let i = 0; i < 4; i++) { const gz = z - 30 + i * 3.4; ctBlock(S, C.iron, x - s * 13 - 2.8, x - s * 13 + 2.8, gz, gz + 3.1, Y, 2.4); }
  for (const [a, b] of [[-3, 0], [3, 0]]) for (const q of [-1.2, 1.2]) ctCyl(S, C.red, 0.05, 0.05, 2.4, x + s * 8 + a, Y, z + b + q, 6); ctBox(S, C.red, x + s * 8 - 3.05, x + s * 8 + 3.05, Y + 2.35, Y + 2.45, z - 0.05, z + 0.05, 3, true); for (const q of [-1.6, 0, 1.6]) { ctBox(S, C.wood, x + s * 8 + q - 0.3, x + s * 8 + q + 0.3, Y + 0.5, Y + 0.55, z - 0.15, z + 0.15); for (const e of [-0.28, 0.28]) ctBox(S, C.iron, x + s * 8 + q + e - 0.01, x + s * 8 + q + e + 0.01, Y + 0.55, Y + 2.4, z - 0.01, z + 0.01); }
  for (let i = -1; i <= 1; i++) { ctBox(S, C.wood, x - 2.6, x - 2.1, Y + 0.42, Y + 0.48, z + i * 22 - 0.9, z + i * 22 + 0.9); for (const e of [-0.7, 0.7]) ctBox(S, C.conc, x - 2.55, x - 2.15, Y, Y + 0.42, z + i * 22 + e - 0.08, z + i * 22 + e + 0.08); }
  for (let i = 0; i < 9; i++) TREES.push([x + (ctR() < 0.5 ? -1 : 1) * ctA(4, 17), z + ctA(-40, 40), ctR() < 0.5 ? 1 : 0]);
}
const CT_KIND = {
  m(S, C, x, z, Y, i, j) {   // two long panel blocks with their entrances into the yard
    const fl = ctR() < 0.62 ? 5 : 9, mat = ctP(['panel', 'panel', 'beige']), n = 19; for (const s of [-1, 1]) { const f = ctR() < 0.18 && fl === 5 ? 9 : fl; ctHouse(S, { x: x + s * 29, z, f: s < 0 ? 0 : 1, bays: n, dep: 12, fl: f, mat, balc: 1 }); } ctYard(S, C, x, z, Y);
  },
  t(S, C, x, z, Y) { for (const [a, b, f] of [[-24, -22, 2], [22, 2, 1], [-22, 26, 3]]) ctHouse(S, { x: x + a, z: z + b, f, bays: 7, dep: 16, fl: ctP([9, 12, 12, 16]), mat: ctP(['tower', 'tower', 'beige']), balc: 1 }); for (let i = 0; i < 10; i++) TREES.push([x + ctA(-38, 38), z + ctA(-42, 42), ctR() < 0.5 ? 1 : 0]); },
  o(S, C, x, z, Y) {   // old brick houses along the pavement, shops below
    for (const s of [-1, 1]) for (const e of [-1, 1]) ctHouse(S, { x: x + s * 32, z: z + e * 22.5, f: s < 0 ? 1 : 0, bays: 11, dep: 11, fl: ctP([3, 4, 4, 5]), mat: ctR() < 0.7 ? 'brick' : 'beige', shop: 1 });
    for (let i = 0; i < 4; i++) { const a = x + ctA(-16, 16), b = z - 33 + i * 20; ctBlock(S, ctP([C.wall, C.brick]), a - 3.5, a + 3.5, b - 2.5, b + 2.5, Y, ctA(2.6, 3.4), 6); ctBox(S, C.roof, a - 3.8, a + 3.8, Y + 3.4, Y + 3.5, b - 2.8, b + 2.8); } for (let i = 0; i < 6; i++) TREES.push([x + ctA(-20, 20), z + ctA(-38, 38), 1]);
  },
  h(S, C, x, z, Y) {   // the hotel: fourteen floors over a wide hall
    ctHouse(S, { x: x + 6, z, f: 1, bays: 17, dep: 16, fl: 14, mat: 'tower', balc: 1 }); ctBlock(S, C.white, x + 15, x + 34, z - 24, z + 24, Y, 5.4); ctBox(S, C.dark, x + 34, x + 34.08, Y + 0.6, Y + 4.4, z - 22, z + 22);
    for (const [a, b] of [[-30, -14], [-30, 14]]) TREES.push([x + a, z + b, 0]); ctBox(S, C.walk, x - 36, x - 6, Y - 0.2, Y + 0.1, z - 5, z + 5, 4); const g = canvasTex(1024, 128, (c, W, H) => { c.fillStyle = '#23303a'; c.fillRect(0, 0, W, H); c.fillStyle = '#f3e6c0'; c.font = 'bold 84px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('HOTEL KABUL  هوتل کابل', W / 2, H / 2 + 4); }), m = C.sign || (C.sign = new THREE.MeshStandardMaterial({ map: g, roughness: 0.7 }));
    ctBox(S, C.iron, x + 13.2, x + 13.5, Y + 42.6, Y + 46, z - 13.2, z + 13.2); ctQuad(S, m, [x + 13.55, Y + 42.7, z + 13], [x + 13.55, Y + 42.7, z - 13], [x + 13.55, Y + 45.9, z - 13], [x + 13.55, Y + 45.9, z + 13]); ctQuad(S, m, [x + 13.15, Y + 42.7, z - 13], [x + 13.15, Y + 42.7, z + 13], [x + 13.15, Y + 45.9, z + 13], [x + 13.15, Y + 45.9, z - 13]);
  },
  s(S, C, x, z, Y) {   // the square: a fountain and a monument
    ctBox(S, C.walk, x - 41, x + 34, Y - 0.2, Y + 0.14, z - 40, z + 40, 4); const ring = new THREE.CylinderGeometry(9, 9.3, 0.8, 32, 1, true); ring.translate(x, Y + 0.4, z); ctPut(S, ring, C.conc); const w = new THREE.CircleGeometry(8.8, 32); w.rotateX(-Math.PI / 2); w.translate(x, Y + 0.6, z); ctPut(S, w, C.water); ctCyl(S, C.white, 2.2, 1.7, 3, x, Y, z, 8); ctCyl(S, C.white, 1.1, 0.5, 13, x, Y + 3, z, 4); ctCyl(S, C.gold, 0.7, 0.05, 1.6, x, Y + 16, z, 8);
    ctSolid(x - 1.8, x + 1.8, z - 1.8, z + 1.8, Y - 1, Y + 15); for (const [a, b, c, d] of [[-9, 9, -9.2, -8.4], [-9, 9, 8.4, 9.2], [-9.2, -8.4, -9, 9], [8.4, 9.2, -9, 9]]) { const q = solid(x + a * 0.75, x + b * 0.75, z + c, z + d, Y - 1, Y + 0.8, 'sandbag'); q.low = 1; }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { ctBlock(S, C.conc, x + a * 26 - 5, x + a * 26 + 5, z + b * 26 - 2, z + b * 26 + 2, Y, 0.7); for (let q = -1; q <= 1; q++) ctBush(S, C, x + a * 26 + q * 3, z + b * 26, Y + 0.7); }
  },
  S(S, C, x, z, Y) {   // the palace: columns, a broad stair, a dome
    ctHouse(S, { x: x + 8, z, f: 1, bays: 23, dep: 22, fl: 4, mat: 'beige' }); const X = x - 7.5; ctBox(S, C.white, X - 0.5, X + 4.6, Y + 10.6, Y + 12.1, z - 17, z + 17, 3, true); for (let i = -4; i <= 4; i++) if (i) { ctCyl(S, C.white, 0.62, 0.52, 10.6, X + 0.6, Y, z + i * 3.9, 14); ctSolid(X, X + 1.2, z + i * 3.9 - 0.6, z + i * 3.9 + 0.6, Y - 1, Y + 10.6); }
    for (let i = 0; i < 1; i++) ctBox(S, C.white, X - 2.6, X + 4.5, Y - 0.3, Y + 0.12, z - 18, z + 18); const d = new THREE.SphereGeometry(7, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2); d.translate(x + 10, Y + 15.4, z); ctPut(S, d, C.tile); ctCyl(S, C.white, 7.4, 7.2, 3.5, x + 10, Y + 12, z, 28); ctCyl(S, C.gold, 0.2, 0.02, 3, x + 10, Y + 22.3, z, 8);
  },
  a(S, C, x, z, Y) {   // the mosque: a blue dome and four minarets
    ctBox(S, C.walk, x - 38, x + 38, Y - 0.2, Y + 0.12, z - 40, z + 40, 4); ctBlock(S, C.white, x - 17, x + 17, z - 17, z + 17, Y, 11, 5); ctBox(S, C.tile, x - 17.1, x + 17.1, Y + 9.4, Y + 10.3, z - 17.1, z + 17.1, 3, true); ctCyl(S, C.white, 10.6, 10.2, 5, x, Y + 11, z, 32); ctCyl(S, C.tile, 10.35, 10.35, 1, x, Y + 14.6, z, 32);
    const pts = [[10, 0], [10.9, 2], [10.8, 4.5], [9.4, 7.6], [6.4, 10.4], [3, 12.4], [0.6, 13.8], [0, 14.2]].map(([a, b]) => new THREE.Vector2(a, b)), d = new THREE.LatheGeometry(pts, 36); d.translate(x, Y + 16, z); ctPut(S, d, C.tile); ctCyl(S, C.gold, 0.25, 0.03, 4, x, Y + 30, z, 8);
    for (const f of [0, 1, 2, 3]) { const a = f * Math.PI / 2, s = Math.round(Math.sin(a)), c = Math.round(Math.cos(a)); for (let i = -2; i <= 2; i++) { const h = i ? 6 : 8.4, w = i ? 1.7 : 2.4, u = i * 6, q = 17.06, g = new THREE.Shape(); g.moveTo(-w, 0.1); g.lineTo(-w, h - w); g.quadraticCurveTo(-w * 0.9, h - w * 0.3, 0, h); g.quadraticCurveTo(w * 0.9, h - w * 0.3, w, h - w); g.lineTo(w, 0.1); for (const [k, m, o] of [[1.22, C.tile, 0], [1, i ? C.dark : C.wood, 0.03]]) { const e = new THREE.ShapeGeometry(g, 8); e.scale(k, k > 1 ? 1.06 : 1, 1); e.rotateY(a); e.translate(x + s * (q + o) + c * u, Y, z + c * (q + o) - s * u); ctPut(S, e, m); } } }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const mx = x + a * 27, mz = z + b * 27; ctCyl(S, C.white, 1.9, 1.3, 27, mx, Y, mz, 18); ctCyl(S, C.white, 1.5, 2.5, 1.2, mx, Y + 21, mz, 18); ctCyl(S, C.tile, 2.5, 2.5, 0.9, mx, Y + 22.2, mz, 18); ctCyl(S, C.tile, 1.6, 0.05, 4.5, mx, Y + 27, mz, 18); ctCyl(S, C.gold, 0.1, 0.02, 1.6, mx, Y + 31.2, mz, 6); ctSolid(mx - 1.6, mx + 1.6, mz - 1.6, mz + 1.6, Y - 1, Y + 27); }
  },
  b(S, C, x, z, Y) {   // the bazaar: rows of stalls under cloth
    ctBox(S, C.walk, x - 38, x + 38, Y - 0.2, Y + 0.1, z - 40, z + 40, 4); for (let r = -2; r <= 2; r++) for (let k = -4; k <= 4; k++) { if (!k || ctR() < 0.1) continue; const a = x + r * 14.5, b = z + k * 8.6, w = 2.6, d = 2.2; ctBox(S, C.wood, a - w, a + w, Y + 0.1, Y + 0.95, b - 0.6, b + 0.6, 2); solid(a - w, a + w, b - 0.6, b + 0.6, Y - 1, Y + 0.95, 'sandbag'); for (const e of [-1, 1]) for (const f of [-1, 1]) ctCyl(S, C.wood, 0.05, 0.05, f > 0 ? 2.7 : 2.2, a + e * w, Y, b + f * d * 0.8, 5); const m = ctP([C.cloth, C.red, C.blue, C.green, C.white]), y0 = Y + 2.2, y1 = Y + 2.7; for (const t of [0, 1]) { const q = [[a - w - 0.3, y1, b + d], [a + w + 0.3, y1, b + d], [a + w + 0.3, y0, b - d], [a - w - 0.3, y0, b - d]]; if (t) q.reverse(); ctQuad(S, m, ...q); } for (let i = 0; i < 7; i++) { const g = ctP([C.yellow, C.red, C.green, C.cloth]), u = a - w + 0.4 + i * 0.75; ctBox(S, g, u - 0.28, u + 0.28, Y + 0.95, Y + 1.05 + ctR() * 0.25, b - 0.45, b + 0.45); } }
    for (const s of [-1, 1]) ctHouse(S, { x, z: z + s * 42.5, f: s > 0 ? 3 : 2, bays: 9, dep: 8.6, fl: 2, mat: 'brick', shop: 1 });
  },
  p(S, C, x, z, Y) { for (const [a, b, c, d] of [[-1.5, 1.5, -44, 44], [-40, 40, -1.5, 1.5]]) ctBox(S, C.walk, x + a, x + b, Y - 0.2, Y + 0.1, z + c, z + d, 4); for (let i = 0; i < 60; i++) { const a = ctA(-38, 38), b = ctA(-40, 40); if (Math.abs(a) > 3 && Math.abs(b) > 3) TREES.push([x + a, z + b, ctR() < 0.6 ? 1 : 0]); } ctCyl(S, C.conc, 5, 5, 0.6, x, Y, z, 24); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ctCyl(S, C.white, 0.16, 0.14, 3.2, x + Math.cos(a) * 4, Y + 0.6, z + Math.sin(a) * 4, 8); } ctCyl(S, C.green, 5.2, 0.3, 2.2, x, Y + 3.8, z, 12); },
  c: ctSite,
};
function ctBush(S, C, x, z, y) { const g = new THREE.IcosahedronGeometry(1, 1); g.scale(1.2, 0.8, 0.9); g.translate(x, y + 0.4, z); ctPut(S, g, C.green); }
// the unfinished building: bare slabs on columns, open on all sides, a stair to the top and a tower crane beside it
function ctSite(S, C, x, z, Y) {
  const n = 8, X0 = x - 22, X1 = x + 8, Z0 = z - 24, Z1 = z + 24, sx = x - 20.4, m = z - 4, wa = z + 3, H = n * 3.3, F = 3.3, xs = [X0 + 0.4, x - 12, x - 2, X1 - 0.4], zs = [Z0 + 0.4, z - 14, z - 6.2, z + 5.4, z + 14, Z1 - 0.4], subs = [], add = (x0, x1, y0, y1, z0, z1) => subs.push({ x0, x1, z0, z1, y0: Y + y0, y1: Y + y1, kind: 'house' });
  const hole = [X0 + 0.6, X0 + 4.2, m - 1.6, wa]; ctBox(S, C.conc, X0 - 0.6, X1 + 0.6, Y - 0.4, Y + 0.12, Z0 - 0.6, Z1 + 0.6, 4);
  for (let k = 1; k <= n; k++) for (const [a, b, c, d] of [[X0, X1, Z0, hole[2]], [X0, X1, hole[3], Z1], [hole[1], X1, hole[2], hole[3]], [X0, hole[0], hole[2], hole[3]]]) { if (k === n && a > X0 + 1) continue; ctBox(S, C.conc, a, b, Y + k * F - 0.25, Y + k * F, c, d, 4, true); add(a, b, k * F - 0.25, k * F, c, d); }
  for (const a of xs) for (const b of zs) { const h = H + (ctR() < 0.5 ? 1.4 : 0); ctBox(S, C.conc, a - 0.3, a + 0.3, Y, Y + h, b - 0.3, b + 0.3); ctSolid(a - 0.3, a + 0.3, b - 0.3, b + 0.3, Y - 1, Y + h); if (h > H) for (const [e, f] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) ctCyl(S, C.iron, 0.02, 0.02, 1, a + e * 0.2, Y + h, b + f * 0.2, 4); }
  for (let k = 0; k < n; k++) {   // the stair: up along x0, back beside it
    const y = k * F, h = F / 2, a = hole[0], c = (hole[0] + hole[1]) / 2, b = hole[1], N = 10, st = (wa - m) / N; ctBox(S, C.conc, a, b, Y + y + h - 0.2, Y + y + h, m - 1.6, m, 3, true); add(a, b, y + h - 0.2, y + h, m - 1.6, m); ctBox(S, C.wall, c - 0.08, c + 0.08, Y + y, Y + y + F, m, wa); add(c - 0.08, c + 0.08, y, y + F, m, wa);
    for (let i = 0; i < N; i++) { ctBox(S, C.conc, a, c - 0.08, Y + y + i * h / N - 0.14, Y + y + (i + 1) * h / N, wa - (i + 1) * st, wa - i * st, 3, true); ctBox(S, C.conc, c + 0.08, b, Y + y + h + i * h / N - 0.14, Y + y + h + (i + 1) * h / N, m + i * st, m + (i + 1) * st, 3, true); }
    for (let i = 0; i < 5; i++) if (ctR() < 0.75) { const u = ctA(X0 + 6, X1 - 3), v = ctP([Z0 + 0.3, Z1 - 0.5, z - 14, z + 14]), w = ctA(2, 5); ctBox(S, C.brick, u - w / 2, u + w / 2, Y + y + (k ? 0 : 0.12), Y + y + ctA(0.9, 1.3), v, v + 0.25, 12); add(u - w / 2, u + w / 2, y, y + 1.1, v, v + 0.25); }   // the first rows of brick: cover
  }
  const O = { b: { x0: X0, x1: X1, z0: Z0, z1: Z1, y0: Y - 1, y1: Y + H + 1, kind: 'house' }, subs, site: 1, ref: null, x, z, N: null, on: null, men: -9 }; CT.O.push(O); CT.H.push({ L: [O], b: O.b }); O.ref = BLD[BLD.length - 1];
  CT.F.push({ O, x0: X0, x1: X1, z0: Z0, z1: Z1, fl: (px, pz, y) => { let r = Y + 0.12; const c = h => { h += Y; if (h <= y + 0.55 && h > r) r = h; }; if (px > hole[0] && px < hole[1] && pz > hole[2] && pz < hole[3]) { const t = clamp((wa - pz) / (wa - m), 0, 1), h = F / 2; for (let k = 0; k < n; k++) c(k * F + (pz <= m ? h : px < (hole[0] + hole[1]) / 2 ? h * t : F - h * t)); if (pz > wa - 0.4) for (let k = 1; k <= n; k++) c(k * F); } else for (let k = 1; k <= n; k++) c(k * F); return r; } });
  // the crane
  const cx = x + 24, cz = z, top = 46; for (const a of [-1, 1]) for (const b of [-1, 1]) ctBox(S, C.yellow, cx + a * 0.8 - 0.09, cx + a * 0.8 + 0.09, Y, Y + top, cz + b * 0.8 - 0.09, cz + b * 0.8 + 0.09); for (let y = 0; y < top; y += 1.6) for (const s of [-1, 1]) { ctBox(S, C.yellow, cx - 0.8, cx + 0.8, Y + y, Y + y + 0.09, cz + s * 0.8 - 0.04, cz + s * 0.8 + 0.04, 3, true); ctBox(S, C.yellow, cx + s * 0.8 - 0.04, cx + s * 0.8 + 0.04, Y + y + 0.8, Y + y + 0.89, cz - 0.8, cz + 0.8, 3, true); }
  ctBox(S, C.conc, cx - 2.6, cx + 2.6, Y - 0.3, Y + 0.9, cz - 2.6, cz + 2.6); ctSolid(cx - 2.6, cx + 2.6, cz - 2.6, cz + 2.6, Y - 1, Y + 0.9); ctSolid(cx - 0.9, cx + 0.9, cz - 0.9, cz + 0.9, Y - 1, Y + top); ctBox(S, C.white, cx - 0.9, cx + 0.9, Y + top, Y + top + 2.2, cz + 0.9, cz + 2.5, 3, true);
  for (const s of [-1, 1]) ctBox(S, C.yellow, cx - 38, cx + 13, Y + top + 0.6, Y + top + 0.75, cz + s * 0.6 - 0.07, cz + s * 0.6 + 0.07, 3, true); ctBox(S, C.yellow, cx - 38, cx + 13, Y + top + 1.7, Y + top + 1.83, cz - 0.07, cz + 0.07, 3, true); for (let u = -37; u < 13; u += 1.7) ctBox(S, C.yellow, cx + u, cx + u + 0.07, Y + top + 0.7, Y + top + 1.8, cz - 0.6, cz + 0.6, 3, true); ctBox(S, C.conc, cx + 9.5, cx + 12.8, Y + top - 1.4, Y + top + 0.6, cz - 0.8, cz + 0.8, 3, true); ctBox(S, C.iron, cx - 25.03, cx - 24.97, Y + 31, Y + top + 0.6, cz - 0.03, cz + 0.03); ctBox(S, C.conc, cx - 27.5, cx - 22.5, Y + 30, Y + 30.25, cz - 1.5, cz + 1.5, 3, true);
  for (let i = 0; i < 3; i++) ctBlock(S, C.conc, x + 14, x + 20, z + 22 + i * 4, z + 24.4 + i * 4, Y, 0.9 + (i % 2) * 0.5);
}

// ---- which half of an entrance is drawn; the lights in the windows after dark ----
function ctMake(P) {
  const O = P.O; if (P.k < O.n) { ctOpen(O.Mk.o, O.Mk.q, P); return; }
  const g = O.N = new THREE.Group(); for (const [m, q] of P.near) { const o = new THREE.Mesh(ctGeo(q), m); o.castShadow = o.receiveShadow = true; g.add(o); } g.visible = false; O.t = CT.n; WORLD.group.add(g); CT.N.push(O); CT.mk = null;
}
function ctShow(O, on) {   // the near walls instead of the painted front, or back
  O.on = on; if (O.N) O.N.visible = on; const g = CT.fm.get(O.mat).geometry.attributes.position, A = g.array, p = O.fp, gone = ctGone(O), Y = CT.y; for (let i = 0; i < p.length; i += 3) { A[O.f0 + i] = p[i]; A[O.f0 + i + 1] = on ? Y - 6 : gone ? Math.min(p[i + 1], Y + 0.3) : p[i + 1]; A[O.f0 + i + 2] = p[i + 2]; } g.needsUpdate = true;
}
const ctNight = () => CYC.on ? smooth(0.06, -0.1, -Math.cos(CYC.p * Math.PI * 2) * 0.92 + 0.28) : MAP && MAP.night ? 1 : 0;
{ const f = lodStep; lodStep = function () {
  f(); if (!CT.on) return; if (CT.mk) ctMake(CT.mk); if (CT.n++ % 5) return; const c = camera.position, z = Math.tan(camera.fov * Math.PI / 360) / 0.7;
  // nearby, and where men sit at the windows: real walls; one entrance is built at a time, a slice in a frame
  let best = null, bd = 1e9; for (const O of CT.O) {
    if (O.site) continue; const d = Math.hypot(c.x - O.x, c.z - O.z) * z, g = ctGone(O), want = !g && (d < (O.on ? 74 : 66) || GAME.t - O.men < 3 && GAME.t >= O.men && d < 300);
    if (want && O.N) { O.t = CT.n; if (!O.on) ctShow(O, true); } else if (O.on && !want) ctShow(O, false); if (!O.N && !g && (want || d < 95) && d < bd) { bd = d; best = O; }
  }
  if (CT.mk && ctGone(CT.mk.O)) CT.mk = null; if (!CT.mk && best) CT.mk = { O: best, near: ctSet(), k: 0 };
  if (CT.N.length > 44) { let o = null; for (const O of CT.N) if (!O.on && (!o || O.t < o.t)) o = O; if (o) { WORLD.group.remove(o.N); for (const m of o.N.children) m.geometry.dispose(); o.N = null; CT.N.splice(CT.N.indexOf(o), 1); } }
  const n = ctNight() * (MISSION && MISSION.nk && MISSION.nk.booms ? 0 : 0.85); if (CTM) for (const m of CT.lit) m.emissiveIntensity = n;
}; }

// ---- streets for the computer's soldiers and drivers: along the street, round the corner, into the yard from its open end ----
const ctOver = (ax, az, bx, bz) => { const X = CT.hx + 6, Z = CT.hz + 6; let t0 = 0, t1 = 1; for (const [o, d, h] of [[ax - CT.x, bx - ax, X], [az - CT.z, bz - az, Z]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(o) > h) return false; continue; } let a = (-h - o) / d, c = (h - o) / d; if (a > c) [a, c] = [c, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, c); } return t0 < t1; };
const ctNear = (L, v) => { let b = L[0]; for (const q of L) if (Math.abs(q - v) < Math.abs(b - v)) b = q; return b; };
function ctWay(px, pz, tx, tz, off = 0) {   // null: straight on
  if (!CT.on || Math.hypot(tx - px, tz - pz) < 14 || !ctOver(px, pz, tx, tz)) return null;
  const x = px - CT.x, z = pz - CT.z, X = CT.hx, Z = CT.hz, gx = clamp(tx - CT.x, -X, X), gz = clamp(tz - CT.z, -Z, Z), at = (a, b) => ({ x: CT.x + a, z: CT.z + b });
  const nx = ctNear(CT.xs, x), nz = ctNear(CT.zs, z), out = Math.abs(x) > X + 4 || Math.abs(z) > Z + 4, tnx = ctNear(CT.xs, gx), tnz = ctNear(CT.zs, gz), onT = Math.abs(gx - tnx) < 10;
  if (out) { if (Math.abs(z) > Z + 4) return at(nx + off, Math.sign(z) * Z); return at(Math.sign(x) * X, nz + off); }
  const inX = Math.abs(x - nx) < 9, inZ = Math.abs(z - nz) < 8;
  if (!inX && !inZ) { const bi = Math.floor((x + 330) / 110), bj = Math.floor((z + 385) / 110); if (Math.floor((gx + 330) / 110) === bi && Math.floor((gz + 385) / 110) === bj) return null; const zz = CT.zs[clamp(bj + (gz > z ? 1 : 0), 0, 7)]; return at(x, zz + off); }   // out of the yard by its open end
  if (onT) { if (inX && nx === tnx) return null; if (inZ) return at(tnx + off, nz + off); return at(nx + off, nz + off); }   // the target is in a street that runs north and south
  if (inZ && (nz === tnz || Math.abs(gz - nz) < 58)) { if (Math.abs(x - gx) > 4) return at(gx, nz + off); return null; }
  if (inX) { const e = gz > z ? tnz - (tnz > gz ? 110 : 0) : tnz + (tnz < gz ? 110 : 0), zz = clamp(e, -385, 385); if (Math.abs(z - zz) < 6) return at(gx, zz + off); return at(nx + off, zz + off); }
  return at(nx + off, nz + off);
}
{ const f = walkTo; walkTo = function (u, tx, tz, s, dt) { const w = CT.on ? ctWay(u.pos.x, u.pos.z, tx, tz, (u.ctO ??= rand(-4, 4))) : null; if (!w) return f(u, tx, tz, s, dt); f(u, w.x, w.z, s, dt); return false; }; }
{ const f = avoidHeading; avoidHeading = function (u, want, d, dt) { if (CT.on) { const w = ctWay(u.pos.x, u.pos.z, u.pos.x - Math.sin(want) * d, u.pos.z - Math.cos(want) * d); if (w) { const dx = w.x - u.pos.x, dz = w.z - u.pos.z; want = Math.atan2(-dx, -dz); d = Math.hypot(dx, dz); } } return f(u, want, d, dt); }; }

// ---- asphalt: no grass, no digging, no craters ----
function ctPave(x, z, m = 0) {
  if (!CT.on) return false; const a = x - CT.x, b = z - CT.z; if (Math.abs(a) > CT.hx + 6 || Math.abs(b) > CT.hz + 6) return false; const nx = ctNear(CT.xs, a), nz = ctNear(CT.zs, b); if (Math.abs(a - nx) < (nx ? 8 : 12) + m || Math.abs(b - nz) < 8 + m) return true;
  const t = CT_PLAN[clamp(Math.floor((b + 385) / 110), 0, 6)][clamp(Math.floor((a + 330) / 110), 0, 5)]; if (t === 'm' && Math.abs(((a + 330) % 110 + 110) % 110 - 55) < 1.6 + m) return true; return 'sSab'.includes(t);
}
{ const f = grCell; grCell = function (L, ix, iz) { return CT.on && ctPave((ix + 0.5) * L.cell, (iz + 0.5) * L.cell) ? null : f(L, ix, iz); }; }
{ const f = digCheck; digCheck = function (k, x, z, yaw) { return ctPave(x, z, 1) ? 'digRoad' : f(k, x, z, yaw); }; }
{ const f = natOaks; natOaks = function (...a) { return f(...a).filter(t => !CT.on || Math.abs(t[0] - CT.x) > CT.hx + 12 || Math.abs(t[1] - CT.z) > CT.hz + 12); }; }
{ const f = buildMap; buildMap = function (id) {
  if (MAP && MAP.id === id) return f(id); CT.on = false; CT.O.length = CT.F.length = CT.H.length = CT.N.length = 0; CT.mk = null; CT.G = []; f(id); if (!CT.on) return;
  for (const Q of MAP.quarters || []) for (const s of PLACES[Q.id].spots) for (let k = 0; k < 30; k++) { _v3.set(s.x, CT.y, s.z); if (!collideCircle(_v3, 0.7)) break; const a = ctR() * 6.28, r = ctR() * PLACES[Q.id].r; s.x = PLACES[Q.id].x + Math.cos(a) * r; s.z = PLACES[Q.id].z + Math.sin(a) * r; }
}; }

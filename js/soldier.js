'use strict';
// ======================= SOLDIERS, CLOSE UP =======================
// The near model of every man on foot, built over the joints of models.js: one smooth skin per limb with creases in the
// cloth, a face with eyes, a 6B2 vest and a chest rig with magazines, laced boots grey with dust; for the mujahideen a long
// shirt in folds, a waistcoat, a pakol or a turban. The far model (from 28 m) stays the plain one, so a crowd costs the same.
const SD = { cv: {} };
const sdA = (a, b) => a + (b - a) * Math.random(), sdP = a => a[Math.floor(Math.random() * a.length)];
const sdN = (a, b, c) => (Math.sin(a * 1.31 + b * 0.7 + 1.7 * Math.sin(c * 0.9 + a * 0.4)) + Math.sin(b * 1.9 - c * 1.27 + 1.3 * Math.sin(a * 0.8 - b))) / 2;
// ---- camouflage with ragged blotches, faded by the sun ----
camoCanvas = function (id) {
  const C = CAMO[id], N = 512, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); let s = id.length * 977 + id.charCodeAt(0) * 31; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  x.fillStyle = C.base; x.fillRect(0, 0, N, N); const soft = C.spots.length < 2 && !C.leaf;
  const blot = (px, py, R, k) => { const w = Array.from({ length: 14 }, () => 0.5 + r() * 0.9), a = r() * 3; for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { if (px + ox < -R * 2 || px + ox > N + R * 2 || py + oy < -R * 2 || py + oy > N + R * 2) continue; x.beginPath(); for (let i = 0; i <= 14; i++) { const q = i / 14 * 6.283, m = R * w[i % 14], u = Math.cos(q) * m * 1.35, v = Math.sin(q) * m * 0.75; x.lineTo(px + ox + u * Math.cos(a * 0.3) - v * Math.sin(a * 0.3), py + oy + u * Math.sin(a * 0.3) + v * Math.cos(a * 0.3)); } x.closePath(); x.fill(); } };
  for (const k of C.spots) for (let i = 0, n = C.leaf ? 210 : soft ? 26 : 30; i < n; i++) { x.fillStyle = k; x.globalAlpha = soft ? 0.35 : 1; blot(r() * N, r() * N, C.leaf ? 8 + r() * 12 : 20 + r() * 34); } x.globalAlpha = 1;
  for (let i = 0; i < 60; i++) { const px = r() * N, py = r() * N, R = 30 + r() * 80, g = x.createRadialGradient(px, py, 0, px, py, R), l = r() < 0.6; g.addColorStop(0, l ? 'rgba(214,194,150,.13)' : 'rgba(40,32,20,.11)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - R, py - R, R * 2, R * 2); }
  for (let i = 0; i < 5000; i++) { x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.05)'; x.fillRect(r() * N, r() * N, 2, 2); } return c;
};
// the same cloth with shading in the vertices
function sdCloth(id, still = false) {   // still: stretched over a helmet, it does not move
  const ky = id + (still ? '!' : ''); if (SD.cv[ky]) return SD.cv[ky]; const b = camoMat(id), m = new THREE.MeshStandardMaterial({ map: b.map, roughness: 0.95, vertexColors: true }); m.userData.still = still; return SD.cv[ky] = surf(m, 'cloth');
}
SD.skin = surf(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }), 'skin'); SD.eye = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12 });
const sdLin = h => { const c = new THREE.Color(h).convertSRGBToLinear(); return [c.r, c.g, c.b]; };

// ---- bricks ----
const sdGeo = (P, U, C, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
// a closed skin through rings [y, rx, rz, cx, cz], from the top down; o.f(a, y) pushes it out, o.c(a, y) shades it, o.gap leaves the front open
function sdLoft(K, o = {}) {
  const n = o.seg || 14, st = o.step || 0.03, rows = []; for (let i = 0; i < K.length - 1; i++) { const m = Math.max(1, Math.round(Math.abs(K[i + 1][0] - K[i][0]) / st)); for (let j = 0; j < m; j++) { const t = j / m, p = K[Math.max(0, i - 1)], a = K[i], b = K[i + 1], q = K[Math.min(K.length - 1, i + 2)]; rows.push([0, 1, 2, 3, 4].map(k => { const A = a[k] || 0, B = b[k] || 0, P = p[k] || 0, Q = q[k] || 0; return k ? A + (B - A) * t + (t * (1 - t)) * ((1 - t) * ((B - P) / 2 - (B - A)) - t * ((Q - A) / 2 - (B - A))) * 0.8 : A + (B - A) * t; })); } } rows.push([0, 1, 2, 3, 4].map(k => K[K.length - 1][k] || 0));
  const P = [], U = [], C = [], I = [], g0 = o.gap ? o.gap / 2 : 0, pw = o.pw || 1;
  for (const [y, rx, rz, cx, cz] of rows) for (let i = 0; i <= n; i++) { const a = g0 + (6.28318 - 2 * g0) * i / n, s = Math.sin(a), c = Math.cos(a), e = 1 / (Math.abs(s) ** (2 / pw) + Math.abs(c) ** (2 / pw)) ** (pw / 2), d = o.f ? o.f(a, y) : 0, q = o.c ? o.c(a, y) : 1; P.push(cx + s * e * (rx + d), y + (o.yf ? o.yf(a, y) : 0), cz - c * e * (rz + d)); U.push(a * Math.max(rx, 0.05) / 0.62, y / 0.62); Array.isArray(q) ? C.push(...q) : C.push(q, q, q); }
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n; i++) { const a = r * (n + 1) + i, b = a + 1, d = a + n + 1, e = d + 1; I.push(a, b, d, b, e, d); }
  const g = sdGeo(P, U, C, I); if (!o.gap) { const N = g.attributes.normal; for (let r = 0; r < rows.length; r++) { const a = r * (n + 1), b = a + n, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } } return g;
}
// a box with round edges, sewn or cast
function sdBox(w, h, d, r, puff = 0) {
  const small = Math.max(w, h, d) < 0.06, thin = Math.min(w, h, d) < 0.03 && !puff, q3 = v => small ? 2 : v < 0.03 && thin ? 2 : 3, g = new THREE.BoxGeometry(w, h, d, q3(w), q3(h), q3(d)), p = g.attributes.position, n = g.attributes.normal, C = [], H = [w / 2, h / 2, d / 2]; r = Math.min(r, ...H);
  for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], q = v.map((e, k) => Math.abs(Math.abs(e) - H[k]) < 1e-5 ? e : Math.abs(e) < 1e-5 ? 0 : Math.sign(e) * (H[k] - r)), c = q.map((e, k) => clamp(e, r - H[k], H[k] - r)), D = q.map((e, k) => e - c[k]), l = Math.hypot(...D) || 1, m = D.map(e => e / l), edge = D.filter(e => Math.abs(e) > 1e-5).length; p.setXYZ(i, c[0] + m[0] * r, c[1] + m[1] * r, c[2] + m[2] * r); n.setXYZ(i, ...m); const s = (edge > 1 ? 1.1 : 0.96) * (0.9 + 0.12 * q[1] / H[1]); C.push(s, s, s); }
  if (puff) { for (let i = 0; i < p.count; i++) { const k = (1 - (p.getX(i) / H[0]) ** 2) * (1 - (p.getY(i) / H[1]) ** 2); p.setZ(i, p.getZ(i) + Math.sign(p.getZ(i)) * k * puff); } } g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
// a strap laid through points, facing out from the axis of the body
function sdStrap(par, pts, w, mat, cz = 0) {
  const P = [], U = [], C = [], I = []; let run = 0; for (let i = 0; i < pts.length; i++) {
    const a = V3(...pts[Math.max(0, i - 1)]), b = V3(...pts[Math.min(pts.length - 1, i + 1)]), p = V3(...pts[i]), t = b.sub(a).normalize(), out = p[3] ? V3(...p[3]) : V3(p.x, p.y > 0.55 ? (p.y - 0.5) * 3 : 0, p.z - cz).normalize(), s = V3().crossVectors(t, out).normalize(), o = V3().crossVectors(s, t).normalize(); if (i) run += p.distanceTo(V3(...pts[i - 1]));
    for (const [u, v] of [[-0.5, 0], [-0.5, 1], [0.5, 1], [0.5, 0]]) { const q = p.clone().addScaledVector(s, u * w).addScaledVector(o, v * 0.007); P.push(q.x, q.y, q.z); U.push(u * w * 4, run * 4); const k = v ? 1 : 0.6; C.push(k, k, k); }
  }
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j, b = a + 1, d = a + 4, e = d + 1; I.push(a, b, d, b, e, d); } const g = sdGeo(P, U, C, I);
  { const n = g.attributes.normal, p = V3(P[3], P[4], P[5]).sub(V3(P[0], P[1], P[2])); if (n.getX(1) * p.x + n.getY(1) * p.y + n.getZ(1) * p.z < 0) { I.reverse(); g.setIndex(I); g.computeVertexNormals(); } } return part(par, g, mat);
}

// ---- the head: everything is measured in parts of its height, HD (chin 0, crown 1); hy() turns that into the joint's own y ----
const HD = 0.244, hy = v => (v - 0.5) * HD, HF = { ex: 0.134 * HD, eye: hy(0.5), brow: hy(0.556), tip: hy(0.33), nose: 0.083 * HD, lip: hy(0.21), mouth: 0.11 * HD };
// the drawing of a face: brows, lips, wrinkles, stubble and pores, multiplied over the skin; laid on from the front
const SD_FX = 0.085, SD_FY = 0.055, SD_FH = 0.185;
function sdFace(muj, k) {
  const id = (muj ? 'm' : 's') + k; SD.face = SD.face || {}; if (SD.face[id]) return SD.face[id];
  const W = 640, H = 696, q = W / (2 * SD_FX), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), R = Math.random, X = v => (v + SD_FX) * q, Y = v => (SD_FY - v) * H / SD_FH; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.lineCap = 'round';
  const soft = (a, b, rx, ry, col) => { x.save(); x.translate(X(a), Y(b)); x.scale(rx * q, ry * q); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, col + ')'); g.addColorStop(0.5, col.replace(/,([^,]*)$/, (m, v) => ',' + v * 0.42) + ')'); g.addColorStop(1, col.replace(/,[^,]*$/, ',0') + ')'); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); };
  const line = (P, w, col) => { x.strokeStyle = col; x.lineWidth = w * q; x.beginPath(); x.moveTo(X(P[0][0]), Y(P[0][1])); x.quadraticCurveTo(X(P[1][0]), Y(P[1][1]), X(P[2][0]), Y(P[2][1])); x.stroke(); };
  const blur = (px, f) => { x.filter = `blur(${px}px)`; f(); x.filter = 'none'; }, { ex, brow, lip: L, mouth: M, nose: N } = HF, nb = hy(0.29);
  for (let i = 0; i < 110; i++) soft((R() - 0.5) * 0.16, SD_FY - R() * SD_FH, 0.006 + R() * 0.016, 0.006 + R() * 0.016, ['rgba(150,70,50,.08', 'rgba(110,80,50,.08', 'rgba(255,240,220,.1'][i % 3]);
  for (let i = 0; i < 20000; i++) { x.fillStyle = R() < 0.55 ? 'rgba(100,56,40,.08)' : 'rgba(255,255,255,.1)'; const e = 0.8 + R() * 1.1; x.fillRect(R() * W, R() * H, e, e); }
  for (let i = 0; i < (muj ? 5 : 12); i++) soft((R() - 0.5) * 0.12, 0.03 - R() * 0.1, 0.0009, 0.0009, 'rgba(90,46,28,.45');
  const hair = muj ? '20,14,10' : ['58,40,24', '80,58,36', '34,25,18'][k % 3], age = muj ? 0.6 : 0.1 + 0.09 * (k % 3);
  // the shade of the forehead under a hat, of the sockets, the nose and the lower lip
  { const g = x.createLinearGradient(0, 0, 0, Y(hy(0.62))); g.addColorStop(0, 'rgba(84,50,36,0)'); g.addColorStop(0.4, 'rgba(84,50,36,.1)'); g.addColorStop(1, 'rgba(84,50,36,0)'); x.fillStyle = g; x.fillRect(0, 0, W, Y(hy(0.62))); }
  soft(0, nb - 0.004, 0.026, 0.008, 'rgba(92,46,36,.42'); soft(0, L - 0.0172, 0.02, 0.005, 'rgba(92,48,36,.42'); soft(0, HF.tip + 0.002, 0.014, 0.014, 'rgba(184,84,62,.13');
  for (const s of [-1, 1]) {
    soft(s * ex, 0.007, 0.022, 0.012, 'rgba(110,62,46,.26'); soft(s * (ex - 0.017), 0.002, 0.007, 0.01, 'rgba(100,54,42,.28'); soft(s * ex, -0.0115, 0.017, 0.005, 'rgba(96,56,56,.26'); soft(s * 0.05, -0.024, 0.024, 0.016, 'rgba(188,84,62,.13'); soft(s * 0.056, -0.054, 0.02, 0.026, 'rgba(120,76,56,.1');
    blur(2, () => { line([[s * (ex - 0.0135), 0.0062], [s * ex, 0.0118], [s * (ex + 0.0155), 0.0052]], 0.0012, 'rgba(74,38,28,.5)'); line([[s * (ex - 0.013), -0.0085], [s * ex, -0.0145], [s * (ex + 0.013), -0.0095]], 0.0014, `rgba(110,62,50,${0.3 * age})`); });
    blur(5, () => line([[s * (N - 0.003), -0.044], [s * 0.0335, -0.052], [s * 0.039, -0.068]], 0.0024, `rgba(104,56,42,${0.46 * age})`));   // the fold beside the mouth
    blur(1.6, () => { for (let i = 0; i < 3; i++) line([[s * (ex + 0.0165), 0.003 - i * 0.004], [s * (ex + 0.0205), 0.0025 - i * 0.005], [s * (ex + 0.025), 0.0035 - i * 0.0062]], 0.0006, `rgba(90,46,34,${0.34 * age})`); });
    for (let i = 0; i < 560; i++) {   // brows: nearly straight, a little lower at the nose
      const t = R() ** 0.9, a = 0.011 + t * 0.039, b = brow - 0.0022 + 0.0046 * Math.min(1, t / 0.68) - 0.0055 * Math.max(0, (t - 0.68) / 0.32) + (R() - 0.5) * 0.0068 * (1 - t * 0.55), an = 0.75 - t * 0.9, l = 0.0032 + R() * 0.002; line([[s * a, b], [s * (a + Math.cos(an) * l * 0.5), b + Math.sin(an) * l * 0.5], [s * (a + Math.cos(an - 0.3) * l), b + Math.sin(an - 0.3) * l * 0.8]], 0.0004, `rgba(${hair},${0.24 + R() * 0.32})`);
    }
    soft(s * 0.0078, nb - 0.0006, 0.005, 0.0027, 'rgba(40,16,10,.85'); soft(s * (N - 0.0045), HF.tip - 0.002, 0.004, 0.007, 'rgba(110,56,42,.34');
  }
  blur(2.4, () => { for (let i = 0; i < 2; i++) line([[-0.036, 0.034 + i * 0.0075], [0, 0.036 + i * 0.0075], [0.036, 0.034 + i * 0.0075]], 0.001, `rgba(100,54,40,${0.36 * age})`); for (const s of [-1, 1]) line([[s * 0.005, 0.0215], [s * 0.006, 0.0165], [s * 0.005, 0.0115]], 0.0009, `rgba(100,54,40,${0.45 * age})`); });
  // the lips: soft edges, darker above, a fine uneven parting
  blur(2.2, () => {
    x.fillStyle = 'rgba(150,78,68,.4)'; x.beginPath(); x.moveTo(X(-M), Y(L)); x.quadraticCurveTo(X(-M * 0.5), Y(L + 0.0052), X(-0.0045), Y(L + 0.0066)); x.quadraticCurveTo(X(0), Y(L + 0.005), X(0.0045), Y(L + 0.0066)); x.quadraticCurveTo(X(M * 0.5), Y(L + 0.0052), X(M), Y(L)); x.quadraticCurveTo(X(0), Y(L - 0.0012), X(-M), Y(L)); x.fill();
    x.fillStyle = 'rgba(172,94,82,.32)'; x.beginPath(); x.moveTo(X(-M * 0.94), Y(L)); x.quadraticCurveTo(X(0), Y(L - 0.018), X(M * 0.94), Y(L)); x.quadraticCurveTo(X(0), Y(L - 0.0012), X(-M * 0.94), Y(L)); x.fill();
  });
  for (let i = 0; i < 56; i++) { const a = (R() - 0.5) * M * 1.6; line([[a, L - 0.001], [a * 1.02, L - 0.0035], [a * 1.05, L - 0.001 - 0.0065 * (1 - (a / M) ** 2)]], 0.0003, 'rgba(110,48,42,.16)'); }
  blur(1.1, () => { for (const s of [-1, 1]) line([[s * M, L - 0.0003], [s * M * 0.5, L + 0.0009], [0, L - 0.0004]], 0.001, 'rgba(60,24,18,.8)'); });
  for (const s of [-1, 1]) soft(s * (M + 0.001), L - 0.0003, 0.0045, 0.0038, 'rgba(90,42,32,.42'); soft(0, L + 0.0125, 0.004, 0.006, 'rgba(120,66,50,.24');
  // hair on the face: a black beard, or stubble by degrees and now and then a soldier's moustache (4)
  const jawl = A => L + 0.016 - 0.5 * Math.max(0, 0.062 - A), hairs = (n, w, l, al) => { for (let i = 0; i < n; i++) { const a = (R() - 0.5) * 0.158, b = nb - 0.004 - R() * 0.076, A = Math.abs(a), mus = A < M + 0.003 && b > L + 0.0052 && b < L + 0.0165 - 0.16 * A; if (A < M - 0.002 && b < L + 0.0055 && b > L - 0.0088 || !mus && b > jawl(A) || R() < (A - 0.048) / 0.022) continue; line([[a, b], [a * 1.02, b - l * 0.5], [a * 1.04 + (R() - 0.5) * 0.002, b - l]], w, `rgba(${hair},${al})`); } };
  if (muj) hairs(15000, 0.0004, 0.006, 0.4); else if (k % 5) { const n = Math.min(3, k % 5); soft(0, L - 0.03, 0.066, 0.026, `rgba(70,62,56,${0.09 * n}`); hairs(11000, 0.00024, 0.0016, 0.1 + 0.09 * n); }
  if (!muj && k % 5 === 4) for (let i = 0; i < 1700; i++) { const a = (R() - 0.5) * 2 * (M + 0.002), A = Math.abs(a), b = L + 0.0045 + R() * (0.0125 - 0.15 * A), s = Math.sign(a); line([[a, b], [a + s * 0.0012, b - 0.002], [a + s * 0.0022, b - 0.0045]], 0.0004, `rgba(${hair},.5)`); }
  x.lineCap = 'butt'; x.strokeStyle = '#fff'; blur(6, () => { x.lineWidth = 26; x.strokeRect(0, 0, W, H); }); x.lineWidth = 6; x.strokeRect(0, 0, W, H); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
  return SD.face[id] = surf(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.65, metalness: 0 }), 'skin');
}
// four eyes on one picture: brown, blue-grey, hazel, green; laid on from the front
const SD_IR = 0.0056;   // the radius of the iris
function sdEyes() {
  if (SD.eyeM) return SD.eyeM; const N = 128, c = document.createElement('canvas'); c.width = N * 4; c.height = N; const x = c.getContext('2d');
  [['#2e1b0f', '#5c3820'], ['#454f55', '#7f8b90'], ['#443420', '#765c36'], ['#3e4a34', '#6f7a54']].forEach(([a, b], i) => {
    const X = i * N + N / 2, Y = N / 2; x.save(); x.beginPath(); x.rect(i * N, 0, N, N); x.clip(); let g = x.createRadialGradient(X, Y, 10, X, Y, N / 2); g.addColorStop(0, '#b9afa3'); g.addColorStop(0.6, '#a89a8d'); g.addColorStop(1, '#7c564c'); x.fillStyle = g; x.fillRect(i * N, 0, N, N);
    x.strokeStyle = 'rgba(150,50,40,.2)'; x.lineWidth = 0.8; for (let k = 0; k < 14; k++) { const s = k % 2 ? 1 : -1, y = Y + (Math.random() - 0.5) * 34; x.beginPath(); x.moveTo(X + s * 62, y); x.quadraticCurveTo(X + s * 48, y + (Math.random() - 0.5) * 12, X + s * 36, y + (Math.random() - 0.5) * 9); x.stroke(); }
    const r = SD_IR / 0.0145 * 64; g = x.createRadialGradient(X, Y, 7, X, Y, r + 1); g.addColorStop(0, b); g.addColorStop(0.7, a); g.addColorStop(0.92, '#15110d'); g.addColorStop(1, 'rgba(30,24,20,0)'); x.fillStyle = g; x.beginPath(); x.arc(X, Y, r + 1, 0, 7); x.fill();
    for (let k = 0; k < 60; k++) { const q = Math.random() * 6.283; x.strokeStyle = k % 2 ? 'rgba(0,0,0,.2)' : 'rgba(255,235,200,.14)'; x.beginPath(); x.moveTo(X + Math.cos(q) * 10, Y + Math.sin(q) * 10); x.lineTo(X + Math.cos(q) * 21, Y + Math.sin(q) * 21); x.stroke(); }
    x.fillStyle = '#050404'; x.beginPath(); x.arc(X, Y, 10, 0, 7); x.fill(); g = x.createLinearGradient(0, Y - 30, 0, Y + 8); g.addColorStop(0, 'rgba(26,12,8,.9)'); g.addColorStop(0.5, 'rgba(26,12,8,.5)'); g.addColorStop(1, 'rgba(26,12,8,0)'); x.fillStyle = g; x.fillRect(i * N, 0, N, N); x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.arc(X - 7, Y - 5, 2.3, 0, 7); x.fill(); x.restore();
  });
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return SD.eyeM = new THREE.MeshStandardMaterial({ map: t, roughness: 0.1, metalness: 0 });
}
// an eyelid: a piece of a shell over the eyeball from the almond edge up (or down) to the socket, with a dark lash line.
// The upper one covers the top 18% of the iris: no white over it
function sdLid(up, s, cl) {
  const P = [], U = [], C = [], I = [], n = 14, m = 6, ex = 0.0163, ey = 0.0129, W = 0.0142, hi = SD_IR * 0.56, lo = SD_IR * 0.74; for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, x = t * W, e = (up ? hi * (1 - Math.abs(t + s * 0.1) ** 2.6) : -lo * (1 - Math.abs(t - s * 0.08) ** 2.1)) + s * t * 0.0008, far = (up ? 1 : -1) * ey * Math.sqrt(Math.max(0.02, 1 - (x / ex) ** 2)) * 0.98;
    for (let j = 0; j <= m; j++) { const v = Math.max(0, j - 1) / (m - 1), y = lerp(e, far, v), z = -ey * Math.sqrt(Math.max(0, 1 - (x / ex) ** 2 - (y / ey) ** 2)) - (up && j === 1 ? 0.0006 : 0), k = j ? 1 : 0.9; P.push(x * k, y * (j ? 1 : 0.985), z * k); U.push(0, 1); const q = j === 0 ? 0.08 : j === 1 ? up ? 0.26 : 0.6 : up ? lerp(0.86, 0.66, v) : 0.86; C.push(cl[0] * q, cl[1] * q, cl[2] * q); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + 1, d = a + m + 1, e = d + 1; up ? I.push(a, b, d, b, e, d) : I.push(a, d, b, b, d, e); } return sdGeo(P, U, C, I);
}
// an ear: a dish with a rolled rim, a dark hollow and a lobe, flat against the side of the head
function sdEar(s, cl) {
  const P = [], U = [], C = [], I = [], n = 18, R = [0, 0.3, 0.55, 0.72, 0.86, 1, 1.02], T = [0.001, 0.0005, 0.0025, 0.0085, 0.0105, 0.007, -0.004], K = [0.42, 0.45, 0.62, 0.9, 1.05, 0.95, 0.7], hh = hy(0.52) - hy(0.33);
  for (let j = 0; j < R.length; j++) for (let i = 0; i <= n; i++) { const a = i / n * 6.28318, front = Math.max(0, -Math.cos(a)), low = Math.max(0, -Math.sin(a)); P.push(s * (T[j] * (1 - 0.55 * front) + 0.0035 * Math.max(0, Math.cos(a)) * R[j]), Math.sin(a) * R[j] * hh / 2, Math.cos(a) * R[j] * 0.0142 * (1 - 0.32 * low)); U.push(0, 1); const k = K[j] * (low > 0.6 ? 1.04 : 1); C.push(cl[0] * k, cl[1] * k * 0.95, cl[2] * k * 0.93); }
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, d = a + n + 1, e = d + 1; s > 0 ? I.push(a, b, d, b, e, d) : I.push(a, d, b, b, d, e); } return sdGeo(P, U, C, I);
}
// ---- the head ----
// the outline: at each height (part of HD) half the width, the front and the back
const HD_K = [[0.0, 0.115, 0.3, 0.12], [0.03, 0.155, 0.352, 0.15], [0.07, 0.186, 0.374, 0.19], [0.14, 0.222, 0.37, 0.225], [0.22, 0.254, 0.37, 0.262], [0.32, 0.29, 0.374, 0.302], [0.43, 0.32, 0.376, 0.35], [0.52, 0.33, 0.377, 0.388], [0.6, 0.338, 0.386, 0.404], [0.7, 0.343, 0.383, 0.406]].map(r => [hy(r[0]), r[1] * HD, r[2] * HD, r[3] * HD]);
// where the hair begins at each depth: the forehead, the corners over the temples, the sideburn, round the ear, the nape
const HD_H = [[-0.09, 0.057], [-0.07, 0.061], [-0.05, 0.06], [-0.034, 0.04], [-0.022, 0.012], [-0.012, -0.016], [0.0, -0.014], [0.012, 0.012], [0.03, 0.0], [0.045, -0.034], [0.07, -0.062], [0.11, -0.066]];
function hdLine(z) { let i = 0; while (i < HD_H.length - 2 && z > HD_H[i + 1][0]) i++; const a = HD_H[i], b = HD_H[i + 1]; return lerp(a[1], b[1], clamp((z - a[0]) / (b[0] - a[0]), 0, 1)); }
function hdRow(y) { let i = 0; while (i < HD_K.length - 2 && y > HD_K[i + 1][0]) i++; const a = HD_K[i], b = HD_K[i + 1], t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1), p = HD_K[Math.max(0, i - 1)], q = HD_K[Math.min(HD_K.length - 1, i + 2)]; return [1, 2, 3].map(k => { const B = b[k] - a[k]; return a[k] + B * t + t * (1 - t) * ((1 - t) * ((b[k] - p[k]) / 2 - B) - t * ((q[k] - a[k]) / 2 - B)) * 0.8; }); }
// o.seed or o.face ({ jaw, nose, wide, tan, beard, k }) make the same man again; without them every man is another
function sdHead(side, o) {
  let sd = o.seed ? (o.seed * 7919) % 2147483647 || 1 : 0; const R = sd ? () => (sd = (sd * 16807) % 2147483647) / 2147483647 : Math.random, A_ = (a, b) => a + (b - a) * R(), P_ = a => a[Math.floor(R() * a.length)], O = o.face || {}, muj = side === 'muj';
  const tan = O.tan ?? A_(0.86, 1.06), base = sdLin(muj ? P_([0xb0805c, 0x9c6e4c, 0xb88a66]) : P_([0xc4946f, 0xb98660, 0xcb9c79])).map(v => v * tan), hair = sdLin(muj ? P_([0x15100c, 0x1d1510, 0x4a443c]) : P_([0x3a2a1a, 0x59422a, 0x22190f, 0x7a603c]));
  const nose = O.nose ?? A_(0.86, 1.16), hook = A_(-0.2, 1), full = O.full ?? (muj ? A_(0, 0.5) : A_(0.35, 1)), jaw = O.jaw ?? A_(0.94, 1.05), wide = O.wide ?? A_(0.97, 1.02), fk = O.k ?? Math.floor(R() * 5), beard = O.beard ?? (muj ? A_(0.7, 1.25) : 0), stub = muj ? 0 : [0.02, 0.16, 0.28, 0.4, 0.2][fk], mus = !muj && fk === 4 ? 1 : 0;
  const G = (x, y, a, b, sx, sy) => Math.exp(-(((x - a) / sx) ** 2) - ((y - b) / sy) ** 2), nu = 60, P = [], C = [], U = [], I = [], { ex, lip: L, mouth: M } = HF, TY = hy(0.7), top = hdRow(TY), nb = hy(0.29);
  // the levels: a round cap over the temples, close rows across the face, two rings under the jaw
  const V = []; for (let i = 0; i < 13; i++) { const a = (1 - i / 13) * Math.PI / 2; V.push(TY + (hy(1) - TY) * Math.sin(a)); } for (let i = 0; i <= 46; i++) V.push(lerp(TY, hy(0), i / 46)); const nv = V.length + 3;
  for (let j = 0; j < nv; j++) for (let i = 0; i <= nu; i++) {
    const t = i / nu * 2 - 1, az = Math.PI * Math.sign(t) * (0.44 * Math.abs(t) + 0.56 * Math.abs(t) ** 2.3), sn = Math.sin(az), cs = -Math.cos(az), un = Math.max(0, j - V.length + 1), y0 = V[Math.min(j, V.length - 1)]; let W = hdRow(Math.min(y0, TY)), cap = 1, capF = 1;
    if (y0 > TY) { const q = (y0 - TY) / (hy(1) - TY); cap = Math.max(0, 1 - q ** 2.05) ** (1 / 2.05); capF = Math.max(0, 1 - q ** 2.3) ** (1 / 2.3); W = [top[0] * cap, top[1] * capF, top[2] * cap]; }   // the brow stands up straight, the crown is round
    // flat planes, not a ball: the front of the face, the temples and the cheeks meet at rounded corners
    const p = cs < 0 ? lerp(2.08, 2.3, smooth(0.095, 0.03, y0)) : 2.15, e = 1 / (Math.abs(sn) ** p + Math.abs(cs) ** p) ** (1 / p); let z = cs * e * (cs < 0 ? W[1] : W[2]);
    // the edge of the jaw climbs from the chin to its angle below the ear
    let y = y0; const jl = lerp(hy(0), hy(0.135), smooth(-0.086, -0.016, z)) + (hy(0.3) - hy(0.135)) * smooth(-0.012, 0.03, z), J0 = hy(0.33); if (y < J0) y = J0 + (y - J0) * (J0 - jl) / (J0 - hy(0)); const wj = hdRow(Math.min(y, TY))[0] * (y0 > TY ? cap : 1); let x = sn * e * wj * wide * lerp(1, jaw, smooth(hy(0.4), hy(0.22), y));
    x *= 1 - 0.13 * smooth(0.012, -0.07, z) * smooth(hy(0.5), hy(0.64), y) + 0.035 * smooth(0, 0.05, z) * smooth(hy(0.45), hy(0.62), y);   // from above it is an egg: narrow at the forehead, wide behind the ears
    const F = smooth(0.06, 0.55, -cs * e), Xa = Math.abs(x), yT = y; let d = 0;
    // brow, socket, cheekbone
    d += -0.0118 * G(Xa, y, ex, -0.0005, 0.0185, 0.0125) + 0.0042 * G(Xa, y, 0.029, 0.0165, 0.024, 0.0075) - 0.0025 * G(x, y, 0, 0.013, 0.009, 0.008) + 0.0025 * G(Xa, y, 0.028, 0.047, 0.02, 0.012);
    d += 0.0034 * G(Xa, y, 0.047, -0.02, 0.02, 0.014) + (0.0062 * full - 0.0014) * G(Xa, y, 0.043, -0.044, 0.02, 0.021);
    x *= 1 - 0.035 * G(z, y, -0.048, 0.03, 0.026, 0.017) * Math.min(1, Xa / 0.05);
    // the nose in planes: a flat back, two sides, the tip and the wings
    { const k = clamp((0.012 - y) / (0.012 - HF.tip), 0, 1.25), kk = Math.min(1, k), up = smooth(0.02, 0.004, y) * smooth(nb - 0.0035, nb + 0.0035, y), a = lerp(0.0022, 0.0034, kk), b = lerp(0.0135, 0.0165, kk), h = lerp(0.0052, 0.0248, kk ** 1.2) + (muj ? 0.0028 : 0.0012) * hook * G(y, 0, -0.008, 0, 0.009, 1); d += nose * h * up * smooth(b, a, Xa); }
    d += 0.009 * G(Xa, y, HF.nose - 0.0072, HF.tip - 0.0015, 0.0062, 0.0068) - 0.004 * G(Xa, y, 0.0078, nb + 0.0006, 0.0042, 0.003) - 0.0028 * G(Xa, y, HF.nose + 0.0035, HF.tip + 0.002, 0.0032, 0.0075);
    // the mouth on its slight mound, the groove under it, the chin
    d += 0.0052 * G(x, y, 0, L + 0.001, 0.034, 0.018) + 0.0042 * G(x, y, 0, L + 0.0052, M * 0.72, 0.0036) + 0.005 * G(x, y, 0, L - 0.006, M * 0.66, 0.0046) - 0.0052 * G(x, y, 0, L, M * 0.92, 0.0016) - 0.0036 * G(x, y, 0, L - 0.0165, 0.02, 0.0046) + 0.0048 * G(x, y, 0, hy(0.08), 0.022, 0.013) - 0.0016 * G(x, y, 0, L + 0.0125, 0.0035, 0.005);
    d -= (muj ? 0.0022 : 0.001) * G(Xa - 0.42 * (HF.tip - y), y, 0.0275, -0.056, 0.0042, 0.012);
    let c = base.slice(); const mix = (k, q) => { c = c.map((v, n) => v + (q[n] - v) * clamp(k, 0, 1)); };
    const s = (1 + 0.05 * sdN(x * 90, y * 90, z * 90)) * (1 - 0.24 * G(Xa, y, ex, 0.003, 0.021, 0.012) * F - 0.16 * G(Xa, y, 0.01, nb, 0.014, 0.005) * F - 0.12 * G(x, y, 0, L - 0.0165, 0.018, 0.005) * F) * (1 - 0.1 * smooth(TY - 0.004, TY + 0.03, y) * F), ck = G(Xa, y, 0.048, -0.02, 0.026, 0.02); c = [c[0] * s, c[1] * s * (1 - 0.06 * ck), c[2] * s * (1 - 0.1 * ck)];
    const hl = smooth(-0.011, 0.011, y - hdLine(z) + 0.0015 * sdN(x * 160, y * 130, z * 160)); mix(hl * 0.94, hair.map(v => v * (0.8 + 0.5 * R())));
    const bz = smooth(L + 0.018, L - 0.002, y + 0.3 * Math.max(0, Xa - 0.055) - 0.3 * Math.max(0, 0.05 - Xa) * (y < L - 0.01 ? 0 : 1)) * smooth(0.024, -0.008, z), mz = G(x, y, 0, L + 0.0125, M * 0.98, 0.0062) * F, lp = G(x, y, 0, L - 0.0005, M * 0.86, 0.0075);
    if (beard) { const k = clamp(bz + smooth(0.45, 0.85, mz), 0, 1) * clamp(1 - lp * 2, 0, 1); d += k * 0.015 * beard * (1 + 0.16 * sdN(x * 420, y * 60, 2)); y -= k * 0.034 * beard * smooth(L, hy(0.05), yT); if (z > -0.05) x += Math.sign(x) * k * 0.004 * beard; mix(k * 0.97, hair.map(v => v * (0.7 + 0.7 * R()))); }
    else { if (mus) { const k = smooth(0.5, 0.85, mz); d += k * 0.0042; mix(k * 0.85, hair); } mix(clamp(bz + mz * 0.6, 0, 1) * (1 - lp) * stub, hair.map(v => v * 0.9 + 0.02)); }
    mix(0.18 * (0.5 + 0.5 * sdN(x * 60 + 5, y * 45, z * 60)), sdLin(0xb79a72));   // dust on sweat
    if (un) { const k = [0, 0.7, 0.35, 0][un]; P.push(x * k, y + 0.006 * un * (k + 0.4), lerp(0.004, z - F * d, k)); c = c.map(v => v * (1 - 0.14 * un)); } else P.push(x + (Xa > 1e-4 ? sn : 0) * (1 - F) * d * 0.4, y, z - F * d);
    C.push(...c); z < 0.005 && !un ? U.push(clamp((x + SD_FX) / (2 * SD_FX), 0, 1), clamp(1 - (SD_FY - yT) / SD_FH, 0, 1)) : U.push(0, 1);
  }
  for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1, e = d + 1; I.push(a, d, b, b, d, e); }
  for (let i = 1; i < P.length; i += 3) if (P[i] < 0) P[i] *= 0.925;   // a shorter lower face, the eyes stay where they are
  const g = sdGeo(P, U, C, I), N = g.attributes.normal; let sg = 0; for (let i = 0; i < 300; i++) { const q = 1300 + i; sg += N.getX(q) * P[q * 3] + N.getY(q) * P[q * 3 + 1] + N.getZ(q) * P[q * 3 + 2]; } if (sg < 0) { I.reverse(); g.setIndex(I); g.computeVertexNormals(); }
  for (let j = 0; j < nv; j++) { const a = j * (nu + 1), b = a + nu, v = V3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }   // no seam down the back
  const h = o.head; part(h, g, sdFace(muj, fk)); const eye = muj ? P_([0, 0, 2]) : P_([1, 1, 0, 2, 3]), lidC = base.map(v => v * 0.84), ez = -0.0668;
  for (const s of [-1, 1]) {
    { const g = new THREE.SphereGeometry(0.0118, 18, 14); g.scale(1.25, 1, 1); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (eye + 0.5 + clamp(p.getX(i) / 0.0145, -0.97, 0.97) * 0.5) / 4, 0.5 + p.getY(i) / 0.0145 * 0.5); part(h, g, sdEyes(), s * ex * wide, HF.eye, ez); }
    for (const up of [true, false]) part(h, sdLid(up, s, lidC), SD.skin, s * ex * wide, HF.eye, ez, 0, -s * 0.1, 0);
    part(h, sdEar(s, base), SD.skin, s * 0.0785 * wide, hy(0.425), 0.014, 0.1, -s * 0.24, 0);
  }
  part(h, sdLoft([[-0.03, 0.044, 0.05, 0, 0.022], [-0.06, 0.05, 0.054, 0, 0.018], [-0.095, 0.052, 0.056, 0, 0.018], [-0.13, 0.059, 0.061, 0, 0.014], [-0.17, 0.078, 0.068, 0, 0.012]], { seg: 12, f: (a, y) => 0.004 * Math.max(0, Math.cos((a - 0.5) * 3)) * (a < 1.2 || a > 5.1 ? 1 : 0), c: (a, y) => { const h = smooth(-0.098, -0.07, y) * smooth(1.35, 2.0, Math.min(a, 6.283 - a)); return base.map((e, k) => lerp(e * lerp(0.62, 0.95, smooth(-0.05, -0.12, y)), hair[k], h * 0.9)); } }), SD.skin);
  return { base, hair };
}
// ---- what is on the head ----
function sdHat(o, hat, cl) {
  const h = o.head, C = 0.95, web = o.webM, lea = o.lea;
  if (hat === 'panama') {   // stitched rings on a drooping brim, a dented crown, vents, the star
    const st = 0.0016; part(h, sdLoft([[0.128, 0.004, 0.004], [0.13, 0.05, 0.058], [0.126, 0.078, 0.088], [0.112, 0.09, 0.103], [0.08, 0.096, 0.111], [0.045, 0.099, 0.115], [0.036, 0.1, 0.116]], { seg: 22, step: 0.02, f: (a, y) => 0.003 * sdN(a * 3, y * 60, 1), yf: (a, y) => y > 0.12 ? -0.012 * Math.exp(-((a > 3.14 ? a - 6.283 : a) ** 2)) : 0, c: (a, y) => 0.86 + 0.16 * smooth(0.04, 0.12, y) }), cl);
    part(h, sdLoft([[0.0385, 0.098, 0.114], [0.036, 0.125, 0.14], [0.03, 0.15, 0.164], [0.022, 0.172, 0.185], [0.0185, 0.173, 0.186], [0.022, 0.15, 0.164], [0.03, 0.115, 0.13], [0.033, 0.096, 0.112]], { seg: 28, step: 0.0035, yf: (a, y) => (0.007 * Math.sin(a * 2 + 0.6) + 0.004 * Math.sin(a * 3)) * smooth(0.037, 0.02, y), c: (a, y) => 0.82 + 0.2 * Math.abs(Math.sin(y * 900)) }), cl);
    part(h, sdLoft([[0.062, 0.0995, 0.1155], [0.059, 0.1025, 0.1185], [0.046, 0.1035, 0.1195], [0.042, 0.1015, 0.1175]], { seg: 22, step: 0.02 }), o.dk ? cl : cl); for (const s of [-1, 1]) for (const z of [-0.03, 0.03]) part(h, CYL(0.0042, 0.0042, 0.004, 8), o.met, s * 0.0955, 0.09, z, 0, 0, Math.PI / 2);
    { const g = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5 + Math.PI, r = i % 2 ? 0.0052 : 0.0125; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, -Math.sin(a) * r); } const e = new THREE.ExtrudeGeometry(g, { depth: 0.003, bevelEnabled: false }); part(h, e, smat(0xa3201a, 0.35), 0, 0.09, -0.1095, 0.08, Math.PI, 0); }
    return;
  }
  if (hat === 'helmet') {   // an SSh-68 in a cloth cover with a band, goggles pushed up on some
    const top = Math.random() < 0.55 || o.look.camo === 'snow' ? cl : smat(0x4a5237, 0.6), D = [[0.142, 0.004, 0.004], [0.14, 0.05, 0.057], [0.125, 0.09, 0.103], [0.098, 0.117, 0.133], [0.06, 0.13, 0.148], [0.025, 0.134, 0.153], [0.004, 0.137, 0.158], [-0.002, 0.141, 0.164], [-0.006, 0.139, 0.162], [0.0, 0.128, 0.148]];
    part(h, sdLoft(D, { seg: 26, step: 0.014, f: (a, y) => top === cl ? 0.0022 * sdN(a * 4, y * 50, 3) : 0, yf: (a, y) => y < 0.03 ? -0.014 * smooth(1.2, 2.4, Math.abs(a - Math.PI) < 1.94 ? Math.PI - Math.abs(a - Math.PI) : 0) : 0, c: (a, y) => 0.84 + 0.18 * smooth(0, 0.1, y) }), top);
    part(h, sdLoft([[0.05, 0.1325, 0.151], [0.047, 0.1365, 0.155], [0.03, 0.138, 0.157], [0.027, 0.135, 0.154]], { seg: 26, step: 0.02 }), web); for (const s of [-1, 1]) sdStrap(h, [[s * 0.12, 0.01, 0.0], [s * 0.094, -0.045, -0.02], [s * 0.07, -0.095, -0.045], [s * 0.02, -0.123, -0.072], [0, -0.126, -0.075]], 0.014, lea);
    if (Math.random() < 0.4) { part(h, sdLoft([[0.105, 0.112, 0.133], [0.1, 0.122, 0.145], [0.066, 0.135, 0.158], [0.06, 0.13, 0.152]], { seg: 24, step: 0.02 }), smat(0x1b1b1a, 0.8)); for (const s of [-1, 1]) part(h, sdBox(0.066, 0.042, 0.018, 0.012), smat(0x20262a, 0.2), s * 0.038, 0.087, -0.15, -0.38, -s * 0.24); }
    return;
  }
  if (hat === 'pilot') {   // a flying helmet with the dark visor pushed up, earphones and a chin strap
    const w = smat(0xb9b9ae, 0.45), d = smat(0x1c2226, 0.18), b = smat(0x2a2723, 0.7);
    part(h, sdLoft([[0.142, 0.004, 0.004], [0.14, 0.05, 0.057], [0.125, 0.088, 0.1], [0.098, 0.113, 0.127], [0.06, 0.122, 0.139], [0.03, 0.123, 0.141], [0.022, 0.12, 0.138], [0.026, 0.108, 0.126]], { seg: 24, step: 0.016, yf: (a, y) => y < 0.05 ? -0.05 * smooth(0.6, 1.9, Math.min(a, 6.283 - a)) : 0, c: (a, y) => 0.85 + 0.15 * smooth(0, 0.1, y) }), w);
    part(h, sdLoft([[0.118, 0.095, 0.111], [0.108, 0.112, 0.13], [0.075, 0.126, 0.146], [0.056, 0.128, 0.149], [0.05, 0.122, 0.143]], { seg: 20, step: 0.02, gap: 0, c: (a, y) => 0.95 }), w); { const g = new THREE.SphereGeometry(0.1, 16, 8, -2.35 + Math.PI / 2 + Math.PI / 2, 1.56, 0.95, 0.42); g.scale(1.3, 1.18, 1.53); g.rotateY(Math.PI); part(h, g, d, 0, 0.012, 0); }
    for (const s of [-1, 1]) { part(h, sdBox(0.034, 0.085, 0.075, 0.015), b, s * 0.092, -0.012, 0.012); sdStrap(h, [[s * 0.094, -0.045, 0.0], [s * 0.07, -0.098, -0.04], [s * 0.02, -0.126, -0.07], [0, -0.129, -0.073]], 0.016, lea); } return;
  }
  if (hat === 'pakol') { part(h, sdLoft([[0.118, 0.004, 0.004], [0.117, 0.06, 0.066], [0.108, 0.1, 0.112], [0.09, 0.112, 0.124], [0.083, 0.111, 0.123]], { seg: 22, step: 0.02, f: (a, y) => 0.003 * sdN(a * 3, y * 60, 5) }), cl); for (const [y, r] of [[0.075, 0.108], [0.056, 0.106], [0.04, 0.102]]) { const g = new THREE.TorusGeometry(r, 0.0165, 8, 24); g.rotateX(Math.PI / 2); g.scale(0.95, 0.78, 1.08); part(h, g, cl, 0, y, 0.002, sdA(-0.05, 0.05)); } return; }
  if (hat === 'turban') {
    part(h, sdLoft([[0.142, 0.004, 0.004], [0.135, 0.06, 0.066], [0.1, 0.098, 0.108], [0.05, 0.1, 0.112]], { seg: 18, step: 0.02 }), cl); for (let i = 0; i < 7; i++) { const g = new THREE.TorusGeometry(0.104 - Math.abs(i - 2) * 0.0035, 0.021, 8, 26), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), a = Math.atan2(y, x); p.setZ(k, p.getZ(k) + 0.006 * Math.sin(a * 5 + i)); } g.computeVertexNormals(); g.rotateX(Math.PI / 2); g.scale(0.96, 0.95, 1.06); part(h, g, cl, 0, 0.044 + i * 0.013, 0.002, (i ? i % 2 ? 0.2 : -0.17 : 0.03) + sdA(-0.04, 0.04), 0, (i % 3 - 1) * 0.13); }
    part(h, sdLoft([[0.06, 0.03, 0.012, 0.05, 0.105], [-0.05, 0.036, 0.012, 0.06, 0.112], [-0.2, 0.042, 0.01, 0.07, 0.135]], { seg: 10, f: (a, y) => 0.004 * Math.sin(a * 4 + y * 20) }), cl);
  }
}
// ---- the hem of a long shirt or a loose suit: it goes with the legs ----
// four shapes of the same cloth (left and right leg, forward and back), mixed by how far each leg swings
SD.sk = new Map();
function sdSkirtMat(m) {
  if (SD.sk.has(m)) return SD.sk.get(m); const q = new THREE.MeshStandardMaterial({ map: m.map, roughness: m.roughness, vertexColors: true, side: THREE.DoubleSide }); q.color.copy(m.color); q.morphTargets = true; q.userData.lin = true; surf(q, 'cloth'); SD.sk.set(m, q); return q;
}
function sdSkirt(par, g, mat) {
  const p = g.attributes.position, T = []; for (const s of [-1, 1]) for (const d of [-1, 1]) {
    const A = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y > -0.01) continue; const h = -y * smooth(-0.01, -0.12, y) * smooth(-0.09, 0.05, s * x), f = lerp(0.42, 1.04, smooth(-0.09, 0.09, z * d)); A[i * 3 + 1] = h * (d < 0 ? 0.42 : 0.3) * f; A[i * 3 + 2] = d * (h * f + 0.03 * smooth(0, 0.12, h)); } T.push(new THREE.BufferAttribute(A, 3));
  }
  g.morphAttributes.position = T; g.morphTargetsRelative = true; const m = part(par, g, sdSkirtMat(mat)); m.userData.keep = m.userData.skirt = true; m.updateMorphTargets(); return m;
}
const _sdAnim = animSoldier; animSoldier = function (m, ...a) {
  _sdAnim(m, ...a); const K = m.skl || (m.skl = m.torso.children.filter(c => c.userData.skirt)); if (!K.length) return; const t = m.torso.rotation.x, F = m.dP && m.rgS, L = F ? F[0] : Math.sin(clamp(m.legs[0].th.rotation.x - t, -1.4, 1.4)), R = F ? F[1] : Math.sin(clamp(m.legs[1].th.rotation.x - t, -1.4, 1.4));
  for (const k of K) { const I = k.morphTargetInfluences; I[0] = Math.max(0, L); I[1] = Math.max(0, -L); I[2] = Math.max(0, R); I[3] = Math.max(0, -R); }
};
// ---- the whole man ----
function sdMan(o) {
  const { side, weapon, look, torso, head, legs, arms, gun, lea, met } = o, hat = look.hat, C = look.camo && CAMO[look.camo], sov = side === 'sov', coat = C && C.coat, crew = ['tank', 'pilot'].includes(hat);
  const cl = look.camo ? sdCloth(look.camo) : o.cloth, pt = look.camo ? cl : o.pants, webC = sov ? 0x6e6847 : 0x6b6142, web = o.webM = smat(webC, 0.84), web2 = smat(sov ? 0x7d7550 : 0x5f553c, 0.84), blk = smat(0x1d1d1b, 0.6), wood = smat(0x5e3c20, 0.6);
  if (!look.camo) for (const m of [cl, pt]) m.userData.wear = true;   // (its folds move: guns.js)
  // off with the plain figure; keep the hat of a crew, the grass of a sniper
  const keep = m => m.userData.gh; for (const g of [torso, ...legs.flatMap(l => [l.th, l.kn]), ...arms.flatMap(a => [a.sh, a.el])]) for (const m of [...g.children]) if (m.isMesh && !keep(m)) g.remove(m);
  const own = ['panama', 'helmet', 'pilot', 'pakol', 'turban', 'ushanka'].includes(hat), skinM = o.skinM; for (const m of [...head.children]) if (m.isMesh && !keep(m) && (own || m.material === skinM || side === 'muj' && m.material.color.getHex() === smat(0x1d1813).color.getHex())) head.remove(m);
  const S = sdHead(side, o); if (hat === 'vdv') { /* the gaiter and goggles of vdvHead cover the face */ } else { const n = head.children.length; const clH = look.camo ? sdCloth(look.camo, true) : cl; sdHat(o, hat, look.camo && sov ? clH : hat === 'panama' || hat === 'helmet' ? clH : o.hatM); if (own) for (const m of head.children.slice(n)) m.position.y += hat === 'helmet' ? 0.021 : 0.014; }
  const ph = sdA(0, 6), fold = (k, y0, y1, amp) => (a, y) => amp * smooth(y0, (y0 + y1) / 2, y) * smooth(y1, (y0 + y1) / 2, y) * Math.sin(y * k + 1.8 * Math.sin(a + ph) + 0.8 * Math.sin(a * 2 + ph * 2)), dust = q => [1 + 0.28 * q, 1 + 0.22 * q, 1 + 0.1 * q];
  // legs
  const bt = sov ? smat(sdP([0x2a241e, 0x352a20]), 0.62) : smat(sdP([0x5a4230, 0x44342a]), 0.7), sole = smat(0x15130f, 0.9), bag = sov ? 0 : 0.016;
  legs.forEach((l, i) => {
    const s = i ? 1 : -1, f1 = fold(120, -0.02, -0.2, 0.0045), f2 = fold(105, -0.26, -0.5, 0.006), sg = (a, y) => 0.003 * Math.sin(a * 5 + y * 14 + ph);
    part(l.th, sdLoft([[0.075, 0.05, 0.06, -s * 0.02], [0.05, 0.088, 0.098, -s * 0.012], [-0.02, 0.1 + bag, 0.108 + bag, -s * 0.004], [-0.14, 0.094 + bag, 0.1 + bag], [-0.3, 0.079 + bag, 0.084 + bag], [-0.42, 0.069 + bag, 0.076 + bag, 0, -0.004], [-0.49, 0.06 + bag, 0.066 + bag, 0, -0.002]], { seg: 16, step: 0.034, f: (a, y) => f1(a, y) + f2(a, y) + sg(a, y), c: (a, y) => 0.95 + 0.07 * Math.sin(y * 105 + 1.8 * Math.sin(a + ph)) - 0.25 * smooth(-0.05, 0.05, y) - (Math.cos(a - (s > 0 ? 4.71 : 1.57)) > 0.4 ? 0.14 * smooth(-0.3, 0, y) : 0) }), pt);
    if (sov) { const p = sdBox(0.028, 0.17, 0.135, 0.012, 0); part(l.th, p, pt, s * 0.1, -0.24, 0.005, 0, 0, s * 0.055); part(l.th, sdBox(0.012, 0.055, 0.142, 0.005), pt, s * 0.115, -0.172, 0.005, 0, 0, s * 0.055); part(l.th, CYL(0.007, 0.007, 0.005, 8), blk, s * 0.123, -0.185, 0.005, 0, 0, Math.PI / 2); }
    const top = sov ? -0.245 : -0.3, f3 = fold(95, 0.02, -0.12, 0.005), f4 = fold(130, top + 0.12, top - 0.04, 0.007);
    part(l.kn, sdLoft([[0.055, 0.045, 0.052], [0.02, 0.071 + bag, 0.078 + bag, 0, -0.004], [-0.05, 0.072 + bag, 0.079 + bag, 0, 0.004], [-0.13, 0.074 + bag, 0.082 + bag, 0, 0.01], [top + 0.035, 0.077 + bag, 0.084 + bag, 0, 0.008], [top, 0.071 + bag * 0.5, 0.078 + bag * 0.5, 0, 0.006], [top - 0.018, 0.05, 0.057, 0, 0.004]], { seg: 16, step: 0.028, f: (a, y) => f3(a, y) + f4(a, y) + sg(a, y + 1), c: (a, y) => { const k = 0.94 + 0.07 * Math.sin(y * 100 + 1.8 * Math.sin(a + ph)); return dust(smooth(0.05, -0.25, y)).map(e => e * k); } }), pt);
    // the boot: shaft, foot, welt and sole, laces; dust thickest by the ground
    const bd = (a, y) => { const q = smooth(-0.28, -0.46, y) * (0.75 + 0.4 * sdN(a * 2, y * 40, i)); return [1 + 2.2 * q, 1 + 1.9 * q, 1 + 1.5 * q]; };
    part(l.kn, sdLoft([[top + 0.02, 0.056, 0.064, 0, 0.008], [-0.3, 0.054, 0.062, 0, 0.008], [-0.36, 0.047, 0.056, 0, 0.012], [-0.4, 0.045, 0.062, 0, 0.012], [-0.44, 0.045, 0.072, 0, 0.004]], { seg: 14, f: (a, y) => 0.0025 * Math.sin(y * 150 + Math.sin(a) * 2) * smooth(-0.32, -0.37, y), c: bd }), bt);
    { const Z = [[0.078, 0.02, -0.425], [0.07, 0.036, -0.395], [0.03, 0.043, -0.375], [-0.02, 0.043, -0.38], [-0.07, 0.045, -0.405], [-0.12, 0.048, -0.422], [-0.165, 0.044, -0.43], [-0.192, 0.028, -0.44], [-0.2, 0.01, -0.45]], P = [], U = [], Q = [], I = [], n = 10; for (const [z, w, y] of Z) for (let k = 0; k <= n; k++) { const a = Math.PI * k / n, h0 = -0.474, x = -Math.cos(a), yy = h0 + (y - h0) * Math.sin(a) ** 0.55; P.push(x * w * (0.95 + 0.08 * Math.sin(a)), yy, z); U.push(x, z * 4); Q.push(...bd(a, yy)); } for (let r = 0; r < Z.length - 1; r++) for (let k = 0; k < n; k++) { const a = r * (n + 1) + k, b = a + 1, d = a + n + 1, e = d + 1; I.push(a, b, d, b, e, d); } part(l.kn, sdGeo(P, U, Q, I), bt);
      const sh = new THREE.Shape(); [[0.086, 0.02], [0.074, 0.04], [0.02, 0.043], [-0.04, 0.044], [-0.12, 0.053], [-0.17, 0.05], [-0.2, 0.032], [-0.209, 0]].forEach(([z, w], j) => sh[j ? 'lineTo' : 'moveTo'](w, -z)); [[-0.2, 0.032], [-0.17, 0.05], [-0.12, 0.053], [-0.04, 0.044], [0.02, 0.043], [0.074, 0.04], [0.086, 0.02]].forEach(([z, w]) => sh.lineTo(-w, -z)); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.018, bevelEnabled: false }); g.rotateX(-Math.PI / 2); part(l.kn, g, sole, 0, -0.488, 0); part(l.kn, sdBox(0.078, 0.018, 0.075, 0.006), sole, 0, -0.491, 0.045); }
    if (sov) for (let k = 0; k < 6; k++) { const y = -0.275 - k * 0.021, z = -0.054 - Math.max(0, k - 2) * 0.0015; for (const t of [-1, 1]) part(l.kn, BOX(0.044, 0.0045, 0.005), sdP([smat(0x3a352a)]), 0, y, z + 0.0055, 0, 0, t * 0.36); }
  });
  const vest = sov && !coat && !crew && !look.ghillie && hat !== 'beret' && (hat !== 'panama' || Math.random() < 0.7), k = vest ? 0.028 : coat ? 0.02 : 0;
  // the hips and the jacket, or the long shirt
  part(torso, sdLoft([[0.08, 0.158, 0.112], [0.0, 0.172, 0.122], [-0.07, 0.168, 0.122], [-0.12, 0.12, 0.1], [-0.15, 0.05, 0.06]], { seg: 18, step: 0.05, c: (a, y) => 0.86 }), pt);
  const tf = (a, y) => 0.0055 * Math.sin(y * 85 + 2.2 * Math.sin(a * 2 + ph)) * smooth(0.3, 0.08, y) + 0.004 * Math.sin(a * 6 + y * 30 + ph) * smooth(0.12, -0.08, y) + 0.0035 * Math.sin(y * 60 + a * 3) * smooth(0.35, 0.5, y), J = [[0.602, 0.068, 0.066, 0, 0.014], [0.597, 0.088, 0.078, 0, 0.012], [0.588, 0.115, 0.086, 0, 0.008], [0.555, 0.168, 0.102, 0, 0.004], [0.5, 0.19, 0.118], [0.38, 0.186, 0.124], [0.25, 0.17, 0.117], [0.1, 0.16, 0.112]];
  if (sov) part(torso, sdLoft([...J, [0.03, 0.166, 0.118], [-0.04, 0.184, 0.132], [-0.115, 0.194, 0.141], [-0.12, 0.186, 0.133]], { seg: 24, step: 0.03, f: tf, c: (a, y) => 0.93 + 0.08 * Math.sin(y * 85 + 2.2 * Math.sin(a * 2 + ph)) - 0.2 * Math.exp(-(((y - 0.03) / 0.03) ** 2)) }), cl);
  else sdSkirt(torso, sdLoft([...J.slice(0, -1), [0.1, 0.176, 0.124], [-0.05, 0.198, 0.142], [-0.2, 0.216, 0.16], [-0.34, 0.232, 0.176], [-0.43, 0.238, 0.183], [-0.434, 0.228, 0.173]], { seg: 34, step: 0.04, f: (a, y) => tf(a, y) + (0.013 * Math.sin(a * 9 + ph + 2 * Math.sin(a * 2)) + 0.006 * Math.sin(a * 17 + ph)) * smooth(0.12, -0.35, y), c: (a, y) => { const k = 0.92 + 0.13 * Math.sin(a * 9 + ph + 2 * Math.sin(a * 2)) * smooth(0.12, -0.3, y); return dust(smooth(-0.1, -0.45, y) * 0.7).map(e => e * k); } }), cl);
  { const g = sdLoft([[0.636, 0.064, 0.065, 0, 0.014], [0.64, 0.069, 0.071, 0, 0.014], [0.612, 0.086, 0.086, 0, 0.011], [0.602, 0.09, 0.089, 0, 0.01]], { seg: 20, step: 0.02, gap: sov ? 0.7 : 0.25, f: (a, y) => 0.002 * Math.sin(a * 5) }); if (sov) part(torso, g, cl, 0, 0, 0, -0.12); }   // the collar
  if (sov) { part(torso, sdBox(0.03, 0.62, 0.008, 0.003), cl, 0, 0.25, -0.1255); for (const s of [-1, 1]) { part(torso, sdBox(0.1, 0.11, 0.016, 0.007), cl, s * 0.092, 0.42, -0.108, 0.05, -s * 0.42); part(torso, sdBox(0.104, 0.035, 0.01, 0.004), cl, s * 0.093, 0.465, -0.114, 0.05, -s * 0.42); part(torso, sdBox(0.095, 0.1, 0.018, 0.007), cl, s * 0.1, -0.055, -0.125, 0, -s * 0.5); if (!vest) part(torso, sdBox(0.05, 0.012, 0.115, 0.004), cl, s * 0.145, 0.578, 0.005, 0, 0, -s * 0.42); } }
  // arms and hands
  const watch = Math.random() < 0.6; arms.forEach((a, i) => {
    const s = i ? 1 : -1, bg = sov ? 0 : 0.005, f5 = fold(110, -0.14, -0.33, 0.0055), f6 = fold(125, 0.02, -0.14, 0.005), f7 = fold(150, -0.13, -0.24, 0.0045);
    part(a.sh, sdLoft([[0.05, 0.01, 0.016, -s * 0.062], [0.043, 0.036, 0.042, -s * 0.054], [0.015, 0.058, 0.06, -s * 0.042], [-0.03, 0.061 + bg, 0.064 + bg, -s * 0.028], [-0.12, 0.055 + bg, 0.06 + bg, -s * 0.012], [-0.24, 0.05 + bg, 0.053 + bg, -s * 0.002], [-0.33, 0.047 + bg, 0.049 + bg]], { seg: 14, step: 0.028, f: (q, y) => f5(q, y) + 0.003 * Math.sin(q * 4 + y * 40 + ph), c: (q, y) => 0.95 + 0.07 * Math.sin(y * 110 + 1.8 * Math.sin(q + ph)) }), cl);
    part(a.el, sdLoft([[0.045, 0.034, 0.036], [0.02, 0.053 + bg, 0.054 + bg], [-0.05, 0.053 + bg, 0.054 + bg], [-0.14, 0.046 + bg, 0.048 + bg], [-0.2, 0.042 + bg, 0.044 + bg], [-0.222, 0.046 + bg, 0.048 + bg], [-0.236, 0.045 + bg, 0.047 + bg], [-0.238, 0.034, 0.036]], { seg: 14, step: 0.024, f: (q, y) => f6(q, y) + f7(q, y), c: (q, y) => 0.95 + 0.07 * Math.sin(y * 125 + 1.8 * Math.sin(q + ph)) - 0.15 * smooth(-0.215, -0.23, y) }), cl);
    { const g = new THREE.SphereGeometry(1, 14, 10); g.scale(0.074, 0.064, 0.068); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(0.93), 3)); part(torso, g, cl, s * 0.158, 0.508, 0.002, 0, 0, -s * 0.5); }   // the shoulder under the vest
    if (sov) { part(a.sh, sdBox(0.014, 0.1, 0.085, 0.006), cl, s * 0.042, -0.125, 0, 0, 0, s * 0.1); part(a.sh, sdBox(0.01, 0.032, 0.09, 0.004), cl, s * 0.049, -0.085, 0, 0, 0, s * 0.1); }
    const sk = q => S.base.map(e => e * q), hand = (g, x, y, z, rx = 0, ry = 0, rz = 0, q = 0.92) => { const n = g.attributes.position.count, A = new Float32Array(n * 3), old = g.attributes.color; for (let k = 0; k < n; k++) { const e = sk(q * (old ? old.getX(k) : 1)); A.set(e, k * 3); } g.setAttribute('color', new THREE.BufferAttribute(A, 3)); return part(a.el, g, SD.skin, x, y, z, rx, ry, rz); };
    hand(sdLoft([[-0.225, 0.03, 0.033], [-0.255, 0.024, 0.03], [-0.275, 0.022, 0.035]], { seg: 10 }), 0, 0, 0); hand(sdBox(0.036, 0.085, 0.082, 0.015), 0, -0.308, 0);
    for (let k = 0; k < 4; k++) { const z = -0.03 + k * 0.02, L = [0.034, 0.038, 0.036, 0.029][k]; hand(sdBox(0.018, L + 0.008, 0.0175, 0.008), -s * 0.006, -0.358, z, 0, 0, -s * 0.5); hand(sdBox(0.0165, L, 0.016, 0.0075), -s * 0.03, -0.378, z, 0, 0, -s * 1.35); hand(sdBox(0.015, L * 0.7, 0.015, 0.007), -s * 0.05, -0.367, z, 0, 0, -s * 2.3, 0.85); }
    hand(sdBox(0.02, 0.05, 0.021, 0.0095), -s * 0.02, -0.3, -0.045, 0.55, 0, -s * 0.5); hand(sdBox(0.018, 0.036, 0.018, 0.0085), -s * 0.04, -0.33, -0.056, 0.2, 0, -s * 1.0);
    if (!i && watch) { const g = new THREE.TorusGeometry(0.0315, 0.005, 6, 16); g.rotateX(Math.PI / 2); g.scale(1, 1.6, 1.1); part(a.el, g, blk, 0, -0.246, 0); part(a.el, CYL(0.0145, 0.0145, 0.008, 14), met, 0.031, -0.246, 0, 0, 0, Math.PI / 2); }
  });
  // ---- gear ----
  { part(torso, sdLoft([[0.055, 0.17, 0.122], [0.052, 0.177, 0.129], [0.012, 0.18, 0.132], [0.008, 0.172, 0.124]], { seg: 24, step: 0.02 }), lea); part(torso, sdBox(0.056, 0.046, 0.01, 0.004), sov ? smat(0x9a8a4a, 0.35) : met, 0, 0.032, -0.135); }
  if (vest) {   // the 6B2: a quilted shell with rows of plate pockets, lapping at the shoulders
    const vm = smat(sdP([0x5c5a3e, 0x66603f, 0x545538]), 0.86), H = [[0.585, 0.128, 0.104, 0, 0.004], [0.55, 0.168, 0.125, 0, 0.002], [0.48, 0.203, 0.146], [0.36, 0.209, 0.15], [0.22, 0.196, 0.143], [0.1, 0.19, 0.14], [0.092, 0.178, 0.128]];
    part(torso, sdLoft(H, { seg: 26, step: 0.035, pw: 1.12, f: (a, y) => -0.022 * Math.abs(Math.sin(a)) ** 6 * smooth(0.32, 0.46, y), c: (a, y) => 0.88 + 0.06 * Math.sin(y * 82) }), vm);
    for (const s of [-1, 1]) { part(torso, sdBox(0.078, 0.022, 0.2, 0.009), vm, s * 0.118, 0.592, 0, 0, 0, -s * 0.34); part(torso, sdBox(0.06, 0.008, 0.075, 0.003), web2, s * 0.12, 0.607, -0.03, 0, 0, -s * 0.34); for (const y of [0.17, 0.27]) sdStrap(torso, [[s * 0.17, y, -0.085], [s * 0.199, y, -0.03], [s * 0.202, y, 0.03], [s * 0.17, y, 0.085]], 0.035, web2); }
    for (const [f, rows] of [[-1, [0.505, 0.425]], [1, [0.5, 0.42, 0.34, 0.26, 0.18]]]) for (const y of rows) for (const x of [-1, 0, 1]) part(torso, sdBox(0.092, 0.072, 0.018, 0.008, 0.004), vm, x * 0.098, y, f * (0.149 - Math.abs(x) * 0.021 - Math.max(0, y - 0.46) * 0.3), f * Math.max(0, y - 0.47) * 1.4 * -1, f * x * -0.36 * -1 * (f < 0 ? -1 : 1) * (f < 0 ? 1 : 1));
  }
  const rig = !crew && (sov || Math.random() < 0.6), zf = -0.133 - k * 1.15;
  if (rig) {   // the "lifchik": three pouches for magazines with toggles, small ones for grenades, straps crossed on the back
    const f = (x, y, z, r) => part(torso, sdBox(0.21, 0.02, 0.01, 0.004), web, x, y, z, 0, r); part(torso, sdLoft([[0.33, 0.177 + k, 0.122 + k], [0.326, 0.184 + k, 0.128 + k], [0.105, 0.177 + k, 0.124 + k], [0.1, 0.17 + k, 0.117 + k]], { seg: 24, step: 0.05, gap: 0 }), web);
    for (const x of [-1, 0, 1]) { const X = x * 0.088, Z = zf - 0.014 + Math.abs(x) * 0.012, r = -x * 0.24; part(torso, sdBox(0.08, 0.215, 0.044, 0.013, 0.005), web, X, 0.212, Z, 0, r); part(torso, sdBox(0.084, 0.085, 0.05, 0.011, 0.003), web2, X, 0.29, Z - 0.001, 0, r); for (const t of [-0.02, 0.02]) { part(torso, CYL(0.0045, 0.0045, 0.022, 7), wood, X + t, 0.248, Z - 0.031, 0, 0, Math.PI / 2 + r); part(torso, BOX(0.003, 0.035, 0.003), lea, X + t, 0.262, Z - 0.029); } }
    for (const s of [-1, 1]) for (const [q, y] of [[0.97, 0.2], [1.33, 0.2]]) { const X = Math.sin(q) * (0.196 + k) * s, Z = -Math.cos(q) * (0.142 + k); part(torso, sdBox(0.055, 0.12, 0.036, 0.012, 0.004), web, X, y, Z, 0, -s * q * -1 * -1); part(torso, sdBox(0.058, 0.045, 0.041, 0.01), web2, X, y + 0.05, Z, 0, -s * q); }
    for (const s of [-1, 1]) sdStrap(torso, [[s * 0.1, 0.32, zf + 0.004], [s * 0.112, 0.42, zf + 0.007], [s * 0.115, 0.51, zf + 0.026], [s * 0.112, 0.572, -0.07 - k * 0.5], [s * 0.108, 0.598 + k * 0.3, 0.0], [s * 0.095, 0.585, 0.078 + k * 0.6], [s * 0.05, 0.5, 0.125 + k], [-s * 0.03, 0.4, 0.131 + k], [-s * 0.1, 0.32, 0.12 + k]], 0.036, web2);
  } else if (!crew) for (const s of [-1, 1]) sdStrap(torso, [[s * 0.105, 0.06, -0.12 - k], [s * 0.112, 0.3, -0.128 - k], [s * 0.112, 0.5, -0.118 - k], [s * 0.11, 0.59, -0.05], [s * 0.105, 0.605 + k * 0.3, 0.01], [s * 0.09, 0.56, 0.095 + k], [s * 0.05, 0.3, 0.125 + k], [s * 0.05, 0.06, 0.12]], 0.034, web2);
  if (!sov) {
    const vs = smat(sdP([0x2f2c26, 0x4a3f30, 0x3c3f35, 0x2a2f38]), 0.9), vk = k + 0.012; if (!coat) part(torso, sdLoft([[0.6, 0.118, 0.094, 0, 0.004], [0.56, 0.17, 0.115, 0, 0.002], [0.49, 0.2, 0.131], [0.36, 0.2, 0.135], [0.2, 0.186, 0.13], [0.06, 0.188, 0.133], [0.055, 0.178, 0.124]], { seg: 24, step: 0.035, gap: 1.0, f: (a, y) => 0.004 * Math.sin(y * 70 + a * 3) - 0.02 * Math.abs(Math.sin(a)) ** 6 * smooth(0.34, 0.47, y), c: () => 0.95 }), vs);
    if (!rig) { const br = smat(0xa8842f, 0.35), P = [[0.13, 0.57, -0.06], [0.11, 0.5, -0.128], [0.03, 0.38, -0.148], [-0.06, 0.26, -0.148], [-0.15, 0.13, -0.105], [-0.185, 0.07, -0.02]]; sdStrap(torso, P, 0.05, lea); for (let i = 0; i < 12; i++) { const q = 0.6 + i / 11 * 3.4, a = P[Math.floor(q)], b = P[Math.floor(q) + 1], t = q % 1, p = a.map((e, j) => e + (b[j] - e) * t); part(torso, CYL(0.0055, 0.0055, 0.055, 7), br, p[0], p[1], p[2] - 0.012, 0, 0, 0.75); } }
    const sc = smat(sdP([0x7a6a50, 0x55584e, 0x7a3a2c, 0x8d8470, 0x3f4a42]), 0.95); for (const [y, r, q] of [[0.578, 0.106, 0.12], [0.6, 0.096, -0.1], [0.618, 0.085, 0.06]]) { const g = new THREE.TorusGeometry(r, 0.021, 8, 22), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)); p.setZ(i, p.getZ(i) + 0.008 * Math.sin(a * 3 + r * 90)); } g.computeVertexNormals(); g.rotateX(Math.PI / 2); g.scale(1.08, 1, 0.98); part(torso, g, sc, 0, y, 0.006, q); }
    part(torso, sdLoft([[0.585, 0.03, 0.014, 0.05, -0.1], [0.5, 0.04, 0.014, 0.055, -0.15 - vk], [0.36, 0.044, 0.012, 0.05, -0.16 - vk], [0.28, 0.046, 0.01, 0.05, -0.158 - vk]], { seg: 10, f: (a, y) => 0.003 * Math.sin(a * 4 + y * 30) }), sc);
    part(torso, sdBox(0.17, 0.15, 0.065, 0.02, 0.006), lea, 0.2, -0.07, 0.05, 0, 1.35); part(torso, sdBox(0.175, 0.075, 0.07, 0.018), lea, 0.202, -0.02, 0.05, 0, 1.35); sdStrap(torso, [[0.2, 0.0, 0.04], [0.15, 0.2, 0.11 + k], [0.0, 0.42, 0.135 + k], [-0.1, 0.57, 0.07], [-0.12, 0.605, 0.0], [-0.11, 0.55, -0.085], [0.0, 0.38, -0.15 - k], [0.13, 0.15, -0.12 - k], [0.2, 0.0, -0.01]], 0.03, lea);
  }
  if (!crew) {   // on the belt and the back
    part(torso, sdLoft([[0.055, 0.018, 0.018, 0.19, 0.055], [0.045, 0.02, 0.02, 0.19, 0.055], [0.03, 0.045, 0.036, 0.193, 0.055], [-0.07, 0.05, 0.039, 0.196, 0.055], [-0.095, 0.03, 0.025, 0.196, 0.055]], { seg: 12 }), web); part(torso, sdBox(0.09, 0.07, 0.045, 0.012, 0.003), web2, 0.0, -0.01, 0.15);
    if (sov) { part(torso, sdBox(0.028, 0.19, 0.036, 0.009), blk, -0.2, -0.07, 0.03, 0, 0, -0.06); part(torso, sdBox(0.024, 0.085, 0.032, 0.01), smat(0x6b3a1c, 0.45), -0.195, 0.062, 0.03, 0, 0, -0.06); part(torso, sdBox(0.13, 0.16, 0.022, 0.008), web, -0.11, -0.06, 0.142, 0, -0.3); part(torso, CYL(0.013, 0.015, 0.2, 9), wood, -0.115, -0.2, 0.15); }
    const pack = weapon !== 'rpg' && weapon !== 'stinger' && !look.ghillie && Math.random() < 0.65, pm = smat(sov ? 0x676143 : 0x6a5a40, 0.86), zb = 0.128 + k; if (pack) { part(torso, sdBox(0.29, 0.31, 0.12, 0.035, 0.012), pm, 0, 0.35, zb + 0.06); part(torso, sdBox(0.3, 0.1, 0.13, 0.03, 0.004), pm, 0, 0.475, zb + 0.062, 0.1); part(torso, sdBox(0.17, 0.15, 0.045, 0.018, 0.006), pm, 0, 0.29, zb + 0.137); for (const s of [-1, 1]) { part(torso, sdBox(0.055, 0.17, 0.09, 0.02, 0.004), pm, s * 0.165, 0.3, zb + 0.06); part(torso, sdBox(0.018, 0.27, 0.006, 0.002), lea, s * 0.062, 0.36, zb + 0.166); part(torso, sdBox(0.026, 0.02, 0.008, 0.002), met, s * 0.062, 0.325, zb + 0.17); } const rl = smat(sov ? 0x757048 : 0x6d5f48, 0.95), g = CYL(0.052, 0.052, 0.34, 14); part(torso, g, rl, 0, 0.565, zb + 0.06, 0, 0, Math.PI / 2); for (const s of [-1, 1]) { const e = new THREE.TorusGeometry(0.052, 0.006, 5, 14); e.rotateY(Math.PI / 2); part(torso, e, lea, s * 0.09, 0.565, zb + 0.06); part(torso, new THREE.TorusGeometry(0.03, 0.012, 6, 12).rotateY(Math.PI / 2), rl, s * 0.17, 0.565, zb + 0.06); } }
  }
  if (typeof manCoat === 'function') manCoat({ look, torso, arms, cloth: cl });
  // a tourniquet and a field dressing on the stock, as everybody carried them
  if (sov && gun && weapon === 'ak') { const rb = smat(0x8a5038, 0.7); for (let i = 0; i < 7; i++) { const g = new THREE.TorusGeometry(0.036, 0.0075, 6, 12); g.scale(0.72, 1.25, 1); part(gun, g, rb, 0, -0.03 - i * 0.0035, 0.3 + i * 0.0135, sdA(-0.12, 0.12)); } part(gun, sdBox(0.05, 0.05, 0.075, 0.012), smat(0x8f8764, 0.9), 0.012, -0.045, 0.42); }
}
{ const f = manMore; manMore = function (o) { o.sd = true; sdMan(o); f(o); }; }

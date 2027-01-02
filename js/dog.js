'use strict';
// ======================= THE MINE DOG =======================
// A Soviet sapper goes out with a German shepherd. It runs in front of him with its nose to the ground, and when it smells explosive (a mine, a tripwire, a scattered
// mine, a frog) it goes up to it, sits down in front of it, looks at it and barks; its handler's flag marks the place. When the mine is gone, or the man walks on, it searches again.
// It does not tread on mines, but splinters and blast can kill it. Only for the player, and only on his own screen.
const DOG = { d: null, nose: 17, sit: 1.5, hp: 70, run: 6.4, mat: null, flag: null };
const dogFor = () => PL.side === 'sov' && PL.char && PL.char.id === 'sapper' && PL.body && PL.body.alive && MISSION && !(MISSION.def && (MISSION.def.solo === 'storm' || MISSION.def.tut));
// ---- the body: soft shapes run together into one skin (surface nets over a distance field), which bends with a skeleton ----
// a shape: [bone, ax,ay,az, ra, bx,by,bz, rb, how flat it is sideways]; forward is -z, the ground y 0
const DOG_B = [[-1, 0, 0.47, 0.27], [0, 0, 0.55, -0.27], [1, 0, 0.725, -0.445], [2, 0, 0.712, -0.515],
  ...[[-1, 1], [1, 1], [-1, 0], [1, 0]].flatMap(([s, f], i) => { const o = 4 + i * 3; return f ? [[0, s * 0.072, 0.475, -0.225], [o, s * 0.078, 0.325, -0.165], [o + 1, s * 0.074, 0.15, -0.185]] : [[0, s * 0.07, 0.45, 0.27], [o, s * 0.084, 0.3, 0.2], [o + 1, s * 0.078, 0.165, 0.385]]; }),
  [0, 0, 0.5, 0.36], [16, 0, 0.37, 0.445], [17, 0, 0.25, 0.475]];
const DOG_S = [[0, 0, 0.445, -0.24, 0.135, 0, 0.462, 0.02, 0.122, 1.32], [0, 0, 0.47, -0.3, 0.095, 0, 0.44, -0.27, 0.1, 1.15], [0, 0, 0.465, 0.02, 0.118, 0, 0.5, 0.22, 0.088, 1.25], [0, 0, 0.545, -0.2, 0.07, 0, 0.525, 0.25, 0.072, 1.05], [0, 0, 0.495, 0.25, 0.095, 0, 0.475, 0.325, 0.075, 1.05],
  [1, 0, 0.53, -0.27, 0.108, 0, 0.69, -0.42, 0.073, 1.15], [1, 0, 0.5, -0.31, 0.085, 0, 0.63, -0.415, 0.065, 1.1], [2, 0, 0.752, -0.47, 0.066, 0, 0.752, -0.49, 0.062, 1.02], [2, 0, 0.738, -0.52, 0.044, 0, 0.722, -0.645, 0.024, 1.2], [3, 0, 0.706, -0.53, 0.025, 0, 0.697, -0.627, 0.013, 1.15],
  ...[-1, 1].flatMap(s => [[2, s * 0.03, 0.732, -0.48, 0.042, s * 0.024, 0.725, -0.525, 0.032, 1], [2, s * 0.026, 0.778, -0.505, 0.02, s * 0.018, 0.768, -0.53, 0.014, 1]]),
  ...[[-1, 4], [1, 7]].flatMap(([s, b]) => [[b, s * 0.066, 0.475, -0.225, 0.07, s * 0.078, 0.34, -0.17, 0.045, 1.2], [b + 1, s * 0.078, 0.325, -0.165, 0.039, s * 0.074, 0.15, -0.185, 0.022, 1.1], [b + 2, s * 0.074, 0.15, -0.185, 0.023, s * 0.075, 0.05, -0.2, 0.021, 1], [b + 2, s * 0.075, 0.03, -0.2, 0.027, s * 0.076, 0.025, -0.24, 0.025, 0.95]]),
  ...[[-1, 10], [1, 13]].flatMap(([s, b]) => [[b, s * 0.062, 0.45, 0.27, 0.098, s * 0.082, 0.315, 0.215, 0.06, 1.35], [b + 1, s * 0.083, 0.3, 0.2, 0.053, s * 0.078, 0.175, 0.375, 0.022, 1.2], [b + 2, s * 0.078, 0.165, 0.385, 0.022, s * 0.078, 0.05, 0.36, 0.02, 1], [b + 2, s * 0.078, 0.03, 0.355, 0.026, s * 0.078, 0.025, 0.31, 0.025, 0.95]]),
  [16, 0, 0.5, 0.35, 0.03, 0, 0.37, 0.445, 0.035, 1.05], [17, 0, 0.37, 0.445, 0.035, 0, 0.25, 0.475, 0.034, 1.05], [18, 0, 0.25, 0.475, 0.033, 0, 0.165, 0.52, 0.01, 1.05]];
const dogCone = (q, x, y, z) => { const fx = q[9], ax = q[1] * fx, dx = q[5] * fx - ax, dy = q[6] - q[2], dz = q[7] - q[3], px = x * fx - ax, py = y - q[2], pz = z - q[3], t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz), 0, 1); return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - lerp(q[4], q[8], t); };
function dogSdf(x, y, z, w) { let d = 1; for (let i = 0; i < DOG_S.length; i++) { const q = dogCone(DOG_S[i], x, y, z), k = q < d ? 1 : 0; if (w) w[i] = q; const h = Math.max(0.032 - Math.abs(d - q), 0) / 0.032; d = (k ? q : d) - h * h * 0.008; } return d; }
function dogGeo() {
  const h = 0.0125, X0 = -0.19, Y0 = -0.02, Z0 = -0.72, nx = 32, ny = 72, nz = 106, D = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
  for (let c = 0; c < nz; c += 4) for (let b = 0; b < ny; b += 4) for (let a = 0; a < nx; a += 4) {   // four cells at a time: only those near the skin are reckoned in full
    const m = dogSdf(X0 + (a + 1.5) * h, Y0 + (b + 1.5) * h, Z0 + (c + 1.5) * h), far = Math.abs(m) > h * 4.6; for (let k = c; k < Math.min(c + 4, nz); k++) for (let j = b; j < Math.min(b + 4, ny); j++) for (let i = a; i < Math.min(a + 4, nx); i++) D[at(i, j, k)] = far ? m : dogSdf(X0 + i * h, Y0 + j * h, Z0 + k * h); }
  const V = new Int32Array(nx * ny * nz).fill(-1), P = [], I = []; for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let n = 0, sx = 0, sy = 0, sz = 0; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 3; c++) { const e = c === 0 ? [[0, a, b], [1, a, b]] : c === 1 ? [[a, 0, b], [a, 1, b]] : [[a, b, 0], [a, b, 1]], p = D[at(i + e[0][0], j + e[0][1], k + e[0][2])], q = D[at(i + e[1][0], j + e[1][1], k + e[1][2])]; if (p < 0 === q < 0) continue; const t = p / (p - q); n++; sx += lerp(e[0][0], e[1][0], t); sy += lerp(e[0][1], e[1][1], t); sz += lerp(e[0][2], e[1][2], t); }
    if (n) { V[at(i, j, k)] = P.length / 3; P.push(X0 + (i + sx / n) * h, Y0 + (j + sy / n) * h, Z0 + (k + sz / n) * h); } }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (f) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const d = D[at(i, j, k)] < 0;
    if (d !== D[at(i + 1, j, k)] < 0) quad(V[at(i, j - 1, k - 1)], V[at(i, j, k - 1)], V[at(i, j, k)], V[at(i, j - 1, k)], d); if (d !== D[at(i, j + 1, k)] < 0) quad(V[at(i - 1, j, k - 1)], V[at(i - 1, j, k)], V[at(i, j, k)], V[at(i, j, k - 1)], d); if (d !== D[at(i, j, k + 1)] < 0) quad(V[at(i - 1, j - 1, k)], V[at(i, j - 1, k)], V[at(i, j, k)], V[at(i - 1, j, k)], d); }
  const n = P.length / 3, N = [], C = [], U = [], SI = [], SW = [], w = [], c = new THREE.Color(), blk = new THREE.Color(0x1a1512).convertSRGBToLinear(), tan = new THREE.Color(0xa06a35).convertSRGBToLinear(), crm = new THREE.Color(0xb48a58).convertSRGBToLinear(), nz2 = (x, y, z) => Math.sin(x * 91 + z * 57) * Math.sin(y * 83 - z * 39) * 0.5 + Math.sin(x * 213 + y * 171 + z * 197) * 0.3;
  const sdN = (x, y, z) => { let d = 1; for (let i = 0; i < DOG_S.length; i++) if (w[i] < 0.06) { const q = dogCone(DOG_S[i], x, y, z), h = Math.max(0.032 - Math.abs(d - q), 0) / 0.032; d = Math.min(d, q) - h * h * 0.008; } return d; };
  for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], e = 0.006; dogSdf(x, y, z, w); const gx = sdN(x + e, y, z) - sdN(x - e, y, z), gy = sdN(x, y + e, z) - sdN(x, y - e, z), gz = sdN(x, y, z + e) - sdN(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1; N.push(gx / l, gy / l, gz / l);
    const B = new Map(); for (let q = 0; q < DOG_S.length; q++) { const v = Math.exp(-Math.max(0, w[q] + 0.004) / 0.013); if (v > 0.002) B.set(DOG_S[q][0], Math.max(B.get(DOG_S[q][0]) || 0, v)); } const L = [...B].sort((a, b) => b[1] - a[1]).slice(0, 4); while (L.length < 4) L.push([0, 0]); const sum = L.reduce((a, b) => a + b[1], 0) || 1; for (const [b, v] of L) { SI.push(b); SW.push(v / sum); }
    // the coat of a shepherd: a black saddle and muzzle, tan legs, a pale chest and belly
    const g = nz2(x, y, z), b = L[0][0], leg = b >= 4 && b < 16; let k = 0; if (z > -0.3 && z < 0.34) k = smooth(0.475, 0.53, y + g * 0.03 + (z > 0.2 ? -0.02 : 0)); if (b === 1) k = smooth(0.1, 0.75, gy / l * 0.5 + gz / l * 0.8 + 0.1 + g * 0.3); if (b === 2 || b === 3) k = Math.max(smooth(-0.535, -0.575, z + g * 0.01), smooth(0.772, 0.795, y + g * 0.01) * 0.75); if (b >= 16) k = 0.45 + 0.5 * Math.max(0, gy / l) + (b === 18 ? 0.4 : 0) + g * 0.2;
    c.copy(tan).lerp(crm, leg && y < 0.3 ? 0.35 : !leg && b < 2 ? smooth(0.1, 0.9, -gy / l) * 0.8 : 0).lerp(blk, clamp(k, 0, 1)); const f = 1 + g * 0.16; C.push(c.r * f, c.g * f, c.b * f); U.push(z * 5, (y + Math.abs(x)) * 5); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); G.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); G.setIndex(I); return G;
}
function dogFur() {   // short hairs lying towards the tail
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#c4c4c4'; x.fillRect(0, 0, 256, 256); let s = 5; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 5200; i++) { const v = 120 + R() * 135 | 0, a = R() * 256, b = R() * 256, l = 7 + R() * 13, d = (R() - 0.5) * 6 - 2; x.strokeStyle = `rgba(${v},${v},${v},.5)`; x.lineWidth = 0.7 + R() * 0.7; for (const [p, q] of [[0, 0], [-256, 0], [0, -256]]) { x.beginPath(); x.moveTo(a + p, b + q); x.lineTo(a + l + p, b + d + q); x.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function dogRing(c, u, v, w, n, off) {   // a strap laid on the body round c, in the plane u v, w: half its width along n
  const P = [], I = [], m = 40; for (let i = 0; i <= m; i++) { const a = i / m * 6.2832, d = [0, 1, 2].map(k => u[k] * Math.cos(a) + v[k] * Math.sin(a)); for (const s of [-1, 1]) { const o = [0, 1, 2].map(k => c[k] + n[k] * w * s); let r = 0.02; while (r < 0.25 && dogSdf(o[0] + d[0] * r, o[1] + d[1] * r, o[2] + d[2] * r) < 0.004) r += 0.003; P.push(...[0, 1, 2].map(k => o[k] + d[k] * r - off[k])); } if (i < m) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function dogBuild() {
  const M2 = DOG.mat || (DOG.mat = (() => { const t = dogFur(), fur = linMat(new THREE.MeshStandardMaterial({ vertexColors: true, skinning: true, roughness: 0.92, map: t, bumpMap: t, bumpScale: 0.003 })), belt = smat(0x4d4a30, 0.9).clone(); belt.side = THREE.DoubleSide; const ear = smat(0x2a211a, 0.95).clone(); ear.side = THREE.DoubleSide; return { fur, belt, ear, black: smat(0x0d0b0a, 0.35), eye: smat(0x2a1508, 0.15), pink: smat(0xa8555a, 0.5), buck: smat(0x9a9a90, 0.4) }; })());
  const G = DOG.geo || (DOG.geo = dogGeo()), root = new THREE.Group(), all = grp(root), bn = DOG_B.map(() => new THREE.Bone()); DOG_B.forEach(([p, x, y, z], i) => { const q = p < 0 ? [0, 0, 0, 0] : DOG_B[p]; bn[i].position.set(x - q[1], y - q[2], z - q[3]); if (p >= 0) bn[p].add(bn[i]); });
  const sk = new THREE.SkinnedMesh(G, M2.fur); sk.frustumCulled = false; sk.add(bn[0]); all.add(sk); root.updateMatrixWorld(true); sk.bind(new THREE.Skeleton(bn)); const on = (b, g, m, x, y, z, rx, ry, rz) => part(bn[b], g, m, x - DOG_B[b][1], y - DOG_B[b][2], z - DOG_B[b][3], rx, ry, rz);
  for (const s of [-1, 1]) {
    const P = [], I = [], n = 9, k = 6; for (let j = 0; j <= n; j++) for (let i = 0; i <= k; i++) { const t = j / n, u = i / k * 2 - 1, wd = 0.036 * Math.pow(1 - t, 0.62) * (1 + 0.35 * Math.sin(t * 2.6)); P.push(s * (0.04 + t * 0.018) + u * wd * 0.9 * (s > 0 ? 1 : 1), 0.785 + t * 0.108 - Math.abs(u) ** 2 * 0.006 * (1 - t), -0.455 + (1 - u * u) * 0.024 * (1 - t * 0.7) - t * 0.012); if (j < n && i < k) { const a = j * (k + 1) + i; I.push(a, a + 1, a + k + 1, a + 1, a + k + 2, a + k + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); on(2, g, M2.ear, 0, 0, 0); on(2, new THREE.SphereGeometry(0.0105, 12, 10), M2.eye, s * 0.0335, 0.7625, -0.538);
  }
  { const g = new THREE.SphereGeometry(0.0155, 12, 10); g.scale(1.1, 0.85, 0.9); on(2, g, M2.black, 0, 0.73, -0.667); const t = new THREE.SphereGeometry(0.014, 10, 8); t.scale(1, 0.3, 3.4); on(3, t, M2.pink, 0, 0.716, -0.585); }
  const o0 = DOG_B[0].slice(1), o1 = DOG_B[1].slice(1); on(0, dogRing([0, 0.47, -0.1], [1, 0, 0], [0, 1, 0], 0.015, [0, 0, 1], o0), M2.belt, ...o0); on(0, dogRing([0, 0.5, -0.255], [1, 0, 0], [0, 0.8, 0.6], 0.015, [0, -0.6, 0.8], o0), M2.belt, ...o0); on(1, dogRing([0, 0.615, -0.355], [1, 0, 0], [0, 0.69, 0.73], 0.012, [0, 0.73, -0.69], o1), M2.belt, ...o1);
  { const y = z => { let q = 0.5; while (dogSdf(0, q, z) < 0.006) q += 0.003; return q; }; barTo(bn[0], [0, y(-0.1) - o0[1], -0.1 - o0[2]], [0, y(-0.2) - o0[1], -0.2 - o0[2]], 0.026, M2.belt); part(bn[0], BOX(0.03, 0.012, 0.03), M2.buck, 0, y(-0.1) + 0.006 - o0[1], -0.1 - o0[2]); }
  root.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); sk.receiveShadow = true;
  // the legs: lengths and resting angles in the side plane, for the two-bone reckoning in dogLeg
  const ph = (a, b) => Math.atan2(b[2] - a[2], b[1] - a[1]), ln = (a, b) => Math.hypot(b[2] - a[2], b[1] - a[1]), legs = [4, 7, 10, 13].map(i => { const A = DOG_B[i].slice(1), B = DOG_B[i + 1].slice(1), C = DOG_B[i + 2].slice(1), back = i > 9, F = [0, 0.027, back ? 0.345 : -0.21]; return { b: [bn[i], bn[i + 1], bn[i + 2]], A, L1: ln(A, B), L2: ln(B, C), p1: ph(A, B), p2: ph(B, C), fy: C[1] - F[1], fz: C[2] - F[2], F, back, s: Math.sign(A[0]) }; });
  return { root, all, bn, legs, ph: 0, sit: 0, sn: 0, bk: 0, lie: 0, mv: 0 };
}
// one leg: the paw stands at fy, fz (in the frame of the body), the lower part turned by a from rest; body: the turn of the trunk about the hips
function dogLeg(l, by, bt, fy, fz, a) {
  const H = DOG_B[0], c = Math.cos(bt), s = Math.sin(bt), ry = l.A[1] - H[2], rz = l.A[2] - H[3], hy = by + ry * c - rz * s, hz = H[3] + ry * s + rz * c, ca = Math.cos(a), sa = Math.sin(a), ty = fy + l.fy * ca - l.fz * sa - hy, tz = fz + l.fy * sa + l.fz * ca - hz;
  const d = clamp(Math.hypot(ty, tz), Math.abs(l.L1 - l.L2) + 0.01, l.L1 + l.L2 - 0.003), g = Math.acos(clamp((l.L1 * l.L1 + d * d - l.L2 * l.L2) / (2 * l.L1 * d), -1, 1)), t = Math.atan2(tz, ty), u = t + (l.back ? 1 : -1) * g, w = Math.atan2(Math.sin(t) * d - Math.sin(u) * l.L1, Math.cos(t) * d - Math.cos(u) * l.L1), r1 = wrapA(u - l.p1), r2 = wrapA(w - l.p2); l.b[0].rotation.x = r1 - bt; l.b[1].rotation.x = r2 - r1; l.b[2].rotation.x = a - r2;
}
const dogFloor = (x, z, y) => rgFloor(x, z, y);
function dogNew() {
  dogGone(); const B = PL.body, x = B.pos.x + Math.cos(PL.yaw) * 1.2, z = B.pos.z - Math.sin(PL.yaw) * 1.2; const D = DOG.d = { m: dogBuild(), p: V3(x, 0, z), yaw: PL.yaw, v: 0, st: 'seek', T: null, seen: new Set(), t: 0, zig: 1, zt: 0, hp: DOG.hp, alive: true, pant: 0, idle: 0 }; D.p.y = dogFloor(x, z, B.pos.y); scene.add(D.m.root); return D;
}
function dogGone() { if (DOG.d) scene.remove(DOG.d.m.root); DOG.d = null; dogFlag(null); }
function dogFlag(at) {   // the little red flag of the sappers
  if (!at) { if (DOG.flag) DOG.flag.visible = false; return; } if (!DOG.flag) { const g = DOG.flag = new THREE.Group(); part(g, CYL(0.006, 0.006, 0.62, 6), smat(0xb8b4a4, 0.6), 0, 0.31, 0); const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.6, 0, 0, 0.44, 0, 0.21, 0.52, 0.02], 3)); f.computeVertexNormals(); g.add(new THREE.Mesh(f, new THREE.MeshStandardMaterial({ color: 0xb01c14, roughness: 0.9, side: THREE.DoubleSide }))); }
  if (!DOG.flag.parent) scene.add(DOG.flag); DOG.flag.visible = true; DOG.flag.position.copy(at);
}
// what it can smell: explosive laid by others; pits with stakes have none
const dogLive = q => q.t ? q.t.armed && TRAPS.includes(q.t) : SMN.L.includes(q.m) && !(q.m.fall > 0.1);
function dogSmell(D) {
  let b = null, bd = DOG.nose; const see = (key, x, z, q) => { if (D.seen.has(key)) return; const d = Math.hypot(x - D.p.x, z - D.p.z); if (d < bd) { bd = d; b = { key, x, z, ...q }; } };
  for (const t of TRAPS) if (t.armed && t.kind !== 'punji' && t.side !== PL.side) { if (t.b) see(t, (t.pos.x + t.b.x) / 2, (t.pos.z + t.b.z) / 2, { t }); else see(t, t.pos.x, t.pos.z, { t }); } for (const m of SMN.L) if (m.side !== PL.side && !(m.fall > 0.1)) see(m, m.x, m.z, { m });
  return b && Math.random() < 0.3 + 0.7 * (1 - bd / DOG.nose) ? b : null;
}
SND.bark = function (p, v = 1) { const s = spot(p, 1.5 * v, 220); if (!s) return; const f = rand(0.92, 1.08); tone(s.n, s.t, 'sawtooth', 560 * f, 230 * f, 0.13, 0.34, 0.006); tone(s.n, s.t, 'square', 830 * f, 340 * f, 0.1, 0.1, 0.006); burst(s.n, s.t, 'bandpass', 1050 * f, 1.6, 0.15, 0.9, 0.006); burst(s.n, s.t, 'bandpass', 2500 * f, 2, 0.09, 0.35, 0.004); };
SND.whine = function (p) { const s = spot(p, 0.8, 90); if (!s) return; tone(s.n, s.t, 'triangle', 980, 620, 0.5, 0.22, 0.06); tone(s.n, s.t + 0.55, 'triangle', 900, 480, 0.7, 0.18, 0.08); };
function dogStep(D, x, z, v, dt) {   // true: it is there
  const dx = x - D.p.x, dz = z - D.p.z, d = Math.hypot(dx, dz); if (d < 0.25) { D.v = Math.max(0, D.v - dt * 14); return true; }
  const w = Math.atan2(-dx, -dz), e = wrapA(w - D.yaw); D.yaw += clamp(e, -dt * 5.5, dt * 5.5); D.v = lerp(D.v, Math.min(v, d * 3 + 0.6) * (Math.abs(e) > 1.2 ? 0.35 : 1), Math.min(1, dt * 5)); const ox = D.p.x, oz = D.p.z; D.p.x -= Math.sin(D.yaw) * D.v * dt; D.p.z -= Math.cos(D.yaw) * D.v * dt;
  const wi = COL_IN; COL_IN = true; try { collideCircle(D.p, 0.24, 0.7); } finally { COL_IN = wi; } if (Math.hypot(D.p.x - ox, D.p.z - oz) < D.v * dt * 0.25) { D.stk = (D.stk || 0) + dt; if (D.stk > 0.5) { D.stk = 0; D.zig = -D.zig; D.zt = 1.2; } } else D.stk = 0; return false;
}
function dogThink(D, dt) {
  const B = PL.body, far = Math.hypot(D.p.x - B.pos.x, D.p.z - B.pos.z); D.t -= dt;
  if (far > 45 || Math.abs(D.p.y - B.pos.y) > 5 && far < 6) { D.p.set(B.pos.x + Math.sin(PL.yaw) * 1.6, 0, B.pos.z + Math.cos(PL.yaw) * 1.6); D.p.y = dogFloor(D.p.x, D.p.z, B.pos.y); D.st = 'seek'; D.T = null; dogFlag(null); }
  if (D.T && !dogLive(D.T)) { D.T = null; D.st = 'seek'; D.glad = 2.5; dogFlag(null); }
  if (D.st === 'seek' && D.t <= 0) { D.t = 0.35; const q = PL.swim ? null : dogSmell(D); if (q) { D.T = q; D.seen.add(q.key); D.st = 'go'; } }
  if (D.T) {
    const T = D.T, ax = B.pos.x - T.x, az = B.pos.z - T.z, L = Math.hypot(ax, az) || 1; if (!T.at) T.at = [T.x + ax / L * DOG.sit, T.z + az / L * DOG.sit];
    if (L > 24) { D.T = null; D.st = 'seek'; dogFlag(null); return; }
    if (D.st === 'go') { D.sniff = 1; if (dogStep(D, T.at[0], T.at[1], 4.2, dt)) { D.st = 'sit'; D.bn = 3; D.bt = 0.5; dogFlag(V3(T.x, heightAt(T.x, T.z), T.z)); } return; }
    const w = Math.atan2(-(T.x - D.p.x), -(T.z - D.p.z)); D.yaw = angLerp(D.yaw, w, Math.min(1, dt * 6)); D.v = 0; if ((D.bt -= dt) <= 0) { if (D.bn > 0) { D.bn--; D.bt = D.bn ? rand(0.32, 0.5) : rand(7, 12); D.m.bk = 1; SND.bark(D.p); } else D.bn = L < 9 ? 1 : 2; } return;
  }
  // in front of the man, from side to side, nose down; when he stands still it comes and sits by him
  const sp = B.spd || 0; D.idle = sp > 0.4 ? 0 : D.idle + dt; if (D.idle > 2.5) { D.sniff = 0; const s = D.side || (D.side = 1); if (dogStep(D, B.pos.x + Math.cos(PL.yaw) * 1.1 * s - Math.sin(PL.yaw) * 0.9, B.pos.z - Math.sin(PL.yaw) * 1.1 * s - Math.cos(PL.yaw) * 0.9, far > 6 ? DOG.run : 2.4, dt)) D.st2 = 'sit'; else if (far > 2.6) D.st2 = ''; return; }
  D.st2 = ''; if ((D.zt -= dt) <= 0) { D.zt = rand(0.9, 1.8); D.zig = -D.zig; } const a = PL.yaw, f = sp > 4 ? 7 : 5, k = D.zig * 3; D.sniff = far < 12 ? 1 : 0; dogStep(D, B.pos.x - Math.sin(a) * f + Math.cos(a) * k, B.pos.z - Math.cos(a) * f - Math.sin(a) * k, far > 9 ? DOG.run : Math.min(DOG.run, 2.4 + sp), dt);
}
function dogPose(D, dt) {
  const m = D.m, sit = D.st === 'sit' || D.st2 === 'sit' ? 1 : 0, R = m.root, k = Math.min(1, dt * 7); m.sit = lerp(m.sit, sit, k); m.sn = lerp(m.sn, D.sniff && !sit ? 1 : 0, Math.min(1, dt * 4)); m.bk = Math.max(0, m.bk - dt * 6); if (D.glad > 0) D.glad -= dt;
  R.position.copy(D.p); R.rotation.y = D.yaw; const hz = Math.sin(D.yaw) * 0.3, cz = Math.cos(D.yaw) * 0.3, g0 = dogFloor(D.p.x - hz, D.p.z - cz, D.p.y + 0.2), g1 = dogFloor(D.p.x + hz, D.p.z + cz, D.p.y + 0.2); R.rotation.order = 'YXZ'; R.rotation.x = lerp(R.rotation.x, clamp(Math.atan2(g0 - g1, 0.6), -0.6, 0.6), k);
  const H = DOG_B[0], bn = m.bn, T = GAME.t; if (!D.alive) { m.lie = Math.min(1, m.lie + dt * 2.5); m.all.rotation.z = m.lie * 1.5; m.all.position.set(m.lie * 0.42, m.lie * 0.1, 0); bn[2].rotation.x = -0.25 * m.lie; for (const l of m.legs) dogLeg(l, H[2], 0, l.F[1] + 0.03, l.F[2] - 0.06 * l.s, 0.3); return; }
  const v = D.v, mv = m.mv = lerp(m.mv, clamp(v / 0.7, 0, 1), k), run = smooth(4, 5.4, v), st = 0.62 + v * 0.31, duty = lerp(0.62, 0.34, clamp(v / 5.5, 0, 1)), s = m.sit; m.ph = (m.ph + dt * v / st) % 1;
  const gp = m.ph * 6.2832, bt = s * 0.72 + Math.sin(gp + 0.8) * 0.085 * run, by = lerp(H[2] + (-0.012 + Math.abs(Math.sin(gp)) * 0.022) * mv - 0.025 * m.sn + Math.sin(gp + 2) * 0.03 * run, 0.165, s); bn[0].position.y = by; bn[0].rotation.x = bt; bn[0].rotation.z = Math.sin(gp) * 0.025 * mv * (1 - run);
  m.legs.forEach((l, i) => {
    const dg = l.back === l.s > 0 ? 0 : 0.5, p = (m.ph + lerp(dg, (l.back ? 0.55 : 0) + l.s * 0.055, run > 0.5 ? 1 : 0) + 1) % 1, R = st * duty * 0.5; let y = l.F[1], z = l.F[2], a = 0;   // on the ground the paw stays where it is, in the air it swings on
    if (p < duty) { const t = p / duty; z += lerp(-R, R, t) * mv; a = (t > 0.7 ? (t - 0.7) * 1.9 : 0) * mv; y += a * 0.03; } else { const t = (p - duty) / (1 - duty), e = t * t * (3 - 2 * t); z += lerp(R, -R, e) * mv; y += Math.sin(t * Math.PI) * lerp(0.07, 0.15, run) * mv; a = Math.sin(Math.min(1, t * 1.25) * Math.PI) * lerp(0.9, 1.3, run) * mv; }
    if (s > 0.001) { const q = l.back ? [0.03, 0.17, 1.15] : [l.F[1], -0.085, 0]; y = lerp(y, q[0], s); z = lerp(z, q[1], s); a = lerp(a, q[2], s); } dogLeg(l, by, bt, y, z, a);
  });
  bn[1].rotation.x = lerp(lerp(0, -0.85, m.sn) + Math.sin(gp) * 0.06 * mv, -0.45, s) - run * 0.3 + m.bk * 0.14; bn[2].rotation.x = lerp(0.2 * m.sn + 0.1, -0.2, s) + Math.sin(T * 9) * 0.03 * m.sn + run * 0.25; bn[2].rotation.y = s ? Math.sin(T * 0.7) * 0.12 : Math.sin(T * 2.3) * 0.2 * m.sn; bn[3].rotation.x = -(m.bk * 0.5 + (v > 3 || s > 0.5 ? 0.2 + Math.sin(T * 17) * 0.05 : 0.02));
  const wag = (D.glad > 0 ? 0.55 : s ? 0.18 : 0.08) * Math.sin(T * (D.glad > 0 ? 15 : 7)); for (let i = 16; i < 19; i++) { bn[i].rotation.x = i === 16 ? lerp(-0.15 - mv * 0.3 - run * 0.5, -1.05, s) : lerp(-0.1 - mv * 0.12, -0.1, s); bn[i].rotation.y = wag; }
  if ((D.pant -= dt) <= 0 && v > 2.5 && camera.position.distanceToSquared(D.p) < 90) { D.pant = 0.34; const q = spot(D.p, 0.22, 14); if (q) burst(q.n, q.t, 'bandpass', 1700, 1.2, 0.14, 0.3, 0.03); }
}
function dogTick(dt) {
  const D = DOG.d; if (!D) return; if (!PL.body || GAME.state === 'menu') return dogGone(); const off = !!(PL.veh || PL.ride || PL.armor || PL.chute);
  D.m.root.visible = !off || !D.alive; if (!D.alive) { if (camera.position.distanceToSquared(D.p) < 1e4) dogPose(D, dt); return; } if (off) { D.off = true; D.T = null; D.st = 'seek'; dogFlag(null); return; }
  if (D.off) { D.off = false; const B = PL.body; D.p.set(B.pos.x + Math.cos(PL.yaw) * 1.2, 0, B.pos.z - Math.sin(PL.yaw) * 1.2); D.p.y = dogFloor(D.p.x, D.p.z, B.pos.y); }
  if (PL.body.alive) dogThink(D, dt); else { D.v = 0; D.st2 = 'sit'; D.T = null; D.st = 'seek'; } const g = dogFloor(D.p.x, D.p.z, D.p.y + 0.3), w = waterAt(D.p.x, D.p.z); D.p.y = lerp(D.p.y, Math.max(g, w - 0.5), Math.min(1, dt * 14)); dogPose(D, dt);
}
{ const f = spawnPlayerBattle; spawnPlayerBattle = function (L) { const r = f(L); if (dogFor()) dogNew(); else dogGone(); return r; }; }
{ const f = updateUnits; updateUnits = function (dt) { f(dt); if (DOG.d) guard('dog', () => dogTick(dt)); }; }
{ const f = clearWorld; clearWorld = function () { dogGone(); f(); }; }
{ const f = blast; blast = function (p, size, radius, dmg, ...a) {
  const D = DOG.d, d = D && D.alive ? Math.hypot(D.p.x - p.x, D.p.y + 0.4 - p.y, D.p.z - p.z) : 1e9, r = f(p, size, radius, dmg, ...a);
  if (d < radius && !D.off) { D.hp -= dmg * (1 - d / radius) ** 1.6; if (D.hp <= 0) { D.alive = false; D.T = null; dogFlag(null); SND.whine(D.p); } else SND.whine(D.p); } return r;
}; }
for (const c of CHARS.sov) if (c.id === 'sapper') c.desc = { ru: 'С ним собака: находит мины и садится перед ними. Мины ТМ-62 и растяжки, снимает ловушки вдвое быстрее.', uk: 'З ним собака: знаходить міни й сідає перед ними. Міни ТМ-62 і розтяжки, знімає пастки вдвічі швидше.', en: 'Has a dog that finds mines and sits down in front of them. TM-62 mines and tripwires, clears traps twice as fast.' };

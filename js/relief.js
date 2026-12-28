'use strict';
// ======================= THE RELIEF =======================
// The mountains: ridges that branch into spurs, a valley edge that winds, and then water. Thousands of drops run down the slopes,
// cut gullies into them and leave what they carried on the fans at the foot. The river, the road, the places and the runways
// are left as they were: RLF.mask says how much of the water's work each point takes.
const RLF = { mask: null, ms: 0 };
function rlfRidge(x, z) {   // sharp crests, smooth between them; the small ridges grow only out of the big ones
  let s = 0, a = 1, f = 1, w = 1;
  for (let i = 0; i < 5; i++) { let n = Math.max(0, 1 - Math.abs(noise2(x * f, z * f)) * 1.55); n = n ** 1.55 * w; s += n * a; w = Math.min(1, n * 1.8); a *= 0.43; f *= 2.07; }
  return s / 1.55;
}
rawH = function (x, z) {
  const W = MAP.width(z), d0 = Math.abs(x - riverX(z)), d = d0 + (d0 > W * 0.3 ? noise2(x / 330 + 40, z / 330 - 17) * W * 0.6 * smooth(W * 0.3, W * 0.8, d0) : 0);   // the foot of the mountains winds: spurs and side valleys
  let m;
  if (MAP.big) {   // open country with massifs standing apart, a wall of mountains only at the edge of the world
    m = smooth(0.05, 0.3, fbm(x / 3100 + 11, z / 3100 - 5, 3)) * smooth(W * 0.6, W * 2.4, d);
    if (m > 0) for (const F of MAP._flat) { const df = Math.hypot(x - F.x, z - F.z); if (df < F.r + 900) m *= smooth(F.r + 120, F.r + 900, df); }
    m = Math.max(m, smooth(WORLD.play - 500, WORLD.play + 200, Math.max(Math.abs(x), Math.abs(z))));
  } else m = smooth(W * 0.45, W * 1.9, d);
  m = Math.max(m, smooth(MAP.ends, MAP.ends + 300, Math.abs(z)));
  if (MAP.sea) m *= smooth(-120, -420, x - MAP.sea.x(z));
  let h = floorH(x, z), k = smooth(0.04, 0.3, m);
  if (m > 0) {
    const wx = x + 110 * noise2(x / 430, z / 430 + 5), wz = z + 110 * noise2(x / 430 + 9, z / 430);
    h += MAP.mount * (m ** 1.25 * (80 + 400 * rlfRidge(wx / 860 + 3, wz / 860)) + fbm(x / 70, z / 70, 3) * 14 * m);
  }
  h += hillsAt(x, z);
  const rd = Math.abs(x - roadX(z)); if (rd < 45) { k *= smooth(16, 45, rd); if (rd < 16) h = lerp(h, floorH(roadX(z), z) + hillsAt(roadX(z), z) + 0.6, 1 - smooth(5, 16, rd)); }
  if (k > 0) k *= smooth(95, 150, d0);
  if (MAP.fields) { AERO.open = 1; h = aeroCap(x, z, h); k *= AERO.open; }
  for (const F of MAP._flat) {
    const df = Math.hypot(x - F.x, z - F.z); if (df > F.r + F.e + 40) continue; k *= smooth(F.r + F.e, F.r + F.e + 40, df); if (df > F.r + F.e) continue;
    h = lerp(h, F.h + fbm(x / 60, z / 60, 2) * F.rough, 1 - smooth(F.r, F.r + F.e, df));
  }
  if (MAP.airfield) {
    const A = MAP.airfield, e = Math.max(Math.abs(x - A.x - 50) - 150, Math.abs(z - A.z) - A.len / 2 - 60);
    if (e < 170) k *= smooth(120, 170, e); if (e < 120) h = lerp(h, A.h, 1 - smooth(0, 120, e));
  }
  if (MAP.fields) h = aeroLevel(x, z, h);
  if (RLF.mask) { const i = Math.round((x + WORLD.size / 2) / WORLD.cell), j = Math.round((z + WORLD.size / 2) / WORLD.cell); RLF.mask[j * HN + i] = k; }
  return h;
};
// the water: every drop starts on a mountain, goes where the slope leads it, takes ground where it is fast and leaves it where it is slow
function rlfErode(seed) {
  const t0 = performance.now(), M = RLF.mask, C = WORLD.cell, N = HN, H = new Float32Array(HG.length), L = []; let sd = seed * 131 + 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < HG.length; i++) { H[i] = HG[i] / C; if (M[i] > 0.15) L.push(i); }
  // ground steeper than it can hold slides down first: no needles, straight slopes of scree under the crests
  for (let p = 0, P = N > 1000 ? 5 : 14; p < P; p++) for (const k of L) {
    const x = k % N; if (x < 2 || x > N - 3 || k < 2 * N || k > (N - 2) * N) continue; let b = k + 1, m = H[b]; if (H[k - 1] < m) m = H[b = k - 1]; if (H[k + N] < m) m = H[b = k + N]; if (H[k - N] < m) m = H[b = k - N];
    const d = H[k] - m - 0.92; if (d > 0) { H[k] -= d * 0.42; H[b] += d * 0.42 * (M[b] > 0.1 ? 1 : 0); }
  }
  const n = Math.min(L.length * 0.9, 90000 + L.length * 0.16) | 0, BR = []; { let s = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const w = 2.4 - Math.hypot(a, b); if (w > 0) { BR.push([b * N + a, w]); s += w; } } for (const q of BR) q[1] /= s; }
  const bo = Int32Array.from(BR, q => q[0]), bw = Float32Array.from(BR, q => q[1]), nb = bo.length;
  for (let q = 0; q < n; q++) {
    const s = L[(rn() * L.length) | 0]; let x = s % N + rn(), y = ((s / N) | 0) + rn(), dx = 0, dy = 0, v = 1, w = 1, c = 0;
    for (let t = 0; t < 44; t++) {
      const i = x | 0, j = y | 0; if (i < 3 || j < 3 || i > N - 5 || j > N - 5) break;
      const k = j * N + i, u = x - i, e = y - j, a = H[k], b = H[k + 1], f = H[k + N], g = H[k + N + 1];
      const gx = (b - a) * (1 - e) + (g - f) * e, gy = (f - a) * (1 - u) + (g - b) * u, h0 = (a * (1 - u) + b * u) * (1 - e) + (f * (1 - u) + g * u) * e;
      dx = dx * 0.08 - gx * 0.92; dy = dy * 0.08 - gy * 0.92; const l = Math.sqrt(dx * dx + dy * dy); if (l < 1e-6) break; dx /= l; dy /= l; x += dx; y += dy;
      const i2 = x | 0, j2 = y | 0; if (i2 < 3 || j2 < 3 || i2 > N - 5 || j2 > N - 5) break;
      const k2 = j2 * N + i2, u2 = x - i2, e2 = y - j2, h1 = (H[k2] * (1 - u2) + H[k2 + 1] * u2) * (1 - e2) + (H[k2 + N] * (1 - u2) + H[k2 + N + 1] * u2) * e2, dh = h1 - h0;
      const cap = Math.max(-dh, 0.015) * v * w * 3.2;
      if (c > cap || dh > 0) { const p = dh > 0 ? Math.min(dh, c) : (c - cap) * 0.3; c -= p; H[k] += p * (1 - u) * (1 - e); H[k + 1] += p * u * (1 - e); H[k + N] += p * (1 - u) * e; H[k + N + 1] += p * u * e; }
      else { const p = Math.min((cap - c) * 0.34, -dh); c += p; for (let r = 0; r < nb; r++) H[k + bo[r]] -= p * bw[r]; }
      v = Math.sqrt(Math.max(0.05, v * v - dh * 4)); w *= 0.975;
    }
  }
  for (let i = 0; i < HG.length; i++) if (M[i] > 0) HG[i] += (H[i] * C - HG[i]) * M[i];
  RLF.ms = Math.round(performance.now() - t0); RLF.n = n;
}
const _rlCarve = riverCarve;   // called when the height grid is filled and nothing stands on it
riverCarve = function (def) { rlfErode(def.seed); RLF.mask = null; return _rlCarve(def); };
const _rlMap = buildMap;
buildMap = function (id) { if (!(MAP && MAP.id === id)) { const n = (MAPS[id].n || 400) + 1; RLF.mask = new Float32Array(n * n); } return _rlMap(id); };
// the look: darker and greener in the gullies, pale on the crests, snow lies in the hollows and is blown off the ribs
const _rlAttr = groundAttr;
groundAttr = function (x, z, h, def, sp, ti, k) {
  _rlAttr(x, z, h, def, sp, ti, k); const rk = sp[k * 3 + 1]; if (rk < 0.03) return;
  const C = WORLD.cell, i = clamp(Math.round((x + WORLD.size / 2) / C), 3, HN - 4), j = clamp(Math.round((z + WORLD.size / 2) / C), 3, HN - 4), q = j * HN + i;
  const cv = ((HG[q + 3] + HG[q - 3] + HG[q + 3 * HN] + HG[q - 3 * HN]) * 0.25 - h) * 10 / C + ((HG[q + 1] + HG[q - 1] + HG[q + HN] + HG[q - HN]) * 0.25 - h) * 20 / C, f = clamp(cv * 0.05, -1, 1) * Math.min(1, rk * 1.5);
  const g = def.biome === 'desert' ? 0 : Math.max(0, f) * (h < 260 ? 1 : 0.3), s = 1 - (f > 0 ? 0.34 : 0.24) * f;
  ti[k * 4] *= s * (1 - 0.12 * g); ti[k * 4 + 1] *= s * (1 + 0.03 * g); ti[k * 4 + 2] *= s * (1 - 0.14 * g);
  if (f > 0.25) { const t = (f - 0.25) * 0.5; sp[k * 3 + 1] -= rk * t; sp[k * 3] += rk * t; }   // earth and scree gather in the gullies
  const sn = ti[k * 4 + 3]; if (sn > 0.02) ti[k * 4 + 3] = clamp(sn + f * (def.look === 'winter' ? 0.3 : 0.55), 0, 1);
};

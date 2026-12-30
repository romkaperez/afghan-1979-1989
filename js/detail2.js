'use strict';
// ======================= FINER STILL =======================
// A second layer over detail.js: weld beads, bolts, hinges, spare links, stowage and exhausts on the armour; arches, bars,
// louvres and lashings on the cars; flaps, hinge fairings, scoops, vanes and gun ports on the aircraft; the works of a
// rotor head; and what a soldier carries. All of it is merged into the near models only: from a distance nothing changes.
const D2 = { num: {} };
const d2Bolts = (a, x, y, z, r, n, up = true, mat = M.steel) => { for (let i = 0; i < n; i++) { const q = i / n * 6.283, u = Math.cos(q) * r, v = Math.sin(q) * r; if (up) part(a, CYL(0.012, 0.014, 0.014, 5), mat, x + u, y, z + v); else part(a, CYL(0.012, 0.014, 0.014, 5), mat, x, y + u, z + v, 0, 0, Math.PI / 2); } };
const d2Ok = (...v) => v.every(q => q !== null && q !== undefined && isFinite(q));
// a hatch with its hinge, handle, rim and bolts, lying on whatever is under it
const d2Hatch = (a, S, x, z, r, mat) => { const y = S.top(x, z), y2 = S.top(x + r, z), y3 = S.top(x, z + r); if (!d2Ok(y, y2, y3) || Math.abs(y - y2) + Math.abs(y - y3) > 0.12) return; part(a, CYL(r, r * 1.03, 0.045, 18), mat, x, y + 0.02, z); const t = new THREE.TorusGeometry(r * 1.05, 0.013, 4, 20); part(a, t, M.steel, x, y + 0.01, z, Math.PI / 2); for (const s of [-1, 1]) tubeX(a, 0.02, 0.09, M.steel, x + s * r * 0.45, y + 0.045, z + r * 1.02, 6); dHandle(a, x, y + 0.04, z - r * 0.35, r * 0.7); d2Bolts(a, x, y + 0.047, z, r * 0.82, 10); };
// a weld bead or a gutter that follows the surface along the hull
const d2Seam = (a, S, x, z0, z1, t, mat) => { let p = null; for (let z = z0; z <= z1; z += 0.22) { const y = S.top(x, z); if (y === null) { p = null; continue; } const q = [x, y + t * 0.3, z]; if (p && Math.abs(p[1] - q[1]) < 0.16) barTo(a, p, q, t, mat); p = q; } };
const d2Links = (a, x, y, z, n, rx, ax = 'x') => { for (let i = 0; i < n; i++) { const g = part(a, BOX(0.4, 0.05, 0.14), M.steel, x + (ax === 'x' ? 0 : i * 0.15), y, z + (ax === 'x' ? i * 0.16 : 0), rx); g.updateMatrix(); part(a, BOX(0.34, 0.035, 0.03), M.track, x + (ax === 'x' ? 0 : i * 0.15), y + 0.035, z + (ax === 'x' ? i * 0.16 : 0), rx); for (const s of [-1, 1]) part(a, BOX(0.05, 0.06, 0.17), M.track, x + s * 0.16, y, z + (ax === 'x' ? i * 0.16 : 0), rx); } };
const d2Box = (a, S, x, z, w, h, d, mat) => { const y = S.top(x, z); if (y === null) return; part(a, BOX(w, h, d), mat, x, y + h / 2, z); part(a, BOX(w + 0.02, 0.02, d + 0.02), mat, x, y + h * 0.82, z); for (const s of [-1, 1]) { part(a, BOX(0.045, 0.07, 0.015), M.steel, x + s * w * 0.3, y + h * 0.78, z + d / 2 + 0.008); part(a, BOX(0.045, 0.07, 0.015), M.steel, x + s * w * 0.3, y + h * 0.78, z - d / 2 - 0.008); } };
const d2Roll = (a, S, x, z, len, r, mat = M.tarp) => { const y = S.top(x, z); if (y === null) return; tubeX(a, r, len, mat, x, y + r, z, 10); tubeX(a, r * 0.45, len + 0.02, M.greenD, x, y + r, z, 8); for (const s of [-1, 1]) tubeX(a, r * 1.06, 0.03, M.black, x + s * len * 0.3, y + r, z, 10); };

// All the probing rays run along an axis, so the triangles are sorted into flat grids once: hundreds of times faster than a raycast.
const _detSurf = detSurf;
detSurf = function (g, marks) {
  const T = [], v = V3(), bb = new THREE.Box3();
  for (const o of g.children) {
    if (!o.isMesh || (o.material.transparent && o.material !== M.glass)) continue; o.updateMatrix(); const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count, mk = o.material === M.star || o.material === M.mark;
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(o.matrix); bb.expandByPoint(v); if (!mk || marks) T.push(v.x, v.y, v.z); }
  }
  const N = 40, grids = [], mn = [bb.min.x, bb.min.y, bb.min.z], mx = [bb.max.x, bb.max.y, bb.max.z]; let slow = null;
  const grid = ax => {   // looking along the axis ax; u and w are the other two
    if (grids[ax]) return grids[ax]; const u = (ax + 1) % 3, w = (ax + 2) % 3, su = N / Math.max(1e-6, mx[u] - mn[u]), sw = N / Math.max(1e-6, mx[w] - mn[w]), C = Array.from({ length: N * N }, () => []), q = k => clamp(Math.floor(k), 0, N - 1);
    for (let t = 0; t < T.length; t += 9) { const a = T[t + u], b = T[t + 3 + u], c = T[t + 6 + u], d = T[t + w], e = T[t + 3 + w], f = T[t + 6 + w]; if (Math.abs((b - a) * (f - d) - (c - a) * (e - d)) < 1e-9) continue; const u1 = q((Math.max(a, b, c) - mn[u]) * su), w1 = q((Math.max(d, e, f) - mn[w]) * sw), w0 = q((Math.min(d, e, f) - mn[w]) * sw); for (let i = q((Math.min(a, b, c) - mn[u]) * su); i <= u1; i++) for (let j = w0; j <= w1; j++) C[i * N + j].push(t); }
    return grids[ax] = { u, w, su, sw, C };
  };
  const cast = (ax, s, p, r) => {   // the outermost surface from the side s
    const G = grid(ax), { u, w } = G; if (p < mn[u] || p > mx[u] || r < mn[w] || r > mx[w]) return null; let best = null;
    for (const t of G.C[Math.min(N - 1, Math.floor((p - mn[u]) * G.su)) * N + Math.min(N - 1, Math.floor((r - mn[w]) * G.sw))]) {
      const a = T[t + u], d = T[t + w], b1 = T[t + 3 + u] - a, b2 = T[t + 3 + w] - d, c1 = T[t + 6 + u] - a, c2 = T[t + 6 + w] - d, D = b1 * c2 - c1 * b2, pu = p - a, pw = r - d, i = (pu * c2 - c1 * pw) / D, j = (b1 * pw - pu * b2) / D;
      if (i < -1e-6 || j < -1e-6 || i + j > 1.000001) continue; const h = T[t + ax] + i * (T[t + 3 + ax] - T[t + ax]) + j * (T[t + 6 + ax] - T[t + ax]); if (best === null || (h - best) * s > 0) best = h;
    }
    return best;
  };
  return { bb, hit: (...a) => (slow || (slow = _detSurf(g))).hit(...a), top: (x, z) => cast(1, 1, z, x), bot: (x, z) => cast(1, -1, z, x), side: (s, y, z) => cast(0, s, y, z), end: (s, x, y) => cast(2, s, x, y) };
};

const _d2Ground = detGround;
detGround = function (t, m, A) {
  _d2Ground(t, m, A); const a = A.hull, S = A.S, b = S.bb, h = m.half, W = h.x, zF = b.min.z, zB = b.max.z, hull = m.root.children[0], trk = !!hull.children.find(o => o.material === M.track);
  const paint = ['m60', 'm1', 'm109', 'm113', 'm901', 'm163', 'chap', 'mlrs', 'jeep'].includes(t) ? M.wolive : M.green, dark = paint === M.wolive ? M.wolive : M.greenD;
  if (['zil', 'zilf', 'zila', 'zilw', 'fuel', 'grad'].includes(t)) {
    for (const s of [-1, 1]) {
      for (const z of [-2.45, 1.0, 2.4]) { const g = new THREE.CylinderGeometry(0.72, 0.72, 0.46, 14, 1, true, 0, Math.PI); g.rotateZ(Math.PI / 2); g.rotateX(z < 0 ? 0 : 0); const q = part(a, new THREE.TorusGeometry(0.7, 0.035, 5, 16, Math.PI), z < 0 ? M.green : M.black, s * 1.19, 0.55, z, 0, Math.PI / 2, 0); if (z < 0) part(a, new THREE.TorusGeometry(0.7, 0.03, 5, 16, Math.PI), M.green, s * 0.86, 0.55, z, 0, Math.PI / 2, 0); }
      for (let i = 0; i < 6; i++) part(a, BOX(0.02, 0.32, 0.045), M.black, s * 0.955, 1.62, -3.1 + i * 0.12, 0, 0, 0);   // bonnet louvres
      part(a, BOX(0.02, 0.03, 1.4), M.steel, s * 0.955, 1.92, -2.65); for (const z of [-3.1, -2.2]) part(a, BOX(0.03, 0.09, 0.05), M.steel, s * 0.965, 1.86, z);
      const L = part(a, new THREE.TorusGeometry(0.15, 0.022, 6, 16), M.steel, s * 0.7, 1.55, -3.44); L.updateMatrix(); part(a, CYL(0.13, 0.13, 0.05, 16), M.light, s * 0.7, 1.55, -3.42, Math.PI / 2); for (const k of [-0.05, 0.05]) { part(a, BOX(0.28, 0.012, 0.012), M.steel, s * 0.7, 1.55 + k, -3.5); part(a, BOX(0.012, 0.28, 0.012), M.steel, s * 0.7 + k, 1.55, -3.5); }
      part(a, BOX(0.09, 0.09, 0.05), DET.amber, s * 1.08, 1.43, -3.02); part(a, BOX(0.09, 0.3, 0.06), M.steel, s * 0.62, 0.92, -3.52);
      part(a, BOX(0.06, 0.6, 0.06), M.glass, s * 0.02, 2.3, -2.16); barTo(a, [s * 1.2, 2.66, -2.05], [s * 1.2, 2.66, -0.62], 0.03, M.black);
      tubeX(a, 0.05, 0.03, M.steel, s * 1.22, 1.0, 0.2, 8); part(a, BOX(0.05, 0.02, 0.55), M.steel, s * 1.22, 1.72, 0.2);
    }
    part(a, BOX(0.05, 0.62, 0.05), M.black, 0, 2.3, -2.16); part(a, BOX(2.2, 0.05, 0.06), M.black, 0, 1.97, -2.12); part(a, BOX(2.2, 0.05, 0.06), M.black, 0, 2.62, -2.03); part(a, BOX(2.3, 0.05, 0.28), M.green, 0, 2.69, -2.2, -0.15);   // the window's frame and the peak
    tubeX(a, 0.09, 0.32, M.steel, 0, 0.98, -3.5, 10); for (let i = 0; i < 6; i++) tubeX(a, 0.105, 0.012, M.black, -0.13 + i * 0.05, 0.98, -3.5, 10);   // the winch
    part(a, BOX(0.52, 0.12, 0.02), M.light, 0, 0.72, -3.42); tubeX(a, 0.36, 0.25, M.rubber, -0.7, 1.55, -0.42, 16); part(a, CYL(0.05, 0.05, 1.5, 8), M.steel, 1.05, 2.2, -0.5); part(a, CYL(0.07, 0.07, 0.6, 10), M.black, 1.05, 2.2, -0.5);   // spare wheel, exhaust
    if (t === 'zil') {
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = -0.3 + i * 0.47; barTo(a, [s * 1.215, 2.0, z], [s * 1.235, 1.62, z + 0.12], 0.012, M.wood); part(a, BOX(0.04, 0.05, 0.03), M.steel, s * 1.24, 1.6, z + 0.12); }
      for (const s of [-1, 1]) part(a, BOX(0.015, 0.05, 3.95), M.wood, s * 1.21, 2.0, 1.6); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) part(a, BOX(0.03, 0.9, 0.04), M.tarp, s * 1.205, 2.45, -0.3 + i * 0.95);
      part(a, BOX(2.3, 0.02, 0.05), M.steel, 0, 1.65, 3.68); for (const x of [-0.9, 0, 0.9]) part(a, BOX(0.06, 0.55, 0.05), M.steel, x, 1.42, 3.68); for (let i = 0; i < 3; i++) part(a, BOX(0.4, 0.04, 0.06), M.steel, 0.6, 0.55 + i * 0.25, 3.72);
    }
  } else if (['uaz', 'jeep', 'tech'].includes(t)) {
    const z = S.end(-1, 0, 0.85), Y = t === 'tech' ? 0.62 : 0.72;
    for (const s of [-1, 1]) { part(a, BOX(0.06, 0.32, 0.05), M.steel, s * 0.42, Y + 0.12, z - 0.14); tubeZ(a, 0.02, 0.2, M.steel, s * 0.5, Y, z - 0.02, 6); }
    const ty = S.top(0, z + 0.6); if (ty) { for (const s of [-1, 1]) { part(a, BOX(0.05, 0.03, 0.09), M.steel, s * 0.68, ty - 0.02, z + 0.35); for (let i = 0; i < 4; i++) part(a, BOX(0.2, 0.012, 0.025), M.black, s * 0.4, ty + 0.006, z + 0.75 + i * 0.07); } }
    if (t === 'tech') {   // a pick-up with a bull bar, a rack of lamps, arches, a striped side and a loaded bed
      for (const y of [0.62, 0.9, 1.18]) part(a, BOX(1.25, 0.045, 0.045), M.steel, 0, y, -2.62); for (const s of [-1, 1]) for (const x of [0.62, 0.25]) part(a, BOX(0.045, 0.62, 0.045), M.steel, s * x, 0.9, -2.62);
      part(a, BOX(1.45, 0.05, 0.05), M.steel, 0, 1.78, -0.75); for (const x of [-0.55, -0.2, 0.2, 0.55]) { tubeZ(a, 0.095, 0.08, M.black, x, 1.87, -0.75, 12); tubeZ(a, 0.08, 0.02, M.light, x, 1.87, -0.8, 12); }
      for (const s of [-1, 1]) {
        for (const zz of [-1.55, 1.4]) part(a, new THREE.TorusGeometry(0.47, 0.05, 6, 14, Math.PI), M.black, s * 0.9, 0.42, zz, 0, Math.PI / 2, 0);
        for (const [y, w, mt] of [[0.98, 0.05, DET.red], [0.9, 0.03, DET.amber]]) { part(a, BOX(0.012, w, 1.4), mt, s * 0.882, y, -1.6); part(a, BOX(0.012, w, 1.85), mt, s * 0.915, y, 1.45); }
        part(a, BOX(0.03, 0.06, 1.35), M.steel, s * 0.98, 0.55, -0.1); part(a, BOX(0.012, 0.34, 0.012), M.black, s * 0.905, 1.45, 0.12); barTo(a, [s * 0.88, 1.68, -0.9], [s * 0.85, 1.24, -1.02], 0.05, M.black);
        for (let i = 0; i < 3; i++) part(a, BOX(0.03, 0.05, 0.08), M.steel, s * 0.92, 1.24, 0.7 + i * 0.7);
      }
      d2Roll(a, { top: () => 0.86 }, 0.05, 2.15, 1.3, 0.13); for (let i = 0; i < 3; i++) { part(a, BOX(0.36, 0.2, 0.22), M.greenD, -0.45 + i * 0.42, 0.96, 0.78 + (i % 2) * 0.06, 0, i * 0.2, 0); }
      part(a, BOX(0.6, 0.12, 0.02), M.light, 0, 0.72, 2.47); tubeZ(a, 0.035, 0.5, M.steel, 0.6, 0.42, 2.4, 8); part(a, BOX(1.5, 0.06, 0.08), M.steel, 0, 0.6, 2.52);
    }
    if (t === 'uaz') {
      for (const s of [-1, 1]) { tubeZ(a, 0.1, 2.32, M.tarp, s * 0.79, 1.97, 0.55, 10); for (const zz of [-0.05, 0.62, 1.3]) part(a, BOX(0.02, 0.62, 0.05), M.wood, s * 0.86, 1.62, zz); part(a, BOX(0.02, 0.36, 0.55), M.glass, s * 0.862, 1.72, 0.96); part(a, BOX(0.06, 0.05, 1.6), M.steel, s * 0.94, 0.58, 0); part(a, BOX(0.1, 0.1, 0.06), DET.amber, s * 0.74, 1.2, -1.97); part(a, BOX(0.05, 0.56, 0.06), M.green, s * 0.8, 1.6, -0.66); }
      tubeX(a, 0.1, 1.6, M.tarp, 0, 1.97, -0.58, 10); tubeX(a, 0.1, 1.6, M.tarp, 0, 1.97, 1.68, 10); part(a, BOX(1.62, 0.05, 0.07), M.green, 0, 1.86, -0.68); part(a, BOX(1.62, 0.05, 0.07), M.green, 0, 1.36, -0.63); part(a, BOX(0.04, 0.5, 0.06), M.green, 0, 1.6, -0.68);
      for (const x of [-0.35, 0.35]) barTo(a, [x, 1.38, -0.72], [x + 0.22, 1.72, -0.7], 0.014, M.black); part(a, BOX(0.5, 0.12, 0.02), M.light, 0, 0.62, -2.02); part(a, BOX(0.9, 0.02, 0.5), M.greenD, 0, 1.5, -1.3); tubeX(a, 0.2, 0.28, M.greenD, 0, 1.2, 2.05, 12); d2Bolts(a, 0.145, 1.2, 2.05, 0.12, 6, false);
    }
    if (t === 'jeep') { for (const s of [-1, 1]) { part(a, BOX(0.03, 0.12, 0.5), M.wood, s * 0.8, 0.98, 0.25); part(a, BOX(0.06, 0.24, 0.05), M.black, s * 0.25, 0.86, 1.72); part(a, BOX(0.46, 0.12, 0.46), M.tarp, s * 0.38, 0.92, 0.35); part(a, BOX(0.46, 0.5, 0.09), M.tarp, s * 0.38, 1.18, 0.6, 0.15); } d2Box(a, S, 0.1, 1.25, 0.55, 0.28, 0.35, M.wolive); part(a, BOX(0.3, 0.2, 0.24), M.black, -0.42, 1.0, 1.25); }
  } else {
    // armour: beads along the edges, hatches, bolts, mud flaps, stowage
    for (const s of [-1, 1]) { d2Seam(a, S, s * W * 0.62, zF + 0.15, zB - 0.15, 0.018, dark); const zz = S.end(1, s * W * 0.8, 0.9); if (zz !== null && trk) part(a, BOX(0.42, 0.4, 0.02), M.rubber, s * W * 0.8, 0.72, zz + 0.03); for (let i = 0; i < 9; i++) { const z = lerp(zF + 0.5, zB - 0.4, i / 8), x = S.side(s, 1.28, z); if (x !== null) part(a, CYL(0.018, 0.022, 0.02, 6), M.steel, x + s * 0.008, 1.28, z, 0, 0, Math.PI / 2); } }
    if (t === 't62') { d2Hatch(a, S, -0.42, -1.35, 0.27, M.greenD); d2Links(a, 0.05, 1.02, -3.02, 1, 0.55); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) d2Bolts(a, s * 1.42, 1.385, -2.2 + i * 1.9, 0.12, 5); for (const s of [-1, 1]) { tubeX(a, 0.24, 1.0, M.greenD, s * 0.62, 1.42, 3.42, 14); for (const k of [-0.32, 0.32]) tubeX(a, 0.25, 0.05, M.steel, s * 0.62 + k, 1.42, 3.42, 14); }   // drums on the stern
      tubeX(a, 0.13, 2.5, M.wood, 0, 0.98, 3.42, 10); part(a, BOX(0.36, 0.2, 0.55), M.steel, -1.45, 1.3, 1.9); for (let i = 0; i < 5; i++) part(a, BOX(0.03, 0.03, 0.5), M.black, -1.64, 1.22 + i * 0.045, 1.9); }
    if (t === 'm60') { d2Hatch(a, S, 0, -1.75, 0.3, M.wolive); for (const s of [-1, 1]) { d2Box(a, S, s * 1.45, -0.4, 0.42, 0.3, 0.8, M.wolive); d2Box(a, S, s * 1.45, 0.65, 0.42, 0.26, 0.7, M.wolive); part(a, new THREE.TorusGeometry(0.1, 0.02, 6, 14), M.steel, s * 0.8, 1.38, zF + 0.1); } d2Links(a, -0.3, 1.24, zF + 0.55, 2, 0.4); }
    if (t === 'bmp') { d2Hatch(a, S, -0.55, -1.72, 0.25, M.greenD); d2Hatch(a, S, -0.55, -0.95, 0.23, M.greenD); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = S.side(s, 1.5, 0.35 + i * 0.6); if (x !== null) { part(a, CYL(0.06, 0.075, 0.05, 10), M.steel, x + s * 0.02, 1.5, 0.35 + i * 0.6, 0, 0, Math.PI / 2); part(a, CYL(0.03, 0.03, 0.03, 8), M.black, x + s * 0.05, 1.5, 0.35 + i * 0.6, 0, 0, Math.PI / 2); } } d2Roll(a, S, 0, 2.7, 1.7, 0.13); d2Links(a, 0.62, 1.42, -2.45, 2, 0.22); }
    if (t === 'btr') { for (const x of [-0.42, 0.42]) d2Hatch(a, S, x, -1.95, 0.24, M.greenD); for (const x of [-0.5, 0.5]) d2Hatch(a, S, x, 0.3, 0.28, M.greenD); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { const z = -0.2 + i * 0.75, x = S.side(s, 1.55, z); if (x !== null) { part(a, CYL(0.06, 0.075, 0.05, 10), M.steel, x + s * 0.02, 1.55, z, 0, 0, Math.PI / 2); part(a, CYL(0.028, 0.028, 0.03, 8), M.black, x + s * 0.05, 1.55, z, 0, 0, Math.PI / 2); } } const x = S.side(s, 1.15, -0.1); if (x !== null) { part(a, BOX(0.03, 0.75, 0.65), M.greenD, x + s * 0.015, 1.2, -0.1); for (const k of [-0.24, 0.24]) tubeZ(a, 0.025, 0.12, M.steel, x + s * 0.04, 1.2 + k, -0.44, 6); dHandle(a, x + s * 0.03, 1.2, 0.12, 0.16, 'z'); } } d2Roll(a, S, 0, 2.95, 1.6, 0.14); tubeX(a, 0.24, 0.2, M.rubber, 0, 1.72, 3.6, 14); }
    if (['m113', 'm901', 'm163', 'chap'].includes(t)) { d2Hatch(a, S, -0.62, -1.55, 0.27, M.wolive); part(a, BOX(2.1, 0.62, 0.05), M.wolive, 0, 1.05, zF - 0.06, -0.35); for (let i = 0; i < 5; i++) part(a, BOX(0.03, 0.5, 0.03), M.steel, -0.9 + i * 0.45, 1.05, zF - 0.1, -0.35); for (const s of [-1, 1]) { tubeX(a, 0.05, 0.1, M.steel, s * 0.62, 0.72, zB + 0.04, 8); part(a, BOX(0.03, 1.25, 0.04), M.steel, s * 0.8, 1.15, zB + 0.03); } dCan(a, -0.95, 1.05, zB + 0.1); dCan(a, 0.95, 1.05, zB + 0.1); if (t === 'm113') { d2Roll(a, S, 0.1, 2.2, 1.7, 0.14); d2Box(a, S, 0.85, 1.35, 0.4, 0.28, 0.6, M.wolive); } }
    if (['shilka', 'strela10', 'konkurs'].includes(t)) { d2Hatch(a, S, -W * 0.38, zF * 0.62, 0.23, M.greenD); d2Box(a, S, W * 0.72, zB * 0.62, 0.36, 0.24, 0.6, M.greenD); d2Links(a, 0, S.end(-1, 0, 1.0) !== null ? 1.0 : 1.1, (S.end(-1, 0, 1.0) ?? zF) - 0.04, 1, 1.2); }
    if (t === 'mlrs') { for (const s of [-1, 1]) { barTo(a, [s * 1.35, 1.5, -1.7], [s * 1.35, 2.6, -1.7], 0.05, M.steel); part(a, BOX(0.14, 0.3, 0.04), M.black, s * 1.6, 2.2, -3.2); barTo(a, [s * 1.4, 2.35, -3.1], [s * 1.6, 2.35, -3.2], 0.02, M.steel); } }
  }
};
const _d2Turret = detTurret;
detTurret = function (t, m, A) {
  _d2Turret(t, m, A); if (!m.turret) return; const a = A.turret, S = A.ST, b = S.bb;
  if (t === 't62') {   // two hatches, bolted ring, smoke, spare links on the cheek, a rolled sheet and a bag on the bustle
    d2Hatch(a, S, -0.42, 0.2, 0.24, M.greenD); d2Links(a, 0.85, 0.42, -0.42, 2, 0.5); for (let i = 0; i < 16; i++) { const q = i / 16 * 6.283, x = Math.cos(q) * 1.12, z = 0.15 + Math.sin(q) * 1.18, y = S.top(x, z); if (y !== null) part(a, CYL(0.016, 0.02, 0.03, 6), M.steel, x, y + 0.008, z); }
    for (const s of [-1, 1]) { const x = S.side(s, 0.32, 0.75); if (x !== null) { part(a, BOX(0.26, 0.24, 0.5), M.tarp, x + s * 0.1, 0.34, 0.85, 0, s * 0.35, 0); part(a, BOX(0.27, 0.03, 0.51), M.black, x + s * 0.1, 0.36, 0.85, 0, s * 0.35, 0); } }
  }
  if (t === 'm60') { for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const y = 0.42 + (i % 2) * 0.13, z = -0.75 + Math.floor(i / 2) * 0.14, x = S.side(s, y, z); if (x !== null) { const c = part(a, CYL(0.045, 0.045, 0.2, 9), M.wolive, x + s * 0.08, y + 0.03, z, 0, 0, -s * 1.0); c.updateMatrix(); part(a, CYL(0.036, 0.036, 0.01, 9), M.black, x + s * 0.17, y + 0.085, z, 0, 0, -s * 1.0); } } const x = S.side(s, 0.45, 1.5); if (x !== null) { d2Links(a, x + s * 0.06, 0.45, 1.2, 3, 0); dRail(a, S, s, 0.72, 1.6, 1.3); } } d2Hatch(a, S, 0.55, 0.95, 0.27, M.wolive); d2Roll(a, S, 0, 2.05, 1.9, 0.15); d2Box(a, S, -0.7, 1.45, 0.45, 0.24, 0.6, M.wolive); }
  if (t === 'bmp' || t === 'btr') { d2Hatch(a, S, 0.18, 0.2, 0.2, M.greenD); for (let i = 0; i < 14; i++) { const q = i / 14 * 6.283, r = (b.max.x - b.min.x) * 0.44, x = Math.cos(q) * r, z = (b.min.z + b.max.z) / 2 + Math.sin(q) * r, y = S.top(x, z); if (y !== null) part(a, CYL(0.013, 0.016, 0.025, 5), M.steel, x, y + 0.006, z); } if (t === 'bmp') part(a, BOX(0.2, 0.1, 0.5), M.steel, 0, (S.top(0, -0.3) || 0.4) + 0.05, -0.3); }
  if (['shilka', 'm163', 'strela10', 'chap', 'm901', 'mlrs', 'konkurs'].includes(t)) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) for (const k of [0.25, 0.75]) { const y = lerp(b.min.y, b.max.y, k), z = lerp(b.min.z, b.max.z, 0.15 + i * 0.17), x = S.side(s, y, z); if (x !== null) part(a, CYL(0.016, 0.02, 0.02, 6), M.steel, x + s * 0.006, y, z, 0, 0, Math.PI / 2); }
  if (t === 'zu23' || t === 'vulcan') { for (const s of [-1, 1]) for (const z of [-0.2, 0.25]) { const y = (b.min.y + b.max.y) / 2, x = S.side(s, y, z); if (x !== null) { part(a, BOX(0.02, 0.24, 0.3), M.greenD, x + s * 0.01, y, z); d2Bolts(a, x + s * 0.024, y, z, 0.1, 6, false); } } part(a, BOX(0.34, 0.06, 0.34), M.black, 0.35, b.max.y * 0.55, b.max.z + 0.2); part(a, BOX(0.34, 0.36, 0.05), M.black, 0.35, b.max.y * 0.55 + 0.2, b.max.z + 0.38); const w = new THREE.TorusGeometry(0.13, 0.014, 5, 14); part(a, w, M.steel, 0, b.max.y * 0.7, b.max.z + 0.1); }
};

// ---- the aircraft ----
const _d2Air = detAir;
detAir = function (t, m, A) {
  _d2Air(t, m, A); const a = A.hull, S = A.S, b = S.bb, h = m.half, e = m.eye, heli = !!m.rotor, L = b.max.z - b.min.z, big = L > 25, k = big ? 1.7 : 1;
  const skin = m.root.children[0].children.filter(o => o.isMesh && ![M.glass, M.star, M.mark, M.black, M.steel].includes(o.material)).sort((p, q) => q.geometry.attributes.position.count - p.geometry.attributes.position.count)[0]?.material || M.grey;
  const on = (s, y, z, f) => { const x = S.side(s, y, z); if (x !== null && Math.abs(x) < h.x * 0.6 + 1.2) f(x); };
  // access panels with their fasteners, scoops, red warning marks, a probe of the angle of attack
  for (const s of [-1, 1]) {
    for (let i = 0; i < (big ? 9 : 6); i++) { const z = lerp(e.z + (heli ? 1 : 1.6), b.max.z - L * 0.16, i / (big ? 8 : 5)), y = m.cy + (i % 2 ? 0.12 : -0.22) * k; on(s, y, z, x => on(s, y + 0.1 * k, z, x2 => { if (Math.abs(x - x2) > 0.16) return; const r = 0.13 * k; d2Bolts(a, x + s * 0.004, y, z, r, 8, false); part(a, BOX(0.012, 0.03, 0.09), M.black, x, y, z); })); }
    on(s, m.cy + 0.1, e.z + 0.9 * k, x => { part(a, CYL(0.075 * k, 0.075 * k, 0.012, 3), DET.red, x + s * 0.004, m.cy + 0.1, e.z + 0.9 * k, 0, 0, Math.PI / 2); });
    if (!heli) on(s, m.cy + 0.05, b.min.z + L * 0.09, x => { part(a, CYL(0.02 * k, 0.02 * k, 0.05, 6), M.steel, x + s * 0.02, m.cy + 0.05, b.min.z + L * 0.09, 0, 0, Math.PI / 2); part(a, BOX(0.015, 0.03, 0.14 * k), M.steel, x + s * 0.05, m.cy + 0.05, b.min.z + L * 0.09 + 0.06, 0.25); });
    for (const z of [e.z + L * 0.3, e.z + L * 0.42]) { const x0 = s * 0.28 * k, y = S.top(x0, z); if (y !== null && y < e.y + 1.2) { part(a, BOX(0.14 * k, 0.1 * k, 0.34 * k), skin, x0, y + 0.03 * k, z, 0.12); part(a, BOX(0.11 * k, 0.07 * k, 0.012), M.black, x0, y + 0.045 * k, z - 0.17 * k, 0.12); } }
  }
  if (!heli && !m.wings) {   // the outer wing: flap and aileron gaps, hinge fairings, slat line, fences, caps
    const edge = x => { let z0 = null, z1 = null; for (let z = b.min.z; z < b.max.z; z += 0.14) { const y = S.top(x, z); if (y !== null) { if (z0 === null) z0 = z; z1 = z; } else if (z0 !== null) { if (z1 - z0 > 0.7) break; z0 = null; } } return z0 === null || z1 - z0 < 0.7 ? null : [z0, z1]; };
    const xs = [0.36, 0.48, 0.6, 0.72, 0.84, 0.94].map(q => q * h.x), fence = ['mig15', 'mig21', 'su25', 'tu95'].includes(t);
    for (const s of [-1, 1]) {
      const E = xs.map(x => edge(s * x)); const lay = (i, f, th, mat) => { const p = E[i], q = E[i + 1]; if (!p || !q || Math.abs(p[0] - q[0]) > (xs[1] - xs[0]) * 2.4) return; const z0 = lerp(p[0], p[1], f), z1 = lerp(q[0], q[1], f), y0 = S.top(s * xs[i], z0), y1 = S.top(s * xs[i + 1], z1); if (d2Ok(y0, y1) && Math.abs(y0 - y1) < 0.5) barTo(a, [s * xs[i], y0 + 0.002, z0], [s * xs[i + 1], y1 + 0.002, z1], th, mat); };
      for (let i = 0; i < 5; i++) { lay(i, 0.76, 0.022 * k, M.black); if (i > 0) lay(i, 0.1, 0.014 * k, M.steel); if (i < 2) lay(i, 0.55, 0.012 * k, DET.red); }
      for (const i of [0, 2, 4]) { const p = E[i]; if (!p) continue; const x = s * xs[i], za = lerp(p[0], p[1], 0.76), ya = S.top(x, za), yb = S.top(x, p[1] - 0.06); if (d2Ok(ya, yb)) barTo(a, [x, ya, za], [x, yb, p[1] - 0.04], 0.018 * k, M.black); const yu = S.bot(x, za); if (yu !== null) { const g = new THREE.SphereGeometry(0.5, 8, 6); g.scale(0.14 * k, 0.2 * k, Math.min(1.1, p[1] - p[0]) * 0.9); part(a, g, skin, x, yu, za + 0.1); } }
      const F = E[2]; if (F) { const x = s * xs[2] * 1.06, zc = lerp(F[0], F[1], 0.35), y = S.top(x, zc); if (y !== null) { if (fence) part(a, BOX(0.03, 0.16, (F[1] - F[0]) * 0.62), skin, x, y + 0.07, zc); d2Bolts(a, s * xs[1] * 1.08, (S.top(s * xs[1] * 1.08, zc) ?? y) + 0.004, zc, 0.09 * k, 8); } }
      const G = E[5]; if (G) { const y = S.bot(s * xs[5], G[0] + 0.12); if (y !== null) part(a, new THREE.SphereGeometry(0.06 * k, 8, 6), M.light, s * xs[5] * 0.8, S.bot(s * xs[5] * 0.8, (E[4] ? E[4][0] : G[0]) + 0.15) ?? y, (E[4] ? E[4][0] : G[0]) + 0.12); }
    }
  }
  if (!heli) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = b.max.z - L * 0.14 + i * 0.32 * k; on(s, m.cy, z, x => part(a, BOX(0.02, 0.2 * k, 0.035), M.steel, x, m.cy, z)); }
  // guns in the nose of the fighters
  if (!heli && !big && VSPEC[t].gun) { const z = b.min.z + L * 0.2, s = -1, y = m.cy - 0.32; on(s, y, z, x => { part(a, BOX(0.05, 0.1, 0.8), M.black, x, y, z); tubeZ(a, 0.025, 0.7, M.steel, x + s * 0.02, y, z - 0.25, 8); }); }
  if (heli) {
    const up = S.top(0, m.rotor.parent.position.z), RP = m.rotor.parent.position; if (up !== null) { part(a, CYL(0.17, 0.3, Math.max(0.2, RP.y - up), 12), M.steel, 0, (RP.y + up) / 2, RP.z); part(a, CYL(0.42, 0.46, 0.05, 16), M.steel, 0, lerp(up, RP.y, 0.62), RP.z); for (let i = 0; i < 3; i++) { const q = i * 2.094; barTo(a, [Math.cos(q) * 0.38, up - 0.05, RP.z + Math.sin(q) * 0.38], [Math.cos(q) * 0.36, lerp(up, RP.y, 0.62), RP.z + Math.sin(q) * 0.36], 0.04, M.steel); } }
    const zt = lerp(e.z, b.max.z, 0.62); for (const s of [-1, 1]) { on(s, lerp(m.cy, S.top(0, zt) ?? m.cy, 0.6), zt, x => { const y = lerp(m.cy, S.top(0, zt) ?? m.cy, 0.6); part(a, BOX(0.09, 0.3, 0.5), M.greenD, x + s * 0.03, y, zt); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) part(a, BOX(0.012, 0.06, 0.07), M.black, x + s * 0.08, y - 0.09 + j * 0.09, zt - 0.17 + i * 0.115); }); }   // flares
    for (const s of [-1, 1]) { const zz = b.min.z + 0.5, y = S.bot(s * 0.3, zz + 0.6); if (y !== null && s > 0) { part(a, CYL(0.12, 0.1, 0.14, 12), M.black, s * 0.3, y - 0.05, zz + 0.6); part(a, CYL(0.1, 0.1, 0.02, 12), M.light, s * 0.3, y - 0.13, zz + 0.6); } }   // the landing lamp
    if (t === 'mi8') { for (const s of [-1, 1]) { barTo(a, [s * 1.0, 1.1, 1.2], [s * 1.75, 0.42, 1.2], 0.08, M.steel); barTo(a, [s * 1.1, 1.7, 1.0], [s * 1.78, 0.5, 1.2], 0.06, M.steel); barTo(a, [s * 0.35, 0.8, -4.5], [s * 1.25, 0.38, -4.5], 0.07, M.steel); for (const zz of [-3.0, -1.5, 0]) tubeZ(a, 0.462, 0.05, M.steel, s * 1.4, 0.95, zz, 16); for (let i = 0; i < 5; i++) { const g = new THREE.TorusGeometry(0.19, 0.02, 5, 14); part(a, g, M.greenD, s * 1.225, 2.0, -4 + i * 1.3, 0, Math.PI / 2, 0); } const g = new THREE.SphereGeometry(0.42, 12, 8); g.scale(1, 1, 0.8); part(a, g, M.greenD, s * 0.38, 3.3, -5.05); } barTo(a, [1.15, 3.05, -4.2], [1.65, 3.15, -4.2], 0.06, M.steel); part(a, CYL(0.09, 0.09, 0.2, 10), M.black, 1.62, 3.0, -4.2); barTo(a, [0, 1.6, 8], [0, 1.25, 10.8], 0.06, M.steel); }
    if (t === 'mi24') for (const s of [-1, 1]) { const x = S.side(s, 1.2, 0.6); if (x !== null) { part(a, BOX(0.04, 0.55, 0.9), M.black, x * 0.99, 1.0, 0.6); } for (let i = 0; i < 2; i++) { const xx = S.side(s, 2.35, -2.4 + i * 0.75); if (xx !== null && Math.abs(xx) < 1.6) part(a, BOX(0.03, 0.34, 0.4), M.glass, xx, 2.35, -2.4 + i * 0.75, 0, 0, s * 0.3); } }
    if (t === 'uh1') { for (const s of [-1, 1]) { for (const zz of [-1.7, 0.6]) barTo(a, [s * 0.6, 0.35, zz], [s * 1.1, 0.08, zz], 0.06, M.steel); barTo(a, [s * 1.1, 0.06, -2.4], [s * 1.1, 0.3, -2.75], 0.07, M.steel); part(a, BOX(0.06, 0.06, 0.3), M.black, s * 1.32, 1.05, -0.4); tubeZ(a, 0.022, 0.75, M.black, s * 1.42, 1.12, -0.85, 8); part(a, BOX(0.16, 0.2, 0.2), M.wolive, s * 1.45, 0.98, -0.25); part(a, wingGeo([[0, 0], [s * 1.3, 0.1], [s * 1.3, 0.6], [0, 0.65]], 0.06), M.wolive, s * 0.2, 2.0, 7.6); } tubeZ(a, 0.24, 0.5, M.steel, 0, 2.55, 2.3, 12); tubeZ(a, 0.2, 0.52, M.black, 0, 2.55, 2.32, 12); }
    if (t === 'ah1') { const y = S.bot(0, -4.4); if (y !== null) { part(a, new THREE.SphereGeometry(0.28, 12, 8), M.wolive, 0, y - 0.02, -4.4); for (let i = 0; i < 6; i++) { const q = i / 6 * 6.283; tubeZ(a, 0.014, 0.75, M.black, Math.cos(q) * 0.045, y - 0.12 + Math.sin(q) * 0.045, -4.9, 6); } tubeZ(a, 0.07, 0.04, M.steel, 0, y - 0.12, -5.1, 10); } for (const s of [-1, 1]) { for (const zz of [-1.4, 0.3]) barTo(a, [s * 0.3, 0.75, zz], [s * 0.7, 0.18, zz], 0.06, M.steel); part(a, wingGeo([[0, 0], [s * 1.0, 0.1], [s * 1.0, 0.5], [0, 0.55]], 0.06), M.wolive, s * 0.15, 1.6, 4.6); for (let i = 0; i < 7; i++) { const q = i / 6 * 6.283; tubeZ(a, 0.035, 0.02, M.black, s * 1.5 + (i < 6 ? Math.cos(q) * 0.11 : 0), 0.95 + (i < 6 ? Math.sin(q) * 0.11 : 0), -1.31, 8); } } tubeZ(a, 0.2, 0.5, M.black, 0, 2.35, 1.5, 12); }
  }
};
// the head of the main rotor turns with the blades: grips, dampers, pitch links, tip caps
function d2Rotor(t, m) {
  const r = m.rotor; if (!r) return; let G = D2['r' + t];
  if (!G) {
    const n = { mi8: 5, mi24: 5, mi26: 8, ch47: 3 }[t] || 2, R = { mi26: 16, ch47: 9.1, mi8: 10.6, mi24: 8.6, ah1: 6.8, uh1: 7.2 }[t] || 7, add = new THREE.Group();
    part(add, new THREE.SphereGeometry(0.24, 12, 8), M.steel, 0, 0.18, 0); part(add, CYL(0.42, 0.42, 0.08, n === 5 ? 5 : 12), M.steel, 0, 0.02, 0); d2Bolts(add, 0, 0.21, 0, 0.3, 10);
    for (let i = 0; i < n; i++) { const q = i * 2 * Math.PI / n, fx = -Math.sin(q), fz = -Math.cos(q), P = (d, u = 0, y = 0) => [fx * d - fz * u, y, fz * d + fx * u]; barTo(add, P(0.2), P(1.15), 0.17, M.steel); barTo(add, P(0.95, 0.06), P(1.5, 0.06), 0.1, M.greenD); barTo(add, P(0.35, 0.24, 0.04), P(1.0, 0.16, 0.04), 0.05, M.black); barTo(add, P(0.62, 0.26, -0.04), P(0.4, 0.2, -0.46), 0.032, M.steel); barTo(add, P(R - 0.35, 0, 0.036), P(R - 0.05, 0, 0.036), 0.07, DET.amber); }
    G = D2['r' + t] = detMerge(new THREE.Group(), add);
  }
  const L = LODS[LODS.length - 1]; for (const [mat, g] of G) { const o = new THREE.Mesh(g, mat); r.add(o); if (m.rotor2) { const q = new THREE.Mesh(g, mat); m.rotor2.add(q); if (L && L.root === m.root.children[0]) L.N.push(q); } if (L && L.root === m.root.children[0]) L.N.push(o); }
}
// ---- numbers: each machine has its own, painted to the shape of the side ----
const D2_TEX = canvasTex(640, 96, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = 'bold 92px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0; i < 10; i++) c.fillText(i, 32 + i * 64, 52); });
const d2NumMat = col => linMat(new THREE.MeshStandardMaterial({ color: col, map: D2_TEX, alphaTest: 0.5, transparent: false, roughness: 0.8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
const D2_W = d2NumMat(0xe8e6dc), D2_R = d2NumMat(0xb0241a), D2_K = d2NumMat(0x1b1c1a); for (const m of [D2_W, D2_R, D2_K]) m.color.convertSRGBToLinear();
// where: group, height of the middle, z of the middle, height of a digit, how many, paint
const D2_NUM = { t62: ['turret', 0.42, 0.55, 0.32, 3, D2_W], bmp: ['hull', 1.42, 1.0, 0.32, 3, D2_W], btr: ['hull', 1.6, 1.75, 0.32, 3, D2_W], shilka: ['turret', 0.42, 0.7, 0.3, 3, D2_W], strela10: ['hull', 1.3, 0.8, 0.3, 3, D2_W], konkurs: ['hull', 1.5, 0.6, 0.28, 3, D2_W], zil: ['hull', 1.42, 1.6, 0.26, 4, D2_W], uaz: ['hull', 1.0, 1.1, 0.2, 4, D2_W], grad: ['hull', 1.72, -1.35, 0.22, 3, D2_W],
  m60: ['turret', 0.45, 0.35, 0.28, 2, D2_K], m113: ['hull', 1.5, 0.9, 0.3, 3, D2_K], m901: ['hull', 1.5, 0.9, 0.3, 3, D2_K], m163: ['hull', 1.5, 0.9, 0.3, 3, D2_K], chap: ['hull', 1.2, 0.9, 0.26, 3, D2_K], jeep: ['hull', 0.98, -0.95, 0.14, 4, D2_W],
  su25: ['hull', 0.25, -4.1, 0.55, 2, D2_R], mig15: ['hull', null, 1.6, 0.6, 2, D2_R], mig21: ['hull', null, 1.7, 0.6, 2, D2_R], mig23: ['hull', null, 1.6, 0.6, 2, D2_R], mig25: ['hull', null, 1.9, 0.7, 2, D2_R], tu22: ['hull', null, 3, 0.9, 2, D2_R], tu95: ['hull', null, 4, 0.9, 2, D2_R], tu160: ['hull', null, 4, 0.9, 2, D2_R], mi24: ['hull', null, 4.2, 0.6, 2, D2_W], mi8: ['hull', null, 7.2, 0.7, 2, D2_W], il76: ['hull', null, 5, 0.8, 3, D2_R], an12: ['hull', null, 5, 0.8, 3, D2_R],
  f4: ['hull', null, 1.7, 0.45, 3, D2_K], f86: ['hull', null, 1.6, 0.45, 3, D2_K], f14: ['hull', null, 1.7, 0.45, 3, D2_K], ah1: ['hull', null, 3.4, 0.3, 3, D2_K], uh1: ['hull', null, 3.6, 0.35, 3, D2_K], b52: ['hull', null, 5, 0.7, 3, D2_K], c130: ['hull', null, 5, 0.7, 3, D2_K], c141: ['hull', null, 5, 0.7, 3, D2_K], b1b: ['hull', null, 4, 0.7, 3, D2_K] };
function d2Number(t, m, S0) {
  const C = D2_NUM[t]; if (!C) return; const g = C[0] === 'turret' ? m.turret : m.root.children[0]; if (!g) return;
  let P = D2.num[t];
  if (P === undefined) {   // the grid of points on the skin: worked out once for the type, on a spot clear of the pieces
    const S = S0 || detSurf(g), D = detSurf(g, true), y0 = C[1] ?? m.cy + 0.05, zc = C[1] === null ? m.eye.z + C[2] : C[2], n = C[4], pos = [], nor = []; let H = C[3], w = H * 0.62, W2 = n * w / 2;
    const spot = s => {
      const Q = [], B = S.bb; for (let i = 0; i < 27; i++) for (let j = -4; j < 5; j++) { const z = i ? lerp(B.min.z + W2, B.max.z - W2, (i - 1) / 25) : zc, y = y0 + j * H * 0.3; Q.push([y, z, Math.abs(z - zc) + Math.abs(y - y0) * 1.5]); }
      Q.sort((p, q) => p[2] - q[2]);
      for (const [y, z] of Q) {   // the nearest clear and nearly flat spot
        let ok = true, a = 1e9, b = -1e9;
        for (let u = -1.06; ok && u < 1.07; u += 0.106) for (let v = -0.55; v < 0.56; v += 0.11) { const x = S.side(s, y + v * H, z + u * W2); if (x === null || Math.abs(D.side(s, y + v * H, z + u * W2) - x) > 0.01) { ok = false; break; } a = Math.min(a, x); b = Math.max(b, x); if (b - a > H * 0.6) { ok = false; break; } }
        if (ok) return [y, z];
      }
      return null;
    };
    for (const s of [-1, 1]) {
      H = C[3]; w = H * 0.62; W2 = n * w / 2; let B = spot(s); if (!B) { H *= 0.7; w *= 0.7; W2 *= 0.7; B = spot(s); } if (!B) continue; const p0 = [], n0 = []; let ok = true;
      for (let d = 0; d < n; d++) for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
        const U = (d + (i + u) / 3 - n / 2) * w, y = B[0] + ((j + v) / 4 - 0.5) * H, z = B[1] + (s < 0 ? U : -U), x = S.side(s, y, z), k = S.side(s, y + 0.04, z); if (x === null) { ok = false; continue; } p0.push(x + s * 0.018, y, z); const sl = k === null ? 0 : clamp((k - x) * s / 0.04, -2, 2), q = Math.hypot(1, sl); n0.push(s / q, -sl / q, 0);
      }
      if (ok) { pos.push(...p0); nor.push(...n0); }
    }
    P = D2.num[t] = pos.length ? { pos: new Float32Array(pos), nor: new Float32Array(nor), n, k: pos.length / (n * 216) } : null;
  }
  if (!P) return; const dg = Array.from({ length: P.n }, (_, i) => Math.floor(Math.random() * 9) + (i ? 0 : 1)), uv = [];
  for (let s = 0; s < P.k; s++) for (const d of dg) for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) uv.push((d + 0.06 + 0.88 * (i + u) / 3) / 10, 0.04 + 0.92 * (j + v) / 4);
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P.pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(P.nor, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const o = new THREE.Mesh(G, C[5]); o.receiveShadow = true; o.userData.keep = true; g.add(o); const L = LODS[LODS.length - 1]; if (L && L.root === m.root.children[0]) L.N.push(o);
}
const _d2Apply = detApply;
detApply = function (t, m) {
  let S0 = null; const C = D2_NUM[t]; if (C && D2.num[t] === undefined) { const g = C[0] === 'turret' ? m.turret : m.root.children[0]; if (g) S0 = detSurf(g); }   // the bare skin, before the pieces go on
  _d2Apply(t, m); try { d2Rotor(t, m); d2Number(t, m, S0); } catch (e) { console.error('detail2 ' + t, e); } return m;
};

// ---- the soldiers: what they carry and wear (still no faces) ----
function manMore(o) {
  const { side, weapon, look, torso, head, legs, arms, gun, cloth, pants, gear, lea, met } = o, blk = smat(0x1d1d1b, 0.7), red = smat(0x8c2018), helmet = look.hat === 'helmet', web = smat(side === 'sov' ? 0x4c4a30 : 0x5a4a34);
  const ring = (g, r, t, mat, x, y, z, rx = Math.PI / 2, rz = 0, sx = 1) => { const q = new THREE.TorusGeometry(r, t, 5, 14); q.scale(sx, 1, 1); return part(g, q, mat, x, y, z, rx, 0, rz); };
  if (!o.sd) {   // the plain figure; js/soldier.js dresses its own
  legs.forEach((l, i) => {
    const s = i ? 1 : -1; for (const y of [-0.12, -0.2, -0.36]) ring(l.th, 0.088 - y * -0.03, 0.007, pants, 0, y, 0, Math.PI / 2 + 0.12 * (y < -0.15 ? -1 : 1)); part(l.th, BOX(0.012, 0.42, 0.012), pants, s * 0.092, -0.22, 0); part(l.th, BOX(0.045, 0.05, 0.13), pants, s * 0.092, -0.175, 0); part(l.th, CYL(0.009, 0.009, 0.01, 6), met, s * 0.124, -0.185, 0, 0, 0, Math.PI / 2);
    if (helmet || look.hat === 'vdv' || side === 'sov' && look.camo === 'butan') { const k = part(l.kn, BOX(0.115, 0.13, 0.035), gear, 0, -0.005, -0.078); k.updateMatrix(); part(l.kn, BOX(0.09, 0.09, 0.02), blk, 0, 0, -0.098); for (const y of [-0.045, 0.045]) ring(l.kn, 0.079, 0.009, gear, 0, y, 0); }
    ring(l.kn, 0.064, 0.012, lea, 0, -0.225, 0); part(l.kn, BOX(0.03, 0.025, 0.02), met, s * 0.06, -0.225, -0.03); part(l.kn, BOX(0.112, 0.05, 0.09), blk, 0, -0.455, 0.075);
  });
  arms.forEach((a, i) => {
    const s = i ? 1 : -1; for (const y of [-0.07, -0.16, -0.24]) ring(a.sh, 0.064 + y * 0.03, 0.006, cloth, 0, y, 0, Math.PI / 2 + (y < -0.1 ? 0.14 : -0.1)); for (const y of [-0.05, -0.13]) ring(a.el, 0.052 + y * 0.05, 0.006, cloth, 0, y, 0, Math.PI / 2 - 0.12);
    part(a.sh, BOX(0.016, 0.09, 0.085), cloth, s * 0.055, -0.13, 0); part(a.sh, BOX(0.018, 0.02, 0.09), cloth, s * 0.058, -0.09, 0); if (side === 'sov' && i) part(a.sh, BOX(0.01, 0.05, 0.045), red, s * 0.066, -0.06, 0);
    if (!i) { ring(a.el, 0.037, 0.007, blk, 0, -0.235, 0); part(a.el, CYL(0.02, 0.02, 0.012, 10), met, 0, -0.235, -0.04, Math.PI / 2); }
  });
  // on the belt and the chest
  for (const x of [-0.16, -0.12]) { part(torso, new THREE.SphereGeometry(0.028, 8, 6), smat(0x3c4a2a), x, 0.075, -0.115).scale.y = 1.2; part(torso, CYL(0.008, 0.01, 0.035, 6), met, x, 0.115, -0.115); }
  part(torso, BOX(0.05, 0.13, 0.09), lea, 0.215, -0.02, -0.03); part(torso, BOX(0.055, 0.05, 0.095), lea, 0.216, 0.03, -0.03); part(torso, BOX(0.03, 0.05, 0.03), blk, 0.215, 0.07, -0.01);   // holster
  part(torso, BOX(0.1, 0.09, 0.05), web, 0.06, -0.04, 0.15); part(torso, BOX(0.035, 0.012, 0.004), red, 0.06, -0.035, 0.177); part(torso, BOX(0.012, 0.035, 0.004), red, 0.06, -0.035, 0.177);   // first aid
  for (const s of [-1, 1]) for (const y of [0.3, 0.47]) { part(torso, BOX(0.05, 0.022, 0.02), met, s * 0.105, y, -0.135); } for (let i = 0; i < 4; i++) part(torso, CYL(0.007, 0.007, 0.006, 6), met, 0, 0.2 + i * 0.095, -0.132, Math.PI / 2);
  for (const x of [-0.09, 0.09]) part(torso, CYL(0.008, 0.008, 0.006, 6), met, x, 0.475, -0.135, Math.PI / 2);
  for (const s of [-1, 1]) { part(torso, BOX(0.02, 0.26, 0.012), web, s * 0.09, 0.33, 0.25); part(torso, BOX(0.03, 0.022, 0.018), met, s * 0.09, 0.27, 0.258); }
  if (side === 'muj') { ring(torso, 0.092, 0.035, smat(pick([0x6b5a40, 0x4a4a44, 0x7a3a2c])), 0, 0.61, 0.0, Math.PI / 2 - 0.12, 0, 1.15); part(torso, BOX(0.09, 0.28, 0.02), smat(0x6b5a40), 0.07, 0.48, -0.15, 0, 0, 0.12); part(torso, BOX(0.035, 0.2, 0.025), lea, -0.12, -0.06, -0.15, 0, 0, 0.3); part(torso, BOX(0.03, 0.08, 0.03), M.wood, -0.155, 0.07, -0.15, 0, 0, 0.3); const w = new THREE.TorusGeometry(0.19, 0.03, 5, 16); w.scale(1, 0.7, 1); part(torso, w, smat(0x5c4c38), 0, 0.06, 0, Math.PI / 2); }
  }
  if (weapon === 'rpg') for (let i = 0; i < 3; i++) { const x = -0.09 + i * 0.09; part(torso, CYL(0.022, 0.022, 0.3, 8), M.wood, x, 0.55, 0.24); part(torso, CYL(0.045, 0.03, 0.1, 10), M.greenD, x, 0.72, 0.24); part(torso, new THREE.ConeGeometry(0.045, 0.17, 10), M.greenD, x, 0.855, 0.24); }
  if (weapon === 'pkm') { for (let i = 0; i < 13; i++) { const q = i / 12, x = lerp(0.17, -0.17, q), y = lerp(0.54, 0.1, q); part(torso, CYL(0.009, 0.009, 0.07, 6), smat(0xa8842f, 0.35), x, y, -0.15, 0, 0, 0.75); } barTo(torso, [0.19, 0.57, -0.143], [-0.19, 0.07, -0.143], 0.02, blk); part(torso, BOX(0.13, 0.12, 0.08), M.greenD, -0.2, -0.05, 0.07); }
  if (weapon === 'stinger') part(torso, BOX(0.16, 0.2, 0.12), M.greenD, 0, 0.15, 0.29);
  if (weapon === 'ak' && Math.random() < 0.14) { part(torso, BOX(0.26, 0.34, 0.11), smat(0x3f4630), 0, 0.36, 0.3); part(torso, BOX(0.2, 0.05, 0.02), blk, 0, 0.48, 0.36); for (const x of [-0.05, 0.03]) part(torso, CYL(0.014, 0.014, 0.03, 8), met, x, 0.545, 0.3); part(torso, CYL(0.004, 0.007, 1.1, 5), blk, 0.1, 1.05, 0.3, 0.08); }   // the radio operator
  if (helmet && !o.sd) { ring(head, 0.146, 0.011, web, 0, 0.05, 0, Math.PI / 2, 0, 0.96); for (const s of [-1, 1]) part(head, BOX(0.012, 0.17, 0.014), lea, s * 0.112, -0.045, -0.01, 0.15); part(head, BOX(0.17, 0.05, 0.05), blk, 0, 0.1, -0.125, -0.35); for (const s of [-1, 1]) part(head, BOX(0.07, 0.036, 0.012), smat(0x26323a, 0.3), s * 0.04, 0.102, -0.152, -0.35); }
  else if (side === 'sov' && look.hat === 'beret') { part(head, CYL(0.016, 0.016, 0.006, 8), M.brass, 0, 0.1, -0.128, Math.PI / 2); ring(head, 0.112, 0.01, blk, 0, 0.068, 0); }
  // the weapon: a sling, screws, a pull-through under the barrel
  if (gun) { const L = weapon === 'rpg' || weapon === 'stinger' ? 0.34 : 0.3; barTo(gun, [0.028, -0.02, -L], [0.045, -0.15, -0.02], 0.014, lea); barTo(gun, [0.045, -0.15, -0.02], [0.028, -0.03, L * 0.95], 0.014, lea); for (const z of [-0.06, 0.02, 0.09]) part(gun, CYL(0.005, 0.005, 0.054, 6), met, 0, 0.005, z, 0, 0, Math.PI / 2); part(gun, BOX(0.012, 0.018, 0.06), met, 0.027, 0.022, -0.01); part(gun, BOX(0.03, 0.012, 0.012), met, 0.035, 0.02, 0.03); }
}
// one mesh for everything plain on a joint, coloured by vertex: more on the man, fewer calls than before
const MANM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
function manBake(body) {
  const list = []; body.traverse(g => list.push(g));
  for (const g of list) {
    const gs = [], old = []; for (const c of g.children) if (c.isMesh && !c.userData.keep && !Array.isArray(c.material) && !c.material.map && !c.material.vertexColors && !c.material.transparent && c.material !== M.glass && c.material.color) old.push(c);
    if (old.length < 2) continue;
    for (const c of old) { c.updateMatrix(); const q = (c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone()).applyMatrix4(c.matrix); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); const n = q.attributes.position.count, col = new Float32Array(n * 3), v = c.material.color, A = (c.geometry.index ? c.geometry.toNonIndexed() : c.geometry).attributes.color; for (let i = 0; i < n; i++) { col[i * 3] = v.r * (A ? A.getX(i) : 1); col[i * 3 + 1] = v.g * (A ? A.getY(i) : 1); col[i * 3 + 2] = v.b * (A ? A.getZ(i) : 1); } q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.setAttribute('sfK', new THREE.BufferAttribute(new Float32Array(n).fill(c.material.userData.wear ? 1.5 : c.material.userData.sf ? 0 : c.material.roughness > 0.85 ? 1 : 0), 1)); gs.push(q); g.remove(c); }
    const o = new THREE.Mesh(THREE.BufferGeometryUtils.mergeBufferGeometries(gs), MANM); o.castShadow = o.receiveShadow = true; o.userData.keep = true; g.add(o);
  }
}

// Men are built once per look and then copied: the copies share the geometry, so a spawned squad costs next to nothing.
const D2_MEN = new Map(), D2_AI = new WeakSet(), _buildSoldier = buildSoldier;
buildSoldier = function (side, weapon, look = {}) {
  const key = side + weapon + JSON.stringify(look); let A = D2_MEN.get(key); if (!A) D2_MEN.set(key, A = []); A.map = MAP;
  const calm = GAME.state !== 'play' && GAME.state !== 'respawn';   // more variants of a look are made only while loading: building one stops the picture for a moment
  if (!A.length && !calm && D2_AI.has(look)) {   // in battle a bot of a look not seen yet comes in one that is ready, with the same weapon
    const L = []; for (const [k, v] of D2_MEN) if (v.length && v.map === MAP && k.startsWith(side + weapon + '{')) L.push(v); if (L.length) A = pick(L);
  }
  let P; if (!A.length || calm && A.length < (side === 'muj' ? 6 : 3)) { P = _buildSoldier(side, weapon, look); P.lod = LODS.pop(); A.push(P); } else P = pick(A);
  const root = P.root.clone(true), map = new Map(), walk = (a, b) => { map.set(a, b); for (let i = 0; i < a.children.length; i++) walk(a.children[i], b.children[i]); }; walk(P.root, root); const f = o => map.get(o), l = P.lod;
  LODS.push({ root: f(l.root), N: l.N.map(f), F: l.F.map(f), d2: l.d2, far: false, miss: 0 });
  return { root, body: f(P.body), hip: f(P.hip), torso: f(P.torso), head: f(P.head), legs: P.legs.map(q => ({ th: f(q.th), kn: f(q.kn) })), arms: P.arms.map(q => ({ sh: f(q.sh), el: f(q.el) })), gun: f(P.gun), ph: Math.random() * 6 };
};

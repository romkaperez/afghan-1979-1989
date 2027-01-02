'use strict';
// ======================= AIRCRAFT, CLOSE UP =======================
// On top of detail.js and detail2.js: a cockpit under clear glass with seats and the crew, nozzles with petals, compressors in
// the intakes, dust separators, soot behind the exhausts. Worked out once per type and merged, seen from nearer than 110 m.
const AIR = {
  seats: { mi24: [-7.0, -5.4], ah1: [-4.7, -3.0], f4: [-5.6, -4.1], f14: [-5.9, -4.4], mi8: [[-0.45, -6.9], [0.45, -6.9]], uh1: [[-0.45, -4.1], [0.45, -4.1]], su24: [[-0.36, 0], [0.36, 0]] },
  // nozzles [x, y, z of the end, radius]
  noz: { su25: [[-1.05, 0, 5.2, 0.4], [1.05, 0, 5.2, 0.4]], mig21: [[0, 0, 7.25, 0.5]], f4: [[-0.65, -0.1, 9.72, 0.5], [0.65, -0.1, 9.72, 0.5]], f14: [[-1.75, -0.05, 9.45, 0.58], [1.75, -0.05, 9.45, 0.58]] },
  fan: { su25: [[-1.05, 0, -3.36, 0.41], [1.05, 0, -3.36, 0.41]] },
  // soot of the helicopters: x, y of the line it is wrapped round, from z to z, angles
  soot: { mi26: [0, 4.9, -2.4, 2.4, 0.5, 1.7], mi24: [0, 2.0, 1.4, 6.4, 0.15, 1.9], mi8: [0, 2.3, 1.7, 7.2, 0.15, 1.9], uh1: [0, 1.6, 2.6, 6.6, -0.75, 0.75], ah1: [0, 1.5, 1.8, 5.4, -0.75, 0.75] }
};
AIR.canopy = new THREE.MeshStandardMaterial({ color: 0x31464a, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.36 });
AIR.helm = new THREE.MeshStandardMaterial({ color: 0xb9b9ae, roughness: 0.4 }); AIR.suit = new THREE.MeshStandardMaterial({ color: 0x5a5f42, roughness: 0.95 }); AIR.dash = new THREE.MeshStandardMaterial({ color: 0x33453f, roughness: 0.85 });
AIR.smut = new THREE.MeshStandardMaterial({ color: 0x0c0a08, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide, map: canvasTex(128, 64, (c, w, h) => {
  const d = c.createImageData(w, h); for (let y = 0; y < h; y++) { const st = 0.8 + 0.2 * Math.sin(y * 1.7 + 2 * Math.sin(y * 0.6)); for (let x = 0; x < w; x++) { const u = x / w, v = Math.abs(y / h - 0.5) * 2, wide = 0.45 + 0.55 * u, i = (y * w + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; d.data[i + 3] = Math.min(225, 400 * Math.min(1, u * 9) * (1 - u) ** 1.15 * Math.max(0, 1 - (v / wide) ** 2) * st); } } c.putImageData(d, 0, 0);
}, 1) });
for (const m of [AIR.canopy, AIR.helm, AIR.suit, AIR.dash, AIR.smut]) linMat(m);

// rays that stay in a plane of one z: the triangles are sorted into strips along the hull first, so a ray looks at a few dozen and not at all
function airCast(ms) {
  const W = 0.25, B = new Map(), T = [], v = V3(); let n = 0;
  for (const o of ms) { o.updateMatrix(); const g = o.geometry, p = g.attributes.position, I = g.index, N = I ? I.count : p.count, Q = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrix); Q[i * 3] = v.x; Q[i * 3 + 1] = v.y; Q[i * 3 + 2] = v.z; }
    for (let i = 0; i < N; i += 3) { let a = 1e9, b = -1e9; for (let k = 0; k < 3; k++) { const j = (I ? I.getX(i + k) : i + k) * 3; T.push(Q[j], Q[j + 1], Q[j + 2]); a = Math.min(a, Q[j + 2]); b = Math.max(b, Q[j + 2]); } if (b - a > 1e-6) for (let q = Math.floor(a / W); q <= Math.floor(b / W); q++) { if (!B.has(q)) B.set(q, []); B.get(q).push(n); } n++; } }
  return (x, y, z, dx, dy) => {   // the cut of a triangle by the plane is a segment; the nearest one along the ray wins
    const L = B.get(Math.floor(z / W)); if (!L) return null; let best = 1e9; const E = [0, 0, 0, 0];
    for (const t of L) { let k = 0; const o = t * 9; for (let e = 0; e < 3 && k < 4; e++) { const a = o + e * 3, b = o + (e + 1) % 3 * 3, za = T[a + 2] - z, zb = T[b + 2] - z; if (za < 0 === zb < 0) continue; const f = za / (za - zb); E[k++] = T[a] + (T[b] - T[a]) * f - x; E[k++] = T[a + 1] + (T[b + 1] - T[a + 1]) * f - y; } if (k < 4) continue;
      const c0 = E[0] * dy - E[1] * dx, c1 = E[2] * dy - E[3] * dx; if (c0 * c1 > 0 || c0 === c1) continue; const f = c0 / (c0 - c1), d = (E[0] + (E[2] - E[0]) * f) * dx + (E[1] + (E[3] - E[1]) * f) * dy; if (d > 0 && d < best) best = d; }
    return best < 1e9 ? { x: x + dx * best, y: y + dy * best, z } : null;
  };
}
// a dark film wrapped round the hull from z0 back to z1: rays from close by towards the line x, y, over the angles q0..q1 (0: up)
function airSoot(a, S, x0, y0, z0, z1, q0, q1, R = 1.35) {
  const n = 18, k = 10, P = [], U = [], I = [], X = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) { const z = lerp(z0, z1, i / n), q = lerp(q0, q1, j / k), c = Math.sin(q), u = Math.cos(q), h = S(x0 + c * R, y0 + u * R, z, -c, -u), d = h ? (h.x - x0) * c + (h.y - y0) * u : -1; X.push(d > 0.12 ? d : null); P.push(x0 + c * (d + 0.014), y0 + u * (d + 0.014), z); U.push(i / n, j / k); }
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const q = i * (k + 1) + j, c = [q, q + 1, q + k + 1, q + k + 2], v = c.map(e => X[e]); if (v.includes(null) || Math.max(...v) - Math.min(...v) > 0.22) continue; I.push(c[0], c[1], c[2], c[1], c[3], c[2]); }
  if (!I.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); { const p = g.attributes.position, N = g.attributes.normal; let o = 0; for (let i = 0; i < p.count; i++) o += N.getX(i) * (p.getX(i) - x0) + N.getY(i) * (p.getY(i) - y0); if (o < 0) { I.reverse(); g.setIndex(I); g.computeVertexNormals(); } } part(a, g, AIR.smut);
}
const _airDet = detAir; detAir = function (t, m, A) {
  _airDet(t, m, A); const a = A.hull, f = A.frame, S = A.S, b = S.bb, e = m.eye, heli = !!m.rotor, L = b.max.z - b.min.z, big = L > 25, ms = m.root.children[0].children.filter(o => o.isMesh);
  const skin = ms.filter(o => ![M.glass, M.star, M.mark, M.black, M.steel].includes(o.material)).sort((p, q) => q.geometry.attributes.position.count - p.geometry.attributes.position.count)[0]?.material, C = airCast(ms.filter(o => o.material !== M.star && o.material !== M.mark && !(o.material.transparent && o.material !== M.glass))), GL = t === 'su24' || t === 'il28' ? BSKIN.win : M.glass, hull = t === 'su24' ? BSKIN.fencer : t === 'il28' ? BSKIN.beagle : skin;
  // ---- under the glass: a dark tub, panels, seats, the crew ----
  if (e && skin && ms.some(o => o.material === GL)) {
    const cL = airCast(ms.filter(o => o.material === GL)), cF = airCast(ms.filter(o => o.material === hull)), lid = (x, z) => cL(x, 60, z, 0, -1), flo = (x, z) => { const g = t === 'su24' || t === 'il28' ? lid(x, z) : null; return cF(x, g ? g.y - 0.04 : 60, z, 0, -1); }, gap = (x, z) => { const g = lid(x, z); if (!g) return false; const h = flo(x, z); return !!h && g.y > h.y + 0.012; };
    // rows across the canopy: the edge of the glass is found by halving, so the outline is smooth
    const P = [], I = [], C = 8, N = 40, dz = 6 / N; let was = false, n = 0;
    const cut = (a0, b0) => { for (let i = 0; i < 6; i++) { const c = (a0 + b0) / 2; gap(0, c) ? a0 = c : b0 = c; } return a0; };   // a0 under the glass, b0 not
    const row = z => { let lo = 0, hi = 1.6; for (let i = 0; i < 8; i++) { const c = (lo + hi) / 2; gap(c, z) ? lo = c : hi = c; } for (let j = 0; j <= C; j++) { const x = (j / C * 2 - 1) * lo, h = flo(x * 0.995, z); P.push(x, (h ? h.y : e.y - 0.6) + 0.014, z); } return n++; };
    const join = r => { for (let j = 0; j < C; j++) { const q = (r - 1) * (C + 1) + j, k = q + C + 1; I.push(q, k, q + 1, q + 1, k, k + 1); } };
    for (let i = 0; i <= N; i++) { const z = e.z - 3 + i * dz, on = gap(0, z); if (on && !was) { if (i) { row(cut(z, z - dz)); join(row(z)); } else row(z); } else if (on) join(row(z)); else if (was) join(row(cut(z - dz, z))); was = on; }
    if (I.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * (C + 1) * 2), 2)); g.setIndex(I); g.computeVertexNormals(); part(f, g, M.black); }
    for (const q of AIR.seats[t] || (big ? [[-0.5, e.z], [0.5, e.z]] : [e.z])) {
      const x = Array.isArray(q) ? q[0] : 0, z = Array.isArray(q) ? q[1] || e.z : q, g = lid(x, z), h = flo(x, z); if (!g || !h || g.y - h.y < 0.3) continue;
      const y = Math.min(g.y - 0.19, h.y + 0.5), B = (w1, h1, d1, r) => { const o = sdBox(w1, h1, d1, r); o.deleteAttribute('color'); return o; };
      const hd = new THREE.SphereGeometry(0.135, 16, 11); hd.scale(0.95, 1, 1.08); part(f, hd, AIR.helm, x, y, z); part(f, B(0.19, 0.085, 0.07, 0.03), M.black, x, y + 0.005, z - 0.115); part(f, B(0.1, 0.09, 0.1, 0.035), AIR.dash, x, y - 0.085, z - 0.115);   // helmet, visor, mask
      part(f, B(0.42, 0.2, 0.24, 0.08), AIR.suit, x, y - 0.25, z + 0.03); part(f, B(0.36, 0.3, 0.2, 0.06), AIR.suit, x, y - 0.4, z + 0.02);
      for (const s of [-1, 1]) { part(f, BOX(0.035, 0.26, 0.012), M.wtan, x + s * 0.09, y - 0.3, z - 0.095); barTo(f, [x + s * 0.2, y - 0.27, z], [x + s * 0.16, y - 0.42, z - 0.3], 0.085, AIR.suit); }
      part(f, B(0.4, 0.62, 0.1, 0.03), M.black, x, y - 0.2, z + 0.22, 0.12); part(f, B(0.26, 0.17, 0.09, 0.03), AIR.dash, x, y + 0.05, z + 0.2, 0.12); if (!heli) for (const s of [-1, 1]) part(f, new THREE.TorusGeometry(0.045, 0.01, 5, 12), DET.red, x + s * 0.07, y + 0.17, z + 0.17);
      const pz = z - 0.62, ph = flo(x, pz), pg = lid(x, pz); if (ph && pg && pg.y - ph.y > 0.12) { const yy = Math.min(pg.y - 0.09, ph.y + 0.22); part(f, B(0.52, 0.22, 0.2, 0.05), AIR.dash, x, yy - 0.08, pz); for (let i = 0; i < 4; i++) tubeZ(f, 0.035, 0.01, M.black, x - 0.17 + i * 0.113, yy - 0.06, pz + 0.105, 10); }
    }
  }
  // ---- engines ----
  const nz = AIR.noz[t] || (!big && m.nozzles ? m.nozzles.map(([x, y, z]) => [x, y, z, m.nozzles.length > 1 ? 0.6 : 0.55]) : []);
  for (const [x, y, z, r] of nz) {
    for (let i = 0; i < 20; i++) { const q = i / 20 * 6.2832; const o = part(a, BOX(r * 0.33, 0.025, 0.5), i % 2 ? M.steel : M.black, x + Math.sin(q) * r * 1.0, y + Math.cos(q) * r * 1.0, z + 0.12); o.rotation.order = 'ZXY'; o.rotation.set(0.16, 0, -q); }
    part(a, new THREE.TorusGeometry(r * 1.03, 0.028, 6, 26), M.steel, x, y, z - 0.12); part(a, new THREE.TorusGeometry(r * 0.55, 0.022, 5, 20), M.steel, x, y, z + 0.03); for (let i = 0; i < 6; i++) { const q = i * 1.0472; barTo(a, [x, y, z + 0.03], [x + Math.cos(q) * r * 0.9, y + Math.sin(q) * r * 0.9, z + 0.03], 0.025, M.steel); } part(a, new THREE.ConeGeometry(r * 0.24, 0.3, 12), M.steel, x, y, z + 0.14, Math.PI / 2);
  }
  for (const [x, y, z, r] of AIR.fan[t] || []) {
    part(a, new THREE.TorusGeometry(r * 1.06, 0.045, 8, 26), skin, x, y, z + 0.02); for (let i = 0; i < 22; i++) { const q = i / 22 * 6.2832, o = part(a, BOX(0.05, r * 0.72, 0.012), M.steel, x + Math.sin(q) * r * 0.6, y + Math.cos(q) * r * 0.6, z - 0.015); o.rotation.order = 'ZYX'; o.rotation.set(0, 0.5, -q); } part(a, new THREE.ConeGeometry(r * 0.27, 0.3, 14), M.silver, x, y, z - 0.13, -Math.PI / 2);
  }
  if (t === 'su25') { const y0 = S.hit(0, 60, b.max.z - 0.05, 0, -1, 0), y1 = S.hit(0, -60, b.max.z - 0.05, 0, 1, 0); if (y0 && y1) { const r = (y0.y - y1.y) / 2, y = (y0.y + y1.y) / 2, g = new THREE.SphereGeometry(1, 20, 8, 0, 6.2832, 0, Math.PI / 2); g.rotateX(Math.PI / 2); g.scale(r, r, r * 1.3); part(a, g, skin, 0, y, b.max.z - 0.04); part(a, new THREE.TorusGeometry(r * 0.99, 0.018, 5, 24), M.steel, 0, y, b.max.z - 0.03); part(a, new THREE.SphereGeometry(0.06, 8, 6), M.light, 0, y, b.max.z + r * 1.27); } }   // the cap of the brake parachute
  if (t === 'mig21') { part(a, new THREE.TorusGeometry(0.5, 0.035, 8, 28), M.silver, 0, 0, -7.0); tubeZ(a, 0.48, 0.02, M.black, 0, 0, -7.005, 24); }
  if (t === 'f4') for (const s of [-1, 1]) { tubeZ(a, 0.47, 0.03, M.black, s * 1.2, 0.1, -4.5, 24); part(a, new THREE.TorusGeometry(0.49, 0.035, 8, 26), M.wgrey, s * 1.2, 0.1, -4.52); part(a, BOX(0.035, 0.86, 1.1), M.wgrey, s * 0.83, 0.1, -4.8); part(a, BOX(0.03, 0.8, 0.5), M.steel, s * 0.98, 0.1, -4.6, 0, s * 0.35); }
  if (['f4', 'mig23', 'f14', 'mig25'].includes(t)) { const Q = { f4: null, mig23: [1.0, 0.05, -3.52, 0.75, 1.15], f14: [1.75, -0.05, -3.93, 1.05, 1.3], mig25: null }[t]; if (Q) for (const s of [-1, 1]) { const [x, y, z, w, h] = Q; for (const k of [-1, 1]) { part(a, BOX(w + 0.05, 0.05, 0.22), skin, s * x, y + k * h / 2, z - 0.09); part(a, BOX(0.05, h + 0.05, 0.22), skin, s * x + k * w / 2, y, z - 0.09); } for (const k of [-0.17, 0.17]) part(a, BOX(0.025, h * 0.94, 0.12), M.steel, s * x + k * w, y, z - 0.05); } }
  if (t === 'mi24') for (const s of [-1, 1]) {   // the dust separators in front of the intakes, the oval exhausts, the guns of the nose turret
    const g = new THREE.SphereGeometry(0.4, 18, 12); g.scale(1, 1, 0.82); part(a, g, M.greenD, s * 0.62, 2.95, -4.98); part(a, new THREE.TorusGeometry(0.385, 0.03, 6, 22), M.steel, s * 0.62, 2.95, -4.78); for (let i = 0; i < 10; i++) { const q = i * 0.6283; part(a, BOX(0.02, 0.09, 0.16), M.steel, s * 0.62 + Math.cos(q) * 0.36, 2.95 + Math.sin(q) * 0.36, -4.68, 0, 0, q + Math.PI / 2); }
    part(a, new THREE.TorusGeometry(0.262, 0.035, 7, 22), M.steel, s * 1.2, 2.7, 1.55); for (const k of [-0.15, 0, 0.15]) part(a, BOX(0.44, 0.02, 0.1), M.steel, s * 1.2, 2.7 + k, 1.55);
    for (let i = 0; i < 2; i++) tubeZ(a, 0.018, 0.95, M.black, s * 0.045, 0.8 + (i - 0.5) * 0.09, -8.95, 7); if (s > 0) for (const z of [-8.75, -9.2]) tubeZ(a, 0.085, 0.035, M.steel, 0, 0.8, z, 12);
    for (const k of [1.0, 2.0]) for (let i = 0; i < 12; i++) { const q = i * 0.5236; tubeZ(a, 0.028, 0.03, M.black, s * (0.9 + k * 0.98) + Math.cos(q) * 0.17, 1.45 - 0.6 - k * 0.2 + Math.sin(q) * 0.17, -1.1, 6); }
  }
  const so = AIR.soot[t]; if (so) for (const s of so[4] < 0 ? [1] : [-1, 1]) airSoot(a, C, so[0], so[1], so[2], so[3], so[4] * s, so[5] * s);
  if (!heli) for (const [x, y, z, r] of nz) for (const s of [-1, 1]) { const i = r > 0.3 ? z - 0.3 : z; airSoot(a, C, x, y, i, i - 2.8, 0.05 * s, 3.1 * s, r + 0.7); }   // scorched skin before the nozzles
};
for (const t of Object.keys(VSPEC)) if (/plane|heli/.test(VSPEC[t].cls)) {
  const b = VSPEC[t].build; VSPEC[t].build = (...x) => { const m = b(...x), h = m.root.children[0]; if (h) for (const o of h.children) if (o.isMesh && (o.material === M.glass || (t === 'su24' || t === 'il28') && o.material === BSKIN.win)) { o.material = AIR.canopy; o.castShadow = false; o.renderOrder = 1; } return m; };
}
// from the pilot's seat the glass outside is taken away: no glare of the front canopy in his eyes
{ const f = ckHull; ckHull = function (u, on) { f(u, on); if (on) { u.m.canG = []; u.root.traverse(o => { if (o.isMesh && o.material === AIR.canopy && o.visible) { o.visible = false; u.m.canG.push(o); } }); } else if (u.m.canG) { for (const o of u.m.canG) o.visible = true; u.m.canG = null; } }; }

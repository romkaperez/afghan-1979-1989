'use strict';
// ======================= AIRFIELDS AND LANDING GEAR =======================
// Each side has a runway next to its base on every map. Aircraft stand on a gear made to the size of their own body,
// take off, land, and are repaired and rearmed on the home field. L: gear up / down; it folds by itself at speed.
const AERO = { len: 1000, lenBig: 1700, w: 40, hw: 90, fade: 80, list: [], dim: {} };

// ---- where a field goes: clear of the river, the road, the base and the places, as near the base as it can be ----
function aeroPlace(side, base, def, flat) {
  const sg = Math.sign(base.z), len = def.big ? AERO.lenBig : AERO.len, z = def.big ? base.z : sg * 1180;
  let best = null;
  for (const s of [-1, 1]) for (let o = 60; o < 900; o += 10) {
    const x = base.x + s * o, cx = x + s * 45, a = cx - AERO.hw, b = cx + AERO.hw, gap = q => q < a ? a - q : q > b ? q - b : 0;
    let bad = Math.max(0, 90 - gap(base.x)) + Math.max(0, Math.max(Math.abs(a), Math.abs(b)) - WORLD.play + 60);
    for (let t = -1; t <= 1.001; t += 0.05) { const q = z + t * (len / 2 + 60); bad += Math.max(0, 85 - gap(riverX(q))) + Math.max(0, 40 - gap(roadX(q))) + (MAP.sea ? Math.max(0, b + 110 - MAP.sea.x(q)) : 0); }
    for (const F of flat) { const dz = Math.max(0, Math.abs(F.z - z) - len / 2 - 60); if (F.x !== base.x) bad += Math.max(0, F.r + 60 - Math.hypot(gap(F.x), dz)); }
    if (MAP.airfield && Math.abs(z) - len / 2 < MAP.airfield.len / 2 + 180) bad += Math.max(0, 260 - gap(MAP.airfield.x + 50));
    const cost = bad * 50 + o; if (!best || cost < best.cost) best = { cost, x, cx, s, bad };
  }
  let h = 0; for (let t = -5; t <= 5; t++) h += (floorH(best.x, z + t * len / 10) + hillsAt(best.x, z + t * len / 10)) / 11;
  return { side, x: best.x, cx: best.cx, s: best.s, z, sg, len, h: h + 1, bad: best.bad };
}
function aeroSetup(def, bases, flat) { MAP.fields = null; MAP.fields = ['sov', 'muj'].map(s => aeroPlace(s, bases[s], def, flat)); }
// the slopes in the approach are cut down before the places are laid, the field itself is levelled after them
function aeroCap(x, z, h) {
  for (const F of MAP.fields) {
    const dx = Math.abs(x - F.cx), dz = Math.abs(z - F.z); if (dx > 1100 || dz > F.len / 2 + 1760) continue;
    const u = Math.max(0, dz - F.len / 2 - 60), v = Math.max(0, dx - AERO.hw);
    // beside the way in the slopes go up in ribs and gullies, never higher than 3 in 4; far off the limit fades away
    const s = Math.max(0, v - 30 - u * 0.12), rib = s > 0 ? 1 - Math.abs(noise2(z / 210 + 31, dx / 700)) * 1.3 - Math.abs(noise2(z / 88 - 7, dx / 330)) * 0.55 : 1;
    const c = F.h + 2 + u * 0.085 + Math.max(0, u - 500) * 0.06 + s * 0.75 * (0.4 + 0.6 * Math.max(0, rib)) * (0.35 + 0.65 * s / (s + 90)) + 420 * (smooth(800, 1100, dx) + smooth(1450, 1760, u));
    AERO.open = Math.min(AERO.open ?? 1, smooth(8, 60, s) + smooth(1450, 1600, u));
    if (h > c - 14) { const q = clamp((h - c) / 28 + 0.5, 0, 1); h = lerp(h, c, q) - 14 * q * (1 - q); }
  }
  return h;
}
function aeroLevel(x, z, h) {
  for (const F of MAP.fields) { const e = Math.max(Math.abs(x - F.cx) - AERO.hw, Math.abs(z - F.z) - F.len / 2 - 60); if (e < AERO.fade) h = lerp(h, F.h, 1 - smooth(0, AERO.fade, e)); }
  return h;
}
function inField(x, z, m = 12) { return !!(MAP && MAP.fields) && MAP.fields.some(F => Math.abs(x - F.cx) < AERO.hw + m && Math.abs(z - F.z) < F.len / 2 + 60 + m); }

// ---- the buildings of a field ----
MAT.tarmac = new THREE.MeshStandardMaterial({ roughness: 0.95, color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, map: canvasTex(512, 512, (c, w, h) => {   // concrete slabs, 4 m each, with stains and tarred joints
  c.fillStyle = '#6b6b67'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { const g = 80 + Math.random() * 60; c.fillStyle = `rgba(${g},${g},${g - 4},0.35)`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  for (let i = 0; i < 14; i++) { const x = 60 + Math.random() * (w - 120), y = 60 + Math.random() * (h - 120), q = 20 + Math.random() * 40, g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, 'rgba(30,30,30,0.22)'); g.addColorStop(1, 'rgba(30,30,30,0)'); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); }
  c.strokeStyle = 'rgba(35,34,32,0.75)'; c.lineWidth = 4; for (const q of [0, 256, 512]) { c.beginPath(); c.moveTo(q, 0); c.lineTo(q, h); c.moveTo(0, q); c.lineTo(w, q); c.stroke(); }
}) });
MAT.paint = new THREE.MeshStandardMaterial({ color: 0xaaa69a, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
MAT.hangar = new THREE.MeshStandardMaterial({ color: 0x7d8274, roughness: 0.6, metalness: 0.4, side: THREE.DoubleSide });
MAT.lampW = new THREE.MeshStandardMaterial({ color: 0xfff2cc, emissive: 0xffe6a0, emissiveIntensity: 1.6 });
MAT.lampG = new THREE.MeshStandardMaterial({ color: 0x40ff80, emissive: 0x20ff60, emissiveIntensity: 1.6 });
MAT.lampR = new THREE.MeshStandardMaterial({ color: 0xff5040, emissive: 0xff2010, emissiveIntensity: 1.6 });
MAT.chute = new THREE.MeshStandardMaterial({ color: 0xd8d4c8, roughness: 0.95, side: THREE.DoubleSide });
MAT.sock = new THREE.MeshStandardMaterial({ color: 0xe8622a, roughness: 0.9, side: THREE.DoubleSide });
function buildField(F) {
  const y = F.h, s = F.s, X = o => F.x + s * o, slab = (w, l, x, z) => { addGeo(MAT.tarmac, boxM(w, 0.3, l, x, y + 0.05, z, 0, 8)); F.slabs.push([x - w / 2, x + w / 2, z - l / 2, z + l / 2]); };
  const line = (w, l, x, z) => addGeo(MAT.paint, boxM(w, 0.02, l, x, y + 0.205, z));
  F.slabs = []; slab(AERO.w, F.len, F.x, F.z); slab(16, F.len * 0.86, X(55), F.z); slab(56, 250, X(91), F.z);
  for (const k of [-0.42, 0, 0.42]) slab(28, 18, X(33), F.z + k * F.len);
  for (const e of [-1, 1]) {
    line(0.5, F.len - 8, F.x + e * 18.8, F.z);
    for (let i = 0; i < 4; i++) for (const q of [-1, 1]) line(2.2, 26, F.x + q * (3.4 + i * 4), F.z + e * (F.len / 2 - 20));     // the threshold
    for (const q of [-1, 1]) line(4, 34, F.x + q * 8, F.z + e * (F.len / 2 - 190));                                              // the touchdown mark
    for (let i = 0; i < 12; i++) addGeo(e === F.sg ? MAT.lampG : MAT.lampR, boxM(0.4, 0.3, 0.4, F.x - 18 + i * 36 / 11, y + 0.3, F.z + e * (F.len / 2 + 1)));
    for (let q = -F.len / 2 + 30; q < F.len / 2; q += 50) addGeo(MAT.lampW, boxM(0.3, 0.35, 0.3, F.x + e * 21, y + 0.3, F.z + q));
  }
  for (let q = -F.len / 2 + 60; q < F.len / 2 - 60; q += 42) line(0.7, 22, F.x, F.z + q);
  addGeo(MAT.paint, boxM(0.25, 0.02, F.len * 0.84, X(55), y + 0.205, F.z));
  // hangars at both ends of the apron, open towards it
  for (const e of [-1, 1]) for (const k of [0, 1]) {
    const hx = X(78 + k * 28), hz = F.z + e * 146, g = new THREE.CylinderGeometry(12, 12, 30, 18, 1, true, 0, Math.PI); g.rotateZ(Math.PI / 2); g.rotateY(Math.PI / 2); g.translate(hx, y, hz); addGeo(MAT.hangar, g);
    const w = new THREE.CircleGeometry(12, 18, 0, Math.PI); w.translate(hx, y, hz + e * 15); addGeo(MAT.hangar, w);
    solid(hx - 12, hx - 10.5, hz - 15, hz + 15, y, y + 7, 'hangar'); solid(hx + 10.5, hx + 12, hz - 15, hz + 15, y, y + 7, 'hangar'); solid(hx - 12, hx + 12, hz + e * 15 - 0.6, hz + e * 15 + 0.6, y, y + 11, 'hangar');
  }
  // the tower, the crew house, the fuel, the windsock
  const tx = X(127), tz = F.z + 60;
  addGeo(MAT.concrete, boxM(10, 7, 10, tx, y + 3.5, tz)); addGeo(MAT.concrete, boxM(5, 7, 5, tx, y + 10.5, tz)); addGeo(MAT.dark, boxM(7, 2.6, 7, tx, y + 15.3, tz)); addGeo(MAT.concrete, boxM(7.8, 0.4, 7.8, tx, y + 16.8, tz)); addGeo(MAT.lampR, boxM(0.3, 0.4, 0.3, tx, y + 17.3, tz));
  solid(tx - 5, tx + 5, tz - 5, tz + 5, y, y + 7, 'house'); solid(tx - 2.5, tx + 2.5, tz - 2.5, tz + 2.5, y, y + 17, 'tower');
  house(X(126), F.z + 25, 8, 16, 3.4, false);
  for (let i = 0; i < 3; i++) { const fx = X(128), fz = F.z - 40 - i * 13, g = new THREE.CylinderGeometry(4.5, 4.5, 5.5, 16); g.translate(fx, y + 2.75, fz); addGeo(MAT.metal, g); solid(fx - 4.5, fx + 4.5, fz - 4.5, fz + 4.5, y, y + 5.5, 'tank'); }
  const wx = X(-34), wz = F.z + F.sg * (F.len / 2 - 150), c = new THREE.CylinderGeometry(0.55, 0.25, 3.6, 10, 1, true); c.rotateZ(Math.PI / 2 - 0.25); c.translate(wx + 1.9, y + 6.2, wz); addGeo(MAT.sock, c); addGeo(MAT.metal, boxM(0.14, 6.6, 0.14, wx, y + 3.3, wz));
  // two machines of the garrison on the apron
  const types = F.side === 'sov' ? ['mig21', 'su25'] : ['f86', 'f4'];
  types.forEach((t, i) => {
    const D = aeroDim(t), m = VSPEC[t].build(), G = aeroGear(m.root, D), z = F.z + (i ? 92 : -92), h = m.half; for (const g of G.legs) g.pose(1);
    m.root.position.set(X(95), y + 0.2 + D.H, z); m.root.rotation.y = s * Math.PI / 2; WORLD.group.add(m.root);
    solid(X(95) - h.z, X(95) + h.z, z - 1.6, z + 1.6, y, y + D.H + 1.2, 'hangar'); solid(X(95) - 2, X(95) + 2, z - h.x, z + h.x, y, y + D.H + 0.4, 'hangar');
  });
}
// the runway is a slab above the ground; everywhere else it is the ground itself
function aeroFields() { const l = MAP && MAP.fields ? MAP.fields.slice() : [], A = MAP && MAP.airfield; if (A) { if (!A.F) A.F = { x: A.x, cx: A.x + 50, s: 1, z: A.z, sg: 1, len: A.len, h: A.h, mid: true, slabs: [[A.x - A.w / 2, A.x + A.w / 2, A.z - A.len / 2, A.z + A.len / 2], [A.x + 66, A.x + 84, A.z - A.len * 0.4, A.z + A.len * 0.4]].concat([-3, -2, -1, 0, 1, 2, 3].map(i => [A.x + 10, A.x + 70, A.z + i * A.len * 0.12 - 7, A.z + i * A.len * 0.12 + 7])) }; l.push(A.F); } return l; }
const aeroOwner = F => { if (!F.mid) return F.side; const p = MISSION && MISSION.pts.find(p => p.id === 'tower'); return p ? p.owner : null; };
function aeroAt(x, z, m = 0) { for (const F of aeroFields()) for (const S of F.slabs) if (x > S[0] - m && x < S[1] + m && z > S[2] - m && z < S[3] + m) return F; return null; }
function groundY(x, z) { const F = aeroAt(x, z); return F ? F.h + 0.2 : heightAt(x, z); }
function aeroHome(p) { let b = null, bd = 1e9; for (const F of aeroFields()) if (aeroOwner(F) === PL.side) { const d = Math.hypot(p.x - F.x, p.z - F.z); if (d < bd) { bd = d; b = F; } } return b; }

// ---- the gear of each type: nose leg z; main legs x, z; wheel radius, wheels on an axle, axles; inw: folds inwards ----
const GEAR = {
  su25: { H: 1.95, n: -4.3, m: [1.3, 1.0], r: 0.42 }, mig21: { H: 1.75, n: -4.2, m: [1.45, 1.0], r: 0.4, inw: 1 }, mig23: { H: 1.95, fix: 1, pm: 0.14, n: -4.6, m: [1.35, 1.2], r: 0.42 }, mig25: { H: 2.3, n: -5.4, m: [1.7, 2.2], r: 0.55 },
  mig15: { H: 1.6, n: -3.4, m: [1.7, 0.7], r: 0.33, inw: 1 }, f86: { H: 1.6, n: -3.4, m: [1.7, 0.7], r: 0.33, inw: 1 }, f4: { H: 2.35, n: -5.6, m: [2.5, 1.5], r: 0.42, inw: 1 }, f14: { H: 2.1, n: -5.4, m: [2.3, 1.9], r: 0.45 },
  tu22: { H: 3.3, n: -13, m: [2.7, 3.2], r: 0.55, w: 2, ax: 3 }, tu160: { H: 4.1, n: -16.5, m: [2.7, 3.4], r: 0.62, w: 2, ax: 3 }, b1b: { H: 3.7, n: -13.2, m: [2.4, 2.4], r: 0.56, w: 2, ax: 2 },
  b52: { H: 3.4, bike: [-8, 7.5], m: [1.3, 0], tip: 17, r: 0.65, w: 2, ax: 1 }, c130: { H: 3.0, n: -9.8, m: [1.75, 1.2], r: 0.62, ax: 2 }, an12: { H: 3.0, n: -10, m: [1.75, 1.2], r: 0.55, w: 2, ax: 2 },
  il76: { H: 3.7, n: -14.5, m: [2.0, 1.4], r: 0.6, w: 2, ax: 2 }, c141: { H: 3.7, n: -14.5, m: [2.0, 1.4], r: 0.6, w: 2, ax: 2 },
};
const heavyJet = S => !!(S.high || S.transport);
// measured once per type on a bare model: where the legs join the skin, how high it stands, how far it may lift its nose
function aeroDim(type) {
  if (AERO.dim[type]) return AERO.dim[type];
  const S = VSPEC[type], C = GEAR[type] || {}, m = S.build(), h = m.half, heavy = heavyJet(S), tris = [], v = V3(); m.root.updateMatrixWorld(true);
  m.root.traverse(o => { if (!o.isMesh || !o.visible || o === m.disc || o.isInstancedMesh) return; const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count, T = new Float32Array(n * 3); for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(o.matrixWorld); T[i * 3] = v.x; T[i * 3 + 1] = v.y; T[i * 3 + 2] = v.z; } tris.push({ T, mat: o.material }); });
  const under = (x, z) => { x += 0.017;   // the lowest skin over a point
    let y = null, mat = null;
    for (const { T, mat: q } of tris) for (let i = 0; i < T.length; i += 9) {
      const ax = T[i] - x, az = T[i + 2] - z, bx = T[i + 3] - x, bz = T[i + 5] - z, cx = T[i + 6] - x, cz = T[i + 8] - z, d = (bx - ax) * (cz - az) - (cx - ax) * (bz - az); if (Math.abs(d) < 1e-7) continue;
      const a = (bx * cz - cx * bz) / d, b = (cx * az - ax * cz) / d, c = 1 - a - b; if (a < 0 || b < 0 || c < 0) continue;
      const yy = a * T[i + 1] + b * T[i + 4] + c * T[i + 7]; if (y === null || yy < y) { y = yy; mat = q; }
    }
    return { y: y === null ? -0.4 : y, mat: mat || M.steel };
  };
  let low = 1e9; for (const { T } of tris) for (let i = 1; i < T.length; i += 3) low = Math.min(low, T[i]);
  const r = C.r || (heavy ? 0.55 : 0.4), H = Math.max(C.H || 0, C.fix ? 0 : -low + (heavy ? 0.75 : 0.6)), mz = C.bike ? C.bike[1] : (C.m || [0, h.z * 0.12])[1], mx = (C.m || [clamp(h.x * 0.2, 1.2, 2.6)])[0], legs = [];
  const leg = (x, z, k, o = {}) => { const a = under(x, z); legs.push(Object.assign({ x, z, y: a.y, mat: a.mat, r: r * k, w: C.w || 1, ax: 1 }, o)); };
  if (C.bike) { for (const z of C.bike) for (const s of [-1, 1]) leg(s * mx, z, 1, { nose: z < 0, fwd: z < 0 ? 1 : -1 }); for (const s of [-1, 1]) leg(s * C.tip, 0.5 + C.tip * 0.35, 0.5, { w: 1, fwd: -1 }); }
  else { leg(0, C.n || -h.z * 0.6, heavy ? 0.75 : 0.8, { nose: true, fwd: 1, w: 2, thin: 1 }); for (const s of [-1, 1]) leg(s * mx, mz, 1, { ax: C.ax || 1, s, inw: C.inw, fwd: -1 }); }
  // the nose-up angle at which the tail or an engine would scrape
  let pm = 0.24; for (const { T } of tris) for (let i = 0; i < T.length; i += 3) { const d = T[i + 2] - mz; if (d > 2) pm = Math.min(pm, Math.atan2(T[i + 1] + H - 0.35, d)); }
  m.root.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
  return (AERO.dim[type] = { H, mz, nz: C.bike ? C.bike[0] : C.n || -h.z * 0.6, pmax: C.pm || clamp(pm, 0.06, 0.24), legs });
}
// the legs themselves: a strut with a chrome piston, a brace, wheels, two doors; pose(1) is down, pose(0) folded away
function aeroGear(root, D) {
  const legs = D.legs.map(L => {
    const top = L.y + 0.12, len = top + D.H, G = grp(root, L.x, top, L.z), st = grp(G), wh = grp(G, 0, -len + L.r, 0), t = L.r * (L.thin ? 0.2 : 0.26), foot = -len + L.r;
    part(st, CYL(t, t * 1.15, Math.max(0.1, len * 0.62), 12), M.wgrey || M.steel, 0, -len * 0.31, 0); part(st, CYL(t * 0.62, t * 0.62, Math.max(0.1, len - L.r), 10), M.steel, 0, foot / 2, 0);
    const b = part(st, BOX(t * 0.8, Math.hypot(len * 0.5, len * 0.42), t * 0.8), M.steel, 0, -len * 0.27, (L.fwd > 0 ? 1 : -1) * len * 0.2); b.rotation.x = (L.fwd > 0 ? -1 : 1) * 0.7;
    part(st, BOX(t * 0.5, len * 0.22, t * 1.7), M.steel, 0, foot + len * 0.16, t);                  // the torque link
    const wd = L.r * (L.w > 1 ? 0.5 : 0.62), gap = L.w > 1 ? wd * 0.5 + t + 0.04 : L.nose ? 0 : wd * 0.5 + t, pitch = L.r * 2.12, spin = [];
    if (L.ax > 1) part(st, BOX(t * 1.5, t * 1.4, pitch * (L.ax - 1) + 0.2), M.steel, 0, foot, 0);
    for (let a = 0; a < L.ax; a++) {
      const w = grp(wh, 0, 0, (a - (L.ax - 1) / 2) * pitch), xs = L.w > 1 ? [-gap, gap] : [(L.x < 0 ? -1 : 1) * gap];
      wheels(w, xs.map(x => [x, 0, 0]), L.r, wd, M.rubber, M.steel); tubeX(w, t * 0.45, gap * 2 + 0.05, M.steel, 0, 0, 0, 8); for (const x of xs) part(w, BOX(wd + 0.05, L.r * 0.16, L.r * 0.8), M.black, x, 0, 0); bake(w); spin.push(w);
    }
    bake(st);
    const dw = Math.max(0.28, L.r * 0.95), dl = Math.min(len * 1.05, 2.6), doors = [-1, 1].map(q => { const d = grp(root, L.x + q * dw, L.y - 0.02, L.z + (L.inw ? 0 : -L.fwd * dl * 0.4)); part(d, BOX(0.035, dw * 0.95, dl), L.mat, 0, -dw * 0.48, 0); d.userData.q = q; return d; });
    return { L, G, wh, spin, pose(k) {
      const a = (1 - smooth(0.15, 1, k)) * 1.62, on = k > 0.02; G.visible = on; for (const d of doors) { d.visible = on; d.rotation.z = -d.userData.q * (1 - smooth(0, 0.3, k)) * 1.5; }
      if (L.inw) G.rotation.z = -L.s * a; else G.rotation.x = L.fwd * a; G.position.y = top + (a / 1.62) * L.r * 0.7;
    } };
  });
  return { legs, k: -1, spin: 0, steer: 0 };
}
function gearInit(u) { if (u.G3) return u.G3; airPoints(u); u.gd = aeroDim(u.type); u.G3 = aeroGear(u.root, u.gd); return u.G3; }   // the contact points are found before the gear is added
function gearFrame(dt) {
  for (const u of UNITS) {
    if (u.cls !== 'plane' || !u.m || !u.alive && !u.G3) continue;
    const netU = u.mirror || u.remote; let want = u.player ? !!u.gearDn : !!u.onGear;
    if (netU && u.alive) { const D = aeroDim(u.type), up = u.pos.y - heightAt(u.pos.x, u.pos.z); want = up < D.H + 1.5 || up < 140 && u.speed < 120 && u.speed > 1; }
    if (!u.alive) want = (u.gear || 0) > 0.5;
    if (!want && !u.gear) { if (u.G3 && u.G3.k) { u.G3.k = 0; for (const l of u.G3.legs) l.pose(0); } continue; }
    const G = gearInit(u); if (u.gear === undefined) u.gear = want ? 1 : 0;
    u.gear = clamp(u.gear + (want ? dt : -dt) / 2.2, 0, 1); if (G.k !== u.gear) { G.k = u.gear; for (const l of G.legs) l.pose(u.gear); }
    const rolls = u.onGear || netU && u.pos.y - heightAt(u.pos.x, u.pos.z) < u.gd.H + 0.6; G.v = rolls ? u.speed : (G.v || 0) * Math.max(0, 1 - dt);
    for (const l of G.legs) { for (const w of l.spin) w.rotation.x -= G.v / l.L.r * dt; if (l.L.nose) l.G.rotation.y = u.onGear ? lerp(l.G.rotation.y, (u.steer || 0) * 0.6 * clamp(1 - u.speed / 60, 0.1, 1), Math.min(1, dt * 5)) : 0; }
    chuteFrame(u, dt);
  }
}
const _gearSonic = updateSonic;
updateSonic = function (dt) { _gearSonic(dt); gearFrame(dt); };

// ---- the drag chute: comes out by itself with the brakes at speed, falls off when slow ----
function chuteFrame(u, dt) {
  const on = u.alive && u.onGear && u.chuteOn;
  if (on && !u.chuteM) { const g = new THREE.Group(), r = heavyJet(u.S) ? 2.3 : 1.4, c = new THREE.SphereGeometry(r, 18, 8, 0, 6.283, 0, 1.25); c.rotateX(Math.PI / 2); c.scale(1, 1, 0.8); part(g, c, MAT.chute, 0, 0, r * 4.6); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; barTo(g, [0, 0, 0], [Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94, r * 4.9], 0.02, M.steel); } g.position.set(0, 0.4, u.m.half.z); u.root.add(g); u.chuteM = g; u.chuteK = 0.05; }
  if (u.chuteM) { if (!on) { u.root.remove(u.chuteM); u.chuteM.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); u.chuteM = null; } else { u.chuteK = Math.min(1, u.chuteK + dt * 2.5); u.chuteM.scale.set(u.chuteK, u.chuteK, 0.4 + 0.6 * u.chuteK); u.chuteM.rotation.set(Math.sin(GAME.t * 7) * 0.05, Math.sin(GAME.t * 5) * 0.06, 0); } }
}

// ---- the stall speed by height over the ground: 60% of the type's own low down, 115% from 1500 m up ----
const stallAlt = h => lerp(0.6, 1.15, smooth(80, 1500, h));
// ---- the air brake: hold Z, or S with the throttle already at the bottom ----
const airBrake = u => !!(u.player && PL.veh === u && (KEY.KeyZ || KEY.KeyS && (u.thr ?? 1) <= 0.26));
const brakeDrag = (u, heavy) => { const on = airBrake(u); if (on && !u.brk) SND.whoosh(u.pos); u.brk = on; return (u.brkK || 0) * (3 + u.speed * u.speed * 0.0004) * (heavy ? 0.7 : 1); };
// two plates on the back of the fuselage, hinged at the front edge
function brakePlates(u) {
  const g = u.brkM = new THREE.Group(), k = heavyJet(u.S) ? 1.9 : 1, z = u.m.half.z * 0.12, m = new THREE.MeshStandardMaterial({ color: 0x8a3b2c, roughness: 0.8, metalness: 0.3, side: THREE.DoubleSide });
  u.root.updateMatrixWorld(true);
  const rc = new THREE.Raycaster(), ty = u.m.half.y * 4 + 6, up = V3(0, 1, 0).transformDirection(u.root.matrixWorld);
  for (const sx of [-1, 1]) {
    const x = sx * 0.42 * k; rc.set(u.root.localToWorld(V3(x, ty, z)), up.clone().negate()); rc.far = ty * 2;
    const h = rc.intersectObject(u.root, true).find(q => q.object.isMesh && q.object.visible); if (!h) continue;
    const p = new THREE.Group(), y = u.root.worldToLocal(h.point.clone()).y; p.position.set(x, y + 0.03, z);
    part(p, BOX(0.72 * k, 0.05, 1.3 * k), m, 0, 0, 0.65 * k); g.add(p);
  }
  u.root.add(g);
}
const _brkSonic = updateSonic;
updateSonic = function (dt) {
  _brkSonic(dt);
  for (const u of UNITS) {
    if (u.cls !== 'plane' || !u.brk && !u.brkK) continue;
    if (!u.alive || PL.veh !== u) u.brk = false; if (u.brk && !u.brkM) brakePlates(u);
    u.brkK = clamp((u.brkK || 0) + (u.brk ? dt : -dt) / 0.5, 0, 1);
    if (u.brkM) { u.brkM.visible = u.brkK > 0; for (const p of u.brkM.children) p.rotation.x = -u.brkK * 0.95; }
  }
};

// ---- flying with the gear out, touching down ----
const liftV = u => (u.S.stall || u.S.maxV * 0.27) * (u.pf ? u.pf.lift : 1) * 0.78;   // the flaps come out with the gear
function gearKey() {
  const u = PL.veh; if (u.onGear) { HUD.msg(tr('gearOnGround')); return; }
  if (!u.gearDn && u.speed > 165) { HUD.msg(tr('gearFast')); SND.beep(420, 0.15); return; }
  u.gearDn = !u.gearDn; SND.clank(u.pos); HUD.msg(tr(u.gearDn ? 'gearDown' : 'gearUp'));
}
const _gearKey = playerKey;
playerKey = function (code) {
  const u = PL.veh;
  if (GAME.state === 'play' && PL.body && PL.body.alive && u && u.cls === 'plane' && !PL.ride) {
    if (code === 'KeyL') { gearKey(); return; }
    if (code === 'KeyE' && u.onGear && u.speed > 6) { HUD.msg(tr('stopFirst')); return; }
  }
  return _gearKey(code);
};
const aloft = u => !u.onGear && u.pos.y - heightAt(u.pos.x, u.pos.z) > 4;
// called by flyPlane() after each step; true: it is on its wheels, or it is no more
function gearFly(u) {
  const g = groundY(u.pos.x, u.pos.z), D = (u.gear || 0) > 0 ? (gearInit(u), u.gd) : null, up = u.pos.y - g;
  if (u.gearDn && u.speed > 172) { u.gearDn = false; HUD.msg(tr('gearAuto')); SND.clank(u.pos); }
  if (!D || u.gear < 0.95) { if (up < 2) { kill(u, null, 'crash'); return true; } gearWarn(u, up); return false; }
  const free = up - D.H; if (free > 40) return false;
  u.pitch = Math.min(u.pitch, D.pmax + Math.max(0, free) / u.m.half.z * 0.9);   // the tail must not scrape
  if (free > 0 || u.vel.y > 0) return false;
  const vy = -u.vel.y, F = aeroAt(u.pos.x, u.pos.z), n = normalAt(u.pos.x, u.pos.z).y;
  if (vy > 12 || Math.abs(u.roll) > 0.5 || u.pitch < -0.3 || !F && n < 0.97) { kill(u, null, 'crash'); return true; }
  u.onGear = true; u.sink = 0; u.stalled = false; u.vel.y = 0; u.pos.y = g + D.H; u.landT = 0; PL.fl = null;
  for (const l of u.G3.legs) if (!l.L.nose) { const p = u.root.localToWorld(V3(l.L.x, -D.H, l.L.z)); for (let i = 0; i < 6; i++) SMOKE.add(p.x + rand(-0.4, 0.4), p.y + 0.3, p.z + rand(-0.4, 0.4), rand(-1, 1), rand(0.5, 1.5), rand(-1, 1), rand(0.8, 1.6), 0.7, 3, F ? 0xb8b8b4 : 0xa08a6a, 0xd8d4cc, 0.6, 0, 1, 0); }
  { const s = spot(u.pos, 1.5); if (s) { burst(s.n, s.t, 'bandpass', 1900, 2.5, 0.35, 0.7, 0.01); burst(s.n, s.t, 'lowpass', 260, 0.7, 0.4, 0.8, 0.005); } }
  CAM.shake = Math.max(CAM.shake, clamp(vy / 12, 0.1, 0.8));
  if (vy > 7.5) { HUD.warn(tr('hardLand')); damage(u, u.maxHp * (vy - 6) * 0.06, 'crash', null); } else HUD.msg(tr('touch'));
  return true;
}
// a light hand on the runway: near the ground over a field the descent is eased, as a good pilot would flare
function gearFlare(u) {
  if (!(u.gear > 0.95) || !u.gd) return; const F = aeroAt(u.pos.x, u.pos.z, 25); if (!F) return;
  const free = u.pos.y - F.h - 0.2 - u.gd.H; if (free < 25 && u.pitch > -0.28) u.vel.y = Math.max(u.vel.y, -(3 + Math.max(0, free) * 1.1));
}
function gearWarn(u, up) {
  if (u.gearDn || up > 160 || u.speed > 150 || (u.gwT = (u.gwT || 0) - 1 / 60) > 0) return; const F = aeroHome(u.pos);
  if (F && Math.abs(u.pos.x - F.x) < 300 && Math.abs(u.pos.z - F.z) < F.len / 2 + 1500 && u.vel.y < 1) { u.gwT = 3; HUD.warn(tr('gearWarn')); COCKPIT.say('gear'); }
}

// ---- rolling: throttle, brakes, steering, the nose comes up at speed ----
const _aeroFly = flyPlane;
flyPlane = function (u, dt) { if (!u.onGear) { _aeroFly(u, dt); return; } u.brk = u.speed > 12 && (!!KEY.KeyZ || !!KEY.KeyS); rollPlane(u, dt); };
const brakeRoll = u => (u.brkK || 0) * u.speed * u.speed * 0.0004;
function rollPlane(u, dt) {
  gearInit(u); const D = u.gd, heavy = heavyJet(u.S), wep = KEY.ShiftLeft || KEY.ShiftRight, F = aeroAt(u.pos.x, u.pos.z), vR = liftV(u) * 1.1, pw = u.pf ? u.pf.power : 1;
  if (KEY.KeyC) { if (!PL.fl) PL.fl = { y: PL.camYaw, p: PL.camPitch }; } else if (PL.fl) { PL.camYaw = PL.fl.y; PL.camPitch = PL.fl.p; PL.fl = null; }
  const aimY = PL.fl ? PL.fl.y : PL.camYaw, aimP = PL.fl ? PL.fl.p : PL.camPitch;
  u.gearDn = true; u.gear = 1; u.landT = (u.landT || 0) + dt;
  u.thr = clamp((u.thr ?? 0) + ((KEY.KeyW ? 1 : 0) * 0.5 - (KEY.KeyS ? 1 : 0) * 1.2) * dt, 0, 1); u.heat = wep ? 1.4 : u.thr ** 1.5;
  let v = u.speed; const brake = KEY.KeyS && u.thr < 0.02;
  let a = u.thr * pw * (heavy ? 6 : 8.5) * (wep ? (u.S.mach ? 1.5 : 1.2) : 1) * Math.max(0, 1 - (v / (vR * 2.2)) ** 2);
  if (brake && v > 32) u.chuteOn = true; if (v < 12 || u.thr > 0.3) u.chuteOn = false;
  const drag = (v > 0.05 ? (F ? 0.35 : 1.6) + v * v * 0.00025 : 0) + (brake && v > 0 ? (heavy ? 8.5 : 10) : 0) + (u.chuteOn ? v * v * 0.0011 : 0);
  if (brake && v < 0.3 && u.landT > 1) v = Math.max(-2.5, v - 1.2 * dt);         // standing still, S pushes it back slowly
  else { const was = v; v += (a - Math.sign(v) * (drag + (v > 0 ? brakeRoll(u) : 0))) * dt; if (was * v < 0 && a < 0.5) v = 0; if (v < 0 && !KEY.KeyS) v = Math.min(0, v + 3 * dt); }
  u.speed = v;
  const keyS = (KEY.KeyA ? 1 : 0) - (KEY.KeyD ? 1 : 0), st = keyS || (Math.abs(v) > 1 ? clamp(wrapA(aimY - u.yaw) * 1.6, -1, 1) : 0); u.steer = st;
  u.yaw = wrapA(u.yaw + st * Math.sign(v || 1) * Math.min(0.6, Math.abs(v) * 0.07) * Math.min(1, 26 / Math.max(1, Math.abs(v))) * dt);
  const fx = -Math.sin(u.yaw), fz = -Math.cos(u.yaw), span = D.mz - D.nz;
  u.pos.x += fx * v * dt; u.pos.z += fz * v * dt; u.vel.set(fx * v, 0, fz * v);
  // it stands on the ground under its wheels: level on the runway, tilted on a slope
  const gm = groundY(u.pos.x - fx * D.mz, u.pos.z - fz * D.mz), gn = groundY(u.pos.x - fx * D.nz, u.pos.z - fz * D.nz), w = D.legs[D.legs.length - 1].x, gr = groundY(u.pos.x - fz * w, u.pos.z + fx * w), gl = groundY(u.pos.x + fz * w, u.pos.z - fx * w), tilt = Math.atan2(gn - gm, span);
  const lift = v > vR * 0.8 ? clamp(aimP + 0.08, 0, D.pmax) : 0; u.nose = lerp(u.nose || 0, lift, Math.min(1, dt * (heavy ? 1.6 : 2.6)));
  u.pitch = lerp(u.pitch, tilt + u.nose, Math.min(1, dt * 8)); u.roll = lerp(u.roll, clamp(Math.atan2(gr - gl, w * 2), -0.3, 0.3), Math.min(1, dt * 6));
  const gy = Math.max(gm, groundY(u.pos.x, u.pos.z) - 0.4), y = gy + D.H * Math.cos(u.pitch) + Math.sin(u.pitch) * D.mz; u.pos.y = dt ? Math.max(gm + 0.5, lerp(u.pos.y, y, Math.min(1, dt * 14))) : y;
  if (!F && Math.abs(v) > 22) { CAM.shake = Math.max(CAM.shake, 0.12); if (Math.abs(tilt) > 0.24) { kill(u, null, 'crash'); return; } }
  if (Math.random() < Math.abs(v) * dt * (F ? 0.02 : 0.5)) SMOKE.add(u.pos.x - fx * D.mz + rand(-2, 2), gy + 0.3, u.pos.z - fz * D.mz + rand(-2, 2), rand(-1, 1), rand(0.4, 1.4), rand(-1, 1), rand(1, 2.4), 0.8, 4, 0xa08a6a, 0xc8b89c, 0.45, 0, 1.2, 0);
  placeVeh(u, dt);
  if (waterAt(u.pos.x, u.pos.z) > gy + 1.2) { kill(u, null, 'crash'); return; }
  const tq = airTouch(u); if (tq) { if (Math.abs(v) < 9) { u.pos.x -= fx * v * dt * 3; u.pos.z -= fz * v * dt * 3; u.speed = 0; u.thr = 0; placeVeh(u, 0); } else { kill(u, null, 'crash'); return; } }
  engineSound(u, 0.15 + u.thr * 0.75 + (wep ? 0.2 : 0));
  if (v > vR && u.nose > D.pmax * 0.45) { u.onGear = false; u.nose = 0; u.pos.y += 0.25; u.chuteOn = false; u.sink = 0; u.stalled = false; u.thr = Math.max(u.thr, 0.5); HUD.msg(tr('airborne')); return; }
  if (v > vR && !(u.vrT > GAME.t)) { u.vrT = GAME.t + 6; HUD.msg(tr('rotate')); }
  aeroService(u, F, dt);
}
// the ground crew: on the home field, standing still
function aeroService(u, F, dt) {
  if (!F || aeroOwner(F) !== PL.side || Math.abs(u.speed) > 0.6) { u.svc = 0; return; }
  const A = ARMS[u.type] && (ARMS[u.type].find(a => a.id === u.armId) || ARMS[u.type][0]), full = !A || u.ammoR >= (A.r || 0) && u.ammoB >= (A.b || 0) && u.ammoA >= (A.a || 0) && (u.ammoM || 0) >= (A.m || 0) && u.ammoG >= (A.g || 0) && u.ammoC >= (A.c || 0), FL = u.flares0 || 0, hurt = u.hp < u.maxHp || u.dmg;
  if (full && !hurt && PL.flares >= FL) { if (u.svc) { u.svc = 0; HUD.radio(tr('svcDone')); } return; }
  if (!u.svc) HUD.msg(tr('svc')); u.svc = (u.svc || 0) + dt;
  if (u.dmg) u.dmg.fire = 0; u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.09 * dt); if (u.hp >= u.maxHp) { u.dmg = null; airMend(u); }
  if (u.svc > 6 && !(full && PL.flares >= FL)) { if (A) applyArm(u, A.id); PL.flares = Math.max(PL.flares, FL); SND.reload(); COCKPIT.say('full'); }
}
// nobody at the controls: it rolls to a stop and stands
function aeroRest(u, dt) {
  gearInit(u); u.speed *= Math.max(0, 1 - dt * 1.5); if (Math.abs(u.speed) < 0.2) u.speed = 0; u.thr = 0; u.chuteOn = false;
  const fx = -Math.sin(u.yaw), fz = -Math.cos(u.yaw); u.pos.x += fx * u.speed * dt; u.pos.z += fz * u.speed * dt; u.vel.set(0, 0, 0);
  u.pitch = lerp(u.pitch, Math.atan2(groundY(u.pos.x - fx * u.gd.nz, u.pos.z - fz * u.gd.nz) - groundY(u.pos.x - fx * u.gd.mz, u.pos.z - fz * u.gd.mz), u.gd.mz - u.gd.nz), Math.min(1, dt * 4));
  u.pos.y = groundY(u.pos.x - fx * u.gd.mz, u.pos.z - fz * u.gd.mz) + u.gd.H * Math.cos(u.pitch) + Math.sin(u.pitch) * u.gd.mz; placeVeh(u, dt);
}
// the start on the runway: the far end, or the next free place before it
function aeroStart(side) {
  const F = MAP.fields && MAP.fields.find(f => f.side === side); if (!F) return null; let z = F.z + F.sg * (F.len / 2 - 40);
  for (let i = 0; i < 6 && UNITS.some(u => u.kind === 'veh' && u.alive && Math.abs(u.pos.x - F.x) < 45 && Math.abs(u.pos.z - z) < 45); i++) z -= F.sg * 65;
  return { x: F.x, z, yaw: F.sg > 0 ? 0 : Math.PI, F };
}
function aeroStand(u) { gearInit(u); u.onGear = true; u.gearDn = true; u.gear = 1; u.thr = 0; u.speed = 0; u.vel.set(0, 0, 0); u.pitch = u.roll = 0; u.landT = 0; u.pos.y = groundY(u.pos.x, u.pos.z) + u.gd.H; placeVeh(u, 0); }

// ---- the home field on the screen and on the map ----
const aeroTag = document.createElement('div'); aeroTag.style.cssText = 'position:absolute;transform:translate(-50%,-100%);color:#9fe0a8;font:600 13px sans-serif;text-shadow:0 1px 3px #000;pointer-events:none;display:none;white-space:nowrap'; $('hud').appendChild(aeroTag);
function aeroMark() {
  const u = PL.veh, F = u && u.cls === 'plane' && !u.onGear && !PL.ride && MISSION ? aeroHome(u.pos) : null, s = F && toScreen(V3(F.x, F.h + 14, F.z + F.sg * F.len * 0.3));
  if (!s || s.off) { aeroTag.style.display = 'none'; return; }
  aeroTag.style.display = 'block'; aeroTag.style.left = s.x + 'px'; aeroTag.style.top = s.y + 'px'; aeroTag.textContent = '▬ ' + tr('aero') + ' ' + (Math.hypot(u.pos.x - F.x, u.pos.z - F.z) / 1000).toFixed(1) + ' ' + tr('u_km') + ' ▬';
}
function aeroDrawMap(x, P, scale) {
  for (const F of aeroFields()) { const o = aeroOwner(F); x.fillStyle = o === PL.side ? 'rgba(159,224,168,0.9)' : o ? 'rgba(224,120,100,0.8)' : 'rgba(220,215,200,0.7)'; const w = Math.max(4, AERO.w * scale); x.fillRect((F.x - P.x) * scale - w / 2, (F.z - F.len / 2 - P.z) * scale, w, F.len * scale); }
}
function gearHud(V) { return ` · ${tr('thr')} ${Math.round((V.thr || 0) * 100)}% · L ${tr('gear')} ${(V.gear || 0) > 0.95 ? '▼' : (V.gear || 0) > 0.02 ? '…' : '▲'} · Z ${tr('brk')} ${V.brk ? '▼' : '▲'}`; }

// ======================= TEXT =======================
const AERO_STR = {
  ru: { brk: 'возд. тормоз', thr: 'газ', gear: 'шасси', gearKey: 'шасси', aero: 'Аэродром', stLabel: 'Старт', stField: 'С аэродрома', stAir: 'Сразу в воздухе', gearDown: 'Шасси выпускаются', gearUp: 'Шасси убираются', gearAuto: 'Скорость велика: шасси убраны', gearFast: 'Слишком быстро для шасси: сбрось до 590 км/ч', gearOnGround: 'На земле шасси не убрать', stopFirst: 'Сначала остановись (S)', touch: 'Касание! Держи S — тормоз и парашют', hardLand: 'ЖЁСТКАЯ ПОСАДКА', airborne: 'Отрыв! L — убрать шасси', rotate: 'Скорость есть: мышь вверх — отрывай нос!', gearWarn: 'ВЫПУСТИ ШАССИ (L)', svc: 'Техники работают: ремонт и загрузка…', svcDone: 'Самолёт готов: починен и заряжен. Можно взлетать!', startHint: 'Держи W и Shift — разгон, потом мышь вверх',
    cRoll: 'W газ · Shift форсаж · S тормоз · A/D или мышь — руль · мышь вверх на скорости — взлёт · на своём аэродроме стой: ремонт и перезарядка' },
  uk: { brk: 'пов. гальмо', thr: 'газ', gear: 'шасі', gearKey: 'шасі', aero: 'Аеродром', stLabel: 'Старт', stField: 'З аеродрому', stAir: 'Одразу в повітрі', gearDown: 'Шасі випускаються', gearUp: 'Шасі прибираються', gearAuto: 'Швидкість завелика: шасі прибрано', gearFast: 'Зашвидко для шасі: скинь до 590 км/год', gearOnGround: 'На землі шасі не прибрати', stopFirst: 'Спершу зупинись (S)', touch: 'Торкання! Тримай S — гальма і парашут', hardLand: 'ЖОРСТКА ПОСАДКА', airborne: 'Відрив! L — прибрати шасі', rotate: 'Швидкість є: миша вгору — піднімай ніс!', gearWarn: 'ВИПУСТИ ШАСІ (L)', svc: 'Техніки працюють: ремонт і завантаження…', svcDone: 'Літак готовий: полагоджений і заряджений. Можна злітати!', startHint: 'Тримай W і Shift — розгін, потім миша вгору',
    cRoll: 'W газ · Shift форсаж · S гальмо · A/D або миша — кермо · миша вгору на швидкості — зліт · на своєму аеродромі стій: ремонт і перезарядка' },
  en: { brk: 'air brake', thr: 'throttle', gear: 'gear', gearKey: 'gear', aero: 'Airfield', stLabel: 'Start', stField: 'From the airfield', stAir: 'Already in the air', gearDown: 'Gear going down', gearUp: 'Gear going up', gearAuto: 'Too fast: the gear is up', gearFast: 'Too fast for the gear: slow down to 590 km/h', gearOnGround: 'The gear stays down on the ground', stopFirst: 'Stop first (S)', touch: 'Touchdown! Hold S — brakes and the chute', hardLand: 'HARD LANDING', airborne: 'Airborne! L — gear up', rotate: 'Speed is up: mouse up — lift the nose!', gearWarn: 'GEAR DOWN! (L)', svc: 'The ground crew is at work: repair and loading…', svcDone: 'The aircraft is repaired and loaded. Ready for take-off!', startHint: 'Hold W and Shift to speed up, then mouse up',
    cRoll: 'W throttle · Shift afterburner · S brakes · A/D or mouse — steer · mouse up at speed — take off · stand on your own airfield: repair and rearm' },
};

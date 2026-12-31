'use strict';
// ======================= THE PINE FOREST OF SHIRIN-DARA =======================
// One old forest on the side of the valley, away from the points: tall straight pines with room between them, green moss under them,
// fallen logs, young firs. Nobody sees far in it, bullets stay in the trunks, cars do not get through, a tank pushes its way.
const WF = { map: null, x: 0, z: 0, rx: 130, rz: 240, gap: 5.6, H: 22, n: 0 };
const WF_BIG = [-906, -7000, 230, 380];   // the place on the 25 km map
WOOD_SH.pine = { r: 0.25, h0: 13.2, h1: 22.5, R: 2.1 };
// Dare-Nur: half of its woods are pines, in patches of a hundred metres or two all over the map. The patches keep off the road and the river.
const PF = { map: null, half: false, q: null, n: 0, c: 16, gap: 8, los: 1 };
function wfHalf(def) { if (PF.map !== def) { PF.map = def; PF.half = !!def && (def.base || def.id) === 'forest'; PF.gap = def && def.big ? 17 : 10; PF.los = def && def.big ? 0.2 : 0.4; if (PF.half) { PF.c = def.big ? 16 : 8; PF.n = Math.ceil(WORLD.size / PF.c) + 2; PF.q = new Uint8Array(PF.n * PF.n).fill(255); } else PF.q = null; } return PF.half; }
const pfRaw = (x, z) => smooth(-0.035, 0.045, noise2(x * 0.0072 + 31.3, z * 0.0072 + 8.7) + 0.3 * noise2(x * 0.021 + 3.1, z * 0.021 + 17.9) + 0.07 * noise2(x * 0.08, z * 0.08));
function pfAt(x, z) { const m = pfRaw(x, z); return m > 0 ? m * smooth(9, 15, Math.abs(x - roadX(z))) * smooth(14, 22, Math.abs(x - riverX(z))) : 0; }
function pfCell(x, z) {   // the same, kept in a coarse grid: asked many times by every look of every soldier
  const i = Math.floor((x + WORLD.size / 2) / PF.c), j = Math.floor((z + WORLD.size / 2) / PF.c); if (i < 0 || j < 0 || i >= PF.n || j >= PF.n) return 0; const k = j * PF.n + i;
  return (PF.q[k] === 255 ? PF.q[k] = Math.round((MAP.big ? pfWood : pfAt)((i + 0.5) * PF.c - WORLD.size / 2, (j + 0.5) * PF.c - WORLD.size / 2) * 254) : PF.q[k]) / 254;
}
function wfAt(x, z) { const def = MAP;   // 0 outside, 1 in the forest, a ragged edge between
  if (wfHalf(def)) return pfAt(x, z);
  if (!def || (def.base || def.id) !== 'valley') return 0; if (WF.map !== def) { WF.map = def; [WF.x, WF.z, WF.rx, WF.rz] = def.big ? WF_BIG : [500, 260, 130, 240]; }
  const a = (x - WF.x) / WF.rx, b = (z - WF.z) / WF.rz, q = a * a + b * b; if (q > 1.5) return 0;
  return smooth(0, 0.16, 1 - q + 0.34 * noise2(x * 0.014 + 5, z * 0.014));
}
// ---- the tree ----
function wfPine(seed) {
  const r = natR(seed), H = WF.H, C = V3(0, 15, 0), br = (l, y, L, a, up, w, k) => l.push([y, L, a, up, w, k]), hi = [], lo = [];
  for (let i = 0; i < 26; i++) { const k = i / 25, y = 12.6 + k * (H - 13), L = (2.5 * Math.sin(Math.PI * clamp(0.28 + k * 0.72, 0, 0.97)) + 0.5) * (0.75 + r() * 0.5); br(hi, y, L, i * 2.4 + r(), 0.2 + r() * 0.5, L * 0.5 + 0.35, 0.75 + 0.6 * k); }
  for (let i = 0; i < 9; i++) { const k = i / 8, y = 13 + k * (H - 14), L = 2.5 * Math.sin(Math.PI * clamp(0.3 + k * 0.7, 0, 0.95)) + 0.7; br(lo, y, L, i * 2.4, 0.3, L * 0.95 + 0.6, 0.72 + 0.6 * k); }
  const cards = l => {
    const pos = [], nor = [], uv = [], col = [], idx = [];
    for (const [y, L, a, up, w, k] of l) { const c = Math.cos(a), s = Math.sin(a), b = pos.length / 3; for (const [u, v] of [[0, -1], [0, 1], [0.55, -1], [0.55, 1], [1, -1], [1, 1]]) { const o = u * L; pos.push(c * o - s * v * w, y + up * o - 0.35 * u * u * L - Math.abs(v) * w * 0.35, s * o + c * v * w); const q = V3(c * 0.6, 0.8, s * 0.6).normalize(); nor.push(q.x, q.y, q.z); uv.push(u, v * 0.5 + 0.5); const e = k * (0.6 + 0.5 * u); col.push(e, e, e); } idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3, b + 2, b + 4, b + 3, b + 3, b + 4, b + 5); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
  };
  // the bark: grey and dark below, orange above
  const paint = g => { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = smooth(5, 11.5, p.getY(i)); c[i * 3] = lerp(0.5, 1.25, k); c[i * 3 + 1] = lerp(0.47, 0.68, k); c[i * 3 + 2] = lerp(0.46, 0.4, k); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
  const trunk = (cut, seg) => THREE.BufferGeometryUtils.mergeBufferGeometries(cut.slice(1).map((y, i) => { const R = h => 0.25 * (1 - 0.8 * Math.max(0, h) / H) + (h < 0.4 ? 0.035 : 0); const g = natLimb(V3(0, cut[i], 0), V3(0, y, 0), 0.21, 0.2, seg), p = g.attributes.position, U = g.attributes.uv; for (let j = 0; j < p.count; j++) { const h = p.getY(j), k = R(h) / Math.hypot(p.getX(j), p.getZ(j)); p.setX(j, p.getX(j) * k); p.setZ(j, p.getZ(j) * k); U.setY(j, h / 1.6); } return g; }));
  const stubs = []; for (let i = 0; i < 9; i++) { const y = 5 + r() * 7.5, a = r() * 6.3, L = 0.35 + r() * 0.8; stubs.push(natLimb(V3(0, y, 0), V3(Math.cos(a) * L, y + 0.05 - r() * 0.2, Math.sin(a) * L), 0.028, 0.01, 3)); }   // dead branches
  return { wood: paint(THREE.BufferGeometryUtils.mergeBufferGeometries([trunk([-0.5, 0.5, 5, 11.5, H - 0.6], 8), ...stubs])), wlo: paint(trunk([-0.5, 5, 11.5, H - 1], 4)), hi: cards(hi), lo: cards(lo) };
}
const wfBark = (far = false) => {
  const id = far ? 'pbark~' : 'pbark'; if (NAT.mats[id]) return NAT.mats[id]; const m = NAT.mats[id] = new THREE.MeshStandardMaterial({ map: tex('bark', 1), roughness: 1, vertexColors: true }); m.userData.tree = m.userData.lin = true;
  m.onBeforeCompile = sh => { sh.uniforms.natC = far ? NAT.ctr : NAT.none; sh.vertexShader = NAT_FAR + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + NAT_CUT); }; m.customProgramCacheKey = () => 'bark'; return m;
};
// ---- planting ----
const wfFree = (x, z) => { const h = heightAt(x, z); return Math.abs(x - roadX(z)) > 12 && normalAt(x, z, _v1).y > 0.8 && waterAt(x, z) < h - 0.5 && !Object.values(PLACES).some(P => Math.hypot(x - P.x, z - P.z) < P.r + 14) && !aeroAt(x, z, 50) && !inField(x, z) && !bldNear(x, z).some(b => x > b.x0 - 1.5 && x < b.x1 + 1.5 && z > b.z0 - 1.5 && z < b.z1 + 1.5); };
const wfTilt = (t, d) => { const s = 0.82 + natFr(t[0] * 3.1 + t[1]) * 0.42; d.rotation.set((natFr(t[1] * 5.3) - 0.5) * 0.05, natFr(t[1] * 1.7) * 6.283, (natFr(t[0] * 4.9) - 0.5) * 0.05); d.scale.set(s, 0.9 + natFr(t[1] * 2.3) * 0.25, s); return 0; };
const wfPut = L => { for (let i = 0; i < 2; i++) natPlant(natGeo('wf' + i, () => wfPine(7 + i * 12)), L.filter(t => (natFr(t[0] * 7.7 + t[1] * 5.1) < 0.5) === !i), 'needle', wfTilt, 'pine', { bark: wfBark, n: 1300 }); };
// The whole land is wooded, on the big map too, not only the valley: groves and glades. Half of the groves are conifers, pines with firs among
// them, the other half the ordinary broad trees. Nothing is planted before the firs of the slopes are known, then all of it at once.
let pfArg = null;
const pfWood = (x, z) => smooth(-0.32, 0.12, noise2(x * 0.0031 + 71.7, z * 0.0031 + 40.3) + 0.45 * noise2(x * 0.011 + 12.9, z * 0.011 + 77.1));   // 0 a glade, 1 a thicket
const pfAir = (x, z) => aeroFields().some(F => Math.abs(x - F.cx) < AERO.hw + 60 && Math.abs(z - F.z) < F.len / 2 + 800);   // the way of the planes over the ends of a runway
function pfFill(def) {   // the country outside the valley: [conifers, broad trees]
  const big = def.big, g = big ? 20 : 13, r = natR(97), Z = big ? WORLD.play + 500 : 1750, C = [], B = [], P = Object.values(PLACES);
  for (let z = -Z; z < Z; z += g) { const rx = riverX(z), W = MAP.width(z) * 0.8; for (let x = -Z; x < Z; x += g) {
    const px = x + (r() - 0.5) * g * 0.95, pz = z + (r() - 0.5) * g * 0.95, a = r(); if (Math.abs(px - rx) < W || a > 0.9 * pfWood(px, pz) || pfAir(px, pz)) continue;
    if (big) { let d = 1e12; for (const p of P) d = Math.min(d, (px - p.x) ** 2 + (pz - p.z) ** 2); if (r() > 1 - 0.68 * smooth(800, 1900, Math.sqrt(d))) continue; }   // thicker where the fighting is
    const h = heightAt(px, pz); if (h > (big ? 330 : 260) || normalAt(px, pz, _v1).y < 0.78 || waterAt(px, pz) > h - 0.5 || Math.abs(px - roadX(pz)) < 12 || P.some(p => (px - p.x) ** 2 + (pz - p.z) ** 2 < (p.r + 14) ** 2)) continue;
    (pfRaw(px, pz) > 0.5 ? C : B).push([px, pz, 1]);
  } }
  return [C, B];
}
function pfTrees(def) {   // the valley: no broad tree is left inside a patch, pines stand there instead
  const g = PF.gap, r = natR(53), L = [];
  const Z = def.big ? WORLD.play - 300 : 1700;
  for (let z = -Z; z < Z; z += g) { const X = riverX(z), W = MAP.width(z) * 0.8; for (let x = X - W; x < X + W; x += g) {
    const px = x + (r() - 0.5) * g * 0.85, pz = z + (r() - 0.5) * g * 0.85, a = r(), m = pfRaw(px, pz); if (m < 0.05 || a > m * clamp(0.8 + 0.7 * noise2(px * 0.035 + 9, pz * 0.035), 0.3, 0.97)) continue;
    if (pfAt(px, pz) > 0.05 && wfFree(px, pz)) L.push([px, pz]);
  } }
  return L;
}
const _pfPines = natPines; natPines = function (def, firs) {
  if (!wfHalf(MAP) || !pfArg) return _pfPines(def, firs);
  const [d, pops, fruit, oaks] = pfArg, L = pfTrees(def), [C, B] = pfFill(def), F = [], out = l => l.filter(t => wfAt(t[0], t[1]) < 0.5); pfArg = null;
  const pine = t => natFr(t[0] * 5.9 + t[1] * 3.7) < 0.62, broad = out(fruit).concat(B);
  for (const t of C) (pine(t) ? L : F).push(t); for (const t of firs) if (!pfAir(t[0], t[1])) (pfRaw(t[0], t[1]) > 0.5 ? pine(t) ? L : F : heightAt(t[0], t[1]) < 330 ? broad : F).push(t);
  for (const l of [L, F, B]) for (const t of l) if (t.length === 3 || l === L) vegAdd(t[0], t[1], 1.1, 0.35);
  PF.cnt = { pine: L.length, fir: F.length, broad: broad.length + oaks.length + pops.length };
  _wfTrees(d, out(pops), broad, out(oaks)); if (F.length) _pfPines(def, F); if (L.length) wfPut(L);
};
const _wfTrees = natTrees;
natTrees = function (def, pops, fruit, oaks) {
  WF.map = null; WF.n = 0; const out = l => l.filter(t => wfAt(t[0], t[1]) < 0.3); if (wfHalf(MAP)) { pfArg = [def, pops, fruit, oaks]; return; } if ((MAP.base || MAP.id) !== 'valley') return _wfTrees(def, pops, fruit, oaks);
  _wfTrees(def, out(pops), out(fruit), out(oaks)); wfAt(WF.x, WF.z);
  const L = [], young = [], logs = [], r = natR(41), g = WF.gap;
  for (let x = WF.x - WF.rx * 1.25; x < WF.x + WF.rx * 1.25; x += g) for (let z = WF.z - WF.rz * 1.25; z < WF.z + WF.rz * 1.25; z += g) {
    const px = x + (r() - 0.5) * g * 0.75, pz = z + (r() - 0.5) * g * 0.75, a = r(), b = r(), m = wfAt(px, pz); if (m < 0.05 || a > m * clamp(0.75 + 0.7 * noise2(px * 0.035 + 9, pz * 0.035), 0.25, 0.95) || !wfFree(px, pz)) { if (m > 0.05 && m < 0.9 && a < 0.6 && b < 0.12 && wfFree(px, pz)) young.push([px, pz]); continue; }
    if (b < 0.012) logs.push([px, pz, a * 60]); else if (b < 0.03) young.push([px, pz]); else L.push([px, pz]);
  }
  WF.n = L.length; if (!L.length) return; L.forEach(t => vegAdd(t[0], t[1], 1.1, 0.35));
  wfPut(L);
  if (young.length) { young.forEach(t => vegAdd(t[0], t[1], 1, 0.7)); natPlant(natGeo('f', () => natFir(3)), young, 'needle', (t, d) => { const s = 0.16 + natFr(t[0] * 3.1) * 0.26; d.rotation.set(0, natFr(t[1] * 1.7) * 6.283, 0); d.scale.set(s, s, s); return 0; }, 'fir'); }
  if (logs.length) {
    const lg = natLimb(V3(-4.5, 0, 0), V3(4.5, 0, 0), 0.24, 0.12, 8), n = lg.attributes.position.count; lg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.42), 3)); const m = new THREE.InstancedMesh(lg, wfBark(), logs.length), d = new THREE.Object3D(); m.frustumCulled = false; m.receiveShadow = true;
    logs.forEach(([x, z, a], i) => { const c = Math.cos(a), s = Math.sin(a), h0 = heightAt(x - c * 4, z + s * 4), h1 = heightAt(x + c * 4, z - s * 4); d.rotation.set(0, a, Math.atan2(h1 - h0, 8), 'YXZ'); d.position.set(x, (h0 + h1) / 2 + 0.13, z); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); WORLD.group.add(m);
  }
};
// ---- the ground: green moss, and grass lower than outside ----
const _wfAttr = groundAttr;
groundAttr = function (x, z, h, def, sp, ti, k) {
  _wfAttr(x, z, h, def, sp, ti, k); const m = wfAt(x, z) * (1 - 0.7 * sp[k * 3 + 1]); if (m <= 0) return;
  if (PF.half) { const w = clamp(0.5 + 0.9 * noise2(x * 0.06, z * 0.06), 0, 1) * 0.6 + 0.2, j = k * 4; for (let i = 0; i < 3; i++) ti[j + i] = lerp(ti[j + i], lerp([0.36, 0.5, 0.2][i], [0.5, 0.52, 0.27][i], w), m * 0.75); return; }   // fallen needles, moss between
  const w = clamp(0.5 + 0.9 * noise2(x * 0.09, z * 0.09), 0, 1), j = k * 4; ti[j] = lerp(ti[j], lerp(0.33, 0.25, w), m); ti[j + 1] = lerp(ti[j + 1], lerp(0.52, 0.47, w), m); ti[j + 2] = lerp(ti[j + 2], lerp(0.17, 0.15, w), m);
};
const _wfCell = grCell;
grCell = function (L, ix, iz) {
  const c = _wfCell(L, ix, iz); if (!c) return c;
  if (c.wf === undefined) { c.wf = wfAt(c.x, c.z); if (c.wf > 0.2) { c.no = ghash(ix + 31, iz * 7) < 0.3 * c.wf; const k = 1 - 0.4 * c.wf; c.s *= k; c.w *= k; c.r *= 0.55; c.g *= 0.8; c.b *= 0.6; } } return c.no ? null : c;
};
// ---- what it hides and stops ----
const _wfLos = losClear;
losClear = function (a, b) {
  if (PF.half) {
    const dx = b.x - a.x, dz = b.z - a.z, dy = b.y - a.y, L = Math.hypot(dx, dy, dz);
    if (L > 40) { let s = 0; const st = 12; for (let t = st / 2; t < L; t += st) { const k = t / L, x = a.x + dx * k, z = a.z + dz * k, m = pfCell(x, z); if (m < 0.3) continue; const h = a.y + dy * k - heightAt(x, z); if (h < 23) s += st * m * PF.los * (h > 12.5 ? 2 : 1); if (s > 100) return false; } }
    return _wfLos(a, b);
  }
  // some hundred metres of trunks, or half as much of crowns, and nothing is seen
  if (WF.n) {
    const dx = b.x - a.x, dz = b.z - a.z, dy = b.y - a.y, L = Math.hypot(dx, dy, dz);
    if (L > 40 && Math.min(a.x, b.x) < WF.x + WF.rx * 1.25 && Math.max(a.x, b.x) > WF.x - WF.rx * 1.25 && Math.min(a.z, b.z) < WF.z + WF.rz * 1.25 && Math.max(a.z, b.z) > WF.z - WF.rz * 1.25) {
      let s = 0; const st = 9; for (let t = st / 2; t < L; t += st) { const k = t / L, x = a.x + dx * k, z = a.z + dz * k, m = wfAt(x, z); if (m < 0.3) continue; const h = a.y + dy * k - heightAt(x, z); if (h < 23) s += st * m * (h > 12.5 ? 2 : 1); if (s > 100) return false; }
    }
  }
  return _wfLos(a, b);
};
function woodRay(o, d, L) {   // the first trunk on the way of a bullet: the distance or -1
  let best = -1; const hx = d.x * d.x + d.z * d.z; if (hx < 1e-6) return -1;
  for (const q of woodNear(o.x + d.x * L / 2, o.z + d.z * L / 2, L / 2 + 0.5)) {
    const x = q.x - o.x, z = q.z - o.z, t = (x * d.x + z * d.z) / hx; if (t < 0.6 || t > L || best >= 0 && t > best) continue;
    const e = (x - d.x * t) ** 2 + (z - d.z * t) ** 2, R = q.S.r * q.s * 0.9; if (e > R * R) continue; const y = o.y + d.y * t; if (y > q.y - 1 && y < q.y + q.S.h0 * q.v) best = t;
  } return best;
}
// young trees and bushes do not stop anything; the AI's drivers keep out of the forest
const _wfHead = headingClear;
headingClear = function (u, a, L) {
  if (WF.n && wfAt(u.pos.x, u.pos.z) < 0.3) { const f = Math.min(L || 12, 18), x = u.pos.x - Math.sin(a) * f, z = u.pos.z - Math.cos(a) * f; if (wfAt(x, z) > 0.3) return false; } return _wfHead(u, a, L);
};
const _wfSea = drawMapWoods; drawMapWoods = function (x, P, s) {
  _wfSea(x, P, s); if (!WF.n) return; x.fillStyle = 'rgba(52,92,48,0.55)'; x.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832, k = 1 + 0.17 * noise2((WF.x + Math.cos(a) * WF.rx) * 0.014 + 5, (WF.z + Math.sin(a) * WF.rz) * 0.014); x.lineTo((WF.x + Math.cos(a) * WF.rx * k - P.x) * s, (WF.z + Math.sin(a) * WF.rz * k - P.z) * s); } x.fill();
};

'use strict';
// ======================= HEAVY TRANSPORT HELICOPTERS =======================
// The Mi-26 with its eight blades and the twin-rotor CH-47 Chinook. On the ground the ramp comes down: H winches the machine that
// stands behind it into the hold, H again rolls it out. In the air H is the hook, as on the Mi-8, but the big ones fly faster with it.
const CG = { list: [], T: 4.5, far: 13 };
// a body of rounded boxes: fn(t) gives half width, half height, height of the middle and how square it is (1 an ellipse, 0.5 nearly a box)
const cgPow = (c, e) => Math.sign(c) * Math.abs(c) ** e;
function cgLoft(z0, L, fn, open, rad = 40, segs = 44) {
  const g = new THREE.CylinderGeometry(1, 1, L, rad, segs, open); g.rotateX(Math.PI / 2); g.translate(0, 0, z0 + L / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), [w, h, y, e = 1] = fn(clamp((z - z0) / L, 0, 1)), x = p.getX(i), v = p.getY(i), r = Math.hypot(x, v); if (r < 0.01) p.setXYZ(i, 0, y, z); else p.setXYZ(i, cgPow(x / r, e) * w, cgPow(v / r, e) * h + y, z); }
  g.computeVertexNormals(); return g;
}
// a piece of its skin, `off` above it; the angle is counted from the belly (right side: half pi, top: pi)
function cgPatch(fn, z0, L, za, zb, a0, a1, off = 0.015, nz = 8, na = 8) {
  if (a1 < a0) [a0, a1] = [a1, a0]; const P = [], U = [], I = [];
  for (let i = 0; i <= nz; i++) for (let j = 0; j <= na; j++) { const z = lerp(za, zb, i / nz), a = lerp(a0, a1, j / na), [w, h, y, e = 1] = fn(clamp((z - z0) / L, 0, 1)); P.push(cgPow(Math.sin(a), e) * (w + off), y - cgPow(Math.cos(a), e) * (h + off), z); U.push(j / na, i / nz); }
  for (let i = 0; i < nz; i++) for (let j = 0; j < na; j++) { const q = i * (na + 1) + j, k = q + na + 1; I.push(q, q + 1, k, q + 1, k + 1, k); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const CGM = { wall: smat(0x6f7766, 0.8), floor: smat(0x3c3e38, 0.75), belly: smat(0x8b9ea2, 0.8), two: {} };
CGM.wall.side = CGM.floor.side = THREE.DoubleSide;
const cgTwo = m => CGM.two[m.uuid] || (CGM.two[m.uuid] = Object.assign(m.clone(), { side: THREE.DoubleSide, onBeforeCompile: m.onBeforeCompile, customProgramCacheKey: m.customProgramCacheKey }));
// the hold: floor, walls and roof seen from inside, frames, lamps, folded seats, and the wall round its open end
function cgHold(b, H, fn, skin) {
  const { z, z0, w, y, h } = H, L = z - z0, m = (z + z0) / 2; part(b, BOX(w * 2, 0.04, L), CGM.floor, 0, y - 0.02, m); part(b, BOX(w * 2, 0.04, L), CGM.wall, 0, y + h + 0.02, m); part(b, BOX(w * 2, h, 0.04), CGM.wall, 0, y + h / 2, z0);
  for (const s of [-1, 1]) {
    part(b, BOX(0.04, h, L), CGM.wall, s * (w + 0.02), y + h / 2, m); for (let q = z0 + 0.6; q < z - 0.2; q += 1.1) part(b, BOX(0.05, h, 0.07), M.steel, s * (w - 0.01), y + h / 2, q);
    part(b, BOX(0.06, 0.5, L - 1.4), M.tarp, s * (w - 0.05), y + 0.75, m - 0.3); for (const x of [0.34, 0.72]) part(b, BOX(0.05, 0.012, L), M.steel, s * w * x, y + 0.008, m);
  }
  for (let q = z0 + 1.5; q < z; q += 2.6) part(b, BOX(0.3, 0.04, 0.16), M.light, 0, y + h - 0.03, q);
  const [W, HH, Y, e = 1] = fn(1), P = [], I = [], n = 72, my = y + h / 2; for (let i = 0; i <= n; i++) {   // from the skin in to the edge of the opening
    const a = i / n * 6.2832, ox = cgPow(Math.cos(a), e) * W, oy = cgPow(Math.sin(a), e) * HH + Y, dx = ox, dy = oy - my, k = Math.min(0.99, Math.min(w / Math.max(1e-6, Math.abs(dx)), h / 2 / Math.max(1e-6, Math.abs(dy)))); P.push(ox, oy, z, dx * k, my + dy * k, z); if (i < n) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); part(b, g, cgTwo(skin));
}
function cgRamp(root, H, len, up, skin) {   // hinged at the end of the floor
  const r = grp(root, 0, H.y, H.z), g = grp(r); part(g, BOX(H.w * 1.9, 0.09, len), skin, 0, -0.05, len / 2); part(g, BOX(H.w * 1.8, 0.02, len - 0.1), CGM.floor, 0, 0.005, len / 2); for (let i = 1; i < len * 3; i++) part(g, BOX(H.w * 1.7, 0.02, 0.04), M.steel, 0, 0.022, i / 3); bake(g);
  return { g: r, up: -up, down: Math.asin(Math.min(0.9, (H.y - 0.02) / len)) + 0.09 };
}
const CG_GEAR = (b, x, z, r, y, X, strut) => { wheels(b, [[x - 0.2, r, z], [x + 0.2, r, z]], r, 0.26, M.rubber, M.steel); tubeX(b, 0.06, 0.6, M.steel, x, r, z, 8); barTo(b, [x, r, z], [X, y, z], strut, M.steel); };

const HOLD26 = { z: 5.5, z0: -8.3, w: 1.55, y: 1.2, h: 2.9, foot: 3.6 };
function buildMi26() {
  const root = new THREE.Group(), b = grp(root), G = M.green, z0 = -13, L = 18.5, S = M.steel, K = M.black;
  const fn = t => { const q = Math.min(1, t / 0.2), k = Math.sqrt(1 - (1 - q) ** 2); return [0.05 + 1.85 * k, 0.05 + 1.9 * k, lerp(2.15, 2.88, k), lerp(1, 0.5, q)]; };
  b.add(new THREE.Mesh(cgLoft(z0, L, fn, true), G)); part(b, cgPatch(fn, z0, L, -12.2, 5.45, -0.95, 0.95, 0.012, 30, 10), CGM.belly);
  // the tail end between hold and boom: the top is fixed, the lower halves are doors
  const f2 = t => [lerp(1.9, 0.62, t), lerp(1.95, 0.62, t), lerp(2.88, 4.35, t), lerp(0.5, 1, t)]; part(b, cgPatch(f2, 5.5, 4.8, 5.5, 10.3, 2.05, 6.2832 - 2.05, 0, 14, 16), cgTwo(G));
  b.add(new THREE.Mesh(cgLoft(3.5, 16.3, t => [lerp(1.05, 0.4, t), lerp(1.0, 0.48, t), lerp(4.2, 4.95, t)], false, 24, 20), G));
  part(b, finGeo([[0, 0], [3.5, 2.0], [3.75, 3.2], [0, 2.7]], 0.26), G, 0, 4.7, 17.4); for (const s of [-1, 1]) part(b, wingGeo([[0, 0], [s * 2.9, 0.5], [s * 2.9, 1.35], [0, 1.5]], 0.12), G, 0, 5.9, 18.2);
  // engines, their mushroom dust separators, exhausts, the gearbox fairing
  b.add(new THREE.Mesh(cgLoft(-7.0, 13, t => { const k = Math.sqrt(Math.min(1, t * 6)) * (t > 0.7 ? lerp(1, 0.35, (t - 0.7) / 0.3) : 1); return [0.25 + 1.15 * k, 0.15 + 0.85 * k, 4.95, 0.8]; }, false, 28, 28), G));
  for (const s of [-1, 1]) {
    const g = new THREE.SphereGeometry(0.62, 20, 14); g.scale(1, 1, 0.85); part(b, g, M.greenD, s * 0.72, 5.25, -7.5); tubeZ(b, 0.42, 1.2, K, s * 0.72, 5.25, -6.8, 20); part(b, new THREE.TorusGeometry(0.6, 0.035, 8, 26), S, s * 0.72, 5.25, -7.35);
    const e = tubeX(b, 0.36, 0.7, K, s * 1.5, 5.15, -3.2, 18); e.rotation.y = s * -0.45; part(b, new THREE.TorusGeometry(0.36, 0.03, 6, 20), S, s * 1.82, 5.15, -3.05, 0, s * (Math.PI / 2 - 0.45), 0);
    for (let i = 0; i < 4; i++) part(b, BOX(0.03, 0.42, 0.9), M.greenD, s * 1.41, 5.05, -1.8 + i * 1.15);
    // the glass: a big front pane, side panes, a lower one at the feet; round windows of the hold; the door of the crew
    part(b, cgPatch(fn, z0, L, -12.55, -11.75, s * 1.95, s * 3.08), M.glass); part(b, cgPatch(fn, z0, L, -12.5, -11.45, s * 1.45, s * 1.88), M.glass); part(b, cgPatch(fn, z0, L, -11.35, -10.45, s * 1.5, s * 1.95), M.glass); part(b, cgPatch(fn, z0, L, -12.65, -12.1, s * 0.7, s * 1.3), M.glass);
    for (let i = 0; i < 7; i++) { part(b, CYL(0.21, 0.21, 0.05, 18), M.glass, s * 1.9, 3.25, -8.6 + i * 1.75, 0, 0, Math.PI / 2); part(b, new THREE.TorusGeometry(0.22, 0.022, 6, 20), M.greenD, s * 1.92, 3.25, -8.6 + i * 1.75, 0, Math.PI / 2, 0); }
    part(b, cgPatch(fn, z0, L, -9.9, -9.0, s * 0.95, s * 2.0, 0.02), M.greenD); part(b, BOX(0.03, 1.25, 1.25), M.star, s * 1.905, 2.7, 2.6); part(b, BOX(0.03, 0.8, 0.8), M.star, s * 0.62, 4.75, 14.6);
    CG_GEAR(b, s * 3.05, 1.9, 0.56, 2.0, s * 1.75, 0.16); barTo(b, [s * 3.05, 0.6, 1.9], [s * 1.7, 1.25, 0.5], 0.11, S); barTo(b, [s * 3.05, 0.6, 1.9], [s * 1.7, 1.25, 3.2], 0.11, S); part(b, cgPatch(fn, z0, L, 0.3, 3.4, s * 0.85, s * 1.35, 0.1, 6, 5), G);
    barTo(b, [s * 0.3, 4.1, -12.35], [s * 0.6, 4.55, -11.5], 0.03, K); part(b, new THREE.SphereGeometry(0.09, 10, 8), s < 0 ? DET.red : DET.grn, s * 1.95, 2.0, -6);
  }
  CG_GEAR(b, 0, -8.9, 0.45, 1.3, 0, 0.18); { const g = new THREE.SphereGeometry(0.62, 18, 12); g.scale(1, 0.6, 1.1); part(b, g, K, 0, 1.55, -11.9); } tubeZ(b, 0.025, 1.5, S, -0.5, 2.3, -13.3, 6);
  part(b, CYL(0.45, 0.75, 1.2, 20), M.greenD, 0, 6.15, -1.0); cgHold(b, HOLD26, fn, G); bake(b);
  const rot = grp(root, 0, 7.05, -1.0), main = rotorBlades(rot, 8, 16, 0.8), tail = grp(root, 0.5, 8.1, 20.0), tb = grp(tail);
  for (let i = 0; i < 5; i++) { const q = part(tb, BOX(0.07, 3.8, 0.4), K); q.geometry.translate(0, 1.9, 0); q.rotation.x = i * Math.PI * 0.4; } tubeX(tb, 0.28, 0.5, S, 0, 0, 0, 14); bake(tb);
  const doors = [-1, 1].map(s => { const d = grp(root, s * 1.85, 0, 5.5), g = grp(d, -s * 1.85, 0, -5.5); part(g, cgPatch(f2, 5.5, 4.8, 5.52, 10.3, s * 0.02, s * 2.05, 0, 14, 12), cgTwo(G)); return { g: d, open: s * 1.3 }; });
  return { root, rotor: main.r, disc: main.disc, tail: tb, ramp: cgRamp(root, HOLD26, 3.4, 1.25, M.greenD), doors, rings: [[-1.0, 16]], half: V3(1.95, 2.3, 12), cy: 2.9, eye: V3(0, 3.35, -11.9) };
}

const HOLD47 = { z: 7.0, z0: -3.4, w: 1.15, y: 0.82, h: 2.05, foot: 2.8 };
function buildCH47() {
  const root = new THREE.Group(), b = grp(root), G = M.wolive, z0 = -8.2, L = 15.2, S = M.steel, K = M.black;
  const fn = t => { const q = Math.min(1, t / 0.24), k = Math.sqrt(1 - (1 - q) ** 2); return [0.05 + 1.27 * k, 0.05 + 1.27 * k, lerp(1.35, 1.88, k), lerp(0.95, 0.5, q)]; };
  b.add(new THREE.Mesh(cgLoft(z0, L, fn, true), G));
  // the two pylons with the gearboxes and the shaft tunnel that ties them together
  b.add(new THREE.Mesh(cgLoft(-7.3, 5.6, t => { const k = Math.sin(Math.min(1, t * 1.25 + 0.08) * Math.PI * 0.5) * (t > 0.6 ? lerp(1, 0.25, (t - 0.6) / 0.4) : 1); return [0.35 + 0.5 * k, 0.15 + 1.0 * k, 2.95, 0.75]; }, false, 28, 24), G));
  b.add(new THREE.Mesh(cgLoft(-3, 7, () => [0.34, 0.26, 3.15, 0.7], false, 16, 4), G));
  { const n = 9, sec = i => { const t = i / n, y = lerp(2.9, 5.65, t); return [y, lerp(2.4, 4.7, t ** 0.8), lerp(8.3, 7.75, t), lerp(0.95, 0.5, t)]; }, P = [], I = [], k = 24;
    for (let i = 0; i <= n; i++) { const [y, a, c, w] = sec(i); for (let j = 0; j <= k; j++) { const q = j / k * 6.2832; P.push(cgPow(Math.sin(q), 0.8) * w, y, (a + c) / 2 - Math.cos(q) * (c - a) / 2); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const q = i * (k + 1) + j, e = q + k + 1; I.push(q, q + 1, e, q + 1, e + 1, e); } const o = P.length / 3; P.push(0, 5.7, 6.2); for (let j = 0; j < k; j++) I.push(n * (k + 1) + j, n * (k + 1) + j + 1, o);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); part(b, g, cgTwo(G)); }
  for (const s of [-1, 1]) {
    const e = grp(b, s * 1.28, 3.75, 0); tubeZ(e, 0.44, 2.3, G, 0, 0, 5.9, 22, 0.38); tubeZ(e, 0.4, 0.35, S, 0, 0, 7.2, 20); tubeZ(e, 0.33, 0.36, K, 0, 0, 7.22, 20); const sc = new THREE.SphereGeometry(0.47, 18, 12); sc.scale(1, 1, 0.9); part(e, sc, K, 0, 0, 4.65); part(e, new THREE.TorusGeometry(0.45, 0.03, 6, 24), S, 0, 0, 4.78); part(b, BOX(0.5, 0.2, 1.3), G, s * 0.85, 3.7, 5.9);
    b.add(new THREE.Mesh(cgLoft(-3.8, 8.4, t => { const k = Math.min(1, Math.sin(t * Math.PI) * 4) ** 0.5; return [0.05 + 0.5 * k, 0.05 + 0.5 * k, 1.12, 0.65]; }, false, 20, 24).translate(s * 1.38, 0, 0), G));   // the tanks along the sides
    part(b, cgPatch(fn, z0, L, -7.75, -6.75, s * 1.95, s * 3.06), M.glass); part(b, cgPatch(fn, z0, L, -7.65, -6.5, s * 1.4, s * 1.86), M.glass); part(b, cgPatch(fn, z0, L, -6.4, -5.5, s * 1.4, s * 1.95), M.glass); part(b, cgPatch(fn, z0, L, -7.95, -7.3, s * 0.55, s * 1.2), M.glass);
    for (let i = 0; i < 5; i++) { part(b, CYL(0.2, 0.2, 0.05, 18), M.glass, s * 1.31, 2.3, -3.3 + i * 1.75, 0, 0, Math.PI / 2); part(b, new THREE.TorusGeometry(0.21, 0.02, 6, 20), K, s * 1.33, 2.3, -3.3 + i * 1.75, 0, Math.PI / 2, 0); }
    part(b, new THREE.PlaneGeometry(0.75, 0.75), m35Star(), s * 1.345, 2.35, 5.0, 0, s * Math.PI / 2, 0); if (s > 0) { part(b, BOX(0.03, 1.6, 0.95), K, 1.31, 1.75, -4.7); part(b, BOX(0.035, 1.52, 0.87), G, 1.315, 1.75, -4.7); }
    CG_GEAR(b, s * 1.62, -3.2, 0.33, 0.9, s * 1.4, 0.12); CG_GEAR(b, s * 1.7, 4.6, 0.33, 0.95, s * 1.4, 0.12); part(b, new THREE.SphereGeometry(0.07, 10, 8), s < 0 ? DET.red : DET.grn, s * 1.9, 1.3, -2.5);
    barTo(b, [s * 0.25, 2.75, -7.75], [s * 0.5, 3.05, -6.95], 0.025, K);
  }
  part(b, CYL(0.32, 0.45, 0.5, 18), M.black, 0, 4.1, -5.2); part(b, CYL(0.3, 0.42, 0.45, 18), M.black, 0, 5.8, 6.2); tubeZ(b, 0.02, 1.2, S, 0.35, 1.6, -8.5, 6);
  cgHold(b, HOLD47, fn, G); bake(b);
  const main = rotorBlades(grp(root, 0, 4.42, -5.2), 3, 9.1, 0.72), back = rotorBlades(grp(root, 0, 6.08, 6.2), 3, 9.1, 0.72); back.r.rotation.y = 0.5;
  back.disc.material = main.disc.material; root.attach ? root.updateMatrixWorld(true) : 0; main.disc.attach(back.disc);   // both blurs live and die together
  return { root, rotor: main.r, rotor2: back.r, disc: main.disc, tail: null, ramp: cgRamp(root, HOLD47, 2.5, 1.42, G), doors: [], rings: [[-5.2, 9.1], [6.2, 9.1]], half: V3(1.7, 1.7, 8), cy: 1.9, eye: V3(0, 2.35, -7.1) };
}

VSPEC.mi26 = { cls: 'heli', arm: 0, hp: 900, build: buildMi26, maxV: 62, seats: 40, hold: HOLD26, lift: 1.6, iner: 0.6, camD: 36, snd: 0.72 };
VSPEC.ch47 = { cls: 'heli', arm: 0, hp: 680, build: buildCH47, maxV: 62, seats: 33, hold: HOLD47, lift: 1.35, iner: 0.7, camD: 27, snd: 0.86 };
D2_NUM.mi26 = ['hull', 2.0, -4.2, 0.62, 2, D2_R]; D2_NUM.ch47 = ['hull', 2.75, 1.6, 0.26, 4, D2_K];
for (const t of ['mi26', 'ch47']) { const f = VSPEC[t].build; VSPEC[t].build = () => { const m = f(); try { return detApply(t, m); } catch (e) { console.error('detail ' + t, e); return m; } }; }
VEH_CHOICE.sov.splice(VEH_CHOICE.sov.indexOf('mi8') + 1, 0, 'mi26'); VEH_CHOICE.muj.splice(VEH_CHOICE.muj.indexOf('uh1') + 1, 0, 'ch47');
ARMS.mi26 = [BA_('Десант 40 чел.', 'Десант 40 ос.', '40 soldiers', { id: 'desant' }), BA_('Пустой: под технику и груз', 'Порожній: під техніку й вантаж', 'Empty: for vehicles and cargo', { id: 'cargo', empty: 1 })];
ARMS.ch47 = [BA_('Десант 33 чел.', 'Десант 33 ос.', '33 soldiers', { id: 'desant' }), BA_('Пустой: под технику и груз', 'Порожній: під техніку й вантаж', 'Empty: for vehicles and cargo', { id: 'cargo', empty: 1 })];
CABIN_DIM.mi26 = [3.2, 2.9, 11, 0.5]; CABIN_DIM.ch47 = [2.3, 2.0, 9, 0.5];
COCKPITS.mi26 = () => buildCrewCockpit({ heli: true, w: 2.9, panes: 3, posts: [-0.2, 0.55, 1.2], frame: 0x5f6a4e, wall: 0x7c8a80, back: 1.2 });
COCKPITS.ch47 = () => buildCrewCockpit({ heli: true, west: true, w: 2.3, panes: 2, posts: [0.2], frame: 0x4f5a44, wall: 0x5f6650, back: 1.1 });
CK_CREW.mi26 = { name: 'Ми-26', xc: 0.9 }; CK_CREW.ch47 = { west: true, name: 'CH-47 CHINOOK', xc: 0.6 };
for (const t of ['mi26', 'ch47']) { ckCrewPlate(t); cwWrap(t); }
Object.assign(NUKE_STR.ru, { veh_mi26: 'Ми-26', veh_ch47: 'CH-47 «Чинук»', cCargo: 'Мышь — курс · W/S/A/D · Пробел/Ctrl высота · H погрузка в отсек, в воздухе трос · O позвать бойцов · X десант · F ловушки' }); Object.assign(NUKE_STR.uk, { veh_mi26: 'Мі-26', veh_ch47: 'CH-47 «Чинук»', cCargo: 'Миша — курс · W/S/A/D · Пробіл/Ctrl висота · H завантаження у відсік, у повітрі трос · O покликати бійців · X десант · F пастки' }); Object.assign(NUKE_STR.en, { veh_mi26: 'Mi-26', veh_ch47: 'CH-47 Chinook', cCargo: 'Mouse — heading · W/S/A/D · Space/Ctrl altitude · H load the hold, in the air the sling · O call soldiers · X troops · F flares' });
const _cgSound = engineSound; engineSound = function (u, r) { return _cgSound(u, u.S && u.S.snd ? r * u.S.snd : r); };

// ---- the hold ----
const cgIn = u => CG.list.filter(S => S.u === u), _cgV = V3(), cgLen = v => v.m.half.z * 2 + 0.35;
const cgLow = u => u.pos.y - heightAt(u.pos.x, u.pos.z) < 1.2 && Math.abs(u.speed) < 1.5;
function cgTop(v) {   // height of the body itself: a whip antenna bends, so it does not count
  if (v.cgH != null) return v.cgH; v.root.updateMatrixWorld(true); const inv = v.root.matrixWorld.clone().invert(), q = V3(), top = new Map();
  v.root.traverseVisible(o => { if (!o.isMesh || !o.geometry.attributes.position) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); const k = Math.round(q.x / 0.3) * 1000 + Math.round(q.z / 0.3); if (!(top.get(k) >= q.y)) top.set(k, q.y); } });
  const L = [...top.values()].sort((x, y) => y - x); return v.cgH = L.length ? L[Math.min(L.length - 1, 9)] : 2;
}
const cgFit = (u, v) => { const H = u.S.hold; return v.cls !== 'tank' && v.m.half.x <= H.w + 0.02 && (v.cls === 'static' || cgTop(v) <= H.h + 0.45) && cgLen(v) <= H.z - H.z0; };
const cgRoom = u => u.S.hold.z - u.S.hold.z0 - cgIn(u).reduce((n, S) => n + cgLen(S.v), 0);
function cgBehind(u) {   // the machine that stands nearest to the foot of the ramp
  const H = u.S.hold, d0 = H.z + H.foot + 2, x = u.pos.x + Math.sin(u.yaw) * d0, z = u.pos.z + Math.cos(u.yaw) * d0; let best = null, bd = 1e3;
  for (const v of UNITS) {
    if (v.kind !== 'veh' || v === u || !v.alive || isAir(v) || v.type === 'depot' || v.player || v.remote || v.mirror || v.hung || v.side === 'none' || v.crew && v.side !== PL.side || SUP.slings.some(S => S.v === v)) continue;
    let d = Math.hypot(v.pos.x - x, v.pos.z - z); if (d > CG.far) continue; if (!cgFit(u, v)) d += 100; if (d < bd) { bd = d; best = v; }   // one that fits goes first
  } return best;
}
function cgKey(u) {   // H on the ground; false: the hook takes the key
  if (!cgLow(u) || u.sling) return false; const L = cgIn(u); if (L.some(S => S.dir)) return true; const v = cgBehind(u);
  if (v && cgFit(u, v) && cgRoom(u) >= cgLen(v)) {
    if (Math.abs(v.speed) > 1) { v.holdT = (GAME.t || 0) + 25; HUD.msg(Lx({ ru: 'Экипаж останавливается, жми H ещё раз', uk: 'Екіпаж зупиняється, тисни H ще раз', en: 'The crew is stopping, press H again' })); return true; }
    cgLoad(u, v); return true;
  }
  if (L.length) { cgOut(u); return true; }
  if (v) { HUD.msg(tr('veh_' + v.type) + Lx(cgFit(u, v) ? { ru: ': в отсеке нет места', uk: ': у відсіку немає місця', en: ': no room left in the hold' } : { ru: ': не влезет внутрь, цепляй на трос с воздуха (H)', uk: ': не влізе всередину, чіпляй на трос із повітря (H)', en: ': too big for the hold, hook it from the air (H)' })); return true; }
  HUD.msg(Lx({ ru: 'Поставь технику за трапом и жми H. С воздуха H цепляет на трос', uk: 'Постав техніку за трапом і тисни H. З повітря H чіпляє на трос', en: 'Put a vehicle behind the ramp and press H. In the air H is the hook' })); return true;
}
function cgLoad(u, v) {
  for (const t of TOW.slice()) if (t.v === v || t.g === v) unhitch(t); const i = SUP.list.findIndex(R => R.u === v); if (i >= 0) SUP.list.splice(i, 1);
  const H = u.S.hold, used = cgIn(u).reduce((n, S) => n + cgLen(S.v), 0), S = { u, v, z: H.z0 + used + cgLen(v) / 2, k: 0, dir: 1, crew: i >= 0 ? false : v.crew, go: v.ai && v.ai.go, p: v.pos.clone(), yaw: v.yaw };
  v.evac = false; v.crew = false; v.hung = true; v.speed = 0; if (v.ai) { v.ai.go = false; v.ai.target = null; } CG.list.push(S); cgMeme(v); SND.clank(v.pos); HUD.msg(Lx({ ru: 'Лебёдка тянет внутрь: ', uk: 'Лебідка тягне всередину: ', en: 'Winching it in: ' }) + tr('veh_' + v.type));
}
function cgOut(u) {
  const L = cgIn(u), S = L[L.length - 1], H = u.S.hold, d = H.z + H.foot + S.v.m.half.z + 1.5; S.dir = -1; S.yaw = u.yaw; S.p.set(u.pos.x + Math.sin(u.yaw) * d, 0, u.pos.z + Math.cos(u.yaw) * d); S.p.y = heightAt(S.p.x, S.p.z); SND.clank(S.v.pos); HUD.msg(Lx({ ru: 'Выгружаем: ', uk: 'Вивантажуємо: ', en: 'Rolling it out: ' }) + tr('veh_' + S.v.type));
}
function cgFree(S, at) {
  const v = S.v; CG.list = CG.list.filter(q => q !== S); v.hung = false; if (!v.alive || !UNITS.includes(v)) return; if (at) v.pos.set(at.x, heightAt(at.x, at.z), at.z); else v.pos.y = heightAt(v.pos.x, v.pos.z);
  v.pitch = v.roll = 0; v.speed = 0; if (!v.player) { v.crew = !!S.crew; if (v.ai) v.ai.go = S.go; } placeVeh(v, 0);
}
function cgStep(S, dt) {
  const { u, v } = S, H = u.S.hold; if (!v.alive || !UNITS.includes(v)) return cgFree(S);
  if (!UNITS.includes(u) || !u.alive && !u.falling) { cgFree(S); damage(v, 1e5, 'blast', null, 'body'); return; }   // it goes down with the helicopter
  if (v.player) { const d = H.z + H.foot + v.m.half.z + 1.5; return cgFree(S, V3(u.pos.x + Math.sin(u.yaw) * d, 0, u.pos.z + Math.cos(u.yaw) * d)); }   // you took the wheel: out it goes
  if (S.dir) {
    if (!cgLow(u)) { S.k = S.dir > 0 && S.k < 0.45 ? -1 : 1; if (S.k < 0) return cgFree(S); S.dir = 0; } else { S.k = clamp(S.k + S.dir * dt / CG.T, 0, 1); if (S.dir > 0 && S.k >= 1) { S.dir = 0; SND.clank(v.pos); HUD.msg(tr('veh_' + v.type) + Lx({ ru: ': закреплено. H на земле — выгрузить', uk: ': закріплено. H на землі — вивантажити', en: ': lashed down. H on the ground to unload' })); } else if (S.dir < 0 && S.k <= 0) { HUD.msg(Lx({ ru: 'Выгружено: ', uk: 'Вивантажено: ', en: 'Unloaded: ' }) + tr('veh_' + v.type)); return cgFree(S, S.p); } }
  }
  u.root.position.copy(u.pos); u.root.rotation.set(u.pitch, u.yaw, u.roll, 'YXZ'); u.root.updateMatrixWorld(true); const P = (z, y) => u.root.localToWorld(V3(0, y, z)), foot = P(H.z + H.foot, 0); foot.y = heightAt(foot.x, foot.z);
  const k = S.k, sill = P(H.z, H.y), slot = P(S.z, H.y), t = v.root, a = k < 0.4 ? k / 0.4 : k < 0.65 ? (k - 0.4) / 0.25 : (k - 0.65) / 0.35, e = a * a * (3 - 2 * a);
  if (k < 0.4) v.pos.lerpVectors(S.p, foot, e); else if (k < 0.65) v.pos.lerpVectors(foot, sill, a); else v.pos.lerpVectors(sill, slot, a);
  v.yaw = angLerp(S.yaw, u.yaw, Math.min(1, k / 0.38)); v.pitch = k < 0.4 ? 0 : k < 0.65 ? -0.2 * Math.sin(a * Math.PI) : u.pitch; v.roll = k < 0.65 ? 0 : u.roll; v.vel.copy(u.vel); v.speed = 0; t.position.copy(v.pos); t.rotation.set(v.pitch, v.yaw, v.roll, 'YXZ');
}
const _cgUnits = updateUnits; updateUnits = function (dt) { _cgUnits(dt); cgTick(dt); };
function cgTick(dt) {
  for (const S of CG.list.slice()) cgStep(S, dt);
  for (const u of UNITS) {
    if (!u.S || !u.S.hold || !u.m.ramp || !u.alive) continue; const on = trLow(u) && Math.abs(u.speed) < 4 || cgIn(u).some(S => S.dir), q = u.rampK ?? (on ? 1 : 0), k = u.rampK = clamp(q + (on ? 1 : -1) * dt / 2.2, 0, 1); if (u.rampS === k) continue; u.rampS = k;
    const d = Math.min(1, k * 1.7), r = clamp((k - 0.35) / 0.65, 0, 1), R = u.m.ramp, e = x => x * x * (3 - 2 * x), D = u.m.doors.length; R.g.rotation.x = lerp(R.up, R.down, e(D ? r : k)); for (const o of u.m.doors) o.g.rotation.y = o.open * e(d);
  }
}
const _cgWorld = clearWorld; clearWorld = function () { CG.list = []; _cgWorld(); };
// how far a man is from the hull itself: these are too long to be measured from the middle
const cgGap = (u, p) => { const dx = p.x - u.pos.x, dz = p.z - u.pos.z, c = Math.cos(u.yaw), s = Math.sin(u.yaw); return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - u.m.half.x), Math.max(0, Math.abs(dx * s + dz * c) - u.m.half.z)); };
// a rare joke of the crew: one boarding in ten, and one load in ten. It is spoken (voice3.js); the words are only shown when there is no sound
const MEME = { p: 0.1, man: { ru: 'Опа, а это шо за пассажир приехал сюда к нам?', uk: 'Опа, а це шо за пасажир приїхав сюди до нас?', en: 'Whoa, and who is this passenger who came to see us?' } };
function cgMeme(v, k = Math.random()) {
  if (k >= MEME.p) return false; if (voMeme()) return true; const n = v && tr('veh_' + v.type);
  RADIO.shout(Lx(v ? { ru: `Опа, а это шо за пассажир приехал сюда к нам? ${n}!`, uk: `Опа, а це шо за пасажир приїхав сюди до нас? ${n}!`, en: `Whoa, and who is this passenger who came to see us? ${n}!` } : MEME.man)); return true;
}
const _cgRide = startRide; startRide = function (v) { const own = PL.veh === v; _cgRide(v); if (v.cls === 'heli' && !own) cgMeme(null); };

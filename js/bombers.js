'use strict';
// ======================= SWING-WING STRATEGIC BOMBERS =======================
// The Soviet Tu-160 and the B-1B for the other side. Both carry everything inside: the doors of the bays open before
// a drop and close by themselves after it. The wings follow the Mach number (Y: by hand), four afterburners on Shift.
VSPEC.tu160 = { cls: 'plane', arm: 1, hp: 2000, build: buildTu160, bombs: 24, mach: 1, vmax: 611, maxV: 330, ptr: 0.42, high: true };
VSPEC.b1b = { cls: 'plane', arm: 1, hp: 1900, build: buildB1B, bombs: 84, mach: 1, vmax: 371, maxV: 290, ptr: 0.5, high: true };
VEH_CHOICE.sov.splice(VEH_CHOICE.sov.indexOf('tu22') + 1, 0, 'tu160');
VEH_CHOICE.muj.splice(VEH_CHOICE.muj.indexOf('b52') + 1, 0, 'b1b');
COCKPITS.tu160 = () => buildJetCockpit(false); COCKPITS.b1b = () => buildJetCockpit(true);
const BA_ = (ru, uk, en, o) => Object.assign({ name: { ru, uk, en } }, o);
ARMS.tu160 = [
  BA_('Крылатые ракеты Х-55 ×12 (G — пуск по прицелу)', 'Крилаті ракети Х-55 ×12 (G — пуск за прицілом)', 'Kh-55 cruise missiles ×12 (G — launch at the crosshair)', { id: 'cm', c: 12 }),
  BA_('ФАБ-500 ×24 — ковёр', 'ФАБ-500 ×24 — килим', 'FAB-500 ×24 — carpet', { id: 'fab500', b: 24, bk: 'fab500' }),
  BA_('ФАБ-1500 ×12 — разносит всё', 'ФАБ-1500 ×12 — рознесе все', 'FAB-1500 ×12 — levels everything', { id: 'fab1500', b: 12, bk: 'fab1500' }),
  BA_('ФАБ-9000 ×2 — самые большие бомбы', 'ФАБ-9000 ×2 — найбільші бомби', 'FAB-9000 ×2 — the biggest bombs', { id: 'fab9000', b: 2, bk: 'fab9000' }),
  BA_('Кассетные РБК-500 ×24', 'Касетні РБК-500 ×24', 'RBK-500 cluster bombs ×24', { id: 'rbk', b: 24, bk: 'rbk' }),
  BA_('КАБ-1500 ×8 — точно в цель', 'КАБ-1500 ×8 — точно в ціль', 'KAB-1500 ×8 — right on target', { id: 'kab1500', b: 8, bk: 'kab1500' }),
  BA_('Х-55 ×6 и ФАБ-500 ×12', 'Х-55 ×6 і ФАБ-500 ×12', 'Kh-55 ×6 and FAB-500 ×12', { id: 'mix', c: 6, b: 12, bk: 'fab500' }),
];
ARMS.b1b = [
  BA_('Mk-82 ×84 — огромный ковёр', 'Mk-82 ×84 — величезний килим', 'Mk-82 ×84 — a huge carpet', { id: 'mk82', b: 84 }),
  BA_('Mk-84 ×24', 'Mk-84 ×24', 'Mk-84 ×24', { id: 'mk84', b: 24, bk: 'fab1500' }),
  BA_('Кассетные CBU ×30', 'Касетні CBU ×30', 'CBU cluster bombs ×30', { id: 'cbu', b: 30, bk: 'rbk' }),
  BA_('GBU-10 «Пейвуэй» ×8 (корректируемые)', 'GBU-10 «Пейвей» ×8 (кориговані)', 'GBU-10 «Paveway» guided bombs ×8', { id: 'gbu', b: 8, bk: 'kab1500' }),
  BA_('Крылатые ракеты AGM-86 ×8 (G — пуск по прицелу)', 'Крилаті ракети AGM-86 ×8 (G — пуск за прицілом)', 'AGM-86 cruise missiles ×8 (G — launch at the crosshair)', { id: 'cm', c: 8 }),
];

// ---- skins: a base colour with panel lines, the map is laid out in metres (8 m a tile) ----
function panelSkin(col, line, rough, metal) {
  return new THREE.MeshStandardMaterial({ color: new THREE.Color(col).convertSRGBToLinear(), roughness: rough, metalness: metal, map: canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(0,0,0,${Math.random() * 0.035})`; c.fillRect(Math.random() * w, Math.random() * h, 40 + Math.random() * 120, 30 + Math.random() * 90); }
    c.strokeStyle = line; c.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(0, i * 128 + 20); c.lineTo(w, i * 128 + 20); c.stroke(); c.beginPath(); c.moveTo(i * 128 + 60, 0); c.lineTo(i * 128 + 60, h); c.stroke(); }
  }) });
}
const BSKIN = { swan: panelSkin(0xa9aeb1, 'rgba(45,55,65,.4)', 0.65, 0.05), lancer: panelSkin(0x5b6162, 'rgba(0,0,0,.35)', 0.62, 0.2) };
for (const k of ['swan', 'lancer']) { BSKIN[k + 'D'] = BSKIN[k].clone(); BSKIN[k + 'D'].side = THREE.DoubleSide; }
BSKIN.win = linMat(new THREE.MeshStandardMaterial({ color: 0x0e1518, roughness: 0.08, metalness: 0.8, side: THREE.DoubleSide }));
BSKIN.dark = linMat(new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.95, side: THREE.DoubleSide }));

function surfGeo(rows, cols, at, uvAt) {   // a grid of points → triangles
  const P = [], U = [], I = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { P.push(...at(i / rows, j / cols)); U.push(...uvAt(i / rows, j / cols)); }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * (cols + 1) + j, b = a + cols + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// a body of ellipses with its skin map in metres
function hullGeo(z0, L, fn, rad = 28, segs = 48) {
  const g = loftGeo(z0, L, fn, rad, segs), uv = g.attributes.uv, p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.25, p.getZ(i) / 8);
  return g;
}
// a piece of that body: from z a to z b, between two angles counted from the belly, `off` metres above the skin
const hullPt = (fn, z0, L, z, a, off) => { const [w, h, y] = fn((z - z0) / L); return [(w + off) * Math.sin(a), y - (h + off) * Math.cos(a), z]; };
function hullPatch(fn, z0, L, za, zb, a0, a1, off, nz = 10, na = 6) {
  return surfGeo(nz, na, (i, j) => hullPt(fn, z0, L, lerp(za, zb, i), lerp(a0, a1, j), off), (i, j) => [lerp(a0, a1, j) / 4, lerp(za, zb, i) / 8]);
}
// a wing through its sections [x, z of the leading edge, chord, thickness, y]: round nose, sharp trailing edge, closed ends
function foilGeo(secs, s = 1) {
  const prof = [[1, 0], [0.75, 0.32], [0.45, 0.5], [0.2, 0.42], [0.05, 0.2], [0, 0], [0.05, -0.2], [0.2, -0.42], [0.45, -0.5], [0.75, -0.32], [1, 0]], n = prof.length, T = [], U = [];
  const pt = (S, k) => [S[0] * s, (S[4] || 0) + prof[k][1] * S[3], S[1] + prof[k][0] * S[2]];
  const tri = (a, b, c) => { const v = s > 0 ? [a, b, c] : [a, c, b]; for (const p of v) { T.push(...p); U.push(p[0] / 8, p[2] / 8); } };
  for (let i = 0; i + 1 < secs.length; i++) for (let k = 0; k + 1 < n; k++) { const a = pt(secs[i], k), b = pt(secs[i + 1], k), c = pt(secs[i + 1], k + 1), d = pt(secs[i], k + 1); tri(a, b, c); tri(a, c, d); }
  for (const [S, f] of [[secs[0], 0], [secs[secs.length - 1], 1]]) for (let k = 1; k + 2 < n; k++) { const a = pt(S, 0), b = pt(S, k), c = pt(S, k + 1); f ? tri(a, b, c) : tri(a, c, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g;
}
const finFoil = secs => foilGeo(secs).rotateZ(Math.PI / 2);   // sections stacked upwards: x of a section is its height
function decal(par, mat, x, y, z, size, rx, rz = 0) { const m = part(par, new THREE.PlaneGeometry(size, size), mat, x, y, z, rx, 0, rz); m.castShadow = false; return m; }
// the parts both aircraft share: outer wings on their pivots, the bay doors, the engine pods
function swingPanels(root, px, py, pz, secs, mat, badge, bx, bz) {
  return [-1, 1].map(s => {
    const g = grp(root, s * px, py, pz); part(g, foilGeo(secs, s), mat);
    const near = secs.reduce((a, b) => Math.abs(b[0] - bx) < Math.abs(a[0] - bx) ? b : a), h = near[3] * 0.5 + 0.09;
    for (const up of [1, -1]) decal(g, badge, s * bx, up * h, bz, 1.9, -Math.PI / 2 * up);
    return { g, s };
  });
}
function bayDoors(root, fn, z0, L, list, ang, mat) {
  const doors = [], holes = [];
  for (const [za, zb] of list) {
    const hole = part(root, hullPatch(fn, z0, L, za, zb, -ang, ang, 0.03), BSKIN.dark); hole.visible = false; hole.userData.keep = true; holes.push(hole);
    for (const s of [-1, 1]) {
      const [hx, hy] = hullPt(fn, z0, L, (za + zb) / 2, s * ang, 0.05), g = grp(root, hx, hy, 0);
      part(g, hullPatch(fn, z0, L, za + 0.03, zb - 0.03, s * ang, s * 0.012, 0.05).translate(-hx, -hy, 0), mat); doors.push({ g, s });
    }
  }
  return { doors, holes, z: list.map(([a, b]) => (a + b) / 2) };
}
function enginePod(b, s, xs, y, z0, z1, hw, hh, r, mat) {
  const cx = (xs[0] + xs[1]) / 2, L = z1 - z0;
  // the box of the intake runs into two round engines side by side
  b.add(new THREE.Mesh(surfGeo(10, 28, (i, j) => {
    const a = -j * Math.PI * 2, k = 4 - 1.4 * i, c = Math.cos(a), q = Math.sin(a), n = (Math.abs(c) ** k + Math.abs(q) ** k) ** (-1 / k), w = hw * lerp(0.94, 1, Math.min(1, i * 4)), h = hh * lerp(0.94, 1, Math.min(1, i * 4)) * lerp(1, 0.9, i);
    return [s * cx + c * n * w, y + q * n * h, z0 + i * L + (q > 0 ? 0 : i < 0.01 ? 0.9 * -q : 0)];
  }, (i, j) => [j, (z0 + i * L) / 8]), mat));
  for (const x of xs) {
    part(b, BOX(hw * 0.86, hh * 1.7, 0.05), M.black, s * x, y, z0 + 1.0);                   // the intake ducts
    tubeZ(b, r, 2.2, M.steel, s * x, y, z1 + 0.7, 20, r * 0.9);                              // the nozzle
    tubeZ(b, r * 0.82, 0.06, M.black, s * x, y, z1 + 1.79, 18);
  }
  part(b, BOX(hw * 1.9, hh * 1.7, 0.05), M.black, s * cx, y, z1 - 0.02);                    // behind the pod, between the nozzles
  part(b, BOX(0.1, hh * 1.8, 1.6), mat, s * cx, y, z0 + 0.85);                               // the wall between the two intakes
}

// Tu-160: white, 54 m long, a wing blended into the body, the tail planes high on the fin
function buildTu160() {
  const root = new THREE.Group(), b = grp(root), W = BSKIN.swan, z0 = -27, L = 54;
  const fn = t => {
    const n = clamp(t / 0.2, 0, 1), k = Math.max(0, (t - 0.62) / 0.38), e = Math.sqrt(1 - (1 - n) ** 2);
    return [Math.max(0.03, 1.6 * e ** 1.25 * (1 - 0.93 * k ** 1.7)), Math.max(0.03, 1.65 * e ** 1.3 * (1 - 0.9 * k ** 1.7)), lerp(-0.55, 0, Math.min(1, t / 0.16)) + 0.75 * k];
  };
  b.add(new THREE.Mesh(hullGeo(z0, L, fn, 32, 60), W));
  for (const s of [-1, 1]) {
    part(b, foilGeo([[0.2, -19.5, 32, 1.9], [1.7, -16.2, 27.5, 1.8], [3.2, -10.5, 20.5, 1.65], [5.4, -5.4, 13.6, 1.35], [8.6, -2.2, 8.6, 0.95]], s), W, 0, 0.35, 0);   // the blended centre section
    enginePod(b, s, [3.55, 5.35], -1.05, -4.5, 11.2, 1.85, 0.95, 0.8, W);
    part(b, foilGeo([[0, 17.4, 5.2, 0.5], [6.65, 23.2, 2.2, 0.22]], s), W, 0, 3.7, 0);                                // the tail planes
    for (const [a, c, p, q] of [[2.32, 2.72, -21.4, -20.4], [2.76, 3.1, -21.6, -20.5], [1.98, 2.27, -20.95, -20.1], [1.72, 1.94, -20.5, -19.8]]) part(b, hullPatch(fn, z0, L, p, q, s * a, s * c, 0.03, 4, 4), BSKIN.win);
    decal(b, M.star, s * 0.36, 7.2, 21.6, 1.7, 0).rotation.y = s * Math.PI / 2;
  }
  part(b, finFoil([[0, 10.5, 13.5, 0.7], [2.2, 14.8, 9, 0.62], [9.0, 20.6, 4.6, 0.3]]), W, 0, 1.0, 0);
  part(b, new THREE.ConeGeometry(0.055, 1.4, 8), M.steel, 0, -0.55, -27.6, -Math.PI / 2);                              // the refuelling probe
  bake(b);
  const wings = swingPanels(root, 7.6, 0.35, 0.9, [[-1.0, -2.3, 6.6, 0.72], [4, -0.5, 5.6, 0.55], [12, 2.5, 4, 0.36], [20.2, 5.4, 2.1, 0.18]], W, M.star, 13, 4.6);
  const bay = bayDoors(root, fn, z0, L, [[-11.8, -1.2], [0.4, 11]], 0.62, BSKIN.swanD);
  return { root, wings, swing: Math.PI / 4, bay, flameK: 1.6, muz: mark(b, 'muzzle', 0, -2, 0), half: V3(26, 3.4, 27), cy: 1, eye: V3(0, 1.75, -20.6), nozzles: [-5.35, -3.55, 3.55, 5.35].map(x => [x, -1.05, 13]) };
}
// B-1B Lancer: dark grey, 44 m, the engines in pairs behind the wing pivots, small vanes under the cockpit
function buildB1B() {
  const root = new THREE.Group(), b = grp(root), G = BSKIN.lancer, z0 = -22.2, L = 44.4;
  const fn = t => {
    const n = clamp(t / 0.2, 0, 1), k = Math.max(0, (t - 0.62) / 0.38), e = Math.sqrt(1 - (1 - n) ** 2);
    return [Math.max(0.03, 1.4 * e ** 1.2 * (1 - 0.93 * k ** 1.6)), Math.max(0.03, 1.6 * e ** 1.25 * (1 - 0.9 * k ** 1.6)), lerp(-0.4, 0, Math.min(1, t / 0.16)) + 0.7 * k];
  };
  b.add(new THREE.Mesh(hullGeo(z0, L, fn, 32, 52), G));
  for (const s of [-1, 1]) {
    part(b, foilGeo([[0.2, -15.6, 26, 1.8], [1.5, -12.4, 21.5, 1.7], [2.9, -7.4, 15.4, 1.5], [4.4, -4.0, 11, 1.2], [6.2, -1.8, 7.6, 0.85]], s), G, 0, 0.3, 0);
    enginePod(b, s, [2.35, 3.95], -1.0, -1.2, 10.4, 1.6, 0.86, 0.66, G);
    part(b, foilGeo([[0, 14.2, 4.6, 0.46], [6.85, 18.6, 2.0, 0.2]], s), G, 0, 3.0, 0);
    part(b, foilGeo([[0.7, -17.6, 1.5, 0.14], [2.1, -16.5, 0.7, 0.07, -0.55]], s), G, 0, -0.4, 0);                      // the ride-control vanes
    for (const [a, c, p, q] of [[2.3, 2.7, -17.6, -16.6], [2.75, 3.1, -17.8, -16.7], [1.92, 2.25, -17.1, -16.1]]) part(b, hullPatch(fn, z0, L, p, q, s * a, s * c, 0.03, 4, 4), BSKIN.win);
    decal(b, M.mark, s * 0.33, 6.4, 18.4, 1.4, 0).rotation.y = s * Math.PI / 2;
  }
  part(b, finFoil([[0, 9.6, 10.4, 0.62], [1.9, 12.8, 7, 0.55], [7.2, 17.2, 3.2, 0.26]]), G, 0, 1.0, 0);
  bake(b);
  const wings = swingPanels(root, 5.3, 0.3, 0.8, [[-0.9, -2.0, 5.4, 0.66], [3.5, -0.7, 4.6, 0.5], [9.5, 1.0, 3.3, 0.32], [15.6, 2.7, 1.7, 0.16]], G, M.mark, 10, 2.7);
  const bay = bayDoors(root, fn, z0, L, [[-10.6, -6.2], [-5.7, -1.3], [3.2, 7.6]], 0.62, BSKIN.lancerD);
  return { root, wings, swing: 0.916, bay, flameK: 1.3, muz: mark(b, 'muzzle', 0, -2, 0), half: V3(19.5, 3, 22), cy: 0.8, eye: V3(0, 1.7, -16.7), nozzles: [-3.95, -2.35, 2.35, 3.95].map(x => [x, -1.0, 12.2]) };
}

// ---- the bays: the first press opens the doors, the load goes the moment they are open ----
const _bayFire = airFire;
airFire = function (u, what, aimP, target = null) {
  const B = u.m.bay; if (!B || (what !== 'bomb' && what !== 'cm')) return _bayFire(u, what, aimP, target);
  if (!((what === 'bomb' ? u.ammoB : u.ammoC) > 0)) return;
  u.bayT = 1.6;
  if ((u.bay || 0) < 0.8) { if (!u.bayQ) u.bayQ = [what, aimP ? V3().copy(aimP) : null, target]; return; }
  bayDrop(u, what, aimP, target);
};
function bayDrop(u, what, aimP, target) {
  const n = PROJ.length; _bayFire(u, what, aimP, target); if (PROJ.length <= n) return;
  // out of the bays in turn, not from under the wings
  const p = PROJ[PROJ.length - 1], z = u.m.bay.z; u.bayN = ((u.bayN || 0) + 1) % z.length;
  p.pos.copy(V3(0, -2.6, z[u.bayN]).applyEuler(u.root.rotation).add(u.pos)); if (p.mesh) p.mesh.position.copy(p.pos);
}
function updateBays(dt) {
  for (const u of UNITS) {
    const B = u.m && u.m.bay; if (!B || !u.alive) continue;
    u.bayT = Math.max(0, (u.bayT || 0) - dt);
    const was = u.bay || 0; u.bay = clamp(was + (u.bayT > 0 ? dt * 2.6 : -dt * 1.1), 0, 1);
    if (u.bay !== was || !B.set) { B.set = true; for (const d of B.doors) d.g.rotation.z = d.s * u.bay * 1.65; for (const h of B.holes) h.visible = u.bay > 0.02; }
    if (u.bayQ && u.bay >= 0.8) { const q = u.bayQ; u.bayQ = null; bayDrop(u, q[0], q[1], q[2]); }
  }
}
const _baySonic = updateSonic;
updateSonic = function (dt) { _baySonic(dt); updateBays(dt); };
const _baySweep = updateSweep;   // each type has its own swing angle
updateSweep = function (u, M, dt) { _baySweep(u, M, dt); if (u.m.swing) for (const w of u.m.wings) w.g.rotation.y = -w.s * u.sweep * u.m.swing; };
const _bayFlames = abFlames;
abFlames = function (u) { const l = _bayFlames(u), k = u.m.flameK; if (k) for (const f of l) f.geometry.scale(k, k, k); return l; };

// ======================= TEXT =======================
const BOMBER_STR = {
  ru: { veh_tu160: 'Ту-160 «Белый лебедь»', veh_b1b: 'бомбардировщик B-1B «Лансер»' },
  uk: { veh_tu160: 'Ту-160 «Білий лебідь»', veh_b1b: 'бомбардувальник B-1B «Лансер»' },
  en: { veh_tu160: 'Tu-160 «Blackjack»', veh_b1b: 'B-1B «Lancer» bomber' },
};

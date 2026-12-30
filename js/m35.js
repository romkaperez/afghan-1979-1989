'use strict';
// ======================= THE AMERICAN TRUCK OF THE MUJAHIDEEN =======================
// The M35A2, the "deuce and a half": their supplies, their tows and their columns no longer ride on Soviet ZILs. A flat grille with the
// lamps beside it, square wings, a canvas cab with a split window, the exhaust standing by the cab, a long bed with slats and hoops.
const M35 = { of: { zil: 'm35', zilf: 'm35f', zila: 'm35a', zilw: 'm35w' }, star: null };
const truckOf = (k, side) => side === 'muj' && M35.of[k] || k;
const m35Star = () => M35.star || (M35.star = new THREE.MeshStandardMaterial({ roughness: 0.9, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, map: canvasTex(128, 128, c => { c.clearRect(0, 0, 128, 128); c.fillStyle = '#e6e3d6'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 23 : 60; c.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } c.closePath(); c.fill(); }) }));
function buildM35(kind = 'cargo') {
  const root = new THREE.Group(), b = grp(root), O = M.wolive, K = M.black, T = M.tarp, S = M.steel;
  for (const s of [-1, 1]) part(b, BOX(0.12, 0.26, 6.7), K, s * 0.42, 0.98, 0.2); for (const z of [-2.9, -1.2, 0.2, 1.7, 3.4]) part(b, BOX(0.84, 0.14, 0.12), K, 0, 0.98, z);   // the frame
  // the nose: narrow bonnet with sloping top, slatted grille, square flat wings
  part(b, BOX(1.12, 0.72, 1.55), O, 0, 1.46, -2.55); part(b, BOX(1.02, 0.07, 1.55), O, 0, 1.85, -2.55, 0.03); part(b, BOX(1.5, 0.95, 0.07), O, 0, 1.42, -3.36);
  for (let i = 0; i < 12; i++) part(b, BOX(0.045, 0.68, 0.05), K, -0.41 + i * 0.075, 1.44, -3.4);
  for (const s of [-1, 1]) {
    part(b, BOX(0.62, 0.06, 1.5), O, s * 0.9, 1.36, -2.6); part(b, BOX(0.62, 0.3, 0.06), O, s * 0.9, 1.22, -3.33); part(b, BOX(0.62, 0.52, 0.06), O, s * 0.9, 1.1, -1.88, 0.25); part(b, BOX(0.04, 0.12, 1.5), O, s * 1.2, 1.31, -2.6);
    tubeZ(b, 0.125, 0.12, O, s * 0.66, 1.52, -3.42, 16); part(b, CYL(0.105, 0.105, 0.03, 16), M.light, s * 0.66, 1.52, -3.49, Math.PI / 2); tubeZ(b, 0.055, 0.08, K, s * 0.93, 1.43, -3.34, 10);
    for (const x of [0.52, 0.8]) part(b, BOX(0.025, 0.5, 0.025), O, s * x, 1.52, -3.56); for (const y of [1.3, 1.52, 1.74]) part(b, BOX(0.3, 0.022, 0.022), O, s * 0.66, y, -3.56);   // guards of the lamps
    for (let i = 0; i < 7; i++) part(b, BOX(0.02, 0.36, 0.05), K, s * 0.567, 1.5, -3.1 + i * 0.13); part(b, BOX(0.03, 0.03, 1.4), S, s * 0.57, 1.79, -2.55);
    part(b, new THREE.TorusGeometry(0.09, 0.022, 6, 14), S, s * 0.42, 0.95, -3.62);
  }
  part(b, BOX(2.3, 0.24, 0.14), O, 0, 0.97, -3.55); tubeX(b, 0.1, 0.62, S, 0, 1.13, -3.62, 12); for (let i = 0; i < 9; i++) tubeX(b, 0.112, 0.014, K, -0.24 + i * 0.06, 1.13, -3.62, 12); for (const s of [-1, 1]) part(b, BOX(0.05, 0.24, 0.26), O, s * 0.35, 1.13, -3.6);   // bumper and winch
  // the cab: steel to the waist, canvas above
  part(b, BOX(2.1, 0.95, 0.07), O, 0, 1.62, -1.86); part(b, BOX(2.1, 0.08, 1.45), O, 0, 1.18, -1.15); part(b, BOX(2.1, 1.0, 0.06), O, 0, 1.65, -0.46);
  for (const s of [-1, 1]) {
    part(b, BOX(0.06, 0.86, 1.3), O, s * 1.05, 1.62, -1.15); part(b, BOX(0.075, 0.02, 1.0), K, s * 1.05, 2.03, -1.15); for (const z of [-1.66, -0.62]) part(b, BOX(0.075, 0.8, 0.018), K, s * 1.05, 1.62, z); part(b, BOX(0.05, 0.05, 0.16), S, s * 1.095, 1.86, -0.78);
    part(b, new THREE.PlaneGeometry(0.46, 0.46), m35Star(), s * 1.095, 1.6, -1.18, 0, s * Math.PI / 2, 0);
    part(b, BOX(0.02, 0.5, 0.95), M.glass, s * 1.04, 2.3, -1.2); part(b, BOX(0.05, 0.55, 0.05), O, s * 1.04, 2.3, -1.72); part(b, BOX(0.05, 0.62, 0.22), T, s * 1.04, 2.32, -0.58);
    part(b, BOX(0.96, 0.46, 0.03), M.glass, s * 0.51, 2.32, -1.84, -0.08); for (const y of [2.07, 2.57]) part(b, BOX(1.02, 0.05, 0.05), O, s * 0.51, y, -1.84); for (const x of [0.02, 1.01]) part(b, BOX(0.045, 0.52, 0.05), O, s * x, 2.32, -1.84);
    barTo(b, [s * 1.06, 1.98, -1.75], [s * 1.42, 2.3, -1.9], 0.014, S); part(b, BOX(0.2, 0.32, 0.035), K, s * 1.46, 2.3, -1.92); part(b, BOX(0.17, 0.28, 0.01), M.silver, s * 1.46, 2.3, -1.9);
    part(b, BOX(0.34, 0.05, 1.0), O, s * 0.98, 0.78, -1.15); for (const z of [-1.55, -0.75]) part(b, BOX(0.05, 0.4, 0.05), K, s * 0.9, 0.98, z);
    part(b, BOX(0.62, 0.16, 0.5), K, s * 0.5, 1.36, -0.9); part(b, BOX(0.62, 0.55, 0.12), K, s * 0.5, 1.7, -0.62, 0.12);
    barTo(b, [s * 0.25, 2.1, -1.88], [s * 0.6, 2.46, -1.91], 0.012, K);
  }
  part(b, BOX(2.12, 0.07, 1.5), T, 0, 2.66, -1.15, -0.03); part(b, BOX(2.1, 0.66, 0.06), T, 0, 2.36, -0.46); for (const z of [-1.8, -1.15, -0.5]) part(b, BOX(2.14, 0.035, 0.05), T, 0, 2.71, z); part(b, BOX(0.6, 0.22, 0.02), M.glass, 0, 2.38, -0.42);
  { const g = new THREE.TorusGeometry(0.23, 0.017, 6, 20); part(b, g, K, -0.5, 1.95, -1.42, -0.9); barTo(b, [-0.5, 1.95, -1.42], [-0.5, 1.5, -1.78], 0.022, K); }
  part(b, CYL(0.05, 0.05, 1.5, 10), S, 1.24, 2.15, -1.95); part(b, CYL(0.085, 0.085, 0.85, 12), K, 1.24, 2.05, -1.95); part(b, CYL(0.05, 0.05, 0.2, 10), S, 1.24, 2.96, -1.9, 0.6);   // the standing exhaust
  // under the bed: tank, battery box, spare wheel behind the cab, shafts, axles, mudguards
  tubeZ(b, 0.27, 0.95, O, 0.9, 0.86, 0.02, 16); for (const z of [-0.28, 0.32]) tubeZ(b, 0.28, 0.04, S, 0.9, 0.86, z, 16); part(b, BOX(0.5, 0.42, 0.7), O, -0.88, 0.88, -0.02); tubeX(b, 0.5, 0.26, M.rubber, 0.25, 1.62, -0.3, 20); tubeX(b, 0.28, 0.28, O, 0.25, 1.62, -0.3, 14);
  tubeZ(b, 0.05, 3.2, K, 0, 0.72, -0.8, 8); for (const z of [-2.55, 1.15, 2.42]) { tubeX(b, 0.075, 1.8, K, 0, 0.54, z, 8); part(b, new THREE.SphereGeometry(0.2, 10, 8), K, z < 0 ? 0.2 : 0, 0.56, z); }
  for (const s of [-1, 1]) { part(b, BOX(0.09, 0.09, 1.5), K, s * 0.62, 0.72, 1.78); part(b, BOX(0.56, 0.46, 0.02), M.rubber, s * 0.86, 0.82, 3.12); for (const y of [0.13]) part(b, BOX(0.16, 0.1, 0.05), DET.red, s * 0.98, 1.08 + y, 3.76); }
  // the bed: steel sides pressed in panels, wooden slats, hoops and canvas
  part(b, BOX(2.36, 0.1, 4.15), O, 0, 1.38, 1.65); part(b, BOX(2.36, 0.42, 0.06), O, 0, 1.6, -0.4); part(b, BOX(2.36, 0.42, 0.06), O, 0, 1.6, 3.7);
  for (const s of [-1, 1]) { part(b, BOX(0.06, 0.42, 4.15), O, s * 1.17, 1.6, 1.65); for (let i = 0; i < 8; i++) part(b, BOX(0.05, 0.42, 0.07), O, s * 1.215, 1.6, -0.3 + i * 0.558); part(b, BOX(0.1, 0.05, 4.2), O, s * 1.18, 1.82, 1.65); }
  for (const x of [-0.9, 0.9]) { part(b, BOX(0.05, 0.5, 0.03), S, x, 1.3, 3.76); part(b, BOX(0.3, 0.035, 0.05), S, x, 1.05, 3.76); } part(b, BOX(0.5, 0.16, 0.012), M35.plate || (M35.plate = smat(0xc9c6b4, 0.9)), 0, 1.6, 3.74);
  if (kind !== 'open') {
    for (const s of [-1, 1]) { for (const y of [1.96, 2.14, 2.32]) part(b, BOX(0.035, 0.12, 4.1), O, s * 1.17, y, 1.65); for (let i = 0; i < 6; i++) { part(b, BOX(0.055, 0.65, 0.07), O, s * 1.19, 2.12, -0.3 + i * 0.78); } }
    part(b, BOX(2.3, 0.72, 4.12), T, 0, 2.42, 1.65); const roof = new THREE.CylinderGeometry(1.15, 1.15, 4.12, 20, 1, false, -Math.PI / 2, Math.PI); roof.rotateX(-Math.PI / 2); roof.scale(1, 0.38, 1); part(b, roof, T, 0, 2.78, 1.65);
    for (let i = 0; i < 5; i++) { const g = new THREE.TorusGeometry(1.16, 0.024, 6, 20, Math.PI); g.scale(1, 0.39, 1); part(b, g, T, 0, 2.78, -0.3 + i * 0.975); for (const s of [-1, 1]) { part(b, BOX(0.03, 0.7, 0.05), T, s * 1.155, 2.43, -0.3 + i * 0.975); barTo(b, [s * 1.17, 2.1, -0.1 + i * 0.85], [s * 1.21, 1.75, 0.0 + i * 0.85], 0.011, M.wood); } }
    part(b, BOX(1.5, 0.95, 0.03), K, 0, 2.4, 3.72); for (const s of [-1, 1]) part(b, BOX(0.4, 1.0, 0.06), T, s * 0.92, 2.4, 3.74);   // the open back
  }
  wheels(b, [[-0.98, 0.54, -2.55], [0.98, 0.54, -2.55]], 0.54, 0.3, M.rubber, O); wheels(b, [-1, 1].flatMap(s => [1.15, 2.42].map(z => [s * 0.92, 0.54, z])), 0.54, 0.52, M.rubber, O);   // twin wheels at the back
  bake(b); return { root, half: V3(1.25, 1.6, 3.6), cy: 1.6, eye: V3(-0.5, 2.35, -1.2) };
}
// the same loads as on the ZIL, but in American boxes, on the American chassis
const M35_BOX = { ration: ['#6a6a48', '#1d1e16', [['MEAL, COMBAT', 32], ['INDIVIDUAL · 12', 22], ['U.S. GOVERNMENT', 15]]], card: ['#b08f5e', '#2d2216', [['CANNED MEAT', 32], ['48 CANS · NET 36 LB', 19]]], bread: ['#9b7443', '#3a2612', [['BREAD', 40]], true], rpg: ['#54593a', '#e0c94a', [['40 MM ROCKETS', 28], ['EXPLOSIVE', 24]], true], ammo: ['#474d30', '#e0c94a', [['5.56 MM BALL', 30], ['1680 RDS · M193', 20]], true] };
function m35Load(k) {
  const sv = Object.assign({}, supMats), bz = buildZIL, g = M.greenD; M35.mats = M35.mats || {};
  for (const q in M35_BOX) supMats[q] = M35.mats[q] || (M35.mats[q] = new THREE.MeshStandardMaterial({ roughness: 0.9, map: supTex(...M35_BOX[q]) }));
  buildZIL = buildM35; M.greenD = M.wolive;
  try { return supTruck(k); } finally { buildZIL = bz; M.greenD = g; for (const q in M35_BOX) if (sv[q]) supMats[q] = sv[q]; else delete supMats[q]; }
}
for (const [t, z, f] of [['m35', 'zil', () => buildM35()], ['m35f', 'zilf', () => m35Load(true)], ['m35a', 'zila', () => m35Load(false)], ['m35w', 'zilw', () => m35Load('warm')]]) {
  VSPEC[t] = { ...VSPEC[z], build: () => { const m = f(); try { return detApply(t, m); } catch (e) { console.error('detail ' + t, e); return m; } } }; if (typeof ENG !== 'undefined' && ENG[z]) ENG[t] = ENG[z];
}
D2_NUM.m35 = ['hull', 1.6, 1.65, 0.24, 4, D2_W];
VEH_CHOICE.muj.splice(VEH_CHOICE.muj.indexOf('jeep') + 1, 0, 'm35');   // it tows the M101
Object.assign(NUKE_STR.ru, { veh_m35: 'грузовик M35', veh_m35f: 'M35 с провизией', veh_m35a: 'M35 с патронами', veh_m35w: 'M35 с печкой' });
Object.assign(NUKE_STR.uk, { veh_m35: 'вантажівка M35', veh_m35f: 'M35 з провізією', veh_m35a: 'M35 з набоями', veh_m35w: 'M35 з пічкою' });
Object.assign(NUKE_STR.en, { veh_m35: 'M35 truck', veh_m35f: 'M35 with provisions', veh_m35a: 'M35 with ammunition', veh_m35w: 'M35 with a stove' });

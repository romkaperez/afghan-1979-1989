'use strict';
// ======================= MORE ARMOUR =======================
// Two tanks, the T-64 and the American M1 Abrams, and two self-propelled guns, the ASU-85 (no turret) and the M109 (155 mm).
// The tanks have the shells of shells.js. The T-64 loads by itself: a crew of three, and no loader to lose. `front` is how much of a hit the
// front lets through. The self-propelled guns go into battle with the tanks and fire straight at what they see: a heavy splinter shell and a
// HEAT one, keys 1 and 2. M opens the map for a shot in an arc; a crew of the AI does that too when it stands and sees nobody.
// The T-64 and the M1 have a laser: it measures the range in the sight, and with the jammer (6) it blinds the missile. The T-64 also fires
// the Cobra missile through its barrel, key 5: it goes where the crosshair is until it hits.
// a block with a sloped skin: the outline [x, z] at the bottom and at the top, the same number of corners
function amPrism(bot, top, y0, y1) {
  const n = bot.length, P = [], tri = (...q) => q.forEach(v => P.push(...v)), B = i => [bot[i % n][0], y0, bot[i % n][1]], T = i => [top[i % n][0], y1, top[i % n][1]];
  let A = 0; for (let i = 0; i < n; i++) { const p = bot[i], q = bot[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; }
  for (let i = 0; i < n; i++) { if (A > 0) { tri(B(i), T(i), T(i + 1)); tri(B(i), T(i + 1), B(i + 1)); } else { tri(B(i), T(i + 1), T(i)); tri(B(i), B(i + 1), T(i + 1)); } }
  for (const [L, y, up] of [[top, y1, 1], [bot, y0, 0]]) for (let i = 1; i < n - 1; i++) { const a = [L[0][0], y, L[0][1]], b = [L[i][0], y, L[i][1]], c = [L[i + 1][0], y, L[i + 1][1]]; if ((A > 0) === !!up) tri(a, c, b); else tri(a, b, c); }
  const g = new THREE.BufferGeometry(), uv = []; for (let i = 0; i < P.length; i += 3) uv.push((P[i] + P[i + 2]) * 0.5, P[i + 1] * 0.5);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
const amMir = L => [...L, ...L.slice().reverse().map(([x, z]) => [-x, z])];   // the right half of an outline, front to back, and its mirror
function amRun(hull, x, L, w, r, n, za, zb, paint, tyre, rollers = 0) {   // the track with its road wheels, the driving wheel and the idler
  const top = r * 2 + 0.2, R = top / 2;
  for (const s of [-1, 1]) {
    part(hull, BOX(w, 0.07, L - 2 * R + 0.25), M.track, s * x, top + 0.02, 0); part(hull, BOX(w, 0.07, L - 2 * R), M.track, s * x, 0.04, 0);
    for (const k of [-1, 1]) { tubeX(hull, R * 0.88, w, M.track, s * x, R + 0.03, k * (L / 2 - R)); tubeX(hull, R * 0.6, w + 0.04, paint, s * x, R + 0.03, k * (L / 2 - R), 14); tubeX(hull, R * 0.2, w + 0.08, M.steel, s * x, R + 0.03, k * (L / 2 - R), 8); }
    for (let i = 0; i < n; i++) {
      const z = lerp(za, zb, i / (n - 1)); tubeX(hull, r, w * 0.86, tyre ? M.rubber : paint, s * x, r + 0.06, z, 20); tubeX(hull, r * 0.8, w * 0.9, paint, s * x, r + 0.06, z, 18); tubeX(hull, r * 0.32, w * 0.96, M.steel, s * x, r + 0.06, z, 10);
      for (let q = 0; q < 6; q++) { const a = q * Math.PI / 3; tubeX(hull, 0.022, w * 0.93, M.steel, s * x, r + 0.06 + Math.cos(a) * r * 0.55, z + Math.sin(a) * r * 0.55, 5); }
    }
    for (let i = 0; i < rollers; i++) tubeX(hull, 0.09, w * 0.8, paint, s * x, top - 0.12, lerp(za, zb, (i + 0.5) / rollers), 8);
  }
}
const amSmoke = (g, mat, x, y, z, s, n) => { for (let i = 0; i < n; i++) { const a = part(g, CYL(0.05, 0.05, 0.26, 10), mat, x + s * (i % 3) * 0.03, y + Math.floor(i / 3) * 0.12, z + (i % 3) * 0.13, 0.9, 0, -s * 0.55); a.castShadow = true; } };
const amCupola = (g, mat, x, y, z, r) => { part(g, CYL(r * 0.94, r, 0.2, 20), mat, x, y + 0.1, z); part(g, CYL(r * 0.72, r * 0.72, 0.05, 18), mat, x, y + 0.22, z); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; part(g, BOX(0.13, 0.07, 0.04), M.glass, x + Math.sin(a) * r * 0.99, y + 0.13, z + Math.cos(a) * r * 0.99, 0, a); } };
const amMG = (g, x, y, z, L, mat) => { part(g, BOX(0.1, 0.13, 0.55), M.steel, x, y, z); tubeZ(g, 0.02, L, M.steel, x, y + 0.02, z - 0.27 - L / 2, 8); tubeZ(g, 0.032, 0.12, M.steel, x, y + 0.02, z - 0.27 - L, 8); part(g, BOX(0.16, 0.16, 0.24), mat, x + 0.14, y - 0.02, z); part(g, BOX(0.06, 0.22, 0.06), M.steel, x, y - 0.16, z); };

// T-64: small steel wheels, folding shields along the tracks, a low cast turret, the infrared lamp to the left of the gun
function buildT64() {
  const root = new THREE.Group(), hull = grp(root), G = M.green, D = M.greenD, St = M.steel;
  hull.add(new THREE.Mesh(profileGeo([[3.1, 0.42], [3.2, 1.18], [1.2, 1.24], [-1.7, 1.2], [-3.2, 0.72], [-2.85, 0.4]], 2.1), G)); part(hull, BOX(3.34, 0.05, 6.1), G, 0, 1.12, 0.05);
  amRun(hull, 1.38, 6.1, 0.56, 0.31, 6, -2.05, 1.95, D, false, 4);
  for (const s of [-1, 1]) {
    part(hull, BOX(0.03, 0.28, 6.0), M.rubber, s * 1.69, 0.97, 0.05); part(hull, BOX(0.5, 0.05, 0.5), G, s * 1.4, 1.02, -3.08, -0.5);
    for (let i = 0; i < 4; i++) { const f = part(hull, BOX(0.72, 0.42, 0.025), D, s * 1.86, 0.95, -2.35 + i * 1.12, 0, s * 0.95); f.castShadow = true; part(hull, BOX(0.05, 0.1, 0.1), St, s * 1.68, 0.98, -2.6 + i * 1.12); }   // the folding shields
    for (let i = 0; i < 4; i++) { const z = -1.3 + i * 1.08; part(hull, BOX(0.5, 0.24, 1.02), G, s * 1.42, 1.26, z); part(hull, BOX(0.52, 0.02, 0.03), St, s * 1.42, 1.385, z - 0.3); part(hull, BOX(0.52, 0.02, 0.03), St, s * 1.42, 1.385, z + 0.3); }
    tubeX(hull, 0.29, 0.92, G, s * 0.62, 1.2, 3.46, 18); for (const k of [-0.3, 0.3]) tubeX(hull, 0.3, 0.04, St, s * 0.62 + k, 1.2, 3.46, 18); part(hull, BOX(0.28, 0.2, 0.08), M.light, s * 1.1, 0.98, -2.72); part(hull, BOX(0.34, 0.03, 0.14), St, s * 1.1, 1.1, -2.74);
    barTo(hull, [s * 0.95, 1.18, -2.0], [0, 1.24, -2.4], 0.03, D);   // the water board
  }
  for (let i = 0; i < 9; i++) part(hull, BOX(1.9, 0.03, 0.06), M.black, 0, 1.25, 1.55 + i * 0.16); part(hull, BOX(2.0, 0.24, 0.05), M.black, 0, 0.95, 3.2); tubeX(hull, 0.11, 2.7, M.wood, 0, 0.82, 3.42, 10);
  part(hull, CYL(0.3, 0.31, 0.06, 18), D, 0, 1.25, -1.62); for (const x of [-0.18, 0, 0.18]) part(hull, BOX(0.14, 0.09, 0.06), M.glass, x, 1.24, -2.0); bake(hull);
  const turret = grp(root, 0, 1.27, -0.05), dome = new THREE.SphereGeometry(1, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2), p = dome.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = z < 0 ? 1.42 : 1.22, c = z < 0 ? 1.3 - 0.12 * z * z : 1.3; p.setXYZ(i, x * c * (1 + 0.05 * (1 - y)), Math.pow(y, 0.72) * 0.66, z * f); } dome.computeVertexNormals(); part(turret, dome, G);
  amCupola(turret, D, 0.5, 0.56, 0.25, 0.36); amMG(turret, 0.5, 0.98, -0.02, 0.95, D); part(turret, CYL(0.31, 0.32, 0.07, 18), D, -0.5, 0.62, 0.2); part(turret, BOX(0.3, 0.2, 0.34), D, -0.52, 0.62, -0.42); part(turret, BOX(0.2, 0.1, 0.02), M.glass, -0.52, 0.64, -0.6);
  for (const s of [-1, 1]) { amSmoke(turret, D, s * 0.98, 0.3, -0.72, s, 6); part(turret, BOX(0.42, 0.3, 0.8), D, s * 1.12, 0.26, 0.62, 0, s * 0.45); for (const z of [-0.1, 0.3]) dBar(turret, s * 1.26, 0.38, z); }
  tubeX(turret, 0.12, 2.1, D, 0, 0.42, 1.3, 12); tubeX(turret, 0.09, 1.9, G, 0, 0.62, 1.2, 12); part(turret, BOX(1.0, 0.24, 0.3), D, 0, 0.2, 1.3); part(turret, CYL(0.008, 0.012, 2.2, 5), M.black, -0.72, 1.6, 0.7); bake(turret);
  const gun = grp(turret, 0, 0.32, -1.3); part(gun, BOX(0.5, 0.36, 0.5), G, 0, 0, 0.12); tubeZ(gun, 0.15, 0.3, D, 0, 0, -0.2, 16, 0.2); tubeZ(gun, 0.082, 5.5, D, 0, 0, -2.8, 16, 0.105); tubeZ(gun, 0.135, 0.72, D, 0, 0, -3.35, 16);
  for (const z of [-0.75, -1.45, -2.15, -2.8, -4.1, -4.8]) tubeZ(gun, 0.112, 0.04, St, 0, 0, z, 14); tubeZ(gun, 0.095, 0.1, D, 0, 0, -5.5, 14);
  tubeZ(gun, 0.2, 0.26, D, -0.58, 0.16, -0.02, 20); tubeZ(gun, 0.215, 0.05, St, -0.58, 0.16, -0.16, 20); tubeZ(gun, 0.18, 0.02, M.light, -0.58, 0.16, -0.19, 20); part(gun, BOX(0.32, 0.07, 0.14), D, -0.36, 0.08, 0.04); bake(gun);
  const muz = mark(gun, 'muzzle', 0, 0, -5.6); mark(gun, 'luna', -0.58, 0.16, -0.25); return { root, turret, gun, muz, half: V3(1.72, 1.05, 3.3), cy: 1.0, eye: V3(0.5, 2.4, 0.4) };
}
function dBar(g, x, y, z) { part(g, BOX(0.025, 0.025, 0.3), M.steel, x, y, z); for (const k of [-0.14, 0.14]) part(g, BOX(0.07, 0.025, 0.025), M.steel, x - Math.sign(x) * 0.03, y, z + k); }

// M1 Abrams of 1980: the flat angular turret with the long bustle, heavy skirts, seven wheels, the 105 mm gun
function buildM1() {
  const root = new THREE.Group(), hull = grp(root), O = M.wolive, D = M.black, St = M.steel;
  hull.add(new THREE.Mesh(profileGeo([[3.75, 0.5], [3.85, 1.0], [-3.75, 1.0], [-3.85, 0.88], [-3.2, 0.42]], 2.15), O)); hull.add(new THREE.Mesh(profileGeo([[3.85, 0.98], [3.85, 1.52], [1.1, 1.52], [0.9, 1.42], [-1.5, 1.4], [-3.85, 1.0], [-3.8, 0.94]], 3.4), O));
  amRun(hull, 1.42, 7.35, 0.62, 0.32, 7, -2.5, 2.35, O, true, 2);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) { const z = -2.98 + i * 1.0; part(hull, BOX(i < 3 ? 0.1 : 0.06, i === 6 ? 0.42 : 0.62, 0.97), O, s * 1.79, i === 6 ? 1.0 : 0.9, z); part(hull, BOX(0.03, 0.06, 0.12), St, s * 1.84, 1.14, z); tubeX(hull, 0.03, 0.05, St, s * 1.83, 0.72, z + 0.3, 8); }
    part(hull, BOX(0.62, 0.03, 0.5), M.rubber, s * 1.42, 0.86, -3.85, 0.5); part(hull, BOX(0.56, 0.45, 0.03), M.rubber, s * 1.42, 0.72, 3.9); part(hull, BOX(0.3, 0.17, 0.08), M.light, s * 1.12, 1.17, -3.45); part(hull, BOX(0.36, 0.04, 0.16), O, s * 1.12, 1.28, -3.45);
    part(hull, BOX(0.09, 0.09, 0.2), St, s * 0.7, 0.8, -3.92); part(hull, BOX(0.24, 0.1, 0.03), DET.red, s * 1.5, 1.35, 3.92);
  }
  for (let i = 0; i < 12; i++) part(hull, BOX(2.5, 0.03, 0.035), D, 0, 1.0 + i * 0.038, 3.915); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) part(hull, BOX(1.2, 0.025, 0.07), D, s * 0.72, 1.57, 1.75 + i * 0.22);   // the turbine's grilles
  part(hull, BOX(0.95, 0.07, 0.6), O, 0, 1.42, -1.75, 0.12); for (const x of [-0.26, 0, 0.26]) part(hull, BOX(0.2, 0.1, 0.06), M.glass, x, 1.42, -2.08); bake(hull);
  const turret = grp(root, 0, 1.55, 0.15), g1 = amMir([[0.5, -2.1], [0.95, -1.95], [1.72, -0.35], [1.76, 1.0], [1.62, 2.55]]), g2 = amMir([[0.46, -1.45], [0.8, -1.4], [1.42, -0.2], [1.45, 1.0], [1.36, 2.45]]);
  part(turret, amPrism(g1, g2, 0.02, 0.78), O); part(turret, CYL(1.1, 1.15, 0.1, 26), D, 0, 0.0, 0);
  amCupola(turret, O, 0.62, 0.78, 0.35, 0.4); amMG(turret, 0.62, 1.2, 0.05, 1.05, O); part(turret, CYL(0.36, 0.37, 0.07, 18), O, -0.6, 0.82, 0.35); amMG(turret, -0.6, 1.05, -0.05, 0.6, O);
  part(turret, BOX(0.46, 0.34, 0.62), O, 0.72, 0.93, -0.72); part(turret, BOX(0.36, 0.2, 0.02), M.glass, 0.72, 0.95, -1.04); part(turret, CYL(0.03, 0.03, 0.42, 6), St, 0, 1.0, 1.9);   // the gunner's sight, the wind sensor
  for (const s of [-1, 1]) {
    amSmoke(turret, O, s * 1.5, 0.3, -0.55, s, 6); part(turret, BOX(0.62, 0.02, 0.95), O, s * 0.44, 0.795, 1.75); for (const k of [-0.31, 0.31]) part(turret, BOX(0.02, 0.012, 0.95), D, s * 0.44 + k, 0.81, 1.75);   // the panels over the shells
    for (const y of [0.2, 0.42, 0.62]) part(turret, BOX(0.025, 0.025, 1.7), St, s * (1.86 - y * 0.32), y, 1.5); for (let i = 0; i < 4; i++) part(turret, BOX(0.025, 0.5, 0.025), St, s * 1.75, 0.41, 0.75 + i * 0.5, 0, 0, s * 0.32); for (let i = 0; i < 2; i++) part(turret, BOX(0.24, 0.34, 0.62), M.tarp, s * 1.66, 0.38, 1.12 + i * 0.75, 0, 0, s * 0.3);
    part(turret, CYL(0.008, 0.012, 2.3, 5), D, s * 1.1, 1.9, 2.2);
  }
  for (const y of [0.18, 0.4, 0.62]) part(turret, BOX(2.9, 0.025, 0.025), St, 0, y, 2.86); for (let i = 0; i < 8; i++) part(turret, BOX(0.025, 0.48, 0.025), St, -1.4 + i * 0.4, 0.4, 2.86); tubeX(turret, 0.17, 2.3, M.tarp, 0, 0.42, 2.7, 12); bake(turret);
  const gun = grp(turret, 0, 0.38, -1.9); part(gun, amPrism([[-0.42, -0.42], [0.42, -0.42], [0.46, 0.4], [-0.46, 0.4]], [[-0.3, -0.3], [0.3, -0.3], [0.44, 0.4], [-0.44, 0.4]], -0.26, 0.3), O); tubeZ(gun, 0.13, 0.4, O, 0, 0, -0.55, 16, 0.17); tubeZ(gun, 0.07, 4.9, O, 0, 0, -2.7, 16, 0.095); tubeZ(gun, 0.125, 0.75, O, 0, 0, -2.9, 16);
  for (const z of [-1.2, -1.95, -3.8]) tubeZ(gun, 0.1, 0.04, St, 0, 0, z, 14); tubeZ(gun, 0.085, 0.08, D, 0, 0, -5.1, 14); tubeZ(gun, 0.03, 0.3, D, 0.24, 0.05, -0.5, 8); bake(gun);
  const muz = mark(gun, 'muzzle', 0, 0, -5.2); return { root, turret, gun, muz, half: V3(1.82, 1.2, 3.9), cy: 1.15, eye: V3(0.62, 2.8, 0.6) };
}
// the hull that both guns share: the engine and the driver in front, the gun house behind
function amSpg(L, W, h, paint, dark, n, r, rollers) {
  const root = new THREE.Group(), hull = grp(root), e = L / 2;
  hull.add(new THREE.Mesh(profileGeo([[e - 0.15, 0.45], [e, 1.0], [-e + 0.05, 1.0], [-e, 0.9], [-e + 0.45, 0.42]], W - 1.25), paint)); hull.add(new THREE.Mesh(profileGeo([[e, 0.96], [e, h], [-e + 1.75, h], [-e, 1.02], [-e + 0.02, 0.96]], W - 0.1), paint));
  amRun(hull, W / 2 - 0.29, L - 0.25, 0.48, r, n, -e + 1.15, e - 0.95, dark, true, rollers);
  for (const s of [-1, 1]) { part(hull, BOX(0.28, 0.2, 0.09), M.light, s * (W / 2 - 0.35), 1.24, -e + 0.35); part(hull, BOX(0.34, 0.03, 0.16), dark, s * (W / 2 - 0.35), 1.36, -e + 0.35); part(hull, BOX(0.03, 0.22, L - 0.5), M.rubber, s * (W / 2 - 0.03), 0.88, 0); part(hull, BOX(0.45, 0.4, 0.03), M.rubber, s * (W / 2 - 0.29), 0.7, e + 0.02); }
  for (let i = 0; i < 7; i++) part(hull, BOX(W * 0.34, 0.03, 0.09), M.black, W * 0.2, h + 0.03, -e + 1.95 + i * 0.15);   // the engine's grille
  part(hull, CYL(0.3, 0.31, 0.07, 18), dark, -W * 0.24, h + 0.06, -e + 2.2); for (const x of [-0.18, 0, 0.18]) part(hull, BOX(0.14, 0.1, 0.06), M.glass, -W * 0.24 + x, h + 0.08, -e + 1.86);
  return { root, hull, e };
}
// ASU-85 of the airborne troops: no turret, the 85 mm gun sits in the front plate and swings 15 degrees each way, the hull does the rest
function buildASU85() {
  const root = new THREE.Group(), hull = grp(root), G = M.green, D = M.greenD, St = M.steel;
  hull.add(new THREE.Mesh(profileGeo([[2.95, 0.45], [3.05, 1.05], [-2.75, 1.05], [-3.0, 0.8], [-2.55, 0.42]], 1.85), G));                          // the hull between the tracks
  const a = amMir([[0.9, -2.95], [1.4, -2.7], [1.42, 0.75], [1.36, 0.95]]), b = amMir([[0.72, -1.55], [1.02, -1.5], [1.08, 0.45], [1.05, 0.6]]); part(hull, amPrism(a, b, 0.98, 1.98), G);   // the fighting room with its long sloping front
  hull.add(new THREE.Mesh(profileGeo([[3.05, 1.0], [2.95, 1.38], [0.7, 1.42], [0.7, 1.0]], 2.7), G));
  amRun(hull, 1.21, 5.95, 0.38, 0.33, 6, -2.0, 1.95, D, true, 0);
  for (const s of [-1, 1]) {
    part(hull, BOX(0.46, 0.035, 5.9), G, s * 1.21, 0.99, 0.02); part(hull, BOX(0.44, 0.03, 0.42), G, s * 1.21, 0.9, -3.05, -0.5); part(hull, BOX(0.44, 0.3, 0.03), M.rubber, s * 1.21, 0.8, 3.0);
    part(hull, BOX(0.2, 0.17, 0.08), M.light, s * 1.12, 1.14, -2.86); part(hull, BOX(0.28, 0.03, 0.14), St, s * 1.12, 1.26, -2.86); for (const k of [-0.13, 0.13]) part(hull, BOX(0.02, 0.24, 0.12), St, s * 1.12 + k, 1.14, -2.88);
    part(hull, BOX(0.3, 0.24, 0.95), D, s * 1.24, 1.13, 1.55); part(hull, BOX(0.3, 0.24, 0.7), D, s * 1.24, 1.13, 2.5); tubeZ(hull, 0.045, 1.9, M.wood, s * 1.34, 1.3, -0.5, 8);
    tubeX(hull, 0.24, 0.8, G, s * 0.58, 1.36, 3.22, 16); for (const k of [-0.25, 0.25]) tubeX(hull, 0.25, 0.035, St, s * 0.58 + k, 1.36, 3.22, 16);                       // the fuel drums at the back
    part(hull, BOX(0.09, 0.09, 0.2), St, s * 0.62, 0.72, -2.98); for (const z of [-0.9, 0.1]) dBar(hull, s * 1.27, 1.62, z);
  }
  for (let i = 0; i < 9; i++) part(hull, BOX(1.5, 0.03, 0.07), M.black, 0, 1.43, 1.15 + i * 0.17); part(hull, BOX(0.4, 0.14, 0.7), St, 0.95, 1.46, 1.9); for (let i = 0; i < 3; i++) part(hull, BOX(0.5, 0.025, 0.12), D, -0.55, 1.36, -2.35 + i * 0.16, -0.62);
  part(hull, CYL(0.29, 0.3, 0.07, 18), D, 0.6, 2.01, -0.95); amCupola(hull, D, 0.55, 1.98, -0.1, 0.33); part(hull, CYL(0.29, 0.3, 0.07, 18), D, -0.55, 2.01, 0.05); part(hull, BOX(0.26, 0.2, 0.32), D, -0.62, 2.06, -0.85); part(hull, BOX(0.18, 0.1, 0.02), M.glass, -0.62, 2.09, -1.02);
  for (const x of [0.44, 0.62, 0.8]) part(hull, BOX(0.14, 0.1, 0.06), M.glass, x, 1.86, -1.72); tubeZ(hull, 0.15, 0.2, D, 0.12, 2.16, -1.2, 18); tubeZ(hull, 0.13, 0.02, M.light, 0.12, 2.16, -1.31, 18); part(hull, BOX(0.05, 0.16, 0.05), St, 0.12, 2.03, -1.2);
  tubeX(hull, 0.13, 1.7, M.tarp, 0, 2.1, 0.5, 12); part(hull, CYL(0.008, 0.012, 2.1, 5), M.black, -0.9, 2.95, 0.4); bake(hull);
  const turret = grp(root, -0.28, 1.36, -2.2), ball = new THREE.SphereGeometry(0.42, 22, 16); ball.scale(1.12, 0.85, 0.8); part(turret, ball, D, 0, 0, 0); part(turret, BOX(0.62, 0.5, 0.42), G, 0, 0, 0.22); bake(turret);                       // the mantlet
  const gun = grp(turret, 0, 0, -0.2); tubeZ(gun, 0.17, 0.42, D, 0, 0, -0.28, 18, 0.27); tubeZ(gun, 0.066, 3.5, D, 0, 0, -2.1, 16, 0.09); tubeZ(gun, 0.105, 0.5, D, 0, 0, -2.75, 16); for (const z of [-0.85, -1.5]) tubeZ(gun, 0.094, 0.04, St, 0, 0, z, 14);
  tubeZ(gun, 0.12, 0.46, D, 0, 0, -3.95, 16); for (const s of [-1, 1]) for (const z of [-3.86, -4.05]) part(gun, BOX(0.02, 0.15, 0.11), M.black, s * 0.117, 0, z); tubeZ(gun, 0.044, 0.01, M.black, 0, 0, -4.185, 12); tubeZ(gun, 0.025, 0.3, M.black, 0.3, 0.04, -0.3, 8); bake(gun);
  return { root, turret, gun, muz: mark(gun, 'muzzle', 0, 0, -4.25), half: V3(1.42, 1.05, 3.1), cy: 1.05, eye: V3(-0.6, 2.35, -0.8) };
}
function buildM109() {
  const O = M.wolive, D = M.black, St = M.steel, { root, hull, e } = amSpg(6.2, 3.12, 1.78, O, O, 7, 0.3, 0);
  part(hull, BOX(1.0, 1.0, 0.05), O, 0, 1.25, e + 0.05); for (const s of [-1, 1]) { part(hull, BOX(0.5, 0.62, 0.09), St, s * 1.05, 1.1, e + 0.14, 0.12); part(hull, BOX(0.09, 0.09, 0.4), St, s * 1.05, 0.8, e + 0.1); barTo(hull, [s * 0.4, 1.2, -e + 0.6], [0, 2.1, -e + 0.75], 0.04, St); } bake(hull);   // the spades dug in for firing, the gun's travel lock
  const turret = grp(root, 0, 1.82, 0.95), a = amMir([[0.8, -1.55], [1.2, -1.4], [1.56, -0.75], [1.56, 1.9], [1.45, 2.05]]), b = amMir([[0.6, -1.15], [0.95, -1.05], [1.12, -0.6], [1.12, 1.8], [1.05, 1.9]]); part(turret, amPrism(a, b, 0.02, 1.2), O); part(turret, CYL(1.2, 1.25, 0.1, 26), D, 0, 0, 0);
  amCupola(turret, O, 0.55, 1.2, 0.25, 0.4); amMG(turret, 0.55, 1.62, 0.0, 1.05, O); part(turret, CYL(0.33, 0.34, 0.06, 18), O, -0.55, 1.23, 0.3); part(turret, BOX(0.32, 0.22, 0.36), O, -0.6, 1.3, -0.5); part(turret, BOX(0.22, 0.12, 0.02), M.glass, -0.6, 1.32, -0.69);
  part(turret, BOX(1.5, 0.8, 0.03), O, 0, 0.6, 2.02, -0.13); part(turret, BOX(0.02, 0.8, 0.04), D, 0, 0.6, 2.04, -0.13); for (const s of [-1, 1]) { part(turret, BOX(0.03, 0.75, 0.7), O, s * 1.375, 0.6, 0.55, 0, 0, s * 0.35); for (const k of [-0.36, 0.36]) part(turret, BOX(0.035, 0.75, 0.02), D, s * 1.385, 0.6, 0.55 + k, 0, 0, s * 0.35); part(turret, BOX(0.32, 0.42, 0.75), O, s * 1.6, 0.35, 1.5); dBar(turret, s * 1.25, 0.98, -0.2); }
  d2BoxPlain(turret, 0, 1.2, 1.3); part(turret, CYL(0.008, 0.012, 2.3, 5), D, -0.95, 2.3, 1.5); bake(turret);
  const gun = grp(turret, 0, 0.52, -1.35); part(gun, BOX(0.8, 0.62, 0.45), O, 0, 0, 0.08); tubeZ(gun, 0.2, 0.55, O, 0, 0, -0.4, 18, 0.25); tubeZ(gun, 0.1, 4.7, O, 0, 0, -2.8, 16, 0.14); tubeZ(gun, 0.19, 0.85, O, 0, 0, -3.35, 18); for (const z of [-2.92, -3.78]) tubeZ(gun, 0.2, 0.05, St, 0, 0, z, 16);
  part(gun, BOX(0.42, 0.26, 0.5), O, 0, 0, -5.2); tubeZ(gun, 0.15, 0.62, O, 0, 0, -5.2, 16); for (const s of [-1, 1]) part(gun, BOX(0.02, 0.16, 0.3), D, s * 0.215, 0, -5.2); tubeZ(gun, 0.078, 0.01, D, 0, 0, -5.515, 14); bake(gun);
  return { root, turret, gun, muz: mark(gun, 'muzzle', 0, 0, -5.6), half: V3(1.58, 1.5, 3.15), cy: 1.45, eye: V3(0.55, 3.55, 1.0) };
}
function d2BoxPlain(g, x, y, z) { part(g, BOX(1.5, 0.28, 0.5), M.tarp, x, y + 0.14, z); for (const k of [-0.45, 0.45]) part(g, BOX(0.04, 0.3, 0.52), M.black, x + k, y + 0.14, z); }

VSPEC.t64 = { cls: 'tank', arm: 3, hp: 1050, build: buildT64, gun: 'shell115', mg: true, maxV: 15, acc: 3.8, turn: 0.62, tr: 0.95, front: 0.55, auto: true, rel: 7, snd: 1.15 };
VSPEC.m1 = { cls: 'tank', arm: 3, hp: 1150, build: buildM1, gun: 'shell115', mg: true, maxV: 18, acc: 4.6, turn: 0.65, tr: 1.15, front: 0.52, rel: 5.8, snd: 1.45 };
VSPEC.t64.hy = 1.25; VSPEC.m1.roof = { y: 2.1, at: [[-1.0, 2.1], [1.0, 2.1], [-0.35, 2.3], [0.4, 2.3], [-1.05, 1.2]] };   // where men ride on it (exped.js)
const AM_HOW = p => ({ p, n: 1, rate: 4, reload: 11, range: 7500, spread: 13, tof: 340 });
VSPEC.asu85 = { cls: 'ifv', arm: 1, hp: 480, build: buildASU85, gun: 'how', mg: true, maxV: 14, acc: 3.6, turn: 0.75, tr: 0.5, spg: true, arc: 0.26, rel: 5.5 };
VSPEC.m109 = { cls: 'ifv', arm: 1, hp: 500, build: buildM109, gun: 'how', mg: true, how: AM_HOW('h155'), maxV: 14, acc: 3.2, turn: 0.6, tr: 0.8, spg: true, rel: 9 };
PSPEC.h155 = { v: 0, g: 9.8, size: 3.8, r: 18, dmg: 1000, kind: 'blast', life: 45, trail: 0, mesh: () => shellMesh(0.078, 0.68) };
TK_N.t64 = [14, 8, 10, 4, 6]; TK_N.asu85 = [16, 9, 20]; TK_N.m109 = [24, 6]; TK_N.m1 = [22, 14, 15, 4];
D2_NUM.t64 = ['turret', 1.6, 0.4, 0.28, 3, D2_W]; D2_NUM.m1 = ['hull', 0.92, 0.6, 0.24, 3, D2_K]; D2_NUM.asu85 = ['hull', 1.6, -0.35, 0.26, 3, D2_W]; D2_NUM.m109 = ['hull', 1.4, 0.4, 0.26, 3, D2_K];
// the turret's own zero is put at the ground: the dust of the paint is counted from there
for (const t of ['t64', 'm1', 'asu85', 'm109']) { const f = VSPEC[t].build; VSPEC[t].build = () => { const m = f(), T = m.turret; for (const o of T.children) if (o.isMesh) o.geometry.translate(0, 1.3, 0); T.position.y -= 1.3; m.gun.position.y += 1.3; m.aimGun = true; try { return detApply(t, m); } catch (e) { console.error('detail ' + t, e); return m; } }; }
{ const S = VEH_CHOICE.sov, J = VEH_CHOICE.muj; S.splice(S.indexOf('t62') + 1, 0, 't64'); J.splice(J.indexOf('m60') + 1, 0, 'm1'); S.splice(S.indexOf('grad') + 1, 0, 'asu85'); J.splice(J.indexOf('mlrs') + 1, 0, 'm109'); }
Object.assign(NUKE_STR.ru, { veh_t64: 'танк Т-64', veh_m1: 'танк M1 «Абрамс»', veh_asu85: 'САУ АСУ-85', veh_m109: 'САУ M109' });
Object.assign(NUKE_STR.uk, { veh_t64: 'танк Т-64', veh_m1: 'танк M1 «Абрамс»', veh_asu85: 'САУ АСУ-85', veh_m109: 'САУ M109' });
Object.assign(NUKE_STR.en, { veh_t64: 'T-64 tank', veh_m1: 'M1 Abrams tank', veh_asu85: 'ASU-85 assault gun', veh_m109: 'M109 howitzer' });

// about one tank in three of the armies is the newer one
const amMix = t => t === 't62' && Math.random() < 0.35 ? 't64' : t === 'm60' && Math.random() < 0.35 ? 'm1' : t === 'grad' && Math.random() < TOS.mix ? 'tos1' : t;
// a self-propelled gun kicks harder than a towed one
const _amStep = artyStep; artyStep = function (u, dt) {
  const n = u.salvo; _amStep(u, dt); if (!u.S.spg || !(n > u.salvo)) return; const o = muzzleWorld(u); u.recoil = 1; SND.cannon(o); flashLight(o, 34, 34, 0.09); if (u.player) CAM.shake = Math.max(CAM.shake, 0.6);
};
// ---- the self-propelled guns ----
Object.assign(PSPEC, {
  tk_hhe: { v: 655, g: 9.8, size: 3.9, r: 18, dmg: 1000, bl: 900, kind: 'blast', life: 6, trail: 0, tk: 1, mesh: tkMesh(0.076, 0.5, 0x5a5f3e, 0.22) },
  tk_hheat: { v: 676, g: 9.8, size: 2.9, r: 7, dmg: 1500, bl: 520, kind: 'heat', life: 5, trail: 0, tk: 1, mesh: tkMesh(0.07, 0.45, 0x4a5238, 0.26) },
  tk_aap: { v: 1005, g: 9.8, size: 1.1, r: 2.5, dmg: 600, bl: 60, kind: 'ap', life: 4, trail: 0, tk: 1, thru: 1, mesh: tkMesh(0.04, 0.3, 0x55585c, 0.12) },
  tk_aheat: { v: 925, g: 9.8, size: 2.1, r: 5, dmg: 900, bl: 320, kind: 'heat', life: 4, trail: 0, tk: 1, mesh: tkMesh(0.04, 0.3, 0x4a5238, 0.18, true) },
  tk_ahe: { v: 795, g: 9.8, size: 2.8, r: 11, dmg: 560, bl: 520, kind: 'blast', life: 5, trail: 0, tk: 1, mesh: tkMesh(0.042, 0.3, 0x5a5f3e, 0.14) },
  tk_cobra: { v: 400, g: 0, size: 2.5, r: 5, dmg: 1500, bl: 420, kind: 'heat', life: 11, trail: 1, tk: 1, guided: 'los', mesh: tkMesh(0.06, 0.9, 0x4a5238, 0.2, true) },
});
PHP.tk_cobra = 40;   // it can be shot down like the other missiles
TK_TX.hhe = [{ ru: 'Осколочно-фугасный', uk: 'Осколково-фугасний', en: 'High explosive' }, { ru: 'накрывает 18 метров', uk: 'накриває 18 метрів', en: 'covers 18 metres' }]; TK_TX.hheat = [{ ru: 'Кумулятивный', uk: 'Кумулятивний', en: 'HEAT' }, { ru: 'против танков', uk: 'проти танків', en: 'against tanks' }];
TK_TX.cobra = [{ ru: 'Ракета «Кобра»', uk: 'Ракета «Кобра»', en: 'Cobra missile' }, { ru: 'держи прицел на цели до попадания', uk: 'тримай приціл на цілі до влучання', en: 'keep the sight on the target until it hits' }];
TK_TX.aap = [{ ru: 'Бронебойный', uk: 'Бронебійний', en: 'Armour-piercing' }, { ru: 'против танков, бей в борт', uk: 'проти танків, бий у борт', en: 'against tanks, hit the side' }]; TK_TX.aheat = TK_TX.heat; TK_TX.ahe = TK_TX.he; TK_S.aap = { ru: 'Броня', uk: 'Броня', en: 'AP' }; TK_S.aheat = TK_S.heat; TK_S.ahe = TK_S.he;
TK_S.hhe = TK_S.he; TK_S.hheat = TK_S.heat; TK_S.cobra = { ru: '«Кобра»', uk: '«Кобра»', en: 'Cobra' };
const amHow = (u, f) => { const a = u.S.arty; u.S.arty = u.S.how; try { return f(); } finally { u.S.arty = a; } };
const _amVeh = addVeh; addVeh = function (type, ...a) { const u = _amVeh(type, ...a); if (u.S.spg) u.S = Object.assign({}, u.S); return u; };   // its own copy: the map sight is switched for one machine
const _amUpd = updateVeh; updateVeh = function (u, dt) {
  if (u.S.spg && u.S.arty && !(u === PL.veh && PL.artyMap)) u.S.arty = null;   // the map is closed: straight fire again
  _amUpd(u, dt); if (!u.S.spg || !u.alive || u.S.arty || u.mirror || u.remote) return;
  if (!u.S.how) return; if (u.salvo > 0) amHow(u, () => artyStep(u, dt)); else if (!u.player && u.crew && !u.ai.target && Math.abs(u.speed) < 0.7) amHow(u, () => artyAI(u, dt));
};
const _amKey = playerKey; playerKey = function (code) { const u = PL.veh; if (code === 'KeyM' && GAME.state === 'play' && u && u.S.how && !PL.ride && !PL.artyMap) u.S.arty = u.S.how; return _amKey(code); };
const _amStart = startMission; startMission = function (def, side, L) {   // the army sends them like its other machines
  _amStart(def, side, L); if (MP.client || !MISSION || !MISSION.slots) return;
  for (const s of ['sov', 'muj']) for (let i = 0; i < (def.war ? 2 : 1); i++) MISSION.slots[s].push({ type: s === 'sov' ? 'asu85' : 'm109', kind: 'veh', u: null, t: 12 + i * 25 });
};
const _amChoose = tkChoose; tkChoose = function (u) {
  const T = u.ai && u.ai.target, veh = T && T.alive && T.kind !== 'man'; if (u.S.arc) return !veh ? 2 : isAir(T) ? 1 : T.arm > 1 ? Math.random() < 0.5 ? 0 : 1 : T.arm > 0 ? 0 : 2; if (u.S.spg) return veh && !isAir(T) && T.arm > 0 ? 1 : 0;
  if (u.type === 't64' && veh && !((u.cobT || 0) > (GAME.t || 0)) && (isAir(T) || T.arm > 1 && T.pos.distanceTo(u.pos) > 350)) { u.cobT = (GAME.t || 0) + 45; return 4; } return _amChoose(u);
};

// ---- no turret: the crew stops for a target and turns the hull; after a while it drives on, or it would never get anywhere ----
function amArc(u, dt) {
  const A = u.ai, T = A.target && A.target.alive ? A.target : null; if (!T) { A.arcT = 0; return null; } if ((A.arcT = (A.arcT || 0) + dt) > 14) { if (A.arcT > 20) A.arcT = 0; return null; }
  const e = wrapA(Math.atan2(-(T.pos.x - u.pos.x), -(T.pos.z - u.pos.z)) - u.yaw); return Math.abs(e) < u.S.arc * 0.6 ? 0 : clamp(-e * 2.5, -1, 1);
}
const _amFire = vehFire; vehFire = function (u, which = 'main') {   // the player's gun is against its stop
  if (u.player && which === 'main' && u.arcOff > 0.03 && (GAME.t || 0) > (u.arcSay || 0)) { u.arcSay = (GAME.t || 0) + 4; HUD.msg(Lx({ ru: 'Пушка до упора: поверни корпус (A D)', uk: 'Гармата до упору: поверни корпус (A D)', en: 'The gun is at its stop: turn the hull (A D)' })); } return _amFire(u, which);
};

// ---- the Cobra: it follows the crosshair of the man who fired it ----
function amGuide(p, u) {
  const T = !u.player && u.ai && u.ai.target, last = V3().copy(p.pos).addScaledVector(p.vel, 10); p.player = u === PL.veh;
  p.aim = () => { if (u.alive) { if (T) { if (T.alive) unitCenter(T, last); } else if (u === PL.veh && PL.body.alive) last.copy(vehAimPoint()); } return last; };
}

// ---- the laser: the range in the sight, and a beam into the eye of a missile ----
for (const t of ['t64', 'm1']) { VSPEC[t].rf = true; JAM_VEH.add(t); }
const AML = { t: 0, el: document.createElement('div'), txt: '', beams: [], mat: new THREE.MeshBasicMaterial({ color: 0xff3018, transparent: true, opacity: 0.8, depthWrite: false }), geo: null };
AML.el.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(56px,-58px);display:none;font:700 18px Consolas,monospace;color:#ff5a3c;text-shadow:0 0 4px #000,0 0 2px #000;white-space:nowrap;pointer-events:none'; $('hud').appendChild(AML.el);
function amRange(dt) {
  const u = PL.veh, on = !!(u && u.S.rf && u.alive && GAME.state === 'play' && MOUSE.r && !PL.ride && !PL.fiber); AML.el.style.display = on ? 'block' : 'none'; if (!on || (AML.t -= dt) > 0) return; AML.t = 0.2;
  const d = vehAimPoint().distanceTo(camera.position); AML.d = d < 1490 ? Math.round(d / 5) * 5 : 0; AML.el.textContent = Lx({ ru: 'ЛАЗЕР ', uk: 'ЛАЗЕР ', en: 'LASER ' }) + (AML.d ? AML.d + ' ' + tr('u_m') : '- - - -');
}
function amBeams() {
  let n = 0; for (const u of UNITS) {
    if (!(u.jamT > 0) || !u.S.rf || !u.alive || !u.jamG) continue; let b = null, bd = JAM.R;
    for (const p of PROJ) { if (!p.S.guided && !p.rep || p.owner && p.owner.side === u.side) continue; const d = p.pos.distanceTo(u.pos); if (d < bd && (p.blind && p.blind.t < 1.2 || jamRep(p, u)) && jamSees(u, p)) { b = p; bd = d; } } if (!b) continue;
    let m = AML.beams[n]; if (!m) { AML.geo = AML.geo || new THREE.CylinderGeometry(0.06, 0.06, 1, 6, 1, true).rotateX(Math.PI / 2); m = AML.beams[n] = new THREE.Mesh(AML.geo, AML.mat); m.frustumCulled = false; } n++;
    if (m.parent !== scene) scene.add(m); const o = u.jamG[0].getWorldPosition(_v1); m.position.copy(o).add(b.pos).multiplyScalar(0.5); m.lookAt(b.pos); m.scale.set(1, 1, o.distanceTo(b.pos)); m.visible = true;
  }
  for (let i = n; i < AML.beams.length; i++) AML.beams[i].visible = false;
}
const _amSonic = updateSonic; updateSonic = function (dt) { _amSonic(dt); amRange(dt); amBeams(); };

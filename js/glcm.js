'use strict';
// ======================= GROUND-LAUNCHED CRUISE MISSILES =======================
// The Soviet RK-55 "Relief" on an eight-wheeled MAZ with six missiles and the American BGM-109G "Gryphon" with four, here with ordinary
// warheads. They are aimed like the D-30: M opens the map, LMB sends a missile to the point, up to 15 km away. The machine has to stand
// still; the container rises, a booster throws the missile out, then it spreads its wings and flies to the target 45 metres above the ground.
const GLC = { up: 0.62, L: [], boost: 2.6, v: 240 };
const glNk = u => !!(u && u.S && u.S.arty && u.S.arty.nuke), glCh = u => MISSION && MISSION.nk ? MISSION.nk.ch[u.side] >= 1 : false;
const glIs = u => !!(u && u.S && u.S.arty && u.S.arty.cruise);

// ---- the missiles ----
function glMesh(us) {
  const g = new THREE.Group(), b = grp(g), w = grp(g), k = grp(g), m = smat(us ? 0xa9aca4 : 0x8b9288, 0.6), d = smat(0x4c514e, 0.7), e = smat(0x262826, 0.6), r = 0.26;
  part(b, hullGeo(-3.1, 6.1, t => { const n = clamp(t / 0.13, 0, 1), q = clamp((t - 0.84) / 0.16, 0, 1), a = Math.max(0.02, r * Math.sqrt(1 - (1 - n) ** 2) * (1 - 0.35 * q)); return [a, a, 0]; }, 30, 22), m);
  for (const z of [-1.9, -0.7, 0.9, 2.0]) tubeZ(b, r + 0.004, 0.03, d, 0, 0, z, 22); part(b, BOX(0.2, 0.06, 1.9), d, 0, r, 0.1);   // seams and the cable duct
  part(w, BOX(0.3, 0.26, 0.55), d, 0, -r - 0.08, 1.55); part(w, BOX(0.24, 0.18, 0.02), e, 0, -r - 0.09, 1.27);   // the air intake drops out
  for (const s of [-1, 1]) part(w, wingGeo([[0, -0.25], [s * 1.35, -0.12], [s * 1.35, 0.14], [0, 0.22]], 0.045), m, 0, 0.02, 0);
  for (let i = 0; i < 4; i++) { const f = part(w, finGeo([[0.12, 2.35], [0.62, 2.55], [0.62, 2.8], [0.12, 2.9]], 0.03), m, 0, 0, 0); f.rotation.z = Math.PI / 4 + i * Math.PI / 2; }
  tubeZ(k, r - 0.01, 0.95, d, 0, 0, 3.45, 20); tubeZ(k, 0.17, 0.16, e, 0, 0, 3.98, 16);   // the booster
  for (const q of [b, w, k]) bake(q); w.visible = false; g.userData.gl = { w, k }; return g;
}
for (const [t, us] of [['glc_s', false], ['glc_u', true]]) { PSPEC[t] = { v: GLC.v, g: 0, size: 10, r: 45, dmg: 2600, kind: 'blast', life: 115, trail: 1, guided: 'cruise', mesh: () => glMesh(us) }; PHP[t] = 200; }

// ---- the machines ----
function glRig(root, m, G, D, pivot, jacks) {   // rams that push the container up and jacks that take the weight
  const rams = []; for (const s of [-1, 1]) { const a = grp(root); tubeZ(a, 0.11, 1, D, 0, 0, -0.5, 12); tubeZ(a, 0.075, 1.0, M.silver, 0, 0, -0.95, 12); rams.push({ g: a, s }); } m.rams = rams; m.jacks = [];
  for (const [x, z] of jacks) { const j = grp(root, x, 0.95, z); part(j, CYL(0.075, 0.075, 0.75, 12), M.silver, 0, -0.2, 0); part(j, CYL(0.26, 0.3, 0.07, 16), D, 0, -0.58, 0); bake(j); m.jacks.push(j); tubeBox(root.children[0], x, z, G); }
}
function tubeBox(h, x, z, G) { part(h, CYL(0.13, 0.13, 0.7, 14), G, x, 1.05, z); part(h, BOX(Math.abs(x) * 0.7, 0.16, 0.2), G, x * 0.7, 1.1, z); }
function glBox(gun, cols, rows, w, h, len, G, D) {   // canisters lying side by side, ribs, a cap on every mouth
  const T = [], caps = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = (c - (cols - 1) / 2) * w, y = 0.18 + h / 2 + r * h; T.push([x, y]); part(gun, BOX(w - 0.03, h - 0.03, len), G, x, y, -len / 2); part(gun, BOX(w - 0.16, h - 0.16, 0.02), M.black, x, y, -len - 0.005);
    const n = grp(gun, x, y, -len - 0.03); part(n, BOX(w - 0.05, h - 0.05, 0.05), D, 0, 0, 0); part(n, CYL(0.24, 0.24, 0.04, 20), G, 0, 0, -0.03, Math.PI / 2); for (const a of [-1, 1]) for (const b of [-1, 1]) part(n, CYL(0.02, 0.02, 0.03, 8), M.steel, a * (w / 2 - 0.08), b * (h / 2 - 0.08), -0.035, Math.PI / 2); caps.push(n);
    part(gun, BOX(w - 0.05, h - 0.05, 0.05), D, x, y, 0.03);
  }
  const W = cols * w, H = rows * h; for (let i = 0; i < 6; i++) { const z = -0.35 - i * (len - 0.7) / 5; part(gun, BOX(W + 0.08, 0.09, 0.12), D, 0, 0.2, z); part(gun, BOX(W + 0.08, 0.07, 0.12), D, 0, 0.18 + H, z); for (const s of [-1, 1]) part(gun, BOX(0.07, H, 0.12), D, s * (W / 2 + 0.01), 0.18 + H / 2, z); }
  for (const s of [-1, 1]) { part(gun, BOX(0.16, 0.2, len - 0.3), D, s * (W / 2 - 0.25), 0.08, -len / 2); part(gun, BOX(0.03, 0.18, 0.7), M.steel, s * (W / 2 + 0.05), 0.18 + H * 0.5, -len * 0.4); }
  return { T, caps };
}
function glDone(root, gun, B, X) { const m = Object.assign({ root, gun, tubes: B.T, caps: B.caps, muz: mark(gun, 'muzzle', B.T[0][0], B.T[0][1], -X.len - 0.4) }, X); return m; }
function buildRK55() {
  const root = new THREE.Group(), b = grp(root), G = M.green, D = M.greenD, K = M.black, S = M.steel, m = {};
  for (const s of [-1, 1]) part(b, BOX(0.16, 0.34, 11.6), K, s * 0.5, 1.12, -0.15); for (let i = 0; i < 9; i++) part(b, BOX(1.0, 0.2, 0.12), K, 0, 1.12, -5.4 + i * 1.32);
  for (const s of [-1, 1]) {   // two narrow cabs, the radiator and the engine between them
    b.add(new THREE.Mesh(profileGeo([[-4.15, 1.15], [-4.15, 2.72], [-5.35, 2.72], [-6.1, 2.02], [-6.3, 1.9], [-6.3, 1.15]], 1.06), G)); b.children[b.children.length - 1].position.x = s * 0.99;
    part(b, BOX(0.9, 0.94, 0.03), M.glass, s * 0.99, 2.39, -5.76, 0.82); part(b, BOX(0.05, 0.98, 0.05), G, s * 0.99, 2.4, -5.775, 0.82); for (const x of [-0.47, 0.47]) part(b, BOX(0.06, 0.98, 0.05), G, s * 0.99 + x, 2.4, -5.775, 0.82);
    part(b, BOX(0.025, 0.55, 0.85), M.glass, s * 1.525, 2.35, -4.72); part(b, BOX(0.03, 0.05, 1.0), D, s * 1.53, 2.05, -4.72); for (const z of [-5.2, -4.24]) part(b, BOX(0.03, 1.35, 0.03), D, s * 1.53, 1.95, z); part(b, BOX(0.05, 0.05, 0.18), S, s * 1.545, 1.95, -4.42);
    tubeZ(b, 0.15, 0.1, D, s * 1.12, 1.5, -6.33, 18); part(b, CYL(0.12, 0.12, 0.03, 18), M.light, s * 1.12, 1.5, -6.39, Math.PI / 2); part(b, BOX(0.18, 0.1, 0.05), M.light, s * 1.12, 1.76, -6.3); tubeZ(b, 0.08, 0.08, D, s * 0.72, 1.36, -6.33, 12);
    barTo(b, [s * 1.5, 2.6, -5.35], [s * 1.78, 2.5, -5.55], 0.018, S); part(b, BOX(0.2, 0.36, 0.05), K, s * 1.82, 2.36, -5.57); part(b, CYL(0.2, 0.2, 0.07, 18), D, s * 0.99, 2.75, -4.6); 
    part(b, BOX(0.4, 0.05, 0.3), K, s * 1.3, 0.78, -4.05); part(b, BOX(0.4, 0.05, 0.3), K, s * 1.3, 1.1, -4.05);
    for (const [z0, z1] of [[-5.75, -1.5], [0.55, 4.85]]) { part(b, BOX(0.7, 0.06, z1 - z0), D, s * 1.2, 1.66, (z0 + z1) / 2); part(b, BOX(0.03, 0.14, z1 - z0), D, s * 1.54, 1.61, (z0 + z1) / 2); }   // mudguards
    part(b, BOX(0.62, 0.6, 1.75), G, s * 1.18, 1.2, -0.5); for (const z of [-0.95, -0.05]) { part(b, BOX(0.03, 0.5, 0.8), D, s * 1.5, 1.2, z); part(b, BOX(0.05, 0.05, 0.14), S, s * 1.52, 1.22, z); }   // lockers between the axles
    for (const z of [-4.75, -2.55, 1.65, 3.85]) { barTo(b, [s * 0.5, 0.95, z], [s * 1.0, 0.75, z], 0.09, K); tubeX(b, 0.2, 0.3, K, s * 0.72, 0.8, z, 12); }
    part(b, BOX(0.22, 0.12, 0.06), DET.red, s * 1.3, 1.3, 5.72); part(b, BOX(0.4, 0.5, 0.03), M.rubber, s * 1.2, 0.95, 5.1);
  }
  part(b, BOX(0.86, 0.95, 1.9), D, 0, 1.75, -5.2); part(b, BOX(0.8, 0.75, 0.05), K, 0, 1.72, -6.17); for (let i = 0; i < 9; i++) part(b, BOX(0.8, 0.035, 0.05), G, 0, 1.4 + i * 0.08, -6.21);
  part(b, BOX(3.0, 0.26, 0.16), G, 0, 1.12, -6.38); for (const s of [-1, 1]) part(b, new THREE.TorusGeometry(0.1, 0.026, 8, 16), S, s * 0.55, 1.05, -6.5);
  part(b, BOX(1.5, 0.75, 0.55), D, 0, 1.75, -3.85); for (let i = 0; i < 7; i++) part(b, BOX(1.4, 0.03, 0.02), K, 0, 1.48 + i * 0.09, -4.13); tubeX(b, 0.13, 1.3, S, 0, 2.2, -3.85, 14);   // the cooler behind the cabs, the muffler
  part(b, BOX(2.2, 0.12, 9.3), D, 0, 1.52, 1.1); part(b, BOX(2.6, 0.3, 0.25), D, 0, 1.45, 5.5); part(b, BOX(2.9, 0.12, 0.1), G, 0, 1.0, 5.75);
  part(b, BOX(2.3, 0.1, 0.18), D, 0, 1.64, -2.9); for (const s of [-1, 1]) part(b, BOX(0.18, 0.55, 0.4), G, s * 0.95, 1.75, 5.45);
  tubeX(b, 0.42, 0.4, M.rubber, 0.0, 2.1, -4.35, 20); glRig(root, m, G, D, 0, [[-1.35, -1.55], [1.35, -1.55], [-1.35, 5.1], [1.35, 5.1]]);
  wheels(b, [-1, 1].flatMap(s => [-4.75, -2.55, 1.65, 3.85].map(z => [s * 1.22, 0.76, z])), 0.76, 0.56, M.rubber, D); bake(b);
  const gun = grp(root, 0, 1.75, 5.45), B = glBox(gun, 3, 2, 0.76, 0.72, 8.3, G, D); for (const c of B.caps) bake(c); bakeKeep(gun, B.caps);
  return Object.assign(m, glDone(root, gun, B, { len: 8.3, half: V3(1.6, 1.75, 6.4), cy: 1.75, eye: V3(-0.98, 2.42, -5.2), ram: [[0.78, 1.45, 0.6], [0.78, 0.05, -5.4]] }));
}
function buildGryphon() {
  const root = new THREE.Group(), b = grp(root), G = M.wolive, D = M.greenD, K = M.black, S = M.steel, m = {};
  for (const s of [-1, 1]) { part(b, BOX(0.14, 0.32, 5.4), K, s * 0.45, 1.05, -3.7); part(b, BOX(0.16, 0.36, 8.6), G, s * 0.62, 1.42, 1.6); } for (let i = 0; i < 8; i++) part(b, BOX(1.24, 0.2, 0.12), G, 0, 1.42, -2.5 + i * 1.15);
  // the tractor: a square cab over the engine, spare wheel and lockers behind it
  b.add(new THREE.Mesh(profileGeo([[-4.45, 1.2], [-4.45, 3.0], [-6.25, 3.0], [-6.4, 2.12], [-6.42, 1.2]], 2.44), G)); part(b, BOX(2.2, 0.74, 0.03), M.glass, 0, 2.52, -6.345, -0.17); for (const x of [-1.13, 0, 1.13]) part(b, BOX(0.06, 0.8, 0.06), G, x, 2.52, -6.36, -0.17);
  part(b, BOX(1.9, 0.5, 0.04), K, 0, 1.68, -6.44); for (let i = 0; i < 6; i++) part(b, BOX(1.9, 0.03, 0.05), G, 0, 1.47 + i * 0.085, -6.46); part(b, BOX(2.46, 0.34, 0.2), G, 0, 1.0, -6.48); part(b, CYL(0.32, 0.32, 0.08, 20), G, -0.55, 3.04, -5.2); tubeX(b, 0.6, 0.42, M.rubber, 0.35, 2.05, -4.1, 22); tubeX(b, 0.32, 0.44, G, 0.35, 2.05, -4.1, 14); part(b, BOX(0.7, 0.9, 0.55), G, -0.75, 1.85, -4.1);
  for (const s of [-1, 1]) {
    part(b, BOX(0.025, 0.62, 0.95), M.glass, s * 1.225, 2.5, -5.55); for (const z of [-6.06, -5.0]) part(b, BOX(0.03, 1.6, 0.03), K, s * 1.23, 2.05, z); part(b, BOX(0.05, 0.05, 0.18), S, s * 1.245, 2.02, -5.15); part(b, BOX(0.03, 0.05, 1.1), K, s * 1.23, 2.15, -5.55);
    tubeZ(b, 0.13, 0.08, K, s * 1.0, 1.06, -6.56, 16); part(b, CYL(0.105, 0.105, 0.03, 16), M.light, s * 1.0, 1.06, -6.61, Math.PI / 2); barTo(b, [s * 1.2, 2.85, -6.2], [s * 1.5, 2.75, -6.35], 0.018, S); part(b, BOX(0.18, 0.42, 0.05), K, s * 1.53, 2.55, -6.36);
    part(b, BOX(0.5, 0.05, 2.9), G, s * 1.03, 1.62, -3.35); part(b, BOX(0.5, 0.06, 3.0), G, s * 1.0, 1.66, 4.2); part(b, BOX(0.35, 0.05, 0.3), K, s * 1.1, 0.75, -5.2); part(b, BOX(0.5, 0.5, 1.7), G, s * 0.98, 1.2, 0.35); for (const z of [-0.05, 0.75]) part(b, BOX(0.03, 0.42, 0.7), D, s * 1.235, 1.2, z);
    part(b, BOX(0.2, 0.12, 0.05), DET.red, s * 1.05, 1.3, 5.95); part(b, BOX(0.45, 0.45, 0.03), M.rubber, s * 1.0, 0.85, 5.7);
  }
  for (const z of [-5.35, -3.9, -2.6, 3.55, 4.95]) { tubeX(b, 0.09, 1.9, K, 0, 0.62, z, 8); part(b, new THREE.SphereGeometry(0.22, 12, 10), K, 0, 0.64, z); }
  part(b, BOX(2.3, 0.1, 8.5), G, 0, 1.63, 1.6); part(b, BOX(2.4, 0.26, 0.2), G, 0, 1.4, 5.85); part(b, BOX(2.0, 0.55, 0.8), G, 0, 1.95, -3.05); for (const s of [-1, 1]) part(b, BOX(0.18, 0.5, 0.4), G, s * 0.95, 1.85, 5.6);
  tubeZ(b, 0.09, 0.9, S, 1.0, 1.1, -4.4, 10); glRig(root, m, G, D, 0, [[-1.1, -1.1], [1.1, -1.1], [-1.1, 2.6], [1.1, 2.6]]);
  wheels(b, [-1, 1].flatMap(s => [-5.35, -3.9, -2.6, 3.55, 4.95].map(z => [s * 1.0, 0.62, z])), 0.62, 0.42, M.rubber, G); bake(b);
  const gun = grp(root, 0, 1.75, 5.6), B = glBox(gun, 2, 2, 1.06, 0.82, 7.9, G, D); for (const c of B.caps) bake(c); bakeKeep(gun, B.caps);
  return Object.assign(m, glDone(root, gun, B, { len: 7.9, half: V3(1.35, 1.75, 6.5), cy: 1.75, eye: V3(-0.55, 2.55, -5.6), ram: [[0.72, 1.5, 0.7], [0.72, 0.05, -5.0]] }));
}
function bakeKeep(gun, keep) { for (const c of keep) gun.remove(c); bake(gun); for (const c of keep) gun.add(c); }
const GL_A = (p, n) => ({ p, n: 1, rate: 1, reload: 9, range: 15000, min: 700, spread: 4, cruise: 1, mag: n, full: 60 });
VSPEC.rk55 = { cls: 'truck', arm: 0, hp: 320, build: buildRK55, gun: 'arty', arty: GL_A('glc_s', 6), maxV: 15, acc: 2.2, turn: 0.38, tr: 0.9 };
VSPEC.bgm109 = { cls: 'truck', arm: 0, hp: 300, build: buildGryphon, gun: 'arty', arty: GL_A('glc_u', 4), maxV: 16, acc: 2.4, turn: 0.38, tr: 0.9 };
for (const t of ['rk55', 'bgm109']) { const f = VSPEC[t].build; VSPEC[t].build = () => { const m = f(); try { return detApply(t, m); } catch (e) { console.error('detail ' + t, e); return m; } }; }
if (typeof ENG !== 'undefined') { ENG.rk55 = ENG.grad || ENG.zil; ENG.bgm109 = ENG.m35 || ENG.zil; }
D2_NUM.rk55 = ['hull', 1.45, -4.72, 0.26, 3, D2_W]; D2_NUM.bgm109 = ['hull', 1.7, -5.55, 0.24, 3, D2_K];
{ const A = VEH_CHOICE.sov, B = VEH_CHOICE.muj; A.splice(A.indexOf('grad') + 1, 0, 'rk55'); B.splice(B.indexOf('mlrs') + 1, 0, 'bgm109'); }
const _glStart = startMission; startMission = function (def, side, L) {   // one for each army of the big war
  _glStart(def, side, L); if (MP.client || !MISSION || !MISSION.slots || !def.war) return; MISSION.slots.sov.push({ type: 'rk55', kind: 'veh', u: null, t: 45 }); MISSION.slots.muj.push({ type: 'bgm109', kind: 'veh', u: null, t: 55 });
};

// ---- the shot ----
const glSay = (u, k) => { if (u === PL.veh) HUD.msg(tr(k).replace('%', u.S.arty.min)); };
{ const f = artyFire; artyFire = function (u, T) {
  if (!glIs(u)) return f(u, T); if (glNk(u) && !glCh(u)) { glSay(u, 'nkNone'); return false; } const A = u.S.arty, d = Math.hypot(T.x - u.pos.x, T.z - u.pos.z); if (d > A.range || u.reload > 0 || u.salvo > 0) return false;
  if (d < A.min) { glSay(u, 'glNear'); return false; } if (Math.abs(u.speed || 0) > 0.8) { glSay(u, 'glStop'); return false; }
  u.salvo = 1; u.salvoT = 0.5; u.glH = 14; u.salvoAt = V3().copy(T); u.artyShots = (u.artyShots || 0) + 1; return true;
}; }
{ const f = artyStep; artyStep = function (u, dt) {
  if (!glIs(u)) return f(u, dt); if (!(u.salvo > 0) || !u.alive) return; u.speed = 0; if (u.vel) u.vel.set(0, 0, 0); if ((u.glUp || 0) < 0.98 || (u.salvoT -= dt) > 0) return;
  if (glNk(u) && !glCh(u)) { u.salvo = 0; glSay(u, 'nkNone'); return; }   // someone else has used the warhead meanwhile
  const A = u.S.arty, m = u.m, T = u.salvoAt, i = A.mag - (u.glN ?? A.mag), q = m.tubes[i % m.tubes.length]; u.salvo = 0; u.glN = (u.glN ?? A.mag) - 1; u.reload = u.glN > 0 ? A.reload : A.full; u.recoil = 0.5;
  m.muz.position.set(q[0], q[1], -m.len - 0.6); u.root.updateMatrixWorld(true); const o = muzzleWorld(u), d = muzzleDir(u), x = T.x + rand(-1, 1) * A.spread, z = T.z + rand(-1, 1) * A.spread;
  GLC.to = V3(x, heightAt(x, z), z); const p = launch(A.p, o, V3().copy(d).multiplyScalar(26), u); p.glT = GLC.to; GLC.to = null; p.glD = V3().copy(d); if (u === PL.veh || u.player) GLC.L.push({ p, T: p.glT, me: u === PL.veh });
  muzzleFx(o, d, true); SND.shot(o, 'big'); if (u === PL.veh) CAM.shake = Math.max(CAM.shake, 0.7);
  const bx = u.pos.x - d.x * 3, bz = u.pos.z - d.z * 3, by = u.pos.y + 1; for (let k = 0; k < 26; k++) { const s = rand(-1, 1), c = rand(3, 11); SMOKE.add(o.x - d.x * 9 + rand(-1, 1), by + rand(0, 1.2), o.z - d.z * 9 + rand(-1, 1), -d.x * c + d.z * s * 5, rand(0.3, 2.2), -d.z * c - d.x * s * 5, rand(3, 7), 0.9, 5.5, 0xcfc8ba, 0xe0dace, 0.8, 0, 1.1, -0.06); }
}; }
function glTick(u, dt) {
  const A = u.S.arty, m = u.m; if (!m.gun || !m.caps) return; if (u.glN === undefined) u.glN = A.mag; if (u.glN <= 0 && u.reload <= 0) u.glN = A.mag;
  if (!u.mirror && !u.remote) {
    u.glH = Math.max(0, (u.glH || 0) - dt); if (Math.abs(u.speed || 0) > 0.8) u.glH = 0; const on = u.alive && (u.salvo > 0 || u.glH > 0 || u === PL.veh && PL.artyMap && Math.abs(u.speed || 0) < 0.4 && u.glN > 0);
    u.glUp = clamp((u.glUp || 0) + (on ? dt / 3.2 : -dt / 4), 0, 1); m.gun.rotation.x = GLC.up * smooth(0, 1, u.glUp);
  } else u.glUp = clamp(m.gun.rotation.x / GLC.up, 0, 1);
  for (let i = 0; i < m.caps.length; i++) m.caps[i].visible = i >= A.mag - u.glN || u.glN <= 0 && u.reload < 8; const k = smooth(0, 0.35, u.glUp); for (const j of m.jacks) j.position.y = 0.95 + 0.3 * (1 - k) - 0.33 * k;
  if (m.glW !== u.glUp) { m.glW = u.glUp; const a = m.gun.rotation.x, [f, t] = m.ram, ty = m.gun.position.y + t[1] * Math.cos(a) - t[2] * Math.sin(a), tz = m.gun.position.z + t[1] * Math.sin(a) + t[2] * Math.cos(a), dy = ty - f[1], dz = tz - f[2], L = Math.hypot(dy, dz); for (const r of m.rams) { r.g.position.set(r.s * f[0], f[1], f[2]); r.g.rotation.set(Math.atan2(dy, -dz), 0, 0); r.g.scale.set(1, 1, L / 1.45); } }
}
{ const f = updateVeh; updateVeh = function (u, dt) { f(u, dt); if (glIs(u)) glTick(u, dt); }; }
{ const f = artyAI; artyAI = function (u, dt) {   // the computer spends one on a crowd or a battery, never close to its own men
  if (!glIs(u)) return f(u, dt); if (glNk(u)) return; const A = u.ai, S = u.S.arty; if (!u.crew || u.reload > 0 || u.salvo > 0 || (A.at = (A.at ?? rand(30, 80)) - dt) > 0) return; A.at = rand(9, 15); let best = null, bs = 4;
  const E = UNITS.filter(t => t.alive && !isAir(t) && !t.inVeh && t.pos.distanceTo(u.pos) < S.range), F = E.filter(t => t.side === u.side), C = E.filter(t => enemyOf(u, t) && (t.kind === 'man' || t.crew || t.player));
  for (let n = 0; n < 24 && C.length; n++) {
    const t = pick(C), d = Math.hypot(t.pos.x - u.pos.x, t.pos.z - u.pos.z); if (d < S.min + 300 || Math.abs(t.speed || 0) > 4) continue; let s = 0, near = false, seen = t.recS === u.side && t.recT > (GAME.t || 0);
    for (const o of F) { const q = o.pos.distanceToSquared(t.pos); if (q < 110 * 110) { near = true; break; } if (q < 700 * 700) seen = true; } if (near || !seen) continue;
    for (const o of C) if (o.pos.distanceToSquared(t.pos) < 45 * 45) s += o.kind === 'man' ? 1 : 3; if (s > bs) { bs = s; best = t; }
  }
  if (best && artyFire(u, best.pos)) A.at = rand(100, 170) / DIFF.acc;
}; }

// ---- the flight: thrown out by the booster, turned towards the target, then the wings carry it ----
function glFly(dt) {
  for (const p of PROJ) {
    const g = p.mesh && p.mesh.userData.gl; if (!g) continue; const on = p.t < GLC.boost; if (g.k.visible !== on) { g.k.visible = on; g.w.visible = !on; }
    if (on) {   // the flame goes with the missile, the smoke stays along its way
      const v = _v1.copy(p.vel).normalize(), V = p.vel, n = Math.min(7, Math.ceil(V.length() * dt / 0.9) + 1), a = 0xe8e2d6;
      for (let i = 0; i < 8; i++) { const b = 4 + i * 0.42; FIRE.add(p.pos.x - v.x * b, p.pos.y - v.y * b, p.pos.z - v.z * b, V.x - v.x * 22, V.y - v.y * 22, V.z - v.z * 22, rand(0.07, 0.12), 1.15 - i * 0.09, 0.5, 0xffe6b0, 0xff7a20, 1, 0, 1, 0); }
      for (let i = 0; i < n; i++) { const b = 5.6 + (i + Math.random()) / n * V.length() * dt; SMOKE.add(p.pos.x - v.x * b, p.pos.y - v.y * b, p.pos.z - v.z * b, -v.x * 4 + rand(-0.5, 0.5), -v.y * 4 + rand(-0.5, 0.5), -v.z * 4 + rand(-0.5, 0.5), rand(2.5, 4), 0.5, 3, a, a, 0.55, 0, 1.2, -0.02); }
    }
    if (p.rep || !p.glT || p.aim) continue; const D = p.glD, want = Math.atan2(p.glT.x - p.pos.x, p.glT.z - p.pos.z), h = Math.hypot(D.x, D.z), yaw = Math.atan2(D.x, D.z), off = wrapA(want - yaw), s = Math.min(GLC.v, 26 + p.t * 82);
    if (p.t > 0.7) { const a = yaw + clamp(off, -0.95 * dt, 0.95 * dt), e = Math.max(0.02, D.y - (p.t > 1.6 ? dt * 0.16 : 0)), c = Math.sqrt(1 - e * e); D.set(Math.sin(a) * c, e, Math.cos(a) * c); } p.vel.copy(D).multiplyScalar(s);
    if (p.t > GLC.boost + 0.3 && (Math.abs(off) < 0.25 || p.t > 7)) p.aim = p.glT;
  }
  for (let i = GLC.L.length - 1; i >= 0; i--) { const q = GLC.L[i]; if (PROJ.includes(q.p)) continue; GLC.L.splice(i, 1); if (q.me && GAME.state === 'play') HUD.msg(tr(Math.hypot(q.p.pos.x - q.T.x, q.p.pos.z - q.T.z) < 45 ? 'glHit' : 'glLost')); }
}
{ const f = updateProjectiles; updateProjectiles = function (dt) { glFly(dt); f(dt); }; }
const glEta = q => (Math.hypot(q.T.x - q.p.pos.x, q.T.z - q.p.pos.z) / GLC.v);
{ const f = clearWorld; clearWorld = function () { GLC.L.length = 0; f(); }; }

// ---- the map and the line of the machine ----
addEventListener('load', () => {
  const h = tkHud; tkHud = function (u) { if (!glIs(u)) return h(u); const F = GLC.L.filter(q => q.me); return `<br>${tr('glLeft')} ${Math.max(0, u.glN ?? u.S.arty.mag)}/${u.S.arty.mag}` + (glNk(u) && MISSION && MISSION.nk ? ` · ☢ ${tr('nkCh')} ${MISSION.nk.ch[u.side]}` : '') + (F.length ? ` · ${tr('glAir')} ${Math.ceil(glEta(F[0]))} ${tr('u_s')}` : ''); };
  const f = drawMap; drawMap = function () {
    f(); const u = PL.veh; if (!glIs(u) || !PL.artyMap) return; const c = $('bigmap'), x = c.getContext('2d'), R = c.width / 2, k = c.width / (WORLD.play * 2.1); x.save();
    x.strokeStyle = 'rgba(224,90,69,0.8)'; x.lineWidth = 1; x.setLineDash([3, 4]); x.beginPath(); x.arc(R + u.pos.x * k, R + u.pos.z * k, u.S.arty.min * k, 0, 7); x.stroke();
    if (glNk(u)) { const T = PL.artyTgt ? [R + PL.artyTgt.x * k, R + PL.artyTgt.z * k] : [PL.mapCur.x, PL.mapCur.y]; x.setLineDash([]); for (const [r, a] of [[NK.R, 0.28], [NK.W, 0.1]]) { x.fillStyle = `rgba(255,90,60,${a})`; x.beginPath(); x.arc(T[0], T[1], r * k, 0, 7); x.fill(); } }   // who dies there, who is thrown about
    for (const q of GLC.L) if (q.me) { const px = R + q.p.pos.x * k, pz = R + q.p.pos.z * k, tx = R + q.T.x * k, tz = R + q.T.z * k; x.strokeStyle = 'rgba(255,190,90,0.8)'; x.setLineDash([5, 5]); x.beginPath(); x.moveTo(px, pz); x.lineTo(tx, tz); x.stroke(); x.setLineDash([]); x.save(); x.translate(px, pz); x.rotate(Math.atan2(q.p.vel.x, -q.p.vel.z)); x.fillStyle = '#ffbe5a'; x.beginPath(); x.moveTo(0, -8); x.lineTo(4, 6); x.lineTo(-4, 6); x.fill(); x.restore(); x.fillStyle = '#ffdf9a'; x.font = 'bold 12px sans-serif'; x.textAlign = 'center'; x.fillText(Math.ceil(glEta(q)) + ' ' + tr('u_s'), tx, tz + 26); }
    x.restore();
  };
});
Object.assign(NUKE_STR.ru, { veh_rk55: 'РК-55 «Рельеф», 6 крылатых ракет', veh_bgm109: 'BGM-109G «Грифон», 4 крылатые ракеты', glNear: 'Слишком близко: ракете нужно не меньше % м', glStop: 'Сначала остановись', glMap: 'Нажми M и выбери цель на карте', glLeft: 'Ракеты', glAir: 'до попадания', glHit: 'Ракета дошла до цели', glLost: 'Ракета не долетела до цели' });
Object.assign(NUKE_STR.uk, { veh_rk55: 'РК-55 «Рельєф», 6 крилатих ракет', veh_bgm109: 'BGM-109G «Грифон», 4 крилаті ракети', glNear: 'Занадто близько: ракеті треба щонайменше % м', glStop: 'Спершу зупинись', glMap: 'Натисни M і вибери ціль на карті', glLeft: 'Ракети', glAir: 'до влучання', glHit: 'Ракета дійшла до цілі', glLost: 'Ракета не долетіла до цілі' });
Object.assign(NUKE_STR.en, { veh_rk55: 'RK-55 Relief, 6 cruise missiles', veh_bgm109: 'BGM-109G Gryphon, 4 cruise missiles', glNear: 'Too close: the missile needs at least % m', glStop: 'Stop the machine first', glMap: 'Press M and choose the target on the map', glLeft: 'Missiles', glAir: 'impact in', glHit: 'The missile has reached the target', glLost: 'The missile did not reach the target' });

// ======================= THE SAME MACHINES WITH NUCLEAR WARHEADS =======================
// Only in the nuclear escalation. A launch takes a ready warhead of the side, like the bombers do; the news, the countdown and the mark on
// the missile are those of nuke.js, and a missile shot down does not go off.
const GLN = { min: 2500, ai: 0.4, type: { sov: 'rk55n', muj: 'bgm109n' }, tex: null };
function glSign() {
  if (GLN.tex) return GLN.tex; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#d9b32a'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#1c1a15'; x.lineWidth = 5; x.strokeRect(5, 5, 118, 118); x.fillStyle = '#1c1a15';
  for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + Math.PI / 3 + i * Math.PI * 2 / 3; x.beginPath(); x.arc(64, 66, 46, a - 0.52, a + 0.52); x.arc(64, 66, 14, a + 0.52, a - 0.52, true); x.fill(); } x.beginPath(); x.arc(64, 66, 9, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return GLN.tex = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
}
function glnBuild(from) {
  const m = VSPEC[from].build(), w = Math.abs(m.tubes[1][0] - m.tubes[0][0]), X = Math.max(...m.tubes.map(t => t[0])) + w / 2, ys = m.tubes.map(t => t[1]), y = (Math.min(...ys) + Math.max(...ys)) / 2, H = (Math.max(...ys) - y) * 2 + (from === 'rk55' ? 0.72 : 0.82), Y = linMat(new THREE.MeshStandardMaterial({ color: 0xc79f24, roughness: 0.8 })), E = linMat(new THREE.MeshStandardMaterial({ color: 0x8e2a1c, roughness: 0.8 }));
  for (const [z, q] of [[-0.86, Y], [-0.8, E]]) part(m.gun, BOX(2 * X + 0.05, H + 0.05, 0.16), q, 0, y, m.len * z);
  for (const s of [-1, 1]) part(m.gun, new THREE.PlaneGeometry(0.62, 0.62), glSign(), s * (X + 0.06), y, -m.len * 0.62, 0, s * Math.PI / 2); part(m.root, new THREE.PlaneGeometry(0.34, 0.34), glSign(), 1.0, 1.08, from === 'rk55' ? 5.84 : 5.99); return m;
}
for (const [t, us, from, name] of [['glc_sn', false, 'glc_s', 'rk55'], ['glc_un', true, 'glc_u', 'bgm109']]) {
  PSPEC[t] = Object.assign({}, PSPEC[from], { size: 6, r: 25, dmg: 400, nuke: 1, mesh: () => { const g = glMesh(us); for (const [z, c] of [[-2.2, 0xd8b52c], [-2.0, 0xa8281e]]) tubeZ(g, 0.268, 0.13, smat(c, 0.6), 0, 0, z, 22); return g; } }); PHP[t] = 260;
  const n = name + 'n', S = VSPEC[name]; VSPEC[n] = Object.assign({}, S, { arty: Object.assign({}, S.arty, { p: t, min: GLN.min, nuke: 1 }), build: () => glnBuild(name) }); if (typeof ENG !== 'undefined') ENG[n] = ENG[name]; D2_NUM[n] = D2_NUM[name];
}
{ const f = nkArms; nkArms = function (on) { f(on); for (const s in GLN.type) { const L = VEH_CHOICE[s], t = GLN.type[s], i = L.indexOf(t); if (on && i < 0) L.splice(L.indexOf(t.slice(0, -1)) + 1, 0, t); else if (!on && i >= 0) L.splice(i, 1); } }; }
{ const f = startMission; startMission = function (def, side, L) { f(def, side, L); if (!def.nuke || MP.client || !MISSION || !MISSION.slots) return; for (const s in GLN.type) MISSION.slots[s].push({ type: GLN.type[s], kind: 'veh', u: null, t: 40 }); }; }
{ const f = launch; launch = function (type, o, v, owner, target = null) {
  const p = f(type, o, v, owner, target), K = PSPEC[type].nuke && p && p.mesh && p.mesh.userData.gl && MISSION && MISSION.nk; if (!K || !owner) return p;
  if (!MP.client || owner.player) K.ch[owner.side] = Math.max(0, K.ch[owner.side] - 1); const T = GLC.to;
  if (!MP.client) K.inc.push({ x: T ? T.x : o.x, z: T ? T.z : o.z, side: owner.side, t: 60, u: null, p, b: p.pos, cm: 2, say: 1, ty: type, aim: T ? { x: T.x, z: T.z } : null });
  else if (T && owner.player && netLive()) NET.ev.push(['nx', owner.side, r2(T.x), r2(T.z)]);
  return p;
}; }
{ const f = nkLaunch; nkLaunch = function (x, z, side, from) {   // the computer sends a part of its warheads from the ground
  if (!from && Math.random() < GLN.ai) { const T = V3(x, heightAt(x, z), z), u = UNITS.find(u => glNk(u) && u.side === side && u.alive && u.crew && !u.player && !u.remote && !(u.salvo > 0) && !(u.reload > 0) && Math.abs(u.speed || 0) < 0.8 && Math.hypot(u.pos.x - x, u.pos.z - z) < u.S.arty.range); if (u && artyFire(u, T)) return u; }
  return f(x, z, side, from);
}; }
{ const f = nkSay; nkSay = function (code, side, x, z) {
  f(code, side, x, z); if (code !== 'gup' || !MISSION || !MISSION.nk) return; const mine = side === PL.side, me = nkMe();
  HUD.radio(tr(mine ? 'glnOur' : 'glnTheir').replace('%', nkPoint(x, z))); if (!mine) nkSiren(); if (Math.hypot(x - me.x, z - me.z) < NK.R + 400) HUD.warn(tr('nkWarn'));
}; }
Object.assign(NUKE_STR.ru, { veh_rk55n: '☢ РК-55 «Рельеф», ядерные ракеты', veh_bgm109n: '☢ BGM-109G «Грифон», ядерные ракеты', veh_glc_sn: 'Ракета РК-55', veh_glc_un: 'Ракета «Грифон»', glnOur: 'Наша ядерная ракета пошла к точке %. Всем отойти на 700 метров!', glnTheir: 'Ядерная тревога! Крылатая ракета с земли идёт к точке %. Сбейте её или уходите!' });
Object.assign(NUKE_STR.uk, { veh_rk55n: '☢ РК-55 «Рельєф», ядерні ракети', veh_bgm109n: '☢ BGM-109G «Грифон», ядерні ракети', veh_glc_sn: 'Ракета РК-55', veh_glc_un: 'Ракета «Грифон»', glnOur: 'Наша ядерна ракета пішла до точки %. Усім відійти на 700 метрів!', glnTheir: 'Ядерна тривога! Крилата ракета із землі йде до точки %. Збийте її або відходьте!' });
Object.assign(NUKE_STR.en, { veh_rk55n: '☢ RK-55 Relief, nuclear missiles', veh_bgm109n: '☢ BGM-109G Gryphon, nuclear missiles', veh_glc_sn: 'RK-55 missile', veh_glc_un: 'Gryphon missile', glnOur: 'Our nuclear missile is on its way to point %. Everyone get 700 metres away!', glnTheir: 'Nuclear alert! A cruise missile from the ground is heading for point %. Shoot it down or get away!' });

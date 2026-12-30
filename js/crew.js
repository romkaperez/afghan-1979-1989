'use strict';
// ======================= THE CREW IN THE COCKPIT =======================
// The other men of the aircraft, seen from the pilot's seat: the co-pilot at his controls, navigators, the flight engineer,
// the gunner of a gunship, the man in the rear seat of a fighter. They look round and work the panels. No faces on purpose.
const CW_Z = V3(0, 0, 1), CW_A = 0.31, CW_B = 0.29, _cwD = V3(), _cwP = V3(), _cwE = V3();
const CW_SUIT = { sov: [0x55644a, 0x3c4a5c, 0x6a6a52], west: [0x59623f, 0x5d6544, 0x545c3c] };
// o: west, hat 'helmet' | 'headset', ry, legs, rest: where the hands lie [left, right], work: points a hand goes to
function cwMan(g, x, y, z, o) {
  const west = !!o.west, m = grp(g, x, y, z), b = grp(m); m.rotation.y = o.ry || 0;
  const suit = smat(CW_SUIT[west ? 'west' : 'sov'][o.n % 3], 0.9), dark = smat(0x1c1d1e, 0.7), strap = smat(west ? 0x6f7456 : 0xa39a78, 0.9), skin = smat(west ? 0xc99a78 : 0xcf9f7c, 0.7), glove = smat(west ? 0x6b6f52 : 0x4a3524, 0.85), met = smat(0x9a9c98, 0.4);
  const tube = (r0, r1, l, mat, X, Y, Z, rx = 0, k = 1, n = 12) => { const q = CYL(r0, r1, l, n); q.scale(1, 1, k); return part(b, q, mat, X, Y, Z, rx); };
  const ball = (p, r, mat, X, Y, Z, a = 1, c = 1, d = 1) => { const q = new THREE.SphereGeometry(r, 14, 10); q.scale(a, c, d); return part(p, q, mat, X, Y, Z); };
  tube(0.2, 0.165, 0.34, suit, 0, -0.39, 0.09, 0.1, 0.66); tube(0.165, 0.185, 0.2, suit, 0, -0.64, 0.12, 0.05, 0.72); tube(0.085, 0.2, 0.08, suit, 0, -0.185, 0.065, 0.1, 0.62);   // chest, waist, shoulders
  { const q = new THREE.TorusGeometry(0.072, 0.02, 6, 14); part(b, q, suit, 0, -0.14, 0.055, Math.PI / 2 - 0.15); }
  for (const s of [-1, 1]) {   // harness, pockets, patches
    part(b, BOX(0.045, 0.4, 0.014), strap, s * 0.09, -0.39, -0.055, 0.1); part(b, BOX(0.045, 0.02, 0.24), strap, s * 0.09, -0.168, 0.06, 0, 0, -s * 0.2);
    part(b, BOX(0.05, 0.03, 0.02), met, s * 0.09, -0.31, -0.066); part(b, BOX(0.08, 0.07, 0.012), suit, s * 0.115, -0.45, -0.045, 0.1);
  }
  part(b, BOX(0.3, 0.04, 0.02), strap, 0, -0.47, -0.043, 0.1); part(b, CYL(0.035, 0.035, 0.025, 12), met, 0, -0.47, -0.058, Math.PI / 2);
  if (o.legs !== false) for (const s of [-1, 1]) {   // thighs forward, shins down to the pedals
    const K = [s * 0.13, -0.68, -0.36], F = [s * 0.14, -0.99, -0.62];
    const bar = (a, c, r0, r1, mat) => { const v = V3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), q = CYL(r1, r0, v.length(), 10), w = part(b, q, mat, (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2); w.quaternion.setFromUnitVectors(V3(0, 1, 0), v.normalize()); };
    bar([s * 0.1, -0.7, 0.1], K, 0.095, 0.072, suit); ball(b, 0.074, suit, ...K); bar(K, F, 0.07, 0.055, suit); bar([s * 0.137, -0.9, -0.545], F, 0.06, 0.056, dark); part(b, BOX(0.09, 0.07, 0.24), dark, s * 0.14, -1.0, -0.68);
    part(b, BOX(0.1, 0.012, 0.15), s > 0 ? smat(0xe6e2d2, 0.9) : strap, s * 0.125, -0.612, -0.2, 0.05);   // the knee board with a map
  }
  bake(b);
  const h = grp(m, 0, 0, 0.03); { const q = CYL(0.052, 0.06, 0.12, 10); part(h, q, skin, 0, -0.12, 0.015); }
  ball(h, 0.112, skin, 0, 0, 0, 0.88, 1.08, 0.98); ball(h, 0.07, skin, 0, -0.055, -0.03, 0.95, 0.8, 0.95);
  if (o.hat === 'helmet') {
    const c = smat(west ? (o.n % 2 ? 0x5a6244 : 0x9c9d94) : 0x9ea096, 0.75); { const q = new THREE.SphereGeometry(0.142, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62); q.scale(0.96, 1.05, 1.06); part(h, q, c, 0, 0.022, 0.014, 0.22); }
    { const q = new THREE.SphereGeometry(0.146, 16, 8, Math.PI + 0.35, Math.PI - 0.7, Math.PI * 0.32, Math.PI * 0.24); part(h, q, smat(0x15191c, 0.12), 0, 0.022, 0.002); }   // the dark visor
    part(h, BOX(0.09, 0.085, 0.07), dark, 0, -0.07, -0.105); part(h, CYL(0.022, 0.022, 0.05, 8), dark, 0, -0.115, -0.115, 0.4);   // the oxygen mask
    for (const s of [-1, 1]) part(h, CYL(0.045, 0.045, 0.03, 12), c, s * 0.13, -0.02, 0.015, 0, 0, Math.PI / 2);
    for (let i = 0; i < 6; i++) barTo(h, [0.0 + i * 0.012, -0.13 - i * 0.03, -0.12 + i * 0.012], [0.012 + i * 0.012, -0.16 - i * 0.03, -0.108 + i * 0.012], 0.024, dark);   // its hose
  } else {
    const c = smat(west ? 0x3c4430 : 0x2c3a52, 0.9); ball(h, 0.108, smat(0x2e231a, 0.95), 0, 0.022, 0.02, 0.94, 1, 0.98);   // hair, the cap, headphones with a microphone
    part(h, CYL(0.115, 0.108, 0.06, 14), c, 0, 0.09, 0.0); part(h, BOX(0.15, 0.012, 0.08), dark, 0, 0.068, -0.135, 0.15);
    { const q = new THREE.TorusGeometry(0.122, 0.009, 6, 16, Math.PI); part(h, q, dark, 0, 0.012, 0.01); } for (const s of [-1, 1]) part(h, CYL(0.04, 0.04, 0.035, 12), dark, s * 0.112, 0.0, 0.01, 0, 0, Math.PI / 2);
    barTo(h, [-0.115, -0.02, 0], [-0.075, -0.075, -0.1], 0.008, dark); part(h, BOX(0.03, 0.016, 0.016), dark, -0.06, -0.078, -0.106);
  }
  bake(h);
  const arms = [-1, 1].map((s, i) => {
    const seg = (r0, r1, L, hand) => { const k = grp(m), q = CYL(r1, r0, L, 10); q.rotateX(Math.PI / 2); q.translate(0, 0, L / 2); part(k, q, suit); ball(k, r0 * 1.04, suit, 0, 0, 0);
      if (hand) { part(k, CYL(r1 * 1.12, r1 * 1.12, 0.03, 10), dark, 0, 0, L - 0.03, Math.PI / 2); part(k, BOX(0.07, 0.045, 0.085), glove, 0, 0, L + 0.03); for (let j = 0; j < 4; j++) part(k, BOX(0.015, 0.04, 0.05), glove, -0.027 + j * 0.018, -0.02, L + 0.075, 0.7); part(k, BOX(0.018, 0.02, 0.055), glove, -s * 0.042, -0.012, L + 0.045, 0.3, -s * 0.4); } bake(k); return k; };
    const a = { s, sh: V3(s * 0.205, -0.235, 0.07), up: seg(0.066, 0.053, CW_A), lo: seg(0.053, 0.038, CW_B - 0.04, true), rest: V3(...o.rest[i]), cur: V3(...o.rest[i]), to: V3(...o.rest[i]) }; cwArm(a); return a;
  });
  return { m, h, arms, ctl: !!o.ctl, work: (o.work || []).map(p => V3(...p)), t: rand(0.5, 3), tw: rand(2, 7), yaw: 0, pit: 0, ty: 0, tp: 0 };
}
// the arm bent so that the hand comes to a.cur, the elbow down and out
function cwArm(a) {
  _cwD.subVectors(a.cur, a.sh); const d = clamp(_cwD.length(), 0.12, CW_A + CW_B - 0.004); _cwD.normalize();
  const k = (CW_A * CW_A - CW_B * CW_B + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, CW_A * CW_A - k * k));
  _cwP.set(a.s * 0.6, -1, 0.1); _cwP.addScaledVector(_cwD, -_cwP.dot(_cwD)).normalize();
  _cwE.copy(a.sh).addScaledVector(_cwD, k).addScaledVector(_cwP, hh);
  a.up.position.copy(a.sh); a.up.quaternion.setFromUnitVectors(CW_Z, _cwP.subVectors(_cwE, a.sh).normalize());
  _cwP.copy(a.sh).addScaledVector(_cwD, d); a.lo.position.copy(_cwE); a.lo.quaternion.setFromUnitVectors(CW_Z, _cwP.sub(_cwE).normalize());
}
function cwTick(c, dt, u) {
  if ((c.t -= dt) < 0) { c.t = rand(1.2, 5); const q = Math.random(); c.ty = q < 0.45 ? rand(-0.15, 0.15) : rand(-0.95, 0.95); c.tp = q < 0.45 ? rand(-0.35, 0) : rand(-0.15, 0.12); }
  const k = Math.min(1, dt * 4); c.yaw += (c.ty - c.yaw) * k; c.pit += (c.tp - c.pit) * k; c.h.rotation.set(c.pit, c.yaw, -clamp(u.roll || 0, -0.5, 0.5) * 0.25, 'YXZ');
  if (c.work.length && (c.tw -= dt) < 0) {   // a hand to a switch and back
    const busy = c.busy; if (busy) { busy.to.copy(busy.rest); c.busy = null; c.tw = rand(3, 9); }
    else { const p = pick(c.work), a = c.arms[p.x < 0 ? 0 : 1]; a.to.copy(p); c.busy = a; c.tw = rand(0.9, 2.2); c.ty = clamp(-p.x * 0.9, -0.5, 0.5); c.tp = -0.3; c.t = c.tw; }
  }
  for (const a of c.arms) { const R = a.to; a.cur.lerp(R, Math.min(1, dt * 5)); if (c.ctl && c.busy !== a) a.cur.y += a.s * clamp(u.roll || 0, -0.6, 0.6) * -0.02; cwArm(a); }
}
// ---- who sits where ----
const CW_KNEES = [[-0.15, -0.58, -0.24], [0.15, -0.58, -0.24]];
const CW_HANDS = { horn: [[-0.17, -0.42, -0.575], [0.17, -0.42, -0.575]], yoke: [[-0.17, -0.42, -0.585], [0.17, -0.42, -0.585]], stick: [[-0.17, -0.58, -0.26], [0.01, -0.44, -0.385]], heli: [[-0.32, -0.57, -0.27], [0.01, -0.5, -0.29]] };
const CW_PANEL = [[-0.2, -0.36, -0.6], [0.16, -0.38, -0.6], [-0.34, -0.42, -0.46]];
function cwSeat(g, x, z, west, ry) { const s = grp(g, x, 0, z); s.rotation.y = ry || 0; const q = grp(s); cockSeat(q, 0, 0.3, west, false); part(q, BOX(0.4, 0.25, 0.36), smat(0x1c1d1e, 0.85), 0, -0.95, 0.1); bake(s); }
// a working place by the wall: a table with a lamp and instruments in front of the man
function cwDesk(g, x, z, west, ry) {
  const d = grp(g, x, 0, z), c = smat(west ? 0x2b2e30 : 0x3f6a68, 0.8), k = smat(0x1c1d1e, 0.85); d.rotation.y = ry; const f = grp(d);
  part(f, BOX(0.62, 0.03, 0.26), c, 0, -0.47, -0.5); part(f, BOX(0.62, 0.42, 0.06), c, 0, -0.22, -0.63); part(f, BOX(0.22, 0.004, 0.18), smat(0xe6e2d2, 0.9), -0.12, -0.453, -0.49); gauges(grp(f, 0, -0.2, -0.632), [[-0.22, 0.1], [-0.1, 0.1], [0.02, 0.1], [0.22, -0.08], [0.1, -0.08]], 0.045);
  part(f, BOX(0.15, 0.11, 0.02), smat(0x0c1210, 0.4), -0.17, -0.28, -0.595); part(f, BOX(0.03, 0.05, 0.03), k, 0.2, -0.43, -0.45); bake(f);
}
function cwCrew(t, g) {
  const V = [], west = !!((CK_BOMBERS[t] || CK_FIGHTERS[t] || CK_CREW[t]).west), add = (x, y, z, o) => V.push(cwMan(g, x, y, z, Object.assign({ west, n: V.length, rest: CW_KNEES }, o)));
  const desk = [[-0.15, -0.42, -0.4], [0.17, -0.42, -0.4]], dials = [[-0.16, -0.26, -0.5], [0.2, -0.22, -0.52], [0.08, -0.14, -0.52]];
  const B = CK_BOMBERS[t], C = CK_CREW[t];
  if (CK_FIGHTERS[t]) add(0, 0.02, 1.32, { hat: 'helmet', legs: false, work: [[0.2, -0.4, -0.3], [-0.2, -0.4, -0.3]] });
  else if (B) {
    const X = B.w - 1.1; add(X, 0, 0, { hat: 'helmet', rest: CW_HANDS[B.ctl], ctl: true, work: CW_PANEL });
    for (const x of [0, X]) { cwSeat(g, x, 0.72, west); add(x, 0, 0.72, { hat: 'helmet', legs: false, work: [[0.18, -0.5, -0.2], [-0.18, -0.5, -0.2]] }); }   // the navigator and the operator behind the pilots
  } else if (C.gun) add(0, -0.21, -1.75, { hat: 'helmet', legs: false, rest: [[-0.14, -0.45, -0.35], [0.14, -0.45, -0.35]] });   // the gunner in the nose
  else {
    const xc = C.xc ?? C.o.w / 2 - 0.55, X = xc * 2, heli = !C.o; add(X, 0, 0, { hat: heli ? 'helmet' : 'headset', rest: CW_HANDS[heli ? 'heli' : 'yoke'], ctl: true, work: CW_PANEL });
    if (heli) { cwSeat(g, xc, 0.6, west); add(xc, 0, 0.6, { hat: 'headset', legs: false, work: [[0.1, 0.02, -0.42], [-0.18, -0.5, -0.2]] }); }   // the flight engineer between the pilots
    else {
      const z = C.o.back - 0.5; cwSeat(g, X - 0.22, z, west, -Math.PI / 2); add(X - 0.22, 0, z, { ry: -Math.PI / 2, hat: 'headset', work: [[-0.16, -0.18, -0.5], [0.18, -0.14, -0.5], [0.02, -0.08, -0.5]] });   // the flight engineer at his panel
      cwSeat(g, 0.22, z, west, Math.PI / 2); cwDesk(g, 0.22, z, west, Math.PI / 2); add(0.22, 0, z, { ry: Math.PI / 2, hat: 'headset', rest: desk, work: dials });   // the navigator at his table
    }
  }
  return V;
}
function cwWrap(t) {
  const old = COCKPITS[t]; COCKPITS[t] = () => { const g = old(); try { g.userData.crew = cwCrew(t, g); } catch (e) { console.error('crew ' + t, e); } return g; };
}
for (const t of [...Object.keys(CK_BOMBERS), ...Object.keys(CK_CREW), ...Object.keys(CK_FIGHTERS).filter(k => CK_FIGHTERS[k].two)]) cwWrap(t);
let cwLast = 0;
const _cwUpdate = ckUpdate;
ckUpdate = function (u) {
  _cwUpdate(u); const n = performance.now(), dt = Math.min(0.05, (n - cwLast) / 1000); cwLast = n;
  const V = u.m.cock.userData.crew; if (V) for (const c of V) cwTick(c, dt, u);
};

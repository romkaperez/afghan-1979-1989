'use strict';
// ======================= HOW A MAN FALLS, LIES WOUNDED, IS FINISHED OR DRAGGED AWAY =======================
// A body that is hit is let go: thirteen points on rods under gravity, thrown by what hit it, folding over the ground, down slopes, against walls.
// Many who drop are not dead yet: they lie wounded for a minute, move and moan. A medic or adrenaline (H) brings them back; a shot or E finishes
// an enemy; E takes a comrade by the shoulders and drags him into cover, and he bleeds slower meanwhile.
const RAG = { L: [], max: 14, far: 140, hit: null, acc: 0, drag: null, snd: 0, v: [V3(), V3(), V3(), V3(), V3(), V3(), V3()], q: new THREE.Quaternion(), M: new THREE.Matrix4() };
const RG_R = [0.11, 0.11, 0.11, 0.11, 0.115, 0.05, 0.045, 0.05, 0.045, 0.07, 0.055, 0.07, 0.055, 0.035, 0.035];   // hips, shoulders, head, elbow and hand twice, knee and foot twice, the weapon
const RG_W = [1, 1, 1, 1, 1, 1.6, 2.2, 1.6, 2.2, 1.2, 1.8, 1.2, 1.8, 2, 2];   // the lighter a point, the more it gives
const RG_S = [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2], [4, 2], [4, 3], [2, 5], [5, 6], [3, 7], [7, 8], [0, 9], [9, 10], [1, 11], [11, 12], [13, 14]];
const wdBack = u => u.dw ? u.dw.T : WD.back;
// what a body lies on at the height y: a storey, the floor of a clay house, a roof; not the bare ground under the house
function rgFloor(x, z, y, g = heightAt(x, z)) {
  for (const b of bldNear(x, z)) {
    if (x <= b.x0 || x >= b.x1 || z <= b.z0 || z >= b.z1) continue;
    if (b.city) { if (b.room) { if (b.O && !ctGone(b.O) && y < b.y1 + 3) g = Math.max(g, ctFloor(b.O, x, z, y)); } else { const t = b.flat ?? b.y1 - 0.6; if (y > t - 0.6) g = Math.max(g, t); } }
    else if (b.room) { if (b.fl !== undefined && y < b.fl + 2) g = Math.max(g, b.fl); } else if (b.y1 <= y + 0.4 && b.y1 > g + 1.8) g = b.y1;
  }
  if (CT.on) for (const F of CT.F) if (!ctGone(F.O) && x > F.x0 && x < F.x1 && z > F.z0 && z < F.z1) g = Math.max(g, F.fl(x, z, y)); return g;
}
function rgStart(u, H) {
  const m = u.m; if (!m || !m.arms || !m.legs || !m.gun || u.inVeh || u.chute || !u.root.visible || camera.position.distanceToSquared(u.pos) > RAG.far ** 2) return null;
  if (RAG.L.length >= RAG.max) { const i = RAG.L.findIndex(r => r.still && !r.u.dw); if (i < 0) return null; RAG.L.splice(i, 1); }
  u.root.updateMatrixWorld(true); const at = (o, x, y, z) => V3(x, y, z).applyMatrix4(o.matrixWorld), [a, b] = m.arms, [c, d] = m.legs;
  const P = [at(c.th, 0, 0, 0), at(d.th, 0, 0, 0), at(a.sh, 0, 0, 0), at(b.sh, 0, 0, 0), at(m.head, 0, 0.05, 0), at(a.el, 0, 0, 0), at(a.el, 0, -0.31, 0), at(b.el, 0, 0, 0), at(b.el, 0, -0.31, 0), at(c.kn, 0, 0, 0), at(c.kn, 0, -0.46, 0), at(d.kn, 0, 0, 0), at(d.kn, 0, -0.46, 0), at(m.gun, 0, 0, -0.38), at(m.gun, 0, 0, 0.32)];
  if (P.some(p => !isFinite(p.x + p.y + p.z))) return null;
  const n = P.length, r = { u, p: new Float32Array(n * 3), o: new Float32Array(n * 3), len: [], t: 0, still: false, calm: 0, y: u.pos.y, lvl: tnUnder(u.pos), cO: cfAt(u.pos), stiff: 0, tw: rand(-0.7, 0.7), nx: 0, h: new Float32Array(n), ht: 0 };
  P.forEach((q, i) => { r.p[i * 3] = r.o[i * 3] = q.x; r.p[i * 3 + 1] = r.o[i * 3 + 1] = q.y; r.p[i * 3 + 2] = r.o[i * 3 + 2] = q.z; });
  const L0 = [0.22, 0.5, 0.538, 0.538, 0.632, 0.632, 0.353, 0.353, 0.3, 0.31, 0.3, 0.31, 0.46, 0.46, 0.46, 0.46, 0.7]; r.len = L0; r.gy = u.pos.y;
  // the speed he had, and what hit him
  const v = u.vel || V3(), D = H && H.dir ? V3().copy(H.dir) : null; if (D && D.lengthSq() < 1e-6) D.set(0, 0, 1); if (D) D.normalize(); const boom = H && /blast|heat|mine/.test(H.kind);
  rgPush(r, v.x, 0, v.z);
  if (D && boom) { const s = clamp(2.6 + H.amount / 65, 3, 7.5) * rand(0.85, 1.15), l = Math.hypot(D.x, D.z) || 1; for (let i = 0; i < 15; i++) { const k = s * rand(0.8, 1.2), h = clamp((r.p[i * 3 + 1] - u.pos.y) / 1.7, 0, 1); rgAdd(r, i, D.x / l * k * (0.8 + 0.35 * h), s * rand(0.4, 0.55), D.z / l * k * (0.8 + 0.35 * h)); } }   // thrown, the upper body first: he turns over in the air
  else if (D) {
    const s = H.big ? 6.5 : clamp(1.5 + H.amount / 38, 1.6, 4), A = H.at || V3(u.pos.x, u.pos.y + 1.2, u.pos.z); rgPush(r, D.x * s * 0.33, H.big ? 0.9 : 0.15, D.z * s * 0.33);
    for (let i = 0; i < 13; i++) { const e = Math.hypot(r.p[i * 3] - A.x, r.p[i * 3 + 1] - A.y, r.p[i * 3 + 2] - A.z), k = s * Math.exp(-e * e * 9) * 1.3; rgAdd(r, i, D.x * k, D.y * k, D.z * k); const h = (r.p[i * 3 + 1] - u.pos.y) / 1.7 - 0.35; rgAdd(r, i, D.x * h * s * 0.55, 0, D.z * h * s * 0.55); }   // tipped over: the head goes with the bullet, the feet stay
    r.stiff = H.head || H.big ? 0 : rand(0.05, 0.6);   // shot in the head he drops where he stood, otherwise he topples
  } else r.stiff = rand(0, 0.4);
  { const s = rand(-0.7, 0.7); rgAdd(r, 2, 0, 0, s); rgAdd(r, 3, 0, 0, -s); }
  for (const g of [m.hip, m.torso]) g.rotation.set(0, 0, 0); m.hip.position.set(0, 0.95, 0); m.torso.position.set(0, 0, 0); m.swam = false; m.sw = 0; m.dP = {}; m.dDone = true; m.gun.visible = true; u.rg = r; RAG.L.push(r); rgPose(r); return r;
}
function rgAdd(r, i, x, y, z) { const k = 1 / 60; r.o[i * 3] -= x * k; r.o[i * 3 + 1] -= y * k; r.o[i * 3 + 2] -= z * k; }
function rgPush(r, x, y, z) { for (let i = 0; i < 15; i++) rgAdd(r, i, x, y, z); r.still = false; r.calm = 0; }
const rgWake = u => { const r = u.rg; if (!r || !u.m || !u.m.dP) return null; r.still = false; r.calm = 0; r.t = Math.min(r.t, 3); if (!RAG.L.includes(r)) { if (RAG.L.length >= RAG.max + 4) return null; RAG.L.push(r); } return r; };
function rgKeep(r, a, b, min, max) {   // the distance of two points kept between two limits
  const p = r.p, A = a * 3, B = b * 3, x = p[B] - p[A], y = p[B + 1] - p[A + 1], z = p[B + 2] - p[A + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-4, w = d < min ? min : d > max ? max : 0; if (!w) return;
  const f = (d - w) / d, wa = RG_W[a] / (RG_W[a] + RG_W[b]), wb = 1 - wa; p[A] += x * f * wa; p[A + 1] += y * f * wa; p[A + 2] += z * f * wa; p[B] -= x * f * wb; p[B + 1] -= y * f * wb; p[B + 2] -= z * f * wb;
}
function rgStep(r) {
  const p = r.p, o = r.o, u = r.u, g = 9.8 / 3600; r.t += 1 / 60;
  const X = (p[0] + p[3]) / 2, Z = (p[2] + p[5]) / 2, wy = waterAt(X, Z), wet = wy > r.gy + 0.25, cO = r.cO, H = cO && !ctGone(cO) ? (x, z) => cfAt(_rgY.set(x, r.gy, z)) === cO ? ctFloor(cO, x, z, r.gy) : r.gy : r.lvl ? (x, z) => heightAt(x, z) : (x, z) => rgFloor(x, z, r.gy);
  if (r.ht-- <= 0) { r.ht = 1; const f = () => { for (let i = 0; i < 15; i++) { const h = H(p[i * 3], p[i * 3 + 2]); r.h[i] = Math.abs(h - r.gy) < 1.5 ? h : r.gy; } const c = H(X, Z); if (Math.abs(c - r.gy) < 1.2) r.gy = c; else if (c < r.gy && !r.lvl) r.gy = Math.max(c, r.gy - 0.25); }; r.lvl ? tnDeep(r.lvl, f) : f(); }
  let mv = 0;
  for (let i = 0; i < 15; i++) {
    const a = i * 3, un = wet && p[a + 1] < wy, k = un ? 0.93 : 0.996; let x = (p[a] - o[a]) * k, y = (p[a + 1] - o[a + 1]) * k, z = (p[a + 2] - o[a + 2]) * k; const s = Math.sqrt(x * x + y * y + z * z); if (s > 0.4) { x *= 0.4 / s; y *= 0.4 / s; z *= 0.4 / s; } if (i < 13) mv = Math.max(mv, s);
    o[a] = p[a]; o[a + 1] = p[a + 1]; o[a + 2] = p[a + 2]; p[a] += x; p[a + 1] += y - (un ? i < 13 ? -g * 0.25 : g * 0.5 : g); p[a + 2] += z;
  }
  const D = RAG.drag && RAG.drag.u === u ? RAG.drag : null, L = r.len, v = RAG.v;
  for (let it = 0; it < 7; it++) {
    for (let i = 0; i < 17; i++) { const s = RG_S[i]; rgKeep(r, s[0], s[1], L[i], L[i]); }
    rgKeep(r, 4, 0, 0.66, 0.79); rgKeep(r, 4, 1, 0.66, 0.79); rgKeep(r, 2, 6, 0.2, 9); rgKeep(r, 3, 8, 0.2, 9); rgKeep(r, 9, 11, 0.17, 0.95); rgKeep(r, 10, 12, 0.14, 1.35); rgKeep(r, 6, 8, 0.09, 9);
    const lk = r.stiff > r.t ? 0.86 : 0.36; rgKeep(r, 0, 10, lk, 9); rgKeep(r, 1, 12, lk, 9); rgKeep(r, 2, 9, 0.33, 9); rgKeep(r, 3, 11, 0.33, 9); for (const h of [6, 8, 5, 7]) { rgKeep(r, h, 0, 0.13, 9); rgKeep(r, h, 1, 0.13, 9); rgKeep(r, h, 4, 0.13, 9); }
    if (!(it & 1)) {   // knees fold one way only: forward of the line from hip to foot
      v[0].set(p[3] - p[0] + p[9] - p[6], p[4] - p[1] + p[10] - p[7], p[5] - p[2] + p[11] - p[8]); v[1].set(p[6] + p[9] - p[0] - p[3], p[7] + p[10] - p[1] - p[4], p[8] + p[11] - p[2] - p[5]); v[2].crossVectors(v[1], v[0]).normalize();   // forward of the chest
      for (const [h, k, f] of [[0, 27, 30], [3, 33, 36]]) { const c = ((p[k] - (p[h] + p[f]) / 2) * v[2].x + (p[k + 1] - (p[h + 1] + p[f + 1]) / 2) * v[2].y + (p[k + 2] - (p[h + 2] + p[f + 2]) / 2) * v[2].z) - 0.015; if (c < 0) { p[k] -= v[2].x * c * 0.6; p[k + 1] -= v[2].y * c * 0.6; p[k + 2] -= v[2].z * c * 0.6; p[f] += v[2].x * c * 0.4; p[f + 1] += v[2].y * c * 0.4; p[f + 2] += v[2].z * c * 0.4; } }
    }
    if (r.t < 0.3) { rgKeep(r, 8, 14, 0, 0.3); rgKeep(r, 6, 13, 0, 0.42); }   // the weapon leaves his hands a moment later
    if (D) for (const [i, s] of [[2, -1], [3, 1]]) { const a = i * 3; p[a] += (D.x + D.rx * s * 0.2 - p[a]) * 0.5; p[a + 1] += (D.y - p[a + 1]) * 0.5; p[a + 2] += (D.z + D.rz * s * 0.2 - p[a + 2]) * 0.5; }
    for (let i = 0; i < 15; i++) { const a = i * 3, q = r.h[i] + RG_R[i]; if (p[a + 1] < q) { const dp = q - p[a + 1]; p[a + 1] = q; const fr = D ? 0.12 : 0.3; if (o[a + 1] < p[a + 1] - 0.02) o[a + 1] = p[a + 1] + Math.min(0.03, (p[a + 1] - dp - o[a + 1]) * -0.12); else o[a + 1] = p[a + 1]; o[a] += (p[a] - o[a]) * fr; o[a + 2] += (p[a + 2] - o[a + 2]) * fr; } }
  }
  // walls push the whole body
  if (mv > 0.012 || D) { const c = v[3].set((p[0] + p[3]) / 2, r.gy, (p[2] + p[5]) / 2), x0 = c.x, z0 = c.z; COL_IN = !!cO; collideCircle(c, 0.3, 0.8); COL_IN = false; const dx = c.x - x0, dz = c.z - z0; if (dx || dz) for (let i = 0; i < 15; i++) { const a = i * 3; p[a] += dx; p[a + 2] += dz; if (!D) { o[a] += dx * 0.9 + (p[a] - o[a]) * 0.3; o[a + 2] += dz * 0.9 + (p[a + 2] - o[a + 2]) * 0.3; } else { o[a] += dx; o[a + 2] += dz; } } }
  r.calm = mv < 0.0035 ? r.calm + 1 : Math.max(0, r.calm - 3); if (!D && !wet && (r.calm > 25 || r.t > 7 && !u.dw || r.t > 25)) r.still = true;
}
// from the points back to the joints of the figure
function rgLimb(j, k, a, b, c, inv, bend) {   // j the upper joint, k the lower one; a, b, c: shoulder, elbow, hand
  const v = RAG.v, d = v[0].subVectors(b, a).applyQuaternion(inv).normalize(), e = v[1].subVectors(c, b).applyQuaternion(inv).normalize(), x = v[2]; if (bend > 0) x.crossVectors(d, e); else x.crossVectors(e, d);
  x.x += 0.12; x.addScaledVector(d, -x.dot(d)); if (x.lengthSq() < 1e-5) x.set(1, 0, 0.01).addScaledVector(d, -d.x); x.normalize(); const y = v[3].copy(d).negate(), z = v[4].crossVectors(x, y); RAG.M.makeBasis(x, y, z); j.quaternion.setFromRotationMatrix(RAG.M); k.rotation.set(bend * Math.acos(clamp(d.dot(e), -1, 1)), 0, 0);
}
const _rgP = Array.from({ length: 15 }, () => V3()), _rgX = V3(), _rgY = V3(), _rgZ = V3(), _rgC = V3(), _rgB = new THREE.Quaternion(), _rgI = new THREE.Quaternion();
function rgPose(r) {
  const u = r.u, m = u.m, P = _rgP; for (let i = 0; i < 15; i++) P[i].set(r.p[i * 3], r.p[i * 3 + 1], r.p[i * 3 + 2]);
  _rgC.addVectors(P[0], P[1]).multiplyScalar(0.5); _rgY.addVectors(P[2], P[3]).multiplyScalar(0.5).sub(_rgC).normalize(); _rgX.subVectors(P[3], P[2]).normalize().addScaledVector(_rgZ.subVectors(P[1], P[0]).normalize(), 0.6); _rgX.addScaledVector(_rgY, -_rgX.dot(_rgY)).normalize(); _rgZ.crossVectors(_rgX, _rgY);
  _rgB.setFromRotationMatrix(RAG.M.makeBasis(_rgX, _rgY, _rgZ)); _rgI.copy(_rgB).invert();
  u.pos.set(_rgC.x, r.gy, _rgC.z); u.root.position.copy(u.pos); const yaw = u.root.rotation.y = u.yaw || 0; RAG.q.setFromAxisAngle(RAG.v[5].set(0, 1, 0), -yaw);
  m.body.position.copy(_rgC).addScaledVector(_rgY, -0.95).sub(u.pos).applyQuaternion(RAG.q); m.body.quaternion.copy(_rgB).premultiply(RAG.q);
  rgLimb(m.arms[0].sh, m.arms[0].el, P[2], P[5], P[6], _rgI, 1); rgLimb(m.arms[1].sh, m.arms[1].el, P[3], P[7], P[8], _rgI, 1); rgLimb(m.legs[0].th, m.legs[0].kn, P[0], P[9], P[10], _rgI, -1); rgLimb(m.legs[1].th, m.legs[1].kn, P[1], P[11], P[12], _rgI, -1);
  { const q = m.rgS || (m.rgS = [0, 0]), up = Math.max(0, -_rgZ.y), v = RAG.v[0]; for (const i of [0, 1]) q[i] = clamp(-v.subVectors(P[9 + i * 2], P[i]).normalize().dot(_rgZ), -0.6, lerp(0.95, 0.18, up)); }   // the long shirt goes with the legs, but on a man on his back it falls flat
  { const t = RAG.v[0].copy(P[4]).sub(_rgC).applyQuaternion(_rgI); t.y -= 0.6; t.y = Math.max(0.05, t.y); t.normalize(); m.head.quaternion.setFromUnitVectors(RAG.v[1].set(0, 1, 0), t); RAG.q.setFromAxisAngle(RAG.v[1], r.tw * Math.min(1, r.t * 1.5)); m.head.quaternion.multiply(RAG.q); }
  { const f = RAG.v[0].subVectors(P[14], P[13]).applyQuaternion(_rgI).normalize(), up = RAG.v[1].set(1, 0.15, 0).applyQuaternion(_rgI); up.addScaledVector(f, -up.dot(f)).normalize(); RAG.M.makeBasis(RAG.v[2].crossVectors(up, f), up, f); m.gun.quaternion.setFromRotationMatrix(RAG.M); m.gun.position.copy(P[13]).lerp(P[14], 0.54).sub(_rgC).applyQuaternion(_rgI); }   // the weapon lies on its side
}
function rgTick(dt) {
  if (!RAG.L.length) return; RAG.acc = Math.min(0.05, RAG.acc + dt); let n = 0; while (RAG.acc >= 1 / 60) { RAG.acc -= 1 / 60; n++; }
  for (let i = KN.dead.length - 1; i >= 0; i--) { const K = KN.dead[i], r = K.u.rg; if (r && !K.u.alive && K.u.m.dP) { const w = rgWake(K.u); if (w) { rgPush(w, clamp(K.x, -22, 22), K.vy, clamp(K.z, -22, 22)); for (let j = 2; j < 5; j++) rgAdd(w, j, K.x * 0.2, 0, K.z * 0.2); } KN.dead.splice(i, 1); } }   // what the front of a big blast throws
  for (let i = RAG.L.length - 1; i >= 0; i--) {
    const r = RAG.L[i], u = r.u; if (u.alive || u.inVeh || !UNITS.includes(u)) { u.rg = null; RAG.L.splice(i, 1); if (RAG.drag && RAG.drag.u === u) dwDrop(); continue; }
    if (r.still) { u.m.dDone = true; if (u.mirror || u.remote) { const x = u.pos.x - (r.p[0] + r.p[3]) / 2, z = u.pos.z - (r.p[2] + r.p[5]) / 2, y = u.pos.y - r.gy; if (x * x + z * z > 1e-6) { for (let j = 0; j < 45; j += 3) { r.p[j] += x; r.o[j] += x; r.p[j + 1] += y; r.o[j + 1] += y; r.p[j + 2] += z; r.o[j + 2] += z; } r.gy += y; } }   // in a network game he lies where his own computer has him
      if (!u.dw) RAG.L.splice(i, 1); continue; } if (!n) continue; for (let k = 0; k < n; k++) rgStep(r); rgPose(r);
  }
}
// ---- what hit him is remembered until he falls ----
{ const f = damage; damage = function (u, amount, kind, from, part, dir) {
  if (!u || u.kind !== 'man') return f(u, amount, kind, from, part, dir); const h = WD.h && WD.h.u === u ? WD.h : null;
  if (!u.alive) { if (u.rg && dir && !u.inVeh) { const r = rgWake(u), s = kind === 'bullet' ? 1.2 : 4; if (r) { rgPush(r, dir.x * s * 0.3, 0.4, dir.z * s * 0.3); } } if (u.dw && amount > 8) dwEnd(u, true); return f(u, amount, kind, from, part, dir); }
  const was = RAG.hit; RAG.hit = { u, amount, kind, dir: dir ? V3().copy(dir) : h && h.dir ? V3().copy(h.dir) : null, at: h && h.at ? V3().copy(h.at) : null, head: part === 'head' || h && h.head, big: h && h.big || kind === 'hmg' }; try { return f(u, amount, kind, from, part, dir); } finally { RAG.hit = was; }
}; }
{ const f = kill; kill = function (u, from, kind) {
  const was = u.alive, H = RAG.hit && RAG.hit.u === u ? RAG.hit : null, r = f(u, from, kind); if (!was || u.alive || u.kind !== 'man' || u === PL.body) return r;
  const id = u.hid || u.id || 0, z = (id * 7919) % 97 / 97; u.dw = null;
  if ((u.side === 'sov' || u.side === 'muj') && !u.inVeh && !u.wdOver && !u.chute && wdMan(u) && (!H || !H.head && !H.big && H.amount < 130) && z < 0.55) u.dw = { T: 40 + z * 60, n: rand(0.8, 2), s: rand(1, 4) };
  rgStart(u, H); return r;
}; }
{ const f = blast; blast = function (p, size, radius, dmg, from, kind) {   // a shell throws those who already lie there
  const r = f(p, size, radius, dmg, from, kind); if (radius >= 3) for (const u of UNITS) if (u.kind === 'man' && !u.alive && u.rg && (u.deadT || 0) > 0.1) { const x = u.pos.x - p.x, z = u.pos.z - p.z, d = Math.hypot(x, z), R = radius * 0.7; if (d > R) continue; const w = rgWake(u), s = 7 * (1 - d / R); if (w) { rgPush(w, x / (d || 1) * s, s * 0.7, z / (d || 1) * s); for (let i = 0; i < 5; i++) rgAdd(w, i, 0, s * 0.25, 0); } if (u.dw && s > 2.5) dwEnd(u, true); } return r;
}; }

// ---- your own fall, seen from the head: thrown with the blow, knocked on the ground, rolled on one side ----
RAG.cam = null;
{ const f = kill; kill = function (u, from, kind) {
  const own = u === PL.body && u.alive, veh = PL.veh || PL.ride || PL.chute || PL.swim, H = own && RAG.hit && RAG.hit.u === u ? RAG.hit : null, r = f(u, from, kind); if (!own || u.alive || veh) return r;
  const D = H && H.dir ? V3(H.dir.x, 0, H.dir.z) : V3(rand(-1, 1), 0, rand(-1, 1)); if (D.lengthSq() < 1e-5) D.set(0, 0, 1); D.normalize(); const boom = H && /blast|heat|mine/.test(H.kind), s = boom ? clamp(2.4 + H.amount / 90, 2.5, 5.5) : 1.4, side = D.x * Math.cos(PL.yaw) - D.z * Math.sin(PL.yaw);
  RAG.cam = { v: V3(u.vel.x * 0.6 + D.x * s, boom ? s * 0.5 : 0.2, u.vel.z * 0.6 + D.z * s), z: camera.rotation.z, w: (side > 0 ? -1 : 1) * (boom ? rand(3, 5) : rand(1.6, 2.6)), to: (side > 0 ? -1 : 1) * rand(1.15, 1.5), p: rand(-0.9, 0.9), n: 0 }; return r;
}; }
{ const f = updatePlayer; updatePlayer = function (dt) {
  const K = RAG.cam, B = PL.body; if (!K) return f(dt); if (!B || B.alive || PL.veh || B.inVeh) { RAG.cam = null; return f(dt); } const c = camera.position, x = c.x, y = c.y, z = c.z; f(dt); if (B.alive) return; const T = Math.min(dt, 0.05);
  K.v.y -= 9.8 * T; c.set(x + K.v.x * T, y + K.v.y * T, z + K.v.z * T); const q = V3(c.x, B.pos.y, c.z); COL_IN = true; collideCircle(q, 0.25, 0.6); COL_IN = false; if (q.x !== c.x || q.z !== c.z) { K.v.x *= 0.3; K.v.z *= 0.3; c.x = q.x; c.z = q.z; }
  const lv = tnUnder(B.pos), h0 = tnDeep(lv, () => heightAt(c.x, c.z)), h = lv ? h0 : rgFloor(c.x, c.z, B.pos.y, h0), g = (Math.abs(h - B.pos.y) < 2.5 ? h : B.pos.y) + 0.2;
  if (c.y <= g) { c.y = g; if (K.v.y < -1.5) { if (!K.n++) SND.hurt(); K.v.y *= -0.22; K.v.x *= 0.6; K.v.z *= 0.6; K.w *= 0.5; } else { K.v.y = 0; const e = Math.exp(-8 * T); K.v.x *= e; K.v.z *= e; K.z += (K.to - K.z) * Math.min(1, T * 7); K.w = 0; } }
  K.z += K.w * T; camera.rotation.z = K.z; B.pos.x = c.x; B.pos.z = c.z; if (c.y <= g + 0.05) B.pos.y = g - 0.2; B.root.position.copy(B.pos);
}; }

// ---- wounded on the ground ----
Object.assign(STR.ru, { dwKill: 'добить', dwDrag: 'оттащить', dwHow: 'Тащишь раненого · E или X — отпустить, H — адреналин' }); Object.assign(STR.uk, { dwKill: 'добити', dwDrag: 'відтягти', dwHow: 'Тягнеш пораненого · E або X — відпустити, H — адреналін' }); Object.assign(STR.en, { dwKill: 'finish him', dwDrag: 'drag him', dwHow: 'Dragging a wounded man · E or X: let go, H: adrenaline' });
const dwIn = u => !!u.dw && !u.alive && !u.wdOver && WD.t - (u.wdDead ?? -999) < u.dw.T;
function dwEnd(u, over, net) {   // he is dead now
  if (!u.dw) return; u.dw = null; if (over) { u.wdOver = true; if (!net && netLive()) NET.ev.push(['wf', MP.client ? u.hid : u.id]); } if (RAG.drag && RAG.drag.u === u) dwDrop();
}
{ const f = netEvents; netEvents = function (list, c) { f(list, c); if (!NET.ready || !MISSION || !Array.isArray(list)) return; for (const e of list) if (Array.isArray(e) && e[0] === 'wf') { const u = c ? netUnit(e[1]) : netFrom(e[1], c); if (u && u.kind === 'man' && !u.alive) { u.wdOver = true; dwEnd(u, false, true); if (c) NET.rel.push([c, ['wf', u.id]]); } } }; }
function dwMoan(u) {   // a low voice without words
  const s = AU.ctx && spot(u.pos, 1, 45); if (!s) return; const t = s.t, C = AU.ctx, T = rand(0.5, 1.15), b = 92 + (u.id * 13) % 40, o = C.createOscillator(), g = C.createGain(), a = C.createBiquadFilter(), e = C.createBiquadFilter(), h = C.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(b * 1.05, t); o.frequency.linearRampToValueAtTime(b * rand(1.15, 1.4), t + T * 0.35); o.frequency.linearRampToValueAtTime(b * 0.82, t + T);
  a.type = e.type = 'bandpass'; a.frequency.setValueAtTime(430, t); a.frequency.linearRampToValueAtTime(620, t + T * 0.4); a.frequency.linearRampToValueAtTime(380, t + T); a.Q.value = 5; e.frequency.value = rand(950, 1150); e.Q.value = 7; h.gain.value = 0.45;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.32, t + T * 0.25); g.gain.linearRampToValueAtTime(0.0001, t + T); o.connect(a); o.connect(e); a.connect(g); e.connect(h); h.connect(g); g.connect(s.n); o.start(t); o.stop(t + T + 0.05); burst(s.n, t, 'bandpass', 900, 0.8, T, 0.05, 0.1);
}
function dwTick(dt) {
  const c = camera.position; let near = 0; RAG.snd -= dt;
  for (const u of UNITS) {
    if (!u.dw || u.kind !== 'man') continue; if (u.alive) { u.dw = null; continue; } if (!dwIn(u)) { u.dw = null; continue; } u.deadT = Math.min(u.deadT || 0, 60); const W = u.dw, d = c.distanceToSquared(u.pos), left = 1 - (WD.t - u.wdDead) / W.T;
    if ((W.s -= dt) <= 0) { W.s = rand(5, 11); if (d < 2000 && RAG.snd <= 0) { RAG.snd = 1.3; dwMoan(u); } }
    if (!u.rg || d > 3000 || ++near > 6 || RAG.drag && RAG.drag.u === u) continue; if ((W.n -= dt) > 0) continue; W.n = rand(0.9, 2.6);
    const r = rgWake(u); if (!r || r.t < 1.2) continue; const k = 0.5 + 0.8 * left, q = Math.floor(rand(0, 4)), p = r.p, to = (i, j, s) => rgAdd(r, i, (p[j * 3] - p[i * 3]) * s, (p[j * 3 + 1] - p[i * 3 + 1]) * s + 0.9 * k, (p[j * 3 + 2] - p[i * 3 + 2]) * s);
    if (q < 2) { const l = q ? 11 : 9; to(l, q ? 3 : 2, 2.1 * k); } else if (q === 2) { const h = Math.random() < 0.5 ? 6 : 8; to(h, h === 6 ? 1 : 0, 2.4 * k); } else { const s = Math.random() < 0.5 ? 1 : -1; rgAdd(r, 2, 0, s * 0.8 * k, 0); rgAdd(r, 3, 0, -s * 0.8 * k, 0); rgAdd(r, 4, 0, 0.9 * k, 0); }   // a knee drawn up, a hand to the belly, a turn on the side
  }
}
{ const f = rayUnits; rayUnits = function (o, d, L, ig) {   // a bullet finds the wounded on the ground too
  const r = f(o, d, L, ig); let best = r ? r.t : L, w = null; for (const u of UNITS) { if (!u.dw || u.alive || u === ig || !u.rg) continue; const p = u.rg.p, x = (p[0] + p[3] + p[6] + p[9]) / 4 - o.x, y = (p[1] + p[4] + p[7] + p[10]) / 4 - o.y, z = (p[2] + p[5] + p[8] + p[11]) / 4 - o.z, t = x * d.x + y * d.y + z * d.z; if (t < 0 || t > best) continue; const e = x * x + y * y + z * z - t * t; if (e < 0.13) { best = t; w = u; } }
  return w ? { t: best, u: w, part: 'body' } : r;
}; }
// ---- E beside him ----
{ const f = nearestUse; nearestUse = function () {
  const b = f(), B = PL.body; if (!B || !B.alive || PL.veh || PL.ride || PL.swim || RAG.drag || b && b.kind === 'trap') return b; let u = null, bd = 1.9; for (const q of UNITS) if (q.kind === 'man' && !q.alive && q.rg && (dwIn(q) || q.side === B.side && wdNeed(q) === 'adr') && !q.mirror | (q.side !== B.side) && Math.abs(q.pos.y - B.pos.y) < 1.5) { const d = Math.hypot(q.pos.x - B.pos.x, q.pos.z - B.pos.z); if (d < bd) { bd = d; u = q; } }
  if (!u || b && b.d !== undefined && b.d < bd) return b; if (u.side === B.side) return u.remote || u.mirror ? b : { kind: 'mission', d: bd, time: 0.7, label: tr('dwDrag'), done: () => dwTake(u) };
  return { kind: 'mission', d: bd, time: 1.1, label: tr('dwKill'), done: () => { if (!dwIn(u)) return; SND.hit(u.pos); const r = rgWake(u); if (r) rgPush(r, 0, 0.5, 0); dwEnd(u, true); } };
}; }
function dwTake(u) { const r = rgWake(u); if (!r || u.alive) return; const p = r.p; RAG.drag = { u, x: (p[6] + p[9]) / 2, y: (p[7] + p[10]) / 2, z: (p[8] + p[11]) / 2, rx: 1, rz: 0, t: 0 }; /* held where he lies until the player's next step; from zero he was torn away to the middle of the map */ PL.zoom = false; PL.crouchT = false; PL.proneT = false; HUD.msg(tr('dwHow')); }
function dwDrop() { const D = RAG.drag; RAG.drag = null; if (D && !PL.veh && !PL.ride) VIEW.root.visible = true; }
{ const f = updatePlayer; updatePlayer = function (dt) {
  const D = RAG.drag, B = PL.body; if (!D) return f(dt); const u = D.u; if (!B || !B.alive || u.alive || !u.rg || !UNITS.includes(u) || PL.veh || PL.ride || PL.swim || PL.chute || B.kb || u.pos.distanceTo(B.pos) > 3.2) { dwDrop(); return f(dt); }
  D.t += dt; PL.switchT = Math.max(PL.switchT || 0, 0.2); PL.zoom = false; PL.crouchT = PL.proneT = false; const sh = KEY.ShiftLeft; KEY.ShiftLeft = false; const x = B.pos.x, z = B.pos.z; f(dt); KEY.ShiftLeft = sh; if (!RAG.drag || !B.alive) return;
  if (PL.onGround) { B.pos.x = x + (B.pos.x - x) * 0.42; B.pos.z = z + (B.pos.z - z) * 0.42; camera.position.x += (B.pos.x - camera.position.x) * 0; }
  const p = u.rg.p, sx = (p[6] + p[9]) / 2 - B.pos.x, sz = (p[8] + p[11]) / 2 - B.pos.z, l = Math.hypot(sx, sz) || 1; D.x = B.pos.x + sx / l * 0.62; D.z = B.pos.z + sz / l * 0.62; D.y = B.pos.y + 0.46; let rx = p[9] - p[6], rz = p[11] - p[8]; const q = Math.hypot(rx, rz) || 1; D.rx = rx / q; D.rz = rz / q;
  const r = rgWake(u); if (r) r.lvl = tnUnder(B.pos); u.wdDead = (u.wdDead || 0) + dt * 0.65; u.deadT = 0; VIEW.root.visible = false;   // held, he bleeds slower
}; }
{ const f = playerKey; playerKey = function (c) { if (RAG.drag && GAME.state === 'play') { if (c === 'KeyE' || c === 'Space' || c === 'KeyX') { if (RAG.drag.t > 0.3) { dwDrop(); RAG.noJ = c === 'Space'; } return; } if (c === 'KeyH') dwDrop(); else if (/^(Digit\d|Key[RGCZFTVQ])$/.test(c)) return; } return f(c); }; }
{ const f = updateOnFoot; updateOnFoot = function (...a) { if (!KEY.Space) RAG.noJ = false; if (!RAG.noJ) return f(...a); KEY.Space = false; try { return f(...a); } finally { KEY.Space = true; } }; }   // the press that let him go is not a jump
{ const f = supPrompt; supPrompt = function (p) { return RAG.drag ? tr('dwHow') : f(p); }; }
{ const f = updateUnits; updateUnits = function (dt) { f(dt); dwTick(dt); rgTick(dt); }; }
{ const f = clearWorld; clearWorld = function () { RAG.L.length = 0; RAG.drag = RAG.cam = null; RAG.hit = null; f(); }; }

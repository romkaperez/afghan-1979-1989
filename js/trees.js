'use strict';
// ======================= TREES ARE SOLID =======================
// A helicopter that brushes a crown is slowed and loses strength while its blades cut the branches; the hull against the trunk at
// speed is a crash. A plane loses a wing on a tree. Men walk round the trunks, wheels stop at them, tracks knock them down.
// Helicopters flown by the computer look for a clearing to land in.
const WOOD = { C: 8, m: new Map(), snd: 0, msg: 0 };
// from the shapes in nature.js: r the trunk; h0, h1 the crown from and to; R its widest half; cone: a fir
const WOOD_SH = { broad: { r: 0.42, h0: 3.2, h1: 11.6, R: 3.8 }, poplar: { r: 0.24, h0: 1.2, h1: 12.8, R: 1.3 }, fir: { r: 0.22, h0: 1.1, h1: 10.4, R: 2.7, cone: true } };
function woodAdd(M, n, S, L) { for (let i = 0; i < n; i++) { const o = i * 16, x = M[o + 12], z = M[o + 14], k = Math.floor(x / WOOD.C) * 10007 + Math.floor(z / WOOD.C), q = { x, y: M[o + 13], z, s: Math.hypot(M[o], M[o + 2]), v: M[o + 5], S, L, i }; const a = WOOD.m.get(k); if (a) a.push(q); else WOOD.m.set(k, [q]); } }
const _woodL = []; let drawMapWoods = () => {};
function woodNear(x, z, r) { _woodL.length = 0; const C = WOOD.C; for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++) { const a = WOOD.m.get(i * 10007 + j); if (a) for (const q of a) _woodL.push(q); } return _woodL; }
function woodR(q, y) {   // how wide the tree is at this height
  const S = q.S, h = (y - q.y) / q.v; if (h < -1 || h > S.h1) return 0; if (h < S.h0) return S.r * q.s;
  const t = (h - S.h0) / (S.h1 - S.h0); return Math.max(S.r * (1 - t), S.R * (S.cone ? 1 - t : Math.sin(clamp(t, 0.1, 0.97) * Math.PI) ** 0.6)) * q.s;
}
const treeSolid = p => woodNear(p.x, p.z, 4).some(q => Math.hypot(q.x - p.x, q.z - p.z) < woodR(q, p.y) * 0.6);
const treeNear = (x, z, r) => woodNear(x, z, r + 4).some(q => Math.hypot(q.x - x, q.z - z) < r + q.S.R * q.s * 0.7);
function treeFree(x, z, r = 7) {   // the nearest clearing, or the place itself
  for (let k = 0; k < 90; k++) { const a = k * 2.4, d = Math.sqrt(k) * 7, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (!treeNear(px, pz, r) && !evacWet(px, pz) && !collideCircle(V3(px, heightAt(px, pz), pz), 6)) return V3(px, 0, pz); } return V3(x, 0, z);
}
SND.leaves = function (pos, k = 1) { const s = spot(pos, 1.3 * k, 350); if (!s) return; for (let i = 0; i < 3; i++) { burst(s.n, s.t + i * 0.05, 'bandpass', rand(2200, 4200), 0.7, 0.16, 0.5); burst(s.n, s.t + i * 0.07, 'lowpass', rand(260, 420), 1, 0.06, 0.7); } };

// ---- the player's helicopter ----
function treeHeli(u, dt) {
  const v = u.vel.length(), H = u.m.half, body = Math.min(1.7, H.x), rot = clamp(H.z * 0.62, 3.5, 7); let cut = 0;
  for (const q of woodNear(u.pos.x, u.pos.z, rot + 5)) {
    const dx = u.pos.x - q.x, dz = u.pos.z - q.z, d = Math.hypot(dx, dz) || 0.01, core = Math.max(...[0.4, 1.5, 2.8].map(h => { const r = woodR(q, u.pos.y + h); return r > q.S.r * q.s ? r * 0.55 : r; }));
    if (core > 0 && d < core + body) {
      const into = -(u.vel.x * dx + u.vel.z * dz) / d;
      if (Math.max(into, -u.vel.y) > 11) { SND.leaves(u.pos, 1.4); HUD.msg(Lx({ ru: 'Врезался в дерево', uk: 'Врізався в дерево', en: 'You hit a tree' })); kill(u, null, 'crash'); return; }
      const p = core + body - d; u.pos.x += dx / d * p; u.pos.z += dz / d * p; if (into > 0) { u.vel.x += dx / d * into * 1.2; u.vel.z += dz / d * into * 1.2; } if (into > 3) damage(u, u.maxHp * into * 0.008, 'crash', null); cut = Math.max(cut, 0.5);
    }
    const r = Math.max(woodR(q, u.pos.y + 3.6), woodR(q, u.pos.y + 4.6)); if (r > 0 && d < r * 0.75 + rot) cut = Math.max(cut, clamp((r * 0.75 + rot - d) / 3, 0.25, 1));
  }
  if (!cut || v < 0.8 || !u.alive) return;
  u.vel.multiplyScalar(Math.max(0, 1 - dt * 1.6 * cut)); damage(u, u.maxHp * dt * cut * (0.05 + v * 0.006), 'crash', null); CAM.shake = Math.max(CAM.shake, 0.12 + 0.18 * cut);
  if ((WOOD.snd -= dt) <= 0) { WOOD.snd = 0.14; SND.leaves(u.pos); } if ((GAME.t || 0) > WOOD.msg) { WOOD.msg = (GAME.t || 0) + 5; HUD.warn(Lx({ ru: 'Лопасти рубят дерево!', uk: 'Лопаті рубають дерево!', en: 'The blades are cutting a tree!' })); }
}
const _woodHeli = flyHeli; flyHeli = function (u, dt) { _woodHeli(u, dt); if (u.alive && PL.veh === u) treeHeli(u, dt); };
// ---- planes flown by the player ----
const _woodTouch = airTouch; airTouch = function (u) {
  const r = _woodTouch(u); if (r || u !== PL.veh || u.pos.y - heightAt(u.pos.x, u.pos.z) > 40) return r;
  for (const q of airPoints(u)) if (treeSolid(u.root.localToWorld(_ap.copy(q.p)))) { SND.leaves(u.pos, 1.4); return q; } return null;
};
// ---- trees fall ----
// the matrix of the one tree is turned about its foot, in the batch near the camera and in its far tile; lying down it is pressed flat
const FELL = [], _flM = new THREE.Matrix4(), _flA = V3();
const woodTracks = u => u.cls === 'tank' || u.cls === 'ifv' || /^(m113|m901|m163|chap)$/.test(u.type);
function treePose(e, far) {
  const L = e.q.L, o = e.q.i * 16, M = L.M; _flM.makeRotationAxis(_flA.set(Math.cos(e.a), 0, -Math.sin(e.a)), e.r); const R = _flM.elements, B = e.m0;
  for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) M[o + c * 4 + k] = (R[k] * B[c * 4] + R[4 + k] * B[c * 4 + 1] + R[8 + k] * B[c * 4 + 2]) * (k === 1 ? e.k : 1);
  M[o + 13] = B[13] + 0.2 * e.r; treeShow(e.q, far);
}
function treeShow(q, far) {
  const L = q.L, o = q.i * 16, m = L.M.subarray(o, o + 16), I = L.ms[0].instanceMatrix, A = I.array; for (let k = 0; k < L.ms[0].count * 16; k += 16) if (A[k + 12] === m[12] && A[k + 14] === m[14]) { A.set(m, k); I.needsUpdate = true; break; }
  if (far) for (const f of L.far[L.ti[q.i]]) { f.instanceMatrix.array.set(m, L.tk[q.i] * 16); f.instanceMatrix.needsUpdate = true; }
}
const woodCell = q => Math.floor(q.x / WOOD.C) * 10007 + Math.floor(q.z / WOOD.C);
function treeFell(q, a, net, done) {   // a: where to, as atan2(x, z)
  const c = WOOD.m.get(woodCell(q)), j = c ? c.indexOf(q) : -1; if (j < 0 || !q.L || !q.L.ms) return; c.splice(j, 1);
  const S = q.S, h = (S.h0 + S.h1) / 2 * q.v, at = heightAt(q.x + Math.sin(a) * h, q.z + Math.cos(a) * h), o = q.i * 16;
  const e = { q, a, r: 0.04, w: 0.45, k: 1, m0: q.L.M.slice(o, o + 16), end: clamp(Math.PI / 2 - Math.atan2(at - q.y, h) - Math.min(0.3, S.R * q.s * 0.3 / h), 0.5, 2.2), on: true }; FELL.push(e);
  if (done) { e.r = e.end; e.k = 0.42; e.on = false; treePose(e, true); } else SND.crack(V3(q.x, q.y + 1, q.z));
  if (!net && netLive()) NET.ev.push(['tf', +q.x.toFixed(2), +q.z.toFixed(2), +a.toFixed(2)]);
}
function treeNet(e, c) { const x = +e[1], z = +e[2], a = +e[3]; if (!isFinite(x + z + a)) return; const q = woodNear(x, z, 0.5).find(q => Math.hypot(q.x - x, q.z - z) < 0.3); if (q) treeFell(q, a, true, !!e[4]); if (c) NET.rel.push([c, e]); }
function treeStep(dt) {
  for (const e of FELL) if (e.on) {
    if (e.r < e.end) { e.w += (0.25 + 1.5 * Math.sin(e.r)) * dt; e.r += e.w * dt; if (e.r >= e.end) { e.r = e.end; const p = V3(e.q.x + Math.sin(e.a) * 5, 0, e.q.z + Math.cos(e.a) * 5); p.y = heightAt(p.x, p.z) + 0.4; SND.leaves(p, 1.3); } }
    else { e.k = Math.max(0.42, e.k - dt * 1.6); if (e.k <= 0.42) e.on = false; }
    treePose(e, !e.on);
  }
}
function treeBack() {   // a new battle on the same map: they stand again
  for (const e of FELL) { const q = e.q; if (!NAT.near.includes(q.L)) continue; q.L.M.set(e.m0, q.i * 16); treeShow(q, true); const k = woodCell(q), c = WOOD.m.get(k); if (c) c.push(q); else WOOD.m.set(k, [q]); } FELL.length = 0;
}
function woodUnder(u) {   // a tree inside the hull of a machine the computer drives, or of one that was put there
  const H = u.m.half, fx = -Math.sin(u.yaw), fz = -Math.cos(u.yaw), s = u.speed < 0 ? -1 : 1, k = woodTracks(u) ? 1 : 0.7;
  for (const q of woodNear(u.pos.x, u.pos.z, H.z)) { const dx = q.x - u.pos.x, dz = q.z - u.pos.z; if (Math.abs(dx * fx + dz * fz) < Math.min(H.z, 3.6) * k && Math.abs(dx * fz - dz * fx) < Math.min(H.x, 1.7) * k) { treeFell(q, Math.atan2(fx * s, fz * s)); if (woodTracks(u)) u.speed *= 0.85; return; } }
}
const _flBlast = blast; blast = function (p, size, radius, dmg, ...a) {   // shells and bombs break the trees beside them
  _flBlast(p, size, radius, dmg, ...a); if (!(dmg >= 300) || p.y - heightAt(p.x, p.z) > 12) return; const R = clamp(size * 1.1, 2, 14); let n = 0;
  for (const q of [...woodNear(p.x, p.z, R)]) if (Math.hypot(q.x - p.x, q.z - p.z) < R && n++ < 24) treeFell(q, Math.atan2(q.x - p.x, q.z - p.z) + rand(-0.2, 0.2), true);
};
SND.crack = function (pos) { const s = spot(pos, 1.6, 420); if (!s) return; for (let i = 0; i < 4; i++) burst(s.n, s.t + i * rand(0.05, 0.14), 'bandpass', rand(700, 1900), 2.2, 0.05, 1.1); burst(s.n, s.t, 'lowpass', 300, 1, 0.16, 1); burst(s.n, s.t + 0.35, 'bandpass', 2600, 0.7, 0.9, 0.35); };
const _flPlayer = updatePlayer; updatePlayer = function (dt) { _flPlayer(dt); if (FELL.length) treeStep(dt); };
const _flClear = markClear; markClear = function () { _flClear(); treeBack(); };
// ---- men and vehicles ----
const _woodCol = collideCircle; collideCircle = function (p, r, h) {
  let hit = _woodCol(p, r, h); if (r > 0.6) return hit;
  for (const q of woodNear(p.x, p.z, 1.2)) { const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz) || 0.01, R = r + q.S.r * q.s * 0.8; if (d < R && p.y < q.y + 3 && p.y > q.y - 3) { p.x = q.x + dx / d * R; p.z = q.z + dz / d * R; hit = true; } } return hit;
};
const _woodDrive = driveVeh; driveVeh = function (u, ...a) {
  const ox = u.pos.x, oz = u.pos.z, r = _woodDrive(u, ...a), me = u === PL.veh; if (u.liftBy || u.hung) return r;
  if (Math.abs(u.speed) < 0.3) { if (u.woodX === undefined || Math.hypot(u.pos.x - u.woodX, u.pos.z - u.woodZ) > 1) { u.woodX = u.pos.x; u.woodZ = u.pos.z; woodUnder(u); } return r; }   // set down on a tree
  if (!me) { woodUnder(u); return r; }
  const s = Math.sign(u.speed), H = u.m.half, L = Math.min(H.z, 3.6), W = Math.min(H.x, 1.7), fx = -Math.sin(u.yaw), fz = -Math.cos(u.yaw), dt = a[a.length - 1];
  for (const q of woodNear(u.pos.x, u.pos.z, H.z + 1)) {
    const dx = q.x - u.pos.x, dz = q.z - u.pos.z, f = (dx * fx + dz * fz) * s, w = Math.abs(dx * fz - dz * fx), R = q.S.r * q.s * 0.7; if (f < 0 || f > L + R || w > W + R) continue;
    if (woodTracks(u)) { u.speed *= q.S === WOOD_SH.broad ? 0.6 : 0.78; CAM.shake = Math.max(CAM.shake, 0.22); treeFell(q, Math.atan2(fx * s, fz * s) + clamp((dx * fz - dz * fx) * s * 0.12, -0.3, 0.3)); }
    else if (f < L * 0.75 && w < W * 0.75) treeFell(q, Math.atan2(fx * s, fz * s));   // it was under the machine already
    else { u.pos.x = ox; u.pos.z = oz; const v = Math.abs(u.speed); if (v > 6) { CAM.shake = Math.max(CAM.shake, 0.3); damage(u, v * 1.5, 'crash', null); SND.leaves(u.pos); } u.speed *= -0.2; } break;
  }
  return r;
};

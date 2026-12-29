'use strict';
// ======================= A SHELTER FOR A VEHICLE =======================
// The shovel's biggest work (type 18): a room for a tank dug 2.2 m down, a long gentle ramp to it, a roof of logs under a metre of earth
// on posts. Pilots do not see what stands inside, blasts outside hardly reach it. It opens at the back, over the ramp.
const VD = { L: 5.6, W: 2.55, R: 5, D: 2.2, H: 1.2, p: null, hide: null };
DIG_MODES.push('vdug'); DIG_NEED.vdug = 25; DIG_TYPE.vdug = 18;
Object.assign(STR.ru, { dm_vdug: 'блиндаж для техники', digVdug: 'Копаешь блиндаж для техники…', digVdugOk: 'Блиндаж для техники готов: заезжай по спуску под крышу' });
Object.assign(STR.uk, { dm_vdug: 'бліндаж для техніки', digVdug: 'Копаєш бліндаж для техніки…', digVdugOk: 'Бліндаж для техніки готовий: заїжджай спуском під дах' });
Object.assign(STR.en, { dm_vdug: 'shelter for a vehicle', digVdug: 'Digging a shelter for a vehicle…', digVdugOk: 'The shelter is ready: drive down the ramp under the roof' });
// one normal where the faces of the heap meet, so it looks like loose earth
function vdSmooth(g) {
  const p = g.attributes.position, n = g.attributes.normal, m = new Map(), key = i => Math.round(p.getX(i) * 50) + ',' + Math.round(p.getY(i) * 50) + ',' + Math.round(p.getZ(i) * 50);
  for (let i = 0; i < p.count; i++) { const k = key(i), q = m.get(k) || m.set(k, V3()).get(k); q.x += n.getX(i); q.y += n.getY(i); q.z += n.getZ(i); }
  for (let i = 0; i < p.count; i++) { const q = m.get(key(i)); const l = q.length() || 1; n.setXYZ(i, q.x / l, q.y / l, q.z / l); }
}
// the bushes and small stones that stood here are gone
function vdClear(D) {
  const { L, W, R } = VD, inside = (x, z) => { const dx = x - D.x, dz = z - D.z, b = dx * D.fx + dz * D.fz; return Math.abs(-dx * D.fz + dz * D.fx) < W + 3 && b > -L - 2 * R - 1.2 && b < L + 3; };
  for (const V of VEGM) if (Math.hypot(V.s.center.x - D.x, V.s.center.z - D.z) < V.s.radius + 20) for (const o of [V.hi, V.lo]) if (o) { const A = o.instanceMatrix.array; let hit = false; for (let i = 0; i < o.count * 16; i += 16) if (A[i + 5] && inside(A[i + 12], A[i + 14])) { for (let e = 0; e < 11; e++) A[i + e] = 0; hit = true; } if (hit) o.instanceMatrix.needsUpdate = true; }
  for (const [k, l] of VEG) if (l.some(v => inside(v[0], v[1]))) VEG.set(k, l.filter(v => !inside(v[0], v[1])));
}
const _vdBuild = digBuild;
digBuild = function (type, x, y, z, yaw, remote) {
  if (type !== 18) return _vdBuild(type, x, y, z, yaw, remote);
  if (remote && DIG.list.some(D => D.k6 === 18 && Math.abs(D.x - x) < 0.1 && Math.abs(D.z - z) < 0.1)) return null;
  x = +x.toFixed(4); z = +z.toFixed(4); yaw = +(Math.round(yaw / (Math.PI / 2)) * Math.PI / 2).toFixed(4); if (!remote && netLive()) NET.ev.push(['dg', 18, x, 0, z, yaw]);
  if (DIG.list.length >= DIG.max) { digRemove(DIG.list.shift()); hashBuildings(); }
  const { L, W, R, D: d, H } = VD, fx = Math.round(-Math.sin(yaw)), fz = Math.round(-Math.cos(yaw)), rx = -fz, rz = fx;
  const D = { type: 18, k6: 18, yy: 0, x, z, yaw, fx, fz, far: L + 2 * R + 5, g: new THREE.Group(), top: new THREE.Group(), solids: [], pits: [], roofs: [], pm: null, sd: remote ? null : PL.side }; D.g.add(D.top);
  const P = (a, b) => [x + rx * a + fx * b, z + rz * a + fz * b], G = (a, b) => groundH(...P(a, b));
  for (const [o, hl, d0] of [[0, L, d], [-L - R + 0.01, R, 0]]) { const p = { cx: x + fx * o, cz: z + fz * o, ax: fx, az: fz, hl, hw: W, d0, d1: d, D }; D.pits.push(p); PIT.list.push(p); }
  let s = -1e9; for (let b = -L; b <= L + 0.01; b += L / 4) for (const a of [-W, 0, W]) s = Math.max(s, G(a, b)); const c = s + H; D.c = c;   // c: the underside of the logs
  const wood = [], earth = [], deck = [];
  const box = (M, a, b, y0, y1, wa, wb) => { const g = new THREE.BoxGeometry(Math.abs(rx) * wa + Math.abs(fx) * wb, y1 - y0, Math.abs(rz) * wa + Math.abs(fz) * wb), [px, pz] = P(a, b); g.translate(px, (y0 + y1) / 2, pz); M.push(g); };
  const log = (M, a, b, y, r, len, k) => { const g = new THREE.CylinderGeometry(r, r, len, 7); g.rotateZ(Math.PI / 2); if (rx === 0) g.rotateY(Math.PI / 2); const [px, pz] = P(a, b); g.translate(px, y + 0.015 * Math.sin(k * 7.1), pz); M.push(g); };
  // the logs lie side by side across the room, the earth on top is heaped
  const nl = Math.round((2 * L + 0.5) / 0.3); for (let i = 0; i <= nl; i++) log(deck, 0, -L + i * (2 * L + 0.4) / nl, c + 0.15, 0.155, 2 * W + 1.3, i);
  // posts along the walls with a beam on them, planks above the ground
  for (const e of [-1, 1]) { for (let i = 0; i < 6; i++) { const b = -L + 0.12 + i * (2 * L - 0.24) / 5; box(wood, e * (W - 0.1), b, G(e * (W - 0.1), b) - d - 0.05, c - 0.16, 0.19, 0.19); } box(wood, e * (W - 0.1), 0, c - 0.18, c, 0.22, 2 * L); }
  const lowS = Math.min(...[-1, 1].flatMap(e => [-L, -L / 2, 0, L / 2, L].map(b => G(e * (W + 0.1), b)))) - 0.15, np = Math.max(2, Math.ceil((c - lowS) / 0.27)), ph = (c - lowS) / np;
  for (let i = 0; i < np; i++) { const y0 = lowS + i * ph, y1 = y0 + ph - 0.015; for (const e of [-1, 1]) box(wood, e * (W + 0.05), 0, y0, y1, 0.07, 2 * L); box(wood, 0, L + 0.05, y0, y1, 2 * W + 0.1, 0.07); }
  box(wood, 0, -L + 0.05, c - 0.1, c + 0.42, 2 * W + 1.6, 0.22);   // the beam over the way in, and the ends of the banks beside it
  for (const e of [-1, 1]) for (let i = 0; i < np; i++) box(wood, e * (W + 0.95), -L - 0.02, lowS + i * ph, lowS + (i + 1) * ph - 0.015, 1.8, 0.08);
  // the earth: a cap over the logs and banks on three sides down to the ground outside
  const ps = [], uv = [], tri = (...q) => { for (let i = 0; i < q.length; i += 3) { const [A, B, C] = q.slice(i, i + 3); if ((B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]) < 0) { q[i + 1] = C; q[i + 2] = B; } } for (const [px, py, pz] of q) { ps.push(px, py, pz); uv.push((px + py * 0.5) / 2.5, (pz + py * 0.5) / 2.5); } }, Q = (A, B, C, E) => tri(A, B, C, A, C, E);
  const lump = (a, b) => 0.09 * Math.sin(a * 2.3 + x) + 0.08 * Math.sin(b * 1.7 + z) + 0.05 * Math.sin((a - b) * 4.1);
  const T = (a, b) => { const [px, pz] = P(a, b), ka = clamp((W + 0.75 - Math.abs(a)) / 1.2, 0, 1), kf = clamp((L + 0.6 - b) / 1.2, 0, 1); return [px, c + 0.3 + 0.62 * Math.min(1, Math.sqrt(Math.min(ka, kf)) + 0.25) + lump(a, b), pz]; };
  const F = (a, b) => { const [px, pz] = P(a, b); return [px, groundH(px, pz) - 0.12, pz]; };
  const na = 8, nb = 14, A = W + 0.8, B0 = -L - 0.05, B1 = L + 0.65, ga = i => -A + 2 * A * i / na, gb = j => B0 + (B1 - B0) * j / nb;
  for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) Q(T(ga(i), gb(j)), T(ga(i + 1), gb(j)), T(ga(i + 1), gb(j + 1)), T(ga(i), gb(j + 1)));
  const out = 2.1, mid = (U, V, a, b) => [(U[0] + V[0]) / 2, (U[1] + V[1]) / 2 + 0.22 + lump(a * 1.3, b * 1.3), (U[2] + V[2]) / 2];
  for (const e of [-1, 1]) for (let j = 0; j < nb; j++) {
    const b = gb(j), q = gb(j + 1), of = v => v > L ? v + (v - L) * out / 0.65 : v, U0 = T(e * A, b), U1 = T(e * A, q), V0 = F(e * (A + out), of(b)), V1 = F(e * (A + out), of(q)), M0 = mid(U0, V0, e * A, b), M1 = mid(U1, V1, e * A, q); Q(U0, U1, M1, M0); Q(M0, M1, V1, V0);
    if (!j) { const K = F(e * A, b); tri(U0, M0, K); tri(M0, V0, K); }
  }
  for (let i = 0; i < na; i++) { const a = ga(i), q = ga(i + 1), k = (A + out) / A, U0 = T(a, B1), U1 = T(q, B1), V0 = F(a * k, B1 + out), V1 = F(q * k, B1 + out), M0 = i ? mid(U0, V0, a, B1) : mid(U0, V0, -A, B1), M1 = mid(U1, V1, i < na - 1 ? q : A, B1); Q(U0, U1, M1, M0); Q(M0, M1, V1, V0); }
  for (let i = 0; i < na; i++) { const a = ga(i), q = ga(i + 1), [x0, z0] = P(a, B0), [x1, z1] = P(q, B0); Q(T(a, B0), T(q, B0), [x1, c + 0.28, z1], [x0, c + 0.28, z0]); }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); vdSmooth(g); earth.push(g); }
  {   // the turf at the start of the ramp
    const e = -L - 2 * R + 0.03, q = [], w = [], n = 8; for (let i = 0; i < n; i++) { const a0 = -W + 2 * W * i / n, a1 = -W + 2 * W * (i + 1) / n, U = (a, b, h) => { const [px, pz] = P(a, b); return [px, groundH(px, pz) + h, pz]; }, k = [U(a0, e, 0.01), U(a1, e, 0.01), U(a1, e - 1.2, -0.5), U(a0, e - 1.2, -0.5)]; for (const j of [0, 1, 2, 0, 2, 3]) { q.push(...k[j]); w.push(k[j][0] / 2.5, k[j][2] / 2.5); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(w, 2)); g.computeVertexNormals(); const o = new THREE.Mesh(g, DIG_MAT.pit); o.receiveShadow = true; D.g.add(o);
  }
  const put = (l, m, to) => { const g = l.length > 1 ? THREE.BufferGeometryUtils.mergeBufferGeometries(l) : l[0], o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; to.add(o); };
  put(wood, MAT.wood, D.g); put(deck, MAT.wood, D.top); put(earth, DIG_MAT.pit, D.top);
  // what stops men, bullets and wheels: the roof and the banks (each a box along the axes)
  const sol = (a0, a1, b0, b1, y0, y1) => { const [xa, za] = P(a0, b0), [xb, zb] = P(a1, b1), b = digSolid(Math.min(xa, xb), Math.max(xa, xb), Math.min(za, zb), Math.max(za, zb), y0, y1); delete b.low; D.solids.push(b); return b; };
  const rf = sol(-A, A, -L, L + 0.6, c, c + 0.95), Rf = { x0: rf.x0, x1: rf.x1, z0: rf.z0, z1: rf.z1, y0: c, top: c + 0.95 }; D.roofs.push(Rf); PIT.roofs.push(Rf);
  for (const e of [-1, 1]) sol(e * (W + 0.02), e * (W + 1.5), -L, L + 1.4, lowS, c); sol(-W, W, L + 0.02, L + 1.4, lowS, c);
  vdClear(D); scene.add(D.g); DIG.list.push(D); TRP.pits.push(D); pitHash(); for (const E of DIG.list) if (E.pits.length && Math.hypot(E.x - x, E.z - z) < 26) pitMesh(E); PIT.upT = 0;
  for (const e of [-1, 1]) { const [px, pz] = P(e * (W - 0.35), L - 0.5); lampAdd('lantern', px, heightAt(px, pz) + 0.01, pz); }
  return D;
};
const _vdCheck = digCheck;
digCheck = function (kind, x, z, yaw) {
  if (kind !== 'vdug') return _vdCheck(kind, x, z, yaw);
  const { L, W, R } = VD, fx = Math.round(-Math.sin(yaw)), fz = Math.round(-Math.cos(yaw)); let lo = 1e9, hi = -1e9;
  for (let b = -L - 2 * R; b <= L + 2.6; b += 1.9) for (const a of [-W - 2, -W / 2, W / 2, W + 2]) {
    const px = x - fz * a + fx * b, pz = z + fx * a + fz * b, g = groundH(px, pz); if (waterAt(px, pz) - g > -0.3) return 'digWater'; if (Math.abs(px - roadX(pz)) < 6) return 'digRoad'; if (g - heightAt(px, pz) > 0.1) return 'digMeets'; if (treeNear(px, pz, 0.3)) return 'digBlocked';
    if (b > -L - 1) { lo = Math.min(lo, g); hi = Math.max(hi, g); }
    for (const q of bldNear(px, pz)) if (q.y1 > g + 0.3 && !q.low && px + 1 > q.x0 && px - 1 < q.x1 && pz + 1 > q.z0 && pz - 1 < q.z1) return 'digBlocked';
  }
  return hi - lo > 1.9 ? 'digSteep' : null;
};

// ---- a vehicle in it ----
const vdAt = p => { for (const D of TRP.pits) if (D.k6 === 18) { const dx = p.x - D.x, dz = p.z - D.z, b = dx * D.fx + dz * D.fz, a = -dx * D.fz + dz * D.fx; if (Math.abs(a) < VD.W && Math.abs(b) < VD.L + 0.5 && p.y < D.c) return { D, a, b }; } return null; };
const _vdDrive = driveVeh;
driveVeh = function (u, thr, steer, dt) {
  const was = TRP.pits.length ? vdAt(u.pos) : null, r = _vdDrive(u, thr, steer, dt); if (!was) return r;
  // the walls hold it: it moves along the room, nose or tail first
  const D = was.D, dx = u.pos.x - D.x, dz = u.pos.z - D.z, H = u.m.half, la = Math.max(0, VD.W - 0.22 - H.x), gun = u.m.muz ? u.m.muz.getWorldPosition(V3()).sub(u.pos) : null, lb = VD.L - 0.1 - Math.min(Math.max(H.z, gun ? gun.x * D.fx + gun.z * D.fz : 0), VD.L + 1.6), b = Math.min(lb, dx * D.fx + dz * D.fz), a = clamp(-dx * D.fz + dz * D.fx, -la, la);
  if (dx * D.fx + dz * D.fz > lb) u.speed = Math.min(0, u.speed * Math.sign(-Math.sin(u.yaw) * D.fx - Math.cos(u.yaw) * D.fz)) * Math.sign(-Math.sin(u.yaw) * D.fx - Math.cos(u.yaw) * D.fz);
  const ax = Math.abs(wrapA(u.yaw - D.yaw)) < Math.PI / 2 ? D.yaw : D.yaw + Math.PI, off = wrapA(u.yaw - ax); if (Math.abs(off) > 0.05) u.yaw = ax + clamp(off, -Math.max(0.05, Math.abs(off) - dt * 1.5), Math.max(0.05, Math.abs(off) - dt * 1.5));
  u.pos.x = D.x + D.fx * b - D.fz * a; u.pos.z = D.z + D.fz * b + D.fx * a; placeVeh(u, dt); return r;
};
// a blast outside hardly reaches what stands in the shelter
const _vdBlast = blast; blast = function (p, ...a) { const w = VD.p; VD.p = p; try { return _vdBlast(p, ...a); } finally { VD.p = w; } };
const _vdDmg = damage;
damage = function (u, amount, ...a) {
  if (VD.p && u.kind === 'veh' && TRP.pits.length) { const q = vdAt(u.pos); if (q) { const i = vdAt(VD.p); if (!i || i.D !== q.D) { const dx = VD.p.x - q.D.x, dz = VD.p.z - q.D.z; amount *= Math.abs(dx) < 7 && Math.abs(dz) < 7 ? 0.35 : 0.08; } } }
  return _vdDmg(u, amount, ...a);
};
// from the air nobody sees it
const _vdFind = findTarget;
findTarget = function (u, r, f) { return TRP.pits.length && isAir(u) ? _vdFind(u, r, t => !(t.kind === 'veh' && vdAt(t.pos)) && (!f || f(t))) : _vdFind(u, r, f); };
// looking at your own machine from outside, the roof over it is not drawn
const _vdVeh = updateInVeh;
updateInVeh = function (dt) {
  _vdVeh(dt); const u = PL.veh, q = u && TRP.pits.length ? vdAt(u.pos) : null, D = q && PL.cam !== 'fp' && !MOUSE.r ? q.D : null;
  if (VD.hide && VD.hide !== D) { VD.hide.top.visible = true; VD.hide = null; } if (D) { VD.hide = D; D.top.visible = false; }
};
const _vdExit = exitVeh; exitVeh = function (...a) { if (VD.hide) { VD.hide.top.visible = true; VD.hide = null; } return _vdExit(...a); };

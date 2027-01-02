'use strict';
// ======================= GLASS IN THE WINDOWS OF KABUL =======================
// Every window of the open entrances has a frame with panes. A bullet cracks the glass or knocks it out, a grenade flies through it, a blast breaks the windows all
// round, the near ones first. The splinters fall inside and out and ring; whoever climbs through a whole window is heard, and the enemies near him look round.
// O.gl: what is left of each window of an entrance. State: 0 whole, 1 cracked, 2 splinters in the frame, 3 an empty frame. Drawn in a few instanced meshes.
const PNE = { max: 900, far: 230, dirty: true, n: 0, key: '', q: [], L: [], m: null, snd: 0, S: [], si: 0, sn: 260, sm: null, d: 0.12, _a: [0, 0], _b: [0, 0] };
const PN_J = [[1, -1], [1, 0], [1, 1], [-1, -1], [-1, 1]];   // side, bay
function pnGet(O) {   // after years of war some are broken already, always the same ones
  if (O.gl) return O.gl; const n = O.n * 5, a = O.gl = { s: new Uint8Array(n), h: new Map() }; for (let i = 0; i < n; i++) { const r = Math.abs(Math.sin((O.x * 12.9 + O.z * 78.2 + i * 37.7)) * 43758.5) % 1; a.s[i] = i === 1 ? 9 : r < 0.07 ? 3 : r < 0.14 ? 2 : 0; } return a;
}
const pnAt = (O, i) => { const k = Math.floor(i / 5), [e, b] = PN_J[i % 5], p = O.W(O.U + b * CT_BAY, e * (O.hD - PNE.d), 0); return { x: p[0], y: CT.y + k * CT_FL + 1.575, z: p[2], e, k }; };
// a way through the air from a to b: the pane it goes through is hit; true when there was glass
function pnSeg(ax, ay, az, bx, by, bz, pw) {
  const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), z0 = Math.min(az, bz), z1 = Math.max(az, bz); let hit = false; if (Math.max(ay, by) < CT.y) return false;
  for (const H of CT.H) {
    const b = H.b; if (x1 < b.x0 || x0 > b.x1 || z1 < b.z0 || z0 > b.z1 || Math.min(ay, by) > b.y1) continue;
    for (const O of H.L) {
      const c = O.b; if (x1 < c.x0 || x0 > c.x1 || z1 < c.z0 || z0 > c.z1 || ctGone(O)) continue; const A = O.loc({ x: ax, z: az }), B = O.loc({ x: bx, z: bz });
      for (const e of [1, -1]) {
        const P = e * (O.hD - PNE.d), f = A[1] - P, g = B[1] - P; if (f * g >= 0) continue; const t = f / (f - g), u = A[0] + (B[0] - A[0]) * t - O.U, y = ay + (by - ay) * t - CT.y, k = Math.floor(y / CT_FL), v = y - k * CT_FL, i = Math.round(u / CT_BAY);
        if (k < 0 || k >= O.n || v < 0.85 || v > 2.3 || Math.abs(i) > 1 || Math.abs(u - i * CT_BAY) > 0.74 || e < 0 && !i) continue; const j = k * 5 + (e > 0 ? i + 1 : i < 0 ? 3 : 4); if (pnHit(O, j, u - i * CT_BAY, v - 1.575, pw, -Math.sign(f))) hit = true;
      }
    }
  }
  return hit;
}
function pnHit(O, j, u, v, pw, dir) {
  const G = pnGet(O), s = G.s[j]; if (s > 1) { if (pw >= 2 && s === 2) { G.s[j] = 3; PNE.dirty = true; } return false; } const h = G.h.get(j) || []; h.push([u, v]);
  if (pw >= 1 || Math.random() < 0.3 + 0.25 * h.length) pnBreak(O, j, pw >= 2 ? 3 : 2, dir); else { G.h.set(j, h); G.s[j] = 1; PNE.dirty = true; const p = pnAt(O, j); pnSound(p, 0.35); } return true;
}
function pnBreak(O, j, to, dir = 0) {
  const G = pnGet(O), s = G.s[j]; if (s > 1) { if (to > s && s < 9) { G.s[j] = to; PNE.dirty = true; } return; } G.s[j] = to; G.h.delete(j); PNE.dirty = true; const p = pnAt(O, j), c = camera.position, d = Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z); pnSound(p, 1);
  if (d > 75) return; const a = pnAxes(O, p.e), n = d < 22 ? 26 : d < 45 ? 14 : 7;
  for (let i = 0; i < n; i++) { const S = PNE.S[PNE.si] || (PNE.S[PNE.si] = { p: V3(), v: V3(), r: V3(), w: V3() }); PNE.si = (PNE.si + 1) % PNE.sn; const u = rand(-0.7, 0.7), q = rand(-0.68, 0.68), o = dir ? dir * (Math.random() < 0.8 ? 1 : -1) : Math.random() < 0.5 ? 1 : -1, sp = rand(0.3, 2.6);
    S.p.set(p.x + a.u[0] * u, p.y + q, p.z + a.u[1] * u); S.v.set(a.w[0] * o * sp + rand(-0.5, 0.5), rand(-0.6, 1), a.w[1] * o * sp + rand(-0.5, 0.5)); S.r.set(rand(0, 6), rand(0, 6), rand(0, 6)); S.w.set(rand(-9, 9), rand(-9, 9), rand(-9, 9)); S.k = rand(0.5, 1.5); S.t = 0; S.T = rand(7, 14); S.on = true; S.O = O; S.P = p.e * (O.hD - PNE.d); S.e = p.e; S.fl = CT.y + p.k * CT_FL + (p.k ? 0.01 : 0.13); S.lie = false; }
}
const pnAxes = (O, e) => { const o = O.W(0, 0, 0), u = O.W(1, 0, 0), w = O.W(0, 1, 0); return { u: [u[0] - o[0], u[2] - o[2]], w: [w[0] - o[0], w[2] - o[2]], e }; };
function pnSound(p, k) {
  const now = GAME.t; if (!AU.ctx || now < PNE.snd && Math.random() < 0.75) return; PNE.snd = now + 0.07; const s = spot(_v3.set(p.x, p.y, p.z), 1.15 * k, 170); if (!s) return;
  burst(s.n, s.t, 'highpass', 3600, 0.8, 0.09 + 0.16 * k, 0.55); if (k < 0.6) { tone(s.n, s.t, 'sine', rand(3800, 5200), rand(3000, 3600), 0.09, 0.16); return; }
  burst(s.n, s.t, 'bandpass', 1900, 1.1, 0.07, 0.4); const fall = Math.sqrt(2 * Math.min(4, 1 + p.k * 3) / 9.8); for (let i = 0; i < 9; i++) { const f = rand(2400, 7200); tone(s.n, s.t + (i < 3 ? rand(0, 0.1) : fall + rand(0, 0.45)), 'sine', f, f * 0.93, rand(0.06, 0.2), rand(0.05, 0.16), 0.001); } burst(s.n, s.t + fall, 'highpass', 4800, 0.8, 0.28, 0.2, 0.01);
}
function pnNoise(p, R) { for (const u of UNITS) if (u.kind === 'man' && u.alive && u.ai && !u.isPlayer && !u.inVeh && u.side !== PL.side && u.pos.distanceToSquared(p) < R * R) { const A = u.ai; A.alert = Math.max(A.alert || 0, 4); if (!A.target) { u.seeP = Math.max(u.seeP || 0, 0.45); u.yaw = angLerp(u.yaw, Math.atan2(-(p.x - u.pos.x), -(p.z - u.pos.z)), 0.7); } } }
// ---- what breaks it ----
{ const f = bulStep; bulStep = function (b, dt) {
  if (!CT.on) return f(b, dt); let x = b.p.x, y = b.p.y, z = b.p.z; if (!b.pnS) { b.pnS = 1; const l = b.v.length() || 1, k = 0.9 / l; x -= b.v.x * k; y -= b.v.y * k; z -= b.v.z * k; }   // from the shooter's shoulder on: he may stand at the window himself
  f(b, dt); const c = camera.position; if (Math.abs(x - c.x) < PNE.far && Math.abs(z - c.z) < PNE.far) pnSeg(x, y, z, b.p.x, b.p.y, b.p.z, b.C.kind === 'hmg' ? 1 : 0);
}; }
{ const f = updateProjectiles; updateProjectiles = function (dt) {
  if (!CT.on) return f(dt); for (const p of PROJ) if (p.S.bounce) (p.pnP || (p.pnP = V3())).copy(p.pos); f(dt);
  for (const p of PROJ) if (p.S.bounce && p.pnP && pnSeg(p.pnP.x, p.pnP.y, p.pnP.z, p.pos.x, p.pos.y, p.pos.z, 1)) p.vel.multiplyScalar(0.8);
}; }
{ const f = blast; blast = function (p, size, radius, dmg, ...a) {
  const x = p.x, y = p.y, z = p.z, r = f(p, size, radius, dmg, ...a); if (!CT.on || !(dmg > 20)) return r; const R = clamp(size * 8, 6, 260);
  for (const O of CT.O) { if (O.site || !O.W || ctGone(O) || Math.hypot(Math.max(O.b.x0 - x, 0, x - O.b.x1), Math.max(O.b.z0 - z, 0, z - O.b.z1)) > R) continue; const G = pnGet(O);
    for (let i = 0; i < G.s.length; i++) { if (G.s[i] > 1) continue; const q = pnAt(O, i), d = Math.hypot(q.x - x, q.y - y, q.z - z); if (d > R) continue; const w = pnAxes(O).w, out = ((x - q.x) * w[0] + (z - q.z) * w[1]) * q.e; if (Math.random() < (1 - (d / R) ** 2) * (out < 0 && d > 6 ? 0.5 : 1) * 1.15) PNE.q.push({ t: GAME.t + d / 343, O, i, to: d < R * 0.3 ? 3 : 2, dir: out > 0 ? -q.e : q.e }); } } return r;
}; }
{ const f = wjGo; wjGo = function (B, J) { const r = f(B, J); if (CT.on && !J.low) { const a = J.at(-CT_TH - 0.3), b = J.at(0.3), y = J.y + 0.7, whole = pnSeg(a.x, y, a.z, b.x, y, b.z, 2); if (whole) pnNoise(B.pos, 30); } return r; }; }
// ---- drawing ----
function pnMake() {
  const W = 1.5, H = 1.45, bar = (w, h, x, y, d = 0.06) => { const g = BOX(w, h, d).toNonIndexed(); g.translate(x, y, 0); return g; }, join = L => { const P = [], N = []; for (const g of L) { P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g; };
  const frame = join([bar(W, 0.06, 0, H / 2 - 0.03), bar(W, 0.06, 0, -H / 2 + 0.03), bar(0.06, H, -W / 2 + 0.03, 0), bar(0.06, H, W / 2 - 0.03, 0)]), mid = join([bar(0.05, H - 0.1, 0, 0, 0.045), bar(W / 2 - 0.05, 0.045, W / 4, 0.22, 0.045), bar(0.02, 0.09, 0.05, -0.1, 0.09)]), pane = new THREE.PlaneGeometry(W - 0.1, H - 0.1);
  const tri = L => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); g.computeVertexNormals(); return g; }, T = [], X = W / 2 - 0.05, Y = H / 2 - 0.05; let sd = 7; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  for (const [n, f] of [[9, t => [lerp(-X, X, t), -Y, 0, 1]], [6, t => [lerp(-X, X, t), Y, 0, -1]], [7, t => [-X, lerp(-Y, Y, t), 1, 0]], [7, t => [X, lerp(-Y, Y, t), -1, 0]]]) for (let i = 0; i < n; i++) { const a = f(i / n), b = f((i + 0.6 + R() * 0.5) / n), m = f((i + R()) / n), l = 0.05 + R() ** 2 * 0.34; T.push(a[0], a[1], 0, b[0], b[1], 0, m[0] + m[2] * l + (R() - 0.5) * 0.08, m[1] + m[3] * l, 0); }   // what stays in the frame
  const K = []; for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + R() * 0.4, l = 0.1 + R() * 0.22, w = 0.0035; K.push(Math.sin(a) * w, -Math.cos(a) * w, 0, -Math.sin(a) * w, Math.cos(a) * w, 0, Math.cos(a) * l, Math.sin(a) * l, 0); } for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, b = (i + 1) / 8 * 6.283; K.push(0, 0, 0, Math.cos(a) * 0.016, Math.sin(a) * 0.016, 0, Math.cos(b) * 0.016, Math.sin(b) * 0.016, 0); }
  const wood = new THREE.MeshStandardMaterial({ color: 0xb9b4a6, roughness: 0.75 }), gl = new THREE.MeshStandardMaterial({ color: 0x9db4b8, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide }), sh = new THREE.MeshStandardMaterial({ color: 0xb8cccd, roughness: 0.1, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }), cr = new THREE.MeshBasicMaterial({ color: 0xdfe8e6, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide });
  const I = (g, m, n, o = 0) => { const q = new THREE.InstancedMesh(g, m, n); q.count = 0; q.frustumCulled = false; q.renderOrder = o; return q; }; PNE.m = { frame: I(frame, wood, PNE.max), mid: I(mid, wood, PNE.max), pane: I(pane, gl, PNE.max, 2), left: I(tri(T), sh, PNE.max, 2), crack: I(tri(K), cr, 500, 3) };
  PNE.sm = I(tri([-0.05, -0.04, 0, 0.055, -0.02, 0, -0.01, 0.07, 0]), sh, PNE.sn, 2);
}
const _pnM = new THREE.Matrix4(), _pnX = V3(), _pnY = V3(0, 1, 0), _pnZ = V3(), _pnQ = new THREE.Quaternion(), _pnE = new THREE.Euler(), _pnS = V3();
function pnBuild(list) {
  if (!PNE.m) pnMake(); const M = PNE.m, n = { frame: 0, mid: 0, pane: 0, left: 0, crack: 0 }, put = k => { if (n[k] < M[k].instanceMatrix.count) M[k].setMatrixAt(n[k]++, _pnM); };
  for (const O of list) { const G = pnGet(O); for (let i = 0; i < G.s.length; i++) { const s = G.s[i]; if (s === 9) continue; const p = pnAt(O, i), a = pnAxes(O); _pnZ.set(a.w[0] * p.e, 0, a.w[1] * p.e); _pnX.crossVectors(_pnY, _pnZ); _pnM.makeBasis(_pnX, _pnY, _pnZ).setPosition(p.x, p.y, p.z); put('frame'); if (s < 3) put('mid'); if (s < 2) put('pane'); else if (s === 2) put('left');
    if (s === 1) { const sg = _pnX.x * a.u[0] + _pnX.z * a.u[1]; for (const [u, v] of G.h.get(i) || []) { _pnM.setPosition(p.x + a.u[0] * u + _pnZ.x * 0.004, p.y + v, p.z + a.u[1] * u + _pnZ.z * 0.004); put('crack'); } } } }
  for (const k in M) { M[k].count = n[k]; M[k].instanceMatrix.needsUpdate = true; if (!M[k].parent) scene.add(M[k]); } PNE.n = n.frame;
}
function pnTick(dt) {
  if (!CT.on) { if (PNE.m) for (const k in PNE.m) PNE.m[k].count = 0; if (PNE.sm) PNE.sm.count = 0; PNE.key = ''; return; }
  if (PNE.q.length) { const now = GAME.t; let n = 0; PNE.q = PNE.q.filter(q => { if (q.t > now || n > 40) return true; n++; if (!ctGone(q.O)) pnBreak(q.O, q.i, q.to, q.dir); return false; }); }
  let key = 0, c = 0; for (let i = 0; i < CT.O.length; i++) if (CT.O[i].on && !CT.O[i].site) { key = (key * 31 + i + 1) % 1000003; c++; } key += ':' + c; if (PNE.dirty || key !== PNE.key) { PNE.dirty = false; PNE.key = key; pnBuild(CT.O.filter(O => O.on && !O.site && O.W)); }
  const S = PNE.S, sm = PNE.sm; if (!S.length || !sm) return; let n = 0;
  for (const q of S) { if (!q.on) continue; if ((q.t += dt) > q.T) { q.on = false; continue; }
    if (!q.lie) { q.v.y -= 9.8 * dt; q.p.addScaledVector(q.v, dt); q.r.addScaledVector(q.w, dt); const w = q.O.loc(q.p)[1], gy = (w - q.P) * q.e > 0 ? CT.y + 0.03 : q.fl; if (q.p.y < gy + 0.012) { q.p.y = gy + 0.012; if (q.v.y < -2.4) { q.v.y *= -0.22; q.v.x *= 0.5; q.v.z *= 0.5; } else { q.lie = true; q.r.x = -Math.PI / 2; q.r.y = 0; } } }
    _pnE.set(q.r.x, q.r.y, q.r.z); _pnQ.setFromEuler(_pnE); _pnS.setScalar(q.k * Math.min(1, (q.T - q.t) * 2)); sm.setMatrixAt(n++, _pnM.compose(q.p, _pnQ, _pnS)); if (n >= PNE.sn) break; }
  if (n || sm.count) { sm.count = n; sm.instanceMatrix.needsUpdate = true; if (!sm.parent) scene.add(sm); }
}
{ const f = updateFx; updateFx = function (dt) { f(dt); guard('glass', () => pnTick(dt)); }; }
{ const f = clearWorld; clearWorld = function () { f(); for (const O of CT.O) O.gl = null; for (const s of PNE.S) s.on = false; PNE.q.length = 0; PNE.dirty = true; }; }

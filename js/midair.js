'use strict';
// ======================= COLLISIONS IN THE AIR =======================
// Aircraft no longer fly through each other. Each one is a few thick lines (fuselage, wings, fin) and, for a helicopter, the discs of its
// rotors. Two that come close are walked through the frame in short steps, so a head-on pass at 900 m/s is not missed. What breaks is what
// was hit: a wing tip, the whole wing, the tail, the rotor, or both blow up. AI pilots see a collision coming and one climbs, the other dives.
const MA = { geo: {}, hit: new Map(), t: 0, A: V3(), B: V3(), L: [] };
const MA_T = { hit: { ru: 'СТОЛКНОВЕНИЕ В ВОЗДУХЕ!', uk: 'ЗІТКНЕННЯ В ПОВІТРІ!', en: 'MID-AIR COLLISION!' }, bump: { ru: 'Задел соседнюю машину', uk: 'Зачепив сусідню машину', en: 'You bumped another aircraft' } };
function maGeo(u) {   // the thick lines of one type, in the model's own frame, found once
  if (MA.geo[u.type]) return MA.geo[u.type]; const m = u.m, h = m.half, G = { L: [], D: [], R: 0 };
  const add = (k, a, b, r) => { G.L.push({ k, a, b, r }); G.R = Math.max(G.R, a.length() + r, b.length() + r); };
  if (u.cls === 'plane') {
    const p = airPoints(u).map(q => q.p), [l, r, n, t, f] = p, rad = clamp((t.z - n.z) * 0.045, 0.8, 2.6), X = Math.max(1, r.x), root = V3(); let c = 0;
    const inv = new THREE.Matrix4(), mx = new THREE.Matrix4(), v = V3(); u.root.updateMatrixWorld(true); inv.copy(u.root.matrixWorld).invert();
    u.root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.visible) return; const P = o.geometry.attributes.position; if (!P) return; mx.multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(mx); if (v.x > X * 0.15 && v.x < X * 0.4 && v.z < h.z * 0.5 && v.z > -h.z * 0.6) { root.add(v); c++; } } });
    if (c) root.divideScalar(c); else root.set(X * 0.25, r.y, r.z);
    add('body', V3(0, m.cy, n.z + rad), V3(0, m.cy, t.z - rad), rad);
    add('wl', V3(-root.x, root.y, root.z), l.clone(), 0.45); add('wr', V3(root.x, root.y, root.z), r.clone(), 0.45); add('fin', V3(0, m.cy, f.z - 1), f.clone(), 0.3); G.X = X;
  } else {
    const rad = Math.min(h.x, h.y) * 0.9, back = m.tail ? Math.max(h.z, m.tail.position.z) : h.z;
    add('body', V3(0, m.cy, -h.z + rad), V3(0, m.cy, h.z * 0.5), rad); add('boom', V3(0, m.cy + h.y * 0.3, h.z * 0.5), V3(0, m.cy + h.y * 0.5, back), 0.4);
    const disc = (z, y, R) => { G.D.push({ c: V3(0, y, z), R }); G.R = Math.max(G.R, Math.abs(z) + R, y + 1); };
    for (const q of [m.rotor, m.rotor2]) if (q) { u.root.updateMatrixWorld(true); const c = u.root.worldToLocal(q.getWorldPosition(V3())); let R = h.z; if (m.rings) R = m.rings.reduce((a, b) => Math.abs(b[0] - c.z) < Math.abs(a[0] - c.z) ? b : a)[1]; else if (m.disc) { m.disc.geometry.computeBoundingSphere(); R = m.disc.geometry.boundingSphere.radius; } disc(c.z, c.y, R * 0.96); }
  }
  return MA.geo[u.type] = G;
}
// the nearest points of two segments; returns the distance, the points in MA.A and MA.B
const _md1 = V3(), _md2 = V3(), _mr = V3();
function maSeg(a, b, c, d) {
  _md1.subVectors(b, a); _md2.subVectors(d, c); _mr.subVectors(a, c); const A = _md1.lengthSq() || 1e-6, E = _md2.lengthSq() || 1e-6, f = _md2.dot(_mr), g = _md1.dot(_mr), q = _md1.dot(_md2), den = A * E - q * q;
  let s = den > 1e-6 ? clamp((q * f - g * E) / den, 0, 1) : 0.5, t = (q * s + f) / E; if (t < 0) { t = 0; s = clamp(-g / A, 0, 1); } else if (t > 1) { t = 1; s = clamp((q - g) / A, 0, 1); }
  MA.A.copy(a).addScaledVector(_md1, s); MA.B.copy(c).addScaledVector(_md2, t); return MA.A.distanceTo(MA.B);
}
function maPose(u) {   // its lines in the world, now
  const G = maGeo(u), q = u.root.quaternion, W = u.maW || (u.maW = { L: G.L.map(l => ({ k: l.k, r: l.r, a: V3(), b: V3() })), D: G.D.map(d => ({ R: d.R, c: V3(), x: V3(), z: V3(), n: V3() })) }); W.fr = MA.t;
  G.L.forEach((l, i) => { W.L[i].a.copy(l.a).applyQuaternion(q).add(u.pos); W.L[i].b.copy(l.b).applyQuaternion(q).add(u.pos); });
  G.D.forEach((d, i) => { const w = W.D[i]; w.c.copy(d.c).applyQuaternion(q).add(u.pos); w.x.set(1, 0, 0).applyQuaternion(q); w.z.set(0, 0, 1).applyQuaternion(q); w.n.set(0, 1, 0).applyQuaternion(q); }); return W;
}
const maHas = (u, k) => { const D = u.dmg; return !(k === 'wl' && u.wreck && u.wreck.mode === 'wing' && u.wreck.side < 0 || k === 'wr' && u.wreck && u.wreck.mode === 'wing' && u.wreck.side > 0); };
const _mp = V3(), _ma = V3(), _mb = V3(), _mc = V3();
function maDisc(D, a, b, r, off) {   // a line through the disc of a rotor: `off` is where the disc's aircraft is moved to
  for (let i = 0; i <= 10; i++) { _mp.lerpVectors(a, b, i / 10).sub(D.c).sub(off); const y = _mp.dot(D.n); if (Math.abs(y) < r + 0.3 && _mp.lengthSq() - y * y < (D.R + r * 0.5) ** 2) { MA.A.lerpVectors(a, b, i / 10); return true; } }
  _mp.subVectors(a, D.c).sub(off); const ya = _mp.dot(D.n), yb = _mc.subVectors(b, D.c).sub(off).dot(D.n); if (ya * yb >= 0) return false; const k = ya / (ya - yb); _mp.lerpVectors(a, b, k).sub(D.c).sub(off); if (_mp.lengthSq() > D.R * D.R) return false; MA.A.lerpVectors(a, b, k); return true;
}
const _mo = V3(), _m0 = V3(0, 0, 0), _mrel = V3();
function maTest(u, o) {   // the first touch of the two during this frame, or null: { ku, ko: what touched, p: where }
  const U = u.maW && u.maW.fr === MA.t ? u.maW : maPose(u), O = o.maW && o.maW.fr === MA.t ? o.maW : maPose(o); _mrel.subVectors(o.maD, u.maD); const n = Math.min(48, Math.max(1, Math.ceil(_mrel.length() / 1.2)));
  for (let i = 1; i <= n; i++) {   // o is walked from where it was, as seen from u, to where it is
    _mo.copy(_mrel).multiplyScalar(i / n - 1); let best = null, bg = 0;
    for (const a of U.L) if (maHas(u, a.k)) for (const b of O.L) if (maHas(o, b.k)) { const g = maSeg(a.a, a.b, _ma.copy(b.a).add(_mo), _mb.copy(b.b).add(_mo)) - a.r - b.r; if (g < bg) { bg = g; best = { ku: a.k, ko: b.k, p: MA.A.clone().add(MA.B).multiplyScalar(0.5) }; } }
    if (!best && (u.alive || o.alive)) {
      if (u.m.rotor) for (const d of U.D) for (const b of O.L) if (!best && maDisc(d, _ma.copy(b.a).add(_mo), _mb.copy(b.b).add(_mo), b.r, _m0)) best = { ku: 'rotor', ko: b.k, p: MA.A.clone() };
      if (o.m.rotor && !best) for (const d of O.D) for (const a of U.L) if (!best && maDisc(d, a.a, a.b, a.r, _mo)) best = { ku: a.k, ko: 'rotor', p: MA.A.clone() };
      if (u.m.rotor && o.m.rotor && !best) for (const d of U.D) for (const e of O.D) for (const x of [e.x, e.z]) if (!best && maDisc(d, _ma.copy(e.c).addScaledVector(x, -e.R).add(_mo), _mb.copy(e.c).addScaledVector(x, e.R).add(_mo), 0.1, _m0)) best = { ku: 'rotor', ko: 'rotor', p: MA.A.clone() };
    }
    if (best) return best;
  } return null;
}
const maSafe = u => u.god || CHEAT.god && cheatMine(u) || doomSafe(u);
const maMine = u => u === PL.veh || u === PL.ride;
function maBreak(u, o, k, ko, p, v, mom) {   // what the touch does to `u`
  if (!u.alive || maSafe(u) || u.remote) return; const from = o.side !== u.side ? o : null, H = u.maxHp, w = clamp(o.maxHp / H, 0.25, 1.6), plane = u.cls === 'plane';
  if (u.mirror) { if (o.own || o === PL.veh) damage(u, k === 'body' || k === 'rotor' ? H * 2 : H * 0.9 * w, 'crash', o); return; }   // the host's aircraft on a guest's screen: he is told of the ram
  const local = u.root.worldToLocal(_mc.copy(p)); if (maMine(u)) { HUD.warn(Lx(MA_T.hit)); CAM.shake = Math.max(CAM.shake, 1); SND.clank(u.pos); }
  if (k === 'rotor') return kill(u, from, 'rotorX');
  if (k === 'boom' || k === 'fin') return v > 8 ? kill(u, from, 'tailX') : damage(u, H * 0.2, 'crash', from);
  if (k === 'wl' || k === 'wr') {
    const s = k === 'wl' ? -1 : 1, G = maGeo(u), D = u.dmg, out = Math.abs(local.x) > G.X * 0.6 && (ko === 'wl' || ko === 'wr' || ko === 'fin' || ko === 'boom');
    if (out && !(D && D[s < 0 ? 'tipL' : 'tipR'])) { u.hp -= H * 0.2; u.lastHit = from; if (u.hp <= 0) return kill(u, from, s < 0 ? 'wingL' : 'wingR'); return partHit(u, H * 0.2, from, u.root.localToWorld(V3(s * u.m.half.x * 0.8, u.m.cy, Math.min(local.z, u.m.half.z * 0.5)))); }   // tip against tip: it can still fly home
    if (maMine(u)) HUD.msg(tr('wingLost')); u.shotWing = true; return kill(u, from, s < 0 ? 'wingL' : 'wingR');
  }
  if (plane && local.z > u.m.half.z * 0.55) { if (maMine(u)) HUD.msg(tr('tailLost')); return kill(u, from, 'tailX'); }
  if (ko === 'body' && v > 25) { const was = u.vel.clone(); kill(u, from, plane ? 'crash' : 'rotorX'); if (plane) u.vel.copy(mom).multiplyScalar(0.55).addScaledVector(was, 0.25); return; }   // body against body
  u.hitAt = p.clone(); damage(u, H * 0.65 * w * clamp(v / 60, 0.15, 1), 'crash', from);   // somebody's wing, fin or rotor went into the fuselage
}
function maPair(u, o, dt) {
  const T = maTest(u, o); if (!T) return; const v = _mrel.length() / dt, key = u.id < o.id ? u.id + '|' + o.id : o.id + '|' + u.id, me = maMine(u) || maMine(o);
  if (v < (me ? 5 : 15) && u.alive && o.alive && !(me && (T.ku === 'rotor' || T.ko === 'rotor'))) {   // taxiing or hovering side by side: they are pushed apart
    let x = o.pos.x - u.pos.x, z = o.pos.z - u.pos.z; const d = Math.hypot(x, z) || 1; x /= d; z /= d; const s = Math.min(0.5, dt * 6);
    for (const [q, k] of [[u, -1], [o, 1]]) if (!q.mirror && !q.remote && (maMine(q) || !me || q.speed > 1)) { q.pos.x += x * s * k; q.pos.z += z * s * k; if (q.speed > 0 && q.onGear) q.speed *= Math.max(0, 1 - dt * 8); }
    if (me && !(MA.hit.get(key) > GAME.t)) { MA.hit.set(key, GAME.t + 2); SND.clank(T.p); HUD.msg(Lx(MA_T.bump)); } return;
  }
  if (MA.hit.get(key) > GAME.t) return; MA.hit.set(key, GAME.t + 3); if (MA.hit.size > 60) for (const [k, t] of MA.hit) if (t < GAME.t) MA.hit.delete(k);
  const a = u.maxHp, b = o.maxHp, mom = V3().addScaledVector(u.maD, a / (a + b) / dt).addScaledVector(o.maD, b / (a + b) / dt), hard = v > 25, was = u.alive, wo = o.alive;
  explosionFx(T.p, hard ? 2.4 : 1.2, true); debris(T.p, hard ? 24 : 8, 14, 1.2); if (!me && camera.position.distanceToSquared(T.p) < 4e6) SND.clank(T.p);
  if (was) maBreak(u, o, T.ku, T.ko, T.p, v, mom); if (wo) maBreak(o, u, T.ko, T.ku, T.p, v, mom);
  MA.last = [u.type, T.ku, u.alive, o.type, T.ko, o.alive, Math.round(v)];
}
function maTick(dt) {
  if (!(dt > 0)) return; MA.t++; const L = MA.L; L.length = 0;
  for (const u of UNITS) if (u.kind === 'veh' && isAir(u) && (u.alive || u.falling) && !u.hung && u.m && u.m.half) {
    if (!u.maP) { u.maP = u.pos.clone(); u.maD = V3(); u.maAge = 0; } u.maD.subVectors(u.pos, u.maP); if (u.maD.lengthSq() > 3600) u.maD.set(0, 0, 0); u.maP.copy(u.pos); u.maAge += dt; if (u.maAge > 1) L.push(u);
  }
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const u = L[i], o = L[j]; if (!u.alive && !o.alive) continue; if (u.remote && !maMine(o) || o.remote && !maMine(u) || (u.mirror || u.remote) && (o.mirror || o.remote)) continue;   // each player judges his own machine
    if (MP.client && !maMine(u) && !maMine(o) && !u.own && !o.own) continue;
    const R = maGeo(u).R + maGeo(o).R + u.maD.length() + o.maD.length(); if (Math.abs(u.pos.x - o.pos.x) > R || Math.abs(u.pos.y - o.pos.y) > R || u.pos.distanceToSquared(o.pos) > R * R) continue;
    if (u.maD.length() + o.maD.length() < dt * 0.5) continue; maPair(u, o, dt);
  }
}
const _maUnits = updateUnits; updateUnits = function (dt) { _maUnits(dt); if (GAME.state !== 'menu') maTick(dt); };
// ---- AI pilots look out ----
function maLook(u) {   // who will pass too close within three seconds: +1 climb, -1 dive, 0 nobody
  let best = 3, dir = 0; for (const o of UNITS) {
    if (o === u || o.kind !== 'veh' || !o.alive || !isAir(o) || !o.vel || o.hung) continue; const x = o.pos.x - u.pos.x, y = o.pos.y - u.pos.y, z = o.pos.z - u.pos.z; if (x * x + y * y + z * z > 6.25e6) continue;
    const a = o.vel.x - u.vel.x, b = o.vel.y - u.vel.y, c = o.vel.z - u.vel.z, vv = a * a + b * b + c * c; if (vv < 100) continue; const t = -(x * a + y * b + z * c) / vv; if (t <= 0 || t >= best) continue;
    const my = y + b * t, R = maGeo(u).R + maGeo(o).R + 14; if (Math.hypot(x + a * t, my, z + c * t) > R) continue; best = t; dir = Math.abs(my) > 1.5 ? -Math.sign(my) : u.id < o.id ? 1 : -1;
  } return dir;
}
const _maW = V3(), _maMove = airMove;
airMove = function (u, dt, want, spd, turnK) {
  if (u.alive && u.ai && u.vel) {
    const A = u.ai; if ((A.maT = (A.maT ?? Math.random() * 0.15) - dt) <= 0) { A.maT = 0.15; const d = maLook(u); if (d) { A.maY = d; A.maK = 0.7; } }
    if (A.maK > 0) { A.maK -= dt; if (A.maY < 0 && u.pos.y - heightAt(u.pos.x, u.pos.z) < 90) A.maY = 1; want = _maW.set(want.x, u.pos.y + A.maY * 200, want.z); }
  } return _maMove(u, dt, want, spd, turnK);
};

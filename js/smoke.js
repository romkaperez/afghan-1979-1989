'use strict';
// ======================= SMOKE, FLASH, PHOSPHORUS, THERMITE =======================
// What the special grenades (grenades.js) do. A cloud of smoke stands where it fell: nobody sees through it, neither the AI nor the crews.
// A flash blinds and deafens whoever looks at it. Phosphorus sets clothes on fire and smokes. Thermite burns down through the engine of the machine it lies on.
const grR = c => c.R * smooth(-1, 9, c.t) * (1 - 0.6 * smooth(c.T - 8, c.T, c.t));
function grCloud(at, cl, mesh) { if (GND.S.length > 11) grGone(GND.S.shift()); GND.S.push({ x: at.x, y: Math.max(at.y, heightAt(at.x, at.z)), z: at.z, R: cl[0], T: cl[1], c0: cl[2], c1: cl[3], t: 0, e: 0, mesh }); if (AU.ctx && sndNear(at, 60)) burst(AU.master, anow(), 'highpass', 2600, 0.6, 1.8, 0.1, 0.1); }
const sndNear = (p, d) => camera.position.distanceTo(p) < d;
const grGone = c => { if (c.mesh) scene.remove(c.mesh); };
// how many metres of the way from a to b lie in smoke
function grVeil(a, b) {
  let s = 0; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, A = dx * dx + dy * dy + dz * dz; if (A < 0.01) return 0;
  for (const c of GND.S) { const r = grR(c) * 1.3; if (r < 1.5) continue;   // the puffs reach past the middle of the cloud
    const x = a.x - c.x, y = a.y - c.y - 1, z = a.z - c.z, B = x * dx + y * dy + z * dz, D = B * B - A * (x * x + y * y + z * z - r * r); if (D <= 0) continue; const q = Math.sqrt(D), t0 = Math.max(0, (-B - q) / A), t1 = Math.min(1, (-B + q) / A); if (t1 > t0) s += (t1 - t0) * Math.sqrt(A); }
  return s;
}
const GR_VEIL = 1.5, _grLos = losClear; losClear = function (a, b) { return !(GND.S.length && !GND.boom && grVeil(a, b) > GR_VEIL) && _grLos(a, b); };
const _grBlast = blast; blast = function (...a) { GND.boom++; try { return _grBlast(...a); } finally { GND.boom--; } };   // splinters do fly through smoke

GND.el = document.createElement('div'); GND.el.style.cssText = 'position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;display:none'; $('hud').appendChild(GND.el);
function grFlash(at, by) {
  const o = V3(at.x, at.y + 0.4, at.z), B = PL.body; flashLight(o, 90, 60, 0.15); for (let i = 0; i < 5; i++) FIRE.add(o.x, o.y, o.z, 0, 0, 0, 0.09, 2.5, 5, 0xffffff, 0xeef4ff, 1, 0); for (let i = 0; i < 6; i++) SMOKE.add(o.x, o.y, o.z, rand(-1.5, 1.5), rand(0.3, 1.5), rand(-1.5, 1.5), rand(1.5, 3), 0.5, 2, 0xa6a6a2, 0x8f8f8b, 0.6, 0, 1.5, -0.05); SND.boom ? SND.boom(o, 1) : 0;
  for (const u of UNITS) {
    if (u.kind !== 'man' || !u.alive || u.inVeh || u.isPlayer || !u.ai || u.mirror) continue; const e = unitEye(u, V3()), d = e.distanceTo(o); if (d > 16 || !_grLos(o, e)) continue;
    const A = u.ai; A.target = null; A.cool = Math.max(A.cool || 0, 6 - d * 0.2); A.burst = 0; u.seeP = 0; u.gbT = 6 - d * 0.2;
  }
  if (B && B.alive && !PL.veh && !CHEAT.god) { const d = camera.position.distanceTo(o); if (d < 20 && _grLos(o, camera.position)) { const f = V3(0, 0, -1).applyEuler(camera.rotation).dot(V3().copy(o).sub(camera.position).normalize()), k = (1 - d / 20) * 1.3; GND.white = Math.max(GND.white, Math.min(4, k * (f > 0.3 ? 4 : 1.6))); PL.deaf = Math.max(PL.deaf, Math.min(3, k * 3)); } }
}
function grPhos(at, by) {
  const o = V3(at.x, at.y + 0.5, at.z);
  flashLight(o, 60, 45, 0.25); SND.boom(o, 1); for (let i = 0; i < 3; i++) FIRE.add(o.x, o.y, o.z, 0, 0, 0, 0.16, 2, 5, 0xffffff, 0xfff2cc, 1, 0);
  for (let i = 0; i < 26; i++) SMOKE.add(o.x, o.y, o.z, rand(-6, 6), rand(0.5, 6), rand(-6, 6), rand(3, 6), 0.8, rand(4, 6), 0xc4c5c2, 0x9a9c98, 1, 0, 1.6, -0.1);
  for (let i = 0; i < 34; i++) { const a = rand(0, 6.283), v = rand(5, 15), y = rand(3, 10), x = Math.cos(a) * v, z = Math.sin(a) * v; FIRE.add(o.x, o.y, o.z, x, y, z, rand(0.7, 1.5), 0.3, 0.12, 0xffffff, 0xffe9b0, 1, 0, 0.9, 9.8); SMOKE.add(o.x, o.y, o.z, x * 0.9, y * 0.9, z * 0.9, rand(3, 6), 0.4, rand(2.5, 4), 0xb4b5b2, 0x9a9c98, 0.9, 0, 1.1, 2.5); }
  for (let i = 0; i < 3; i++) { const a = rand(0, 6.283), d = rand(1, 6), X = o.x + Math.cos(a) * d, Z = o.z + Math.sin(a) * d; addFire(scene, V3(X, heightAt(X, Z), Z), 0.3, rand(9, 16)); }
  for (const u of [...UNITS]) { if (!bnOwn(u) || u.inVeh || u.isPlayer && (PL.veh || PL.ride)) continue; const e = unitCenter(u, V3()), d = e.distanceTo(o); if (d > 12 || !_grLos(o, e)) continue; const k = 1 - d / 12; u.bnBy = by; bnHit(u, 0.2 + k * 0.6, e.sub(o), k * 34); if (u.alive && Math.random() < k * 1.1) bnLight(u, by); }
}
function grTherm(at, by, mesh) {   // on the deck of a machine right beside it, or on the ground
  let v = null, bd = 1.7; for (const u of UNITS) { if (u.kind !== 'veh' || !u.m || !u.m.half) continue; const l = u.root.worldToLocal(V3().copy(at)), H = u.m.half, d = Math.hypot(Math.max(0, Math.abs(l.x) - H.x), Math.max(0, Math.abs(l.z) - H.z)); if (d < bd && Math.abs(at.y - u.pos.y) < 4) { bd = d; v = u; } }
  const q = { v, by, t: 0, T: 30, n: 0, mesh, p: V3().copy(at) }; if (v) { const rc = new THREE.Raycaster(V3(0, 6, clamp(v.root.worldToLocal(V3().copy(at)).z, -v.m.half.z * 0.8, v.m.half.z * 0.8)).applyMatrix4(v.root.matrixWorld), V3(0, -1, 0), 0, 9); rc.camera = camera; const b = rc.intersectObject(v.root, true).find(q => q.object.isMesh && q.object.visible); q.off = v.root.worldToLocal(b ? b.point.clone() : V3(v.pos.x, v.pos.y + 1.5, v.pos.z)); addFire(v.root, q.off, 0.5, 30); } else addFire(scene, q.p, 0.5, 30);
  GND.T.push(q); if (GND.T.length > 6) grGone(GND.T.shift());
}
const _grExplode = explode;
explode = function (p, at, hit) {
  const S = p.S; if (S.fr) { GND.fr = S.fr; try { return _grExplode(p, at, hit); } finally { GND.fr = null; } }
  if (!S.gr || p.burst) return _grExplode(p, at, hit); const o = V3().copy(at), by = p.owner;
  if (S.gr === 'wp') { scene.remove(p.mesh); grPhos(o, by); grCloud(o, S.cl, null); return; }
  if (S.gr === 'flash') { scene.remove(p.mesh); grFlash(o, by); return; }
  const m = p.mesh; m.position.set(o.x, Math.max(o.y, heightAt(o.x, o.z)) + 0.03, o.z); m.rotation.set(0, 0, Math.PI / 2); if (S.gr === 'smoke') grCloud(o, S.cl, m); else grTherm(o, by, m);
};
// a cloud between a soldier or a crew and the target: the target is lost at once, nobody goes on shooting at the place
function grLose(dt) {
  if (!GND.S.length || (GND.lt = (GND.lt || 0) - dt) > 0) return; GND.lt = 0.15; const e = V3(), c = V3();
  for (const u of UNITS) {
    const A = u.ai; if (!A || !u.alive || u.isPlayer || u.player || u.remote || u.mirror || u.inVeh) continue;
    for (const k of ['target', 'hTgt']) { const T = A[k]; if (!T || !T.pos || isAir(T) || grVeil(unitEye(u, e), unitCenter(T, c)) <= GR_VEIL) continue; A[k] = null; A.lostT = 0; A.burst = 0; A.cool = Math.max(A.cool || 0, 0.6); if (T.isPlayer) u.seeP = 0; }
  }
}
function grTick(dt) {
  grLose(dt);
  for (let i = GND.S.length - 1; i >= 0; i--) {
    const c = GND.S[i]; c.t += dt; if (c.t > c.T) { grGone(c); GND.S.splice(i, 1); continue; } const d = Math.hypot(c.x - camera.position.x, c.z - camera.position.z); if (d > 900) continue;
    c.e += dt * (d < 120 ? 22 : 10) * (c.t < 5 ? 2 : 1) * Math.max(0.5, fxCut()) * (c.t > c.T - 7 ? 0.25 : 1); const r = grR(c);
    for (; c.e > 1; c.e--) { const a = rand(0, 6.283), q = Math.sqrt(Math.random()) * r * 0.75, y = rand(0.25, 1) * r * 0.55; if (c.t < c.T * 0.75 && c.e % 3 < 1) SMOKE.add(c.x, c.y + 0.1, c.z, Math.cos(a) * 1.6, rand(0.6, 1.6), Math.sin(a) * 1.6, rand(4, 6), 0.3, r * 0.6, c.c0, c.c1, 1, 0, 0.5, -0.02); SMOKE.add(c.x + Math.cos(a) * q, c.y + y, c.z + Math.sin(a) * q, Math.cos(a) * 0.25, rand(0, 0.15), Math.sin(a) * 0.25, rand(6, 9), r * 0.5, r * 0.85, c.c0, c.c1, 1, 0.1, 0.2, -0.004); }
  }
  for (let i = GND.T.length - 1; i >= 0; i--) {
    const q = GND.T[i], v = q.v; q.t += dt; if (q.t > q.T || v && !UNITS.includes(v)) { grGone(q); GND.T.splice(i, 1); continue; } if (v) { q.p.copy(q.off).applyMatrix4(v.root.matrixWorld); q.mesh.position.copy(q.p); }
    const d = sndNear(q.p, 400); if (d) { FIRE.add(q.p.x, q.p.y + 0.3, q.p.z, 0, 0.3, 0, 0.14, rand(1, 1.5), 0.9, 0xffffff, 0xfff0d0, 0.9, 0); if (Math.random() < dt * 45) FIRE.add(q.p.x, q.p.y + 0.1, q.p.z, rand(-4, 4), rand(2, 6), rand(-4, 4), rand(0.3, 0.8), 0.08, 0.03, 0xffffff, 0xffb040, 1, 0, 0.6, 9.8); if (Math.random() < dt * 5) SMOKE.add(q.p.x, q.p.y + 0.3, q.p.z, rand(-0.3, 0.3), rand(1, 2), rand(-0.3, 0.3), rand(2, 4), 0.4, 2, 0xa9a8a4, 0x8d8c88, 0.6, 0, 0.4, -0.05); }
    if (v && v.alive && !v.mirror && !v.remote && (q.n -= dt) <= 0) { q.n = 0.5; damage(v, v.maxHp * 0.006, 'heat', q.by); if (v.alive && !isAir(v)) { const P = v.pm || (v.pm = pmNew()); P.eng = Math.min(1, P.eng + 0.09); if (P.eng >= 1) P.fire = Math.max(P.fire, 4); } }
  }
  if (GND.white > 0 || GND.on) { GND.white = Math.max(0, GND.white - dt); GND.on = GND.white > 0; GND.el.style.display = GND.on ? 'block' : 'none'; GND.el.style.opacity = Math.min(1, GND.white / 1.8); }
}
const _grProj = updateProjectiles; updateProjectiles = function (dt) { _grProj(dt); grTick(dt); };
const _grMan = updateMan; updateMan = function (u, dt) {   // blinded: he stands bent and sees nobody
  if (!(u.gbT > 0) || !u.alive || u.isPlayer || u.kb || u.inVeh || u.chute || !u.ai) return _grMan(u, dt); u.gbT -= dt; u.ai.target = null; u.spd = 0; u.hitT = (u.hitT ?? 99) + dt; u.root.position.copy(u.pos); u.root.rotation.y = u.yaw; if (camera.position.distanceToSquared(u.pos) > 22500) return; animSoldier(u.m, dt, 0, true, -0.5, false, false); if (u.m.torso) { u.m.torso.rotation.x = -0.5; u.m.head.rotation.x = -0.4; }
};
const _grClear = clearWorld; clearWorld = function () { for (const c of [...GND.S, ...GND.T]) grGone(c); GND.S.length = GND.T.length = 0; GND.white = 0; _grClear(); };
const _grKey = playerKey; playerKey = function (code) { if (code === 'KeyV' && GAME.state === 'play' && PL.body && PL.body.alive && !PL.veh && !PL.ride) return grSwap(); return _grKey(code); };

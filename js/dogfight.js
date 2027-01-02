'use strict';
// ======================= DOGFIGHTS OF THE COMPUTER'S PILOTS =======================
// A fighter looks for enemy aircraft, takes the one that sits on his friend's tail first, comes in behind it and fires short bursts with a lead. Too fast, he climbs over it (a yo-yo); past it, he
// runs out and turns back. When somebody gets behind him he fights for his life: a hard break, scissors, a dive to the ground, a barrel roll. Hard turns cost speed and leave mist at the wing tips.
// Attack aircraft only defend themselves. Everything still goes through airMove, so the limits of each machine and the look-out for collisions hold (units.js, midair.js).
const DOF = { see: 4200, rear: 1700, gun: 820 };
const _dfF = V3(), _dfV = V3(), _dfW = V3(), _dfT = V3();
const dofFwd = (u, v) => v.set(-Math.sin(u.yaw) * Math.cos(u.pitch || 0), Math.sin(u.pitch || 0), -Math.cos(u.yaw) * Math.cos(u.pitch || 0));
const dofOn = (o, u) => o.player || o.ai && (o.ai.air === u || o.ai.df && o.ai.df.T === u);
function dofBehind(o, u) {   // is o on the tail of u, its nose on him
  if (!o.alive || o.falling || o.onGear || o.cls !== 'plane' || !o.S.gun && !(o.ammoA > 0) || !dofOn(o, u)) return 0; const d = o.pos.distanceTo(u.pos); if (d > DOF.rear) return 0; _dfV.copy(u.pos).sub(o.pos).divideScalar(d || 1);
  return dofFwd(o, _dfF).dot(_dfV) > 0.86 && dofFwd(u, _dfF).dot(_dfV) > -0.1 ? d : 0;
}
function dofLook(u, D) {
  const A = u.ai, fighter = u.S.fighter, R = u.ammoM > 0 ? 7000 : fighter ? DOF.see : 0; let th = null, td = 1e9, T = null, ts = 1e9;
  for (const o of UNITS) {
    if (o.kind !== 'veh' || !o.alive || o.falling || !isAir(o) || !enemyOf(u, o) || o.onGear || typeof fairFresh === 'function' && fairFresh(o)) continue; const b = dofBehind(o, u); if (b && b < td) { td = b; th = o; }
    const d = o.pos.distanceTo(u.pos); if (!R || d > R) continue; let s = d * (o.cls === 'heli' ? 1.7 : o.S.fighter ? 0.85 : 1) * (o === D.T ? 0.65 : 1) * (o === th ? 0.6 : 1);
    for (const m of UNITS) if (m !== u && m.kind === 'veh' && m.alive && m.side === u.side && isAir(m) && m.cls === 'plane') { if (m.ai && m.ai.df && m.ai.df.T === o) s *= 1.35; else if (dofBehind(o, m)) s *= 0.5; }   // one each, but first whoever is after a friend
    if (s < ts) { ts = s; T = o; }
  }
  if (T !== D.T) { D.T = T; D.ext = 0; D.bt = rand(0.2, 0.7); } A.air = T; if (th !== D.th) { D.th = th; D.mt = 0; }
}
function dofWall(u, dt) {   // the slope ahead, as in battleJet
  const A = u.ai, fx = -Math.sin(u.yaw), fz = -Math.cos(u.yaw); if ((A.wt2 = (A.wt2 || 0) - dt) <= 0) { A.wt2 = 0.12; A.wall = -1e9; const h = (d, s) => heightAt(u.pos.x + (fx - fz * s) * d, u.pos.z + (fz + fx * s) * d); for (const d of [80, 200, 350, 550, 800]) for (const s of [-0.25, 0, 0.25]) A.wall = Math.max(A.wall, h(d, s) - d * 0.22); A.low = h(450, -1) < h(450, 1) ? -1 : 1; } return u.pos.y < A.wall + 70;
}
function dofMove(u, want, spd, k, dt) {   // a turn by the book of its type: the harder, the more speed it costs
  const e = wrapA(Math.atan2(-(want.x - u.pos.x), -(want.z - u.pos.z)) - u.yaw), hard = Math.min(1, Math.abs(e) * 1.4), A = u.ai.df; airMove(u, dt, want, spd * (1 - 0.3 * hard), clamp((u.S.ptr || 0.8) * 1.45, 0.7, 1.75) * k);
  if (A.rl > 0) { A.rl -= dt; A.ra = (A.ra || 0) + dt * 4.2 * A.sd; u.roll = A.ra; if (A.rl <= 0) { A.ra = 0; u.roll = wrapA(u.roll); } } else u.roll = lerp(u.roll, clamp(e * 2.4, -1.45, 1.45), Math.min(1, dt * 2.6));
  if (hard > 0.55 && u.speed > 150 && Math.random() < dt * 40 && camera.position.distanceToSquared(u.pos) < 1.2e6) for (const s of [-1, 1]) { const p = u.root.localToWorld(_dfV.set(s * u.m.half.x * 0.95, 0.1, u.m.half.z * 0.15)); SMOKE.add(p.x, p.y, p.z, 0, 0, 0, 0.7, 0.18, 0.7, 0xf0f2f2, 0xffffff, 0.4 * hard, 0, 0.2, 0); }
}
function dofFlee(u, D, dt, ground) {
  const o = D.th, fx = -Math.sin(u.yaw), fz = -Math.cos(u.yaw), d = o.pos.distanceTo(u.pos), cr = fx * (o.pos.z - u.pos.z) - fz * (o.pos.x - u.pos.x);
  if ((D.mt -= dt) <= 0) { const q = Math.random(), agl = u.pos.y - ground; D.mv = d < 450 && q < 0.35 ? 'sciss' : q < 0.65 ? 'break' : q < 0.85 && agl > 260 ? 'dive' : 'roll'; D.mt = rand(2.4, 4.4); D.sd = cr > 0 ? 1 : -1; D.fl = 1.1; if (D.mv === 'roll') D.rl = 1.5; D.n = (D.n || 0) + 1; }
  let s = D.sd, y = u.pos.y, v = u.S.maxV, k = 1.25, a = 1.5; if (D.mv === 'sciss') { if ((D.fl -= dt) <= 0) { D.fl = rand(1, 1.6); D.sd = -D.sd; } v *= 0.66; a = 1.3; y += 30; } else if (D.mv === 'break') { v *= 0.85; y += 60; } else if (D.mv === 'dive') { a = 0.8; y = ground + 110; } else { a = 0.7; v *= 0.75; y += Math.sin(D.mt * 3) * 120; }
  const c = Math.cos(a), n = Math.sin(a) * s; _dfW.set(u.pos.x + (fx * c - fz * n) * 800, Math.max(y, ground + 90), u.pos.z + (fz * c + fx * n) * 800); dofMove(u, _dfW, v, k, dt); if (d < 1200 && !(u.flareT > 0) && Math.random() < dt * 0.25) u.flareT = 2;
}
function dofHunt(u, D, dt, ground) {
  const T = D.T, A = u.ai, d = T.pos.distanceTo(u.pos), F = dofFwd(u, _dfF).clone(), tv = T.vel || V3(), M = u.S.maxV; _dfT.copy(T.pos).sub(u.pos).divideScalar(d || 1); const face = F.dot(_dfT), TF = dofFwd(T, _dfV).clone(), same = F.dot(TF), close = u.vel.dot(_dfT) - tv.dot(_dfT); let v = M, k = 1.1;
  if (D.ext > 0) { D.ext -= dt; _dfW.set(u.pos.x + F.x * 900 + D.ex, Math.max(u.pos.y + 50, ground + 260), u.pos.z + F.z * 900 + D.ez); dofMove(u, _dfW, M, 0.6, dt); return; }
  if (d < 320 && same < -0.35 && face > 0.2 || d < 110) { D.ext = rand(1.6, 2.8); D.ex = rand(-250, 250); D.ez = rand(-250, 250); }   // they passed each other: out, and round again
  else if (T.cls === 'heli' && d < 260) { D.ext = 3; D.ex = rand(-500, 500); D.ez = rand(-500, 500); }
  if (d < 520 && close > 70 && same > 0.2) { _dfW.copy(T.pos).addScaledVector(tv, 0.4); _dfW.y += 240; v = M * 0.62; }   // too fast: up and over
  else if (d < 900 && face < 0.35) { _dfW.copy(T.pos).addScaledVector(tv, -0.7); _dfW.y += 70; v = M * 0.8; k = 1.35; }   // lag behind him until the nose comes round
  else { blLead(u.pos, u.S.gun || 'gsh23', _dfW.copy(T.pos), tv, d < DOF.gun * 1.3 ? 1 : 0.6, u.speed); k = 1.25; v = d > 1100 ? M : clamp((T.speed || tv.length()) * 1.04 + (d - 320) * 0.18, M * 0.5, M); }
  _dfW.y = Math.max(_dfW.y, heightAt(_dfW.x, _dfW.z) + 60, ground + 70); dofMove(u, _dfW, v, k, dt);
  // short bursts, each a little off; the better the pilot, the closer
  if ((D.bt -= dt) <= -D.bl) { D.bt = rand(0.35, 1.1); D.bl = rand(0.35, 0.9); const w = (0.006 + Math.abs(wrapA(u.yaw - (D.y0 ?? u.yaw))) * 0.01) / DIFF.acc * (T.player ? 1.25 : 1); D.ox = rand(-w, w); D.oy = rand(-w, w); D.oz = rand(-w, w); } D.y0 = u.yaw;
  if (u.S.gun && d < DOF.gun && D.bt <= 0) { const p = blLead(u.pos, u.S.gun, unitCenter(T, V3()), tv, 1, u.speed), q = V3().copy(p).sub(u.pos).normalize(); if (F.dot(q) > 0.972) { p.x += D.ox * d; p.y += D.oy * d; p.z += D.oz * d; airFire(u, 'gun', p); } }
  if (d < 2600 && d > 300 && face > 0.88 && (A.aamT || 0) <= 0 && u.ammoA > 0 && (same > 0 || d > 900)) { A.aamT = rand(6, 11); airFire(u, 'aam', null, T); }
}
{ const f = battleJet; battleJet = function (u, dt, ground) {
  const A = u.ai, D = A.df || (A.df = { look: rand(0, 0.5), T: null, th: null, bt: 1, bl: 0.5, ext: 0, mt: 0, sd: 1 });
  if (A.radP) return f(u, dt, ground);   // a radar missile on its way: radar.js
  if ((D.look -= dt) <= 0) { D.look = 0.45; dofLook(u, D); } if (D.T && (!D.T.alive || D.T.falling)) D.T = null; if (D.th && (!D.th.alive || D.th.falling)) D.th = null;
  const out = WORLD.play + 250; if (!D.T && !D.th || dofWall(u, dt) || Math.abs(u.pos.x) > out || Math.abs(u.pos.z) > out) { D.rl = 0; return f(u, dt, ground); }
  A.breakT = 0; A.aamT = (A.aamT || 0) - dt; if (D.th) dofFlee(u, D, dt, ground); else dofHunt(u, D, dt, ground); if (u.pos.y < ground + 30) { u.pos.y = ground + 30; if (u.vel.y < 0) u.vel.y = 0; } dofRad(u, dt);
}; }
function dofRad(u, dt) {   // the long shot by radar, as radar.js does it in its own round
  const A = u.ai, T = A.air; if (!(u.ammoM > 0) || (A.radT = (A.radT ?? rand(1, 5)) - dt) > 0 || !T || !T.alive) return; A.radT = 0.5; const S = PSPEC[u.radK], d = T.pos.distanceTo(u.pos); if (d < 900 || d > Math.min(S.range * 0.8, 7000) || radCone(u, T) < 0.9 || !radSees(u, T)) return;
  if (Math.random() < radMirror(u.pos, T.pos)) { A.radT = 3; return; } A.radT = rand(12, 20) / DIFF.acc; airFire(u, 'rad', null, T);
}

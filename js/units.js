'use strict';
// ======================= AI =======================
const DIFF = { acc: 1, dmg: 1 };   // accuracy and damage of the enemy against the player
// the nearest enemy this unit can actually see
function findTarget(u, range, filter) {
  const eye = unitEye(u, V3()), cands = [];
  if (WVIS < 1 && !isAir(u)) range *= WVIS;   // night and fog in the big war (a pilot has his sights and radar)
  for (const t of UNITS) {
    if (!t.alive || !enemyOf(u, t) || t.inVeh || (t.kind === 'veh' && !t.crew && !t.player)) continue;
    if (filter && !filter(t)) continue;
    const R0 = t.isPlayer || t.player ? range * (PL.vis ?? 1) : t.remote && t.rvis != null ? range * t.rvis : range, R = R0 * moQuiet(t);   // camouflage, cover and stance hide the player
    const d2 = eye.distanceToSquared(t.pos);
    if (t.isPlayer) {   // noticing the player takes time: the closer and plainer he is, the sooner
      if (d2 > R * R || !losClear(eye, unitCenter(t, _v3))) { u.seeP = (u.seeP || 0) * 0.6; continue; }
      if ((u.seeP || 0) < 1) { u.seeP = (u.seeP || 0) + 0.3 + 0.9 * (1 - Math.sqrt(d2) / R) + (PL.lastShot < 1 ? 0.35 : 0); if (u.seeP < 1) continue; }
    } else if (d2 > R * R) continue;
    cands.push([d2, t]);
  }
  cands.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < Math.min(3, cands.length); i++) { const t = cands[i][1]; if (losClear(eye, unitCenter(t, _v3))) return t; }
  return null;
}
function removeUnit(u) { scene.remove(u.root); if (u.voice) killVoice(u.voice); const i = UNITS.indexOf(u); if (i >= 0) UNITS.splice(i, 1); }

// how long a soldier needs from the sight of a new enemy to the first shot: he has to understand, turn round and lay his weapon
const manReact = (u, T) => { const a = Math.abs(wrapA(Math.atan2(-(T.pos.x - u.pos.x), -(T.pos.z - u.pos.z)) - u.yaw)), me = T.isPlayer || T.player || T.remote; return (rand(0.65, 1.3) + a * 0.35) * (me ? 1 : 0.6) / DIFF.acc; };
// ---- soldiers ----
function walkTo(u, tx, tz, speed, dt) {
  const dx = tx - u.pos.x, dz = tz - u.pos.z, d = Math.hypot(dx, dz);
  if (d < 0.6) { u.spd = 0; return true; }
  const ox = u.pos.x, oz = u.pos.z;
  let vx = dx / d, vz = dz / d;
  if (u.ai.side) { const s = u.ai.side; vx = vx * 0.3 - dz / d * s; vz = vz * 0.3 + dx / d * s; u.ai.sideT -= dt; if (u.ai.sideT <= 0) u.ai.side = 0; }
  const sl = 1 - normalAt(u.pos.x + vx, u.pos.z + vz, _v1).y; const k = (sl > 0.45 ? 0.5 : 1) * (swimDepthAt(u.pos.x, u.pos.z) > SWIM_DEPTH ? 0.45 : 1);   // swimming is slow
  u.pos.x += vx * speed * k * dt; u.pos.z += vz * speed * k * dt;
  COL_LOW = true; collideCircle(u.pos, 0.35); COL_LOW = false; inWorld(u.pos); u.pos.y = heightAt(u.pos.x, u.pos.z);
  const moved = Math.hypot(u.pos.x - ox, u.pos.z - oz);
  if (moved < speed * dt * 0.3) { u.ai.stuck = (u.ai.stuck || 0) + dt; if (u.ai.stuck > 0.6) { u.ai.side = Math.random() < 0.5 ? -1 : 1; u.ai.sideT = 1.2; u.ai.stuck = 0; } } else u.ai.stuck = 0;
  // no nearer to the goal for a while (a wall, a yard, a pit): a longer way round, now to one side, now to the other; then let it be
  const A = u.ai; if (A.wx !== tx || A.wz !== tz) { A.wx = tx; A.wz = tz; A.wd = d; A.wt = 0; A.wn = 0; }
  if (d < A.wd - 1) { A.wd = d; A.wt = 0; } else if ((A.wt += dt) > 5) { A.wt = 0; A.wn++; A.side = A.wn % 2 ? 1 : -1; A.sideT = 2 + A.wn * 1.5; if (A.wn > 4) { A.wn = 0; A.wd = d + 40; if (A.mode === 'advance') { A.mode = 'hold'; A.home.copy(u.pos); A.side = 0; } } }
  u.spd = moved / dt; u.moveYaw = Math.atan2(-vx, -vz);
  return false;
}
// soldiers jumping from a helicopter: a moment in free fall, then the canopy, a slow drop, and into the fight
function paraMan(u, dt) {
  const C = u.chute, v = C.from;
  if (C.wait > 0) {
    C.wait -= dt; u.root.visible = false;
    if (v && v.alive) { const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), b = (v.m.half.z || 3) + 1.5; u.pos.set(v.pos.x - fx * b + rand(-1, 1), v.pos.y - 1, v.pos.z - fz * b + rand(-1, 1)); C.vx = v.vel.x * 0.5; C.vz = v.vel.z * 0.5; }
    if (C.wait <= 0) { u.root.visible = true; C.vy = 0; C.t = 0; C.vx = C.vx || 0; C.vz = C.vz || 0; }
    return;
  }
  C.t += dt; C.vy -= 9.8 * dt;
  if (C.t > 1.1) { if (!C.g) C.g = buildChute(); if (C.vy < -4.5) C.vy = lerp(C.vy, -4.5, Math.min(1, dt * 4)); }
  C.vx *= 1 - dt * 0.6; C.vz *= 1 - dt * 0.6;
  u.pos.x += C.vx * dt; u.pos.y += C.vy * dt; u.pos.z += C.vz * dt;
  if (C.g) { C.g.position.copy(u.pos); C.g.rotation.y = u.yaw || 0; C.g.scale.setScalar(Math.min(1, C.g.scale.x + dt * 2.2)); }
  animSoldier(u.m, dt, 0, false, 0, false, false); u.root.position.copy(u.pos); u.root.rotation.y = u.yaw || 0;
  const gy = heightAt(u.pos.x, u.pos.z);
  if (u.pos.y <= gy) {
    u.pos.y = gy; if (C.g) scene.remove(C.g); u.chute = null; collideCircle(u.pos, 0.4);
    if (C.vy < -12) { damage(u, 200, 'blast', null); return; }
    if (typeof MISSION !== 'undefined' && MISSION) orderUnit(u); else { u.ai.mode = 'hold'; u.ai.home = u.pos.clone(); }
  }
}
function updateMan(u, dt) {
  if (!u.alive && u.chute) { if (u.chute.g) scene.remove(u.chute.g); u.chute = null; u.root.visible = true; u.pos.y = heightAt(u.pos.x, u.pos.z); }
  if (!u.alive) { animSoldier(u.m, dt, 0, false, 0, false, true); u.root.position.copy(u.pos); u.deadT += dt; return; }
  if (u.inVeh) { u.pos.copy(u.inVeh.pos); return; }
  if (u.chute) { paraMan(u, dt); return; }
  if (u.med === undefined) u.med = 3;
  u.hitT = (u.hitT ?? 99) + dt;
  if (u.healT > 0) { if ((u.healT -= dt) <= 0) { if (u.hitT > 3) { u.med--; wdDress(u); } } }
  else if (u.med > 0 && u.hitT > 4 && wdOpen(u)) u.healT = 3;
  const A = u.ai; A.t -= dt; A.cool -= dt; A.alert = Math.max(0, (A.alert || 0) - dt); A.react -= dt; A.rpgT -= dt;
  // look for an enemy a few times a second
  if (A.t <= 0) {
    A.t = rand(0.3, 0.55);
    const range = u.weapon === 'rpg' ? 260 : u.weapon === 'stinger' ? 2300 : u.weapon === 'svd' || u.weapon === 'bur' ? 480 : u.weapon === 'sg' ? SGU.far : A.range || 200;
    const t = findTarget(u, range, u.weapon === 'stinger' ? (t => isAir(t) && (!t.S.high || t.nk)) : u.weapon === 'rpg' ? (t => t.kind === 'veh' && (!isAir(t) || t.pos.y - heightAt(t.pos.x, t.pos.z) < 150) || Math.random() < 0.15) : null);
    if (!t && A.target && A.target.alive) { A.lostT = (A.lostT || 0) + 0.45; if (A.lostT > 3.5) { A.target = null; A.lostT = 0; } }   // out of sight: keep the last place in mind a little, then give up
    else { if (t && t === A.target && A.lostT > 0.8) A.react = Math.max(A.react, rand(0.3, 0.6) / DIFF.acc); A.lostT = 0; if (t !== A.target) { if (t && !A.target) A.react = rand(0.5, 1.1) / DIFF.acc; A.target = t; } if (t) A.lastSeen = unitCenter(t, A.lastSeen || V3()).clone(); }
    if (!t && A.target && !A.target.alive) A.target = null;
  }
  const T = A.target && A.target.alive ? A.target : null;
  if (T !== A.tgO) { A.tgO = T; A.tgT = 0; if (T) A.react = Math.max(A.react || 0, manReact(u, T)); } else if (T && !(A.react > 0)) A.tgT = (A.tgT || 0) + dt;   // a new target, whoever he fought before
  let speed = 0, aim = false;
  if (T) {
    const tc = A.lostT > 0 && A.lastSeen ? _v2.copy(A.lastSeen) : unitCenter(T, _v2), eye = unitEye(u, V3()), d = eye.distanceTo(tc);
    if (A.lostT > (u.weapon === 'pkm' ? 3.2 : 1.2)) A.cool = Math.max(A.cool, 0.3);   // stop wasting rounds at a spot that is empty
    const yaw = Math.atan2(-(tc.x - eye.x), -(tc.z - eye.z)); u.yaw = angLerp(u.yaw, yaw, Math.min(1, dt * 6));
    u.pitch = Math.atan2(tc.y - eye.y, Math.hypot(tc.x - eye.x, tc.z - eye.z)); aim = true;
    // move up when far, crouch when close and under fire
    if (A.mode === 'advance' && A.goal && (d > 60 || brRush(u, d, dt))) { speed = u.role === 'storm' ? 4 : 3.2; if (walkTo(u, A.goal.x, A.goal.z, speed, dt)) { A.mode = 'hold'; A.home.copy(u.pos); } aim = false; }
    else if (A.mode === 'follow' && A.leader && A.leader.alive && u.pos.distanceTo(A.leader.pos) > 25) { speed = 4; walkTo(u, A.leader.pos.x + A.off.x, A.leader.pos.z + A.off.z, speed, dt); }
    else u.spd = 0;
    u.crouch = u.spd < 0.1 && (A.alert > 0 || d < 80 || u.sup > 0.3) && !(A.mode === 'hold' && A.stand);
    if (A.react <= 0 && Math.abs(wrapA(yaw - u.yaw)) < 0.3) {   // nobody shoots over his shoulder
      if (u.weapon === 'rpg') {
        if (A.rpgT <= 0 && A.ammo > 0 && d < 260 && (T.kind === 'veh' || d < 120)) {
          A.rpgT = rand(5, 8); A.ammo--;
          const lead = T.vel ? _v1.copy(T.vel).multiplyScalar(d / 120) : _v1.set(0, 0, 0);
          const dir = V3().copy(tc).add(lead).sub(eye).normalize(); dir.x += rand(-1, 1) * 0.02 / DIFF.acc; dir.y += rand(-0.5, 1) * 0.02 / DIFF.acc + d * 0.00006; dir.z += rand(-1, 1) * 0.02 / DIFF.acc; dir.normalize();
          const o = eye.clone().addScaledVector(dir, 0.8); launch('rpg', o, dir.multiplyScalar(120), u); muzzleFx(o, dir, true); SND.shot(o, 'big');
          for (let i = 0; i < 14; i++) SMOKE.add(eye.x - dir.x * 1.5, eye.y, eye.z - dir.z * 1.5, -dir.x * 6 + rand(-1, 1), rand(0, 1), -dir.z * 6 + rand(-1, 1), rand(1.5, 3), 0.6, 3.5, 0xc9c2b5, 0xd6d0c4, 0.7, 0, 1.6, -0.1);   // back-blast
        }
      } else if (u.weapon === 'stinger') {
        if (A.rpgT <= 0 && A.ammo > 0 && isAir(T) && fairOK(T)) {
          A.rpgT = rand(18, 28); A.ammo--;
          const dir = V3().copy(tc).sub(eye).normalize(), o = eye.clone().addScaledVector(dir, 1);
          launch('stinger', o, dir.multiplyScalar(60), u, T); muzzleFx(o, dir, true); SND.shot(o, 'big');
          if (T.player) { HUD.warn(tr('missileWarn')); COCKPIT.say('missile'); } else if (Math.random() < 0.6) T.flareT = 3;
        }
      } else if (u.weapon === 'sg') { sguMan(u, T, tc, eye, d);
      } else if (u.weapon === 'svd' || u.weapon === 'bur') {
        if (A.cool <= 0) {
          A.cool = rand(1.8, 3.4);
          const spread = (0.002 + d * 0.000012) / DIFF.acc * (T.isPlayer ? 1.6 : 1) * (T.crouch ? 1.3 : 1) * (1 + 1.5 * Math.exp(-(A.tgT || 0) / 1.5)) * pinK(u);
          const dir = V3().copy(tc).sub(eye).normalize(), o = eye.clone().addScaledVector(dir, 0.7);
          fireBullet(o, dir, u.weapon, u, spread); muzzleFx(o, dir); SND.shot(o, 'ak');
        }
      } else if (A.cool <= 0) {
        // bursts: aimed shots, a pause, again
        if (A.burst <= 0) { A.burst = u.weapon === 'pkm' ? Math.floor(rand(5, 10)) : Math.floor(rand(2, 6)); }
        A.cool = u.weapon === 'pkm' ? 0.09 : 0.11; A.burst--;
        if (A.burst <= 0) A.cool = rand(0.6, 1.6);
        const spread = (0.012 + d * 0.00016 + (u.spd > 0.5 ? 0.03 : 0) + (T.isPlayer ? 0.018 : 0)) / DIFF.acc * (T.crouch ? 1.4 : 1) * (1 + 1.2 * Math.exp(-(A.tgT || 0) / 1.3)) * pinK(u);   // the first rounds are hasty
        const dir = V3().copy(tc).sub(eye).normalize(), o = eye.clone().addScaledVector(dir, 0.7);
        fireBullet(o, dir, u.weapon === 'pkm' ? 'pkm' : 'ak', u, spread);
        muzzleFx(o, dir); SND.shot(o, u.weapon === 'pkm' ? 'mg' : 'ak');
      }
    }
  } else {
    u.crouch = false; A.burst = 0;
    if (A.mode === 'follow' && A.leader && A.leader.alive) {
      const tx = A.leader.pos.x + A.off.x, tz = A.leader.pos.z + A.off.z, d = Math.hypot(tx - u.pos.x, tz - u.pos.z);
      if (d > 2.5) { speed = d > 12 ? 4.5 : 2.2; walkTo(u, tx, tz, speed, dt); u.yaw = angLerp(u.yaw, u.moveYaw, Math.min(1, dt * 5)); } else { u.spd = 0; u.yaw = angLerp(u.yaw, A.leader.yaw, dt * 2); }
    } else if ((A.mode === 'advance' || A.mode === 'patrol') && A.goal) {
      if (walkTo(u, A.goal.x, A.goal.z, A.mode === 'advance' ? 3.4 : 1.6, dt)) { if (A.mode === 'patrol') A.goal = V3(A.home.x + rand(-30, 30), 0, A.home.z + rand(-30, 30)); else { A.mode = 'hold'; A.home.copy(u.pos); } }
      u.yaw = angLerp(u.yaw, u.moveYaw, Math.min(1, dt * 5));
    } else if (A.mode === 'hold' && A.home && Math.hypot(A.home.x - u.pos.x, A.home.z - u.pos.z) > 1.5) { walkTo(u, A.home.x, A.home.z, 2, dt); u.yaw = angLerp(u.yaw, u.moveYaw, Math.min(1, dt * 5)); }
    else u.spd = 0;
  }
  u.vel.set(-Math.sin(u.moveYaw || 0) * u.spd, 0, -Math.cos(u.moveYaw || 0) * u.spd);
  u.root.position.copy(u.pos); u.root.rotation.y = u.spd > 0.3 && u.swim ? u.moveYaw || u.yaw : u.yaw;
  const ws = waterAt(u.pos.x, u.pos.z); u.swim = ws - u.pos.y > SWIM_DEPTH;
  if (u.swim) u.root.position.y = ws - 1.2;   // afloat, the head out of the water
  if (camera.position.distanceToSquared(u.pos) < 260 * 260) animSoldier(u.m, dt, u.spd, u.crouch, u.pitch, aim, false, u.swim);
}

// ---- ground vehicles ----
function driveVeh(u, thr, steer, dt) {
  const S = u.S, ox = u.pos.x, oz = u.pos.z;
  const target = thr * S.maxV * (thr < 0 ? 0.4 : 1);
  u.speed += clamp(target - u.speed, -S.acc * 1.6 * dt, S.acc * dt);
  if (Math.abs(thr) < 0.05) u.speed *= Math.max(0, 1 - dt * 1.2);
  // slopes slow a vehicle down; it cannot climb a cliff
  const fx = -Math.sin(u.yaw), fz = -Math.cos(u.yaw);
  const slope = (heightAt(u.pos.x + fx * 3, u.pos.z + fz * 3) - heightAt(u.pos.x, u.pos.z)) / 3 * Math.sign(u.speed);
  if (slope > 0.45) u.speed *= 0.9; else if (slope > 0.2) u.speed *= 1 - dt * slope * 2;
  const tr = S.turn * (u.cls === 'tank' || u.cls === 'ifv' ? 1 : clamp(Math.abs(u.speed) / 4, 0, 1) * Math.sign(u.speed || 1));
  u.yaw += -steer * tr * dt;
  u.pos.x += fx * u.speed * dt; u.pos.z += fz * u.speed * dt;
  // walls, rocks and other vehicles stop it
  const r = u.m.half.x + 0.4;
  if (collideCircle(_v1.copy(u.pos).add(V3(fx * u.m.half.z * 0.6, 0, fz * u.m.half.z * 0.6)), r, 2)) { u.pos.x = ox; u.pos.z = oz; u.speed *= -0.2; if (Math.abs(u.speed) > 6) CAM.shake = Math.max(CAM.shake, 0.3); }
  for (const o of UNITS) {
    if (o === u || !o.root.visible || isAir(o) || o.inVeh) continue;
    const dx = o.pos.x - u.pos.x, dz = o.pos.z - u.pos.z, d2 = dx * dx + dz * dz;
    if (o.kind === 'man') { if (o.alive && !(u.afEx && o.squad === u.afEx) && d2 < (u.m.half.x + 0.3) ** 2 + 1 && Math.abs(u.speed) > 2.5) damage(o, 200, 'blast', u); continue; }   // run over
    const rr = (u.m.half.x + o.m.half.x) * 0.9 + 0.5;
    if (d2 < rr * rr * 1.6) { const d = Math.sqrt(d2) || 1, push = (rr * 1.26 - d); if (push > 0) { u.pos.x -= dx / d * push * 0.5; u.pos.z -= dz / d * push * 0.5; u.speed *= 0.9; } }
  }
  inWorld(u.pos);
  u.vel.set((u.pos.x - ox) / dt, 0, (u.pos.z - oz) / dt);
  placeVeh(u, dt);
}
// turn the turret and gun towards a world point; true when on target
function aimTurret(u, p, dt) {
  const m = u.m; if (!m.turret) return false;
  const base = V3(); m.turret.getWorldPosition(base); if (m.aimGun) base.y = m.gun.getWorldPosition(V3()).y;   // the barrel's own height, not the turret's zero
  // a radar-laid gun is stabilised: it allows for the tilt of the hull both ways, or on a slope it would miss an aircraft by a tenth of the range
  const lv = u.S.radar && m.gun ? m.gun.getWorldPosition(V3()).sub(p).negate().applyQuaternion(u.root.quaternion.clone().invert()) : null;
  const yawW = Math.atan2(-(p.x - base.x), -(p.z - base.z)), local = lv ? Math.atan2(-lv.x, -lv.z) : wrapA(yawW - u.yaw);
  const lim = u.S.arc, dy = wrapA((lim ? clamp(local, -lim, lim) : local) - u.tYaw), tr = (u.S.tr || 1) * dt; u.arcOff = lim ? Math.max(0, Math.abs(local) - lim) : 0;   // a gun in the front plate swings only a little
  u.tYaw += clamp(dy, -tr, tr);
  const pitch = lv ? Math.atan2(lv.y, Math.hypot(lv.x, lv.z)) : Math.atan2(p.y - base.y, Math.hypot(p.x - base.x, p.z - base.z)) - u.pitch * Math.cos(u.tYaw);
  u.gPitch += clamp(clamp(pitch, -0.12, u.S.aa ? 1.57 : u.cls === 'static' ? 1.3 : 0.35) - u.gPitch, -tr * 0.6, tr * 0.6);
  m.turret.rotation.y = u.tYaw; if (m.gun) m.gun.rotation.x = u.gPitch;
  return Math.abs(dy) < 0.04 && !(u.arcOff > 0.02);
}
function muzzleWorld(u, out = V3()) { return u.m.muz ? u.m.muz.getWorldPosition(out) : unitEye(u, out); }
function muzzleDir(u, out = V3()) { u.m.muz.getWorldQuaternion(_q1); return out.set(0, 0, -1).applyQuaternion(_q1); }
// fire the main weapon of a vehicle along its gun
function vehFire(u, which = 'main') {
  const S = u.S, o = muzzleWorld(u), dir = muzzleDir(u);
  if (which === 'mg') {
    if (u.mgT > 0) return false; u.mgT = 0.1;
    const mo = o.clone().addScaledVector(dir, -0.5).add(_v1.set(0.25, -0.05, 0).applyQuaternion(_q1));
    fireBullet(mo, dir, 'pkm', u, 0.004); muzzleFx(mo, dir); SND.shot(mo, 'mg'); return true;
  }
  if (u.reload > 0) return false;
  if (S.gun === 'shell115' || S.gun === 'he73') {
    u.reload = S.gun === 'shell115' ? 6.5 : 3.5;
    launch(S.gun, o.clone().addScaledVector(dir, 0.3), dir.clone().multiplyScalar(PSPEC[S.gun].v), u);
    muzzleFx(o, dir, 2); SND.cannon(o); flashLight(o, 30, 30, 0.08);
    u.recoil = 1; if (u.player) CAM.shake = Math.max(CAM.shake, 0.5);
    return true;
  }
  if (S.gun === 'zu') { u.reload = S.radar ? 0.035 : 0.055; u.zb = -(u.zb || 1); const zo = o.clone().add(_v1.set(u.zb > 0 ? 0 : -0.44, 0, 0).applyQuaternion(_q1)); fireBullet(zo, dir, S.cal || 'zu', u, S.radar && !u.player && u.ai.pj ? 0.0015 : 0.006); muzzleFx(zo, dir); SND.shot(zo, 'mg'); return true; }
  if (S.gun === 'kpvt' || S.gun === 'hmg') { u.reload = S.gun === 'kpvt' ? 0.11 : 0.09; fireBullet(o, dir, S.gun === 'kpvt' ? 'kpvt' : 'hmg', u, 0.005); muzzleFx(o, dir); SND.shot(o, 'mg'); return true; }
  return false;
}
// ---- steering round houses, rocks, wrecks and other vehicles: try headings close to the wanted one, take the first clear one ----
const _pr = V3(), AV_TRY = [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.3, -1.3, 1.8, -1.8];
function headingClear(u, a, L) {
  const fx = -Math.sin(a), fz = -Math.cos(a), r = u.m.half.x + 0.6;
  let py = heightAt(u.pos.x, u.pos.z);
  for (let s = 4; s <= L; s += 4) {
    const x = u.pos.x + fx * s, z = u.pos.z + fz * s, y = heightAt(x, z);
    if ((y - py) / 4 > 0.42) return false; py = y;
    _pr.set(x, y, z); if (collideCircle(_pr, r, 2)) return false;
    for (const o of UNITS) if (o !== u && o.kind === 'veh' && !isAir(o) && Math.abs(o.pos.x - x) < 9 && Math.abs(o.pos.z - z) < 9 && Math.hypot(o.pos.x - x, o.pos.z - z) < r + o.m.half.x + (o.alive ? 1.5 : 2.5)) return false;
  }
  return true;
}
function avoidHeading(u, want, d, dt) {
  const A = u.ai;
  if ((A.avT = (A.avT || 0) - dt) <= 0 || A.avO === undefined) {
    A.avT = 0.25; const L = clamp(d, 6, 18), prev = A.avO || 0;
    const tries = AV_TRY.slice().sort((p, q) => Math.abs(p) + Math.abs(p - prev) * 0.25 - Math.abs(q) - Math.abs(q - prev) * 0.25);
    A.avO = 0; for (const o of tries) if (headingClear(u, want + o, L)) { A.avO = o; break; }
  }
  return want + A.avO;
}
function artyAI(u, dt) {
  const A = u.ai, S = u.S.arty; if (!u.crew) return;
  if ((A.at = (A.at || rand(3, 8)) - dt) > 0) return; A.at = rand(1.5, 3);
  if (u.reload > 0 || u.salvo > 0) return;
  // a target that our own soldiers have in sight: an enemy on the ground near one of ours
  const cands = UNITS.filter(t => t.alive && enemyOf(u, t) && !isAir(t) && !t.inVeh && !(t.kind === 'veh' && !t.crew && !t.player));
  let best = null, bs = -1;
  for (const t of cands) {
    const d = Math.hypot(t.pos.x - u.pos.x, t.pos.z - u.pos.z); if (d < 200 || d > S.range) continue;
    let spotted = t.recS === u.side && t.recT > (GAME.t || 0), crowd = 0;   // reported by a reconnaissance aircraft (recon.js)
    for (const f of UNITS) if (f.alive && f.side === u.side && !isAir(f) && f.pos.distanceToSquared(t.pos) < 450 * 450) { spotted = true; break; }
    if (!spotted) continue;
    for (const o of cands) if (o.pos.distanceToSquared(t.pos) < 40 * 40) crowd += o.kind === 'veh' ? 3 : 1;
    if (crowd > bs) { bs = crowd; best = t; }
  }
  if (!best) return;
  const d = Math.hypot(best.pos.x - u.pos.x, best.pos.z - u.pos.z);
  const tgt = V3(best.pos.x + rand(-1, 1) * S.spread * 0.5, 0, best.pos.z + rand(-1, 1) * S.spread * 0.5);
  if (u.m.turret) u.m.turret.rotation.y = wrapA(Math.atan2(-(tgt.x - u.pos.x), -(tgt.z - u.pos.z)) - u.yaw);
  if (u.m.gun) u.m.gun.rotation.x = artyElev(u, d);
  if (artyFire(u, tgt)) u.reload *= rand(1, 1.5) / DIFF.acc;
}
function updateVeh(u, dt) {
  u.reload -= dt; u.mgT -= dt; u.flareT = Math.max(0, (u.flareT || 0) - dt);
  if (u.popT !== undefined && u.popT < 4) {   // a tank's turret thrown off by its own ammunition
    u.popT += dt; const tt = u.m.turret; u.popV.y -= 9.8 * dt; tt.position.addScaledVector(u.popV, dt); tt.rotation.x += dt * 3; tt.rotation.z += dt * 2;
    const wp = tt.getWorldPosition(V3()); if (wp.y < heightAt(wp.x, wp.z) + 0.5 && u.popV.y < 0) { u.popV.set(0, 0, 0); u.popT = 9; }
  }
  if (isAir(u)) { updateAir(u, dt); return; }
  if (!u.alive) return;
  if (u.S.arty) artyStep(u, dt);
  if (u.player) return;   // the player's vehicle is driven in player.js
  if (u.S.arty) { artyAI(u, dt); if (u.cls !== 'static') { driveVeh(u, 0, 0, dt); engineSound(u, 0.1); } return; }
  if (u.cls !== 'static') {
    const A = u.ai, arc = u.S.arc && u.crew ? amArc(u, dt) : null;
    if (arc !== null) driveVeh(u, 0, arc, dt);   // no turret: it stops and lays the gun with the whole hull (armour.js)
    else if (A.path && A.go && u.crew) {   // nobody at the wheel: it stays where it was left
      let tgt = A.path[A.pi]; if (!tgt) { driveVeh(u, 0, 0, dt); }
      else {
        let lx = tgt.x + (A.off || 0) * Math.cos(u.yaw), lz = tgt.z - (A.off || 0) * Math.sin(u.yaw);
        const dx = lx - u.pos.x, dz = lz - u.pos.z, d = Math.hypot(dx, dz);
        if (d < (A.pi < A.path.length - 1 ? 14 : 8)) A.pi++;
        const want = avoidHeading(u, Math.atan2(-dx, -dz), d, dt), err = wrapA(want - u.yaw);
        let thr = A.spd || 0.7;
        // keep distance from the vehicle ahead, stop for a wreck and then go round it
        if (A.ahead) { const da = A.ahead.pos.distanceTo(u.pos); if (A.ahead.alive && da < 22) thr *= clamp((da - 12) / 10, 0, 1); if (!A.ahead.alive && da < 16) { A.off = (A.off || 0) ? A.off : 6; A.offT = 6; } }
        if (A.offT > 0) { A.offT -= dt; if (A.offT <= 0) A.off = 0; }
        if (A.halt) thr = 0;
        if (A.revT > 0) { A.revT -= dt; driveVeh(u, -0.7, A.revS, dt); }
        else {
          driveVeh(u, thr * clamp(1 - Math.abs(err), 0.3, 1), clamp(-err * 2, -1, 1), dt);
          if (thr > 0.2 && Math.abs(u.speed) < 0.6) { A.stuckT = (A.stuckT || 0) + dt; if (A.stuckT > 2.5) { A.stuckT = 0; A.revT = rand(1.5, 2.5); A.revS = Math.random() < 0.5 ? -1 : 1; } } else A.stuckT = 0;
        }
      }
    } else if (u.cls !== 'static') driveVeh(u, 0, 0, dt);
  }
  // the gunner
  u.fiberCd = (u.fiberCd || 0) - dt;
  if (u.ammoF > 0 && u.crew && !u.player && u.ai.target && u.ai.target.alive && u.ai.target.kind === 'veh' && !isAir(u.ai.target) && u.fiberCd <= 0 && Math.random() < dt * 0.25) {
    const T = u.ai.target, d = T.pos.distanceTo(u.pos);
    if (d > 150 && d < 2200) { const p = fireFiber(u, null, () => unitCenter(T, V3())); if (p) u.fiberCd = rand(14, 22); }
  }
  if (u.S.gun && u.crew) {
    const A = u.ai; A.t -= dt;
    if (A.t <= 0) { A.t = rand(0.4, 0.8); A.target = u.S.aa ? findTarget(u, adNear(u, 1800), isAir) || findTarget(u, 600, null) : findTarget(u, u.cls === 'tank' ? 900 : u.cls === 'static' ? 800 : 550, u.cls === 'static' ? null : t => !isAir(t) || u.S.gun === 'kpvt'); if (A.target && (!A.seen || A.target !== A.tgO && !isAir(A.target))) { A.seen = true; A.cool = Math.max(A.cool || 0, rand(1, 2) / DIFF.acc); } A.tgO = A.target; }
    // anti-aircraft guns fight the aircraft first; a bomb or a missile only when there is no aircraft to shoot at,
    // or when it is coming down right on the gun
    if (u.S.aa && (A.pjT = (A.pjT || 0) - dt) <= 0) {
      A.pjT = 0.3; const air = A.target && A.target.alive && isAir(A.target);
      A.pj = u.S.radar ? radarProj(u) : incomingProj(u, 1200, air ? 150 : 400);
      if (A.pj !== A.pjLast) { A.pjLast = A.pj; A.cool = u.S.radar ? rand(0.1, 0.35) : Math.max(A.cool, rand(0.6, 1.4)); }   // the crew needs a moment to switch
    }
    const PJ = A.pj && A.pj.hp > 0 && PROJ.includes(A.pj) ? A.pj : null;
    if (PJ) {
      const d = PJ.pos.distanceTo(u.pos);
      if (!A.burst || !A.jit) A.jit = V3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(d * (u.S.radar ? 0.0004 : 0.0035));   // the gunner's error, new for each burst
      const tc = blAim(muzzleWorld(u, V3()), blCal(u), V3().copy(PJ.pos), PJ.vel).add(A.jit);   // where it will be when the shell gets there
      const on = aimTurret(u, tc, dt); A.cool -= dt;
      if (on && A.cool <= 0 && (!u.S.radar || radarSafe(u))) { if (!A.burst) A.burst = Math.floor(rand(4, 8)) * (u.S.radar ? 3 : 1); if (vehFire(u)) { A.burst--; if (A.burst <= 0) { A.cool = u.S.radar ? rand(0.1, 0.2) : rand(0.6, 1.3); A.jit = null; } } }
    }
    const T = !PJ && A.target && A.target.alive ? A.target : null;
    if (T) {
      const tc = unitCenter(T, V3()), cal = blCal(u); if (!A.burst || A.le == null) A.le = 1 + rand(-1, 1) * (u.S.radar ? 0.1 : 0.3) / DIFF.acc;   // the gunner misjudges the lead a little, anew for each burst
      if (cal) blAim(muzzleWorld(u, V3()), cal, tc, T.vel, A.le); else if (isAir(T) && T.vel) tc.addScaledVector(T.vel, tc.distanceTo(u.pos) / 850);
      const on = aimTurret(u, tc, dt); A.cool -= dt;
      if (on && A.cool <= 0 && (!u.S.radar || radarSafe(u))) {
        if (u.S.gun === 'kpvt' || u.S.gun === 'hmg' || u.S.gun === 'zu') { if (!A.burst) A.burst = Math.floor(rand(4, 9)); if (vehFire(u)) { A.burst--; if (A.burst <= 0) A.cool = rand(0.8, 2) ; } }
        else if (T.kind === 'man' && u.S.mg && tc.distanceTo(u.pos) < 300) { if (vehFire(u, 'mg')) { A.burst = (A.burst || Math.floor(rand(5, 12))) - 1; if (A.burst <= 0) A.cool = rand(0.8, 1.8); } if (Math.random() < dt * 0.3) vehFire(u); }
        else if (vehFire(u)) A.cool = rand(0.5, 1.5);
      }
    } else A.seen = false;
  }
  if (u.m.turret && u.m.gun && u.recoil > 0) { u.recoil = Math.max(0, u.recoil - dt * 3); u.m.gun.position.z = (u.m.gun.userData.z0 ??= u.m.gun.position.z) + u.recoil * 0.4; }
  engineSound(u, Math.abs(u.speed) / (u.S.maxV || 10));
}
// the nearest enemy bomb or missile within range that is coming closer and will land within `near` m of the gun.
// The crews notice only some of them: a small dark thing falling fast is easy to miss.
function incomingProj(u, range, near) {
  let best = null, bd = range;
  for (const p of PROJ) {
    if (!(p.hp > 0) || p.t < 0.5 || !p.owner || !enemyOf(u, p)) continue;
    if ((p.aaSeen ??= Math.random() < 0.4) === false) continue;
    const dx = u.pos.x - p.pos.x, dy = u.pos.y - p.pos.y, dz = u.pos.z - p.pos.z, d = Math.hypot(dx, dy, dz);
    if (d > bd || dx * p.vel.x + dy * p.vel.y + dz * p.vel.z <= 0) continue;   // flying away
    let ax = p.pos.x, az = p.pos.z;   // where it will come down
    if (p.aim && typeof p.aim !== 'function') { ax = p.aim.x; az = p.aim.z; }
    else if (p.S.g > 0) { const h = Math.max(0, p.pos.y - heightAt(p.pos.x, p.pos.z)), tf = (p.vel.y + Math.sqrt(p.vel.y * p.vel.y + 2 * p.S.g * h)) / p.S.g; ax += p.vel.x * tf; az += p.vel.z * tf; }
    else { ax += p.vel.x * 3; az += p.vel.z * 3; }
    if (Math.hypot(ax - u.pos.x, az - u.pos.z) > near) continue;   // not coming here
    bd = d; best = p;
  }
  return best;
}
function engineSound(u, rate) {
  if (!AU.ctx || u.cls === 'static' || !u.alive) return;
  const d = camera.position.distanceTo(u.pos);
  const R = u.S.high ? 2600 : 260;
  if (d < R && !u.voice) u.voice = loopVoice(isAir(u) ? (u.cls === 'heli' ? 'rotor' : 'jet') : 'engine');
  if (d > R + 60 && u.voice) { killVoice(u.voice); u.voice = null; }
  if (u.voice) setVoice(u.voice, u.pos, u.player ? (isAir(u) ? 0.6 : 0.3) : isAir(u) ? 1.3 : 0.7, rate);
}

// ---- helicopters and aircraft ----
function airFire(u, what, aimP, target = null) {
  const o = muzzleWorld(u), fwd = V3(0, 0, -1).applyEuler(u.root.rotation);
  const dir = aimP ? V3().copy(aimP).sub(o).normalize() : fwd;
  if (what === 'gun') {
    if (u.reload > 0) return; if (u.S.gun === 'gau8') return hogFire(u, o, dir); u.reload = u.S.gun === 'gsh30' ? 0.05 : 0.07;
    fireBullet(o, dir, u.S.gun, u, u.S.gun === 'yakb' ? 0.008 : 0.006); airFlash(u, u.S.gun === 'gsh30' ? 2.6 : u.cls === 'heli' ? 1.5 : 1.9); SND.shot(o, 'mg');
  } else if (what === 'rocket') {
    if (u.ammoR <= 0 || u.mgT > 0) return; u.mgT = 0.09; u.ammoR--;
    const pod = u.m.podL ? (u.ammoR % 2 ? u.m.podL : u.m.podR).getWorldPosition(V3()) : o.clone().add(_v1.set(u.ammoR % 2 ? -3 : 3, -0.5, 0).applyEuler(u.root.rotation));
    const rd = aimP ? V3().copy(aimP).sub(pod).normalize() : fwd.clone();
    rd.x += rand(-1, 1) * 0.012; rd.y += rand(-1, 1) * 0.012; rd.z += rand(-1, 1) * 0.012;
    const rk = u.rocketK || 'rocket'; if (rk === 's24') u.mgT = 0.35; else if (rk === 's25') u.mgT = 0.6; else if (rk === 's13') u.mgT = 0.16;
    launch(rk, pod, rd.normalize().multiplyScalar(PSPEC[rk].v).add(u.vel), u);
  } else if (what === 'aam') {
    if (u.ammoA <= 0 || !target || u.mgT > 0) return; u.mgT = 0.5; u.ammoA--;
    const ao = V3().copy(u.pos).add(V3(u.ammoA % 2 ? -2.5 : 2.5, -0.8, 0).applyEuler(u.root.rotation));
    launch('aam', ao, fwd.clone().multiplyScalar(u.speed + 60), u, target);
    if (target.player) { HUD.warn(tr('missileWarn')); COCKPIT.say('missile'); } else if (Math.random() < 0.45) setTimeout(() => { target.flareT = 3; }, 1500);
  } else if (what === 'bomb') {
    if (u.ammoB <= 0 || u.mgT > 0) return; u.mgT = 0.25; u.ammoB--;
    const b = launch(u.bombK || 'bomb', V3().copy(u.pos).add(V3(u.ammoB % 2 ? -2.5 : 2.5, -1, 0).applyEuler(u.root.rotation)), V3().copy(u.vel).multiplyScalar(0.95), u);
    if (b.S.guided === 'kab' && aimP) { b.aim = V3().copy(aimP); laserOn(b, u, target); }   // the aircraft keeps the laser spot on the target
  } else if (what === 'cm') {
    if (!(u.ammoC > 0) || u.mgT > 0) return; u.mgT = 1; u.ammoC--;
    const co = V3().copy(u.pos).add(V3(u.ammoC % 2 ? -3 : 3, -1.5, 0).applyEuler(u.root.rotation));
    const p = launch(u.cmK || 'cruise', co, V3().copy(u.vel).multiplyScalar(0.9).add(V3(0, -3, 0)), u);
    p.aim = aimP ? V3().copy(aimP) : V3().copy(u.pos).addScaledVector(fwd, 4000); p.aim.y = heightAt(p.aim.x, p.aim.z);
    if (p.S.auto) p.seekU = target; laserOn(p, u, target);   // the Kh-101 and the nuclear missiles go on by themselves when the laser is lost
  } else if (what === 'agm') {
    if (u.ammoG <= 0) return; u.ammoG--;
    const go = V3().copy(u.pos).add(V3(u.ammoG % 2 ? -2 : 2, -0.8, 0).applyEuler(u.root.rotation));
    const p = launch('agm', go, fwd.clone().multiplyScalar(Math.max(u.speed, 60) + 40), u);
    if (u.cls === 'plane' && aimP) { p.S = AGM_LZ; p.aim = V3().copy(aimP); laserOn(p, u, target); }   // the Kh-25 and the Maverick of a jet: onto the laser spot, like the guided bombs
    else p.aim = u.player ? () => vehAimPoint() : (() => { const T = aimP; return () => T; })();
  }
}
function airMove(u, dt, want, spd, turnK = 1.2) {
  // fly towards `want` (a world point) at `spd`, banking into the turn
  const dx = want.x - u.pos.x, dy = want.y - u.pos.y, dz = want.z - u.pos.z;
  const wy = Math.atan2(-dx, -dz), err = wrapA(wy - u.yaw);
  const tr = (u.cls === 'plane' ? 0.55 : 0.9) * turnK;
  u.yaw += clamp(err, -tr * dt, tr * dt);
  u.roll = lerp(u.roll, clamp(err * 1.4, -1.1, 1.1) * (u.cls === 'plane' ? 1 : 0.5), Math.min(1, dt * 2));
  u.speed = lerp(u.speed, spd, Math.min(1, dt * 0.6));
  const vy = clamp(dy * 0.8, -u.speed * 0.6, u.speed * 0.5);
  u.vel.set(-Math.sin(u.yaw) * u.speed, vy, -Math.cos(u.yaw) * u.speed);
  u.pos.addScaledVector(u.vel, dt);
  u.pitch = lerp(u.pitch, u.cls === 'plane' ? Math.atan2(vy, u.speed) : -clamp(u.speed / u.S.maxV, 0, 1) * 0.25, Math.min(1, dt * 2));
}
// An-12 with paratroopers: fly over the point, green light, everyone out; with the player still aboard it circles the drop zone
function transportPlane(u, dt, ground) {
  const A = u.ai, dz = A.dz, alt = A.alt || 300, d = Math.hypot(dz.x - u.pos.x, dz.z - u.pos.z);
  const riding = typeof PL !== 'undefined' && PL.ride === u;
  if (A.phase === 'go') {
    airMove(u, dt, V3(dz.x, Math.max(ground, dz.y) + alt, dz.z), u.S.maxV * 0.75, 0.5);
    if (d < 230) { A.phase = 'drop'; u.arrived = true; if (u.cargo > 0) paraTroops(u); if (u.ammoB > 0) A.bombing = true; }
  } else if (A.phase === 'drop' && riding) {
    A.orb = (A.orb || Math.atan2(u.pos.z - dz.z, u.pos.x - dz.x)) + dt * 0.18;
    airMove(u, dt, V3(dz.x + Math.cos(A.orb) * 500, Math.max(ground, dz.y) + alt, dz.z + Math.sin(A.orb) * 500), u.S.maxV * 0.7, 0.6);
  } else if (A.phase === 'drop') { A.phase = 'back'; A.away = V3(u.pos.x - Math.sin(u.yaw) * 6000, 0, u.pos.z - Math.cos(u.yaw) * 6000); }
  else { airMove(u, dt, V3(A.away.x, u.pos.y + 40, A.away.z), u.S.maxV, 0.3); if (Math.abs(u.pos.x) > 4500 || Math.abs(u.pos.z) > 4500) u.gone = true; }
  if (A.bombing && u.ammoB > 0 && (A.dropT = (A.dropT || 0) - dt) <= 0) { A.dropT = 0.25; u.ammoB--; launch(u.bombK || 'bomb', V3().copy(u.pos).add(V3(0, -1, 16).applyEuler(u.root.rotation)), V3().copy(u.vel), u); }
}
const _dmgE = V3();
function updateAir(u, dt) {
  const m = u.m, A = u.ai;
  if (m.props) for (const p of m.props) p.rotation.z += dt * (u.alive ? 30 : 0);
  if (m.rotor) { m.rotor.rotation.y += dt * (u.alive || u.falling ? 26 : 0); if (m.rotor2) m.rotor2.rotation.y -= dt * (u.alive || u.falling ? 26 : 0); if (m.tail) m.tail.rotation.x += dt * 45; m.disc.material.opacity = 0.18; }
  if (u.flareT > 0 && Math.random() < dt * 20) FIRE.add(u.pos.x + rand(-2, 2), u.pos.y, u.pos.z + rand(-2, 2), rand(-15, 15), rand(-8, 2), rand(-15, 15), rand(1.5, 2.5), 1.2, 0.5, 0xffffff, 0xffb060, 1, 0.3, 0.5, 6);
  if (u.falling) {
    airFall(u, dt);   // combat.js: it goes down along its path, how depends on what broke
    const g = heightAt(u.pos.x, u.pos.z);
    u.root.position.copy(u.pos); u.root.rotation.set(u.pitch, u.yaw, u.roll, 'YXZ');
    let tq = u.pos.y < g + 60 ? airTouch(u) : null;   // a wing, the nose or the tail reaches the ground or a roof first
    if (tq && tq.side && u.pos.y > g + 3) {
      // a wing strikes first: it tears off there and the rest cartwheels on
      const W = u.wreck, s = tq.side; W.cut = W.cut || {};
      if (!W.cut[s]) {
        W.cut[s] = true; const h = u.m.half, w = tearOff(u, p => p.x * s > Math.max(0.9, h.x * 0.13), 3);
        if (w) w.v.multiplyScalar(0.15);
        explosionFx(u.root.localToWorld(_dmgE.copy(tq.p)), 3); u.vel.multiplyScalar(0.6); u.vel.y = Math.max(u.vel.y, 3); W.mode = 'blowup'; W.lift = 0; tq = null;
      }
    }
    if (tq && u.pos.y > g + 0.5 && inBuilding(u.root.localToWorld(_dmgE.copy(tq.p)))) u.onBld = true;   // held up where it struck a roof or a wall; on the ground it settles flat
    if (u.pos.y < g + 0.5 || u.onBld || tq) {
      const hs = Math.hypot(u.vel.x, u.vel.z);
      u.falling = false; if (!u.onBld) u.pos.y = g + 0.3; u.pitch = 0.1; u.roll = clamp(u.roll % 6.283, -0.5, 0.5) || 0.3; explosionFx(V3().copy(u.pos).add(V3(0, 1, 0)), u.cls === 'plane' ? 5 : 4);
      // a fast, flat hit: it ploughs on along the ground, shedding pieces
      // (not into a mountainside, a house, or after flying straight into the ground)
      const ahead = hs > 1 ? heightAt(u.pos.x + u.vel.x / hs * 20, u.pos.z + u.vel.z / hs * 20) - g : 0;
      if (u.cls === 'plane' && !u.crash && !u.onBld && hs > 25 && u.vel.y > -hs * 1.2 && ahead < 6) {
        u.skid = { v: V3(u.vel.x, 0, u.vel.z).multiplyScalar(0.45), t: 0, boom: 0.4 };
        const h = u.m.half; for (const s of [-1, 1]) if (Math.random() < 0.6) { const w = tearOff(u, p => p.x * s > Math.max(1.4, h.x * 0.35), 4); if (w) { w.v.y = rand(4, 9); w.v.multiplyScalar(0.5); } }
      }
      debris(V3().copy(u.pos).add(V3(0, 1, 0)), 30, 14, 1.6);
      blast(u.pos, 2, 12, 200, u.lastHit); u.root.traverse(o => { if (o.isMesh && o.material !== M.glass) o.material = M.burnt; }); if (m.disc) m.disc.visible = false;
      if (u.voice) { killVoice(u.voice); u.voice = null; }
      if (!u.onBld) settleWreck(u);
    }
    placeVeh(u, dt); return;
  }
  if (u.skid) {   // ploughing along the ground after a fast crash
    const S = u.skid, sp = S.v.length(); S.t += dt;
    if (sp < 0.5 || S.t > 6) { u.skid = null; settleWreck(u); placeVeh(u, dt); return; }
    S.v.multiplyScalar(Math.max(0, sp - dt * 22) / sp);
    // a steep slope or a wall ahead stops it dead
    const nx = u.pos.x + S.v.x * dt, nz = u.pos.z + S.v.z * dt, rise = heightAt(nx, nz) - heightAt(u.pos.x, u.pos.z);
    _dmgE.set(S.v.x / sp, 0, S.v.z / sp);
    if (rise > sp * dt * 0.6 || rayBld(V3(u.pos.x, u.pos.y + 1.5, u.pos.z), _dmgE, sp * dt + u.m.half.z * 0.6)) { explosionFx(V3().copy(u.pos).add(V3(0, 1.5, 0)), 3); u.skid = null; settleWreck(u); placeVeh(u, dt); return; }
    u.pos.x = nx; u.pos.z = nz;
    u.yaw += dt * 0.3 * Math.sign(u.roll || 1) * Math.min(1, sp / 30);
    settleWreck(u);   // it rides the slope under its wings, not through it
    if (Math.random() < dt * 30) SMOKE.add(u.pos.x + rand(-3, 3), u.pos.y + 0.5, u.pos.z + rand(-3, 3), rand(-2, 2), rand(1, 3), rand(-2, 2), rand(2, 4), 2, 7, 0xa08a6a, 0xc8b89c, 0.7, 0, 1.2, 0);
    if ((S.boom -= dt) <= 0 && sp > 10) { S.boom = rand(0.5, 1.2); explosionFx(V3().copy(u.pos).add(V3(rand(-3, 3), 1, rand(-3, 3))), 2.5); }
    u.root.position.copy(u.pos); u.root.rotation.set(u.pitch, u.yaw, u.roll, 'YXZ'); return;
  }
  if (!u.alive) return;
  u.pf = partFrame(u, dt); if (!u.alive) return;   // combat.js: a burning engine, a lost wing tip, a shot-up tail
  // a hit engine trails smoke, below a fifth of its health it burns
  if (u.hp < u.maxHp * 0.45 && Math.random() < dt * (u.hp < u.maxHp * 0.2 ? 35 : 14)) {
    const pl = u.cls === 'plane', e = u.root.localToWorld(_dmgE.set(0, u.m.cy + (pl ? 0 : u.m.half.y * 0.5), pl ? u.m.half.z * 0.75 : 0)), burn = u.hp < u.maxHp * 0.2;
    SMOKE.add(e.x, e.y, e.z, 0, 0.5, 0, rand(3, 6), burn ? 1.4 : 0.9, burn ? 6 : 4, burn ? 0x1d1a17 : 0x4a4640, 0x6a655c, burn ? 0.8 : 0.55, 0, 0.3, -0.1);
    if (burn && Math.random() < 0.6) FIRE.add(e.x, e.y, e.z, u.vel.x * 0.98, u.vel.y * 0.98, u.vel.z * 0.98, rand(0.15, 0.35), 1.1, 0.4, 0xffd080, 0xe07a20, 0.9, 0, 1, 0);
  }
  if (u.onGear) { if (u.player) placeVeh(u, dt); else aeroRest(u, dt); return; }   // standing or rolling on its wheels (aero.js)
  engineSound(u, clamp(u.speed / u.S.maxV, 0, 1));
  if (u.player) { placeVeh(u, dt); return; }
  if (u.loose) { flyLoose(u, dt); placeVeh(u, dt); return; }   // the pilot climbed out: it flies on by itself (player.js)
  const ground = Math.max(heightAt(u.pos.x, u.pos.z), heightAt(u.pos.x - Math.sin(u.yaw) * 150, u.pos.z - Math.cos(u.yaw) * 150));
  A.t -= dt;
  if (u.cls === 'heli') {
    if (A.t <= 0 && u.S.gun) { A.t = rand(0.8, 1.4); A.target = findTarget(u, 900, t => !isAir(t) || t.cls === 'heli'); }
    const T = u.S.gun && A.target && A.target.alive ? A.target : null;   // a transport has no gun: no attack runs
    if (A.hov) snHover(u, dt);   // js/hsniper.js
    else if (A.lz) transportHeli(u, dt, ground);
    else if (A.route) {   // transport: fly the route, land at the end
      const wp = A.route[A.ri]; if (wp) { const want = V3(wp.x, ground + (A.alt || 60), wp.z); airMove(u, dt, want, u.S.maxV * 0.8); if (Math.hypot(wp.x - u.pos.x, wp.z - u.pos.z) < 60) A.ri++; } else { u.speed *= 1 - dt; airMove(u, dt, V3(u.pos.x, heightAt(u.pos.x, u.pos.z) + 40, u.pos.z), 0); }
    } else if (T) {
      // an attack run: come in from 900 m, fire from 700 down to 250, then break off and circle back
      const tc = unitCenter(T, V3()), d = Math.hypot(tc.x - u.pos.x, tc.z - u.pos.z);
      if (A.breakT > 0) { A.breakT -= dt; airMove(u, dt, V3(u.pos.x + A.bx, ground + 90, u.pos.z + A.bz), u.S.maxV); }
      else {
        airMove(u, dt, V3(tc.x, Math.max(ground + 45, tc.y + d * 0.12), tc.z), d > 400 ? u.S.maxV : u.S.maxV * 0.55, 1.5);
        const fwd = V3(0, 0, -1).applyEuler(u.root.rotation), to = V3().copy(tc).sub(u.pos).normalize();
        if (d < 750 && fwd.dot(to) > 0.95) { airFire(u, 'gun', tc); if (d > 280 && Math.random() < dt * 2.5) airFire(u, 'rocket', tc); }
        if (d < 230) { A.breakT = rand(5, 8); const a = u.yaw + rand(-1, 1); A.bx = -Math.sin(a) * 900; A.bz = -Math.cos(a) * 900; }
      }
    } else {   // circle the area it guards
      const c = A.center || u.pos, R = A.rad || 350; A.ang = (A.ang || 0) + dt * (A.rate || 0.12);
      airMove(u, dt, V3(c.x + Math.cos(A.ang) * R, ground + (A.alt || 90), c.z + Math.sin(A.ang) * R), u.S.maxV * (Math.hypot(c.x - u.pos.x, c.z - u.pos.z) > R + 250 ? 0.95 : 0.6));
    }
  } else if (A.dz) transportPlane(u, dt, ground);
  else if (u.S.high) {   // a bomber: level flight high above the target, a stick of bombs that walks across the point
    const tp = A.strike, alt = A.alt || 1100;
    if (tp && A.big && !A.done) bigStrike(u, dt, tp, alt);   // js/strike.js
    else if (tp && !A.done) {
      const d = Math.hypot(tp.x - u.pos.x, tp.z - u.pos.z), h = u.pos.y - tp.y, fall = Math.sqrt(2 * Math.max(50, h) / 9.8);
      const lead = u.speed * fall, half = u.speed * 0.1 * u.S.bombs / 2;
      airMove(u, dt, V3(tp.x, tp.y + alt, tp.z), u.S.maxV * 0.9, 0.5);
      if (d < lead + half && u.ammoB > 0) { A.dropT = (A.dropT || 0) - dt; if (A.dropT <= 0) { A.dropT = 0.1; u.ammoB--; launch(u.bombK || 'bomb', V3().copy(u.pos).add(V3(rand(-1, 1), -2, rand(-2, 2)).applyEuler(u.root.rotation)), V3().copy(u.vel), u); } }
      if (u.ammoB <= 0) { A.done = true; A.away = V3(u.pos.x - Math.sin(u.yaw) * 6000, 0, u.pos.z - Math.cos(u.yaw) * 6000); }
    } else {
      const aw = A.away || V3(u.pos.x - Math.sin(u.yaw) * 6000, 0, u.pos.z - Math.cos(u.yaw) * 6000);
      airMove(u, dt, V3(aw.x, u.pos.y, aw.z), u.S.maxV, 0.3);
      const far = Math.max(5000, WORLD.play + 1500); if (Math.abs(u.pos.x) > far || Math.abs(u.pos.z) > far || Math.hypot(aw.x - u.pos.x, aw.z - u.pos.z) < 400) u.gone = true;   // (the big map is 25 km)
    }
  } else if (A.role) battleJet(u, dt, ground);
  else {   // jets: an attack on a point, or a pass overhead
    const tp = A.strike;
    if (tp && !A.done) {
      const d = Math.hypot(tp.x - u.pos.x, tp.z - u.pos.z);
      const alt = d > 1300 ? 320 : d > 500 ? lerp(70, 320, (d - 500) / 800) : 70;
      airMove(u, dt, V3(tp.x, heightAt(tp.x, tp.z) + alt, tp.z), u.S.maxV * 0.75, 0.9);
      const fwd = V3(0, 0, -1).applyEuler(u.root.rotation), to = V3().copy(tp).sub(u.pos).normalize();
      if (d < 900 && d > 350 && fwd.dot(to) > 0.97) { airFire(u, 'rocket', tp); if (u.S.gun) airFire(u, 'gun', tp); }
      if (u.ammoC > 0 && d < 4000 && d > 1200 && fwd.dot(to) > 0.8) airFire(u, 'cm', tp);
      if (d < (PSPEC[u.bombK || 'bomb'].glide ? 4500 : PSPEC[u.bombK || 'bomb'].guided ? 1600 : 420) && u.ammoB > 0) airFire(u, 'bomb', tp);
      if (d < 220) { A.done = true; A.away = V3(u.pos.x - Math.sin(u.yaw) * 4000, 0, u.pos.z - Math.cos(u.yaw) * 4000); }
    } else {
      const aw = A.away || V3(u.pos.x - Math.sin(u.yaw) * 4000, 0, u.pos.z - Math.cos(u.yaw) * 4000);
      airMove(u, dt, V3(aw.x, ground + (A.alt || 350), aw.z), u.S.maxV, 0.5);
      const far = Math.max(3300, WORLD.play + 1000); if (Math.abs(u.pos.x) > far || Math.abs(u.pos.z) > far || Math.hypot(aw.x - u.pos.x, aw.z - u.pos.z) < 300) { u.gone = true; }
    }
    if (u.pos.y < ground + 15) u.pos.y = ground + 15;
  }
  placeVeh(u, dt);
  if (u.pf) { u.root.rotation.z += u.pf.bank; u.pos.y -= ((u.pf.lift - 1) * 10 + (1 - u.pf.power) * 5) * dt; }   // it hangs on the shorter wing and sinks
  // an AI plane flying low over hills: a wing tip, the nose or the tail can catch a ridge or a house too
  if (u.cls === 'plane' && u.pos.y - heightAt(u.pos.x, u.pos.z) < u.m.half.x + u.m.half.z + 10) {
    const tq = airTouch(u); if (tq) kill(u, null, tq.side < 0 ? 'wingL' : tq.side > 0 ? 'wingR' : 'crash');
  }
}
// a wreck lying on a slope: tilted to the ground under its wing tips, nose and tail, so a long wing does not sink into the hill
function settleWreck(u) {
  const pts = airPoints(u), c = Math.cos(u.yaw), s = Math.sin(u.yaw);
  let L = null, R = null, N = null, T = null;
  for (const q of pts) { const p = q.p; if (!L || p.x < L.x) L = p; if (!R || p.x > R.x) R = p; if (!N || p.z < N.z) N = p; if (!T || p.z > T.z) T = p; }
  if (!L) { u.pos.y = heightAt(u.pos.x, u.pos.z) + 0.3; return; }
  // where each point would be with the wreck lying flat (yaw only)
  const hAt = p => heightAt(u.pos.x + p.x * c + p.z * s, u.pos.z - p.x * s + p.z * c);
  const hL = hAt(L), hR = hAt(R), hN = hAt(N), hT = hAt(T), h0 = heightAt(u.pos.x, u.pos.z);
  u.roll = R.x - L.x > 1 ? Math.atan2(hR - hL, R.x - L.x) : 0;
  u.pitch = T.z - N.z > 1 ? Math.atan2(hN - hT, T.z - N.z) : 0;
  u.pos.y = Math.max(h0, (hL + hR) / 2, (hN + hT) / 2) + 0.3;
  // then lift it until no part of it (engines, belly, fin) is under the ground: it rests on whatever it lies on
  if (!u.m.hull || u.m.hullN !== u.m.pts) {
    const root = u.root; root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), mm = new THREE.Matrix4(), hull = [];
    root.traverse(o => { if (!o.isMesh || !o.visible || (u.m.disc && o === u.m.disc)) return; const P = o.geometry.attributes.position; if (!P) return; mm.multiplyMatrices(inv, o.matrixWorld); const st = Math.max(1, Math.floor(P.count / 40)); for (let i = 0; i < P.count; i += st) hull.push(V3().fromBufferAttribute(P, i).applyMatrix4(mm)); });
    u.m.hull = hull; u.m.hullN = u.m.pts;
  }
  u.root.position.copy(u.pos); u.root.rotation.set(u.pitch, u.yaw, u.roll, 'YXZ'); u.root.updateMatrixWorld(true);
  // its lowest point rests on the ground: up out of a hill, or down off a hump into a hollow
  let gap = 1e9; for (const p of u.m.hull) { const w = u.root.localToWorld(_dmgE.copy(p)); gap = Math.min(gap, w.y - heightAt(w.x, w.z)); }
  if (gap < 1e8) u.pos.y -= clamp(gap - 0.1, -40, 40);
}
// a fighter or attack aircraft in a battle: it hunts enemy aircraft (fighters first), otherwise makes attack runs
// on ground targets near the front, breaks away and comes round again
// a Mi-8 with troops: fly to the landing zone short of the point, land, let the troops out, fly home
function transportHeli(u, dt, ground) {
  const A = u.ai, lz = A.lz, dh = Math.hypot(lz.x - u.pos.x, lz.z - u.pos.z), g = heightAt(u.pos.x, u.pos.z);
  if (A.phase === 'go') { airMove(u, dt, V3(lz.x, Math.max(ground + 50, heightAt(lz.x, lz.z) + 50), lz.z), dh > 300 ? u.S.maxV * 0.9 : Math.max(9, dh * 0.15), 1.2); if (dh < 45) A.phase = 'land'; }
  else if (A.phase === 'land') {
    airMove(u, dt, V3(lz.x, heightAt(lz.x, lz.z) + 1, lz.z), 7, 1);
    if (u.pos.y - g < 2.5) { u.pos.y = g + 1.2; u.vel.set(0, 0, 0); u.speed = 0; if (typeof PL !== 'undefined' && PL.ride === u) u.arrived = true; else if (typeof unloadTroops === 'function') unloadTroops(u); A.phase = 'wait'; A.wt = 4; }
  } else if (A.phase === 'wait') { u.vel.set(0, 0, 0); u.speed = 0; u.pos.y = g + 1.2; if (typeof PL !== 'undefined' && PL.ride === u) A.wt = Math.max(A.wt, 1.5); if ((A.wt -= dt) <= 0) A.phase = 'back'; }
  else { airMove(u, dt, V3(A.home.x, g + 120, A.home.z), u.S.maxV, 1); if (Math.hypot(A.home.x - u.pos.x, A.home.z - u.pos.z) < 150) u.gone = true; }
}
function battleJet(u, dt, ground) {
  const A = u.ai, fx = -Math.sin(u.yaw), fz = -Math.cos(u.yaw);
  if ((A.wt2 = (A.wt2 || 0) - dt) <= 0) {   // the slope ahead, seen in time: what has to be cleared, less what it can still climb on the way; and which side is lower
    A.wt2 = 0.12; A.wall = -1e9; const h = (d, s) => heightAt(u.pos.x + (fx - fz * s) * d, u.pos.z + (fz + fx * s) * d);
    for (const d of [80, 200, 350, 550, 800]) for (const s of [-0.25, 0, 0.25]) A.wall = Math.max(A.wall, h(d, s) - d * 0.22); A.low = h(450, -1) < h(450, 1) ? -1 : 1;
  }
  if (u.pos.y < A.wall + 55) { airMove(u, dt, V3(u.pos.x + (fx - fz * A.low * 0.8) * 900, Math.max(u.pos.y, A.wall) + 260, u.pos.z + (fz + fx * A.low * 0.8) * 900), u.S.maxV * 0.8, 1.2); return; }
  A.t2 = (A.t2 || 0) - dt; A.aamT = (A.aamT || 0) - dt; A.runT = (A.runT || 0) + dt;
  if (A.t2 <= 0) {
    A.t2 = 1.2;
    let best = null, bd = u.ammoM > 0 ? 7000 : u.S.fighter ? 3400 : 1400;
    for (const t of UNITS) if (t.alive && isAir(t) && enemyOf(u, t) && !t.falling) { const d = t.pos.distanceTo(u.pos); if (d < bd) { bd = d; best = t; } }
    A.air = best;
    if (!A.air && (!A.gt || !A.gt.alive || A.runT > 30)) {
      const c = A.center || u.pos; let gb = null, gd = 1e9;
      for (const t of UNITS) {
        if (!t.alive || isAir(t) || !enemyOf(u, t) || t.inVeh || t.kind === 'veh' && !t.crew && !t.player) continue;
        const d = Math.hypot(t.pos.x - c.x, t.pos.z - c.z) * (t.kind === 'veh' ? 0.5 : 1) + rand(0, 250);
        if (d < gd && d < 1000) { gd = d; gb = t; }
      }
      // the big war: a far column, if nothing real is near (the one it is already going for, until the run is over)
      const keep = !gb && A.sq && A.sq.n > 0 && !A.sq.real && A.runT < 30 && WAR.sq.includes(A.sq);
      A.gt = gb; A.sq = gb ? null : keep ? A.sq : typeof warAirTarget === 'function' ? warAirTarget(u, c) : null;
      if (!keep) A.runT = 0;
    }
  }
  const fwd = V3(0, 0, -1).applyEuler(u.root.rotation), edge = WORLD.play + 250;
  if (Math.abs(u.pos.x) > edge || Math.abs(u.pos.z) > edge) { airMove(u, dt, V3(0, ground + 450, 0), u.S.maxV, 0.8); A.breakT = 0; }
  else if (A.breakT > 0) { A.breakT -= dt; airMove(u, dt, V3(u.pos.x + A.bx, ground + 280, u.pos.z + A.bz), u.S.maxV, 0.7); }
  else if (A.air && A.air.alive) {
    const T = A.air, d = T.pos.distanceTo(u.pos), lead = V3().copy(T.pos).addScaledVector(T.vel, Math.min(2, d / 700));
    lead.y = Math.max(lead.y, heightAt(lead.x, lead.z) + 40);
    airMove(u, dt, lead, u.S.maxV, 1.7);
    const dot = fwd.dot(V3().copy(lead).sub(u.pos).normalize());
    if (d < 900 && dot > 0.97 && u.S.gun) airFire(u, 'gun', blLead(u.pos, u.S.gun, unitCenter(T, V3()), T.vel, 1, u.speed));
    if (d < 2600 && d > 300 && dot > 0.88 && A.aamT <= 0 && u.ammoA > 0) { A.aamT = rand(6, 11); airFire(u, 'aam', null, T); }
    if (d < 130) { A.breakT = 3; const a = u.yaw + rand(-1.5, 1.5); A.bx = -Math.sin(a) * 800; A.bz = -Math.cos(a) * 800; }
  } else if (A.gt && A.gt.alive) {
    const tp = unitCenter(A.gt, V3()), d = Math.hypot(tp.x - u.pos.x, tp.z - u.pos.z);
    const alt = d > 1500 ? 320 : d > 500 ? lerp(80, 320, (d - 500) / 1000) : 80;
    airMove(u, dt, V3(tp.x, heightAt(tp.x, tp.z) + alt, tp.z), u.S.maxV * 0.8, 1);
    const dot = fwd.dot(V3().copy(tp).sub(u.pos).normalize());
    if (d < 1000 && d > 300 && dot > 0.96) { if (u.ammoR > 0 && (A.gt.kind === 'veh' || Math.random() < 0.3)) airFire(u, 'rocket', tp); airFire(u, 'gun', tp); }
    if (u.type === 'a10' && u.ammoG > 0 && A.gt.kind === 'veh' && d < 2600 && d > 900 && dot > 0.88 && Math.random() < dt * 0.6) airFire(u, 'agm', tp, A.gt);
    if (u.ammoC > 0 && d < 4000 && d > 1200 && dot > 0.8 && Math.random() < dt * 0.5) airFire(u, 'cm', tp, A.gt);
    const kab = PSPEC[u.bombK || 'bomb'].guided;   // a guided bomb is dropped further out and steers itself in
    if (d < (PSPEC[u.bombK || 'bomb'].glide ? 4500 : kab ? 1600 : 420) && u.ammoB > 0 && (kab || A.gt.kind === 'veh') && Math.random() < dt * 3) airFire(u, 'bomb', tp, A.gt);
    if (d < 250) { A.breakT = rand(7, 10); const a = u.yaw + rand(-0.6, 0.6); A.bx = -Math.sin(a) * 1500; A.bz = -Math.cos(a) * 1500; A.gt = null; }
  } else if (A.sq && A.sq.n > 0 && !A.sq.real && WAR.sq.includes(A.sq)) {   // an attack run on a far column: rockets, cannon, bombs
    const q = A.sq, tp = V3(q.x, heightAt(q.x, q.z) + 1, q.z), d = Math.hypot(tp.x - u.pos.x, tp.z - u.pos.z);
    const alt = d > 1500 ? 320 : d > 500 ? lerp(80, 320, (d - 500) / 1000) : 80;
    airMove(u, dt, V3(tp.x, tp.y + alt, tp.z), u.S.maxV * 0.8, 1);
    const dot = fwd.dot(V3().copy(tp).sub(u.pos).normalize());
    if (d < 1000 && d > 300 && dot > 0.96) { if (u.ammoR > 0 && Math.random() < 0.5) airFire(u, 'rocket', tp); airFire(u, 'gun', tp); if (u.S.gun) warStrafe(q, u, dt); }
    const bk = PSPEC[u.bombK || 'bomb'];
    if (d < (bk.glide ? 4500 : bk.guided ? 1600 : 420) && u.ammoB > 0 && Math.random() < dt * 3) airFire(u, 'bomb', tp);
    if (d < 250) { A.breakT = rand(7, 10); const a = u.yaw + rand(-0.6, 0.6); A.bx = -Math.sin(a) * 1500; A.bz = -Math.cos(a) * 1500; A.sq = null; A.runT = 31; }
  } else {
    const c = A.center || V3(); A.ang = (A.ang || 0) + dt * 0.1;
    airMove(u, dt, V3(c.x + Math.cos(A.ang) * 900, ground + 450, c.z + Math.sin(A.ang) * 900), u.S.maxV * 0.75, 0.6);
  }
  if (u.pos.y < ground + 25) { u.pos.y = ground + 25; if (u.vel.y < 0) u.vel.y = 0; }
}
function updateUnits(dt) {
  for (let i = UNITS.length - 1; i >= 0; i--) {
    const u = UNITS[i];
    if (u.gone) { removeUnit(u); continue; }
    if (u.isPlayer) continue;
    if (u.voice && !u.alive && !u.falling) { killVoice(u.voice); u.voice = null; }   // no engine left running in a wreck
    try {
    if (u.mirror || u.remote) { netPose(u, dt); continue; }   // another player's unit, or the host's unit on a guest's screen
    if (u.kind === 'man') { updateMan(u, dt); if (u.m.body) u.m.body.visible = (PL && PL.zoom) || camera.position.distanceToSquared(u.pos) < (650 * Math.min(1.5, drawK())) ** 2; } else updateVeh(u, dt);
    } catch (e) { guardUnit(u, e); continue; }
    // dead soldiers fade out after a while so the battlefield does not fill up
    if (u.kind === 'man' && !u.alive && u.deadT > 90) removeUnit(u);
    if (u.kind === 'veh' && !u.alive && !u.falling && u !== PL.veh) { u.wreckT = (u.wreckT || 0) + dt; if (u.wreckT > 150) removeUnit(u); }
  }
  updateTraps();
}
// carpet bombing: three Tu-22M3 one beside another, from far away and high up
function callBombers(p, side, n = 3) {
  const a = rand(0, Math.PI * 2);
  for (let k = 0; k < n; k++) {
    const back = 4200 + k * 250, off = (k - (n - 1) / 2) * 90;
    const sx = p.x + Math.sin(a) * back + Math.cos(a) * off, sz = p.z + Math.cos(a) * back - Math.sin(a) * off;
    const u = addVeh(side === 'muj' ? 'b52' : 'tu22', side, sx, sz, a, { alt: 0, crew: true });
    u.pos.y = p.y + 1100; u.speed = 230; u.ai.alt = 1100;
    u.ai.strike = V3(p.x + Math.cos(a) * off * 0.6, p.y, p.z - Math.sin(a) * off * 0.6);
  }
}
// air support: two Su-25 come in on the marked point
// the mujahideen have no aircraft: a mortar and a battery of 107-mm rockets do the job instead
function callMortars(p, side, owner = null, n = 8) {
  const o = owner || { side };
  for (let i = 0; i < n; i++) setTimeout(() => {
    if (GAME.state !== 'play' && GAME.state !== 'pause' && GAME.state !== 'respawn') return;
    const x = p.x + rand(-28, 28), z = p.z + rand(-28, 28);
    launch('mortar', V3(x, heightAt(x, z) + 160, z), V3(rand(-2, 2), -60, rand(-2, 2)), o);
  }, 1800 + i * rand(450, 800));
}
function callRockets(p, side, owner = null, n = 16) {
  const o = owner || { side }, b = MAP.bases[side] || { x: p.x, z: p.z + 1500 }, dx = p.x - b.x, dz = p.z - b.z, L = Math.hypot(dx, dz) || 1;
  for (let i = 0; i < n; i++) setTimeout(() => {
    if (GAME.state !== 'play' && GAME.state !== 'pause' && GAME.state !== 'respawn') return;
    const tx = p.x + rand(-45, 45), tz = p.z + rand(-45, 45), ty = heightAt(tx, tz);
    const s = V3(tx - dx / L * 1300, ty + 560, tz - dz / L * 1300), v = V3(tx, ty, tz).sub(s).normalize().multiplyScalar(230); v.y += 6.15;   // six seconds of flight: the whistle leaves time to hide (whistle.js)
    launch('r107', s, v, o); SND.whoosh(s);
  }, 800 + i * rand(120, 260));
}
function callAirstrike(p, side) {
  const a = rand(0, Math.PI * 2);
  for (let k = 0; k < 2; k++) {
    const sx = p.x + Math.sin(a) * (1900 + k * 120), sz = p.z + Math.cos(a) * (1900 + k * 120);
    const u = addVeh(side === 'sov' ? 'su25' : 'a10', side, sx + k * 40, sz, a, { alt: 330, crew: true }); u.speed = 180; u.ai.strike = V3(p.x + k * 25, p.y, p.z + rand(-15, 15)); u.god = false;
  }
}

// ======================= SUPERSONIC =======================
// Near Mach 1 a cone of vapour stands round the airframe; the interceptors light their afterburners; past Mach 1 the
// shock trails behind as a cone, and whoever it sweeps over hears the double crack of the sonic boom.
const SOUND_V = 343, _sb = V3(), _sd = V3();
function vaporCone(u) {
  const r = Math.min(3.2, Math.max(1.6, u.m.half.x * 0.38));
  const g = new THREE.ConeGeometry(r, r * 2.2, 20, 1, true); g.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xf4f6f8, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  mesh.position.set(0, 0.2, -u.m.half.z * 0.1); u.root.add(mesh); return mesh;
}
function abFlames(u) {
  const list = [];
  for (const n of u.m.nozzles || []) {
    const g = new THREE.ConeGeometry(0.5, 4.5, 12, 1, true); g.rotateX(Math.PI / 2); g.translate(0, 0, 2.25);
    const f = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xff9a40, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
    f.position.set(n[0], n[1], n[2]); u.root.add(f); list.push(f);
  }
  return list;
}
function sonicBoom(k) {
  if (AU.ctx) { const t = anow(); burst(AU.master, t, 'lowpass', 170, 0.7, 0.5, 1.2 * k); burst(AU.master, t + 0.15, 'lowpass', 210, 0.7, 0.45, 1.0 * k); burst(AU.master, t, 'bandpass', 900, 0.6, 0.12, 0.5 * k); }
  CAM.shake = Math.max(CAM.shake, 0.7 * k);
}
function updateSonic(dt) {
  for (const u of UNITS) {
    if (u.cls !== 'plane' || !u.root) continue;
    const v = u.alive ? (u.player ? u.speed : u.vel.length() || u.speed) : 0, M = v / SOUND_V;
    if (u.m.wings && u.alive) updateSweep(u, M, dt);
    const cone = u.alive && M > 0.93 && M < 1.12;
    if (cone && !u.vcone) u.vcone = vaporCone(u);
    if (u.vcone) { u.vcone.visible = cone; if (cone) { u.vcone.material.opacity = 0.42 * (1 - Math.abs(M - 1.02) / 0.1) * (0.75 + Math.random() * 0.25); u.vcone.scale.setScalar(0.9 + Math.random() * 0.15); } }
    if (u.S.mach) {
      const on = u.alive && (u.player ? !!(KEY.ShiftLeft || KEY.ShiftRight) && PL.veh === u : M > 0.85);
      if (on && !u.ab) u.ab = abFlames(u);
      if (u.ab) for (const f of u.ab) { f.visible = on; if (on) f.scale.set(1, 1, 0.8 + Math.random() * 0.5); }
    }
    if (u.alive && M > 1) {
      if (u.player && PL.veh === u) { if (!u.supersonic) { sonicBoom(0.45); HUD.msg(tr('sonic')); } }
      else {
        _sd.copy(u.vel).normalize(); _sb.copy(camera.position).sub(u.pos); const d = _sb.length();
        const inside = d > 5 && d < 3500 && -_sb.dot(_sd) / d > Math.cos(Math.asin(1 / M));   // behind the aircraft, inside the shock cone
        if (inside && !u.inCone) sonicBoom(clamp(1.2 - d / 3000, 0.25, 1));
        u.inCone = inside;
      }
    } else u.inCone = false;
    u.supersonic = u.alive && M > 1;
  }
}

function updateSweep(u, M, dt) {
  const mode = u.player && PL.veh === u ? PL.wingMode || 0 : 0;   // 0 automatic, 1 spread, 2 swept
  const want = mode === 1 ? 0 : mode === 2 ? 1 : clamp((M - 0.5) / 0.4, 0, 1);
  if (u.sweep === undefined) u.sweep = want;
  u.sweep += clamp(want - u.sweep, -dt * 0.4, dt * 0.4);
  for (const w of u.m.wings) w.g.rotation.y = -w.s * u.sweep * 0.84;
}

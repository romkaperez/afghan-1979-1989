'use strict';
// ======================= CALLING A TRANSPORT =======================
// On foot U calls a BMP (the mujahideen get an M113), I a Mi-8 (they get a UH-1). It comes to where you stand and waits
// for you: F into the troop compartment, T up on the armour. Then it takes you to the nearest point your side holds
// (or the base) and stops there; E lets you out. The helicopter lands by the red smoke, and flies home after.
const EVAC = { u: null, kind: '', stage: '', t: 0, cd: 0, dest: null, end: null, reT: 0, offT: 0 };
const EVAC_CD = 90, EVAC_WAIT = 75, EVAC_COME = 240;
const evacWet = (x, z) => waterAt(x, z) - heightAt(x, z) > 0.3;
// a landing spot for the helicopter: the flattest dry clear patch near (cx, cz), not a slope beside the player
function evacLZ(cx, cz, r) {
  let best = null, bs = -1;
  for (let k = 0; k < 60; k++) {
    const a = rand(0, 6.28), d = k ? rand(0, r * (1 + k / 20)) : 0, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, p = V3(x, heightAt(x, z), z);
    if (evacWet(x, z) || collideCircle(p.clone(), 6)) continue;
    let s = 1; for (const [ox, oz] of [[6, 0], [-6, 0], [0, 6], [0, -6]]) s = Math.min(s, 1 - Math.abs(heightAt(x + ox, z + oz) - p.y) / 6);
    s -= d / (r * 40); if (s > bs) { bs = s; best = p; }
    if (bs > 0.9 && k > 12) break;
  }
  return best || freeSpot(cx, cz, r);
}

// where to take the player: the nearest point his side holds, not under attack and not right here; or the base
function evacDest(p, side) {
  let best = null, bd = 1e9;
  for (const q of (MISSION && MISSION.pts) || []) {
    if (q.owner !== side || q.contested) continue;
    const d = Math.hypot(q.x - p.x, q.z - p.z); if (d > 200 && d < bd) { bd = d; best = { x: q.x, z: q.z, r: q.r || 30, name: q.name || '' }; }
  }
  const b = MAP && MAP.bases && MAP.bases[side];
  if (b) { const d = Math.hypot(b.x - p.x, b.z - p.z); if (d > 200 && d < bd) { bd = d; best = { x: b.x, z: b.z, r: 30, name: tr('evacBase') }; } }
  return best;
}
function evacCall(air) {
  if (!PL.body || !PL.body.alive) return;
  if (PL.veh || PL.ride || PL.armor) { HUD.msg(tr('evacInVeh')); return; }
  if (EVAC.u) { HUD.msg(tr('evacBusy')); return; }
  const now = GAME.t || 0;
  if (EVAC.cd > now) { HUD.msg(tr('evacCd').replace('%', Math.ceil(EVAC.cd - now))); return; }
  const side = PL.side, p = PL.body.pos, D = evacDest(p, side);
  if (!D) { HUD.msg(tr('evacNone')); return; }
  const dx = D.x - p.x, dz = D.z - p.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  const type = air ? (side === 'muj' ? 'uh1' : 'mi8') : (side === 'muj' ? 'm113' : 'bmp');
  const yaw = Math.atan2(ux, uz);   // it comes from the friendlies' side, facing the player
  let u;
  if (air) {
    const k = Math.min(L, 1400);
    u = addVeh(type, side, p.x + ux * k, p.z + uz * k, yaw, { alt: 90 }); u.speed = 30;
    const A = u.ai, b = MAP.bases[side] || D, q = evacLZ(p.x + ux * 28, p.z + uz * 28, 14);
    A.lz = V3(q.x, 0, q.z); A.phase = 'go'; A.home = V3(b.x, 0, b.z); A.bt = 999;
    PL.smoke = { p: V3(q.x, q.y, q.z), t: 45 };   // the red smoke: land here
  } else {
    let s = null;
    for (const k of [420, 320, 520, 240, 180]) { const kk = Math.min(k, L * 0.9), q = freeSpot(p.x + ux * kk, p.z + uz * kk, 25); if (!evacWet(q.x, q.z)) { s = q; break; } }
    if (!s) s = freeSpot(p.x + ux * 200, p.z + uz * 200, 40);
    u = addVeh(type, side, s.x, s.z, yaw);
    const A = u.ai; A.path = [V3(p.x, 0, p.z)]; A.pi = 0; A.go = true; A.spd = 0.95; A.bt = 999;
  }
  u.evac = true; u.cargo = 0; u.crew = true;
  if (MP.client) u.own = true;   // a guest's transport is his own machine: the host sees it like his others
  Object.assign(EVAC, { u, kind: air ? 'air' : 'ground', stage: 'come', t: 0, dest: D, end: null, reT: 1.5, offT: 0, cd: now + EVAC_CD });
  HUD.radio(tr(air ? 'evacAir' : 'evacGround')); SND.click();
}
// on board: off to the friendlies
function evacGo() {
  const u = EVAC.u, A = u.ai, D = EVAC.dest, p = u.pos, dx = p.x - D.x, dz = p.z - D.z, L = Math.hypot(dx, dz) || 1;
  EVAC.stage = 'go'; EVAC.offT = 0; u.arrived = false; if (PL.ride === u) PL.arrived = false;
  if (EVAC.kind === 'ground') {
    const k = Math.min(L, D.r * 0.6 + 8), e = V3(D.x + dx / L * k, 0, D.z + dz / L * k);
    EVAC.end = e; A.halt = false; A.go = true; A.spd = 0.95; A.path = []; A.pi = 0; A.stuckT = 0;
    // a long way: along the road, as the columns go
    if (Math.abs(e.z - p.z) > 220 && Math.abs(p.x - roadX(p.z)) < 160) { const rp = roadPath(p.z, e.z + Math.sign(p.z - e.z) * 60); for (let i = 3; i < rp.length; i += 5) A.path.push(rp[i]); }
    A.path.push(e);
  } else {
    const k = (D.r || 30) + 40, q = evacLZ(D.x + dx / L * k, D.z + dz / L * k, 20);
    A.lz = V3(q.x, 0, q.z); A.phase = 'go';
  }
  HUD.radio(tr(EVAC.kind === 'air' ? 'evacGoAir' : 'evacGo').replace('%', D.name || ''));
}
// done with it (or it gave up): the armour joins the battle, the helicopter flies home
function evacRelease() {
  const u = EVAC.u; EVAC.u = null; EVAC.stage = '';
  if (!u || !u.alive || !UNITS.includes(u)) return;
  u.ai.halt = false;
  if (isAir(u)) { if (u.ai.phase !== 'back') { u.ai.phase = u.pos.y - heightAt(u.pos.x, u.pos.z) < 3 ? 'wait' : 'back'; u.ai.wt = 2; } return; }   // (u.evac stays: no new orders, it goes home and is gone)
  u.evac = false;
  if (MISSION && MISSION.pts && MISSION.pts.length) { u.ai.bt = 0; orderUnit(u); } else u.ai.go = false;
}
function evacClear() { EVAC.u = null; EVAC.stage = ''; EVAC.cd = 0; }
function evacUpdate(dt) {
  const u = EVAC.u; if (!u) return;
  if (GAME.state !== 'play' && !(MP.on && GAME.state === 'pause')) return;
  EVAC.t += dt;
  const B = PL.body, A = u.ai, aboard = PL.ride === u || !!(PL.armor && PL.armor.v === u);
  if (!u.alive || !UNITS.includes(u)) { if (EVAC.stage === 'come' || EVAC.stage === 'wait' || EVAC.stage === 'go') HUD.radio(tr('evacLost')); evacRelease(); return; }
  if (EVAC.stage === 'come' || EVAC.stage === 'wait') {
    if (aboard) { evacGo(); return; }
    if (!B || !B.alive) { evacRelease(); return; }
    if (EVAC.kind === 'ground') {
      const d = Math.hypot(B.pos.x - u.pos.x, B.pos.z - u.pos.z);
      if (EVAC.stage === 'come' && (EVAC.reT -= dt) <= 0) { EVAC.reT = 1.5; A.path = [V3(B.pos.x, 0, B.pos.z)]; A.pi = 0; A.go = true; }
      if (EVAC.stage === 'come' && d < 13) { A.halt = true; EVAC.stage = 'wait'; EVAC.t = 0; HUD.radio(tr('evacHere')); }
      else if (EVAC.stage === 'wait' && d > 40) { A.halt = false; EVAC.stage = 'come'; EVAC.reT = 0; }   // you walked off: it follows
    } else {
      if (EVAC.stage === 'come' && A.phase === 'wait') { EVAC.stage = 'wait'; EVAC.t = 0; HUD.radio(tr('evacHere')); }
      if (A.phase === 'wait') A.wt = Math.max(A.wt || 0, 1);   // it sits there with the rotor turning until you are in
      if (A.phase === 'go' && (EVAC.reT -= dt) <= 0) {   // you moved away before it came down: it lands where you are now
        EVAC.reT = 3;
        if (Math.hypot(B.pos.x - A.lz.x, B.pos.z - A.lz.z) > 70) { const q = evacLZ(B.pos.x + (u.pos.x > B.pos.x ? 25 : -25), B.pos.z, 14); A.lz.set(q.x, 0, q.z); PL.smoke = { p: V3(q.x, q.y, q.z), t: 40 }; }
      }
    }
    if (EVAC.stage === 'wait' && EVAC.t > EVAC_WAIT || EVAC.stage === 'come' && EVAC.t > EVAC_COME) { HUD.radio(tr('evacLeft')); evacRelease(); }
    return;
  }
  if (EVAC.stage === 'go') {
    if (!aboard) { if ((EVAC.offT += dt) > 3) evacRelease(); return; }
    EVAC.offT = 0;
    if (EVAC.kind === 'ground') {
      const e = EVAC.end, d = Math.hypot(e.x - u.pos.x, e.z - u.pos.z);
      if (d < 16 || A.pi >= A.path.length) { A.halt = true; u.arrived = true; EVAC.stage = 'there'; HUD.radio(tr('evacThere')); }
    } else if (u.arrived) { EVAC.stage = 'there'; HUD.radio(tr('evacThere')); }
    return;
  }
  if (EVAC.stage === 'there') { if (aboard) EVAC.offT = 0; else if ((EVAC.offT += dt) > 3) evacRelease(); }
}
// U and I on foot
const _evacKey = playerKey;
playerKey = function (code) {
  if ((code === 'KeyU' || code === 'KeyI') && GAME.state === 'play' && PL.body && PL.body.alive && !PL.ride) { evacCall(code === 'KeyI'); return; }
  return _evacKey(code);
};

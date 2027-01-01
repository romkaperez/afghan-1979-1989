'use strict';
// ======================= MEN AT THE WINDOWS =======================
// In the city the computer's soldiers go into the houses: through an open entrance, up the stairs and to a window that looks at the enemy. They shoot
// from it, duck under the sill when they are shot at, change the window and after a while go back to their orders. Walls stop them like anybody else: they walk
// along the way through the doors (CF.way), the height comes from the floor they are on (ctFloor). The host moves them, a guest only sees them.
const CF = { t: 0, max: 14, part: 0.3, near: 75, L: new Map(), M: null };
// the entrance a man is in
function cfAt(p) { if (!CT.on) return null; for (const b of bldNear(p.x, p.z)) if (b.O && b.room && p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1 && p.y > b.y0 && p.y < b.y1 + 3) return b.O; return null; }
const cfFit = u => u.kind === 'man' && u.alive && u.ai && !u.isPlayer && !u.player && !u.remote && !u.mirror && !u.inVeh && !u.chute && !u.passenger && !u.evac && !u.swim && !u.kb && !u.carry && !u.rest && !u.mjob && !u.ai.sh && !u.ai.sap && !(u.gbT > 0) && u.weapon !== 'stinger' && u.weapon !== 'sg' && u.ai.mode !== 'follow' && !(u.wdLeg >= 0.7);
const cfW = (O, u, w) => { const p = O.W(O.U + u, w, 0); return [p[0], p[2]]; };
// the windows of an entrance: s the side (0 the landing), back: into the street behind; key: floor and place
function cfWins(O) {
  if (O.wins) return O.wins; const L = []; for (let k = 0; k < Math.min(O.n, 6); k++) for (const back of [0, 1]) for (const s of [-1, 0, 1]) { if (!s && (back || !k)) continue; const e = back ? -1 : 1, p = cfW(O, s * 3.2, e * (O.hD - 0.78)), q = cfW(O, s * 3.2, e * (O.hD + 1)); L.push({ k, s, back, x: p[0], z: p[1], nx: (q[0] - p[0]) / 1.78, nz: (q[1] - p[1]) / 1.78, y: CT.y + k * CT_FL + (k ? 0 : 0.12), u: null }); } return O.wins = L;
}
// inside: from the hall of a floor to a window, and the stairs between the floors
const cfRoom = (O, w) => { const s = w.s, a = O.wa, F = O.hD; if (!s) return [[0, a + 1.05], [0, F - 0.78]]; return w.back ? [[0, a + 1.05], [s * 2.2, a + 1.05], [s * 2.2, a - 0.3], [s * 2.9, -F + 2.4], [s * 3.2, -F + 0.78]] : [[0, a + 1.05], [s * 2.2, a + 1.05], [s * 2.2, F - 1.3], [s * 3.2, F - 0.78]]; };
const cfUp = (O, k0, k1) => { const L = [], a = O.wa, m = -O.hD + 1.6; for (let k = k0; k < k1; k++) L.push([-0.8, a + 0.6], [-0.8, m - 0.6], [0.8, m - 0.6], [0.8, a + 0.6]); return L; };
function cfWay(O, from, to) {   // from: a window or null (the street); to: the same
  const door = [[0, O.hD + 1.2], [0, O.hD - 1]], k0 = from ? from.k : 0, k1 = to ? to.k : 0; let L = from ? cfRoom(O, from).reverse() : door.slice(); L = L.concat(k1 >= k0 ? cfUp(O, k0, k1) : cfUp(O, k1, k0).reverse()); return L.concat(to ? cfRoom(O, to) : door.reverse()).map(([u, w]) => cfW(O, u, w));
}
function cfFoes(side) { const L = []; for (const u of UNITS) if (u.alive && (u.side === 'sov' || u.side === 'muj') && u.side !== side && !u.inVeh && !isAir(u) && Math.abs(u.pos.x - CT.x) < CT.hx + 150 && Math.abs(u.pos.z - CT.z) < CT.hz + 150) L.push(u.pos); return L; }
function cfPick(O, foes) {   // the free window with the best view of the enemy
  let best = null, bs = 0.4; for (const w of cfWins(O)) { if (w.u) continue; let s = 0; for (const p of foes) { const dx = p.x - w.x, dz = p.z - w.z, d = Math.hypot(dx, dz); if (d > 260 || d < 8) continue; const c = (dx * w.nx + dz * w.nz) / d; if (c > 0.3) s += c * (1 - d / 300); } s = Math.min(s, 3) * (w.k ? 1 : 0.6) * (1 - Math.max(0, w.k - 1) * 0.16) * rand(0.6, 1.3); if (s > bs) { bs = s; best = w; } } return best;
}
function cfTake(u, O, w, inside) {
  const A = u.ai; w.u = u; CF.L.set(u, u.cw = { O, w, st: inside ? 'win' : 'go', way: inside ? null : cfWay(O, null, w), i: 0, t: 0, T: rand(60, 170), duck: 0, up: rand(3, 8), idle: 0, mode: A.mode, goal: A.goal, home: A.home && A.home.clone(), stand: A.stand });
  if (inside) { u.pos.set(w.x, w.y, w.z); u.root.position.copy(u.pos); u.yaw = Math.atan2(-w.nx, -w.nz); }
}
function cfFree(u) { const c = u.cw; if (!c) return; if (c.w && c.w.u === u) c.w.u = null; u.cw = null; CF.L.delete(u); const A = u.ai; if (A && u.alive) { A.mode = c.mode; A.goal = c.goal; A.stand = c.stand; A.home = c.home || u.pos.clone(); A.t = 0; } }
function cfOut(u) { const c = u.cw; c.way = cfWay(c.O, c.w, null); c.i = 0; c.st = 'out'; if (c.w.u === u) c.w.u = null; }
function cfThink() {
  if (MISSION.def.solo) return;
  if (CF.M !== MISSION) { CF.M = MISSION; CF.L.clear(); CF.t0 = GAME.t; for (const O of CT.O) if (O.wins) for (const w of O.wins) w.u = null; }
  for (const u of [...CF.L.keys()]) if (!UNITS.includes(u) || !u.alive || !u.cw) { if (u.cw && u.cw.w && u.cw.w.u === u) u.cw.w.u = null; CF.L.delete(u); }
  if (typeof afOn === 'function' && afOn()) return; const first = GAME.t - CF.t0 < 25;   // when the battle begins some are at their windows already, if nobody sees them get there
  for (const side of ['sov', 'muj']) {
    const men = UNITS.filter(u => u.side === side && cfFit(u) && !u.cw && Math.abs(u.pos.x - CT.x) < CT.hx + 30 && Math.abs(u.pos.z - CT.z) < CT.hz + 30); let n = 0; for (const u of CF.L.keys()) if (u.side === side) n++; const lim = Math.min(CF.max, Math.round((men.length + n) * CF.part)); if (n >= lim || !men.length) continue; const foes = cfFoes(side); if (!foes.length && !first) continue;
    let q = first ? 5 : 3; for (let i = 0; i < 12 && q > 0 && n < lim; i++) {
      const u = men.splice(Math.floor(Math.random() * men.length), 1)[0]; if (!u) break; let O = null, bd = CF.near * (first ? 2 : 1);
      for (const h of CT.O) { if (h.site || ctGone(h) || cfWins(h).filter(w => w.u).length > 3) continue; const e = cfW(h, 0, h.hD + 2.2), dx = u.pos.x - e[0], dz = u.pos.z - e[1], d = Math.hypot(dx, dz); if (d >= bd) continue; const a = cfW(h, 0, h.hD), f = dx * (e[0] - a[0]) + dz * (e[1] - a[1]); if (f < -3 && !first) continue; O = h; bd = d; }   // on the side of the door
      if (!O) continue; const w = cfPick(O, foes.length ? foes : [{ x: CT.x, z: CT.z }]); if (!w) continue; cfTake(u, O, w, first && camera.position.distanceTo(V3(w.x, w.y, w.z)) > 60 && camera.position.distanceTo(u.pos) > 60); n++; q--;
    }
  }
}
// one step along the way inside; true when he is there
function cfStep(u, p, v, dt) {
  const dx = p[0] - u.pos.x, dz = p[1] - u.pos.z, d = Math.hypot(dx, dz), s = Math.min(d, v * dt); if (d > 0.02) { u.pos.x += dx / d * s; u.pos.z += dz / d * s; u.moveYaw = Math.atan2(-dx, -dz); u.yaw = angLerp(u.yaw, u.moveYaw, Math.min(1, dt * 9)); }
  const O = u.cw.O; u.pos.y = cfAt(u.pos) === O ? ctFloor(O, u.pos.x, u.pos.z, u.pos.y) : heightAt(u.pos.x, u.pos.z); u.spd = v; return d < 0.12;
}
{ const f = updateMan; updateMan = function (u, dt) {
  const c = u.cw; if (!c) return f(u, dt); const A = u.ai;
  if (!u.alive || u.inVeh || !A) { if (c.w && c.w.u === u) c.w.u = null; u.cw = null; CF.L.delete(u); return f(u, dt); }
  if (ctGone(c.O) || A.sh) { cfFree(u); u.pos.y = heightAt(u.pos.x, u.pos.z); return f(u, dt); }
  if (A.mode !== 'hold' || A.goal !== null) { c.mode = A.mode; c.goal = A.goal; } A.mode = 'hold'; A.goal = null; c.t += dt; const near = camera.position.distanceToSquared(u.pos) < 260 * 260;
  if (c.st === 'go' && c.i === 0) {   // across the street to the door
    const p = c.way[0], d = Math.hypot(p[0] - u.pos.x, p[1] - u.pos.z); if (c.t > 45 || u.kb) { cfFree(u); return f(u, dt); }
    if (d > 0.9) { const T = A.target, t = A.t; A.home = V3(u.pos.x, 0, u.pos.z); A.target = null; A.t = 1; f(u, dt); A.target = T; A.t = t; if (!u.alive || !u.cw) return; walkTo(u, p[0], p[1], 4.3, dt); u.yaw = angLerp(u.yaw, u.moveYaw || u.yaw, Math.min(1, dt * 6)); cfDraw(u, dt, near); return; } c.i = 1;
  }
  const x = u.pos.x, y = u.pos.y, z = u.pos.z;
  if (u.kb) { u.kb.x = u.kb.z = 0; f(u, dt); cfPut(u, x, y, z); return; }   // the blast knocks him down, but not through the wall
  if (c.st !== 'win') {
    u.hitT = (u.hitT ?? 99) + dt; u.crouch = false; const p = c.way[c.i]; if (!p || cfStep(u, p, c.st === 'out' ? 3 : 3.8, dt)) c.i++;
    if (c.i >= c.way.length) { if (c.st === 'out') { cfFree(u); u.ai.home = u.ai.mode === 'hold' && c.home ? c.home : u.pos.clone(); return; } c.st = 'win'; c.idle = 0; c.up = rand(2, 6); A.t = 0; } cfDraw(u, dt, near); return;
  }
  // ---- at the window ----
  const w = c.w, out = Math.atan2(-w.nx, -w.nz), hot = (u.hitT ?? 99) < 0.4 || A.alert > 0 && A.alert > (c.al || 0) + 0.01; c.al = A.alert || 0; A.home = V3(w.x, 0, w.z);
  if (c.duck > 0) c.duck -= dt; else if ((c.up -= dt * (hot ? 12 : A.target ? 1 : 0.25)) <= 0) { c.duck = rand(1.4, 3.4) * (hot ? 1.3 : 1); c.up = rand(3.5, 8); }
  if (c.duck > 0) { A.stand = false; if (A.target) { A.alert = Math.max(A.alert || 0, 0.3); A.cool = Math.max(A.cool, 0.35); A.rpgT = Math.max(A.rpgT, 0.5); f(u, dt); } else { u.hitT = (u.hitT ?? 99) + dt; u.crouch = true; u.spd = 0; cfPut(u, w.x, w.y, w.z); cfDraw(u, dt, near); return; } }
  else { A.stand = true; if (!A.target) u.yaw = angLerp(u.yaw, out + Math.sin(GAME.t * 0.5 + (u.id || 0)) * 0.7, Math.min(1, dt * 2)); f(u, dt); }
  if (!u.alive || u.cw !== c) return; cfPut(u, w.x, w.y, w.z); c.idle = A.target ? 0 : c.idle + dt; if (A.target && c.duck > 0) return;
  if (c.t > c.T && !(A.target && c.t < c.T + 40)) return cfOut(u);
  if (c.idle > 14) { c.idle = 0; const n = cfPick(c.O, cfFoes(u.side)); if (!n) { if (Math.random() < 0.4) cfOut(u); return; } c.way = cfWay(c.O, w, n); c.i = 0; c.st = 'in'; w.u = null; n.u = u; c.w = n; }   // nobody to be seen from here
}; }
function cfPut(u, x, y, z) { u.pos.set(x, y, z); u.vel.set(0, 0, 0); u.root.position.copy(u.pos); }
function cfDraw(u, dt, near) { u.vel.set(-Math.sin(u.moveYaw || 0) * u.spd, 0, -Math.cos(u.moveYaw || 0) * u.spd); u.root.position.copy(u.pos); u.root.rotation.y = u.yaw; u.pitch = 0; if (near) animSoldier(u.m, dt, u.spd, u.crouch, 0, false, false, false); }
{ const f = kill; kill = function (u, ...a) { const c = u && u.cw, was = u && u.alive, r = f(u, ...a); if (c && was && !u.alive) { u.dw = null; if (c.w && c.w.u === u) c.w.u = null; u.cw = null; CF.L.delete(u); } return r; }; }
{ const f = updateMission; updateMission = function (dt) { f(dt); if (!CT.on || !MISSION) return; if ((CF.t -= dt) <= 0) { CF.t = 0.8; guard('windows', cfThink); } }; }
{ let n = 0; const f = lodStep; lodStep = function () { if (CT.on && n++ % 40 === 0) for (const u of UNITS) if (u.kind === 'man' && u.alive && !u.inVeh) { const O = cfAt(u.pos); if (O) O.men = GAME.t; } f(); }; }   // the entrance of a man is drawn with real windows even from afar
{ const f = ruBack; ruBack = function () { f(); if (CT.on) for (const O of CT.O) if (!O.site) ctShow(O, false); }; }

'use strict';
// ======================= THE SOLDIERS DIG IN =======================
// The AI's infantry fortifies the points its side holds. The men who hold a point choose a place on the side the enemy
// comes from, take their shovels and dig a line of trenches, a sandbag nest for a heavy machine gun, and a covered dugout
// behind the line. Then they man it: riflemen stand in the trenches, one serves the gun, two rest in the dugout until the
// shooting starts. Points nobody is near are found already dug in. The host does all this; the guests get the
// finished pieces like anything else dug (dig.js) and see the men and the guns as units.
const SAP = { works: [], n: 0, max: 330, t: 0, q: [], qt: 0, asked: null };
const SAP_NEED = { 6: 16, 5: 18, 1: 40 };   // seconds of one man's work

// two more pieces for the shovel: 6 is a trench with sandbags along its edge, 5 a ring of sandbags round a machine gun
const SAP_BAG = new THREE.MeshStandardMaterial({ color: 0x9a8458, roughness: 1 }); SAP_BAG.color.convertSRGBToLinear(); SAP_BAG.userData.lin = true;
const sapBags = (D, list) => {   // [x, y, z, yaw]
  const gs = list.map(([x, y, z, a], i) => { const g = new THREE.SphereGeometry(1, 7, 5); g.scale(0.3, 0.115, 0.18); g.rotateY(a + Math.sin(i * 7.3) * 0.12); g.translate(x, y, z); return g; });
  const m = new THREE.Mesh(THREE.BufferGeometryUtils.mergeBufferGeometries(gs), SAP_BAG); m.castShadow = m.receiveShadow = true; D.g.add(m);
};
const _sapBuild = digBuild;
digBuild = function (type, x, y, z, yaw, remote) {
  if (remote && type !== 2 && type !== 3 && DIG.list.some(D => D.k6 === type && Math.abs(D.x - x) < 0.1 && Math.abs(D.z - z) < 0.1)) return null;   // a guest who joined late got it already
  if (type !== 5 && type !== 6) { const D = _sapBuild(type, x, y, z, yaw, remote); if (D && D.pits) { D.k6 = type; D.yaw = yaw; } return D; }
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw), bags = [];
  if (!remote && typeof netLive === 'function' && netLive()) NET.ev.push(['dg', type, +x.toFixed(2), 0, +z.toFixed(2), +yaw.toFixed(3)]);
  let D;
  if (type === 6) {
    D = _sapBuild(4, x, y, z, yaw, true);
    for (let i = 0; i < 6; i++) { const a = -1.3 + i * 0.52, b = 0.8, px = x + rx * a + fx * b, pz = z + rz * a + fz * b; bags.push([px, groundH(px, pz) + 0.09, pz, yaw]); }
  } else {
    D = { type, x, z, g: new THREE.Group(), solids: [], pits: [], roofs: [], pm: null };
    for (let i = 0; i < 7; i++) {   // three quarters of a ring, open at the back
      const a = (i - 3) * 0.62, dx = fx * Math.cos(a) + rx * Math.sin(a), dz = fz * Math.cos(a) + rz * Math.sin(a), px = x + dx * 1.75, pz = z + dz * 1.75, g = groundH(px, pz);
      for (let k = 0; k < 4; k++) for (const s of k % 2 ? [-0.55, 0, 0.55] : [-0.28, 0.28]) bags.push([px - dz * s, g + 0.08 + k * 0.19, pz + dx * s, Math.atan2(-dx, -dz)]);
      D.solids.push(digSolid(px - 0.32, px + 0.32, pz - 0.32, pz + 0.32, g - 0.4, g + 0.72));
    }
    scene.add(D.g); DIG.list.push(D);
  }
  sapBags(D, bags); D.k6 = type; D.yaw = yaw; return D;
};
const _sapClear = digClear;
digClear = function () { _sapClear(); SAP.works.length = SAP.q.length = 0; SAP.n = 0; SAP.t = 3; };
// a tank rolls over a trench instead of falling into it
const _sapPlace = placeVeh, _sapDrive = driveVeh;
placeVeh = function (u, dt) { if (u.cls === 'static' || !PIT.list.length) return _sapPlace(u, dt); PIT.off++; try { _sapPlace(u, dt); } finally { PIT.off--; } };
driveVeh = function (u, thr, steer, dt) { if (!PIT.list.length) return _sapDrive(u, thr, steer, dt); PIT.off++; try { _sapDrive(u, thr, steer, dt); } finally { PIT.off--; } };

// ---- choosing the place ----
const sapYaw = (p, side) => {   // towards the nearest point the enemy holds, or his base
  let b = null, bd = 1e9; for (const q of MISSION.pts) if (q.owner === other(side)) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd && d > 1) { bd = d; b = q; } }
  b = b || MAP.bases[other(side)]; return Math.atan2(-(b.x - p.x), -(b.z - p.z));
};
function sapSpotOk(kind, x, z, yaw) {
  if (digCheck(kind, x, z, yaw) || Math.abs(x - roadX(z)) < 11 || inField(x, z, 25)) return false;
  const A = MAP.airfield; if (A && Math.abs(x - A.x - 50) < 75 && Math.abs(z - A.z) < A.len / 2 + 40) return false;
  if (kind === 'dug') { const h = [[-2, -2], [2, -2], [-2, 2], [2, 2]].map(([a, b]) => groundH(x + a, z + b)); if (Math.max(...h) - Math.min(...h) > 0.95) return false; }
  for (const p of PIT.list) if (Math.hypot(p.cx - x, p.cz - z) < 3.4) return false;
  for (const u of UNITS) if (u.kind === 'veh' && !isAir(u) && Math.hypot(u.pos.x - x, u.pos.z - z) < 5) return false;
  return true;
}
function sapPlan(p, side) {
  const y0 = sapYaw(p, side);
  for (let t = 0; t < 22; t++) {
    const yaw = Math.round((y0 + rand(-0.3, 0.3)) / (Math.PI / 4)) * Math.PI / 4, fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx;
    const a = p.r * rand(0.35, 1.05), b = p.r * rand(-0.7, 0.7), X = p.x + fx * a + rx * b, Z = p.z + fz * a + rz * b;
    if (SAP.works.some(w => Math.hypot(w.x - X, w.z - Z) < 32)) continue;
    const at = (u, v) => [X + rx * u + fx * v, Z + rz * u + fz * v], it = [];
    const add = (type, kind, u, v, ya) => { const [x, z] = at(u, v), ok = sapSpotOk(kind, x, z, ya) && !it.some(o => Math.hypot(o.x - x, o.z - z) < (type === 6 ? 2.4 : 6)); if (ok) it.push({ type, x, z, yaw: ya, p: 0, men: 0 }); return ok; };
    // the line: two straight pieces, the ends bent back; the gun beside it; the dugout behind, its way in away from the enemy
    const E = MAP.big ? 2.96 : 0; if (E) { add(6, 'trench', -4.44, 0, yaw); add(6, 'trench', 4.44, 0, yaw); }   // the big war digs longer lines
    add(6, 'trench', -1.48, 0, yaw); add(6, 'trench', 1.48, 0, yaw);
    if (it.length < 2) continue;
    const sg = Math.random() < 0.5 ? -1 : 1;
    [[8.6, 0.6], [-8.6, 0.6], [8.6, -3], [-8.6, -3], [11, 3], [-11, 3], [0, 7]].some(([u, v]) => add(5, 'para', sg * (u + Math.sign(u) * E), v, yaw)); add(6, 'trench', -3.95 - E, -1.02, yaw + Math.PI / 4); add(6, 'trench', 3.95 + E, -1.02, yaw - Math.PI / 4);
    const dy = Math.round(yaw / (Math.PI / 2)) * Math.PI / 2; [[-3, -10], [3, -10], [0, -13], [-9, -11], [9, -11], [-14, -7], [14, -7], [-5, -17], [5, -17], [18, -2], [-18, -2]].some(([u, v]) => add(1, 'dug', sg * u, v, dy));
    if (E) [[8, -13], [-8, -13], [13, -9], [-13, -9], [0, -20], [9, -20], [-9, -20]].some(([u, v]) => add(7, 'dug', sg * u, v, dy));   // the garrison's camp
    if (t < 10 && !it.some(o => o.type === 1)) continue;   // a place with room for a dugout is worth looking for
    if (it.length < 4) continue;
    const w = { x: X, z: Z, yaw, pt: p, side, items: it, slots: [], gun: null, gunCd: 0, alarm: 0 }; SAP.works.push(w); SAP.n += it.length; return w;
  }
  return null;
}
// a piece is finished: it appears, and there is room for men in it
function sapDone(w, it) {
  w.items.splice(w.items.indexOf(it), 1);
  digBuild(it.type, it.x, 0, it.z, it.yaw);
  const fx = -Math.sin(it.yaw), fz = -Math.cos(it.yaw), rx = -fz, rz = fx, slot = (k, u, v) => { const s = { k, x: it.x + rx * u + fx * v, z: it.z + rz * u + fz * v, yaw: it.yaw, u: null }; w.slots.push(s); return s; };
  if (it.type === 6) { slot('t', -0.75, 0.1); slot('t', 0.75, 0.1); }
  else if (it.type === 7) return;
  else if (it.type === 5) { const s = slot('g', 0, -1); s.gx = it.x; s.gz = it.z; w.slots.unshift(w.slots.pop()); }
  else {
    for (const u of [-0.9, 0.9]) { const s = slot('r', u, 0.5); s.mx = it.x - fx * 5.4; s.mz = it.z - fz * 5.4; s.ix = it.x - fx * 1.7; s.iz = it.z - fz * 1.7; }
    digBuild(2, it.x + fx * 1.2, groundH(it.x, it.z) - PIT_DEPTH.dug + 0.01, it.z + fz * 1.2, 0);   // a lantern
  }
}
const sapFree = u => u.kind === 'man' && u.alive && u.ai && !u.ai.sap && !u.ai.sh && u.ai.mode === 'hold' && (!u.squad || u.squad.role === 'hold' && !u.squad.goal) && !u.isPlayer && !u.player && !u.remote && !u.mirror && !u.inVeh && !u.chute && !u.passenger && !u.evac && !u.post && u.weapon !== 'stinger';
function sapGive(u, w, job) {
  const A = u.ai, now = GAME.t; A.sap = Object.assign({ w, st: 0, t0: now }, job); A.bt = rand(150, 260); A.home = u.pos.clone(); A.stand = true;
}
function sapDrop(u) {
  const J = u.ai && u.ai.sap; if (!J) return; u.ai.sap = null; u.ai.stand = false;
  if (J.slot && J.slot.u === u) J.slot.u = null;
  if (J.slot && J.slot.k === 'g') { const g = J.w.gun; if (g && g.sapBy === u) { g.sapBy = null; if (!g.player) g.crew = false; } u.m.gun.visible = true; }
  if (J.digs) { if (u.m.sapSh) u.m.sapSh.visible = false; u.m.gun.visible = true; u.m.body.rotation.x = 0; }
}
function sapGun(w, s) {   // the crew brings its gun
  if (w.gun && UNITS.includes(w.gun) && w.gun.alive) { if (w.gun.side === w.side) return w.gun; if (w.gun.player) return null; removeUnit(w.gun); w.gun = null; }
  if (w.gun) { if (!w.gunCd) w.gunCd = GAME.t + 90; if (GAME.t < w.gunCd) return null; removeUnit(w.gun); w.gun = null; w.gunCd = 0; }   // knocked out: a new one comes later
  const g = w.gun = addVeh(w.side === 'sov' ? 'dshk' : 'm2', w.side, s.gx, s.gz, s.yaw); g.crew = false; g.sap = true; return g;
}
function sapUpdate(dt) {
  const M = MISSION; if (!M || !M.pts || M.ended) return;
  if (MP.client) { if (SAP.asked !== M && GAME.state === 'play' && typeof netLive === 'function' && netLive()) { SAP.asked = M; NET.ev.push(['dq']); } return; }
  // points far from every player are dug in ready, a piece at a time
  if (SAP.q.length && (SAP.qt -= dt) <= 0) { SAP.qt = 0.25; const [w, it] = SAP.q.shift(); if (w.items.includes(it)) sapDone(w, it); }
  if ((SAP.t -= dt) > 0) return; SAP.t = 1;
  const eyes = [camera.position]; if (PL.body) eyes.push(PL.body.pos); for (const u of UNITS) if (u.remote && u.alive) eyes.push(u.pos);
  tpPlan(eyes);   // mines and tripwires (mines.js)
  let made = SAP.q.length > 0;
  for (const p of M.pts) {
    const side = p.owner; if (side !== 'sov' && side !== 'muj') continue;
    const R = (p.r * 1.3 + 25) ** 2, men = UNITS.filter(u => sapFree(u) && u.side === side && (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2 < R);
    const W = SAP.works.filter(w => w.pt === p); for (const w of W) w.side = side;
    const far = !eyes.some(e => (e.x - p.x) ** 2 + (e.z - p.z) ** 2 < 330 * 330);
    if (!W.length && !made && far && !p.contested && SAP.n < SAP.max) { const w = sapPlan(p, side); if (w) { made = true; for (const it of w.items.slice()) SAP.q.push([w, it]); } continue; }
    if (!men.length) continue;
    if (!W.length && men.length > 1 && SAP.n < SAP.max && !p.contested) { const w = sapPlan(p, side); if (w) W.push(w); }
    for (const w of W) {
      if (SAP.q.some(q => q[0] === w)) continue;
      const near = men.filter(u => !u.ai.sap).sort((a, b) => (a.pos.x - w.x) ** 2 + (a.pos.z - w.z) ** 2 - (b.pos.x - w.x) ** 2 - (b.pos.z - w.z) ** 2);
      for (const it of w.items.slice(0, 3)) { const n = it.type === 1 ? 2 : 1; while (it.men < n && near.length) { sapGive(near.shift(), w, { digs: it, side: it.men ? 1 : -1 }); it.men++; } }
      for (const s of w.slots) {
        if (!near.length) break; if (s.u || s.k === 'r' && w.alarm > GAME.t) continue;
        if (s.k === 'g') { const i = near.findIndex(u => u.weapon !== 'rpg'); if (i < 0) continue; const g = sapGun(w, s); if (!g || g.player || g.sapBy) continue; const u = near.splice(i, 1)[0]; s.u = u; g.sapBy = u; sapGive(u, w, { slot: s }); continue; }
        const u = near.shift(); s.u = u; sapGive(u, w, { slot: s });
      }
    }
    // plenty of idle men left and the first line is finished: a second one
    if (W.length < (MAP.big ? 3 : 2) && W.every(w => !w.items.length) && !p.contested && SAP.n < SAP.max && men.filter(u => !u.ai.sap).length > 4) sapPlan(p, side);
  }
  // the men on each item are counted again, so one who left or fell is replaced
  for (const w of SAP.works) { for (const it of w.items) it.men = 0; for (const s of w.slots) if (s.u && (!s.u.alive || !s.u.ai || !s.u.ai.sap || s.u.ai.sap.slot !== s)) { if (s.u.ai && s.u.ai.sap) sapDrop(s.u); s.u = null; } if (w.gun && w.gun.sapBy && !w.gun.sapBy.alive) { w.gun.sapBy = null; if (!w.gun.player) w.gun.crew = false; } }
  for (const u of UNITS) if (u.alive && u.ai && u.ai.sap && u.ai.sap.digs) u.ai.sap.digs.men++;
}
const _sapMis = updateMission;
updateMission = function (dt) { _sapMis(dt); sapUpdate(dt); };

// ---- what a man does there, every frame ----
function sapStep(u, x, z, v, dt) {   // straight to the spot, through the way in, not round the walls
  const dx = x - u.pos.x, dz = z - u.pos.z, d = Math.hypot(dx, dz); if (d < 0.08) return true;
  const s = Math.min(d, v * dt); u.pos.x += dx / d * s; u.pos.z += dz / d * s; u.pos.y = heightAt(u.pos.x, u.pos.z);
  if (d > 0.4) { u.yaw = angLerp(u.yaw, Math.atan2(-dx, -dz), Math.min(1, dt * 6)); u.moveYaw = u.yaw; u.spd = v; }
  return d - s < 0.08;
}
function sapShovel(m) {
  if (!m.sapSh) { const g = m.sapSh = new THREE.Group(); part(g, CYL(0.018, 0.018, 0.75, 5), M.wood || MAT.wood, 0, 0, 0); part(g, BOX(0.17, 0.22, 0.02), M.steel, 0, -0.46, 0); m.torso.add(g); g.position.set(0.02, 0.18, -0.42); }
  return m.sapSh;
}
function sapDig(u, J, dt, near) {
  const it = J.digs, w = J.w, m = u.m; u.yaw = angLerp(u.yaw, Math.atan2(-(it.x - u.pos.x), -(it.z - u.pos.z)), Math.min(1, dt * 6));
  it.p += dt; J.ph = (J.ph || 0) + dt * 4.2;
  if (near) {
    const s = Math.sin(J.ph), g = sapShovel(m); g.visible = true; m.gun.visible = false;
    m.torso.rotation.x = -0.55 + s * 0.28; m.arms.forEach((a, i) => { a.sh.rotation.set(0.75 + s * 0.35, 0, i ? 0.3 : -0.3); a.el.rotation.set(0.5, 0, 0); }); { const a = 0.75 + s * 0.35, h = m.arms[0].sh.position; g.rotation.x = 1.2 + s * 0.12; g.position.set(0, h.y - 0.28 * Math.cos(a) - 0.3 * Math.cos(a + 0.5), h.z - 0.28 * Math.sin(a) - 0.3 * Math.sin(a + 0.5)); }   // in the hands, the blade forward and down
    if ((J.sn = (J.sn || 0) - dt) <= 0) {
      J.sn = 1.5; const p = V3(lerp(u.pos.x, it.x, 0.6), 0, lerp(u.pos.z, it.z, 0.6)), d = camera.position.distanceTo(u.pos); p.y = heightAt(p.x, p.z) + 0.15;
      if (d < 120) { debris(p, 3, 2.4, 0.5); for (let i = 0; i < 3; i++) SMOKE.add(p.x, p.y, p.z, rand(-1, 1), rand(1, 2), rand(-1, 1), rand(0.5, 1), 0.2, 0.9, 0x9a8260, 0xb8a684, 0.5, 0, 1.5, 3); }
      if (d < 45 && AU.ctx) burst(AU.master, anow(), 'lowpass', 520, 1, 0.13 * (1 - d / 45), 0.22);
    }
  }
  if (it.p >= SAP_NEED[it.type] && w.items.includes(it)) sapDone(w, it);
}
const _sapMan = updateMan;
updateMan = function (u, dt) {
  const A = u.ai, J = A && A.sap;
  if (!J) { _sapMan(u, dt); return sapSmooth(u, dt); }
  if (J.lay) return tpLay(u, J, dt);
  const w = J.w, s = J.slot, it = J.digs, T = A.target && A.target.alive ? A.target : null;
  if (!u.alive || u.inVeh || u.chute || A.mode !== 'hold' || u.side !== w.side || it && !w.items.includes(it) || s && s.k === 'g' && (!w.gun || !w.gun.alive || w.gun.player || w.gun.side !== u.side)) { sapDrop(u); _sapMan(u, dt); return; }
  const near = camera.position.distanceToSquared(u.pos) < 200 * 200;
  if (T) w.alarm = GAME.t + 25;
  if (it) {
    const back = it.type === 1 ? 4.9 : it.type === 7 ? 2.6 : 1.5, a = it.type === 1 ? 0.55 : 0, fx = -Math.sin(it.yaw), fz = -Math.cos(it.yaw), hx = it.x - fx * back - fz * a * J.side, hz = it.z - fz * back + fx * a * J.side;
    A.home.set(hx, 0, hz); const d = Math.hypot(hx - u.pos.x, hz - u.pos.z);
    _sapMan(u, dt);
    if (T || d > 1.7) { if (J.dig) { J.dig = false; if (u.m.sapSh) u.m.sapSh.visible = false; u.m.gun.visible = true; } }
    else { J.dig = true; sapStep(u, hx, hz, 1.2, dt); u.root.position.copy(u.pos); sapDig(u, J, dt, near); u.root.rotation.y = u.yaw; }
    return sapSmooth(u, dt);
  }
  if (s.k === 'r') return sapRest(u, J, dt);
  const d = Math.hypot(s.x - u.pos.x, s.z - u.pos.z);
  if (s.k === 'g') {
    const g = w.gun, a = g.yaw + g.tYaw, gx = g.pos.x + Math.sin(a) * 0.95, gz = g.pos.z + Math.cos(a) * 0.95; A.home.set(gx, 0, gz);
    if (Math.hypot(gx - u.pos.x, gz - u.pos.z) > 2.2) { g.crew = false; if (d < 40) sapRun(u, dt); else _sapMan(u, dt); return sapSmooth(u, dt); }
    g.crew = true; g.sapBy = u; A.target = null; A.t = 1; A.cool = 1; sapStep(u, gx, gz, 3, dt); u.yaw = a; u.spd = 0; A.home.copy(u.pos);
    _sapMan(u, dt); u.m.gun.visible = false; if (near) u.m.arms.forEach((q, i) => { q.sh.rotation.set(1.25, 0, i ? 0.12 : -0.12); q.el.rotation.set(0.35, 0, 0); });
    return sapSmooth(u, dt);
  }
  A.home.set(s.x, 0, s.z);
  if (d > 1.7) { if (d < 45) sapRun(u, dt); else _sapMan(u, dt); }
  else {
    if (d > 0.1) sapStep(u, s.x, s.z, 1.6, dt);
    if (!T) u.yaw = angLerp(u.yaw, s.yaw + Math.sin(GAME.t * 0.3 + u.id) * 0.5, Math.min(1, dt * 2));   // looking out over the ground in front
    _sapMan(u, dt);
  }
  sapSmooth(u, dt);
};
// to the trench first, the shooting after
function sapRun(u, dt) { const A = u.ai, T = A.target, t = A.t; A.target = null; A.t = 1; _sapMan(u, dt); A.target = T; A.t = t; walkTo(u, A.home.x, A.home.z, 1.8, dt); u.root.position.copy(u.pos); }
// the dugout: down the ramp to a place inside; out again by the same way when the shooting starts
function sapRest(u, J, dt) {
  const A = u.ai, w = J.w, s = J.slot, out = w.alarm > GAME.t || u.hitT < 5 || GAME.t - J.t0 > 100;
  if (J.st === 0) { if (out) { sapDrop(u); _sapMan(u, dt); return; } A.home.set(s.mx, 0, s.mz); const d = Math.hypot(s.mx - u.pos.x, s.mz - u.pos.z); if (d < 1.7) J.st = 1; _sapMan(u, dt); return sapSmooth(u, dt); }
  const P = out ? [[s.ix, s.iz], [s.mx, s.mz]] : [[s.mx, s.mz], [s.ix, s.iz], [s.x, s.z]], n = out ? 2 : 3;
  if (out !== !!J.out) { J.out = out; J.st = 1; }
  const k = Math.min(J.st - 1, n - 1); u.spd = 0;
  if (sapStep(u, P[k][0], P[k][1], out ? 3.4 : 1.8, dt)) { if (J.st < n) J.st++; else if (out) { A.home.copy(u.pos); sapDrop(u); return; } else u.yaw = angLerp(u.yaw, s.yaw + Math.PI + (s.u === u ? 0.3 : 0), Math.min(1, dt * 3)); }
  u.hitT = (u.hitT ?? 99) + dt; u.crouch = !out && J.st >= n && u.spd < 0.2; u.vel.set(0, 0, 0);
  u.root.position.copy(u.pos); u.root.rotation.y = u.yaw; animSoldier(u.m, dt, u.spd, u.crouch, -0.4, false, false, false); sapSmooth(u, dt);
}
// down into a trench and out of it in a moment, not in one frame
function sapSmooth(u, dt) {
  if (!PIT.list.length || !u.alive || u.swim || u.chute || u.inVeh) { u.sapY = undefined; return; }
  const y = u.root.position.y; if (u.sapY === undefined || Math.abs(u.sapY - y) > 2.6) u.sapY = y;
  u.sapY += clamp(y - u.sapY, -4.5 * dt, 4.5 * dt); u.root.position.y = u.sapY;
}
// pieces far from the camera are not drawn
const _sapLamps = updateLamps;
updateLamps = function (dt) {
  _sapLamps(dt); if ((SAP.vt = (SAP.vt || 0) - dt) > 0) return; SAP.vt = 0.4;
  const c = camera.position, R = (PL && PL.zoom ? 1800 : 900) ** 2; for (const D of DIG.list) D.g.visible = (D.x - c.x) ** 2 + (D.z - c.z) ** 2 < R;
  for (const L of DIG.lamps) L.g.visible = L.p.distanceToSquared(c) < 200 * 200;
};

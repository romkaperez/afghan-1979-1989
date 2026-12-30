'use strict';
// ======================= STRETCHER BEARERS =======================
// Two soldiers fetch a badly wounded comrade (you too), dress his wounds, lay him on a stretcher and carry him to the nearest field
// bed, down into a dugout if it stands there. He lies on it until he is well. Space: you get off the stretcher.
const CY = { L: [], t: 2, max: 2, near: 150, call: 45, say: 0, g: null };
Object.assign(STR.ru, { cyGo: 'Санитары: лежи, несём носилки!', cyOn: 'Тебя несут к медкровати · Пробел — слезть', cyBed: 'Ты у медкровати: не отходи, пока не вылечишься' }); Object.assign(STR.uk, { cyGo: 'Санітари: лежи, несемо ноші!', cyOn: 'Тебе несуть до медліжка · Пробіл — злізти', cyBed: 'Ти біля медліжка: не відходь, поки не одужаєш' }); Object.assign(STR.en, { cyGo: 'Stretcher bearers: lie still, we are coming!', cyOn: 'They are carrying you to a field bed · Space: get off', cyBed: 'You are at the field bed: stay by it until you are well' });
const _cyBuild = digBuild; digBuild = function (...a) { const D = _cyBuild(...a); if (D && D.type === 19 && D.sd === undefined) D.sd = a[5] ? null : PL.side; return D; };
const cyFit = u => shFit(u) && wdBot(u) && !u.carry && !u.rest && !u.mjob && !u.kb && !u.ai.sh && !(u.vom > 0) && u.hp > 50 && !(u.wdLeg >= 0.7) && u.weapon !== 'stinger' && !(u.hitT < 6) && !(u.ai.target && u.ai.target.pos.distanceToSquared(u.pos) < 4900);
const cyBad = u => u.hp < 45 || Object.keys(u.wdB || {}).some(p => (p[0] === 'l' || p === 'head' && !u.isPlayer) && u.wdB[p].st === 'open');
const cyFloor = D => heightAt(D.x, D.z) - (D.host && groundH(D.x, D.z) - heightAt(D.x, D.z) < 1 ? D.d : 0);
function cyWay(p, D) {   // the way to the bed: [x, z, inside?]
  const fx = -Math.sin(D.yaw), fz = -Math.cos(D.yaw), end = [D.x - fx * 0.95, D.z - fz * 0.95, !!D.host]; if (!D.host) return [end];
  if (D.host.k6 === 18) { const H = D.host, m = VD.L + 2 * VD.R + 1; return vdAt(p.pos) ? [end] : [[H.x - H.fx * m, H.z - H.fz * m, false], [H.x - H.fx * (VD.L - 1), H.z - H.fz * (VD.L - 1), true], end]; }
  const pit = D.host.pits.find(q => pitIn(q, D.x, D.z)), C = shMap().find(c => c.pits.includes(pit)); if (!C) return null; const here = tnUnder(p.pos) ? shIn(p) : null;
  if (here && C.pits.includes(here)) { const W = shRoute(here, pit); return W && [...W.map(q => [q[0], q[1], true]), end]; }
  let b = null, bd = 1e9; for (const w of C.ways) { const W = shRoute(w.p, pit), d = Math.hypot(w.x - p.pos.x, w.z - p.pos.z); if (W && d < bd) { bd = d; b = [[w.x, w.z, false], ...W.map(q => [q[0], q[1], true]), end]; } } return b;
}
function cyModel() {
  const g = new THREE.Group(), cv = smat(0x5d6044, 0.95).clone(); cv.side = THREE.DoubleSide; for (const s of [-1, 1]) { part(g, CYL(0.02, 0.02, 2.5, 8), MAT.wood, s * 0.29, 0, 0, Math.PI / 2); for (const z of [-0.75, 0.75]) part(g, BOX(0.03, 0.11, 0.05), smat(0x33342e, 0.5), s * 0.29, -0.07, z); }
  const p = new THREE.PlaneGeometry(0.58, 1.85, 10, 12), q = p.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, -0.06 * (1 - (q.getX(i) / 0.29) ** 2)); p.rotateX(-Math.PI / 2); p.computeVertexNormals(); part(g, p, cv, 0, 0.012, 0); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return g;
}
function cyStart(p) {
  let D = null, bd = CY.near; for (const q of WD.beds) { if (q.sd && q.sd !== p.side) continue; const d = Math.hypot(q.x - p.pos.x, q.z - p.pos.z) + (UNITS.some(u => u.rest && u.rest.D === q) ? 25 : 0); if (d < bd) { bd = d; D = q; } } if (!D || Math.hypot(D.x - p.pos.x, D.z - p.pos.z) < 4 && Math.abs(p.pos.y - cyFloor(D)) < 1.5) return false;
  const M = UNITS.filter(u => u !== p && u.side === p.side && cyFit(u) && u.pos.distanceToSquared(p.pos) < CY.call * CY.call).sort((a, b) => a.pos.distanceToSquared(p.pos) - b.pos.distanceToSquared(p.pos)); if (M.length < 2) return false; const way = cyWay(p, D); if (!way) return false;
  const J = { p, a: M[0], b: M[1], D, way, i: 0, st: 'go', t: 0, T: 0, g: null, tr: [], x: p.pos.x, z: p.pos.z, y: p.pos.y, yaw: p.yaw || 0, tilt: 0 }; for (const u of [J.a, J.b]) { if (u.ai.sap) sapDrop(u); u.carry = J; } if (!p.isPlayer) p.carry = J; p.cyJ = J; CY.L.push(J);
  if (p.isPlayer) HUD.radio(tr('cyGo')); return true;
}
function cyStand(u) { u.prone = false; if (u.m) u.m.dP = u.m.dP || {}; }   // animSoldier puts his limbs back
function cyEnd(J, ok) {
  CY.L = CY.L.filter(q => q !== J); if (J.g) { scene.remove(J.g); J.g.traverse(o => o.geometry && o.geometry.dispose()); } const p = J.p;
  for (const u of [J.a, J.b]) { u.carry = null; if (u.m && u.m.gun) u.m.gun.visible = true; if (u.ai && u.alive) { u.ai.t = 0; if (u.ai.home && u.ai.mode === 'hold' && !ok) u.ai.home.copy(u.pos); u.pos.y = tnDeep(tnUnder(u.pos), () => heightAt(u.pos.x, u.pos.z)); } }
  p.carry = p.cyJ = null; p.cyNo = WD.t + (ok ? 90 : 30); if (!p.alive) { p.prone = false; return; }
  if (p.isPlayer) { if (J.st !== 'go') { const D = J.D; if (ok) p.pos.set(D.x + Math.sin(D.yaw) * 0.95, cyFloor(D), D.z + Math.cos(D.yaw) * 0.95); else p.pos.y = tnDeep(tnUnder(p.pos), () => heightAt(p.pos.x, p.pos.z)); p.vel.set(0, 0, 0); PL.vy = 0; if (ok) bdFree(D) ? bdLie(D) : HUD.msg(tr('cyBed')); } return; }
  if (ok) p.rest = { D: J.D, t: 0, side: PL.bed && PL.bed.D === J.D || UNITS.some(u => u !== p && u.rest && u.rest.D === J.D) ? 1 + UNITS.filter(u => u.rest && u.rest.D === J.D).length : 0 }; else { p.pos.y = tnDeep(tnUnder(p.pos), () => heightAt(p.pos.x, p.pos.z)); cyStand(p); }
}
function cyStep(J, dt) {
  const { p, a, b, D } = J, off = u => !u.alive || !UNITS.includes(u) || u.kb || u.inVeh; J.t += dt; const pl = p.isPlayer;
  if (off(a) || off(b) || !p.alive || !UNITS.includes(p) || p.inVeh || !WD.beds.includes(D) || J.t > 200 || J.st === 'go' && (J.t > 30 || !cyBad(p) || p.wdBy && p.wdBy.mjob && J.t > 12)) return cyEnd(J, false);
  if (pl && (PL.veh || PL.ride || PL.swim || J.st !== 'go' && KEY.Space && J.t > 1)) { p.cyNo = WD.t + 60; return cyEnd(J, false); }
  for (const u of [a, b]) { u.hitT = (u.hitT ?? 99) + dt; u.crouch = false; }
  if (J.st === 'go') {
    const w = J.way[0], dx = w[0] - p.pos.x, dz = w[1] - p.pos.z, l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l; let n = 0; J.yaw = Math.atan2(-fx, -fz);
    [a, b].forEach((u, i) => { const s = i ? -1 : 1, x = p.pos.x + fx * 1.15 * s, z = p.pos.z + fz * 1.15 * s, d = Math.hypot(x - u.pos.x, z - u.pos.z); if (d > 0.75) { tnDeep(tnUnder(u.pos), () => walkTo(u, x, z, d > 4 ? 4.4 : 2, dt)); u.yaw = angLerp(u.yaw, u.moveYaw || u.yaw, Math.min(1, dt * 8)); } else { n++; u.spd = 0; u.crouch = true; u.yaw = angLerp(u.yaw, Math.atan2(-(p.pos.x - u.pos.x), -(p.pos.z - u.pos.z)), Math.min(1, dt * 8)); } });
    if (n === 2) { J.T += dt; if (J.T > 2) { J.st = 'walk'; J.T = 0; J.x = p.pos.x; J.z = p.pos.z; J.tr = [[p.pos.x - fx * 1.15, p.pos.z - fz * 1.15], [p.pos.x, p.pos.z], [p.pos.x + fx * 1.15, p.pos.z + fz * 1.15]]; a.pos.x = J.tr[2][0]; a.pos.z = J.tr[2][1]; while (wdOpen(p)) wdApply(p, 'band'); J.g = cyModel(); scene.add(J.g); p.prone = !pl; if (pl) HUD.msg(tr('cyOn')); } }
    return;
  }
  J.T += dt; const w = J.way[J.i], up = Math.min(1, J.T / 0.9); if (up >= 1 && w) {
    const last = J.i === J.way.length - 1, near = Math.hypot(w[0] - a.pos.x, w[1] - a.pos.z) < (last ? 0.7 : 0.45); const v = p.isPlayer ? 2.3 : 2.1; let done = near; if (!near) tnDeep(tnUnder(a.pos), () => { done = w[2] ? sapStep(a, w[0], w[1], v, dt) : walkTo(a, w[0], w[1], v, dt); }); a.yaw = angLerp(a.yaw, Math.atan2(-(w[0] - a.pos.x), -(w[1] - a.pos.z)), Math.min(1, dt * 6)); a.spd = done ? 0 : v; if (done) J.i++;
    const q = J.tr[J.tr.length - 1]; if (Math.hypot(a.pos.x - q[0], a.pos.z - q[1]) > 0.08) J.tr.push([a.pos.x, a.pos.z]);
  } else a.spd = 0;
  let r = 2.3, c = [a.pos.x, a.pos.z], i = J.tr.length - 1; for (; i >= 0; i--) { const q = J.tr[i], d = Math.hypot(c[0] - q[0], c[1] - q[1]); if (d >= r) { c = [lerp(c[0], q[0], r / d), lerp(c[1], q[1], r / d)]; r = 0; break; } r -= d; c = q; } if (i > 0) J.tr.splice(0, i);   // the second man walks in the steps of the first
  b.spd = a.spd; b.pos.x = c[0]; b.pos.z = c[1]; const Y = u => tnDeep(tnUnder(u.pos), () => heightAt(u.pos.x, u.pos.z)); a.pos.y = Y(a); b.pos.y = b.pos.y - Y(b) > 1.2 ? b.pos.y : Y(b);
  const dx = a.pos.x - b.pos.x, dz = a.pos.z - b.pos.z; J.yaw = Math.atan2(-dx, -dz); b.yaw = angLerp(b.yaw, J.yaw, Math.min(1, dt * 8)); J.x = (a.pos.x + b.pos.x) / 2; J.z = (a.pos.z + b.pos.z) / 2; const h = lerp(0.12, 0.66, up); J.y = (a.pos.y + b.pos.y) / 2 + h + Math.abs(Math.sin(J.t * 6)) * 0.012 * (a.spd ? 1 : 0); J.tilt = Math.atan2(b.pos.y - a.pos.y, 2.3);
  J.g.position.set(J.x, J.y, J.z); J.g.rotation.set(-J.tilt, J.yaw, 0, 'YXZ'); p.pos.set(J.x, J.y - (pl ? 0 : 0.03), J.z); p.vel && p.vel.set(0, 0, 0); if (!w) cyEnd(J, true);
}
function cyLie(u, y, yaw, tilt) {   // on his back, his arms along his sides, the head away from where he faces
  const m = u.m; u.spd = 0; u.yaw = yaw; u.root.position.set(u.pos.x, y, u.pos.z); u.root.rotation.y = yaw; u.root.visible = true; if (camera.position.distanceToSquared(u.pos) > 4e4) return; if (m.swam) m.swam = false; m.dP = m.dP || {}; m.dDone = false;
  m.body.rotation.set(Math.PI / 2 - tilt, 0, 0); m.body.position.set(0, 0.12 - Math.sin(tilt) * 0.9, -0.92 * Math.cos(tilt)); m.hip.position.y = 0.95; m.torso.rotation.set(0, 0, 0); m.head.rotation.set(0.12, 0.25 * Math.sin((GAME.t || 0) * 0.7 + (u.id || 0) % 6), 0); m.legs.forEach((l, i) => { l.th.rotation.set(i ? 0.22 : 0, 0, (i ? 1 : -1) * 0.05); l.kn.rotation.set(i ? -0.42 : -0.03, 0, 0); });
  m.arms.forEach((a, i) => { const s = i ? 1 : -1; a.sh.rotation.set(i ? 0.5 : 0.05, 0, s * (i ? 0.05 : 0.14)); a.el.rotation.set(i ? 1.3 : 0.12, 0, i ? -0.75 : 0); }); m.gun.visible = false;
}
const _cyMan = updateMan;
updateMan = function (u, dt) {
  const J = u.carry, R = u.rest; if (!J && !R || !u.alive) { if (R) u.rest = null; return _cyMan(u, dt); }
  if (R) {
    const D = R.D, m = u.maxHp || 100; R.t += dt; if (!WD.beds.includes(D) || u.inVeh || u.kb || u.hitT < 0.5 || R.t > 240 || R.t > 3 && u.hp >= m * 0.97 && [null, 'kon'].includes(wdNeed(u)) && !Object.keys(u.wdB || {}).length) { u.rest = null; u.m.gun.visible = true; const f = cyFloor(D); u.pos.set(D.x + Math.sin(D.yaw) * 0.95, f, D.z + Math.cos(D.yaw) * 0.95); cyStand(u); if (u.ai) { u.ai.t = 0; if (u.ai.mode === 'hold' && u.ai.home) u.ai.home.copy(u.pos); } if (D.host) cyOut(u, D); return; }
    const k = R.side * 0.75, f = cyFloor(D); u.hitT = (u.hitT ?? 99) + dt; u.prone = true; u.pos.set(D.x + Math.sin(D.yaw) * k, f + (k ? 0 : 0.2), D.z + Math.cos(D.yaw) * k); return cyLie(u, u.pos.y + (k ? 0 : 0.03), D.yaw - Math.PI / 2, 0);
  }
  if (u === J.p) { if (J.st === 'go') { u.hitT = (u.hitT ?? 99) + dt; u.prone = true; return cyLie(u, u.pos.y, u.yaw, 0); } return cyLie(u, J.y - 0.06, J.yaw, J.tilt); }
  u.root.position.copy(u.pos); u.root.rotation.y = u.yaw; u.root.visible = true; if (camera.position.distanceToSquared(u.pos) > 4e4) return; animSoldier(u.m, dt, u.spd || 0, u.crouch || J.st === 'walk' && J.T < 0.5, -0.5, false, false);
  if (J.st === 'walk') { u.m.gun.visible = false; u.m.arms.forEach((a, i) => { const s = i ? 1 : -1, f = u === J.a ? -0.12 : 0.22; a.sh.rotation.set(f, 0, s * 0.12); a.el.rotation.set(0.12, 0, -s * 0.06); }); } else if (J.T > 0) { const q = Math.sin(J.T * 8) * 0.25; u.m.gun.visible = false; u.m.arms.forEach((a, i) => { a.sh.rotation.set(0.7 + (i ? -q : q), 0, i ? -0.2 : 0.2); a.el.rotation.set(0.7, 0, 0); }); }
};
function cyOut(u, D) {   // well again: out of the dugout the way they came in
  const A = u.ai; if (!A) return; let w = null; if (D.host.k6 === 18) { const H = D.host; w = [[H.x - H.fx * (VD.L + 2 * VD.R + 1), H.z - H.fz * (VD.L + 2 * VD.R + 1)]]; } else { const pit = D.host.pits.find(q => pitIn(q, D.x, D.z)), C = shMap().find(c => c.pits.includes(pit)); if (C) for (const e of C.ways) { const W = shRoute(pit, e.p); if (W && (!w || W.length + 1 < w.length)) w = [...W, [e.x, e.z]]; } }
  if (w && !A.sh) { shHold(u); Object.assign(A.sh, { st: 'out', way: w, i: 0, R: null }); }
}
const _cyUnits = updateUnits;
updateUnits = function (dt) {
  _cyUnits(dt); if (MP.client || !MISSION) return; for (const J of [...CY.L]) cyStep(J, dt);
  if ((CY.t -= dt) > 0) return; CY.t = 1; if (MISSION.ended || !WD.beds.length || CY.L.length >= CY.max) return; const B = PL.body, row = [];
  for (const u of UNITS) if (wdMan(u) && u.alive && (u === B ? !PL.veh && !PL.ride && !PL.swim && !CHEAT.god : wdBot(u) && !u.kb && !(u.ai && u.ai.sh)) && !u.remote && !u.cyJ && !u.carry && !u.rest && !u.mjob && !u.wdBy && !((u.cyNo || 0) > WD.t) && cyBad(u)) row.push(u);
  row.sort((a, b) => (b === B) - (a === B) || a.hp - b.hp); for (const u of row.slice(0, 4)) if (CY.L.length < CY.max) cyStart(u);
};
const _cyPlayer = updatePlayer;
updatePlayer = function (dt) {
  const B = PL.body, J = B && B.cyJ; if (!J || J.st === 'go' || !B.alive) return _cyPlayer(dt); const ks = {}; for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft']) if (KEY[k]) { ks[k] = 1; KEY[k] = false; }
  const x = J.x, y = J.y, z = J.z; PL.switchT = Math.max(PL.switchT || 0, 0.2); PL.vy = 0; _cyPlayer(dt); for (const k in ks) KEY[k] = true; if (!B.alive) return; B.pos.set(x, y, z); B.vel.set(0, 0, 0); PL.vy = 0;
  const s = Math.sin(J.yaw), c = Math.cos(J.yaw); camera.position.set(x + s * 0.55, y + 0.36 + Math.sin(J.tilt) * 0.55 + Math.sin((GAME.t || 0) * 6) * 0.012, z + c * 0.55); camera.rotation.z += Math.sin((GAME.t || 0) * 3) * 0.012;
};
const _cyWorld = clearWorld; clearWorld = function () { for (const J of CY.L) if (J.g) scene.remove(J.g); CY.L = []; CY.t = 2; _cyWorld(); };

// ---- E: you lie down on the bed yourself, E or Space: you get up ----
const BD = { near: 1.9, T: 0.9, off: /^(Digit\d|Key[RGCZFTVQX])$/ };
Object.assign(STR.ru, { bdLie: 'лечь на медкровать', bdUp: 'встать', bdOn: 'Лежи: раны затянутся', bdOk: 'Ты здоров, можно вставать', bdBusy: 'Кровать занята: стой рядом, она лечит и так' });
Object.assign(STR.uk, { bdLie: 'лягти на медліжко', bdUp: 'встати', bdOn: 'Лежи: рани затягнуться', bdOk: 'Ти здоровий, можна вставати', bdBusy: 'Ліжко зайняте: стій поруч, воно лікує й так' });
Object.assign(STR.en, { bdLie: 'lie down on the field bed', bdUp: 'get up', bdOn: 'Lie still: your wounds will close', bdOk: 'You are well again, you can get up', bdBusy: 'The bed is taken: stand by it, it heals you all the same' });
const bdFree = D => !UNITS.some(u => u.rest && u.rest.D === D && !u.rest.side);
function bdNear() {   // the bed at your feet, if you can lie down now
  const B = PL.body; if (!B || !B.alive || PL.bed || PL.veh || PL.ride || PL.armor || PL.swim || PL.chute || !PL.onGround || B.cyJ || B.kb || CH.held || PL.useT > 0) return null; let b = null, bd = BD.near;
  for (const D of WD.beds) { if (D.sd && D.sd !== PL.side) continue; const d = Math.hypot(D.x - B.pos.x, D.z - B.pos.z); if (d < bd && Math.abs(B.pos.y - cyFloor(D)) < 1.2) { bd = d; b = D; } }
  if (!b) return null; const n = nearestUse(); return n && (n.kind !== 'veh' || bd > 1.3) ? null : b;
}
function bdLie(D) {
  if (!bdFree(D)) return HUD.msg(tr('bdBusy')); if (BN.on) bnSet(false); PL.bed = { D, t: 0, from: camera.position.clone(), ok: wdWell(PL.body) }; PL.zoom = false; PL.proneT = true; PL.crouchT = false; PL.reloadT = 0; PL.eLean = false; SND.click(); HUD.msg(tr('bdOn'));
}
const wdWell = B => B.hp >= (B.maxHp || 100) - 0.5 && !wdNeed(B) && !Object.keys(B.wdB || {}).length;
function bdUp(stay) {
  const Q = PL.bed, B = PL.body; PL.bed = null; if (!Q) return; PL.proneT = false; if (!PL.veh && !PL.ride) VIEW.root.visible = true; if (stay || !B || !B.alive) return;
  const D = Q.D, a = Math.sin(D.yaw) * 0.95, b = Math.cos(D.yaw) * 0.95; B.pos.set(D.x + a, 0, D.z + b); B.pos.y = cyFloor(D); B.vel.set(0, 0, 0); PL.vy = 0; PL.onGround = true;
}
const _bdKey = playerKey; playerKey = function (code) {
  if (GAME.state === 'play' && PL.body && PL.body.alive) {
    if (PL.bed) { if (code === 'KeyE' || code === 'Space') { if (PL.bed.t > 0.4) bdUp(); return; } if (BD.off.test(code)) return; }
    else if (code === 'KeyE') { const D = bdNear(); if (D) { bdLie(D); return; } }
  }
  return _bdKey(code);
};
const _bdPrompt = supPrompt; supPrompt = function (p) { if (PL.bed) return 'E — ' + tr('bdUp'); const r = _bdPrompt(p), D = bdNear(); return D && bdFree(D) ? 'E — ' + tr('bdLie') + (r ? ' · ' + r : '') : r; };
const _bdPlayer = updatePlayer; updatePlayer = function (dt) {
  const Q = PL.bed, B = PL.body; if (!Q) return _bdPlayer(dt); if (!B || !B.alive || PL.veh || PL.ride || B.cyJ || B.kb || PL.swim || !WD.beds.includes(Q.D)) { bdUp(true); return _bdPlayer(dt); }
  const ks = {}, l = MOUSE.l, r = MOUSE.r; for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'Space', 'ShiftLeft', 'ShiftRight', 'ControlLeft']) if (KEY[k]) { ks[k] = 1; KEY[k] = false; } MOUSE.l = MOUSE.r = false;
  const D = Q.D, f = cyFloor(D), c = Math.cos(D.yaw), s = Math.sin(D.yaw), y0 = D.yaw - Math.PI / 2; Q.t += dt; const k = Math.min(1, Q.t / BD.T), e = k * k * (3 - 2 * k);
  let dy = Math.atan2(Math.sin(PL.yaw - y0), Math.cos(PL.yaw - y0)); if (k < 1) { dy *= 1 - Math.min(1, dt * 7); PL.pitch = lerp(PL.pitch, 0.06, Math.min(1, dt * 7)); } PL.yaw = y0 + clamp(dy, -1.7, 1.7);
  PL.switchT = Math.max(PL.switchT || 0, 0.2); PL.proneT = true; PL.vy = 0; B.pos.set(D.x, f + 0.2, D.z); B.vel.set(0, 0, 0); _bdPlayer(dt); for (const q in ks) KEY[q] = true; MOUSE.l = l; MOUSE.r = r; if (!B.alive) return bdUp(true); if (PL.bed !== Q) return;
  B.pos.set(D.x, f + 0.2, D.z); B.vel.set(0, 0, 0); PL.vy = 0; PL.onGround = true; VIEW.root.visible = PL.bandT > 0;
  camera.position.set(lerp(Q.from.x, D.x - c * 0.7, e), lerp(Q.from.y, f + 0.62 + Math.sin((GAME.t || 0) * 1.5) * 0.004, e), lerp(Q.from.z, D.z + s * 0.7, e));
  if (!Q.ok && wdWell(B)) { Q.ok = true; HUD.msg(tr('bdOk')); }
};
const _bdSpawn = spawnPlayer; spawnPlayer = function (...a) { PL.bed = null; return _bdSpawn(...a); };
const _bdWorld = clearWorld; clearWorld = function () { PL.bed = null; _bdWorld(); };

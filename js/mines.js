'use strict';
// ======================= THE BOTS LAY MINES AND TRIPWIRES =======================
// Idle men of a garrison walk out in front of their point and stretch tripwires across the ways in and bury anti-tank mines
// in the road; a spot that has gone off is laid again later. When a point changes hands the new owners find what the old
// ones left and take it up. Points far from every player get theirs ready-made. A side knows where its own lie: the bots'
// traps only take the enemy. The host decides everything (events 'ta' laid, 'tr' gone), a guest sees copies.
const TP = { M: null, id: 0, max: 130, vt: 0 };
const TP_LAY = { wire: 3, tm62: 5, clear: 4 };   // seconds on his knees (a wire: at each of its two ends)
const tpSend = e => { if (typeof netLive === 'function' && netLive()) NET.ev.push(e); };
const tpEv = t => ['ta', t.id, t.kind, t.side, +t.pos.x.toFixed(2), +t.pos.z.toFixed(2), t.b ? +t.b.x.toFixed(2) : 0, t.b ? +t.b.z.toFixed(2) : 0];
function tpPut(s, side, by) {
  const t = addTrap(s.kind, s.x, s.z, side, s.x2, s.z2); t.bot = true; t.id = ++TP.id; t.owner = by || null; t.pt = s.pt; s.t = t;
  if (s.kind === 'tm62' && side === 'muj') { scene.remove(t.mesh); t.mesh = buildMine('m15'); t.mesh.position.copy(t.pos); t.mesh.position.y -= 0.05; scene.add(t.mesh); }
  tpSend(tpEv(t)); return t;
}
function tpGone(t) { if (!t.bot) return; t.armed = false; scene.remove(t.mesh); tpSend(['tr', t.id]); }
function tpNet(c, e) {   // news from the other computer
  if (e[0] === 'tr') { const t = TRAPS.find(t => t.id === e[1]); if (t && t.armed) { t.armed = false; scene.remove(t.mesh); if (c) NET.rel.push([c, e]); } return; }
  if (c || TRAPS.some(t => t.id === e[1])) return;
  const t = addTrap(e[2], e[4], e[5], e[3], e[6], e[7]); t.bot = t.mir = true; t.id = e[1];
  if (e[2] === 'tm62' && e[3] === 'muj') { scene.remove(t.mesh); t.mesh = buildMine('m15'); t.mesh.position.copy(t.pos); t.mesh.position.y -= 0.05; scene.add(t.mesh); }
}
const _tpTrigger = triggerTrap;
triggerTrap = function (t, who) {
  if (!t.bot) return _tpTrigger(t, who); if (t.mir || !t.armed) return;   // a copy waits for the host's word
  tpSend(['tr', t.id]); if (t.owner && !t.owner.alive) t.owner = null;
  const q = MP.q; MP.q = 0; try { _tpTrigger(t, t.owner || who); } finally { MP.q = q; }
};
const _tpUpdate = updateTraps;
updateTraps = function () {
  const all = TRAPS.slice(), bots = all.filter(t => t.bot); if (!bots.length) return _tpUpdate();
  TRAPS.length = 0; for (const t of all) if (!t.bot) TRAPS.push(t);
  try { _tpUpdate(); } finally { const now = TRAPS.slice(); TRAPS.length = 0; TRAPS.push(...now, ...bots.filter(t => t.armed)); }
  if (MP.client) return;
  const now = GAME.t;
  for (const t of bots) {
    if (!t.armed) continue;
    if (!(t.nt > now)) { t.nt = now + 0.5; t.near = UNITS.filter(u => u.alive && u.side !== t.side && !isAir(u) && u.cls !== 'static' && u.kind === (t.kind === 'tm62' ? 'veh' : 'man') && (u.pos.x - t.pos.x) ** 2 + (u.pos.z - t.pos.z) ** 2 < 900); }
    for (const u of t.near) {
      if (!u.alive || u.inVeh || Math.abs(u.pos.y - t.pos.y) > 3 || u.ai && u.ai.sap && u.ai.sap.lay && u.ai.sap.lay.t === t) continue;
      if (t.kind === 'tm62' ? Math.hypot(u.pos.x - t.pos.x, u.pos.z - t.pos.z) < 1.8 : t.kind === 'punji' ? !u.remote && Math.hypot(u.pos.x - t.pos.x, u.pos.z - t.pos.z) < 0.7 : segDist2(u.pos, t.pos, t.b) < 0.09) { triggerTrap(t, u); break; }
    }
  }
};

// ---- where they go ----
const tpDry = (x, z) => !evacWet(x, z) && !collideCircle(V3(x, heightAt(x, z), z), 1) && !PIT.list.some(p => Math.hypot(p.cx - x, p.cz - z) < 4);
function tpSpots(p, side) {
  const yaw = sapYaw(p, side), fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx, L = [], nw = MISSION.def.war ? 3 : 4;
  for (let i = 0, n = 0; i < 40 && n < nw; i++) {   // across the enemy's way in, spread over the front
    const a = p.r + rand(6, 32), b = ((n + rand(0.2, 0.8)) / nw * 2 - 1) * (p.r + 12), x = p.x + fx * a + rx * b, z = p.z + fz * a + rz * b, q = rand(-0.4, 0.4), c = Math.cos(q) * 2.2, s = Math.sin(q) * 2.2;
    const A = [x - rx * c - fx * s, z - rz * c - fz * s], B = [x + rx * c + fx * s, z + rz * c + fz * s];
    if (Math.abs(x - roadX(z)) < 7 || !tpDry(...A) || !tpDry(...B) || !tpDry(x, z) || Math.abs(heightAt(...A) - heightAt(...B)) > 1.3 || Math.abs((heightAt(...A) + heightAt(...B)) / 2 - heightAt(x, z)) > 0.2) continue;
    L.push({ kind: 'wire', x: A[0], z: A[1], x2: B[0], z2: B[1], at: 0, pt: p }); n++;
  }
  const sz = Math.abs(fz) > 0.15 ? Math.sign(fz) : Math.random() < 0.5 ? 1 : -1;
  for (let i = 0, n = 0; i < 20 && n < 2; i++) {   // in the road if it runs by, or else in the field in front
    let z = p.z + sz * (p.r + rand(12, 45)), x = roadX(z) + (n ? 1.4 : -1.4) + rand(-0.4, 0.4);
    if (Math.abs(x - p.x) > p.r + 60) { const b = rand(-1, 1) * p.r, a = p.r + rand(12, 40); x = p.x + fx * a + rx * b; z = p.z + fz * a + rz * b; }
    if (!tpDry(x, z) || L.some(s => Math.hypot(s.x - x, s.z - z) < 6)) continue; L.push({ kind: 'tm62', x, z, at: 0, pt: p }); n++;
  }
  for (let i = 0, n = 0; i < 30 && n < (MISSION.def.war ? 1 : 2); i++) {   // a pit with stakes where men walk
    const a = p.r + rand(4, 22), b = rand(-0.8, 0.8) * p.r, x = p.x + fx * a + rx * b, z = p.z + fz * a + rz * b;
    if (Math.abs(x - roadX(z)) < 8 || !tpDry(x, z) || digCheck('punji', x, z, 0) || L.some(s => Math.hypot(s.x - x, s.z - z) < 5)) continue; L.push({ kind: 'punji', x, z, at: 0, pt: p }); n++;
  }
  return L;
}
// an idle man of the garrison, or in a small battle one who is passing through: he does it and goes on
const tpMan = u => { if (sapFree(u)) return true; const A = u.ai; if (!A || A.mode !== 'advance' || u.squad || A.sap) return false; A.mode = 'hold'; const ok = sapFree(u); A.mode = 'advance'; return ok; };
// once a second, before the diggers get their work (sapper.js)
function tpPlan(eyes) {
  const M = MISSION; if (TP.M !== M) { TP.M = M; for (const p of M.pts) { p.tp = null; p.tpU = []; } }
  let ready = false;
  for (const p of M.pts) {
    const side = p.owner; if (side !== 'sov' && side !== 'muj' || p.contested) continue;
    if (!p.tp || p.tp.side !== side) p.tp = { side, L: tpSpots(p, side), t0: GAME.t };
    for (const s of p.tp.L) if (s.t && !s.t.armed) { s.t = null; s.at = GAME.t + rand(120, 200); }
    p.tpU = p.tpU.filter(u => u.alive && u.ai && u.ai.sap && u.ai.sap.lay); if (p.tpU.length > 1) continue;   // two men at a time
    const old = TRAPS.find(t => t.bot && t.armed && t.side !== side && t.pt === p && !p.tpU.some(u => u.ai.sap.lay.t === t)), far = !eyes.some(e => (e.x - p.x) ** 2 + (e.z - p.z) ** 2 < 330 * 330), open = old ? [] : p.tp.L.filter(s => !s.t && s.at <= GAME.t && !p.tpU.some(u => u.ai.sap.lay.s === s)); let s = open[0];
    if (!old && (!s || TRAPS.length >= TP.max)) continue;
    if (far) { if (old) { if (GAME.t - p.tp.t0 > 40) tpGone(old); } else if (!ready) { ready = true; tpPut(s, side); } continue; }
    const men = UNITS.filter(u => tpMan(u) && u.side === side && !u.ai.target && (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2 < (p.r * 1.3 + 25) ** 2); if (men.length < 2) continue;
    if (!old) { const n = s => Math.min(...men.map(u => Math.hypot(u.pos.x - s.x, u.pos.z - s.z))); s = open.map(s => [n(s), s]).sort((a, b) => a[0] - b[0])[0][1]; }   // the place somebody is nearest to
    const g = old ? old.pos : s, u = men.sort((a, b) => (a.pos.x - g.x) ** 2 + (a.pos.z - g.z) ** 2 - (b.pos.x - g.x) ** 2 - (b.pos.z - g.z) ** 2)[0], hm = u.pos.clone();
    const md = u.ai.mode, bt = u.ai.bt; sapGive(u, { side, alarm: 0 }, { lay: { s, t: old, k: old ? 'clear' : s.kind }, hm, md, bt, q: 0, e: 0 }); u.ai.mode = 'hold'; p.tpU.push(u); if (s) s.at = GAME.t + 60;
  }
  for (let i = TRAPS.length - 1; i >= 0; i--) if (TRAPS[i].bot && !TRAPS[i].armed) TRAPS.splice(i, 1);
}

// ---- the man at work: he walks there, kneels, a wire is run from one stake to the other ----
function tpStop(u) { const J = u.ai.sap; if (u.m.sapSh) { u.m.sapSh.visible = false; u.m.body.rotation.x = 0; } if (u.m.tpM) u.m.tpM.visible = false; u.m.gun.visible = true; u.crouch = false; u.ai.home = J.hm; if (J.md && u.ai.mode === 'hold') { u.ai.mode = J.md; u.ai.bt = J.bt; } sapDrop(u); }
function tpLay(u, J, dt) {
  const A = u.ai, o = J.lay, s = o.s, t = o.t, T = A.target && A.target.alive;
  if (!u.alive || u.inVeh || u.chute || A.mode !== 'hold' || u.side !== J.w.side || GAME.t - J.t0 > 110 || t && !t.armed) { tpStop(u); _sapMan(u, dt); return; }
  let x, z; if (t) { const m = t.b ? V3().copy(t.pos).lerp(t.b, 0.02) : t.pos, d = Math.hypot(J.hm.x - m.x, J.hm.z - m.z) || 1; x = m.x + (J.hm.x - m.x) / d * 0.9; z = m.z + (J.hm.z - m.z) / d * 0.9; } else if (J.e) { x = s.x2; z = s.z2; } else { x = s.x; z = s.z; if (o.k === 'punji') { const d = Math.hypot(J.hm.x - x, J.hm.z - z) || 1; x += (J.hm.x - x) / d * 1.3; z += (J.hm.z - z) / d * 1.3; } }
  const d = Math.hypot(x - u.pos.x, z - u.pos.z);
  if (T) { u.m.gun.visible = true; if (u.m.tpM) u.m.tpM.visible = false; J.w.alarm = 1; _sapMan(u, dt); return sapSmooth(u, dt); }   // under fire he shoots back first
  A.home.set(x, 0, z);
  if (d > 1.7 && !J.e) { u.crouch = false; _sapMan(u, dt); return sapSmooth(u, dt); }
  u.vel.set(0, 0, 0); u.spd = 0; const near = camera.position.distanceToSquared(u.pos) < 200 * 200, on = sapStep(u, x, z, 1.3, dt) || Math.hypot(x - u.pos.x, z - u.pos.z) < 0.12;
  if (on && o.k === 'punji') { J.q += dt; J.F = J.F || { digs: { type: 4, x: s.x, z: s.z, p: -1e9 }, w: { items: [] } }; sapDig(u, J.F, dt, near); u.root.rotation.y = u.yaw; if (J.q >= TP_LAY.punji) { tpPut(s, u.side, u); tpStop(u); } return sapSmooth(u, dt); }
  if (on) { J.q += dt; u.crouch = true; } else u.crouch = false;
  u.root.position.copy(u.pos); u.root.rotation.y = u.yaw;
  if (near) {
    const m = u.m, k = Math.sin(GAME.t * 5 + u.id); m.gun.visible = false; animSoldier(m, dt, u.spd, u.crouch, -0.4, false, false, false);
    m.arms.forEach((a, i) => { a.sh.rotation.set(0.75 + (on ? k * (i ? 0.12 : -0.12) : 0), 0, i ? -0.18 : 0.18); a.el.rotation.set(on ? 0.35 : 0.8, 0, 0); });
    if (o.k === 'tm62') { if (!m.tpM) { m.tpM = buildMine(u.side === 'muj' ? 'm15' : 'tm62'); m.torso.add(m.tpM); m.tpM.position.set(0, 0.06, -0.5); m.tpM.rotation.x = 0.4; } m.tpM.visible = true; if (on && (J.sn = (J.sn || 0) - dt) <= 0) { J.sn = 1.2; debris(V3(x - Math.sin(u.yaw) * 0.5, heightAt(x, z) + 0.1, z - Math.cos(u.yaw) * 0.5), 2, 1.5, 0.3); } }
  }
  if (J.q >= TP_LAY[o.k]) {
    J.q = 0; if (o.k === 'wire' && !J.e) J.e = 1;
    else { if (t) tpGone(t); else tpPut(s, u.side, u); SND.clank && camera.position.distanceTo(u.pos) < 40 && SND.clank(u.pos); if (s && s.kind === 'tm62') { u.pos.x -= 0.8 * Math.sign(s.x - J.hm.x || 1); } tpStop(u); }
  }
  sapSmooth(u, dt);
}
// those far away are not drawn
const _tpLamps = updateLamps;
updateLamps = function (dt) { _tpLamps(dt); if ((TP.vt -= dt) > 0) return; TP.vt = 0.5; for (const t of TRAPS) if (t.bot) t.mesh.visible = t.pos.distanceToSquared(camera.position) < 160 * 160; };

// ======================= THE PIT WITH STAKES =======================
// A hole with sharpened bamboo at the bottom under a mat of sticks and leaves. The first enemy who steps on it falls in; the
// hole stays (digBuild type 9). The bots dig them in front of their points, the player with the shovel (R, "pit with stakes").
const TP_BAM = new THREE.MeshStandardMaterial({ color: 0xb79a5a, roughness: 0.7 }), TP_TIP = new THREE.MeshStandardMaterial({ color: 0xe6d7a8, roughness: 0.6 }), TP_LEAF = new THREE.MeshStandardMaterial({ color: 0x6f7a3a, roughness: 1, side: THREE.DoubleSide }), TP_DRY = new THREE.MeshStandardMaterial({ color: 0x8a7440, roughness: 1, side: THREE.DoubleSide });
for (const m of [TP_BAM, TP_TIP, TP_LEAF, TP_DRY]) m.color.convertSRGBToLinear();
Object.assign(TP_LAY, { punji: 9 });
const tpRnd = (x, z) => { let s = Math.abs(Math.floor(x * 131 + z * 577)) % 9973 + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
function tpStick(g, m, x0, y0, z0, x1, y1, z1, r, r1 = r) { const a = V3(x0, y0, z0), d = V3(x1, y1, z1).sub(a), o = part(g, CYL(r1, r, d.length(), 6), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return o; }
function tpCover(x, z, n = 1) {   // the mat over the hole, lying along the ground
  const g = new THREE.Group(), r = tpRnd(x, z), y0 = heightAt(x, z), h = (a, b) => groundH(x + a, z + b) - y0 + 0.035;
  for (let i = 0; i < 9 * n; i++) { const t = (i / 8 / n * 2 - 1) * 0.72, s = r() * 0.14 - 0.07; tpStick(g, TP_BAM, t, h(t, -0.85), -0.85 + s, t + s, h(t + s, 0.85), 0.85 + s, 0.009); if (i % 2) tpStick(g, TP_BAM, -0.85, h(-0.85, t) + 0.015, t, 0.85, h(0.85, t + s) + 0.015, t + s, 0.008); }
  for (const [mat, k] of [[TP_LEAF, 70], [TP_DRY, 60]]) { const p = []; for (let i = 0; i < k * n; i++) { const a = r() * 1.8 - 0.9, b = r() * 1.8 - 0.9, q = r() * 6.3, l = 0.07 + r() * 0.1, w = l * 0.32, c = Math.cos(q), s = Math.sin(q), y = h(a, b) + 0.025 + r() * 0.03; p.push(a - c * l, y, b - s * l, a - s * w, y + 0.015, b + c * w, a + c * l, y + r() * 0.03, b + s * l, a - c * l, y, b - s * l, a + c * l, y, b + s * l, a + s * w, y + 0.015, b - c * w); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); q.computeVertexNormals(); part(g, q, mat); }
  bake(g); g.position.set(x, y0, z); g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } }); return g;
}
const _tpAdd = addTrap;
addTrap = function (kind, x, z, side, x2, z2) {
  if (kind !== 'punji') return _tpAdd(kind, x, z, side, x2, z2);
  const t = { kind, side, armed: true, pos: V3(x, heightAt(x, z), z), mesh: tpCover(x, z) }; scene.add(t.mesh); TRAPS.push(t); return t;
};
// the hole itself, open
const _tpBuild = digBuild;
digBuild = function (type, x, y, z, yaw, remote) {
  if (type !== 9) return _tpBuild(type, x, y, z, yaw, remote);
  if (remote && DIG.list.some(D => D.k6 === 9 && Math.abs(D.x - x) < 0.1 && Math.abs(D.z - z) < 0.1)) return null;
  if (!remote && typeof netLive === 'function' && netLive()) NET.ev.push(['dg', 9, +x.toFixed(2), 0, +z.toFixed(2), 0]);
  if (DIG.list.length >= DIG.max) { digRemove(DIG.list.shift()); hashBuildings(); }
  const D = { type: 9, k6: 9, x, z, yaw: 0, g: new THREE.Group(), solids: [], pits: [], roofs: [], pm: null }, p = { cx: x, cz: z, ax: 1, az: 0, hl: 0.75, hw: 0.75, d0: 1.35, d1: 1.35, D }; D.pits.push(p); PIT.list.push(p); pitHash();
  const s = grp(D.g, x, 0, z), r = tpRnd(x, z), f = (a, b) => groundH(x + a, z + b) - 1.35;
  const stake = (a, y, b, dx, dy, dz, l) => { const n = Math.hypot(dx, dy, dz), X = q => [a + dx / n * q, y + dy / n * q, b + dz / n * q]; tpStick(s, TP_BAM, ...X(-0.05), ...X(l), 0.021); tpStick(s, TP_TIP, ...X(l), ...X(l + 0.13), 0.021, 0.001); part(s, new THREE.TorusGeometry(0.0215, 0.004, 5, 10).rotateX(Math.PI / 2), TP_TIP, ...X(l * 0.55)); };
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const a = -0.51 + i * 0.34 + r() * 0.12 - 0.06, b = -0.51 + j * 0.34 + r() * 0.12 - 0.06; stake(a, f(a, b), b, r() * 0.4 - 0.2, 1, r() * 0.4 - 0.2, 0.36 + r() * 0.2); }
  for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const q of [-0.35, 0.3]) stake(u ? u * 0.75 : q, f(0, 0) + 0.75, v ? v * 0.75 : q, -u, -0.55, -v, 0.16);   // some in the walls, pointing down: no easy way out
  for (let i = 0; i < 14; i++) { const q = r() * 6.3, d = 0.85 + r() * 0.35, a = Math.cos(q) * d, b = Math.sin(q) * d, e = r() * 3; if (Math.abs(a) < 0.8 && Math.abs(b) < 0.8) continue; tpStick(s, TP_BAM, a, groundH(x + a, z + b) + 0.02, b, a + Math.cos(e) * 0.3, groundH(x + a + Math.cos(e) * 0.3, z + b + Math.sin(e) * 0.3) + 0.03, b + Math.sin(e) * 0.3, 0.009); }   // what is left of the mat
  bake(s); scene.add(D.g); DIG.list.push(D); for (const E of DIG.list) if (E.pits.length && Math.hypot(E.x - x, E.z - z) < 16) pitMesh(E); PIT.upT = 0; return D;
};
function tpFall(u, t) {   // a man on the stakes
  const at = V3().copy(t.pos); if (AU.ctx) { const n = spot(at, 1.2); if (n) { burst(n.n, n.t, 'bandpass', 1500, 1.5, 0.12, 0.5); burst(n.n, n.t, 'lowpass', 300, 0.8, 0.25, 0.7); } }
  debris(at, 5, 1.6, 0.4); u.pos.x = lerp(u.pos.x, t.pos.x, 0.8); u.pos.z = lerp(u.pos.z, t.pos.z, 0.8);
  if (u === PL.body) { u.pos.y = Math.max(heightAt(u.pos.x, u.pos.z), u.pos.y - 0.6); HUD.warn(tr('tpFell')); CAM.shake = Math.max(CAM.shake, 0.6); }
  damage(u, u === PL.body ? 65 : Math.random() < 0.75 ? 400 : 60, 'bullet', t.owner && t.owner.alive !== undefined ? t.owner : null, 'body');
}
const _tpTrig2 = triggerTrap;
triggerTrap = function (t, who) {
  if (t.kind !== 'punji') return _tpTrig2(t, who); if (!t.armed) return;
  const vic = who && who.kind === 'man' && who.side !== t.side && Math.hypot(who.pos.x - t.pos.x, who.pos.z - t.pos.z) < 1.2 ? who : null;
  if (t.mir) { if (vic && vic === PL.body) { t.armed = false; scene.remove(t.mesh); tpSend(['tv', t.id]); digBuild(9, t.pos.x, 0, t.pos.z, 0, true); tpFall(vic, t); } return; }
  tpGone(t); digBuild(9, t.pos.x, 0, t.pos.z, 0); if (vic && !vic.remote) tpFall(vic, t);
};
const _tpUpd2 = updateTraps;
updateTraps = function () { _tpUpd2(); if (!MP.client || !PL.body || !PL.body.alive || PL.veh || PL.ride || PL.armor) return; for (const t of TRAPS) if (t.mir && t.armed && t.kind === 'punji' && t.side !== PL.side && Math.hypot(PL.body.pos.x - t.pos.x, PL.body.pos.z - t.pos.z) < 0.7) { triggerTrap(t, PL.body); break; } };
// the player's own: dug with the shovel
function tpDig(x, z, side, by) {
  if (MP.client && !(by && by.remote)) { if (typeof netLive === 'function' && netLive()) NET.ev.push(['tb', +x.toFixed(2), +z.toFixed(2)]); return; }
  let pt = null, bd = 1e9; for (const p of MISSION.pts || []) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; pt = p; } }
  tpPut({ kind: 'punji', x, z, pt: bd < pt.r + 40 ? pt : null }, side, by);
}
const _tpNet = tpNet;
tpNet = function (c, e) {
  if (e[0] === 'tb') { if (c) { const a = netAvatarOf(c); if (a) tpDig(+e[1], +e[2], a.side, a); } return; }
  if (e[0] === 'tv') { const t = TRAPS.find(t => t.id === e[1]); if (c && t && t.armed) triggerTrap(t, null); return; }
  return _tpNet(c, e);
};
DIG_MODES.push('punji'); DIG_NEED.punji = 8;
Object.assign(NUKE_STR.ru, { dm_punji: 'яма с кольями', digPunji: 'Копаю яму с кольями…', digPunjiOk: 'Ловушка готова: яма закрыта ветками, свои её обойдут', tpFell: 'ТЫ УПАЛ НА КОЛЬЯ! ПРОБЕЛ — ВЫЛЕЗТИ' });
Object.assign(NUKE_STR.uk, { dm_punji: 'яма з кілками', digPunji: 'Копаю яму з кілками…', digPunjiOk: 'Пастка готова: яму вкрито гілками, свої її обійдуть', tpFell: 'ТИ ВПАВ НА КІЛКИ! ПРОБІЛ — ВИЛІЗТИ' });
Object.assign(NUKE_STR.en, { dm_punji: 'pit with stakes', digPunji: 'Digging a pit with stakes…', digPunjiOk: 'The trap is ready: the pit is covered with branches, your side will walk round it', tpFell: 'YOU FELL ON THE STAKES! SPACE — CLIMB OUT' });

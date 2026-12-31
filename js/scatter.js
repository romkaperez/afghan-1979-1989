'use strict';
// ======================= SCATTERED MINES AND THE JUMPING MINE =======================
// A canister bomb opens above the ground and strews small mines over a strip: against tanks, against men, or the "frogs", which leap
// to a man's waist before they burst, so that whoever drops flat may live. A side knows where its own lie. A strong blast close by
// sets them off; after a quarter of an hour they destroy themselves. The host decides everything (event 'sm'), a guest sees copies.
// Sappers carry frogs too (key 4 again), and garrisons bury a couple in front of their points.
const SMN = { L: [], J: [], id: 0, max: 240, vt: 0, life: 900, geo: {} };
const SM_K = { at: { r: 1.7, veh: 1 }, ap: { r: 0.6 }, oz: { r: 0.85 } };
const smNet = e => { if (netLive()) NET.ev.push(e); };
function smMesh(kind) {   // one shape and one material for all of a kind
  let g = SMN.geo[kind];
  if (!g) {
    g = new THREE.Group();
    if (kind === 'at') { part(g, CYL(0.06, 0.06, 0.33, 12), smat(0x56603a, 0.6), 0, 0.06, 0, 0, 0, Math.PI / 2); for (const x of [-0.1, 0.1]) part(g, BOX(0.02, 0.13, 0.13), smat(0x2c2d28), x, 0.06, 0); }
    else if (kind === 'ap') { part(g, CYL(0.032, 0.034, 0.15, 10), smat(0x4b5233, 0.6), 0, 0.09, 0); for (let i = 0; i < 6; i++) { const a = i * 1.047; part(g, BOX(0.09, 0.006, 0.022), smat(0x8a8c80, 0.5), Math.cos(a) * 0.055, 0.015, Math.sin(a) * 0.055, 0, -a, 0); } }
    else { part(g, CYL(0.054, 0.054, 0.17, 14), smat(0x4b5233, 0.6), 0, 0.01, 0); part(g, CYL(0.012, 0.012, 0.07, 8), smat(0x9a9a8a, 0.4), 0, 0.12, 0); for (let i = 0; i < 3; i++) { const a = i * 2.094; part(g, BOX(0.05, 0.004, 0.004), smat(0x9a9a8a, 0.4), Math.cos(a) * 0.022, 0.155, Math.sin(a) * 0.022, 0, -a, 0.35); } }
    bake(g); SMN.geo[kind] = g;
  }
  const c = g.clone(); c.rotation.y = rand(0, 6.283); return c;
}
function smPut(kind, x, z, side, by, o = {}) {   // o: from: the height it falls from, pt, id: a copy on a guest's screen
  const y = heightAt(x, z), m = { kind, side, x, z, y, owner: by || null, pt: o.pt || null, id: o.id || ++SMN.id, mir: !!o.id, t: 0, fall: o.from ? Math.max(0, o.from - y) : 0, v: 0, g: smMesh(kind) };
  m.g.position.set(x, y + m.fall - (o.pt ? 0.07 : 0), z); scene.add(m.g); SMN.L.push(m); if (!m.mir) { smNet(['sm', m.id, kind, side, +x.toFixed(2), +z.toFixed(2)]); if (SMN.L.length > SMN.max) smGone(SMN.L.find(q => !q.pt) || SMN.L[0]); } return m;
}
function smGone(m) { const i = SMN.L.indexOf(m); if (i < 0) return; SMN.L.splice(i, 1); scene.remove(m.g); if (!m.mir) smNet(['sm', m.id]); }
function smFire(m) {   // somebody trod on it, or a blast set it off
  if (!SMN.L.includes(m)) return; const by = m.owner && m.owner.alive !== undefined ? m.owner : null, p = V3(m.x, m.y + 0.1, m.z);
  if (m.kind === 'oz') { SMN.L.splice(SMN.L.indexOf(m), 1); smNet(['sm', m.id, 1]); smJump(m, by); return; }
  smGone(m); if (m.kind === 'at') blast(p, 3, 5, 1300, by, 'mine'); else blast(p, 1, 3, 165, by);
}
function smJump(m, by) {
  m.by = by; m.t = 0; SMN.J.push(m); for (let i = 0; i < 7; i++) SMOKE.add(m.x, m.y + 0.05, m.z, rand(-0.8, 0.8), rand(0.6, 2), rand(-0.8, 0.8), rand(0.4, 0.9), 0.12, 0.7, 0xa08a6a, 0xbfae92, 0.8, 0, 2, 1);
  const s = AU.ctx && spot(V3(m.x, m.y, m.z), 1.2, 90); if (s) { burst(s.n, s.t, 'highpass', 3200, 2, 0.02, 0.5); burst(s.n, s.t + 0.05, 'bandpass', 700, 1.2, 0.09, 0.9); }
}
function smTick(dt) {
  for (let i = SMN.J.length - 1; i >= 0; i--) {   // the frog in the air: half a second to throw yourself down
    const m = SMN.J[i]; m.t += dt; m.g.position.y = m.y + Math.max(0, 4.6 * m.t - 4.9 * m.t * m.t); m.g.rotation.y += dt * 9; if (m.t < 0.45) continue;
    SMN.J.splice(i, 1); scene.remove(m.g); if (m.mir) continue; GND.fr = [2600, 45, 1.35]; try { blast(V3(m.x, m.y + 0.95, m.z), 1.4, 4.5, 190, m.by); } finally { GND.fr = null; }
  }
  if (!SMN.L.length) return; const now = GAME.t; SMN.vt -= dt; const look = SMN.vt <= 0; if (look) SMN.vt = 0.4;
  for (const m of [...SMN.L]) {
    if (m.fall > 0) { m.v = Math.min(26, m.v + 9.8 * dt); m.fall -= m.v * dt; m.g.rotation.x += dt * 7; if (m.fall <= 0) { m.fall = 0; m.g.rotation.x = 0; if (m.g.position.distanceToSquared(camera.position) < 2500) { SND.clank && SND.clank(V3(m.x, m.y, m.z)); } } m.g.position.y = m.y + m.fall; m.g.visible = true; continue; }
    m.t += dt; if (look) m.g.visible = (m.x - camera.position.x) ** 2 + (m.z - camera.position.z) ** 2 < 14400;
    if (m.mir || m.t < 1.5) continue; if (m.boom !== undefined && (m.boom -= dt) <= 0) { smFire(m); continue; } if (!m.pt && m.t > SMN.life) { smGone(m); continue; }
    const K = SM_K[m.kind];
    if (!(m.nt > now && m.nt < now + 1)) { m.nt = now + rand(0.35, 0.55); m.near = UNITS.filter(u => u.alive && u.side !== m.side && !isAir(u) && u.cls !== 'static' && u.kind === (K.veh ? 'veh' : 'man') && (u.pos.x - m.x) ** 2 + (u.pos.z - m.z) ** 2 < 900); }
    for (const u of m.near) if (u.alive && !u.inVeh && Math.abs(u.pos.y - m.y) < 2.5 && Math.hypot(u.pos.x - m.x, u.pos.z - m.z) < K.r) { smFire(m); break; }
  }
}
{ const f = updateTraps; updateTraps = function () { f(); const t = GAME.t, d = clamp(t - (SMN.pt ?? t), 0, 0.1); SMN.pt = t; smTick(d); }; }
{ const f = clearWorld; clearWorld = function () { for (const m of [...SMN.L, ...SMN.J]) scene.remove(m.g); SMN.L.length = SMN.J.length = 0; f(); }; }
{ const f = blast; blast = function (p, size, radius, ...a) {   // a shell that bursts among them clears a way
  const r = f(p, size, radius, ...a); if (radius >= 6 && SMN.L.length && !MP.client) { let n = 0; const R = Math.min(40, radius * 0.4); for (const m of SMN.L) if (m.boom === undefined && !(m.fall > 0) && (m.x - p.x) ** 2 + (m.z - p.z) ** 2 < R * R && Math.abs(m.y - p.y) < 6) { m.boom = 0.05 + n * 0.07 + rand(0, 0.2); if (++n > 14) break; } } return r;
}; }

// ---- the canister opens in the air ----
function smOpen(p) {
  const o = p.pos, v = p.vel, L = Math.hypot(v.x, v.z), dx = L > 1 ? v.x / L : 0, dz = L > 1 ? v.z / L : 1, len = clamp(L * 0.35, 12, 48), up = Math.max(0, o.y - heightAt(o.x, o.z)), fw = clamp(L * 0.012 * up, 0, 60);
  explosionFx(V3().copy(o), 0.9); SND.boom(o, 1); for (let i = 0; i < 10; i++) SMOKE.add(o.x, o.y, o.z, rand(-6, 6) + v.x * 0.3, rand(-5, 3), rand(-6, 6) + v.z * 0.3, rand(1.5, 3), 0.8, 4, 0x8a8578, 0xb0aa9c, 0.6, 0, 1.4, 0.3);
  if (MP.client) return; const by = p.owner, side = p.side || by && by.side || 'sov';
  for (const [k, n] of p.S.mb) for (let i = 0; i < n; i++) { const a = rand(-1, 1) * len + fw, b = rand(-1, 1) * 20, x = o.x + dx * a - dz * b, z = o.z + dz * a + dx * b; if (waterAt(x, z) > heightAt(x, z) + 0.1 || bldNear(x, z).some(q => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1)) continue; smPut(k, x, z, side, by, { from: Math.max(o.y, heightAt(x, z) + 6) + rand(-4, 4) }); }
}
{ const f = updateProjectiles; updateProjectiles = function (dt) {
  f(dt); for (let i = PROJ.length - 1; i >= 0; i--) { const p = PROJ[i]; if (!p.S.mb || p.burst || p.down || !(p.t > 0.6) || p.vel.y > 0 || p.pos.y - heightAt(p.pos.x, p.pos.z) > 75) continue; PROJ.splice(i, 1); scene.remove(p.mesh); smOpen(p); }
}; }
{ const f = explode; explode = function (p, at, hit) { if (!p.S.mb || p.burst) return f(p, at, hit); scene.remove(p.mesh); p.pos.copy(at); smOpen(p); }; }

// ---- the loads: wherever there are cluster bombs ----
{ const W = [['mbmix', 'mb_mix', ['РБК-500 с минами ПТМ-3 и ПОМ-2', 'РБК-500 з мінами ПТМ-3 і ПОМ-2', 'RBK-500 with PTM-3 and POM-2 mines'], ['CBU-89 «Гатор»: мины против танков и пехоты', 'CBU-89 «Гатор»: міни проти танків і піхоти', 'CBU-89 Gator: anti-tank and anti-personnel mines']],
  ['mbat', 'mb_at', ['РБК-500 с противотанковыми минами ПТМ-3', 'РБК-500 з протитанковими мінами ПТМ-3', 'RBK-500 with PTM-3 anti-tank mines'], ['CBU с противотанковыми минами BLU-91', 'CBU з протитанковими мінами BLU-91', 'CBU with BLU-91 anti-tank mines']],
  ['mboz', 'mb_oz', ['РБК-500 с прыгающими минами «лягушка»', 'РБК-500 зі стрибаючими мінами «жаба»', 'RBK-500 with bounding "frog" mines'], ['CBU с прыгающими минами «лягушка»', 'CBU зі стрибаючими мінами «жаба»', 'CBU with bounding "frog" mines']]];
  for (const t in ARMS) for (let i = ARMS[t].length - 1; i >= 0; i--) {
    const A = ARMS[t][i]; if (A.bk !== 'rbk') continue; const west = !VEH_CHOICE.sov.includes(t), n = Math.min(8, A.b), en = A.name.en || enText(A.name.ru), tail = s => { const k = s.indexOf(', '); return k < 0 ? '' : s.slice(k); };
    ARMS[t].splice(i + 1, 0, ...W.map(([id, bk, s, w]) => { const N = west ? w : s; return Object.assign({}, A, { id, bk, b: n, name: { ru: `${N[0]} ×${n}${tail(A.name.ru)}`, uk: `${N[1]} ×${n}${tail(A.name.uk)}`, en: `${N[2]} ×${n}${tail(en)}` } }); }));
  } }

// ---- by hand: key 4 again changes the anti-tank mine for the frog ----
{ const f = spawnPlayer; spawnPlayer = function (...a) { WSLOT[3] = 'tm62'; const r = f(...a); if (PL.weapons.tm62 && PL.weapons.wire) PL.weapons.ozm = { mag: 3, res: 0 }; return r; };
  const g = wName; wName = function (s) { if (s !== 'ozm' && s !== 'tm62') return g(s); const n = s === 'ozm' ? tr(PL.side === 'muj' ? 'w_ozmM' : 'w_ozm') : g(s); return PL.weapons.ozm ? n + ' ⇄' : n; };
  const h = playerKey; playerKey = function (c) { if (c === 'Digit4' && PL.weapons && PL.weapons.ozm && PL.weapons.tm62 && PL.w === WSLOT[3]) WSLOT[3] = PL.w === 'tm62' ? 'ozm' : 'tm62'; return h(c); }; }
function smLay(x, z) { if (MP.client) smNet(['sm', 0, 'oz', PL.side, +x.toFixed(2), +z.toFixed(2)]); else smPut('oz', x, z, PL.side, PL.body); }
{ const f = nearestUse; nearestUse = function () {   // an enemy's mine at your feet can be cleared
  const b = f(), p = PL.body && PL.body.pos; if (!p || !SMN.L.length || PL.veh || b && b.kind === 'trap') return b; let m = null, bd = 1.9; for (const q of SMN.L) if (q.side !== PL.side && !(q.fall > 0)) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; m = q; } }
  return m ? { kind: 'mission', d: bd, time: 2.5, label: tr('clear'), done: () => { if (!SMN.L.includes(m)) return; if (m.mir) smNet(['sm', m.id]); smGone(m); HUD.msg(tr('trapCleared')); } } : b;
}; }
function smEvent(c, e) {   // news from the other computer
  if (c) { if (!e[1] && e[2] === 'oz') { const a = netAvatarOf(c); if (a) smPut('oz', +e[4], +e[5], a.side, a); } else { const m = SMN.L.find(m => m.id === e[1]); if (m) smGone(m); } return; }
  const m = SMN.L.find(m => m.id === e[1]); if (typeof e[2] === 'string') { if (!m && SM_K[e[2]]) smPut(e[2], +e[4], +e[5], e[3], null, { id: e[1] }); } else if (m) { SMN.L.splice(SMN.L.indexOf(m), 1); if (e[2] === 1) smJump(m, null); else scene.remove(m.g); }
}
// ---- a garrison has a couple of its own in front of the point; the next owner takes them up ----
{ const f = tpSpots; tpSpots = function (p, side) {
  const L = f(p, side); for (const m of [...SMN.L]) if (m.pt === p) smGone(m); if (MISSION.def.tut) return L;
  const w = sapYaw(p, side), fx = -Math.sin(w), fz = -Math.cos(w);
  for (let i = 0, n = 0; i < 20 && n < 2; i++) { const a = p.r + rand(8, 30), b = rand(-1, 1) * p.r, x = p.x + fx * a - fz * b, z = p.z + fz * a + fx * b; if (Math.abs(x - roadX(z)) < 7 || !tpDry(x, z) || PL.body && Math.hypot(PL.body.pos.x - x, PL.body.pos.z - z) < 25) continue; smPut('oz', x, z, side, null, { pt: p }); n++; } return L;
}; }
Object.assign(STR.ru, { w_ozm: 'мина ОЗМ-72 «лягушка»', w_ozmM: 'мина M16 «лягушка»', ozmPlaced: 'Мина-лягушка поставлена' });
Object.assign(STR.uk, { w_ozm: 'міна ОЗМ-72 «жаба»', w_ozmM: 'міна M16 «жаба»', ozmPlaced: 'Міну-жабу встановлено' });
Object.assign(STR.en, { w_ozm: 'OZM-72 "frog" mine', w_ozmM: 'M16 "frog" mine', ozmPlaced: 'The bounding mine is set' });

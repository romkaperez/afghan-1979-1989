'use strict';
// ======================= UNDER FIRE: PINNED DOWN =======================
// Bullets that crack past a soldier and shells that burst beside him wear him down (u.sup, 0..1). First he shoots hastily and wide, then he throws himself
// flat, does not go on and only now and then lets off a burst without aiming. He shouts, and the men beside him turn on whoever holds him down.
// Left in peace he comes round in a few seconds. rayUnits (combat.js) says whom a bullet passed: PIN.b is the bullet on its way.
const PIN = { b: null, R: 2.4, lie: 0.62, up: 0.3, fall: 0.16, hold: 0.9, K: { ak: 0.12, akm: 0.13, svd: 0.2, bur: 0.18, pkm: 0.2, hmg: 0.26, kpvt: 0.3, zu: 0.3, yakb: 0.2, gsh30: 0.3, gsh23: 0.3, b12: 0.05, b23: 0.06 } };
const pinMan = u => u.kind === 'man' && u.alive && u.ai && !u.isPlayer && !u.player && !u.remote && !u.mirror && !u.inVeh && !u.chute;
function pinAdd(u, k, by) { if (!pinMan(u)) return; u.sup = Math.min(1, (u.sup || 0) + k * (u.role === 'storm' ? 0.75 : 1)); u.supT = GAME.t; if (by && by.alive) u.supBy = by; }
function pinNear(u, d) { const b = PIN.b, s = b.sh; if (!s || s === u || s.side === u.side) return; pinAdd(u, (PIN.K[b.cal] || 0.12) * (1 - d / PIN.R * 0.7), s); }
const pinK = u => 1 + 2.4 * (u.sup || 0);   // how much wider he shoots
{ const f = bulStep; bulStep = function (b, dt) { PIN.b = b; try { return f(b, dt); } finally { PIN.b = null; } }; }
{ const f = blast; blast = function (p, size, radius, dmg, from, ...a) {
  const x = p.x, y = p.y, z = p.z, r = f(p, size, radius, dmg, from, ...a), R = Math.min(60, 7 + size * 5); if (!(dmg > 20)) return r;
  for (const u of UNITS) if (u.kind === 'man' && u.alive) { const d = Math.hypot(u.pos.x - x, u.pos.y - y, u.pos.z - z); if (d < R) pinAdd(u, 0.75 * (1 - d / R), from && from.side !== u.side ? from : null); } return r;
}; }
// he may lie down here: in the open, not at a window, in a gun pit or in the water
const pinFlat = u => !u.cw && !u.swim && !u.ai.stand && !u.ai.sap && !u.ai.sh && !u.carry && !u.cyJ && !u.mjob && !u.kb && !(u.bnF > 0) && !u.dw;
function pinHelp(u) {   // the men near him see to whoever it is
  const T = u.supBy; if (!T || !T.alive) return; let n = 0;
  for (const m of UNITS) { if (m === u || m.side !== u.side || !pinMan(m) || m.pinD || m.weapon === 'stinger' || m.pos.distanceToSquared(u.pos) > 2500) continue; const A = m.ai; if (A.target && A.target.alive && Math.random() < 0.6) continue; if (!losClear(unitEye(m, V3()), unitCenter(T, _v3))) { A.alert = Math.max(A.alert || 0, 3); continue; } A.target = T; A.lostT = 0; A.lastSeen = unitCenter(T, V3()).clone(); if (++n >= 3) break; }
}
{ const f = updateMan; updateMan = function (u, dt) {
  const s = u.sup; if (!(s > 0) && !u.pinP && !(u.m && u.m.pr > 0)) return f(u, dt);
  if (!pinMan(u)) { u.sup = 0; u.pinD = false; pinUp(u); return f(u, dt); }
  const A = u.ai; if (GAME.t - u.supT > PIN.hold) u.sup = Math.max(0, s - dt * PIN.fall);
  const was = u.pinD, low = u.pinD = s > PIN.lie || was && s > PIN.up;
  if (low && !was) { u.pinB = rand(1.2, 2.6); if (typeof ylSay === 'function') ylSay(u, 'near', rand(0.1, 0.5)); pinHelp(u); if (u.cw) { u.cw.duck = Math.max(u.cw.duck || 0, rand(2, 3.5)); } }
  const t0 = A.t;
  if (low) { if ((u.pinB -= dt) > 0) { A.cool = Math.max(A.cool, 0.15); A.rpgT = Math.max(A.rpgT, 0.4); } else if (u.pinB < -0.6) u.pinB = rand(1.4, 3.4); A.alert = Math.max(A.alert || 0, 0.5); A.nt = Math.max(A.nt || 0, 1); }
  f(u, dt); if (!u.alive) { pinUp(u, true); return; }
  const flat = low && pinFlat(u); if (flat) { u.prone = u.pinP = true; u.spd = 0; u.vel.set(0, 0, 0); } else if (u.pinP) { u.prone = u.pinP = false; }
  pinPose(u, dt, flat);
}; }
{ const f = walkTo; walkTo = function (u, x, z, v, dt) { if (u.pinP && u.pinD) { u.spd = 0; return false; } return f(u, x, z, v, dt); }; }
function pinUp(u, dead) { if (u.pinP) { u.pinP = false; u.prone = false; } const m = u.m; if (m && m.pr > 0) { m.pr = 0; if (!dead && m.body && !m.dP) { m.body.rotation.set(0, 0, 0); m.body.position.set(0, 0, 0); } } }
// flat on his belly, the weapon in front of him, his head up; the body lies along the slope
const _pinG = (x, z, y) => { const h = groundH(x, z); return Math.abs(h - y) < 1.2 ? h : y; };
function pinPose(u, dt, on) {
  const m = u.m; if (!m || !m.body || !m.legs || m.dP || m.swam) return; const p = m.pr = clamp((m.pr || 0) + (on ? dt * 2.6 : -dt * 1.7), 0, 1); if (!p) { if (m.prS) { m.prS = false; m.body.rotation.set(0, 0, 0); m.body.position.set(0, 0, 0); m.torso.rotation.x = 0; for (const l of m.legs) { l.th.rotation.set(0, 0, 0); l.kn.rotation.set(0, 0, 0); } } return; }
  if (camera.position.distanceToSquared(u.pos) > 260 * 260) return; m.prS = true; const k = p * p * (3 - 2 * p), a = m.root.rotation.y, fx = -Math.sin(a), fz = -Math.cos(a), P = u.pos;
  const h0 = _pinG(P.x - fx * 0.8, P.z - fz * 0.8, P.y), h1 = _pinG(P.x + fx * 0.8, P.z + fz * 0.8, P.y), sl = clamp(Math.atan2(h1 - h0, 1.6), -0.6, 0.6);
  m.body.rotation.x = (-Math.PI / 2 + sl) * k; m.body.position.set(0, (0.15 + (h0 - P.y)) * k, 0.82 * k); m.hip.position.y = lerp(m.hip.position.y, 0.95, k); m.torso.rotation.x = lerp(m.torso.rotation.x, 0.16, k);
  m.legs.forEach((l, i) => { const s = i ? 1 : -1; l.th.rotation.x *= 1 - k; l.kn.rotation.x *= 1 - k; l.th.rotation.z = s * 0.2 * k; });
  const G = m.gun, ap = clamp((u.pitch || 0) - sl, -0.25, 0.4) + Math.PI / 2 - 0.16, y = 0.55 + Math.sin(ap) * 0.36; if (!G.visible) return;
  G.position.set(0.1, lerp(G.position.y, y, k), lerp(G.position.z, -Math.cos(ap) * 0.36 - 0.1, k)); G.rotation.set(lerp(G.rotation.x, ap, k), lerp(G.rotation.y, 0, k), 0); G.updateMatrix(); const rpg = G.userData.rpg; armTo(m.arms[1], 0.25, G, 0, -0.1, rpg ? -0.1 : 0.14, 1); armTo(m.arms[0], -0.25, G, 0, -0.045, rpg ? -0.27 : -0.13, -1);
  m.head.rotation.x = lerp(m.head.rotation.x, 1.05, k);
}

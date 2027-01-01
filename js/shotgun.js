'use strict';
// ======================= SHOTGUNS =======================
// A shot is a handful of lead balls: fireBullet (combat.js) lets CAL[cal].pel of them fly at once in a cone. They slow down quickly and a ball hits
// with what speed it has left, so close up nobody stands and past fifty metres it only stings. The balls that reach one man in the same moment are one
// hit. The magazine is a tube: shells go in one at a time (WSPEC .one), and a pull of the trigger breaks the loading off. The fore-end is pumped after
// every shot. Kinds: the Soviet KS-23 carbine and the Remington 870 (WSPEC in player.js); a soldier's weapon 'sg' (units.js, BR_MIX, INF_MIX).
const SGU = { S: [], k: 1, t: 9, ins: 0, cases: [], ci: 0, kind: { sov: 'ks23', muj: 'r870' }, far: 62 };
const sguOn = () => PL.w === 'pri' && PL.weapons.pri && priSpec().one;
const sguBell = () => { let s = 0; for (let i = 0; i < 4; i++) s += Math.random() - 0.5; return s * 1.73; };   // about one in spread, the middle likeliest

// ---- the balls ----
function sguFire(o, dir, cal, sh, spread) {
  const C = CAL[cal], d = dir.clone().normalize(), shot = { m: new Map(), sh, on: false }; if (spread) { d.x += rand(-1, 1) * spread; d.y += rand(-1, 1) * spread; d.z += rand(-1, 1) * spread; d.normalize(); }
  for (let i = 0; i < C.pel; i++) { const q = d.clone(); q.x += sguBell() * C.cone; q.y += sguBell() * C.cone; q.z += sguBell() * C.cone; const b = bulPut(o, q.normalize(), cal, sh); b.sgu = shot; if (i) b.crack = true; }
}
{ const f = bulletHit; bulletHit = function (b, r, pr, end, D) {
  if (!b.sgu) return f(b, r, pr, end, D); const C = b.C, k = Math.min(1, b.v.length() / C.sp) ** 2;
  if (pr || r.type !== 'unit' || r.u.kind !== 'man') { b.C = { ...C, dmg: C.dmg * k }; return f(b, r, pr, end, D); }
  const s = b.sgu; let h = s.m.get(r.u); if (!h) s.m.set(r.u, h = { n: 0, sum: 0, p: {}, D }); h.n++; h.sum += C.dmg * k * rand(0.85, 1.15) * (r.part === 'head' ? 2.6 : 1); h.p[r.part] = (h.p[r.part] || 0) + 1; if (h.n < 4) impactFx(end, 'flesh', D.clone().negate());
  if (!s.on) { s.on = true; SGU.S.push(s); }
}; }
function sguFlush() {
  for (const s of SGU.S.splice(0)) {
    s.on = false; for (const [u, h] of s.m) { const part = Object.keys(h.p).sort((a, b) => h.p[b] - h.p[a])[0]; damage(u, h.sum / (part === 'head' ? 2.6 : 1), 'bullet', s.sh, part === 'undefined' ? undefined : part, h.D); if (s.sh && (s.sh.isPlayer || s.sh.player)) HUD.hitMark(u.alive ? 1 : 2); }
    s.m.clear();
  }
}
{ const f = updateBullets; updateBullets = function (dt) { f(dt); if (SGU.S.length) sguFlush(); }; }

// ---- sounds: the pump and a shell pushed into the tube ----
SND.pump = function (pos) { const s = spot(pos, 0.75, 90); if (!s) return; for (const [t, f] of [[0, 1500], [0.17, 2300]]) { burst(s.n, s.t + t, 'bandpass', f, 2.2, 0.07, 0.75, 0.001); burst(s.n, s.t + t + 0.012, 'bandpass', f * 2.1, 4, 0.04, 0.35, 0.001); tone(s.n, s.t + t, 'triangle', f * 0.28, f * 0.16, 0.05, 0.3, 0.001); } burst(s.n, s.t + 0.05, 'highpass', 3200, 0.7, 0.1, 0.07, 0.03); };
SND.shell = function () { if (!AU.ctx) return; const t = anow(); burst(AU.master, t, 'bandpass', 1300, 2, 0.09, 0.16, 0.03); burst(AU.master, t + 0.13, 'bandpass', 2700, 3.5, 0.035, 0.34, 0.001); tone(AU.master, t + 0.13, 'triangle', 420, 240, 0.04, 0.12, 0.001); };
{ const f = SND.reload; SND.reload = function (...a) { if (!sguOn() || PL.veh) return f.apply(SND, a); }; }   // it clicks with every shell instead

// ---- the player: one shell after another ----
{ const f = reload; reload = function () { const a = PL.reloadT; f(); if (PL.reloadT > a && sguOn()) { SGU.k = PL.reloadT / priSpec().rel; SGU.T = PL.reloadT; SGU.ins = 0; } }; }
{ const f = finishReload; finishReload = function () {
  if (!sguOn()) return f(); const W = PL.weapons.pri, full = priSpec().mag; if (W.res > 0 && W.mag < full) { W.mag++; W.res--; }
  if (W.res > 0 && W.mag < full) { PL.reloadT = SGU.T = priSpec().rel * SGU.k; SGU.ins = 0; } else { PL.fireT = Math.max(PL.fireT, 0.35); sguPump(0); }
}; }
function sguPump(wait) { SGU.t = -wait; SGU.snd = false; SGU.ej = wait > 0; }
function sguCase(kind) {   // the empty shell flies out to the right and lies there for a while
  if (!SGU.cases.length || !SGU.cases[0].g.parent) { SGU.cases = Array.from({ length: 8 }, () => { const g = new THREE.Group(); part(g, CYL(0.0105, 0.0105, 0.045, 10), smat(0x9a2018, 0.6), 0, 0.009, 0); part(g, CYL(0.0112, 0.0116, 0.016, 10), smat(0xb08a3a, 0.35), 0, -0.021, 0); g.visible = false; scene.add(g); return { g, v: V3(), t: 99 }; }); }
  const c = SGU.cases[SGU.ci++ % 8], rx = Math.cos(PL.yaw), rz = -Math.sin(PL.yaw); c.g.scale.setScalar(kind === 'ks23' ? 1.25 : 1); c.g.position.copy(camera.position).add(_v1.set(rx * 0.16 - Math.sin(PL.yaw) * 0.35, -0.14, rz * 0.16 - Math.cos(PL.yaw) * 0.35)); c.v.set(rx * rand(1.6, 2.4), rand(1.2, 2), rz * rand(1.6, 2.4)).add(PL.body.vel); c.t = 0; c.y = PL.body.pos.y; c.g.visible = true; c.g.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
}
const sguK = (x, a, b) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
{ const f = updateOnFoot; updateOnFoot = function (dt, ...a) {
  const on = sguOn(), W = PL.weapons.pri;
  if (on && PL.reloadT > 0) { if (MOUSE.l && !PL.lHeld && W.mag > 0) { PL.reloadT = 0; PL.fireT = Math.max(PL.fireT, 0.12); SGU.hold = true; } else if (!SGU.ins && PL.reloadT < SGU.T * 0.45) { SGU.ins = 1; SND.shell(); } }
  if (SGU.hold) { if (!MOUSE.l || !on) SGU.hold = false; else if (PL.fireT - dt <= 0) { PL.lHeld = false; SGU.hold = false; } }
  const m0 = on ? W.mag : 0; f(dt, ...a); if (on && PL.lastShot === 0 && W.mag < m0) sguPump(0.2);
  for (const c of SGU.cases) if (c.t < 20) { c.t += dt; if (c.t >= 20) c.g.visible = false; else if (c.v) { const p = c.g.position, y = c.y + 0.012; if (p.y > y) { c.v.y -= 9.8 * dt; p.addScaledVector(c.v, dt); c.g.rotation.x += dt * 14; c.g.rotation.z += dt * 9; if (p.y <= y) { p.y = y; c.g.rotation.set(0, c.g.rotation.y, 1.571); } } } }
  const V = VIEW.pri; if (!V || !V.pump) return;
  SGU.t += dt; const t = SGU.t; if (on && t >= 0 && !SGU.snd) { SGU.snd = true; SND.pump(camera.position); if (SGU.ej) sguCase(priSpec().view); }
  const k = t < 0 || t > 0.36 ? 0 : t < 0.14 ? sguK(t, 0, 0.14) : 1 - sguK(t, 0.17, 0.34), R = on && PL.reloadT > 0 ? 1 : 0, L = SGU.low = lerp(SGU.low || 0, R, Math.min(1, dt * 9));
  V.pump.position.z = k * 0.085; V.w.position.set(-L * 0.05, L * 0.2, -L * 0.06); V.w.rotation.set(L * 0.85 + k * 0.02, L * 0.25, -L * 0.95 + k * 0.03);
  const q = R ? 1 - PL.reloadT / SGU.T : 0, c = q < 0.5 ? sguK(q, 0, 0.5) : 1 - sguK(q, 0.62, 1);   // down to the belt and back to the port with a shell
  V.hand.position.set(-0.05 * L * (1 - c), -L * (0.05 + 0.16 * (1 - c)), k * 0.085 + L * (V.port - V.lh + 0.02 * (1 - c))); V.round.visible = R > 0 && q < 0.56 && L > 0.5;
}; }

// ---- the guns, along -Z like the others (guns.js): P takes the fore-end that slides ----
function sguBuild(w, kind, side, P) {
  const ks = kind === 'ks23', S = gnMat(ks ? 0x343534 : 0x2a2b2c, 'metal', 0.36, 0.45), D = gnMat(0x1d1d1d, 'metal', 0.5, 0.3), L = gnMat(0x83857f, 'metal', 0.25, 0.6), W = gnMat(ks ? 0x6b3f1e : 0x59351c, 'wood', 0.4), BK = gnMat(0x050505, 'paint', 1);
  const cut = (p, t, m, x, b, h) => gnCut(w, p, t, m, x, b, h), box = (...a) => gnBox(w, ...a), T = (...a) => gnT(w, ...a), f = ks ? -0.67 : -0.72, r = ks ? 0.0165 : 0.0112, tr = ks ? 0.0165 : 0.0138, ty = 0.01 - r - tr - 0.001, te = ks ? f + 0.13 : f + 0.07;
  // the receiver, the port on the right with the bolt in it, the loading port below
  const hw = ks ? 0.022 : 0.0185; { const top = CYL(hw, hw, 0.29, 28); top.scale(1, 1, 1.05); part(w, top, S, 0, 0.0105, -0.045, Math.PI / 2); const back = new THREE.SphereGeometry(hw, 24, 12); back.scale(1, 1.05, 1.5); part(w, back, S, 0, 0.0105, 0.1); }
  cut([[0.13, -0.036], [0.13, 0.004], [0.11, 0.012], [-0.19, 0.012], [-0.195, 0.006], [-0.195, -0.04], [-0.17, -0.046], [0.09, -0.046]], ks ? 0.044 : 0.037, S, 0, 0.005);
  const hx = hw; box(0.003, 0.023, 0.085, BK, hx, 0.011, -0.075, 0.0008); box(0.003, 0.018, 0.07, L, hx + 0.0006, 0.011, -0.07, 0.0008); box(0.02, 0.003, 0.085, BK, 0, -0.0465, -0.07, 0.0008);
  for (const [y, z] of [[-0.03, 0.05], [-0.03, -0.03]]) gnPin(w, y, z, hx * 2 + 0.002, D, 0.0034); tubeX(w, 0.0045, hx * 2 + 0.008, D, 0, -0.036, 0.085, 10);
  // the barrel with its muzzle, the tube under it with a cap and a clamp
  T(r, f, -0.19, 0.01, S, 0, r + 0.0015, 20); T(r * 0.78, f - 0.0006, f + 0.002, 0.01, BK, 0, r * 0.78, 18); T(tr, te, -0.19, ty, S, 0, tr, 18); T(tr + 0.0022, te - 0.016, te + 0.012, ty, D, 0, tr + 0.0022, 18); for (let i = 0; i < 4; i++) T(tr + 0.003, te - 0.012 + i * 0.006, te - 0.0095 + i * 0.006, ty, S, 0, tr + 0.003, 18);
  box(0.016, 0.03, 0.02, S, 0, (0.01 + ty) / 2, te + 0.03); gnIron(w, -0.14, f + 0.045, 0.014, S, ks); box(0.013, 0.036, 0.022, S, 0, 0.046, -0.14);
  gnGuard(w, 0.0, 0.098, -0.046, S, 0.055);
  // the stock with its grip, the butt plate, the sling swivel
  cut([[0.12, -0.044], [0.13, 0.014], [0.18, 0.006], [0.24, -0.006], [0.3, -0.006], [0.49, -0.024], [0.498, -0.142], [0.478, -0.146], [0.3, -0.09], [0.21, -0.096], [0.165, -0.098], [0.14, -0.07]], 0.039, W, 0, 0.012);
  cut([[0.488, -0.022], [0.512, -0.026], [0.52, -0.144], [0.494, -0.148]], 0.039, gnMat(ks ? 0x3a1a12 : 0x171717, 'paint', 0.8), 0, 0.004); gnRope(w, [[-0.008, -0.118, 0.39], [0, -0.13, 0.395], [0.008, -0.118, 0.4]], 0.002, S); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const o = part(w, BOX(0.0012, 0.0016, 0.03), D, s * 0.0193, -0.045 - i * 0.006, 0.17 + i * 0.002); o.rotation.x = 0.7; }
  // the fore-end
  const g = P || w, z0 = ks ? -0.41 : -0.44, z1 = ks ? -0.25 : -0.27, R = tr + 0.0115, c = CYL(R, R, z1 - z0, 22); c.scale(1.06, 1, 0.92); part(g, c, W, 0, ty - 0.001, (z0 + z1) / 2, Math.PI / 2);
  for (let i = 0; i < 9; i++) { const q = CYL(R + 0.0012, R + 0.0012, 0.006, 22); q.scale(1.06, 1, 0.92); part(g, q, W, 0, ty - 0.001, lerp(z0 + 0.018, z1 - 0.018, i / 8), Math.PI / 2); } for (const s of [-1, 1]) gnBox(g, 0.003, 0.008, 0.11, L, s * (tr + 0.001), ty + 0.006, z1 + 0.03, 0.0008);
  return { f, lh: (z0 + z1) / 2, lw: R * 1.02, ly: ty - R * 0.92 };
}
{ const f = gnBuild; gnBuild = function (w, kind, side) { return kind === 'ks23' || kind === 'r870' ? sguBuild(w, kind, side) : f(w, kind, side); }; }
const sguSkin = side => gnMat(side === 'sov' ? 0x94684e : 0x80563c, 'skin', 0.85);   // darker than gnSkin: the open palm catches the sun while loading
{ const f = buildViewGun; buildViewGun = function (side, kind, sleeve = null) {
  if (kind !== 'ks23' && kind !== 'r870') return f(side, kind, sleeve);
  const g = new THREE.Group(), w = grp(g), pump = new THREE.Group(), hand = new THREE.Group(), round = new THREE.Group(), q = sguBuild(w, kind, side, pump); gnArms(w, [0, -0.046, 0.14], null, gnSleeve(side, sleeve), sguSkin(side)); gnArms(hand, null, [0, q.ly, q.lh, q.lw], gnSleeve(side, sleeve), sguSkin(side));
  const k = kind === 'ks23' ? 1.25 : 1; part(round, CYL(0.0105 * k, 0.0105 * k, 0.05 * k, 12), smat(0x9a2018, 0.6), 0, 0, 0, Math.PI / 2); part(round, CYL(0.0115 * k, 0.0115 * k, 0.014 * k, 12), smat(0xb08a3a, 0.35), 0, 0, 0.03 * k, Math.PI / 2); round.position.set(0.004, q.ly + 0.024, q.lh - 0.045);
  bake(w); bake(pump); bake(hand); bake(round); round.visible = false; hand.add(round); w.add(pump, hand); SGU.t = 9; SGU.low = 0;
  return { g, w, pump, hand, round, lh: q.lh, port: -0.06, muz: mark(w, 'muzzle', 0, 0.01, q.f - 0.03) };
}; }
{ const f = manMore; manMore = function (o) { if (o.weapon === 'sg' && o.gun) { for (const c of [...o.gun.children]) if (c.isMesh) o.gun.remove(c); sguBuild(o.gun, SGU.kind[o.side] || 'r870', o.side); } f(o); }; }

// ---- a soldier with a shotgun ----
function sguMan(u, T, tc, eye, d) {
  const A = u.ai; if (A.cool > 0 || d > SGU.far) return; A.sgN = (A.sgN ?? (u.side === 'sov' ? 4 : 7)) - 1; if (A.sgN <= 0) { A.sgN = u.side === 'sov' ? 4 : 7; A.cool = rand(3.2, 4.6); } else A.cool = rand(1.1, 1.8);
  const cal = CAL_OF_SG[u.side] || 'b12', dir = V3().copy(tc).sub(eye).normalize(), o = eye.clone().addScaledVector(dir, 0.7);
  fireBullet(o, dir, cal, u, (0.016 + (u.spd > 0.5 ? 0.02 : 0) + (T.isPlayer ? 0.014 : 0)) / DIFF.acc); muzzleFx(o, dir); SND.shot(o, 'sg'); if (camera.position.distanceToSquared(o) < 1600) setTimeout(() => u.alive && SND.pump(u.pos), 380);
}
const CAL_OF_SG = { sov: 'b23', muj: 'b12' };

'use strict';
// ======================= Kh-101, Kh-102 AND THE NUCLEAR AGM-86B =======================
// Long, flat-bellied cruise missiles of the Tu-160. The laser gives them the target (a machine, a base or a point); if it is lost they
// fly on low by themselves, and the seeker follows the machine they were locked on over the last kilometre and a half. The Kh-102 is the same missile with a nuclear
// warhead: only in the nuclear escalation, each takes one ready charge of its side, and a missile shot down does not go off.
// It is a load of the player's own Tu-160 and a call (N, then 6); the computer's side uses it for half of its strikes.
// The mujahideen have the same with a B-52 and the AGM-86B.
const CX = { min: 1500, back: 9500, fire: 5500, alt: 1000, aims: [], type: { sov: 'x102', muj: 'a86n' } };
const cxNuke = t => t === 'x102' || t === 'a86n', cxName = side => tr(side === 'muj' ? 'cxNm' : 'cxNs'), cxText = (k, side) => tr(k).replace('#', cxName(side)).replace('@', tr(side === 'muj' ? 'cxPm' : 'cxPs'));
function cxMesh(nuke) {
  const g = new THREE.Group(), m = smat(0x7f868a, 0.7), d = smat(0x4b5054, 0.7), k = smat(0x2a2c2e, 0.6);
  const body = hullGeo(-3.7, 7.4, t => { const n = clamp(t / 0.17, 0, 1), e = Math.sqrt(1 - (1 - n) ** 2), q = clamp((t - 0.76) / 0.24, 0, 1); return [Math.max(0.02, 0.37 * e * (1 - 0.55 * q * q)), Math.max(0.02, 0.33 * e ** 1.2 * (1 - 0.6 * q * q)), -0.05 * (1 - n) + 0.06 * q]; }, 26, 24);
  part(g, body, m);
  part(g, BOX(0.5, 0.04, 5.2), d, 0, -0.325, 0.1);                                     // the flat belly
  for (const s of [-1, 1]) { part(g, wingGeo([[0, -0.3], [s * 2.15, 0.0], [s * 2.15, 0.36], [0, 0.36]], 0.05), m, 0, 0.06, 0); part(g, wingGeo([[0, 2.75], [s * 0.85, 3.05], [s * 0.85, 3.4], [0, 3.45]], 0.04), m, 0, 0.06, 0); }
  part(g, finGeo([[0, 2.7], [0.85, 3.05], [0.85, 3.4], [0, 3.45]], 0.04), m, 0, 0.1, 0);
  tubeZ(g, 0.17, 1.15, d, 0, -0.55, 2.4, 14); tubeZ(g, 0.13, 0.04, k, 0, -0.55, 1.81, 14); tubeZ(g, 0.12, 0.08, k, 0, -0.55, 3.0, 14); part(g, BOX(0.08, 0.2, 0.6), d, 0, -0.35, 2.4);   // the engine hangs out under the tail
  part(g, new THREE.SphereGeometry(0.09, 10, 8), k, 0, -0.27, -3.05);                  // the window of the seeker
  if (nuke) for (const [z, c] of [[-2.0, 0xd8b52c], [-1.8, 0xa8281e]]) part(g, hullGeo(z, 0.12, () => [0.385, 0.345, 0], 26, 2), smat(c, 0.6));
  return bake(g);
}
// AGM-86B: a pointed nose, swept wings, the intake of the engine on its back, the fin folded up
function a86Mesh() {
  const g = new THREE.Group(), m = smat(0xa3a69e, 0.7), d = smat(0x5c615a, 0.7), k = smat(0x2a2c2e, 0.6);
  part(g, hullGeo(-3.15, 6.3, t => { const n = clamp(t / 0.3, 0, 1), e = Math.sqrt(1 - (1 - n) ** 2), q = clamp((t - 0.72) / 0.28, 0, 1); return [Math.max(0.02, 0.31 * e * (1 - 0.5 * q * q)), Math.max(0.02, 0.33 * e * (1 - 0.5 * q * q)), -0.1 * (1 - n)]; }, 26, 24), m);
  for (const s of [-1, 1]) { part(g, wingGeo([[0, -0.5], [s * 1.8, 0.45], [s * 1.8, 0.8], [0, 0.1]], 0.05), m, 0, -0.18, 0); part(g, wingGeo([[0, 2.2], [s * 0.75, 2.6], [s * 0.75, 2.95], [0, 2.9]], 0.04), m, 0, 0.02, 0); }
  part(g, finGeo([[0, 2.15], [0.8, 2.6], [0.8, 2.95], [0, 2.9]], 0.04), m, 0, 0.12, 0);
  part(g, BOX(0.26, 0.2, 0.9), d, 0, 0.36, 1.35); part(g, BOX(0.2, 0.14, 0.03), k, 0, 0.37, 0.89); tubeZ(g, 0.13, 0.1, k, 0, 0, 3.16, 14);
  for (const [z, c] of [[-1.35, 0xd8b52c], [-1.15, 0xa8281e]]) part(g, hullGeo(z, 0.1, () => [0.325, 0.345, 0], 26, 2), smat(c, 0.6));
  return bake(g);
}
PSPEC.x101 = { v: 250, g: 0, size: 11, r: 50, dmg: 3200, kind: 'blast', life: 150, trail: 1, guided: 'cruise', auto: 1, mesh: () => cxMesh(false) };
PSPEC.x102 = { v: 250, g: 0, size: 6, r: 25, dmg: 400, kind: 'blast', life: 150, trail: 1, guided: 'cruise', auto: 1, nuke: 1, mesh: () => cxMesh(true) };
PSPEC.a86n = Object.assign({}, PSPEC.x102, { mesh: a86Mesh }); PHP.a86n = 260;
PHP.x101 = 220; PHP.x102 = 260;

// ---- the loads ----
ARMS.tu160.splice(1, 0, BA_('Крылатые ракеты Х-101 ×12 — лазер по технике и базам, дальше летят сами (G)', 'Крилаті ракети Х-101 ×12 — лазер по техніці та базах, далі летять самі (G)', 'Kh-101 cruise missiles ×12 — laser on machines and bases, then on their own (G)', { id: 'x101', c: 12, ck: 'x101' }));
const CX_LOAD = BA_('☢ Ядерные ракеты Х-102 ×4 — пуск только при готовом заряде (G)', '☢ Ядерні ракети Х-102 ×4 — пуск лише за готового заряду (G)', '☢ Kh-102 nuclear missiles ×4 — launch only when a warhead is ready (G)', { id: 'x102', c: 4, ck: 'x102' });
const CX_LOADM = BA_('☢ Ядерные ракеты AGM-86B ×4 — пуск только при готовом заряде (G)', '☢ Ядерні ракети AGM-86B ×4 — пуск лише за готового заряду (G)', '☢ AGM-86B nuclear missiles ×4 — launch only when a warhead is ready (G)', { id: 'a86n', c: 4, ck: 'a86n' });
const _cxArms = nkArms;
nkArms = function (on) { _cxArms(on); for (const [l, A] of [[ARMS.tu160, CX_LOAD], [ARMS.b52, CX_LOADM]]) { const i = l.indexOf(A); if (on && i < 0) l.push(A); else if (!on && i >= 0) l.splice(i, 1); } };
const _cxApply = applyArm;
applyArm = function (u, id) { const A = _cxApply(u, id); u.cmK = A && A.ck || null; return A; };

// ---- a launch by a player ----
const _cxFire = airFire;
airFire = function (u, what, aimP, target = null) {   // false: refused
  if (what === 'cm' && cxNuke(u.cmK) && u.ammoC > 0 && u.mgT <= 0 && !u.bayQ) {
    const K = MISSION && MISSION.nk; if (!K || K.ch[u.side] < 1) { HUD.msg(tr('nkNone')); return false; }
    if (u.onGear) { HUD.msg(tr('nkHome')); return false; }
    if (aimP && Math.hypot(aimP.x - u.pos.x, aimP.z - u.pos.z) < CX.min) { HUD.msg(tr('stClose').replace('%', CX.min)); return false; }
  }
  return _cxFire(u, what, aimP, target);
};
const _cxLaunch = launch;
launch = function (type, o, v, owner, target = null) {
  const p = _cxLaunch(type, o, v, owner, target), K = cxNuke(type) && MISSION && MISSION.nk;
  if (K && owner && (owner.player || owner.remote)) {
    K.ch[owner.side] = Math.max(0, K.ch[owner.side] - 1);
    if (!MP.client) K.inc.push({ x: o.x, z: o.z, side: owner.side, t: 30, u: null, p, b: p.pos, cm: 2, say: 1 });   // where it goes is known a moment later
  }
  return p;
};
// a guest's missile: the host learns from him where it goes
function cxAim(side, x, z) { const q = MISSION && MISSION.nk && MISSION.nk.inc.find(q => q.cm === 2 && q.side === side && q.p && q.p.rep && q.aim); if (q && !CX.aims.length) q.aim = { x, z }; else CX.aims.push({ side, x, z }); }   // again when he steers it elsewhere
function cxTick() {
  const K = MISSION && MISSION.nk;
  for (const p of PROJ) if (p.S.auto && p.aim) {
    if (p.lase && p.lase.u) p.seekU = p.lase.u;
    const u = p.seekU; if (u && (!u.alive || u.inVeh)) p.seekU = null;
    if (p.seekU) { const d = p.pos.distanceTo(u.pos); if (d < CX.min) { p.lase = null;   // from here on the seeker sees it itself
       p.aim.copy(u.pos); if (u.vel && u.kind === 'veh') p.aim.addScaledVector(u.vel, Math.min(3, d / 250)); p.aim.y = Math.max(heightAt(p.aim.x, p.aim.z), u.pos.y); } }
    if (MP.client && cxNuke(p.type) && !p.rep && p.owner && p.owner.player && (!p.cxS || GAME.t - p.cxT > 1 && Math.hypot(p.cxS.x - p.aim.x, p.cxS.z - p.aim.z) > 100)) { p.cxS = V3().copy(p.aim); p.cxT = GAME.t; if (netLive()) NET.ev.push(['nx', p.owner.side, r2(p.aim.x), r2(p.aim.z)]); }
  }
  if (!K || MP.client) return;
  for (const q of K.inc) if (q.cm === 2) {
    let a = q.p.aim || q.aim; if (!a) { const i = CX.aims.findIndex(e => e.side === q.side); if (i >= 0) a = q.aim = CX.aims.splice(i, 1)[0]; }
    if (!a) continue; q.x = a.x; q.z = a.z; q.t = Math.hypot(a.x - q.p.pos.x, a.z - q.p.pos.z) / 250;
    if (q.say) { q.say = 0; nkSay(q.ty ? 'gup' : 'cup', q.side, q.x, q.z); }
  }
}
const _cxProj = updateProjectiles;
updateProjectiles = function (dt) { cxTick(); _cxProj(dt); };

// ---- a call: one Tu-160 lets the missile go far from the target and turns away ----
function cxCall(x, z, side, from) {
  const K = MISSION.nk; if (K.ch[side] < 1) return null; K.ch[side]--;
  const p = V3(x, heightAt(x, z), z), a = strikeHeading(p, 1), sx = x + Math.sin(a) * CX.back, sz = z + Math.cos(a) * CX.back, u = addVeh(nkPlane(side), side, sx, sz, a, { alt: 0, crew: true });
  u.pos.y = Math.max(p.y + CX.alt, heightAt(sx, sz) + 400); u.speed = NK.spd; u.hp = u.maxHp = NK.hp; u.ammoB = 0; u.ammoC = 1; u.cmK = CX.type[side]; u.nkBy = from || null;
  Object.assign(u.ai, { alt: CX.alt, strike: p, big: 5, dropT: 0, load: 1 });
  const q = u.nk = { x, z, side, t: (CX.back - CX.fire) / NK.spd + CX.fire / 250, u, p: null, b: u.pos, cm: 1 }; K.inc.push(q); nkSay('cgo', side, x, z); return q;
}
const _cxBig = bigStrike;
bigStrike = function (u, dt, tp, alt) {
  if (u.ai.big !== 5) return _cxBig(u, dt, tp, alt);
  const A = u.ai, q = u.nk, d = Math.hypot(tp.x - u.pos.x, tp.z - u.pos.z); airMove(u, dt, V3(tp.x, tp.y + alt, tp.z), NK.spd, 0.5);
  if (q) q.t = Math.max(0, d - CX.fire) / Math.max(60, u.speed) + Math.min(d, CX.fire) / 250;
  if (d < CX.fire + 700) u.bayT = 1.6;
  if (d < CX.fire && u.ammoC > 0) {
    u.ammoC = 0; const p = launch(u.cmK, V3(0, -3.2, 0).applyEuler(u.root.rotation).add(u.pos), V3().copy(u.vel).multiplyScalar(0.9).add(V3(0, -4, 0)), u); p.aim = V3().copy(tp);
    if (q) { q.p = p; q.b = p.pos; q.cm = 2; nkSay('cup', u.side, tp.x, tp.z); } u.nk = null;
  }
  if (u.ammoC <= 0) { A.done = true; A.away = V3(u.pos.x + Math.cos(u.yaw) * 6000, 0, u.pos.z - Math.sin(u.yaw) * 6000); }
};
const _cxHeavy = callHeavy;
callHeavy = function (p, side, kind, by = null) {
  if (kind === 5 && !(MP.client && netLive())) { if (MISSION && MISSION.nk) cxCall(p.x, p.z, side, by); return; }
  const u = _cxHeavy(p, side, kind, by); if (u && kind === 1 && side !== 'muj') u.cmK = 'x101'; return u;
};
const _cxNk = nkLaunch;   // the computer's side: a bomb or a missile
nkLaunch = function (x, z, side, from) { return !from && Math.random() < 0.5 ? cxCall(x, z, side, null) : _cxNk(x, z, side, from); };
const _cxSay = nkSay;
nkSay = function (code, side, x, z) {
  _cxSay(code, side, x, z); if (code !== 'cgo' && code !== 'cup' || !MISSION || !MISSION.nk) return;
  const mine = side === PL.side, me = nkMe(); HUD.radio(cxText(code === 'cgo' ? mine ? 'cxOur' : 'cxTheir' : mine ? 'cxUpO' : 'cxUpT', side).replace('%', nkPoint(x, z)));
  if (!mine) nkSiren(); if (Math.hypot(x - me.x, z - me.z) < NK.R + 400) HUD.warn(tr('nkWarn'));
};

// ---- N, then 6 ----
STRIKE.min[5] = NK.min;
const cxCan = () => !!(MISSION && MISSION.nk && (PL.side === 'sov' || PL.side === 'muj'));
const _cxDraw = strikeDraw;
strikeDraw = function () {
  _cxDraw(); if (!cxCan()) return; const h = strikeBox.innerHTML, i = h.lastIndexOf('<br><small>'), ok = MISSION.nk.ch[PL.side] > 0;
  strikeBox.innerHTML = h.slice(0, i) + `<br><b style="color:#f2c94c">6</b> — <span style="${ok ? 'color:#ffb060' : 'opacity:.6'}">☢ ${cxText(ok ? 'st5' : 'st5no', PL.side)}</span>` + h.slice(i);
};
const _cxKey = playerKey;
playerKey = function (code) {
  if (code === 'Digit6' && STRIKE.open && GAME.state === 'play' && PL.body && PL.body.alive && cxCan()) {
    SND.click(); if (MISSION.nk.ch[PL.side] < 1) { STRIKE.t = 8; HUD.msg(tr('nkNone')); return; }
    strikeShow(false); PL.strike = 5; if (PL.veh) { PL.callMap = null; _strikeKey('KeyN'); } else if (strikeSees()) callBomb(); else strikeMap(); return;
  }
  return _cxKey(code);
};
const _cxBomb = callBomb;
callBomb = function (mp) {
  if (PL.strike !== 5) return _cxBomb(mp); if (!cxCan()) { PL.strike = 0; return; }
  if (MISSION.nk.ch[PL.side] < 1) { HUD.msg(tr('nkNone')); return; }
  let p = mp; if (!p) { const d = V3(0, 0, -1).applyEuler(camera.rotation), r = castRay(camera.position, d, 2500, PL.body); if (!r) { HUD.msg(tr('airNoPoint')); return; } p = V3().copy(camera.position).addScaledVector(d, r.t); }
  if (Math.hypot(p.x - nkMe().x, p.z - nkMe().z) < NK.min) { HUD.msg(tr('stClose').replace('%', NK.min)); return; }
  callHeavy(p, PL.side, 5, PL.body);
};
const _cxClear = clearWorld; clearWorld = function () { CX.aims.length = 0; _cxClear(); };

// ======================= TEXT =======================
Object.assign(NUKE_STR.ru, { cm_x101: 'Х-101', cm_x102: '☢ Х-102', cm_a86n: '☢ AGM-86B', cxNs: 'Х-102', cxNm: 'AGM-86B', cxPs: 'Ту-160', cxPm: 'B-52', cxM: 'РАКЕТА', cxGo: 'Захват: ракета идёт за целью, дальше доведёт себя сама', st5: '@ с ядерной ракетой # (пуск за 5 км)', st5no: '#: заряд не готов',
  lzField: 'Аэродром', lzBase: 'База', lzUnit: 'Захват', lzLock: 'Лазер держит цель: %',
  cxOur: 'Пуск разрешён! @ с ядерной ракетой # выходит на рубеж. Цель у точки %, всем отойти на 700 метров!', cxTheir: 'Ядерная тревога! @ с ракетой #, цель у точки %. Сбейте его до пуска!', cxUpO: '# пошла к точке %! Все в укрытие!', cxUpT: 'Пуск # по точке %! Сбейте ракету или в укрытие!' });
Object.assign(NUKE_STR.uk, { cm_x101: 'Х-101', cm_x102: '☢ Х-102', cm_a86n: '☢ AGM-86B', cxNs: 'Х-102', cxNm: 'AGM-86B', cxPs: 'Ту-160', cxPm: 'B-52', cxM: 'РАКЕТА', cxGo: 'Захоплення: ракета йде за ціллю, далі доведе себе сама', st5: '@ з ядерною ракетою # (пуск за 5 км)', st5no: '#: заряд не готовий',
  lzField: 'Аеродром', lzBase: 'База', lzUnit: 'Захоплення', lzLock: 'Лазер тримає ціль: %',
  cxOur: 'Пуск дозволено! @ з ядерною ракетою # виходить на рубіж. Ціль біля точки %, усім відійти на 700 метрів!', cxTheir: 'Ядерна тривога! @ з ракетою #, ціль біля точки %. Збийте його до пуску!', cxUpO: '# пішла до точки %! Усі в укриття!', cxUpT: 'Пуск # по точці %! Збийте ракету або в укриття!' });
Object.assign(NUKE_STR.en, { cm_x101: 'Kh-101', cm_x102: '☢ Kh-102', cm_a86n: '☢ AGM-86B', cxNs: 'Kh-102', cxNm: 'AGM-86B', cxPs: 'Tu-160', cxPm: 'B-52', cxM: 'MISSILE', cxGo: 'Locked: the missile follows the target and finishes by itself', st5: 'a @ with a nuclear # (launch from 5 km)', st5no: '#: no warhead ready',
  lzField: 'Airfield', lzBase: 'Base', lzUnit: 'Lock', lzLock: 'The laser holds the target: %',
  cxOur: 'Strike authorised! A @ with a nuclear # is inbound. Target near point %, everyone get 700 metres away!', cxTheir: 'Nuclear alert! A @ with a #, target near point %. Shoot it down before the launch!', cxUpO: 'The # is on its way to point %! Everyone take cover!', cxUpT: '# launched at point %! Shoot it down or take cover!' });

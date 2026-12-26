'use strict';
// ======================= TANK HUNTERS =======================
// Light carriers with nothing but guided missiles: the Soviet 9P148 "Konkurs" (five containers over a BRDM-2) and the
// mujahideen M901 with TOW missiles (two tubes in a raised head over an M113). The missile is the one of the BMP: the
// player flies it by the picture from its nose (LMB or G launches, the same again blows it up). When the tubes are
// empty the crew reloads. The AI crew stops, aims at a vehicle up to 2.2 km away and guides the missile itself.
VSPEC.konkurs = { cls: 'apc', arm: 1, hp: 330, build: buildKonkurs, fiber: 5, hunt: { reload: 25, range: 2200 }, maxV: 22, acc: 5, turn: 0.65, tr: 1.1 };
VSPEC.m901 = { cls: 'ifv', arm: 2, hp: 400, build: buildM901, fiber: 2, hunt: { reload: 11, range: 2200 }, maxV: 17, acc: 4.2, turn: 0.7, tr: 1.1 };
VEH_CHOICE.sov.splice(VEH_CHOICE.sov.indexOf('btr') + 1, 0, 'konkurs');
VEH_CHOICE.muj.splice(VEH_CHOICE.muj.indexOf('m113') + 1, 0, 'm901');
// one in every battle, two in the big war; the nuclear battles are made from the big war's after this file
for (const f of new Set([...BATTLES, ...WAR_BATTLES].map(b => b.force))) for (let i = 0; i < (WAR_BATTLES.some(b => b.force === f) ? 2 : 1); i++) { f.sov.veh = [...f.sov.veh, 'konkurs']; f.muj.veh = [...f.muj.veh, 'm901']; }

function buildKonkurs() {
  const root = new THREE.Group(), hull = grp(root), G = M.green, D = M.greenD;
  hull.add(new THREE.Mesh(profileGeo([[2.7, 0.6], [2.85, 1.4], [0.85, 1.5], [0.45, 1.9], [-1.05, 1.9], [-1.6, 1.5], [-2.85, 1.2], [-2.5, 0.55]], 2.1, 0.14, 1.2, 1.9), G));
  wheels(hull, [-1.65, 1.5].flatMap(z => [[-1.02, 0.55, z], [1.02, 0.55, z]]), 0.55, 0.36);
  for (const s of [-1, 1]) {
    for (const z of [-1.65, 1.5]) part(hull, BOX(0.36, 0.06, 1.35), G, s * 1.02, 1.17, z);        // the mudguards
    part(hull, BOX(0.5, 0.24, 0.04), M.glass, s * 0.42, 1.7, -1.36, -0.94);                        // the two windscreens
    part(hull, BOX(0.56, 0.05, 0.3), D, s * 0.42, 1.92, -1.2, 0.2);                                // their raised armour flaps
    part(hull, CYL(0.24, 0.24, 0.05, 14), D, s * 0.42, 1.92, -0.78);                               // hatches
    part(hull, BOX(0.2, 0.15, 0.1), M.light, s * 0.8, 1.32, -2.7);
    part(hull, BOX(0.7, 0.04, 0.5), D, s * 0.42, 1.5, 1.6);                                        // the engine deck's grilles
  }
  bake(hull);
  const turret = grp(root, 0, 1.9, 0.05);
  part(turret, CYL(0.34, 0.42, 0.22, 14), D, 0, 0.11, 0); part(turret, BOX(0.2, 0.4, 0.24), G, 0, 0.38, 0.05);
  part(turret, BOX(0.24, 0.3, 0.32), D, -0.42, 0.17, -0.42); part(turret, BOX(0.17, 0.14, 0.02), M.glass, -0.42, 0.22, -0.59);   // the gunner's periscope sight
  bake(turret);
  const gun = grp(turret, 0, 0.66, 0), rails = [];
  part(gun, BOX(1.3, 0.09, 0.16), D, 0, -0.13, 0.3); part(gun, BOX(1.3, 0.09, 0.16), D, 0, -0.13, -0.3); part(gun, BOX(0.24, 0.16, 0.75), D, 0, -0.14, 0);
  for (let i = 0; i < 5; i++) {
    const r = grp(gun, (i - 2) * 0.255, 0, 0); tubeZ(r, 0.095, 1.35, G, 0, 0, 0, 12); for (const z of [-0.66, 0.66]) tubeZ(r, 0.112, 0.08, D, 0, 0, z, 12); tubeZ(r, 0.085, 0.02, M.steel, 0, 0, -0.705, 12); rails.push(r);
  }
  bake(gun);
  return { root, turret, gun, rails, muz: mark(gun, 'muzzle', 0, 0, -0.75), half: V3(1.2, 1.1, 2.85), cy: 1.0, eye: V3(-0.42, 2.45, -0.9) };
}
function buildM901() {
  const m = buildM113(), root = m.root, O = M.wolive, D = M.black; root.remove(m.turret);
  const turret = grp(root, 0, 1.9, -0.1);
  part(turret, CYL(0.5, 0.56, 0.32, 16), O, 0, 0.16, 0);
  for (const s of [-1, 1]) part(turret, BOX(0.1, 1.0, 0.26), O, s * 0.32, 0.72, 0.18, -0.22);      // the arms that lift the head
  part(turret, BOX(0.5, 0.12, 0.14), M.wgrey, 0, 0.62, 0.2);
  bake(turret);
  const gun = grp(turret, 0, 1.32, 0.02), rails = [];
  part(gun, BOX(0.36, 0.44, 0.95), O, 0, 0, 0.02); part(gun, BOX(0.24, 0.2, 0.03), M.glass, 0, 0.06, -0.47);   // the sight between the tubes
  for (const s of [-1, 1]) {
    part(gun, BOX(0.4, 0.42, 1.35), O, s * 0.4, 0, 0); tubeZ(gun, 0.16, 0.06, D, s * 0.4, 0, -0.68, 16);
    const r = grp(gun, s * 0.4, 0, 0); tubeZ(r, 0.125, 0.03, M.wgrey, 0, 0, -0.71, 14); part(r, new THREE.SphereGeometry(0.075, 10, 8), D, 0, 0, -0.72); rails.push(r);   // the nose of the missile in the tube
  }
  bake(gun);
  return { root, turret, gun, rails, muz: mark(gun, 'muzzle', 0, 0, -0.8), half: V3(1.4, 1.1, 2.6), cy: 1.0, eye: V3(-0.55, 2.7, -0.3) };
}

// each missile leaves its own tube
const _hunFire = fireFiber;
fireFiber = function (u, ...a) {
  if (u.S.hunt && u.ammoF > 0 && !((u.fiberCd || 0) > 0)) { const r = u.m.rails[u.S.fiber - u.ammoF]; if (r) { u.m.muz.position.x = r.position.x; u.root.updateMatrixWorld(true); } }
  const p = _hunFire(u, ...a); if (!p || !u.S.hunt) return p;
  p.S = Object.assign({}, p.S, { dmg: 2300 }); if (u.ammoF <= 0) u.hunR = u.S.hunt.reload;   // a heavier warhead than the BMP's
  return p;
};
function hunterAI(u, dt) {
  const A = u.ai, R = u.S.hunt.range;
  if ((A.hT = (A.hT || 0) - dt) <= 0) { A.hT = rand(0.7, 1.2); A.hTgt = findTarget(u, R, t => t.kind === 'veh' && !isAir(t)); if (!A.hTgt) A.hA = 0; }
  const T = A.hTgt && A.hTgt.alive ? A.hTgt : null; A.halt = !!T && u.ammoF > 0; if (!T) return;   // it fights standing still
  const d = T.pos.distanceTo(u.pos), on = aimTurret(u, unitCenter(T, V3()), dt);
  A.hA = on ? (A.hA || 0) + dt : 0;
  if (A.hA < 1.6 / (T.player ? DIFF.acc : 1) || d < 90 || u.ammoF <= 0 || u.fiberCd > 0) return;
  const p = fireFiber(u, null, () => unitCenter(T, V3())); if (!p) return;
  u.fiberCd = rand(11, 17); A.hA = 0; if (T.player && T === PL.veh) { HUD.warn(tr('hunWarn')); SND.beep(1100, 0.25); }
}
const _hunVeh = updateVeh;
updateVeh = function (u, dt) {
  if (u.player && u.fiberCd > 0) u.fiberCd -= dt;   // the common code counts it for the AI crews only
  _hunVeh(u, dt);
  if (!u.S.hunt || !u.alive) return;
  if (u.hunR > 0 && (u.hunR -= dt) <= 0) { u.ammoF = u.S.fiber; if (u.player) { HUD.msg(tr('hunLoaded')); SND.clank(u.pos); } }
  u.m.rails.forEach((r, i) => { r.visible = i >= u.S.fiber - u.ammoF; });
  if (u.crew && !u.player && !u.remote && !u.mirror && !MP.client) hunterAI(u, dt);
};
const _hunIn = updateInVeh;
updateInVeh = function (dt) {
  _hunIn(dt);
  const u = PL.veh; if (!u || !u.alive || !u.S.hunt) return;
  const click = MOUSE.l && !PL.hunHeld; PL.hunHeld = MOUSE.l;
  if (PL.fiber || PL.callMap) return;
  aimTurret(u, vehAimPoint(), dt); if (click) playerKey('KeyG');
};
const _hunKey = playerKey;
playerKey = function (code) {
  const u = PL.veh;
  if (code === 'KeyG' && GAME.state === 'play' && u && u.alive && !isAir(u) && u.S.fiber && !(PL.fiber && PROJ.includes(PL.fiber))) {
    if (u.S.hunt && u.ammoF <= 0) { HUD.msg(tr('hunEmpty').replace('%', Math.ceil(u.hunR || 0))); return; }
    if (u.ammoF > 0 && u.fiberCd > 0) { HUD.msg(tr('hunGap')); return; }
    _hunKey(code); if (PL.fiber) MOUSE.l = false;   // a button still held must not blow the missile up
    return;
  }
  return _hunKey(code);
};
const _hunPrompt = towPrompt;
towPrompt = V => _hunPrompt(V) + (V.S.hunt && V.ammoF <= 0 ? ' · ' + tr('hunEmpty').replace('%', Math.ceil(V.hunR || 0)) : '');

// ======================= TEXT =======================
const HUNTER_STR = {
  ru: { veh_konkurs: 'ПТРК 9П148 «Конкурс»', veh_m901: 'ПТРК M901 (TOW)', cHunt: 'Мышь — наводка · ЛКМ или G — пуск управляемой ракеты, веди её мышью · W/A/S/D — ехать · ПКМ — оптика · V камера', hunEmpty: 'Ракеты кончились — перезарядка % с', hunGap: 'Следующая ракета ещё готовится', hunLoaded: 'Ракеты перезаряжены', hunWarn: 'ПО ТЕБЕ ПУСТИЛИ ПТУР — В УКРЫТИЕ!' },
  uk: { veh_konkurs: 'ПТРК 9П148 «Конкурс»', veh_m901: 'ПТРК M901 (TOW)', cHunt: 'Миша — наведення · ЛКМ або G — пуск керованої ракети, веди її мишею · W/A/S/D — їхати · ПКМ — оптика · V камера', hunEmpty: 'Ракети скінчились — перезаряджання % с', hunGap: 'Наступна ракета ще готується', hunLoaded: 'Ракети перезаряджено', hunWarn: 'ПО ТОБІ ПУСТИЛИ ПТКР — В УКРИТТЯ!' },
  en: { veh_konkurs: '9P148 «Konkurs» missile carrier', veh_m901: 'M901 TOW missile carrier', cHunt: 'Mouse — aim · LMB or G — launch a guided missile, steer it with the mouse · W/A/S/D — drive · RMB — optics · V camera', hunEmpty: 'Out of missiles — reloading % s', hunGap: 'The next missile is not ready yet', hunLoaded: 'Missiles reloaded', hunWarn: 'GUIDED MISSILE FIRED AT YOU — TAKE COVER!' },
};

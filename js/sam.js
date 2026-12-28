'use strict';
// ======================= SURFACE-TO-AIR MISSILES =======================
// Two tracked launchers with heat-seeking missiles: the Soviet 9K35 "Strela-10" (four containers on an MT-LB) and the
// mujahideen M48 "Chaparral" (four Sidewinder-type missiles on rails). One stands by each base (two in the big war).
// The crew turns the launcher onto an enemy aircraft, holds it until the seeker locks and fires one missile, then
// watches it before the next; four missiles, then a long reload. The player drives one, keeps the aircraft in the
// sight until LOCK and fires on LMB. The missiles are the heat seekers of combat.js: a pilot who drops the throttle
// and turns hard across the missile with flares gets away.
const SAM_LOCK = 1.2;
VSPEC.strela10 = { cls: 'ifv', arm: 1, hp: 380, build: buildStrela10, aa: true, sam: { p: 'sam9m37', n: 4, gap: 5, reload: 35, range: 5000, ceil: 3500 }, maxV: 16, acc: 4, turn: 0.75, tr: 1.3 };
VSPEC.chap = { cls: 'ifv', arm: 1, hp: 360, build: buildChap, aa: true, sam: { p: 'mim72', n: 4, gap: 5, reload: 40, range: 5500, ceil: 3000 }, maxV: 15, acc: 3.8, turn: 0.7, tr: 1.2 };
PSPEC.sam9m37 = { v: 517, g: 0, size: 2.2, r: 7, dmg: 700, kind: 'heat', life: 14, trail: 1, guided: 'heat', turn: 2.4, load: 8, mesh: () => samMesh(0.06, 2.2, 0x8a9466) };
PSPEC.mim72 = { v: 560, g: 0, size: 2.2, r: 7, dmg: 700, kind: 'heat', life: 14, trail: 1, guided: 'heat', turn: 2.3, load: 8, mesh: () => samMesh(0.064, 2.9, 0xd8d8d0) };
PHP.sam9m37 = 40; PHP.mim72 = 40;
function samMesh(r, L, col) {
  const g = new THREE.Group(), m = smat(col), d = smat(0x2a2a28);
  tubeZ(g, r, L, m, 0, 0, 0, 8); part(g, new THREE.ConeGeometry(r, r * 4, 8), d, 0, 0, -L / 2 - r * 2, -Math.PI / 2);
  for (let i = 0; i < 4; i++) part(g, BOX(0.01, r * 5, 0.25), m, 0, 0, L / 2 - 0.15, 0, 0, i * Math.PI / 4 * 2);
  return g;
}
VEH_CHOICE.sov.splice(VEH_CHOICE.sov.indexOf('grad') + 1, 0, 'strela10');
VEH_CHOICE.muj.splice(VEH_CHOICE.muj.indexOf('mlrs') + 1, 0, 'chap');

// tracks and road wheels of a light tracked carrier
function lightTracks(hull, x, L, r, mat) {
  part(hull, BOX(0.42, 0.06, L), M.track, x, r * 2 + 0.04, 0); part(hull, BOX(0.42, 0.06, L - 0.6), M.track, x, 0.04, 0);
  tubeX(hull, r * 0.85, 0.42, M.track, x, r + 0.1, -L / 2 + 0.1); tubeX(hull, r * 0.85, 0.42, M.track, x, r + 0.1, L / 2 - 0.1);
  for (let i = 0; i < 6; i++) { const z = -L / 2 + 0.7 + i * (L - 1.4) / 5; tubeX(hull, r, 0.36, mat, x, r + 0.04, z, 16); tubeX(hull, r * 0.35, 0.4, M.steel, x, r + 0.04, z, 8); }
}
// 9K35 Strela-10: the low MT-LB hull, the cab in front, a turret with two containers on each side of the operator
function buildStrela10() {
  const root = new THREE.Group(), hull = grp(root), G = M.green, D = M.greenD;
  hull.add(new THREE.Mesh(profileGeo([[3.2, 0.45], [3.25, 1.45], [-2.4, 1.45], [-3.3, 0.85], [-3.1, 0.45]], 2.5), G));
  part(hull, BOX(2.85, 0.05, 6.3), G, 0, 0.98, 0);   // the fenders over the tracks
  part(hull, BOX(1.0, 0.45, 1.3), G, -0.55, 1.65, -1.9);   // the driver's and the commander's hatches
  part(hull, BOX(0.8, 0.22, 0.05), M.glass, -0.55, 1.68, -2.56, -0.2);
  part(hull, BOX(0.25, 0.2, 0.08), M.light, -1.0, 1.15, -3.2); part(hull, BOX(0.25, 0.2, 0.08), M.light, 1.0, 1.15, -3.2);
  for (const s of [-1, 1]) lightTracks(hull, s * 1.2, 6.2, 0.32, D);
  bake(hull);
  const turret = grp(root, 0, 1.45, 0.7);
  part(turret, CYL(0.72, 0.8, 0.35, 14), D, 0, 0.17, 0);
  part(turret, BOX(0.85, 0.75, 0.95), G, 0, 0.7, 0.05);   // the operator's cupola
  part(turret, BOX(0.6, 0.25, 0.05), M.glass, 0, 0.85, -0.43, -0.25);
  part(turret, BOX(0.12, 0.6, 0.12), M.steel, 0, 1.3, 0.3);   // the rangefinder mast
  part(turret, BOX(0.45, 0.25, 0.08), D, 0, 1.6, 0.3);
  bake(turret);
  const gun = grp(turret, 0, 0.75, -0.05), rails = [];
  for (const s of [-1, 1]) {
    part(gun, BOX(0.7, 0.12, 0.25), D, s * 0.75, -0.25, 0.1);   // the arms out to the containers
    for (let k = 0; k < 2; k++) {
      const x = s * (0.82 + k * 0.44);
      part(gun, BOX(0.4, 0.4, 2.3), G, x, 0, -0.2);
      part(gun, BOX(0.42, 0.06, 0.06), D, x, 0.2, -1.3); part(gun, BOX(0.42, 0.06, 0.06), D, x, 0.2, 0.9);
      const r = grp(gun, x, 0, -1.37); part(r, CYL(0.16, 0.16, 0.03, 10), M.steel, 0, 0, 0, Math.PI / 2); rails.push(r);   // the lid shows it is loaded
    }
  }
  bake(gun);
  return { root, turret, gun, rails, muz: mark(gun, 'muzzle', 0, 0, -1.4), half: V3(1.45, 1.4, 3.3), cy: 1.0, eye: V3(-0.55, 2.5, -1.9) };
}
// M48 Chaparral: the M730 carrier (cab in front, flat bed) and on the bed the launcher with two missiles on each arm
function buildChap() {
  const root = new THREE.Group(), hull = grp(root), O = M.wolive, D = M.black;
  part(hull, BOX(2.7, 0.75, 6.0), O, 0, 0.85, 0);
  part(hull, BOX(2.6, 1.05, 1.5), O, 0, 1.75, -2.2);   // the cab
  part(hull, BOX(2.2, 0.45, 0.05), M.glass, 0, 1.95, -2.96);
  part(hull, BOX(2.7, 0.05, 6.1), O, 0, 1.24, 0.1);
  part(hull, BOX(0.25, 0.2, 0.08), M.light, -0.95, 1.1, -3.02); part(hull, BOX(0.25, 0.2, 0.08), M.light, 0.95, 1.1, -3.02);
  for (const s of [-1, 1]) lightTracks(hull, s * 1.15, 5.8, 0.3, M.wgrey);
  bake(hull);
  const turret = grp(root, 0, 1.25, 1.0);
  part(turret, CYL(0.75, 0.85, 0.4, 14), O, 0, 0.2, 0);
  part(turret, BOX(0.9, 0.95, 1.05), O, 0, 0.85, 0.1);   // the gunner's station with its window
  part(turret, CYL(0.42, 0.42, 0.05, 16), M.glass, 0, 0.95, -0.44, Math.PI / 2);
  bake(turret);
  const gun = grp(turret, 0, 0.95, 0), rails = [];
  for (const s of [-1, 1]) {
    part(gun, BOX(0.55, 0.14, 0.3), M.wgrey, s * 0.72, 0, 0.2);   // the launcher arm
    part(gun, BOX(0.12, 0.8, 0.3), M.wgrey, s * 1.0, 0, 0.2);
    for (const y of [0.3, -0.3]) {
      part(gun, BOX(0.08, 0.06, 2.4), M.wgrey, s * 1.0, y + 0.1, -0.5);   // the rail
      const r = grp(gun, s * 1.0, y, -0.9);
      tubeZ(r, 0.064, 2.9, M.silver, 0, 0, 0, 8); part(r, new THREE.ConeGeometry(0.064, 0.3, 8), M.black, 0, 0, -1.6, -Math.PI / 2);
      for (let i = 0; i < 2; i++) { part(r, BOX(0.42, 0.015, 0.25), M.silver, 0, 0, 1.25, 0, 0, i * Math.PI / 2); part(r, BOX(0.22, 0.015, 0.12), M.silver, 0, 0, -1.2, 0, 0, i * Math.PI / 2); }
      rails.push(r);
    }
  }
  bake(gun);
  return { root, turret, gun, rails, muz: mark(gun, 'muzzle', 0, 0, -2.4), half: V3(1.4, 1.4, 3.1), cy: 1.0, eye: V3(-0.6, 2.4, -2.2) };
}

// one launcher stands by each base, two in the big war a little behind the front
const _samStart = startMission;
startMission = function (def, side, L) {
  _samStart(def, side, L);
  if (MP.client) return;
  for (const s of ['sov', 'muj']) {
    const b = MAP.bases[s], eb = MAP.bases[other(s)]; if (!b || !eb) continue;
    const r = def.war ? warRear(s, 1100) : null, cx = r ? r.x : b.x, cz = r ? r.z : b.z;
    for (let i = 0; i < (def.war ? 2 : 1); i++) {
      let q = null;
      for (let k = 0; k < 30; k++) { const a = rand(0, 6.28), d = rand(60, 130); q = freeSpot(cx + Math.cos(a) * d, cz + Math.sin(a) * d, 25); if (waterAt(q.x, q.z) - heightAt(q.x, q.z) < -0.5 && normalAt(q.x, q.z, V3()).y > 0.9) break; }
      addVeh(s === 'sov' ? 'strela10' : 'chap', s, q.x, q.z, Math.atan2(-(eb.x - q.x), -(eb.z - q.z)));
    }
  }
};

// ---- the missiles on the launcher ----
function samLoad(u) { u.ammoS = u.S.sam.n; u.samR = 0; for (const r of u.m.rails || []) r.visible = true; }
function samFire(u, T) {
  const S = u.S.sam, rails = u.m.rails || [], r = rails[(S.n - u.ammoS) % Math.max(1, rails.length)] || u.m.muz;
  u.root.updateMatrixWorld(true);
  const o = r.getWorldPosition(V3()); r.getWorldQuaternion(_q1);
  const dir = V3(0, 0, -1).applyQuaternion(_q1);
  o.addScaledVector(dir, 1.6);
  launch(S.p, o, dir.clone().multiplyScalar(80), u, T);
  muzzleFx(o, dir, true); SND.shot(o, 'big'); flashLight(o, 25, 20, 0.1);
  for (let i = 0; i < 14; i++) SMOKE.add(o.x - dir.x * 2, o.y - dir.y * 2, o.z - dir.z * 2, -dir.x * 6 + rand(-1, 1), -dir.y * 6 + rand(0, 1), -dir.z * 6 + rand(-1, 1), rand(1.5, 3), 0.6, 3.5, 0xc9c2b5, 0xd6d0c4, 0.7, 0, 1.6, -0.1);
  if (r !== u.m.muz) r.visible = false;
  u.ammoS--; u.reload = S.gap;
  if (u.ammoS <= 0) u.samR = S.reload;
  if (T.player) { HUD.warn(tr('missileWarn')); COCKPIT.say('missile'); }
  else if (!T.remote && Math.random() < 0.65) setTimeout(() => { if (T.alive) T.flareT = 3; }, rand(700, 1800));   // the pilot sees the launch
  u.samShots = (u.samShots || 0) + 1;
}
const samAir = (u, t) => isAir(t) && !t.falling && t.pos.y - heightAt(t.pos.x, t.pos.z) > 8 && t.pos.y - u.pos.y < u.S.sam.ceil;

// ---- the crew ----
function samAI(u, dt) {
  const A = u.ai, S = u.S.sam;
  if ((A.sT = (A.sT || 0) - dt) <= 0) {
    A.sT = rand(0.4, 0.8);
    const t = findTarget(u, adNear(u, S.range), t => samAir(u, t));
    if (t !== A.sTgt) { A.sTgt = t; A.sLk = 0; }
  }
  const T = A.sTgt && A.sTgt.alive && samAir(u, A.sTgt) ? A.sTgt : null; if (!T) return;
  const on = aimTurret(u, unitCenter(T, V3()), dt);
  A.sLk = on ? (A.sLk || 0) + dt : Math.max(0, (A.sLk || 0) - dt * 2);
  const lock = SAM_LOCK * 1.6 * (T.player ? 1 / DIFF.acc : 1);
  if (A.sLk > lock && u.ammoS > 0 && u.reload <= 0 && fairOK(T)) { samFire(u, T); u.reload = rand(S.gap, S.gap * 1.8); A.sLk = 0; }
}
const _samVeh = updateVeh;
updateVeh = function (u, dt) {
  _samVeh(u, dt);
  if (!u.S.sam || !u.alive) return;
  if (u.ammoS === undefined) samLoad(u);
  if (u.samR > 0 && (u.samR -= dt) <= 0) { samLoad(u); if (u.player) HUD.msg(tr('samLoaded')); }
  if (u.crew && !u.player && !u.remote && !u.mirror && !MP.client) samAI(u, dt);
};

// ---- the player at the launcher ----
const _samInVeh = updateInVeh;
updateInVeh = function (dt) {
  _samInVeh(dt);
  const u = PL.veh; if (!u || !u.alive || !u.S.sam || PL.fiber) return;
  const S = u.S.sam;
  if (u.ammoS === undefined) samLoad(u);
  if (!PL.callMap) aimTurret(u, vehAimPoint(), dt);
  // the seeker looks along the sight: the enemy aircraft nearest the crosshair and in range
  let tg = null;
  if (u.ammoS > 0 && !PL.callMap) {
    const d = V3(0, 0, -1).applyEuler(camera.rotation); let best = 0.985;
    for (const t of UNITS) if (t.alive && enemyOf(u, t) && samAir(u, t)) { const c = unitCenter(t, _v2), to = V3().copy(c).sub(camera.position), L = to.length(); if (L > S.range) continue; const a = to.divideScalar(L).dot(d); if (a > best) { best = a; tg = t; } }
  }
  if (tg && tg === PL.lockU) { PL.lockT += dt; if (Math.floor(PL.lockT * 8) !== Math.floor((PL.lockT - dt) * 8)) SND.beep(PL.lockT > SAM_LOCK ? 1500 : 900, 0.05); } else { PL.lockU = tg; PL.lockT = 0; }
  const click = MOUSE.l && !PL.samHeld && !PL.callMap; PL.samHeld = MOUSE.l;
  if (!click) return;
  if (u.ammoS <= 0) HUD.msg(tr('samEmpty').replace('%', Math.ceil(u.samR)));
  else if (u.reload > 0) HUD.msg(tr('samGap'));
  else if (!PL.lockU || PL.lockT < SAM_LOCK) HUD.msg(tr('samNoLock'));
  else { samFire(u, PL.lockU); PL.lockT = 0; HUD.msg(tr('samGo')); }
};
const _samPrompt = towPrompt;
towPrompt = function (V) {
  const p = _samPrompt(V); if (!V.S.sam) return p;
  return p + ' · ' + (V.ammoS > 0 ? tr('samLeft') + ' ' + V.ammoS + '/' + V.S.sam.n : tr('samEmpty').replace('%', Math.ceil(V.samR || 0)));
};

// ======================= TEXT =======================
const SAM_STR = {
  ru: {
    veh_strela10: 'ЗРК 9К35 «Стрела-10»', veh_chap: 'ЗРК M48 «Чапарел»',
    cSam: 'Мышь — наводка · держи самолёт в прицеле до «ЗАХВАТ» · ЛКМ — пуск · W/A/S/D — ехать · ПКМ — оптика · V камера',
    samLeft: 'ракеты', samEmpty: 'Ракеты кончились — перезарядка % с', samGap: 'Пусковая готовится к следующему пуску',
    samNoLock: 'Нет захвата — держи цель в прицеле', samGo: 'Пуск! Ракета пошла на цель', samLoaded: 'Ракеты перезаряжены',
  },
  uk: {
    veh_strela10: 'ЗРК 9К35 «Стріла-10»', veh_chap: 'ЗРК M48 «Чапарел»',
    cSam: 'Миша — наведення · тримай літак у прицілі до «ЗАХОПЛЕННЯ» · ЛКМ — пуск · W/A/S/D — їхати · ПКМ — оптика · V камера',
    samLeft: 'ракети', samEmpty: 'Ракети скінчились — перезаряджання % с', samGap: 'Пускова готується до наступного пуску',
    samNoLock: 'Немає захоплення — тримай ціль у прицілі', samGo: 'Пуск! Ракета пішла на ціль', samLoaded: 'Ракети перезаряджено',
  },
  en: {
    veh_strela10: '9K35 «Strela-10» SAM', veh_chap: 'M48 «Chaparral» SAM',
    cSam: 'Mouse — aim · keep the aircraft in the sight until LOCK · LMB — launch · W/A/S/D — drive · RMB — optics · V camera',
    samLeft: 'missiles', samEmpty: 'Out of missiles — reloading % s', samGap: 'The launcher is getting ready for the next shot',
    samNoLock: 'No lock — keep the target in the sight', samGo: 'Launch! Missile away', samLoaded: 'Missiles reloaded',
  },
};

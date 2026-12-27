'use strict';
// ======================= AIRFIELD AIR DEFENCE =======================
// Every airfield is held by four crews that never leave it: two radar-laid guns by the runway ends (the Soviet ZSU-23-4
// "Shilka", the mujahideen M163) and two missile launchers (sam.js). The guns see every missile and bomb within 3.6 km
// and shoot those down first, the ones after a friendly aircraft before all others; then they fire at the aircraft,
// only near the field on the ordinary maps (adNear), so that the middle of the battle stays open to pilots.
// A crew that is lost is replaced after a while.
const AD_R = 3600, AD_BACK = 160;
CAL.zur = Object.assign({}, CAL.zu, { range: 3600 });
VSPEC.shilka = { cls: 'ifv', arm: 1, hp: 520, build: buildShilka, gun: 'zu', cal: 'zur', radar: true, aa: true, maxV: 14, acc: 3.6, turn: 0.75, tr: 5 };
VSPEC.m163 = { cls: 'ifv', arm: 1, hp: 480, build: buildM163, gun: 'zu', cal: 'zur', radar: true, aa: true, maxV: 17, acc: 4, turn: 0.8, tr: 5 };
VEH_CHOICE.sov.splice(VEH_CHOICE.sov.indexOf('strela10') + 1, 0, 'shilka');   // the player can take a Shilka of his own

// ZSU-23-4: a low hull, a wide flat turret with four 23 mm barrels and the radar dish at the back
function buildShilka() {
  const root = new THREE.Group(), hull = grp(root), G = M.green, D = M.greenD;
  hull.add(new THREE.Mesh(profileGeo([[3.2, 0.6], [2.7, 1.35], [-3.1, 1.35], [-3.2, 0.5], [2.8, 0.45]], 2.4), G));
  part(hull, BOX(3.05, 0.06, 6.3), G, 0, 1.02, 0);
  part(hull, BOX(0.7, 0.12, 0.6), D, -0.6, 1.4, -2.2);   // the driver's hatch
  part(hull, BOX(0.25, 0.2, 0.08), M.light, -1.2, 1.2, -3.05); part(hull, BOX(0.25, 0.2, 0.08), M.light, 1.2, 1.2, -3.05);
  for (const s of [-1, 1]) lightTracks(hull, s * 1.3, 6.2, 0.34, D);
  bake(hull);
  const turret = grp(root, 0, 1.36, 0.3);
  part(turret, CYL(1.15, 1.2, 0.12, 20), D, 0, 0.05, 0);
  part(turret, BOX(2.7, 0.72, 2.5), G, 0, 0.46, 0.35); part(turret, BOX(2.3, 0.5, 0.5), G, 0, 0.42, -1.05);
  part(turret, CYL(0.32, 0.32, 0.1, 14), D, -0.75, 0.87, 0.2);
  part(turret, CYL(0.07, 0.09, 0.7, 8), M.steel, 0, 1.1, 1.2);   // the radar: mast and dish
  part(turret, CYL(0.62, 0.45, 0.14, 20), M.wgrey, 0, 1.55, 1.08, -Math.PI / 2);
  part(turret, CYL(0.05, 0.05, 0.4, 6), M.steel, 0, 1.55, 0.85, Math.PI / 2);
  bake(turret);
  const gun = grp(turret, 0, 0.5, -1.15);
  part(gun, BOX(0.95, 0.5, 0.6), D, 0, 0, 0.05);
  for (const x of [-0.22, 0.22]) for (const y of [-0.13, 0.13]) { tubeZ(gun, 0.05, 0.9, D, x, y, -0.65, 8); tubeZ(gun, 0.028, 1.7, M.steel, x, y, -1.4, 8); tubeZ(gun, 0.045, 0.16, M.steel, x, y, -2.25, 8); }
  bake(gun);
  return { root, turret, gun, muz: mark(gun, 'muzzle', 0.22, 0, -2.4), half: V3(1.55, 1.3, 3.2), cy: 1.0, eye: V3(-0.6, 2.7, 0.3) };
}
// M163: the Vulcan and its radar on top of an M113
function buildM163() {
  const a = buildM113(), v = buildVulcan(), root = a.root;
  root.remove(a.turret); root.add(v.turret); v.turret.position.set(0, 1.95, 0.5);
  part(root, CYL(0.75, 0.8, 0.12, 18), M.wolive, 0, 1.94, 0.5);
  return { root, turret: v.turret, gun: v.gun, muz: v.muz, half: V3(1.45, 1.25, 2.6), cy: 1.1, eye: V3(-0.6, 2.9, 0.5) };
}

const adNear = (u, r) => u.post && !MAP.big ? Math.min(r, u.S.radar ? 1100 : 2200) : r;

// ---- the radar: the munition that is nearest to what it is flying at ----
function radarProj(u) {
  let best = null, bs = 1e9;
  for (const p of PROJ) {
    if (!(p.hp > 0) || p.rep || p.t < 0.3 || !p.owner || !enemyOf(u, p)) continue;
    const d = p.pos.distanceTo(u.pos); if (d > AD_R) continue;
    const T = p.target && p.target.alive && p.target.side === u.side ? p.target : null;
    if (!T) { _v1.copy(u.pos).sub(p.pos); if (_v1.dot(p.vel) <= 0) continue; }   // flying away
    const s = T ? p.pos.distanceTo(T.pos) : 1500 + d;
    if (s < bs && losClear(unitEye(u, _v2), p.pos)) { bs = s; best = p; }
  }
  return best;
}
// the player's own radar: the enemy aircraft nearest the crosshair in range, not behind a hill. It gives the marks their
// target and the gun its range; the aiming stays with the gunner
function radarAir(u) {
  const now = performance.now(); if (PL.adT && now - PL.adT < 120 && (!PL.adU || PL.adU.alive)) return PL.adU;
  PL.adT = now; PL.adU = null;
  const f = V3(0, 0, -1).applyEuler(camera.rotation), e = unitEye(u, V3()); let bs = 0.97;
  for (const t of UNITS) if (isAir(t) && t.alive && enemyOf(u, t)) { const q = unitCenter(t, V3()), d = q.distanceTo(u.pos); if (d > CAL.zur.range) continue; const a = V3().copy(q).sub(camera.position).normalize().dot(f); if (a > bs && losClear(e, q)) { bs = a; PL.adU = t; } }
  return PL.adU;
}
// never through one of our own aircraft: the line of fire has to pass it at a safe distance
function radarSafe(u) {
  const o = muzzleWorld(u, V3()), d = muzzleDir(u, V3()), q = V3();
  for (const f of UNITS) {
    if (!f.alive || f.side !== u.side || !isAir(f)) continue;
    q.copy(f.pos).sub(o); const al = q.dot(d); if (al < 0 || al > 3600) continue;
    if (q.addScaledVector(d, -al).length() < Math.max(f.m.half.x, f.m.half.z) * 0.7 + 3 + al * 0.0018) return false;
  }
  return true;
}

// ---- the posts ----
function adPosts() {
  const L = [];
  for (const F of MAP.fields || []) for (const e of [-1, 1]) {
    const out = e > 0 ? Math.PI : 0;   // facing away from the runway along it
    L.push({ side: F.side, type: F.side === 'sov' ? 'shilka' : 'm163', x: F.x - F.s * 52, z: F.z + e * F.len * 0.42, yaw: out });
    L.push({ side: F.side, type: F.side === 'sov' ? 'strela10' : 'chap', x: F.x + F.s * 80, z: F.z + e * 235, yaw: out });
  }
  return L;
}
const adPlace = P => { const u = P.u = addVeh(P.type, P.side, P.x, P.z, P.yaw); u.post = true; P.t = 0; };
const _adStart = startMission;
startMission = function (def, side, L) {
  _adStart(def, side, L); if (MP.client) return;
  MISSION.ad = adPosts(); for (const P of MISSION.ad) adPlace(P);
};
const _adMission = updateMission;
updateMission = function (dt) {
  _adMission(dt);
  const A = MISSION && !MP.client && MISSION.ad; if (!A) return;
  for (const P of A) if (!P.u.alive && (P.t += dt) > AD_BACK) {
    if (UNITS.some(t => t.alive && t.side === other(P.side) && !isAir(t) && Math.hypot(t.pos.x - P.x, t.pos.z - P.z) < 250)) { P.t -= 20; continue; }   // not into the middle of a fight
    adPlace(P);
  }
};
const _adDown = onProjDown;
onProjDown = p => {
  _adDown(p);
  if (p.downBy && p.downBy.post && p.target && p.target.player && PL.veh === p.target) HUD.radio(tr('adSaved'));
};

// ======================= TEXT =======================
const AD_STR = {
  ru: { cAA: 'Мышь — башня · ЛКМ четыре пушки (до 3,6 км) · радар обводит самолёт кружком — целься прямо в него · ПКМ прицел · V камера', veh_shilka: 'ЗСУ-23-4 «Шилка»', veh_m163: 'ЗСУ M163 «Вулкан»', adSaved: 'ПВО аэродрома: ракету за тобой сбили, заходи на посадку!' },
  uk: { cAA: 'Миша — башта · ЛКМ чотири гармати (до 3,6 км) · радар обводить літак кружком — цілься просто в нього · ПКМ приціл · V камера', veh_shilka: 'ЗСУ-23-4 «Шилка»', veh_m163: 'ЗСУ M163 «Вулкан»', adSaved: 'ППО аеродрому: ракету за тобою збили, заходь на посадку!' },
  en: { cAA: 'Mouse — turret · LMB four cannons (up to 3.6 km) · the radar circles an aircraft: aim straight at it · RMB sight · V camera', veh_shilka: 'ZSU-23-4 «Shilka»', veh_m163: 'M163 «Vulcan»', adSaved: 'Airfield defence: the missile on your tail is down, come in to land!' },
};

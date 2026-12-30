'use strict';
// ======================= ARTILLERY =======================
// The barrel guns: the Soviet D-30 (122 mm) and the mujahideen M101 (105 mm). A couple of each stand at the bases and
// shell what their own soldiers see; the player can take one (from the vehicle list or E beside it) and fire it with
// the camera or the map sight (M). H in a truck, a car or an APC hitches a gun that stands behind it and tows it
// away; H again sets it down. On foot P opens the map: LMB calls a fire mission on that point. Your side's guns in
// range fire it themselves (you see them fire), and with none, the battery in the rear does.
const HOW = { d30: { hitch: -5.4, eta: 'd30' }, m101: { hitch: 3.7, eta: 'm101' } };
const ARTY_CD = 120, ARTY_N = 10, ARTY_SPREAD = 30, ARTY_MIN = 80;
const ARTY = { cd: 0, q: [], gTow: null };
const TOW = [];

// ---- the guns ----
VSPEC.d30 = { cls: 'static', arm: 0, hp: 260, build: buildD30, gun: 'arty', arty: { p: 'h122', n: 1, rate: 3.5, reload: 6, range: 6000, spread: 14, tof: 330 }, tr: 0.9 };
VSPEC.m101 = { cls: 'static', arm: 0, hp: 230, build: buildM101, gun: 'arty', arty: { p: 'h105', n: 1, rate: 3, reload: 5, range: 5000, spread: 14, tof: 320 }, tr: 1.0 };
PSPEC.h122 = { v: 0, g: 9.8, size: 3.2, r: 14, dmg: 700, kind: 'blast', life: 40, trail: 0, mesh: () => shellMesh(0.061, 0.55) };
PSPEC.h105 = { v: 0, g: 9.8, size: 2.9, r: 12, dmg: 600, kind: 'blast', life: 40, trail: 0, mesh: () => shellMesh(0.053, 0.48) };
function shellMesh(r, L) {
  const g = new THREE.Group(), m = smat(0x4a4f3a);
  tubeZ(g, r, L, m, 0, 0, 0, 8); part(g, new THREE.ConeGeometry(r, L * 0.5, 8), m, 0, 0, -L * 0.75, -Math.PI / 2);
  return g;
}
VEH_CHOICE.sov.splice(VEH_CHOICE.sov.indexOf('podnos') + 1, 0, 'd30');
VEH_CHOICE.sov.splice(VEH_CHOICE.sov.indexOf('uaz') + 1, 0, 'zil');   // the ZIL tows the D-30
VEH_CHOICE.muj.splice(VEH_CHOICE.muj.indexOf('m29') + 1, 0, 'm101');

// D-30: three trails spread in a star, the long barrel with its muzzle brake (the towing eye is under it), a small shield
function buildD30() {
  const root = new THREE.Group(), b = grp(root), G = M.green, D = M.greenD;
  for (const a of [0, Math.PI * 2 / 3, -Math.PI * 2 / 3]) { const t = part(b, BOX(0.22, 0.2, 3.0), D, Math.sin(a) * 1.6, 0.18, Math.cos(a) * 1.6, 0, a); t.rotation.x = a ? 0 : 0.04; }
  part(b, CYL(0.45, 0.55, 0.5, 12), D, 0, 0.45, 0);
  wheels(b, [[-1.05, 0.55, -0.25], [1.05, 0.55, -0.25]], 0.55, 0.32);
  tubeX(b, 0.07, 2.0, M.steel, 0, 0.55, -0.25);
  bake(b);
  const turret = grp(root, 0, 0.95, 0);
  part(turret, BOX(0.9, 0.35, 1.1), D, 0, 0, 0.1);
  part(turret, BOX(2.0, 0.85, 0.05), G, 0, 0.35, -0.75, -0.1);   // the shield
  part(turret, BOX(0.15, 0.5, 0.6), G, -0.55, 0.2, 0.3);   // the sight's box
  bake(turret);
  const gun = grp(turret, 0, 0.35, 0);
  tubeZ(gun, 0.085, 4.6, G, 0, 0, -2.4, 12, 0.11);
  tubeZ(gun, 0.14, 0.42, D, 0, 0, -4.85, 10);   // the muzzle brake
  part(gun, BOX(0.35, 0.3, 1.4), D, 0, 0.02, -0.1);   // cradle
  tubeZ(gun, 0.06, 1.3, M.steel, 0, 0.22, -0.7, 8);   // recoil cylinders
  part(gun, BOX(0.3, 0.32, 0.5), M.steel, 0, 0, 0.75);   // breech
  part(gun, BOX(0.1, 0.12, 0.25), M.steel, 0, -0.2, -5.0);   // the towing eye
  bake(gun);
  return { root, turret, gun, muz: mark(gun, 'muzzle', 0, 0, -5.1), half: V3(1.3, 0.9, 2.6), cy: 0.8, eye: V3(-0.9, 1.9, 2.4) };
}
// M101: two split trails behind, two wheels, a shield, a short barrel without a brake
function buildM101() {
  const root = new THREE.Group(), b = grp(root), O = M.wolive;
  for (const s of [-1, 1]) { const t = part(b, BOX(0.2, 0.2, 3.5), O, s * 0.35, 0.35, 1.85, 0.1, -s * 0.12); t.castShadow = true; }
  part(b, BOX(0.6, 0.12, 0.25), M.steel, 0, 0.2, 3.6);   // the lunette
  wheels(b, [[-0.95, 0.55, 0.1], [0.95, 0.55, 0.1]], 0.55, 0.3, M.rubber, M.wgrey);
  tubeX(b, 0.07, 1.9, M.steel, 0, 0.55, 0.1);
  bake(b);
  const turret = grp(root, 0, 0.95, 0);
  part(turret, BOX(0.8, 0.3, 1.0), O, 0, 0, 0.1);
  part(turret, BOX(1.9, 0.9, 0.05), O, 0, 0.3, -0.45, -0.08);
  bake(turret);
  const gun = grp(turret, 0, 0.3, 0);
  tubeZ(gun, 0.07, 3.0, O, 0, 0, -1.7, 12, 0.09);
  part(gun, BOX(0.3, 0.28, 1.3), M.wgrey, 0, 0, 0);
  tubeZ(gun, 0.05, 1.2, M.steel, 0, 0.2, -0.5, 8);
  part(gun, BOX(0.28, 0.3, 0.45), M.steel, 0, 0, 0.75);
  bake(gun);
  return { root, turret, gun, muz: mark(gun, 'muzzle', 0, 0, -3.25), half: V3(1.2, 0.9, 2.2), cy: 0.8, eye: V3(-0.8, 1.9, 2.2) };
}

// two guns stand by each base when the battle starts (four in the big war, not so far back)
const _artyStart = startMission;
startMission = function (def, side, L) {
  _artyStart(def, side, L);
  if (MP.client) return;
  for (const s of ['sov', 'muj']) {
    const b = MAP.bases[s], eb = MAP.bases[other(s)], t = s === 'sov' ? 'd30' : 'm101', n = def.war ? 4 : 2;
    const r = def.war ? warRear(s, 1800) : null, cx = r ? r.x : b.x, cz = r ? r.z : b.z;
    for (let i = 0; i < n; i++) {
      let q = null;
      for (let k = 0; k < 30; k++) { q = freeSpot(cx + rand(-70, 70), cz + rand(-70, 70), 25); if (waterAt(q.x, q.z) - heightAt(q.x, q.z) < -0.5 && normalAt(q.x, q.z, V3()).y > 0.9) break; }   // dry and flat
      const yaw = Math.atan2(-(eb.x - q.x), -(eb.z - q.z));
      addVeh(t, s, q.x, q.z, yaw);
    }
  }
};

// ======================= TOWING =======================
// where the towing vehicle's hook is: just behind its back
function towHook(v, out = V3()) { const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), k = v.m.half.z + 0.4; return out.set(v.pos.x - fx * k, v.pos.y, v.pos.z - fz * k); }
const canTow = v => !!v && v.kind === 'veh' && v.alive && !isAir(v) && v.cls !== 'static' && !v.S.arty && !v.S.spg && v.type !== 'depot';
const _hk = V3();
function towFind(v) {
  if (!canTow(v)) return null;
  const R = towHook(v, _hk); let best = null, bd = 1e9;
  for (const g of UNITS) {
    const H = HOW[g.type]; if (!H || !g.alive || g.towBy || g.player || g.remote || g.side !== v.side) continue;
    const ex = g.pos.x + Math.sin(g.yaw) * H.hitch, ez = g.pos.z + Math.cos(g.yaw) * H.hitch;   // its towing eye
    const d = Math.min(Math.hypot(ex - R.x, ez - R.z) * 0.8, Math.hypot(g.pos.x - R.x, g.pos.z - R.z) - 2);
    if (d < 4 && d < bd) { bd = d; best = g; }
  }
  return best;
}
function towOf(v) { return TOW.find(t => t.v === v) || (ARTY.gTow && ARTY.gTow.v === v ? ARTY.gTow : null); }
function hitch(v, g, net = false) {
  const t = { v, g, crew: g.crew, net }; TOW.push(t); g.towBy = v; g.crew = false; g.salvo = 0;
  if (g.m.turret) g.m.turret.rotation.y = 0; if (g.m.gun) g.m.gun.rotation.x = 0;
  return t;
}
function unhitch(t) {
  const i = TOW.indexOf(t); if (i >= 0) TOW.splice(i, 1);
  if (ARTY.gTow === t) { ARTY.gTow = null; if (typeof netLive === 'function' && netLive()) NET.ev.push(['tw', t.g.hid || 0, t.v.id, 0]); return; }
  t.g.towBy = null; if (t.g.alive) t.g.crew = t.crew;
}
function towKey() {
  const v = PL.veh, cur = towOf(v);
  if (cur) { unhitch(cur); SND.clank(v.pos); HUD.msg(tr('towOff')); return; }
  if (!canTow(v)) return;
  if (Math.abs(v.speed) > 2) { HUD.msg(tr('towFast')); return; }
  const g = towFind(v); if (!g) { HUD.msg(tr('towNone')); return; }
  if (g.mirror) {   // a guest and the host's gun: the host tows it behind our machine and we see it in his updates
    if (typeof netLive !== 'function' || !netLive()) return;
    NET.ev.push(['tw', g.hid || 0, v.id, 1]); ARTY.gTow = { v, g, net: true };
  } else hitch(v, g);
  SND.clank(v.pos); HUD.msg(tr('towOn'));
}
// the gun follows the hook on a rigid bar, like a trailer
function towStep(t) {
  const v = t.v, g = t.g, H = HOW[g.type];
  if (!v.alive || !g.alive || g.player && !t.ride || !UNITS.includes(v) || !UNITS.includes(g)) { unhitch(t); if (v === PL.veh) HUD.msg(tr('towOff')); return; }
  if (t.net) return;
  const R = towHook(v, _hk), L = Math.abs(H.hitch), dx = R.x - g.pos.x, dz = R.z - g.pos.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
  g.pos.x = R.x - ux * L; g.pos.z = R.z - uz * L;
  g.yaw = H.hitch < 0 ? Math.atan2(-ux, -uz) : Math.atan2(ux, uz);
  if (g.m.turret) g.m.turret.rotation.y = 0; if (g.m.gun) g.m.gun.rotation.x = 0;
  placeVeh(g, 0);
}
// the host: a guest hitches or sets down one of our guns behind his machine
function towNet(c, e) {
  if (typeof netUnit !== 'function') return;
  const g = netUnit(e[1]), a = NET.av.get(c.peer + ':' + e[2]); if (!g || !HOW[g.type]) return;
  const cur = TOW.find(t => t.g === g);
  if (e[3]) { if (!cur && a && a.alive && g.alive && !g.player) hitch(a, g); }
  else if (cur) unhitch(cur);
}
function towPrompt(V) {
  if (HOW[V.type] && V.player) return ' · U — ' + tr(TC.u && TC.g === V ? (TC.stage === 'go' ? 'towStopKey' : 'towCancelKey') : 'towCallKey');
  if (!canTow(V)) return '';
  return towOf(V) ? ' · H — ' + tr('towOffKey') : towFind(V) ? ' · H — ' + tr('towOnKey') : '';
}
const _artyKey = playerKey;
playerKey = function (code) {
  if (code === 'KeyH' && GAME.state === 'play' && PL.body && PL.body.alive && PL.veh && canTow(PL.veh)) { towKey(); return; }
  if (code === 'KeyU' && GAME.state === 'play' && PL.body && PL.body.alive && PL.veh && HOW[PL.veh.type]) { towCallKey(); return; }
  return _artyKey(code);
};

// ======================= CALLING A TRACTOR (U at the gun) =======================
// Sitting at a D-30 (or an M101) U opens the map: LMB — where to take the gun, RMB — to the nearest friendlies. A ZIL
// (the mujahideen get a pickup) drives up, backs onto the gun, hooks it with you on it and tows it there, then sets it
// down and goes back to the battle. U on the way — unhitch right here; U before it hooks — never mind.
const TC = { u: null, g: null, stage: '', t: 0, cd: 0, dest: null, end: null, best: 1e9, bestT: 0, k: 0 };
const TC_CD = 60;
const tcName = s => tr(s === 'muj' ? 'towPick' : 'towZil');
function towCallKey() {
  const g = PL.veh;
  if (TC.u && TC.g === g) {
    if (TC.stage === 'go') { const t = TOW.find(t => t.g === g); if (t) unhitch(t); SND.clank(g.pos); HUD.radio(tr('towStop')); }
    else HUD.msg(tr('towCancel'));
    tcRelease(); return;
  }
  if (MP.client) { HUD.msg(tr('towNotGuest')); return; }
  if (PL.callMap === 'tow') { PL.callMap = null; SND.click(); return; }
  if (TC.u) { HUD.msg(tr('towBusy')); return; }
  const now = GAME.t || 0;
  if (TC.cd > now) { HUD.msg(tr('towCdM').replace('%', Math.ceil(TC.cd - now))); return; }
  if (g.towBy) return;
  const s = 640 / (WORLD.play * 2.1);
  PL.callMap = 'tow'; PL.artyMap = false; PL.mapCur = { x: clamp(320 + g.pos.x * s, 0, 640), y: clamp(320 + g.pos.z * s, 0, 640) };
  SND.click();
}
// where the truck's back must stand to hook the gun: on its towing eye, facing away from it
function tcPose(g, extra) {
  const H = HOW[g.type], ux = -Math.sin(g.yaw) * Math.sign(-H.hitch), uz = -Math.cos(g.yaw) * Math.sign(-H.hitch), L = Math.abs(H.hitch);
  const k = L + (TC.u ? TC.u.m.half.z : 3) + 0.4 + extra;
  return { x: g.pos.x + ux * k, z: g.pos.z + uz * k, yaw: Math.atan2(-ux, -uz) };
}
function towCall(pick) {
  const g = PL.veh; if (!g || !HOW[g.type] || TC.u) return;
  const side = PL.side, p = g.pos;
  let D = evacDest(p, side);
  if (pick) {
    if (Math.hypot(pick.x - p.x, pick.z - p.z) < 100) { HUD.msg(tr('towNear')); return; }
    if (evacWet(pick.x, pick.z)) { HUD.msg(tr('evacWater')); return; }
    D = { x: pick.x, z: pick.z, r: 20, name: tr('evacPoint'), pick: true };
  }
  if (!D) { HUD.msg(tr('evacNone')); return; }
  const F = evacDest(p, side) || D, dx = F.x - p.x, dz = F.z - p.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  let s = null;
  for (const k of [320, 240, 420, 180, 120]) { const kk = Math.min(k, L * 0.9), q = freeSpot(p.x + ux * kk, p.z + uz * kk, 25); if (!evacWet(q.x, q.z)) { s = q; break; } }
  if (!s) s = freeSpot(p.x + ux * 150, p.z + uz * 150, 40);
  const u = addVeh(truckOf('zil', side), side, s.x, s.z, Math.atan2(ux, uz));
  u.evac = true; u.crew = true;
  Object.assign(TC, { u, g, stage: 'come', t: 0, dest: D, end: null, best: 1e9, bestT: 0, k: 0, cd: (GAME.t || 0) + TC_CD });
  const P = tcPose(g, 10), A = u.ai; A.path = [V3(P.x, 0, P.z)]; A.pi = 0; A.go = true; A.spd = 0.9; A.bt = 999; A.halt = false;
  HUD.radio(tr('towComing').replace('%', tcName(side))); SND.click();
}
function tcRelease() {
  const u = TC.u; TC.u = null; TC.g = null; TC.stage = '';
  if (!u || !u.alive || !UNITS.includes(u)) return;
  const t = TOW.find(t => t.v === u); if (t) unhitch(t);
  u.ai.halt = false; u.evac = false;
  if (MISSION && MISSION.pts && MISSION.pts.length) { u.ai.bt = 0; orderUnit(u); } else u.ai.go = false;
}
function tcUpdate(dt) {
  const u = TC.u; if (!u) return;
  const g = TC.g, A = u.ai; TC.t += dt;
  if (!u.alive || !UNITS.includes(u)) { HUD.radio(tr('towLost')); tcRelease(); return; }
  if (!g.alive || !UNITS.includes(g)) { tcRelease(); return; }
  if (TC.stage === 'come') {
    if (g.towBy) { tcRelease(); return; }
    const P = tcPose(g, 10), d = Math.hypot(P.x - u.pos.x, P.z - u.pos.z);
    if (d < TC.best - 3) { TC.best = d; TC.bestT = TC.t; }
    else if (TC.t - TC.bestT > 20 && d > 30) {   // stuck in the hills: it finds another way round
      const q = freeSpot(P.x + (u.pos.x - P.x) * 25 / d, P.z + (u.pos.z - P.z) * 25 / d, 12);
      if (!evacWet(q.x, q.z)) { u.pos.set(q.x, q.y, q.z); u.speed = 0; A.stuckT = 0; A.revT = 0; TC.best = 25; TC.bestT = TC.t; }
    }
    if (d < 10 || A.pi >= A.path.length && d < 40) {   // there: it backs onto the gun
      A.halt = true; TC.stage = 'back'; TC.k = 0; TC.from = { x: u.pos.x, z: u.pos.z, yaw: u.yaw };
      HUD.radio(tr('towHooking').replace('%', tcName(u.side)));
    } else if (TC.t > EVAC_COME) { HUD.radio(tr('towLeft')); tcRelease(); }
    return;
  }
  if (TC.stage === 'back') {
    TC.k = Math.min(1, TC.k + dt / 3.5); const e = TC.k * TC.k * (3 - 2 * TC.k), F = TC.from, P = tcPose(g, 0);
    u.pos.x = lerp(F.x, P.x, e); u.pos.z = lerp(F.z, P.z, e); u.yaw = F.yaw + wrapA(P.yaw - F.yaw) * e; u.speed = -1.2 * (1 - e); placeVeh(u, dt);
    if (TC.k >= 1) {
      u.speed = 0; const t = hitch(u, g); t.ride = true; SND.clank(g.pos);
      const D = TC.dest, p = u.pos, dx = p.x - D.x, dz = p.z - D.z, L = Math.hypot(dx, dz) || 1, k = Math.min(L, D.pick ? 0 : D.r * 0.6 + 8), e2 = V3(D.x + dx / L * k, 0, D.z + dz / L * k);
      TC.end = e2; A.halt = false; A.go = true; A.spd = 0.8; A.path = []; A.pi = 0; A.stuckT = 0;
      if (Math.abs(e2.z - p.z) > 220 && Math.abs(p.x - roadX(p.z)) < 160) { const rp = roadPath(p.z, e2.z + Math.sign(p.z - e2.z) * 60); for (let i = 3; i < rp.length; i += 5) A.path.push(rp[i]); }
      A.path.push(e2); TC.stage = 'go'; TC.t = 0;
      HUD.radio(tr('towGo').replace('%', D.name || ''));
    }
    return;
  }
  if (TC.stage === 'go') {
    if (!TOW.some(t => t.v === u && t.g === g)) { tcRelease(); return; }
    const e = TC.end, d = Math.hypot(e.x - u.pos.x, e.z - u.pos.z);
    if (d < 12 || A.pi >= A.path.length) {
      A.halt = true; u.speed = 0; const t = TOW.find(t => t.g === g); if (t) unhitch(t); SND.clank(g.pos);
      HUD.radio(tr('towThere')); tcRelease();
    }
  }
}
// the gun on the hook does not fire
const _tcPlayer = updatePlayer;
updatePlayer = function (dt) {
  if (PL.veh && HOW[PL.veh.type] && PL.veh.towBy) {
    if (MOUSE.l && !PL.tcHeld) HUD.msg(tr('towNoFire')); PL.tcHeld = MOUSE.l;
    MOUSE.l = false; PL.artyMap = false; PL.artyTgt = null;
  }
  _tcPlayer(dt);
};

// ======================= THE FIRE MISSION (P on foot) =======================
function artyCan() {
  const now = GAME.t || 0;
  if (ARTY.cd > now) { HUD.msg(tr('artyCd').replace('%', Math.ceil(ARTY.cd - now))); return false; }
  return true;
}
function artyGuns(p) {
  if (MP.client) return [];
  return UNITS.filter(u => (HOW[u.type] || u.S && u.S.spg) && u.alive && u.crew && u.side === PL.side && !u.towBy && !u.player && !u.mirror && !u.remote && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) <= (u.S.arty || u.S.how).range)
    .sort((a, b) => a.pos.distanceToSquared(p) - b.pos.distanceToSquared(p)).slice(0, 3);
}
function artyCall(pick) {
  if (!PL.body || !PL.body.alive || !artyCan()) return;
  const d = Math.hypot(pick.x - PL.body.pos.x, pick.z - PL.body.pos.z);
  if (d < ARTY_MIN) { HUD.msg(tr('artyClose')); return; }
  const p = V3(pick.x, heightAt(pick.x, pick.z), pick.z);
  ARTY.cd = (GAME.t || 0) + ARTY_CD; PL.smoke = { p, t: 35 }; SND.click();
  const guns = artyGuns(p);
  if (guns.length) {   // our own guns on the map take it: they turn, rise and fire
    const per = Math.ceil(ARTY_N / guns.length);
    guns.forEach((u, i) => {
      const A = u.S.arty || u.S.how, dd = Math.hypot(p.x - u.pos.x, p.z - u.pos.z);
      u.salvo = per; u.salvoT = 1 + i * 0.7; u.salvoAt = p.clone(); u.reload = per * A.rate + A.reload; u.artyShots = (u.artyShots || 0) + 1;
      if (u.m.turret) u.m.turret.rotation.y = wrapA(Math.atan2(-(p.x - u.pos.x), -(p.z - u.pos.z)) - u.yaw);
      if (u.m.gun) u.m.gun.rotation.x = u.S.arty ? artyElev(u, dd) : 0.5;
    });
    const far = Math.max(...guns.map(u => Math.hypot(p.x - u.pos.x, p.z - u.pos.z)));
    HUD.radio(tr('artyGuns').replace('%', guns.length).replace('#', Math.ceil(2.5 + far / 330)));
  } else {   // the battery in the rear, off the map
    for (let i = 0; i < ARTY_N; i++) ARTY.q.push({ t: 7 + i * rand(0.5, 1.1), p: p.clone() });
    HUD.radio(tr(PL.side === 'muj' ? 'artyCalledM' : 'artyCalled'));
  }
  if (PL.side === 'sov') RADIO.shout('Огонь по квадрату! Батарея, огонь!');
}
// a shell of the rear battery: it comes in from our side of the map on a steep arc
function artyShell(p) {
  const tx = p.x + rand(-1, 1) * ARTY_SPREAD, tz = p.z + rand(-1, 1) * ARTY_SPREAD, ty = heightAt(tx, tz);
  const b = MAP.bases[PL.side] || { x: tx, z: tz + 1000 }, dx = tx - b.x, dz = tz - b.z, L = Math.hypot(dx, dz) || 1;
  const s = V3(tx - dx / L * 260, ty + 380, tz - dz / L * 260), t = 3.2, G = PSPEC.h122.g;
  const v = V3((tx - s.x) / t, (ty - s.y) / t + 0.5 * G * t, (tz - s.z) / t);
  launch(PL.side === 'muj' ? 'h105' : 'h122', s, v, PL.body || { side: PL.side });
  SND.whoosh(V3(tx, ty + 30, tz));
}

// ---- every frame ----
function artyUpdate(dt) {
  if (GAME.state !== 'play') return;
  for (let i = ARTY.q.length - 1; i >= 0; i--) { const s = ARTY.q[i]; if ((s.t -= dt) <= 0) { ARTY.q.splice(i, 1); artyShell(s.p); } }
  tcUpdate(dt);
  for (const t of [...TOW]) towStep(t);
  if (ARTY.gTow) { const t = ARTY.gTow; if (!t.v.alive || !t.g.alive || !UNITS.includes(t.g)) unhitch(t); }
}
function artyClear() { ARTY.q.length = 0; ARTY.cd = 0; ARTY.gTow = null; TOW.length = 0; TC.u = null; TC.g = null; TC.stage = ''; TC.cd = 0; }

// ======================= TEXT =======================
const ARTY_STR = {
  ru: {
    veh_d30: 'гаубица Д-30 (122 мм)', veh_m101: 'гаубица M101 (105 мм)',
    towOn: 'Пушка прицеплена — вези её. H — отцепить', towOff: 'Пушка отцеплена', towFast: 'Остановись, чтобы прицепить пушку',
    towNone: 'Сзади нет пушки — подъедь задом к Д-30 или M101', towOnKey: 'прицепить пушку', towOffKey: 'отцепить пушку',
    emap_arty: 'Мышь — куда бить · ЛКМ — огонь · ПКМ или P — отмена', artyCd: 'Артиллерия занята: ещё % с',
    artyClose: 'Слишком близко — ближе 80 м накроет и тебя', artyCalled: 'Батарея Д-30 приняла цель. Снаряды в пути — держись подальше от дыма',
    artyCalledM: 'Наши пушки приняли цель. Снаряды в пути — держись подальше от дыма', artyGuns: 'Орудий у цели: %. Выстрел! Подлёт # с',
    towCallKey: 'вызвать тягач', towStopKey: 'отцепить здесь', towCancelKey: 'отменить тягач', towZil: 'ЗИЛ-131', towPick: 'Грузовик M35',
    towMap: 'ТЯГАЧ: мышь — куда везти · ЛКМ — туда · ПКМ — к ближайшим своим · U — отмена',
    towComing: '% едет за пушкой — жди на месте', towHooking: '% сдаёт задом и цепляет пушку', towGo: 'Пушка на крюке — везём: %',
    towThere: 'Приехали. Пушка отцеплена — к бою!', towStop: 'Пушку отцепили здесь', towLost: 'Тягач уничтожен', towLeft: 'Тягач не смог доехать',
    towCancel: 'Тягач отменён', towNotGuest: 'Тягач вызывает только хост', towCdM: 'Тягач будет через % с', towBusy: 'Тягач уже в пути',
    towNoFire: 'Пушка на крюке — стрелять нельзя (U — отцепить)', towNear: 'Слишком близко — выбери место дальше 100 м',
  },
  uk: {
    veh_d30: 'гаубиця Д-30 (122 мм)', veh_m101: 'гаубиця M101 (105 мм)',
    towOn: 'Гармату причеплено — вези її. H — відчепити', towOff: 'Гармату відчеплено', towFast: 'Зупинись, щоб причепити гармату',
    towNone: 'Позаду немає гармати — під\'їдь задом до Д-30 або M101', towOnKey: 'причепити гармату', towOffKey: 'відчепити гармату',
    emap_arty: 'Миша — куди бити · ЛКМ — вогонь · ПКМ або P — скасувати', artyCd: 'Артилерія зайнята: ще % с',
    artyClose: 'Занадто близько — ближче 80 м накриє і тебе', artyCalled: 'Батарея Д-30 прийняла ціль. Снаряди в дорозі — тримайся подалі від диму',
    artyCalledM: 'Наші гармати прийняли ціль. Снаряди в дорозі — тримайся подалі від диму', artyGuns: 'Гармат по цілі: %. Постріл! Підліт # с',
    towCallKey: 'викликати тягач', towStopKey: 'відчепити тут', towCancelKey: 'скасувати тягач', towZil: 'ЗІЛ-131', towPick: 'Вантажівка M35',
    towMap: 'ТЯГАЧ: миша — куди везти · ЛКМ — туди · ПКМ — до найближчих своїх · U — скасувати',
    towComing: '% їде по гармату — чекай на місці', towHooking: '% здає задом і чіпляє гармату', towGo: 'Гармата на гаку — веземо: %',
    towThere: 'Приїхали. Гармату відчеплено — до бою!', towStop: 'Гармату відчепили тут', towLost: 'Тягач знищено', towLeft: 'Тягач не зміг доїхати',
    towCancel: 'Тягач скасовано', towNotGuest: 'Тягач викликає лише хост', towCdM: 'Тягач буде через % с', towBusy: 'Тягач уже в дорозі',
    towNoFire: 'Гармата на гаку — стріляти не можна (U — відчепити)', towNear: 'Занадто близько — обери місце далі 100 м',
  },
  en: {
    veh_d30: 'D-30 howitzer (122 mm)', veh_m101: 'M101 howitzer (105 mm)',
    towOn: 'Gun hitched — tow it. H — unhitch', towOff: 'Gun unhitched', towFast: 'Stop to hitch the gun',
    towNone: 'No gun behind you — back up to a D-30 or an M101', towOnKey: 'hitch the gun', towOffKey: 'unhitch the gun',
    emap_arty: 'Mouse — where to hit · LMB — fire · RMB or P — cancel', artyCd: 'Artillery busy: % s more',
    artyClose: 'Too close — under 80 m it hits you too', artyCalled: 'D-30 battery has the target. Shells on the way — keep clear of the smoke',
    artyCalledM: 'Our guns have the target. Shells on the way — keep clear of the smoke', artyGuns: 'Guns on target: %. Shot out! Impact in # s',
    towCallKey: 'call a tractor', towStopKey: 'unhitch here', towCancelKey: 'cancel the tractor', towZil: 'ZIL-131', towPick: 'The M35 truck',
    towMap: 'TRACTOR: mouse — where to · LMB — there · RMB — to the nearest friendlies · U — cancel',
    towComing: '% is coming for the gun — wait here', towHooking: '% backs up and hooks the gun', towGo: 'Gun on the hook — moving out: %',
    towThere: 'We are there. Gun unhitched — fight!', towStop: 'Gun unhitched here', towLost: 'Tractor destroyed', towLeft: 'The tractor could not get through',
    towCancel: 'Tractor cancelled', towNotGuest: 'Only the host can call the tractor', towCdM: 'Tractor available in % s', towBusy: 'The tractor is already on its way',
    towNoFire: 'The gun is on the hook — cannot fire (U — unhitch)', towNear: 'Too close — pick a place over 100 m away',
  },
};

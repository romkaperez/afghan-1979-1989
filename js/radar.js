'use strict';
// ======================= RADAR MISSILES AND THE ANTIPODE =======================
// R-3R, R-23R, R-40R and AIM-7 fly on the echo of the launching fighter's radar: it has to keep the target in front of its nose until the
// hit. The AIM-54 switches its own radar on for the last kilometres. H fires one (5 selects them). Flares are useless; F throws
// chaff as well, and it works when the target flies across the missile's line.
// The antipode: the ground, and the sea much better, mirrors the echo. A target under 100 m over the sea (60 m over the ground) has
// a twin as deep below the surface as it flies above it; the seeker jumps between the two and may dive after the twin.
// Shot from high above, the twin is far to the side and the seeker is not fooled.
const RAD = { cone: Math.cos(60 * Math.PI / 180), lost: 1.2, sea: 100, land: 60, kSea: 0.95, kLand: 0.6, fix: 450, mine: null, evade: 0.45 };
function radMesh(L, r, col, fin) {
  const g = new THREE.Group(), m = smat(col); tubeZ(g, r, L, m, 0, 0, 0, 10); part(g, new THREE.ConeGeometry(r, r * 5, 10), smat(0xc9c4b2), 0, 0, -L / 2 - r * 2.5, -Math.PI / 2);
  for (let i = 0; i < 2; i++) { part(g, BOX(fin, 0.02, L * 0.16), m, 0, 0, L * 0.4, 0, 0, i * Math.PI / 2 + Math.PI / 4); part(g, BOX(fin * 0.9, 0.02, L * 0.12), m, 0, 0, -L * 0.05, 0, 0, i * Math.PI / 2 + Math.PI / 4); }
  return g;
}
for (const [k, v, range, dmg, load, life, act, L, r, col, fin] of [
  ['r3r', 650, 4500, 650, 25, 9, 0, 3.4, 0.064, 0xb9bbb4, 0.55], ['r23r', 800, 7000, 850, 32, 11, 0, 4.4, 0.1, 0xb9bbb4, 0.9], ['r40r', 950, 9000, 1100, 28, 12, 0, 6, 0.17, 0xc2c3bc, 1.3],
  ['aim7', 820, 7500, 850, 32, 11, 0, 3.6, 0.1, 0xd8d8d2, 0.95], ['aim54', 1050, 13000, 1200, 26, 15, 3500, 4, 0.19, 0xdcdcd6, 0.9]]) {
  PSPEC[k] = { v, range, act, load, g: 0, size: 2.4, r: 9, dmg, kind: 'heat', life, trail: 1, guided: 'radar', fuse: 14, mesh: () => radMesh(L, r, col, fin) }; PHP[k] = 60;
}
for (const [t, k, n, a] of [['mig23', 'r23r', 2, 2], ['mig25', 'r40r', 2, 2], ['f4', 'aim7', 2, 4], ['f14', 'aim54', 4, 2], ['f16', 'aim7', 2, 4], ['mig21', 'r3r', 0, 4]]) Object.assign(VSPEC[t], { radK: k, rad: n, aam: a });

// ---- the loads ----
const radArm = (t, id, A) => { const l = ARMS[t], i = l.findIndex(a => a.id === id); if (i >= 0) l[i] = A; else l.splice(1, 0, A); };
radArm('mig23', 'cap', BA_('Р-23Р ×2 (радар), Р-60 ×2 — истребитель', 'Р-23Р ×2 (радар), Р-60 ×2 — винищувач', 'R-23R ×2 (radar), R-60 ×2 — fighter', { id: 'cap', m: 2, a: 2 }));
radArm('mig25', 'cap4', BA_('Р-40Р ×4 (радар) — дальний перехват', 'Р-40Р ×4 (радар) — далеке перехоплення', 'R-40R ×4 (radar) — long-range interceptor', { id: 'cap4', m: 4 }));
radArm('mig25', 'cap', BA_('Р-40Р ×2 (радар), Р-40Т ×2 (тепло) — перехватчик', 'Р-40Р ×2 (радар), Р-40Т ×2 (тепло) — перехоплювач', 'R-40R ×2 (radar), R-40T ×2 (heat) — interceptor', { id: 'cap', m: 2, a: 2 }));
radArm('mig21', 'rad', BA_('Р-3Р ×2 (радар), Р-60 ×2', 'Р-3Р ×2 (радар), Р-60 ×2', 'R-3R ×2 (radar), R-60 ×2', { id: 'rad', m: 2, a: 2 }));
radArm('f14', 'spar', BA_('AIM-7 «Спэрроу» ×4 (радар), AIM-9 ×2', 'AIM-7 «Сперроу» ×4 (радар), AIM-9 ×2', 'AIM-7 Sparrow ×4 (radar), AIM-9 ×2', { id: 'spar', m: 4, mk: 'aim7', a: 2 }));
radArm('f14', 'cap', BA_('AIM-54 «Феникс» ×4 (радар, сами доводятся), AIM-9 ×2', 'AIM-54 «Фенікс» ×4 (радар, самі доводяться), AIM-9 ×2', 'AIM-54 Phoenix ×4 (radar, active seeker), AIM-9 ×2', { id: 'cap', m: 4, a: 2 }));
radArm('f4', 'cap', BA_('AIM-7 ×2 (радар), AIM-9 ×4 — истребитель', 'AIM-7 ×2 (радар), AIM-9 ×4 — винищувач', 'AIM-7 ×2 (radar), AIM-9 ×4 — fighter', { id: 'cap', m: 2, a: 4 }));
radArm('f4', 'spar', BA_('AIM-7 «Спэрроу» ×4 (радар), AIM-9 ×2', 'AIM-7 «Сперроу» ×4 (радар), AIM-9 ×2', 'AIM-7 Sparrow ×4 (radar), AIM-9 ×2', { id: 'spar', m: 4, a: 2 }));
radArm('f16', 'spar', BA_('AIM-7 «Спэрроу» ×2 (радар), AIM-9 ×4', 'AIM-7 «Сперроу» ×2 (радар), AIM-9 ×4', 'AIM-7 Sparrow ×2 (radar), AIM-9 ×4', { id: 'spar', m: 2, a: 4 }));

// ---- the antipode ----
function radSurf(p) { const w = waterAt(p.x, p.z); return w > -1e8 ? Math.max(w, heightAt(p.x, p.z)) : heightAt(p.x, p.z); }
// how strongly the mirrored echo shows from this place, 0..1
function radMirror(from, tp) {
  const sea = waterAt(tp.x, tp.z) > -1e8, lim = sea ? RAD.sea : RAD.land, H = tp.y - radSurf(tp); if (H > lim) return 0;
  const down = Math.atan2(from.y - tp.y, Math.hypot(from.x - tp.x, from.z - tp.z));
  return (sea ? RAD.kSea : RAD.kLand) * (1 - smooth(lim * 0.4, lim, H)) * (1 - smooth(0.35, 0.75, down));
}
const _rA = V3(), _rB = V3(), _rC = V3();
// the radar of a fighter sees the target: no hill in between (asked a few times a second)
function radSees(u, t) {
  const L = u.radL || (u.radL = new Map()), c = L.get(t), now = GAME.t || 0; if (c && now >= c.t && now - c.t < 0.3) return c.v;
  if (L.size > 60) L.clear();
  _rA.copy(u.pos); _rC.copy(t.pos); _rC.y += 1; const v = losClear(_rA, _rC); L.set(t, { t: now, v }); return v;
}
const radCone = (u, t) => _rA.copy(t.pos).sub(u.pos).normalize().dot(_rB.set(0, 0, -1).applyEuler(u.root.rotation));
const radMine = p => !!(p.owner && p.owner.player);
function radLose(p, why) { p.target = null; if (radMine(p)) { HUD.msg(tr(why)); SND.beep(300, 0.3); } }
function radSteer(p, dt) {
  const T = p.target, S = p.S, O = p.owner; if (!T) return;
  if (!T.alive && !T.falling) { p.target = null; return; }
  if (p.htP && dt > 0) { _rA.copy(T.pos).sub(p.htP).divideScalar(dt); if (p.htV) p.htV.lerp(_rA, Math.min(1, dt * 6)); else p.htV = _rA.clone(); p.htP.copy(T.pos); } else p.htP = T.pos.clone();
  const d = p.pos.distanceTo(T.pos);
  if (S.act && d < S.act && !p.act) { p.act = true; if (radMine(p)) HUD.msg(tr('radAct')); }
  if (!p.act) {   // the echo of the launching aircraft's radar
    const ok = O && O.alive && !O.falling && radCone(O, T) > RAD.cone && radSees(O, T);
    p.dark = ok ? 0 : (p.dark || 0) + dt; if (p.dark > RAD.lost) { radLose(p, 'radLost'); return; }
  }
  // chaff: one try for every burst, good only across the missile's line
  const ft = T.flareT || 0, burst = ft > (p.htF ?? 0) + 0.5; p.htF = ft;
  if (burst && p.htV && d < 5000) {
    const v = p.htV.length(), c = v > 3 ? Math.abs(_rA.copy(T.pos).sub(p.pos).dot(p.htV)) / (d * v) : 1, beam = Math.sqrt(Math.max(0, 1 - c * c));
    if (Math.random() < 0.08 + 0.6 * beam ** 4) { if (T.player) HUD.msg(tr('radChaff')); radLose(p, 'radChaffed'); return; }
    if (T.player) HUD.msg(tr('radNoChaff'));
  }
  // the seeker jumps between the target and its twin under the surface; close in they part and it stays with one
  if ((p.apT = (p.apT || 0) - dt) <= 0 && !p.apFix) {
    p.apT = rand(0.4, 0.8); p.apOn = Math.random() < radMirror(p.pos, T.pos); if (d < Math.max(RAD.fix, S.v * 0.9)) p.apFix = true;
    if (p.apOn && !p.apSaid) { p.apSaid = true; if (radMine(p)) HUD.msg(tr('apSee')); else if (T.player) HUD.msg(tr('apYou')); }
  }
  p.ap = lerp(p.ap || 0, p.apOn ? 1 : 0, Math.min(1, dt * 5));
  const at = unitCenter(T, _rC); at.y -= 2 * (at.y - radSurf(T.pos)) * p.ap;
  // the lead is reckoned by the closing speed: less against a target that comes head-on
  const v = p.htV && _rA.copy(p.htV), sp = p.vel.length() || 1; if (v) v.multiplyScalar(clamp(sp / Math.max(sp * 0.4, sp - _rB.copy(at).sub(p.pos).normalize().dot(p.htV)), 0.5, 1.6));
  if (!heatSteer(p, at, v || null, dt)) { if (T.player) HUD.msg(tr('radPast')); p.target = null; }
}
const _radExpl = explode;
explode = function (p, at, hit) {
  if (p.S.guided === 'radar' && p.apOn && p.target && !(hit && hit.type === 'unit')) { if (radMine(p)) HUD.msg(tr('apMiss')); else if (p.target.player) HUD.msg(tr('apSave')); }
  return _radExpl(p, at, hit);
};

// ---- the launch ----
const _radFire = airFire;
airFire = function (u, what, aimP, target = null) {
  if (what !== 'rad') return _radFire(u, what, aimP, target);
  if (!(u.ammoM > 0) || !target || u.mgT > 0 || !PSPEC[u.radK]) return; u.mgT = 0.6; u.ammoM--;
  const o = V3(u.ammoM % 2 ? -2.6 : 2.6, -1, 0).applyEuler(u.root.rotation).add(u.pos), p = launch(u.radK, o, V3(0, 0, -1).applyEuler(u.root.rotation).multiplyScalar(u.speed + 80), u, target);
  if (u.player) HUD.msg(tr(p.S.act ? 'radGoA' : 'radGo'));
  if (target.player) { HUD.warn(tr('radWarn')); COCKPIT.say('missile'); }
  else if (target.ai && Math.random() < RAD.evade) { target.ai.radP = p; target.ai.radF = rand(900, 2000); }
  return p;
};
// ---- the other pilots: a shot from far away, and down to the deck when one is fired at them ----
const _radJet = battleJet;
battleJet = function (u, dt, ground) {
  const A = u.ai, p = A.radP;
  if (p) {
    if (p.target !== u || !PROJ.includes(p)) A.radP = null;
    else {
      const dx = u.pos.x - p.pos.x, dz = u.pos.z - p.pos.z, L = Math.hypot(dx, dz) || 1; if (!A.radS) A.radS = -Math.sin(u.yaw) * dz + Math.cos(u.yaw) * dx > 0 ? 1 : -1;
      if (L < A.radF) { A.radF = 0; u.flareT = 3; }
      airMove(u, dt, V3(u.pos.x + dz / L * 900 * A.radS, ground + 32, u.pos.z - dx / L * 900 * A.radS), u.S.maxV, 1.7);   // across its line and low
      if (u.pos.y < ground + 25) { u.pos.y = ground + 25; if (u.vel.y < 0) u.vel.y = 0; } return;
    }
  } else A.radS = 0;
  _radJet(u, dt, ground);
  const T = A.air; if (!(u.ammoM > 0) || (A.radT = (A.radT ?? rand(1, 5)) - dt) > 0 || !T || !T.alive) return; A.radT = 0.5;
  const S = PSPEC[u.radK], d = T.pos.distanceTo(u.pos); if (d < 900 || d > Math.min(S.range * 0.8, 7000) || radCone(u, T) < 0.9 || !radSees(u, T)) return;
  if (Math.random() < radMirror(u.pos, T.pos)) { A.radT = 3; return; }   // he sees the double echo and waits
  A.radT = rand(12, 20) / DIFF.acc; airFire(u, 'rad', null, T);
};

// ---- the line under the crosshair ----
function radNote(V) {
  RAD.mine = V ? PROJ.find(p => p.S.guided === 'radar' && p.owner === V && p.target) || null : null; if (!V || !isAir(V)) return '';
  let s = ''; const T = PL.lockU;
  if (RAD.mine) s += ' · ' + tr(RAD.mine.act ? 'radFlyA' : 'radFly') + ' ' + (RAD.mine.pos.distanceTo(RAD.mine.target.pos) / 1000).toFixed(1) + ' ' + tr('u_km');
  if (PL.sel === 'rad' && T) { s += ' · ' + (T.pos.distanceTo(V.pos) / 1000).toFixed(1) + ' ' + tr('u_km'); if (radMirror(V.pos, T.pos) > 0.2) s += ' · ⚠ ' + tr('apNote').replace('%', Math.max(0, Math.round(T.pos.y - radSurf(T.pos)))); }
  return s;
}

// ======================= TEXT =======================
const RAD_STR = {
  ru: { rm_r3r: 'Р-3Р', rm_r23r: 'Р-23Р', rm_r40r: 'Р-40Р', rm_aim7: 'AIM-7', rm_aim54: 'AIM-54', radGo: 'Пуск! Держи цель перед носом, радар ведёт ракету', radGoA: 'Пуск! Держи цель, пока ракета не включит свой радар', radAct: 'Ракета включила свой радар, можно отворачивать', radLost: 'Радар потерял цель, ракета ушла',
    radWarn: 'РАДАРНАЯ РАКЕТА! УХОДИ ВНИЗ, ПОПЕРЁК + F', radChaff: 'Диполи сработали, ракета потеряла тебя!', radNoChaff: 'Диполи не помогли: лети поперёк или прижмись к поверхности', radChaffed: 'Ракета ушла на диполи', radPast: 'Ракета проскочила мимо', radFly: 'РАКЕТА ВЕДЁТСЯ', radFlyA: 'РАКЕТА САМА',
    apSee: 'АНТИПОД: ракета видит отражение цели', apYou: 'АНТИПОД: ракета видит твоё отражение, держись низко!', apMiss: 'Ракета ушла в антипод, цель летит слишком низко', apSave: 'Ракета ушла в твоё отражение!', apNote: 'АНТИПОД: цель на высоте % м, зайди сверху', seaDeep: 'Слишком глубоко для этой машины' },
  uk: { rm_r3r: 'Р-3Р', rm_r23r: 'Р-23Р', rm_r40r: 'Р-40Р', rm_aim7: 'AIM-7', rm_aim54: 'AIM-54', radGo: 'Пуск! Тримай ціль перед носом, радар веде ракету', radGoA: 'Пуск! Тримай ціль, поки ракета не увімкне свій радар', radAct: 'Ракета увімкнула свій радар, можна відвертати', radLost: 'Радар загубив ціль, ракета пішла',
    radWarn: 'РАДАРНА РАКЕТА! ВНИЗ, УПОПЕРЕК + F', radChaff: 'Диполі спрацювали, ракета загубила тебе!', radNoChaff: 'Диполі не допомогли: лети впоперек або притиснись до поверхні', radChaffed: 'Ракета пішла на диполі', radPast: 'Ракета проскочила повз', radFly: 'РАКЕТА ВЕДЕТЬСЯ', radFlyA: 'РАКЕТА САМА',
    apSee: 'АНТИПОД: ракета бачить відбиття цілі', apYou: 'АНТИПОД: ракета бачить твоє відбиття, тримайся низько!', apMiss: 'Ракета пішла в антипод, ціль летить надто низько', apSave: 'Ракета пішла у твоє відбиття!', apNote: 'АНТИПОД: ціль на висоті % м, зайди зверху', seaDeep: 'Надто глибоко для цієї машини' },
  en: { rm_r3r: 'R-3R', rm_r23r: 'R-23R', rm_r40r: 'R-40R', rm_aim7: 'AIM-7', rm_aim54: 'AIM-54', radGo: 'Fox one! Keep the target ahead, your radar guides the missile', radGoA: 'Launch! Keep the target until the missile turns its own radar on', radAct: 'The missile is on its own radar, you can turn away', radLost: 'The radar lost the target, the missile is gone',
    radWarn: 'RADAR MISSILE! GO LOW, FLY ACROSS + F', radChaff: 'Chaff worked, the missile lost you!', radNoChaff: 'Chaff did not work: fly across its path or hug the surface', radChaffed: 'The missile went for chaff', radPast: 'The missile overshot', radFly: 'GUIDING', radFlyA: 'ACTIVE',
    apSee: 'MULTIPATH: the missile sees the reflection of the target', apYou: 'MULTIPATH: the missile sees your reflection, stay low!', apMiss: 'The missile dived after the reflection, the target is too low', apSave: 'The missile dived after your reflection!', apNote: 'MULTIPATH: target at % m, attack from above', seaDeep: 'Too deep for this vehicle' },
};

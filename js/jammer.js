'use strict';
// ======================= MISSILE JAMMER =======================
// A lamp that blinds missiles: "Shtora"-like lights on the tanks and the missile carriers, "Lipa" / ALQ-144 lamps on the gunships
// and, under the belly, on the Su-25 and the F-14. 6 switches it on for a few seconds, then it cools down. A guided missile of the enemy that comes
// at the vehicle meanwhile loses its target and swerves away; the man who flies one by its camera sees only noise.
// Switched on too late (the missile is a second away) it does not help. Unguided rockets and shells do not care.
// Whoever launched a missile guides it on his own computer, so in a network game the lamp's switching is sent round.
const JAM = { on: 7, cool: 28, R: 900, near: 90, ai: 0.4, swerve: 1.1 };
const JAM_VEH = new Set(['t62', 'm60', 'konkurs', 'm901', 'mi24', 'ah1', 'su25', 'f14']);
const jamHas = u => !!u && u.kind === 'veh' && u.alive && JAM_VEH.has(u.type);
const JAM_M = { off: new THREE.MeshStandardMaterial({ color: 0x4a0e0a, roughness: 0.3 }), on: new THREE.MeshBasicMaterial({ color: 0xff4020 }), glow: null }, JAM_AT = { konkurs: [[0.3, 0.2, -0.22]], m901: [[-0.3, 0.32, -0.3], [0.3, 0.32, -0.3]] };   // (their turrets are too narrow to feel for a place)
function jamGlow() {
  if (JAM_M.glow) return JAM_M.glow;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,190,140,1)'); g.addColorStop(0.3, 'rgba(255,70,30,.6)'); g.addColorStop(1, 'rgba(255,30,10,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return JAM_M.glow = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
}
// where the lamps stand: found once for each type by feeling for the top of the turret or of the fuselage
function jamSpots(u) {
  if (JAM_AT[u.type]) return JAM_AT[u.type];
  const m = u.m, air = isAir(u), low = u.cls === 'plane', par = !air && m.turret || u.root, inv = V3(), ray = new THREE.Raycaster(), box = new THREE.Box3(), out = [];
  u.root.updateMatrixWorld(true); const M4 = par.matrixWorld.clone(), I4 = M4.clone().invert(), skip = o => { for (; o; o = o.parent) if (o === m.rotor || o === m.gun || o === m.tail) return true; return false; };
  par.children.forEach(c => { if (!skip(c)) box.expandByObject(c); }); box.applyMatrix4(I4);
  const w = Math.min(0.62, (box.max.x - box.min.x) * 0.3);
  const spots = air ? [[0, u.cls === 'heli' ? 1.6 : -m.half.z * 0.3]] : [[-w, (box.min.z + box.max.z) / 2 - 0.1], [w, (box.min.z + box.max.z) / 2 - 0.1]];
  for (const [x, z] of spots) {
    ray.set(inv.set(x, low ? box.min.y - 3 : box.max.y + 3, z).applyMatrix4(M4).clone(), V3(0, low ? 1 : -1, 0).transformDirection(M4));
    const h = ray.intersectObject(par, true).find(h => h.object.isMesh && !skip(h.object)); if (h) out.push([x, h.point.applyMatrix4(I4).y, z]);
  }
  return JAM_AT[u.type] = out;
}
function jamFit(u) {
  const air = isAir(u), par = !air && u.m.turret || u.root, k = air ? Math.max(1, u.m.half.z / 11) : 1; u.jamL = []; u.jamG = [];
  for (const [x, y, z] of jamSpots(u)) {
    const g = grp(par, x, y, z); g.scale.setScalar(k); if (u.cls === 'plane') g.rotation.x = Math.PI;   // hangs down
    if (air) { part(g, CYL(0.17, 0.2, 0.12, 14), M.black, 0, 0.05, 0); u.jamL.push(part(g, CYL(0.13, 0.14, 0.26, 14), JAM_M.off, 0, 0.23, 0)); part(g, CYL(0.15, 0.15, 0.05, 14), M.black, 0, 0.38, 0); }
    else { part(g, BOX(0.3, 0.26, 0.24), M.black, 0, 0.12, 0); u.jamL.push(part(g, CYL(0.1, 0.1, 0.03, 16), JAM_M.off, 0, 0.13, -0.13, Math.PI / 2)); }
    const s = new THREE.Sprite(jamGlow()); s.position.set(0, air ? 0.23 : 0.13, air ? 0 : -0.2); s.visible = false; g.add(s); u.jamG.push(s);
  }
}
const _jamVeh = addVeh;
addVeh = function (type, ...a) { const u = _jamVeh(type, ...a); if (JAM_VEH.has(type)) { const q = u.root.position.clone(); jamFit(u); u.root.position.copy(q); } return u; };

function jamOn(u, quiet) {
  if (!jamHas(u) || !quiet && (u.jamCd || 0) > 0) return false;
  u.jamT = JAM.on; u.jamCd = JAM.on + JAM.cool; SND.beep && u === PL.veh && SND.beep(1700, 0.12);
  if (!quiet && MP.on && netLive() && !MP.replay) NET.ev.push(['jm', netSid(u)]);
  return true;
}
// is this missile coming at the vehicle: it heads there and would pass close by
function jamComing(p, u, R) {
  const S = p.S; if (p.blind || p.down || !p.owner || p.owner.side === u.side || !(S.guided === 'heat' || S.guided === 'los' || S.guided === 'fpv')) return false;
  if (S.guided === 'heat' && !p.target) return false;
  _v1.copy(unitCenter(u, _v2)).sub(p.pos); const d = _v1.length(); if (d > R) return false;
  if (p.target) return p.target === u;
  const v = p.vel.length() || 1, along = _v1.dot(p.vel) / v; return along > 0 && Math.sqrt(Math.max(0, d * d - along * along)) < Math.max(25, d * 0.25);
}
// the blind zone: a tank's lamps look where its turret looks, 60 degrees to each side; the lamp on a helicopter's back does not
// see what comes from below it, the one under a plane's belly what comes from above
function jamSees(u, p) {
  _v1.copy(p.pos).sub(unitCenter(u, _v2)).normalize();
  if (!isAir(u)) { const m = u.m.turret || u.root; m.updateWorldMatrix(true, false); _v2.set(0, 0, -1).transformDirection(m.matrixWorld); const a = Math.hypot(_v1.x, _v1.z) * Math.hypot(_v2.x, _v2.z); return a < 1e-4 ? false : (_v1.x * _v2.x + _v1.z * _v2.z) / a > 0.5; }
  _v2.set(0, 1, 0).applyEuler(u.root.rotation); const up = _v1.dot(_v2); return u.cls === 'plane' ? up < 0.17 : up > -0.26;
}
function jamBlind(p, u) {
  const mine = p.player || p.owner && (p.owner.player || p.owner.isPlayer);
  p.blind = { t: 0, ax: V3(rand(-1, 1), rand(0.6, 1.2) * pick([-1, 1]), rand(-1, 1)).normalize() }; p.target = p.decoy = p.aim = p.steer = null;
  if (u === PL.veh) HUD.msg(tr('jamOk')); else if (mine) { HUD.msg(tr('jamLost')); SND.beep(300, 0.4); }
}
function jamTick(dt) {
  let any = false;
  for (const u of UNITS) {
    if (!u.jamL) continue;
    if (u.jamCd > 0 && (u.jamCd -= dt) <= 0 && u === PL.veh) HUD.msg(tr('jamReady'));
    if (u.jamT > 0) { u.jamT -= dt; if (!u.alive) u.jamT = 0; any = true; }
    const on = u.jamT > 0; if (on !== !!u.jamLit) { u.jamLit = on; for (const l of u.jamL) l.material = on ? JAM_M.on : JAM_M.off; for (const s of u.jamG) s.visible = on; }
    if (u === PL.veh || u.jamHid) { const h = camera.position.distanceToSquared(u.jamG[0].getWorldPosition(_v2)) < 6 && u === PL.veh; if (h !== !!u.jamHid) { u.jamHid = h; for (const s of u.jamG) s.parent.visible = !h; } }   // not in front of the eyes of the man inside
    if (on) for (const s of u.jamG) s.scale.setScalar((isAir(u) ? 2.6 : 1.5) * (0.7 + 0.5 * Math.random()));
  }
  for (const p of PROJ) {
    if (p.rep || !p.S.guided) continue;
    if (p.blind) {   // it swerves off its line for a second and flies on wherever it looks
      if ((p.blind.t += dt) < 1.2) p.vel.applyAxisAngle(p.blind.ax, JAM.swerve * dt); continue;
    }
    if (any) for (const u of UNITS) if (u.jamT > 0 && jamComing(p, u, JAM.R) && p.pos.distanceTo(u.pos) > JAM.near && jamSees(u, p)) { jamBlind(p, u); break; }
  }
}
// the crews: the player is told of the missile in time, the others notice it now and then
function jamWatch(dt) {
  if ((JAM.t = (JAM.t || 0) - dt) > 0) return; JAM.t = 0.15;
  for (const p of PROJ) {
    if (!p.S.guided || p.blind) continue;
    const V = PL.veh;
    if (V && jamHas(V) && !p.jamW && !(V.jamCd > 0) && (p.rep ? jamRep(p, V) : jamComing(p, V, JAM.R))) { p.jamW = 1; HUD.warn(tr(jamSees(V, p) ? 'jamWarn' : isAir(V) ? 'jamTurnA' : 'jamTurn')); }
    if (MP.client) continue;
    for (const u of UNITS) {
      if (!u.jamL || !u.alive || u.player || u.remote || u.nk || !u.crew || u.jamCd > 0) continue;
      if (!(p.rep ? jamRep(p, u) : jamComing(p, u, 700))) continue;
      const seen = p.jamS || (p.jamS = new Set()); if (seen.has(u.id)) continue; seen.add(u.id);
      if (jamSees(u, p) && Math.random() < JAM.ai) jamOn(u);
    }
  }
}
// another player's missile: his computer guides it, here only its course is known
const jamRep = (p, u) => { const S = p.S; p.S = JAM.any; try { return jamComing(p, u, 700); } finally { p.S = S; } };
JAM.any = { guided: 'los' };
const _jamProj = updateProjectiles;
updateProjectiles = function (dt) { jamTick(dt); jamWatch(dt); _jamProj(dt); };
const _jamKey = playerKey;
playerKey = function (code) {
  const u = PL.veh;
  if (code === 'Digit6' && GAME.state === 'play' && PL.body && PL.body.alive && !PL.ride && jamHas(u)) {
    if (jamOn(u)) HUD.msg(tr('jamGo')); else HUD.msg(u.jamT > 0 ? tr('jamGo') : tr('jamCool').replace('%', Math.ceil(u.jamCd))); return;
  }
  return _jamKey(code);
};
const _jamPrompt = towPrompt;
towPrompt = V => _jamPrompt(V) + (jamHas(V) ? ' · 6 — ' + tr('jamKey') + (V.jamT > 0 ? ' (' + tr('jamWork') + ' ' + Math.ceil(V.jamT) + ')' : V.jamCd > 0 ? ' (' + Math.ceil(V.jamCd) + ')' : '') : '');

// the blinded camera of the missile the player flies
const jamNoise = document.createElement('div');
jamNoise.style.cssText = 'position:absolute;inset:0;display:none;pointer-events:none;opacity:.88;background-size:320px 320px;image-rendering:pixelated';
$('fpv').insertBefore(jamNoise, $('fpvT'));
const _jamSonic = updateSonic;
updateSonic = function (dt) {
  _jamSonic(dt);
  const p = PL.fiber && PROJ.includes(PL.fiber) ? PL.fiber : ATGM.p, on = !!(p && p.blind && PROJ.includes(p));
  if (on) {
    if (!jamNoise.style.backgroundImage) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), d = x.createImageData(128, 128); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); jamNoise.style.backgroundImage = `url(${c.toDataURL()})`; }
    jamNoise.style.backgroundPosition = `${Math.random() * 320 | 0}px ${Math.random() * 320 | 0}px`;
  }
  if (on !== !!JAM.vis) { JAM.vis = on; jamNoise.style.display = on ? 'block' : 'none'; }
};

// ======================= TEXT =======================
const JAM_STR = {
  ru: { jamKey: 'помехи', jamWork: 'работают', jamGo: 'Помехи включены: ракеты слепнут', jamCool: 'Лампа помех остывает: % с', jamReady: 'Помехи снова готовы', jamOk: 'Ракета ослеплена!', jamLost: 'Твою ракету ослепили помехами!', jamWarn: 'РАКЕТА! ЖМИ 6 — ПОМЕХИ', jamTurn: 'РАКЕТА В СЛЕПОЙ ЗОНЕ! ПОВЕРНИ БАШНЮ И ЖМИ 6', jamTurnA: 'РАКЕТА В СЛЕПОЙ ЗОНЕ ПОМЕХ! УХОДИ' },
  uk: { jamKey: 'завади', jamWork: 'працюють', jamGo: 'Завади увімкнено: ракети сліпнуть', jamCool: 'Лампа завад остигає: % с', jamReady: 'Завади знову готові', jamOk: 'Ракету засліплено!', jamLost: 'Твою ракету засліпили завадами!', jamWarn: 'РАКЕТА! ТИСНИ 6 — ЗАВАДИ', jamTurn: 'РАКЕТА У СЛІПІЙ ЗОНІ! ПОВЕРНИ БАШТУ І ТИСНИ 6', jamTurnA: 'РАКЕТА У СЛІПІЙ ЗОНІ ЗАВАД! УХИЛЯЙСЯ' },
  en: { jamKey: 'jammer', jamWork: 'on', jamGo: 'Jammer on: missiles go blind', jamCool: 'The jammer is cooling down: % s', jamReady: 'The jammer is ready again', jamOk: 'Missile blinded!', jamLost: 'Your missile was blinded by a jammer!', jamWarn: 'MISSILE! PRESS 6 — JAMMER', jamTurn: 'MISSILE IN THE BLIND ZONE! TURN THE TURRET, PRESS 6', jamTurnA: 'MISSILE IN THE JAMMER BLIND ZONE! EVADE' },
};

// ======================= SHOOTING MISSILES DOWN =======================
// A guided missile is slow enough for a machine gun: a couple of rifle bullets or one heavy one break it up in the air.
// The soldiers and the gunners near its path see it coming and fire at it; the player gets a mark on it.
PHP.fiber = 80;
const MJ = { man: 230, veh: 520, marks: [] };
function mjFind(u, R) {
  let best = null, bd = R; const eye = unitEye(u, V3());
  for (const p of PROJ) {
    const g = p.S.guided; if (!(p.hp > 0) || p.t < 0.4 || !p.owner || p.owner.side === u.side || !(g === 'los' || g === 'fpv' || p.type === 'fiber' || p.type === 'atgm' || p.type === 'agm')) continue;
    _v1.copy(eye).sub(p.pos); const d = _v1.length(); if (d > bd || d < 8) continue;
    const v = p.vel.length() || 1, along = _v1.dot(p.vel) / v; if (along <= 0 || Math.sqrt(Math.max(0, d * d - along * along)) > 70) continue;   // not coming this way
    const no = p.mjNo || (p.mjNo = new Map()); if (!no.has(u.id)) no.set(u.id, Math.random() < (u.kind === 'man' ? 0.25 : 0.6)); if (!no.get(u.id)) continue;             // not everyone notices it
    if (!losClear(eye, p.pos)) continue; bd = d; best = p;
  }
  return best;
}
function mjSee(u, dt, R) {
  const A = u.ai; A.mjT = (A.mjT || 0) - dt; if (A.mjT <= 0) { A.mjT = rand(0.2, 0.35); const p = mjFind(u, R); if (p !== A.mj) { A.mj = p; A.mjR = rand(0.35, 0.9) / DIFF.acc; A.mjB = 0; } }
  const p = A.mj; if (!p) return null; if (p.down || !PROJ.includes(p)) { A.mj = null; return null; }
  A.mjR -= dt; return p;
}
const MJ_GUN = { ak: 'ak', akm: 'ak', pkm: 'pkm', svd: 'svd', bur: 'bur' };
const _mjMan = updateMan;
updateMan = function (u, dt) {
  const A = u.ai, can = u.alive && !u.inVeh && !u.chute && !u.isPlayer && !u.remote && !u.mirror && !MP.client && MJ_GUN[u.weapon] && !u.swim, p = can ? mjSee(u, dt, MJ.man) : null;
  if (p) A.cool = Math.max(A.cool, 0.3);   // the enemy soldiers wait
  _mjMan(u, dt); if (!p) return;
  const eye = unitEye(u, V3()), d = p.pos.distanceTo(eye), dir = blAim(eye, MJ_GUN[u.weapon], V3().copy(p.pos), p.vel).sub(eye).normalize();
  u.yaw = angLerp(u.yaw, Math.atan2(-dir.x, -dir.z), Math.min(1, dt * 9)); u.pitch = Math.asin(clamp(dir.y, -1, 1)); u.root.rotation.y = u.yaw;
  if (A.mjR > 0 || (A.mjC = (A.mjC || 0) - dt) > 0) return;
  const cal = MJ_GUN[u.weapon], one = cal === 'svd' || cal === 'bur'; if (!(A.mjB > 0)) A.mjB = one ? 1 : Math.floor(rand(4, 9));
  A.mjC = --A.mjB > 0 ? 0.1 : one ? rand(1.2, 2) : rand(0.4, 0.9);
  const o = eye.clone().addScaledVector(dir, 0.7); BL.raw++; try { fireBullet(o, dir, cal, u, (0.045 + d * 0.0001) / DIFF.acc); } finally { BL.raw--; } muzzleFx(o, dir); SND.shot(o, cal === 'pkm' ? 'mg' : 'ak');
};
const _mjVeh = updateVeh;
updateVeh = function (u, dt) {
  const S = u.S, heavy = S.gun === 'hmg' || S.gun === 'kpvt', can = u.alive && u.crew && !u.player && !u.remote && !u.mirror && !MP.client && !isAir(u) && !S.aa && u.m.turret && (heavy || S.mg), A = u.ai;
  const p = can ? mjSee(u, dt, MJ.veh) : null;
  if (p) { A.target = null; A.t = Math.max(A.t, 0.3); }   // the gunner leaves his target for the missile
  _mjVeh(u, dt); if (!p) return;
  if (!(A.mjB > 0) || !A.mjE) A.mjE = V3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(p.pos.distanceTo(u.pos) * 0.005 / DIFF.acc);
  const on = aimTurret(u, blAim(muzzleWorld(u, V3()), heavy ? blCal(u) : 'pkm', V3().copy(p.pos), p.vel).add(A.mjE), dt);
  if (!on || A.mjR > 0 || (A.mjC = (A.mjC || 0) - dt) > 0) return;
  if (!(A.mjB > 0)) A.mjB = Math.floor(rand(5, 10));
  BL.raw++; let shot; try { shot = vehFire(u, heavy ? 'main' : 'mg'); } finally { BL.raw--; } if (shot && --A.mjB <= 0) A.mjC = rand(0.3, 0.8);
};
const _mjDown = onProjDown;
onProjDown = p => { _mjDown(p); if (p.player && p.downBy !== PL.body && p.downBy !== PL.veh) { HUD.msg(tr('mjLost')); SND.beep(300, 0.4); } };
// the mark on the missiles that come at the player
function mjMarks() {
  const me = PL.veh || PL.body, l = [];
  if (me && GAME.state === 'play' && PL.body.alive) for (const p of PROJ) {
    if (!(p.hp > 0) || !p.S.guided && p.type !== 'fiber' || p.S.bombish || p.blind || !p.owner || p.owner.side === PL.side) continue;
    _v1.copy(me.pos).sub(p.pos); const d = _v1.length(), v = p.vel.length() || 1, along = _v1.dot(p.vel) / v;
    if (d < 1200 && along > 0 && Math.sqrt(Math.max(0, d * d - along * along)) < Math.max(40, d * 0.25)) l.push(p);
  }
  while (MJ.marks.length < l.length) { const e = document.createElement('div'); e.style.cssText = 'position:absolute;transform:translate(-50%,-50%);width:26px;height:26px;border:2px solid #ff5a3c;font:700 13px sans-serif;color:#ff8a6c;text-shadow:0 0 4px #000;white-space:nowrap;pointer-events:none;line-height:74px;text-align:center'; $('hud').appendChild(e); MJ.marks.push(e); }
  MJ.marks.forEach((e, i) => { const p = l[i], s = p && toScreen(p.pos); if (!s || s.off) { e.style.display = 'none'; return; } e.style.display = 'block'; e.style.left = s.x + 'px'; e.style.top = s.y + 'px'; e.textContent = Math.round(camera.position.distanceTo(p.pos)) + ' ' + tr('u_m'); });
}
const _mjSonic = updateSonic;
updateSonic = function (dt) { _mjSonic(dt); mjMarks(); };
Object.assign(JAM_STR.ru, { mjLost: 'Твою ракету сбили!', thLbl: 'ТЕПЛОВИЗОР' }); Object.assign(JAM_STR.uk, { mjLost: 'Твою ракету збили!', thLbl: 'ТЕПЛОВІЗОР' }); Object.assign(JAM_STR.en, { mjLost: 'Your missile was shot down!', thLbl: 'THERMAL' });

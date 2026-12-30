'use strict';
// ======================= A SNIPER IN THE DOOR OF A HELICOPTER =======================
// A Mi-8 and a UH-1 with a crew carry a man with a scoped rifle. He sits on the sill of the left door, legs out, and fires at what
// he sees on his side: hold the enemy on the left. N, 7 calls such a helicopter to circle over you. Riding in the back of any
// helicopter you are the sniper yourself: C holds it still in the air (A D turn it, W S change the height), T takes the rifle.
const SN = { type: { mi8: { x: -1.42, y: 0.62, z: -4.55, w: 0.9, h: 1.5, side: 1.19 }, uh1: { x: -1.42, y: 0.52, z: 0.55, w: 1.5, h: 1.3, side: 1.2 } }, R: 600, arc: 1.15, cov: null, cd: 0, T: 150, own: null, sayT: 0, pt: 0, v: V3(), w: V3(), q: new THREE.Quaternion() };
const snSay = o => { if ((GAME.t || 0) > SN.sayT) { SN.sayT = (GAME.t || 0) + 9; RADIO.shout(Lx(o)); } };
const snMine = u => !!u && (u === PL.veh || u === PL.ride || !!SN.cov && SN.cov.u === u);
const snMe = u => !!PL.snSeat && PL.ride === u;   // you sit in the door yourself
const snOn = u => !u.noSn && u.alive && !u.falling && !u.onGear && (u.mirror || u.remote ? netCrewed(u) : !!(u.crew || u.player));
function snMake(u) {
  const D = SN.type[u.type], g = new THREE.Group(), blk = smat(0x14150f, 0.95), rim = u.type === 'mi8' ? M.greenD : M.wolive;
  part(g, BOX(0.06, D.h, D.w), blk, -D.side - 0.02, D.y + D.h / 2, D.z);                                                        // the open doorway
  for (const s of [-1, 1]) part(g, BOX(0.07, D.h + 0.08, 0.06), rim, -D.side - 0.02, D.y + D.h / 2, D.z + s * D.w / 2);
  part(g, BOX(0.07, 0.06, D.w + 0.1), rim, -D.side - 0.02, D.y + D.h, D.z); part(g, BOX(0.5, 0.05, D.w + 0.06), M.steel, -D.side - 0.18, D.y - 0.03, D.z); bake(g);
  const m = buildSoldier(u.side, 'svd', { hat: u.side === 'sov' ? 'helmet' : undefined }); m.root.position.set(D.x, D.y - 0.38, D.z); m.root.rotation.set(0, Math.PI / 2, 0); g.add(m.root); u.root.add(g); u.snp.g = g; u.snp.m = m;
}
function snPose(u, dt) {
  const s = u.snp, m = s.m, rel = clamp(s.yaw, -SN.arc, SN.arc); m.root.rotation.y = Math.PI / 2 + rel;
  if (s.hp <= 0) { sitPose(m); m.torso.rotation.set(-0.95, 0, 0.35); m.head.rotation.set(-0.6, 0, 0); return; }   // hangs on his strap
  animSoldier(m, dt, 0, false, s.pit, !!s.T); m.hip.position.y = 0.5; m.torso.rotation.y = 0;
  m.legs.forEach((l, i) => { l.th.rotation.set(1.4, -rel * 0.8, (i ? 1 : -1) * 0.1); l.kn.rotation.set(-1.3, 0, 0); });
}
const snEye = (u, out) => { const D = SN.type[u.type]; return u.root.localToWorld(out.set(D.x, D.y + 0.75, D.z)); };
// the direction to a point in the frame of the helicopter: [how far off the left beam, up or down]
function snAim(u, p) { const d = SN.v.copy(p).sub(snEye(u, SN.w)).normalize().applyQuaternion(SN.q.copy(u.root.quaternion).invert()); return [wrapA(Math.atan2(-d.x, -d.z) - Math.PI / 2), Math.asin(clamp(d.y, -1, 1))]; }
const snSees = (u, p) => { const a = snAim(u, p); return Math.abs(a[0]) < SN.arc && a[1] > -1.2 && a[1] < 0.45; };
function snStep(u, dt) {
  const s = u.snp || (u.snp = { hp: 100, T: null, t: rand(0, 0.6), cool: 1, react: 0, mag: 10, yaw: 0, pit: -0.1, g: null }), on = s.on = snOn(u), near = u.pos.distanceToSquared(camera.position) < 450 * 450;
  if (near && on && !s.g) snMake(u); if (s.g) s.g.visible = near && (on || !u.alive);
  if (s.m) s.m.root.visible = !snMe(u); if (!on || snMe(u)) { s.T = null; return; }
  const net = u.mirror || u.remote; if (s.hp > 0 && !net) {
    s.cool -= dt; s.react -= dt;
    if ((s.t -= dt) <= 0) {
      s.t = rand(0.45, 0.7); const T = findTarget(u, SN.R, t => (t.kind === 'man' || t.arm === 0 && !isAir(t)) && (!t.isPlayer || fairOK(t)) && snSees(u, unitCenter(t, V3())));
      if (T && T !== s.T) { s.react = rand(0.7, 1.3); if (snMine(u)) snSay({ ru: 'Вижу цель, работаю!', uk: 'Бачу ціль, працюю!', en: 'Target in sight, firing!' }); } s.T = T;
    }
    const T = s.T; if (T && !T.alive) s.T = null;
    else if (T) {
      const o = snEye(u, V3()), c = unitCenter(T, V3()), d = c.distanceTo(o); blLead(o, 'svd', c, T.vel); const a = snAim(u, c), k = Math.min(1, dt * 7); s.yaw += (a[0] - s.yaw) * k; s.pit += (a[1] - s.pit) * k;
      if (s.react <= 0 && s.cool <= 0 && Math.abs(a[0]) < SN.arc) {
        const dir = c.sub(o).normalize(), foe = T.isPlayer || T.player, sp = (0.0012 + d * 0.000004) * (foe ? 2.6 / DIFF.acc : 1) * (T.crouch ? 1.2 : 1); o.addScaledVector(dir, 0.95);
        fireBullet(o, dir, 'svd', u, sp); muzzleFx(o, dir); SND.shot(o, 'ak'); s.n = (s.n || 0) + 1; s.shot = GAME.t || 0; s.cool = foe ? rand(3, 4.6) : rand(1.7, 2.9); if (--s.mag <= 0) { s.mag = 10; s.cool = 3.6; }
      }
    } else { s.yaw += (Math.sin((GAME.t || 0) * 0.4 + u.id) * 0.5 - s.yaw) * Math.min(1, dt); s.pit += (-0.35 - s.pit) * Math.min(1, dt); }
  }
  if (near) snPose(u, dt);
}
const _snUnits = updateUnits; updateUnits = function (dt) { _snUnits(dt); if (GAME.state !== 'play' && !MP.on) return; for (const u of UNITS) if (SN.type[u.type]) snStep(u, dt); snCover(dt); };
// a round that comes in through the door finds him
const _snDmg = damage; damage = function (u, amount, kind, ...a) {
  const s = u.snp, at = u.hitAt; if (s && s.on && !snMe(u) && s.hp > 0 && at && !u.god && (kind === 'bullet' || kind === 'hmg') && snEye(u, SN.w).distanceTo(at) < 0.85) { s.hp -= amount; if (s.hp <= 0) { s.T = null; if (snMine(u)) HUD.msg(Lx({ ru: 'Снайпер на борту убит', uk: 'Снайпера на борту вбито', en: 'The sniper on board is dead' })); } }
  if (snMe(u) && at && (kind === 'bullet' || kind === 'hmg') && snEye(u, SN.w).distanceTo(at) < 0.85) damage(PL.body, amount * 0.6, kind, ...a);
  return _snDmg(u, amount, kind, ...a);
};
const _snKill = onKill; onKill = function (u, from) { const s = from && from.snp; if (s && s.T === u && snMine(from) && (GAME.t || 0) - (s.shot || -9) < 3) snSay({ ru: 'Готов!', uk: 'Готовий!', en: 'Got him!' }); return _snKill(u, from); };

// ---- N, 7: a helicopter that circles over you with its left door towards you ----
const snWait = () => Math.max(0, Math.ceil(SN.cd - (GAME.t || 0)));
function snCall() {
  if (SN.cov) return HUD.msg(Lx({ ru: 'Вертолёт со снайпером уже здесь', uk: 'Вертоліт зі снайпером уже тут', en: 'The sniper helicopter is already here' }));
  if (snWait()) return HUD.msg(tr('stWait').replace('%', snWait()));
  const side = PL.side, p = (PL.veh || PL.body).pos, b = MAP.bases && MAP.bases[side] || { x: p.x, z: p.z + 1500 }, dx = b.x - p.x, dz = b.z - p.z, L = Math.hypot(dx, dz), far = L > 1, ux = far ? dx / L : 0, uz = far ? dz / L : 1, k = clamp(L, 500, 1400);
  const u = addVeh(side === 'muj' ? 'uh1' : 'mi8', side, p.x + ux * k, p.z + uz * k, Math.atan2(ux, uz), { alt: 90 }); u.speed = 40; u.crew = true; u.evac = true; u.cargo = 0; if (MP.client) u.own = true;
  Object.assign(u.ai, { center: V3(p.x, 0, p.z), home: V3(b.x, 0, b.z), bt: 999, rad: 190, rate: -0.15, alt: 75, ang: Math.atan2(uz, ux) }); SN.cov = { u, t: SN.T, here: false }; SN.cd = (GAME.t || 0) + SN.T + 90;
  HUD.radio(Lx({ ru: 'Вертолёт со снайпером вышел к тебе!', uk: 'Вертоліт зі снайпером вийшов до тебе!', en: 'A helicopter with a sniper is on its way!' })); SND.click();
}
function snCover(dt) {
  const C = SN.cov; if (!C) return; const u = C.u, A = u.ai, B = PL.body;
  if (!u.alive || !UNITS.includes(u)) { SN.cov = null; if (!u.alive) HUD.radio(Lx({ ru: 'Вертолёт со снайпером сбит!', uk: 'Вертоліт зі снайпером збито!', en: 'The sniper helicopter is down!' })); return; }
  const p = B && B.alive ? (PL.veh || B).pos : null;
  if (p) A.center.set(p.x, 0, p.z); if (!C.here) { if (!p || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 330) { C.here = true; HUD.radio(Lx({ ru: 'Мы над тобой, снайпер работает', uk: 'Ми над тобою, снайпер працює', en: 'We are above you, the sniper is at work' })); } return; }
  if ((C.t -= dt) > 0) return; SN.cov = null; A.lz = A.home.clone(); A.phase = 'back'; HUD.radio(Lx({ ru: 'Топливо на исходе, уходим на базу', uk: 'Пальне закінчується, йдемо на базу', en: 'Low on fuel, going back to base' }));
}
const _snDraw = strikeDraw; strikeDraw = function () {
  _snDraw(); const h = strikeBox.innerHTML, i = h.lastIndexOf('<br><small>'), w = SN.cov ? -1 : snWait();
  strikeBox.innerHTML = h.slice(0, i) + `<br><b style="color:#f2c94c">7</b> — <span style="${w ? 'opacity:.6' : ''}">${Lx({ ru: 'вертолёт со снайпером: прикроет тебя 2,5 минуты', uk: 'вертоліт зі снайпером: прикриє тебе 2,5 хвилини', en: 'a helicopter with a sniper: covers you for 2.5 minutes' })}${w > 0 ? ' (' + w + ')' : ''}</span>` + h.slice(i);
};
const _snKey = playerKey; playerKey = function (code) { if (code === 'Digit7' && STRIKE.open && GAME.state === 'play' && PL.body && PL.body.alive) { strikeShow(false); snCall(); return; } return _snKey(code); };

// ---- you are the sniper: the pilot holds the machine still ----
const snCan = v => !!v && v.cls === 'heli' && !v.mirror && !v.remote && !!v.ai;
function snHover(u, dt) {   // units.js calls it while ai.hov is set
  const H = u.ai.hov, me = PL.ride === u, r = me ? (KEY.KeyA ? 1 : 0) - (KEY.KeyD ? 1 : 0) : 0, up = me ? (KEY.KeyW ? 1 : 0) - (KEY.KeyS ? 1 : 0) : 0; H.r = lerp(H.r, r * 0.55, Math.min(1, dt * 3)); u.yaw += H.r * dt; if (me && PL.gunMode && !PL.snSeat) { if (!H.f) { H.f = true; PL.lookTo = null; PL.yaw = u.yaw + Math.PI; PL.pitch = -0.15; } PL.yaw += H.r * dt; }
  H.y = clamp(H.y + up * 9 * dt, 15, 220); u.speed = lerp(u.speed, 0, Math.min(1, dt * 0.9)); const t = GAME.t || 0, vy = clamp((heightAt(u.pos.x, u.pos.z) + H.y - u.pos.y) * 0.8, -8, 9);
  u.vel.set(-Math.sin(u.yaw) * u.speed, vy, -Math.cos(u.yaw) * u.speed); u.pos.addScaledVector(u.vel, dt); u.pitch = lerp(u.pitch, Math.sin(t * 0.7) * 0.008, Math.min(1, dt * 1.5)); u.roll = lerp(u.roll, -H.r * 0.12 + Math.sin(t * 0.9) * 0.008, Math.min(1, dt * 1.5));
}
function snGun(on) {
  const see = VIEW.root.visible; if (on) { SN.own = { pri: PL.weapons.pri, sight: PL.sight }; PL.weapons.pri = { id: 'svd', mag: 10, res: 60 }; PL.sight = 'iron'; } else { if (!SN.own) return; PL.weapons.pri = SN.own.pri; PL.sight = SN.own.sight; SN.own = null; }
  PL.w = 'pri'; PL.reloadT = 0; PL.switchT = 0.5; PL.zoom = false; setupViewModels(PL.side); VIEW.root.visible = see;
}
const _snRide = rideKey; rideKey = function (code) {
  const v = PL.ride; if (v && v.cls === 'heli') {
    if (code === 'KeyF' && SN.type[v.type] && !v.noSn) { snSeat(!PL.snSeat); SND.click(); return; }
    if (code === 'KeyC') {
      if (!snCan(v)) return; const A = v.ai; if (A.hov) { A.hov = null; if (A.phase === 'land' || A.phase === 'wait') { A.phase = 'go'; v.arrived = false; } HUD.msg(Lx({ ru: 'Летим дальше', uk: 'Летимо далі', en: 'Flying on' })); SND.click(); return; }
      A.hov = { y: clamp(v.pos.y - heightAt(v.pos.x, v.pos.z), 45, 110), r: 0 }; if (!PL.doorOpen) { PL.doorOpen = true; PL.lookTo = -1.25; } PL.rideView = 'in'; PL.introT = 0; endCine();
      HUD.msg(Lx({ ru: 'Зависаем: A D поворот, W S высота, T винтовка СВД, C дальше', uk: 'Зависаємо: A D поворот, W S висота, T гвинтівка СВД, C далі', en: 'Hovering: A D turn, W S height, T the SVD rifle, C fly on' })); SND.click(); return;
    }
    if (code === 'KeyT') { if (!SN.own && PL.weapons.pri.id === 'svd') return HUD.msg(Lx({ ru: 'СВД уже у тебя в руках', uk: 'СВД уже в тебе в руках', en: 'You already hold an SVD' })); snGun(!SN.own); SND.click(); return; }
  }
  return _snRide(code);
};
const _snPurge = ridePurge; ridePurge = function () { const v = PL.ride; _snPurge(); PL.snSeat = false; if (v && v.ai && v.ai.hov) { v.ai.hov = null; if (v.ai.phase === 'land' || v.ai.phase === 'wait') v.ai.phase = 'go'; } snGun(false); };
const _snLoad = giveLoadout; giveLoadout = function (L) { SN.own = null; _snLoad(L); };
const _snWorld = clearWorld; clearWorld = function () { SN.cov = null; SN.cd = 0; SN.sayT = 0; _snWorld(); };
const _snHints = trHints; trHints = function () {
  const L = _snHints(), v = PL.ride, V = PL.veh, q = (k, o) => [k, Lx(o)];
  if (v && SN.type[v.type] && !v.noSn) L.push(q('F', PL.snSeat ? { ru: 'в салон', uk: 'у салон', en: 'into the cabin' } : { ru: 'сесть в дверь на место снайпера', uk: 'сісти у двері на місце снайпера', en: 'take the sniper’s seat in the door' }));
  if (v && snCan(v)) L.push(...(v.ai.hov ? [q('A D', { ru: 'повернуть вертолёт', uk: 'повернути вертоліт', en: 'turn the helicopter' }), q('W S', { ru: 'выше и ниже', uk: 'вище й нижче', en: 'up and down' })] : []), q('C', v.ai.hov ? { ru: 'лететь дальше', uk: 'летіти далі', en: 'fly on' } : { ru: 'зависнуть и стрелять', uk: 'зависнути й стріляти', en: 'hover and shoot' }), q('T', SN.own ? { ru: 'взять своё оружие', uk: 'взяти свою зброю', en: 'take your own weapon' } : { ru: 'взять винтовку СВД', uk: 'взяти гвинтівку СВД', en: 'take the SVD rifle' }));
  else if (V && V.snp && V.snp.on && V.snp.hp > 0) L.unshift(q('СН', { ru: 'снайпер в левой двери: держи врага слева', uk: 'снайпер у лівих дверях: тримай ворога ліворуч', en: 'a sniper in the left door: keep the enemy on the left' }));
  return L;
};

// ---- in the door instead of him ----
// what a Mi-8 or a UH-1 takes along is chosen before the battle: a squad or the sniper; or you are the sniper and the pilot flies
SN.role = {
  drive: { ru: 'За штурвалом, с десантом', uk: 'За штурвалом, з десантом', en: 'Pilot, with a squad' }, drives: { ru: 'За штурвалом, со снайпером', uk: 'За штурвалом, зі снайпером', en: 'Pilot, with a sniper' },
  ride: { ru: 'Десантник', uk: 'Десантник', en: 'Trooper' }, snipe: { ru: 'Играть за снайпера', uk: 'Грати за снайпера', en: 'Play as the sniper' },
};
function snSeat(on) {
  const v = PL.ride; if (!v) return; endCine(); PL.introT = 0; PL.rideView = 'in'; PL.lookTo = null; PL.snSeat = on; PL.gunMode = false; PL.doorOpen = true; PL.door = 1;
  if (on) { PL.snY = v.yaw; PL.yaw = v.yaw + Math.PI / 2; PL.pitch = -0.3; if (!SN.own && PL.weapons.pri.id !== 'svd') snGun(true); }
}
const _snUpd = updateRide; updateRide = function (dt) {
  const v = PL.ride; if (!PL.snSeat || !v || !v.alive || v.gone || !UNITS.includes(v) || PL.rideView !== 'in') return _snUpd(dt);
  PL.body.pos.copy(v.pos); if (PL.cab) PL.cab.root.visible = false; v.root.visible = true; CABIN_LIGHT.intensity = 0; if (!PL.gunMode) { PL.gunMode = true; VIEW.root.visible = true; PL.fireT = 0.3; }
  if (!PL.arrived && v.arrived) { PL.arrived = true; HUD.radio(tr('arrived')); }
  PL.yaw += wrapA(v.yaw - (PL.snY ?? v.yaw)); PL.snY = v.yaw; v.root.position.copy(v.pos); v.root.updateMatrixWorld(true); const D = SN.type[v.type]; updateOnFoot(dt, v.root.localToWorld(V3(D.x - 0.08, D.y + 0.8, D.z)));
  const beam = v.yaw + Math.PI / 2, rel = wrapA(PL.yaw - beam); if (Math.abs(rel) > 1.25) { PL.yaw = beam + clamp(rel, -1.25, 1.25); camera.rotation.y = PL.yaw; }
  if (v.snOwn && (SN.pt -= dt) <= 0) { SN.pt = 4; const p = snPoint(v.ai.center); if (p) v.ai.goal2 = V3(p.x, 0, p.z); } const A = v.ai, G = v.snOwn && A.goal2; if (G) { const d = A.center.distanceTo(G); if (d > 1) A.center.lerp(G, Math.min(1, 28 * dt / d)); }   // from one point of the battle to the next
};
function snPoint(c) { let b = null, bd = 1e9; for (const p of MISSION && MISSION.pts || []) { const d = Math.hypot(p.x - c.x, p.z - c.z) + (p.owner === PL.side && !p.contested ? 1e6 : p.contested ? -400 : 0); if (d < bd) { bd = d; b = p; } } return b; }
function snSpawn(L) {
  const M_ = MISSION, side = M_.side, base = MAP.bases[side], f = M_.def.war ? warRear(side, 700) : base, p = snPoint(f) || f, dx = f.x - p.x, dz = f.z - p.z, D = Math.hypot(dx, dz) || 1, k = Math.min(D, 750), x = p.x + dx / D * k, z = p.z + dz / D * k; M_.respawnT = 0;
  const u = addVeh(L.veh, side, x, z, Math.atan2(dx, dz), { alt: 90 }); u.speed = 35; u.crew = true; u.evac = true; u.cargo = 0; u.snOwn = true; if (MP.client) u.own = true;
  Object.assign(u.ai, { center: V3(p.x, 0, p.z), home: V3(base.x, 0, base.z), bt: 999, rad: 190, rate: -0.15, alt: 75, ang: Math.atan2(dz, dx) }); spawnPlayer(side, x, z, u.yaw, L); startRide(u); snSeat(true);
  HUD.msg(Lx({ ru: 'Ты снайпер. ПКМ прицел, C зависнуть, E прыгнуть', uk: 'Ти снайпер. ПКМ приціл, C зависнути, E стрибнути', en: 'You are the sniper. RMB scope, C hover, E jump' }));
}
const _snSpawn = spawnPlayerBattle; spawnPlayerBattle = function (L) {
  if (L.role === 'snipe' && SN.type[L.veh]) return snSpawn(L); _snSpawn(L); const u = PL.veh; if (!u || !SN.type[u.type]) return;
  if (L.role === 'drives') { for (const m of UNITS.slice()) if (m.inVeh === u && m.passenger) removeUnit(m); u.cargo = 0; } else if (L.role === 'drive') u.noSn = true;
};
const _snJump = jumpOut; jumpOut = function (force) { const v = PL.ride; _snJump(force); if (v && v.snOwn && v.alive) { v.ai.lz = v.ai.home.clone(); v.ai.phase = 'back'; } };   // without you it flies home

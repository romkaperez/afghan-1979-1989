'use strict';
// ======================= THE PLAYER =======================
const SENS = { v: 0.0022 };
const PL = { body: null, veh: null, side: 'sov', yaw: 0, pitch: 0, vy: 0, onGround: true, supp: 0, deaf: 0, bob: 0, cam: 'tp', camYaw: 0, camPitch: -0.15, zoom: false,
  w: 'pri', weapons: {}, reloadT: 0, fireT: 0, recoil: 0, spread: 0.02, bandage: 3, bandT: 0, grenades: 4, airT: 0, airOK: false, lockT: 0, lockU: null, flares: 8, flareCd: 0, hurtDir: 0, hurtT: 0, useT: 0 };
// ---- weapons the player can choose ----
const WSPEC = {
  ak74: { side: 'sov', name: 'АК-74', cal: 'ak', rate: 0.092, mag: 30, res: 240, hip: 0.022, aim: 0.0035, kick: 0.011, fov: 50, rel: 2.4, auto: 1, view: 'ak', ai: 'ak' },
  aks74u: { side: 'sov', name: 'АКС-74У', cal: 'ak', rate: 0.082, mag: 30, res: 240, hip: 0.019, aim: 0.0065, kick: 0.012, fov: 55, rel: 2.2, auto: 1, view: 'aks', spd: 1.05, ai: 'ak' },
  akm: { side: 'any', name: 'АКМ', cal: 'akm', rate: 0.1, mag: 30, res: 210, hip: 0.024, aim: 0.0045, kick: 0.015, fov: 50, rel: 2.5, auto: 1, view: 'ak', ai: 'ak' },
  ak47: { side: 'muj', name: 'АК-47', cal: 'akm', rate: 0.1, mag: 30, res: 210, hip: 0.025, aim: 0.005, kick: 0.016, fov: 50, rel: 2.5, auto: 1, view: 'ak', ai: 'ak' },
  rpk: { side: 'any', name: 'РПК-74', cal: 'ak', rate: 0.095, mag: 45, res: 270, hip: 0.03, aim: 0.003, kick: 0.009, fov: 46, rel: 3.2, auto: 1, view: 'rpk', spd: 0.95, ai: 'ak' },
  pkm: { side: 'any', name: 'ПКМ', cal: 'pkm', rate: 0.088, mag: 100, res: 300, hip: 0.045, aim: 0.006, kick: 0.013, fov: 48, rel: 5.5, auto: 1, view: 'pkm', spd: 0.88, ai: 'pkm' },
  svd: { side: 'any', name: 'СВД', cal: 'svd', rate: 0.4, mag: 10, res: 60, hip: 0.035, aim: 0.0005, kick: 0.05, fov: 16, rel: 2.8, auto: 0, view: 'svd', scope: 1, ai: 'svd' },
  m16: { side: 'muj', name: 'M16A1', cal: 'ak', rate: 0.075, mag: 30, res: 240, hip: 0.022, aim: 0.003, kick: 0.01, fov: 50, rel: 2.3, auto: 1, view: 'm16', ai: 'ak' },
  car15: { side: 'muj', name: 'CAR-15', cal: 'ak', rate: 0.072, mag: 30, res: 240, hip: 0.019, aim: 0.006, kick: 0.012, fov: 55, rel: 2.1, auto: 1, view: 'car15', spd: 1.05, ai: 'ak' },
  fal: { side: 'muj', name: 'FN FAL', cal: 'pkm', rate: 0.1, mag: 20, res: 160, hip: 0.026, aim: 0.0025, kick: 0.019, fov: 46, rel: 2.6, auto: 1, view: 'fal', ai: 'ak' },
  m60: { side: 'muj', name: 'M60', cal: 'pkm', rate: 0.1, mag: 100, res: 300, hip: 0.045, aim: 0.006, kick: 0.013, fov: 48, rel: 5.5, auto: 1, view: 'm60', spd: 0.88, ai: 'pkm' },
  bur: { side: 'muj', name: '«Бур» (Ли-Энфилд)', cal: 'bur', rate: 1.1, mag: 10, res: 60, hip: 0.03, aim: 0.0008, kick: 0.06, fov: 36, rel: 3.5, auto: 0, view: 'bur', ai: 'bur' },
  // pump shotguns (shotgun.js): one: shells go in one at a time, rel is for one of them
  ks23: { side: 'sov', name: 'КС-23 (дробовик)', cal: 'b23', rate: 1.15, mag: 4, res: 36, hip: 0.018, aim: 0.003, kick: 0.085, fov: 55, rel: 0.85, auto: 0, one: 1, view: 'ks23', ai: 'sg' },
  r870: { side: 'muj', name: 'Remington 870 (дробовик)', cal: 'b12', rate: 0.85, mag: 7, res: 49, hip: 0.016, aim: 0.003, kick: 0.06, fov: 55, rel: 0.62, auto: 0, one: 1, view: 'r870', ai: 'sg' },
};
// sights for the rifle: fov when aiming (0 = the rifle's own), spread when aiming, a reticle
const SIGHTS = {
  iron: { fov: 0, k: 1, name: { sov: ['Штатный', 'Штатний'], muj: ['Штатный', 'Штатний'] } },
  red: { fov: 46, k: 0.8, dot: 1, name: { sov: ['Коллиматор', 'Коліматор'], muj: ['Коллиматор Aimpoint', 'Коліматор Aimpoint'] } },
  x4: { fov: 17, k: 0.5, scope: 'chev', name: { sov: ['ПСО-1 (4×)', 'ПСО-1 (4×)'], muj: ['Оптика 4×', 'Оптика 4×'] } },
  x8: { fov: 8.5, k: 0.33, scope: 'cross', name: { sov: ['ПОС 8× (снайперский)', 'ПОС 8× (снайперський)'], muj: ['Leupold 8× (снайперский)', 'Leupold 8× (снайперський)'] } },
};
const sightName = (id, side) => GAME.lang === 'en' ? enText(SIGHTS[id].name[side][0]) : SIGHTS[id].name[side][GAME.lang === 'uk' ? 1 : 0];
const RETICLE = {
  tank: '<svg viewBox="-100 -100 200 200"><g stroke="#0a0a0a" fill="none" stroke-width="0.9"><path d="M-4 6L0 0L4 6" stroke-width="1.2"/><path d="M-90 0H-12M12 0H90"/><path d="M0 10V90"/>' + [-60, -40, -20, 20, 40, 60].map(x => `<path d="M${x} -3V3"/>`).join('') + [20, 35, 50, 65].map((y, i) => `<path d="M-3 ${y}H3"/><text x="6" y="${y + 2}" font-size="6" fill="#0a0a0a" stroke="none">${(i + 1) * 4}</text>`).join('') + '<path d="M-70 -50Q-55 -20 -40 -50" stroke-width="0.7"/><path d="M-80 -60H-30" stroke-width="0.5"/></g></svg>',
  cross: '<svg viewBox="-100 -100 200 200"><g stroke="#000" fill="none"><path d="M-100 0H-8M8 0H100M0 -100V-8M0 8V100" stroke-width="0.8"/><path d="M-100 0H-55M55 0H100M0 55V100M0 -100V-55" stroke-width="4"/><circle r="0.9" fill="#c00" stroke="none"/></g></svg>',
  chev: '<svg viewBox="-100 -100 200 200"><g stroke="#111" fill="none" stroke-width="1.1"><path d="M-5 7L0 0L5 7"/><path d="M-3.5 19L0 14L3.5 19M-3.5 29L0 24L3.5 29" stroke-width="0.9"/><path d="M-62 0H-14M14 0H62"/><path d="M-50 -3V3M-40 -3V3M-30 -3V3M-20 -3V3M20 -3V3M30 -3V3M40 -3V3M50 -3V3" stroke-width="0.8"/><path d="M-58 52Q-40 40 -14 46" stroke-width="0.9"/></g></svg>',
};
const priSpec = () => WSPEC[(PL.weapons.pri && PL.weapons.pri.id) || 'ak74'];
// the name of whatever is in a weapon slot
function wName(slot) {
  if (slot === 'pri') return enText(priSpec().name);
  if (slot === 'stinger') return PL.side === 'sov' ? '«Стрела-2М»' : tr('w_stinger');
  if (PL.side === 'muj' && (slot === 'rpg' || slot === 'tm62')) return tr('w_' + slot + 'M');
  return tr('w_' + slot);
}
const VIEW = { pri: null, rpg: null, stinger: null, mine: null, root: new THREE.Group() };
camera.add(VIEW.root);
function setupViewModels(side) {
  VIEW.root.clear(); VIEW.root.visible = true;
  VIEW.pri = buildViewGun(side, priSpec().view, PL.camo ? camoMat(PL.camo) : null); VIEW.rpg = side === 'muj' ? buildViewCG() : buildViewRPG(); VIEW.stinger = buildViewStinger();
  VIEW.mine = new THREE.Group(); const mn = buildMine(side === 'muj' ? 'm15' : 'tm62'); mn.scale.setScalar(1.4); mn.rotation.x = 0.5; VIEW.mine.add(mn); VIEW.ozm = new THREE.Group(); { const q = smMesh('oz'); q.scale.setScalar(1.3); q.rotation.set(0.35, 0.4, 0); VIEW.ozm.add(q); }
  VIEW.wire = new THREE.Group(); { const st = part(VIEW.wire, CYL(0.015, 0.02, 0.45, 5), smat(0x6b4a2c), 0, 0, 0); const g = new THREE.SphereGeometry(0.05, 8, 6); g.scale(1, 1.3, 1); part(VIEW.wire, g, smat(0x3f4a2e), 0, 0.25, 0); }
  addSightModel(VIEW.pri.g, PL.sight);
  for (const k of ['pri', 'rpg', 'stinger']) { VIEW[k].g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.renderOrder = 10; } }); VIEW.root.add(VIEW[k].g); }
  VIEW.root.add(VIEW.mine, VIEW.ozm, VIEW.wire);
  // bare forearms for swimming: sleeve and hand, the elbow end trailing back towards the camera
  VIEW.swim = new THREE.Group(); VIEW.swim.visible = false; VIEW.swim.arms = [];
  const sleeve = PL.camo ? camoMat(PL.camo) : smat(side === 'sov' ? 0x9c8f66 : 0xb3aa96), skin = smat(side === 'sov' ? 0xd2a080 : 0xb07c5c, 0.7);
  for (const s of [-1, 1]) {
    const a = new THREE.Group();
    part(a, BOX(0.075, 0.07, 0.42), sleeve, 0, 0, 0.24);
    const hand = part(a, BOX(0.085, 0.025, 0.13), skin, 0, 0, -0.02); hand.name = 'hand';
    a.traverse(o => { if (o.isMesh) { o.castShadow = false; o.renderOrder = 10; } });
    a.userData.s = s; VIEW.swim.add(a); VIEW.swim.arms.push(a);
  }
  VIEW.root.add(VIEW.swim);
}
// a breaststroke seen from the eyes: hands together under the chin, reach forward, sweep out, pull back in
const SWIM_KEYS = [[0, 0.07, -0.3, -0.36], [0.35, 0.1, -0.2, -0.78], [0.65, 0.46, -0.26, -0.56], [0.85, 0.2, -0.32, -0.38], [1, 0.07, -0.3, -0.36]];   // [phase, x, y, z]
function poseSwimArms(p, moving) {
  let i = 0; while (i < SWIM_KEYS.length - 2 && p > SWIM_KEYS[i + 1][0]) i++;
  const A = SWIM_KEYS[i], Bk = SWIM_KEYS[i + 1], t = clamp((p - A[0]) / (Bk[0] - A[0]), 0, 1), e = t * t * (3 - 2 * t);
  const amp = 0.55 + 0.45 * Math.min(1, moving / 1.5);   // treading water makes smaller strokes
  const x = lerp(A[1], Bk[1], e), y = lerp(A[2], Bk[2], e), z = lerp(A[3], Bk[3], e);
  for (const a of VIEW.swim.arms) {
    const s = a.userData.s, ox = lerp(0.12, x, amp) * s;
    a.position.set(ox, y, lerp(-0.4, z, amp));
    // the forearm points back from the hand to an elbow out at the side; palms turn out on the sweep
    a.rotation.set(0.3, s * (0.25 + Math.abs(ox) * 0.9), s * (p > 0.35 && p < 0.7 ? 0.5 : 0.1));
  }
}
// the sight on top of the rifle in your hands
function addSightModel(g, id) {
  const blk = smat(0x1b1c1e), m = new THREE.Group(); m.name = 'sight';
  if (id === 'red') {   // an open ring you look through, the red dot is drawn on the screen
    part(m, BOX(0.03, 0.012, 0.05), blk, 0, 0.055, -0.02);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.0035, 6, 20), blk); ring.position.set(0, 0.08, -0.03); m.add(ring);
  } else if (id === 'x4' || id === 'x8') {
    const L = id === 'x8' ? 0.3 : 0.2, r = id === 'x8' ? 0.024 : 0.02;
    part(m, BOX(0.025, 0.03, 0.06), blk, 0, 0.055, -0.02);
    part(m, CYL(r, r, L, 12), blk, 0, 0.083, -0.03, Math.PI / 2);
    part(m, CYL(r * 1.35, r, 0.05, 12), blk, 0, 0.083, -0.03 - L / 2, Math.PI / 2);
    part(m, CYL(r * 1.2, r, 0.04, 12), blk, 0, 0.083, -0.03 + L / 2, Math.PI / 2);
  }
  g.add(m);
}
// the weapons each side carries; a mission may add or remove some
// the loadout chosen before the battle: a character, camouflage, a rifle and a second weapon
function giveLoadout(L) {
  const S = WSPEC[L.pri] || WSPEC.ak74;
  PL.weapons = { pri: { id: L.pri, mag: S.mag, res: S.res } };
  if (L.sec === 'rpg') PL.weapons.rpg = { mag: 1, res: L.char === 'at' ? 5 : 3 };
  if (L.sec === 'stinger') PL.weapons.stinger = { mag: 1, res: 2 };
  if (L.sec === 'mines') { PL.weapons.tm62 = { mag: 3, res: 0 }; PL.weapons.wire = { mag: 3, res: 0 }; }
  PL.w = 'pri'; PL.sight = SIGHTS[L.sight] ? L.sight : 'iron';
}
const WSLOT = ['pri', 'rpg', 'stinger', 'tm62', 'wire'];
function spawnPlayer(side, x, z, yaw, L = null) {
  PL.side = side;
  L = L || { char: 'rifle', camo: side === 'sov' ? 'afganka' : 'peran', pri: side === 'sov' ? 'ak74' : 'm16', sec: 'rpg' };
  const C = (CHARS[side] || []).find(c => c.id === L.char) || { hp: 100, spd: 1, gren: 4, band: 3 };
  PL.camo = L.camo; PL.ghillie = !!C.ghillie || !!(CAMO[L.camo] && CAMO[L.camo].ghillie); PL.grassSuit = !!(CAMO[L.camo] && CAMO[L.camo].ghillie === 'grass'); PL.char = C;
  giveLoadout(L);
  const S = priSpec();
  PL.body = addMan(side, x, z, S.ai || 'ak', {}, { camo: L.camo, hat: C.hat, ghillie: (CAMO[L.camo] && CAMO[L.camo].ghillie) || C.ghillie }); PL.body.isPlayer = true; PL.body.root.visible = false; PL.body.ai = null;
  PL.body.hp = PL.body.maxHp = C.hp || 100; PL.spdK = (C.spd || 1) * (S.spd || 1);
  PL.yaw = yaw; PL.pitch = 0; PL.veh = null; PL.vy = 0; PL.supp = 0; PL.deaf = 0; PL.bandage = 4; grKit(L, side); PL.grenades = (C.gren ?? 4) + (L.sec === 'none' ? 3 : 0); PL.airT = 30; PL.flares = 8;
  ridePurge(); PL.bombN = 1; PL.proneT = false; PL.crouchT = false; PL.swim = false; PL.sel = 'rocket'; PL.airOK = true; PL.lastShot = 9; PL.vis = 1; PL.lockU = null; PL.lockT = 0;
  setupViewModels(side);
}
// ---- input that happens once per key press ----
function playerKey(code) {
  if (GAME.state !== 'play' || !PL.body || !PL.body.alive) return;
  if (PL.ride) { rideKey(code); return; }
  if (PL.armor) {   // on the armour: E or Space jumps off, the hands are free for the weapon
    if (code === 'KeyE' || code === 'Space') { armorOff(false); return; }
    if (code === 'KeyC' || code === 'KeyZ' || code === 'KeyF' || code === 'KeyT') return;
  } else if (!PL.veh && (code === 'KeyF' || code === 'KeyT') && liftKey(code)) return;
  if (code === 'KeyE') { const lp = !PL.veh && !PL.onGround && PL.body.alive ? loosePlane(10) : null; if (PL.veh) exitVeh(); else if (lp) boardPlane(lp.u); else if (nearestUse()) useNearest(); else PL.eLean = true; }   // E with nothing to use: lean right
  if (code === 'KeyJ' && PL.veh && isAir(PL.veh)) eject();
  if (PL.veh) {
    if (code === 'KeyV') PL.cam = PL.cam === 'tp' ? 'fp' : 'tp';
    if (code === 'KeyG' && !isAir(PL.veh) && PL.veh.S.fiber) {
      if (PL.fiber && PROJ.includes(PL.fiber)) { PL.fiber.t = 1e3; }   // blow it up where it is
      else if (PL.veh.ammoF > 0) {
        const u = PL.veh, d = muzzleDir(u); PL.fbYaw = Math.atan2(-d.x, -d.z); PL.fbPitch = Math.asin(clamp(d.y, -1, 1)) + 0.04;
        PL.fiber = fireFiber(u, () => V3(-Math.sin(PL.fbYaw) * Math.cos(PL.fbPitch), Math.sin(PL.fbPitch), -Math.cos(PL.fbYaw) * Math.cos(PL.fbPitch)));
        if (PL.fiber) { PL.fiber.player = true; HUD.msg(tr('fiberGo')); }
      } else HUD.msg(tr('fiberNone'));
    }
    if (code === 'KeyM' && PL.veh.S.arty) { PL.artyMap = !PL.artyMap; PL.callMap = null; if (PL.artyMap && !PL.mapCur) PL.mapCur = { x: 320, y: 320 }; SND.click(); }
    if (code === 'KeyN' || code === 'KeyB') { const m = code === 'KeyN' ? 'bomb' : 'air'; PL.callMap = PL.callMap === m ? null : m; PL.artyMap = false; if (!PL.mapCur) PL.mapCur = { x: 320, y: 320 }; if (PL.callMap) { const s = 640 / (WORLD.play * 2.1); PL.mapCur = { x: clamp(320 + PL.veh.pos.x * s, 0, 640), y: clamp(320 + PL.veh.pos.z * s, 0, 640) }; } SND.click(); }
    if (code === 'KeyY' && PL.veh.m.wings) { PL.wingMode = ((PL.wingMode || 0) + 1) % 3; HUD.msg(tr('wing' + PL.wingMode)); SND.click(); }
    if (code === 'KeyF' && isAir(PL.veh) && PL.flares > 0 && PL.flareCd <= 0) { PL.flares--; PL.flareCd = 2; PL.veh.flareT = 3; SND.whoosh(PL.veh.pos); }
    let k = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(code); if (k === 4 && !(PL.veh.ammoC > 0)) k = 5;   // 5: cruise missiles or radar missiles, no aircraft has both
    if (k >= 0 && isAir(PL.veh) && airHas(PL.veh, AIRW[k])) { PL.sel = AIRW[k]; SND.click(); }
    if (code === 'KeyX') { const alt = PL.veh.onGear ? 0 : PL.veh.pos.y - heightAt(PL.veh.pos.x, PL.veh.pos.z);
      if (isAir(PL.veh) && !PL.veh.onGear && (PL.veh.S.transport || alt > 30) && PL.veh.cargo > 0) { if (alt < 60) HUD.msg(tr('tooLowJump')); else { const inLZ = LZ.inside; paraTroops(PL.veh); HUD.msg(tr('paraOut')); RADIO.shout('Пошёл! Прыгай, прыгай!'); if (inLZ) HUD.radio(tr('lzDone')); } }
      else if (isAir(PL.veh) && alt > 4) HUD.msg(tr('tooHigh')); else { const inLZ = LZ.inside, n = unloadTroops(PL.veh); if (n) RADIO.shout('Десант, на выход! Пошли, пошли!'); if (n && inLZ) HUD.radio(tr('lzDone')); HUD.msg(n ? tr('troopsOut') : tr('noTroops')); } }
    return;
  }
  const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7'].indexOf(code);
  if (i >= 0 && PL.weapons[WSLOT[i]] && PL.w !== WSLOT[i]) { PL.w = WSLOT[i]; PL.reloadT = 0; PL.switchT = 0.5; SND.click(); }
  if (code === 'KeyR') reload();
  if (code === 'KeyG') throwGrenade();
  if (code === 'KeyH') wdHeal();   // wounds.js
  if (code === 'KeyB') callAir();
  if (code === 'KeyN') callBomb();
  if (code === 'KeyC') { PL.crouchT = !PL.crouchT; PL.proneT = false; }
  if (code === 'KeyZ') { PL.proneT = !PL.proneT; PL.crouchT = false; }
}
function reload() {
  const W = PL.weapons[PL.w]; if (!W || PL.reloadT > 0 || W.res <= 0) return;
  const full = PL.w === 'pri' ? priSpec().mag : 1; if (W.mag >= full) return;
  PL.reloadT = PL.w === 'pri' ? priSpec().rel : PL.w === 'rpg' ? 3.4 : 4; SND.reload();
}
function finishReload() { const W = PL.weapons[PL.w]; if (!W) return; const full = PL.w === 'pri' ? priSpec().mag : 1, n = Math.min(full - W.mag, W.res); W.mag += n; W.res -= n; }
function throwGrenade() {
  if (PL.throwT > 0) return; if (PL.grenades <= 0) { HUD.msg(Lx(GR_TX.none)); return; } const G = GRN[grCur()]; PL.grenades--; PL.throwT = 0.9;
  const d = V3(0, 0, -1).applyEuler(camera.rotation); d.y += 0.25; d.normalize();
  launch(G.t, V3().copy(camera.position).addScaledVector(d, 0.5), d.multiplyScalar(G.v), PL.body);
  HUD.msg(tr('grenadeOut') + ' ' + Lx(G.n));
}
function callAir(mp) {
  if (!PL.airOK) { HUD.msg(tr('noAir')); return; }
  if (PL.airT > 0) { HUD.msg(tr('airWait') + Math.ceil(PL.airT) + ' ' + tr('u_s')); return; }
  let p = mp;
  if (!p) { const d = V3(0, 0, -1).applyEuler(camera.rotation), r = castRay(camera.position, d, 1800, PL.body);
  if (!r) { HUD.msg(tr('airNoPoint')); return; }
  p = V3().copy(camera.position).addScaledVector(d, r.t); }
  const muj = PL.char && PL.char.fastSupport, fast = muj;
  PL.airT = (muj ? 70 : 100) * (fast ? 0.5 : 1); HUD.msg(tr(muj ? 'mortCalled' : PL.side === 'muj' ? 'airCalledM' : 'airCalled'));
  // a red smoke marks the point for the pilots
  PL.smoke = { p, t: 25 };
  if (muj) { callMortars(p, PL.side, PL.body); HUD.radio(tr('mortIn')); return; }
  setTimeout(() => { if (GAME.state === 'play' || GAME.state === 'pause') { callAirstrike(p, PL.side); HUD.radio(tr(PL.side === 'muj' ? 'airInM' : 'airIn')); } }, 4000);
}
// heavy bombers: one carpet strike per mission, 30 seconds to get away from the point
function callBomb(mp) {
  if (MISSION && MISSION.bombCd > MISSION.t) { HUD.msg(tr('airWait') + Math.ceil(MISSION.bombCd - MISSION.t) + ' ' + tr('u_s')); return; }
  let p = mp;
  if (!p) { const d = V3(0, 0, -1).applyEuler(camera.rotation), r = castRay(camera.position, d, 2500, PL.body);
  if (!r) { HUD.msg(tr('airNoPoint')); return; }
  p = V3().copy(camera.position).addScaledVector(d, r.t); }
  if (p.distanceTo(PL.veh ? PL.veh.pos : PL.body.pos) < 150) { HUD.msg(tr('bombClose')); return; }
  const muj = PL.char && PL.char.fastSupport, fast = muj;
  if (MISSION) MISSION.bombCd = MISSION.t + (muj ? 120 : 150) * (fast ? 0.5 : 1); HUD.radio(tr(muj ? 'rocketsCalled' : PL.side === 'muj' ? 'bombCalledM' : 'bombCalled'));
  PL.smoke = { p, t: 40 };
  if (muj) callRockets(p, PL.side, PL.body); else callBombers(p, PL.side);
}
// the nearest thing to use: a vehicle to get into, a trap to clear, a mission object
function nearestUse() {
  const p = PL.body.pos; let best = null, bd = 1e9;
  for (const u of UNITS) {
    if (u.kind !== 'veh' || !u.alive || u.cls === 'plane' && !u.onGear || u.type === 'depot' || u.mirror || u.remote) continue;
    if (u.side !== PL.side && u.crew) continue;
    let d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z) - u.m.half.x - (u.cls === 'heli' ? 3 : 1);
    if (u.S.hold) d = cgGap(u, p) - 1;
    if (d < 2.5 && d < bd && Math.abs(u.pos.y + u.m.cy - p.y) < 6) { bd = d; best = { kind: 'veh', u }; }
  }
  for (const t of TRAPS) if (t.armed && (t.bot ? t.side !== PL.side : PL.side === 'sov')) { const d = t.pos.distanceTo(p); if (d < 2 && d < bd) { bd = d; best = { kind: 'trap', t }; } }
  const mu = MISSION && MISSION.use && MISSION.use(p); if (mu && mu.d < bd) best = mu;
  return best;
}
function useNearest() {
  const n = nearestUse(); if (!n) return;
  if (n.kind === 'veh') enterVeh(n.u);
  else if (n.kind === 'trap') { PL.useT = 2.5; PL.useWhat = n; }
  else if (n.kind === 'mission') { PL.useT = n.time || 2; PL.useWhat = n; }
}
function enterVeh(u) {
  PL.veh = u; u.player = true; u.crew = true; u.side = PL.side; u.ai.path = null; u.speed = 0;
  PL.body.inVeh = u; PL.body.root.visible = false; VIEW.root.visible = false;
  PL.camYaw = u.yaw; PL.camPitch = isAir(u) ? -0.1 : -0.12; PL.cam = 'tp';
  if (isAir(u)) { if (u.pos.y - heightAt(u.pos.x, u.pos.z) < 3) { u.speed = 0; u.vel.set(0, 0, 0); } }
  HUD.msg(tr('in') + tr('veh_' + u.type));
}
function exitVeh() {
  const u = PL.veh; if (!u) return;
  if (isAir(u) && aloft(u)) { if (u.cls === 'plane' && u.alive) climbOut(); else HUD.msg(tr('tooHigh')); return; }
  if (u.m.cock) u.m.cock.visible = false; if (u.m.ws) u.m.ws.visible = true;
  u.player = false; if (u.cls !== 'static') u.crew = false;
  PL.veh = null; PL.body.inVeh = null; VIEW.root.visible = true; PL.fiber = null; $('fpv').style.display = 'none'; $('hud').classList.remove('fpv'); POST.mat.uniforms.mono.value = 0;
  const s = u.m.half.x + 1.2, rx = Math.cos(u.yaw), rz = -Math.sin(u.yaw);
  PL.body.pos.set(u.pos.x - rx * s, 0, u.pos.z - rz * s); PL.body.pos.y = heightAt(PL.body.pos.x, PL.body.pos.z);
  PL.yaw = PL.camYaw; PL.pitch = 0;
  if (u.voice) setVoice(u.voice, u.pos, 0.6, 0);
}

// the ejection seat: the pilot is shot up out of the cockpit, the canopy opens, the abandoned aircraft goes down
function eject() {
  const u = PL.veh; if (!u || !isAir(u) || !u.alive) return;
  if (!aloft(u)) { exitVeh(); return; }
  u.player = false; u.crew = false;
  PL.veh = null; PL.body.inVeh = null; VIEW.root.visible = true; PL.fiber = null; $('fpv').style.display = 'none'; $('hud').classList.remove('fpv'); POST.mat.uniforms.mono.value = 0;
  const up = V3(0, 1, 0).applyEuler(u.root.rotation);
  PL.body.pos.copy(u.pos).addScaledVector(up, 3); PL.body.vel.set(u.vel.x * 0.25, 0, u.vel.z * 0.25);
  PL.vy = 16 + up.y * 6; PL.onGround = false; PL.proneT = false; PL.chute = { t: 0, open: false, g: null };
  PL.yaw = PL.camYaw; PL.pitch = 0;
  SND.shot(PL.body.pos, 'big');
  for (let i = 0; i < 14; i++) SMOKE.add(u.pos.x + rand(-1, 1), u.pos.y + rand(0, 3), u.pos.z + rand(-1, 1), rand(-2, 2), rand(-4, 2), rand(-2, 2), rand(1, 2.5), 0.8, 3, 0x9a948a, 0xd6d0c4, 0.7, 0, 1.4, -0.1);
  kill(u, null, 'blast');   // nobody flies it now
  HUD.msg(tr('ejected'));
}
// climbing out of the cockpit in flight: no ejection seat, the aircraft is not lost. It flies on by itself in a shallow
// glide; you leave with its speed but the air brakes you hard, so it is soon ahead of you. Slow and close, E climbs back in
function climbOut() {
  const u = PL.veh; if (!u) return;
  if (u.m.cock) u.m.cock.visible = false; if (u.m.ws) u.m.ws.visible = true;
  u.player = false; u.crew = false; u.loose = { t: 0 };
  PL.veh = null; PL.body.inVeh = null; VIEW.root.visible = true; PL.fiber = null; $('fpv').style.display = 'none'; $('hud').classList.remove('fpv'); POST.mat.uniforms.mono.value = 0;
  if (camera.fov !== 70) { camera.fov = 70; camera.updateProjectionMatrix(); }
  PL.body.pos.copy(u.pos).add(V3(0, 3.5, 0)); PL.body.vel.set(u.vel.x, 0, u.vel.z);
  PL.vy = u.vel.y; PL.onGround = false; PL.proneT = false; PL.chute = { t: 0, open: false, g: null, sky: true };
  PL.yaw = PL.camYaw; PL.pitch = -0.35;
  SND.whoosh(PL.body.pos);
  // the airstream at the cockpit's edge: past 500 km/h it batters a man, past 900 km/h it kills him
  const sp = u.vel.length();
  if (sp > 140) { damage(PL.body, (sp - 140) * 0.9, 'blast', null); HUD.msg(tr(PL.body.alive ? 'airBlast' : 'airBlastDead')); return; }
  HUD.msg(tr('climbOut'));
}
// the nearest pilotless aircraft in the air near you: { u, d } or null
function loosePlane(maxD) {
  let best = null, bd = maxD;
  for (const u of UNITS) if (u.loose && u.alive) { const d = unitCenter(u, _v1).distanceTo(PL.body.pos) - (u.m.half.z || 6); if (d < bd) { bd = d; best = u; } }
  return best ? { u: best, d: Math.max(0, bd) } : null;
}
function boardPlane(u) {
  if (PL.chute) { if (PL.chute.g) scene.remove(PL.chute.g); PL.chute = null; }
  u.loose = null; PL.vy = 0;
  const sp = u.speed, vel = u.vel.clone();
  enterVeh(u); u.speed = sp; u.vel.copy(vel);   // enterVeh stops a vehicle: this one keeps flying
  PL.camPitch = u.pitch;
}
// the aircraft nobody flies: trimmed for a shallow glide, sinking about 30 m/s, until somebody climbs in or it hits the ground
function flyLoose(u, dt) {
  const L = u.loose; L.t += dt;
  const want = -Math.asin(clamp(30 / Math.max(u.speed, 60), 0, 0.6));
  u.pitch = lerp(u.pitch, want, Math.min(1, dt * 0.5)); u.roll = lerp(u.roll, Math.sin(L.t * 0.7) * 0.08, Math.min(1, dt * 0.8));
  u.vel.set(0, 0, -u.speed).applyEuler(new THREE.Euler(u.pitch, u.yaw, 0, 'YXZ'));
  u.pos.addScaledVector(u.vel, dt);
  if (Math.abs(u.pos.x) > WORLD.play + 300 || Math.abs(u.pos.z) > WORLD.play + 300) u.yaw = angLerp(u.yaw, Math.atan2(u.pos.x, u.pos.z), dt * 0.5);
  if (u.pos.y < heightAt(u.pos.x, u.pos.z) + 2) { u.loose = null; kill(u, null, 'crash'); return; }
  const tq = airTouch(u); if (tq) { u.loose = null; kill(u, null, tq.side < 0 ? 'wingL' : tq.side > 0 ? 'wingR' : 'crash'); }
}
// ======================= RIDING AS A TROOPER =======================
// the AI drives; you sit in the troop compartment with the guys. E opens the rear doors, E again and you jump
const RIDE_T = 30;
function startRide(v) {
  ridePurge();
  PL.ride = v; PL.rideT = RIDE_T; PL.body.inVeh = v; PL.body.root.visible = false; VIEW.root.visible = false;
  PL.cab = buildCabin(v.type, v.side, Math.max(3, v.cargo || 0)); scene.add(PL.cab.root);
  PL.door = 0; PL.doorOpen = false; PL.lookTo = null; PL.rideView = 'out'; PL.introT = 4; PL.lookY = 0; PL.lookP = -0.12; PL.arrived = false;
  if (v.cls === 'plane') PL.cab.lampM.color.setHex(0xff3020);
  PL.yaw = v.yaw; PL.pitch = 0; PL.outT = 0; $('cine').style.display = 'block'; $('hud').classList.add('cine');
}
function endCine() { PL.rideT = 0; $('cine').style.display = 'none'; $('hud').classList.remove('cine'); }
function ridePurge() {
  endCine(); CABIN_LIGHT.intensity = 0; PL.gunMode = false;
  if (PL.chute) { scene.remove(PL.chute.g); PL.chute = null; }
  if (PL.cab) { disposeCabin(PL.cab); PL.cab = null; }
  PL.armor = null;
  if (PL.ride) { PL.ride.root.visible = true; PL.ride = null; }
  if (camera.fov !== 70) { camera.fov = 70; camera.updateProjectionMatrix(); }
}
const rideLow = v => !isAir(v) || v.pos.y - heightAt(v.pos.x, v.pos.z) < 5;
function rideKey(code) {
  if (code === 'KeyV') { PL.rideView = PL.rideView === 'in' ? 'out' : 'in'; PL.introT = 0; return; }
  if (code === 'Space' && PL.rideT > 0) { endCine(); return; }
  if (PL.gunMode) {   // shooting from the open door: the usual weapon keys
    const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7'].indexOf(code);
    if (i >= 0 && PL.weapons[WSLOT[i]] && PL.w !== WSLOT[i]) { PL.w = WSLOT[i]; PL.reloadT = 0; PL.switchT = 0.5; SND.click(); }
    if (code === 'KeyR') reload(); if (code === 'KeyG') throwGrenade();
  }
  if (code !== 'KeyE' && code !== 'KeyX') return;
  if (!PL.doorOpen) { PL.doorOpen = true; PL.lookTo = -1.25; PL.rideView = 'in'; PL.introT = 0; endCine(); SND.click(); HUD.msg(tr('doorOpen')); return; }
  if (PL.door < 0.7) return;
  if (rideLow(PL.ride)) RADIO.shout('Пошли, пошли! За мной!'); else RADIO.shout('Пошёл!');
  jumpOut(false);
}
function jumpOut(force) {
  const v = PL.ride; if (!v) return;
  const para = isAir(v) && !rideLow(v);
  ridePurge(); PL.body.inVeh = null; VIEW.root.visible = true;
  const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), back = (v.m.half.z || 3) + 1.6, a = rand(-0.8, 0.8);
  PL.body.pos.set(v.pos.x - fx * back + fz * a, 0, v.pos.z - fz * back - fx * a);
  PL.yaw = v.yaw; PL.pitch = 0; PL.vy = 0; PL.proneT = false;
  if (para) {   // out of the door into the air: the canopy opens by itself after a second, or on Space
    PL.body.pos.y = v.pos.y - 1.2; PL.body.vel.set(v.vel.x * 0.5, 0, v.vel.z * 0.5); PL.onGround = false; PL.chute = { t: 0, open: false, g: null };
    if (v.alive && v.cargo > 0) paraTroops(v);
    HUD.msg(tr('chuteJump')); return;
  }
  collideCircle(PL.body.pos, 0.4); PL.body.pos.y = heightAt(PL.body.pos.x, PL.body.pos.z);
  if (v.alive && v.cargo > 0) unloadTroops(v);   // the guys follow you out
  if (!force) HUD.msg(tr('jumped'));
}
const _ct = V3(), _cq = new THREE.Quaternion();
function updateRide(dt) {
  const v = PL.ride, B = PL.body, cab = PL.cab;
  if (!v.alive || v.gone || !UNITS.includes(v)) {   // the transport is hit (or a friend's machine dropped off the network): out of the burning box, or down with the helicopter
    const high = !rideLow(v); jumpOut(true);
    if (!v.alive && !high) damage(B, 35, 'blast', null); return;
  }
  B.pos.copy(v.pos);
  if (PL.rideT > 0) { PL.rideT -= dt; if (PL.rideT <= 0) endCine(); }
  if (!PL.arrived && (v.arrived || !v.evac && PL.rideT <= 0 && !PL.doorOpen && rideLow(v) && Math.abs(v.speed) < 1)) { PL.arrived = true; if (isAir(v) && !rideLow(v)) { HUD.radio(tr('arrivedAir')); cab.lampM.color.setHex(0x30ff50); PL.doorOpen = true; PL.rideView = 'in'; PL.introT = 0; endCine(); if (typeof RADIO !== 'undefined') RADIO.jump(); } else { HUD.radio(tr('arrived')); RADIO.shout('Приехали! Открывай, к бою!'); } }
  if (v.cargo === 0 && !v.mirror && !v.remote && !v.evac && (!v.fakeCargo || PL.door > 0.7) && (PL.outT -= dt) <= 0) { const g = cab.men.find(g => g.m.root.visible); if (g) { g.m.root.visible = false; PL.outT = 0.45; } }
  if (PL.introT > 0 && (PL.introT -= dt) <= 0) PL.rideView = 'in';
  if (PL.lookTo != null) { if (Math.abs(MOUSE.dx) > 2 || Math.abs(PL.lookY - PL.lookTo) < 0.02) PL.lookTo = null; else { PL.lookY = lerp(PL.lookY, PL.lookTo, Math.min(1, dt * 3.5)); PL.lookP = lerp(PL.lookP, -0.15, Math.min(1, dt * 3.5)); } }
  // the cabin rides with the hull; inside, the hull itself is hidden
  const inside = PL.rideView === 'in', gun = inside && PL.door > 0.7;
  if (!gun) { PL.lookY = clamp(PL.lookY - MOUSE.dx * SENS.v, -2.7, 2.7); PL.lookP = clamp(PL.lookP - MOUSE.dy * SENS.v, -1.1, 1); }
  if (gun && !PL.gunMode) { PL.yaw = camera.rotation.y; PL.pitch = camera.rotation.x; VIEW.root.visible = true; PL.fireT = 0.3; }
  if (!gun && PL.gunMode) VIEW.root.visible = false;
  PL.gunMode = gun;
  cab.root.position.copy(v.root.position); cab.root.quaternion.copy(v.root.quaternion); cab.root.visible = inside;
  v.root.visible = !inside;
  PL.door = clamp(PL.door + (PL.doorOpen ? dt * 1.6 : -dt * 2), 0, 1);
  for (const d of cab.doors) d.hinge.rotation.y = d.s * smooth(0, 1, PL.door) * 1.75;
  // the guys sway with the bumps and look around
  const t = GAME.t || performance.now() / 1000, bump = Math.min(1, Math.abs(v.speed) / 8) * (isAir(v) ? 0.4 : 1);
  for (const g of cab.men) {
    g.ph += dt * (6 + bump * 6);
    g.m.torso.rotation.z = Math.sin(g.ph) * 0.035 * bump; g.m.torso.rotation.x = 0.06 + Math.sin(g.ph * 0.7) * 0.02 * bump;
    if ((g.lt -= dt) <= 0) { g.lt = rand(1.5, 5); g.look = PL.doorOpen ? rand(0.6, 1.2) * (g.m.root.rotation.y > 0 ? -1 : 1) : rand(-0.6, 0.6); }
    g.m.head.rotation.y = lerp(g.m.head.rotation.y, g.look, Math.min(1, dt * 3)); g.m.head.rotation.x = Math.sin(g.ph * 0.5) * 0.05 * bump;
  }
  cab.root.updateMatrixWorld(true);
  if (gun) {   // kneeling in the doorway with your own weapon
    CABIN_LIGHT.intensity = 1.6; cab.lampP.getWorldPosition(CABIN_LIGHT.position);
    cab.eye.position.lerp(_ct.set(0, 0.95, cab.L / 2 - 0.3), Math.min(1, dt * 4)); cab.eye.updateMatrixWorld(true);
    const e = cab.eye.getWorldPosition(V3());
    updateOnFoot(dt, e);
    const back = v.yaw + Math.PI, rel = wrapA(PL.yaw - back); if (Math.abs(rel) > 1.3) { PL.yaw = back + clamp(rel, -1.3, 1.3); camera.rotation.y = PL.yaw; }
  } else if (inside) {
    CABIN_LIGHT.intensity = 1.6; cab.lampP.getWorldPosition(CABIN_LIGHT.position);
    cab.eye.position.y = cab.eyeY + Math.sin(t * 13) * 0.014 * bump + Math.sin(t * 4.3) * 0.01 * bump;
    cab.eye.rotation.set(PL.lookP, -Math.PI / 2 + PL.lookY, Math.sin(t * 5) * 0.012 * bump);
    cab.eye.updateMatrixWorld(true); cab.eye.getWorldPosition(camera.position); cab.eye.getWorldQuaternion(_cq); camera.quaternion.copy(_cq);
  } else {
    CABIN_LIGHT.intensity = 0;
    const C = unitCenter(v, _ct), hz = v.m.half.z || 3, d = hz * 3 + 9, a = v.yaw + PL.lookY;
    camera.position.set(C.x + Math.sin(a) * d * Math.cos(PL.lookP * 0.6 - 0.25), C.y + 3 - Math.sin(PL.lookP * 0.6 - 0.25) * d, C.z + Math.cos(a) * d * Math.cos(PL.lookP * 0.6 - 0.25));
    const gy = heightAt(camera.position.x, camera.position.z) + 0.8; if (camera.position.y < gy) camera.position.y = gy;
    camera.lookAt(C);
  }
  if (PL.rideT > 0) $('cineTxt').textContent = tr('cineTxt').replace('%', Math.ceil(PL.rideT)) + ' · E — ' + tr('openDoor') + ' · V — ' + tr('view') + ' · ' + tr('cineSkip');
}

// ======================= A LIFT IN THE MIDDLE OF A BATTLE =======================
// a friendly vehicle with its own crew: F into the troop compartment (BTR, BMP, M113), T up on the armour (any of them,
// a tank too). The crew drives on; on the armour you sit in the open with your own weapon. E or Space — jump off
// another player's machine (or the host's on a guest's screen) is crewed when its flags say so; a helicopter only on the ground
const netCrewed = u => !!(u.net && u.net.fl & 256);
const canLift = u => !!u && u.kind === 'veh' && u.alive && u.cls !== 'static' && u.cls !== 'plane' && u.side === PL.side && (u.mirror || u.remote ? netCrewed(u) : u.crew && !u.player) && u.type !== 'fuel' && u.type !== 'depot' && !u.S.arty
  && (u.cls !== 'heli' || (u.S.seats || 0) > 0 && rideLow(u) && Math.abs(u.speed) < 4);
const canRideIn = u => canLift(u) && (u.S.seats || 0) > 0 && (u.mirror || u.remote || (u.cargo || 0) < u.S.seats);
// the nearest machine to climb into or onto, a friend's too (nearestUse leaves those out: you cannot drive them)
function nearLift() {
  const p = PL.body.pos; let best = null, bd = 2.5;
  for (const u of UNITS) {
    if (u.kind !== 'veh' || !u.alive || u.cls === 'plane' || u.cls === 'static' || u === PL.veh || !u.m || !u.m.half) continue;
    let d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z) - u.m.half.x - (u.cls === 'heli' ? 3 : 1);
    if (u.S.hold) d = cgGap(u, p) - 1;
    if (d < bd && Math.abs(u.pos.y + (u.m.cy || 0) - p.y) < (u.cls === 'heli' ? 8 : 6)) { bd = d; best = u; }
  }
  return best;
}
function liftKey(code) {
  const u = nearLift();
  if (!u || u.side !== PL.side) return false;
  if (!canLift(u)) { HUD.msg(tr(u.cls === 'heli' && u.alive && u.side === PL.side && !rideLow(u) ? 'tooHigh' : 'noDriver')); return true; }
  const seats = (u.S.seats || 0) > 0;
  if (code === 'KeyF' && seats || u.cls === 'heli') {   // into the troop compartment (a helicopter has no armour to sit on)
    if (!canRideIn(u)) { HUD.msg(tr('noSeats')); return true; }
    startRide(u); endCine(); PL.introT = 0; PL.rideView = 'in'; PL.lookY = 0; PL.arrived = true;   // no "we're here" call: you jump when you want
    if (u.evac) PL.arrived = false;   // the transport you called: it says when it is there
    HUD.msg(tr('inTroop')); rideNotice(u, false); return true;
  }
  mountArmor(u); rideNotice(u, true); return true;   // T, or F on a tank or a car: up on the armour
}
// tell the friend who drives the machine that somebody climbed in or onto it
function rideNotice(u, top) {
  if (!(u.mirror || u.remote) || typeof netLive !== 'function' || !netLive()) return;
  if (MP.client) NET.ev.push(['rd', u.hid || 0, top ? 1 : 0]);
  else { const c = NET.conns.find(q => q.peer === u.owner); if (c) NET.direct.push([c, ['rd', u.lid || 0, top ? 1 : 0]]); }
}
function mountArmor(v) {
  // a seat on the roof, over the rear half of the hull, on a free side
  const box = new THREE.Box3().setFromObject(v.root), top = box.max.y - v.pos.y;
  const hx = v.m.half.x || 1.4, hz = v.m.half.z || 3, side = Math.random() < 0.5 ? -1 : 1;
  PL.armor = { v, off: V3(side * hx * 0.45, Math.max(1.2, top - 0.35), hz * 0.35), yaw: v.yaw };
  PL.proneT = false; PL.crouchT = false; PL.vy = 0; PL.chute = null; PL.yaw = v.yaw; PL.pitch = -0.05;
  SND.clank(v.pos); HUD.msg(tr('onArmor'));
}
function armorOff(hurt) {
  const A = PL.armor; if (!A) return; PL.armor = null;
  const v = A.v, s = (v.m.half.x || 1.4) + 1.2, rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw), sd = A.off.x < 0 ? -1 : 1;
  PL.body.pos.set(v.pos.x + rx * s * sd, 0, v.pos.z + rz * s * sd); collideCircle(PL.body.pos, 0.4);
  PL.body.pos.y = heightAt(PL.body.pos.x, PL.body.pos.z); PL.body.vel.set(0, 0, 0); PL.onGround = true;
  if (hurt) damage(PL.body, 25, 'blast', null); else HUD.msg(tr('offArmor'));
}
const _ar = V3(), _aq = new THREE.Quaternion();
function updateArmor(dt) {
  const A = PL.armor, v = A.v;
  if (!v.alive || v.gone || !UNITS.includes(v)) { armorOff(!v.alive); return; }
  // you turn with the hull, and the seat rides with it
  PL.yaw += wrapA(v.yaw - A.yaw); A.yaw = v.yaw;
  v.root.updateMatrixWorld(true); v.root.getWorldQuaternion(_aq);
  _ar.copy(A.off).applyQuaternion(_aq).add(v.root.position);
  PL.body.pos.copy(_ar); PL.body.vel.copy(v.vel || _v2.set(0, 0, 0)); PL.onGround = true;
  const bump = Math.min(1, Math.abs(v.speed || 0) / 8), t = GAME.t || 0;
  updateOnFoot(dt, V3(_ar.x, _ar.y + 0.95 + Math.sin(t * 11) * 0.02 * bump, _ar.z));
}
// ======================= ON FOOT =======================
// a machine is solid all round: the body is pushed out of its hull by the shortest way (a circle as wide as the hull let you walk in from the nose or the tail)
function hullOut(p, r = 0.45) {
  for (const u of UNITS) {
    if (u.kind !== 'veh' || !u.root.visible || !u.m.half) continue; const dx = p.x - u.pos.x, dz = p.z - u.pos.z; if (Math.abs(dx) > 14 || Math.abs(dz) > 14) continue; const h = u.m.half;
    if (u.cls === 'static') { const R = h.x + 0.6, d2 = dx * dx + dz * dz; if (d2 < R * R && d2 > 0.001) { const d = Math.sqrt(d2); p.x = u.pos.x + dx / d * R; p.z = u.pos.z + dz / d * R; } continue; }
    if (p.y > u.pos.y + h.y * 1.6 || u.pos.y > p.y + 1.8) continue;   // over it, or it hangs on a sling overhead
    let hx = h.x, hz = h.z; if (isAir(u)) { if (hz > 12 || Math.abs(u.speed) > 3 || u.falling) continue; hx = Math.min(hx, 1.1); hz *= 0.8; }   // of an aircraft only the body: you walk under the wings
    const s = Math.sin(u.yaw), c = Math.cos(u.yaw), x = dx * c - dz * s, z = dx * s + dz * c, ex = hx + r - Math.abs(x), ez = hz + r - Math.abs(z); if (ex <= 0 || ez <= 0) continue;
    const X = ex < ez ? (x < 0 ? -1 : 1) * (hx + r) : x, Z = ex < ez ? z : (z < 0 ? -1 : 1) * (hz + r); p.x = u.pos.x + X * c + Z * s; p.z = u.pos.z - X * s + Z * c;
  }
}
function updateOnFoot(dt, seat = null) {
  const B = PL.body;
  const zs = PL.zoom ? Math.min(0.55, camera.fov / 70) : 1;   // finer with a stronger sight
  PL.yaw -= MOUSE.dx * SENS.v * zs; PL.pitch = clamp(PL.pitch - MOUSE.dy * SENS.v * zs, -1.45, 1.45);
  if ((KEY.ShiftLeft || KEY.ShiftRight || KEY.Space) && PL.proneT) PL.proneT = false;   // running or jumping gets you up
  const swimming = !seat && !!PL.swim;   // decided at the end of last frame's movement
  if (swimming) { PL.proneT = false; PL.crouchT = false; }
  const prone = PL.proneT, crouch = !swimming && (KEY.ControlLeft || KEY.ControlRight || PL.crouchT || prone || !!seat);
  const ix = (KEY.KeyD ? 1 : 0) - (KEY.KeyA ? 1 : 0), iz = (KEY.KeyW ? 1 : 0) - (KEY.KeyS ? 1 : 0);
  const sprint = (KEY.ShiftLeft || KEY.ShiftRight) && iz > 0 && !crouch && !PL.zoom;
  const spd = (swimming ? (sprint ? 2.6 : 1.7) : prone ? 0.8 : crouch ? 1.6 : sprint ? 5.8 : PL.zoom ? 1.9 : 3.3) * (PL.spdK || 1);
  const fx = -Math.sin(PL.yaw), fz = -Math.cos(PL.yaw), rx = Math.cos(PL.yaw), rz = -Math.sin(PL.yaw);
  const chute = PL.chute && PL.chute.open;
  if (seat) { B.vel.set(0, 0, 0); PL.onGround = true; PL.vy = 0; PL.swim = false; } else {
  let mx = fx * iz + rx * ix, mz = fz * iz + rz * ix; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
  const sky = PL.chute && PL.chute.sky && !chute && !PL.onGround;   // free fall after climbing out of a plane
  if (sky) {   // a skydiver: W/A/S/D push you around a little
    // the air brakes a falling man as the square of his speed: about 55 m/s (200 km/h) flat, 85 m/s head down with Ctrl.
    // Out of an aircraft at 700 km/h he is left behind it within a second or two and falls like anybody else
    PL.skyNear = !!loosePlane(60);
    const a = (ix || iz ? 14 : 0) * dt; B.vel.x += mx * a; B.vel.z += mz * a;
    const vt = KEY.ControlLeft || KEY.ControlRight ? 85 : 55, sp = Math.hypot(B.vel.x, PL.vy, B.vel.z), f = 1 / (1 + 9.8 / (vt * vt) * sp * dt);
    B.vel.x *= f; B.vel.z *= f; PL.vy *= f;
  } else {
  const k = Math.min(1, dt * (PL.onGround ? 10 : chute ? 2 : PL.chute ? 0.05 : 1.5)), sp2 = chute ? 5 : spd;
  B.vel.x = lerp(B.vel.x, mx * sp2 * (ix || iz ? 1 : 0), k); B.vel.z = lerp(B.vel.z, mz * sp2 * (ix || iz ? 1 : 0), k);
  }
  const ox = B.pos.x, oz = B.pos.z;
  B.pos.x += B.vel.x * dt; B.pos.z += B.vel.z * dt;
  // a slope too steep to climb pushes back
  const n = normalAt(B.pos.x, B.pos.z, _v1);
  if (n.y < 0.62 && B.pos.y - heightAt(ox, oz) < 1.5 && heightAt(B.pos.x, B.pos.z) > heightAt(ox, oz)) { B.pos.x = ox + n.x * dt * 2; B.pos.z = oz + n.z * dt * 2; }
  COL_IN = true; collideCircle(B.pos, 0.35, crouch ? 1.2 : 1.75); COL_IN = false;
  hullOut(B.pos);
  inWorld(B.pos);
  if (PIT.list.length) pitStep(B, ox, oz);   // the walls of a trench or a dugout (dig.js)
  const gy = vlFloor(B.pos.x, B.pos.z, PIT.roofs.length ? pitGround(B.pos.x, B.pos.z, B.pos.y) : heightAt(B.pos.x, B.pos.z)), ws = waterAt(B.pos.x, B.pos.z);
  // deep water: afloat with the eyes just over the surface (Space lifts the head a little), no jumping
  PL.swim = !PL.chute && ws - gy > SWIM_DEPTH && B.pos.y < ws - 0.5;
  if (PL.swim) { const ty = ws - 1.45 + (KEY.Space ? 0.12 : 0); PL.vy = lerp(PL.vy, (ty - B.pos.y) * 3, Math.min(1, dt * 4)); PL.onGround = false; }
  else {
  if (PL.onGround && KEY.Space && !crouch) { PL.vy = 4.2; PL.onGround = false; }
  PL.vy -= 9.8 * dt;
  }
  if (PL.chute) {
    const C = PL.chute; C.t += dt;
    // in free fall the air holds the speed (above); the canopy only on Space (or by itself low down)
    if (!C.open && (C.sky ? KEY.Space && C.t > 0.5 || B.pos.y - gy < 150 : C.t > 1.2 || KEY.Space && C.t > 0.3)) { C.open = true; C.g = buildChute(); SND.whoosh(B.pos); }
    if (C.open) { if (PL.vy < -4.5) PL.vy = lerp(PL.vy, -4.5, Math.min(1, dt * 4)); C.g.position.copy(B.pos); C.g.rotation.y = PL.yaw; C.g.scale.setScalar(Math.min(1, C.g.scale.x + dt * 2.2)); }
  }
  B.pos.y += PL.vy * dt;
  if (B.pos.y <= gy) { if (PL.vy < -11 && !PL.swim) damage(B, (-PL.vy - 11) * 12, 'blast', null); B.pos.y = gy; PL.vy = Math.max(0, PL.vy); PL.onGround = !PL.swim; }
  else if (B.pos.y - gy > 0.3) PL.onGround = false;
  if (PL.chute && PL.onGround) { if (PL.chute.g) scene.remove(PL.chute.g); PL.chute = null; HUD.msg(tr('landed')); }
  }
  B.crouch = crouch; B.prone = prone; B.crouchSafe = crouch && Math.hypot(B.vel.x, B.vel.z) < 1;   // crouching slowly you step over a wire
  const moving = Math.hypot(B.vel.x, B.vel.z);
  PL.bob += moving * dt * (sprint ? 1.9 : 2.4);
  PL.eyeH = lerp(PL.eyeH || 1.62, prone ? 0.38 : crouch ? 1.05 : 1.62, Math.min(1, dt * 6));
  B.yaw = PL.yaw; B.spd = moving;
  // footsteps
  PL.stepAcc = (PL.stepAcc || 0) + moving * dt; if (PL.stepAcc > (sprint ? 1.6 : 1.2) && PL.onGround && AU.ctx) { PL.stepAcc = 0; burst(AU.master, anow(), 'lowpass', 700, 0.8, 0.09, crouch ? 0.05 : 0.15); }
  // weapons
  PL.fireT -= dt; PL.reloadT > 0 && (PL.reloadT -= dt) <= 0 && finishReload(); PL.switchT = Math.max(0, (PL.switchT || 0) - dt); PL.throwT = Math.max(0, (PL.throwT || 0) - dt);
  if (PL.bandT > 0) { PL.bandT -= dt; if (PL.bandT <= 0) wdHealDone(); }
  PL.zoom = MOUSE.r && PL.reloadT <= 0 && !sprint && !swimming && PL.bandT <= 0 && (PL.w === 'pri' || PL.w === 'rpg' || PL.w === 'stinger');
  const W = PL.weapons[PL.w], busy = PL.reloadT > 0 || PL.switchT > 0 || PL.bandT > 0 || sprint || swimming || PL.useT > 0;
  const SP = priSpec(), isPri = PL.w === 'pri', SG = SIGHTS[PL.sight] || SIGHTS.iron, scopeOn = SG.scope || PL.sight === 'iron' && SP.scope;
  const baseSpread = isPri ? (PL.zoom ? SP.aim * SG.k : SP.hip) : PL.zoom ? 0.0035 : 0.022, mvSpread = moving * (isPri && scopeOn && PL.zoom ? 0.02 : 0.006) + (PL.onGround ? 0 : 0.05);
  // how far away the enemy notices you: camouflage that fits the ground, crouching, standing still; a shot gives you away
  PL.lastShot = (PL.lastShot ?? 9) + dt;
  { let v = 1 - 0.6 * camoMatch(PL.camo, MAP.biome); if (PL.ghillie) v *= PL.grassSuit ? 0.6 : 0.75; if (prone) v *= 0.45; else if (crouch) v *= 0.65; if (sprint) v *= 1.25; if (moving < 0.3) v *= 0.8;
    const cv = coverAt(B.pos.x, B.pos.z), bush = cv.bush * (prone ? 1 : crouch ? 0.95 : 0.35), grass = Math.min(1, cv.grass * (prone ? 1.1 : crouch ? 0.4 : 0) * (PL.grassSuit ? 1.4 : 1));
    PL.cover = Math.max(bush, grass); v *= 1 - 0.85 * PL.cover * (moving > 2.5 ? 0.6 : 1);
    if (PL.lastShot < 2.5) v = Math.max(v, SP.scope || SP.cal === 'bur' ? 0.4 : 0.85); PL.vis = clamp(v, 0.03, 1); }
  PL.spread = lerp(PL.spread, (baseSpread + mvSpread) * (prone ? 0.55 : 1) + (crouch ? -0.002 : 0), Math.min(1, dt * 8));
  if (isPri && MOUSE.l && !busy && PL.fireT <= 0 && (SP.auto || !PL.lHeld)) {
    if (ohBlock(W)) { } else if (W.mag > 0) {
      PL.fireT = SP.rate; W.mag--; PL.lastShot = 0;
      const d = V3(0, 0, -1).applyEuler(camera.rotation), o = camera.position.clone();
      fireBullet(o, d, SP.cal, B, PL.spread);
      const mp = VIEW.pri.muz.getWorldPosition(V3()); muzzleFx(mp, d); SND.shot(o, shotSnd(SP.cal)); flashLight(mp, 6, 12, 0.05);
      PL.pitch += SP.kick + Math.random() * SP.kick * 0.5; PL.yaw += rand(-1, 1) * SP.kick * 0.35; PL.recoil = 1; PL.spread += SP.kick * 0.5; ohShot(W, SP);
      if (!SP.auto && !SP.one && SP.rate > 0.8) setTimeout(() => SND.clank(camera.position), 350);   // working the bolt
    } else if (PL.fireT <= 0) { PL.fireT = 0.3; SND.click(); reload(); }
  }
  PL.lHeld = MOUSE.l;
  // a sniper's scope breathes a little
  if (isPri && scopeOn && PL.zoom) { const b = PL.sight === 'x8' ? 1.8 : 1; PL.yaw += Math.sin(GAME.t * 1.3) * 0.00012 * b; PL.pitch += Math.cos(GAME.t * 1.7) * 0.0001 * b; }
  if (PL.w === 'rpg' && MOUSE.l && !busy && PL.fireT <= 0) {
    if (W.mag > 0) {
      W.mag--; PL.fireT = 0.6; PL.lastShot = 0;
      const d = V3(0, 0, -1).applyEuler(camera.rotation); d.x += rand(-1, 1) * PL.spread * 0.5; d.y += rand(-1, 1) * PL.spread * 0.5; d.normalize();
      const o = camera.position.clone().addScaledVector(d, 0.8).add(V3(0, -0.08, 0));
      launch('rpg', o, d.clone().multiplyScalar(120), B); muzzleFx(o, d, true); SND.shot(o, 'big'); CAM.shake = Math.max(CAM.shake, 0.4);
      for (let i = 0; i < 18; i++) SMOKE.add(o.x - d.x * 2, o.y, o.z - d.z * 2, -d.x * 7 + rand(-1, 1), rand(0, 1), -d.z * 7 + rand(-1, 1), rand(1.5, 3), 0.6, 3.5, 0xc9c2b5, 0xd6d0c4, 0.7, 0, 1.6, -0.1);
      PL.pitch += 0.06; setTimeout(() => reload(), 700);
    } else if (PL.fireT <= 0) { PL.fireT = 0.3; SND.click(); reload(); }
  }
  // the Stinger needs a heat lock: keep an aircraft in the sight while aiming
  if (PL.w === 'stinger') {
    let tg = null;
    if (PL.zoom && W.mag > 0) {
      const d = V3(0, 0, -1).applyEuler(camera.rotation); let bestA = 0.97;
      for (const u of UNITS) if (isAir(u) && u.alive && enemyOf(B, u)) { const c = unitCenter(u, _v2), to = V3().copy(c).sub(camera.position), L = to.length(); if (L > (u.nk || u.mirror && NK_PLANES.includes(u.type) && MISSION && MISSION.nk ? 4000 : 2600)) continue; const a = to.divideScalar(L).dot(d); if (a > bestA) { bestA = a; tg = u; } }
    }
    if (tg && tg === PL.lockU) { PL.lockT += dt; if (Math.floor(PL.lockT * 8) !== Math.floor((PL.lockT - dt) * 8)) SND.beep(PL.lockT > 1.4 ? 1500 : 900, 0.05); } else { PL.lockU = tg; PL.lockT = 0; }
    if (MOUSE.l && !busy && PL.fireT <= 0 && W.mag > 0 && PL.lockT > 1.4) {
      W.mag--; PL.fireT = 1;
      const d = V3(0, 0, -1).applyEuler(camera.rotation), o = camera.position.clone().addScaledVector(d, 1);
      const p = launch('stinger', o, d.clone().multiplyScalar(60), B, PL.lockU); muzzleFx(o, d, true); SND.shot(o, 'big'); PL.lockT = 0;
      if (PL.lockU.cls === 'heli' && Math.random() < 0.55) PL.lockU.flareT = 3;   // the pilot sees the launch
      setTimeout(() => reload(), 900);
    }
  }
  // laying a mine or a wire in front of your feet
  if (PL.w === 'ozm' && MOUSE.l && !busy && PL.fireT <= 0 && W.mag > 0) { PL.fireT = 1; W.mag--; const q = V3(B.pos.x + fx * 1.5, B.pos.y, B.pos.z + fz * 1.5); smLay(q.x, q.z); SND.clank(q); HUD.msg(tr('ozmPlaced')); }   // js/scatter.js
  if ((PL.w === 'tm62' || PL.w === 'wire') && MOUSE.l && !busy && PL.fireT <= 0 && W.mag > 0) {
    PL.fireT = 1; W.mag--;
    const px = B.pos.x + fx * 1.5, pz = B.pos.z + fz * 1.5;
    const t = PL.w === 'tm62' ? addTrap('tm62', px, pz, PL.side) : addTrap('wire', px - rx * 2, pz - rz * 2, PL.side, px + rx * 2, pz + rz * 2);
    t.owner = B; SND.clank(t.pos); HUD.msg(tr(PL.w === 'tm62' ? 'minePlaced' : 'wirePlaced'));
  }
  digUpdate(dt, B, busy, fx, fz, moving);   // the shovel and the lamps (dig.js)
  // holding E: clearing a trap or a mission task
  if (PL.useT > 0) {
    if (!KEY.KeyE || moving > 0.5) { PL.useT = 0; HUD.msg(tr('useStop')); }
    else { PL.useT -= dt; if (PL.useT <= 0) { const w = PL.useWhat; if (w.kind === 'trap') { w.t.armed = false; scene.remove(w.t.mesh); tpGone(w.t); HUD.msg(tr('trapCleared')); MISSION && MISSION.onClear && MISSION.onClear(w.t); } else if (w.done) w.done(); } }
  }
  // swimming: a breaststroke, the head rises with each pull and sinks into the glide
  if (swimming) {
    const prev = PL.swimPh || 0; PL.swimPh = prev + dt * (0.45 + Math.min(1, moving / 2) * 0.5);
    if (Math.floor(PL.swimPh) !== Math.floor(prev) && AU.ctx) burst(AU.master, anow(), 'bandpass', 900, 0.7, 0.45, moving > 0.5 ? 0.07 : 0.035, 0.08);   // the splash of a stroke
  }
  const swP = (PL.swimPh || 0) % 1;
  // the camera
  let bobY = Math.sin(PL.bob * 2) * 0.035 * Math.min(1, moving / 3), bobX = Math.cos(PL.bob) * 0.025 * Math.min(1, moving / 3);
  if (swimming) { bobY = Math.sin(swP * Math.PI * 2 - 0.6) * 0.07 + Math.sin(GAME.t * 1.7) * 0.03; bobX = Math.sin(GAME.t * 1.1) * 0.03; }
  // leaning round a corner (Q left, E right): the head moves sideways and tilts, a wall stops it
  if (!KEY.KeyE) PL.eLean = false;
  const leanW = seat || sprint || prone || PL.ride ? 0 : (KEY.KeyQ ? -1 : 0) + (KEY.KeyE && PL.eLean ? 1 : 0);
  let leanMax = 0.42; if (leanW) { const eye = V3(B.pos.x, B.pos.y + PL.eyeH, B.pos.z), side = V3(rx * leanW, 0, rz * leanW), w = rayBld(eye, side, 0.7); if (w) leanMax = Math.max(0, w.t - 0.25); if (PIT.deep) leanMax = Math.min(leanMax, tnGap(eye, side.x, side.z, 0.67) - 0.25); }
  PL.lean = lerp(PL.lean || 0, leanW * leanMax, Math.min(1, dt * 9)); PL.leanRoll = -PL.lean * 0.42;
  if (seat) camera.position.copy(seat); else camera.position.set(B.pos.x + rx * (bobX + PL.lean), B.pos.y + PL.eyeH + bobY - Math.abs(PL.lean) * 0.12, B.pos.z + rz * (bobX + PL.lean));
  camera.rotation.set(PL.pitch, PL.yaw, PL.leanRoll);
  const fov = PL.zoom ? (isPri ? SG.fov || SP.fov : 40) : 72; if (Math.abs(camera.fov - fov) > 0.1) { camera.fov = lerp(camera.fov, fov, Math.min(1, dt * 12)); camera.updateProjectionMatrix(); }
  // the weapon in the hands: sway, recoil, aiming down the sight, lowered while sprinting or reloading
  PL.recoil = Math.max(0, PL.recoil - dt * 9);
  const scoped = isPri && scopeOn && PL.zoom && camera.fov < 30; $('scope').style.display = scoped ? 'block' : 'none';
  if (scoped) { const rk = SG.scope || 'chev'; if ($('scope').dataset.k !== rk) { $('scope').dataset.k = rk; $('scope').innerHTML = RETICLE[rk]; } }
  $('rdot').style.display = isPri && SG.dot && PL.zoom && camera.fov < 56 && PL.reloadT <= 0 ? 'block' : 'none';
  for (const k of ['pri', 'rpg', 'stinger']) VIEW[k].g.visible = PL.w === k && !scoped && !swimming;
  VIEW.mine.visible = PL.w === 'tm62' && !swimming; VIEW.ozm.visible = PL.w === 'ozm' && !swimming; VIEW.wire.visible = PL.w === 'wire' && !swimming;
  if (VIEW.shovel) { VIEW.shovel.visible = PL.w === 'shovel' && !swimming; VIEW.lamp.visible = PL.w === 'lamp' && !swimming; }
  if (VIEW.swim) { VIEW.swim.visible = swimming; if (swimming) poseSwimArms(swP, moving); }
  const g = VIEW[PL.w] && VIEW[PL.w].g || (PL.w === 'tm62' ? VIEW.mine : PL.w === 'ozm' ? VIEW.ozm : PL.w === 'shovel' ? VIEW.shovel : PL.w === 'lamp' ? VIEW.lamp : VIEW.wire);
  const aimP = PL.w === 'pri' ? [0, -0.083, -0.3] : PL.w === 'rpg' ? [0, -0.06, -0.15] : PL.w === 'stinger' ? [-0.05, -0.08, -0.1] : [0.2, -0.25, -0.5];
  const hipP = PL.w === 'pri' ? [0.17, -0.2, -0.42] : PL.w === 'rpg' ? [0.2, -0.17, -0.2] : PL.w === 'stinger' ? [0.2, -0.18, -0.15] : PL.w === 'atgm' ? [0.23, -0.2, -0.38] : [0.25, -0.3, -0.5];
  const P0 = PL.zoom ? aimP : hipP, low = PL.reloadT > 0 || PL.switchT > 0 || PL.bandT > 0 || sprint ? 1 : 0;
  g.position.set(lerp(g.position.x, P0[0] + bobX * 0.6, Math.min(1, dt * 14)), lerp(g.position.y, P0[1] + bobY * 0.6 - low * 0.18, Math.min(1, dt * 14)), lerp(g.position.z, P0[2] + PL.recoil * 0.05, Math.min(1, dt * 20)));
  g.rotation.set(lerp(g.rotation.x, low * -0.6 + PL.recoil * 0.05, Math.min(1, dt * 10)), lerp(g.rotation.y, sprint ? 0.6 : 0, Math.min(1, dt * 8)), 0);
  digPose(g, dt);
  if (VIEW.rpg.head) VIEW.rpg.head.visible = PL.weapons.rpg ? PL.weapons.rpg.mag > 0 : false;
}

// ======================= VEHICLES =======================
const _aim = V3();
function vehAimPoint() { const d = V3(0, 0, -1).applyEuler(camera.rotation), rd = PL.veh && PL.veh.S.radar, far = rd ? CAL.zur.range : 1500, r = castRay(camera.position, d, far, PL.veh), T = !r && rd ? radarAir(PL.veh) : null; return _aim.copy(camera.position).addScaledVector(d, r ? r.t : T ? T.pos.distanceTo(camera.position) : far); }
function updateInVeh(dt) {
  const u = PL.veh;
  if (!u.alive) {   // the vehicle burns: the player gets out if still alive
    // flown into the ground: a plane's pilot does not live through it, a helicopter's is badly hurt
    if (PL.body.alive) { if (u.crash && u.cls === 'plane') damage(PL.body, 999, 'blast', null); else { exitVeh(); damage(PL.body, u.crash ? 60 : 28, u.crash ? 'blast' : 'fire', null); } } return;
  }
  const plane = u.cls === 'plane';
  const fb = PL.fiber && PROJ.includes(PL.fiber) ? PL.fiber : null; if (!fb) PL.fiber = null;
  if (PL.artyVeh !== u) { PL.artyVeh = u; PL.artyTgt = null; PL.artyMap = false; PL.callMap = null; }
  if (PL.artyMap && (!u.S.arty || fb)) PL.artyMap = false;
  if (PL.callMap && fb) PL.callMap = null;
  if (PL.callMap) {
    PL.mapCur.x = clamp(PL.mapCur.x + MOUSE.dx * 0.8, 0, 640); PL.mapCur.y = clamp(PL.mapCur.y + MOUSE.dy * 0.8, 0, 640); MOUSE.dx = MOUSE.dy = 0;
    if (MOUSE.l) { const sc = 640 / (WORLD.play * 2.1), x = (PL.mapCur.x - 320) / sc, z = (PL.mapCur.y - 320) / sc, p = V3(x, heightAt(x, z), z), m = PL.callMap; PL.callMap = null; if (m === 'bomb') callBomb(p); else if (m === 'tow') towCall(p); else callAir(p); }
    if (MOUSE.r) { if (PL.callMap === 'tow') towCall(null); PL.callMap = null; }
    MOUSE.l = MOUSE.r = false;
  }
  if (PL.artyMap) { PL.mapCur.x = clamp(PL.mapCur.x + MOUSE.dx * 0.8, 0, 640); PL.mapCur.y = clamp(PL.mapCur.y + MOUSE.dy * 0.8, 0, 640); MOUSE.dx = MOUSE.dy = 0; }
  if (fb) { PL.fbYaw -= MOUSE.dx * SENS.v * 0.6; PL.fbPitch = clamp(PL.fbPitch - MOUSE.dy * SENS.v * 0.6, -1.3, 0.6); if (MOUSE.l && fb.t > 0.6) fb.t = 1e3; }
  else { PL.camYaw -= MOUSE.dx * SENS.v; PL.camPitch = clamp(PL.camPitch - MOUSE.dy * SENS.v, plane ? -1.45 : -1.2, plane ? 1.45 : u.S.radar ? (MOUSE.r || PL.cam === 'fp' ? 1.4 : 1.1) : 0.8); }
  PL.vis = 1; $('scope').style.display = 'none'; $('rdot').style.display = 'none';
  PL.flareCd -= dt; PL.aamCd = (PL.aamCd || 0) - dt; PL.agmCd = (PL.agmCd || 0) - dt;
  if (u.cls === 'heli') flyHeli(u, dt);
  else if (plane) flyPlane(u, dt);
  else if (u.cls === 'static') { u.ai.target = null; }
  else {
    const thr = fb ? 0 : (KEY.KeyW ? 1 : 0) - (KEY.KeyS ? 1 : 0), st = fb ? 0 : (KEY.KeyD ? 1 : 0) - (KEY.KeyA ? 1 : 0);   // the operator does not drive while he flies the missile
    driveVeh(u, thr, st, dt);
    engineSound(u, 0.25 + Math.abs(u.speed) / u.S.maxV);
  }
  // the camera: behind and above (War Thunder style), through the gunner's sight on the right button, or the V view
  const ground = !isAir(u) && u.cls !== 'static';
  if (CFG.mode === 'real') PL.cam = 'fp';
  const sight = PL.cam === 'fp' || u.cls === 'static' || ground && MOUSE.r;
  const C = unitCenter(u, V3()), dist = plane ? (u.S.high || u.S.transport ? 55 : 26) : u.cls === 'heli' ? u.S.camD || 20 : u.cls === 'static' ? 4 : u.m.half.z * 2 + 6;
  if (sight) {
    u.root.position.copy(u.pos); u.root.updateMatrixWorld(true);   // this frame's pose, or the eye lags metres behind a fast jet
    const e = unitEye(u, V3()); camera.position.copy(e);
    if (u.cls === 'static') camera.position.set(u.pos.x + Math.sin(PL.camYaw) * 0.9, u.pos.y + 1.7, u.pos.z + Math.cos(PL.camYaw) * 0.9);
    camera.rotation.set(PL.camPitch, PL.camYaw, 0);
  } else {
    const cp = Math.cos(PL.camPitch);
    camera.position.set(C.x + Math.sin(PL.camYaw) * cp * dist, C.y - Math.sin(PL.camPitch) * dist + (plane ? 4 : 2.5), C.z + Math.cos(PL.camYaw) * cp * dist);
    const gy = heightAt(camera.position.x, camera.position.z) + 1; if (camera.position.y < gy) camera.position.y = gy;
    camera.rotation.set(PL.camPitch + (plane ? 0 : 0.08), PL.camYaw, 0);
  }
  const fov = sight && (MOUSE.r || ground) ? (MOUSE.r ? 22 : 45) : 70; if (Math.abs(camera.fov - fov) > 0.1) { camera.fov = lerp(camera.fov, fov, Math.min(1, dt * 10)); camera.updateProjectionMatrix(); }
  // first person: the cockpit or the cab around the eye; RMB in a ground vehicle looks through the gunner's sight
  const gunSight = ground && MOUSE.r && !!u.m.gun && !u.S.arty && !fb;
  const cockOn = !!(sight && !gunSight && !fb && COCKPITS[u.type]);
  if (cockOn && !u.m.cock) { u.m.cock = COCKPITS[u.type](); u.m.cock.position.copy(u.m.eye); u.root.add(u.m.cock); }
  if (u.m.cock) u.m.cock.visible = cockOn;
  if (u.m.ws) u.m.ws.visible = !cockOn;
  if (u.m.gun) u.m.gun.visible = !gunSight;   // the own barrel must not fill the sight
  if (gunSight) { const sc = $('scope'); sc.style.display = 'block'; if (sc.dataset.k !== 'tank') { sc.dataset.k = 'tank'; sc.innerHTML = RETICLE.tank; } }
  // flying the fibre-optic missile: the picture comes from its nose camera
  $('fpv').style.display = fb ? 'block' : 'none'; $('hud').classList.toggle('fpv', !!fb); POST.mat.uniforms.mono.value = fb ? 1 : 0;
  if (fb) {
    camera.position.copy(fb.pos).addScaledVector(fb.vel.clone().normalize(), 0.8);
    camera.rotation.set(PL.fbPitch, PL.fbYaw, 0);
    if (Math.abs(camera.fov - 50) > 0.1) { camera.fov = 50; camera.updateProjectionMatrix(); }
    const dist = fb.pos.distanceTo(u.pos), gh = fb.pos.y - heightAt(fb.pos.x, fb.pos.z);
    $('fpvT').innerHTML = tr('fiberHud').replace('%d', (dist / 1000).toFixed(2)).replace('%h', gh.toFixed(0)).replace('%n', u.ammoF) + '<br><small>' + tr('fiberLeft').replace('%s', Math.max(0, fb.S.life - fb.t).toFixed(0)) + '</small>';
    followSun(fb.pos);
  }
  // ground vehicles: the turret follows the camera; LMB the main gun, Space the machine gun
  if (u.S.arty && !fb) {
    let r = true, ap;
    if (PL.artyMap) { const sc = 640 / (WORLD.play * 2.1), x = (PL.mapCur.x - 320) / sc, z = (PL.mapCur.y - 320) / sc; ap = V3(x, heightAt(x, z), z); }
    else if (PL.artyTgt) ap = PL.artyTgt;
    else if (u.S.arty.cruise) { ap = u.pos; r = false; }   // only by the map: glcm.js
    else { const d = V3(0, 0, -1).applyEuler(camera.rotation); r = castRay(camera.position, d, u.S.arty.range + 400, u); ap = camera.position.clone().addScaledVector(d, r ? r.t : u.S.arty.range + 400); }
    if (PL.artyMap && MOUSE.r && !PL.artyRHeld) { PL.artyTgt = null; HUD.msg(tr('artyTgtOff')); } PL.artyRHeld = MOUSE.r;
    const dist = Math.hypot(ap.x - u.pos.x, ap.z - u.pos.z);
    if (u.m.turret) u.m.turret.rotation.y = angLerp(u.m.turret.rotation.y, wrapA(Math.atan2(-(ap.x - u.pos.x), -(ap.z - u.pos.z)) - u.yaw), Math.min(1, dt * 3));
    if (u.m.gun) u.m.gun.rotation.x = lerp(u.m.gun.rotation.x, artyElev(u, dist), Math.min(1, dt * 3));
    PL.artyInfo = { dist, ok: (r || !!u.S.arty.cruise) && dist <= u.S.arty.range };
    const click = MOUSE.l && !PL.artyHeld; PL.artyHeld = MOUSE.l;
    if (click) { if (u.S.tos) { if (!(u.reload > 0 || u.salvo > 0)) artyFire(u, tosAim(u)); } else if (!r && u.S.arty.cruise) HUD.msg(tr('glMap')); else if (!r || dist > u.S.arty.range) HUD.msg(tr('artyFar')); else if (u.reload > 0 || u.salvo > 0) HUD.msg(tr('reloading')); else { if (PL.artyMap) PL.artyTgt = ap.clone(); if (artyFire(u, ap)) HUD.msg(tr('artyGo')); } }
  } else PL.artyInfo = null;
  if (!isAir(u) && u.S.gun && !fb && !u.S.arty) {
    const ap = vehAimPoint(), cal = blCal(u); PL.gunR = ap.distanceTo(u.pos); aimTurret(u, cal ? blAim(muzzleWorld(u, V3()), cal, ap) : ap, dt);   // the sight is set to the range under the crosshair
    if (MOUSE.l) { if (vehFire(u) && (u.S.gun === 'shell115' || u.S.gun === 'he73')) HUD.msg(tr('reloading')); }
    if (KEY.Space && u.S.mg) vehFire(u, 'mg');
  }
  PL.body.pos.copy(u.pos);
}
// the weapons an aircraft carries right now, in the order of keys 1-4
const AIRW = ['rocket', 'bomb', 'agm', 'aam', 'cm', 'rad'];
const airHas = (u, w) => w === 'rocket' ? u.ammoR > 0 : w === 'bomb' ? u.ammoB > 0 : w === 'agm' ? u.ammoG > 0 : w === 'cm' ? u.ammoC > 0 : w === 'rad' ? u.ammoM > 0 : u.ammoA > 0;
// the point on the ground under the crosshair, far out: where a guided bomb or a cruise missile is sent
function farAim(maxD) { const d = V3(0, 0, -1).applyEuler(camera.rotation), r = castRay(camera.position, d, maxD, PL.veh); return r ? V3().copy(camera.position).addScaledVector(d, r.t) : null; }
// the lock of a guided bomb: the circle goes where the crosshair meets the ground and snaps onto the enemy nearest
// to that point (vehicles first, up to 150 m from it); with the crosshair on the sky, onto the enemy nearest the nose.
// Returns { u: the locked enemy or null, p: the point }
// what else the laser can lock on: the enemy's points, his airfield and his main base
function laserBases(u) {
  if (!MISSION || !MAP) return []; const out = [], en = other(u.side), add = (x, z, r, name) => out.push({ x, z, r, name, p: V3(x, heightAt(x, z), z) });
  for (const p of MISSION.pts || []) if (p.owner === en) add(p.x, p.z, p.r, tr('point') + ' ' + p.name);
  for (const F of aeroFields()) if (aeroOwner(F) === en) add(F.x, F.z, 260, tr('lzField'));
  const b = MAP.bases && MAP.bases[en]; if (b) add(b.x, b.z, 150, tr('lzBase')); return out;
}
// the base under the crosshair: the point it meets the ground at lies inside, or the base is within 1.5 degrees of it
function laserBase(u, p) {
  const c = camera.position, d = V3(0, 0, -1).applyEuler(camera.rotation), v = V3(); let best = null, bs = 1;
  for (const b of laserBases(u)) {
    v.copy(b.p).sub(c); const L = v.length(); if (L > 14000) continue;
    const k = Math.min(p ? Math.hypot(p.x - b.x, p.z - b.z) / (b.r + 80) : 9, Math.acos(clamp(v.dot(d) / L, -1, 1)) / 0.026); if (k < bs) { bs = k; best = b; }
  }
  return best;
}
function kabTarget(u, nk) {
  const p = farAim(9000);
  const fw = V3(0, 0, -1).applyEuler(u.root.rotation); fw.y = 0; fw.normalize();
  let best = null, bs = p ? 150 : -0.85;
  for (const t of UNITS) {
    if (!t.alive || isAir(t) || !enemyOf(u, t) || t.inVeh) continue;
    if (p) { const d = Math.hypot(t.pos.x - p.x, t.pos.z - p.z) * (t.kind === 'veh' ? 0.6 : 1); if (d < bs) { bs = d; best = t; } }
    else {
      const dx = t.pos.x - u.pos.x, dz = t.pos.z - u.pos.z, L = Math.hypot(dx, dz); if (L > 6000 || L < 100) continue;
      const a = -(dx * fw.x + dz * fw.z) / L * (t.kind === 'veh' ? 1.05 : 1); if (a < bs) { bs = a; best = t; }
    }
  }
  // only a nuclear warhead locks onto bases; everything else takes machines, men or the spot on the ground
  const b = nk || u.ammoC > 0 && u.cmK && PSPEC[u.cmK].nuke ? laserBase(u, p) : null;
  if (b) return { u: null, p: b.p, b };
  return { u: best, p: best ? V3().copy(best.pos) : p };
}
function airWeapons(u, dt) {
  const ap = vehAimPoint();
  if (!airHas(u, PL.sel || 'rocket')) PL.sel = AIRW.find(w => airHas(u, w)) || 'rocket';
  const fire = w => {
    if (w === 'rocket') airFire(u, 'rocket', u.cls === 'plane' ? null : ap);
    else if (w === 'bomb') {
      const kab = PSPEC[u.bombK || 'bomb'].guided && u.mgT <= 0 && u.ammoB > 0, T = kab ? kabTarget(u) : null;
      airFire(u, 'bomb', T && T.p, T && T.u); if (kab) HUD.msg(T && T.b ? tr('lzLock').replace('%', T.b.name) : tr(T && T.u ? 'kabLock' : T && T.p ? 'kabGo' : 'kabNone'));
    }
    else if (w === 'cm' && u.mgT <= 0 && u.ammoC > 0) { const T = kabTarget(u); if (airFire(u, 'cm', T.p, T.u) !== false) HUD.msg(T.b ? tr('lzLock').replace('%', T.b.name) : tr(u.cmK && T.u ? 'cxGo' : 'cmGo')); }
    else if (w === 'agm' && PL.agmCd <= 0 && u.ammoG > 0) {
      PL.agmCd = 1.2; if (u.cls !== 'plane') { airFire(u, 'agm', ap); return; }
      const T = kabTarget(u); if (!T.p) { HUD.msg(tr('agmNone')); return; }   // nothing for the laser: the missile stays
      airFire(u, 'agm', T.p, T.u); HUD.msg(tr(T.u ? 'agmLock' : 'agmGo'));
    }
    else if (w === 'aam' && PL.lockU && PL.lockT > 1 && PL.aamCd <= 0 && PL.lockU.pos.distanceTo(u.pos) < 3200) { airFire(u, 'aam', null, PL.lockU); PL.aamCd = 1.5; PL.lockT = 0; }
    else if (w === 'rad' && u.ammoM > 0) { if (PL.sel !== 'rad') { PL.sel = 'rad'; PL.lockU = null; PL.lockT = 0; } else if (PL.lockU && PL.lockT > 1 && PL.aamCd <= 0) { airFire(u, 'rad', null, PL.lockU); PL.aamCd = 2; } }
  };
  if (MOUSE.l && u.S.gun) airFire(u, 'gun', u.cls === 'plane' ? null : ap);
  if (MOUSE.r) fire(PL.sel);
  if (KEY.KeyR) fire('rocket');
  if (KEY.Space && u.cls === 'plane') fire('bomb');
  if (KEY.KeyT) fire('agm');
  if (KEY.KeyQ) fire('aam');
  if (KEY.KeyG) fire('cm');
  if (KEY.KeyH) fire('rad');
  // the seeker of the R-60 looks for an enemy aircraft near the nose
  const fw = V3(0, 0, -1).applyEuler(u.root.rotation); const rad = PL.sel === 'rad' && u.ammoM > 0, far = rad ? PSPEC[u.radK].range : 3200; let tg = null, best = rad ? 0.87 : 0.94;   // the radar sees much further and wider, but not through a hill
  if (rad || u.ammoA > 0) for (const t of UNITS) if (isAir(t) && t.alive && enemyOf(u, t)) { const to = V3().copy(t.pos).sub(u.pos), L = to.length(); if (L > far || L < 150) continue; const a = to.divideScalar(L).dot(fw) + (rad && t === PL.lockU ? 0.02 : 0); if (a > best && (!rad || radSees(u, t))) { best = a; tg = t; } }
  if (tg && tg === PL.lockU) { PL.lockT += dt; if (Math.floor(PL.lockT * 8) !== Math.floor((PL.lockT - dt) * 8)) SND.beep(PL.lockT > 1 ? 1500 : 900, 0.04); } else { PL.lockU = tg; PL.lockT = 0; }
  if (tg && PL.lockT > 1 && PL.lockT - dt <= 1) COCKPIT.say('lock');
  // the bombs leaving, and the last of the ammunition gone
  const tot = u.ammoR + u.ammoB + u.ammoA + u.ammoG + u.ammoC + (u.ammoM || 0);
  if (u.ammoB < (u.voxB ?? u.ammoB)) COCKPIT.say('drop');
  if (tot === 0 && u.voxT > 0) COCKPIT.say('ammo');
  u.voxB = u.ammoB; u.voxT = tot;
}
function flyHeli(u, dt) {
  // arcade helicopter: the machine turns to where you look; W/S forward and back, A/D sideways, Space/Ctrl up and down
  const ground = heightAt(u.pos.x, u.pos.z);
  const fwd = (KEY.KeyW ? 1 : 0) - (KEY.KeyS ? 1 : 0), side = (KEY.KeyD ? 1 : 0) - (KEY.KeyA ? 1 : 0);
  const up = (KEY.Space ? 1 : 0) - (KEY.ControlLeft || KEY.KeyC ? 1 : 0);
  const onGround = u.pos.y - ground < 2.2;
  u.heat = up > 0 ? 1 : up < 0 ? 0.55 : 0.75;   // the collective down takes power off the engines: cooler exhaust
  u.yaw = angLerp(u.yaw, PL.camYaw, Math.min(1, dt * (onGround ? 0.3 : 1.3)));
  const fx = -Math.sin(u.yaw), fz = -Math.cos(u.yaw), rx = Math.cos(u.yaw), rz = -Math.sin(u.yaw);
  const want = V3(fx * fwd * 62 + rx * side * 22, up * 12, fz * fwd * 62 + rz * side * 22);
  if (onGround && up <= 0) want.set(0, Math.min(0, want.y), 0);
  u.vel.lerp(want, Math.min(1, dt * (u.S.iner || 0.9)));
  u.pos.addScaledVector(u.vel, dt);
  if (u.vel.y < -7 && u.pos.y - ground < Math.min(60, -u.vel.y * 3)) COCKPIT.say('alt');
  if (u.hp < u.maxHp * 0.25) COCKPIT.say('eject');   // coming down too fast for a landing
  if (u.pos.y < ground + 0.3) { if (u.vel.y < -7 || u.vel.length() > 20) kill(u, null, 'crash'); u.pos.y = ground + 0.3; u.vel.y = Math.max(0, u.vel.y); }
  collideCircle(u.pos, 3, 3);
  const local = V3().copy(u.vel).applyAxisAngle(V3(0, 1, 0), -u.yaw);
  u.pitch = lerp(u.pitch, clamp(local.z / 60, -0.35, 0.3), Math.min(1, dt * 3)); u.roll = lerp(u.roll, clamp(-local.x / 30, -0.4, 0.4), Math.min(1, dt * 3));
  u.speed = Math.hypot(u.vel.x, u.vel.z); inWorld(u.pos);
  placeVeh(u, dt);
  if (u.m.rotor) { u.m.rotor.rotation.y += dt * 26; if (u.m.rotor2) u.m.rotor2.rotation.y -= dt * 26; if (u.m.tail) u.m.tail.rotation.x += dt * 45; u.m.disc.material.opacity = 0.18; }
  engineSound(u, 0.5 + u.speed / 60 + Math.abs(up) * 0.2);
  airWeapons(u, dt);
}
const _gpw = V3();
function flyPlane(u, dt) {
  // War Thunder style mouse aim: the aircraft flies itself towards where the camera looks; C holds the aim for a free look
  if (KEY.KeyC) { if (!PL.fl) PL.fl = { y: PL.camYaw, p: PL.camPitch }; }
  else if (PL.fl) { PL.camYaw = PL.fl.y; PL.camPitch = PL.fl.p; PL.fl = null; }
  const aimY = PL.fl ? PL.fl.y : PL.camYaw, aimP = PL.fl ? PL.fl.p : PL.camPitch;
  const heavy = !!u.S.high || !!u.S.transport, wep = KEY.ShiftLeft || KEY.ShiftRight;
  u.thr = clamp((u.thr ?? 0.7) + ((KEY.KeyW ? 1 : 0) - (KEY.KeyS ? 1 : 0)) * dt * 0.4, u.gear > 0.5 || airBrake(u) ? 0 : 0.25, 1);
  u.heat = wep ? 1.4 : u.thr ** 1.5;   // how bright the engine is to a heat seeker (flares)
  const swK = u.m.wings ? u.sweep || 0 : -1;
  // the real top speed of the type (S.vmax) on full throttle and afterburner; without the afterburner a jet fighter
  // gets about 55% of it, a subsonic aircraft 90%; with the wings spread a swing-wing jet cannot reach it
  const pf = u.pf || { bank: 0, lift: 1, power: 1, pitch: 1 };   // damage by part (combat.js)
  const top = pf.power * (swK < 0 ? 1 : lerp(0.8, 1, swK)) * (u.S.vmax || u.S.maxV) * (0.32 + 0.68 * u.thr) * (wep ? 1 : u.S.mach ? 0.55 : 0.9) * (1 - 0.45 * (u.gear || 0));   // the gear and the flaps hold it back
  // the engine pulls towards the top speed of this throttle (a jet on afterburner harder), and gravity takes speed
  // in a climb and gives it back in a dive: a long steep climb bleeds the speed away
  if (!(u.speed > 0)) u.speed = 150;
  const acc = clamp((top - u.speed) * 0.3, -25, wep && u.S.mach ? 12 : wep ? 8 : 4.5);
  u.speed = Math.max(0, u.speed + (acc - 9.8 * Math.sin(u.pitch) - brakeDrag(u, heavy)) * dt);
  // the stall: below the stall speed the wing stops carrying the aircraft. It sinks, the controls go soft, the nose
  // drops and a wing goes down. Out of it: nose down and throttle, gain speed, then pull out
  // the thick air low down carries it at a much lower speed than the thin air high up (stallAlt in aero.js), and near
  // the ground it only settles, without the spin: otherwise there is no slowing down for a landing
  const hAgl = u.pos.y - groundY(u.pos.x, u.pos.z), stallV = (u.S.stall || u.S.maxV * 0.27) * stallAlt(hAgl) * pf.lift * (1 - 0.22 * (u.gear || 0)), lift = clamp((u.speed / stallV) ** 2, 0, 1);
  if (!u.stalled && u.speed < stallV && hAgl > 120) { u.stalled = true; u.spinDir = Math.random() < 0.5 ? -1 : 1; HUD.warn(tr('stall')); }
  if (u.stalled && u.speed > stallV * 1.2 && u.pitch < 0.15) u.stalled = false;
  if (lift < 1) u.sink = Math.min(u.stalled ? 70 : lerp(9, 70, smooth(60, 400, hAgl)), (u.sink || 0) + 9.8 * (1 - lift) * dt);
  else if (!u.stalled) u.sink = Math.max(0, (u.sink || 0) - 12 * dt);
  if (!u.stalled && u.speed < stallV * 1.25 && (PL.lowSpdT = (PL.lowSpdT || 0) - dt) <= 0) { PL.lowSpdT = 3; HUD.msg(tr('lowSpeed')); SND.beep(700, 0.15); COCKPIT.say('speed'); }
  if (u.stalled && (PL.stallT = (PL.stallT || 0) - dt) <= 0) { PL.stallT = 0.5; SND.beep(500, 0.2); }   // the stall warning horn
  if (u.stalled) COCKPIT.say('stall');
  if (u.speed > (u.S.vmax || u.S.maxV) * 1.05) COCKPIT.say('over');   // a long dive past the limit
  if (u.hp < u.maxHp * 0.25) COCKPIT.say('eject');
  const dir = V3(0, 0, -1).applyEuler(new THREE.Euler(aimP + 0.08, aimY, 0, 'YXZ'));
  const wy = Math.atan2(-dir.x, -dir.z), wp = Math.asin(clamp(dir.y, -1, 1));
  const ey = wrapA(wy - u.yaw), ep = wp - u.pitch, trn = (u.S.ptr || (heavy ? 0.35 : 0.85)) * (swK < 0 ? 1 : lerp(1.3, 0.85, swK)) * (u.stalled ? 0.2 : 1) * pf.pitch;   // spread wings turn harder; a shot-up tail answers less
  const roll = (KEY.KeyA ? 1 : 0) - (KEY.KeyD ? 1 : 0);
  u.yaw += clamp(ey, -trn * dt, trn * dt) + roll * dt * 0.25; u.pitch += clamp(ep, -trn * 0.85 * dt, trn * 0.85 * dt);
  if (u.stalled) { u.pitch -= (0.45 + 0.5 * (1 - lift)) * dt; u.yaw += u.spinDir * (1 - lift * 0.6) * dt * 0.7; }
  u.pitch = clamp(u.pitch, -1.3, 1.3);
  // A/D roll the aircraft round as far as you hold them: a full roll, a barrel roll with the nose up; let go and
  // it rolls back the short way to the bank of the turn
  const rr = u.S.rollR || (heavy ? 1.1 : 3.4);
  if (u.stalled) u.roll += wrapA(u.spinDir * (0.9 + 0.3 * Math.sin((GAME.t || 0) * 2.3)) - u.roll) * Math.min(1, dt * 2);
  else if (roll) u.roll += roll * rr * pf.pitch * dt;
  else u.roll += wrapA(clamp(ey * 2.2, -1.3, 1.3) + pf.bank - u.roll) * Math.min(1, dt * 3);
  u.roll = wrapA(u.roll);
  u.yaw += pf.bank * 0.25 * dt;   // the shorter wing pulls it round: hold the opposite bank to fly straight
  u.vel.set(0, 0, -u.speed).applyEuler(new THREE.Euler(u.pitch, u.yaw, 0, 'YXZ'));
  u.vel.y -= u.sink || 0; gearFlare(u);
  u.pos.addScaledVector(u.vel, dt);
  if (gearFly(u)) { if (u.alive) placeVeh(u, dt); return; }   // aero.js: a touchdown on the wheels, or a crash
  if (Math.abs(u.pos.x) > WORLD.play + 300 || Math.abs(u.pos.z) > WORLD.play + 300) { u.yaw = angLerp(u.yaw, Math.atan2(u.pos.x, u.pos.z), dt * 0.8); HUD.msg(tr('leaveArea')); COCKPIT.say('area'); }
  placeVeh(u, dt);
  // the ground proximity warning, only low down (under 150 m): sinking onto the ground within 5 seconds, or a slope
  // ahead within 2.5 seconds, or under 40 m and still going down
  const agl = u.pos.y - heightAt(u.pos.x, u.pos.z);
  if (u.speed > 40 && agl < 150 && !(u.gear > 0.5)) {
    let near = agl < 40 && u.vel.y < -1 || u.vel.y < -3 && agl / -u.vel.y < 5;
    const p = _gpw.copy(u.pos);
    for (let k = 0; k < 5 && !near; k++) { p.addScaledVector(u.vel, 0.5); near = p.y < heightAt(p.x, p.z) + 4; }
    if (near) COCKPIT.say('pull');
    else if (!u.stalled && Math.abs(u.roll) > 0.9) COCKPIT.say('bank');   // a steep bank low down
  }
  // a wing tip, the nose or the tail in the ground or a house: a wing tears off, anything else is a crash
  const tq = airTouch(u); if (tq) { if (tq.side) HUD.msg(tr('wingLost')); kill(u, null, tq.side < 0 ? 'wingL' : tq.side > 0 ? 'wingR' : 'crash'); return; }
  engineSound(u, u.thr + (wep ? 0.2 : 0));
  airWeapons(u, dt);
}
// War Thunder style marks for aircraft and tanks: where the nose (or the gun) points, a lead mark on the enemy aircraft,
// and where the bombs will fall
function vehMarks() {
  const u = PL.veh, put = (id, p) => { const el = $(id); const s = p && toScreen(p); if (!s || s.off) { el.style.display = 'none'; return; } el.style.display = 'block'; el.style.left = s.x + 'px'; el.style.top = s.y + 'px'; };
  if (!u || !u.alive) {
    for (const id of ['nose', 'lead', 'bsight', 'gunret']) $(id).style.display = 'none';
    if (!u && PL.chute && PL.chute.sky) { const lp = loosePlane(3000); if (lp) put('lead', unitCenter(lp.u, V3())); }   // where the empty plane is
    return;
  }
  const air = isAir(u);
  put('nose', air ? V3().copy(u.pos).addScaledVector(V3(0, 0, -1).applyEuler(u.root.rotation), 600) : null);
  // lead: where to aim the guns at the nearest enemy aircraft in front
  let lp = null;
  if (air && u.S.gun) {
    const fw = V3(0, 0, -1).applyEuler(u.root.rotation); let best = 0.8, T = null;
    for (const t of UNITS) if (isAir(t) && t.alive && enemyOf(u, t)) { const to = V3().copy(t.pos).sub(u.pos), L = to.length(); if (L > 1600) continue; const a = to.divideScalar(L).dot(fw); if (a > best) { best = a; T = t; } }
    if (T) { const d = T.pos.distanceTo(u.pos), p = blLead(u.pos, u.S.gun, unitCenter(T, V3()), T.vel, 1, u.speed); lp = p; PL.airR = { t: GAME.t || 0, d }; }
  }
  if (u.S.radar) { const T = radarAir(u); if (T) lp = blLead(muzzleWorld(u, V3()), blCal(u), unitCenter(T, V3()), T.vel); }
  put('lead', lp);
  // the bomb sight: fall time from this height, the bomb keeps the aircraft's speed
  let bp = null, bl = '';
  if (air) for (const p of PROJ) if (p.lase && p.owner === u) { const L = p.lase; bp = L.spot; bl = L.base ? L.base.name : L.u ? tr('lzUnit') : ''; break; }   // the laser spot of a weapon in flight
  if (!bp && air && (u.ammoB > 0 && PSPEC[u.bombK || 'bomb'].guided || u.ammoC > 0 && (PL.sel === 'cm' || !(u.ammoB > 0)) || u.cls === 'plane' && u.ammoG > 0 && (PL.sel === 'agm' || !(u.ammoB > 0)))) {   // a guided bomb or a Kh-25: the mark shows the point it will go for
    const now = performance.now(); if (!PL.kabAt || now - PL.kabAt > 250) { PL.kabAt = now; PL.kabAim = kabTarget(u); }
    const T = PL.kabAim; bp = T.p; bl = T.b ? T.b.name : T.u ? tr('lzUnit') : ''; if (bp && bl) bl += ' · ' + (bp.distanceTo(u.pos) / 1000).toFixed(1) + ' ' + tr('u_km');
  }
  if (!bp && air && u.ammoB > 0 && u.cls === 'plane') {
    const p = V3().copy(u.pos), v = V3().copy(u.vel);
    for (let i = 0; i < 200; i++) { v.y -= 9.8 * 0.1; p.addScaledVector(v, 0.1); if (p.y < heightAt(p.x, p.z)) break; }
    p.y = heightAt(p.x, p.z); bp = p;
  }
  put('bsight', bp); { const e = $('bsight'); if (e.dataset.l !== bl) { e.dataset.l = bl; e.classList.toggle('lock', !!bl); } }
  put('gunret', !air && u.m.muz && u.cls !== 'static' ? muzzleWorld(u, V3()).addScaledVector(muzzleDir(u, V3()), 400) : null);
}
// ======================= PER FRAME =======================
function updatePlayer(dt) {
  if (!PL.body) return;
  PL.supp = Math.max(0, PL.supp - dt * 0.6); PL.deaf = Math.max(0, PL.deaf - dt); PL.airT = Math.max(0, PL.airT - dt);
  if (AU.master) { AU.master.gain.setTargetAtTime(0.5 * (1 - Math.min(0.3, PL.deaf * 0.15)), anow(), 0.05); AU.muffle.frequency.setTargetAtTime(PL.deaf > 0 ? lerp(16000, 600, Math.min(1, PL.deaf / 2)) : 20000, anow(), 0.08); }
  if (PL.smoke) { PL.smoke.t -= dt; if (PL.smoke.t > 0 && Math.random() < dt * 14) SMOKE.add(PL.smoke.p.x, PL.smoke.p.y + 0.3, PL.smoke.p.z, rand(-0.4, 0.4) + 0.8, rand(1.5, 3), rand(-0.4, 0.4), rand(4, 7), 0.6, 5, 0xc41e1a, 0xd8706a, 0.85, 0, 0.3, -0.05); }
  if (!PL.body.alive) {
    if (PL.ride || PL.chute || PL.armor) ridePurge();
    const B = PL.body, g = rgFloor(B.pos.x, B.pos.z, B.pos.y);   // a body in the air falls, but not through a floor
    if (!PL.veh && !B.inVeh && B.pos.y > g + 0.05) { PL.vy = Math.max((PL.vy || 0) - 9.8 * dt, -55); B.pos.y = Math.max(g, B.pos.y + PL.vy * dt); B.pos.x += B.vel.x * dt; B.pos.z += B.vel.z * dt; B.vel.multiplyScalar(1 - Math.min(1, dt * 0.5)); B.root.position.copy(B.pos); } camera.position.y = lerp(camera.position.y, PL.body.pos.y + 0.3, Math.min(1, dt * 3)); camera.rotation.z = lerp(camera.rotation.z, 1.2, dt * 2); return; }
  if (PL.ride) updateRide(dt); else if (PL.veh) updateInVeh(dt); else if (PL.armor) updateArmor(dt); else updateOnFoot(dt);
  // shake
  if (CAM.shake > 0) { const s = CAM.shake * 0.04; camera.position.x += rand(-s, s); camera.position.y += rand(-s, s); camera.rotation.z = rand(-s, s) * 0.5; CAM.shake = Math.max(0, CAM.shake - dt * 2.5); } else camera.rotation.z = PL.veh || PL.ride ? 0 : PL.leanRoll || 0;
  PL.hurtT = Math.max(0, PL.hurtT - dt);
  MOUSE.dx = MOUSE.dy = 0;
}
onPlayerHurt = (dmg, dir, from) => {
  PL.hurtT = 1; SND.hurt(); CAM.shake = Math.max(CAM.shake, 0.25);
  if (dir) PL.hurtDir = Math.atan2(dir.x, dir.z) - PL.yaw; else if (from && from.pos) PL.hurtDir = Math.atan2(PL.body.pos.x - from.pos.x, PL.body.pos.z - from.pos.z) - PL.yaw;
};

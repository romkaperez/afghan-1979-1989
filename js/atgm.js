'use strict';
// ======================= THE HAND-HELD GUIDED MISSILE =======================
// A second weapon (slot 2): the «Metis», the Dragon for the mujahideen. LMB launches, then you fly the missile yourself
// through its nose camera, as from the BMP: the mouse steers, LMB or G sets it off. You stand still meanwhile.
SEC_CHOICE.splice(1, 0, 'atgm');
const ATGM = { p: null, held: false, yaw: 0, pitch: 0 };
const _atLoadout = giveLoadout;
giveLoadout = function (L) {
  _atLoadout(L); PL.reloadT = 0; PL.fireT = 0;   // a reload of the last life does not go on
  if (L.sec === 'atgm') { WSLOT[1] = 'atgm'; PL.weapons.atgm = { mag: 1, res: L.char === 'at' ? 5 : 3 }; }
};
const _atName = wName;
wName = slot => slot === 'atgm' ? tr(PL.side === 'muj' ? 'w_atgmM' : 'w_atgm') : _atName(slot);

function buildViewATGM(muj) {
  const g = new THREE.Group(), w = grp(g), O = smat(muj ? 0x55603c : 0x474f35, 0.6), K = smat(0x232421, 0.6);
  tubeZ(w, 0.062, 1.05, O, 0, 0, -0.05, 14);
  for (const z of [-0.6, 0.5]) tubeZ(w, 0.076, 0.07, K, 0, 0, z, 14);
  part(w, BOX(0.05, 0.07, 0.13), K, -0.085, 0.035, -0.36); tubeZ(w, 0.02, 0.06, smat(0x35566b, 0.2), -0.085, 0.04, -0.45, 10);   // the sight with its screen
  part(w, BOX(0.03, 0.12, 0.05), K, 0, -0.11, -0.05); part(w, BOX(0.03, 0.1, 0.04), K, 0, -0.1, -0.33);
  bake(w);
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.renderOrder = 10; } }); g.visible = false;
  return { g, w };
}
const _atViews = setupViewModels;
setupViewModels = function (side) { _atViews(side); VIEW.atgm = buildViewATGM(side === 'muj'); VIEW.root.add(VIEW.atgm.g); };

const _atDig = digUpdate;
digUpdate = function (dt, B, busy, fx, fz, moving) {
  _atDig(dt, B, busy, fx, fz, moving);
  if (VIEW.atgm) VIEW.atgm.g.visible = PL.w === 'atgm' && !PL.swim;
  if (!MOUSE.l) ATGM.held = false;
  const W = PL.weapons.atgm; if (PL.w !== 'atgm' || !W || ATGM.p || !MOUSE.l || ATGM.held || busy || PL.fireT > 0) return;
  ATGM.held = true;
  if (PL.ride || PL.armor || !PL.onGround) { HUD.msg(tr('atGround')); return; }
  if (W.mag <= 0) { SND.click(); if (W.res > 0) reload(); else HUD.msg(tr('atNone')); return; }
  const d = V3(0, 0, -1).applyEuler(camera.rotation), o = camera.position.clone().addScaledVector(d, 0.9);
  if (castRay(camera.position, d, 6, B)) { HUD.msg(tr('atBlocked')); return; }   // it would go off in your face
  W.mag--; PL.fireT = 1; PL.lastShot = 0;
  ATGM.yaw = PL.yaw; ATGM.pitch = Math.min(0.6, PL.pitch + 0.04);
  const p = launch('fiber', o, d.clone().multiplyScalar(40), B);
  p.S = Object.assign({}, p.S, { dmg: 1850 });   // one hit is enough for a tank
  p.steer = () => V3(-Math.sin(ATGM.yaw) * Math.cos(ATGM.pitch), Math.sin(ATGM.pitch), -Math.cos(ATGM.yaw) * Math.cos(ATGM.pitch));
  p.player = true; ATGM.p = p; fiberStart(p, o); muzzleFx(o, d, true); SND.shot(o, 'big'); HUD.msg(tr('fiberGo'));
  for (let i = 0; i < 14; i++) SMOKE.add(o.x - d.x * 2, o.y, o.z - d.z * 2, -d.x * 6 + rand(-1, 1), rand(0, 1), -d.z * 6 + rand(-1, 1), rand(1.5, 3), 0.6, 3, 0xc9c2b5, 0xd6d0c4, 0.7, 0, 1.5, -0.1);
};
// the picture from the missile on or off
function atgmView(on) {
  $('fpv').style.display = on ? 'block' : 'none'; $('hud').classList.toggle('fpv', on); POST.mat.uniforms.mono.value = on ? 1 : 0; VIEW.root.visible = !on && !PL.veh && !PL.ride;
}
const AT_STILL = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'Space', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
const _atFoot = updateOnFoot;
updateOnFoot = function (dt, ...a) {
  const p = ATGM.p; if (!p || !PROJ.includes(p)) return _atFoot(dt, ...a);
  ATGM.yaw -= MOUSE.dx * SENS.v * 0.6; ATGM.pitch = clamp(ATGM.pitch - MOUSE.dy * SENS.v * 0.6, -1.3, 0.6);
  if (!MOUSE.l) ATGM.held = false; else if (!ATGM.held && p.t > 0.6) { ATGM.held = true; p.t = 1e3; }
  // the soldier himself gets neither the mouse nor the walking keys
  const K = {}, l = MOUSE.l, r = MOUSE.r; for (const k of AT_STILL) { K[k] = KEY[k]; KEY[k] = false; }
  MOUSE.dx = MOUSE.dy = 0; MOUSE.l = MOUSE.r = false;
  try { _atFoot(dt, ...a); } finally { Object.assign(KEY, K); MOUSE.l = l; MOUSE.r = r; ATGM.held = l; }
  atgmView(true);
  camera.position.copy(p.pos).addScaledVector(p.vel.clone().normalize(), 0.8); camera.rotation.set(ATGM.pitch, ATGM.yaw, 0);
  if (Math.abs(camera.fov - 50) > 0.1) { camera.fov = 50; camera.updateProjectionMatrix(); }
  const W = PL.weapons.atgm, n = W ? W.mag + W.res : 0;
  $('fpvT').innerHTML = tr('fiberHud').replace('%d', (p.pos.distanceTo(PL.body.pos) / 1000).toFixed(2)).replace('%h', (p.pos.y - heightAt(p.pos.x, p.pos.z)).toFixed(0)).replace('%n', n) + '<br><small>' + tr('fiberLeft').replace('%s', Math.max(0, p.S.life - p.t).toFixed(0)) + '</small>';
  followSun(p.pos);
};
// the missile is gone, or whoever flew it: back to your own eyes, and the next one goes into the tube
const _atSonic = updateSonic;
updateSonic = function (dt) {
  _atSonic(dt);
  const p = ATGM.p; if (!p) return;
  const fit = PL.body && PL.body.alive && !PL.veh && !PL.ride && !PL.armor;
  if (PROJ.includes(p) && fit) return;
  ATGM.p = null; atgmView(false); ATGM.held = true;
  if (fit && PL.w === 'atgm') reload();
};
const _atKey = playerKey;
playerKey = function (code) {
  if (ATGM.p) {   // flying it: G sets it off, only lying down and crouching still work
    if (code === 'KeyG' && ATGM.p.t > 0.3) ATGM.p.t = 1e3;
    if (code !== 'KeyC' && code !== 'KeyZ') return;
  }
  const w = PL.w; _atKey(code);
  if (PL.w === 'atgm' && w !== 'atgm') HUD.msg(tr('atHint'));
};

// ======================= TEXT =======================
const ATGM_STR = {
  ru: { sec_atgm: 'Управляемая ракета «Метис»', sec_atgmM: 'Управляемая ракета «Дракон»', w_atgm: 'ПТУР «Метис»', w_atgmM: 'ПТУР «Дракон»', atHint: 'ЛКМ — пуск, потом веди ракету мышью', atGround: 'Пуск только с земли', atNone: 'Ракет больше нет', atBlocked: 'Перед ракетой препятствие — отойди или целься выше' },
  uk: { sec_atgm: 'Керована ракета «Метис»', sec_atgmM: 'Керована ракета «Дракон»', w_atgm: 'ПТКР «Метис»', w_atgmM: 'ПТКР «Дракон»', atHint: 'ЛКМ — пуск, потім веди ракету мишею', atGround: 'Пуск лише з землі', atNone: 'Ракет більше немає', atBlocked: 'Перед ракетою перешкода — відійди або ціль вище' },
  en: { sec_atgm: '«Metis» guided missile', sec_atgmM: '«Dragon» guided missile', w_atgm: '«Metis» ATGM', w_atgmM: '«Dragon» ATGM', atHint: 'LMB — launch, then steer the missile with the mouse', atGround: 'It can only be launched from the ground', atNone: 'No missiles left', atBlocked: 'Something is in the way — step back or aim higher' },
};

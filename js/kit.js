'use strict';
// ======================= THE FOLDING MORTAR AND MACHINE GUN =======================
// A second weapon you carry folded up (slot 2, chosen in the loadout): the 2B14 «Podnos» mortar or a DShK on its tripod
// (the mujahideen get the M29 and the M2). Hold LMB and in a few seconds it stands on the ground in front of you and you
// are at it: the mortar fires where you point or where you mark on the map (M), the gun is a gun. E steps away from it,
// F beside it folds it up again to carry it somewhere else.
const KIT = { t: 0, lock: false, msgT: 0, fold: null, ft: 0 };
const KIT_TYPE = { fmortar: { sov: 'podnos', muj: 'm29' }, fmg: { sov: 'dshk', muj: 'm2' } };
const KIT_NEED = { fmortar: 4, fmg: 3 }, KIT_FOLD = 3;
SEC_CHOICE.splice(SEC_CHOICE.indexOf('none'), 0, 'fmortar', 'fmg');

const _kitLoadout = giveLoadout;
giveLoadout = function (L) {
  _kitLoadout(L);
  const k = KIT_TYPE[L.sec];
  WSLOT[1] = k ? 'kit' : 'rpg';   // it takes the RPG's slot: key 2
  if (k) PL.weapons.kit = { mag: 1, res: 0, sec: L.sec, t: k[PL.side] || k.sov };
};
const _kitName = wName;
wName = function (slot) { return slot === 'kit' ? tr('w_kit_' + ((PL.weapons.kit && PL.weapons.kit.t) || 'podnos')) : _kitName(slot); };

// ---- the folded weapon in your hands ----
function kitViewModel() {
  if (VIEW.kit) VIEW.root.remove(VIEW.kit.g);
  const W = PL.weapons.kit; VIEW.kit = null; if (!W) return;
  const g = new THREE.Group(), steel = smat(0x3d4236, 0.5), dark = smat(0x23251f, 0.6);
  if (W.sec === 'fmortar') {   // the tube with the bipod folded along it, the base plate at the back
    part(g, CYL(0.042, 0.048, 0.72, 10), steel, 0, 0, -0.05, Math.PI / 2);
    part(g, CYL(0.16, 0.16, 0.025, 14), dark, 0, -0.02, 0.33, Math.PI / 2);
    for (const s of [-1, 1]) part(g, CYL(0.009, 0.009, 0.6, 5), dark, s * 0.06, -0.03, -0.02, Math.PI / 2);
    part(g, BOX(0.15, 0.03, 0.05), dark, 0, -0.03, -0.3);
  } else {   // the gun with its tripod legs folded under it
    part(g, BOX(0.08, 0.1, 0.34), dark, 0, 0, 0.05);
    part(g, CYL(0.018, 0.022, 0.75, 8), steel, 0, 0.01, -0.5, Math.PI / 2);
    part(g, CYL(0.03, 0.03, 0.08, 8), dark, 0, 0.01, -0.86, Math.PI / 2);
    for (const s of [-1, 0, 1]) part(g, CYL(0.012, 0.012, 0.62, 5), steel, s * 0.045, -0.08, -0.05, Math.PI / 2);
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.renderOrder = 10; } });
  g.visible = false; VIEW.root.add(g); VIEW.kit = { g };
}
const _kitViews = setupViewModels;
setupViewModels = function (side) { _kitViews(side); kitViewModel(); };

// ---- every frame on foot: setting it up, folding it ----
function kitNear() {
  const p = PL.body.pos; let best = null, bd = 3.2;
  for (const u of UNITS) if (u.kit && u.alive && !u.player && !u.mirror && !u.remote && u.side === PL.side) { const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z); if (d < bd) { bd = d; best = u; } }
  return best;
}
function kitUpdate(dt, B, busy, fx, fz, moving) {
  const W = PL.weapons.kit;
  if (VIEW.kit) VIEW.kit.g.visible = PL.w === 'kit' && !!W && !PL.swim;
  if (KIT.fold) {   // F was pressed beside one: a few seconds to fold it, standing by it
    const u = KIT.fold;
    if (!u.alive || !UNITS.includes(u) || u.player || Math.hypot(u.pos.x - B.pos.x, u.pos.z - B.pos.z) > 4 || moving > 0.6) { KIT.fold = null; HUD.msg(tr('kitFoldStop')); }
    else {
      KIT.ft += dt;
      if ((KIT.msgT -= dt) <= 0) { KIT.msgT = 0.2; HUD.msg(tr('kitFolding') + ' ' + Math.min(99, Math.floor(KIT.ft / KIT_FOLD * 100)) + '%'); }
      if (KIT.ft >= KIT_FOLD) {
        KIT.fold = null; removeUnit(u);
        PL.weapons.kit = { mag: 1, res: 0, sec: u.kitSec, t: u.type }; WSLOT[1] = 'kit'; kitViewModel();
        PL.w = 'kit'; PL.reloadT = 0; PL.switchT = 0.5; KIT.lock = true; SND.clank(B.pos); HUD.msg(tr('kitFolded'));
      }
    }
  }
  if (PL.w !== 'kit' || !W) { KIT.t = 0; return; }
  if (!MOUSE.l) KIT.lock = false;
  if (!MOUSE.l || KIT.lock || busy || !PL.onGround || PL.swim || moving > 0.6) { KIT.t = 0; return; }
  KIT.t += dt;
  const need = KIT_NEED[W.sec] || 3;
  if ((KIT.msgT -= dt) <= 0) { KIT.msgT = 0.2; HUD.msg(tr('kitSetting') + ' ' + Math.min(99, Math.floor(KIT.t / need * 100)) + '%'); if (AU.ctx) burst(AU.master, anow(), 'bandpass', 1400, 2, 0.05, 0.12); }
  if (KIT.t < need) return;
  KIT.t = 0; KIT.lock = true;
  // in front of you, on open dry ground that is not too steep (in a trench too: it stands on its floor)
  const x = B.pos.x + fx * 1.6, z = B.pos.z + fz * 1.6, p = V3(x, heightAt(x, z), z);
  if (waterAt(x, z) - heightAt(x, z) > -0.3) { HUD.msg(tr('digWater')); return; }
  if (1 - normalAt(x, z, V3()).y > 0.3) { HUD.msg(tr('digSteep')); return; }
  if (collideCircle(p.clone(), 0.6) || rayBld(V3(B.pos.x, B.pos.y + 0.6, B.pos.z), V3(fx, 0, fz), 1.9)) { HUD.msg(tr('digBlocked')); return; }
  const u = addVeh(W.t, PL.side, x, z, PL.yaw);
  u.kit = true; u.kitSec = W.sec; u.crew = false; if (MP.client) u.own = true;   // a guest's own: the host sees it like his machines
  delete PL.weapons.kit; if (VIEW.kit) VIEW.kit.g.visible = false;
  PL.w = 'pri'; PL.switchT = 0.3; SND.clank(p); HUD.msg(tr('kitSet'));
  MOUSE.l = false; PL.artyHeld = true;   // the button held to set it up does not fire it: press again
  enterVeh(u);
}
const _kitDig = digUpdate;
digUpdate = function (dt, B, busy, fx, fz, moving) { _kitDig(dt, B, busy, fx, fz, moving); kitUpdate(dt, B, busy, fx, fz, moving); };
// stepping away leaves it unmanned (the emplacements of a mission keep their crews; yours has only you)
const _kitExit = exitVeh;
exitVeh = function () { const u = PL.veh; _kitExit(); if (u && u.kit && !PL.veh) u.crew = false; };
// F beside your folding weapon: fold it
const _kitKey = playerKey;
playerKey = function (code) {
  if (code === 'KeyF' && GAME.state === 'play' && PL.body && PL.body.alive && !PL.veh && !PL.ride && !PL.armor) {
    const u = kitNear();
    if (u) { if (PL.weapons.kit) HUD.msg(tr('kitHave')); else { KIT.fold = u; KIT.ft = 0; KIT.msgT = 0; } return; }
  }
  return _kitKey(code);
};

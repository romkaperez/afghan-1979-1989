'use strict';
// ======================= AIMING A BULLET THAT FALLS =======================
// The bullets fly in an arc (combat.js). Here is the reckoning for those who aim: how long a bullet takes to a distance and how far
// it falls on the way. The soldiers and gunners allow for both. The player's rifle is sighted in at a distance he sets with Page Up
// and Page Down: beyond it he holds over, and ahead of a man who runs. The sights of vehicles and aircraft take the range themselves.
const BL = { raw: 0, zero: 100 };
const BL_Y = V3(0, 1, 0);
// time and fall over R metres with the drag of this calibre (flat fire)
function blT(cal, R, add = 0) { const k = BUL_K[cal] || 0.001, v = CAL[cal].sp + add; return (Math.exp(k * R) - 1) / (k * v); }
function blDrop(cal, R, add = 0) { const k = BUL_K[cal] || 0.001, v = CAL[cal].sp + add, q = 2 * k * R; return BUL.g / (4 * k * k * v * v) * (Math.exp(q) - q - 1); }
const blCal = u => { const g = u.S && (u.S.cal || u.S.gun); return CAL[g] ? g : null; };
// moves p to where the target will be when the bullet gets there (e: the error of the gunner's eye, add: the speed of his aircraft)
function blLead(o, cal, p, vel, e = 1, add = 0) {
  if (!vel) return p; const x = p.x, y = p.y, z = p.z;
  for (let i = 0; i < 3; i++) { const t = Math.min(6, blT(cal, p.distanceTo(o), add)) * e; p.set(x + vel.x * t, y + vel.y * t, z + vel.z * t); } return p;
}
function blAim(o, cal, p, vel = null, e = 1) { blLead(o, cal, p, vel, e); p.y += blDrop(cal, Math.min(4000, p.distanceTo(o))); return p; }
const _blU = V3(), _blC = V3();
const blUp = (d, k) => { const L = d.length() || 1; _blU.copy(BL_Y).addScaledVector(d, -d.y / (L * L)); return d.addScaledVector(_blU, k * L); };   // tips a direction up by the angle k

function blFix(o, dir, cal, sh) {   // the direction the barrel really takes
  const d = dir.clone(); if (!sh || BL.raw) return d;
  if (sh.isPlayer) return blUp(d, CAL[cal].pel ? blDrop(cal, 25) / 25 : blDrop(cal, BL.zero) / BL.zero);
  if (sh.kind === 'man') {
    const T = sh.ai && sh.ai.target; if (!T || !T.alive) return blUp(d, blDrop(cal, 100) / 100);
    const c = unitCenter(T, _blC), R = c.distanceTo(o); if (R < 1 || c.sub(o).dot(d) < R * d.length() * 0.985) return blUp(d, blDrop(cal, Math.min(R, 1200)) / Math.max(1, R));
    const p = V3().copy(o).addScaledVector(d, R / (d.length() || 1)); return blAim(o, cal, p, T.vel).sub(o).normalize();
  }
  if (isAir(sh)) {
    const add = Math.max(0, sh.vel ? sh.vel.dot(d) : 0), r = castRay(o, d, 1500, sh), A = PL.airR, R = r ? Math.max(1, r.t) : sh.player && A && (GAME.t || 0) - A.t < 0.3 ? A.d : sh.ai && sh.ai.air && sh.ai.air.alive ? sh.ai.air.pos.distanceTo(o) : 600;
    return blUp(d, blDrop(cal, R, add) / R);
  }
  if (cal === 'pkm' && sh.S && sh.S.mg) {   // the machine gun beside a tank's gun: the barrel lies for the shell or the heavy gun, not for it
    const T = sh.ai && sh.ai.target, R = clamp(sh.player ? PL.gunR || 300 : T && T.alive ? T.pos.distanceTo(o) : 300, 20, 1200), m = blCal(sh); return blUp(d, (blDrop(cal, R) - (m ? blDrop(m, R) : tkIs(sh) ? tkDrop(sh, R) : 0)) / R);
  }
  return d;   // guns on a mount: the mount was laid for it
}
const _blFire = fireBullet;
fireBullet = function (o, dir, cal, sh, spread = 0) { return _blFire(o, MP.replay ? dir : blFix(o, dir, cal, sh), cal, sh, spread); };

// ---- the player's sight ----
const BL_Z = [100, 200, 300, 400, 500, 600, 800, 1000];
const _blKey = playerKey;
playerKey = function (code) {
  if ((code === 'PageUp' || code === 'PageDown') && GAME.state === 'play' && PL.body && PL.body.alive && !PL.veh && !PL.ride) {
    if (PL.w !== 'pri' || priSpec().one) return; const i = clamp(BL_Z.indexOf(BL.zero) + (code === 'PageUp' ? 1 : -1), 0, BL_Z.length - 1); BL.zero = BL_Z[i]; SND.click();
    HUD.msg(Lx({ ru: `Прицел: ${BL.zero} м`, uk: `Приціл: ${BL.zero} м`, en: `Sight set to ${BL.zero} m` })); return;
  }
  return _blKey(code);
};

'use strict';
// ======================= A HOT BARREL =======================
// Long bursts heat the barrel (W.ht of the weapon, 0..1). Hot it smokes, then it glows, the bullets scatter and at last a case sticks: the weapon jams (W.jam).
// R works the bolt and throws the round out. It cools by itself, in water at once. A rare stoppage comes with a cold barrel too.
const OHT = { k: { ak: 0.0088, akm: 0.0095, pkm: 0.0052, svd: 0.022, bur: 0.016 }, smoke: 0.34, wide: 0.5, jam: 0.66, t: 1.15, wis: 0, g: null, mat: null };
const ohHot = () => { const W = PL.weapons && PL.weapons.pri; return W ? W.ht || 0 : 0; };
function ohBlock(W) {   // the trigger of a jammed weapon
  if (!W.jam) return false; PL.fireT = 0.3; if (!PL.lHeld) SND.click(); return true;
}
function ohShot(W, SP) {
  const k = OHT.k[SP.cal]; if (!k) return; const h = W.ht = Math.min(1, (W.ht || 0) + k); if (h > OHT.wide) PL.spread += (h - OHT.wide) * 0.006;
  const p = SP.auto ? 0.0002 + (h > OHT.jam ? ((h - OHT.jam) / (1 - OHT.jam)) ** 2 * 0.045 : 0) : 0; if (W.mag > 0 && Math.random() < p) { W.jam = 1; OHT.seen = GAME.t; SND.jam(); }
}
SND.jam = function () { if (!AU.ctx) return; const t = anow(); burst(AU.master, t, 'bandpass', 1500, 2.5, 0.05, 0.5); tone(AU.master, t, 'square', 420, 260, 0.05, 0.14); };
SND.bolt = function () { if (!AU.ctx) return; const t = anow(); for (const [d, f, v] of [[0.28, 2300, 0.42], [0.42, 1500, 0.3], [0.8, 1900, 0.55], [0.84, 3100, 0.3]]) burst(AU.master, t + d, 'bandpass', f, 3, 0.055, v); };
{ const f = reload; reload = function () {
  const W = PL.weapons[PL.w]; if (PL.w !== 'pri' || !W || !W.jam) return f(); if (W.fix || PL.switchT > 0) return;
  W.fix = OHT.t; PL.switchT = Math.max(PL.switchT || 0, OHT.t); SND.bolt();
}; }
function ohTick(dt) {
  const w = PL.weapons, W = w && w.pri, B = PL.body; if (!W) return;
  if (W.ht > 0) W.ht = Math.max(0, W.ht - dt * (0.014 + 0.034 * W.ht) * (PL.swim ? 9 : PL.w !== 'pri' ? 1.1 : 1));
  if (W.fix > 0) { if (PL.w !== 'pri' || !B || !B.alive || PL.veh) W.fix = 0; else if ((W.fix -= dt) <= 0) { W.fix = 0; W.jam = 0; W.mag = Math.max(0, W.mag - 1); } }
  const V = VIEW.pri, on = B && B.alive && !PL.veh && PL.w === 'pri' && V && V.muz && V.g.visible && VIEW.root.visible, h = W.ht || 0;
  if (on && h > OHT.smoke && PL.fireT < -0.05 && (OHT.wis -= dt) <= 0) {   // wisps off the muzzle
    OHT.wis = 0.05 + 0.11 * (1 - h); const p = V.muz.getWorldPosition(_v3), v = B.vel, a = 0.1 + 0.3 * (h - OHT.smoke); SMOKE.add(p.x + rand(-0.01, 0.01), p.y + 0.01, p.z + rand(-0.01, 0.01), v.x * 0.8 + rand(-0.05, 0.05), 0.35 + rand(0, 0.2), v.z * 0.8 + rand(-0.05, 0.05), rand(0.7, 1.3), 0.02, 0.17, 0xcfcac0, 0xdedad2, a, 0, 1.4, -0.08);
  }
  const gl = on ? clamp((h - 0.74) / 0.26, 0, 1) : 0; if (gl > 0) {
    if (!OHT.g) { OHT.mat = new THREE.MeshBasicMaterial({ color: 0xff2a06, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }); OHT.g = new THREE.Mesh(CYL(0.0155, 0.0155, 0.3, 12, true).rotateX(Math.PI / 2), OHT.mat); }
    if (OHT.g.parent !== V.muz.parent) V.muz.parent.add(OHT.g); OHT.g.position.copy(V.muz.position); OHT.g.position.z += 0.22; OHT.mat.opacity = gl * 0.5;
  } if (OHT.g) OHT.g.visible = gl > 0;
}
{ const f = updatePlayer; updatePlayer = function (dt) { const r = f(dt); ohTick(dt); return r; }; }
{ const f = supPrompt; supPrompt = function (p) { const r = f(p), W = PL.weapons && PL.weapons.pri; return W && W.jam && !W.fix && PL.w === 'pri' && !PL.veh ? Lx({ ru: 'Заклинило: R, передёрнуть затвор', uk: 'Заклинило: R, пересмикнути затвор', en: 'Jammed: R to work the bolt' }) + (r ? ' · ' + r : '') : r; }; }

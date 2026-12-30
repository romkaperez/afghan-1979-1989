'use strict';
// ======================= BLEEDING TO DEATH =======================
// An open wound that nobody dresses kills: on foot, in a machine and as a passenger. First the sight darkens at the edges and the heart is heard,
// the screen says how long is left, then the man falls. A medic can still raise him, as after any fall (wounds.js). The soldiers of the AI
// bleed by the same rule: most tie the wound up themselves after a while, the rest wait for a medic or die.
const BDT = { k: 0.42, say: -99, beat: 0, dark: 0, el: document.createElement('div') };
const BDT_T = { go: { ru: 'ТЫ ИСТЕКАЕШЬ КРОВЬЮ', uk: 'ТИ СТІКАЄШ КРОВ’Ю', en: 'YOU ARE BLEEDING OUT' }, h: { ru: 'H — бинт', uk: 'H — бинт', en: 'H: bandage' }, no: { ru: 'нет бинтов, ищи медика!', uk: 'немає бинтів, шукай медика!', en: 'no bandages, find a medic!' }, dead: { ru: 'Ты истёк кровью', uk: 'Ти стік кров’ю', en: 'You bled to death' } };
BDT.el.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,rgba(0,0,0,.35) 0%,rgba(0,0,0,.8) 45%,#000 85%)'; $('hud').insertBefore(BDT.el, $('hud').firstChild);
const blRate = (u, F) => F.bleed * BDT.k * (u.isPlayer ? (PL.bandT > 0 ? 0.4 : 1) * (PL.veh || PL.ride ? 0.6 : 1) : 0.6);   // who sits still loses it slower
function blDie(u) { u.hp = 0; u.wdBled = WD.t; u.wdHit = 0; kill(u, u.lastHit && u.lastHit.side !== u.side ? u.lastHit : null, 'bullet'); }
function blPlayer(B, F, dt) {
  const safe = B.god || CHEAT.god; if (F.bleed && !safe) {
    const r = blRate(B, F), left = B.hp / r; B.hp -= r * dt; if (Math.random() < dt * F.bleed && !PL.veh && !PL.ride && camera.position.distanceTo(B.pos) < 3) SMOKE.add(B.pos.x + rand(-0.2, 0.2), B.pos.y + 0.5, B.pos.z + rand(-0.2, 0.2), 0, -0.5, 0, 0.5, 0.03, 0.05, 0x6a0d0a, 0x4a0a08, 0.9, 0, 0, 9);
    if (B.hp <= 0) { blDie(B); if (!B.alive) HUD.radio(Lx(BDT_T.dead)); return; }
    if (B.hp < 45 && !(PL.bandT > 0) && GAME.t - BDT.say > (left < 25 ? 8 : 16)) { BDT.say = GAME.t; HUD.warn(Lx(BDT_T.go) + ' · ' + Math.ceil(left) + ' ' + tr('u_s')); HUD.msg(Lx(PL.bandage > 0 ? BDT_T.h : BDT_T.no)); }
    if (B.hp < 35 && (BDT.beat -= dt) <= 0 && AU.ctx) { BDT.beat = lerp(0.5, 0.95, B.hp / 35); const t = anow(), v = 0.5 * (1.2 - B.hp / 35); tone(AU.master, t, 'sine', 62, 38, 0.13, v); tone(AU.master, t + 0.17, 'sine', 54, 34, 0.12, v * 0.7); }
  }
  const want = F.bleed && !safe ? clamp((28 - B.hp) / 28, 0, 0.9) : 0; BDT.dark = lerp(BDT.dark, want, Math.min(1, dt * 1.5));
}
const _blPlayer = updatePlayer; updatePlayer = function (dt) {
  const r = _blPlayer(dt), B = PL.body; if (B && B.alive && (GAME.state === 'play' || MP.on)) blPlayer(B, wdFx(B), dt); else BDT.dark = Math.max(0, BDT.dark - dt * 0.7);
  const o = BDT.dark < 0.01 ? 0 : Math.round(BDT.dark * 50) / 50; if (o !== BDT.o) BDT.el.style.opacity = BDT.o = o; return r;
};
function blMan(u, F, T) {   // a soldier of the AI
  if (u.god || !F.bleed) return; if (F.open && u.blAt == null) { u.blAt = WD.t + rand(18, 45); u.blSelf = u.medic || Math.random() < 0.65; }
  if (F.open && u.blSelf && WD.t > u.blAt && !u.wdBy && F.armL < 2 && F.armR < 2 && !(u.ai && u.ai.target)) { wdDress(u); u.blAt = null; return; } if (!F.open) u.blAt = null;
  u.hp -= blRate(u, F) * T; if (u.hp <= 0) blDie(u);
}

'use strict';
// ======================= ANTI-RADIATION SHOT =======================
// J: a syringe with an anti-radiation drug. It takes 4 Gy off within a quarter of a minute (the AI-2 kit: 2 Gy, slower) and for five minutes
// only half of the new dose stays in the body, so it can be taken before going out into the dust. It does not wash the dust off and does
// not heal. One for a soldier, three for a medic; an ammunition truck brings new ones. The other soldiers carry one each and use it too.
const AR = { t: 300, gy: 4, half: 0.5, fast: 0.3, bot: 3 };
Object.assign(WD_KIT, { arad: 1 }); Object.assign(WD_MED, { arad: 3 }); WD_ITEM.arad = 'arad'; WD_TIME.arad = 3;
const AR_TX = {
  name: { ru: 'антирадин', uk: 'антирадин', en: 'anti-rad' },
  none: { ru: 'Антирадина нет: возьми у машины с патронами', uk: 'Антирадину немає: візьми біля машини з набоями', en: 'No anti-rad left: get more at an ammunition truck' },
  only: { ru: 'Антирадин нужен только в ядерной эскалации', uk: 'Антирадин потрібен лише в ядерній ескалації', en: 'Anti-rad is only of use in Nuclear Escalation' },
  still: { ru: 'Антирадин ещё действует', uk: 'Антирадин ще діє', en: 'The anti-rad is still working' },
  water: { ru: 'В воде не уколешься', uk: 'У воді не вколешся', en: 'Not in the water' },
  go: { ru: 'Колешь антирадин…', uk: 'Колеш антирадин…', en: 'Injecting anti-rad…' }, goTo: { ru: 'Колешь бойцу антирадин…', uk: 'Колеш бійцю антирадин…', en: 'Injecting your comrade with anti-rad…' },
  ok: { ru: 'Антирадин подействовал: доза уходит, 5 минут радиация вдвое слабее', uk: 'Антирадин подіяв: доза відходить, 5 хвилин радіація вдвічі слабша', en: 'The anti-rad works: the dose goes down, radiation is halved for 5 minutes' }, okTo: { ru: 'Боец получил антирадин', uk: 'Боєць отримав антирадин', en: 'Your comrade got the anti-rad' },
  end: { ru: 'Антирадин больше не действует', uk: 'Антирадин більше не діє', en: 'The anti-rad has worn off' }, min: { ru: 'мин', uk: 'хв', en: 'min' },
};
const arT = k => Lx(AR_TX[k]), arOn = u => !!(u && u.arT > 0);
const _arApply = wdApply; wdApply = function (u, what) { if (what !== 'arad') return _arApply(u, what); u.rsCure = Math.max(u.rsCure || 0, AR.gy); u.arT = AR.t; if (u.isPlayer) { RS.next = Math.max(RS.next, 60); WD.rev++; HUD.msg(arT('ok')); } };
const _arSpawn = spawnPlayer; spawnPlayer = function (...a) { const r = _arSpawn(...a); if (PL.body) PL.body.arT = 0; return r; };
const arNeed = u => (u.rad || 0) - (u.rsCure || 0) >= 0.8 && !arOn(u);
function arMate() {   // a sick comrade right in front of you
  const B = PL.body, fx = -Math.sin(PL.yaw), fz = -Math.cos(PL.yaw); let b = null, bd = 2.6;
  for (const u of UNITS) { if (!wdFriend(u) || !u.alive || !arNeed(u)) continue; const x = u.pos.x - B.pos.x, z = u.pos.z - B.pos.z, d = Math.hypot(x, z); if (d > bd || Math.abs(u.pos.y - B.pos.y) > 1.6 || d > 0.8 && (x * fx + z * fz) / d < 0.6) continue; b = u; bd = d; } return b;
}
function arTake() {
  const B = PL.body; if (PL.bandT > 0 || RS.vom > 0) return; if (!foK()) return HUD.msg(arT('only')); if (PL.swim) return HUD.msg(arT('water')); if (!(PL.arad > 0)) return HUD.msg(arT('none'));
  const u = arMate() || B; if (u === B && B.arT > 60) return HUD.msg(arT('still') + ': ' + Math.ceil(B.arT / 60) + ' ' + arT('min'));
  const T = WD_TIME.arad * (wdFx(B).armL >= 1 ? 1.5 : 1) * (PL.medic ? 0.75 : 1); PL.bandT = T; PL.act = { u, n: 'arad', T, part: '', frag: false }; PL.reloadT = 0; SND.click(); HUD.msg(arT(u === B ? 'go' : 'goTo'));
}
const _arDone = wdHealDone; wdHealDone = function () { const A = PL.act, n = PL.arad; _arDone(); if (A && A.n === 'arad' && PL.arad < n) HUD.msg(arT(A.u === PL.body ? 'ok' : 'okTo')); };
const _arHeal = wdHeal; wdHeal = function () { const B = PL.body; if (B && !(PL.ai2 > 0) && PL.arad > 0 && !arOn(B) && !wdPatient() && wdNeed(B) === 'rad') return arTake(); return _arHeal(); };   // H, but no tablets left
const _arKey = playerKey; playerKey = function (code) { if (code === 'KeyJ' && GAME.state === 'play' && PL.body && PL.body.alive && !PL.veh && !PL.ride && !PL.chute) return arTake(); return _arKey(code); };
function arTick(u, T) { if (!(u.arT > 0)) return; u.arT -= T; if (u.arT <= 0) { u.arT = 0; if (u.isPlayer) { HUD.msg(arT('end')); WD.rev++; } } }
const _arBots = rsBots; rsBots = function (T) {
  _arBots(T); if (!foK() || MP.client) return;
  for (const u of UNITS) { if (!wdBot(u)) continue; arTick(u, T); if ((u.rad || 0) >= AR.bot && !u.arUsed && !(u.ai.target && u.hitT < 3)) { u.arUsed = true; wdApply(u, 'arad'); } }
};
const _arHud = foHud; foHud = function (K, me) { const h = _arHud(K, me), B = PL.body; return FO.k > 0.02 && PL.arad > 0 && B && B.alive && !PL.veh && !PL.ride && !arOn(B) ? h + `<div style="color:#b9dc7a">J — ${arT('name')} (${PL.arad})</div>` : h; };

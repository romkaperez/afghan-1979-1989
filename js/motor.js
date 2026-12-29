'use strict';
// ======================= THE ENGINE KEY =======================
// R in a ground vehicle stops the engine and starts it again. A silent machine does not move, nobody hears it, and the enemy
// notices it from half as far while its guns are silent too. Getting in starts it by itself.
const MO = { start: 1.1, say: 0 };
const moCan = u => !!u && u.kind === 'veh' && u.alive && !isAir(u) && u.cls !== 'static' && u.type !== 'depot';
const moQuiet = t => t.off && !(t.reload > -3) && !(t.mgT > -3) ? 0.5 : 1;   // for findTarget (units.js)
function moSet(u, off) {
  if (!!u.off === off) return; u.off = off; if (off && u.voice) { killVoice(u.voice); u.voice = null; } u.moT = off ? 0 : MO.start; if (!AU.ctx) return; const t = anow(), M = AU.master;
  if (off) { tone(M, t, 'sawtooth', 62, 18, 0.9, 0.12, 0.02); burst(M, t + 0.1, 'lowpass', 260, 0.8, 0.8, 0.16, 0.02); burst(M, t + 0.95, 'bandpass', 420, 1.5, 0.12, 0.14, 0.004); }
  else { for (let i = 0; i < 6; i++) { tone(M, t + i * 0.15, 'sawtooth', 95, 60, 0.13, 0.07, 0.01); burst(M, t + i * 0.15, 'bandpass', 700, 1.2, 0.1, 0.08, 0.01); } burst(M, t + 0.95, 'lowpass', 320, 0.8, 0.7, 0.3, 0.02); }
}
const _moKey = playerKey;
playerKey = function (code) {
  const V = PL.veh; if (code !== 'KeyR' || GAME.state !== 'play' || !PL.body || !PL.body.alive || !moCan(V)) return _moKey(code);
  moSet(V, !V.off); HUD.msg(V.off ? Lx({ ru: 'Мотор заглушен · R — завести', uk: 'Мотор заглушено · R — завести', en: 'Engine off · R to start it' }) : Lx({ ru: 'Мотор заведён', uk: 'Мотор заведено', en: 'Engine on' }));
};
const _moDrive = driveVeh;
driveVeh = function (u, thr, steer, dt) {
  if (u.moT > 0) u.moT -= dt; if (!u.off && !(u.moT > 0)) return _moDrive(u, thr, steer, dt);
  if (u.off && u === PL.veh && (thr || steer) && GAME.t > MO.say) { MO.say = GAME.t + 4; HUD.msg(Lx({ ru: 'Мотор заглушен: R — завести', uk: 'Мотор заглушено: R — завести', en: 'The engine is off: R to start it' })); }
  u.speed *= Math.max(0, 1 - dt * 1.5); if (Math.abs(u.speed) < 0.15) u.speed = 0; _moDrive(u, 0, 0, dt);
};
const _moSound = engineSound; engineSound = function (u, rate) { if (u.off) { if (u.voice) { killVoice(u.voice); u.voice = null; } return; } _moSound(u, rate); };
const _moEnter = enterVeh; enterVeh = function (u) { if (u.off) moSet(u, false); return _moEnter(u); };

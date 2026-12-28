'use strict';
// ======================= A FAIR START =======================
// For the first seconds of a life nobody aims at you (until you open fire yourself), and later the missiles come one at a time,
// not a salvo from every launcher and jet that sees you. The other players of a network game have the same.
const FAIR = { safe: 20, until: 0, from: 0, gap: { easy: 12, norm: 8, hard: 5 }, max: { easy: 1, norm: 1, hard: 2 } };
const fairMine = T => !!T && (T.isPlayer || T.player || T === PL.ride);
const fairFresh = T => fairMine(T) ? (GAME.t || 0) < FAIR.until : !!(T && T.remote && T.bornT !== undefined && GAME.t - T.bornT < FAIR.safe);
function fairOK(T) {   // may a bot launch a guided missile at this target now? (asked right before the launch: a yes is counted)
  if (!T || !fairMine(T) && !T.remote) return true; if (fairFresh(T)) return false;
  const d = CFG.diff, t = GAME.t || 0; if (T.misT > t - (FAIR.gap[d] || 8)) return false;
  let n = 0; for (const p of PROJ) if (p.fairT === T || p.target === T) n++; if (n >= (FAIR.max[d] || 1)) return false;
  T.misT = t; return true;
}
const _fairFind = findTarget;
findTarget = function (u, range, filter) { return _fairFind(u, range, t => !fairFresh(t) && (!filter || filter(t))); };
const _fairAir = airFire;
airFire = function (u, what, aimP, target = null) {
  if (!u.player && u.ai) { const T = target || u.ai.air; if (fairFresh(T) || (what === 'aam' || what === 'rad') && (what === 'rad' ? u.ammoM > 0 : u.ammoA > 0) && !(u.mgT > 0) && !fairOK(target)) return; }
  return _fairAir(u, what, aimP, target);
};
const _fairFiber = fireFiber;
fireFiber = function (u, steer, aimAt) {
  const T = !u.player && u.ai && aimAt && (u.ai.hTgt || u.ai.target); if (T && u.ammoF > 0 && !((u.fiberCd || 0) > 0) && !fairOK(T)) return null;
  const p = _fairFiber(u, steer, aimAt); if (p && T) p.fairT = T; return p;
};
const _fairSpawn = spawnPlayerBattle;
spawnPlayerBattle = function (L) {
  const r = _fairSpawn(L); FAIR.from = GAME.t || 0; FAIR.until = FAIR.from + FAIR.safe; const V = PL.veh || PL.ride;
  for (const o of [PL.body, V]) if (o) { o.misT = 0; for (const p of PROJ) if (p.target === o && p.side !== PL.side) p.target = null; }   // what was after your old machine has lost it
  for (const u of UNITS) if (u.ai) { if (fairMine(u.ai.target)) u.ai.target = null; if (fairMine(u.ai.sTgt)) u.ai.sTgt = null; if (fairMine(u.ai.air)) u.ai.air = null; if (fairMine(u.ai.hTgt)) u.ai.hTgt = null; }
  HUD.msg(Lx({ ru: `Защита ${FAIR.safe} с: по тебе не стреляют, пока сам не откроешь огонь`, uk: `Захист ${FAIR.safe} с: по тобі не стріляють, доки сам не відкриєш вогонь`, en: `${FAIR.safe} s of cover: nobody aims at you until you open fire` })); return r;
};
const _fairPl = updatePlayer;
updatePlayer = function (dt) { _fairPl(dt); const t = GAME.t || 0; if (FAIR.until > t && t - FAIR.from > 1.5 && MOUSE.l && (PL.veh || PL.lastShot < 0.3)) FAIR.until = t; };

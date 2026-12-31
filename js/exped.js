'use strict';
// ======================= LIFE BELOW, AND THE WAY UP =======================
// After the nuclear war the men live underground: every squad has its own dugout, three floors deep, with a pool beside the way in.
// Now and then five of them go up, take or scout a point and come back; if one of their tanks is left they ride on its armour.
// Back home they wash the dust off one after the other, go down and are treated: some masks leak and those men fall ill.
// The dust itself hangs for five days of the game; the radiation of the ground stays until the battle is over.
const EX = { n: 5, max: 7, near: 1, days: 5, rad: 0, low: 0.06, T: {}, tick: 0, out: [], den: 0 };
const EX_TX = {
  go: { ru: 'Экспедиция из 5 бойцов выходит на поверхность', uk: 'Експедиція з 5 бійців виходить на поверхню', en: 'An expedition of 5 men is going up' }, tank: { ru: 'Экспедиция из 5 бойцов идёт с танком', uk: 'Експедиція з 5 бійців іде з танком', en: 'An expedition of 5 men is going out with a tank' },
  back: { ru: 'Экспедиция вернулась: мыться и вниз!', uk: 'Експедиція повернулась: митися й униз!', en: 'The expedition is back: wash and get below!' }, fell: { ru: 'Пыль осела, противогаз можно снять. Радиация осталась: наверху не задерживайся', uk: 'Пил осів, протигаз можна зняти. Радіація лишилася: нагорі не затримуйся', en: 'The dust has settled, the mask can come off. The radiation is still there: do not stay up long' }, dust: { ru: 'Пыль в воздухе', uk: 'Пил у повітрі', en: 'Dust in the air' }, left: { ru: 'осядет через % сут.', uk: 'осяде за % діб', en: 'settles in % days' }, rad: { ru: 'Радиация', uk: 'Радіація', en: 'Radiation' }, gh: { ru: 'Гр/ч', uk: 'Гр/год', en: 'Gy/h' }, end: { ru: 'до конца боя', uk: 'до кінця бою', en: 'until the battle ends' },
};
// ---- the dust settles ----
const exDust = () => { const K = foK(); return K && K.aft ? Math.max(EX.low, 1 - exAge(K) ** 2.2) : 0; };   // 1: just after the bomb
const exAge = K => Math.min(1, (K.sd || 0) / (EX.days * foLife())), exClear = () => { const K = foK(); return !(K && K.aft) || exAge(K) >= 1; };
// ---- the ground itself shines till the end of the battle: grays a second in the open, some places worse than others; a mask does not help ----
const exRad = p => 0.003 * (1 + 0.5 * Math.sin(p.x * 0.011 + 1) * Math.sin(p.z * 0.009));
// ---- who is out ----
const exOut = u => !!(u.squad && u.squad.ex);
const exSwap = f => function (...a) { if (!afOn()) return f.apply(this, a); const L = WAR.sq; WAR.sq = EX.out; try { return f.apply(this, a); } finally { WAR.sq = L; } };   // whoever sits below is neither seen nor hit from afar
warFrame = exSwap(warFrame); rayWar = exSwap(rayWar); warBlast = exSwap(warBlast);
const _exThink = brThink; brThink = function () { if (!afOn()) _exThink(); };
const _exOrder = warOrder; warOrder = function (q, to) { if (!afOn()) return _exOrder(q, to); if (!q.ex) { q.goal = null; q.hold = 1e9; } };
const _exUnit = orderUnit; orderUnit = function (u) { if (!afOn()) return _exUnit(u); if (u.ai) u.ai.bt = 60; };   // nobody goes anywhere alone
const _exSlot = spawnSlot; spawnSlot = function (s, sl, no) { if (!afOn()) return _exSlot(s, sl, no); sl.t = 1e9; if (sl.once) { sl.once = false; _exSlot(s, sl, no); } };   // a tank that is lost is not replaced
const _exCover = warCover; warCover = q => _exCover(q) * (afOn() && !q.ex ? 0.25 : 1);
const _exFight = warFight;
warFight = function (dt) {   // only what is above fights: the expeditions, and the garrisons they run into
  if (!afOn()) return _exFight(dt); const L = WAR.sq, O = L.filter(q => q.ex); for (const q of L) if (!q.ex) q.fight = 0;
  WAR.sq = L.filter(q => q.ex || O.some(o => o.side !== q.side && Math.hypot(o.x - q.x, o.z - q.z) < 330)); try { _exFight(dt); } finally { WAR.sq = L.filter(q => q.n > 0 || q.real); }
};
// ---- a squad near a player gets its dugout first, a step at a time, and its men are found sitting in it ----
const exDen = q => q.den && q.den.D && DIG.list.includes(q.den.D) ? q.den : null;
function exDig(q) {   // true: ready (or there is no way)
  let N = q.den; if (N && N.no) return true; if (N && N.D && !DIG.list.includes(N.D)) N = null; if (N && N.ok) return true;
  if (!N) N = q.den = { D: null, p: null, f: 1, no: false, ok: false, k: 0, pool: null };
  SH.side = q.side;
  try {
    if (!N.D) {
      if (DIG.list.length > SH.max - 10 || N.k > 12) { N.no = true; return true; }
      for (let i = 0; i < 4; i++) { N.k++; const s = warSpot(q.x, q.z, 25 + N.k * 5), yaw = Math.floor(rand(0, 4)) * Math.PI / 2; if (!sapSpotOk('dug', s.x, s.z, yaw)) continue; const D = digBuild(1, s.x, 0, s.z, yaw), p = PIT.list.find(p => p.room && p.D === D); if (!p) continue; N.D = D; N.p = p; N.rooms = [p]; q.x = s.x; q.z = s.z; SH.key = ''; break; }
      return false;
    }
    SH.key = ''; for (const [x, z] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      if (tnDig(N.p, 'down', V3(N.p.cx, 0, N.p.cz), x, z)) continue; const s = PIT.list[PIT.list.length - 1]; if (tnDig(s, 'room', V3(s.cx, 0, s.cz), s.ax, s.az)) continue;
      const p = PIT.list[PIT.list.length - 1]; if (!p.room) continue; N.p = p; N.rooms.unshift(p); N.ok = ++N.f >= 3; return N.ok;
    }
    if (N.rooms.length < 2) for (const [x, z] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (!tnDig(N.p, 'room', V3(N.p.cx, 0, N.p.cz), x, z)) { const p = PIT.list.find(p => p.room && p.D === DIG.list[DIG.list.length - 1]); if (p) { N.rooms.push(p); break; } }   // no way down: a second room beside it
    N.ok = true; return true;
  } finally { SH.side = null; }
}
const exDone1 = q => !!q.den && (q.den.no || q.den.ok && DIG.list.includes(q.den.D));
function exFirst() {   // the dugouts close by are dug while the last screen still stands
  EX.den = 0; if (!WAR.on) return; warObservers(); const t = performance.now(), L = WAR.sq.filter(q => !q.real && warObsGap(q.x, q.z) < 60).sort((a, b) => warObsGap(a.x, a.z) - warObsGap(b.x, b.z));
  let men = WAR.sq.reduce((s, q) => s + (q.real ? q.n : 0), 0); for (const q of L) { if (men + q.n > WAR.cap || performance.now() - t > 3000) break; for (let i = 0; i < 9 && !exDig(q); i++); men += q.n; }
  EX.ms = Math.round(performance.now() - t);
}
const _exReal = warReal;
warReal = function (q) {
  if (!afOn() || q.ex) return _exReal(q); if (!exDone1(q)) { if (EX.den > GAME.t) return; EX.den = GAME.t + 0.9; if (!exDig(q)) return; }   // one piece of digging a second: no jerks
  _exReal(q); const N = exDen(q); if (!N) return;
  q.men.forEach((u, i) => { const R = { p: N.rooms[Math.min(N.rooms.length - 1, Math.floor(i / SH.per))], n: i }, [x, z] = shSpot(R); shHold(u); Object.assign(u.ai.sh, { st: 'sit', R: R.p, job: null, way: [], i: 0 }); u.pos.set(x, groundH(x, z) - R.p.d0, z); u.root.position.copy(u.pos); u.ai.home = u.pos.clone(); });
};
function exPool(q) {   // the pool beside the way in
  const N = exDen(q); if (!N) return null; if (N.pool && DIG.list.includes(N.pool)) return N.pool; if (N.dry) return null; const C = shMap().find(C => C.D === N.D || C.pits.some(p => p.D === N.D)), w = C && C.ways[0] || N.D;
  for (let i = 0; i < 24; i++) { const a = rand(0, 6.283), r = rand(5, 14), x = w.x + Math.cos(a) * r, z = w.z + Math.sin(a) * r; if (!sapSpotOk('dug', x, z, 0) || PIT.list.some(p => Math.hypot(p.cx - x, p.cz - z) < 4.5)) continue; SH.side = q.side; try { N.pool = digBuild(15, x, 0, z, 0); } finally { SH.side = null; } SH.key = ''; return N.pool; }
  N.dry = true; return null;
}
// ---- the way of an expedition ----
const exTank = T => T && T.alive && !T.player && !T.remote && T.crew && UNITS.includes(T);
function exDrive(T, g) { const A = T.ai, d = Math.hypot(g.x - T.pos.x, g.z - T.pos.z) || 1, k = Math.max(0, d - 18) / d; Object.assign(A, { path: [V3(T.pos.x + (g.x - T.pos.x) * k, 0, T.pos.z + (g.z - T.pos.z) * k)], pi: 0, avO: 0, go: true, spd: 0.4, ahead: null, bt: 1e9 }); }
const exLive = q => q.men.filter(u => u.alive && UNITS.includes(u));
function exGoal(q, x, z) { q.goal = { x, z, h: 1 }; q.legT = 0; q.legMax = 600; if (q.real) warOrderMen(q); }
function exOff(q) { for (const u of q.men) exDown(u); }
function exLeg(q, st, x, z) {   // with a tank: to the tank first, then on it
  const E = q.ex; E.next = null; if (E.T && !exTank(E.T)) { if (E.T.afEx === q) E.T.afEx = null; E.T = null; }
  if (E.T && Math.hypot(x - E.T.pos.x, z - E.T.pos.z) > 130) { E.next = [st, x, z]; E.st = 'mount'; exGoal(q, E.T.pos.x, E.T.pos.z); } else { E.st = st; exGoal(q, x, z); }
}
function exLaunch(s) {
  const M = MISSION, me = WAR.obs, t = GAME.t, nr = q => warObsGap(q.x, q.z) < 0;
  const fit = q => q.men.filter(u => u.alive && !u.mjob && u.ai && u.ai.sh && u.ai.sh.st === 'sit' && !((u.rad || 0) >= 0.8) && u.hp > 60).sort((a, b) => !!a.medic - !!b.medic);
  let L = WAR.sq.filter(q => q.side === s && !q.ex && q.n >= 7 && !((q.exAt || 0) > t) && (!q.real || fit(q).length >= EX.n)); if (WAR.sq.some(q => q.ex && q.side === s && nr(q))) L = L.filter(q => !nr(q)); if (!L.length || !M.pts.length) return null;
  const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z); let T = null, h = null;
  if (Math.random() < 0.45) { const K = UNITS.filter(u => u.kind === 'veh' && afTank(u) && u.side === s && exTank(u) && !u.afEx && !u.playerVeh); if (K.length) { T = pick(K); h = L.filter(q => far(q, T.pos) < 900).sort((a, b) => far(a, T.pos) - far(b, T.pos))[0]; if (!h) T = null; } }
  if (!h && Math.random() < 0.4) { const N = L.filter(q => warObsGap(q.x, q.z) < 900); if (N.length) h = pick(N); } if (!h) h = pick(L);
  const P = M.pts.map(p => [p, far(p, h)]).filter(p => p[1] < 2200 && p[1] > 60).sort((a, b) => (a[0].owner === s ? 900 : 0) + a[1] - (b[0].owner === s ? 900 : 0) - b[1])[0], g = P ? warSpot(P[0].x, P[0].z, P[0].r * 0.6) : warSpot(h.x + rand(-450, 450), h.z + rand(-450, 450), 80);
  const q = warSquad(s, h.x, h.z, EX.n, 'push'); q.ex = { home: h, T, st: 'up', t, x: g.x, z: g.z, hx: h.x, hz: h.z, wet: false, say: 0 }; q.pt = P ? P[0] : null; q.hold = 1e9; q.food = h.food; q.ammo = h.ammo; if (T) T.afEx = q;
  if (h.real) { q.real = true; q.men = fit(h).slice(0, EX.n); h.men = h.men.filter(u => !q.men.includes(u)); for (const u of q.men) { u.squad = q; u.role = q.role; u.afLeak = Math.random() < 0.35; u.afW = null; } q.w = q.men.map(u => u.weapon); h.w = h.men.map(u => u.weapon); } else q.w = h.w.splice(0, EX.n);
  h.n -= EX.n; EX.out.push(q); if (s === PL.side && warObsGap(h.x, h.z) < 300) HUD.radio(Lx(EX_TX[T ? 'tank' : 'go'])); return q;
}
function exDone(q) {   // home: the five join the others below
  const h = q.ex.home, rest = GAME.t + rand(240, 480), T = q.ex.T; exOff(q); if (T && T.afEx === q) { T.afEx = null; if (T.ai) T.ai.path = null; }
  if (WAR.sq.includes(h) && h.n > 0 && !h.ex && h.real === q.real) { h.exAt = rest; h.n += q.n; if (q.real) { for (const u of exLive(q)) { u.squad = h; u.ai.mode = 'hold'; u.ai.home = u.pos.clone(); h.men.push(u); } h.w = h.men.map(u => u.weapon); q.men = []; } else h.w.push(...q.w); q.n = 0; q.real = false; WAR.sq = WAR.sq.filter(o => o !== q); }
  else { q.den = WAR.sq.includes(h) && !h.ex ? null : h.den; q.exAt = rest; q.goal = null; q.hold = 1e9; for (const u of exLive(q)) { u.ai.mode = 'hold'; u.ai.home = u.pos.clone(); } }
  q.ex = null;
}
const exBelow = q => q.real && exLive(q).some(u => u.ai.sh);
const _exArrive = brArrive;
brArrive = function (q) {
  if (!afOn()) return _exArrive(q); const E = q.ex; if (!E) { q.goal = null; q.hold = 1e9; return; }
  if (afWet() || exBelow(q) || E.st === 'ride') { q.legT = 0; return; }
  q.goal = null; q.hold = 1e9;
  if (E.st === 'mount') { if (!exTank(E.T)) { exLeg(q, ...E.next); return; } E.st = 'board'; E.t1 = GAME.t; if (q.real) exLive(q).forEach((u, i) => { u.afT = { T: E.T, i, on: false }; }); }
  else if (E.st === 'go') { E.st = 'work'; q.hold = rand(50, 100); } else if (E.st === 'back') { E.st = 'wash'; E.t1 = GAME.t; for (const u of q.men) u.afClean = false; if (q.side === PL.side && warObsGap(q.x, q.z) < 0) HUD.radio(Lx(EX_TX.back)); }
};
const _exDue = brDue;
brDue = function (q) { if (!afOn()) return _exDue(q); q.hold = 1e9; const E = q.ex; if (E && E.st === 'work') { if (afWet() || exBelow(q)) q.hold = 5; else exLeg(q, 'back', E.hx, E.hz); } };
const _exMove = warMove;
warMove = function (q, dt) {   // the spots on the map: in the rain they lie under cover, on a tank they are where the tank is
  if (!afOn()) return _exMove(q, dt); q.mv = 0; q.truck = false; const E = q.ex; if (!E) return;
  if (E.st === 'ride' && exTank(E.T)) { q.x = E.T.pos.x; q.z = E.T.pos.z; q.mv = 3; return; } if (!afWet()) _exMove(q, dt);
};
function exStep(q) {   // once a second
  const E = q.ex, L = q.real ? exLive(q) : [], T = E.T; if (T && !exTank(T)) { E.T = null; if (T.afEx === q) T.afEx = null; exOff(q); if (E.st === 'ride' || E.st === 'board' || E.st === 'mount') exLeg(q, ...(E.next || E.leg)); }
  if (afWet()) { E.wet = true; if (E.st === 'ride') { exOff(q); T.ai.go = false; exLeg(q, ...E.leg); } return; }
  if (E.wet && !exBelow(q)) { E.wet = false; if (q.goal && q.real) { q.legT = 0; warOrderMen(q); } }
  if (E.st === 'up') { if (!q.real || !L.some(u => u.ai.sh) || GAME.t - E.t > 90) exLeg(q, 'go', E.x, E.z); }
  else if (E.st === 'board') { if (!q.real || L.every(u => !u.afT || u.afT.on) || GAME.t - E.t1 > 15) { for (const u of L) if (u.afT && !u.afT.on) u.afT = null; E.leg = E.next; E.next = null; E.st = 'ride'; E.t1 = GAME.t; q.hold = 1e9; exDrive(T, { x: E.leg[1], z: E.leg[2] }); } }
  else if (E.st === 'ride') {
    const d = Math.hypot(E.leg[1] - T.pos.x, E.leg[2] - T.pos.z), foe = UNITS.some(o => o.alive && o.side !== q.side && (o.side === 'sov' || o.side === 'muj') && !tnUnder(o.pos) && (o.pos.x - T.pos.x) ** 2 + (o.pos.z - T.pos.z) ** 2 < 220 * 220);
    if (d < 45 || foe || L.some(u => u.hitT < 2) || !T.ai.path || T.ai.pi >= T.ai.path.length || GAME.t - E.t1 > 420) { exOff(q); E.st = E.leg[0]; exGoal(q, E.leg[1], E.leg[2]); }
  }
  else if (E.st === 'wash') {
    if (!q.real) { if (GAME.t - E.t1 > 60) exDone(q); return; } const P = exPool(E.home), dirty = L.filter(u => !u.afClean); if (!P || !dirty.length || GAME.t - E.t1 > 110) { exDone(q); return; }
    let n = dirty.filter(u => u.afW).length; for (const u of dirty) if (n < 2 && !u.afW && !u.kb) { u.afW = { x: P.x + (n ? 0.45 : -0.45), z: P.z, t: 0, t0: GAME.t }; n++; }
  }
  if (E.st !== 'wash' && E.st !== 'back' && (GAME.t - E.t > 1500 || q.n <= 2)) { exOff(q); if (E.T) { E.T.afEx = null; E.T = null; } E.t = GAME.t; exLeg(q, 'back', E.hx, E.hz); }
}
// ---- on the armour, and in the pool ----
const EX_SEAT = [[-0.95, 1.75], [0.95, 1.75], [-0.4, 2.5], [0.45, 2.5], [-1.05, 0.75]], _exV = V3();
function exDown(u) { const S = u.afT; u.afT = null; if (!S || !S.on || !u.alive) return; const a = S.T.yaw, s = EX_SEAT[S.i % 5][0] < 0 ? -1 : 1; u.pos.x = S.T.pos.x + Math.cos(a) * s * 2.7; u.pos.z = S.T.pos.z - Math.sin(a) * s * 2.7; u.pos.y = heightAt(u.pos.x, u.pos.z); u.ai.stuck = 0; }
function exDraw(u, dt, cr, yaw) { u.root.position.copy(u.pos); u.root.rotation.y = u.yaw = yaw; u.root.visible = true; if (camera.position.distanceToSquared(u.pos) < 260 * 260) animSoldier(u.m, dt, u.spd, cr, cr ? -0.2 : 0, false, false, false); }
const _exMan = updateMan;
updateMan = function (u, dt) {
  const S = u.afT, W = u.afW; if (!S && !W || !u.alive || u.kb || u.inVeh || u.mjob) { if (S && !u.alive) u.afT = null; return _exMan(u, dt); }
  u.hitT = (u.hitT ?? 99) + dt; u.crouch = false;
  if (S) {
    const T = S.T; if (!exTank(T)) { exDown(u); return _exMan(u, dt); }
    if (!S.on) { if (Math.hypot(T.pos.x - u.pos.x, T.pos.z - u.pos.z) < 5.6) S.on = true; else { walkTo(u, T.pos.x, T.pos.z, 4, dt); return exDraw(u, dt, false, u.moveYaw || u.yaw); } }
    T.reload = Math.max(T.reload || 0, 0.6); T.mgT = Math.max(T.mgT || 0, 0.6);   // it does not fire over their heads
    const R = T.S.roof, s = (R ? R.at : EX_SEAT)[S.i % 5]; _exV.set(s[0], R ? R.y : T.S.hy || EX.deck, s[1]); T.root.updateMatrixWorld(); u.pos.copy((R ? T.m.turret : T.root).localToWorld(_exV));   // on the engine deck, or on the long roof of an M1's turret
    u.spd = 0; u.crouch = true; u.vel.set(0, 0, 0); return exDraw(u, dt, true, T.yaw + (s[0] < 0 ? 1.1 : -1.1));
  }
  if (u.hitT < 2 || u.ai.sh || !exOut(u) || GAME.t - W.t0 > 45) { u.afW = null; u.afClean = true; return _exMan(u, dt); }
  if (Math.hypot(W.x - u.pos.x, W.z - u.pos.z) > 0.7) { walkTo(u, W.x, W.z, 2.6, dt); u.pos.y = heightAt(u.pos.x, u.pos.z); return exDraw(u, dt, false, u.moveYaw || u.yaw); }
  W.t += dt; u.spd = 0; u.crouch = true; exDraw(u, dt, true, u.yaw); const near = camera.position.distanceToSquared(u.pos) < 3600;
  if (near && u.m.arms) { const b = Math.sin(W.t * 7); u.m.arms[0].sh.rotation.set(1.5 + b * 0.5, 0, 0.35); u.m.arms[1].sh.rotation.set(1.5 - b * 0.5, 0, -0.35); u.m.arms.forEach(a => a.el.rotation.set(1.3, 0, 0)); if (u.m.gun) u.m.gun.visible = false; if (Math.random() < dt * 16) SMOKE.add(u.pos.x + rand(-0.3, 0.3), u.pos.y + rand(0.7, 1.2), u.pos.z + rand(-0.3, 0.3), rand(-0.7, 0.7), rand(0, 1), rand(-0.7, 0.7), rand(0.3, 0.5), 0.04, 0.09, 0x9fb8bc, 0x7f989c, 0.7, 0, 0.3, 9.8); if (AU.ctx && Math.random() < dt * 2.5) burst(AU.master, anow(), 'bandpass', 900, 0.8, 0.22, 0.09, 0.03); }
  if (W.t > 6) { u.afW = null; u.afClean = true; if (u.m.gun) u.m.gun.visible = true; u.rad = Math.max(0, (u.rad || 0) - 0.3); const a = rand(0, 6.283); u.ai.mode = 'hold'; u.ai.home = V3(u.pos.x + Math.cos(a) * 4, 0, u.pos.z + Math.sin(a) * 4); }
};
EX.deck = 1.3;
// ---- illness and treatment ----
function exHealth() {
  for (const u of UNITS) {
    if (!wdBot(u)) continue; if (exOut(u) && !afDry(u)) { u.rad = Math.min(5, (u.rad || 0) + Math.max(0.0006, foDose(u.pos) * (u.afLeak ? 0.011 : 0.0012)) * (arOn(u) ? AR.half : 1)); continue; }
    if (!u.ai.sh || u.ai.sh.st !== 'sit') continue; if (u.hp < 100) u.hp = Math.min(100, u.hp + 0.15);
    if (wdNeed(u) === 'rad') { if ((u.afIll = (u.afIll || 0) + 1) > 25 && !u.wdBy) { u.afIll = 0; wdApply(u, 'rad'); } } else u.afIll = 0;   // the medic of the floor comes first; without one he takes the tablets himself
  }
}
const _exMis = updateMission;
updateMission = function (dt) {
  _exMis(dt); const M = MISSION, K = foK(); if (!K || !K.aft || M.ended) { if (EX.out.length) EX.out = []; return; }
  K.sd = (K.sd || 0) + dt; K.booms = 6 * exDust(); if (exClear() && !K.fell) { K.fell = true; HUD.radio(Lx(EX_TX.fell)); }
  if ((EX.tick -= dt) > 0) return; EX.tick = 1; if (MP.client) { EX.out = WAR.sq.filter(q => q.ex); return; }
  EX.out = WAR.sq.filter(q => q.ex); for (const q of EX.out) exStep(q); EX.out = WAR.sq.filter(q => q.ex); exHealth(); if (!WAR.on) return;
  for (const s of ['sov', 'muj']) { K.exT = K.exT || { sov: rand(45, 80), muj: rand(45, 80) }; if ((K.exT[s] -= 1) > 0) continue; K.exT[s] = rand(35, 70); if (!afWet() && EX.out.filter(q => q.side === s).length < EX.max) exLaunch(s); }
};

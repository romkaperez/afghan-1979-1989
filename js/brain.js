'use strict';
// ======================= THE SQUADS THINK =======================
// Every squad of the big war has a job and decides for itself. Stormers gather short of a point, wait for one another and
// go in together; engineers hold a taken point and dig it in; line squads move the front by bounds, stopping at each one;
// scouts take the high ground round a point with their long rifles. The orders look at how many men are already on
// the way to each point, so the war goes on round the whole map and not over the three nearest places. A taken point keeps
// half of the men who took it, the others go on. Weak squads fall back and join up. Host only; guests see the result.
const BR = { t: 0, own: null, M: null, load: null, loadT: -9 };
const BR_ROLES = ['storm', 'hold', 'push', 'scout'];
const BR_MIX = {
  sov: { storm: ['ak', 'ak', 'rpg', 'ak', 'pkm', 'ak', 'rpg', 'ak', 'ak', 'ak'], hold: ['pkm', 'ak', 'ak', 'pkm', 'rpg', 'ak', 'stinger', 'pkm', 'ak', 'ak'], push: ['ak', 'ak', 'pkm', 'ak', 'rpg', 'svd', 'ak', 'ak', 'stinger', 'ak'], scout: ['svd', 'ak', 'svd', 'ak', 'svd', 'pkm'] },
  muj: { storm: ['ak', 'rpg', 'ak', 'rpg', 'ak', 'ak', 'pkm', 'ak', 'rpg', 'ak'], hold: ['pkm', 'ak', 'rpg', 'ak', 'pkm', 'stinger', 'ak', 'bur', 'ak', 'pkm'], push: ['ak', 'ak', 'rpg', 'ak', 'bur', 'ak', 'pkm', 'ak', 'stinger', 'ak'], scout: ['bur', 'bur', 'ak', 'bur', 'ak', 'stinger'] },
};
const brRole = () => { const r = Math.random(); return r < 0.36 ? 'storm' : r < 0.58 ? 'hold' : r < 0.9 ? 'push' : 'scout'; };
const brArms = (side, role, n) => { const L = BR_MIX[side][role], o = Math.floor(Math.random() * L.length); return Array.from({ length: n }, (_, i) => L[(i + o) % L.length]); };
// each job is dressed in its own way
function brLook(side, weapon, role) {
  const b = MAP ? MAP.biome : 'mountain', snow = b === 'snow' && Math.random() < 0.6;
  if (side === 'sov') {
    if (role === 'storm') return { camo: snow ? 'snow' : b === 'desert' ? 'sand' : 'butan', hat: 'vdv' };
    if (role === 'hold') return { camo: b === 'green' ? 'kzs' : 'afganka', hat: 'helmet' };
    if (role === 'scout') return { camo: snow ? 'snow' : b === 'green' ? 'kzs' : 'gorka', hat: 'panama', ghillie: weapon === 'svd' };
    return aiLook(side, weapon);
  }
  if (role === 'storm') return { camo: Math.random() < 0.5 ? 'trophy' : 'dark', hat: 'turban' };
  if (role === 'hold') return { camo: 'brown', hat: 'pakol' };
  if (role === 'scout') return { camo: snow ? 'snow' : 'patu', hat: 'pakol', ghillie: weapon === 'bur' };
  return aiLook(side, weapon);
}

// ---- who is already going where ----
function brLoads() {
  if (BR.load && GAME.t - BR.loadT < 0.4 && GAME.t >= BR.loadT && BR.M === MISSION) return BR.load;
  const L = BR.load = { sov: new Map(), muj: new Map(), vsov: new Map(), vmuj: new Map() }; BR.loadT = GAME.t;
  const put = (m, p, n) => m.set(p, (m.get(p) || 0) + n);
  for (const q of WAR.sq) if (q.pt && q.n > 0 && L[q.side]) {
    put(L[q.side], q.pt, q.n * (q.role === 'scout' ? 0.3 : 1));
    for (const p of MISSION.pts) if (p !== q.pt && Math.abs(p.x - q.x) < 450 && Math.abs(p.z - q.z) < 450) put(L[q.side], p, q.n * 0.6);   // held up at another point on the way
  }
  for (const u of UNITS) if (u.kind === 'veh' && u.alive && u.ai && u.ai.pt && !u.player && !u.remote && L['v' + u.side]) put(L['v' + u.side], u.ai.pt, 1);
  return L;
}
const brOwn = (p, side) => p.owner === side && !p.contested && p.cap * (side === 'sov' ? 1 : -1) > 0.9;
const brNear = (L, p) => { let n = L.get(p) || 0; for (const o of MISSION.pts) if (o !== p && Math.abs(o.x - p.x) < 900 && Math.abs(o.z - p.z) < 900) n += (L.get(o) || 0) * 0.6; return n; };   // points side by side share the men
warPick = function (side, q) {
  const M = MISSION, L = brLoads()[side], fair = WAR.size / M.pts.length, role = q.role;
  let best = null, bs = -1;
  for (const p of M.pts) {
    const d = Math.hypot(p.x - q.x, p.z - q.z), own = brOwn(p, side), n = Math.max(0, brNear(L, p) - (q.pt === p ? q.n : 0));
    let k = own ? (role === 'hold' ? 1.6 : 0.25) : p.owner === side ? 4 : role === 'hold' ? 1 : 2.6;   // his own points under attack first
    if (own && n < 15) k += 2.2;                                          // nobody guards it
    k /= (1 + d / 5000) * (1 + (n / fair) ** 2 * (own ? 2.5 : 1.2));       // the more men are going there, the less it needs this squad
    k *= rand(0.55, 1.3); if (k > bs) { bs = k; best = p; }
  }
  return best;
};
const _brPick = pickPoint;
pickPoint = function (side, from) {
  const M = MISSION; if (!M.def.war) return _brPick(side, from);
  if (BR.keep) return BR.keep; if (BR.from) from = BR.from;
  const man = from.isVector3 && BR.man; if (man) for (const p of M.pts) if (!brOwn(p, side) && Math.hypot(p.x - from.x, p.z - from.z) < p.r + 450) return p;   // let out here: this is the point
  const L = brLoads()['v' + side]; let best = null, bs = -1;
  for (const p of M.pts) {
    const d = Math.hypot(p.x - from.x, p.z - from.z), own = brOwn(p, side), n = brNear(L, p);
    const k = (own ? 0.1 : p.owner === side ? 4 : 3) / ((1 + d / 3500) * (1 + n * n * 0.8)) * rand(0.5, 1.4); if (k > bs) { bs = k; best = p; }
  }
  L.set(best, (L.get(best) || 0) + 1); return best;
};
const _brOrder = orderUnit;
orderUnit = function (u) {
  const A = u.ai, p = A && A.pt, now = GAME.t;
  if (WAR.on && u.kind === 'veh' && !isAir(u) && p && MISSION.pts.includes(p) && !u.evac) {   // a machine keeps to its point until the job there is done
    const d = Math.hypot(p.x - u.pos.x, p.z - u.pos.z), own = brOwn(p, u.side), at = d < p.r + 90;
    if (!at) A.ptAt = 0; else if (!A.ptAt) A.ptAt = now;
    const late = A.ptT && now - A.ptT > 700;
    if (!late && (at ? now - A.ptAt < (own ? 15 : 120) : !own || u.cargo > 0)) {
      A.bt = 30; if (at || A.path && A.pi < A.path.length) return;
      BR.keep = p; try { _brOrder(u); } finally { BR.keep = null; } A.bt = 30; return;
    }
  }
  BR.man = u.kind === 'man'; try { _brOrder(u); } finally { BR.man = false; }
  if (WAR.on && u.kind === 'veh') { A.ptT = now; A.ptAt = 0; }
};
// empty carriers at a quiet place take on a squad that is near by and set off again
function brBoard() {
  for (const u of UNITS) {
    if (u.kind !== 'veh' || !u.alive || !u.crew || isAir(u) || !(u.S.seats > 0) || u.cargo > 0 || u.player || u.playerVeh || u.remote || u.own || u.evac || PL.ride === u || !u.ai || u.ai.target) continue;
    const p = u.ai.pt; if (p && !brOwn(p, u.side) && u.ai.ptAt === 0) continue;
    const q = WAR.sq.find(q => q.side === u.side && !q.real && q.role !== 'hold' && q.n >= 4 && !(q.fight > 0) && !q.truck && Math.hypot(q.x - u.pos.x, q.z - u.pos.z) < 700); if (!q) continue;
    const n = Math.min(u.S.seats, q.n); q.n -= n; const w = q.w.splice(0, n), was = UNITS.length; loadTroops(u, n); for (let i = was; i < UNITS.length; i++) UNITS[i].role = q.role;
    u.ai.pt = null; orderUnit(u);
  }
}

// a place to come up from: behind the point this force is for, on its own side's half of the compass, out of the enemy's hands
function brRear(side, p, back) {
  const b = MAP.bases[side], sg = Math.sign(b.z - p.z) || (b.z > 0 ? 1 : -1); let q = null;
  for (let k = 0; k < 7; k++) {
    const x = p.x + rand(-500, 500), z = p.z + sg * Math.min(Math.abs(b.z - p.z), back + k * 500 + rand(0, 400)); q = warSpot(x, z, 150);
    if (warObsGap(q.x, q.z) > 0 && !MISSION.pts.some(o => o.owner === other(side) && Math.hypot(o.x - q.x, o.z - q.z) < 700)) return q;
  }
  return warObsGap(q.x, q.z) > 0 ? q : null;
}
// armour and carriers: up behind the point they are bound for, all along the front
function brPlace(side, u, p, back) {
  const r = brRear(side, p, back); if (!r) return false; const q = freeSpot(r.x, r.z, 40); if (swimDepthAt(q.x, q.z) > 0.4) return false;
  u.pos.set(q.x, heightAt(q.x, q.z), q.z); u.yaw = Math.atan2(-(p.x - q.x), -(p.z - q.z)); placeVeh(u, 0); for (const m of UNITS) if (m.inVeh === u) m.pos.copy(u.pos);
  const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1, k = Math.min(p.r * 0.8, 35); u.ai.path = [V3(p.x + dx / d * k + rand(-8, 8), 0, p.z + dz / d * k + rand(-8, 8))]; u.ai.pi = 0; return true;
}
const brAny = side => ({ x: rand(-1, 1) * 8000, z: MAP.bases[side].z * rand(-0.5, 0.6) });
// where a player comes in: at any stretch of the front, on his own side of a place that is being fought for, less often in the middle by the
// river; with friends in the game beside one of them
const _brFront = frontSpawn;
frontSpawn = function (side) {
  const M = MISSION; if (!WAR.on || !M || !M.def.war) return _brFront(side);
  const b = MAP.bases[side], O = M.pts.filter(p => p.owner === side), T = M.pts.filter(p => (p.owner !== side || p.contested) && (O.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 5200) || Math.abs(p.z - b.z) < 5200)); if (!T.length) return _brFront(side);
  const mate = UNITS.find(u => (u.remote || u.rplayer) && u.alive && u.side === side && !isAir(u)), foe = (x, z) => WAR.sq.some(q => q.n > 0 && q.side !== side && Math.hypot(q.x - x, q.z - z) < 260) || M.pts.some(p => p.owner === other(side) && Math.hypot(p.x - x, p.z - z) < p.r + 180);
  for (let k = 0; k < 14; k++) {
    let p; if (mate && k < 8) p = T.reduce((a, c) => Math.hypot(c.x - mate.pos.x, c.z - mate.pos.z) < Math.hypot(a.x - mate.pos.x, a.z - mate.pos.z) ? c : a);
    else { const W = T.map(p => (Math.abs(p.x - riverX(p.z)) < 1500 ? 0.4 : 1) * (p.contested ? 1.6 : 1)); let r = Math.random() * W.reduce((a, c) => a + c, 0), i = 0; while (i < T.length - 1 && (r -= W[i]) > 0) i++; p = T[i]; }
    const a = Math.atan2(rand(-0.5, 0.5), Math.sign(b.z - p.z) || 1), d = p.r + rand(230, 330) + k * 12, q = warSpot(p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, 40);
    if (swimDepthAt(q.x, q.z) > 0.3 || normalAt(q.x, q.z, _v1).y < 0.8 || Math.abs(q.x) > WORLD.play - 100 || foe(q.x, q.z)) continue; return { x: q.x, z: q.z, r: 20, to: p };
  }
  return _brFront(side);
};
const _brSlot = spawnSlot;
spawnSlot = function (side, sl, noTroops) {
  if (!WAR.on || sl.kind === 'air') return _brSlot(side, sl, noTroops);
  BR.from = brAny(side); try { _brSlot(side, sl, noTroops); } finally { BR.from = null; }
  const u = sl.u, p = u && u.ai.pt; if (p && !u.S.arty) brPlace(side, u, p, 1000);
};
// the player's own carrier too comes up behind a point that needs it, not always on the valley road
const _brSpawn = spawnPlayerBattle;
spawnPlayerBattle = function (L) {
  _brSpawn(L); const u = PL.veh; if (!WAR.on || !u || !u.playerVeh || isAir(u) || !(u.S.seats > 0) || !u.cargo) return;
  const s = MISSION.side, p = pickPoint(s, brAny(s)); if (!p || brOwn(p, s) || !brPlace(s, u, p, 750)) return;
  PL.body.pos.copy(u.pos); PL.yaw = PL.camYaw = u.yaw; u.ai.path = null;
};

// ---- a squad's plan: a chain of places, each with its own halt ----
function brAround(p, q, R, turn) {   // a place R from the point's middle, on the squad's side of it give or take a turn
  const a = Math.atan2(q.x - p.x, q.z - p.z) + turn; return warSpot(p.x + Math.sin(a) * R, p.z + Math.cos(a) * R, 40);
}
function brHill(p, q) {
  let b = null, h = -1e9;
  for (let i = 0; i < 14; i++) { const a = rand(0, 6.28), R = p.r + rand(170, 330), x = p.x + Math.sin(a) * R, z = p.z + Math.cos(a) * R, y = heightAt(x, z) - Math.hypot(x - q.x, z - q.z) * 0.01; if (y > h && swimDepthAt(x, z) < 0.3 && normalAt(x, z, _v1).y > 0.75) { h = y; b = { x, z }; } }
  return b || brAround(p, q, 250, 0);
}
warOrder = function (q, to) {
  const p = q.pt = to || warPick(q.side, q), d = Math.hypot(p.x - q.x, p.z - q.z), own = brOwn(p, q.side), L = q.legs = [];
  BR.loadT = -9; q.hold = 0; q.dug = 0; if (q.turn === undefined) q.turn = rand(-1.5, 1.5);
  // a long way goes round the places the enemy or nobody holds, not through every fight in the valley
  if (d > 2200) {
    const ux = (p.x - q.x) / d, uz = (p.z - q.z) / d; let o = null, os = 1e9, oc = 0;
    for (const c of MISSION.pts) if (c !== p && !brOwn(c, q.side)) { const s = (c.x - q.x) * ux + (c.z - q.z) * uz, e = (c.x - q.x) * uz - (c.z - q.z) * ux; if (s > 500 && s < d - 700 && Math.abs(e) < 900 && s < os) { os = s; o = c; oc = e; } }
    if (o) { const e = (q.id % 2 ? 1 : -1) * rand(1300, 2600), m = Math.min(d - 700, os + 900); for (const s of [Math.max(200, os - 500), m]) { const w = warSpot(q.x + ux * s + uz * (oc + e), q.z + uz * s - ux * (oc + e), 150); w.h = 0; L.push(w); } }
  }
  const a = rand(0, 6.28), r = p.r * rand(0.1, 0.75), end = { x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r, h: rand(60, 150) };
  if (q.role === 'scout' && !own) { const h = brHill(p, q); h.h = rand(80, 160); L.push(h); }
  else {
    if (!own && d > p.r + 420) { const s = brAround(p, L[L.length - 1] || q, p.r + (q.role === 'storm' ? 230 : 360), q.turn); s.h = q.role === 'storm' ? 40 : rand(15, 35); s.gather = q.role === 'storm'; L.push(s); }
    if (!own && q.role === 'push') { const s = brAround(p, L[L.length - 1] || q, p.r + 130, rand(-0.5, 0.5)); s.h = rand(15, 35); L.push(s); }
    if (q.role === 'hold') end.h = rand(240, 480);
    L.push(end);
  }
  brNext(q);
};
function brNext(q) {
  const g = q.legs && q.legs.shift(); if (!g) return false;
  q.goal = g; q.hold = 0; q.legT = 0; q.legMax = 40 + Math.hypot(g.x - q.x, g.z - q.z) / 1.6; if (q.real) warOrderMen(q); return true;
}
function brArrive(q) { const g = q.goal; q.goal = null; if (g && g.h === 0 && brNext(q)) return; q.ride = false; q.hold = g && g.h || rand(60, 150); q.gather = !!(g && g.gather); }
const _brMove = warMove;
warMove = function (q, dt) {
  q.mv = 0; q.truck = false;
  if (q.fight > 0) {   // in a fight: the stronger side presses on, the weaker one gives ground, the rest shoot it out where they are
    if (!q.press || q.n <= 0) return; const t = q.press > 0 ? q.goal : q.from; if (!t) return;
    const dx = t.x - q.x, dz = t.z - q.z, d = Math.hypot(dx, dz) || 1, v = q.press > 0 ? 1.6 : 2.6, s = v * dt; if (d < 20) return;
    q.x = clamp(q.x + dx / d * s, -WORLD.play, WORLD.play); q.z = clamp(q.z + dz / d * s, -WORLD.play, WORLD.play); q.yaw = Math.atan2(-dx, -dz); q.mv = v; return;
  }
  if (!q.goal) return;
  const d = Math.hypot(q.goal.x - q.x, q.goal.z - q.z); if (d < 15) return brArrive(q);
  if (d > 900) q.ride = true; else if (d < 90) q.ride = false;   // a truck for the long way, on foot from where it stops
  const l = q.goal; _brMove(q, dt); if (q.goal !== l || !q.goal) return;
  // the old march moved it at 9 or 1.5 m/s; the rest of this step makes up the difference
  const v = q.ride ? 9 : q.role === 'storm' ? 2.8 : 2.2; if (v <= q.mv) return;
  const dx = l.x - q.x, dz = l.z - q.z, e = Math.hypot(dx, dz) || 1, s = Math.min(e, (v - q.mv) * dt); q.x += dx / e * s; q.z += dz / e * s; q.yaw = Math.atan2(-dx, -dz); q.mv = v; q.truck = !!q.ride;
};

// ---- the decisions, every couple of seconds ----
function brSplit(q, n) {   // n of its men become a squad of their own
  const s = warSquad(q.side, q.x, q.z, 0, 'hold'); s.pt = q.pt; s.yaw = q.yaw; s.sp = q.sp;
  if (q.real) { const live = q.men.filter(u => u.alive && !u.inVeh); s.men = live.slice(0, n); q.men = q.men.filter(u => !s.men.includes(u)); for (const u of s.men) u.squad = s; s.real = true; s.n = s.men.length; s.w = s.men.map(u => u.weapon); q.n = q.men.filter(u => u.alive).length; q.w = q.men.filter(u => u.alive).map(u => u.weapon); }
  else { s.w = q.w.splice(0, n); s.n = n; q.n -= n; }
  return s;
}
function brJoin(a, b) {   // b's men go over to a
  if (a.real !== b.real) return false;
  if (a.real) { for (const u of b.men) { u.squad = a; a.men.push(u); } b.men = []; } a.w = a.w.concat(b.w); a.n += b.n; b.n = 0; b.real = false; return true;
}
function brStay(q, p) {   // to garrison the point: spread over it and dig
  q.role = 'hold'; q.pt = p; q.legs = []; const a = rand(0, 6.28), r = p.r * rand(0.15, 0.7); q.goal = { x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r, h: rand(300, 600) }; q.legT = 0; q.legMax = 90; q.gather = false; if (q.real) warOrderMen(q);
}
function brTaken(p, side) {
  const at = WAR.sq.filter(q => q.side === side && q.n > 0 && Math.hypot(q.x - p.x, q.z - p.z) < p.r + 140).sort((a, b) => (b.role === 'hold') - (a.role === 'hold'));
  let need = Math.ceil(at.reduce((s, q) => s + q.n, 0) / 2);
  for (const q of at.slice()) {
    if (need <= 0) { if (q.role === 'hold') q.role = 'push'; q.hold = rand(15, 40); q.goal = null; q.legs = []; q.pt = p; continue; }   // a breather, then on to the next one
    if (q.n > need + 2 && need >= 3) { const s = brSplit(q, need); brStay(s, p); need = 0; if (q.role === 'hold') q.role = 'push'; q.goal = null; q.legs = []; q.hold = rand(15, 40); }
    else { need -= q.n; brStay(q, p); }
  }
}
function brThink() {
  const M = MISSION, S = WAR.sq;
  if (BR.M !== M) { BR.M = M; BR.own = new Map(M.pts.map(p => [p, p.owner])); }
  for (const p of M.pts) if (p.owner !== BR.own.get(p)) { BR.own.set(p, p.owner); if (p.owner) brTaken(p, p.owner); }
  for (const q of S.slice()) {
    if (q.n <= 0) continue; const p = q.pt; let us = q.n, them = 0;
    if (q.fight > 0 || q.gather) for (const o of S) if (o !== q && o.n > 0) { const d = Math.hypot(o.x - q.x, o.z - q.z); if (d < 420) { if (o.side === q.side) us += o.n; else them += o.n; } }
    q.press = 0;
    if (q.fight > 0 && !q.real && q.goal) {
      q.stall = (q.stall || 0) + 2;
      if (us > them * 1.25 || q.role === 'storm' && us >= them * 0.9 || q.stall > 150) q.press = 1;
      else if (them > us * 1.9 && q.role !== 'hold') { q.press = -1; const b = MAP.bases[q.side]; q.from = { x: q.x, z: b.z }; }
    } else if (!(q.fight > 0)) q.stall = 0;
    // too few left to fight: back to the nearest point of its own, to join whoever is there
    if (q.n <= 4) {
      const f = S.find(o => o !== q && o.side === q.side && o.n > 0 && o.n + q.n <= 13 && o.real === q.real && Math.hypot(o.x - q.x, o.z - q.z) < (q.real ? 60 : 250)); if (f && brJoin(f, q)) { if (f.real && f.goal) warOrderMen(f); continue; }
      if (!q.back && p && !brOwn(p, q.side)) { let b = null, bd = 6000; for (const o of M.pts) if (brOwn(o, q.side)) { const d = Math.hypot(o.x - q.x, o.z - q.z); if (d < bd) { bd = d; b = o; } } if (b) { q.back = true; brStay(q, b); continue; } }
    } else q.back = false;
    if (q.role === 'hold') continue;
    // outnumbered in the open: go to ground and wait for the others instead of walking into the fire
    if (q.goal && q.fight > 0 && them > us * 2.2 && !q.duck) { q.duck = GAME.t + rand(20, 40); if (p && !brOwn(p, q.side) && Math.random() < 0.4) { q.turn = rand(-1.5, 1.5); warOrder(q, p); } continue; }
    if (q.duck && GAME.t > q.duck + 40) q.duck = 0;
    // stormers wait short of the point for one another
    if (q.gather && !q.goal) { const w = S.filter(o => o.pt === p && o.side === q.side && o.role === 'storm' && o.gather); if (w.reduce((s, o) => s + o.n, 0) >= 25) for (const o of w) { o.gather = false; o.hold = 0; } }
    // a point of ours near by is under attack: some turn back to help
    if (q.goal && p && !(q.fight > 0) && !(p.owner === q.side && p.contested) && Math.random() < 0.12) { const h = M.pts.find(o => o !== p && o.owner === q.side && o.contested && Math.hypot(o.x - q.x, o.z - q.z) < 2500); if (h && (brLoads()[q.side].get(h) || 0) < 60) warOrder(q, h); }
  }
}
// what a squad does when its halt is over
function brDue(q) {
  q.gather = false; if (brNext(q)) return;
  const p = q.pt;
  if (q.role === 'scout' && p && !brOwn(p, q.side) && Math.random() < 0.6) return warOrder(q, p);   // another hill by the same point
  if (p && !brOwn(p, q.side) && Math.hypot(p.x - q.x, p.z - q.z) < p.r + 60) {   // still fighting for it: shift inside the point
    if (Math.random() < 0.75) { const a = rand(0, 6.28), r = p.r * rand(0, 0.7); q.goal = { x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r, h: rand(30, 70) }; q.legT = 0; q.legMax = 70; if (q.real) warOrderMen(q); return; }
  }
  if (q.role === 'hold' && p && brOwn(p, q.side)) {   // the garrison goes only when another one stays
    const men = WAR.sq.reduce((s, o) => s + (o !== q && o.side === q.side && o.pt === p && !o.goal && o.role === 'hold' ? o.n : 0), 0);
    if (men < 15) { brStay(q, p); return; } if (Math.random() < 0.5) q.role = 'push';
  }
  warOrder(q);
}
const _brUpd = warUpdate;
warUpdate = function (dt) { _brUpd(dt); if (!WAR.on || MP.client || !MISSION) return; if ((BR.t -= dt) > 0) return; BR.t = 2; brThink(); brBoard(); };

// ---- the camp a garrison sets up: tent, crates, a radio mast, a stove, cans ----
const _brBuild = digBuild;
digBuild = function (type, x, y, z, yaw, remote) {
  if (type !== 7) return _brBuild(type, x, y, z, yaw, remote);
  if (remote && DIG.list.some(D => D.k6 === 7 && Math.abs(D.x - x) < 0.1 && Math.abs(D.z - z) < 0.1)) return null;
  if (!remote && typeof netLive === 'function' && netLive()) NET.ev.push(['dg', 7, +x.toFixed(2), 0, +z.toFixed(2), +yaw.toFixed(3)]);
  const D = { type: 7, k6: 7, x, z, yaw, g: new THREE.Group(), solids: [], pits: [], roofs: [], pm: null }, b = new THREE.Group(), y0 = groundH(x, z), W = MAT.wood, C = smat(0x6d6a48), G = smat(0x4a5232), S = smat(0x33342e, 0.5);
  const at = (u, v) => groundH(x + Math.cos(yaw) * u + Math.sin(yaw) * v, z - Math.sin(yaw) * u + Math.cos(yaw) * v) - y0;
  { const g = new THREE.CylinderGeometry(1.35, 1.35, 3, 3, 1); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI); g.scale(1.05, 0.95, 1); part(b, g, C, -1.6, at(-1.6, 0) + 0.55, 0); for (const e of [-1, 1]) part(b, CYL(0.03, 0.03, 1.9, 5), W, -1.6, at(-1.6, e * 1.55) + 0.95, e * 1.55); }
  [[0.9, -1.2, 0.2], [1.5, -1.1, -0.1], [1.15, -1.15, 0.05, 1]].forEach(([u, v, a, up]) => { const h = at(u, v) + (up ? 0.52 : 0.17); part(b, BOX(0.55, 0.32, 0.36), G, u, h, v, 0, a, 0); part(b, BOX(0.57, 0.03, 0.05), S, u, h + 0.08, v + 0.17, 0, a, 0); });
  { const h = at(1.7, 0.4); part(b, BOX(0.8, 0.05, 0.5), W, 1.7, h + 0.62, 0.4); for (const [u, v] of [[-0.35, -0.2], [0.35, -0.2], [-0.35, 0.2], [0.35, 0.2]]) part(b, BOX(0.05, 0.62, 0.05), W, 1.7 + u, h + 0.31, 0.4 + v); part(b, BOX(0.36, 0.24, 0.24), S, 1.6, h + 0.77, 0.4); part(b, CYL(0.012, 0.02, 3.4, 5), S, 1.95, h + 2.3, 0.4); }
  for (const u of [0.5, 0.78]) part(b, BOX(0.18, 0.44, 0.32), G, u, at(u, 1.5) + 0.22, 1.5);
  part(b, CYL(0.2, 0.24, 0.36, 9), S, 1.5, at(1.5, 1.6) + 0.18, 1.6); part(b, CYL(0.16, 0.13, 0.16, 9), S, 1.5, at(1.5, 1.6) + 0.44, 1.6);
  b.position.set(x, y0, z); b.rotation.y = yaw; D.g.add(b); b.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  scene.add(D.g); DIG.list.push(D); return D;
};
SAP_NEED[7] = 22;

// ======================= NO TWO MUSHROOMS ALIKE =======================
// The kind comes from the place of the blast, so the host and the guests see the same one.
const NK_KINDS = [
  { H: 720, up: 70, st: 26, foot: 70, R: 130, gr: 26, dome: 0.6, under: 0.25, n: 420, c: [0x51463e, 0xaca092], s: [0x4a4038, 0x9a8c7c] },                                         // the classic one
  { H: 1080, up: 105, st: 16, foot: 45, R: 95, gr: 17, dome: 0.8, under: 0.15, n: 300, c: [0x6d6258, 0xc4bbae], s: [0x5c5046, 0xa89a8a], two: { h: 0.62, R: 0.95, n: 170 } },       // tall and thin, a second cap below the first
  { H: 400, up: 50, st: 80, foot: 190, R: 215, gr: 33, dome: 0.42, under: 0.35, n: 440, c: [0x3b2f26, 0x7d6a55], s: [0x4a3826, 0x8a7257], skirt: 150 },                             // a ground burst: low, broad and black with earth
  { H: 800, up: 80, st: 12, foot: 26, R: 150, gr: 30, dome: 0.5, under: 0.12, n: 400, c: [0xb4aca4, 0xe9e4dc], s: [0x8c8076, 0xc4bbb0], rings: 3 },                                  // an air burst: pale, with rings of vapour
  { H: 610, up: 62, st: 34, foot: 90, R: 165, gr: 36, dome: 0.32, under: 0.32, n: 460, c: [0x6a3c26, 0xa48672], s: [0x5a3a28, 0x9a806c], donut: true, fire: 2 },                      // a rolling red ring with an open middle
];
const nkKind = p => NK_KINDS[Math.floor(Math.abs(Math.sin(Math.round(p.x / 4) * 12.9898 + Math.round(p.z / 4) * 78.233) * 43758.5453)) % NK_KINDS.length];
nkCloud = function (C, dt) {
  C.t += dt; const p = C.p, K = C.k || (C.k = nkKind(p)), top = Math.min(K.H, 60 + C.t * K.up), t0 = Math.min(6.5, K.H / K.up * 0.62), t1 = C.t - t0, hot = C.t < 5;
  while (C.n < Math.min(230, C.t * 20)) {
    C.n++; const a = rand(0, 6.28), h = rand(0, top - 30), r = rand(0, K.st + K.foot * (1 - Math.min(1, h / (K.H * 0.22)))), w = Math.max(0.6, Math.min(1.5, K.st / 26));
    SMOKE.add(p.x + Math.cos(a) * r, p.y + h, p.z + Math.sin(a) * r, rand(-1, 1), rand(4, 10), rand(-1, 1), rand(30, 42), 55 * w, rand(100, 130) * w, hot ? 0x7a4a2c : K.s[0], K.s[1], 0.85, 0, 0.12, 0);
  }
  const cap = (h0, k, n0, key) => {
    while (t1 > 0 && (C[key] || 0) < Math.min(n0, t1 * n0 / 7)) {
      const i = C[key] = (C[key] || 0) + 1, a = rand(0, 6.28), R = (K.R + K.gr * Math.min(8, t1)) * k, q = K.donut ? 0.55 + 0.45 * Math.sqrt(Math.random()) : Math.sqrt(Math.random()), r = R * q;
      const h = h0 + (K.donut ? Math.sin(rand(0, 6.28)) * R * 0.3 : rand(-K.under, K.dome) * R * Math.sqrt(1.05 - q * q)), z = R / 330;
      SMOKE.add(p.x + Math.cos(a) * r, p.y + h, p.z + Math.sin(a) * r, Math.cos(a) * rand(4, 12), rand(1, 7), Math.sin(a) * rand(4, 12), rand(30, 42), 110 * Math.max(0.7, z), rand(190, 240) * Math.max(0.65, z), t1 < 3 ? 0x9a5a30 : K.c[0], K.c[1], 0.9, 0, 0.1, 0);
      if (t1 < (K.fire ? 6.5 : 4) && i % (K.fire ? 2 : 4) === 0) FIRE.add(p.x + Math.cos(a) * r * 0.7, p.y + h0 + rand(-50, 40), p.z + Math.sin(a) * r * 0.7, 0, rand(5, 15), 0, rand(1.5, 3) * (K.fire || 1), 70, 140, 0xffc070, 0xb8601c, 0.8, 0, 0.2, 0);
    }
  };
  cap(top, 1, K.n, 'm'); if (K.two) cap(top * K.two.h, K.two.R, K.two.n, 'm2');
  while (K.skirt && C.t > 1.5 && (C.sk || 0) < Math.min(K.skirt, (C.t - 1.5) * 16)) { C.sk = (C.sk || 0) + 1; const a = rand(0, 6.28), r = rand(120, 200 + C.t * 26), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; SMOKE.add(x, heightAt(x, z) + rand(5, 45), z, Math.cos(a) * 7, rand(0, 2), Math.sin(a) * 7, rand(26, 36), 60, rand(110, 150), 0x7a6146, 0xa38b6c, 0.8, 0, 0.12, 0); }
  while (K.rings && C.t > 2 && (C.rg || 0) < K.rings * 60 && (C.rg || 0) < (C.t - 2) * 26) { const i = C.rg = (C.rg || 0) + 1, j = Math.floor((i - 1) / 60), a = i / 60 * 6.283, r = 250 + j * 70 + C.t * 5, h = K.H * (0.34 + j * 0.2); SMOKE.add(p.x + Math.cos(a) * r, p.y + h, p.z + Math.sin(a) * r, Math.cos(a) * 5, 1, Math.sin(a) * 5, rand(14, 20), 34, 75, 0xf4f1ec, 0xffffff, 0.6, 0, 0.1, 0); }
  return C.t < 18;
};
// under fire a soldier goes on in short runs: up and forward, down and shoot, up again
function brRush(u, d, dt) {
  const A = u.ai, st = u.role === 'storm';
  if ((A.rt = (A.rt || 0) - dt) <= 0) { A.run = !A.run; A.rt = A.run ? rand(2, 3.5) + (st ? 1 : 0) : rand(1.5, 3) + (st ? 0 : 1.5); }
  return A.run && d > 9 && !(u.squad && u.squad.duck > GAME.t);
}
// a stormer close enough throws a grenade first
const _brMan = updateMan;
updateMan = function (u, dt) {
  _brMan(u, dt); const A = u.ai, T = A && A.target; if (u.role !== 'storm' || !u.alive || !T || !T.alive || T.kind !== 'man' || u.mirror || A.nade <= 0) return;
  if ((A.nt = (A.nt ?? rand(1, 5)) - dt) > 0) return; A.nt = 1; const d = u.pos.distanceTo(T.pos); if (d < 14 || d > 32 || Math.random() < 0.5 || UNITS.some(o => o.alive && o.side === u.side && o.pos.distanceToSquared(T.pos) < 81)) return;
  A.nade = (A.nade ?? 2) - 1; A.nt = rand(7, 14); const e = unitEye(u, V3()), v = V3().copy(T.pos).sub(e); v.y = 0; v.normalize(); launch(grAi(u, d), e.addScaledVector(v, 0.6), v.multiplyScalar(Math.sqrt(d * 9.8) * 0.72).setY(Math.sqrt(d * 9.8) * 0.66), u);
};
Object.assign(NUKE_STR.ru, { seekLost: 'Ракета прошла мимо и потеряла захват' });
Object.assign(NUKE_STR.uk, { seekLost: 'Ракета пройшла повз і втратила захоплення' });
Object.assign(NUKE_STR.en, { seekLost: 'The missile went past and lost its lock' });

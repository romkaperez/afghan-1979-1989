'use strict';
// ======================= THE BIG WAR =======================
// A thousand men a side on a 25 km map, two thousand in the nuclear escalation (WAR.size). Near a player every man is a real soldier with his own eyes and rifle; further
// off the men live as squads of ten: a spot on the map and a head count that marches, fights and takes points by
// simple rules, drawn as cheap distant figures. A squad turns into soldiers when a player comes near and folds back
// into a spot when everyone has gone. The host runs all of it; a guest only gets the squads to draw.
const WAR = { on: false, sq: [], id: 1, tick: 0, fightT: 0, absT: 2, reT: 20, real: 0, size: 1000, cap: 110, Rin: 650, imp: null, truck: null, obs: [] };
const SQ_N = 10, WAR_FIG = 5000;

function warStart(M) {
  WAR.on = true; WAR.sq.length = 0; WAR.id = 1; WAR.real = 0; WAR.tick = 0; WAR.fightT = 0; WAR.absT = 2; WAR.reT = 20;
  WAR.cap = CFG.gfx === 'low' ? 70 : CFG.gfx === 'high' ? 150 : 110;   // how many squad soldiers may be real at once
  WAR.size = M.def.nuke ? 2000 : 1000;   // the cap stays: it is what the frame rate can carry
  warMeshes();
  if (MP.client) return;   // the host sends the squads
  // garrisons on the points each side holds, the rest spread over its own half of the valley
  for (const s of ['sov', 'muj']) {
    let n = 0;
    for (const p of M.pts.filter(p => p.owner === s)) for (let k = 0; k < 3; k++) { const q = warSpot(p.x, p.z, p.r * 0.8), sq = warSquad(s, q.x, q.z, SQ_N, 'hold'); sq.hold = rand(240, 700); sq.pt = p; n++; }
    const b = MAP.bases[s], eb = MAP.bases[other(s)], sg = Math.sign(b.z) || 1;
    // the flanks of the front are fought for from the first minute, not only the middle by the river
    for (const p of M.pts) if (!p.owner && Math.abs(p.z) < 2500 && Math.abs(p.x - riverX(p.z)) > 1500) for (let k = 0; k < 4; k++) { const q = warSpot(p.x + rand(-450, 450), p.z + sg * (450 + k * 160 + rand(0, 120)), 100); warSquad(s, q.x, q.z).to = p; n++; }
    for (; n < WAR.size / SQ_N; n++) { const z = lerp(b.z, eb.z, rand(0.04, 0.42)), x = rand(-1, 1) * (WORLD.play - 1200), q = warSpot(x, z, 400); warSquad(s, q.x, q.z); }   // across the whole width
  }
  for (const q of WAR.sq) if (!q.hold) warOrder(q, q.to);
}
function warStop() {
  WAR.on = false;
  for (const q of WAR.sq) for (const u of q.men) u.squad = null;
  WAR.sq.length = 0; WAR.real = 0;
  if (WAR.imp) WAR.imp.count = 0; if (WAR.truck) WAR.truck.count = 0;
}
// a spot on dry, walkable ground near (x, z)
function warSpot(x, z, r) {
  for (let k = 0; k < 16; k++) {
    const a = rand(0, 6.28), d = rand(0, r * (1 + k / 4)), px = clamp(x + Math.cos(a) * d, -WORLD.play, WORLD.play), pz = clamp(z + Math.sin(a) * d, -WORLD.play, WORLD.play);
    if (swimDepthAt(px, pz) < 0.5 && normalAt(px, pz, _v1).y > 0.75) return { x: px, z: pz };
  }
  return { x, z };
}
function warSquad(side, x, z, n = SQ_N, role = brRole()) {
  const q = { id: WAR.id++, side, x, z, rx: x, rz: z, n, role, w: brArms(side, role, n), goal: null, pt: null, hold: 0, fight: 0, real: false, men: [], lane: rand(-45, 45), loss: 0, sp: 0, yaw: rand(-3, 3), mv: 0, truck: false };
  WAR.sq.push(q); return q;
}
// the next point for a squad: points to take and own points under attack, the nearer the likelier; some stay as a garrison
function warPick(side, q) {
  const M = MISSION, sg = side === 'sov' ? 1 : -1; let tot = 0;
  const w = M.pts.map(p => { const d = Math.hypot(p.x - q.x, p.z - q.z); let k = p.owner !== side ? 3 : p.contested || p.cap * sg < 0.9 ? 4 : 0.7; k /= 1 + d / 2500; tot += k; return k; });
  let r = Math.random() * tot; for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return M.pts[i]; }
  return M.pts[0];
}
function warOrder(q) {
  const p = warPick(q.side, q), a = rand(0, 6.28), r = rand(0, p.r * 0.75);
  q.pt = p; q.goal = { x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r }; q.hold = 0;
  if (q.real) warOrderMen(q);
}
function warOrderMen(q) {
  for (const u of q.men) {
    if (!u.alive || !u.ai) continue;
    const A = u.ai; A.pt = q.pt; A.bt = 999;
    if (q.goal) { A.mode = 'advance'; A.goal = V3(q.goal.x + rand(-14, 14), 0, q.goal.z + rand(-14, 14)); A.home = A.goal.clone(); }
  }
}

// ---- who is watching: around every player the squads are real soldiers ----
function warObservers() {
  const o = WAR.obs; o.length = 0;
  const add = (u, x, z, y) => {
    const agl = y - heightAt(x, z), air = u && isAir(u) && agl > 40;
    o.push({ x, z, R: air ? (agl > 450 ? 0 : 380) : u ? WAR.Rin : 420 });   // a fast jet high up sees only figures; the spectator camera a little
  };
  const me = PL.veh && PL.veh.alive ? PL.veh : PL.body && PL.body.alive ? PL.body : null;
  if (me) add(me, me.pos.x, me.pos.z, me.pos.y); else add(null, camera.position.x, camera.position.z, camera.position.y);
  if (MP.host && typeof NET !== 'undefined') for (const a of NET.av.values()) {
    if (!a.alive) continue;
    if (a.kind === 'man' && !a.inVeh) add(a, a.pos.x, a.pos.z, a.pos.y); else if (a.kind === 'veh' && a.crew) add(a, a.pos.x, a.pos.z, a.pos.y);
  }
  return o;
}
// how far inside the nearest player's circle a point is (negative: inside)
function warObsGap(x, z) { let g = 1e9; for (const o of WAR.obs) g = Math.min(g, Math.hypot(o.x - x, o.z - z) - o.R); return g; }

// ---- a squad becomes soldiers, and folds back ----
function warReal(q) {
  q.real = true; q.men = [];
  for (let i = 0; i < q.n; i++) {
    const a = i / q.n * 6.28 + rand(-0.3, 0.3), r = 3 + Math.sqrt(i) * 4;
    const p = freeSpot(q.x + Math.cos(a) * r, q.z + Math.sin(a) * r, 4);
    const u = addMan(q.side, p.x, p.z, q.w[i] || 'ak', { mode: 'hold', yaw: q.yaw }, brLook(q.side, q.w[i] || 'ak', q.role));
    u.squad = q; u.role = q.role; q.men.push(u);
  }
  if (q.goal) warOrderMen(q);
}
function warFold(q) {
  const live = q.men.filter(u => u.alive && !u.inVeh && !u.chute && UNITS.includes(u));
  if (live.length) { let x = 0, z = 0; for (const u of live) { x += u.pos.x; z += u.pos.z; } q.x = x / live.length; q.z = z / live.length; }
  q.rx = q.x; q.rz = q.z; q.n = live.length; q.w = live.map(u => u.weapon);
  for (const u of live) removeUnit(u);
  for (const u of q.men) if (u.squad === q) u.squad = null;   // the fallen stay where they fell
  q.men = []; q.real = false;
}
// soldiers who belong to no squad (out of a BMP, off a parachute) and are far from every player join one
function warAbsorb() {
  const loose = UNITS.filter(u => u.kind === 'man' && u.alive && !u.squad && !u.isPlayer && !u.player && !u.remote && !u.mirror && !u.inVeh && !u.chute && !u.passenger && (u.side === 'sov' || u.side === 'muj') && (warObsGap(u.pos.x, u.pos.z) > 320 || WAR.real < WAR.cap));
  for (const u of loose) {
    if (u.squad) continue;
    const grp = loose.filter(v => !v.squad && v.side === u.side && Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z) < 120).slice(0, 12);
    const q = warSquad(u.side, u.pos.x, u.pos.z, 0); q.real = true; q.men = grp; for (const v of grp) v.squad = q;
    q.n = grp.length; q.w = grp.map(v => v.weapon); if (warObsGap(u.pos.x, u.pos.z) > 320) warFold(q); else WAR.real += q.n; warOrder(q, u.ai.pt && !brOwn(u.ai.pt, u.side) ? u.ai.pt : undefined);
  }
}

// ---- the squads far from the players march on their own ----
function warMove(q, dt) {
  q.mv = 0; q.truck = false;
  if (!q.goal || q.fight > 0) return;
  const dx = q.goal.x - q.x, dz = q.goal.z - q.z, d = Math.hypot(dx, dz);
  if (d < 15) { q.goal = null; q.hold = rand(60, 220); return; }
  const far = d > 1500 && !afOn(), v = far ? 9 : afOn() ? 3 : 1.5;   // far from the fight the squad rides a truck; the last stretch on foot
  let tx = q.goal.x, tz = q.goal.z;
  if (Math.abs(dz) > 900 && Math.abs(q.x - roadX(q.z)) < 700 && Math.abs(q.goal.x - roadX(q.goal.z)) < 700) { const z2 = q.z + Math.sign(dz) * 400; tx = roadX(z2) + q.lane; tz = z2; }   // up or down the valley by the road; elsewhere straight across country
  const ex = tx - q.x, ez = tz - q.z, e = Math.hypot(ex, ez) || 1, s = Math.min(e, v * dt);
  q.x = clamp(q.x + ex / e * s, -WORLD.play, WORLD.play); q.z = clamp(q.z + ez / e * s, -WORLD.play, WORLD.play);
  q.yaw = Math.atan2(-ex, -ez); q.mv = v; q.truck = far;
}
// cover: inside a kishlak, a fort, a trench or an outpost the squad is harder to hit
function warCover(q) { for (const P of Object.values(PLACES)) if ((P.x - q.x) ** 2 + (P.z - q.z) ** 2 < P.r * P.r) return 0.55; return 1; }
// k casualties (fractional ones add up)
function warHit(q, k, from) {
  q.loss += k;
  while (q.loss >= 1 && q.n > 0) {
    q.loss -= 1;
    if (q.real) { const live = q.men.filter(u => u.alive); if (!live.length) break; damage(pick(live), 150, 'bullet', from && from.kind ? from : null); continue; }
    q.n--; q.w.splice(Math.floor(Math.random() * q.w.length), 1);
    if (MISSION) MISSION.tickets[q.side] -= 1;
    if (from && (from.isPlayer || from.player)) GAME.kills = (GAME.kills || 0) + 1;
  }
}
// distant fighting: squads closer than ~330 m trade fire; armour and helicopters cut into squads, RPGs and Stingers answer
const _wp = V3();
function warFight(dt) {
  const L = WAR.sq, vis = typeof WVIS === 'number' ? WVIS : 1;
  for (const q of L) { q.fight = Math.max(0, q.fight - dt); q.sp = 0; }
  for (let i = 0; i < L.length; i++) {
    const a = L[i]; if (a.n <= 0) continue;
    let best = null, bd = 330;
    for (let j = 0; j < L.length; j++) {
      const b = L[j]; if (b.side === a.side || b.n <= 0) continue;
      const d = Math.hypot(b.x - a.x, b.z - a.z);
      if (d < 900) b.sp |= a.side === 'sov' ? 1 : 2;   // seen by a's side
      if (d < bd) { bd = d; best = b; }
    }
    if (!best || a.real && best.real) continue;   // two real squads fight with real rifles
    a.fight = 3;
    if (!a.real) warHit(best, a.n * 0.006 * vis * warCover(best) * (1 - bd / 420) * dt, a);
    else if (!best.real) warHit(best, a.n * 0.006 * vis * warCover(best) * (1 - bd / 420) * dt, a.men.find(u => u.alive));
    // far gunfire: what a player hears of the war around him
    if (!a.real && Math.random() < 0.35) { const d2 = (a.x - camera.position.x) ** 2 + (a.z - camera.position.z) ** 2; if (d2 < 3500 * 3500 && d2 > 300 * 300) SND.shot(_wp.set(a.x, heightAt(a.x, a.z) + 1.5, a.z), a.w.includes('pkm') && Math.random() < 0.4 ? 'mg' : 'ak'); }
  }
  // machines against squads
  for (const v of UNITS) {
    if (v.kind !== 'veh' || !v.alive || !v.crew || v.mirror || v.cls === 'plane' || v.side === 'none' || !v.S) continue;
    const air = isAir(v); if (air && v.pos.y - heightAt(v.pos.x, v.pos.z) > 250) continue;
    for (const q of L) {
      if (q.real || q.n <= 0 || q.side === v.side) continue;
      const d = Math.hypot(q.x - v.pos.x, q.z - v.pos.z); if (d > 450) continue;
      q.fight = 3; q.sp |= v.side === 'sov' ? 1 : 2;
      if (v.S.gun !== 'arty') warHit(q, (air ? 0.07 : 0.05) * vis * warCover(q) * dt, v);
      const rpg = q.w.filter(w => w === 'rpg').length, st = q.w.filter(w => w === 'stinger').length;
      if (!air && rpg && d < 300 && Math.random() < 0.03 * rpg * dt) { damage(v, rand(90, 220), 'blast', null); explosionFx(_wp.copy(v.pos).add(V3(0, 1.5, 0)), 1.5); }
      if (air && st && Math.random() < 0.02 * st * dt) { damage(v, rand(250, 500), 'blast', null); explosionFx(_wp.copy(v.pos), 2); }
    }
  }
  for (let i = L.length - 1; i >= 0; i--) if (L[i].n <= 0 && !L[i].real) L.splice(i, 1);
}
// bombs, shells and rockets hit squads that are only spots on the map too
function warBlast(p, radius, from, dmg = 400) {
  if (!WAR.on || MP.client) return;
  for (const q of WAR.sq) {
    if (q.real || q.n <= 0) continue;
    const R = radius + 12, d = Math.hypot(q.x - p.x, q.z - p.z); if (d > R + 6) continue;
    if (q.truck && q.mv) {   // a truck takes the blast as one machine: from its middle, by its own strength
      const D = Math.max(0, Math.hypot(q.rx + Math.sin(q.yaw) * 1.9 - p.x, heightAt(q.rx, q.rz) + 1.5 - p.y, q.rz + Math.cos(q.yaw) * 1.9 - p.z) - 2.5);
      if (D < radius) warTruckHit(q, dmg * (1 - D / radius) ** 1.6, from); continue;
    }
    if (d > R) continue;
    const k = q.n * (1 - d / R) ** 1.3 * 0.9 * warCover(q);
    warHit(q, Math.floor(k) + (Math.random() < k % 1 ? 1 : 0), from); q.fight = 4;
  }
}
const _blastW = blast; blast = function (p, size, radius, dmg, from, kind) { _blastW(p, size, radius, dmg, from, kind); if (dmg > 60) warBlast(p, radius, from, dmg); };
// ---- a shot at a distant truck or figure hits it like any other target ----
function warTruckHit(q, dmg, from) {
  if (MP.client || q.n <= 0) return;
  q.thp = (q.thp ?? 180) - dmg; if (q.thp > 0) return;
  const at = V3(q.rx + Math.sin(q.yaw) * 1.9, heightAt(q.rx, q.rz) + 1, q.rz + Math.cos(q.yaw) * 1.9);
  q.loss = 0; warHit(q, q.n, from);   // everyone in it is lost
  explosionFx(at, 3.5); if (typeof addFire === 'function') addFire(scene, at, 2.5, 25);
}
// where man i of a squad stands, the same for the picture and for a bullet
function warPose(q, i, o) {   // a loose column on the march, a ragged line in a fight or at rest
  let ox = ((i & 1) - 0.5) * 4 + Math.sin(q.id * 7 + i * 3.1) * 1.2, oz = (i >> 1) * 4.5 + Math.cos(q.id * 3 + i * 1.7) * 1.2;
  if (q.fight > 0 || !q.mv) { ox = (i - q.n / 2) * 5 + Math.sin(q.id + i) * 1.5; oz = Math.sin(q.id + i * 2.3) * 3; }
  const cs = Math.cos(q.yaw), sn = Math.sin(q.yaw); o.x = q.rx + ox * cs + oz * sn; o.z = q.rz - ox * sn + oz * cs; return o;
}
const _wq = { x: 0, z: 0 };
function warBox(ox, oy, oz, dx, dy, dz, x0, y0, z0, x1, y1, z1) {   // a ray against a box: the distance or -1
  let a = 0, b = 1e9;
  for (const [o, d, l, h] of [[ox, dx, x0, x1], [oy, dy, y0, y1], [oz, dz, z0, z1]]) {
    if (Math.abs(d) < 1e-7) { if (o < l || o > h) return -1; continue; }
    const p = (l - o) / d, q = (h - o) / d; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q));
  }
  return a <= b ? a : -1;
}
function rayWar(o, d, maxD) {
  let best = null, bt = maxD;
  for (const q of WAR.sq) {
    if (q.real || q.n <= 0) continue;
    const x = q.rx - o.x, z = q.rz - o.z, al = clamp(x * d.x + z * d.z, 0, bt); if ((x - d.x * al) ** 2 + (z - d.z * al) ** 2 > 1100) continue;
    const cs = Math.cos(q.yaw), sn = Math.sin(q.yaw), loc = (px, pz, b) => {
      const ex = o.x - px, ez = o.z - pz, y = o.y - heightAt(px, pz), t = warBox(ex * cs - ez * sn, y, ex * sn + ez * cs, d.x * cs - d.z * sn, d.y, d.x * sn + d.z * cs, ...b);
      if (t >= 0 && t < bt) { bt = t; best = q; }
    };
    if (q.truck && q.mv) loc(q.rx, q.rz, [-1.25, 0, -1.5, 1.25, 3.2, 5.5]);
    else for (let i = 0; i < q.n; i++) { warPose(q, i, _wq); loc(_wq.x, _wq.z, [-0.27, 0, -0.2, 0.27, q.fight > 0 && i % 3 ? 1.1 : 1.75, 0.2]); }
  }
  return best && { t: bt, type: 'squad', sq: best };
}
const _wRay = castRay; castRay = function (o, d, maxD, ignore) { const r = _wRay(o, d, maxD, ignore); return WAR.on && rayWar(o, d, r ? r.t : maxD) || r; };
function warShot(q, dmg, kind, from) {
  if (MP.client) return; q.fight = Math.max(q.fight, 3);
  if (q.truck && q.mv) warTruckHit(q, dmg * (ARMF[kind] ? ARMF[kind][0] : 1), from); else warHit(q, Math.min(1, dmg / 70), from);
}
const _wBullet = bulletHit;
bulletHit = function (b, r, pr, end, D) {
  _wBullet(b, r, pr, end, D);
  if (!pr && r && r.sq) { warShot(r.sq, b.C.dmg, b.C.kind, b.sh); if (b.sh && (b.sh.isPlayer || b.sh.player)) HUD.hitMark(r.sq.n > 0 ? 1 : 2); }
};
const _wExplode = explode;
explode = function (p, at, hit) {
  if (hit && hit.sq) { warShot(hit.sq, p.S.dmg, p.S.kind, p.owner); if (p.player || p.owner && (p.owner.isPlayer || p.owner.player)) HUD.hitMark(hit.sq.n > 0 ? 1 : 2); }
  _wExplode(p, at, hit);
};
// ---- the AI's aircraft hunt the far columns too ----
// an enemy squad for an attack aircraft: one its side has spotted near where it patrols, or one right under it;
// bigger squads and squads in a fight first
function warAirTarget(u, c) {
  if (!WAR.on || MP.client) return null;
  const me = u.side === 'sov' ? 1 : 2; let best = null, bd = 1e9;
  for (const q of WAR.sq) {
    if (q.real || q.n <= 0 || q.side === u.side || q.side === 'none') continue;
    const dc = Math.hypot(q.x - c.x, q.z - c.z), du = Math.hypot(q.x - u.pos.x, q.z - u.pos.z), dm = Math.min(dc, du);
    if (dm > 6000 || !(q.sp & me) && du > 1800) continue;
    const k = dm - q.n * 60 - (q.fight > 0 ? 600 : 0) - (q.truck ? 400 : 0) + rand(0, 500);
    if (k < bd) { bd = k; best = q; }
  }
  return best;
}
// where the enemy is thickest among the spotted squads: for a flight of bombers
function warBomberTarget(side) {
  if (!WAR.on) return null;
  const me = side === 'sov' ? 1 : 2; let best = null, bn = 0;
  for (const q of WAR.sq) {
    if (q.real || q.n <= 0 || q.side === side || !(q.sp & me)) continue;
    let n = 0; for (const r of WAR.sq) if (r.side === q.side && !r.real && (r.x - q.x) ** 2 + (r.z - q.z) ** 2 < 350 * 350) n += r.n;
    if (n > bn) { bn = n; best = q; }
  }
  return bn >= 15 ? { x: best.x, z: best.z, n: bn } : null;
}
// strafing a far column: what the cannon does to men who are only a spot
function warStrafe(q, u, dt) { if (q && !q.real && q.n > 0) { warHit(q, 0.9 * dt * warCover(q), u); q.fight = 3; } }
// the men on a point that are only spots: their weight in the capture
function warCount(p) {
  let s = 0, m = 0; const R = (p.r + 25) ** 2;
  for (const q of WAR.sq) if (!q.real && q.n > 0 && (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < R) { if (q.side === 'sov') s += q.n; else m += q.n; }
  return { s, m };
}
// where reinforcements come in: behind the front, out of sight of the players
function warRear(side, back) {
  const fs = frontSpawn(side), b = MAP.bases[side], dx = b.x - fs.x, dz = b.z - fs.z, L = Math.hypot(dx, dz) || 1, k = Math.min(back, L);
  return { x: fs.x + dx / L * k, z: fs.z + dz / L * k };
}
const warField = side => WAR.sq.reduce((s, q) => s + (q.side === side ? q.n : 0), 0) + UNITS.filter(u => u.kind === 'man' && u.alive && u.side === side && !u.squad && !u.isPlayer && !u.player && !u.remote).length;

// ---- the host, twice a second ----
function warUpdate(dt) {
  if (!WAR.on || MP.client) return;
  if ((WAR.tick -= dt) > 0) return;
  const T = 0.5; WAR.tick = T;
  warObservers();
  // the real squads: count the living, follow their middle, fold when everyone is far
  WAR.real = 0;
  for (let i = WAR.sq.length - 1; i >= 0; i--) {
    const q = WAR.sq[i]; if (!q.real) continue;
    const live = q.men.filter(u => u.alive && UNITS.includes(u));
    if (!live.length) { for (const u of q.men) u.squad = null; WAR.sq.splice(i, 1); continue; }
    let x = 0, z = 0; for (const u of live) { x += u.pos.x; z += u.pos.z; } q.x = q.rx = x / live.length; q.z = q.rz = z / live.length; q.n = live.length; q.w = live.map(u => u.weapon);
    WAR.real += live.length;
    const gap = warObsGap(q.x, q.z);
    if (gap > 300 && !q.fight || gap > 1500) warFold(q);   // nobody near: back to a spot (a far fight goes on by the simple rules)
    else if (q.goal) {   // most of them are there, or the time is up: nobody waits for one straggler
      q.legT = (q.legT || 0) + T; const there = live.filter(u => u.ai.mode === 'hold').length;
      if (there >= live.length * 0.6 || q.legT > (q.legMax || 120)) { for (const u of live) if (u.ai.mode === 'advance') { u.ai.mode = 'hold'; u.ai.home = u.pos.clone(); } brArrive(q); }
    }
  }
  // the spots: march, hold, take new orders
  for (const q of WAR.sq) {
    if (!q.real) warMove(q, T);
    if (!q.goal && q.n > 0) { q.hold -= T; if (q.hold <= 0) brDue(q); }
  }
  // spots near a player, or in a fight with real soldiers, become soldiers (the nearest first, two squads a tick)
  const want = [];
  for (const q of WAR.sq) if (!q.real && q.n > 0) { const g = warObsGap(q.x, q.z); if (g < 0) want.push([g, q]); }
  for (const q of WAR.sq) if (!q.real && q.n > 0 && q.fight > 0 && !want.some(w => w[1] === q)) {
    for (const r of WAR.sq) if (r.real && r.side !== q.side && Math.hypot(r.x - q.x, r.z - q.z) < 350) { want.push([0, q]); break; }
  }
  want.sort((a, b) => a[0] - b[0]);
  let made = 0;
  for (const [, q] of want) { if (made >= 2 || WAR.real + q.n > WAR.cap) break; warReal(q); WAR.real += q.n; made++; }
  if ((WAR.fightT -= T) <= 0) { WAR.fightT = 1; warFight(1); }
  if ((WAR.absT -= T) <= 0) { WAR.absT = 2; warAbsorb(); }
  // reinforcements from the reserve while the field is short of men
  if ((WAR.reT -= T) <= 0) {
    WAR.reT = 20;
    for (const s of ['sov', 'muj']) {
      const f = warField(s);
      for (let k = 0; k < WAR.size / 333 && f + k * SQ_N < WAR.size - 5 && MISSION.tickets[s] > f + (k + 1) * SQ_N; k++) {
        const role = brRole(), b = MAP.bases[s], to = warPick(s, { x: rand(-1, 1) * (WORLD.play - 1200), z: lerp(b.z, 0, rand(0.2, 1)), role, n: 0 }), p = brRear(s, to, 1300);   // behind the point that needs them, all over the map
        if (!p) continue;   // not out of thin air in front of a player
        warOrder(warSquad(s, p.x, p.z, SQ_N, role), to);
      }
    }
  }
}

// ---- drawing: figures for the squads far away, a truck for a squad on the road ----
function warMeshes() {
  if (WAR.imp) { WAR.imp.count = 0; WAR.truck.count = 0; return; }
  const parts = [];
  const box = (w, h, d, y) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, y, 0); return g.toNonIndexed(); };
  parts.push(box(0.46, 0.62, 0.28, 1.08), box(0.4, 0.78, 0.24, 0.39), box(0.42, 0.14, 0.3, 1.45));
  const hd = new THREE.SphereGeometry(0.13, 6, 4); hd.translate(0, 1.6, 0); parts.push(hd.toNonIndexed());
  const g = THREE.BufferGeometryUtils.mergeBufferGeometries(parts);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  WAR.imp = new THREE.InstancedMesh(g, mat, WAR_FIG); WAR.imp.frustumCulled = false; WAR.imp.receiveShadow = true;
  WAR.col = { sov: new THREE.Color(0x5e5f3e).convertSRGBToLinear(), muj: new THREE.Color(0x6e5a44).convertSRGBToLinear() };
  WAR.imp.setColorAt(0, WAR.col.sov); WAR.imp.count = 0; scene.add(WAR.imp);
  const tg = THREE.BufferGeometryUtils.mergeBufferGeometries([box(2.4, 1.3, 2.2, 1.35), box(2.4, 2.1, 4.4, 1.75)].map((x, i) => { if (i) x.translate(0, 0, 2.6); return x; }));
  WAR.truck = new THREE.InstancedMesh(tg, mat, 300); WAR.truck.frustumCulled = false; WAR.truck.castShadow = false; WAR.truck.setColorAt(0, WAR.col.sov); WAR.truck.count = 0; scene.add(WAR.truck);
}
// near figures: the real models (the plain ones made for a distance) as one mesh with the colours in its vertices. A missile
// camera, a jet or field glasses can come close to squads that are not soldiers yet
function warModel(m, dz) {
  const l = LODS.length && LODS[LODS.length - 1].root === (m.body || m.root) || LODS.length && m.root.getObjectById(LODS[LODS.length - 1].root.id) ? LODS.pop() : null, L = [], gs = [];
  if (l) L.push(...l.F); else m.root.traverse(o => { if (o.isMesh && !Array.isArray(o.material)) L.push(o); });
  m.root.updateMatrixWorld(true);
  for (const o of L) {
    const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld), n = g.attributes.position.count;
    if (!o.material.vertexColors || !g.attributes.color) { const c = farColor(o.material), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); gs.push(g);
  }
  const G = THREE.BufferGeometryUtils.mergeBufferGeometries(gs); G.translate(0, 0, dz); return G;
}
function warNearMeshes() {
  if (WAR.near) return;
  const mk = (g, n) => { const m = new THREE.InstancedMesh(g, FARM, n); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; scene.add(m); return m; };
  WAR.near = [mk(warModel(buildSoldier('sov', 'ak'), 0), 150), mk(warModel(buildSoldier('muj', 'ak'), 0), 150), mk(warModel(VSPEC.zil.build(), 1.9), 40), mk(warModel(VSPEC.m35.build(), 1.9), 40)];
}
const _wO = new THREE.Object3D();
function warFrame(dt) {
  const m = WAR.imp; if (!m) return; warNearMeshes(); const N = WAR.near, nk = [0, 0, 0, 0], zm = (Math.tan(camera.fov * Math.PI / 360) / 0.7) ** 2;
  if (!WAR.on || (GAME.state !== 'play' && GAME.state !== 'pause' && GAME.state !== 'respawn' && GAME.state !== 'end')) { m.count = 0; WAR.truck.count = 0; for (const o of N) o.count = 0; return; }
  let k = 0, kt = 0; const cam = camera.position, t = GAME.t, kl = Math.min(1, dt * 3);
  for (const q of WAR.sq) {
    if (q.n <= 0) continue;
    q.rx += (q.x - q.rx) * kl; q.rz += (q.z - q.rz) * kl;   // smooth between the half-second steps
    const dx = q.rx - cam.x, dz = q.rz - cam.z, d2 = dx * dx + dz * dz; if (d2 > 4200 * 4200) continue;
    if (q.real && !(MP.client && d2 > 2900 * 2900)) continue;   // real soldiers draw themselves (a guest gets only those within 3 km)
    if (q.truck && q.mv) {
      if (kt >= 300) continue;
      _wO.position.set(q.rx, heightAt(q.rx, q.rz), q.rz); _wO.rotation.set(0, q.yaw, 0); _wO.scale.set(1, 1, 1); _wO.updateMatrix();
      const tk = q.side === 'muj' ? 3 : 2; if (d2 * zm < 400 * 400 && nk[tk] < 40) { N[tk].setMatrixAt(nk[tk]++, _wO.matrix); continue; }
      WAR.truck.setMatrixAt(kt, _wO.matrix); WAR.truck.setColorAt(kt++, WAR.col[q.side]); continue;
    }
    const line = q.fight > 0 || !q.mv, s = q.side === 'sov' ? 0 : 1, near = d2 * zm < 170 * 170;
    for (let i = 0; i < q.n && k < WAR_FIG; i++) {
      const { x, z } = warPose(q, i, _wq);
      _wO.position.set(x, heightAt(x, z) + (q.mv ? Math.abs(Math.sin(t * 6 + i)) * 0.08 : 0), z); _wO.rotation.set(0, q.yaw, 0);
      _wO.scale.set(1, line && q.fight > 0 && i % 3 ? 0.62 : 1, 1); _wO.updateMatrix();
      if (near && nk[s] < 150) { N[s].setMatrixAt(nk[s]++, _wO.matrix); continue; }
      m.setMatrixAt(k, _wO.matrix); m.setColorAt(k++, WAR.col[q.side]);
    }
  }
  for (let i = 0; i < 4; i++) { N[i].count = nk[i]; if (nk[i]) N[i].instanceMatrix.needsUpdate = true; }
  m.count = k; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  WAR.truck.count = kt; WAR.truck.instanceMatrix.needsUpdate = true; if (WAR.truck.instanceColor) WAR.truck.instanceColor.needsUpdate = true;
}
// the squads on the map: ours always, theirs where someone of ours sees them
function warDrawMap(x, P, scale, R, big) {
  if (!WAR.on) return;
  const seen = PL.side === 'sov' ? 1 : 2;
  for (const q of WAR.sq) {
    if (q.real || q.n <= 0) continue;
    const fr = q.side === PL.side; if (!fr && !(q.sp & seen) && !(q.seenT > GAME.t)) continue;
    const px = (q.rx - P.x) * scale, pz = (q.rz - P.z) * scale; if (!big && px * px + pz * pz > R * R) continue;
    x.fillStyle = fr ? 'rgba(127,178,224,0.9)' : 'rgba(224,90,69,0.9)';
    const r = big ? 2.5 + q.n * 0.15 : 3, h = r * 1.25; x.beginPath();   // stormers a triangle, garrisons a square, scouts a diamond, the line a dot
    if (!fr || q.role === 'push' || !q.role) x.arc(px, pz, r, 0, 7); else if (q.role === 'storm') { x.moveTo(px, pz - h * 1.15); x.lineTo(px + h, pz + h * 0.8); x.lineTo(px - h, pz + h * 0.8); } else if (q.role === 'hold') x.rect(px - r, pz - r, r * 2, r * 2); else { x.moveTo(px, pz - h * 1.2); x.lineTo(px + h, pz); x.lineTo(px, pz + h * 1.2); x.lineTo(px - h, pz); }
    x.fill();
    if (q.fight > 0) { x.strokeStyle = 'rgba(255,210,90,0.8)'; x.lineWidth = 1; x.beginPath(); x.arc(px, pz, r + 2, 0, 7); x.stroke(); }
  }
}
// ---- the network: the host sends the spots, the guest draws them ----
function warPack() {
  const a = [];
  for (const q of WAR.sq) if (q.n > 0) a.push(q.id, q.side === 'sov' ? 0 : 1, Math.round(q.x), Math.round(q.z), q.n, q.real ? 1 : 0, q.sp, q.mv ? 1 : 0, q.fight > 0 ? 1 : 0, Math.round(q.yaw * 100), q.truck ? 1 : q.ex ? 2 : 0, BR_ROLES.indexOf(q.role));
  return a;
}
function warUnpack(a) {
  if (!WAR.on || !a) return;
  const old = new Map(WAR.sq.map(q => [q.id, q])), list = [];
  for (let i = 0; i + 11 < a.length; i += 12) {
    let q = old.get(a[i]);
    if (!q) q = { id: a[i], rx: a[i + 2], rz: a[i + 3], men: [], w: [] };
    q.side = a[i + 1] ? 'muj' : 'sov'; q.x = a[i + 2]; q.z = a[i + 3]; q.n = a[i + 4]; q.real = !!a[i + 5]; q.sp = a[i + 6]; q.mv = a[i + 7]; q.fight = a[i + 8]; q.yaw = a[i + 9] / 100; q.truck = a[i + 10] === 1; q.ex = a[i + 10] === 2; q.role = BR_ROLES[a[i + 11]];
    list.push(q);
  }
  WAR.sq = list;
}

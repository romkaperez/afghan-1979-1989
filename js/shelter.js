'use strict';
// ======================= THE SOLDIERS HIDE FROM THE DUST =======================
// When radioactive dust is about to come down (or has), the men near it run to the closest dugout and as deep into it as there is
// room; without one close by they dig their own, then work their way down to the third level, where no dust gets. They come out
// when the dust has thinned. The way through rooms, corridors and stairs goes from opening to opening (every pit is a rectangle).
const SH = { t: 0, key: '', comps: [], links: new Map(), jobs: [], side: null, near: 140, per: 5, inK: 0.2, outK: 0.12, max: 340, said: null };
const shPit = p => !p.pool && (p.room || p.pas || p.out || p.d0 !== p.d1);
const shFit = u => u.kind === 'man' && u.alive && u.ai && !u.isPlayer && !u.player && !u.remote && !u.mirror && !u.inVeh && !u.chute && !u.passenger && !u.evac && !u.post && !u.swim && !u.cw;
// how bad it is, or will be in a moment, at a place in the open
function shRisk(x, z) {
  const K = foK(); let k = 0; if (!K || !K.dust) return 0;
  for (const q of K.dust) { const d2 = ((x - q.x) ** 2 + (z - q.z) ** 2) / foR(q) ** 2; if (d2 < 1) k = Math.max(k, (q.a < 15 ? 1 : foS(q)) * (1 - d2 * d2)); } return k;
}
// whose dugout it is
const _shBuild = digBuild;
digBuild = function (...a) { const D = _shBuild(...a); if (D && D.pits && D.sd === undefined) { D.sd = SH.side || (a[5] ? null : PL.side); D.bot = !!SH.side; } return D; };
const _shSap = sapDone; sapDone = function (w, it) { SH.side = w.side; try { _shSap(w, it); } finally { SH.side = null; } };

// ---- the map of what is dug ----
function shLinks(p) {   // the openings out of a pit into the next ones
  let L = SH.links.get(p); if (L) return L; const M = new Map();
  for (const [u, v, l] of [[1, 0, p.hw], [-1, 0, p.hw], [0, 1, p.hl], [0, -1, p.hl]]) for (let t = -l + 0.08; t < l; t += 0.15) {
    const at = e => { const U = u ? u * (p.hl + e) : t, V = v ? v * (p.hw + e) : t; return [p.cx + p.ax * U - p.az * V, p.cz + p.az * U + p.ax * V]; }, [x, z] = at(0.06), a = PIT.hash.get(pitKey(x, z)); if (!a) continue;
    for (const o of a) if (o !== p && shPit(o) && pitIn(o, x, z)) { const [ix, iz] = at(-0.06); if (Math.abs(pitDepth(p, ix, iz) - pitDepth(o, x, z)) > 0.5) continue; const m = M.get(o) || { n: 0, x: 0, z: 0 }; m.n++; m.x += ix; m.z += iz; M.set(o, m); }
  }
  L = [...M].map(([q, m]) => ({ q, x: m.x / m.n, z: m.z / m.n })); SH.links.set(p, L); return L;
}
function shMap() {
  const key = PIT.list.length + '/' + (DIG.list.length ? DIG.list[0].x + ',' + DIG.list[DIG.list.length - 1].x : ''); if (key === SH.key) return SH.comps;
  SH.key = key; SH.links.clear(); const seen = new Set(), old = SH.comps; SH.comps = [];
  for (const e of PIT.list) if (shPit(e) && !e.cov && e.d0 !== e.d1 && !seen.has(e)) {
    const C = { pits: [], ways: [], rooms: [], sd: null, bot: true, D: e.D, work: 0, dead: false }, row = [e]; seen.add(e);
    for (const p of row) {
      C.pits.push(p); if (p.D.sd) C.sd = C.sd || p.D.sd; if (!p.D.bot) C.bot = false;
      if (!p.cov && p.d0 !== p.d1) { const s = p.d0 < p.d1 ? -1 : 1; C.ways.push({ p, x: p.cx + p.ax * s * (p.hl + 0.8), z: p.cz + p.az * s * (p.hl + 0.8) }); }
      if (p.room) C.rooms.push({ p, n: 0, lf: tnDeep(true, () => foLevel({ x: p.cx, y: heightAt(p.cx, p.cz), z: p.cz })), fl: Math.round(p.d0 / PIT_DEPTH.dug), get lv() { return afFin() ? this.fl : this.lf; } });
      for (const l of shLinks(p)) if (!seen.has(l.q)) { seen.add(l.q); row.push(l.q); }
    }
    const o = old.find(q => q.D === C.D); if (o) { C.work = o.work; C.dead = o.dead; } if (C.rooms.length) SH.comps.push(C);
  }
  return SH.comps;
}
function shRoute(a, b) {   // the openings to go through from pit a to pit b
  if (a === b) return []; const from = new Map([[a, null]]), row = [a];
  for (const p of row) for (const l of shLinks(p)) if (!from.has(l.q)) { from.set(l.q, { p, l }); if (l.q === b) { const W = []; for (let q = b; q !== a;) { const f = from.get(q); W.unshift([f.l.x, f.l.z]); q = f.p; } return W; } row.push(l.q); }
  return null;
}
const shIn = u => PIT.list.find(p => shPit(p) && pitIn(p, u.pos.x, u.pos.z) && (p.room || p.pas || p.out || p.d0 !== p.d1)) || null;
function shSpot(R) { const i = R.n % SH.per, [a, b] = [[-1, -0.95], [1, -0.95], [-1, 0.95], [1, 0.95], [0, 0.95]][i], p = R.p; return [p.cx + p.ax * a - p.az * b, p.cz + p.az * a + p.ax * b]; }

// ---- choosing a shelter, once a second for each man ----
function shPick(u) {
  let best = null, bs = 1e9; for (const C of shMap()) {
    if (C.sd && C.sd !== u.side) continue; let w = null, wd = SH.near; for (const e of C.ways) { const d = Math.hypot(e.x - u.pos.x, e.z - u.pos.z); if (d < wd) { wd = d; w = e; } } if (!w) continue;
    for (const R of C.rooms) if (R.n < SH.per) { const s = wd - R.lv * 12; if (s < bs) { bs = s; best = { C, R, w }; } }
  }
  return best;
}
function shJoin(u, b) {
  const W = shRoute(b.w.p, b.R.p); if (!W) return false; const sp = shSpot(b.R); b.R.n++; b.C.sd = b.C.sd || u.side; shHold(u);
  Object.assign(u.ai.sh, { st: 'go', R: b.R.p, job: null, mouth: [b.w.x, b.w.z], way: [...W, sp], i: 0, t0: GAME.t }); return true;
}
function shHold(u) { const A = u.ai; if (A.sap) sapDrop(u); if (!A.sh) { A.sh = { mode: A.mode, goal: A.goal, home: A.home && A.home.clone(), stand: A.stand }; } }
function shFree(u) {
  const A = u.ai, s = A.sh; if (!s) return; A.sh = null; if (u.m.sapSh) u.m.sapSh.visible = false; u.m.gun.visible = true; u.m.body.rotation.x = 0;
  A.mode = s.mode; A.goal = s.goal; A.stand = s.stand; A.home = s.home || u.pos.clone(); A.t = 0;
}
function shThink() {
  const K = foK(), men = UNITS.filter(shFit), any = K && (K.dust && K.dust.length || afOn() || afFin()); if (!any && !men.some(u => u.ai.sh)) { SH.jobs.length = 0; return; }
  const L = shMap(); for (const C of L) for (const R of C.rooms) R.n = 0;
  const at = new Map(); for (const C of L) for (const R of C.rooms) at.set(R.p, { C, R });
  for (const j of SH.jobs) j.men = 0;
  for (const u of men) { const s = u.ai.sh; if (!s) continue; if (s.R && s.st !== 'out') { const h = at.get(s.R); if (h) h.R.n++; else if (!s.job) shFree(u); } if (s.job) s.job.men++; }
  SH.jobs = SH.jobs.filter(j => !j.done && GAME.t - j.t0 < 90);
  for (const u of men) {
    const s = u.ai.sh, k = afRisk(u) ?? shRisk(u.pos.x, u.pos.z);
    if (s && s.job && !SH.jobs.includes(s.job)) { s.job = null; s.st = ''; }
    if (s && k < SH.outK) { if (s.st === 'go' || s.st === 'dig' || !s.st) shFree(u); else if (s.st !== 'out') shLeave(u); continue; }
    if (s && (s.st === 'in' || s.st === 'out')) { if (s.st === 'out' && k > SH.inK) { const h = shIn(u) && shBetter(u, at, 0); if (!h) shFree(u); } continue; }
    if (s && s.st === 'sit') { const h = at.get(s.R); if (h && h.R.lv < afDeep()) shBetter(u, at, h.R.lv); continue; }
    if (s && s.st === 'go') { if (GAME.t - s.t0 > 60) shFree(u); continue; }
    if (k < SH.inK && !s) continue; if (s && s.st === 'dig') { const b = shPick(u); if (b && Math.hypot(b.w.x - u.pos.x, b.w.z - u.pos.z) < 60) shJoin(u, b); continue; }
    const b = shPick(u); if (b && shJoin(u, b)) { shSay(u); continue; }
    const j = shJob(u); if (j) { shHold(u); Object.assign(u.ai.sh, { st: 'dig', job: j, R: null, side: j.men % 2 ? 1 : -1 }); j.men++; shSay(u); } else if (s) shFree(u);
  }
  for (const C of L) shDeeper(C, men);
}
function shSay(u) { const K = foK(), q = K && K.dust && K.dust[K.dust.length - 1]; if (q && SH.said !== q && u.side === PL.side && camera.position.distanceToSquared(u.pos) < 200 * 200) { SH.said = q; HUD.radio(tr('shGo')); } }
function shBetter(u, at, lv) {   // a deeper room has come free
  const here = shIn(u); if (!here) return false; let C = null; for (const q of SH.comps) if (q.pits.includes(here)) C = q; if (!C) return false;
  const R = C.rooms.filter(r => r.n < SH.per && r.lv > lv).sort((a, b) => b.lv - a.lv)[0]; if (!R) return false; const W = shRoute(here, R.p); if (!W) return false;
  const o = at.get(u.ai.sh.R); if (o && u.ai.sh.st === 'sit') o.R.n--; const sp = shSpot(R); R.n++; Object.assign(u.ai.sh, { st: 'in', R: R.p, way: [...W, sp], i: 0 }); return true;
}
function shLeave(u) {
  const here = shIn(u); let C = null; for (const q of SH.comps) if (here && q.pits.includes(here)) C = q; if (!C) { shFree(u); return; }
  let best = null; for (const w of C.ways) { const W = shRoute(here, w.p); if (W && (!best || W.length < best.length)) best = [...W, [w.x, w.z]]; } if (!best) { shFree(u); return; }
  Object.assign(u.ai.sh, { st: 'out', way: best, i: 0 });
}
// ---- digging: a dugout of their own, then deeper ----
function shJob(u) {
  const j = SH.jobs.find(j => j.side === u.side && j.men < 4 && Math.hypot(j.x - u.pos.x, j.z - u.pos.z) < 70); if (j) return j;
  if (DIG.list.length > SH.max || SH.jobs.length > 11 || (u.shNo || 0) > GAME.t) return null;
  for (let t = 0; t < 8; t++) {
    const a = rand(0, 6.283), r = rand(8, 38), x = u.pos.x + Math.cos(a) * r, z = u.pos.z + Math.sin(a) * r, yaw = Math.floor(rand(0, 4)) * Math.PI / 2; if (!sapSpotOk('dug', x, z, yaw) || SH.jobs.some(j => Math.hypot(j.x - x, j.z - z) < 14)) continue;
    const n = { type: 1, x, z, yaw, side: u.side, p: 0, men: 0, items: [], t0: GAME.t }; SH.jobs.push(n); return n;
  }
  u.shNo = GAME.t + 5; return null;
}
function shDeeper(C, men) {
  if (C.dead || !C.bot || DIG.list.length > SH.max + 30) return; const top = Math.max(...C.rooms.map(r => r.lv)); if (top >= afDeep()) return;
  const w = men.filter(u => u.ai.sh && u.ai.sh.st === 'sit' && C.rooms.some(r => r.p === u.ai.sh.R)); if (!w.length) return;
  const m = w[0]; if (AU.ctx && camera.position.distanceToSquared(m.pos) < 30 * 30) burst(AU.master, anow(), 'lowpass', 520, 1, 0.08, 0.2); if ((C.work += Math.min(2, w.length) * (afFin() ? 2 : 1)) < 9) return; C.work = 0;
  const go = (p, what, dx, dz) => { SH.side = w[0].side; try { return !tnDig(p, what, V3(p.cx, 0, p.cz), dx, dz); } finally { SH.side = null; } };
  for (const p of C.pits) if (p.pas && p.d1 > p.d0 && shLinks(p).length < 2 && go(p, 'room', p.ax, p.az)) return;   // stairs that lead nowhere yet
  for (const r of C.rooms.slice().sort((a, b) => b.p.d0 - a.p.d0)) for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (go(r.p, 'down', dx, dz)) return;
  C.dead = true;
}

// ---- what a hiding man does, every frame ----
const _shMan = updateMan;
updateMan = function (u, dt) {
  const A = u.ai, s = A && A.sh; if (!s) return _shMan(u, dt);
  if (!shFit(u)) { if (u.alive) shFree(u); else A.sh = null; return _shMan(u, dt); }
  if (A.sap) sapDrop(u); if (u.kb) return _shMan(u, dt);   // knocked down
  if (A.mode !== 'hold') { s.mode = A.mode; s.goal = A.goal; }   // an order that came meanwhile is carried out afterwards
  A.mode = 'hold'; const near = camera.position.distanceToSquared(u.pos) < 260 * 260;
  if (s.st === 'go' || s.st === 'dig') {
    const j = s.job, fx = j ? -Math.sin(j.yaw) : 0, fz = j ? -Math.cos(j.yaw) : 0, x = j ? j.x - fx * 4.9 - fz * 0.55 * s.side : s.mouth[0], z = j ? j.z - fz * 4.9 + fx * 0.55 * s.side : s.mouth[1], d = Math.hypot(x - u.pos.x, z - u.pos.z);
    if (d > (j ? 1.7 : 1.3)) { const T = A.target, t = A.t; A.home = V3(u.pos.x, 0, u.pos.z); A.target = null; A.t = 1; _shMan(u, dt); A.target = T; A.t = t; walkTo(u, x, z, 4.2, dt); u.yaw = angLerp(u.yaw, u.moveYaw || u.yaw, Math.min(1, dt * 6)); shDraw(u, dt, near); return; }
    if (!j) { s.st = 'in'; s.i = 0; return shDraw(u, dt, near); }
    sapStep(u, x, z, 1.2, dt); u.root.position.copy(u.pos); u.spd = 0; if (near) animSoldier(u.m, dt, 0, false, 0, false, false, false); sapDig(u, { digs: j, w: j, get ph() { return s.ph || 0; }, set ph(v) { s.ph = v; }, get sn() { return s.sn || 0; }, set sn(v) { s.sn = v; } }, dt, near); u.root.rotation.y = u.yaw;
    if (j.p >= DIG_NEED.dug && !j.done) { j.done = true; if (sapSpotOk('dug', j.x, j.z, j.yaw)) { SH.side = j.side; try { digBuild(1, j.x, 0, j.z, j.yaw); digBuild(2, j.x + fx * 1.2, groundH(j.x, j.z) - PIT_DEPTH.dug + 0.01, j.z + fz * 1.2, 0); } finally { SH.side = null; } } SH.t = 0; }
    return;
  }
  if (u.m.sapSh && u.m.sapSh.visible) { u.m.sapSh.visible = false; u.m.gun.visible = true; }
  if (s.st === 'in' || s.st === 'out') {
    const P = s.way[s.i]; u.spd = 0; u.hitT = (u.hitT ?? 99) + dt; u.crouch = false; tnDeep(tnUnder(u.pos), () => { if (!P || sapStep(u, P[0], P[1], s.st === 'in' ? 3 : 2.4, dt)) s.i++; });
    if (s.i >= s.way.length) { if (s.st === 'out') { A.home = u.pos.clone(); shFree(u); } else s.st = 'sit'; } return shDraw(u, dt, near);
  }
  if (s.st !== 'sit') return _shMan(u, dt);
  const x = u.pos.x, y = u.pos.y, z = u.pos.z; A.home = V3(x, 0, z); A.stand = false; if (A.target && shMate(u, A.target.pos)) A.cool = Math.max(A.cool || 0, 0.15); _shMan(u, dt); u.pos.set(x, y, z); u.spd = 0; u.root.position.copy(u.pos);   // he sits, and shoots at whoever comes in
  if (!A.target && near) { u.crouch = true; animSoldier(u.m, 0, 0, true, -0.35, false, false, false); }
};
function shMate(u, t) {   // one of his own stands in the line of fire: he waits
  const dx = t.x - u.pos.x, dz = t.z - u.pos.z, L = Math.hypot(dx, dz) || 1;
  return UNITS.some(o => { if (o === u || !o.alive || o.kind !== 'man' || o.side !== u.side || Math.abs(o.pos.y - u.pos.y) > 1.5) return false; const a = o.pos.x - u.pos.x, b = o.pos.z - u.pos.z, k = (a * dx + b * dz) / L; return k > 0 && k < L && Math.abs(a * dz - b * dx) / L < 0.45; });
}
function shDraw(u, dt, near) { u.vel.set(-Math.sin(u.moveYaw || 0) * u.spd, 0, -Math.cos(u.moveYaw || 0) * u.spd); u.root.position.copy(u.pos); u.root.rotation.y = u.yaw; if (near) animSoldier(u.m, dt, u.spd, false, 0, false, false, false); sapSmooth(u, dt); }
const _shMis = updateMission;
updateMission = function (dt) { _shMis(dt); if (MP.client || !foK() || (SH.t -= dt) > 0) return; SH.t = 1; if (MISSION.ended) return; shThink(); };
const _shClear = digClear; digClear = function () { _shClear(); SH.key = ''; SH.comps = []; SH.links.clear(); SH.jobs = []; SH.side = null; SH.said = null; };

Object.assign(NUKE_STR.ru, { shGo: 'Пыль! Всем в укрытие!', foTurn: 'Ветер меняется: пыль несёт на %' });
Object.assign(NUKE_STR.uk, { shGo: 'Пил! Усі в укриття!', foTurn: 'Вітер змінюється: пил несе на %' });
Object.assign(NUKE_STR.en, { shGo: 'Dust! Everybody into cover!', foTurn: 'The wind is changing: the dust goes %' });

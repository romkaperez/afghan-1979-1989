'use strict';
// ======================= THE BOTS EAT AND RUN OUT OF AMMUNITION =======================
// Every point has a store of rations and ammunition. The men by it eat and refill from it, and lorries of both sides bring
// more. Stop the lorries and the garrison shoots itself dry, starves and dies. The host runs all of it.
const FEED = { M: null, tr: [], tick: 0, cap: 30, next: { sov: 0, muj: 0 }, sayT: 0, tk: [] };
const FD_FOOD = 600, FD_STARVE = 200, FD_RATION = 70;   // seconds from full to hungry, from hungry to dead; what one ration gives
const fdBot = u => u.kind === 'man' && u.alive && !u.isPlayer && !u.player && !u.remote && !u.mirror && !u.inVeh && !u.passenger && !u.chute && (u.side === 'sov' || u.side === 'muj');
const fdSay = (k, name, force) => { if (!force && FEED.sayT > 0) return; FEED.sayT = 15; HUD.radio(tr(k).replace('%', name || '')); };
function fdStart(M) {
  FEED.M = M; FEED.tr.length = 0; FEED.cap = MP.client ? 100 : M.def.war ? Math.round(WAR.size * 3.5 / M.pts.length) : 30; FEED.next = { sov: 20, muj: 26 }; FEED.sayT = 0; FEED.tick = 0;
  for (const p of M.pts) { p.st = { food: p.owner ? FEED.cap * rand(0.5, 0.8) : 0, ammo: p.owner ? FEED.cap * rand(0.5, 0.8) : 0 }; p.fo = p.owner; p.fdOut = {}; }
}
// ---- where a man or a squad can take supplies from ----
function fdSrc(x, z, side, k) {
  for (const p of FEED.M.pts) if (p.owner === side && p.st[k] >= 1 && (p.x - x) ** 2 + (p.z - z) ** 2 < (p.r + 60) ** 2) return { take: n => { const g = Math.min(n, Math.floor(p.st[k])); p.st[k] -= g; return g; } };
  for (const u of FEED.tk) if (u.side === side && u.S.sup === k && (u.stock ?? SUP_STOCK) > 0 && (u.pos.x - x) ** 2 + (u.pos.z - z) ** 2 < 900) return { take: n => { u.stock = Math.max(0, (u.stock ?? SUP_STOCK) - n * 0.1); return n; } };
  const b = MAP.bases[side]; return b && (b.x - x) ** 2 + (b.z - z) ** 2 < 160 * 160 ? { take: n => n } : null;
}
function fdNearest(x, z, side, food, ammo) {   // the nearest point (or the base) that has what is missing
  let best = null, bd = 1e9; for (const p of FEED.M.pts) if (p.owner === side && !p.contested && (!food || p.st.food >= 5) && (!ammo || p.st.ammo >= 5)) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } }
  const b = MAP.bases[side]; if (b && Math.hypot(b.x - x, b.z - z) < bd) best = { x: b.x, z: b.z, r: 30 }; return best;
}
function fdMen() {
  for (const u of UNITS) {
    if (!fdBot(u)) continue; const A = u.ai || {}, q = u.squad;
    if (u.food === undefined) { u.food = q && q.food !== undefined ? clamp(q.food + rand(-8, 8), 1, 100) : rand(65, 100); u.ammo = q && q.ammo !== undefined ? clamp(q.ammo + rand(-8, 8), 1, 100) : rand(70, 100); }
    if (u.post) continue;   // the guards of an airfield are fed there
    const x = u.pos.x, z = u.pos.z; u.food = Math.max(0, u.food - 100 / FD_FOOD);
    if (u.food < 45 && !(u.eatT > 0)) { const s = fdSrc(x, z, u.side, 'food'); if (s && s.take(1)) { u.food = Math.min(100, u.food + FD_RATION); u.eatT = 5; } }
    const tube = u.weapon === 'rpg' || u.weapon === 'stinger'; if (u.ammo < 50 || tube && A.ammo < 1) { const s = fdSrc(x, z, u.side, 'ammo'); if (s && s.take(1)) { u.ammo = 100; if (tube) A.ammo = Math.max(A.ammo || 0, 3); } }
    if (u.food <= 0) { u.med = 0; u.healT = 0; u.hp -= (u.maxHp || 100) / FD_STARVE; if (u.hp <= 0) { kill(u, null, 'bullet'); continue; } }
    if (!q && A.mode !== 'follow' && !u.evac && (u.food < 20 || u.ammo < 10) && !(u.seekT > 0)) {   // back for supplies
      const p = fdNearest(x, z, u.side, u.food < 20, u.ammo < 10); u.seekT = 40; if (p) { A.mode = 'advance'; A.goal = V3(p.x + rand(-12, 12), 0, p.z + rand(-12, 12)); A.home = A.goal.clone(); A.bt = 60; }
    }
    u.seekT = (u.seekT || 0) - 1;
  }
}
function fdSquads() {   // the squads that are only a spot on the map live by the same rules
  for (const q of WAR.sq) {
    if (q.n <= 0) continue; if (q.food === undefined) { q.food = rand(65, 100); q.ammo = rand(70, 100); }
    if (q.real) { let f = 0, a = 0, n = 0; for (const u of q.men) if (u.alive && u.food !== undefined) { f += u.food; a += u.ammo; n++; } if (n) { q.food = f / n; q.ammo = a / n; } }
    else {
      q.food = Math.max(0, q.food - 100 / FD_FOOD); if (q.fight > 0) q.ammo = Math.max(0, q.ammo - 100 / 300);
      if (q.food < 45) { const s = fdSrc(q.x, q.z, q.side, 'food'), g = s ? s.take(q.n) : 0; q.food += FD_RATION * g / q.n; }
      if (q.ammo < 50) { const s = fdSrc(q.x, q.z, q.side, 'ammo'), g = s ? s.take(q.n) : 0; q.ammo = Math.min(100, q.ammo + 100 * g / q.n); }
      if (q.food <= 0) warHit(q, q.n / FD_STARVE, null);
    }
    q.seekT = (q.seekT || 0) - 1; if (q.role === 'hold' || q.seekT > 0 || q.food > 38 && q.ammo > 20) continue;   // a garrison stays where it stands, fed or not
    q.seekT = 90; const p = fdNearest(q.x, q.z, q.side, q.food <= 38, q.ammo <= 20); if (!p || Math.hypot(p.x - q.x, p.z - q.z) < 40) continue;
    q.goal = { x: p.x + rand(-15, 15), z: p.z + rand(-15, 15), h: 30 }; q.legs = []; q.hold = 0; q.legT = 0; q.legMax = 40 + Math.hypot(p.x - q.x, p.z - q.z) / 1.6; if (q.real) warOrderMen(q);
  }
}
const _fdFire = fireBullet;
fireBullet = function (o, dir, cal, sh, ...a) { if (sh && sh.ammo !== undefined && sh.kind === 'man' && !sh.isPlayer) sh.ammo = Math.max(0, sh.ammo - (cal === 'svd' || cal === 'bur' ? 2.5 : 0.3)); return _fdFire(o, dir, cal, sh, ...a); };
const _fdHit = warHit; warHit = function (q, k, from) { if (from && from.w && from.ammo <= 0) return; _fdHit(q, k, from); };   // a squad with nothing to shoot
const _fdFold = warFold;
warFold = function (q) { let f = 0, a = 0, n = 0; for (const u of q.men) if (u.alive && u.food !== undefined) { f += u.food; a += u.ammo; n++; } _fdFold(q); if (n) { q.food = f / n; q.ammo = a / n; } };
const _fdSplit = brSplit; brSplit = function (q, n) { const s = _fdSplit(q, n); s.food = q.food; s.ammo = q.ammo; return s; };
const _fdWalk = walkTo; walkTo = function (u, x, z, v, dt) { return _fdWalk(u, x, z, u.food <= 0 ? v * 0.7 : v, dt); };
const _fdMan = updateMan;
updateMan = function (u, dt) {
  if (u.alive && u.ammo <= 0 && u.ai && !u.isPlayer) u.ai.cool = Math.max(u.ai.cool || 0, 0.5);   // the magazine is empty
  _fdMan(u, dt); if (!(u.eatT > 0)) return; u.eatT -= dt; const m = u.m;
  const on = u.alive && u.eatT > 0 && !(u.ai && u.ai.target) && !u.swim && !u.inVeh; if (!on) { if (u.ai && u.ai.target) u.eatT = 0; if (m.tin) m.tin.visible = false; m.gun.visible = true; return; }
  if (!m.arms || camera.position.distanceToSquared(u.pos) > 6400) return;
  if (!m.tin) { m.tin = grp(m.arms[0].el, 0, -0.3, -0.03); part(m.tin, BOX(0.15, 0.1, 0.05), supMat('ration'), 0, 0, -0.03); }
  const b = Math.max(0, Math.sin(u.eatT * 5)); m.tin.visible = true; m.gun.visible = false; m.arms[0].sh.rotation.set(0.55, 0, 0.35); m.arms[0].el.rotation.set(1.35, 0, 0); m.arms[1].sh.rotation.set(0.5 + b * 0.55, 0, -0.35); m.arms[1].el.rotation.set(1.35 + b * 0.75, 0, 0);
};

// ---- the lorries ----
const fdSeen = (x, z, R) => { if (WAR.on) { for (const o of WAR.obs) if ((o.x - x) ** 2 + (o.z - z) ** 2 < R * R) return true; return false; } const p = PL.veh ? PL.veh.pos : PL.body ? PL.body.pos : camera.position; return (p.x - x) ** 2 + (p.z - z) ** 2 < R * R; };
function fdSend(side) {
  const M = FEED.M; let best = null, bk = '', bw = 0.7;
  for (const p of M.pts) if (p.owner === side) for (const k of ['food', 'ammo']) { const w = p.st[k] / FEED.cap; if (w < bw && !FEED.tr.some(T => T.p === p && T.k === k && !T.back)) { bw = w; best = p; bk = k; } }
  const b = MAP.bases[side]; if (!best || !b) return; const dx = b.x - best.x, dz = b.z - best.z, L = Math.hypot(dx, dz) || 1;
  if (L < 150) { best.st[bk] = FEED.cap; return; }   // right by the base
  const d = Math.min(L, M.def.war ? 2500 : 700), s = warSpot(best.x + dx / L * d, best.z + dz / L * d, 40);
  FEED.tr.push({ side, k: bk, p: best, x: s.x, z: s.z, hx: s.x, hz: s.z, u: null, t: 0, best: 1e9, bestT: 0, back: false });
}
function fdRoute(T, x, z) {
  const u = T.u, A = u.ai, e = V3(x, 0, z); A.path = []; A.pi = 0; A.go = true; A.halt = false; A.spd = 0.9; A.bt = 999; A.stuckT = 0;
  if (Math.abs(e.z - u.pos.z) > 220 && Math.abs(u.pos.x - roadX(u.pos.z)) < 160) { const rp = roadPath(u.pos.z, e.z + Math.sign(u.pos.z - e.z) * 60); for (let i = 3; i < rp.length; i += 5) A.path.push(rp[i]); } A.path.push(e);
}
function fdLost(T, i) { FEED.tr.splice(i, 1); if (T.back) return; if (T.side === PL.side) fdSay('fdLost_' + T.k, T.p.name); else if (T.u) fdSay('fdKill_' + T.k, T.p.name, true); }
function fdTrucks(dt) {
  for (let i = FEED.tr.length - 1; i >= 0; i--) {
    const T = FEED.tr[i]; let u = T.u; T.t += dt;
    if (u && (!u.alive || !UNITS.includes(u))) { fdLost(T, i); continue; }
    if (u && u.player) { u.evac = false; FEED.tr.splice(i, 1); continue; }
    if (u) { T.x = u.pos.x; T.z = u.pos.z; }
    if (!T.back && T.p.owner !== T.side) { const p = FEED.M.pts.filter(p => p.owner === T.side).sort((a, b) => Math.hypot(a.x - T.x, a.z - T.z) - Math.hypot(b.x - T.x, b.z - T.z))[0]; if (p) { T.p = p; T.best = 1e9; T.bestT = T.t; if (u) fdRoute(T, p.x, p.z); } else { T.back = true; T.bt = 0; if (u) fdRoute(T, T.hx, T.hz); } }
    const near = !WAR.on || fdSeen(T.x, T.z, u ? 1200 : 900), gx = T.back ? T.hx : T.p.x, gz = T.back ? T.hz : T.p.z, d = Math.hypot(gx - T.x, gz - T.z);
    if (T.back && (T.bt += dt) > 25 && (!u || !fdSeen(T.x, T.z, 220) || T.bt > 150)) { if (u) u.gone = true; FEED.tr.splice(i, 1); continue; }
    if (near && !u) { u = T.u = addVeh(truckOf(T.k === 'food' ? 'zilf' : 'zila', T.side), T.side, T.x, T.z, Math.atan2(T.x - gx, T.z - gz)); u.evac = true; u.crew = true; fdRoute(T, gx, gz); T.best = 1e9; T.bestT = T.t; }
    else if (!near && u) { u.gone = true; T.u = u = null; }
    if (!u) {   // a spot on the map: straight there, unless enemy squads lie across the way
      const s = Math.min(d, 11 * dt); T.x += (gx - T.x) / (d || 1) * s; T.z += (gz - T.z) / (d || 1) * s;
      if (!T.back && WAR.sq.some(q => q.side !== T.side && q.n > 2 && !(q.ammo <= 0) && Math.hypot(q.x - T.x, q.z - T.z) < 250) && Math.random() < 0.05 * dt) { fdLost(T, i); continue; }
      if (!T.back && d < 30) { fdFill(T.p, T.k); T.back = true; T.bt = 0; } continue;
    }
    if (T.back) continue; const A = u.ai;
    if (d < T.p.r * 0.6 + 12) { A.halt = true; T.wait = (T.wait || 0) + dt; if (T.wait > 25) { T.back = true; T.bt = 0; u.fed = true; fdRoute(T, T.hx, T.hz); } continue; }
    if (d < T.best - 5) { T.best = d; T.bestT = T.t; }
    else if (T.t - T.bestT > 25) {   // stuck: it turns up further along the way
      T.bestT = T.t; const q = freeSpot(T.x + (gx - T.x) / d * Math.min(60, d * 0.6), T.z + (gz - T.z) / d * Math.min(60, d * 0.6), 15); if (!evacWet(q.x, q.z)) { u.pos.set(q.x, q.y, q.z); u.speed = 0; fdRoute(T, gx, gz); T.best = d; }
    } else if (A.pi >= A.path.length) fdRoute(T, gx, gz);
  }
}
function fdFill(p, k) { p.st[k] = FEED.cap; p.fdOut[k] = false; }
const _fdBlast = warBlast;
warBlast = function (p, radius, from, dmg) {
  _fdBlast(p, radius, from, dmg); if (MP.client || !FEED.M) return;
  for (let i = FEED.tr.length - 1; i >= 0; i--) { const T = FEED.tr[i]; if (!T.u && Math.hypot(T.x - p.x, T.z - p.z) < radius * 0.8 && Math.abs(heightAt(T.x, T.z) - p.y) < radius) fdLost(T, i); }
};
const _fdMission = updateMission;
updateMission = function (dt) {
  _fdMission(dt); const M = MISSION; if (!M || M.ended || !M.pts) return; if (FEED.M !== M) fdStart(M); if (MP.client) return;
  FEED.sayT -= dt; if ((FEED.tick += dt) < 1) return; const T = FEED.tick; FEED.tick = 0;
  FEED.tk = UNITS.filter(u => u.S && u.S.sup && u.alive && Math.abs(u.speed) < 2);
  for (const p of M.pts) {
    if (p.owner !== p.fo) { if (p.owner) { p.st.food *= 0.5; p.st.ammo *= 0.5; p.fdOut = {}; } p.fo = p.owner; }   // half of the captured store is burnt
    for (const u of FEED.tk) if (!u.fed && p.owner === u.side && (u.stock ?? SUP_STOCK) > 0 && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < p.r + 15) { u.fed = true; fdFill(p, u.S.sup); if (u.side === PL.side) fdSay('fdIn_' + u.S.sup, p.name); }   // any supply lorry, called by a player or driven by him too
    if (p.owner) for (const k of ['food', 'ammo']) if (p.st[k] < 1 && !p.fdOut[k] && FEED.sayT <= 0) { p.fdOut[k] = true; fdSay((p.owner === PL.side ? 'fdOut_' : 'fdEn_') + k, p.name); }
  }
  fdMen(); if (WAR.on) fdSquads(); fdTrucks(T);
  for (const s of ['sov', 'muj']) if ((FEED.next[s] -= T) <= 0) { FEED.next[s] = M.def.war ? 25 : 60; if (FEED.tr.filter(t => t.side === s && !t.back).length < (M.def.war ? 10 : 2)) fdSend(s); }
};
function fdClear() { FEED.M = null; FEED.tr.length = 0; FEED.tk = []; }

// ---- what the player sees: two bars under every point (food, ammunition) and the lorries on the map ----
function fdBars(p) {
  if (!p.st) return ''; const b = (k, c, y) => { const v = Math.round(clamp(p.st[k] / FEED.cap, 0, 1) * 20) * 5; return `<i style="position:absolute;left:-2px;right:-2px;bottom:${y}px;height:3px;background:linear-gradient(90deg,${v > 20 ? c : '#ff5340'} ${v}%,rgba(0,0,0,.6) ${v}%)"></i>`; };
  return p.owner ? b('food', '#e0a848', -8) + b('ammo', '#c9d3b0', -13) : '';
}
function fdMap(x, P, scale, R, big) {
  if (!FEED.M) return; const L = FEED.tr.filter(T => !T.back).map(T => [T.x, T.z, T.side, T.k]); if (MP.client) for (const u of UNITS) if (u.S && u.S.sup && u.alive) L.push([u.pos.x, u.pos.z, u.side, u.S.sup]);
  for (const [wx, wz, side, k] of L) { const px = (wx - P.x) * scale, pz = (wz - P.z) * scale; if (!big && px * px + pz * pz > R * R) continue; const s = big ? 5 : 4; x.fillStyle = k === 'food' ? '#f0b850' : '#dfe6c8'; x.fillRect(px - s, pz - s, s * 2, s * 2); x.strokeStyle = side === PL.side ? '#3f8fd0' : '#e03a25'; x.lineWidth = 2.5; x.strokeRect(px - s, pz - s, s * 2, s * 2); }
  if (big) { x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(-R, R - 20, R * 2, 20); x.font = '12px sans-serif'; x.textAlign = 'center'; x.fillStyle = '#eee6d0'; x.fillText(tr('fdMap'), 0, R - 6); }
}
Object.assign(NUKE_STR.ru, { fdMap: 'Грузовики: жёлтый — еда, светлый — патроны · красная рамка — вражеские, перехвати их', fdLost_food: 'Наш грузовик с едой для точки % уничтожен', fdLost_ammo: 'Наш грузовик с патронами для точки % уничтожен', fdKill_food: 'Есть! Враг на точке % остался без еды', fdKill_ammo: 'Есть! Враг на точке % остался без патронов',
  fdIn_food: 'Точка %: еду привезли', fdIn_ammo: 'Точка %: патроны привезли', fdOut_food: 'Точка %: еда кончилась, бойцы голодают! Веди туда грузовик (Y)', fdOut_ammo: 'Точка %: патроны кончились! Веди туда грузовик (Y)', fdEn_food: 'Разведка: у врага на точке % кончилась еда', fdEn_ammo: 'Разведка: у врага на точке % кончились патроны' });
Object.assign(NUKE_STR.uk, { fdMap: 'Вантажівки: жовта — їжа, світла — набої · червона рамка — ворожі, перехопи їх', fdLost_food: 'Нашу вантажівку з їжею для точки % знищено', fdLost_ammo: 'Нашу вантажівку з набоями для точки % знищено', fdKill_food: 'Є! Ворог на точці % лишився без їжі', fdKill_ammo: 'Є! Ворог на точці % лишився без набоїв',
  fdIn_food: 'Точка %: їжу привезли', fdIn_ammo: 'Точка %: набої привезли', fdOut_food: 'Точка %: їжа скінчилась, бійці голодують! Веди туди вантажівку (Y)', fdOut_ammo: 'Точка %: набої скінчились! Веди туди вантажівку (Y)', fdEn_food: 'Розвідка: у ворога на точці % скінчилась їжа', fdEn_ammo: 'Розвідка: у ворога на точці % скінчились набої' });
Object.assign(NUKE_STR.en, { fdMap: 'Lorries: yellow — food, pale — ammunition · red frame — the enemy\'s, stop them', fdLost_food: 'Our food lorry for point % is destroyed', fdLost_ammo: 'Our ammunition lorry for point % is destroyed', fdKill_food: 'Got it! The enemy at point % gets no food', fdKill_ammo: 'Got it! The enemy at point % gets no ammunition',
  fdIn_food: 'Point %: food delivered', fdIn_ammo: 'Point %: ammunition delivered', fdOut_food: 'Point %: out of food, the men are starving! Send a truck there (Y)', fdOut_ammo: 'Point %: out of ammunition! Send a truck there (Y)', fdEn_food: 'Scouts: the enemy at point % is out of food', fdEn_ammo: 'Scouts: the enemy at point % is out of ammunition' });

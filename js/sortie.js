'use strict';
// ======================= SPECIAL MISSIONS =======================
// Two battles of their own beside the points and the tickets (def.solo): nobody comes but those the mission brings. Here: what both share, the
// buttons in the list of battles, and THE RESCUE: a helicopter is down in the mountains, its crew of three stands by the wreck, the enemy comes in
// waves. Get there, let them aboard (they run to any machine with seats that stands near, or follow you on foot) and bring them to the base.
// The second one, the storming of a house, is in storm.js. Not offered over the network.
const SO = { m: null, t: 0, solids: [], wreck: null, out: null, del: 0 };
const SO_NONE = () => ({ inf: 0, veh: [], air: [], aa: [] });
const soOn = k => !!(MISSION && MISSION.def.solo && (!k || MISSION.def.solo === k));
const SO_B = (id, solo, map, name, sov, muj) => ({ id, solo, map, own: [], tickets: { sov: 100, muj: 100 }, force: { sov: SO_NONE(), muj: SO_NONE() }, name: { sov: name, muj: name }, brief: { sov, muj } });
const SO_DEFS = [
  SO_B('rescue', 'rescue', 'gorge', { ru: '🚁 Спасение лётчика', uk: '🚁 Порятунок льотчика', en: '🚁 Save the crew' },
    { ru: 'В горах сбит Ми-24, экипаж жив и отстреливается у обломков. Враг уже идёт к ним со всех сторон. Возьми вертолёт или машину с местами, доберись первым, сядь рядом: лётчики сами побегут к тебе. Потом вези их на базу. Можно и пешком: тогда скажи им идти за тобой (E).', uk: 'У горах збито Мі-24, екіпаж живий і відстрілюється біля уламків. Ворог уже йде до них з усіх боків. Візьми вертоліт або машину з місцями, дістанься першим, сядь поруч: льотчики самі побіжать до тебе. Потім вези їх на базу. Можна й пішки: тоді скажи їм іти за тобою (E).', en: 'A Mi-24 is down in the mountains, its crew is alive and fights at the wreck. The enemy is coming from all sides. Take a helicopter or a vehicle with seats, be there first and stop near them: the crew runs to you. Then bring them to the base. On foot it works too: tell them to follow you (E).' },
    { ru: 'В ущелье сбит вертолёт с нашими друзьями-лётчиками. Они живы и отстреливаются, но шурави уже идут к обломкам. Возьми вертолёт или машину с местами, сядь рядом: лётчики сами побегут к тебе. Потом вези их на базу. Можно и пешком: тогда скажи им идти за тобой (E).', uk: 'В ущелині збито вертоліт із нашими друзями-льотчиками. Вони живі й відстрілюються, але шураві вже йдуть до уламків. Візьми вертоліт або машину з місцями, сядь поруч: льотчики самі побіжать до тебе. Потім вези їх на базу. Можна й пішки: тоді скажи їм іти за тобою (E).', en: 'A helicopter with our pilot friends is down in the gorge. They are alive and fight, but the shuravi are on their way to the wreck. Take a helicopter or a vehicle with seats and stop near them: the crew runs to you. Then bring them to the base. On foot it works too: tell them to follow you (E).' }),
  SO_B('storm', 'storm', 'city', { ru: '🚪 Зачистка дома', uk: '🚪 Зачистка будинку', en: '🚪 Storm the house' },
    { ru: 'В пятиэтажке Кабула засели враги. Зайди с тройкой бойцов и очисти все этажи. Двери квартир закрыты: выбивай их (держи E), кидай внутрь гранату (G), потом заходи. Своя авиация и артиллерия тут не помогут, в квартале живут люди. У тебя три жизни.', uk: 'У п’ятиповерхівці Кабула засіли вороги. Зайди з трійкою бійців і очисти всі поверхи. Двері квартир зачинені: вибивай їх (тримай E), кидай усередину гранату (G), потім заходь. Своя авіація й артилерія тут не допоможуть, у кварталі живуть люди. У тебе три життя.', en: 'The enemy holds a five-storey block in Kabul. Go in with three soldiers and clear every floor. The flats are shut: kick a door in (hold E), throw a grenade inside (G), then enter. No aircraft or guns can help here, people live in this quarter. You have three lives.' },
    { ru: 'Шурави засели в пятиэтажке Кабула. Зайди с тройкой бойцов и очисти все этажи. Двери квартир закрыты: выбивай их (держи E), кидай внутрь гранату (G), потом заходи. Авиация и артиллерия тут не помогут, в квартале живут наши люди. У тебя три жизни.', uk: 'Шураві засіли в п’ятиповерхівці Кабула. Зайди з трійкою бійців і очисти всі поверхи. Двері квартир зачинені: вибивай їх (тримай E), кидай усередину гранату (G), потім заходь. Авіація й артилерія тут не допоможуть, у кварталі живуть наші люди. У тебе три життя.', en: 'The shuravi hold a five-storey block in Kabul. Go in with three fighters and clear every floor. The flats are shut: kick a door in (hold E), throw a grenade inside (G), then enter. No aircraft or guns can help here, our people live in this quarter. You have three lives.' }),
];
{ const f = missionMenu; missionMenu = function (side) {
  f(side); const box = $('mList'), at = box.firstChild, h = document.createElement('div'); h.className = 'sect'; h.textContent = Lx({ ru: 'Особые задания', uk: 'Особливі завдання', en: 'Special missions' }); box.insertBefore(h, at);
  for (const d of SO_DEFS) { const b = document.createElement('button'); b.className = 'mis'; b.innerHTML = `<b>${Lx(d.name[side])}</b>${CFG.done[d.id + '_' + side] ? ' <span class="ok">✓ ' + tr('done') + '</span>' : ''}<small>${Lx(MAPS[d.map].name)} — ${Lx(d.brief[side]).split('. ')[0]}.</small>`; b.onclick = () => briefing(d); box.insertBefore(b, at); }
  { const g = document.createElement('div'); g.className = 'sect'; g.textContent = Lx({ ru: 'Бои', uk: 'Бої', en: 'Battles' }); box.insertBefore(g, at); }
}; }
const soMan = (side, x, z, w, ai, look) => { const u = addMan(side, x, z, w, ai, look); u.solo = 1; return u; };
function soTake(u) { for (const m of UNITS.slice()) if (m.inVeh === u && m !== PL.body) removeUnit(m); removeUnit(u); SO.del++; }
function soSolid(...a) { const b = solid(...a); SO.solids.push(b); hashBuildings(); return b; }
function soClear() {
  if (SO.solids.length) { for (const b of SO.solids) { const i = BLD.indexOf(b); if (i >= 0) BLD.splice(i, 1); } SO.solids = []; hashBuildings(); }
  if (SO.wreck) { scene.remove(SO.wreck); SO.wreck = null; } if (typeof hcClear === 'function') hcClear(); SO.m = null;
}
{ const f = clearWorld; clearWorld = function () { soClear(); f(); }; }
// nobody gets orders from the battle for the points
{ const f = orderUnit; orderUnit = function (u) {
  if (!soOn()) return f(u); if (u.evac || !u.ai) return; const A = u.ai; A.pt = null; if (u.kind === 'man') { A.mode = 'hold'; A.goal = null; A.home = u.pos.clone(); if (u.crew3) { A.mode = 'hold'; A.leader = null; } return; }
  if (u.kind === 'veh' && !isAir(u) && u.solo && SO.at) { A.path = [V3(SO.at.x + rand(-40, 40), 0, SO.at.z + rand(-40, 40))]; A.pi = 0; A.go = true; A.spd = 0.6; }
}; }
{ const f = updateMission; updateMission = function (dt) {
  const M = MISSION; if (!soOn()) return f(dt); M.raidT.sov = M.raidT.muj = M.bleedT = M.capT = M.aiT = M.waveT.sov = M.waveT.muj = 1e9; M.dropT = { sov: 1e9, muj: 1e9 }; M.tickets.sov = M.tickets.muj = 100; f(dt); if (M.ended || SO.m !== M) return;
  if ((SO.t -= dt) <= 0) { SO.t = 0.5; const E = other(M.side), storm = soOn('storm'); for (const u of UNITS.slice()) if (!u.solo && u.alive && !u.isPlayer && (u.side === E || storm && u !== PL.veh)) soTake(u); }   // guns, lorries and machines stand on every map: not here
  M.def.solo === 'storm' ? hcTick(dt) : rqTick(dt);
}; }
{ const f = spawnPlayerBattle; spawnPlayerBattle = function (L) {
  if (!soOn()) return f(L); const M = MISSION; if (SO.m !== M) { soClear(); SO.m = M; SO.t = 0; SO.del = 0; M.def.solo === 'storm' ? hcSetup(M) : rqSetup(M); }
  const r = f(M.def.solo === 'storm' ? Object.assign({}, L, { veh: 'foot', role: undefined }) : L); M.def.solo === 'storm' ? hcSpawned(M) : rqSpawned(M); return r;
}; }
{ const f = frontSpawn; frontSpawn = function (side) { return soOn() && SO.start ? SO.start : f(side); }; }
{ const f = battleHud; battleHud = function () { return soOn() && SO.m === MISSION ? `<span class="tk own">${MISSION.def.solo === 'storm' ? hcHud() : rqHud()}</span>` : f(); }; }
{ const f = battleObjectives; battleObjectives = function (M) { return soOn() && SO.m === M ? M.def.solo === 'storm' ? hcGoals() : rqGoals() : f(M); }; }
{ const f = battleMarker; battleMarker = function (M) { return M.def.solo && SO.m === M ? M.def.solo === 'storm' ? hcMark() : rqMark() : f(M); }; }
{ const f = endMission; endMission = function (win, ...a) { f(win, ...a); if (soOn() && GAME.state === 'end') { const t = MISSION.t, s = SO.out; $('eTitle').textContent = Lx(win ? { ru: 'ЗАДАНИЕ ВЫПОЛНЕНО', uk: 'ЗАВДАННЯ ВИКОНАНО', en: 'MISSION ACCOMPLISHED' } : { ru: 'ЗАДАНИЕ ПРОВАЛЕНО', uk: 'ЗАВДАННЯ ПРОВАЛЕНО', en: 'MISSION FAILED' }); $('eStats').textContent = `${tr('time')}: ${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')} · ${tr('kills')}: ${GAME.kills || 0}${s ? ' · ' + s : ''}`; } }; }

// ======================= THE RESCUE =======================
const RQ = { crew: [], wave: 0, wT: 0, near: false, say: {}, goT: 0, veh: false, smk: 0 };
function rqSite(side) {   // a dry shelf beside the road on the enemy's half of the gorge, with room for a helicopter near by
  const sg = side === 'sov' ? 1 : -1; let best = null, bs = -1e9;
  for (let k = 0; k < 260; k++) {
    const z = sg * rand(-60, 380), x = roadX(z) + rand(-170, 170), y = heightAt(x, z), p = V3(x, y, z); if (evacWet(x, z) || collideCircle(p.clone(), 8) || treeNear(x, z, 8) || Math.abs(x - roadX(z)) < 16 || MISSION.pts.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 70)) continue;
    let e = 0; for (let i = 0; i < 8; i++) e = Math.max(e, Math.abs(heightAt(x + Math.cos(i * 0.785) * 10, z + Math.sin(i * 0.785) * 10) - y)); const s = -Math.max(0, e - 1) * 4 + clamp((y - heightAt(roadX(z), z)) / 12, -1, 1) + rand(0, 0.5); if (s > bs) { bs = s; best = p; }
  }
  return best || roadAt(sg * 150);
}
function rqSetup(Q) {
  const side = Q.side, E = other(side), sg = side === "sov" ? 1 : -1, p = SO.at = rqSite(side), base = MAP.bases[side]; Object.assign(RQ, { crew: [], wave: 0, wT: 2, near: false, say: {}, goT: 0, veh: false, smk: 0 }); SO.out = null;
  // the wreck: on its side, burnt behind, a column of smoke seen from afar
  const m = VSPEC[side === 'sov' ? 'mi24' : 'uh1'].build(), r = m.root, hz = (m.half.z || 6) * 0.8; r.position.set(p.x, p.y + 0.15, p.z); r.rotation.set(0.07, 0, 0.42); if (m.disc) m.disc.visible = false; if (m.rotor) m.rotor.rotation.z = 0.12; r.updateMatrixWorld(true);
  { let i = 0; const c = V3(); r.traverse(o => { if (o.isMesh && o.material !== M.glass) { new THREE.Box3().setFromObject(o).getCenter(c); if (c.z > p.z + 0.5 || i++ % 4 === 0) o.material = M.burnt; } }); } scene.add(r); SO.wreck = r;
  soSolid(p.x - 1.5, p.x + 1.5, p.z - hz, p.z + hz, p.y - 1, p.y + 2, 'wall'); addFire(null, V3(p.x + 0.3, p.y + 0.9, p.z + hz * 0.6), 1.3, 1e5);
  for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.9 + (sg > 0 ? Math.PI : 0), q = freeSpot(p.x + Math.sin(a + 0.9) * 8, p.z + Math.cos(a + 0.9) * 8, 1.5), u = soMan(side, q.x, q.z, 'ak', { mode: 'hold' }, { hat: 'pilot' }); u.crew3 = i + 1; u.med = 6; RQ.crew.push(u); }
  { const u = RQ.crew[2], d = V3(0, 0, 1), q = wdFind(u, V3(u.pos.x, u.pos.y + 0.6, u.pos.z - 0.3), d); if (q) { wdAdd(u, q, {}); u.hp = 75; } }   // one of them was hurt in the fall
  const dx = base.x - p.x, dz = base.z - p.z, L = Math.hypot(dx, dz), q = freeSpot(p.x + dx / L * 330, p.z + dz / L * 330, 14); SO.start = { x: q.x, z: q.z, r: 8, to: { x: p.x, z: p.z } };
  if (CFG.diff !== 'easy') { const a = freeSpot(p.x + rand(-60, 60), p.z + sg * 380, 20), g = addVeh('m2', E, a.x, a.z, 0); g.solo = 1; }
  RQ.saved = () => RQ.crew.filter(u => u.safe).length;
}
function rqSpawned() {   // room for three in his machine; on foot a few men go with him
  const v = PL.veh || PL.ride, B = PL.body; if (v && v.S.seats) { for (const m of UNITS.slice()) { if (trFree(v) >= 3) break; if (m.inVeh === v && m.passenger && !m.crew3) { removeUnit(m); v.cargo = Math.max(0, (v.cargo || 0) - 1); } } }
  if (!v && !UNITS.some(u => u.esc && u.alive)) for (let i = 0; i < 4; i++) { const u = soMan(MISSION.side, B.pos.x + (i - 1.5) * 2.5, B.pos.z + 3, ['ak', 'pkm', 'ak', 'svd'][i], { mode: 'follow', leader: B, off: V3((i - 1.5) * 3, 0, 4) }); u.esc = 1; } else for (const u of UNITS) if (u.esc && u.alive) u.ai.leader = B;
}
// round the wreck, not into it: the corner that makes the shortest way
{ const f = walkTo; walkTo = function (u, x, z, ...r) {
  const b = (u.crew3 || u.esc) && SO.wreck && SO.solids[0]; if (b) {
    const e = 0.55, X0 = b.x0 - e, X1 = b.x1 + e, Z0 = b.z0 - e, Z1 = b.z1 + e, hit = (ax, az, bx, bz) => { let t0 = 0, t1 = 1; for (const [p, d, l, h] of [[ax, bx - ax, X0, X1], [az, bz - az, Z0, Z1]]) { if (Math.abs(d) < 1e-6) { if (p <= l || p >= h) return false; continue; } const m = (l - p) / d, n = (h - p) / d; t0 = Math.max(t0, Math.min(m, n)); t1 = Math.min(t1, Math.max(m, n)); } return t1 - t0 > 1e-3; };
    const px = u.pos.x, pz = u.pos.z; if (Math.abs(px - (X0 + X1) / 2) < 30 && Math.abs(pz - (Z0 + Z1) / 2) < 30 && hit(px, pz, x, z)) { let bd = 1e9, c = null; const g = 0.5; for (const cx of [X0 - g, X1 + g]) for (const cz of [Z0 - g, Z1 + g]) { const d0 = Math.hypot(cx - px, cz - pz), d = d0 + Math.hypot(cx - x, cz - z) + (hit(cx, cz, x, z) ? 12 : 0) + (hit(px, pz, cx, cz) ? 40 : 0) + (d0 < 0.5 ? 60 : 0); if (d < bd) { bd = d; c = [cx, cz]; } } if (c) { x = c[0]; z = c[1]; } }
  } return f(u, x, z, ...r);
}; }
const rqLeft = () => RQ.crew.filter(u => u.alive && !u.safe);
function rqSay(k, t) { if (RQ.say[k]) return; RQ.say[k] = 1; HUD.radio(Lx(t)); }
function rqWave() {
  const M = MISSION, E = other(M.side), sg = M.side === 'sov' ? 1 : -1, n = [5, 6, 6, 7, 6, 6][RQ.wave % 6], c = rqLeft()[0] || PL.body, a = (sg > 0 ? 0 : Math.PI) + rand(-1.25, 1.25), W = UNITS.filter(u => u.solo && u.alive && u.side === E && u.kind === 'man').length; if (W > 16) return; RQ.wave++;
  const d = RQ.wave === 1 ? 260 : rand(300, 380), at = freeSpot(c.pos.x + Math.sin(a) * d, c.pos.z + Math.cos(a) * d, 30), K = ['ak', 'ak', E === 'muj' ? 'bur' : 'svd', 'pkm', 'ak', RQ.wave > 2 && CFG.diff !== 'easy' ? 'stinger' : 'ak', 'rpg'];
  for (let i = 0; i < n; i++) { const q = freeSpot(at.x, at.z, 14); soMan(E, q.x, q.z, K[i % 7], { mode: 'advance', goal: V3(c.pos.x + rand(-9, 9), 0, c.pos.z + rand(-9, 9)) }); }
}
function rqBoard(v) {   // they run to the machine
  let no = 0, n = 0; for (const u of RQ.crew) {
    if (!u.alive || u.safe || u.inVeh || u.brd || Math.hypot(u.pos.x - v.pos.x, u.pos.z - v.pos.z) > 110) continue; if (trFree(v) - RQ.crew.filter(q => q.brd).length <= 0) { no = 1; continue; }
    u.brd = { v, t: 0, fol: null, L: { alive: true, pos: V3(), yaw: v.yaw } }; u.evac = true; Object.assign(u.ai, { mode: 'follow', leader: u.brd.L, off: V3(), target: null, goal: null }); trDoor(v, u.brd.L.pos); n++;
  }
  if (n) HUD.msg(Lx({ ru: 'Экипаж бежит к тебе. Стой на месте', uk: 'Екіпаж біжить до тебе. Стій на місці', en: 'The crew runs to you. Stay where you are' })); else if (no && (RQ.noT || 0) < MISSION.t) { RQ.noT = MISSION.t + 6; HUD.msg(Lx({ ru: 'Для экипажа нет мест: X — высадить десант', uk: 'Для екіпажу немає місць: X — висадити десант', en: 'No seats for the crew: X lets your troops out' })); }
}
function rqTick(dt) {
  const M = MISSION, B = PL.body, E = other(M.side), p = SO.at, base = MAP.bases[M.side]; if ((RQ.smk -= dt) <= 0) { RQ.smk = 0.28; SMOKE.add(p.x + rand(-0.6, 0.6), p.y + 1.6, p.z + 2.5, rand(0.5, 1.6), rand(3, 5), rand(-0.5, 0.5), rand(11, 16), 1.3, 11, 0x1d1a17, 0x5c564e, 0.8, 0, 0.12, -0.08); }
  M.use = q => { let b = null; for (const u of RQ.crew) if (u.alive && !u.safe && !u.inVeh && !u.brd && !(u.ai.mode === 'follow' && u.ai.leader === B)) { const d = Math.hypot(u.pos.x - q.x, u.pos.z - q.z); if (d < 3.2 && Math.abs(u.pos.y - q.y) < 2 && (!b || d < b.d)) b = { kind: 'mission', d, time: 0.35, label: Lx({ ru: 'экипаж, за мной', uk: 'екіпаж, за мною', en: 'crew, follow me' }), done: rqFollow }; } return b; };
  if ((RQ.goT -= dt) > 0) return; RQ.goT = 0.5; const live = rqLeft(), v = PL.veh || PL.ride || (EVAC.u && EVAC.u.alive ? EVAC.u : null);
  for (const u of live) { if (u.ai.leader && u.ai.mode === 'follow' && !u.brd && !u.ai.leader.alive) { u.ai.mode = 'hold'; u.ai.leader = null; u.ai.home = u.pos.clone(); } }
  if (v && v.alive && v.side === M.side && v.S.seats && trLow(v) && Math.abs(v.speed) < 3) rqBoard(v);
  for (const u of live) {   // delivered: at the base, on foot or in a machine that has stopped (or has flown home with them)
    if (!UNITS.includes(u)) { u.safe = true; continue; } const w = u.inVeh, q = w || u; if (Math.hypot(q.pos.x - base.x, q.pos.z - base.z) < 110 && (!w || trLow(w) && Math.abs(w.speed) < 4)) u.safe = true;
  }
  const L = rqLeft(), ok = RQ.saved(), dead = RQ.crew.filter(u => !u.alive && !u.safe && !dwIn(u)).length; SO.out = Lx({ ru: 'спасено', uk: 'врятовано', en: 'saved' }) + ` ${ok}/3`;
  if (!L.length && !RQ.crew.some(u => !u.alive && !u.safe && dwIn(u))) { if (ok) { HUD.radio(Lx(ok === 3 ? { ru: 'Весь экипаж дома. Отличная работа!', uk: 'Увесь екіпаж удома. Чудова робота!', en: 'The whole crew is home. Excellent work!' } : { ru: 'Вывезли не всех, но живые дома.', uk: 'Вивезли не всіх, але живі вдома.', en: 'Not all of them made it, but the living are home.' })); M.win(); } else M.fail(Lx({ ru: 'Экипаж погиб', uk: 'Екіпаж загинув', en: 'The crew is dead' })); return; }
  if (dead > (RQ.dead || 0)) HUD.radio(Lx({ ru: 'Потеряли одного из экипажа!', uk: 'Втратили одного з екіпажу!', en: 'We lost one of the crew!' })); RQ.dead = dead; if (!L.length) return;
  const aboard = L.every(u => u.inVeh); if (aboard) rqSay('go', { ru: 'Экипаж на борту. Вези их на базу!', uk: 'Екіпаж на борту. Вези їх на базу!', en: 'The crew is aboard. Take them to the base!' }); if (M.t > 8) rqSay('hold', { ru: 'Держимся у вертолёта, патронов мало. Поторопитесь!', uk: 'Тримаємось біля вертольота, набоїв мало. Поспішіть!', en: 'We hold at the helicopter, short of ammunition. Hurry!' });
  if (!aboard && (RQ.wT -= 0.5) <= 0) { RQ.wT = rand(50, 65) * (CFG.diff === 'easy' ? 1.5 : 1); rqWave(); }
  if (!RQ.veh && M.t > 150 && CFG.diff !== 'easy' && !aboard) { RQ.veh = true; const sg = M.side === 'sov' ? 1 : -1, z = clamp(p.z + sg * 420, -WORLD.play * 0.9, WORLD.play * 0.9), u = addVeh(E === 'muj' ? 'tech' : 'btr', E, roadX(z), z, sg > 0 ? 0 : Math.PI); u.solo = 1; orderUnit(u); }
  const c = L.find(u => !u.inVeh); if (c) for (const u of UNITS) if (u.solo && u.side === E && u.alive && u.kind === 'man' && u.ai.mode === 'hold' && !u.ai.target && Math.hypot(u.pos.x - c.pos.x, u.pos.z - c.pos.z) > 28) { u.ai.mode = 'advance'; u.ai.goal = V3(c.pos.x + rand(-9, 9), 0, c.pos.z + rand(-9, 9)); }
}
function rqFollow() { let i = 0; for (const u of RQ.crew) if (u.alive && !u.safe && !u.inVeh) { if (u.brd) trStay(u); Object.assign(u.ai, { mode: 'follow', leader: PL.body, off: V3((i++ - 1) * 1.8, 0, 2.5), goal: null }); } HUD.msg(Lx({ ru: 'Экипаж идёт за тобой', uk: 'Екіпаж іде за тобою', en: 'The crew follows you' })); }
const rqHud = () => `🚁 ${Lx({ ru: 'Экипаж', uk: 'Екіпаж', en: 'Crew' })} ${RQ.crew.filter(u => u.alive || u.safe).length}/3 · ${Lx({ ru: 'на борту', uk: 'на борту', en: 'aboard' })} ${RQ.crew.filter(u => u.alive && u.inVeh).length}`;
const rqGoals = () => { const L = rqLeft(), ab = L.length && L.every(u => u.inVeh); return [{ text: Lx({ ru: 'Доберись до экипажа', uk: 'Дістанься до екіпажу', en: 'Reach the crew' }), done: ab || L.some(u => u.inVeh || u.ai.mode === 'follow') }, { text: Lx({ ru: 'Забери всех живых', uk: 'Забери всіх живих', en: 'Take all the living' }), done: !!ab }, { text: Lx({ ru: 'Привези их на базу', uk: 'Привези їх на базу', en: 'Bring them to the base' }), done: false }]; };
function rqMark() {
  const L = rqLeft(), B = PL.body; if (!L.length || !B) return null; const go = L.every(u => u.inVeh || u.ai.mode === 'follow' && u.ai.leader === B && Math.hypot(u.pos.x - B.pos.x, u.pos.z - B.pos.z) < 60); if (go) { const b = MAP.bases[MISSION.side]; return V3(b.x, heightAt(b.x, b.z), b.z); }
  const c = L.find(u => !u.inVeh) || L[0]; return V3().copy(c.pos);
}
{ const f = damage; damage = function (u, amount, ...a) { return f(u, u && u.crew3 && u.solo ? amount * (a[0] === 'hmg' ? 0.12 : 1) * (PL.body && PL.body.pos.distanceTo(u.pos) < 200 ? 0.3 : 0.12) : u && u.esc && u.solo ? amount * 0.45 : amount, ...a); }; }   // behind the wreck, in armoured vests: they hold out until help is near; the squad is seasoned too

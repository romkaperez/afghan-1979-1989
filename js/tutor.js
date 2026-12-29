'use strict';
// ======================= THE TRAINING GROUND =======================
// A quiet battle without an enemy: a panel says what to press, a marker shows where to go. Look, walk, run, crouch, crawl, jump, shoot at
// boards, reload, a grenade, a bandage, then a BMP-1: drive, shoot, change the shell, get out and take a point. Each step waits until it is
// done; Enter (or a tap on the panel) skips it. It is never offered over the network.
const TUT = { i: 0, s: {}, t: 0, h: '', goal: null, A: null, boards: [], prev: null, x: 0, z: 0, v: 0, end: 0, dir: V3(), dir0: V3(), pos0: V3() };
const TUT_NONE = () => ({ inf: 0, veh: [], air: [], aa: [] });
const TUT_NAME = { ru: '🎯 Обучение', uk: '🎯 Навчання', en: '🎯 Training' }, TUT_BRIEF = { ru: 'Учебный полигон. Врага здесь нет, делай всё не спеша.', uk: 'Навчальний полігон. Ворога тут немає, роби все не поспішаючи.', en: 'The training ground. There is no enemy here, take your time.' };
const TUT_DEF = { id: 'tutor', tut: true, map: 'valley', own: [], tickets: { sov: 100, muj: 100 }, force: { sov: TUT_NONE(), muj: TUT_NONE() }, name: { sov: TUT_NAME, muj: TUT_NAME }, brief: { sov: TUT_BRIEF, muj: TUT_BRIEF } };
const tutOn = () => !!(MISSION && MISSION.def.tut);
const TUT_K = { move: [{ ru: 'W A S D', uk: 'W A S D', en: 'W A S D' }, { ru: 'левый стик', uk: 'лівий стік', en: 'the left stick' }], look: [{ ru: 'мышь', uk: 'миша', en: 'the mouse' }, { ru: 'палец по правой половине экрана', uk: 'палець по правій половині екрана', en: 'a finger on the right half of the screen' }],
  run: [{ ru: 'Shift + W', uk: 'Shift + W', en: 'Shift + W' }, { ru: 'стик вперёд до упора', uk: 'стік уперед до упору', en: 'the stick all the way forward' }], L: [{ ru: 'левая кнопка мыши', uk: 'ліва кнопка миші', en: 'the left mouse button' }], R: [{ ru: 'правая кнопка мыши', uk: 'права кнопка миші', en: 'the right mouse button' }], Space: [{ ru: 'Пробел', uk: 'Пробіл', en: 'Space' }] };
function tutKey(k) {   // the key, or what the button is called on a phone
  const K = TUT_K[k], ph = typeof TCH !== 'undefined' && TCH.on; if (ph) { if (K && K[1]) return Lx(K[1]); for (const m of [PL.veh ? 'ground' : 'foot']) { const b = TCH_B[m].find(q => q[1] === k); if (b) return '«' + Lx(TCH_T[b[0]]) + '»'; } }
  return K ? Lx(K[0]) : k.replace('Key', '').replace('Digit', '');
}
const tutFlat = (x, z, y) => Math.abs(heightAt(x, z) - y) + (waterAt(x, z) > heightAt(x, z) - 0.4 ? 40 : 0) + (collideCircle(V3(x, heightAt(x, z), z), 2) ? 6 : 0);
function tutPlace() {   // where the course lies: from the start to a point, the range to one side of it
  let best = null, bs = 1e9; const sees = (a, b) => { const o = V3(a.x, heightAt(a.x, a.z) + 1.6, a.z), d = V3(b.x, heightAt(b.x, b.z) + 1.2, b.z).sub(o), L = d.length(); return !castRay(o, d.normalize(), L - 2, null); };
  for (const p of MISSION.pts) for (let i = 0; i < 24; i++) for (const s of [-1, 1]) {
    const a = i / 24 * 6.283, f = { x: Math.cos(a), z: Math.sin(a) }, r = { x: -f.z * s, z: f.x * s }, D = p.r + 105, at = (u, w) => ({ x: p.x - f.x * (D - u) + r.x * w, z: p.z - f.z * (D - u) + r.z * w });
    const A = at(42, 0), y = heightAt(A.x, A.z); if (Math.abs(A.x) > WORLD.play * 0.9 || Math.abs(A.z) > WORLD.play * 0.9) continue; let c = 0;
    for (const [u, w, k] of [[0, 0, 1], [15, 0, 1], [30, 0, 1], [70, 0, 0.6], [100, 0, 0.4], [42, 15, 1], [42, 27, 1.2], [37, 27, 1], [47, 27, 1], [42, 80, 0.5], [42, 150, 0.4], [42, -12, 1.5], [70, -15, 0.7]]) { const q = at(u, w); c += tutFlat(q.x, q.z, y) * k; }
    if (c >= bs) continue; if (![at(37, 27), at(42, 27), at(47, 27)].every(q => sees(A, q)) || !sees(at(42, -9), at(42, 150))) c += 45; if (c < bs) { bs = c; best = { p, f, r, at, A, score: c }; }
  }
  return best;
}
function tutBoard(x, z, yaw) {
  const g = new THREE.Group(), w = smat(0x6d5a3c, 0.95), t = smat(0x4c5a35, 0.95), o = smat(0xe8e2d0, 0.95); part(g, BOX(0.5, 0.95, 0.03), t, 0, 0.95, 0); part(g, new THREE.CylinderGeometry(0.15, 0.15, 0.03, 18), t, 0, 1.56, 0, Math.PI / 2); part(g, new THREE.CylinderGeometry(0.13, 0.13, 0.034, 18), o, 0, 1.05, 0, Math.PI / 2); part(g, new THREE.CylinderGeometry(0.06, 0.06, 0.038, 14), smat(0xb03020, 0.9), 0, 1.05, 0, Math.PI / 2); for (const s of [-1, 1]) part(g, BOX(0.05, 2, 0.05), w, s * 0.18, 0.05, 0.05);
  g.position.set(x, heightAt(x, z) + 0.6, z); g.rotation.y = yaw; g.traverse(q => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); scene.add(g); return { g, x, z, y: g.position.y, hit: false, fall: 0 };
}
function tutClear() { for (const b of TUT.boards) scene.remove(b.g); TUT.boards = []; TUT.A = null; TUT.goal = null; tutBox.style.display = 'none'; }
const tutV = q => V3(q.x, heightAt(q.x, q.z), q.z);
const tutUnit = (k, type, side, q, yaw) => { let u = TUT[k]; if (u && u.alive && UNITS.includes(u)) return u; u = TUT[k] = addVeh(type, side, q.x, q.z, yaw); u.crew = false; return u; };
function tutBmp() { const C = TUT.A, q = C.at(42, -9); return tutUnit('bmp', 'bmp', 'sov', q, Math.atan2(-C.r.x, -C.r.z)); }
function tutTarget() { const C = TUT.A, q = C.at(42, 150), u = tutUnit('tgt', 'm113', 'muj', q, Math.atan2(-C.f.x, -C.f.z)); return u; }
function tutWound() {
  const B = PL.body, y = PL.yaw, d = V3(-Math.cos(y), 0, Math.sin(y)), at = V3(B.pos.x - d.x * 0.3, B.pos.y + 1.25, B.pos.z - d.z * 0.3), q = wdFind(B, at, d); if (!q) return; B.hp = Math.min(B.hp, 70); wdAdd(B, q, {});
  for (const k in B.wdB || {}) { wdOff(B.wdB[k]); delete B.wdB[k]; } B.kon = 0; WD.rev++; if (PL.bandage < 2) PL.bandage = 2; SND.hurt();
}
// ---- the steps: what is said, what begins it, when it is done, where the marker stands ----
const TUT_S = [
  { t: { ru: 'Осмотрись вокруг: {look}.', uk: 'Озирнись довкола: {look}.', en: 'Look around: {look}.' }, on: s => { s.a = 0; s.y = PL.yaw; s.p = PL.pitch; }, ok: s => { s.a += Math.abs(Math.atan2(Math.sin(PL.yaw - s.y), Math.cos(PL.yaw - s.y))) + Math.abs(PL.pitch - s.p); s.y = PL.yaw; s.p = PL.pitch; return s.a > 1.5; } },
  { t: { ru: 'Дойди до метки: {move}.', uk: 'Дійди до мітки: {move}.', en: 'Walk to the marker: {move}.' }, go: [15, 0], ok: () => tutNear(3.5) },
  { t: { ru: 'Теперь бегом до следующей метки: {run}. На бегу целиться нельзя.', uk: 'Тепер бігом до наступної мітки: {run}. На бігу цілитися не можна.', en: 'Now run to the next marker: {run}. You cannot aim while running.' }, go: [40, 0], on: s => { s.r = 0; }, ok: (s, dt) => { if (TUT.v > 4) s.r += dt; return s.r > 1 && tutNear(4); } },
  { t: { ru: 'Пригнись: {KeyC}. Так тебя хуже видно и точнее стрельба.', uk: 'Пригнись: {KeyC}. Так тебе гірше видно й точніша стрільба.', en: 'Crouch: {KeyC}. You are harder to see and shoot better.' }, ok: () => PL.body.crouch && !PL.body.prone },
  { t: { ru: 'Ляг: {KeyZ}. Лёжа пули и осколки чаще летят мимо.', uk: 'Ляж: {KeyZ}. Коли лежиш, кулі й осколки частіше летять повз.', en: 'Lie down: {KeyZ}. Bullets and splinters miss a lying man more often.' }, ok: () => PL.body.prone },
  { t: { ru: 'Встань ({KeyZ}) и подпрыгни: {Space}.', uk: 'Встань ({KeyZ}) і підстрибни: {Space}.', en: 'Stand up ({KeyZ}) and jump: {Space}.' }, ok: s => !PL.body.prone && !PL.onGround && !PL.veh },
  { t: { ru: 'Стрельбище. Целься: {R}, стреляй: {L}. Свали три мишени: %.', uk: 'Стрільбище. Цілься: {R}, стріляй: {L}. Звали три мішені: %.', en: 'The range. Aim: {R}, fire: {L}. Knock down three boards: %.' }, go: [42, 27], n: () => TUT.boards.filter(b => b.hit).length + '/3', ok: () => TUT.boards.every(b => b.hit) },
  { t: { ru: 'Перезаряди автомат: {KeyR}. Делай это в укрытии, а не под огнём.', uk: 'Перезаряди автомат: {KeyR}. Роби це в укритті, а не під вогнем.', en: 'Reload: {KeyR}. Do it behind cover, not under fire.' }, on: s => { const W = PL.weapons[PL.w]; s.m = W && W.mag >= priSpec().mag; if (s.m) W.mag -= 5; if (W && W.res < 60) W.res = 60; }, ok: s => { if (PL.reloadT > 0) s.r = 1; return s.r && PL.reloadT <= 0; } },
  { t: { ru: 'Брось гранату к мишеням: {KeyG}. До взрыва около четырёх секунд, осколки достают далеко.', uk: 'Кинь гранату до мішеней: {KeyG}. До вибуху близько чотирьох секунд, осколки летять далеко.', en: 'Throw a grenade towards the boards: {KeyG}. It bursts in about four seconds, and the splinters fly far.' }, go: [42, 30], on: s => { PL.grenades = Math.max(PL.grenades, 3); s.g = PL.grenades; s.w = 0; }, ok: (s, dt) => { if (PL.grenades < s.g) s.w += dt; return s.w > 3.5; } },
  { t: { ru: 'Ты ранен, идёт кровь. Перевяжись: {KeyH}. Бинт останавливает кровь, но здоровье возвращает только медик или медкровать.', uk: 'Ти поранений, іде кров. Перев’яжись: {KeyH}. Бинт зупиняє кров, але здоров’я повертає лише медик або медліжко.', en: 'You are wounded and bleeding. Bandage yourself: {KeyH}. A bandage stops the blood, only a medic or a field bed brings health back.' }, on: tutWound, ok: s => !wdOpen(PL.body) },
  { t: { ru: 'Подойди к БМП-1 и садись: {KeyE}.', uk: 'Підійди до БМП-1 і сідай: {KeyE}.', en: 'Go to the BMP-1 and get in: {KeyE}.' }, on: () => { PL.body.hp = PL.body.maxHp; tutBmp(); tutTarget(); }, goal: () => TUT.bmp && TUT.bmp.pos, ok: () => PL.veh === TUT.bmp },
  { car: 1, t: { ru: 'Башню поворачивает взгляд, прицел: {R}. Подбей бронетранспортёр у метки: {L}. Заряжен кумулятивный снаряд, он против брони.', uk: 'Башту повертає погляд, приціл: {R}. Підбий бронетранспортер біля мітки: {L}. Заряджений кумулятивний снаряд, він проти броні.', en: 'The turret follows your eyes, the sight: {R}. Knock out the carrier at the marker: {L}. A HEAT shell is loaded, it is against armour.' }, on: () => { tutTarget(); const T = tkOf(PL.veh || tutBmp()); T.n = tkNum(TUT.bmp).slice(); }, goal: () => TUT.tgt && TUT.tgt.pos, ok: () => !TUT.tgt || !TUT.tgt.alive },
  { car: 1, t: { ru: 'Против пехоты нужен осколочный снаряд. Заряди его: клавиша {Digit2}.', uk: 'Проти піхоти потрібен осколковий снаряд. Заряди його: клавіша {Digit2}.', en: 'Against infantry you need a high-explosive shell. Load it: key {Digit2}.' }, on: () => { tkOf(TUT.bmp).k = 0; }, ok: () => tkOf(TUT.bmp).k === 1 },
  { car: 1, t: { ru: 'Поезжай к метке: {move}.', uk: 'Їдь до мітки: {move}.', en: 'Drive to the marker: {move}.' }, go: [88, -4], ok: () => tutNear(11) },
  { t: { ru: 'Остановись и выходи: {KeyE}.', uk: 'Зупинись і виходь: {KeyE}.', en: 'Stop and get out: {KeyE}.' }, ok: () => !PL.veh },
  { t: { ru: 'Захвати точку: зайди в круг у метки и стой там, пока флаг не станет твоим: %. В бою побеждает тот, кто держит больше точек.', uk: 'Захопи точку: зайди в коло біля мітки і стій там, доки прапор не стане твоїм: %. У бою перемагає той, хто тримає більше точок.', en: 'Take the point: walk into the ring at the marker and stay until the flag is yours: %. In battle the side that holds more points wins.' }, on: () => { const p = TUT.A.p; p.owner = null; p.cap = 0; updateFlags(); }, goal: () => tutV(TUT.A.p), n: () => Math.round(clamp(TUT.A.p.cap, 0, 1) * 100) + '%', ok: () => TUT.A.p.owner === 'sov' },
];
const TUT_END = { ru: 'Готово! Ты умеешь главное. В бою: M открывает карту, U вызывает БМП, B вызывает авиацию, остальное есть в подсказках слева и в руководстве.', uk: 'Готово! Ти вмієш головне. У бою: M відкриває карту, U викликає БМП, B викликає авіацію, решта є в підказках ліворуч і в посібнику.', en: 'Done! You know the main things. In battle: M opens the map, U calls a BMP, B calls aircraft, the rest is in the hints on the left and in the guide.' };
const TUT_ENDP = { ru: 'Готово! Ты умеешь главное. Карта, вызов БМП, авиации и всё остальное лежит под кнопками сверху.', uk: 'Готово! Ти вмієш головне. Карта, виклик БМП, авіації та решта лежить під кнопками вгорі.', en: 'Done! You know the main things. The map, the calls for a BMP and aircraft and all the rest are under the buttons at the top.' };
const TUT_SKIP = [{ ru: 'Enter: пропустить шаг', uk: 'Enter: пропустити крок', en: 'Enter: skip this step' }, { ru: 'Нажми сюда, чтобы пропустить шаг', uk: 'Натисни сюди, щоб пропустити крок', en: 'Tap here to skip this step' }];
const TUT_FIN = { ru: 'ОБУЧЕНИЕ ПРОЙДЕНО', uk: 'НАВЧАННЯ ПРОЙДЕНО', en: 'TRAINING COMPLETE' };
const tutNear = r => { const p = PL.veh ? PL.veh.pos : PL.body.pos; return TUT.goal && Math.hypot(p.x - TUT.goal.x, p.z - TUT.goal.z) < r; };
const tutBox = document.createElement('div'); tutBox.id = 'tutor';
{ const st = document.createElement('style'); st.textContent = '#tutor{position:fixed;left:50%;top:92px;transform:translateX(-50%);width:min(540px,60vw);box-sizing:border-box;display:none;z-index:13;padding:9px 16px;background:rgba(20,17,12,.8);border-top:3px solid #e3c27a;color:#f3ead0;font:500 16px/1.4 "Segoe UI",Roboto,sans-serif;text-align:center;pointer-events:none}#tutor b{color:#ffd776}#tutor small{display:block;font-size:12px;color:#c9bd98;margin-top:5px}#tutor.good{border-color:#9fd18a}body.tch #tutor{pointer-events:auto;top:64px;left:46%;width:44vw;font-size:12.5px;line-height:1.3;padding:6px 10px}body.tch #tutor small{font-size:10px;margin-top:2px}body.tch.tut #radio{display:none}body.tut #hints{display:none!important}'; document.head.appendChild(st); document.body.appendChild(tutBox); }
function tutStep(i) {
  TUT.i = i; TUT.s = {}; TUT.t = 0; const S = TUT_S[i]; TUT.goal = null; if (!S) { TUT.end = 6; return; } if (S.go) TUT.goal = tutV(TUT.A.at(...S.go)); if (S.on) S.on(TUT.s);
}
function tutSkip() {
  if (!tutOn() || TUT.end || !TUT.A || !PL.body || !PL.body.alive) return; const S = TUT_S[TUT.i]; if (!S || TUT.t < 0.3) return; if (TUT.i === 6) for (const b of TUT.boards) b.hit = true; if (TUT.i === 9) { wdClear(PL.body); }
  if (TUT.i === 10 && PL.veh !== TUT.bmp) { if (PL.veh) return; const u = tutBmp(); enterVeh(u); } if (TUT.i === 14 && PL.veh) exitVeh(); if (TUT.i === 15) { TUT.A.p.owner = 'sov'; TUT.A.p.cap = 1; updateFlags(); } tutStep(TUT.i + 1);
}
tutBox.addEventListener('touchend', e => { e.preventDefault(); e.stopPropagation(); tutSkip(); }); tutBox.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); });
const _tutKey = playerKey; playerKey = function (c) { if (tutOn()) { if (c === 'Enter' || c === 'NumpadEnter') return tutSkip(); if (['KeyB', 'KeyN', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'KeyY'].includes(c)) return; } return _tutKey(c); };   // nobody is called to the training ground
function tutShots() {   // a round has left the barrel: did it pass through a board
  const W = PL.weapons[PL.w], id = PL.w, m = W ? W.mag : 0, P = TUT.prev; TUT.prev = { id, m }; const d1 = V3(0, 0, -1).applyEuler(camera.rotation);
  if (P && P.id === id && m < P.m && !PL.veh) for (const b of TUT.boards) if (!b.hit) for (const d of [TUT.dir0, d1]) {
    const o = camera.position, x = b.x - o.x, z = b.z - o.z, h = d.x * d.x + d.z * d.z, t = (x * d.x + z * d.z) / (h || 1); if (t < 1 || b.hit) continue; const side = Math.hypot(o.x + d.x * t - b.x, o.z + d.z * t - b.z), y = o.y + d.y * t - b.y; if (side < 0.36 && y > 0.3 && y < 1.85) { b.hit = true; if (AU.ctx) burst(AU.master, anow(), 'bandpass', 900, 2, 0.12, 0.25, 0.001); }
  }
  TUT.dir0.copy(d1);
}
const _tutAtmo = updateAtmo;
updateAtmo = function (dt) {
  _tutAtmo(dt); if (!tutOn()) { if (TUT.A) { tutClear(); document.body.classList.remove('tut'); } return; } if (GAME.state !== 'play' || !TUT.A || !PL.body) return;
  const M = MISSION, B = PL.body; M.raidT.sov = M.raidT.muj = M.bleedT = 1e9; M.dropT = { sov: 1e9, muj: 1e9 }; M.tickets.sov = M.tickets.muj = 100;
  if ((TUT.sweep = (TUT.sweep || 0) - dt) <= 0) { TUT.sweep = 0.5; for (const u of UNITS.slice()) if (u !== B && u !== TUT.bmp && u !== TUT.tgt && u !== PL.veh && u.alive) removeUnit(u); }   // guns, air defence and supply trucks stand on every map: not here
  if (B.alive && B.hp < 40) B.hp = 40; for (const b of TUT.boards) if (b.hit && b.fall < 1.5) { b.fall = Math.min(1.5, b.fall + dt * 5); b.g.rotation.x = -b.fall; }
  if (!B.alive) { tutBox.style.display = 'none'; return; } const p = PL.veh ? PL.veh.pos : B.pos; TUT.v = dt > 0 ? lerp(TUT.v, Math.min(20, Math.hypot(p.x - TUT.x, p.z - TUT.z) / dt), Math.min(1, dt * 8)) : TUT.v; TUT.x = p.x; TUT.z = p.z; tutShots();
  if (!TUT.end) {
    let S = TUT_S[TUT.i]; TUT.t += dt; if (S.car && PL.veh !== TUT.bmp) { if (!TUT.bmp || !TUT.bmp.alive || !UNITS.includes(TUT.bmp)) { TUT.bmp = null; } tutStep(10); S = TUT_S[10]; } if (S.goal) TUT.goal = S.goal();
    if (TUT.t > 0.6 && S.ok(TUT.s, dt)) { if (AU.ctx) [660, 990].forEach((f, i) => tone(AU.master, anow() + i * 0.09, 'sine', f, f, 0.16, 0.06)); tutStep(TUT.i + 1); }
  } else if ((TUT.end -= dt) <= 0) { TUT.end = 1e9; endMission(true); return; }
  const S = TUT_S[TUT.i], ph = typeof TCH !== 'undefined' && TCH.on; let h;
  if (S) h = `<b>${TUT.i + 1}/${TUT_S.length}</b> · ` + Lx(S.t).replace(/\{(\w+)\}/g, (_, k) => '<b>' + tutKey(k) + '</b>').replace(/%/, () => '<b>' + (S.n ? S.n() : '') + '</b>') + `<small>${Lx(TUT_SKIP[ph ? 1 : 0])}</small>`; else h = Lx(ph ? TUT_ENDP : TUT_END);
  if (h !== TUT.h) { TUT.h = h; tutBox.innerHTML = h; tutBox.classList.toggle('good', !S); } tutBox.style.display = 'block';
};
const _tutSpawn = spawnPlayerBattle;
spawnPlayerBattle = function (L) {
  if (!MISSION.def.tut) return _tutSpawn(L); const M = MISSION; if (!TUT.A || TUT.m !== M) {
    tutClear(); TUT.m = M; TUT.bmp = TUT.tgt = null; for (const p of M.pts) { p.owner = 'sov'; p.cap = 1; } TUT.A = tutPlace(); const C = TUT.A; C.p.owner = null; C.p.cap = 0; updateFlags(); const yaw = Math.atan2(C.r.x, C.r.z);
    for (const u of [37, 42, 47]) { const q = C.at(u, 27); TUT.boards.push(tutBoard(q.x, q.z, yaw + Math.PI)); } TUT.end = 0; TUT.sweep = 0; TUT.h = ''; tutBmp(); document.body.classList.add('tut');
  }
  const C = TUT.A, i = TUT.i, back = TUT.life === M, q = C.at(back && i > 2 ? 42 : 0, 0); TUT.life = M; M.respawnT = 0; spawnPlayer('sov', q.x, q.z, Math.atan2(-C.f.x, -C.f.z), { char: 'rifle', camo: 'afganka', pri: 'ak74', sec: 'rpg', sight: 'iron', veh: 'foot' }); TUT.x = q.x; TUT.z = q.z; TUT.prev = null; if (!back) tutStep(0);
};
const _tutMark = battleMarker; battleMarker = function (M) { return M.def.tut ? TUT.goal ? V3().copy(TUT.goal) : null : _tutMark(M); };
const _tutEnd = endMission; endMission = function (...a) { _tutEnd(...a); if (tutOn() && GAME.state === 'end') { $('eTitle').textContent = Lx(TUT_FIN); $('eStats').textContent = ''; } };
const _tutShow = show; show = function (id) { _tutShow(id); if (id) tutBox.style.display = 'none'; };
{ const b = document.createElement('button'); b.id = 'bTut'; $('bNet').before(b); const put = () => { b.textContent = Lx(TUT_NAME) + (CFG.done && CFG.done.tutor_sov ? ' ✓' : ''); }; b.onclick = () => { GAME.side = 'sov'; GAME.mission = TUT_DEF; startGame(); };
  const _i = i18n; i18n = function () { _i(); put(); }; put(); }

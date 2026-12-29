'use strict';
// ======================= CHEAT CODES =======================
// The key left of 1 (~, Ё) opens a line to type a code in: day or night. In the big war the clock jumps and runs on; on
// the other maps the hour stands still. Whether codes work at all, alone and in a network game: cheatnet.js.
const CHEAT = { hold: null, snow: 1, god: false, ammo: false, speed: false, jump: false, slow: false, call: false, v: null };
const CHEAT_WORDS = {};
const cheatAdd = (id, words) => { for (const w of words.split(' ')) CHEAT_WORDS[w] = id; };
cheatAdd('day', 'day день'); cheatAdd('night', 'night ночь ніч');
cheatAdd('rain', 'rain дождь дощ snow снег сніг storm'); cheatAdd('clear', 'clear ясно'); cheatAdd('fog', 'fog туман');
cheatAdd('god', 'god бог'); cheatAdd('ammo', 'ammo патроны патрони'); cheatAdd('heal', 'heal лечи лікуй'); cheatAdd('speed', 'speed скорость швидкість');
cheatAdd('jump', 'jump прыжок стрибок'); cheatAdd('slow', 'slow медленно повільно'); cheatAdd('call', 'call вызов виклик'); cheatAdd('kill', 'kill убить вбити');
cheatAdd('win', 'win победа перемога'); cheatAdd('help', 'help коды коди');
cheatAdd('v:tank', 'tank танк'); cheatAdd('v:bmp', 'bmp бмп'); cheatAdd('v:car', 'car машина'); cheatAdd('v:grad', 'grad град'); cheatAdd('v:heli', 'heli вертолет вертолёт вертоліт'); cheatAdd('v:jet', 'jet самолет самолёт літак'); cheatAdd('v:tu160', 'tu160 ту160 b1 б1');
// the nuclear escalation: its step at once (5 is calm, 1 is the brink), warheads, an enemy bomber, the last countdown, peace
for (let i = 1; i <= 5; i++) cheatAdd('nk:' + i, ['эскалация', 'ескалация', 'эскалацыя', 'ескалацыя', 'ескалація', 'эск', 'еск', 'ступень', 'ступінь', 'уровень', 'рівень', 'левел', 'escalation', 'esc', 'level', 'defcon'].map(w => w + i + ' ' + i + w).join(' '));
cheatAdd('nk:ch', 'заряд заряды заряди nuke ядерка'); cheatAdd('nk:raid', 'налет налёт наліт raid'); cheatAdd('nk:end', 'апокалипсис апокаліпсис doomsday'); cheatAdd('nk:peace', 'мир peace');
const CHEAT_ESC = { 1: 85, 2: 65, 3: 40, 4: 25, 5: 10 };
function cheatNuke(k) {
  const K = MISSION.nk; if (!K) { HUD.msg(tr('chNuke')); return; }
  if (CHEAT_ESC[k]) { K.esc = CHEAT_ESC[k]; K.fin = false; HUD.msg(tr('nkEsc') + ' ' + K.esc + '% · ' + tr('nkStep') + ' ' + k); return; }
  if (k === 'ch') K.ch[PL.side] += 3;
  else if (k === 'raid') { const e = other(PL.side), at = nkMe(); K.ch[e]++; nkLaunch(at.x, at.z, e); }
  else if (k === 'end') K.esc = 100;
  else { K.esc = 0; K.fin = false; K.ch.sov = K.ch.muj = 0; }
  HUD.msg(tr('chOk'));
}
const CHEAT_VEH = { tank: ['t62', 'm60'], bmp: ['bmp', 'm113'], car: ['uaz', 'jeep'], grad: ['grad', 'mlrs'], heli: ['mi24', 'ah1'], jet: ['su25', 'f4'], tu160: ['tu160', 'b1b'] };
// typed with the other keyboard layout on: «yjxm» is «ночь», «тшпре» is «night»
const KB_EN = "qwertyuiop[]asdfghjkl;'zxcvbnm,.`", KB_RU = 'йцукенгшщзхъфывапролджэячсмитьбюё', KB_UK = "йцукенгшщзхїфівапролджєячсмитьбю'";
const kbSwap = (w, a, b) => [...w].map(c => { const i = a.indexOf(c); return i < 0 ? c : b[i]; }).join('');
const cheatWord = w => { w = w.replace(/[\s-]/g, ''); for (const q of [w, kbSwap(w, KB_EN, KB_RU), kbSwap(w, KB_EN, KB_UK), kbSwap(w, KB_RU, KB_EN), kbSwap(w, KB_UK, KB_EN)]) if (Object.hasOwn(CHEAT_WORDS, q)) return CHEAT_WORDS[q]; return null; };
const cheatIn = document.createElement('input');
cheatIn.maxLength = 14; cheatIn.autocomplete = 'off'; cheatIn.spellcheck = false;
cheatIn.style.cssText = 'position:absolute;left:50%;top:26%;transform:translateX(-50%);width:11em;display:none;padding:6px 12px;background:rgba(20,18,14,.85);border:1px solid rgba(242,201,76,.5);border-radius:6px;color:#f2c94c;font:600 18px monospace;text-align:center;outline:none;z-index:20';
$('hud').appendChild(cheatIn);
function cheatShow(on) {
  cheatIn.value = ''; cheatIn.style.display = on ? 'block' : 'none';
  for (const k in KEY) KEY[k] = false;
  if (on) cheatIn.focus(); else cheatIn.blur();
}
const cheatOpen = () => cheatIn.style.display === 'block';
cheatIn.addEventListener('blur', () => { if (cheatOpen()) cheatShow(false); });
// ahead of the game's own keys: while the line is open they only type
addEventListener('keydown', e => {
  if (!cheatOpen()) { if (e.code === 'Backquote' && !e.repeat && GAME.state === 'play') { e.preventDefault(); e.stopImmediatePropagation(); cheatShow(true); } return; }
  if (e.code === 'Escape') { cheatShow(false); return; }
  e.stopImmediatePropagation();
  if (e.code === 'Backquote') { e.preventDefault(); cheatShow(false); }
  else if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); const w = cheatIn.value.trim().toLowerCase(); cheatShow(false); if (w) cheatRun(w); }
}, true);
function cheatRun(w) {
  const k = cheatWord(w); if (!k) { HUD.msg(tr('chNo')); return; }


  SND.click();
  if (k === 'day' || k === 'night') { setDayTime(k); HUD.msg(tr(k === 'night' ? 'chNight' : 'chDay')); return; }
  if (k === 'rain' || k === 'clear' || k === 'fog') { cheatWeather(k); HUD.msg(tr('chOk')); return; }
  if (k === 'help') { cheatList(); return; }
  if (k in CHEAT) { CHEAT[k] = !CHEAT[k]; CHEAT.v = null; HUD.msg(tr('ch_' + k) + ': ' + tr(CHEAT[k] ? 'chOn' : 'chOff')); return; }
  if (k === 'heal') { const B = PL.body, V = PL.veh; B.hp = B.maxHp || 100; if (V) V.hp = V.maxHp; HUD.msg(tr('chOk')); return; }
  if (k === 'win') { HUD.msg(tr('chOk')); MISSION.win(); return; }
  if (k === 'kill') {
    const at = (PL.veh || PL.body).pos; let n = 0;
    for (const u of UNITS.slice()) if (u.alive && u.side === other(PL.side) && !u.inVeh && u.pos.distanceTo(at) < 400) { kill(u, PL.body, 'blast'); n++; }
    HUD.msg(tr('chKill').replace('%', n)); return;
  }
  if (k.startsWith('nk:')) { cheatNuke(k.slice(3)); return; }
  if (k.startsWith('v:')) cheatVeh(CHEAT_VEH[k.slice(2)][PL.side === 'muj' ? 1 : 0]);
}
// a machine out of nowhere: beside you on the ground, aircraft already flying with you in them
function cheatVeh(type) {
  if (PL.veh || PL.ride || PL.armor || PL.chute || PL.swim) { HUD.msg(tr('chFoot')); return; }
  const S = VSPEC[type], B = PL.body, air = S.cls === 'plane' || S.cls === 'heli', fx = -Math.sin(PL.yaw), fz = -Math.cos(PL.yaw);
  const q = air ? { x: B.pos.x, z: B.pos.z } : freeSpot(B.pos.x + fx * 13, B.pos.z + fz * 13, 6);
  const u = addVeh(type, PL.side, q.x, q.z, PL.yaw, air ? { alt: S.high ? 1000 : S.cls === 'plane' ? 400 : 40 } : {});
  if (S.cls === 'plane') { u.speed = S.maxV * 0.6; u.thr = 0.7; }
  const arm = applyArm(u, null); u.armId = arm && arm.id; u.flares0 = 8; u.crew = false; if (MP.client) u.own = true;
  if (air) { enterVeh(u); PL.camPitch = -0.1; } else HUD.msg(tr('chVeh'));
}
function cheatWeather(k) {
  const war = MISSION.def.war;
  if (k === 'clear' && !war && !(CYC.on && CYC.tw < 0.5)) { CHEAT.hold = null; cycleStop(); if (AT.snow) CHEAT.snow = 0, AT.snow.material.uniforms.op.value = 0; return; }
  if (!CYC.on) { if (AT.snow) CHEAT.snow = AT.snow.material.uniforms.op.value; cycleStart(MAP); CHEAT.hold = CYC.p = 0.36; }
  CYC.from = CYC.to = k; CYC.k = 1; CYC.next = 600; CYC.envT = 0; if (AT.snow) CHEAT.snow = k === 'rain' ? 1 : 0;
}
const cheatBox = document.createElement('div');
cheatBox.style.cssText = 'position:absolute;left:50%;top:18%;transform:translateX(-50%);display:none;padding:12px 18px;background:rgba(20,18,14,.88);border:1px solid rgba(242,201,76,.5);border-radius:6px;color:#eee6d0;font:14px/1.6 sans-serif;pointer-events:none;z-index:19;white-space:nowrap';
$('hud').appendChild(cheatBox);
function cheatList() {
  cheatBox.innerHTML = tr('chList').split('|').map(l => { const [a, b] = l.split(' = '); return `<b style="color:#f2c94c">${a}</b> — ${b}`; }).join('<br>');
  cheatBox.style.display = 'block'; clearTimeout(cheatList.t); cheatList.t = setTimeout(() => { cheatBox.style.display = 'none'; }, 15000);
}
// ---- the codes at work ----
const cheatMine = u => !!u && (u === PL.body || u === PL.veh);
const _chDamage = damage;
damage = function (u, ...a) { if (CHEAT.god && cheatMine(u)) { u.hitAt = null; return; } return _chDamage(u, ...a); };
const _chKill = kill;
kill = function (u, ...a) { if (CHEAT.god && cheatMine(u) && u.kind === 'man') return; return _chKill(u, ...a); };
const _chFoot = updateOnFoot;
updateOnFoot = function (dt, ...a) {
  const k = PL.spdK, vy = PL.vy; if (CHEAT.speed) PL.spdK = (k || 1) * 2.5;
  try { _chFoot(dt, ...a); } finally { PL.spdK = k; }
  if (CHEAT.jump && KEY.Space && PL.vy > 3.5 && vy <= 0.5 && !PL.swim) PL.vy = 10.5;
};
const CHEAT_AMMO = ['ammoR', 'ammoB', 'ammoA', 'ammoM', 'ammoG', 'ammoC', 'ammoF', 'ammoS'];
const _chSonic = updateSonic;
updateSonic = function (dt) {
  _chSonic(dt); if (!MISSION || !PL.body || !PL.body.alive) return;
  if (CHEAT.call) { MISSION.bombCd = 0; PL.airT = 0; PL.airOK = true; EVAC.cd = REIN.cd = ARTY.cd = 0; }
  if (!CHEAT.ammo) return;
  const W = PL.weapons, V = PL.veh;
  if (W) for (const s in W) { if (s === 'pri') W[s].mag = priSpec().mag; else if (['rpg', 'stinger', 'atgm'].includes(s)) W[s].mag = 1; else if (s === 'tm62' || s === 'wire') W[s].mag = 3; }
  PL.grenades = Math.max(PL.grenades, 4); PL.bandage = Math.max(PL.bandage, 4); PL.flares = Math.max(PL.flares, 8);
  if (!V) CHEAT.v = null; else if (!CHEAT.v || CHEAT.v.u !== V) { CHEAT.v = { u: V }; for (const q of CHEAT_AMMO) CHEAT.v[q] = V[q]; } else for (const q of CHEAT_AMMO) if (CHEAT.v[q] > 0) V[q] = CHEAT.v[q];
};
// a new battle starts honest
const _chMission = startMission;
startMission = function (...a) { for (const q of ['god', 'ammo', 'speed', 'jump', 'slow', 'call']) CHEAT[q] = false; CHEAT.v = null; cheatBox.style.display = 'none'; return _chMission(...a); };

function setDayTime(k) {
  if (!MISSION || !MAP) return;
  const night = k === 'night';
  if (MISSION.def.war) CYC.p = night ? 0.92 : 0.36;
  else {
    const own = !night && SUN_Y0() >= 0.3;   // by day most maps have their own light: back to it
    if (own) { CHEAT.hold = null; cycleStop(); return; }
    if (!CYC.on) { if (AT.snow) CHEAT.snow = AT.snow.material.uniforms.op.value; cycleStart(MAP); }
    CHEAT.hold = CYC.p = night ? 0 : 0.36;
  }
  CYC.envT = 0; CYC.tw = night ? 0 : 1;
}
const NIGHT0 = Object.assign({}, NIGHT);
const SUN_Y0 = () => { const s = AT.cur.sun; return s[1] / Math.hypot(s[0], s[1], s[2]); };
const _chCycle = cycleUpdate;
cycleUpdate = function (dt) {
  if (CHEAT.hold == null || !CYC.on) return _chCycle(dt);
  CYC.p = CHEAT.hold; CYC.next = 1e6; _chCycle(dt);
  if (AT.snow) AT.snow.material.uniforms.op.value = CHEAT.snow;   // the map's own snowfall goes on
};
const _chStart = cycleStart;
cycleStart = function (def) { Object.assign(NIGHT, NIGHT0, def.night && !def.big ? { moon: 0.75, amb: 0.3, exp: 0.5 } : {}); _chStart(def); };   // a night battle has a full moon
const _chStop = cycleStop;
cycleStop = function () { CHEAT.hold = null; _chStop(); };

const CHEAT_STR = {
  ru: { chNuke: 'Код работает только в «Ядерной эскалации»', chNo: 'Нет такого кода', chSect: 'Чит-коды', chSectN: 'Чит-коды по сети (решает хозяин игры)', chB1: 'Включены', chB0: 'Выключены', chOffSolo: 'Чит-коды выключены в настройках', chOffNet: 'Чит-коды по сети выключены: включи в настройках', chOffHost: 'Хозяин игры выключил чит-коды', chNetOn: 'Чит-коды по сети включены: работают у всех', chNetOff: 'Чит-коды по сети выключены', chDay: 'Код принят: день', chNight: 'Код принят: ночь', chOk: 'Код принят', chOn: 'вкл', chOff: 'выкл', chFoot: 'Сначала выйди: код для пешего на суше', chVeh: 'Машина рядом: подойди и нажми E', chKill: 'Уничтожено рядом: %', ch_god: 'Бессмертие', ch_ammo: 'Бесконечные патроны', ch_speed: 'Быстрый бег', ch_jump: 'Высокий прыжок', ch_slow: 'Замедление', ch_call: 'Вызовы без ожидания',
    chList: 'день, ночь = время суток|ясно, дождь, туман = погода|бог = бессмертие|патроны = бесконечный боезапас|лечи = здоровье и ремонт|скорость, прыжок = быстрый бег, высокий прыжок|медленно = замедление времени|вызов = авиация и подмога без ожидания|танк, бмп, машина, град = техника рядом|вертолет, самолет, ту160 = сразу в небе|убить = все враги в 400 м|победа = выиграть бой|эскалация1 … эскалация5 = ступень эскалации (1 — на грани)|заряд = три ядерных заряда|налёт = вражеский ядерный бомбардировщик|апокалипсис = последний отсчёт|мир = шкала на ноль' },
  uk: { chNuke: 'Код працює лише в «Ядерній ескалації»', chNo: 'Немає такого коду', chSect: 'Чит-коди', chSectN: 'Чит-коди в мережі (вирішує господар гри)', chB1: 'Увімкнені', chB0: 'Вимкнені', chOffSolo: 'Чит-коди вимкнені в налаштуваннях', chOffNet: 'Чит-коди в мережі вимкнені: увімкни в налаштуваннях', chOffHost: 'Господар гри вимкнув чит-коди', chNetOn: 'Чит-коди в мережі увімкнені: працюють у всіх', chNetOff: 'Чит-коди в мережі вимкнені', chDay: 'Код прийнято: день', chNight: 'Код прийнято: ніч', chOk: 'Код прийнято', chOn: 'увімк', chOff: 'вимк', chFoot: 'Спершу вийди: код для пішого на суші', chVeh: 'Машина поруч: підійди й натисни E', chKill: 'Знищено поруч: %', ch_god: 'Безсмертя', ch_ammo: 'Нескінченні набої', ch_speed: 'Швидкий біг', ch_jump: 'Високий стрибок', ch_slow: 'Сповільнення', ch_call: 'Виклики без очікування',
    chList: 'день, ніч = час доби|ясно, дощ, туман = погода|бог = безсмертя|патрони = нескінченний боєзапас|лікуй = здоров’я й ремонт|швидкість, стрибок = швидкий біг, високий стрибок|повільно = сповільнення часу|виклик = авіація й підмога без очікування|танк, бмп, машина, град = техніка поруч|вертоліт, літак, ту160 = одразу в небі|вбити = усі вороги в 400 м|перемога = виграти бій|ескалація1 … ескалація5 = ступінь ескалації (1 — на межі)|заряд = три ядерні заряди|наліт = ворожий ядерний бомбардувальник|апокаліпсис = останній відлік|мир = шкала на нуль' },
  en: { chNuke: 'This code works only in Nuclear escalation', chNo: 'No such code', chSect: 'Cheat codes', chSectN: 'Cheat codes in network games (the host decides)', chB1: 'On', chB0: 'Off', chOffSolo: 'Cheat codes are off in the settings', chOffNet: 'Cheat codes are off for network games: turn them on in the settings', chOffHost: 'The host has turned cheat codes off', chNetOn: 'Cheat codes are on for everyone in this game', chNetOff: 'Cheat codes are off in this game', chDay: 'Code accepted: day', chNight: 'Code accepted: night', chOk: 'Code accepted', chOn: 'on', chOff: 'off', chFoot: 'Get out first: this works on foot, on land', chVeh: 'The vehicle is beside you: walk up and press E', chKill: 'Destroyed nearby: %', ch_god: 'Invulnerable', ch_ammo: 'Endless ammo', ch_speed: 'Fast run', ch_jump: 'High jump', ch_slow: 'Slow motion', ch_call: 'Support without waiting',
    chList: 'day, night = time of day|clear, rain, fog = weather|god = invulnerable|ammo = endless ammo|heal = health and repair|speed, jump = fast run, high jump|slow = slow motion|call = air support and reinforcements without waiting|tank, bmp, car, grad = a vehicle beside you|heli, jet, tu160 = straight into the air|kill = every enemy within 400 m|win = win the battle|esc1 … esc5 = escalation step (1 is the brink)|nuke = three warheads|raid = an enemy nuclear bomber|doomsday = the last countdown|peace = the scale to zero' },
};

'use strict';
// ======================= COLD =======================
// In the snowy mountains, and at night in the big war, you lose warmth: the bar under the food. How fast depends on the air
// and on the clothes; rain, snow and wet clothes make it worse, running helps. A vehicle with a cab, a dugout, a fire and the
// heated truck of the winter supplies (Y) warm you up, a ration helps a little. Cold hands shake, then you slow down, then
// health drains. The numbers of a uniform (CAMO[..].warm) are the lowest temperature in which it keeps you warm.
const COLD = { t: 99, tT: 0, wet: 0, st: 0, k: 1, br: 0, src: '', srcT: 0, v: -1, smT: 0 };
const COLD_ON = 8, COLD_COAT = 14, WARM_LOW = 35, WARM_BAD = 12;
const COLD_AIR = { winter: -17, salang: -13, high: -9 }, COLD_BIOME = { snow: [-10, 9], mountain: [15, 19], desert: [28, 26], green: [20, 12] };   // by day, and how much colder the night is
const coldBase = d => { const B = COLD_BIOME[d.biome] || COLD_BIOME.mountain; return COLD_AIR[String(d.id || '').replace('_war', '')] ?? COLD_AIR[d.look] ?? B[0]; };
const coldNight = d => coldBase(d) - (COLD_BIOME[d.biome] || COLD_BIOME.mountain)[1];
function coldAir() {   // the air now, in degrees
  if (!MAP) return 20;
  let T = coldBase(MAP); if (CYC.on) { T += (coldNight(MAP) - T) * (1 - CYC.tw); if (CYC.to === 'rain' && CYC.kind !== 'dust') T -= 4 * CYC.k; }
  return T;
}
const coldWear = id => (CAMO[id] && CAMO[id].warm) ?? 5;
const coldRate = D => D <= 0 ? 0 : 0.03 + D * 0.0145;   // warmth lost in a second, of 100

// ---- the clothes ----
Object.assign(CAMO, {
  vatnik: { side: 'sov', coat: 1, fur: 0x4a3f30, warm: -20, spd: 0.97, name: { ru: 'Зимний бушлат', uk: 'Зимовий бушлат' }, base: '#7d7850', spots: ['#716c47'], match: { mountain: 0.6, desert: 0.5, green: 0.65, snow: 0.45 } },
  polush: { side: 'sov', coat: 2, fur: 0xe4dcc8, warm: -28, spd: 0.94, name: { ru: 'Овчинный полушубок', uk: 'Овчинний кожушок' }, base: '#cfc3a6', spots: ['#c2b596'], match: { mountain: 0.5, desert: 0.7, green: 0.25, snow: 0.7 } },
  chapan: { side: 'muj', coat: 1, fur: 0x5b4a3a, warm: -20, spd: 0.97, name: { ru: 'Ватный чапан', uk: 'Ватяний чапан' }, base: '#5f6350', spots: ['#4a4d3f', '#777a62'], match: { mountain: 0.7, desert: 0.45, green: 0.6, snow: 0.4 } },
  pustin: { side: 'muj', coat: 2, fur: 0xd9cdb2, warm: -28, spd: 0.94, name: { ru: 'Пустин (овчинный тулуп)', uk: 'Пустин (овчинний кожух)' }, base: '#c4a878', spots: ['#b59868'], match: { mountain: 0.65, desert: 0.85, green: 0.3, snow: 0.6 } },
});
for (const [k, v] of Object.entries({ gorka: -2, grassg: 2, trophy: 2, patu: -5, snow: -12 })) CAMO[k].warm = v;
CAMO_CHOICE.sov.push('vatnik', 'polush'); CAMO_CHOICE.muj.push('chapan', 'pustin');
// the coat on the soldier: skirts, a fur collar and cuffs, the hem and the quilting
function manCoat(o) {
  const C = o.look.camo && CAMO[o.look.camo]; if (!C || !C.coat) return;
  const fur = smat(C.fur, 1), T = o.torso, tor = (r, w, y, kz, m, rx = Math.PI / 2) => { const g = new THREE.TorusGeometry(r, w, 7, 16); g.scale(1, kz, 1); part(T, g, m, 0, y, 0, rx); };
  { const g = CYL(0.19, 0.245, C.coat > 1 ? 0.42 : 0.26, 14, 1); g.scale(1, 1, 0.76); part(T, g, o.cloth, 0, C.coat > 1 ? -0.17 : -0.09, 0); }
  tor(0.24, 0.02, C.coat > 1 ? -0.375 : -0.215, 0.76, C.coat > 1 ? fur : o.cloth);   // the hem
  tor(0.092, 0.042, 0.625, 1, fur, Math.PI / 2 - 0.15);   // the collar
  if (C.coat > 1) part(T, BOX(0.05, 0.56, 0.03), fur, 0.02, 0.27, -0.128); else for (const y of [0.14, 0.25, 0.36, 0.47]) tor(0.186 + (y - 0.14) * 0.06, 0.007, y, 0.66, o.cloth);
  for (const a of o.arms) { const g = new THREE.TorusGeometry(0.046, 0.016, 6, 12); part(a.el, g, fur, 0, -0.215, 0, Math.PI / 2); }
}
const _clSoldier = buildSoldier;
buildSoldier = function (side, weapon, look = {}) {
  const C = look.camo && CAMO[look.camo]; if (!C || !C.coat || side !== 'sov' || look.hat === 'helmet' || look.hat === 'pilot' || look.hat === 'tank') return _clSoldier(side, weapon, look);
  const m = _clSoldier(side, weapon, { ...look, hat: 'ushanka' }), f = smat(0x5d5a4e, 1), h = new THREE.Group(); m.head.add(h);   // the fur hat, its flaps tied up
  { const g = new THREE.SphereGeometry(0.128, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55); g.scale(0.95, 0.95, 1.05); part(h, g, smat(0x6d6a50, 0.95), 0, 0.045, 0); }
  { const g = new THREE.TorusGeometry(0.116, 0.032, 7, 16); g.scale(0.98, 1.06, 1.25); part(h, g, f, 0, 0.065, 0, Math.PI / 2); } part(h, BOX(0.15, 0.075, 0.03), f, 0, 0.095, -0.122, -0.12); part(h, BOX(0.024, 0.024, 0.01), smat(0xa8241c, 0.4), 0, 0.1, -0.142);
  bake(h); return m;
};
// part of the soldiers on a snowy map wear them too
const coldLook = (side, l) => { if (MAP && MAP.biome === 'snow' && Math.random() < 0.5 && !(l && (l.camo === 'snow' || l.ghillie))) { const o = Object.assign({}, l, { camo: side === 'sov' ? pick(['vatnik', 'vatnik', 'polush']) : pick(['chapan', 'chapan', 'pustin']) }); if (side === 'sov' && o.hat !== 'helmet') delete o.hat; return o; } return l; };
const _clAi = aiLook, _clBr = brLook;
aiLook = (side, w) => coldLook(side, _clAi(side, w)); brLook = (side, w, r) => coldLook(side, _clBr(side, w, r));

// ---- the heated truck of the winter supplies ----
VSPEC.zilw = { ...VSPEC.zil, build: () => supTruck('warm'), sup: 'warm' };
if (typeof ENG !== 'undefined' && ENG.zil) ENG.zilw = ENG.zil;
SUP.cd.zilw = 0; SUP_CD.zilw = 120;
const COLD_R = 11;   // how far the stove warms, metres
function coldTake(u) {   // F at the truck: a padded jacket under the uniform and a mug of hot tea
  if (PL.coat && PL.warm > 97) { HUD.msg(tr('warmFull')); return; }
  const c = !PL.coat; PL.coat = true; PL.warm = 100; COLD.wet = 0; supUse(u); if (AU.ctx) burst(AU.master, anow(), 'bandpass', 700, 1.2, 0.05, 0.25);
  HUD.msg(tr(c ? 'warmGot' : 'warmTea'));
}

// ---- what keeps the player warm where he is: [warmth a second, name] or null; a roof over him only slows the cold down ----
const _clU = V3(0, 1, 0), _clP = V3();
function coldSource(B) {
  const v = PL.veh || PL.ride;
  if (v && !PL.armor && v.cls !== 'static' && v.type !== 'tech' && v.type !== 'jeep' && !v.S.open) return [v.off ? 0 : 2.5, 'warmCab'];
  for (const u of UNITS) if (u.S && u.S.sup === 'warm' && u.alive && Math.hypot(u.pos.x - B.pos.x, u.pos.z - B.pos.z) < COLD_R) return [6, 'warmStove'];
  for (const f of FIRES) { _clP.copy(f.off); if (f.obj) f.obj.localToWorld(_clP); if (_clP.distanceToSquared(B.pos) < 64 + f.size * f.size * 9) return [3, 'warmFire']; }
  if (PIT.roofs.length && PIT.roofs.some(R => B.pos.x > R.x0 && B.pos.x < R.x1 && B.pos.z > R.z0 && B.pos.z < R.z1 && B.pos.y < R.y0 + 0.1)) return [1.2, 'warmDug'];
  return null;
}
const coldBox = document.createElement('div');
coldBox.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;box-shadow:inset 0 0 150px 40px rgba(214,232,250,.95),inset 0 0 40px 12px rgba(255,255,255,.8)'; $('hud').insertBefore(coldBox, $('hud').firstChild);
function coldStep(dt) {
  const B = PL.body; if (!B || !B.alive || PL.warm == null || GAME.state !== 'play' && !(MP.on && GAME.state === 'pause')) return;
  const T = COLD.t = coldAir();
  if ((COLD.srcT -= dt) <= 0) { COLD.srcT = 0.4; COLD.src = coldSource(B); COLD.roof = !COLD.src && !!rayBld(_clP.set(B.pos.x, B.pos.y + 1.2, B.pos.z), _clU, 7); }
  COLD.wet = PL.swim ? 60 : Math.max(0, COLD.wet - dt * (COLD.src ? 6 : 1));
  const D = coldWear(PL.camo) - (PL.coat ? COLD_COAT : 0) - T, run = !PL.veh && (KEY.ShiftLeft || KEY.ShiftRight) && Math.hypot(B.vel.x, B.vel.z) > 3;
  let r = COLD.src ? COLD.src[0] : D <= 0 && !(COLD.wet && T < COLD_ON) ? 0.8 : -coldRate(Math.max(D, COLD.wet && T < COLD_ON ? 6 : 0)) * (run ? 0.6 : 1) * (COLD.roof ? 0.4 : 1) * (PL.swim ? 4 : COLD.wet ? 2 : 1);
  PL.warm = clamp(PL.warm + r * dt, 0, 100);
  const w = PL.warm, st = w <= 0 ? 3 : w < WARM_BAD ? 2 : w < WARM_LOW ? 1 : 0;
  if (st > COLD.st) HUD.msg(tr(st === 3 ? 'coldZero' : st === 2 ? 'coldBad' : 'coldLow')); COLD.st = st;
  if (st === 3 && !COLD.src && B.hp > 30) B.hp = Math.max(30, B.hp - 0.8 * dt);
  if (st && !PL.veh && !PL.ride) CAM.shake = Math.max(CAM.shake, st > 1 ? 0.07 : 0.035);   // the shivers
  const k = (st > 1 ? 0.84 : st ? 0.93 : 1) * ((CAMO[PL.camo] && CAMO[PL.camo].spd) || 1); if (k !== COLD.k) { PL.spdK = (PL.spdK || 1) * k / COLD.k; COLD.k = k; }
  // breath in the frost
  if (T < 3 && !PL.veh && !PL.ride && !PL.swim && !PL.zoom && (COLD.br -= dt) <= 0) {
    COLD.br = run ? 1.4 : 3.4; const d = V3(0, -0.14, -0.55).applyEuler(camera.rotation).add(camera.position), f = V3(0, 0, -0.5).applyEuler(camera.rotation);
    for (let i = 0; i < 3; i++) SMOKE.add(d.x, d.y, d.z, f.x + rand(-0.1, 0.1) + 0.1, 0.12, f.z + rand(-0.1, 0.1), rand(0.7, 1.1), 0.05, 0.3, 0xe8eef4, 0xffffff, 0.16, 0, 0.8, -0.02);
  }
  const on = T < COLD_ON || w < 99, v = on ? Math.ceil(w) * 1000 + Math.round(T) + (COLD.src ? 0.5 : 0) : -1;
  if (v !== COLD.v) {
    COLD.v = v; $('coldRow').style.display = on ? 'block' : 'none'; const n = Math.ceil(w);
    $('coldBar').style.width = n + '%'; $('coldBar').style.background = COLD.src ? '#e08a3c' : n > WARM_LOW ? '#6fa8d6' : n > WARM_BAD ? '#4f86c6' : '#c3402f';
    $('coldV').textContent = `${n}% · ${coldDeg(T)}${COLD.src ? ' · ' + tr(COLD.src[1]) : ''}`;
  }
  coldBox.style.opacity = clamp((WARM_LOW + 5 - w) / (WARM_LOW + 5), 0, 1) * 0.85;
}
const coldDeg = T => (Math.round(T) > 0 ? '+' : Math.round(T) < 0 ? '−' : '') + Math.abs(Math.round(T)) + '°';
// the line under the uniforms on the loadout screen
function coldInfo(id, d) {
  const M_ = MAPS[d.map], day = coldBase({ ...M_, id: d.map }), T = d.war ? coldNight({ ...M_, id: d.map }) : day; if (T >= COLD_ON) return '';
  const D = coldWear(id) - T, m = Math.round(100 / coldRate(D) / 60);
  return `<br>${tr(d.war ? 'coldNightI' : 'coldDayI').replace('%', coldDeg(T))} <b class="${D <= 0 ? 'good' : D < 10 ? 'mid' : 'bad'}">${D <= 0 ? tr('coldFine') : tr('coldIn').replace('%', Math.max(1, m))}</b>`;
}
const _clPlayer = updatePlayer, _clSpawn = spawnPlayer;
updatePlayer = function (dt) {
  const e = PL.eatT; _clPlayer(dt); if (e > 0 && PL.eatT <= 0 && PL.body && PL.body.alive && !PL.veh && !PL.swim && PL.warm != null) PL.warm = Math.min(100, PL.warm + 25);   // a hot meal
  coldStep(dt);
};
spawnPlayer = function (...a) { const r = _clSpawn(...a); PL.warm = 100; PL.coat = false; COLD.wet = COLD.st = COLD.srcT = 0; COLD.k = 1; COLD.v = -2; coldBox.style.opacity = 0; return r; };
// the stove smokes
const _clUnits = updateUnits;
updateUnits = function (dt) {
  _clUnits(dt); if ((COLD.smT -= dt) > 0) return; COLD.smT = 0.16;
  for (const u of UNITS) if (u.S && u.S.sup === 'warm' && u.alive && u.pos.distanceToSquared(camera.position) < 9e4) { u.root.localToWorld(_clP.set(0.75, 3.75, 0.1)); SMOKE.add(_clP.x, _clP.y, _clP.z, rand(-0.1, 0.1) + 0.5, rand(0.8, 1.3), rand(-0.1, 0.1), rand(2, 3.2), 0.14, 1.2, 0x8d8a86, 0xc9c7c4, 0.4, 0, 0.3, -0.04); }
};

Object.assign(NUKE_STR.ru, { cold: 'Тепло', coldLow: 'Ты замерзаешь: руки дрожат. Ищи тепло — машина, костёр, блиндаж', coldBad: 'Сильный мороз: еле идёшь. Срочно в тепло!', coldZero: 'Обморожение: здоровье уходит! Грейся — машина с печкой в снабжении (Y)', warmCab: 'в кабине', warmStove: 'у печки', warmFire: 'у огня', warmDug: 'в блиндаже', warmGot: 'Поддел ватник под форму и выпил горячего чая — теперь теплее на 14°', warmTea: 'Горячий чай — согрелся', warmFull: 'Ты уже тепло одет и согрет', supWarm: 'ватник и горячий чай', coldDayI: 'Мороз %:', coldNightI: 'Ночью до %:', coldFine: 'в этой форме не замёрзнешь', coldIn: 'в этой форме замёрзнешь минут за %', sup_zilw: 'машина с печкой: ватники, чай, обогрев', veh_zilw: 'ЗИЛ-131 с печкой', supGo_zilw: 'Машина с печкой выехала — держись, скоро согреешься', supHere_zilw: 'Печка на месте: стой рядом — греет. F — ватник и чай' });
Object.assign(NUKE_STR.uk, { cold: 'Тепло', coldLow: 'Ти замерзаєш: руки тремтять. Шукай тепло — машина, вогонь, бліндаж', coldBad: 'Сильний мороз: ледве йдеш. Терміново в тепло!', coldZero: 'Обмороження: здоров’я тане! Грійся — машина з пічкою в постачанні (Y)', warmCab: 'у кабіні', warmStove: 'біля пічки', warmFire: 'біля вогню', warmDug: 'у бліндажі', warmGot: 'Вдягнув ватник під форму й випив гарячого чаю — тепер тепліше на 14°', warmTea: 'Гарячий чай — зігрівся', warmFull: 'Ти вже тепло вдягнений і зігрітий', supWarm: 'ватник і гарячий чай', coldDayI: 'Мороз %:', coldNightI: 'Вночі до %:', coldFine: 'у цій формі не замерзнеш', coldIn: 'у цій формі замерзнеш хвилин за %', sup_zilw: 'машина з пічкою: ватники, чай, обігрів', veh_zilw: 'ЗІЛ-131 з пічкою', supGo_zilw: 'Машина з пічкою виїхала — тримайся, скоро зігрієшся', supHere_zilw: 'Пічка на місці: стій поруч — гріє. F — ватник і чай' });
Object.assign(NUKE_STR.en, { cold: 'Warmth', coldLow: 'You are freezing: your hands shake. Find warmth — a vehicle, a fire, a dugout', coldBad: 'Bitter cold: you can hardly walk. Get warm now!', coldZero: 'Frostbite: health is draining! Get warm — the truck with a stove in the supplies (Y)', warmCab: 'in the cab', warmStove: 'by the stove', warmFire: 'by the fire', warmDug: 'in the dugout', warmGot: 'A padded jacket under the uniform and hot tea — good for 14° more', warmTea: 'Hot tea — warm again', warmFull: 'You are warmly dressed and warm already', supWarm: 'padded jacket and hot tea', coldDayI: 'Frost %:', coldNightI: 'At night down to %:', coldFine: 'you will not freeze in this', coldIn: 'you will freeze in this in about % min', sup_zilw: 'truck with a stove: jackets, tea, warmth', veh_zilw: 'ZIL-131 with a stove', supGo_zilw: 'The truck with the stove is on its way — hold on', supHere_zilw: 'The stove is here: stand close to get warm. F — jacket and tea' });

'use strict';
// ======================= MAPS =======================
// Every mission is fought on its own map. A map is a few shape functions (where the river and the road run, how wide
// the valley is, where hills stand) plus the places built on it: kishlaks, outposts, bases, an airfield, a fortress.
// buildMap() throws the old landscape away and makes the new one; everything else asks heightAt() and MAP.
const WORLD = { size: 4000, n: 400, play: 1850, group: null, ground: null };
WORLD.cell = WORLD.size / WORLD.n;
let HN = WORLD.n + 1, HG = new Float32Array(HN * HN);
// a map sets the size of the world: 4 km for a battle, 26 km for the big war
function worldSize(size, n, play) {
  WORLD.play = play;
  if (WORLD.size === size && WORLD.n === n) return;
  WORLD.size = size; WORLD.n = n; WORLD.cell = size / n; HN = n + 1; HG = new Float32Array(HN * HN);
}
const bump = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));
let MAP = null;
const riverX = z => MAP.river(z), roadX = z => MAP.road(z);

const rvPass = z => 70 * Math.sin(z / 330) + 25 * Math.sin(z / 127 + 1.3);
const rvGreen = z => 130 * Math.sin(z / 520) + 45 * Math.sin(z / 170 + 0.4);
const rvDesert = z => 260 * Math.sin(z / 900 + 0.5);
const rvHigh = z => 60 * Math.sin(z / 420) + 20 * Math.sin(z / 150 + 2);
const rvTown = z => 45 * Math.sin(z / 600 + 1);
const rvValley = z => 90 * Math.sin(z / 480) + 30 * Math.sin(z / 160 + 0.7);
const rvWinter = z => 50 * Math.sin(z / 380 + 0.4) + 18 * Math.sin(z / 140 + 2.2);
const rvForest = z => 70 * Math.sin(z / 420 + 1.1) + 25 * Math.sin(z / 150);
const rvTrench = z => 160 * Math.sin(z / 900 + 0.3);
const rvOasis = z => 120 * Math.sin(z / 760 + 2) + 30 * Math.sin(z / 230);
const rvGorge = z => 55 * Math.sin(z / 290 + 0.8) + 22 * Math.sin(z / 118);
const rvBase = z => -230 + 50 * Math.sin(z / 640);
const rvSalang = z => 80 * Math.sin(z / 560 + 1.7) + 20 * Math.sin(z / 170);
const rvCity = z => -760 + 60 * Math.sin(z / 640 + 0.6);
const rvKandahar = z => 70 * Math.sin(z / 680 + 2.4);
const MAPS = {
  pass: {
    biome: 'mountain', seed: 11, name: { ru: 'Перевал Шайтан', uk: 'Перевал Шайтан' },
    river: rvPass, road: z => rvPass(z) + 42 + 8 * Math.sin(z / 95), width: z => 230 - 110 * bump(z, 20, 200), mount: 1, ends: 1500,
    villages: [{ id: 'v0', z: 430, dx: 105, r: 95 }], posts: [{ id: 'p0', z: -430, dx: -80, r: 32, side: 'sov' }], ruins: [{ id: 'r0', z: 10, dx: -26, r: 28 }],
    bases: { sov: { z: -1080, dx: -60 }, muj: { z: 1080, dx: 70 } },
    points: ['p0', 'r0', 'v0'],
  },
  green: {
    biome: 'green', seed: 23, name: { ru: '«Зелёнка» Баграма', uk: '«Зеленка» Баграма' },
    river: rvGreen, road: z => rvGreen(z) + 95 + 25 * Math.sin(z / 230), width: () => 520, mount: 0.85, ends: 1550, orchards: 1,
    villages: [{ id: 'v0', z: -460, dx: 130, r: 85 }, { id: 'v1', z: 20, dx: -230, r: 100 }, { id: 'v2', z: 470, dx: 150, r: 85 }],
    bases: { sov: { z: -1120, dx: 60 }, muj: { z: 1120, dx: -80 } },
    points: ['v0', 'v1', 'v2'],
  },
  desert: {
    biome: 'desert', seed: 37, name: { ru: 'Аэродром Регистан', uk: 'Аеродром Регістан' },
    river: rvDesert, road: z => 90 * Math.sin(z / 700), width: () => 1050, mount: 0.7, ends: 1650, dunes: 1, dry: 1,
    airfield: { x: 380, z: 0, len: 1500, w: 46 },
    posts: [{ id: 'p0', x: 380 - 120, z: -520, r: 30, side: 'none' }, { id: 'p1', x: 380 + 140, z: 520, r: 30, side: 'none' }],
    villages: [{ id: 'v0', z: 60, dx: -40, r: 70 }],
    bases: { sov: { z: -1150, dx: 0 }, muj: { z: 1150, dx: 0 } },
    points: ['p0', 'tower', 'v0', 'p1'],
  },
  high: {
    biome: 'snow', seed: 51, name: { ru: 'Высокогорье Сафедкох', uk: 'Високогір’я Сафедкох' },
    river: rvHigh, road: z => rvHigh(z) + 55 + 10 * Math.sin(z / 120), width: z => 300 + 60 * Math.sin(z / 300), mount: 1.25, ends: 1500,
    hills: [{ id: 'f0', z: 0, dx: -190, r: 320, h: 45 }],
    forts: [{ id: 'f0', z: 0, dx: -190, r: 34 }],
    villages: [{ id: 'v0', z: 500, dx: 120, r: 85 }], posts: [{ id: 'p0', z: -500, dx: -90, r: 32, side: 'sov' }],
    bases: { sov: { z: -1080, dx: -50 }, muj: { z: 1080, dx: 60 } },
    points: ['p0', 'f0', 'v0'],
  },
  town: {
    biome: 'mountain', seed: 67, name: { ru: 'Город Калабад', uk: 'Місто Калабад' },
    river: rvTown, road: z => rvTown(z) + 70, width: () => 620, mount: 0.9, ends: 1550, orchards: 0.5,
    villages: [{ id: 'town', z: 0, dx: 0, r: 330, dense: 1 }],
    quarters: [{ id: 'q0', z: -230, dx: -130, r: 45 }, { id: 'q1', z: 20, dx: 120, r: 45 }, { id: 'q2', z: 250, dx: -90, r: 45 }],
    bases: { sov: { z: -950, dx: 0 }, muj: { z: 950, dx: 0 } },
    points: ['q0', 'q1', 'q2'],
  },
  valley: {
    biome: 'green', look: 'valley', seed: 83, name: { ru: 'Долина Ширин-Дара', uk: 'Долина Ширін-Дара' },
    river: rvValley, road: z => rvValley(z) + 58 + 10 * Math.sin(z / 110), width: z => 360 + 60 * Math.sin(z / 400), mount: 1.15, ends: 1500, orchards: 0.6, pines: 1, water: 1,
    villages: [{ id: 'v0', z: -60, dx: 120, r: 80 }, { id: 'v1', z: 520, dx: -120, r: 80 }], posts: [{ id: 'p0', z: -520, dx: -90, r: 32, side: 'sov' }], ruins: [{ id: 'r0', z: 250, dx: 40, r: 26 }],
    bases: { sov: { z: -1100, dx: -60 }, muj: { z: 1100, dx: 60 } },
    points: ['p0', 'v0', 'r0', 'v1'],
  },
  winter: {
    biome: 'snow', look: 'winter', seed: 97, name: { ru: 'Зимний перевал Кафир-Кала', uk: 'Зимовий перевал Кафір-Кала' },
    river: rvWinter, road: z => rvWinter(z) + 40 + 8 * Math.sin(z / 90), width: z => 250 + 50 * Math.sin(z / 330), mount: 1.3, ends: 1450, pines: 1, water: 1,
    hills: [{ id: 'r0', z: -80, dx: -150, r: 260, h: 30 }],
    posts: [{ id: 'p0', z: -470, dx: -80, r: 32, side: 'sov' }, { id: 'p1', z: 480, dx: 90, r: 30, side: 'muj' }], ruins: [{ id: 'r0', z: -80, dx: -150, r: 30 }], villages: [{ id: 'v0', z: 170, dx: 95, r: 75 }],
    bases: { sov: { z: -1050, dx: -50 }, muj: { z: 1050, dx: 50 } },
    points: ['p0', 'r0', 'v0', 'p1'],
  },
  oasis: {
    biome: 'desert', look: 'oasis', seed: 109, name: { ru: 'Оазис Чахар-Бург', uk: 'Оазис Чахар-Бург' },
    river: rvOasis, road: z => rvOasis(z) + 80 + 30 * Math.sin(z / 260), width: () => 850, mount: 0.65, ends: 1650, dunes: 1, palms: 1, water: 1, orchards: 0.35,
    villages: [{ id: 'v0', z: -420, dx: -70, r: 80 }, { id: 'v1', z: 80, dx: 140, r: 90 }, { id: 'v2', z: 560, dx: -60, r: 80 }],
    bases: { sov: { z: -1150, dx: 0 }, muj: { z: 1150, dx: 0 } },
    points: ['v0', 'v1', 'v2'],
  },
  forest: {
    biome: 'green', look: 'forest', seed: 131, name: { ru: 'Леса Даре-Нур', uk: 'Ліси Даре-Нур' },
    river: rvForest, road: z => rvForest(z) + 50 + 12 * Math.sin(z / 100), width: z => 330 + 50 * Math.sin(z / 350), mount: 1.2, ends: 1500, pines: 3, forest: 1, water: 1,
    villages: [{ id: 'v0', z: -380, dx: 100, r: 70 }, { id: 'v1', z: 420, dx: -110, r: 70 }], ruins: [{ id: 'r0', z: 20, dx: -30, r: 26 }],
    bases: { sov: { z: -1080, dx: -50 }, muj: { z: 1080, dx: 50 } },
    points: ['v0', 'r0', 'v1'],
  },
  trench: {
    biome: 'mountain', look: 'trench', seed: 149, name: { ru: 'Рубеж Сурх-Тепа', uk: 'Рубіж Сурх-Тепа' },
    river: rvTrench, road: z => rvTrench(z) + 120, width: () => 760, mount: 0.8, ends: 1550, water: 1,
    trenches: [{ id: 't0', z: -430, dx: 0, len: 150 }, { id: 't1', z: 0, dx: 0, len: 170 }, { id: 't2', z: 430, dx: 0, len: 150 }],
    bases: { sov: { z: -1100, dx: 0 }, muj: { z: 1100, dx: 0 } },
    points: ['t0', 't1', 't2'],
  },
  gorge: {   // a narrow gorge with a fast river, a fort on the rock over it
    biome: 'mountain', look: 'valley', seed: 163, name: { ru: 'Ущелье Панджшер', uk: 'Ущелина Панджшер' },
    river: rvGorge, road: z => rvGorge(z) + 44 + 8 * Math.sin(z / 100), width: z => 215 + 55 * Math.sin(z / 260 + 1), mount: 1.45, ends: 1500, pines: 1, water: 1, orchards: 0.3,
    hills: [{ id: 'f0', z: 190, dx: -150, r: 230, h: 42 }], forts: [{ id: 'f0', z: 190, dx: -150, r: 32 }],
    posts: [{ id: 'p0', z: -520, dx: -75, r: 30, side: 'sov' }], ruins: [{ id: 'r0', z: -170, dx: 45, r: 26 }], villages: [{ id: 'v0', z: 560, dx: 95, r: 80 }],
    bases: { sov: { z: -1080, dx: -50 }, muj: { z: 1080, dx: 55 } },
    points: ['p0', 'r0', 'f0', 'v0'],
  },
  airbase: {   // a big air base in a green plain
    biome: 'green', seed: 179, name: { ru: 'Авиабаза Шинданд', uk: 'Авіабаза Шинданд' },
    river: rvBase, road: z => rvBase(z) + 150 + 20 * Math.sin(z / 300), width: () => 1000, mount: 0.75, ends: 1650, orchards: 0.7, water: 1,
    airfield: { x: 360, z: 0, len: 1500, w: 46 },
    posts: [{ id: 'p0', x: 360 - 130, z: -540, r: 30, side: 'none' }], villages: [{ id: 'v0', z: 90, dx: -60, r: 85 }, { id: 'v1', z: 600, dx: 40, r: 80 }],
    bases: { sov: { z: -1150, dx: 0 }, muj: { z: 1150, dx: 0 } },
    points: ['p0', 'tower', 'v0', 'v1'],
  },
  salang: {   // trench lines in the snow
    biome: 'snow', look: 'winter', seed: 191, name: { ru: 'Окопы Саланга', uk: 'Окопи Салангу' },
    river: rvSalang, road: z => rvSalang(z) + 100, width: () => 470, mount: 1.2, ends: 1500, pines: 1, water: 1,
    trenches: [{ id: 't0', z: -430, dx: 0, len: 150 }, { id: 't1', z: 180, dx: 0, len: 160 }], ruins: [{ id: 'r0', z: -130, dx: -60, r: 28 }], posts: [{ id: 'p0', z: 500, dx: 70, r: 30, side: 'muj' }],
    bases: { sov: { z: -1080, dx: 0 }, muj: { z: 1080, dx: 0 } },
    points: ['t0', 'r0', 't1', 'p0'],
  },
  kandahar: {   // a desert city, fought over at night
    biome: 'desert', look: 'oasis', seed: 211, night: 1, name: { ru: 'Ночной Кандагар', uk: 'Нічний Кандагар' },
    river: rvKandahar, road: z => rvKandahar(z) + 75, width: () => 800, mount: 0.7, ends: 1600, palms: 1, dry: 1, orchards: 0.25,
    villages: [{ id: 'town', z: 0, dx: 0, r: 300, dense: 1 }, { id: 'v1', z: 560, dx: 60, r: 80 }],
    quarters: [{ id: 'q0', z: -200, dx: 110, r: 45 }, { id: 'q1', z: 30, dx: -120, r: 45 }, { id: 'q2', z: 230, dx: 90, r: 45 }],
    bases: { sov: { z: -1000, dx: 0 }, muj: { z: 1050, dx: 0 } },
    points: ['q0', 'q1', 'q2', 'v1'],
  },
  city: {   // Kabul: paved streets and high blocks of flats (city.js)
    biome: 'mountain', seed: 241, name: { ru: 'Кабул, город', uk: 'Кабул, місто', en: 'Kabul, the city' },
    river: rvCity, road: z => 34 * smooth(560, 900, Math.abs(z)) * Math.sin(z / 260), width: () => 1500, mount: 0.95, ends: 1600, water: 1,
    cities: [{ id: 'city', z: 0, dx: 0, r: 545 }],
    villages: [{ id: 'o0', z: -230, dx: -440, r: 88 }, { id: 'o1', z: 60, dx: -445, r: 80 }, { id: 'o2', z: -40, dx: 440, r: 88 }, { id: 'o3', z: 260, dx: 435, r: 80 }],   // clay houses on the outskirts
    quarters: [{ id: 'q0', z: -220, dx: -55, r: 34 }, { id: 'q1', z: -8, dx: -34, r: 34 }, { id: 'q2', z: 78, dx: -55, r: 32 }, { id: 'q3', z: 330, dx: 55, r: 34 }],
    bases: { sov: { z: -1090, dx: 0 }, muj: { z: 1090, dx: 0 } },
    points: ['q0', 'q1', 'q2', 'q3'],
  },
  ocean: {   // the desert coast of the Arabian Sea: everything east of sea.x is open water (sea.js)
    biome: 'desert', look: 'coast', seed: 227, name: { ru: 'Берег Макран', uk: 'Берег Макран', en: 'Makran Coast' },
    river: z => -200 + 40 * Math.sin(z / 350), road: z => 60 * Math.sin(z / 420), width: () => 800, mount: 0.8, ends: 1600, dunes: 1, palms: 1, dry: 1,
    sea: { y: 0, x: z => 430 + 40 * Math.sin(z / 310) + 14 * Math.sin(z / 97) + 230 * bump(z, 250, 130), mole: -150, cape: 250 },
    posts: [{ id: 'p0', z: -540, dx: -75, r: 30, side: 'sov' }, { id: 'c0', x: 560, z: 250, r: 30, side: 'none' }], villages: [{ id: 'v0', x: 230, z: -150, r: 80 }, { id: 'v1', z: 620, dx: 90, r: 80 }],
    bases: { sov: { z: -1120, dx: 0 }, muj: { z: 1120, dx: 0 } },
    points: ['p0', 'v0', 'c0', 'v1'],
  },
};
// ---- the big war: every valley stretched to 25 x 25 km ----
// The places of the battle stay in the middle; up and down the valley new kishlaks, outposts, ruins, hill forts and
// trench lines stand every 1.7 km or so, each one a capture point. The bases sit at the two far ends.
const WAR_SIZE = 26000, WAR_N = 2048, WAR_PLAY = 12400;
function warMapDef(id) {
  const B = MAPS[id];
  let s = B.seed * 7919 + 17; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const cp = a => (a || []).map(o => Object.assign({}, o));
  const D = Object.assign({}, B, { base: id, atmo: id, big: true, size: WAR_SIZE, n: WAR_N, play: WAR_PLAY, ends: WAR_PLAY - 400, width: z => B.width(z) * 2.2,
    villages: cp(B.villages), posts: cp(B.posts), ruins: cp(B.ruins), forts: cp(B.forts), hills: cp(B.hills), quarters: cp(B.quarters), trenches: cp(B.trenches),
    bases: { sov: { z: -(WAR_PLAY - 900), dx: B.bases.sov.dx }, muj: { z: WAR_PLAY - 900, dx: B.bases.muj.dx } } });
  // where the battle's own points are, to keep them in order from north to south
  const zOf = pid => { for (const k of ['villages', 'posts', 'ruins', 'forts', 'quarters', 'trenches']) { const o = (B[k] || []).find(o => o.id === pid); if (o) return o.z; } return B.airfield ? B.airfield.z + 20 : 0; };
  const pts = B.points.map(pid => ({ id: pid, z: zOf(pid) }));
  // three columns across the 25 km: west, the valley road in the middle, east; three rows each side of the middle
  let n = 0;
  for (const sg of [-1, 1]) for (let k = 1; k <= 3; k++) for (const col of [-1, 0, 1]) {
    const z = sg * (3000 + (k - 1) * 3100 + rnd() * 500) + col * (rnd() - 0.5) * 1200, id = 'w' + n++, j = k + col + 1;
    let side = rnd() < 0.5 ? 1 : -1, cx = col * (6200 + rnd() * 1600); if (B.sea) { side = -1; cx = col > 0 ? -cx * 0.5 : cx; }   // (by the sea all three columns are on the land)
      // the column's x; the middle one keeps to the road
    const at = off => col ? cx - B.road(z) + (rnd() - 0.5) * 400 : side * off;   // places are laid relative to the road
    const kind = B.trenches && col === 0 ? (k % 2 ? 'trench' : 'village') : id === 'w0' && B.airfield ? 'post'
      : (B.forts || B.hills) && j % 3 === 1 ? 'fort' : B.villages && B.villages.some(v => v.dense) && j % 4 === 0 ? 'town' : ['village', 'post', 'ruins'][j % 3];
    if (kind === 'trench') D.trenches.push({ id, z, dx: 0, len: 160 });
    else if (kind === 'fort') { const dx = at(150 + rnd() * 80); D.hills.push({ id, z, dx, r: 300, h: 40 }); D.forts.push({ id, z, dx, r: 32 }); }
    else if (kind === 'town') D.villages.push({ id, z, dx: at(40), r: 170, dense: 1 });
    else if (kind === 'village') D.villages.push({ id, z, dx: at(130 + rnd() * 140), r: 75 + rnd() * 30 });
    else if (kind === 'post') D.posts.push({ id, z, dx: at(80 + rnd() * 90), r: 30, side: sg < 0 ? 'sov' : 'muj' });
    else D.ruins.push({ id, z, dx: at(30 + rnd() * 60), r: 28 });
    pts.push({ id, z, x: col });
  }
  // the line between the two armies runs across the whole width: nobody's places on both flanks too, not only the battle's own in the middle by the river
  for (const [i, c] of [-7300, -3500, 3500, 7300].entries()) {
    const id = 'f' + i, z = (rnd() - 0.5) * 1500, cx = (B.sea ? [-8000, -6000, -4000, -2200][i] : c) + (rnd() - 0.5) * 900, dx = cx - B.road(z);
    if (i % 2) D.posts.push({ id, z, dx, r: 30, side: 'none' }); else D.villages.push({ id, z, dx, r: 80 + rnd() * 25 });
    pts.push({ id, z, x: Math.sign(cx) * (Math.abs(c) > 5000 ? 2 : 1) });
  }
  pts.sort((a, b) => Math.round(a.z / 1500) - Math.round(b.z / 1500) || (a.x || 0) - (b.x || 0) || a.z - b.z);   // north to south, west to east in a row
  D.points = pts.map(p => p.id);
  D.ptZ = pts.map(p => p.z);
  return D;
}
for (const id of Object.keys(MAPS)) MAPS[id + '_war'] = warMapDef(id);

// ---- vegetation that hides a man: bushes, trees, pines; asked by the player's concealment ----
const VEG = new Map(), VEGS = 8, VEGM = [];   // VEGM: the vegetation tiles, hidden when far away
function vegAdd(x, z, r, w) { const k = Math.floor(x / VEGS) * 10007 + Math.floor(z / VEGS); if (!VEG.has(k)) VEG.set(k, []); VEG.get(k).push([x, z, r, w]); }
function coverAt(x, z) {
  let bush = 0;
  const gx = Math.floor(x / VEGS), gz = Math.floor(z / VEGS);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [vx, vz, r, w] of VEG.get((gx + i) * 10007 + gz + j) || []) {
    const d = Math.hypot(x - vx, z - vz); if (d < r + 0.4) bush = Math.max(bush, w * (1 - smooth(r * 0.6, r + 0.4, d)));
  }
  let grass = 0;
  const G = typeof GRASS !== 'undefined' ? GRASS.base || 0 : 0;
  if (G > 0 && Math.abs(x - roadX(z)) > 4.5 && normalAt(x, z, _v1).y > 0.8) {
    const patch = noise2(x * 0.045, z * 0.045) * 0.5 + 0.5 + noise2(x * 0.2, z * 0.2) * 0.2;
    grass = Math.min(1, G * 1.5) * smooth(0.25, 0.6, patch);
  }
  return { bush, grass };
}
// resolve the places of a map into world positions
function placeXZ(p) { return { x: p.x !== undefined ? p.x : roadX(p.z) + (p.dx || 0), z: p.z }; }

// ---- the shape of the ground ----
function floorH(x, z) {
  const d = Math.abs(x - riverX(z)), W = MAP.width(z);
  let h = fbm(x / 260 + 7, z / 260, 4) * 7 + (MAP.big ? Math.min(d, W * 2) : d) / W * 7 - (MAP.dry ? 1.5 : 4) * (1 - smooth(3, MAP.dry ? 30 : 16, d));   // a wet river is deep enough in the middle to swim
  if (MAP.big) h += (fbm(x / 1700 - 4, z / 1700 + 9, 3) * 38 + 20) * smooth(W * 0.5, W * 2.2, d);   // the open country rolls in long low swells
  if (MAP.dunes) h += (fbm(x / 140 + 3, z / 90, 3) * 10 + ridged(x / 300, z / 300, 2) * 4) * smooth(20, 80, d);
  return MAP.sea ? seaFloor(x, z, h) : h;
}
function hillsAt(x, z) { let h = 0; for (const H of MAP._hills) { const dh = Math.hypot(x - H.x, z - H.z); if (dh < H.r) h += H.h * smooth(H.r, H.r * 0.25, dh); } return h; }
function rawH(x, z) {
  const W = MAP.width(z), d = Math.abs(x - riverX(z));
  let m;
  if (MAP.big) {
    // the big map is open country 25 km wide: mountain massifs stand apart with plains and passes between them,
    // never on the river, never on a place; a wall of mountains only at the edge of the world
    m = smooth(0.05, 0.3, fbm(x / 3100 + 11, z / 3100 - 5, 3)) * smooth(W * 0.6, W * 2.4, d);
    if (m > 0) for (const F of MAP._flat) { const df = Math.hypot(x - F.x, z - F.z); if (df < F.r + 900) m *= smooth(F.r + 120, F.r + 900, df); }
    m = Math.max(m, smooth(WORLD.play - 500, WORLD.play + 200, Math.max(Math.abs(x), Math.abs(z))));
  } else m = smooth(W * 0.45, W * 1.9, d);
  m = Math.max(m, smooth(MAP.ends, MAP.ends + 300, Math.abs(z)));
  if (MAP.sea) m *= smooth(-120, -420, x - MAP.sea.x(z));   // no mountains in the sea
  let h = floorH(x, z);
  if (m > 0) h += MAP.mount * (m ** 1.35 * (130 + 300 * ridged(x / 520 + 3, z / 520, 6)) + fbm(x / 70, z / 70, 4) * 20 * m);
  h += hillsAt(x, z);
  // the road is cut level into the slope
  const rd = Math.abs(x - roadX(z)); if (rd < 16) h = lerp(h, floorH(roadX(z), z) + hillsAt(roadX(z), z) + 0.6, 1 - smooth(5, 16, rd));
  if (MAP.fields) h = aeroCap(x, z, h);   // js/aero.js: the approaches to the runways are kept clear
  // flat ground under every place
  for (const F of MAP._flat) {
    const df = Math.hypot(x - F.x, z - F.z); if (df > F.r + F.e) continue;
    h = lerp(h, F.h + fbm(x / 60, z / 60, 2) * F.rough, 1 - smooth(F.r, F.r + F.e, df));
  }
  if (MAP.airfield) {
    const A = MAP.airfield, ax = Math.abs(x - A.x - 50) - 150, az = Math.abs(z - A.z) - A.len / 2 - 60, e = Math.max(ax, az);
    if (e < 120) h = lerp(h, A.h, 1 - smooth(0, 120, e));
  }
  if (MAP.fields) h = aeroLevel(x, z, h);
  return h;
}
// the height grid: everything that stands on the ground asks heightAt(), which matches the drawn triangles
function heightAt(x, z) {
  const fx = clamp((x + WORLD.size / 2) / WORLD.cell, 0, WORLD.n - 0.001), fz = clamp((z + WORLD.size / 2) / WORLD.cell, 0, WORLD.n - 0.001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * HN + i;
  // same split as the PlaneGeometry triangles
  if (u + v < 1) return HG[k] + (HG[k + 1] - HG[k]) * u + (HG[k + HN] - HG[k]) * v;
  return HG[k + HN + 1] + (HG[k + HN] - HG[k + HN + 1]) * (1 - u) + (HG[k + 1] - HG[k + HN + 1]) * (1 - v);
}
function normalAt(x, z, out = V3()) { const e = 1.5; return out.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize(); }

// ======================= BUILDINGS =======================
// axis-aligned boxes that stop people, vehicles and bullets
const BLD = [];
const geoBatch = new Map();   // material -> geometries to merge
function addGeo(mat, g) { if (!geoBatch.has(mat)) geoBatch.set(mat, []); geoBatch.get(mat).push(g); }
// a box whose texture is laid in metres, so a long wall and a small hut have the same brick size
function boxM(w, h, d, x, y, z, ry = 0, tile = 2.5) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const sw = ax > 0.5 ? d : w, sh = ay > 0.5 ? d : h;
    uv.setXY(i, uv.getX(i) * sw / tile, uv.getY(i) * sh / tile);
  }
  if (ry) g.rotateY(ry);
  g.translate(x, y, z); return g;
}
function solid(x0, x1, z0, z1, y0, y1, kind = 'wall') { const b = { x0, x1, z0, z1, y0, y1, kind }; BLD.push(b); return b; }
const MAT = {
  adobe: new THREE.MeshStandardMaterial({ map: tex('clay_plaster'), normalMap: tex('clay_plaster_n', 1, false), roughness: 0.95, color: 0xfff4e6 }),
  adobeDark: new THREE.MeshStandardMaterial({ map: tex('clay_plaster'), normalMap: tex('clay_plaster_n', 1, false), roughness: 0.95, color: 0xeadcc6 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x1b1612, roughness: 1 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x5a4330, roughness: 0.9 }),
  canvas: new THREE.MeshStandardMaterial({ color: 0x6b6849, roughness: 0.95 }),
  sand: new THREE.MeshStandardMaterial({ roughness: 1, color: 0xb9a37f, map: canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#9c8763'; c.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) for (let k = 0; k < 4; k++) {
      const x = k * 64 + (r % 2) * 32, y = r * 32;
      const gr = c.createRadialGradient(x + 32, y + 16, 4, x + 32, y + 16, 34); gr.addColorStop(0, '#cdb88f'); gr.addColorStop(1, '#6f5d40');
      c.fillStyle = gr; c.beginPath(); c.ellipse(x + 32, y + 16, 30, 14, 0, 0, Math.PI * 2); c.fill();
    }
  }) }),
  earth: new THREE.MeshStandardMaterial({ map: tex('dry_ground_rocks'), roughness: 1, color: 0xcfb995 }),
  concrete: new THREE.MeshStandardMaterial({ map: tex('clay_plaster'), roughness: 0.9, color: 0xb8b4aa }),
  asphalt: new THREE.MeshStandardMaterial({ map: tex('gravel_road'), roughness: 1, color: 0x6a665e, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x7d8274, roughness: 0.6, metalness: 0.5 }),
  stone: new THREE.MeshStandardMaterial({ map: tex('rock_face_03', 0.5), normalMap: tex('rock_face_03_n', 0.5, false), roughness: 0.95, color: 0xd8c6a8 }),
  crate: new THREE.MeshStandardMaterial({ color: 0x4f5634, roughness: 0.85, map: tex('green_metal_rust'), normalMap: tex('green_metal_rust_n', 1, false) }),
};
// a house of sun-dried clay: flat roof on poplar beams, a dark doorway and small windows
function house(x, z, w, d, h, rot) {
  const ry = rot ? Math.PI / 2 : 0, W = rot ? d : w, D = rot ? w : d, y = heightAt(x, z) - 0.4;
  addGeo(MAT.adobe, boxM(w, h + 0.4, d, x, y + (h + 0.4) / 2, z, ry));
  addGeo(MAT.adobeDark, boxM(w + 0.25, 0.35, d + 0.25, x, y + h + 0.55, z, ry));   // the parapet of the roof
  for (let k = -w / 2 + 0.6; k < w / 2; k += 0.9) {   // beam ends sticking out of the long wall
    const g = new THREE.CylinderGeometry(0.09, 0.09, 0.5, 5);
    if (rot) { g.rotateZ(Math.PI / 2); g.translate(x + W / 2 + 0.2, y + h + 0.1, z + k); }
    else { g.rotateX(Math.PI / 2); g.translate(x + k, y + h + 0.1, z + D / 2 + 0.2); }
    addGeo(MAT.wood, g);
  }
  const face = (u, yy, ww, hh) => { const g = new THREE.PlaneGeometry(ww, hh); if (rot) { g.rotateY(Math.PI / 2); g.translate(x + W / 2 + 0.02, yy, z + u); } else g.translate(x + u, yy, z + D / 2 + 0.02); addGeo(MAT.dark, g); };
  face(-w * 0.2, y + 0.4 + 1.0, 1.1, 2.0); face(w * 0.22, y + 0.4 + 1.6, 0.6, 0.6); if (w > 7) face(-w * 0.42, y + 0.4 + 1.6, 0.5, 0.5);
  solid(x - W / 2, x + W / 2, z - D / 2, z + D / 2, y, y + h + 0.7, 'house');
}
// a compound wall (duval) with a gate gap
function duval(x0, z0, x1, z1, gapAt = -1, H = 2.7, mat = MAT.adobeDark, T = 0.6) {
  const len = Math.hypot(x1 - x0, z1 - z0), along = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const segs = gapAt < 0 ? [[0, len]] : [[0, gapAt - 1.8], [gapAt + 1.8, len]];
  for (const [a, b] of segs) {
    if (b - a < 0.5) continue;
    const m = (a + b) / 2, l = b - a, cx = along ? Math.min(x0, x1) + m : x0, cz = along ? z0 : Math.min(z0, z1) + m;
    const y = Math.min(heightAt(cx - (along ? l / 2 : 0), cz - (along ? 0 : l / 2)), heightAt(cx + (along ? l / 2 : 0), cz + (along ? 0 : l / 2)), heightAt(cx, cz)) - 0.5;
    addGeo(mat, boxM(along ? l : T, H + 0.5, along ? T : l, cx, y + (H + 0.5) / 2, cz));
    solid(cx - (along ? l / 2 : T / 2), cx + (along ? l / 2 : T / 2), cz - (along ? T / 2 : l / 2), cz + (along ? T / 2 : l / 2), y, y + H + 0.5, 'wall');
  }
}
const TREES = [];   // [x, z, kind]
const PLACES = {};  // id -> { x, z, r, kind, spots: [] }
// ---- a kishlak: walled compounds, a mosque, orchards ----
function buildVillage(V) {
  const { x: vx, z: vz } = placeXZ(V), N = V.dense ? 7 : 2, step = V.dense ? 36 : 38;
  const P = PLACES[V.id] = { x: vx, z: vz, r: V.r, kind: 'village', spots: [] };
  for (let gx = -N; gx <= N; gx++) for (let gz = -N; gz <= N; gz++) {
    if (Math.hypot(gx, gz) * step > V.r * 0.95 || srand() < 0.12) continue;
    const S = 20 + srand() * 6, cx = vx + gx * step + (srand() - 0.5) * 8, cz = vz + gz * step + (srand() - 0.5) * 8;
    if (Math.abs(cx - roadX(cz)) < 20 || Math.abs(cx - riverX(cz)) < (AT.wl ? 44 : 18)) continue;
    const h = S / 2, gate = Math.floor(srand() * 4), gp = S / 2 + (srand() - 0.5) * 6;
    duval(cx - h, cz - h, cx + h, cz - h, gate === 0 ? gp : -1); duval(cx - h, cz + h, cx + h, cz + h, gate === 1 ? gp : -1);
    duval(cx - h, cz - h, cx - h, cz + h, gate === 2 ? gp : -1); duval(cx + h, cz - h, cx + h, cz + h, gate === 3 ? gp : -1);
    const hw = 7 + srand() * 4, hd = 5 + srand() * 1.5, hh = 3 + srand() * 0.6, side = (gate + 1 + Math.floor(srand() * 3)) % 4;
    if (side < 2) house(cx + (srand() - 0.5) * (S - hw - 2), cz + (side === 0 ? -h + hd / 2 + 0.6 : h - hd / 2 - 0.6), hw, hd, hh, false);
    else house(cx + (side === 2 ? -h + hd / 2 + 0.6 : h - hd / 2 - 0.6), cz + (srand() - 0.5) * (S - hw - 2), hw, hd, hh, true);
    if (srand() < 0.5) house(cx + (srand() - 0.5) * 4, cz + (srand() - 0.5) * 4, 5, 5, 2.8 + srand() * 2.4, srand() < 0.5);
    for (let t = 0; t < 3; t++) TREES.push([cx + (srand() - 0.5) * (S - 6), cz + (srand() - 0.5) * (S - 6), srand() < 0.5 ? 1 : 0]);
    P.spots.push(V3(cx, 0, cz), V3(cx + h - 2, 0, cz + h - 2), V3(cx - h + 2, 0, cz - h + 2));
  }
  // the mosque: a larger hall with a small dome and a squat minaret
  const mx = vx + 14, mz = vz + 6;
  if (Math.abs(mx - roadX(mz)) > 22) {
    house(mx, mz, 12, 9, 4.2, false);
    const y = heightAt(mx, mz);
    const dome = new THREE.SphereGeometry(2.8, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2); dome.translate(mx, y + 4.6, mz); addGeo(MAT.adobe, dome);
    const mi = new THREE.CylinderGeometry(1.1, 1.4, 10, 12); mi.translate(mx + 7.5, y + 5, mz - 3); addGeo(MAT.adobe, mi);
    const mt = new THREE.ConeGeometry(1.3, 1.8, 12); mt.translate(mx + 7.5, y + 10.9, mz - 3); addGeo(MAT.adobeDark, mt);
    solid(mx + 6.4, mx + 8.6, mz - 4.1, mz - 1.9, y, y + 10, 'house');
  }
  for (let k = 0; k < V.r * 1.4; k++) { const a = srand() * Math.PI * 2, r = V.r * (0.3 + srand() * 1.1); TREES.push([vx + Math.cos(a) * r, vz + Math.sin(a) * r, srand() < 0.35 ? 0 : 1]); }
}
// ---- an outpost: a ring of sandbags, tents, a watchtower, an ammo dump, a red flag ----
const FLAGS = [];
function buildPost(Pd, big = false) {
  const { x, z } = placeXZ(Pd), R = Pd.r, y = heightAt(x, z);
  const P = PLACES[Pd.id] = { x, z, r: R + 8, kind: 'post', spots: [] };
  for (let a = 0; a < Math.PI * 2; a += Math.PI / (R / 2.2)) {
    if (Math.abs(wrapA(a - 0.35)) < 0.14) continue;   // the way in
    const px = x + Math.cos(a) * R, pz = z + Math.sin(a) * R, py = heightAt(px, pz);
    const g = new THREE.BoxGeometry(7, 1.5, 1.2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.5, uv.getY(i) * 1.2);
    g.rotateY(-a + Math.PI / 2); g.translate(px, py + 0.55, pz); addGeo(MAT.sand, g);
    solid(px - 2.2, px + 2.2, pz - 2.2, pz + 2.2, py - 1, py + 1.3, 'sandbag');
    if (P.spots.length < 12 && srand() < 0.4) P.spots.push(V3(x + Math.cos(a) * (R - 2), 0, z + Math.sin(a) * (R - 2)));
  }
  const tents = big ? [[-9, -6], [-9, 6], [9, 8], [-20, 0]] : [[-9, -6], [-9, 6]];
  for (const [tx, tz] of tents) {
    const ty = heightAt(x + tx, z + tz);
    addGeo(MAT.canvas, boxM(8, 1.6, 5, x + tx, ty + 0.8, z + tz));
    const roof = new THREE.CylinderGeometry(3.3, 3.3, 8, 3, 1); roof.rotateZ(Math.PI / 2); roof.rotateX(Math.PI); roof.scale(1, 0.6, 0.78); roof.translate(x + tx, ty + 2.3, z + tz); addGeo(MAT.canvas, roof);
    solid(x + tx - 4, x + tx + 4, z + tz - 2.5, z + tz + 2.5, ty, ty + 3.4, 'tent');
  }
  { const tx = x + R * 0.55, tz = z - R * 0.5, ty = heightAt(tx, tz);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) addGeo(MAT.wood, boxM(0.25, 7, 0.25, tx + a * 1.4, ty + 3.5, tz + b * 1.4));
    addGeo(MAT.wood, boxM(3.6, 0.2, 3.6, tx, ty + 6.5, tz)); addGeo(MAT.sand, boxM(3.6, 1, 0.5, tx, ty + 7.1, tz + 1.6)); addGeo(MAT.sand, boxM(3.6, 1, 0.5, tx, ty + 7.1, tz - 1.6));
    addGeo(MAT.wood, boxM(4, 0.15, 4, tx, ty + 9.2, tz)); solid(tx - 1.6, tx + 1.6, tz - 1.6, tz + 1.6, ty, ty + 9.3, 'tower'); P.tower = V3(tx, ty + 6.7, tz); }
  const dx = x + 4, dz = z - R * 0.45, dy = heightAt(dx, dz);
  for (let i = 0; i < 14; i++) { const cx = dx + (i % 4) * 1.3 - 2, cz = dz + Math.floor(i / 4) * 0.9 - 1.3, lv = i % 3 === 0 ? 1 : 0; addGeo(MAT.crate, boxM(1.2, 0.6, 0.8, cx, dy + 0.3 + lv * 0.6, cz)); }
  solid(dx - 2.8, dx + 2.8, dz - 2, dz + 2, dy, dy + 1.3, 'depot');
  addGeo(MAT.wood, boxM(0.12, 8, 0.12, x, y + 4, z)); FLAGS.push({ x, z, y: y + 7.4, place: Pd.id });
  return P;
}
// ---- ruins: broken walls of an old caravanserai ----
function buildRuins(R) {
  const { x, z } = placeXZ(R), P = PLACES[R.id] = { x, z, r: R.r, kind: 'ruins', spots: [] };
  const S = R.r * 0.8;
  for (const [x0, z0, x1, z1] of [[-S, -S, S, -S], [-S, S, S, S], [-S, -S, -S, S], [S, -S, S, S]]) {
    const n = 5; for (let i = 0; i < n; i++) { if (srand() < 0.35) continue; const a = i / n, b = (i + 0.7) / n; duval(x + lerp(x0, x1, a), z + lerp(z0, z1, a), x + lerp(x0, x1, b), z + lerp(z0, z1, b), -1, 1.4 + srand() * 2.4, MAT.stone, 0.9); }
  }
  for (let i = 0; i < 8; i++) P.spots.push(V3(x + (srand() - 0.5) * S * 1.6, 0, z + (srand() - 0.5) * S * 1.6));
}
// ---- a trench line across the valley: earth parapets both sides, sandbag nests, log dugouts, wire, craters ----
function buildTrench(T) {
  const { x, z } = placeXZ(T), L = T.len || 150, P = PLACES[T.id] = { x, z, r: 75, kind: 'trench', spots: [] }, rx = roadX(z);
  const seg = 10;
  for (let cx = x - L; cx < x + L; cx += seg) {
    const nx = cx + seg, mid = (cx + nx) / 2;
    if (Math.abs(mid - rx) < 9) continue;   // the road goes through
    const k = Math.round((cx - x + L) / seg), off = (k % 4 === 1 || k % 4 === 2) ? 3 : 0, zz = z + off;
    duval(cx, zz - 1.4, nx, zz - 1.4, -1, 1.05, MAT.earth, 1.1);
    duval(cx, zz + 1.4, nx, zz + 1.4, -1, 1.05, MAT.earth, 1.1);
    const y = heightAt(mid, zz);
    for (const s of [-1, 1]) if (srand() < 0.6) for (let i = 0; i < 2; i++) addGeo(MAT.sand, boxM(seg * 0.8, 0.28, 0.55, mid, y + 0.68 + i * 0.28, zz + s * 1.4 + s * 0.1, 0, 1));
    P.spots.push(V3(mid + (srand() - 0.5) * 4, 0, zz));
    if (k % 5 === 2) {   // a machine-gun nest: a ring of sandbags out in front
      for (const s of [-1, 1]) { const nz = zz + s * 4.2; for (let i = 0; i < 3; i++) addGeo(MAT.sand, boxM(3.2, 0.3, 0.6, mid, heightAt(mid, nz) + 0.15 + i * 0.3, nz, 0, 1)); solid(mid - 1.6, mid + 1.6, nz - 0.3, nz + 0.3, heightAt(mid, nz) - 0.5, heightAt(mid, nz) + 0.9, 'wall'); }
    }
    if (k % 7 === 3) {   // a dugout behind the line: log roof under a heap of earth
      const dz = zz + (k % 2 ? 6 : -6), dy = heightAt(mid, dz);
      addGeo(MAT.wood, boxM(4.4, 0.35, 3.4, mid, dy + 1.25, dz)); addGeo(MAT.earth, boxM(5, 0.6, 4, mid, dy + 1.7, dz));
      for (const s of [-1, 1]) addGeo(MAT.wood, boxM(0.25, 1.2, 3.2, mid + s * 2, dy + 0.55, dz));
      addGeo(MAT.dark, boxM(1.2, 1.0, 0.05, mid, dy + 0.55, dz + (k % 2 ? -1.72 : 1.72)));
      solid(mid - 2.2, mid + 2.2, dz - 1.6, dz + 1.6, dy - 0.5, dy + 2, 'wall');
    }
  }
  // barbed wire on stakes before both faces, with gaps
  for (const s of [-1, 1]) {
    const wz = z + s * 18;
    for (let cx = x - L; cx < x + L; cx += 3) {
      if (Math.abs(cx - rx) < 9 || srand() < 0.12) continue;
      const h = heightAt(cx, wz);
      addGeo(MAT.wood, boxM(0.08, 1.2, 0.08, cx, h + 0.5, wz));
      for (let i = 0; i < 3; i++) addGeo(MAT.metal, boxM(3, 0.02, 0.02, cx + 1.5, h + 0.3 + i * 0.35, wz + (i - 1) * 0.15));
    }
  }
  // shell holes all over the line
  for (let i = 0; i < 26; i++) {
    const cx = x + (srand() - 0.5) * L * 2.2, cz = z + (srand() - 0.5) * 70, r = 1.5 + srand() * 2.5;
    if (Math.abs(cx - rx) < 8) continue;
    const g = new THREE.TorusGeometry(r, r * 0.3, 4, 14); g.rotateX(Math.PI / 2); g.scale(1, 0.5, 1); g.translate(cx, heightAt(cx, cz) + 0.05, cz); addGeo(MAT.earth, g);
    const c = new THREE.CircleGeometry(r * 0.9, 12); c.rotateX(-Math.PI / 2); c.translate(cx, heightAt(cx, cz) + 0.08, cz); addGeo(MAT.dark, c);
  }
}
// ---- a fortress (qala) on a hill: high walls and round corner towers ----
function buildFort(F) {
  const { x, z } = placeXZ(F), S = F.r, P = PLACES[F.id] = { x, z, r: S + 10, kind: 'fort', spots: [] };
  duval(x - S, z - S, x + S, z - S, S); duval(x - S, z + S, x + S, z + S, -1, 4.5, MAT.adobeDark, 1.2);
  duval(x - S, z - S, x - S, z + S, S, 4.5, MAT.adobeDark, 1.2); duval(x + S, z - S, x + S, z + S, -1, 4.5, MAT.adobeDark, 1.2);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const tx = x + a * S, tz = z + b * S, ty = heightAt(tx, tz) - 0.5;
    const g = new THREE.CylinderGeometry(3.2, 3.8, 9, 14); g.translate(tx, ty + 4.5, tz); addGeo(MAT.adobe, g);
    solid(tx - 3, tx + 3, tz - 3, tz + 3, ty, ty + 9, 'tower');
  }
  house(x, z + 4, 14, 8, 5, false); house(x - 14, z - 12, 8, 6, 3.5, true);
  for (let i = 0; i < 10; i++) P.spots.push(V3(x + (srand() - 0.5) * S * 1.5, 0, z + (srand() - 0.5) * S * 1.5));
}
// ---- an airfield: runway, taxiway, hangars, a control tower, revetments ----
function buildAirfield(A) {
  const y = A.h;
  addGeo(MAT.asphalt, boxM(A.w, 0.3, A.len, A.x, y + 0.05, A.z, 0, 8));
  addGeo(MAT.asphalt, boxM(18, 0.3, A.len * 0.8, A.x + 75, y + 0.05, A.z, 0, 8));
  for (let i = -3; i <= 3; i++) addGeo(MAT.asphalt, boxM(60, 0.3, 14, A.x + 40, y + 0.05, A.z + i * A.len * 0.12, 0, 8));
  for (let i = -2; i <= 2; i++) {   // arched hangars
    const hz = A.z + i * 110, hx = A.x + 130;
    const g = new THREE.CylinderGeometry(11, 11, 28, 16, 1, true, 0, Math.PI); g.rotateZ(Math.PI / 2); g.rotateY(Math.PI / 2); g.translate(hx, y, hz); addGeo(MAT.metal, g);
    addGeo(MAT.concrete, boxM(22, 0.6, 1, hx, y + 0.3, hz + 14));
    solid(hx - 11, hx + 11, hz - 14, hz - 12, y, y + 11, 'hangar'); solid(hx - 11, hx - 9, hz - 14, hz + 14, y, y + 8, 'hangar'); solid(hx + 9, hx + 11, hz - 14, hz + 14, y, y + 8, 'hangar');
  }
  for (let i = -4; i <= 4; i += 2) {   // sandbag revetments on the far side
    const rx = A.x - 70, rz = A.z + i * 140;
    addGeo(MAT.sand, boxM(1.5, 2.5, 26, rx - 12, y + 1.25, rz)); addGeo(MAT.sand, boxM(1.5, 2.5, 26, rx + 12, y + 1.25, rz)); addGeo(MAT.sand, boxM(24, 2.5, 1.5, rx, y + 1.25, rz - 13));
    solid(rx - 13, rx - 11, rz - 13, rz + 13, y, y + 2.5, 'sandbag'); solid(rx + 11, rx + 13, rz - 13, rz + 13, y, y + 2.5, 'sandbag'); solid(rx - 12, rx + 12, rz - 14, rz - 12, y, y + 2.5, 'sandbag');
  }
  // control tower
  const tx = A.x + 95, tz = A.z + 20;
  addGeo(MAT.concrete, boxM(12, 8, 12, tx, y + 4, tz)); addGeo(MAT.concrete, boxM(5, 8, 5, tx, y + 12, tz)); addGeo(MAT.dark, boxM(7, 2.6, 7, tx, y + 17.3, tz)); addGeo(MAT.concrete, boxM(7.6, 0.4, 7.6, tx, y + 18.8, tz));
  solid(tx - 6, tx + 6, tz - 6, tz + 6, y, y + 8, 'house'); solid(tx - 2.5, tx + 2.5, tz - 2.5, tz + 2.5, y, y + 19, 'tower');
  const P = PLACES.tower = { x: tx + 10, z: tz, r: 55, kind: 'tower', spots: [] };
  for (let i = 0; i < 10; i++) P.spots.push(V3(tx + (srand() - 0.5) * 60, 0, tz + (srand() - 0.5) * 60));
  // fuel tanks
  for (let i = 0; i < 4; i++) { const fx = A.x + 170, fz = A.z - 300 + i * 16, g = new THREE.CylinderGeometry(5, 5, 6, 16); g.translate(fx, y + 3, fz); addGeo(MAT.metal, g); solid(fx - 5, fx + 5, fz - 5, fz + 5, y, y + 6, 'tank'); }
}
// ---- a mujahideen camp: tents and stone breastworks among the rocks ----
function buildCamp(B, id) {
  const { x, z } = B, P = PLACES[id] = { x, z, r: 40, kind: 'camp', spots: [] };
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + srand(), r = 14 + srand() * 10, tx = x + Math.cos(a) * r, tz = z + Math.sin(a) * r, ty = heightAt(tx, tz);
    const roof = new THREE.CylinderGeometry(2.6, 2.6, 6, 3, 1); roof.rotateZ(Math.PI / 2); roof.rotateX(Math.PI); roof.scale(1, 0.7, 0.9); roof.rotateY(a); roof.translate(tx, ty + 1.2, tz); addGeo(MAT.canvas, roof);
    solid(tx - 2.5, tx + 2.5, tz - 2.5, tz + 2.5, ty, ty + 2.4, 'tent');
  }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, px = x + Math.cos(a) * 32, pz = z + Math.sin(a) * 32; duval(px - 3, pz, px + 3, pz, -1, 1.1, MAT.stone, 1); }
  FLAGS.push({ x, z, y: heightAt(x, z) + 7.4, green: true }); addGeo(MAT.wood, boxM(0.12, 8, 0.12, x, heightAt(x, z) + 4, z));
}
// merge everything built of the same material into one mesh
// (on the big map one mesh per material per square kilometre, so the far kishlaks are not drawn at all)
function flushBuildings() {
  for (const [m, gs] of geoBatch) {
    const parts = gs.map(x => x.index ? x.toNonIndexed() : x);
    let groups = [parts];
    if (MAP && MAP.big) {
      const T = new Map();
      for (const g of parts) { g.computeBoundingSphere(); const c = g.boundingSphere.center, k = Math.floor(c.x / 1000) * 1000 + Math.floor(c.z / 1000); if (!T.has(k)) T.set(k, []); T.get(k).push(g); }
      groups = [...T.values()];
    }
    for (const list of groups) {
      const g = THREE.BufferGeometryUtils.mergeBufferGeometries(list);
      const mesh = new THREE.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; WORLD.group.add(mesh);
    }
  }
  geoBatch.clear();
}

// ======================= COLLISION / LINE OF SIGHT =======================
// spatial hash of the solid boxes so a step or a shot only looks at the few nearby
const BH = new Map(), BHS = 24;
function hashBuildings() { BH.clear(); BLD.forEach(b => { for (let gx = Math.floor(b.x0 / BHS); gx <= Math.floor(b.x1 / BHS); gx++) for (let gz = Math.floor(b.z0 / BHS); gz <= Math.floor(b.z1 / BHS); gz++) { const k = gx * 10007 + gz; if (!BH.has(k)) BH.set(k, []); BH.get(k).push(b); } }); }
function bldNear(x, z) { return BH.get(Math.floor(x / BHS) * 10007 + Math.floor(z / BHS)) || []; }
// push a circle (a person or vehicle at height y..y+h) out of the solid boxes
let COL_IN = false;    // the player may walk into the rooms of a house; for everybody else its whole block (solid marked `room`) is closed
let COL_LOW = false;   // the AI's soldiers step over spoil heaps and sandbags (solids marked low) instead of getting caught on them
function collideCircle(p, r, h = 1.8) {
  let hit = false;
  for (let gx = -1; gx <= 1; gx++) for (let gz = -1; gz <= 1; gz++) for (const b of bldNear(p.x + gx * r, p.z + gz * r)) {
    if (p.y + h < b.y0 || p.y > b.y1 - 0.3 || COL_LOW && b.low || COL_IN && b.room) continue;
    const cx = clamp(p.x, b.x0, b.x1), cz = clamp(p.z, b.z0, b.z1), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;
    hit = true;
    if (d2 > 1e-6) { const d = Math.sqrt(d2); p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
    else { const l = p.x - b.x0, R = b.x1 - p.x, f = p.z - b.z0, B = b.z1 - p.z, m = Math.min(l, R, f, B); if (m === l) p.x = b.x0 - r; else if (m === R) p.x = b.x1 + r; else if (m === f) p.z = b.z0 - r; else p.z = b.z1 + r; }
  }
  return hit;
}
// the first solid box a ray hits (slab test), within maxD
function rayBld(o, d, maxD) {
  let best = maxD, hitB = null;
  const seen = new Set(), step = BHS * 0.5;
  for (let s = 0; s <= maxD + step; s += step) {
    if (s > best) break;
    const x = o.x + d.x * s, z = o.z + d.z * s;
    for (const b of bldNear(x, z)) {
      if (seen.has(b) || b.room) continue; seen.add(b);
      let t0 = 0, t1 = best;
      for (const [oo, dd, lo, hi] of [[o.x, d.x, b.x0, b.x1], [o.y, d.y, b.y0, b.y1], [o.z, d.z, b.z0, b.z1]]) {
        if (Math.abs(dd) < 1e-9) { if (oo < lo || oo > hi) { t0 = 1e9; break; } continue; }
        let a = (lo - oo) / dd, c = (hi - oo) / dd; if (a > c) [a, c] = [c, a];
        t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) break;
      }
      if (t0 <= t1 && t0 < best) { best = t0; hitB = b; }
    }
  }
  return hitB ? { t: best, b: hitB } : null;
}
// where a ray first meets the ground
function rayGround(o, d, maxD) {
  let prev = 0, step = 1.5;
  if (o.y - heightAt(o.x, o.z) < 0) return 0;
  for (let s = step; s <= maxD; s += step) {
    const x = o.x + d.x * s, y = o.y + d.y * s, z = o.z + d.z * s;
    if (y < heightAt(x, z)) {
      let a = prev, b = s;
      for (let k = 0; k < 8; k++) { const m = (a + b) / 2; if (o.y + d.y * m < heightAt(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; }
      return b;
    }
    prev = s; if (s > 60) step = 3; if (s > 400) step = 6;
  }
  return -1;
}
// can a see b? (ground and buildings in between)
function losClear(a, b) {
  _v2.copy(b).sub(a); const L = _v2.length(); if (L < 0.5) return true; _v2.divideScalar(L);
  const g = rayGround(a, _v2, L - 0.5); if (g >= 0) return false;
  return !rayBld(a, _v2, L - 0.5);
}
const inWorld = p => { p.x = clamp(p.x, -WORLD.play, WORLD.play); p.z = clamp(p.z, -WORLD.play, WORLD.play); };

// ======================= BUILDING A MAP =======================
const ROAD = [];
const GROUND_U = { tRock: { value: tex('rock_face_03') }, tGrav: { value: tex('gravel_road') }, nRock: { value: tex('rock_face_03_n', 1, false) }, nGrav: { value: tex('gravel_road_n', 1, false) }, tMead: { value: tex('meadow') }, nMead: { value: tex('meadow_n', 1, false) }, nSnow: { value: tex('snow_n', 1, false) } };
const groundMat = new THREE.MeshStandardMaterial({ map: tex('dry_ground_rocks'), normalMap: tex('dry_ground_rocks_n', 1, false), roughness: 0.97, metalness: 0, normalScale: new THREE.Vector2(1.2, 1.2) });
groundMat.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, GROUND_U);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 splat; attribute vec4 tint; varying vec3 vSplat; varying vec4 vTint; varying vec3 vGW; varying vec3 vGN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSplat = splat; vTint = tint; vGW = position; vGN = normal;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tRock, tGrav, nRock, nGrav, tMead, nMead, nSnow; varying vec3 vSplat; varying vec4 vTint; varying vec3 vGW; varying vec3 vGN;')
    .replace('#include <map_fragment>', `
      vec3 sw = vSplat / max(vSplat.x + vSplat.y + vSplat.z, 1e-3);
      vec2 uB = vUv * 0.23 + 0.31; vec3 gX = dFdx(vGW), gY = dFdy(vGW);
      vec4 cG = mix(texture2D(map, vUv), texture2D(map, uB), 0.5);
      // only the kinds of ground that lie here are read; the steps between pixels are taken before the branches
      vec2 uX = dFdx(vUv), uY = dFdy(vUv); vec4 cR = vec4(0.0), cV = vec4(0.0); vec3 nR = vec3(0.5, 0.5, 1.0), nV = nR, nM = nR, nS = nR;
      if (sw.y > 0.01) {   // rock from three sides, so that a cliff is not a smear
        vec3 gn = abs(normalize(vGN)); gn = pow(gn, vec3(4.0)); gn /= gn.x + gn.y + gn.z; vec2 rX = vGW.zy * 0.0667, rZ = vGW.xy * 0.0667, rY = vUv * 0.6, dX = gX.zy * 0.0667, eX = gY.zy * 0.0667, dZ = gX.xy * 0.0667, eZ = gY.xy * 0.0667;
        cR = texture2DGradEXT(tRock, rY, uX * 0.6, uY * 0.6) * gn.y; nR = texture2DGradEXT(nRock, rY, uX * 0.6, uY * 0.6).xyz * gn.y; float gs = gn.y, farK = smoothstep(60.0, 420.0, length(vViewPosition));
        if (gn.x > 0.02) { cR += texture2DGradEXT(tRock, rX, dX, eX) * gn.x; nR += texture2DGradEXT(nRock, rX, dX, eX).xyz * gn.x; gs += gn.x; }
        if (gn.z > 0.02) { cR += texture2DGradEXT(tRock, rZ, dZ, eZ) * gn.z; nR += texture2DGradEXT(nRock, rZ, dZ, eZ).xyz * gn.z; gs += gn.z; }
        cR = mix(cR / gs, texture2DGradEXT(tRock, (rX * gn.x + rZ * gn.z + rY * gn.y) * 0.19, uX * 0.114, uY * 0.114), 0.35 + 0.3 * farK); nR /= gs;
        // far away the fine pattern would repeat: broad folds of the rock and its layers take over
        vec2 rB = rX * gn.x + rZ * gn.z + rY * gn.y; nR = mix(nR, texture2DGradEXT(nRock, rB * 0.11 + 0.2, uX * 0.066, uY * 0.066).xyz, 0.25 + 0.45 * farK);
        float lay = texture2D(tRock, vec2(vGW.y * 0.0085 + (vGW.x + vGW.z) * 0.0005, 0.37 + (vGW.x - vGW.z) * 0.00012)).g;
        cR.rgb *= mix(1.0, 0.7 + 0.75 * lay, smoothstep(0.72, 0.45, gn.y) * 0.7);
      }
      if (sw.z > 0.01) { cV = texture2DGradEXT(tGrav, vUv * 1.4, uX * 1.4, uY * 1.4); nV = texture2DGradEXT(nGrav, vUv * 1.4, uX * 1.4, uY * 1.4).xyz; }
      // stones and tufts stand out of the finer stuff where two kinds of ground meet
      vec3 hh = vec3(cG.g, cR.g * 1.1, cV.g) + sw * 1.6; float ht = max(hh.x, max(hh.y, hh.z)) - 0.35; hh = max(hh - ht, 0.0) * step(0.004, sw); sw = hh / (hh.x + hh.y + hh.z);
      vec4 texelColor = cG * sw.x + cR * sw.y + cV * sw.z;
      texelColor = mapTexelToLinear(texelColor);
      float macro = texture2D(map, vUv * 0.012).r, mid = texture2D(map, vUv * 0.045 + 0.4).g;
      texelColor.rgb *= 0.72 + 0.55 * macro;
      // the meadow: living grass where the tint is green, yellower on dry patches, worn through to the earth here and there
      float mead = clamp((vTint.g - max(vTint.r, vTint.b)) * 3.3, 0.0, 1.0) * clamp(vSplat.x + 0.25 - vSplat.y, 0.0, 1.0), lush = vTint.a; texelColor.rgb *= vTint.rgb;
      if (mead > 0.02 && lush < 0.97) {
        vec3 mT = mapTexelToLinear(mix(texture2DGradEXT(tMead, vUv * 2.3, uX * 2.3, uY * 2.3), texture2DGradEXT(tMead, uB * 3.1, uX * 0.713, uY * 0.713), 0.45)).rgb; float mL = dot(mT, vec3(0.3, 0.6, 0.1));
        mead = smoothstep(0.25, 0.6, mead + (mL - 0.22) * 0.9 + (mid - 0.45) * 0.5);
        vec3 mC = mix(vec3(0.62, 0.86, 0.2), vec3(1.12, 1.02, 0.34), smoothstep(0.3, 0.62, mid * 0.6 + macro * 0.4)) * mL * 0.86;
        texelColor.rgb = mix(texelColor.rgb, mC * (0.75 + 0.5 * macro), mead); nM = texture2DGradEXT(nMead, vUv * 2.3, uX * 2.3, uY * 2.3).xyz;
      } else mead = 0.0;
      // snow fills the hollows first and lets the tops of the stones through at its edge
      float snw = smoothstep(0.3, 0.55, lush + (0.42 - cG.g * sw.x - cR.g * sw.y - cV.g * sw.z) * 0.55 * (1.0 - lush * 0.6)) * step(0.02, lush);
      if (snw > 0.01) nS = texture2DGradEXT(nSnow, vUv * 4.05, uX * 4.05, uY * 4.05).xyz;
      texelColor.rgb = mix(texelColor.rgb, vec3(0.40, 0.445, 0.52) * (0.86 + 0.24 * macro), snw);
      diffuseColor *= texelColor;`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(roughness, 0.84, sw.y), 0.72, snw);')
    .replace('texture2D( normalMap, vUv ).xyz', 'mix(mix(texture2D(normalMap, vUv).xyz * sw.x + nR * sw.y + nV * sw.z, nM, mead * 0.85), mix(vec3(0.5, 0.5, 1.0), nS, 0.7), snw)');
};
const roadMat = new THREE.MeshStandardMaterial({ map: tex('gravel_road', 1), normalMap: tex('gravel_road_n', 1, false), roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, color: 0xd8c8b0 });
const FOG = { mountain: [0xc9c0ae, 0.00045], green: [0xc4c6b4, 0.0005], desert: [0xd8c8a8, 0.0004], snow: [0xc6ccd4, 0.0005], valley: [0xb9c6c4, 0.00055], forest: [0xb4c2bc, 0.0008], trench: [0xbdb6aa, 0.0008], winter: [0xc9ced6, 0.0011], oasis: [0xd6ab7e, 0.00048], coast: [0xbccdd6, 0.00036] };
const FLAG_TEX = {
  red: canvasTex(64, 40, (c, w, h) => { c.fillStyle = '#b3141b'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2c94c'; c.font = 'bold 12px serif'; c.fillText('★', 5, 13); }),
  green: canvasTex(64, 40, (c, w, h) => { c.fillStyle = '#1f6b2c'; c.fillRect(0, 0, w, h); c.fillStyle = '#eee'; c.fillRect(0, 26, w, 6); c.fillStyle = '#111'; c.fillRect(0, 32, w, 8); }),
  white: canvasTex(64, 40, (c, w, h) => { c.fillStyle = '#ddd8cc'; c.fillRect(0, 0, w, h); }),
};

// the look of one ground vertex: earth, rock and gravel weights (splat) and a tint for fields, sand and snow
function groundAttr(x, z, h, def, sp, ti, k) {
  const B = def.biome;
  const sl = 1 - normalAt(x, z, _v1).y, rv = def.dry && !def.water ? 1 - smooth(4, 30, Math.abs(x - riverX(z))) : 1 - smooth(RIV.shore + 2, RIV.shore + 13, riverD(x, z));
  let rock = smooth(0.12, 0.32, sl + fbm(x / 40, z / 40, 2) * 0.12); rock = Math.max(rock, smooth(60, 140, h) * 0.8);
  const gr = rv * (1 - rock);
  sp[k * 3] = Math.max(0, 1 - rock - gr); sp[k * 3 + 1] = rock; sp[k * 3 + 2] = gr;
  let r = 1, gg = 1, b = 1, snow = 0;
  if (B === 'green') { const f = (1 - rock) * smooth(0.55, 0.15, Math.abs(x - riverX(z)) / MAP.width(z)) * (0.7 + 0.3 * fbm(x / 50, z / 50, 2)); r = lerp(1, 0.62, f); gg = lerp(1, 0.86, f); b = lerp(1, 0.45, f); }
  if (B === 'mountain' && !def.look) { const f = (1 - rock) * (1 - smooth(120, 260, h)) * smooth(-0.15, 0.35, fbm(x / 90, z / 90, 3)) * 0.62; r = lerp(1, 0.72, f); gg = lerp(1, 0.94, f); b = lerp(1, 0.5, f); }
  if (B === 'desert') { const f = 1 - rock * 0.7; r = lerp(1, 1.18, f); gg = lerp(1, 1.02, f); b = lerp(1, 0.78, f); }
  if (B === 'snow' && def.look !== 'winter') snow = smooth(150, 230, h + fbm(x / 80, z / 80, 3) * 40) * (1 - smooth(0.5, 0.75, sl));
  if (def.look === 'valley') { const f = Math.max((1 - rock * 0.85) * smooth(1.6, 0.2, Math.abs(x - riverX(z)) / MAP.width(z)), 0.55 * (1 - rock * 0.5) * (1 - smooth(300, 420, h))) * (0.75 + 0.25 * fbm(x / 60, z / 60, 2)); r = lerp(1, 0.5, f); gg = lerp(1, 0.86, f); b = lerp(1, 0.36, f); snow = smooth(260, 340, h + fbm(x / 80, z / 80, 3) * 50) * (1 - smooth(0.5, 0.75, sl)); }
  if (def.look === 'winter') { snow = clamp((1 - smooth(0.42, 0.68, sl + fbm(x / 30, z / 30, 2) * 0.1)) * (0.82 + 0.25 * fbm(x / 45, z / 45, 2)) * (1 - rv * 0.7), 0, 1); r = 0.85; gg = 0.88; b = 0.95; }
  if (def.look === 'forest') { const f = (1 - rock * 0.35) * (1 - smooth(380, 520, h)) * (0.8 + 0.2 * fbm(x / 40, z / 40, 2)); r = lerp(1, 0.48, f); gg = lerp(1, 0.8, f); b = lerp(1, 0.34, f); }
  if (def.look === 'trench') { const f = (1 - rock) * (0.6 + 0.4 * fbm(x / 70, z / 70, 2)); r = lerp(1, 0.72, f); gg = lerp(1, 0.8, f); b = lerp(1, 0.46, f); }
  if (def.look === 'oasis') { const f = (1 - rock) * (1 - smooth(25, 110, Math.abs(x - riverX(z)) + fbm(x / 40, z / 40, 2) * 30)); r = lerp(1.18, 0.55, f); gg = lerp(1.03, 0.85, f); b = lerp(0.76, 0.38, f); }
  if (def.sea) { const w = 1 - smooth(0.2, 1.1, h - def.sea.y), f = (1 - rock) * smooth(-150, -40, x - def.sea.x(z)); r = lerp(r, 1.3, f) * (1 - 0.4 * w); gg = lerp(gg, 1.16, f) * (1 - 0.4 * w); b = lerp(b, 0.9, f) * (1 - 0.36 * w); }   // pale beach sand, dark where it is wet
  ti[k * 4] = r; ti[k * 4 + 1] = gg; ti[k * 4 + 2] = b; ti[k * 4 + 3] = snow;
}
// ---- the big map's ground: square chunks of 64 cells (800 m); every cell near the camera, every 2nd, 4th or 8th further
// off, none past the draw distance. Each chunk hangs a skirt down its edges so a fine chunk beside a coarse one shows no crack.
const TERR = { on: false, list: [], CH: 64, cand: [] };
function terrainChunks() {
  TERR.on = true; TERR.list.length = 0;
  const nc = WORLD.n / TERR.CH, w = TERR.CH * WORLD.cell;
  for (let j = 0; j < nc; j++) for (let i = 0; i < nc; i++) TERR.list.push({ i0: i * TERR.CH, j0: j * TERR.CH, cx: -WORLD.size / 2 + (i + 0.5) * w, cz: -WORLD.size / 2 + (j + 0.5) * w, mesh: null, step: 0 });
}
function chunkMesh(c, step) {
  const m = TERR.CH / step, V = m + 1, half = WORLD.size / 2, nv = V * V + 4 * V, drop = 3 + step * 5;
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), sp = new Float32Array(nv * 3), ti = new Float32Array(nv * 4), idx = [];
  for (let jj = 0; jj < V; jj++) for (let ii = 0; ii < V; ii++) {
    const gi = c.i0 + ii * step, gj = c.j0 + jj * step, x = -half + gi * WORLD.cell, z = -half + gj * WORLD.cell, h = HG[gj * HN + gi], k = jj * V + ii;
    pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z; normalAt(x, z, _v1); nor[k * 3] = _v1.x; nor[k * 3 + 1] = _v1.y; nor[k * 3 + 2] = _v1.z;
    uv[k * 2] = x / 9; uv[k * 2 + 1] = z / 9; groundAttr(x, z, h, MAP, sp, ti, k);
  }
  // the same diagonal as the height grid, so the drawn ground is the ground heightAt() answers
  for (let jj = 0; jj < m; jj++) for (let ii = 0; ii < m; ii++) { const a = jj * V + ii, b = a + V, d = a + 1, e = b + 1; idx.push(a, b, d, b, e, d); }
  // skirts
  const edges = [[0, 1], [m * V, 1], [0, V], [m, V]];   // start vertex and stride along each edge
  edges.forEach(([s0, st], ei) => {
    const base = V * V + ei * V;
    for (let t = 0; t < V; t++) {
      const src = s0 + t * st, k = base + t;
      for (let q = 0; q < 3; q++) { pos[k * 3 + q] = pos[src * 3 + q]; nor[k * 3 + q] = nor[src * 3 + q]; sp[k * 3 + q] = sp[src * 3 + q]; }
      pos[k * 3 + 1] -= drop; uv[k * 2] = uv[src * 2]; uv[k * 2 + 1] = uv[src * 2 + 1]; for (let q = 0; q < 4; q++) ti[k * 4 + q] = ti[src * 4 + q];
      if (t) { const e0 = src - st, e1 = src, s0_ = k - 1, s1 = k; idx.push(e0, s0_, e1, e1, s0_, s1, e0, e1, s0_, e1, s1, s0_); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('splat', new THREE.BufferAttribute(sp, 3)); g.setAttribute('tint', new THREE.BufferAttribute(ti, 4)); g.setIndex(idx); g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, groundMat); mesh.receiveShadow = true; return mesh;
}
// every frame: which chunks the camera needs and how fine; a hole is filled at once, refinement two chunks a frame
function terrainLod(cam, all = false) {
  if (!TERR.on || !WORLD.group) return;
  const w = TERR.CH * WORLD.cell, C = TERR.cand, far = drawKm() * 1000 + 500; C.length = 0;
  for (const c of TERR.list) {
    const d = Math.hypot(c.cx - cam.x, c.cz - cam.z) - w * 0.71;
    const want = d > far ? 0 : d < 1100 ? 1 : d < 2600 ? 2 : d < 6500 ? 4 : 8;
    if (want === c.step) continue;
    if (!want) { WORLD.group.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh = null; c.step = 0; continue; }
    if (!c.mesh) { const st = all ? want : Math.max(4, want); c.mesh = chunkMesh(c, st); c.step = st; WORLD.group.add(c.mesh); if (c.step === want) continue; }
    C.push([d, c, want]);
  }
  C.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < Math.min(all ? C.length : 2, C.length); i++) {
    const [, c, want] = C[i], m = chunkMesh(c, want);
    WORLD.group.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh = m; c.step = want; WORLD.group.add(m);
  }
}

function buildMap(id) {
  const def = MAPS[id];
  if (MAP && MAP.id === id) return;
  worldSize(def.size || 4000, def.n || 400, def.play || 1850);
  // throw the old map away
  if (WORLD.group) { WORLD.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); scene.remove(WORLD.group); }
  WORLD.group = new THREE.Group(); scene.add(WORLD.group);
  BLD.length = 0; TREES.length = 0; FLAGS.length = 0; VEG.clear(); VEGM.length = 0; for (const k in PLACES) delete PLACES[k];
  MAP = Object.assign({ id }, def);
  // the flat ground under places, and hills
  const flat = [];
  MAP._hills = (def.hills || []).map(H => Object.assign({}, H, placeXZ(H)));
  _seed = def.seed;
  for (const V of def.villages || []) { const p = placeXZ(V); flat.push({ x: p.x, z: p.z, r: V.r, e: 40, rough: 1.2, hmode: 'floor' }); }
  for (const P of def.posts || []) { const p = placeXZ(P); flat.push({ x: p.x, z: p.z, r: P.r + 4, e: 30, rough: 0.3, raise: 8 }); }
  for (const F of def.forts || []) { const p = placeXZ(F); flat.push({ x: p.x, z: p.z, r: F.r + 12, e: 30, rough: 0.3, onHill: true }); }
  for (const R of def.ruins || []) { const p = placeXZ(R); flat.push({ x: p.x, z: p.z, r: R.r, e: 25, rough: 0.8 }); }
  for (const C of def.cities || []) { const p = placeXZ(C); flat.push({ x: p.x, z: p.z, r: C.r, e: 110, rough: 0 }); }
  for (const Q of def.quarters || []) { const p = placeXZ(Q); PLACES[Q.id] = { x: p.x, z: p.z, r: Q.r, kind: 'quarter', spots: [] }; }
  const bases = {};
  for (const s of ['sov', 'muj']) { const b = def.bases[s], x = roadX(b.z) + (s === 'sov' ? -1 : 1) * 85; bases[s] = { x, z: b.z }; flat.push({ x, z: b.z, r: 44, e: 35, rough: 0.4 }); }
  MAP.airfield = null;
  if (def.airfield) { const A = Object.assign({}, def.airfield); A.h = floorH(A.x, A.z) + 1; MAP.airfield = A; }
  aeroSetup(def, bases, flat);
  // heights of flat places are taken from the shape without them
  MAP._flat = [];
  for (const F of flat) F.h = F.onHill ? rawH(F.x, F.z) : floorH(F.x, F.z) + hillsAt(F.x, F.z) + 1.5 + (F.raise || 0);
  MAP._flat = flat;
  for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) HG[j * HN + i] = rawH(-WORLD.size / 2 + i * WORLD.cell, -WORLD.size / 2 + j * WORLD.cell);
  riverCarve(def);   // js/water.js: the bed and the banks of the river

  // ---- the ground mesh: earth, rock on the slopes, gravel in the riverbed; green fields, sand or snow by tint ----
  TERR.on = false; TERR.list.length = 0;
  if (def.big) terrainChunks();   // 25 km of ground is drawn in chunks, fine near the camera and coarse further off
  else {
    const g = new THREE.PlaneGeometry(WORLD.size, WORLD.size, WORLD.n, WORLD.n); g.rotateX(-Math.PI / 2);
    const P = g.attributes.position, UV = g.attributes.uv, sp = new Float32Array(P.count * 3), ti = new Float32Array(P.count * 4);
    for (let k = 0; k < P.count; k++) {
      const x = P.getX(k), z = P.getZ(k), i = Math.round((x + WORLD.size / 2) / WORLD.cell), j = Math.round((z + WORLD.size / 2) / WORLD.cell);
      const h = HG[j * HN + i]; P.setY(k, h); UV.setXY(k, x / 9, z / 9);
      groundAttr(x, z, h, def, sp, ti, k);
    }
    g.setAttribute('splat', new THREE.BufferAttribute(sp, 3)); g.setAttribute('tint', new THREE.BufferAttribute(ti, 4)); g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, groundMat); mesh.receiveShadow = true; WORLD.group.add(mesh); WORLD.ground = mesh;
  }
  // ---- the road: a gravel ribbon laid on the ground ----
  {
    const RZ = def.big ? WORLD.play + 60 : 1900;
    const pts = []; for (let z = -RZ; z <= RZ; z += 3) pts.push([roadX(z), z]);
    const W = 4.8, NA = 6, NL = 80, rows = [];   // six strips across, so it lies on the ground without sinking in; pieces of 240 m, only the ones in view are drawn
    let L = 0;
    pts.forEach(([x, z], i) => {
      const [x2, z2] = pts[Math.min(i + 1, pts.length - 1)], [x0, z0] = pts[Math.max(i - 1, 0)];
      let dx = x2 - x0, dz = z2 - z0; const l = Math.hypot(dx, dz); dx /= l; dz /= l;
      if (i) L += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
      const r = []; for (let k = 0; k <= NA; k++) { const s = k / NA * 2 - 1, px = x - dz * W * s, pz = z + dx * W * s; r.push([px, heightAt(px, pz) + 0.09, pz, s * 0.5 + 0.5, L / 7.2]); } rows.push(r);
    });
    roadMat.color.setHex(def.look === 'winter' ? 0xf0f2f6 : 0xd8c8b0); linMat(roadMat, true);
    for (let i0 = 0; i0 < rows.length - 1; i0 += NL) {
      const pos = [], nor = [], uv = [], idx = [], n = Math.min(NL, rows.length - 1 - i0), q = NA + 1;
      for (let i = 0; i <= n; i++) for (const [x, y, z, u, v] of rows[i0 + i]) { pos.push(x, y, z); uv.push(u, v); normalAt(x, z, _v1); nor.push(_v1.x, _v1.y, _v1.z); }
      for (let i = 0; i < n; i++) for (let k = 0; k < NA; k++) { const a = i * q + k; idx.push(a, a + 1, a + q, a + 1, a + q + 1, a + q); }   // facing up
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      const r = new THREE.Mesh(g, roadMat); r.receiveShadow = true; WORLD.group.add(r);
    }
  }
  ROAD.length = 0; for (let z = WORLD.play; z >= -WORLD.play; z -= 6) ROAD.push(V3(roadX(z), 0, z));
  ROAD.forEach(p => p.y = heightAt(p.x, p.z));

  // ---- places ----
  _seed = def.seed * 7 + 1;
  for (const V of def.villages || []) buildVillage(V);
  for (const P of def.posts || []) buildPost(P);
  for (const R of def.ruins || []) buildRuins(R);
  for (const F of def.forts || []) buildFort(F);
  if (MAP.airfield) buildAirfield(MAP.airfield);
  for (const F of MAP.fields) buildField(F);
  for (const Q of def.quarters || []) { const P = PLACES[Q.id]; for (let i = 0; i < 10; i++) P.spots.push(V3(P.x + (srand() - 0.5) * Q.r * 1.6, 0, P.z + (srand() - 0.5) * Q.r * 1.6)); }
  MAP.bases = {};
  { const b = bases.sov; buildPost({ id: 'base_sov', x: b.x, z: b.z, r: 36 }, true); MAP.bases.sov = PLACES.base_sov; }
  { const b = bases.muj; buildCamp({ x: b.x, z: b.z }, 'base_muj'); MAP.bases.muj = PLACES.base_muj; }
  // the big map is the same valley six times as long: six times the trees, along the valley instead of a square
  const big = !!def.big, LEN = big ? 6 : 1, ZS = big ? 2 * (WORLD.play - 300) : 0;
  // poplars along the river, and orchards in the green zone
  const PZ = big ? WORLD.play - 150 : 1700;
  for (let z = -PZ; z < PZ; z += 14 + srand() * 20) if (srand() < (def.dry ? 0.08 : 0.55)) TREES.push([riverX(z) + (srand() < 0.5 ? -1 : 1) * ((AT.wl ? (RIV.shore + 5) * riverSec(z) : 9) + srand() * 6), z, 0]);
  if (def.orchards) {
    for (let k = 0; k < 90 * def.orchards * LEN; k++) {
      const z = (srand() - 0.5) * (big ? ZS : 3000), x = riverX(z) + (srand() - 0.5) * MAP.width(z) * 0.9;
      if (Math.abs(x - roadX(z)) < 25 || Math.abs(x - riverX(z)) < (AT.wl ? 36 : 20) || inField(x + 28, z + 28, 45)) continue;
      const rows = 3 + Math.floor(srand() * 5), cols = 4 + Math.floor(srand() * 6);
      for (let a = 0; a < rows; a++) for (let b = 0; b < cols; b++) TREES.push([x + a * 7, z + b * 7, 1]);
      if (srand() < 0.6) duval(x - 4, z - 4, x + rows * 7, z - 4, -1, 1.6);
    }
  }
  if (def.forest) {
    for (let k = 0; k < 7000 * LEN; k++) {
      const z = (srand() - 0.5) * (big ? ZS : 3400), x = riverX(z) + (srand() - 0.5) * MAP.width(z) * 1.6;
      if (Math.abs(x - roadX(z)) < 12 || Math.abs(x - riverX(z)) < (AT.wl ? 27 : 16) || Object.values(PLACES).some(P => Math.hypot(x - P.x, z - P.z) < P.r * 0.8)) continue;
      TREES.push([x, z, 1]);
    }
  }
  for (const T of def.trenches || []) buildTrench(T);
  if (def.sea) seaBuild(def);
  for (const C of def.cities || []) buildCity(C);
  flushBuildings();
  for (const F of FLAGS) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1, 8, 1), new THREE.MeshStandardMaterial({ map: F.green ? FLAG_TEX.green : FLAG_TEX.red, side: THREE.DoubleSide, roughness: 0.9 }));
    f.position.set(F.x + 0.8, F.y, F.z); WORLD.group.add(f); F.mesh = f;
  }
  hashBuildings();
  // ---- vegetation and rocks ----
  {
    const make = (geo, mat, list, sc, shadow = true, lo) => {   // lo: a cheap shape for far tiles, null to drop them far away
      if (MAP.sea) list = list.filter(t => heightAt(t[0], t[1]) > MAP.sea.y + 1.2);   // nothing grows in the sea
      if (!list.length) return;
      const d = new THREE.Object3D(), tiles = new Map(), TS = 400;
      list.forEach(t => {   // the callbacks draw random numbers, so they run in the original order
        d.rotation.set(0, 0, 0); d.position.set(t[0], heightAt(t[0], t[1]) + sc(t, d), t[1]); d.updateMatrix();
        const k = Math.floor(t[0] / TS) * 1000 + Math.floor(t[1] / TS); if (!tiles.has(k)) tiles.set(k, []); tiles.get(k).push(d.matrix.clone());
      });
      if (!geo.boundingSphere) geo.computeBoundingSphere();
      const gr = geo.boundingSphere.radius * 3 + 4, bx = new THREE.Box3(), c = V3();
      for (const ms of tiles.values()) {
        bx.makeEmpty(); for (const m of ms) bx.expandByPoint(c.setFromMatrixPosition(m));
        const g = new THREE.BufferGeometry(); g.index = geo.index; for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]);
        g.boundingSphere = new THREE.Sphere(bx.getCenter(V3()), bx.getSize(V3()).length() / 2 + gr);
        const im = new THREE.InstancedMesh(g, mat, ms.length); ms.forEach((m, i) => im.setMatrixAt(i, m));
        im.castShadow = shadow; im.receiveShadow = true; WORLD.group.add(im);
        let low = null;
        if (lo) { const g2 = new THREE.BufferGeometry(); g2.index = lo.index; for (const a in lo.attributes) g2.setAttribute(a, lo.attributes[a]); g2.boundingSphere = g.boundingSphere; low = new THREE.InstancedMesh(g2, mat, ms.length); ms.forEach((m, i) => low.setMatrixAt(i, m)); low.castShadow = false; low.receiveShadow = true; low.visible = false; WORLD.group.add(low); }
        VEGM.push({ hi: im, lo: low, s: g.boundingSphere, drop: lo === null });
      }
    };
    const ok = t => !inField(t[0], t[1]) && !bldNear(t[0], t[1]).some(b => t[0] > b.x0 - 1 && t[0] < b.x1 + 1 && t[1] > b.z0 - 1 && t[1] < b.z1 + 1 && b.kind !== 'wall') && Math.abs(t[0] - roadX(t[1])) > 6;
    const trees = TREES.filter(ok), pops = trees.filter(t => t[2] === 0), fruit = trees.filter(t => t[2] === 1);
    const blob = (r, det) => { const g = new THREE.IcosahedronGeometry(r, det), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (Math.sin(p.getX(i) * 3.1 + p.getY(i) * 2.3) * 0.5 + Math.random() * 0.5) * 0.25; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); return g; };
    fruit.forEach(t => vegAdd(t[0], t[1], 1.4, 0.45)); pops.forEach(t => vegAdd(t[0], t[1], 0.9, 0.3));
    _seed = def.seed * 17 + 9; const oaks = natOaks(def, ZS, LEN, ok); oaks.forEach(t => vegAdd(t[0], t[1], 1.6, 0.45));   // js/nature.js
    natTrees(def, pops, fruit, oaks);
    _seed = def.seed * 13 + 5; const bushes = [], rocks = [], big = [], pines = [], lushB = def.biome === 'green' || def.look === 'trench';
    // a random spot: anywhere on a small map; on the big one in the valley and up its sides, where the fighting is
    // (on the big map: half in the valley, half anywhere in the open country)
    const spot0 = () => { const a = srand(), b = srand(); if (!def.big) return [(a - 0.5) * 3700, (b - 0.5) * 3700]; const z = (b - 0.5) * ZS; return srand() < 0.5 ? [riverX(z) + (a - 0.5) * MAP.width(z) * 2.6, z] : [(a - 0.5) * ZS, z]; };
    const spot = () => { let q = spot0(); for (let i = 0; i < 5 && inField(q[0], q[1]); i++) q = spot0(); return q; };   // nothing grows on the runways
    const PL_ = Object.values(PLACES);
    for (let i = 0; i < (def.pines ? 9000 * def.pines * (def.big ? LEN * 0.6 : 1) : 0); i++) { const [x, z] = spot(), h = heightAt(x, z), sl = 1 - normalAt(x, z, _v1).y; if (h > 12 && h < 230 && sl < 0.55 && Math.abs(x - roadX(z)) > 12 && !PL_.some(P => Math.hypot(x - P.x, z - P.z) < P.r)) pines.push([x, z]); }
    const lowH = def.big ? 150 : 60;   // the big map's open country lies higher than a valley floor
    for (let i = 0; i < 9000 * LEN * (def.big ? 2 : 1); i++) {
      const [x, z] = spot(), h = heightAt(x, z), sl = 1 - normalAt(x, z, _v1).y;
      if (Math.abs(x - roadX(z)) < 7 || Object.values(PLACES).some(P => Math.hypot(x - P.x, z - P.z) < P.r * 0.9)) continue;
      if (MAP.airfield && Math.abs(x - MAP.airfield.x - 50) < 200 && Math.abs(z - MAP.airfield.z) < MAP.airfield.len / 2 + 80) continue;
      if (def.pines && h > 15 && h < lowH + 140 && sl > 0.06 && sl < 0.5 && srand() < 0.55) pines.push([x, z]);
      else if (lushB && h < lowH && sl < 0.2 && srand() < 0.35) { bushes.push([x, z]); bushes.push([x + srand() * 3, z + srand() * 3]); }
      else if (h < lowH && sl < 0.2 && srand() < (def.biome === 'green' ? 0.75 : 0.5)) bushes.push([x, z]);
      else if (srand() < 0.5) (srand() < 0.07 ? big : rocks).push([x, z]);
    }
    if (pines.length) { pines.forEach(t => vegAdd(t[0], t[1], 1.6, 0.6)); natPines(def, pines); }   // conifers on the slopes
    if (def.palms) {   // date palms in the oasis
      const pl = []; _seed = def.seed * 5 + 3;
      for (let i = 0; i < 2600 * LEN; i++) { const z = (srand() - 0.5) * (def.big ? ZS : 3400), x = riverX(z) + (srand() - 0.5) * 220; if (Math.abs(x - riverX(z)) < (AT.wl ? 25 : 14) || Math.abs(x - roadX(z)) < 8 || inField(x, z) || Object.values(PLACES).some(P => Math.hypot(x - P.x, z - P.z) < P.r * 0.7)) continue; pl.push([x, z]); }
      if (def.sea) for (let i = 0; i < 260 * LEN; i++) { const z = (srand() - 0.5) * (def.big ? ZS : 3400), x = def.sea.x(z) - 40 - srand() * 70; if (!inField(x, z) && !Object.values(PLACES).some(P => Math.hypot(x - P.x, z - P.z) < P.r * 0.7)) pl.push([x, z]); }   // and along the beach
      const tk = new THREE.CylinderGeometry(0.2, 0.3, 1, 7); tk.translate(0, 0.5, 0);
      make(tk, MAT.palmT || (MAT.palmT = new THREE.MeshStandardMaterial({ color: 0x7a6248, roughness: 1 })), pl, (t, d) => { d.scale.set(1, 7 + ((t[1] * 5.3) % 1 + 1) % 1 * 4, 1); d.rotation.set(0, 0, (((t[0] * 9.1) % 1 + 1) % 1 - 0.5) * 0.18); return 0; });
      const fr = []; for (let k = 0; k < 9; k++) { const f = new THREE.BoxGeometry(0.5, 0.06, 3.4); f.translate(0, 0, 1.7); f.rotateX(0.45); f.rotateY(k * Math.PI * 2 / 9); fr.push(f.toNonIndexed()); }
      const fg = THREE.BufferGeometryUtils.mergeBufferGeometries(fr);
      make(fg, MAT.palmL || (MAT.palmL = new THREE.MeshStandardMaterial({ color: 0x4f6a2a, roughness: 1, flatShading: true, side: THREE.DoubleSide })), pl, (t, d) => { const hh = 7 + ((t[1] * 5.3) % 1 + 1) % 1 * 4; d.rotation.set(0, t[0], 0); d.scale.set(1, 1, 1); return hh; });
    }
    const lush = def.biome === 'green' || def.look === 'oasis' || def.look === 'trench';
    const bushM = natFol(def.look === 'winter' ? 'bare' : lush || def.look === 'valley' || def.look === 'forest' ? 'leaf' : 'leaf2');
    make(natGeo('u', () => ({ g: natBush(4) })).g, bushM, bushes, (t, d) => { const s = (0.6 + srand() * 0.8) * (lush && srand() < 0.6 ? 2.1 : 1); d.scale.set(s, s * 0.62, s); vegAdd(t[0], t[1], 0.62 * s, s > 1.2 ? 1 : 0.55); return 0.15; }, false, null);
    const rockM = MAT.rock || (MAT.rock = new THREE.MeshStandardMaterial({ map: tex('rock_face_03', 0.4), normalMap: tex('rock_face_03_n', 0.4, false), roughness: 0.95, color: 0xd9c4a6 }));
    make(blob(1, 1), rockM, rocks, (t, d) => { const s = 0.3 + srand() * 1.1; d.scale.set(s, s * 0.7, s * (0.7 + srand() * 0.5)); d.rotation.set(srand(), srand() * 6, srand()); return s * 0.2; }, true, null);
    make(blob(1, 2), rockM, big, (t, d) => { const s = 2.5 + srand() * 3; d.scale.set(s, s * 0.75, s); d.rotation.set(0, srand() * 6, 0); solid(t[0] - s * 0.8, t[0] + s * 0.8, t[1] - s * 0.8, t[1] + s * 0.8, heightAt(t[0], t[1]) - 2, heightAt(t[0], t[1]) + s * 1.2, 'rock'); return s * 0.25; }, true, blob(1, 0));
  }
  hashBuildings();
  const fg = FOG[def.look] || FOG[def.biome] || FOG.mountain; scene.fog.color.setHex(fg[0]); scene.fog.density = fg[1];
  if (typeof setAtmo === 'function') setAtmo(def.atmo || id);
  if (typeof buildWater === 'function') buildWater(def);
  // linear colours for the materials made here (boot() does this once for the rest)
  WORLD.group.traverse(o => { if (o.material) [].concat(o.material).forEach(m => typeof linMat === 'function' && linMat(m)); });
  if (typeof initGrass === 'function') initGrass();
}

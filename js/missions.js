'use strict';
// ======================= BATTLES =======================
// A mission is a combined-arms battle on its own map: infantry against infantry, armour, helicopters, attack aircraft
// and fighters on both sides, anti-aircraft guns against the aircraft. Both sides fight for capture points;
// every loss costs a side tickets, and holding fewer points bleeds them too. The side that runs out loses.
const Lx = o => typeof o === 'string' ? enText(o) : GAME.lang === 'en' ? o.en ?? EN[o.ru] ?? o.ru : o[GAME.lang] || o.ru;
const roadAt = z => V3(roadX(z), heightAt(roadX(z), z), z);
const other = s => s === 'sov' ? 'muj' : 'sov';
// a firing position up the slope beside the road: `rise` metres above it, on side s (+1 east, -1 west)
function slopeSpot(z, s, rise = 25) {
  const r = heightAt(roadX(z), z);
  for (let d = 30; d < 260; d += 6) { const x = roadX(z) + s * d, h = heightAt(x, z); if (h - r > rise && 1 - normalAt(x, z, _v1).y < 0.5) return V3(x, h, z); }
  return V3(roadX(z) + s * 120, heightAt(roadX(z) + s * 120, z), z);
}
// the road as a path for a convoy driving north (towards -z) or south, on the right-hand lane
function roadPath(z0, z1) {
  const north = z1 < z0, pts = ROAD.filter(p => north ? p.z <= z0 && p.z >= z1 : p.z >= z0 && p.z <= z1);
  if (!north) pts.reverse();
  return pts.map((p, i) => { const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)], dx = q.x - o.x, dz = q.z - o.z, l = Math.hypot(dx, dz) || 1; return V3(p.x - dz / l * 1.6, p.y, p.z + dx / l * 1.6); });
}
function makeConvoy(types, side, zStart, zEnd, gap = 24, spd = 0.6) {
  const north = zEnd < zStart, list = [];
  types.forEach((t, i) => {
    const z = zStart + (north ? 1 : -1) * i * gap, p = roadPath(z, zEnd)[0] || roadAt(z);
    const u = addVeh(t, side, p.x, p.z, north ? 0 : Math.PI);
    u.ai.path = roadPath(z, zEnd); u.ai.pi = 0; u.ai.spd = spd; u.ai.go = true; u.ai.ahead = list[i - 1] || null;
    list.push(u);
  });
  return list;
}
// a free spot near (cx, cz): not inside a wall, a house or a rock
function freeSpot(cx, cz, r) {
  for (let k = 0; k < 25; k++) {
    const a = rand(0, 6.28), d = rand(0, r), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, p = V3(x, heightAt(x, z), z);
    if (!collideCircle(p, 0.6) && 1 - normalAt(x, z, _v1).y < 0.45) return p;
  }
  return V3(cx, heightAt(cx, cz), cz);
}
const counted = list => list.filter(u => u.alive).length;
let MISSION = null;

// how AI soldiers of each side look on the current map
function aiLook(side, weapon) {
  if (side !== 'sov') return {};
  const b = MAP ? MAP.biome : 'mountain';
  return { camo: b === 'green' ? pick(['butan', 'kzs']) : b === 'snow' ? pick(['gorka', 'snow']) : b === 'desert' ? pick(['afganka', 'sand']) : pick(['afganka', 'afganka', 'gorka']), hat: weapon === 'pkm' || Math.random() < 0.25 ? 'helmet' : 'panama' };
}

// ======================= CHARACTERS AND LOADOUT =======================
const CHARS = {
  sov: [
    { id: 'rifle', name: { ru: 'Мотострелок', uk: 'Мотострілець' }, desc: { ru: 'Надёжный боец: автомат и РПГ-7.', uk: 'Надійний боєць: автомат і РПГ-7.' }, hp: 100, spd: 1, gren: 4, band: 3, hat: 'panama', pri: 'ak74', sec: 'rpg' },
    { id: 'desant', name: { ru: 'Десантник ВДВ', uk: 'Десантник ВДВ' }, desc: { ru: 'Быстрее и крепче, голубой берет, пять гранат.', uk: 'Швидший і міцніший, блакитний берет, п’ять гранат.' }, hp: 115, spd: 1.12, gren: 5, band: 3, hat: 'beret', pri: 'aks74u', sec: 'rpg' },
    { id: 'mg', name: { ru: 'Пулемётчик', uk: 'Кулеметник' }, desc: { ru: 'ПКМ на сотню патронов, в каске. Бегает медленнее.', uk: 'ПКМ на сотню набоїв, у касці. Бігає повільніше.' }, hp: 115, spd: 0.95, gren: 3, band: 3, hat: 'helmet', pri: 'pkm', sec: 'none' },
    { id: 'at', name: { ru: 'Гранатомётчик', uk: 'Гранатометник' }, desc: { ru: 'Шесть выстрелов к РПГ-7 против брони.', uk: 'Шість пострілів до РПГ-7 проти броні.' }, hp: 100, spd: 1, gren: 3, band: 3, hat: 'panama', pri: 'aks74u', sec: 'rpg' },
    { id: 'sniper', name: { ru: 'Снайпер', uk: 'Снайпер' }, desc: { ru: 'СВД и маскировочная «лохматка»: заметить его намного труднее.', uk: 'СВД і маскувальна «кікімора»: помітити його набагато важче.' }, hp: 90, spd: 1, gren: 2, band: 3, hat: 'panama', pri: 'svd', sec: 'none', ghillie: true },
    { id: 'sapper', name: { ru: 'Сапёр', uk: 'Сапер' }, desc: { ru: 'Мины ТМ-62 и растяжки, снимает ловушки вдвое быстрее.', uk: 'Міни ТМ-62 і розтяжки, знімає пастки вдвічі швидше.' }, hp: 100, spd: 1, gren: 4, band: 3, hat: 'helmet', pri: 'ak74', sec: 'mines', sapper: true },
    { id: 'aa', name: { ru: 'Зенитчик', uk: 'Зенітник' }, desc: { ru: 'ПЗРК «Стрела-2М» против вертолётов и самолётов.', uk: 'ПЗРК «Стріла-2М» проти вертольотів і літаків.' }, hp: 100, spd: 1, gren: 3, band: 3, hat: 'panama', pri: 'aks74u', sec: 'stinger' },
    { id: 'tank', name: { ru: 'Танкист', uk: 'Танкіст' }, desc: { ru: 'В шлемофоне. По умолчанию садится в Т-62.', uk: 'У шоломофоні. Типово сідає в Т-62.' }, hp: 100, spd: 1, gren: 2, band: 4, hat: 'tank', pri: 'aks74u', sec: 'none', veh: 't62' },
    { id: 'pilot', name: { ru: 'Лётчик', uk: 'Льотчик' }, desc: { ru: 'В лётном шлеме. По умолчанию — штурмовик Су-25.', uk: 'У льотному шоломі. Типово — штурмовик Су-25.' }, hp: 90, spd: 1, gren: 1, band: 2, hat: 'pilot', pri: 'aks74u', sec: 'none', veh: 'su25' },
  ],
  muj: [
    { id: 'rifle', name: { ru: 'Моджахед', uk: 'Моджахед' }, desc: { ru: 'Винтовка M16 и четыре гранаты.', uk: 'Гвинтівка M16 і чотири гранати.' }, hp: 100, spd: 1.03, gren: 4, band: 2, hat: 'pakol', pri: 'm16', sec: 'rpg' },
    { id: 'chief', name: { ru: 'Полевой командир', uk: 'Польовий командир' }, desc: { ru: 'Крепкий и опытный: больше здоровья, винтовка FN FAL.', uk: 'Міцний і досвідчений: більше здоров’я, гвинтівка FN FAL.' }, hp: 125, spd: 1, gren: 4, band: 3, hat: 'turban', pri: 'fal', sec: 'rpg' },
    { id: 'mg', name: { ru: 'Пулемётчик', uk: 'Кулеметник' }, desc: { ru: 'Пулемёт M60 на сотню патронов.', uk: 'Кулемет M60 на сотню набоїв.' }, hp: 110, spd: 0.95, gren: 3, band: 2, hat: 'pakol', pri: 'm60', sec: 'none' },
    { id: 'at', name: { ru: 'Гранатомётчик', uk: 'Гранатометник' }, desc: { ru: 'Шесть выстрелов к «Карлу Густаву»: жжёт танки и БТР.', uk: 'Шість пострілів до «Карла Густава»: палить танки й БТР.' }, hp: 100, spd: 1, gren: 3, band: 2, hat: 'turban', pri: 'm16', sec: 'rpg' },
    { id: 'sniper', name: { ru: 'Стрелок с «Буром»', uk: 'Стрілець з «Буром»' }, desc: { ru: 'Старая английская винтовка бьёт далеко и точно. Неприметен.', uk: 'Стара англійська гвинтівка б’є далеко й точно. Непримітний.' }, hp: 95, spd: 1, gren: 2, band: 2, hat: 'pakol', pri: 'bur', sec: 'none', ghillie: true },
    { id: 'sapper', name: { ru: 'Минёр', uk: 'Мінер' }, desc: { ru: 'Мины M15 и растяжки на дорогах шурави.', uk: 'Міни M15 і розтяжки на дорогах шураві.' }, hp: 100, spd: 1, gren: 4, band: 2, hat: 'turban', pri: 'm16', sec: 'mines', sapper: true },
    { id: 'aa', name: { ru: 'Зенитчик', uk: 'Зенітник' }, desc: { ru: 'ПЗРК «Стингер» — гроза вертолётов.', uk: 'ПЗРК «Стінгер» — гроза вертольотів.' }, hp: 100, spd: 1, gren: 3, band: 2, hat: 'pakol', pri: 'm16', sec: 'stinger' },
    { id: 'tank', name: { ru: 'Механик-водитель', uk: 'Механік-водій' }, desc: { ru: 'Водит западную технику. По умолчанию — танк M60.', uk: 'Водить західну техніку. Типово — танк M60.' }, hp: 100, spd: 1, gren: 2, band: 3, hat: 'turban', pri: 'm16', sec: 'none', veh: 'm60' },
    { id: 'pilot', name: { ru: 'Лётчик', uk: 'Льотчик' }, desc: { ru: 'Летает на «Фантоме» F-4 или вертолёте «Кобра».', uk: 'Літає на «Фантомі» F-4 або вертольоті «Кобра».' }, hp: 90, spd: 1, gren: 1, band: 2, hat: 'pilot', pri: 'car15', sec: 'none', veh: 'f4' },
    { id: 'mortar', name: { ru: 'Наводчик миномёта', uk: 'Навідник міномета' }, desc: { ru: 'Вместо авиации вызывает миномёт (B) и реактивные снаряды (N), вдвое быстрее.', uk: 'Замість авіації викликає міномет (B) і реактивні снаряди (N), вдвічі швидше.' }, hp: 95, spd: 1, gren: 3, band: 2, hat: 'turban', pri: 'm16', sec: 'none', fastSupport: true },
  ],
};
const PRI_CHOICE = { sov: ['ak74', 'aks74u', 'akm', 'rpk', 'pkm', 'svd'], muj: ['m16', 'car15', 'fal', 'm60', 'bur'] };
const SEC_CHOICE = ['rpg', 'stinger', 'mines', 'none'];
const CAMO_CHOICE = { sov: ['afganka', 'butan', 'kzs', 'sand', 'gorka', 'grassg', 'snow'], muj: ['peran', 'brown', 'dark', 'patu', 'sand', 'trophy', 'grassg', 'snow'] };
const VEH_CHOICE = { sov: ['foot', 't62', 'bmp', 'btr', 'uaz', 'mi24', 'mi8', 'grad', 'podnos', 'su25', 'mig21', 'mig23', 'mig25', 'mig15', 'tu22', 'an12', 'il76'], muj: ['foot', 'm60', 'm113', 'tech', 'jeep', 'mlrs', 'm29', 'ah1', 'uh1', 'f4', 'f86', 'f14', 'b52', 'c130', 'c141'] };
const VEH_CD = 45;   // seconds before the player gets the same machine again after losing it

// ---- armament of aircraft, chosen on the loadout screen ----
const A_ = (ru, uk, o) => Object.assign({ name: { ru, uk } }, o);
const ARMS = {
  su25: [
    A_('НУРС С-5 ×40, ФАБ-250 ×4, Р-60 ×2', 'НКРС С-5 ×40, ФАБ-250 ×4, Р-60 ×2', { id: 'cas', r: 40, b: 4, a: 2 }),
    A_('НУРС С-8 ×40 (мощнее), Р-60 ×2', 'НКРС С-8 ×40 (потужніші), Р-60 ×2', { id: 's8', r: 40, rk: 's8', a: 2 }),
    A_('Тяжёлые НУРС С-24 ×8, Р-60 ×2', 'Важкі НКРС С-24 ×8, Р-60 ×2', { id: 's24', r: 8, rk: 's24', a: 2 }),
    A_('НУРС С-13 ×20 (пробивают укрытия), Р-60 ×2', 'НКРС С-13 ×20 (пробивають укриття), Р-60 ×2', { id: 's13', r: 20, rk: 's13', a: 2 }),
    A_('Сверхтяжёлые НУРС С-25 ×4, Р-60 ×2', 'Надважкі НКРС С-25 ×4, Р-60 ×2', { id: 's25', r: 4, rk: 's25', a: 2 }),
    A_('КАБ-500Кр ×4 (корректируемые), Р-60 ×2', 'КАБ-500Кр ×4 (кориговані), Р-60 ×2', { id: 'kab', b: 4, bk: 'kab500', a: 2 }),
    A_('Крылатые бомбы УПАБ-500 ×4 (планируют до 30 км, лазер), Р-60 ×2', 'Крилаті бомби УПАБ-500 ×4 (планують до 30 км, лазер), Р-60 ×2', { id: 'upab', b: 4, bk: 'upab500', a: 2 }),
    A_('ФАБ-500 ×8, Р-60 ×2', 'ФАБ-500 ×8, Р-60 ×2', { id: 'fab', b: 8, bk: 'fab500', a: 2 }),
    A_('Кассетные РБК-500 ×6, Р-60 ×2', 'Касетні РБК-500 ×6, Р-60 ×2', { id: 'rbk', b: 6, bk: 'rbk', a: 2 }),
    A_('ОДАБ-500 объёмно-детонирующие ×4, НУРС ×20', 'ОДАБ-500 об’ємно-детонуючі ×4, НКРС ×20', { id: 'odab', b: 4, bk: 'odab', r: 20 }),
    A_('Х-25 ×4 (наводимые), НУРС ×20, Р-60 ×2', 'Х-25 ×4 (керовані), НКРС ×20, Р-60 ×2', { id: 'agm', g: 4, r: 20, a: 2 }),
    A_('Х-25 ×8 — охотник за техникой', 'Х-25 ×8 — мисливець за технікою', { id: 'agm8', g: 8 }),
  ],
  mig15: [
    A_('Пушки Н-37 и НР-23 — только ствол', 'Гармати Н-37 і НР-23 — лише ствол', { id: 'gun' }),
    A_('НУРС С-5 ×16', 'НКРС С-5 ×16', { id: 'nurs', r: 16 }),
    A_('ФАБ-100 ×2, НУРС ×8', 'ФАБ-100 ×2, НКРС ×8', { id: 'bomb', b: 2, r: 8 }),
  ],
  f86: [
    A_('Шесть пулемётов M3, AIM-9 ×2', 'Шість кулеметів M3, AIM-9 ×2', { id: 'cap', a: 2 }),
    A_('НУРС HVAR ×16', 'НКРС HVAR ×16', { id: 'nurs', r: 16 }),
    A_('Бомбы M64 ×2, НУРС ×8', 'Бомби M64 ×2, НКРС ×8', { id: 'bomb', b: 2, r: 8 }),
  ],
  mig23: [
    A_('Р-23 ×2, Р-60 ×2 — истребитель', 'Р-23 ×2, Р-60 ×2 — винищувач', { id: 'cap', a: 4 }),
    A_('НУРС С-8 ×40', 'НКРС С-8 ×40', { id: 'strike', r: 40, rk: 's8' }),
    A_('ФАБ-500 ×2, Р-60 ×2', 'ФАБ-500 ×2, Р-60 ×2', { id: 'bomb', b: 2, bk: 'fab500', a: 2 }),
    A_('НУРС С-13 ×20', 'НКРС С-13 ×20', { id: 's13', r: 20, rk: 's13' }),
    A_('КАБ-500Кр ×2, Р-60 ×2', 'КАБ-500Кр ×2, Р-60 ×2', { id: 'kab', b: 2, bk: 'kab500', a: 2 }),
    A_('Крылатые бомбы УПАБ-500 ×2, Р-60 ×2', 'Крилаті бомби УПАБ-500 ×2, Р-60 ×2', { id: 'upab', b: 2, bk: 'upab500', a: 2 }),
  ],
  mig25: [
    A_('Р-40 ×4 — перехватчик', 'Р-40 ×4 — перехоплювач', { id: 'cap', a: 4 }),
    A_('ФАБ-500 ×2 (МиГ-25РБ), Р-40 ×2', 'ФАБ-500 ×2 (МіГ-25РБ), Р-40 ×2', { id: 'bomb', b: 2, bk: 'fab500', a: 2 }),
  ],
  f14: [
    A_('AIM-54 «Феникс» ×6', 'AIM-54 «Фенікс» ×6', { id: 'cap', a: 6 }),
    A_('Mk 83 ×2, AIM-9 ×2', 'Mk 83 ×2, AIM-9 ×2', { id: 'bomb', b: 2, bk: 'fab500', a: 2 }),
  ],
  mig21: [
    A_('Р-60 ×4 — истребитель', 'Р-60 ×4 — винищувач', { id: 'cap', a: 4 }),
    A_('Р-60 ×6 — перехватчик', 'Р-60 ×6 — перехоплювач', { id: 'cap6', a: 6 }),
    A_('НУРС С-5 ×32, Р-60 ×2', 'НКРС С-5 ×32, Р-60 ×2', { id: 'strike', r: 32, a: 2 }),
    A_('С-24 ×4, Р-60 ×2', 'С-24 ×4, Р-60 ×2', { id: 's24', r: 4, rk: 's24', a: 2 }),
    A_('С-13 ×10, Р-60 ×2', 'С-13 ×10, Р-60 ×2', { id: 's13', r: 10, rk: 's13', a: 2 }),
    A_('ФАБ-250 ×4, Р-60 ×2', 'ФАБ-250 ×4, Р-60 ×2', { id: 'bomb', b: 4, a: 2 }),
    A_('РБК-250 ×2, НУРС ×16', 'РБК-250 ×2, НКРС ×16', { id: 'rbk', b: 2, bk: 'rbk', r: 16 }),
  ],
  mi24: [
    A_('НУРС С-5 ×64', 'НКРС С-5 ×64', { id: 'nurs', r: 64 }),
    A_('НУРС С-8 ×40', 'НКРС С-8 ×40', { id: 's8', r: 40, rk: 's8' }),
    A_('НУРС С-13 ×20', 'НКРС С-13 ×20', { id: 's13', r: 20, rk: 's13' }),
    A_('ПТУР «Штурм» ×8, НУРС ×32', 'ПТКР «Штурм» ×8, НКРС ×32', { id: 'atgm', r: 32, g: 8 }),
    A_('ПТУР «Штурм» ×16 — против брони', 'ПТКР «Штурм» ×16 — проти броні', { id: 'atgm16', g: 16 }),
    A_('ФАБ-250 ×4, НУРС ×32', 'ФАБ-250 ×4, НКРС ×32', { id: 'bomb', r: 32, b: 4 }),
    A_('РБК-250 ×4, ПТУР ×4', 'РБК-250 ×4, ПТКР ×4', { id: 'rbk', b: 4, bk: 'rbk', g: 4 }),
  ],
  mi8: [
    A_('Десант 10 чел., НУРС ×32', 'Десант 10 ос., НКРС ×32', { id: 'desant', r: 32 }),
    A_('Десант 10 чел., ФАБ-100 ×4', 'Десант 10 ос., ФАБ-100 ×4', { id: 'desantb', b: 4 }),
    A_('НУРС ×64, без десанта', 'НКРС ×64, без десанту', { id: 'nurs', r: 64, empty: 1 }),
    A_('С-8 ×40, ФАБ-250 ×2, без десанта', 'С-8 ×40, ФАБ-250 ×2, без десанту', { id: 'gunship', r: 40, rk: 's8', b: 2, empty: 1 }),
  ],
  tu22: [
    A_('ФАБ-250 ×24', 'ФАБ-250 ×24', { id: 'fab250', b: 24 }),
    A_('ФАБ-500 ×12', 'ФАБ-500 ×12', { id: 'fab500', b: 12, bk: 'fab500' }),
    A_('ФАБ-9000 ×1 — самая большая бомба', 'ФАБ-9000 ×1 — найбільша бомба', { id: 'fab9000', b: 1, bk: 'fab9000' }),
    A_('ФАБ-1500 ×4 — разносит всё', 'ФАБ-1500 ×4 — рознесе все', { id: 'fab1500', b: 4, bk: 'fab1500' }),
    A_('Кассетные РБК-500 ×16', 'Касетні РБК-500 ×16', { id: 'rbk', b: 16, bk: 'rbk' }),
    A_('ОДАБ-500 ×10', 'ОДАБ-500 ×10', { id: 'odab', b: 10, bk: 'odab' }),
    A_('КАБ-1500 ×4 — точно в цель', 'КАБ-1500 ×4 — точно в ціль', { id: 'kab1500', b: 4, bk: 'kab1500' }),
    A_('Крылатые бомбы УПАБ-1500 ×4 — сброс издалека', 'Крилаті бомби УПАБ-1500 ×4 — скидання здалеку', { id: 'upab1500', b: 4, bk: 'upab1500' }),
    A_('Крылатые ракеты Х-22 ×3 (G — пуск по прицелу)', 'Крилаті ракети Х-22 ×3 (G — пуск за прицілом)', { id: 'cm', c: 3 }),
  ],
  f4: [
    A_('AIM-9 ×4, AIM-7 ×2 — истребитель', 'AIM-9 ×4, AIM-7 ×2 — винищувач', { id: 'cap', a: 6 }),
    A_('Mk-82 ×6, AIM-9 ×2', 'Mk-82 ×6, AIM-9 ×2', { id: 'bomb', b: 6, a: 2 }),
    A_('Mk-84 ×2, AIM-9 ×2', 'Mk-84 ×2, AIM-9 ×2', { id: 'mk84', b: 2, bk: 'fab1500', a: 2 }),
    A_('НУРС Zuni ×24, AIM-9 ×2', 'НКРС Zuni ×24, AIM-9 ×2', { id: 'zuni', r: 24, rk: 's8', a: 2 }),
    A_('«Мейверик» ×4, AIM-9 ×2', '«Мейверік» ×4, AIM-9 ×2', { id: 'agm', g: 4, a: 2 }),
    A_('GBU-10 «Пейвуэй» ×2 (корректируемые), AIM-9 ×2', 'GBU-10 «Пейвей» ×2 (кориговані), AIM-9 ×2', { id: 'gbu', b: 2, bk: 'kab1500', a: 2 }),
    A_('GBU-15 ×2 (крылатые, планирующие), AIM-9 ×2', 'GBU-15 ×2 (крилаті, плануючі), AIM-9 ×2', { id: 'gbu15', b: 2, bk: 'upab1500', a: 2 }),
    A_('Кассетные CBU ×4, AIM-9 ×2', 'Касетні CBU ×4, AIM-9 ×2', { id: 'cbu', b: 4, bk: 'rbk', a: 2 }),
  ],
  b52: [
    A_('Mk-82 ×40 — ковёр', 'Mk-82 ×40 — килим', { id: 'mk82', b: 40 }),
    A_('Mk-84 ×12', 'Mk-84 ×12', { id: 'mk84', b: 12, bk: 'fab1500' }),
    A_('Кассетные CBU ×24', 'Касетні CBU ×24', { id: 'cbu', b: 24, bk: 'rbk' }),
    A_('«Дейзи Каттер» ×1 — огромная бомба', '«Дейзі Каттер» ×1 — величезна бомба', { id: 'daisy', b: 1, bk: 'fab9000' }),
    A_('Крылатые ракеты AGM-86 ×6 (G — пуск по прицелу)', 'Крилаті ракети AGM-86 ×6 (G — пуск за прицілом)', { id: 'cm', c: 6 }),
  ],
  c130: [
    A_('Десант 30 чел. (парашютисты)', 'Десант 30 ос. (парашутисти)', { id: 'desant' }),
    A_('Mk-82 ×16 с рампы, без десанта', 'Mk-82 ×16 з рампи, без десанту', { id: 'bomb', b: 16, empty: 1 }),
  ],
  ah1: [
    A_('Гидра ×38, пушка', 'Гідра ×38, гармата', { id: 'hydra', r: 38 }),
    A_('TOW ×8, Гидра ×14', 'TOW ×8, Гідра ×14', { id: 'tow', g: 8, r: 14 }),
    A_('TOW ×16 — против брони', 'TOW ×16 — проти броні', { id: 'tow16', g: 16 }),
  ],
  uh1: [
    A_('Десант 8 чел., НУРС ×14', 'Десант 8 ос., НКРС ×14', { id: 'desant', r: 14 }),
    A_('НУРС ×38, без десанта', 'НКРС ×38, без десанту', { id: 'nurs', r: 38, empty: 1 }),
  ],
  il76: [
    A_('Десант 40 чел. (парашютисты)', 'Десант 40 ос. (парашутисти)', { id: 'desant' }),
    A_('ФАБ-500 ×24 с рампы, без десанта', 'ФАБ-500 ×24 з рампи, без десанту', { id: 'bomb', b: 24, bk: 'fab500', empty: 1 }),
  ],
  c141: [
    A_('Десант 40 чел. (парашютисты)', 'Десант 40 ос. (парашутисти)', { id: 'desant' }),
    A_('Mk-84 ×24 с рампы, без десанта', 'Mk-84 ×24 з рампи, без десанту', { id: 'bomb', b: 24, bk: 'fab500', empty: 1 }),
  ],
  an12: [
    A_('Десант 30 чел. (парашютисты)', 'Десант 30 ос. (парашутисти)', { id: 'desant' }),
    A_('ФАБ-250 ×16 с рампы, без десанта', 'ФАБ-250 ×16 з рампи, без десанту', { id: 'bomb', b: 16, empty: 1 }),
  ],
};
function applyArm(u, id) {
  const list = ARMS[u.type]; if (!list) return null;
  const A = list.find(a => a.id === id) || list[0];
  u.ammoR = A.r || 0; u.ammoB = A.b || 0; u.ammoA = A.a || 0; u.ammoG = A.g || 0; u.ammoC = A.c || 0; u.bombK = A.bk || 'bomb'; u.rocketK = A.rk || 'rocket';
  return A;
}
// ---- troops riding in BMP, BTR and Mi-8 ----
function loadTroops(v, n) {
  for (let i = 0; i < n; i++) { const m = addMan(v.side, v.pos.x, v.pos.z, pick(INF_MIX[v.side]), { mode: 'hold' }); m.inVeh = v; m.passenger = true; m.root.visible = false; }
  v.cargo = n;
}
// a guest's troops are the host's AI: the guest only keeps the count and asks the host to let them out
function guestTroops(v, para) {
  const k = v.cargo || 0; v.cargo = 0;
  if (k && v.id) NET.ev.push(['tu', v.id, para ? 1 : 0]);
  return k;
}
function unloadTroops(v) {
  if (MP.client && v.own) return guestTroops(v, false);
  let k = 0; const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), back = (v.m.half.z || 3) + 1.8;
  for (const m of UNITS) {
    if (m.inVeh !== v || !m.passenger || !m.alive) continue;
    const a = (k % 5 - 2) * 1.5, b = Math.floor(k / 5) * 1.6; k++;
    m.inVeh = null; m.passenger = false; m.root.visible = true;
    m.pos.set(v.pos.x - fx * (back + b) + fz * a, 0, v.pos.z - fz * (back + b) - fx * a); collideCircle(m.pos, 0.4); m.pos.y = heightAt(m.pos.x, m.pos.z);
    if (MISSION) orderUnit(m); else { m.ai.mode = 'hold'; m.ai.home = m.pos.clone(); }
  }
  v.cargo = 0; return k;
}
function airDrop(side) {
  const n = Math.min(16, M_cap(side)); if (n < 5) return;
  const base = MAP.bases[side], eb = MAP.bases[other(side)], dx = base.x - eb.x, dz = base.z - eb.z, L = Math.hypot(dx, dz);
  const u = addVeh(side === 'muj' ? (Math.random() < 0.5 ? 'c130' : 'c141') : (Math.random() < 0.5 ? 'an12' : 'il76'), side, base.x + dx / L * 900 + rand(-150, 150), base.z + dz / L * 900, Math.atan2(dx / L, dz / L), { alt: 320 }); u.speed = 120;
  applyArm(u, null); loadTroops(u, n); orderUnit(u);
  HUD.radio(tr(side === PL.side ? 'ourDrop' : 'enemyDrop').replace('%', u.ai.dz ? MISSION.pts.find(p => p.x === u.ai.dz.x)?.name || '' : ''));
}
function paraTroops(v) {
  if (MP.client && v.own) return guestTroops(v, true);
  let k = 0;
  for (const m of UNITS) { if (m.inVeh !== v || !m.passenger || !m.alive) continue; m.inVeh = null; m.passenger = false; m.chute = { wait: 0.4 + k * 0.45, from: v }; m.yaw = v.yaw; k++; }
  v.cargo = 0; return k;
}
// bombers: every couple of minutes each side sends a flight of Tu-22M3 over the point where the enemy is thickest
function bomberRaid(side) {
  const M = MISSION; let best = null, bn = 0;
  for (const p of M.pts) { if (p.owner === side && !p.contested) continue; const n = side === 'sov' ? p.nm : p.ns; if (n > bn || !best) { bn = n; best = p; } }
  // the big war: the thickest spotted enemy columns, if there are more men there than on any point
  const wq = M.def.war ? warBomberTarget(side) : null;
  if (wq && (wq.n > bn || Math.random() < 0.5)) {
    const at = V3(wq.x, heightAt(wq.x, wq.z), wq.z); callBombers(at, side, 3);
    let np = M.pts[0], nd = 1e9; for (const p of M.pts) { const d = Math.hypot(p.x - wq.x, p.z - wq.z); if (d < nd) { nd = d; np = p; } }
    HUD.radio(tr(side === PL.side ? 'warBombOur' : 'warBombEnemy').replace('%', np.name));
    if (side !== PL.side) HUD.warn(tr('bombersWarn'));
    return;
  }
  if (!best) return;
  const at = V3(best.x + rand(-15, 15), 0, best.z + rand(-15, 15)); at.y = heightAt(at.x, at.z);
  callBombers(at, side, 3);
  if (side === PL.side) HUD.radio(tr(side === 'muj' ? 'ourBombersM' : 'ourBombers').replace('%', best.name)); else { HUD.radio(tr('enemyBombers').replace('%', best.name)); HUD.warn(tr('bombersWarn')); }
}

// ======================= THE BATTLES =======================
// points are listed from the Soviet end of the map (north, -z) to the mujahideen end (south, +z)
const INF_MIX = { sov: ['ak', 'ak', 'ak', 'pkm', 'rpg', 'ak', 'svd', 'ak', 'stinger', 'rpg', 'ak', 'pkm'], muj: ['ak', 'ak', 'rpg', 'ak', 'pkm', 'ak', 'rpg', 'bur', 'ak', 'stinger', 'ak', 'pkm'] };
const BATTLES = [
  {
    id: 'pass', map: 'pass', own: ['sov', null, 'muj'], tickets: { sov: 280, muj: 280 },
    force: { sov: { inf: 18, veh: ['t62', 'bmp', 'btr', 'btr', 'grad'], air: ['mig25', 'mi24', 'mi24', 'su25', 'mi8'], aa: ['zu23', 'podnos', 'podnos'] }, muj: { inf: 22, veh: ['m60', 'm113', 'tech', 'mlrs'], air: ['f14', 'ah1', 'f4', 'uh1'], aa: ['m2', 'vulcan', 'm2', 'm2', 'm29', 'm29'] } },
    name: { sov: { ru: 'Прорыв через перевал Шайтан', uk: 'Прорив через перевал Шайтан' }, muj: { ru: 'Ворота перевала Шайтан', uk: 'Ворота перевалу Шайтан' } },
    brief: {
      sov: { ru: 'Отряд «Тень» засел в развалинах караван-сарая и в кишлаке у южного выхода с перевала. С ним — американские танки M60 и «Фантомы» с пакистанских аэродромов. Наша застава держит север. Захватите развалины и кишлак: сначала пусть Су-25 и «крокодилы» подавят зенитки, потом идёт броня.', uk: 'Загін «Тінь» засів у руїнах караван-сараю й у кишлаку біля південного виходу з перевалу. З ним — американські танки M60 і «Фантоми» з пакистанських аеродромів. Наша застава тримає північ. Захопіть руїни й кишлак: спершу хай Су-25 і «крокодили» придушать зенітки, потім іде броня.' },
      muj: { ru: 'Шурави хотят пройти перевал и выйти к нашему кишлаку. Развалины караван-сарая — ключ к дороге. Держите кишлак, возьмите развалины, а если хватит сил — сожгите их заставу на севере. Пулемёты M2 и «Вулканы» на склонах прикроют от вертолётов, «Фантомы» — от штурмовиков.', uk: 'Шураві хочуть пройти перевал і вийти до нашого кишлаку. Руїни караван-сараю — ключ до дороги. Тримайте кишлак, візьміть руїни, а якщо стане сил — спаліть їхню заставу на півночі. Кулемети M2 й «Вулкани» на схилах прикриють від вертольотів, «Фантоми» — від штурмовиків.' },
    },
  },
  {
    id: 'green', map: 'green', own: [null, null, null], tickets: { sov: 300, muj: 300 },
    force: { sov: { inf: 20, veh: ['t62', 'bmp', 'bmp', 'btr', 'grad'], air: ['mig25', 'mi24', 'su25', 'mig21', 'mi8'], aa: ['zu23', 'podnos', 'podnos'] }, muj: { inf: 24, veh: ['m113', 'm60', 'tech', 'mlrs'], air: ['f14', 'f4', 'ah1', 'uh1'], aa: ['m2', 'm2', 'vulcan', 'm29', 'm29'] } },
    name: { sov: { ru: 'Битва за «зелёнку»', uk: 'Битва за «зеленку»' }, muj: { ru: 'Сады над рекой', uk: 'Сади над річкою' } },
    brief: {
      sov: { ru: 'Три кишлака в садах вдоль реки: кто их держит, тот держит долину. Обе стороны выходят одновременно. Сады скрывают пехоту и гранатомётчиков — броне без пехоты туда лучше не лезть. В небе ожидаются «Фантомы» противника: истребители прикроют.', uk: 'Три кишлаки в садах уздовж річки: хто їх тримає, той тримає долину. Обидві сторони виходять одночасно. Сади ховають піхоту й гранатометників — броні без піхоти туди краще не лізти. У небі очікуються «Фантоми» противника: винищувачі прикриють.' },
      muj: { ru: 'Шурави идут в «зелёнку». Сады — наш дом: занимайте кишлаки, бейте из виноградников, жгите броню из «Карла Густава». «Кобры» и «Фантомы» поддержат с воздуха.', uk: 'Шураві йдуть у «зеленку». Сади — наш дім: займайте кишлаки, бийте з виноградників, паліть броню з «Карла Густава». «Кобри» й «Фантоми» підтримають з повітря.' },
    },
  },
  {
    id: 'desert', map: 'desert', own: ['sov', null, null, 'muj'], tickets: { sov: 320, muj: 320 },
    force: { sov: { inf: 18, veh: ['t62', 't62', 'bmp', 'btr', 'grad'], air: ['mig25', 'mi24', 'su25', 'su25', 'mig21', 'mig21', 'mi8'], aa: ['zu23', 'zu23', 'podnos', 'podnos'] }, muj: { inf: 22, veh: ['m60', 'm113', 'tech', 'tech', 'mlrs'], air: ['f14', 'f4', 'f4', 'ah1'], aa: ['vulcan', 'vulcan', 'm2', 'm29', 'm29'] } },
    name: { sov: { ru: 'Аэродром в пустыне Регистан', uk: 'Аеродром у пустелі Регістан' }, muj: { ru: 'Налёт на аэродром Регистан', uk: 'Наліт на аеродром Регістан' } },
    brief: {
      sov: { ru: 'Брошенный аэродром посреди пустыни — наёмники собираются сажать там свои «Фантомы». Захватите диспетчерскую вышку, старый кишлак и южный пост. Открытая местность: здесь решают танки и авиация, в небе будет жарко.', uk: 'Покинутий аеродром посеред пустелі — найманці збираються садити там свої «Фантоми». Захопіть диспетчерську вежу, старий кишлак і південний пост. Відкрита місцевість: тут вирішують танки й авіація, у небі буде гаряче.' },
      muj: { ru: 'Аэродром нужен нашим друзьям-лётчикам. Возьмите вышку и кишлак, выбейте шурави с северного поста. «Вулканы» у ангаров — против их «грачей», «Фантомы» — против их истребителей.', uk: 'Аеродром потрібен нашим друзям-льотчикам. Візьміть вежу й кишлак, виженіть шураві з північного посту. «Вулкани» біля ангарів — проти їхніх «грачів», «Фантоми» — проти їхніх винищувачів.' },
    },
  },
  {
    id: 'high', map: 'high', own: ['sov', 'muj', 'muj'], tickets: { sov: 300, muj: 260 },
    force: { sov: { inf: 20, veh: ['bmp', 'bmp', 'btr', 't62', 'grad'], air: ['mig25', 'mi24', 'mi24', 'su25', 'mi8'], aa: ['zu23', 'podnos', 'podnos'] }, muj: { inf: 22, veh: ['m113', 'tech', 'mlrs'], air: ['f14', 'ah1', 'uh1', 'f4'], aa: ['m2', 'm2', 'vulcan', 'vulcan', 'm29', 'm29'] } },
    name: { sov: { ru: 'Крепость под снегами', uk: 'Фортеця під снігами' }, muj: { ru: 'Орлиное гнездо', uk: 'Орлине гніздо' } },
    brief: {
      sov: { ru: 'Высоко в горах Сафедкох старая крепость-кала на холме прикрывает долину, а за ней — кишлак, где банда держит склады. Возьмите крепость, затем кишлак. Склоны холма простреливаются: БМП с десантом, вертолёты бьют по стенам.', uk: 'Високо в горах Сафедкох стара фортеця-кала на пагорбі прикриває долину, а за нею — кишлак, де банда тримає склади. Візьміть фортецю, потім кишлак. Схили пагорба прострілюються: БМП з десантом, вертольоти б’ють по стінах.' },
      muj: { ru: 'Крепость наших предков стоит над долиной. Шурави придут с севера — встречайте их со стен. «Вулканы» и пулемёты M2 на холме, пусть ни один вертолёт не долетит.', uk: 'Фортеця наших предків стоїть над долиною. Шураві прийдуть з півночі — зустрічайте їх зі стін. «Вулкани» й кулемети M2 на пагорбі, хай жоден вертоліт не долетить.' },
    },
  },
  {
    id: 'town', map: 'town', own: [null, 'muj', 'muj'], tickets: { sov: 320, muj: 280 },
    force: { sov: { inf: 24, veh: ['bmp', 'btr', 't62', 'grad'], air: ['mig25', 'mi24', 'su25', 'mi8'], aa: ['podnos', 'podnos'] }, muj: { inf: 26, veh: ['m113', 'tech', 'mlrs'], air: ['f14', 'ah1', 'uh1'], aa: ['m2', 'm2', 'm2', 'm29', 'm29'] } },
    name: { sov: { ru: 'Штурм Калабада', uk: 'Штурм Калабада' }, muj: { ru: 'Улицы Калабада', uk: 'Вулиці Калабада' } },
    brief: {
      sov: { ru: 'Городок Калабад: сотни дувалов, узкие улочки, крыши. Противник занял два квартала и рвётся в северный. Бой за каждый двор: пехота впереди, техника — за ней по главной улице, вертолёты по крышам.', uk: 'Містечко Калабад: сотні дувалів, вузькі вулички, дахи. Противник зайняв два квартали й рветься до північного. Бій за кожен двір: піхота попереду, техніка — за нею головною вулицею, вертольоти по дахах.' },
      muj: { ru: 'Калабад наш, но шурави уже на северной окраине. Держите кварталы, бейте из-за дувалов, жгите броню на узких улицах.', uk: 'Калабад наш, але шураві вже на північній околиці. Тримайте квартали, бийте з-за дувалів, паліть броню на вузьких вулицях.' },
    },
  },
  {
    id: 'valley', map: 'valley', own: ['sov',null,null,'muj'], tickets: { sov: 300, muj: 300 },
    force: { sov: { inf: 20, veh: ['bmp', 'bmp', 'btr', 't62', 'grad'], air: ['mig25', 'mi24', 'mi8', 'su25', 'mig15'], aa: ['zu23', 'podnos', 'podnos'] }, muj: { inf: 24, veh: ['m113', 'tech', 'tech', 'mlrs'], air: ['f14', 'ah1', 'uh1', 'f86'], aa: ['m2', 'm2', 'vulcan', 'm29', 'm29'] } },
    name: { sov: { ru: 'Долина Ширин-Дара', uk: 'Долина Ширін-Дара' }, muj: { ru: 'Сады Ширин-Дары', uk: 'Сади Ширін-Дари' } },
    brief: {
      sov: { ru: 'Зелёная долина с быстрой рекой и садами на склонах. Два кишлака и старые развалины держит отряд «Сокол». Пехота в садах почти невидима — смотрите в оба, работайте парами.', uk: 'Зелена долина зі швидкою річкою й садами на схилах. Два кишлаки й старі руїни тримає загін «Сокіл». Піхота в садах майже невидима — дивіться в обидва, працюйте парами.' },
      muj: { ru: 'Шурави идут в нашу долину. Сады и кусты — наше укрытие: ложись в траву, жди, бей в упор. Держите кишлаки и развалины.', uk: 'Шураві йдуть у нашу долину. Сади й кущі — наше укриття: лягай у траву, чекай, бий упритул. Тримайте кишлаки й руїни.' },
    },
  },
  {
    id: 'winter', map: 'winter', own: ['sov',null,null,'muj'], tickets: { sov: 300, muj: 280 },
    force: { sov: { inf: 20, veh: ['bmp', 'btr', 't62', 'grad'], air: ['mig25', 'mi24', 'mi8', 'mig15'], aa: ['zu23', 'podnos', 'podnos'] }, muj: { inf: 22, veh: ['m113', 'tech', 'mlrs'], air: ['f14', 'ah1', 'uh1', 'f86'], aa: ['m2', 'vulcan', 'm2', 'm29', 'm29'] } },
    name: { sov: { ru: 'Зимний перевал Кафир-Кала', uk: 'Зимовий перевал Кафір-Кала' }, muj: { ru: 'Метель над Кафир-Калой', uk: 'Хуртовина над Кафір-Калою' } },
    brief: {
      sov: { ru: 'Снегопад, низкие облака, видимость плохая. Противник засел в развалинах, кишлаке и южном посту. Авиация работает с трудом — основная надежда на броню и пехоту.', uk: 'Снігопад, низькі хмари, видимість погана. Противник засів у руїнах, кишлаку й південному посту. Авіація працює важко — головна надія на броню й піхоту.' },
      muj: { ru: 'Метель — наш союзник: вертолёты шурави слепы. Держите развалины и кишлак, отбейте их северный пост.', uk: 'Хуртовина — наш союзник: вертольоти шураві сліпі. Тримайте руїни й кишлак, відбийте їхній північний пост.' },
    },
  },
  {
    id: 'oasis', map: 'oasis', own: [null,null,null], tickets: { sov: 300, muj: 300 },
    force: { sov: { inf: 20, veh: ['t62', 'bmp', 'btr', 'uaz', 'grad'], air: ['mig25', 'mi24', 'su25', 'mig21', 'mi8'], aa: ['zu23', 'podnos', 'podnos'] }, muj: { inf: 24, veh: ['m60', 'm113', 'tech', 'mlrs'], air: ['f14', 'f4', 'ah1', 'f86'], aa: ['m2', 'vulcan', 'm29', 'm29'] } },
    name: { sov: { ru: 'Оазис Чахар-Бург', uk: 'Оазис Чахар-Бург' }, muj: { ru: 'Пальмы Чахар-Бурга', uk: 'Пальми Чахар-Бургу' } },
    brief: {
      sov: { ru: 'Закат над оазисом: пальмовые рощи и три кишлака вдоль реки посреди песков. Обе стороны выходят одновременно. В роще легко затеряться — и легко нарваться на засаду.', uk: 'Захід сонця над оазисом: пальмові гаї й три кишлаки вздовж річки серед пісків. Обидві сторони виходять одночасно. У гаю легко загубитися — і легко нарватися на засідку.' },
      muj: { ru: 'Оазис — вода и жизнь для всей округи. Займите кишлаки, пока солнце не село.', uk: 'Оазис — вода й життя для всієї округи. Займіть кишлаки, поки сонце не сіло.' },
    },
  },
  {
    id: 'forest', map: 'forest', own: ['sov',null,'muj'], tickets: { sov: 300, muj: 300 },
    force: { sov: { inf: 22, veh: ['bmp', 'btr', 'btr', 'grad'], air: ['mig25', 'mi24', 'mi8', 'mig15'], aa: ['zu23', 'podnos', 'podnos'] }, muj: { inf: 26, veh: ['m113', 'tech', 'mlrs'], air: ['f14', 'ah1', 'uh1'], aa: ['m2', 'm2', 'vulcan', 'm29', 'm29'] } },
    name: { sov: { ru: 'Леса Даре-Нур', uk: 'Ліси Даре-Нур' }, muj: { ru: 'Лесная засада', uk: 'Лісова засідка' } },
    brief: {
      sov: { ru: 'Густой лес, туман и узкая дорога вдоль реки. Противник прячется в чаще — техника видит его в последний момент. Возьмите развалины в центре и дальний кишлак.', uk: 'Густий ліс, туман і вузька дорога вздовж річки. Противник ховається в хащах — техніка бачить його в останню мить. Візьміть руїни в центрі й дальній кишлак.' },
      muj: { ru: 'Лес укроет нас от вертолётов. Бейте колонну из чащи, держите развалины и кишлак.', uk: 'Ліс сховає нас від вертольотів. Бийте колону з хащів, тримайте руїни й кишлак.' },
    },
  },
  {
    id: 'trench', map: 'trench', own: ['sov',null,'muj'], tickets: { sov: 320, muj: 320 },
    force: { sov: { inf: 26, veh: ['t62', 'bmp', 'btr', 'grad'], air: ['mig25', 'mi24', 'su25', 'mi8'], aa: ['zu23', 'podnos', 'podnos'] }, muj: { inf: 28, veh: ['m60', 'm113', 'tech', 'mlrs'], air: ['f14', 'ah1', 'f4'], aa: ['m2', 'm2', 'vulcan', 'm29', 'm29'] } },
    name: { sov: { ru: 'Рубеж Сурх-Тепа', uk: 'Рубіж Сурх-Тепа' }, muj: { ru: 'Окопы Сурх-Тепы', uk: 'Окопи Сурх-Тепи' } },
    brief: {
      sov: { ru: 'Три линии окопов поперёк долины: брустверы, пулемётные гнёзда, блиндажи, колючая проволока. Наша линия — северная, их — южная. Возьмите среднюю линию, потом их окопы. Пригнитесь в траншее — бруствер укрывает целиком.', uk: 'Три лінії окопів поперек долини: бруствери, кулеметні гнізда, бліндажі, колючий дріт. Наша лінія — північна, їхня — південна. Візьміть середню лінію, потім їхні окопи. Пригніться в траншеї — бруствер укриває повністю.' },
      muj: { ru: 'Шурави окопались на севере, мы — на юге. Средняя линия ничья: кто её возьмёт, тот держит долину. Не высовывайтесь из траншей зря.', uk: 'Шураві окопалися на півночі, ми — на півдні. Середня лінія нічия: хто її візьме, той тримає долину. Не висовуйтеся з траншей даремно.' },
    },
  },
];
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
// ---- the big war: every battle again on its map stretched to 25 km, a thousand men a side ----
const WAR_PRE = {
  ru: 'Большая война: 25×25 км, по 1000 бойцов с каждой стороны отделениями по 10 человек. Сутки проходят за 40 минут, погода меняется. ',
  uk: 'Велика війна: 25×25 км, по 1000 бійців з кожного боку відділеннями по 10 людей. Доба минає за 40 хвилин, погода змінюється. ',
  en: 'Total war: 25×25 km, a thousand men a side in squads of ten. A day passes in 40 minutes and the weather changes. ',
};
const WAR_BATTLES = BATTLES.map(b => {
  const md = MAPS[b.map + '_war'], F = b.force;
  const x3 = s => ({ inf: 30, veh: [...F[s].veh, ...F[s].veh, ...F[s].veh], air: [...F[s].air, ...F[s].air], aa: [...F[s].aa, ...F[s].aa] });
  const nm = o => ({ ru: o.ru, uk: o.uk || o.ru, en: EN[o.ru] || o.ru });
  const br = o => ({ ru: WAR_PRE.ru + o.ru, uk: WAR_PRE.uk + (o.uk || o.ru), en: WAR_PRE.en + (EN[o.ru] || o.ru) });
  // who holds what at the start: the battle's own points as they were, the north for the Soviets, the south for the mujahideen
  const own = md.points.map((id, i) => { const j = MAPS[b.map].points.indexOf(id); return j >= 0 ? b.own[j] : md.ptZ[i] < -2500 ? 'sov' : md.ptZ[i] > 2500 ? 'muj' : null; });
  return { id: b.id + '_war', war: true, map: b.map + '_war', base: b.id, own, tickets: { sov: 2000, muj: 2000 }, force: { sov: x3('sov'), muj: x3('muj') }, name: { sov: nm(b.name.sov), muj: nm(b.name.muj) }, brief: { sov: br(b.brief.sov), muj: br(b.brief.muj) } };
});
const battleById = id => BATTLES.find(b => b.id === id) || WAR_BATTLES.find(b => b.id === id) || null;

// ======================= THE BATTLE DIRECTOR =======================
function placeR(P) { return P.kind === 'village' ? Math.min(P.r * 0.6, 60) : P.kind === 'post' ? P.r + 4 : P.r; }
function startMission(def, side, L) {
  clearWorld();
  const M = MISSION = { def, side, t: 0, ended: false, bombUsed: false, vcd: {}, respawnT: 0 };
  M.win = () => { if (!M.ended) { M.ended = true; setTimeout(() => endMission(true), 3000); } };
  M.fail = why => { if (!M.ended) { M.ended = true; M.why = why; setTimeout(() => endMission(false, why), 2500); } };
  M.use = p => null;
  M.tickets = Object.assign({}, def.tickets);
  M.pts = MAP.points.map((id, i) => { const P = PLACES[id]; const o = def.own[i]; return { id, name: LETTERS[i], x: P.x, z: P.z, r: placeR(P), P, owner: o, cap: o === 'sov' ? 1 : o === 'muj' ? -1 : 0, contested: false }; });
  M.slots = { sov: [], muj: [] }; M.waveT = { sov: 0, muj: 1.5 }; M.raidT = { sov: rand(70, 100), muj: rand(90, 130) }; M.bombCd = 0; M.bleedT = 5; M.capT = 0; M.aiT = 0;
  if (!MP.client) for (const s of ['sov', 'muj']) {
    const F = def.force[s];
    F.veh.forEach((type, i) => M.slots[s].push({ type, kind: 'veh', u: null, t: i * 5 }));
    F.air.forEach((type, i) => M.slots[s].push({ type, kind: 'air', u: null, t: 25 + i * 20 }));
    // anti-aircraft guns stand by the points the side holds at the start, and at its base
    const spots = M.pts.filter(p => p.owner === s).concat([MAP.bases[s]]);
    F.aa.forEach((type, i) => { const p = spots[i % spots.length], a = rand(0, 6.28), r = (p.r || 30) * 0.6 + rand(5, 20), q = freeSpot(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, 10); addVeh(type, s, q.x, q.z, rand(0, 6.28)); });
    // a garrison at the points it holds (in the big war the squads stand there instead)
    if (!def.war) for (const p of M.pts.filter(p => p.owner === s)) for (let k = 0; k < Math.ceil(F.inf / 4); k++) { const q = freeSpot(p.x, p.z, p.r * 0.9); addMan(s, q.x, q.z, pick(INF_MIX[s]), { mode: 'hold' }); }
  }
  updateFlags();
  GAME.side = side;
  if (def.war) { warStart(M); cycleStart(MAP); }
  spawnPlayerBattle(L);
  if (def.war) terrainLod(PL.body ? PL.body.pos : camera.position, true);   // the ground round the player at full detail before the first frame
}
// where a side's infantry comes in: its foremost safe point, or a rally point short of the nearest point it does not hold
function frontSpawn(side) {
  const M = MISSION, eb = MAP.bases[other(side)], base = MAP.bases[side];
  let best = null, bd = 1e9;
  for (const p of M.pts) if (p.owner === side && !p.contested && p.cap * (side === 'sov' ? 1 : -1) > 0.95) { const d = Math.hypot(p.x - eb.x, p.z - eb.z); if (d < bd) { bd = d; best = p; } }
  if (best) { const dx = base.x - best.x, dz = base.z - best.z, L = Math.hypot(dx, dz) || 1; return { x: best.x + dx / L * best.r * 0.6, z: best.z + dz / L * best.r * 0.6, r: best.r * 0.5 }; }
  let tgt = null, td = 1e9;
  for (const p of M.pts) if (p.owner !== side) { const d = Math.hypot(p.x - base.x, p.z - base.z); if (d < td) { td = d; tgt = p; } }
  if (!tgt) return { x: base.x, z: base.z, r: 25 };
  const dx = base.x - tgt.x, dz = base.z - tgt.z, L = Math.hypot(dx, dz) || 1, k = Math.min(1, 320 / L);
  return { x: tgt.x + dx * k, z: tgt.z + dz * k, r: 25 };
}
// which point a unit should go for: points it does not hold and its own points under attack, the nearer the likelier
function pickPoint(side, from) {
  const M = MISSION, sg = side === 'sov' ? 1 : -1; let tot = 0;
  const D = MAP.big ? 2500 : 450;
  const w = M.pts.map(p => { const d = Math.hypot(p.x - from.x, p.z - from.z); let k = p.owner !== side ? 3 : p.contested || p.cap * sg < 0.9 ? 4 : 0.5; k /= 1 + d / D; tot += k; return k; });
  let r = Math.random() * tot; for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return M.pts[i]; }
  return M.pts[0];
}
function orderUnit(u) {
  if (u.S && u.S.arty) return;   // the batteries fire from the rear
  const M = MISSION, A = u.ai, p = pickPoint(u.side, u.pos); A.bt = rand(30, 50); A.pt = p;
  if (u.kind === 'man') { A.mode = 'advance'; A.goal = V3(p.x + rand(-1, 1) * p.r * 0.7, 0, p.z + rand(-1, 1) * p.r * 0.7); A.home = A.goal.clone(); }
  else if (u.cls === 'heli' && (u.cargo > 0 || u.S.seats)) { const b = MAP.bases[u.side], dx = b.x - p.x, dz = b.z - p.z, L = Math.hypot(dx, dz) || 1, k = p.r + 70; A.lz = V3(p.x + dx / L * k, 0, p.z + dz / L * k); A.phase = A.phase || 'go'; A.home = V3(b.x, 0, b.z); A.bt = 999; }
  else if (u.cls === 'heli') A.center = V3(p.x, 0, p.z);
  else if (u.S.transport) { A.dz = V3(p.x, heightAt(p.x, p.z), p.z); A.phase = A.phase || 'go'; A.bt = 999; }
  else if (u.cls === 'plane') { A.center = V3(p.x, 0, p.z); A.role = u.S.fighter ? 'cap' : 'cas'; }
  else if (u.cls !== 'static') {
    // armour stops at the edge of the point, on its own side, instead of ramming into the houses
    const dx = u.pos.x - p.x, dz = u.pos.z - p.z, L = Math.hypot(dx, dz) || 1, k = Math.min(p.r * 0.8, 35);
    const end = V3(p.x + dx / L * k + rand(-8, 8), 0, p.z + dz / L * k + rand(-8, 8)); A.path = [];
    if (Math.abs(end.z - u.pos.z) > 220 && Math.abs(u.pos.x - roadX(u.pos.z)) < 160) { const rp = roadPath(u.pos.z, end.z + Math.sign(u.pos.z - end.z) * 60); for (let i = 3; i < rp.length; i += 5) A.path.push(rp[i]); }
    A.path.push(end); A.pi = 0; A.avO = 0; A.go = true; A.spd = rand(0.55, 0.75); A.ahead = null;
  }
}
function spawnSquad(side, n) {
  const sp = frontSpawn(side);
  for (let i = 0; i < n; i++) { const q = freeSpot(sp.x, sp.z, sp.r + 8); const u = addMan(side, q.x, q.z, pick(INF_MIX[side]), { mode: 'hold' }); orderUnit(u); }
}
// how many more soldiers a side may have on the field
const M_cap = side => MISSION.def.force[side].inf + 8 - UNITS.filter(u => u.kind === 'man' && u.alive && u.side === side && !u.squad).length;   // (the big war's squads are counted apart)
function spawnSlot(side, sl, noTroops) {
  const base = MAP.bases[side], eb = MAP.bases[other(side)], dx = base.x - eb.x, dz = base.z - eb.z, L = Math.hypot(dx, dz), bx = dx / L, bz = dz / L;
  const yaw = Math.atan2(bx, bz);   // facing the enemy
  let u;
  if (sl.kind === 'air') {
    const S = VSPEC[sl.type], back = S.cls === 'plane' ? 550 : 250, x = base.x + bx * back + rand(-200, 200), z = base.z + bz * back + rand(-100, 100);
    u = addVeh(sl.type, side, x, z, yaw, { alt: S.cls === 'plane' ? 380 : 90 }); u.speed = S.transport ? 120 : S.cls === 'plane' ? 180 : 35;
  } else {
    // in the big war armour comes up the road a kilometre behind the front, not 10 km back at the base
    const r = MISSION.def.war ? warRear(side, 1000 + rand(0, 500)) : null;
    const z = r ? r.z : base.z - bz * 70 + rand(-25, 25), x = roadX(z) + rand(-8, 8);
    u = addVeh(sl.type, side, x, z, yaw);
  }
  applyArm(u, null);
  const seats = u.S.seats || 0, n = noTroops ? 0 : Math.min(seats, Math.max(0, M_cap(side)));
  if (seats && n > 0) loadTroops(u, n);
  sl.u = u; orderUnit(u);
}
function updateFlags() {
  for (const F of FLAGS) {
    if (!F.place || !F.mesh) continue;
    const p = MISSION && MISSION.pts.find(q => q.id === F.place); if (!p) continue;
    F.mesh.material.map = p.owner === 'sov' ? FLAG_TEX.red : p.owner === 'muj' ? FLAG_TEX.green : FLAG_TEX.white; F.mesh.material.needsUpdate = true;
  }
}
// ---- the drop-off point (LZ) for a player who drives a BMP, BTR or Mi-8 with troops ----
const LZ = { p: null, pt: null, mesh: null, inside: false, smokeT: 0 };
function lzFor(v) {
  let best = null, bd = 1e9;
  for (const p of MISSION.pts) if (p.owner !== v.side || p.contested) { const d = Math.hypot(p.x - v.pos.x, p.z - v.pos.z); if (d < bd) { bd = d; best = p; } }
  if (!best) return null;
  const b = MAP.bases[v.side], dx = b.x - best.x, dz = b.z - best.z, L = Math.hypot(dx, dz) || 1, k = v.cls === 'plane' ? 0 : best.r + (isAir(v) ? 60 : 45);
  const q = freeSpot(best.x + dx / L * k, best.z + dz / L * k, 15);
  return { x: q.x, z: q.z, pt: best };
}
function lzMesh() {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(LZ_R - 1.2, LZ_R, 48), new THREE.MeshBasicMaterial({ color: 0xffd23c, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; g.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(LZ_R, LZ_R, 40, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd23c, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.y = 20; g.add(beam);
  g.userData = { ring, beam }; scene.add(g); return g;
}
const LZ_R = 16;
function clearLZ() {
  if (LZ.mesh) { scene.remove(LZ.mesh); LZ.mesh.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); }
  LZ.p = LZ.pt = LZ.mesh = null; LZ.inside = false;
}
function updateLZ(dt) {
  const v = PL.veh;
  if (!(v && v.alive && v.cargo > 0 && (v.cls !== 'plane' || v.S.transport) && PL.body && PL.body.alive)) { if (LZ.p) clearLZ(); return; }
  if (!LZ.p || LZ.pt.owner === v.side && !LZ.pt.contested) {   // a new drop-off point, by the nearest point still to take
    clearLZ(); const z = lzFor(v); if (!z) return;
    LZ.p = z; LZ.pt = z.pt; LZ.mesh = lzMesh(); HUD.radio(tr('lzSet').replace('%', z.pt.name));
  }
  let h = -1e9; for (let a = 0; a < 6.28; a += 0.8) h = Math.max(h, heightAt(LZ.p.x + Math.cos(a) * LZ_R, LZ.p.z + Math.sin(a) * LZ_R));
  LZ.mesh.position.set(LZ.p.x, Math.max(h, heightAt(LZ.p.x, LZ.p.z)) + 0.25, LZ.p.z);
  const t = MISSION.t; LZ.mesh.userData.ring.material.opacity = 0.55 + Math.sin(t * 4) * 0.25; LZ.mesh.userData.beam.material.opacity = 0.07 + Math.sin(t * 2) * 0.03;
  if ((LZ.smokeT -= dt) <= 0) { LZ.smokeT = 0.12; SMOKE.add(LZ.p.x + rand(-1, 1), heightAt(LZ.p.x, LZ.p.z) + 0.3, LZ.p.z + rand(-1, 1), rand(-0.4, 0.4) + 0.6, rand(1.5, 3), rand(-0.4, 0.4), rand(5, 8), 0.8, 7, 0xd8b02a, 0xe0cf80, 0.8, 0, 0.3, -0.05); }
  const d = Math.hypot(v.pos.x - LZ.p.x, v.pos.z - LZ.p.z), inside = d < LZ_R + (v.cls === 'plane' ? 140 : isAir(v) ? 8 : 2);
  if (inside && !LZ.inside) HUD.msg(tr(v.cls === 'plane' ? 'lzHereAir' : isAir(v) ? 'lzHereHeli' : 'lzHere'));
  LZ.inside = inside;
}
function updateMission(dt) {
  const M = MISSION; if (!M || M.ended) return;
  M.t += dt; updateLZ(dt);
  // the player: a few seconds after death the loadout screen comes back for the next life
  if (PL.body && !PL.body.alive && GAME.state === 'play') { M.respawnT += dt; if (M.respawnT > 3.5) { M.respawnT = 0; openRespawn(); } }
  if (MP.client) {   // a guest: the host runs the battle, the reserves come over the network
    if (M.tickets.sov <= 0 || M.tickets.muj <= 0) { if (M.tickets[PL.side] > 0) { HUD.radio(tr('enemyBroken')); M.win(); } else M.fail(tr('weBroken')); }
    return;
  }
  if (M.def.war) warUpdate(dt);
  // capture
  if ((M.capT -= dt) <= 0) {
    M.capT = 0.5;
    for (const p of M.pts) {
      let ns = 0, nm = 0;
      for (const u of UNITS) {
        if (!u.alive || isAir(u) || u.cls === 'static' || u.inVeh || u.kind === 'veh' && !u.crew && !u.player) continue;
        const dx = u.pos.x - p.x, dz = u.pos.z - p.z; if (dx * dx + dz * dz > p.r * p.r) continue;
        const w = u.kind === 'veh' ? 2 : 1; if (u.side === 'sov') ns += w; else if (u.side === 'muj') nm += w;
      }
      if (WAR.on) { const c = warCount(p); ns += c.s; nm += c.m; }   // squads that are only spots on the map
      p.contested = ns > 0 && nm > 0; p.ns = ns; p.nm = nm;
      const old = p.owner;
      if (!p.contested && ns + nm > 0) {
        const k = 0.5 * (0.05 + 0.015 * Math.min(ns + nm, 6)) * (ns ? 1 : -1);
        p.cap = clamp(p.cap + k, -1, 1);
        if (p.cap >= 1) p.owner = 'sov'; else if (p.cap <= -1) p.owner = 'muj';
        else if (p.owner === 'sov' && p.cap < 0 || p.owner === 'muj' && p.cap > 0) p.owner = null;
      }
      if (p.owner !== old) {
        updateFlags();
        if (p.owner === PL.side) HUD.radio(tr('ptTaken').replace('%', p.name));
        else if (old === PL.side) HUD.radio(tr('ptLost').replace('%', p.name));
      }
    }
  }
  // the side with fewer points bleeds tickets
  if ((M.bleedT -= dt) <= 0) {
    M.bleedT = 5;
    const ns = M.pts.filter(p => p.owner === 'sov').length, nm = M.pts.filter(p => p.owner === 'muj').length, bk = M.def.war ? 0.3 : 1;   // the big war has many points and a long day
    if (ns > nm) M.tickets.muj -= (ns - nm) * bk; else if (nm > ns) M.tickets.sov -= (nm - ns) * bk;
  }
  // reinforcements: infantry in waves (the big war sends whole squads), machines when their slot is empty
  for (const s of ['sov', 'muj']) {
    if (!M.def.war && (M.waveT[s] -= dt) <= 0) {
      M.waveT[s] = 12;
      const alive = UNITS.filter(u => u.kind === 'man' && u.alive && u.side === s && !u.isPlayer).length, cap = M.def.force[s].inf;
      if (alive < cap) spawnSquad(s, Math.min(6, cap - alive));
    }
    for (const sl of M.slots[s]) {
      if (sl.u && (sl.u.alive || sl.u.falling) && !sl.u.gone && !sl.u.player) continue;
      if (sl.u && sl.u.player) continue;   // the player took it
      if (sl.u) { sl.t = sl.kind === 'air' ? 75 : 55; sl.u = null; }
      if ((sl.t -= dt) <= 0) spawnSlot(s, sl);
    }
  }
  M.dropT = M.dropT || { sov: rand(60, 90), muj: rand(80, 120) };
  for (const s of ['sov', 'muj']) if ((M.dropT[s] -= dt) <= 0) { M.dropT[s] = rand(130, 190); airDrop(s); }
  for (const s of ['sov', 'muj']) if ((M.raidT[s] -= dt) <= 0) { M.raidT[s] = rand(140, 200); bomberRaid(s); }
  // orders: units that reached their point, or waited long enough, get a new one
  if ((M.aiT -= dt) <= 0) {
    M.aiT = 1;
    for (const u of UNITS) {
      if (!u.alive || u.isPlayer || u.player || u.remote || !u.ai || u.cls === 'static' || u.side === 'none' || u.type === 'depot') continue;
      if (u.passenger || u.squad || u.evac) continue;   // (a transport the player called goes where evac.js sends it)   // a squad's men take their orders from the squad
      const A = u.ai;
      // armour drops its troops near the point, or when it is hit hard or stuck
      if (u.cargo > 0 && !isAir(u)) { if (PL.ride === u) { const p = A.pt; if (!p || Math.hypot(p.x - u.pos.x, p.z - u.pos.z) < p.r + 70 || A.path && A.pi >= A.path.length) u.arrived = true; continue; } const p = A.pt, d = p ? Math.hypot(p.x - u.pos.x, p.z - u.pos.z) : 0; if (!p || d < p.r + 70 || u.hp < u.maxHp * 0.5 || A.path && A.pi >= A.path.length || (A.stuckN = (Math.abs(u.speed) < 0.5 ? (A.stuckN || 0) + 1 : 0)) > 8) unloadTroops(u); }
      A.bt = (A.bt ?? 0) - 1;
      const arrived = u.kind === 'man' ? A.mode === 'hold' && A.pt && (A.pt.owner === u.side && !A.pt.contested) : u.kind === 'veh' && !isAir(u) && A.path && A.pi >= A.path.length;
      if (A.bt <= 0 || arrived && A.bt < 20) orderUnit(u);
    }
  }
  if (M.tickets.sov <= 0 || M.tickets.muj <= 0) {
    M.tickets.sov = Math.max(0, M.tickets.sov); M.tickets.muj = Math.max(0, M.tickets.muj);
    if (M.tickets[PL.side] > 0) { HUD.radio(tr('enemyBroken')); M.win(); } else M.fail(tr('weBroken'));
  }
}
onKill = (u, from) => {
  const M = MISSION; if (!M) return;
  if (MP.client) { if (u.playerVeh) M.vcd[u.type] = M.t + VEH_CD; return; }
  if (from && (from.isPlayer || from.player) && u.side !== PL.side) { HUD.kill(u); GAME.kills = (GAME.kills || 0) + 1; }
  if (u.side === 'sov' || u.side === 'muj') M.tickets[u.side] -= u.kind === 'man' ? 1 : isAir(u) ? 5 : u.cls === 'static' ? 1 : 3;
  if (u.playerVeh) M.vcd[u.type] = M.t + VEH_CD;
};
// ---- the player enters the battle ----
function vehReady(type) { const M = MISSION; return !M || !M.vcd[type] || M.vcd[type] <= M.t; }
function spawnPlayerBattle(L) {
  const M = MISSION, side = M.side, base = MAP.bases[side], eb = MAP.bases[other(side)];
  const dx = base.x - eb.x, dz = base.z - eb.z, D = Math.hypot(dx, dz), bx = dx / D, bz = dz / D, yaw = Math.atan2(bx, bz);
  M.respawnT = 0;
  if (L.role === 'ride' && VSPEC[L.veh] && VSPEC[L.veh].seats) {   // riding as a trooper: the AI drives, the player watches, then jumps
    const sl = { kind: VSPEC[L.veh].cls === 'heli' || VSPEC[L.veh].cls === 'plane' ? 'air' : 'ground', type: L.veh }; spawnSlot(side, sl, MP.client); const u = sl.u;
    // a guest's transport is his own machine, driven by the AI on his side and sent to the host like any of his
    // machines; the guest keeps only the count of the troops, the host loads its AI into the machine and lets them out
    if (MP.client) { u.own = true; u.crew = true; u.fakeCargo = true; u.cargo = Math.min(u.S.seats - 1, u.S.transport ? 12 : 6); }
    else if (!u.cargo) loadTroops(u, Math.min(u.S.seats - 1, u.S.transport ? 12 : 6));
    spawnPlayer(side, u.pos.x, u.pos.z, u.yaw, L); startRide(u); return;
  }
  if (L.veh && L.veh !== 'foot' && vehReady(L.veh)) {
    const S = VSPEC[L.veh]; let u;
    const fs = S.cls === 'plane' && L.start !== 'air' ? aeroStart(side) : null;
    if (fs) { spawnPlayer(side, fs.x, fs.z, fs.yaw, L); u = addVeh(L.veh, side, fs.x, fs.z, fs.yaw, { alt: 0 }); aeroStand(u); }   // on the runway of the home field (aero.js)
    else if (S.cls === 'plane') { const x = base.x + bx * 500, z = base.z + bz * 500, hi = !!S.high; spawnPlayer(side, x, z, yaw, L); u = addVeh(L.veh, side, x, z, yaw, { alt: hi ? 1000 : 380 }); u.speed = S.maxV * 0.6; u.thr = 0.7; }
    else if (S.cls === 'heli') { const r = M.def.war ? warRear(side, 1500) : null, x = r ? r.x : base.x - bx * 60, z = r ? r.z : base.z - bz * 60; spawnPlayer(side, x, z, yaw, L); u = addVeh(L.veh, side, x, z, yaw, { alt: 25 }); u.vel.set(0, 0, 0); }
    else { const r = M.def.war ? warRear(side, 700) : null, z = r ? r.z : base.z - bz * 45, x = roadX(z) + 6; spawnPlayer(side, x, z, yaw, L); u = addVeh(L.veh, side, x, z, yaw); }   // the big war: near the front, not 10 km back
    const arm = applyArm(u, L.arm && L.arm[L.veh]);
    if (u.S.seats && !(arm && arm.empty)) { if (MP.client) u.cargo = Math.min(u.S.seats, 8); else loadTroops(u, Math.min(u.S.seats, 8)); }   // a guest's troops: the host loads its AI into his machine
    u.armId = arm && arm.id; u.flares0 = 8;
    u.playerVeh = true; u.own = true; PL.ownVeh = u; enterVeh(u); if (fs) HUD.msg(tr('startHint')); PL.camYaw = yaw; PL.camPitch = S.cls === 'plane' ? -0.1 : PL.camPitch;
  } else {
    const sp = frontSpawn(side), q = freeSpot(sp.x, sp.z, sp.r);
    let tgt = M.pts.find(p => p.owner !== side) || M.pts[0];
    spawnPlayer(side, q.x, q.z, Math.atan2(-(tgt.x - q.x), -(tgt.z - q.z)), L);
  }
}
// the battle panel: tickets and the points
function battleHud() {
  const M = MISSION; if (!M) return '';
  const me = PL.side, en = other(me);
  const pts = M.pts.map(p => `<span class="pt ${p.owner === me ? 'own' : p.owner ? 'en' : ''}${p.contested ? ' fight' : ''}">${p.name}</span>`).join('');
  return `<span class="tk own">${tr(me === 'sov' ? 'sideSovS' : 'sideMujS')} ${Math.ceil(M.tickets[me])}</span>${pts}<span class="tk en">${Math.ceil(M.tickets[en])} ${tr(en === 'sov' ? 'sideSovS' : 'sideMujS')}</span>`;
}
function battleObjectives(M) {
  const me = PL.side, list = M.pts.map(p => ({ text: `${tr('point')} ${p.name}${p.contested ? ' — ' + tr('fight') : ''}`, done: p.owner === me }));
  list.unshift({ text: tr('holdPts'), done: false });
  return list;
}
function battleMarker(M) {
  if (!PL.body) return null;
  if (LZ.p) return V3(LZ.p.x, heightAt(LZ.p.x, LZ.p.z), LZ.p.z); const P = PL.veh ? PL.veh.pos : PL.body.pos; let best = null, bd = 1e9;
  for (const p of M.pts) if (p.owner !== PL.side || p.contested) { const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < bd) { bd = d; best = p; } }
  return best ? V3(best.x, heightAt(best.x, best.z), best.z) : null;
}
function clearWorld() {
  warStop(); cycleStop(); digClear(); evacClear(); reinClear(); artyClear(); markClear(); PL.evacMap = null;
  for (const u of [...UNITS]) { if (u.chute && u.chute.g) scene.remove(u.chute.g); removeUnit(u); }
  for (const p of PROJ) scene.remove(p.mesh); PROJ.length = 0;
  for (const t of TRAPS) scene.remove(t.mesh); TRAPS.length = 0;
  FIRES.length = 0; FIRE.n = SMOKE.n = 0; TRC.list.length = 0;
  for (const m of SCORCH.list) if (m) m.scale.set(0.001, 0.001, 1);
  PL.body = null; PL.veh = null; ridePurge(); clearLZ(); PL.smoke = null; GAME.kills = 0;
}

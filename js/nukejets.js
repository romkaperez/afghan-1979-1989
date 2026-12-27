'use strict';
// ======================= NUCLEAR JETS: SU-24 AND F-16 =======================
// One light carrier for each side, in the hangar only in the nuclear escalation.
// The Su-24, the Soviet swing-wing front-line bomber: two men side by side, wings from 16 to 69 degrees, one nuclear bomb under the
// belly. Faster and nimbler than the Tu-160, but far less sturdy.
VSPEC.su24 = { cls: 'plane', arm: 1, hp: 620, build: buildSu24, gun: 'gsh23', bombs: 8, aam: 2, mach: 1, vmax: 460, maxV: 340, ptr: 0.65 };
GEAR.su24 = { H: 2.5, pm: 0.16, n: -6.4, m: [1.5, 1.8], r: 0.46, w: 2 };
ENG.su24 = { v: 1.1, R: 1300, roar: [380, 1.2], hiss: [1600, 0.45], hz: 2250, w: [[1, 0.05], [1.45, 0.025]], det: 0.007, ab: 1.3 };   // two AL-21F
D2_NUM.su24 = ['hull', null, 2.4, 0.6, 2, D2_R];
CK_BOMBERS.su24 = { name: 'Су-24', w: 1.7, top: 0.34, panes: 2, post: 0.045, midPost: 0.06, posts: [0], blind: 0.5, panel: 0x4a8a86, tub: 0x4f7f7a, wall: 0x6f8a86, frame: 0x7c8784, thr: 2, sweep: true, ctl: 'stick', over: true, live: [-0.02, 0.07, 0.055, 2.15], mid: [['radar', 0.22, 0.07, 0.14, 0.14, true]],
  dials: XC => [...[-XC, XC].flatMap(x => ckGrid(x - 0.16, -0.09, 4, 1, 0.09, 0.09)), ...ckGrid(XC + 0.04, 0.08, 2, 1, 0.09, 0.09)] };
COCKPITS.su24 = () => { const g = buildBomberCockpit(Object.assign({ vmax: CK_VM('su24') }, CK_BOMBERS.su24)); try { g.userData.crew = cwCrew('su24', g); } catch (e) { console.error('crew su24', e); } return g; };
ARMS.su24 = [
  BA_('☢ Ядерная бомба ×1, Р-60 ×2 — сброс только при готовом заряде', '☢ Ядерна бомба ×1, Р-60 ×2 — скидання лише за готового заряду', '☢ Nuclear bomb ×1, R-60 ×2 — drops only when a warhead is ready', { id: 'nuke', b: 1, bk: 'tacnuke', a: 2 }),
  BA_('ФАБ-500 ×8, Р-60 ×2', 'ФАБ-500 ×8, Р-60 ×2', 'FAB-500 ×8, R-60 ×2', { id: 'fab500', b: 8, bk: 'fab500', a: 2 }),
  BA_('ФАБ-250 ×16 — ковёр, Р-60 ×2', 'ФАБ-250 ×16 — килим, Р-60 ×2', 'FAB-250 ×16 — carpet, R-60 ×2', { id: 'fab250', b: 16, a: 2 }),
  BA_('ФАБ-1500 ×3 — разносит всё, Р-60 ×2', 'ФАБ-1500 ×3 — рознесе все, Р-60 ×2', 'FAB-1500 ×3 — levels everything, R-60 ×2', { id: 'fab1500', b: 3, bk: 'fab1500', a: 2 }),
  BA_('КАБ-500Кр ×4 (корректируемые), Р-60 ×2', 'КАБ-500Кр ×4 (кориговані), Р-60 ×2', 'KAB-500Kr guided bombs ×4, R-60 ×2', { id: 'kab', b: 4, bk: 'kab500', a: 2 }),
  BA_('КАБ-1500 ×2 — точно в цель, Р-60 ×2', 'КАБ-1500 ×2 — точно в ціль, Р-60 ×2', 'KAB-1500 ×2 — right on target, R-60 ×2', { id: 'kab1500', b: 2, bk: 'kab1500', a: 2 }),
  BA_('Крылатые бомбы УПАБ-500 ×4 (планируют до 30 км, лазер), Р-60 ×2', 'Крилаті бомби УПАБ-500 ×4 (планують до 30 км, лазер), Р-60 ×2', 'UPAB-500 glide bombs ×4 (up to 30 km, laser), R-60 ×2', { id: 'upab', b: 4, bk: 'upab500', a: 2 }),
  BA_('Крылатые бомбы УПАБ-1500 ×2 — сброс издалека, Р-60 ×2', 'Крилаті бомби УПАБ-1500 ×2 — скидання здалеку, Р-60 ×2', 'UPAB-1500 glide bombs ×2 — drop from far away, R-60 ×2', { id: 'upab1500', b: 2, bk: 'upab1500', a: 2 }),
  BA_('Кассетные РБК-500 ×8, Р-60 ×2', 'Касетні РБК-500 ×8, Р-60 ×2', 'RBK-500 cluster bombs ×8, R-60 ×2', { id: 'rbk', b: 8, bk: 'rbk', a: 2 }),
  BA_('ОДАБ-500 объёмно-детонирующие ×6, Р-60 ×2', 'ОДАБ-500 об’ємно-детонуючі ×6, Р-60 ×2', 'ODAB-500 fuel-air bombs ×6, R-60 ×2', { id: 'odab', b: 6, bk: 'odab', a: 2 }),
  BA_('НУРС С-8 ×80, Р-60 ×2', 'НКРС С-8 ×80, Р-60 ×2', 'S-8 rockets ×80, R-60 ×2', { id: 's8', r: 80, rk: 's8', a: 2 }),
  BA_('НУРС С-13 ×20 (пробивают укрытия), Р-60 ×2', 'НКРС С-13 ×20 (пробивають укриття), Р-60 ×2', 'S-13 rockets ×20 (pierce shelters), R-60 ×2', { id: 's13', r: 20, rk: 's13', a: 2 }),
  BA_('Тяжёлые НУРС С-24 ×8, Р-60 ×2', 'Важкі НКРС С-24 ×8, Р-60 ×2', 'S-24 heavy rockets ×8, R-60 ×2', { id: 's24', r: 8, rk: 's24', a: 2 }),
  BA_('Сверхтяжёлые НУРС С-25 ×6, Р-60 ×2', 'Надважкі НКРС С-25 ×6, Р-60 ×2', 'S-25 very heavy rockets ×6, R-60 ×2', { id: 's25', r: 6, rk: 's25', a: 2 }),
  BA_('Х-25 ×4 (наводимые), ФАБ-500 ×4, Р-60 ×2', 'Х-25 ×4 (керовані), ФАБ-500 ×4, Р-60 ×2', 'Kh-25 guided missiles ×4, FAB-500 ×4, R-60 ×2', { id: 'agm', g: 4, b: 4, bk: 'fab500', a: 2 }),
  BA_('Х-25 ×8 — охотник за техникой, Р-60 ×2', 'Х-25 ×8 — мисливець за технікою, Р-60 ×2', 'Kh-25 ×8 — tank hunter, R-60 ×2', { id: 'agm8', g: 8, a: 2 }),
];

BSKIN.fencer = panelSkin(0x80898e, 'rgba(25,32,40,.5)', 0.75, 0.05);
function buildSu24() {
  const root = new THREE.Group(), b = grp(root), W = BSKIN.fencer, z0 = -11.2, L = 21.6;
  const fn = t => {
    const n = clamp(t / 0.3, 0, 1), k = Math.max(0, (t - 0.65) / 0.35), e = Math.sqrt(1 - (1 - n) ** 2);
    return [Math.max(0.03, 1.02 * e ** 1.3 * (1 - 0.75 * k ** 1.7)), Math.max(0.03, 0.98 * e ** 1.35 * (1 - 0.65 * k ** 1.7)), lerp(-0.3, 0, Math.min(1, t / 0.25)) + 0.15 * k];
  };
  b.add(new THREE.Mesh(hullGeo(z0, L, fn, 28, 40), W));
  part(b, new THREE.CylinderGeometry(0.02, 0.05, 1.5, 8), M.steel, 0, -0.3, -11.8, -Math.PI / 2);                      // the probe on the radome
  const c = new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2); c.scale(0.74, 0.62, 1.75); part(b, c, M.glass, 0, 0.62, -5.5);
  part(b, BOX(0.06, 0.05, 2.5), W, 0, 1.22, -5.3);                                                                   // the two canopy doors meet here
  part(b, foilGeo([[-0.62, -4.4, 8.4, 0.7], [0.62, -4.4, 8.4, 0.7]]), W, 0, 0.72, 0);                                  // the spine
  for (const s of [-1, 1]) {
    enginePod(b, s, [1.05, 1.05], -0.05, -3.4, 8.9, 0.74, 0.86, 0.6, W);
    part(b, foilGeo([[0.7, -3.3, 8.2, 0.55], [1.7, -2.0, 6.0, 0.52], [2.75, -0.5, 4.0, 0.46]], s), W, 0, 0.55, 0);     // the fixed glove
    part(b, foilGeo([[1.5, 6.9, 3.9, 0.26], [4.4, 9.8, 1.6, 0.1]], s), W, 0, 0.0, 0);                                 // the tail planes
    part(b, BOX(0.07, 0.95, 2.6), W, s * 1.35, -1.15, 7.4, 0, 0, s * 0.3);                                            // the fins under the tail
    decal(b, M.star, s * 0.19, 3.2, 8.7, 1.0, 0).rotation.y = s * Math.PI / 2;
  }
  part(b, finFoil([[0, 3.2, 7.2, 0.36], [1.0, 5.6, 4.9, 0.3], [4.3, 9.0, 2.0, 0.14]]), W, 0, 0.75, 0);
  bake(b);
  const wings = swingPanels(root, 2.35, 0.55, 0.6, [[-0.6, -1.5, 3.9, 0.4], [2.5, -0.7, 3.1, 0.3], [6.45, 0.7, 1.8, 0.14]], W, M.star, 4.3, 1.3);
  const nuke = grp(root, 0, -1.35, 0.9), q = PSPEC.tacnuke.mesh(); q.scale.setScalar(0.62); nuke.add(q); nuke.visible = false;
  return { root, wings, swing: 0.925, nuke, muz: mark(b, 'muzzle', 0.5, -0.9, -5), half: V3(8.8, 1.8, 11), cy: 0.2, eye: V3(0, 1.0, -5.5), nozzles: [[-1.05, -0.05, 10.8], [1.05, -0.05, 10.8]] };
}

// ======================= F-16 =======================
// The American fighter of the mujahideen: light and very nimble, a bubble canopy, the intake under the chin, one engine.
// It carries one nuclear bomb and can still fight in the air.
VSPEC.f16 = { cls: 'plane', arm: 0, hp: 400, build: buildF16, gun: 'gsh23', bombs: 2, aam: 6, mach: 1, vmax: 589, maxV: 410, ptr: 0.98, fighter: true };
GEAR.f16 = { H: 2.2, pm: 0.16, n: -2.7, m: [1.15, 1.5], r: 0.36 };
ENG.f16 = { v: 1.0, R: 1100, roar: [450, 1.1], hiss: [2000, 0.45], hz: 2600, w: [[1, 0.05], [1.6, 0.02]], ab: 1.2 };   // one F100
D2_NUM.f16 = ['hull', null, 4.6, 0.4, 3, D2_K];
CK_FIGHTERS.f16 = { west: true, name: 'F-16 FALCON', w: 0.46, top: 0.34, bow: 0.3, post: 0.02, rail: 0.02, bubble: true, panel: 0x3c4042, tub: 0x5a6064, frame: 0x6d757a, skin: 0x7f888d, thr: 1, sight: 'wide', screens: [['hsd', 0, -0.085, 0.16, 0.16, false], ['radar', -0.24, 0.05, 0.13, 0.13, false]], live: [0.2, 0.06, 0.05, 2.1], dials: [[0.31, -0.08], [0.2, -0.08], [-0.34, -0.09], [-0.22, -0.1]] };
COCKPITS.f16 = () => buildFighterCockpit(Object.assign({ vmax: CK_VM('f16') }, CK_FIGHTERS.f16));
ARMS.f16 = [
  BA_('☢ Ядерная бомба B61 ×1, AIM-9 ×4 — сброс только при готовом заряде', '☢ Ядерна бомба B61 ×1, AIM-9 ×4 — скидання лише за готового заряду', '☢ B61 nuclear bomb ×1, AIM-9 ×4 — drops only when a warhead is ready', { id: 'nuke', b: 1, bk: 'tacnuke', a: 4 }),
  BA_('AIM-9 ×6 — истребитель', 'AIM-9 ×6 — винищувач', 'AIM-9 ×6 — fighter', { id: 'cap', a: 6 }),
  BA_('Mk-84 ×2, AIM-9 ×2', 'Mk-84 ×2, AIM-9 ×2', 'Mk-84 ×2, AIM-9 ×2', { id: 'mk84', b: 2, bk: 'fab1500', a: 2 }),
  BA_('GBU-10 «Пейвуэй» ×2 (корректируемые), AIM-9 ×2', 'GBU-10 «Пейвей» ×2 (кориговані), AIM-9 ×2', 'GBU-10 «Paveway» guided bombs ×2, AIM-9 ×2', { id: 'gbu', b: 2, bk: 'kab1500', a: 2 }),
];
BSKIN.falcon = panelSkin(0x626c73, 'rgba(15,20,25,.45)', 0.75, 0.05);
function buildF16() {
  const root = new THREE.Group(), b = grp(root), G = BSKIN.falcon, z0 = -7.4, L = 13.6;
  const fn = t => {
    const n = clamp(t / 0.36, 0, 1), k = Math.max(0, (t - 0.7) / 0.3), e = Math.sqrt(1 - (1 - n) ** 2);
    return [Math.max(0.02, 0.72 * e ** 1.35 * (1 - 0.18 * k)), Math.max(0.02, 0.7 * e ** 1.35 * (1 - 0.12 * k)), lerp(-0.12, 0, Math.min(1, t / 0.3))];
  };
  b.add(new THREE.Mesh(hullGeo(z0, L, fn, 28, 36), G));
  part(b, new THREE.CylinderGeometry(0.012, 0.03, 0.9, 8), M.steel, 0, -0.12, -7.75, -Math.PI / 2);
  const c = new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2); c.scale(0.46, 0.66, 1.75); part(b, c, M.glass, 0, 0.42, -3.6);
  part(b, foilGeo([[-0.3, -2.6, 6.6, 0.7], [0.3, -2.6, 6.6, 0.7]]), G, 0, 0.52, 0);                                    // the spine behind the canopy
  // the intake under the chin, running back into the belly
  b.add(new THREE.Mesh(hullGeo(-2.9, 7.2, t => [0.62 * (1 - 0.35 * t), 0.42 * (1 - 0.45 * t), lerp(-0.82, -0.4, t)], 24, 12), G));
  part(b, new THREE.CylinderGeometry(1, 1, 0.04, 24).scale(0.55, 1, 0.35).rotateX(Math.PI / 2), M.black, 0, -0.82, -2.93);
  tubeZ(b, 0.6, 1.0, M.steel, 0, 0, 6.5, 20, 0.5); tubeZ(b, 0.48, 0.05, M.black, 0, 0, 7.02, 18);                        // the nozzle
  for (const s of [-1, 1]) {
    part(b, foilGeo([[0.35, -3.6, 4.6, 0.16], [0.95, -2.0, 3.0, 0.14], [1.25, -0.7, 1.6, 0.1]], s), G, 0, 0.12, 0);     // the strakes along the nose
    part(b, foilGeo([[0.5, -1.35, 4.9, 0.24], [4.75, 2.1, 1.15, 0.08]], s), G, 0, 0.1, 0);                             // the wing
    part(b, foilGeo([[0.6, 4.3, 2.4, 0.16], [2.8, 6.0, 0.8, 0.06]], s), G, 0, -0.05, 0);                               // the tail planes
    part(b, BOX(0.05, 0.75, 1.2), G, s * 0.55, -0.85, 4.6, 0, 0, s * 0.25);                                            // the fins under the tail
    tubeZ(b, 0.07, 2.7, M.wgrey, s * 4.85, 0.1, 2.3, 8); part(b, new THREE.ConeGeometry(0.07, 0.25, 8), M.black, s * 4.85, 0.1, 0.83, -Math.PI / 2);   // Sidewinders on the wing tips
    for (const up of [1, -1]) decal(b, M.mark, s * 2.9, 0.1 + up * 0.13, 1.9, 0.95, -Math.PI / 2 * up);
    decal(b, M.mark, s * 0.12, 2.3, 5.3, 0.6, 0).rotation.y = s * Math.PI / 2;
  }
  part(b, finFoil([[0, 1.6, 4.4, 0.24], [0.6, 3.1, 2.9, 0.2], [2.9, 5.0, 1.3, 0.08]]), G, 0, 0.6, 0);
  bake(b);
  const nuke = grp(root, 0, -1.05, 1.9), q = PSPEC.tacnuke.mesh(); q.scale.setScalar(0.42); nuke.add(q); nuke.visible = false;
  return { root, nuke, muz: mark(b, 'muzzle', -0.6, 0.2, -4), half: V3(5, 1.3, 7.3), cy: 0.1, eye: V3(0, 0.82, -3.7), nozzles: [[0, 0, 7.1]] };
}

// ---- the bomb is seen under the belly while it is there ----
const _s24Sonic = updateSonic;
updateSonic = function (dt) { _s24Sonic(dt); for (const u of UNITS) if (u.m && u.m.nuke) u.m.nuke.visible = u.alive && u.bombK === 'tacnuke' && u.ammoB > 0; };
const _s24Fire = airFire;   // the warhead leaves from under the belly, not from under a wing
airFire = function (u, what, aimP, target = null) {
  const own = u.m.nuke && what === 'bomb' && u.bombK === 'tacnuke', n = PROJ.length, r = _s24Fire(u, what, aimP, target);
  if (own && PROJ.length > n) { const p = PROJ[PROJ.length - 1]; p.pos.copy(V3(0, -2, 0.9).applyEuler(u.root.rotation).add(u.pos)); if (p.mesh) p.mesh.position.copy(p.pos); }
  return r;
};

// ---- only in the nuclear escalation ----
NK_PLANES.push('su24', 'f16');
const _s24Arms = nkArms;
nkArms = function (on) {
  _s24Arms(on);
  for (const [t, side, next] of [['su24', 'sov', 'tu22'], ['f16', 'muj', 'b52']]) {
    const A = ARMS[t], i = A.indexOf(NK_LOAD), V = VEH_CHOICE[side], j = V.indexOf(t); if (i >= 0) A.splice(i, 1);   // each has a load of its own, with one bomb
    if (on && j < 0) V.splice(V.indexOf(next), 0, t); else if (!on && j >= 0) V.splice(j, 1);
  }
};
const _s24Loadout = nkLoadout;
nkLoadout = function () { nkArms(!!(GAME.mission && GAME.mission.nuke)); _s24Loadout(); };   // in the list before the saved choice is checked

Object.assign(NUKE_STR.ru, { veh_su24: 'Су-24 (фронтовой бомбардировщик)', veh_f16: 'F-16 «Файтинг Фалкон»' });
Object.assign(NUKE_STR.uk, { veh_su24: 'Су-24 (фронтовий бомбардувальник)', veh_f16: 'F-16 «Файтінг Фалкон»' });
Object.assign(NUKE_STR.en, { veh_su24: 'Su-24 «Fencer» bomber', veh_f16: 'F-16 «Fighting Falcon»' });

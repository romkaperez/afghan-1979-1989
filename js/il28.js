'use strict';
// ======================= NUCLEAR IL-28 =======================
// The first Soviet jet front-line bomber, 1950: straight wings, two VK-1 engines in long pods under them, a glazed nose for the navigator, a
// gunner with two cannon in the tail. Slow and without afterburner, but sturdy; one nuclear bomb or three tonnes of iron bombs inside the
// body. It flies in every battle; the nuclear bomb is in its list only in the nuclear escalation.
VSPEC.il28 = { cls: 'plane', arm: 1, hp: 900, build: buildIl28, gun: 'gsh23', bombs: 4, aam: 0, vmax: 250, maxV: 215, ptr: 0.42 };
GEAR.il28 = { H: 2.35, pm: 0.16, n: -5.6, m: [3.75, 0.6], r: 0.5 };
ENG.il28 = { v: 1.0, R: 1300, roar: [360, 0.85], hiss: [1400, 0.38], hz: 1700, w: [[1, 0.07], [1.02, 0.05], [2.02, 0.02]] };   // two VK-1: the whistle of the MiG-15, doubled and beating
D2_NUM.il28 = ['hull', null, 3.2, 0.6, 2, D2_R];
CK_FIGHTERS.il28 = Object.assign({}, CK_FIGHTERS.mig15, { name: 'Ил-28', w: 0.52, thr: 2, panel: 0x2c3a38, camera: false });
COCKPITS.il28 = () => buildFighterCockpit(Object.assign({ vmax: CK_VM('il28') }, CK_FIGHTERS.il28));
ARMS.il28 = [
  BA_('☢ Ядерная бомба ×1 — сброс только при готовом заряде', '☢ Ядерна бомба ×1 — скидання лише за готового заряду', '☢ Nuclear bomb ×1 — drops only when a warhead is ready', { id: 'nuke', b: 1, bk: 'tacnuke', a: 0 }),
  BA_('ФАБ-500 ×4', 'ФАБ-500 ×4', 'FAB-500 ×4', { id: 'fab500', b: 4, bk: 'fab500', a: 0 }),
  BA_('ФАБ-250 ×8 — ковёр', 'ФАБ-250 ×8 — килим', 'FAB-250 ×8 — carpet', { id: 'fab250', b: 8, a: 0 }),
  BA_('ФАБ-1500 ×2 — разносит всё', 'ФАБ-1500 ×2 — рознесе все', 'FAB-1500 ×2 — levels everything', { id: 'fab1500', b: 2, bk: 'fab1500', a: 0 }),
  BA_('Кассетные РБК-500 ×4', 'Касетні РБК-500 ×4', 'RBK-500 cluster bombs ×4', { id: 'rbk', b: 4, bk: 'rbk', a: 0 }),
];
BSKIN.beagle = panelSkin(0x9ba2a5, 'rgba(40,48,54,.5)', 0.48, 0.42);
function buildIl28() {
  const root = new THREE.Group(), b = grp(root), S = BSKIN.beagle, D = BSKIN.dark, PI = Math.PI, z0 = -8.6, L = 16.6, add = (g, m) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; b.add(q); return q; };
  // the round body: [half width, half height, middle], t from nose to tail; it rises towards the gunner
  const fn = t => { const n = clamp(t / 0.2, 0, 1), e = Math.sin(n * PI / 2) ** 0.62, k = smooth(0.5, 1, t); return [Math.max(0.02, 0.9 * e * (1 - 0.42 * k)), Math.max(0.02, 0.94 * e * (1 - 0.36 * k)), 0.34 * k - 0.1 * (1 - n)]; };
  const ring = (z, off) => { const [w, h, y] = fn((z - z0) / L); return [w + off, h + off, y]; }, band = (za, zb, a0, a1, off, m, nz = 8, na = 24) => add(surfGeo(nz, na, (i, j) => { const z = lerp(za, zb, i), [w, h, y] = ring(z, off), a = lerp(a0, a1, j); return [Math.sin(a) * w, y + Math.cos(a) * h, z]; }, (i, j) => [j, i]), m);
  const hull = (za, zb, n) => add(hullGeo(za, zb - za, t => fn((za + t * (zb - za) - z0) / L), 30, n), S), wall = z => { const [w, h, y] = ring(z, -0.01), g = new THREE.CircleGeometry(1, 30); g.scale(w, h, 1); for (const r of [0, PI]) part(b, g.clone(), BSKIN.dark, 0, y, z + (r ? 0.01 : -0.01), 0, r); };   // the nose and the gunner's cabin are hollow, behind glass
  hull(-6.7, 7.0, 50); wall(-6.7); wall(7.0); band(z0 + 0.02, -6.7, 2.2, 2 * PI - 2.2, 0, S, 16, 20); band(7.0, 8.0, 1.5, 2 * PI - 1.5, 0, S, 6, 24);
  // the navigator's glass: the whole nose, panes between ribs; the bomb-aiming window below
  band(z0 + 0.02, -6.7, -2.2, 2.2, 0.004, BSKIN.win, 16, 40); tgnMan(b, 0, 0.12, -7.05, 1); part(b, BOX(0.5, 0.05, 1.0), BSKIN.dark, 0, -0.55, -7.2); part(b, CYL(0.05, 0.07, 0.34, 10), M.black, 0, -0.36, -7.75, 0.5); part(b, BOX(0.3, 0.16, 0.12), BSKIN.dark, 0, -0.1, -7.5); for (const z of [-8.25, -7.55, -6.75]) band(z, z + 0.055, -PI, PI, 0.022, S, 1, 40); for (let i = 0; i < 8; i++) { const a = -PI + (i + 0.5) * PI / 4; band(-8.5, -6.7, a - 0.035, a + 0.035, 0.02, S, 12, 1); }
  // the pilot's canopy, set a little to the left in life, in the middle here; its frame and the fairing behind it
  { const c = (z, a, off) => { const t = clamp((z + 6.3) / 2.6, 0, 1), w = 0.47 * Math.sin(Math.min(1, t / 0.35 + 0.06) * PI / 2) * (1 - 0.35 * smooth(0.6, 1, t)), h = (t < 0.33 ? lerp(0.05, 0.62, Math.sin(t / 0.33 * PI / 2)) : lerp(0.62, 0.3, smooth(0.45, 1, t))) + off; return [Math.sin(a) * (w + off), 0.74 + Math.cos(a) * h, z]; };
    const pc = (za, zb, a0, a1, off, m, nz = 16, na = 16) => add(surfGeo(nz, na, (i, j) => c(lerp(za, zb, i), lerp(a0, a1, j), off), (i, j) => [j, i]), m);
    pc(-6.28, -4.35, -PI / 2, PI / 2, 0, BSKIN.win, 20, 20); pc(-4.4, -3.7, -PI / 2, PI / 2, 0.012, S, 6, 16); for (const z of [-5.5, -4.95]) pc(z, z + 0.05, -PI / 2, PI / 2, 0.014, S, 1, 16); pc(-6.25, -4.4, -PI / 2, -PI / 2 + 0.14, 0.014, S, 12, 1); pc(-6.25, -4.4, PI / 2 - 0.14, PI / 2, 0.014, S, 12, 1); for (const s of [-1, 1]) pc(-6.25, -5.5, s * 0.55 - 0.035, s * 0.55 + 0.035, 0.014, S, 6, 1);
    part(b, foilGeo([[-0.13, -4.4, 7.5, 0.34], [0.13, -4.4, 7.5, 0.34]]), S, 0, 0.9, 0); }
  // joints, the doors of the bomb bay, the dome of the bombing radar, aerials
  for (const z of [-3.9, -1.9, 0.9, 3.6, 5.9]) band(z, z + 0.02, -PI, PI, 0.004, M.black, 1, 40); for (const a of [PI - 0.42, PI, PI + 0.42]) band(-1.85, 1.9, a - 0.008, a + 0.008, 0.006, M.black, 6, 1);
  part(b, new THREE.SphereGeometry(0.55, 20, 10).scale(1, 0.42, 1.35), M.black, 0, -0.86, -3.0); part(b, CYL(0.012, 0.02, 0.75, 6), M.steel, 0, 1.4, -3.3, 0.35); part(b, BOX(0.03, 0.24, 0.26), S, 0, -1.0, 3.4, 0.25);
  // the two cannon beside the chin
  for (const s of [-1, 1]) { tubeZ(b, 0.035, 1.5, M.black, s * 0.46, -0.66, -7.3, 10); part(b, BOX(0.15, 0.14, 1.2), S, s * 0.47, -0.64, -6.1); }
  // the gunner: a glazed cabin over a ball with two guns
  band(7.0, 7.95, -1.5, 1.5, 0.014, BSKIN.win, 8, 20); tgnMan(b, 0, 0.66, 7.42, -1); for (const z of [7.0, 7.45, 7.92]) band(z, z + 0.05, -1.5, 1.5, 0.026, S, 1, 20); for (const a of [-1.5, -0.55, 0.55, 1.5]) band(7.0, 7.95, a - 0.045, a + 0.045, 0.026, S, 6, 1);
  { const [w, h, y] = ring(7.95, 0), g = new THREE.CircleGeometry(1, 30); g.scale(w, h, 1); part(b, g, BSKIN.win, 0, y, 7.95); }   // its guns turn: tailgun.js
  for (const s of [-1, 1]) {
    // a straight wing with a square-cut tip, its flap and aileron
    part(b, foilGeo([[0.6, -1.95, 4.2, 0.52], [3.75, -1.62, 3.6, 0.42], [10.2, -0.95, 2.1, 0.2], [10.72, -0.55, 1.35, 0.08]], s), S, 0, 0.3, 0);
    const line = (x0, z, y, x1, z1, y1, m, th = 0.02) => { for (const u of [1, -1]) barTo(b, [s * x0, 0.3 + u * y, z], [s * x1, 0.3 + u * y1, z1], th, m); }; line(4.6, 1.15, 0.135, 10, 0.72, 0.062, M.black); line(1, 1.35, 0.16, 2.95, 1.3, 0.14, M.black); for (const x of [6.9, 9.9]) line(x, 1.0 - (x - 6.9) * 0.08, 0.1, x, 1.7 - (x - 6.9) * 0.18, 0.02, M.black);
    part(b, new THREE.SphereGeometry(0.07, 8, 6), smat(s < 0 ? 0xc02018 : 0x18a040), s * 10.7, 0.3, -0.3);
    // the engine: an open mouth with a bullet in it, a long pod that bulges below for the wheel, the plain jet pipe
    const x = s * 3.75, P = t => { const r = 0.5 + 0.24 * Math.sin(clamp(t / 0.45, 0, 1) * PI / 2) - 0.34 * smooth(0.55, 1, t); return [r, r * (1 + 0.1 * Math.sin(PI * t)), 0]; };
    add(hullGeo(-4.35, 7.9, P, 30, 30).translate(x, -0.2, 0), S); part(b, new THREE.TorusGeometry(0.5, 0.05, 10, 32), S, x, -0.2, -4.36); part(b, new THREE.CylinderGeometry(0.47, 0.44, 0.9, 28, 1, true).rotateX(PI / 2), D, x, -0.2, -3.95); part(b, new THREE.CylinderGeometry(0.48, 0.48, 0.03, 28).rotateX(PI / 2), M.black, x, -0.2, -4.3);
    part(b, new THREE.SphereGeometry(0.2, 16, 10).scale(1, 1, 1.9), S, x, -0.2, -4.32); for (let i = 0; i < 4; i++) part(b, BOX(0.28, 0.025, 0.1).translate(0.33, 0, 0).rotateZ(i * PI / 2 + PI / 4), S, x, -0.2, -4.36);
    part(b, new THREE.CylinderGeometry(0.39, 0.36, 0.6, 28, 1, true).rotateX(-PI / 2), BSKIN.burnt, x, -0.2, 3.72); part(b, new THREE.CylinderGeometry(0.35, 0.35, 0.03, 24).rotateX(PI / 2), M.black, x, -0.2, 3.72);
    for (const z of [-2.5, -0.4, 1.5]) part(b, new THREE.TorusGeometry(P((z + 4.35) / 7.9)[0] + 0.004, 0.008, 5, 36).scale(1, 1 + 0.1 * Math.sin(PI * (z + 4.35) / 7.9), 1), M.black, x, -0.2, z); part(b, BOX(0.012, 0.02, 1.9), M.black, x, -1.0, 0.6);
    // the swept tail planes with a rise
    part(b, foilGeo([[0.1, 4.95, 2.5, 0.28, 0.02], [3.55, 7.05, 1.25, 0.1, 0.42]], s), S, 0, 0.95, 0); barTo(b, [s * 0.5, 1.08, 6.8], [s * 3.4, 1.42, 7.9], 0.02, M.black);
    for (const up of [1, -1]) decal(b, M.star, s * 7.6, 0.3 + up * 0.17, 0.2, 1.3, -PI / 2 * up); decal(b, M.star, s * 0.16, 2.9, 6.55, 0.95, 0).rotation.y = s * PI / 2;
  }
  part(b, finFoil([[0, 3.7, 3.7, 0.3], [3.6, 6.75, 1.5, 0.12], [3.8, 7.05, 1.05, 0.05]]), S, 0, 1.0, 0); barTo(b, [0.0, 1.3, 6.95], [0, 4.5, 7.85], 0.28 * 0.9, M.black).scale.x *= 0.25; part(b, finFoil([[0, 1.6, 3.2, 0.06], [0.55, 3.9, 0.9, 0.05]]), S, 0, 0.95, 0);
  bake(b);
  const nuke = grp(root); nuke.visible = false;   // it hangs inside, behind the doors
  return { root, nuke, muz: mark(b, 'muzzle', 0.46, -0.66, -8.15), half: V3(10.7, 1.5, 8.6), cy: 0.15, eye: V3(0, 1.08, -5.0), nozzles: [[-3.75, -0.2, 4.0], [3.75, -0.2, 4.0]], flameK: 0.35 };
}
{ const b = VSPEC.il28.build; VSPEC.il28.build = () => { const m = b(); try { return detApply('il28', m); } catch (e) { console.error('detail il28', e); return m; } }; }
NK_PLANES.push('il28');
VEH_CHOICE.sov.splice(VEH_CHOICE.sov.indexOf('tu22'), 0, 'il28');
{ const f = nkArms, N = ARMS.il28[0]; nkArms = function (on) { f(on); const A = ARMS.il28, i = A.indexOf(NK_LOAD); if (i >= 0) A.splice(i, 1); const j = A.indexOf(N); if (on && j < 0) A.unshift(N); else if (!on && j >= 0) A.splice(j, 1); }; }
Object.assign(NUKE_STR.ru, { veh_il28: 'Ил-28 (бомбардировщик)' }); Object.assign(NUKE_STR.uk, { veh_il28: 'Іл-28 (бомбардувальник)' }); Object.assign(NUKE_STR.en, { veh_il28: 'Il-28 «Beagle» bomber' });

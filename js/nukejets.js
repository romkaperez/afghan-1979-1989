'use strict';
// ======================= NUCLEAR JETS: SU-24 AND F-16 =======================
// One light carrier for each side, in the hangar only in the nuclear escalation.
// The Su-24, the Soviet swing-wing front-line bomber: two men side by side, wings from 16 to 69 degrees, one nuclear bomb under the
// belly. Faster and nimbler than the Tu-160, but far less sturdy.
VSPEC.su24 = { cls: 'plane', arm: 1, hp: 620, build: buildSu24, gun: 'gsh23', bombs: 8, aam: 2, mach: 1, vmax: 460, maxV: 340, ptr: 0.65 };
GEAR.su24 = { H: 2.5, pm: 0.16, n: -6.4, m: [1.5, 1.8], r: 0.46, w: 2 };
ENG.su24 = { v: 1.1, R: 1300, roar: [380, 1.2], hiss: [1600, 0.45], hz: 2250, w: [[1, 0.05], [1.45, 0.025]], det: 0.007, ab: 1.3 };   // two AL-21F
D2_NUM.su24 = ['hull', null, 0.5, 0.62, 2, D2_W];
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

// ---- the Su-24, after photographs: a wide flat-sided body, box intakes standing off it, the engines side by side with
// nothing between the nozzles, white nose and belly under a grey top ----
BSKIN.fencer = panelSkin(0x4d5963, 'rgba(12,18,24,.5)', 0.78, 0.05);
BSKIN.fencerB = panelSkin(0x969da0, 'rgba(60,70,80,.4)', 0.7, 0.04);
BSKIN.burnt = linMat(new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.55, metalness: 0.65, side: THREE.DoubleSide }));
BSKIN.petal = linMat(new THREE.MeshStandardMaterial({ color: 0x2b2826, roughness: 0.5, metalness: 0.7, side: THREE.DoubleSide }));
// stations of the body: z, half width, height up, height down, middle y, how square, how far split into two engines
const S24_ST = [[-11.2, 0.03, 0.03, 0.03, -0.46, 2, 0], [-10.7, 0.18, 0.17, 0.17, -0.43, 2, 0], [-9.8, 0.4, 0.38, 0.38, -0.36, 2, 0], [-8.6, 0.65, 0.61, 0.6, -0.25, 2.05, 0], [-7.4, 0.86, 0.76, 0.78, -0.14, 2.2, 0], [-6, 0.99, 0.82, 0.92, -0.04, 2.5, 0],
  [-4.4, 1.04, 0.86, 1.0, 0, 2.8, 0], [-2.6, 1.06, 0.94, 1.02, 0, 3.1, 0], [0, 1.2, 0.98, 1.02, 0, 3.4, 0], [2.4, 1.42, 0.97, 1.0, 0, 3.6, 0], [4.6, 1.5, 0.92, 0.94, 0, 3.4, 0], [6.6, 1.47, 0.82, 0.86, 0, 3, 0.25], [8.2, 1.43, 0.74, 0.76, 0, 2.6, 0.8], [9.4, 1.38, 0.7, 0.7, 0, 2.2, 1]];
const S24_E = [0.69, 0.71];   // an engine: how far from the middle, its radius
function s24Pt(z, a, off = 0) {   // a counted from the belly
  let i = 0; while (i < S24_ST.length - 2 && z > S24_ST[i + 1][0]) i++; const A = S24_ST[i], B = S24_ST[i + 1], t = clamp((z - A[0]) / (B[0] - A[0]), 0, 1), P0 = S24_ST[Math.max(0, i - 1)], P3 = S24_ST[Math.min(S24_ST.length - 1, i + 2)];
  const v = k => { if (i === 0 || k > 4) return lerp(A[k], B[k], t); const h = B[0] - A[0], m0 = (B[k] - P0[k]) / (B[0] - P0[0]) * h, m1 = P3 === B ? B[k] - A[k] : (P3[k] - A[k]) / (P3[0] - A[0]) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * A[k] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * B[k] + (t3 - t2) * m1; };
  const s = Math.sin(a), c = -Math.cos(a), w = v(1), h = c > 0 ? v(2) : v(3), n = v(5), q = v(6);
  let r = (Math.abs(s / w) ** n + Math.abs(c / h) ** n) ** (-1 / n);
  if (q > 0) { const [e, R] = S24_E; r = lerp(r, e * Math.abs(s) + Math.sqrt(Math.max(0, R * R - e * e * c * c)), q); }   // two round engines joined
  return [(r + off) * s, v(4) + (r + off) * c, z];
}
const s24Patch = (za, zb, a0, a1, off, nz = 10, na = 8) => surfGeo(nz, na, (i, j) => s24Pt(lerp(za, zb, i), lerp(a1, a0, j), off), (i, j) => { const a = lerp(a1, a0, j); return [a * 1.1 / 4, lerp(za, zb, i) / 8]; });
// the canopy: a steep windscreen, two doors that open to the sides, a frame round every pane
function s24Can(z, a, off = 0) {
  const t = (z + 7.35) / 3.5, w = 0.79 * Math.min(1, Math.sin(Math.min(1, t / 0.42 + 0.14) * Math.PI / 2)) * lerp(1, 0.72, clamp((t - 0.6) / 0.4, 0, 1)), h = (t < 0.36 ? lerp(0.1, 0.73, Math.sin(t / 0.36 * Math.PI / 2)) : lerp(0.73, 0.32, clamp((t - 0.45) / 0.55, 0, 1) ** 1.7)) + off;
  const s = Math.sin(a), c = Math.cos(a), r = (Math.abs(s) ** 2.4 + Math.abs(c) ** 2.4) ** (-1 / 2.4); return [(w + off) * r * s, lerp(0.42, 0.62, Math.min(1, t * 1.5)) + h * r * c, z];
}
const s24CanPatch = (za, zb, a0, a1, off, nz = 10, na = 12) => surfGeo(nz, na, (i, j) => s24Can(lerp(za, zb, i), lerp(a0, a1, j), off), (i, j) => [j, i]);
// a tank or a pod: round, pointed at both ends
const s24Tank = (z0, L, r) => hullGeo(z0, L, t => { const e = Math.max(0.02, Math.min(1, Math.sin(Math.min(1, t / 0.3) * Math.PI / 2), Math.sin(Math.min(1, (1 - t) / 0.35) * Math.PI / 2))) * r; return [e, e, 0]; }, 18, 22);
function buildSu24() {
  const root = new THREE.Group(), b = grp(root), T = BSKIN.fencer, W = BSKIN.fencerB, D = BSKIN.dark, PI = Math.PI, add = (g, m) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; b.add(q); return q; };
  // the skin: white radome, grey above, light below, bare burnt metal round the engines
  add(s24Patch(-11.2, -8.75, 0, 2 * PI, 0, 16, 40), W); add(s24Patch(-8.79, -8.73, 0, 2 * PI, 0.006, 1, 40), M.black);
  add(s24Patch(-8.75, 8.3, 1.25, 2 * PI - 1.25, 0, 60, 34), T); add(s24Patch(-8.75, 8.3, -1.25, 1.25, 0, 60, 24), W); add(s24Patch(8.3, 9.4, 0, 2 * PI, 0, 8, 56), BSKIN.burnt);
  add(surfGeo(1, 56, (i, j) => { const p = s24Pt(9.38, -j * 2 * PI); return [p[0] * (1 - i), p[1] * (1 - i), 9.38]; }, (i, j) => [j, i]), D);
  for (const z of [-7.9, -4.05, -0.6, 1.9, 4.4, 6.5]) add(s24Patch(z, z + 0.018, 0, 2 * PI, 0.004, 1, 48), M.black);                    // the joints
  // the nose: the long probe with its vanes, the aerials beside it, the laser window, the refuelling probe
  part(b, new THREE.CylinderGeometry(0.018, 0.045, 1.7, 8), M.steel, 0, -0.46, -11.95, -PI / 2); for (const r of [0, PI / 2]) part(b, BOX(0.3, 0.012, 0.09), M.steel, 0, -0.46, -11.75, 0, 0, r);
  part(b, BOX(0.03, 0.2, 0.5), M.black, 0, 0.13, -9.2, 0.2); part(b, BOX(0.42, 0.2, 0.55), W, 0, -0.93, -7.7); part(b, BOX(0.34, 0.15, 0.03), BSKIN.win, 0, -0.93, -7.99, 0.3);
  tubeZ(b, 0.05, 1.0, M.steel, 0, 0.62, -7.75, 10); part(b, new THREE.ConeGeometry(0.07, 0.16, 10), M.black, 0, 0.62, -8.33, -PI / 2);
  // the canopy
  add(s24CanPatch(-7.33, -3.87, -PI / 2, PI / 2, 0, 22, 20), BSKIN.win);
  for (const [z, w] of [[-6.32, 0.09], [-5.12, 0.07], [-4.2, 0.12]]) add(s24CanPatch(z, z + w, -PI / 2, PI / 2, 0.014, 1, 20), T);
  add(s24CanPatch(-7.3, -3.9, -0.05, 0.05, 0.016, 20, 1), T); for (const s of [-1, 1]) { add(s24CanPatch(-7.3, -3.9, s * 1.5 - 0.09, s * 1.5 + 0.09, 0.016, 20, 1), T); add(s24CanPatch(-7.3, -6.3, s * 0.62 - 0.035, s * 0.62 + 0.035, 0.016, 6, 1), T); }
  add(s24CanPatch(-4.12, -3.4, -PI / 2, PI / 2, 0.012, 6, 16), T);
  // the wide flat spine with its scoops, aerials and flare boxes
  part(b, foilGeo([[-0.5, -4.7, 11.6, 0.62], [0.5, -4.7, 11.6, 0.62]]), T, 0, 0.82, 0);
  for (const s of [-1, 1]) { part(b, BOX(0.2, 0.17, 0.7), T, s * 0.72, 1.0, 2.6, 0.08); part(b, BOX(0.15, 0.11, 0.02), M.black, s * 0.72, 1.01, 2.24); part(b, BOX(0.24, 0.12, 1.0), T, s * 0.8, 0.94, 5.2); for (let i = 0; i < 12; i++) part(b, BOX(0.05, 0.02, 0.05), M.black, s * (0.75 + (i % 2) * 0.1), 1.005, 4.82 + (i >> 1) * 0.15); }
  part(b, finFoil([[0, -2.6, 0.55, 0.05], [0.38, -2.35, 0.25, 0.03]]), T, 0, 1.1, 0); part(b, finFoil([[0, 0.3, 0.4, 0.04], [0.26, 0.45, 0.2, 0.03]]), T, 0, 1.12, 0); part(b, BOX(0.03, 0.3, 0.32), T, 0, -1.12, -5.2, 0.25);
  for (const s of [-1, 1]) {
    // the box intakes: they stand off the body behind a splitter plate, dark inside
    const box = (z0, z1, x0, x1, w0, w1, h0, h1, mat, a0, a1) => add(surfGeo(8, 20, (i, j) => { const a = lerp(a0, a1, j), c = Math.sin(a), q = -Math.cos(a), n = 6, r = (Math.abs(c) ** n + Math.abs(q) ** n) ** (-1 / n), k = smooth(0.35, 1, i); return [s * lerp(x0, x1, k) + c * r * lerp(w0, w1, k), 0.02 + q * r * lerp(h0, h1, k), lerp(z0, z1, i) + (i < 0.01 ? -q * r * -0.42 : 0)]; }, (i, j) => [j, lerp(z0, z1, i) / 8]), mat);
    box(-3.7, 4.4, 1.52, 1.1, 0.4, 0.38, 0.86, 0.84, T, 2 * PI - 1.3, 1.3); box(-3.7, 4.4, 1.52, 1.1, 0.4, 0.38, 0.86, 0.84, W, 1.3, -1.3);
    add(surfGeo(3, 28, (i, j) => { const a = j * 2 * PI, c = Math.sin(a), q = -Math.cos(a), r = (c ** 6 + q ** 6) ** (-1 / 6); return [s * 1.52 + c * r * 0.375, 0.02 + q * r * 0.83, -3.68 + i * 1.9 + (i < 0.01 ? q * r * 0.42 : 0)]; }, (i, j) => [j, i]), D); part(b, BOX(0.8, 1.7, 0.04), M.black, s * 1.52, 0.02, -1.85);
    part(b, BOX(0.03, 1.66, 1.5), T, s * 1.1, 0.02, -3.85); part(b, BOX(0.05, 1.5, 1.6), M.black, s * 1.065, 0.02, -3.0); part(b, BOX(0.7, 0.03, 0.9), T, s * 1.5, 0.5, -3.2, 0.12);   // the ramp
    part(b, BOX(0.012, 0.55, 0.07), DET.red, s * 1.93, 0.02, -3.2, 0.35); part(b, BOX(0.012, 0.55, 0.07), DET.red, s * 1.93, 0.02, -3.0, -0.35);
    // the fixed part of the wing with its fence and the big pylon
    part(b, foilGeo([[0.9, -3.5, 8.6, 0.42], [1.9, -2.5, 6.9, 0.46], [2.8, -0.75, 4.3, 0.44]], s), T, 0, 0.66, 0);
    part(b, foilGeo([[-0.03, -1.9, 3.4, 0.62], [0.03, -1.9, 3.4, 0.62]]), T, s * 2.42, 0.7, 0); part(b, foilGeo([[-0.09, -1.5, 3.2, 0.7], [0.09, -1.5, 3.2, 0.7]]), W, s * 2.42, 0.22, 0);
    // the tail planes, the fins under the tail, the air brakes, the scoops
    part(b, foilGeo([[1.35, 6.5, 3.5, 0.26], [4.5, 9.35, 1.75, 0.1]], s), W, 0, 0.05, 0); tubeZ(b, 0.16, 1.5, T, s * 1.46, 0.05, 8.1, 12, 0.1);
    part(b, foilGeo([[-1.0, 6.6, 1.5, 0.05], [0, 5.7, 2.9, 0.09]]).rotateZ(PI / 2), W, s * 1.12, -0.62, 0, 0, 0, s * 0.18);
    add(s24Patch(-0.4, 1.5, s * 0.75 - 0.22, s * 0.75 + 0.22, 0.012, 4, 5), W); for (const z of [-0.4, 1.48]) add(s24Patch(z, z + 0.02, s * 0.75 - 0.22, s * 0.75 + 0.22, 0.016, 1, 5), M.black);
    part(b, BOX(0.22, 0.2, 0.6), T, s * 1.38, 0.74, 5.9); part(b, BOX(0.17, 0.14, 0.02), M.black, s * 1.38, 0.75, 5.59);
    // the nozzle: an outer ring of petals, inner petals, the flame holder deep inside. The two stand side by side, with nothing between
    const x = s * S24_E[0], tube = (r0, r1, z0, z1, m, n = 32) => part(b, new THREE.CylinderGeometry(r1, r0, z1 - z0, n, 1, true).rotateX(PI / 2), m, x, 0, (z0 + z1) / 2);
    tube(0.68, 0.665, 9.3, 9.75, BSKIN.burnt); tube(0.66, 0.56, 9.7, 10.75, BSKIN.petal, 24); tube(0.6, 0.5, 9.0, 10.7, D, 24); tube(0.56, 0.5, 10.73, 10.76, M.steel, 24);
    for (let i = 0; i < 24; i++) { const a = i * PI / 12, g = BOX(0.05, 0.022, 1.02).rotateX(0.095).translate(0, 0.622, 0).rotateZ(a); part(b, g, i % 2 ? M.steel : BSKIN.burnt, x, 0, 10.23); }
    part(b, new THREE.CylinderGeometry(0.6, 0.6, 0.03, 24).rotateX(PI / 2), M.black, x, 0, 9.45); for (const r of [0.2, 0.38]) part(b, new THREE.TorusGeometry(r, 0.022, 6, 24), M.steel, x, 0, 9.62); for (let i = 0; i < 8; i++) part(b, BOX(0.5, 0.025, 0.03).translate(0.25, 0, 0).rotateZ(i * PI / 4), M.steel, x, 0, 9.6); part(b, new THREE.ConeGeometry(0.14, 0.35, 12), M.steel, x, 0, 9.8, PI / 2);
    const st = decal(b, M.star, s * 0.15, 3.5, 7.9, 1.0, 0); st.rotation.y = s * PI / 2;
  }
  // the fin: rudder, white tip, the parachute box at its foot, warning aerials
  part(b, finFoil([[0, 1.6, 7.9, 0.34], [0.55, 4.3, 5.2, 0.3], [3.75, 7.75, 2.45, 0.15]]), T, 0, 0.85, 0); part(b, finFoil([[0, 7.75, 2.45, 0.15], [0.42, 8.2, 1.95, 0.1]]), W, 0, 4.6, 0);
  part(b, BOX(0.17, 3.3, 0.025), M.black, 0, 2.9, 8.72, 0.13); tubeZ(b, 0.19, 1.9, T, 0, 1.02, 8.5, 14); part(b, new THREE.SphereGeometry(0.19, 14, 8), W, 0, 1.02, 9.45); tubeZ(b, 0.07, 0.55, W, 0, 4.35, 10.1, 10);
  // the gun in its fairing to the right of the belly
  add(hullGeo(-1.6, 3.6, t => { const e = Math.max(0.04, Math.sin(Math.min(1, t / 0.25) * PI / 2) * Math.cos(Math.max(0, t - 0.6) / 0.4 * 1.45)); return [0.22 * e, 0.2 * e, 0]; }, 14, 14).translate(0.62, -1.02, 0), W); for (let i = 0; i < 6; i++) { const a = i * PI / 3; tubeZ(b, 0.018, 0.7, M.black, 0.62 + Math.cos(a) * 0.05, -1.04 + Math.sin(a) * 0.05, -1.7, 6); }
  bake(b);
  // the moving wings: slats, flaps, fences, lights; the outer pylons turn so that they always point ahead
  const wings = swingPanels(root, 2.35, 0.66, 0.5, [[-0.55, -1.35, 3.7, 0.36], [2.5, -0.6, 2.95, 0.27], [6.35, 0.55, 1.75, 0.13]], W, M.star, 4.4, 1.4), pyl = [];
  for (const { g, s } of wings) {
    const line = (x0, z0, y0, x1, z1, y1, th, m) => { for (const u of [1, -1]) barTo(g, [s * x0, u * y0, z0], [s * x1, u * y1, z1], th, m); };
    line(0.6, 1.55, 0.108, 6.2, 1.85, 0.042, 0.02, M.black); line(0.6, -0.72, 0.128, 6.2, 0.75, 0.05, 0.012, M.steel); for (const x of [2.2, 4.0]) line(x, 1.66, 0.07, x, 2.2, 0.03, 0.02, M.black);
    part(g, new THREE.SphereGeometry(0.06, 8, 6), smat(s < 0 ? 0xc02018 : 0x18a040), s * 6.35, 0, 0.95); part(g, CYL(0.42, 0.42, 0.42, 24), T, 0, 0, 0.35); bake(g);
    const p = grp(g, s * 2.7, -0.1, 0.7); part(p, foilGeo([[-0.06, -1.05, 2.1, 0.42], [0.06, -1.05, 2.1, 0.42]]), W, 0, -0.12, 0); pyl.push(p);
  }
  const load = grp(root), nuke = grp(root, 0, -1.45, 0.6), q = PSPEC.tacnuke.mesh(); q.scale.setScalar(0.62); nuke.add(q); nuke.visible = false;
  return { root, wings, swing: 0.925, nuke, load, pyl, flameK: 0.85, muz: mark(b, 'muzzle', 0.62, -1.04, -2.1), half: V3(8.8, 1.8, 11), cy: 0.2, eye: V3(-0.02, 0.95, -5.75), nozzles: [[-S24_E[0], 0, 10.6], [S24_E[0], 0, 10.6]] };
}
// an R-60 or a Kh-25: a white tube, a dark glass nose, small fins in front and big ones behind
function s24Msl(L, r) {
  const g = new THREE.Group(); tubeZ(g, r, L * 0.88, BSKIN.fencerB, 0, 0, L * 0.06, 14); part(g, new THREE.SphereGeometry(r, 12, 8).scale(1, 1, 1.6), M.black, 0, 0, -L * 0.38); tubeZ(g, r * 0.7, 0.04, M.black, 0, 0, L * 0.5 + 0.01, 10);
  for (const a of [Math.PI / 4, -Math.PI / 4]) { part(g, BOX(r * 5, 0.012, L * 0.07), BSKIN.fencerB, 0, 0, -L * 0.24, 0, 0, a); part(g, BOX(r * 7, 0.014, L * 0.2), BSKIN.fencerB, 0, 0, L * 0.36, 0, 0, a); }
  return bake(g);
}
// what hangs under it: the real load, one piece less after every shot. With the nuclear bomb it has two fuel tanks
const S24_POS = [[-2.42, -0.38, 0.1], [2.42, -0.38, 0.1], ['p', 0], ['p', 1], [-0.62, -1.28, -0.9], [0.62, -1.28, -0.9], [-0.62, -1.28, 3.3], [0.62, -1.28, 3.3]];
function s24Load(u) {
  const m = u.m, key = [u.bombK, u.ammoB, u.rocketK, u.ammoR > 0 && ['s24', 's25'].includes(u.rocketK) ? u.ammoR : u.ammoR > 0, u.ammoG, u.ammoA].join(); if (m.loadKey === key) return; m.loadKey = key;
  for (const g of [m.load, ...m.pyl.map(p => p.userData.st || (p.userData.st = grp(p, 0, -0.32, 0)))]) while (g.children.length) { const c = g.children[0]; g.remove(c); c.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }
  let n = 0; const hang = (o, r, at = S24_POS[n++ % 8]) => { if (at[0] === 'p') { o.position.set(0, -r, 0); m.pyl[at[1]].userData.st.add(o); } else { o.position.set(at[0], at[1] + (at[0] > -1 && at[0] < 1 ? 0.2 : 0.1) - r, at[2]); m.load.add(o); } };
  const one = k => k === 'aam' ? s24Msl(2.1, 0.06) : k === 'agm' ? s24Msl(3.7, 0.137) : PSPEC[k].mesh(), pod = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(s24Tank(-1.15, 2.7, 0.26), BSKIN.fencerB)); for (let i = 0; i < 7; i++) { const a = i * Math.PI / 3; tubeZ(g, 0.045, 0.05, M.black, i ? Math.cos(a) * 0.13 : 0, i ? Math.sin(a) * 0.13 : 0, i ? -0.93 : -1.02, 8); } return g; };
  if (u.bombK === 'tacnuke') for (const s of [0, 1]) { const g = new THREE.Group(); g.add(new THREE.Mesh(s24Tank(-3.6, 7.4, 0.42), BSKIN.fencerB)); for (const r of [0, Math.PI / 2]) part(g, BOX(1.1, 0.03, 0.6), BSKIN.fencerB, 0, 0, 3.0, 0, 0, r + Math.PI / 4); hang(g, 0.42, S24_POS[s]); }
  for (let i = 0; i < Math.min(8, u.ammoG || 0); i++) hang(one('agm'), 0.2);
  if (u.ammoR > 0) { if (u.rocketK === 's24' || u.rocketK === 's25') for (let i = 0; i < Math.min(8, u.ammoR); i++) hang(one(u.rocketK), 0.18); else for (let i = 0; i < 4; i++) hang(pod(), 0.26); }
  if (u.ammoB > 0 && u.bombK !== 'tacnuke') { const k = u.bombK || 'bomb', big = /1500/.test(k), two = u.ammoB > 8; if (u.ammoB === 3 && big) hang(one(k), 0.42, [0, -1.3, 0.6]); for (let i = 0; i < Math.min(8, u.ammoB - (u.ammoB === 3 && big ? 1 : 0)); i++) { if (two && u.ammoB - 8 > i) { const g = new THREE.Group(); for (const s of [-1, 1]) { const q = one(k); q.position.x = s * 0.22; g.add(q); } hang(g, 0.22); } else hang(one(k), big ? 0.42 : 0.28); } }
  for (let i = 0; i < Math.min(2, u.ammoA || 0); i++) { const o = one('aam'); o.position.set((i ? 1 : -1) * 0.34, 0.02, 0); m.pyl[i].userData.st.add(o); }   // R-60s beside the outer pylons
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
updateSonic = function (dt) { _s24Sonic(dt); for (const u of UNITS) if (u.m && u.m.nuke) { u.m.nuke.visible = u.alive && u.bombK === 'tacnuke' && u.ammoB > 0; if (u.m.load) { s24Load(u); u.m.pyl.forEach((p, i) => { p.rotation.y = -u.m.wings[i].g.rotation.y; }); } } };
const _s24Fire = airFire;   // the warhead leaves from under the belly, not from under a wing
airFire = function (u, what, aimP, target = null) {
  const own = u.m.nuke && what === 'bomb' && u.bombK === 'tacnuke', n = PROJ.length, r = _s24Fire(u, what, aimP, target);
  if (own && PROJ.length > n) { const p = PROJ[PROJ.length - 1]; p.pos.copy(V3(0, -2, 0.9).applyEuler(u.root.rotation).add(u.pos)); if (p.mesh) p.mesh.position.copy(p.pos); }
  return r;
};

// ---- rivets, hatches and the number on the side, as on every other machine (detail.js) ----
for (const t of ['su24', 'f16']) { const b = VSPEC[t].build; VSPEC[t].build = () => { const m = b(); try { return detApply(t, m); } catch (e) { console.error('detail ' + t, e); return m; } }; }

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

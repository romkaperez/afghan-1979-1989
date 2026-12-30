'use strict';
// ======================= A-10 THUNDERBOLT II =======================
// The American attack aircraft of the mujahideen, the rival of the Su-25: slow, armoured, hard to bring down. Its nose is a seven-barrelled
// 30 mm cannon that holes the roof of a tank; the front plate still stops it. The roar comes to you after the shells do.
VSPEC.a10 = { cls: 'plane', arm: 1, hp: 780, build: buildA10, gun: 'gau8', rockets: 38, bombs: 4, aam: 2, vmax: 231, maxV: 195, ptr: 1.1 };
CAL.gau8 = { dmg: 140, kind: 'hmg', sp: 1010, he: 1, range: 1800 }; BUL_K.gau8 = 0.0004; HEAVY.gau8 = 1; CALS.push('gau8');
GEAR.a10 = { H: 2.2, n: -5.3, m: [2.62, 0.3], r: 0.46 };
ENG.a10 = { v: 0.8, R: 900, roar: [720, 0.5], hiss: [2700, 0.5], hz: 3300, w: [[1, 0.08], [0.62, 0.045]], det: 0.008, howl: [640, 8, 0.6] };   // two TF34 fans: a whine and little thunder
D2_NUM.a10 = ['hull', null, 4.4, 0.42, 3, D2_K];
CK_FIGHTERS.a10 = { west: true, name: 'A-10 THUNDERBOLT II', w: 0.5, top: 0.32, bow: 0.28, post: 0.045, rail: 0.03, bubble: true, armour: true, panel: 0x3a3e40, tub: 0x596058, frame: 0x4d5646, skin: 0x55604c, thr: 2, mirrors: [-0.14, 0.14], sight: 'hud', screens: [['tv', 0.3, 0.02, 0.13, 0.1, false]], live: [-0.04, 0.04, 0.055, 2.1], dials: [[-0.36, 0.08], [-0.36, -0.03], [-0.25, 0.08], [-0.25, -0.03], [0.17, -0.09], [0.3, -0.1]] };
COCKPITS.a10 = () => buildFighterCockpit(Object.assign({ vmax: CK_VM('a10') }, CK_FIGHTERS.a10));
ARMS.a10 = [
  BA_('«Мейверик» ×6 (лазер), AIM-9 ×2 — охотник за танками', '«Мейверік» ×6 (лазер), AIM-9 ×2 — мисливець за танками', 'Maverick ×6 (laser), AIM-9 ×2 — tank hunter', { id: 'agm', g: 6, a: 2 }),
  BA_('«Мейверик» ×2, НУРС «Гидра» ×38, AIM-9 ×2', '«Мейверік» ×2, НКРС «Гідра» ×38, AIM-9 ×2', 'Maverick ×2, Hydra rockets ×38, AIM-9 ×2', { id: 'mix', g: 2, r: 38, a: 2 }),
  BA_('Бомбы Mk-82 ×12, AIM-9 ×2', 'Бомби Mk-82 ×12, AIM-9 ×2', 'Mk-82 bombs ×12, AIM-9 ×2', { id: 'mk82', b: 12, a: 2 }),
  BA_('Кассетные CBU ×6, AIM-9 ×2', 'Касетні CBU ×6, AIM-9 ×2', 'CBU cluster bombs ×6, AIM-9 ×2', { id: 'cbu', b: 6, bk: 'rbk', a: 2 }),
  BA_('GBU-12 «Пейвуэй» ×4 (корректируемые), AIM-9 ×2', 'GBU-12 «Пейвей» ×4 (кориговані), AIM-9 ×2', 'GBU-12 Paveway guided bombs ×4, AIM-9 ×2', { id: 'gbu', b: 4, bk: 'kab500', a: 2 }),
  BA_('Только пушка GAU-8', 'Лише гармата GAU-8', 'GAU-8 cannon only', { id: 'gun' }),
];
VEH_CHOICE.muj.splice(VEH_CHOICE.muj.indexOf('f4'), 0, 'a10');
{ let k = 0; for (const b of [...BATTLES, ...WAR_BATTLES, ...NUKE_BATTLES]) { const A = b.force && b.force.muj && b.force.muj.air; if (!A) continue; const i = A.lastIndexOf('f4'); if (i >= 0 && (A.indexOf('f4') !== i || k++ % 2 === 0)) A[i] = 'a10'; } }   // the AI flies it too
Object.assign(NUKE_STR.ru, { veh_a10: 'А-10 «Тандерболт II»' }); Object.assign(NUKE_STR.uk, { veh_a10: 'А-10 «Тандерболт II»' }); Object.assign(NUKE_STR.en, { veh_a10: 'A-10 «Thunderbolt II»' });

// ---- the model ----
BSKIN.hog = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0.03, map: canvasTex(512, 512, (c, w, h) => {   // dark greens and grey, as in the eighties
  c.fillStyle = '#4a5440'; c.fillRect(0, 0, w, h);
  for (const [col, n] of [['#343d30', 9], ['#45494a', 8]]) { c.fillStyle = col; for (let i = 0; i < n; i++) { const x = Math.random() * w, y = Math.random() * h; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { c.beginPath(); for (let a = 0; a < 6.28; a += 0.35) { const r = 55 + 24 * Math.sin(a * 2 + i) + 15 * Math.sin(a * 5 + i * 2); c.lineTo(x + ox + Math.cos(a) * r * 1.3, y + oy + Math.sin(a) * r); } c.fill(); } } }
  c.strokeStyle = 'rgba(12,16,10,.4)'; c.lineWidth = 1.3; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(0, i * 64 + 9); c.lineTo(w, i * 64 + 9); c.stroke(); c.beginPath(); c.moveTo(i * 64 + 21, 0); c.lineTo(i * 64 + 21, h); c.stroke(); }
  c.fillStyle = 'rgba(180,185,170,.12)'; for (let i = 0; i < 160; i++) c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 5, 1);
}) });
const HOG_MOUTH = new THREE.MeshStandardMaterial({ roughness: 0.7, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide, map: canvasTex(256, 256, c => {   // across: from the belly up; down: from the nose back
  c.clearRect(0, 0, 256, 256); const jaw = (o, n = 40) => { const P = []; for (let i = 0; i <= n; i++) { const t = i / n; P.push([o > 0 ? 150 - 44 * t * t : 34 + 70 * t * t, 20 + t * 186]); } return P; }, U = jaw(1), D = jaw(-1);
  const path = () => { c.beginPath(); U.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); D.slice().reverse().forEach(p => c.lineTo(...p)); c.closePath(); };
  path(); c.lineWidth = 12; c.strokeStyle = '#0c0d0b'; c.stroke(); c.fillStyle = '#a81812'; c.fill(); c.fillStyle = '#f1efe4';
  for (const [L, s] of [[U, -1], [D, 1]]) for (let i = 0; i < 40; i += 5) { const a = L[i], b = L[Math.min(40, i + 5)], h = 30 * (1 - i / 44); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.lineTo((a[0] + b[0]) / 2 + s * h, (a[1] + b[1]) / 2); c.fill(); }
  c.fillStyle = '#f1efe4'; c.beginPath(); c.ellipse(205, 120, 15, 28, 0.2, 0, 7); c.fill(); c.fillStyle = '#0c0d0b'; c.beginPath(); c.ellipse(203, 112, 8, 12, 0, 0, 7); c.fill();
}) });
HOG_MOUTH.map.flipY = false; HOG_MOUTH.map.needsUpdate = true;
function hogMsl() {   // a Maverick: thick, white, a glass eye, four long fins
  const g = new THREE.Group(); tubeZ(g, 0.15, 2.0, M.wgrey, 0, 0, 0.12, 16); part(g, new THREE.SphereGeometry(0.15, 14, 8).scale(1, 1, 1.1), M.glass, 0, 0, -0.88); for (const a of [Math.PI / 4, -Math.PI / 4]) part(g, foilGeo([[0, -0.1, 1.2, 0.02], [0.36, 0.9, 0.22, 0.02]]), M.wgrey, 0, 0, 0, 0, 0, a), part(g, foilGeo([[0, -0.1, 1.2, 0.02], [0.36, 0.9, 0.22, 0.02]], -1), M.wgrey, 0, 0, 0, 0, 0, a);
  return bake(g);
}
function hogPod() { const g = new THREE.Group(); tubeZ(g, 0.2, 1.7, M.wolive, 0, 0, 0, 18); tubeZ(g, 0.185, 0.02, M.black, 0, 0, -0.86, 18); for (let i = 0; i < 7; i++) { const a = i * Math.PI / 3; tubeZ(g, 0.036, 0.03, M.steel, i ? Math.cos(a) * 0.115 : 0, i ? Math.sin(a) * 0.115 : 0, -0.87, 8); } return bake(g); }
function hogBomb() { const g = new THREE.Group(); g.add(new THREE.Mesh(hullGeo(-1.1, 1.85, t => { const e = Math.max(0.03, Math.sin(Math.min(1, t / 0.35) * 1.57) * (t > 0.6 ? 1 - (t - 0.6) * 1.4 : 1)); return [0.15 * e, 0.15 * e, 0]; }, 14, 14), M.wolive)); for (const a of [0.785, -0.785]) part(g, BOX(0.42, 0.015, 0.4), M.wolive, 0, 0, 0.85, 0, 0, a); return bake(g); }
const HOG_P = [3.6, -3.6, 5.0, -5.0, 1.7, -1.7, 6.2, -6.2];   // the pylons, in the order they are loaded
const hogY = x => { const a = Math.abs(x); return a < 2.9 ? -0.42 : -0.42 + (a - 2.9) / 5.7 * 0.72; };
function buildA10() {
  const root = new THREE.Group(), b = grp(root), G = BSKIN.hog, PI = Math.PI, z0 = -8.0, L = 14.9;
  const fn = t => { const n = clamp(t / 0.2, 0, 1), e = Math.sqrt(1 - (1 - n) ** 2), k = clamp((t - 0.62) / 0.38, 0, 1); return [Math.max(0.03, (0.2 + 0.44 * e) * (t < 0.004 ? 0.6 : 1) * (1 - 0.62 * k)), Math.max(0.03, (0.24 + 0.52 * e) * (t < 0.004 ? 0.6 : 1) * (1 - 0.62 * k)), lerp(-0.22, 0, n) + 0.3 * k]; };
  b.add(new THREE.Mesh(hullGeo(z0, L, fn, 32, 48), G));
  // the canopy with its bow, the back behind it
  const c = new THREE.SphereGeometry(1, 24, 12, 0, PI * 2, 0, PI / 2); c.scale(0.47, 0.72, 1.45); part(b, c, M.glass, 0, 0.5, -4.85); part(b, new THREE.TorusGeometry(0.5, 0.028, 6, 22, PI).scale(0.93, 1.36, 1), G, 0, 0.5, -5.35);
  b.add(new THREE.Mesh(hullGeo(-4.1, 5.4, t => [0.36 * (1 - 0.5 * t), 0.5 * Math.max(0, 1 - t) ** 0.8 + 0.03, 0.56 - 0.1 * t], 18, 14), G));
  // the seven barrels, a little to the left of the middle
  const gx = -0.06, gy = -0.34; tubeZ(b, 0.2, 0.5, M.steel, gx, gy, -8.0, 22, 0.17); tubeZ(b, 0.045, 0.75, M.black, gx, gy, -8.35, 10); for (let i = 0; i < 7; i++) { const a = i * PI * 2 / 7; tubeZ(b, 0.034, 0.75, M.steel, gx + Math.cos(a) * 0.115, gy + Math.sin(a) * 0.115, -8.4, 10); tubeZ(b, 0.022, 0.02, M.black, gx + Math.cos(a) * 0.115, gy + Math.sin(a) * 0.115, -8.78, 8); } part(b, new THREE.TorusGeometry(0.15, 0.018, 6, 22), M.steel, gx, gy, -8.62);
  for (const s of [-1, 1]) { const g = cgPatch(fn, z0, L, -7.95, -5.35, s * 0.55, s * 1.95, 0.012, 14, 12), uv = g.attributes.uv; if (s < 0) for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); part(b, g, HOG_MOUTH); }
  for (const s of [-1, 1]) {
    // the straight wing: a level middle, outer panels raised, tips turned down; flaps and the split ailerons
    part(b, foilGeo([[0.3, -1.55, 3.15, 0.44, -0.35], [2.9, -1.55, 3.15, 0.42, -0.35], [8.3, -0.75, 2.15, 0.24, 0.33], [8.65, -0.5, 1.75, 0.16, 0.25], [8.8, -0.2, 1.3, 0.08, 0.05]], s), G);
    for (const u of [1, -1]) { const q = (x, z, y, x1, z1, y1) => barTo(b, [s * x, y + u * 0.11, z], [s * x1, y1 + u * 0.08, z1], 0.018, M.black); q(0.7, 0.72, -0.33, 2.85, 0.72, -0.33); q(3.0, 0.72, -0.33, 5.4, 0.68, -0.02); q(5.6, 0.68, 0.0, 8.1, 0.62, 0.3); }
    // the pods of the main wheels, half of each wheel always in the wind
    b.add(new THREE.Mesh(hullGeo(-2.95, 4.5, t => { const e = Math.max(0.05, Math.sin(Math.min(1, t / 0.3) * PI / 2) * (t > 0.55 ? Math.cos((t - 0.55) / 0.45 * 1.5) : 1)); return [0.33 * e, 0.4 * e, 0]; }, 18, 20).translate(s * 2.62, -0.62, 0), G)); 
    // the engines high on the back, with their fans
    const X = s * 1.52, Y = 1.18, ring = (r0, r1, za, zb, m) => part(b, new THREE.CylinderGeometry(r1, r0, zb - za, 32, 1, true).rotateX(PI / 2), m, X, Y, (za + zb) / 2);
    ring(0.74, 0.8, 1.35, 1.7, G); ring(0.8, 0.77, 1.7, 3.2, G); ring(0.77, 0.6, 3.2, 4.5, G); ring(0.72, 0.68, 1.36, 2.0, M.steel); part(b, new THREE.TorusGeometry(0.73, 0.03, 8, 32), M.wgrey, X, Y, 1.36);
    part(b, new THREE.CylinderGeometry(0.72, 0.72, 0.03, 30).rotateX(PI / 2), M.black, X, Y, 1.98); for (let i = 0; i < 22; i++) part(b, BOX(0.5, 0.012, 0.07).rotateX(0.6).translate(0.42, 0, 0).rotateZ(i * PI / 11), M.steel, X, Y, 1.9); part(b, new THREE.ConeGeometry(0.17, 0.38, 16).rotateX(-PI / 2), M.wgrey, X, Y, 1.78);
    part(b, new THREE.CylinderGeometry(0.58, 0.58, 0.03, 26).rotateX(PI / 2), M.black, X, Y, 4.1); ring(0.36, 0.3, 4.1, 4.95, M.steel); part(b, new THREE.ConeGeometry(0.2, 0.75, 16).rotateX(PI / 2), M.steel, X, Y, 5.1);
    part(b, foilGeo([[0, 1.9, 2.5, 0.4, 0.55], [0.95, 1.9, 2.4, 0.3, 1.1]], s), G);
    // the tail plane with a fin at each end
    part(b, foilGeo([[0.1, 5.0, 1.95, 0.24, 0.32], [2.85, 5.1, 1.75, 0.18, 0.32]], s), G); part(b, BOX(2.4, 0.025, 0.02), M.black, s * 1.6, 0.4, 6.2);
    part(b, finFoil([[0, 5.35, 1.35, 0.1], [0.6, 5.0, 1.95, 0.17], [2.55, 5.45, 1.35, 0.14], [2.85, 5.75, 0.95, 0.08]]), G, s * 2.88, -0.42, 0); part(b, BOX(0.17, 2.2, 0.02), M.black, s * 2.88, 0.95, 6.2);
    decal(b, M.mark, s * 2.99, 1.35, 6.0, 0.75, 0).rotation.y = s * PI / 2; for (const up of [1, -1]) decal(b, M.mark, s * 6.7, (up > 0 ? 0.29 : -0.05), 0.3, 1.0, -PI / 2 * up).rotation.y = up * s * 0.12;
    part(b, new THREE.SphereGeometry(0.06, 8, 6), s < 0 ? DET.red : DET.grn, s * 8.75, 0.2, 0.0); for (const x of [1.7, 3.6, 5.0, 6.2, 7.3]) part(b, foilGeo([[-0.045, -1.0, 1.9, 0.3], [0.045, -1.0, 1.9, 0.3]]), G, s * x, hogY(x) - 0.2, 0.1);
  }
  tubeZ(b, 0.018, 0.9, M.steel, 0.3, 0.1, -8.0, 6); part(b, BOX(0.02, 0.35, 0.3), G, 0, 0.95, 0.6);   // the pitot, an aerial
  bake(b);
  const hang = [], add = (o, k, i, x, d) => { o.position.set(x, hogY(x) - 0.36 - d, 0); o.visible = false; root.add(o); hang.push({ o, k, i }); };
  HOG_P.forEach((x, i) => { if (i < 6) add(hogMsl(), 'g', i, x, 0.16); add(hogPod(), 'r', i, x, 0.2); add(hogBomb(), 'b', i, x, 0.16); });
  for (const i of [0, 1]) { const g = new THREE.Group(); tubeZ(g, 0.065, 2.6, M.wgrey, 0, 0, 0, 10); part(g, new THREE.SphereGeometry(0.065, 8, 6), M.black, 0, 0, -1.3); for (const r of [0.785, -0.785]) { part(g, BOX(0.5, 0.012, 0.22), M.wgrey, 0, 0, 1.1, 0, 0, r); part(g, BOX(0.4, 0.012, 0.14), M.wgrey, 0, 0, -0.95, 0, 0, r); } add(bake(g), 'a', i, i ? 7.3 : -7.3, 0.08); }
  return { root, hang, muz: mark(b, 'muzzle', gx, gy, -8.85), half: V3(8.75, 1.7, 8), cy: 0.25, eye: V3(0, 1.0, -4.9), nozzles: [[-1.52, 1.18, 5.0], [1.52, 1.18, 5.0]] };
}
AIR.fan.a10 = []; AIR.noz.a10 = []; { const f = VSPEC.a10.build; VSPEC.a10.build = () => { const m = f(); try { return detApply('a10', m); } catch (e) { console.error('detail a10', e); return m; } }; }
const _hogSonic = updateSonic;
updateSonic = function (dt) {   // what is still under the wings
  _hogSonic(dt); for (const u of UNITS) if (u.type === 'a10') { const near = u.alive && camera.position.distanceToSquared(u.pos) < 490000, n = { g: u.ammoG || 0, r: u.ammoR > 0 ? Math.min(4, Math.ceil(u.ammoR / 10)) : 0, b: u.ammoB || 0, a: u.ammoA || 0 }, o = { g: 0, r: Math.min(6, n.g), b: Math.min(6, n.g) + n.r, a: 0 }; for (const h of u.m.hang) h.o.visible = near && h.i >= o[h.k] && h.i < o[h.k] + n[h.k]; }
};

// ---- the cannon ----
function hogFire(u, o, dir) {
  u.reload = 0.033; if (u.player) CAM.shake = Math.max(CAM.shake, 0.14); fireBullet(o, dir, 'gau8', u, 0.0045); hogSound(u);
  if (camera.position.distanceToSquared(o) > 1e6) return; const v = u.vel;
  FIRE.add(o.x + dir.x, o.y + dir.y, o.z + dir.z, v.x, v.y, v.z, 0.09, 2.2, 1.0, 0xfff0c0, 0xff8a28, 1, 0.3); for (let i = 0; i < 2; i++) flame(o.x + dir.x * 0.6, o.y + dir.y * 0.6, o.z + dir.z * 0.6, v.x + dir.x * rand(8, 40), v.y + dir.y * 25, v.z + dir.z * rand(8, 40), 0.1, 0.45, 1.3, 1, 0.35, 0.4, 1, 0.3, 6, 0);
  if (Math.random() < 0.35) SMOKE.add(o.x, o.y - 0.3, o.z, v.x * 0.55, v.y * 0.5 - 1, v.z * 0.55, rand(0.7, 1.5), 0.6, 3, 0xa9a398, 0xd0cbc0, 0.3, 0, 1.6, -0.1);
}
// seventy shots a second are one tone: a saw at 70 Hz torn by noise. One voice for each gun that is firing, late by the time the sound flies
const HOG = { L: [], noise: null };
function hogSound(u) {
  const C = AU.ctx; if (!C) return; let v = HOG.L.find(q => q.u === u);
  if (!v) {
    if (HOG.L.length > 2 || camera.position.distanceTo(u.pos) > 2800) return;
    if (!HOG.noise) { HOG.noise = C.createBuffer(1, C.sampleRate, C.sampleRate); const d = HOG.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const saw = C.createOscillator(), sh = C.createWaveShaper(), n = C.createBufferSource(), am = C.createGain(), lfo = C.createOscillator(), k = C.createGain(), lp = C.createBiquadFilter(), bp = C.createBiquadFilter(), g = C.createGain(), a = C.createGain(), b = C.createGain();
    saw.type = 'sawtooth'; saw.frequency.value = 68; sh.curve = ENG_K; a.gain.value = 0.55; saw.connect(sh); sh.connect(a); a.connect(lp);
    n.buffer = HOG.noise; n.loop = true; bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 0.5; am.gain.value = 0.55; lfo.type = 'square'; lfo.frequency.value = 68; k.gain.value = 0.5; lfo.connect(k); k.connect(am.gain); b.gain.value = 1.1; n.connect(bp); bp.connect(am); am.connect(b); b.connect(lp);
    lp.type = 'lowpass'; lp.frequency.value = 3000; g.gain.value = 0; lp.connect(g); g.connect(AU.master); for (const q of [saw, n, lfo]) q.start(); v = { u, g, lp, src: [saw, n, lfo], t: 0, on: false, off: 0 }; HOG.L.push(v);
  } v.t = 0.12; v.off = 0;
}
function hogVoices(dt) {
  const C = AU.ctx; for (let i = HOG.L.length - 1; i >= 0; i--) {
    const v = HOG.L[i], d = camera.position.distanceTo(v.u.pos), in_ = v.u === PL.veh, late = in_ ? 0 : Math.min(8, d / 340), on = (v.t -= dt) > 0 && v.u.alive, vol = (in_ ? 0.4 : 0.95 / (1 + d / 220)) * (d > 2800 ? 0 : 1);
    if (on !== v.on || on && (v.q = (v.q || 0) - dt) <= 0) { v.on = on; v.q = 0.25; v.g.gain.setTargetAtTime(on ? vol : 0, C.currentTime + late, on ? 0.015 : 0.07); v.lp.frequency.setTargetAtTime(clamp(5200 - d * 2.6, 500, 5200), C.currentTime + late, 0.05); }
    if (!on && (v.off += dt) > late + 0.7) { for (const s of v.src) try { s.stop(); } catch (e) { } v.g.disconnect(); HOG.L.splice(i, 1); }
  }
}
const _hogUnits = updateUnits; updateUnits = function (dt) { _hogUnits(dt); if (HOG.L.length) hogVoices(dt); };
const _hogDmg = damage;
damage = function (u, amount, kind, from, part = 'body', dir = null) {
  if (kind === 'hmg' && u.arm >= 2 && from && (from.type === 'a10' || from === PL.body && PL.veh && PL.veh.type === 'a10')) {   // depleted uranium: through the roof, the sides and the rear, not through the front plate
    let k = u.arm === 2 ? 2 : 8; if (dir && dir.y > -0.5) { const c = dir.x * Math.sin(u.yaw) + dir.z * Math.cos(u.yaw); k *= c > 0.6 ? 0.12 : c < -0.6 ? 1.2 : 1; } amount *= k;   // a flat shot at the front glances off, a steep dive goes through the roof
  } else if (u.type === 'a10' && kind === 'bullet') amount *= 0.5;   // the titanium bath round the pilot
  return _hogDmg(u, amount, kind, from, part, dir);
};
const _hogAdd = addVeh; addVeh = function (...a) { const u = _hogAdd(...a); if (u && u.type === 'a10') u.ammoG = 4; return u; };   // the AI carries four Mavericks too

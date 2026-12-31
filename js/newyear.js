'use strict';
// ======================= NEW YEAR =======================
// From the middle of December to the middle of January (or always, or never: the settings) a decorated fir stands at every base and point,
// with a string of lamps, a star, a snowman and presents. By night the lamps glow, and whoever takes a point is met with fireworks. Walk up
// to the fir and there is a present: a ration, grenades and bandages, once in five minutes. All of it is only light and shapes: no real lamp is
// added, so the shaders of the battle stay as they are.
const NY = { m: null, list: [], rk: [], geo: null, mat: null, tick: 0, wait: 0, sal: 40, own: new Map(), night: 0, every: 300, far: { low: 500, mid: 800, high: 1100 } };
const nyOn = () => { const s = CFG.ny || 'auto'; if (s !== 'auto') return s === 'on'; const d = new Date(), m = d.getMonth(), q = d.getDate(); return m === 11 && q >= 15 || m === 0 && q <= 14; };
const NY_TX = {
  gift: { ru: 'С Новым годом! Подарок под ёлкой: сухпай, гранаты и бинты', uk: 'З Новим роком! Подарунок під ялинкою: сухпай, гранати й бинти', en: 'Happy New Year! A present under the fir: a ration, grenades and bandages' },
  set: { ru: 'Новогодние ёлки', uk: 'Новорічні ялинки', en: 'New Year trees' }, wish: { ru: 'С Новым годом!', uk: 'З Новим роком!', en: 'Happy New Year!' },
  auto: { ru: 'В праздники', uk: 'На свята', en: 'In the holidays' }, on: { ru: 'Всегда', uk: 'Завжди', en: 'Always' }, off: { ru: 'Никогда', uk: 'Ніколи', en: 'Never' },
};
// ---- a winter battle on New Year's night ----
MAPS.nyear = Object.assign({}, MAPS.winter, { night: 1, atmo: 'winter', name: { ru: 'Кафир-Кала, новогодняя ночь', uk: 'Кафір-Кала, новорічна ніч', en: 'Kafir-Kala, New Year’s night' } });
BATTLES.unshift(Object.assign({}, BATTLES.find(b => b.id === 'winter'), { id: 'nyear', map: 'nyear', ny: true,
  name: { sov: { ru: '🎄 Новогодняя ночь', uk: '🎄 Новорічна ніч', en: '🎄 New Year’s Night' }, muj: { ru: '🎄 Новогодняя ночь', uk: '🎄 Новорічна ніч', en: '🎄 New Year’s Night' } },
  brief: { sov: { ru: 'Перевал в снегу, полночь 31 декабря. На точках горят ёлки, под ними подарки. Возьми точку, и над ней будет салют. Ночью видно плохо: включай фары (L) и держись света.', uk: 'Перевал у снігу, північ 31 грудня. На точках горять ялинки, під ними подарунки. Візьми точку, і над нею буде салют. Вночі видно погано: вмикай фари (L) і тримайся світла.', en: 'The pass lies in snow, midnight, December 31. Firs glow at the points with presents under them. Take a point and fireworks go up over it. It is hard to see at night: switch the headlights on (L) and keep to the light.' },
    muj: { ru: 'Полночь 31 декабря, перевал в снегу. У шурави праздник, на постах горят ёлки. Самое время забрать точки: ночь прячет тех, кто идёт тихо.', uk: 'Північ 31 грудня, перевал у снігу. У шураві свято, на постах горять ялинки. Саме час забрати точки: ніч ховає тих, хто йде тихо.', en: 'Midnight, December 31, the pass lies in snow. The Shuravi are celebrating, firs glow at their posts. The right time to take the points: the night hides those who walk quietly.' } } }));

function nyShapes() {
  const F = natFir(41), K = 0.6, C = [[1, 0.16, 0.1], [1, 0.72, 0.18], [0.25, 0.9, 0.3], [0.3, 0.55, 1], [1, 0.35, 0.85]], rad = y => (2.8 * (1 - clamp((y / K - 1.3) / 8.5, 0, 1)) + 0.45) * K * 0.86;
  const fir = F.hi.clone(), wood = F.wood.clone(); fir.scale(K, K, K); wood.scale(K, K, K); { const c = fir.attributes.color.array; for (let i = 0; i < c.length; i += 3) { const s = c[i]; c[i] = s * 0.75; c[i + 1] = s * 1.05; c[i + 2] = s * 0.85; } }
  const P = [], Q = [], S = [], H = [], lamp = (x, y, z, c, s, h) => { P.push(x, y, z); Q.push(...c); S.push(s); H.push(h); };
  for (let i = 0; i < 150; i++) { const k = i / 149, y = 0.75 + Math.pow(k, 0.85) * 4.9, a = k * 52, r = rad(y + 0.35) * 0.98; lamp(Math.cos(a) * r, y, Math.sin(a) * r, C[i % 5], 0.13, i % 4); }
  lamp(0, 6.28, 0, [1, 0.62, 0.22], 1.1, 9);
  // two posts with lamps strung to the fir and between them
  const A = [[-6, 2.9, 2.6], [6, 2.9, 2.6], [0, 5.2, 0.2]]; for (const [a, b] of [[0, 2], [2, 1], [0, 1]]) for (let i = 1; i < 16; i++) { const t = i / 16; lamp(lerp(A[a][0], A[b][0], t), lerp(A[a][1], A[b][1], t) - Math.sin(t * Math.PI) * 0.7, lerp(A[a][2], A[b][2], t), C[(i + a) % 5], 0.14, i % 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('sz', new THREE.Float32BufferAttribute(S, 1)); g.setAttribute('ph', new THREE.Float32BufferAttribute(H, 1)); g.boundingSphere = new THREE.Sphere(V3(0, 3, 0), 9);
  const wire = []; for (const [a, b] of [[0, 2], [2, 1], [0, 1]]) for (let i = 0; i < 16; i++) for (const t of [i / 16, (i + 1) / 16]) wire.push(lerp(A[a][0], A[b][0], t), lerp(A[a][1], A[b][1], t) - Math.sin(t * Math.PI) * 0.7 + 0.04, lerp(A[a][2], A[b][2], t));
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
  const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 0.13 : 0.33; sh[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } const star = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.03, bevelSegments: 1 }); star.translate(0, 0, -0.03);
  return NY.geo = { fir, wood, lamps: g, wire: wg, star, disc: new THREE.CircleGeometry(8, 28), rad };
}
function nyMats() {
  const glow = canvasTex(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,190,110,.8)'); g.addColorStop(0.4, 'rgba(255,140,70,.3)'); g.addColorStop(1, 'rgba(255,120,60,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  return NY.mat = {
    fir: new THREE.MeshStandardMaterial({ map: natFol('needle').map, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.9, emissive: 0xffffff, emissiveMap: natFol('needle').map, emissiveIntensity: 0 }),
    star: new THREE.MeshBasicMaterial({ color: 0xff3a22 }), wire: new THREE.LineBasicMaterial({ color: 0x1c1c18 }),
    disc: new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    lamps: new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 0.4 }, scale: { value: innerHeight } },
      vertexShader: 'attribute vec3 color; attribute float sz, ph; uniform float t, k, scale; varying vec3 vC; void main(){ vec4 q = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * q; float b = ph > 8.0 ? 0.85 + 0.15 * sin(t * 2.0) : 0.3 + 0.7 * smoothstep(-0.2, 0.5, sin(t * 2.4 + ph * 1.571)); float s = sz * (1.0 + 1.6 * k) * scale / -q.z; vC = color * b * (0.45 + 0.75 * k) * min(1.0, s / 1.6 + 0.25); gl_PointSize = clamp(s, 1.6, 90.0); }',
      fragmentShader: 'varying vec3 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float c = smoothstep(0.42, 0.1, r), h = (1.0 - r) * (1.0 - r); gl_FragColor = vec4(mix(vC, vec3(1.0), c * 0.28) * (c + h * 0.6), 1.0); }' }),
  };
}
function nyModel(red) {
  const G = NY.geo || nyShapes(), M = NY.mat || nyMats(), g = new THREE.Group(), add = (geo, m, y = 0, T = THREE.Mesh) => { const o = new T(geo, m); o.position.y = y; g.add(o); return o; };
  const f = add(G.fir, M.fir); f.castShadow = f.receiveShadow = true; { const e = new THREE.Mesh(G.fir, M.fir); e.rotation.y = 0.55; e.scale.set(0.93, 0.97, 0.93); f.add(e); } add(G.wood, natBark()); add(G.star, M.star, 6.28); g.userData.lamps = add(G.lamps, M.lamps, 0, THREE.Points);
  const p = g.userData.props = grp(g), snow = smat(0xeef2f8, 0.95), cols = [0xc41e1e, 0xe0a818, 0x2f7ad0, 0x9c2fb0, 0xe8e8e8].map(c => smat(c, 0.25)), r = natR(17), BALL = new THREE.SphereGeometry(0.085, 10, 8);
  for (let i = 0; i < 64; i++) { const y = 0.85 + Math.pow(i / 63, 0.9) * 4.6, a = i * 2.4 + 0.5, q = G.rad(y + 0.3) * (0.92 + r() * 0.1); part(p, BALL, cols[i % 5], Math.cos(a) * q, y, Math.sin(a) * q); }
  { const d = new THREE.SphereGeometry(1.5, 18, 8); d.scale(1, 0.14, 1); part(p, d, snow, 0, 0, 0); }
  for (const s of [-1, 1]) part(p, CYL(0.05, 0.07, 3.2, 7), MAT.wood, s * 6, 1.5, 2.6);
  [[1.7, 0.6, 0.5, 0], [-1.5, 1.2, 0.42, 1], [0.7, 1.9, 0.36, 2], [-0.6, 2.05, 0.46, 3], [2.0, -0.7, 0.34, 1], [-2.1, -0.2, 0.38, 0]].forEach(([x, z, s, c], i) => { const b = grp(p, x, 0.06, z), h = s * (0.6 + (i % 3) * 0.2), rb = cols[(c + 1) % 5]; b.rotation.y = i * 0.7; part(b, BOX(s, h, s), cols[c], 0, h / 2, 0); part(b, BOX(s + 0.012, h + 0.012, s * 0.16), rb, 0, h / 2, 0); part(b, BOX(s * 0.16, h + 0.012, s + 0.012), rb, 0, h / 2, 0); for (const e of [-1, 1]) { const t = new THREE.TorusGeometry(s * 0.14, s * 0.035, 5, 12); part(b, t, rb, e * s * 0.13, h + s * 0.09, 0, 0, 0, e * 0.6); } });
  { const m = grp(p, 3.1, 0, 1.5), bl = smat(0x16161a, 0.6), hat = smat(0xb81c1c, 0.8); m.rotation.y = -0.5 + Math.PI; const B = (R, y, sy = 0.94) => { const q = new THREE.SphereGeometry(R, 20, 14); q.scale(1, sy, 1); part(m, q, snow, 0, y, 0); }; B(0.52, 0.42); B(0.37, 1.08); B(0.25, 1.58);
    part(m, new THREE.ConeGeometry(0.035, 0.26, 8), smat(0xe07818, 0.7), 0, 1.57, -0.35, -Math.PI / 2); for (const e of [-1, 1]) { part(m, new THREE.SphereGeometry(0.03, 8, 6), bl, e * 0.09, 1.66, -0.225); part(m, CYL(0.013, 0.02, 0.8, 5), MAT.wood, e * 0.62, 1.25, 0, 0, 0, -e * 1.05); } for (let i = 0; i < 3; i++) part(m, new THREE.SphereGeometry(0.032, 8, 6), bl, 0, 0.95 + i * 0.14, -0.36 + Math.abs(i - 1) * 0.02);
    const sc = new THREE.TorusGeometry(0.22, 0.055, 7, 18); part(m, sc, hat, 0, 1.38, 0, Math.PI / 2); part(m, BOX(0.11, 0.42, 0.04), hat, 0.14, 1.18, -0.36, 0.1); part(m, CYL(0.215, 0.215, 0.09, 18), snow, 0, 1.76, 0); part(m, new THREE.ConeGeometry(0.2, 0.42, 16), hat, 0.03, 2.0, 0, 0, 0, -0.16); part(m, new THREE.SphereGeometry(0.055, 8, 6), snow, 0.075, 2.21, 0); }
  bake(p); p.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.userData.wire = add(G.wire, M.wire, 0, THREE.LineSegments); return g;
}
function nySpot(b, r0) {   // clear, fairly flat, out of the way of cars; the same place for every player
  for (let r = r0; r < r0 + 45; r += 3) for (let i = 0; i < 14; i++) {
    const x = b.x + Math.cos(i * 0.449 + 0.3) * r, z = b.z + Math.sin(i * 0.449 + 0.3) * r, y = groundH(x, z); if (Math.abs(x - roadX(z)) < 9 || waterAt(x, z) > y - 0.3 || normalAt(x, z, _v1).y < 0.96 || UNITS.some(u => u.kind === 'veh' && (u.cls === 'static' || u.type === 'depot') && Math.hypot(u.pos.x - x, u.pos.z - z) < 7) || (CH.list || []).some(c => c && c.x !== undefined && Math.hypot(c.x - x, c.z - z) < 6) || collideCircle(V3(x, y, z), 2.6) || collideCircle(V3(x, y + 1, z), 2.6)) continue; return { x, z };
  } return null;
}
function nyClear() { for (const T of NY.list) { scene.remove(T.g); scene.remove(T.d); } NY.list = []; NY.rk = []; NY.own.clear(); NY.sal = 40; }
const nyHere = () => !!(MISSION && MAP && MAP.bases && (nyOn() || MISSION.def.ny) && !MISSION.def.tut && !afOn());
// one fir, never seen, waits in the scene while the battle loads: its shaders are made behind the loading screen, not when the first fir comes into view
{ const w = spdWarm; spdWarm = function () { if (NY.mod) { scene.remove(NY.mod); NY.mod = null; } if (nyHere()) guard('fir', () => { const g = NY.mod = new THREE.Group(); g.visible = false; g.add(nyModel(), new THREE.Mesh(NY.geo.disc, NY.mat.disc)); scene.add(g); }); return w(); }; }
// (clone() turns userData into text and back: with parts of the model in it that stopped the game for 2.5 s)
function nyStart() {
  nyClear(); NY.m = MISSION; if (!nyHere()) return;
  const one = {}, put = (b, r) => { const q = nySpot(b, r); if (!q) return; if (!one.g) { one.g = NY.mod ? NY.mod.children[0] : nyModel(); one.g.userData = {}; } const g = one.g.clone(), y = groundH(q.x, q.z), n = normalAt(q.x, q.z, V3()); g.userData = { lamps: g.children[3], props: g.children[4], wire: g.children[5] }; g.position.set(q.x, y - 0.05, q.z); g.rotation.y = Math.atan2(b.x - q.x, b.z - q.z);
    const d = new THREE.Mesh(NY.geo.disc, NY.mat.disc); d.position.set(q.x, y + 0.12, q.z); d.quaternion.setFromUnitVectors(V3(0, 0, 1), n); g.visible = d.visible = false; scene.add(g); scene.add(d); NY.list.push({ g, d, x: q.x, z: q.z, y, gift: 0 }); };
  for (const s of ['sov', 'muj']) if (MAP.bases[s]) put(MAP.bases[s], 14); for (const p of MISSION.pts || []) { put(p, 9); NY.own.set(p, p.owner); }
}
// ---- fireworks ----
const NY_COL = [[0xffd8c0, 0xff3020], [0xf0ffd0, 0x40e050], [0xe0f0ff, 0x3070ff], [0xfff0c0, 0xffa020], [0xffe0ff, 0xd040ff]];
function nySalute(x, z, n = 5) { for (let i = 0; i < n; i++) NY.rk.push({ x: x + rand(-7, 7), z: z + rand(-7, 7), y: 0, w: i * rand(0.5, 0.9), t: 0, v: rand(38, 48), dx: rand(-4, 4), dz: rand(-4, 4), c: pick(NY_COL), up: rand(1.5, 2.1) }); }
function nyRockets(dt) {
  const low = CFG.gfx === 'low' || fxCut() < 0.7;
  for (let i = NY.rk.length - 1; i >= 0; i--) {
    const r = NY.rk[i]; if ((r.w -= dt) > 0) continue; if (!r.t) { r.y = heightAt(r.x, r.z) + 1; nySound(r, false); } r.t += dt; r.y += r.v * dt; r.v -= 12 * dt; r.x += r.dx * dt; r.z += r.dz * dt;
    if (r.t < r.up) { FIRE.add(r.x, r.y, r.z, rand(-0.6, 0.6), -4, rand(-0.6, 0.6), 0.5, 0.5, 0.1, 0xfff0c0, 0xff8030, 1, 0); continue; }
    NY.rk.splice(i, 1); const n = low ? 45 : 90, R = rand(17, 24); flashLight(V3(r.x, r.y, r.z), 8, 130, 0.35); nySound(r, true);
    for (let k = 0; k < n; k++) { const u = 1 - 2 * (k + 0.5) / n, a = k * 2.4, h = Math.sqrt(1 - u * u), s = R * rand(0.88, 1.06); FIRE.add(r.x, r.y, r.z, Math.cos(a) * h * s, u * s, Math.sin(a) * h * s, rand(1.3, 2.1), 1.9, 0.6, r.c[1], r.c[1], 1, 0, 0.9, -3.5); }
  }
}
function nySound(r, bang) {
  if (!AU.ctx) return; const d = Math.hypot(r.x - camera.position.x, r.z - camera.position.z), v = clamp(1 - d / 1500, 0, 1) ** 2, t = anow() + d / 340; if (v < 0.02) return;
  if (bang) { burst(AU.master, t, 'lowpass', 420, 0.7, 0.5, 0.4 * v, 0.003); for (let i = 0; i < 9; i++) burst(AU.master, t + 0.35 + Math.random() * 0.8, 'highpass', 3200, 1, 0.03, 0.09 * v, 0.001); } else tone(AU.master, t, 'sine', 700, 2300, 1.2, 0.035 * v, 0.1);
}
const _nyAtmo = updateAtmo;
updateAtmo = function (dt) {
  _nyAtmo(dt); if (NY.m !== MISSION && (GAME.state === 'play' || !MISSION)) { if (MISSION && (NY.wait += dt) < 1) return; NY.wait = 0; nyStart(); } if (!NY.list.length || GAME.state === 'pause') return;
  const M = NY.mat, U = M.lamps.uniforms, night = CYC.on ? 1 - clamp(CYC.tw, 0, 1) : 0; U.t.value = AT.t; U.scale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)); nyRockets(dt);
  if ((NY.tick -= dt) > 0) return; NY.tick = 0.25; NY.night = night; U.k.value = 0.25 + 0.75 * night; M.fir.emissiveIntensity = 0.1 * night; M.fir.emissive.setRGB(1, 0.75, 0.45); M.disc.opacity = 0.5 * night;
  const c = camera.position, far = (NY.far[CFG.gfx] || 800) * drawK(), B = PL.body;
  for (const T of NY.list) {
    const d = Math.hypot(T.x - c.x, T.z - c.z), z = d / (70 / camera.fov); T.g.visible = z < far; T.g.userData.props.visible = T.g.userData.wire.visible = z < 260; T.d.visible = night > 0.05 && d < 300;
    if (GAME.state === 'play' && B && B.alive && !PL.veh && !PL.ride && Math.hypot(T.x - B.pos.x, T.z - B.pos.z) < 2.9 && Math.abs(T.y - B.pos.y) < 2 && (GAME.t || 0) >= T.gift) { T.gift = (GAME.t || 0) + NY.every; PL.food = Math.min(RATION_MAX, (PL.food || 0) + 1); PL.grenades = (PL.grenades || 0) + 2; PL.bandage = (PL.bandage || 0) + 2; HUD.msg(Lx(NY_TX.gift)); if (AU.ctx) [880, 1109, 1319, 1760].forEach((f, i) => tone(AU.master, anow() + i * 0.13, 'sine', f, f, 0.5, 0.05)); }
  }
  if (GAME.state !== 'play') return;
  for (const p of MISSION.pts || []) { const o = NY.own.get(p); if (p.owner !== o) { NY.own.set(p, p.owner); if (p.owner && night > 0.4 && Math.hypot(p.x - c.x, p.z - c.z) < 1500) nySalute(p.x, p.z, 7); } }
  if (night > 0.6 && (NY.sal -= 0.25) <= 0) { NY.sal = rand(70, 130); const L = NY.list.filter(T => { const d = Math.hypot(T.x - c.x, T.z - c.z); return d > 60 && d < 900; }); if (L.length) { const T = pick(L); nySalute(T.x, T.z, 4); } }
};
// nobody walks through the trunk
const _nyFoot = updateOnFoot; updateOnFoot = function (dt, seat) { _nyFoot(dt, seat); const B = PL.body; if (B && !seat) for (const T of NY.list) { const x = B.pos.x - T.x, z = B.pos.z - T.z, d = Math.hypot(x, z); if (d < 0.75 && Math.abs(B.pos.y - T.y) < 2.5) { const k = 0.75 / (d || 1); B.pos.x = T.x + x * k; B.pos.z = T.z + z * k; } } };
// ---- the menu: a string of lamps along the top; the setting ----
{ const st = document.createElement('style'); st.textContent = '#nyBar{position:absolute;left:0;right:0;top:0;height:46px;overflow:hidden;pointer-events:none;display:none}#nyBar i{position:absolute;width:11px;height:16px;border-radius:45% 45% 50% 50%;animation:nyb 1.6s infinite alternate ease-in-out}#nyBar svg{position:absolute;left:0;top:0;width:100%;height:40px}#nyWish{color:#ffd98a;font-size:20px;letter-spacing:2px;margin:-6px 0 8px;text-shadow:0 0 12px rgba(255,150,60,.7);display:none}@keyframes nyb{from{opacity:.35;filter:brightness(.7)}to{opacity:1;filter:brightness(1.35)}}'; document.head.appendChild(st);
  const b = document.createElement('div'); b.id = 'nyBar'; const N = 30, S = 6; let h = `<svg viewBox="0 0 ${S * 100} 40" preserveAspectRatio="none"><path d="M0 4${Array.from({ length: S }, (_, i) => `Q${i * 100 + 50} 40 ${i * 100 + 100} 4`).join('')}" fill="none" stroke="#1d2a16" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
  for (let i = 0; i < N; i++) { const q = (i + 0.5) / N * S, f = q % 1, y = 4 + 72 * f * (1 - f), c = ['#ff4030', '#ffc040', '#50e060', '#50a0ff', '#ff60d0'][i % 5]; h += `<i style="left:calc(${(q / S * 100).toFixed(2)}% - 5px);top:${(y - 1).toFixed(1)}px;background:${c};box-shadow:0 0 12px 3px ${c};animation-delay:${(i % 4) * 0.4}s"></i>`; }
  b.innerHTML = h; $('mMain').insertBefore(b, $('mMain').firstChild); const w = document.createElement('div'); w.id = 'nyWish'; $('mMain').querySelector('h1').after(w);
  const d = document.createElement('div'); d.className = 'opt'; const lab = document.createElement('label'), row = document.createElement('div'); row.className = 'row'; row.id = 'sNy'; d.append(lab, row); $('sLang').parentNode.before(d);
  const put = () => { const on = nyOn(); b.style.display = on ? 'block' : 'none'; w.style.display = on ? 'block' : 'none'; w.textContent = '🎄 ' + Lx(NY_TX.wish); lab.textContent = Lx(NY_TX.set); for (const e of row.children) { e.textContent = Lx(NY_TX[e.dataset.v]); e.classList.toggle('on', e.dataset.v === (CFG.ny || 'auto')); } };
  for (const v of ['auto', 'on', 'off']) { const e = document.createElement('button'); e.dataset.v = v; e.onclick = () => { CFG.ny = v; saveCfg(); NY.m = null; put(); }; row.appendChild(e); } const _i = i18n; i18n = function () { _i(); put(); }; put(); }

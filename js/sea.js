'use strict';
// ======================= THE OCEAN =======================
// The Makran coast: everything east of MAP.sea.x(z) is open water. The seabed of the height grid is only 2.4 m under the surface,
// so aircraft, bombs and rays that ask heightAt() meet the sea where it is; the depth that is seen is painted by the shader.
// Men swim, the BTR, the BMP and the M113 swim too, other machines stop at the depth of a ford. An aircraft shot down sinks.
const SEA = { deep: 2.4, ford: 1.15, amph: new Set(['btr', 'bmp', 'm113']), mat: null, U: null, msgT: 0 };
function seaFloor(x, z, h) {   // floorH() asks: the beach, the shallows, the mole of the fishing port
  const S = MAP.sea, s = x - S.x(z), shore = s < 0 ? Math.min(6, -s * 0.06) : Math.max(-SEA.deep, -s * 0.06);
  let r = lerp(shore, Math.max(h + 5, 3.5), smooth(-40, -260, s));
  if (Math.abs(z - S.mole) < 13 && s > -60 && s < 95) r = Math.max(r, 1.9);
  return S.y + r;
}
const _seaAt = waterAt;
waterAt = function (x, z) {
  const S = MAP && MAP.sea; if (!S) return _seaAt(x, z);
  return x < S.x(z) - 70 || heightAt(x, z) > S.y + 0.3 ? -Infinity : S.y;
};

// ---- the surface: fine strips along the shore, ever coarser out to the horizon ----
function seaMat() {
  if (SEA.mat) return SEA.mat;
  const m = waterMat(), base = m.onBeforeCompile;
  SEA.U = { wLod: { value: 0 }, wDeep: { value: new THREE.Color(0x06303f).convertSRGBToLinear() }, wShal: { value: new THREE.Color(0x3f9a94).convertSRGBToLinear() } };
  m.onBeforeCompile = sh => {
    base(sh); Object.assign(sh.uniforms, SEA.U);
    // long swell over the ripples, and lines of surf that run up the beach
    sh.fragmentShader = sh.fragmentShader.replace('float wz = 0.5 + n1.x + n2.y;', `vec2 n4 = texture2D(wn, vFl / 160.0 + vec2(0.001, -0.004) * wt).xy - 0.5; wv += n4 * 0.1; float wz = 0.5 + n1.x + n2.y;
        float surf = smoothstep(0.8, 1.0, sin(dp * 7.0 + wt * 0.9 + n4.x * 14.0)) * (1.0 - smoothstep(0.1, 1.5, dp)) * smoothstep(0.3, 0.62, wz);`)
      .replace('vec3 wc = mix(wShal', 'wFoam = max(wFoam, surf * 0.8); vec3 wc = mix(wShal').replace('1.0 - exp(-dp * 1.3)', '1.0 - exp(-dp * 0.35)').replace('vec3(0.62, 0.64, 0.6)', 'vec3(0.82, 0.86, 0.86)');
  };
  return SEA.mat = m;
}
const _seaWater = buildWater;
buildWater = function (def) {
  _seaWater(def); const S = def.sea; if (!S) return;
  WATER_U.wn.value = WATER_U.wn.value || waterNormals();
  const g0 = AT.water = new THREE.Group(), mat = seaMat(), half = WORLD.size / 2, DZ = def.big ? 25 : 10, OFF = [-45, -30, -20, -12, -6, 0, 5, 10, 16, 24, 34, 46, 62, 85, 120, 180, 300, 500, 900, 1600, 3000, 6000, 11000, 18000], zs = [];
  for (const q of [-18000, -9000, -5000, -3000]) if (q < -half - 300) zs.push(q);
  for (let z = -half; z <= half; z += DZ) zs.push(z); for (const q of [3000, 5000, 9000, 18000]) if (q > half + 300) zs.push(q);
  for (let r0 = 0; r0 < zs.length - 1; r0 += 60) {
    const pos = [], nor = [], dep = [], ac = [], fl = [], idx = [], m = Math.min(60, zs.length - 1 - r0), NC = OFF.length;
    for (let r = 0; r <= m; r++) {
      const z = zs[r0 + r], cx = S.x(z);
      OFF.forEach((o, i) => {
        const x = cx + o, h = heightAt(x, z); pos.push(x, S.y, z); nor.push(0, 1, 0); ac.push(0); fl.push(z, -x);   // the ripples run towards the land
        dep.push(o > 34 && Math.abs(x) < half ? Math.max(S.y - h, 0) < 1 ? S.y - h : 2.4 + (o - 34) * 0.05 : o > 34 ? 9 : S.y - h);
        if (r && i) { const b = r * NC + i, a = b - NC; idx.push(a - 1, b - 1, a, a, b - 1, b); }
      });
    }
    const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.Float32BufferAttribute(a, k);
    g.setAttribute('position', F(pos, 3)); g.setAttribute('normal', F(nor, 3)); g.setAttribute('aDep', F(dep, 1)); g.setAttribute('aC', F(ac, 1)); g.setAttribute('aFl', F(fl, 2)); g.setIndex(idx);
    const w = new THREE.Mesh(g, mat); w.receiveShadow = true; w.renderOrder = -0.5; g0.add(w);   // before the smoke and the fire over it
  }
  WORLD.group.add(g0);
};

// ---- what stands by the sea ----
const SEA_M = { white: 0xd8d6cc, red: 0xa8382a, hull: 0x2c3a44, rust: 0x7a3d26, grey: 0x7f898f, wood: 0x6e5236, blue: 0x2f6a86 };
const seaM = k => MAT['sea_' + k] || (MAT['sea_' + k] = new THREE.MeshStandardMaterial({ color: SEA_M[k], roughness: 0.8 }));
// a hull: a box drawn in to a stem forward and a little at the stern and towards the keel
function seaHull(mat, x, y, z, w, h, l, ry = 0) {
  const g = new THREE.BoxGeometry(w, h, l, 2, 3, 16), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getZ(i) / l * 2, v = p.getY(i) / h + 0.5, bow = Math.max(0, (-t - 0.35) / 0.65), st = Math.max(0, (t - 0.7) / 0.3);
    p.setX(i, p.getX(i) * (1 - bow ** 1.8) * (1 - st * 0.25) * (0.72 + 0.28 * v)); p.setY(i, p.getY(i) + bow * bow * h * 0.28 * v); p.setZ(i, p.getZ(i) - bow * v * l * 0.04);
  }
  g.computeVertexNormals(); g.rotateY(ry); g.translate(x, y + h / 2, z); addGeo(mat, g);
}
function seaShip(x, z, war) {   // lies north to south
  const y = MAP.sea.y, B = (m, w, h, l, dx, dy, dz) => addGeo(seaM(m), boxM(w, h, l, x + dx, y + dy + h / 2, z + dz)), L = war ? 104 : 88, W = war ? 12 : 14, H = war ? 7 : 9;
  seaHull(seaM(war ? 'grey' : 'hull'), x, y - 1.5, z, W, H, L); if (!war) seaHull(seaM('rust'), x, y - 1.5, z, W + 0.2, 2.4, L);
  const T = H - 1.5; solid(x - W / 2, x + W / 2, z - L * 0.4, z + L / 2, y - 2, y + T, 'house');
  if (war) {
    B('grey', 9, 4, 34, 0, T, 2); B('grey', 7, 3.5, 12, 0, T + 4, -8); B('grey', 5, 4, 9, 0, T + 4, 12); solid(x - 4.5, x + 4.5, z - 15, z + 19, y + T, y + T + 7.5, 'house');
    B('grey', 0.8, 15, 0.8, 0, T + 7, -5); B('grey', 6, 0.5, 1.2, 0, T + 17, -5); B('grey', 5, 2.4, 0.5, 0, T + 19.5, -5);
    for (const d of [-30, 32]) { const c = new THREE.CylinderGeometry(2, 2.4, 2.4, 12); c.translate(x, y + T + 1.2, z + d); addGeo(seaM('grey'), c); for (const s of [-1, 1]) B('grey', 0.3, 0.3, 6, s * 0.6, T + 1.6, d + Math.sign(d) * 4); }
  } else {
    B('white', 11, 9, 11, 0, T, 31); B('white', 13, 2.6, 7, 0, T + 9, 29); B('red', 3.4, 6, 4, 0, T + 11, 34); solid(x - 5.5, x + 5.5, z + 25, z + 37, y + T, y + T + 12, 'house');
    for (const d of [-22, 4]) { B('white', 0.8, 15, 0.8, 0, T, d); B('white', 0.5, 0.5, 14, 0, T + 11, d + 5); }
    for (let i = 0; i < 10; i++) B(['blue', 'rust', 'wood'][i % 3], 4, 2.6, 6, i % 2 ? 2.4 : -2.4, T + (i > 7 ? 2.6 : 0), -26 + (i >> 1) * 9 + (i > 7 ? -18 : 0));
  }
}
function seaBuild(def) {   // called by buildMap() before the buildings are merged
  const S = def.sea, y = S.y;
  // the lighthouse behind the post on the cape
  const lx = S.x(S.cape) - 62, lz = S.cape - 44, ly = heightAt(lx, lz) - 0.5;
  for (let i = 0; i < 5; i++) { const g = new THREE.CylinderGeometry(2.5 - (i + 1) * 0.22, 2.5 - i * 0.22, 4.6, 20); g.translate(lx, ly + 2.3 + i * 4.6, lz); addGeo(seaM(i % 2 ? 'red' : 'white'), g); }
  const gal = new THREE.CylinderGeometry(2.6, 2.6, 0.3, 20); gal.translate(lx, ly + 23.1, lz); addGeo(seaM('white'), gal);
  const lamp = new THREE.CylinderGeometry(1, 1, 2, 14); lamp.translate(lx, ly + 24.3, lz); addGeo(MAT.lampW, lamp);
  const top = new THREE.ConeGeometry(1.7, 1.5, 16); top.translate(lx, ly + 26, lz); addGeo(seaM('red'), top); solid(lx - 2.2, lx + 2.2, lz - 2.2, lz + 2.2, ly, ly + 25, 'tower');
  // the mole: crates, bollards, boats on both sides of it and pulled up on the beach
  const mx = S.x(S.mole), mz = S.mole;
  for (let i = 0; i < 6; i++) { const x = mx + 8 + i * 13, z = mz + (i % 2 ? 5 : -5), h = heightAt(x, z), a = 1.4 + (i % 3) * 0.4; addGeo(seaM(i % 3 ? 'wood' : 'blue'), boxM(a * 1.4, a, a, x, h + a / 2, z)); solid(x - a * 0.7, x + a * 0.7, z - a / 2, z + a / 2, h - 0.5, h + a, 'rock'); }
  const boat = (x, z, k, ry) => { const b = Math.max(y - 0.45, heightAt(x, z) - 0.1), m = ['blue', 'white', 'wood', 'red'][k % 4]; seaHull(seaM(m), x, b, z, 2.6, 1.5, 9, ry); addGeo(seaM('wood'), boxM(0.16, 5, 0.16, x, b + 3.6, z)); addGeo(seaM(k % 2 ? 'white' : 'blue'), boxM(1.6, 1.4, 1.8, x + Math.sin(ry) * 2, b + 2, z + Math.cos(ry) * 2, ry)); };
  for (let i = 0; i < 8; i++) boat(mx + 26 + (i >> 1) * 17, mz + (i % 2 ? 29 : -29) + Math.sin(i * 7) * 4, i, Math.PI / 2 + Math.sin(i * 3) * 0.3);
  for (let i = 0; i < 5; i++) { const z = mz + 55 + i * 13; boat(S.x(z) - 14 - (i % 2) * 5, z, i + 1, 1.2 + Math.sin(i * 5) * 0.4); }
  seaShip(S.x(-420) + 420, -420, false); seaShip(S.x(700) + 620, 700, true);
}
function seaDrawMap(x, P, scale, span) {   // main.js drawMap(): the sea under everything else
  const S = MAP.sea; x.fillStyle = 'rgba(52,104,132,0.75)'; x.beginPath(); x.moveTo((P.x + span * 3 - P.x) * scale, -span * scale);
  for (let z = P.z - span; z <= P.z + span; z += span / 45) x.lineTo((S.x(z) - P.x) * scale, (z - P.z) * scale);
  x.lineTo(span * 3 * scale, span * scale); x.closePath(); if (S.x(P.z) < P.x + span * 3) x.fill();
}

// ---- machines in the water ----
const seaSink = u => MAP && MAP.sea ? MAP.sea.y - heightAt(u.pos.x, u.pos.z) : -1;
const _seaDrive = driveVeh;
driveVeh = function (u, thr, steer, dt) {
  if (!MAP || !MAP.sea) return _seaDrive(u, thr, steer, dt);
  const ox = u.pos.x, oz = u.pos.z, d0 = seaSink(u); _seaDrive(u, thr, steer, dt); const d = seaSink(u); if (d < SEA.ford) return;
  if (SEA.amph.has(u.type)) {
    u.speed = clamp(u.speed, -1.5, 3); u.pos.y = Math.max(u.pos.y, MAP.sea.y - 1.05); u.root.position.y = u.pos.y;
    if (Math.abs(u.speed) > 0.8 && Math.random() < dt * 8) { const k = u.m.half.z * Math.sign(u.speed); waterSpray(V3(u.pos.x + Math.sin(u.yaw) * k + rand(-1, 1), MAP.sea.y, u.pos.z + Math.cos(u.yaw) * k + rand(-1, 1)), 0.5); }
  } else if (d > d0) {
    u.pos.x = ox; u.pos.z = oz; u.speed *= -0.2; placeVeh(u, 0);
    if (u.player && !(SEA.msgT > GAME.t)) { SEA.msgT = GAME.t + 4; HUD.msg(tr('seaDeep')); }
  }
};
// a wreck of an aircraft goes to the bottom
const _seaUnits = updateUnits;
updateUnits = function (dt) {
  _seaUnits(dt); if (!MAP || !MAP.sea) return;
  for (const u of UNITS) {
    if (u.kind !== 'veh' || u.alive || u.falling || u.skid || !isAir(u) || u.mirror || waterAt(u.pos.x, u.pos.z) === -Infinity) continue;
    u.sunk = (u.sunk || 0) + dt; if (u.sunk < 3) continue; u.pos.y -= dt * 0.7; u.root.position.y = u.pos.y;
    if (Math.random() < dt * 4) waterSpray(V3(u.pos.x + rand(-4, 4), MAP.sea.y, u.pos.z + rand(-4, 4)), 0.7);
    if (u.sunk > 18) u.wreckT = 1e3;
  }
};

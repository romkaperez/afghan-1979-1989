'use strict';
// ======================= THE GRASS =======================
// Real blades instead of cards: thick tufts of curved blades near the camera, thinner ones farther off. A man's boots and
// a machine's tracks press it down: a map of the trodden ground around the camera leans every tuft, and it rises again
// slowly - in a few seconds after a man, in most of a minute after a tank. The blast wave bends it too (knBend, knock.js).
const GR = { near: null, far: null, cells: new Map(), pits: 0, t: 0, N: 256, S: 64, act: [], P: null, tex: null };
{ const n = GR.N * GR.N; GR.d = new Uint8Array(n * 4); GR.p = new Float32Array(n); GR.life = new Float32Array(n); GR.wx = new Float32Array(n); GR.wz = new Float32Array(n); for (let i = 0; i < n; i++) { GR.d[i * 4] = GR.d[i * 4 + 1] = 128; }
  const t = GR.tex = new THREE.DataTexture(GR.d, GR.N, GR.N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
// a tuft: n blades leaning out of one root, each a tapering strip of `seg` joints; dark at the root, light at the tip
function grTuft(n, seg, spread, w, seed) {
  const pos = [], col = [], nor = [], idx = []; const R = k => { const s = Math.sin(seed * 91.7 + k * 47.3) * 43758.5453; return s - Math.floor(s); };
  for (let b = 0; b < n; b++) {
    const a = b * 2.4 + R(b) * 1.2, r = spread * Math.sqrt(R(b + 50)), x0 = Math.cos(a) * r, z0 = Math.sin(a) * r, h = 0.55 + R(b + 99) * 0.5, lean = 0.12 + R(b + 140) * 0.42, dx = Math.cos(a + R(b + 7) - 0.5), dz = Math.sin(a + R(b + 7) - 0.5), t = R(b + 200) * 3.14, sx = Math.cos(t), sz = Math.sin(t), v = 0.82 + R(b + 260) * 0.36, base = pos.length / 3;
    for (let i = 0; i <= seg; i++) {
      const k = i / seg, y = h * k * (1 - 0.18 * lean * k), o = lean * h * k * k, ww = w * (1 - k * 0.92) * (0.75 + 0.5 * Math.sin(k * 2.6)), c = v * (0.34 + 0.82 * k);
      for (const s of i === seg ? [0] : [-1, 1]) { pos.push(x0 + dx * o + sx * ww * s, y, z0 + dz * o + sz * ww * s); col.push(c, c, c * 0.94); nor.push(dx * 0.25, 1, dz * 0.25); }
      if (i < seg - 1) idx.push(base + i * 2, base + i * 2 + 1, base + i * 2 + 2, base + i * 2 + 1, base + i * 2 + 3, base + i * 2 + 2); else if (i === seg - 1) idx.push(base + i * 2, base + i * 2 + 1, base + i * 2 + 2);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
function grMat() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, roughness: 0.92 });
  m.onBeforeCompile = sh => {
    sh.uniforms.gTime = GRASS.time; sh.uniforms.gTr = { value: GR.tex };
    sh.vertexShader = 'uniform float gTime; uniform sampler2D gTr;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 g0 = instanceMatrix[0].xyz, g2 = instanceMatrix[2].xyz, gw = instanceMatrix[3].xyz; float gy = position.y;
        vec4 tr = texture2D(gTr, gw.xz / ${GR.S.toFixed(1)}); float pr = tr.b, gust = 0.55 + 0.45 * sin(gTime * 0.6 + gw.x * 0.045 + gw.z * 0.03);
        vec2 wn = vec2(sin(gTime * 1.9 + gw.x * 0.23 + gw.z * 0.17) * 0.6 + sin(gTime * 4.1 + gw.x * 0.9 + position.x * 9.0) * 0.22 + 0.35, sin(gTime * 1.4 + gw.z * 0.29) * 0.4) * 0.17 * gust * (1.0 - pr);
        vec2 ln = wn * gy * gy + (tr.rg * 2.0 - 1.0) * pr * gy * 0.95;
        transformed.y *= 1.0 - 0.86 * pr; transformed.x += dot(g0.xz, ln) / dot(g0, g0) * length(g0); transformed.z += dot(g2.xz, ln) / dot(g2, g2) * length(g2);
      #endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 geometryNormal = normal;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * pow(clamp(dot(-geometry.viewDir, directionalLights[0].direction), 0.0, 1.0), 4.0) * 0.45;\n#endif\nreflectedLight.directSpecular *= 0.12; reflectedLight.indirectSpecular *= 0.0;');   // lit alike from both sides
  };
  return knHook(m, [0, 0], 'grass');
}
// how thick and how far: the sliders of the settings; until they are moved it follows the quality of the picture
const grDens = () => CFG.grassD ?? { low: 0, mid: 1, high: 1 }[CFG.gfx] ?? 0.8, grDist = () => CFG.grassR ?? (CFG.gfx === 'high' ? 80 : 55), grKey = () => CFG.gfx + '|' + grDens() + '|' + grDist();
Object.assign(NUKE_STR.ru, { grassD: 'Густота травы', grassR: 'Дальность травы', grassOff: 'выкл', mtr: 'м' }); Object.assign(NUKE_STR.uk, { grassD: 'Густота трави', grassR: 'Дальність трави', grassOff: 'вимк', mtr: 'м' }); Object.assign(NUKE_STR.en, { grassD: 'Grass density', grassR: 'Grass distance', grassOff: 'off', mtr: 'm' });
function grUI() { $('sGrD').value = grDens(); $('sGrR').value = grDist(); $('sGrDV').textContent = grDens() > 0 ? Math.round(grDens() * 100) + '%' : tr('grassOff'); $('sGrRV').textContent = grDist() + ' ' + tr('mtr'); }
$('sGrD').oninput = e => { CFG.grassD = +e.target.value; grUI(); }; $('sGrR').oninput = e => { CFG.grassR = +e.target.value; grUI(); };
initGrass = function () {
  for (const k of ['near', 'far']) if (GR[k]) { if (GR[k].m.parent) GR[k].m.parent.remove(GR[k].m); GR[k].m.geometry.dispose(); GR[k].m.material.dispose(); GR[k] = null; }
  GRASS.mesh = null; GR.cells.clear(); grClear();
  const T = { green: [0x7d9a45, 0.6], desert: [0xb09b62, 0.18], snow: [0x9c9a70, 0.08], mountain: [0x97944f, 0.45], valley: [0x74903c, 0.8], winter: [0xa8a890, 0.015], oasis: [0x8d9c48, 0.32], forest: [0x668f3a, 0.95], trench: [0x958c4e, 0.75] }, tint = (T[MAP.look] || T[MAP.biome] || [0x8a854a, 0.4]).slice();
  if ((MAP.base || MAP.id) === 'town') tint[1] = 0.55;
  GRASS.base = tint[1]; const gd = grDens(), gr = grDist(); if (gd <= 0) return;
  const hi = CFG.gfx === 'high', q = Math.sqrt(Math.max(1, gd)), qf = q / Math.sqrt(Math.max(1, gr / 80)); GRASS.dens = Math.min(1, tint[1] * 1.7) * Math.min(1, gd);
  GR.cA = new THREE.Color(tint[0]).convertSRGBToLinear(); GR.cB = new THREE.Color(0xa89a50).convertSRGBToLinear();
  const layer = (geo, R, cell, step, big) => { const n = Math.ceil((R * 2 / cell + 2) ** 2 * 0.82), m = new THREE.InstancedMesh(geo, grMat(), n); m.setColorAt(0, GR.cA); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; WORLD.group.add(m); return { m, R, cell, step, big, n, cx: 1e9, cz: 1e9 }; };
  GR.near = layer(grTuft(hi ? 15 : 9, 3, 0.32, hi ? 0.011 : 0.013, 1), Math.min(hi ? 27 : 20, gr * 0.5), (hi ? 0.56 : 0.72) / q, 2.5, 1); GR.far = layer(grTuft(hi ? 10 : 7, 1, 0.55, hi ? 0.027 : 0.034, 2), gr, (hi ? 1.15 : 1.45) / qf, Math.max(4, gr * 0.08), 1.25);
  GRASS.mesh = GR.near.m;
};
// what grows in a cell: worked out once, then remembered
function grCell(L, ix, iz) {
  const key = (L === GR.near ? 0 : 1e13) + (ix + 50000) * 100003 + iz + 50000; let c = GR.cells.get(key); if (c !== undefined) return c; c = null;
  const q = L === GR.near ? 0 : 333, r1 = ghash(ix * 2 + q, iz), r2 = ghash(iz * 3 + q, ix + 77), r3 = ghash(ix + 911, iz * 5 + q), x = (ix + r1) * L.cell, z = (iz + r2) * L.cell, A = MAP.airfield;
  const patch = noise2(x * 0.045, z * 0.045) * 0.5 + 0.5 + noise2(x * 0.2, z * 0.2) * 0.2;
  if (r3 < GRASS.dens * (0.45 + 0.55 * smooth(0.1, 0.45, patch)) && Math.abs(x - roadX(z)) > 4.5 && !(A && Math.abs(x - A.x - 50) < 30 && Math.abs(z - A.z) < A.len / 2) && !aeroAt(x, z, 1) && !bldNear(x, z).some(b => x > b.x0 - 0.3 && x < b.x1 + 0.3 && z > b.z0 - 0.3 && z < b.z1 + 0.3)) {
    const h = heightAt(x, z);
    if (h > groundH(x, z) - 0.15 && normalAt(x, z, _gn).y > 0.8 && waterAt(x, z) < h - 0.15) {
      const s = (0.4 + r1 * 0.34 + 0.22 * smooth(0.3, 0.8, patch)) * L.big, g = clamp(0.62 - patch * 0.55 + (r2 - 0.5) * 0.7, 0, 1), v = 0.82 + r1 * 0.36;
      c = { x, y: h - 0.03, z, a: r3 * 40, s, w: s * (0.85 + r2 * 0.5), r: lerp(GR.cA.r, GR.cB.r, g) * v, g: lerp(GR.cA.g, GR.cB.g, g) * v, b: lerp(GR.cA.b, GR.cB.b, g) * v };
    }
  }
  GR.cells.set(key, c); return c;
}
function grScatter(L, px, pz) {
  const m = L.m, M4 = m.instanceMatrix.array, C = m.instanceColor && m.instanceColor.array.length >= L.n * 3 ? m.instanceColor.array : (m.instanceColor = new THREE.BufferAttribute(new Float32Array(L.n * 3), 3)).array, c = L.cell, R = L.R; let k = 0;
  for (let ix = Math.floor((px - R) / c); ix * c < px + R; ix++) for (let iz = Math.floor((pz - R) / c); iz * c < pz + R; iz++) {
    const dx = (ix + 0.5) * c - px, dz = (iz + 0.5) * c - pz, d = Math.sqrt(dx * dx + dz * dz); if (d > R || k >= L.n) continue; const q = grCell(L, ix, iz); if (!q) continue;
    const e = smooth(R, R * 0.7, d), w = q.w * (0.3 + 0.7 * e), s = q.s * e; if (s < 0.05) continue; const co = Math.cos(q.a) * w, si = Math.sin(q.a) * w, i = k * 16;
    M4[i] = co; M4[i + 1] = 0; M4[i + 2] = -si; M4[i + 3] = 0; M4[i + 4] = 0; M4[i + 5] = s; M4[i + 6] = 0; M4[i + 7] = 0; M4[i + 8] = si; M4[i + 9] = 0; M4[i + 10] = co; M4[i + 11] = 0; M4[i + 12] = q.x; M4[i + 13] = q.y; M4[i + 14] = q.z; M4[i + 15] = 1;
    C[k * 3] = q.r; C[k * 3 + 1] = q.g; C[k * 3 + 2] = q.b; k++;
  }
  m.count = k; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; L.cx = px; L.cz = pz;
}
// ---- trodden ground: a square map that repeats every 64 m, kept only around the camera ----
function grClear() { for (const i of GR.act) { GR.p[i] = 0; GR.d[i * 4 + 2] = 0; } GR.act.length = 0; GR.tex.needsUpdate = true; }
function grPress(x, z, r, mx, mz, k, life) {
  const N = GR.N, c = GR.S / N;
  for (let ix = Math.floor((x - r) / c); ix * c <= x + r; ix++) for (let iz = Math.floor((z - r) / c); iz * c <= z + r; iz++) {
    const wx = (ix + 0.5) * c, wz = (iz + 0.5) * c, dx = wx - x, dz = wz - z, d = Math.hypot(dx, dz); if (d > r) continue;
    const v = k * (1 - smooth(r * 0.6, r, d) * 0.6), i = (((iz % N) + N) % N) * N + ((ix % N) + N) % N; if (GR.p[i] <= 0) GR.act.push(i); else if (GR.p[i] > v + 0.05 && GR.life[i] > life) continue;
    GR.p[i] = Math.max(v, GR.p[i]); GR.life[i] = life; GR.wx[i] = wx; GR.wz[i] = wz; const ax = dx / (d + 0.05) * 0.7 + mx, az = dz / (d + 0.05) * 0.7 + mz, q = Math.hypot(ax, az) || 1; GR.d[i * 4] = 128 + ax / q * 120; GR.d[i * 4 + 1] = 128 + az / q * 120;
  }
}
function grTread(dt, p) {
  for (let j = GR.act.length - 1; j >= 0; j--) { const i = GR.act[j]; GR.p[i] -= dt / GR.life[i]; if (GR.p[i] <= 0 || Math.abs(GR.wx[i] - p.x) > 30 || Math.abs(GR.wz[i] - p.z) > 30) { GR.p[i] = 0; GR.act[j] = GR.act[GR.act.length - 1]; GR.act.pop(); } GR.d[i * 4 + 2] = Math.min(1, GR.p[i] * 1.25) * 255; }
  for (const u of UNITS) {
    const x = u.pos.x, z = u.pos.z; if (Math.abs(x - p.x) > 29 || Math.abs(z - p.z) > 29 || u.inVeh) continue; const me = u.isPlayer; if (me && (PL.veh || PL.ride || PL.armor)) continue;
    const v = u.vel || _gn.set(0, 0, 0), sp = Math.hypot(v.x, v.z), mx = sp > 0.3 ? v.x / sp : 0, mz = sp > 0.3 ? v.z / sp : 0;
    if (u.kind === 'man') {
      if (u.pos.y > heightAt(x, z) + 0.4) continue; const yaw = me ? PL.yaw : u.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      if (me && PL.proneT || !u.alive || u.kb) for (let i = -2; i < 3; i++) grPress(x + fx * i * 0.4, z + fz * i * 0.4, 0.42, mx, mz, 0.95, 14); else grPress(x, z, 0.42, mx, mz, 0.9, 9);
    } else {
      if (isAir(u) && u.pos.y > heightAt(x, z) + 2.5) continue; const h = u.m.half, fx = -Math.sin(u.yaw), fz = -Math.cos(u.yaw), w = Math.min(h.x, 2) * 0.8, l = Math.min(h.z, 4) * 0.85, n = Math.ceil(l / 0.35), a = u.grX;
      if (a !== undefined && Math.hypot(x - a, z - u.grZ) < 0.15 && (u.grT = (u.grT || 0) + dt) < 5) continue; u.grX = x; u.grZ = z; u.grT = 0;
      for (const s of [-1, 1]) for (let i = -n; i <= n; i++) grPress(x + fx * l * i / n - fz * w * s, z + fz * l * i / n + fx * w * s, 0.45, mx, mz, 1, 45);
    }
  }
  GR.tex.needsUpdate = true;
}
updateGrass = function (dt, p) {
  GRASS.time.value += dt; if (!GR.near || !p) return;
  if (PIT.list.length !== GR.pits) { const n = GR.pits; GR.pits = PIT.list.length; if (n > GR.pits || PIT.list.slice(n).some(q => Math.hypot(q.cx - p.x, q.cz - p.z) < 90)) { GR.cells.clear(); GR.near.cx = GR.far.cx = 1e9; } }
  if (GR.cells.size > 260000) GR.cells.clear();
  if (Math.hypot(p.x - GR.near.cx, p.z - GR.near.cz) > GR.near.step) grScatter(GR.near, p.x, p.z); else if (Math.hypot(p.x - GR.far.cx, p.z - GR.far.cz) > GR.far.step) grScatter(GR.far, p.x, p.z);
  if ((GR.t += dt) > 0.05) { grTread(GR.t, p); GR.t = 0; }
};

'use strict';
// ======================= THE LOOK =======================
// Colour correction for every map, haze that glows towards the sun and lies in the valleys, a road of ruts, mud and puddles,
// the tracks that tyres and caterpillars leave, and a soft contact shadow under machines and men.

// ---- colour correction ----
// sh, hi: the tint of the shadows and of the lights; s colour, c contrast, g how far loud greens go to olive; haze [sun glow, valley mist], hc the colour of the mist
const LOOKS = {
  mountain: { sh: [0.93, 0.99, 1.07], hi: [1.06, 1.0, 0.91], s: 1.06, c: 0.42, g: 0.3, haze: [0.3, 0.2], hc: [0.72, 0.7, 0.66] },
  green: { sh: [0.92, 1.0, 1.05], hi: [1.07, 1.0, 0.9], s: 1.0, c: 0.44, g: 0.5, haze: [0.32, 0.26], hc: [0.72, 0.72, 0.66] },
  valley: { sh: [0.91, 0.99, 1.07], hi: [1.07, 1.0, 0.9], s: 1.0, c: 0.46, g: 0.52, haze: [0.34, 0.28], hc: [0.71, 0.73, 0.71] },
  forest: { sh: [0.94, 0.99, 1.02], hi: [1.1, 1.0, 0.86], s: 0.96, c: 0.48, g: 0.6, haze: [0.5, 0.42], hc: [0.76, 0.7, 0.6] },
  trench: { sh: [0.92, 0.98, 1.06], hi: [1.07, 0.99, 0.9], s: 0.84, c: 0.5, g: 0.5, haze: [0.35, 0.34], hc: [0.68, 0.65, 0.61] },
  desert: { sh: [0.92, 1.0, 1.08], hi: [1.05, 1.0, 0.91], s: 0.93, c: 0.44, g: 0.2, haze: [0.28, 0.22], hc: [0.8, 0.73, 0.61] },
  oasis: { sh: [0.95, 0.97, 1.07], hi: [1.08, 0.99, 0.87], s: 0.98, c: 0.42, g: 0.35, haze: [0.42, 0.26], hc: [0.8, 0.66, 0.52] },
  coast: { sh: [0.92, 1.0, 1.07], hi: [1.05, 1.0, 0.93], s: 1.05, c: 0.42, g: 0.25, haze: [0.3, 0.16], hc: [0.75, 0.77, 0.78] },
  snow: { sh: [0.9, 0.98, 1.1], hi: [1.03, 1.0, 0.96], s: 0.98, c: 0.5, g: 0.2, haze: [0.24, 0.16], hc: [0.74, 0.78, 0.84] },
  winter: { sh: [0.88, 0.97, 1.1], hi: [1.02, 1.0, 0.97], s: 0.92, c: 0.55, g: 0.2, haze: [0.2, 0.22], hc: [0.72, 0.76, 0.82] },
};
const LK = { k: 1 };
{ const m = POST.mat, U = m.uniforms, V = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) });
  Object.assign(U, { gA: { value: new THREE.Vector4(1.1, 0.4, 0, 0) }, gSh: V(1, 1, 1), gHi: V(1, 1, 1), hzS: V(), hzC: V(), hz: { value: new THREE.Vector4() }, cR_: V(), cU_: V(), cF_: V(), sD_: V(), cY_: { value: 0 }, nf_: { value: new THREE.Vector2(0.1, 5000) } });
  let f = m.fragmentShader; const rep = (a, b) => { if (!f.includes(a)) console.error('look: ' + a); f = f.replace(a, b); };
  rep('uniform mat4 rePr;', 'uniform mat4 rePr; uniform vec4 gA, hz; uniform vec3 gSh, gHi, hzS, hzC, cR_, cU_, cF_, sD_; uniform float cY_; uniform vec2 nf_;');
  rep('c += texture2D(tB, vUv).rgb * bloom;', `if (hz.w > 0.5) {   // the air between you and the hills
        float d = texture2D(tZ, vUv).x, z = nf_.x * nf_.y / (nf_.y - d * (nf_.y - nf_.x)); vec2 e = vUv * 2.0 - 1.0; vec3 ry = cF_ + cR_ * e.x + cU_ * e.y; float L = length(ry), far = z * L; ry /= L;
        float sky = step(0.99999, d), g = pow(max(dot(ry, sD_), 0.0), 7.0), y = cY_ + ry.y * far;
        float air = 1.0 - exp(-max(far - 25.0, 0.0) * 0.0011), low = exp(-max(y - hz.z, 0.0) * 0.016) * (1.0 - exp(-max(far - 60.0, 0.0) * 0.0009));
        c = mix(c, hzC, clamp(low * hz.y * (1.0 - sky), 0.0, 0.7)); c = 1.0 - (1.0 - clamp(c, 0.0, 1.0)) * (1.0 - hzS * g * hz.x * mix(air * 0.62, 0.3, sky));
      }
      c += texture2D(tB, vUv).rgb * bloom;`);
  rep('c = mix(vec3(l), c, 1.14);', 'c.g -= max(0.0, c.g - max(c.r, c.b)) * gA.z; c = max(mix(vec3(l), c, gA.x), 0.0);');
  rep('c = (c - 0.5) * 1.07 + 0.5;', 'c = mix(c, c * c * (3.0 - 2.0 * min(c, 1.0)), gA.y);');
  rep('c *= mix(vec3(0.95, 0.99, 1.05), vec3(1.05, 1.0, 0.93), smoothstep(0.15, 0.85, l));', 'c *= mix(gSh, gHi, smoothstep(0.08, 0.72, l));');
  m.fragmentShader = f; m.needsUpdate = true; }
const lookOf = () => LOOKS[MAP.look] || LOOKS[MAP.biome] || LOOKS.mountain;
const _lkW = V3();
function lookPass() {
  const U = POST.mat.uniforms, g = CFG.grade ?? 1, L = lookOf(), k = g === 0 ? 0 : g === 2 ? 1.7 : 1, tw = CYC.on ? CYC.tw : 1, mono = U.mono.value > 0.5 || TH.on;
  U.gA.value.set(g ? lerp(1.0, L.s, tw) * (g === 2 ? 0.94 : 1) : 1.08, g ? L.c * (g === 2 ? 1.35 : 1) * (0.55 + 0.45 * tw) : 0.1, L.g * Math.min(1.25, k), 0);
  for (let i = 0; i < 3; i++) { const s = 1 + (L.sh[i] - 1) * k, h = 1 + (L.hi[i] - 1) * k * tw; U.gSh.value.setComponent(i, s); U.gHi.value.setComponent(i, h); }
  if (!U.mono.value) U.vig.value = g === 2 ? 0.8 : 0.5;
  const on = !mono && efLv() > 0 && POST.rt.depthTexture && !(PIT.deep); U.hz.value.w = on ? 1 : 0; if (!on) return;
  const t = Math.tan(camera.fov * Math.PI / 360), e = camera.matrixWorld.elements, up = smooth(0.0, 0.12, SUN_DIR.y);
  U.tZ.value = POST.rt.depthTexture; U.nf_.value.set(camera.near, camera.far); U.cR_.value.set(e[0], e[1], e[2]).multiplyScalar(t * camera.aspect); U.cU_.value.set(e[4], e[5], e[6]).multiplyScalar(t); U.cF_.value.set(-e[8], -e[9], -e[10]); U.cY_.value = camera.position.y; U.sD_.value.copy(SUN_DIR);
  const c = sun.color, q = Math.min(1, sun.intensity / 2.6) * up; U.hzS.value.set(0.35 + 0.65 * c.r, 0.25 + 0.65 * c.g, 0.1 + 0.7 * c.b).multiplyScalar(q);
  const n = 0.12 + 0.88 * tw; U.hzC.value.set(L.hc[0] * n, L.hc[1] * n, L.hc[2] * n); if (MAP.big) U.hz.value.z = Math.max(20, heightAt(camera.position.x, camera.position.z) + 6); else U.hz.value.z = 14;
  U.hz.value.x = L.haze[0] * (g === 2 ? 1.5 : 1) * 1.2; U.hz.value.y = L.haze[1] * (g === 2 ? 1.35 : 1);
}
const _lkBloom = bloomPass; bloomPass = function (src) { _lkBloom(src); if (MAP) lookPass(); };
Object.assign(NUKE_STR.ru, { grL: 'Цветокоррекция', gr0: 'выкл', gr1: 'естественная', gr2: 'кино' }); Object.assign(NUKE_STR.uk, { grL: 'Корекція кольору', gr0: 'вимк', gr1: 'природна', gr2: 'кіно' }); Object.assign(NUKE_STR.en, { grL: 'Colour correction', gr0: 'off', gr1: 'natural', gr2: 'cinema' });
{ const d = document.createElement('div'); d.className = 'opt'; d.innerHTML = '<label data-t="grL"></label><div class="row" id="sGrade"><button data-v="0" data-t="gr0"></button><button data-v="1" data-t="gr1"></button><button data-v="2" data-t="gr2"></button></div>'; $('sFx').parentNode.after(d);
  const mark = () => { for (const b of $('sGrade').children) b.classList.toggle('on', +b.dataset.v === (CFG.grade ?? 1)); }; for (const b of $('sGrade').children) b.onclick = () => { CFG.grade = +b.dataset.v; saveCfg(); mark(); };
  addEventListener('load', () => { const _set = settingsMenu; settingsMenu = function (f) { _set(f); mark(); }; }); }

// ---- the road: two ruts worn by wheels, ridges pressed up beside them, mud, and water standing where it is low ----
const ROADU = { wet: { value: 0.5 }, mud: { value: new THREE.Color(0.5, 0.36, 0.25) }, snw: { value: 0 } };
roadMat.transparent = true; roadMat.depthWrite = false;
roadMat.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, { rWet: ROADU.wet, rMud: ROADU.mud, rSnw: ROADU.snw });
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float rWet, rSnw; uniform vec3 rMud;\nfloat rHs(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }\nfloat rNo(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(rHs(i), rHs(i + vec2(1.0, 0.0)), f.x), mix(rHs(i + vec2(0.0, 1.0)), rHs(i + vec2(1.0, 1.0)), f.x), f.y); }')
    .replace('#include <map_fragment>', `
      float rx = (vUv.x - 0.5) * 9.6, rl = vUv.y * 7.2;
      vec2 ru = vec2(rx, rl) / 7.2, rw = vec2(rx, rl); vec4 rA = texture2D(map, ru), rB = texture2D(map, ru * 0.29 + 0.37);
      float big = rNo(rw * vec2(0.3, 0.09) + 3.0), mid_ = rNo(rw * 0.75 + 11.0), sm = rNo(rw * 3.1), rn = big * 0.55 + mid_ * 0.45;
      vec4 texelColor = mapTexelToLinear(mix(rA, rB, 0.4)); float fine = rA.g;
      // two ruts that wander, now deep, now nearly gone
      float ax = rx + (rNo(vec2(rl * 0.045, 2.0)) - 0.5) * 1.5, sx = ax < 0.0 ? -1.0 : 1.0, dr = abs(ax) - 1.02 - (rNo(vec2(rl * 0.35, sx * 9.0)) - 0.5) * 0.3, deep = 0.45 + 0.55 * smoothstep(0.3, 0.65, rNo(vec2(rl * 0.07, sx * 5.0 + 7.0)));
      float rut = exp(-dr * dr * 11.0) * deep, e1 = exp(-(dr - 0.45) * (dr - 0.45) * 22.0) * deep, e2 = 0.6 * exp(-(dr + 0.45) * (dr + 0.45) * 22.0) * deep, rid = e1 + e2;
      float slopeR = sx * (rut * dr * 3.7 - (dr - 0.45) * 3.4 * e1 - (dr + 0.45) * 3.4 * e2), tread = rut * sin(rl * 19.0 + abs(dr) * 12.0) * 0.5;
      float wetR = clamp(rWet * (0.25 + rut * 0.75 - rid * 0.3 + (0.5 - rn) * 1.6), 0.0, 1.0);
      float pud = smoothstep(0.56, 0.66, rut * 0.3 + (1.0 - big) * 0.5 + (1.0 - mid_) * 0.18 + rWet * 0.22 - fine * 0.1) * step(0.3, rWet) * smoothstep(3.6, 2.4, abs(rx));
      vec3 mudC = rMud * (0.45 + 0.9 * fine) * (0.72 + 0.35 * mid_ + 0.25 * sm);
      texelColor.rgb = mix(texelColor.rgb * vec3(0.94, 0.86, 0.76), mudC * 0.62, clamp(0.3 + rut * 0.4 + wetR * 0.5 + (mid_ - 0.5) * 0.5, 0.0, 0.95));
      texelColor.rgb *= (1.0 - 0.55 * wetR) * (1.0 - 0.3 * rut + 0.25 * rid) * (1.0 + tread * 0.2);
      texelColor.rgb = mix(texelColor.rgb, dot(texelColor.rgb, vec3(0.33, 0.5, 0.17)) * vec3(1.16, 0.98, 0.78), 0.72);   // brown earth, not red clay
      texelColor.rgb = mix(texelColor.rgb, vec3(0.42, 0.46, 0.53), rSnw * smoothstep(0.55, 0.1, rut * 0.9 + wetR * 0.3 + (sm - 0.5) * 0.4));
      texelColor.rgb = mix(texelColor.rgb, rMud * 0.13, pud);
      texelColor.a = smoothstep(4.7, 2.7, abs(rx) + (fine - 0.45) * 1.2 + (mid_ - 0.5) * 2.2 + (sm - 0.5) * 0.9);
      diffuseColor *= texelColor;`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(0.97, 0.55, wetR), 0.08, pud);')
    .replace('texture2D( normalMap, vUv ).xyz', 'mix(normalize(vec3((texture2D(normalMap, ru).xy * 2.0 - 1.0) * 1.1 + vec2(-slopeR * 0.75, tread * 0.6), 1.0)) * 0.5 + 0.5, vec3(0.5, 0.5, 1.0), pud)');
};
const ROAD_WET = { green: 0.62, valley: 0.66, forest: 0.8, trench: 0.72, mountain: 0.42, snow: 0.45, winter: 0.5, desert: 0.06, oasis: 0.12, coast: 0.1 }, ROAD_MUD = { forest: [0.36, 0.24, 0.16], trench: [0.38, 0.28, 0.2], desert: [0.74, 0.55, 0.36], oasis: [0.72, 0.5, 0.32], coast: [0.74, 0.62, 0.45], winter: [0.34, 0.28, 0.23], snow: [0.38, 0.31, 0.25] };
const lkKey = o => MAP.look && o[MAP.look] !== undefined ? MAP.look : MAP.biome;

// ---- tracks and contact shadows ----
const TRK = { N: 2600, i: 0, m: null, last: new WeakMap(), sh: null, n: 0 };
function trkMake() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d'), im = x.createImageData(64, 64);
  for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const u = Math.abs(i - 31.5) / 32, e = smooth(1, 0.72, u), rib = (j + Math.abs(i - 32) * 0.35) % 16 < 8 ? 1 : 0.5, k = (j * 64 + i) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = 255 * e * rib * (0.75 + 0.25 * Math.random()); }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const g = new THREE.BufferGeometry(), n = TRK.N * 4, A = (s) => { const a = new THREE.BufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); return a; }, id = new Uint16Array(TRK.N * 6);
  for (let q = 0; q < TRK.N; q++) id.set([0, 1, 2, 1, 3, 2].map(v => v + q * 4), q * 6); g.setIndex(new THREE.BufferAttribute(id, 1)); g.setAttribute('position', A(3)); g.setAttribute('uv', A(2)); g.setAttribute('normal', A(3)); g.attributes.normal.array.forEach((v, i, a) => { if (i % 3 === 1) a[i] = 1; });
  TRK.m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, color: 0x2a2018, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); linMat(TRK.m.material); TRK.m.frustumCulled = false; TRK.m.receiveShadow = true; TRK.m.renderOrder = 1; scene.add(TRK.m);
  // the shadow right under a thing: darkest beneath it, gone half a metre past its edge
  const s = document.createElement('canvas'); s.width = s.height = 64; const y = s.getContext('2d'), jm = y.createImageData(64, 64);
  for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const a = Math.max(0, Math.abs(i - 31.5) / 32 - 0.42) / 0.58, b = Math.max(0, Math.abs(j - 31.5) / 32 - 0.6) / 0.4, d = Math.min(1, Math.hypot(a, b)); jm.data[(j * 64 + i) * 4 + 3] = 255 * (1 - d) ** 1.6; }
  y.putImageData(jm, 0, 0); const p = new THREE.PlaneGeometry(1, 1); p.rotateX(-Math.PI / 2);
  TRK.sh = new THREE.InstancedMesh(p, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(s), color: 0x000000, transparent: true, opacity: 0.72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), 90); TRK.sh.frustumCulled = false; TRK.sh.count = 0; TRK.sh.renderOrder = 2; TRK.sh.raycast = () => {}; TRK.m.raycast = () => {}; scene.add(TRK.sh);
}
const TRK_W = { tank: 0.56, ifv: 0.4, apc: 0.38, truck: 0.34 };
function trkQuad(p, q, w, v0, v1) {
  const G = TRK.m.geometry, P = G.attributes.position, U = G.attributes.uv, i = TRK.i * 4; TRK.i = (TRK.i + 1) % TRK.N;
  const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2;
  [[p, -1, v0], [p, 1, v0], [q, -1, v1], [q, 1, v1]].forEach(([a, s, v], k) => { const X = a[0] + nx * s, Z = a[1] + nz * s; P.setXYZ(i + k, X, heightAt(X, Z) + 0.045, Z); U.setXY(i + k, s * 0.5 + 0.5, v); });
  for (const a of [P, U]) { const s = a.itemSize; if (a.updateRange.count < 0) { a.updateRange.offset = i * s; a.updateRange.count = 4 * s; } else { const e = Math.max(a.updateRange.offset + a.updateRange.count, (i + 4) * s); a.updateRange.offset = Math.min(a.updateRange.offset, i * s); a.updateRange.count = e - a.updateRange.offset; } a.needsUpdate = true; }
}
const _lkD = new THREE.Object3D(), _lkQ = new THREE.Quaternion(), _lkY = V3(0, 1, 0), _lkN = V3();
function lookGround() {
  if (!TRK.m) trkMake(); const c = camera.position, S = TRK.sh, on = CFG.gfx !== 'low'; let n = 0; TRK.sh.visible = TRK.m.visible = on; if (!on) return;
  for (const u of UNITS) {
    const p = u.pos, d = (p.x - c.x) ** 2 + (p.z - c.z) ** 2; if (d > 62500) continue;
    if (u.kind === 'man') {
      if (d > 1600 || u.inVeh || u.chute || n >= 90 || !u.root.visible || u.isPlayer) continue; const g = heightAt(p.x, p.z); if (Math.abs(p.y - g) > 0.25) continue;
      _lkD.position.set(p.x, g + 0.03, p.z); _lkD.quaternion.setFromUnitVectors(_lkY, normalAt(p.x, p.z, _lkN)); const s = u.alive ? 0.95 : 1.5; _lkD.scale.set(s, 1, s); _lkD.updateMatrix(); S.setMatrixAt(n++, _lkD.matrix); continue;
    }
    if (u.kind !== 'veh' || !u.m || !u.m.half) continue; const g = heightAt(p.x, p.z), h = p.y - g, air = isAir(u); if (h > 1.2 || h < -0.6 || u.hung) { TRK.last.delete(u); continue; }
    if (n < 90) {
      _lkD.position.set(p.x, g + 0.05, p.z); _lkD.quaternion.setFromUnitVectors(_lkY, normalAt(p.x, p.z, _lkN)).multiply(_lkQ.setFromAxisAngle(_lkY, u.yaw)); const w = air ? Math.min(u.m.half.x * 2, 3.2) : u.m.half.x * 2; _lkD.scale.set(w * 1.75, 1, u.m.half.z * 2 * 1.32); _lkD.updateMatrix(); S.setMatrixAt(n++, _lkD.matrix);
    }
    if (air || u.cls === 'static' || !u.alive || u.S.boat || Math.abs(u.speed || 0) < 0.4) continue;
    const w = TRK_W[u.cls] || 0.24, hx = Math.max(0.5, u.m.half.x - w * 0.6), rx = Math.cos(u.yaw) * hx, rz = -Math.sin(u.yaw) * hx, bk = u.m.half.z * 0.75 * Math.sign(u.speed), bx = p.x + Math.sin(u.yaw) * bk, bz = p.z + Math.cos(u.yaw) * bk, L = [bx - rx, bz - rz], R = [bx + rx, bz + rz], o = TRK.last.get(u);
    if (!o) { TRK.last.set(u, { L, R, v: 0 }); continue; } const s = Math.hypot(L[0] - o.L[0], L[1] - o.L[1]); if (s < 0.9) continue;
    if (s < 6 && waterAt(p.x, p.z) < g) { const v = o.v + s * 0.9; trkQuad(o.L, L, w, o.v, v); trkQuad(o.R, R, w, o.v, v); o.v = v % 64; } o.L = L; o.R = R;
  }
  S.count = n; S.instanceMatrix.needsUpdate = true;
}
const _lkUnits = updateUnits; updateUnits = function (dt) { _lkUnits(dt); if (MAP) { lookGround(); const w = ROAD_WET[lkKey(ROAD_WET)] ?? 0.4; ROADU.wet.value = Math.min(1, w + (CYC.on && CYC.to === 'rain' && CYC.kind !== 'dust' ? 0.4 * CYC.k : 0)); } };
const _lkMap = buildMap; buildMap = function (...a) {
  const r = _lkMap(...a); ROADU.mud.value.setRGB(...(ROAD_MUD[lkKey(ROAD_MUD)] || [0.36, 0.28, 0.2])); ROADU.snw.value = MAP.look === 'winter' ? 0.9 : MAP.biome === 'snow' ? 0.25 : 0; roadMat.color.setRGB(1, 1, 1);
  if (TRK.m) { TRK.m.geometry.attributes.position.array.fill(0); TRK.m.geometry.attributes.position.updateRange.count = -1; TRK.m.geometry.attributes.position.needsUpdate = true; } return r;
};

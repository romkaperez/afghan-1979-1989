'use strict';
const FOGD = { value: 0.0005 };   // fog density shared by the particle shaders, set per map
// ======================= PARTICLES =======================
// One draw call per kind: glowing (fire, flashes, sparks) and dusty (smoke, dust, debris clouds).
// Each particle has a life, a velocity, drag, gravity, a size and colour that change from birth to death.
const puffTex = canvasTex(64, 64, (c, w) => {
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
});
const smokeTex = canvasTex(128, 128, (c) => {
  for (let i = 0; i < 26; i++) {
    const x = 64 + (Math.random() - 0.5) * 50, y = 64 + (Math.random() - 0.5) * 50, r = 14 + Math.random() * 26;
    const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  }
});
// four boiling puffs of fire: red is how thick, green the fine folds in which the flame lives longest
const boomTex = canvasTex(256, 256, c => {
  const N = 64, R = new Float32Array(N * N).map(() => Math.random()), nz = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), g = (i, j) => R[((j % N + N) % N) * N + (i % N + N) % N]; return (g(X, Y) * (1 - u) + g(X + 1, Y) * u) * (1 - v) + (g(X, Y + 1) * (1 - u) + g(X + 1, Y + 1) * u) * v; };
  const im = c.createImageData(256, 256), D = im.data;
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const px = (x & 127) / 64 - 1, py = (y & 127) / 64 - 1, ox = (x >> 7) * 17 + 3, oy = (y >> 7) * 23 + 5; let b = 0, am = 0.5, f = 2.2; for (let o = 0; o < 4; o++) { b += am * (1 - Math.abs(nz(px * f + ox * (o + 1), py * f + oy * (o + 1)) * 2 - 1)); am *= 0.5; f *= 2.1; }
    const l = Math.hypot(px, py), d = Math.max(0, Math.min(1, (1 - l) * 1.9 + (b - 0.62) * 1.5)) * Math.min(1, Math.max(0, (0.98 - l) * 8)), i = (y * 256 + x) * 4; D[i] = d * 255; D[i + 1] = Math.min(1, b * b * 1.5) * 255; D[i + 2] = 0; D[i + 3] = 255;
  } c.putImageData(im, 0, 0);
});
puffTex.encoding = smokeTex.encoding = boomTex.encoding = THREE.LinearEncoding;
// BOOM: a puff that is first a flame and then its own soot. col: heat, seed, how light the soot is, how much of it is left
const BOOM_FRAG = `uniform sampler2D map; uniform vec3 fogC; varying vec4 vC; varying float vF;
  void main(){ vec2 q = gl_PointCoord - 0.5; float an = vC.g * 43.0, s = sin(an), c = cos(an); vec2 w = vec2(q.x * c - q.y * s, q.x * s + q.y * c); if (dot(w, w) > 0.25) discard;
    float k = floor(fract(vC.g * 7.3) * 4.0); vec2 o = vec2(mod(k, 2.0), floor(k * 0.5)) * 0.5; vec4 t = texture2D(map, o + (w + 0.5) * 0.5); float e = 1.0 - vC.a, a = smoothstep(e * 0.8, e * 0.8 + 0.3 + 0.35 * e, t.r); a *= min(1.0, vC.a * 3.5); if (a < 0.01) discard;
    float h = vC.r * 2.0 - 0.32 - (1.0 - t.g) * 0.75 - (1.0 - t.r) * 0.45, f = smoothstep(0.02, 0.3, h) * step(0.004, vC.r);
    vec3 fire = vec3(smoothstep(-0.05, 0.4, h), smoothstep(-0.05, 1.4, h) * 0.55, smoothstep(0.65, 1.65, h) * 0.36) * 1.12;
    vec3 soot = vC.b * mix(vec3(1.0, 0.8, 0.58), vec3(1.0, 0.94, 0.86), step(0.004, vC.r)) * (0.6 + 0.75 * t.g) * (1.05 - q.y * 0.9);
    gl_FragColor = vec4(mix(mix(soot, fogC, vF), fire * (1.0 - vF * 0.7), f) * a, a * mix(1.0, 0.85, f)); }`;
const boomC = (heat, seed, soot) => Math.round(heat * 255) << 16 | seed << 8 | Math.round(soot * 255);
class PSys {
  constructor(max, map, additive) {
    this.max = max; this.n = 0; this.fin = additive === 'boom' ? 60 : 12;
    this.d = { p: new Float32Array(max * 3), v: new Float32Array(max * 3), life: new Float32Array(max), max: new Float32Array(max), s0: new Float32Array(max), s1: new Float32Array(max), c0: new Float32Array(max * 3), c1: new Float32Array(max * 3), a0: new Float32Array(max), a1: new Float32Array(max), drag: new Float32Array(max), grav: new Float32Array(max) };
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.col = new THREE.BufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.siz = new THREE.BufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('col', this.col); g.setAttribute('size', this.siz);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: map }, scale: { value: innerHeight * 0.6 }, fogC: { value: scene.fog.color }, fogD: FOGD },
      vertexShader: `attribute float size; attribute vec4 col; varying vec4 vC; varying float vF; uniform float scale, fogD;
        void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(size * scale / -mv.z, 512.0);
          vC = col; float d = -mv.z * fogD; vF = 1.0 - exp(-d*d); }`,
      fragmentShader: additive === 'boom' ? BOOM_FRAG : `uniform sampler2D map; uniform vec3 fogC; varying vec4 vC; varying float vF;
        void main(){ vec4 t = texture2D(map, gl_PointCoord); vec3 c = vC.rgb * t.rgb; ${additive ? 'gl_FragColor = vec4(c * (1.0 - vF), vC.a * t.a * (1.0 - vF));' : 'gl_FragColor = vec4(mix(c, fogC, vF), vC.a * t.a);'} }`,
      transparent: true, depthWrite: false, ...(additive === 'boom' ? { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } : { blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }),
    });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = additive === 'boom' ? 2.5 : additive ? 3 : 2; scene.add(this.pts);
    addEventListener('resize', () => { this.mat.uniforms.scale.value = innerHeight * 0.6; });
  }
  // o: {p, v, life, s0, s1, c0, c1, a0, a1, drag, grav}
  add(px, py, pz, vx, vy, vz, life, s0, s1, c0, c1, a0, a1, drag = 0, grav = 0) {
    if (this.n >= this.max) return;
    const i = this.n++, d = this.d;
    d.p[i * 3] = px; d.p[i * 3 + 1] = py; d.p[i * 3 + 2] = pz; d.v[i * 3] = vx; d.v[i * 3 + 1] = vy; d.v[i * 3 + 2] = vz;
    d.life[i] = 0; d.max[i] = life; d.s0[i] = s0; d.s1[i] = s1; d.a0[i] = a0; d.a1[i] = a1; d.drag[i] = drag; d.grav[i] = grav;
    d.c0[i * 3] = (c0 >> 16 & 255) / 255; d.c0[i * 3 + 1] = (c0 >> 8 & 255) / 255; d.c0[i * 3 + 2] = (c0 & 255) / 255;
    d.c1[i * 3] = (c1 >> 16 & 255) / 255; d.c1[i * 3 + 1] = (c1 >> 8 & 255) / 255; d.c1[i * 3 + 2] = (c1 & 255) / 255;
  }
  update(dt) {
    const d = this.d, P = this.pos.array, C = this.col.array, S = this.siz.array;
    const F1 = this.F1 || (this.F1 = [d.life, d.max, d.s0, d.s1, d.a0, d.a1, d.drag, d.grav]), F3 = this.F3 || (this.F3 = [d.p, d.v, d.c0, d.c1]);
    let w = 0;
    for (let i = 0; i < this.n; i++) {
      const l = d.life[i] + dt; if (l >= d.max[i]) continue;
      // keep the living particles packed at the front
      if (w !== i) {
        for (let q = 0; q < 8; q++) { const A = F1[q]; A[w] = A[i]; }
        for (let q = 0; q < 4; q++) { const A = F3[q], a = w * 3, b = i * 3; A[a] = A[b]; A[a + 1] = A[b + 1]; A[a + 2] = A[b + 2]; }
      }
      d.life[w] = l;
      const dr = Math.max(0, 1 - d.drag[w] * dt);
      d.v[w * 3] *= dr; d.v[w * 3 + 1] = d.v[w * 3 + 1] * dr - d.grav[w] * dt; d.v[w * 3 + 2] *= dr;
      d.p[w * 3] += d.v[w * 3] * dt; d.p[w * 3 + 1] += d.v[w * 3 + 1] * dt; d.p[w * 3 + 2] += d.v[w * 3 + 2] * dt;
      const t = l / d.max[w];
      P[w * 3] = d.p[w * 3]; P[w * 3 + 1] = d.p[w * 3 + 1]; P[w * 3 + 2] = d.p[w * 3 + 2];
      S[w] = d.s0[w] + (d.s1[w] - d.s0[w]) * Math.sqrt(t);
      C[w * 4] = d.c0[w * 3] + (d.c1[w * 3] - d.c0[w * 3]) * t; C[w * 4 + 1] = d.c0[w * 3 + 1] + (d.c1[w * 3 + 1] - d.c0[w * 3 + 1]) * t; C[w * 4 + 2] = d.c0[w * 3 + 2] + (d.c1[w * 3 + 2] - d.c0[w * 3 + 2]) * t;
      C[w * 4 + 3] = (d.a0[w] + (d.a1[w] - d.a0[w]) * t) * Math.min(1, l * this.fin);
      w++;
    }
    this.n = w;
    this.pts.geometry.setDrawRange(0, w);
    if (!w) return;   // nothing to send to the card, and otherwise only the living ones
    this.pos.updateRange.count = w * 3; this.col.updateRange.count = w * 4; this.siz.updateRange.count = w;
    this.pos.needsUpdate = this.col.needsUpdate = this.siz.needsUpdate = true;
  }
}
const FIRE = new PSys(4000, puffTex, true), SMOKE = new PSys(5000, smokeTex, false), BOOM = new PSys(2600, boomTex, 'boom');
function flame(x, y, z, vx, vy, vz, life, s0, s1, h0, h1, soot, a0 = 1, a1 = 0, drag = 3, grav = -1.5) { const s = Math.random() * 256 | 0; BOOM.add(x, y, z, vx, vy, vz, life, s0, s1, boomC(h0, s, soot), boomC(h1, s, soot), a0, a1, drag, grav); }

// ---- flashes of light ----
const FLASHES = [];
for (let i = 0; i < 5; i++) { const l = new THREE.PointLight(0xffa64a, 0, 40, 2); scene.add(l); FLASHES.push({ l, t: 0, i0: 0 }); }
function flashLight(p, intensity, range = 40, dur = 0.12) {
  const f = FLASHES.reduce((a, b) => (a.t <= b.t ? a : b));
  f.l.position.copy(p); f.l.distance = range; f.i0 = intensity; f.t = dur; f.dur = dur; f.l.intensity = intensity;
}

// ---- debris: chunks of earth and metal thrown by a blast ----
const DEB = { n: 260, i: 0, list: [] };
DEB.mesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.12, 0), new THREE.MeshStandardMaterial({ color: 0x5b4c3a, roughness: 1 }), DEB.n);
DEB.mesh.castShadow = true; DEB.mesh.frustumCulled = false; scene.add(DEB.mesh);
{ const o = new THREE.Object3D(); o.scale.setScalar(0); o.updateMatrix(); for (let i = 0; i < DEB.n; i++) { DEB.list.push({ p: V3(), v: V3(), r: V3(), s: 0, t: 0 }); DEB.mesh.setMatrixAt(i, o.matrix); } }
function debris(p, n, speed, size = 1) {
  for (let k = 0; k < n; k++) {
    const d = DEB.list[DEB.i]; DEB.i = (DEB.i + 1) % DEB.n;
    d.p.copy(p); d.v.set(rand(-1, 1), rand(0.4, 1.4), rand(-1, 1)).multiplyScalar(speed * rand(0.4, 1)); d.r.set(rand(-9, 9), rand(-9, 9), rand(-9, 9)); d.s = size * rand(0.5, 2.2); d.t = rand(3, 6); d.hot = 0;
  }
}
const _dO = new THREE.Object3D();
function updateDebris(dt) {
  let any = false;
  DEB.list.forEach((d, i) => {
    if (d.t <= 0) return; any = true; d.t -= dt;
    d.v.y -= 9.8 * dt; d.p.addScaledVector(d.v, dt);
    const g = heightAt(d.p.x, d.p.z);
    if (d.p.y < g + 0.05) { d.p.y = g + 0.05; if (d.v.y < -2) { d.v.y *= -0.3; d.v.x *= 0.5; d.v.z *= 0.5; } else d.v.set(0, 0, 0), d.r.set(0, 0, 0); }
    if (d.hot > 0 && (d.hot -= dt) > 0 && Math.random() < dt * 45) flame(d.p.x, d.p.y, d.p.z, rand(-0.3, 0.3), 0.5, rand(-0.3, 0.3), rand(0.35, 0.9), 0.35, 1.1, 0.8, 0, 0.16, 0.9, 0, 1, -0.6);
    _dO.position.copy(d.p); _dO.rotation.x += d.r.x * dt; _dO.rotation.y += d.r.y * dt; _dO.scale.setScalar(d.t > 0 ? d.s * Math.min(1, d.t) : 0); _dO.updateMatrix();
    DEB.mesh.setMatrixAt(i, _dO.matrix);
  });
  if (any) DEB.mesh.instanceMatrix.needsUpdate = true;
}

// ---- scorch marks and craters ----
const scorchTex = canvasTex(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(20,16,12,.95)'); g.addColorStop(0.5, 'rgba(35,28,20,.7)'); g.addColorStop(1, 'rgba(40,30,20,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(10,8,6,.35)'; const a = Math.random() * 6.28, r = 20 + Math.random() * 40; c.fillRect(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 3, 3); }
});
const SCORCH = { list: [], i: 0, mat: new THREE.MeshBasicMaterial({ map: scorchTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }) };
function scorch(p, r) {
  if (p.y - heightAt(p.x, p.z) > 1.5) return;
  let m = SCORCH.list[SCORCH.i];
  if (!m) { m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), SCORCH.mat); m.renderOrder = 1; scene.add(m); SCORCH.list[SCORCH.i] = m; }
  SCORCH.i = (SCORCH.i + 1) % 50;
  const n = normalAt(p.x, p.z, _v3);
  m.position.set(p.x, heightAt(p.x, p.z) + 0.05, p.z); m.quaternion.setFromUnitVectors(V3(0, 0, 1), n); m.rotateZ(Math.random() * 6); m.scale.set(r * 2, r * 2, 1);
}

// ======================= EFFECTS =======================
const CAM = { shake: 0 };
// an explosion: size 1 grenade, 2 RPG or shell, 4 vehicle or bomb, 7 ammo dump
// a slow computer gets fewer, a little larger puffs: many big clouds one over another are what costs the most
const fxCut = () => { const f = typeof SPD === 'undefined' ? 60 : SPD.fps, n = SMOKE.n / SMOKE.max; return (f > 55 ? 1 : f > 40 ? 0.75 : f > 25 ? 0.5 : 0.35) * (n > 0.5 ? 0.6 : 1); };
function explosionFx(p, size, air = false) {
  const s = Math.sqrt(size), far = camera.position.distanceTo(p), Q = fxCut() * (far > 900 ? 0.5 : 1), B = Q < 0.6 ? 1.25 : 1, n = Math.min(size, 7), fuel = air || size >= 3.5, x = p.x, y = p.y, z = p.z;
  flashLight(p, 22 * size, 30 + 24 * s, 0.2 + 0.09 * s);
  FIRE.add(x, y + 0.6 * s, z, 0, 0, 0, 0.07, 5 * s, 3 * s, 0xfff4d8, 0xffb050, 0.9, 0); FIRE.add(x, y + 0.8 * s, z, 0, 1, 0, 0.3 + 0.1 * s, 5 * s, 8 * s, 0xff8a30, 0x7a2004, 0.3, 0);   // the flash and its glow
  if (!air) for (let i = 0, k = Math.round((fuel ? 4 + 0.8 * n : 5 + 1.4 * n) * Math.max(0.5, Q)); i < k; i++) {   // jets of earth: they shoot up, lean out and fall back
      const a = rand(0, 6.28), l = rand(0.12, 0.6), v = rand(15, 27) * s, hx = Math.cos(a) * l * v, hz = Math.sin(a) * l * v, m = 8; for (let j = 0; j < m; j++) { const f = (1 - j * 0.085) * rand(0.9, 1.08); flame(x, y + 0.2, z, hx * f + rand(-0.9, 0.9) * s, v * f, hz * f + rand(-0.9, 0.9) * s, rand(0.8, 1.2) * (1 + j * 0.09) * (0.7 + s * 0.25), (0.4 + j * 0.18) * s * rand(0.7, 1.3), (0.9 + j * 0.5) * s * rand(0.7, 1.3), 0, 0, rand(0.2, 0.32), 1, 0.08, 1.1, 11); }
    }
  for (let i = 0, k = (fuel ? 15 + 5 * n : 10 + 4 * n) * Math.max(0.45, Q); i < k; i++) {   // the fireball: it bursts out, boils up and cools into black soot by itself
    const a = rand(0, 6.28), u = air ? rand(-1, 1) : rand(-0.05, 1), h = Math.sqrt(1 - u * u), sp = rand(3, 15) * s, r = 0.5 * s;
    flame(x + Math.cos(a) * h * r, y + (0.5 + u * 0.5) * s, z + Math.sin(a) * h * r, Math.cos(a) * h * sp, u * sp + 2 * s, Math.sin(a) * h * sp, rand(0.8, 1.9) * (0.7 + s * (fuel ? 0.42 : 0.25)), rand(1, 1.8) * s * B, rand(3, 5.2) * s * B, 1, 0, rand(0.09, 0.17), 1, 0.12, 4.2, fuel ? -4 : -2);
  }
  for (let i = 0, k = Math.round((4 + 1.5 * n) * Q); i < k; i++) {   // tongues of flame shot out of it
    const v = _v1.set(rand(-1, 1), air ? rand(-0.8, 1) : rand(0.15, 1.1), rand(-1, 1)).normalize().multiplyScalar(rand(20, 34) * s);
    for (let j = 0; j < 4; j++) { const f = 1 - j * 0.2; flame(x, y + 0.5, z, v.x * f, v.y * f, v.z * f, rand(0.3, 0.55) * (0.8 + s * 0.2), (0.5 + j * 0.2) * s, (0.9 + j * 0.5) * s, 0.95, 0, 0.14, 1, 0, 4.5, 2); }
  }
  for (let i = 0; i < 18 * n * Q; i++) {   // sparks and burning bits
    const v = _v1.set(rand(-1, 1), rand(0.1, 1.3), rand(-1, 1)).normalize().multiplyScalar(rand(12, 42) * s);
    FIRE.add(x, y + 0.3, z, v.x, v.y, v.z, rand(0.4, 1.7), 0.2, 0.07, 0xffe2a0, 0xff5a08, 1, 0.3, 0.9, 9.8);
  }
  for (let i = 0; i < (fuel ? 6 : 4) * n * Q; i++) {   // what is left hanging in the air: thin, dark, and only after the flame
    const a = rand(0, 6.28), r = rand(0, 1.2) * s; SMOKE.add(x + Math.cos(a) * r, y + rand(0.5, 2.5) * s, z + Math.sin(a) * r, rand(-1, 1) + 0.6, rand(1.5, 4) * s, rand(-1, 1), rand(3, 6.5) * (0.6 + s * 0.25), 1.2 * s, rand(5, 8) * s, 0x241f1b, 0x6e6558, fuel ? 0.5 : 0.36, 0, 0.8, -0.2);
  }
  if (!air) {
    for (let i = 0; i < 9 * n * Q; i++) {   // the dust runs out along the ground
      const a = rand(0, 6.28), sp = rand(9, 24) * s; SMOKE.add(x, y + 0.3, z, Math.cos(a) * sp, rand(0, 1.2), Math.sin(a) * sp, rand(1.2, 3), 0.9 * s * B, 4.2 * s * B, 0x8f7a5c, 0xc0ae8e, 0.6, 0, 2.6, 0);
    }
    scorch(p, 1.2 * s);
  }
  if (!air || size > 2) { const i0 = DEB.i, k = Math.round((air ? 3 : 8) * n); debris(p, k, 10 * s, Math.min(2, 0.6 + s * 0.3)); if (far < 700) for (let i = 0; i < Math.min(k, fuel ? 7 : 3); i++) DEB.list[(i0 + i) % DEB.n].hot = rand(0.8, 2.2); }   // some of the pieces burn as they fly
  blastWave(p, size);   // the noise and the shaking come with the wave (shock.js)
}
// small bursts where bullets land
function impactFx(p, kind, n) {
  if (kind === 'ground') { for (let i = 0; i < 6; i++) SMOKE.add(p.x, p.y, p.z, rand(-1, 1) + n.x * 2, rand(1, 3.5), rand(-1, 1) + n.z * 2, rand(0.5, 1.3), 0.15, 0.9, 0xa08a6a, 0xbfae92, 0.8, 0, 2, 3); }
  else if (kind === 'metal') { for (let i = 0; i < 7; i++) FIRE.add(p.x, p.y, p.z, rand(-4, 4) + n.x * 4, rand(0, 5), rand(-4, 4) + n.z * 4, rand(0.1, 0.35), 0.12, 0.04, 0xfff0b0, 0xff8a20, 1, 0, 1, 9.8); SND.ric(p); }
  else if (kind === 'flesh') { for (let i = 0; i < 5; i++) SMOKE.add(p.x, p.y, p.z, rand(-1, 1), rand(-0.5, 1), rand(-1, 1), rand(0.2, 0.5), 0.1, 0.45, 0x6a0d0a, 0x4a0a08, 0.9, 0, 3, 4); SND.hit(p); }
  else { for (let i = 0; i < 6; i++) SMOKE.add(p.x, p.y, p.z, rand(-1, 1) + n.x * 2, rand(-0.5, 1.5), rand(-1, 1) + n.z * 2, rand(0.5, 1.2), 0.15, 0.8, 0xcdb898, 0xd8c8ac, 0.8, 0, 2, 2); }
}
// big: true a rocket out of its tube (the flame goes backwards too), 2 a cannon
function muzzleFx(p, dir, big = false) {
  const x = p.x, y = p.y, z = p.z, X = dir.x, Y = dir.y, Z = dir.z;
  if (!big) {
    const l = rand(0.8, 1.3); for (let i = 0; i < 4; i++) FIRE.add(x + X * 0.11 * i * l, y + Y * 0.11 * i * l, z + Z * 0.11 * i * l, X * 3, Y * 3, Z * 3, 0.045, 0.34 - i * 0.06, 0.14, 0xfff1c0, 0xff8a28, 1, 0);
    SMOKE.add(x, y, z, X * 2 + rand(-0.3, 0.3), 0.6, Z * 2 + rand(-0.3, 0.3), 0.8, 0.2, 1.2, 0xb9b2a5, 0xd0c8ba, 0.2, 0, 1.5, -0.2); return;
  }
  const gun = big === 2, k = gun ? 1 : 0.5, Q = Math.max(0.5, fxCut()), sd = Math.hypot(X, Z) || 1, rx = Z / sd, rz = -X / sd, g = Math.max(heightAt(x, z), waterAt(x, z)), low = y - g < 5;
  FIRE.add(x + X * 0.4, y + Y * 0.4, z + Z * 0.4, X * 4, Y * 4, Z * 4, 0.08, 3.4 * k, 1.6 * k, 0xfffae0, 0xffa040, 1, 0); FIRE.add(x + X * k, y + Y * k, z + Z * k, 0, 0, 0, 0.16, 5 * k, 6.5 * k, 0xff9038, 0x701c02, 0.45, 0);
  const jet = (a, b, c, n, v0, v1, w, s0, s1, life) => { for (let i = 0; i < n * Q; i++) { const v = lerp(v0, v1, i / n), q = w * v; flame(x + a * 0.2, y + b * 0.2, z + c * 0.2, a * v + rand(-q, q), b * v + rand(-q, q), c * v + rand(-q, q), life * rand(0.75, 1.25), s0, lerp(s1, s1 * 0.55, i / n), 1, 0, rand(0.3, 0.42), 1, 0, 9, -0.5); } };
  if (gun) { jet(X, Y, Z, 22, 1, 52, 0.07, 0.7, 2.4, 0.34); for (const s of [-1, 1]) jet(rx * s * 0.85 - X * 0.3, 0.05, rz * s * 0.85 - Z * 0.3, 6, 6, 26, 0.12, 0.35, 1.3, 0.2); }   // the long tongue and the two side jets of the muzzle brake
  else { jet(X, Y, Z, 4, 4, 14, 0.1, 0.2, 0.7, 0.14); jet(-X, -Y, -Z, 9, 10, 40, 0.12, 0.3, 1.5, 0.22); }
  for (let i = 0; i < (gun ? 9 : 6) * Q; i++) { const v = rand(3, 16) * (gun || i % 2 ? 1 : -1) * k; SMOKE.add(x, y, z, X * v + rand(-1, 1), Y * v + rand(0, 0.8), Z * v + rand(-1, 1), rand(0.9, 2.2), 0.4 * k, rand(2, 3.4) * k, 0x9d968a, 0xcfc8bb, 0.42, 0, 3, -0.25); }
  if (low) for (let i = 0; i < (gun ? 16 : 8) * Q; i++) { const a = rand(0, 6.28), v = rand(4, 13) * k; SMOKE.add(x + X * 1.5, g + 0.25, z + Z * 1.5, Math.cos(a) * v + X * 4, rand(0, 0.8), Math.sin(a) * v + Z * 4, rand(0.9, 2), 0.5, 2.8, 0xb8a585, 0xc8b89c, 0.42, 0, 3, 0); }   // the blast lifts dust off the ground
}
// ---- the flash of an aircraft's gun ----
// It sits on the muzzle itself: loose particles tear off a barrel that flies at 200 m/s and hang in the air by themselves.
const GFL = { L: [], tex: null, geo: null, mats: null };
function airFlash(u, k) {
  const at = u.m && u.m.muz; if (!at || camera.position.distanceToSquared(u.pos) > 1.5e6) return; let F = u.afl;
  if (!F) {
    if (!GFL.tex) {
      GFL.tex = [0, 1].map(q => { const t = canvasTex(64, 128, (c, w, h) => { c.globalCompositeOperation = 'lighter'; const blob = (x, y, r, a, s) => { const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(255,236,170,${a})`); g.addColorStop(0.35, `rgba(255,170,60,${a * 0.6})`); g.addColorStop(1, 'rgba(255,110,20,0)'); c.save(); c.translate(x, y); c.scale(1, s); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); };
        blob(32, 104, 22, 1, 1); blob(32, 88, 17, 0.9, 1.7); for (let i = 0; i < 9; i++) blob(32 + rand(-7, 7), 100 - i * 9, 15 - i * 1.1, 0.5, 1.4); }); t.encoding = THREE.LinearEncoding; return t; });
      GFL.geo = new THREE.PlaneGeometry(1, 1); GFL.geo.rotateX(-Math.PI / 2); GFL.geo.translate(0, 0, -0.32);   // the root of the tongue is on the muzzle, its end points forward
      const o = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }; GFL.mats = GFL.tex.map(map => new THREE.MeshBasicMaterial({ map, color: 0xffa050, opacity: 0.75, ...o })); GFL.glow = new THREE.SpriteMaterial({ map: puffTex, color: 0xff9038, opacity: 0.35, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    }
    F = u.afl = { g: new THREE.Group(), t: 0, k }; F.p = [0, 1, 2].map(i => { const m = new THREE.Mesh(GFL.geo, GFL.mats[0]); m.rotation.z = i * Math.PI / 3; F.g.add(m); return m; }); F.s = new THREE.Sprite(GFL.glow); F.g.add(F.s); F.g.traverse(o => { o.castShadow = false; o.renderOrder = 3; o.userData.keep = true; }); at.add(F.g);
  }
  F.k = k; F.t = 0.075; if (!GFL.L.includes(F)) GFL.L.push(F);
}
function updateAirFlash(dt) {
  for (let i = GFL.L.length - 1; i >= 0; i--) { const F = GFL.L[i]; F.t -= dt; F.g.visible = F.t > 0; for (const p of F.p) p.visible = F.g.visible; if (F.t <= 0) { GFL.L.splice(i, 1); continue; } const m = GFL.mats[Math.random() * 2 | 0], l = F.k * rand(0.75, 1.25), w = F.k * rand(0.5, 0.72); F.g.rotation.z = rand(0, 6.28); for (const p of F.p) { p.material = m; p.scale.set(w, 1, l); } F.s.scale.setScalar(F.k * rand(0.55, 0.8)); }
}
// a lasting fire on a wreck: flames and a tall column of black smoke
const FIRES = [];
function addFire(obj, off, size, dur) { FIRES.push({ obj, off: off.clone(), size, t: dur }); }
function updateFires(dt) {
  for (let i = FIRES.length - 1; i >= 0; i--) {
    const f = FIRES[i]; f.t -= dt; if (f.t <= 0) { FIRES.splice(i, 1); continue; }
    const p = _v1.copy(f.off); if (f.obj) f.obj.localToWorld(p);
    let mx = 0, my = 0, mz = 0; if (f.obj && dt > 0) { if (f.lp) { const q = 0.97 / dt; mx = (p.x - f.lp.x) * q; my = (p.y - f.lp.y) * q; mz = (p.z - f.lp.z) * q; if (mx * mx + my * my + mz * mz > 1e6) mx = my = mz = 0; } else f.lp = V3(); f.lp.copy(p); }   // the flames fly on with a burning aircraft
    if (camera.position.distanceToSquared(p) > 1500 * 1500) continue;
    const k = Math.min(1, f.t / 10);
    if (Math.random() < dt * 24 * k) flame(p.x + rand(-0.6, 0.6) * f.size, p.y + 0.1, p.z + rand(-0.6, 0.6) * f.size, mx + rand(-0.4, 0.4) + 0.3, my + rand(1.6, 3.4), mz + rand(-0.4, 0.4), rand(0.5, 1.1), 0.9 * f.size, 1.3 * f.size, rand(0.75, 1), 0.12, 0.1, 0.95, 0.05, 0.8, -1.6);
    if (Math.random() < dt * 5 * k) FIRE.add(p.x, p.y + 0.5, p.z, rand(-1, 1), rand(2, 6), rand(-1, 1), rand(0.6, 1.6), 0.1, 0.04, 0xffc060, 0xff4a08, 1, 0.2, 0.6, -0.5);
    if (Math.random() < dt * 9) SMOKE.add(p.x, p.y + 1, p.z, rand(-0.5, 0.5) + 1.2, rand(2, 3.5), rand(-0.5, 0.5) + 0.6, rand(6, 12), 1.2 * f.size, 9 * f.size, 0x1d1a17, 0x5b564e, 0.75 * k, 0, 0.2, -0.05);
  }
}

// ======================= TRACERS =======================
const TRC = { list: [], max: 300 };
{
  const g = new THREE.BufferGeometry(); TRC.pos = new THREE.BufferAttribute(new Float32Array(TRC.max * 6), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', TRC.pos);
  TRC.lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  TRC.lines.frustumCulled = false; scene.add(TRC.lines);
}
function tracer(from, to, speed = 700, col) {
  const d = _v1.copy(to).sub(from), L = d.length(); if (L < 2) return;
  TRC.list.push({ p: from.clone(), v: d.multiplyScalar(speed / L).clone(), t: L / speed, len: Math.min(14, L * 0.3) });
  if (TRC.list.length > TRC.max) TRC.list.shift();
}
function bulTracer(b) { TRC.list.push({ b, p: b.p.clone(), v: b.v.clone(), t: 9, len: 14 }); if (TRC.list.length > TRC.max) TRC.list.shift(); }   // the light of a flying bullet
function updateTracers(dt) {
  const A = TRC.pos.array; let n = 0;
  for (let i = TRC.list.length - 1; i >= 0; i--) {
    const t = TRC.list[i]; t.t -= dt; if (t.t <= 0) { TRC.list.splice(i, 1); continue; }
    if (t.b) { if (t.b.dead) { TRC.list.splice(i, 1); continue; } t.p.copy(t.b.p); t.v.copy(t.b.v); t.len = Math.min(14, t.b.s * 0.7); } else t.p.addScaledVector(t.v, dt);
    const s = t.len / t.v.length();
    A[n * 6] = t.p.x; A[n * 6 + 1] = t.p.y; A[n * 6 + 2] = t.p.z; A[n * 6 + 3] = t.p.x - t.v.x * s; A[n * 6 + 4] = t.p.y - t.v.y * s; A[n * 6 + 5] = t.p.z - t.v.z * s;
    FIRE.add(t.p.x, t.p.y, t.p.z, 0, 0, 0, 0.03, 0.25, 0.2, 0xffd090, 0xff8a40, 0.8, 0.5);
    n++;
  }
  TRC.lines.geometry.setDrawRange(0, n * 2); TRC.pos.needsUpdate = true;
}
function updateFx(dt) {
  FIRE.update(dt); BOOM.update(dt); SMOKE.update(dt); updateDebris(dt); updateAirFlash(dt); updateFires(dt); updateTracers(dt); updateWrecks(dt);
  for (const f of FLASHES) { if (f.t > 0) { f.t -= dt; f.l.intensity = f.i0 * Math.max(0, f.t / f.dur); } else f.l.intensity = 0; }
}

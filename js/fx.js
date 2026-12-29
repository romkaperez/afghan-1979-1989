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
puffTex.encoding = smokeTex.encoding = THREE.LinearEncoding;
class PSys {
  constructor(max, map, additive) {
    this.max = max; this.n = 0;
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
      fragmentShader: `uniform sampler2D map; uniform vec3 fogC; varying vec4 vC; varying float vF;
        void main(){ vec4 t = texture2D(map, gl_PointCoord); vec3 c = vC.rgb * t.rgb; ${additive ? 'gl_FragColor = vec4(c * (1.0 - vF), vC.a * t.a * (1.0 - vF));' : 'gl_FragColor = vec4(mix(c, fogC, vF), vC.a * t.a);'} }`,
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = additive ? 3 : 2; scene.add(this.pts);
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
      C[w * 4 + 3] = (d.a0[w] + (d.a1[w] - d.a0[w]) * t) * Math.min(1, l * 12);
      w++;
    }
    this.n = w;
    this.pts.geometry.setDrawRange(0, w);
    if (!w) return;   // nothing to send to the card, and otherwise only the living ones
    this.pos.updateRange.count = w * 3; this.col.updateRange.count = w * 4; this.siz.updateRange.count = w;
    this.pos.needsUpdate = this.col.needsUpdate = this.siz.needsUpdate = true;
  }
}
const FIRE = new PSys(4000, puffTex, true), SMOKE = new PSys(5000, smokeTex, false);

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
    d.p.copy(p); d.v.set(rand(-1, 1), rand(0.4, 1.4), rand(-1, 1)).multiplyScalar(speed * rand(0.4, 1)); d.r.set(rand(-9, 9), rand(-9, 9), rand(-9, 9)); d.s = size * rand(0.5, 2.2); d.t = rand(3, 6);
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
  const s = Math.sqrt(size), Q = fxCut(), B = Q < 0.6 ? 1.2 : 1;
  flashLight(p, 40 * size, 25 + 20 * s, 0.15 + 0.05 * s);
  for (let i = 0; i < 18 * size * Math.max(0.5, Q); i++) {   // fireball
    const a = rand(0, 6.28), u = rand(-0.2, 1), sp = rand(2, 9) * s;
    FIRE.add(p.x, p.y + 0.5, p.z, Math.cos(a) * sp * (1 - u * u) ** 0.5, u * sp + 2, Math.sin(a) * sp * (1 - u * u) ** 0.5, rand(0.25, 0.7) * (0.7 + s * 0.2), 1.5 * s, 4.5 * s, 0xfff2b0, 0xc2400c, 1, 0, 3.5, -1.5);
  }
  for (let i = 0; i < 26 * size * Q; i++) {   // sparks and burning bits
    const v = _v1.set(rand(-1, 1), rand(0.2, 1.3), rand(-1, 1)).normalize().multiplyScalar(rand(8, 30) * s);
    FIRE.add(p.x, p.y + 0.3, p.z, v.x, v.y, v.z, rand(0.4, 1.4), 0.25, 0.1, 0xffd27a, 0xff6a10, 1, 0.2, 0.6, 9.8);
  }
  for (let i = 0; i < 22 * size * Q; i++) {   // the column of dark smoke and dust
    const a = rand(0, 6.28), r = rand(0, 1.5) * s;
    SMOKE.add(p.x + Math.cos(a) * r, p.y + rand(0, 2) * s, p.z + Math.sin(a) * r, rand(-1.5, 1.5), rand(1, 5) * s, rand(-1.5, 1.5), rand(3, 9) * (0.6 + s * 0.25), 2 * s * B, rand(7, 12) * s, air ? 0x2a2622 : 0x3a3129, 0x8a7d6a, 0.85, 0, 0.9, -0.15);
  }
  if (!air) {
    for (let i = 0; i < 16 * size * Q; i++) {   // the ring of dust pushed out along the ground
      const a = rand(0, 6.28), sp = rand(6, 16) * s;
      SMOKE.add(p.x, p.y + 0.4, p.z, Math.cos(a) * sp, rand(0, 1.5), Math.sin(a) * sp, rand(2, 5), 1.5 * s * B, 6 * s * B, 0xb09a7a, 0xc8b89c, 0.7, 0, 1.6, 0);
    }
    debris(p, Math.round(8 * size), 9 * s, Math.min(2, 0.6 + s * 0.3));
    scorch(p, 1.2 * s);
  }
  blastWave(p, size);   // the noise and the shaking come with the wave (shock.js)
}
// small bursts where bullets land
function impactFx(p, kind, n) {
  if (kind === 'ground') { for (let i = 0; i < 6; i++) SMOKE.add(p.x, p.y, p.z, rand(-1, 1) + n.x * 2, rand(1, 3.5), rand(-1, 1) + n.z * 2, rand(0.5, 1.3), 0.15, 0.9, 0xa08a6a, 0xbfae92, 0.8, 0, 2, 3); }
  else if (kind === 'metal') { for (let i = 0; i < 7; i++) FIRE.add(p.x, p.y, p.z, rand(-4, 4) + n.x * 4, rand(0, 5), rand(-4, 4) + n.z * 4, rand(0.1, 0.35), 0.12, 0.04, 0xfff0b0, 0xff8a20, 1, 0, 1, 9.8); SND.ric(p); }
  else if (kind === 'flesh') { for (let i = 0; i < 5; i++) SMOKE.add(p.x, p.y, p.z, rand(-1, 1), rand(-0.5, 1), rand(-1, 1), rand(0.2, 0.5), 0.1, 0.45, 0x6a0d0a, 0x4a0a08, 0.9, 0, 3, 4); SND.hit(p); }
  else { for (let i = 0; i < 6; i++) SMOKE.add(p.x, p.y, p.z, rand(-1, 1) + n.x * 2, rand(-0.5, 1.5), rand(-1, 1) + n.z * 2, rand(0.5, 1.2), 0.15, 0.8, 0xcdb898, 0xd8c8ac, 0.8, 0, 2, 2); }
}
function muzzleFx(p, dir, big = false) {
  const s = big ? 3 : 1;
  for (let i = 0; i < 3; i++) FIRE.add(p.x + dir.x * 0.1 * i * s, p.y + dir.y * 0.1 * i * s, p.z + dir.z * 0.1 * i * s, dir.x * 3, dir.y * 3, dir.z * 3, 0.05, 0.35 * s, 0.15 * s, 0xfff1c0, 0xff9a30, 1, 0);
  SMOKE.add(p.x, p.y, p.z, dir.x * 2 + rand(-0.3, 0.3), 0.6, dir.z * 2 + rand(-0.3, 0.3), big ? 3 : 0.8, 0.2 * s, 1.2 * s, 0xb9b2a5, 0xd0c8ba, big ? 0.6 : 0.25, 0, 1.5, -0.2);
  if (big) for (let i = 0; i < 20; i++) SMOKE.add(p.x, p.y - 1, p.z, rand(-4, 4), rand(0, 1), rand(-4, 4), rand(1.5, 3), 1, 4, 0xb8a585, 0xc8b89c, 0.6, 0, 1.5, 0);   // the blast lifts dust off the ground
}
// a lasting fire on a wreck: flames and a tall column of black smoke
const FIRES = [];
function addFire(obj, off, size, dur) { FIRES.push({ obj, off: off.clone(), size, t: dur }); }
function updateFires(dt) {
  for (let i = FIRES.length - 1; i >= 0; i--) {
    const f = FIRES[i]; f.t -= dt; if (f.t <= 0) { FIRES.splice(i, 1); continue; }
    const p = _v1.copy(f.off); if (f.obj) f.obj.localToWorld(p);
    if (camera.position.distanceToSquared(p) > 1500 * 1500) continue;
    const k = Math.min(1, f.t / 10);
    if (Math.random() < dt * 30 * k) FIRE.add(p.x + rand(-0.6, 0.6) * f.size, p.y, p.z + rand(-0.6, 0.6) * f.size, rand(-0.3, 0.3), rand(1.5, 3), rand(-0.3, 0.3), rand(0.4, 0.9), 0.8 * f.size, 0.3 * f.size, 0xffd080, 0xd03a08, 0.9, 0, 1, -1);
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
  FIRE.update(dt); SMOKE.update(dt); updateDebris(dt); updateFires(dt); updateTracers(dt); updateWrecks(dt);
  for (const f of FLASHES) { if (f.t > 0) { f.t -= dt; f.l.intensity = f.i0 * Math.max(0, f.t / f.dur); } else f.l.intensity = 0; }
}

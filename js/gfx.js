'use strict';
// ======================= EXTRA GRAPHICS =======================
// grass tufts around the camera and a final colour pass (grading, sharpen, vignette, grain)

// ---- grass: instanced crossed cards, re-scattered around the camera as it moves ----
const GRASS = { mesh: null, cx: 1e9, cz: 1e9, R: 60, cell: 1.9, max: 0, dens: 0, time: { value: 0 } };
function grassTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d');
  for (let i = 0; i < 14; i++) {
    const bx = 6 + Math.random() * 52, w = 2 + Math.random() * 3, h = 60 + Math.random() * 66, lean = (Math.random() - 0.5) * 26, g = 150 + Math.random() * 105;
    x.fillStyle = `rgb(${g | 0},${g | 0},${g | 0})`;
    x.beginPath(); x.moveTo(bx - w, 128); x.quadraticCurveTo(bx + lean * 0.3, 128 - h * 0.6, bx + lean, 128 - h); x.quadraticCurveTo(bx + lean * 0.3 + w * 0.4, 128 - h * 0.6, bx + w, 128); x.fill();
  }
  return new THREE.CanvasTexture(c);
}
function initGrass() {
  if (GRASS.mesh) { WORLD.group.remove(GRASS.mesh); GRASS.mesh.geometry.dispose(); GRASS.mesh = null; }
  const T = { green: [0x8aa84c, 0.6], desert: [0xc4ad74, 0.18], snow: [0xa8a67a, 0.08], mountain: [0xaea660, 0.45], valley: [0x7fa648, 0.8], winter: [0xa8a890, 0.015], oasis: [0x9aa850, 0.32], forest: [0x6f9a3e, 0.95], trench: [0xa49a58, 0.75] }, tint = (T[MAP.look] || T[MAP.biome] || [0x8f8a4c, 0.4]).slice();
  if ((MAP.base || MAP.id) === 'town') tint[1] = 0.55;
  GRASS.base = tint[1]; if (CFG.gfx === 'low') return;
  GRASS.R = CFG.gfx === 'high' ? 60 : 46;
  GRASS.dens = tint[1] * (CFG.gfx === 'high' ? 1.3 : 1);
  // three crossed cards, darker at the root
  const geos = [];
  for (let i = 0; i < 3; i++) { const g = new THREE.PlaneGeometry(1, 0.6, 1, 2); g.translate(0, 0.3, 0); g.rotateY(i * Math.PI / 3); geos.push(g); }
  const geo = THREE.BufferGeometryUtils.mergeBufferGeometries(geos), p = geo.attributes.position, col = new Float32Array(p.count * 3), nor = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) { const k = 0.8 + p.getY(i) / 0.6 * 0.5; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k; nor.setXYZ(i, 0, 1, 0); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.MeshStandardMaterial({ map: grassTexture(), color: tint[0], vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 });
  mat.color.setHex(0xffffff); GRASS.cA = new THREE.Color(tint[0]).convertSRGBToLinear(); GRASS.cB = new THREE.Color(0xc9b57c).convertSRGBToLinear().lerp(GRASS.cA, 0.3);
  mat.onBeforeCompile = sh => {
    sh.uniforms.gTime = GRASS.time;
    sh.vertexShader = 'uniform float gTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec4 gw = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float sway = sin(gTime * 1.9 + gw.x * 0.21 + gw.z * 0.17) * 0.6 + sin(gTime * 3.7 + gw.x * 0.7) * 0.25;
        transformed.x += sway * 0.13 * position.y * position.y * 2.5; transformed.z += sway * 0.07 * position.y * position.y * 2.5;
      #endif`);
  };
  const n = Math.ceil((GRASS.R * 2 / GRASS.cell) ** 2 * 1.6);
  GRASS.max = n; GRASS.mesh = new THREE.InstancedMesh(geo, mat, n); GRASS.mesh.setColorAt(0, GRASS.cA); GRASS.mesh.count = 0;   // r128 sizes the colour buffer by count
  GRASS.mesh.frustumCulled = false; GRASS.mesh.receiveShadow = true; GRASS.mesh.castShadow = false;
  WORLD.group.add(GRASS.mesh); GRASS.cx = GRASS.cz = 1e9;
}
const _gd = new THREE.Object3D(), _gn = V3(), _gc = new THREE.Color();
const ghash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function scatterGrass(px, pz) {
  const G = GRASS, m = G.mesh, c = G.cell, R = G.R; let k = 0;
  const x0 = Math.floor((px - R) / c), x1 = Math.floor((px + R) / c), z0 = Math.floor((pz - R) / c), z1 = Math.floor((pz + R) / c);
  const A = MAP.airfield, nf = !inField(px, pz, R + 5);
  for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
    for (let j = 0; j < 2; j++) {
      if (k >= G.max) break;
      const r1 = ghash(ix * 2 + j, iz), r2 = ghash(iz * 3 + j, ix + 77), r3 = ghash(ix + 911, iz * 5 + j);
      const x = (ix + r1) * c, z = (iz + r2) * c, d = Math.hypot(x - px, z - pz); if (d > R) continue;
      const patch = noise2(x * 0.045, z * 0.045) * 0.5 + 0.5 + (noise2(x * 0.2, z * 0.2)) * 0.2;
      if (r3 > G.dens * smooth(0.25, 0.6, patch) * 1.4) continue;
      if (Math.abs(x - roadX(z)) < 4.5) continue;
      if (A && Math.abs(x - A.x - 50) < 30 && Math.abs(z - A.z) < A.len / 2) continue;
      if (!nf && aeroAt(x, z, 1)) continue;
      const bl = bldNear(x, z); if (bl.length && bl.some(b => x > b.x0 - 0.3 && x < b.x1 + 0.3 && z > b.z0 - 0.3 && z < b.z1 + 0.3)) continue;
      const h = heightAt(x, z); if (normalAt(x, z, _gn).y < 0.8 || waterAt(x, z) > h - 0.15) continue;
      const s = (0.55 + r3 * 0.55) * smooth(R, R * 0.72, d);
      _gd.position.set(x, h - 0.03, z); _gd.rotation.set(0, r1 * 6.28, 0); _gd.scale.set(s * (0.9 + r2 * 0.6), s * (0.55 + r1 * 0.6), s); _gd.updateMatrix();
      _gc.copy(G.cA).lerp(G.cB, clamp(patch * 0.8 + r2 * 0.4 - 0.2, 0, 1)); m.setColorAt(k, _gc);
      m.setMatrixAt(k++, _gd.matrix);
    }
  }
  m.count = k; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
}
function updateGrass(dt, p) {
  GRASS.time.value += dt;
  if (!GRASS.mesh || !p) return;
  if (Math.hypot(p.x - GRASS.cx, p.z - GRASS.cz) < 7) return;
  GRASS.cx = p.x; GRASS.cz = p.z; scatterGrass(p.x, p.z);
}

// ---- the final colour pass ----
const POST = { rt: null, on: false, size: new THREE.Vector2(), scene: new THREE.Scene(), cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
POST.mat = new THREE.ShaderMaterial({
  uniforms: { tD: { value: null }, tB: { value: null }, bloom: { value: 0.9 }, res: { value: new THREE.Vector2(1, 1) }, t: { value: 0 }, vig: { value: 0.9 }, mono: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `uniform sampler2D tD, tB; uniform float bloom; uniform vec2 res; uniform float t, vig, mono; varying vec2 vUv;
    void main(){
      vec2 px = 1.0 / res;
      vec3 c = texture2D(tD, vUv).rgb;
      vec3 b = (texture2D(tD, vUv + vec2(px.x, 0.0)).rgb + texture2D(tD, vUv - vec2(px.x, 0.0)).rgb + texture2D(tD, vUv + vec2(0.0, px.y)).rgb + texture2D(tD, vUv - vec2(0.0, px.y)).rgb) * 0.25;
      c += (c - b) * 0.4;                                        // a touch of sharpening
      c += texture2D(tB, vUv).rgb * bloom;                       // glow round bright things
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l), c, 1.14);                                 // richer colour
      c = (c - 0.5) * 1.07 + 0.5;                                // contrast
      c *= mix(vec3(0.95, 0.99, 1.05), vec3(1.05, 1.0, 0.93), smoothstep(0.15, 0.85, l));   // cool shadows, warm light
      vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * vig;            // vignette
      float n = fract(sin(dot(vUv * res + t * 61.0, vec2(12.9898, 78.233))) * 43758.5453);
      c += (n - 0.5) * 0.022;                                    // film grain
      if (mono > 0.5) { float g = dot(c, vec3(0.3, 0.59, 0.11)); g = (g - 0.5) * 1.35 + 0.5; g *= 0.9 + 0.1 * sin(vUv.y * res.y * 1.6); g += (n - 0.5) * 0.12; c = vec3(g * 0.92, g, g * 0.95); }   // the missile's thermal camera
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
  depthTest: false, depthWrite: false
});
POST.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), POST.mat); POST.quad.frustumCulled = false; POST.scene.add(POST.quad);
function postSetup() {
  POST.on = CFG.gfx !== 'low';
  if (!POST.on) return;
  renderer.getDrawingBufferSize(POST.size);
  const w = POST.size.x, h = POST.size.y;
  if (!POST.rt) {
    const opt = { format: THREE.RGBAFormat, encoding: THREE.sRGBEncoding, stencilBuffer: true };   // with a stencil the depth is 24 bits, without it only 16: far ridges showed through each other
    POST.rt = renderer.capabilities.isWebGL2 && THREE.WebGLMultisampleRenderTarget ? new THREE.WebGLMultisampleRenderTarget(w, h, opt) : new THREE.WebGLRenderTarget(w, h, opt);
    if (POST.rt.isWebGLMultisampleRenderTarget) POST.rt.samples = 4;
    POST.rt.texture.encoding = THREE.sRGBEncoding;
  } else POST.rt.setSize(w, h);
  POST.mat.uniforms.res.value.set(w, h); bloomSetup(w, h);
}
let shadowN = 0;
function renderFrame(dt) {
  if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = (shadowN++ & 1) === 0 || CFG.gfx === 'high' && SPD.fps > 50;   // on mid (and on high when the computer is slow) the shadows are redrawn every other frame
  if (!POST.on) { renderer.render(scene, camera); return; }
  renderer.getDrawingBufferSize(_v2p);
  if (_v2p.x !== POST.size.x || _v2p.y !== POST.size.y) postSetup();
  renderer.setRenderTarget(POST.rt); renderer.render(scene, camera);
  bloomPass(POST.rt.texture); POST.mat.uniforms.tB.value = BLOOM.a.texture; renderer.setRenderTarget(null);
  POST.mat.uniforms.tD.value = POST.rt.texture; POST.mat.uniforms.t.value = (POST.mat.uniforms.t.value + dt) % 100;
  renderer.render(POST.scene, POST.cam);
}
const _v2p = new THREE.Vector2();

// ---- bloom: bright things glow (fire, flashes, the sun) ----
const BLOOM = { a: null, b: null };
const quadMat = (frag, uniforms) => new THREE.ShaderMaterial({ uniforms, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: frag, depthTest: false, depthWrite: false });
BLOOM.bright = quadMat(`uniform sampler2D tD; varying vec2 vUv;
  void main(){ vec3 c = texture2D(tD, vUv).rgb; float l = dot(c, vec3(0.299, 0.587, 0.114)); gl_FragColor = vec4(c * smoothstep(0.8, 1.0, max(l, max(c.r, c.g) * 0.92)) * 1.4, 1.0); }`, { tD: { value: null } });
BLOOM.blur = quadMat(`uniform sampler2D tD; uniform vec2 dir; varying vec2 vUv;
  void main(){ vec3 s = texture2D(tD, vUv).rgb * 0.227;
    s += (texture2D(tD, vUv + dir * 1.38).rgb + texture2D(tD, vUv - dir * 1.38).rgb) * 0.316;
    s += (texture2D(tD, vUv + dir * 3.23).rgb + texture2D(tD, vUv - dir * 3.23).rgb) * 0.07; gl_FragColor = vec4(s, 1.0); }`, { tD: { value: null }, dir: { value: new THREE.Vector2() } });
function bloomSetup(w, h) {
  const bw = Math.max(1, w >> 2), bh = Math.max(1, h >> 2), o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat };
  if (!BLOOM.a) { BLOOM.a = new THREE.WebGLRenderTarget(bw, bh, o); BLOOM.b = new THREE.WebGLRenderTarget(bw, bh, o); }
  else { BLOOM.a.setSize(bw, bh); BLOOM.b.setSize(bw, bh); }
  BLOOM.px = new THREE.Vector2(1 / bw, 1 / bh);
}
function quadPass(mat, target) { POST.quad.material = mat; renderer.setRenderTarget(target); renderer.render(POST.scene, POST.cam); }
function bloomPass(src) {
  BLOOM.bright.uniforms.tD.value = src; quadPass(BLOOM.bright, BLOOM.a);
  for (let i = 0; i < 2; i++) {
    BLOOM.blur.uniforms.tD.value = BLOOM.a.texture; BLOOM.blur.uniforms.dir.value.set(BLOOM.px.x * (1 + i), 0); quadPass(BLOOM.blur, BLOOM.b);
    BLOOM.blur.uniforms.tD.value = BLOOM.b.texture; BLOOM.blur.uniforms.dir.value.set(0, BLOOM.px.y * (1 + i)); quadPass(BLOOM.blur, BLOOM.a);
  }
  POST.quad.material = POST.mat;
}

// ---- explosions: a white-hot core, a shock wave racing out, and for the big bombs a mushroom cloud ----
const SHOCKS = [];
const shockMat = () => new THREE.ShaderMaterial({
  uniforms: { a: { value: 1 }, col: { value: new THREE.Color(1, 0.85, 0.6) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: 'varying vec3 vN, vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
  fragmentShader: 'uniform float a; uniform vec3 col; varying vec3 vN, vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.5); gl_FragColor = vec4(col * f * a, 1.0); }'
});
const coreMat = () => new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
const SPH = new THREE.SphereGeometry(1, 24, 14);
for (const m of [shockMat(), coreMat()]) { const o = new THREE.Mesh(SPH, m); o.visible = false; scene.add(o); }   // never seen: their shaders are made while loading and stay, not at the first explosion
function shockFx(p, size, air) {
  if (size < 1.2) return;
  let s = SHOCKS.find(q => !q.on);
  if (!s) { if (SHOCKS.length > 30) return; s = { wave: new THREE.Mesh(SPH, shockMat()), core: new THREE.Mesh(SPH, coreMat()) }; scene.add(s.wave, s.core); SHOCKS.push(s); }
  s.on = true; s.t = 0; s.size = size; s.R = 3 + size * 5 * (size > 10 ? 3 : 1); s.life = 0.35 + Math.sqrt(size) * 0.12; s.air = air;
  s.wave.position.copy(p); s.core.position.copy(p); s.core.visible = true; s.wave.visible = size < 4.5;   // a big charge has a real wave (shock.js)
  s.wave.scale.set(0.1, air ? 0.1 : 0.05, 0.1);
}
function updateShocks(dt) {
  for (const s of SHOCKS) {
    if (!s.on) continue;
    s.t += dt; const k = s.t / s.life;
    if (k >= 1) { s.on = false; s.wave.visible = s.core.visible = false; continue; }
    const r = s.R * (1 - (1 - k) ** 3);
    s.wave.scale.set(r, s.air ? r : r * 0.55, r); s.wave.material.uniforms.a.value = (1 - k) ** 1.5 * (s.size > 9 ? 1.3 : 0.16);
    const kc = Math.min(1, s.t / (0.25 + s.size * 0.02)), cr = Math.sqrt(s.size) * (s.size > 9 ? 1.3 + kc * 1.6 : 0.5 + kc * 0.7);
    s.core.scale.setScalar(cr); s.core.material.opacity = (1 - kc) ** 2 * 0.95; s.core.visible = kc < 1;
  }
}
// the mushroom: a stem of dust and smoke rising, then a cap spreading at the top, built up over several seconds
function megaCloud(at) {
  for (let k = 0; k < 36; k++) setTimeout(() => {
    const h = Math.min(k * 7, 210), cap = k > 10;
    for (let i = 0; i < 7; i++) {   // the stem
      const r = rand(0, 10 + k * 0.6), a = rand(0, 6.28);
      SMOKE.add(at.x + Math.cos(a) * r, at.y + rand(0, h * 0.8), at.z + Math.sin(a) * r, rand(-2, 2), rand(6, 16), rand(-2, 2), rand(12, 20), 30, rand(70, 110), 0x2c241d, 0x8e8170, 0.9, 0, 0.4, -0.2);
    }
    if (cap) for (let i = 0; i < 9; i++) {   // the cap
      const a = rand(0, 6.28), sp = rand(4, 14);
      SMOKE.add(at.x + Math.cos(a) * rand(0, 30), at.y + h + rand(-15, 15), at.z + Math.sin(a) * rand(0, 30), Math.cos(a) * sp, rand(0, 4), Math.sin(a) * sp, rand(16, 26), 50, rand(110, 160), 0x3a2e24, 0xa59a88, 0.85, 0, 0.25, -0.05);
    }
    if (k < 6) for (let i = 0; i < 6; i++) FIRE.add(at.x + rand(-15, 15), at.y + rand(0, 40) + k * 8, at.z + rand(-15, 15), rand(-4, 4), rand(10, 25), rand(-4, 4), rand(1, 2), 30, 60, 0xfff0b0, 0xd86a1c, 1, 0, 1, -2);
  }, k * 180);
  for (let i = 0; i < 160; i++) {   // the dust wall racing out along the ground
    const a = rand(0, 6.28), sp = rand(30, 75);
    SMOKE.add(at.x, at.y + 2, at.z, Math.cos(a) * sp, rand(0, 4), Math.sin(a) * sp, rand(5, 9), 15, rand(45, 70), 0xb09a7a, 0xc8b89c, 0.75, 0, 1.1, 0);
  }
  flashLight(at, 4000, 1400, 0.6);
}
const _exFx = explosionFx; explosionFx = function (p, size, air = false) { _exFx(p, size, air); shockFx(p, size, air); };
const _upFx = updateFx; updateFx = function (dt) { _upFx(dt); updateShocks(dt); };

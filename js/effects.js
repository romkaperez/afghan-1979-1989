'use strict';
// ======================= LIGHT AND AIR =======================
// Everything here works on the finished picture and its depth, at half or quarter size, so that a laptop card keeps up:
// shade in the corners and under things (AO), shafts of sunlight, blur of a quick turn of the head. And the river and the sea
// mirror the banks: the far shapes of the land are drawn once more from under the water, small and only near water.
const EF = { half: null, ray: null, mir: null, pv: new THREE.Matrix4(), ipv: new THREE.Matrix4(), old: new THREE.Matrix4(), oldP: V3(), have: false, n: 0, mirN: 0, lv: { value: 0 }, mirOn: { value: 0 } };
const efLv = () => CFG.gfx === 'low' ? 0 : CFG.fx ?? (CFG.gfx === 'high' ? 2 : 1);   // 0 off, 1 the cheap ones, 2 all
Object.assign(NUKE_STR.ru, { fxL: 'Эффекты света', fx0: 'выкл', fx1: 'умеренные', fx2: 'все' }); Object.assign(NUKE_STR.uk, { fxL: 'Ефекти світла', fx0: 'вимк', fx1: 'помірні', fx2: 'усі' }); Object.assign(NUKE_STR.en, { fxL: 'Light effects', fx0: 'off', fx1: 'moderate', fx2: 'all' });

// depth of the picture for the passes below
const _efSetup = postSetup; postSetup = function () {
  const fresh = !POST.rt; if (fresh && CFG.gfx !== 'low' && renderer.capabilities.isWebGL2) {   // the target is made here so that it has a depth texture from the start
    renderer.getDrawingBufferSize(POST.size); const w = POST.size.x, h = POST.size.y, opt = { format: THREE.RGBAFormat, encoding: THREE.sRGBEncoding, stencilBuffer: true };
    const d = new THREE.DepthTexture(w, h, THREE.UnsignedInt248Type); d.format = THREE.DepthStencilFormat; d.minFilter = d.magFilter = THREE.NearestFilter; opt.depthTexture = d;
    POST.rt = THREE.WebGLMultisampleRenderTarget ? new THREE.WebGLMultisampleRenderTarget(w, h, opt) : new THREE.WebGLRenderTarget(w, h, opt); if (POST.rt.isWebGLMultisampleRenderTarget) POST.rt.samples = 4; POST.rt.texture.encoding = THREE.sRGBEncoding;
  }
  _efSetup(); if (!POST.on) return; const w = POST.size.x, h = POST.size.y, o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: false }, put = (k, d) => { const a = Math.max(1, w >> d), b = Math.max(1, h >> d); if (EF[k]) EF[k].setSize(a, b); else EF[k] = new THREE.WebGLRenderTarget(a, b, o); };
  put('half', 1); put('hal2', 1); put('ray', 2);
  EF.have = false;
};
const EF_DEP = 'uniform sampler2D tZ; uniform vec2 nf; float zAt(vec2 u) { float d = texture2D(tZ, u).x; return nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); }\n';
// AO: eight looks around each point on a turning spiral; nearer things within a step of it shade it
EF.ao = quadMat(EF_DEP + `uniform vec2 res, tan2; varying vec2 vUv;
  vec3 P(vec2 u) { float z = zAt(u); return vec3((u * 2.0 - 1.0) * tan2 * z, -z); }
  void main() {
    float z = zAt(vUv); if (z > 90.0 || z < 0.9) { gl_FragColor = vec4(1.0); return; }
    vec3 p = P(vUv); vec2 e = 1.0 / res; vec3 r = P(vUv + vec2(e.x, 0.0)) - p, l = p - P(vUv - vec2(e.x, 0.0)), t = P(vUv + vec2(0.0, e.y)) - p, b = p - P(vUv - vec2(0.0, e.y));
    vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b));
    float R = 0.55 + z * 0.018, s = min(R / (z * tan2.y * 2.0), 0.13), a = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))) * 6.283, o = 0.0;
    for (int i = 0; i < 8; i++) { float k = (float(i) + 0.6) / 8.0; vec2 q = vec2(cos(a), sin(a)) * s * k; a += 2.4; vec3 v = P(vUv + q * vec2(res.y / res.x, 1.0)) - p; float d = length(v); o += max(0.0, dot(v, n) / (d + 0.001) - 0.14) * smoothstep(R * 1.6, R * 0.3, d); }
    gl_FragColor = vec4(vec3(1.0 - min(1.0, o / 8.0 * 2.1) * (1.0 - smoothstep(55.0, 90.0, z))), 1.0);
  }`, { tZ: { value: null }, nf: { value: new THREE.Vector2() }, res: { value: new THREE.Vector2() }, tan2: { value: new THREE.Vector2() } });
// the grain of AO is smoothed out, not over the edges of things
EF.aoB = quadMat(EF_DEP + `uniform sampler2D tA; uniform vec2 res; varying vec2 vUv;
  void main() { float z = zAt(vUv), s = 0.0, w = 0.0; for (int i = -1; i <= 2; i++) for (int j = -1; j <= 2; j++) { vec2 u = vUv + (vec2(float(i), float(j)) - 0.5) / res; float k = max(0.02, 1.0 - abs(zAt(u) - z) / (0.06 * z + 0.05)); s += texture2D(tA, u).r * k; w += k; } gl_FragColor = vec4(vec3(s / w), 1.0); }`, { tA: { value: null }, tZ: { value: null }, nf: { value: new THREE.Vector2() }, res: { value: new THREE.Vector2() } });
// shafts of light: the open sky round the sun smeared away from it; whatever stands before the sun cuts them
EF.rayM = quadMat(`uniform sampler2D tZ, tD; uniform vec2 sun; uniform float asp; varying vec2 vUv;
  void main() { vec2 d = (sun - vUv) / 18.0; float j = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))), s = 0.0, w = 1.0; vec2 u = vUv + d * j;
    for (int i = 0; i < 18; i++) { vec2 q = (u - sun) * vec2(asp, 1.0); s += step(0.999999, texture2D(tZ, u).x) * w * exp(-dot(q, q) * 7.0) * dot(texture2D(tD, u).rgb, vec3(0.4)); u += d; w *= 0.95; }
    gl_FragColor = vec4(vec3(s / 12.0), 1.0); }`, { tZ: { value: null }, tD: { value: null }, sun: { value: new THREE.Vector2() }, asp: { value: 1 } });

// into the last pass: AO and rays, and the blur of motion
{ const m = POST.mat, U = m.uniforms; Object.assign(U, { tA: { value: null }, tR: { value: null }, tZ: { value: null }, efA: { value: 0 }, efR: { value: new THREE.Vector3() }, efM: { value: 0 }, rePr: { value: new THREE.Matrix4() } });
  m.fragmentShader = m.fragmentShader.replace('uniform float t, vig, mono;', 'uniform float t, vig, mono, efA, efM; uniform vec3 efR; uniform sampler2D tA, tR, tZ; uniform mat4 rePr;')
    .replace('c += (c - b) * 0.4; ', `c += (c - b) * 0.4;
      if (efM > 0.001) {   // each point looks back to where it was a frame ago; what you hold in your hands stays sharp
        float d = texture2D(tZ, vUv).x; vec4 o = rePr * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); vec2 v = (vUv - (o.xy / o.w * 0.5 + 0.5)) * efM; float L = length(v); v *= min(1.0, 0.022 / max(L, 1e-5));
        if (L > 0.0012 && o.w > 0.0 && d > 0.93) { vec3 s = c; float w = 1.0; for (int i = 1; i < 6; i++) { vec2 u = vUv - v * (float(i) / 5.0 - 0.5); float k = step(0.93, texture2D(tZ, u).x); s += texture2D(tD, u).rgb * k; w += k; } c = s / w; }
      }
      if (efA > 0.0) c *= mix(1.0, texture2D(tA, vUv).r, efA);
      c += efR * texture2D(tR, vUv).r; `);
  m.needsUpdate = true; }
const _efS = V3(), _efM = new THREE.Matrix4();
const _efBloom = bloomPass; bloomPass = function (src) {
  const lv = efLv(), Z = POST.rt.depthTexture, U = POST.mat.uniforms, on = lv > 0 && Z && U.mono.value < 0.5; U.efA.value = U.efM.value = 0; U.efR.value.set(0, 0, 0); U.tZ.value = Z || null;
  if (on) {
    const nf = [camera.near, camera.far], th = Math.tan(camera.fov * Math.PI / 360);
    for (const m of [EF.ao, EF.aoB]) { m.uniforms.tZ.value = Z; m.uniforms.nf.value.set(...nf); m.uniforms.res.value.set(EF.half.width, EF.half.height); }
    EF.ao.uniforms.tan2.value.set(th * camera.aspect, th); quadPass(EF.ao, EF.half); EF.aoB.uniforms.tA.value = EF.half.texture; quadPass(EF.aoB, EF.hal2); U.tA.value = EF.hal2.texture; U.efA.value = 0.75;
    // the sun on the screen, or a little outside it
    _efS.copy(SUN_DIR).multiplyScalar(1000).add(camera.position).project(camera); const f = camera.getWorldDirection(_v1).dot(SUN_DIR), x = _efS.x * 0.5 + 0.5, y = _efS.y * 0.5 + 0.5, k = f > 0.1 ? smooth(0.55, 0.05, Math.max(0, -x, x - 1, -y, y - 1)) * Math.min(1, sun.intensity / 2.5) * smooth(0.02, 0.14, SUN_DIR.y) : 0;
    if (k > 0.02) { const R = EF.rayM.uniforms; R.tZ.value = Z; R.tD.value = src; R.sun.value.set(x, y); R.asp.value = camera.aspect; quadPass(EF.rayM, EF.ray); U.tR.value = EF.ray.texture; const c = sun.color, q = 0.42 * k; U.efR.value.set(q * (0.4 + 0.6 * c.r), q * (0.4 + 0.6 * c.g) * 0.93, q * (0.4 + 0.6 * c.b) * 0.8); }
    EF.pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (lv > 1 && EF.have && camera.position.distanceToSquared(EF.oldP) < 900) { U.rePr.value.copy(EF.old).multiply(_efM.copy(EF.pv).invert()); U.efM.value = clamp(0.55 * (EF.dt > 0 ? 0.0167 / EF.dt : 1), 0.1, 0.8); }
    EF.old.copy(EF.pv); EF.oldP.copy(camera.position); EF.have = true;
  } else EF.have = false;
  _efBloom(src);
};

// ---- the mirror of the water ----
EF.cam = new THREE.PerspectiveCamera(); EF.cam.layers.set(3); EF.pm = new THREE.Matrix4();
const _efPl = new THREE.Plane(), _efC = new THREE.Vector4(), _efQ = new THREE.Vector4();
function efMark() {   // what is seen in the water: the land, the far trees, houses, the sky; not men, grass or shadows
  for (const l of [sky, AT.clouds]) if (l) l.layers.enable(3); scene.traverse(o => { if (o.isLight) o.layers.enable(3); });   // all the lights: another number of them would build every shader anew
  if (!WORLD.group) return;
  for (const o of WORLD.group.children) if (o.isMesh && o !== NAT.sh && !(o.isInstancedMesh && ([GR.near, GR.far].some(L => L && L.m === o) || NAT.near.some(L => L.ms.includes(o)))) && !(NAT.flow && o === NAT.flow.m)) o.layers.enable(3);
  if (AT.water) AT.water.traverse(o => o.layers.disable(3));
}
function efLevel() {   // the water near the camera, or null
  const p = camera.position; if (MAP.sea && Math.abs(p.x - MAP.sea.x(p.z)) < 500 || MAP.sea && p.x > MAP.sea.x(p.z)) return MAP.sea.y; if (!AT.wl || !AT.water) return null; const x = riverX(p.z); return Math.abs(p.x - x) < 170 ? waterLevel(p.z) : null;
}
function efMirror() {
  EF.mirOn.value = 0; if (efLv() < 2 || !MAP || PIT.deep || GAME.state === 'menu' || TH.on) return; const y = efLevel(), cp = camera.position; if (y === null || cp.y < y + 0.15 || cp.y > y + 160) return;
  EF.mirOn.value = 1; if (EF.mir && (EF.mirN++ & (SPD.fps > 45 ? 1 : 3))) return;   // every other frame, every fourth when slow
  if (!EF.mir) EF.mir = new THREE.WebGLRenderTarget(480, 270, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, encoding: THREE.sRGBEncoding });
  if (EF.map !== WORLD.group || EF.kids !== WORLD.group.children.length) { EF.map = WORLD.group; EF.kids = WORLD.group.children.length; efMark(); }
  const c = EF.cam, d = camera.getWorldDirection(_v1).clone(), up = V3(0, 1, 0).applyQuaternion(camera.quaternion); c.fov = camera.fov; c.aspect = camera.aspect; c.near = 0.3; c.far = camera.far; c.updateProjectionMatrix();
  c.position.set(cp.x, 2 * y - cp.y, cp.z); c.up.set(up.x, -up.y, up.z); c.lookAt(cp.x + d.x, 2 * y - cp.y - d.y, cp.z + d.z); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert();
  EF.pm.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  // nothing below the water gets in: the near plane of the mirror lies on it
  _efPl.setFromNormalAndCoplanarPoint(V3(0, 1, 0), V3(0, y - 0.05, 0)).applyMatrix4(c.matrixWorldInverse); _efC.set(_efPl.normal.x, _efPl.normal.y, _efPl.normal.z, _efPl.constant); const e = c.projectionMatrix.elements;
  _efQ.set((Math.sign(_efC.x) + e[8]) / e[0], (Math.sign(_efC.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); _efC.multiplyScalar(2 / _efC.dot(_efQ)); e[2] = _efC.x; e[6] = _efC.y; e[10] = _efC.z + 1; e[14] = _efC.w;
  const su = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false; const rt = renderer.getRenderTarget(); renderer.setRenderTarget(EF.mir); renderer.clear(); scene.autoUpdate = false; renderer.render(scene, c); scene.autoUpdate = true; renderer.setRenderTarget(rt); renderer.shadowMap.needsUpdate = su;
}
const _efWater = waterMat; waterMat = function () {
  const m = _efWater(), old = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    old.call(m, sh, r); EF.mirT = EF.mirT || { value: null }; Object.assign(sh.uniforms, { mirT: EF.mirT, mirM: { value: EF.pm }, mirOn: EF.mirOn });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 mirM; varying vec4 vMir;').replace('#include <project_vertex>', '#include <project_vertex>\nvMir = mirM * modelMatrix * vec4(transformed, 1.0);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D mirT; uniform float mirOn; varying vec4 vMir;')
      .replace('#include <encodings_fragment>', `#include <encodings_fragment>
        if (mirOn > 0.5) { vec3 wnV = normalize((viewMatrix * vec4(wv.x, 1.0, wv.y, 0.0)).xyz); vec2 mu = vMir.xy / vMir.w + wv * vec2(0.3, 0.55); float mf = 0.05 + 0.8 * pow(1.0 - clamp(dot(normalize(vViewPosition), wnV), 0.0, 1.0), 3.0); mf *= (1.0 - wFoam) * smoothstep(0.0, 0.3, vDep); vec3 mc = texture2D(mirT, clamp(mu, 0.002, 0.998)).rgb; gl_FragColor.rgb = mix(gl_FragColor.rgb, mc, mf); gl_FragColor.a = max(gl_FragColor.a, mf); }`);
  };
  m.customProgramCacheKey = function () { return 'mir' + this.onBeforeCompile.toString(); }; return m;
};
const _efFrame = renderFrame; renderFrame = function (dt) {
  EF.dt = dt; if (POST.on && MAP) { efMirror(); if (EF.mirT && EF.mir) EF.mirT.value = EF.mir.texture; }
  if (sun.shadow.radius !== 2.2) sun.shadow.radius = 2.2;   // soft edges on mid; high has its own
  _efFrame(dt);
};
// the setting
{ const d = document.createElement('div'); d.className = 'opt'; d.innerHTML = '<label data-t="fxL"></label><div class="row" id="sFx"><button data-v="0" data-t="fx0"></button><button data-v="1" data-t="fx1"></button><button data-v="2" data-t="fx2"></button></div>'; $('sGfx').parentNode.after(d);
  const mark = () => { for (const b of $('sFx').children) b.classList.toggle('on', +b.dataset.v === efLv()); }; for (const b of $('sFx').children) b.onclick = () => { CFG.fx = +b.dataset.v; mark(); };
  addEventListener('load', () => { const _set = settingsMenu; settingsMenu = function (f) { _set(f); mark(); }; }); $('sGfx').addEventListener('click', () => { delete CFG.fx; mark(); }); }

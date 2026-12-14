'use strict';
// ======================= ATMOSPHERE =======================
// each map gets its own time of day and weather: sun, sky, ambient light, exposure, clouds, snowfall, and water in the rivers

const ATMO = {
  base: { sun: [-0.55, 0.42, 0.35], col: 0xfff0d6, int: 3.2, turb: 6, ray: 1.3, mie: 0.004, mieG: 0.85, hs: 0xbfd4f0, hg: 0x8a6e4e, hi: 0.55, exp: 0.62, cloud: 0.35, cc: 0xffffff },
  pass: {},
  green: { sun: [0.6, 0.32, -0.5], col: 0xffe2bc, int: 3.0, turb: 7, ray: 1.6, mie: 0.005, hs: 0xc4d6e6, hg: 0x6e7048, hi: 0.6, exp: 0.64, cloud: 0.45 },
  desert: { sun: [-0.3, 0.8, 0.2], col: 0xfff6e8, int: 3.4, turb: 4, ray: 1.0, hi: 0.5, exp: 0.56, cloud: 0.12 },
  high: { sun: [-0.5, 0.5, 0.5], col: 0xf4f6ff, int: 3.2, turb: 2.5, ray: 2.2, hs: 0xb8cff5, hg: 0x9aa0aa, hi: 0.6, exp: 0.6, cloud: 0.3 },
  town: { sun: [-0.7, 0.25, 0.3], col: 0xffd9a8, int: 3.0, turb: 8, ray: 1.5, exp: 0.66, cloud: 0.4 },
  valley: { sun: [0.5, 0.3, -0.55], col: 0xffe6c4, int: 2.9, turb: 9, ray: 1.8, hs: 0xc0d8e0, hg: 0x5c6a40, hi: 0.65, exp: 0.66, cloud: 0.55 },
  winter: { sun: [-0.4, 0.55, 0.4], col: 0xdde4ee, int: 1.3, turb: 14, ray: 0.5, mie: 0.02, mieG: 0.7, hs: 0xd8e0ea, hg: 0xb0b4bc, hi: 0.9, exp: 0.58, cloud: 0.95, cc: 0xb8bcc4, snow: 1 },
  forest: { sun: [0.55, 0.35, -0.45], col: 0xffe8c8, int: 2.7, turb: 10, ray: 1.7, hs: 0xbfd6d8, hg: 0x4e5e36, hi: 0.7, exp: 0.68, cloud: 0.6 },
  trench: { sun: [0.7, 0.22, -0.3], col: 0xffc89a, int: 2.0, turb: 8, ray: 1.0, mie: 0.005, mieG: 0.75, hs: 0xc8ccd4, hg: 0x6a6050, hi: 0.8, exp: 0.58, cloud: 0.75, cc: 0xc8c4c0 },
  oasis: { sun: [-0.75, 0.1, 0.4], col: 0xff9c5a, int: 2.6, turb: 9, ray: 2.6, mie: 0.008, hs: 0xa8b4d8, hg: 0x8a5a3a, hi: 0.55, exp: 0.74, cloud: 0.4, cc: 0xffd2b0 },
};
const AT = { cur: null, pm: null, env: null, clouds: null, snow: null, water: null, wn: null, t: 0 };

// the sky light for metal and paint, rebuilt whenever the sky changes
function skyEnv() {
  AT.pm = AT.pm || new THREE.PMREMGenerator(renderer);
  const sc = new THREE.Scene(), s2 = new THREE.Sky();
  s2.scale.setScalar(100); s2.material = sky.material.clone(); s2.material.uniforms = sky.material.uniforms;
  s2.material.fragmentShader = s2.material.fragmentShader.replace('retColor, 1.0', 'retColor * 0.3, 1.0'); sc.add(s2);
  const rt = AT.pm.fromScene(sc, 0, 0.1, 200);
  if (AT.env) AT.env.dispose();
  AT.env = rt; scene.environment = rt.texture; s2.material.dispose();
}
function setAtmo(id) {
  const A = Object.assign({}, ATMO.base, ATMO[id] || {}); AT.cur = A;
  SUN_DIR.set(...A.sun).normalize();
  const U = sky.material.uniforms;
  U.sunPosition.value.copy(SUN_DIR).multiplyScalar(1000); U.turbidity.value = A.turb; U.rayleigh.value = A.ray; U.mieCoefficient.value = A.mie; U.mieDirectionalG.value = A.mieG;
  sun.color.setHex(A.col); sun.intensity = A.int;
  hemi.color.setHex(A.hs); hemi.groundColor.setHex(A.hg); hemi.intensity = A.hi;
  renderer.toneMappingExposure = A.exp;
  if (typeof FOGD !== 'undefined') FOGD.value = scene.fog.density;
  skyEnv();
  cloudLayer(A); snowfall(A);
}

// ---- clouds: a drifting noise layer high over the map ----
function cloudLayer(A) {
  if (!AT.clouds) {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
      uniforms: { t: { value: 0 }, cover: { value: 0.4 }, col: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sunD: { value: SUN_DIR }, cam: { value: V3() } },
      vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float t, cover; uniform vec3 col, sunC, sunD, cam; varying vec3 vW;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * n(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
        void main(){
          vec2 p = vW.xz / 1400.0 + vec2(t * 0.004, t * 0.0015);
          float d = fbm(p), d2 = fbm(p + vec2(0.06, 0.04) * sunD.xz);
          float a = smoothstep(1.0 - cover, 1.0 - cover + 0.35, d);
          float lit = clamp(0.65 + (d - d2) * 4.0, 0.35, 1.15);
          float r = length(vW.xz - cam.xz); a *= 1.0 - smoothstep(2600.0, 4300.0, r);
          vec3 c = col * mix(vec3(0.62, 0.66, 0.74), sunC, 0.55) * lit;
          gl_FragColor = vec4(c, a * 0.92);
        }`,
    });
    AT.clouds = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), m); AT.clouds.rotation.x = -Math.PI / 2; AT.clouds.frustumCulled = false; AT.clouds.renderOrder = -1;
    scene.add(AT.clouds);
  }
  const U = AT.clouds.material.uniforms;
  U.cover.value = A.cloud; U.col.value.setHex(A.cc); U.sunC.value.setHex(A.col);
}

// ---- snowfall around the camera ----
function snowfall(A) {
  if (AT.snow) { scene.remove(AT.snow); AT.snow.geometry.dispose(); AT.snow = null; }
  if (!A.snow) return;
  const n = CFG.gfx === 'low' ? 2500 : 7000, p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * 90; p[i * 3 + 1] = Math.random() * 50; p[i * 3 + 2] = (Math.random() - 0.5) * 90; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
  AT.snow = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { map: { value: new THREE.CanvasTexture(c) }, t: { value: 0 }, cam: { value: V3() }, scale: { value: innerHeight * 0.5 } },
    vertexShader: `uniform float t, scale; uniform vec3 cam; varying float vA;
      void main(){ vec3 q = position; float k = fract(position.x * 7.13 + position.z * 3.7);
        q.y -= t * (1.6 + k * 0.8); q.x += t * 0.6 + sin(t * 0.8 + k * 30.0) * 0.6;
        vec3 B = vec3(90.0, 50.0, 90.0), rel = mod(q - cam + B * 0.5, B) - B * 0.5;
        vec4 mv = viewMatrix * vec4(cam + rel, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = min(0.16 * scale / -mv.z, 6.0); vA = 1.0 - smoothstep(30.0, 45.0, length(rel)); }`,
    fragmentShader: `uniform sampler2D map; varying float vA; void main(){ vec4 c = texture2D(map, gl_PointCoord); gl_FragColor = vec4(1.0, 1.0, 1.0, c.a * 0.9 * vA); }`,
  }));
  AT.snow.frustumCulled = false; scene.add(AT.snow);
}

// ---- water: a ribbon along every river that is not dry ----
const WATER_W = 12, WATER_Z = 1950, WATER_STEP = 4;
// the height of the water surface at a point, or -Infinity where there is no water
function waterAt(x, z) {
  if (!AT.water || !AT.wl || Math.abs(x - riverX(z)) > WATER_W - 0.5) return -Infinity;
  const f = (z + WATER_Z) / WATER_STEP, i = Math.floor(f);
  if (i < 0 || i >= AT.wl.length - 1) return -Infinity;
  return AT.wl[i] + (AT.wl[i + 1] - AT.wl[i]) * (f - i);
}
// deep enough to swim: the water comes up over the chest
const SWIM_DEPTH = 1.15;
const swimDepthAt = (x, z) => waterAt(x, z) - heightAt(x, z);
function waterNormals() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), img = x.createImageData(S, S);
  const H = (u, v) => { let h = 0; for (const [a, b, k, ph] of [[3, 1, 0.5, 0], [1, 4, 0.4, 1.3], [5, -3, 0.25, 2.1], [-7, 6, 0.15, 0.7], [11, 2, 0.1, 4.2], [-4, -9, 0.1, 3.3]]) h += k * Math.sin((a * u + b * v) * Math.PI * 2 / S + ph); return h; };
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const dx = H(i + 1, j) - H(i - 1, j), dy = H(i, j + 1) - H(i, j - 1), l = Math.hypot(dx * 6, dy * 6, 1), k = (j * S + i) * 4;
    img.data[k] = (-dx * 6 / l * 0.5 + 0.5) * 255; img.data[k + 1] = (-dy * 6 / l * 0.5 + 0.5) * 255; img.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAXANISO; return t;
}
function buildWater(def) {
  if (AT.water) { AT.water.geometry.dispose(); AT.water = null; }
  AT.wl = null;
  if (def.dry && !def.water) return;
  AT.wn = AT.wn || waterNormals();
  const pos = [], uv = [], idx = [], W = WATER_W, lvl = [];
  let i = 0;
  for (let z = -WATER_Z; z <= WATER_Z; z += WATER_STEP, i++) {
    const cx = riverX(z), lv = heightAt(cx, z) + 1.5; lvl.push(lv);
    for (const s of [-1, 1]) { pos.push(cx + s * W, lv, z); uv.push((cx + s * W) / 14, z / 14); }
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }   // wound so the face looks up at the sky
  }
  AT.wl = new Float32Array(lvl);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const muddy = def.look === 'oasis' || def.biome === 'desert';
  const m = new THREE.MeshStandardMaterial({ color: muddy ? 0x4a4a32 : def.look === 'winter' ? 0x2c3c44 : 0x2a4440, roughness: 0.06, metalness: 0.15, normalMap: AT.wn, normalScale: new THREE.Vector2(0.35, 0.35), transparent: true, opacity: 0.86, envMapIntensity: 1.6, side: THREE.DoubleSide });
  m.color.convertSRGBToLinear(); m.userData.lin = true;
  AT.water = new THREE.Mesh(g, m); AT.water.receiveShadow = true; WORLD.group.add(AT.water);
}

function updateAtmo(dt) {
  AT.t += dt;
  if (AT.clouds) { const U = AT.clouds.material.uniforms; U.t.value = AT.t; U.cam.value.copy(camera.position); AT.clouds.position.set(camera.position.x, Math.max(1700, camera.position.y + 500), camera.position.z); AT.clouds.visible = AT.cur && AT.cur.cloud > 0.05; }
  if (AT.water) { const n = AT.water.material.normalMap; n.offset.set(AT.t * 0.012, -AT.t * 0.035); }
  if (AT.snow) { const U = AT.snow.material.uniforms; U.t.value = AT.t; U.cam.value.copy(camera.position); }
  // far vegetation tiles are lost in the haze anyway: skip them (the scope sees further)
  if ((AT.vegT = (AT.vegT || 0) - dt) <= 0 && typeof VEGM !== 'undefined') {
    AT.vegT = 0.25; const far = (PL && PL.zoom ? 2600 : 1500) + (CFG.gfx === 'high' ? 500 : CFG.gfx === 'low' ? -400 : 0), cp = camera.position;
    const near = CFG.gfx === 'high' ? 650 : CFG.gfx === 'low' ? 300 : 450;   // full detail this close, the cheap shape beyond
    for (const v of VEGM) { const d = v.s.center.distanceTo(cp) - v.s.radius, hiOn = d < near || (!v.lo && !v.drop && d < far); v.hi.visible = hiOn; if (v.lo) v.lo.visible = !hiOn && d < far; if (v.drop && d >= near) v.hi.visible = false; }
  }
}

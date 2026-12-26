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
Object.assign(ATMO, {
  gorge: { sun: [0.45, 0.38, -0.5], col: 0xffe9cc, int: 3.0, turb: 6, ray: 2.0, hs: 0xbcd4ea, hg: 0x6a6448, hi: 0.6, exp: 0.63, cloud: 0.5 },
  airbase: { sun: [-0.6, 0.45, -0.4], col: 0xfff2dc, int: 3.1, turb: 5, ray: 1.5, hs: 0xc0d6ec, hg: 0x6e7048, hi: 0.58, exp: 0.61, cloud: 0.3 },
  salang: { sun: [0.4, 0.45, 0.45], col: 0xe2e8f2, int: 1.6, turb: 11, ray: 0.7, mie: 0.015, mieG: 0.7, hs: 0xd4deea, hg: 0xaeb4be, hi: 0.85, exp: 0.57, cloud: 0.85, cc: 0xc0c6d0, snow: 1 },
  kandahar: { sun: [-0.4, 0.55, 0.3], col: 0xfff0d8, int: 3.2, turb: 5, ray: 1.1, hi: 0.52, exp: 0.58, cloud: 0.15 },
});
const AT = { cur: null, pm: null, env: null, clouds: null, snow: null, water: null, wn: null, t: 0, wz: 1950 };

// the sky light for metal and paint, rebuilt whenever the sky changes
function skyEnv() {
  AT.pm = AT.pm || new THREE.PMREMGenerator(renderer);
  const sc = new THREE.Scene(), s2 = new THREE.Sky();
  s2.scale.setScalar(100); s2.material = sky.material.clone(); s2.material.uniforms = sky.material.uniforms;
  s2.material.fragmentShader = skyFull(s2.material.fragmentShader).replace('retColor, 1.0', 'retColor * 0.3, 1.0'); sc.add(s2);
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
  renderer.toneMappingExposure = A.exp; U.skyK.value = 1;
  AT.fogC0 = scene.fog.color.getHex(); AT.fogD0 = scene.fog.density;   // the day and the weather of the big war start from these
  if (typeof FOGD !== 'undefined') FOGD.value = scene.fog.density;
  skyEnv();
  cloudLayer(A); snowfall(A);
}

// ---- clouds: a drifting noise layer high over the map ----
function cloudLayer(A) {
  if (!AT.clouds) {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
      uniforms: { t: { value: 0 }, dk: { value: 1 }, cover: { value: 0.4 }, col: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sunD: { value: SUN_DIR }, cam: { value: V3() } },
      vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float t, cover, dk; uniform vec3 col, sunC, sunD, cam; varying vec3 vW;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * n(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
        void main(){
          vec2 p = vW.xz / 1400.0 + vec2(t * 0.004, t * 0.0015);
          float d = fbm(p), d2 = fbm(p + vec2(0.06, 0.04) * sunD.xz);
          float a = smoothstep(1.0 - cover, 1.0 - cover + 0.35, d);
          float lit = clamp(0.65 + (d - d2) * 4.0, 0.35, 1.15);
          float r = length(vW.xz - cam.xz) / dk; a *= 1.0 - smoothstep(2600.0, 4300.0, r);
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
    transparent: true, depthWrite: false, uniforms: { map: { value: new THREE.CanvasTexture(c) }, t: { value: 0 }, cam: { value: V3() }, scale: { value: innerHeight * 0.5 }, op: { value: 1 } },
    vertexShader: `uniform float t, scale; uniform vec3 cam; varying float vA;
      void main(){ vec3 q = position; float k = fract(position.x * 7.13 + position.z * 3.7);
        q.y -= t * (1.6 + k * 0.8); q.x += t * 0.6 + sin(t * 0.8 + k * 30.0) * 0.6;
        vec3 B = vec3(90.0, 50.0, 90.0), rel = mod(q - cam + B * 0.5, B) - B * 0.5;
        vec4 mv = viewMatrix * vec4(cam + rel, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = min(0.16 * scale / -mv.z, 6.0); vA = 1.0 - smoothstep(30.0, 45.0, length(rel)); }`,
    fragmentShader: `uniform sampler2D map; uniform float op; varying float vA; void main(){ vec4 c = texture2D(map, gl_PointCoord); gl_FragColor = vec4(1.0, 1.0, 1.0, c.a * 0.9 * vA * op); }`,
  }));
  AT.snow.frustumCulled = false; scene.add(AT.snow);
}

// ---- water: a ribbon along every river that is not dry ----
const WATER_W = 12, WATER_Z = 1950, WATER_STEP = 4;
// the height of the water surface at a point, or -Infinity where there is no water
function waterAt(x, z) {
  if (!AT.water || !AT.wl || Math.abs(x - riverX(z)) > WATER_W - 0.5) return -Infinity;
  const f = (z + AT.wz) / WATER_STEP, i = Math.floor(f);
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
  const pos = [], uv = [], idx = [], W = WATER_W, lvl = [], WZ = AT.wz = def.big ? WORLD.play + 100 : WATER_Z;
  let i = 0;
  for (let z = -WZ; z <= WZ; z += WATER_STEP, i++) {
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

// ---- draw distance (the settings slider, km): the far plane, the haze, ground, trees, clouds and stars go together ----
const DRAW = { min: 3, max: 15, def: 6 };
// the ordinary maps are 4 km across: with the haze thinned out their edge would show, so there it stops at 6 km
const drawKm = () => { const v = clamp(+CFG.view || DRAW.def, DRAW.min, DRAW.max); return MAP && MAP.big ? v : Math.min(v, DRAW.def); };
const drawK = () => drawKm() / DRAW.def;
const drawFog = () => { const k = drawK(); return k > 1 ? k ** -1.25 : 1 / k; };   // the haze closes just before the last of the ground
function drawUpdate() {
  const far = drawKm() * 1000;
  if (camera.far !== far) { camera.far = far; camera.updateProjectionMatrix(); AT.vegT = 0; }
  if (!CYC.on && AT.fogD0) { scene.fog.density = AT.fogD0 * drawFog(); FOGD.value = scene.fog.density; }
}

function updateAtmo(dt) {
  AT.t += dt; drawUpdate();
  sky.position.copy(camera.position);   // the sky box is 5 km across: on the 25 km map it has to go with the camera
  cycleUpdate(dt);
  terrainLod(camera.position);
  if (AT.clouds) { const U = AT.clouds.material.uniforms; U.t.value = AT.t; U.dk.value = drawK(); AT.clouds.scale.setScalar(drawK()); U.cam.value.copy(camera.position); AT.clouds.position.set(camera.position.x, Math.max(1700, camera.position.y + 500), camera.position.z); AT.clouds.visible = CYC.on ? CYC.cloud > 0.05 : AT.cur && AT.cur.cloud > 0.05; }
  if (AT.water) { const n = AT.water.material.normalMap; n.offset.set(AT.t * 0.012, -AT.t * 0.035); }
  if (AT.snow) { const U = AT.snow.material.uniforms; U.t.value = AT.t; U.cam.value.copy(camera.position); }
  // far vegetation tiles are lost in the haze anyway: skip them (the scope sees further)
  if ((AT.vegT = (AT.vegT || 0) - dt) <= 0 && typeof VEGM !== 'undefined') {
    AT.vegT = 0.25; const far = ((PL && PL.zoom ? 2600 : 1500) + (CFG.gfx === 'high' ? 500 : CFG.gfx === 'low' ? -400 : 0)) * drawK(), cp = camera.position;
    const near = CFG.gfx === 'high' ? 650 : CFG.gfx === 'low' ? 300 : 450;   // full detail this close, the cheap shape beyond
    for (const v of VEGM) { const d = v.s.center.distanceTo(cp) - v.s.radius, hiOn = d < near || (!v.lo && !v.drop && d < far); v.hi.visible = hiOn; if (v.lo) v.lo.visible = !hiOn && d < far; if (v.drop && d >= near) v.hi.visible = false; }
  }
}

// ======================= DAY, NIGHT AND WEATHER (the big war) =======================
// A day passes in 40, 20 or 10 minutes (chosen before the battle), half of it daylight: a red sunset, a moonlit night, a grey dawn. Over it the weather
// wanders: clear, broken cloud, overcast, rain (snow in the mountains, a dust storm in the desert), fog. Night and
// bad weather shorten everyone's sight: WVIS scales how far the AI sees.
const WEATHER = {
  clear: { cloud: 0.15, fog: 1, dim: 0, pr: 0 },
  cloudy: { cloud: 0.55, fog: 1.25, dim: 0.15, pr: 0 },
  overcast: { cloud: 0.92, fog: 1.7, dim: 0.4, pr: 0 },
  rain: { cloud: 0.97, fog: 2.6, dim: 0.55, pr: 1 },
  fog: { cloud: 0.5, fog: 5.5, dim: 0.3, pr: 0 },
};
const W_NEXT = { clear: ['cloudy', 'cloudy', 'fog'], cloudy: ['clear', 'overcast', 'overcast', 'fog'], overcast: ['cloudy', 'rain', 'rain'], rain: ['overcast'], fog: ['clear', 'cloudy'] };
const W_IDS = Object.keys(WEATHER);
const CYC = { on: false, p: 0.28, len: 1200, from: 'clear', to: 'clear', k: 1, next: 300, envT: 0, cloud: 0.3, rain: null, stars: null, snd: null, tw: 1, kind: 'rain' };
const CYC_NIGHT = 0.1916, DAY_LENS = [40, 20, 10];   // half of the night's share of the sun's circle; minutes to choose from before the battle
let WVIS = 1;
const SKYK = { base: 1, noon: 0.2, grey: 0.5 };
const NIGHT = { moon: 0.12, amb: 0.05, exp: 0.2 };   // how dark the night is: moonlight, the ambient floor, the eye's adjustment   // how much the big war's sky is dimmed (see cycleUpdate)
const _cs = V3(), _cm = V3(), _cc = new THREE.Color(), _cc2 = new THREE.Color();
function cycleStart(def) {
  CYC.on = true; CYC.len = (DAY_LENS.includes(CFG.dayLen) ? CFG.dayLen : 20) * 60; CYC.p = 0.27; CYC.k = 1; CYC.next = rand(240, 420); CYC.envT = 0; CYC.tw = 1;
  CYC.kind = def.biome === 'snow' ? 'snow' : def.biome === 'desert' ? 'dust' : 'rain';
  CYC.from = CYC.to = def.look === 'winter' ? 'overcast' : def.look === 'forest' || def.look === 'trench' ? 'cloudy' : 'clear';
  if (CYC.kind === 'snow' && !AT.snow) snowfall({ snow: 1 });
  if (CYC.kind === 'rain' && !CYC.rain) CYC.rain = rainLayer();
  if (!CYC.stars) CYC.stars = starLayer();
}
function cycleStop() {
  if (!CYC.on) return;
  CYC.on = false; WVIS = 1;
  if (CYC.rain) { scene.remove(CYC.rain); CYC.rain.geometry.dispose(); CYC.rain = null; }
  if (CYC.stars) CYC.stars.visible = false;
  if (CYC.snd) { try { CYC.snd.src.stop(); } catch (e) {} CYC.snd = null; }
  if (MAP) { scene.fog.color.setHex(AT.fogC0); scene.fog.density = AT.fogD0; setAtmo(MAP.atmo || MAP.id); }
}
// the host's word on the hour and the sky, for a guest
const cycPack = () => [CYC.p, W_IDS.indexOf(CYC.from), W_IDS.indexOf(CYC.to), CYC.k, CYC.next, CYC.len];
function cycUnpack(a) {
  if (!CYC.on || !a) return;
  if (Math.abs(wrapA((a[0] - CYC.p) * 6.283)) > 0.02) CYC.p = a[0];
  CYC.from = W_IDS[a[1]] || CYC.from; CYC.to = W_IDS[a[2]] || CYC.to; CYC.k = a[3]; CYC.next = a[4]; if (a[5] > 0) CYC.len = a[5];
}
function cycleUpdate(dt) {
  if (!CYC.on || !AT.cur) return;
  CYC.p = (CYC.p + dt * 2 / CYC.len * (Math.abs(CYC.p - 0.5) < 0.5 - CYC_NIGHT ? 1 - 2 * CYC_NIGHT : 2 * CYC_NIGHT)) % 1;   // half of the length is day, half is night
  // the weather moves on (the host decides; a guest follows)
  if ((CYC.next -= dt) <= 0 && CYC.k >= 1 && !MP.client) {
    CYC.from = CYC.to; CYC.to = pick(W_NEXT[CYC.to]); CYC.k = 0; CYC.next = rand(240, 540);
    if (GAME.state === 'play' && typeof HUD !== 'undefined') HUD.radio(tr('w_' + (CYC.to === 'rain' ? CYC.kind : CYC.to)));
  }
  CYC.k = Math.min(1, CYC.k + dt / 90);
  const a = WEATHER[CYC.from], b = WEATHER[CYC.to], k = smooth(0, 1, CYC.k), W = {};
  for (const q in a) W[q] = lerp(a[q], b[q], k);
  const dust = CYC.kind === 'dust' ? W.pr : 0;
  if (dust) { W.fog += dust * 2; W.pr = 0; }
  CYC.cloud = W.cloud;
  // the sun climbs, crosses the sky and sets; the moon takes the light at night
  const A = AT.cur, ph = CYC.p * Math.PI * 2, az0 = Math.atan2(A.sun[2], A.sun[0]);
  const y = clamp(-Math.cos(ph) * 0.92 + 0.28, -0.98, 0.78), hz = Math.sqrt(1 - y * y), az = az0 + ph - Math.PI;
  _cs.set(Math.cos(az) * hz, y, Math.sin(az) * hz);
  _cm.set(-Math.cos(az) * 0.55, 0.7, -Math.sin(az) * 0.55).normalize();
  const day = smooth(-0.02, 0.14, y), tw = smooth(-0.2, 0.1, y), night = 1 - smooth(-0.14, -0.02, y);
  const dusk = (1 - smooth(0.04, 0.4, y)) * smooth(-0.16, 0.0, y);
  const sunUp = y > -0.02;
  SUN_DIR.copy(sunUp ? _cs : _cm);
  if (sunUp) { _cc.setHex(A.col).lerp(_cc2.setHex(0xff7a3c), dusk * 0.85); sun.color.copy(_cc); sun.intensity = A.int * day * (1 - W.dim * 0.85); }
  else { sun.color.setHex(0x8ea6d8); sun.intensity = NIGHT.moon * night * (1 - W.dim * 0.7); }
  const U = sky.material.uniforms;
  U.sunPosition.value.copy(_cs).multiplyScalar(1000); U.turbidity.value = A.turb + W.dim * 8; U.rayleigh.value = A.ray * (1 + W.dim * 0.8);
  U.skyK.value = SKYK.base * (1 - SKYK.noon * smooth(0.5, 0.78, y)) * (1 - SKYK.grey * W.dim);   // no white-out at noon or under cloud
  hemi.intensity = A.hi * (NIGHT.amb + (1 - NIGHT.amb) * tw) * (1 - W.dim * 0.3);
  hemi.color.setHex(A.hs).lerp(_cc2.setHex(0x1c2742), 1 - tw); hemi.groundColor.setHex(A.hg).lerp(_cc2.setHex(0x0e0e12), 1 - tw);
  renderer.toneMappingExposure = A.exp * (1 + NIGHT.exp * (1 - tw)) * (1 + 0.2 * W.dim);
  // fog: greyer in bad weather, sandy in a dust storm, red at sunset, near black at night
  _cc.setHex(AT.fogC0).lerp(_cc2.setHex(0x9aa0a6), W.dim * 0.5);
  if (dust) _cc.lerp(_cc2.setHex(0xc4a070), dust * 0.8);
  _cc.lerp(_cc2.setHex(0xc98a62), dusk * 0.35).lerp(_cc2.setHex(0x05070c), (1 - tw) * 0.97);
  scene.fog.color.copy(_cc); scene.fog.density = AT.fogD0 * drawFog() * W.fog * (1 + 0.4 * (1 - tw));
  if (typeof FOGD !== 'undefined') FOGD.value = scene.fog.density;
  if (AT.clouds) { const C = AT.clouds.material.uniforms; C.cover.value = W.cloud; C.col.value.setHex(A.cc).lerp(_cc2.setHex(0x8a8e94), W.dim).multiplyScalar(0.12 + 0.88 * tw); C.sunC.value.copy(sun.color); }
  if (CYC.stars) { CYC.stars.visible = tw < 0.9; CYC.stars.material.uniforms.op.value = (1 - tw) * (1 - W.cloud * 0.9); CYC.stars.position.copy(camera.position); CYC.stars.scale.setScalar(drawK()); }
  if (CYC.rain) { const R = CYC.rain.material.uniforms; R.op.value = W.pr; R.t.value = AT.t; R.cam.value.copy(camera.position); CYC.rain.visible = W.pr > 0.02; }
  if (AT.snow) AT.snow.material.uniforms.op.value = CYC.kind === 'snow' ? W.pr : AT.snow.material.uniforms.op.value;
  rainSound(CYC.kind === 'rain' ? W.pr : dust * 0.6 + (CYC.kind === 'snow' ? W.pr * 0.3 : 0));
  WVIS = clamp((0.42 + 0.58 * tw) / Math.sqrt(W.fog), 0.22, 1);
  // dusk and dawn on the radio; the sky light for paint and metal is refreshed now and then
  if (GAME.state === 'play' && typeof HUD !== 'undefined') { if (CYC.tw >= 0.5 && tw < 0.5) HUD.radio(tr('nightFall')); else if (CYC.tw < 0.5 && tw >= 0.5) HUD.radio(tr('dawn')); }
  CYC.tw = tw;
  if ((CYC.envT -= dt) <= 0) { CYC.envT = 12; skyEnv(); }
}
// rain: short streaks falling round the camera
function rainLayer() {
  const n = CFG.gfx === 'low' ? 1500 : 4000, p = new Float32Array(n * 6), e = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 60, y = Math.random() * 40, z = (Math.random() - 0.5) * 60; p.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, cam: { value: V3() }, op: { value: 0 } },
    vertexShader: `attribute float e; uniform float t; uniform vec3 cam; varying float vA;
      void main(){ vec3 q = position; float k = fract(position.x * 7.13 + position.z * 3.7);
        q.y -= t * (17.0 + k * 5.0); q.x += t * 1.4;
        vec3 B = vec3(60.0, 40.0, 60.0), rel = mod(q - cam + B * 0.5, B) - B * 0.5;
        vec3 w = cam + rel; w.y += e * 0.75; w.x -= e * 0.06;
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); vA = 1.0 - smoothstep(16.0, 28.0, length(rel)); }`,
    fragmentShader: `uniform float op; varying float vA; void main(){ gl_FragColor = vec4(0.72, 0.76, 0.82, 0.33 * op * vA); }`,
  });
  const r = new THREE.LineSegments(g, m); r.frustumCulled = false; r.visible = false; scene.add(r); return r;
}
// stars on a dome that follows the camera
function starLayer() {
  const n = 1400, p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, y = Math.random() * 0.95 + 0.05, h = Math.sqrt(1 - y * y); p.set([Math.cos(a) * h * 4200, y * 4200, Math.sin(a) * h * 4200], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { op: { value: 0 } },
    vertexShader: 'varying float vK; void main(){ vK = fract(sin(dot(position.xz, vec2(12.9898, 78.233))) * 43758.5); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = 1.2 + vK * 1.6; }',
    fragmentShader: 'uniform float op; varying float vK; void main(){ gl_FragColor = vec4(vec3(0.85 + vK * 0.15), op * (0.4 + vK * 0.6)); }' });
  const s = new THREE.Points(g, m); s.frustumCulled = false; s.renderOrder = -2; s.visible = false; scene.add(s); return s;
}
// the hiss of rain (or the wind of a storm) out of the shared noise
function rainSound(v) {
  if (!AU.ctx || !AU.noise) return;
  if (!CYC.snd) {
    if (v < 0.02) return;
    const C = AU.ctx, src = C.createBufferSource(); src.buffer = AU.noise; src.loop = true;
    const hp = C.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 700;
    const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200;
    const g = C.createGain(); g.gain.value = 0; src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(AU.master); src.start();
    CYC.snd = { src, g };
  }
  CYC.snd.g.gain.setTargetAtTime(GAME.state === 'play' ? v * 0.07 : 0, anow(), 0.5);
}

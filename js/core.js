'use strict';
// ======================= UTILS =======================
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrapA = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const angLerp = (a, b, t) => a + wrapA(b - a) * t;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const $ = (C => id => C[id] || (C[id] = document.getElementById(id)))({});   // elements are looked up once
const _v1 = V3(), _v2 = V3(), _v3 = V3(), _q1 = new THREE.Quaternion(), _m1 = new THREE.Matrix4();
const pick = a => a[Math.floor(Math.random() * a.length)];

// seeded random + gradient noise for the landscape
let _seed = 1337;
const srand = () => { _seed = (_seed * 16807) % 2147483647; return (_seed - 1) / 2147483646; };
const PERM = new Uint8Array(512);
{ const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(srand() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]; }
function noise2(x, y) {
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255; x -= Math.floor(x); y -= Math.floor(y);
  const u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10);
  const g = (h, x, y) => { h &= 7; const a = h < 4 ? x : y, b = h < 4 ? y : x; return ((h & 1) ? -a : a) + ((h & 2) ? -2 * b : 2 * b); };
  const A = PERM[X] + Y, B = PERM[X + 1] + Y;
  return lerp(lerp(g(PERM[A], x, y), g(PERM[B], x - 1, y), u), lerp(g(PERM[A + 1], x, y - 1), g(PERM[B + 1], x - 1, y - 1), u), v) * 0.5;
}
function fbm(x, y, oct = 5) { let s = 0, a = 1, f = 1, n = 0; for (let i = 0; i < oct; i++) { s += noise2(x * f, y * f) * a; n += a; a *= 0.5; f *= 2.03; } return s / n; }
function ridged(x, y, oct = 5) { let s = 0, a = 1, f = 1, n = 0; for (let i = 0; i < oct; i++) { s += (1 - Math.abs(noise2(x * f, y * f) * 1.6)) * a; n += a; a *= 0.5; f *= 2.1; } return s / n; }

// ======================= RENDERER / SCENE =======================
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.62;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.08, 6000);
camera.rotation.order = 'YXZ';
scene.add(camera);
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
const MAXANISO = renderer.capabilities.getMaxAnisotropy();

// ---- sky: physical atmosphere, a late-afternoon sun over the mountains ----
const SUN_DIR = V3(-0.55, 0.42, 0.35).normalize();
const sky = new THREE.Sky(); sky.scale.setScalar(5000); scene.add(sky);
Object.assign(sky.material.uniforms.turbidity, { value: 6 });
sky.material.uniforms.rayleigh.value = 1.3; sky.material.uniforms.mieCoefficient.value = 0.004; sky.material.uniforms.mieDirectionalG.value = 0.85;
sky.material.uniforms.sunPosition.value.copy(SUN_DIR).multiplyScalar(1000);
// skyK dims the sky: the big war's high noon sun and grey weather would otherwise wash it out to white
// (not the sun's disc itself)
sky.material.uniforms.skyK = { value: 1 }; sky.material.uniforms.ovc = { value: 0 }; sky.material.uniforms.ovcC = { value: new THREE.Color(0.3, 0.32, 0.35) };   // ovc: a closed grey sky, down to the horizon and without a sun
// and the sky looks out from the camera, not from the map's centre: the box goes with the camera (atmo.js), and on
// the 25 km map a view from the centre turned the whole sky into one white horizon with no sun
sky.material.fragmentShader = sky.material.fragmentShader.replace('vWorldPosition - cameraPos )', 'vWorldPosition - cameraPosition )').replace('uniform vec3 up;', 'uniform vec3 up;\nuniform float skyK, ovc; uniform vec3 ovcC;').replace('gl_FragColor = vec4( retColor, 1.0 );', 'retColor *= mix( skyK, 1.0, smoothstep( 0.9995, 0.99995, cosTheta ) );\nretColor = mix( retColor, ovcC * ( 0.8 + 0.35 * clamp( direction.y, 0.0, 1.0 ) ), ovc );\ngl_FragColor = vec4( retColor, 1.0 );');
// no blinding white glare round the sun: the haze stops brightening some 50 degrees from it and only the disc is left.
// The light the sky throws on the world (skyEnv) keeps the full glow, so nothing on the ground gets darker.
const SKY_GLOW = 'hgPhase( cosTheta, mieDirectionalG )', SKY_CALM = 'hgPhase( cosTheta < 0.6 ? cosTheta : 0.8 - 0.2 * exp( ( 0.6 - cosTheta ) * 5.0 ), mieDirectionalG )';
// and the white band on the horizon is held back too, its colour kept
// With the sun well up, the haze under it must not outshine it (it looked like a second sun on the horizon): there it is
// dimmed, and the glow sits round the disc instead.
const SKY_KNEE = 'float sUp = smoothstep( 0.05, 0.3, vSunDirection.y ), hor = exp( - max( direction.y, 0.0 ) * 8.0 ), sAz = pow( max( cosTheta, 0.0 ), 2.0 ), tp = max( retColor.r, max( retColor.g, retColor.b ) ); { float lim = mix( 9.0, mix( 0.64, mix( 1.0, 0.8, sAz ), hor ), sUp ), nw = tp < lim * 0.6 ? tp : lim * 0.6 + lim * 0.4 * ( 1.0 - exp( - ( tp - lim * 0.6 ) / ( lim * 0.8 ) ) ); retColor *= mix( nw / max( tp, 0.001 ), 1.0, smoothstep( 0.9995, 0.99995, cosTheta ) ); retColor += vec3( 1.0, 0.86, 0.62 ) * sUp * ( 0.5 * pow( max( cosTheta, 0.0 ), 900.0 ) + 0.16 * pow( max( cosTheta, 0.0 ), 60.0 ) ) * ( 1.0 - ovc ) * skyK; }\n' +
  'float top = max( retColor.r, max( retColor.g, retColor.b ) ), over = max( top - 0.6, 0.0 ); retColor *= mix( ( min( top, 0.6 ) + over / ( 1.0 + over * 2.2 ) ) / max( top, 0.001 ), 1.0, smoothstep( 0.9995, 0.99995, cosTheta ) );\n';
sky.material.fragmentShader = sky.material.fragmentShader.replace(SKY_GLOW, SKY_CALM).replace('gl_FragColor = vec4( retColor, 1.0 );', SKY_KNEE + 'gl_FragColor = vec4( retColor, 1.0 );');
const skyFull = s => s.replace(SKY_CALM, SKY_GLOW).replace(SKY_KNEE, '');
const sun = new THREE.DirectionalLight(0xfff0d6, 3.2);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 600 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xbfd4f0, 0x8a6e4e, 0.55); scene.add(hemi);
scene.fog = new THREE.FogExp2(0xc9c0ae, 0.00068);
// image-based lighting from the sky itself, so metal and paint reflect the real sky colour
{
  const pm = new THREE.PMREMGenerator(renderer), sc = new THREE.Scene(), s2 = new THREE.Sky();
  s2.scale.setScalar(100); s2.material = sky.material.clone(); s2.material.uniforms = sky.material.uniforms;
  s2.material.fragmentShader = skyFull(s2.material.fragmentShader).replace('retColor, 1.0', 'retColor * 0.3, 1.0'); sc.add(s2);   // the sky light is gentler than the sky looks
  scene.environment = pm.fromScene(sc, 0, 0.1, 200).texture;
}
// keep the sun's shadow box around whatever the camera is looking at
function followSun(p) {
  sun.position.set(p.x + SUN_DIR.x * 300, p.y + SUN_DIR.y * 300, p.z + SUN_DIR.z * 300);
  sun.target.position.copy(p);
}

// ======================= TEXTURES =======================
const texLoader = new THREE.TextureLoader();
const TX = {};
function tex(key, rep = 1, srgb = true) {
  const id = key + '|' + rep;
  if (TX[id]) return TX[id];
  const t = texLoader.load(window.TEX[key]);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = MAXANISO;
  if (srgb) t.encoding = THREE.sRGBEncoding;
  return TX[id] = t;
}
function canvasTex(w, h, draw, rep = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.encoding = THREE.sRGBEncoding; t.anisotropy = MAXANISO;
  return t;
}

// ======================= INPUT =======================
const KEY = {}, MOUSE = { l: false, r: false, dx: 0, dy: 0, wheel: 0 };
let locked = false;
addEventListener('keydown', e => { if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); if (!e.repeat) onKey(e.code); KEY[e.code] = true; });
addEventListener('keyup', e => { KEY[e.code] = false; });
addEventListener('blur', () => { for (const k in KEY) KEY[k] = false; MOUSE.l = MOUSE.r = false; });
addEventListener('mousedown', e => { if (!locked) return; if (e.button === 0) MOUSE.l = true; if (e.button === 2) MOUSE.r = true; });
addEventListener('mouseup', e => { if (e.button === 0) MOUSE.l = false; if (e.button === 2) MOUSE.r = false; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousemove', e => { if (locked) { MOUSE.dx += e.movementX; MOUSE.dy += e.movementY; } });
addEventListener('wheel', e => { MOUSE.wheel += Math.sign(e.deltaY); });
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === renderer.domElement; if (!locked && GAME.state === 'play') pauseGame(); });
function lockMouse() { try { const p = renderer.domElement.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
let onKey = () => {};
// Ctrl is crouch: during a mission the browser asks before Ctrl+W closes the tab
addEventListener('beforeunload', e => { if (/Electron/.test(navigator.userAgent)) return; if (GAME.state === 'play' || GAME.state === 'pause') { e.preventDefault(); e.returnValue = ''; } });

// ======================= AUDIO =======================
// everything is synthesised; a sound far away arrives late (343 m/s), quieter and duller
const AU = { ctx: null };
function initAudio() {
  if (AU.ctx) { AU.ctx.resume(); return; }
  const C = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 0.04 });
  AU.ctx = C;
  AU.master = C.createGain(); AU.master.gain.value = 0.5;
  AU.out = C.createGain(); AU.out.gain.value = typeof CFG !== 'undefined' ? CFG.vol ?? 0.7 : 0.7;
  audioChain();
  AU.out.connect(C.destination);
  AU.scope = C.createAnalyser(); AU.scope.fftSize = 256; AU.out.connect(AU.scope); AU.probe = new Float32Array(256);
  // Windows or the browser may stop the sound (another window, headphones plugged in or asleep, a new audio device):
  // it is started again at once, and on the next key or click if that is not allowed
  C.onstatechange = () => { if (C === AU.ctx) audioWake(); };
  AU.seen = -1; AU.still = 0; AU.load = { n: 0 };
  if (!AU.watched) {
    AU.watched = true;
    for (const e of ['keydown', 'mousedown', 'pointerdown', 'focus']) window.addEventListener(e, audioWake, true);
    document.addEventListener('visibilitychange', audioWake);
    // headphones plugged in or out: the sound may stay on the device that is gone. Windows reports one change several times
    const md = navigator.mediaDevices; let tm = 0;
    if (md && md.addEventListener) md.addEventListener('devicechange', () => { clearTimeout(tm); tm = setTimeout(audioReopen, 700); });
    setInterval(audioWatch, 1000);
  }
  const len = C.sampleRate * 2, b = C.createBuffer(1, len, C.sampleRate), d = b.getChannelData(0);
  let br = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; br = (br + 0.02 * w) / 1.02; d[i] = w * 0.6 + br * 3; }
  AU.noise = b;
  // wind over the mountains
  const ws = C.createBufferSource(); ws.buffer = b; ws.loop = true; const wf = C.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 400;
  const wg = C.createGain(); wg.gain.value = 0.05; ws.connect(wf); wf.connect(wg); wg.connect(AU.master); ws.start();
  const lfo = C.createOscillator(); lfo.frequency.value = 0.09; const lg = C.createGain(); lg.gain.value = 250; lfo.connect(lg); lg.connect(wf.frequency); lfo.start();
  AU.wind = wg;
}
// loud bangs are squeezed by a limiter so they never hurt the ears; deafness only muffles the sound
function audioChain() {
  const C = AU.ctx;
  if (AU.muffle) { try { AU.master.disconnect(AU.muffle); AU.comp.disconnect(); } catch (e) {} }
  AU.muffle = C.createBiquadFilter(); AU.muffle.type = 'lowpass'; AU.muffle.frequency.value = 20000; slowRate(AU.muffle.frequency);
  const comp = AU.comp = C.createDynamicsCompressor(); comp.threshold.value = -24; comp.knee.value = 8; comp.ratio.value = 16; comp.attack.value = 0.001; comp.release.value = 0.25;
  AU.master.connect(AU.muffle); AU.muffle.connect(comp); comp.connect(AU.out);
}
function audioWake() { const C = AU.ctx; if (C && !AU.reopening && C.state !== 'running' && C.state !== 'closed') C.resume().catch(() => {}); }
// lets go of the sound device and takes it again: the browser then opens the one Windows uses now
async function audioReopen() {
  const C = AU.ctx; if (!C || AU.reopening || C.state !== 'running') return;
  AU.reopening = true;
  try { await Promise.race([C.suspend(), new Promise(r => setTimeout(r, 1000))]); } catch (e) {}
  AU.reopening = false; if (C === AU.ctx) C.resume().catch(() => {});
}
// the last resort: a new sound system. Everything that hangs on the old one is dropped and starts again by itself
function audioRebuild() {
  const old = AU.ctx; AU.ctx = null;
  for (const u of UNITS) u.voice = null;
  CYC.snd = null; COCKPIT.cur = COCKPIT.next = null; COCKPIT.last = {}; AU.busy = 0; AU.busyT = undefined; AU.muffle = AU.comp = null;
  const rx = typeof VOICE !== 'undefined' ? [...VOICE.rx].map(([id, r]) => [id, r.src.mediaStream, r.on]) : [];
  initAudio(); old.onstatechange = null; old.close().catch(() => {});
  for (const [id, stream, on] of rx) { voiceRx(id, stream); const r = VOICE.rx.get(id); r.on = on; r.gate.gain.value = on ? 1.6 : 0; }
}
// once a second: a sound that is stopped is started again; one whose clock stands still although it says it is running
// (the device is gone or hangs) is reopened, and after five seconds built anew; so is a limiter jammed by a bad sample
function audioWatch() {
  const C = AU.ctx; if (!C || C.state === 'closed') { if (C) audioRebuild(); return; }
  if (AU.reopening) return;
  if (C.state !== 'running') { audioWake(); return; }
  const t = C.currentTime; AU.still = t === AU.seen ? AU.still + 1 : 0; AU.seen = t;
  if (AU.still >= 5) { audioRebuild(); return; }
  if (AU.still === 2) { audioReopen(); return; }
  AU.scope.getFloatTimeDomainData(AU.probe);
  let bad = false; for (let i = 0; i < AU.probe.length; i++) if (!Number.isFinite(AU.probe[i])) { bad = true; break; }
  if (bad) audioChain();
}
// a filter whose pitch is moved is worked out anew for every sample; 128 samples at a time sounds the same and costs far less
function slowRate(...ps) { for (const p of ps) if (p) try { p.automationRate = 'k-rate'; } catch (e) {} }
const anow = () => AU.ctx.currentTime;
// left and right swapped in the settings (headphones or a sound card that has them the other way round)
const lrSign = () => typeof CFG !== 'undefined' && CFG.stereo === 'swap' ? -1 : 1;
const MISC_STR = {
  ru: { agmLock: 'Ракета пошла — лазер на цели, она идёт за ней', agmGo: 'Ракета пошла — лазер ведёт прицел, наведи на цель', agmNone: 'Нет цели для лазера: наведи прицел на землю или врага', flareOk: 'Ракета ушла на ловушку!', flareMiss: 'Ловушки не помогли — ракета на хвосте! Отворачивай', flareHot: 'Двигатель горячее ловушек — сбрось газ!', stereo: 'Стерео', stNorm: 'обычно', stSwap: 'поменять левый и правый' },
  uk: { agmLock: 'Ракета пішла — лазер на цілі, вона йде за нею', agmGo: 'Ракета пішла — лазер іде за прицілом, наведи на ціль', agmNone: 'Немає цілі для лазера: наведи приціл на землю або ворога', flareOk: 'Ракета пішла на пастку!', flareMiss: 'Пастки не допомогли — ракета на хвості! Відвертай', flareHot: 'Двигун гарячіший за пастки — скинь газ!', stereo: 'Стерео', stNorm: 'звичайно', stSwap: 'поміняти лівий і правий' },
  en: { agmLock: 'Missile away — laser on target, it follows it', agmGo: 'Missile away — the laser follows the crosshair, put it on a target', agmNone: 'Nothing for the laser: put the crosshair on the ground or an enemy', flareOk: 'The missile went for a flare!', flareMiss: 'Flares did not work — missile still on you! Break away', flareHot: 'Your engine is hotter than the flares — cut the throttle!', stereo: 'Stereo', stNorm: 'normal', stSwap: 'swap left and right' },
};
// a node that places a sound in the world: panned, delayed by distance, quieter and duller far away
function spot(pos, vol = 1, maxD = 2000) {
  if (!AU.ctx || !pos) return null;
  const C = AU.ctx, d = camera.position.distanceTo(pos);
  if (!(d <= maxD)) return null;   // too far, or a broken position
  // too many sounds at once (a carpet of bombs) chokes the sound card and it falls silent: then the quiet far ones
  // are left out, the more the busier it is
  const gv = vol / (1 + d / 25) ** 1.15, now = C.currentTime;
  AU.busy = Math.max(0, (AU.busy || 0) - (now - (AU.busyT ?? now)) * 40); AU.busyT = now;
  if (AU.busy > 60 && gv < 0.02 * (AU.busy - 60)) return null;
  AU.busy++;
  const g = C.createGain(), f = C.createBiquadFilter(), p = C.createStereoPanner ? C.createStereoPanner() : null;
  f.type = 'lowpass'; f.frequency.value = clamp(18000 / (1 + d / 60), 500, 18000) * (AU.loud > 0.5 ? 0.3 : AU.loud ? 0.5 : 1);   // loud bangs are duller (echo.js)
  g.gain.value = gv * (AU.loud > 0.5 ? 0.72 : AU.loud ? 0.85 : 1);
  _v1.copy(pos).sub(camera.position); const rx = Math.cos(camera.rotation.y), rz = -Math.sin(camera.rotation.y);
  const side = d > 0.5 ? (_v1.x * rx + _v1.z * rz) / d : 0;
  g.connect(f); if (p) { p.pan.value = clamp(side * 0.8 * lrSign(), -0.8, 0.8); f.connect(p); p.connect(AU.master); } else f.connect(AU.master);
  // left plugged in, the chains of sounds long over pile up until the sound card chokes: unplugged after its last sound
  g.held = 0; g.free = () => { g.disconnect(); f.disconnect(); if (p) p.disconnect(); }; queueMicrotask(() => { if (!g.held) g.free(); });
  return { n: g, t: anow() + Math.min(d / 343, 12) };
}
// Every sound costs processor time until it has died away. In a big battle hundreds of them overlap, the processor falls
// behind and the sound breaks off. Past 50 at once the quietest are left out, the more the busier it is; past 130
// only the player's own and the loud ones beside him are heard, past 200 none
function sndRoom(dst, vol) {
  const n = AU.load.n; if (n < 50) return true; if (n >= 200) return false;
  return dst === AU.master || dst === AU.out || vol * (dst.gain ? dst.gain.value : 1) >= (n < 130 ? 0.004 * (n - 50) : 1);
}
function sndCount(dst, ...nodes) { const l = AU.load; l.n++; if (dst.free) dst.held++; nodes[0].onended = () => { l.n--; for (const q of nodes) q.disconnect(); if (dst.free && !--dst.held) dst.free(); }; }
function burst(dst, t, filt, freq, q, dur, vol, att = 0.002) {
  if (!sndRoom(dst, vol)) return;
  const C = AU.ctx, s = C.createBufferSource(); s.buffer = AU.noise; s.loop = true;   // the noise is two seconds long, a rumble is longer
  const f = C.createBiquadFilter(); f.type = filt; f.frequency.value = freq; f.Q.value = q;
  const g = C.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(dst); sndCount(dst, s, f, g); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
}
function tone(dst, t, type, f0, f1, dur, vol, att = 0.003) {
  if (!sndRoom(dst, vol)) return;
  const C = AU.ctx, o = C.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
  const g = C.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dst); sndCount(dst, o, g); o.start(t); o.stop(t + dur + 0.05);
}
const SND = {
  shot(pos, kind = 'ak', near = false) {
    if (kind === 'sg') {   // a shotgun: a deep, broad thump
      const s = spot(pos, 2); if (!s) return; burst(s.n, s.t, 'lowpass', 2100, 0.6, 0.36, 1.1); burst(s.n, s.t, 'bandpass', 950, 0.7, 0.1, 0.9, 0.001); tone(s.n, s.t, 'sine', 125, 34, 0.24, 1.1);
      if (camera.position.distanceTo(pos) > 120) burst(s.n, s.t + 0.15, 'lowpass', 500, 0.5, 1.2, 0.3); return;
    }
    const s = spot(pos, kind === 'big' ? 3 : kind === 'mg' ? 2 : 1.4); if (!s) return;
    const loud = kind === 'big' ? 1.3 : 1;
    burst(s.n, s.t, 'lowpass', kind === 'big' ? 1400 : 3200, 0.7, kind === 'big' ? 0.5 : 0.22, 0.9 * loud);
    burst(s.n, s.t, 'bandpass', 1800, 0.8, 0.06, 0.8 * loud, 0.001);
    tone(s.n, s.t, 'sine', kind === 'big' ? 90 : 150, 40, kind === 'big' ? 0.35 : 0.12, 0.8 * loud);
    if (camera.position.distanceTo(pos) > 120) burst(s.n, s.t + 0.15, 'lowpass', 600, 0.5, 1.2, 0.25);   // echo from the mountains
  },
  cannon(pos) { const s = spot(pos, 5); if (!s) return; tone(s.n, s.t, 'sine', 70, 25, 0.8, 1.2); burst(s.n, s.t, 'lowpass', 900, 0.5, 1.6, 1.2); burst(s.n, s.t + 0.25, 'lowpass', 400, 0.5, 2.5, 0.4); },
  boom(pos, size = 1) {
    const s = spot(pos, 4 * size, 4000); if (!s) return;
    tone(s.n, s.t, 'sine', 60, 18, 1.2 + size * 0.5, 1.3);
    burst(s.n, s.t, 'lowpass', 1200, 0.4, 1.5 + size, 1.3);
    burst(s.n, s.t + 0.05, 'lowpass', 300, 0.6, 3 + size, 0.7, 0.05);
    burst(s.n, s.t + 0.4, 'lowpass', 250, 0.5, 3.5, 0.35, 0.2);   // the rumble rolling back from the slopes
  },
  whoosh(pos) { const s = spot(pos, 1.2); if (!s) return; burst(s.n, s.t, 'bandpass', 900, 1.5, 0.9, 0.7, 0.05); },
  crack(pos) { const s = spot(pos, 0.6, 60); if (!s) return; burst(s.n, s.t, 'highpass', 3000, 0.7, 0.05, 0.6, 0.001); },   // a bullet passing close
  ric(pos) { const s = spot(pos, 0.5, 150); if (!s) return; tone(s.n, s.t, 'sine', rand(1800, 3500), rand(500, 900), 0.25, 0.25); },
  hit(pos) { const s = spot(pos, 0.5, 200); if (!s) return; burst(s.n, s.t, 'bandpass', 2500, 2, 0.05, 0.5); },
  clank(pos) { const s = spot(pos, 0.7, 200); if (!s) return; tone(s.n, s.t, 'square', 700, 300, 0.08, 0.3); burst(s.n, s.t, 'bandpass', 4000, 3, 0.08, 0.4); },
  click() { if (!AU.ctx) return; const t = anow(); tone(AU.master, t, 'square', 1200, 800, 0.03, 0.15); },
  reload() { if (!AU.ctx) return; const t = anow(); burst(AU.master, t, 'bandpass', 2500, 3, 0.06, 0.4); burst(AU.master, t + 0.9, 'bandpass', 1800, 3, 0.08, 0.5); burst(AU.master, t + 1.6, 'bandpass', 3000, 3, 0.05, 0.5); },
  beep(f = 880, d = 0.08) { if (!AU.ctx) return; tone(AU.master, anow(), 'square', f, f, d, 0.12); },
  hurt() { if (!AU.ctx) return; const t = anow(); burst(AU.master, t, 'lowpass', 500, 1, 0.25, 0.6); },
};
// a running engine, rotor or jet: a looping voice whose pitch and volume follow the vehicle
function loopVoice(kind) {
  if (!AU.ctx) return null;
  const C = AU.ctx, g = C.createGain(); g.gain.value = 0;
  const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 800;
  const p = C.createStereoPanner ? C.createStereoPanner() : null;
  g.connect(f); if (p) { f.connect(p); p.connect(AU.master); } else f.connect(AU.master);
  slowRate(f.frequency, p && p.pan);
  const v = { g, f, p, kind, oscs: [] };
  if (kind === 'rotor') {
    const n = C.createBufferSource(); n.buffer = AU.noise; n.loop = true; const bp = C.createBiquadFilter(); bp.type = 'lowpass'; bp.frequency.value = 500;
    const am = C.createGain(); am.gain.value = 0.5; const lfo = C.createOscillator(); lfo.type = 'sawtooth'; lfo.frequency.value = 18; const lg = C.createGain(); lg.gain.value = 0.5;
    lfo.connect(lg); lg.connect(am.gain); n.connect(bp); bp.connect(am); am.connect(g); n.start(); lfo.start(); v.oscs.push(n, lfo); v.rate = lfo.frequency;
    const t = C.createOscillator(); t.type = 'sawtooth'; t.frequency.value = 110; const tg = C.createGain(); tg.gain.value = 0.05; t.connect(tg); tg.connect(g); t.start(); v.oscs.push(t); v.pitch = t.frequency;
  } else if (kind === 'jet') {
    const n = C.createBufferSource(); n.buffer = AU.noise; n.loop = true; const bp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1200; bp.Q.value = 0.4;
    n.connect(bp); bp.connect(g); n.start(); v.oscs.push(n); v.pitch = bp.frequency;
    const t = C.createOscillator(); t.type = 'triangle'; t.frequency.value = 2400; const tg = C.createGain(); tg.gain.value = 0.04; t.connect(tg); tg.connect(g); t.start(); v.oscs.push(t);
  } else {
    const o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 40; const o2 = C.createOscillator(); o2.type = 'square'; o2.frequency.value = 41.5;
    const og = C.createGain(); og.gain.value = 0.35; o.connect(og); o2.connect(og); og.connect(g); o.start(); o2.start(); v.oscs.push(o, o2); v.pitch = o.frequency; v.pitch2 = o2.frequency;
    const n = C.createBufferSource(); n.buffer = AU.noise; n.loop = true; const nf = C.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 300; const ng = C.createGain(); ng.gain.value = 0.3;
    n.connect(nf); nf.connect(ng); ng.connect(g); n.start(); v.oscs.push(n);
  }
  return v;
}
function setVoice(v, pos, vol, rate) {
  if (!v) return;
  const d = camera.position.distanceTo(pos), t = anow(); if (!isFinite(d + vol + (rate || 0))) return;
  v.g.gain.setTargetAtTime(vol / (1 + d / 30) ** 1.1, t, 0.1);
  v.f.frequency.setTargetAtTime(clamp(9000 / (1 + d / 80), 300, 9000), t, 0.1);
  if (v.p) { _v1.copy(pos).sub(camera.position); const rx = Math.cos(camera.rotation.y), rz = -Math.sin(camera.rotation.y); v.p.pan.setTargetAtTime(d > 1 ? clamp((_v1.x * rx + _v1.z * rz) / d * lrSign(), -0.8, 0.8) : 0, t, 0.1); }
  if (v.kind === 'rotor') { v.rate.setTargetAtTime(15 + rate * 6, t, 0.2); v.pitch.setTargetAtTime(90 + rate * 40, t, 0.2); }
  else if (v.kind === 'jet') v.pitch.setTargetAtTime(700 + rate * 1400, t, 0.2);
  else { v.pitch.setTargetAtTime(32 + rate * 45, t, 0.15); v.pitch2.setTargetAtTime(33 + rate * 46, t, 0.15); }
}
function killVoice(v) { if (!v) return; try { v.g.gain.setTargetAtTime(0, anow(), 0.1); v.oscs.forEach(o => o.stop(anow() + 0.5)); setTimeout(() => (v.p || v.f).disconnect(), 700); } catch (e) {} }

// ======================= GAME STATE =======================
const GAME = { state: 'menu', side: 'sov', mission: null, t: 0, lang: 'en' };

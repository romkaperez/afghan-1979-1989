'use strict';
// ======================= THE LAST BOMB =======================
// The first of the two biggest bombs (tsar.js) has been dropped: it comes down on the target. White light, a fireball a
// kilometre across, a mushroom to the clouds, then the shock wave rolls over the player and the war is over: won or lost.
const DOOM = { D: 4600, fall: 11, wave: 9, air: 400, b: null, sm: null, fi: null };
function doomStart(side, X, Z) {   // called on every player's computer: this side was the first to drop
  const M = MISSION, K = M && M.nk; if (!K || M.ended || DOOM.b) return;
  // the camera will circle round it at D metres (less with a short draw distance: then the whole scene is made smaller)
  const D = Math.min(DOOM.D, camera.far * 0.68), k = D / DOOM.D;
  if (!DOOM.sm) { DOOM.sm = new PSys(1500, smokeTex, false); DOOM.fi = new PSys(700, puffTex, true); for (const p of [DOOM.sm, DOOM.fi]) p.mat.uniforms.fogD = { value: 0 }; }
  // the one real bomb: it leaves the aircraft that carried it, nose forward, then hangs nose down under its parachute
  const h = heightAt(X, Z), at = V3(X, h, Z), g = tsarMesh(...(side === 'muj' ? [0.64, 3.8, 0x6b7068] : [1.05, 8, 0x5a6058])), chute = new THREE.Group(), R = side === 'muj' ? 9 : 14, L = R * 2.6; let from = null, bd = 2500;
  for (const u of UNITS) if (u.side === side && u.type === tsPlane(side) && u.alive) { const d = Math.hypot(u.pos.x - X, u.pos.z - Z); if (d < bd) { bd = d; from = u; } }
  const y1 = h + DOOM.air * k, p0 = from ? V3(0, -3.2, 0).applyEuler(from.root.rotation).add(from.pos) : V3(X, y1 + 800, Z); p0.y = Math.max(p0.y, y1 + 60);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(R, 24, 8, 0, 6.283, 0, 1.45), linMat(new THREE.MeshStandardMaterial({ color: 0xd8d2c0, side: THREE.DoubleSide, roughness: 1 }))); canopy.rotation.x = Math.PI / 2; canopy.position.z = L - R; chute.add(canopy);
  const ln = []; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ln.push(0, 0, 4, Math.cos(a) * R, Math.sin(a) * R, L - R); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(ln, 3)); chute.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x4a463c }))); chute.scale.setScalar(0.02); g.add(chute);
  g.rotation.order = 'YXZ'; g.rotation.y = from ? from.yaw : 0; g.position.copy(p0); scene.add(g);
  const mark = document.createElement('div'); mark.style.cssText = 'position:absolute;transform:translate(0,-50%);font:700 18px sans-serif;color:#ff5a3c;text-shadow:0 0 6px #000;white-space:nowrap;pointer-events:none'; $('hud').appendChild(mark);
  DOOM.b = { p0, y1, chute, fall: clamp((p0.y - y1) / 70, DOOM.fall, DOOM.fall * 1.7), M, t: 0, k, D, at, real: V3(X, h, Z), side, g, mark, win: M.win, fail: M.fail, n: 0, m: 0, w: 0 };
  M.win = M.fail = () => {}; K.over = true;   // from here nobody can win any more
  HUD.radio(tr(side === PL.side ? 'tsWinR' : 'tsLoseR')); nkSiren();
  if (AU.ctx) tone(AU.master, anow() + 1, 'sine', 1500, 260, DOOM.fall, 0.05, 0.5);
}
function doomClear() {
  const B = DOOM.b; if (!B) return; DOOM.b = null; B.mark.remove(); $('hud').style.opacity = '';
  for (const o of [B.g, B.ball, B.dome]) if (o) { scene.remove(o); o.traverse(m => { if (m.isMesh) { if (m.geometry !== SPH) m.geometry.dispose(); m.material.dispose(); } }); }
  for (const p of [DOOM.sm, DOOM.fi]) { p.n = 0; p.update(0); }
}
function doomBlast(B) {
  const { at, k } = B; scene.remove(B.g); B.a0 = Math.atan2(camera.position.x - at.x, camera.position.z - at.z); if (PL.fiber) PL.fiber.t = 1e3; B.mark.style.display = 'none'; $('hud').style.opacity = 0; NK_FX.flash = 2.4; CAM.shake = Math.max(CAM.shake, 0.8);
  B.ball = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: 0xfff4d8, transparent: true, fog: false, depthWrite: false })); B.ball.position.copy(at); B.ball.renderOrder = 1; scene.add(B.ball);
  B.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { a: { value: 1 } },
    vertexShader: 'varying float f; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); f = 1.0 - abs(dot(n, normalize(p.xyz))); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying float f; uniform float a; void main(){ gl_FragColor = vec4(1.0, 0.95, 0.86, a * (0.04 + 0.6 * f * f * f * f)); }' }));
  B.dome.position.copy(at); B.dome.renderOrder = 4; scene.add(B.dome);
  flashLight(V3(at.x, at.y + 1500 * k, at.z), 450, 14000, 4);
  if (AU.ctx) { const n = anow(); burst(AU.master, n, 'lowpass', 90, 0.6, DOOM.wave, 0.9, 0.05); tone(AU.master, n, 'sine', 55, 20, 3, 0.9, 0.02); }
}
// the shock wave is here: the war is over
function doomHit(B) {
  B.hit = true; CAM.shake = 5; NK_FX.flash = Math.max(NK_FX.flash, 0.7); PL.deaf = Math.max(PL.deaf, 3);
  if (AU.ctx) { const t = anow(); burst(AU.master, t, 'lowpass', 140, 0.6, 9, 2, 0.02); burst(AU.master, t, 'lowpass', 1000, 0.5, 2.4, 1.4, 0.004); tone(AU.master, t, 'sine', 44, 15, 6, 1.6, 0.02); }
  B.M.win = B.win; B.M.fail = B.fail; if (B.side === PL.side) B.M.win(); else B.M.fail(tr('nkEnd'));
  if (MP.client) return;
  const L = UNITS.filter(u => u.alive && !u.isPlayer && !u.player && !u.inVeh && !u.mirror && !u.remote && !u.rplayer).map(u => [u, u.pos.distanceTo(B.real)]).filter(q => q[1] < 3500).sort((a, b) => a[1] - b[1]).slice(0, 40);
  for (const [u] of L) damage(u, 1e5, 'blast', null, 'body', V3().copy(u.pos).sub(B.at).normalize());
}
function doomTick(dt) {
  const B = DOOM.b; if (!B) return; if (MISSION !== B.M) { doomClear(); return; }
  B.t += dt; const { at, k } = B, t = B.t - B.fall, S = DOOM.sm, F = DOOM.fi; S.mat.uniforms.fogD.value = F.mat.uniforms.fogD.value = FOGD.value * 0.3;
  if (!B.M.ended) for (const s of ['sov', 'muj']) B.M.tickets[s] = Math.max(1, B.M.tickets[s]);
  if (t < 0) {
    const q = B.t / B.fall, w = smooth(0.9, 2.6, B.t), e = (1 - Math.exp(-B.t / 2.2)) / (1 - Math.exp(-B.fall / 2.2)), g = B.g;
    g.position.set(lerp(B.p0.x, at.x, e), lerp(B.p0.y, B.y1, q * q * 1.12 / (q + 0.12)), lerp(B.p0.z, at.z, e));
    g.rotation.x = -Math.PI / 2 * smooth(0.5, 2.8, B.t) + Math.sin(B.t * 1.7) * 0.05 * w; g.rotation.z = Math.cos(B.t * 1.3) * 0.05 * w; B.chute.scale.set(0.02 + 0.98 * w, 0.02 + 0.98 * w, 0.15 + 0.85 * smooth(0.6, 1.6, B.t));
    const s = toScreen(B.g.position); if (s && !s.off) { B.mark.style.display = 'block'; B.mark.style.left = s.x + 24 + 'px'; B.mark.style.top = s.y + 'px'; B.mark.textContent = '☢ ' + tr(B.side === 'muj' ? 'doomB' : 'doomM') + ' · ' + Math.ceil(-t); } else B.mark.style.display = 'none';
    return;
  }
  if (!B.ball) doomBlast(B);
  // the fireball swells and climbs, then dies down inside the cap
  const top = 400 + 1550 * (1 - Math.exp(-t / 7)), R = 1050 * (1 - Math.exp(-t / 1.3)), hot = clamp(1 - t / 6, 0, 1);
  B.ball.visible = hot > 0; B.ball.position.y = at.y + top * k; B.ball.scale.setScalar(Math.max(1, R * k)); B.ball.material.opacity = Math.min(1, hot * 1.6); B.ball.material.color.setRGB(1, 0.35 + 0.6 * hot * hot, 0.1 + 0.75 * hot ** 4);
  const r1 = B.D * t / DOOM.wave; B.dome.scale.setScalar(Math.max(1, r1)); B.dome.material.uniforms.a.value = clamp(1.3 - t / DOOM.wave, 0, 1); B.dome.visible = t < DOOM.wave * 1.3;
  // the stem
  while (B.n < Math.min(420, t * 45)) {
    B.n++; const a = rand(0, 6.28), h = rand(0, top - 200), r = rand(0, 230 + 500 * Math.max(0, 1 - h / 700));
    S.add(at.x + Math.cos(a) * r * k, at.y + h * k, at.z + Math.sin(a) * r * k, 0, rand(20, 60) * k, 0, 90, 260 * k, rand(480, 640) * k, t < 6 ? 0x9a5a34 : 0x54463c, 0x8a7a6a, 0.85, 0.3, 0.1, 0);
  }
  // the cap: a rolling ring, lit from below
  while (t > 2 && B.m < Math.min(800, (t - 2) * 75)) {
    B.m++; const a = rand(0, 6.28), W = 850 + 850 * Math.min(1, (t - 2) / 9), q = Math.sqrt(Math.random()), r = W * q, h = top + rand(-0.12, 0.42) * W * Math.sqrt(1.05 - q * q), v = rand(15, 45) * k, low = h < top + 100;
    S.add(at.x + Math.cos(a) * r * k, at.y + h * k, at.z + Math.sin(a) * r * k, Math.cos(a) * v, rand(5, 30) * k, Math.sin(a) * v, 90, 330 * k, rand(700, 950) * k, low ? 0xa85a2c : 0x7a6250, low ? 0x5a4a40 : 0xb0a498, 0.9, 0.35, 0.08, 0);
    if (t < 13 && B.m % 2 === 0) F.add(at.x + Math.cos(a) * r * 0.75 * k, at.y + (top + rand(-250, 150)) * k, at.z + Math.sin(a) * r * 0.75 * k, 0, 30 * k, 0, rand(4, 9), 350 * k, 620 * k, 0xffb860, 0x982c04, 0.55, 0, 0.1, 0);
  }
  // the wall of dust that runs along the ground
  if (t < DOOM.wave * 1.2) for (B.w += dt * 60; B.w >= 1; B.w--) {
    const a = Math.atan2(camera.position.z - at.z, camera.position.x - at.x) + rand(-1.3, 1.3), x = at.x + Math.cos(a) * r1, z = at.z + Math.sin(a) * r1, v = B.D / DOOM.wave * 0.6;
    S.add(x, heightAt(x, z) + 40 * k, z, Math.cos(a) * v, 15, Math.sin(a) * v, rand(3, 5), 120 * k, 330 * k, 0xcdb28a, 0xb49c7c, 0.75, 0, 0.5, 0);
  }
  if (!B.hit && t > 2) CAM.shake = Math.max(CAM.shake, 0.25);
  if (t >= DOOM.wave && !B.hit) doomHit(B);
}
const _doomAtmo = updateAtmo;
updateAtmo = function (dt) { _doomAtmo(dt); if (GAME.state === 'pause' && !MP.on || !DOOM.b) return; doomTick(dt); if (DOOM.b) { DOOM.sm.update(dt); DOOM.fi.update(dt); } };
// until the blast everyone goes on as he was; at the flash the camera leaves him and slowly circles round the mushroom
function doomOrbit() {
  const B = DOOM.b, t = B ? B.t - B.fall : -1; if (!B || t < 0 || !B.ball) return false;
  const c = camera, k = B.k, a = B.a0 + t * 0.055, y = B.at.y + (900 + 500 * smooth(0, 25, t)) * k, x = B.at.x + Math.sin(a) * B.D, z = B.at.z + Math.cos(a) * B.D;
  c.position.set(x, Math.max(y, heightAt(x, z) + 120), z); c.rotation.z = 0; c.lookAt(B.at.x, B.at.y + (700 + 650 * smooth(0, 9, t)) * k, B.at.z);
  if (CAM.shake > 0) { const s = CAM.shake * 0.004; c.rotation.x += rand(-s, s); c.rotation.y += rand(-s, s); }
  if (c.fov !== 62) { c.fov = 62; c.updateProjectionMatrix(); } if (VIEW.root) VIEW.root.visible = false; c.updateMatrixWorld(); return true;
}
const _doomSonic = updateSonic;
updateSonic = function (dt) { _doomSonic(dt); doomOrbit(); };       // before the grass, the sky and the sounds are placed round the camera
const _doomFrame = renderFrame;
renderFrame = function (dt) { doomOrbit(); _doomFrame(dt); };
// nobody dies unseen while the camera is away
const doomSafe = u => DOOM.b && DOOM.b.ball && u && (u === PL.body || u === PL.veh);
const _doomDmg = damage; damage = function (u, ...a) { if (!doomSafe(u)) return _doomDmg(u, ...a); };
const _doomKill = kill; kill = function (u, ...a) { if (!doomSafe(u)) return _doomKill(u, ...a); };
const _doomClear = clearWorld;
clearWorld = function () { doomClear(); _doomClear(); };

Object.assign(NUKE_STR.ru, { doomM: 'ЦАРЬ-БОМБА' });
Object.assign(NUKE_STR.uk, { doomM: 'ЦАР-БОМБА' });
Object.assign(NUKE_STR.en, { doomM: 'TSAR BOMBA' });

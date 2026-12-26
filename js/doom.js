'use strict';
// ======================= THE LAST BOMB =======================
// The first of the two biggest bombs (tsar.js) has been dropped: it comes down on the target. White light, a fireball a
// kilometre across, a mushroom to the clouds, then the shock wave rolls over the player and the war is over: won or lost.
const DOOM = { D: 4500, fall: 9, wave: 7, H: 2300, air: 700, b: null, sm: null, fi: null };
function doomStart(side, X, Z) {   // called on every player's computer: this side was the first to drop
  const M = MISSION, K = M && M.nk; if (!K || M.ended || DOOM.b) return;
  // a blast beyond the edge of the picture is drawn nearer and smaller, so that it looks as big as it should
  const me = camera.position, dist = Math.hypot(X - me.x, Z - me.z), far = camera.far * 0.6, fly = !!PL.veh && isAir(PL.veh) && !PL.veh.onGear, near = clamp(Math.max(dist, fly ? 2300 : 0) / 3500, 0.5, 1), k = dist > far ? far / dist : 1, D = Math.max(1500, dist * k), x = me.x + (X - me.x) * k, z = me.z + (Z - me.z) * k;
  if (!DOOM.sm) { DOOM.sm = new PSys(1500, smokeTex, false); DOOM.fi = new PSys(700, puffTex, true); for (const p of [DOOM.sm, DOOM.fi]) p.mat.uniforms.fogD = { value: 0 }; }
  const g = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: 0x4c5348, roughness: 0.6, metalness: 0.3, fog: false }), red = new THREE.MeshBasicMaterial({ color: 0xd8402a, fog: false });
  const add = (geo, mat, y, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.rotation.y = ry; g.add(m); return m; };
  add(new THREE.CylinderGeometry(42, 42, 150, 28), dark, 0); add(new THREE.SphereGeometry(42, 28, 14), dark, -75).scale.y = 1.3; add(new THREE.CylinderGeometry(43, 43, 12, 28), red, -45); add(new THREE.CylinderGeometry(20, 42, 90, 28), dark, 120);
  for (let i = 0; i < 2; i++) add(new THREE.BoxGeometry(130, 60, 5), dark, 140, i * Math.PI / 2 + 0.6);
  g.scale.setScalar(k * near); scene.add(g);
  const mark = document.createElement('div'); mark.style.cssText = 'position:absolute;transform:translate(0,-50%);font:700 18px sans-serif;color:#ff5a3c;text-shadow:0 0 6px #000;white-space:nowrap;pointer-events:none'; $('hud').appendChild(mark);
  const h = heightAt(X, Z), at = V3(x, k < 1 ? me.y + (h - me.y) * k : h, z); DOOM.b = { M, t: 0, k: k * near, D, at, real: V3(X, h, Z), side, g, mark, win: M.win, fail: M.fail, n: 0, m: 0, w: 0 };
  g.position.set(x, at.y + DOOM.H * k * near, z); if (PL.veh && PL.cam === 'fp') PL.cam = 'tp';
  M.win = M.fail = () => {}; K.over = true;   // from here nobody can win any more
  HUD.radio(tr(side === PL.side ? 'tsWinR' : 'tsLoseR')); nkSiren();
  if (AU.ctx) tone(AU.master, anow() + 1, 'sine', 1500, 260, DOOM.fall - 1, 0.13, 0.5);
}
function doomClear() {
  const B = DOOM.b; if (!B) return; DOOM.b = null; B.mark.remove(); $('hud').style.opacity = '';
  for (const o of [B.g, B.ball, B.dome]) if (o) { scene.remove(o); o.traverse(m => { if (m.isMesh) { if (m.geometry !== SPH) m.geometry.dispose(); m.material.dispose(); } }); }
  for (const p of [DOOM.sm, DOOM.fi]) { p.n = 0; p.update(0); }
}
function doomBlast(B) {
  const { at, k } = B; scene.remove(B.g); B.mark.style.display = 'none'; $('hud').style.opacity = 0; NK_FX.flash = 2.4; CAM.shake = Math.max(CAM.shake, 0.8);
  B.ball = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: 0xfff4d8, transparent: true, fog: false, depthWrite: false })); B.ball.position.copy(at); B.ball.renderOrder = 1; scene.add(B.ball);
  B.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { a: { value: 1 } },
    vertexShader: 'varying float f; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); f = 1.0 - abs(dot(n, normalize(p.xyz))); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying float f; uniform float a; void main(){ gl_FragColor = vec4(1.0, 0.95, 0.86, a * (0.04 + 0.6 * f * f * f * f)); }' }));
  B.dome.position.copy(at); B.dome.renderOrder = 4; scene.add(B.dome);
  flashLight(V3(at.x, at.y + 1500 * k, at.z), 700, 14000, 7);
  if (AU.ctx) burst(AU.master, anow(), 'lowpass', 70, 0.6, DOOM.wave, 0.5, 2);
}
// the shock wave is here: the war is over
function doomHit(B) {
  B.hit = true; CAM.shake = 5; NK_FX.flash = Math.max(NK_FX.flash, 0.7); PL.deaf = Math.max(PL.deaf, 3);
  if (AU.ctx) { const t = anow(); burst(AU.master, t, 'lowpass', 140, 0.6, 9, 2, 0.02); burst(AU.master, t, 'lowpass', 1000, 0.5, 2.4, 1.4, 0.004); tone(AU.master, t, 'sine', 44, 15, 6, 1.6, 0.02); }
  const c = camera.position; B.M.win = B.win; B.M.fail = B.fail; if (B.side === PL.side) B.M.win(); else B.M.fail(tr('nkEnd'));
  for (let i = 0; i < 120; i++) { const a = rand(0, 6.28), r = rand(5, 130), x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, d = V3(c.x - B.at.x, 0, c.z - B.at.z).normalize().multiplyScalar(rand(50, 120)); SMOKE.add(x, heightAt(x, z) + rand(0, 14), z, d.x, rand(2, 12), d.z, rand(3, 6), 10, rand(40, 80), 0xc0a884, 0xb09a80, 0.7, 0, 0.4, 0); }
  if (MP.client) return;
  const L = UNITS.filter(u => u.alive && !u.isPlayer && !u.player && !u.inVeh && !u.mirror && !u.remote && !u.rplayer).map(u => [u, u.pos.distanceTo(B.real)]).filter(q => q[1] < 3500).sort((a, b) => a[1] - b[1]).slice(0, 40);
  for (const [u] of L) damage(u, 1e5, 'blast', null, 'body', V3().copy(u.pos).sub(B.at).normalize());
}
function doomTick(dt) {
  const B = DOOM.b; if (!B) return; if (MISSION !== B.M) { doomClear(); return; }
  B.t += dt; const { at, k } = B, t = B.t - DOOM.fall, S = DOOM.sm, F = DOOM.fi; S.mat.uniforms.fogD.value = F.mat.uniforms.fogD.value = FOGD.value * 0.3;
  if (!B.M.ended) for (const s of ['sov', 'muj']) B.M.tickets[s] = Math.max(1, B.M.tickets[s]);
  if (t < 0) {
    const q = B.t / DOOM.fall; B.g.position.y = at.y + (DOOM.H + (DOOM.air - DOOM.H) * q * (0.6 + 0.4 * q)) * k; B.g.rotation.y += dt * 0.4; B.g.scale.setScalar(k * (0.12 + 0.88 * Math.min(1, q * 1.3)));   // it grows as it comes
    const s = toScreen(B.g.position); if (s && !s.off) { B.mark.style.display = 'block'; B.mark.style.left = s.x + 40 + 'px'; B.mark.style.top = s.y + 'px'; B.mark.textContent = '☢ ' + tr(B.side === 'muj' ? 'doomB' : 'doomM') + ' · ' + Math.ceil(-t); } else B.mark.style.display = 'none';
    return;
  }
  if (!B.ball) doomBlast(B);
  // the fireball swells and climbs, then dies down inside the cap
  const top = 700 + 1250 * (1 - Math.exp(-t / 7)), R = 1050 * (1 - Math.exp(-t / 1.3)), hot = clamp(1 - t / 16, 0, 1);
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
// the camera turns to the bomb by itself: from a machine it steps back so that the machine stands before the blast
const _doomFrame = renderFrame, _dmT = V3(), _dmP = V3(), _dmM = new THREE.Matrix4(), _dmQ = new THREE.Quaternion(), _dmQ0 = new THREE.Quaternion();
renderFrame = function (dt) {
  const B = DOOM.b; if (!B || GAME.state === 'pause' || PL.fiber) return _doomFrame(dt);
  const w = smooth(0.6, 2.2, B.t), c = camera, t = B.t - DOOM.fall; if (w <= 0) return _doomFrame(dt);
  _dmT.copy(B.at); _dmT.y += (t < 0 ? lerp(DOOM.H, DOOM.air, B.t / DOOM.fall) : 700 + 700 * Math.min(1, t / 8)) * B.k * 0.8;
  const u = PL.veh; _dmQ0.copy(c.quaternion); _dmP.copy(c.position);
  if (u && u.root) {
    const p = u.root.position, dx = p.x - B.at.x, dz = p.z - B.at.z, L = Math.hypot(dx, dz) || 1, R = Math.max(9, u.m.half.z * 2.6);
    _dmP.set(p.x + dx / L * R, p.y + Math.max(3.5, R * 0.3), p.z + dz / L * R); _dmP.y = Math.max(_dmP.y, heightAt(_dmP.x, _dmP.z) + 2); c.position.lerp(_dmP, w);
  }
  _dmM.lookAt(c.position, _dmT, c.up); _dmQ.setFromRotationMatrix(_dmM); c.quaternion.copy(_dmQ0).slerp(_dmQ, w); if (CAM.shake > 0) c.rotateZ(rand(-1, 1) * CAM.shake * 0.006);
  c.updateMatrixWorld(); _doomFrame(dt);
};
const _doomClear = clearWorld;
clearWorld = function () { doomClear(); _doomClear(); };

Object.assign(NUKE_STR.ru, { doomM: 'ЦАРЬ-БОМБА' });
Object.assign(NUKE_STR.uk, { doomM: 'ЦАР-БОМБА' });
Object.assign(NUKE_STR.en, { doomM: 'TSAR BOMBA' });

'use strict';
// ======================= THE BLAST WAVE =======================
// Every explosion sends out a front that runs at its real speed: faster than sound while it is strong, 343 m/s when it has
// weakened. Its overpressure falls with distance by Sadovsky's formula from the weight of the charge, never to nothing at once.
// The noise, the shaking and the push come when the front reaches the camera; from a big charge the ground trembles first.
const BW = { L: [], q: [], c: 343, vs: 2200, nuke: 1e7, W: 0, sway: 0, st: 0, geo: null };
const bwTNT = size => size >= 14 ? 4500 : 0.1 * size ** 3.7;                                              // kg of TNT behind an explosion of this size
const bwP = (W, d) => { const z = Math.max(0.8, d / Math.cbrt(W)); return 84 / z + 270 / (z * z) + 700 / (z * z * z); };   // overpressure, kPa
const bwV = (W, r) => BW.c * Math.sqrt(1 + 6 / 7 * bwP(W, r) / 101);                                        // the speed of the front, m/s
function blastWave(p, size) {
  const W = BW.W || bwTNT(size), big = W > 25; BW.W = 0;
  if (BW.L.length > 160) BW.L.shift().off();
  const w = { p: V3().copy(p), W, size, big, r: Math.cbrt(W) * 0.8, t: 0, heard: false, pre: W < 400, m: null, off() { if (this.m) { scene.remove(this.m); this.m.material.dispose(); this.m = null; } } };
  if (W > 90) {
    if (!BW.geo) BW.geo = new THREE.SphereGeometry(1, 64, 32);
    w.m = new THREE.Mesh(BW.geo, shockMat()); w.m.material.uniforms.col.value.setRGB(0.95, 0.93, 0.88); w.m.position.copy(p); w.m.scale.setScalar(w.r); w.m.frustumCulled = false; scene.add(w.m);
  }
  BW.L.push(w); if (!big) SND.boom(p, size);
}
function bwShake(a, tau) { if (a > 0.03) BW.q.push({ a, tau, t: 0 }); }
// the front is here
function bwHit(w, d) {
  const c = camera.position;
  if (!w.big) { CAM.shake = Math.max(CAM.shake, clamp(w.size * 6 / (d + 3), 0, 1.6)); return; }
  const k = Math.cbrt(w.W), open = losClear(c, V3(w.p.x, w.p.y + 3 + k * 0.7, w.p.z)) ? 1 : 0.5, P = bwP(w.W, d) * open;   // a hill in between takes half of it
  bwShake(Math.min(4.5, 1.25 * P ** 0.38) * Math.min(1, 0.35 + k / 18), 0.45 + k * 0.016); bwSound(w, d, P);
  if (!PL.body || !PL.body.alive || DOOM.b && DOOM.b.ball) return;
  if (P > 4) PL.deaf = Math.max(PL.deaf, Math.min(3, P / 14));
  if (P > 6) { BW.sway = Math.min(1, P / 50); BW.st = 0; }
  if (P > 9 && !PL.veh && !PL.ride && !PL.armor && !PL.proneT) {   // knocked back off his feet
    const f = Math.min(1, P / 55), v = V3(c.x - w.p.x, 0, c.z - w.p.z).normalize(); PL.body.vel.addScaledVector(v, 9 * f); PL.vy = Math.max(PL.vy, 3.5 * f); PL.onGround = false; PL.pitch = clamp(PL.pitch + 0.3 * f, -1.4, 1.4);
  }
}
// The blasts have a way out of their own: a limiter, then a soft clip that packs them up to full volume and gives the bass
// overtones small speakers can play. Everything else steps back for a moment (BW.duck), so the blast stands out.
function bwBus(C) {
  if (BW.bus && BW.bus.context === C) return BW.bus;
  const l = BW.bus = C.createDynamicsCompressor(), dr = C.createGain(), sh = C.createWaveShaper(), n = 1025, a = new Float32Array(n);
  l.threshold.value = -14; l.knee.value = 6; l.ratio.value = 14; l.attack.value = 0.004; l.release.value = 0.25;
  for (let i = 0; i < n; i++) a[i] = Math.tanh((i / (n - 1) * 2 - 1) * 3) / Math.tanh(3);
  sh.curve = a; dr.gain.value = 0.75; l.connect(dr); dr.connect(sh); sh.connect(AU.out);
  return l;
}
const _bwChain = audioChain;
audioChain = function () {
  _bwChain(); const C = AU.ctx; if (!BW.duck || BW.duck.context !== C) { BW.duck = C.createGain(); BW.duck.connect(AU.out); }
  AU.comp.disconnect(); AU.comp.connect(BW.duck);
};
function bwDuck(k, T) { const C = AU.ctx, g = BW.duck && BW.duck.context === C && BW.duck.gain; if (!g) return; const t = C.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(1 - k, t, 0.01); g.setTargetAtTime(1, t + T, T * 0.6); }
// shells, grenades and rockets go the same way
const _bwBoom = SND.boom;
SND.boom = function (pos, size = 1) {
  const C = AU.ctx, m = AU.master; if (!C || !AU.out) return;
  if (!BW.small || BW.small.context !== C) { BW.small = C.createGain(); BW.small.gain.value = 0.8; BW.small.connect(bwBus(C)); }
  AU.master = BW.small; try { _bwBoom.call(SND, pos, size); } finally { AU.master = m; }
};
// crack, roar, the long rumble and what comes back from the mountains. It goes past the deafness filter: the ears ring after it, not during it
function bwSound(w, d, P) {
  const C = AU.ctx; if (!C || !AU.out || P < 0.03) return;
  bwBus(C);
  const t = anow(), k = Math.cbrt(w.W), v = clamp(1.15 * P ** 0.62, 0.04, 3.2), T = clamp(1.6 + k * 0.05 + d / 1500, 2, 14);   // the farther, the longer it rolls
  const g = C.createGain(), pn = C.createStereoPanner ? C.createStereoPanner() : null; g.gain.value = v * 0.8;
  if (pn) { const x = w.p.x - camera.position.x, z = w.p.z - camera.position.z, q = d > 1 ? (x * Math.cos(camera.rotation.y) - z * Math.sin(camera.rotation.y)) / d : 0; pn.pan.value = clamp(q * 0.5 * lrSign(), -0.5, 0.5); g.connect(pn); pn.connect(BW.bus); } else g.connect(BW.bus);
  setTimeout(() => { g.disconnect(); if (pn) pn.disconnect(); }, (T * 1.5 + 6) * 1000);
  if (v > 0.6) bwDuck(Math.min(0.65, v * 0.25), Math.min(3.5, T * 0.3));
  const hi = clamp(5200 / (1 + d / 700), 700, 5200);   // the air takes the high notes away
  burst(g, t, 'lowpass', hi, 0.6, 0.35 + k * 0.004, 1.5, 0.002);
  if (k > 6) burst(g, t + 0.09 + k * 0.0011, 'lowpass', hi * 0.7, 0.6, 0.5, 0.9, 0.004);   // the second clap: the end of the pressure
  burst(g, t, 'lowpass', 620, 0.7, T * 0.45, 1.2, 0.01); burst(g, t + 0.03, 'lowpass', 210, 0.8, T, 1.3, 0.06);
  tone(g, t, 'sine', 95, 32, 0.7 + k * 0.004, 1.1, 0.004); tone(g, t, 'triangle', 58, 26, T * 0.5, 0.7, 0.02);
  for (let i = 0; i < 4; i++) burst(g, t + 0.7 + i * T * 0.2 + rand(0, 0.4), 'lowpass', rand(240, 480), 0.7, T * 0.5, 0.42 / (1 + i * 0.5), 0.35);
}
function bwUpdate(dt) {
  const c = camera.position;
  for (let i = BW.L.length - 1; i >= 0; i--) {
    const w = BW.L[i], d = c.distanceTo(w.p); w.t += dt;
    for (let left = dt, n = 0; left > 0 && n < 24; n++) { const v = bwV(w.W, w.r), h = Math.min(left, Math.max(0.002, w.r * 0.15 / v)); w.r += v * (n === 23 ? left : h); left -= h; }
    if (!w.pre && w.t * BW.vs >= d) { w.pre = true; const P = bwP(w.W, d); if (d > 250) { bwShake(Math.min(0.7, 0.32 * P ** 0.4), 0.5 + d / 2600); if (AU.ctx) burst(AU.master, anow(), 'lowpass', 130, 0.8, 1 + d / 900, Math.min(0.5, 0.2 * P ** 0.4), 0.25); } }
    if (!w.heard && w.r >= d) { w.heard = true; bwHit(w, d); }
    const P = bwP(w.W, w.r);
    if (w.m) { w.m.visible = P > 0.8; w.m.scale.setScalar(w.r); w.m.material.uniforms.a.value = Math.min(0.5, 0.05 * P ** 0.55) * smooth(0.8, 2, P); }
    // dust torn up by the front, on the side of the camera
    if (w.W > 90 && P > 2.5 && w.r > 12 && c.y - w.p.y < 1500) {
      const far = Math.min(3, w.r / 60), n = Math.min(5, 1 + w.r / 80) * dt * 60, a0 = Math.atan2(c.z - w.p.z, c.x - w.p.x), v = Math.min(70, P * 2.2), s = clamp(w.r * 0.03, 1.5, 22);
      for (let j = Math.random() < n % 1 ? -1 : 0; j < Math.floor(n); j++) { const a = a0 + rand(-1.5, 1.5) * (j % 2 ? 1 : 0.35), x = w.p.x + Math.cos(a) * w.r, z = w.p.z + Math.sin(a) * w.r, y = heightAt(x, z); if (Math.abs(y - w.p.y) > 60 + w.r * 0.5) continue; SMOKE.add(x, y + s * 0.3, z, Math.cos(a) * v, rand(0.5, 3), Math.sin(a) * v, rand(1.5, 3) + far, s, s * rand(2.2, 3.6), 0xb79f7c, 0xc8b89c, clamp(P / 14, 0.2, 0.7), 0, 1.4, 0); }
    }
    if (w.heard && !(w.m && P > 0.8) || w.r > 24000 || !w.heard && bwP(w.W, w.r) < 0.02) { w.off(); BW.L.splice(i, 1); }
  }
  // the shaking dies away slowly, not at once
  for (let i = BW.q.length - 1; i >= 0; i--) { const s = BW.q[i]; s.t += dt; const a = s.a * Math.exp(-s.t / s.tau); if (a < 0.025) BW.q.splice(i, 1); else CAM.shake = Math.max(CAM.shake, a); }
}
const _bwFx = updateFx; updateFx = function (dt) { _bwFx(dt); bwUpdate(dt); };
// after a strong blow the man reels
const _bwSonic = updateSonic;
updateSonic = function (dt) {
  if (BW.sway > 0.01 && PL.body && PL.body.alive && !(DOOM.b && DOOM.b.ball)) { BW.st += dt; BW.sway *= Math.exp(-dt / 1.6); camera.rotation.z += Math.sin(BW.st * 3.1) * 0.16 * BW.sway; camera.position.y += Math.sin(BW.st * 4.3) * 0.1 * BW.sway; }
  _bwSonic(dt);
};
const _bwClear = clearWorld;
clearWorld = function () { for (const w of BW.L) w.off(); BW.L.length = BW.q.length = 0; BW.sway = BW.W = 0; _bwClear(); };

// ======================= THE WATCH =======================
// The hour of the battle on a wrist watch beside the map. With the change of day and night it follows the sun; elsewhere the
// start is read from the height of the sun over that map.
const CLK = { el: null, t: 0, key: '' };
{ const c = CLK.el = document.createElement('canvas'); c.id = 'clock'; c.width = 184; c.height = 232; c.style.cssText = 'position:absolute;left:226px;bottom:88px;width:92px;height:116px'; $('hud').appendChild(c); const s = document.createElement('style'); s.textContent = '#hud.fpv #clock{visibility:hidden}'; document.head.appendChild(s); }
function clkHour() {   // 0..24
  if (CYC.on) return CYC.p * 24;
  const s = AT.cur && AT.cur.sun || [1, 0.5, 0], y = s[1] / Math.hypot(...s), h = Math.acos(clamp((0.28 - y) / 0.92, -1, 1)) / Math.PI * 12;
  return ((s[0] > 0 ? h : 24 - h) + GAME.t / 3600) % 24;
}
function clkDraw() {
  const m = Math.floor(clkHour() * 60) % 1440, H = Math.floor(m / 60), M_ = m % 60, sov = PL.side !== 'muj', key = m + '|' + sov; if (key === CLK.key) return; CLK.key = key;
  const x = CLK.el.getContext('2d'), X = 92, Y = 92; x.clearRect(0, 0, 184, 232); x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = sov ? '#3a2a1c' : '#3c4430'; x.fillRect(56, 0, 72, 184);   // the strap
  const g = x.createLinearGradient(20, 20, 164, 164); g.addColorStop(0, '#f0f0ea'); g.addColorStop(0.5, '#8d908c'); g.addColorStop(1, '#4c4e4c');
  x.fillStyle = g; x.beginPath(); x.arc(X, Y, 80, 0, 7); x.fill(); x.fillRect(168, 84, 12, 16);
  x.fillStyle = sov ? '#16301f' : '#141516'; x.beginPath(); x.arc(X, Y, 70, 0, 7); x.fill();
  x.strokeStyle = x.fillStyle = '#eef0d8';
  for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30, b = i % 5 === 0; x.lineWidth = b ? 4 : 1.5; x.beginPath(); x.moveTo(X + Math.sin(a) * (b ? 59 : 63), Y - Math.cos(a) * (b ? 59 : 63)); x.lineTo(X + Math.sin(a) * 67, Y - Math.cos(a) * 67); x.stroke(); }
  x.font = 'bold 19px sans-serif'; for (let i = 1; i <= 12; i++) if (i !== 12 || !sov) { const a = i * Math.PI / 6; x.fillText(i, X + Math.sin(a) * 47, Y - Math.cos(a) * 47 + 1); }
  if (sov) { x.fillStyle = '#d8302a'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 5 : 12; x.lineTo(X + Math.sin(a) * r, Y - 45 - Math.cos(a) * r); } x.fill(); }
  const hand = (a, l, w) => { x.lineCap = 'round'; x.strokeStyle = '#f6f8e0'; x.lineWidth = w; x.beginPath(); x.moveTo(X - Math.sin(a) * 9, Y + Math.cos(a) * 9); x.lineTo(X + Math.sin(a) * l, Y - Math.cos(a) * l); x.stroke(); };
  hand((m % 720) / 720 * Math.PI * 2, 34, 8); hand(M_ / 60 * Math.PI * 2, 55, 5); x.fillStyle = '#d8302a'; x.beginPath(); x.arc(X, Y, 5, 0, 7); x.fill();
  x.font = 'bold 34px sans-serif'; x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(36, 192, 112, 40); x.fillStyle = '#eee6c8'; x.fillText(String(H).padStart(2, '0') + ':' + String(M_).padStart(2, '0'), X, 213);
}
const _clkSonic = updateSonic; updateSonic = function (dt) { _clkSonic(dt); clkDraw(); };

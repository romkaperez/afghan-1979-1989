'use strict';
// ======================= STOPPED EARS AND BLACKING OUT =======================
// A loud noise beside the head stops the ears: everything goes dull and quiet, they ring, and hearing comes back little by little. It adds up:
// a blast close by does it at once, a few shots of a rocket launcher or a long burst by degrees. Inside a machine the headset saves the ears.
// A heavy concussion knocks a man out: dark, no sound, lying where he fell, and he comes to slowly. Nothing is written on the screen.
const DF = { ear: 0, hold: 0, out: 0, wake: 0, kon: 0, o: null, g: null, C: null, sh: -1, el: document.createElement('div') };
DF.el.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;background:#000;z-index:10'; document.body.insertBefore(DF.el, $('hud').nextSibling);
const dfOk = () => GAME.state === 'play' && PL.body && PL.body.alive;
const dfCover = () => PL.veh ? isAir(PL.veh) || PL.veh.cls !== 'truck' ? 0.2 : 0.6 : PL.armor ? 0.2 : PL.ride ? 0.5 : 1;
function dfHear(k) { if (!dfOk() || !(k > 0.002)) return; k *= dfCover(); DF.ear = Math.min(1, DF.ear + k * (1 - DF.ear * 0.5)); if (k > 0.05) DF.hold = Math.max(DF.hold, 1 + k * 6); }
// ---- what is loud enough ----
{ const f = bwHit; bwHit = function (w, d) { const r = f(w, d), P = bwP(w.W, d); if (P > 3) dfHear(clamp((P - 3) / 38, 0, 1)); return r; }; }   // from 160 dB up
{ const f = SND.shot; SND.shot = function (p, kind, ...a) { if (p && dfOk()) { const d = camera.position.distanceTo(p); if (kind === 'big') { if (d < 7) dfHear(0.3 * (1 - d / 9)); } else if (d < 3) dfHear(kind === 'mg' ? 0.008 : 0.004); } return f.call(SND, p, kind, ...a); }; }
{ const f = SND.cannon; SND.cannon = function (p, ...a) { if (p && dfOk()) { const d = camera.position.distanceTo(p); if (d < 28) dfHear(0.5 * (1 - d / 32)); } return f.call(SND, p, ...a); }; }
// ---- knocked out ----
function dfOut(T) {
  if (!dfOk() || CHEAT.god || PL.veh || PL.ride || PL.armor || PL.chute || PL.swim || PL.bed) return false; DF.out = Math.max(DF.out, T); DF.wake = 1; DF.ear = 1; DF.hold = Math.max(DF.hold, T + 6); PL.zoom = false; PL.proneT = true; PL.crouchT = false; return true;
}
{ const f = damage; damage = function (u, amount, kind, ...a) {
  if (!u || u.kind !== 'man' || !u.alive) return f(u, amount, kind, ...a); const k0 = u.kon || 0, r = f(u, amount, kind, ...a), k = u.kon || 0; if (!u.alive || k < 0.72 || k <= k0 + 0.01) return r;
  if (u.isPlayer) { if (Math.random() < (k - 0.6) * 2.4) dfOut(3 + (k - 0.7) * 16 + rand(0, 2)); }
  else if (!u.remote && !u.mirror && u.ai && !u.inVeh) u.gbT = Math.max(u.gbT || 0, rand(3, 7));   // the soldiers are stunned too (smoke.js)
  return r;
}; }
{ const f = onKey; onKey = function (code) { if (DF.out > 0 && dfOk() && !['Escape', 'KeyP', 'Tab', 'F3'].includes(code)) return; return f(code); }; }
{ const f = updatePlayer; updatePlayer = function (dt) {
  const B = PL.body; if (!B || !B.alive) { DF.out = DF.wake = DF.ear = DF.hold = 0; const r = f(dt); dfShow(); return r; } let r;
  if (DF.out > 0) {
    DF.out -= dt; const ks = Object.keys(KEY).filter(k => KEY[k]); for (const k of ks) KEY[k] = false; const l = MOUSE.l, m = MOUSE.r; MOUSE.l = MOUSE.r = false; MOUSE.dx = MOUSE.dy = 0; PL.proneT = true; PL.switchT = Math.max(PL.switchT || 0, 0.3);
    r = f(dt); for (const k of ks) KEY[k] = true; MOUSE.l = l; MOUSE.r = m; PL.vis = Math.min(PL.vis ?? 1, 0.25);   // he looks dead: few shoot at him
  } else { DF.wake = Math.max(0, DF.wake - dt / 4); r = f(dt); }
  if (DF.hold > 0) DF.hold -= dt; else DF.ear = Math.max(0, DF.ear - dt * (0.012 + 0.03 * DF.ear));
  if (DF.ear > 0.06) PL.deaf = Math.max(PL.deaf, 2 * (16000 - 16000 * 0.034 ** DF.ear) / 15400 + (DF.out > 0 ? 1 : 0)); dfShow(); return r;
}; }
function dfShow() {
  const a = DF.out > 0 ? 1 : DF.wake > 0 ? Math.round(DF.wake ** 1.6 * 100) / 100 : 0, s = DF.out > 0 || DF.wake <= 0 ? 0 : Math.round(DF.wake * 7); if (a !== DF.sh) { DF.sh = a; DF.el.style.opacity = a; const c = renderer.domElement; c.style.filter = s ? `blur(${s}px)` : ''; }
  const C = AU.ctx; if (!C || C.state !== 'running') return;
  if (DF.C !== C) { if (!(DF.ear > 0.2)) return; DF.C = C; const g = DF.g = C.createGain(); g.gain.value = 0; g.connect(AU.out); for (const [h, v] of [[5200, 1], [6350, 0.5]]) { const o = C.createOscillator(), q = C.createGain(); o.frequency.value = h; q.gain.value = v; o.connect(q); q.connect(g); o.start(); } }
  const v = GAME.state === 'play' && DF.ear > 0.2 ? 0.022 * ((DF.ear - 0.2) / 0.8) ** 1.4 * (DF.out > 0 ? 0.5 : 1) : 0; if (Math.abs(v - (DF.v || 0)) > 0.0004 || !v && DF.v) { DF.v = v; DF.g.gain.setTargetAtTime(v, C.currentTime, 0.15); }
}
{ const f = spawnPlayer; spawnPlayer = function (...a) { DF.out = DF.wake = DF.ear = DF.hold = 0; return f(...a); }; const c = clearWorld; clearWorld = function () { DF.out = DF.wake = DF.ear = DF.hold = 0; dfShow(); return c(); }; }

'use strict';
// ======================= MORE SOUNDS =======================
// The men shout to each other (Russian and Dari), the headset beeps while a launcher or a fighter holds you and faster while a missile
// comes, flares pop, brass falls, the wind howls in a dive and under a parachute, the heart is heard when you are badly hurt,
// steps come from close by, and between the fights there are birds, or crickets at night. The recordings are in voice2.js.
Object.assign(COCKPIT.PRI, { track: 6, gear: 6, flareOut: 5, flare: 2, kill: 2, hook: 2, unhook: 2, gearDn: 2, gearUp: 2, up: 1, full: 1 });
Object.assign(COCKPIT.GAP, { track: 12, gear: 4, flareOut: 6, flare: 5, kill: 3, hook: 2, unhook: 2, gearDn: 1, gearUp: 1, up: 10, full: 10 });
const SX = { t: 0, near: [], cd: 0, seen: new WeakMap(), nades: new WeakSet(), V: null, st: null, bp: 0, trk: 0, hb: 0, amb: 5, fight: 0, wind: null, said: 0, last: '' };

// ---- the men ----
function sxYell(u, key, p = 1) {
  const t = GAME.t || 0, m = SX.seen.get(u); if (t < SX.cd || m && t < (m.y || 0) || Math.random() > p) return false;
  const b = COCKPIT.buf[(u.side === 'sov' ? 'sov_' : 'muj_') + key]; if (!b || !AU.ctx) return false;
  const s = spot(u.pos, 2.4, 110); if (!s || !sndRoom(s.n, 0.6)) return false;
  const C = AU.ctx, n = C.createBufferSource(), g = C.createGain(); n.buffer = b; n.playbackRate.value = m ? m.pitch : 1; g.gain.value = 0.75; n.connect(g); g.connect(s.n); sndCount(s.n, n, g); n.start(s.t);
  SX.cd = t + 1.6; if (m) m.y = t + 9; SX.said++; SX.last = key; return true;
}
const sxMan = u => { let m = SX.seen.get(u); if (!m) SX.seen.set(u, m = { hp: u.hp, T: null, pitch: rand(0.9, 1.1), y: 0, st: 0, mode: u.ai && u.ai.mode }); return m; };
function sxMen() {   // three times a second, only the men within earshot
  const c = camera.position; SX.near.length = 0; SX.fight = Math.max(0, SX.fight - 0.33);
  for (const u of UNITS) {
    if (u.kind !== 'man' || u.isPlayer || !u.alive || u.inVeh || u.chute || (u.side !== 'sov' && u.side !== 'muj')) continue;
    const d = (u.pos.x - c.x) ** 2 + (u.pos.z - c.z) ** 2; if (d > 90 * 90) continue; SX.near.push(u);
    const m = sxMan(u), A = u.ai, T = A && A.target;
    if (u.hp < m.hp - 12) sxYell(u, 'hurt', 0.8);
    if (T) SX.fight = 12;
    if (T && T !== m.T) { if (T.kind === 'veh') sxYell(u, isAir(T) ? 'air' : T.cls === 'tank' || T.cls === 'ifv' || T.cls === 'apc' ? 'tank' : 'foe', 0.7); else sxYell(u, 'foe', 0.4); }
    else if (T && A.alert > 0) sxYell(u, Math.random() < 0.5 ? 'rel' : 'cover', 0.02);
    else if (A && A.mode === 'advance' && m.mode !== 'advance') sxYell(u, 'go', 0.35);
    m.hp = u.hp; m.T = T; m.mode = A && A.mode;
  }
  for (const p of PROJ) if (p.type === 'grenade' && !SX.nades.has(p)) for (const u of SX.near) if (p.side !== u.side && u.pos.distanceToSquared(p.pos) < 144) { if (sxYell(u, 'gren')) SX.nades.add(p); break; }
}
const _sxKill = onKill;
onKill = function (u, from) {
  _sxKill(u, from); if (GAME.state !== 'play') return;
  if (from && (from === PL.body || from.player) && PL.veh && isAir(PL.veh) && u.side !== PL.side && u.kind === 'veh') COCKPIT.say('kill');
  if (u.kind !== 'man' || camera.position.distanceToSquared(u.pos) > 90 * 90) return;
  if (from && from.kind === 'man' && !from.isPlayer && from.alive) sxYell(from, 'down', 0.4);
  const f = SX.near.find(m => m !== u && m.alive && m.side === u.side && m.pos.distanceToSquared(u.pos) < 400); if (f) sxYell(f, 'man', 0.5);
};

// ---- small sounds ----
SND.flare = function (pos) { const s = spot(pos, 1.5, 700); if (!s) return; for (let i = 0; i < 4; i++) { const t = s.t + i * 0.16; tone(s.n, t, 'sine', 260, 70, 0.09, 0.5); burst(s.n, t, 'bandpass', 1500, 0.9, 0.07, 0.6); burst(s.n, t + 0.05, 'highpass', 3800, 0.6, 0.8, 0.12, 0.08); } };
SND.brass = function () { const t = anow() + rand(0.36, 0.5), f = rand(3600, 5200); for (let i = 0; i < 3; i++) tone(AU.master, t + i * rand(0.06, 0.1), 'sine', f * (1 - i * 0.06), f * 0.9, 0.06, 0.035 / (i + 1), 0.001); };
SND.skid = function (pos) { const s = spot(pos, 1.6, 600); if (!s) return; for (const d of [0, 0.12]) { burst(s.n, s.t + d, 'bandpass', 2100, 5, 0.4, 0.8, 0.02); burst(s.n, s.t + d, 'lowpass', 220, 0.8, 0.3, 0.9); } };
function sxWind(v, f) {   // one loop for the wind, made when it first blows
  if (!SX.wind || SX.wind.C !== AU.ctx) {
    if (v < 0.01) return; const C = AU.ctx, n = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(); n.buffer = AU.noise; n.loop = true; b.type = 'bandpass'; b.Q.value = 0.8; g.gain.value = 0;
    n.connect(b); b.connect(g); g.connect(AU.master); n.start(); SX.wind = { C, b, g };
  }
  SX.wind.g.gain.setTargetAtTime(v, anow(), 0.25); if (v > 0.01) SX.wind.b.frequency.setTargetAtTime(f, anow(), 0.25);
}
function sxBirds() {   // a few notes of a bird, or a cricket at night
  const t = anow() + 0.05, a = rand(0, 6.28), d = rand(12, 30), p = _v2.set(camera.position.x + Math.cos(a) * d, camera.position.y + 3, camera.position.z + Math.sin(a) * d), s = spot(p, 0.35, 80); if (!s) return;
  if (CYC.on && CYC.tw < 0.35) { const f = rand(4100, 4700); for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) tone(s.n, t + k * 0.42 + i * 0.045, 'sine', f, f * 0.99, 0.035, 0.22, 0.008); }
  else { const f = rand(2300, 3600), n = 2 + Math.floor(rand(0, 4)), up = Math.random() < 0.5 ? 1.35 : 0.75; for (let i = 0; i < n; i++) tone(s.n, t + i * rand(0.13, 0.2), 'sine', f * rand(0.92, 1.08), f * up, 0.1, 0.3, 0.02); }
}

// ---- the machine you are in ----
function sxHeld(V) {   // does a launcher or a fighter hold you?
  for (const u of UNITS) {
    if (u.kind !== 'veh' || !u.alive || u.side === V.side || !u.ai || !u.crew) continue; const A = u.ai;
    if (u.S.sam && A.sTgt === V && A.sLk > 0.25 && u.ammoS > 0) return true;
    if (u.cls === 'plane' && A.air === V && (u.ammoA > 0 || u.ammoM > 0)) { _v2.copy(V.pos).sub(u.pos); const d = _v2.length(); if (d < 2600 && _v3.set(0, 0, -1).applyEuler(u.root.rotation).dot(_v2) > d * 0.93) return true; }
  }
  return false;
}
function sxVeh(V, dt, slow) {
  const S = SX.st, load = !!(V.sling && !V.sling.fall && !V.sling.off), now = { g: !!V.gearDn, w: !!V.onGear, f: PL.flares, l: load };
  if (S) {
    if (now.f < S.f) { SND.flare(V.pos); COCKPIT.say(now.f > 0 ? 'flare' : 'flareOut'); }
    if (V.cls === 'plane') { if (now.g !== S.g && !now.w) COCKPIT.say(now.g ? 'gearDn' : 'gearUp'); if (S.w && !now.w) COCKPIT.say('up'); if (!S.w && now.w) SND.skid(V.pos); }
    if (now.l !== S.l && V.alive) COCKPIT.say(now.l ? 'hook' : 'unhook');
  }
  SX.st = now;
  if (slow) { SX.held = sxHeld(V); if (SX.held) COCKPIT.say('track'); }
  let d = 1e9; for (const p of PROJ) if (p.target === V && p.side !== V.side) d = Math.min(d, p.pos.distanceTo(V.pos));
  if ((SX.bp -= dt) <= 0) { if (d < 1e8) { SX.bp = clamp(d / 5000, 0.09, 0.35); SND.beep(1750, 0.045); } else if (SX.held) { SX.bp = 0.75; SND.beep(1150, 0.07); } else SX.bp = 0; }
}
function sxTick(dt) {
  if (!AU.ctx) return; const B = PL.body, on = GAME.state === 'play' && B && B.alive;
  if (!on) { sxWind(0, 300); SX.V = SX.st = null; return; }
  const slow = (SX.t -= dt) <= 0; if (slow) { SX.t = 0.33; sxMen(); }
  for (const u of SX.near) {   // steps of the men beside you
    if (!(u.spd > 1) || !u.alive || camera.position.distanceToSquared(u.pos) > 256) continue; const m = sxMan(u); m.st += u.spd * dt; if (m.st < 1.35) continue; m.st = 0;
    const s = spot(u.pos, 0.8, 18); if (s) burst(s.n, s.t, 'lowpass', 650, 0.8, 0.09, 0.32);
  }
  const V = PL.veh; if (V !== SX.V) { SX.V = V; SX.st = null; SX.held = false; }
  if (V && isAir(V) && V.alive) sxVeh(V, dt, slow);
  if (!V && PL.lastShot === 0) { SX.fight = 12; if (SX.brT !== GAME.t) { SX.brT = GAME.t; SND.brass(); } }
  if (slow) {
    let w = 0, f = 500; if (V && V.cls === 'plane' && !V.onGear) { const k = V.speed / (V.S.vmax || V.S.maxV); w = clamp((k - 0.7) * 0.35, 0, 0.16); f = 500 + k * 900; } else if (!V && PL.chute) { const s = Math.abs(PL.vy || 0); w = clamp(s / 60, 0.05, 1) * 0.3; f = 300 + s * 16; } else if (V && V.cls === 'heli') { w = clamp((V.speed - 25) / 300, 0, 0.08); f = 600; }
    sxWind(w, f);
  }
  if (!V && B.hp < (B.maxHp || 100) * 0.3 && (SX.hb -= dt) <= 0) { SX.hb = 0.85; const t = anow(); tone(AU.master, t, 'sine', 62, 40, 0.13, 0.55, 0.012); tone(AU.master, t + 0.23, 'sine', 54, 36, 0.13, 0.4, 0.012); }
  if (!V && !PL.ride && SX.fight <= 0 && (SX.amb -= dt) <= 0) { SX.amb = rand(3, 9); if (!(AT.snow || CYC.on && CYC.to === 'rain')) sxBirds(); }
}
const _sxPl = updatePlayer;
updatePlayer = function (dt) { _sxPl(dt); sxTick(dt); };

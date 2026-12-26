'use strict';
// ======================= NUCLEAR ESCALATION =======================
// The big war with a clock on it. Escalation climbs from 20% to 100% with time and with every nuclear blast; each point the
// player's side takes and each warhead shot down brings it down a little. From step 3 (40%) both sides get tactical
// warheads: the player calls his from the N menu (4), the enemy picks our thickest troops. At 100% a countdown to the
// strategic exchange starts, and in that everyone loses; taking a point stops it. So: win before the world burns.
// Single player only: the blasts are not sent over the network.
const NK = { R: 700, kill: 180, radR: 450, radT: 180, fly: 25, min: 900, steps: [40, 65, 85, 100], gap: { 3: 150, 2: 95, 1: 60 }, rate: 0.05, boom: 6, take: 4, save: 3, last: 90 };
const NK_FX = { clouds: [], balls: [], flash: 0, ash: 0 };
const nkStep = M => M.nk.esc >= 85 ? 1 : M.nk.esc >= 65 ? 2 : M.nk.esc >= 40 ? 3 : M.nk.esc >= 25 ? 4 : 5;
STRIKE.min[3] = NK.min;
PSPEC.tacnuke = { v: 0, g: 9.8, size: 6, r: 25, dmg: 400, kind: 'blast', life: 60, trail: 1, bombish: 1, nuke: 1, mesh: () => { const g = new THREE.Group(); tubeZ(g, 0.45, 6, smat(0x5a6048), 0, 0, 0, 12); part(g, new THREE.ConeGeometry(0.45, 1.8, 12), smat(0xb8b4a4), 0, 0, -3.9, -Math.PI / 2); for (let i = 0; i < 4; i++) part(g, BOX(0.05, 2, 0.9), smat(0x4a5040), 0, 0, 2.7, 0, 0, i * Math.PI / 2); return g; } };
PHP.tacnuke = 400;

// ---- the battles ----
const NK_PRE = {
  ru: 'Ядерная эскалация: большая война, которая может кончиться поражением для всех. Шкала эскалации растёт со временем и от каждого взрыва. С третьей ступени обе стороны получают тактические заряды: N, затем 4. Захват точек и сбитые боеголовки снижают шкалу. При 100% начинается отсчёт до обмена стратегическими ударами: проиграют все. Победите раньше. ',
  uk: 'Ядерна ескалація: велика війна, яка може скінчитися поразкою для всіх. Шкала ескалації росте з часом і від кожного вибуху. З третього ступеня обидві сторони отримують тактичні заряди: N, потім 4. Захоплення точок і збиті боєголовки знижують шкалу. При 100% починається відлік до обміну стратегічними ударами: програють усі. Переможіть раніше. ',
  en: 'Nuclear escalation: a total war that everyone can lose. The escalation scale climbs with time and with every blast. From step three both sides get tactical warheads: N, then 4. Taking points and shooting warheads down lowers the scale. At 100% the countdown to a strategic exchange starts, and then everyone loses. Win before that. ',
};
const NUKE_BATTLES = ['valley', 'pass', 'green', 'desert', 'gorge', 'airbase'].map(id => {
  const w = WAR_BATTLES.find(b => b.base === id), pre = s => { const o = {}; for (const l of ['ru', 'uk', 'en']) o[l] = NK_PRE[l] + w.brief[s][l].slice(WAR_PRE[l].length); return o; };
  return Object.assign({}, w, { id: id + '_nuke', nuke: true, tickets: { sov: 1300, muj: 1300 }, brief: { sov: pre('sov'), muj: pre('muj') } });
});

// ---- state ----
const _nkStart = startMission;
startMission = function (def, side, L) {
  _nkStart(def, side, L); if (!def.nuke || MP.on) return;
  const M = MISSION; M.nk = { esc: 20, step: 5, ch: { sov: 0, muj: 0 }, gT: { sov: 0, muj: 0 }, aiT: 0, inc: [], waves: [], zones: [], booms: 0, count: null, own: M.pts.map(p => p.owner), radT: 0, hudT: 0, who: null, spawnT: 0, beepT: 0 };
  M.nk.step = nkStep(M);
};
const _nkClear = clearWorld;
clearWorld = function () { _nkClear(); NK_FX.clouds.length = 0; for (const b of NK_FX.balls) scene.remove(b.m); NK_FX.balls.length = 0; NK_FX.flash = NK_FX.ash = 0; nkFlash.style.opacity = 0; nkBox.style.display = 'none'; };

// ---- the panel and the flash ----
const nkBox = document.createElement('div');
nkBox.style.cssText = 'position:absolute;left:50%;top:138px;transform:translateX(-50%);display:none;padding:5px 14px 7px;background:rgba(20,17,12,.62);border:1px solid rgba(242,201,76,.35);color:#eee6d0;font:600 13px/1.5 sans-serif;text-align:center;white-space:nowrap;pointer-events:none';
$('hud').appendChild(nkBox);
const nkFlash = document.createElement('div');
nkFlash.style.cssText = 'position:fixed;inset:0;background:#fffdf2;opacity:0;pointer-events:none;z-index:4'; document.body.appendChild(nkFlash);
const nkMe = () => PL.veh && PL.veh.alive ? PL.veh.pos : PL.body ? PL.body.pos : camera.position;
const nkPoint = (x, z) => { let b = null, bd = 1e9; for (const p of MISSION.pts) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } } return b ? b.name : '?'; };
function nkHud() {
  const K = MISSION.nk, s = nkStep(MISSION), col = s <= 1 ? '#ff5a3c' : s === 2 ? '#ff9a3c' : s === 3 ? '#f2c94c' : '#9fd18a', me = nkMe();
  let h = `<span style="color:${col}">☢ ${tr('nkEsc')} ${Math.floor(K.esc)}% · ${tr('nkStep')} ${s}</span> · ${tr('nkCh')} ${K.ch[PL.side]}${s > 3 ? ' (' + tr('nkFrom') + ')' : K.ch[PL.side] ? ' · N → 4' : ' (' + Math.max(1, Math.ceil(K.gT[PL.side])) + ' ' + tr('u_s') + ')'}`;
  h += `<div style="height:5px;margin-top:4px;background:rgba(255,255,255,.16)"><div style="height:5px;width:${Math.min(100, K.esc)}%;background:${col}"></div></div>`;
  if (K.count !== null) h += `<div style="color:#ff5a3c;font-size:18px">${tr('nkLast')} ${Math.ceil(K.count)} ${tr('u_s')}</div><div>${tr('nkStop')}</div>`;
  for (const q of K.inc) { const d = Math.hypot(q.x - me.x, q.z - me.z), near = d < NK.R + 100; h += `<div style="color:${near ? '#ff5a3c' : '#e8c9a0'}">☢ ${tr('nkHit')} ${nkPoint(q.x, q.z)}: ${Math.max(0, Math.ceil(q.t))} ${tr('u_s')} · ${d < 1000 ? Math.round(d) + ' ' + tr('u_m') : (d / 1000).toFixed(1) + ' ' + tr('u_km')}${near ? ' · ' + tr('nkRun') : ''}</div>`; }
  if (K.zones.some(z => Math.hypot(z.x - me.x, z.z - me.z) < NK.radR)) h += `<div style="color:#b7f05a">☢ ${tr('nkRad')}</div>`;
  if (h !== K.h) { nkBox.innerHTML = h; K.h = h; } nkBox.style.display = 'block';
}
function nkSiren() { if (!AU.ctx) return; const t = anow(); for (let i = 0; i < 3; i++) { tone(AU.master, t + i * 1.5, 'sawtooth', 330, 640, 0.75, 0.16, 0.1); tone(AU.master, t + i * 1.5 + 0.75, 'sawtooth', 640, 330, 0.75, 0.16, 0.1); } }

// ---- a launch: a ballistic missile that lands NK.fly seconds later ----
function nkLaunch(x, z, side, from) {
  const K = MISSION.nk, y = heightAt(x, z), b = MAP.bases[side], a = Math.atan2(b.x - x, b.z - z), T = NK.fly, o = V3(x + Math.sin(a) * 5200, y + 3000, z + Math.cos(a) * 5200);
  const v = V3((x - o.x) / T, (y - o.y) / T + 4.9 * T, (z - o.z) / T);
  const p = launch('tacnuke', o, v, { side, nkBy: from || null }); K.inc.push({ x, z, side, t: T, p }); K.ch[side]--;
  const d = Math.hypot(x - nkMe().x, z - nkMe().z);
  if (side === PL.side) HUD.radio(tr('nkOur').replace('%', nkPoint(x, z)));
  else { HUD.radio(tr('nkTheir').replace('%', nkPoint(x, z))); nkSiren(); if (d < NK.R + 400) HUD.warn(tr('nkWarn')); }
}
const _nkBomb = callBomb;
callBomb = function (mp) {
  if (PL.strike !== 3) return _nkBomb(mp);
  const M = MISSION; if (!M || !M.nk) { PL.strike = 0; return; }
  if (M.nk.ch[PL.side] < 1) { HUD.msg(tr('nkNone')); return; }
  let p = mp;
  if (!p) { const d = V3(0, 0, -1).applyEuler(camera.rotation), r = castRay(camera.position, d, 2500, PL.body); if (!r) { HUD.msg(tr('airNoPoint')); return; } p = V3().copy(camera.position).addScaledVector(d, r.t); }
  if (Math.hypot(p.x - nkMe().x, p.z - nkMe().z) < NK.min) { HUD.msg(tr('stClose').replace('%', NK.min)); return; }
  nkLaunch(p.x, p.z, PL.side, PL.body);
};
// where a side's warhead does the most: many of theirs, few of ours, not on the home base or the airfield
function nkTarget(side) {
  const L = WAR.sq.filter(q => q.n > 0); let best = null, bs = 25;
  const safe = [MAP.bases[other(side)], ...(MAP.fields || []).filter(f => f.side !== side)];
  for (const q of L) {
    if (q.side === side || safe.some(b => Math.hypot(b.x - q.x, b.z - q.z) < 1500) || MISSION.nk.zones.some(z => Math.hypot(z.x - q.x, z.z - q.z) < 600)) continue;
    let s = 0; for (const r of L) { const d = Math.hypot(r.x - q.x, r.z - q.z); if (d < 520) s += r.side === side ? -r.n * 1.5 : r.n * (1 - d / 900); }
    s *= rand(0.75, 1.25); if (s > bs) { bs = s; best = q; }
  }
  return best;
}

// ---- the blast ----
const _nkExplode = explode;
explode = function (p, at, hit) {
  if (p.S !== PSPEC.tacnuke) return _nkExplode(p, at, hit);   // (a warhead that was shot down comes with a copy of its spec: no nuclear blast)
  scene.remove(p.mesh); nkBoom(V3(at.x, heightAt(at.x, at.z), at.z), p.owner && p.owner.nkBy);
};
const _nkDown = onProjDown;
onProjDown = p => { _nkDown(p); const M = MISSION; if (p.S === PSPEC.tacnuke && M && M.nk) { M.nk.esc = Math.max(0, M.nk.esc - NK.save); HUD.radio(tr('nkSaved')); } };
function nkBoom(at, by, show = false) {
  const c = camera.position, d = c.distanceTo(at), to = V3().copy(at).sub(c).normalize(), look = to.dot(V3(0, 0, -1).applyQuaternion(camera.quaternion));
  const open = losClear(c, V3(at.x, at.y + 150, at.z)) ? 1 : 0.45;
  NK_FX.flash = Math.max(NK_FX.flash, clamp((look > 0.4 ? 1.5 : 0.9) * open * (1 - d / 16000), 0, 1.5));
  flashLight(V3(at.x, at.y + 120, at.z), 30000, 6000, 2.5); explosionFx(at, 14); shockFx(at, 40, false);
  const m = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, fog: false, depthWrite: false })); m.position.copy(at); scene.add(m); NK_FX.balls.push({ m, t: 0, y: at.y });
  NK_FX.clouds.push({ p: at.clone(), t: 0, n: 0 });
  for (let i = 0; i < 150; i++) { const a = rand(0, 6.28), s = rand(90, 190); SMOKE.add(at.x + Math.cos(a) * 30, at.y + rand(2, 12), at.z + Math.sin(a) * 30, Math.cos(a) * s, rand(0, 6), Math.sin(a) * s, rand(7, 13), 25, rand(80, 130), 0xc0a884, 0xc8b89c, 0.8, 0, 0.35, 0); }
  for (let i = 0; i < 6; i++) { const q = V3(at.x + rand(-220, 220), 0, at.z + rand(-220, 220)); q.y = heightAt(q.x, q.z); scorch(q, 14); addFire(scene, q, 4, 60); }
  scorch(at, 60);
  const M = MISSION; if (!M || !M.nk) return;
  M.nk.waves.push({ at: at.clone(), r: 0, by, heard: false, show, done: new Set() }); if (show) return;
  M.nk.zones.push({ x: at.x, z: at.z, t: NK.radT }); M.nk.booms++; M.nk.esc += NK.boom;
}
// the shock wave runs out at the speed of sound: a hill between it and a man saves him, lying down helps
function nkWave(w, dt) {
  const r0 = w.r; w.r += 343 * dt; const cd = camera.position.distanceTo(w.at);
  if (!w.heard && w.r >= cd) {
    w.heard = true; const k = clamp(1 - cd / 14000, 0.1, 1); CAM.shake = Math.max(CAM.shake, 2.6 * k * k);
    if (AU.ctx) { const t = anow(); burst(AU.master, t, 'lowpass', 160, 0.6, 7, 1.6 * k, 0.02); burst(AU.master, t, 'lowpass', 900, 0.5, 1.6, 1.1 * k * k, 0.004); tone(AU.master, t, 'sine', 48, 18, 4, 1.3 * k, 0.02); }
    if (cd < 2500) PL.deaf = Math.max(PL.deaf, 2.5 * (1 - cd / 2500));
  }
  if (w.show || r0 > NK.R) return w.r < 15000;
  const from = w.by && w.by.alive ? w.by : null, src = V3(w.at.x, w.at.y + 70, w.at.z);
  for (const u of UNITS.slice()) {
    if (!u.alive || u.inVeh || w.done.has(u)) continue;
    const c = unitCenter(u, V3()), d = c.distanceTo(w.at); if (d > w.r || d > NK.R) continue; w.done.add(u);
    let k = 1800 * (1 - d / NK.R) ** 1.6; const me = u.isPlayer || u.player;
    if (d < NK.kill) k = 1e5; else { if (!losClear(src, c)) k *= 0.2; if (u.isPlayer && PL.proneT) k *= 0.6; }
    if (isAir(u)) u.hitAt = null; if (k > 1) damage(u, k, 'blast', me ? null : from, 'body', V3().copy(c).sub(w.at).normalize());
  }
  for (const q of WAR.sq) {
    if (q.real || q.n <= 0 || w.done.has(q)) continue; const d = Math.hypot(q.x - w.at.x, q.z - w.at.z); if (d > w.r || d > NK.R) continue; w.done.add(q);
    warHit(q, Math.round(q.n * (d < NK.kill ? 1 : clamp((1 - d / NK.R) * 1.7, 0, 1) * (0.5 + 0.5 * warCover(q)))), from); q.fight = 4;
  }
  return w.r < 15000;
}
// the fallout: a man on foot in the zone loses health, armour keeps most of it out, an aircraft above 150 m gets none
function nkRad(K, T) {
  for (const u of UNITS.slice()) {
    if (!u.alive || u.kind !== 'man' || u.inVeh && !u.isPlayer) continue;
    const pos = u.isPlayer ? nkMe() : u.pos; let k = 0; for (const z of K.zones) k = Math.max(k, (1 - Math.hypot(z.x - pos.x, z.z - pos.z) / NK.radR) * Math.min(1, z.t / 40));
    if (k <= 0) continue;
    if (!u.isPlayer) { damage(u, 5 * k * T, 'bullet', null); continue; }
    const V = PL.veh || PL.ride; if (V && isAir(V) && V.pos.y - heightAt(V.pos.x, V.pos.z) > 150 || MISSION.t - K.spawnT < 10 || CHEAT.god) continue;
    if (AU.ctx) for (let i = 0; i < 3 + k * 14; i++) burst(AU.master, anow() + Math.random() * T, 'highpass', 3500, 1, 0.012, 0.22, 0.001);   // the Geiger counter
    u.hp -= (2 + 7 * k) * T * (V ? 0.2 : 1); if (u.hp <= 0) kill(u, null, 'blast');
  }
  for (const q of WAR.sq) if (!q.real && q.n > 0) for (const z of K.zones) { const d = Math.hypot(z.x - q.x, z.z - q.z); if (d < NK.radR) { warHit(q, q.n * 0.02 * (1 - d / NK.radR) * T, null); break; } }
}

// ---- the course of the crisis ----
const _nkMission = updateMission;
updateMission = function (dt) {
  _nkMission(dt); const M = MISSION; if (!M || !M.nk) return; const K = M.nk;
  if (PL.body !== K.who) { K.who = PL.body; K.spawnT = M.t; }
  for (let i = K.waves.length - 1; i >= 0; i--) if (!nkWave(K.waves[i], dt)) K.waves.splice(i, 1);
  for (let i = K.inc.length - 1; i >= 0; i--) { const q = K.inc[i]; q.t -= dt; if (!PROJ.includes(q.p)) K.inc.splice(i, 1); }
  for (let i = K.zones.length - 1; i >= 0; i--) if ((K.zones[i].t -= dt) <= 0) K.zones.splice(i, 1);
  if ((K.radT -= dt) <= 0) { K.radT = 0.5; if (K.zones.length) nkRad(K, 0.5); }
  if ((K.hudT -= dt) <= 0) { K.hudT = 0.2; nkHud(); }
  if (M.ended) return;
  M.pts.forEach((p, i) => { if (p.owner !== K.own[i]) { if (p.owner === PL.side) { K.esc = Math.max(0, K.esc - NK.take); if (K.count !== null) { K.count = null; HUD.radio(tr('nkHalt')); } } K.own[i] = p.owner; } });
  K.esc = Math.min(100, K.esc + NK.rate * dt);
  const s = nkStep(M); if (s !== K.step) { if (s < K.step) { HUD.radio(tr('nkS' + s)); nkSiren(); if (s <= 3) HUD.warn(tr('nkStep') + ' ' + s); } K.step = s; }
  if (s <= 3) for (const a of ['sov', 'muj']) if (K.ch[a] < 2 && (K.gT[a] -= dt) <= 0) { K.gT[a] = NK.gap[s]; K.ch[a]++; if (a === PL.side) { HUD.msg(tr('nkReady')); SND.beep(880, 0.2); } }
  const en = other(PL.side);
  if (s <= 3 && K.ch[en] > 0 && !K.inc.some(q => q.side === en) && (K.aiT -= dt) <= 0) { K.aiT = rand(15, 45); const q = nkTarget(en); if (q) nkLaunch(q.x + rand(-60, 60), q.z + rand(-60, 60), en, null); }
  if (K.esc >= 100 && K.count === null) { K.count = NK.last; HUD.radio(tr('nkS0')); nkSiren(); }
  if (K.count !== null) {
    const was = K.count; K.count -= dt; if (Math.ceil(was) !== Math.ceil(K.count) && (K.count < 10 || Math.ceil(K.count) % 10 === 0)) SND.beep(K.count < 10 ? 1200 : 800, 0.12);
    if (K.count <= 0) {   // the end of the world
      K.count = 0; const me = nkMe();
      for (let i = 0; i < 6; i++) setTimeout(() => { if (MISSION !== M) return; const a = i * 1.05 + rand(-0.3, 0.3) - camera.rotation.y, d = 1800 + i * 350, x = me.x + Math.sin(a) * d, z = me.z - Math.cos(a) * d; nkBoom(V3(x, heightAt(x, z), z), null, true); }, i * 380);
      M.fail(tr('nkEnd'));
    }
  }
};

// ---- the look: the fireball, the mushroom, the flash, the ash in the sky ----
function nkCloud(C, dt) {
  C.t += dt; const p = C.p, H = 720, top = Math.min(H, 60 + C.t * 70), t1 = C.t - 6.5, hot = C.t < 5;
  while (C.n < Math.min(230, C.t * 20)) {   // the stem follows the fireball up, wide at the foot
    C.n++; const a = rand(0, 6.28), h = rand(0, top - 30), r = rand(0, 26 + 70 * (1 - Math.min(1, h / 160)));
    SMOKE.add(p.x + Math.cos(a) * r, p.y + h, p.z + Math.sin(a) * r, rand(-1, 1), rand(4, 10), rand(-1, 1), rand(30, 42), 55, rand(100, 130), hot ? 0x7a4a2c : 0x4a4038, 0x9a8c7c, 0.85, 0, 0.12, 0);
  }
  while (t1 > 0 && (C.m || 0) < Math.min(420, t1 * 60)) {   // the cap: a ring that rolls outwards, domed on top
    C.m = (C.m || 0) + 1; const a = rand(0, 6.28), R = 130 + 26 * Math.min(8, t1), q = Math.sqrt(Math.random()), r = R * q, h = top + rand(-0.25, 0.6) * R * Math.sqrt(1.05 - q * q);
    SMOKE.add(p.x + Math.cos(a) * r, p.y + h, p.z + Math.sin(a) * r, Math.cos(a) * rand(4, 12), rand(1, 7), Math.sin(a) * rand(4, 12), rand(30, 42), 110, rand(190, 240), t1 < 3 ? 0x9a5a30 : 0x51463e, 0xaca092, 0.9, 0, 0.1, 0);
    if (t1 < 4 && C.m % 4 === 0) FIRE.add(p.x + Math.cos(a) * r * 0.7, p.y + top + rand(-50, 40), p.z + Math.sin(a) * r * 0.7, 0, rand(5, 15), 0, rand(1.5, 3), 70, 140, 0xffc070, 0xa83808, 0.8, 0, 0.2, 0);
  }
  return C.t < 16;
}
const _nkAtmo = updateAtmo;
updateAtmo = function (dt) {
  _nkAtmo(dt); if (GAME.state === 'pause') return;
  for (let i = NK_FX.clouds.length - 1; i >= 0; i--) if (!nkCloud(NK_FX.clouds[i], dt)) NK_FX.clouds.splice(i, 1);
  for (let i = NK_FX.balls.length - 1; i >= 0; i--) {
    const b = NK_FX.balls[i]; b.t += dt; const k = b.t / 9; if (k >= 1) { scene.remove(b.m); b.m.material.dispose(); NK_FX.balls.splice(i, 1); continue; }
    b.m.scale.setScalar(40 + 130 * (1 - (1 - Math.min(1, b.t / 2.2)) ** 3)); b.m.position.y = b.y + 30 + b.t * 70; b.m.material.opacity = 1 - k * k; b.m.material.color.setRGB(1, 0.9 - 0.65 * k, 0.65 - 0.62 * k);
  }
  if (NK_FX.flash > 0 || NK_FX.shown) { nkFlash.style.opacity = Math.min(1, NK_FX.flash); NK_FX.shown = NK_FX.flash > 0; NK_FX.flash = Math.max(0, NK_FX.flash - dt * 0.55); }
  const K = MISSION && MISSION.nk; if (!K || !CYC.on) return;
  NK_FX.ash += (Math.min(6, K.booms) - NK_FX.ash) * Math.min(1, dt * 0.05); const a = NK_FX.ash; if (a < 0.02) return;   // every blast leaves ash in the sky: dimmer, browner, thicker air
  sun.intensity *= 1 - 0.08 * a; scene.fog.density *= 1 + 0.07 * a; FOGD.value = scene.fog.density; scene.fog.color.lerp(_cc2.setRGB(0.28, 0.22, 0.17), 0.05 * a * CYC.tw);
};
// the map: where it will hit, and the fallout
const _nkMap = warDrawMap;
warDrawMap = function (x, P, scale, R, big) {
  _nkMap(x, P, scale, R, big); const K = MISSION && MISSION.nk; if (!K) return;
  const ring = (q, r, fill, line) => { x.beginPath(); x.arc((q.x - P.x) * scale, (q.z - P.z) * scale, Math.max(5, r * scale), 0, 7); x.fillStyle = fill; x.fill(); x.strokeStyle = line; x.lineWidth = 2; x.stroke(); };
  for (const z of K.zones) ring(z, NK.radR, 'rgba(170,230,60,0.25)', 'rgba(170,230,60,0.6)');
  for (const q of K.inc) ring(q, NK.R, 'rgba(255,70,40,0.3)', Math.floor(GAME.t * 4) % 2 ? '#ff5a3c' : '#ffd0a0');
};

// ======================= TEXT =======================
const NUKE_STR = {
  ru: { nkSect: '☢ Ядерная эскалация — победи раньше, чем сгорит мир', nkTag: 'ядерное оружие', nkEsc: 'ЭСКАЛАЦИЯ', nkStep: 'СТУПЕНЬ', nkCh: 'заряды', nkFrom: 'со ступени 3', nkLast: 'СТРАТЕГИЧЕСКИЙ УДАР ЧЕРЕЗ', nkStop: 'Захвати любую точку, чтобы остановить отсчёт', nkHit: 'удар у точки', nkRun: 'УХОДИ ИЛИ ЗАЛЯГ ЗА СКЛОН', nkRad: 'РАДИАЦИЯ — выходи из зоны',
    nkOur: 'Пуск разрешён! Ядерный заряд идёт к точке %. Всем отойти на 700 метров!', nkTheir: 'Внимание, ядерная тревога! Удар по нашим войскам у точки %!', nkWarn: '☢ ЯДЕРНЫЙ УДАР РЯДОМ!', nkNone: 'Нет готового ядерного заряда', nkReady: '☢ Тактический заряд готов: N, затем 4', nkSaved: 'Боеголовка сбита на подлёте! Эскалация снижается', nkHalt: 'Точка взята: стратегический удар отложен!',
    nkS4: 'Ступень 4: ядерные силы сторон приведены в готовность.', nkS3: 'Ступень 3: тактическое ядерное оружие разрешено обеим сторонам!', nkS2: 'Ступень 2: заряды выдают чаще. Держитесь подальше от скоплений войск.', nkS1: 'Ступень 1: мир на грани. Заканчивайте эту войну!', nkS0: 'Стратегические ракеты готовятся к старту! Возьмите любую точку, это остановит отсчёт!', nkEnd: 'Обмен стратегическими ударами. Победителей нет.',
    st3: 'тактический ядерный заряд', st3no: 'ядерный заряд: не готов' },
  uk: { nkSect: '☢ Ядерна ескалація — переможи раніше, ніж згорить світ', nkTag: 'ядерна зброя', nkEsc: 'ЕСКАЛАЦІЯ', nkStep: 'СТУПІНЬ', nkCh: 'заряди', nkFrom: 'зі ступеня 3', nkLast: 'СТРАТЕГІЧНИЙ УДАР ЧЕРЕЗ', nkStop: 'Захопи будь-яку точку, щоб зупинити відлік', nkHit: 'удар біля точки', nkRun: 'ТІКАЙ АБО ЗАЛЯЖ ЗА СХИЛ', nkRad: 'РАДІАЦІЯ — виходь із зони',
    nkOur: 'Пуск дозволено! Ядерний заряд іде до точки %. Усім відійти на 700 метрів!', nkTheir: 'Увага, ядерна тривога! Удар по наших військах біля точки %!', nkWarn: '☢ ЯДЕРНИЙ УДАР ПОРУЧ!', nkNone: 'Немає готового ядерного заряду', nkReady: '☢ Тактичний заряд готовий: N, потім 4', nkSaved: 'Боєголовку збито на підльоті! Ескалація знижується', nkHalt: 'Точку взято: стратегічний удар відкладено!',
    nkS4: 'Ступінь 4: ядерні сили сторін приведено в готовність.', nkS3: 'Ступінь 3: тактичну ядерну зброю дозволено обом сторонам!', nkS2: 'Ступінь 2: заряди видають частіше. Тримайтеся подалі від скупчень військ.', nkS1: 'Ступінь 1: світ на межі. Закінчуйте цю війну!', nkS0: 'Стратегічні ракети готуються до старту! Візьміть будь-яку точку, це зупинить відлік!', nkEnd: 'Обмін стратегічними ударами. Переможців немає.',
    st3: 'тактичний ядерний заряд', st3no: 'ядерний заряд: не готовий' },
  en: { nkSect: '☢ Nuclear escalation — win before the world burns', nkTag: 'nuclear weapons', nkEsc: 'ESCALATION', nkStep: 'STEP', nkCh: 'warheads', nkFrom: 'from step 3', nkLast: 'STRATEGIC STRIKE IN', nkStop: 'Take any point to stop the countdown', nkHit: 'strike near point', nkRun: 'GET AWAY OR LIE DOWN BEHIND A SLOPE', nkRad: 'RADIATION — leave the zone',
    nkOur: 'Launch authorised! A nuclear warhead is on its way to point %. Everyone get 700 metres away!', nkTheir: 'Nuclear alert! A strike on our troops near point %!', nkWarn: '☢ NUCLEAR STRIKE NEARBY!', nkNone: 'No nuclear warhead is ready', nkReady: '☢ Tactical warhead ready: N, then 4', nkSaved: 'The warhead was shot down! Escalation is falling', nkHalt: 'Point taken: the strategic strike is on hold!',
    nkS4: 'Step 4: both sides put their nuclear forces on alert.', nkS3: 'Step 3: tactical nuclear weapons are authorised for both sides!', nkS2: 'Step 2: warheads come faster. Stay away from large groups of troops.', nkS1: 'Step 1: the world is on the brink. Finish this war!', nkS0: 'Strategic missiles are preparing to launch! Take any point to stop the countdown!', nkEnd: 'A strategic nuclear exchange. There are no winners.',
    st3: 'a tactical nuclear warhead', st3no: 'nuclear warhead: not ready' },
};

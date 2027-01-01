'use strict';
// ======================= NUCLEAR ESCALATION =======================
// The big war with a clock on it. Escalation climbs from 20% to 100% with time and with every nuclear blast; each point the
// player's side takes and each warhead shot down brings it down a little. From step 3 (40%) both sides get tactical
// warheads: the player calls his from the N menu (4), the enemy picks our thickest troops. At 100% the race
// for the last bomb starts (tsar.js): the side that drops its biggest bomb first wins.
// The warhead is carried by a real bomber (Tu-160 or Su-24, B-52 or F-16): shoot it down before the drop and there is no blast. A player can
// fly such a bomber himself: the warhead is one of its loads. In a network game the host runs the scale, the charges and the
// calls and sends them round (nkPack, nkSay); every player sees the blast from his own copy of the bomb.
const NK = { R: 700, W: 1500, kill: 180, radR: 450, radT: 180, fly: 25, min: 900, steps: [40, 65, 85, 100], gap: { 3: 150, 2: 95, 1: 60 }, rate: 0.05, boom: 6, take: 4, save: 3, alt: 1000, back: 8000, spd: 185, hp: 950, sink: 45, rel: 600 };
const NK_FX = { clouds: [], balls: [], flash: 0, ash: 0 };
const nkStep = M => M.nk.esc >= 85 ? 1 : M.nk.esc >= 65 ? 2 : M.nk.esc >= 40 ? 3 : M.nk.esc >= 25 ? 4 : 5;
STRIKE.min[3] = NK.min;
PSPEC.tacnuke = { v: 0, g: 9.8, size: 6, r: 25, dmg: 400, kind: 'blast', life: 60, trail: 1, bombish: 1, nuke: 1, mesh: () => { const g = new THREE.Group(); tubeZ(g, 0.45, 6, smat(0x5a6048), 0, 0, 0, 12); part(g, new THREE.ConeGeometry(0.45, 1.8, 12), smat(0xb8b4a4), 0, 0, -3.9, -Math.PI / 2); for (let i = 0; i < 4; i++) part(g, BOX(0.05, 2, 0.9), smat(0x4a5040), 0, 0, 2.7, 0, 0, i * Math.PI / 2); return g; } };
PHP.tacnuke = 400;

// ---- the battles ----
const NK_PRE = {
  ru: 'Ядерная эскалация: большая война, в которой побеждает тот, кто первым сбросит главную бомбу. Шкала эскалации растёт со временем и от каждого взрыва. С третьей ступени обе стороны получают тактические заряды: N, затем 4. Заряд несёт бомбардировщик: собьёте его, и взрыва не будет. Можно и самому сесть за Су-24 или Ту-160, F-16 или B-52. Захват точек и сбитые бомбардировщики снижают шкалу. При 100% начинается отсчёт до обмена стратегическими ударами: проиграют все. Победите раньше. ',
  uk: 'Ядерна ескалація: велика війна, у якій перемагає той, хто перший скине головну бомбу. Шкала ескалації росте з часом і від кожного вибуху. З третього ступеня обидві сторони отримують тактичні заряди: N, потім 4. Заряд несе бомбардувальник: зіб’єте його, і вибуху не буде. Можна й самому сісти за Су-24 чи Ту-160, F-16 чи B-52. Захоплення точок і збиті бомбардувальники знижують шкалу. При 100% починається відлік до обміну стратегічними ударами: програють усі. Переможіть раніше. ',
  en: 'Nuclear escalation: a total war won by whoever drops the biggest bomb first. The escalation scale climbs with time and with every blast. From step three both sides get tactical warheads: N, then 4. A bomber carries the warhead: shoot it down and there is no blast. You can also fly a Su-24 or a Tu-160, an F-16 or a B-52 yourself. Taking points and shooting bombers down lowers the scale. At 100% the race starts: the USSR has a Tu-95 with the Tsar Bomba, the mujahideen an American B-52 with the B53 bomb (N, then 5). Whoever drops first wins. ',
};
const NUKE_BATTLES = ['valley', 'pass', 'green', 'desert', 'gorge', 'airbase', 'ocean', 'city'].map(id => {
  const w = WAR_BATTLES.find(b => b.base === id), pre = s => { const o = {}; for (const l of ['ru', 'uk', 'en']) o[l] = NK_PRE[l] + w.brief[s][l].slice(WAR_PRE[l].length); return o; };
  return Object.assign({}, w, { id: id + '_nuke', nuke: true, tickets: { sov: 2600, muj: 2600 }, brief: { sov: pre('sov'), muj: pre('muj') } });
});

// ---- state ----
const _nkStart = startMission;
startMission = function (def, side, L) {
  nkArms(!!def.nuke); _nkStart(def, side, L); if (!def.nuke) return;
  const M = MISSION; M.nk = { esc: 20, step: 5, ch: { sov: 0, muj: 0 }, gT: { sov: 0, muj: 0 }, aiT: 0, inc: [], waves: [], zones: [], booms: 0, fin: false, big: { sov: 0, muj: 0 }, aiB: rand(...TS.ai), own: M.pts.map(p => p.owner), was: 0, radT: 0, hudT: 0, who: null, spawnT: 0, beepT: 0 };
  M.nk.step = nkStep(M);
};
const _nkClear = clearWorld;
clearWorld = function () { _nkClear(); NK_FX.clouds.length = 0; for (const b of NK_FX.balls) scene.remove(b.m); NK_FX.balls.length = 0; NK_FX.flash = NK_FX.ash = 0; nkFlash.style.opacity = 0; nkBox.style.display = 'none'; nkMarks(); };

// ---- a bomber of one's own: the warhead among the loads, only in this mode ----
const NK_LOAD = { id: 'nuke', b: 2, bk: 'tacnuke', name: { ru: '☢ Ядерная бомба ×2 — сброс только при готовом заряде', uk: '☢ Ядерна бомба ×2 — скидання лише за готового заряду', en: '☢ Nuclear bomb ×2 — drops only when a warhead is ready' } };
const NK_PLANES = ['tu160', 'b52'];
function nkArms(on) { for (const t of NK_PLANES) { const l = ARMS[t], i = l.indexOf(NK_LOAD); if (on && i < 0) l.push(NK_LOAD); else if (!on && i >= 0) l.splice(i, 1); } }
let nkVeh = null;
function nkLoadout() {   // main.js calls it before it draws the loadout screen
  const on = !!(GAME.mission && GAME.mission.nuke), L = curLoad(); nkArms(on);
  if (on && NK_PLANES.includes(L.veh) && nkVeh !== L.veh) { L.arm = L.arm || {}; L.arm[L.veh] = 'nuke'; }   // the bomber is taken for the warhead; another load can still be chosen
  nkVeh = on ? L.veh : null;
}
const _nkFire = airFire;
airFire = function (u, what, aimP, target = null) {
  if (what === 'bomb' && u.player && u.bombK === 'tacnuke' && u.ammoB > 0 && u.mgT <= 0 && !u.bayQ) {
    const K = MISSION && MISSION.nk; if (!K || K.ch[u.side] < 1) { HUD.msg(tr('nkNone')); return; }
    const F = (MAP.fields || []).find(f => f.side === u.side && Math.hypot(f.x - u.pos.x, f.z - u.pos.z) < 1500); if (F || u.onGear) { HUD.msg(tr('nkHome')); return; }
    if (u.pos.y - heightAt(u.pos.x, u.pos.z) < 800) { HUD.msg(tr('nkLow')); return; }
  }
  return _nkFire(u, what, aimP, target);
};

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
  let h = `<span style="color:${col}">☢ ${tr('nkEsc')} ${Math.floor(K.esc)}% · ${tr('nkStep')} ${s}</span> · ${tr('nkCh')} ${K.ch[PL.side]}${s > 3 ? ' (' + tr('nkFrom') + ')' : K.ch[PL.side] ? ' · N → 4 / 6' : ' (' + Math.max(1, Math.ceil(K.gT[PL.side])) + ' ' + tr('u_s') + ')'}`;
  h += `<div style="height:5px;margin-top:4px;background:rgba(255,255,255,.16)"><div style="height:5px;width:${Math.min(100, K.esc)}%;background:${col}"></div></div>`;
  if (K.fin) h += tsHud(K);
  for (const q of K.inc) {
    const d = Math.hypot(q.x - me.x, q.z - me.z), near = d < (q.big ? 2500 : NK.R + 100), km = d => d < 1000 ? Math.round(d) + ' ' + tr('u_m') : (d / 1000).toFixed(1) + ' ' + tr('u_km');
    if (q.b && q.side !== PL.side) h += `<div style="color:#ffb060">✈ ${tr('nkBomber')} ${(q.cm === 2 && !q.ty ? tr('cxM') + ' ' + cxName(q.side) : tr('veh_' + (q.ty || (q.big ? tsPlane : nkPlane)(q.side))))} · ${km(Math.hypot(q.b.x - me.x, q.b.y - me.y, q.b.z - me.z))} · ${tr('nkShoot')}</div>`;
    h += `<div style="color:${near ? '#ff5a3c' : '#e8c9a0'}">☢ ${tr('nkHit')} ${nkPoint(q.x, q.z)}: ${Math.max(0, Math.ceil(q.t))} ${tr('u_s')} · ${km(d)}${near ? ' · ' + tr('nkRun') : ''}</div>`;
  }
  if (K.zones.some(z => Math.hypot(z.x - me.x, z.z - me.z) < NK.radR)) h += `<div style="color:#b7f05a">☢ ${tr('nkRad')}</div>`;
  h += foHud(K, me);   // js/fallout.js
  if (h !== K.h) { nkBox.innerHTML = h; K.h = h; } nkBox.style.display = K.over ? 'none' : 'block';
}
const nkPlane = side => side === 'muj' ? 'b52' : 'tu160';
// a mark on each bomber that still carries its warhead
const NK_MARKS = [];
function nkMarks() {
  const l = MISSION && MISSION.nk && GAME.state === 'play' ? MISSION.nk.inc.filter(q => q.b) : [];
  while (NK_MARKS.length < l.length) { const e = document.createElement('div'); e.style.cssText = 'position:absolute;transform:translate(-50%,-150%);font:700 14px sans-serif;text-shadow:0 0 4px #000;white-space:nowrap;pointer-events:none'; $('hud').appendChild(e); NK_MARKS.push(e); }
  NK_MARKS.forEach((e, i) => {
    const q = l[i], s = q && toScreen(q.b); if (!s || s.off) { e.style.display = 'none'; return; }
    e.style.display = 'block'; e.style.left = s.x + 'px'; e.style.top = s.y + 'px'; e.style.color = q.side === PL.side ? '#8fc4ff' : '#ff6a4c'; e.textContent = '☢ ' + (camera.position.distanceTo(q.b) / 1000).toFixed(1) + ' ' + tr('u_km');
  });
}
function nkSiren() { if (!AU.ctx) return; const t = anow(); for (let i = 0; i < 3; i++) { tone(AU.master, t + i * 1.5, 'sawtooth', 330, 640, 0.75, 0.16, 0.1); tone(AU.master, t + i * 1.5 + 0.75, 'sawtooth', 640, 330, 0.75, 0.16, 0.1); } }

// ---- the news: the host tells every player, each reads it from his own side ----
function nkSay(code, side, x, z) {
  if (MP.host && netLive()) NET.ev.push(['nk', code, side, r2(x), r2(z)]);
  const M = MISSION; if (!M || !M.nk) return; const mine = side === PL.side, at = nkPoint(x, z), me = nkMe(), d = Math.hypot(x - me.x, z - me.z);
  if (code === 'go') { HUD.radio(tr(mine ? 'nkOur' : 'nkTheir').replace('%', at)); if (!mine) nkSiren(); }
  else if (code === 'drop') { HUD.radio(tr(mine ? 'nkDropO' : 'nkDropT').replace('%', at)); if (!mine) nkSiren(); }
  else if (code === 'down') HUD.radio(tr(mine ? 'nkLost' : 'nkKilled'));
  else if (code === 'save') HUD.radio(tr('nkSaved'));
  else if (code === 'tgo') { HUD.radio(tr(mine ? 'tsOur' : 'tsTheir').replace('%', at)); if (!mine) { nkSiren(); HUD.warn(tr('nkBomber') + ' ' + tr('veh_' + tsPlane(side)) + '! ' + tr('nkShoot')); } }
  else if (code === 'tsar') doomStart(side, x, z);
  if ((code === 'go' || code === 'drop') && d < NK.R + 400) HUD.warn(tr('nkWarn'));
}
// ---- a call: one bomber with one warhead, from NK.back metres away ----
function nkLaunch(x, z, side, from) {
  const K = MISSION.nk; if (K.ch[side] < 1) return null; K.ch[side]--;
  const p = V3(x, heightAt(x, z), z), a = strikeHeading(p, 2), sx = x + Math.sin(a) * NK.back, sz = z + Math.cos(a) * NK.back, ty = Math.random() < 0.5 ? side === 'muj' ? 'f16' : Math.random() < 0.4 ? 'il28' : 'su24' : nkPlane(side), u = addVeh(ty, side, sx, sz, a, { alt: 0, crew: true });
  if (!u.S.high) u.S = Object.assign({}, u.S, { high: true });   // the Su-24 and the F-16 fly this strike like the heavy bombers
  u.pos.y = Math.max(p.y + NK.alt, heightAt(sx, sz) + 400); u.speed = NK.spd; u.hp = u.maxHp = NK.hp; u.ammoB = 1; u.ammoC = 0; u.bombK = 'tacnuke'; u.nkBy = from || null;
  Object.assign(u.ai, { alt: NK.alt, strike: p, big: 3, dropT: 0, load: 1 });
  const q = u.nk = { x, z, side, ty, t: NK.back / NK.spd, u, p: null, b: u.pos }; K.inc.push(q); nkSay('go', side, x, z); return q;
}
const _nkHeavy = callHeavy;
callHeavy = function (p, side, kind, by = null) {
  if (kind === 3 && !(MP.client && netLive())) { if (MISSION && MISSION.nk) nkLaunch(p.x, p.z, side, by); return; }
  return _nkHeavy(p, side, kind);
};
const _nkBig = bigStrike;
bigStrike = function (u, dt, tp, alt) {
  if (u.ai.big !== 3) return _nkBig(u, dt, tp, alt);
  const A = u.ai, q = u.nk, d = Math.hypot(tp.x - u.pos.x, tp.z - u.pos.z); airMove(u, dt, V3(tp.x, tp.y + alt, tp.z), NK.spd, 0.5);
  const h = Math.max(50, u.pos.y - 3 - tp.y), fall = h / NK.sink, lead = NK.rel; if (q)   // the bomb comes down on a parachute, so the bomber has to come close
    q.t = Math.max(0, d - lead) / Math.max(60, u.speed) + fall;
  if (d < lead + 800) u.bayT = 1.6;
  if (d < lead && u.ammoB > 0) {
    u.ammoB = 0; const p = launch('tacnuke', V3(0, -3, 0).applyEuler(u.root.rotation).add(u.pos), V3((tp.x - u.pos.x) / fall, -NK.sink, (tp.z - u.pos.z) / fall), u);
    if (q) { q.p = p; q.b = null; q.t = fall; nkSay('drop', u.side, tp.x, tp.z); } u.nk = null;
  }
  if (u.ammoB <= 0) { A.done = true; A.away = V3(u.pos.x - Math.sin(u.yaw) * 6000, 0, u.pos.z - Math.cos(u.yaw) * 6000); }
};
// a bomb dropped by a player from his own bomber: it takes one of his side's charges
const _nkProj = launch;
launch = function (type, o, v, owner, target = null) {
  const p = _nkProj(type, o, v, owner, target), K = type === 'tacnuke' && MISSION && MISSION.nk;
  if (type === 'tacnuke' && owner && !(owner.player || owner.remote || owner.rplayer)) {   // from a called bomber: a steady fall under a parachute
    p.S = Object.assign({}, PSPEC.tacnuke, { g: 0, trail: 0 }); const c = part(p.mesh, new THREE.SphereGeometry(5, 16, 8, 0, 6.283, 0, 1.5), linMat(new THREE.MeshStandardMaterial({ color: 0xd8d2c0, side: THREE.DoubleSide, roughness: 1 })), 0, 0, 14, Math.PI / 2); c.castShadow = false;
  }
  if (K && owner && (owner.player || owner.remote)) {
    K.ch[owner.side] = Math.max(0, K.ch[owner.side] - 1);
    if (!MP.client) {
      const h = Math.max(20, o.y - heightAt(o.x, o.z)), t = (v.y + Math.sqrt(v.y * v.y + 19.6 * h)) / 9.8, x = o.x + v.x * t, z = o.z + v.z * t;
      K.inc.push({ x, z, side: owner.side, t, u: null, p, b: null }); nkSay('drop', owner.side, x, z);
    }
  }
  return p;
};
const _nkBomb = callBomb;
callBomb = function (mp) {
  if (PL.strike !== 3) return _nkBomb(mp);
  const M = MISSION; if (!M || !M.nk) { PL.strike = 0; return; }
  if (M.nk.ch[PL.side] < 1) { HUD.msg(tr('nkNone')); return; }
  let p = mp;
  if (!p) { const d = V3(0, 0, -1).applyEuler(camera.rotation), r = castRay(camera.position, d, 2500, PL.body); if (!r) { HUD.msg(tr('airNoPoint')); return; } p = V3().copy(camera.position).addScaledVector(d, r.t); }
  if (Math.hypot(p.x - nkMe().x, p.z - nkMe().z) < NK.min) { HUD.msg(tr('stClose').replace('%', NK.min)); return; }
  callHeavy(p, PL.side, 3, PL.body);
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
  if (!p.S.nuke) return _nkExplode(p, at, hit);
  if (p.down || p.burst) {   // it was shot down: no nuclear blast
    const M = MISSION; if (M && M.nk && !MP.client) { M.nk.esc = Math.max(0, M.nk.esc - NK.save); nkSay('save', p.side, at.x, at.z); }
    return _nkExplode(p, at, hit);
  }
  const o = p.owner; scene.remove(p.mesh); nkBoom(V3(at.x, heightAt(at.x, at.z), at.z), o && (o.nkBy || (o.player || o.remote ? o : null)));
};
const nkBall = () => new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, fog: false, depthWrite: false });
{ const o = new THREE.Mesh(SPH, nkBall()); o.visible = false; scene.add(o); }   // never seen: its shader is made while loading, not in the flash
function nkBoom(at, by, show = false) {
  const c = camera.position, d = c.distanceTo(at), to = V3().copy(at).sub(c).normalize(), look = to.dot(V3(0, 0, -1).applyQuaternion(camera.quaternion));
  const open = losClear(c, V3(at.x, at.y + 150, at.z)) ? 1 : 0.45;
  NK_FX.flash = Math.max(NK_FX.flash, clamp((look > 0.4 ? 1.5 : 0.9) * open * (1 - d / 16000), 0, 1.5));
  flashLight(V3(at.x, at.y + 120, at.z), 30000, 6000, 2.5); BW.W = BW.nuke; explosionFx(at, 14);
  const m = new THREE.Mesh(SPH, nkBall()); m.position.copy(at); scene.add(m); NK_FX.balls.push({ m, t: 0, y: at.y });
  NK_FX.clouds.push({ p: at.clone(), t: 0, n: 0 });
  for (let i = 0; i < 150; i++) { const a = rand(0, 6.28), s = rand(90, 190); SMOKE.add(at.x + Math.cos(a) * 30, at.y + rand(2, 12), at.z + Math.sin(a) * 30, Math.cos(a) * s, rand(0, 6), Math.sin(a) * s, rand(7, 13), 25, rand(80, 130), 0xc0a884, 0xc8b89c, 0.8, 0, 0.35, 0); }
  for (let i = 0; i < 6; i++) { const q = V3(at.x + rand(-220, 220), 0, at.z + rand(-220, 220)); q.y = heightAt(q.x, q.z); scorch(q, 14); addFire(scene, q, 4, 60); }
  scorch(at, 60);
  const M = MISSION; if (!M || !M.nk) return;
  M.nk.waves.push({ at: at.clone(), r: 0, by, heard: false, show, done: new Set() }); if (show) return;
  M.nk.zones.push({ x: at.x, z: at.z, t: NK.radT }); if (!MP.client) { M.nk.booms++; M.nk.esc += NK.boom; }
}
// the shock wave runs out at the speed of sound: a hill between it and a man saves him, lying down helps
function nkWave(w, dt) {
  const r0 = w.r = Math.max(w.r, 170); w.r += bwV(BW.nuke, w.r) * dt;   // what is seen and heard of it is in shock.js
  if (w.show || r0 > NK.W) return w.r < 15000;
  const from = !MP.client && w.by && w.by.alive ? w.by : null, src = V3(w.at.x, w.at.y + 70, w.at.z);
  for (const u of UNITS.slice()) {
    if (!u.alive || u.inVeh || u.mirror || u.remote || w.done.has(u)) continue;   // (in a network game each player counts his own soldier and machines, the host all the rest)
    const c = unitCenter(u, V3()), d = c.distanceTo(w.at); if (d > w.r || d > NK.W) continue; w.done.add(u);
    let k = 900 * Math.exp(-(d - NK.kill) / 190);   // weaker and weaker, with no edge
    const me = u.isPlayer || u.player;
    if (d < NK.kill) k = 1e5; else { if (u.kind === 'man' && knSafe(u.pos)) k = 0; else if (!losClear(src, c)) k *= 0.2; if (u.isPlayer && PL.proneT) k *= 0.6; }
    if (isAir(u)) u.hitAt = null; if (k <= 1) continue;
    const ap = MP.applying; MP.applying = true; try { damage(u, k, 'blast', me ? null : from, 'body', V3().copy(c).sub(w.at).normalize()); } finally { MP.applying = ap; }
  }
  if (!MP.client) for (const q of WAR.sq) {
    if (q.real || q.n <= 0 || w.done.has(q)) continue; const d = Math.hypot(q.x - w.at.x, q.z - w.at.z); if (d > w.r || d > NK.R) continue; w.done.add(q);
    warHit(q, Math.round(q.n * (d < NK.kill ? 1 : clamp((1 - d / NK.R) * 1.7, 0, 1) * (0.5 + 0.5 * warCover(q)))), from); q.fight = 4;
  }
  return w.r < 15000;
}
// the fallout: a man on foot in the zone loses health, armour keeps most of it out, an aircraft above 150 m gets none
function nkRad(K, T) {
  for (const u of UNITS.slice()) {
    if (!u.alive || u.kind !== 'man' || u.inVeh && !u.isPlayer || u.mirror || u.remote) continue;
    const pos = u.isPlayer ? nkMe() : u.pos; let k = 0; for (const z of K.zones) k = Math.max(k, (1 - Math.hypot(z.x - pos.x, z.z - pos.z) / NK.radR) * Math.min(1, z.t / 40));
    if (k <= 0) continue;
    if (!u.isPlayer) { damage(u, 5 * k * T, 'bullet', null); continue; }
    const V = PL.veh || PL.ride; if (V && isAir(V) && V.pos.y - heightAt(V.pos.x, V.pos.z) > 150 || MISSION.t - K.spawnT < 10 || CHEAT.god) continue;
    if (AU.ctx) for (let i = 0; i < 3 + k * 14; i++) burst(AU.master, anow() + Math.random() * T, 'highpass', 3500, 1, 0.012, 0.22, 0.001);   // the Geiger counter
    u.hp -= (2 + 7 * k) * T * (V ? 0.2 : 1); if (u.hp <= 0) kill(u, null, 'blast');
  }
  if (!MP.client) for (const q of WAR.sq) if (!q.real && q.n > 0) for (const z of K.zones) { const d = Math.hypot(z.x - q.x, z.z - q.z); if (d < NK.radR) { warHit(q, q.n * 0.02 * (1 - d / NK.radR) * T, null); break; } }
}

// ---- the course of the crisis ----
const _nkMission = updateMission;
updateMission = function (dt) {
  _nkMission(dt); const M = MISSION; if (!M || !M.nk) return; const K = M.nk;
  if (PL.body !== K.who) { K.who = PL.body; K.spawnT = M.t; }
  for (let i = K.waves.length - 1; i >= 0; i--) if (!nkWave(K.waves[i], dt)) K.waves.splice(i, 1);
  for (let i = K.inc.length - 1; i >= 0; i--) {
    const q = K.inc[i]; q.t -= dt; if (MP.client) { if (q.t < -2) K.inc.splice(i, 1); else if (q.b && q.v) q.b.addScaledVector(q.v, dt); continue; }
    if (q.p) { if (!PROJ.includes(q.p)) K.inc.splice(i, 1); }
    else if (!q.u.alive || q.u.falling) { K.inc.splice(i, 1); q.u.nk = null; if (q.big) K.big[q.side] = TS.again; K.esc = Math.max(0, K.esc - NK.save); nkSay('down', q.side, q.x, q.z); }   // the bomber went down with its warhead
    else if (q.u.gone || !UNITS.includes(q.u)) K.inc.splice(i, 1);
  }
  for (let i = K.zones.length - 1; i >= 0; i--) if ((K.zones[i].t -= dt) <= 0) K.zones.splice(i, 1);
  if ((K.radT -= dt) <= 0) { K.radT = 0.5; if (K.zones.length) nkRad(K, 0.5); }
  if ((K.hudT -= dt) <= 0) { K.hudT = 0.2; nkHud(); }
  nkMarks(); if (M.ended || K.over) return;
  for (const a of ['sov', 'muj']) K.big[a] = Math.max(0, K.big[a] - dt);
  if (!MP.client) nkRule(M, K, dt); else for (const a of ['sov', 'muj']) K.gT[a] = Math.max(0, K.gT[a] - dt);
  if (M.ended) return;
  const s = nkStep(M); if (s !== K.step) { if (s < K.step) { HUD.radio(tr('nkS' + s)); nkSiren(); if (s <= 3) HUD.warn(tr('nkStep') + ' ' + s); } K.step = s; }
  const ch = K.ch[PL.side]; if (ch > K.was) { HUD.msg(tr('nkReady')); SND.beep(880, 0.2); } K.was = ch;
  if (K.fin && !K.finS) { HUD.radio(tr('tsGo')); HUD.warn(tr('tsRace')); nkSiren(); } K.finS = K.fin;
};
// the sides that have a player: they fire their charges themselves
const nkHumans = () => { const h = new Set([PL.side]); if (MP.host) for (const c of NET.conns) if (c.open && c.side) h.add(c.side); return h; };
function nkRule(M, K, dt) {   // alone or on the host
  const men = nkHumans();
  M.pts.forEach((p, i) => { if (p.owner !== K.own[i]) { if (men.has(p.owner)) K.esc = Math.max(0, K.esc - NK.take); K.own[i] = p.owner; } });
  K.esc = Math.min(100, K.esc + NK.rate * dt); const s = nkStep(M);
  for (const a of ['sov', 'muj']) {
    if (s <= 3 && K.ch[a] < 2 && (K.gT[a] -= dt) <= 0) { K.gT[a] = NK.gap[s]; K.ch[a]++; }
    if (men.has(a) || s > 3 || K.ch[a] < 1 || K.inc.some(q => q.side === a) || (K.aiT -= dt) > 0) continue;
    K.aiT = rand(15, 45); const q = nkTarget(a); if (q) nkLaunch(q.x + rand(-60, 60), q.z + rand(-60, 60), a, null);
  }
  if (K.esc >= 100) K.fin = true; if (K.fin) { K.esc = 100; tsRule(K, dt, men); }   // the race: tsar.js
}
// the host's state for the guests, twice a second
function nkPack() {
  const K = MISSION && MISSION.nk; if (!K) return null; const R = Math.round;
  return { e: r2(K.esc), c: [K.ch.sov, K.ch.muj], g: [r2(K.gT.sov), r2(K.gT.muj)], n: K.fin ? 1 : 0, l: [r2(K.big.sov), r2(K.big.muj)], b: K.booms, z: K.zones.map(z => [R(z.x), R(z.z), r2(z.t)]),
    i: K.inc.map(q => [R(q.x), R(q.z), q.side, r2(q.t), q.b ? [R(q.b.x), R(q.b.y), R(q.b.z), R((q.p || q.u).vel.x), R((q.p || q.u).vel.z)] : 0, q.big || 0, q.cm || 0, q.ty || 0]) };
}
function nkUnpack(d) {
  const K = MISSION && MISSION.nk; if (!K || !d) return;
  K.esc = d.e; [K.ch.sov, K.ch.muj] = d.c; [K.gT.sov, K.gT.muj] = d.g; K.fin = !!d.n; [K.big.sov, K.big.muj] = d.l; K.booms = d.b; K.zones = d.z.map(z => ({ x: z[0], z: z[1], t: z[2] }));
  K.inc = d.i.map(q => ({ x: q[0], z: q[1], side: q[2], t: q[3], u: null, p: null, b: q[4] ? V3(q[4][0], q[4][1], q[4][2]) : null, v: q[4] ? V3(q[4][3], 0, q[4][4]) : null, big: q[5], cm: q[6], ty: q[7] }));
}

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
    if (t1 < 4 && C.m % 4 === 0) FIRE.add(p.x + Math.cos(a) * r * 0.7, p.y + top + rand(-50, 40), p.z + Math.sin(a) * r * 0.7, 0, rand(5, 15), 0, rand(1.5, 3), 70, 140, 0xffc070, 0xb8601c, 0.8, 0, 0.2, 0);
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
  for (const q of K.inc) {
    const c = Math.floor(GAME.t * 4) % 2 ? '#ff5a3c' : '#ffd0a0'; ring(q, q.big ? 2500 : NK.R, 'rgba(255,70,40,0.3)', c);
    if (q.b) { ring(q.b, 0, q.side === PL.side ? '#4a8fd8' : '#e0452c', '#fff'); x.beginPath(); x.moveTo((q.b.x - P.x) * scale, (q.b.z - P.z) * scale); x.lineTo((q.x - P.x) * scale, (q.z - P.z) * scale); x.strokeStyle = c; x.lineWidth = 1; x.stroke(); }
  }
};

// ======================= TEXT =======================
const NUKE_STR = {
  ru: { nkSect: '☢ Ядерная эскалация — победи раньше, чем сгорит мир', nkTag: '25 км, 2000 на 2000 · ядерное оружие', nkEsc: 'ЭСКАЛАЦИЯ', nkStep: 'СТУПЕНЬ', nkCh: 'заряды', nkFrom: 'со ступени 3', nkLast: 'СТРАТЕГИЧЕСКИЙ УДАР ЧЕРЕЗ', nkStop: 'Захвати любую точку, чтобы остановить отсчёт', nkHit: 'удар у точки', nkRun: 'УХОДИ ИЛИ ЗАЛЯГ ЗА СКЛОН', nkRad: 'РАДИАЦИЯ — выходи из зоны',
    nkBomber: 'ЯДЕРНЫЙ', nkShoot: 'СБЕЙ ЕГО', nkDropO: 'Ядерная бомба сброшена у точки %! Все в укрытие!', nkDropT: 'Враг сбросил ядерную бомбу у точки %! В укрытие!', nkKilled: 'Ядерный бомбардировщик врага сбит! Эскалация снижается', nkLost: 'Наш бомбардировщик с ядерной бомбой сбит!', nkLow: 'Слишком низко: набери 800 м, иначе взрыв достанет тебя', nkHome: 'Свой аэродром рядом: сброс запрещён',
    nkOur: 'Пуск разрешён! Бомбардировщик с ядерной бомбой идёт к точке %. Всем отойти на 700 метров!', nkTheir: 'Ядерная тревога! Бомбардировщик врага идёт к точке %. Сбейте его!', nkWarn: '☢ ЯДЕРНЫЙ УДАР РЯДОМ!', nkNone: 'Нет готового ядерного заряда', nkReady: '☢ Тактический заряд готов: N, затем 4', nkSaved: 'Боеголовка сбита на подлёте! Эскалация снижается', nkHalt: 'Точка взята: стратегический удар отложен!',
    nkS4: 'Ступень 4: ядерные силы сторон приведены в готовность.', nkS3: 'Ступень 3: тактическое ядерное оружие разрешено обеим сторонам!', nkS2: 'Ступень 2: заряды выдают чаще. Держитесь подальше от скоплений войск.', nkS1: 'Ступень 1: мир на грани. Заканчивайте эту войну!', nkS0: 'Стратегические ракеты готовятся к старту! Возьмите любую точку, это остановит отсчёт!', nkEnd: 'Обмен стратегическими ударами. Победителей нет.',
    st3: 'тактический ядерный заряд', st3no: 'ядерный заряд: не готов' },
  uk: { nkSect: '☢ Ядерна ескалація — переможи раніше, ніж згорить світ', nkTag: '25 км, 2000 на 2000 · ядерна зброя', nkEsc: 'ЕСКАЛАЦІЯ', nkStep: 'СТУПІНЬ', nkCh: 'заряди', nkFrom: 'зі ступеня 3', nkLast: 'СТРАТЕГІЧНИЙ УДАР ЧЕРЕЗ', nkStop: 'Захопи будь-яку точку, щоб зупинити відлік', nkHit: 'удар біля точки', nkRun: 'ТІКАЙ АБО ЗАЛЯЖ ЗА СХИЛ', nkRad: 'РАДІАЦІЯ — виходь із зони',
    nkBomber: 'ЯДЕРНИЙ', nkShoot: 'ЗБИЙ ЙОГО', nkDropO: 'Ядерну бомбу скинуто біля точки %! Усі в укриття!', nkDropT: 'Ворог скинув ядерну бомбу біля точки %! В укриття!', nkKilled: 'Ядерний бомбардувальник ворога збито! Ескалація знижується', nkLost: 'Наш бомбардувальник з ядерною бомбою збито!', nkLow: 'Занадто низько: набери 800 м, інакше вибух дістане тебе', nkHome: 'Свій аеродром поруч: скидання заборонено',
    nkOur: 'Пуск дозволено! Бомбардувальник з ядерною бомбою йде до точки %. Усім відійти на 700 метрів!', nkTheir: 'Ядерна тривога! Ворожий бомбардувальник іде до точки %. Збийте його!', nkWarn: '☢ ЯДЕРНИЙ УДАР ПОРУЧ!', nkNone: 'Немає готового ядерного заряду', nkReady: '☢ Тактичний заряд готовий: N, потім 4', nkSaved: 'Боєголовку збито на підльоті! Ескалація знижується', nkHalt: 'Точку взято: стратегічний удар відкладено!',
    nkS4: 'Ступінь 4: ядерні сили сторін приведено в готовність.', nkS3: 'Ступінь 3: тактичну ядерну зброю дозволено обом сторонам!', nkS2: 'Ступінь 2: заряди видають частіше. Тримайтеся подалі від скупчень військ.', nkS1: 'Ступінь 1: світ на межі. Закінчуйте цю війну!', nkS0: 'Стратегічні ракети готуються до старту! Візьміть будь-яку точку, це зупинить відлік!', nkEnd: 'Обмін стратегічними ударами. Переможців немає.',
    st3: 'тактичний ядерний заряд', st3no: 'ядерний заряд: не готовий' },
  en: { nkSect: '☢ Nuclear escalation — win before the world burns', nkTag: '25 km, 2000 vs 2000 · nuclear weapons', nkEsc: 'ESCALATION', nkStep: 'STEP', nkCh: 'warheads', nkFrom: 'from step 3', nkLast: 'STRATEGIC STRIKE IN', nkStop: 'Take any point to stop the countdown', nkHit: 'strike near point', nkRun: 'GET AWAY OR LIE DOWN BEHIND A SLOPE', nkRad: 'RADIATION — leave the zone',
    nkBomber: 'NUCLEAR', nkShoot: 'SHOOT IT DOWN', nkDropO: 'Nuclear bomb dropped near point %! Everyone take cover!', nkDropT: 'The enemy dropped a nuclear bomb near point %! Take cover!', nkKilled: 'The enemy nuclear bomber is down! Escalation is falling', nkLost: 'Our bomber with the nuclear bomb was shot down!', nkLow: 'Too low: climb to 800 m or the blast will reach you', nkHome: 'Your own airfield is near: no drop here',
    nkOur: 'Strike authorised! Our bomber with a nuclear bomb is on its way to point %. Everyone get 700 metres away!', nkTheir: 'Nuclear alert! An enemy bomber is heading for point %. Shoot it down!', nkWarn: '☢ NUCLEAR STRIKE NEARBY!', nkNone: 'No nuclear warhead is ready', nkReady: '☢ Tactical warhead ready: N, then 4', nkSaved: 'The warhead was shot down! Escalation is falling', nkHalt: 'Point taken: the strategic strike is on hold!',
    nkS4: 'Step 4: both sides put their nuclear forces on alert.', nkS3: 'Step 3: tactical nuclear weapons are authorised for both sides!', nkS2: 'Step 2: warheads come faster. Stay away from large groups of troops.', nkS1: 'Step 1: the world is on the brink. Finish this war!', nkS0: 'Strategic missiles are preparing to launch! Take any point to stop the countdown!', nkEnd: 'A strategic nuclear exchange. There are no winners.',
    st3: 'a tactical nuclear warhead', st3no: 'nuclear warhead: not ready' },
};

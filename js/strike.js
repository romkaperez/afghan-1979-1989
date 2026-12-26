'use strict';
// ======================= CALLING THE HEAVY BOMBERS =======================
// N opens a short menu: the carpet of three, one Tu-160 with twelve Kh-101, or one Tu-160 with two FAB-9000. The
// mujahideen get a B-1B with cruise missiles or with 24 Mk-84. On foot the point is under the crosshair, in a vehicle on the map.
const STRIKE = { open: false, t: 0, cd: [150, 200, 240], min: [150, 150, 350] };
const strikeMin = () => STRIKE.min[PL.strike || 0];
const strikeWait = () => MISSION && MISSION.bombCd > MISSION.t ? Math.ceil(MISSION.bombCd - MISSION.t) : 0;
const strikeBox = document.createElement('div');
strikeBox.style.cssText = 'position:absolute;left:58%;top:34%;display:none;padding:10px 16px;background:rgba(20,18,14,.78);border:1px solid rgba(242,201,76,.5);border-radius:6px;color:#eee6d0;font:15px/1.7 sans-serif;white-space:nowrap;pointer-events:none';
$('hud').appendChild(strikeBox);
function strikeShow(on) {
  STRIKE.open = on; STRIKE.t = 8; strikeBox.style.display = on ? 'block' : 'none'; if (on) strikeDraw();
}
function strikeDraw() {
  const w = strikeWait(); STRIKE.w = w;
  const muj = PL.side === 'muj', fast = PL.char && PL.char.fastSupport, l = [tr(fast ? 'stR' : muj ? 'st0M' : 'st0'), tr(muj ? 'st1M' : 'st1'), tr(muj ? 'st2M' : 'st2')];
  if (MISSION && MISSION.nk) l.push(MISSION.nk.ch[PL.side] > 0 ? '<span style="color:#ffb060">☢ ' + tr('st3') + '</span>' : '<span style="opacity:.6">☢ ' + tr('st3no') + '</span>');
  strikeBox.innerHTML = `<b style="color:#f2c94c">${tr('stTitle')}</b>` + l.map((s, i) => `<br><b style="color:#f2c94c">${i + 1}</b> — ${s}`).join('') + `<br><small>${w ? '<span style="color:#e8836f">' + tr('stWait').replace('%', w) + '</span>' : tr(PL.veh ? 'stHintV' : 'stHint')}</small>`;
}
const _strikeKey = playerKey;
playerKey = function (code) {
  if (GAME.state === 'play' && PL.body && PL.body.alive) {
    if (!PL.veh) PL.callMap = null;   // a call map left open in a vehicle that was left or lost
    if (PL.evacMap === 'bomb' && code === 'KeyN') { PL.evacMap = null; SND.click(); return; }
    if (PL.evacMap) return _strikeKey(code);
    if (STRIKE.open) {
      const k = ['Digit1', 'Digit2', 'Digit3', MISSION && MISSION.nk ? 'Digit4' : ''].indexOf(code);
      if (k === 3 && MISSION.nk.ch[PL.side] < 1) { STRIKE.t = 8; HUD.msg(tr('nkNone')); SND.click(); return; }
      if (k >= 0 && k < 3 && strikeWait()) { STRIKE.t = 8; SND.click(); return; }   // not ready: the menu shows how long
      if (k >= 0) { strikeShow(false); PL.strike = k; SND.click(); if (PL.veh) { PL.callMap = null; _strikeKey('KeyN'); } else if (strikeSees()) callBomb(); else strikeMap(); return; }
      strikeShow(false); if (code === 'KeyN') { SND.click(); return; }
    } else if (code === 'KeyN' && MISSION && PL.callMap !== 'bomb') {
      strikeShow(true); SND.click(); return;
    }
  }
  return _strikeKey(code);
};
// on foot: is there a point far enough away under the crosshair? If not, the big map opens to choose it there
function strikeSees() {
  const d = V3(0, 0, -1).applyEuler(camera.rotation), r = castRay(camera.position, d, 2500, PL.body);
  return !!r && V3().copy(camera.position).addScaledVector(d, r.t).distanceTo(PL.body.pos) >= strikeMin();
}
function strikeMap() {
  if (PL.ride || PL.armor) { callBomb(); return; }   // no hands for the map up there: the usual message
  const s = 640 / (WORLD.play * 2.1);
  PL.evacMap = 'bomb'; PL.mapCur = { x: clamp(320 + PL.body.pos.x * s, 0, 640), y: clamp(320 + PL.body.pos.z * s, 0, 640) }; PL.emapL = PL.emapR = true;
}
const _strikeBomb = callBomb;
callBomb = function (mp) {
  const k = PL.strike || 0; if (!k) return _strikeBomb(mp);
  const w = strikeWait(); if (w) { HUD.msg(tr('airWait') + w + ' ' + tr('u_s')); return; }
  let p = mp;
  if (!p) { const d = V3(0, 0, -1).applyEuler(camera.rotation), r = castRay(camera.position, d, 2500, PL.body); if (!r) { HUD.msg(tr('airNoPoint')); return; } p = V3().copy(camera.position).addScaledVector(d, r.t); }
  if (p.distanceTo(PL.veh ? PL.veh.pos : PL.body.pos) < strikeMin()) { HUD.msg(tr('stClose').replace('%', strikeMin())); return; }
  if (MISSION) MISSION.bombCd = MISSION.t + STRIKE.cd[k];
  PL.smoke = { p, t: 40 }; HUD.radio(tr('stGo' + k + (PL.side === 'muj' ? 'M' : ''))); callHeavy(p, PL.side, k);
};
// the way in: of 24 headings the one with the lowest ground under the missiles or the falling bombs (the maps have ridges
// 450 m high round them); among equally good ones a random one
function strikeHeading(p, kind) {
  let best = 0, bs = 1e9; const a0 = rand(0, Math.PI * 2);
  for (let i = 0; i < 24; i++) {
    const a = a0 + i * Math.PI / 12; let s = 0;
    for (let d = 100; d < 4400; d += 100) {
      const h = heightAt(p.x + Math.sin(a) * d, p.z + Math.cos(a) * d) - p.y;
      s = Math.max(s, kind === 1 ? h - 60 : h + 60 - 1100 * (1 - (1 - d / 4300) ** 2));   // missiles: low hills; bombs: under the parabola
    }
    if (s < bs - 1) { bs = s; best = a; }
  }
  return best;
}
// one bomber on its way to the point; a guest's call is flown by the host
function callHeavy(p, side, kind) {
  if (MP.client && netLive()) { NET.ev.push(['c', 3 + kind, r2(p.x), r2(p.y), r2(p.z), side]); return; }
  const muj = side === 'muj', a = strikeHeading(p, kind), back = 6000, u = addVeh(muj ? 'b1b' : 'tu160', side, p.x + Math.sin(a) * back, p.z + Math.cos(a) * back, a, { alt: 0, crew: true });
  u.pos.y = p.y + 1100; u.speed = 250; u.ammoB = 0; u.ammoC = 0;
  if (kind === 1) u.ammoC = muj ? 8 : 12; else { u.ammoB = muj ? 24 : 2; u.bombK = muj ? 'fab1500' : 'fab9000'; }
  Object.assign(u.ai, { alt: 1100, strike: V3(p.x, p.y, p.z), big: kind, dropT: 0, load: u.ammoB }); return u;
}
// what the missiles go for: the enemy's machines near the point first, then his men, the rest fall around it
function strikeAims(u, p, n) {
  const own = UNITS.filter(t => t.side === u.side && (t.isPlayer || t.player || t.remote));   // not next to a player of ours
  const near = r => t => t.alive && enemyOf(u, t) && !isAir(t) && !t.inVeh && !own.some(m => Math.hypot(t.pos.x - m.pos.x, t.pos.z - m.pos.z) < 120) && Math.hypot(t.pos.x - p.x, t.pos.z - p.z) < r;
  const vs = UNITS.filter(t => t.kind === 'veh' && near(320)(t)), ms = UNITS.filter(t => t.kind === 'man' && near(200)(t)), out = [];
  for (const v of vs) if (out.length < n) out.push({ p: v.pos.clone(), u: v });
  for (let i = 0; i < ms.length && out.length < n * 0.75; i += Math.max(1, Math.floor(ms.length / 5))) out.push({ p: ms[i].pos.clone(), u: null });
  while (out.length < n) { const a = Math.random() * 6.283, r = out.length ? 15 + Math.random() * 65 : 0; out.push({ p: V3(p.x + Math.cos(a) * r, 0, p.z + Math.sin(a) * r), u: null }); }
  return out;
}
// a bomb leaves the bay with just the speed that brings it onto its place in the stick
function strikeDrop(u, tp) {
  const n = PROJ.length, A = u.ai, i = A.load - u.ammoB; bayDrop(u, 'bomb', null, null); if (PROJ.length <= n) return;
  const p = PROJ[PROJ.length - 1], fx = -Math.sin(u.yaw), fz = -Math.cos(u.yaw), two = A.load === 2;
  const al = (i - (A.load - 1) / 2) * (two ? 60 : 9), cr = two ? 0 : (i % 3 - 1) * 28, x = tp.x + fx * al - fz * cr, z = tp.z + fz * al + fx * cr;
  const h = Math.max(20, p.pos.y - heightAt(x, z)), t = (p.vel.y + Math.sqrt(p.vel.y * p.vel.y + 2 * p.S.g * h)) / p.S.g, vx = (x - p.pos.x) / t, vz = (z - p.pos.z) / t, k = Math.min(1, u.speed * 1.3 / Math.hypot(vx, vz));
  p.vel.x = vx * k; p.vel.z = vz * k;
}
function bigStrike(u, dt, tp, alt) {     // units.js calls it for a bomber with ai.big
  const A = u.ai, d = Math.hypot(tp.x - u.pos.x, tp.z - u.pos.z); airMove(u, dt, V3(tp.x, tp.y + alt, tp.z), u.S.maxV * 0.9, 0.5); A.dropT -= dt;
  if (A.big === 1) {
    if (d < 4200) u.bayT = 1.6;
    if (d < 3600 && u.ammoC > 0 && A.dropT <= 0 && u.bay >= 0.8) {
      if (!A.aims) { A.aims = strikeAims(u, tp, u.ammoC); if (u.side === PL.side) HUD.radio(tr('stAway')); }
      const T = A.aims.shift(); A.dropT = 0.45; u.mgT = 0; bayDrop(u, 'cm', T.p, T.u && T.u.alive ? T.u : null);
    }
  } else {
    const fall = Math.sqrt(2 * Math.max(50, u.pos.y - 3 - tp.y) / 9.8), gap = u.S === VSPEC.tu160 ? 0.4 : 0.09, lead = u.speed * 0.95 * fall + u.speed * gap * (A.load - 1) / 2;
    if (d < lead + 1000) u.bayT = 1.6;
    if (d < lead && u.ammoB > 0 && A.dropT <= 0 && u.bay >= 0.8) { A.dropT = gap; u.mgT = 0; strikeDrop(u, tp); if (u.ammoB === 0 && u.bombK === 'fab9000') { if (u.side === PL.side) HUD.radio(tr('stDrop')); if (PL.body && Math.hypot(tp.x - PL.body.pos.x, tp.z - PL.body.pos.z) < 700) HUD.warn(tr('stCover')); } }
  }
  if (u.ammoB <= 0 && u.ammoC <= 0 || d < 60) { A.done = true; A.away = V3(u.pos.x - Math.sin(u.yaw) * 6000, 0, u.pos.z - Math.cos(u.yaw) * 6000); }
}
const _strikeSonic = updateSonic;
updateSonic = function (dt) { _strikeSonic(dt); if (STRIKE.open && STRIKE.w !== strikeWait()) strikeDraw(); if (STRIKE.open && ((STRIKE.t -= dt) <= 0 || GAME.state !== 'play' || !PL.body || !PL.body.alive)) strikeShow(false); };

// ======================= TEXT =======================
const STRIKE_STR = {
  ru: { bombs3: 'бомбардировщики', bombs3M: 'бомбардировщики', stTitle: 'Кого вызвать?', st0: 'три Ту-22: ковёр бомб', st1: 'один Ту-160: 12 крылатых ракет Х-101', st2: 'один Ту-160: 2 бомбы ФАБ-9000', st0M: 'три B-52: ковёр бомб', st1M: 'один B-1B: 8 крылатых ракет AGM-86', st2M: 'один B-1B: 24 бомбы Mk-84', stR: 'залп реактивных снарядов', emap_bomb: 'БОМБАРДИРОВЩИКИ: мышь — точка · ЛКМ — вызвать · ПКМ / N — отмена', stWait: 'Будут готовы через % с', stHint: 'Наведи прицел на цель и нажми 1, 2 или 3 · N — отмена', stHintV: 'Нажми 1, 2 или 3, потом укажи точку на карте · N — отмена', stClose: 'Слишком близко к нам: нужно дальше % м',
    stGo1: 'Ту-160 с крылатыми ракетами вышел на цель!', stGo2: 'Ту-160 несёт две ФАБ-9000. Всем уйти от цели дальше 350 метров!', stGo1M: 'B-1B с крылатыми ракетами вышел на цель!', stGo2M: 'B-1B на подходе, 24 бомбы Mk-84 — всем в укрытие!', stAway: 'Ракеты пошли!', stDrop: 'Две ФАБ-9000 сброшены!', stCover: 'В УКРЫТИЕ! ФАБ-9000' },
  uk: { bombs3: 'бомбардувальники', bombs3M: 'бомбардувальники', stTitle: 'Кого викликати?', st0: 'три Ту-22: килим бомб', st1: 'один Ту-160: 12 крилатих ракет Х-101', st2: 'один Ту-160: 2 бомби ФАБ-9000', st0M: 'три B-52: килим бомб', st1M: 'один B-1B: 8 крилатих ракет AGM-86', st2M: 'один B-1B: 24 бомби Mk-84', stR: 'залп реактивних снарядів', emap_bomb: 'БОМБАРДУВАЛЬНИКИ: миша — точка · ЛКМ — викликати · ПКМ / N — скасувати', stWait: 'Будуть готові через % с', stHint: 'Наведи приціл на ціль і натисни 1, 2 або 3 · N — скасувати', stHintV: 'Натисни 1, 2 або 3, потім вкажи точку на карті · N — скасувати', stClose: 'Надто близько до нас: треба далі % м',
    stGo1: 'Ту-160 з крилатими ракетами вийшов на ціль!', stGo2: 'Ту-160 несе дві ФАБ-9000. Усім відійти від цілі далі 350 метрів!', stGo1M: 'B-1B з крилатими ракетами вийшов на ціль!', stGo2M: 'B-1B на підході, 24 бомби Mk-84 — всім в укриття!', stAway: 'Ракети пішли!', stDrop: 'Дві ФАБ-9000 скинуто!', stCover: 'В УКРИТТЯ! ФАБ-9000' },
  en: { bombs3: 'bombers', bombs3M: 'bombers', stTitle: 'Who to call?', st0: 'three Tu-22s: a carpet of bombs', st1: 'one Tu-160: 12 Kh-101 cruise missiles', st2: 'one Tu-160: 2 FAB-9000 bombs', st0M: 'three B-52s: a carpet of bombs', st1M: 'one B-1B: 8 AGM-86 cruise missiles', st2M: 'one B-1B: 24 Mk-84 bombs', stR: 'a salvo of rockets', emap_bomb: 'BOMBERS: mouse — point · LMB — call · RMB / N — cancel', stWait: 'Ready in % s', stHint: 'Aim at the target and press 1, 2 or 3 · N — cancel', stHintV: 'Press 1, 2 or 3, then pick the point on the map · N — cancel', stClose: 'Too close to us: must be over % m away',
    stGo1: 'A Tu-160 with cruise missiles is inbound!', stGo2: 'A Tu-160 is bringing two FAB-9000s. Everyone get over 350 metres from the target!', stGo1M: 'A B-1B with cruise missiles is inbound!', stGo2M: 'A B-1B is inbound with 24 Mk-84s — everyone take cover!', stAway: 'Missiles away!', stDrop: 'Two FAB-9000s dropped!', stCover: 'TAKE COVER! FAB-9000' },
};
